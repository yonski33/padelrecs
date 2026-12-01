// PickleballRecs "pop" home at its preview address (proxy.ts: "/?view=pop", owner handoff 2026-11-30). Pickleball only; the
// live home is unchanged until the owner switches it on. Owner 2026-12-02: the original home prototype (01-home) for now; the
// calm home (CalmHome in pop-home.tsx, with its community section) stays in the code for later.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { homeMetadata } from "../../home-metadata";
import { liveOr } from "../seo";
import { DEFAULT_CHOICE } from "../../../lib/quick-match";
import { niche } from "../../../lib/niche";
import { Shell } from "../shell";
import { threadRows } from "../data";
import { padelListData } from "../padel-list-data";
import { threadRankings } from "../rankings-data";
import { rowLinks } from "../row-links";
import { creatorHome } from "../../../lib/thread/creator-data";
import { popCards, type PopTab } from "../pop-data";
import { PopHome } from "../live/pop-home";
import "../pop.css";

export const revalidate = 21600;
// The live home's title, description and canonical ("/"): the preview never competes with it.
export const generateMetadata = (): Promise<Metadata> => liveOr(() => homeMetadata(DEFAULT_CHOICE, false));

export default async function PopHomePage() {
  if (niche.id !== "pickleball") notFound();
  const [{ ctx }, d, lists, home] = await Promise.all([threadRows(), padelListData(), threadRankings(), creatorHome(niche.id)]);
  const rows = d.rows.filter(r => r.current !== false);
  const prices = await rowLinks(rows, { amazonFallback: true });
  const cards = await popCards(rows, { prices, external: ctx.data.external });
  const byId = new Map(rows.map(r => [r.id, r]));
  const tabs: PopTab[] = lists.filter(x => !x.kids && x.ids.length >= 3).slice(0, 8).map(x => ({ slug: x.slug, href: x.href, label: x.label, ids: x.ids.slice(0, 5),
    n: x.ids.length, votes: x.ids.reduce((s, id) => { const r = byId.get(id); return s + (r ? r.pos + r.mix + r.neg : 0); }, 0) }));
  const votes = rows.reduce((s, r) => s + r.pos + r.mix + r.neg, 0);
  const counts = [home ? `${home.total.toLocaleString("en-US")} reviews summed up` : null, `${votes.toLocaleString("en-US")} player votes`].filter((x): x is string => !!x);
  return <Shell>
    <PopHome rows={rows} cards={cards} tabs={tabs} curated={d.curated} added={d.added} counts={counts}/>
  </Shell>;
}
