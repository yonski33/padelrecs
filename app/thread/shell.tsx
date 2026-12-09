// Every Thread page: the header, the page, the footer (README "Footer": "How the score works", never "How we score").
import { v3Site, v4Site } from "../../lib/thread/sites";
import type { ReactNode } from "react";
import { ThreadHeader, type Section, type HeaderCta } from "./live/header";
import { th } from "../../lib/thread/look";
import { GUIDE_UI } from "../../lib/thread/copy";
import { amazonLinksOn } from "../../lib/amazon-offer";
import { niche } from "../../lib/niche";
import { liveStoryTotal } from "./stories-data";
const STORIES_IN_MENU = false;

/** The v3 sites (padel, audio, sim racing): "How rankings work" in place of the score page (no score on their pages; the old
 *  address 308s there, next.config.ts). */
export const FOOTER_LINKS = [{ label: "About", href: "/about" }, v3Site(niche.id) ? { label: "How rankings work", href: "/how-rankings-work" } : { label: "How the score works", href: "/how-we-make-these" }, { label: "Affiliate disclosure", href: "/affiliate-disclosure" }, { label: "Contact", href: "/contact" }, { label: "Privacy", href: "/privacy" }];

export async function Shell({ active = null, cta, search = true, children }: { active?: Section; cta?: HeaderCta; /** false: no header search box (the page has its own, owner 2026-12-05) */ search?: boolean; children: ReactNode }) {
  // Member stories (PadelRecs pilot): no header link (owner 2026-11-27: "remove the stories from padel menu"); the /stories
  // pages stay. Set STORIES_IN_MENU to bring it back.
  const stories = STORIES_IN_MENU && (await liveStoryTotal()) > 0;
  // PickleballRecs has its own colours and fonts (owner 2026-11-19: the handoff README tokens), scoped by th-pb in thread.css;
  // th-pk is DiscGolfRecs' look (owner 2026-12-03): PickleballRecs, then SkinRecs the same day; LaptopRecs and CoffeeRecs share th-pb;
  // KeyboardRecs (2026-12-03) takes DiscGolfRecs' look too, with its own red-orange accent (th-kb).
  const v4 = v4Site(niche.id);
  return <div className={niche.id === "pickleball" ? `th th-pb th-pk${v4Site(niche.id) ? " th-v4" : ""}` : niche.id === "padel" && v4Site(niche.id) ? "th th-pb th-pk th-v4 th-pd4" : niche.id === "laptop" ? `th th-pb th-pk th-lt${v4 ? " th-v4" : ""}` : niche.id === "coffee" ? `th th-pb th-pk th-cf${v4 ? " th-v4" : ""}` : niche.id === "running" ? `th th-pb th-pk th-rn${v4 ? " th-v4" : ""}` : niche.id === "keyboard" ? `th th-pb th-pk th-kb${v4 ? " th-v4" : ""}` : niche.id === "monitor" ? `th th-pb th-pk th-mn${v4 ? " th-v4" : ""}` : niche.id === "camera" ? `th th-pb th-pk th-ca${v4 ? " th-v4" : ""}` : niche.id === "sleep" ? `th th-pb th-pk th-sl${v4 ? " th-v4" : ""}` : niche.id === "fragrance" ? `th th-pb th-pk th-fr${v4 ? " th-v4" : ""}` : niche.id === "climbing" ? `th th-pb th-pk th-cl${v4 ? " th-v4" : ""}` : niche.id === "skin" ? `th th-skin th-pk${v4 ? " th-v4" : ""}` : niche.id === "stackrecs" ? "th th-stack"
    : niche.id === "discgolf" ? (v4 ? "th th-pb th-pk th-dg th-v4" : "th th-dg") : niche.id === "padel" ? "th th-pr" : niche.id === "audio" ? `th th-pb th-pk th-au${v4 ? " th-v4" : ""}` : niche.id === "simracing" ? (v4 ? "th th-pb th-pk th-sr th-v4" : "th th-pr th-srv3") : niche.id === "tennis" ? (v4 ? "th th-pb th-pk th-tn th-v4" : "th th-pr th-tnv3") : "th"}>
    <ThreadHeader active={active} {...(stories ? { stories } : {})} {...(cta ? { cta } : {})} {...(search ? {} : { search })}/>
    {children}
    <footer className="th-foot"><div className="th-foot-in">
      <span>{niche.id === "stackrecs" ? `${niche.site.name} · Scores come only from votes and reviews.` : `${niche.site.name} · ${GUIDE_UI.footerTagline}`}</span>
      <nav aria-label="Footer">{FOOTER_LINKS.filter(l => l.href !== "/affiliate-disclosure" || amazonLinksOn()).map(l => <a key={l.href} href={th(l.href)}>{l.label}</a>)}</nav>
    </div></footer>
  </div>;
}
