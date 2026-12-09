// "Top picks by players" on the Thread home (owner mock 2026-11-19): six lists of three, the first six of PICK_CATS that qualify. Pure, so tests feed plain rows.
//   - A pick's count is what players said and voted for that trait on the racket page ("How does it play?": the review
//     prefill, or the owner's override, plus real votes).
//   - Ranked by that count, high to low (owner 2026-11-19: ML10 Pro Cup's 10 above Metalbone CTRL's 25 read wrong), so the
//     grey number reads high to low. Ties go to the higher share: the count over the racket's total for the same group, from
//     the same sources (Plays like Power ÷ everything said and voted on Plays like). The group needs 10+ opinions, and the
//     pick 5+ backers (the copy rule).
//   - Current models only, one version per model.
//   - No racket is #1 in more than 2 lists: it keeps its 2 biggest counts and leaves the others, where the runner-up moves up.
//     Leaving (not dropping to #2) keeps every list reading high to low; a list that would fall under 3 keeps it at #2.

/** `trait`/`choice` is a "How does it play?" option; `score` instead counts the players behind a review trait score
 *  (lib/trait-score.ts, the old "Best in defence" board's source), for lists without a vote group. */
import { ELBOW_SLUG } from "./look";
import { niche } from "../niche";
export type PickCat = { key: string; title: string; trait: string; choice: string; href: string; score?: string };
/** The lists in order (owner 2026-11-19): the first six that qualify show, so Best for beginners and Softest feel step in
 *  on their own once enough players back them, or when one of the six falls short. Each has a quiet "See all ›" link. */
const PADEL_CATS: PickCat[] = [
  { key: "sweet", title: "Biggest sweet spot", trait: "sweet_spot", choice: "big", href: "/rankings/best-padel-rackets" },
  { key: "arm", title: "Most arm friendly", trait: "arm", choice: "very", href: `/rankings/${ELBOW_SLUG}` },
  { key: "control", title: "Most control", trait: "plays_like", choice: "control", href: "/rankings/best-control-padel-rackets" },
  { key: "power", title: "Most power", trait: "plays_like", choice: "power", href: "/rankings/best-power-padel-rackets" },
  { key: "net", title: "Best at the net", trait: "maneuver", choice: "very", href: "/rankings/best-control-padel-rackets" },
  { key: "intermediate", title: "Best for intermediate", trait: "level", choice: "intermediate", href: "/rackets?level=Intermediate" },
  // Waiting lists, in order (owner 2026-11-19): each takes a place as soon as it qualifies and one above doesn't. Most
  // maneuverable is left out: it's the same data as Best at the net (Maneuverable Very).
  { key: "defence", title: "Best in defence", trait: "", choice: "", score: "defence", href: "/rankings/best-padel-rackets" },
  { key: "trampoline", title: "Low trampoline", trait: "trampoline", choice: "low", href: "/rankings/best-control-padel-rackets" },
  { key: "beginner", title: "Best for beginners", trait: "level", choice: "beginner", href: "/rackets?level=Beginner" },
  { key: "soft", title: "Softest feel", trait: "feel", choice: "soft", href: "/rackets?feel=Soft" },
];
/** PickleballRecs' lists, same rules (plans/PICKLEBALL-THREAD-PLAN.md): Most spin takes padel's Best at the net (no
 *  Maneuverable group here), then the waiting lists. */
