"use client";
// The v4 creators index (owner handoff "pickleballrecs-handoff 2", design 05 "Creators", 2026-12-05), PickleballRecs only:
// the title with a platform switch (All · YouTube · Blog · TikTok, the ones present) and a sort switch (Most reviews · Most
// positive), then a 3-column grid of creator cards (avatar, name, platform · subscribers · reviews, the takes bar and counts)
// and "Show more creators". Filters and sort run in the browser on the list the server sent. No scores.
import { useState } from "react";
import { th } from "../../../lib/thread/look";
import { Avatar } from "./creator-reviews";

export type V4Creator = { slug: string; name: string; kind: "youtube" | "blog" | "tiktok"; avatar: string | null; meta: string; n: number; pos: number; mix: number; neg: number };
const PLATFORM = { youtube: "YouTube", blog: "Blog", tiktok: "TikTok" } as const;
const STEP = 15;

export function V4Creators({ list, lead, count }: { list: V4Creator[]; lead: string; count: string }) {
  const [kind, setKind] = useState<V4Creator["kind"] | null>(null), [sort, setSort] = useState<"reviews" | "positive">("reviews"), [n, setN] = useState(STEP);
  const kinds = (Object.keys(PLATFORM) as V4Creator["kind"][]).filter(k => list.some(c => c.kind === k));
  const shown = list.filter(c => !kind || c.kind === kind)
    .sort((a, b) => sort === "positive" ? b.pos / b.n - a.pos / a.n || b.n - a.n : b.n - a.n || b.pos - a.pos);
  return <main className="th-main v4k">
    <section className="v4k-top">
      <div className="v4k-hd"><h1>Creators</h1><p>{lead}</p><span>{count}</span></div>
      <div className="v4k-sw">
        {kinds.length > 1 && <div className="v4k-seg" role="group" aria-label="Platform">{[null, ...kinds].map(k =>
          <button key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setN(STEP); }}>{k ? PLATFORM[k] : "All"}</button>)}</div>}
        <div className="v4k-seg" role="group" aria-label="Sort creators">{([["reviews", "Most reviews"], ["positive", "Most positive"]] as const).map(([k, t]) =>
          <button key={k} type="button" aria-pressed={sort === k} onClick={() => { setSort(k); setN(STEP); }}>{t}</button>)}</div>
      </div>
    </section>
    <div className="v4k-grid">{shown.slice(0, n).map(c => <a key={c.slug} className="v4k-c" href={th(`/creators/${c.slug}`)}>
      <Avatar name={c.name} kind={c.kind} src={c.avatar}/>
      <span className="b"><strong>{c.name}</strong><span className="m">{c.meta}</span>
        <span className="bar" aria-hidden="true">{c.pos > 0 && <i className="p" style={{ flex: c.pos }}/>}{c.mix > 0 && <i className="x" style={{ flex: c.mix }}/>}{c.neg > 0 && <i className="n" style={{ flex: c.neg }}/>}</span>
        <span className="t"><strong>{c.pos}</strong>{` loved · ${c.mix} mixed · ${c.neg} not for them`}</span></span>
      <span className="go" aria-hidden="true">›</span>
    </a>)}</div>
    {shown.length > n && <div className="v4k-more"><button type="button" onClick={() => setN(x => x + STEP * 2)}>Show more creators</button></div>}
  </main>;
}
