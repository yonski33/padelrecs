// The v4 rankings hub (owner mock "PickleballRecs Rankings Hub", 2026-12-05), PickleballRecs (lib/thread/sites.ts v4Site):
// "Paddle rankings" with the marker, jump chips to every list, Best overall as a big card with its top 3 (photo, how many
// loved it, the loved/mixed/not bar), then "Find the right fit": a card per other list with its blurb and top 3. Real lists
// and counts only (rankings-data.ts); CSS in v4.css (.v4rh; .v4k is the creators index).
import { th } from "../../../lib/thread/look";
import { withoutYear } from "../../../lib/brand-name";
import { niche } from "../../../lib/niche";
import { amazonLinksOn } from "../../../lib/amazon-offer";
import { W } from "../../../lib/thread/words";
import type { ThreadRanking } from "../rankings-data";
import type { ThreadRow } from "../ui";

/** lead: the line under the heading where the lists are not all ordered by most loved (SkinRecs). Where list names repeat across
 *  groups (SkinRecs: "Moisturizers" for sensitive, acne, dry and oily skin, 2026-12-05) the chips and cards go by group. */
export function HubV4({ lists, rows, how, lead }: { lists: ThreadRanking[]; rows: Map<string, ThreadRow>; how: string; lead?: string }) {
  const shown = lists.filter(l => !l.kids && l.ids.length > 0), top = shown[0], rest = shown.slice(1);
  const row = (id: string) => rows.get(id);
  const names = shown.map(l => l.short ?? l.label), grouped = new Set(names).size < names.length;
  const groups = [...new Set(shown.map(l => l.group))];
  const card = (l: ThreadRanking) => <a key={l.slug} className="v4rh-c" href={th(l.href)}>
    <span className="t"><b>{l.short ?? l.label}</b>{l.blurb && <span>{l.blurb}</span>}</span>
    <span className="rows">{l.ids.slice(0, 3).map((id, i) => { const r = row(id); return r ? <span key={id} className={i === 0 ? "f" : undefined}><i>{i + 1}</i>{withoutYear(r.name)}</span> : null; })}</span>
    <span className="go">See the full list →</span></a>;
  return <main className="th-main v4rh">
    <section className="v4rh-head">
      {/* AudioRecs' item word is "pair": "Headphone rankings" reads better than "Pair rankings". */}
      <h1>{niche.id === "audio" ? "Headphone " : `${W.item.charAt(0).toUpperCase()}${W.item.slice(1)} `}<span className="mk">rankings</span></h1>
      <p>{lead ?? `Every list is ordered by how many ${W.people} loved each ${W.item}. Start with the overall favourites, or pick what matters to you.`}</p>
    </section>
    {grouped ? <nav className="v4rh-jump v4rh-jg" aria-label="All rankings">{groups.map(g => <div key={g}><span>{g}</span>
      {shown.filter(l => l.group === g).map(l => <a key={l.slug} href={th(l.href)}>{l.short ?? l.label}</a>)}</div>)}</nav>
      : <nav className="v4rh-jump" aria-label="All rankings">{shown.map(l => <a key={l.slug} href={th(l.href)}>{l.short ?? l.label}</a>)}</nav>}
    {top && <section className="v4rh-top">
      <div className="v4rh-top-h"><div><span className="k">{grouped ? top.group.toUpperCase() : "MOST LOVED OVERALL"}</span><h2>{top.short ?? top.label}</h2></div>
        <a href={th(top.href)}>{`See all ${top.ids.length} →`}</a></div>
      <div className="v4rh-top-g">{top.ids.slice(0, 3).map((id, i) => { const r = row(id); if (!r) return null; const o = r.pos + r.mix + r.neg;
        return <a key={id} className="v4rh-p" href={th(r.href)}>
          <span className={`n${i === 0 ? " g" : ""}`}>{i + 1}</span>
          <span className="ph">{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : null}</span>
          <span className="tx"><b>{withoutYear(r.name)}</b>
            {o > 0 && <><span className="l"><strong>{r.pos}</strong> loved it</span>
              <span className="bar" aria-label={`${r.pos} loved, ${r.mix} mixed, ${r.neg} not for me`}><i className="p" style={{ flex: r.pos }}/><i className="m" style={{ flex: r.mix }}/><i className="x" style={{ flex: r.neg }}/></span></>}</span>
        </a>; })}</div>
    </section>}
    {grouped ? groups.map(g => { const ls = rest.filter(l => l.group === g); return ls.length > 0 && <section key={g} className="v4rh-fit"><h2>{g}</h2>
      <div className="v4rh-g">{ls.map(card)}</div></section>; })
      : rest.length > 0 && <section className="v4rh-fit"><h2>Find the right fit</h2><div className="v4rh-g">{rest.map(card)}</div></section>}
    <p className="v4rh-note">{`No brand pays for a spot.${amazonLinksOn() ? ` Shop links may earn ${niche.site.name} a commission and never change the order.` : ""} `}<a href={th(how)}>How rankings work</a></p>
  </main>;
}
