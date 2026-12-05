// PickleballRecs community post (/discussions/<slug>) in the live design (owner mock "Post page (live homepage style)", 2026-12-02).
// The post is a paddle-page post, a written review or a community post (forum-data.ts); replies nest under the reply they
// answer: a real child on review and story pages, an "@Name" reply on paddle-page posts (comments keep one level). Its search
// data: the breadcrumbs and a DiscussionForumPosting built from what the page shows. No prices or shop links anywhere in the
// community (owner 2026-12-02: no affiliate links inside the forum).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { forumSite } from "../../../../lib/thread/sites";
import { Shell } from "../../shell";
import { Fonts, FLAIR } from "../../live/community-ui";
import { flairMany } from "../../../../lib/thread/community-words";
import { threadRankings } from "../../rankings-data";
import { forumThread, type ForumReply, type ForumThread } from "../../forum-data";
import { ago, STANCE_WORD, memberSlug } from "../../../../lib/thread/forum";
import { withoutYear, shortModel } from "../../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../../seo";
import { forumPostingLd, type LdReply } from "../../../../lib/thread/forum-ld";
import { CommunityPost, type PostReply, type PostView } from "../../live/community-post";
import { mentions } from "../../../../lib/thread/mentions";
import { plainText } from "../../../../lib/thread/rich";
import "../../community-v2.css";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!forumSite(niche.id)) return {};
  const x = await forumThread((await params).slug);
  // Older paddle-page comments and reviews (not community posts, forum-data.ts COMMUNITY_START) keep a page for the paddle
  // page's links, but are not offered to search as forum threads.
  return x ? { title: x.t.title, description: cut(plainText(x.t.body).replace(/\s+/g, " "), 155), alternates: { canonical: `/discussions/${x.t.slug}` },
    ...(x.t.community ? {} : { robots: { index: false, follow: true } }) } : {};
}

/** Replies as the page shows them: under the reply they answer. */
function tree(t: ForumThread, now: number): PostReply[] {
  const view = (r: ForumReply, body = r.body): PostReply => ({ id: r.id, who: r.who, level: r.level, ago: ago(r.at, now), at: r.at, body, raw: r.body, playsIt: r.playsIt, kids: [] });
  const top: PostReply[] = [];
  if (t.source !== "comment") {
    const byId = new Map<string, PostReply>();
    for (const r of t.replies) { const v = view(r); byId.set(r.id, v); const up = r.parentId ? byId.get(r.parentId) : undefined; if (up) up.kids.push(v); else top.push(v); }
    return top;
  }
  // Replies on a comment post are all saved under the post; "@Name text" answers that person's latest reply, at any depth.
  const seen: PostReply[] = [];
  for (const r of t.replies) {
    const m = /^@(\S+)\s+([\s\S]*)$/.exec(r.body.trim()), to = m ? [...seen].reverse().find(x => x.who.replace(/\s+/g, "").toLowerCase() === m[1]!.toLowerCase()) : undefined;
    const v = to && m ? view(r, m[2]!) : view(r); if (to) to.kids.push(v); else top.push(v); seen.push(v);
  }
  return top;
}

