CREATE TYPE "public"."trip_segment_kind" AS ENUM('conduite', 'arret', 'non-suivi');--> statement-breakpoint
CREATE TYPE "public"."trip_status" AS ENUM('en-cours', 'en-arret', 'termine');--> statement-breakpoint
CREATE TABLE "trip_segments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"kind" "trip_segment_kind" NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"km" real DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"campaign_id" uuid,
	"user_id" uuid,
	"status" "trip_status" DEFAULT 'en-cours' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"last_point_at" timestamp with time zone,
	"last_web_point_at" timestamp with time zone,
	"km_measured" real DEFAULT 0 NOT NULL,
	"km_estimated" real DEFAULT 0 NOT NULL,
	"driving_seconds" integer DEFAULT 0 NOT NULL,
	"stop_seconds" integer DEFAULT 0 NOT NULL,
	"stop_count" integer DEFAULT 0 NOT NULL,
	"untracked_seconds" integer DEFAULT 0 NOT NULL,
	"auto_closed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaign_vehicles" ADD COLUMN "inactivity_reminder_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "is_test" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "is_test" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trip_segments" ADD CONSTRAINT "trip_segments_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trip_segments_trip_idx" ON "trip_segments" USING btree ("trip_id","started_at");--> statement-breakpoint
CREATE INDEX "trips_vehicle_time_idx" ON "trips" USING btree ("vehicle_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "trips_one_open_per_vehicle" ON "trips" USING btree ("vehicle_id") WHERE "trips"."status" <> 'termine';