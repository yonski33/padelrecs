"use client";
// The v4 catalogue (owner handoff "pickleballrecs-handoff 2", design 02 "Paddles catalog", 2026-12-04), PickleballRecs only
// (lib/thread/sites.ts V4_SITES): the title with a Sort switch, a Filters card on the left (Brand, Players pick it for, Shape,
// Price) and a grid of cards (photo, brand, name, one line, the top vote pill, % loved with the opinions bar, the price and
// the Amazon link). Everything runs in the browser on the rows the server sent (instant filters rule): the same list state
// as the other catalogues (useRacketList: search from ?q=, kept Shape/Feel/Brand filters, the shared quick match picks).
import { useMemo, useState } from "react";
import { type ThreadRow } from "../ui";
import { th } from "../../../lib/thread/look";
import { oneShape } from "../../../lib/thread/shape";
import { W } from "../../../lib/thread/words";
import { niche } from "../../../lib/niche";
import { useRacketList, named, opinions, plural } from "./padel-list";

import type { V4Shop } from "../row-links";
type Mode = "loved" | "opinions" | "price" | "match";
const STEP = 24, TOP_BRANDS = 6;
/** The shape group's title: ClimbingRecs' "shape" is the product category (shoe, harness ...). */
const SHAPE_TITLE = niche.id === "climbing" ? "Category" : "Shape";
const PRICES: [string, (n: number) => boolean][] = [["Under $120", n => n < 120], ["$120–$160", n => n >= 120 && n <= 160], ["Over $160", n => n > 160]];
const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
/** The pill's short word for the "Players pick it for" filter: "Lots of spin · 12 players" → "Spin", "Most picked for
 *  control · 9 players" → "Control", "Big sweet spot" → "Sweet spot", "Easy on the arm" → "Arm comfort". */
