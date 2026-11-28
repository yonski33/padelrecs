// AudioRecs row sentences for "The short version" (owner OK 2026-11-29 "Yes, both"), the pickleball/padel/skin rowsent pass
// for audio: one sentence per graded row (lib/thread/agree-grade.ts reviewerGrade), written then checked through Message
// Batches, then code checks (sentenceProblem, OVERLAP_WORDS.audio). Never prints the key; billing errors stop (exit 3).
//   npx tsx --env-file=.env.local scripts/audio-rows-batch.mts <dir> write|check [--dry]
//   npx tsx --env-file=.env.local scripts/audio-rows-batch.mts <dir> fetch write|check <batchId>
//   npx tsx scripts/audio-rows-batch.mts <dir> apply [--write]      -> db/creators/review-points.json (audio) sentence + mark
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, writeFileSync, existsSync, appendFileSync } from "node:fs";
import { reviewerGrade, sentenceProblem, OVERLAP_WORDS, COVER_MIN } from "../lib/thread/agree-grade";

const [D0, cmd, a, b] = process.argv.slice(2);
const D = D0!.endsWith("/") ? D0! : `${D0}/`, P = "db/creators/review-points.json";
const RULES = `Rules for every sentence:
- One full, natural sentence with a verb, 12 to 24 words, plain and casual, about what the reviews say on this point, e.g.
  "Comfortable for long sessions thanks to soft velour pads, though a few find the clamp firm at first."
- Do not start the sentence with "Reviewers", "Most reviewers", "Many reviewers" or similar: start with the finding.
- Use only what the evidence says. No new facts, numbers or comparisons. Mention another product only if several evidence phrases make that comparison.
- Match the grade: Great = nearly all positive; Good = mostly positive, mention a real catch only if the evidence has one; Mixed = say what splits people; Weak = mostly negative.
- Stay on this row's point only. Never talk about another row's point (the other rows are listed).
- Never use: praise, praised, verdict, we, us, our, best, perfect, game-changer. No em dashes or en dashes. No prices or money. Do not name the product or the brand.
- mark: one short phrase (2 to 6 words) copied word for word from one evidence phrase AND appearing word for word in your sentence; or "" if none fits naturally.`;
const SYSTEM = `You write the one-line summary for each rated point ("row") of a headphone, IEM or earbud page's short version on a review aggregator. Input: the rows, each with its label, grade word, split of good/mixed/poor reviews and the evidence phrases (each tagged pos/mix/neg) taken from reviewer summaries.
Write one sentence per row (same keys, same order). Set "also" to "".
${RULES}`;
const CHECK = `You check one-line row summaries on a headphone, IEM or earbud page of a review aggregator against their evidence. For each row: is the sentence supported by the evidence, does its tone match the grade, does it stay on its own point, is it natural English with a verb, and does it follow the rules? If it is fine, return it unchanged with ok=true. If not, return a corrected sentence (and mark) with ok=false and a short note. Return "also" as "".
${RULES}`;
const rowItem = { type: "object", additionalProperties: false, required: ["key", "sentence", "mark"], properties: { key: { type: "string" }, sentence: { type: "string" }, mark: { type: "string" } } };
const schema = { type: "object", additionalProperties: false, required: ["rows", "also"], properties: { rows: { type: "array", items: rowItem }, also: { type: "string" } } };
const cschema = { type: "object", additionalProperties: false, required: ["rows", "also"], properties: {
  rows: { type: "array", items: { type: "object", additionalProperties: false, required: ["key", "ok", "sentence", "mark", "note"],
    properties: { key: { type: "string" }, ok: { type: "boolean" }, sentence: { type: "string" }, mark: { type: "string" }, note: { type: "string" } } } },
  also: { type: "string" } } };
function stop(e: unknown): never {
  const m = String((e as Error)?.message ?? e);
  if (/credit balance|billing|insufficient|payment|spend limit/i.test(m)) { console.error("BILLING STOP:", m.slice(0, 200)); process.exit(3); }
  throw e;
}
type Pt = { key: string; label: string; line: string; reviews: { review_id: string; stance: "pos" | "mix" | "neg"; evidence: string }[]; sentence?: string; mark?: string };
const data = JSON.parse(readFileSync(P, "utf8")), audio: Record<string, { points: Pt[] }> = data.audio ?? {};
/** The rows the page shows: graded (3+ covering reviews). */
const rowsOf = (pts: Pt[]) => pts.flatMap(p => {
  const split = { pos: p.reviews.filter(x => x.stance === "pos").length, mix: p.reviews.filter(x => x.stance === "mix").length, neg: p.reviews.filter(x => x.stance === "neg").length };
  const g = reviewerGrade(split); return g ? [{ p, split, g }] : []; });
const OPENS_WITH_WHO = /^(most |nearly (every|all) |almost all |many |several |a few |some )?reviewers?\b/i;

