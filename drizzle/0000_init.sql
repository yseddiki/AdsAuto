CREATE TYPE "public"."campaign_status" AS ENUM('brouillon', 'a-signer', 'active', 'terminee');--> statement-breakpoint
CREATE TYPE "public"."objective_period" AS ENUM('jour', 'semaine');--> statement-breakpoint
CREATE TYPE "public"."objective_type" AS ENUM('trajet', 'stationnement', 'km', 'passages');--> statement-breakpoint
CREATE TYPE "public"."offer_status" AS ENUM('proposee', 'acceptee', 'refusee');--> statement-breakpoint
CREATE TYPE "public"."quote_status" AS ENUM('nouvelle', 'en-cours', 'gagnee', 'perdue');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('marque', 'prestataire', 'admin');--> statement-breakpoint
CREATE TYPE "public"."vehicle_kind" AS ENUM('van', 'truck');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('en-verification', 'disponible', 'en-campagne', 'bientot', 'refuse');--> statement-breakpoint
CREATE TABLE "brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid,
	"name" text NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaign_vehicles" (
	"campaign_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"label" text NOT NULL,
	"wrapped_on" date,
	"removal_on" date,
	"photo_due" date,
	CONSTRAINT "campaign_vehicles_campaign_id_vehicle_id_pk" PRIMARY KEY("campaign_id","vehicle_id")
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brand_id" uuid NOT NULL,
	"name" text NOT NULL,
	"contract_ref" text NOT NULL,
	"status" "campaign_status" DEFAULT 'brouillon' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"signed_at" timestamp with time zone,
	"docusign_envelope_id" text,
	"report_recipients" text[] DEFAULT '{}'::text[] NOT NULL,
	"target_communes" text[] DEFAULT '{}'::text[] NOT NULL,
	"zones" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaigns_contract_ref_unique" UNIQUE("contract_ref")
);
--> statement-breakpoint
CREATE TABLE "daily_stats" (
	"vehicle_id" uuid NOT NULL,
	"day" date NOT NULL,
	"km" real DEFAULT 0 NOT NULL,
	"minutes_driving" integer DEFAULT 0 NOT NULL,
	"minutes_peak" integer DEFAULT 0 NOT NULL,
	"communes" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "daily_stats_vehicle_id_day_pk" PRIMARY KEY("vehicle_id","day")
);
--> statement-breakpoint
CREATE TABLE "gps_positions" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"speed_kmh" real,
	"recorded_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "objective_progress" (
	"objective_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"done" integer DEFAULT 0 NOT NULL,
	"reached_at" timestamp with time zone,
	"notified_at" timestamp with time zone,
	CONSTRAINT "objective_progress_objective_id_period_start_pk" PRIMARY KEY("objective_id","period_start")
);
--> statement-breakpoint
CREATE TABLE "objectives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"type" "objective_type" NOT NULL,
	"period" "objective_period" NOT NULL,
	"label" text NOT NULL,
	"detail" text,
	"target" integer NOT NULL,
	"unit" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"status" "offer_status" DEFAULT 'proposee' NOT NULL,
	"duration" text NOT NULL,
	"area" text NOT NULL,
	"objectives_summary" text NOT NULL,
	"monthly_amount_cents" integer,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "providers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"company" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "quote_status" DEFAULT 'nouvelle' NOT NULL,
	"goal" text NOT NULL,
	"cities" text[] NOT NULL,
	"vehicle_count" integer NOT NULL,
	"duration" text NOT NULL,
	"mix" text NOT NULL,
	"wrap" text NOT NULL,
	"company" text NOT NULL,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"notes" text,
	"vehicle_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auth_sub" text NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"role" "role",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_auth_sub_unique" UNIQUE("auth_sub")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"provider_id" uuid,
	"kind" "vehicle_kind" NOT NULL,
	"model" text NOT NULL,
	"plate" text,
	"color" text,
	"trade" text,
	"owner_label" text,
	"city" text NOT NULL,
	"km_per_week" integer NOT NULL,
	"surface_m2" integer NOT NULL,
	"status" "vehicle_status" DEFAULT 'en-verification' NOT NULL,
	"available_from" date,
	"photo_keys" text[] DEFAULT '{}'::text[] NOT NULL,
	"gps_device_key_hash" text,
	"gps_online" boolean DEFAULT false NOT NULL,
	"last_seen_at" timestamp with time zone,
	"last_location_label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_code_unique" UNIQUE("code"),
	CONSTRAINT "vehicles_gps_device_key_hash_unique" UNIQUE("gps_device_key_hash")
);
--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD CONSTRAINT "campaign_vehicles_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD CONSTRAINT "campaign_vehicles_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_stats" ADD CONSTRAINT "daily_stats_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gps_positions" ADD CONSTRAINT "gps_positions_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "objective_progress" ADD CONSTRAINT "objective_progress_objective_id_objectives_id_fk" FOREIGN KEY ("objective_id") REFERENCES "public"."objectives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "objectives" ADD CONSTRAINT "objectives_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "objectives" ADD CONSTRAINT "objectives_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providers" ADD CONSTRAINT "providers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gps_vehicle_time_idx" ON "gps_positions" USING btree ("vehicle_id","recorded_at");--> statement-breakpoint
CREATE INDEX "objectives_campaign_idx" ON "objectives" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "objectives_vehicle_idx" ON "objectives" USING btree ("vehicle_id");--> statement-breakpoint
CREATE UNIQUE INDEX "offers_campaign_vehicle_idx" ON "offers" USING btree ("campaign_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicles_status_idx" ON "vehicles" USING btree ("status");--> statement-breakpoint
CREATE INDEX "vehicles_provider_idx" ON "vehicles" USING btree ("provider_id");