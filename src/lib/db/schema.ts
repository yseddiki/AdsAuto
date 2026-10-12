import { relations, sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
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
export const vehicleKindEnum = pgEnum("vehicle_kind", ["van", "truck"]);
export const vehicleStatusEnum = pgEnum("vehicle_status", ["en-verification", "disponible", "en-campagne", "bientot", "refuse"]);
export const campaignStatusEnum = pgEnum("campaign_status", ["brouillon", "a-signer", "active", "terminee"]);
export const objectiveTypeEnum = pgEnum("objective_type", ["trajet", "stationnement", "km", "passages"]);
export const objectivePeriodEnum = pgEnum("objective_period", ["jour", "semaine"]);
export const offerStatusEnum = pgEnum("offer_status", ["proposee", "acceptee", "refusee"]);
export const quoteStatusEnum = pgEnum("quote_status", ["nouvelle", "en-cours", "gagnee", "perdue"]);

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
    model: text("model").notNull(),
    plate: text("plate"),
    color: text("color"),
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
    gpsOnline: boolean("gps_online").notNull().default(false),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    lastLocationLabel: text("last_location_label"),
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
  createdAt: createdAt(),
});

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
  createdAt: createdAt(),
});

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
}));
export const objectivesRelations = relations(objectives, ({ one, many }) => ({
  campaign: one(campaigns, { fields: [objectives.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [objectives.vehicleId], references: [vehicles.id] }),
  progress: many(objectiveProgress),
}));
export const objectiveProgressRelations = relations(objectiveProgress, ({ one }) => ({
  objective: one(objectives, { fields: [objectiveProgress.objectiveId], references: [objectives.id] }),
}));
export const offersRelations = relations(offers, ({ one }) => ({
  campaign: one(campaigns, { fields: [offers.campaignId], references: [campaigns.id] }),
  vehicle: one(vehicles, { fields: [offers.vehicleId], references: [vehicles.id] }),
}));
