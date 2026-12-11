// Selloza Sanitaryware catalogue — taken from "Selloza Brochure" (Design Edition 2027) and the
// product photo folder. Single source of truth for:
//   • scripts/catalogue/build-images.mts  → public/catalogue/products/<slug>/*.webp
//   • scripts/catalogue/build-models.mts  → public/catalogue/models/<slug>.glb
//   • prisma/seed.ts + scripts/catalogue/sync.ts → database rows
//
// Bump CATALOGUE_VERSION whenever this file changes and the live database must be re-imported
// (sync replaces ALL products + categories once per version; admin edits are kept otherwise).
export const CATALOGUE_VERSION = 1;

// ---------- types ----------

export type Box = [x0: number, y0: number, x1: number, y1: number];

/** Where a product's images come from. Boxes are in brochure page units (935 × 1322 per page). */
export type ImageSource = {
  /** Transparent product cut-out, relative to the product photo folder. */
  cutout?: string;
  /** Brochure page (1-based) holding the product photo / technical drawing. */
  page?: number;
  photo?: Box;
  drawing?: Box;
  /** Photo is a cut-out on a white page background (colour collection, accessories). */
  photoOnWhite?: boolean;
};

export type ModelSpec =
  | { kind: "onepiece"; style: "square" | "round" | "soft" }
  | { kind: "wallhung"; style: "square" | "round" }
  | { kind: "ewc"; trap: "S" | "P" }
  | { kind: "basin"; mount: "wall" | "top" | "pedestal" | "integrated"; shape: "rect" | "soft" | "oval" | "round" | "corner"; tap?: boolean }
  | { kind: "urinal"; style: "flat" | "round" }
  | { kind: "pan" }
  | { kind: "tank"; style: 1 | 2 | 3 }
  | { kind: "fitting" }
  | { kind: "trap"; type: "P" | "S" }
  | { kind: "set" };

export type CatalogueCategory = {
  slug: string;
  name: string;
  description: string;
  seoKeywords: string;
  /** Product whose cover is used as the category image. */
  coverFrom: string;
};

export type CatalogueProduct = {
  slug: string;
  name: string;
  category: string;
  /** Washdown / Syphonic etc., shown next to the name in the brochure. */
  type?: string;
  tagline: string;
  /** [length/width, depth, height] in mm as printed in the brochure. */
  mm?: [number, number, number];
  inch?: string;
  outlet?: string;
  flushTech?: string;
  capacity?: string;
  isNew?: boolean;
  isFeatured?: boolean;
  /** Feature keys, see FEATURES. */
  features: FeatureKey[];
  colours?: { name: string; hex: string; hex2?: string }[];
  /** Extra sentence(s) appended to the generated description. */
  note?: string;
  images: ImageSource;
  model: ModelSpec;
  /** Colour of the 3D model body (and optional second colour for seat / accents). */
  modelColor?: string;
  modelColor2?: string;
};

// ---------- feature copy (wording follows the brochure) ----------

export const FEATURES = {
  syphonic: { title: "Syphonic flushing", description: "Creates a controlled vacuum effect that delivers deep, consistent cleaning with minimal noise." },
  washdown: { title: "Washdown flushing", description: "Uses natural water force to clear the bowl smoothly and effectively." },
  rimless: { title: "Rimless design", description: "An open, rimless bowl with no hidden edge — easy to clean, hygienic and anti-bacterial." },
  tornado: { title: "Tornado flush", description: "A swirling flush that rinses the whole bowl surface." },
  dualFlush: { title: "Dual flush", description: "An efficient dual-flush system ensures optimal water usage without compromising performance." },
  waterSaving: { title: "Water saving", description: "Engineered to use less water on every flush." },
  softClose: { title: "Soft close seat", description: "The soft close mechanism enhances comfort while preventing impact and wear." },
  quickRelease: { title: "Quick release seat", description: "The seat lifts off effortlessly for thorough cleaning and better hygiene." },
  antiBacterial: { title: "Anti-bacterial", description: "A smooth, hygienic glaze that helps keep bacteria at bay." },
  inbuiltJet: { title: "Inbuilt jet (optional)", description: "Available with an inbuilt health-faucet jet on request." },
  backToWall: { title: "Back-to-wall", description: "A seamless, integrated look that simplifies cleaning around the closet." },
  vitreous: { title: "Vitreous ceramic", description: "High-grade vitreous ceramic and premium glaze for lasting durability, clarity and surface brilliance." },
  warranty: { title: "10-year warranty", description: "Ten-year warranty on vitreous ceramic components against manufacturing defects." },
  thinRim: { title: "Thin rim design", description: "A slim, precise rim for a light, contemporary look on the counter." },
  wallMount: { title: "Wall mounted", description: "Fixed to the wall to keep the floor clear and easy to clean." },
  compact: { title: "Compact design", description: "Space-efficient proportions for smaller washrooms." },
  glossy: { title: "Glossy colour glaze", description: "Deep, glossy colour fired into the ceramic glaze." },
  easyInstall: { title: "Easy to install", description: "Standard fittings and fixings for quick installation." },
} as const;
export type FeatureKey = keyof typeof FEATURES;

// Common feature sets
const WC_BASE: FeatureKey[] = ["dualFlush", "waterSaving", "softClose", "antiBacterial"];
const BASIN_BASE: FeatureKey[] = ["vitreous", "antiBacterial", "warranty"];

// ---------- brochure layout helpers (page units: 935 × 1322) ----------

/** Pages with two products stacked (photo right, drawing left). */
const two = (page: number, slot: 0 | 1, cutout?: string): ImageSource => ({
  cutout,
  page,
  photo: [457, 182 + slot * 568, 868, 631 + slot * 568],
  drawing: [52, 392 + slot * 568, 448, 648 + slot * 568],
});
/** Pages with three products stacked. */
const three = (page: number, slot: 0 | 1 | 2, cutout?: string): ImageSource => ({
  cutout,
  page,
  photo: [524, 182 + slot * 364, 868, 471 + slot * 364],
  drawing: [52, 342 + slot * 364, 448, 486 + slot * 364],
});
/** Pages with a wide photo on top of the name + drawing. */
const wide = (page: number, slot: 0 | 1, cutout?: string): ImageSource => ({
  cutout,
  page,
  photo: [66, 182 + slot * 568, 868, 494 + slot * 568],
  drawing: [498, 512 + slot * 568, 878, 648 + slot * 568],
});