export default async function CommunityPostPage({ params }: P) {
  if (!forumSite(niche.id)) notFound();
  const [x, lists] = await Promise.all([forumThread((await params).slug), threadRankings()]); if (!x) notFound();
  const { t, rackets, threads } = x, now = Date.now();
  const rk = t.rackets[0] ? rackets.get(t.rackets[0]) : undefined, short = rk ? shortModel(withoutYear(rk.name), rk.brand) : null;
  const note = (o: ForumThread) => `${o.flair ? `${FLAIR[o.flair]} · ` : ""}${o.replies.length} ${o.replies.length === 1 ? "reply" : "replies"}`;
  // "#2 Best overall · #1 Best for spin": the paddle's best two spots in the top 10 of the rankings.
  const ranks = rk ? lists.filter(l => !l.kids).map(l => ({ l: l.label, i: l.ids.indexOf(rk.id) })).filter(r => r.i >= 0 && r.i < 10).sort((a, b) => a.i - b.i).slice(0, 2).map(r => `#${r.i + 1} ${r.l}`) : [];
  const posts = threads.filter(o => o.community), profiles = [...new Set(posts.flatMap(o => [o.who, ...o.replies.map(r => r.who)]).map(memberSlug))];
  // The v4 side boxes (owner handoff "pickleballrecs-discussions-handoff", 2026-12-05): "Active now", the posts with the newest
  // activity (a reply in the last day says "New reply", else the reply count), and "Waiting for an answer", questions with no
  // reply yet. "Live" shows only when something happened in the last hour.
  const others = posts.filter(o => o.id !== t.id), DAY = 864e5;
  const lastReply = (o: ForumThread) => o.replies.reduce<string | null>((m, r) => !m || r.at > m ? r.at : m, null);
  const active = [...others].map(o => ({ o, last: [o.at, lastReply(o) ?? ""].sort().pop()! })).sort((a, b) => b.last.localeCompare(a.last)).slice(0, 4)
    .map(({ o, last }) => { const lr = lastReply(o), fresh = !!lr && lr === last && now - Date.parse(lr) < DAY;
      return { href: `/discussions/${o.slug}`, title: o.title, who: o.who, flair: o.flair, hot: fresh, at: last,
        note: fresh ? "New reply" : o.replies.length ? `${o.replies.length} ${o.replies.length === 1 ? "reply" : "replies"}` : "New post", ago: ago(last, now) }; });
  const live = !!active[0] && now - Date.parse(active[0].at) < 36e5;
  const waiting = others.filter(o => o.flair === "question" && o.replies.length === 0).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 2)
    .map(o => ({ href: `/discussions/${o.slug}`, title: o.title, who: o.who, ago: ago(o.at, now) }));
  const same = rk ? posts.filter(o => o.id !== t.id && o.rackets.includes(rk.id)) : [];
  // "Paddles mentioned" (owner 2026-12-03): catalogue products named in the post or its replies, linked to their pages. Same
  // matcher as the creator pages (lib/thread/mentions.ts: full name, or a distinctive model name). The tagged product is in
  // "About this paddle" already, so it is left out here.
  const named = mentions([t.title + " " + t.body, ...t.replies.map(r => r.body)].map(summary => ({ summary })),
    [...rackets.values()].map(r => ({ ...r, brand: r.brand ?? "" })), rk?.id ?? "", 1, 6);
  const paras = t.body.split(/\n{2,}|\r?\n/).map(s => s.trim()).filter(Boolean);
  // The admin's tools on the page (app/api/funtimes/forum): a community post or a comment by id; a written review opens in the admin editor.
  const mod: PostView["mod"] = t.source === "review" ? { kind: null, id: t.id, title: t.title, body: t.body } : { kind: t.source === "story" ? "story" : "comment", id: t.id, title: t.title, body: t.body };
  const d: PostView = { mod, page: t.page, parentId: t.parentId, childReplies: t.source !== "comment", flair: t.flair, crumbType: t.flair ? { label: flairMany(t.flair), href: `/discussions?type=${t.flair}` } : null,
    title: t.title, paras: paras.length ? paras : [t.body], who: t.who, level: t.level, ago: ago(t.at, now), playsIt: t.playsIt,
    vote: t.stance ? STANCE_WORD[t.stance].charAt(0).toUpperCase() + STANCE_WORD[t.stance].slice(1) : null,
    paddle: rk ? { name: withoutYear(rk.name), short: short ?? withoutYear(rk.name), href: rk.href, pic: rk.pic, pos: rk.pos, mix: rk.mix, neg: rk.neg, ranks } : null,
    mentioned: named.map(({ row }) => ({ name: withoutYear(row.name), href: row.href, pic: row.pic })),
    replies: tree(t, now), more: same.slice(0, 3).map(o => ({ href: `/discussions/${o.slug}`, title: o.title, note: note(o) })),
    moreAll: rk && same.length >= 1 ? { href: `/discussions?q=${encodeURIComponent(withoutYear(rk.name))}`, n: same.length + 1 } : null,
    active: active.map(({ at: _at, ...a }) => a), live, waiting };
  // Search: breadcrumbs and the DiscussionForumPosting, from the same rows the page shows (lib/thread/forum-ld.ts).
  const ldOf = (r: PostReply): LdReply => ({ id: r.id, who: r.who, at: r.at, body: r.body, kids: r.kids.map(ldOf) });
  const ld = { "@context": "https://schema.org", "@graph": [
    crumbs([{ name: "Discussions", path: "/discussions" }, { name: t.title, path: `/discussions/${t.slug}` }]),
    ...(!t.community ? [] : [forumPostingLd({ base: base(), slug: t.slug, title: t.title, body: t.body, who: t.who, at: t.at, replies: d.replies.map(ldOf), replyCount: t.replies.length,
      paddle: rk ? { name: withoutYear(rk.name), href: rk.href } : null })]),
  ] };
  return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}><Fonts/><JsonLd data={ld}/><CommunityPost d={d} profiles={profiles}/></Shell>;
}
