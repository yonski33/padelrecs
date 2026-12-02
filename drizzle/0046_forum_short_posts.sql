-- Community refresh (owner handoff 2026-12-02): a post needs only a title of 6+ characters; the body is optional
-- (lib/thread/forum.ts FORUM_TITLE, FORUM_BODY). 0044's checks still asked for a 20+ character body and an 8+ character title,
-- so a title-only post was refused ("Could not post that"). The checks widen to the app's limits. Forum sites only
-- (pickleballrecs, skinrecs), applied by hand with a backup and a dry run, like 0042-0045. No rows change.
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_body";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_body" CHECK (char_length("body") <= 12000);--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_title";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_title" CHECK (char_length("title") between 6 and 120);
