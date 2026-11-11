import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { AUTH0_CONFIGURED, DEMO_MODE, STRIPE_BLOCKED, STRIPE_CONFIGURED, VAT_REGIME } from "@/lib/config";
import { STORAGE_BACKEND } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Contrôle de santé pour DigitalOcean App Platform (health_check) : la base répond et les
 * migrations sont passées. 503 sinon, et le déploiement garde l'ancienne version en ligne.
 * Ne renvoie aucun secret, seulement quels services sont actifs.
 */
export async function GET() {
  const started = Date.now();
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json(
      {
        ok: true,
        db: process.env.DATABASE_URL ? "postgres" : "embedded",
        storage: STORAGE_BACKEND,
        demo: DEMO_MODE,
        auth0: AUTH0_CONFIGURED,
        stripe: STRIPE_CONFIGURED,
        // Clé Stripe présente mais TVA non gérée (assujetti sans taux) : paiement en ligne bloqué, repli sur virement.
        stripeBlocked: STRIPE_BLOCKED,
        vatRegime: VAT_REGIME,
        email: Boolean(process.env.SENDGRID_API_KEY),
        ms: Date.now() - started,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    console.error("[health] base indisponible", err);
    return Response.json({ ok: false, error: "database" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
