"use client";
// MonitorRecs' quick match in the v3 pages (2026-12-03, the redesign port, KeyboardRecs' as the model): the
// picks (what you use it for, the size, high refresh), kept in this browser and shared by every page, and the match % for the rows
// on the page (lib/monitor-match.ts on the inputs the page sent, so a tap never asks the server: tests/instant-views.test.ts).
// Like the other quick matches it re-orders by "% your match" and hides nothing. No score.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NO_MONITOR_PICKS, monitorPickedAny, monitorMatch, rankMonitors, monitorFit, PART_WORDS, USES, SIZES, type MonitorPicks, type MonitorWire } from "../../../lib/monitor-match";
import { tone } from "../ui";
import { th } from "../../../lib/thread/look";
import { W } from "../../../lib/thread/words";
import type { ListMatch } from "./padel-list";

const KEY = "monitorrecs-qm", EVENT = "thread-monitor-picks";
const read = (): MonitorPicks => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { use: v.use ?? null, size: v.size ?? null, fast: !!v.fast }; } catch { return NO_MONITOR_PICKS; } };

/** The visitor's picks, the same on every page and tab. Starts empty so the server's HTML and the first render agree. */
export function useMonitorPicks() {
  const [picks, setPicks] = useState<MonitorPicks>(NO_MONITOR_PICKS);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicks(read());
    const on = () => setPicks(read());
    addEventListener(EVENT, on); addEventListener("storage", on);
    return () => { removeEventListener(EVENT, on); removeEventListener("storage", on); };
  }, []);
  const set = (next: Partial<MonitorPicks>) => {
    const v = { ...read(), ...next };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the picks still apply on this page */ }
    setPicks(v); dispatchEvent(new Event(EVENT));
  };
  return [picks, set] as const;
}

/** The bar, in the home's classes (tch-, the creators home) or the catalogue's (tc-): I use it for … | Size … · High refresh. */
function MonitorBar({ picks, set, tag, after, ft, setFt, home }: { picks: MonitorPicks; set: (p: Partial<MonitorPicks>) => void; tag?: string; after?: ReactNode; ft: boolean; setFt: (x: boolean) => void; home?: boolean }) {
  const c = home ? { qm: "tch-qm", l: "tch-qm-l", sep: "tch-qm-sep", pill: "tch-chip", check: "tch-arm", reset: "tch-reset", ft: "tch-ft" }
    : { qm: "tc-qm", l: "tc-qm-l", sep: "tc-qm-sep", pill: "tc-pill", check: "th-check tc-arm", reset: "tc-link", ft: "tc-ft" };
  const any = monitorPickedAny(picks);
  return <div className={c.qm} role="group" aria-label={home ? "Quick match" : "Find my match"}>
    {tag && <span className="tc-qm-tag">{tag}</span>}
    <span className={c.l}>I use it for</span>
    {USES.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.use === v} onClick={() => set({ use: picks.use === v ? null : v })}>{t}</button>)}
    <span className={c.sep} aria-hidden="true"/>
    <span className={c.l}>Size</span>
    {SIZES.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.size === v} onClick={() => set({ size: picks.size === v ? null : v })}>{t}</button>)}
    <button type="button" className={c.check} aria-pressed={picks.fast} onClick={() => set({ fast: !picks.fast })}><span aria-hidden="true">{picks.fast ? "✓" : ""}</span>High refresh</button>
    {after}
    {any && <button type="button" className={c.reset} onClick={() => set(NO_MONITOR_PICKS)}>Reset</button>}
    <button type="button" className={c.ft} aria-expanded={ft} onClick={() => setFt(!ft)}>Not sure yet? <u>fine-tune</u> {ft ? "▴" : "▾"}</button>
  </div>;
}

/** The list's match: the picks, each row's % (null where too little backs it) and the bar. */
export function useMonitorListMatch(wire: MonitorWire[] | undefined): ListMatch | undefined {
  const [picks, set] = useMonitorPicks();
  const mine = monitorPickedAny(picks);
  const pcts = useMemo(() => wire && mine ? new Map(wire.map(w => [w.id, monitorMatch(w, picks).pct])) : null, [wire, mine, picks]);
  return wire ? { mine, pcts, bar: o => <MonitorBar picks={picks} set={set} {...o}/> } : undefined;
}

const FIT_HEAD = { good: "Yes, a strong fit.", maybe: "Maybe. Check the details first.", no: "Probably not this one.", thin: "Not enough reviews to say yet." } as const;
/** "Is it right for me?" on a MonitorRecs product page, in the v3 FitCard's markup (live/racket-v7b.tsx): use and size, then
 *  this product's match %, what owners like or the catch, and, under 80%, up to 2 better fits. `wire`: the products it is
 *  compared with (the same category). `compact`: the creator page's one-row version. */
export function MonitorFitCard({ id, wire, links, compact = false }: { id: string; wire: MonitorWire[]; links: Record<string, { name: string; href: string }>; compact?: boolean }) {
  const [picks, set] = useMonitorPicks();
  const res = useMemo(() => {
    const w = wire.find(x => x.id === id);
    if (!w || !monitorPickedAny(picks)) return null;
    const m = monitorMatch(w, picks);
    const better = m.pct != null && m.pct < 80 ? rankMonitors(wire, picks, x => x.id !== id && !!links[x.id])
      .filter(x => x.m.pct != null && x.m.pct >= m.pct! + 10 && !x.m.hard).slice(0, m.pct < 60 ? 2 : 1) : [];
    return { m, better };
  }, [wire, picks, id, links]);
  const why = res ? res.m.reasons.length ? `${res.m.reasons[0][0].toUpperCase()}${res.m.reasons[0].slice(1)}.`
    : res.m.strong.length ? `${W.People} and reviewers like its ${res.m.strong.map(k => PART_WORDS[k]).join(" and ")}.` : null : null;
  return <section className={`th-card th7-card th7-fit${compact ? " thc-lfit" : ""}`}>
    <div className="th7-hd"><h2 className="th-h2">{`Is this ${W.item} right for me?`}</h2><span className="th-sub">Pick what you use it for and the size you want, for a quick fit from owner and reviewer feedback.</span></div>
    <div className="th-fit">
      <div className="th-picks" role="group" aria-label="I use it for"><span className="lbl">I use it for</span>
        {USES.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.use === v} onClick={() => set({ use: picks.use === v ? null : v })}>{l}</button>)}</div>
      <div className="th-picks" role="group" aria-label="Size"><span className="lbl">Size</span>
        {SIZES.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.size === v} onClick={() => set({ size: picks.size === v ? null : v })}>{l}</button>)}
        <button type="button" className="th-check" aria-pressed={picks.fast} onClick={() => set({ fast: !picks.fast })}><span aria-hidden="true">{picks.fast ? "✓" : ""}</span>High refresh</button></div>
    </div>
    {res && <div aria-live="polite"><div className="th7-match">
      {res.m.pct != null && <span className="th7-match-pct"><span className={`th-badge ${tone(res.m.pct)}`}>{`${res.m.pct}%`}</span><small>your match</small></span>}
      <span className="th7-match-body"><b>{FIT_HEAD[monitorFit(res.m.pct)]}</b>
        {why && <span>{why}</span>}
        {res.better.length > 0 && <span className="th-fit-better">{"Better for you: "}{res.better.map((b, i) => <span key={b.w.id}>{i > 0 && " or "}<a href={th(links[b.w.id].href)}>{links[b.w.id].name}</a>{` (${b.m.pct}%)`}</span>)}.</span>}
      </span>
    </div></div>}
  </section>;
}
