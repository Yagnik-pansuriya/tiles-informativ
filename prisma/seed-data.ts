// Mock catalogue used by `npm run db:seed` and the asset renderer.
// Everything here is placeholder content — edit or delete it from the admin panel.

export type SeedCategory = {
  slug: string;
  name: string;
  description: string;
  seoKeywords: string;
};

export type SeedProduct = {
  slug: string;
  name: string;
  code: string;
  category: string;
  tagline: string;
  shortDescription: string;
  description: string;
  isFeatured: boolean;
  modelScale?: number;
  features: { title: string; description: string }[];
  specs: { label: string; value: string }[];
  finishes: { name: string; hex: string }[];
  highlights: { title: string; body: string }[];
  seoKeywords: string;
};

export const seedCategories: SeedCategory[] = [
  {
    slug: "wash-basins",
    name: "Wash Basins",
    description: "Countertop, wall-hung and pedestal basins in vitreous china with a brilliant, easy-clean glaze.",
    seoKeywords: "wash basin, countertop basin, ceramic basin, vessel sink, bathroom sink",
  },
  {
    slug: "water-closets",
    name: "Water Closets",
    description: "Rimless wall-hung and one-piece toilets engineered for powerful, quiet and water-saving flushing.",
    seoKeywords: "water closet, wall hung toilet, one piece toilet, rimless wc, commode",
  },
  {
    slug: "faucets",
    name: "Faucets & Mixers",
    description: "Solid brass mixers with ceramic disc cartridges, finished in chrome, brushed gold and gunmetal.",
    seoKeywords: "basin mixer, faucet, bathroom tap, single lever mixer, brass faucet",
  },
  {
    slug: "showers",
    name: "Showers",
    description: "Rain showers and thermostatic columns that turn a daily routine into a spa moment.",
    seoKeywords: "rain shower, shower column, thermostatic shower, overhead shower",
  },
  {
    slug: "bathtubs",
    name: "Bathtubs",
    description: "Freestanding and built-in tubs with sculpted ergonomic backs and heat-retaining walls.",
    seoKeywords: "bathtub, freestanding bathtub, built-in tub, soaking tub",
  },
  {
    slug: "tiles",
    name: "Wall & Floor Tiles",
    description: "Large-format porcelain slabs and handcrafted mosaics that complete the washroom.",
    seoKeywords: "bathroom tiles, porcelain tiles, marble look tiles, mosaic tiles, floor tiles",
  },
];

const ceramicFinishes = [
  { name: "Gloss White", hex: "#f4f2ee" },
  { name: "Matte Black", hex: "#1d1d20" },
  { name: "Sage Matte", hex: "#9fae9a" },
];
const metalFinishes = [
  { name: "Mirror Chrome", hex: "#e3e6ea" },
  { name: "Brushed Gold", hex: "#d4ab6a" },
  { name: "Gunmetal", hex: "#4a4c50" },
];

