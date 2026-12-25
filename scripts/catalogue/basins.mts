import type { CatalogueProduct } from "../../prisma/catalogue";
import { Ware } from "./ceramic.mjs";
import { writeEuro } from "./euro.mjs";
import { writeFine } from "./fine.mjs";
import { writeGenX } from "./gen-x.mjs";
import { writeIcon } from "./icon.mjs";
import { writeInox } from "./inox.mjs";
import { writeJoy } from "./joy.mjs";
import { writeKia } from "./kia.mjs";
import { writeLenz } from "./lenz.mjs";
import { writeLiza } from "./liza.mjs";
import { writeMega } from "./mega.mjs";
import { writeMiniTaj } from "./mini-taj.mjs";
import { writeMotto } from "./motto.mjs";
import { writeRado } from "./rado.mjs";
import { writeRocket } from "./rocket.mjs";
import { writeSalsa } from "./salsa.mjs";
import { writeShipla } from "./shipla.mjs";
import { writeSogo } from "./sogo.mjs";
import { writeSpicy } from "./spicy.mjs";
import { writeStefin } from "./stefin.mjs";
import { writeSwiften } from "./swiften.mjs";
import { writeSweets } from "./sweets.mjs";

export async function writeBasin(file: string, p: CatalogueProduct) {
  if (p.model.kind !== "basin") throw new Error(p.slug);
  const id = p.slug,
    mount = p.model.mount;
  // Rocket and Joy have no dimensioned drawings. Keep Joy's original
  // size estimate and use the photo proportions at Rocket's previous width.
  const [w, d, H] = p.mm ?? (id === "rocket" ? [600, 375, 115] : [500, 380, 145]);
  // Fine's issue note requests the shorter body in the brochure photo.
  // Preserve the printed height separately from the estimated visual model.
  const a = new Ware(id, w, d, id === "fine" ? 255 : H, mount);
  if (id === "fine") {
    a.root.setExtras({ ...a.root.getExtras(), catalogue_height_mm: H, height_source: "Photo estimate, DOCX 48 and 42" });
    return writeFine(file, a);
  }
  if (id === "euro") return writeEuro(file, a, w, d, H);
  if (id === "lenz") return writeLenz(file, a);
  if (id === "gen-x") return writeGenX(file, a);
  if (id === "mini-taj") return writeMiniTaj(file, a);
  if (id === "swiften") return writeSwiften(file, a);
  if (id === "sweets") return writeSweets(file, a);
  if (id === "rado") return writeRado(file, a);
  if (id === "rocket") return writeRocket(file, a);
  if (id === "joy") return writeJoy(file, a);
  if (id === "inox") return writeInox(file, a);
  if (id === "liza") return writeLiza(file, a);
  if (id === "mega") return writeMega(file, a);
  if (id === "spicy") return writeSpicy(file, a);
  if (id === "stefin") return writeStefin(file, a);
  if (id === "shipla") return writeShipla(file, a);
  if (id === "sogo") return writeSogo(file, a);
  if (id === "motto") return writeMotto(file, a);
  if (id === "kia") return writeKia(file, a);
  if (id === "icon") return writeIcon(file, a);
  if (id === "salsa") return writeSalsa(file, a);
  throw new Error(`Missing basin builder for ${id}`);
}
