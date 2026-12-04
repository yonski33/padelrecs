// PickleballRecs community hub (/discussions, proxy.ts: lib/thread/look.ts threadPath) in the live design (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02). The posts are the paddle pages' own posts, written reviews and community posts
// (forum-data.ts); the sidebar's lists come from the same rows. Real numbers only.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../lib/niche";
import { forumSite } from "../../../lib/thread/sites";
import { Shell } from "../shell";
import { Fonts } from "../live/community-ui";
import { CW } from "../../../lib/thread/community-words";
import { forumThreads } from "../forum-data";
import { threadRows } from "../data";
import { threadRankings } from "../rankings-data";
import { ago } from "../../../lib/thread/forum";
import { withoutYear } from "../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../seo";
import { forumListLd } from "../../../lib/thread/forum-ld";
import { hubPosts } from "../hub-posts";
import { CommunityHub, type HubPost, type HubSide } from "../live/community-hub";
import "../community-v2.css";

export const revalidate = 600;
export const metadata: Metadata = { title: "Discussions", alternates: { canonical: "/discussions" },
  description: niche.id === "skin" ? "Questions, tips, routines and reviews from people who use the products, each tagged with the product it is about." : `Questions, tips and player reviews from ${niche.words.one} players, each tagged with the ${niche.words.one} it is about.` };

export default async function CommunityPage() {
  if (!forumSite(niche.id)) notFound();
  const [{ threads: every, rackets }, { all }, lists] = await Promise.all([forumThreads(), threadRows(), threadRankings()]);
  // Community posts only (owner 2026-12-02: start from zero; older paddle-page comments and reviews stay on their paddle pages).
  const threads = every.filter(t => t.community);
  const now = Date.now();
  const short = (id: string) => { const r = rackets.get(id); return r ? withoutYear(r.name) : null; };
  const posts: HubPost[] = hubPosts(threads, rackets, now);
  // Most talked-about: the paddles with the newest activity (a post or a reply), what it was and when.
  const events = threads.flatMap(t => t.rackets[0] ? [{ id: t.rackets[0], at: t.at, what: t.flair ? `New ${CW.flair[t.flair].toLowerCase()}` : "New post" },
    ...t.replies.map(r => ({ id: t.rackets[0]!, at: r.at, what: "New reply" }))] : []).sort((a, b) => b.at.localeCompare(a.at));
  const seen = new Set<string>(), talked: HubSide["talked"] = [];
  for (const e of events) { if (seen.has(e.id) || talked.length >= 4) continue; const r = rackets.get(e.id); if (!r) continue; seen.add(e.id);
    talked.push({ name: short(e.id)!, href: r.href, pic: r.pic, note: `${e.what} ${ago(e.at, now)}` }); }
  const rankings = lists.filter(l => !l.kids).slice(0, 6).map(l => ({ label: l.label, href: l.href }));
  const paddles = all.filter(r => r.current !== false).map(r => ({ id: r.id, name: withoutYear(r.name), pic: r.pic, href: r.href })).sort((a, b) => a.name.localeCompare(b.name));
  return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}><Fonts/>
    <JsonLd data={{ "@context": "https://schema.org", "@graph": [crumbs([{ name: "Discussions", path: "/discussions" }]), forumListLd(base(), threads.slice(0, 30))] }}/>
    <CommunityHub posts={posts} paddles={paddles} side={{ talked, rankings }}/>
  </Shell>;
}
