// The creators home (owner handoff "PickleballRecs Home Thread v6", 2026-11-22), served at "/" on the CREATOR_PAGE sites
// (lib/thread/sites.ts). Sections, as the mock: hero + quick match + fine-tune, Top paddles right now (live/creators-home.tsx),
// Top picks, 2027 paddles just in (only when real 2027 paddles are listed), Latest YouTube review summaries, Latest questions
// from the community; sidebar: Latest from the comments, Rankings, New from around the web.
// Owner 2026-11-22, after the first live day: the list and Top picks rank by the site's own players again (padelListData and
// threadTopPicks, the same rows, votes and curated order as the catalogue and the rankings, PR #600). Creator reviews are few
// and almost all positive, so they never set the order or the loved/mixed bar; they add a praise line ("Praised for spin in
// 13 reviews"), a price and the YouTube summaries. Reusable: lib/thread/creator-home.ts rowExtras and lib/thread/site-sentiment.ts
// take the site's own words (SkinRecs: "people").
import type { CSSProperties } from "react";
import { Shell } from "./shell";
import { threadRows, threadFeed, threadHomeSide, threadTopPicks } from "./data";
import { threadRankings } from "./rankings-data";
import { padelListData } from "./padel-list-data";
import { LatestQuestions } from "./latest-questions";
import { th } from "../../lib/thread/look";
import { niche, catalogPath } from "../../lib/niche";
import { commenterName } from "../../lib/thread/display-name";
import { dayLabel } from "../../lib/thread/web-sources";
import { justIn } from "../../lib/thread/just-in";
import { withoutYear } from "../../lib/brand-name";
import { oneShape } from "../../lib/thread/shape";
import { ago } from "./ui";
import { Ago } from "./live/ago";
import { STANCE_LABEL } from "../../lib/thread/creators";
import { rowLinks } from "./row-links";
import { opinionsLabel } from "../../lib/thread/site-sentiment";
import { SHOWN } from "../../lib/thread/top-picks";
import { W } from "../../lib/thread/words";
import { creatorHome } from "../../lib/thread/creator-data";
import { creatorPageFor, creatorPageOn, CREATOR_VIEW, justInSite, v4Site } from "../../lib/thread/sites";
import { CreatorsHomeTop, type HomeExtra } from "./live/creators-home";
import { storiesSite } from "../../lib/thread/sites";
import { threadStories } from "./stories-data";
import { MemberMark } from "./live/member-mark";
import { forumSite } from "../../lib/thread/sites";
import { forumThreads } from "./forum-data";
import { hubPosts } from "./hub-posts";
import { HomeCommunity } from "./live/home-community";
import "./creators-home.css";
import "./community-v2.css";


const ICON = {
  target: <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><circle cx="10" cy="10" r="5"/><circle cx="10" cy="10" r="1.6"/></svg>,
  arm: <svg width="21" height="19" viewBox="0 0 22 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 18h18c0-4-3-6-7-6l-3-6c-1-2-3-3-5-2l2 5-3 2v7"/></svg>,
  ctrl: <svg width="21" height="17" viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M1 3h20M1 9h20M1 15h20"/><circle cx="7" cy="3" r="2" fill="#fff"/><circle cx="15" cy="9" r="2" fill="#fff"/><circle cx="9" cy="15" r="2" fill="#fff"/></svg>,
  bolt: <svg width="15" height="19" viewBox="0 0 12 15" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true"><path d="M7 1L1.5 8.5H6L5 14l5.5-7.5H6z"/></svg>,
  spin: <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M5 7c3 2 7 2 10 0M5 13c3-2 7-2 10 0"/></svg>,
  shield: <svg width="17" height="19" viewBox="0 0 18 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M9 1l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V4z"/><path d="M6 10l2 2 4-4"/></svg>,
} as const;
/** Each vote board's icon (lib/thread/top-picks.ts keys). */
const BOARD_ICON: Record<string, keyof typeof ICON> = { sweet: "target", arm: "arm", control: "ctrl", power: "bolt", spin: "spin", beginner: "target", pop: "bolt", soft: "shield",
  // LaptopRecs' boards (lib/thread/top-picks.ts LAPTOP_CATS).
  battery: "bolt", fast: "bolt", screen: "target", keyboard: "ctrl",
  // PadelRecs' boards (lib/thread/top-picks.ts PADEL_CATS).
  net: "ctrl", intermediate: "target", defence: "shield", trampoline: "spin",
  // SkinRecs' boards (lib/thread/top-picks.ts SKIN_CATS).
  gentle: "shield", dry: "target", oily: "target", rich: "ctrl", light: "ctrl", dewy: "spin", matte: "spin", makeup: "target", value: "bolt",
  // CoffeeRecs' boards (lib/thread/top-picks.ts COFFEE_CATS).
  taste: "target", easy: "shield", consistent: "spin", build: "ctrl", quiet: "shield",
  // RunningRecs' boards (lib/thread/top-picks.ts RUNNING_CATS).
  cushion: "shield", bounce: "bolt", stable: "ctrl", sizing: "target", lasts: "spin",
  // KeyboardRecs' boards (lib/thread/top-picks.ts KEYBOARD_CATS).
  feel: "target", sound: "spin", gaming: "bolt", software: "ctrl" };
