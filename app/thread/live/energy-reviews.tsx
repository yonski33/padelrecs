"use client";
// "What people said" on the energy paddle page as ONE list (owner 2026-11-29: "too many boxes and sections"). One row per
// source: Reddit and forums, the expert lists, then every reviewer (photo, name, take, one line). A tap opens the row in
// place: Reddit's full summary, the expert picks, or the reviewer's full card (the previous design's card: video playing in
// the page, quote, summary, links). Reddit starts open. The first ROWS_FIRST rows show, "Show all N" grows the list in place.
// Filter chips filter the reviewer rows. "See the reviews ↓" links (#cr-<id>) open that reviewer's row and scroll to it.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { STANCE_LABEL, type ReviewEntry } from "../../../lib/thread/creators";
import { Card } from "./creator-reviews";
import { VideoProvider } from "./video-overlay";

type Stance = "pos" | "mix" | "neg";
type Src = "youtube" | "blog" | "tiktok";
/** Rows (Reddit and expert lists included) before "Show all N". */
const ROWS_FIRST = 8;
const ini = (n: string) => n.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");
const srcName = (k: string) => k === "youtube" ? "YouTube" : k === "tiktok" ? "TikTok" : "Blog";

export type ExtraRow = { sub: string; take: string; tone: Stance | "xp"; line: string; body: ReactNode };

export function EnergyReviews({ reviews, sub, lines, reddit, experts }: { reviews: ReviewEntry[]; sub: string;
  /** Each review's one-line key point. */ lines: Record<string, string>;
  /** The Reddit and forums row (starts open) and the expert lists row; null when the paddle has none. */
  reddit: ExtraRow | null; experts: ExtraRow | null }) {
  const [only, setOnly] = useState<Stance | null>(null), [src, setSrc] = useState<Src | null>(null);
  const [all, setAll] = useState(false), [openIds, setOpenIds] = useState<Set<string>>(() => new Set(["reddit"]));
  const [lit, setLit] = useState<string | null>(null);
  const toggle = (id: string) => setOpenIds(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // "See the reviews ↓" (How it plays) and other #cr- links: open that reviewer's row, then scroll to it.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#cr-"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute("href")!.slice(4); if (!reviews.some(r => r.id === id)) return;
      e.preventDefault(); setOnly(null); setSrc(null); setAll(true); setOpenIds(s => new Set(s).add(id));
      setTimeout(() => { document.getElementById(`row-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `#cr-${id}`); setLit(id); setTimeout(() => setLit(null), 2600); }, 60); };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [reviews]);
  const count = (f: (x: ReviewEntry) => boolean) => reviews.filter(f).length;
  const stances = (["pos", "mix", "neg"] as const).map(k => [k, count(x => x.stance === k)] as const).filter(x => x[1] > 0);
  const srcs = (["youtube", "blog", "tiktok"] as const).map(k => [k, count(x => x.kind === k)] as const).filter(x => x[1] > 0);
  const filtered = !!(only || src);
  const list = useMemo(() => reviews.filter(x => (!only || x.stance === only) && (!src || x.kind === src)), [reviews, only, src]);
  const extras = filtered ? [] : ([reddit && { id: "reddit", av: <span className="av rd" aria-hidden="true">r/</span>, name: "Reddit and forums", ...reddit },
    experts && { id: "experts", av: <span className="av xp" aria-hidden="true">★</span>, name: "Expert lists", ...experts }]
    .filter(Boolean) as (ExtraRow & { id: string; av: ReactNode; name: string })[]);
  const total = extras.length + list.length;
  const cut = all || filtered ? Infinity : Math.max(0, ROWS_FIRST - extras.length);
  const row = (id: string, av: ReactNode, name: string, subLine: string, take: string, tone: string, line: string, body: ReactNode) => {
    const on = openIds.has(id);
    // A native <details> (owner OK 2026-11-29): the full review text is in the page HTML even while closed, so search
    // engines read it; the open state is still driven from React.
    return <details key={id} id={`row-${id}`} open={on} className={`ew-row${on ? " on" : ""}${lit === id ? " lit" : ""}`}>
      <summary className="ew-sum" onClick={e => { e.preventDefault(); toggle(id); }}>
        <span className="who">{av}<span className="nm"><strong>{name}</strong><span>{subLine}</span></span></span>
        <span className={`tk ${tone}`}>{take}</span>
        <span className="ln">{line}</span>
        <span className="pm" aria-hidden="true"/>
      </summary>
      <div className="ew-body">{body}</div>
    </details>; };
  const chip = (on: boolean, label: string, click: () => void) => <button key={label} type="button" className="er-chip" aria-pressed={on} onClick={click}>{label}</button>;
  return <VideoProvider><section id="reviews" className="er">
    <div className="en-h2"><h2>What people said</h2><span>{sub}</span></div>
    <div className="er-chips" role="group" aria-label="Filter reviews">
      {chip(!filtered, `All (${reviews.length})`, () => { setOnly(null); setSrc(null); })}
      {stances.map(([k, n]) => chip(only === k, `${STANCE_LABEL[k]} (${n})`, () => setOnly(only === k ? null : k)))}
      {srcs.length > 1 && srcs.map(([k, n]) => chip(src === k, `${srcName(k)} (${n})`, () => setSrc(src === k ? null : k)))}
    </div>
    <div className="ew">
      {extras.map(x => row(x.id, x.av, x.name, x.sub, x.take, x.tone, x.line, x.body))}
      {list.map((x, i) => i >= cut ? <div key={x.id} hidden>{row(x.id,
        x.avatar ? <img className="av" src={x.avatar} alt="" width={30} height={30} loading="lazy"/> : <span className={`av ${x.stance}`} aria-hidden="true">{ini(x.creator)}</span>,
        x.creator, srcName(x.kind), STANCE_LABEL[x.stance as Stance], x.stance, lines[x.id] ?? x.short,
        <Card x={x} lit={false}/>)}</div> : row(x.id,
        x.avatar ? <img className="av" src={x.avatar} alt="" width={30} height={30} loading="lazy"/> : <span className={`av ${x.stance}`} aria-hidden="true">{ini(x.creator)}</span>,
        x.creator, srcName(x.kind), STANCE_LABEL[x.stance as Stance], x.stance, lines[x.id] ?? x.short,
        <Card x={x} lit={false}/>))}
      {filtered && list.length === 0 && <p className="er-none">No reviews match this filter.</p>}
      {!filtered && total > ROWS_FIRST && <div className="ew-f"><button type="button" className="er-unzip" aria-expanded={all}
        onClick={() => { if (all) document.getElementById("reviews")?.scrollIntoView({ block: "start" }); setAll(!all); }}>
        {all ? "Show fewer ▴" : `Show all ${reviews.length} reviews ▾`}</button></div>}
    </div>
  </section></VideoProvider>;
}
