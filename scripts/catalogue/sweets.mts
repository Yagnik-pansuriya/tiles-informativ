import { blend, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addWasteCap } from "./covered-waste.mjs";
import { circle, mirror, roundedRectangle, Shell, type Ring } from "./profile.mjs";

export async function writeSweets(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const waste = depth / 2;
  const tap = 39;
  const shell = new Shell();

  // The casting narrows on the way down. The back needs less setback
  // than the other faces to clear the tap mounting hole at counter level.
  const outside = (inset: number, y: number, back = inset) => {
    const taper = Math.max(0, 1 - y / 110);
    return roundedRectangle(width - 2 * inset, back + 1.8 * taper, depth - inset + 3.3 * taper, 34 - 0.14 * inset, y);
  };
  const wall = sweep(shell, [
    outside(54, 0, 14), outside(50, 0, 13), outside(35, 4.3, 12.5),
    outside(24.5, 16.5, 12), outside(22.5, 33, 11), outside(2, height - 14, 1.5),
    outside(0, height - 6), outside(0, height - 4), outside(0, height - 2),
    outside(0.5, height - 0.4), outside(1.5, height), outside(2.5, height),
  ]);

  // Follow one side from the middle of the front rim to the centre of
  // the tap block. Two opposing arcs round each shoulder of the block.
  function inside(inset: number, y: number, back: number, radius: number, block = 0, face = back): Ring {
    const x = width / 2 - inset;
    const front = depth - inset;
    const points: Ring = [];
    const arc = (cx: number, cz: number, r: number, start: number, end: number, steps: number) => {
      for (let i = 0; i < steps; i++) {
        const angle = (start + ((end - start) * i) / steps) * (Math.PI / 2);
        points.push([cx + r * Math.sin(angle), y, cz + r * Math.cos(angle)]);
      }
    };
    const line = (x1: number, z1: number, x2: number, z2: number, steps: number) => {
      for (let i = 0; i < steps; i++) {
        points.push([x1 + ((x2 - x1) * i) / steps, y, z1 + ((z2 - z1) * i) / steps]);
      }
    };
    line(0, front, x - radius, front, 20);
    arc(x - radius, front - radius, radius, 0, 1, 20);
    line(x, front - radius, x, back + radius, 24);
    arc(x - radius, back + radius, radius, 1, 2, 20);
    if (block) {
      line(x - radius, back, block + 10, back, 8);
      arc(block + 10, back + 10, 10, 2, 3, 10);
      line(block, back + 10, block, face - 12, 8);
      arc(block - 12, face - 12, 12, 1, 0, 12);
      line(block - 12, face, 0, face, 14);
    } else {
      // Preserve the 26 samples on each side of the shoulder as it
      // flattens. The join stays beyond the widest part of the block.
      line(x - radius, back, 111, back, 26);
      line(111, back, 0, back, 26);
    }
    points.push([0, y, face]);
    return mirror(points);
  }
  const pockets = inside(51, 32, 43, 18, 104, 86);
  // Bring both rear pockets forward past the block before converging
  // toward the waste. Pulling a concave loop straight to the drain would
  // fold the floor back on itself along each of the two short side walls.
  const floor = inside(61, 30, 93, 14);
  const slope: Ring = floor.map(([x, , z]) => [x * 0.99, 29.8, z + (waste - z) * 0.03]);
  const drain = (radius: number, y: number) => circle(0, y, waste, radius, radius, floor.length);
  // The photo shows a smaller white plug than Swiften. Estimate a 55 mm
  // seat around the catalogue's standard 45 mm through-bore.
  const seat = drain(34, 25);
  const bowl = sweep(
    shell,
    [
      inside(4.5, height, 4.5, 30, 86, 65), inside(5.5, height, 5.5, 29, 88, 67),
      inside(7, height - 1, 7, 28, 90, 69), inside(8, height - 4, 8, 27, 91, 71),
      inside(10, height - 12, 10, 26, 92, 72), inside(16, 93, 14, 25, 92, 72),
      inside(23, 65, 21, 23, 93, 73), inside(30, 43, 26, 20, 94, 74),
      inside(36, 35, 31, 19, 96, 76), inside(42, 33, 36, 18, 99, 80), pockets,
      blend(pockets, floor, 0.65), floor, slope,
      blend(floor, seat, 0.48), blend(floor, seat, 0.82), seat,
      drain(29, 24), drain(27.5, 23.5), drain(27.5, 22.5), drain(27.5, 21),
      drain(26, 20), drain(23, 20), drain(22.5, 19), drain(22.5, 16),
      drain(22.5, 8), drain(22.5, 2), drain(23, 0), drain(27, 0), drain(32, 0),
    ],
    ([x, y, z]) => {
      const shade = 1 - 0.12 * (1 - y / height);
      if (Math.hypot(x, z - waste) > 34) return shade;
      return y < 1 ? 1 : shade * Math.min(1, Math.max(0.07, (y - 14) / 11));
    },
    4,
  );
  const socket = tapSocket(shell, tap, height);
  shell.fill(wall.end, [bowl.start, socket.start]);
  shell.fill(wall.start, [bowl.end, socket.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  addWasteCap(ware, 8, 24.5);
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, height - 20, 72], "front", 43);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