// ---------- categories ----------

export const catalogueCategories: CatalogueCategory[] = [
  {
    slug: "one-piece-closets",
    name: "One Piece Closets",
    description: "Floor-standing one piece water closets in syphonic and washdown versions — rimless bowls, 2D to 6D flushing, soft close seats and optional inbuilt jet.",
    seoKeywords: "one piece closet, one piece toilet, syphonic toilet, washdown toilet, rimless one piece wc, Morbi sanitaryware",
    coverFrom: "metro",
  },
  {
    slug: "wall-hung-closets",
    name: "Wall Hung Closets",
    description: "Rimless wall hung closets that keep the floor clear — water saving, soft close and anti-bacterial.",
    seoKeywords: "wall hung closet, wall hung toilet, rimless wall hung wc, wall mounted commode",
    coverFrom: "rossa",
  },
  {
    slug: "water-closets",
    name: "Water Closets (EWC)",
    description: "European water closets in S-trap and P-trap versions, including a concealed-trap model.",
    seoKeywords: "EWC, european water closet, s trap closet, p trap closet, floor mounted wc",
    coverFrom: "perryware-ewc-s",
  },
  {
    slug: "table-top-basins",
    name: "Table Top Basins",
    description: "Countertop basins with a thin rim design — rectangular, soft-square and oval forms for every vanity.",
    seoKeywords: "table top basin, counter top basin, vessel basin, thin rim basin, ceramic wash basin",
    coverFrom: "lenz",
  },
  {
    slug: "wall-hung-basins",
    name: "Wall Hung Basins",
    description: "Compact and full-size wall hung wash basins, including newly introduced designs and a corner basin.",
    seoKeywords: "wall hung basin, wall mounted wash basin, corner basin, small wash basin",
    coverFrom: "inox",
  },
  {
    slug: "pedestal-basins",
    name: "Wash Basin Pedestal",
    description: "Classic full-pedestal wash basins with a clean, contemporary profile.",
    seoKeywords: "pedestal wash basin, basin with pedestal, full pedestal basin",
    coverFrom: "kia",
  },
  {
    slug: "integrated-basins",
    name: "Integrated Basins",
    description: "Wall hung basins with an integrated half-pedestal that hides the waste pipe.",
    seoKeywords: "integrated basin, half pedestal basin, wall hung basin with pedestal",
    coverFrom: "salsa",
  },
  {
    slug: "urinals",
    name: "Urinals",
    description: "Wall mounted urinals for homes, offices and commercial washrooms.",
    seoKeywords: "urinal, wall mounted urinal, ceramic urinal, flat back urinal",
    coverFrom: "nano-large",
  },
  {
    slug: "color-collection",
    name: "Color Collection",
    description: "Glossy colour and two-tone designer closets and sets, available in a wide palette of finishes.",
    seoKeywords: "coloured toilet, designer one piece closet, black toilet, two tone toilet, colour sanitaryware",
    coverFrom: "onix",
  },
  {
    slug: "pans",
    name: "Pans",
    description: "Indian style Orissa and City pans in 20\" and 23\" sizes.",
    seoKeywords: "orissa pan, indian toilet pan, squatting pan, city pan",
    coverFrom: "orissa-pan-20",
  },
  {
    slug: "accessories",
    name: "Accessories",
    description: "Flush tanks, one piece fittings and P / S traps to complete the installation.",
    seoKeywords: "flush tank, cistern, one piece fitting, p trap, s trap, sanitaryware accessories",
    coverFrom: "flush-tank-01",
  },
];

// ---------- products ----------

const OP = "one-piece-closets";

