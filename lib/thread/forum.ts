// PickleballRecs community (owner mocks 2026-12-01): the forum's words and rules, pure so they can be tested.
// Titles for posts that came from the paddle pages are automatic (owner OK 2026-12-01): a post's own first sentence, cut at
// a natural break near 80 characters; a written review is "<Paddle> review: loved it" from its own stars. No rewriting.
export type ForumKind = "question" | "tip" | "review" | "bag" | "deal" | "discussion";
/** The mock's type labels and pill colours (prototypes: .ty spans). */
export const KIND: Record<ForumKind, { label: string; bg: string; fg: string; chip: string }> = {
  question: { label: "Question", bg: "#e0f2fe", fg: "#075985", chip: "Questions" }, review: { label: "Review", bg: "#dcfce7", fg: "#166534", chip: "Reviews" },
  tip: { label: "Tip", bg: "#fef3c7", fg: "#92400e", chip: "Tips" }, bag: { label: "Show your bag", bg: "#ede9fe", fg: "#5b21b6", chip: "Bags" },
  deal: { label: "Deal", bg: "#fee2e2", fg: "#991b1b", chip: "Deals" }, discussion: { label: "Discussion", bg: "#f4f4f5", fg: "#3f3f46", chip: "Discussion" } };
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
