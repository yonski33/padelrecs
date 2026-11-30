"use client";
// PickleballRecs "pop" about / affiliate / contact / privacy: the mock itself (pickleballrecs-handoff prototypes/07-…html),
// its markup and class names (shell, sideNav, zq) and its own stylesheet (pop-in.css, scoped to .pki), filled with the live
// pages' own copy (lib/thread/copy.ts, app/thread/privacy): the mock's placeholder text is not used, so nothing new is
// promised and there is no "we/us". Sections open in place; their text is in the HTML. Contact keeps the live form.
import { useState, type ReactNode } from "react";
import { th } from "../../../lib/thread/look";
import { buzz } from "./pop-home";

export type InfoKey = "about" | "affiliate" | "contact" | "privacy";
export type InfoData = { key: InfoKey; kick: string; h1: string; hl: string; lead: string[]; sections: { title: string; body: string[] }[];
  amazon: { title: string; body: string } | null; cta: { title: string; body: string } | null };
const PAGES: [InfoKey, string, string][] = [["about", "About", "/about"], ["affiliate", "Affiliate disclosure", "/affiliate-disclosure"], ["contact", "Contact", "/contact"], ["privacy", "Privacy", "/privacy"]];
const pop = (href: string) => `${th(href)}?view=pop`;
/** "{contactLink}" / "{contact}" in the live copy become a link to the contact form. */
const text = (t: string): ReactNode => { const m = /\{contact(?:Link)?\}/.exec(t); if (!m) return t;
  return <>{t.slice(0, m.index).replace(/Email $/, "Write through ")}<a href={pop("/contact")}>the contact form</a>{t.slice(m.index + m[0].length)}</>; };

export function PopInfo({ d, form }: { d: InfoData; form?: ReactNode }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const zq = (i: number) => { buzz(open[i] ? [5, 16, 8] : [5, 22, 5, 22, 10]); setOpen(o => ({ ...o, [i]: !o[i] })); };
  const pages = PAGES;
  return <div className="pki">
    <nav className="crumbs" id="crumbs" aria-label="Breadcrumb"><a href={pop("/")}>Home</a> › <span>{PAGES.find(p => p[0] === d.key)![1]}</span></nav>
    <div id="grid"><div id="view"><div className="lgrid">
      <nav className="lnav" aria-label="About and legal"><b>About &amp; fine print</b>{pages.map(([k, l, h]) => <a key={k} href={pop(h)} aria-current={k === d.key ? "page" : undefined}>{l}</a>)}
        <a href={pop("/how-rankings-work")}>How rankings work ›</a></nav>
      <article className="lcard"><div className="lband"><span className="rkick">{d.kick}</span><h1>{`${d.h1} `}<span>{d.hl}</span></h1>
        {d.lead.map(p => <p key={p} className="lead">{text(p)}</p>)}</div>
        <div className="lbody">
          {form && <div className="pop-live">{form}</div>}
          {d.sections.map((s, i) => { const on = !!open[i];
            return <div key={s.title} className={`zq${on ? " on" : ""}`}><button type="button" className="zqh" aria-expanded={on} onClick={() => zq(i)}><span>{s.title}</span><i aria-hidden="true">{on ? "−" : "+"}</i></button>
              <div className="zqd"><div inert={!on}><div className="zqa">{s.body.some(b => b.startsWith("• ")) ? <ul>{s.body.map(b => <li key={b}>{text(b.replace(/^• /, ""))}</li>)}</ul> : s.body.map(b => <p key={b}>{text(b)}</p>)}</div></div></div></div>; })}
          {d.amazon && <div className="amzbox"><b>{d.amazon.title}</b><p>{d.amazon.body}</p></div>}
          {d.cta && <div className="lcta"><div><b>{d.cta.title}</b><p>{text(d.cta.body)}</p></div>
            {d.key === "about" ? <><a className="amz" href={th("/add-review")}>+ Add a review</a><a className="amz ghost" href={pop("/contact")}>Contact</a></> : <a className="amz" href={pop("/contact")}>Contact ›</a>}</div>}
        </div></article>
    </div></div></div>
  </div>;
}
