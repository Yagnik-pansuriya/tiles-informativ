import { Shell, circle, mirror, perimeter, spline, type Point, type Ring } from "./profile.mjs";
import { stamp, sweep, type Ware } from "./ceramic.mjs";

// The front elevation is an oval. In profile the rim turns sharply forward
// below the shoulders (factory views 20 and 41). Each loop starts at the nose.
const outline = (half: Ring) => spline(mirror(half), true, 8);
const waste = 68;
const socket = (r: number, y: number) => circle(0, y, waste, r, r, 160);
const lip = outline([
  [0, 111, 273], [45, 111, 264], [87, 121, 239], [124, 145, 187],
  [146, 187, 136], [151, 235, 106], [150, 295, 91], [143, 352, 84],
  [107, 397, 81], [50, 425, 80], [0, 434, 80],
]);

function profile() {
  // Offsets change direction around the rim. At the nose they roll up
  // and back, at the crown they roll down into the roof of the scoop.
  const rim = (inset: number, retreat: number): Ring => lip.map(([x, y, z], i) => {
    const a = i * Math.PI / 80;
    const rise = Math.cos(a) * (1 - 0.9 * Math.max(0, Math.cos(a)));
    const depth = 1 + 0.42 * Math.min(0, Math.cos(a));
    return [x - inset * Math.sin(a), y + inset * rise, z - retreat * depth];
  });
  const hull = (scale: number, low: number, high: number, front: number, rear: number): Ring =>
    lip.map(([x, y, z]) => [x * scale, low + (high - low) * (y - 111) / 320, rear + (front - rear) * (z - 80) / 190]);
  return [
    // The underside rib runs forward from the outlet to the foot of the
    // scoop. It is most visible in the side drawing and factory photo 20.
    socket(25, 0), socket(30, 0), socket(31, 3), socket(32, 15),
    circle(0, 19, 126, 42, 97, 160),
    circle(0, 24, 132, 55, 102, 160),
    circle(0, 40, 132, 56, 103, 160),
    circle(0, 42, 123, 78, 112, 160),
    outline([
      [0, 49, 246], [48, 49, 235], [83, 51, 200], [100, 55, 156], [102, 58, 96],
      [94, 58, 36], [85, 59, 4], [71, 71, 0], [55, 98, 0], [32, 127, 0], [0, 134, 0],
    ]),
    outline([
      [0, 58, 264], [54, 59, 253], [100, 65, 221], [122, 76, 169], [129, 96, 94],
      [131, 143, 20], [131, 183, 0], [125, 237, 0], [101, 303, 0], [54, 340, 0], [0, 354, 0],
    ]),
    outline([
      [0, 73, 272], [49, 74, 264], [91, 84, 232], [131, 116, 179], [140, 151, 106],
      [142, 206, 28], [142, 274, 0], [137, 336, 0], [98, 386, 0], [50, 409, 0], [0, 416, 0],
    ]),
    outline([
      [0, 93, 274], [48, 94, 265], [90, 103, 235], [125, 125, 184], [145, 163, 122],
      [144, 218, 58], [142, 287, 24], [138, 345, 5], [105, 389, 4], [50, 418, 4], [0, 430, 4],
    ]),
    outline([
      [0, 105, 272], [46, 106, 264], [89, 114, 237], [125, 137, 187], [148, 177, 133],
      [149, 230, 90], [149, 292, 59], [143, 350, 34], [107, 396, 27], [50, 424, 27], [0, 434, 27],
    ]),
    hull(1.01, 111, 432, 267, 64),
    rim(5, 6), rim(13, 11), rim(22, 19), rim(30, 29),
    rim(35, 43), hull(0.77, 98, 392, 204, 36),
    hull(0.74, 76, 375, 183, 17),
    hull(0.69, 69, 295, 170, 12),
    hull(0.57, 64, 142, 154, 13),
    circle(0, 61, 82, 62, 66, 160), circle(0, 58, 76, 42, 48, 160),
    circle(0, 57, 75, 30, 38, 160),
  ];
}

