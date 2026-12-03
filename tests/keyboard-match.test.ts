// KeyboardRecs' quick match (lib/keyboard-match.ts) and its inputs (lib/keyboard-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { keyboardMatch, rankKeyboards, NO_KEYBOARD_PICKS, type KeyboardWire } from "../lib/keyboard-match";
import { keyboardWire, specOf } from "../lib/keyboard-wire";

const w = (id: string, category: string, loved: number, more: Partial<KeyboardWire> = {}): KeyboardWire =>
  ({ id, category, layout: null, wireless: null, loved, n: 20, s: {}, ...more });

test("no picks: the loved score", () => {
  assert.equal(keyboardMatch(w("a", "Mechanical keyboard", 80), NO_KEYBOARD_PICKS).pct, 80);
});

test("gaming lifts a rapid trigger board over an equally loved mechanical one", () => {
  const p = { ...NO_KEYBOARD_PICKS, use: "gaming" as const };
  const ranked = rankKeyboards([w("mech", "Mechanical keyboard", 80), w("he", "Rapid trigger keyboard", 80)], p).map(x => x.w.id);
  assert.deepEqual(ranked, ["he", "mech"]);
});

test("a size pick: another layout is a hard catch, an unknown layout is not, switches and keycaps rank after boards", () => {
  const p = { ...NO_KEYBOARD_PICKS, size: "75" as const };
  const tkl = keyboardMatch(w("t", "Mechanical keyboard", 90, { layout: "tkl" }), p);
  assert.ok(tkl.hard && tkl.pct! <= 54 && /TKL/.test(tkl.reasons[0]!));
  assert.equal(keyboardMatch(w("u", "Mechanical keyboard", 90), p).hard, false);
  const ranked = rankKeyboards([w("sw", "Switches", 95), w("b", "Mechanical keyboard", 70, { layout: "75" })], p).map(x => x.w.id);
  assert.deepEqual(ranked, ["b", "sw"]);
});

test("96-98% boards count as full size; wired-only boards fail the wireless pick", () => {
  assert.equal(keyboardMatch(w("a", "Mechanical keyboard", 80, { layout: "96" }), { ...NO_KEYBOARD_PICKS, size: "full" }).hard, false);
  assert.equal(keyboardMatch(w("a", "Mechanical keyboard", 80, { wireless: false }), { ...NO_KEYBOARD_PICKS, wireless: true }).hard, true);
});

test("the wire reads layout and connection from the catalogue's own columns", () => {
  assert.deepEqual(specOf({ balance: "TKL (80%)", core: "Wired (USB-C)" }), { layout: "tkl", wireless: false });
  assert.deepEqual(specOf({ balance: "75%", core: "Wireless (2.4 GHz, Bluetooth) + wired" }), { layout: "75", wireless: true });
  assert.deepEqual(specOf({ balance: null, core: null }), { layout: null, wireless: null });
  const x = keyboardWire({ id: "k", category: "Rapid trigger keyboard", balance: "60%", core: "Wired", opinions: [
    { tags: ["good rapid trigger"], sentiment: "positive" }, { tags: ["good rapid trigger", "chatter"], sentiment: "mixed" }, { tags: [], sentiment: "positive" }] });
  assert.equal(x.layout, "60");
  assert.deepEqual(x.s.rapid, [75, 1]);
  assert.ok(x.loved != null && x.loved > 50);
});
