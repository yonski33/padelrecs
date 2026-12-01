"use client";
// PickleballRecs "pop" paddle page: the mock itself (pickleballrecs-handoff prototypes/02-paddle-page.html), its markup and class
// names copied from its render code (centerHTML, rightHTML, mini) and its own stylesheet (pop-pd.css, scoped to .pkp), filled
// with live data. Kept from the owner's rulings: real photos, no Reddit or thread counts, the vote boxes we have, Compare left out
// until its phase. The vote and the comments are the live ones (/api/thread-poll, /api/comments).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { PopCard } from "../pop-data";
import type { PopPaddle, PdVote } from "../pop-paddle-data";
import { VideoProvider, clipOf, playClick, usePlay } from "./video-overlay";
import { sendVote, loadProfile } from "../../quick-vote";
import { th } from "../../../lib/thread/look";
import { TraitVotes } from "./trait-votes";
import { Comments, type ReviewItem } from "./comments";
import { ForumBlock, type BlockRow, type BlockNote } from "./forum-block";
import type { TraitSeed } from "../../../lib/thread/trait-seed";
import type { TraitGroup } from "../../../lib/thread/traits";
import { PopCardView, buzz, reduced, rectsOf, flipFrom, unzip, OPEN_BUZZ, CLOSE_BUZZ } from "./pop-home";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (d: string | null) => { const m = d ? /^(\d{4})-(\d{2})-(\d{2})/.exec(d) : null; return m ? `${MONTHS[+m[2]! - 1]} ${+m[3]!}` : ""; };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const TAKE = { pos: "Loved it", mix: "Mixed", neg: "Not for me" } as const;
const SRC = { youtube: "YouTube", tiktok: "TikTok", blog: "Blog" } as const;
/** The mock's pill colours (PC) and vote bar colours (VC). */
const PC: Record<string, [string, string]> = { Great: ["#dcfce7", "#166534"], Good: ["#dcfce7", "#166534"], Mixed: ["#fef3c7", "#854d0e"], Weak: ["#fee2e2", "#991b1b"], "—": ["#f4f4f5", "#71717a"] };
const VC = ["#1b1f3b", "#71717a", "#d4d4d8"];
const FIRST_REVIEWS = 6;

/** The mock's ring (ring()). */
function Ring({ v, label }: { v: number; label?: string }) {
  const d = (213.6 * v / 100).toFixed(1);
  return <span className="ring"><svg viewBox="0 0 100 100" width="54" height="54" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#18181b" strokeWidth="4"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="#f1ece0" strokeWidth="12"/><circle cx="50" cy="50" r="34" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray={`${d} 213.6`} transform="rotate(-90 50 50)"/></svg>
    <b>{label ?? `${v}%`}</b></span>;
}
function marked(t: string, marks: string[]): ReactNode {
  const out: ReactNode[] = []; let rest = t, k = 0;
  for (;;) { let at = -1, hit = ""; for (const m of marks) { const i = m ? rest.indexOf(m) : -1; if (i >= 0 && (at < 0 || i < at)) { at = i; hit = m; } }
    if (at < 0) { out.push(rest); return <>{out}</>; } out.push(rest.slice(0, at), <mark key={k++}>{hit}</mark>); rest = rest.slice(at + hit.length); }
}
const pctOf = (c: { pos: number; mix: number; neg: number }) => { const n = c.pos + c.mix + c.neg; return n ? Math.round(c.pos / n * 100) : 0; };
const voteText = (v: PdVote) => { const t = v.reduce((s, x) => s + x.count, 0); return t ? `${v[0]!.label} ${Math.round(100 * v[0]!.count / t)}%` : "No vote yet"; };

