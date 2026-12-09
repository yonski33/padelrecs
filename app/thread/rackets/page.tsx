// Thread catalogue (Rackets Thread). proxy.ts serves it for /rackets; search, filters and sort stay in the browser.
// PadelRecs (owner mock 2026-11-21, "i think it works now"): its own catalogue (app/thread/live/catalog-padel.tsx) with a
// full-width top card, the match bar, a fine-tune panel, the list and a community sidebar. Other sites keep Catalog.
import { Shell } from "../shell";
import { threadRows } from "../data";
import { padelListData } from "../padel-list-data";
import { Catalog } from "../live/catalog";
import { PadelCatalog, type SideReview } from "../live/catalog-padel";
import { listJsonLd, catalogCrumb } from "../../../lib/catalogue-seo";
import { niche } from "../../../lib/niche";
import { threadRankings } from "../rankings-data";
import { typedName } from "../../../lib/thread/display-name";
import { v3Site, v4Site } from "../../../lib/thread/sites";
import { V4Catalog } from "../live/catalog-v4";
import { v4Shops } from "../row-links";

export const revalidate = 21600;
import type { Metadata } from "next";
import { generateMetadata as liveMetadata } from "../../rackets/page";
import { liveOr } from "../seo";
/** PadelRecs (owner 2026-11-21): no "Ranked by Player Score" in the title; the rest of the live metadata stays. */
const PADEL_TITLE = () => `All padel rackets ${new Date().getUTCFullYear()}: player opinions and quick match`;
/** SimRacingRecs (v3 rollout 2026-11-21): the same, in its words. */
const SR_TITLE = () => `All sim racing gear ${new Date().getUTCFullYear()}: racer opinions and quick match`;
const PB_TITLE = () => `All pickleball paddles ${new Date().getUTCFullYear()}: player opinions and quick match`;
/** SkinRecs (v3 rollout): no score in the title either; no model years on skin. */
const SKIN_TITLE = () => "All skincare products: what people say, and a quick match for your skin";
export const generateMetadata = async (): Promise<Metadata> => { const m = await liveOr(liveMetadata);
  const t = niche.id === "simracing" ? SR_TITLE() : niche.id === "pickleball" ? PB_TITLE() : niche.id === "skin" ? SKIN_TITLE() : PADEL_TITLE();
  return niche.id !== "padel" && niche.id !== "simracing" && niche.id !== "pickleball" && niche.id !== "skin" ? m : { ...m, title: { absolute: `${t} | ${niche.site.name}` }, openGraph: { ...m.openGraph, title: t }, twitter: { ...m.twitter, title: t } }; };

/** The sidebar's ranking links, in the mock's order, where the list exists. */
/** SimRacingRecs' sidebar links: overall, the gear types, beginners. */
const DG_RANK_LINKS = ["best-disc-golf-discs", "best-disc-golf-discs-for-beginners", "best-disc-golf-discs-for-slow-arms", "best-disc-golf-putters", "best-disc-golf-midrange-discs", "best-disc-golf-fairway-drivers"];
const SR_RANK_LINKS = ["best-sim-racing-gear", "best-sim-racing-wheelbases", "best-sim-racing-pedals", "best-sim-racing-wheels", "best-sim-racing-gear-for-beginners", "best-sim-racing-cockpits"];
const TN_RANK_LINKS = ["best-tennis-rackets", "best-power-tennis-rackets", "best-control-tennis-rackets", "best-spin-tennis-rackets", "best-arm-friendly-tennis-rackets", "best-tennis-rackets-for-beginners"];
/** PickleballRecs' sidebar links: overall, power, control, spin, beginners, tennis elbow. */
const PB_RANK_LINKS = ["best-pickleball-paddles", "best-power-pickleball-paddles", "best-control-pickleball-paddles", "best-spin-pickleball-paddles", "best-pickleball-paddles-for-beginners", "best-pickleball-paddles-for-tennis-elbow"];
/** SkinRecs' sidebar links: the skin needs, then the product types. */
const skinRankLinks = (lists: { slug: string; group: string; kids?: string[] }[]) =>
  [...lists.filter(l => l.kids), ...lists.filter(l => l.group === "By product type")].slice(0, 6).map(l => l.slug);
