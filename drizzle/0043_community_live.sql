-- PickleballRecs community in the live design (owner 2026-12-02): a paddle-page comment is a community post, so its type can
-- also be a review, a bag, a deal or a discussion, and a poster can say they play the paddle ("Plays it" badge). Additive
-- only: the type check widens, and one boolean column with a false default (existing rows stay as they are).
ALTER TABLE "padelrecs"."comments" DROP CONSTRAINT IF EXISTS "comment_post_type";--> statement-breakpoint
ALTER TABLE "padelrecs"."comments" ADD CONSTRAINT "comment_post_type" CHECK ("post_type" IS NULL OR "post_type" IN ('question', 'tip', 'none', 'review', 'bag', 'deal', 'discussion'));--> statement-breakpoint
ALTER TABLE "padelrecs"."comments" ADD COLUMN IF NOT EXISTS "plays_it" boolean NOT NULL DEFAULT false;
