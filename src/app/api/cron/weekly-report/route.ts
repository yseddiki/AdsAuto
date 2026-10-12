import { NextResponse } from "next/server";
import { isAuthorizedCron, isDueNow } from "@/lib/cron-auth";
import { getCampaignView, listActiveCampaignIds } from "@/lib/data";
import { addDays, mondayOf, todayBrussels } from "@/lib/format";
import { sendEmail } from "@/lib/email/send";
import { weeklyReportEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

/** Chaque lundi (8 h, heure de Bruxelles) : rapport de la semaine écoulée à chaque marque. */
export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isDueNow(req, { hour: 8, weekday: "Mon" })) return NextResponse.json({ job: "weekly-report", skipped: "envoi prévu le lundi à 8 h (Bruxelles) uniquement" });

  const lastSunday = addDays(mondayOf(todayBrussels()), -1);
  const results = [];
  for (const id of await listActiveCampaignIds()) {
    const c = await getCampaignView(id, lastSunday);
    if (c && c.reportRecipients.length) results.push(await sendEmail(weeklyReportEmail(c)));
  }
  return NextResponse.json({ job: "weekly-report", week: lastSunday, count: results.length, results });
}
