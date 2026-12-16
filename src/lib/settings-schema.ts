// Settings shapes + defaults. Shared by server (validation) and admin forms.
import { z } from "zod";
import { ABOUT_IMAGE_SLOTS, layoutSchema } from "./image-layout";

export const FONT_OPTIONS = [
  "inter",
  "manrope",
  "outfit",
  "sora",
  "space-grotesk",
  "playfair",
  "cormorant",
  "dm-serif",
  "fraunces",
  "bricolage",
  "instrument-serif",
  "syne",
  "unbounded",
  "bodoni",
  "plus-jakarta",
  "urbanist",
  "italiana",
] as const;
export type FontKey = (typeof FONT_OPTIONS)[number];

export const FONT_LABELS: Record<FontKey, string> = {
  inter: "Inter (clean sans)",
  manrope: "Manrope (modern sans)",
  outfit: "Outfit (geometric sans)",
  sora: "Sora (techy sans)",
  "space-grotesk": "Space Grotesk (editorial sans)",
  playfair: "Playfair Display (luxury serif)",
  cormorant: "Cormorant Garamond (elegant serif)",
  "dm-serif": "DM Serif Display (bold serif)",
  fraunces: "Fraunces (soft display serif)",
  bricolage: "Bricolage Grotesque (expressive sans)",
  "instrument-serif": "Instrument Serif (editorial serif)",
  syne: "Syne (art-gallery sans)",
  unbounded: "Unbounded (wide display sans)",
  bodoni: "Bodoni Moda (fashion serif)",
  "plus-jakarta": "Plus Jakarta Sans (friendly sans)",
  urbanist: "Urbanist (minimal sans)",
  italiana: "Italiana (thin luxury serif)",
};

