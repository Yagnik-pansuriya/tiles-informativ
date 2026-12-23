import { stamp, type Ware } from "./ceramic.mjs";
import { addBasinWithLowCover } from "./covered-waste.mjs";
import { circle } from "./profile.mjs";

export async function writeJoy(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const centre = depth / 2;

  // The photographed rim is slightly fuller between the axes than an
  // ellipse. Keep the ends and midpoints fixed as the shoulders widen.
  function oval(inset: number, y: number) {
    const rx = width / 2 - inset;
    const rz = centre - inset;
    const ring = circle(0, y, centre, rx, rz, 192);
    for (const point of ring) {
      const u = point[0] / rx;
      const v = (point[2] - centre) / rz;
      point[0] *= 1 + 0.078 * v ** 2;
      point[2] += (point[2] - centre) * 0.027 * u ** 2;
    }
    return ring;
  }

  const ceramic = addBasinWithLowCover(
    ware,
    [
      // A broad base and short rounded return lead into gently bowed sides.
      oval(33, 0), oval(23, 0), oval(14, 1.3), oval(8, 5.5),
      oval(5.5, 13), oval(5.5, 18), oval(2.3, 69),
      oval(0, height - 39), oval(0, height - 25), oval(0, height - 18),
      // The level lip turns in just above the widest part of the wall.
      oval(0.8, height - 7.5), oval(3.2, height - 1), oval(4, height),
      oval(5.4, height), oval(6.6, height), oval(7.4, height - 1),
      oval(8, height - 4), oval(9, height - 16), oval(10, 99),
      // The wall drops steeply before easing into the shallow floor.
      oval(12, 77), oval(15, 58), oval(20, 51), oval(26, 47),
      oval(34, 45), oval(46, 43.5), oval(65, 43),
    ],
    { centre, lift: 25, radius: 34.5 },
  );
  // The logo is required across the range. Its placement follows the
  // inner rear wall of the other tabletop basins.
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, height - 22, 9], "front", 47);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
