/**
 * Estimation des gains d'un propriétaire de véhicule — volontairement prudente.
 *
 *   estimation = (base mensuelle du type + km par mois × tarif au km) × facteur de demande de la ville
 *   fourchette = estimation ± 10 %, arrondie à 5 €, bornée au minimum / maximum du type
 *
 * - La base rémunère la surface publicitaire (un camion offre jusqu'à 20 m², une camionnette ~8 m²).
 * - Le bonus kilométrique rémunère la visibilité : plus le véhicule roule, plus il est vu.
 * - Le facteur ville reflète la demande des annonceurs observée par Ads Auto, pas un tarif contractuel.
 *
 * Ce n'est PAS une offre : le montant réel est fixé, campagne par campagne, dans la convention signée.
 */

export type VehicleKind = "camionnette" | "camion";

export const EARNINGS_MODEL: Record<VehicleKind, { label: string; base: number; perKm: number; min: number; max: number }> = {
  camionnette: { label: "Camionnette", base: 60, perKm: 0.015, min: 60, max: 180 },
  camion: { label: "Camion", base: 110, perKm: 0.025, min: 100, max: 320 },
};

export const KM_PER_WEEK = { min: 100, max: 1500, step: 50, default: 400 } as const;

/** 52 semaines / 12 mois. */
export const WEEKS_PER_MONTH = 52 / 12;

export type Demand = { factor: number; label: string };

const DEMAND: Record<string, Demand> = {
  Bruxelles: { factor: 1.1, label: "Très forte" },
  Anvers: { factor: 1.1, label: "Très forte" },
  Gand: { factor: 1, label: "Forte" },
  Liège: { factor: 1, label: "Forte" },
  Louvain: { factor: 1, label: "Forte" },
};
const DEFAULT_DEMAND: Demand = { factor: 0.95, label: "En croissance" };

export const demandFor = (city: string): Demand => DEMAND[city] ?? DEFAULT_DEMAND;

const round5 = (n: number) => Math.round(n / 5) * 5;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface Estimate {
  low: number;
  high: number;
  monthlyKm: number;
  base: number;
  kmBonus: number;
  demand: Demand;
}

export function estimateEarnings(kind: VehicleKind, city: string, kmPerWeek: number): Estimate {
  const m = EARNINGS_MODEL[kind];
  const demand = demandFor(city);
  const monthlyKm = Math.round(kmPerWeek * WEEKS_PER_MONTH);
  const kmBonus = Math.round(monthlyKm * m.perKm);
  const estimate = (m.base + kmBonus) * demand.factor;

  const high = clamp(round5(estimate * 1.1), m.min, m.max);
  // Toujours une fourchette d'au moins 10 €, même aux bornes.
  const low = Math.min(clamp(round5(estimate * 0.9), m.min, m.max), high - 10);

  return { low: Math.max(low, m.min - 10), high, monthlyKm, base: m.base, kmBonus, demand };
}
