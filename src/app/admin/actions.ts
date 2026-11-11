"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { CITIES } from "@/lib/config";
import { getDb, schema as s } from "@/lib/db";
import { addDays, todayBrussels } from "@/lib/format";
import { AVAILABLE_PLANS, MONTH_OPTIONS, PLANS, isPlanAvailable, type PlanId } from "@/lib/plans";
import { MIXES, WRAPS } from "@/lib/quote";
import { sendEmail } from "@/lib/email/send";
import { proposalEmail } from "@/lib/email/sales-templates";
import { ACTIVITY_KINDS, PROSPECT_STATUSES, SECTORS, SOURCES, logActivity, newToken, nextProposalRef, type ProspectStatus } from "@/lib/sales";
import { completeWrap, markWrapRemoved, scheduleWrap, startCampaign } from "@/lib/wrapping";
import { generatePayouts, markPayoutPaid } from "@/lib/payouts";
import { isOptedOut } from "@/lib/optouts";
import { createMyTestVehicle, createTestCampaign, deleteTestCampaign, deleteTestVehicle } from "@/lib/test-campaign";

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const uuid = (v: FormDataEntryValue | null) => {
  const x = str(v, 40);
  return /^[0-9a-f-]{36}$/i.test(x) ? x : "";
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const euros = (v: FormDataEntryValue | null) => {
  const n = Number(str(v, 12).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/connexion?next=/admin");
  return user;
}

/** Retour à la page avec un message (bandeau vert ou rouge). */
function back(path: string, msg: { ok?: string; err?: string }): never {
  const q = new URLSearchParams(msg.ok ? { ok: msg.ok } : { err: msg.err ?? "Erreur." });
  redirect(`${path}${path.includes("?") ? "&" : "?"}${q}`);
}

/* =================== Prospects =================== */

function prospectFields(fd: FormData) {
  const sector = str(fd.get("sector"), 60);
  const source = str(fd.get("source"), 30);
  const nextOn = str(fd.get("nextActionOn"), 10);
  return {
    company: str(fd.get("company"), 120),
    sector: (SECTORS as readonly string[]).includes(sector) ? sector : null,
    city: str(fd.get("city"), 80) || null,
    contactName: str(fd.get("contactName"), 120) || null,
    contactRole: str(fd.get("contactRole"), 80) || null,
    email: str(fd.get("email"), 160).toLowerCase() || null,
    phone: str(fd.get("phone"), 40) || null,
    website: str(fd.get("website"), 200) || null,
    source: source in SOURCES ? source : "prospection",
    budgetCents: euros(fd.get("budget")),
    nextAction: str(fd.get("nextAction"), 160) || null,
    nextActionOn: DATE_RE.test(nextOn) ? nextOn : null,
    notes: str(fd.get("notes"), 4000) || null,
  };
}

export async function createProspect(fd: FormData) {
  await requireAdmin();
  const v = prospectFields(fd);
  if (!v.company) back("/admin/prospects", { err: "Indiquez le nom de l'entreprise." });
  if (v.email && !EMAIL_RE.test(v.email)) back("/admin/prospects", { err: "Adresse e-mail invalide." });
  const db = await getDb();
  const [p] = await db
    .insert(s.prospects)
    .values({ ...v, nextActionOn: v.nextActionOn ?? todayBrussels(), nextAction: v.nextAction ?? "Premier contact" })
    .returning({ id: s.prospects.id });
  await logActivity(p!.id, "note", "Prospect créé.");
  redirect(`/admin/prospects/${p!.id}?ok=${encodeURIComponent("Prospect ajouté.")}`);
}

export async function updateProspect(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("prospectId"));
  const v = prospectFields(fd);
  const path = `/admin/prospects/${id}`;
  if (!id || !v.company) back(path, { err: "Indiquez le nom de l'entreprise." });
  if (v.email && !EMAIL_RE.test(v.email)) back(path, { err: "Adresse e-mail invalide." });
  const db = await getDb();
  await db.update(s.prospects).set({ ...v, updatedAt: new Date() }).where(eq(s.prospects.id, id));
  back(path, { ok: "Fiche enregistrée." });
}

export async function setProspectStatus(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("prospectId"));
  const status = str(fd.get("status"), 20) as ProspectStatus;
  if (!id || !PROSPECT_STATUSES.includes(status)) return;
  const db = await getDb();
  const before = await db.query.prospects.findFirst({ where: eq(s.prospects.id, id) });
  if (!before || before.status === status) return;
  await db
    .update(s.prospects)
    .set({ status, updatedAt: new Date(), ...(status === "gagne" || status === "perdu" ? { nextActionOn: null, nextAction: null } : {}) })
    .where(eq(s.prospects.id, id));
  await logActivity(id, "statut", `Statut : ${status}.`);
  revalidatePath("/admin/prospects");
  revalidatePath(`/admin/prospects/${id}`);
}

