import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, gt, gte, lt, ne } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { nextVehicleCode } from "./data";
import { addDays, todayBrussels } from "./format";

/**
 * Campagne de test : être « déjà floqué » sans vraie marque, pour essayer tout le parcours
 * (écran chauffeur, objectifs, e-mails, tableau de bord de la marque).
 *
 * Règle : une campagne de test ne touche JAMAIS un véhicule réel. Elle n'existe que sur un véhicule de test
 * (vehicles.is_test), créé par l'admin avec « Créer mon véhicule de test » ; l'admin conduit ce véhicule avec son compte.
 * - marque « Marque test », campagne active dès aujourd'hui, flocage « posé » ;
 * - un objectif « km par jour » bas (5 km par défaut) pour le voir passer au vert vite ;
 * - is_test : mention « Test » partout, exclue des revenus, marges et versements ;
 * - e-mails (objectif atteint, rapport du lundi) avec « [Test] » dans l'objet, à l'admin qui l'a créée.
 */

export const TEST_BRAND = "Marque test";

/** « Créer mon véhicule de test » : un véhicule is_test au nom de l'admin (jamais dans la galerie, jamais proposé à une marque). */
export async function createMyTestVehicle(admin: { email: string; name: string | null }) {
  const db = await getDb();
  const who = (admin.name?.trim() || admin.email.split("@")[0] || "admin").slice(0, 40);
  const [v] = await db
    .insert(s.vehicles)
    .values({
      code: await nextVehicleCode(),
      kind: "van",
      model: `Véhicule test — ${who}`,
      // Rattachement au compte qui l'a créé (affichage) ; l'accès à la conduite passe par le rôle admin et is_test.
      ownerLabel: admin.email,
      city: "Bruxelles",
      kmPerWeek: 100,
      surfaceM2: 6,
      status: "en-campagne",
      isTest: true,
    })
    .returning();
  return v!;
}

export async function createTestCampaign(opts: { adminEmail: string; vehicleId: string; kmTarget: number }) {
  const db = await getDb();
  const today = todayBrussels();
  const kmTarget = Math.min(500, Math.max(1, Math.round(opts.kmTarget)));
  const vehicle = await db.query.vehicles.findFirst({ where: eq(s.vehicles.id, opts.vehicleId) });
  if (!vehicle) return { error: "Véhicule introuvable." };
  // Garde serveur : jamais sur un véhicule réel, ni sur un véhicule qui a eu une vraie campagne ou une offre réelle.
  if (!vehicle.isTest) return { error: "Une campagne de test ne peut porter que sur un véhicule de test (« Créer mon véhicule de test »)." };
  const [real] = await db
    .select({ id: s.campaigns.id })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(and(eq(s.campaignVehicles.vehicleId, vehicle.id), eq(s.campaigns.isTest, false)))
    .limit(1);
  const [realOffer] = await db.select({ id: s.offers.id }).from(s.offers).where(eq(s.offers.vehicleId, vehicle.id)).limit(1);
  if (real || realOffer) return { error: "Ce véhicule a déjà été engagé dans une vraie campagne : pas de campagne de test." };
  const [already] = await db
    .select({ id: s.campaigns.id })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(and(eq(s.campaignVehicles.vehicleId, vehicle.id), eq(s.campaigns.status, "active")))
    .limit(1);
  if (already) return { error: "Ce véhicule de test a déjà une campagne de test active.", campaignId: already.id };

  return db.transaction(async (tx) => {
    let brand = await tx.query.brands.findFirst({ where: eq(s.brands.name, TEST_BRAND) });
    brand ??= (await tx.insert(s.brands).values({ name: TEST_BRAND }).returning())[0]!;
    const [camp] = await tx
      .insert(s.campaigns)
      .values({
        brandId: brand.id,
        name: `Campagne de test · ${vehicle.code}`,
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
        cities: [vehicle.city],
        paymentStatus: "en-attente",
      })
      .returning();
    await tx.insert(s.campaignVehicles).values({ campaignId: camp!.id, vehicleId: vehicle.id, label: `${vehicle.model}`, wrapStatus: "pose", wrappedOn: today, removalOn: addDays(today, 30) });
    await tx.insert(s.objectives).values({ campaignId: camp!.id, vehicleId: vehicle.id, type: "km", period: "jour", label: `Rouler ${kmTarget} km`, detail: "Objectif de test", target: kmTarget, unit: "km" });
    return { campaignId: camp!.id, vehicleCode: vehicle.code };
  });
}

