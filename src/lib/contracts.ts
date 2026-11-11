import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { brandContractPdf, providerContractPdf, stampSimpleSignature } from "./contract-pdf";
import * as docusign from "./docusign";
import { DOCUSIGN_CONFIGURED, SITE_URL } from "./config";
import { addDays, frDay, todayBrussels } from "./format";
import { PLANS, WRAP_DELAY_DAYS, euro, orderTotals } from "./plans";
import { getFile, putFile } from "./storage";
import { campaignReadyInternalEmail } from "./email/sales-templates";
import { paymentConfirmedEmail, sendQuietly } from "./email/lifecycle-templates";
import type { CurrentUser } from "./auth";

type Contract = typeof s.contracts.$inferSelect;

const today = () => frDay(todayBrussels(), { day: "numeric", month: "long", year: "numeric" });

/** Référence de campagne unique : AM-AAAA-NNN */
export async function nextCampaignRef() {
  const db = await getDb();
  const year = todayBrussels().slice(0, 4);
  const rows = await db
    .select({ max: sql<number | null>`max(substring(${s.campaigns.contractRef} from 9)::int)` })
    .from(s.campaigns)
    .where(sql`${s.campaigns.contractRef} like ${`AM-${year}-%`}`);
  return `AM-${year}-${String((rows[0]?.max ?? 0) + 1).padStart(3, "0")}`;
}

/* ---------------- Création ---------------- */

type NewCampaign = Omit<typeof s.campaigns.$inferInsert, "contractRef">;

/** Insère une campagne avec la prochaine référence libre (réessaie si deux commandes arrivent en même temps). */
export async function insertCampaignWithRef(values: NewCampaign): Promise<string | null> {
  const db = await getDb();
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await nextCampaignRef();
    const [row] = await db
      .insert(s.campaigns)
      .values({ ...values, contractRef: ref })
      .onConflictDoNothing({ target: s.campaigns.contractRef })
      .returning({ id: s.campaigns.id });
    if (row) return row.id;
  }
  return null;
}

export async function createBrandContract(campaignId: string, signer: { name: string; email: string }) {
  const db = await getDb();
  const c = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), with: { brand: true } });
  if (!c || !c.plan) throw new Error("Campagne introuvable");
  const plan = PLANS[c.plan];
  const unit = { ...plan, monthlyPriceCents: c.monthlyPriceCents ?? plan.monthlyPriceCents };
  const t = orderTotals(unit, c.vehicleCount, c.months);
  const pdf = await brandContractPdf({
    reference: c.contractRef,
    date: today(),
    brand: { name: c.brand.name, vatNumber: c.brand.vatNumber, address: c.brand.address },
    signer,
    plan: { name: plan.name, trackingLabel: plan.trackingLabel },
    vehicleCount: c.vehicleCount,
    vehicleMix: c.vehicleMix ?? "Mixte",
    wrap: c.wrap ?? "Flocage complet",
    cities: c.cities,
    preferredVehicles: c.preferredVehicleCodes,
    months: c.months,
    wrapDelayDays: WRAP_DELAY_DAYS,
    unitPrice: euro(unit.monthlyPriceCents),
    monthlyHt: euro(t.monthlyHt),
    monthlyVat: euro(t.monthlyVat),
    monthlyTtc: euro(t.monthlyTtc),
  });
  const pdfKey = await putFile(`contrats/${c.contractRef}.pdf`, pdf, "application/pdf");
  const [contract] = await db
    .insert(s.contracts)
    .values({ kind: "marque", reference: c.contractRef, campaignId: c.id, brandId: c.brandId, signerName: signer.name, signerEmail: signer.email, pdfKey })
    .returning();
  return contract;
}

