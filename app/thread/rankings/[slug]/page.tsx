// Thread ranking page (Rankings Thread v2): no sort control; the ranking pills, the list (curated picks first on the site's own
// lists), how players rate them, questions answered from this list's own data, and "See how you match" beside it.
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Shell } from "../../shell";
import { threadRows, threadBoards, skinOf, audioOf } from "../../data";
import { v3Site, v4Site, SHORT_LIST_HOME } from "../../../../lib/thread/sites";
import { V4RankList, type V4RankRow } from "../../live/ranking-v4";
import { v4Shops } from "../../row-links";
import { votePill, AUDIO_PILL_LABELS, SIMRACING_PILL_WORDS, SIMRACING_PILL_LABELS, PICKLEBALL_PILL_WORDS, PICKLEBALL_PILL_LABELS, DISCGOLF_PILL_LABELS, SKIN_PILL_WORDS, SKIN_PILL_LABELS } from "../../../../lib/thread/vote-pill";
import { traitGroupsForType } from "../../../../lib/thread/traits";
import { TRAIT_GROUPS } from "../../../../lib/thread/traits";
import { GUIDE_LINK_LABELS } from "../../../../lib/thread/copy";
import { threadRankings, ratingsFor } from "../../rankings-data";
import { ratingCategory, ratingHow } from "../../../../lib/category-rating";
import { SKIN_NEEDS } from "../../../../lib/skin-lists";
import { HubCards, hubRatings } from "../../hub-cards";
import { RankingList, SideMatch } from "../../live/lists";
import { SkinMatchBox, SkinRankRows, SkinRankMatch } from "../../live/skin-match";
import { HubV3 } from "../hub-v3";
import { quickMatchFor } from "../../../../lib/thread/sites";
import { Faq } from "../../live/faq";
import { Comments } from "../../live/comments";
import { Discussion } from "../../live/discussion";
import { niche } from "../../../../lib/niche";
import { Boards } from "../../boards";
import { SideBox, LinkList, NarrowLinks, plural } from "../../ui";
import { th } from "../../../../lib/thread/look";
import { generateMetadata as liveMetadata } from "../../../rankings/[slug]/page";
import { JsonLd, crumbs, base } from "../../seo";
import { W } from "../../../../lib/thread/words";
import { threadFeed } from "../../data";
import { ELBOW_SLUG, GUIDE_PATHS } from "../../../../lib/thread/look";
import { RankRows, QuickMatch, type V5Row } from "../../live/ranking-v5";
import { traitCounts, traitGroup } from "../../data";
import { listOrder, listPill } from "../../../../lib/thread/vote-order";
import { oneShape } from "../../../../lib/thread/shape";
import { expertLine } from "../../../../lib/thread/expert-lists";
import { rowLinks } from "../../row-links";
import { listGists } from "../../list-gist";
/** PadelRecs (owner 2026-11-21): no "Ranked by player score…" line, the lists as one dropdown, and phone rows with the rank
 *  inline (th-hp, as on the home page). */
const PADEL = niche.id === "padel";
/** The v3 ranking page (padel's RankingV5): PadelRecs and the sites rolled onto it (AudioRecs, V3-ROLLOUT-BRIEF). */
const V3 = v3Site(niche.id), AUDIO = niche.id === "audio";
const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
const short = (label: string) => label.replace(/^Best (for )?/, "").replace(/^./, c => c.toUpperCase());

const { one: ONE, many: MANY } = niche.words;
// The community sites (owner 2026-12-03, PickleballRecs then SkinRecs): the product page's comment section in the list's column.
const PICKLEBALL = niche.id === "pickleball", TALK = PICKLEBALL || niche.id === "skin" || niche.id === "running", DG = niche.id === "discgolf", SKIN = niche.id === "skin", SR = niche.id === "simracing", LT = niche.id === "laptop", CF = niche.id === "coffee", RN = niche.id === "running";
/** KeyboardRecs (2026-12-03): CoffeeRecs' rules (lists by most loved, no side quick match yet), with no guide cards (no guides). */
/** MonitorRecs (2026-12-03): KeyboardRecs' rules. */
const MN = niche.id === "monitor";
/** CameraRecs (2026-12-04, the redesign port): MonitorRecs' rules, with its own quick match (live/camera-match.tsx). */
const CA = niche.id === "camera";
/** SleepRecs (2026-12-09, the redesign port): CameraRecs' rules. */
const SL = niche.id === "sleep";
/** FragranceRecs (2026-12-10, the redesign port): SleepRecs' rules. */
const FR = niche.id === "fragrance";
/** ClimbingRecs (2026-12-09, the redesign port): CameraRecs' rules. */
const CL = niche.id === "climbing";
const KB = niche.id === "keyboard", GEAR = CF || KB || MN || CA || SL || FR || CL;
/** Sites whose ranking rows carry the home rows' See reviews and price links (owner 2026-11-27). */
const ROW_LINKS = new Set(["pickleball", "padel", "skin", "discgolf", "laptop", "running"]);
/** The sidebar's "See how you match": the site's own quick match, the one its home shows, or no card (lib/thread/sites.ts). */
const QM = quickMatchFor(niche.id);
/** Sites whose product pages use the v7b Discussion (PadelRecs, #565) use it here too, so the two never disagree; the rest
 *  keep Comments. Same thread (`ranking:<slug>`), posting, votes and owner tools either way. */
