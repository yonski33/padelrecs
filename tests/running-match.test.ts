// RunningRecs' quick match (lib/running-match.ts), its inputs (lib/running-wire.ts) and its version and drop rules
// (lib/running-lines.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { runningMatch, rankRunning, NO_RUNNING_PICKS, type RunningWire } from "../lib/running-match";
import { runningWire } from "../lib/running-wire";
import { olderShoes, dropBand } from "../lib/running-lines";

const w = (id: string, category: string, loved: number, s: RunningWire["s"] = {}): RunningWire => ({ id, category, loved, n: 20, s });
const P = NO_RUNNING_PICKS;

test("no picks: the loved score; Trail puts road shoes under Worth a look and ranks them last", () => {
  assert.equal(runningMatch(w("a", "Daily trainer", 80), P).pct, 80);
  const m = runningMatch(w("r", "Racing", 95), { ...P, surface: "trail" });
  assert.ok(m.hard && m.pct! <= 54);
  assert.deepEqual(rankRunning([w("r", "Racing", 95), w("t", "Trail", 70)], { ...P, surface: "trail" }).map(x => x.w.id), ["t", "r"]);
});

test("easy miles: a race shoe is a hard catch; race day on a max cushion shoe is a soft one", () => {
  assert.ok(runningMatch(w("r", "Racing", 90), { ...P, run: "easy" }).hard);
  const m = runningMatch(w("m", "Max cushion", 90), { ...P, run: "race" });
  assert.ok(!m.hard && m.warn && m.pct! <= 74);
});

test("Stable: a shoe runners call unstable is held down; a backed stable one counts", () => {
  assert.ok(runningMatch(w("u", "Daily trainer", 90, { stability: [20, 6] }), { ...P, stable: true }).hard);
  const m = runningMatch(w("s", "Stability", 70, { stability: [90, 8] }), { ...P, stable: true });
  assert.ok(!m.hard && m.pct! > 70 && m.strong.includes("stability"));
});

test("feel: one voice never decides a part (2+ needed)", () => {
  assert.equal(runningMatch(w("a", "Daily trainer", 60, { soft: [100, 1] }), { ...P, feel: "soft" }).pct, 60);
  assert.ok(runningMatch(w("b", "Daily trainer", 60, { soft: [90, 5] }), { ...P, feel: "soft" }).pct! > 60);
});

test("wire: tags become smoothed parts; loved needs 2+ voices", () => {
  const x = runningWire({ id: "a", category: "Tempo", opinions: [{ tags: ["responsive", "firm"], sentiment: "positive" }, { tags: ["fast"], sentiment: "mixed" }] });
  assert.deepEqual(x.s.bounce, [Math.round((200 + 50) / 3), 2]);
  assert.deepEqual(x.s.soft, [Math.round((0 + 50) / 2), 1]);
  assert.equal(runningWire({ id: "b", category: null, opinions: [{ tags: [], sentiment: "positive" }] }).loved, null);
});

test("older versions: a higher number with the same brand and name wins; other names stay apart", () => {
  const old = olderShoes([{ id: "41", name: "Nike Pegasus 41", brandId: "n" }, { id: "42", name: "Nike Pegasus 42", brandId: "n" },
    { id: "az", name: "Nike Air Zoom Pegasus 39", brandId: "n" }, { id: "p", name: "Nike Pegasus Plus", brandId: "n" }, { id: "p2", name: "Nike Pegasus Plus 2", brandId: "n" },
    { id: "x", name: "Other Pegasus 40", brandId: "o" }]);
  assert.deepEqual([...old].sort(), ["41", "p"]);
});

test("drop band from the catalogue's drop column", () => {
  assert.equal(dropBand({ core: "10 mm" }), "High drop");
  assert.equal(dropBand({ core: "6 mm" }), "Mid drop");
  assert.equal(dropBand({ core: "0 mm" }), "Zero drop");
  assert.equal(dropBand({ core: "" }), null);
});
