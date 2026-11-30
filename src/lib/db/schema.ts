import { relations, sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["marque", "prestataire", "admin"]);
export const vehicleKindEnum = pgEnum("vehicle_kind", ["van", "truck", "car"]);
export const vehicleStatusEnum = pgEnum("vehicle_status", ["en-verification", "disponible", "en-campagne", "bientot", "refuse"]);
export const campaignStatusEnum = pgEnum("campaign_status", ["brouillon", "a-signer", "active", "terminee", "a-payer", "en-preparation", "annulee"]);
export const planEnum = pgEnum("plan", ["essentiel", "pro"]);
export const trackingModeEnum = pgEnum("tracking_mode", ["app", "boitier"]);
export const paymentStatusEnum = pgEnum("payment_status", ["en-attente", "paye", "impaye", "annule"]);
export const contractKindEnum = pgEnum("contract_kind", ["marque", "prestataire"]);
export const contractStatusEnum = pgEnum("contract_status", ["a-signer", "signe", "refuse", "annule"]);
export const signatureProviderEnum = pgEnum("signature_provider", ["docusign", "simple"]);
export const objectiveTypeEnum = pgEnum("objective_type", ["trajet", "stationnement", "km", "passages"]);
export const objectivePeriodEnum = pgEnum("objective_period", ["jour", "semaine"]);
export const offerStatusEnum = pgEnum("offer_status", ["proposee", "acceptee", "refusee"]);
export const quoteStatusEnum = pgEnum("quote_status", ["nouvelle", "en-cours", "gagnee", "perdue"]);
export const prospectStatusEnum = pgEnum("prospect_status", ["a-contacter", "contacte", "rdv", "proposition", "gagne", "perdu"]);
export const proposalStatusEnum = pgEnum("proposal_status", ["brouillon", "envoyee", "vue", "acceptee", "refusee", "expiree"]);
export const wrapStatusEnum = pgEnum("wrap_status", ["a-planifier", "planifie", "pose", "retire"]);
export const payoutStatusEnum = pgEnum("payout_status", ["a-payer", "paye"]);
export const documentKindEnum = pgEnum("document_kind", ["piece-identite", "certificat-immatriculation", "assurance"]);
export const documentStatusEnum = pgEnum("document_status", ["a-verifier", "verifie", "refuse"]);
export const ownerLeadStatusEnum = pgEnum("owner_lead_status", ["nouveau", "contacte", "compte-cree", "vehicule-valide", "ecarte"]);
export const tripStatusEnum = pgEnum("trip_status", ["en-cours", "en-arret", "termine"]);
/** conduite : GPS actif ; arret : pause demandée par le chauffeur (GPS coupé) ; non-suivi : suivi interrompu (km estimés). */
export const tripSegmentKindEnum = pgEnum("trip_segment_kind", ["conduite", "arret", "non-suivi"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Un compte de connexion (Auth0 ou démo). Le rôle est décidé à l'inscription. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  authSub: text("auth_sub").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  role: roleEnum("role"),
  createdAt: createdAt(),
});

export const brands = pgTable("brands", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone"),
  vatNumber: text("vat_number"),
  address: text("address"),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: createdAt(),
});

export const providers = pgTable("providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  company: text("company"),
  createdAt: createdAt(),
});

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    providerId: uuid("provider_id").references(() => providers.id, { onDelete: "set null" }),
    kind: vehicleKindEnum("kind").notNull(),
    /** Marque et modèle, tels qu'affichés partout (ex. « Renault Master »). */
    model: text("model").notNull(),
    /** Marque seule (ex. « Renault »), saisie depuis l'inscription par emplacements ; absente sur les anciens véhicules. */
    make: text("make"),
    plate: text("plate"),
    /** Identifiant de couleur (src/lib/vehicle-options.ts) ; anciens véhicules : texte libre (« Blanc »). */
    color: text("color"),
    /** Emplacements où le propriétaire accepte un flocage (capot, flanc-gauche, flanc-droit, arriere, vitre-arriere). */
    placements: text("placements").array(),
    trade: text("trade"),
    ownerLabel: text("owner_label"),
    city: text("city").notNull(),
    kmPerWeek: integer("km_per_week").notNull(),
    surfaceM2: integer("surface_m2").notNull(),
    status: vehicleStatusEnum("status").notNull().default("en-verification"),
    availableFrom: date("available_from"),
    photoKeys: text("photo_keys").array().notNull().default(sql`'{}'::text[]`),
    /** Empreinte SHA-256 de la clé secrète du boîtier GPS (jamais la clé en clair). */
    gpsDeviceKeyHash: text("gps_device_key_hash").unique(),
    /** Identifiant de l'appareil de suivi : celui saisi dans l'app Traccar Client, ou l'IMEI du boîtier. */
    trackingDeviceId: text("tracking_device_id").unique(),
    trackingMode: trackingModeEnum("tracking_mode"),
    gpsOnline: boolean("gps_online").notNull().default(false),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    lastLocationLabel: text("last_location_label"),
    /** Véhicule créé pour tester le parcours (campagne de test) : jamais dans la galerie publique. */
    isTest: boolean("is_test").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("vehicles_status_idx").on(t.status), index("vehicles_provider_idx").on(t.providerId)],
);

