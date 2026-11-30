import type { VehicleKind } from "./types";

/**
 * Description d'un véhicule à l'inscription : type, marque, couleur et emplacements de flocage acceptés.
 * Partagé par la pré-inscription (/proprietaires), l'espace prestataire, les API et le back-office.
 * Pas d'accès à la base ici : ce module est aussi chargé par le navigateur.
 */

/** Types proposés à l'inscription. `kind` est la valeur de l'enum `vehicle_kind` en base. */
export const VEHICLE_TYPES = [
  { id: "voiture", label: "Voiture", plural: "Voitures", kind: "car" },
  { id: "camionnette", label: "Camionnette", plural: "Camionnettes", kind: "van" },
  { id: "camion", label: "Camion", plural: "Camions", kind: "truck" },
] as const satisfies readonly { id: string; label: string; plural: string; kind: VehicleKind }[];

export type VehicleTypeId = (typeof VEHICLE_TYPES)[number]["id"];

/** Anciennes valeurs encore présentes en base : « utilitaire » (Voiture utilitaire) est lu comme une voiture. */
const LEGACY_TYPES: Record<string, VehicleTypeId> = { utilitaire: "voiture" };

/** Type connu (valeur actuelle ou ancienne), sinon null. */
export function vehicleTypeOf(v: unknown): VehicleTypeId | null {
  if (typeof v !== "string") return null;
  if (Object.hasOwn(LEGACY_TYPES, v)) return LEGACY_TYPES[v]!;
  return VEHICLE_TYPES.find((t) => t.id === v)?.id ?? null;
}

/** Nouvelle saisie (formulaires, API) : seulement les types proposés aujourd'hui, jamais une ancienne valeur. */
export const vehicleTypeInput = (v: unknown): VehicleTypeId | null => VEHICLE_TYPES.find((t) => t.id === v)?.id ?? null;

export const vehicleTypeLabel = (v: string | null | undefined) => VEHICLE_TYPES.find((t) => t.id === vehicleTypeOf(v))?.label ?? v ?? "—";

export const kindOfType = (t: VehicleTypeId): VehicleKind => VEHICLE_TYPES.find((x) => x.id === t)!.kind;
export const typeOfKind = (k: VehicleKind): VehicleTypeId => VEHICLE_TYPES.find((x) => x.kind === k)!.id;
export const kindLabel = (k: VehicleKind) => VEHICLE_TYPES.find((x) => x.kind === k)?.label ?? k;

/**
 * Voitures sur le site public (galerie /vehicules, accueil, commande) : désactivé tant que la finance n'a pas fixé
 * le prix des voitures. Elles restent inscrites, visibles et proposables dans l'admin.
 * Passer à `true` quand le prix voiture est fixé (la commande en ligne les exclut encore à part, voir /commander).
 */
export const SHOW_CARS_PUBLICLY = false;

/**
 * Surface floquable retenue par défaut à l'inscription (m², colonne `surface_m2`).
 * Camionnette 8 et camion 20 : valeurs historiques. Voiture 3 : HYPOTHÈSE prudente (portières des deux côtés
 * et arrière), à confirmer par la finance et un floqueur avant d'en tirer un prix.
 */
export const DEFAULT_SURFACE_M2: Record<VehicleKind, number> = { car: 3, van: 8, truck: 20 };

/** Couleurs de carrosserie. `hex` ne sert qu'à la pastille du formulaire. */
export const VEHICLE_COLORS = [
  { id: "blanc", label: "Blanc", hex: "#ffffff" },
  { id: "gris", label: "Gris", hex: "#8a8d93" },
  { id: "argent", label: "Argent", hex: "#c9ccd1" },
  { id: "noir", label: "Noir", hex: "#16181d" },
  { id: "bleu", label: "Bleu", hex: "#1d4f9e" },
  { id: "rouge", label: "Rouge", hex: "#c0271d" },
  { id: "vert", label: "Vert", hex: "#2c7a4b" },
  { id: "jaune", label: "Jaune", hex: "#f2c81b" },
  { id: "autre", label: "Autre", hex: null },
] as const;

export type VehicleColorId = (typeof VEHICLE_COLORS)[number]["id"];

export const vehicleColorOf = (v: unknown): VehicleColorId | null => VEHICLE_COLORS.find((c) => c.id === v)?.id ?? null;

/** Libellé d'une couleur ; un ancien texte libre (« Gris clair ») est affiché tel quel. */
export const colorLabel = (v: string | null | undefined) => VEHICLE_COLORS.find((c) => c.id === v)?.label ?? v ?? "";

/** Marques courantes en Belgique, pour l'autocomplétion seulement : toute autre marque est acceptée en saisie libre. */
export const VEHICLE_MAKES = [
  "Audi", "BMW", "BYD", "Citroën", "Cupra", "Dacia", "DAF", "DS", "Fiat", "Ford", "Honda", "Hyundai", "Isuzu", "Iveco", "Jeep", "Kia", "Land Rover",
  "Lexus", "MAN", "Maxus", "Mazda", "Mercedes-Benz", "MG", "Mini", "Mitsubishi", "Nissan", "Opel", "Peugeot", "Polestar", "Porsche", "Renault",
  "Renault Trucks", "Scania", "Seat", "Skoda", "Smart", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo",
] as const;

/* ---------- Emplacements de flocage ---------- */

