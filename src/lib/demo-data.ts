/**
 * Données de la page publique /demo : campagne fictive « Brasserie Nova » (même exemple que l'accueil, src/lib/showcase.ts).
 * Tout est statique : aucune requête en base, la page marche en production sans données d'exemple.
 * Chaque chiffre est inventé et la page l'affiche comme « Exemple » (team/brand.md).
 * Conducteurs : « Prénom I. » uniquement (minimisation, comme l'espace marque réel).
 */
import type { Campaign, FleetVehicle, LatLng, Objective } from "./types";
import { WEEKDAYS_SHORT, addDays, mondayOf, todayBrussels } from "./format";
import { showcase } from "./showcase";

const P = {
  anderlecht: [50.8333, 4.307],
  midi: [50.8357, 4.3355],
  saintGilles: [50.8277, 4.3456],
  louise: [50.8275, 4.358],
  grandPlace: [50.8467, 4.3525],
  rueNeuve: [50.853, 4.356],
  nord: [50.8603, 4.3615],
  saintJosse: [50.853, 4.373],
  schaerbeek: [50.8676, 4.3737],
  evere: [50.871, 4.401],
  molenbeek: [50.855, 4.33],
  forest: [50.81, 4.32],
} as const satisfies Record<string, LatLng>;

/** Conducteurs et position actuelle (commune) des véhicules de l'exemple. */
const FLEET_INFO: Record<string, { driver: string; location: string; kmWeek: number }> = {
  X1: { driver: "Karim B.", location: "Schaerbeek", kmWeek: 810 },
  X2: { driver: "Sofia M.", location: "Ixelles", kmWeek: 1046 },
  X3: { driver: "Thomas V.", location: "Evere", kmWeek: 1690 },
  X4: { driver: "Inès D.", location: "Laeken", kmWeek: 1180 },
  X5: { driver: "Marc L.", location: "Hors ligne", kmWeek: 412 },
  X6: { driver: "Julie R.", location: "Bruxelles-Centre", kmWeek: 1344 },
};

const fleet: FleetVehicle[] = showcase.fleet.map((f) => ({ ...f, driver: FLEET_INFO[f.vehicleId]?.driver ?? "", location: FLEET_INFO[f.vehicleId]?.location ?? "" }));

/** Km de la flotte par jour (lundi → dimanche) : la somme fait showcase.kmThisWeek (6 482). */
const KM_PER_DAY = [1012, 1068, 974, 1121, 1187, 712, 408];

const objectives: Objective[] = showcase.objectives;

/**
 * Campagne d'exemple au format des vraies vues (src/lib/types.ts), pour réutiliser le vrai gabarit d'e-mail.
 * Les dates suivent le calendrier : la semaine affichée est la dernière semaine complète, 6e semaine sur 12.
 */
export function demoCampaign(today = todayBrussels()): Campaign {
  const weekStart = addDays(mondayOf(today), -7);
  const start = addDays(weekStart, -35);
  return {
    id: "exemple",
    contractRef: "EX-2026-014",
    name: "Brasserie Nova · Bruxelles",
    brand: "Brasserie Nova",
    brandInitials: "BN",
    reportRecipients: ["marketing@brasserie-nova.example"],
    start,
    end: addDays(start, 12 * 7 - 1),
    weekStart,
    weekNumber: 6,
    weekCount: 12,
    signedAt: addDays(start, -12),
    kmThisWeek: showcase.kmThisWeek,
    kmLastWeek: 6010,
    hoursThisWeek: 214,
    peakHours: 61,
    communesCovered: showcase.communesCovered,
    communesTargeted: 19,
    kmPerDay: WEEKDAYS_SHORT.map((day, i) => ({ day, km: KM_PER_DAY[i] ?? 0 })),
    fleet,
    zones: showcase.zones,
    objectives,
    isTest: false,
    untrackedMinutes: 0,
  };
}

/** Km de la semaine par véhicule de l'exemple (la somme fait 6 482). */
export const demoKmWeek = (vehicleId: string) => FLEET_INFO[vehicleId]?.kmWeek ?? 0;

export interface DemoVehicleDay {
  /** Lun, Mar… */
  label: string;
  km: number;
  /** Minutes de conduite enregistrées par le GPS */
  driveMin: number;
  communes: string[];
  /** Heure à laquelle le GPS a validé le trajet A → B du jour, ou null */
  trajetAt: string | null;
}

/** Fiche d'activité d'une semaine pour le véhicule X1 (Master #04) de l'exemple. */
export const demoVehicle = {
  vehicleId: "X1",
  code: "EX-104",
  label: "Master #04",
  model: "Renault Master L2H2",
  trade: "Plomberie",
  driver: "Karim B.",
  planId: "essentiel" as const,
  days: [
    { label: "Lun", km: 142, driveMin: 275, communes: ["Anderlecht", "Bruxelles", "Saint-Josse-ten-Noode", "Schaerbeek"], trajetAt: "10 h 42" },
    { label: "Mar", km: 156, driveMin: 305, communes: ["Anderlecht", "Bruxelles", "Schaerbeek", "Evere", "Saint-Gilles"], trajetAt: "9 h 58" },
    { label: "Mer", km: 131, driveMin: 260, communes: ["Anderlecht", "Bruxelles", "Ixelles", "Schaerbeek"], trajetAt: "11 h 15" },
    { label: "Jeu", km: 168, driveMin: 325, communes: ["Anderlecht", "Molenbeek-Saint-Jean", "Bruxelles", "Saint-Josse-ten-Noode", "Schaerbeek", "Evere"], trajetAt: "10 h 07" },
    { label: "Ven", km: 149, driveMin: 290, communes: ["Anderlecht", "Bruxelles", "Schaerbeek", "Molenbeek-Saint-Jean"], trajetAt: "10 h 31" },
    { label: "Sam", km: 64, driveMin: 130, communes: ["Anderlecht", "Forest", "Saint-Gilles"], trajetAt: null },
    { label: "Dim", km: 0, driveMin: 0, communes: [], trajetAt: null },
  ] satisfies DemoVehicleDay[],
  /** Trajet de la semaine (positions en service), pour la carte. */
  route: [
    P.anderlecht, P.midi, P.saintGilles, P.louise, P.grandPlace, P.rueNeuve, P.nord, P.saintJosse, P.schaerbeek, P.evere,
    P.schaerbeek, P.nord, P.molenbeek, P.anderlecht, P.forest,
  ] as LatLng[],
};

/** Durée en minutes → « 4 h 35 ». */
export function formatDuration(min: number) {
  if (min <= 0) return "0 h";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
}
