// PickleballRecs community: start a post (/forum/new; owner 2026-12-02: a post needs a title and a body). ?paddle=<id or
// slug> tags a paddle (from a paddle page), ?t= prefills the title, ?type= picks the type: read in the browser, since the
// proxy's rewrite drops the query (proxy.ts threadView). Not indexed.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { forumSite } from "../../../../lib/thread/sites";
import { Shell } from "../../shell";
import { CommunityFonts } from "../../community-fonts";
import { threadRows } from "../../data";
import { withoutYear } from "../../../../lib/brand-name";
import { CommunityNew } from "../../live/community-new";
import "../../community-hub.css";
import "../../community-fix.css";

export const metadata: Metadata = { title: `New post | ${niche.site.name} community`, robots: { index: false, follow: true } };

export default async function NewPostPage() {
  if (!forumSite(niche.id)) notFound();
  const { all } = await threadRows();
  const paddles = all.filter(r => r.current !== false).map(r => ({ id: r.id, slug: r.slug, name: withoutYear(r.name), pic: r.pic })).sort((a, b) => a.name.localeCompare(b.name));
  return <Shell active="community"><CommunityFonts/>
    <CommunityNew paddles={paddles}/></Shell>;
}
