"use client";
// PickleballRecs "pop" rankings hub: the mock itself (pickleballrecs-handoff prototypes/05-rankings-hub.html), its markup and
// class names copied from its render code (hubPouch, rowsFor) and its own stylesheet (pop-hb.css, scoped to .pkh), filled with
// the live rankings. Kept from the owner's rulings: real photos, no loved % rings, no Reddit or thread counts, "How it plays"
// as the mock's "% of players who…" bars from the vote boxes; Compare waits for its phase, so its buttons are left out.
// Every card's top 5 and their opened parts are in the HTML (Google), `inert` while closed.
import { useRef, useState } from "react";
import type { PopCard } from "../pop-data";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { th } from "../../../lib/thread/look";
import { buzz, reduced } from "./pop-home";

export type HubList = { key: string; slug: string; href: string; label: string; blurb: string; band: string; ids: string[];
  /** The number shown in each row: the count of the answer the list is ordered by, else the loved count. */ n: Record<string, number> };
const HELP: [string, string][] = [["I’m new to the game", "begin"], ["My elbow hurts", "elbow"], ["I want more pop", "power"], ["I want more spin", "spin"],
  ["I want reach", "elong"], ["Just show me the best", "overall"]];
const MORE: [string, string, string][] = [["Guide", "How to choose a paddle", "/guide"], ["Rankings", "How rankings work", "/how-rankings"],
  ["Creators", "The reviewers behind every pick", "/creators"], ["Catalog", "Every paddle, filtered your way", "/paddles"]];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const pop = (href: string) => `${th(href)}?view=pop`;
/** The mock's "% of players who…" rows (the same as All paddles): the share of the vote box giving that answer. */
const BARS: [string, string, string][] = [["Spin", "spin", "Lots"], ["Power", "plays_like", "Power"], ["Control", "plays_like", "Control"],
  ["Sweet spot", "sweet_spot", "Big"], ["Arm comfort", "arm", "Very"]];
const bars = (c: PopCard) => BARS.flatMap(([label, key, ans]) => { const p = c.plays.find(x => x.key === key); if (!p) return [];
  const t = p.opts.reduce((s, o) => s + o.count, 0), n = p.opts.find(o => o.label === ans)?.count ?? 0; return t ? [{ label, pct: Math.round(100 * n / t) }] : []; });

