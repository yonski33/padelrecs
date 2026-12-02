// Google "Discussions and forums" (owner 2026-12-02): the post page's DiscussionForumPosting parses and carries the required
// fields on the post and on every reply (author with a name, datePublished, text), with replies nested as on the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { forumPostingLd, forumListLd, profilePageLd, plain, iso } from "../lib/thread/forum-ld";
import { memberSlug } from "../lib/thread/forum";

const post = forumPostingLd({ base: "https://www.pickleballrecs.com", slug: "coral-pro-three-months-in-ab12cd34", title: "Coral Pro, three months in",
  body: "Switched from a Prism Flash.\n\nThe <b>grit</b> still grabs.", who: "kayla_p", at: "2026-11-28T09:14:00.000Z", replyCount: 3,
  paddle: { name: "Six Zero Coral Pro 16mm", href: "/paddles/six-zero-coral-pro-16mm" },
  replies: [{ id: "r1", who: "Mira", at: "2026-11-28T10:00:00Z", body: "Same on the tip dead spot.", kids: [{ id: "r2", who: "kayla_p", at: "2026-11-28 11:00:00+00", body: "Good tip.", kids: [] }] },
    { id: "r3", who: "Ben", at: "2026-11-29T08:00:00Z", body: "Too much paddle for a 2.5?", kids: [] }] });

const required = (x: Record<string, unknown>, where: string) => {
  const a = x.author as { "@type": string; name: string } | undefined;
  assert.equal(a?.["@type"], "Person", `${where}: author`); assert.ok(a?.name, `${where}: author name`);
  assert.match(String((a as { url?: string }).url), /^https:\/\/www\.pickleballrecs\.com\/discussions\/members\/[a-z0-9-]+$/, `${where}: author profile url`);
  assert.match(String(x.datePublished), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/, `${where}: ISO 8601 date with a timezone`);
  assert.ok(String(x.text ?? "").length > 0, `${where}: text`);
};

test("the post parses as JSON and has the required fields, with absolute urls", () => {
  const p = JSON.parse(JSON.stringify(post)) as Record<string, unknown>;
  assert.equal(p["@type"], "DiscussionForumPosting");
  assert.equal(p.url, "https://www.pickleballrecs.com/discussions/coral-pro-three-months-in-ab12cd34");
  assert.equal(p.mainEntityOfPage, p.url);
  assert.equal(p.headline, "Coral Pro, three months in");
  required(p, "post");
  assert.deepEqual((p.interactionStatistic as { userInteractionCount: number }[])[0]!.userInteractionCount, 3);
  assert.equal(JSON.stringify(p).includes("LikeAction"), false, "no like counts: the page shows none");
});

test("every reply, nested as on the page, has the required fields and its own address", () => {
  const top = post.comment as Record<string, unknown>[];
  assert.equal(top.length, 2);
  const kid = (top[0]!.comment as Record<string, unknown>[])[0]!;
  for (const [x, w] of [[top[0]!, "reply"], [kid, "nested reply"], [top[1]!, "second reply"]] as const) {
    assert.equal(x["@type"], "Comment"); required(x, w); assert.match(String(x["@id"]), /^https:\/\/www\.pickleballrecs\.com\/discussions\/.+#r-r\d$/); }
  assert.equal("comment" in top[1]!, false, "no empty comment arrays");
});

test("text is plain (tags stripped, line breaks kept) and dates become ISO 8601", () => {
  assert.equal(plain("The <b>grit</b>  still\n\n\n\ngrabs."), "The grit still\n\ngrabs.");
  assert.equal(iso("2026-11-28 11:00:00+00"), "2026-11-28T11:00:00.000Z");
});

test("the hub lists posts without making one the main entity", () => {
  const l = forumListLd("https://www.pickleballrecs.com", [{ slug: "a-1", title: "A" }, { slug: "b-2", title: "B" }]);
  assert.equal(l["@type"], "ItemList");
  assert.deepEqual(l.itemListElement.map(x => [x.position, x.url]), [[1, "https://www.pickleballrecs.com/discussions/a-1"], [2, "https://www.pickleballrecs.com/discussions/b-2"]]);
});

test("a member profile is a ProfilePage about one Person, with real counts and no follow numbers", () => {
  const p = JSON.parse(JSON.stringify(profilePageLd({ base: "https://www.pickleballrecs.com", name: "Sarah K", dateCreated: "2026-08-01 10:00:00+00", dateModified: "2026-11-28T09:00:00Z", posts: 4, replies: 9 }))) as Record<string, any>;
  assert.equal(p["@type"], "ProfilePage");
  assert.equal(p.mainEntity["@type"], "Person"); assert.equal(p.mainEntity.name, "Sarah K");
  assert.equal(p.url, "https://www.pickleballrecs.com/discussions/members/sarah-k");
  assert.equal(p.mainEntity.agentInteractionStatistic.userInteractionCount, 13);
  assert.equal(p.dateCreated, "2026-08-01T10:00:00.000Z");
  assert.equal(JSON.stringify(p).includes("FollowAction"), false, "no follow feature, no follow counts");
});

test("one profile per display name: case, spacing and accents don't split a person", () => {
  assert.equal(memberSlug("Sarah K"), "sarah-k"); assert.equal(memberSlug(" sarah  k "), "sarah-k");
  assert.equal(memberSlug("José_P"), "jose-p"); assert.equal(memberSlug("!!!"), "player");
});

