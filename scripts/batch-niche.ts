// The niche words for the Batch API writers (scripts/batch-write.ts cards, scripts/batch-pages.ts page text). PickleballRecs is
// the default and keeps the exact wording the paddle runs used; SkinRecs (2026-11-26) gets its own attribute names (the creator
// page's SKIN_ATTRS, lib/thread/creators.ts), "people" for Reddit and forum posters, and the formula / SPF / size rules from
// the skin source packs (SKIN1004 and Supergoop are known traps).
import { niche } from "../lib/niche";

export type BatchNiche = {
  /** Reddit and forum people: "players" on the sports sites, "people" on SkinRecs. */ people: string; person: string;
  attrs: readonly string[]; attrHelp: string;
  /** The writer's "not the exact product" bullet. */ exactRule: string;
  /** The shorthand and spelling copy rules. */ shorthand: string; spelling: string;
  version: string; measured: string; summary: string; summaryMore: string; keyPointExample: string;
  /** What the Reddit box's second paragraph covers. */ redditSecond: string;
  /** Extra card field: the reviewer's own skin type, when they state it. */ skinType: boolean;
  /** Words that never count as a creator's name in the code check. */ nameStop: RegExp;
  /** Extra writer rules for the site (AudioRecs: shop reviewers kept, multi-product videos, disclosures). */ writerExtra?: string;
  /** What counts as hands-on testing in a shop or retailer article. */ testing?: string;
};

const PICKLEBALL: BatchNiche = {
  people: "players", person: "player",
  attrs: ["power", "control", "spin", "pop", "forgiveness", "comfort", "durability", "value"],
  attrHelp: "Names: power, control, spin, pop, forgiveness (sweet spot), comfort (feel, vibration, arm), durability, value.",
  exactRule: "Shape (elongated, hybrid, widebody, standard), thickness (14mm, 16mm), face, edition and generation all matter; a sibling shape, thickness or generation is a different paddle. Keep it only if the source itself names or clearly shows this exact model; never infer the shape or thickness.",
  shorthand: `Name another product only by its exact model and edition, so readers (and the site's product links) know which one. Reviewers often use shorthand ("the Hard", "the Control", "the Vertex", "the Viper", "the Pro", "the 16mm"): resolve it to the exact model from context. Same family first (in a Metalbone 3.5 2026 review, "the Hard" is the Adidas Metalbone HRD+ 3.5 2026); otherwise the model current at the source's date ("the Vertex" in a late-2025 video is the Bullpadel Vertex 05 2026); use any extra hint in the source (edition, colour, player). Write the full name ("Babolat Technical Viper 2026"), never the line or brand alone. Only when it stays ambiguous, leave the comparison unnamed or describe the feel instead ("sits between soft and firm"). (Owner 2026-11-24.)`,
  spelling: `Spell every product name exactly as the site catalog does. Transcripts often mishear names (Fenix as "Phoenix", AT10 as "AT", Xplo as "Explo", Vertex as "Vortex"); correct them to the catalog spelling, and if a name cannot be pinned down, write "another paddle". (Owner 2026-11-24.)`,
  version: `the shape/thickness/edition the source covers, as stated (e.g. "Widebody, 16mm"), or null.`,
  measured: "only numbers the source states for this paddle (swing weight, twist weight, static weight, RPM, mph, balance point; never a price), as {name, value} with the unit in value.",
  summary: "what they tested and how (drills, matches, hours, weeks, comparisons, pre-production unit), concrete findings (power, control, spin, pop, sweet spot, feel, weight, durability or grit wear) with the source's own numbers, and who they say it suits and who it doesn't.",
  summaryMore: "comparisons, long-term notes, setup tips like lead tape or grip",
  keyPointExample: "Best defensive paddle in the line this year.",
  redditSecond: "durability, weight, comparisons and complaints",
  skinType: false,
  nameStop: /^(pickleball|pickle|paddle|paddles|padel|racket|rackets|review|reviews)$/i,
};

