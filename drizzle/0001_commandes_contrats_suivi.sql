CREATE TYPE "public"."contract_kind" AS ENUM('marque', 'prestataire');--> statement-breakpoint
CREATE TYPE "public"."contract_status" AS ENUM('a-signer', 'signe', 'refuse', 'annule');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('en-attente', 'paye', 'impaye', 'annule');--> statement-breakpoint
CREATE TYPE "public"."plan" AS ENUM('essentiel', 'pro');--> statement-breakpoint
CREATE TYPE "public"."signature_provider" AS ENUM('docusign', 'simple');--> statement-breakpoint
CREATE TYPE "public"."tracking_mode" AS ENUM('app', 'boitier');--> statement-breakpoint
ALTER TYPE "public"."campaign_status" ADD VALUE 'a-payer';--> statement-breakpoint
ALTER TYPE "public"."campaign_status" ADD VALUE 'en-preparation';--> statement-breakpoint
ALTER TYPE "public"."campaign_status" ADD VALUE 'annulee';--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "contract_kind" NOT NULL,
	"reference" text NOT NULL,
	"campaign_id" uuid NOT NULL,
	"offer_id" uuid,
	"brand_id" uuid,
	"provider_id" uuid,
	"status" "contract_status" DEFAULT 'a-signer' NOT NULL,
	"signer_name" text NOT NULL,
	"signer_email" text NOT NULL,
	"signature_provider" "signature_provider",
	"docusign_envelope_id" text,
	"pdf_key" text NOT NULL,
	"signed_pdf_key" text,
	"signed_at" timestamp with time zone,
	"signature_evidence" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contracts_reference_unique" UNIQUE("reference"),
	CONSTRAINT "contracts_docusign_envelope_id_unique" UNIQUE("docusign_envelope_id")
);
--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "vat_number" text;--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "stripe_customer_id" text;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "plan" "plan";--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "vehicle_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "months" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "monthly_price_cents" integer;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "cities" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "vehicle_mix" text;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "wrap" text;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "preferred_vehicle_codes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "wrap_deadline" date;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "payment_status" "payment_status" DEFAULT 'en-attente' NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "stripe_checkout_session_id" text;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "stripe_subscription_id" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "tracking_device_id" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "tracking_mode" "tracking_mode";--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contracts_campaign_idx" ON "contracts" USING btree ("campaign_id");--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_tracking_device_id_unique" UNIQUE("tracking_device_id");