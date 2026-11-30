// PickleballRecs "pop" ranking page at its preview address (proxy.ts: "/rankings/<slug>?view=pop", owner handoff 2026-11-30).
// Pickleball only; the live ranking pages are unchanged. Rows, order and tags are the live page's (threadRankings, the same
// list-matched vote pills: lib/thread/vote-order.ts listPill, else vote-pill.ts).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { threadRows, traitCounts, traitGroup } from "../../../data";
import { padelListData } from "../../../padel-list-data";
import { threadRankings } from "../../../rankings-data";
import { rowLinks } from "../../../row-links";
import { popCards } from "../../../pop-data";
import { PopRanking, type PopRow, type PopList } from "../../../live/pop-ranking";
import { listOrder, VOTE_ORDER } from "../../../../../lib/thread/vote-order";
import { W } from "../../../../../lib/thread/words";
import { generateMetadata as threadMetadata } from "../../../rankings/[slug]/page";
import "../../../pop.css";
import "../../../pop-rk.css";
import "../../../pop-rk-fix.css";

export const revalidate = 21600;
type P = { params: Promise<{ slug: string }> };
// The live ranking's title, description and canonical: the preview never competes with it.
export const generateMetadata = (p: P): Promise<Metadata> => threadMetadata(p);
export async function generateStaticParams() { return niche.id === "pickleball" ? (await threadRankings()).filter(l => !l.kids).map(l => ({ slug: l.slug })) : []; }

const names = (xs: { name: string }[]) => xs.length > 1 ? `${xs.slice(0, -1).map(x => x.name).join(", ")} and ${xs[xs.length - 1]!.name}` : xs[0]?.name ?? "";

export default async function PopRankingPage({ params }: P) {
  if (niche.id !== "pickleball") notFound();
  const { slug } = await params;
  const [lists, { rows: byId, all, ctx }, d, t] = await Promise.all([threadRankings(), threadRows(), padelListData(), traitCounts()]);
  const l = lists.find(x => x.slug === slug && !x.kids); if (!l) notFound();
  const list = l.ids.map(id => byId.get(id)!).filter(Boolean);
  const vo = listOrder(niche.id, l.slug);
  // The mock's "<b>112</b> picked it for power": the count of the answer this list is ordered by (lib/thread/vote-order.ts).
  const byVotes = vo?.order === "votes" || vo?.order === "keep", trait = vo?.trait ?? VOTE_ORDER.trait, word = vo?.word ?? vo?.option ?? null;
  const picked = byVotes && word ? `picked it for ${word}` : null;
  const count = (id: string) => byVotes && vo?.option ? traitGroup(t, id, trait)[vo.option] ?? 0 : null;
  // "Keep exploring": the most loved current paddles that are not on this list.
  const inList = new Set(l.ids), keepRows = [...d.rows.filter(r => r.current !== false && !inList.has(r.id))].sort((a, b) => b.pos - a.pos).slice(0, 10);
  const prices = await rowLinks([...list, ...keepRows], { amazonFallback: true });
  const cards = await popCards([...list, ...keepRows], { prices, external: ctx.data.external }), cardOf = new Map(cards.map(c => [c.id, c]));
  const rows: PopRow[] = list.flatMap(r => { const c = cardOf.get(r.id); return c ? [{ c, n: count(r.id) }] : []; });
  const others: PopList[] = lists.filter(x => !x.kids).map(x => ({ slug: x.slug, label: x.label, href: x.href,
    top: x.ids.slice(0, 3).flatMap(id => { const r = byId.get(id); const n = r ? r.pos + r.mix + r.neg : 0; return r ? [{ name: r.name, pic: r.pic, href: r.href, pct: n ? Math.round(r.pos / n * 100) : null }] : []; }) }));
  const beginner = list.filter(r => r.levels.includes("beginner")).slice(0, 3), arm = list.filter(r => r.arm).slice(0, 3);
  const faqs = [
    ...(beginner.length ? [{ q: "Which paddle here is best for a beginner?", a: `${names(beginner)} ${beginner.length > 1 ? "are" : "is"} the ones ${W.people} rate as fine for beginners on this list.` }] : []),
    ...(arm.length ? [{ q: "What if I have tennis elbow?", a: `Players with sore arms speak best of ${names(arm)}.` }] : []),
    { q: "How often does this ranking change?", a: "The counts update as new votes and reviews come in, so paddles can move up or down." },
  ];
  const votes = list.reduce((s, r) => s + r.pos + r.mix + r.neg, 0);
  void all;
  return <Shell><PopFonts/>
    <PopRanking cur={{ slug: l.slug, label: l.label, blurb: l.blurb, n: l.ids.length, votes, picked, first: picked ? "Most picked" : null,
      by: picked ? `Ranked by how many players ${picked}` : vo?.order === "loved" ? "Ranked by how many players loved it" : "Ranked by player votes" }} lists={others} rows={rows} list={list}
      keep={keepRows.flatMap(r => { const c = cardOf.get(r.id); return c ? [c] : []; })} faqs={faqs}
      about="Ranked by player votes. Counts update as new votes and reviews come in."/>
  </Shell>;
}