/** forum: the community block's threads (PickleballRecs community, 2026-12-01); with it the block replaces the Discussion box. */
export type PdCommunity = { seed: TraitSeed | null; groups: TraitGroup[]; title: string; nicknames: string[]; /** written player reviews, in the Discussion with a Review flair */ reviews?: ReviewItem[]; forum?: { short: string; voters: number; rows: BlockRow[]; notes?: BlockNote[] } };
export function PopPaddlePage({ d, keep, com }: { d: PopPaddle; keep: PopCard[]; com: PdCommunity }) {
  const c = d.c, tot = c.pos + c.mix + c.neg;
  const [rev, setRev] = useState<Set<number>>(() => new Set()), [rk, setRk] = useState<Set<number>>(() => new Set()), [allRev, setAllRev] = useState(false);
  const flipSet = (set: (f: (s: Set<number>) => Set<number>) => void, k: number, on: boolean) => { buzz(on ? [6, 20, 6, 20, 9] : [5, 16, 8]);
    set(s => { const n = new Set(s); if (on) n.add(k); else n.delete(k); return n; }); };
  const play = usePlay();
  // Also weighing: the mock's mini cards, opened with its zipper.
  const [mini, setMini] = useState<Set<string>>(() => new Set());
  const openMini = (id: string) => { const on = !mini.has(id), el = document.querySelector<HTMLElement>(`[data-mini="${id}"]`); buzz(on ? OPEN_BUZZ : CLOSE_BUZZ);
    const go = () => setMini(s => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; }); if (on) unzip(el, go); else go(); };
  const shown = allRev ? d.reviews : d.reviews.slice(0, FIRST_REVIEWS);
  return <div className="pkp">
    <nav className="crumbs" aria-label="Breadcrumb"><a href={th("/paddles")}>Paddles</a> › <a href={th(`/paddles?q=${encodeURIComponent(c.brand)}`)}>{c.brand}</a> › <span>{c.name}</span></nav>
    <div className="sibs"><span className="lab2">{`${c.brand.toUpperCase()} LINE-UP`}</span>
      {d.lineup.map(x => <a key={x.id} className="sib" href={`${th(x.href)}?view=pop`} aria-current={x.me ? "page" : undefined}>
        <span className="dot" style={{ background: x.band }}>{x.pic ? <img src={x.pic} alt="" loading="lazy" width={12} height={22}/> : null}</span>{x.name}</a>)}</div>
    <div id="grid"><div className="lp">
      <aside className="rail left" aria-labelledby="zn"><h3 id="zn">Also weighing <small>vs this paddle</small></h3><div className="stack">
        {d.similar.map(s => { const o = mini.has(s.c.id), m = s.c;
          return <article key={m.id} data-mini={m.id} className={`p mp${o ? " open" : ""}`}>
            <div className="band" style={{ background: m.band }}><span className="art" style={{ transform: "rotate(-10deg)" }}>{m.pic ? <img src={m.pic} alt="" loading="lazy" width={30} height={60}/> : null}</span>
              <div><span className="brand2">{m.brand.toUpperCase()}</span><h4>{m.name}</h4></div></div>
            <div className="zip" aria-hidden="true"><span className="gap"/><span className="sl"/></div>
            <div className="body">{s.plus && <span className="vs">{`vs ${c.name}: `}<span className="g">{s.plus}</span></span>}
              <div className="inside" {...(o ? {} : { inert: true })}><div className="mpin">{s.minus && <span className="vs"><span className="r">{s.minus}</span></span>}
                {s.bars.map(b => { const t = b.vote.reduce((a, x) => a + x.count, 0), w = t ? Math.round(100 * b.vote[0]!.count / t) : 0;
                  return <div key={b.label} className="pl"><span>{b.label}</span><span className="bar"><i style={{ width: `${w}%` }}/></span><em>{b.vote[0]!.label}</em></div>; })}
                <div className="mpact">{m.price && <a href={m.price.url} target="_blank" rel={m.price.rel}>{`${m.price.amount ?? "Price"} ›`}</a>}<a href={`${th(m.href)}?view=pop`}>Open ›</a></div></div></div>
              <button type="button" className="pull" aria-expanded={o} onClick={() => openMini(m.id)}><span className="o"/><span className="lbl">{o ? "− Close" : "+ Quick look"}</span></button></div></article>; })}
      </div></aside>
      <div id="center"><article className="hero">
        <div className="hband" style={{ background: c.band }}>{d.rankTag && <span className="rankt">{d.rankTag}</span>}
          <span className="bigart">{c.pic ? <img src={c.pic} alt={c.name} width={120} height={220}/> : null}</span>
          <div><span className="brand">{d.brandLine}</span><h1>{d.title[0]}{d.title[1] && <> <span>{d.title[1]}</span></>}</h1>
            <div className="tags">{d.tags.map(t => <span key={t}>{t}</span>)}</div>
            <div className="rings">{tot > 0 && <div className="rcard"><Ring v={pctOf(c)}/><span><small>{`PLAYERS · ${tot} VOTES`}</small><strong>{`${c.pos} loved`}</strong>{` · ${c.mix} mixed · ${c.neg} not`}</span></div>}
              {d.reviewers.total > 0 && <div className="rcard"><Ring v={Math.round(100 * d.reviewers.loved / d.reviewers.total)} label={`${d.reviewers.loved}/${d.reviewers.total}`}/>
                <span><small>{`REVIEWERS · ${d.reviewers.total}`}</small><strong>{`${d.reviewers.loved} loved`}</strong>{` · ${d.reviewers.mixed} mixed${d.reviewers.not ? ` · ${d.reviewers.not} not` : ""}`}</span></div>}</div></div></div>
        {c.line && <div className="bline"><b>IN SHORT</b><span>{c.line}</span></div>}
        {(d.buy.length > 0 || d.skip.length > 0) && <div className="sec"><div className="bs3"><div><b>✓ BUY IT IF YOU WANT</b>{d.buy.join(" · ")}</div><div><b>✕ SKIP IT IF YOU WANT</b>{d.skip.join(" · ")}</div></div></div>}
        {d.hip.length > 0 && <div className="sec"><h2>How it plays <small>{`${d.reviewers.total} reviewers and ${tot} players, side by side`}</small></h2>
          <div className="hip"><div className="hrow"><span>HOW IT PLAYS</span><span>REVIEWERS</span><span>PLAYERS</span><span>WHAT THEY SAID</span></div>
            {d.hip.map(h => { const g = h.grade ?? "—", t = h.vote ? h.vote.reduce((a, v) => a + v.count, 0) : 0;
              return <div key={h.label} className="hrow"><strong>{h.label}</strong><span className="pill" style={{ background: PC[g]?.[0], color: PC[g]?.[1] }}>{h.grade ?? "n/a"}</span>
                <span className="pv">{h.vote && t ? <><span className="barx">{h.vote.map((v, k) => <span key={v.label} style={{ flex: v.count, background: VC[k] }}/>)}</span>{voteText(h.vote)}</> : "No vote yet"}</span>
                {h.quote ? <q>{marked(h.quote, h.mark ? [h.mark] : [])}</q> : <span/>}</div>; })}</div></div>}
        <div className="sec"><h2>What people said <small>{`${d.reviews.length} reviews`}</small></h2>
          {d.reddit && <div className="forum"><b style={{ fontSize: 13 }}>{`r/ Players on Reddit & forums${d.reddit.date ? ` · ${day(d.reddit.date)}` : ""}`}</b><b className="h">{`“${d.reddit.head}”`}</b><p>{marked(d.reddit.text, d.reddit.marks)}</p></div>}
          {shown.map((r, k) => { const on = rev.has(k), bg = r.kind === "youtube" ? "#dc2626" : r.kind === "tiktok" ? "#18181b" : "#1b1f3b";
            const clip = clipOf({ kind: r.kind, url: r.url, video: r.video, creator: r.who, noEmbed: r.noEmbed });
            return <div key={r.id} className={`rv${on ? " on" : ""}`}><button type="button" className="rvr" aria-expanded={on} onClick={() => flipSet(setRev, k, !on)}>
              <span className="ic" style={{ background: bg }}>{r.kind === "blog" ? "✎" : r.kind === "tiktok" ? "♪" : "▶"}</span><span><strong>{r.who}</strong><small>{[SRC[r.kind], day(r.date), TAKE[r.stance]].filter(Boolean).join(" · ")}</small></span>
              {r.quote ? <q>{r.quote}</q> : <span/>}<span className="ipl" aria-hidden="true">{on ? "−" : "+"}</span></button>
              <div className="rvd" {...(on ? {} : { inert: true })}><div><div className="in">{r.plus && <span><b style={{ color: "#166534" }}>+ Stood out:</b> {r.plus}</span>}{r.minus && <span><b style={{ color: "#991b1b" }}>− Trade-off:</b> {r.minus}</span>}
                <a href={r.url} target="_blank" rel="noopener nofollow" onClick={playClick(play, clip)}>{r.kind === "blog" ? "Read ↗" : `Watch${r.len ? ` · ${clock(r.len)}` : ""} ↗`}</a></div></div></div></div>; })}
          {d.reviews.length > FIRST_REVIEWS && <button type="button" className="pull" style={{ marginTop: 10 }} onClick={() => setAllRev(a => !a)}>{allRev ? "− Show fewer" : `+ Show all ${d.reviews.length} reviews`}</button>}</div>
        <Community id={c.id} counts={{ positive: c.pos, mixed: c.mix, negative: c.neg }} com={com}/>
        {com.forum && <ForumBlock racketId={c.id} short={com.forum.short} voters={com.forum.voters} rows={com.forum.rows} notes={com.forum.notes ?? []}/>}
      </article></div>
      <aside className="rail right">
        {(c.price || d.shops.length > 0) && <div className="buyc"><span className="brand">LOWEST PRICE TODAY</span>{(d.shops[0]?.price ?? c.price?.amount) && <span className="pr">{d.shops[0]?.price ?? c.price?.amount}</span>}
          {c.price && <a className="amz" href={c.price.url} target="_blank" rel={c.price.rel}>{c.price.shop === "Amazon" ? "Check price at Amazon ›" : "Check price ›"}</a>}
          {d.shops.length > 0 && <div className="shops">{d.shops.map(s => <a key={s.shop} href={s.url} target="_blank" rel={s.rel}>{s.shop} <b>{`${s.price} ›`}</b></a>)}</div>}
          <small>Affiliate links. We may earn a small commission.</small></div>}
        {d.ranked.length > 0 && <><h3>Ranked in <small>from player votes</small></h3>
          {d.ranked.map((x, k) => { const on = rk.has(k);
            return <div key={x.href} className={`rkb${on ? " on" : ""}`}><button type="button" className="rkt" aria-expanded={on} style={{ background: ["#d9f99d", "#e0f2fe", "#ede9fe"][k % 3] }} onClick={() => flipSet(setRk, k, !on)}>
              <span className="pos">{`#${x.rank}`}</span><span><strong>{x.label}</strong><small>{`of ${x.n} paddles`}</small></span><span className="tp2" aria-hidden="true">{on ? "−" : "+"}</span></button>
              <div className="rkd" {...(on ? {} : { inert: true })}><div className="rkl">{x.top.map((t, j) => <a key={t.name} href={`${th(t.href)}?view=pop`} className={t.me ? "me" : ""}><span>{j + 1}</span><span>{t.name}</span>{t.pct != null && <em>{`${t.pct}%`}</em>}</a>)}
                <a href={`${x.href}?view=pop`} style={{ display: "block", fontWeight: 800 }}>Open the full ranking ›</a></div></div></div>; })}</>}
      </aside>
    </div></div>
    {keep.length > 0 && <div className="pp pp-keepw"><KeepExploring cards={keep}/></div>}
  </div>;
}

