// PickleballRecs member profile (/forum/members/<name>, owner mock 2026-12-02): what one player posted, replied and rated,
// from the community feed (members-data.ts), with a ProfilePage for search built from the same values (lib/thread/forum-ld.ts).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { forumSite } from "../../../../../lib/thread/sites";
import { Shell } from "../../../shell";
import { CommunityFonts } from "../../../community-fonts";
import { forumMembers } from "../../../members-data";
import { forumThreads } from "../../../forum-data";
import { ago, KIND, STANCE_WORD } from "../../../../../lib/thread/forum";
import { withoutYear } from "../../../../../lib/brand-name";
import { JsonLd, crumbs, base } from "../../../seo";
import { profilePageLd } from "../../../../../lib/thread/forum-ld";
import { CommunityMember, type MemberView } from "../../../live/community-member";
import "../../../community-member.css";
import "../../../community-fix.css";

export const revalidate = 600;
type P = { params: Promise<{ slug: string }> };
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);
const month = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
/** Three answered questions make a "Helpful answerer" (the mock's green badge), counted, never given by hand. */
const HELPFUL = 3;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!forumSite(niche.id)) return {};
  const m = (await forumMembers()).get((await params).slug); if (!m) return {};
  const n = m.posts.length + m.replies.length;
  return { title: `${m.name} | ${niche.site.name} community`, alternates: { canonical: `/forum/members/${m.slug}` },
    description: `${m.name} on the ${niche.site.name} community: ${n} ${n === 1 ? "post" : "posts and replies"}${m.reviews.length ? `, ${m.reviews.length} paddle ${m.reviews.length === 1 ? "review" : "reviews"}` : ""}.` };
}

export default async function MemberPage({ params }: P) {
  if (!forumSite(niche.id)) notFound();
  const [members, { rackets }] = await Promise.all([forumMembers(), forumThreads()]);
  const m = members.get((await params).slug); if (!m) notFound();
  const now = Date.now(), pad = (id: string | undefined) => { const r = id ? rackets.get(id) : undefined; return r ? { name: withoutYear(r.name), href: r.href, pic: r.pic } : null; };
  const take = (t: (typeof m.reviews)[number]) => STANCE_WORD[t.stance ?? "mix"];
  const view: MemberView = { name: m.name,
    badges: [...(m.level ? [{ text: `${m.level} player`, tone: "lv" as const }] : []), ...(m.side ? [{ text: m.side.charAt(0).toUpperCase() + m.side.slice(1), tone: "" as const }] : []),
      ...(m.answered >= HELPFUL ? [{ text: "Helpful answerer", tone: "g" as const }] : [])],
    posts: m.posts.length, replies: m.replies.length, rated: new Set(m.reviews.map(t => t.rackets[0])).size,
    postRows: m.posts.map(t => ({ href: `/forum/${t.slug}`, tag: KIND[t.kind].tag, fg: KIND[t.kind].fg, bg: KIND[t.kind].bg, ago: ago(t.at, now), paddle: pad(t.rackets[0]), title: t.title, replies: t.replies.length })),
    replyRows: m.replies.slice(0, 50).map(({ r, t }) => ({ text: cut(r.body.replace(/^@\S+\s+/, ""), 220), on: { title: t.title, href: `/forum/${t.slug}#r-${r.id}` }, ago: ago(r.at, now) })),
    votes: m.reviews.flatMap(t => { const p = pad(t.rackets[0]); if (!p) return []; const w = take(t);
      return [{ href: p.href, name: p.name, pic: p.pic, take: w.charAt(0).toUpperCase() + w.slice(1), tone: t.stance === "pos" ? "l" as const : t.stance === "neg" ? "n" as const : "m" as const }]; }),
    bag: m.plays.flatMap(id => { const p = pad(id); if (!p) return []; const rv = m.reviews.find(t => t.rackets[0] === id), w = rv ? take(rv) : null;
      return [{ href: p.href, name: p.name, pic: p.pic, note: `Plays it${w ? ` · ${w.charAt(0).toUpperCase() + w.slice(1)}` : ""}` }]; }),
    about: [[m.joined ? "Member since" : "First post", month(m.joined ?? m.firstAt)], ...(m.level ? [["Level", m.level] as [string, string]] : []),
      ...(m.side ? [["Plays", m.side.charAt(0).toUpperCase() + m.side.slice(1)] as [string, string]] : []), ["Last active", ago(m.lastAt, now)]] };
  const ld = { "@context": "https://schema.org", "@graph": [crumbs([{ name: "Community", path: "/forum" }, { name: m.name, path: `/forum/members/${m.slug}` }]),
    profilePageLd({ base: base(), name: m.name, dateCreated: m.joined ?? m.firstAt, dateModified: m.lastAt, posts: m.posts.length, replies: m.replies.length })] };
  return <Shell active="community" cta={{ label: "+ New post", href: "/forum#compose" }}><CommunityFonts/><JsonLd data={ld}/><CommunityMember d={view}/></Shell>;
}
