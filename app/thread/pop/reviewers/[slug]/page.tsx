// PickleballRecs "pop" creator page at its preview address (proxy.ts: "/creators/<slug>?view=pop", owner handoff 2026-11-30,
// prototypes/06-creators.html). Pickleball only; the live creator pages are unchanged. "Paddles they loved" uses the home
// wall's cards (pop.css), as Keep exploring does on the ranking and paddle pages.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { threadRows } from "../../../data";
import { rowLinks } from "../../../row-links";
import { popCards } from "../../../pop-data";
import { popCreator } from "../../../pop-creators-data";
import { PopCreator } from "../../../live/pop-creators";
import { generateMetadata as liveMeta } from "../../../reviewers/[slug]/page";
import "../../../pop.css";
import "../../../pop-cr.css";
import "../../../pop-cr-fix.css";

export const revalidate = 21600;
type P = { params: Promise<{ slug: string }> };
// The live creator page's title, description and canonical: the preview never competes with it.
export const generateMetadata = (p: P): Promise<Metadata> => liveMeta(p);

export default async function PopCreatorPage({ params }: P) {
  if (niche.id !== "pickleball") notFound();
  const { slug } = await params, d = await popCreator(slug);
  if (!d) notFound();
  const [{ bySlug, ctx }] = await Promise.all([threadRows()]);
  const rows = d.loved.slice(0, 10).flatMap(s => { const r = bySlug.get(s); return r ? [r] : []; });
  const prices = await rowLinks(rows, { amazonFallback: true });
  const loved = await popCards(rows, { prices, external: ctx.data.external });
  return <Shell active="creators"><PopFonts/><PopCreator d={d} loved={loved}/></Shell>;
}
