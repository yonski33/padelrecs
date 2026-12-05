"use client";
// RunningRecs' quick match in the v3 pages (2026-12-03, PickleballRecs as the template, CoffeeRecs' match as the model): the
// picks (I run, on, feel, Stable), kept in this browser and shared by every page, and the match % for the rows on the page
// (lib/running-match.ts on the inputs the page sent, so a tap never asks the server: tests/instant-views.test.ts). Like the
// other quick matches it re-orders by "% your match" and hides nothing. No score. The product pages are the community page,
// so there is no fit card here.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NO_RUNNING_PICKS, runningPickedAny, runningMatch, RUNS, SURFACES, FEELS, type RunningPicks, type RunningWire } from "../../../lib/running-match";
import type { ListMatch } from "./padel-list";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";
// The v4 look (2026-12-05): a plain "Fine-tune" link, as on PickleballRecs.
const V4 = v4Site(niche.id);

const KEY = "runningrecs-qm", EVENT = "thread-running-picks";
const read = (): RunningPicks => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { run: v.run ?? null, surface: v.surface ?? null, feel: v.feel ?? null, stable: !!v.stable }; } catch { return NO_RUNNING_PICKS; } };

/** The visitor's picks, the same on every page and tab. Starts empty so the server's HTML and the first render agree. */
export function useRunningPicks() {
  const [picks, setPicks] = useState<RunningPicks>(NO_RUNNING_PICKS);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicks(read());
    const on = () => setPicks(read());
    addEventListener(EVENT, on); addEventListener("storage", on);
    return () => { removeEventListener(EVENT, on); removeEventListener("storage", on); };
  }, []);
  const set = (next: Partial<RunningPicks>) => {
    const v = { ...read(), ...next };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the picks still apply on this page */ }
    setPicks(v); dispatchEvent(new Event(EVENT));
  };
  return [picks, set] as const;
}

/** The bar, in the home's classes (tch-, the community home) or the catalogue's (tc-): I run … | On … | Feel … · Stable. */
function RunningBar({ picks, set, tag, after, ft, setFt, home }: { picks: RunningPicks; set: (p: Partial<RunningPicks>) => void; tag?: string; after?: ReactNode; ft: boolean; setFt: (x: boolean) => void; home?: boolean }) {
  const c = home ? { qm: "tch-qm", l: "tch-qm-l", sep: "tch-qm-sep", pill: "tch-chip", check: "tch-arm", reset: "tch-reset", ft: "tch-ft" }
    : { qm: "tc-qm", l: "tc-qm-l", sep: "tc-qm-sep", pill: "tc-pill", check: "th-check tc-arm", reset: "tc-link", ft: "tc-ft" };
  const any = runningPickedAny(picks);
  return <div className={c.qm} role="group" aria-label={home ? "Quick match" : "Find my match"}>
    {tag && <span className="tc-qm-tag">{tag}</span>}
    <span className={c.l}>I run</span>
    {RUNS.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.run === v} onClick={() => set({ run: picks.run === v ? null : v })}>{t}</button>)}
    <span className={c.sep} aria-hidden="true"/>
    <span className={c.l}>On</span>
    {SURFACES.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.surface === v} onClick={() => set({ surface: picks.surface === v ? null : v })}>{t}</button>)}
    <span className={c.sep} aria-hidden="true"/>
    <span className={c.l}>Feel</span>
    {FEELS.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.feel === v} onClick={() => set({ feel: picks.feel === v ? null : v })}>{t}</button>)}
    <button type="button" className={c.check} aria-pressed={picks.stable} onClick={() => set({ stable: !picks.stable })}><span aria-hidden="true">{picks.stable ? "✓" : ""}</span>Stable</button>
    {after}
    {any && <button type="button" className={c.reset} onClick={() => set(NO_RUNNING_PICKS)}>Reset</button>}
    <button type="button" className={c.ft} aria-expanded={ft} onClick={() => setFt(!ft)}>{V4 ? <u>Fine-tune</u> : <>Not sure yet? <u>fine-tune</u> {ft ? "▴" : "▾"}</>}</button>
  </div>;
}

/** The list's match: the picks, each row's % (null where too little backs it) and the bar. */
export function useRunningListMatch(wire: RunningWire[] | undefined): ListMatch | undefined {
  const [picks, set] = useRunningPicks();
  const mine = runningPickedAny(picks);
  const pcts = useMemo(() => wire && mine ? new Map(wire.map(w => [w.id, runningMatch(w, picks).pct])) : null, [wire, mine, picks]);
  return wire ? { mine, pcts, bar: o => <RunningBar picks={picks} set={set} {...o}/> } : undefined;
}
