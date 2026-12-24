import { stamp, type Ware } from "./ceramic.mjs";
import { roundedRectangle } from "./profile.mjs";
import { addWallBasin, wallOutline } from "./wall-basin.mjs";

export async function writeLiza(file: string, ware: Ware) {
  // Keep the live catalogue's 365 mm span. The drawing labels it 360 mm.
  const { width, depth, height } = ware;
  const baseRadius = 11;
  const outer = (y: number, inset = 0) => {
    const t = Math.max(0, Math.min(1, (height - 6 - y) / (height - 6 - baseRadius)));
    return wallOutline(width / 2 - 11.8 * t - inset, inset, depth - 8.2 * t - inset, y,
      31.5 - 5 * t - inset, 29.5 - 6 * t - inset, 12.5 - inset);
  };
  const base = Array.from({ length: 9 }, (_, i) => {
    const angle = (i * Math.PI) / 16;
    return outer(baseRadius * (1 - Math.cos(angle)), baseRadius * (1 - Math.sin(angle)));
  });
  base.push(outer(baseRadius + 2));

  // The tap shelf rolls into a nearly vertical rear face. The sides
  // sweep inwards below the lip, meeting this face along a U-shaped bend.
  // Each horizontal section keeps a tight back corner as it narrows.
  const inside = (y: number, halfWidth: number, front: number, back: number, nose: number, rear: number) => {
    const row = (radius: number) => roundedRectangle(halfWidth * 2, back, front, radius, y);
    const rearRow = row(rear);
    const middle = (back + front) / 2;
    const bow = Math.min(1, (height - y) / 20);
    return row(nose).map((p, i) => {
      const point = p[2] >= middle ? p : rearRow[i];
      point[0] *= 1 - 0.004 * bow * ((point[2] - middle) / 85) ** 2;
      return point;
    });
  };
  const ceramic = addWallBasin(ware, {
    outer, base, tap: 47, tapRadius: 17.5, waste: 160, lift: 11.5, capRadius: 23.5, seat: "flush",
    shelfThickness: 20, accessHalfWidth: 123, accessFront: 75,
    fixingSpacing: 130, fixingHeight: 67, slotRadius: 6, slotHalfRun: 3,
    bowl: [
      // Height, side, front, back and corner radii in millimetres.
      inside(height, 178, 255.4, 79.5, 26, 8), inside(height, 177, 254.5, 82, 25, 6),
      inside(109, 176, 254, 84, 24, 5), inside(107, 175, 253, 85, 23, 4.5),
      inside(103, 174.5, 252, 85.25, 23, 4.5), inside(96, 172, 250, 85.35, 24, 5),
      inside(88, 167.5, 248, 85.45, 25, 5.5), inside(79, 161, 245, 85.55, 26, 6),
      inside(70, 152.5, 242, 85.65, 27, 6.5), inside(62, 143, 239, 85.75, 28, 7),
      inside(54, 131, 235, 85.85, 29, 7.5), inside(46, 116, 231, 85.95, 30, 8),
      inside(39, 103.5, 227, 86.05, 31, 9), inside(35, 96, 224, 86.15, 32, 10),
      inside(32.5, 89, 221, 86.35, 33, 14), inside(31, 80, 219, 86.7, 34, 19),
      inside(29.5, 69, 216, 88, 35, 25), inside(28.3, 60, 212, 91, 36, 31),
      inside(27.6, 55, 210, 100, 37, 35),
    ],
  });
  const ink = await stamp(ware.doc, ware.root, ceramic, [-11, height - 14, 85.4], "front", 44);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
