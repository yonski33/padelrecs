// PickleballRecs "pop" paddle page at its preview address (proxy.ts: "/paddles/<slug>?view=pop", owner handoff 2026-11-30,
// prototypes/02-paddle-page.html). Pickleball only; the live paddle pages are unchanged.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { threadRows } from "../../../data";
import { padelListData } from "../../../padel-list-data";
import { threadRankings } from "../../../rankings-data";
import { rowLinks } from "../../../row-links";
import { popCards } from "../../../pop-data";
import { popPaddle } from "../../../pop-paddle-data";
import { PopPaddleView } from "../../../live/pop-paddle";
import { paddleReviews } from "../../../paddle-reviews";
import { generateMetadata as threadMetadata } from "../../../rackets/[slug]/page";
import { creatorVoteGroups } from "../../../../../lib/thread/creator-votes";
import { traitSeed } from "../../../../../lib/thread/trait-seed";
import { W } from "../../../../../lib/thread/words";
import "../../../pop.css";
import "../../../pop-pd.css";
import "../../../pop-pd-fix.css";
import "../../../pop-pdf.css";

export const revalidate = 21600;
type P = { params: Promise<{ slug: string }> };
// The live paddle page's title, description and canonical: the preview never competes with it.
export const generateMetadata = (p: P): Promise<Metadata> => threadMetadata(p);

export default async function PopPaddlePage({ params }: P) {
  if (niche.id !== "pickleball") notFound();
  const { slug } = await params;
  const [{ all, ctx }, d, lists] = await Promise.all([threadRows(), padelListData(), threadRankings()]);
  const r = all.find(x => x.slug === slug); if (!r) notFound();
  const current = d.rows.filter(x => x.current !== false);
  const keepRows = current.filter(x => x.id !== r.id).sort((a, b) => b.pos - a.pos).slice(0, 10);
  // The cards this page shows: the paddle, its line-up, the similar paddles and Keep exploring (the similar ones are picked
  // inside popPaddle from the same-shape rows, so every current row gets a card; popCards is cheap per row).
  const prices = await rowLinks(current.some(x => x.id === r.id) ? current : [r, ...current], { amazonFallback: true });
  const cards = await popCards(current.some(x => x.id === r.id) ? current : [r, ...current], { prices, external: ctx.data.external });
  const byId = new Map(cards.map(c => [c.id, c])), me = byId.get(r.id); if (!me) notFound();
  const data = await popPaddle(r, me, { all: current, lists, cards: byId, external: ctx.data.external });
  const written = await paddleReviews(r.id);
  return <Shell><PopFonts/>
    <PopPaddleView com={{ reviews: written, seed: traitSeed(niche.id, r.id), groups: creatorVoteGroups(niche.id), title: W.traitsTitle, nicknames: niche.form.quickVote?.nicknames ?? []}} d={data} keep={keepRows.flatMap(x => { const c = byId.get(x.id); return c ? [c] : []; })}/>
  </Shell>;
}
