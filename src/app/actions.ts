"use server";

import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gte, inArray, isNull, lte, ne } from "drizzle-orm";
import { DEMO_COOKIE, getCurrentUser, getIdentity, homeFor, safeNext } from "@/lib/auth";
import { DEMO_LOGIN } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { createProviderContract, markCampaignPaid } from "@/lib/contracts";
import { brandWelcomeEmail, campaignOfferEmail, ownerWelcomeEmail, sendQuietly, vehicleApprovedEmail, vehicleRejectedEmail } from "@/lib/email/lifecycle-templates";
import { isValidZone, type Zone } from "@/lib/zones";
import { linkOwnerLeadToProvider, markOwnerLeadVehicleValidated } from "@/lib/owner-leads-db";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/* ---------- Connexion démo ---------- */

export async function demoLogin(formData: FormData) {
  if (!DEMO_LOGIN) redirect("/connexion");
  const r = formData.get("role");
  const role = r === "prestataire" || r === "admin" ? r : "marque";
  (await cookies()).set(DEMO_COOKIE, role, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
  const next = safeNext(formData.get("next"), "");
  redirect(next && next !== "/espace" ? next : homeFor(role));
}

export async function demoLogout() {
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/");
}

/* ---------- Inscription (choix du rôle) ---------- */

export type SignupState = { errors?: Record<string, string> } | undefined;

export async function completeSignup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const id = await getIdentity();
  if (!id) redirect("/connexion");
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  if (user.role) redirect(homeFor(user.role));

  const kind = formData.get("kind");
  const next = safeNext(formData.get("next"), "");
  const phone = str(formData.get("phone"), 40);
  const errors: Record<string, string> = {};
  const db = await getDb();

  if (kind === "marque") {
    const company = str(formData.get("company"), 120);
    if (!company) errors.company = "Indiquez le nom de votre entreprise.";
    if (Object.keys(errors).length) return { errors };
    // Le rôle n'est posé qu'une fois (double envoi du formulaire) : bienvenue envoyée sur cette transition seulement.
    const created = await db.transaction(async (tx) => {
      const [u] = await tx.update(s.users).set({ role: "marque" }).where(and(eq(s.users.id, user.id), isNull(s.users.role))).returning({ id: s.users.id });
      if (!u) return false;
      await tx.insert(s.brands).values({ ownerUserId: user.id, name: company, phone: phone || null });
      return true;
    });
    if (created) await sendQuietly("bienvenue marque", () => brandWelcomeEmail({ to: user.email, company, contactName: user.name }));
    redirect(next || "/marque");
  }

  if (kind === "prestataire") {
    const firstName = str(formData.get("firstName"), 80);
    const lastName = str(formData.get("lastName"), 80);
    const company = str(formData.get("company"), 120);
    if (!firstName) errors.firstName = "Indiquez votre prénom.";
    if (!lastName) errors.lastName = "Indiquez votre nom.";
    if (Object.keys(errors).length) return { errors };
    const created = await db.transaction(async (tx) => {
      const [u] = await tx
        .update(s.users)
        .set({ role: "prestataire", name: `${firstName} ${lastName}` })
        .where(and(eq(s.users.id, user.id), isNull(s.users.role)))
        .returning({ id: s.users.id });
      if (!u) return null;
      const [prov] = await tx
        .insert(s.providers)
        .values({ userId: user.id, firstName, lastName, email: user.email, phone: phone || null, company: company || null })
        .returning({ id: s.providers.id });
      return prov!.id;
    });
    if (created) {
      // Pré-inscrit avec la même adresse (/proprietaires#inscription) : la fiche candidat passe à « compte créé »,
      // seulement si l'adresse est vérifiée par Auth0 (sinon l'événement est seulement noté au journal du candidat).
      await linkOwnerLeadToProvider({ email: user.email, providerId: created, emailVerified: user.emailVerified });
      await sendQuietly("bienvenue propriétaire", () => ownerWelcomeEmail({ to: user.email, firstName }));
    }
    redirect("/prestataire#ajouter");
  }

  return { errors: { kind: "Choisissez un type de compte." } };
}

/* ---------- Prestataire : répondre à une campagne proposée ---------- */

