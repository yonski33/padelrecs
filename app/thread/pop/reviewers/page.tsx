// PickleballRecs "pop" creators list at its preview address (proxy.ts: "/creators?view=pop", owner handoff 2026-11-30,
// prototypes/06-creators.html). Pickleball only; the live creators index is unchanged.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../lib/niche";
import { Shell } from "../../shell";
import { PopFonts } from "../../pop-fonts";
import { popCreatorList } from "../../pop-creators-data";
import { PopCreators } from "../../live/pop-creators";
import { metadata as liveMeta } from "../../reviewers/page";
import "../../pop.css";
import "../../pop-cr.css";
import "../../pop-cr-fix.css";

export const revalidate = 21600;
// The live index's title, description and canonical: the preview never competes with it.
export const metadata: Metadata = liveMeta;

export default async function PopCreatorsPage() {
  if (niche.id !== "pickleball") notFound();
  return <Shell active="creators"><PopFonts/><PopCreators list={await popCreatorList()}/></Shell>;
}
