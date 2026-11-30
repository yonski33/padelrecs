"use client";
// PickleballRecs "pop" ranking page: the mock itself (pickleballrecs-handoff prototypes/04-ranking-page.html), its markup and
// class names copied from its render code (centerHTML, rowHTML, leftHTML, rightHTML) and its own stylesheet (pop-rk.css,
// scoped to .pkm), filled with live data. Owner 2026-11-30: "copy the mockup". Kept from the owner's earlier rulings: real
// photos in place of the drawn paddles, no Reddit counts, Quick match uses the live matching; Compare waits for its own
// phase, so the mock's Compare buttons are left out. "Keep exploring" uses the home wall's approved cards (pop.css).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ThreadRow } from "../ui";
import type { PopCard } from "../pop-data";
import { useRacketList } from "./padel-list";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { th } from "../../../lib/thread/look";
import { PopCardView, buzz, reduced, rectsOf, flipFrom, unzip, OPEN_BUZZ, CLOSE_BUZZ } from "./pop-home";

export type PopRow = { c: PopCard; n: number | null };
export type PopList = { slug: string; label: string; href: string; top: { name: string; pic: string | null; href: string; pct: number | null }[] };
const LEVELS = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]] as const;
const WANTS = [["control", "Control"], ["balance", "Balance"], ["power", "Power"], ["spin", "Spin"]] as const;
/** The mock's grade chip colours (RC). */
const RC: Record<string, [string, string]> = { Great: ["#dcfce7", "#166534"], Good: ["#ecfccb", "#3f6212"], Mixed: ["#fef3c7", "#854d0e"], Weak: ["#fee2e2", "#991b1b"] };
/** The mock's More rankings colours (OTHER). */
const RAIL = ["#e9f7a3", "#dcfce7", "#d9f99d", "#e0f2fe", "#fde68a", "#fce7f3", "#ede9fe", "#fef3c7"];
const ROT = [-18, 0, 18];

/** The mock's h1: "Best paddles for <span>power</span>". */
function H1({ label }: { label: string }) {
  const m = /^best for (.+)$/i.exec(label), e = /^best (.+?) paddles$/i.exec(label), o = /^best (.+)$/i.exec(label);
  if (m) return <h1>Best paddles for <span>{m[1]}</span></h1>;
  if (e) return <h1>Best <span>{e[1]}</span> paddles</h1>;
  return <h1>Best <span>{o?.[1] ?? label}</span></h1>;
}

