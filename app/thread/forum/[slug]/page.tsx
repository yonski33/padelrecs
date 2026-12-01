// PickleballRecs community post (/forum/<slug>) in the live design (owner mock "Post page (live homepage style)", 2026-12-02).
// The post is a paddle-page post, a written review or a community post (forum-data.ts); replies nest under the reply they
// answer: a real child on review and story pages, an "@Name" reply on paddle-page posts (comments keep one level). Its search
// data: the breadcrumbs and a DiscussionForumPosting built from what the page shows.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { forumSite } from "../../../../lib/thread/sites";
import { Shell } from "../../shell";
import { CommunityFonts } from "../../community-fonts";
import { forumThread, type ForumReply, type ForumThread } from "../../forum-data";
import { threadRows } from "../../data";
import { rowLinks } from "../../row-links";
import { ago, KIND, STANCE_WORD } from "../../../../lib/thread/forum";
import { withoutYear, shortModel } from "../../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../../seo";
import { CommunityPost, type PostReply, type PostView } from "../../live/community-post";
import "../../community-post.css";
import "../../community-fix.css";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!forumSite(niche.id)) return {};
  const x = await forumThread((await params).slug);
  return x ? { title: `${x.t.title} | ${niche.site.name}`, description: cut(x.t.body.replace(/\s+/g, " "), 155), alternates: { canonical: `/forum/${x.t.slug}` } } : {};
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
  let price: NonNullable<PostView["paddle"]>["price"] = null;
  if (rk) { const { all } = await threadRows(), row = all.find(r => r.id === rk.id); if (row) price = (await rowLinks([row], { amazonFallback: true }))[row.id]?.price ?? null; }
  const note = (o: ForumThread) => o.kind === "review" && o.rackets[0] ? `${KIND.review.label} · ${(() => { const o2 = rackets.get(o.rackets[0]!); return o2 ? shortModel(withoutYear(o2.name), o2.brand) : ""; })()}`
    : `${KIND[o.kind].label} · ${o.replies.length} ${o.replies.length === 1 ? "reply" : "replies"}`;
  const same = rk ? threads.filter(o => o.id !== t.id && o.rackets.includes(rk.id)) : [];
  const similar = threads.filter(o => o.id !== t.id && o.kind === t.kind && !(rk && o.rackets.includes(rk.id))).sort((a, b) => b.replies.length - a.replies.length || b.at.localeCompare(a.at)).slice(0, 3);
  const paras = t.body.split(/\n{2,}|\r?\n/).map(s => s.trim()).filter(Boolean);
  const d: PostView = { page: t.page, parentId: t.parentId, childReplies: t.source !== "comment", kind: KIND[t.kind], crumbType: { label: KIND[t.kind].chip, href: `/forum?type=${t.kind}` },
    title: t.title, paras: paras.length ? paras : [t.body], who: t.who, level: t.level, ago: ago(t.at, now), playsIt: t.playsIt,
    vote: t.stance ? STANCE_WORD[t.stance].charAt(0).toUpperCase() + STANCE_WORD[t.stance].slice(1) : null,
    paddle: rk ? { name: withoutYear(rk.name), short: short ?? withoutYear(rk.name), href: rk.href, pic: rk.pic, pos: rk.pos, mix: rk.mix, neg: rk.neg, price } : null,
    replies: tree(t, now), more: same.slice(0, 3).map(o => ({ href: `/forum/${o.slug}`, title: o.title, note: note(o) })),
    moreAll: rk && same.length >= 1 ? { href: `/forum?q=${encodeURIComponent(withoutYear(rk.name))}`, n: same.length + 1 } : null,
    similar: similar.map(o => ({ href: `/forum/${o.slug}`, title: o.title, note: note(o) })) };
  const url = `${base()}/forum/${t.slug}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    crumbs([{ name: "Community", path: "/forum" }, { name: t.title, path: `/forum/${t.slug}` }]),
    { "@type": "DiscussionForumPosting", headline: t.title, text: t.body, url, datePublished: t.at, author: { "@type": "Person", name: t.who },
      ...(rk ? { about: { "@type": "Product", name: withoutYear(rk.name), url: `${base()}${rk.href}` } } : {}),
      interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: t.replies.length },
      comment: t.replies.slice(0, 50).map(r => ({ "@type": "Comment", text: r.body, datePublished: r.at, author: { "@type": "Person", name: r.who } })) },
  ] };
  return <Shell active="community" cta={{ label: "+ New post", href: "/forum#compose" }}><CommunityFonts/><JsonLd data={ld}/><CommunityPost d={d}/></Shell>;
}