export type Zone = { name: string; center: [number, number]; radiusM: number };

export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().defaultRandom(),
  brandId: uuid("brand_id")
    .notNull()
    .references(() => brands.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  contractRef: text("contract_ref").notNull().unique(),
  status: campaignStatusEnum("status").notNull().default("brouillon"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  docusignEnvelopeId: text("docusign_envelope_id"),
  reportRecipients: text("report_recipients").array().notNull().default(sql`'{}'::text[]`),
  targetCommunes: text("target_communes").array().notNull().default(sql`'{}'::text[]`),
  zones: jsonb("zones").$type<Zone[]>().notNull().default([]),
  /* Commande */
  plan: planEnum("plan"),
  vehicleCount: integer("vehicle_count").notNull().default(0),
  months: integer("months").notNull().default(3),
  /** Prix mensuel par véhicule, HTVA, en centimes */
  monthlyPriceCents: integer("monthly_price_cents"),
  cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
  vehicleMix: text("vehicle_mix"),
  wrap: text("wrap"),
  preferredVehicleCodes: text("preferred_vehicle_codes").array().notNull().default(sql`'{}'::text[]`),
  wrapDeadline: date("wrap_deadline"),
  /** Visuels envoyés par la marque (fichiers privés) */
  artworkKeys: text("artwork_keys").array().notNull().default(sql`'{}'::text[]`),
  /* Paiement (Stripe) */
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("en-attente"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  /** Campagne de test (« Marque test ») : marquée test partout et exclue des totaux financiers. */
  isTest: boolean("is_test").notNull().default(false),
  createdAt: createdAt(),
});

/** Contrat à signer (marque ou prestataire), via DocuSign ou signature électronique simple. */
export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: contractKindEnum("kind").notNull(),
    reference: text("reference").notNull().unique(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    offerId: uuid("offer_id").references(() => offers.id, { onDelete: "set null" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "cascade" }),
    providerId: uuid("provider_id").references(() => providers.id, { onDelete: "cascade" }),
    status: contractStatusEnum("status").notNull().default("a-signer"),
    signerName: text("signer_name").notNull(),
    signerEmail: text("signer_email").notNull(),
    signatureProvider: signatureProviderEnum("signature_provider"),
    docusignEnvelopeId: text("docusign_envelope_id").unique(),
    pdfKey: text("pdf_key").notNull(),
    signedPdfKey: text("signed_pdf_key"),
    signedAt: timestamp("signed_at", { withTimezone: true }),
    /** Preuve de la signature simple : IP, navigateur, nom saisi */
    signatureEvidence: jsonb("signature_evidence").$type<Record<string, string>>(),
    createdAt: createdAt(),
  },
  (t) => [index("contracts_campaign_idx").on(t.campaignId)],
);

