// PickleballRecs "pop" home at its preview address (proxy.ts: "/?view=pop", owner handoff 2026-11-30). Pickleball only; the
// live home is unchanged until the owner switches it on.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { homeMetadata } from "../../home-metadata";
import { liveOr } from "../seo";
import { DEFAULT_CHOICE } from "../../../lib/quick-match";
import { niche } from "../../../lib/niche";
import { Shell } from "../shell";
import { threadRows } from "../data";
import { padelListData } from "../padel-list-data";
import { threadRankings } from "../rankings-data";
import { rowLinks } from "../row-links";
import { creatorHome } from "../../../lib/thread/creator-data";
import { popCards, type PopTab } from "../pop-data";
import { PopHome, type CalmData } from "../live/pop-home";
import { forumThreads } from "../forum-data";
import { ago } from "../../../lib/thread/forum";
import { withoutYear } from "../../../lib/brand-name";
import "../pop.css";
import "../pop-hc.css";
import "../pop-hc-fix.css";

export const revalidate = 21600;
// The live home's title, description and canonical ("/"): the preview never competes with it.
export const generateMetadata = (): Promise<Metadata> => liveOr(() => homeMetadata(DEFAULT_CHOICE, false));

export default async function PopHomePage() {
  if (niche.id !== "pickleball") notFound();
  const [{ ctx }, d, lists, home] = await Promise.all([threadRows(), padelListData(), threadRankings(), creatorHome(niche.id)]);
  const rows = d.rows.filter(r => r.current !== false);
  const prices = await rowLinks(rows, { amazonFallback: true });
  const cards = await popCards(rows, { prices, external: ctx.data.external });
  const byId = new Map(rows.map(r => [r.id, r]));
  const tabs: PopTab[] = lists.filter(x => !x.kids && x.ids.length >= 3).slice(0, 8).map(x => ({ slug: x.slug, href: x.href, label: x.label, ids: x.ids.slice(0, 5),
    n: x.ids.length, votes: x.ids.reduce((s, id) => { const r = byId.get(id); return s + (r ? r.pos + r.mix + r.neg : 0); }, 0) }));
  const votes = rows.reduce((s, r) => s + r.pos + r.mix + r.neg, 0);
  const counts = [home ? `${home.total.toLocaleString("en-US")} reviews summed up` : null, `${votes.toLocaleString("en-US")} player votes`].filter((x): x is string => !!x);
  // The calm home (owner mock home-calm.html, 2026-12-01): the community's real numbers, this week's busiest threads (else the
  // busiest ones overall), and the paddles with the most community talk.
  const { threads } = await forumThreads(), now = Date.now(), weekAgo = new Date(now - 7 * 864e5).toISOString();
  const heat = (t: (typeof threads)[number]) => t.replies.filter(r => r.at >= weekAgo).length * 3 + (t.at >= weekAgo ? 2 : 0) + t.replies.length;
  const name = (id: string | undefined) => { const r = id ? byId.get(id) : undefined; return r ? withoutYear(r.name) : null; };
  const talk = new Map<string, number>(); for (const t of threads) for (const id of t.rackets) talk.set(id, (talk.get(id) ?? 0) + 1 + t.replies.length + 3 * t.replies.filter(r => r.at >= weekAgo).length);
  const calm: CalmData = { threads: threads.length, week: threads.filter(t => t.at >= weekAgo).length + threads.reduce((s, t) => s + t.replies.filter(r => r.at >= weekAgo).length, 0), votes,
    trending: threads.filter(t => !t.pinned).sort((a, b) => heat(b) - heat(a) || b.lastAt.localeCompare(a.lastAt)).slice(0, 10)
      .map(t => ({ slug: t.slug, kind: t.kind, title: t.title, who: t.who, topic: name(t.rackets[0]), ago: ago(t.lastAt, now), replies: t.replies.length })),
    discussed: [...talk].sort((a, b) => b[1] - a[1]).map(([id]) => id) };
  return <Shell>
    <PopHome rows={rows} cards={cards} tabs={tabs} curated={d.curated} added={d.added} counts={counts} calm={calm}/>
  </Shell>;
}
