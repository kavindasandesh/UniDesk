ALTER TYPE "public"."user_role" ADD VALUE 'lecturer' BEFORE 'admin';--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'mentor' BEFORE 'admin';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "university_id" DROP NOT NULL;