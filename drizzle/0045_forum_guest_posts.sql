-- Owner 2026-12-02: guests may start community posts on PickleballRecs (no sign-in, like comments), to build a base. A guest post
-- has no account and keeps the name it was posted under. For the forum site (pickleballrecs) only, applied by hand with a backup
-- and a dry run, like 0042-0044. No rows change.
ALTER TABLE "padelrecs"."stories" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD COLUMN IF NOT EXISTS "guest_name" text;--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_author";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_author" CHECK ("account_id" is not null or char_length(coalesce("guest_name", '')) between 2 and 40);
