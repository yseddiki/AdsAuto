import type Stripe from "stripe";
import { eq } from "drizzle-orm";
import { markCampaignPaid } from "@/lib/contracts";
import { getDb, schema as s } from "@/lib/db";
import { stripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** Campagne liée à une facture (champ « parent » des API récentes, avec repli sur l'ancien format). */
function invoiceCampaignId(inv: Stripe.Invoice): string | undefined {
  const anyInv = inv as unknown as {
    parent?: { subscription_details?: { metadata?: Record<string, string> } };
    subscription_details?: { metadata?: Record<string, string> };
    lines?: { data?: { metadata?: Record<string, string> }[] };
  };
  return (
    anyInv.parent?.subscription_details?.metadata?.campaign_id ??
    anyInv.subscription_details?.metadata?.campaign_id ??
    anyInv.lines?.data?.find((l) => l.metadata?.campaign_id)?.metadata?.campaign_id
  );
}

const subId = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id ?? null);

/**
 * Webhook Stripe. Événements à activer dans le tableau de bord Stripe :
 * checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
 * invoice.paid, invoice.payment_failed, customer.subscription.deleted
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return new Response("stripe not configured", { status: 503 });
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("invalid signature", { status: 400 });
  }

  const db = await getDb();
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const sess = event.data.object;
      const campaignId = sess.metadata?.campaign_id;
      if (!campaignId) break;
      const subscription = subId(sess.subscription);
      if (sess.payment_status === "paid") {
        await markCampaignPaid(campaignId, { stripeSubscriptionId: subscription, stripeCheckoutSessionId: sess.id });
      } else if (subscription) {
        await db.update(s.campaigns).set({ stripeSubscriptionId: subscription, stripeCheckoutSessionId: sess.id }).where(eq(s.campaigns.id, campaignId));
      }
      // Abonnement limité à la durée du contrat
      const months = Number(sess.metadata?.months);
      if (subscription && months > 0) {
        const cancelAt = new Date();
        cancelAt.setMonth(cancelAt.getMonth() + months);
        try {
          await stripe().subscriptions.update(subscription, { cancel_at: Math.floor(cancelAt.getTime() / 1000) });
        } catch (e) {
          // Le paiement reste enregistré ; la date de fin peut être fixée à la main dans Stripe.
          console.error("[stripe] cancel_at", e);
        }
      }
      const customer = typeof sess.customer === "string" ? sess.customer : sess.customer?.id;
      if (customer) {
        const camp = await db.query.campaigns.findFirst({ where: eq(s.campaigns.id, campaignId), columns: { brandId: true } });
        if (camp) await db.update(s.brands).set({ stripeCustomerId: customer }).where(eq(s.brands.id, camp.brandId));
      }
      break;
    }
    case "checkout.session.async_payment_failed": {
      const id = event.data.object.metadata?.campaign_id;
      if (id) await db.update(s.campaigns).set({ paymentStatus: "impaye" }).where(eq(s.campaigns.id, id));
      break;
    }
    case "invoice.paid": {
      const id = invoiceCampaignId(event.data.object);
      if (id) await markCampaignPaid(id);
      break;
    }
    case "invoice.payment_failed": {
      const id = invoiceCampaignId(event.data.object);
      if (id) await db.update(s.campaigns).set({ paymentStatus: "impaye" }).where(eq(s.campaigns.id, id));
      break;
    }
    case "customer.subscription.deleted": {
      const id = event.data.object.metadata?.campaign_id;
      if (id) await db.update(s.campaigns).set({ paymentStatus: "annule" }).where(eq(s.campaigns.id, id));
      break;
    }
  }
  return Response.json({ received: true });
}