export async function addProspectActivity(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("prospectId"));
  const kind = str(fd.get("kind"), 20) as keyof typeof ACTIVITY_KINDS;
  const body = str(fd.get("body"), 2000);
  const path = `/admin/prospects/${id}`;
  if (!id || !(kind in ACTIVITY_KINDS) || !body) back(path, { err: "Décrivez l'échange." });
  await logActivity(id, kind, body);
  const nextOn = str(fd.get("nextActionOn"), 10);
  const nextAction = str(fd.get("nextAction"), 160);
  const db = await getDb();
  const p = await db.query.prospects.findFirst({ where: eq(s.prospects.id, id) });
  await db
    .update(s.prospects)
    .set({
      ...(DATE_RE.test(nextOn) ? { nextActionOn: nextOn } : {}),
      ...(nextAction ? { nextAction } : {}),
      // Premier échange : le prospect passe de « à contacter » à « contacté ».
      ...(p?.status === "a-contacter" && (kind === "appel" || kind === "email" || kind === "rdv") ? { status: kind === "rdv" ? "rdv" : "contacte" } : {}),
    })
    .where(eq(s.prospects.id, id));
  back(path, { ok: "Échange noté." });
}

/** Une demande de devis reçue du site devient un prospect (une seule fois). */
export async function quoteToProspect(fd: FormData) {
  await requireAdmin();
  const quoteId = uuid(fd.get("quoteId"));
  const db = await getDb();
  const q = await db.query.quoteRequests.findFirst({ where: eq(s.quoteRequests.id, quoteId) });
  if (!q) back("/admin/devis", { err: "Demande introuvable." });
  const existing = await db.query.prospects.findFirst({ where: eq(s.prospects.quoteRequestId, q.id) });
  if (existing) redirect(`/admin/prospects/${existing.id}`);
  const [p] = await db
    .insert(s.prospects)
    .values({
      company: q.company,
      contactName: q.contactName,
      email: q.email,
      phone: q.phone,
      city: q.cities[0] ?? null,
      source: "devis",
      status: "contacte",
      quoteRequestId: q.id,
      nextAction: "Envoyer la proposition",
      nextActionOn: todayBrussels(),
      notes: [`Demande : ${q.vehicleCount} véh. · ${q.mix} · ${q.duration} · ${q.cities.join(", ")} · ${q.wrap}`, q.notes].filter(Boolean).join("\n"),
    })
    .returning({ id: s.prospects.id });
  await db.update(s.quoteRequests).set({ status: "en-cours" }).where(eq(s.quoteRequests.id, q.id));
  await logActivity(p!.id, "note", "Créé depuis une demande de devis du site.");
  redirect(`/admin/prospects/${p!.id}?ok=${encodeURIComponent("Prospect créé depuis la demande.")}`);
}

/* =================== Propositions =================== */

export type ProposalFormState = { errors?: Record<string, string> } | undefined;

