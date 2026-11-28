// "What they agree on" scoring rules (owner 2026-11-28: the old bars misled). One place for the thresholds, shared by every
// site's paddle/racket page; tests/agree-grade.test.ts pins them.
//  - Reviewers: only the reviews that cover a point count; the rating word comes from their good / mixed / poor split.
//  - Players: the vote box's three options as a 3-part bar with a lean in words, never a single option's percentage.
//  - Disagreement: said in words when the two sides lean different ways.

export type Split = { pos: number; mix: number; neg: number };
export type Grade = { word: "Great" | "Good" | "Mixed" | "Weak"; k: "g1" | "g2" | "g3" | "g4"; side: "pos" | "mix" | "neg" };
/** Fewer covering reviews than this: the row is hidden (no word). */
export const COVER_MIN = 3;
/** Players' bar and lean show from this many votes. */
export const PLAYERS_MIN = 20;

/** The rating word from the covering reviews: Great = 80%+ good with 4+ covering; Good = most good; Weak = most poor; else
 *  Mixed. Null under COVER_MIN covering reviews. */
export function reviewerGrade(s: Split): Grade | null {
  const n = s.pos + s.mix + s.neg;
  if (n < COVER_MIN) return null;
  if (n >= 4 && s.pos / n >= 0.8) return { word: "Great", k: "g1", side: "pos" };
  if (s.pos * 2 > n) return { word: "Good", k: "g2", side: "pos" };
  if (s.neg * 2 > n) return { word: "Weak", k: "g4", side: "neg" };
  return { word: "Mixed", k: "g3", side: "mix" };
}

/** "6 of 16 reviews cover it · 5 good, 1 mixed". */
export function splitText(s: Split, total: number): string {
  const n = s.pos + s.mix + s.neg;
  const parts = [s.pos && `${s.pos} good`, s.mix && `${s.mix} mixed`, s.neg && `${s.neg} poor`].filter(Boolean).join(", ");
  return `${n} of ${total} ${total === 1 ? "review covers" : "reviews cover"} it · ${parts}`;
}

export type Lean = { side: "pos" | "mix" | "neg"; text: string; n: number; parts: { key: string; label: string; count: number; tone: "pos" | "mix" | "neg" }[] };
/** The players' lean from a 3-option vote box. `options` in the box's order; `good` is the option that rates the point well;
 *  the middle option counts as leaning good. Null under PLAYERS_MIN votes. */
export function playersLean(counts: Record<string, number>, options: [string, string][], good: string): Lean | null {
  const g = options.find(([k]) => k === good), rest = options.filter(([k]) => k !== good);
  if (!g || rest.length !== 2) return null;
  // The middle option is the one listed between the good and the poor end (the box lists them in order, either way round).
  const gi = options.indexOf(g), mid = options[1]![0] === g[0] ? rest[0]! : options[1]!, bad = rest.find(o => o !== mid)!;
  void gi;
  const c = (k: string) => counts[k] ?? 0, n = c(g[0]) + c(mid[0]) + c(bad[0]);
  if (n < PLAYERS_MIN) return null;
  const parts = [{ key: g[0], label: g[1], count: c(g[0]), tone: "pos" as const }, { key: mid[0], label: mid[1], count: c(mid[0]), tone: "mix" as const },
    { key: bad[0], label: bad[1], count: c(bad[0]), tone: "neg" as const }];
  const [pg, pm, pb] = [c(g[0]) / n, c(mid[0]) / n, c(bad[0]) / n];
  const say = (x: string) => x.toLowerCase();
  if (pg >= 0.5) return { side: "pos", text: `Most say ${say(g[1])}`, n, parts };
  if (pb >= 0.5) return { side: "neg", text: `Most say ${say(bad[1])}`, n, parts };
  if (pg + pm >= 0.7 && pb < 0.25) return { side: "pos", text: `Most say ${say(g[1])} or ${say(mid[1])}`, n, parts };
  if (pb + pm >= 0.7 && pg < 0.25) return { side: "neg", text: `Most say ${say(mid[1])} or ${say(bad[1])}`, n, parts };
  return { side: "mix", text: "Players are split", n, parts };
}