export const seedProducts: SeedProduct[] = [
  {
    slug: "orbit-vessel-basin",
    name: "Orbit Vessel Basin",
    code: "AQ-WB-101",
    category: "wash-basins",
    tagline: "A perfect circle, softened by hand.",
    shortDescription: "Round countertop vessel basin with an ultra-thin 8 mm rim and a deep, splash-free bowl.",
    description:
      "Orbit is a pure, round vessel that sits on any counter like a sculpture. Its walls taper to a refined 8 mm rim while the bowl stays deep enough to keep water where it belongs.\n\nCast in vitreous china and fired at 1200°C, Orbit is finished with our anti-bacterial glaze that keeps the surface brilliant with a simple wipe.",
    isFeatured: true,
    features: [
      { title: "8 mm thin rim", description: "A slim, precise edge made possible by high-density ceramic casting." },
      { title: "Anti-bacterial glaze", description: "Silver-ion glaze inhibits bacterial growth on the surface." },
      { title: "Deep bowl", description: "155 mm depth reduces splashing at everyday flow rates." },
      { title: "Universal waste", description: "Works with standard 32 mm click-clack waste couplings." },
    ],
    specs: [
      { label: "Dimensions", value: "Ø 600 × H 155 mm" },
      { label: "Material", value: "Vitreous china" },
      { label: "Installation", value: "Countertop" },
      { label: "Tap hole", value: "None (wall / deck mixer)" },
      { label: "Overflow", value: "No" },
      { label: "Weight", value: "11 kg" },
    ],
    finishes: ceramicFinishes,
    highlights: [
      { title: "Shaped like a ripple", body: "The profile follows the curve of a falling drop, rising gently to a crisp edge." },
      { title: "Thin where it matters", body: "Precision casting lets the rim stay just 8 mm while the base stays strong." },
      { title: "Glaze that stays new", body: "A dense, non-porous surface resists stains, limescale and bacteria." },
      { title: "Pairs with Arc", body: "Designed alongside the Arc tall mixer for a perfectly balanced counter." },
    ],
    seoKeywords: "round vessel basin, countertop wash basin, ceramic vessel sink, thin rim basin",
  },
  {
    slug: "slate-rectangular-basin",
    name: "Slate Rectangular Basin",
    code: "AQ-WB-214",
    category: "wash-basins",
    tagline: "Architecture for the counter.",
    shortDescription: "Rectangular counter basin in matte black ceramic with soft internal radii and a gold waste.",
    description:
      "Slate brings architectural lines to the vanity. Crisp outer edges meet soft internal radii, making it easy to clean while keeping a bold, graphic silhouette.\n\nThe matte black glaze is fused at high temperature for a velvet touch that does not fade or scratch with daily use.",
    isFeatured: true,
    features: [
      { title: "Velvet matte glaze", description: "Fused at kiln temperature for a durable, fingerprint-resistant finish." },
      { title: "Soft inner radii", description: "Rounded internal corners leave nowhere for dirt to hide." },
      { title: "Generous basin", description: "600 mm width gives ample room for daily routines." },
      { title: "Coordinated waste", description: "Supplied with a matching brushed gold click waste." },
    ],
    specs: [
      { label: "Dimensions", value: "600 × 400 × 140 mm" },
      { label: "Material", value: "Vitreous china" },
      { label: "Installation", value: "Countertop" },
      { label: "Finish", value: "Matte black" },
      { label: "Overflow", value: "No" },
      { label: "Weight", value: "13 kg" },
    ],
    finishes: [ceramicFinishes[1], ceramicFinishes[0], ceramicFinishes[2]],
    highlights: [
      { title: "Graphic lines", body: "A strict rectangle that anchors the vanity and frames the mixer." },
      { title: "Matte, not delicate", body: "The black glaze is fired, not painted, so it never peels or fades." },
      { title: "Easy to keep clean", body: "Soft internal radii make a quick wipe all the daily care it needs." },
      { title: "Gold accents", body: "A brushed gold waste ties in with the Cubo mixer finish." },
    ],
    seoKeywords: "black wash basin, rectangular basin, matte black sink, countertop basin",
  },
  {
    slug: "aria-wall-hung-wc",
    name: "Aria Wall-Hung WC",
    code: "AQ-WC-310",
    category: "water-closets",
    tagline: "Floats. Flushes. Stays clean.",
    shortDescription: "Rimless wall-hung toilet with a tornado flush, slim soft-close seat and concealed fixings.",
    description:
      "Aria floats above the floor for a lighter look and effortless cleaning underneath. The rimless bowl uses a powerful tornado flush that rinses the entire surface with as little as 3 litres.\n\nA slim, quick-release soft-close seat completes a design that is as practical as it is calm.",
    isFeatured: true,
    features: [
      { title: "Rimless bowl", description: "No hidden rim means no hidden dirt — every surface is visible and easy to clean." },
      { title: "Tornado flush", description: "Swirling water rinses the whole bowl quietly with a 4.5/3 L dual flush." },
      { title: "Soft-close seat", description: "Slim duroplast seat with quick-release hinges." },
      { title: "Concealed fixing", description: "No visible bolts for a perfectly clean silhouette." },
    ],
    specs: [
      { label: "Dimensions", value: "540 × 360 × 380 mm" },
      { label: "Flush volume", value: "4.5 / 3 L dual" },
      { label: "Installation", value: "Wall-hung, concealed frame" },
      { label: "Seat", value: "Soft-close, quick release" },
      { label: "Material", value: "Vitreous china" },
      { label: "Weight", value: "22 kg" },
    ],
    finishes: ceramicFinishes,
    highlights: [
      { title: "Lighter by design", body: "Wall-mounted on a concealed frame, Aria leaves the floor open and clean." },
      { title: "No rim, no compromise", body: "The open rimless bowl is fully glazed for perfect hygiene." },
      { title: "A quieter flush", body: "Directed water flow creates a swirling rinse that is powerful yet calm." },
      { title: "Seat that settles", body: "Soft-close hinges lower the seat gently, every time." },
    ],
    seoKeywords: "wall hung toilet, rimless wc, wall mounted commode, soft close toilet",
  },
  {
    slug: "nova-one-piece-wc",
    name: "Nova One-Piece WC",
    code: "AQ-WC-402",
    category: "water-closets",
    tagline: "One seamless form.",
    shortDescription: "Floor-standing one-piece toilet with integrated cistern and siphonic dual flush.",
    description:
      "Nova unifies bowl and cistern into a single seamless form, eliminating joints where dirt collects. Its siphonic dual flush is efficient and whisper quiet.\n\nWith a concealed trap and smooth skirted sides, Nova is the easiest toilet to keep spotless.",
    isFeatured: false,
    features: [
      { title: "One-piece body", description: "Bowl and cistern cast as one piece — no joints, no gaps." },
      { title: "Skirted trapway", description: "Smooth concealed trap for a clean, modern profile." },
      { title: "Siphonic flush", description: "Efficient 6/3 L dual flush with quiet fill valve." },
      { title: "Comfort height", description: "420 mm seat height for easier sitting and standing." },
    ],
    specs: [
      { label: "Dimensions", value: "690 × 380 × 780 mm" },
      { label: "Flush volume", value: "6 / 3 L dual" },
      { label: "Outlet", value: "S-trap 220 mm / P-trap 180 mm" },
      { label: "Seat height", value: "420 mm" },
      { label: "Material", value: "Vitreous china" },
      { label: "Weight", value: "38 kg" },
    ],
    finishes: [ceramicFinishes[0], ceramicFinishes[1]],
    highlights: [
      { title: "Cast as one", body: "The cistern flows into the bowl without a single seam." },
      { title: "Skirted sides", body: "Smooth flanks hide the trapway and wipe clean in seconds." },
      { title: "Quiet power", body: "A siphonic action pulls water through efficiently and quietly." },
      { title: "Comfort height", body: "A slightly raised seat that suits every member of the family." },
    ],
    seoKeywords: "one piece toilet, floor mounted wc, siphonic toilet, comfort height toilet",
  },
  {
    slug: "arc-basin-mixer",
    name: "Arc Tall Basin Mixer",
    code: "AQ-FM-118",
    category: "faucets",
    tagline: "A single line of water.",
    shortDescription: "Tall single-lever basin mixer with an arched spout, for vessel basins. Solid brass, mirror chrome.",
    description:
      "Arc draws one elegant line from counter to water. The tall body is sized for vessel basins and the arched spout delivers a soft, aerated stream right to the centre of the bowl.\n\nInside, a 35 mm ceramic disc cartridge provides smooth, drip-free control for years.",
    isFeatured: true,
    features: [
      { title: "Solid brass body", description: "Lead-free brass forged for strength and longevity." },
      { title: "Ceramic cartridge", description: "35 mm ceramic discs for smooth, drip-free control." },
      { title: "Aerated stream", description: "Soft, splash-free flow at 5 L/min." },
      { title: "Multi-layer plating", description: "Mirror chrome over nickel for lasting shine." },
    ],
    specs: [
      { label: "Height", value: "330 mm" },
      { label: "Spout reach", value: "220 mm" },
      { label: "Flow rate", value: "5 L/min @ 3 bar" },
      { label: "Cartridge", value: "35 mm ceramic disc" },
      { label: "Material", value: "Lead-free brass" },
      { label: "Installation", value: "Deck mounted, single hole" },
    ],
    finishes: metalFinishes,
    highlights: [
      { title: "One continuous arc", body: "The spout curves in a single gesture from body to outlet." },
      { title: "Precision control", body: "A ceramic cartridge gives fingertip control of flow and temperature." },
      { title: "Soft water", body: "An integrated aerator mixes air for a gentle, efficient stream." },
      { title: "Made to last", body: "Lead-free solid brass with multi-layer chrome plating." },
    ],
    seoKeywords: "tall basin mixer, vessel basin faucet, single lever mixer, chrome tap",
  },
  {
    slug: "cubo-square-mixer",
    name: "Cubo Square Mixer",
    code: "AQ-FM-207",
    category: "faucets",
    tagline: "Geometry in brushed gold.",
    shortDescription: "Square single-lever basin mixer in brushed gold PVD with a flat cascade spout.",
    description:
      "Cubo is pure geometry: a square body, a flat spout and a slim lever. Its brushed gold finish is applied with PVD, making it far harder and more scratch resistant than ordinary plating.\n\nThe flat spout delivers a calm cascade of water that complements rectangular basins like Slate.",
    isFeatured: true,
    features: [
      { title: "PVD gold finish", description: "Physical vapour deposition for a scratch- and tarnish-resistant surface." },
      { title: "Cascade spout", description: "A flat, wide outlet for a calm waterfall stream." },
      { title: "Slim lever", description: "Precise control with minimal visual weight." },
      { title: "Eco click", description: "A soft stop at 50% flow helps save water." },
    ],
    specs: [
      { label: "Height", value: "210 mm" },
      { label: "Spout reach", value: "160 mm" },
      { label: "Flow rate", value: "6 L/min @ 3 bar" },
      { label: "Finish", value: "Brushed gold PVD" },
      { label: "Material", value: "Lead-free brass" },
      { label: "Installation", value: "Deck mounted, single hole" },
    ],
    finishes: [metalFinishes[1], metalFinishes[0], metalFinishes[2]],
    highlights: [
      { title: "Square, softened", body: "Micro-radii on every edge make the cube pleasant to touch." },
      { title: "A calm cascade", body: "The flat spout lays water down like a small waterfall." },
      { title: "Gold that lasts", body: "PVD coating is up to 10× harder than standard plating." },
      { title: "Save with a click", body: "A tactile mid-point stop encourages lower flow." },
    ],
    seoKeywords: "gold faucet, square basin mixer, brushed gold tap, waterfall faucet",
  },
  {
    slug: "halo-rain-shower",
    name: "Halo Rain Shower",
    code: "AQ-SH-300",
    category: "showers",
    tagline: "Rainfall, on demand.",
    shortDescription: "300 mm round rain shower head with wall arm, anti-limescale nozzles and ultra-slim 8 mm profile.",
    description:
      "Halo turns every shower into a soft summer rainfall. The 300 mm head distributes water evenly through silicone nozzles that simply rub clean of limescale.\n\nAt just 8 mm thick and with a sculpted wall arm, Halo almost disappears into the ceiling line.",
    isFeatured: false,
    features: [
      { title: "300 mm rain head", description: "Full-body coverage with an even rainfall pattern." },
      { title: "Easy-clean nozzles", description: "Silicone nozzles release limescale with a wipe." },
      { title: "8 mm slim profile", description: "A barely-there head that keeps ceilings clean." },
      { title: "Swivel joint", description: "Adjust the angle for perfect positioning." },
    ],
    specs: [
      { label: "Head diameter", value: "300 mm" },
      { label: "Arm length", value: "400 mm" },
      { label: "Flow rate", value: "12 L/min @ 3 bar" },
      { label: "Nozzles", value: "180 silicone" },
      { label: "Material", value: "Stainless steel + brass" },
      { label: "Installation", value: "Wall mounted" },
    ],
    finishes: metalFinishes,
    highlights: [
      { title: "Soft rainfall", body: "180 nozzles shape a gentle, enveloping curtain of water." },
      { title: "Barely there", body: "An 8 mm head and slim arm keep the ceiling line pure." },
      { title: "Rub-clean nozzles", body: "Limescale lifts off silicone nozzles with a fingertip." },
      { title: "Your angle", body: "A ball joint lets you tune the spray direction." },
    ],
    seoKeywords: "rain shower head, overhead shower, round shower head, wall shower arm",
  },
  {
    slug: "linea-shower-column",
    name: "Linea Thermostatic Column",
    code: "AQ-SH-520",
    category: "showers",
    tagline: "Exactly 38°C, every time.",
    shortDescription: "Thermostatic shower column with square rain head, hand shower and safety stop at 38°C.",
    description:
      "Linea combines a square overhead shower, a hand shower and a thermostatic valve in one sleek gunmetal column. The thermostat holds your chosen temperature even when water pressure changes elsewhere in the home.\n\nA safety stop at 38°C protects children and guests from accidental scalding.",
    isFeatured: true,
    features: [
      { title: "Thermostatic valve", description: "Keeps temperature stable within ±1°C." },
      { title: "Safety stop", description: "38°C safety button prevents accidental scalding." },
      { title: "Two outlets", description: "Switch between rain head and hand shower." },
      { title: "Cool-touch body", description: "The valve body stays cool to the touch." },
    ],
    specs: [
      { label: "Height", value: "1100 – 1250 mm adjustable" },
      { label: "Rain head", value: "260 × 260 mm" },
      { label: "Hand shower", value: "3-function" },
      { label: "Valve", value: "Thermostatic, 38°C stop" },
      { label: "Finish", value: "Gunmetal PVD" },
      { label: "Installation", value: "Exposed, wall mounted" },
    ],
    finishes: [metalFinishes[2], metalFinishes[0], metalFinishes[1]],
    highlights: [
      { title: "Set it once", body: "The thermostat holds your perfect temperature, shower after shower." },
      { title: "Safe by default", body: "A 38°C stop protects against sudden hot water." },
      { title: "Rain or hand", body: "Divert between the overhead and hand shower with one turn." },
      { title: "Gunmetal finish", body: "A deep, warm metallic tone with PVD durability." },
    ],
    seoKeywords: "thermostatic shower column, shower panel, rain shower set, gunmetal shower",
  },
  {
    slug: "lune-freestanding-tub",
    name: "Lune Freestanding Bathtub",
    code: "AQ-BT-170",
    category: "bathtubs",
    tagline: "Sculpture you can soak in.",
    shortDescription: "Oval freestanding bathtub with thin 15 mm edges, ergonomic double-ended back slopes.",
    description:
      "Lune is a soft oval that becomes the centrepiece of the room. Its walls taper to a delicate 15 mm edge while the double-ended interior offers a reclined position at either end.\n\nThe solid surface material is warm to the touch and retains heat far longer than acrylic.",
    isFeatured: true,
    modelScale: 1.15,
    features: [
      { title: "15 mm thin edge", description: "A refined rim that makes the tub look light." },
      { title: "Double-ended", description: "Ergonomic back slopes at both ends — share or stretch out." },
      { title: "Heat-retaining", description: "Solid surface keeps water warm for longer." },
      { title: "Repairable surface", description: "Minor scratches can be polished away." },
    ],
    specs: [
      { label: "Dimensions", value: "1700 × 800 × 580 mm" },
      { label: "Capacity", value: "260 L" },
      { label: "Material", value: "Solid surface (stone resin)" },
      { label: "Installation", value: "Freestanding" },
      { label: "Waste", value: "Click waste with overflow" },
      { label: "Weight", value: "95 kg" },
    ],
    finishes: ceramicFinishes,
    highlights: [
      { title: "A soft oval", body: "Lune's continuous curve reads beautifully from every angle." },
      { title: "Room for two", body: "Matching back slopes at both ends make it truly double-ended." },
      { title: "Stays warm", body: "Dense stone resin walls hold heat for longer soaks." },
      { title: "Looks new for years", body: "The matte surface can be refreshed with a gentle polish." },
    ],
    seoKeywords: "freestanding bathtub, oval bathtub, stone resin tub, soaking tub",
  },
  {
    slug: "cove-rectangular-tub",
    name: "Cove Built-in Bathtub",
    code: "AQ-BT-160",
    category: "bathtubs",
    tagline: "Calm, contained, colourful.",
    shortDescription: "Rectangular built-in bathtub in sage matte with a wide deck for mixers and accessories.",
    description:
      "Cove is a generous built-in tub with a wide deck that holds mixers, candles and bottles. Its sage matte finish brings a calm, natural colour into the bathroom.\n\nReinforced walls and an anti-slip floor make Cove a safe, solid everyday bath.",
    isFeatured: false,
    modelScale: 1.15,
    features: [
      { title: "Wide deck", description: "60 mm deck for deck-mounted mixers and accessories." },
      { title: "Anti-slip floor", description: "Subtle texture for a safer footing." },
      { title: "Coloured finish", description: "Sage matte through-coloured surface." },
      { title: "Reinforced shell", description: "Rigid walls with adjustable support feet." },
    ],
    specs: [
      { label: "Dimensions", value: "1600 × 750 × 550 mm" },
      { label: "Capacity", value: "220 L" },
      { label: "Material", value: "Reinforced acrylic" },
      { label: "Installation", value: "Built-in / corner" },
      { label: "Finish", value: "Sage matte" },
      { label: "Weight", value: "42 kg" },
    ],
    finishes: [ceramicFinishes[2], ceramicFinishes[0], ceramicFinishes[1]],
    highlights: [
      { title: "A deck that works", body: "A wide rim gives room for mixers and everything you need." },
      { title: "Natural colour", body: "Sage matte softens the room with a calm botanical tone." },
      { title: "Sure footing", body: "A textured floor reduces slips without feeling rough." },
      { title: "Built solid", body: "A reinforced shell feels firm and quiet underfoot." },
    ],
    seoKeywords: "built in bathtub, rectangular bathtub, coloured bathtub, sage bathroom",
  },
  {
    slug: "marmo-statuario-tile",
    name: "Marmo Statuario Slab",
    code: "AQ-TL-6060",
    category: "tiles",
    tagline: "Marble, perfected in porcelain.",
    shortDescription: "600 × 600 mm porcelain tile with Statuario marble look, rectified edges and polished finish.",
    description:
      "Marmo captures the white depth and fine grey veining of Statuario marble in a porcelain tile that never stains or etches. Rectified edges allow 1.5 mm joints for a near-seamless surface.\n\nUse it on walls and floors to wrap the entire washroom in marble.",
    isFeatured: false,
    features: [
      { title: "Marble look", description: "High-definition digital print with natural vein variation." },
      { title: "Rectified edges", description: "Precisely cut for minimal 1.5 mm grout joints." },
      { title: "Stain-proof", description: "Water absorption below 0.5% — no sealing needed." },
      { title: "Walls & floors", description: "Suitable for interior walls and floors." },
    ],
    specs: [
      { label: "Size", value: "600 × 600 mm" },
      { label: "Thickness", value: "9 mm" },
      { label: "Finish", value: "Polished / Matte" },
      { label: "Water absorption", value: "< 0.5%" },
      { label: "Edges", value: "Rectified" },
      { label: "Use", value: "Interior walls and floors" },
    ],
    finishes: [
      { name: "Statuario White", hex: "#ebe7e1" },
      { name: "Grigio", hex: "#8d8a84" },
      { name: "Nero", hex: "#1d1d20" },
    ],
    highlights: [
      { title: "Veined like stone", body: "Each face has natural variation, just like quarried marble." },
      { title: "Almost seamless", body: "Rectified edges allow joints as fine as 1.5 mm." },
      { title: "Zero maintenance", body: "Porcelain never needs sealing and resists every stain." },
      { title: "Floor to ceiling", body: "Wrap walls and floors in one continuous material." },
    ],
    seoKeywords: "marble look tiles, statuario porcelain, 600x600 tiles, bathroom floor tiles",
  },
  {
    slug: "terra-hex-mosaic",
    name: "Terra Hex Mosaic",
    code: "AQ-TL-HX10",
    category: "tiles",
    tagline: "Handmade warmth.",
    shortDescription: "Hexagonal terracotta-tone mosaic on mesh, with handcrafted glaze variation.",
    description:
      "Terra brings warmth and texture with hexagonal tiles in an earthy terracotta tone, accented by white. Each tile has a slightly varied glaze for a handmade character.\n\nSupplied on mesh sheets for fast, precise installation on floors and feature walls.",
    isFeatured: false,
    features: [
      { title: "Hexagon format", description: "100 mm hexagons for a classic honeycomb pattern." },
      { title: "Handcrafted glaze", description: "Subtle tone variation from tile to tile." },
      { title: "Mesh-mounted", description: "Sheets install quickly with consistent joints." },
      { title: "Slip resistant", description: "R10 matte surface suitable for bathroom floors." },
    ],
    specs: [
      { label: "Tile size", value: "100 mm hexagon" },
      { label: "Sheet size", value: "300 × 260 mm" },
      { label: "Thickness", value: "8 mm" },
      { label: "Finish", value: "Matte, R10" },
      { label: "Material", value: "Glazed porcelain" },
      { label: "Use", value: "Floors and feature walls" },
    ],
    finishes: [
      { name: "Terracotta", hex: "#b9694b" },
      { name: "Chalk", hex: "#f4f2ee" },
      { name: "Sage", hex: "#9fae9a" },
    ],
    highlights: [
      { title: "Honeycomb rhythm", body: "Hexagons create a pattern that feels organic and alive." },
      { title: "A handmade look", body: "Glaze variation gives every sheet a crafted character." },
      { title: "Fast to fit", body: "Mesh-mounted sheets keep joints even and installation quick." },
      { title: "Safe underfoot", body: "An R10 matte surface adds grip on wet floors." },
    ],
    seoKeywords: "hexagon mosaic tiles, terracotta tiles, bathroom floor mosaic, hex tiles",
  },
];

