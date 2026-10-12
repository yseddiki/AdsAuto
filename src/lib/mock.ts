/**
 * Données de démonstration.
 * Tout ce fichier est fictif (véhicules, prestataires, marque, trajets).
 * À remplacer par la base de données (Postgres) quand les vrais comptes arrivent.
 */
import type { Campaign, Provider, Vehicle, VehicleKind, VehicleStatus } from "./types";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export const CITIES = ["Bruxelles", "Anvers", "Gand", "Liège", "Charleroi", "Namur", "Louvain", "Mons", "Bruges"] as const;

const VAN_MODELS = ["Renault Master", "VW Crafter", "Ford Transit", "Mercedes Sprinter", "Peugeot Boxer", "Citroën Jumper", "Ford Transit Custom", "Opel Movano", "Fiat Ducato"];
const TRUCK_MODELS = ["Iveco Daily 20 m³", "Renault Master 22 m³", "Mercedes Sprinter 20 m³", "Iveco Daily 18 m³", "MAN TGE 20 m³"];
const TRADES = ["Plombier", "Électricien", "Livreur indépendant", "Traiteur", "Menuisier", "Jardinier", "Chauffagiste", "Coursier", "Peintre", "Carreleur"];
const FIRST = ["Karim", "Sofia", "Luc", "Nadia", "Thomas", "Inès", "Bram", "Julie", "Mehdi", "Elise", "Pieter", "Amina"];
const MOVERS = ["Déménagements Van Ost", "Move & Co", "Déménag'Express", "Transports Lemaire", "BeMove"];

// Générateur pseudo-aléatoire déterministe : la galerie est identique à chaque rendu.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildVehicles(): Vehicle[] {
  const r = rng(42);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  const list: Vehicle[] = [];
  for (let i = 0; i < 48; i++) {
    const kind: VehicleKind = i % 4 === 1 ? "truck" : "van";
    const city = i < 18 ? (i % 2 === 0 ? "Bruxelles" : pick(CITIES)) : pick(CITIES);
    const roll = r();
    const status: VehicleStatus = roll < 0.62 ? "disponible" : roll < 0.9 ? "en-campagne" : "bientot";
    const kmPerWeek = kind === "truck" ? 700 + Math.round(r() * 600) : 350 + Math.round(r() * 700);
    list.push({
      id: `V${String(i + 1).padStart(3, "0")}`,
      model: kind === "truck" ? pick(TRUCK_MODELS) : pick(VAN_MODELS),
      kind,
      trade: kind === "truck" ? "Agence de déménagement" : pick(TRADES),
      owner: kind === "truck" ? pick(MOVERS) : `${pick(FIRST)} ${String.fromCharCode(65 + Math.floor(r() * 26))}.`,
      city,
      kmPerWeek: Math.round(kmPerWeek / 10) * 10,
      surfaceM2: kind === "truck" ? 18 + Math.round(r() * 4) : 6 + Math.round(r() * 3),
      status,
      gps: status !== "disponible",
    });
  }
  return list;
}

export const vehicles: Vehicle[] = buildVehicles();

// Points de repère à Bruxelles [lat, lng]
const P = {
  anderlecht: [50.8333, 4.307],
  midi: [50.8357, 4.3355],
  grandPlace: [50.8467, 4.3525],
  rueNeuve: [50.853, 4.356],
  nord: [50.8603, 4.3615],
  schaerbeek: [50.8676, 4.3737],
  flagey: [50.8275, 4.372],
  ixelles: [50.833, 4.366],
  etterbeek: [50.836, 4.389],
  woluwe: [50.845, 4.43],
  uccle: [50.803, 4.337],
  forest: [50.81, 4.32],
  molenbeek: [50.855, 4.33],
  laeken: [50.88, 4.348],
  louise: [50.8275, 4.358],
  cinquantenaire: [50.8402, 4.393],
  e40: [50.865, 4.42],
} as const satisfies Record<string, [number, number]>;

