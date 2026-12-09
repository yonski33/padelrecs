"use client";
// FragranceRecs' quick match in the v3 pages (2026-12-10, the redesign port, SleepRecs' as the model): the picks (what you
// wear it for, the season, lasts all day), kept in this browser and shared by every page, and the match % for the rows on the
// page (lib/fragrance-match.ts on the inputs the page sent, so a tap never asks the server: tests/instant-views.test.ts).
// Like the other quick matches it re-orders by "% your match" and hides nothing. No score.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NO_FRAGRANCE_PICKS, fragrancePickedAny, fragranceMatch, rankFragrance, fragranceFit, PART_WORDS, WEARS, SEASONS, type FragrancePicks, type FragranceWire } from "../../../lib/fragrance-match";
import { tone } from "../ui";
import { th } from "../../../lib/thread/look";
import { W } from "../../../lib/thread/words";
import type { ListMatch } from "./padel-list";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";
// The v4 look (2026-12-05): a plain "Fine-tune" link, as on PickleballRecs.
const V4 = v4Site(niche.id);

const KEY = "fragrancerecs-qm", EVENT = "thread-fragrance-picks";
const read = (): FragrancePicks => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { wear: v.wear ?? null, season: v.season ?? null, lasting: !!v.lasting }; } catch { return NO_FRAGRANCE_PICKS; } };

/** The visitor's picks, the same on every page and tab. Starts empty so the server's HTML and the first render agree. */
export function useFragrancePicks() {
  const [picks, setPicks] = useState<FragrancePicks>(NO_FRAGRANCE_PICKS);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicks(read());
    const on = () => setPicks(read());
    addEventListener(EVENT, on); addEventListener("storage", on);
    return () => { removeEventListener(EVENT, on); removeEventListener("storage", on); };
  }, []);
  const set = (next: Partial<FragrancePicks>) => {
    const v = { ...read(), ...next };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the picks still apply on this page */ }
    setPicks(v); dispatchEvent(new Event(EVENT));
  };
  return [picks, set] as const;
}

/** The bar, in the home's classes (tch-, the creators home) or the catalogue's (tc-): I wear it for … | Season … · Lasts all day. */
function FragranceBar({ picks, set, tag, after, ft, setFt, home }: { picks: FragrancePicks; set: (p: Partial<FragrancePicks>) => void; tag?: string; after?: ReactNode; ft: boolean; setFt: (x: boolean) => void; home?: boolean }) {
  const c = home ? { qm: "tch-qm", l: "tch-qm-l", sep: "tch-qm-sep", pill: "tch-chip", check: "tch-arm", reset: "tch-reset", ft: "tch-ft" }
    : { qm: "tc-qm", l: "tc-qm-l", sep: "tc-qm-sep", pill: "tc-pill", check: "th-check tc-arm", reset: "tc-link", ft: "tc-ft" };
  const any = fragrancePickedAny(picks);
  return <div className={c.qm} role="group" aria-label={home ? "Quick match" : "Find my match"}>
    {tag && <span className="tc-qm-tag">{tag}</span>}
    <span className={c.l}>I wear it for</span>
    {WEARS.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.wear === v} onClick={() => set({ wear: picks.wear === v ? null : v })}>{t}</button>)}
    <span className={c.sep} aria-hidden="true"/>
    <span className={c.l}>Season</span>
    {SEASONS.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.season === v} onClick={() => set({ season: picks.season === v ? null : v })}>{t}</button>)}
    <button type="button" className={c.check} aria-pressed={picks.lasting} onClick={() => set({ lasting: !picks.lasting })}><span aria-hidden="true">{picks.lasting ? "✓" : ""}</span>Lasts all day</button>
    {after}
    {any && <button type="button" className={c.reset} onClick={() => set(NO_FRAGRANCE_PICKS)}>Reset</button>}
    <button type="button" className={c.ft} aria-expanded={ft} onClick={() => setFt(!ft)}>{V4 ? <u>Fine-tune</u> : <>Not sure yet? <u>fine-tune</u> {ft ? "▴" : "▾"}</>}</button>
  </div>;
}