export async function saveProposal(_prev: ProposalFormState, fd: FormData): Promise<ProposalFormState> {
  await requireAdmin();
  const errors: Record<string, string> = {};
  const prospectId = uuid(fd.get("prospectId")) || null;
  const company = str(fd.get("company"), 120);
  const contactName = str(fd.get("contactName"), 120) || null;
  const email = str(fd.get("email"), 160).toLowerCase() || null;
  const title = str(fd.get("title"), 140);
  const message = str(fd.get("message"), 3000) || null;
  const plan = str(fd.get("plan"), 20) as PlanId;
  const vehicleCount = Number(fd.get("vehicleCount"));
  const months = Number(fd.get("months"));
  const priceCents = euros(fd.get("price"));
  const validDays = Number(fd.get("validDays"));
  const cities = fd.getAll("cities").filter((c): c is string => typeof c === "string" && (CITIES as readonly string[]).includes(c));
  const mix = MIXES.find((m) => m === fd.get("mix")) ?? "Mixte";
  const wrap = WRAPS.find((w) => w === fd.get("wrap")) ?? "Flocage complet";
  const codes = [...new Set(fd.getAll("vehicles").filter((c): c is string => typeof c === "string" && /^V\d{3,5}$/.test(c)))].slice(0, 200);

  if (!company) errors.company = "Indiquez l'entreprise.";
  if (email && !EMAIL_RE.test(email)) errors.email = "Adresse e-mail invalide.";
  if (!title) errors.title = "Donnez un titre à la proposition.";
  // Pro GPS (boîtier) est en développement : on ne propose que les formules vendues aujourd'hui.
  if (!isPlanAvailable(plan)) errors.plan = "Choisissez une formule disponible.";
  if (!Number.isInteger(vehicleCount) || vehicleCount < 1 || vehicleCount > 200) errors.vehicleCount = "Entre 1 et 200 véhicules.";
  if (!(MONTH_OPTIONS as readonly number[]).includes(months)) errors.months = "Choisissez une durée.";
  if (!priceCents || priceCents < 1000) errors.price = "Prix par véhicule et par mois (au moins 10 €).";
  if (!cities.length) errors.cities = "Choisissez au moins une zone.";
  if (codes.length > vehicleCount) errors.vehicles = `Vous avez choisi ${codes.length} véhicules pour une flotte de ${vehicleCount}.`;
  if (Object.keys(errors).length) return { errors };

  const db = await getDb();
  let id: string | null = null;
  for (let attempt = 0; attempt < 3 && !id; attempt++) {
    const [row] = await db
      .insert(s.proposals)
      .values({
        token: newToken(),
        reference: await nextProposalRef(),
        prospectId,
        company,
        contactName,
        email,
        title,
        message,
        plan,
        vehicleCount,
        months,
        monthlyPriceCents: priceCents!,
        cities,
        vehicleMix: mix,
        wrap,
        vehicleCodes: codes,
        validUntil: addDays(todayBrussels(), [7, 15, 30, 45].includes(validDays) ? validDays : 15),
      })
      .onConflictDoNothing({ target: s.proposals.reference })
      .returning({ id: s.proposals.id, reference: s.proposals.reference });
    if (row) {
      id = row.id;
      await logActivity(prospectId, "proposition", `${row.reference} préparée : ${vehicleCount} véh. · ${months} mois.`);
    }
  }
  if (!id) return { errors: { form: "Réessayez dans un instant." } };
  redirect(`/admin/propositions/${id}?ok=${encodeURIComponent("Proposition enregistrée. Relisez l'aperçu puis envoyez-la.")}`);
}

