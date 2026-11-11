"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_MODE, SITE_URL, STRIPE_CONFIGURED } from "@/lib/config";
import { markCampaignPaid } from "@/lib/contracts";
import { getDb, schema as s } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { createCampaignCheckout } from "@/lib/stripe";
import { storeArtwork } from "@/lib/wrapping";

/** Démarre le paiement d'une commande signée : Stripe Checkout, ou paiement de démonstration. */
export async function startPayment(fd: FormData) {
  const user = await getCurrentUser();
  if (user?.role !== "marque" || !user.brandId) redirect("/connexion");
  const id = String(fd.get("campaignId") ?? "");
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: and(eq(s.campaigns.id, id), eq(s.campaigns.brandId, user.brandId)), with: { brand: true } });
  if (!camp || camp.status !== "a-payer" || camp.paymentStatus === "paye" || !camp.plan) redirect(`/commandes/${id}`);
  // Formule pas encore vendue (Pro GPS, boîtier) : une ancienne commande ne peut pas être payée.
  if (!PLANS[camp.plan].available) redirect(`/commandes/${id}?paiement=indisponible`);

  if (STRIPE_CONFIGURED) {
    const session = await createCampaignCheckout({
      campaignId: camp.id,
      contractRef: camp.contractRef,
      customerEmail: user.email,
      customerId: camp.brand.stripeCustomerId,
      planName: PLANS[camp.plan].name,
      unitAmountCents: camp.monthlyPriceCents ?? PLANS[camp.plan].monthlyPriceCents,
      vehicleCount: camp.vehicleCount,
      months: camp.months,
      successUrl: `${SITE_URL}/commandes/${camp.id}?paiement=ok&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${SITE_URL}/commandes/${camp.id}?paiement=annule`,
    });
    await db.update(s.campaigns).set({ stripeCheckoutSessionId: session.id }).where(eq(s.campaigns.id, camp.id));
    redirect(session.url!);
  }

  if (DEMO_MODE) {
    // Sans Stripe, en démonstration : paiement simulé.
    await markCampaignPaid(camp.id);
    redirect(`/commandes/${camp.id}?paiement=ok`);
  }
  redirect(`/commandes/${camp.id}?paiement=virement`);
}

/** La marque dépose ses visuels (PDF, AI, PNG…) : le floqueur les retrouve sur sa fiche d'intervention. */
export async function uploadArtwork(fd: FormData) {
  const user = await getCurrentUser();
  if (user?.role !== "marque" || !user.brandId) redirect("/connexion");
  const id = String(fd.get("campaignId") ?? "");
  const db = await getDb();
  const camp = await db.query.campaigns.findFirst({ where: and(eq(s.campaigns.id, id), eq(s.campaigns.brandId, user.brandId)) });
  if (!camp) redirect("/marque");
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) redirect(`/commandes/${id}?visuels=${encodeURIComponent("Choisissez au moins un fichier.")}#flocage`);
  if (camp.artworkKeys.length + files.length > 20) redirect(`/commandes/${id}?visuels=${encodeURIComponent("20 fichiers maximum : envoyez un ZIP.")}#flocage`);
  const res = await storeArtwork(camp.id, files);
  if ("error" in res) redirect(`/commandes/${id}?visuels=${encodeURIComponent(res.error)}#flocage`);
  await db
    .update(s.campaigns)
    .set({ artworkKeys: [...camp.artworkKeys, ...res.keys] })
    .where(eq(s.campaigns.id, camp.id));
  redirect(`/commandes/${id}?visuels=ok#flocage`);
}
