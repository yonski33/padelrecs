// Member avatars on every site (owner 2026-12-06, option A): initials in white on one of twelve strong tones, the same
// tone for the same name every time. The old pale tones were all one lightness, so neighbours blended into each other and
// into the white card. The twelve are spread round the colour wheel and each keeps white text readable (WCAG 4.5:1, tested).
// A reply passes its parent's name as `not`, so a reply never wears the same tone as the comment it answers.
// The colour follows the shown name, which is reserved for members (accounts) and typed for guests: comments carry no
// account id to the browser.
export const AV_TONES = [
  "#0f7b5f", // teal
  "#3f7a1c", // green
  "#2563a8", // blue
  "#4f46b8", // indigo
  "#7b3aae", // violet
  "#a8327a", // magenta
  "#b23a32", // red
  "#b04a17", // orange
  "#8f5f0c", // amber
  "#0e7490", // cyan
  "#4b5d73", // slate
  "#7d4f33", // brown
] as const;

const toneIndex = (name: string) => { let h = 0; for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % AV_TONES.length; };

/** The avatar tone for a name; with `not` (the parent's name) a clash moves to the next tone. */
export function avatarBg(name: string, not?: string | null): string {
  let i = toneIndex(name);
  if (not != null && not.toLowerCase() !== name.toLowerCase() && toneIndex(not) === i) i = (i + 1) % AV_TONES.length;
  return AV_TONES[i]!;
}

/** Tones for everyone in one thread, in thread order: each name starts from its own tone and moves to the next free one,
 *  so the first twelve people in a thread never share a colour (siblings included). Keys are lower-case names. */
export function threadTones(names: readonly string[]): Map<string, string> {
  const out = new Map<string, string>(), used = new Set<number>();
  for (const raw of names) { const k = raw.toLowerCase(); if (!k || out.has(k)) continue;
    let i = toneIndex(raw); if (used.size < AV_TONES.length) while (used.has(i)) i = (i + 1) % AV_TONES.length;
    used.add(i); out.set(k, AV_TONES[i]!); }
  return out;
}

/** Inline style for an initials avatar: tone plus white letters (inline so it beats each page's older dark-ink rule). */
export const avatarStyle = (name: string, not?: string | null, bg?: string) => ({ background: bg ?? avatarBg(name, not), color: "#fff" });

export function avatarOf(name: string, not?: string | null) {
  const parts = name.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter(Boolean);
  const init = (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "").replace(/[^\p{L}]/gu, "").slice(0, 2)).toUpperCase() || "?";
  return { bg: avatarBg(name, not), init, style: avatarStyle(name, not) };
}