export async function sendProposal(fd: FormData) {
  const admin = await requireAdmin();
  const id = uuid(fd.get("proposalId"));
  const path = `/admin/propositions/${id}`;
  const db = await getDb();
  const p = await db.query.proposals.findFirst({ where: eq(s.proposals.id, id) });
  if (!p) back("/admin/propositions", { err: "Proposition introuvable." });
  if (p.status === "acceptee" || p.status === "refusee") back(path, { err: "La proposition a déjà reçu une réponse." });
  if (!PLANS[p.plan].available) back(path, { err: `La formule ${PLANS[p.plan].name} n'est pas encore disponible : refaites la proposition en ${PLANS.essentiel.name}.` });
  if (!p.email) back(path, { err: "Ajoutez l'e-mail du contact pour l'envoyer (ou copiez le lien)." });
  // Liste d'opposition (art. XII.13 CDE) : jamais d'e-mail commercial à une adresse désinscrite.
  if (await isOptedOut(p.email)) back(path, { err: `${p.email} est sur la liste d'opposition (désinscrit) : pas d'envoi par e-mail. Partagez le lien seulement si le contact vous le demande.` });
  const res = await sendEmail(proposalEmail(p, admin.name ?? "L'équipe Ads Auto"));
  if (res.error) back(path, { err: `Envoi impossible : ${res.error}` });
  await db
    .update(s.proposals)
    .set({ status: p.status === "vue" ? "vue" : "envoyee", sentAt: new Date(), validUntil: p.validUntil < todayBrussels() ? addDays(todayBrussels(), 15) : p.validUntil })
    .where(eq(s.proposals.id, p.id));
  if (p.prospectId) {
    await db
      .update(s.prospects)
      .set({ status: "proposition", nextAction: "Relancer la proposition", nextActionOn: addDays(todayBrussels(), 3) })
      .where(and(eq(s.prospects.id, p.prospectId), inArray(s.prospects.status, ["a-contacter", "contacte", "rdv", "proposition"])));
  }
  await logActivity(p.prospectId, "email", `${p.reference} envoyée à ${p.email}.`);
  back(path, { ok: res.dryRun ? "Marquée comme envoyée (SendGrid non configuré : l'e-mail est seulement dans les logs). Copiez le lien pour l'envoyer vous-même." : `Proposition envoyée à ${p.email}.` });
}

/** Marque une proposition « envoyée » sans e-mail (lien partagé par WhatsApp, LinkedIn…). */
export async function markProposalShared(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("proposalId"));
  const db = await getDb();
  const [p] = await db
    .update(s.proposals)
    .set({ status: "envoyee", sentAt: new Date() })
    // Formules vendues aujourd'hui seulement (pas de Pro GPS / boîtier).
    .where(and(eq(s.proposals.id, id), eq(s.proposals.status, "brouillon"), inArray(s.proposals.plan, AVAILABLE_PLANS.map((x) => x.id))))
    .returning();
  if (!p) back(`/admin/propositions/${id}`, { err: "Proposition déjà envoyée, ou formule pas encore disponible (Pro GPS)." });
  if (p.prospectId) {
    await db.update(s.prospects).set({ status: "proposition", nextAction: "Relancer la proposition", nextActionOn: addDays(todayBrussels(), 3) }).where(eq(s.prospects.id, p.prospectId));
    await logActivity(p.prospectId, "proposition", `${p.reference} partagée par lien.`);
  }
  back(`/admin/propositions/${id}`, { ok: "Proposition marquée comme envoyée." });
}

export async function withdrawProposal(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("proposalId"));
  const db = await getDb();
  const [p] = await db
    .update(s.proposals)
    .set({ status: "expiree" })
    .where(and(eq(s.proposals.id, id), inArray(s.proposals.status, ["brouillon", "envoyee", "vue"])))
    .returning();
  if (p) await logActivity(p.prospectId, "proposition", `${p.reference} retirée.`);
  back(`/admin/propositions/${id}`, { ok: "Proposition retirée : le lien n'accepte plus de réponse." });
}

/* =================== Campagnes & flocage =================== */