export async function respondToOffer(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.providerId) redirect("/connexion");
  const offerId = str(formData.get("offerId"), 40);
  const accept = formData.get("decision") === "accept";
  const db = await getDb();
  const mine = await db.select({ id: s.vehicles.id }).from(s.vehicles).where(eq(s.vehicles.providerId, user.providerId));
  if (!mine.length) return;
  const offer = await db.query.offers.findFirst({
    where: and(eq(s.offers.id, offerId), eq(s.offers.status, "proposee"), inArray(s.offers.vehicleId, mine.map((v) => v.id))),
  });
  if (!offer) return;
  if (!accept) {
    await db.update(s.offers).set({ status: "refusee", respondedAt: new Date() }).where(eq(s.offers.id, offer.id));
    revalidatePath("/prestataire");
    return;
  }
  // Accepter = signer la convention ; l'offre passe à « acceptée » une fois signée.
  const contract = await createProviderContract(offer.id);
  redirect(`/contrats/${contract.id}/signer`);
}

/** Le prestataire active le suivi par l'application Traccar Client pour l'un de ses véhicules. */
export async function enableAppTracking(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.providerId) redirect("/connexion");
  const vehicleId = str(formData.get("vehicleId"), 40);
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: and(eq(s.vehicles.id, vehicleId), eq(s.vehicles.providerId, user.providerId)) });
  if (!v || v.trackingMode === "boitier") return;
  if (!v.trackingDeviceId) {
    await db
      .update(s.vehicles)
      .set({ trackingMode: "app", trackingDeviceId: `am-${randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x")}` })
      .where(eq(s.vehicles.id, v.id));
  }
  revalidatePath("/prestataire");
  revalidatePath("/conduite");
}

/* ---------- Admin ---------- */

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/connexion");
  return user;
}

export async function setVehicleStatus(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("vehicleId"), 40);
  const status = formData.get("status");
  if (status !== "disponible" && status !== "refuse" && status !== "bientot") return;
  // Motif de refus facultatif (champ « reason » du formulaire), repris dans l'e-mail au propriétaire.
  const reason = str(formData.get("reason"), 500);
  const db = await getDb();
  const before = await db.query.vehicles.findFirst({ where: eq(s.vehicles.id, id) });
  if (!before) return;
  // Mise à jour conditionnelle : un double clic ne change le statut (et ne prévient le propriétaire) qu'une fois.
  const [changed] = await db
    .update(s.vehicles)
    .set({ status })
    .where(and(eq(s.vehicles.id, id), eq(s.vehicles.status, before.status)))
    .returning({ id: s.vehicles.id });
  const approved = status === "disponible" && (before.status === "en-verification" || before.status === "refuse");
  const rejected = status === "refuse" && (before.status === "en-verification" || before.status === "disponible");
  if (changed && before.status !== status && (approved || rejected) && before.providerId) {
    const providerId = before.providerId;
    if (approved) await markOwnerLeadVehicleValidated(providerId);
    await sendQuietly(approved ? "véhicule validé" : "véhicule refusé", async () => {
      const p = await db.query.providers.findFirst({ where: eq(s.providers.id, providerId) });
      if (!p) return null;
      const info = { to: p.email, firstName: p.firstName, model: before.model, plate: before.plate, code: before.code };
      return approved ? vehicleApprovedEmail(info) : vehicleRejectedEmail({ ...info, reason });
    });
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/vehicules");
}

export async function setQuoteStatus(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("quoteId"), 40);
  const status = formData.get("status");
  if (status !== "nouvelle" && status !== "en-cours" && status !== "gagnee" && status !== "perdue") return;
  const db = await getDb();
  await db.update(s.quoteRequests).set({ status }).where(eq(s.quoteRequests.id, id));
  revalidatePath("/admin", "layout");
}

export type GpsKeyState = { vehicleId?: string; key?: string; error?: string } | undefined;

