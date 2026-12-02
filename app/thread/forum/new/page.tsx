// PickleballRecs community: start a post (/discussions/new; owner handoff 2026-12-02: a title, the rest optional). ?paddle=<id or
// slug> tags a paddle (from a paddle page), ?t= prefills the title, ?type= picks the type: read in the browser, since the
// proxy's rewrite drops the query (proxy.ts threadView). Not indexed.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { forumSite } from "../../../../lib/thread/sites";
import { Shell } from "../../shell";
import { Fonts } from "../../live/community-ui";
import { threadRows } from "../../data";
import { withoutYear } from "../../../../lib/brand-name";
import { CommunityNew } from "../../live/community-new";
import "../../community-v2.css";

export const metadata: Metadata = { title: "New post | Discussions", robots: { index: false, follow: true } };

export default async function NewPostPage() {
  if (!forumSite(niche.id)) notFound();
  const { all } = await threadRows();
  const paddles = all.filter(r => r.current !== false).map(r => ({ id: r.id, slug: r.slug, name: withoutYear(r.name), pic: r.pic })).sort((a, b) => a.name.localeCompare(b.name));
  return <Shell active="community" cta={{ label: "+ New post", href: "/discussions/new" }}><Fonts/>
    <CommunityNew paddles={paddles}/></Shell>;
}
