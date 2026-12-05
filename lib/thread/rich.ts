// Formatting for community posts and replies (owner 2026-12-05: "more reddit, with option to style it"). The text is stored as
// plain text with a small markdown subset, typed by the editor's toolbar (app/thread/live/editor.tsx):
//   **bold**  *italic*  ~~strike~~  [text](https://…)  "- " bullets  "1. " numbers  "> " quotes
// Parsed into plain data here and rendered as React elements (app/thread/live/rich.tsx), never as HTML, so nothing typed can
// inject markup. Old posts have no markers and render as before: every line its own paragraph.

export type Inline = { t: "text"; v: string } | { t: "b" | "i" | "s"; kids: Inline[] } | { t: "a"; href: string; kids: Inline[] };
export type Block = { t: "p" | "q"; lines: Inline[][] } | { t: "ul" | "ol"; items: Inline[][] };

const LINK = /^https?:\/\/[^\s<>"]+$/i;
// One pass over the text: the earliest marker wins; bold before italic so "**" is never read as two "*".
const TOKEN = /\*\*(.+?)\*\*|~~(.+?)~~|\[([^\]\n]+)\]\(([^)\s]+)\)|(?<![\w*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![\w*])|(?<![\w_])_(?!\s)([^_\n]+?)(?<!\s)_(?![\w_])/g;

export function inline(s: string, depth = 0): Inline[] {
  if (depth > 3 || !s) return s ? [{ t: "text", v: s }] : [];
  const out: Inline[] = []; let at = 0;
  for (const m of s.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (m[3] !== undefined && !LINK.test(m[4]!)) continue; // not a web address: leave the brackets as typed
    if (i > at) out.push({ t: "text", v: s.slice(at, i) });
    if (m[1] !== undefined) out.push({ t: "b", kids: inline(m[1], depth + 1) });
    else if (m[2] !== undefined) out.push({ t: "s", kids: inline(m[2], depth + 1) });
    else if (m[3] !== undefined) out.push({ t: "a", href: m[4]!, kids: inline(m[3], depth + 1) });
    else out.push({ t: "i", kids: inline((m[5] ?? m[6])!, depth + 1) });
    at = i + m[0].length;
  }
  if (at < s.length) out.push({ t: "text", v: s.slice(at) });
  return out;
}

const UL = /^\s*[-*•]\s+(.*)$/, OL = /^\s*\d{1,3}[.)]\s+(.*)$/, Q = /^\s*>\s?(.*)$/;

export function blocks(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd(), last = out[out.length - 1];
    if (!line.trim()) continue;
    const u = UL.exec(line), o = !u && OL.exec(line), q = !u && !o && Q.exec(line);
    if (u) { if (last?.t === "ul") last.items.push(inline(u[1]!)); else out.push({ t: "ul", items: [inline(u[1]!)] }); }
    else if (o) { if (last?.t === "ol") last.items.push(inline(o[1]!)); else out.push({ t: "ol", items: [inline(o[1]!)] }); }
    else if (q) { if (q[1]!.trim()) { if (last?.t === "q") last.lines.push(inline(q[1]!)); else out.push({ t: "q", lines: [inline(q[1]!)] }); } }
    else out.push({ t: "p", lines: [inline(line.trim())] });
  }
  return out;
}

const flatInline = (xs: Inline[]): string => xs.map(x => "v" in x ? x.v : flatInline(x.kids)).join("");
/** The text without its markers, for previews, page descriptions and structured data. */
export const plainText = (text: string) => blocks(text).map(b => "lines" in b ? b.lines.map(flatInline).join(" ") : b.items.map(flatInline).join(", ")).join("\n\n");
