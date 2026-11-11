import { CITIES } from "./config";
import { cleanTag } from "./utm";

export const GOALS = [
  { id: "local", label: "Présence locale", hint: "Être vu chaque jour dans vos communes" },
  { id: "launch", label: "Lancement", hint: "Ouverture, nouveau produit, événement" },
  { id: "national", label: "Notoriété nationale", hint: "Couvrir un maximum de routes" },
] as const;

export const DURATIONS = ["1 mois", "3 mois", "6 mois", "12 mois"] as const;
export const MIXES = ["Camionnettes", "Camions de déménagement", "Mixte"] as const;
export const WRAPS = ["Flocage complet", "Panneaux latéraux"] as const;

export interface QuoteRequest {
  goal: (typeof GOALS)[number]["id"];
  cities: string[];
  count: number;
  duration: (typeof DURATIONS)[number];
  mix: (typeof MIXES)[number];
  wrap: (typeof WRAPS)[number];
  company: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  vehicleId?: string;
  /** Provenance (lien d'un e-mail de prospection), lue dans l'URL par le navigateur */
  utmSource: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Valide et nettoie une demande de devis reçue du navigateur. */
export function parseQuote(body: unknown): { ok: true; data: QuoteRequest } | { ok: false; errors: Record<string, string> } {
  const b = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const goal = GOALS.find((g) => g.id === b.goal)?.id;
  if (!goal) errors.goal = "Choisissez un objectif.";

  const cities = Array.isArray(b.cities) ? b.cities.filter((c): c is string => typeof c === "string" && (CITIES as readonly string[]).includes(c)) : [];
  if (cities.length === 0) errors.cities = "Choisissez au moins une zone.";

  const count = Number(b.count);
  if (!Number.isInteger(count) || count < 1 || count > 200) errors.count = "Entre 1 et 200 véhicules.";

  const duration = DURATIONS.find((d) => d === b.duration);
  if (!duration) errors.duration = "Choisissez une durée.";
  const mix = MIXES.find((m) => m === b.mix);
  if (!mix) errors.mix = "Choisissez un type de véhicule.";
  const wrap = WRAPS.find((w) => w === b.wrap);
  if (!wrap) errors.wrap = "Choisissez un flocage.";

  const company = str(b.company, 120);
  const name = str(b.name, 120);
  const email = str(b.email, 200);
  const phone = str(b.phone, 40);
  const notes = str(b.notes, 2000);
  const vehicleId = str(b.vehicleId, 10) || undefined;

  if (!company) errors.company = "Indiquez le nom de l'entreprise.";
  if (!name) errors.name = "Indiquez votre nom.";
  if (!EMAIL_RE.test(email)) errors.email = "Adresse e-mail invalide.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { goal: goal!, cities, count, duration: duration!, mix: mix!, wrap: wrap!, company, name, email, phone, notes, vehicleId, utmSource: cleanTag(b.utmSource), utmCampaign: cleanTag(b.utmCampaign), utmContent: cleanTag(b.utmContent) } };
}
