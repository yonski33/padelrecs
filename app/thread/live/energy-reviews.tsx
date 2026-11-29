"use client";
// "What people said" on the energy paddle page (owner 2026-11-29, handoff 10 mock): filter chips, the Reddit and forums card
// beside the first review, then "Unzip all N reviews". The review cards are the previous design's full cards (owner 2026-11-29:
// "show the full youtube cards like the previous design"): thumbnail playing in the page, chapters, quote, boxes, summary with
// Read more. The first one sits beside Reddit in a narrower version (energy.css .er-first). A filter shows its matching cards
// straight away. "See the reviews ↓" links (#cr-<id>) open the list and scroll to the card.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { STANCE_LABEL, type ReviewEntry } from "../../../lib/thread/creators";
import { Card } from "./creator-reviews";
import { VideoProvider } from "./video-overlay";

type Stance = "pos" | "mix" | "neg";
type Src = "youtube" | "blog" | "tiktok";

const ini = (n: string) => n.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");

/** At a glance rows before "Show all N". */
const GLANCE_FIRST = 5;
/** Review cards shown under At a glance before Unzip (owner 2026-11-29: "the first row of videos"). */
const CARDS_FIRST = 2;

export function EnergyReviews({ reviews, reddit, side, sub, lines }: { reviews: ReviewEntry[]; reddit: ReactNode; sub: string;
  /** Beside the Reddit card: the expert lists box (owner 2026-11-29). */ side?: ReactNode;
  /** Each review's one-line key point, for At a glance (owner 2026-11-29). */ lines: Record<string, string> }) {
  const [only, setOnly] = useState<Stance | null>(null), [src, setSrc] = useState<Src | null>(null), [open, setOpen] = useState(false);
  const [lit, setLit] = useState<string | null>(null), [gAll, setGAll] = useState(false);
  // A "See the reviews ↓" link to a card that is still zipped opens the list, then scrolls to the card and lights it briefly.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#cr-"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute("href")!.slice(4); if (!reviews.some(r => r.id === id)) return;
      e.preventDefault(); setOnly(null); setSrc(null); setOpen(true);
      setTimeout(() => { document.getElementById(`cr-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `#cr-${id}`); setLit(id); setTimeout(() => setLit(null), 2600); }, 60); };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [reviews]);
  const count = (f: (x: ReviewEntry) => boolean) => reviews.filter(f).length;
  const stances = (["pos", "mix", "neg"] as const).map(k => [k, count(x => x.stance === k)] as const).filter(x => x[1] > 0);
  const srcs = (["youtube", "blog", "tiktok"] as const).map(k => [k, count(x => x.kind === k)] as const).filter(x => x[1] > 0);
  const filtered = !!(only || src);
  const list = useMemo(() => reviews.filter(x => (!only || x.stance === only) && (!src || x.kind === src)), [reviews, only, src]);
  const shown = filtered ? list : reviews;
  const chip = (on: boolean, label: string, click: () => void) => <button key={label} type="button" className="er-chip" aria-pressed={on} onClick={click}>{label}</button>;
  // At a glance (owner 2026-11-29): the reviewers' side beside Reddit's, one line each, a tap opens the reviews at that card.
  const glance = <div className="er-gl">
    <div className="er-gl-h"><strong>At a glance</strong><span>{"One line from each reviewer. Tap one to jump to their review."}</span></div>
    <div className="er-gl-list">{(gAll ? reviews : reviews.slice(0, GLANCE_FIRST)).map(x => <a key={x.id} className="er-gl-r" href={`#cr-${x.id}`}>
      <span className="who">{x.avatar ? <img className="av" src={x.avatar} alt="" width={28} height={28} loading="lazy"/> : <span className={`av ${x.stance}`} aria-hidden="true">{ini(x.creator)}</span>}
        <span className="nm"><strong>{x.creator}</strong><span>{x.kind === "youtube" ? "YouTube" : x.kind === "tiktok" ? "TikTok" : "Blog"}</span></span></span>
      <span className={`tk ${x.stance}`}>{STANCE_LABEL[x.stance as Stance]}</span>
      <span className="ln">{lines[x.id] ?? x.short}</span>
      <span className="ar" aria-hidden="true">›</span>
    </a>)}</div>
    {/* Expand in place (owner 2026-11-29: no scrolling box). */}
    {reviews.length > GLANCE_FIRST && <button type="button" className="er-gl-more" onClick={() => setGAll(!gAll)}>{gAll ? "Show fewer ↑" : `Show all ${reviews.length} ↓`}</button>}
  </div>;
  return <VideoProvider><section id="reviews" className="er">
    <div className="en-h2"><h2>What people said</h2><span>{sub}</span></div>
    <div className="er-chips" role="group" aria-label="Filter reviews">
      {chip(!filtered, `All (${reviews.length})`, () => { setOnly(null); setSrc(null); })}
      {stances.map(([k, n]) => chip(only === k, `${STANCE_LABEL[k]} (${n})`, () => setOnly(only === k ? null : k)))}
      {srcs.length > 1 && srcs.map(([k, n]) => chip(src === k, `${k === "youtube" ? "YouTube" : k === "blog" ? "Blog" : "TikTok"} (${n})`, () => setSrc(src === k ? null : k)))}
    </div>
    {/* Top row (owner 2026-11-29): what players say (Reddit) beside what reviewers say (At a glance); the full cards below. */}
    {/* Top row (owner 2026-11-29): Reddit beside the expert lists; At a glance under them, full width. */}
    {!filtered && (reddit || side) && <div className={`er-top${reddit && side ? "" : " one"}`}>
      {reddit && <div className="er-rd">{reddit}</div>}
      {side}
    </div>}
    {!filtered && glance}
    {shown.length > 0 && <div className="er-list">{(open || filtered ? shown : shown.slice(0, CARDS_FIRST)).map(x => <Card key={x.id} x={x} lit={lit === x.id}/>)}</div>}
    {filtered && shown.length === 0 && <p className="er-none">No reviews match this filter.</p>}
    {/* One way to open the cards (owner 2026-11-29). */}
    {!filtered && reviews.length > CARDS_FIRST && <button type="button" className="er-unzip" aria-expanded={open} onClick={() => { if (open) document.getElementById("reviews")?.scrollIntoView({ block: "start" }); setOpen(!open); }}>
      {open ? "Zip reviews back ▴" : `Unzip ${reviews.length - CARDS_FIRST} more reviews ▾`}</button>}
  </section></VideoProvider>;
}
