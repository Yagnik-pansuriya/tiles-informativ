import { stamp, type Ware } from "./ceramic.mjs";
import { roundedRectangle } from "./profile.mjs";
import { addWallBasin, wallOutline } from "./wall-basin.mjs";

export async function writeInox(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const outer = (y: number, inset = 0) => {
    const t = Math.max(0, Math.min(1, (height - 6 - y) / (height - 9)));
    return wallOutline(width / 2 - 25.6 * t - inset, inset, depth - 20.7 * t - inset, y,
      95 - 8 * t - inset, 91 - 8 * t - inset, 19.5 - t - inset);
  };
  const inside = (inset: number, y: number, back: number, r: number) =>
    roundedRectangle(width - 2 * inset, back, depth - inset, r, y);
  // Leave a gradual fall between the front wall and the round waste seat.
  const floor = inside(52, 31, 138, 54);
  const ceramic = addWallBasin(ware, {
    outer, tap: 53, tapRadius: 13.5, waste: 210, lift: 12.5, capRadius: 26, seat: "shallow",
    base: [outer(0, 5), outer(0, 3), outer(0.4, 1.5), outer(1.5, 0.4), outer(3), outer(7)],
    shelfThickness: 22, accessHalfWidth: 148, accessFront: 78,
    fixingSpacing: 170, fixingHeight: 76, slotRadius: 7, slotHalfRun: 4,
    bowl: [
      inside(5.2, height, 86, 90), inside(6.2, height, 89, 89), inside(7, height - 1, 91, 88),
      inside(7.8, height - 4, 93, 87), inside(8.8, 128, 94, 86), inside(11, 114, 96, 84),
      inside(16, 91, 98, 82), inside(22, 68, 101, 78), inside(29, 51, 106, 72),
      inside(36, 41, 115, 66), inside(44, 34, 126, 60), floor,
    ],
  });
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, height - 19, 95], "front", 53);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
