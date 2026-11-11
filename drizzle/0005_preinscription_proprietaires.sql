CREATE TYPE "public"."owner_lead_status" AS ENUM('nouveau', 'contacte', 'compte-cree', 'vehicule-valide', 'ecarte');--> statement-breakpoint
CREATE TABLE "owner_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "owner_lead_status" DEFAULT 'nouveau' NOT NULL,
	"full_name" text NOT NULL,
	"company" text,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"locality" text NOT NULL,
	"vehicle_type" text NOT NULL,
	"vehicle_count" integer NOT NULL,
	"km_per_day" text NOT NULL,
	"sector" text NOT NULL,
	"utm_source" text,
	"utm_campaign" text,
	"utm_content" text,
	"ref" text,
	"consent_at" timestamp with time zone NOT NULL,
	"note" text,
	"next_contact_on" date,
	"provider_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "owner_leads" ADD CONSTRAINT "owner_leads_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "owner_leads_status_idx" ON "owner_leads" USING btree ("status");--> statement-breakpoint
CREATE INDEX "owner_leads_email_idx" ON "owner_leads" USING btree ("email");--> statement-breakpoint
CREATE INDEX "owner_leads_created_idx" ON "owner_leads" USING btree ("created_at");