"use client";
// CameraRecs' quick match in the v3 pages (2026-12-04, the redesign port, MonitorRecs' as the model): the
// picks (what you shoot, the sensor size, swap lenses), kept in this browser and shared by every page, and the match % for the rows
// on the page (lib/camera-match.ts on the inputs the page sent, so a tap never asks the server: tests/instant-views.test.ts).
// Like the other quick matches it re-orders by "% your match" and hides nothing. No score.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NO_CAMERA_PICKS, cameraPickedAny, cameraMatch, rankCameras, cameraFit, PART_WORDS, USES, SENSORS, type CameraPicks, type CameraWire } from "../../../lib/camera-match";
import { tone } from "../ui";
import { th } from "../../../lib/thread/look";
import { W } from "../../../lib/thread/words";
import type { ListMatch } from "./padel-list";

const KEY = "camerarecs-qm", EVENT = "thread-camera-picks";
const read = (): CameraPicks => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return { use: v.use ?? null, sensor: v.sensor ?? null, lenses: !!v.lenses }; } catch { return NO_CAMERA_PICKS; } };

/** The visitor's picks, the same on every page and tab. Starts empty so the server's HTML and the first render agree. */
export function useCameraPicks() {
  const [picks, setPicks] = useState<CameraPicks>(NO_CAMERA_PICKS);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPicks(read());
    const on = () => setPicks(read());
    addEventListener(EVENT, on); addEventListener("storage", on);
    return () => { removeEventListener(EVENT, on); removeEventListener("storage", on); };
  }, []);
  const set = (next: Partial<CameraPicks>) => {
    const v = { ...read(), ...next };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: the picks still apply on this page */ }
    setPicks(v); dispatchEvent(new Event(EVENT));
  };
  return [picks, set] as const;
}

/** The bar, in the home's classes (tch-, the creators home) or the catalogue's (tc-): I shoot … | Sensor … · Swap lenses. */
function CameraBar({ picks, set, tag, after, ft, setFt, home }: { picks: CameraPicks; set: (p: Partial<CameraPicks>) => void; tag?: string; after?: ReactNode; ft: boolean; setFt: (x: boolean) => void; home?: boolean }) {
  const c = home ? { qm: "tch-qm", l: "tch-qm-l", sep: "tch-qm-sep", pill: "tch-chip", check: "tch-arm", reset: "tch-reset", ft: "tch-ft" }
    : { qm: "tc-qm", l: "tc-qm-l", sep: "tc-qm-sep", pill: "tc-pill", check: "th-check tc-arm", reset: "tc-link", ft: "tc-ft" };
  const any = cameraPickedAny(picks);
  return <div className={c.qm} role="group" aria-label={home ? "Quick match" : "Find my match"}>
    {tag && <span className="tc-qm-tag">{tag}</span>}
    <span className={c.l}>I shoot</span>
    {USES.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.use === v} onClick={() => set({ use: picks.use === v ? null : v })}>{t}</button>)}
    <span className={c.sep} aria-hidden="true"/>
    <span className={c.l}>Sensor</span>
    {SENSORS.map(([v, t]) => <button key={v} type="button" className={c.pill} aria-pressed={picks.sensor === v} onClick={() => set({ sensor: picks.sensor === v ? null : v })}>{t}</button>)}
    <button type="button" className={c.check} aria-pressed={picks.lenses} onClick={() => set({ lenses: !picks.lenses })}><span aria-hidden="true">{picks.lenses ? "✓" : ""}</span>Swap lenses</button>
    {after}
    {any && <button type="button" className={c.reset} onClick={() => set(NO_CAMERA_PICKS)}>Reset</button>}
    <button type="button" className={c.ft} aria-expanded={ft} onClick={() => setFt(!ft)}>Not sure yet? <u>fine-tune</u> {ft ? "▴" : "▾"}</button>
  </div>;
}

