"use client";
// PickleballRecs "pop" creators list and creator page: the mock itself (pickleballrecs-handoff prototypes/06-creators.html),
// its markup and class names copied from its render code (crCard, indexHTML, creatorHTML, mrRow) and its own stylesheet
// (pop-cr.css, scoped to .pkc), filled with the live creator data (pop-creators-data.ts). Kept from the owner's rulings: real
// channel pictures, not the mock's initials (2026-12-01); no loved % rings; no "we/us"; Compare waits for its phase.
// Every card's quick look and every review's opened part are in the HTML (Google), `inert` while closed.
import { useRef, useState } from "react";
import type { CrCard, CrKind, CrPage, CrReview } from "../pop-creators-data";
import type { PopCard } from "../pop-data";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { KeepExploring } from "./pop-ranking";
import { th } from "../../../lib/thread/look";
import { buzz, reduced } from "./pop-home";

const BANDS = ["#e9f7a3", "#e0f2fe", "#fde68a", "#fce7f3", "#dcfce7", "#ede9fe", "#ffedd5", "#e2e8f0", "#fef9c3", "#fee2e2"];
const PLAT: Record<CrKind, string> = { youtube: "YouTube", tiktok: "TikTok", blog: "Blog" };
const ICON: Record<CrKind, string> = { youtube: "▶", blog: "✎", tiktok: "♪" };
const VCOL = { pos: ["#dcfce7", "#166534", "Loved it"], mix: ["#fef3c7", "#854d0e", "Mixed"], neg: ["#fee2e2", "#991b1b", "Not for me"] } as const;
const PAGE = 10;
const pop = (href: string) => `${th(href)}?view=pop`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const initials = (n: string) => n.replace(/[’']s\b/, "").split(/\s+/).map(w => w.charAt(0)).join("").slice(0, 2).toUpperCase();

/** The mock's avatar badge (initials + platform dot), with the creator's real channel picture inside when there is one. */
function Av({ name, kind, src, size, bg }: { name: string; kind: CrKind; src: string | null; size: number; bg: string }) {
  const [broken, setBroken] = useState(false);
  return <span className="av" style={{ width: size, height: size, fontSize: Math.round(size * .36), background: bg }}>
    {src && !broken ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)}/> : initials(name)}
    <i className={`pf ${kind}`}>{ICON[kind]}</i></span>;
}
const Vbar = ({ l, m, n }: { l: number; m: number; n: number }) => <span className="vb3"><i style={{ flex: l, background: "#22c55e" }}/><i style={{ flex: m, background: "#facc15" }}/><i style={{ flex: Math.max(n, .001), background: "#f87171" }}/></span>;