export const campaign: Campaign = {
  id: "c-nova-automne",
  contractRef: "AM-2026-014",
  name: "Campagne Automne Bruxelles",
  brand: "Brasserie Nova",
  brandInitials: "BN",
  reportRecipients: ["marketing@brasserienova.example", "direction@brasserienova.example", "agence@brasserienova.example"],
  start: "2026-09-01",
  end: "2026-11-30",
  weekNumber: 6,
  weekCount: 13,
  signedAt: "2026-08-28",
  kmThisWeek: 6482,
  kmLastWeek: 5788,
  hoursThisWeek: 312,
  peakHours: 74,
  communesCovered: 31,
  communesTargeted: 19,
  kmPerDay: [
    { day: "Lun", km: 980 },
    { day: "Mar", km: 1040 },
    { day: "Mer", km: 910 },
    { day: "Jeu", km: 1120 },
    { day: "Ven", km: 1210 },
    { day: "Sam", km: 760 },
    { day: "Dim", km: 462 },
  ],
  zones: [
    { name: "Bruxelles-Centre", center: P.grandPlace, radiusM: 900 },
    { name: "Ixelles", center: P.ixelles, radiusM: 800 },
    { name: "Schaerbeek", center: P.schaerbeek, radiusM: 700 },
  ],
  fleet: [
    { vehicleId: "V001", label: "Master #04", driver: "Karim D.", online: true, location: "Rue de la Loi", kmToday: 142, route: [P.anderlecht, P.midi, P.grandPlace, P.rueNeuve, P.nord, P.schaerbeek] },
    { vehicleId: "V003", label: "Crafter #02", driver: "Sofia M.", online: true, location: "Place Flagey", kmToday: 96, route: [P.louise, P.flagey, P.ixelles, P.etterbeek, P.flagey] },
    { vehicleId: "V002", label: "Iveco 20 m³", driver: "Déménag. Van Ost", online: true, location: "E40 → Gand", kmToday: 211, route: [P.woluwe, P.e40, P.schaerbeek, P.nord, P.molenbeek] },
    { vehicleId: "V005", label: "Transit #07", driver: "Luc P.", online: true, location: "Anderlecht", kmToday: 88, route: [P.forest, P.anderlecht, P.molenbeek, P.laeken] },
    { vehicleId: "V009", label: "Boxer #09", driver: "Nadia B.", online: false, location: "Hors ligne depuis 2 h", kmToday: 31, route: [P.uccle, P.forest] },
    { vehicleId: "V007", label: "Sprinter #05", driver: "Thomas V.", online: true, location: "Cinquantenaire", kmToday: 117, route: [P.cinquantenaire, P.etterbeek, P.ixelles, P.louise, P.grandPlace] },
  ],
  objectives: [
    { id: "o1", type: "trajet", label: "Trajet Anderlecht → Schaerbeek, 1×/jour", vehicleId: "V001", target: 5, done: 5, unit: "jours" },
    { id: "o2", type: "stationnement", label: "Stationner 2 h/jour place Flagey", vehicleId: "V003", target: 600, done: 620, unit: "min" },
    { id: "o3", type: "trajet", label: "Trajet Bruxelles → Gand, 3×/semaine", vehicleId: "V002", target: 3, done: 2, unit: "trajets" },
    { id: "o4", type: "km", label: "600 km / semaine dans les 19 communes", vehicleId: "V005", target: 600, done: 482, unit: "km" },
    { id: "o5", type: "passages", label: "3 passages/jour devant le magasin d'Ixelles", vehicleId: "V009", target: 15, done: 5, unit: "passages" },
    { id: "o6", type: "km", label: "500 km / semaine, centre-ville", vehicleId: "V007", target: 500, done: 512, unit: "km" },
  ],
};

export const provider: Provider = {
  id: "p-karim",
  firstName: "Karim",
  lastName: "D.",
  email: "karim.d@example.com",
  vehicle: { model: "Renault Master", plate: "1-ABC-123", wrappedOn: "2026-09-02", removalOn: "2026-11-30" },
  campaignId: campaign.id,
  todayObjectives: [
    { id: "t1", type: "trajet", label: "Trajet Anderlecht → Schaerbeek", detail: "Avant 12 h, par le boulevard du Midi", vehicleId: "V001", target: 1, done: 1, unit: "trajet" },
    { id: "t2", type: "stationnement", label: "Stationner 2 h place Flagey", detail: "Côté rue, visuel vers la place", vehicleId: "V001", target: 120, done: 135, unit: "min" },
    { id: "t3", type: "km", label: "Rouler 120 km dans Bruxelles", detail: "Vos tournées habituelles suffisent", vehicleId: "V001", target: 120, done: 98, unit: "km" },
    { id: "t4", type: "passages", label: "3 passages rue Neuve", detail: "Entre 10 h et 18 h", vehicleId: "V001", target: 3, done: 2, unit: "passages" },
  ],
  weekDone: 11,
  weekTotal: 12,
  monthObjectivesDone: 41,
  monthObjectivesTotal: 44,
  nextPayment: "5 novembre",
  photoDue: "15 octobre",
  pendingOffer: { brand: "Café Lumen", duration: "3 mois", area: "Bruxelles & Louvain", objectives: "2 trajets Bruxelles → Louvain par semaine, 500 km / semaine" },
};

export const isReached = (o: { done: number; target: number }) => o.done >= o.target;

export function objectiveProgress(o: { done: number; target: number }) {
  return Math.min(100, Math.round((o.done / o.target) * 100));
}

export function formatObjectiveValue(o: { done: number; target: number; unit: string }) {
  if (o.unit === "min") {
    const fmt = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
    return `${fmt(o.done)} / ${fmt(o.target)}`;
  }
  return `${o.done} / ${o.target}${o.unit === "km" ? " km" : ""}`;
}

export const nf = new Intl.NumberFormat("fr-BE");
