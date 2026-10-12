/**
 * Exemple illustratif affiché sur la page d'accueil (section « tracking » et aperçu des objectifs).
 * Ce n'est pas une vraie campagne : la page l'indique comme « exemple ».
 */
import type { FleetVehicle, Objective, TargetZone } from "./types";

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

export const showcase = {
  kmThisWeek: 6482,
  communesCovered: 31,
  zones: [
    { name: "Bruxelles-Centre", center: P.grandPlace, radiusM: 900 },
    { name: "Ixelles", center: P.ixelles, radiusM: 800 },
    { name: "Schaerbeek", center: P.schaerbeek, radiusM: 700 },
  ] satisfies TargetZone[],
  fleet: [
    { vehicleId: "X1", label: "Master #04", driver: "Exemple", online: true, location: "", kmToday: 142, route: [P.anderlecht, P.midi, P.grandPlace, P.rueNeuve, P.nord, P.schaerbeek] },
    { vehicleId: "X2", label: "Crafter #02", driver: "Exemple", online: true, location: "", kmToday: 96, route: [P.louise, P.flagey, P.ixelles, P.etterbeek, P.flagey] },
    { vehicleId: "X3", label: "Iveco 20 m³", driver: "Exemple", online: true, location: "", kmToday: 211, route: [P.woluwe, P.e40, P.schaerbeek, P.nord, P.molenbeek] },
    { vehicleId: "X4", label: "Transit #07", driver: "Exemple", online: true, location: "", kmToday: 88, route: [P.forest, P.anderlecht, P.molenbeek, P.laeken] },
    { vehicleId: "X5", label: "Boxer #09", driver: "Exemple", online: false, location: "", kmToday: 31, route: [P.uccle, P.forest] },
    { vehicleId: "X6", label: "Sprinter #05", driver: "Exemple", online: true, location: "", kmToday: 117, route: [P.cinquantenaire, P.etterbeek, P.ixelles, P.louise, P.grandPlace] },
  ] satisfies FleetVehicle[],
  objectives: [
    { id: "s1", type: "trajet", label: "Trajet Anderlecht → Schaerbeek, 1×/jour", vehicleId: "X1", target: 5, done: 5, unit: "jours" },
    { id: "s2", type: "stationnement", label: "Stationner 2 h/jour place Flagey", vehicleId: "X2", target: 600, done: 620, unit: "min" },
    { id: "s3", type: "trajet", label: "Trajet Bruxelles → Gand, 3×/semaine", vehicleId: "X3", target: 3, done: 2, unit: "trajets" },
    { id: "s4", type: "km", label: "600 km / semaine dans les 19 communes", vehicleId: "X4", target: 600, done: 482, unit: "km" },
  ] satisfies Objective[],
  providerToday: [
    { id: "p2", type: "stationnement", label: "Stationner 2 h place Flagey", vehicleId: "X1", target: 120, done: 135, unit: "min" },
    { id: "p3", type: "km", label: "Rouler 120 km dans Bruxelles", vehicleId: "X1", target: 120, done: 98, unit: "km" },
    { id: "p4", type: "passages", label: "3 passages rue Neuve", vehicleId: "X1", target: 3, done: 2, unit: "passages" },
  ] satisfies Objective[],
};
