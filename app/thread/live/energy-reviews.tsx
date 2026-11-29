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

/** At a glance rows shown before "Show all N". */
const GLANCE_FIRST = 5;
const ini = (n: string) => n.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("");

export function EnergyReviews({ reviews, reddit, sub, lines }: { reviews: ReviewEntry[]; reddit: ReactNode; sub: string;
  /** Each review's one-line key point, for At a glance (owner 2026-11-29). */ lines: Record<string, string> }) {
  const [only, setOnly] = useState<Stance | null>(null), [src, setSrc] = useState<Src | null>(null), [open, setOpen] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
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
  const first = filtered ? null : reviews[0] ?? null;
  const rest = filtered ? list : reviews.slice(1);
  const chip = (on: boolean, label: string, click: () => void) => <button key={label} type="button" className="er-chip" aria-pressed={on} onClick={click}>{label}</button>;
  return <VideoProvider><section id="reviews" className="er">
    <div className="en-h2"><h2>What people said</h2><span>{sub}</span></div>
    <div className="er-chips" role="group" aria-label="Filter reviews">
      {chip(!filtered, `All (${reviews.length})`, () => { setOnly(null); setSrc(null); })}
      {stances.map(([k, n]) => chip(only === k, `${STANCE_LABEL[k]} (${n})`, () => setOnly(only === k ? null : k)))}
      {srcs.length > 1 && srcs.map(([k, n]) => chip(src === k, `${k === "youtube" ? "YouTube" : k === "blog" ? "Blog" : "TikTok"} (${n})`, () => setSrc(src === k ? null : k)))}
    </div>
    {first && <div className={`er-top${reddit ? "" : " one"}`}>
      {reddit && <div className="er-rd">{reddit}</div>}
      <div className="er-first"><Card x={first} lit={lit === first.id}/></div>
    </div>}
    {/* At a glance (owner 2026-11-29): one line per remaining reviewer, a tap opens the reviews at that card. The first
        reviewer (shown above), Reddit and the expert lists are left out: they are already on screen. */}
    {!filtered && !open && rest.length > 0 && <div className="er-gl">
      <div className="er-gl-h"><strong>At a glance</strong><span>One line from more reviewers. Tap one to jump to their review.</span></div>
      {rest.slice(0, GLANCE_FIRST).map(x => <a key={x.id} className="er-gl-r" href={`#cr-${x.id}`}>
        <span className="who">{x.avatar ? <img className="av" src={x.avatar} alt="" width={28} height={28} loading="lazy"/> : <span className={`av ${x.stance}`} aria-hidden="true">{ini(x.creator)}</span>}
          <span className="nm"><strong>{x.creator}</strong><span>{x.kind === "youtube" ? "YouTube" : x.kind === "tiktok" ? "TikTok" : "Blog"}</span></span></span>
        <span className={`tk ${x.stance}`}>{STANCE_LABEL[x.stance as Stance]}</span>
        <span className="ln">{lines[x.id] ?? x.short}</span>
        <span className="ar" aria-hidden="true">›</span>
      </a>)}
      {/* One way to see more (owner 2026-11-29: two buttons were confusing): the box ends with Unzip, which opens every review. */}
      <div className="er-gl-f"><button type="button" className="er-unzip" aria-expanded={false} onClick={() => setOpen(true)}>{`Unzip all ${reviews.length} reviews ▾`}</button></div>
    </div>}
    {(open || filtered) && rest.length > 0 && <div className="er-list">{rest.map(x => <Card key={x.id} x={x} lit={lit === x.id}/>)}</div>}
    {filtered && rest.length === 0 && <p className="er-none">No reviews match this filter.</p>}
    {!filtered && open && <button type="button" className="er-unzip" aria-expanded={true} onClick={() => { setOpen(false); document.getElementById("reviews")?.scrollIntoView({ block: "start" }); }}>Zip reviews back ▴</button>}
  </section></VideoProvider>;
}
