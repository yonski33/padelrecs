// A paddle's written player reviews for its Discussion section (owner 2026-12-02: "bring them back there, with review flair").
// Approved reviews with words (40+ characters), newest first; the take comes from the stars, as on the rest of the site.
import { and, desc, eq, sql } from "drizzle-orm";
import { reviews } from "../../db/schema";
import { database } from "../../db/data";
import type { ReviewItem } from "./live/comments";
import { niche } from "../../lib/niche";

/** The name on a review. SkinRecs never says "player" or "user": its old placeholder names show as "Someone". */
const who = (a: string | null) => niche.id === "skin" ? (!a || /^(an? )?(player|user|anonymous)$/i.test(a.trim()) ? "Someone" : a) : a ?? "A player";

export async function paddleReviews(racketId: string): Promise<ReviewItem[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const db = await database();
    const rows = await db.select({ id: reviews.id, rating: reviews.rating, text: reviews.reviewText, alias: reviews.alias, level: reviews.playerLevel, at: reviews.createdAt })
      .from(reviews).where(and(eq(reviews.racketId, racketId), eq(reviews.status, "approved"), sql`length(coalesce(${reviews.reviewText}, '')) >= 40`))
      .orderBy(desc(reviews.createdAt)).limit(200);
    return rows.map(r => ({ id: r.id, alias: who(r.alias), body: (r.text ?? "").trim(), at: r.at, take: r.rating >= 4 ? "pos" : r.rating === 3 ? "mix" : "neg",
      level: r.level && /^[0-9.]+$/.test(r.level) ? r.level : null }));
  } catch (error) { console.error("[paddle-reviews] read failed", error); return []; }
}
