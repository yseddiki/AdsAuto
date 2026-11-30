ALTER TYPE "public"."vehicle_kind" ADD VALUE 'car';--> statement-breakpoint
ALTER TABLE "owner_leads" ADD COLUMN "vehicle_make" text;--> statement-breakpoint
ALTER TABLE "owner_leads" ADD COLUMN "vehicle_model" text;--> statement-breakpoint
ALTER TABLE "owner_leads" ADD COLUMN "vehicle_color" text;--> statement-breakpoint
ALTER TABLE "owner_leads" ADD COLUMN "placements" text[];--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "make" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "placements" text[];