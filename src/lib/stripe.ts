import "server-only";
import Stripe from "stripe";
import { vatTerms } from "./config";

/**
 * Stripe : abonnement mensuel par campagne (carte, Bancontact → domiciliation SEPA, SEPA).
 * Les moyens de paiement proposés se règlent dans le tableau de bord Stripe
 * (activer « Bancontact » et « Bancontact recurring payments »).
 */
let client: Stripe | null = null;

export function stripe() {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

export async function createCampaignCheckout(o: {
  campaignId: string;
  contractRef: string;
  customerEmail: string;
  customerId?: string | null;
  planName: string;
  unitAmountCents: number;
  vehicleCount: number;
  months: number;
  successUrl: string;
  cancelUrl: string;
}) {
  // Franchise de TVA (COMPANY_VAT_REGIME=franchise) : aucune taxe ajoutée par Stripe, même si un taux est configuré.
  const franchise = vatTerms().franchise;
  const taxRate = franchise ? undefined : process.env.STRIPE_TAX_RATE_ID;
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    ...(o.customerId ? { customer: o.customerId } : { customer_email: o.customerEmail }),
    client_reference_id: o.campaignId,
    locale: "fr",
    line_items: [
      {
        quantity: o.vehicleCount,
        price_data: {
          currency: "eur",
          unit_amount: o.unitAmountCents,
          recurring: { interval: "month" },
          product_data: { name: `Ads Auto ${o.planName} - véhicule floqué`, description: `Campagne ${o.contractRef}, ${o.months} mois` },
        },
        ...(taxRate ? { tax_rates: [taxRate] } : {}),
      },
    ],
    ...(!franchise && process.env.STRIPE_AUTOMATIC_TAX === "true" ? { automatic_tax: { enabled: true } } : {}),
    tax_id_collection: { enabled: true },
    billing_address_collection: "required",
    metadata: { campaign_id: o.campaignId, contract_ref: o.contractRef, months: String(o.months) },
    subscription_data: { metadata: { campaign_id: o.campaignId, contract_ref: o.contractRef, months: String(o.months) } },
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
  });
  return session;
}
