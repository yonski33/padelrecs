"use client";
// PickleballRecs "pop" All paddles: the mock itself (pickleballrecs-handoff prototypes/03-all-paddles.html), its markup and
// class names copied from its render code (sideHTML, mainHTML, rowHTML, tileHTML) and its own stylesheet (pop-ap.css, scoped
// to .pka), filled with the live catalogue. Kept from the owner's rulings: real photos; "How it plays" shows how the votes
// split (not one "% who said" bar); Compare waits for its phase, so the Compare switch and boxes are left out. Filtering and
// sorting are client-side (the instant-filters rule); every row's text is in the HTML.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PopCard } from "../pop-data";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { th } from "../../../lib/thread/look";
import { buzz, reduced } from "./pop-home";

export type ApItem = { c: PopCard; levels: string[]; wants: string[]; badge: string | null; isNew: boolean; current: boolean; priceN: number | null; pick: number; added: number };
type F = { q: string; lv: string; wn: string[]; shape: string[]; brand: string[]; price: string; min: number; ops: number; newOnly: boolean };
const EMPTY: F = { q: "", lv: "", wn: [], shape: [], brand: [], price: "", min: 0, ops: 0, newOnly: false };
const BUCK: [string, string, number, number][] = [["u100", "Under $100", 0, 100], ["100", "$100–150", 100, 150], ["150", "$150–200", 150, 200], ["200", "$200+", 200, 9999]];
const SORTS: [string, string][] = [["picks", "PickleballRecs picks"], ["loved", "Most loved"], ["opinions", "Most opinions"], ["plow", "Price: low to high"], ["new", "Newest"]];
const SHAPES = ["Standard", "Hybrid", "Elongated", "Widebody"];
const PAGE = 24;
const tot = (x: ApItem) => x.c.pos + x.c.mix + x.c.neg;
const pct = (x: ApItem) => { const n = tot(x); return n ? Math.round(100 * x.c.pos / n) : 0; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function Ring({ v }: { v: number }) {
  const d = (213.6 * v / 100).toFixed(1);
  return <span className="ring"><svg viewBox="0 0 100 100" width="54" height="54" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#18181b" strokeWidth="4"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="#f1ece0" strokeWidth="12"/><circle cx="50" cy="50" r="34" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray={`${d} 213.6`} transform="rotate(-90 50 50)"/></svg><b>{`${v}%`}</b></span>;
}
const Vb3 = ({ c }: { c: PopCard }) => <span className="vb3"><i style={{ flex: c.pos, background: "#22c55e" }}/><i style={{ flex: c.mix, background: "#facc15" }}/><i style={{ flex: c.neg, background: "#f87171" }}/></span>;

export function PopAll({ items, total, votes }: { items: ApItem[]; total: number; votes: number }) {
  const [f, setF] = useState<F>(EMPTY), [sortBy, setSort] = useState("picks"), [view, setView] = useState<"list" | "grid">("list");
  const [open, setOpen] = useState<Set<string>>(() => new Set()), [count, setCount] = useState(PAGE), [older, setOlder] = useState(false), [sheet, setSheet] = useState(false);
  const pool = useMemo(() => older ? items : items.filter(x => x.current), [items, older]);
  const brands = useMemo(() => [...new Set(items.map(x => x.c.brand))].sort((a, b) => a.localeCompare(b)), [items]);
  const pass = (x: ApItem, skip?: string) => {
    if (skip !== "q" && f.q && !`${x.c.name} ${x.c.brand}`.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (skip !== "lv" && f.lv && !x.levels.includes(f.lv)) return false;
    if (skip !== "wn" && f.wn.length && !f.wn.some(w => x.wants.includes(w))) return false;
    if (skip !== "shape" && f.shape.length && !f.shape.includes(x.c.shape ?? "")) return false;
    if (skip !== "brand" && f.brand.length && !f.brand.includes(x.c.brand)) return false;
    if (skip !== "price" && f.price) { const b = BUCK.find(k => k[0] === f.price)!; if (x.priceN == null || x.priceN < b[2] || x.priceN >= b[3]) return false; }
    if (skip !== "min" && f.min && pct(x) < f.min) return false;
    if (skip !== "ops" && f.ops && tot(x) < f.ops) return false;
    if (skip !== "new" && f.newOnly && !x.isNew) return false;
    return true; };
  const cnt = (test: (x: ApItem) => boolean, skip: string) => pool.filter(x => pass(x, skip) && test(x)).length;
  const results = pool.filter(x => pass(x)).sort((a, b) => sortBy === "loved" ? pct(b) - pct(a) : sortBy === "opinions" ? tot(b) - tot(a)
    : sortBy === "plow" ? (a.priceN ?? 9999) - (b.priceN ?? 9999) : sortBy === "new" ? b.added - a.added : a.pick - b.pick || b.c.pos - a.c.pos);
  const set = (g: keyof F, v: string | boolean) => { buzz([6]); setCount(PAGE); setF(o => {
    if (g === "shape" || g === "brand" || g === "wn") { const a = o[g]; return { ...o, [g]: a.includes(v as string) ? a.filter(x => x !== v) : [...a, v as string] }; }
    if (g === "newOnly") return { ...o, newOnly: !o.newOnly };
    return { ...o, [g]: o[g] === v ? "" : v }; }); };
  const active: [keyof F, string, string][] = [];
  if (f.q) active.push(["q", "", `“${f.q}”`]); if (f.lv) active.push(["lv", f.lv, f.lv]); f.wn.forEach(v => active.push(["wn", v, v])); f.shape.forEach(v => active.push(["shape", v, v]));
  if (f.price) active.push(["price", f.price, BUCK.find(b => b[0] === f.price)![1]]); if (f.min) active.push(["min", "", `${f.min}%+ loved`]); if (f.ops) active.push(["ops", "", `${f.ops}+ opinions`]);
  f.brand.forEach(v => active.push(["brand", v, v])); if (f.newOnly) active.push(["newOnly", "", "New"]);
  const rm = (g: keyof F, v: string) => { if (g === "q") setF(o => ({ ...o, q: "" })); else if (g === "min") setF(o => ({ ...o, min: 0 })); else if (g === "ops") setF(o => ({ ...o, ops: 0 }));
    else if (g === "newOnly") setF(o => ({ ...o, newOnly: false })); else set(g, v); };
  const clear = () => { buzz([8, 30, 8]); setF(EMPTY); };
  const ck = (g: keyof F, val: string, label: string, n: number) => { const on = Array.isArray(f[g]) ? (f[g] as string[]).includes(val) : g === "newOnly" ? f.newOnly : f[g] === val;
    return <button key={val} type="button" className={`fck${n === 0 && !on ? " zero" : ""}`} aria-pressed={on} onClick={() => set(g, g === "newOnly" ? true : val)}><i aria-hidden="true"/><span>{label}</span><em>{n}</em></button>; };
  const fg = (title: string, inner: React.ReactNode, isOpen: boolean) => <details className="fgp" open={isOpen}><summary>{title}</summary><div className="fgi">{inner}</div></details>;
  // Tiles reflow like the mock (tileFlip): measure, change, glide.
  const tilesRef = useRef<HTMLDivElement>(null), before = useRef<Map<string, DOMRect> | null>(null);
  useLayoutEffect(() => { const b = before.current; if (!b || !tilesRef.current || reduced()) { before.current = null; return; } before.current = null;
    tilesRef.current.querySelectorAll<HTMLElement>(".tile").forEach(el => { const a = b.get(el.dataset.tid!), c = el.getBoundingClientRect(); if (!a) return;
      const dx = a.left - c.left, dy = a.top - c.top; if (dx || dy) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" }); }); });
  const flip = (id: string, tile: boolean) => { const on = !open.has(id); buzz(on ? [5, 22, 5, 22, 10] : [5, 16, 8]);
    if (tile && tilesRef.current) { const m = new Map<string, DOMRect>(); tilesRef.current.querySelectorAll<HTMLElement>(".tile").forEach(el => m.set(el.dataset.tid!, el.getBoundingClientRect())); before.current = m; }
    setOpen(s => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; }); };
  const shown = results.slice(0, count), olderN = items.filter(x => !x.current).length;
  return <VideoProvider><div className={`pka${sheet ? " fopen" : ""}`}>
    <nav className="crumbs" aria-label="Breadcrumb"><a href={th("/")}>Home</a> › <span>All paddles</span></nav>
    <div className="ctop2"><h1>All pickleball <span>paddles</span></h1><p>Every paddle with player opinions. Filter it down, sort it your way, and tap + to see the receipts.</p>
      <div className="counts"><span><b>{total}</b> paddles</span><span><b>{votes.toLocaleString("en-US")}</b> player opinions</span></div></div>
    <div id="grid" className="cat"><aside className="fside" aria-label="Filters">
      <div className="fhead"><b>Filters</b>{active.length > 0 && <button type="button" className="fclear" onClick={clear}>Clear all</button>}</div>
      <label className="fsearch"><span aria-hidden="true">⌕</span><input placeholder="Search name or brand" value={f.q} onChange={e => { setCount(PAGE); setF(o => ({ ...o, q: e.target.value })); }} autoComplete="off"/></label>
      {fg("Your level", ["Beginner", "Intermediate", "Advanced"].map(v => ck("lv", v, v, cnt(x => x.levels.includes(v), "lv"))), true)}
      {fg("What matters most", ["Control", "Balance", "Power", "Spin", "Arm comfort"].map(v => ck("wn", v, v, cnt(x => x.wants.includes(v), "wn"))), true)}
      {fg("Shape", SHAPES.map(v => ck("shape", v, v, cnt(x => x.c.shape === v, "shape"))), true)}
      {fg("Price", <>{BUCK.map(b => ck("price", b[0], b[1], cnt(x => x.priceN != null && x.priceN >= b[2] && x.priceN < b[3], "price")))}<small className="fnote">Paddles without a listed price are hidden when you pick a price.</small></>, true)}
      {fg("Loved by at least", <div className="frange"><input type="range" min={0} max={90} step={5} value={f.min} aria-label="Minimum loved percentage" onChange={e => setF(o => ({ ...o, min: +e.target.value }))}/><b>{f.min ? `${f.min}%` : "Any"}</b></div>, true)}
      {fg("Player opinions", ([[0, "Any"], [100, "100+"], [200, "200+"], [300, "300+"]] as const).map(([v, l]) => <button key={v} type="button" className="fpill" aria-pressed={f.ops === v} onClick={() => setF(o => ({ ...o, ops: v }))}>{l}</button>), false)}
      {fg("Brand", brands.map(v => ck("brand", v, v, cnt(x => x.c.brand === v, "brand"))), false)}
      {fg("More", ck("newOnly", "new", "New this season", cnt(x => x.isNew, "new")), false)}
      <button type="button" className="amz fdone" onClick={() => setSheet(false)}>{`Show ${results.length} paddles`}</button>
    </aside><div id="cmain">
      <div className="cbar"><span className="rc"><b>{results.length}</b>{` of ${pool.length} paddles${active.length ? " match" : ""}`}</span>
        <button type="button" className="mfbtn" onClick={() => setSheet(s => !s)}>{`⚙ Filters${active.length ? ` (${active.length})` : ""}`}</button>
        <label className="csort">Sort <select value={sortBy} onChange={e => setSort(e.target.value)}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <span className="vtog" role="group" aria-label="View"><button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>☰ List</button><button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>▦ Grid</button></span></div>
      {active.length > 0 && <div className="achips">{active.map(([g, v, l]) => <button key={`${g}${v}`} type="button" className="ach" onClick={() => rm(g, v)}>{`${l} ×`}</button>)}<button type="button" className="fclear" onClick={clear}>Clear all</button></div>}
      {results.length ? <>{view === "list"
        ? <div className="rlist catl"><div className="chd"><span className="chc">Pick</span><span/><span>Paddle</span><span>Players</span><span>Price</span><span/></div>
          {results.map((x, k) => <Row key={x.c.id} x={x} on={open.has(`c${x.c.id}`)} hidden={k >= count} flip={() => flip(`c${x.c.id}`, false)}/>)}</div>
        : <div className="tiles" ref={tilesRef}>{results.map((x, k) => <Tile key={x.c.id} x={x} on={open.has(`t${x.c.id}`)} hidden={k >= count} flip={() => flip(`t${x.c.id}`, true)}/>)}</div>}
        <div className="morebtns">{count < results.length && <button type="button" className="pull" onClick={() => setCount(n => n + PAGE)}>{`+ Show ${Math.min(PAGE, results.length - count)} more paddles`}</button>}
          {olderN > 0 && <button type="button" className="oldm" onClick={() => setOlder(o => !o)}>{older ? "Hide older models" : `Show older models (${olderN})`}</button>}</div></>
        : <div className="empty"><b>No paddles match all of that.</b><p>Try removing a filter, or {active.length ? <button type="button" className="fclear" onClick={clear}>clear them all</button> : "search for something else"}.</p></div>}
    </div></div>
    {shown.length === 0 && null}
  </div></VideoProvider>;
}

/** "How it plays", as the mock: "% of players who…" per trait, from the vote boxes (the share giving that answer).
 *  Owner 2026-12-01: copy the mock's bars; which numbers to show is decided later. */
const MOCK_BARS: [string, string, string][] = [["Spin", "spin", "Lots"], ["Power", "plays_like", "Power"], ["Control", "plays_like", "Control"],
  ["Sweet spot", "sweet_spot", "Big"], ["Arm comfort", "arm", "Very"]];
function Bars({ c }: { c: PopCard }) {
  const rows = MOCK_BARS.flatMap(([label, key, ans]) => { const p = c.plays.find(x => x.key === key); if (!p) return [];
    const t = p.opts.reduce((s, o) => s + o.count, 0), n = p.opts.find(o => o.label === ans)?.count ?? 0;
    return t ? [{ label, pct: Math.round(100 * n / t) }] : []; });
  if (!rows.length) return null;
  return <div className="cbars"><b>HOW IT PLAYS <small>% of players who…</small></b>
    {rows.map(r => <div key={r.label} className="pl"><span>{r.label}</span><span className="bar"><i style={{ width: `${r.pct}%` }}/></span><em>{r.pct}%</em></div>)}</div>;
}
function Vids({ c }: { c: PopCard }) {
  const play = usePlay();
  return <div className="cvids"><b>WHAT YOUTUBERS SAID <small>{c.videos.length ? "tap to watch here" : ""}</small></b>
    {c.videos.length ? c.videos.map(v => { const clip = clipOf({ kind: v.kind, url: v.url, video: v.video, creator: v.who, noEmbed: v.noEmbed });
      return <a key={v.id} className="vid" href={v.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}><span className="pl2">▶</span><span><strong>{v.who}</strong>{` · “${v.quote}”`}</span>{v.len ? <em>{clock(v.len)}</em> : null}</a>; })
      : <p className="novid">No video reviews summed up yet.</p>}</div>;
}
/** The mock's short price ("$150 ›"): whole dollars. */
const short = (a: string) => a.replace(/[\d,.]+/, m => String(Math.round(Number(m.replace(/,/g, "")))));
const Price = ({ c }: { c: PopCard }) => c.price ? <a className="rpr" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `${short(c.price.amount)} ›` : "Check price ›"}</a> : <span/>;

function Row({ x, on, hidden, flip }: { x: ApItem; on: boolean; hidden: boolean; flip: () => void }) {
  const c = x.c;
  return <div className={`rr${on ? " on" : ""}`} hidden={hidden}><div className="rrh catr">
    <button type="button" className="rrm" aria-expanded={on} onClick={flip}><span className="rart" style={{ background: c.band }}>{c.pic ? <img src={c.pic} alt="" loading="lazy" width={30} height={42}/> : null}</span>
      <span className="rnm"><small>{[c.brand.toUpperCase(), c.shape].filter(Boolean).join(" · ")}{(x.badge || x.isNew) && <> · <b className={`cbd${x.isNew ? " new" : ""}`}>{x.isNew ? "New" : x.badge}</b></>}</small><strong>{c.name}</strong></span>
      <span className="rvt"><Vb3 c={c}/><small>{`${tot(x)} opinions`}</small></span></button>
    <Price c={c}/><button type="button" className="ipl2" aria-expanded={on} aria-label={`${on ? "Close" : "Open"} ${c.name}`} onClick={flip}>{on ? "−" : "+"}</button></div>
    <div className="rrd" {...(on ? {} : { inert: true })}><div><div className="rin2 catd">
      <div>{c.line && <p className="csum">{c.line}</p>}{(c.buy || c.skip) && <div className="bs2"><div className="g"><b>✓ BUY IT IF</b>{c.buy}</div><div className="r"><b>✕ SKIP IT IF</b>{c.skip}</div></div>}<Vids c={c}/></div>
      {c.plays.length > 0 && <Bars c={c}/>}
      <div className="rfoot"><span className="med">{x.levels.length ? `Level: ${x.levels.join(", ")}` : ""}</span><a href={`${th(c.href)}?view=pop`} className="fullp2">Full paddle page, receipts included ›</a></div>
    </div></div></div></div>;
}

function Tile({ x, on, hidden, flip }: { x: ApItem; on: boolean; hidden: boolean; flip: () => void }) {
  const c = x.c;
  return <div className={`tile${on ? " open" : ""}`} data-tid={c.id} hidden={hidden}><div className="tmain">
    <a href={`${th(c.href)}?view=pop`} className="tart" style={{ background: c.band }}>{(x.badge || x.isNew) && <span className={`cbd${x.isNew ? " new" : ""}`}>{x.isNew ? "New" : x.badge}</span>}
      <span style={{ transform: "rotate(-12deg)" }}>{c.pic ? <img src={c.pic} alt={c.name} loading="lazy" width={40} height={70}/> : null}</span><Ring v={pct(x)}/></a>
    <small>{[c.brand.toUpperCase(), c.shape].filter(Boolean).join(" · ")}</small><strong>{c.name}</strong><Vb3 c={c}/><span className="tmeta">{`${tot(x)} opinions`}</span>
    <div className="tact"><Price c={c}/></div></div>
    <div className="tdet" {...(on ? {} : { inert: true })}><div><div className="tdin">{c.line && <p className="csum">{c.line}</p>}
      {(c.buy || c.skip) && <div className="bs2"><div className="g"><b>✓ BUY IT IF</b>{c.buy}</div><div className="r"><b>✕ SKIP IT IF</b>{c.skip}</div></div>}
      {c.plays.length > 0 && <Bars c={c}/>}<Vids c={c}/><a href={`${th(c.href)}?view=pop`} className="fullp2">Full paddle page, receipts included ›</a></div></div></div>
    <button type="button" className="pull tpull" aria-expanded={on} onClick={flip}><span className="lbl">{on ? "− Close" : "+ Open"}</span></button></div>;
}
