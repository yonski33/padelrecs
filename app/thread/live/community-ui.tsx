"use client";
// Shared pieces of the refreshed PickleballRecs community pages (owner handoff 2026-12-02, community-v2.css, scoped .cv):
// avatar, flair, the paddle search with suggestions, the toast. One look for feed, post, new post, sign in and profile.
import { CW } from "../../../lib/thread/community-words";
import { niche } from "../../../lib/niche";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ForumKind } from "../../../lib/thread/forum";
import { avatarBg, avatarStyle } from "../../../lib/thread/avatar";

// One strong tone per name with white letters, shared with every other avatar (lib/thread/avatar.ts, owner 2026-12-06).
export const avOf = (n: string, not?: string | null) => avatarBg(n, not);
/** Initials: two words give their first letters (Rob Castillo: RC), one word its first two (Mira: MI). */
export const ini = (n: string) => { const w = n.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
  return ((w.length > 1 ? w[0]![0]! + w[1]![0]! : (w[0] ?? n).slice(0, 2)) || "?").toUpperCase(); };

/** The handoff's flair words (Deal is a filter only: moderators tag deals). */
export const FLAIR: Record<ForumKind, string> = CW.flair;
export const FLAIR_PICK: ForumKind[] = ["question", "review", "tip", "bag", "discussion"];
export const FLAIR_FILTER: ForumKind[] = ["question", "review", "tip", "bag", "deal", "discussion"];
export const RULES = CW.rules;

/** `not`: the parent reply's name, so a reply never shares its parent's tone; `bg`: a tone picked for the whole thread (threadTones). */
export const Av = ({ n, md = false, not, bg }: { n: string; md?: boolean; not?: string | null; bg?: string }) => <span className={`av${md ? " md" : ""}`} style={avatarStyle(n, not, bg)} aria-hidden="true">{ini(n)}</span>;
export const Flair = ({ k }: { k: ForumKind | null }) => k ? <span className={`flair f-${k}`}>{FLAIR[k]}</span> : null;
/** The text font: Noto Sans on PickleballRecs, Barlow on SkinRecs (its soft look; headings use the site's Bricolage).
 *  Schibsted Grotesk for the Discussions feed on every site (owner mockup 2026-12-04). */