/** The list's match: the picks, each row's % (null where too little backs it) and the bar. */
export function useFragranceListMatch(wire: FragranceWire[] | undefined): ListMatch | undefined {
  const [picks, set] = useFragrancePicks();
  const mine = fragrancePickedAny(picks);
  const pcts = useMemo(() => wire && mine ? new Map(wire.map(w => [w.id, fragranceMatch(w, picks).pct])) : null, [wire, mine, picks]);
  return wire ? { mine, pcts, bar: o => <FragranceBar picks={picks} set={set} {...o}/> } : undefined;
}

const FIT_HEAD = { good: "Yes, a strong fit.", maybe: "Maybe. Check the details first.", no: "Probably not this one.", thin: "Not enough reviews to say yet." } as const;
/** "Is it right for me?" on a FragranceRecs product page, in the v3 FitCard's markup (live/racket-v7b.tsx): what you wear it
 *  for, the season and Lasts all day, then this fragrance's match %, what people like or the catch, and, under 80%, up to 2
 *  better fits. `wire`: the fragrances it is compared with (the same For group). `compact`: the creator page's one-row version. */
export function FragranceFitCard({ id, wire, links, compact = false }: { id: string; wire: FragranceWire[]; links: Record<string, { name: string; href: string }>; compact?: boolean }) {
  const [picks, set] = useFragrancePicks();
  const res = useMemo(() => {
    const w = wire.find(x => x.id === id);
    if (!w || !fragrancePickedAny(picks)) return null;
    const m = fragranceMatch(w, picks);
    const better = m.pct != null && m.pct < 80 ? rankFragrance(wire, picks, x => x.id !== id && !!links[x.id])
      .filter(x => x.m.pct != null && x.m.pct >= m.pct! + 10 && !x.m.hard).slice(0, m.pct < 60 ? 2 : 1) : [];
    return { m, better };
  }, [wire, picks, id, links]);
  const why = res ? res.m.reasons.length ? `${res.m.reasons[0][0].toUpperCase()}${res.m.reasons[0].slice(1)}.`
    : res.m.strong.length ? `${W.People} and reviewers like its ${res.m.strong.map(k => PART_WORDS[k]).join(" and ")}.` : null : null;
  return <section className={`th-card th7-card th7-fit${compact ? " thc-lfit" : ""}`}>
    <div className="th7-hd"><h2 className="th-h2">{`Is this ${W.item} right for me?`}</h2><span className="th-sub">Pick how and when you wear it, for a quick fit from wearer and reviewer feedback.</span></div>
    <div className="th-fit">
      <div className="th-picks" role="group" aria-label="I wear it for"><span className="lbl">I wear it for</span>
        {WEARS.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.wear === v} onClick={() => set({ wear: picks.wear === v ? null : v })}>{l}</button>)}</div>
      <div className="th-picks" role="group" aria-label="Season"><span className="lbl">Season</span>
        {SEASONS.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.season === v} onClick={() => set({ season: picks.season === v ? null : v })}>{l}</button>)}
        <button type="button" className="th-check" aria-pressed={picks.lasting} onClick={() => set({ lasting: !picks.lasting })}><span aria-hidden="true">{picks.lasting ? "✓" : ""}</span>Lasts all day</button></div>
    </div>
    {res && <div aria-live="polite"><div className="th7-match">
      {res.m.pct != null && <span className="th7-match-pct"><span className={`th-badge ${tone(res.m.pct)}`}>{`${res.m.pct}%`}</span><small>your match</small></span>}
      <span className="th7-match-body"><b>{FIT_HEAD[fragranceFit(res.m.pct)]}</b>
        {why && <span>{why}</span>}
        {res.better.length > 0 && <span className="th-fit-better">{"Better for you: "}{res.better.map((b, i) => <span key={b.w.id}>{i > 0 && " or "}<a href={th(links[b.w.id].href)}>{links[b.w.id].name}</a>{` (${b.m.pct}%)`}</span>)}.</span>}
      </span>
    </div></div>}
  </section>;
}