export const catalogueProducts: CatalogueProduct[] = [
  // One piece closets — syphonic
  {
    slug: "metro", name: "Metro", category: OP, type: "Syphonic", tagline: "Square lines, 6D syphonic power.",
    mm: [675, 360, 750], inch: '26" × 15" × 29"', outlet: '220 mm (9") / 300 mm (12")', flushTech: "6D", isFeatured: true,
    features: ["syphonic", "rimless", "tornado", ...WC_BASE, "inbuiltJet"],
    images: two(10, 0, "one piece/metro.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "kolar", name: "Kolar", category: OP, type: "Syphonic", tagline: "Soft-square form with 6D flushing.",
    mm: [670, 360, 750], inch: '27" × 14" × 30"', outlet: '220 mm (9")', flushTech: "6D",
    features: ["syphonic", "rimless", "tornado", ...WC_BASE, "inbuiltJet"],
    images: two(10, 1, "one piece/kolar.png"), model: { kind: "onepiece", style: "soft" },
  },
  {
    slug: "dream", name: "Dream", category: OP, type: "Syphonic", tagline: "A crisp, tapered silhouette with 5D flushing.",
    mm: [665, 350, 740], inch: '29" × 14" × 29"', outlet: '220 mm (9")', flushTech: "5D", isFeatured: true,
    features: ["syphonic", "rimless", "tornado", ...WC_BASE, "inbuiltJet"],
    images: two(11, 0, "one piece/dream.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "selenza", name: "Selenza", category: OP, type: "Syphonic", tagline: "Newly introduced — a bold, generous syphonic closet.",
    mm: [750, 350, 750], inch: '27" × 14" × 29"', outlet: '220 mm (9")', isNew: true, isFeatured: true,
    features: ["syphonic", ...WC_BASE, "inbuiltJet"],
    images: two(11, 1, "one piece/salenza.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "simon", name: "Simon", category: OP, type: "Syphonic", tagline: "Rounded comfort with 2D syphonic flushing.",
    mm: [665, 340, 730], inch: '26" × 13" × 29"', outlet: '220 mm (9")', flushTech: "2D",
    features: ["syphonic", "rimless", "tornado", ...WC_BASE],
    images: two(12, 0, "one piece/simon.png"), model: { kind: "onepiece", style: "round" },
  },
  // One piece closets — washdown
  {
    slug: "asco", name: "Asco", category: OP, type: "Washdown", tagline: "Clean washdown performance in a square body.",
    mm: [665, 360, 735], inch: '26" × 15" × 29"', outlet: '220 mm (9") / 300 mm (12")', flushTech: "2D",
    features: ["washdown", "rimless", ...WC_BASE, "inbuiltJet"],
    images: two(12, 1), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "spono", name: "Spono", category: OP, type: "Washdown", tagline: "Tall, upright and easy to keep clean.",
    mm: [680, 360, 780], inch: '27" × 14" × 31"', outlet: '220 mm (9")',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(13, 0, "one piece/spono.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "casio", name: "Casio", category: OP, type: "Washdown", tagline: "A sculpted side profile with washdown flushing.",
    mm: [660, 350, 750], inch: '26" × 13" × 29"', outlet: '220 mm (9")',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(13, 1, "one piece/casio.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "selon", name: "Selon", category: OP, type: "Washdown", tagline: "Generous proportions, two outlet options.",
    mm: [700, 360, 750], inch: '27" × 14" × 30"', outlet: '220 mm (9") / 300 mm (12")',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(14, 0, "one piece/selon.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "skoda", name: "Skoda", category: OP, type: "Washdown", tagline: "Flexible installation — 4\", 9\" or P-trap.",
    mm: [660, 355, 750], inch: '26" × 14" × 29"', outlet: '100 mm (4") / 220 mm (9") / P-trap',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(14, 1, "one piece/skoda.png"), model: { kind: "onepiece", style: "soft" },
  },
  {
    slug: "arbo", name: "Arbo", category: OP, type: "Washdown", tagline: "Round, rimless and 2D flushing.",
    mm: [690, 365, 770], inch: '27" × 14" × 30"', outlet: '220 mm (9") / 300 mm (12")', flushTech: "2D",
    features: ["washdown", "rimless", ...WC_BASE, "inbuiltJet"],
    images: two(15, 0, "one piece/arbo.png"), model: { kind: "onepiece", style: "round" },
  },
  {
    slug: "niyon", name: "Niyon", category: OP, type: "Washdown", tagline: "Architectural square base, S or P-trap.",
    mm: [695, 370, 750], inch: '27" × 14" × 29"', outlet: '220 mm (9") / P-trap',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(15, 1, "one piece/niyon.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "sonet", name: "Sonet", category: OP, type: "Washdown", tagline: "Compact square closet for everyday washrooms.",
    mm: [630, 350, 730], inch: '25" × 14" × 29"', outlet: '220 mm (9")',
    features: ["washdown", ...WC_BASE, "inbuiltJet"],
    images: two(16, 0, "one piece/sonet.png"), model: { kind: "onepiece", style: "square" },
  },
  {
    slug: "baby-one-piece", name: "Baby One Piece", category: OP, type: "Washdown", tagline: "A child-sized one piece closet.",
    mm: [505, 285, 550], inch: '20" × 11" × 22"', outlet: '160 mm (7")',
    features: ["washdown", ...WC_BASE, "compact"],
    note: "Scaled for children — ideal for schools, play schools and family bathrooms.",
    images: two(16, 1, "one piece/baby.png"), model: { kind: "onepiece", style: "round" },
  },

  // Wall hung closets
  {
    slug: "rossa", name: "Rossa", category: "wall-hung-closets", tagline: "Rounded, rimless and floating.",
    mm: [520, 360, 360], inch: '20" × 14" × 14"', isFeatured: true,
    features: ["rimless", "waterSaving", "softClose", "antiBacterial", "inbuiltJet", "wallMount"],
    images: two(17, 0, "wall hung/04 rossa.png"), model: { kind: "wallhung", style: "round" },
  },
  {
    slug: "torento", name: "Torento", category: "wall-hung-closets", tagline: "A square wall hung closet with a slim seat.",
    mm: [525, 350, 360], inch: '21" × 14" × 14"',
    features: ["rimless", "waterSaving", "softClose", "antiBacterial", "inbuiltJet", "wallMount"],
    images: two(17, 1, "wall hung/02 torento.png"), model: { kind: "wallhung", style: "square" },
  },
  {
    slug: "afon", name: "Afon", category: "wall-hung-closets", tagline: "Soft, rounded wall hung closet.",
    features: ["rimless", "softClose", "antiBacterial", "wallMount"],
    images: { cutout: "wall hung/01 afon.png" }, model: { kind: "wallhung", style: "round" },
  },
  {
    slug: "sendy", name: "Sendy", category: "wall-hung-closets", tagline: "A squared-off wall hung closet with a slim seat.",
    features: ["rimless", "softClose", "antiBacterial", "wallMount"],
    images: { cutout: "wall hung/03 sendy.png" }, model: { kind: "wallhung", style: "square" },
  },

  // Water closets
  {
    slug: "perryware-ewc-s", name: "Perryware E.W.C. – S", category: "water-closets", tagline: "Classic European closet, S-trap.",
    mm: [555, 375, 410], inch: '22" × 15" × 16"', outlet: "S-trap",
    features: ["washdown", "vitreous", "antiBacterial", "easyInstall"],
    images: { page: 18, photo: [524, 182, 868, 483], drawing: [52, 342, 448, 494] }, model: { kind: "ewc", trap: "S" },
  },
  {
    slug: "perryware-ewc-p", name: "Perryware E.W.C. – P", category: "water-closets", tagline: "Classic European closet, P-trap.",
    mm: [540, 375, 410], inch: '21" × 15" × 16"', outlet: "P-trap",
    features: ["washdown", "vitreous", "antiBacterial", "easyInstall"],
    images: { page: 18, photo: [524, 552, 868, 853], drawing: [52, 712, 448, 864] }, model: { kind: "ewc", trap: "P" },
  },
  {
    slug: "selvo-concealed-ewc-s", name: "Selvo Concealed E.W.C. – S", category: "water-closets", tagline: "Concealed-trap closet with clean, skirted sides.",
    mm: [590, 370, 410], inch: '23" × 15" × 16"', outlet: "S-trap (concealed)",
    features: ["washdown", "vitreous", "antiBacterial", "easyInstall"],
    images: { page: 18, photo: [524, 922, 868, 1222], drawing: [52, 1082, 448, 1236] }, model: { kind: "ewc", trap: "S" },
  },

  // Table top basins
  {
    slug: "lenz", name: "Lenz", category: "table-top-basins", tagline: "A long, slim rectangle for wide vanities.",
    mm: [610, 365, 120], inch: '24" × 14" × 5"', isFeatured: true,
    features: ["thinRim", ...BASIN_BASE],
    images: wide(22, 0, "TT/lenz2.png"), model: { kind: "basin", mount: "top", shape: "rect" },
  },
  {
    slug: "euro", name: "Euro", category: "table-top-basins", tagline: "Soft-square counter basin with tap deck.",
    mm: [455, 415, 140], inch: '18" × 16" × 6"',
    features: ["thinRim", ...BASIN_BASE],
    images: wide(22, 1, "TT/euro.png"), model: { kind: "basin", mount: "top", shape: "soft", tap: true },
  },
  {
    slug: "gen-x", name: "Gen-X", category: "table-top-basins", tagline: "An organic, pebble-like vessel.",
    mm: [455, 320, 145], inch: '18" × 13" × 6"',
    features: ["thinRim", ...BASIN_BASE],
    images: wide(23, 0, "TT/genx.png"), model: { kind: "basin", mount: "top", shape: "soft" },
  },
  {
    slug: "mini-taj", name: "Mini Taj", category: "table-top-basins", tagline: "A smooth oval vessel.",
    mm: [500, 360, 145], inch: '20" × 14" × 6"', isFeatured: true,
    features: ["thinRim", ...BASIN_BASE],
    images: wide(23, 1, "TT/mini taj2.png"), model: { kind: "basin", mount: "top", shape: "oval" },
  },
  {
    slug: "swiften", name: "Swiften", category: "table-top-basins", tagline: "Rectangular basin with an integrated tap ledge.",
    mm: [480, 375, 130], inch: '19" × 15" × 5"',
    features: ["thinRim", ...BASIN_BASE],
    images: three(24, 0, "TT/swiftten.png"), model: { kind: "basin", mount: "top", shape: "rect", tap: true },
  },
  {
    slug: "sweets", name: "Sweets", category: "table-top-basins", tagline: "A compact basin with a raised tap block.",
    mm: [405, 305, 130], inch: '16" × 12" × 5"',
    features: ["thinRim", ...BASIN_BASE],
    images: three(24, 1, "TT/sweets.png"), model: { kind: "basin", mount: "top", shape: "rect", tap: true },
  },
  {
    slug: "rado", name: "Rado", category: "table-top-basins", tagline: "Clean rectangular lines, generous bowl.",
    mm: [510, 415, 135], inch: '20" × 16" × 5"',
    features: ["thinRim", ...BASIN_BASE],
    images: three(24, 2, "TT/rado.png"), model: { kind: "basin", mount: "top", shape: "rect" },
  },
  {
    slug: "rocket", name: "Rocket", category: "table-top-basins", tagline: "A large, crisp rectangular counter basin.",
    features: ["thinRim", ...BASIN_BASE],
    images: { cutout: "TT/01 rocket.png" }, model: { kind: "basin", mount: "top", shape: "rect" },
  },
  {
    slug: "joy", name: "Joy", category: "table-top-basins", tagline: "A softly rounded oval vessel.",
    features: ["thinRim", ...BASIN_BASE],
    images: { cutout: "TT/joy.png" }, model: { kind: "basin", mount: "top", shape: "oval" },
  },

  // Wall hung basins
  {
    slug: "inox", name: "Inox", category: "wall-hung-basins", tagline: "Newly introduced — soft-square wall basin.",
    mm: [435, 320, 140], inch: '17" × 13" × 6"', isNew: true,
    features: ["wallMount", ...BASIN_BASE],
    images: wide(19, 0), model: { kind: "basin", mount: "wall", shape: "soft", tap: true },
  },
  {
    slug: "liza", name: "Liza", category: "wall-hung-basins", tagline: "Newly introduced — compact rectangular basin.",
    mm: [365, 260, 110], inch: '14" × 10" × 4"', isNew: true,
    features: ["wallMount", "compact", ...BASIN_BASE],
    images: wide(19, 1), model: { kind: "basin", mount: "wall", shape: "rect", tap: true },
  },
  {
    slug: "mega", name: "Mega", category: "wall-hung-basins", tagline: "A full-size rounded wall basin.",
    mm: [460, 370, 170], inch: '18" × 14" × 7"',
    features: ["wallMount", ...BASIN_BASE],
    images: three(20, 0), model: { kind: "basin", mount: "wall", shape: "round", tap: true },
  },
  {
    slug: "spicy", name: "Spicy", category: "wall-hung-basins", tagline: "Faceted sides and a deep bowl.",
    mm: [400, 320, 145], inch: '16" × 13" × 6"',
    features: ["wallMount", ...BASIN_BASE],
    images: three(20, 1), model: { kind: "basin", mount: "wall", shape: "soft", tap: true },
  },
  {
    slug: "stefin", name: "Stefin", category: "wall-hung-basins", tagline: "An oval bowl for a wall-mounted mixer.",
    mm: [460, 310, 200], inch: '18" × 12" × 8"',
    features: ["wallMount", ...BASIN_BASE],
    images: three(20, 2), model: { kind: "basin", mount: "wall", shape: "oval" },
  },
  {
    slug: "shipla", name: "Shipla", category: "wall-hung-basins", tagline: "A slim basin with a sculpted soap ledge.",
    mm: [410, 250, 125], inch: '16" × 10" × 5"',
    features: ["wallMount", "compact", ...BASIN_BASE],
    images: three(21, 0), model: { kind: "basin", mount: "wall", shape: "rect", tap: true },
  },
  {
    slug: "sogo", name: "Sogo", category: "wall-hung-basins", tagline: "Faceted, compact and space saving.",
    mm: [370, 265, 130], inch: '14" × 10" × 5"',
    features: ["wallMount", "compact", ...BASIN_BASE],
    images: three(21, 1), model: { kind: "basin", mount: "wall", shape: "rect", tap: true },
  },
  {
    slug: "motto", name: "Motto", category: "wall-hung-basins", tagline: "A corner basin for the tightest spaces.",
    mm: [430, 390, 140], inch: '17" × 15" × 6"',
    features: ["wallMount", "compact", ...BASIN_BASE],
    images: three(21, 2), model: { kind: "basin", mount: "wall", shape: "corner", tap: true },
  },

  // Pedestal basins
  {
    slug: "kia", name: "Kia", category: "pedestal-basins", tagline: "A square-edged basin on a full pedestal.",
    mm: [510, 400, 840], inch: '20" × 16" × 33"', isFeatured: true,
    features: ["vitreous", "antiBacterial", "easyInstall", "warranty"],
    images: two(25, 0, "basin ped/kia.png"), model: { kind: "basin", mount: "pedestal", shape: "rect", tap: true },
  },
  {
    slug: "icon", name: "Icon", category: "pedestal-basins", tagline: "A soft, rounded front on a full pedestal.",
    mm: [500, 410, 845], inch: '20" × 16" × 33"',
    features: ["vitreous", "antiBacterial", "easyInstall", "warranty"],
    images: two(25, 1, "basin ped/icon.png"), model: { kind: "basin", mount: "pedestal", shape: "soft", tap: true },
  },

  // Integrated basins
  {
    slug: "salsa", name: "Salsa", category: "integrated-basins", tagline: "A square basin with a flared, integrated base.",
    mm: [440, 440, 350], inch: '17" × 17" × 14"', isFeatured: true,
    features: ["wallMount", "vitreous", "antiBacterial", "warranty"],
    images: two(26, 0, "01 salsa.png"), model: { kind: "basin", mount: "integrated", shape: "rect", tap: true },
  },
  {
    slug: "fine", name: "Fine", category: "integrated-basins", tagline: "A rounded basin with an integrated half pedestal.",
    mm: [360, 390, 360], inch: '14" × 15" × 14"',
    features: ["wallMount", "vitreous", "antiBacterial", "warranty"],
    images: two(26, 1, "02 fine.png"), model: { kind: "basin", mount: "integrated", shape: "round", tap: true },
  },

  // Urinals
  {
    slug: "flat-back", name: "Flat Back Urinal", category: "urinals", tagline: "A flat-back urinal for close wall fixing.",
    mm: [330, 270, 465], inch: '13" × 11" × 18"',
    features: ["wallMount", "vitreous", "antiBacterial", "easyInstall"],
    images: two(27, 0), model: { kind: "urinal", style: "flat" },
  },
  {
    slug: "nano-large", name: "Nano Large Urinal", category: "urinals", tagline: "Rounded, compact and easy to clean.",
    mm: [315, 330, 435], inch: '12" × 13" × 17"',
    features: ["wallMount", "vitreous", "antiBacterial", "easyInstall"],
    images: two(27, 1, "03 nano large.png"), model: { kind: "urinal", style: "round" },
  },

  // Color collection
  {
    slug: "onix", name: "Onix", category: "color-collection", type: "Washdown · Glossy", tagline: "One closet, ten glossy colours.",
    mm: [655, 380, 750], inch: '25" × 15" × 29"', outlet: '220 mm (9") / P-trap', isFeatured: true,
    features: ["washdown", "softClose", "waterSaving", "dualFlush", "antiBacterial", "glossy"],
    colours: [
      { name: "White", hex: "#f4f3f0" }, { name: "Grey", hex: "#8e8e8e" }, { name: "Black", hex: "#141414" },
      { name: "Peach", hex: "#f08a74" }, { name: "Choco", hex: "#6b3f28" }, { name: "Lemon Yellow", hex: "#f8d76b" },
      { name: "Peacock Blue", hex: "#0b4a52" }, { name: "Teal Blue", hex: "#3f7377" }, { name: "Royal Blue", hex: "#2350a8" },
      { name: "Coral Pink", hex: "#e57a7f" },
    ],
    images: { page: 28, photo: [520, 205, 880, 625], drawing: [52, 355, 450, 640], photoOnWhite: true },
    model: { kind: "onepiece", style: "round" }, modelColor: "#26262a",
  },
  {
    slug: "opal", name: "Opal", category: "color-collection", type: "Washdown · Glossy", tagline: "Two-tone colour with a sweeping contrast line.",
    mm: [660, 400, 670], inch: '26" × 16" × 26"', outlet: '220 mm (9") / P-trap',
    features: ["washdown", "softClose", "waterSaving", "dualFlush", "antiBacterial", "glossy"],
    colours: [
      { name: "White & Black", hex: "#f4f3f0", hex2: "#141414" }, { name: "White & Gold", hex: "#f4f3f0", hex2: "#c9a24b" },
      { name: "White & Cyan", hex: "#f4f3f0", hex2: "#5fc2e0" }, { name: "Grey & Black", hex: "#6c7280", hex2: "#141414" },
      { name: "Grey & Gold", hex: "#6c7280", hex2: "#c9a24b" }, { name: "Grey & White", hex: "#6c7280", hex2: "#f4f3f0" },
      { name: "Black & Gold", hex: "#141414", hex2: "#c9a24b" }, { name: "Dark Teal & Gold", hex: "#1f5a60", hex2: "#c9a24b" },
      { name: "Green & Gold", hex: "#1f5a45", hex2: "#c9a24b" }, { name: "Yellow & Black", hex: "#d9bf4a", hex2: "#141414" },
      { name: "Sky Blue & Black", hex: "#7cc3ea", hex2: "#141414" }, { name: "C. Brown & Black", hex: "#5a4440", hex2: "#141414" },
      { name: "Beige & Black", hex: "#d4b79a", hex2: "#141414" },
    ],
    images: { page: 28, photo: [520, 775, 890, 1185], drawing: [52, 925, 540, 1215], photoOnWhite: true },
    model: { kind: "onepiece", style: "round" }, modelColor: "#7cc3ea", modelColor2: "#141414",
  },
  {
    slug: "opera", name: "Opera", category: "color-collection", type: "Washdown · Glossy", tagline: "Bold colour waves on white.",
    mm: [660, 400, 670], inch: '26" × 16" × 26"', outlet: '220 mm (9") / P-trap',
    features: ["washdown", "softClose", "waterSaving", "dualFlush", "antiBacterial", "glossy"],
    colours: [
      { name: "Black & White", hex: "#141414", hex2: "#f4f3f0" }, { name: "Brick Red & White", hex: "#b03a35", hex2: "#f4f3f0" },
      { name: "Green & White", hex: "#1d7a6a", hex2: "#f4f3f0" }, { name: "Navy Blue & White", hex: "#1f2f6e", hex2: "#f4f3f0" },
      { name: "L. Yellow & White", hex: "#f0d33a", hex2: "#f4f3f0" }, { name: "S. Blue & White", hex: "#7cc3ea", hex2: "#f4f3f0" },
      { name: "P. Blue & White", hex: "#0f4f6b", hex2: "#f4f3f0" }, { name: "C. Brown & White", hex: "#7a4a2c", hex2: "#f4f3f0" },
    ],
    images: { page: 29, photo: [555, 215, 880, 605], drawing: [52, 355, 450, 640], photoOnWhite: true },
    model: { kind: "onepiece", style: "round" }, modelColor: "#1f2f6e", modelColor2: "#f4f3f0",
  },
  {
    slug: "orbit-set", name: "Orbit Set", category: "color-collection", type: "Glossy", tagline: "Pedestal basin, one piece closet and integrated basin as one coloured family.",
    features: ["glossy", "softClose", "antiBacterial", "vitreous"],
    colours: [
      { name: "Green & Gold", hex: "#1f5a4c", hex2: "#c9a24b" }, { name: "P. Blue & Gold", hex: "#0f4f6b", hex2: "#c9a24b" },
      { name: "White & Yellow", hex: "#f4f3f0", hex2: "#e8c547" }, { name: "Black & Gold", hex: "#141414", hex2: "#c9a24b" },
      { name: "Slate Blue & White", hex: "#6b7fa6", hex2: "#f4f3f0" }, { name: "Coral Red & Black", hex: "#d6453d", hex2: "#141414" },
      { name: "P. Blue & White Marble", hex: "#0f4f6b", hex2: "#eeeeee" }, { name: "Pink & White Marble", hex: "#e3b8b8", hex2: "#eeeeee" },
      { name: "S. Blue & White Marble", hex: "#7cc3ea", hex2: "#eeeeee" }, { name: "Black & White Marble", hex: "#141414", hex2: "#eeeeee" },
    ],
    note: "The set combines a pedestal wash basin, a one piece closet and an integrated basin, finished in matching glossy colours with metallic accent lines.",
    images: { page: 29, photo: [110, 800, 820, 1135], photoOnWhite: true },
    model: { kind: "set" }, modelColor: "#1f5a4c", modelColor2: "#c9a24b",
  },

  // Pans
  {
    slug: "orissa-pan-20", name: 'Orissa Pan – 20"', category: "pans", tagline: "Indian style pan, 20 inch.",
    mm: [520, 420, 255], inch: '20" × 16" × 10"',
    features: ["vitreous", "antiBacterial", "easyInstall"],
    images: three(30, 0), model: { kind: "pan" },
  },
  {
    slug: "orissa-pan-23", name: 'Orissa Pan – 23"', category: "pans", tagline: "Indian style pan, 23 inch.",
    mm: [590, 470, 275], inch: '23" × 19" × 11"',
    features: ["vitreous", "antiBacterial", "easyInstall"],
    images: three(30, 1), model: { kind: "pan" },
  },
  {
    slug: "city-pan-20", name: 'City Pan – 20"', category: "pans", tagline: "A low-height Indian pan, 20 inch.",
    mm: [520, 420, 180], inch: '20" × 16" × 7"',
    features: ["vitreous", "antiBacterial", "easyInstall"],
    images: three(30, 2), model: { kind: "pan" },
  },

  // Accessories
  {
    slug: "flush-tank-01", name: "Flush Tank 01", category: "accessories", tagline: "10 litre flush tank with side lever.",
    capacity: "10 L", features: ["easyInstall", "dualFlush"],
    images: { page: 31, photo: [72, 185, 437, 472] }, model: { kind: "tank", style: 1 },
  },
  {
    slug: "flush-tank-02", name: "Flush Tank 02", category: "accessories", tagline: "Slim 10 litre flush tank with front push plate.",
    capacity: "10 L", features: ["easyInstall", "dualFlush"],
    images: { page: 31, photo: [497, 185, 862, 472] }, model: { kind: "tank", style: 2 },
  },
  {
    slug: "flush-tank-03", name: "Flush Tank 03", category: "accessories", tagline: "10 litre flush tank with a wave-textured front.",
    capacity: "10 L", features: ["easyInstall", "dualFlush"],
    images: { page: 31, photo: [72, 533, 437, 820] }, model: { kind: "tank", style: 3 },
  },
  {
    slug: "one-piece-fitting", name: "One Piece Fitting", category: "accessories", tagline: "Flush valve, fill valve and push button set.",
    features: ["easyInstall", "dualFlush"],
    note: "Includes a dual-flush valve, a fill valve with float and the push button for one piece closets.",
    images: { page: 31, photo: [497, 533, 862, 820] }, model: { kind: "fitting" },
  },
  {
    slug: "p-trap", name: "P – Trap", category: "accessories", tagline: "Ceramic P-trap connector.",
    features: ["vitreous", "easyInstall"],
    images: { page: 31, photo: [72, 881, 437, 1168] }, model: { kind: "trap", type: "P" },
  },
  {
    slug: "s-trap", name: "S – Trap", category: "accessories", tagline: "Ceramic S-trap connector.",
    features: ["vitreous", "easyInstall"],
    images: { page: 31, photo: [497, 881, 862, 1168] }, model: { kind: "trap", type: "S" },
  },
];

// ---------- generated text ----------

const CATEGORY_SENTENCE: Record<string, (p: CatalogueProduct) => string> = {
  "one-piece-closets": (p) =>
    `${p.name} is a one piece ${p.type?.toLowerCase() ?? ""} water closet from Selloza — bowl and cistern cast as a single vitreous ceramic body, so there are no joints to collect dirt.`,
  "wall-hung-closets": (p) => `${p.name} is a wall hung closet that floats above the floor, leaving the space beneath open and easy to clean.`,
  "water-closets": (p) => `${p.name} is a floor-mounted European water closet in vitreous ceramic.`,
  "table-top-basins": (p) => `${p.name} is a table top (countertop) wash basin with a thin rim design.`,
  "wall-hung-basins": (p) => `${p.name} is a wall hung wash basin in vitreous ceramic.`,
  "pedestal-basins": (p) => `${p.name} is a wash basin with a full pedestal that conceals the waste pipe.`,
  "integrated-basins": (p) => `${p.name} is a wall hung basin with an integrated half pedestal.`,
  urinals: (p) => `${p.name} is a wall mounted ceramic urinal.`,
  "color-collection": (p) => `${p.name} belongs to the Selloza Color Collection — glossy colour glazes for statement washrooms.`,
  pans: (p) => `${p.name} is an Indian style squatting pan in vitreous ceramic.`,
  accessories: (p) => `${p.name} is a Selloza accessory.`,
};

export function describe(p: CatalogueProduct) {
  const lines = [CATEGORY_SENTENCE[p.category]?.(p) ?? ""];
  if (p.mm) lines.push(`It measures ${p.mm.join(" × ")} mm${p.inch ? ` (${p.inch})` : ""}.`);
  if (p.outlet && p.category !== "water-closets") lines.push(`Centre of outlet to wall: ${p.outlet}.`);
  if (p.flushTech) lines.push(`It uses ${p.flushTech} flushing technology.`);
  if (p.colours?.length) lines.push(`Available in ${p.colours.length} colour options.`);
  const para1 = lines.join(" ");
  const keys = p.features.filter((f) => !["warranty"].includes(f)).map((f) => FEATURES[f].title.toLowerCase());
  const para2 = keys.length ? `Key features: ${keys.join(", ")}.` : "";
  const para3 = [p.note, p.category === "accessories" ? "" : "Every Selloza product is carefully designed and rigorously tested for durability, dependable performance and contemporary design."]
    .filter(Boolean)
    .join(" ");
  return [para1, para2, para3].filter(Boolean).join("\n\n");
}

export function shortDescription(p: CatalogueProduct) {
  const cat = catalogueCategories.find((c) => c.slug === p.category)!;
  const singular = cat.name.replace(/s \(EWC\)$/, " (EWC)").replace(/s$/, "");
  const bits = [p.type ? `${p.type} ${singular.toLowerCase()}` : singular];
  if (p.mm) bits.push(`${p.mm.join(" × ")} mm`);
  if (p.flushTech) bits.push(`${p.flushTech} flushing`);
  if (p.capacity) bits.push(p.capacity);
  if (p.colours?.length) bits.push(`${p.colours.length} colours`);
  return bits.join(" · ");
}

export function specs(p: CatalogueProduct) {
  const cat = catalogueCategories.find((c) => c.slug === p.category)!;
  const rows: { label: string; value: string }[] = [{ label: "Category", value: cat.name }];
  if (p.type) rows.push({ label: "Flushing", value: p.type.replace(" · Glossy", "") });
  if (p.mm) rows.push({ label: "Size (mm)", value: p.mm.join(" × ") });
  if (p.inch) rows.push({ label: "Size (inch)", value: p.inch });
  if (p.outlet) rows.push({ label: p.category === "water-closets" ? "Trap" : "Centre of outlet to wall", value: p.outlet });
  if (p.flushTech) rows.push({ label: "Flushing technology", value: p.flushTech });
  if (p.capacity) rows.push({ label: "Capacity", value: p.capacity });
  if (p.features.includes("inbuiltJet")) rows.push({ label: "Inbuilt jet", value: "Option available" });
  if (p.features.includes("softClose")) rows.push({ label: "Seat", value: "Soft close" });
  if (p.colours?.length) rows.push({ label: "Colours", value: `${p.colours.length} options` });
  rows.push({ label: "Material", value: ["flush-tank-01", "flush-tank-02", "flush-tank-03", "one-piece-fitting"].includes(p.slug) ? "Engineering plastic" : "Vitreous ceramic" });
  if (p.category !== "accessories") rows.push({ label: "Warranty", value: "10 years on vitreous ceramic" });
  return rows;
}

export function finishes(p: CatalogueProduct) {
  if (p.colours?.length) return p.colours.map((c) => ({ name: c.name, hex: c.hex }));
  if (["flush-tank-01", "flush-tank-02", "flush-tank-03", "one-piece-fitting"].includes(p.slug)) return [];
  if (["p-trap", "s-trap"].includes(p.slug)) return [{ name: "Ivory", hex: "#eadfc8" }];
  return [{ name: "Glossy White", hex: "#f4f3f0" }];
}

// ---------- brand / about content (from the brochure) ----------

export const brochureCountries = [
  "India", "Nepal", "Bhutan", "UAE", "Oman", "Yemen", "Jordan", "Turkey", "Russia", "Tajikistan", "Afghanistan",
  "Italy", "Bulgaria", "North Macedonia", "Serbia", "Montenegro", "Bosnia and Herzegovina", "Albania",
  "Ethiopia", "Somalia", "Kenya", "Tanzania", "Malawi", "Mozambique", "Zimbabwe", "Congo", "Ghana", "Nigeria",
];

export const brandContent = {
  siteName: "Selloza Sanitaryware",
  tagline: "Inspired by your Imagination",
  footerText: "Selloza Sanitaryware LLP — one piece closets, wall hung closets, wash basins, urinals, pans and accessories. Made in Morbi, India.",
  contact: {
    email: "sellozasanitaryware@gmail.com",
    address: "Selloza Sanitaryware LLP\nNear GEB Sub Station, At. Andarana Village, Halavad Highway,\nMorbi – 363641 (Gujarat), India",
  },
  about: {
    title: "Inspired by your imagination",
    intro: "At Selloza Sanitaryware we redefine innovation and elegance in the world of sanitaryware.",
    body: [
      "For more than a decade, Selloza Sanitaryware has made innovative products, driven by technology and research and by the real needs of our customers. That focus has carried our brand name across the globe.",
      "With 15 years of manufacturing experience we have supported complex, architectural-level design projects. Inspired by traditional artwork and the craftsmanship of unique sculpture, we create classic and stylish products.",
      "Selloza has built a strong reputation in the international market by delivering verified, high-quality products to end users, backed by our leadership team's experience in sales, marketing, service and the construction industry.",
      "As our journey continues we keep expanding across the globe. Quality products and excellent service lead us into new countries and support construction and architectural projects wherever we go.",
    ].join("\n\n"),
    image: "/catalogue/brand/factory-front.webp",
    values: [
      { title: "Superior Quality", description: "Every product is carefully developed and rigorously tested for lasting durability." },
      { title: "Customer Centric Business", description: "Built around the identified needs of our customers and partners." },
      { title: "Innovative Designs", description: "Contemporary designs that meet modern standards and customer expectations." },
      { title: "Branding Support", description: "Marketing and branding support for our dealers and distributors." },
      { title: "Reliable Service", description: "Dependable service before and after the sale, wherever you are." },
    ],
    gallery: [
      "/catalogue/brand/factory-aerial.webp",
      "/catalogue/brand/glazing.webp",
      "/catalogue/brand/ball-mill.webp",
      "/catalogue/brand/kiln.webp",
    ],
    countries: brochureCountries,
    certifications: [
      { title: "CE certified", description: "Manufacturing, trading, import, export and supply of ceramic and sanitaryware." },
      { title: "ISO 9001:2015", description: "Quality management system certified for the manufacture and export of ceramic and sanitaryware." },
    ],
  },
  home: {
    marqueeItems: ["Rimless Design", "6D Flushing", "Soft Close Seats", "Anti-bacterial Glaze", "Water Saving", "10-Year Warranty", "ISO 9001:2015", "CE Certified"],
    showcaseEyebrow: "Signature pieces",
    showcaseTitle: "Designed for better hygiene",
    categoriesTitle: "Explore the range",
    categoriesSubtitle: "One piece closets, wall hung closets, basins, urinals, pans and accessories.",
    storyEyebrow: "Made in Morbi, India",
    storyTitle: "15 years of manufacturing excellence",
    storyBody:
      "From our plant on the Halavad Highway in Morbi, every Selloza piece is cast, glazed and fired in high-grade vitreous ceramic — then tested for durability and dependable performance before it ships to customers in more than 25 countries.",
    storyImage: "/catalogue/brand/glazing.webp",
    stats: [
      { value: "15+", label: "Years of manufacturing" },
      { value: "28", label: "Countries served" },
      { value: "55+", label: "Designs in the range" },
      { value: "10 yr", label: "Warranty on vitreous ceramic" },
    ],
    ctaTitle: "Become a Selloza partner",
    ctaBody: "Dealers, distributors and project buyers — get the full catalogue, pricing and branding support from our team.",
    ctaLabel: "Contact us",
    ctaHref: "/contact",
  },
  seo: {
    defaultTitle: "Selloza Sanitaryware — One Piece Closets, Wash Basins & Sanitaryware from Morbi",
    defaultDescription:
      "Selloza Sanitaryware LLP, Morbi (India): one piece closets, wall hung closets, table top, wall hung and pedestal basins, urinals, pans and accessories. ISO 9001:2015 and CE certified.",
    keywords:
      "Selloza, sanitaryware, one piece closet, wall hung closet, table top basin, wash basin, urinal, orissa pan, Morbi sanitaryware, sanitaryware manufacturer India",
    ogImage: "/catalogue/brand/og.jpg",
    organizationName: "Selloza Sanitaryware LLP",
  },
};

export const catalogueHeroSlides = [
  {
    eyebrow: "Design Edition 2027",
    title: "Inspired by your imagination",
    subtitle: "One piece closets, basins and bath solutions from Selloza Sanitaryware, Morbi.",
    mediaType: "IMAGE",
    mediaUrl: "/catalogue/brand/hero-1.webp",
    posterUrl: null,
    ctaLabel: "Explore products",
    ctaHref: "/products",
    align: "left",
  },
  {
    eyebrow: "Interactive 3D",
    title: "Turn it. Zoom it. Explore it.",
    subtitle: "Every product can be explored in 3D, right in your browser.",
    mediaType: "MODEL",
    mediaUrl: "/catalogue/models/metro.glb",
    posterUrl: null,
    ctaLabel: "See Metro",
    ctaHref: "/products/metro",
    align: "left",
  },
  {
    eyebrow: "Color Collection",
    title: "Colour, glazed to a gloss",
    subtitle: "Onix, Opal, Opera and the Orbit set — in dozens of glossy and two-tone finishes.",
    mediaType: "IMAGE",
    mediaUrl: "/catalogue/brand/hero-2.webp",
    posterUrl: null,
    ctaLabel: "View the collection",
    ctaHref: "/collections/color-collection",
    align: "center",
  },
] as const;