/** Community (owner 2026-11-30, from the mock's box and the previous design's section): left, the live vote and under it the
 *  "how does it play" vote boxes (the same TraitVotes as the current page); right, the full discussion (the same Comments). */
function Community({ id, counts, com }: { id: string; counts: { positive: number; mixed: number; negative: number }; com: PdCommunity }) {
  type K = "positive" | "mixed" | "negative";
  const [votes, setVotes] = useState<Record<K, number> | null>(null), [mine, setMine] = useState<K | null>(null);
  const load = () => fetch(`/api/thread-poll?racket=${encodeURIComponent(id)}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { votes?: Record<K, number>; mine?: number | null } | null) => { if (!b?.votes) return; setVotes(b.votes); setMine(b.mine ? (b.mine >= 4 ? "positive" : b.mine === 3 ? "mixed" : "negative") : null); }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [id]);
  const RATING: Record<K, number> = { positive: 5, mixed: 3, negative: 1 };
  const pick = async (k: K) => { const was = mine; setMine(mine === k ? null : k); buzz([6, 20, 9]);
    try { if (mine === k) await fetch(`/api/racket-votes?racket=${encodeURIComponent(id)}`, { method: "DELETE" }); else await sendVote(id, RATING[k], loadProfile()); await load(); } catch { setMine(was); } };
  const n = (k: K) => counts[k] + (votes?.[k] ?? 0), total = n("positive") + n("mixed") + n("negative");
  const row: [K, string, string][] = [["positive", "Loved it", "#bbf7d0"], ["mixed", "Mixed", "#fef08a"], ["negative", "Not for me", "#fecaca"]];
  return <div className="sec" id="discussion"><h2>Community <small>{`${total} votes`}</small></h2><div className="comm pd-comm">
    <div className="pd-votes"><div className="vote">{row.map(([k, label, bg]) => { const w = total ? Math.round(100 * n(k) / total) : 0;
      return <button key={k} type="button" aria-pressed={mine === k} onClick={() => pick(k)}><i style={{ width: `${w}%`, background: bg }}/><span>{label}</span><span>{`${w}% · ${n(k)}`}</span></button>; })}</div>
      {com.groups.length > 0 && <div className="pd-traits"><TraitVotes id={id} seed={com.seed} groups={com.groups} title={com.title} tieNone/></div>}</div>
    {!com.forum && <div className="pd-talk"><Comments page={`racket:${id}`} title="Discussion" avatars nicknames={com.nicknames} reviews={com.reviews ?? []}/></div>}</div></div>;
}

/** "Keep exploring": the home wall's cards and open motion. */
function KeepExploring({ cards }: { cards: PopCard[] }) {
  const wall = useRef<HTMLDivElement>(null), before = useRef<Map<string, DOMRect> | null>(null);
  const [open, setOpen] = useState<string[]>([]), [cols, setCols] = useState<Record<string, number>>({});
  useLayoutEffect(() => { if (before.current) { flipFrom(wall.current, before.current); before.current = null; } });
  const startCol = (el: HTMLElement | null) => { const w = wall.current; if (!el || !w) return 1;
    const n = getComputedStyle(w).gridTemplateColumns.split(" ").length, cw = w.clientWidth / n;
    const at = Math.floor((el.getBoundingClientRect().left - w.getBoundingClientRect().left + cw / 2) / cw) + 1;
    return n < 3 ? 1 : Math.max(1, Math.min(at, n - Math.min(3, n) + 1)); };
  const flip = (id: string) => { const opening = !open.includes(id), el = document.getElementById(`card-${id}`), col = opening ? startCol(el) : 0;
    buzz(opening ? OPEN_BUZZ : CLOSE_BUZZ);
    const go = () => { before.current = rectsOf(wall.current); if (opening) setCols(m => ({ ...m, [id]: col })); setOpen(o => opening ? [...o, id] : o.filter(x => x !== id)); };
    if (opening && !reduced()) unzip(el, go); else go(); };
  return <section className="pp-keep"><div className="pp-tabs-h"><h2>Keep exploring</h2><span>Paddles people opened after this one.</span></div>
    <div className="pp-wall" ref={wall}>{cards.map((c, i) => { const on = open.includes(c.id);
      return <PopCardView key={c.id} c={c} rank={i + 1} showRank={false} on={on} col={on ? cols[c.id] : undefined} hidden={false} fade={false} hint={false} flip={() => flip(c.id)} before={null}/>; })}</div>
  </section>;
}

export function PopPaddleView(p: { d: PopPaddle; keep: PopCard[]; com: PdCommunity }) { return <VideoProvider><PopPaddlePage {...p}/></VideoProvider>; }
