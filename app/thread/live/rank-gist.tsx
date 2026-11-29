"use client";
// The +/− quick look on PickleballRecs ranking rows (app/thread/list-gist.ts builds the data; owner mock 2026-11-29).
import { useRef, type ReactNode } from "react";
import { th } from "../../../lib/thread/look";
import type { Gist } from "../list-gist";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";

const TAKE = { pos: "Loved it", mix: "Mixed", neg: "Not for me" } as const;
const SRC = { youtube: "YouTube", tiktok: "TikTok", blog: "Blog" } as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const month = (d: string) => { const m = /^(\d{4})-(\d{2})/.exec(d); return m ? `${MONTHS[+m[2]! - 1]} ${m[1]}` : ""; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
/** Text with its phrases in the plain yellow highlight (the product page's marker). */
function marked(t: string, marks: string[]): ReactNode {
  const out: ReactNode[] = []; let rest = t, k = 0;
  for (;;) { let at = -1, hit = "";
    for (const m of marks) { const i = m ? rest.indexOf(m) : -1; if (i >= 0 && (at < 0 || i < at)) { at = i; hit = m; } }
    if (at < 0) { out.push(rest); return <>{out}</>; }
    out.push(rest.slice(0, at), <mark key={k++}>{hit}</mark>); rest = rest.slice(at + hit.length); }
}
/** The quick look (owner mock 2026-11-29): why it ranks here, then three boxes (the short version with People like / warn;
 *  Forums & Reddit; expert lists and the reviewers' grades), then every review as a card in a sideways row. All text is in
 *  the HTML (the row is a native <details>); only images load late. */
export function GistBody(props: { g: Gist; href: string; why: string }) {
  return <VideoProvider><GistInner {...props}/></VideoProvider>;
}
function GistInner({ g, href, why }: { g: Gist; href: string; why: string }) {
  // A video card opens in the page's own player (as on the product page), not on YouTube; ctrl/cmd-click still opens a tab.
  const play = usePlay(), strip = useRef<HTMLDivElement>(null);
  const slide = (d: number) => { const el = strip.current; if (el) el.scrollBy({ left: d * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" }); };
  const vids = g.cards.filter(c => c.kind !== "blog").length, blogs = g.cards.length - vids;
  const side = g.experts.length > 0 || g.rates.length > 0;
  return <div className="rk5-gb">
    {g.why && <p className="why"><b>{why}</b>{g.why}</p>}
    {(g.short || g.reddit || side) && <div className={`boxes${g.short && g.reddit ? "" : " two"}`}>
      {g.short && <section className="bx sv"><h4>The short version</h4><p>{marked(g.short.text, g.short.marks)}</p>
        {(g.like.length > 0 || g.warn.length > 0) && <div className="lw">
          {g.like.length > 0 && <div><b className="pos">People like</b><ul>{g.like.map(t => <li key={t}><i aria-hidden="true">+</i>{t}</li>)}</ul></div>}
          {g.warn.length > 0 && <div><b className="neg">People warn</b><ul>{g.warn.map(t => <li key={t}><i aria-hidden="true">−</i>{t}</li>)}</ul></div>}
        </div>}</section>}
      {g.reddit && <section className="bx rd"><span className="src"><span className="ic" aria-hidden="true">r/</span><strong>Forums &amp; Reddit</strong></span>
        <p className="hd">{g.reddit.head}</p><p>{marked(g.reddit.text, g.reddit.marks)}</p><span className="ft">From forums and Reddit</span></section>}
      {side && <div className="col">
        {g.experts.length > 0 && <section className="bx xp"><span className="src"><span className="ic" aria-hidden="true">★</span><strong>Expert lists</strong></span>
          <ul>{g.experts.map(x => <li key={x.outlet}><strong>{x.outlet}</strong>{` · ${x.pick}`}</li>)}</ul></section>}
        {g.rates.length > 0 && <section className="bx rt"><strong className="t">Reviewers rate it</strong>
          <ul>{g.rates.map(x => <li key={x.label}><span>{x.label}</span><span className={`gr ${x.k}`}>{x.word}</span></li>)}</ul></section>}
      </div>}
    </div>}
    {g.cards.length > 0 && <section className="vr">
      <div className="vr-h"><h4>Video &amp; blog reviews</h4><span>{[vids && `${vids} ${vids === 1 ? "video" : "videos"}`, blogs && `${blogs} ${blogs === 1 ? "blog" : "blogs"}`].filter(Boolean).join(" · ")}</span>
        {g.cards.length > 2 && <span className="ar"><button type="button" aria-label="Earlier reviews" onClick={() => slide(-1)}>‹</button><button type="button" aria-label="More reviews" onClick={() => slide(1)}>›</button></span>}</div>
      <div className="gq-strip" ref={strip}>{g.cards.map(c => { const clip = clipOf({ kind: c.kind, url: c.url, video: c.video, creator: c.who, noEmbed: c.noEmbed });
        return <article key={c.id} className="vc">
          <a className="im" href={c.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)} aria-label={`${c.who} on ${SRC[c.kind]}`}>
            {c.thumb ? <img src={c.thumb} alt="" loading="lazy" width={320} height={180}/> : <span className="ph" aria-hidden="true">{SRC[c.kind]}</span>}
            {clip && <i className="play" aria-hidden="true"/>}{c.len ? <span className="len">{clock(c.len)}</span> : null}</a>
          <div className="bd">
            <span className="who"><strong>{c.who}</strong><span className={`tk ${c.stance}`}>{TAKE[c.stance]}</span><span className="m">{[SRC[c.kind], month(c.date)].filter(Boolean).join(" · ")}</span></span>
            {c.quote && <p className="q">{`“${c.quote}”`}</p>}
            {c.plus && <p className="pl"><i aria-hidden="true">+</i>{c.plus}</p>}
            {c.minus && <p className="mn"><i aria-hidden="true">−</i>{c.minus}</p>}
            <a className="go" href={c.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}>{`${c.kind === "blog" ? "Read the review" : `Watch on ${SRC[c.kind]}`} ↗`}</a>
          </div></article>; })}</div>
    </section>}
    <a className="full" href={th(href)}>Full page ›</a>
  </div>;
}

