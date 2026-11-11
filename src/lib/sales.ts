import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { createBrandContract, insertCampaignWithRef } from "./contracts";
import { addDays, todayBrussels } from "./format";
import { PLANS, WRAP_DELAY_DAYS, orderTotals } from "./plans";
import { sendEmail } from "./email/send";
import { proposalAcceptedInternalEmail, proposalDeclinedInternalEmail, proposalViewedInternalEmail } from "./email/sales-templates";
import { proposalAcceptedBrandEmail, sendQuietly } from "./email/lifecycle-templates";
import type { CurrentUser } from "./auth";

/**
 * Outil de vente Ads Auto : prospects (CRM), propositions commerciales envoyées par lien,
 * acceptation par la marque → campagne + contrat → signature → paiement (parcours de commande habituel).
 */

export const SALES_INBOX = process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";

export const PROSPECT_STATUS = {
  "a-contacter": { label: "À contacter", cls: "bg-line-soft text-ink" },
  contacte: { label: "Contacté", cls: "bg-band-soft text-ink" },
  rdv: { label: "Rendez-vous", cls: "bg-brand-soft text-brand" },
  proposition: { label: "Proposition envoyée", cls: "bg-brand text-paper" },
  gagne: { label: "Gagné", cls: "bg-ok-soft text-ok" },
  perdu: { label: "Perdu", cls: "bg-danger-soft text-danger" },
} as const;
export type ProspectStatus = keyof typeof PROSPECT_STATUS;
export const PROSPECT_STATUSES = Object.keys(PROSPECT_STATUS) as ProspectStatus[];

export const PROPOSAL_STATUS = {
  brouillon: { label: "Brouillon", cls: "bg-line-soft text-muted" },
  envoyee: { label: "Envoyée", cls: "bg-band-soft text-ink" },
  vue: { label: "Consultée", cls: "bg-brand-soft text-brand" },
  acceptee: { label: "Acceptée", cls: "bg-ok-soft text-ok" },
  refusee: { label: "Refusée", cls: "bg-danger-soft text-danger" },
  expiree: { label: "Expirée", cls: "bg-line-soft text-muted" },
} as const;

export const SECTORS = [
  "Restauration & cafés",
  "Brasserie & boissons",
  "Commerce de détail",
  "Immobilier",
  "Automobile & mobilité",
  "Sport & bien-être",
  "Santé",
  "Banque & assurance",
  "Énergie & services",
  "Télécom & tech",
  "Enseignement & formation",
  "Événementiel & culture",
  "Pouvoirs publics & associations",
  "Autre",
] as const;

export const SOURCES = { prospection: "Prospection", devis: "Demande de devis", recommandation: "Recommandation", salon: "Salon / événement", entrant: "Contact entrant" } as const;

export const ACTIVITY_KINDS = { appel: "Appel", email: "E-mail", rdv: "Rendez-vous", note: "Note", proposition: "Proposition", statut: "Statut" } as const;

/** Hypothèse d'audience : personnes exposées par km parcouru en zone urbaine (ordre de grandeur prudent, réglable). */
export const CONTACTS_PER_KM = Number(process.env.CONTACTS_PER_KM ?? 40);
/** Km par semaine retenus pour un véhicule non encore choisi. */
const DEFAULT_KM_PER_WEEK = 450;

export function newToken() {
  return randomBytes(18).toString("base64url");
}

export async function nextProposalRef() {
  const db = await getDb();
  const year = todayBrussels().slice(0, 4);
  const rows = await db
    .select({ max: sql<number | null>`max(substring(${s.proposals.reference} from 11)::int)` })
    .from(s.proposals)
    .where(sql`${s.proposals.reference} like ${`PROP-${year}-%`}`);
  return `PROP-${year}-${String((rows[0]?.max ?? 0) + 1).padStart(3, "0")}`;
}