const FONT_CSS = `${niche.id === "skin" ? "family=Barlow:wght@400;500;600;700" : "family=Noto+Sans:wght@400;500;600;700;800"}&family=Schibsted+Grotesk:wght@400;500;600;700;800`;
export const Fonts = () => <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${FONT_CSS}&display=swap`} precedence="default"/>;
export const Rules = () => <div className="card"><h3>House rules</h3><ol className="rules">{RULES.map(r => <li key={r}>{r}</li>)}</ol></div>;
export const Bar = ({ p }: { p: { pos: number; mix: number; neg: number } }) => <span className="sb" aria-hidden="true">
  <i style={{ flex: p.pos, background: "#22c55e" }}/><i style={{ flex: p.mix, background: "#facc15" }}/><i style={{ flex: p.neg, background: "#ef4444" }}/></span>;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The v4 discussions (owner handoff "pickleballrecs-discussions-handoff", 2026-12-05): one dot colour per post type. */
export const DOT: Record<ForumKind, string> = { tip: "#c99a2e", bag: "#8a6fc0", question: "#4f7cc0", review: "#3f8a5f", deal: "#cf8a7c", discussion: "#8f938c" };
export const TypePill = ({ k }: { k: ForumKind | null }) => k ? <span className="d4-ty"><i style={{ background: DOT[k] }} aria-hidden="true"/>{FLAIR[k]}</span> : null;
/** The replies pill: green at 5+ replies. */
export const RepliesPill = ({ n, href, onClick, zero = "Be the first to reply" }: { n: number; href?: string; onClick?: () => void; zero?: string }) => {
  const cls = `d4-rp${n >= 5 ? " hot" : ""}`, t = n ? plural(n, "reply", "replies") : zero;
  return href ? <a className={cls} href={href}>{t}</a> : <button type="button" className={cls} onClick={onClick}>{t}</button>;
};
/** The "···" menu (Share, Report, Moderate): a small popover that closes on the next click anywhere. */
export function MoreMenu({ items, label = "More" }: { items: ({ label: string; href?: string; onClick?: () => void } | false | null | undefined)[]; label?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { const close = (e: MouseEvent) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false; };
    document.addEventListener("click", close); return () => document.removeEventListener("click", close); }, []);
  const list = items.filter(Boolean) as { label: string; href?: string; onClick?: () => void }[];
  return <details ref={ref} className="d4-more"><summary aria-label={label} title={list.map(i => i.label).join(", ")}>···</summary>
    <div className="d4-menu">{list.map(i => i.href ? <a key={i.label} href={i.href}>{i.label}</a>
      : <button key={i.label} type="button" onClick={() => { if (ref.current) ref.current.open = false; i.onClick?.(); }}>{i.label}</button>)}</div></details>;
}

/** A short message at the bottom of the screen ("Link copied", "Add your name first"). */
export function useToast() {
  const [msg, setMsg] = useState(""), t = useRef<number | undefined>(undefined);
  const show = (m: string) => { setMsg(m); window.clearTimeout(t.current); t.current = window.setTimeout(() => setMsg(""), 1900); };
  return { show, node: <div className={`toast${msg ? " on" : ""}`} role="status">{msg}</div> };
}
export const copyLink = (href: string, toast: (m: string) => void) => {
  const url = new URL(href, location.href).toString();
  navigator.clipboard?.writeText(url).then(() => toast("Link copied"), () => toast(url));
};

export type TagPaddle = { id: string; name: string; pic: string | null };
/** Tag paddles: a search over every paddle with suggestions (matched letters marked, ↑ ↓ Enter, Esc closes); tagged ones
 *  show as chips with a ×, and the search box goes once `max` are tagged. */
export function PaddleTags({ paddles, tags, setTags, max, placeholder }: { paddles: TagPaddle[]; tags: TagPaddle[]; setTags: (t: TagPaddle[]) => void; max: number; placeholder: string }) {
  const [find, setFind] = useState(""), [hi, setHi] = useState(0), [open, setOpen] = useState(false), input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => { const w = find.trim().toLowerCase(); return w ? paddles.filter(p => p.name.toLowerCase().includes(w) && !tags.some(t => t.id === p.id)).slice(0, 6) : []; }, [find, paddles, tags]);
  useEffect(() => setHi(0), [find]);
  const pick = (p: TagPaddle) => { if (tags.length < max) setTags([...tags, p]); setFind(""); setOpen(false); };
  const w = find.trim().toLowerCase();
  return <span className="ptags">
    {tags.map(t => <span key={t.id} className="tagged">{t.pic ? <img src={t.pic} alt=""/> : CW.icon}{t.name}
      <button type="button" aria-label={`Remove ${t.name}`} onClick={() => { setTags(tags.filter(x => x.id !== t.id)); setTimeout(() => input.current?.focus(), 0); }}>×</button></span>)}
    {tags.length < max && <span className="ps"><input ref={input} placeholder={placeholder} autoComplete="off" aria-label={`Tag a ${CW.item}`} value={find}
      onChange={e => { setFind(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) setHi(h => (h + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length); }
        else if (e.key === "Enter") { e.preventDefault(); if (hits[hi]) pick(hits[hi]!); } else if (e.key === "Escape") setOpen(false); }}/>
      {open && w && <div className="sug">{hits.length ? hits.map((p, i) => { const k = p.name.toLowerCase().indexOf(w);
        return <button key={p.id} type="button" className={i === hi ? "on" : undefined} onMouseDown={e => e.preventDefault()} onClick={() => pick(p)}>
          {p.pic ? <img src={p.pic} alt=""/> : <span style={{ width: 18, textAlign: "center" }}>{CW.icon}</span>}
          <span>{p.name.slice(0, k)}<mark>{p.name.slice(k, k + w.length)}</mark>{p.name.slice(k + w.length)}</span></button>; })
        : <div className="none">{`No ${CW.item} found. Post without one`}, or <a href="/contact" onMouseDown={e => e.preventDefault()}>suggest it</a>.</div>}</div>}</span>}
  </span>;
}
