// PickleballRecs community thread at its preview address (proxy.ts: "/forum/<slug>?view=pop", owner mocks 2026-12-01, phase 1).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { forumThread } from "../../../forum-data";
import { ago, STANCE_WORD } from "../../../../../lib/thread/forum";
import { ForumThreadView, type TView } from "../../../live/forum-thread";
import "../../../pop-ft.css";
import "../../../pop-ft-fix.css";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const BANDS = ["#c7f2ec", "#fef3c7", "#fef9c3"];
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const x = await forumThread((await params).slug);
  return x ? { title: `${x.t.title} | ${niche.site.name}`, description: x.t.body.slice(0, 155), alternates: { canonical: `/forum/${x.t.slug}` }, robots: { index: false } } : { title: "Not found", robots: { index: false } };
}

export default async function ForumThreadPage({ params }: P) {
  if (niche.id !== "pickleball") notFound();
  const x = await forumThread((await params).slug); if (!x) notFound();
  const { t, rackets, threads } = x, now = Date.now();
  // Similar posts: other threads on the same paddle, most replies first; else the same type.
  const same = threads.filter(o => o.id !== t.id && o.rackets.some(r => t.rackets.includes(r)));
  const similar = (same.length ? same : threads.filter(o => o.id !== t.id && o.kind === t.kind)).sort((a, b) => b.replies.length - a.replies.length).slice(0, 4)
    .map(o => ({ slug: o.slug, title: o.title, replies: o.replies.length }));
  // An imported post's title is its own first sentence: the body then starts after it, so the words don't show twice.
  const t0 = t.body.trim().replace(/^@\S+\s+/, ""), lead = t.title.replace(/…$/, ""), rest = !t.title.endsWith("…") && t0.toLowerCase().startsWith(lead.toLowerCase()) ? t0.slice(lead.length).replace(/^[.!?]?\s*/, "") : "";
  const d: TView = { page: t.source === "review" ? `review:${t.id}` : t.source === "story" ? `story:${t.slug}` : `racket:${t.rackets[0]}`, parentId: t.source === "comment" ? t.id : null, kind: t.kind, title: t.title, body: t.source === "comment" && rest ? rest : t.body,
    who: t.who, level: t.level, ago: ago(t.at, now), stance: t.stance ? STANCE_WORD[t.stance] : null,
    rackets: t.rackets.flatMap((id, i) => { const p = rackets.get(id); return p ? [{ name: p.name, href: p.href, pic: p.pic, band: BANDS[i % BANDS.length]!, line: p.pct != null ? `${p.pct}% of players love it` : "Player votes coming in" }] : []; }),
    replies: t.replies.map(r => ({ id: r.id, who: r.who, level: r.level, ago: ago(r.at, now), body: r.body })), similar };
  return <Shell><PopFonts/><ForumThreadView d={d}/></Shell>;
}
