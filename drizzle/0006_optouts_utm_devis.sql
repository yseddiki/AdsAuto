CREATE TABLE "email_optouts" (
	"email" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ack_sent_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "utm_source" text;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "utm_campaign" text;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "utm_content" text;