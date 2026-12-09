// The site's mark next to its name in the header (owner 2026-12-03): padel, pickleball and tennis keep the ball dot; every
// other site gets its own small icon, redrawn in the current look (the dot's 2px ink outline, filled with the site colour
// --lime), so it follows each site's colours. Classes: f = site colour, i = ink, w = white; strokes are ink (thread.css .th-mark).
import { niche } from "../../../lib/niche";

export const ICONS: Record<string, React.ReactNode> = {
  skin: <path className="f" d="M12 2.5C15.8 7.2 18.5 10.6 18.5 14.2a6.5 6.5 0 0 1-13 0C5.5 10.6 8.2 7.2 12 2.5Z"/>,
  discgolf: <g transform="rotate(-15 12 12)"><ellipse className="f" cx="12" cy="12" rx="10" ry="5.2"/><ellipse cx="12" cy="11.2" rx="5.6" ry="2.3" strokeWidth="1.5"/></g>,
  audio: <><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect className="f" x="2.8" y="12.5" width="5" height="8" rx="2"/><rect className="f" x="16.2" y="12.5" width="5" height="8" rx="2"/></>,
  simracing: <><circle className="f" cx="12" cy="12" r="9.5"/><path d="M2.5 12h6.5M15 12h6.5M12 15v6.5"/><circle className="i" cx="12" cy="12" r="2.6"/></>,
  running: <><path className="f" d="M2.5 18.5V8l3.6 1.2c1.6.5 3-.3 3.6-1.9l.4-1 2.3.7c.6 2.8 3.4 4.6 6.6 5.1a2.8 2.8 0 0 1 2.5 2.8v3.6Z"/><path d="M2.5 15.2h19"/></>,
  laptop: <><rect className="f" x="4" y="4.5" width="16" height="11.5" rx="1.5"/><path d="M1.8 19.5h20.4"/></>,
  monitor: <><rect className="f" x="2.5" y="3.5" width="19" height="12.5" rx="1.5"/><path d="M12 16v4.5M8 20.5h8"/></>,
  tv: <><rect className="f" x="2.5" y="6.5" width="19" height="13" rx="2"/><path d="M8 2.5l4 4 4-4"/></>,
  keyboard: <><rect className="f" x="2" y="6.5" width="20" height="11" rx="2"/><path d="M6 10.5h.01M9.3 10.5h.01M12.6 10.5h.01M15.9 10.5h.01M18.2 10.5h.01M7.5 14h9"/></>,
  coffee: <><path d="M16.5 10h1.5a2.5 2.5 0 0 1 0 5h-1.6M8.5 2.5V5M12 2.5V5"/><path className="f" d="M3.5 8.5h13v5.5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5Z"/></>,
  cycling: <><circle className="f" cx="5.8" cy="16" r="4.3"/><circle className="f" cx="18.2" cy="16" r="4.3"/><path d="M5.8 16l3.7-7.5h6.3L18.2 16M9.5 8.5 13 16H5.8M8.5 5.5h3"/></>,
  golf: <><path d="M7 21.5V2.5M3.5 21.5h9"/><path className="f" d="M7 3h11.5l-3 4 3 4H7Z"/></>,
  badminton: <><path className="f" d="M9 17 4.8 4.5h14.4L15 17Z"/><path d="M10 4.5l1 12.5M14 4.5 13 17"/><circle className="f" cx="12" cy="19" r="3"/></>,
  tabletennis: <><rect className="i" x="13.4" y="14.2" width="4.4" height="8.6" rx="2" transform="rotate(-45 15.6 18.5)"/><circle className="f" cx="9.8" cy="9.8" r="7.4"/><circle className="w" cx="20" cy="4" r="2.3"/></>,
  camera: <><path className="f" d="M2.5 9a2 2 0 0 1 2-2h3.2L9.2 4h5.6l1.5 3h3.2a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2Z"/><circle className="w" cx="12" cy="13.5" r="3.6"/></>,
  sleep: <><path d="M2.5 5v15M2.5 16h19v4M21.5 16v-3a2 2 0 0 0-2-2H10v5"/><rect className="f" x="4.8" y="10.8" width="4.6" height="4.4" rx="1.6"/></>,
  climbing: <><path className="f" d="M1.8 20.5 9 6.5l3.6 6.2 2.6-4.2 7 12Z"/><path d="M6.6 11.2 9 13l2-1.6"/></>,
  fragrance: <><rect className="f" x="5" y="9" width="14" height="12.5" rx="3"/><path d="M9.5 9V6h5v3"/><rect className="i" x="8.5" y="2" width="7" height="4" rx="1"/></>,
  nails: <><rect className="i" x="9" y="2" width="6" height="8.5" rx="1.2"/><path className="f" d="M6 13.5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6.2a1.8 1.8 0 0 1-1.8 1.8H7.8A1.8 1.8 0 0 1 6 19.7Z"/></>,
  gaming: <><path className="f" d="M7 7h10a5 5 0 0 1 4.8 6.4l-1.1 3.9a2.4 2.4 0 0 1-4.1 1L14.5 16h-5l-2.1 2.3a2.4 2.4 0 0 1-4.1-1l-1.1-3.9A5 5 0 0 1 7 7Z"/><path d="M7.5 10.2v3.6M5.7 12h3.6M16 10.8h.01M17.8 13.2h.01"/></>,
  grill: <><path d="M7 16l-2 5.5M17 16l2 5.5M12 17.5v4M10 5h4M12 5v2"/><path className="f" d="M3 9h18a9 8.5 0 0 1-18 0Z"/></>,
  homegym: <><path d="M7 12h10" strokeWidth="2.6"/><rect className="f" x="2.5" y="6.5" width="5" height="11" rx="1.3"/><rect className="f" x="16.5" y="6.5" width="5" height="11" rx="1.3"/></>,
  hosting: <><rect className="f" x="3" y="3.5" width="18" height="7.5" rx="1.5"/><rect className="f" x="3" y="13" width="18" height="7.5" rx="1.5"/><path d="M7 7.2h.01M7 16.8h.01M11 7.2h6M11 16.8h6" strokeWidth="2.2"/></>,
  kitchen: <><path d="M2 12.5h2M20 12.5h2M11 5h2M5 8h14"/><path className="f" d="M4 10.5h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"/></>,
  money: <><rect className="f" x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M5.5 9.5h.01M18.5 14.5h.01" strokeWidth="2.4"/></>,
  print: <><path d="M6.5 8.5V3h11v5.5"/><rect className="f" x="2.5" y="8.5" width="19" height="9" rx="2"/><rect className="w" x="6.5" y="14" width="11" height="7.5" rx="1"/></>,
  snowboard: <g transform="rotate(35 12 12)"><rect className="f" x="8.5" y="1.2" width="7" height="21.6" rx="3.5"/><path d="M10 8h4M10 16h4"/></g>,
  software: <><rect className="f" x="2.5" y="4" width="19" height="16" rx="2"/><path d="M2.5 8.5h19M9.5 12l-2.2 2.2 2.2 2.2M14.5 12l2.2 2.2-2.2 2.2"/></>,
  tool: <path className="f" d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>,
  travelgear: <><path d="M9 7V4.5h6V7"/><rect className="f" x="3" y="7" width="18" height="13.5" rx="2"/><path d="M8 7v13.5M16 7v13.5"/></>,
  ultralight: <><path className="f" d="M12 4 2 20.5h20Z"/><path className="i" d="M12 12.5 8.8 20.5h6.4Z"/><path d="M12 4 10.5 1.8M12 4l1.5-2.2"/></>,
  dog: <path className="f" d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"/>,
  babygear: <><path className="f" d="M10 6.5V4.8a2 2 0 0 1 4 0v1.7"/><rect className="i" x="8" y="6.5" width="8" height="3" rx="1"/><rect className="f" x="7.5" y="9.5" width="9" height="12" rx="2.5"/><path d="M10 13.5h2M10 16.5h2"/></>,
};

/** The header's mark: its own icon, the ball dot on ball sports, StackRecs' own logo file. */
export function SiteMark({ by = false }: { by?: boolean }) {
  if (niche.id === "stackrecs") return <img className="th-logo-icon" src={`/niches/${niche.id}/icon.svg`} alt="" width={by ? 22 : 24} height={by ? 22 : 24}/>;
  const icon = ICONS[niche.id];
  if (!icon) return <span className="th-dot" aria-hidden="true"/>;
  return <svg className="th-mark" viewBox="0 0 24 24" width={by ? 22 : 24} height={by ? 22 : 24} aria-hidden="true">{icon}</svg>;
}
