import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blogDomainVerdict, hostOf, vettedSchemas } from "../lib/blog-domains";

// Vetted blog domains per site (db/allowed-blog-domains.json, owner 2026-11-28); the importer refuses any other blog domain.
const allowed = JSON.parse(readFileSync("db/allowed-blog-domains.json", "utf8")) as Record<string, string[] | string>;
const banned = JSON.parse(readFileSync("db/banned-domains.json", "utf8")) as Record<string, string[] | string>;
const schemas = JSON.parse(readFileSync("deployment/targets.json", "utf8")).nicheSchemas as Record<string, string>;
// Expert-list outlets that were not in the 2026-11-28 vetting; they wait for the owner's call. Never add to this list: vet a new
// outlet and put its domain in db/allowed-blog-domains.json (or db/banned-domains.json).
const EXPERT_PENDING = new Set(["laptoprecs:businessinsider.com", "laptoprecs:clubic.com", "laptoprecs:digitalcameraworld.com", "laptoprecs:musicradar.com",
  "laptoprecs:pcgamesn.com", "pickleballrecs:pickleballscience.org", "pickleballrecs:thedinkpickleball.com"]);

test("no domain is both vetted and banned on a site", () => {
  for (const [s, list] of Object.entries(allowed)) {
    if (s.startsWith("_") || !Array.isArray(list)) continue;
    const ban = new Set((banned[s] as string[] | undefined) ?? []);
    assert.deepEqual(list.filter(d => ban.has(d)), [], s);
    assert.equal(new Set(list).size, list.length, `${s}: no duplicates`);
  }
});

test("the verdict: vetted hosts and their subdomains pass, banned and unknown ones do not", () => {
  assert.equal(blogDomainVerdict("pickleballrecs", "https://www.pickleheads.com/pickleball-gear/x"), "allowed");
  assert.equal(blogDomainVerdict("pickleballrecs", "https://www.pickletip.com/x/"), "banned");
  assert.equal(blogDomainVerdict("pickleballrecs", "https://brand-new-paddle-blog.com/review"), "unvetted");
  assert.equal(blogDomainVerdict("skinrecs", "https://newsletter.skincarestacy.com/p/a"), "banned");
  assert.equal(blogDomainVerdict("coffeerecs", "https://any-coffee-blog.com/x"), "unchecked");
  assert.equal(hostOf("not a url"), null);
  assert.ok(vettedSchemas().includes("laptoprecs"));
});

test("every expert-list outlet that isn't YouTube is vetted for its site", () => {
  const lists = JSON.parse(readFileSync("db/creators/expert-lists.json", "utf8")) as Record<string, { lists: Record<string, { url: string; platform?: string }> }>;
  const unvetted: string[] = [];
  for (const [site, v] of Object.entries(lists)) {
    const schema = schemas[site]!;
    for (const l of Object.values(v.lists)) {
      if (l.platform === "youtube" || /youtube\.com|youtu\.be/.test(l.url)) continue;
      const verdict = blogDomainVerdict(schema, l.url);
      assert.notEqual(verdict, "banned", `${site}: banned outlet ${l.url}`);
      if (verdict === "unvetted" && !EXPERT_PENDING.has(`${schema}:${hostOf(l.url)}`)) unvetted.push(`${schema}:${hostOf(l.url)}`);
    }
  }
  assert.deepEqual([...new Set(unvetted)], []);
});
