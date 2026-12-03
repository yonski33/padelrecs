// CameraRecs' quick match (lib/camera-match.ts) and its inputs (lib/camera-wire.ts): plain objects in, so the rules are pinned.
import test from "node:test";
import assert from "node:assert/strict";
import { cameraMatch, rankCameras, NO_CAMERA_PICKS, type CameraWire } from "../lib/camera-match";
import { cameraWire, specOf, sensorOf } from "../lib/camera-wire";

const w = (id: string, category: string, loved: number, more: Partial<CameraWire> = {}): CameraWire =>
  ({ id, category, sensor: null, fixed: null, loved, n: 20, s: {}, ...more });

test("no picks: the loved score", () => {
  assert.equal(cameraMatch(w("a", "Mirrorless", 80), NO_CAMERA_PICKS).pct, 80);
});

test("wildlife and sports lifts a mirrorless body over an equally loved compact", () => {
  const p = { ...NO_CAMERA_PICKS, use: "action" as const };
  assert.deepEqual(rankCameras([w("compact", "Compact", 80), w("body", "Mirrorless", 80)], p).map(x => x.w.id), ["body", "compact"]);
});

test("video lifts a vlogging camera", () => {
  const p = { ...NO_CAMERA_PICKS, use: "video" as const };
  assert.deepEqual(rankCameras([w("body", "Mirrorless", 80), w("vlog", "Vlogging", 80)], p).map(x => x.w.id), ["vlog", "body"]);
});

test("a sensor pick: another size is a hard catch, an unknown one is not; full-frame takes medium format", () => {
  const p = { ...NO_CAMERA_PICKS, sensor: "apsc" as const };
  const ff = cameraMatch(w("f", "Mirrorless", 90, { sensor: "ff" }), p);
  assert.ok(ff.hard && ff.pct! <= 54 && /full-frame/.test(ff.reasons[0]!));
  assert.equal(cameraMatch(w("u", "Mirrorless", 90), p).hard, false);
  assert.equal(cameraMatch(w("m", "Mirrorless", 90, { sensor: "medium" }), { ...NO_CAMERA_PICKS, sensor: "ff" }).hard, false);
});

test("swap lenses: a built-in lens is a hard catch, an unknown mount is not", () => {
  const p = { ...NO_CAMERA_PICKS, lenses: true };
  assert.equal(cameraMatch(w("a", "Compact", 80, { fixed: true }), p).hard, true);
  assert.equal(cameraMatch(w("a", "Mirrorless", 80, { fixed: false }), p).hard, false);
  assert.equal(cameraMatch(w("a", "Compact", 80), p).hard, false);
});

test("the wire reads sensor and mount from the catalogue's columns", () => {
  assert.deepEqual(specOf({ balance: "Full-frame", core: "Sony E mount" }), { sensor: "ff", fixed: false });
  assert.deepEqual(specOf({ balance: "1-inch", core: "Fixed 24-200mm F2.8-4.5 (35mm equiv.)" }), { sensor: "1in", fixed: true });
  assert.deepEqual(specOf({ balance: "Dual 1/1.28-inch", core: "Dual 360° lenses, F2" }), { sensor: "small", fixed: true });
  assert.deepEqual(specOf({ balance: null, core: null }), { sensor: null, fixed: null });
  assert.equal(sensorOf({ balance: "APS-C (monochrome)" }), "APS-C");
  const x = cameraWire({ id: "c", category: "Mirrorless", balance: "APS-C", core: "Fujifilm X mount", opinions: [
    { tags: ["fast autofocus"], sentiment: "positive" }, { tags: ["fast autofocus", "overheating"], sentiment: "mixed" }, { tags: [], sentiment: "positive" }] });
  assert.equal(x.sensor, "apsc");
  assert.deepEqual(x.s.af, [83, 2]);
  assert.ok(x.s.reliable && x.s.reliable[0] < 75);
  assert.ok(x.loved != null && x.loved > 50);
});