const V7B_DISCUSSION = niche.id === "padel";
/** The arm and shape FAQ lines, the site's own (PickleballRecs: its Rankings and Elbow Guide mocks). */
const ARM_TIP = PICKLEBALL ? "A soft core, a lighter paddle and a relaxed grip help most." : niche.id === "tennis" ? "A flexible frame, a bit more weight and soft strings help most." : "A soft core, a lower balance and a lighter racket help most.";
// SkinRecs has no shape question (it showed padel's until 2026-11-21).
// RunningRecs, CameraRecs, SleepRecs and FragranceRecs: none yet (a drop or category answer is guide writing, not made up here).
const SHAPE_FAQ = SKIN || niche.id === "running" || CA || SL || FR || CL ? null : niche.id === "laptop"
  ? { q: "Ultrabook or gaming laptop?", a: "An ultrabook is light, quiet and lasts a work day on battery. A gaming laptop is faster with a stronger graphics chip, but heavier, louder and shorter on battery. Not sure? Ultrabook." }
  : SR
  ? { q: "Direct drive, belt or gear?", a: "Direct drive gives the most detail and the smoothest feel. Belt drive is a solid budget step. Gear driven wheels are fine to start but feel notchy." }
  : niche.id === "audio"
  ? { q: "Open-back or closed-back?", a: "Open-back sounds more spacious and natural, but leaks sound and lets noise in. Closed-back blocks noise and keeps your music private. Not sure? Closed-back." }
  : DG
  ? { q: "Understable or overstable?", a: "Understable turns over and helps a slower arm fly straight and far. Overstable fights the wind and hooks left at the end. Not sure? Stable." }
  : niche.id === "tennis"
  ? { q: "98 or 100 sq in?", a: "A 100 sq in head is more forgiving, with easier depth and spin. A 97 or 98 gives more precision for full, clean swings. Not sure? 100." }
  : PICKLEBALL
  ? { q: "Standard, hybrid or elongated?", a: "Standard is the most forgiving and quickest at the kitchen. Hybrid is the all-rounder. Elongated adds reach and drive power, with a smaller sweet spot." }
  : { q: "Round, teardrop or diamond?", a: "Round is the most forgiving and suits defenders. Teardrop is the all-rounder. Diamond adds smash power but needs better technique." };
export const revalidate = 21600;
/** PickleballRecs lists in words, for the quick look's "Why it's #N …" label (app/thread/list-gist.ts). */
const LIST_FOR: Record<string, string> = { "best-pickleball-paddles": "overall", "best-control-pickleball-paddles": "for control",
  "best-power-pickleball-paddles": "for power", "best-spin-pickleball-paddles": "for spin", "best-pickleball-paddles-for-beginners": "for beginners",
  "best-pickleball-paddles-for-tennis-elbow": "for tennis elbow", "best-elongated-pickleball-paddles": "among elongated paddles",
  "best-hybrid-pickleball-paddles": "among hybrid paddles" };
export async function generateStaticParams() { return (await threadRankings()).map(l => ({ slug: l.slug })); }
type P = { params: Promise<{ slug: string }> };

// The site's own lists keep the live page's metadata (app/rankings/[slug]/page.tsx); a Thread-only list has its own.
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const l = (await threadRankings()).find(x => x.slug === slug);
  if (!l) return { title: "Ranking not found", robots: { index: false } };
  if (l.own && !LT && !GEAR && !RN) return liveMetadata({ params });
  // LaptopRecs (2026-11-24): its lists are ordered by most loved (lib/thread/vote-order.ts), not the live list's order, so the
  // live title's count ("Ranked by 58 Real Owner Reviews") was a different list's. Its own lists keep the live description
  // and canonical, with the title counting the opinions behind the rows the page shows.
  // CoffeeRecs (2026-11-28): the same, its lists are ordered by most loved too.
  // RunningRecs (2026-12-03): the same, most of its lists are ordered by most loved too.
  if ((LT || GEAR || RN) && l.own) {
    const [live, { rows }] = await Promise.all([liveMetadata({ params }), threadRows()]);
    const n = l.ids.reduce((a, id) => { const r = rows.get(id); return a + (r ? r.pos + r.mix + r.neg : 0); }, 0);
    const t = `${l.title}, Ranked by ${n.toLocaleString("en-US")} Real ${W.Person} Opinions`;
    return { ...live, title: { absolute: t }, openGraph: { ...live.openGraph, title: t } };
  }
  const title = `${l.title}, ranked by real ${W.reviews}`;
  const description = l.kids ? `${l.blurb} The top picks by product type, from reviews by people who ${W.played} them.`
    : ratingCategory(l.slug, niche.id) ? `${l.blurb} The top ${l.ids.length}, from reviews by people who ${W.played} them.`
    // The v3 sites have no score (owner 2026-11-22): their lists are ordered by reviews, so the description says that.
    : SKIN ? `${l.blurb} The top ${l.ids.length}, from what ${W.people} with that skin report.`
    : V3 ? `${l.blurb} The top ${l.ids.length}, ordered by ${W.reviews}.`
    : `${l.blurb} The top ${l.ids.length} by ${W.score}, from reviews by people who ${W.played} them.`;
  return { title: { absolute: `${title} | ${niche.site.name}` }, description, alternates: { canonical: l.href }, openGraph: { title, description, url: l.href, type: "website" } };
}

const names = (xs: { name: string }[]) => xs.length > 1 ? `${xs.slice(0, -1).map(x => x.name).join(", ")} and ${xs[xs.length - 1].name}` : xs[0]?.name ?? "";

