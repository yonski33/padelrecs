// The community pages' words per site (owner 2026-12-03: the PickleballRecs community on the other Recs sites, SkinRecs
// first). PickleballRecs keeps its words exactly; SkinRecs says "product", "Uses it" and skin type, never "users" or
// "players" (its handoff README). Pure and small, so the browser bundles of the community pages can read it.
import type { ForumKind } from "./forum";
import { niche } from "../niche";

const PICKLEBALL = {
  /** One product, many, and the capitalised forms. */ item: "paddle", items: "paddles", Item: "Paddle", Items: "Paddles",
  /** The placeholder picture when a product has no photo. */ icon: "🏓",
  /** The hub's heading: "The <sport> <community>". */ sport: "pickleball",
  /** The hub's own heading when set (owner 2026-12-03: not the home's "The pickleball community"); null = "The <sport> community". */
  heroTitle: "Pickleball discussions" as string | null,
  heroSub: "Talk paddles, ask questions and share your experiences with fellow players.",
  /** The badge on a post by someone who owns the product, and the reply box's tick ("I play the Vatic Pro"). */ owns: "Plays it", ownsVerb: "I play the",
  /** The people word in "12 player opinions". */ opinion: "player opinion",
  pinTitle: "New here? Say hi and share what you play", pinSub: "Your level, your paddle, what you want to get better at",
  shareSub: "A quick review, a tip or a question. Tag the paddle so players who own it can find it.",
  newSub: "Ask a question, share a tip, review your paddle or show your bag.",
  bodyHint: "Say your level and what you play, then the details: what you tried, what you noticed, what you want to know.",
  goodPosts: ["A clear title people can answer", "Your level and the paddle you play now", "What you tried and what happened"],
  rules: ["Say your level and what you play", "Tag the paddle you’re talking about", "No brand reps posting as players", "Be kind to beginners"],
  perks: ["Your name is yours: nobody else can post as you", "A small member mark on your posts and replies", "Your level and how you play on your profile"],
  /** The member profile: the side card, the level and side rows. */ bag: "In the bag", levelRow: "Level", sideRow: "Plays",
  /** The hub's first post for newcomers. */ hiTitle: "Hi! New here",
  /** The product page (community focus): the "I own it" button and its toast, the people word, the sections' words. */
  ownBtn: "✓ I play this paddle", ownOn: "✓ You play this paddle", ownToast: "Added. Your posts here show a “Plays it” badge.",
  person: "player", people: "players", ownsLine: ["here plays this paddle", "here play this paddle"] as [string, string],
  opinions: "player opinions", sayTitle: "What players say", tldrTitle: "TL;DR from player posts", usedQ: "Played it? How was it overall?",
  voteToast: "Vote counted. Now tap how it plays below.", traitsFoot: "Tap the options that match how it plays for you. Your votes update these counts.",
  /** "how the <short> plays for you": the discussion box's prompt. */ worksVerb: "plays",
  alsoTitle: "Players also compare", alsoSub: "Similar paddles players look at", affiliate: "Affiliate links. A commission never changes what players say.",
  /** The shape pill: "Elongated shape" on pickleball. */ shapeWord: " shape",
  /** A long comma list in the specs (SkinRecs' key ingredients, owner 2026-12-03) as a full-width row of chips under the boxes. */ listSpecs: false,
  /** Flair words (Deal is a filter only). */
  flair: { question: "Question", review: "Player review", tip: "Tip", bag: "My bag", deal: "Deal", discussion: "Discussion" } as Record<ForumKind, string>,
  /** A title's example per flair, on the new-post page. */
  hint: { question: "e.g. First paddle for a 3.0 under $150?", review: "e.g. Coral Pro after three months: soft hands, some dead spots",
    tip: "e.g. Lead tape at 3 and 9 fixed the twist", bag: "e.g. My bag after a year of trying everything", deal: "e.g. First paddle for a 3.0 under $150?",
    discussion: "e.g. Is thermoformed worth it for a 3.5?" } as Record<ForumKind, string>,
};
type Words = typeof PICKLEBALL;
const SITES: Record<string, Words> = {
  pickleball: PICKLEBALL,
  skin: { ...PICKLEBALL, heroTitle: "Skincare discussions", item: "product", items: "products", Item: "Product", Items: "Products", icon: "🧴", sport: "skincare",
    heroSub: "Talk products, ask questions and share your routines and experiences with others.",
    owns: "Uses it", ownsVerb: "I use the", opinion: "opinion",
    pinTitle: "New here? Say hi and share your routine", pinSub: "Your skin type, what you use, what you want to fix",
    shareSub: "A quick review, a tip or a question. Tag the product so people who use it can find it.",
    newSub: "Ask a question, share a tip, review a product or show your routine.",
    bodyHint: "Say your skin type and what you use, then the details: what you tried, what you noticed, what you want to know.",
    goodPosts: ["A clear title people can answer", "Your skin type and what you use now", "What you tried, for how long, and what happened"],
    rules: ["Say your skin type and what you use", "Tag the product you’re talking about", "No brand reps posting as customers", "Be kind: every skin is different"],
    perks: ["Your name is yours: nobody else can post as you", "A small member mark on your posts and replies", "Your skin type and main concern on your profile"],
    bag: "In the routine", levelRow: "Skin type", sideRow: "Main concern",
    ownBtn: "✓ I use this", ownOn: "✓ You use this", ownToast: "Added. Your posts here show a “Uses it” badge.",
    person: "person", people: "people", ownsLine: ["here uses this", "here use this"] as [string, string],
    opinions: "opinions", sayTitle: "What people say", tldrTitle: "TL;DR from skincare posts", usedQ: "Used it? How was it overall?",
    voteToast: "Vote counted. Now tap how it works for you below.", traitsFoot: "Tap the options that match how it works for you. Your votes update these counts.",
    worksVerb: "works", alsoTitle: "Also compared", alsoSub: "Similar products people look at", affiliate: "Affiliate links. A commission never changes what people say.",
    shapeWord: "", listSpecs: true,
    flair: { question: "Question", review: "Review", tip: "Tip", bag: "My routine", deal: "Deal", discussion: "Discussion" },
    hint: { question: "e.g. Gentle cleanser for oily, acne-prone skin?", review: "e.g. CeraVe PM lotion after two months: calmer, less tight",
      tip: "e.g. Retinol every other night stopped the peeling", bag: "e.g. My morning routine for dry, sensitive skin", deal: "e.g. Gentle cleanser for oily, acne-prone skin?",
      discussion: "e.g. Is double cleansing worth it for normal skin?" } },
  // DiscGolfRecs (owner 2026-12-03): discs, "Throws it", the bag is a real disc golf bag.
  discgolf: { ...PICKLEBALL, heroTitle: "Disc golf discussions", item: "disc", items: "discs", Item: "Disc", Items: "Discs", icon: "🥏", sport: "disc golf",
    heroSub: "Talk discs, ask questions and share your bag and experiences with fellow players.",
    owns: "Throws it", ownsVerb: "I throw the",
    pinTitle: "New here? Say hi and share what you throw", pinSub: "Your level, your bag, what you want to get better at",
    shareSub: "A quick review, a tip or a question. Tag the disc so players who throw it can find it.",
    newSub: "Ask a question, share a tip, review a disc or show your bag.",
    bodyHint: "Say your level and what you throw, then the details: what you tried, what you noticed, what you want to know.",
    goodPosts: ["A clear title people can answer", "Your level, your arm speed and the disc you throw", "What you tried and what happened"],
    rules: ["Say your level and what you throw", "Tag the disc you’re talking about", "No brand reps posting as players", "Be kind to beginners"],
    perks: ["Your name is yours: nobody else can post as you", "A small member mark on your posts and replies", "Your level and how you throw on your profile"],
    sideRow: "Throws",
    ownBtn: "✓ I throw this disc", ownOn: "✓ You throw this disc", ownToast: "Added. Your posts here show a “Throws it” badge.",
    ownsLine: ["here throws this disc", "here throw this disc"] as [string, string],
    voteToast: "Vote counted. Now tap how it flies below.", traitsFoot: "Tap the options that match how it flies for you. Your votes update these counts.",
    worksVerb: "flies", alsoSub: "Similar discs players look at", shapeWord: "",
    flair: { question: "Question", review: "Player review", tip: "Tip", bag: "My bag", deal: "Deal", discussion: "Discussion" },
    hint: { question: "e.g. First driver for a 250 ft arm?", review: "e.g. Buzzz after a season: straight, easy, a little fade",
      tip: "e.g. Hyzer flip a flippy fairway for dead straight lines", bag: "e.g. My 12-disc bag after two years", deal: "e.g. First driver for a 250 ft arm?",
      discussion: "e.g. Is premium plastic worth it for putters?" } },
};
export const CW: Words = SITES[niche.id] ?? PICKLEBALL;
