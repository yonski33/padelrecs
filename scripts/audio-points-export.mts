// AudioRecs v13 "What they agree on" export (owner OK 2026-11-29): every audio product with 5+ live creator reviews, its
// kind's six points (lib/thread/traits.ts audioCreatorGroupsFor) and its reviews' stored text. Read only.
//   NICHE=audio npx tsx --conditions=react-server --env-file=.env.local scripts/audio-points-export.mts <out dir>
import { writeFile } from "node:fs/promises";
import { audioContext } from "../app/audio/context";
import { audioCreatorGroupsFor } from "../lib/thread/traits";
import { connect } from "./connection";
const OUT = process.argv[2]!;
const ctx = await audioContext(), { client } = connect();
const rows = await client.unsafe(`select racket_id, id, creator, stance, key_point, stood_out, trade_off, summary, summary_more from audiorecs.creator_reviews where status = 'live'`);
const by = new Map<string, any[]>(); for (const r of rows) { const l = by.get(r.racket_id) ?? []; l.push(r); by.set(r.racket_id, l); }
const order: string[] = [];
for (const r of ctx.data.listed) {
  const rs = by.get(r.id) ?? []; if (rs.length < 5) continue;
  const w = ctx.wire.get(r.id)!, points = audioCreatorGroupsFor(w).map(g => g.key);
  await writeFile(`${OUT}/in-${r.slug}.json`, JSON.stringify({ slug: r.slug, name: r.name, kind: w.kind, wireless: w.wireless, anc: w.anc, points,
    reviews: rs.map(x => ({ id: x.id, creator: x.creator, stance: x.stance, key_point: x.key_point, stood_out: x.stood_out, trade_off: x.trade_off,
      summary: x.summary, more: x.summary_more })) }, null, 1));
  order.push(r.slug);
}
await writeFile(`${OUT}/order.json`, JSON.stringify(order));
console.log(order.length, "products,", order.reduce((a, s) => a + (by.get(ctx.data.listed.find(x => x.slug === s)!.id)?.length ?? 0), 0), "reviews");
await client.end(); process.exit(0);