/** The mock's toggle(): the zipper runs first, then the card opens in place with the others moving (FLIP). */
function useCards() {
  const grid = useRef<HTMLDivElement>(null), [open, setOpen] = useState<Record<string, boolean>>({});
  const rects = () => { const m = new Map<string, DOMRect>(); grid.current?.querySelectorAll<HTMLElement>(".p").forEach(el => m.set(el.dataset.id!, el.getBoundingClientRect())); return m; };
  const flip = (b: Map<string, DOMRect>) => { if (reduced()) return; requestAnimationFrame(() => grid.current?.querySelectorAll<HTMLElement>(".p").forEach(el => {
    const a = b.get(el.dataset.id!), c = el.getBoundingClientRect(); if (!a) return; const dx = a.left - c.left, dy = a.top - c.top; if (Math.abs(dx) + Math.abs(dy) < 1) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); })); };
  const toggle = (id: string) => { const on = !open[id], el = grid.current?.querySelector<HTMLElement>(`[data-id="${id}"]`); buzz(on ? [5, 22, 5, 22, 5, 22, 10] : [5, 16, 5, 16, 8]);
    const go = () => { const b = rects(); setOpen(o => ({ ...o, [id]: on })); flip(b); };
    const z = el?.querySelector<HTMLElement>(".zip"); if (reduced() || !on || !z) return go();
    const s = z.querySelector<HTMLElement>(".sl")!, g = z.querySelector<HTMLElement>(".gap")!, w = z.clientWidth;
    s.animate([{ transform: "none" }, { transform: `translateX(${w - 18}px)` }], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
    g.animate([{ width: "0" }, { width: "100%" }], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
    setTimeout(() => { s.getAnimations().forEach(a => a.cancel()); g.getAnimations().forEach(a => a.cancel()); go(); }, 320); };
  return { grid, open, toggle, setOpen };
}

export function PopCreators({ list }: { list: CrCard[] }) {
  const [plat, setPlat] = useState<"All" | CrKind>("All"), [sort, setSort] = useState<"reviews" | "loved" | "subs">("reviews"), [count, setCount] = useState(PAGE);
  const { grid, open, toggle, setOpen } = useCards();
  const bandOf = new Map(list.map((c, i) => [c.slug, BANDS[i % BANDS.length]!]));
  const shown = list.filter(c => plat === "All" || c.kind === plat).sort((a, b) => sort === "reviews" ? b.n - a.n : sort === "loved" ? b.pos / b.n - a.pos / a.n : b.subsN - a.subsN);
  const pick = (f: () => void) => { f(); setOpen({}); setCount(PAGE); buzz([6]); };
  return <VideoProvider><div className="pkc">
    <nav className="crumbs" id="crumbs" aria-label="Breadcrumb"><a href={pop("/")}>Home</a> › <span>Creators</span></nav>
    <div id="grid" ref={grid}><div id="view">
      <div className="ctop"><h1>The reviewers behind <span>every pick</span></h1><p>The YouTubers, bloggers and TikTokers whose paddle reviews PickleballRecs sums up: what each one loved, and how often they agree with everyone else. Tap + to peek, or open a creator.</p>
        <div className="counts"><span><b>{list.length}</b> creators with 5+ reviews</span></div></div>
      <section className="match cmatch"><span className="tag">FILTER</span><span className="grp"><strong>Platform</strong>{(["All", "youtube", "tiktok", "blog"] as const).map(v =>
        <button key={v} type="button" className="chip" aria-pressed={plat === v} onClick={() => pick(() => setPlat(v))}>{v === "All" ? "All" : PLAT[v]}</button>)}</span><span className="sep"/>
        <span className="grp"><strong>Sort</strong>{([["reviews", "Most reviews"], ["loved", "Most positive"], ["subs", "Biggest audience"]] as const).map(([k, l]) =>
          <button key={k} type="button" className="chip" aria-pressed={sort === k} onClick={() => pick(() => setSort(k))}>{l}</button>)}</span>
        <span className="info">{`Showing ${Math.min(count, shown.length)} of ${shown.length} creators`}</span></section>
      <div className="grid" id="cgrid">{shown.length ? shown.map((c, k) => <CreatorCard key={c.slug} c={c} k={k + 1} band={bandOf.get(c.slug)!} on={!!open[`c-${c.slug}`]} hidden={k >= count}
        toggle={() => toggle(`c-${c.slug}`)}/>) : <p className="muted" style={{ gridColumn: "1/-1" }}>No creators on this platform yet.</p>}</div>
      {shown.length > count && <button type="button" className="pull" style={{ maxWidth: 340, margin: "18px auto 0", display: "block" }} onClick={() => setCount(n => n + PAGE * 2)}>{`+ Show ${shown.length - count} more creators`}</button>}
    </div></div>
  </div></VideoProvider>;
}

function CreatorCard({ c, k, band, on, hidden, toggle }: { c: CrCard; k: number; band: string; on: boolean; hidden: boolean; toggle: () => void }) {
  const play = usePlay(), lp = c.n ? Math.round(100 * c.pos / c.n) : null, id = `c-${c.slug}`;
  return <article className={`p cr${on ? " open" : ""}`} data-id={id} hidden={hidden}>
    <div className="band" style={{ background: band }}><span className="crk">{`#${k}`}</span><Av name={c.name} kind={c.kind} src={c.avatar} size={84} bg={band}/></div>
    <div className="zip" aria-hidden="true"><span className="gap" style={on ? { width: "100%" } : undefined}/><span className="sl" style={on ? { left: "auto", right: 0 } : undefined}/></div>
    <div className="body"><span className="brand">{`${PLAT[c.kind].toUpperCase()}${c.subs ? ` · ${c.subs} SUBS` : ""}`}</span><h2><a href={pop(`/creators/${c.slug}`)}>{c.name}</a></h2>
      <Vbar l={c.pos} m={c.mix} n={c.neg}/><span className="votes"><b>{c.n}</b>{` paddle reviews${lp != null ? ` · ${lp}% loved` : ""}`}</span>
      <div className="inside" id={`in-${id}`}><div inert={!on}><div className="cqin">
        <div className="cqv">{(["pos", "mix", "neg"] as const).map(s => <span key={s} style={{ background: VCOL[s][0], color: VCOL[s][1] }}><b>{c[s]}</b>{s === "pos" ? " loved" : s === "mix" ? " mixed" : " not"}</span>)}</div>
        {c.favs.length > 0 && <><b className="cqh">Favourites</b>{c.favs.map(f => <span key={f} className="cqf">{`♥ ${f}`}</span>)}</>}
        {c.latest && <><b className="cqh">Latest review</b><a className="vid" href={c.latest.url} target="_blank" rel="noopener nofollow"
          onClick={playClick(play, clipOf({ kind: c.latest.kind, url: c.latest.url, video: c.latest.video, creator: c.name }))}><span className="pl2">▶</span><span><strong>{c.name}</strong>{` · “${c.latest.quote}”`}</span>{c.latest.len ? <em>{clock(c.latest.len)}</em> : null}</a></>}
        {c.agree != null && <p className="muted">Agrees with other reviewers <b>{`${c.agree}%`}</b> of the time.</p>}
        <a className="amz cqgo" href={pop(`/creators/${c.slug}`)}>{`Open ${c.name} ›`}</a></div></div></div>
      <button type="button" className="pull" aria-expanded={on} aria-controls={`in-${id}`} onClick={toggle}><span className="o"/><span className="lbl">{on ? "− Close" : "+ Quick look"}</span></button></div>
  </article>;
}

export function PopCreator({ d, loved }: { d: CrPage; loved: PopCard[] }) {
  const [vf, setVf] = useState<"All" | "pos" | "mix" | "neg">("All"), [mr, setMr] = useState<Record<string, boolean>>({}), [count, setCount] = useState(PAGE);
  const c = d.c, total = c.pos + c.mix + c.neg, words = c.name.split(" "), tail = words.length > 1 ? words.pop()! : "", head = words.join(" ");
  const rows = d.reviews.filter(r => vf === "All" || r.stance === vf);
  const left = <><h3 className="rh">Similar taste <small>agree most often</small></h3>
    {d.similar.map((s, k) => <a key={s.slug} className="simc" href={pop(`/creators/${s.slug}`)}><Av name={s.name} kind={s.kind} src={s.avatar} size={36} bg={["#fde68a", "#dcfce7", "#e0f2fe", "#fce7f3"][k % 4]!}/>
      <span><strong>{s.name}</strong><small>{`Same take on ${s.same} of ${s.shared} shared paddles`}</small></span><em>{`${Math.round(100 * s.same / s.shared)}%`}</em></a>)}
    <h3 className="rh" style={{ marginTop: 18 }}>Top reviewers <small>by reviews</small></h3>
    {d.top.map((t, k) => <a key={t.slug} className="simc" href={pop(`/creators/${t.slug}`)}><Av name={t.name} kind={t.kind} src={t.avatar} size={36} bg={BANDS[k + 1]!}/>
      <span><strong>{t.name}</strong><small>{`${t.n} reviews · ${Math.round(100 * t.pos / t.n)}% loved`}</small></span></a>)}</>;
  const right = <>
    <div className="rbox"><b className="h">Watch them</b><p>Channel links open in a new tab.</p>
      <a className="amz" href={d.channel} target="_blank" rel="noopener nofollow" style={{ display: "block", textAlign: "center", marginBottom: 6 }}>{`${ICON[c.kind]} ${PLAT[c.kind]}${c.subs ? ` · ${c.subs}` : ""}`}</a>
      {d.links.map(l => <a key={l.url} className="amz" href={l.url} target="_blank" rel="noopener nofollow" style={{ display: "block", textAlign: "center", background: "#fff", marginBottom: 6 }}>{l.label}</a>)}</div>
    {c.agree != null && <div className="rbox"><b className="h">How often they agree</b><div className="agr"><span style={{ ["--v" as string]: c.agree }}/><b>{`${c.agree}%`}</b></div>
      <p>{`They agree with most other reviewers ${c.agree}% of the time. Of their ${c.n} reviews, ${c.mix} ${c.mix === 1 ? "is" : "are"} “mixed” and ${c.neg} ${c.neg === 1 ? "is" : "are"} “not for me”.`}</p></div>}
    <div className="rbox"><b className="h">How creators are summed up</b><p>Each review is watched or read, summed up in a few lines and its take tagged. Creators never pay to be listed. Some links are affiliate links.</p>
      <a href={pop("/how-rankings")} style={{ fontWeight: 800, fontSize: 13 }}>How it works ›</a></div></>;
  return <VideoProvider><div className="pkc">
    <nav className="crumbs" id="crumbs" aria-label="Breadcrumb"><a href={pop("/")}>Home</a> › <a href={pop("/creators")}>Creators</a> › <span>{c.name}</span></nav>
    <div id="grid"><div id="view">
      <div className="lp"><aside className="rail left">{left}</aside><div>
        <article className="rhero"><div className="rband chero"><Av name={c.name} kind={c.kind} src={c.avatar} size={96} bg="#fff"/>
          <div><span className="rkick">{`★ CREATOR · ${PLAT[c.kind].toUpperCase()}${c.subs ? ` · ${c.subs} SUBS` : ""}`}</span><h1>{head ? <>{`${head} `}<span>{tail}</span></> : <span>{tail || c.name}</span>}</h1>
            {d.bio && <p className="tl">{d.bio}</p>}{d.topics.length > 0 && <div className="rstat">{d.topics.map(t => <span key={t}>{t}</span>)}</div>}</div></div>
          <div className="cstats"><div><b>{c.n}</b><small>reviews</small></div>{d.since && <div><b>{d.since}</b><small>reviewing since</small></div>}
            <div className="wide"><Vbar l={c.pos} m={c.mix} n={c.neg}/><small><b style={{ color: "#166534" }}>{`${c.pos} loved it`}</b>{" · "}<b style={{ color: "#854d0e" }}>{`${c.mix} mixed`}</b>{" · "}<b style={{ color: "#991b1b" }}>{`${c.neg} not for me`}</b></small></div>
            {c.agree != null && <div><b>{`${c.agree}%`}</b><small>agrees with other reviewers</small></div>}</div>
          {d.favs.length > 0 && <div className="sec"><h2>Their favourites <small>{`the ${d.favs.length === 1 ? "paddle" : `${d.favs.length} paddles`} they rate highest`}</small></h2><div className="favs">
            {d.favs.map((f, k) => <div key={f.href} className="fav"><span className="fn">{`♥ ${k + 1}`}</span><a className="fart" href={pop(f.href)} style={{ background: "#f4f4f5" }} tabIndex={-1} aria-hidden="true">{f.pic ? <img src={f.pic} alt="" loading="lazy"/> : null}</a>
              <small>{f.brand}</small><strong><a href={pop(f.href)}>{f.name}</a></strong><p>{f.line}</p>
              {f.price && <a className="amz" href={f.price.url} target="_blank" rel={f.price.rel}>Check price ›</a>}</div>)}</div></div>}
          <div className="sec"><h2>All reviews <small>{`${total} · summaries written by PickleballRecs`}</small></h2>
            <div className="vfil">{(["All", "pos", "mix", "neg"] as const).map(v => <button key={v} type="button" className="chip" aria-pressed={vf === v} onClick={() => { setVf(v); setMr({}); setCount(PAGE); buzz([6]); }}>
              {v === "All" ? "All" : VCOL[v][2]} <small>{v === "All" ? total : c[v]}</small></button>)}</div>
            <div className="rlist">{rows.map((r, k) => <ReviewRow key={r.id} r={r} who={c.name} on={!!mr[r.id]} hidden={k >= count} set={() => { buzz(mr[r.id] ? [5, 16, 8] : [5, 22, 5, 22, 10]); setMr(m => ({ ...m, [r.id]: !m[r.id] })); }}/>)}</div>
            {rows.length > count && <button type="button" className="pull" style={{ marginTop: 10 }} onClick={() => setCount(n => n + PAGE)}>{`+ Show ${Math.min(PAGE, rows.length - count)} more reviews`}</button>}</div>
        </article></div><aside className="rail right">{right}</aside></div>
      {loved.length > 0 && <div className="pp pp-keepw morew"><KeepExploring cards={loved} title="Paddles they loved" sub="Their loved paddles, newest review first."/></div>}
    </div></div>
  </div></VideoProvider>;
}

function ReviewRow({ r, who, on, hidden, set }: { r: CrReview; who: string; on: boolean; hidden: boolean; set: () => void }) {
  const play = usePlay(), v = VCOL[r.stance];
  const clip = clipOf({ kind: r.kind, url: r.url, video: r.video, creator: who });
  return <div className={`rr${on ? " on" : ""}`} data-v={v[2]} hidden={hidden}><div className="rrh cr2">
    <button type="button" className="rrm" aria-expanded={on} onClick={set}><span className="rdate">{r.date}</span><span className="rart" style={{ background: "#f4f4f5" }}>{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : null}</span>
      <span className="rnm"><small>{r.brandLine}</small><strong>{r.product}</strong><em>{`“${r.line}”`}</em></span><span className="vpill" style={{ background: v[0], color: v[1] }}>{v[2]}</span></button>
    {r.price ? <a className="rpr" href={r.price.url} target="_blank" rel={r.price.rel}>Check price ›</a> : <span/>}
    <button type="button" className="ipl2" aria-expanded={on} aria-label={`${on ? "Close" : "Open"} review`} onClick={set}>{on ? "−" : "+"}</button></div>
    <div className="rrd"><div inert={!on}><div className="rin2">
      <a className="vid" href={r.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}><span className="pl2">{r.kind === "blog" ? "✎" : "▶"}</span><span><strong>{who}</strong>{` · “${r.line}”`}</span>{r.len ? <em>{clock(r.len)}</em> : null}</a>
      {(r.liked || r.flagged) && <div className="bs2"><div className="g"><b>✓ WHAT THEY LIKED</b>{r.liked ?? "—"}</div><div className="r"><b>✕ WHAT THEY FLAGGED</b>{r.flagged ?? "—"}</div></div>}
      <div className="rfoot"><span className="med">{`Summary written by PickleballRecs from their ${r.kind === "blog" ? "review" : "video"}`}</span><a href={pop(r.href)} className="fullp2">Full paddle page ›</a></div>
    </div></div></div>
  </div>;
}

