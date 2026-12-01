// The privacy page's sections (app/thread/privacy), shared with the pop preview (app/thread/pop/info).
import { niche } from "../../lib/niche";

/** The two profile fields in words: SkinRecs asks skin type and main concern, DiscGolfRecs level and throw,
 *  the racket sites level and side. */
const PROFILE = niche.id === "skin" ? "skin type and main concern" : niche.id === "discgolf" ? "level and throw" : "level and side";

export const PRIVACY_SECTIONS: { title: string; body: string[] }[] = [
  { title: "Posting without an account", body: [
    `A review or comment keeps the name you typed, your words, and the ${PROFILE} if you gave them.`,
    `A random device cookie, stored only as a keyed hash, lets one device have one vote per ${niche.words.one} and links your earlier posts if you sign in later. A hash of your network and browser limits floods. Your IP address is never stored as it is.`,
  ] },
  { title: "With an account", body: [
    "An account is optional. Signing in stores your email address with the sign-in service (Supabase Auth, hosted in Frankfurt, EU). It's used only to send sign-in links: never shown on the site, never sold, no newsletters.",
    `The site keeps your reserved name, your ${PROFILE} if you set them, and which reviews and comments are yours. A sign-in cookie keeps you signed in on that browser until you sign out.`,
  ] },
  { title: "Deleting your account", body: [
    "On your account page, Delete account removes your email and sign-in straight away and frees your name. Your posts stay under the name, without the member mark, unless you choose to delete them too.",
    "Can't sign in any more? Ask through {contact} and the account will be removed by hand.",
  ] },
  { title: "Contact form and analytics", body: [
    "A message sent through the contact form keeps your name and email so a person can reply.",
    "Google Analytics counts page visits on the public pages. It doesn't run on the account page.",
  ] },
];

