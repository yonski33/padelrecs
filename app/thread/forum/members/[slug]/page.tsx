// PickleballRecs member profile (/discussions/members/<name>, owner mock 2026-12-02): what one player posted, replied and rated,
// from the community feed (members-data.ts), with a ProfilePage for search built from the same values (lib/thread/forum-ld.ts).
import { CW } from "../../../../../lib/thread/community-words";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { forumSite } from "../../../../../lib/thread/sites";
import { Shell } from "../../../shell";
import { Fonts } from "../../../live/community-ui";
import { forumMembers } from "../../../members-data";
import { forumThreads } from "../../../forum-data";
import { ago, STANCE_WORD, memberSlug } from "../../../../../lib/thread/forum";
import { withoutYear } from "../../../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../../../seo";
import { profilePageLd } from "../../../../../lib/thread/forum-ld";
import { CommunityMember, type MemberView } from "../../../live/community-member";
import "../../../community-v2.css";
import { plainText } from "../../../../../lib/thread/rich";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);
const month = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!forumSite(niche.id)) return {};
  const m = (await forumMembers()).get((await params).slug); if (!m) return {};
  const n = m.posts.length + m.replies.length;
  return { title: `${m.name} | Discussions`, alternates: { canonical: `/discussions/members/${m.slug}` },
    description: `${m.name} on the ${niche.site.name} community: ${n} ${n === 1 ? "post" : "posts and replies"}${m.reviews.length ? `, ${m.reviews.length} ${CW.item} ${m.reviews.length === 1 ? "review" : "reviews"}` : ""}.` };
}

export default async function MemberPage({ params }: P) {
  if (!forumSite(niche.id)) notFound();
  const [members, { rackets }] = await Promise.all([forumMembers(), forumThreads()]);
  const m = members.get((await params).slug); if (!m) notFound();
  const now = Date.now(), pad = (id: string | undefined) => { const r = id ? rackets.get(id) : undefined; return r ? { name: withoutYear(r.name), href: r.href, pic: r.pic } : null; };
  const take = (t: (typeof m.reviews)[number]) => STANCE_WORD[t.stance ?? "mix"];
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1), flat = (s: string) => plainText(s).replace(/\s+/g, " ").trim();
  // Who a reply answered: the reply it sits under, an "@Name" at its start, else the post's author.
  const toOf = ({ r, t }: (typeof m.replies)[number]) => { const at = /^@(\S+)\s/.exec(r.body)?.[1], up = r.parentId ? t.replies.find(x => x.id === r.parentId) : undefined;
    const n = up?.who ?? (at ? t.replies.find(x => x.who.replace(/\s+/g, "").toLowerCase() === at.toLowerCase())?.who ?? at : t.who); return memberSlug(n) === m.slug ? null : n; };
  const view: MemberView = { name: m.name, member: !!m.joined, level: m.level, side: m.side ? cap(m.side) : null, joined: m.joined ? month(m.joined) : null,
    posts: m.posts.length, replies: m.replies.length, rated: new Set(m.reviews.map(t => t.rackets[0])).size,
    postRows: m.posts.map(t => ({ href: `/discussions/${t.slug}`, flair: t.flair, ago: ago(t.at, now), paddle: pad(t.rackets[0]), title: t.title, excerpt: cut(flat(t.body), 320), replies: t.replies.length })),
    replyRows: m.replies.slice(0, 50).map(x => ({ text: cut(flat(x.r.body.replace(/^@\S+\s+/, "")), 400), to: toOf(x), on: { title: x.t.title, href: `/discussions/${x.t.slug}#r-${x.r.id}` }, ago: ago(x.r.at, now) })),
    votes: m.reviews.flatMap(t => { const p = pad(t.rackets[0]); if (!p) return []; const w = take(t);
      return [{ href: p.href, name: p.name, pic: p.pic, take: cap(w), tone: t.stance === "pos" ? "l" as const : t.stance === "neg" ? "n" as const : "m" as const, note: cut(flat(t.body), 200), ago: ago(t.at, now) }]; }),
    bag: m.plays.flatMap(id => { const p = pad(id); if (!p) return []; const rv = m.reviews.find(t => t.rackets[0] === id), w = rv ? take(rv) : null;
      return [{ href: p.href, name: p.name, pic: p.pic, note: `${CW.owns}${w ? ` · ${cap(w)}` : ""}` }]; }),
    about: [...(m.level ? [[CW.levelRow, m.level] as [string, string]] : []), ...(m.side ? [[CW.sideRow, cap(m.side)] as [string, string]] : []),
      [m.joined ? "Member since" : "First post", month(m.joined ?? m.firstAt)], ["Last active", ago(m.lastAt, now)]] };
  const ld = { "@context": "https://schema.org", "@graph": [crumbs([{ name: "Discussions", path: "/discussions" }, { name: m.name, path: `/discussions/members/${m.slug}` }]),
    profilePageLd({ base: base(), name: m.name, dateCreated: m.joined ?? m.firstAt, dateModified: m.lastAt, posts: m.posts.length, replies: m.replies.length })] };
  return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}><Fonts/><JsonLd data={ld}/><CommunityMember d={view}/></Shell>;
}