export function PopRanking({ cur, lists, rows, list, keep, faqs, about }: {
  cur: { slug: string; label: string; blurb: string; n: number; votes: number; by: string; picked: string | null; first: string | null };
  lists: PopList[]; rows: PopRow[]; list: ThreadRow[]; keep: PopCard[]; faqs: { q: string; a: string }[]; about: string }) {
  // Quick match: the live matching (the current ranking page's picks and scores); the top 3 fits get the mock's tag.
  const l = useRacketList({ rows: list, curated: [], added: {} }), { picks, setPicks, pcts, mine } = l;
  const fit = mine && pcts ? rows.map((r, k) => [k, pcts.get(r.c.id) ?? 0] as const).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]) : [];
  const [open, setOpen] = useState<Set<number>>(() => new Set()), [ork, setOrk] = useState<Set<number>>(() => new Set());
  const flipRow = (k: number) => { const on = !open.has(k); buzz(on ? [5, 22, 5, 22, 10] : [5, 16, 8]);
    setOpen(s => { const n = new Set(s); if (on) n.add(k); else n.delete(k); return n; }); };
  const allOpen = rows.length > 0 && open.size >= rows.length;
  const jump = (k: number) => { setOpen(s => new Set(s).add(k)); setTimeout(() => document.getElementById(`rr-${k}`)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }), 60); };
  const [sg, setSg] = useState("");
  const others = lists.filter(x => x.slug !== cur.slug);
  return <VideoProvider><div className="pkm">
    <nav className="crumbs" aria-label="Breadcrumb"><a href={th("/rankings")}>Rankings</a> › <span>{cur.label}</span></nav>
    <div className="sibs"><span className="lab2">RANKINGS</span>
      {lists.map(x => <a key={x.slug} className="sib" href={`${x.href}?view=pop`} aria-current={x.slug === cur.slug ? "page" : undefined}>{x.label}</a>)}
      <a href={th("/rankings")} className="sib allr">All rankings ›</a></div>
    <div id="grid"><div className="lp">
      <aside className="rail left" aria-labelledby="zn"><h3 id="zn">More rankings <small>top 3 each</small></h3><div className="stack">
        {others.map((o, k) => { const on = ork.has(k), top = o.top[0];
          return <div key={o.slug} className={`ork${on ? " on" : ""}`}>
            <button type="button" className="orh" aria-expanded={on} style={{ background: RAIL[k % RAIL.length] }}
              onClick={() => { buzz(on ? CLOSE_BUZZ : OPEN_BUZZ); setOrk(s => { const n = new Set(s); if (on) n.delete(k); else n.add(k); return n; }); }}>
              <span className="ofan">{o.top.map((t, j) => <span key={t.name} style={{ transform: `rotate(${ROT[j]}deg)` }}>{t.pic ? <img src={t.pic} alt="" loading="lazy" width={16} height={40}/> : null}</span>)}</span>
              <span><strong>{o.label}</strong>{top && <small>{`#1 ${top.name}`}</small>}</span><span className="ipl2" aria-hidden="true">{on ? "−" : "+"}</span></button>
            <div className="ord"><div>{o.top.map((t, j) => <a key={t.name} href={t.href}><span>{j + 1}</span>{t.name}{t.pct != null && <em>{`${t.pct}%`}</em>}</a>)}
              <a href={`${o.href}?view=pop`} className="full">Open the full ranking ›</a></div></div></div>; })}
      </div></aside>
      <div id="center"><article className="rhero">
        <div className="rband"><span className="rkick">★ RANKING</span><H1 label={cur.label}/><p className="tl">{cur.blurb}</p>
          <div className="rstat"><span><b>{cur.n}</b> paddles</span><span><b>{cur.votes.toLocaleString("en-US")}</b> player opinions</span><span>{cur.by}</span></div></div>
        <div className="rnote"><span className="tabi" aria-hidden="true">+</span>Tap any paddle to see the receipts: ratings, what people like and warn about, and expert lists.
          <button type="button" className="openall" onClick={() => { buzz(allOpen ? [5, 16, 8] : [5, 22, 5, 22, 10]); setOpen(allOpen ? new Set() : new Set(rows.map((_, k) => k))); }}>{allOpen ? "− Close all" : "+ Open all"}</button></div>
        <div className="rlist">{rows.map(({ c, n }, k) => { const on = open.has(k), isFit = fit.includes(k);
          return <div key={c.id} id={`rr-${k}`} className={`rr${on ? " on" : ""}${isFit ? " fit" : ""}`}>
            <div className="rrh"><button type="button" className="rrm" aria-expanded={on} onClick={() => flipRow(k)}>
              <span className="rn">{k + 1}</span><span className="rart" style={{ background: c.band }}>{c.pic ? <img src={c.pic} alt="" loading={k < 5 ? "eager" : "lazy"} width={40} height={44}/> : null}</span>
              <span className="rnm"><small>{[c.brand.toUpperCase(), c.shape].filter(Boolean).join(" · ")}{k === 0 && cur.first ? <> · <b className="mp1">{cur.first}</b></> : null}{isFit && <span className="fitb">✓ Fits you</span>}</small><strong>{c.name}</strong></span>
              <span className="rvt"><span className="vb3"><i style={{ flex: c.pos, background: "#22c55e" }}/><i style={{ flex: c.mix, background: "#facc15" }}/><i style={{ flex: c.neg, background: "#f87171" }}/></span>
                <small>{cur.picked && n != null ? <><b>{n}</b>{` ${cur.picked}`}</> : <><b>{c.pos}</b> loved it</>}</small></span></button>
              {c.price ? <a className="rpr" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `from ${c.price.amount} ›` : "Check price ›"}</a> : <span/>}
              <button type="button" className="ipl2" aria-expanded={on} aria-label={`${on ? "Close" : "Open"} ${c.name}`} onClick={() => flipRow(k)}>{on ? "−" : "+"}</button></div>
            <div className="rrd" {...(on ? {} : { inert: true })}><div><div className="rin2">
              {c.line && <p className="rsum">{c.line}</p>}
              {c.grades.length > 0 && <div className="rate">{c.grades.map(g => <span key={g.label} style={{ background: RC[g.word]?.[0], color: RC[g.word]?.[1] }}><small>{g.label}</small>{g.word}</span>)}</div>}
              {(c.like.length > 0 || c.warn.length > 0) && <div className="bs2"><div className="g"><b>✓ PEOPLE LIKE</b>{c.like.join(" · ")}</div><div className="r"><b>✕ PEOPLE WARN</b>{c.warn.join(" · ")}</div></div>}
              {/* Owner 2026-11-30: two YouTube reviews here instead of the expert lists; they play in the page. */}
              {c.videos.length > 0 && <div className="exl"><b>From YouTube</b>{c.videos.slice(0, 2).map(v => <RowVid key={v.id} v={v}/>)}</div>}
              <div className="rfoot"><span className="med">{`▶ ${c.counts.videos} video${c.counts.videos === 1 ? "" : "s"} · ✎ ${c.counts.blogs} blog${c.counts.blogs === 1 ? "" : "s"}`}</span>
                {c.price && <a className="amz" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `Check price · from ${c.price.amount} ›` : "Check price ›"}</a>}
                <a href={th(c.href)} className="fullp2">Full paddle page ›</a></div>
            </div></div></div>
          </div>; })}</div>
        <div className="rabout"><div><b>About this ranking</b><p>{about}</p><a href={th("/how-rankings-work")}>How rankings work ›</a></div>
          <div><b>Questions players ask</b>{faqs.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></div>
      </article></div>
      <aside className="rail right">
        <div className="rbox qmb"><b className="h">Quick match</b><p>Pick what fits you and the best fits for your game get flagged.</p>
          <b className="qh">Your level</b><div className="qm">{LEVELS.map(([v, t]) => <button key={v} type="button" className="chip" aria-pressed={picks.level === v} onClick={() => setPicks({ level: picks.level === v ? null : v })}>{t}</button>)}</div>
          <b className="qh">What matters most?</b><div className="qm">{WANTS.map(([v, t]) => <button key={v} type="button" className="chip" aria-pressed={picks.style === v} onClick={() => setPicks({ style: picks.style === v ? null : v })}>{t}</button>)}</div>
          <label className="qarm"><input type="checkbox" checked={picks.arm} onChange={() => setPicks({ arm: !picks.arm })}/> Arm comfort matters</label>
          {fit.length > 0 && <div className="qmr"><b>Best fits for you</b>{fit.map((k, j) => <a key={k} href={`#rr-${k}`} onClick={e => { e.preventDefault(); jump(k); }}><span>{j + 1}</span><strong>{rows[k]!.c.name}</strong><em>{`#${k + 1} here`}</em></a>)}
            <button type="button" className="qreset" onClick={() => setPicks({ level: null, style: null, arm: false })}>Reset</button></div>}</div>
        <div className="rbox"><b className="h">Missing a paddle?</b><p>Suggest one and it gets a look at its reviews.</p>
          <form className="sg" action={th("/contact")} method="get"><input name="paddle" value={sg} onChange={e => setSg(e.target.value)} placeholder="Paddle name" aria-label="Paddle name"/><button type="submit">Send</button></form></div>
      </aside>
    </div></div>
    {keep.length > 0 && <div className="pp pp-keepw"><KeepExploring cards={keep}/></div>}
  </div></VideoProvider>;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
/** One quoted review row (the mock's .vid), opening the in-page player. */
function RowVid({ v }: { v: PopCard["videos"][number] }) {
  const play = usePlay(), clip = clipOf({ kind: v.kind, url: v.url, video: v.video, creator: v.who, noEmbed: v.noEmbed });
  return <a className="vid" href={v.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}><span className="pl2">▶</span>
    <span><strong>{v.who}</strong>{` · “${v.quote}”`}</span>{v.len ? <em>{clock(v.len)}</em> : null}</a>;
}

/** "Keep exploring": the home wall's cards and open motion (zipper, FLIP, own column), no tabs or match. */
export function KeepExploring({ cards, title = "Keep exploring", sub = "More paddles players are weighing." }: { cards: PopCard[]; title?: string; sub?: string }) {
  const wall = useRef<HTMLDivElement>(null), before = useRef<Map<string, DOMRect> | null>(null);
  const [open, setOpen] = useState<string[]>([]), [cols, setCols] = useState<Record<string, number>>({});
  useLayoutEffect(() => { if (before.current) { flipFrom(wall.current, before.current); before.current = null; } });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(o => o.slice(0, -1)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const startCol = (el: HTMLElement | null) => { const w = wall.current; if (!el || !w) return 1;
    const n = getComputedStyle(w).gridTemplateColumns.split(" ").length, cw = w.clientWidth / n;
    const at = Math.floor((el.getBoundingClientRect().left - w.getBoundingClientRect().left + cw / 2) / cw) + 1;
    return n < 3 ? 1 : Math.max(1, Math.min(at, n - Math.min(3, n) + 1)); };
  const flip = (id: string) => { const opening = !open.includes(id), el = document.getElementById(`card-${id}`), col = opening ? startCol(el) : 0;
    buzz(opening ? OPEN_BUZZ : CLOSE_BUZZ);
    const go = () => { before.current = rectsOf(wall.current); if (opening) setCols(m => ({ ...m, [id]: col })); setOpen(o => opening ? [...o, id] : o.filter(x => x !== id)); };
    if (opening) unzip(el, go); else go(); };
  return <section className="pp-keep"><div className="pp-tabs-h"><h2>{title}</h2><span>{sub}</span></div>
    <div className="pp-wall" ref={wall}>{cards.map((c, i) => { const on = open.includes(c.id);
      return <PopCardView key={c.id} c={c} rank={i + 1} showRank={false} on={on} col={on ? cols[c.id] : undefined} hidden={false} fade={false} hint={false} flip={() => flip(c.id)} before={null}/>; })}</div>
  </section>;
}