export const campaignVehicles = pgTable(
  "campaign_vehicles",
  {
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    wrappedOn: date("wrapped_on"),
    removalOn: date("removal_on"),
    photoDue: date("photo_due"),
    /* Flocage */
    wrapStatus: wrapStatusEnum("wrap_status").notNull().default("a-planifier"),
    wrapperId: uuid("wrapper_id").references(() => wrappers.id, { onDelete: "set null" }),
    wrapScheduledAt: timestamp("wrap_scheduled_at", { withTimezone: true }),
    wrapAddress: text("wrap_address"),
    wrapNotes: text("wrap_notes"),
    /** Coût du flocage facturé par le floqueur, HTVA, en centimes */
    wrapCostCents: integer("wrap_cost_cents"),
    /** Jeton de la fiche d'intervention envoyée au floqueur (/flocage/<jeton>) */
    wrapToken: text("wrap_token").unique(),
    wrapPhotoKeys: text("wrap_photo_keys").array().notNull().default(sql`'{}'::text[]`),
    /** Rappel « pas de trajet depuis 2 jours ouvrés » envoyé au propriétaire (une fois par période de silence) */
    inactivityReminderAt: timestamp("inactivity_reminder_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.vehicleId] })],
);

/** Objectif défini dans le contrat, pour un véhicule, à répéter chaque jour ou chaque semaine. */
export const objectives = pgTable(
  "objectives",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    type: objectiveTypeEnum("type").notNull(),
    period: objectivePeriodEnum("period").notNull(),
    label: text("label").notNull(),
    detail: text("detail"),
    target: integer("target").notNull(),
    unit: text("unit").notNull(),
    /** Zone de l'objectif (stationnement, passages) ou zone de départ A (trajet) */
    zone: jsonb("zone").$type<Zone>(),
    /** Zone d'arrivée B (trajet) */
    zoneTo: jsonb("zone_to").$type<Zone>(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("objectives_campaign_idx").on(t.campaignId), index("objectives_vehicle_idx").on(t.vehicleId)],
);

/** Avancement d'un objectif sur une période (le jour, ou le lundi de la semaine). */
export const objectiveProgress = pgTable(
  "objective_progress",
  {
    objectiveId: uuid("objective_id")
      .notNull()
      .references(() => objectives.id, { onDelete: "cascade" }),
    periodStart: date("period_start").notNull(),
    done: integer("done").notNull().default(0),
    /** Cumul précis (minutes de stationnement, passages…) : done = partie entière */
    acc: real("acc").notNull().default(0),
    reachedAt: timestamp("reached_at", { withTimezone: true }),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.objectiveId, t.periodStart] })],
);

/** Agrégats quotidiens par véhicule, alimentés par le GPS. */
export const dailyStats = pgTable(
  "daily_stats",
  {
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    km: real("km").notNull().default(0),
    minutesDriving: integer("minutes_driving").notNull().default(0),
    minutesPeak: integer("minutes_peak").notNull().default(0),
    communes: text("communes").array().notNull().default(sql`'{}'::text[]`),
  },
  (t) => [primaryKey({ columns: [t.vehicleId, t.day] })],
);

export const gpsPositions = pgTable(
  "gps_positions",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    speedKmh: real("speed_kmh"),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("gps_vehicle_time_idx").on(t.vehicleId, t.recordedAt)],
);

/** Campagne proposée à un prestataire, qu'il accepte ou refuse. */
export const offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    status: offerStatusEnum("status").notNull().default("proposee"),
    duration: text("duration").notNull(),
    area: text("area").notNull(),
    objectivesSummary: text("objectives_summary").notNull(),
    monthlyAmountCents: integer("monthly_amount_cents"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("offers_campaign_vehicle_idx").on(t.campaignId, t.vehicleId)],
);

export const quoteRequests = pgTable("quote_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  status: quoteStatusEnum("status").notNull().default("nouvelle"),
  goal: text("goal").notNull(),
  cities: text("cities").array().notNull(),
  vehicleCount: integer("vehicle_count").notNull(),
  duration: text("duration").notNull(),
  mix: text("mix").notNull(),
  wrap: text("wrap").notNull(),
  company: text("company").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  notes: text("notes"),
  vehicleCode: text("vehicle_code"),
  /** Provenance (lien d'un e-mail de prospection) */
  utmSource: text("utm_source"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  createdAt: createdAt(),
});

/** Marque prospectée par Ads Auto (CRM). */
export const prospects = pgTable(
  "prospects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    company: text("company").notNull(),
    sector: text("sector"),
    city: text("city"),
    contactName: text("contact_name"),
    contactRole: text("contact_role"),
    email: text("email"),
    phone: text("phone"),
    website: text("website"),
    status: prospectStatusEnum("status").notNull().default("a-contacter"),
    source: text("source").notNull().default("prospection"),
    /** Budget mensuel estimé, en centimes */
    budgetCents: integer("budget_cents"),
    nextAction: text("next_action"),
    nextActionOn: date("next_action_on"),
    notes: text("notes"),
    quoteRequestId: uuid("quote_request_id").references(() => quoteRequests.id, { onDelete: "set null" }),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("prospects_status_idx").on(t.status), index("prospects_next_idx").on(t.nextActionOn)],
);

