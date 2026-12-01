-- PickleballRecs community (owner 2026-12-01): a member story can be a forum post with a type, and a thread can have a solved
-- reply. Additive only: nullable columns, existing rows stay null (stories stay stories, comments stay comments).
ALTER TABLE "padelrecs"."stories" ADD COLUMN IF NOT EXISTS "post_type" text;--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" DROP CONSTRAINT IF EXISTS "story_post_type";--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD CONSTRAINT "story_post_type" CHECK ("post_type" IS NULL OR "post_type" IN ('question', 'tip', 'review', 'bag', 'deal', 'discussion'));--> statement-breakpoint
ALTER TABLE "padelrecs"."stories" ADD COLUMN IF NOT EXISTS "solution_id" text;--> statement-breakpoint
ALTER TABLE "padelrecs"."comments" ADD COLUMN IF NOT EXISTS "solution_id" text;
