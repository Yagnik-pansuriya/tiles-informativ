import { solid, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { circle, mirror, Shell, spline, type Point, type Ring } from "./profile.mjs";
import { mountingSlots } from "./wall-basin.mjs";

const columns = 192;
const bowlCentre = 259;
const waste = 320;
const lift = 14;
const tap = 79;
const panelLength = 276;
const mountingHeight = 86;

// The front arc rolls into two short shoulders. Behind the shoulders
// the deck follows the two walls back to the corner.
function outline(width: number, depth: number) {
  const points = spline(mirror([
    [0, 0, 434], [63, 0, 427], [122, 0, 396], [155, 0, 349],
    [164, 0, 306], [165, 0, 259], [166, 0, 238], [188, 0, 218],
    [199, 0, 207], [199, 0, 201], [191, 0, 192], [125, 0, 125],
    [12, 0, 6], [0, 0, -5],
  ]), true, 10);
  const span = Math.max(...points.map(([x]) => x)) * 2;
  const back = Math.min(...points.map(([, , z]) => z));
  const front = Math.max(...points.map(([, , z]) => z));
  return points.map(([x, y, z]): Point => [x * width / span, y, (z - back) * depth / (front - back)]);
}

function rayLengths(plan: Ring) {
  return circle(0, 0, 0, 1, 1, columns).map(([dx, , dz]) => {
    let distance = 0;
    for (const [i, [x, , depth]] of plan.entries()) {
      const z = depth - bowlCentre;
      const [nextX, , nextZ] = plan[(i + 1) % plan.length];
      const ex = nextX - x;
      const ez = nextZ - depth;
      const cross = dx * ez - dz * ex;
      if (Math.abs(cross) < 1e-8) continue;
      const edge = (x * dz - z * dx) / cross;
      if (edge < 0 || edge > 1) continue;
      distance = Math.max(distance, (x * ez - z * ex) / cross);
    }
    return distance;
  });
}

function addCornerSupports(ware: Ware) {
  const reach = Math.hypot(195, 201);
  const across = 195 / reach;
  const along = 201 / reach;
  for (const side of [-1, 1]) {
    const shell = new Shell();
    const plate = (z: number) => shell.ring(spline([
      [-137, 130, z], [-140, 122, z], [-132, 6, z], [-128, 0, z],
      [-76, 0, z], [-68, 3, z], [-64, 23, z], [-59, 27, z],
      [-30, 30, z], [30, 30, z], [59, 27, z], [64, 23, z],
      [68, 3, z], [76, 0, z], [128, 0, z], [132, 6, z],
      [140, 122, z], [137, 130, z], [128, 134, z], [-128, 134, z],
    ], true, 5).map(([x, y, depth]): Point => [x, Math.max(0, y - 0.9), depth]));
    const outside = plate(0);
    const inside = plate(18);
    const slotX = side * (panelLength / 2 - 145);
    const [slot] = mountingSlots(shell, [[slotX, mountingHeight]], 6, 6);
    shell.join(outside, inside);
    shell.fill(outside, [slot.start], true, "xy");
    shell.fill(inside, [slot.end], false, "xy");

    const transform = ([x, y, z]: Point): Point => {
      const run = reach / 2 + side * x;
      return [side * (run * across - (z + 5) * along), y, run * along + (z + 5) * across];
    };
    shell.points = shell.points.map(transform);
    ware.part(side === 1 ? "Right_Mounting_Plate" : "Left_Mounting_Plate", shell.geometry()).setExtras({
      slot_mm: transform([slotX, mountingHeight, 0]),
      slot_axis: [-side * along, 0, across],
    });

    // Extend the wing to the collar at the foot, then follow the outside
    // of the bowl. Leave both mounting slots accessible from below.
    const cheek = (y: number, tip: number, depth: number, heel: number) => {
      const row = spline([
        [tip, y, depth], [tip + 7, y, depth], [heel, y, 214],
        [heel, y, 202], [heel - 6, y, 199], [124, y, 151],
        [117, y, 159], [tip - 8, y, depth - 14],
      ], true, 4);
      return side === 1 ? row : row.reverse().map(([x, h, z]): Point => [-x, h, z]);
    };
    ware.part(side === 1 ? "Right_Cheek" : "Left_Cheek", solid([
      cheek(0, 61, 300, 180), cheek(3, 61, 300, 181), cheek(29, 64, 300, 183),
      cheek(46, 84, 285, 184), cheek(70, 125, 262, 186),
      cheek(98, 150, 241, 187), cheek(119, 155, 234, 188),
    ]));
  }
}

export async function writeMotto(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const shell = new Shell();
  const rays = rayLengths(outline(width, depth));
  const span = Math.max(...rays.map((r, i) => r * Math.sin(2 * Math.PI * i / columns)));
  const deck = (y: number, inset: number) =>
    circle(0, y, 0, 1, 1, columns).map(([dx, h, dz], i): Point => [
      dx * (rays[i] * width / (2 * span) - inset), h, bowlCentre + dz * (rays[i] - inset),
    ]);
  const body = (y: number, w: number, d: number, z: number) => circle(0, y, z, w, d, columns);
  const shoulders = (y: number, w: number, front: number, rear: number) =>
    body(y, w, front, bowlCentre).map(([x, h, z]): Point => [
      x, h, z < bowlCentre ? bowlCentre + (z - bowlCentre) * rear / front : z,
    ]);

  // The collar and the rounded underside are one ceramic surface. Bring
  // the back of the bowl up to the underside of the corner deck.
  const exterior = sweep(shell, [
    body(0, 58, 58, waste), body(0, 63, 63, waste), body(3, 67, 66, waste),
    body(10, 69, 67, waste - 2), body(28, 70, 68, waste - 3),
    body(42, 77, 76, waste - 13), body(46, 91, 94, 299),
    body(57, 119, 124, 288), body(73, 142, 142, 276),
    shoulders(94, 153, 164, 145), shoulders(108, 157, 166, 148),
    shoulders(117, 158, 166, 151),
  ]);
  const underside = deck(117, 5).map(([x, y, z]): Point => [
    x, y + 5 * Math.max(0, z - bowlCentre) / (depth - bowlCentre), z,
  ]);
  const rim = sweep(shell, [
    underside, deck(125, 4), deck(130, 2.5),
    deck(134, 0.8), deck(136, 0), deck(137, 0),
    deck(height, 2), deck(height, 5), deck(height, 7),
  ]);
  // Close the flat rear underside around the vertical mixer bore. The
  // front and shoulders are joined as a continuous strip.
  const start = 67, end = columns - start;
  shell.join(exterior.end, rim.start, (i) => i >= start && i < end);
  const socket = tapSocket(shell, tap, height, 17.5, 117);
  shell.fill([
    ...rim.start.slice(start, end + 1),
    ...exterior.end.slice(start, end + 1).reverse(),
  ], [socket.end], false);

  const floor = body(32, 60, 51, waste - 4);
  const bowl = sweep(shell, [
    body(140, 151, 141, 282), body(140, 149, 139, 282),
    body(138, 147, 137, 282), body(131, 144, 133, 283),
    body(120, 140, 128, 285), body(104, 133, 119, 290),
    body(85, 122, 108, 296), body(64, 105, 91, 304),
    body(47, 84, 73, 310), body(35, 68, 60, waste - 5),
    floor,
    ...wasteProfile(floor, waste, "flush", lift),
  ], ([x, y, z]) => {
    if (Math.hypot(x, z - waste) > 37.5 || y < 1) return 1;
    return Math.max(0.07, Math.min(1, (y - lift - 5) / 9));
  }, 4);
  shell.fill(rim.end, [bowl.start, socket.start]);
  shell.fill(exterior.start, [bowl.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  addLowWasteCap(ware, waste, lift, 28);
  addCornerSupports(ware);
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, 113, 150], "front", 48);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