const SKIN: BatchNiche = {
  people: "people", person: "person",
  attrs: ["hydration", "texture", "finish", "absorption", "irritation", "results", "scent", "white_cast", "sun_protection", "adhesion", "packaging", "value"],
  attrHelp: "Names: hydration, texture (how it feels to apply), finish (dewy, matte, natural; rate how well it suits the reviewer), absorption (how fast it sinks in), irritation (Excellent = no stinging, burning or breakouts at all; Weak = it irritated or broke them out), results (visible change over the time they used it), scent (Excellent = pleasant or none), white_cast (sunscreens only; Excellent = no cast), sun_protection (sunscreens only, only when they discuss it: burns, SPF claims, reapplying), adhesion (stays on through sweat, water or the day), packaging, value.",
  exactRule: "Formula, strength, SPF, tint, variant, size line and region all matter: SPF 30 is not SPF 50, 2% is not 7%, tinted is not untinted, Mineral is not chemical, Lotion is not Cream, the AM lotion is not the PM lotion, an eye cream is not the face cream of the same line, COSRX Snail 96 Essence is not Snail 92 Cream, SKIN1004 Hyalu-Cica Water-Fit is not Air-Fit, Supergoop Unseen SPF 50 is not the older Unseen SPF 40 or Glowscreen. A reformulated product is a different product: when the link finder notes or the source say the formula changed, keep only sources about the current formula (the notes give the cut-off). Keep a source only if it names or clearly shows this exact product; never infer the variant from the brand line alone.",
  shorthand: `Name another product only by its exact name and variant, so readers (and the site's product links) know which one. Reviewers often use shorthand ("the snail essence", "the CeraVe cream", "the Water Cream", "the Relief Sun", "the 2% BHA"): resolve it to the exact product from context (brand, texture, SPF, strength), and write the full name ("COSRX Advanced Snail 96 Mucin Power Essence", "Paula's Choice SKIN PERFECTING 2% BHA Liquid Exfoliant"), never the line or brand alone. Only when it stays ambiguous, leave the comparison unnamed or describe it instead ("a richer ceramide cream"). (Owner 2026-11-24.)`,
  spelling: `Spell every product and ingredient name exactly as the site catalog and the label do. Transcripts often mishear names (Cicaplast as "Sicaplast", SKIN1004 as "Skin 1004" or "Skin Ten Oh Four", Anthelios as "Antelios", niacinamide as "niacin amide", Tribioma as "Triobioma"); correct them, and if a name cannot be pinned down, write "another product". (Owner 2026-11-24.)`,
  version: `the formula, SPF, strength, tint or size the source covers, as stated (e.g. "SPF 50+ PA++++, Korean version", "untinted", "2%"), or null.`,
  measured: "only numbers the source states for this product (weeks or months of use, pH, SPF measured or claimed, percentage of an active, how much they apply; never a price), as {name, value} with the unit in value.",
  summary: "how they used it (how long, morning or night, which step of the routine, with what actives, their skin type and concerns), concrete findings (texture, hydration, finish, how it sits under makeup or sunscreen, stinging, breakouts, white cast, visible results) with the source's own numbers, and who they say it suits and who it doesn't.",
  summaryMore: "comparisons, long-term notes, layering and routine tips",
  keyPointExample: "Light gel hydration that sits well under sunscreen.",
  redditSecond: "irritation or breakouts, texture and finish, comparisons and complaints",
  skinType: true,
  nameStop: /^(skin|skincare|beauty|review|reviews|derm|dermatologist|official|channel)$/i,
};

/** AudioRecs (2026-11-28, wave 1 via Message Batches): the creator page's AUDIO_ATTRS (lib/thread/creators.ts), the exact
 *  model rules and the pilot's fixes (grok-share/jobs/audio-cards-write JOB.md / CHECK.md, in-house pilot of 59 cards). */
