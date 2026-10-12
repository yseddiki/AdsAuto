/** Réglages globaux lus depuis l'environnement. */

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export const CITIES = ["Bruxelles", "Anvers", "Gand", "Liège", "Charleroi", "Namur", "Louvain", "Mons", "Bruges"] as const;

export const AUTH0_CONFIGURED = Boolean(
  process.env.AUTH0_DOMAIN && process.env.AUTH0_CLIENT_ID && process.env.AUTH0_CLIENT_SECRET && process.env.AUTH0_SECRET,
);

/** Connexion « démo » (sans Auth0) : seulement en mode démo et quand Auth0 n'est pas configuré. */
export const DEMO_LOGIN = DEMO_MODE && !AUTH0_CONFIGURED;

export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
