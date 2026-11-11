import { eq } from "drizzle-orm";
import { DEMO_MODE } from "@/lib/config";
import { getActiveCampaignIdForBrand, getCampaignView, getProviderView } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { DEMO_SUBS } from "@/lib/db/seed";
import { addDays, mondayOf, todayBrussels } from "@/lib/format";
import { dailyObjectivesEmail, objectiveReachedEmail, weeklyReportEmail } from "@/lib/email/templates";
import {
  brandWelcomeEmail,
  campaignOfferEmail,
  orderReceivedEmail,
  ownerWelcomeEmail,
  paymentConfirmedEmail,
  proposalAcceptedBrandEmail,
  vehicleApprovedEmail,
  vehicleReceivedEmail,
  vehicleRejectedEmail,
  type OrderSummary,
} from "@/lib/email/lifecycle-templates";
import type { OutgoingEmail } from "@/lib/email/send";
import { PLANS, WRAP_DELAY_DAYS, orderTotals } from "@/lib/plans";

export const dynamic = "force-dynamic";

/* E-mails du parcours, sur des données d'exemple fictives (aucune donnée de la base). */
const ZERO_ID = "00000000-0000-0000-0000-000000000000";
const sampleOrder = (): OrderSummary => {
  const t = orderTotals(PLANS.essentiel, 4, 3);
  return {
    to: "exemple@marque.be",
    company: "Brasserie Exemple",
    signerName: "Claire Exemple",
    contractRef: "AM-2026-042",
    planName: PLANS.essentiel.name,
    vehicleCount: 4,
    months: 3,
    cities: ["Bruxelles", "Louvain"],
    unitPriceCents: PLANS.essentiel.monthlyPriceCents,
    monthlyHtCents: t.monthlyHt,
    monthlyTtcCents: t.monthlyTtc,
    totalHtCents: t.totalHt,
    contractId: ZERO_ID,
    campaignId: ZERO_ID,
  };
};
const sampleVehicle = { to: "exemple@proprietaire.be", firstName: "Karim", model: "Renault Master", plate: "1-ABC-123", code: "V048" };

const LIFECYCLE: Record<string, () => OutgoingEmail> = {
  "bienvenue-marque": () => brandWelcomeEmail({ to: "exemple@marque.be", company: "Brasserie Exemple", contactName: "Claire Exemple" }),
  "bienvenue-proprietaire": () => ownerWelcomeEmail({ to: "exemple@proprietaire.be", firstName: "Karim" }),
  "commande-recue": () => orderReceivedEmail(sampleOrder()),
  "paiement-confirme": () =>
    paymentConfirmedEmail({
      to: "exemple@marque.be",
      company: "Brasserie Exemple",
      contractRef: "AM-2026-042",
      campaignId: ZERO_ID,
      vehicleCount: 4,
      wrapDeadline: addDays(todayBrussels(), WRAP_DELAY_DAYS),
      hasArtwork: false,
    }),
  "proposition-acceptee": () => proposalAcceptedBrandEmail({ ...sampleOrder(), proposalRef: "PROP-2026-017" }),
  "vehicule-recu": () => vehicleReceivedEmail({ ...sampleVehicle, photos: 3 }),
  "vehicule-valide": () => vehicleApprovedEmail(sampleVehicle),
  "vehicule-refuse": () => vehicleRejectedEmail({ ...sampleVehicle, reason: "Les photos ne montrent pas l'arrière du véhicule. Envoyez-nous une photo de chaque côté et de l'arrière." }),
  "campagne-proposee": () =>
    campaignOfferEmail({
      to: "exemple@proprietaire.be",
      firstName: "Karim",
      brand: "Brasserie Exemple",
      vehicle: "Renault Master · 1-ABC-123 (V048)",
      duration: "3 mois",
      area: "Bruxelles, Louvain",
      objectives: "Circulation habituelle dans les zones de la campagne",
      monthlyAmountCents: 12000,
    }),
};

/** Aperçu des e-mails dans le navigateur, sur les données de démonstration (mode démo uniquement). */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!DEMO_MODE) return new Response("Not found", { status: 404 });
  const { type } = await params;
  const sample = Object.hasOwn(LIFECYCLE, type) ? LIFECYCLE[type] : undefined;
  if (sample) return new Response(sample().html, { headers: { "content-type": "text/html; charset=utf-8" } });
  const db = await getDb();

  let html: string | null = null;
  if (type === "marque") {
    // Uniquement la campagne de la marque démo : jamais celle d'un vrai client.
    const user = await db.query.users.findFirst({ where: eq(s.users.authSub, DEMO_SUBS.marque) });
    const brand = user ? await db.query.brands.findFirst({ where: eq(s.brands.ownerUserId, user.id) }) : undefined;
    const id = brand ? await getActiveCampaignIdForBrand(brand.id) : null;
    const c = id ? await getCampaignView(id, addDays(mondayOf(todayBrussels()), -1)) : null;
    if (c) html = weeklyReportEmail(c).html;
  } else if (type === "prestataire" || type === "objectif-atteint") {
    const user = await db.query.users.findFirst({ where: eq(s.users.authSub, DEMO_SUBS.prestataire) });
    const prov = user ? await db.query.providers.findFirst({ where: eq(s.providers.userId, user.id) }) : undefined;
    const p = prov ? await getProviderView(prov.id) : null;
    if (p) {
      const reached = p.todayObjectives.find((o) => o.done >= o.target) ?? p.todayObjectives[0];
      html = type === "prestataire" ? dailyObjectivesEmail(p).html : reached ? objectiveReachedEmail(p, reached).html : null;
    }
  }
  if (!html) return new Response("Not found", { status: 404 });
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
