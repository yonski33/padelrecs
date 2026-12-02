-- PickleballRecs community posts (owner 2026-12-02: "could not post that"): forum posts are member stories with a type
-- (drizzle/0042), but the story checks were made for long member stories (0031: body 400-12,000, title 8-100), so a normal
-- question was refused. The checks widen to the forum's own limits (lib/thread/forum.ts FORUM_TITLE 8-120, FORUM_BODY from 20).
-- Applied to the forum sites only (pickleballrecs); member stories elsewhere keep their own app-side limits.
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_body";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_body" CHECK (char_length("body") between 20 and 12000);--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_title";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_title" CHECK (char_length("title") between 8 and 120);
