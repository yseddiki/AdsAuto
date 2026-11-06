/** Réglages globaux lus depuis l'environnement. */

/**
 * Mode démo : bandeau, données d'exemple et connexion « démo » sans Auth0.
 * Activé explicitement par NEXT_PUBLIC_DEMO_MODE=true ; sans valeur, seulement hors production
 * (une mise en ligne oubliée ne doit jamais ouvrir le back-office de démonstration au public).
 */
export const DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" || (process.env.NEXT_PUBLIC_DEMO_MODE === undefined && process.env.NODE_ENV !== "production");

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

export const SPACES_CONFIGURED = Boolean(process.env.SPACES_ENDPOINT && process.env.SPACES_BUCKET && process.env.SPACES_KEY && process.env.SPACES_SECRET);

export const DOCUSIGN_CONFIGURED = Boolean(
  process.env.DOCUSIGN_INTEGRATION_KEY && process.env.DOCUSIGN_USER_ID && process.env.DOCUSIGN_ACCOUNT_ID && process.env.DOCUSIGN_PRIVATE_KEY,
);

export const STRIPE_CONFIGURED = Boolean(process.env.STRIPE_SECRET_KEY);

export const SITE_URL = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Où tournent le site et la base (mentions légales, politique de confidentialité).
 * À garder identique à la région DigitalOcean de l'app et du cluster PostgreSQL.
 */
export const HOSTING_LOCATION = process.env.HOSTING_LOCATION ?? "Amsterdam, Pays-Bas (Union européenne)";

/** Coordonnées légales d'Ads Auto, reprises dans les contrats. */
export const COMPANY = {
  name: process.env.COMPANY_NAME ?? "Ads Auto",
  legalForm: process.env.COMPANY_LEGAL_FORM ?? "[FORME JURIDIQUE]",
  address: process.env.COMPANY_ADDRESS ?? "[ADRESSE DU SIÈGE]",
  vat: process.env.COMPANY_VAT ?? "[NUMÉRO D'ENTREPRISE / TVA]",
  email: process.env.COMPANY_EMAIL ?? "contact@adsauto.be",
  signatory: process.env.COMPANY_SIGNATORY ?? "Youssef Seddiki",
};