/** Historique des échanges avec un prospect. */
export const prospectActivities = pgTable(
  "prospect_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    prospectId: uuid("prospect_id")
      .notNull()
      .references(() => prospects.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("prospect_activities_idx").on(t.prospectId, t.createdAt)],
);

/** Proposition commerciale envoyée à une marque : page publique /proposition/<jeton>. */
export const proposals = pgTable(
  "proposals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    token: text("token").notNull().unique(),
    reference: text("reference").notNull().unique(),
    prospectId: uuid("prospect_id").references(() => prospects.id, { onDelete: "set null" }),
    status: proposalStatusEnum("status").notNull().default("brouillon"),
    company: text("company").notNull(),
    contactName: text("contact_name"),
    email: text("email"),
    title: text("title").notNull(),
    message: text("message"),
    plan: planEnum("plan").notNull(),
    vehicleCount: integer("vehicle_count").notNull(),
    months: integer("months").notNull(),
    /** Prix mensuel par véhicule proposé, HTVA, en centimes */
    monthlyPriceCents: integer("monthly_price_cents").notNull(),
    cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
    vehicleMix: text("vehicle_mix").notNull().default("Mixte"),
    wrap: text("wrap").notNull().default("Flocage complet"),
    vehicleCodes: text("vehicle_codes").array().notNull().default(sql`'{}'::text[]`),
    validUntil: date("valid_until").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }),
    viewCount: integer("view_count").notNull().default(0),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    declineReason: text("decline_reason"),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("proposals_prospect_idx").on(t.prospectId)],
);

