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
import { generateMetadata as threadMetadata } from "../../../rackets/[slug]/page";
import { creatorVoteGroups } from "../../../../../lib/thread/creator-votes";
import { traitSeed } from "../../../../../lib/thread/trait-seed";
import { W } from "../../../../../lib/thread/words";
import { forumThreads } from "../../../forum-data";
import { ago, STANCE_WORD } from "../../../../../lib/thread/forum";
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
  // "From the community": this paddle's forum threads (its own posts, its reviews, member posts that tag it), newest first.
  const { threads, notes } = await forumThreads(), now = Date.now(), card = data.c;
  const forum = { short: card.name, voters: card.pos + card.mix + card.neg,
    rows: threads.filter(t => t.rackets.includes(r.id)).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
      .map(t => ({ slug: t.slug, kind: t.kind, title: t.title, who: t.who, ago: ago(t.lastAt, now), replies: t.replies.length, stance: t.stance ? STANCE_WORD[t.stance] : null, pinned: !!t.pinned, pic: t.pinned ? r.pic : null })),
    // One-off remarks (no replies) stay here as player notes, not forum threads (owner 2026-12-02).
    notes: notes.filter(t => t.rackets.includes(r.id)).map(t => ({ id: t.id, who: t.who, ago: ago(t.at, now), body: t.body })) };
  return <Shell><PopFonts/>
    <PopPaddleView com={{ seed: traitSeed(niche.id, r.id), groups: creatorVoteGroups(niche.id), title: W.traitsTitle, nicknames: niche.form.quickVote?.nicknames ?? [], forum }} d={data} keep={keepRows.flatMap(x => { const c = byId.get(x.id); return c ? [c] : []; })}/>
  </Shell>;
}
