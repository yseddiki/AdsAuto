import { vatTerms } from "./config";

/**
 * Formules Ads Auto. Toutes incluent un suivi GPS ; seule la source du suivi change.
 * Les prix (hors TVA, par véhicule et par mois) se règlent par variables d'environnement.
 * Aujourd'hui seule Essentiel (application du chauffeur) est vendue : Pro GPS (boîtier) est « en développement »,
 * visible sur le site mais refusée côté serveur (commande, proposition, acceptation).
 */

export type PlanId = "essentiel" | "pro";

const eur = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Math.round((Number.isFinite(v) && v > 0 ? v : fallback) * 100);
};

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  tracking: "app" | "boitier";
  trackingLabel: string;
  monthlyPriceCents: number;
  features: string[];
  /** false : formule affichée « En développement », impossible à commander ou à proposer. */
  available: boolean;
}

export const PLANS: Record<PlanId, Plan> = {
  essentiel: {
    id: "essentiel",
    name: "Essentiel",
    tagline: "Flocage + suivi par l'application du chauffeur",
    tracking: "app",
    trackingLabel: "Application mobile (Traccar Client)",
    monthlyPriceCents: eur("PLAN_ESSENTIEL_EUR", 249),
    features: [
      "Panneaux floqués aux couleurs de votre marque",
      "Suivi GPS par l'application mobile du chauffeur",
      "Tableau de bord : km, communes, heures de circulation",
      "Rapport par e-mail chaque lundi",
    ],
    available: true,
  },
  pro: {
    id: "pro",
    name: "Pro GPS",
    tagline: "Boîtier GPS installé, objectifs A → B suivis",
    tracking: "boitier",
    trackingLabel: "Boîtier GPS installé dans le véhicule",
    monthlyPriceCents: eur("PLAN_PRO_EUR", 349),
    features: [
      "Flocage complet du véhicule",
      "Boîtier GPS permanent, impossible à oublier",
      "Objectifs au contrat : zones, trajets A → B, passages",
      "Carte en temps réel + rapport chaque lundi",
    ],
    available: false,
  },
};

export const PLAN_LIST = [PLANS.essentiel, PLANS.pro];
/** Formules que l'on peut commander ou proposer aujourd'hui. */
export const AVAILABLE_PLANS = PLAN_LIST.filter((p) => p.available);
export const DEFAULT_PLAN: PlanId = "essentiel";
export const isPlanAvailable = (id: unknown): id is PlanId => typeof id === "string" && Object.hasOwn(PLANS, id) && PLANS[id as PlanId].available;
/** Libellé public d'une formule pas encore vendue. */
export const PLAN_IN_DEVELOPMENT = "En développement";
export const MONTH_OPTIONS = [1, 3, 6, 12] as const;
/** Délai de flocage auquel Ads Auto s'engage, en jours après paiement. */
export const WRAP_DELAY_DAYS = Number(process.env.WRAP_DELAY_DAYS ?? 21);

export const euro = (cents: number) =>
  new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

/**
 * Totaux d'une commande. `vatRate` vient de vatTerms() (0 en franchise de TVA) ; un composant navigateur
 * doit le passer explicitement (il ne connaît pas COMPANY_VAT_REGIME).
 */
export function orderTotals(plan: Pick<Plan, "monthlyPriceCents">, vehicleCount: number, months: number, vatRate: number = vatTerms().rate) {
  const monthlyHt = plan.monthlyPriceCents * vehicleCount;
  const monthlyVat = Math.round(monthlyHt * vatRate);
  return { monthlyHt, monthlyVat, monthlyTtc: monthlyHt + monthlyVat, totalHt: monthlyHt * months };
}
