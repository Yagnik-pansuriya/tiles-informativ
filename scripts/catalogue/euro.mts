import { blend, sleeve, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, mirror, Shell, type Point, type Ring } from "./profile.mjs";

// Euro's front and rear corners are circular in plan. Preserve the radius
// through the straight runs, even where the tap deck shortens the bowl.
function outline(width: number, back: number, front: number, radius: number, y: number): Ring {
  const half = width / 2 - radius;
  const mid = (front + back) / 2;
  const run = (front - back) / 2 - radius;
  const quarter: Ring = [];
  for (let i = 0; i < 12; i++) quarter.push([(half * i) / 12, y, front]);
  for (let i = 0; i < 24; i++) {
    const t = (Math.PI * i) / 48;
    quarter.push([half + radius * Math.sin(t), y, front - radius + radius * Math.cos(t)]);
  }
  for (let i = 0; i <= 12; i++) quarter.push([width / 2, y, mid + run * (1 - i / 12)]);
  const rear = quarter.slice(0, -1).reverse().map(([x, h, z]): Point => [x, h, 2 * mid - z]);
  return mirror([...quarter, ...rear]);
}

export async function writeEuro(file: string, ware: Ware, w: number, d: number, h: number) {
  const shell = new Shell();
  // The drawing centres the waste on the whole casting, including the deck.
  const waste = d / 2;
  const deck = 93;
  const tap = 44;
  const lip = 10;
  const outside = (inset: number, y: number) => outline(w - 2 * inset, inset, d - inset, 92 - inset, y);
  const inside = (inset: number, y: number) =>
    outline(w - 2 * (lip + inset), deck + inset, d - lip - inset, 82 - inset / 2, y);
  const wall = sweep(shell, [
    outside(14, 0), outside(7, 0), outside(2, 3), outside(1.6, 11),
    outside(0, h - 16), outside(0, h - 8), outside(0, h - 4), outside(1, h - 1), outside(3, h), outside(4, h),
  ]);

  // Image 64 marks the entire missing floor. Loft it directly into the
  // circular waste seat, keeping an open 45 mm passage through the base.
  const mouth = inside(-4, h);
  const drain = (r: number, y: number) => circle(0, y, waste, r, r, mouth.length);
  const floor = inside(47, 31);
  const seat = 16;
  // The rear wall is much closer to the drain than the front. Interpolate
  // from the floor to the seat so the back slope cannot fold over itself.
  const apron = drain(39, seat);
  const bowl = sweep(
    shell,
    [
      mouth, inside(-1, h), inside(0, h - 2), inside(1.5, h - 8),
      inside(5, h - 41), inside(11, 66), inside(24, 44), floor,
      blend(floor, apron, 0.42), blend(floor, apron, 0.81), apron,
      drain(38, seat), drain(37.8, seat - 1), drain(37.8, seat - 4), drain(37, seat - 4),
      drain(23, seat - 4), drain(22.5, seat - 5), drain(22.5, 2), drain(23, 0), drain(26, 0), drain(30, 0),
    ],
    // Restore full brightness at the bottom bevel so the bore shadow
    // cannot spread across the triangles on the flat underside.
    ([, y]) => Math.max(1 - y / 3, 0.07, 1 - 0.23 * ((h - y) / h) - 0.09 * Math.max(0, seat - y)),
    5,
  );
  const hole = (r: number, y: number) => circle(0, y, tap, r);
  const socket = sweep(
    shell,
    [hole(21, h), hole(17.5, h), hole(17.5, h - 3), hole(17.5, 3), hole(17.5, 0), hole(20, 0), hole(23, 0)],
    ([, y]) => Math.max(0.03, 1 - Math.min(y, h - y) / 18),
  );
  shell.fill(wall.end, [bowl.start, socket.start]);
  shell.fill(wall.start, [bowl.end, socket.end], false);
  const body = shell.geometry();
  ware.part("Glazed_Basin", body).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  // The 75 mm ring in the plan sits in the recess, clear of the bore.
  const ring = sleeve(
    [
      [36.5, seat - 3.8, 0.5], [37.5, seat - 3, 0.8], [37.5, seat - 0.4, 1], [37, seat + 0.3, 1],
      [35, seat + 0.5, 1], [26, seat, 1], [23, seat - 1, 0.95], [22.5, seat - 2, 0.8], [22.5, seat - 3.8, 0.5],
    ],
    0,
    waste,
  );
  ware.part("Waste_Flange", ring, ware.chrome);
  await stamp(ware.doc, ware.root, body, [0, h - 21, deck], "front", 49);
  return ware.save(file);
}
