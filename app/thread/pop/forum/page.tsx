// PickleballRecs community hub at its preview address (proxy.ts: "/forum?view=pop", owner mocks 2026-12-01, phase 1).
// Threads come from the paddle pages' posts and written reviews (forum-data.ts); nothing new is stored.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { Shell } from "../../shell";
import { PopFonts } from "../../pop-fonts";
import { forumThreads } from "../../forum-data";
import { ago } from "../../../../lib/thread/forum";
import { ForumHub, type HubRow, type HubPaddle } from "../../live/forum-hub";
import "../../pop-fh.css";
import "../../pop-fh-fix.css";

export const revalidate = 600;
export const metadata: Metadata = { title: `The community | ${niche.site.name}`, description: `Questions, tips and reviews from ${niche.words.one} players on ${niche.site.name}.`,
  alternates: { canonical: "/forum" }, robots: { index: false } };
const BANDS = ["#c7f2ec", "#ffd6e7", "#fef3c7", "#ecfccb", "#c8f7dc", "#ffe4e6"];

export default async function ForumHubPage() {
  if (niche.id !== "pickleball") notFound();
  const { threads, rackets } = await forumThreads(), now = Date.now(), weekAgo = new Date(now - 7 * 864e5).toISOString();
  const rows: HubRow[] = threads.map(t => ({ slug: t.slug, kind: t.kind, title: t.title, who: t.who, ago: ago(t.pinned ? t.lastAt : t.at, now), pinned: !!t.pinned, pic: t.pinned ? rackets.get(t.rackets[0] ?? "")?.pic ?? null : null,
    rackets: t.rackets.flatMap(id => { const p = rackets.get(id); return p ? [{ name: p.name, href: p.href }] : []; }), replies: t.replies.length, lastWho: t.lastWho,
    lastAgo: ago(t.lastAt, now), lastAt: t.lastAt, week: (t.at >= weekAgo ? 1 : 0) + t.replies.filter(r => r.at >= weekAgo).length }));
  // "Paddles people talk about": the paddles with the most threads and replies.
  const talk = new Map<string, number>(); for (const t of threads) for (const id of t.rackets) talk.set(id, (talk.get(id) ?? 0) + 1 + t.replies.length);
  const paddles: HubPaddle[] = [...talk].sort((a, b) => b[1] - a[1]).slice(0, 6).flatMap(([id], i) => { const p = rackets.get(id); return p ? [{ name: p.name, href: p.href, pic: p.pic, band: BANDS[i]! }] : []; });
  return <Shell><PopFonts/><ForumHub rows={rows} paddles={paddles}/></Shell>;
}