export const PLACEMENT_IDS = ["capot", "flanc-gauche", "flanc-droit", "arriere", "vitre-arriere"] as const;
export type PlacementId = (typeof PLACEMENT_IDS)[number];

export const MIN_PLACEMENTS = 2;

export interface Placement {
  id: PlacementId;
  label: string;
  /** Libellé court, écrit dans la zone du schéma. */
  short: string;
  /** Qui voit cet emplacement : indication factuelle, sans chiffre d'audience. */
  visibility: string;
}

const FLANK_VISIBILITY = "Vu des trottoirs, aux carrefours et à l'arrêt.";

const PLACEMENTS: Record<VehicleTypeId, Placement[]> = {
  voiture: [
    { id: "capot", label: "Capot", short: "Capot", visibility: "Vu de face, par les piétons et la circulation en sens inverse." },
    { id: "flanc-gauche", label: "Portières gauche", short: "Gauche", visibility: FLANK_VISIBILITY },
    { id: "flanc-droit", label: "Portières droite", short: "Droite", visibility: FLANK_VISIBILITY },
    { id: "arriere", label: "Arrière (coffre ou hayon)", short: "Arrière", visibility: "Vu par les véhicules qui suivent, dans la circulation et aux feux." },
    { id: "vitre-arriere", label: "Vitre arrière", short: "Vitre", visibility: "Vue par les véhicules qui suivent." },
  ],
  camionnette: [
    { id: "capot", label: "Capot", short: "Capot", visibility: "Vu de face, par les piétons et la circulation en sens inverse." },
    { id: "flanc-gauche", label: "Flanc gauche", short: "Gauche", visibility: FLANK_VISIBILITY },
    { id: "flanc-droit", label: "Flanc droit", short: "Droite", visibility: FLANK_VISIBILITY },
    { id: "arriere", label: "Portes arrière", short: "Arrière", visibility: "Vues par les véhicules qui suivent, dans la circulation et aux feux." },
    { id: "vitre-arriere", label: "Vitre arrière (si vitrée)", short: "Vitre", visibility: "Vue par les véhicules qui suivent." },
  ],
  // Camion à caisse : pas de vitre arrière.
  camion: [
    { id: "capot", label: "Avant de la cabine", short: "Cabine", visibility: "Vu de face, par les piétons et la circulation en sens inverse." },
    { id: "flanc-gauche", label: "Flanc gauche de la caisse", short: "Gauche", visibility: FLANK_VISIBILITY },
    { id: "flanc-droit", label: "Flanc droit de la caisse", short: "Droite", visibility: FLANK_VISIBILITY },
    { id: "arriere", label: "Arrière de la caisse", short: "Arrière", visibility: "Vu par les véhicules qui suivent, dans la circulation et aux feux." },
  ],
};

/** Emplacements proposés pour un type de véhicule, dans l'ordre du schéma (de l'avant vers l'arrière). */
export const placementsFor = (type: VehicleTypeId): Placement[] => PLACEMENTS[type];

/** Libellé générique (sans connaître le type), pour les filtres du back-office. */
export const PLACEMENT_LABEL: Record<PlacementId, string> = {
  capot: "Capot / avant",
  "flanc-gauche": "Flanc gauche",
  "flanc-droit": "Flanc droit",
  arriere: "Arrière",
  "vitre-arriere": "Vitre arrière",
};

export const isPlacementId = (v: unknown): v is PlacementId => (PLACEMENT_IDS as readonly unknown[]).includes(v);

/** Libellés des emplacements enregistrés, adaptés au type quand il est connu. Les valeurs inconnues sont ignorées. */
export function placementLabels(placements: readonly string[] | null | undefined, type?: string | null): string[] {
  const t = vehicleTypeOf(type);
  const list = t ? PLACEMENTS[t] : [];
  return PLACEMENT_IDS.filter((id) => placements?.includes(id)).map((id) => list.find((p) => p.id === id)?.label ?? PLACEMENT_LABEL[id]);
}

/**
 * Consigne de pose pour le floqueur : les emplacements acceptés par le propriétaire, et rien d'autre.
 * Ancien véhicule sans emplacements enregistrés : à confirmer avec Ads Auto avant de poser.
 */
export function wrapPlacementInstruction(placements: readonly string[] | null | undefined, kind: VehicleKind): { restricted: boolean; text: string } {
  const labels = placementLabels(placements, typeOfKind(kind));
  return labels.length
    ? { restricted: true, text: `Ne poser que sur : ${labels.join(", ")}.` }
    : { restricted: false, text: "Emplacements non renseignés par le propriétaire : confirmez avec Ads Auto avant de poser." };
}

/**
 * Valide les emplacements reçus du navigateur : valeurs connues, proposées pour ce type, sans doublon, au moins MIN_PLACEMENTS.
 * Renvoie la liste dans l'ordre du schéma.
 */
export function parsePlacements(raw: unknown, type: VehicleTypeId | null): { ok: true; placements: PlacementId[] } | { ok: false; error: string } {
  const error = `Choisissez au moins ${MIN_PLACEMENTS} emplacements.`;
  if (!type || !Array.isArray(raw) || raw.length > 20) return { ok: false, error };
  const placements = PLACEMENTS[type].map((p) => p.id).filter((id) => raw.includes(id));
  return placements.length >= MIN_PLACEMENTS ? { ok: true, placements } : { ok: false, error };
}
