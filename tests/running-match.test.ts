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

test("older versions: a higher number with the same brand and model wins; other names stay apart", () => {
  const old = olderShoes([{ id: "41", name: "Nike Pegasus 41", brandId: "n" }, { id: "42", name: "Nike Pegasus 42", brandId: "n" },
    { id: "az", name: "Nike Air Zoom Pegasus 39", brandId: "n" }, { id: "p", name: "Nike Pegasus Plus", brandId: "n" }, { id: "p2", name: "Nike Pegasus Plus 2", brandId: "n" },
    { id: "x", name: "Other Pegasus 40", brandId: "o" }]);
  assert.deepEqual([...old].sort(), ["41", "az", "p"]);
});

test("older versions: v-numbers, attached numbers, hyphens, maker prefixes and renamed lines (2026-12-04)", () => {
  const old = olderShoes([
    { id: "r4", name: "New Balance FuelCell Rebel v4", brandId: "nb" }, { id: "r5", name: "New Balance FuelCell Rebel v5", brandId: "nb" },
    { id: "f14", name: "New Balance Fresh Foam X 1080 v14", brandId: "nb" }, { id: "f15", name: "New Balance 1080 v15", brandId: "nb" },
    { id: "sl", name: "adidas Adizero SL", brandId: "a" }, { id: "sl2", name: "adidas Adizero SL2", brandId: "a" },
    { id: "n25", name: "ASICS Gel-Nimbus 25", brandId: "as" }, { id: "n28", name: "ASICS Gel Nimbus 28", brandId: "as" },
    { id: "ht", name: "Brooks Hyperion Tempo", brandId: "b" }, { id: "h3", name: "Brooks Hyperion 3", brandId: "b" },
    { id: "hm", name: "Brooks Hyperion Max 4", brandId: "b" }, { id: "mp", name: "ASICS Metaspeed Edge Paris", brandId: "as" },
    { id: "lp", name: "Altra Lone Peak 9+", brandId: "al" }, { id: "lp9", name: "Altra Lone Peak 9", brandId: "al" }]);
  // Metaspeed Edge Paris stays: its successor (Edge Tokyo) is not in this list. Lone Peak 9+ is its own shoe.
  assert.deepEqual([...old].sort(), ["f14", "ht", "n25", "r4", "sl"]);
});

test("drop band from the catalogue's drop column", () => {
  assert.equal(dropBand({ core: "10 mm" }), "High drop");
  assert.equal(dropBand({ core: "6 mm" }), "Mid drop");
  assert.equal(dropBand({ core: "0 mm" }), "Zero drop");
  assert.equal(dropBand({ core: "" }), null);
});