/** Floqueur partenaire (pose et retrait des flocages). */
export const wrappers = pgTable("wrappers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  company: text("company"),
  email: text("email").notNull(),
  phone: text("phone"),
  cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
  /** Tarif habituel par véhicule, HTVA, en centimes */
  defaultCostCents: integer("default_cost_cents"),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

/** Versement mensuel au prestataire pour un véhicule en campagne. */
export const payouts = pgTable(
  "payouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    /** Premier jour du mois concerné */
    month: date("month").notNull(),
    days: integer("days").notNull(),
    amountCents: integer("amount_cents").notNull(),
    status: payoutStatusEnum("status").notNull().default("a-payer"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paymentRef: text("payment_ref"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("payouts_unique_idx").on(t.campaignId, t.vehicleId, t.month), index("payouts_provider_idx").on(t.providerId)],
);

/**
 * Documents envoyés par le propriétaire pour vérifier qu'il est bien titulaire / utilisateur autorisé du véhicule.
 * - pièce d'identité : liée à la personne (vehicleId null). Fichier supprimé dès la décision d'Ads Auto,
 *   ou 30 jours après l'envoi sans vérification (RGPD : minimisation) ; la ligne garde la trace du contrôle ;
 * - certificat d'immatriculation, attestation d'assurance : liés à un véhicule, gardés pendant la collaboration.
 * fileKey est vidé (et fileDeletedAt renseigné) quand le fichier est supprimé du stockage.
 */
export const providerDocuments = pgTable(
  "provider_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id, { onDelete: "cascade" }),
    kind: documentKindEnum("kind").notNull(),
    status: documentStatusEnum("status").notNull().default("a-verifier"),
    fileKey: text("file_key"),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /** Administrateur Ads Auto qui a vérifié ou refusé le document */
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    refusalReason: text("refusal_reason"),
    fileDeletedAt: timestamp("file_deleted_at", { withTimezone: true }),
  },
  (t) => [index("provider_documents_provider_idx").on(t.providerId)],
);

/**
 * Pré-inscription d'un propriétaire sans compte (formulaire de /proprietaires#inscription).
 * La provenance (utm_*, ref) dit quelle vague d'e-mails a converti. Relié au prestataire
 * quand la personne crée ensuite son compte avec la même adresse e-mail.
 */
export type OwnerLeadEvent = { at: string; text: string };

export const ownerLeads = pgTable(
  "owner_leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: ownerLeadStatusEnum("status").notNull().default("nouveau"),
    fullName: text("full_name").notNull(),
    company: text("company"),
    phone: text("phone").notNull(),
    /** En minuscules (comparaison avec l'e-mail du compte créé ensuite). */
    email: text("email").notNull(),
    /** Commune ou code postal, tel que saisi. */
    locality: text("locality").notNull(),
    /** voiture, camionnette ou camion (anciennes fiches : « utilitaire », lu comme une voiture). */
    vehicleType: text("vehicle_type").notNull(),
    /** Marque, modèle, couleur et emplacements acceptés : absents des fiches reçues avant l'inscription par emplacements. */
    vehicleMake: text("vehicle_make"),
    vehicleModel: text("vehicle_model"),
    vehicleColor: text("vehicle_color"),
    placements: text("placements").array(),
    vehicleCount: integer("vehicle_count").notNull(),
    kmPerDay: text("km_per_day").notNull(),
    sector: text("sector").notNull(),
    utmSource: text("utm_source"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    ref: text("ref"),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    /** Note de suivi de l'admin : seul l'admin l'écrit, jamais le formulaire public. */
    note: text("note"),
    /**
     * Journal automatique, séparé de la note : renvois du formulaire public, compte créé avec une adresse non vérifiée.
     * Limité aux derniers événements (OWNER_LEAD_MAX_EVENTS).
     */
    events: jsonb("events").$type<OwnerLeadEvent[]>().notNull().default([]),
    nextContactOn: date("next_contact_on"),
    providerId: uuid("provider_id").references(() => providers.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("owner_leads_status_idx").on(t.status), index("owner_leads_email_idx").on(t.email), index("owner_leads_created_idx").on(t.createdAt)],
);

/**
 * Liste d'opposition (art. XII.13 CDE, AR du 4 avril 2003) : adresses qui ne veulent plus recevoir
 * de communications commerciales. Adresse en minuscules ; accusé de réception envoyé une seule fois.
 */
export const emailOptouts = pgTable("email_optouts", {
  email: text("email").primaryKey(),
  /** D'où vient la demande : « lien » (?e= d'un e-mail), « formulaire » (saisie sur la page) */
  source: text("source").notNull(),
  createdAt: createdAt(),
  ackSentAt: timestamp("ack_sent_at", { withTimezone: true }),
});

/**
 * Trajet enregistré depuis l'écran chauffeur (/conduite) : Démarrer → Arrêt → Reprendre → … → Terminer.
 * Les totaux sont recalculés depuis les segments à chaque événement (état mémorisé au fil de l'eau).
 * km mesurés (GPS, comptés dans daily_stats et les objectifs) et km estimés (suivi interrompu) restent séparés.
 */
export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    /** Compte qui a démarré le trajet */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    status: tripStatusEnum("status").notNull().default("en-cours"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Dernier point GPS compté pour ce trajet */
    lastPointAt: timestamp("last_point_at", { withTimezone: true }),
    /** Dernier point venu de l'écran chauffeur (une seule source à la fois avec Traccar Client) */
    lastWebPointAt: timestamp("last_web_point_at", { withTimezone: true }),
    kmMeasured: real("km_measured").notNull().default(0),
    kmEstimated: real("km_estimated").notNull().default(0),
    drivingSeconds: integer("driving_seconds").notNull().default(0),
    stopSeconds: integer("stop_seconds").notNull().default(0),
    stopCount: integer("stop_count").notNull().default(0),
    untrackedSeconds: integer("untracked_seconds").notNull().default(0),
    /** Clôturé automatiquement (trajet oublié ouvert) */
    autoClosed: boolean("auto_closed").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("trips_vehicle_time_idx").on(t.vehicleId, t.startedAt),
    // Un seul trajet ouvert par véhicule.
    uniqueIndex("trips_one_open_per_vehicle").on(t.vehicleId).where(sql`${t.status} <> 'termine'`),
  ],
);

export const tripSegments = pgTable(
  "trip_segments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    kind: tripSegmentKindEnum("kind").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** conduite : km mesurés ; non-suivi : km estimés (vol d'oiseau × coefficient routier) */
    km: real("km").notNull().default(0),
  },
  (t) => [index("trip_segments_trip_idx").on(t.tripId, t.startedAt)],
);

