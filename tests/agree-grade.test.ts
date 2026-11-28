import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewerGrade, splitText, playersLean, disagreement, lineProblem, COVER_MIN, PLAYERS_MIN } from "../lib/thread/agree-grade";

// What they agree on (owner 2026-11-28): the fixed rules, pinned.
const ARM: [string, string][] = [["very", "Very"], ["somewhat", "Somewhat"], ["not_really", "Not really"]];
const POP: [string, string][] = [["low", "Low"], ["medium", "Medium"], ["high", "High"]];

test("reviewers: only covering reviews count, words from fixed rules", () => {
  assert.equal(reviewerGrade({ pos: 2, mix: 0, neg: 0 }), null, `under ${COVER_MIN} covering: hidden`);
  assert.equal(reviewerGrade({ pos: 4, mix: 1, neg: 0 })!.word, "Great");   // 80% of 5
  assert.equal(reviewerGrade({ pos: 3, mix: 0, neg: 0 })!.word, "Good");    // 100% but only 3 covering: not Great
  assert.equal(reviewerGrade({ pos: 3, mix: 1, neg: 0 })!.word, "Good");    // 75%
  assert.equal(reviewerGrade({ pos: 5, mix: 3, neg: 6 })!.word, "Mixed");   // the Nox AT10 12K's power: no clear lean
  assert.equal(reviewerGrade({ pos: 1, mix: 1, neg: 4 })!.word, "Weak");
  assert.equal(reviewerGrade({ pos: 2, mix: 2, neg: 0 })!.word, "Mixed");   // half is not "most"
  assert.equal(reviewerGrade({ pos: 11, mix: 1, neg: 0 })!.side, "pos");
});

test("the split caption", () => {
  assert.equal(splitText({ pos: 5, mix: 1, neg: 0 }, 16), "6 of 16 reviews cover it · 5 good, 1 mixed");
  assert.equal(splitText({ pos: 1, mix: 1, neg: 2 }, 9), "4 of 9 reviews cover it · 1 good, 1 mixed, 2 poor");
});

test("players: all three options, a lean in words, never one bucket's share", () => {
  assert.equal(playersLean({ very: 5, somewhat: 5, not_really: 5 }, ARM, "very"), null, `under ${PLAYERS_MIN} votes`);
  const arm = playersLean({ very: 26, somewhat: 34, not_really: 19 }, ARM, "very")!;   // the Nox AT10 12K's arm comfort
  assert.deepEqual([arm.side, arm.text, arm.n], ["pos", "Most say very or somewhat", 79]);
  assert.deepEqual(arm.parts.map(x => [x.key, x.tone]), [["very", "pos"], ["somewhat", "mix"], ["not_really", "neg"]]);
  assert.equal(playersLean({ very: 65, somewhat: 26, not_really: 9 }, ARM, "very")!.text, "Most say very");
  assert.equal(playersLean({ very: 5, somewhat: 10, not_really: 30 }, ARM, "very")!.side, "neg");
  assert.equal(playersLean({ very: 30, somewhat: 10, not_really: 30 }, ARM, "very")!.text, "Players are split");
  // A box listed poor-to-good (pop: low, medium, high) still puts "high" first and "medium" in the middle.
  const pop = playersLean({ low: 4, medium: 10, high: 30 }, POP, "high")!;
  assert.deepEqual(pop.parts.map(x => x.key), ["high", "medium", "low"]);
  assert.equal(pop.text, "Most say high");
});

test("disagreement in words, only when the sides differ", () => {
  assert.equal(disagreement("pos", "pos"), null);
  assert.equal(disagreement("mix", "mix"), null);
  assert.equal(disagreement("pos", "mix"), "Reviewers rate it well; players are more split.");
  assert.equal(disagreement("neg", "pos"), "Reviewers find it weak; most players rate it well.");
  assert.equal(disagreement("pos", "neg"), "Reviewers rate it well; most players don't.");
});

test("one-liners: labels and sentences pass, broken fragments fail", () => {
  for (const ok of ["Small sweet spot.", "Calls the sweet spot massive.", "The feel is firm but comfortable.", "It shines in the soft game.",
    "The biggest sweet spot of any elongated paddle tested.", "Wide, tolerant sweet spot."]) assert.equal(lineProblem(ok), null, ok);
  for (const bad of ["The feel firm but comfortable.", "The sweet spot bigger than expected for an elongated paddle.", "On drives, dinks and drops.",
    "With a good sweet spot.", "And not a reset tool.", "so lowercase start.", "No full stop"]) assert.ok(lineProblem(bad), bad);
});

test("every stored one-liner passes the check", () => {
  const d = JSON.parse(readFileSync("db/creators/review-points.json", "utf8")) as Record<string, Record<string, { points: { label: string; line: string }[] }>>;
  const bad = Object.entries(d).flatMap(([site, v]) => Object.entries(v).flatMap(([slug, x]) => x.points.filter(p => lineProblem(p.line)).map(p => `${site} ${slug} ${p.label}: ${p.line}`)));
  assert.deepEqual(bad, []);
});
