// The creators home preview (owner handoff "PickleballRecs Home Thread v6", 2026-11-22): a review aggregator home. What the
// staged creator reviews say per paddle (takes, the attribute most praised, words per attribute) and the latest YouTube
// summaries, from a static demo fixture (db/creators/<site>-home.json, built by the sweep's home-fixture.py). Pure, so the
// tests see what the page shows. No scores: a paddle is described by its reviews' words and takes only.
import { ATTRS, lowestOffer, reviewLists, stanceCounts, type AttrKey, type CreatorPage, type Offer, type Stance } from "./creators";

export type HomePaddle = { pos: number; mix: number; neg: number; reviews: number;
  /** The attribute most reviews call Excellent or Great, with that count; null under 2. */ praise: { key: AttrKey; words: string; n: number } | null;
  /** Per attribute, how many reviews call it Excellent or Great (the Top picks boards). */ high: Record<AttrKey, number>;
  /** The lowest in-stock price from the price sweep (USD), or null. */ price: { usd: number; shop: string; url: string; affiliate: boolean } | null;
  /** The in-stock Amazon offer (list rows link here first, owner 2026-12-03); `usd` null when its price can't be shown. */
  amazon?: { usd: number | null; url: string } | null };
export type HomeSummary = { slug: string; creator: string; stance: Stance; date: string; url: string; text: string };
export type CreatorHome = { generated: string; pricesChecked: string; total: number; paddles: Record<string, HomePaddle>; latest: HomeSummary[] };

const MORE: Partial<Record<AttrKey, string>> = { sweet: "Bigger sweet spot", comfort: "Easier on the arm", durability: "Holds up better" };
const LESS: Partial<Record<AttrKey, string>> = { sweet: "Smaller sweet spot", comfort: "Harder on the arm", durability: "Wears faster" };
/** Often compared to (paddle page v13, owner 2026-11-28): where the reviews rate another paddle higher, and lower, than
 *  this one: each attribute's share of reviews calling it Excellent or Great, the biggest gap each way of 20 points or more.
 *  Both need 3+ reviews. Words only, never a price. */
export function contrast(other: HomePaddle, self: HomePaddle): { plus: string | null; minus: string | null } {
  if (other.reviews < 3 || self.reviews < 3) return { plus: null, minus: null };
  const gaps = ATTRS.map(([k]) => [k, (other.high[k] ?? 0) / other.reviews - (self.high[k] ?? 0) / self.reviews] as const);
  const up = gaps.reduce((a, g) => g[1] > a[1] ? g : a, gaps[0]!), down = gaps.reduce((a, g) => g[1] < a[1] ? g : a, gaps[0]!);
  // Plain trait words (owner 2026-11-28: no "praise" here).
  const word = (k: AttrKey) => (ATTRS.find(a => a[0] === k)?.[1] ?? k).toLowerCase();
  // AudioRecs (2026-11-29): its traits read as quality ("Better soundstage"), and padel's arm wording never shows there.
  const AU = (process.env.NICHE || "padel") === "audio";
  const more = (k: AttrKey) => AU ? (k === "comfort" ? "More comfortable" : `Better ${word(k)}`) : MORE[k] ?? `More ${word(k)}`;
  const less = (k: AttrKey) => AU ? (k === "comfort" ? "Less comfortable" : `Weaker ${word(k)}`) : LESS[k] ?? `Less ${word(k)}`;
  return { plus: up[1] >= 0.2 ? more(up[0]) : null, minus: down[1] <= -0.2 ? less(down[0]) : null };
}

/** "Praised for spin in 14 reviews". */
export const praiseLine = (p: HomePaddle) => p.praise ? `Praised for ${p.praise.words} in ${p.praise.n} reviews` : null;

/** The six Top picks boards (the mock's six, mapped onto what the reviews rate: no level or kitchen data exists, so spin and
 *  durability take those two places). Each: the three paddles most reviews call Excellent or Great at it. */
export const BOARDS: { key: AttrKey; title: string; icon: "target" | "arm" | "ctrl" | "bolt" | "spin" | "shield" }[] = [
  { key: "sweet", title: "Biggest sweet spot", icon: "target" }, { key: "comfort", title: "Most arm friendly", icon: "arm" },
  { key: "control", title: "Most control", icon: "ctrl" }, { key: "power", title: "Most power", icon: "bolt" },
  { key: "spin", title: "Most spin", icon: "spin" }, { key: "durability", title: "Longest lasting", icon: "shield" },
];
export function boards(paddles: Record<string, HomePaddle>, size = 3) {
  return BOARDS.map(b => ({ ...b, rows: Object.entries(paddles).map(([slug, p]) => ({ slug, n: p.high[b.key] ?? 0, reviews: p.reviews }))
    .filter(x => x.n > 0).sort((a, c) => c.n - a.n || c.reviews - a.reviews || a.slug.localeCompare(c.slug)).slice(0, size) }))
    .filter(b => b.rows.length > 0);
}

/** "$110". */
export const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

/** The home's data from the creator pages themselves (the database path): the same counts as each page (one per reviewer,
 *  TikTok channels once), the most praised attribute, every attribute's Excellent-or-Great count, the lowest in-stock price,
 *  and the newest YouTube summaries. */
