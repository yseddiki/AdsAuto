import { getCurrentUser } from "@/lib/auth";
import { getActiveCampaignIdForBrand, getCampaignView } from "@/lib/data";
import { addDays, mondayOf, todayBrussels } from "@/lib/format";
import { weeklyReportEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

/** Le dernier rapport hebdomadaire de la marque connectée, tel qu'envoyé le lundi. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "marque" || !user.brandId) return Response.redirect(new URL("/connexion?next=/marque", req.url), 303);
  const id = await getActiveCampaignIdForBrand(user.brandId);
  const c = id ? await getCampaignView(id, addDays(mondayOf(todayBrussels()), -1)) : null;
  if (!c) return Response.redirect(new URL("/marque", req.url), 303);
  return new Response(weeklyReportEmail(c).html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