export async function writeFlatBack(file: string, a: Ware) {
  const shell = new Shell();
  const rows = profile();
  const columns = rows[0].map((_, i) => spline(rows.map(row => row[i]), false, 5));
  // Leave matching windows on the crown and the underside of the hood.
  // Join them through the 25 mm inlet, with no hidden cap below the neck.
  const crown = { i: 75, j: 55, width: 10, height: 11 };
  const roof = { i: 75, j: 87, width: 10, height: 12 };
  const fixings = [-1, 1].flatMap(side => {
    const patch = (i: number, j: number, width: number, height: number) =>
      ({ i: side > 0 ? i : columns.length - i - width, j, width, height });
    return [
      { side, y: 207, back: patch(40, 47, 6, 4), front: patch(37, 52, 4, 4) },
      { side, y: 261, back: patch(44, 51, 5, 4), front: patch(42, 57, 4, 5) },
    ];
  });
  const windows = [crown, roof, ...fixings.flatMap(f => [f.back, f.front])];
  const grid = columns[0].map((_, j) => columns.map((c, i) => {
    const omitted = windows.some(p => i > p.i && i < p.i + p.width && j > p.j && j < p.j + p.height);
    return omitted ? -1 : shell.vertex(c[j], 1);
  }));
  for (let j = 0; j < grid.length - 1; j++) {
    shell.join(grid[j], grid[j + 1], i => windows.some(p =>
      i >= p.i && i < p.i + p.width && j >= p.j && j < p.j + p.height));
  }
  const neck = sweep(shell, [
    [26, 431, 36], [22, 432, 36], [18, 437, 36], [18, 463, 36], [17, 465, 36],
    [13, 465, 36], [12.5, 464, 36], [12.5, 435, 36], [12.5, 407, 42],
    [12.5, 394, 44], [13, 391, 43], [14, 390, 42],
  ].map(([r, y, z]) => circle(0, y, z, r)), ([, y]) => y < 426 ? 0.5 : 1);
  shell.fill(perimeter(grid, crown), [neck.start]);
  shell.fill(perimeter(grid, roof), [neck.end], false);

  // A perforated ceramic floor over an open spigot, as in factory photo 41.
  const holes = [[0, waste], [0, waste + 25]];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    holes.push([13 * Math.sin(a), waste + 13 * Math.cos(a)]);
  }
  const drains = holes.map(([x, z]) => sweep(shell, [
    [4.6, 57], [3.8, 57], [3.4, 56], [3.4, 49], [3.6, 48], [4, 48],
  ].map(([r, y]) => circle(x, y, z, r, r, 24)), ([, y]) => 0.03 + 0.97 * Math.max(0, (y - 52) / 5) ** 3));
  const outlet = sweep(shell, [
    circle(0, 48, 72, 24, 30, 160), socket(23, 43), socket(22.5, 33),
    socket(22.5, 2), socket(23, 0), socket(24, 0),
  ], ([, y]) => Math.max(0.08, 1 - y / 17));
  shell.fill(grid.at(-1)!, drains.map(h => h.start));
  shell.fill(outlet.start, drains.map(h => h.end), false);
  shell.join(outlet.end, grid[0]);
  // Retain clearance behind the two rows of bolt holes.
  for (const p of shell.points) {
    const t = Math.max(0, 1 - ((p[1] - 237) / 103) ** 2);
    p[0] *= 1 - 0.049 * t ** 2;
    // The scoop projects forward at mid-height, then levels into the lip.
    // Keep the wall at Z=0 and the furthest point of the nose at Z=270.
    const lift = Math.max(0, 1 - ((p[2] - 192) / 95) ** 2);
    p[1] += 8 * lift ** 2 * Math.max(0, 1 - ((p[1] - 161) / 91) ** 2) ** 2;
    const forward = Math.max(0, 1 - ((p[1] - 229) / 203) ** 2);
    const u = p[2] / 270;
    p[2] += 30 * forward ** 2 * Math.sin(Math.PI * u) * Math.min(1, u * 4);
  }
  const shoulder = new Map<number, number>();
  // Use one continuous curved return between both rows of holes.
  for (let j = 38; j <= 67; j++) {
    for (const index of grid[j]) {
      if (index < 0) continue;
      const p = shell.points[index];
      if (Math.abs(p[0]) < 100) continue;
      const t = Math.max(0, Math.min(1, (p[1] - 146) / 50, (319 - p[1]) / 46, p[2] / 18, (119 - p[2]) / 17, (j - 38) / 7, (67 - j) / 6));
      const r = Math.abs(p[2] - 58.5);
      const outer = r < 5 ? 165 : r < 32 ? 165 - (r - 5) ** 2 / 54 : 183.5 - r;
      shoulder.set(index, t);
      p[0] += (Math.sign(p[0]) * outer - p[0]) * t * t * (3 - 2 * t);
    }
  }
  for (const { side, y, back, front } of fixings) {
    const bore = sweep(shell, [[7.7, 26], [6.2, 27], [6, 31], [6, 40], [6, 76], [6, 86], [6.2, 90], [7.7, 91]]
      .map(([r, z]) => circle(151 * side, z, y, r, r, 48).map(([x, h, d]): Point => [x, d, h + (h < 50 ? 1 : -1) * (side * x - 151)])),
      ([x,, z]) => 0.1 + 0.9 * Math.min(1, Math.max(0, (Math.abs(z - 58.5) + side * x - 177) / 6)) ** 2);
    for (const [patch, loop] of [[back, bore.start], [front, bore.end]] as const) {
      for (const index of loop) shoulder.set(index, 1);
      const edge = perimeter(grid, patch);
      shell.fill(edge, [loop], side > 0, "zy");
    }
  }
  const body = shell.geometry();
  // On the return use the tangent of the mould instead of averaging
  // across the long, thin triangles between the bore and the curved wall.
  const normals = body.getAttribute("normal");
  for (const [index, t] of shoulder) {
    const [x,, z] = shell.points[index];
    const slope = Math.sign(z - 58.5) * Math.max(0, Math.min(1, (Math.abs(z - 58.5) - 5) / 27));
    const blend = t * t * (3 - 2 * t) / Math.hypot(1, slope);
    normals.setXYZ(index, (1 - t) * normals.getX(index) + blend * Math.sign(x),
      (1 - t) * normals.getY(index), (1 - t) * normals.getZ(index) + blend * slope);
  }
  body.normalizeNormals();
  a.part("Urinal", body);
  await stamp(a.doc, a.root, body, [0, 415, 85], "front", 35);
  return a.save(file);
}
