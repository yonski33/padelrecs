"use client";
// PickleballRecs "pop" ranking page (owner handoff 2026-11-30, prototypes/04-ranking-page.html): tabs for every ranking; left
// rail "More rankings" (each opens its top 3); the ranking card (sticker title, counts, "+ Open all", rows that open in place,
// About this ranking and the questions); right rail Quick match (the live matching: "✓ Fits you" on rows, "Best fits for you")
// and "Missing a paddle?"; "Keep exploring" below, the home wall's cards with the same open motion. All text is in the HTML.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ThreadRow } from "../ui";
import type { PopCard } from "../pop-data";
import { useRacketList } from "./padel-list";
import { LEVEL_OPTS, STYLE_OPTS } from "./picks";
import { VideoProvider } from "./video-overlay";
import { Bar, Deep, PopCardView, pctOf, buzz, reduced, rectsOf, flipFrom, unzip, OPEN_BUZZ, CLOSE_BUZZ } from "./pop-home";

export type PopRow = { c: PopCard; pill: string | null };
export type PopList = { slug: string; label: string; href: string; top: { name: string; pic: string | null; href: string }[] };
const LEVEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;
const STYLE = { control: "Control", balance: "Balance", power: "Power", spin: "Spin" } as const;

/** The mock's sticker title: the list's last word in the lime sticker ("Best for [power]"). */
function Title({ label }: { label: string }) {
  const w = label.split(" "), last = w.pop();
  return <h1>{w.join(" ")} <span className="pp-sticker">{last}</span></h1>;
}

