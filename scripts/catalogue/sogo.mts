import { stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { circle, Shell, type Point, type Ring } from "./profile.mjs";
import { mountingSlots, wallOutline } from "./wall-basin.mjs";

const waste = 132;
const outlet = 5;
const lift = 3;
const tap = [133, 47] as const;
const fixings = [[-65, 20], [65, 20]];

export async function writeSogo(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const shell = new Shell();

  // Taper towards the base, with a wider front apron under the right side.
  function outline(y: number, inset: number, inside = false): Ring {
    const rise = Math.min(1, y / 123);
    const back = inside ? 18 : y >= 126 ? inset : 0;
    const front = 205 + (depth - 205) * rise - inset;
    const half = width / 2 - inset;
    const shape = wallOutline(half, back, front, y, 8 + 21 * (1 - rise) - inset * 0.18, 9 + 7 * (1 - rise), 5);
    return shape.map(([x, h, z]) => {
      const along = (z - back) / (front - back);
      const shrink = x < 0 ? 107 - 2 * along : 57 + 17 * along;
      return [x * (1 - shrink / half * (1 - rise)), h, z];
    });
  }

  const outer = [
    outline(0, 2), outline(0, 0), outline(3, 0), outline(13, 0),
    outline(112, 0), outline(121, 0), outline(126, 0), outline(128.5, 0.8),
    outline(height, 2.4), outline(height, 4),
  ].map((ring) => shell.ring(ring));
  // Keep the bore exits in the hollow underneath both the bowl and tap.
  const cavity = [
    outline(0, 10, true), outline(3, 12, true), outline(13, 12, true), outline(112, 9, true),
  ].map((ring) => shell.ring(ring));
  const seam = Math.floor(outer[0].length / 2);
  const leavePanel = (i: number) => i === seam;
  outer.slice(1).forEach((ring, i) => shell.join(outer[i], ring, i > 0 && i < 4 ? leavePanel : undefined));
  cavity.slice(1).forEach((ring, i) => shell.join(ring, cavity[i], leavePanel));
  const panel = (rows: number[][]) => [
    ...rows.map((r) => r[seam]),
    ...rows.slice().reverse().map((r) => r[seam + 1]),
  ];

  const slots = mountingSlots(shell, fixings, 5.4, 6);
  shell.fill(panel(outer.slice(1, 5)), slots.map((slot) => slot.start), true, "xy");
  shell.fill(panel(cavity), slots.map((slot) => slot.end), false, "xy");
  shell.fill(outer[0], [cavity[0]], false);

  function rim(y: number, inner: boolean): Ring {
    const half = inner ? 161 : 178;
    const back = inner ? 25 : 7;
    const front = inner ? 246 : 257;
    const deck = inner ? 84 : 77;
    return [
      [-half, y, front], [half, y, front], [half, y, deck],
      [98, y, deck], [98, y, back], [-half, y, back],
    ];
  }
  const floor = (y: number): Ring => [
    [-51, y, 177], [51, y, 177], [51, y, 88], [-51, y, 88],
  ];
  const lip = shell.ring(rim(height, false));
  const upperFloor = shell.ring(floor(20));
  const roof = shell.ring(rim(112, true));
  const lowerFloor = shell.ring(floor(outlet));

  // Narrow strips soften the seams while keeping the main faces planar.
  // Two triangles share the rear corner of the floor below the tap deck.
  function facets(edge: number[], foot: number[], up: boolean) {
    const atFloor = [foot[0], foot[1], foot[2], foot[2], foot[2], foot[3]];
    edge.forEach((a, i) => {
      const j = (i + 1) % edge.length;
      const face = [a, edge[j], atFloor[j]];
      if (atFloor[i] !== atFloor[j]) face.push(atFloor[i]);
      const points = face.map((id) => shell.points[id]);
      const centre = points.reduce<Point>((p, q) => [
        p[0] + q[0] / points.length, p[1] + q[1] / points.length, p[2] + q[2] / points.length,
      ], [0, 0, 0]);
      const within = shell.ring(points.map(([x, y, z]) => [
        x * 0.96 + centre[0] * 0.04, y * 0.96 + centre[1] * 0.04, z * 0.96 + centre[2] * 0.04,
      ]));
      if (up) shell.join(face, within);
      else shell.join(within, face);
      shell.fill(within, [], up);
    });
  }
  facets(lip, upperFloor, true);
  facets(roof, lowerFloor, false);

  const seat = circle(0, 20, waste, 43);
  const drain = sweep(shell, [seat, ...wasteProfile(seat, waste, "flush", lift, outlet)], ([x, y, z]) => {
    if (Math.hypot(x, z - waste) > 37.5 || y < outlet + 1) return 1;
    return Math.max(0.07, Math.min(1, (y - lift - 5) / 9));
  });
  shell.fill(upperFloor, [drain.start]);
  shell.fill(lowerFloor, [drain.end], false);

  const socket = tapSocket(shell, tap[1], height, 17.5, 112, tap[0]);
  shell.fill(outer.at(-1)!, [lip, socket.start]);
  shell.fill(cavity.at(-1)!, [roof, socket.end], false);

  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [...tap], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, 28);
  const logo = await stamp(ware.doc, ware.root, ceramic, [-68, 104, 40], "front", 38);
  logo.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
