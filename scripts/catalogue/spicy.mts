import { stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { mirror, roundedRectangle, Shell, type Point, type Ring } from "./profile.mjs";
import { mountingSlots, wallOutline } from "./wall-basin.mjs";

// Match columns on the front and back so the underside can span the
// space between the two feet, including the cutout for the tap fittings.
const columns = 37;
const step = 3;
const span = columns * step;
const bottom = 30;
const roof = 125;

function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

function arch(x: number, rear: boolean) {
  const u = Math.abs(x);
  const rise = rear ? 64 - 25 * (u / 81) ** 2 : bottom + 6 * smooth((u - 45) / 38);
  return rise * (1 - smooth((u - 80) / 31));
}

function outside(ware: Ware, h: number, inset = 0): Ring {
  const fraction = (y: number) => Math.max(0, Math.min(1, (y - 5) / (ware.height - 8)));
  const a = fraction(h);
  const taper = 1 - a ** 0.72;
  const half = ware.width / 2 - 66.5 * taper - inset;
  const front = ware.depth - 68 * (1 - a ** 0.69) - inset;
  const nose = 37 - 17 * taper - inset;
  const rear = 8 - inset;
  const side = wallOutline(half, inset, front, h, nose, nose, rear);
  const edge: Ring = [];
  for (let i = 0; i <= columns; i++) edge.push([step * i, h, front]);
  for (let i = 1; i < 8; i++) edge.push([span + ((half - nose - span) * i) / 8, h, front]);
  edge.push(...side.slice(12, side.length / 2));
  for (let i = 1; i < 8; i++) edge.push([half - rear - ((half - rear - span) * i) / 8, h, inset]);
  for (let i = columns; i >= 0; i--) edge.push([step * i, h, inset]);

  return mirror(
    edge.map(([x, y, z]): Point => {
      const back = z < front / 2;
      const rise = arch(x, back) * (1 - smooth((y - 6) / 112));
      // Keep the face on the same taper across the raised bottom.
      const t = fraction(Math.max(y, 5) + rise);
      const shift = 68 * (t ** 0.69 - a ** 0.69);
      const bow = (29 + 3 * t) * (x / (ware.width / 2 - 66.5 * (1 - t ** 0.72))) ** 2;
      return [x, y + rise, back ? z : z - bow + shift];
    }),
  );
}

function underside(shell: Shell, base: number[], socket: number[], outlet: number[], slots: number[][]) {
  const mid = base.length / 2;
  const at = (i: number) => base[(i + base.length) % base.length];
  const strip = (fn: (i: number) => number) => Array.from({ length: 2 * columns + 1 }, (_, i) => fn(i - columns));
  const front = strip(at);
  const back = strip((i) => at(mid - i));
  const edge = (z: number, rear: boolean) => strip((i) => shell.vertex([i * step, arch(i * step, rear), z], 1));
  const rail = edge(16, true);
  const wall = edge(74, false);
  const block = edge(78, false);
  const nose = strip((i) => {
    const [x, y, z] = shell.points[at(i)];
    return shell.vertex([x, y, z - 4], 1);
  });

  const access = 32;
  const flat = 15;
  const segment = (ids: number[], n: number) => ids.slice(columns - n, columns + n + 1);

  for (const sign of [1, -1]) {
    const end = sign === 1 ? 2 * columns : 0;
    const foot = Array.from({ length: mid - 2 * columns + 1 }, (_, i) => at(sign * (columns + i)));
    shell.fill([...foot, rail[end], wall[end], block[end], nose[end]], [], false);
  }
  for (let i = 0; i < 2 * columns; i++) {
    const join = (a: number[], b: number[]) => {
      shell.indices.push(a[i], b[i], a[i + 1], a[i + 1], b[i], b[i + 1]);
    };
    join(front, nose);
    if (i < columns - flat || i >= columns + flat) join(nose, block);
    join(block, wall);
    if (i < columns - access || i >= columns + access) join(wall, rail);
    join(rail, back);
  }

  // Close the level strip around the drain, 30 mm above the feet.
  const apron = segment(nose, flat);
  const rear = segment(block, flat);
  shell.fill([...apron, ...rear.reverse()], [outlet], false);

  // Roll over both edges of the service opening with a small chamfer.
  const entrance = (ids: number[], z: number) =>
    segment(ids, access).map((id) => {
      const [x, y] = shell.points[id];
      return shell.vertex([(x * 94) / 96, y + 2, z], 0.82);
    });
  const near = entrance(rail, 18);
  const far = entrance(wall, 72);
  const top = (z: number) => [-1, 1].map((s) => shell.vertex([s * 94, roof, z], 0.55));
  const a = top(18),
    b = top(72);
  shell.fill([...near, a[1], a[0]], slots, false, "xy");
  shell.fill([...far, b[1], b[0]], [], true, "xy");
  shell.fill([...a, b[1], b[0]], [socket], false);
  const opening = [...segment(wall, access), ...segment(rail, access).reverse()];
  shell.join([...far, ...near.slice().reverse()], opening);
  for (const j of [0, 1]) {
    const i = j * 2 * access;
    const face = [far[i], near[i], a[j], b[j]];
    const [p, q, r, s] = j ? face.reverse() : face;
    shell.indices.push(p, q, r, p, r, s);
  }
}

export async function writeSpicy(file: string, ware: Ware) {
  const shell = new Shell();
  const { height } = ware;
  const waste = 148,
    tap = 49,
    lift = 43;
  const low = [outside(ware, 0, 5), outside(ware, 0.5, 3), outside(ware, 2, 1), outside(ware, 4, 0.2)];
  const heights = [5, 6, 8, 11, 15, 20, 27, 36, 46, 56, 67, 78, 90, 102, 114, 126, 137];
  const body = [
    ...low,
    ...heights.map((y) => outside(ware, y)),
    outside(ware, 140),
    outside(ware, 142),
    outside(ware, 143.5, 0.4),
    outside(ware, 144.6, 1.5),
    outside(ware, height, 3),
  ];
  // Omit the inside of the back panel. It is triangulated around
  // the two mounting slots after the outer rows have been joined.
  const mid = body[0].length / 2;
  const first = low.length,
    last = first + heights.length - 1;
  const ids = body.map((row, i) =>
    row.map((point, j) => (i > first && i < last && Math.abs(j - mid) < columns ? -1 : shell.vertex(point, 1))),
  );
  const panel = (row: number[]) => row.slice(mid - columns, mid + columns + 1);
  const fixings = [
    [-65, 96],
    [65, 96],
  ];
  const slots = mountingSlots(shell, fixings, 6.5, 5);
  const plate = ids.slice(first, last + 1);
  for (let i = 1; i < body.length; i++) {
    const face = i > first && i <= last;
    shell.join(ids[i - 1], ids[i], (j) => face && j >= mid - columns && j < mid + columns);
  }
  const sides = plate.slice(1, -1);
  shell.fill(
    [
      ...panel(plate[0]),
      ...sides.map((r) => r[mid + columns]),
      ...panel(plate.at(-1)!).reverse(),
      ...sides.reverse().map((r) => r[mid - columns]),
    ],
    slots.map((s) => s.start),
    true,
    "xy",
  );

  // A nearly vertical wall below the shelf meets the sloping sides.
  // Its lower edge rises towards the ends of the shelf.
  const inner = (y: number, half: number, front: number, back: number, nose: number, rear: number, bow: number) => {
    // Blend the straight run between the large front quarter-round
    // and the much tighter corner where it meets the shelf.
    const rearRow = roundedRectangle(half * 2, back, front, rear, y);
    const frontRow = roundedRectangle(half * 2, back, front, nose, y);
    // The straight section accounts for 24 samples in each half.
    const side = 24;
    const tangent = (frontRow.length / 2 - side) / 2;
    return frontRow.map((p, i): Point => {
      const k = Math.min(i, frontRow.length - i);
      const [x, h, z] = k > tangent + side ? rearRow[i] : p;
      const depth =
        k >= tangent && k <= tangent + side ? front - nose - ((front - nose - back - rear) * (k - tangent)) / side : z;
      const u = Math.abs(x) / half;
      const shoulder = smooth((Math.abs(x) - 9) / 145);
      const wall = 1 - smooth((depth - back) / 97);
      const rise = (height - h) * 0.32 * shoulder * wall * (1 - 0.41 * smooth((h - 94) / 39));
      const setback = 2.75 * smooth((Math.abs(x) - 12) / 52) * smooth((height - h) / 16) * (1 - smooth((depth - back) / 57));
      return [x, h + rise, depth - bow * u * u * smooth((depth - back) / (front - back)) + setback];
    });
  };
  const floor = inner(59.8, 57, 204, 95, 52, 38, 2);
  const bowl = sweep(
    shell,
    [
      inner(height, 195, 315, 76, 33, 12, 32),
      inner(144.6, 193, 313, 78, 34, 10, 32),
      inner(143, 190, 310, 79, 36, 9, 32),
      inner(138, 183, 308, 80, 41, 8, 31),
      inner(130, 174, 302, 80.3, 48, 7, 30),
      inner(120, 162, 294, 80.5, 57, 7, 27),
      inner(108, 147, 284, 80.7, 65, 7, 24),
      inner(96, 131, 273, 81, 70, 7, 21),
      inner(86, 116, 263, 81.3, 72, 7, 17),
      inner(76, 101, 251, 81.6, 74, 9, 13),
      inner(70.5, 88, 238, 82, 73, 12, 10),
      inner(66.2, 78, 228, 84, 68, 18, 7),
      inner(62.6, 69, 218, 88, 62, 25, 5),
      floor,
      ...wasteProfile(floor, waste, "flush", lift, bottom),
    ],
    ([x, y, z]) =>
      Math.hypot(x, z - waste) > 37.5 || y <= bottom + 1 ? 1 : Math.max(0.07, Math.min(1, (y - lift - 5) / 9)),
    4,
  );
  const socket = tapSocket(shell, tap, height, 17.5, roof);
  shell.fill(ids.at(-1)!, [socket.start, bowl.start]);
  underside(
    shell,
    ids[0],
    socket.end,
    bowl.end,
    slots.map((s) => s.end),
  );
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, 24);
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, 128, 80.5], "front", 48);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