export default async function ThreadRanking({ params }: P) {
  const { slug } = await params;
  const [lists, { rows, all, ctx }] = await Promise.all([threadRankings(), threadRows()]);
  const l = lists.find(x => x.slug === slug);
  // A list too short to show right now goes to its category page (lib/thread/sites.ts SHORT_LIST_HOME), else a 404.
  if (!l) { const home = SHORT_LIST_HOME[niche.id]?.[slug]; if (home) permanentRedirect(home); notFound(); }
  if (l.kids) return V3 ? <NeedHubV3 l={l} lists={lists}/> : <NeedHub l={l} lists={lists}/>;
  // Every list shows its full top 10 again (owner 2026-12-05: back from 5 to 10, so the level tabs have rows to filter).
  const list = l.ids.map(id => rows.get(id)!).filter(Boolean);
  // Padel category lists (owner 2026-11-21): a curated rating as the big number, the Player score small on each row. Never in
  // the structured data below, which carries no rating at all.
  // PadelRecs (owner 2026-11-21): no rating on its lists any more; the "Most picked for" pill and the opinions carry each row.
  const cat = V3 ? null : ratingCategory(l.slug, niche.id);
  const [boards, rated] = await Promise.all([threadBoards(new Set(l.ids)), cat ? ratingsFor(cat, list.map(r => r.id)) : null]);
  const reviews = list.reduce((s, r) => s + r.n, 0);
  const beginner = list.filter(r => r.levels.includes("beginner")).slice(0, 3), arm = list.filter(r => r.arm).slice(0, 3);
  const faqs = [
    ...(beginner.length ? [{ q: `Which ${ONE} here is best for a beginner?`, a: `${names(beginner)} ${beginner.length > 1 ? "are" : "is"} the ones ${W.people} rate as fine for beginners on this list. Pick your level above to see your match.` }] : []),
    ...(arm.length ? [DG ? { q: "What if I have a slow arm?", a: `Players with slower arms speak best of ${names(arm)}. Lighter, understable discs with a speed of 7 or less help most.` }
      : { q: "What if I have tennis elbow?", a: `Players with sore arms speak best of ${names(arm)}. ${ARM_TIP}` }] : []),
    ...(SHAPE_FAQ ? [SHAPE_FAQ] : []),
    niche.id === "audio" ? { q: "How often does this ranking change?", a: `The counts update as new reviews come in, so ${W.items} can move up or down. A pair joins once it has 10 or more reviews.` }
      : niche.id === "laptop" || GEAR ? { q: "How often does this ranking change?", a: `The counts update as new reviews come in, so ${W.items} can move up or down. A ${W.item} joins once it has 5 or more reviews.` }
      : RN ? { q: "How often does this ranking change?", a: "The lists refresh as new reviews come in, so shoes can move up or down. A shoe joins once enough runners have reviewed it." }
      : V3 && SKIN ? { q: "How often does this ranking change?", a: "The lists refresh as new reviews come in, so products can move up or down. A product joins once enough people have reviewed it." }
      : { q: "How often does this ranking change?", a: `Scores update as new reviews come in, so ${MANY} can move up or down any day. A ${ONE} joins once it has enough reviews to score fairly.` },
  ];
  const more = moreFor(l, lists);
  // SkinRecs: a per-type list sits under its need's hub in the breadcrumbs.
  const hub = lists.find(x => x.kids?.includes(l.slug));
  const nameMap = Object.fromEntries(list.map(r => [r.id, r.name]));
  // SkinRecs: its home's quick match (skin type · goal · sensitive), on the same ranking inputs as the home (app/thread/page.tsx).
  const sk = QM === "skin" && !V3 ? skinOf(ctx) : null;
  const skinRows = sk ? all.filter(r => r.current !== false && r.n > 0) : [];
  const skinWire = sk ? (await import("../../../skin/payload")).wireOf(sk, sk.data.listed.filter(r => skinRows.some(x => x.id === r.id))) : [];
  const side = QM === "engine" ? <SideMatch names={nameMap}/>
    : sk ? <section className="th-card" style={{ padding: "12px 14px" }}><SkinMatchBox title="See how you match" wire={skinWire} names={Object.fromEntries(all.map(r => [r.id, r.name]))}/></section> : null;
  // The live ranking page's structured data, built from what this page shows: its FAQ, the list and the breadcrumbs.
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "FAQPage", mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@type": "ItemList", name: l.title, url: `${base()}${l.href}`, numberOfItems: list.length, itemListOrder: "https://schema.org/ItemListOrderDescending",
      itemListElement: list.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.name, url: `${base()}${r.href}` })) },
    crumbs([{ name: "Rankings", path: "/rankings" }, ...(hub ? [{ name: hub.label, path: hub.href }] : []), { name: l.label, path: l.href }]),
  ] };
  if (v4Site(niche.id)) return <RankingV4 l={l} lists={lists} list={list} faqs={faqs} ld={ld}/>;
  if (V3) return <RankingV5 l={l} lists={lists} list={list} rated={rated} label={cat?.label ?? null} faqs={faqs} ld={ld} picOf={id => rows.get(id)?.pic ?? null}/>;
  return <Shell active="rankings">
    <JsonLd data={ld}/>
    <main className={PADEL ? "th-main th-hp" : "th-main"}>
      <div className="th-col">
        <div className="th-crumbs"><a href={th("/rankings")}>Rankings</a><span>/</span>{hub && <><a href={th(hub.href)}>{hub.label}</a><span>/</span></>}<span>{l.label}</span></div>
        <section className="th-card th-hero">
          <h1 className="th-h1">{l.title}</h1>
          {(cat || !PADEL) && <p className="th-lead">{cat ? ratingHow(niche.site.name, W.people) : `Ranked by ${W.score}, from reviews by people who ${W.played} them. Updates as new reviews come in.`}</p>}
          {PADEL ? <details className="th-rk-dd">
            {/* A plain links menu (no script), so the cached page works as is. */}
            <summary><span className="lbl">Ranking</span>{short(l.label)}<small aria-hidden="true">▼</small></summary>
            <nav className="th-rk-menu" aria-label="Rankings">{lists.map(x => <a key={x.slug} href={th(x.href)} aria-current={x.slug === l.slug ? "page" : undefined}>{short(x.label)}<span aria-hidden="true">{x.slug === l.slug ? "✓" : ""}</span></a>)}</nav>
          </details>
          : <Tabs lists={lists} current={hub?.slug ?? l.slug}/>}
        </section>
        <RankingList rows={list} title={l.label} meta={`${plural(list.length, ONE)} · ${plural(reviews, "review")}`}
          {...(cat && rated ? { ratings: { by: rated, label: cat.label } } : {})}{...(QM !== "engine" ? { match: false } : {})}/>
        {boards.length > 0 && <Boards boards={boards}/>}
        <section className="th-card th-sec"><h2 className="th-h2">{`Questions ${W.people} ask`}</h2><Faq items={faqs}/></section>
        {V7B_DISCUSSION ? <Discussion page={`ranking:${l.slug}`} model={l.label} words={{ sub: `Questions about this list? Ask ${W.people} who've used these ${MANY}.`,
          placeholder: "What do you want to know about this list?" }}/>
          : <Comments page={`ranking:${l.slug}`} prompt="Agree with this list? Join the conversation" nicknames={niche.form.quickVote?.nicknames ?? []}/>}
        {side && <div className="th-narrow" style={{ flexDirection: "column", gap: 12 }}>{side}</div>}
        <NarrowLinks title="More rankings" links={more}/>
      </div>
      <aside className="th-side">
        {side}
        <SideBox title="More rankings"><LinkList links={more}/></SideBox>
      </aside>
    </main>
  </Shell>;
}

