import {
  Cormorant_Garamond,
  DM_Serif_Display,
  Inter,
  Manrope,
  Outfit,
  Playfair_Display,
  Sora,
  Space_Grotesk,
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

export const fontVariables = [inter, manrope, outfit, sora, spaceGrotesk, playfair, cormorant, dmSerif]
  .map((f) => f.variable)
  .join(" ");

export const fontVar = (key: FontKey) => `var(--f-${key})`;
