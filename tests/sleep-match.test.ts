// SleepRecs' quick match (lib/sleep-match.ts) and its inputs (lib/sleep-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { sleepMatch, rankSleep, NO_SLEEP_PICKS, type SleepWire } from "../lib/sleep-match";
import { sleepWire } from "../lib/sleep-wire";

const w = (id: string, category: string, loved: number, s: SleepWire["s"] = {}): SleepWire => ({ id, category, loved, n: 20, s });

test("no picks: the loved score", () => {
  assert.equal(sleepMatch(w("a", "Mattress", 80), NO_SLEEP_PICKS).pct, 80);
});

test("side sleeping lifts the mattress side sleepers like over an equally loved one they don't", () => {
  const p = { ...NO_SLEEP_PICKS, position: "side" as const };
  const ranked = rankSleep([w("firm", "Mattress", 80, { side: [30, 6] }), w("soft", "Mattress", 80, { side: [85, 6] })], p).map(x => x.w.id);
  assert.deepEqual(ranked, ["soft", "firm"]);
  const firm = sleepMatch(w("firm", "Mattress", 80, { side: [30, 6] }), p);
  assert.ok(firm.warn && firm.pct! <= 74 && /side sleeping/.test(firm.reasons[0]!));
});

test("a position pick never moves a sheet set or a sound machine", () => {
  const p = { ...NO_SLEEP_PICKS, position: "back" as const };
  assert.equal(sleepMatch(w("s", "Sheets & bedding", 70, { back: [10, 4] }), p).pct, 70);
});

test("sleeping cool: hot reports are a hard catch; a bed cooling system starts above neutral", () => {
  const p = { ...NO_SLEEP_PICKS, want: "cool" as const };
  const hot = sleepMatch(w("h", "Mattress", 90, { cool: [20, 8] }), p);
  assert.ok(hot.hard && hot.pct! <= 54);
  assert.ok(sleepMatch(w("c", "Bed cooling", 60), p).pct! > 60);
  assert.equal(sleepMatch(w("u", "Mattress", 60), p).hard, false);
});

test("a part needs 2 voices", () => {
  const p = { ...NO_SLEEP_PICKS, shared: true };
  assert.equal(sleepMatch(w("a", "Mattress", 80, { motion: [0, 1] }), p).warn, false);
  assert.equal(sleepMatch(w("a", "Mattress", 80, { motion: [10, 3] }), p).warn, true);
});

test("the wire reads tags and creator words", () => {
  const x = sleepWire({ id: "m", category: "Mattress", opinions: [
    { tags: ["sleeps hot", "sagging"], sentiment: "negative" }, { tags: ["sleeps hot"], sentiment: "mixed" }, { tags: ["held up well"], sentiment: "positive" }],
    creators: [{ attrs: { cooling: "Weak", support: "Great" }, stance: "mix" }] });
  assert.deepEqual(x.s.cool, [Math.round((0 + 0 + 10 + 50) / 4), 3]);
  assert.deepEqual(x.s.support, [Math.round((85 + 50) / 2), 1]);
  assert.equal(x.s.durable?.[1], 2);
  assert.ok(x.loved != null && x.loved < 60);
});
