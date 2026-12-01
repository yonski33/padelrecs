// PadelRecs racket page, one community feed (owner OK 2026-11-21): the site's player reviews and the discussion's top-level
// posts in one list, "Players on the <model> (N)". Display only: nothing merges in the database, reviews still feed the poll
// and the loved / mixed counts, posts never do. Pure, so the tests see exactly what the page shows.

export type Flair = "review" | "question" | "tip";
export const FLAIR_WORD: Record<Flair, string> = { review: "Review", question: "Question", tip: "Tip" };

/** Words a question usually starts with ("Is it ok…", "Anyone tried…", "Thoughts on…"). */
const ASKS = /^(how|what|which|why|when|where|who|whose|is|are|am|was|were|do|does|did|can|could|should|would|will|has|have|had|any|anyone|anybody|thoughts|opinions|help)\b/i;

/** A discussion post's flair from its words, for posts with no saved type (drizzle/0035 post_type; every row from before
 *  it): QUESTION when it ends with "?" or starts with a question word, else none (owner 2026-11-21: a plain post is the
 *  default). A saved type wins over this. A leading "@Name " (a reply to a reply) is ignored. The one place the rule lives. */
export function postFlair(body: string): "question" | null {
  const t = body.trim().replace(/^@\S+\s+/, "");
  return /\?["”')\s]*$/.test(t) || ASKS.test(t) ? "question" : null;
}

/** A post's flair on the sites with saved types: a saved Question or Tip wins, an admin's "none" (drizzle/0038) means no
 *  flair whatever the words say, else the words rule above. */
export function flairFor(type: "question" | "tip" | "none" | "review" | "bag" | "deal" | "discussion" | null | undefined, body: string): "question" | "tip" | null {
  // The community's wider types (drizzle/0043) carry no Question/Tip flair on the older feeds.
  return type === "question" || type === "tip" ? type : type ? null : postFlair(body);
}

/** The rule before 2026-11-21 (QUESTION or TIP from the words), kept for the other sites on this feed (AudioRecs). */
export function guessedFlair(body: string): Exclude<Flair, "review"> {
  return postFlair(body) ?? "tip";
}

/** A thread's last activity: its own time, or its newest reply's, so a reply bumps the thread in "Newest activity". */
export const activity = (at: string, replies: { at: string }[]) => replies.reduce((m, r) => r.at > m ? r.at : m, at);

/** Replies shown under a post before "View N more replies". */
export const REPLIES_SHOWN = 2;

/** The header line under "Players on the …": the mix of the feed, then the outside summaries ("2 reviews · 4 questions ·
 *  1 tip · 13 from around the web"); only the parts there are. */
export function feedLine(n: { review: number; question: number; tip: number }, web: number) {
  const part = (k: number, one: string, many: string) => k > 0 ? `${k.toLocaleString("en-US")} ${k === 1 ? one : many}` : "";
  return [part(n.review, "review", "reviews"), part(n.question, "question", "questions"), part(n.tip, "tip", "tips"),
    web > 0 ? `${web.toLocaleString("en-US")} from around the web` : ""].filter(Boolean).join(" · ") || "No posts yet";
}
