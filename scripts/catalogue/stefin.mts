import { stamp, sweep, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { circle, mirror, Shell, spline, type Ring } from "./profile.mjs";
import { mountingSlots } from "./wall-basin.mjs";

// Straight wall and sides, small corner returns and a bowed front.
// Start at the nose, then carry the same columns down into the bowl.
const frontSteps = 36,
  cornerSteps = 10,
  sideSteps = 22,
  backSteps = 30;
const rearRight = frontSteps + 2 * cornerSteps + sideSteps;
const rearLeft = rearRight + 2 * backSteps;
const count = rearRight + rearLeft;

function outline(half: number, front: number, back: number, y: number, bow: number, radius: number): Ring {
  const rear = 9;
  const edge: Ring = [];
  const curve = 0.16 + 0.29 * Math.max(0, (y - 129) / 71);
  const nose = (x: number) => {
    const u = x / half;
    return front - bow * ((1 - curve) * u ** 2 + curve * u ** 4);
  };
  for (let i = 0; i < frontSteps; i++) {
    const x = ((half - radius) * i) / frontSteps;
    edge.push([x, y, nose(x)]);
  }
  for (let i = 0; i < cornerSteps; i++) {
    const a = (i * Math.PI) / (2 * cornerSteps);
    const x = half - radius * (1 - Math.sin(a));
    edge.push([x, y, nose(x) - radius * (1 - Math.cos(a))]);
  }
  for (let i = 0; i < sideSteps; i++) {
    const t = i / sideSteps;
    edge.push([half, y, (front - bow - radius) * (1 - t) + (back + rear) * t]);
  }
  for (let i = 0; i < cornerSteps; i++) {
    const a = (i * Math.PI) / (2 * cornerSteps);
    edge.push([half - rear * (1 - Math.cos(a)), y, back + rear * (1 - Math.sin(a))]);
  }
  for (let i = 0; i <= backSteps; i++) edge.push([(half - rear) * (1 - i / backSteps), y, back]);
  return mirror(edge);
}

// The rear elevation shows one narrow centre support between two fixing
// slots. Join its perimeter directly to both faces of the mounting plate.
function support(shell: Shell, ids: number[], bevel: number) {
  const [x, y, z] = shell.points[ids[rearRight]];
  const curve = spline(
    [
      [x, y, z],
      [x - 7, y - 3, z],
      [x - 18, y - 9, z],
      [85, 96 + bevel, z],
      [34 - bevel, 90 + bevel, z],
      [28 - bevel, 87 + bevel, z],
      [25 - bevel, 78 + bevel, z],
      [20 - bevel, 7, z],
      [19 - bevel, bevel, z],
      [12, bevel, z],
      [0, bevel, z],
    ],
    false,
    5,
  );
  const inner = mirror(curve).slice(1);
  return [...ids.slice(0, rearRight + 1), ...inner.map((p) => shell.vertex(p, 1)), ...ids.slice(rearLeft)];
}

export async function writeStefin(file: string, ware: Ware) {
  const shell = new Shell();
  const { width, depth, height } = ware;
  const waste = 148,
    lift = 105,
    bottom = 54;
  const half = width / 2;
  const rim = (inset: number, h: number) =>
    outline(half - inset, depth - inset, inset, h, 66 - inset * 0.18, 16 - inset * 0.22);
  // A low curb surrounds a recessed shelf. The mixer is wall mounted.
  const curb = sweep(shell, [
    rim(0, height - 4),
    rim(0.3, height - 1.8),
    rim(1.4, height - 0.3),
    rim(4, height),
    rim(7, height),
    rim(9, height - 0.5),
    rim(11, height - 2),
    rim(13, height - 5),
    rim(15, height - 7.4),
    rim(17, height - 8),
    rim(19, height - 8),
  ]);
  // The wall plate spans these columns, including the holes. Skip them in
  // the surrounding strips so there is no second layer behind the slots.
  const skipBack = (i: number) => i >= rearRight && i < rearLeft;
  // The mounting plate extends below the front skirt. Round its lower
  // corners back into the sidewalls visible in the product photo.
  const skirt = (ringHalf: number, r: Ring) =>
    r.map(([x, y, z], i) => {
      const rear = Math.max(0, 1 - z / 70);
      const blend = rear * rear * (3 - 2 * rear);
      const progress = Math.min(1, (196 - y) / 66);
      const flare = (half - 16 * progress ** 2 - ringHalf) * blend;
      const drop = 30 * progress * blend * (1 - 0.85 * (x / ringHalf) ** 6);
      return i > rearRight && i < rearLeft ? -1 : shell.vertex([x + Math.sign(x) * flare, y - drop, z], 1);
    });
  const back = (r: number[]) => r.slice(rearRight, r.length - rearRight + 1);
  const outside = [curb.start];
  for (const [w, f, y, b] of [
    [229, 309, 191, 65],
    [226, 305, 181, 64],
    [221, 300, 169, 62],
    [214, 292, 154, 61],
    [207, 284, 141, 61],
    [200, 276, 130, 61],
  ]) {
    const row = skirt(w, outline(w, f, 0, y, b, 11));
    shell.join(row, outside.at(-1)!, skipBack);
    outside.push(row);
  }
  const foot = [support(shell, outside.at(-1)!, 3)];
  for (const [w, f, z, y, b, bevel] of [
    [198, 274, 1, 127, 61, 1],
    [196, 272, 4, 125, 61, 0],
    [193, 269, 14, 123.8, 60, 0],
    [192, 268, 17, 123.4, 60, 1],
    [191, 267, 18, 123, 60, 3],
  ]) {
    const row = support(shell, skirt(w, outline(w, f, z, y, b, 11)), bevel);
    shell.join(row, foot.at(-1)!);
    foot.push(row);
  }
  const fixings = [
    [-65, 143],
    [65, 143],
  ];
  const slots = mountingSlots(shell, fixings, 6.5, 5);
  const sides = outside.slice(1, -1);
  shell.fill(
    [
      ...back(curb.start),
      ...sides.map((r) => r[rearLeft]),
      ...back(foot[0]).reverse(),
      ...sides.reverse().map((r) => r[rearRight]),
    ],
    slots.map((s) => s.start),
    true,
    "xy",
  );

  // Leave a recess behind the wall plate so both mounting slots pass through.
  const rail = foot.at(-1)!;
  const far = shell.ring(
    outline(184, 260, 38, 119, 58, 17).map(([x, y, z]) => [x, y - 0.6 * Math.sin(((z - 38) * Math.PI) / 222), z]),
  );
  const ceiling = [rail, far].map((r) => {
    const [x, , z] = shell.points[r[rearRight]];
    return [shell.vertex([x - 32, 171, z], 0.52), shell.vertex([32 - x, 171, z], 0.52)];
  });
  shell.fill(
    [...back(rail), ceiling[0][1], ceiling[0][0]],
    slots.map((s) => s.end),
    false,
    "xy",
  );
  shell.fill([...back(far), ceiling[1][1], ceiling[1][0]], [], true, "xy");
  shell.fill([...ceiling[0], ...ceiling[1].slice().reverse()], [], false);
  // Replace the longer support perimeter with the original column indices.
  const shortened = [
    ...rail.slice(0, rearRight + 1),
    ...Array(rearLeft - rearRight - 1).fill(-1),
    ...rail.slice(-rearRight),
  ];
  shell.join(far, shortened, skipBack);
  for (const j of [0, 1]) {
    const index = j ? rearLeft : rearRight;
    const quad = [shortened[index], ceiling[0][j], ceiling[1][j], far[index]];
    const [a, b, c, d] = j ? quad : quad.reverse();
    shell.indices.push(a, b, c, a, c, d);
  }

  // In the rear elevation the belly extends almost to the base of the support.
  // Give the back of each section more depth, leaving the outlet face level.
  const lower = (x: number, z: number, r: number, y: number, drop = 0) => {
    const row = circle(0, y, z, x, r, count);
    for (const p of row) p[1] -= drop * ((z + r - p[2]) / (2 * r)) ** 1.22;
    return row;
  };
  const underside = sweep(shell, [
    lower(35, waste, 35, bottom),
    lower(37, waste, 37, bottom),
    lower(39, waste, 39, bottom + 3),
    lower(40, waste, 40, 60),
    lower(44, 145, 42, 62, 6),
    lower(58, 139, 49, 64, 22),
    lower(83, 136, 63, 68, 34),
    lower(112, 138, 76, 75, 36),
    lower(141, 142, 86, 89, 33),
    lower(161, 146, 95, 103, 24),
    lower(173, 149, 103, 113, 9),
    lower(176, 149, 105, 116, 1),
    outline(178, 256, 41, 117.5, 53, 26),
    outline(181, 257, 40, 118, 55, 24),
  ]);
  shell.join(underside.end, far);
  // Follow the flatter stretches and tighter end turns traced in the photo.
  // Fade the correction down the bowl so it blends into the waste recess.
  const oval = (y: number, x: number, z: number, r: number, bulge = 0): Ring => {
    const contour = Math.max(0, (y - 140) / 52);
    return circle(0, y, z, x, r, count).map(([across, height, depth]) => {
      const acrossFactor = (across / x) ** 2;
      const depthFactor = ((depth - z) / r) ** 2;
      return [
        across * (1 + 0.42 * contour * depthFactor),
        height,
        depth + acrossFactor * (bulge - 0.4 * contour * (depth - z)),
      ];
    });
  };
  const floor = oval(122, 78, 151, 54, 1);
  const bowl = sweep(
    shell,
    [
      oval(192, 179, 162.5, 114, 4),
      oval(192, 177, 162.5, 112, 4),
      oval(191, 175, 162, 110, 4),
      oval(188, 173, 162, 108, 4),
      oval(181, 169, 161, 105, 4),
      oval(168, 163, 160, 101, 4),
      oval(154, 155, 159, 97, 4),
      oval(142, 144, 158, 91, 4),
      oval(132, 132, 157, 82, 5),
      oval(127, 111, 155, 72, 3),
      oval(124, 94, 153, 62, 1),
      floor,
      ...wasteProfile(floor, waste, "flush", lift, bottom),
    ],
    ([x, y, z]) => (Math.hypot(x, z - waste) > 37.5 || y < bottom + 1 ? 1 : Math.max(0.07, Math.min(1, (y - lift - 5) / 9))),
    4,
  );
  shell.fill(curb.end, [bowl.start]);
  shell.fill(underside.start, [bowl.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, 26.5);
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, 178, 57], "front", 46);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