export function PopRanking({ cur, lists, rows, list, keep, faqs, about }: {
  cur: { slug: string; label: string; blurb: string; n: number; votes: number };
  lists: PopList[]; rows: PopRow[]; list: ThreadRow[]; keep: PopCard[]; faqs: { q: string; a: string }[]; about: string }) {
  // The live matching (the same picks and scores as the current ranking page); it tags rows, never reorders them.
  const l = useRacketList({ rows: list, curated: [], added: {} }), { picks, setPicks, pcts, mine } = l;
  const fits = (id: string) => mine && !!pcts && (pcts.get(id) ?? 0) >= 70;
  const best = mine && pcts ? [...rows].sort((a, b) => (pcts.get(b.c.id) ?? 0) - (pcts.get(a.c.id) ?? 0)).slice(0, 3) : [];
  const [openRows, setOpenRows] = useState<Set<string>>(() => new Set()), [side, setSide] = useState<string | null>(null);
  const flipRow = (id: string) => { const on = openRows.has(id); buzz(on ? CLOSE_BUZZ : OPEN_BUZZ); setOpenRows(s => { const n = new Set(s); if (on) n.delete(id); else n.add(id); return n; }); };
  const all = rows.length > 0 && openRows.size === rows.length;
  const jump = (id: string) => { setOpenRows(s => new Set(s).add(id)); setTimeout(() => document.getElementById(`row-${id}`)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }), 60); };
  return <VideoProvider><div className="pp pp-rpage">
    <nav className="pp-crumbs" aria-label="Breadcrumb"><a href="/rankings?view=pop">Rankings</a> › <span>{cur.label}</span></nav>
    <nav className="pp-rtabs" aria-label="Rankings"><b>Rankings</b>
      {lists.map(x => <a key={x.slug} href={`${x.href}?view=pop`} aria-current={x.slug === cur.slug ? "page" : undefined}>{x.label}</a>)}
      <a className="all" href="/rankings?view=pop">All rankings ›</a></nav>
    <div className="pp-rgrid">
      <aside className="pp-rail l"><h2>More rankings <span>top 3 each</span></h2>
        {lists.filter(x => x.slug !== cur.slug).map(x => { const on = side === x.slug;
          return <div key={x.slug} className={`pp-mr${on ? " on" : ""}`}>
            <button type="button" className="hd" aria-expanded={on} onClick={() => { buzz(on ? CLOSE_BUZZ : OPEN_BUZZ); setSide(on ? null : x.slug); }}>
              <span className="fan" aria-hidden="true">{x.top.slice(0, 3).map(t => t.pic ? <img key={t.name} src={t.pic} alt="" loading="lazy"/> : null)}</span>
              <span className="tx"><strong>{x.label}</strong>{x.top[0] && <span>{`#1 ${x.top[0].name}`}</span>}</span><span className="pm" aria-hidden="true">{on ? "−" : "+"}</span></button>
            <div className="det" {...(on ? {} : { inert: true })}><div><ol>{x.top.map(t => <li key={t.name}><a href={t.href}>{t.name}</a></li>)}</ol>
              <a className="go" href={`${x.href}?view=pop`}>See the full list ›</a></div></div>
          </div>; })}
      </aside>
      <section className="pp-card pp-rmain on">
        <div className="pp-rhead"><span className="pp-kick">★ Ranking</span><Title label={cur.label}/><p>{cur.blurb}</p>
          <span className="pp-proof"><span>{`${cur.n} paddles`}</span><span>{`${cur.votes.toLocaleString("en-US")} player opinions`}</span><span>Ranked by player votes</span></span></div>
        <div className="pp-hintrow"><span><i aria-hidden="true">+</i>Tap any paddle to see the receipts: votes, what players like and warn about, and the reviews.</span>
          <button type="button" className="pp-openall" onClick={() => { buzz(all ? CLOSE_BUZZ : OPEN_BUZZ); setOpenRows(all ? new Set() : new Set(rows.map(r => r.c.id))); }}>{all ? "− Close all" : "+ Open all"}</button></div>
        <div className="pp-rrows big">{rows.map(({ c, pill }, k) => { const o = openRows.has(c.id);
          return <div key={c.id} id={`row-${c.id}`} className={`it${o ? " on" : ""}`}>
            <div className="rr"><span className="n">{k + 1}</span><span className="ph">{c.pic ? <img src={c.pic} alt="" loading={k < 5 ? "eager" : "lazy"}/> : null}</span>
              <button type="button" className="nm" aria-expanded={o} onClick={() => flipRow(c.id)}>
                <span className="br">{[c.brand, c.shape].filter(Boolean).join(" · ")}{fits(c.id) && <em className="fit">✓ Fits you</em>}</span><strong>{c.name}</strong></button>
              <span className="vt"><Bar c={c}/><span>{pill ?? `${c.pos} loved`}</span></span>
              {c.price ? <a className="pp-price" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `from ${c.price.amount} ›` : `${c.price.shop} ›`}</a> : <span/>}
              <button type="button" className="ipull" aria-expanded={o} aria-label={`${o ? "Close" : "Open"} ${c.name}`} onClick={() => flipRow(c.id)}>{o ? "−" : "+"}</button></div>
            <div className="det" {...(o ? {} : { inert: true })}><div><Deep c={c}/></div></div>
          </div>; })}</div>
        <div className="pp-about">
          <div><h2>About this ranking</h2><p>{about}</p><a href="/how-rankings-work">How rankings work ›</a></div>
          <div><h2>Questions players ask</h2>{faqs.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>
      <aside className="pp-rail r">
        <section className="pp-box"><h2>Quick match</h2><p>Pick what fits you and the best fits get a tag.</p>
          <b className="lab">Your level</b><span className="chips">{LEVEL_OPTS.map(v => <button key={v} type="button" className="pp-chip" aria-pressed={picks.level === v} onClick={() => setPicks({ level: picks.level === v ? null : v })}>{LEVEL[v]}</button>)}</span>
          <b className="lab">What matters most?</b><span className="chips">{STYLE_OPTS.map(v => <button key={v} type="button" className="pp-chip" aria-pressed={picks.style === v} onClick={() => setPicks({ style: picks.style === v ? null : v })}>{STYLE[v]}</button>)}</span>
          <label className="arm"><input type="checkbox" checked={picks.arm} onChange={() => setPicks({ arm: !picks.arm })}/> Arm comfort matters</label>
          {best.length > 0 && <div className="best"><b className="lab">Best fits for you</b><ol>{best.map(r => <li key={r.c.id}><button type="button" onClick={() => jump(r.c.id)}>{r.c.name}</button></li>)}</ol></div>}
        </section>
        <section className="pp-box"><h2>Missing a paddle?</h2><p>Tell us which one and it gets looked at.</p><a className="pp-price" href="/contact">Suggest a paddle ›</a></section>
      </aside>
    </div>
    {keep.length > 0 && <KeepExploring cards={keep}/>}
  </div></VideoProvider>;
}

/** "Keep exploring": the home wall's cards and open motion (zipper, FLIP, own column), no tabs or match. */
function KeepExploring({ cards }: { cards: PopCard[] }) {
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
  return <section className="pp-keep"><div className="pp-tabs-h"><h2>Keep exploring</h2><span>More paddles players are weighing.</span></div>
    <div className="pp-wall" ref={wall}>{cards.map((c, i) => { const on = open.includes(c.id);
      return <PopCardView key={c.id} c={c} rank={i + 1} on={on} col={on ? cols[c.id] : undefined} hidden={false} fade={false} hint={false} flip={() => flip(c.id)} before={null}/>; })}</div>
  </section>;
}
