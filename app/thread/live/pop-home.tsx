"use client";
// PickleballRecs "pop" home (owner handoff 2026-11-30, prototypes/01-home.html): the paddle wall. Every card starts closed;
// "+ Open" grows it in place (two columns wide, the grid reflows with dense packing), "− Close" or Escape closes it. Quick
// match ("I'm … / I want …") keeps the live matching (useRacketList, the same picks as the current home): matching paddles
// move to the front and the rest fade. Ranking tabs sit inside the wall and open their top 5 under the tabs. All card text is
// in the server HTML (native <details>), so search engines read it; only images load late.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ThreadRow } from "../ui";
import type { PopCard, PopTab } from "../pop-data";
import { useRacketList } from "./padel-list";
import { LEVEL_OPTS, STYLE_OPTS, type Picks } from "./picks";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { th } from "../../../lib/thread/look";
import { KIND, type ForumKind } from "../../../lib/thread/forum";

const FIRST = 20, MORE = 20, TABS_AT = [10, 15];
const LEVEL = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" } as const;
const STYLE = { control: "Control", balance: "Balance", power: "Power", spin: "Spin" } as const;
const HINT_KEY = "pb-pop-hint";
export const pctOf = (c: { pos: number; mix: number; neg: number }) => { const n = c.pos + c.mix + c.neg; return n ? Math.round(c.pos / n * 100) : null; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
export const buzz = (p: number | number[] = 8) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
/** The mock's open feel (prototypes/01-home.html toggle/flip/setZip), ported as is: the zipper slider runs across first,
 *  then the card opens and every card glides from where it was to where it lands (FLIP), so nothing jumps. */
export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(.2,.8,.2,1)";
export function rectsOf(wall: HTMLElement | null) { const m = new Map<string, DOMRect>();
  wall?.querySelectorAll<HTMLElement>("[data-pid]").forEach(el => m.set(el.dataset.pid!, el.getBoundingClientRect())); return m; }
export function flipFrom(wall: HTMLElement | null, before: Map<string, DOMRect>) {
  if (!wall || reduced()) return;
  wall.querySelectorAll<HTMLElement>("[data-pid]").forEach(el => { if (el.hidden) return; const a = before.get(el.dataset.pid!), c = el.getBoundingClientRect();
    if (!a || !a.width) { el.animate([{ opacity: 0, transform: "translateY(-12px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: EASE }); return; }
    const dx = a.left - c.left, dy = a.top - c.top; if (Math.abs(dx) + Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 420, easing: EASE }); });
}
/** Run the zipper across `el`'s strip (360ms), then call `go` at 320ms (the mock's timing). */
export function unzip(el: HTMLElement | null, go: () => void) {
  const z = el?.querySelector<HTMLElement>(".pp-zip"), sl = z?.querySelector<HTMLElement>(".sl"), gap = z?.querySelector<HTMLElement>(".gap");
  if (!z || !sl || !gap || reduced()) return go();
  const w = z.clientWidth, o = { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" as const };
  sl.animate([{ transform: "none" }, { transform: `translateX(${w - 18}px)` }], o); gap.animate([{ width: "0" }, { width: "100%" }], o);
  setTimeout(() => { sl.getAnimations().forEach(a => a.cancel()); gap.getAnimations().forEach(a => a.cancel()); go(); }, 320);
}
export const OPEN_BUZZ = [5, 22, 5, 22, 5, 22, 5, 22, 10], CLOSE_BUZZ = [5, 16, 5, 16, 8];

/** The thin loved / mixed / not bar. */
export const Bar = ({ c }: { c: { pos: number; mix: number; neg: number } }) => <span className="pp-bar" role="img"
  aria-label={`${c.pos} loved, ${c.mix} mixed, ${c.neg} not for me`}><i className="pos" style={{ flex: c.pos }}/><i className="mix" style={{ flex: c.mix }}/><i className="neg" style={{ flex: c.neg }}/></span>;

/** The calm home (owner mock home-calm.html, 2026-12-01): the community version of the home. Real numbers only. */
export type CalmTrend = { slug: string; kind: ForumKind; title: string; who: string; topic: string | null; ago: string; replies: number };
export type CalmData = { threads: number; week: number; votes: number; trending: CalmTrend[]; discussed: string[] };
export function PopHome({ rows, cards, tabs, curated, added, counts, calm }: { rows: ThreadRow[]; cards: PopCard[]; tabs: PopTab[]; curated: string[]; added: Record<string, string>; calm?: CalmData;
  /** "2,231 reviews summed up", "3,416 player votes". */ counts: string[] }) {
  const l = useRacketList({ rows, curated, added, home: true }), { list, picks, setPicks, mine, pcts } = l;
  const byId = new Map(cards.map(c => [c.id, c]));
  const [open, setOpen] = useState<string[]>([]), [count, setCount] = useState(FIRST), [tab, setTab] = useState<string | null>(null), [hint, setHint] = useState(false);
  const wall = useRef<HTMLDivElement>(null), before = useRef<Map<string, DOMRect> | null>(null);
  /** Change the wall with the mock's FLIP: measure every card, change, then glide each from its old place. */
  const morph = (change: () => void) => { before.current = rectsOf(wall.current); change(); };
  useLayoutEffect(() => { if (before.current) { flipFrom(wall.current, before.current); before.current = null; } });
  // Where each opened card starts: its own column, pulled left only as far as it needs to fit three wide, so it opens
  // where it was tapped instead of jumping to the row's left edge (owner 2026-11-30).
  const [cols, setCols] = useState<Record<string, number>>({});
  const startCol = (el: HTMLElement | null) => { const w = el?.closest<HTMLElement>(".pp-wall") ?? wall.current; if (!el || !w) return 1;
    const n = getComputedStyle(w).gridTemplateColumns.split(" ").length, span = Math.min(3, n);
    const cw = w.clientWidth / n, at = Math.floor((el.getBoundingClientRect().left - w.getBoundingClientRect().left + cw / 2) / cw) + 1;
    return n < 3 ? 1 : Math.max(1, Math.min(at, n - span + 1)); };
  const flip = (id: string) => { setHint(false); const opening = !open.includes(id), el = document.getElementById(`card-${id}`);
    buzz(opening ? OPEN_BUZZ : CLOSE_BUZZ);
    const col = opening ? startCol(el) : 0;
    const go = () => { morph(() => { if (opening) setCols(m => ({ ...m, [id]: col })); setOpen(o => opening ? [...o, id] : o.filter(x => x !== id)); });
      if (opening) setTimeout(() => { const r = el?.getBoundingClientRect(); if (r && (r.bottom > innerHeight || r.top < 0)) el!.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" }); }, 460); };
    if (opening) unzip(el, go); else go(); };
  const flipTab = (slug: string) => { const opening = tab !== slug; buzz(opening ? OPEN_BUZZ : CLOSE_BUZZ); morph(() => setTab(opening ? slug : null)); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(o => o.slice(0, -1)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  // First visit only: a wiggle and "Tap to open ↓" on the first card.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { if (!localStorage.getItem(HINT_KEY)) { setHint(true); localStorage.setItem(HINT_KEY, "1"); } } catch { /* private mode */ } }, []);
  const shown = list.filter(r => byId.has(r.id)), total = shown.length;
  const faded = (id: string) => mine && !!pcts && (pcts.get(id) ?? 0) < 60;
  const anyPick = !!(picks.level || picks.style || picks.arm);
  // "Open its card ↓" in a ranking row: open that paddle's card in the wall and scroll to it.
  const goTo = (id: string) => { const i = shown.findIndex(r => r.id === id); if (i >= count) setCount(i + 1);
    setOpen(o => o.includes(id) ? o : [...o, id]); setTimeout(() => document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); };
  const tabRow = (i: number) => { const set = i === 0 ? tabs.slice(0, 4) : tabs.slice(4, 8); if (!set.length) return null;
    const on = set.find(t => t.slug === tab);
    return <><div key={`tabs-${i}`} className="pp-tabs-wrap">
      <div className="pp-tabs-h"><h2><span aria-hidden="true">★</span>{i === 0 ? "Rankings from player votes" : "More rankings"}</h2><span>Tap a ranking to see its top 5</span><a href={th("/rankings")}>All rankings ›</a></div>
      <div className="pp-tabs">{set.map(t => { const top = byId.get(t.ids[0] ?? ""); const p = top ? pctOf(top) : null;
        return <button key={t.slug} type="button" className="pp-tab" aria-expanded={tab === t.slug} onClick={() => flipTab(t.slug)}
          style={{ ["--band" as string]: top?.band ?? "#fff" }}>
          <span className="fan" aria-hidden="true">{t.ids.slice(0, 3).map(id => { const c = byId.get(id); return c?.pic ? <img key={id} src={c.pic} alt="" loading="lazy"/> : null; })}</span>
          <span className="tx"><strong>{t.label}</strong>{top && <span>{`#1 ${top.name}${p != null ? ` · ${p}%` : ""}`}</span>}</span>
          <span className="pm" aria-hidden="true">{tab === t.slug ? "−" : "+"}</span></button>; })}</div>
    </div>
    {/* Every ranking card is in the HTML; only the opened one shows (the mock: it joins the wall under its tab). */}
    {set.map((t, ti) => <RankCard key={t.slug} t={t} col={Math.min(ti, 2) + 1} byId={byId} on={tab === t.slug} close={() => flipTab(t.slug)} go={goTo}/>)}</>; };
  if (calm) return <CalmHome calm={calm} cards={cards} byId={byId} shown={shown.map(r => r.id)} mine={mine} picks={picks} setPicks={setPicks} anyPick={anyPick}
    open={open} cols={cols} flip={flip} tabRow={tabRow} wall={wall} total={total}/>;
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
    <div className="pp-wall" ref={wall}>
      {shown.map((r, i) => { const c = byId.get(r.id)!; const on = open.includes(c.id);
        return <PopCardView key={c.id} c={c} rank={i + 1} on={on} col={on ? cols[c.id] : undefined} hidden={i >= count} fade={faded(c.id)} hint={hint && i === 0} flip={() => flip(c.id)}
          before={TABS_AT.includes(i) && !mine ? tabRow(TABS_AT.indexOf(i)) : null}/>; })}
    </div>
    {count < total && <div className="pp-more"><button type="button" onClick={() => setCount(n => n + MORE)}>{`+ Show ${Math.min(MORE, total - count)} more`}</button></div>}
  </div></VideoProvider>;
}

/** What an opened card holds (the mock's two columns); also inside an opened ranking row. */
export function Deep({ c, go }: { c: PopCard; go?: () => void }) {
  const play = usePlay();
  return <div className="pp-deep">
          <div>
            {c.line && <p className="pp-short">{c.line}</p>}
            {(c.buy || c.skip) && <div className="pp-bs">
              {c.buy && <div className="g"><b>✓ Buy it if</b>{c.buy}</div>}
              {c.skip && <div className="r"><b>✕ Skip it if</b>{c.skip}</div>}
            </div>}
            {c.plays.length > 0 && <div className="pp-votes"><div className="h"><span>How it plays</span><span>Player votes</span></div>
              {c.plays.map(x => <div key={x.key} className="vr"><b>{x.title}</b><span className="os">{x.opts.map((o, k) =>
                <span key={o.label} className={`o${k === 0 ? " top" : ""}`}>{o.label} <em>{o.count}</em></span>)}</span></div>)}</div>}
          </div>
          <div>
            {c.reddit && <div className="pp-rd"><b>r/ Reddit &amp; forums</b>{c.reddit.mark ? (() => { const i = c.reddit.text.indexOf(c.reddit.mark);
              return <>{c.reddit.text.slice(0, i)}<mark>{c.reddit.mark}</mark>{c.reddit.text.slice(i + c.reddit.mark.length)}</>; })() : c.reddit.text}</div>}
            {c.videos.map(v => { const clip = clipOf({ kind: v.kind, url: v.url, video: v.video, creator: v.who, noEmbed: v.noEmbed });
              return <a key={v.id} className="pp-vid" href={v.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}>
                <span className="pl2" aria-hidden="true">▶</span><span><strong>{v.who}</strong>{` · “${v.quote}”`}</span>{v.len ? <em>{clock(v.len)}</em> : null}</a>; })}
            {c.price && <div className="pp-buy">{c.price.amount && <span className="price">{c.price.amount}</span>}
              <a className="amz" href={c.price.url} target="_blank" rel={c.price.rel}>{`${c.price.shop} ›`}</a></div>}
            {go && <button type="button" className="pp-go" onClick={go}>Open its card ↓</button>}
            <a className="pp-fullp" href={c.href}>Full paddle page, receipts included ›</a>
          </div>
        </div>;
}

/** showRank=false: no "#n" on the band (Keep exploring, owner 2026-12-01). No loved % ring on any card (owner 2026-12-01). */
export function PopCardView({ c, rank, showRank = true, on, col, hidden, fade, hint, flip, before }: { c: PopCard; rank: number; showRank?: boolean; on: boolean; col?: number; hidden: boolean; fade: boolean; hint: boolean; flip: () => void; before: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const p = pctOf(c), n = c.pos + c.mix + c.neg;
  // The opened part stays in the page HTML while closed (owner 2026-11-30: Google must see it); `inert` keeps it out of the
  // tab order and the screen reader until the card opens. It slides open (grid rows 0fr → 1fr), as the mock.
  return <>{before}
    <article ref={ref} id={`card-${c.id}`} data-pid={c.id} className={`pp-card${on ? " on" : ""}${fade ? " fade" : ""}${hint ? " hint" : ""}`} hidden={hidden} style={{ ["--band" as string]: c.band, ...(col ? { ["--col" as string]: String(col) } : {}) }}>
      <div className="pp-band">
        {showRank && <b className="pp-rank">{`#${rank}`}</b>}
        {c.pic ? <img src={c.pic} alt={c.name} loading={rank <= 5 ? "eager" : "lazy"}/> : <span className="pp-noimg" aria-hidden="true"/>}
      </div>
      <div className="pp-zip" aria-hidden="true"><span className="gap"/><span className="sl"/></div>
      <div className="pp-meta">
        <span className="pp-brand">{c.brand}</span>
        <h3><a href={c.href}>{c.name}</a></h3>
        <span className="pp-tags">{c.style && <span className="dk">{c.style}</span>}{c.core && <span>{c.core}</span>}{c.shape && <span>{c.shape}</span>}</span>
        {n > 0 && <><Bar c={c}/><span className="pp-n"><b>{`${c.pos} loved`}</b>{` · ${n} players`}</span></>}
        <div id={`pp-${c.id}`} className="pp-inside" {...(on ? {} : { inert: true })}><div><Deep c={c}/></div></div>
        {hint && <span className="pp-hint" aria-hidden="true">Tap to open ↓</span>}
        <button type="button" className="pp-pull" aria-expanded={on} aria-controls={`pp-${c.id}`} onClick={flip}>{on ? "− Close" : "+ Open"}</button>
      </div>
    </article></>;
}

/** An opened ranking (the mock's ranking card): band with the top three, title, counts, five rows that open in place. */
function RankCard({ t, col, byId, on, close, go }: { t: PopTab; col: number; byId: Map<string, PopCard>; on: boolean; close: () => void; go: (id: string) => void }) {
  const [row, setRow] = useState<number | null>(null);
  const rows = t.ids.slice(0, 5).map(id => byId.get(id)).filter((c): c is PopCard => !!c), top = rows[0];
  // Under its own tab (the mock: column = tab index + 1, at most 3), two columns wide.
  return <article data-pid={`rk-${t.slug}`} className={`pp-card pp-rk${on ? " on" : ""}`} hidden={!on} style={{ ["--band" as string]: top?.band ?? "#fff", gridColumn: `${col} / span 2` }}>
    <div className="pp-band"><span className="pp-kick">★ Ranking</span>
      <span className="pp-fan" aria-hidden="true">{rows.slice(0, 3).map(c => c.pic ? <img key={c.id} src={c.pic} alt="" loading="lazy"/> : null)}</span></div>
    <div className="pp-zip" aria-hidden="true"><span className="gap"/><span className="sl"/></div>
    <div className="pp-meta">
      <h3><a href={t.href}>{t.label}</a></h3>
      <span className="pp-n">{`${t.n} paddles · ranked by player votes`}</span>
      <span className="pp-proof"><span>{`Scored by ${t.votes.toLocaleString("en-US")} player votes`}</span></span>
      <div className="pp-rrows">{rows.map((c, k) => { const o = row === k, p = pctOf(c);
        return <div key={c.id} className={`it${o ? " on" : ""}`}>
          <div className="rr"><span className="n">{k + 1}</span><span className="ph">{c.pic ? <img src={c.pic} alt="" loading="lazy"/> : null}</span>
            <button type="button" className="nm" aria-expanded={o} onClick={() => setRow(o ? null : k)}><strong>{c.name}</strong><span>{`${c.brand} · ${c.pos} loved`}</span></button>
            {p != null && <span className="sc">{`${p}%`}</span>}
            {c.price ? <a className="pr" href={c.price.url} target="_blank" rel={c.price.rel}>{`${c.price.amount ?? "Price"} ›`}</a> : <span/>}
            <button type="button" className="ipull" aria-expanded={o} aria-label={`${o ? "Close" : "Open"} ${c.name}`} onClick={() => setRow(o ? null : k)}>{o ? "−" : "+"}</button></div>
          <div className="det" {...(o ? {} : { inert: true })}><div><Deep c={c} go={() => go(c.id)}/></div></div>
        </div>; })}</div>
      <a className="pp-fullp" href={t.href}>Open the full ranking, receipts included ›</a>
      <button type="button" className="pp-pull" aria-expanded={on} onClick={close}>− Close</button>
    </div>
  </article>;
}

const TCAV = ["#ffe4c7", "#e0f2fe", "#fef3c7", "#fce7f3", "#bbf7d0", "#ede9fe", "#ccfbf1", "#fde68a"];
const tcav = (n: string) => TCAV[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TCAV.length]!;
const popUrl = (h: string) => `${th(h)}?view=pop`;
/** The calm home's page: the mock's sections (top, finder, gsec headers, comm2, allp; pop-hc.css, scoped to .ppc) around the
 *  home wall's approved cards and ranking tiles (pop.css, each in its own .pp box so the two stylesheets never meet). */
function CalmHome({ calm, cards, byId, shown, mine, picks, setPicks, anyPick, open, cols, flip, tabRow, wall, total }: {
  calm: CalmData; cards: PopCard[]; byId: Map<string, PopCard>; shown: string[]; mine: boolean;
  picks: Picks; setPicks: (p: Partial<Picks>) => void; anyPick: boolean;
  open: string[]; cols: Record<string, number>; flip: (id: string) => void; tabRow: (i: number) => ReactNode; wall: React.RefObject<HTMLDivElement | null>; total: number }) {
  const [ask, setAsk] = useState("");
  // Top voted: most loved first; with a pick, the top 5 by the match (the live Quick match logic), a full row (owner 2026-12-02).
  const top = anyPick && mine ? shown.slice(0, 5) : [...cards].sort((a, b) => b.pos - a.pos).slice(0, 5).map(c => c.id);
  const talk = calm.discussed.filter(id => byId.has(id) && !top.includes(id)).slice(0, 5);
  const card = (id: string, i: number) => { const c = byId.get(id)!, on = open.includes(id);
    return <PopCardView key={id} c={c} rank={i + 1} showRank={!anyPick} on={on} col={on ? cols[id] : undefined} hidden={false} fade={false} hint={false} flip={() => flip(id)} before={null}/>; };
  const pickWords = [picks.level ? LEVEL[picks.level] : null, picks.style ? STYLE[picks.style] : null, picks.arm ? "Arm comfort" : null].filter(Boolean).join(" + ");
  return <VideoProvider><div className="ppc" ref={wall}>
    <div className="top"><h1>The pickleball paddle <span>community</span></h1>
      <p>Players sharing what they actually play. Every ranking here comes from player votes, plus YouTube and Reddit reviews.</p>
      <div className="counts"><a className="cnt" href={popUrl("/forum")}>{calm.threads > 0 ? <><b>{calm.threads}</b>{` community ${calm.threads === 1 ? "thread" : "threads"} · join ›`}</> : "Join the community ›"}</a>
        {calm.week > 0 && <span><b>{calm.week}</b>{` new ${calm.week === 1 ? "post" : "posts"} this week`}</span>}<span><b>{calm.votes.toLocaleString("en-US")}</b> player votes</span></div></div>
    <section className="finder" id="finder" aria-label="Find my paddle"><div className="fq"><span className="tag">FIND MY PADDLE</span>
      <span className="grp"><strong>I’m</strong>{LEVEL_OPTS.map(v => <button key={v} type="button" className="chip" aria-pressed={picks.level === v} onClick={() => setPicks({ level: picks.level === v ? null : v })}>{LEVEL[v]}</button>)}</span>
      <span className="sep"/>
      <span className="grp"><strong>I want</strong>{STYLE_OPTS.map(v => <button key={v} type="button" className="chip" aria-pressed={picks.style === v} onClick={() => setPicks({ style: picks.style === v ? null : v })}>{STYLE[v]}</button>)}
        <button type="button" className="chip" aria-pressed={picks.arm} onClick={() => setPicks({ arm: !picks.arm })}>Arm comfort</button></span>
      <span className="fhint">{anyPick ? <button type="button" className="chip" onClick={() => setPicks({ level: null, style: null, arm: false })}>Reset</button> : "Pick one or both to see the top 5"}</span></div></section>
    <div className="gsec"><h2>{anyPick ? `★ Top 5 for ${pickWords}` : "★ Top voted by the community"}</h2>
      <span>{anyPick ? "by your match, from player votes" : `Most loved across ${calm.votes.toLocaleString("en-US")} player votes`}</span><a href={popUrl("/rankings/best-pickleball-paddles")}>Full ranking ›</a></div>
    <div className="pp"><div className="pp-wall">{top.map(card)}</div></div>
    <section className="comm2" id="comm" aria-label="Community"><div className="ch2"><h2>💬 From the community</h2>
      {calm.threads > 0 && <span className="live"><i/>{`${calm.threads} ${calm.threads === 1 ? "thread" : "threads"}${calm.week ? ` · ${calm.week} new this week` : ""}`}</span>}</div>
      <div className="askrow"><input value={ask} onChange={e => setAsk(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && ask.trim()) location.href = `${popUrl("/forum/new")}&t=${encodeURIComponent(ask.trim())}`; }}
        placeholder="Ask a question, share a tip or review your paddle…" aria-label="Your question"/>
        <a className="post" href={`${popUrl("/forum/new")}${ask.trim() ? `&t=${encodeURIComponent(ask.trim())}` : ""}`}>Post</a></div>
      {calm.trending.length > 0 ? <h3 className="trh">🔥 Trending this week</h3> : <p className="trh" style={{ textTransform: "none", fontFamily: "inherit", fontSize: 15, fontWeight: 500, letterSpacing: 0 }}>No posts yet. Ask the first question and players who own the paddles can answer.</p>}
      {calm.trending.length > 0 && <div className="tlist">{calm.trending.map(t => <a key={t.slug} className="tl" href={popUrl(`/forum/${t.slug}`)}>
        <span className="cav" style={{ width: 32, height: 32, background: tcav(t.who), fontSize: 13 }}>{(t.who.trim()[0] ?? "?").toUpperCase()}</span>
        <span className="tlt"><strong>{t.title}</strong><small><span className="ty" style={{ background: KIND[t.kind].bg, color: KIND[t.kind].fg }}>{KIND[t.kind].label}</span>
          {[t.who, t.topic, t.ago].filter(Boolean).join(" · ")}</small></span>
        <span className="trn"><b>{t.replies}</b>{t.replies === 1 ? "reply" : "replies"}</span></a>)}</div>}
      <a className="go2" href={popUrl("/forum")}>Go to the community ›</a></section>
    <div className="pp"><div className="pp-wall">{tabRow(0)}{tabRow(1)}</div></div>
    {talk.length > 0 && <><div className="gsec"><h2>💬 Most discussed this week</h2><span>The paddles players are talking about in the community right now</span>
      <a href={popUrl("/forum")}>Go to the community ›</a></div>
      <div className="pp"><div className="pp-wall">{talk.map(card)}</div></div></>}
    <a className="allp" href={popUrl("/paddles")}>{`See all ${total} paddles, with filters ›`}</a>
  </div></VideoProvider>;
}
