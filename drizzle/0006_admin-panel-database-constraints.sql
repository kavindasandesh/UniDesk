CREATE INDEX "admin_invites_email_created_idx" ON "admin_invites" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "reports_status_created_idx" ON "reports" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_status_check" CHECK (status in ('open', 'dismissed', 'actioned'));--> statement-breakpoint
ALTER TABLE "vacancies" ADD CONSTRAINT "vacancies_status_check" CHECK (status in ('draft', 'published', 'closed', 'hidden'));