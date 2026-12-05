// Structured data for a community post page (Google "Discussions and forums", owner 2026-12-02): a DiscussionForumPosting
// built from the same data the page shows. Replies nest under the reply they answer, as on the page; each has its own
// address (#r-<id>, the page's anchors). Pure, so it is tested (tests/forum-ld.test.ts). No like counts: the page shows none,
// and the markup must match what is visible. Every author links to their profile page (/discussions/members/<name>).
import { memberHref } from "./forum";
import { plainText } from "./rich";
export type LdReply = { id: string; who: string; at: string; body: string; kids: LdReply[] };
export type LdPost = { base: string; slug: string; title: string; body: string; who: string; at: string; replies: LdReply[]; replyCount: number;
  paddle?: { name: string; href: string } | null };

/** Plain text: no tags, line breaks kept, spaces tidied. */
export const plain = (s: string) => plainText(s).replace(/<[^>]*>/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
/** ISO 8601 with a timezone ("2026-11-28T09:14:00.000Z"); the value as given when it can't be read. */
export const iso = (s: string) => { const t = Date.parse(s); return Number.isFinite(t) ? new Date(t).toISOString() : s; };

export function forumPostingLd(p: LdPost) {
  const url = `${p.base}/discussions/${p.slug}`;
  const person = (name: string) => ({ "@type": "Person", name, url: `${p.base}${memberHref(name)}` });
  const comment = (r: LdReply): Record<string, unknown> => ({ "@type": "Comment", "@id": `${url}#r-${r.id}`, url: `${url}#r-${r.id}`, text: plain(r.body),
    datePublished: iso(r.at), author: person(r.who), ...(r.kids.length ? { comment: r.kids.map(comment) } : {}) });
  return {
    "@type": "DiscussionForumPosting", "@id": `${url}#post`, mainEntityOfPage: url, url, headline: p.title, text: plain(p.body), datePublished: iso(p.at), author: person(p.who),
    isPartOf: { "@type": "WebPage", name: "Discussions", url: `${p.base}/discussions` },
    ...(p.paddle ? { about: { "@type": "Product", name: p.paddle.name, url: `${p.base}${p.paddle.href}` } } : {}),
    interactionStatistic: [{ "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: p.replyCount }],
    ...(p.replies.length ? { comment: p.replies.map(comment) } : {}),
  };
}

/** The hub's list of posts (not a main entity): each post's address and title, newest first. */
export function forumListLd(base: string, posts: { slug: string; title: string }[]) {
  return { "@type": "ItemList", itemListElement: posts.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}/discussions/${x.slug}`, name: x.title })) };
}

/** A member's profile page (Google ProfilePage): the person, what they wrote, and when. Only what the page shows: no follow
 *  counts (there is no follow feature), no image (the page shows initials). */
export function profilePageLd(o: { base: string; name: string; dateCreated: string; dateModified: string; posts: number; replies: number; description?: string | null }) {
  const url = `${o.base}${memberHref(o.name)}`;
  return { "@type": "ProfilePage", "@id": `${url}#profile`, url, dateCreated: iso(o.dateCreated), dateModified: iso(o.dateModified),
    mainEntity: { "@type": "Person", name: o.name, url, identifier: url.split("/").pop(), ...(o.description ? { description: o.description } : {}),
      agentInteractionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/WriteAction", userInteractionCount: o.posts + o.replies } } };
}

