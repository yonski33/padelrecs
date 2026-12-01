// PickleballRecs community: the new-post form at its preview address ("/forum/new?view=pop").
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { threadRows } from "../../../data";
import { withoutYear } from "../../../../../lib/brand-name";
import { ForumNew } from "../../../live/forum-new";
import "../../../pop-ft.css";
import "../../../pop-ft-fix.css";

export const metadata: Metadata = { title: `New post | ${niche.site.name}`, robots: { index: false } };
export default async function ForumNewPage() {
  if (niche.id !== "pickleball") notFound();
  const { all } = await threadRows();
  return <Shell><PopFonts/><ForumNew paddles={all.filter(r => r.current !== false).map(r => ({ id: r.id, name: withoutYear(r.name) }))}/></Shell>;
}