export async function scheduleWrapAction(fd: FormData) {
  await requireAdmin();
  const campaignId = uuid(fd.get("campaignId"));
  const vehicleId = uuid(fd.get("vehicleId"));
  const wrapperId = uuid(fd.get("wrapperId"));
  const when = str(fd.get("scheduledAt"), 20);
  const address = str(fd.get("address"), 200);
  const path = str(fd.get("back"), 120).startsWith("/admin") ? str(fd.get("back"), 120) : `/admin/campagnes/${campaignId}`;
  if (!wrapperId) back(path, { err: "Choisissez un floqueur." });
  if (!address) back(path, { err: "Indiquez l'adresse du rendez-vous." });
  // datetime-local : heure de Bruxelles
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(when);
  if (!m) back(path, { err: "Indiquez la date et l'heure." });
  const scheduledAt = brusselsDateTime(m[1]!, Number(m[2]), Number(m[3]));
  if (scheduledAt.getTime() < Date.now() - 3_600_000) back(path, { err: "La date est passée." });
  const res = await scheduleWrap(campaignId, vehicleId, { wrapperId, scheduledAt, address, costCents: euros(fd.get("cost")), notes: str(fd.get("notes"), 500) || null });
  if ("error" in res) back(path, { err: res.error! });
  back(path, { ok: res.dryRun ? "Flocage planifié (e-mails dans les logs : SendGrid non configuré)." : `Flocage planifié : floqueur et propriétaire prévenus.` });
}

/** Instant correspondant à une date + heure locales de Bruxelles. */
function brusselsDateTime(day: string, h: number, min: number) {
  const guess = new Date(`${day}T${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}:00Z`);
  const local = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Brussels" }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() - (local.getTime() - utc.getTime()));
}

export async function adminMarkWrapped(fd: FormData) {
  await requireAdmin();
  const campaignId = uuid(fd.get("campaignId"));
  const vehicleId = uuid(fd.get("vehicleId"));
  const res = await completeWrap(campaignId, vehicleId, [], "Ads Auto (validation manuelle)");
  back(`/admin/campagnes/${campaignId}`, "error" in res ? { err: res.error! } : { ok: "Flocage marqué comme posé." });
}

export async function adminMarkRemoved(fd: FormData) {
  await requireAdmin();
  const campaignId = uuid(fd.get("campaignId"));
  await markWrapRemoved(campaignId, uuid(fd.get("vehicleId")));
  back(`/admin/campagnes/${campaignId}`, { ok: "Flocage retiré : le véhicule est de nouveau disponible." });
}

export async function adminStartCampaignAction(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("campaignId"));
  const res = await startCampaign(id);
  back(`/admin/campagnes/${id}`, "error" in res ? { err: res.error! } : { ok: "Campagne démarrée : la marque est prévenue." });
}

export async function adminEndCampaign(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("campaignId"));
  const db = await getDb();
  await db.update(s.campaigns).set({ status: "terminee", endDate: todayBrussels() }).where(and(eq(s.campaigns.id, id), eq(s.campaigns.status, "active")));
  back(`/admin/campagnes/${id}`, { ok: "Campagne terminée. Planifiez le retrait des flocages." });
}

/* =================== Floqueurs =================== */

export async function createWrapper(fd: FormData) {
  await requireAdmin();
  const name = str(fd.get("name"), 120);
  const email = str(fd.get("email"), 160).toLowerCase();
  if (!name || !EMAIL_RE.test(email)) back("/admin/flocage", { err: "Nom et e-mail du floqueur requis." });
  const cities = fd.getAll("cities").filter((c): c is string => typeof c === "string" && (CITIES as readonly string[]).includes(c));
  const db = await getDb();
  await db.insert(s.wrappers).values({
    name,
    email,
    company: str(fd.get("company"), 120) || null,
    phone: str(fd.get("phone"), 40) || null,
    cities,
    defaultCostCents: euros(fd.get("cost")),
    notes: str(fd.get("notes"), 500) || null,
  });
  back("/admin/flocage", { ok: `${name} ajouté aux floqueurs partenaires.` });
}