const AUDIO: BatchNiche = {
  people: "listeners", person: "listener",
  attrs: ["bass", "mids", "treble", "soundstage", "comfort", "anc", "build", "battery", "mic", "value"],
  attrHelp: "Names: bass, mids, treble, soundstage (and imaging), comfort, anc (noise cancelling, or passive isolation on wired pairs), build, battery (wireless only), mic (wireless only), value. Rate quality as the reviewer frames it: \"too much bass\" is Okay or Weak, not Great. \"Good bass\" is Good; Great and Excellent need clear stress (\"excellent\", \"best I've heard at this price\").",
  exactRule: "Generation, suffix and version all matter: HD 600 is not HD 650, HD 6XX, HD 660S or HD 580; Sundara is not Sundara Closed-Back; Aria 2 is not the first Aria or Aria Snow Edition; Zero:2 is not Salnotes Zero or Zero:Red; WH-1000XM6 is not XM5 or XM4 and not the WF-1000XM6 earbuds; AirPods Pro 3 is not AirPods Pro 2; QuietComfort Ultra Headphones (2nd Gen) is not the first generation; any Pro, X, II, MK2, BT, Closed, Studio, 2nd Gen suffix is a different product. An impedance version (DT 770 PRO 80 vs 250 ohm), a colour or a cable option is the same product: note it in version. Keep a source only if it names or clearly shows this exact model; never infer the generation from the line alone.",
  shorthand: `Name another product only by its exact model, so readers (and the site's product links) know which one. Reviewers use shorthand ("the 650", "the XM5", "the Aria", "the Sundara", "the QC Ultras"): resolve it from context, same line first, and write the full name ("Sennheiser HD 650", "Sony WH-1000XM5"), never the brand or line alone ("a Sennheiser", "the Moondrops"). Only when it stays ambiguous, leave the comparison unnamed or write "another headphone" / "another IEM". (Owner 2026-11-24.)`,
  spelling: `Spell every product and brand name exactly as the site catalog does. Captions mishear names ("Sandara" for Sundara, "XM six" for XM6, "Zero two" for Zero:2, "Crinicle" for Crinacle, "Hi-Fi Man" for HIFIMAN, "Beyer" for Beyerdynamic); correct them in the text, and if a name cannot be pinned down, write "another headphone" or "another IEM". Inside a quote keep the transcript exactly or pick another quote. (Owner 2026-11-24.)`,
  version: `the generation, revision, impedance or colour the source covers, as stated (e.g. "2020 revision", "80 ohm"), or null.`,
  measured: "only numbers the source states for its unit of this product (battery hours, ANC dB, weight in grams, impedance in ohms, sensitivity; never a price), as {name, value} with the unit in value.",
  summary: "how they listened (how long, sources, DAC or amp, tips or pads, what they compared it with), concrete findings on bass, mids, treble, soundstage and imaging, comfort and fit, build, and ANC, battery and mic where discussed, with the source's own numbers, and who they say it suits and who it doesn't.",
  summaryMore: "comparisons, EQ or tip and pad changes, long-term notes",
  keyPointExample: "Natural, neutral reference sound, light on sub bass.",
  redditSecond: "fit and comfort, build and cable problems, comparisons and complaints",
  skinType: false,
  nameStop: /^(audio|hifi|headphones?|headphone|iems?|earbuds?|review|reviews|sound|tech|official|channel|show|with|the|and|from|music)$/i,
  writerExtra: "Shop-owned review channels (a shop's own reviewer who really listens and gives opinions, e.g. headphones.com, Apos Audio, Linsoul) are KEPT; set disclosure to \"shop\". A unit sent by a shop for review is \"sent by a shop\", by the maker \"sent by the brand\"; affiliate links or discount codes in the description are disclosures too. Brand-owned channels are dropped. AI-voiced or re-upload channels with no real person listening are dropped. In a multi-product or \"vs\" video, keep only the claims about THIS product and set starts_at to where its part begins.",
  testing: "listening time, sources and amps used, measurements, or direct comparisons with other headphones",
};

const BY_NICHE: Record<string, BatchNiche> = { pickleball: PICKLEBALL, skin: SKIN, audio: AUDIO };
if (!BY_NICHE[niche.id]) throw new Error(`No batch profile for NICHE=${niche.id}: add one to scripts/batch-niche.ts (attribute names, exact-model rule, words) before a paid run.`);
export const B: BatchNiche = BY_NICHE[niche.id]!;
