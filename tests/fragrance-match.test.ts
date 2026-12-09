// FragranceRecs' quick match (lib/fragrance-match.ts) and its inputs (lib/fragrance-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { fragranceMatch, rankFragrance, NO_FRAGRANCE_PICKS, type FragranceWire } from "../lib/fragrance-match";
import { fragranceWire } from "../lib/fragrance-wire";

const w = (id: string, category: string, loved: number, s: FragranceWire["s"] = {}): FragranceWire => ({ id, category, loved, n: 20, s });

test("no picks: the loved score", () => {
  assert.equal(fragranceMatch(w("a", "Men", 80), NO_FRAGRANCE_PICKS).pct, 80);
});

test("work wear lifts the office-safe one over an equally loved loud one", () => {
  const p = { ...NO_FRAGRANCE_PICKS, wear: "office" as const };
  const ranked = rankFragrance([w("loud", "Men", 80, { office: [25, 6] }), w("safe", "Men", 80, { office: [88, 6] })], p).map(x => x.w.id);
  assert.deepEqual(ranked, ["safe", "loud"]);
  const loud = fragranceMatch(w("loud", "Men", 80, { office: [25, 6] }), p);
  assert.ok(loud.warn && loud.pct! <= 74 && /too loud for work/.test(loud.reasons[0]!));
});

test("lasts all day: fades-fast reports are a hard catch; nothing said is no catch", () => {
  const p = { ...NO_FRAGRANCE_PICKS, lasting: true };
  const weak = fragranceMatch(w("f", "Women", 90, { lasting: [20, 8] }), p);
  assert.ok(weak.hard && weak.pct! <= 54);
  assert.equal(fragranceMatch(w("u", "Women", 60), p).hard, false);
  assert.ok(fragranceMatch(w("l", "Women", 60, { lasting: [90, 5] }), p).pct! > 60);
});

test("a season pick flags a scent wearers keep for the other season", () => {
  const p = { ...NO_FRAGRANCE_PICKS, season: "summer" as const };
  const m = fragranceMatch(w("x", "Unisex", 80, { winter: [85, 6] }), p);
  assert.ok(m.warn && /cold weather/.test(m.reasons[0]!));
  assert.equal(fragranceMatch(w("y", "Unisex", 80, { winter: [85, 6], summer: [70, 3] }), p).warn, false);
});

test("a part needs 2 voices", () => {
  const p = { ...NO_FRAGRANCE_PICKS, lasting: true };
  assert.equal(fragranceMatch(w("a", "Men", 80, { lasting: [0, 1] }), p).hard, false);
  assert.equal(fragranceMatch(w("a", "Men", 80, { lasting: [10, 3] }), p).hard, true);
});

test("the wire reads tags and creator words", () => {
  const x = fragranceWire({ id: "m", category: "Men", opinions: [
    { tags: ["fades fast", "overpriced"], sentiment: "negative" }, { tags: ["weak projection"], sentiment: "mixed" }, { tags: ["great value"], sentiment: "positive" }],
    creators: [{ attrs: { longevity: "Weak", versatility: "Great", scent: "Excellent" }, stance: "mix" }] });
  assert.deepEqual(x.s.lasting, [Math.round((0 + 0 + 10 + 50) / 4), 3]);
  assert.deepEqual(x.s.daily, [Math.round((85 + 50) / 2), 1]);
  assert.equal(x.s.value?.[1], 2);
  assert.equal(x.s.office, undefined);
  assert.ok(x.loved != null && x.loved < 60);
});