if (cmd === "write" || cmd === "check") {
  const prev = cmd === "check" ? JSON.parse(readFileSync(`${D}out-write.json`, "utf8")) : {};
  const requests = Object.entries(audio).filter(([slug, v]) => rowsOf(v.points).length && (cmd === "write" || prev[slug])).map(([slug, v]) => {
    const rows = rowsOf(v.points).map(({ p, split, g }) => ({ key: p.key, label: p.label, grade: g.word, split,
      evidence: p.reviews.map(x => ({ stance: x.stance, text: x.evidence })) }));
    const content = cmd === "write" ? { rows, themes: {} } : { rows: rows.map(r => { const y = prev[slug].rows.find((z: any) => z.key === r.key);
      return { ...r, sentence: y?.sentence ?? "", mark: y?.mark ?? "" }; }), themes: {}, also: "" };
    return { custom_id: slug.slice(0, 64), params: { model: "claude-sonnet-5-5", max_tokens: 3000,
      output_config: { effort: "low", format: { type: "json_schema", schema: cmd === "write" ? schema : cschema } },
      system: cmd === "write" ? SYSTEM : CHECK, messages: [{ role: "user", content: JSON.stringify(content) }] } };
  });
  if (process.argv.includes("--dry")) { console.log(`${cmd}: ${requests.length} requests, ~${requests.reduce((s, r) => s + JSON.stringify(r).length, 0)} chars`); process.exit(0); }
  const batch = await new Anthropic().messages.batches.create({ requests } as never).catch(stop);
  console.log("BATCH", cmd, batch.id, requests.length);
} else if (cmd === "fetch") {
  const c = new Anthropic();
  let bt = await c.messages.batches.retrieve(b!).catch(stop);
  while (bt.processing_status !== "ended") { await new Promise(r => setTimeout(r, 20_000)); bt = await c.messages.batches.retrieve(b!).catch(stop); }
  const out: Record<string, unknown> = {}; let inT = 0, outT = 0; const bad: string[] = [];
  for await (const r of await c.messages.batches.results(b!)) {
    if (r.result.type !== "succeeded") { bad.push(`${r.custom_id}:${r.result.type}`); continue; }
    const m = r.result.message; inT += m.usage.input_tokens; outT += m.usage.output_tokens;
    try { out[r.custom_id] = JSON.parse(m.content.filter(x => x.type === "text").map(x => (x as { text: string }).text).join("")); } catch { bad.push(`${r.custom_id}:parse`); }
  }
  writeFileSync(`${D}out-${a}.json`, JSON.stringify(out, null, 1));
  const line = `${a} ${b} ok=${Object.keys(out).length} bad=${bad.length} in=${inT} out=${outT} cost=$${((inT * 2 + outT * 10) / 1e6 / 2).toFixed(3)} (batch 50%)`;
  appendFileSync(`${D}usage.log`, line + "\n"); console.log(line); if (bad.length) console.log("BAD", bad.join(" | "));
  if (bad.some(x => /credit|billing/i.test(x))) process.exit(3);
} else if (cmd === "apply") {
  const out = JSON.parse(readFileSync(`${D}${existsSync(`${D}out-check.json`) ? "out-check" : "out-write"}.json`, "utf8"));
  const W = OVERLAP_WORDS.audio!; let ok = 0, fail = 0, fixed = 0; const fails: string[] = [];
  for (const [slug, v] of Object.entries(audio)) {
    const o = out[slug.slice(0, 64)]; if (!o) continue;
    const keys = rowsOf(v.points).map(x => x.p.key);
    for (const p of v.points) {
      const r = o.rows.find((x: any) => x.key === p.key); if (!r) continue;
      if (r.ok === false) fixed++;
      let mark = (r.mark ?? "").trim();
      if (mark) { const i = r.sentence.toLowerCase().indexOf(mark.toLowerCase()); mark = i >= 0 ? r.sentence.slice(i, i + mark.length) : ""; }
      const others = keys.filter(k => k !== p.key).map(k => W[k]).filter((x): x is RegExp => !!x);
      // A battery row may say "with noise cancelling on" (runtime context, not the noise cancelling row's point).
      const forOverlap = p.key === "battery" ? r.sentence.replace(/\b(with|when) (the )?(ANC|noise cancelling|noise cancellation) (is )?(on|switched on|turned on|enabled|active)\b/gi, "") : r.sentence;
      const e = OPENS_WITH_WHO.test(r.sentence.trim()) ? "opens with who said it"
        : sentenceProblem(r.sentence, mark, []) ?? (others.some(re => re.test(forOverlap)) ? "names another row's point" : null);
      if (e) { fail++; fails.push(`${slug} · ${p.label}: ${e} · ${r.sentence}`); delete p.sentence; delete p.mark; continue; }
      ok++; p.sentence = r.sentence.trim(); if (mark) p.mark = mark; else delete p.mark;
    }
  }
  console.log(`sentences ok ${ok}, failed ${fail}, changed by the checker ${fixed} (rows need ${COVER_MIN}+ covering reviews)`);
  for (const f of fails.slice(0, 40)) console.log("  " + f);
  if (process.argv.includes("--write")) { writeFileSync(P, JSON.stringify(data, null, 1) + "\n"); console.log("written"); }
}