/** The list's match: the picks, each row's % (null where too little backs it) and the bar. */
export function useCameraListMatch(wire: CameraWire[] | undefined): ListMatch | undefined {
  const [picks, set] = useCameraPicks();
  const mine = cameraPickedAny(picks);
  const pcts = useMemo(() => wire && mine ? new Map(wire.map(w => [w.id, cameraMatch(w, picks).pct])) : null, [wire, mine, picks]);
  return wire ? { mine, pcts, bar: o => <CameraBar picks={picks} set={set} {...o}/> } : undefined;
}

const FIT_HEAD = { good: "Yes, a strong fit.", maybe: "Maybe. Check the details first.", no: "Probably not this one.", thin: "Not enough reviews to say yet." } as const;
/** "Is it right for me?" on a CameraRecs product page, in the v3 FitCard's markup (live/racket-v7b.tsx): what you shoot and the sensor, then
 *  this product's match %, what owners like or the catch, and, under 80%, up to 2 better fits. `wire`: the products it is
 *  compared with (the same category). `compact`: the creator page's one-row version. */
export function CameraFitCard({ id, wire, links, compact = false }: { id: string; wire: CameraWire[]; links: Record<string, { name: string; href: string }>; compact?: boolean }) {
  const [picks, set] = useCameraPicks();
  const res = useMemo(() => {
    const w = wire.find(x => x.id === id);
    if (!w || !cameraPickedAny(picks)) return null;
    const m = cameraMatch(w, picks);
    const better = m.pct != null && m.pct < 80 ? rankCameras(wire, picks, x => x.id !== id && !!links[x.id])
      .filter(x => x.m.pct != null && x.m.pct >= m.pct! + 10 && !x.m.hard).slice(0, m.pct < 60 ? 2 : 1) : [];
    return { m, better };
  }, [wire, picks, id, links]);
  const why = res ? res.m.reasons.length ? `${res.m.reasons[0][0].toUpperCase()}${res.m.reasons[0].slice(1)}.`
    : res.m.strong.length ? `${W.People} and reviewers like its ${res.m.strong.map(k => PART_WORDS[k]).join(" and ")}.` : null : null;
  return <section className={`th-card th7-card th7-fit${compact ? " thc-lfit" : ""}`}>
    <div className="th7-hd"><h2 className="th-h2">{`Is this ${W.item} right for me?`}</h2><span className="th-sub">Pick what you shoot and the sensor size you want, for a quick fit from owner and reviewer feedback.</span></div>
    <div className="th-fit">
      <div className="th-picks" role="group" aria-label="I shoot"><span className="lbl">I shoot</span>
        {USES.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.use === v} onClick={() => set({ use: picks.use === v ? null : v })}>{l}</button>)}</div>
      <div className="th-picks" role="group" aria-label="Sensor"><span className="lbl">Sensor</span>
        {SENSORS.map(([v, l]) => <button key={v} type="button" className="th-pick sm" aria-pressed={picks.sensor === v} onClick={() => set({ sensor: picks.sensor === v ? null : v })}>{l}</button>)}
        <button type="button" className="th-check" aria-pressed={picks.lenses} onClick={() => set({ lenses: !picks.lenses })}><span aria-hidden="true">{picks.lenses ? "✓" : ""}</span>Swap lenses</button></div>
    </div>
    {res && <div aria-live="polite"><div className="th7-match">
      {res.m.pct != null && <span className="th7-match-pct"><span className={`th-badge ${tone(res.m.pct)}`}>{`${res.m.pct}%`}</span><small>your match</small></span>}
      <span className="th7-match-body"><b>{FIT_HEAD[cameraFit(res.m.pct)]}</b>
        {why && <span>{why}</span>}
        {res.better.length > 0 && <span className="th-fit-better">{"Better for you: "}{res.better.map((b, i) => <span key={b.w.id}>{i > 0 && " or "}<a href={th(links[b.w.id].href)}>{links[b.w.id].name}</a>{` (${b.m.pct}%)`}</span>)}.</span>}
      </span>
    </div></div>}
  </section>;
}
