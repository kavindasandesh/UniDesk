CREATE TABLE "admin_totp_replays" (
	"user_id" uuid NOT NULL,
	"timestep" text NOT NULL,
	"used_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_totp_replays_user_id_timestep_pk" PRIMARY KEY("user_id","timestep")
);
--> statement-breakpoint
ALTER TABLE "admin_totp_replays" ADD CONSTRAINT "admin_totp_replays_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;