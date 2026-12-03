// MonitorRecs' quick match (lib/monitor-match.ts) and its inputs (lib/monitor-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { monitorMatch, rankMonitors, NO_MONITOR_PICKS, type MonitorWire } from "../lib/monitor-match";
import { monitorWire, specOf, resolutionOf } from "../lib/monitor-wire";

const w = (id: string, category: string, loved: number, more: Partial<MonitorWire> = {}): MonitorWire =>
  ({ id, category, size: null, fast: null, loved, n: 20, s: {}, ...more });

test("no picks: the loved score", () => {
  assert.equal(monitorMatch(w("a", "Gaming", 80), NO_MONITOR_PICKS).pct, 80);
});

test("gaming lifts a gaming monitor over an equally loved office one", () => {
  const p = { ...NO_MONITOR_PICKS, use: "gaming" as const };
  const ranked = rankMonitors([w("office", "Productivity", 80), w("game", "Gaming", 80)], p).map(x => x.w.id);
  assert.deepEqual(ranked, ["game", "office"]);
});

test("a size pick: another size is a hard catch, an unknown size is not; 34 and up takes the 38 and 42 classes", () => {
  const p = { ...NO_MONITOR_PICKS, size: "27" as const };
  const big = monitorMatch(w("b", "Gaming", 90, { size: "32" }), p);
  assert.ok(big.hard && big.pct! <= 54 && /32/.test(big.reasons[0]!));
  assert.equal(monitorMatch(w("u", "Gaming", 90), p).hard, false);
  assert.equal(monitorMatch(w("x", "Ultrawide", 90, { size: "38" }), { ...NO_MONITOR_PICKS, size: "big" }).hard, false);
});

test("high refresh: a 60 Hz screen is a hard catch, an unknown refresh is not", () => {
  const p = { ...NO_MONITOR_PICKS, fast: true };
  assert.equal(monitorMatch(w("a", "Productivity", 80, { fast: false }), p).hard, true);
  assert.equal(monitorMatch(w("a", "Productivity", 80), p).hard, false);
});

test("the wire reads size, refresh and resolution from the catalogue's screen column", () => {
  assert.deepEqual(specOf({ surface: "26.5\" 2560×1440, 500 Hz" }), { size: "27", fast: true });
  assert.deepEqual(specOf({ surface: "27\" 3840×2160, 60 Hz" }), { size: "27", fast: false });
  assert.deepEqual(specOf({ surface: null }), { size: null, fast: null });
  assert.equal(resolutionOf({ surface: "34\" 3440×1440, 175 Hz, 1800R" }), "Ultrawide QHD");
  const x = monitorWire({ id: "m", category: "Gaming", surface: "27\" 2560×1440, 360 Hz", opinions: [
    { tags: ["smooth motion"], sentiment: "positive" }, { tags: ["smooth motion", "burn-in"], sentiment: "mixed" }, { tags: [], sentiment: "positive" }] });
  assert.equal(x.size, "27");
  assert.deepEqual(x.s.motion, [83, 2]);
  assert.ok(x.s.reliable && x.s.reliable[0] < 75);
  assert.ok(x.loved != null && x.loved > 50);
});
