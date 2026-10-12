import { NextResponse } from "next/server";
import { isAuthorizedCron, isDueNow } from "@/lib/cron-auth";
import { campaign, provider } from "@/lib/mock";
import { sendEmail } from "@/lib/email/send";
import { dailyObjectivesEmail } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

/** Chaque matin (7 h, heure de Bruxelles) : objectifs du jour à chaque prestataire en campagne. */
export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isDueNow(req, { hour: 7 })) return NextResponse.json({ job: "daily-objectives", skipped: "envoi prévu à 7 h (Bruxelles) uniquement" });

  // TODO (étape base de données) : boucler sur tous les prestataires ayant une campagne active.
  const providers = [provider];
  const results = await Promise.all(providers.map((p) => sendEmail(dailyObjectivesEmail(p, campaign.brand))));

  return NextResponse.json({ job: "daily-objectives", count: results.length, results });
}
