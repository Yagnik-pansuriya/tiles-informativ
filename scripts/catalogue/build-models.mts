// Rebuild the public 3D catalogue. Never replace the archived accessory
// models with generic geometry. They are intentionally hidden on the site.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { catalogueProducts, type CatalogueProduct } from "../../prisma/catalogue";
import { writeBasin } from "./basins.mjs";
import { writeClosetModel } from "./closets.mjs";
import { writeUrinal, writePan } from "./fixtures.mjs";
import { writePerrywareP, writePerrywareS } from "./perryware.mjs";
import { writeSelvo } from "./selvo.mjs";

const out = path.resolve("public/catalogue/models");
const arg = process.argv.indexOf("--only");
const only = arg < 0 ? null : (process.argv[arg + 1] ?? "").split(",").map((s) => s.trim());
const products = catalogueProducts.filter((p) => p.category !== "accessories");
for (const slug of only ?? []) {
  if (!products.some((p) => p.slug === slug)) throw new Error(`No public model for "${slug}"`);
}

function build(p: CatalogueProduct) {
  const file = path.join(out, p.slug + ".glb");
  switch (p.model.kind) {
    case "basin":
      return writeBasin(file, p);
    case "wallhung":
    case "onepiece":
    case "set":
      return writeClosetModel(file, p);
    case "urinal":
      return writeUrinal(file, p);
    case "pan":
      return writePan(file, p);
    case "ewc":
      if (p.slug === "selvo-concealed-ewc-s") return writeSelvo(file);
      if (p.slug === "perryware-ewc-s") return writePerrywareS(file);
      if (p.slug === "perryware-ewc-p") return writePerrywareP(file);
  }
  throw new Error(`Missing model builder for ${p.slug}`);
}

await mkdir(out, { recursive: true });
for (const product of products) {
  if (only && !only.includes(product.slug)) continue;
  console.log("✓", path.relative(process.cwd(), await build(product)));
}
