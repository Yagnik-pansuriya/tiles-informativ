import { writeOrissa20 } from "./orissa-20.mjs";
import { writeCityPan } from "./city-pan.mjs";
import { writeOrissa23 } from "./orissa-23.mjs";
import { writeNanoLarge } from "./nano-large.mjs";
import { writeFlatBack } from "./flat-back.mjs";
import type { CatalogueProduct } from "../../prisma/catalogue";
import { Ware } from "./ceramic.mjs";

export async function writePan(file: string, p: CatalogueProduct) {
  const [d, w, h] = p.mm!;
  const a = new Ware(p.slug, w, d, h, "floor");
  if (p.slug === "city-pan-20") return writeCityPan(file, a);
  if (p.slug === "orissa-pan-23") return writeOrissa23(file, a);
  if (p.slug === "orissa-pan-20") return writeOrissa20(file, a);
  throw new Error("Missing pan profile for " + p.slug);
}

export async function writeUrinal(file: string, p: CatalogueProduct) {
  const [w, d, h] = p.mm!;
  const a = new Ware(p.slug, w, d, h, "wall");
  if (p.slug === "flat-back") return writeFlatBack(file, a);
  if (p.slug === "nano-large") return writeNanoLarge(file, a);
  throw new Error("Missing urinal profile for " + p.slug);
}