/* Relations (pour db.query.*) */
export const usersRelations = relations(users, ({ many }) => ({ brands: many(brands), providers: many(providers) }));
export const brandsRelations = relations(brands, ({ one, many }) => ({ owner: one(users, { fields: [brands.ownerUserId], references: [users.id] }), campaigns: many(campaigns) }));
export const providersRelations = relations(providers, ({ one, many }) => ({ user: one(users, { fields: [providers.userId], references: [users.id] }), vehicles: many(vehicles) }));
export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  provider: one(providers, { fields: [vehicles.providerId], references: [providers.id] }),
  campaignLinks: many(campaignVehicles),
  objectives: many(objectives),
}));
export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  brand: one(brands, { fields: [campaigns.brandId], references: [brands.id] }),
  vehicles: many(campaignVehicles),
  objectives: many(objectives),
}));
export const campaignVehiclesRelations = relations(campaignVehicles, ({ one }) => ({
  campaign: one(campaigns, { fields: [campaignVehicles.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [campaignVehicles.vehicleId], references: [vehicles.id] }),
  wrapper: one(wrappers, { fields: [campaignVehicles.wrapperId], references: [wrappers.id] }),
}));
export const objectivesRelations = relations(objectives, ({ one, many }) => ({
  campaign: one(campaigns, { fields: [objectives.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [objectives.vehicleId], references: [vehicles.id] }),
  progress: many(objectiveProgress),
}));
export const objectiveProgressRelations = relations(objectiveProgress, ({ one }) => ({
  objective: one(objectives, { fields: [objectiveProgress.objectiveId], references: [objectives.id] }),
}));
export const contractsRelations = relations(contracts, ({ one }) => ({
  campaign: one(campaigns, { fields: [contracts.campaignId], references: [campaigns.id] }),
  brand: one(brands, { fields: [contracts.brandId], references: [brands.id] }),
  provider: one(providers, { fields: [contracts.providerId], references: [providers.id] }),
}));
export const offersRelations = relations(offers, ({ one }) => ({
  campaign: one(campaigns, { fields: [offers.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [offers.vehicleId], references: [vehicles.id] }),
}));
export const prospectsRelations = relations(prospects, ({ one, many }) => ({
  brand: one(brands, { fields: [prospects.brandId], references: [brands.id] }),
  activities: many(prospectActivities),
  proposals: many(proposals),
}));
export const prospectActivitiesRelations = relations(prospectActivities, ({ one }) => ({
  prospect: one(prospects, { fields: [prospectActivities.prospectId], references: [prospects.id] }),
}));
export const proposalsRelations = relations(proposals, ({ one }) => ({
  prospect: one(prospects, { fields: [proposals.prospectId], references: [prospects.id] }),
  campaign: one(campaigns, { fields: [proposals.campaignId], references: [campaigns.id] }),
}));
export const providerDocumentsRelations = relations(providerDocuments, ({ one }) => ({
  provider: one(providers, { fields: [providerDocuments.providerId], references: [providers.id] }),
  vehicle: one(vehicles, { fields: [providerDocuments.vehicleId], references: [vehicles.id] }),
  reviewer: one(users, { fields: [providerDocuments.reviewedBy], references: [users.id] }),
}));
export const tripsRelations = relations(trips, ({ one, many }) => ({
  vehicle: one(vehicles, { fields: [trips.vehicleId], references: [vehicles.id] }),
  campaign: one(campaigns, { fields: [trips.campaignId], references: [campaigns.id] }),
  segments: many(tripSegments),
}));
export const tripSegmentsRelations = relations(tripSegments, ({ one }) => ({
  trip: one(trips, { fields: [tripSegments.tripId], references: [trips.id] }),
}));
export const payoutsRelations = relations(payouts, ({ one }) => ({
  provider: one(providers, { fields: [payouts.providerId], references: [providers.id] }),
  campaign: one(campaigns, { fields: [payouts.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [payouts.vehicleId], references: [vehicles.id] }),
}));

/** Octets bruts (bytea). PGlite rend un Uint8Array, postgres-js un Buffer : les deux sont des Uint8Array. */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  toDriver: (v) => Buffer.from(v),
});

/**
 * Fichiers privés (contrats PDF, photos de véhicules, visuels, preuves de pose) quand Spaces
 * n'est pas configuré en production : le disque d'App Platform est effacé à chaque déploiement.
 */
export const storedFiles = pgTable("stored_files", {
  key: text("key").primaryKey(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
