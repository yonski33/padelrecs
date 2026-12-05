"use client";
// The community text box (owner 2026-12-05: "more reddit, with option to style it"): one rounded box with the text, an optional
// formatting bar (bold, italic, strike, link, lists, quote; the markers lib/thread/rich.ts reads) and the buttons along the
// bottom. Replies show the bar behind "Aa"; a new post shows it always. Guests get their name row at the top of the box.
import { useEffect, useRef, useState, type ReactNode } from "react";

type Fmt = { k: string; label: string; icon: ReactNode; run: (v: string, s: number, e: number) => [string, number, number] };
const wrap = (pre: string, post: string, hint: string) => (v: string, s: number, e: number): [string, number, number] => {
  const sel = v.slice(s, e);
  // Already wrapped: take the markers off again.
  if (sel && v.slice(s - pre.length, s) === pre && v.slice(e, e + post.length) === post) return [v.slice(0, s - pre.length) + sel + v.slice(e + post.length), s - pre.length, e - pre.length];
  const t = sel || hint; return [v.slice(0, s) + pre + t + post + v.slice(e), s + pre.length, s + pre.length + t.length];
};
const lines = (mark: (i: number) => string, test: RegExp) => (v: string, s: number, e: number): [string, number, number] => {
  const a = v.lastIndexOf("\n", s - 1) + 1, z = v.indexOf("\n", e) < 0 ? v.length : v.indexOf("\n", e), ls = v.slice(a, z).split("\n");
  const off = ls.every(l => test.test(l)), next = off ? ls.map(l => l.replace(test, "")) : ls.map((l, i) => mark(i) + l.replace(test, "")), t = next.join("\n");
  return [v.slice(0, a) + t + v.slice(z), a, a + t.length];
};
const I = (d: string) => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
const FMT: Fmt[] = [
  { k: "b", label: "Bold", icon: <b style={{ fontSize: 16 }}>B</b>, run: wrap("**", "**", "bold text") },
  { k: "i", label: "Italic", icon: <i style={{ fontSize: 16, fontFamily: "Georgia, serif" }}>i</i>, run: wrap("*", "*", "italic text") },
  { k: "s", label: "Strikethrough", icon: <s style={{ fontSize: 15 }}>S</s>, run: wrap("~~", "~~", "text") },
  { k: "a", label: "Link", icon: I("M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1"),
    run: (v, s, e) => { const t = v.slice(s, e) || "link text", out = `[${t}](https://)`; return [v.slice(0, s) + out + v.slice(e), s + t.length + 3, s + t.length + 11]; } },
  { k: "ul", label: "Bulleted list", icon: I("M8 5h9M8 10h9M8 15h9M3.5 5h.01M3.5 10h.01M3.5 15h.01"), run: lines(() => "- ", /^\s*[-*•]\s+/) },
  { k: "ol", label: "Numbered list", icon: I("M8 5h9M8 10h9M8 15h9M3 4l1-.5V7M2.8 9.5c.4-.6 2-.6 2 .4 0 .8-2 1.6-2 2.6h2M2.8 14h2l-1 1.2c.8 0 1.2.4 1.2 1s-.6 1-1.2 1-1-.2-1-.4"),
    run: lines(i => `${i + 1}. `, /^\s*\d{1,3}[.)]\s+/) },
  { k: "q", label: "Quote", icon: <span style={{ fontSize: 24, fontFamily: "Georgia, serif", lineHeight: 1, marginTop: 8 }}>“</span>, run: lines(() => "> ", /^\s*>\s?/) },
];

export function Editor({ id, value, onChange, placeholder, top, left, bar = "toggle", autoFocus, rows = 3, maxLength = 2000, submit, busy, onSubmit, onCancel, compact }: {
  id?: string; value: string; onChange: (v: string) => void; placeholder: string; /** the guest's name row */ top?: ReactNode; /** beside the buttons (e.g. "I play it") */ left?: ReactNode;
  bar?: "toggle" | "always"; autoFocus?: boolean; rows?: number; maxLength?: number; submit?: string; busy?: boolean; onSubmit?: () => void; onCancel?: () => void; compact?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null), [fmt, setFmt] = useState(bar === "always");
  const [sel, setSel] = useState<[number, number] | null>(null);
  useEffect(() => { if (autoFocus) ref.current?.focus({ preventScroll: true }); }, [autoFocus]);
  useEffect(() => { if (sel && ref.current) { ref.current.focus(); ref.current.setSelectionRange(sel[0], sel[1]); setSel(null); } }, [sel]);
  const apply = (f: Fmt) => { const t = ref.current; if (!t) return; const [v, s, e] = f.run(value, t.selectionStart, t.selectionEnd);
    if (v.length > maxLength) return; onChange(v); setSel([s, e]); };
  const keys = (e: React.KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey)) return; const k = e.key.toLowerCase();
    if (k === "enter" && onSubmit) { e.preventDefault(); onSubmit(); return; }
    const f = k === "b" ? FMT[0] : k === "i" ? FMT[1] : k === "k" ? FMT[3] : null; if (f) { e.preventDefault(); apply(f); } };
  const tools = <div className="ed-tools" role="toolbar" aria-label="Formatting">{FMT.map((f, i) => <span key={f.k} style={{ display: "contents" }}>
    {(i === 3 || i === 4) && <span className="ed-sep" aria-hidden="true"/>}
    <button type="button" title={f.label} aria-label={f.label} onMouseDown={e => e.preventDefault()} onClick={() => apply(f)}>{f.icon}</button></span>)}</div>;
  return <div className={`ed${compact ? " sm" : ""}${bar === "always" ? " full" : ""}`} onClick={e => { if (e.target === e.currentTarget) ref.current?.focus(); }}>
    {top}
    <textarea id={id} ref={ref} rows={rows} value={value} maxLength={maxLength} placeholder={placeholder} aria-label={placeholder}
      onChange={e => onChange(e.target.value)} onKeyDown={keys}/>
    {fmt && tools}
    {(onSubmit || bar === "toggle") && <div className="ed-bar">
      {bar === "toggle" && <button type="button" className={`ed-aa${fmt ? " on" : ""}`} aria-pressed={fmt} title="Formatting" aria-label="Show formatting options" onClick={() => setFmt(!fmt)}>Aa</button>}
      <span className="ed-grow">{left}</span>
      {onCancel && <button type="button" className="ed-btn" onClick={onCancel}>Cancel</button>}
      {onSubmit && <button type="button" className="ed-btn pri" disabled={busy || !value.trim()} onClick={onSubmit}>{busy ? "Posting…" : submit ?? "Comment"}</button>}
    </div>}
  </div>;
}
