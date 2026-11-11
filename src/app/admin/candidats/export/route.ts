import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { todayBrussels } from "@/lib/format";
import { LEAD_KM_RANGES, LEAD_SECTORS, LEAD_STATUS, LEAD_VEHICLE_TYPES, labelOf } from "@/lib/owner-leads";
import { applyFilters, loadLeads, readFilters } from "../filters";

export const dynamic = "force-dynamic";

/**
 * Cellule CSV (séparateur « ; », lu tel quel par Excel en français) : guillemets doublés,
 * et apostrophe devant =, +, -, @ pour qu'un tableur n'exécute jamais une formule saisie dans le formulaire.
 */
function cell(v: string | number | null | undefined) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Export CSV des candidats propriétaires, avec les filtres de la page. Réservé aux administrateurs. */
export async function GET(req: Request) {
  // Les routes ne passent pas par le layout de /admin : contrôle du rôle ici.
  const user = await getCurrentUser();
  if (user?.role !== "admin") return NextResponse.json({ error: "Accès réservé à Ads Auto." }, { status: 403 });

  const f = readFilters(new URL(req.url).searchParams);
  const rows = applyFilters(await loadLeads(), f);
  const header = [
    "Reçu le", "Statut", "Prénom et nom", "Société", "Téléphone", "E-mail", "Commune ou code postal", "Type de véhicule", "Nombre de véhicules",
    "Km par jour", "Secteur", "utm_source", "utm_campaign", "utm_content", "ref", "Prochain contact", "Note", "Compte relié", "Consentement le",
  ];
  const lines = rows.map((l) =>
    [
      l.createdAt.toISOString(),
      LEAD_STATUS[l.status].label,
      l.fullName,
      l.company,
      l.phone,
      l.email,
      l.locality,
      labelOf(LEAD_VEHICLE_TYPES, l.vehicleType),
      l.vehicleCount,
      labelOf(LEAD_KM_RANGES, l.kmPerDay),
      labelOf(LEAD_SECTORS, l.sector),
      l.utmSource,
      l.utmCampaign,
      l.utmContent,
      l.ref,
      l.nextContactOn,
      l.note,
      l.providerId ? "oui" : "non",
      l.consentAt.toISOString(),
    ]
      .map(cell)
      .join(";"),
  );
  // BOM UTF-8 : Excel affiche correctement les accents.
  const csv = `﻿${[header.map(cell).join(";"), ...lines].join("\r\n")}\r\n`;
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="candidats-proprietaires-${todayBrussels()}.csv"`,
      "cache-control": "no-store",
    },
  });
}
