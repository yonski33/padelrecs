// AudioRecs "What they agree on" tagging via Message Batches (owner OK 2026-11-29 "Yes, both"). Copied from the pickleball
// agree62 batch; the schema per request carries the product's own six points. Never prints the key; billing errors stop (exit 3).
//   npx tsx --env-file=.env.local scripts/audio-points-batch.mts <dir> submit [--dry]   -> one batch for <dir>/order.json
//   npx tsx --env-file=.env.local scripts/audio-points-batch.mts <dir> fetch <batchId>   -> <dir>/out-<slug>.json + usage.log
import Anthropic from "@anthropic-ai/sdk";
import { readFile, writeFile, appendFile } from "node:fs/promises";

const [D0, cmd, a] = process.argv.slice(2);
const D = D0!.endsWith("/") ? D0! : `${D0}/`;
const client = new Anthropic(), PROMPT = await readFile(D + "PROMPT.md", "utf8");
const tag = { type: "object", additionalProperties: false, required: ["stance", "evidence"],
  properties: { stance: { type: "string", enum: ["pos", "mix", "neg", "none"] }, evidence: { type: "string" } } };
const schemaFor = (keys: string[]) => ({ type: "object", additionalProperties: false, required: ["reviews"], properties: { reviews: { type: "array", items: {
  type: "object", additionalProperties: false, required: ["id", "tags"], properties: { id: { type: "string" }, tags: {
    type: "object", additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map(k => [k, tag])) } } } } } });
function stopOnBilling(e: unknown): never {
  const m = String((e as Error)?.message ?? e);
  if (/credit balance|billing|insufficient|payment|spend limit/i.test(m)) { console.error("BILLING STOP:", m.slice(0, 200)); process.exit(3); }
  throw e;
}

if (cmd === "submit") {
  const order: string[] = JSON.parse(await readFile(D + "order.json", "utf8"));
  const requests = await Promise.all(order.map(async slug => {
    const inp = JSON.parse(await readFile(`${D}in-${slug}.json`, "utf8"));
    const reviews = inp.reviews.map((r: Record<string, unknown>) => ({ id: r.id, creator: r.creator, stance: r.stance, key_point: r.key_point,
      stood_out: r.stood_out, trade_off: r.trade_off, summary: r.summary, more: r.more }));
    return { custom_id: slug, params: { model: "claude-sonnet-5-5", max_tokens: 16000,
      output_config: { effort: "low", format: { type: "json_schema", schema: schemaFor(inp.points) } },
      system: PROMPT, messages: [{ role: "user", content: JSON.stringify({ product: inp.name, points: inp.points, reviews }) }] } };
  }));
  if (process.argv.includes("--dry")) {
    const ch = requests.reduce((s, r) => s + JSON.stringify(r).length, 0);
    console.log(`${requests.length} requests, at most ~$${(ch / 3.5 / 1e6 + requests.length * 6000 * 5 / 1e6).toFixed(2)}`); process.exit(0);
  }
  const batch = await client.messages.batches.create({ requests } as never).catch(stopOnBilling);
  console.log("BATCH", batch.id, requests.length);
} else if (cmd === "fetch") {
  let bt = await client.messages.batches.retrieve(a!).catch(stopOnBilling);
  while (bt.processing_status !== "ended") { await new Promise(r => setTimeout(r, 30_000)); bt = await client.messages.batches.retrieve(a!).catch(stopOnBilling); }
  let inT = 0, outT = 0, ok = 0; const bad: string[] = [];
  for await (const r of await client.messages.batches.results(a!)) {
    if (r.result.type !== "succeeded") { bad.push(`${r.custom_id}:${r.result.type}:${JSON.stringify((r.result as { error?: unknown }).error ?? "").slice(0, 160)}`); continue; }
    const m = r.result.message; inT += m.usage.input_tokens; outT += m.usage.output_tokens;
    const text = m.content.filter(c => c.type === "text").map(c => (c as { text: string }).text).join("");
    try { await writeFile(`${D}out-${r.custom_id}.json`, JSON.stringify({ slug: r.custom_id, ...JSON.parse(text) }, null, 1)); ok++; }
    catch { bad.push(`${r.custom_id}:parse:${m.stop_reason}`); }
  }
  const line = `${a} ok=${ok} bad=${bad.length} in=${inT} out=${outT} cost=$${((inT * 2 + outT * 10) / 1e6 / 2).toFixed(3)} (batch 50%)`;
  await appendFile(D + "usage.log", line + "\n"); console.log(line);
  if (bad.length) console.log("BAD", bad.join(" | "));
  if (bad.some(x => /credit|billing/i.test(x))) process.exit(3);
}