export function pickWord(pill: string | undefined): string | null {
  if (!pill) return null;
  const t = pill.split(" · ")[0]!.replace(/^Most picked for /, "").replace(/^(a|an) /, "");
  const w = t === "Lots of spin" ? "spin" : t === "Big sweet spot" || t === "big sweet spot" ? "sweet spot" : t === "Easy on the arm" || t === "arm comfort" ? "arm comfort" : t;
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function Check({ on, label, n, onClick }: { on: boolean; label: string; n: number; onClick: () => void }) {
  return <button type="button" className="v4c-ck" aria-pressed={on} onClick={onClick}><span className="b" aria-hidden="true">{on ? "✓" : ""}</span><span className="t">{label}</span><span className="n">{n}</span></button>;
}

export function V4Catalog({ rows, pills, added, curated, shops }: { rows: ThreadRow[]; pills: Record<string, string>; added: Record<string, string>; curated: string[]; shops: Record<string, V4Shop> }) {
  const l = useRacketList({ rows, curated, added, search: true, home: true }), { pool, pass, test, f, toggle, chips, pcts, older, setOlder, olderN, words } = l;
  const [mode, setMode] = useState<Mode | null>(null), [picks, setPicks] = useState<string[]>([]), [price, setPrice] = useState<string | null>(null);
  const [n, setN] = useState(STEP), [allBrands, setAllBrands] = useState(false), [allPicks, setAllPicks] = useState(false), [open, setOpen] = useState(false);
  const pickOf = useMemo(() => new Map(rows.map(r => [r.id, pickWord(pills[r.id])])), [rows, pills]);
  const usdOf = (r: ThreadRow) => shops[r.id]?.usd ?? null;
  const priceOk = (r: ThreadRow, skip = false) => { if (skip || !price) return true; const u = usdOf(r), t = PRICES.find(p => p[0] === price); return u != null && !!t && t[1](u); };
  const pickOk = (r: ThreadRow, skip = false) => skip || !picks.length || picks.includes(pickOf.get(r.id) ?? "");
  // A quick match pick (shared with the home) sorts by it until another sort is chosen.
  const by: Mode = mode ?? (pcts ? "match" : "loved");
  const list = useMemo(() => {
    const out = pool.filter(r => pass(r) && pickOk(r) && priceOk(r));
    return out.sort((a, b) => by === "price" ? (usdOf(a) ?? 1e9) - (usdOf(b) ?? 1e9) || b.pos - a.pos
      : by === "opinions" ? opinions(b) - opinions(a) || b.pos - a.pos
      : by === "match" && pcts ? (pcts.get(b.id) ?? -1) - (pcts.get(a.id) ?? -1)
      : b.pos - a.pos || opinions(b) - opinions(a));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, f, l.q, picks, price, by, pcts, shops]);
  const reset = () => { setN(STEP); };
  // Counts, as the mock: each option's paddles under every other filter.
  const brandOpts = useMemo(() => { const c = new Map<string, number>();
    for (const r of pool) if (pass(r, "brand") && pickOk(r) && priceOk(r) && r.brand) c.set(r.brand, (c.get(r.brand) ?? 0) + 1);
    for (const b of f.brand ?? []) if (!c.has(b)) c.set(b, 0);
    return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, f, l.q, picks, price]);
  const pickOpts = useMemo(() => { const c = new Map<string, number>();
    for (const r of pool) { const w = pickOf.get(r.id); if (w && pass(r) && priceOk(r)) c.set(w, (c.get(w) ?? 0) + 1); }
    for (const p of picks) if (!c.has(p)) c.set(p, 0);
    return [...c].sort((a, b) => b[1] - a[1]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, f, l.q, price, picks, pickOf]);
  const shapeOpts = useMemo(() => { const c = new Map<string, number>();
    for (const r of pool) { const s = oneShape(r.shape); if (s && pass(r, "shape") && pickOk(r) && priceOk(r)) c.set(s, (c.get(s) ?? 0) + 1); }
    for (const s of f.shape ?? []) if (!c.has(s)) c.set(s, 0);
    return [...c].sort((a, b) => b[1] - a[1]).slice(0, 6);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, f, l.q, picks, price]);
  const anyPrice = rows.some(r => usdOf(r) != null);
  const any = chips.length > 0 || picks.length > 0 || !!price || words.length > 0;
  const clearAll = () => { l.clearAll(); setPicks([]); setPrice(null); reset(); };
  const brands = allBrands ? brandOpts : brandOpts.filter(([b], i) => i < TOP_BRANDS || f.brand?.includes(b));
  const sorts: [Mode, string][] = [...(pcts ? [["match", "Your match"] as [Mode, string]] : []), ["loved", "Most loved"], ["opinions", "Most opinions"], ...(anyPrice ? [["price", "Price"] as [Mode, string]] : [])];
  const active = [...chips.map(c => ({ key: `${c.k}:${c.v}`, label: c.v, off: () => toggle(c.k, c.v) })),
    ...picks.map(p => ({ key: `pick:${p}`, label: p, off: () => setPicks(x => x.filter(y => y !== p)) })),
    ...(price ? [{ key: "price", label: price, off: () => setPrice(null) }] : [])];

  return <main className="th-main v4c">
    <section className="v4c-top">
      <div className="v4c-title"><h1>{`All ${W.items}`}</h1><span>{`Every ${W.item} ${W.people} have reviewed, with how they feel about it.`}</span></div>
      <div className="v4c-sort"><span>Sort</span>
        <div className="v4c-seg" role="group" aria-label={`Sort ${W.items}`}>{sorts.map(([k, t]) =>
          <button key={k} type="button" aria-pressed={by === k} onClick={() => { setMode(k); reset(); }}>{t}</button>)}</div></div>
    </section>
    <div className="v4c-cols">
      <aside className={`v4c-f${open ? " open" : ""}`} aria-label="Filters">
        <div className="v4c-fh"><button type="button" className="v4c-ft" aria-expanded={open} onClick={() => setOpen(o => !o)}>Filters{active.length > 0 && <small>{active.length}</small>}<i aria-hidden="true">{open ? "▴" : "▾"}</i></button>
          {any && <button type="button" className="v4c-clear" onClick={clearAll}>Clear all</button>}</div>
        {brandOpts.length > 0 && <div className="v4c-fg"><span className="v4c-fgh">Brand</span>
          {brands.map(([b, c]) => <Check key={b} on={!!f.brand?.includes(b)} label={b} n={c} onClick={() => { toggle("brand", b); reset(); }}/>)}
          {brandOpts.length > TOP_BRANDS && <button type="button" className="v4c-more" onClick={() => setAllBrands(x => !x)}>{allBrands ? "Show fewer" : `+ ${brandOpts.length - TOP_BRANDS} more`}</button>}</div>}
        {pickOpts.length > 0 && <div className="v4c-fg"><span className="v4c-fgh">{`${W.People} pick it for`}</span>
          {(allPicks ? pickOpts : pickOpts.filter(([p], i) => i < TOP_BRANDS || picks.includes(p))).map(([p, c]) => <Check key={p} on={picks.includes(p)} label={p} n={c} onClick={() => { setPicks(x => x.includes(p) ? x.filter(y => y !== p) : [...x, p]); reset(); }}/>)}
          {pickOpts.length > TOP_BRANDS && <button type="button" className="v4c-more" onClick={() => setAllPicks(x => !x)}>{allPicks ? "Show fewer" : `+ ${pickOpts.length - TOP_BRANDS} more`}</button>}</div>}
        {shapeOpts.length > 0 && <div className="v4c-fg"><span className="v4c-fgh">{SHAPE_TITLE}</span>
          {shapeOpts.map(([s, c]) => <Check key={s} on={!!f.shape?.includes(s)} label={s} n={c} onClick={() => { toggle("shape", s); reset(); }}/>)}</div>}
        {anyPrice && <div className="v4c-fg"><span className="v4c-fgh">Price</span>
          <div className="v4c-pr">{PRICES.map(([t]) => <button key={t} type="button" aria-pressed={price === t} onClick={() => { setPrice(p => p === t ? null : t); reset(); }}>{t}</button>)}</div></div>}
      </aside>
      <div className="v4c-main">
        {/* The page's own search (owner 2026-12-05, in place of the header's): types filter the cards below as you go. */}
        <form className="v4c-search" role="search" onSubmit={e => e.preventDefault()}>
          <input type="search" value={l.q} onChange={e => { l.setQ(e.target.value); reset(); }} placeholder={`Search ${pool.length} ${W.items}`} aria-label={`Search ${W.items}`} autoComplete="off" enterKeyHint="search"/>
          {l.q && <button type="button" className="x" aria-label="Clear search" onClick={() => { l.setQ(""); reset(); }}>×</button>}
        </form>
        <div className="v4c-count"><span>{plural(list.length, W.item, W.items)}</span>
          {active.map(a => <button key={a.key} type="button" className="v4c-chip" onClick={() => { a.off(); reset(); }}>{a.label} <span aria-hidden="true">×</span><span className="sr">{`Remove ${a.label}`}</span></button>)}</div>
        {list.length > 0 ? <div className="v4c-grid">{list.slice(0, n).map(r => <Card key={r.id} r={r} pill={pills[r.id]} shop={shops[r.id]} match={by === "match" ? pcts?.get(r.id) ?? null : null}/>)}</div>
          : <div className="v4c-none"><strong>{`No ${W.items} match these filters`}</strong><span>Try removing a filter.</span>
            <button type="button" className="v4c-clear" onClick={clearAll}>Clear all filters</button></div>}
        {(list.length > n || (!older && !words.length && olderN > 0)) && <div className="v4c-foot">
          {list.length > n && <button type="button" className="v4c-btn" onClick={() => setN(x => x + STEP)}>{`Show ${Math.min(STEP, list.length - n)} more`}</button>}
          {!older && !words.length && olderN > 0 && <button type="button" className="v4c-old" onClick={() => setOlder(true)}>{`Show older models (${olderN})`}</button>}</div>}
      </div>
    </div>
  </main>;
}

/** One card: photo (shape tag), brand, name, one line, the vote pill, % loved with the bar, then the price and the shop. */
function Card({ r, pill, shop, match }: { r: ThreadRow; pill?: string; shop?: V4Shop; match: number | null }) {
  const o = opinions(r), shape = oneShape(r.shape), brand = r.brand || null;
  const name = brand && named(r).startsWith(`${brand} `) ? named(r).slice(brand.length + 1) : named(r);
  return <div className="v4c-card">
    <a className="v4c-ph" href={th(r.href)} tabIndex={-1} aria-hidden="true">{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : <span className="th-ph"/>}
      {shape && <span className="v4c-tag">{shape}</span>}{match != null && <span className="v4c-m">{`${match}% match`}</span>}</a>
    <div className="v4c-tx">
      {brand && <span className="v4c-br">{brand}</span>}
      <a className="v4c-nm" href={th(r.href)}>{name}</a>
      {(r.line || r.best) && <span className="v4c-ln">{r.line ?? `Best for ${r.best}.`}</span>}
    </div>
    {pill && <span className="v4c-pill">{pill}</span>}
    {o > 0 && <div className="v4c-love"><div className="v4c-lr"><span><strong>{`${Math.round((100 * r.pos) / o)}%`}</strong> loved</span><span className="o">{plural(o, "opinion")}</span></div>
      <div className="v4c-bar" aria-hidden="true">{r.pos > 0 && <i className="p" style={{ flex: r.pos }}/>}{r.mix > 0 && <i className="m" style={{ flex: r.mix }}/>}{r.neg > 0 && <i className="n" style={{ flex: r.neg }}/>}</div></div>}
    {shop && <div className="v4c-buy">{shop.usd != null ? <strong>{money(shop.usd)}</strong> : <span className="q">Check price</span>}
      <a href={shop.url} target="_blank" rel={shop.rel}>{shop.where}</a></div>}
  </div>;
}
