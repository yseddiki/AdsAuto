import { campaign, DEMO_MODE, provider } from "@/lib/mock";
import { dailyObjectivesEmail, objectiveReachedEmail, weeklyReportEmail } from "@/lib/email/templates";

/** Aperçu des e-mails dans le navigateur (données de démonstration uniquement). */
export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!DEMO_MODE) return new Response("Not found", { status: 404 });
  const { type } = await params;
  const mail =
    type === "prestataire"
      ? dailyObjectivesEmail(provider, campaign.brand)
      : type === "objectif-atteint"
        ? objectiveReachedEmail(provider, provider.todayObjectives[1])
        : type === "marque"
          ? weeklyReportEmail(campaign)
          : null;
  if (!mail) return new Response("Not found", { status: 404 });
  return new Response(mail.html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