export async function createProviderContract(offerId: string) {
  const db = await getDb();
  const o = await db.query.offers.findFirst({ where: eq(s.offers.id, offerId), with: { campaign: { with: { brand: true } }, vehicle: true } });
  if (!o?.vehicle.providerId) throw new Error("Offre introuvable");
  const existing = await db.query.contracts.findFirst({ where: and(eq(s.contracts.offerId, offerId), sql`${s.contracts.status} <> 'annule'`) });
  if (existing) return existing;
  const p = await db.query.providers.findFirst({ where: eq(s.providers.id, o.vehicle.providerId) });
  if (!p) throw new Error("Prestataire introuvable");
  const reference = `PR-${todayBrussels().slice(0, 4)}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const name = `${p.firstName} ${p.lastName}`;
  const plan = o.campaign.plan ? PLANS[o.campaign.plan] : PLANS.essentiel;
  const pdf = await providerContractPdf({
    reference,
    date: today(),
    provider: { name, company: p.company, email: p.email },
    vehicle: { model: o.vehicle.model, plate: o.vehicle.plate, code: o.vehicle.code },
    brand: o.campaign.brand.name,
    duration: o.duration,
    area: o.area,
    objectives: o.objectivesSummary,
    monthlyAmount: o.monthlyAmountCents ? euro(o.monthlyAmountCents) : null,
    trackingLabel: plan.trackingLabel,
  });
  const pdfKey = await putFile(`contrats/${reference}.pdf`, pdf, "application/pdf");
  const [contract] = await db
    .insert(s.contracts)
    .values({ kind: "prestataire", reference, campaignId: o.campaignId, offerId: o.id, providerId: p.id, signerName: name, signerEmail: p.email, pdfKey })
    .returning();
  return contract;
}

/* ---------------- Accès ---------------- */

export async function getContractFor(user: CurrentUser, contractId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(contractId)) return null;
  const db = await getDb();
  const c = await db.query.contracts.findFirst({ where: eq(s.contracts.id, contractId) });
  if (!c) return null;
  if (user.role === "admin") return c;
  if (c.kind === "marque" && user.role === "marque" && c.brandId && c.brandId === user.brandId) return c;
  if (c.kind === "prestataire" && user.role === "prestataire" && c.providerId && c.providerId === user.providerId) return c;
  return null;
}

/* ---------------- Signature ---------------- */

/** DocuSign configuré : renvoie l'URL de signature (crée l'enveloppe si besoin). Sinon null → signature simple. */
export async function startDocusignSigning(c: Contract): Promise<string | null> {
  if (!DOCUSIGN_CONFIGURED) return null;
  const db = await getDb();
  let envelopeId = c.docusignEnvelopeId;
  if (!envelopeId) {
    const pdf = await getFile(c.pdfKey);
    if (!pdf) throw new Error("PDF du contrat introuvable");
    envelopeId = await docusign.createEnvelope({
      pdf,
      fileName: `${c.reference}.pdf`,
      subject: `Ads Auto : contrat ${c.reference} à signer`,
      signerName: c.signerName,
      signerEmail: c.signerEmail,
      clientUserId: c.id,
      webhookUrl: `${SITE_URL}/api/docusign/webhook`,
    });
    await db.update(s.contracts).set({ docusignEnvelopeId: envelopeId, signatureProvider: "docusign" }).where(eq(s.contracts.id, c.id));
  }
  return docusign.signingUrl({ envelopeId, signerName: c.signerName, signerEmail: c.signerEmail, clientUserId: c.id, returnUrl: `${SITE_URL}/contrats/${c.id}/retour` });
}

/** Relit le statut DocuSign et, si signé, stocke le PDF signé. */
export async function syncDocusign(c: Contract) {
  if (!c.docusignEnvelopeId || c.status !== "a-signer") return c.status;
  const st = await docusign.envelopeStatus(c.docusignEnvelopeId);
  const db = await getDb();
  if (st.status === "completed") {
    const signed = await docusign.signedDocument(c.docusignEnvelopeId);
    const key = await putFile(`contrats/${c.reference}-signe.pdf`, signed, "application/pdf");
    const done = await markSigned(c.id, { signedPdfKey: key, signedAt: st.completedDateTime ? new Date(st.completedDateTime) : new Date() });
    return done ? "signe" : c.status;
  }
  if (st.status === "declined" || st.status === "voided") {
    await db.update(s.contracts).set({ status: "refuse" }).where(and(eq(s.contracts.id, c.id), eq(s.contracts.status, "a-signer")));
    return "refuse";
  }
  return c.status;
}

/** Signature électronique simple : nom saisi + case cochée, avec certificat ajouté au PDF. */
export async function signSimple(c: Contract, ev: { name: string; ip: string; userAgent: string }) {
  if (c.status !== "a-signer") return false;
  const original = await getFile(c.pdfKey);
  if (!original) throw new Error("PDF du contrat introuvable");
  const signedAt = new Date();
  const evidence = {
    name: ev.name,
    email: c.signerEmail,
    signedAt: signedAt.toLocaleString("fr-BE", { timeZone: "Europe/Brussels" }) + " (Europe/Bruxelles)",
    ip: ev.ip,
    userAgent: ev.userAgent.slice(0, 300),
    documentSha256: createHash("sha256").update(original).digest("hex"),
    reference: c.reference,
  };
  const signed = await stampSimpleSignature(original, evidence);
  const key = await putFile(`contrats/${c.reference}-signe.pdf`, signed, "application/pdf");
  const db = await getDb();
  await db.update(s.contracts).set({ signatureProvider: "simple", signatureEvidence: evidence }).where(eq(s.contracts.id, c.id));
  return markSigned(c.id, { signedPdfKey: key, signedAt });
}

/** Passe le contrat à « signé » (une seule fois) puis déclenche la suite. */
async function markSigned(contractId: string, v: { signedPdfKey: string; signedAt: Date }) {
  const db = await getDb();
  const [c] = await db
    .update(s.contracts)
    .set({ status: "signe", signedPdfKey: v.signedPdfKey, signedAt: v.signedAt })
    .where(and(eq(s.contracts.id, contractId), eq(s.contracts.status, "a-signer")))
    .returning();
  if (!c) return false;

  if (c.kind === "marque") {
    const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, c.campaignId) });
    if (camp) {
      if (camp.paymentStatus === "paye") {
        // Déjà payé : passage en préparation conditionnel, pour ne prévenir qu'une fois (voir markCampaignPaid).
        await db.update(s.campaigns).set({ signedAt: v.signedAt }).where(eq(s.campaigns.id, camp.id));
        const [ready] = await db
          .update(s.campaigns)
          .set({ status: "en-preparation", wrapDeadline: addDays(todayBrussels(), WRAP_DELAY_DAYS) })
          .where(and(eq(s.campaigns.id, camp.id), inArray(s.campaigns.status, ["a-signer", "a-payer"])))
          .returning({ id: s.campaigns.id });
        if (ready) await notifyReadyForWrap(camp.id);
      } else {
        await db.update(s.campaigns).set({ signedAt: v.signedAt, status: "a-payer" }).where(eq(s.campaigns.id, camp.id));
      }
    }
  } else if (c.offerId) {
    const offer = await db.query.offers.findFirst({ where: eq(s.offers.id, c.offerId), with: { vehicle: true } });
    if (offer) {
      await db.update(s.offers).set({ status: "acceptee", respondedAt: new Date() }).where(eq(s.offers.id, offer.id));
      await db
        .insert(s.campaignVehicles)
        .values({ campaignId: offer.campaignId, vehicleId: offer.vehicleId, label: `${offer.vehicle.model.split(" ").slice(-1)[0]} ${offer.vehicle.code}` })
        .onConflictDoNothing();
      await db.update(s.vehicles).set({ status: "en-campagne" }).where(eq(s.vehicles.id, offer.vehicleId));
    }
  }
  return true;
}

/* ---------------- Paiement ---------------- */

/**
 * Signé et payé (appelé une seule fois, sur la transition vers « en préparation ») :
 * prévenir Ads Auto (véhicules à proposer, floqueur à planifier) et confirmer le paiement à la marque.
 * Un échec d'envoi ne remonte jamais : le paiement reste enregistré.
 */
async function notifyReadyForWrap(campaignId: string) {
  const db = await getDb();
  const c = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), with: { brand: true } }).catch(() => undefined);
  if (!c) return;
  const ops = process.env.ADSMOVE_OPS_EMAIL ?? process.env.ADSMOVE_SALES_EMAIL ?? "contact@adsauto.be";
  await sendQuietly("campagne prête (interne)", () =>
    campaignReadyInternalEmail({ brand: c.brand.name, contractRef: c.contractRef, vehicleCount: c.vehicleCount, wrapDeadline: c.wrapDeadline }, ops),
  );
  await sendQuietly("paiement confirmé", async () => {
    let to = c.reportRecipients;
    if (!to.length && c.brand.ownerUserId) {
      const owner = await db.query.users.findFirst({ where: eq(s.users.id, c.brand.ownerUserId), columns: { email: true } });
      to = owner ? [owner.email] : [];
    }
    return paymentConfirmedEmail({
      to,
      company: c.brand.name,
      contractRef: c.contractRef,
      campaignId: c.id,
      vehicleCount: c.vehicleCount,
      wrapDeadline: c.wrapDeadline,
      hasArtwork: c.artworkKeys.length > 0,
    });
  });
}

/** Paiement confirmé (Stripe, ou manuellement par l'admin pour un virement). */
export async function markCampaignPaid(campaignId: string, extra: { stripeSubscriptionId?: string | null; stripeCheckoutSessionId?: string | null } = {}) {
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId) });
  if (!camp) return;
  const signed = camp.status === "a-payer" || camp.signedAt !== null;
  await db
    .update(s.campaigns)
    .set({
      paymentStatus: "paye",
      paidAt: camp.paidAt ?? new Date(),
      ...(extra.stripeSubscriptionId ? { stripeSubscriptionId: extra.stripeSubscriptionId } : {}),
      ...(extra.stripeCheckoutSessionId ? { stripeCheckoutSessionId: extra.stripeCheckoutSessionId } : {}),
    })
    .where(eq(s.campaigns.id, campaignId));
  if (!signed) return;
  // Transition conditionnelle : le webhook Stripe (checkout + invoice.paid), le retour de paiement et l'admin
  // peuvent appeler cette fonction pour la même campagne ; un seul appel passe la campagne en préparation et prévient.
  const [ready] = await db
    .update(s.campaigns)
    .set({ status: "en-preparation", wrapDeadline: addDays(todayBrussels(), WRAP_DELAY_DAYS) })
    .where(and(eq(s.campaigns.id, campaignId), inArray(s.campaigns.status, ["a-payer", "a-signer"])))
    .returning({ id: s.campaigns.id });
  if (ready) await notifyReadyForWrap(campaignId);
}
