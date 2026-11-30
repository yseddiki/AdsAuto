import { cleanTag } from "./utm";
import { VEHICLE_TYPES, parsePlacements, vehicleColorOf, type PlacementId, type VehicleColorId, type VehicleTypeId } from "./vehicle-options";

export { sourceLabel } from "./utm";

/**
 * Pré-inscription des propriétaires (formulaire sans compte de /proprietaires#inscription).
 * Options partagées par le formulaire, l'API et le back-office, et validation côté serveur.
 * Pas d'accès à la base ici : ce module est aussi chargé par le navigateur.
 */

/**
 * Types proposés : voiture, camionnette, camion (src/lib/vehicle-options.ts).
 * L'ancienne valeur « utilitaire » (Voiture utilitaire) reste lisible : affichez un type avec `vehicleTypeLabel`.
 */
export const LEAD_VEHICLE_TYPES = VEHICLE_TYPES;

export const LEAD_KM_RANGES = [
  { id: "moins-50", label: "Moins de 50 km" },
  { id: "50-100", label: "50 à 100 km" },
  { id: "100-200", label: "100 à 200 km" },
  { id: "plus-200", label: "Plus de 200 km" },
] as const;

export const LEAD_SECTORS = [
  { id: "demenagement", label: "Déménagement" },
  { id: "artisan", label: "Artisan" },
  { id: "livraison", label: "Livraison" },
  { id: "autre", label: "Autre" },
] as const;

/** Statuts du suivi, dans l'ordre du parcours (même valeurs que l'enum `owner_lead_status`). */
export const LEAD_STATUS = {
  nouveau: { label: "Nouveau", cls: "bg-brand text-paper" },
  contacte: { label: "Contacté", cls: "bg-ink text-paper" },
  "compte-cree": { label: "Compte créé", cls: "bg-band-soft text-band" },
  "vehicule-valide": { label: "Véhicule validé", cls: "bg-ok-soft text-ok" },
  ecarte: { label: "Écarté", cls: "bg-line-soft text-muted" },
} as const;
export type LeadStatus = keyof typeof LEAD_STATUS;
export const LEAD_STATUSES = Object.keys(LEAD_STATUS) as LeadStatus[];

/** Statuts encore à suivre : un candidat dans l'un d'eux, dont la date de prochain contact est atteinte, est « à recontacter ». */
export const LEAD_FOLLOW_UP_STATUSES: LeadStatus[] = ["nouveau", "contacte", "compte-cree"];

/** Même règle partout (accueil admin et page Candidats). `today` au format AAAA-MM-JJ (Bruxelles). */
export const isLeadDue = (l: { status: string; nextContactOn: string | null }, today: string) =>
  Boolean(l.nextContactOn && l.nextContactOn <= today && (LEAD_FOLLOW_UP_STATUSES as string[]).includes(l.status));

/** Date AAAA-MM-JJ réelle (refuse 2026-13-45 ou 2026-02-30). */
export function isRealDate(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export const MAX_LEAD_VEHICLES = 200;

type Id<T extends readonly { id: string }[]> = T[number]["id"];
export type LeadVehicleType = VehicleTypeId;
export type LeadKmRange = Id<typeof LEAD_KM_RANGES>;
export type LeadSector = Id<typeof LEAD_SECTORS>;

export const labelOf = (list: readonly { id: string; label: string }[], id: string | null | undefined) => list.find((x) => x.id === id)?.label ?? id ?? "—";

export interface OwnerLeadInput {
  fullName: string;
  company: string;
  phone: string;
  email: string;
  locality: string;
  vehicleType: LeadVehicleType;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: VehicleColorId;
  /** Emplacements où le propriétaire accepte un flocage (au moins 2). */
  placements: PlacementId[];
  vehicleCount: number;
  kmPerDay: LeadKmRange;
  sector: LeadSector;
  utmSource: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  ref: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Caractères de contrôle et retours à la ligne : jamais utiles dans un champ d'une ligne.
const CONTROL_RE = /[\u0000-\u001f\u007f]/g;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(CONTROL_RE, " ").trim().slice(0, max) : "");

/** Valide et nettoie une pré-inscription reçue du navigateur. */
export function parseOwnerLead(body: unknown): { ok: true; data: OwnerLeadInput } | { ok: false; errors: Record<string, string> } {
  const b = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const fullName = str(b.fullName, 120);
  const company = str(b.company, 120);
  const phone = str(b.phone, 40);
  const email = str(b.email, 200).toLowerCase();
  const locality = str(b.locality, 80);

  if (fullName.length < 2) errors.fullName = "Indiquez votre prénom et votre nom.";
  const digits = phone.replace(/\D/g, "");
  if (!/^[+0-9 ()./-]+$/.test(phone) || digits.length < 8 || digits.length > 15) errors.phone = "Numéro de téléphone invalide.";
  if (!EMAIL_RE.test(email)) errors.email = "Adresse e-mail invalide.";
  if (locality.length < 2) errors.locality = "Indiquez votre commune ou votre code postal.";

  const vehicleType = LEAD_VEHICLE_TYPES.find((x) => x.id === b.vehicleType)?.id;
  if (!vehicleType) errors.vehicleType = "Choisissez un type de véhicule.";
  const vehicleMake = str(b.vehicleMake, 40);
  if (vehicleMake.length < 2) errors.vehicleMake = "Indiquez la marque du véhicule.";
  const vehicleModel = str(b.vehicleModel, 60);
  if (!vehicleModel) errors.vehicleModel = "Indiquez le modèle.";
  const vehicleColor = vehicleColorOf(b.vehicleColor);
  if (!vehicleColor) errors.vehicleColor = "Choisissez une couleur.";
  // Sans type valide, l'erreur est déjà sur le type : pas de second message sur les emplacements.
  const placed = parsePlacements(b.placements, vehicleType ?? null);
  if (vehicleType && !placed.ok) errors.placements = placed.error;
  const vehicleCount = Number(b.vehicleCount);
  if (!Number.isInteger(vehicleCount) || vehicleCount < 1 || vehicleCount > MAX_LEAD_VEHICLES) errors.vehicleCount = `Entre 1 et ${MAX_LEAD_VEHICLES} véhicules.`;
  const kmPerDay = LEAD_KM_RANGES.find((x) => x.id === b.kmPerDay)?.id;
  if (!kmPerDay) errors.kmPerDay = "Choisissez une fourchette de kilomètres.";
  const sector = LEAD_SECTORS.find((x) => x.id === b.sector)?.id;
  if (!sector) errors.sector = "Choisissez votre secteur.";

  if (b.consent !== true) errors.consent = "Cochez la case pour que nous puissions vous recontacter.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      fullName,
      company,
      phone,
      email,
      locality,
      vehicleType: vehicleType!,
      vehicleMake,
      vehicleModel,
      vehicleColor: vehicleColor!,
      placements: placed.ok ? placed.placements : [],
      vehicleCount,
      kmPerDay: kmPerDay!,
      sector: sector!,
      utmSource: cleanTag(b.utmSource),
      utmCampaign: cleanTag(b.utmCampaign),
      utmContent: cleanTag(b.utmContent),
      ref: cleanTag(b.ref),
    },
  };
}
