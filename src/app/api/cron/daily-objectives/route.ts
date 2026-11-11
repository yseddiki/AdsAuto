import { NextResponse } from "next/server";
import { isAuthorizedCron, isDueNow } from "@/lib/cron-auth";
import { getProviderView, listProvidersInActiveCampaigns } from "@/lib/data";
import { sendEmail } from "@/lib/email/send";
import { purgeOldPositions } from "@/lib/gps";
import { purgeExpiredDocuments } from "@/lib/documents";
import { dailyObjectivesEmail } from "@/lib/email/templates";
import { sendInactivityReminders } from "@/lib/inactivity";
import { closeStaleTrips } from "@/lib/trips";

export const dynamic = "force-dynamic";

/** Chaque matin (7 h, heure de Bruxelles) : objectifs du jour à chaque prestataire en campagne. */
export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isDueNow(req, { hour: 7 })) return NextResponse.json({ job: "daily-objectives", skipped: "envoi prévu à 7 h (Bruxelles) uniquement" });

  const results = [];
  for (const id of await listProvidersInActiveCampaigns()) {
    const p = await getProviderView(id);
    if (p?.todayObjectives.length) results.push(await sendEmail(dailyObjectivesEmail(p)));
  }
  // RGPD : suppression des positions GPS plus anciennes que la durée de conservation annoncée.
  const purge = await purgeOldPositions();
  // RGPD : pièces d'identité non vérifiées après 30 jours, et fichiers à supprimer restés en stockage.
  const documents = await purgeExpiredDocuments();
  // Trajets oubliés ouverts (plus de 12 h sans position) : clôturés au dernier point.
  const staleTrips = await closeStaleTrips();
  // Véhicules en campagne sans trajet depuis 2 jours ouvrés : rappel au propriétaire, une seule fois.
  const inactivity = await sendInactivityReminders();
  return NextResponse.json({ job: "daily-objectives", count: results.length, results, purge, documents, staleTrips, inactivity });
}