// Hero slides shown on the home page (media generated by `npm run assets:render`).
export const seedHeroSlides = [
  {
    eyebrow: "New collection 2027",
    title: "Ceramic, sculpted for *calm*",
    subtitle: "Basins, closets, faucets and surfaces designed as one family for the modern washroom.",
    mediaType: "VIDEO",
    mediaUrl: "/seed/hero/hero-loop.mp4",
    posterUrl: "/seed/hero/hero-loop-poster.jpg",
    ctaLabel: "Explore products",
    ctaHref: "/products",
    align: "left",
  },
  {
    eyebrow: "Interactive 3D",
    title: "Turn it. Zoom it. *Feel* it.",
    subtitle: "Every product can be explored in real-time 3D, right in your browser.",
    mediaType: "MODEL",
    mediaUrl: "/seed/models/orbit-vessel-basin.glb",
    posterUrl: null,
    ctaLabel: "See Orbit basin",
    ctaHref: "/products/orbit-vessel-basin",
    align: "left",
  },
  {
    eyebrow: "Surfaces",
    title: "Marble, perfected in *porcelain*",
    subtitle: "Large-format slabs and handcrafted mosaics that complete the room.",
    mediaType: "IMAGE",
    mediaUrl: "/seed/hero/hero-2.jpg",
    posterUrl: null,
    ctaLabel: "View tiles",
    ctaHref: "/collections/tiles",
    align: "center",
  },
] as const;