export async function toggleWrapper(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("wrapperId"));
  const db = await getDb();
  const w = await db.query.wrappers.findFirst({ where: eq(s.wrappers.id, id) });
  if (w) await db.update(s.wrappers).set({ active: !w.active }).where(eq(s.wrappers.id, id));
  revalidatePath("/admin/flocage");
}

/* =================== Versements =================== */

export async function generatePayoutsAction(fd: FormData) {
  await requireAdmin();
  const month = str(fd.get("month"), 10);
  if (!/^\d{4}-\d{2}-01$/.test(month)) back("/admin/versements", { err: "Mois invalide." });
  const res = await generatePayouts(month);
  back(`/admin/versements?mois=${month}`, "error" in res ? { err: res.error! } : { ok: res.created ? `${res.created} versement(s) à effectuer.` : "Rien de nouveau à verser pour ce mois." });
}

export async function markPayoutPaidAction(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("payoutId"));
  const month = str(fd.get("month"), 10);
  await markPayoutPaid(id, str(fd.get("ref"), 80) || null);
  back(`/admin/versements${/^\d{4}-\d{2}-01$/.test(month) ? `?mois=${month}` : ""}`, { ok: "Versement noté comme payé : le prestataire est prévenu." });
}

/* =================== Campagne de test =================== */

/** « Créer mon véhicule de test » : véhicule is_test au nom de l'admin, seul support possible d'une campagne de test. */
export async function createMyTestVehicleAction() {
  const admin = await requireAdmin();
  const v = await createMyTestVehicle({ email: admin.email, name: admin.name });
  redirect(`/admin/campagnes?ok=${encodeURIComponent(`Véhicule de test ${v.code} créé. Créez maintenant sa campagne de test.`)}#test`);
}

export async function deleteTestVehicleAction(fd: FormData) {
  await requireAdmin();
  const res = await deleteTestVehicle(uuid(fd.get("vehicleId")));
  back("/admin/campagnes", "error" in res ? { err: res.error! } : { ok: `Véhicule de test ${res.code} supprimé.` });
}

/** Crée une campagne de test, uniquement sur un véhicule de test (refus serveur sinon, cf. createTestCampaign). */
export async function createTestCampaignAction(fd: FormData) {
  const admin = await requireAdmin();
  const vehicleId = uuid(fd.get("vehicleId"));
  const backTo = str(fd.get("back"), 120).startsWith("/admin") ? str(fd.get("back"), 120) : "/admin/campagnes";
  if (!vehicleId) back(backTo, { err: "Choisissez votre véhicule de test." });
  const km = Number(str(fd.get("kmTarget"), 6).replace(",", "."));
  if (!Number.isFinite(km) || km < 1 || km > 500) back(backTo, { err: "Objectif : entre 1 et 500 km par jour." });
  const res = await createTestCampaign({ adminEmail: admin.email, vehicleId, kmTarget: km });
  if ("error" in res) {
    if (res.campaignId) redirect(`/admin/campagnes/${res.campaignId}?err=${encodeURIComponent(res.error!)}`);
    back(backTo, { err: res.error! });
  }
  redirect(`/admin/campagnes/${res.campaignId}?ok=${encodeURIComponent(`Campagne de test créée pour ${res.vehicleCode}. Ouvrez /conduite sur le téléphone et appuyez sur Démarrer.`)}`);
}

export async function deleteTestCampaignAction(fd: FormData) {
  await requireAdmin();
  const id = uuid(fd.get("campaignId"));
  const res = await deleteTestCampaign(id);
  if ("error" in res) back(`/admin/campagnes/${id}`, { err: res.error! });
  back("/admin/campagnes", { ok: "Campagne de test supprimée, avec ses trajets et ses positions de test." });
}
