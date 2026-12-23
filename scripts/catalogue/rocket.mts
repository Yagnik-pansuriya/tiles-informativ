import { stamp, type Ware } from "./ceramic.mjs";
import { addBasinWithLowCover } from "./covered-waste.mjs";
import { bowedRectangle } from "./profile.mjs";

export async function writeRocket(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  // A higher power keeps the long runs straight until close to the corners.
  const outline = bowedRectangle(width, depth, 21, 3.6, 3.3, 6);
  const floor = outline(47, 29, 22);
  const ceramic = addBasinWithLowCover(
    ware,
    [
      // The side wall meets the flat base through a small continuous roll.
      outline(8, 0, 15), outline(3, 0, 18), outline(1, 0.5, 20),
      outline(0.1, 1.8), outline(0, 5), outline(0, 25),
      outline(0, height - 22), outline(0, height - 8), outline(0, height - 4),
      // Keep the thin lip and tight corner returns all the way around.
      outline(0.6, height - 1), outline(2, height), outline(3, height),
      outline(4, height), outline(5.4, height - 1), outline(6, height - 4),
      outline(6.5, height - 13), outline(8, 74, 15), outline(10, 54, 15),
      outline(13, 43, 16), outline(18, 36, 17), outline(25, 32, 19),
      outline(35, 30, 20), floor,
    ],
    { centre: depth / 2, lift: 9.5, radius: 30.5 },
  );
  // The two product uploads do not show the mark. Follow the other
  // tabletop basins and place it on the inner rear wall.
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, height - 20, 7], "front", 48);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