/** CoffeeRecs: overall, then one list per category. */
const CF_RANK_LINKS = ["best-coffee-gear", "best-espresso-machines", "best-coffee-grinders", "best-pour-over-coffee-makers", "best-coffee-kettles", "best-coffee-scales"];
/** MonitorRecs: overall, then one list per category and OLED. */
const MN_RANK_LINKS = ["best-monitors", "best-gaming-monitors", "best-oled-monitors", "best-ultrawide-monitors", "best-productivity-monitors", "best-monitors-for-mac"];
/** CameraRecs: overall, then one list per category and full-frame. */
/** ClimbingRecs: overall, then one list per main category and comfortable shoes. */
const CL_RANK_LINKS = ["best-climbing-gear", "best-climbing-shoes", "best-comfortable-climbing-shoes", "best-climbing-harnesses", "best-belay-devices", "best-crash-pads"];
const CA_RANK_LINKS = ["best-cameras", "best-mirrorless-cameras", "best-full-frame-cameras", "best-compact-cameras", "best-vlogging-cameras", "best-action-cameras"];
/** SleepRecs: overall, then one list per main category. */
/** FragranceRecs: overall, then one list per For group, then longevity and compliments. */
const FR_RANK_LINKS = ["best-fragrances", "best-mens-fragrances", "best-womens-fragrances", "best-unisex-fragrances", "longest-lasting-fragrances", "best-compliment-getter-fragrances"];
const SL_RANK_LINKS = ["best-sleep-gear", "best-mattresses", "best-pillows", "best-mattress-toppers", "best-sheets-and-bedding", "best-bed-cooling-systems"];
/** KeyboardRecs: one list per keyboard category, then switches. */
const KB_RANK_LINKS = ["best-keyboards", "best-rapid-trigger-keyboards", "best-mechanical-keyboards", "best-low-profile-keyboards", "best-keyboard-kits", "best-keyboard-switches"];
/** RunningRecs: overall, then one list per category, then long runs. */
const RN_RANK_LINKS = ["best-running-shoes", "best-daily-trainers", "best-max-cushion-running-shoes", "best-tempo-running-shoes", "best-running-racing-shoes", "best-trail-running-shoes"];
const LT_RANK_LINKS = ["best-laptops", "best-ultrabooks", "best-gaming-laptops", "best-business-laptops", "best-macbooks", "best-battery-life-laptops"];
const RANK_LINKS = ["best-padel-rackets", "best-power-padel-rackets", "best-control-padel-rackets", "best-padel-rackets-for-beginners", "best-teardrop-padel-rackets", "best-diamond-padel-rackets"];
export default async function ThreadCatalog() {
  const { all, ctx } = await threadRows();
  const rows = all.filter(r => r.n > 0);
  const count = new Map<string, number>();
  for (const r of rows) count.set(r.brand, (count.get(r.brand) ?? 0) + 1);
  const top = [...rows].sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.n - a.n);
  const ld = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: listJsonLd([catalogCrumb], top.map(r => ({ name: r.name, href: r.href }))) }}/>;
  if (!v3Site(niche.id)) {
    const brands = [...count].filter(([b, n]) => b && n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([b]) => b);
    return <Shell active="rackets">{ld}<Catalog rows={rows} brands={brands}/></Shell>;
  }
  if (v4Site(niche.id)) {
    // The v4 catalogue (design 02): each card's price and shop, Amazon first (the home list's links, app/thread/row-links.ts).
    const d = await padelListData(), shops = await v4Shops(d.rows);
    return <Shell active="rackets" search={false}>{ld}<V4Catalog rows={d.rows} pills={d.pills} added={d.added} curated={d.curated} shops={shops}/></Shell>;
  }
  const { brands, pills, added, curated, wire, skin, laptop, coffee, running, keyboard, monitor, camera, sleep, fragrance, climbing, rows: listRows } = await padelListData();
  const lists = await threadRankings(), rankings = (niche.id === "audio" ? lists.map(l => l.slug).slice(0, 6) : niche.id === "simracing" ? SR_RANK_LINKS : niche.id === "tennis" ? TN_RANK_LINKS : niche.id === "pickleball" ? PB_RANK_LINKS : niche.id === "discgolf" ? DG_RANK_LINKS : niche.id === "skin" ? skinRankLinks(lists) : niche.id === "laptop" ? LT_RANK_LINKS : niche.id === "running" ? RN_RANK_LINKS : niche.id === "monitor" ? MN_RANK_LINKS : niche.id === "camera" ? CA_RANK_LINKS : niche.id === "sleep" ? SL_RANK_LINKS : niche.id === "fragrance" ? FR_RANK_LINKS : niche.id === "climbing" ? CL_RANK_LINKS : RANK_LINKS).flatMap(s => { const l = lists.find(x => x.slug === s); return l ? [{ label: l.label, href: l.href }] : []; });
  // Latest reviews: the 3 newest approved player reviews with a typed name and a line to show.
  const byId = new Map(rows.map(r => [r.id, r]));
  const latest: SideReview[] = (ctx?.data.reviews ?? []).filter(x => typedName(x.alias) && x.reviewText?.trim().length >= 30 && byId.has(x.racketId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
    .map(x => ({ id: x.id, who: typedName(x.alias)!, at: x.createdAt, racket: byId.get(x.racketId)!.name, href: `${byId.get(x.racketId)!.href}#reviews`, text: x.reviewText.trim() }));
  // AudioRecs: its list rows (kind and tuning as the filters), its match inputs and its own words.
  const audio = niche.id === "audio" ? { rows: listRows, ...(wire ? { wire } : {}), title: "All headphones", crumb: "Headphones" }
    : niche.id === "simracing" ? { rows: listRows, title: "All sim racing gear", crumb: "Products" }
    // TennisRecs: its list rows carry head size bands and stiffness as the filters (app/thread/padel-list-data.ts).
    : niche.id === "tennis" ? { rows: listRows, title: "All tennis rackets", crumb: "Rackets" }
    : niche.id === "pickleball" ? { rows: listRows, title: "All pickleball paddles", crumb: "Paddles" }
    : niche.id === "discgolf" ? { rows: listRows, title: "All disc golf discs", crumb: "Discs" }
    : niche.id === "skin" ? { rows: listRows, ...(skin ? { skin } : {}), title: "All skincare products", crumb: "Products" }
    // LaptopRecs: its category as the Category filter and its own quick match (live/laptop-match.tsx).
    : niche.id === "laptop" ? { rows: listRows, ...(laptop ? { laptop } : {}), title: "All laptops", crumb: "Laptops" }
    // CoffeeRecs: its category as the Category filter and its own quick match (live/coffee-match.tsx).
    : niche.id === "coffee" ? { rows: listRows, ...(coffee ? { coffee } : {}), title: "All coffee gear", crumb: "Gear" }
    // RunningRecs: Category and Drop as the filters and its own quick match (live/running-match.tsx).
    : niche.id === "running" ? { rows: listRows, ...(running ? { running } : {}), title: "All running shoes", crumb: "Shoes" }
    // KeyboardRecs: Category and Layout filters and its own quick match (live/keyboard-match.tsx).
    : niche.id === "keyboard" ? { rows: listRows, ...(keyboard ? { keyboard } : {}), title: "All keyboards, switches and keycaps", crumb: "Keyboards" }
    // MonitorRecs: Category and Resolution filters and its own quick match (live/monitor-match.tsx).
    : niche.id === "monitor" ? { rows: listRows, ...(monitor ? { monitor } : {}), title: "All monitors", crumb: "Monitors" }
    // CameraRecs: Category and Sensor filters and its own quick match (live/camera-match.tsx).
    : niche.id === "camera" ? { rows: listRows, ...(camera ? { camera } : {}), title: "All cameras", crumb: "Cameras" }
    // SleepRecs: the Category filter and its own quick match (live/sleep-match.tsx).
    : niche.id === "sleep" ? { rows: listRows, ...(sleep ? { sleep } : {}), title: "All sleep products", crumb: "Products" }
    // FragranceRecs: the For filter and its own quick match (live/fragrance-match.tsx).
    : niche.id === "fragrance" ? { rows: listRows, ...(fragrance ? { fragrance } : {}), title: "All fragrances", crumb: "Fragrances" }
    // ClimbingRecs: Category and Type filters and its own quick match (live/climbing-match.tsx).
    : niche.id === "climbing" ? { rows: listRows, ...(climbing ? { climbing } : {}), title: "All climbing gear", crumb: "Gear" } : { rows };
  return <Shell active="rackets">{ld}<PadelCatalog brands={brands} pills={pills} added={added} curated={curated} rankings={rankings} latest={latest} {...audio}/></Shell>;
}
