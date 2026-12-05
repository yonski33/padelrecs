import test from "node:test";
import assert from "node:assert/strict";
import { creatorName } from "../lib/thread/creator-name";
import { reviewFromRow } from "../db/creator-reviews";
import data from "../db/creators/creator-names-en.json";

test("foreign-script channel names are shown in English; others unchanged", () => {
  assert.equal(creatorName("マラソン理学療法士のギア戦略〜解剖学と運動学で導くサブ3への最適解〜"), "Marathon Physio's Gear Strategy");
  assert.equal(creatorName("러너임바 Runner Imba"), "Runner Imba");
  assert.equal(creatorName("Ben Parkes"), "Ben Parkes");
  const r = reviewFromRow({ id: "x", creator: "러너임바 Runner Imba", platform: "youtube", review_type: "review", url: "u", stance: "pos", summary: "s" });
  assert.equal(r.creator, "Runner Imba");
});

test("every English name is Latin script and unique", () => {
  const v = Object.values((data as { names: Record<string, string> }).names);
  for (const x of v) assert.ok(!/[぀-ヿ一-鿿가-힯฀-๿Ѐ-ӿ]/.test(x), x);
  assert.equal(new Set(v.map(x => x.toLowerCase())).size, v.length);
});