const PRAISE: Partial<Record<AttrKey, string>> = { power: "power", control: "control", spin: "spin", pop: "pop", sweet: "its sweet spot", comfort: "arm comfort", durability: "durability" };
/** One product's home summary from its creator page: counts one per reviewer, every attribute's Excellent-or-Great count, the
 *  most praised one (2+ reviews), the lowest in-stock price. The paddle page's praise line uses it too. */
/** A listing's size in ml ("100 ml", "8.1 Fl Oz", "3.38 oz"), or null. */
export const sizeMl = (t: string | null | undefined) => { const m = /(\d+(?:\.\d+)?)\s*(ml|fl\.?\s*oz|oz)\b/i.exec(t ?? ""); if (!m) return null;
  const n = Number(m[1]); return /ml/i.test(m[2]!) ? n : n * 29.57; };
/** Read under 24 hours ago. */
const fresh = (at: string | null | undefined, now: number) => { const t = at ? Date.parse(at) : NaN; return Number.isFinite(t) && now - t < 24 * 3600e3; };
/** The in-stock Amazon offer and whether its price may show: under a day old (Amazon's rule) and for the same size as the
 *  other shops' within 10% (owner 2026-12-03: an 8.1 oz Amazon listing at $13.50 next to $9 for 100 ml). */
export function amazonOffer(offers: Offer[], now = Date.now()): { offer: Offer; priced: boolean } | null {
  const live = offers.filter(x => x.inStock), amz = live.find(x => x.shop === "Amazon");
  if (!amz) return null;
  const ref = live.filter(x => x !== amz).map(x => sizeMl(x.edition ?? x.title)).find(v => v != null) ?? null, ml = sizeMl(amz.edition ?? amz.title);
  return { offer: amz, priced: fresh(amz.checkedAt, now) && (ref == null || ml == null || Math.abs(ml - ref) <= ref * 0.1) };
}
export function homePaddle(page: CreatorPage): HomePaddle {
  const { counted } = reviewLists(page);
  const high = Object.fromEntries(ATTRS.map(([k]) => [k, counted.filter(r => r.attrs[k] === "Excellent" || r.attrs[k] === "Great").length])) as Record<AttrKey, number>;
  const top = ATTRS.map(([k]) => k).reduce((a, k) => high[k] > high[a] ? k : a, ATTRS[0]![0]);
  const low = page.prices ? lowestOffer(page.prices.offers) : null, shop = low?.shops[0], amz = page.prices ? amazonOffer(page.prices.offers) : null;
  return { ...stanceCounts(counted), reviews: counted.length, high,
    praise: high[top] >= 2 ? { key: top, words: PRAISE[top] ?? (ATTRS.find(a => a[0] === top)?.[1] ?? top).toLowerCase(), n: high[top] } : null,
    price: low && shop ? { usd: low.price, shop: shop.shop, url: shop.url, affiliate: shop.affiliate } : null,
    amazon: amz ? { usd: amz.priced ? amz.offer.price : null, url: amz.offer.url } : null };
}
/** The home list's extras per row (owner 2026-11-22): the rows keep the site's own vote counts and order; a product with
 *  creator reviews adds its praise line and lowest price, never its creator stance counts. */
export type RowExtra = { pill: string | null; href: string; reviews: number;
  /** `usd`: the price as a number where it may show (the v4 home's "$99.99 · Amazon ↗" row). */
  price: { label: string; url: string; rel: string; amazon?: boolean; usd?: number | null } | null };
/** A list row's Amazon link words: its price when it may show, else the plain "check price on Amazon". */
export const amazonLabel = (n: number | null | undefined) => n != null ? `${usd(n)} · check price on Amazon ↗` : "check price on Amazon ↗";
export function rowExtras<R extends { id: string; slug: string; href: string }>(rows: R[], creator: Record<string, HomePaddle>,
  pills: Record<string, string>, hrefOf: (slug: string, href: string) => string): Record<string, RowExtra> {
  return Object.fromEntries(rows.map(r => { const p = creator[r.slug];
    return [r.id, { pill: (p ? praiseLine(p) : null) ?? pills[r.id] ?? null, href: hrefOf(r.slug, r.href), reviews: p?.reviews ?? 0,
      // Amazon first when it has the product (owner 2026-12-03), else the lowest other shop.
      price: p?.amazon ? { label: amazonLabel(p.amazon.usd), url: p.amazon.url, rel: "sponsored nofollow noopener", amazon: true, usd: p.amazon.usd ?? null }
        : p?.price ? { label: `from ${usd(p.price.usd)} · check price ↗`, url: p.price.url, rel: p.price.affiliate ? "sponsored nofollow noopener" : "nofollow noopener", usd: p.price.usd } : null }]; }));
}
export function homeFromPages(pages: Map<string, CreatorPage>, latestN = 12): CreatorHome {
  const paddles: Record<string, HomePaddle> = {}, yt: HomeSummary[] = [];
  let checked = "";
  for (const [slug, page] of pages) {
    if (page.prices && page.prices.checked > checked) checked = page.prices.checked;
    paddles[slug] = homePaddle(page);
    for (const r of page.reviews) if (r.kind === "youtube") yt.push({ slug, creator: r.creator, stance: r.stance, date: r.date, url: r.url, text: r.short });
  }
  yt.sort((a, b) => b.date.localeCompare(a.date));
  return { generated: "", pricesChecked: checked, total: Object.values(paddles).reduce((a, p) => a + p.reviews, 0), paddles, latest: yt.slice(0, latestN) };
}
