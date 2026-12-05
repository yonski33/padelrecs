// The community feed's rows (live/community-hub.tsx HubPost) from the community posts: the /discussions feed and the PickleballRecs
// home's "From the community" (owner 2026-12-03) show the same rows.
import { ago } from "../../lib/thread/forum";
import { plainText } from "../../lib/thread/rich";
import { withoutYear } from "../../lib/brand-name";
import type { ForumRacket, ForumThread } from "./forum-data";
import type { HubPost } from "./live/community-hub";

const excerpt = (s: string) => { const t = plainText(s).replace(/\s+/g, " ").trim(); return t.length > 320 ? `${t.slice(0, 318).replace(/\s+\S*$/, "")}…` : t; };

/** Community posts only (owner 2026-12-02: start from zero; older paddle-page comments and reviews stay on their pages). */
export function hubPosts(every: ForumThread[], rackets: Map<string, ForumRacket>, now = Date.now()): HubPost[] {
  return every.filter(t => t.community).map(t => { const r = t.rackets[0] ? rackets.get(t.rackets[0]) : undefined;
    return { slug: t.slug, flair: t.flair, title: t.title, excerpt: excerpt(t.body), who: t.who, ago: ago(t.at, now), playsIt: t.playsIt,
      paddle: r ? { name: withoutYear(r.name), pic: r.pic, href: r.href } : null, replies: t.replies.length }; });
}