/** The ranking pills: the first seven lists; SkinRecs: its four skin needs, then product types. */
function Tabs({ lists, current }: { lists: Awaited<ReturnType<typeof threadRankings>>; current: string }) {
  const tabs = SKIN ? [...lists.filter(x => x.kids), ...lists.filter(x => x.group === "By product type")].slice(0, 7) : lists.slice(0, 7);
  return <nav className="th-rtabs" aria-label="Rankings">{tabs.map(x => <a key={x.slug} href={th(x.href)} aria-current={x.slug === current ? "page" : undefined}>
    {x.label.replace(/^Best (for )?/, "").replace(/^For /, "").replace(/^./, c => c.toUpperCase())}</a>)}</nav>;
}
/** "More rankings": every other list; SkinRecs: the same need's lists, the other needs and the product types (not all 30). */
function moreFor(l: { slug: string; group: string }, lists: Awaited<ReturnType<typeof threadRankings>>) {
  const xs = SKIN ? lists.filter(x => x.group === l.group || x.kids || x.group === "By product type") : lists;
  return xs.filter(x => x.slug !== l.slug).map(x => ({ label: x.label, href: x.href }));
}

/** A SkinRecs skin need's hub (owner 2026-11-21): the old mixed list's address, now its per-type lists as cards. */
async function NeedHub({ l, lists }: { l: Awaited<ReturnType<typeof threadRankings>>[number]; lists: Awaited<ReturnType<typeof threadRankings>> }) {
  const { rows } = await threadRows();
  const kids = l.kids!.flatMap(k => lists.filter(x => x.slug === k));
  const ratings = await hubRatings(kids);
  const need = SKIN_NEEDS.find(n => n.hub === l.slug);
  const more = moreFor(l, lists).filter(x => !kids.some(k => k.href === x.href));
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "ItemList", name: l.title, url: `${base()}${l.href}`, numberOfItems: kids.length,
      itemListElement: kids.map((k, i) => ({ "@type": "ListItem", position: i + 1, name: k.title, url: `${base()}${k.href}` })) },
    crumbs([{ name: "Rankings", path: "/rankings" }, { name: l.label, path: l.href }]),
  ] };
  return <Shell active="rankings">
    <JsonLd data={ld}/>
    <main className="th-main">
      <div className="th-col">
        <div className="th-crumbs"><a href={th("/rankings")}>Rankings</a><span>/</span><span>{l.label}</span></div>
        <section className="th-card th-hero">
          <h1 className="th-h1">{l.title}</h1>
          <p className="th-lead">{`One ranking per product type${need ? ` for ${need.words}` : ""}. Pick one to see its top 10.`}</p>
          <Tabs lists={lists} current={l.slug}/>
        </section>
        <HubCards cards={kids} rows={rows} ratings={ratings} two/>
        <NarrowLinks title="More rankings" links={more}/>
      </div>
      <aside className="th-side">
        <SideBox title="More rankings"><LinkList links={more}/></SideBox>
      </aside>
    </main>
  </Shell>;
}

/** A SkinRecs skin need's hub on the v3 pages: the rankings hub's cards for its per-type lists, under the need's title. */
async function NeedHubV3({ l, lists }: { l: Awaited<ReturnType<typeof threadRankings>>[number]; lists: Awaited<ReturnType<typeof threadRankings>> }) {
  const { rows } = await threadRows();
  const kids = l.kids!.flatMap(k => lists.filter(x => x.slug === k)), need = SKIN_NEEDS.find(n => n.hub === l.slug);
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "ItemList", name: l.title, url: `${base()}${l.href}`, numberOfItems: kids.length,
      itemListElement: kids.map((k, i) => ({ "@type": "ListItem", position: i + 1, name: k.title, url: `${base()}${k.href}` })) },
    crumbs([{ name: "Rankings", path: "/rankings" }, { name: l.label, path: l.href }]),
  ] };
  return <Shell active="rankings">
    <JsonLd data={ld}/>
    <HubV3 title={l.title} lead={`One ranking per product type${need ? ` for ${need.words}` : ""}. Pick one to see its top 10.`} rows={rows} ratings={{}}
      groups={[{ title: l.label, cards: kids }]} crumbs={<div className="th-crumbs"><a href={th("/rankings")}>Rankings</a><span>/</span><span>{l.label}</span></div>}/>
  </Shell>;
}

/** PadelRecs ranking page v5 (owner mock "Rankings Thread v4", 2026-11-21): one grid with the hero, every list as a pill and
 *  the list card on the left; Quick match, About these rankings and More rankings on the right. Then the discussion, today's
 *  questions (kept: the mock has none) and More to explore. No score; the curated rating stays on the category lists. */
type Lists = Awaited<ReturnType<typeof threadRankings>>;
/** "Most picked for control · 26 players": the top "Plays like" option on the racket page ("How does it play?": the review
 *  prefill or the owner's override, plus votes), under the home's Top picks copy rule (5+ backers, 10+ in the group). */
