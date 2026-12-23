import { stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addWasteCap, wasteProfile } from "./covered-waste.mjs";
import { roundedRectangle, Shell } from "./profile.mjs";

export async function writeSwiften(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const shell = new Shell();
  const waste = depth / 2;
  const tap = 34;
  const wasteLift = 8;
  const outside = (inset: number, y: number, back = inset) =>
    roundedRectangle(width - 2 * inset, back, depth - inset, 34 - inset * 0.18, y);

  // The front and ends taper down to a rolled edge. Keep the back wide
  // enough at counter level for the through-hole under the tap.
  const wall = sweep(shell, [
    outside(36, 0, 13), outside(32, 0, 12.5), outside(18, 3.5, 10.5),
    outside(11, 14, 8), outside(10, 30, 7), outside(1, height - 15, 0.5),
    outside(0, height - 6), outside(0, height - 4), outside(0, height - 2), outside(0.6, height - 0.5),
    outside(1.5, height), outside(2.5, height),
  ]);

  // In plan the two rear corners extend past the tap. Ease the projecting
  // ledge into the straight rear wall, keeping a slimmer bulge at the floor.
  const inside = (inset: number, y: number, radius: number, nose: number, span: number) => {
    const row = roundedRectangle(width - 2 * inset, inset, depth - inset, radius, y, 40);
    for (const point of row) {
      if (point[2] >= waste) continue;
      const t = (point[0] / span) ** 2;
      // Leave a gently curved face for the stamp below the tap.
      point[2] += (nose - inset) * Math.max(0, 1 - t) ** 3 * (1 + 1.8 * t);
    }
    return row;
  };
  const floor = inside(59, 32, 18, 92, 92);
  const bowl = sweep(
    shell,
    [
      inside(4.5, height, 30, 67, 107), inside(5.5, height, 29, 70, 107),
      inside(7, height - 0.8, 28, 73, 107), inside(7.6, height - 3, 28, 75, 107),
      inside(8, height - 9, 28, 76, 107), inside(11, 101, 27, 77, 106),
      inside(19, 67, 26, 79, 102), inside(27, 47, 23, 82, 98),
      inside(35, 37, 21, 86, 95), inside(45, 33, 20, 90, 93), floor,
      ...wasteProfile(floor, waste, "sloped", wasteLift),
    ],
    ([x, y, z]) => {
      const shade = 1 - 0.12 * (1 - y / height);
      if (Math.hypot(x, z - waste) > 43) return shade;
      return y < 1 ? 1 : shade * Math.min(1, Math.max(0.07, (y - wasteLift - 6) / 11));
    },
    4,
  );
  const socket = tapSocket(shell, tap, height);
  shell.fill(wall.end, [bowl.start, socket.start]);
  shell.fill(wall.start, [bowl.end, socket.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  addWasteCap(ware, wasteLift);
  const ink = await stamp(ware.doc, ware.root, ceramic, [-1, height - 19, 77], "front", 46);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
