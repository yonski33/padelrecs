// PickleballRecs "pop" about / affiliate / contact / privacy at their preview addresses (proxy.ts: "/about?view=pop" and so on,
// owner handoff 2026-11-30, prototypes/07-about-affiliate-contact-privacy.html). Pickleball only; the live pages are unchanged.
// The copy is the live pages' own (lib/thread/copy.ts and the privacy page's sections).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { niche } from "../../../../../lib/niche";
import { Shell } from "../../../shell";
import { PopFonts } from "../../../pop-fonts";
import { infoCopy } from "../../../info";
import { PRIVACY_SECTIONS as PRIVACY } from "../../../privacy-copy";
import { ContactForm } from "../../../live/contact";
import { PopInfo, type InfoData, type InfoKey } from "../../../live/pop-info";
import { amazonLinksOn } from "../../../../../lib/amazon-offer";
import { metadata as aboutMeta } from "../../../../about/page";
import { metadata as contactMeta } from "../../../../contact/page";
import { metadata as privacyMeta } from "../../../privacy/page";
import { generateMetadata as affMeta } from "../../../../affiliate-disclosure/page";
import "../../../pop-in.css";
import "../../../pop-in-fix.css";

export const revalidate = 21600;
type P = { params: Promise<{ page: string }> };
const KEYS: InfoKey[] = ["about", "affiliate", "contact", "privacy"];
export function generateStaticParams() { return niche.id === "pickleball" ? KEYS.map(page => ({ page })) : []; }
// The live pages' titles, descriptions and canonicals: the preview never competes with them.
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { page } = await params;
  return page === "about" ? aboutMeta : page === "contact" ? contactMeta : page === "privacy" ? privacyMeta : page === "affiliate" ? affMeta() : {};
}
/** The mock's kicker and two-part title per page (its shell()). */
const HEAD: Record<InfoKey, [string, string, string]> = { about: ["★ ABOUT", "Built by players,", "for players"], affiliate: ["★ THE FINE PRINT", "Affiliate", "disclosure"],
  contact: ["★ CONTACT", "Say", "hello"], privacy: ["★ THE FINE PRINT", "Privacy,", "in plain words"] };

export default async function PopInfoPage({ params }: P) {
  if (niche.id !== "pickleball") notFound();
  const { page } = await params, k = page as InfoKey;
  if (!KEYS.includes(k) || (k === "affiliate" && !amazonLinksOn())) notFound();
  const [kick, h1, hl] = HEAD[k];
  let d: InfoData, form: React.ReactNode = null;
  if (k === "privacy") d = { key: k, kick, h1, hl, lead: [`What ${niche.site.name} keeps when you post or sign in, and how to remove it. Tap any section to open it.`], sections: PRIVACY, amazon: null,
    cta: { title: "Questions about your data?", body: "A real person reads every message sent through {contact}." } };
  else {
    const c = infoCopy(k), x = (c.extra ?? {}) as { amazon?: { title: string; body: string }; sayHi?: { title: string; body: string }; topicsLabel?: string; topics?: { label: string; placeholder: string }[];
      emailLabel?: string; emailPlaceholder?: string; messageLabel?: string; sendLabel?: string; sent?: { title: string; body: string }; sendAnotherLabel?: string };
    d = { key: k, kick, h1, hl, lead: c.intro, sections: c.sections, amazon: x.amazon ?? null, cta: x.sayHi ?? (k === "about" ? { title: `Played a ${niche.words.one}?`, body: "Add your review and help the next player choose." } : null) };
    if (k === "contact" && x.topics) form = <ContactForm topics={x.topics} labels={{ topics: x.topicsLabel!, email: x.emailLabel!, emailPh: x.emailPlaceholder!, message: x.messageLabel!, send: x.sendLabel!,
      sentTitle: x.sent!.title, sentBody: x.sent!.body, again: x.sendAnotherLabel! }}/>;
  }
  return <Shell><PopFonts/><PopInfo d={d} form={form}/></Shell>;
}
