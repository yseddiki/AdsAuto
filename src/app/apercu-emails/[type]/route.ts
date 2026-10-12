import { eq } from "drizzle-orm";
import { DEMO_MODE } from "@/lib/config";
import { getActiveCampaignIdForBrand, getCampaignView, getProviderView } from "@/lib/data";
import { getDb, schema as s } from "@/lib/db";
import { DEMO_SUBS } from "@/lib/db/seed";
import { addDays, mondayOf, todayBrussels } from "@/lib/format";
import { dailyObjectivesEmail, objectiveReachedEmail, weeklyReportEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

/** Aperçu des e-mails dans le navigateur, sur les données de démonstration (mode démo uniquement). */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!DEMO_MODE) return new Response("Not found", { status: 404 });
  const { type } = await params;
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
