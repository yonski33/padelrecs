"use client";
// The v4 ranking list (owner handoff "pickleballrecs-handoff 2", design 04 "Ranking - Best for spin", 2026-12-05), PickleballRecs
// only: level tabs (All players · Beginner · Intermediate · Advanced, from each paddle's levels), then one row per paddle: rank,
// photo, name (shape tag), its line, % loved and opinions, the list's own count (spin votes, loved it…) with a bar against the
// top row, the share behind it, and the price with the shop link. The tabs filter in the browser on the rows the server sent.
import { useState } from "react";
import { th } from "../../../lib/thread/look";
import type { V4Shop } from "../row-links";

export type V4RankRow = { id: string; name: string; href: string; pic: string | null; shape: string | null; line: string | null;
  pos: number; mix: number; neg: number; levels: string[];
  /** The list's count for this row (spin votes, loved it) and its share, as words ("38% of voters picked spin"). */ count: number; share: string | null;
  shop: V4Shop | null };
const LEVELS: [string | null, string][] = [[null, "All players"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]];
const plural = (n: number, one: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : `${one}s`}`;
const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

export function V4RankList({ rows, unit, sorted, people, item }: { rows: V4RankRow[]; unit: string; sorted: string; people: string; item: string }) {
  const [lv, setLv] = useState<string | null>(null);
  const shown = lv ? rows.filter(r => r.levels.includes(lv)) : rows, top = Math.max(1, ...shown.map(r => r.count));
  const tabs = LEVELS.filter(([k]) => !k || rows.some(r => r.levels.includes(k)));
  return <section className="v4r-card v4r-list">
    <div className="v4r-lh">{tabs.length > 1 ? <div className="v4r-seg" role="group" aria-label="Level">{tabs.map(([k, t]) =>
      <button key={t} type="button" aria-pressed={lv === k} onClick={() => setLv(k)}>{t}</button>)}</div> : <span/>}
      <span className="v4r-sorted">{sorted}</span></div>
    {shown.map((r, i) => { const o = r.pos + r.mix + r.neg;
      return <div key={r.id} className={`v4r-row${i === 0 ? " first" : ""}`}>
        <span className="v4r-rk">{i + 1}</span>
        <a className="v4r-ph" href={th(r.href)} tabIndex={-1} aria-hidden="true">{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : <span className="th-ph"/>}</a>
        <div className="v4r-tx">
          <div className="v4r-nm"><a href={th(r.href)}>{r.name}</a>{r.shape && <span className="v4r-tag">{r.shape}</span>}</div>
          {r.line && <span className="v4r-ln">{r.line}</span>}
          <span className="v4r-meta">{o > 0 && <>{`${unit === "loved it" ? "" : `${Math.round((100 * r.pos) / o)}% loved it overall · `}${plural(o, "opinion")} · `}</>}<a href={th(r.href)}>{`${item[0]!.toUpperCase()}${item.slice(1)} page`}</a></span>
        </div>
        <div className="v4r-n">
          <div className="v4r-big"><strong>{r.count.toLocaleString("en-US")}</strong><span>{unit}</span></div>
          <div className="v4r-bar" aria-hidden="true"><i style={{ width: `${Math.round((100 * r.count) / top)}%` }}/></div>
          {r.share && <span className="v4r-share">{r.share}</span>}
          {r.shop && <div className="v4r-buy">{r.shop.usd != null ? <strong>{money(r.shop.usd)}</strong> : <span/>}
            <a href={r.shop.url} target="_blank" rel={r.shop.rel}>{r.shop.where === "Amazon" ? "Check price on Amazon" : r.shop.where === "Check price" ? "Check price" : `Check price at ${r.shop.where}`}</a></div>}
        </div>
      </div>; })}
    {shown.length === 0 && <p className="v4r-none">{`No ${people} at this level have rated a ${item} on this list yet.`}</p>}
  </section>;
}