/**
 * Supprime une campagne de test. Garde explicite : refusée si un véhicule lié n'est pas un véhicule de test
 * (aucune donnée d'un véhicule réel n'est jamais effacée). Pour le véhicule de test, seules les données de la
 * période de CETTE campagne sont effacées : ses trajets, et positions / km du jour depuis sa création jusqu'à
 * la campagne de test suivante du même véhicule (s'il y en a une). Le véhicule de test est gardé pour un prochain essai.
 */
export async function deleteTestCampaign(campaignId: string) {
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: and(eq(s.campaigns.id, campaignId), eq(s.campaigns.isTest, true)) });
  if (!camp) return { error: "Campagne de test introuvable." };
  const links = await db
    .select({ v: s.vehicles })
    .from(s.campaignVehicles)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .where(eq(s.campaignVehicles.campaignId, camp.id));
  if (links.some(({ v }) => !v.isTest)) {
    return { error: "Cette campagne de test est liée à un véhicule réel : suppression refusée (aucune donnée réelle n'est effacée). Terminez-la simplement." };
  }

  // Plans calculés hors transaction (PGlite : une seule connexion).
  const plans: { vehicleId: string; until: Date | null; untilDay: string | null }[] = [];
  for (const { v } of links) {
    const [next] = await db
      .select({ createdAt: s.campaigns.createdAt, startDate: s.campaigns.startDate })
      .from(s.campaignVehicles)
      .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
      .where(and(eq(s.campaignVehicles.vehicleId, v.id), ne(s.campaigns.id, camp.id), gt(s.campaigns.createdAt, camp.createdAt)))
      .orderBy(asc(s.campaigns.createdAt))
      .limit(1);
    plans.push({ vehicleId: v.id, until: next?.createdAt ?? null, untilDay: next?.startDate ?? null });
  }

  await db.transaction(async (tx) => {
    for (const p of plans) {
      await tx.delete(s.trips).where(and(eq(s.trips.vehicleId, p.vehicleId), eq(s.trips.campaignId, camp.id)));
      await tx
        .delete(s.gpsPositions)
        .where(and(eq(s.gpsPositions.vehicleId, p.vehicleId), gte(s.gpsPositions.recordedAt, camp.createdAt), p.until ? lt(s.gpsPositions.recordedAt, p.until) : undefined));
      await tx
        .delete(s.dailyStats)
        .where(and(eq(s.dailyStats.vehicleId, p.vehicleId), gte(s.dailyStats.day, camp.startDate), p.untilDay ? lt(s.dailyStats.day, p.untilDay) : undefined));
    }
    await tx.delete(s.campaigns).where(eq(s.campaigns.id, camp.id)); // objectifs, liens : cascade
  });
  return { ok: true };
}

/** Supprime un véhicule de test sans campagne active (positions, trajets et stats suivent). Jamais un véhicule réel. */
export async function deleteTestVehicle(vehicleId: string) {
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: and(eq(s.vehicles.id, vehicleId), eq(s.vehicles.isTest, true)) });
  if (!v) return { error: "Véhicule de test introuvable." };
  const [active] = await db
    .select({ id: s.campaigns.id })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(and(eq(s.campaignVehicles.vehicleId, v.id), eq(s.campaigns.status, "active")))
    .limit(1);
  if (active) return { error: "Supprimez d'abord sa campagne de test." };
  const tests = await db
    .select({ id: s.campaigns.id, isTest: s.campaigns.isTest })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(eq(s.campaignVehicles.vehicleId, v.id));
  if (tests.some((c) => !c.isTest)) return { error: "Ce véhicule a une vraie campagne : suppression refusée." };
  await db.transaction(async (tx) => {
    for (const c of tests) await tx.delete(s.campaigns).where(and(eq(s.campaigns.id, c.id), eq(s.campaigns.isTest, true)));
    await tx.delete(s.vehicles).where(and(eq(s.vehicles.id, v.id), eq(s.vehicles.isTest, true)));
  });
  return { ok: true, code: v.code };
}
