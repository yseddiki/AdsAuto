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

export const SITE_URL = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * Où tournent le site et la base (mentions légales, politique de confidentialité).
 * À garder identique à la région DigitalOcean de l'app et du cluster PostgreSQL.
 */
export const HOSTING_LOCATION = process.env.HOSTING_LOCATION ?? "Amsterdam, Pays-Bas (Union européenne)";

/**
 * Forme de l'exploitant : « personne-physique » (indépendant, Ads Auto est sa dénomination commerciale ; par défaut)
 * ou « societe » (SRL…, COMPANY_LEGAL_FORM). Variable COMPANY_KIND.
 */
export type CompanyKind = "personne-physique" | "societe";

/** Coordonnées légales d'Ads Auto, reprises dans les contrats. Lues à l'exécution (pages légales rendues à chaque visite). */
export const COMPANY = {
  name: process.env.COMPANY_NAME ?? "Ads Auto",
  kind: (process.env.COMPANY_KIND === "societe" ? "societe" : "personne-physique") as CompanyKind,
  legalForm: process.env.COMPANY_LEGAL_FORM ?? "[FORME JURIDIQUE]",
  address: process.env.COMPANY_ADDRESS ?? "[ADRESSE DU SIÈGE]",
  vat: process.env.COMPANY_VAT ?? "[NUMÉRO D'ENTREPRISE / TVA]",
  email: process.env.COMPANY_EMAIL ?? "contact@adsauto.be",
  /** Téléphone professionnel (art. III.74 CDE) : affiché dans les mentions légales et le pied de page, ignoré s'il est vide. */
  phone: (process.env.COMPANY_PHONE ?? "").trim(),
  signatory: process.env.COMPANY_SIGNATORY ?? "Youssef Seddiki",
};

/**
 * Qui est juridiquement derrière Ads Auto, en une phrase (mentions légales, CGV, confidentialité, contrats, e-mails).
 * Personne physique : « Ads Auto est la dénomination commerciale de X, entreprise personne physique, numéro
 * d'entreprise BCE …, siège … ». Société : « Ads Auto, SRL, numéro d'entreprise …, siège … ».
 */
export function legalIdentity(c = COMPANY): string {
  return c.kind === "personne-physique"
    ? `${c.name} est la dénomination commerciale de ${c.signatory}, entreprise personne physique, numéro d'entreprise BCE ${c.vat}, siège ${c.address}`
    : `${c.name}, ${c.legalForm}, numéro d'entreprise ${c.vat}, siège ${c.address}`;
}

/** Désignation d'Ads Auto comme partie à un contrat (PDF). */
export function contractParty(c = COMPANY): string {
  return c.kind === "personne-physique"
    ? `${c.signatory}, entreprise personne physique exerçant sous la dénomination commerciale « ${c.name} », dont le siège est situé ${c.address}, numéro d'entreprise BCE ${c.vat}`
    : `${c.name}, ${c.legalForm}, dont le siège est situé ${c.address}, numéro d'entreprise ${c.vat}, représentée par ${c.signatory}`;
}

/* ---------- TVA ---------- */

/** Régime TVA : « assujetti » (TVA belge 21 % ajoutée ; par défaut) ou « franchise » (petites entreprises). Variable COMPANY_VAT_REGIME. */
export type VatRegime = "assujetti" | "franchise";
export const VAT_REGIME: VatRegime = process.env.COMPANY_VAT_REGIME === "franchise" ? "franchise" : "assujetti";

/** Mention obligatoire en franchise. Libellé exact à valider par l'agent finance (art. 56bis du Code TVA). */
export const VAT_FRANCHISE_NOTICE = "Régime particulier de franchise des petites entreprises — TVA non applicable";

export const STANDARD_VAT_RATE = 0.21;

/**
 * Règle TVA unique du site : taux appliqué, libellés à côté des prix, mention légale.
 * Les composants navigateur n'ont pas accès à COMPANY_VAT_REGIME : la page serveur leur passe `regime`.
 * - assujetti : rate 0,21, « HTVA » / « TVAC », pas de mention ;
 * - franchise : rate 0, aucun libellé HTVA/TVAC, mention VAT_FRANCHISE_NOTICE.
 */
export function vatTerms(regime: VatRegime = VAT_REGIME) {
  const franchise = regime === "franchise";
  return {
    regime,
    franchise,
    rate: franchise ? 0 : STANDARD_VAT_RATE,
    /** À coller après un prix hors taxe : « HTVA » ou rien. */
    excl: franchise ? "" : "HTVA",
    /** À coller après un prix toutes taxes : « TVAC » ou rien. */
    incl: franchise ? "" : "TVAC",
    notice: franchise ? VAT_FRANCHISE_NOTICE : null,
  };
}
export type VatTerms = ReturnType<typeof vatTerms>;

/** « 249 € HTVA » (assujetti) ou « 249 € » (franchise). */
export const withExcl = (price: string, t: VatTerms = vatTerms()) => (t.excl ? `${price} ${t.excl}` : price);

/** « 1 000 € HTVA · 1 210 € TVAC » (assujetti) ou « 1 000 € » (franchise). */
export const exclAndIncl = (ht: string, ttc: string, t: VatTerms = vatTerms()) => (t.franchise ? ht : `${ht} ${t.excl} · ${ttc} ${t.incl}`);

/* ---------- Stripe ---------- */

const STRIPE_KEY_SET = Boolean(process.env.STRIPE_SECRET_KEY);

/**
 * La TVA est-elle correctement gérée par Stripe ? En franchise, il n'y a rien à ajouter. En régime assujetti,
 * il faut un taux Stripe (STRIPE_TAX_RATE_ID) ou Stripe Tax (STRIPE_AUTOMATIC_TAX=true) : sinon Checkout
 * encaisserait le montant hors TVA alors que le contrat annonce la TVA comprise.
 */
export const STRIPE_TAX_READY =
  VAT_REGIME === "franchise" || Boolean(process.env.STRIPE_TAX_RATE_ID) || process.env.STRIPE_AUTOMATIC_TAX === "true";

/**
 * Paiement en ligne actif : clé Stripe présente ET TVA gérée. Clé présente sans TVA gérée (assujetti) : Stripe est
 * bloqué par sécurité, la commande passe en facture à régler par virement (/commandes/[id]?paiement=virement),
 * un avertissement est journalisé au démarrage et /api/health renvoie stripeBlocked: true.
 */
export const STRIPE_CONFIGURED = STRIPE_KEY_SET && STRIPE_TAX_READY;
export const STRIPE_BLOCKED = STRIPE_KEY_SET && !STRIPE_TAX_READY;

if (STRIPE_BLOCKED && typeof window === "undefined") {
  console.warn(
    "[stripe] Paiement en ligne désactivé : régime TVA « assujetti » sans STRIPE_TAX_RATE_ID ni STRIPE_AUTOMATIC_TAX=true. Les commandes passent en facture par virement.",
  );
}
