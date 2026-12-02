// The live-style community pages' fonts (owner mocks 2026-12-02): Inter for text and JetBrains Mono for the small price line.
// Barlow Condensed 600/700 already loads for every Thread page (app/thread/layout.tsx).
import { niche } from "../../lib/niche";

export function CommunityFonts() {
  // SkinRecs keeps its own fonts (Barlow text, the site's Bricolage headings: community-fix.css .th-skin .lvp).
  if (niche.id === "skin") return <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&display=swap" precedence="default"/>;
  return <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" precedence="default"/>;
}
