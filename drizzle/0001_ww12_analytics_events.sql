CREATE TABLE IF NOT EXISTS "analytics_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_type" text NOT NULL,
	"path" text DEFAULT '' NOT NULL,
	"referrer_domain" text DEFAULT '' NOT NULL,
	"traffic_source" text DEFAULT '' NOT NULL,
	"crawler_sig" text DEFAULT '' NOT NULL,
	"outcome" text DEFAULT '' NOT NULL,
	"entry_id" uuid,
	"is_test" boolean DEFAULT false NOT NULL,
	"is_historical" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "analytics_events_created_idx" ON "analytics_events" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "analytics_events_type_idx" ON "analytics_events" USING btree ("event_type");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "analytics_search" (
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"subject" text NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	"empty_results" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "analytics_search_day_kind_subject_pk" PRIMARY KEY("day","kind","subject")
);
