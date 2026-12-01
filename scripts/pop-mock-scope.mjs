// Scope the mock's <style> to .pkm (the ranking page wrapper): drop the mock's own header/footer rules (the site has its own),
// map :root/body/main onto the wrapper, prefix every other selector so the site's global .th rules don't win.
// Usage: node scripts/pop-mock-scope.mjs <handoff>/prototypes/04-ranking-page.html app/thread/pop-rk.css pkm
//        node scripts/pop-mock-scope.mjs <handoff>/prototypes/02-paddle-page.html app/thread/pop-pd.css pkp
//        node scripts/pop-mock-scope.mjs <handoff>/prototypes/03-all-paddles.html app/thread/pop-ap.css pka
//        node scripts/pop-mock-scope.mjs <handoff>/prototypes/05-rankings-hub.html app/thread/pop-hb.css pkh
//        node scripts/pop-mock-scope.mjs <handoff>/prototypes/06-creators.html app/thread/pop-cr.css pkc
//        node scripts/pop-mock-scope.mjs <handoff>/prototypes/07-about-affiliate-contact-privacy.html app/thread/pop-in.css pki
//        node scripts/pop-mock-scope.mjs <community mocks>/Community hub _forum.html app/thread/pop-fh.css pkf
//        node scripts/pop-mock-scope.mjs <community mocks>/home-calm.html app/thread/pop-hc.css ppc
//        node scripts/pop-mock-scope.mjs <community mocks>/Question thread page.html app/thread/pop-ft.css pkt
import postcss from "postcss";
import { readFileSync, writeFileSync } from "node:fs";
const [src, out, wrap = "pkm"] = process.argv.slice(2);
const html = readFileSync(src, "utf8"), css = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style>"));
const P = `body:has(.th) .th .${wrap}`;
const DROP = /^(header|\.logo|nav\.main|\.search|\.addrev|\.zfoot|\.zf-|\.pbfoot|footer)/;
const root = postcss.parse(css);
/** Append :not(:where(.pp *)) (no specificity) to a selector's last element, before any pseudo-element. */
const notPP = s => { const i = s.indexOf("::"); return i < 0 ? `${s}:not(:where(.pp *))` : `${s.slice(0, i)}:not(:where(.pp *))${s.slice(i)}`; };
root.walkRules(r => {
  if (r.parent?.type === "atrule" && /keyframes/.test(r.parent.name)) return;
  const sels = r.selectors.flatMap(s => { s = s.trim();
    if (DROP.test(s)) return [];
    if (s === ":root" || s === "body" || s === "main" || s === "html") return [P];
    if (/^(body|main) /.test(s)) return [`${P} ${s.replace(/^(body|main) /, "")}`];
    // body.fopen / body.cmode (the mock's page-level state classes) move onto the wrapper: .pka.fopen …
    if (/^body\./.test(s)) return [`${P}${s.slice(4)}`];
    // Not inside the home wall's cards (.pp, Keep exploring): they bring their own approved styles (pop.css).
    return [`${P} ${notPP(s)}`]; });
  if (!sels.length) r.remove(); else r.selectors = sels;
});
// The mock loads Barlow Condensed in 800 only, so every Barlow line in it renders 800; the site also has 700, so say 800.
// --keep-weight (the live-style community mocks, 2026-12-02): they load Barlow 600/700 and set their own weights; keep them.
if (!process.argv.includes("--keep-weight")) root.walkRules(r => { if (!r.nodes?.some(d => d.type === "decl" && d.prop === "font-family" && /--head|Barlow Condensed/.test(d.value))) return;
  r.walkDecls("font-weight", d => d.remove()); r.append({ prop: "font-weight", value: "800" }); });
// Before the mock's rules: put the site's global element styles (globals.css details/summary/input, .th h1-h3, line-height 1.5)
// back to browser defaults inside the wrapper, as the mock page has them. :where() keeps it below every mock rule. The live
// site components the owner asked for (vote boxes .pd-traits, discussion .pd-talk) the home wall's cards (.pp, Keep exploring) and other live forms (.pop-live) keep the site styles they are built on.
root.prepend(postcss.parse(`${P} { line-height: normal; }
${P} :where(h1, h2, h3, h4, p, a, button, input, select, textarea, details, summary, label, ul, ol, li, small, strong, b, em, q):not(:where(.pd-traits *, .pd-talk *, .pp *, .pop-live *)) { all: revert; }`));
writeFileSync(out, `/* The mock's own stylesheet (pickleballrecs-handoff prototypes/${src.split("/").pop()}), scoped to .${wrap} by\n   scripts/pop-mock-scope.mjs. Owner 2026-11-30: copy the mock exactly. Do not hand-edit; regenerate. */\n` + root.toString());
console.log("rules", root.nodes.length);