/** Génère une nouvelle clé pour le boîtier GPS d'un véhicule. Elle n'est affichée qu'une fois. */
export async function generateGpsKey(_prev: GpsKeyState, formData: FormData): Promise<GpsKeyState> {
  await requireAdmin();
  const vehicleId = str(formData.get("vehicleId"), 40);
  const key = `gps_${randomBytes(24).toString("base64url")}`;
  const hash = createHash("sha256").update(key).digest("hex");
  const db = await getDb();
  const updated = await db.update(s.vehicles).set({ gpsDeviceKeyHash: hash }).where(eq(s.vehicles.id, vehicleId)).returning({ id: s.vehicles.id });
  if (!updated.length) return { error: "Véhicule introuvable." };
  return { vehicleId, key };
}

/* ---------- Admin : campagnes ---------- */

/** Paiement reçu par virement (hors Stripe). */
export async function adminMarkPaid(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("campaignId"), 40);
  await markCampaignPaid(id);
  redirect(`/admin/campagnes/${id}?ok=${encodeURIComponent("Paiement enregistré.")}`);
}


/** Propose la campagne au prestataire d'un véhicule (il accepte et signe sa convention). */
export async function adminProposeVehicle(formData: FormData) {
  await requireAdmin();
  const campaignId = str(formData.get("campaignId"), 40);
  const code = str(formData.get("vehicleCode"), 10).toUpperCase();
  const amount = Number(str(formData.get("monthlyAmount"), 10).replace(",", "."));
  const objectives = str(formData.get("objectives"), 300) || "Circulation habituelle dans les zones de la campagne";
  const db = await getDb();
  const [c, v] = await Promise.all([
    db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId) }),
    db.query.vehicles.findFirst({ where: eq(s.vehicles.code, code) }),
  ]);
  if (!c || !v || !v.providerId) redirect(`/admin/campagnes/${campaignId}?err=${encodeURIComponent(`Véhicule ${code || "?"} introuvable ou sans prestataire inscrit.`)}`);
  if (c.isTest || v.isTest) redirect(`/admin/campagnes/${campaignId}?err=${encodeURIComponent("Campagnes et véhicules de test ne se mélangent pas aux vraies campagnes.")}`);
  // Un seul flocage à la fois : pas de vraie campagne en cours (préparation ou active) qui chevauche celle-ci.
  const [busy] = await db
    .select({ ref: s.campaigns.contractRef, start: s.campaigns.startDate, end: s.campaigns.endDate })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .where(
      and(
        eq(s.campaignVehicles.vehicleId, v.id),
        ne(s.campaigns.id, c.id),
        eq(s.campaigns.isTest, false),
        inArray(s.campaigns.status, ["active", "en-preparation"]),
        ne(s.campaignVehicles.wrapStatus, "retire"),
        lte(s.campaigns.startDate, c.endDate),
        gte(s.campaigns.endDate, c.startDate),
      ),
    )
    .limit(1);
  if (busy) redirect(`/admin/campagnes/${campaignId}?err=${encodeURIComponent(`${code} roule déjà pour la campagne ${busy.ref} sur cette période.`)}`);
  const [offer] = await db
    .insert(s.offers)
    .values({
      campaignId: c.id,
      vehicleId: v.id,
      duration: `${c.months} mois`,
      area: c.cities.join(", ") || v.city,
      objectivesSummary: objectives,
      monthlyAmountCents: Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null,
    })
    .onConflictDoNothing()
    .returning();
  // E-mail seulement à la création de l'offre (une offre existe déjà pour ce véhicule : rien n'est renvoyé).
  if (offer) {
    const providerId = v.providerId;
    await sendQuietly("campagne proposée", async () => {
      const [p, brand] = await Promise.all([
        db.query.providers.findFirst({ where: eq(s.providers.id, providerId) }),
        db.query.brands.findFirst({ where: eq(s.brands.id, c.brandId) }),
      ]);
      if (!p) return null;
      return campaignOfferEmail({
        to: p.email,
        firstName: p.firstName,
        brand: brand?.name ?? c.name,
        vehicle: `${v.model}${v.plate ? ` · ${v.plate}` : ""} (${v.code})`,
        duration: offer.duration,
        area: offer.area,
        objectives: offer.objectivesSummary,
        monthlyAmountCents: offer.monthlyAmountCents,
      });
    });
  }
  redirect(`/admin/campagnes/${campaignId}?ok=${encodeURIComponent(`Campagne proposée au propriétaire de ${code}.`)}`);
}

