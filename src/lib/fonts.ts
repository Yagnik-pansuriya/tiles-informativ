import {
  Bodoni_Moda,
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Serif_Display,
  Fraunces,
  Instrument_Serif,
  Inter,
  Italiana,
  Manrope,
  Outfit,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Sora,
  Space_Grotesk,
  Syne,
  Unbounded,
  Urbanist,
} from "next/font/google";
import type { FontKey } from "@/lib/settings-schema";

// All selectable fonts are registered once; the browser only downloads the ones in use.
const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--f-manrope", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--f-outfit", display: "swap", preload: false });
const sora = Sora({ subsets: ["latin"], variable: "--f-sora", display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--f-space-grotesk", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", display: "swap", preload: false });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--f-cormorant",
  display: "swap",
});
const dmSerif = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--f-dm-serif", display: "swap", preload: false });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-fraunces", display: "swap", preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", display: "swap", preload: false });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--f-instrument-serif",
  display: "swap",
  preload: false,
});
const syne = Syne({ subsets: ["latin"], variable: "--f-syne", display: "swap", preload: false });
const unbounded = Unbounded({ subsets: ["latin"], variable: "--f-unbounded", display: "swap", preload: false });
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-bodoni", display: "swap", preload: false });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-plus-jakarta", display: "swap", preload: false });
const urbanist = Urbanist({ subsets: ["latin"], variable: "--f-urbanist", display: "swap", preload: false });
const italiana = Italiana({ subsets: ["latin"], weight: "400", variable: "--f-italiana", display: "swap", preload: false });

export const fontVariables = [
  inter,
  manrope,
  outfit,
  sora,
  spaceGrotesk,
  playfair,
  cormorant,
  dmSerif,
  fraunces,
  bricolage,
  instrument,
  syne,
  unbounded,
  bodoni,
  jakarta,
  urbanist,
  italiana,
]
  .map((f) => f.variable)
  .join(" ");

export const fontVar = (key: FontKey) => `var(--f-${key})`;
