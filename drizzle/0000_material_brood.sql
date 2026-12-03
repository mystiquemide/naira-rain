CREATE TABLE "agent_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"tx_hash" text,
	"detail" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"celebrant_name" text NOT NULL,
	"event_date" text NOT NULL,
	"wallet" text NOT NULL,
	"naira_share_pct" integer DEFAULT 60 NOT NULL,
	"status" text DEFAULT 'setup' NOT NULL,
	"indexed_block" bigint,
	"start_block" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"event_id" text PRIMARY KEY NOT NULL,
	"encrypted" text NOT NULL,
	"expiry" integer NOT NULL,
	"encrypted_proof" text,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "spray_intents" (
	"tx_hash" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"display_name" text NOT NULL,
	"amount_ngn" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sprays" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"tx_hash" text NOT NULL,
	"log_index" integer DEFAULT 0 NOT NULL,
	"from_wallet" text NOT NULL,
	"amount_usdt" bigint NOT NULL,
	"amount_ngn" integer,
	"display_name" text DEFAULT 'Anonymous guest' NOT NULL,
	"block_time" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vendors" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT '' NOT NULL,
	"wallet" text NOT NULL,
	"amount_ngn" integer NOT NULL,
	"paid_tx" text
);
--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spray_intents" ADD CONSTRAINT "spray_intents_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprays" ADD CONSTRAINT "sprays_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "runs_event_idx" ON "agent_runs" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sprays_tx_log_idx" ON "sprays" USING btree ("tx_hash","log_index");--> statement-breakpoint
CREATE INDEX "sprays_event_idx" ON "sprays" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "vendors_event_idx" ON "vendors" USING btree ("event_id");