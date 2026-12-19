CREATE TABLE "chess_games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"white_user_id" uuid NOT NULL,
	"black_user_id" uuid,
	"time_control_id" text DEFAULT '5' NOT NULL,
	"moves_json" text DEFAULT '[]' NOT NULL,
	"white_remaining_ms" integer,
	"black_remaining_ms" integer,
	"turn_started_at" timestamp with time zone,
	"status" text DEFAULT 'waiting' NOT NULL,
	"result" text,
	"result_reason" text,
	"white_last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"black_last_seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chess_games_status_check" CHECK (status in ('waiting', 'active', 'finished', 'abandoned'))
);
--> statement-breakpoint
ALTER TABLE "chess_games" ADD CONSTRAINT "chess_games_white_user_id_users_id_fk" FOREIGN KEY ("white_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chess_games" ADD CONSTRAINT "chess_games_black_user_id_users_id_fk" FOREIGN KEY ("black_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chess_games_status_idx" ON "chess_games" USING btree ("status","created_at");