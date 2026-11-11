import { getCurrentUser } from "@/lib/auth";
import { getCampaignView } from "@/lib/data";
import { addDays, mondayOf, todayBrussels } from "@/lib/format";
import { weeklyReportEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

/** Admin : dernier rapport hebdomadaire d'une campagne, tel que la marque le reçoit le lundi. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (user?.role !== "admin") return Response.redirect(new URL(`/connexion?next=/marque/apercu/${encodeURIComponent(id)}`, req.url), 303);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("introuvable", { status: 404 });
  // ?semaine=en-cours : la semaine en cours (utile pour voir un trajet de test du jour dans le rapport).
  const current = new URL(req.url).searchParams.get("semaine") === "en-cours";
  const c = await getCampaignView(id, current ? todayBrussels() : addDays(mondayOf(todayBrussels()), -1));
  if (!c) return new Response("introuvable", { status: 404 });
  return new Response(weeklyReportEmail(c).html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
}
