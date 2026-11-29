"use client";
// "What people said" on the energy paddle page (owner 2026-11-29: "lets try this as well", handoff 10 mock): filter chips, the
// Reddit and forums card beside the first review (a big video card), then "Unzip all N reviews" opens every other review as
// compact cards (quote, + stood out, − trade-off, our summary behind a toggle, the link to the original). A filter shows its
// matching cards straight away. "See the reviews ↓" links (#cr-<id>) open the list and scroll to the card.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { STANCE_LABEL, platform, type ReviewEntry } from "../../../lib/thread/creators";
import { thumbOf } from "../../../lib/thread/web-sources";

type Stance = "pos" | "mix" | "neg";
type Src = "youtube" | "blog" | "tiktok";
const OUT = { target: "_blank", rel: "noopener nofollow" } as const;
const day = (d: string) => { const t = new Date(d); return isNaN(+t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); };
const clock = (s: number | null) => s == null ? null : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const go = (x: ReviewEntry) => x.kind === "youtube" ? "Watch on YouTube ↗" : x.kind === "tiktok" ? "Watch on TikTok ↗" : "Read the review ↗";
/** The card's big line: the reviewer's real quote, else our one-line key point. */
const lead = (x: ReviewEntry) => x.quote ? `“${x.quote}”` : x.keyPoint ?? x.short;

function Meta({ x, icon = true }: { x: ReviewEntry; icon?: boolean }) {
  return <div className="er-meta">
    {icon ? <span className={`er-ic ${x.kind}`} aria-hidden="true">{x.kind === "youtube" ? "▶" : x.kind === "tiktok" ? "♪" : "✎"}</span> : null}
    {x.profile ? <a className="er-who" href={x.profile}>{x.creator}</a> : <strong className="er-who">{x.creator}</strong>}
    <span className={`er-take ${x.stance}`}>{STANCE_LABEL[x.stance as Stance]}</span>
    <span className="er-src">{`${platform(x)} · ${day(x.date)}`}</span>
  </div>;
}
function Body({ x }: { x: ReviewEntry }) {
  return <>
    <p className="er-q">{lead(x)}</p>
    {x.stood && <div className="er-pm"><b className="pos">+</b> {x.stood}</div>}
    {x.trade && <div className="er-pm"><b className="neg">−</b> {x.trade}</div>}
    {x.summary && <details className="er-sum"><summary>Our summary</summary><p>{x.summary}{x.more ? ` ${x.more}` : ""}</p></details>}
  </>;
}

export function EnergyReviews({ reviews, reddit, sub }: { reviews: ReviewEntry[]; reddit: ReactNode; sub: string }) {
  const [only, setOnly] = useState<Stance | null>(null), [src, setSrc] = useState<Src | null>(null), [open, setOpen] = useState(false);
  // A "See the reviews ↓" link to a card that is still zipped opens the list, then scrolls to the card.
  useEffect(() => {
    const jump = () => { const h = location.hash; if (!h.startsWith("#cr-")) return;
      setOnly(null); setSrc(null); setOpen(true);
      setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
    jump(); window.addEventListener("hashchange", jump);
    const click = (e: MouseEvent) => { const a = (e.target as HTMLElement).closest?.("a[href^='#cr-']"); if (a && a.getAttribute("href") === location.hash) jump(); };
    document.addEventListener("click", click);
    return () => { window.removeEventListener("hashchange", jump); document.removeEventListener("click", click); };
  }, []);
  const count = (f: (x: ReviewEntry) => boolean) => reviews.filter(f).length;
  const stances = (["pos", "mix", "neg"] as const).map(k => [k, count(x => x.stance === k)] as const).filter(x => x[1] > 0);
  const srcs = (["youtube", "blog", "tiktok"] as const).map(k => [k, count(x => x.kind === k)] as const).filter(x => x[1] > 0);
  const list = useMemo(() => reviews.filter(x => (!only || x.stance === only) && (!src || x.kind === src)), [reviews, only, src]);
  const filtered = !!(only || src);
  const first = filtered ? null : reviews[0] ?? null;
  const rest = filtered ? list : reviews.slice(1);
  const thumb = first?.kind === "youtube" ? thumbOf(first.url) : first?.cover ?? null;
  const chip = (on: boolean, label: string, click: () => void) => <button key={label} type="button" className="er-chip" aria-pressed={on} onClick={click}>{label}</button>;
  return <section id="reviews" className="er">
    <div className="en-h2"><h2>What people said</h2><span>{sub}</span></div>
    <div className="er-chips" role="group" aria-label="Filter reviews">
      {chip(!filtered, `All (${reviews.length})`, () => { setOnly(null); setSrc(null); })}
      {stances.map(([k, n]) => chip(only === k, `${STANCE_LABEL[k]} (${n})`, () => setOnly(only === k ? null : k)))}
      {srcs.length > 1 && srcs.map(([k, n]) => chip(src === k, `${k === "youtube" ? "YouTube" : k === "blog" ? "Blog" : "TikTok"} (${n})`, () => setSrc(src === k ? null : k)))}
    </div>
    {first && <div className={`er-top${reddit ? "" : " one"}`}>
      {reddit && <div className="er-rd">{reddit}</div>}
      <article id={`cr-${first.id}`} className="er-big">
        {thumb && <a className="er-thumb" href={first.url} {...OUT} aria-label={`Open ${first.creator}'s ${first.kind === "blog" ? "review" : "video"}`}>
          <img src={thumb} alt="" loading="lazy"/><span className="er-play" aria-hidden="true"/>{clock(first.len) && <span className="er-len">{clock(first.len)}</span>}</a>}
        <div className="er-big-b">
          <Meta x={first} icon={false}/>
          <Body x={first}/>
          {first.bestFor && <div className="er-best">{`Best for: ${first.bestFor.who}`}</div>}
          <a className="er-go" href={first.url} {...OUT}>{go(first)}</a>
        </div>
      </article>
    </div>}
    {(open || filtered) && rest.length > 0 && <div className="er-grid">{rest.map(x => <article key={x.id} id={`cr-${x.id}`} className="er-card">
      <Meta x={x}/>
      <Body x={x}/>
      <a className="er-go" href={x.url} {...OUT}>{go(x)}</a>
    </article>)}</div>}
    {filtered && rest.length === 0 && <p className="er-none">No reviews match this filter.</p>}
    {!filtered && reviews.length > 1 && <button type="button" className="er-unzip" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? "Zip reviews back ▴" : `Unzip all ${reviews.length} reviews ▾`}</button>}
  </section>;
}
