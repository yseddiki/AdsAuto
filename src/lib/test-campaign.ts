import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gte, inArray, ne } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { nextVehicleCode } from "./data";
import { addDays, todayBrussels } from "./format";

/**
 * Campagne de test : être « déjà floqué » sans vraie marque, pour essayer tout le parcours
 * (écran chauffeur, objectifs, e-mails, tableau de bord de la marque).
 * - marque « Marque test », campagne active dès aujourd'hui, véhicule rattaché (flocage « posé ») ;
 * - un objectif « km par jour » bas (5 km par défaut) pour le voir passer au vert vite ;
 * - is_test = true : mention « Test » partout, exclue des revenus, marges et versements ;
 * - les e-mails (objectif atteint, rapport du lundi) partent avec « [Test] » dans l'objet, à l'admin qui l'a créée.
 */

export const TEST_BRAND = "Marque test";

export async function createTestCampaign(opts: { adminEmail: string; vehicleId: string | null; kmTarget: number }) {
  const db = await getDb();
  const today = todayBrussels();
  const kmTarget = Math.min(500, Math.max(1, Math.round(opts.kmTarget)));
  // Hors transaction : PGlite (local) n'a qu'une connexion, une requête hors de la transaction l'attendrait.
  const newCode = opts.vehicleId ? null : await nextVehicleCode();

  return db.transaction(async (tx) => {
    let vehicle = opts.vehicleId ? await tx.query.vehicles.findFirst({ where: eq(s.vehicles.id, opts.vehicleId) }) : undefined;
    if (opts.vehicleId && !vehicle) return { error: "Véhicule introuvable." };
    if (vehicle?.status === "refuse") return { error: "Ce véhicule est refusé." };
    if (vehicle) {
      const already = await tx
        .select({ id: s.campaigns.id })
        .from(s.campaignVehicles)
        .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
        .where(and(eq(s.campaignVehicles.vehicleId, vehicle.id), eq(s.campaigns.isTest, true), eq(s.campaigns.status, "active")))
        .limit(1);
      if (already[0]) return { error: "Ce véhicule a déjà une campagne de test active.", campaignId: already[0].id };
    } else {
      // Véhicule de test « à mon nom » : pour le fondateur qui n'a qu'un compte (admin), sans propriétaire inscrit.
      [vehicle] = await tx
        .insert(s.vehicles)
        .values({
          code: newCode!,
          kind: "van",
          model: "Véhicule test",
          ownerLabel: "Ads Auto (test)",
          city: "Bruxelles",
          kmPerWeek: 100,
          surfaceM2: 6,
          status: "en-campagne",
          isTest: true,
        })
        .returning();
    }

    let brand = await tx.query.brands.findFirst({ where: and(eq(s.brands.name, TEST_BRAND)) });
    brand ??= (await tx.insert(s.brands).values({ name: TEST_BRAND }).returning())[0]!;

    const [camp] = await tx
      .insert(s.campaigns)
      .values({
        brandId: brand.id,
        name: `Campagne de test · ${vehicle!.code}`,
        contractRef: `TEST-${today.replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`,
        status: "active",
        isTest: true,
        startDate: today,
        endDate: addDays(today, 30),
        signedAt: new Date(),
        reportRecipients: [opts.adminEmail],
        plan: "essentiel",
        vehicleCount: 1,
        months: 1,
        monthlyPriceCents: null,
        cities: [vehicle!.city],
        paymentStatus: "en-attente",
      })
      .returning();
    await tx.insert(s.campaignVehicles).values({ campaignId: camp!.id, vehicleId: vehicle!.id, label: `${vehicle!.model} (test)`, wrapStatus: "pose", wrappedOn: today, removalOn: addDays(today, 30) });
    await tx.insert(s.objectives).values({
      campaignId: camp!.id,
      vehicleId: vehicle!.id,
      type: "km",
      period: "jour",
      label: `Rouler ${kmTarget} km`,
      detail: "Objectif de test",
      target: kmTarget,
      unit: "km",
    });
    return { campaignId: camp!.id, vehicleCode: vehicle!.code };
  });
}

/**
 * Supprime une campagne de test (seulement si is_test) : objectifs, trajets et liens du véhicule.
 * Positions et km du jour enregistrés grâce à elle sont effacés si le véhicule n'est dans aucune vraie campagne
 * (RGPD : ils n'ont été gardés que pour le test). Un véhicule de test est supprimé avec elle.
 */
export async function deleteTestCampaign(campaignId: string) {
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: and(eq(s.campaigns.id, campaignId), eq(s.campaigns.isTest, true)) });
  if (!camp) return { error: "Campagne de test introuvable." };
  const links = await db.select({ vehicleId: s.campaignVehicles.vehicleId }).from(s.campaignVehicles).where(eq(s.campaignVehicles.campaignId, camp.id));
  const vehicleIds = links.map((l) => l.vehicleId);

  await db.transaction(async (tx) => {
    for (const vid of vehicleIds) {
      const v = await tx.query.vehicles.findFirst({ where: eq(s.vehicles.id, vid) });
      if (!v) continue;
      const realLinks = await tx
        .select({ id: s.campaigns.id })
        .from(s.campaignVehicles)
        .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
        .where(and(eq(s.campaignVehicles.vehicleId, vid), ne(s.campaigns.id, camp.id), eq(s.campaigns.isTest, false), inArray(s.campaigns.status, ["active", "en-preparation"])))
        .limit(1);
      if (v.isTest) {
        await tx.delete(s.vehicles).where(eq(s.vehicles.id, vid)); // positions, statistiques et trajets suivent (cascade)
        continue;
      }
      await tx.delete(s.trips).where(and(eq(s.trips.vehicleId, vid), eq(s.trips.campaignId, camp.id)));
      if (!realLinks.length) {
        await tx.delete(s.gpsPositions).where(and(eq(s.gpsPositions.vehicleId, vid), gte(s.gpsPositions.recordedAt, camp.createdAt)));
        await tx.delete(s.dailyStats).where(and(eq(s.dailyStats.vehicleId, vid), gte(s.dailyStats.day, camp.startDate)));
        await tx.delete(s.trips).where(and(eq(s.trips.vehicleId, vid), gte(s.trips.startedAt, camp.createdAt)));
      }
    }
    await tx.delete(s.campaigns).where(eq(s.campaigns.id, camp.id)); // objectifs, liens, offres : cascade
  });
  return { ok: true };
}
