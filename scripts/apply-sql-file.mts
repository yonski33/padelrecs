// Apply ONE drizzle/ migration file to the active niche's schema, outside drizzle's tracking (for sites whose later migrations
// were applied by hand, so a full migrate would re-run them). Dry run by default: the statements run in a transaction that is
// rolled back, and the columns they add are checked. --apply commits. --backup <dir> first saves the named tables as JSON.
// Usage: NICHE=pickleball npx tsx --env-file=.env.local scripts/apply-sql-file.mts drizzle/0042_forum_posts.sql [--backup ../backups] [--apply]
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { connect } from "./connection";
import { niche } from "../lib/niche";
import { forSchema } from "../db/migrations";

const [file] = process.argv.slice(2).filter(a => !a.startsWith("--") && !/^\.\.?\//.test(a) || a.endsWith(".sql"));
const apply = process.argv.includes("--apply"), bi = process.argv.indexOf("--backup"), backup = bi > 0 ? process.argv[bi + 1] : null;
if (!file?.endsWith(".sql")) throw new Error("Usage: apply-sql-file.mts <drizzle/NNNN_name.sql> [--backup <dir>] [--apply]");
const schema = niche.schema, statements = (await readFile(file, "utf8")).split("--> statement-breakpoint").map(s => forSchema(s.trim(), schema)).filter(s => s && !/^(--[^\n]*\n?)+$/.test(s));
const { client } = connect();
try {
  if (backup) { await mkdir(backup, { recursive: true });
    for (const t of ["stories", "comments"]) { const rows = await client.unsafe(`select * from "${schema}"."${t}"`);
      const out = `${backup}/${schema}-${t}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`; await writeFile(out, JSON.stringify(rows)); console.log(`backup ${t}: ${rows.length} rows -> ${out}`); } }
  await client.begin(async tx => {
    for (const s of statements) { await tx.unsafe(s); console.log("ok:", s.split("\n").filter(l => !l.startsWith("--")).join(" ").slice(0, 110)); }
    const cols = await tx.unsafe(`select table_name, column_name from information_schema.columns where table_schema = '${schema}' and column_name in ('post_type','solution_id','plays_it') order by 1, 2`);
    console.log("columns now:", cols.map(c => `${c.table_name}.${c.column_name}`).join(", "));
    if (!apply) throw new Error("__dry_run__");
  }).catch(e => { if (String(e?.message) === "__dry_run__") console.log(`DRY RUN on "${schema}": rolled back, nothing changed. Add --apply to commit.`); else throw e; });
  if (apply) console.log(`APPLIED ${file} to "${schema}".`);
} finally { await client.end(); }
