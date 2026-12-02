// PickleballRecs community hub (/forum, proxy.ts: lib/thread/look.ts threadPath) in the live design (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02). The posts are the paddle pages' own posts, written reviews and community posts
// (forum-data.ts); the sidebar's lists come from the same rows. Real numbers only.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../lib/niche";
import { forumSite } from "../../../lib/thread/sites";
import { Shell } from "../shell";
import { Fonts } from "../live/community-ui";
import { forumThreads } from "../forum-data";
import { threadRows } from "../data";
import { threadRankings } from "../rankings-data";
import { ago, KIND } from "../../../lib/thread/forum";
import { withoutYear } from "../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../seo";
import { forumListLd } from "../../../lib/thread/forum-ld";
import { CommunityHub, type HubPost, type HubSide } from "../live/community-hub";
import "../community-v2.css";

export const revalidate = 600;
export const metadata: Metadata = { title: "The community", alternates: { canonical: "/forum" },
  description: niche.id === "skin" ? "Questions, tips, routines and reviews from people who use the products, each tagged with the product it is about." : `Questions, tips and player reviews from ${niche.words.one} players, each tagged with the ${niche.words.one} it is about.` };

export default async function CommunityPage() {
  if (!forumSite(niche.id)) notFound();
  const [{ threads: every, rackets }, { all }, lists] = await Promise.all([forumThreads(), threadRows(), threadRankings()]);
  // Community posts only (owner 2026-12-02: start from zero; older paddle-page comments and reviews stay on their paddle pages).
  const threads = every.filter(t => t.community);
  const now = Date.now();
  const short = (id: string) => { const r = rackets.get(id); return r ? withoutYear(r.name) : null; };
  const excerpt = (s: string) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > 320 ? `${t.slice(0, 318).replace(/\s+\S*$/, "")}…` : t; };
  const posts: HubPost[] = threads.map(t => { const r = t.rackets[0] ? rackets.get(t.rackets[0]) : undefined;
    return { slug: t.slug, flair: t.flair, title: t.title, excerpt: excerpt(t.body), who: t.who, ago: ago(t.at, now), playsIt: t.playsIt,
      paddle: r ? { name: withoutYear(r.name), pic: r.pic, href: r.href } : null, replies: t.replies.length }; });
  // Most talked-about: the paddles with the newest activity (a post or a reply), what it was and when.
  const events = threads.flatMap(t => t.rackets[0] ? [{ id: t.rackets[0], at: t.at, what: t.flair ? `New ${KIND[t.flair].label.toLowerCase()}` : "New post" },
    ...t.replies.map(r => ({ id: t.rackets[0]!, at: r.at, what: "New reply" }))] : []).sort((a, b) => b.at.localeCompare(a.at));
  const seen = new Set<string>(), talked: HubSide["talked"] = [];
  for (const e of events) { if (seen.has(e.id) || talked.length >= 4) continue; const r = rackets.get(e.id); if (!r) continue; seen.add(e.id);
    talked.push({ name: short(e.id)!, href: r.href, pic: r.pic, note: `${e.what} ${ago(e.at, now)}` }); }
  const rankings = lists.filter(l => !l.kids).slice(0, 6).map(l => ({ label: l.label, href: l.href }));
  const paddles = all.filter(r => r.current !== false).map(r => ({ id: r.id, name: withoutYear(r.name), pic: r.pic, href: r.href })).sort((a, b) => a.name.localeCompare(b.name));
  return <Shell active="community" cta={{ label: "+ New post", href: "/forum/new" }}><Fonts/>
    <JsonLd data={{ "@context": "https://schema.org", "@graph": [crumbs([{ name: "Community", path: "/forum" }]), forumListLd(base(), threads.slice(0, 30))] }}/>
    <CommunityHub posts={posts} paddles={paddles} side={{ talked, rankings }}/>
  </Shell>;
}
