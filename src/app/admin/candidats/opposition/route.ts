import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { csvFile, csvResponseHeaders } from "@/lib/csv";
import { todayBrussels } from "@/lib/format";
import { listOptOuts } from "@/lib/optouts";

export const dynamic = "force-dynamic";

/** Export CSV de la liste d'opposition (à croiser avec tout fichier de prospection avant un envoi). Réservé aux administrateurs. */
export async function GET() {
  // Les routes ne passent pas par le layout de /admin : contrôle du rôle ici.
  const user = await getCurrentUser();
  if (user?.role !== "admin") return NextResponse.json({ error: "Accès réservé à Ads Auto." }, { status: 403 });
  const rows = await listOptOuts();
  const csv = csvFile(
    ["E-mail", "Date de la demande", "Source", "Accusé de réception envoyé le"],
    rows.map((o) => [o.email, o.createdAt.toISOString(), o.source, o.ackSentAt?.toISOString() ?? ""]),
  );
  return new NextResponse(csv, { headers: csvResponseHeaders(`liste-opposition-${todayBrussels()}.csv`) });
}
