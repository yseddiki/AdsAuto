import { desc } from "drizzle-orm";
import { getDb, schema as s } from "@/lib/db";
import { LEAD_SECTORS, LEAD_STATUSES, type LeadStatus } from "@/lib/owner-leads";
import { isPlacementId, vehicleTypeOf } from "@/lib/vehicle-options";

/** Filtres de la liste des candidats, lus dans l'URL (page et export CSV partagent la même logique). */
/** `type` : voiture, camionnette ou camion ; `emplacement` : candidats qui acceptent un flocage à cet endroit. */
export type LeadFilters = { statut: LeadStatus | "tous" | ""; secteur: string; commune: string; source: string; type: string; emplacement: string };

export type OwnerLead = typeof s.ownerLeads.$inferSelect;

const one = (v: string | string[] | undefined | null) => (Array.isArray(v) ? v[0] : v) ?? "";

export function readFilters(q: Record<string, string | string[] | undefined> | URLSearchParams): LeadFilters {
  const get = (k: string) => one(q instanceof URLSearchParams ? q.get(k) : q[k]).trim();
  const statut = get("statut");
  const secteur = get("secteur");
  return {
    statut: statut === "tous" ? "tous" : LEAD_STATUSES.includes(statut as LeadStatus) ? (statut as LeadStatus) : "",
    secteur: LEAD_SECTORS.some((x) => x.id === secteur) ? secteur : "",
    commune: get("commune").slice(0, 80),
    source: get("source").slice(0, 120),
    type: vehicleTypeOf(get("type")) ?? "",
    emplacement: isPlacementId(get("emplacement")) ? get("emplacement") : "",
  };
}

/** Chaîne de requête des filtres actifs (sans les vides), pour les liens et les retours d'action. */
export function filtersQuery(f: LeadFilters, extra: Record<string, string> = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, ...extra })) if (v) q.set(k, v);
  const str = q.toString();
  return str ? `?${str}` : "";
}

/**
 * Valeur du filtre « source » : `source:email`, `campagne:vague1`, `contenu:bouton`, `ref:salon` ou `direct`.
 */
export function sourceOptions(leads: OwnerLead[]) {
  const seen = new Map<string, string>();
  const add = (kind: string, label: string, v: string | null) => {
    if (v) seen.set(`${kind}:${v}`, `${label} : ${v}`);
  };
  for (const l of leads) {
    add("campagne", "Campagne", l.utmCampaign);
    add("source", "Source", l.utmSource);
    add("contenu", "Contenu", l.utmContent);
    add("ref", "Ref", l.ref);
  }
  const opts = [...seen.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "fr"));
  return [{ value: "direct", label: "Direct (sans paramètre)" }, ...opts];
}

function matchSource(l: OwnerLead, source: string) {
  if (!source) return true;
  if (source === "direct") return !l.utmSource && !l.utmCampaign && !l.utmContent && !l.ref;
  const i = source.indexOf(":");
  if (i < 0) return true;
  const kind = source.slice(0, i);
  const v = source.slice(i + 1);
  return kind === "campagne" ? l.utmCampaign === v : kind === "source" ? l.utmSource === v : kind === "contenu" ? l.utmContent === v : kind === "ref" ? l.ref === v : true;
}

export function applyFilters(leads: OwnerLead[], f: LeadFilters) {
  const commune = f.commune.toLowerCase();
  return leads.filter(
    (l) =>
      (f.statut === "tous" ? true : f.statut ? l.status === f.statut : l.status !== "ecarte") &&
      (!f.secteur || l.sector === f.secteur) &&
      (!commune || l.locality.toLowerCase().includes(commune)) &&
      matchSource(l, f.source) &&
      (!f.type || vehicleTypeOf(l.vehicleType) === f.type) &&
      (!f.emplacement || Boolean(l.placements?.includes(f.emplacement))),
  );
}

export async function loadLeads() {
  const db = await getDb();
  return db.select().from(s.ownerLeads).orderBy(desc(s.ownerLeads.createdAt)).limit(5000);
}
