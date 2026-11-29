// The "energy" paddle page (owner pilot 2026-11-29, mock: handoff 10 PB-Paddle-Pop.dc.html, Coral Pro 16mm). A variant of the
// v13 paddle page for the pilot paddles only (lib/thread/sites.ts ENERGY_PILOT); every other paddle keeps v13, so the two can
// be compared at the December check. creator-page.tsx works out the data and the live pieces (price box, fit check, review
// list, vote box, discussion) and hands them here; this file only lays them out as the mock does.
// The mock's rule clashes, fixed (PM 2026-11-29):
//  1. One hero number at most: the players' loved share, only from PLAYERS_MIN votes; the reviewers' side is a word.
//  2. "Reviewers' take", never "verdict".
//  3. Reddit and forums: named in the built-on box with no count.
//  4. How it plays: rows under COVER_MIN covering reviews are left out (agree-grade.ts); the players' bar per row only from
//     PLAYERS_MIN votes, else the cell stays empty (no "No player vote yet" walls). No players column if no row has one.
//  5. Phones: the table stacks per point (energy.css), no sideways scroll.
//  6. One line per point in the table; the long quotes stay in What people said.
import type { ReactNode } from "react";
import { splitText, type Grade, type Lean, type Split } from "../../lib/thread/agree-grade";
import "./energy.css";

export type EnergyRow = { key: string; label: string; grade: Grade; split: Split; line: ReactNode; lean: Lean | null; apart: string | null; /** The first covering review in the row's lean, for "See the reviews". */ first: string | null };
export type EnergyCompare = { key: string; href: string; pic: string | null; brand: string | null; name: string; men: number; plus: string | null; minus: string | null; line: string | null };
export type EnergyMore = { key: string; href: string; pic: string | null; brand: string | null; name: string; line: string | null;
  loved: { pct: number; n: number } | null; price: string | null };
export type EnergyPick = { key: string; badge: string; outlet: string; list: string; reason: string | null; url: string; watch: boolean };

const KEYS = ["pos", "mix", "neg"] as const;
const num = (n: number) => n.toLocaleString("en-US");

