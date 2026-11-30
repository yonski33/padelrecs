// PickleballRecs "pop" All paddles at its preview address (proxy.ts: "/paddles?view=pop", owner handoff 2026-11-30,
// prototypes/03-all-paddles.html). Pickleball only; the live catalogue is unchanged. The same rows and order as it.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { Shell } from "../../shell";
import { threadRows, traitCounts, traitGroup } from "../../data";
import { padelListData } from "../../padel-list-data";
import { rowLinks } from "../../row-links";
import { popCards } from "../../pop-data";
import { PopAll, type ApItem } from "../../live/pop-all";
import { TRAIT_GROUPS } from "../../../../lib/thread/traits";
import { votePill, PICKLEBALL_PILL_WORDS, PICKLEBALL_PILL_LABELS } from "../../../../lib/thread/vote-pill";
import { generateMetadata as threadCatalogMetadata } from "../../rackets/page";
import "../../pop.css";
import "../../pop-ap.css";
import "../../pop-ap-fix.css";

export const revalidate = 21600;
// The live catalogue's title, description and canonical: the preview never competes with it.
export const generateMetadata = (): Promise<Metadata> => threadCatalogMetadata();
const POP_FONTS = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@800&family=Bricolage+Grotesque:wght@800&family=Inter:wght@400;500;600;700;800&display=swap";
const STYLE: Record<string, string> = { control: "Control", all_round: "Balance", power: "Power" };

export default async function PopAllPage() {
  if (niche.id !== "pickleball") notFound();
  const [{ ctx }, d, tc] = await Promise.all([threadRows(), padelListData(), traitCounts().catch(() => null)]);
  const rows = d.rows;
  const prices = await rowLinks(rows, { amazonFallback: true });
  const cards = await popCards(rows, { prices, external: ctx.data.external }), byId = new Map(cards.map(c => [c.id, c]));
  // "New this season": next season's models (the site is weeks old, so "recently added" would be every paddle).
  const pick = new Map(d.curated.map((id, i) => [id, i]));
  const items: ApItem[] = rows.flatMap(r => { const c = byId.get(r.id); if (!c) return [];
    const groups = tc ? Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(tc, r.id, g.key)])) : {};
    // "What matters most": the players' plays-like answer, plus Spin and Arm comfort where most voters say so.
    const pl = Object.entries(groups.plays_like ?? {}).sort((a, b) => b[1] - a[1])[0], wants: string[] = [];
    if (pl && pl[1] >= 5 && STYLE[pl[0]]) wants.push(STYLE[pl[0]]!);
    const sp = groups.spin ?? {}, spN = Object.values(sp).reduce((s, x) => s + x, 0); if (spN >= 20 && (sp.lots ?? 0) / spN >= 0.5) wants.push("Spin");
    const arm = groups.arm ?? {}, armN = Object.values(arm).reduce((s, x) => s + x, 0); if (r.arm || (armN >= 20 && (arm.very ?? 0) / armN >= 0.5)) wants.push("Arm comfort");
    const badge = tc ? votePill(groups, "players", PICKLEBALL_PILL_WORDS, PICKLEBALL_PILL_LABELS)?.split(" · ")[0] ?? null : null;
    const priceN = c.price?.amount ? Number(c.price.amount.replace(/[^0-9.]/g, "")) : null;
    const added = d.added[r.id] ? Date.parse(d.added[r.id]!) : 0;
    return [{ c, levels: r.levels.map(l => l[0]!.toUpperCase() + l.slice(1)), wants, badge, isNew: r.year > new Date().getFullYear(), current: r.current !== false,
      priceN: priceN && !Number.isNaN(priceN) ? priceN : null, pick: pick.get(r.id) ?? 1e6, added }]; });
  const current = items.filter(x => x.current), votes = current.reduce((s, x) => s + x.c.pos + x.c.mix + x.c.neg, 0);
  return <Shell>{/* The mock's own fonts (its <link>): the site does not load Inter 500/800. */}
    <link rel="stylesheet" href={POP_FONTS} precedence="default"/><PopAll items={items} total={current.length} votes={votes}/></Shell>;
}