const PICKLEBALL_CATS: PickCat[] = [
  { key: "sweet", title: "Biggest sweet spot", trait: "sweet_spot", choice: "big", href: "/rankings/best-pickleball-paddles" },
  { key: "arm", title: "Most arm friendly", trait: "arm", choice: "very", href: "/rankings/best-pickleball-paddles-for-tennis-elbow" },
  { key: "control", title: "Most control", trait: "plays_like", choice: "control", href: "/rankings/best-control-pickleball-paddles" },
  { key: "power", title: "Most power", trait: "plays_like", choice: "power", href: "/rankings/best-power-pickleball-paddles" },
  { key: "spin", title: "Most spin", trait: "spin", choice: "lots", href: "/rankings/best-spin-pickleball-paddles" },
  { key: "intermediate", title: "Best for intermediate", trait: "level", choice: "intermediate", href: "/paddles?level=Intermediate" },
  { key: "beginner", title: "Best for beginners", trait: "level", choice: "beginner", href: "/rankings/best-pickleball-paddles-for-beginners" },
  { key: "soft", title: "Softest feel", trait: "feel", choice: "soft", href: "/paddles?feel=Soft" },
  { key: "pop", title: "Most pop", trait: "pop", choice: "high", href: "/rankings/best-power-pickleball-paddles" },
];
/** SkinRecs' lists (its "How people vote them" mock), linking to its live rankings and type pages. */
const SKIN_CATS: PickCat[] = [
  { key: "gentle", title: "Gentlest", trait: "irritation", choice: "none", href: "/rankings/best-skincare-for-sensitive-skin" },
  { key: "dry", title: "Best for dry skin", trait: "skin_type", choice: "dry", href: "/rankings/best-skincare-for-dry-skin" },
  { key: "oily", title: "Best for oily skin", trait: "skin_type", choice: "oily", href: "/rankings/best-skincare-for-oily-skin" },
  { key: "rich", title: "Richest texture", trait: "texture", choice: "rich", href: "/moisturizers" },
  { key: "light", title: "Lightest texture", trait: "texture", choice: "light", href: "/moisturizers" },
  { key: "dewy", title: "Most dewy finish", trait: "finish", choice: "dewy", href: "/moisturizers" },
  { key: "matte", title: "Most matte finish", trait: "finish", choice: "matte", href: "/sunscreens" },
  { key: "makeup", title: "Best under makeup", trait: "makeup", choice: "fine", href: "/sunscreens" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-face-moisturizers" },
];
/** DiscGolfRecs' lists (its "How throwers vote them" mock), linking to its live rankings and the Thread-only ones. Most
 *  distance has no vote group, so it counts the throwers behind the review trait score, as padel's Best in defence. */
const DISCGOLF_CATS: PickCat[] = [
  { key: "straight", title: "Straightest flight", trait: "stability", choice: "stable", href: "/rankings/best-disc-golf-midrange-discs" },
  { key: "slow", title: "Best for slow arms", trait: "arm_speed", choice: "any", href: "/rankings/best-disc-golf-discs-for-slow-arms" },
  { key: "beginner", title: "Best for beginners", trait: "level", choice: "beginner", href: "/rankings/best-disc-golf-discs-for-beginners" },
  { key: "distance", title: "Most distance", trait: "", choice: "", score: "distance", href: "/rankings/best-disc-golf-distance-drivers" },
  { key: "wind", title: "Best in the wind", trait: "wind", choice: "holds", href: "/rankings/best-disc-golf-fairway-drivers" },
  { key: "grip", title: "Most grip", trait: "grip", choice: "great", href: "/rankings/best-disc-golf-putters" },
  { key: "glide", title: "Most glide", trait: "glide", choice: "lots", href: "/rankings/best-disc-golf-fairway-drivers" },
  { key: "forehand", title: "Best for forehands", trait: "throw", choice: "forehand", href: "/rankings/best-disc-golf-discs" },
  { key: "durable", title: "Most durable", trait: "durability", choice: "holds_up", href: "/rankings/best-disc-golf-discs" },
];
/** AudioRecs' lists (its "How listeners vote them" mock: noise cancelling, comfortable, detailed, value, calls, bass). Best
 *  bass has no vote group (Sound is warm / balanced / bright), so Warmest sound stands in; then the waiting lists. */
const AUDIO_CATS: PickCat[] = [
  { key: "anc", title: "Best noise cancelling", trait: "anc", choice: "excellent", href: "/rankings/best-noise-cancelling-headphones" },
  { key: "comfort", title: "Most comfortable", trait: "comfort", choice: "all_day", href: "/rankings/best-headphones" },
  { key: "detail", title: "Most detailed", trait: "detail", choice: "lots", href: "/rankings/best-iems" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-headphones-overall" },
  { key: "calls", title: "Best for calls", trait: "calls", choice: "clear", href: "/rankings/best-headphones-for-the-office" },
  { key: "warm", title: "Warmest sound", trait: "sound", choice: "warm", href: "/rankings/best-headphones-overall" },
  { key: "stage", title: "Widest soundstage", trait: "soundstage", choice: "wide", href: "/rankings/best-open-back-headphones" },
  { key: "battery", title: "Longest battery", trait: "battery", choice: "lasts_days", href: "/rankings/best-wireless-earbuds" },
  { key: "commute", title: "Best for the commute", trait: "best_for", choice: "commute", href: "/rankings/best-headphones-for-commuting" },
];
/** SimRacingRecs' lists (its "How racers vote them" mock), linking to its live rankings by gear type. */
const SIMRACING_CATS: PickCat[] = [
  { key: "detail", title: "Most detailed feedback", trait: "detail", choice: "sharp", href: "/rankings/best-force-feedback-sim-racing-wheelbases" },
  { key: "torque", title: "Most torque", trait: "torque", choice: "plenty", href: "/rankings/best-sim-racing-wheelbases" },
  { key: "brake", title: "Best brake feel", trait: "brake_feel", choice: "realistic", href: "/rankings/best-sim-racing-pedals" },
  { key: "flex", title: "Least flex", trait: "flex", choice: "none", href: "/rankings/best-sim-racing-cockpits" },
  { key: "beginner", title: "Best for beginners", trait: "level", choice: "beginner", href: "/rankings/best-sim-racing-gear-for-beginners" },
  { key: "quiet", title: "Quietest", trait: "noise", choice: "quiet", href: "/rankings/best-sim-racing-wheelbases" },
  { key: "desk", title: "Most desk friendly", trait: "desk", choice: "very", href: "/rankings/best-sim-racing-wheelbases" },
  { key: "grip", title: "Best grip", trait: "grip", choice: "great", href: "/rankings/best-sim-racing-wheels" },
  { key: "durable", title: "Most durable", trait: "durability", choice: "holds_up", href: "/rankings/best-sim-racing-gear" },
];
/** TennisRecs' lists, linking to its live rankings. */
const TENNIS_CATS: PickCat[] = [
  { key: "sweet", title: "Biggest sweet spot", trait: "sweet_spot", choice: "big", href: "/rankings/best-tennis-rackets" },
  { key: "arm", title: "Most arm friendly", trait: "arm", choice: "very", href: "/rankings/best-arm-friendly-tennis-rackets" },
  { key: "control", title: "Most control", trait: "plays_like", choice: "control", href: "/rankings/best-control-tennis-rackets" },
  { key: "power", title: "Most power", trait: "plays_like", choice: "power", href: "/rankings/best-power-tennis-rackets" },
  { key: "spin", title: "Most spin", trait: "spin", choice: "lots", href: "/rankings/best-spin-tennis-rackets" },
  { key: "intermediate", title: "Best for intermediate", trait: "level", choice: "intermediate", href: "/rackets?level=Intermediate" },
  { key: "stable", title: "Most stable", trait: "stability", choice: "very", href: "/rankings/best-control-tennis-rackets" },
  { key: "net", title: "Quickest at the net", trait: "maneuver", choice: "very", href: "/rankings/best-tennis-rackets" },
  { key: "beginner", title: "Best for beginners", trait: "level", choice: "beginner", href: "/rackets?level=Beginner" },
];
/** LaptopRecs' lists ("How owners vote them"), linking to its live rankings and type pages. */
const LAPTOP_CATS: PickCat[] = [
  { key: "battery", title: "Best battery life", trait: "battery", choice: "all_day", href: "/rankings/best-battery-life-laptops" },
  { key: "cool", title: "Coolest and quietest", trait: "thermals", choice: "cool", href: "/rankings/best-ultrabooks" },
  { key: "screen", title: "Best screen", trait: "screen", choice: "great", href: "/rankings/best-creator-laptops" },
  { key: "keyboard", title: "Best keyboard", trait: "keyboard", choice: "great", href: "/rankings/best-business-laptops" },
  { key: "carry", title: "Easiest to carry", trait: "portability", choice: "very", href: "/rankings/best-ultrabooks" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-budget-laptops" },
  { key: "fast", title: "Fastest", trait: "performance", choice: "fast", href: "/rankings/best-gaming-laptops" },
  { key: "build", title: "Best build", trait: "build", choice: "solid", href: "/rankings/best-business-laptops" },
];
/** CoffeeRecs' lists ("How owners vote them"), linking to its live rankings. */
const COFFEE_CATS: PickCat[] = [
  { key: "taste", title: "Best taste", trait: "taste", choice: "great", href: "/rankings/best-coffee-gear" },
  { key: "easy", title: "Easiest to use", trait: "ease", choice: "easy", href: "/rankings/best-espresso-machines" },
  { key: "consistent", title: "Most consistent", trait: "consistency", choice: "very", href: "/rankings/best-coffee-grinders" },
  { key: "build", title: "Best build", trait: "build", choice: "solid", href: "/rankings/best-espresso-machines" },
  { key: "quiet", title: "Quietest", trait: "noise", choice: "quiet", href: "/rankings/best-coffee-grinders" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-budget-coffee-gear" },
];
/** MonitorRecs' lists ("How owners vote them"), linking to its rankings. */
const MONITOR_CATS: PickCat[] = [
  { key: "picture", title: "Best picture", trait: "picture", choice: "great", href: "/rankings/best-oled-monitors" },
  { key: "text", title: "Sharpest text", trait: "text", choice: "sharp", href: "/rankings/best-productivity-monitors" },
  { key: "gaming", title: "Best for gaming", trait: "best_for", choice: "gaming", href: "/rankings/best-gaming-monitors" },
  { key: "motion", title: "Smoothest motion", trait: "motion", choice: "smooth", href: "/rankings/best-gaming-monitors" },
  { key: "build", title: "Best build", trait: "build", choice: "solid", href: "/rankings/best-monitors" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-budget-monitors" },
];
/** ClimbingRecs' lists ("How climbers vote them"), linking to its rankings. */
const CLIMBING_CATS: PickCat[] = [
  { key: "performance", title: "Best performance", trait: "performance", choice: "great", href: "/rankings/best-climbing-shoes" },
  { key: "comfort", title: "Most comfortable", trait: "comfort", choice: "comfy", href: "/rankings/best-comfortable-climbing-shoes" },
  { key: "boulder", title: "Best for bouldering", trait: "best_for", choice: "boulder", href: "/rankings/best-crash-pads" },
  { key: "sport", title: "Best for sport", trait: "best_for", choice: "sport", href: "/rankings/best-belay-devices" },
  { key: "durability", title: "Most durable", trait: "durability", choice: "lasts", href: "/rankings/best-climbing-harnesses" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-budget-climbing-gear" },
];
/** CameraRecs' lists ("How photographers vote them"), linking to its rankings. */
const CAMERA_CATS: PickCat[] = [
  { key: "image", title: "Best image quality", trait: "image", choice: "great", href: "/rankings/best-full-frame-cameras" },
  { key: "af", title: "Most reliable autofocus", trait: "af", choice: "reliable", href: "/rankings/best-mirrorless-cameras" },
  { key: "travel", title: "Best for travel", trait: "best_for", choice: "travel", href: "/rankings/best-compact-cameras" },
  { key: "video", title: "Best for video", trait: "video", choice: "great", href: "/rankings/best-vlogging-cameras" },
  { key: "handling", title: "Best handling", trait: "handling", choice: "great", href: "/rankings/best-mirrorless-cameras" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-budget-cameras" },
];
/** SleepRecs' lists ("How sleepers vote them"), linking to its rankings. */
const SLEEP_CATS: PickCat[] = [
  { key: "comfort", title: "Most comfortable", trait: "comfort", choice: "great", href: "/rankings/best-mattresses" },
  { key: "side", title: "Best for side sleepers", trait: "best_for", choice: "side", href: "/rankings/best-mattresses" },
  { key: "back", title: "Best for back sleepers", trait: "best_for", choice: "back", href: "/rankings/best-mattresses" },
  { key: "cool", title: "Sleeps coolest", trait: "temperature", choice: "cool", href: "/rankings/best-bed-cooling-systems" },
  { key: "lasts", title: "Holds up best", trait: "durability", choice: "lasts", href: "/rankings/best-mattresses" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-sleep-gear" },
];
/** FragranceRecs' lists ("How wearers vote them"), linking to its rankings. */
const FRAGRANCE_CATS: PickCat[] = [
  { key: "lasting", title: "Longest lasting", trait: "longevity", choice: "long", href: "/rankings/longest-lasting-fragrances" },
  { key: "projection", title: "Strongest projection", trait: "projection", choice: "strong", href: "/rankings/best-fragrances" },
  { key: "daily", title: "Best for every day", trait: "best_for", choice: "daily", href: "/rankings/best-office-fragrances" },
  { key: "date", title: "Best for date night", trait: "best_for", choice: "date", href: "/rankings/best-compliment-getter-fragrances" },
  { key: "compliments", title: "Most compliments", trait: "compliments", choice: "lots", href: "/rankings/best-compliment-getter-fragrances" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-value-fragrances" },
];
/** KeyboardRecs' lists ("How owners vote them"), linking to its rankings. */
const KEYBOARD_CATS: PickCat[] = [
  { key: "feel", title: "Best typing feel", trait: "feel", choice: "great", href: "/rankings/best-keyboards" },
  { key: "sound", title: "Best sound", trait: "sound", choice: "great", href: "/rankings/best-mechanical-keyboards" },
  { key: "gaming", title: "Best for gaming", trait: "best_for", choice: "gaming", href: "/rankings/best-rapid-trigger-keyboards" },
  { key: "build", title: "Best build", trait: "build", choice: "solid", href: "/rankings/best-keyboards" },
  { key: "software", title: "Best software", trait: "software", choice: "great", href: "/rankings/best-rapid-trigger-keyboards" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-keyboards" },
];
/** RunningRecs' lists ("How runners vote them"), linking to its live rankings. */
const RUNNING_CATS: PickCat[] = [
  { key: "cushion", title: "Most cushioned", trait: "cushion", choice: "plush", href: "/rankings/best-max-cushion-running-shoes" },
  { key: "bounce", title: "Most bounce", trait: "bounce", choice: "lots", href: "/rankings/best-tempo-running-shoes" },
  { key: "stable", title: "Most stable", trait: "stability", choice: "very", href: "/rankings/best-running-shoes" },
  { key: "sizing", title: "True to size", trait: "sizing", choice: "true", href: "/rankings/best-running-shoes" },
  { key: "lasts", title: "Longest lasting", trait: "durability", choice: "lasts", href: "/rankings/best-daily-trainers" },
  { key: "value", title: "Best value", trait: "value", choice: "worth_it", href: "/rankings/best-running-shoes" },
];
export const pickCatsFor = (nicheId: string) => nicheId === "running" ? RUNNING_CATS : nicheId === "keyboard" ? KEYBOARD_CATS : nicheId === "monitor" ? MONITOR_CATS : nicheId === "camera" ? CAMERA_CATS : nicheId === "sleep" ? SLEEP_CATS : nicheId === "fragrance" ? FRAGRANCE_CATS : nicheId === "climbing" ? CLIMBING_CATS : nicheId === "coffee" ? COFFEE_CATS : nicheId === "laptop" ? LAPTOP_CATS : nicheId === "pickleball" ? PICKLEBALL_CATS : nicheId === "skin" ? SKIN_CATS
  : nicheId === "discgolf" ? DISCGOLF_CATS : nicheId === "audio" ? AUDIO_CATS : nicheId === "simracing" ? SIMRACING_CATS : nicheId === "tennis" ? TENNIS_CATS : PADEL_CATS;
/** The running site's lists. */
export const PICK_CATS = pickCatsFor(niche.id);
/** How many lists the grid shows (3 columns × 2 rows). */
export const SHOWN = 6;
export const MIN_OPINIONS = 10, MIN_BACKERS = 5, PER_LIST = 3, MAX_FIRSTS = 2;

/** `counts` and `totals` are per list key: the pick's backers, and everything said and voted on that list's group. */
export type PickRacket = { id: string; name: string; family: string; counts: Record<string, number>; totals: Record<string, number> };
export type PickRow = { id: string; name: string; n: number; share: number };
export type PickList = { cat: PickCat; rows: PickRow[] };

export function topPicks(rackets: PickRacket[], cats: PickCat[] = PICK_CATS): PickList[] {
  // Every qualified racket per list, most backers first (ties: the higher share), one version per model.
  const ranked = cats.map(cat => {
    const seen = new Set<string>();
    const all = rackets.filter(r => (r.totals[cat.key] ?? 0) >= MIN_OPINIONS && (r.counts[cat.key] ?? 0) >= MIN_BACKERS)
      .map(r => ({ id: r.id, name: r.name, family: r.family, n: r.counts[cat.key], share: r.counts[cat.key] / Math.max(r.totals[cat.key], r.counts[cat.key]) }))
      .sort((a, b) => b.n - a.n || b.share - a.share || a.name.localeCompare(b.name))
      .filter(r => !seen.has(r.family) && !!seen.add(r.family));
    return { cat, all };
  }).filter(l => l.all.length >= PER_LIST).slice(0, SHOWN); // the first six that qualify; spreading only counts those
  // Spread the #1 spots: a racket first in more than MAX_FIRSTS lists keeps its biggest ones (by count) and leaves the
  // others (or, where that would leave fewer than 3, swaps with the runner-up). Repeats until no racket holds too many.
  for (let guard = 0; guard < 20; guard++) {
    const firsts = new Map<string, number[]>();
    ranked.forEach((l, i) => { const top = l.all[0]; if (top) firsts.set(top.id, [...(firsts.get(top.id) ?? []), i]); });
    const over = [...firsts].find(([, idx]) => idx.length > MAX_FIRSTS);
    if (!over) break;
    const [, idx] = over;
    const keep = new Set([...idx].sort((a, b) => ranked[b].all[0].n - ranked[a].all[0].n || ranked[b].all[0].share - ranked[a].all[0].share).slice(0, MAX_FIRSTS));
    for (const i of idx) if (!keep.has(i) && ranked[i].all.length > 1) {
      const [a, b, ...rest] = ranked[i].all;
      ranked[i].all = ranked[i].all.length > PER_LIST ? [b, ...rest] : [b, a, ...rest];
    }
    if (idx.every(i => keep.has(i) || ranked[i].all.length < 2)) break;
  }
  return ranked.map(({ cat, all }) => ({ cat, rows: all.slice(0, PER_LIST).map(({ id, name, n, share }) => ({ id, name, n, share })) }));
}