const PLAYS = { control: "control", all_round: "all-round play", power: "power" } as Record<string, string>;
function pickedLine(group: Record<string, number>) {
  const total = Object.values(group).reduce((a, b) => a + b, 0);
  const top = Object.entries(group).filter(([k]) => PLAYS[k]).sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 5 && total >= 10 ? `Most picked for ${PLAYS[top[0]]} · ${plural(top[1], "player", "players")}` : null;
}
async function RankingV5({ l, lists, list, rated, label, faqs, ld, picOf }: { l: Lists[number]; lists: Lists; list: import("../../ui").ThreadRow[];
  rated: Record<string, number> | null; label: string | null; faqs: { q: string; a: string }[]; ld: object; picOf: (id: string) => string | null }) {
  const t = await traitCounts();
  // A list ordered by votes (lib/thread/vote-order.ts) says so in About these rankings, with the answer it counts.
  const vo = listOrder(niche.id, l.slug), votes = vo?.order === "votes" ? vo.word ?? PLAYS[vo.option ?? ""] ?? null : null; const loved = vo?.order === "loved";
  // AudioRecs: each row's quality-first vote pill ("Great noise cancelling · 13 listeners", lib/thread/vote-pill.ts) and its
  // match inputs for the quick match box; padel keeps "Most picked for …".
  const au = AUDIO ? audioOf((await threadRows()).ctx) : null, wire = au ? list.flatMap(r => au.wire.get(r.id) ?? []) : undefined;
  // SkinRecs: its pills, and the skin engine's inputs for this list's rows (its quick match names the best fit, never reorders).
  const sk = SKIN ? skinOf((await threadRows()).ctx) : null, ids = new Set(list.map(r => r.id));
  const skinWire = sk ? (await import("../../../skin/payload")).wireOf(sk, sk.data.listed.filter(r => ids.has(r.id))) : null;
  // PickleballRecs (owner 2026-11-23): each row's tag is this list's own count (lib/thread/vote-order.ts listPill), never another
  // trait's; a list without a rule there keeps the usual quality-first pill.
  const pbPill = (r: import("../../ui").ThreadRow) => { const groups = Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(t, r.id, g.key)]));
    // LaptopRecs: the same list tags ("Loved by 12 owners"); no vote pill words yet, so lists without a rule show none.
    const own = listPill(vo, groups, r.pos, W.people); return own === undefined ? LT || GEAR || RN ? null : votePill(groups, W.people, PICKLEBALL_PILL_WORDS, PICKLEBALL_PILL_LABELS) : own; };
  // PadelRecs (2026-11-24, onto the pickleball template): the same list-matched tags; a list with no rule there keeps padel's
  // "Most picked for …" line.
  const padelPill = (r: import("../../ui").ThreadRow) => { const own = listPill(vo, Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(t, r.id, g.key)])), r.pos, W.people);
    return own === undefined ? pickedLine(traitGroup(t, r.id, "plays_like")) : own; };
  // SkinRecs (2026-11-26, onto the pickleball template): the same list-matched tags; a list with no rule keeps skin's pill.
  const skinPill = (r: import("../../ui").ThreadRow) => { const groups = Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(t, r.id, g.key)]));
    const own = listPill(vo, groups, r.pos, W.people); return own === undefined ? votePill(groups, W.people, SKIN_PILL_WORDS, SKIN_PILL_LABELS) : own; };
  const rows: V5Row[] = list.map((r, i) => ({ id: r.id, rank: i + 1, name: r.name, href: r.href, pic: r.pic, shape: oneShape(r.shape) ? r.shape![0].toUpperCase() + r.shape!.slice(1) : null,
    line: r.line, pos: r.pos, mix: r.mix, neg: r.neg, rating: rated?.[r.id] != null ? (rated[r.id] / 10).toFixed(1) : null,
    picked: au ? votePill(Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(t, r.id, g.key)])), W.people, AUDIO_PILL_LABELS, AUDIO_PILL_LABELS)
      : PICKLEBALL || LT || GEAR || RN ? pbPill(r)
      : SR ? votePill(Object.fromEntries(traitGroupsForType(niche.id, r.shape, r.id).map(g => [g.key, traitGroup(t, r.id, g.key)])), W.people, SIMRACING_PILL_WORDS, SIMRACING_PILL_LABELS)
      : DG ? votePill(Object.fromEntries(TRAIT_GROUPS.map(g => [g.key, traitGroup(t, r.id, g.key)])), W.people, DISCGOLF_PILL_LABELS, DISCGOLF_PILL_LABELS)
      : SKIN ? skinPill(r)
      : niche.id === "padel" ? padelPill(r) : pickedLine(traitGroup(t, r.id, "plays_like")), arm: !!r.arm, experts: expertLine(niche.id, r.slug), ...(au && r.audio?.kind ? { shape: r.audio.kind } : {}) }));
  // Each row's See reviews and price links, as the creators home rows (owner 2026-11-27, app/thread/row-links.ts): read once
  // with the page, so the quick match never fetches per row. Not in the JSON-LD.
  const links = ROW_LINKS.has(niche.id) ? await rowLinks(list, { amazonFallback: true }) : undefined;
  // PickleballRecs (owner OK 2026-11-29): each row's +/− gist, from data the site already has (app/thread/list-gist.ts).
  const ctx0 = PICKLEBALL ? (await threadRows()).ctx : null;
  const gists = PICKLEBALL ? await listGists(niche.id, l.slug, list, ctx0?.data.external ?? []) : undefined;
  const listFor = gists ? LIST_FOR[l.slug] : undefined;
  const opinions: [string, string] = [W.opinions.replace(/s$/, ""), W.opinions];
  const said = rows.reduce((a, r) => a + r.pos + r.mix + r.neg, 0);
  // SkinRecs has ~30 lists: its pills and More rankings are the skin needs, this list's need and the product types (moreFor).
  const others = SKIN ? moreFor(l, lists).flatMap(m => lists.filter(x => x.href === m.href)) : lists.filter(x => x.slug !== l.slug);
  const pillLists = SKIN ? [l, ...others].filter(x => x.group === l.group || x.kids || x.group === "By product type")
    .sort((a, b) => lists.indexOf(a) - lists.indexOf(b)) : lists;
  // The mock's picture strip: real photos, the list's own top rackets for a ranking and this list's for the guides.
  const pics = (ids: string[], n: number) => ids.map(picOf).filter((x): x is string => !!x).slice(0, n);
  const mine = rows.map(r => r.id);
  // RunningRecs has no guide page yet (lib/thread/look.ts guidesOn), so its cards are all rankings.
  const explore = [...(RN || KB || MN || CA || SL || FR || CL ? [] : [CF ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Boilers, burrs, brewers and scales, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : SKIN ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Skin type, texture and what to look for, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : AUDIO ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Where you listen, fit and sound, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : LT ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Chip, screen, battery and weight, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : PICKLEBALL ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Shape, weight, core and face, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : DG ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Disc type, flight numbers and stability, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : SR ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Base, wheel, pedals and rig, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : niche.id === "tennis" ? { tag: "Guide", title: GUIDE_LINK_LABELS.racket, desc: "Head size, weight, pattern and stiffness, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }
      : { tag: "Guide", title: "How to choose a padel racket", desc: "Shape, weight, balance and feel, in plain words.", cta: "Read guide", href: GUIDE_PATHS.racket, imgs: pics(mine, 1), tone: "dark" }]),
    // CoffeeRecs has one guide page for now (lib/thread/copy-coffee.ts), so a ranking takes the second card.
    ...(GEAR || RN ? [] : [SKIN ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "Which texture suits which skin, and when.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : AUDIO ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "Open or closed, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : LT ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "Ultrabook, gaming, business or 2-in-1, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : PICKLEBALL ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "Standard, hybrid or elongated, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : DG ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "Putter, midrange or driver, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : SR ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "What each drive feels like, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : niche.id === "tennis" ? { tag: "Guide", title: GUIDE_LINK_LABELS.shape, desc: "97, 100 or oversize, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }
      : { tag: "Guide", title: "Padel racket shapes explained", desc: "Round, teardrop or diamond, and who each suits.", cta: "Read guide", href: GUIDE_PATHS.shape, imgs: pics(mine.slice(1), 3), tone: "sand" }]),
    ...others.filter(x => x.slug !== (SR ? "best-sim-racing-gear" : niche.id === "tennis" ? "best-tennis-rackets" : PICKLEBALL ? "best-pickleball-paddles" : LT ? "best-laptops" : KB ? "best-keyboards" : MN ? "best-monitors" : CA ? "best-cameras" : SL ? "best-sleep-gear" : FR ? "best-fragrances" : CL ? "best-climbing-gear" : CF ? "best-coffee-gear" : RN ? "best-running-shoes" : DG ? "best-disc-golf-discs" : "best-padel-rackets")).slice(0, RN || KB || MN || CA || SL || FR || CL ? 4 : CF ? 3 : 2).map((x, i) => ({ tag: "Ranking", title: x.label, desc: x.blurb, cta: "View ranking", href: x.href,
      imgs: pics(x.ids, 2), tone: i ? "lime" : "sand" }))];
  return <Shell active="rankings">
    <JsonLd data={ld}/>
    <main className="th-main rk5">
      <div className="th-crumbs"><a href={th("/rankings")}>Rankings</a><span>/</span><span>{l.label}</span></div>
      <div className="rk5-grid">
        <div className="rk5-main">
          <section className="th-card rk5-hero">
            <h1 className="th-h1">{l.title}</h1>
            {l.blurb && <p>{l.blurb}</p>}
            <nav className="rk5-pills" aria-label="Rankings">{pillLists.map(x =>
              <a key={x.slug} href={th(x.href)} aria-current={x.slug === l.slug ? "page" : undefined}>{x.label}</a>)}</nav>
          </section>
          <section className="th-card rk5-list">
            <div className="rk5-list-head"><h2 className="th-h2">{l.label}</h2>
              <span>{`${AUDIO || SR || PICKLEBALL || DG || SKIN || LT || GEAR || RN ? plural(rows.length, W.item, W.items) : plural(rows.length, ONE, MANY)}  ·  ${plural(said, opinions[0], opinions[1])}`}</span></div>
            {skinWire ? <SkinRankRows rows={rows} ratingLabel={label} opinions={opinions} markLoved={loved} wire={skinWire} {...(links ? { links } : {})}/>
              : <RankRows rows={rows} ratingLabel={label} opinions={opinions} markLoved={loved} {...(wire ? { wire } : {})} {...(links ? { links } : {})} {...(gists ? { gists } : {})} {...(listFor ? { listFor } : {})}/>}
          </section>
          {/* PickleballRecs (owner 2026-12-03): the paddle page's comment section, in the list's column (as wide as the list). */}
          {TALK && <div className="rk5-talk"><Comments page={`ranking:${l.slug}`} title="Community discussion" avatars nicknames={niche.form.quickVote?.nicknames ?? []}
        prompt="Ask a question or share a thought about this ranking…" placeholder="What do you want to know about this list?"/></div>}
        </div>
        <aside className="rk5-side">
          {/* LaptopRecs: no side quick match yet (its match lives on the home, catalogue and product pages). */}
          {skinWire ? <SkinRankMatch rows={rows} wire={skinWire}/> : LT || GEAR || RN ? null : <QuickMatch rows={rows} {...(wire ? { wire } : {})}/>}
          <section className="th-card rk5-box"><h3>About these rankings</h3>
            <div className="about">
              <span className="item"><svg className="ic" width="30" height="28" viewBox="0 0 30 28" aria-hidden="true" fill="currentColor"><circle cx="15" cy="9" r="4.5"/><circle cx="6" cy="11" r="3.5"/><circle cx="24" cy="11" r="3.5"/><path d="M7 24c0-4.5 3.6-8 8-8s8 3.5 8 8zM0 23c0-3.3 2.4-6 5.5-6 1.2 0 2.2.3 3 .9C7 19.4 6 21.3 6 23.5zM30 23c0-3.3-2.4-6-5.5-6-1.2 0-2.2.3-3 .9 1.5 1.5 2.5 3.4 2.5 5.6z"/></svg><span><strong>{`Based on ${W.person} feedback`}</strong><span>Reviews and votes on {niche.site.name}, plus summaries of Reddit threads, YouTube reviews and blogs.</span></span></span>
              <span className="item"><svg className="ic" width="30" height="28" viewBox="0 0 30 28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M15 3L26 9 15 15 4 9z"/><path d="M4 14l11 6 11-6M4 19l11 6 11-6"/></svg><span>{SKIN ? <><strong>{loved ? "Ordered by most loved" : l.own ? "Ordered by reviews" : "Ordered by the skin match"}</strong><span>{loved
                  ? `Products go by how many ${W.people} loved them, the count on each row, from products with enough reviews.` : l.own
                  ? `Products go by how consistently ${W.people} are happy with them, from products with enough reviews.`
                  : `The ${niche.site.name} match for this skin need, from what ${W.people} with that skin report. Products with a match only.`}</span></>
                : loved ? <><strong>Ordered by most loved</strong><span>{AUDIO || DG ? `${cap(W.items)} go by how many ${W.people} loved them, the count on each row. Current models with 10+ reviews.` : SR ? `${cap(W.items)} go by how many ${W.people} loved them, the count on each row. ${new Date().getUTCFullYear()} models with 10+ reviews.` : PICKLEBALL ? `${cap(W.items)} go by how many ${W.people} loved them, the count on each row. Current models with 10+ reviews.` : LT ? `${cap(W.items)} go by how many ${W.people} loved them, the count on each row. Current generations with 5+ reviews.` : GEAR ? `Products go by how many ${W.people} loved them, the count on each row. Current models with 5+ reviews.` : RN ? `Shoes go by how many ${W.people} loved them, the count on each row. Current shoes with enough reviews, older versions left out.` : `Rackets go by how many players loved them, the count on each row. ${new Date().getUTCFullYear()} models with 10+ reviews.`}</span></>
                : votes ? <><strong>Ordered by player votes</strong><span>{`${PICKLEBALL ? cap(W.items) : "Rackets"} go by how many ${W.people} pick them for ${votes}, the number on each row. Needs ${PICKLEBALL ? 10 : 12}+ reviews and 10+ ${W.people}.${label ? ` The number on each pick is a ${niche.site.name} rating from 0 to 10.` : ""}`}</span></> : <><strong>Picked, then checked</strong><span>{label ? `${niche.site.name} sets the order and checks it against what ${W.people} report. The number on each pick is a ${niche.site.name} rating from 0 to 10.`
                : `${niche.site.name} sets the order and checks it against what ${W.people} report, not brand claims.`}</span></>}</span></span>
              <span className="item"><svg className="ic" width="30" height="28" viewBox="0 0 30 28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="15" cy="14" r="11"/><path d="M15 8v6l4 3"/></svg><span><strong>Updated as new feedback arrives</strong><span>The counts change as new reviews come in.</span></span></span>
              <a className="more" href={th("/how-rankings-work")}>How rankings work →</a>
            </div></section>
          {others.length > 0 && <section className="th-card rk5-box"><h3>More rankings</h3>
            <div>{others.map(x => <a key={x.slug} className="arrow" href={th(x.href)}><span>{x.label}</span><span aria-hidden="true">→</span></a>)}</div></section>}
        </aside>
      </div>
      {/* Other sites keep the v7b discussion under the grid (PickleballRecs has its comment section in the list's column above). */}
      {!TALK && <Discussion page={`ranking:${l.slug}`} model={l.label} words={{ heading: "Community discussion", sub: "General discussions, comparisons and picks for this ranking.",
        askIcon: "?", ask: "Ask a question or share a thought about this ranking…", placeholder: "What do you want to know about this list?" }}/>}
      <section className="rk5-explore"><h2 className="th-h2">More to explore</h2>
        <div>{explore.map(e => <a key={e.href} className="th-card" href={th(e.href)}><span className={`strip ${e.tone}`}>{e.imgs.map(src => <img key={src} src={src} alt="" loading="lazy"/>)}<span className="tag">{e.tag}</span></span><strong>{e.title}</strong><span className="desc">{e.desc}</span><span className="cta">{`${e.cta} →`}</span></a>)}</div>
      </section>
      <section className="th-card th-sec rk5-faq"><h2 className="th-h2">{`Questions ${W.people} ask`}</h2><Faq items={faqs}/></section>
    </main>
  </Shell>;
}

/** The words a v4 list highlights in its title (the mock's yellow marker). */
const MARK = /\b(spin|power|control|tennis elbow|beginners|hybrid|elongated)\b/i;
/** The v4 ranking page (owner handoff "pickleballrecs-handoff 2", design 04, 2026-12-05), PickleballRecs only: the title with
 *  three stat boxes, the list (live/ranking-v4.tsx) with each row's own count for this list, the player discussion and the
 *  questions; How this list works and Other rankings on the side. The order is the list's own (rankings-data.ts). */
async function RankingV4({ l, lists, list, faqs, ld }: { l: Lists[number]; lists: Lists; list: import("../../ui").ThreadRow[]; faqs: { q: string; a: string }[]; ld: object }) {
  const [t, shops] = await Promise.all([traitCounts(), v4Shops(list, { amazonOnly: true })]);
  const vo = listOrder(niche.id, l.slug), byVotes = !!vo?.option && vo.order !== "loved", word = vo?.word ?? PLAYS[vo?.option ?? ""] ?? null;
  const rows: V4RankRow[] = list.map(r => { const o = r.pos + r.mix + r.neg;
    const g = byVotes ? traitGroup(t, r.id, vo!.trait ?? "plays_like") : null, n = g ? g[vo!.option!] ?? 0 : r.pos, voters = g ? Object.values(g).reduce((a, b) => a + b, 0) : o;
    const share = !voters ? null : g ? `${Math.round((100 * n) / voters)}% of voters picked ${word}` : `${Math.round((100 * n) / voters)}% of ${plural(o, "opinion", "opinions")}`;
    return { id: r.id, name: r.name, href: r.href, pic: r.pic, shape: oneShape(r.shape) ? cap(oneShape(r.shape)!) : null, line: r.line ?? (r.best ? `Best for ${r.best}.` : null),
      pos: r.pos, mix: r.mix, neg: r.neg, levels: r.levels, count: n, share, shop: shops[r.id] ?? null,
      // The trait pill only on the most-loved list; a category list's own count already says it (owner 2026-12-05).
      pill: byVotes ? null : votePill(Object.fromEntries(TRAIT_GROUPS.map(x => [x.key, traitGroup(t, r.id, x.key)])), "votes", PICKLEBALL_PILL_WORDS, PICKLEBALL_PILL_LABELS) }; });
  const unit = byVotes ? `${vo!.trait === "level" ? "beginner" : word} votes` : "loved it";
  const total = rows.reduce((a, r) => a + r.count, 0), said = rows.reduce((a, r) => a + r.pos + r.mix + r.neg, 0);
  const sorted = vo?.order === "votes" ? `Sorted by ${unit}` : vo?.order === "loved" ? "Sorted by most loved" : `${niche.site.name} picks, checked by votes`;
  const blurb = vo?.order === "votes" ? `Ranked by ${W.person} votes. Every ${W.person} who reviews a ${W.item} can tag what it does best. These ${rows.length} got the most ${word} votes.`
    : vo?.order === "loved" ? `Ranked by how many ${W.people} loved them, not by who pays. Pick your level to see what ${W.people} like you chose.` : `${l.blurb} Each row shows how many ${W.people} called it good for ${word ?? "this"}.`;
  const steps = vo?.order === "votes" ? [`${W.People} review a ${W.item} and tag what it does best: spin, power, control and more.`,
    `${cap(W.items)} are ordered by how many ${unit} they got. Each needs 10+ reviews and 10+ ${W.people}.`, `The % shows how many of its voters picked ${word}, so smaller ${W.items} get a fair read.`]
    : vo?.order === "loved" ? [`${W.People} review a ${W.item} and say if they loved it, felt mixed or it wasn't for them.`, `${cap(W.items)} are ordered by how many ${W.people} loved them.`,
      `Current models with 10+ reviews. The % shows the share of opinions that loved it.`]
    : [`${niche.site.name} picks the ${W.items} ${W.people} call easiest to learn with.`, `Each row shows how many ${W.people} voted it good for ${word ?? "this"}.`, `The order is checked against what ${W.people} report, not brand claims.`];
  // The main most-loved list (no list word to mark) reads as the owner mock (2026-12-05): "The paddles players love most in 2026".
  const m = l.title.match(MARK), title = !m && vo?.order === "loved" ? <>{`The ${CL ? l.title.replace(/^Best /, "").replace(/\s*\d{4}$/, "").toLowerCase() : W.items} ${W.people} `}<span className="mk">love most</span>{` in ${new Date().getUTCFullYear()}`}</>
    : m && m.index != null ? <>{l.title.slice(0, m.index)}<span className="mk">{m[0]}</span>{l.title.slice(m.index + m[0].length)}</> : l.title;
  const others = lists.filter(x => x.slug !== l.slug && !x.kids);
  return <Shell active="rankings">
    <JsonLd data={ld}/>
    <main className="th-main v4r">
      <section className="v4r-top">
        <div className="v4r-hd"><span className="v4r-crumbs"><a href={th("/rankings")}>Rankings</a>{" / "}{l.label}</span>
          <h1>{title}</h1><p>{blurb}</p>
          <div className="v4r-stats">
            <span><strong>{said.toLocaleString("en-US")}</strong>{` ${W.person} opinions`}</span>
            <span><strong className="g">{total.toLocaleString("en-US")}</strong>{` ${unit}`}</span>
            <span><strong>{rows.length}</strong>{` ${W.items} ranked`}</span>
          </div></div>
      </section>
      <div className="v4r-cols">
        <div className="v4r-main">
          <V4RankList rows={rows} unit={unit} sorted={sorted} people={W.people} item={W.item} split/>
          <div className="v4p-card v4p-talk v4r-talk"><section className="thc-sec2 thc-comments thc-cm2"><Comments page={`ranking:${l.slug}`} title={`${W.Person} discussion`} avatars nicknames={niche.form.quickVote?.nicknames ?? []}
            prompt={`Agree with the order? Tell other ${W.people} what works for you`} placeholder="What do you think of this list?"/></section></div>
          <section className="v4r-card v4r-faq"><h2>{`Questions ${W.people} ask`}</h2><Faq items={faqs}/></section>
        </div>
        <aside className="v4r-side">
          <section className="v4r-card v4r-box"><h3>How this list works</h3>
            {steps.map((x, i) => <div key={i} className="v4r-step"><span className="n">{i + 1}</span><span>{x}</span></div>)}
            <span className="v4r-note">{`No brand pays for a spot. Shop links may earn ${niche.site.name} a commission and never change the order.`} <a href={th("/how-rankings-work")}>How rankings work</a></span></section>
          {others.length > 0 && <section className="v4r-card v4r-box v4r-other"><h3>More rankings</h3>
            <div className="v4r-chips">{others.map(x => <a key={x.slug} href={th(x.href)}>{x.label}</a>)}</div></section>}
        </aside>
      </div>
    </main>
  </Shell>;
}
