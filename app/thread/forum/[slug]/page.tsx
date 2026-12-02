// PickleballRecs community post (/forum/<slug>) in the live design (owner mock "Post page (live homepage style)", 2026-12-02).
// The post is a paddle-page post, a written review or a community post (forum-data.ts); replies nest under the reply they
// answer: a real child on review and story pages, an "@Name" reply on paddle-page posts (comments keep one level). Its search
// data: the breadcrumbs and a DiscussionForumPosting built from what the page shows. No prices or shop links anywhere in the
// community (owner 2026-12-02: no affiliate links inside the forum).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { forumSite } from "../../../../lib/thread/sites";
import { Shell } from "../../shell";
import { CommunityFonts } from "../../community-fonts";
import { forumThread, type ForumReply, type ForumThread } from "../../forum-data";
import { ago, KIND, STANCE_WORD, memberSlug } from "../../../../lib/thread/forum";
import { withoutYear, shortModel } from "../../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../../seo";
import { forumPostingLd, type LdReply } from "../../../../lib/thread/forum-ld";
import { CommunityPost, type PostReply, type PostView } from "../../live/community-post";
import "../../community-post.css";
import "../../community-fix.css";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!forumSite(niche.id)) return {};
  const x = await forumThread((await params).slug);
  // Older paddle-page comments and reviews (not community posts, forum-data.ts COMMUNITY_START) keep a page for the paddle
  // page's links, but are not offered to search as forum threads.
  return x ? { title: `${x.t.title} | ${niche.site.name}`, description: cut(x.t.body.replace(/\s+/g, " "), 155), alternates: { canonical: `/forum/${x.t.slug}` },
    ...(x.t.community ? {} : { robots: { index: false, follow: true } }) } : {};
}

/** Replies as the page shows them: under the reply they answer. */
function tree(t: ForumThread, now: number): PostReply[] {
  const view = (r: ForumReply, body = r.body): PostReply => ({ id: r.id, who: r.who, level: r.level, ago: ago(r.at, now), at: r.at, body, playsIt: r.playsIt, kids: [] });
  const top: PostReply[] = [];
  if (t.source !== "comment") {
    const byId = new Map<string, PostReply>();
    for (const r of t.replies) { const v = view(r); byId.set(r.id, v); const up = r.parentId ? byId.get(r.parentId) : undefined; if (up) up.kids.push(v); else top.push(v); }
    return top;
  }
  for (const r of t.replies) {
    const m = /^@(\S+)\s+([\s\S]*)$/.exec(r.body.trim()), to = m ? [...top].reverse().find(x => x.who.replace(/\s+/g, "").toLowerCase() === m[1]!.toLowerCase()) : undefined;
    if (to && m) to.kids.push(view(r, m[2]!)); else top.push(view(r));
  }
  return top;
}

export default async function CommunityPostPage({ params }: P) {
  if (!forumSite(niche.id)) notFound();
  const x = await forumThread((await params).slug); if (!x) notFound();
  const { t, rackets, threads } = x, now = Date.now();
  const rk = t.rackets[0] ? rackets.get(t.rackets[0]) : undefined, short = rk ? shortModel(withoutYear(rk.name), rk.brand) : null;
  const note = (o: ForumThread) => o.kind === "review" && o.rackets[0] ? `${KIND.review.label} · ${(() => { const o2 = rackets.get(o.rackets[0]!); return o2 ? shortModel(withoutYear(o2.name), o2.brand) : ""; })()}`
    : `${KIND[o.kind].label} · ${o.replies.length} ${o.replies.length === 1 ? "reply" : "replies"}`;
  const posts = threads.filter(o => o.community), profiles = [...new Set(posts.flatMap(o => [o.who, ...o.replies.map(r => r.who)]).map(memberSlug))];
  const same = rk ? posts.filter(o => o.id !== t.id && o.rackets.includes(rk.id)) : [];
  const similar = posts.filter(o => o.id !== t.id && o.kind === t.kind && !(rk && o.rackets.includes(rk.id))).sort((a, b) => b.replies.length - a.replies.length || b.at.localeCompare(a.at)).slice(0, 3);
  const paras = t.body.split(/\n{2,}|\r?\n/).map(s => s.trim()).filter(Boolean);
  const d: PostView = { page: t.page, parentId: t.parentId, childReplies: t.source !== "comment", kind: KIND[t.kind], crumbType: { label: KIND[t.kind].chip, href: `/forum?type=${t.kind}` },
    title: t.title, paras: paras.length ? paras : [t.body], who: t.who, level: t.level, ago: ago(t.at, now), playsIt: t.playsIt,
    vote: t.stance ? STANCE_WORD[t.stance].charAt(0).toUpperCase() + STANCE_WORD[t.stance].slice(1) : null,
    paddle: rk ? { name: withoutYear(rk.name), short: short ?? withoutYear(rk.name), href: rk.href, pic: rk.pic, pos: rk.pos, mix: rk.mix, neg: rk.neg } : null,
    replies: tree(t, now), more: same.slice(0, 3).map(o => ({ href: `/forum/${o.slug}`, title: o.title, note: note(o) })),
    moreAll: rk && same.length >= 1 ? { href: `/forum?q=${encodeURIComponent(withoutYear(rk.name))}`, n: same.length + 1 } : null,
    similar: similar.map(o => ({ href: `/forum/${o.slug}`, title: o.title, note: note(o) })) };
  // Search: breadcrumbs and the DiscussionForumPosting, from the same rows the page shows (lib/thread/forum-ld.ts).
  const ldOf = (r: PostReply): LdReply => ({ id: r.id, who: r.who, at: r.at, body: r.body, kids: r.kids.map(ldOf) });
  const ld = { "@context": "https://schema.org", "@graph": [
    crumbs([{ name: "Community", path: "/forum" }, { name: t.title, path: `/forum/${t.slug}` }]),
    ...(!t.community ? [] : [forumPostingLd({ base: base(), slug: t.slug, title: t.title, body: t.body, who: t.who, at: t.at, replies: d.replies.map(ldOf), replyCount: t.replies.length,
      paddle: rk ? { name: withoutYear(rk.name), href: rk.href } : null })]),
  ] };
  return <Shell active="community" cta={{ label: "+ New post", href: "/forum#compose" }}><CommunityFonts/><JsonLd data={ld}/><CommunityPost d={d} profiles={profiles}/></Shell>;
}
