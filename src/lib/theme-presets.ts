// Curated public-site themes. Picking one in Admin → Brand & theme copies every field below
// into the theme settings; colours can still be fine-tuned afterwards.
import type { SiteSettings } from "@/lib/settings-schema";

type Theme = SiteSettings["theme"];
export type PresetTheme = Pick<
  Theme,
  "mode" | "background" | "surface" | "foreground" | "muted" | "primary" | "accent" | "fontHeading" | "fontBody" | "radius"
>;
/** brand: derived from the Selloza logo (yellow #FACD0A + black), listed first in admin. */
export type ThemePreset = { id: string; name: string; vibe: string; group?: "brand"; theme: PresetTheme };

// Selloza logo colours. Dark themes use the yellow as the primary (buttons get dark text);
// light themes use black as the primary for readable text/buttons and the yellow as the accent.
const SELLOZA_THEMES: ThemePreset[] = [
  {
    id: "selloza-signature",
    name: "Selloza Signature",
    vibe: "The logo: yellow on black",
    group: "brand",
    theme: { mode: "dark", background: "#0a0a0c", surface: "#151518", foreground: "#f7f5ef", muted: "#9b978d", primary: "#facd0a", accent: "#e8e2d4", fontHeading: "outfit", fontBody: "manrope", radius: 14 },
  },
  {
    id: "selloza-daylight",
    name: "Selloza Daylight",
    vibe: "Brochure pages: white, black, yellow",
    group: "brand",
    theme: { mode: "light", background: "#f7f7f5", surface: "#ffffff", foreground: "#0e0e10", muted: "#6b6b70", primary: "#0e0e10", accent: "#facd0a", fontHeading: "outfit", fontBody: "manrope", radius: 14 },
  },
  {
    id: "selloza-graphite",
    name: "Selloza Graphite",
    vibe: "Showroom grey with yellow light",
    group: "brand",
    theme: { mode: "dark", background: "#1c1d20", surface: "#26282c", foreground: "#f2f1ed", muted: "#a3a199", primary: "#facd0a", accent: "#d9d6cf", fontHeading: "plus-jakarta", fontBody: "inter", radius: 20 },
  },
  {
    id: "selloza-marble",
    name: "Selloza Marble",
    vibe: "Black marble, gold veins, yellow",
    group: "brand",
    theme: { mode: "dark", background: "#08080a", surface: "#121214", foreground: "#f5f3ee", muted: "#8f8b82", primary: "#facd0a", accent: "#b8925a", fontHeading: "playfair", fontBody: "manrope", radius: 8 },
  },
  {
    id: "selloza-ceramic",
    name: "Selloza Ceramic",
    vibe: "Warm white glaze, yellow accents",
    group: "brand",
    theme: { mode: "light", background: "#f4f1ea", surface: "#fbf9f4", foreground: "#1a1916", muted: "#77726a", primary: "#1a1916", accent: "#f2b705", fontHeading: "urbanist", fontBody: "plus-jakarta", radius: 24 },
  },
  {
    id: "selloza-sunlight",
    name: "Selloza Sunlight",
    vibe: "Bold pale yellow with black type",
    group: "brand",
    theme: { mode: "light", background: "#fff6cf", surface: "#fffbe8", foreground: "#111111", muted: "#6d6550", primary: "#111111", accent: "#e0a800", fontHeading: "sora", fontBody: "outfit", radius: 12 },
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  ...SELLOZA_THEMES,
  // ---- Dark ----
  {
    id: "obsidian-gold",
    name: "Obsidian Gold",
    vibe: "Classic luxury, brass on black",
    theme: { mode: "dark", background: "#0b0c0e", surface: "#15171b", foreground: "#f3efe8", muted: "#9a958c", primary: "#d6b98c", accent: "#7fb2c9", fontHeading: "cormorant", fontBody: "manrope", radius: 18 },
  },
  {
    id: "midnight-glaze",
    name: "Midnight Glaze",
    vibe: "Deep ink blue with warm glints",
    theme: { mode: "dark", background: "#070b14", surface: "#0f1626", foreground: "#e9eefb", muted: "#8896b3", primary: "#86adff", accent: "#f0c58a", fontHeading: "fraunces", fontBody: "plus-jakarta", radius: 22 },
  },
  {
    id: "emerald-onyx",
    name: "Emerald Onyx",
    vibe: "Jewel-toned spa at night",
    theme: { mode: "dark", background: "#06100d", surface: "#0d1c17", foreground: "#e8f3ee", muted: "#86a398", primary: "#4fd1a5", accent: "#e6c88f", fontHeading: "bodoni", fontBody: "urbanist", radius: 14 },
  },
  {
    id: "aurora",
    name: "Aurora",
    vibe: "Violet and mint, futuristic",
    theme: { mode: "dark", background: "#0b0814", surface: "#151026", foreground: "#f1ecff", muted: "#9b93b8", primary: "#b598ff", accent: "#5ef0d0", fontHeading: "syne", fontBody: "urbanist", radius: 26 },
  },
  {
    id: "ember-kiln",
    name: "Ember Kiln",
    vibe: "Fire-orange, straight from the kiln",
    theme: { mode: "dark", background: "#120a07", surface: "#1e130e", foreground: "#f8ece3", muted: "#a8907f", primary: "#ff8a4c", accent: "#ffc46b", fontHeading: "unbounded", fontBody: "manrope", radius: 20 },
  },
  {
    id: "graphite-sage",
    name: "Graphite Sage",
    vibe: "Calm, botanical, understated",
    theme: { mode: "dark", background: "#101211", surface: "#191c1a", foreground: "#ecefe9", muted: "#959c94", primary: "#a9c7a0", accent: "#d6b98c", fontHeading: "instrument-serif", fontBody: "inter", radius: 16 },
  },
  {
    id: "oceanic",
    name: "Oceanic",
    vibe: "Aqua and sand, water-first",
    theme: { mode: "dark", background: "#041318", surface: "#0a2129", foreground: "#e3f4f7", muted: "#7fa2ab", primary: "#4fd6e6", accent: "#f2d49b", fontHeading: "playfair", fontBody: "outfit", radius: 24 },
  },
  {
    id: "noir-rose",
    name: "Noir Rosé",
    vibe: "Blush on black, boutique hotel",
    theme: { mode: "dark", background: "#0e0a0c", surface: "#1a1216", foreground: "#f7ebef", muted: "#a6929a", primary: "#f2a7bb", accent: "#c9b6ff", fontHeading: "italiana", fontBody: "manrope", radius: 30 },
  },
  {
    id: "carbon-lime",
    name: "Carbon Lime",
    vibe: "Tech-forward, electric accent",
    theme: { mode: "dark", background: "#0b0c0a", surface: "#151713", foreground: "#f0f3e8", muted: "#959a8a", primary: "#c8f25a", accent: "#7ad7ff", fontHeading: "bricolage", fontBody: "bricolage", radius: 12 },
  },
  {
    id: "royal-velvet",
    name: "Royal Velvet",
    vibe: "Plum and gold, opulent",
    theme: { mode: "dark", background: "#0d0716", surface: "#190f27", foreground: "#f4ecfb", muted: "#a395b5", primary: "#e2bf5b", accent: "#9a7dff", fontHeading: "bodoni", fontBody: "plus-jakarta", radius: 18 },
  },
  // ---- Light ----
  {
    id: "porcelain",
    name: "Porcelain Cobalt",
    vibe: "Blue-and-white china, crisp",
    theme: { mode: "light", background: "#f6f5f1", surface: "#ffffff", foreground: "#13151b", muted: "#6b6e76", primary: "#2148d8", accent: "#c09a5c", fontHeading: "fraunces", fontBody: "plus-jakarta", radius: 22 },
  },
  {
    id: "ivory-stone",
    name: "Ivory Stone",
    vibe: "Warm marble and bronze",
    theme: { mode: "light", background: "#f4f1ec", surface: "#fffdf9", foreground: "#1d1c1a", muted: "#78736b", primary: "#93703f", accent: "#4b6f80", fontHeading: "cormorant", fontBody: "manrope", radius: 18 },
  },
  {
    id: "terracotta",
    name: "Terracotta",
    vibe: "Earthy clay, Mediterranean",
    theme: { mode: "light", background: "#f3ebe2", surface: "#fbf6f0", foreground: "#2b1d16", muted: "#8a7262", primary: "#b9532b", accent: "#5f7f5b", fontHeading: "fraunces", fontBody: "outfit", radius: 26 },
  },
  {
    id: "celadon",
    name: "Celadon",
    vibe: "Soft jade glaze, serene",
    theme: { mode: "light", background: "#eef3ef", surface: "#fbfdfb", foreground: "#142019", muted: "#6b7d72", primary: "#2a8463", accent: "#b9813f", fontHeading: "instrument-serif", fontBody: "urbanist", radius: 20 },
  },
  {
    id: "sakura",
    name: "Sakura",
    vibe: "Pink blossom, playful premium",
    theme: { mode: "light", background: "#fbf3f4", surface: "#ffffff", foreground: "#2a1a20", muted: "#8d7680", primary: "#c93a6d", accent: "#6b5bd6", fontHeading: "playfair", fontBody: "plus-jakarta", radius: 28 },
  },
  {
    id: "nordic-fog",
    name: "Nordic Fog",
    vibe: "Scandinavian, cool and airy",
    theme: { mode: "light", background: "#eef1f4", surface: "#ffffff", foreground: "#16202a", muted: "#6b7783", primary: "#2763a8", accent: "#d9784a", fontHeading: "space-grotesk", fontBody: "inter", radius: 14 },
  },
  {
    id: "sandstone",
    name: "Sandstone",
    vibe: "Desert neutrals, editorial",
    theme: { mode: "light", background: "#efe6d8", surface: "#f8f2e8", foreground: "#2a241b", muted: "#85786a", primary: "#80602f", accent: "#3d5a6c", fontHeading: "dm-serif", fontBody: "manrope", radius: 10 },
  },
  {
    id: "lavender-mist",
    name: "Lavender Mist",
    vibe: "Dreamy lilac with honey",
    theme: { mode: "light", background: "#f3f1fa", surface: "#ffffff", foreground: "#1d1830", muted: "#7a7392", primary: "#6345dc", accent: "#d39a3c", fontHeading: "syne", fontBody: "outfit", radius: 24 },
  },
  {
    id: "mono-gallery",
    name: "Mono Gallery",
    vibe: "Black-and-white, brutalist",
    theme: { mode: "light", background: "#fafafa", surface: "#ffffff", foreground: "#0a0a0a", muted: "#6e6e6e", primary: "#0a0a0a", accent: "#ff4d2e", fontHeading: "unbounded", fontBody: "inter", radius: 0 },
  },
  {
    id: "citrus-spa",
    name: "Citrus Spa",
    vibe: "Fresh leaf green, energetic",
    theme: { mode: "light", background: "#f6f7ec", surface: "#ffffff", foreground: "#1b2010", muted: "#757b64", primary: "#4f7d16", accent: "#e8922c", fontHeading: "bricolage", fontBody: "urbanist", radius: 18 },
  },
];

export function matchPreset(theme: Theme): string {
  const found = THEME_PRESETS.find((p) =>
    (Object.keys(p.theme) as (keyof PresetTheme)[]).every((k) => String(p.theme[k]).toLowerCase() === String(theme[k]).toLowerCase()),
  );
  return found?.id ?? "custom";
}