/** Visibilité estimée d'une flotte, à partir des km habituels des véhicules choisis (ou d'une moyenne). */
export function estimateReach(vehicleCount: number, kmPerWeek: number[], months: number) {
  const known = kmPerWeek.slice(0, vehicleCount);
  const weekly = known.reduce((a, b) => a + b, 0) + Math.max(0, vehicleCount - known.length) * DEFAULT_KM_PER_WEEK;
  const kmPerMonth = Math.round((weekly * 52) / 12);
  return { kmPerMonth, kmTotal: kmPerMonth * months, contactsPerMonth: kmPerMonth * CONTACTS_PER_KM, contactsTotal: kmPerMonth * months * CONTACTS_PER_KM };
}

export function proposalTotals(p: { plan: "essentiel" | "pro"; vehicleCount: number; months: number; monthlyPriceCents: number }) {
  const plan = PLANS[p.plan];
  const t = orderTotals({ ...plan, monthlyPriceCents: p.monthlyPriceCents }, p.vehicleCount, p.months);
  const listMonthly = plan.monthlyPriceCents * p.vehicleCount;
  return { ...t, listMonthlyHt: listMonthly, discountPct: listMonthly > 0 ? Math.round((1 - t.monthlyHt / listMonthly) * 100) : 0 };
}

export async function logActivity(prospectId: string | null | undefined, kind: keyof typeof ACTIVITY_KINDS, body: string) {
  if (!prospectId) return;
  const db = await getDb();
  await db.insert(s.prospectActivities).values({ prospectId, kind, body: body.slice(0, 2000) });
  await db.update(s.prospects).set({ updatedAt: new Date() }).where(eq(s.prospects.id, prospectId));
}

type Proposal = typeof s.proposals.$inferSelect;

/** Statut affiché : une proposition non acceptée dont la date de validité est passée est expirée. */
export function effectiveStatus(p: Pick<Proposal, "status" | "validUntil">, today = todayBrussels()): Proposal["status"] {
  if ((p.status === "envoyee" || p.status === "vue" || p.status === "brouillon") && p.validUntil < today) return "expiree";
  return p.status;
}

export async function getProposalByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) return null;
  const db = await getDb();
  return (await db.query.proposals.findFirst({ where: eq(s.proposals.token, token) })) ?? null;
}

/** Première ouverture par le client : statut « consultée » et notification à Ads Auto (une seule fois). */
export async function recordProposalView(p: Proposal) {
  const db = await getDb();
  const [row] = await db
    .update(s.proposals)
    .set({ viewCount: sql`${s.proposals.viewCount} + 1`, viewedAt: sql`coalesce(${s.proposals.viewedAt}, now())`, status: p.status === "envoyee" ? "vue" : p.status })
    .where(eq(s.proposals.id, p.id))
    .returning();
  if (row && !p.viewedAt && p.status === "envoyee") {
    await logActivity(p.prospectId, "proposition", `${p.reference} consultée par le client.`);
    await sendEmail(proposalViewedInternalEmail(row, SALES_INBOX));
  }
}

/** Véhicules mis en avant dans la proposition (codes choisis par Ads Auto). */
export async function proposalVehicles(codes: string[]) {
  if (!codes.length) return [];
  const db = await getDb();
  const rows = await db.select().from(s.vehicles).where(inArray(s.vehicles.code, codes));
  return codes.map((c) => rows.find((r) => r.code === c)).filter((v): v is NonNullable<typeof v> => Boolean(v));
}

export type AcceptInput = { company: string; vatNumber: string; address: string; signerName: string };

/**
 * La marque (connectée) accepte la proposition : sa société est complétée, une campagne « à signer » est créée
 * avec le prix négocié, puis le contrat. Renvoie l'id de la campagne (page de commande : signer → payer).
 */
