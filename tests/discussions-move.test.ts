// The community moved from /forum to /discussions (owner 2026-12-03): the new addresses route to the pages, and every old
// one maps to its new one (proxy.ts answers with a 301), on community sites only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { threadPath, forumMove } from "../lib/thread/look";

test("/discussions routes to the community pages", () => {
  assert.equal(threadPath("/discussions", "/paddles", "pickleball"), "/thread/forum");
  assert.equal(threadPath("/discussions/some-post-ab12", "/paddles", "pickleball"), "/thread/forum/some-post-ab12");
  assert.equal(threadPath("/discussions/new", "/paddles", "pickleball"), "/thread/forum/new");
  assert.equal(threadPath("/discussions/members/sarah-k", "/paddles", "pickleball"), "/thread/forum/members/sarah-k");
  assert.equal(threadPath("/forum", "/paddles", "pickleball"), null);
});

test("old /forum addresses map to /discussions", () => {
  assert.equal(forumMove("/forum", "pickleball"), "/discussions");
  assert.equal(forumMove("/forum/", "pickleball"), "/discussions");
  assert.equal(forumMove("/forum/some-post-ab12", "pickleball"), "/discussions/some-post-ab12");
  assert.equal(forumMove("/forum/new", "skin"), "/discussions/new");
  assert.equal(forumMove("/forum/members/sarah-k", "pickleball"), "/discussions/members/sarah-k");
  assert.equal(forumMove("/forums", "pickleball"), null);
  assert.equal(forumMove("/forum", "padel"), "/discussions");
  assert.equal(forumMove("/forum", "laptop"), null);
});

test("PadelRecs has Discussions but keeps the v13 racket page", async () => {
  const { forumSite, communityPageOn } = await import("../lib/thread/sites");
  assert.equal(forumSite("padel"), true);
  assert.equal(communityPageOn("padel"), false);
});
