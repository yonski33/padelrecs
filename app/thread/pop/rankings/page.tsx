// PickleballRecs "pop" rankings hub at its preview address (proxy.ts: "/rankings?view=pop", owner handoff 2026-11-30,
// prototypes/05-rankings-hub.html). Pickleball only; the live hub is unchanged. The same lists and order as the live ranking pages.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { Shell } from "../../shell";
import { PopFonts } from "../../pop-fonts";
import { threadRows, traitCounts, traitGroup } from "../../data";
import { threadRankings } from "../../rankings-data";
import { rowLinks } from "../../row-links";
import { popCards } from "../../pop-data";
import { PopHub, type HubList } from "../../live/pop-hub";
import { listOrder, VOTE_ORDER } from "../../../../lib/thread/vote-order";
import { generateMetadata as hubMetadata } from "../../rankings/page";
import "../../pop.css";
import "../../pop-hb.css";
import "../../pop-hb-fix.css";

export const revalidate = 21600;
// The live hub's title, description and canonical: the preview never competes with it.
export const generateMetadata = (): Promise<Metadata> => hubMetadata();
/** The mock's cards (its HL list), in its order: key (for the "Not sure?" chips), slug, band colour. */
const CARDS: [string, string, string][] = [["overall", "best-pickleball-paddles", "#e9f7a3"], ["elbow", "best-pickleball-paddles-for-tennis-elbow", "#e0f2fe"],
  ["begin", "best-pickleball-paddles-for-beginners", "#fde68a"], ["power", "best-power-pickleball-paddles", "#fee2e2"], ["control", "best-control-pickleball-paddles", "#dcfce7"],
  ["spin", "best-spin-pickleball-paddles", "#d9f99d"], ["elong", "best-elongated-pickleball-paddles", "#fce7f3"], ["hybrid", "best-hybrid-pickleball-paddles", "#ede9fe"]];
const MORE_BANDS = ["#e9f7a3", "#e0f2fe", "#fde68a", "#fee2e2", "#dcfce7", "#d9f99d", "#fce7f3", "#ede9fe"];

export default async function PopHubPage() {
  if (niche.id !== "pickleball") notFound();
  const [all, { rows: byId, ctx }, t] = await Promise.all([threadRankings(), threadRows(), traitCounts().catch(() => null)]);
  const lists = all.filter(l => !l.kids);
  // The mock's eight first, in its order; any other live list after them.
  const ordered = [...CARDS.flatMap(([key, slug, band]) => { const l = lists.find(x => x.slug === slug); return l ? [{ l, key, band }] : []; }),
    ...lists.filter(l => !CARDS.some(c => c[1] === l.slug)).map((l, i) => ({ l, key: l.slug, band: MORE_BANDS[i % MORE_BANDS.length]! }))];
  const ids = [...new Set(ordered.flatMap(x => x.l.ids.slice(0, 5)))], rows = ids.map(id => byId.get(id)!).filter(Boolean);
  const prices = await rowLinks(rows, { amazonFallback: true });
  const cards = await popCards(rows, { prices, external: ctx.data.external });
  const hub: HubList[] = ordered.map(({ l, key, band }) => {
    // Each row's number, as the ranking page: the count of the answer the list is ordered by (none on lists ordered by loved,
    // where the row already says "266 loved").
    const vo = listOrder(niche.id, l.slug), byVotes = vo?.order === "votes" || vo?.order === "keep", trait = vo?.trait ?? VOTE_ORDER.trait;
    const n = byVotes && vo?.option && t ? Object.fromEntries(l.ids.slice(0, 5).map(id => [id, traitGroup(t, id, trait)[vo.option!] ?? 0])) : {};
    return { key, slug: l.slug, href: l.href, label: l.label, blurb: l.blurb, band, ids: l.ids.slice(0, 5), n }; });
  return <Shell active="rankings"><PopFonts/><PopHub lists={hub} cards={Object.fromEntries(cards.map(c => [c.id, c]))}/></Shell>;
}
