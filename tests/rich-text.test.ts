// Community post formatting (owner 2026-12-05, Reddit-style editor): the markers the toolbar types, parsed to data (never HTML).
import { test } from "node:test";
import assert from "node:assert/strict";
import { blocks, inline, plainText } from "../lib/thread/rich";

test("inline markers: bold, italic, strike, links", () => {
  assert.deepEqual(inline("a **b** c"), [{ t: "text", v: "a " }, { t: "b", kids: [{ t: "text", v: "b" }] }, { t: "text", v: " c" }]);
  assert.deepEqual(inline("*it* and ~~gone~~").map(x => x.t), ["i", "text", "s"]);
  assert.deepEqual(inline("[site](https://example.com/x)"), [{ t: "a", href: "https://example.com/x", kids: [{ t: "text", v: "site" }] }]);
});

test("only web addresses become links; stray stars stay text", () => {
  assert.deepEqual(inline("[x](javascript:alert(1))").map(x => x.t), ["text"]);
  assert.deepEqual(inline("5 * 3 = 15"), [{ t: "text", v: "5 * 3 = 15" }]);
  assert.deepEqual(inline("snake_case_name"), [{ t: "text", v: "snake_case_name" }]);
});

test("lists, quotes, and old posts as one paragraph per line", () => {
  assert.deepEqual(blocks("- one\n- two\n1. a\n2. b\n> said").map(b => b.t), ["ul", "ol", "q"]);
  assert.deepEqual(blocks("Line one\nLine two\n\nLine three").map(b => b.t), ["p", "p", "p"]);
});

test("plain text drops the markers", () => {
  assert.equal(plainText("**Great** for *spin*, see [this](https://a.b)\n- soft\n- light"), "Great for spin, see this\n\nsoft, light");
});
