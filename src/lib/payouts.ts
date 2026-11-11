import "server-only";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb, schema as s } from "./db";
import { addDays, daysBetween, todayBrussels } from "./format";
import { sendEmail } from "./email/send";
import { payoutPaidEmail } from "./email/sales-templates";

/**
 * Versements aux prestataires : montant mensuel fixé dans la convention (offre acceptée),
 * au prorata des jours où le véhicule a roulé floqué pendant le mois.
 */

export function monthStart(day = todayBrussels()) {
  return `${day.slice(0, 7)}-01`;
}
export function monthEnd(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y!, m!, 0)).toISOString().slice(0, 10);
}
export function previousMonth(month = monthStart()) {
  return monthStart(addDays(month, -1));
}

export interface PayoutLine {
  campaignId: string;
  vehicleId: string;
  providerId: string;
  provider: string;
  providerEmail: string;
  brand: string;
  contractRef: string;
  vehicle: string;
  monthlyCents: number;
  days: number;
  daysInMonth: number;
  amountCents: number;
}

/** Calcule ce qui est dû pour un mois (sans rien enregistrer). */
export async function computePayouts(month: string): Promise<PayoutLine[]> {
  const db = await getDb();
  const end = monthEnd(month);
  const daysInMonth = daysBetween(month, end) + 1;
  const rows = await db
    .select({ link: s.campaignVehicles, campaign: s.campaigns, brand: s.brands, vehicle: s.vehicles, offer: s.offers, provider: s.providers })
    .from(s.campaignVehicles)
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.campaignVehicles.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.campaignVehicles.vehicleId))
    .innerJoin(s.offers, and(eq(s.offers.campaignId, s.campaignVehicles.campaignId), eq(s.offers.vehicleId, s.campaignVehicles.vehicleId), eq(s.offers.status, "acceptee")))
    .innerJoin(s.providers, eq(s.providers.id, s.vehicles.providerId))
    // Campagnes de test : jamais de versement.
    .where(and(inArray(s.campaigns.status, ["active", "terminee"]), eq(s.campaigns.isTest, false), isNotNull(s.campaignVehicles.wrappedOn), isNotNull(s.offers.monthlyAmountCents)));

  const lines: PayoutLine[] = [];
  for (const r of rows) {
    const from = [r.campaign.startDate, r.link.wrappedOn!, month].sort().at(-1)!;
    const until = [r.campaign.endDate, end, ...(r.link.wrapStatus === "retire" && r.link.removalOn ? [r.link.removalOn] : []), todayBrussels() < end ? todayBrussels() : end].sort()[0]!;
    if (until < from) continue;
    const days = daysBetween(from, until) + 1;
    const monthly = r.offer.monthlyAmountCents!;
    lines.push({
      campaignId: r.campaign.id,
      vehicleId: r.vehicle.id,
      providerId: r.provider.id,
      provider: r.provider.company ?? `${r.provider.firstName} ${r.provider.lastName}`,
      providerEmail: r.provider.email,
      brand: r.brand.name,
      contractRef: r.campaign.contractRef,
      vehicle: `${r.vehicle.code} · ${r.vehicle.model}${r.vehicle.plate ? ` · ${r.vehicle.plate}` : ""}`,
      monthlyCents: monthly,
      days,
      daysInMonth,
      amountCents: Math.round((monthly * Math.min(days, daysInMonth)) / daysInMonth),
    });
  }
  return lines.sort((a, b) => a.provider.localeCompare(b.provider));
}

/** Enregistre les versements d'un mois terminé (déjà enregistrés : inchangés). */
export async function generatePayouts(month: string) {
  if (monthEnd(month) >= todayBrussels()) return { error: "Le mois n'est pas encore terminé." };
  const lines = await computePayouts(month);
  if (!lines.length) return { created: 0 };
  const db = await getDb();
  const created = await db
    .insert(s.payouts)
    .values(lines.filter((l) => l.amountCents > 0).map((l) => ({ providerId: l.providerId, campaignId: l.campaignId, vehicleId: l.vehicleId, month, days: l.days, amountCents: l.amountCents })))
    .onConflictDoNothing()
    .returning({ id: s.payouts.id });
  return { created: created.length };
}

export async function listPayouts(month?: string) {
  const db = await getDb();
  return db
    .select({ p: s.payouts, provider: s.providers, vehicle: s.vehicles, campaign: s.campaigns, brand: s.brands })
    .from(s.payouts)
    .innerJoin(s.providers, eq(s.providers.id, s.payouts.providerId))
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.payouts.vehicleId))
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.payouts.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .where(month ? eq(s.payouts.month, month) : undefined)
    .orderBy(desc(s.payouts.month), s.providers.lastName);
}

export async function markPayoutPaid(id: string, ref: string | null) {
  const db = await getDb();
  const [p] = await db
    .update(s.payouts)
    .set({ status: "paye", paidAt: new Date(), paymentRef: ref })
    .where(and(eq(s.payouts.id, id), eq(s.payouts.status, "a-payer")))
    .returning();
  if (!p) return;
  const [row] = await db
    .select({ provider: s.providers, vehicle: s.vehicles, brand: s.brands })
    .from(s.payouts)
    .innerJoin(s.providers, eq(s.providers.id, s.payouts.providerId))
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.payouts.vehicleId))
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.payouts.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .where(eq(s.payouts.id, id));
  if (row) {
    await sendEmail(
      payoutPaidEmail({
        name: `${row.provider.firstName} ${row.provider.lastName}`,
        email: row.provider.email,
        month: p.month,
        amountCents: p.amountCents,
        brand: row.brand.name,
        vehicle: `${row.vehicle.model}${row.vehicle.plate ? ` · ${row.vehicle.plate}` : ""}`,
        ref,
      }),
    );
  }
}

export async function providerPayouts(providerId: string) {
  const db = await getDb();
  return db
    .select({ p: s.payouts, brand: s.brands.name, vehicle: s.vehicles.model })
    .from(s.payouts)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.payouts.vehicleId))
    .innerJoin(s.campaigns, eq(s.campaigns.id, s.payouts.campaignId))
    .innerJoin(s.brands, eq(s.brands.id, s.campaigns.brandId))
    .where(eq(s.payouts.providerId, providerId))
    .orderBy(desc(s.payouts.month))
    .limit(24);
}
