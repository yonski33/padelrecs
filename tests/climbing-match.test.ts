// ClimbingRecs' quick match (lib/climbing-match.ts) and its inputs (lib/climbing-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { climbingMatch, rankClimbing, NO_CLIMBING_PICKS, type ClimbingWire } from "../lib/climbing-match";
import { climbingWire, typeOf } from "../lib/climbing-wire";

const w = (id: string, category: string, loved: number, more: Partial<ClimbingWire> = {}): ClimbingWire =>
  ({ id, category, type: null, loved, n: 20, s: {}, ...more });

test("no picks: the loved score", () => {
  assert.equal(climbingMatch(w("a", "Climbing shoe", 80), NO_CLIMBING_PICKS).pct, 80);
});

test("bouldering lifts a crash pad and makes rope gear a hard catch", () => {
  const p = { ...NO_CLIMBING_PICKS, use: "boulder" as const };
  assert.deepEqual(rankClimbing([w("rope", "Rope", 80), w("pad", "Crash pad", 80), w("shoe", "Climbing shoe", 80)], p).map(x => x.w.id), ["pad", "shoe", "rope"]);
  const rope = climbingMatch(w("rope", "Rope", 95), p);
  assert.ok(rope.hard && rope.pct! <= 54);
});

test("sport or trad: a crash pad is a hard catch, a harness is not", () => {
  const p = { ...NO_CLIMBING_PICKS, use: "trad" as const };
  assert.equal(climbingMatch(w("pad", "Crash pad", 90), p).hard, true);
  assert.equal(climbingMatch(w("h", "Harness", 90), p).hard, false);
});

test("bouldering prefers a shoe climbers say hooks well", () => {
  const p = { ...NO_CLIMBING_PICKS, use: "boulder" as const };
  const hooks = w("hooks", "Climbing shoe", 80, { s: { hooks: [90, 10], sensitive: [85, 6] } });
  const flat = w("flat", "Climbing shoe", 80, { s: { hooks: [40, 4], sensitive: [45, 3] } });
  assert.deepEqual(rankClimbing([flat, hooks], p).map(x => x.w.id), ["hooks", "flat"]);
  assert.deepEqual(climbingMatch(hooks, p).strong, ["hooks", "sensitive"]);
});

test("new climbers and comfort first: a painful shoe is a warning, not a hard catch", () => {
  const sore = w("sore", "Climbing shoe", 90, { s: { comfort: [20, 12] } });
  for (const p of [{ ...NO_CLIMBING_PICKS, level: "new" as const }, { ...NO_CLIMBING_PICKS, comfort: true }]) {
    const m = climbingMatch(sore, p);
    assert.ok(m.warn && !m.hard && m.pct! <= 74 && /painful/.test(m.reasons[0]!));
  }
  assert.equal(climbingMatch(sore, { ...NO_CLIMBING_PICKS, level: "adv" }).warn, false);
});

test("the wire reads tags, sentiment and the catalogue's Type column", () => {
  assert.deepEqual(typeOf({ shape: "Climbing shoe", balance: "Strap" }), { key: "closure:strap", label: "Velcro / strap" });
  assert.deepEqual(typeOf({ shape: "Rope", balance: "Single / half / twin" }), { key: "rope:single", label: "Single" });
  assert.deepEqual(typeOf({ shape: "Belay device", balance: "Cam assisted braking" }), { key: "belay:assisted", label: "Assisted braking" });
  assert.equal(typeOf({ shape: "Harness", balance: "All-round" }), null);
  const x = climbingWire({ id: "c", category: "Climbing shoe", balance: "Lace", opinions: [
    { tags: ["comfortable"], sentiment: "positive" }, { tags: ["comfortable", "painful"], sentiment: "mixed" }, { tags: ["painful"], sentiment: "negative" }, { tags: ["comfortable"], sentiment: "positive" }] });
  assert.equal(x.type, "closure:lace");
  assert.deepEqual(x.s.comfort, [63, 3]);
  assert.ok(x.loved != null && x.loved > 50);
});