/** The disagreement in words, or null when both sides lean the same way (or both are split). */
export function disagreement(reviewers: Grade["side"], players: Lean["side"]): string | null {
  if (reviewers === players) return null;
  const rv = { pos: "Reviewers rate it well", mix: "Reviewers are split", neg: "Reviewers find it weak" }[reviewers];
  const pl = players === "mix" ? "players are more split" : players === "pos" ? (reviewers === "neg" ? "most players rate it well" : "players lean more positive")
    : reviewers === "pos" ? "most players don't" : "players lean more negative";
  return `${rv}; ${pl}.`;
}

// One-liners: a short label ("Small sweet spot.") or a sentence with a verb. A line that opens like a sentence ("The feel firm
// but comfortable.", "On drives, dinks and drops.") but has no verb is a broken fragment.
const VERB = /\b(is|are|was|were|be|been|has|have|had|feels?|felt|gives?|gave|makes?|made|plays?|played|helps?|helped|works?|keeps?|kept|lets?|stays?|stayed|goes|went|go|comes?|came|sits?|sat|needs?|needed|lacks?|holds?|held|offers?|adds?|added|delivers?|stands?|stood|turns?|runs?|ran|takes?|took|brings?|brought|rewards?|punishes|loses|lost|grips?|bites?|calls?|finds?|found|rates?|says?|said|notes?|likes?|liked|loves?|describes?|reports?|suits?|wants?|struggles?|launch(es)?|can|could|will|would|may|might|must|does|did|do|seems?|seemed|looks?|sounds?|tends?|allows?|requires?|wore|wears?|vibrates?|strain(s|ed)?|shines?|tire[sd]?|costs?|means|absorbs?|creates?|generates?|produces?|reacts?|responds?)\b/i;
const OPENS_LIKE_SENTENCE = /^(its|it's|on|in|at|for|with|from|of|by|to|than|as|when|while|because)\b/i;
const CONJUNCTION_START = /^(and|but|or|so)\b/i;
/** "The biggest sweet spot of any paddle tested." reads as a label, not a broken sentence. */
const SUPERLATIVE_LABEL = /^the (\w+est|best|most|least)\b/i;
export function lineProblem(line: string): string | null {
  const t = line.trim();
  if (!/^[A-Z0-9"“]/.test(t)) return "does not start with a capital";
  if (!/[.!?]$/.test(t)) return "no closing full stop";
  if (CONJUNCTION_START.test(t)) return "starts with a conjunction";
  const words = t.replace(/[.!?,;:]/g, "").split(/\s+/);
  const verbish = (w?: string) => !!w && (VERB.test(w) || (/^[a-z]+(s|ed)$/i.test(w) && !/^(less|plus|this|its|was|has|is|as|us|yes|ss)$/i.test(w) && !/ss$/i.test(w)));
  if (/^(it|this|that|they|he|she)$/i.test(words[0]!)) {
    // A pronoun subject: any verb-like word after it makes a sentence ("It never pills.", "This gives extra glow.").
    if (!words.slice(1).some(verbish)) return "a fragment with no verb";
  } else if (/^the$/i.test(words[0]!)) {
    // "The <subject> <verb>…": the verb sits right after a one- or two-word subject ("The stock paddle vibrates…",
    // "The feel is firm…"); "The feel firm…" or "The sweet spot wide." has none. Superlative labels pass.
    const rest = words.slice(2), plain = (w: string) => !/^(less|plus|this|its|was|has|is|as|us|yes)$/i.test(w) && !/ss$/i.test(w);
    const ok = rest.some(w => VERB.test(w)) || rest.slice(0, 3).some(w => /^[a-z]+s$/i.test(w) && plain(w)) || rest.slice(0, 2).some(w => /^[a-z]+ed$/i.test(w));
    if (!SUPERLATIVE_LABEL.test(t) && !ok) return "a fragment with no verb";
  } else if (OPENS_LIKE_SENTENCE.test(t) && !VERB.test(t)) return "a fragment with no verb";
  return null;
}

/** A row's one-liner (owner 2026-11-28): the stored line when it is a clean sentence that names no other row's point;
 *  otherwise the first of the point's own phrases on its majority side that is. `others` are the other rows' point words. */
export function pickLine(line: string, phrases: string[], others: RegExp[]): string {
  const clean = (t: string) => !lineProblem(t) && !others.some(re => re.test(t));
  if (clean(line)) return line;
  const cap = (e: string) => { const t = e.trim(), l = t[0]!.toUpperCase() + t.slice(1); return /[.!?]$/.test(l) ? l : `${l}.`; };
  return phrases.map(cap).find(p => p.split(/\s+/).length >= 3 && clean(p)) ?? line;
}
/** True when a line names another row's point (the overlap the owner flagged: "great maneuverability" under Control). */
export const overlapsOther = (line: string, others: RegExp[]) => others.some(re => re.test(line));

/** Code check on a written row sentence (owner 2026-11-28): a real sentence of 6+ words with a verb, singular "sweet spot",
 *  no banned words, dashes or prices, the marker phrase found inside it, and no other row's point. Null when it passes. */
const BANNED_WORDS = /\b(prais(e|es|ed|ing)|verdict|we|us|our|best|perfect|game[- ]changer)\b/i;
export function sentenceProblem(s: string, mark: string, others: RegExp[] = []): string | null {
  const t = s.trim();
  if (t.split(/\s+/).length < 6) return "under 6 words";
  const lp = lineProblem(t); if (lp) return lp;
  if (!VERB.test(t) && !/\b\w+(s|ed|ing)\b/.test(t)) return "no verb";
  if (/\bsweet spots\b/i.test(t)) return "plural sweet spots";
  if (BANNED_WORDS.test(t)) return `banned word "${t.match(BANNED_WORDS)![0]}"`;
  if (/[—–]/.test(t)) return "dash";
  if (/[$€£]|\b\d+\s?(dollars?|usd|eur|euros?)\b/i.test(t)) return "price";
  if (mark && !t.includes(mark)) return "marker not in the sentence";
  if (others.some(re => re.test(t))) return "names another row's point";
  return null;
}

/** The core words that name each row's point, for the "names another row's point" check (owner 2026-11-28: "great
 *  maneuverability" under Control). Narrower than the pages' matching words: "pop up" or "pace" in a sweet spot sentence is
 *  not a power claim. */
export const OVERLAP_WORDS: Record<string, Record<string, RegExp>> = {
  pickleball: { power: /\bpower(ful)?\b/i, spin: /\bspin\b/i, sweet: /\bsweet spot\b/i, resets: /\bresets?\b|\bdinks?\b|\bdinking\b/i, comfort: /\barm\b|\belbow\b|\bcomfort(able)?\b|\bvibration\b/i },
  padel: { power: /\bpower(ful)?\b/i, control: /\bcontrol\b/i, sweet: /\bsweet spot\b/i, comfort: /\barm\b|\belbow\b|\bcomfort(able)?\b|\bvibration\b/i, maneuver: /\bmaneuv\w*|\bmanoeuv\w*|\bhandling\b/i },
  discgolf: { glide: /\bglid\w*|\bfloat\w*|\bhang time\b/i, stability: /\bturn(s|ing|over)?\b|(?<!hyzer )\bflip\w*|\bhigh[- ]speed\b/i, fade: /\bfad(e|es|ing)\b|\bhook\w*/i,
    grip: /\bgrip\w*|\btacky\b|\bslick\b/i, beginner: /\bbeginners?\b|\bnew(er)? players?\b/i },
  skin: { hydration: /\bhydrat\w*|\bmoistur\w*/i, texture: /\btexture\b/i, gentle: /\birritat\w*|\bsting\w*|\bgentle\b/i, results: /\bresults?\b/i,
    makeup: /\bunder makeup\b/i, clean: /\bcleans\w*\b/i, scent: /\bscent\b|\bfragrance\b|\bsmell\w*/i, cast: /\bwhite cast\b/i, finish: /\bfinish\b/i, eyes: /\beyes?\b/i, layering: /\blayer\w*/i },
  // AudioRecs (2026-11-29): the plain names of its points; "sound" is too common a word to police across rows.
  audio: { soundstage: /\bsoundstage\b|\bimaging\b/i, comfort: /\bcomfort(able)?\b|\bclamp\w*/i, fit: /\bfit\b|\bseal\b/i, build: /\bbuild\b|\bcable\b/i,
    amp: /\bamp\b|\bamplifier\b|\bdongle\b/i, anc: /\bnoise cancel\w*|\bANC\b/i, battery: /\bbattery\b/i, calls: /\bcalls?\b|\bmic\b|\bmicrophone\b/i,
    value: /\bvalue\b|\bworth\b/i, detail: /\bdetail\w*\b/i },
};
