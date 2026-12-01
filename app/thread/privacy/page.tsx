// /privacy (PadelRecs Thread): what the site keeps and how to remove it, in plain words. Written for the optional accounts
// (drizzle/0028); covers posting, the device cookie, the contact form and analytics too. No "we", no em dashes.
import type { Metadata } from "next";
import { Shell } from "../shell";
import { th } from "../../../lib/thread/look";
import { niche } from "../../../lib/niche";
import { PRIVACY_SECTIONS as SECTIONS } from "../privacy-copy";

export const metadata: Metadata = { title: "Privacy", description: `What ${niche.site.name} keeps when you post or sign in, and how to delete it.`, alternates: { canonical: "/privacy" } };

export default function ThreadPrivacy() {
  const text = (t: string) => t.includes("{contact}") ? <>{t.split("{contact}")[0]}<a href={th("/contact")}>the contact form</a>{t.split("{contact}")[1]}</> : t;
  return <Shell>
    <main className="th-main">
      <div className="th-col">
        <article className="th-card th-hero"><h1 className="th-h1">Privacy</h1>
          <div className="th-intro"><p>{`What ${niche.site.name} keeps when you post or sign in, and how to remove it.`}</p></div></article>
        <section className="th-card th-steps">{SECTIONS.map((s, i) => <div key={s.title} className="th-step"><span className="th-num">{i + 1}</span>
          <div><h3>{s.title}</h3>{s.body.map(b => <p key={b}>{text(b)}</p>)}</div></div>)}</section>
      </div>
    </main>
  </Shell>;
}
