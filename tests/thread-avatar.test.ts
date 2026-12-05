import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarOf, avatarBg, AV_TONES } from "../lib/thread/avatar";

test("discussion avatars: two initials, one letter-pair for one word, a stable tone", () => {
  assert.equal(avatarOf("Gali A").init, "GA");
  assert.equal(avatarOf("vibora_tuesdays").init, "VT");
  assert.equal(avatarOf("lobmaster").init, "LO");
  assert.equal(avatarOf("!!").init, "?");
  assert.equal(avatarOf("Marta").bg, avatarOf("marta").bg);
  assert.ok((AV_TONES as readonly string[]).includes(avatarOf("Marta").bg));
  assert.deepEqual(avatarOf("Marta").style, { background: avatarOf("Marta").bg, color: "#fff" });
});

test("avatar tones: twelve distinct tones, each keeps white initials readable (WCAG 4.5:1)", () => {
  assert.equal(new Set(AV_TONES).size, 12);
  const lin = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  for (const hex of AV_TONES) {
    const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16)));
    const L = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    assert.ok(1.05 / (L + 0.05) >= 4.5, `${hex} is too light for white text`);
  }
});

test("a reply never shares its parent's tone; the same name keeps its own", () => {
  const names = Array.from({ length: 300 }, (_, i) => `user${i}`);
  let clashes = 0;
  for (const a of names) for (const b of names.slice(0, 40)) {
    if (a === b) continue;
    if (avatarBg(a) === avatarBg(b)) clashes++;
    assert.notEqual(avatarBg(a, b), avatarBg(b), `${a} replying to ${b}`);
  }
  assert.ok(clashes > 0, "the sample should include same-tone pairs");
  assert.equal(avatarBg("Phil", "phil"), avatarBg("Phil"));
});

test("thread tones: the first twelve people in a thread all get different colours, same name same colour", async () => {
  const { threadTones } = await import("../lib/thread/avatar");
  const names = ["DennisCoach", "DevonR", "toast_at_7am", "givemethekitchen", "dennisCoach", ...Array.from({ length: 8 }, (_, i) => `p${i}`)];
  const t = threadTones(names);
  assert.equal(t.size, 12);
  assert.equal(new Set(t.values()).size, 12);
  assert.equal(t.get("denniscoach"), threadTones(["DennisCoach"]).get("denniscoach"));
});