export function PopHub({ lists, cards }: { lists: HubList[]; cards: Record<string, PopCard> }) {
  const [open, setOpen] = useState<Record<string, boolean>>({}), [hl, setHl] = useState(""), [ritem, setRitem] = useState<Record<string, number>>({});
  const grid = useRef<HTMLDivElement>(null);
  const rects = () => { const m = new Map<string, DOMRect>(); grid.current?.querySelectorAll<HTMLElement>(".p").forEach(el => m.set(el.dataset.id!, el.getBoundingClientRect())); return m; };
  const flip = (b: Map<string, DOMRect>) => { if (reduced()) return; requestAnimationFrame(() => grid.current?.querySelectorAll<HTMLElement>(".p").forEach(el => {
    const a = b.get(el.dataset.id!), c = el.getBoundingClientRect(); if (!a) return; const dx = a.left - c.left, dy = a.top - c.top; if (Math.abs(dx) + Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); })); };
  // The mock's toggle(): the zipper runs first, then the card opens in place with the others moving (FLIP).
  const toggle = (id: string) => { const on = !open[id], el = grid.current?.querySelector<HTMLElement>(`[data-id="${id}"]`); buzz(on ? [5, 22, 5, 22, 5, 22, 5, 22, 10] : [5, 16, 5, 16, 8]);
    const go = () => { const b = rects(); setOpen(o => ({ ...o, [id]: on })); flip(b);
      if (on) setTimeout(() => { const r = el?.getBoundingClientRect(); if (r && (r.bottom > innerHeight || r.top < 0)) el!.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" }); }, 460); };
    const z = el?.querySelector<HTMLElement>(".zip"); if (reduced() || !on || !z) return go();
    const s = z.querySelector<HTMLElement>(".sl")!, g = z.querySelector<HTMLElement>(".gap")!, w = z.clientWidth;
    s.animate([{ transform: "none" }, { transform: `translateX(${w - 18}px)` }], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
    g.animate([{ width: "0" }, { width: "100%" }], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
    setTimeout(() => { s.getAnimations().forEach(a => a.cancel()); g.getAnimations().forEach(a => a.cancel()); go(); }, 320); };
  // "Not sure?": outline and open the matching ranking, close the rest.
  const help = (k: string) => { const next = hl === k ? "" : k, b = rects(); setHl(next); setOpen(next ? { [`r-${next}`]: true } : {}); flip(b); buzz([5, 22, 5, 22, 10]);
    if (next) setTimeout(() => grid.current?.querySelector(`[data-id="r-${next}"]`)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" }), 450); };
  return <VideoProvider><div className="pkh">
    <nav className="crumbs" aria-label="Breadcrumb"><a href={pop("/")}>Home</a> › <span>Rankings</span></nav>
    <div id="grid" ref={grid}><div id="view">
      <div className="ctop"><h1>Every ranking, <span>one tap away</span></h1><p>Lists ordered by player reviews, checked against player votes. Tap + to see a top 5 right here, or open the full list.</p></div>
      <section className="match hmatch"><span className="tag">NOT SURE?</span><span className="grp">{HELP.filter(([, k]) => lists.some(l => l.key === k)).map(([label, k]) =>
        <button key={k} type="button" className="chip" aria-pressed={hl === k} onClick={() => help(k)}>{label}</button>)}</span>
        {hl && <button type="button" className="hreset" onClick={() => help(hl)}>Clear</button>}</section>
      <div className="grid hubg">{lists.map(l => <Pouch key={l.key} l={l} cards={cards} open={!!open[`r-${l.key}`]} hl={hl === l.key} item={ritem[l.key]}
        toggle={() => toggle(`r-${l.key}`)} setItem={k => { buzz([5, 12]); setRitem(r => ({ ...r, [l.key]: r[l.key] === k ? -1 : k })); }}/>)}</div>
      <section className="hubmore"><h2>More to explore</h2><div className="hm">{MORE.map(([k, t, h]) => <a key={h} href={pop(h)}><small>{k}</small><strong>{t}</strong><span>›</span></a>)}</div></section>
    </div></div>
  </div></VideoProvider>;
}

function Pouch({ l, cards, open, hl, item, toggle, setItem }: { l: HubList; cards: Record<string, PopCard>; open: boolean; hl: boolean; item: number | undefined;
  toggle: () => void; setItem: (k: number) => void }) {
  const list = l.ids.slice(0, 5).flatMap(id => cards[id] ? [cards[id]!] : []), top = list[0], id = `r-${l.key}`;
  return <article className={`p rk hub${open ? " open" : ""}${hl ? " hl" : ""}`} data-id={id}>
    <div className="band" style={{ background: l.band }}><span className="kick">★ RANKING</span>
      <span className="fan" style={{ height: 128 }}>{list.slice(0, 3).map((c, j) => <span key={c.id} style={{ transform: `rotate(${[-24, 0, 24][j]}deg)`, zIndex: j === 1 ? 2 : 1 }}>
        {c.pic ? <img src={c.pic} alt="" loading="lazy" width={open ? 34 : 44} height={open ? 68 : 88}/> : null}</span>)}</span>
      {top && <span className="topst"><span className="ph">{top.pic ? <img src={top.pic} alt="" loading="lazy" width={12} height={24}/> : null}</span><span>{`#1 ${top.name}`}</span></span>}</div>
    <div className="zip" aria-hidden="true"><span className="gap" style={open ? { width: "100%" } : undefined}/><span className="sl" style={open ? { left: "auto", right: 0 } : undefined}/></div>
    <div className="body"><span className="brand">TOP 5 · RANKED BY PLAYERS</span><h2>{l.label}</h2><span className="votes">{l.blurb}</span>
      <ol className="peek">{list.slice(0, 3).map(c => <li key={c.id}>{c.name}</li>)}</ol>
      <div className="inside" id={`in-${id}`}><div inert={!open}>{list.map((c, k) => <Row key={c.id} c={c} k={k} n={l.n[c.id] ?? null} on={item === k} set={() => setItem(k)}/>)}
        <a className="fullp" href={pop(l.href)}>See the full list, receipts included ›</a></div></div>
      <button type="button" className="pull" aria-expanded={open} aria-controls={`in-${id}`} onClick={toggle}><span className="o"/><span className="lbl">{open ? "− Close" : "+ See top 5"}</span></button></div>
  </article>;
}

function Row({ c, k, n, on, set }: { c: PopCard; k: number; n: number | null; on: boolean; set: () => void }) {
  const play = usePlay(), b = bars(c), reviews = c.counts.videos + c.counts.blogs, votes = c.pos + c.mix + c.neg;
  return <div className={`it${on ? " on" : ""}`} data-k={k}>
    <div className="rrow2" style={{ transitionDelay: `${0.2 + k * 0.05}s` }}><span className="n">{k + 1}</span><span className="ph">{c.pic ? <img src={c.pic} alt="" loading="lazy" width={20} height={40}/> : null}</span>
      <button type="button" className="nm" aria-expanded={on} onClick={set}><strong>{c.name}</strong><span>{`${c.brand[0]}${c.brand.slice(1).toLowerCase()} · ${c.pos} loved`}</span></button>
      {n != null ? <span className="sc" title="players who picked it for this">{n}</span> : <span/>}{c.price ? <a href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `${c.price.amount} ›` : "Price ›"}</a> : <span/>}
      <button type="button" className="ipull" aria-expanded={on} aria-label={`${on ? "Close" : "Open"} ${c.name}`} onClick={set}>{on ? "−" : "+"}</button></div>
    <div className="det"><div inert={!on}><div className="mcard">
      <div className="v">{c.line}<span className="src">{`Summed up from ${reviews ? `${reviews} reviews and ` : ""}${votes} player votes`}</span></div>
      <div className="lc">{(c.buy || c.skip) && <div className="bs2"><div className="b g"><b>✓ BUY IT IF</b>{c.buy}</div><div className="b r"><b>✕ SKIP IT IF</b>{c.skip}</div></div>}
        {b.length > 0 && <div className="plays mini"><div className="h"><span>HOW IT PLAYS</span><span>% OF PLAYERS WHO…</span></div>
          {b.map(x => <div key={x.label} className="pl"><span>{x.label}</span><span className="bar"><i style={{ width: `${x.pct}%` }}/></span><em>{`${x.pct}%`}</em></div>)}</div>}</div>
      <div className="rc">{c.reddit && <div className="rd"><b>r/ Reddit &amp; forums</b>{marked(c.reddit.text, c.reddit.mark)}</div>}
        {c.videos.slice(0, 2).map(v => { const clip = clipOf({ kind: v.kind, url: v.url, video: v.video, creator: v.who, noEmbed: v.noEmbed });
          return <a key={v.id} className="vid" href={v.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}><span className="pl2">▶</span><span><strong>{v.who}</strong>{` · “${v.quote}”`}</span>{v.len ? <em>{clock(v.len)}</em> : null}</a>; })}</div>
      <div className="foot">{c.price && <a className="amz" href={c.price.url} target="_blank" rel={c.price.rel} style={{ fontSize: 13, padding: "5px 10px" }}>{c.price.amount ? `${c.price.shop} ${c.price.amount} ›` : "Check price ›"}</a>}
        <a href={pop(c.href)} style={{ marginLeft: "auto", fontWeight: 800 }}>Full paddle page, receipts included ›</a></div>
    </div></div></div>
  </div>;
}

function marked(t: string, m: string | null) { if (!m) return t; const i = t.indexOf(m); return i < 0 ? t : <>{t.slice(0, i)}<mark>{m}</mark>{t.slice(i + m.length)}</>; }
