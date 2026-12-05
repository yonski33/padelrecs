"use client";
// "N reviews at a glance" (paddle page v3, owner handoff 2026-11-26): the first rows, then "Show all N ↓" / "Show fewer ↑".
// The rows are server-rendered links to the review cards (live/creator-reviews.tsx opens and scrolls to the card); this only
// toggles how many show, in the browser, so the page's cache is untouched. With `step` (PickleballRecs v4, owner 2026-12-05) the
// button shows that many more at a time ("Show 10 more ↓") instead of the whole list at once, then "Show fewer ↑" at the end.
import { useState, type ReactNode } from "react";

export function GlanceTable({ title, sub, head, rows, first = 3, step, boxed = false, className = "thc-box1 flush thc-glance" }: { title: string; sub: string; head: ReactNode; rows: ReactNode[]; first?: number;
  /** Rows added per tap; none = all at once. */ step?: number;
  /** The rows and the button in one framed box, the button in a footer strip (PickleballRecs v4, owner 2026-12-05). */ boxed?: boolean;
  /** Paddle page v13: a part of the "What everyone says" card, not a box of its own. */ className?: string }) {
  const [shown, setShown] = useState(first);
  const all = shown >= rows.length, more = Math.min(step ?? rows.length, rows.length - shown);
  return <section id="creators" className={className}>
    <div className="thc-h rule"><strong>{title}</strong><span>{sub}</span></div>
    {head}
    {(() => { const tog = rows.length > first && <button type="button" className="thc-g-tog" aria-expanded={all}
      onClick={() => setShown(all ? first : step ? shown + more : rows.length)}>
      {all ? "Show fewer ↑" : step ? `Show ${more} more ↓` : `Show all ${rows.length} ↓`}</button>;
      return boxed ? <div className="thc-g-box">{rows.slice(0, shown)}{tog && <div className="thc-g-foot">{tog}</div>}</div> : <>{rows.slice(0, shown)}{tog}</>; })()}
  </section>;
}
