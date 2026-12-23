import { stamp, type Ware } from "./ceramic.mjs";
import { addBasinWithLowCover } from "./covered-waste.mjs";
import { bowedRectangle } from "./profile.mjs";

export async function writeRado(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const outline = bowedRectangle(width, depth, 55, 2.5, 3);
  const floor = outline(51, 34, 34);
  const ceramic = addBasinWithLowCover(
    ware,
    [
      // Low inset support, small roll at the base and nearly vertical sides.
      outline(17, 0), outline(14, 0), outline(13, 1), outline(13, 5),
      outline(12, 6), outline(8, 6), outline(5, 7), outline(3, 10),
      outline(3, 16), outline(1.5, 65), outline(0, 104), outline(0, height - 9),
      outline(0, height - 4), outline(0.6, height - 1), outline(2, height),
      outline(3.3, height), outline(4.6, height), outline(6, height - 1),
      outline(6.5, height - 4), outline(7.5, height - 16),
      outline(10, 81), outline(14, 56, 41), outline(19, 44, 37),
      outline(28, 37, 35), outline(38, 35, 34), floor,
    ],
    { centre: 200, lift: 15, radius: 31 }, // Drain centre measured from the rear edge.
  );
  const ink = await stamp(ware.doc, ware.root, ceramic, [-28, height - 24, 9], "front", 59);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
