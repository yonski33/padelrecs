// PickleballRecs community (owner mocks 2026-12-01): the forum's words and rules, pure so they can be tested.
// Titles for posts that came from the paddle pages are automatic (owner OK 2026-12-01): a post's own first sentence, cut at
// a natural break near 80 characters; written reviews too (owner 2026-12-01), "<Paddle> review: loved it" only as a fallback.
export type ForumKind = "question" | "tip" | "review" | "bag" | "deal" | "discussion";
/** Type labels and pill colours: the live-style community mocks (owner 2026-12-02, mocks-live/community: TY), the label in
 *  sentence case and `tag` as the mock prints it on a row. */
export const KIND: Record<ForumKind, { label: string; tag: string; bg: string; fg: string; chip: string }> = {
  question: { label: "Question", tag: "QUESTION", fg: "#1d4ed8", bg: "#dbeafe", chip: "Questions" },
  review: { label: "Player review", tag: "PLAYER REVIEW", fg: "#15803d", bg: "#dcfce7", chip: "Player reviews" },
  tip: { label: "Tip", tag: "TIP", fg: "#92400e", bg: "#fef3c7", chip: "Tips" },
  bag: { label: "Show your bag", tag: "SHOW YOUR BAG", fg: "#6d28d9", bg: "#ede9fe", chip: "Bags" },
  deal: { label: "Deal", tag: "DEAL", fg: "#b91c1c", bg: "#fee2e2", chip: "Deals" },
  discussion: { label: "Discussion", tag: "DISCUSSION", fg: "#3f3f46", bg: "#f4f4f5", chip: "Discussion" } };
/** The order the hub's type chips and the compose box's type buttons follow (the mock's TY). */
export const KIND_ORDER: ForumKind[] = ["question", "review", "tip", "bag", "deal", "discussion"];
export const STANCE_WORD = { pos: "loved it", mix: "mixed", neg: "not for me" } as const;

const MAX = 90, SOFT = 70;
/** A post's title from its own words: the first sentence (a leading "@Name " dropped), capitalised, cut at a comma or a
 *  word break before MAX characters, with "…" only when words were cut. */
export function forumTitle(body: string): string {
  const t = body.trim().replace(/^@\S+\s+/, "").replace(/\s+/g, " ");
  // A sentence ends at . ! ? before a space, but not after "vs." / "e.g." / "i.e." / "approx." and the like.
  let s = (t.split(/(?<!\b(?:vs|e\.g|i\.e|approx|etc|no|mr|dr|st)\.)(?<=[.!?])\s/i)[0] ?? t).trim();
  if (s.length > MAX) { const cut = s.slice(0, MAX), comma = cut.lastIndexOf(", "), space = cut.lastIndexOf(" ");
    s = `${comma >= SOFT - 20 ? cut.slice(0, comma) : cut.slice(0, space > 0 ? space : MAX).replace(/[,;:\s]+$/, "")}…`; }
  s = s.replace(/[.]$/, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export const reviewTitle = (paddle: string, stance: keyof typeof STANCE_WORD) => `${paddle} review: ${STANCE_WORD[stance]}`;
/** "has-anyone-gone-from-the-double-black-diamond-to-the-ruby-1a2b3c4d": the title's words plus the post id's first 8. */
export function forumSlug(title: string, id: string): string {
  const w = title.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+[^-]*$/, m => (m.length < 4 ? "" : m));
  return `${w.replace(/-+$/, "")}-${id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toLowerCase()}`;
}
/** "4m ago", "2h ago", "3d ago", "Nov 4". */
export function ago(at: string, now = Date.now()): string {
  const t = Date.parse(at); if (Number.isNaN(t)) return "";
  const m = Math.max(1, Math.round((now - t) / 60000));
  if (m < 60) return `${m}m ago`; const h = Math.round(m / 60); if (h < 24) return `${h}h ago`; const d = Math.round(h / 24); if (d < 7) return `${d}d ago`;
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** A new forum post's limits (shorter than a member story's: a question is a line or two). */
export const FORUM_TITLE = { min: 8, max: 120 } as const;
export const FORUM_BODY = { min: 20, max: 6000 } as const;
export const FORUM_PADDLES_MAX = 3;
/** The types a member picks when posting (the mock's chips). */
export const POST_KINDS: ForumKind[] = ["question", "tip", "review", "bag", "deal", "discussion"];
/** What's wrong with a new post, in the words shown under the form; null when it can be saved. */
export function forumPostProblem(p: { title: string; body: string; rackets?: string[] }, shopLink: (t: string) => boolean): string | null {
  const title = p.title.trim(), body = p.body.trim();
  if (title.length < FORUM_TITLE.min) return `Give it a title of ${FORUM_TITLE.min} characters or more.`;
  if (title.length > FORUM_TITLE.max) return `Keep the title under ${FORUM_TITLE.max} characters.`;
  if (body.length < FORUM_BODY.min) return `Add a little more detail (${FORUM_BODY.min} characters at least).`;
  if (body.length > FORUM_BODY.max) return `Keep it under ${FORUM_BODY.max.toLocaleString("en-US")} characters.`;
  if (shopLink(title) || shopLink(body)) return "Shop and affiliate links aren't allowed in posts.";
  if ((p.rackets?.length ?? 0) > FORUM_PADDLES_MAX) return `Tag ${FORUM_PADDLES_MAX} paddles at most.`;
  return null;
}

/** A member's profile address (owner 2026-12-02): one profile per display name, case and spacing ignored ("Sarah K" and
 *  "sarah k" are one page). Members' names are reserved, so a guest can't post under one. */
export const memberSlug = (name: string) => name.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "player";
export const memberHref = (name: string) => `/forum/members/${memberSlug(name)}`;