const str = (d = "") => z.string().trim().max(5000).catch(d).default(d);
const hex = (d: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .catch(d)
    .default(d);

export const HOME_SECTIONS = [
  "marquee",
  "showcase",
  "categories",
  "story",
  "gallery",
  "stats",
  "cta",
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number];

export const HOME_SECTION_LABELS: Record<HomeSectionId, string> = {
  marquee: "Scrolling marquee strip",
  showcase: "3D product showcase (scroll story)",
  categories: "Collections grid",
  story: "Brand story / about block",
  gallery: "Horizontal product gallery",
  stats: "Numbers / stats",
  cta: "Call to action",
};

// Header (and footer "Explore") menu links. Admin can show/hide, rename and reorder them.
export const NAV_ITEMS = ["home", "products", "collections", "catalogue", "about", "contact"] as const;
export type NavItemId = (typeof NAV_ITEMS)[number];

export const NAV_ITEM_META: Record<NavItemId, { href: string; label: string }> = {
  home: { href: "/", label: "Home" },
  products: { href: "/products", label: "Products" },
  collections: { href: "/collections", label: "Collections" },
  catalogue: { href: "/catalogue", label: "Catalogue" },
  about: { href: "/about", label: "About" },
  contact: { href: "/contact", label: "Contact" },
};

// Collections is hidden from the menu by default (client requirement); admin can switch it back on.
const DEFAULT_NAV = NAV_ITEMS.map((id) => ({ id, label: NAV_ITEM_META[id].label, enabled: id !== "collections" }));

const navItemsSchema = z
  .array(z.object({ id: z.enum(NAV_ITEMS), label: z.string().trim().max(40).catch(""), enabled: z.boolean().catch(true) }))
  .catch(DEFAULT_NAV)
  .default(DEFAULT_NAV)
  // Keep every link exactly once, even if the saved list is old or incomplete.
  .transform((items) => {
    const seen = new Set<NavItemId>();
    const out = items.filter((i) => !seen.has(i.id) && seen.add(i.id));
    for (const d of DEFAULT_NAV) if (!seen.has(d.id)) out.push(d);
    return out.map((i) => ({ ...i, label: i.label || NAV_ITEM_META[i.id].label }));
  });

const ABOUT_STATEMENT = "Better living is our belief — it guides every product we design and every promise we keep.";

const ABOUT_PILLARS = [
  {
    title: "Vision",
    lead: "To be a global sanitaryware brand known for innovation, quality and customer satisfaction.",
    body: "We want to take our products into more international markets, combining design, technology and sustainability, so that our name stands for excellence in every washroom it reaches.",
  },
  {
    title: "Mission",
    lead: "To elevate everyday living with premium, innovative and stylish sanitaryware.",
    body: "We pair function with aesthetics for modern homes and commercial spaces, using advanced manufacturing, responsible practices and customer-focused service to build a brand people trust.",
  },
  {
    title: "Production",
    lead: "Advanced technology, skilled craftsmanship and strict quality control.",
    body: "Our plants are built for precision and durability, with a focus on efficiency, eco-friendly processes and water-saving design across one piece closets, wall hung closets, basins and more.",
  },
];

// Per-device size / crop of each About page image. Missing slots (older saves) get their defaults.
const imageLayouts = z.preprocess(
  (x) => (x && typeof x === "object" ? x : {}),
  z.object({
    banner: layoutSchema(ABOUT_IMAGE_SLOTS.banner.defaults),
    gallery: layoutSchema(ABOUT_IMAGE_SLOTS.gallery.defaults),
    map: layoutSchema(ABOUT_IMAGE_SLOTS.map.defaults),
    certificates: layoutSchema(ABOUT_IMAGE_SLOTS.certificates.defaults),
    certificateWall: layoutSchema(ABOUT_IMAGE_SLOTS.certificateWall.defaults),
    journey: layoutSchema(ABOUT_IMAGE_SLOTS.journey.defaults),
  }),
);

// Extra footer link columns. Links are one per line: "Label | /link".
const footerColumn = z.object({ title: z.string().trim().max(60).catch(""), links: z.string().max(3000).catch("") });

export const settingsSchemas = {
  catalogue: z.object({
    // Domains this site is served from. A downloaded catalogue links to the domain it was downloaded from,
    // as long as that domain is listed here (otherwise the main site URL is used).
    domains: z.array(z.string().trim().toLowerCase().max(253)).catch([]).default([]),
    pageTitle: str("Download our catalogue"),
    pageIntro: str("Every product in one PDF. Scan the QR code next to a product to open its page, specifications and 3D view."),
  }),
  nav: z.object({
    items: navItemsSchema,
    showCta: z.boolean().catch(true).default(true),
    ctaLabel: str("Visit showroom"),
    ctaHref: str("/contact"),
  }),
  brand: z.object({
    siteName: str("Selloza Sanitaryware"),
    tagline: str("Sanitaryware & bath design, crafted in ceramic."),
    logoUrl: str(""),
    faviconUrl: str(""),
    footerText: str("Premium ceramic sanitaryware, faucets and surfaces for modern washrooms."),
  }),
  theme: z.object({
    // Id of the preset the colours came from ("custom" once edited by hand).
    preset: str("obsidian-gold"),
    mode: z.enum(["dark", "light"]).catch("dark").default("dark"),
    background: hex("#0b0c0e"),
    surface: hex("#15171b"),
    foreground: hex("#f3efe8"),
    muted: hex("#9a958c"),
    primary: hex("#d6b98c"),
    accent: hex("#7fb2c9"),
    fontHeading: z.enum(FONT_OPTIONS).catch("cormorant").default("cormorant"),
    fontBody: z.enum(FONT_OPTIONS).catch("manrope").default("manrope"),
    radius: z.coerce.number().min(0).max(40).catch(18).default(18),
    enable3d: z.boolean().catch(true).default(true),
    grain: z.boolean().catch(true).default(true),
    cursor: z.boolean().catch(true).default(true),
    preloader: z.boolean().catch(true).default(true),
  }),
  contact: z.object({
    email: str("info@sellozasanitaryware.com"),
    phone: str("+91 00000 00000"),
    whatsapp: str(""),
    address: str("Showroom address, City, State, Country"),
    hours: str("Mon – Sat · 10:00 – 19:00"),
    mapEmbedUrl: str(""),
  }),
  social: z.object({
    instagram: str(""),
    facebook: str(""),
    youtube: str(""),
    linkedin: str(""),
    x: str(""),
    pinterest: str(""),
  }),
  seo: z.object({
    defaultTitle: str("Selloza Sanitaryware — Premium Ceramic Sanitaryware"),
    titleTemplate: str("%s | Selloza Sanitaryware"),
    defaultDescription: str(
      "Explore premium ceramic wash basins, water closets, faucets, showers, bathtubs and tiles. Designed for modern washrooms.",
    ),
    keywords: str("sanitaryware, ceramic wash basin, water closet, faucets, shower, bathtub, bathroom tiles, washroom design"),
    ogImage: str("/catalogue/brand/og.jpg"),
    twitterHandle: str(""),
    googleVerification: str(""),
    bingVerification: str(""),
    organizationName: str("Selloza Sanitaryware"),
    gaMeasurementId: str(""),
    allowIndexing: z.boolean().catch(true).default(true),
  }),
  home: z.object({
    sections: z
      .array(z.object({ id: z.enum(HOME_SECTIONS), enabled: z.boolean() }))
      .catch(HOME_SECTIONS.map((id) => ({ id, enabled: true })))
      .default(HOME_SECTIONS.map((id) => ({ id, enabled: true }))),
    marqueeItems: z
      .array(z.string())
      .catch(["Vitreous China", "Anti-bacterial Glaze", "Rimless Flush", "Ceramic Cartridges", "Matte & Gloss Finishes", "Large-format Tiles"])
      .default(["Vitreous China", "Anti-bacterial Glaze", "Rimless Flush", "Ceramic Cartridges", "Matte & Gloss Finishes", "Large-format Tiles"]),
    showcaseEyebrow: str("Signature pieces"),
    showcaseTitle: str("Sculpted for everyday ritual"),
    categoriesTitle: str("Explore the collections"),
    categoriesSubtitle: str("Every surface of the washroom, designed as one family."),
    storyEyebrow: str("Our craft"),
    storyTitle: str("Fired at 1200°C. Finished by hand."),
    storyBody: str(
      "Each piece begins as liquid clay, is cast, dried and fired to vitreous strength, then glazed for a surface that stays brilliant for decades. We obsess over curves, water flow and the quiet details you feel every day.",
    ),
    storyImage: str("/catalogue/brand/glazing.webp"),
    galleryTitle: str("The full range"),
    stats: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .catch([
        { value: "25+", label: "Years of ceramic craft" },
        { value: "400+", label: "Designs in the range" },
        { value: "1200°C", label: "Kiln firing temperature" },
        { value: "10 yr", label: "Glaze warranty" },
      ])
      .default([
        { value: "25+", label: "Years of ceramic craft" },
        { value: "400+", label: "Designs in the range" },
        { value: "1200°C", label: "Kiln firing temperature" },
        { value: "10 yr", label: "Glaze warranty" },
      ]),
    ctaTitle: str("Visit the experience centre"),
    ctaBody: str("See, touch and compare every finish in person. Our team will help you plan the complete washroom."),
    ctaLabel: str("Get directions"),
    ctaHref: str("/contact"),
  }),
  about: z.object({
    title: str("Designing the modern washroom"),
    intro: str("We create ceramic sanitaryware, faucets and surfaces that bring calm, hygiene and lasting beauty into everyday spaces."),
    body: str(
      "From a single basin to a complete hotel project, our collections are designed as one family — matching curves, finishes and details across every piece.\n\nOur ceramic is fired at high temperature for strength and low water absorption, then sealed with a smooth, easy-clean glaze. Faucets use ceramic disc cartridges for drip-free performance, and every product is tested before it leaves the factory.",
    ),
    image: str("/catalogue/brand/factory-front.webp"),
    values: z
      .array(z.object({ title: z.string(), description: z.string() }))
      .catch([
        { title: "Design", description: "Proportions and curves refined over hundreds of prototypes." },
        { title: "Durability", description: "Vitreous china and solid brass built for decades of daily use." },
        { title: "Hygiene", description: "Rimless bowls and smooth glazes that keep bacteria at bay." },
      ])
      .default([
        { title: "Design", description: "Proportions and curves refined over hundreds of prototypes." },
        { title: "Durability", description: "Vitreous china and solid brass built for decades of daily use." },
        { title: "Hygiene", description: "Rimless bowls and smooth glazes that keep bacteria at bay." },
      ]),
    // Photo strip (factory, production) shown under the story.
    gallery: z.array(z.string()).catch([]).default([]),
    // "Global presence" list; empty hides the section.
    countries: z.array(z.string()).catch([]).default([]),
    mapImage: str("/catalogue/brand/world-map.webp"),
    certifications: z.array(z.object({ title: z.string(), description: z.string() })).catch([]).default([]),
    certificatesImage: str("/catalogue/brand/certificates.webp"),
    // Bold brand statement above the story text; empty hides it.
    statement: str(ABOUT_STATEMENT),
    // Button under the page title; empty label hides it.
    ctaLabel: str("Get a quote"),
    ctaHref: str("/contact"),
    // Vision / Mission / Production style blocks; empty list hides the section.
    pillars: z
      .array(z.object({ title: z.string().catch(""), lead: z.string().catch(""), body: z.string().catch("") }))
      .catch(ABOUT_PILLARS)
      .default(ABOUT_PILLARS),
    // "Our journey" timeline; empty list hides the section.
    journeyTitle: str("Our journey through milestones"),
    journeyIntro: str(""),
    journey: z
      .array(z.object({ year: z.string().catch(""), title: z.string().catch(""), description: z.string().catch(""), image: z.string().catch("") }))
      .catch([])
      .default([]),
    // Certificate scans shown as a clickable wall (opens full size).
    certificatesTitle: str("Certificates"),
    certificateGallery: z.array(z.string()).catch([]).default([]),
    imageLayout: imageLayouts,
  }),
  // Every block of the site footer. Contact details come from the contact group, the description from brand.footerText.
  footer: z.object({
    showCta: z.boolean().catch(true).default(true),
    ctaEyebrow: str("Let's talk"),
    ctaTitle: str("Planning a washroom? *Come and see it in person.*"),
    ctaButtonLabel: str("Visit the showroom ↗"),
    ctaButtonHref: str("/contact"),
    showBrand: z.boolean().catch(true).default(true),
    showSocial: z.boolean().catch(true).default(true),
    showCollections: z.boolean().catch(true).default(true),
    collectionsTitle: str("Collections"),
    showExplore: z.boolean().catch(true).default(true),
    exploreTitle: str("Explore"),
    // Empty: follow the header menu. Otherwise one "Label | /link" per line.
    exploreLinks: str(""),
    columns: z.array(footerColumn).catch([]).default([]),
    showContact: z.boolean().catch(true).default(true),
    contactTitle: str("Showroom"),
    showAddress: z.boolean().catch(true).default(true),
    showHours: z.boolean().catch(true).default(true),
    showPhone: z.boolean().catch(true).default(true),
    showEmail: z.boolean().catch(true).default(true),
    showWhatsapp: z.boolean().catch(false).default(false),
    showBottomBar: z.boolean().catch(true).default(true),
    // {year} and {siteName} are filled in.
    copyright: str("© {year} {siteName}. All rights reserved."),
    showTagline: z.boolean().catch(true).default(true),
    showBackToTop: z.boolean().catch(true).default(true),
    showWordmark: z.boolean().catch(true).default(true),
    // Empty: first word of the site name.
    wordmark: str(""),
  }),
};

export type SettingsKey = keyof typeof settingsSchemas;
export const SETTINGS_KEYS = Object.keys(settingsSchemas) as SettingsKey[];

export type SiteSettings = {
  [K in SettingsKey]: z.infer<(typeof settingsSchemas)[K]>;
};

export function parseSettingsGroup<K extends SettingsKey>(key: K, value: unknown): SiteSettings[K] {
  return settingsSchemas[key].parse(value ?? {}) as SiteSettings[K];
}

// Links to show in the site menu, in the admin's order.
export function visibleNavLinks(nav: SiteSettings["nav"]) {
  return nav.items.filter((i) => i.enabled).map((i) => ({ id: i.id, href: NAV_ITEM_META[i.id].href, label: i.label }));
}

// "Label | /link" lines (footer link lists) → links. A line without "|" links to itself.
export function parseLinkLines(text: string) {
  return text
    .split("\n")
    .map((line) => {
      const [label, href] = line.split("|").map((s) => s.trim());
      return { label, href: href || label };
    })
    .filter((l) => l.label);
}

export function isNavEnabled(nav: SiteSettings["nav"], id: NavItemId) {
  return nav.items.some((i) => i.id === id && i.enabled);
}