const OBJ_TYPES = ["trajet", "stationnement", "km", "passages"] as const;

export async function adminAddObjective(formData: FormData) {
  await requireAdmin();
  const campaignId = str(formData.get("campaignId"), 40);
  const code = str(formData.get("vehicleCode"), 10).toUpperCase();
  const type = OBJ_TYPES.find((t) => t === formData.get("type"));
  const period = formData.get("period") === "jour" ? "jour" : "semaine";
  const label = str(formData.get("label"), 160);
  const target = Number(formData.get("target"));
  const path = `/admin/campagnes/${campaignId}`;
  const fail = (msg: string) => redirect(`${path}?err=${encodeURIComponent(msg)}#objectifs`);
  if (!type || !label || !Number.isInteger(target) || target < 1) fail("Type, libellé et cible (nombre entier) requis.");
  const unit = type === "km" ? "km" : type === "stationnement" ? "min" : type === "trajet" ? (period === "jour" ? "trajet" : "trajets") : "passages";
  const zone = readZone(formData, "zone");
  const zoneTo = readZone(formData, "zoneTo");
  if (type !== "km" && !zone) fail("Placez la zone sur la carte (cliquez sur la carte).");
  if (type === "trajet" && !zoneTo) fail("Placez aussi la zone d'arrivée B.");
  const db = await getDb();
  const v = await db.query.vehicles.findFirst({ where: eq(s.vehicles.code, code) });
  if (!v) fail(`Véhicule ${code || "?"} introuvable.`);
  const linked = await db.query.campaignVehicles.findFirst({ where: and(eq(s.campaignVehicles.campaignId, campaignId), eq(s.campaignVehicles.vehicleId, v!.id)) });
  if (!linked) fail(`${code} ne fait pas (encore) partie de la campagne.`);
  const detail = type === "trajet" ? `${zone!.name} → ${zoneTo!.name}` : type !== "km" ? `${zone!.name} · rayon ${zone!.radiusM} m` : null;
  await db.insert(s.objectives).values({ campaignId, vehicleId: v!.id, type: type!, period, label, target, unit, detail, zone: type === "km" ? null : zone, zoneTo: type === "trajet" ? zoneTo : null });
  redirect(`${path}?ok=${encodeURIComponent("Objectif ajouté : il se met à jour automatiquement avec le GPS.")}#objectifs`);
}

/** Zone saisie sur la carte : <prefix>Name, <prefix>Lat, <prefix>Lng, <prefix>Radius. */
function readZone(fd: FormData, prefix: string): Zone | null {
  const z = {
    name: str(fd.get(`${prefix}Name`), 80) || "Zone",
    center: [Number(fd.get(`${prefix}Lat`)), Number(fd.get(`${prefix}Lng`))] as [number, number],
    radiusM: Math.round(Number(fd.get(`${prefix}Radius`))),
  };
  return isValidZone(z) ? z : null;
}

export async function adminDeleteObjective(formData: FormData) {
  await requireAdmin();
  const id = str(formData.get("objectiveId"), 40);
  const campaignId = str(formData.get("campaignId"), 40);
  const db = await getDb();
  await db.delete(s.objectives).where(and(eq(s.objectives.id, id), eq(s.objectives.campaignId, campaignId)));
  redirect(`/admin/campagnes/${campaignId}?ok=${encodeURIComponent("Objectif supprimé.")}#objectifs`);
}

/** Appareil de suivi : IMEI d'un boîtier (serveur Traccar) ou identifiant de l'application. */
export async function adminSetTracking(formData: FormData) {
  await requireAdmin();
  const vehicleId = str(formData.get("vehicleId"), 40);
  const mode = formData.get("mode") === "boitier" ? "boitier" : "app";
  let deviceId = str(formData.get("deviceId"), 40).replace(/\s+/g, "");
  if (!deviceId && mode === "app") deviceId = `am-${randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(deviceId)) return;
  const db = await getDb();
  try {
    await db.update(s.vehicles).set({ trackingMode: mode, trackingDeviceId: deviceId }).where(eq(s.vehicles.id, vehicleId));
  } catch {
    return; // identifiant déjà attribué à un autre véhicule
  }
  revalidatePath("/admin", "layout");
}

