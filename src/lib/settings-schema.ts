// Settings shapes + defaults. Shared by server (validation) and admin forms.
import { z } from "zod";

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

// Size of an image on each screen size. height 0 = automatic (the image's own proportions).
// width is % of the available space (single images); cols is images per row (photo grids).
export const DEVICES = ["mobile", "tablet", "desktop"] as const;
export type Device = (typeof DEVICES)[number];
export const DEVICE_META: Record<Device, { label: string; width: number; min: number }> = {
  mobile: { label: "Mobile", width: 390, min: 0 },
  tablet: { label: "Tablet", width: 820, min: 768 },
  desktop: { label: "Laptop", width: 1440, min: 1024 },
};
export const IMAGE_FITS = ["cover", "contain"] as const;
export const IMAGE_POSITIONS = ["center", "top", "bottom", "left", "right"] as const;
export const IMAGE_ALIGNS = ["left", "center", "right"] as const;

const deviceSize = (d: { height: number; width?: number; cols?: number }) =>
  z
    .object({
      height: z.coerce.number().int().min(0).max(1600).catch(d.height),
      width: z.coerce.number().int().min(20).max(100).catch(d.width ?? 100),
      cols: z.coerce.number().int().min(1).max(6).catch(d.cols ?? 1),
    })
    .catch({ width: 100, cols: 1, ...d })
    .default({ width: 100, cols: 1, ...d });

type LayoutDefaults = { fit: (typeof IMAGE_FITS)[number]; mobile: { height: number; cols?: number }; tablet: { height: number; cols?: number }; desktop: { height: number; cols?: number } };
const imageLayout = (d: LayoutDefaults) => {
  const s = z.object({
    fit: z.enum(IMAGE_FITS).catch(d.fit).default(d.fit),
    position: z.enum(IMAGE_POSITIONS).catch("center").default("center"),
    align: z.enum(IMAGE_ALIGNS).catch("center").default("center"),
    mobile: deviceSize(d.mobile),
    tablet: deviceSize(d.tablet),
    desktop: deviceSize(d.desktop),
  });
  return s.catch(() => s.parse({})).default(() => s.parse({}));
};
export type ImageLayout = z.infer<ReturnType<typeof imageLayout>>;

const aboutImageSizes = z.object({
  banner: imageLayout({ fit: "cover", mobile: { height: 480 }, tablet: { height: 420 }, desktop: { height: 560 } }),
  gallery: imageLayout({ fit: "cover", mobile: { height: 220, cols: 2 }, tablet: { height: 260, cols: 4 }, desktop: { height: 380, cols: 4 } }),
  map: imageLayout({ fit: "contain", mobile: { height: 0 }, tablet: { height: 0 }, desktop: { height: 0 } }),
  certificates: imageLayout({ fit: "contain", mobile: { height: 0 }, tablet: { height: 0 }, desktop: { height: 0 } }),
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
    // Image sizes per screen size (mobile / tablet / laptop), set in admin with a live preview.
    imageSizes: aboutImageSizes.catch(() => aboutImageSizes.parse({})).default(() => aboutImageSizes.parse({})),
  }),
  footer: z.object({
    // Big call-to-action row at the top of the footer.
    showCta: z.boolean().catch(true).default(true),
    ctaEyebrow: str("Let's talk"),
    ctaTitle: str("Planning a washroom? *Come and see it in person.*"),
    ctaLabel: str("Visit the showroom ↗"),
    ctaHref: str("/contact"),
    // Columns.
    showSocial: z.boolean().catch(true).default(true),
    showCollections: z.boolean().catch(true).default(true),
    collectionsTitle: str("Collections"),
    showExplore: z.boolean().catch(true).default(true),
    exploreTitle: str("Explore"),
    linksTitle: str("Quick links"),
    links: z
      .array(z.object({ label: z.string().trim().max(80).catch(""), href: z.string().trim().max(500).catch("") }))
      .catch([])
      .default([]),
    showContact: z.boolean().catch(true).default(true),
    contactTitle: str("Showroom"),
    // Bottom bar. {year}, {site} and {tagline} are replaced on the site.
    copyright: str("© {year} {site}. All rights reserved."),
    bottomText: str("{tagline}"),
    showBackToTop: z.boolean().catch(true).default(true),
    // Oversized brand word at the very bottom; empty text = first word of the site name.
    showWordmark: z.boolean().catch(true).default(true),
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

export function isNavEnabled(nav: SiteSettings["nav"], id: NavItemId) {
  return nav.items.some((i) => i.id === id && i.enabled);
}
