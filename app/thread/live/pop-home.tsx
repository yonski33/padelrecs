"use client";
// PickleballRecs "pop" home (owner handoff 2026-11-30, prototypes/01-home.html): the paddle wall. Every card starts closed;
// "+ Open" grows it in place (two columns wide, the grid reflows with dense packing), "− Close" or Escape closes it. Quick
// match ("I'm … / I want …") keeps the live matching (useRacketList, the same picks as the current home): matching paddles
// move to the front and the rest fade. Ranking tabs sit inside the wall and open their top 5 under the tabs. All card text is
// in the server HTML (native <details>), so search engines read it; only images load late.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ThreadRow } from "../ui";
import type { PopCard, PopTab } from "../pop-data";
import { useRacketList } from "./padel-list";
import { LEVEL_OPTS, STYLE_OPTS } from "./picks";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { th } from "../../../lib/thread/look";

const FIRST = 20, MORE = 20, TABS_AT = [10, 15];
const LEVEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;
const STYLE = { control: "Control", balance: "Balance", power: "Power", spin: "Spin" } as const;
const HINT_KEY = "pb-pop-hint";
const pctOf = (c: { pos: number; mix: number; neg: number }) => { const n = c.pos + c.mix + c.neg; return n ? Math.round(c.pos / n * 100) : null; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const buzz = () => { try { navigator.vibrate?.(8); } catch { /* not supported */ } };

/** The loved % ring on each card's band. */
function Ring({ pct }: { pct: number }) {
  const c = 2 * Math.PI * 15;
  return <span className="pp-ring" aria-label={`${pct}% loved`}><svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true">
    <circle cx="18" cy="18" r="15" fill="#fff" stroke="#e5e7eb" strokeWidth="4"/>
    <circle cx="18" cy="18" r="15" fill="none" stroke="#22c55e" strokeWidth="4" strokeDasharray={`${c * pct / 100} ${c}`} transform="rotate(-90 18 18)" strokeLinecap="round"/></svg>
    <b>{pct}%</b></span>;
}
/** The thin loved / mixed / not bar. */
const Bar = ({ c }: { c: { pos: number; mix: number; neg: number } }) => <span className="pp-bar" role="img"
  aria-label={`${c.pos} loved, ${c.mix} mixed, ${c.neg} not for me`}><i className="pos" style={{ flex: c.pos }}/><i className="mix" style={{ flex: c.mix }}/><i className="neg" style={{ flex: c.neg }}/></span>;

export function PopHome({ rows, cards, tabs, curated, added, counts }: { rows: ThreadRow[]; cards: PopCard[]; tabs: PopTab[]; curated: string[]; added: Record<string, string>;
  /** "2,231 reviews summed up", "3,416 player votes". */ counts: string[] }) {
  const l = useRacketList({ rows, curated, added, home: true }), { list, picks, setPicks, mine, pcts } = l;
  const byId = new Map(cards.map(c => [c.id, c]));
  const [open, setOpen] = useState<string[]>([]), [count, setCount] = useState(FIRST), [tab, setTab] = useState<string | null>(null), [hint, setHint] = useState(false);
  const flip = (id: string) => { buzz(); setHint(false); setOpen(o => o.includes(id) ? o.filter(x => x !== id) : [...o, id]); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(o => o.slice(0, -1)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  // First visit only: a wiggle and "Tap to open ↓" on the first card.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { if (!localStorage.getItem(HINT_KEY)) { setHint(true); localStorage.setItem(HINT_KEY, "1"); } } catch { /* private mode */ } }, []);
  const shown = list.filter(r => byId.has(r.id)), total = shown.length;
  const faded = (id: string) => mine && !!pcts && (pcts.get(id) ?? 0) < 60;
  const anyPick = !!(picks.level || picks.style || picks.arm);
  const tabRow = (i: number) => { const set = i === 0 ? tabs.slice(0, 4) : tabs.slice(4, 8); if (!set.length) return null;
    const on = set.find(t => t.slug === tab);
    return <div key={`tabs-${i}`} className="pp-tabs-wrap">
      <div className="pp-tabs-h"><h2><span aria-hidden="true">★</span>{i === 0 ? "Rankings from player votes" : "More rankings"}</h2><span>Tap a ranking to see its top 5</span><a href={th("/rankings")}>All rankings ›</a></div>
      <div className="pp-tabs">{set.map(t => { const top = byId.get(t.ids[0] ?? ""); const p = top ? pctOf(top) : null;
        return <button key={t.slug} type="button" className="pp-tab" aria-expanded={tab === t.slug} onClick={() => { buzz(); setTab(tab === t.slug ? null : t.slug); }}
          style={{ ["--band" as string]: top?.band ?? "#fff" }}>
          <span className="fan" aria-hidden="true">{t.ids.slice(0, 3).map(id => { const c = byId.get(id); return c?.pic ? <img key={id} src={c.pic} alt="" loading="lazy"/> : null; })}</span>
          <span className="tx"><strong>{t.label}</strong>{top && <span>{`#1 ${top.name}${p != null ? ` · ${p}%` : ""}`}</span>}</span>
          <span className="pm" aria-hidden="true">{tab === t.slug ? "−" : "+"}</span></button>; })}</div>
      {set.map(t => <div key={t.slug} className="pp-top5" hidden={on?.slug !== t.slug}>
        <ol>{t.ids.slice(0, 5).map((id, k) => { const c = byId.get(id); if (!c) return null;
          return <li key={id}><b className="rk">{`#${k + 1}`}</b>{c.pic ? <img src={c.pic} alt="" loading="lazy"/> : <span className="ph"/>}
            <span className="nm"><span className="br">{[c.brand, c.shape].filter(Boolean).join(" · ")}</span><a href={c.href}>{c.name}</a></span>
            <span className="vt"><Bar c={c}/><span>{`${c.pos} loved`}</span></span>
            {c.price && <a className="pp-price" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.amount ? `${c.price.amount} · ${c.price.shop} ›` : `${c.price.shop} ›`}</a>}</li>; })}</ol>
        <a className="pp-full" href={t.href}>{`See the full ${t.label.toLowerCase()} list ›`}</a></div>)}
    </div>; };
  return <VideoProvider><div className="pp">
    <section className="pp-hero">
      <div><h1>Every paddle review, <span className="pp-sticker">summed up</span></h1>
        <p>YouTube reviews, Reddit threads and player votes, summed up for every paddle. Tap + to open one.</p></div>
      <div className="pp-counts">{counts.map(c => <span key={c}>{c}</span>)}</div>
    </section>
    <section className="pp-qm" aria-label="Quick match">
      <span className="pp-qm-tag">Quick match</span>
      <span className="pp-qm-l">{"I'm"}</span>
      {LEVEL_OPTS.map(v => <button key={v} type="button" className="pp-chip" aria-pressed={picks.level === v} onClick={() => setPicks({ level: picks.level === v ? null : v })}>{LEVEL[v]}</button>)}
      <span className="pp-qm-sep" aria-hidden="true"/>
      <span className="pp-qm-l">I want</span>
      {STYLE_OPTS.map(v => <button key={v} type="button" className="pp-chip" aria-pressed={picks.style === v} onClick={() => setPicks({ style: picks.style === v ? null : v })}>{STYLE[v]}</button>)}
      <button type="button" className="pp-chip" aria-pressed={picks.arm} onClick={() => setPicks({ arm: !picks.arm })}>Arm comfort</button>
      {anyPick && <button type="button" className="pp-reset" onClick={() => setPicks({ level: null, style: null, arm: false })}>Reset</button>}
      <span className="pp-qm-n">{mine ? `Best matches first · ${total} paddles` : `Showing all ${total} paddles · most loved by players first`}</span>
    </section>
    <div className="pp-wall">
      {shown.map((r, i) => { const c = byId.get(r.id)!; const on = open.includes(c.id);
        return <PopCardView key={c.id} c={c} rank={i + 1} on={on} hidden={i >= count} fade={faded(c.id)} hint={hint && i === 0} flip={() => flip(c.id)}
          before={TABS_AT.includes(i) && !mine ? tabRow(TABS_AT.indexOf(i)) : null}/>; })}
    </div>
    {count < total && <div className="pp-more"><button type="button" onClick={() => setCount(n => n + MORE)}>{`+ Show ${Math.min(MORE, total - count)} more`}</button></div>}
  </div></VideoProvider>;
}

function PopCardView({ c, rank, on, hidden, fade, hint, flip, before }: { c: PopCard; rank: number; on: boolean; hidden: boolean; fade: boolean; hint: boolean; flip: () => void; before: ReactNode }) {
  const play = usePlay(), ref = useRef<HTMLElement>(null);
  const p = pctOf(c), n = c.pos + c.mix + c.neg;
  useEffect(() => { if (on) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [on]);
  // The opened part stays in the page HTML while closed (owner 2026-11-30: Google must see it); `inert` keeps it out of the
  // tab order and the screen reader until the card opens. It slides open (grid rows 0fr → 1fr), as the mock.
  return <>{before}
    <article ref={ref} className={`pp-card${on ? " on" : ""}${fade ? " fade" : ""}${hint ? " hint" : ""}`} hidden={hidden} style={{ ["--band" as string]: c.band }}>
      <div className="pp-band">
        <b className="pp-rank">{`#${rank}`}</b>
        {c.pic ? <img src={c.pic} alt={c.name} loading={rank <= 5 ? "eager" : "lazy"}/> : <span className="pp-noimg" aria-hidden="true"/>}
        {p != null && <Ring pct={p}/>}
      </div>
      <div className="pp-zip" aria-hidden="true"><i/></div>
      <div className="pp-meta">
        <span className="pp-brand">{c.brand}</span>
        <h3><a href={c.href}>{c.name}</a></h3>
        <span className="pp-tags">{c.style && <span className="dk">{c.style}</span>}{c.core && <span>{c.core}</span>}{c.shape && <span>{c.shape}</span>}</span>
        {n > 0 && <><Bar c={c}/><span className="pp-n"><b>{`${c.pos} loved`}</b>{` · ${n} players`}</span></>}
        <div id={`pp-${c.id}`} className="pp-inside" {...(on ? {} : { inert: true })}><div><div className="pp-deep">
          <div>
            {c.line && <p className="pp-short">{c.line}</p>}
            {(c.buy || c.skip) && <div className="pp-bs">
              {c.buy && <div className="g"><b>✓ Buy it if</b>{c.buy}</div>}
              {c.skip && <div className="r"><b>✕ Skip it if</b>{c.skip}</div>}
            </div>}
            {c.plays.length > 0 && <div className="pp-votes"><div className="h"><span>How it plays</span><span>Player votes</span></div>
              <div className="g">{c.plays.map(x => { const n = x.opts.reduce((s, o) => s + o.count, 0);
                return <div key={x.key} className="vb"><b>{x.title}</b>{x.opts.map((o, k) => <span key={o.label} className={`o${k === 0 ? " top" : ""}`}>
                  <i style={{ width: `${n ? Math.round(o.count / n * 100) : 0}%` }} aria-hidden="true"/><span className="l">{o.label}</span><span className="c">{o.count}</span></span>)}</div>; })}</div></div>}
          </div>
          <div>
            {c.reddit && <div className="pp-rd"><b>r/ Reddit &amp; forums</b>{c.reddit.mark ? (() => { const i = c.reddit.text.indexOf(c.reddit.mark);
              return <>{c.reddit.text.slice(0, i)}<mark>{c.reddit.mark}</mark>{c.reddit.text.slice(i + c.reddit.mark.length)}</>; })() : c.reddit.text}</div>}
            {c.videos.map(v => { const clip = clipOf({ kind: v.kind, url: v.url, video: v.video, creator: v.who, noEmbed: v.noEmbed });
              return <a key={v.id} className="pp-vid" href={v.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}>
                <span className="pl2" aria-hidden="true">▶</span><span><strong>{v.who}</strong>{` · “${v.quote}”`}</span>{v.len ? <em>{clock(v.len)}</em> : null}</a>; })}
            {c.price && <div className="pp-buy">{c.price.amount && <span className="price">{c.price.amount}</span>}
              <a className="amz" href={c.price.url} target="_blank" rel={c.price.rel}>{`${c.price.shop} ›`}</a></div>}
            <a className="pp-fullp" href={c.href}>Full paddle page, receipts included ›</a>
          </div>
        </div></div></div>
        {hint && <span className="pp-hint" aria-hidden="true">Tap to open ↓</span>}
        <button type="button" className="pp-pull" aria-expanded={on} aria-controls={`pp-${c.id}`} onClick={flip}>{on ? "− Close" : "+ Open"}</button>
      </div>
    </article></>;
}
