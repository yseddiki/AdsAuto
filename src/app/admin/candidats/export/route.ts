import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { todayBrussels } from "@/lib/format";
import { LEAD_KM_RANGES, LEAD_SECTORS, LEAD_STATUS, labelOf } from "@/lib/owner-leads";
import { colorLabel, placementLabels, vehicleTypeLabel } from "@/lib/vehicle-options";
import { csvFile, csvResponseHeaders } from "@/lib/csv";
import { listOptOuts } from "@/lib/optouts";
import { applyFilters, loadLeads, readFilters } from "../filters";

export const dynamic = "force-dynamic";

/** Export CSV des candidats propriétaires, avec les filtres de la page. Réservé aux administrateurs. */
export async function GET(req: Request) {
  // Les routes ne passent pas par le layout de /admin : contrôle du rôle ici.
  const user = await getCurrentUser();
  if (user?.role !== "admin") return NextResponse.json({ error: "Accès réservé à Ads Auto." }, { status: 403 });

  const f = readFilters(new URL(req.url).searchParams);
  const [leads, optouts] = await Promise.all([loadLeads(), listOptOuts()]);
  const rows = applyFilters(leads, f);
  const opposed = new Set(optouts.map((o) => o.email));
  const header = [
    "Reçu le", "Statut", "Prénom et nom", "Société", "Téléphone", "E-mail", "Commune ou code postal", "Type de véhicule", "Marque", "Modèle", "Couleur", "Emplacements acceptés", "Nombre de véhicules",
    "Km par jour", "Secteur", "utm_source", "utm_campaign", "utm_content", "ref", "Prochain contact", "Note", "Journal automatique", "Compte relié", "Consentement le", "Liste d'opposition",
  ];
  const lines = rows.map((l) => [
    l.createdAt.toISOString(),
    LEAD_STATUS[l.status].label,
    l.fullName,
    l.company,
    l.phone,
    l.email,
    l.locality,
    vehicleTypeLabel(l.vehicleType),
    l.vehicleMake,
    l.vehicleModel,
    colorLabel(l.vehicleColor),
    placementLabels(l.placements, l.vehicleType).join(", "),
    l.vehicleCount,
    labelOf(LEAD_KM_RANGES, l.kmPerDay),
    labelOf(LEAD_SECTORS, l.sector),
    l.utmSource,
    l.utmCampaign,
    l.utmContent,
    l.ref,
    l.nextContactOn,
    l.note,
    l.events.map((e) => `${e.at.slice(0, 10)} ${e.text}`).join(" | "),
    l.providerId ? "oui" : "non",
    l.consentAt.toISOString(),
    opposed.has(l.email.toLowerCase()) ? "oui" : "non",
  ]);
  return new NextResponse(csvFile(header, lines), { headers: csvResponseHeaders(`candidats-proprietaires-${todayBrussels()}.csv`) });
}