export async function acceptProposal(p: Proposal, user: CurrentUser, input: AcceptInput): Promise<{ campaignId: string } | { error: string }> {
  if (!user.brandId) return { error: "Compte marque requis." };
  const status = effectiveStatus(p);
  if (status === "acceptee" && p.campaignId) return { campaignId: p.campaignId };
  if (status !== "envoyee" && status !== "vue") return { error: status === "expiree" ? "Cette proposition a expiré : demandez-nous une mise à jour." : "Cette proposition n'est plus disponible." };
  // Formule pas encore vendue (Pro GPS, boîtier) : aucune commande possible, même sur une ancienne proposition.
  if (!PLANS[p.plan].available) return { error: `La formule ${PLANS[p.plan].name} n'est pas encore disponible. Contactez-nous : nous vous envoyons une proposition à jour.` };

  const db = await getDb();
  // Verrou : une seule acceptation, même en cas de double clic.
  const [claimed] = await db
    .update(s.proposals)
    .set({ status: "acceptee", respondedAt: new Date() })
    .where(and(eq(s.proposals.id, p.id), inArray(s.proposals.status, ["envoyee", "vue"])))
    .returning();
  if (!claimed) return { error: "Cette proposition a déjà reçu une réponse." };

  await db.update(s.brands).set({ name: input.company, vatNumber: input.vatNumber || null, address: input.address }).where(eq(s.brands.id, user.brandId));

  const start = addDays(todayBrussels(), WRAP_DELAY_DAYS);
  const campaignId = await insertCampaignWithRef({
    brandId: user.brandId,
    name: p.title,
    status: "a-signer",
    startDate: start,
    endDate: addDays(start, p.months * 30 - 1),
    reportRecipients: [user.email, ...(p.email && p.email.toLowerCase() !== user.email.toLowerCase() ? [p.email] : [])],
    plan: p.plan,
    vehicleCount: p.vehicleCount,
    months: p.months,
    monthlyPriceCents: p.monthlyPriceCents,
    cities: p.cities,
    vehicleMix: p.vehicleMix,
    wrap: p.wrap,
    preferredVehicleCodes: p.vehicleCodes,
  });
  if (!campaignId) {
    await db.update(s.proposals).set({ status: p.status, respondedAt: null }).where(eq(s.proposals.id, p.id));
    return { error: "Réessayez dans un instant." };
  }
  const contract = await createBrandContract(campaignId, { name: input.signerName, email: user.email });
  await db.update(s.proposals).set({ campaignId }).where(eq(s.proposals.id, p.id));
  if (p.prospectId) {
    await db.update(s.prospects).set({ status: "gagne", brandId: user.brandId, nextAction: "Suivre signature et paiement", nextActionOn: todayBrussels() }).where(eq(s.prospects.id, p.prospectId));
    await logActivity(p.prospectId, "proposition", `${p.reference} acceptée par ${input.signerName} (${user.email}). Contrat à signer.`);
  }
  await sendEmail(proposalAcceptedInternalEmail({ ...claimed, company: input.company }, input.signerName, SALES_INBOX));
  // Confirmation à la marque (connecté + contact de la proposition), une fois : l'acceptation est verrouillée plus haut.
  await sendQuietly("proposition acceptée (marque)", () => {
    const t = proposalTotals(p);
    return proposalAcceptedBrandEmail({
      to: [user.email, ...(p.email && p.email.toLowerCase() !== user.email.toLowerCase() ? [p.email] : [])],
      company: input.company,
      signerName: input.signerName,
      proposalRef: p.reference,
      contractRef: contract.reference,
      planName: PLANS[p.plan].name,
      vehicleCount: p.vehicleCount,
      months: p.months,
      cities: p.cities,
      unitPriceCents: p.monthlyPriceCents,
      monthlyHtCents: t.monthlyHt,
      monthlyTtcCents: t.monthlyTtc,
      totalHtCents: t.totalHt,
      contractId: contract.id,
      campaignId,
    });
  });
  return { campaignId };
}

export async function declineProposal(p: Proposal, reason: string) {
  const status = effectiveStatus(p);
  if (status !== "envoyee" && status !== "vue") return false;
  const db = await getDb();
  const [row] = await db
    .update(s.proposals)
    .set({ status: "refusee", respondedAt: new Date(), declineReason: reason || null })
    .where(and(eq(s.proposals.id, p.id), inArray(s.proposals.status, ["envoyee", "vue"])))
    .returning();
  if (!row) return false;
  await logActivity(p.prospectId, "proposition", `${p.reference} déclinée par le client${reason ? ` : « ${reason} »` : "."}`);
  if (p.prospectId) await db.update(s.prospects).set({ nextAction: "Comprendre le refus et relancer", nextActionOn: addDays(todayBrussels(), 2) }).where(eq(s.prospects.id, p.prospectId));
  await sendEmail(proposalDeclinedInternalEmail(row, SALES_INBOX));
  return true;
}