const PILL_BG = { pos: "oklch(0.93 0.08 145)", mix: "oklch(0.95 0.08 95)", neg: "oklch(0.93 0.05 35)" } as const;
const TYPE_BG: Record<string, string> = { Widebody: "oklch(0.94 0.06 125)", Standard: "oklch(0.94 0.04 250)", Elongated: "oklch(0.93 0.05 35)", Hybrid: "oklch(0.94 0.04 250)",
  // PadelRecs' shapes.
  Round: "oklch(0.94 0.06 125)", Teardrop: "oklch(0.94 0.04 250)", Diamond: "oklch(0.93 0.05 35)" };

/** The creators home (the owner's Home Thread v6 handoff). */
export async function CreatorsHomeBody() {
  const home = await creatorHome(niche.id);
  // The community homes (owner 2026-12-03, PickleballRecs then SkinRecs): "From the community" under the list, the
  // /discussions feed's newest posts.
  const COMMUNITY = forumSite(niche.id);
  const community = COMMUNITY ? await forumThreads().then(f => hubPosts(f.threads, f.rackets).slice(0, 30)).catch(() => []) : [];
  const [{ all, rows: byId, ctx }, d, side, lists, feed, picks, tales] = await Promise.all([threadRows(), padelListData(), threadHomeSide(), threadRankings(), threadFeed(), threadTopPicks(),
    storiesSite(niche.id) ? threadStories(3) : []]);
  const bySlug = new Map(all.map(r => [r.slug, r]));
  // With CREATOR_PAGE on, the normal address is the creator page; the ?view= preview link only while it is off.
  const hrefOf = (slug: string, href: string) => !creatorPageOn(niche.id) && creatorPageFor(niche.id, slug) ? `${href}?view=${CREATOR_VIEW}` : href;
  // Ranked by the site's own players (owner 2026-11-22, after #649 went live): the same rows, votes, curated order and filters
  // as the catalogue list (padelListData, PR #600). Creator reviews add a praise line and a price, never the order or counts.
  const rows = d.rows, curated = d.curated, brands = d.brands;
  // Each row's links (app/thread/row-links.ts, shared with the ranking lists): praise pill, See reviews, the current price.
  const links: Record<string, HomeExtra> = await rowLinks(rows, { pills: d.pills ?? {}, hrefOf, amazonFallback: true });
  // The community home (owner 2026-12-03): the pill is the paddle's top site vote ("Lots of spin · 12 players",
  // lib/thread/vote-pill.ts, as on DiscGolfRecs), never the creator-review praise line.
  const extra: Record<string, HomeExtra> = COMMUNITY ? Object.fromEntries(Object.entries(links).map(([id, x]) => [id, { ...x, pill: d.pills?.[id] ?? null }])) : links;
  const now = Date.now();
  const total = home?.total ? `${home.total.toLocaleString("en-US")} reviews ${niche.id === "pickleball" || niche.id === "skin" ? "summarized" : "summarised"}` : "";
  const name = (slug: string) => { const r = bySlug.get(slug); return r ? withoutYear(r.name) : slug; };

  // Top picks: the site's vote boards (threadTopPicks, the same lists the other homes show), six at most.
  const bd = picks.lists.slice(0, SHOWN);
  // 2027 paddles just in: real 2027 models only (the catalogue's just-in rule); hidden otherwise.
  const listed = new Map((ctx?.data.listed ?? []).map(x => [x.id, x]));
  const added = Object.fromEntries(all.map(r => [r.id, listed.get(r.id)?.createdAt ?? ""]));
  const ji = ctx && justInSite(niche.id) ? justIn(all.filter(r => listed.has(r.id)), added) : null, fresh = ji && ji.year === 2027 ? ji.rows : [];
  // The sidebar, from the site's own data: newest comments, the rankings, Reddit summaries.
  const said = side.filter(x => x.kind === "comment").slice(0, 3);
  // PickleballRecs has 8 lists (Grok audit 2026-11-24: Best hybrid was cut off the home list while Best elongated showed).
  const rankLinks = lists.slice(0, niche.id === "pickleball" ? 8 : 7).map(l => ({ label: l.label, href: l.href }));
  // LaptopRecs: older generations never list (lib/thread/laptop-lines.ts), here or in the YouTube summaries below.
  const LT = niche.id === "laptop";
  const web = feed.filter(f => f.kind === "reddit" && byId.has(f.racketId) && (!LT || byId.get(f.racketId)!.current)).slice(0, 2);
  // Listed paddles only, four (Grok audit 2026-11-24: two linked unlisted pages without a photo); LaptopRecs: current only.
  const latest = (home?.latest ?? []).filter(c => bySlug.has(c.slug) && (!LT || bySlug.get(c.slug)?.current)).slice(0, 4);
  const cut = (t: string, n: number) => t.length > n ? `${t.slice(0, t.lastIndexOf(" ", n - 3))}...` : t;
  // The v4 home (owner mock "PickleballRecs Home v4", 2026-12-05): Top picks as cards (below the list since 2026-12-05),
  // each with its top rows and a bar against the first; the side and community sections in the mock's words.
  const V4 = v4Site(niche.id);
  const picksV4 = V4 && bd.length > 0 ? <section key="tp4" className="v4h-picks">
    <div className="v4h-picks-h"><h2>{`Top picks by ${W.people}`}</h2><span>{`From ${opinionsLabel(picks.total, W.person)} and votes`}</span></div>
    <div className="v4h-boards">{bd.map(b => { const top = Math.max(1, b.rows[0]?.n ?? 1);
      return <div key={b.cat.key} className="v4h-board">
        <div className="v4h-board-h"><b>{b.cat.title}</b><a href={th(b.cat.href)}>See all</a></div>
        {b.rows.map((o, j) => { const r = byId.get(o.id);
          return <a key={o.id} className={j === 0 ? "first" : undefined} href={th(r ? hrefOf(r.slug, r.href) : catalogPath)} title={`${o.n} ${o.n === 1 ? W.person : W.people} picked it`}>
            <span className="t"><span className="nm"><span className="i">{j + 1}</span>{withoutYear(o.name)}</span><span className="v">{`${o.n} →`}</span></span>
            <span className="b" aria-hidden="true"><i style={{ width: `${Math.round((100 * o.n) / top)}%` }}/></span></a>; })}
      </div>; })}</div>
  </section> : null;

  // SkinRecs on v4 (owner mock "SkinRecs Home", 2026-12-05, "work with what we have"): "Step by step" (not "Shop by …": owner,
  // "we are not a shop") in place of the
  // vote boards: the product types in routine order, each with its count of listed products and its most loved product (photo
  // and name). Types with no listed products stay out (no toners yet).
  const SKIN4 = V4 && niche.id === "skin";
  // The non-sport v4 homes (owner 2026-12-05: "coffee and audio will use the same template like skin"): tiles per product type
  // in place of the vote boards. SkinRecs: the six core steps, in the order they go on (the mock's six; other types live in the
  // SleepRecs (2026-12-09, the redesign port): the same tiles, its categories in menu order.
  // FragranceRecs (2026-12-10, the redesign port): the same, its For groups (Men, Women, Unisex).
  // menu and the catalogue). CoffeeRecs and AudioRecs: their menu types in menu order. KeyboardRecs and CameraRecs (2026-12-09) the same.
  const TILES4 = V4 && (SKIN4 || niche.id === "coffee" || niche.id === "audio" || niche.id === "keyboard" || niche.id === "laptop" || niche.id === "camera" || niche.id === "monitor" || niche.id === "sleep" || niche.id === "fragrance");
  const ORDER = SKIN4 ? ["Cleanser", "Toner", "Serum", "Treatment", "Moisturizer", "Sunscreen"] : (niche.typePages ?? []).map(t => t.shape);
  const steps = TILES4 ? ORDER.flatMap(shape => { const tp = (niche.typePages ?? []).find(t => t.shape === shape);
    const rs = all.filter(r => r.shape === shape && r.current !== false); if (!tp || rs.length === 0) return [];
    const top = [...rs].sort((a, b) => b.pos - a.pos || b.n - a.n)[0]!; return [{ tp, n: rs.length, top }]; }).slice(0, 6) : [];
  const [tileHead, tileLine] = SKIN4 ? ["Step by step", "The most loved product in each routine step"] : ["By category", "The most loved product in each category"];
  const routine = TILES4 && steps.length > 0 ? <section key="rs" className="v4h-picks v4s-steps">
    <div className="v4h-picks-h"><h2>{tileHead}</h2><span>{tileLine}</span></div>
    <div className="v4s-grid" style={{ "--n": steps.length } as CSSProperties}>{steps.map((x, i) => <a key={x.tp.slug} className="v4s-step" href={th(`/${x.tp.slug}`)}>
      <span className="k">{SKIN4 ? <b>{`STEP ${i + 1}`}</b> : <span/>}<span>{`${x.n} ${x.n === 1 ? "product" : "products"}`}</span></span>
      <strong>{x.tp.label}</strong>
      <span className="ph">{x.top.pic ? <img src={x.top.pic} alt="" loading="lazy"/> : null}</span>
      <span className="nm"><i>#1</i>{withoutYear(x.top.name)}</span></a>)}</div>
  </section> : null;
  const skinNote = SKIN4 ? <section key="mn" className="v4s-note"><b>Experiences, not medical advice</b>
    <span>Rankings reflect what people report. For persistent acne, rashes or reactions, see a dermatologist. Patch-test anything new.</span></section> : null;

  return <Shell search={!V4}>
    <main className="tch">
      <CreatorsHomeTop before={TILES4 ? routine : null} said={V4 ? picks.total : 0} rows={rows} extra={extra} curated={curated} added={d.added} total={total} brands={brands} {...(d.laptop ? { laptop: d.laptop } : {})} {...(d.skin ? { skin: d.skin } : {})} {...(d.coffee ? { coffee: d.coffee } : {})} {...(d.wire && niche.id === "audio" ? { audio: d.wire } : {})} {...(d.running ? { running: d.running } : {})} {...(d.keyboard ? { keyboard: d.keyboard } : {})} {...(d.monitor ? { monitor: d.monitor } : {})} {...(d.camera ? { camera: d.camera } : {})} {...(d.sleep ? { sleep: d.sleep } : {})} {...(d.fragrance ? { fragrance: d.fragrance } : {})} {...(d.climbing ? { climbing: d.climbing } : {})}
        after={<>
          {/* Sport sites (owner 2026-12-05): the list sits right under the quick match it re-ranks; the vote boards follow it. */}
          {!TILES4 && picksV4}
          {COMMUNITY && <HomeCommunity key="fc" posts={community} v4={V4}/>}
          {!V4 && bd.length > 0 && <section key="tp" className="tch-card tch-sec">
            <div className="tch-sec-h"><h2><svg width="28" height="26" viewBox="0 0 30 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M15 3C8 3 3 7.3 3 12.5c0 2.6 1.3 5 3.4 6.7L5 25l6.3-3.2c1.2.3 2.4.5 3.7.5 7 0 12-4.3 12-9.8S22 3 15 3z"/><g fill="currentColor" stroke="none"><circle cx="10" cy="12.5" r="1.5"/><circle cx="15" cy="12.5" r="1.5"/><circle cx="20" cy="12.5" r="1.5"/></g></svg>{`Top picks by ${W.people}`}
              <svg width="17" height="20" viewBox="0 0 20 22" fill="none" stroke="oklch(0.92 0.17 105)" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><path d="M4 9L10 3M6 14L16 10M7 19L17 19"/></svg></h2>
              <span>{`From ${opinionsLabel(picks.total, W.person)} and votes`}</span></div>
            <div className="tch-boards">{bd.map(b => <div key={b.cat.key} className="tch-board">
              <span className="tch-board-h">{ICON[BOARD_ICON[b.cat.key] ?? "shield"]}<b>{b.cat.title}</b><a href={th(b.cat.href)}>See all</a></span>
              {b.rows.map((o, j) => { const r = byId.get(o.id);
                return <a key={o.id} className={j === 0 ? "first" : undefined} href={th(r ? hrefOf(r.slug, r.href) : catalogPath)}
                  title={`${o.n} ${o.n === 1 ? W.person : W.people} picked it`}><span>{`${j + 1}.`}</span><span>{withoutYear(o.name)}</span><span>{o.n}</span></a>; })}
            </div>)}</div>
          </section>}

          {fresh.length > 0 && <section key="ji" className="tch-card tch-sec">
            <div className="tch-sec-h"><h2><span className="tch-new">NEW</span>{`2027 ${niche.words.many} just in`}</h2><a className="tch-all" href={th(catalogPath)}>{`All new ${niche.words.many} →`}</a></div>
            <div className="tch-new-g">{fresh.map(r => { const t = r.pos + r.mix + r.neg, at = added[r.id], shape = oneShape(r.shape);
              return <a key={r.id} className="tch-new-c" href={th(r.href)}>
                <span className="tch-new-ph">{at && <span className="tch-when"><Ago at={at} initial={ago(at, now)}/></span>}{r.pic ? <img src={r.pic} alt="" loading="lazy"/> : <span className="tch-noimg"/>}</span>
                <strong>{withoutYear(r.name)}</strong>
                <span className="tch-new-chips">{shape && <span style={{ background: TYPE_BG[shape] ?? "#fff" }}>{shape}</span>}{r.feel && <span>{niche.id === "keyboard" || niche.id === "monitor" || niche.id === "camera" || niche.id === "climbing" ? r.feel : `${r.feel} feel`}</span>}</span>
                {t > 0 && <span className="tch-new-s"><span className="tch-bar" aria-hidden="true"><i className="p" style={{ flex: r.pos }}/><i className="m" style={{ flex: r.mix }}/><i className="n" style={{ flex: r.neg }}/></span>
                  <span>{`${r.pos} loved · ${r.mix} mixed · ${r.neg} not for me`}</span></span>}
                <span className="tch-new-f"><span>See reviews ›</span></span>
              </a>; })}</div>
          </section>}

          {!COMMUNITY && home && latest.length > 0 && <section key="yt" id="reviews" className="tch-card tch-sec tch-yt">
            <div className="tch-sec-h"><h2><svg width="28" height="26" viewBox="0 0 30 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M15 3C8 3 3 7.3 3 12.5c0 2.6 1.3 5 3.4 6.7L5 25l6.3-3.2c1.2.3 2.4.5 3.7.5 7 0 12-4.3 12-9.8S22 3 15 3z"/><g fill="currentColor" stroke="none"><circle cx="10" cy="12.5" r="1.5"/><circle cx="15" cy="12.5" r="1.5"/><circle cx="20" cy="12.5" r="1.5"/></g></svg>Latest YouTube review summaries</h2></div>
            {latest.map(c => { const r = bySlug.get(c.slug), href = r ? hrefOf(c.slug, r.href) : catalogPath;
              return <article key={`${c.slug}:${c.creator}`}>
                <a className="tch-yt-p" href={th(href)}><span>{r?.pic ? <img src={r.pic} alt="" loading="lazy"/> : <span className="tch-noimg"/>}</span><b>{name(c.slug)}</b></a>
                <span className="tch-yt-m"><strong>{c.creator}</strong><span className="tch-take" style={{ background: PILL_BG[c.stance] }}>{STANCE_LABEL[c.stance]}</span>
                  <a className="tch-ytag" href={c.url} target="_blank" rel="noopener nofollow">▶ YouTube</a><span>{`· ${dayLabel(c.date)}`}</span></span>
                <p>{c.text}</p>
              </article>; })}
            <a className="tch-all c" href={th(catalogPath)}>See all summaries →</a>
          </section>}

          {/* The community home (owner 2026-12-03) drops "Latest YouTube review summaries" and "Latest questions". */}
          {!COMMUNITY && <LatestQuestions key="lq"/>}
          {skinNote}
        </>}
        side={<aside className="tch-side">
          {said.length > 0 && <section key="cm" className="tch-card tch-sbox">
            {V4 ? <h3>Latest comments</h3> : <h3>Latest from the comments<svg width="15" height="17" viewBox="0 0 20 22" fill="none" stroke="oklch(0.92 0.17 105)" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><path d="M4 9L10 3M6 14L16 10M7 19L17 19"/></svg></h3>}
            {said.map(c => { const r = byId.get(c.racketId)!;
              return V4 ? <a key={c.id} className="v4h-said" href={th(`${r.href}#comments`)}><span className="tch-sm"><strong>{commenterName(c.alias)}</strong>{" on "}<strong>{withoutYear(r.name)}</strong>{" · "}<Ago at={c.at} initial={ago(c.at, now)}/></span>
                <span>{cut(c.body, 110)}</span></a>
                : <a key={c.id} href={th(`${r.href}#comments`)}><span className="tch-sm"><strong>{commenterName(c.alias)}</strong>{" · "}<Ago at={c.at} initial={ago(c.at, now)}/></span>
                <b>{withoutYear(r.name)}</b><span>{cut(c.body, 110)}</span></a>; })}
          </section>}
          {rankLinks.length > 0 && <section key="rk" className="tch-rank-box">
            <div>Rankings</div>
            <nav>{rankLinks.map(k => <a key={k.href} href={th(k.href)}><span>{k.label}</span><span aria-hidden="true">→</span></a>)}</nav>
          </section>}
          {/* PadelRecs' member stories (the pilot): the latest 3, under Rankings as on its earlier home. */}
          {tales.length > 0 && <section key="st" className="tch-card tch-sbox">
            <h3>Stories</h3>
            {tales.map(t => <a key={t.id} href={th(`/stories/${t.slug}`)}><span className="tch-sm"><strong>{t.author.name}</strong><MemberMark/></span><b>{t.title}</b></a>)}
            <a className="tch-all" href={th("/stories")}>All stories →</a>
          </section>}
          {web.length > 0 && <section key="wb" className="tch-card tch-sbox">
            <h3>{V4 ? "From around the web" : "New from around the web"}</h3>
            {web.map(w => { const r = byId.get(w.racketId)!;
              return <a key={w.id} href={th(`${r.href}#reviews`)}><span className="tch-sm">{V4 ? `Reddit · ${w.who}` : <><span className="tch-reddit">Reddit</span>{w.who}</>}</span>
                <b>{withoutYear(r.name)}</b><span>{cut(w.text, 110)}</span></a>; })}
          </section>}
        </aside>}/>
    </main>
  </Shell>;
}