/** The players' loved share as a ring (the page's one hero number). */
function Ring({ pct, label }: { pct: number; label: string }) {
  const c = 2 * Math.PI * 34, on = (c * pct) / 100;
  return <span className="en-ring"><svg viewBox="0 0 100 100" width="86" height="86" role="img" aria-label={label}>
    <circle cx="50" cy="50" r="44" fill="#fff" stroke="#18181b" strokeWidth="3"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="#f1ece0" strokeWidth="12"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray={`${on.toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 50 50)"/>
    <circle cx="50" cy="50" r="28" fill="none" stroke="#18181b" strokeWidth="2"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke="#18181b" strokeWidth="2"/>
  </svg><span className="en-ring-n">{`${pct}%`}</span></span>;
}

export function EnergyPage(p: {
  brand: string | null; title: string; thick: string | null; tags: { t: string; on?: boolean }[]; tldr: string | null; pic: string | null; alt: string;
  badge: string | null; newer: ReactNode;
  votes: { pos: number; mix: number; neg: number; total: number }; playersMin: number; person: string; people: string;
  reviews: { pos: number; mix: number; neg: number; total: number; word: string };
  price: ReactNode; built: { v: number | null; l: string }[]; howHref: string;
  headline: string | null; also: string | null;
  rows: EnergyRow[]; fit: ReactNode; compared: EnergyCompare[]; more: EnergyMore[]; glimpse: ReactNode; xp: ReactNode;
  feed: ReactNode; vote: ReactNode; discussion: ReactNode; sticky: ReactNode;
}) {
  const v = p.votes, hero = v.total >= p.playersMin, pct = v.total ? Math.round((100 * v.pos) / v.total) : 0;
  const withPlayers = p.rows.some(r => r.lean);
  return <div className="en">
    <section id="thc-top" className="en-head">
      <div className="en-photo">
        {p.badge && <span className="en-badge">{p.badge}</span>}
        {p.pic ? <img src={p.pic} alt={p.alt}/> : <span className="th-ph" aria-hidden="true"/>}
      </div>
      <div className="en-main">
        {p.brand && <span className="en-brand">{p.brand}</span>}
        <h1>{p.title}{p.thick && <>{" "}<span className="en-thick">{p.thick}</span></>}</h1>
        {p.tags.length > 0 && <div className="en-tags">{p.tags.map(t => <span key={t.t} className={t.on ? "on" : undefined}>{t.t}</span>)}</div>}
        {p.tldr && <p className="en-tldr">{p.tldr}</p>}
        {p.newer}
        <div className="en-scores">
          {/* Players: the one hero number, from PLAYERS_MIN votes; under that, a word and the vote link. */}
          <div className="en-score">
            {hero && <Ring pct={pct} label={`${pct} percent of ${num(v.total)} ${p.people} loved it`}/>}
            <div className="en-score-m">
              <span className="en-cap">{`${p.people.toUpperCase()} · ${num(v.total)} ${v.total === 1 ? "VOTE" : "VOTES"}`}</span>
              {hero ? <><span className="en-bar" aria-hidden="true">{KEYS.map(k => v[k] > 0 && <i key={k} className={k} style={{ flex: v[k] }}/>)}</span>
                <span className="en-cnt"><strong>{`${num(v.pos)} loved`}</strong>{` · ${num(v.mix)} mixed · ${num(v.neg)} not for me`}</span></>
                : <strong className="en-word">{v.total ? "Too few votes yet" : "No votes yet"}</strong>}
              <a href="#vote">Vote ↓</a>
            </div>
          </div>
          {/* Reviewers: a word, never a second big number (PM 2026-11-29). */}
          <div className="en-score">
            <div className="en-score-m">
              <span className="en-cap">{`REVIEWERS · ${p.reviews.total} REVIEWS`}</span>
              <strong className="en-word">{p.reviews.word}</strong>
              <span className="en-bar" aria-hidden="true">{KEYS.map(k => p.reviews[k] > 0 && <i key={k} className={k} style={{ flex: p.reviews[k] }}/>)}</span>
              <span className="en-cnt">{KEYS.filter(k => p.reviews[k] > 0).map(k => `${p.reviews[k]} ${k === "pos" ? "loved it" : k === "mix" ? "mixed" : "not for me"}`).join(" · ")}</span>
              <a href="#reviews">Read reviews ↓</a>
            </div>
          </div>
        </div>
      </div>
      <div className="en-side">
        {p.price}
        {p.built.length > 0 && <div className="en-built">
          <div className="en-built-h"><strong>WHAT THIS IS BUILT ON</strong><a href={p.howHref}>How it works ›</a></div>
          <div className="en-built-g">{p.built.map(b => <span key={b.l}>{b.v != null ? <strong>{num(b.v)}</strong> : <strong className="ic" aria-hidden="true">r/</strong>}<span>{b.l}</span></span>)}</div>
        </div>}
      </div>
    </section>

    {(p.headline || p.also) && <section className="en-short" aria-label="The short version">
      <span className="en-short-t">THE SHORT VERSION</span>
      {p.headline && <p>{p.headline}</p>}
      {p.also && <span className="en-also">{`Also worth knowing: ${p.also[0]!.toLowerCase()}${p.also.slice(1)}`}</span>}
    </section>}

    {p.rows.length > 0 && <section className="en-how">
      <div className="en-h2"><h2>How it plays</h2><span>{withPlayers ? `Reviewers' take, point by point. Tap + for ${p.person} votes` : "Reviewers' take, point by point"}</span></div>
      <div className="en-table np">
        <div className="en-tr en-th" aria-hidden="true"><span>POINT</span><span>REVIEWERS</span><span>WHAT PEOPLE SAY</span><span/></div>
        {/* Each row opens with + (owner 2026-11-29: "add the + we already have"), the same panel as the v13 short version:
            the covering reviews' blocks and split, the players' three options with counts, the disagreement in words. */}
        {p.rows.map(r => <details key={r.key} className="en-row">
          <summary className="en-tr">
            <span className="en-pt">{r.label}</span>
            <span className="en-gr-c"><span className={`en-gr ${r.grade.k}`}>{r.grade.word}</span>
              <span className="en-gr-n">{`${r.split.pos + r.split.mix + r.split.neg} reviews`}</span>
              {/* Players only where they disagree with the reviewers (owner 2026-11-29); the bar itself is in the + panel. */}
              {r.apart && r.lean && <span className={`en-pl-pill ${r.lean.side}`}>{`Players: ${r.lean.text.toLowerCase()}`}</span>}</span>
            <span className="en-say">{r.line}</span>
            <span className="en-pm" aria-hidden="true"/>
          </summary>
          <div className="en-pan">
            <span className="who">Reviewers</span>
            <span className="b"><span className="blocks" aria-hidden="true">{KEYS.flatMap(k => Array.from({ length: r.split[k] }, (_, i) => <i key={`${k}${i}`} className={k}/>))}</span>
              <span className="cap">{splitText(r.split, p.reviews.total)}</span></span>
            {r.lean && <><span className="who">{p.people}</span>
              <span className="b"><span className="bar3" aria-hidden="true">{r.lean.parts.map(x => x.count > 0 && <i key={x.key} className={x.tone} style={{ flex: x.count }}/>)}</span>
                <span className="cap">{`${r.lean.text} · ${r.lean.parts.map(x => `${x.count.toLocaleString("en-US")} ${x.label.toLowerCase()}`).join(", ")}`}</span></span></>}
            {r.apart && <span className="apart">{r.apart}</span>}
            {r.first && <a className="go" href={`#cr-${r.first}`}>See the reviews ↓</a>}
          </div>
        </details>)}
      </div>
    </section>}

    {/* A glimpse of what people said (owner 2026-11-29): Reddit beside the best video review, then a link to the full list. */}
    {p.glimpse}

    {p.fit && <section className="en-fit">{p.fit}</section>}

    {(p.compared.length > 0 || p.xp) && <section className={`en-cmp${p.compared.length > 0 && p.xp ? "" : " one"}`}>
      {p.compared.length > 0 && <div className="en-cmp-l">
        <h2>Often compared to</h2>
        <div className="en-cmp-g">{p.compared.map(c => <a key={c.key} className="en-cc" href={c.href}>
          {/* A small photo of the paddle (owner 2026-11-29). */}
          <span className="en-cc-pic">{c.pic ? <img src={c.pic} alt="" loading="lazy"/> : null}</span>
          <span className="en-cc-s">{[c.brand, c.men > 0 ? `in ${c.men} ${c.men === 1 ? "review" : "reviews"}` : null].filter(Boolean).join(" · ")}</span>
          <strong>{c.name}</strong>
          {c.plus && <span className="pos">{`+ ${c.plus}`}</span>}
          {c.minus && <span className="neg">{`− ${c.minus}`}</span>}
          {!c.plus && !c.minus && c.line && <span className="ln">{c.line}</span>}
          <span className="go">See the paddle ›</span>
        </a>)}</div>
      </div>}
      {/* The expert lists beside the compared paddles (owner 2026-11-29). */}
      {p.xp}
    </section>}

    {p.feed}

    <section id="community" className="en-comm">
      {p.vote}
      {p.discussion}
    </section>
    {/* More paddles to look at (owner 2026-11-29: "something more after this"): the similar paddles not already in Often
        compared to, with their photo, the players' loved share from PLAYERS_MIN votes, and the lowest price when there is one. */}
    {p.more.length > 0 && <section className="en-more">
      <div className="en-h2"><h2>More paddles to look at</h2><span>Similar paddles players also check out</span></div>
      <div className="en-more-g">{p.more.slice(0, p.more.length >= 8 ? 8 : 4).map(m => <a key={m.key} className="en-mc" href={m.href}>
        <span className="pic">{m.pic ? <img src={m.pic} alt="" loading="lazy"/> : null}</span>
        {m.brand && <span className="br">{m.brand}</span>}
        <strong>{m.name}</strong>
        {m.line && <span className="ln">{m.line}</span>}
        {m.loved && <span className="lv"><span className="bar" aria-hidden="true"><i style={{ width: `${m.loved.pct}%` }}/></span>{`${m.loved.pct}% loved it`}</span>}
        <span className="ft">{m.price && <span className="pr">{`from ${m.price}`}</span>}<span className="go">See the paddle ›</span></span>
      </a>)}</div>
    </section>}
    {p.sticky}
  </div>;
}

