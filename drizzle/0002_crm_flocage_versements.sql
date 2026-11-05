CREATE TYPE "public"."payout_status" AS ENUM('a-payer', 'paye');--> statement-breakpoint
CREATE TYPE "public"."proposal_status" AS ENUM('brouillon', 'envoyee', 'vue', 'acceptee', 'refusee', 'expiree');--> statement-breakpoint
CREATE TYPE "public"."prospect_status" AS ENUM('a-contacter', 'contacte', 'rdv', 'proposition', 'gagne', 'perdu');--> statement-breakpoint
CREATE TYPE "public"."wrap_status" AS ENUM('a-planifier', 'planifie', 'pose', 'retire');--> statement-breakpoint
CREATE TABLE "payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider_id" uuid NOT NULL,
	"campaign_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"month" date NOT NULL,
	"days" integer NOT NULL,
	"amount_cents" integer NOT NULL,
	"status" "payout_status" DEFAULT 'a-payer' NOT NULL,
	"paid_at" timestamp with time zone,
	"payment_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token" text NOT NULL,
	"reference" text NOT NULL,
	"prospect_id" uuid,
	"status" "proposal_status" DEFAULT 'brouillon' NOT NULL,
	"company" text NOT NULL,
	"contact_name" text,
	"email" text,
	"title" text NOT NULL,
	"message" text,
	"plan" "plan" NOT NULL,
	"vehicle_count" integer NOT NULL,
	"months" integer NOT NULL,
	"monthly_price_cents" integer NOT NULL,
	"cities" text[] DEFAULT '{}'::text[] NOT NULL,
	"vehicle_mix" text DEFAULT 'Mixte' NOT NULL,
	"wrap" text DEFAULT 'Flocage complet' NOT NULL,
	"vehicle_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"valid_until" date NOT NULL,
	"sent_at" timestamp with time zone,
	"viewed_at" timestamp with time zone,
	"view_count" integer DEFAULT 0 NOT NULL,
	"responded_at" timestamp with time zone,
	"decline_reason" text,
	"campaign_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proposals_token_unique" UNIQUE("token"),
	CONSTRAINT "proposals_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE TABLE "prospect_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prospect_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prospects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" text NOT NULL,
	"sector" text,
	"city" text,
	"contact_name" text,
	"contact_role" text,
	"email" text,
	"phone" text,
	"website" text,
	"status" "prospect_status" DEFAULT 'a-contacter' NOT NULL,
	"source" text DEFAULT 'prospection' NOT NULL,
	"budget_cents" integer,
	"next_action" text,
	"next_action_on" date,
	"notes" text,
	"quote_request_id" uuid,
	"brand_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wrappers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"company" text,
	"email" text NOT NULL,
	"phone" text,
	"cities" text[] DEFAULT '{}'::text[] NOT NULL,
	"default_cost_cents" integer,
	"notes" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_status" "wrap_status" DEFAULT 'a-planifier' NOT NULL;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrapper_id" uuid;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_scheduled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_address" text;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_notes" text;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_cost_cents" integer;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_token" text;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "wrap_photo_keys" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "artwork_keys" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "objective_progress" ADD COLUMN "acc" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "objectives" ADD COLUMN "zone" jsonb;--> statement-breakpoint
ALTER TABLE "objectives" ADD COLUMN "zone_to" jsonb;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospect_activities" ADD CONSTRAINT "prospect_activities_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospects" ADD CONSTRAINT "prospects_quote_request_id_quote_requests_id_fk" FOREIGN KEY ("quote_request_id") REFERENCES "public"."quote_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospects" ADD CONSTRAINT "prospects_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "payouts_unique_idx" ON "payouts" USING btree ("campaign_id","vehicle_id","month");--> statement-breakpoint
CREATE INDEX "payouts_provider_idx" ON "payouts" USING btree ("provider_id");--> statement-breakpoint
CREATE INDEX "proposals_prospect_idx" ON "proposals" USING btree ("prospect_id");--> statement-breakpoint
CREATE INDEX "prospect_activities_idx" ON "prospect_activities" USING btree ("prospect_id","created_at");--> statement-breakpoint
CREATE INDEX "prospects_status_idx" ON "prospects" USING btree ("status");--> statement-breakpoint
CREATE INDEX "prospects_next_idx" ON "prospects" USING btree ("next_action_on");--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD CONSTRAINT "campaign_vehicles_wrapper_id_wrappers_id_fk" FOREIGN KEY ("wrapper_id") REFERENCES "public"."wrappers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD CONSTRAINT "campaign_vehicles_wrap_token_unique" UNIQUE("wrap_token");--> statement-breakpoint
UPDATE "campaign_vehicles" SET "wrap_status" = 'pose' WHERE "wrapped_on" IS NOT NULL;