/** The expert lists box (owner 2026-11-29: beside the Reddit card in What people said). */
export function ExpertBox({ picks, more }: { picks: EnergyPick[]; more: number }) {
  if (!picks.length) return null;
  return <div id="expert-lists" className="en-xp">
        <span className="en-xp-h"><span className="st" aria-hidden="true">★</span>Expert lists</span>
        <div className="en-xp-top"><span className={`b${picks[0]!.badge.length > 3 ? " w" : ""}`}>{picks[0]!.badge}</span><span><strong>{picks[0]!.outlet}</strong><br/>{picks[0]!.list}</span></div>
        {picks[0]!.reason && <p>{picks[0]!.reason}</p>}
        <a className="en-xp-go" href={picks[0]!.url} target="_blank" rel="nofollow noopener">{`${picks[0]!.watch ? "Watch" : "Read"} the list ↗`}</a>
        {picks.length > 1 && <ul className="en-xp-more">{picks.slice(1).map(x => <li key={x.key}><span className="b">{x.badge}</span>
          <a href={x.url} target="_blank" rel="nofollow noopener">{x.outlet}</a><span className="l">{x.list}</span></li>)}</ul>}
        {more > 0 && <span className="en-xp-n">{`and ${more} more ${more === 1 ? "list" : "lists"}`}</span>}
      </div>;
}
