import { disk, sleeve, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, sampleBowl, Shell, spline, type Point, type Ring } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";
import { writeRossaSeat } from "./one-piece.mjs";

// DOCX 20 and 63. The rear edge remains on the wall while both the
// projection and the width fall away towards the rounded keel.
function casting(shell: Shell) {
  const row = (y: number, half: number, nose: number, inset = 0) => {
    const ring = wallOutline(half - inset, 0, nose - inset, y, half - 6 - inset, half - 3 - inset, 9);
    // Split the long tangent spans so the rear corner does not pull
    // the normals across the full length of the bowl.
    const side = ring.slice(0, 45);
    const [x, , z] = side[44];
    for (let i = 1; i < 24; i++) side.push([x, y, z + (9 - z) * i / 24]);
    return [...side, ...ring.slice(45, -44), ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  };
  const rows = [
    row(0, 12, 90), row(0, 17, 162), row(4, 29, 213), row(14, 43, 261),
    row(38, 63, 324), row(76, 86, 379), row(117, 106, 418),
    row(165, 123, 456), row(218, 139, 484), row(282, 157, 505),
    row(328, 174, 517), row(351, 180, 520), row(357, 180, 520),
    row(360, 180, 520, 2), row(360, 180, 520, 6),
  ];
  // Leave the long straight span open for the four mounting-face holes.
  const columns = rows[0].map((_, i) => spline(rows.map(r => r[i]), false, 5));
  const middle = Math.floor(columns.length / 2);
  const left: number[] = [], right: number[] = [];
  let loop: number[] = [];
  for (let j = 0; j < columns[0].length; j++) {
    const next = shell.ring(columns.map(c => c[j]));
    if (j === 0) shell.fill(next, [], false);
    else shell.join(loop, next, i => i === middle);
    right.push(next[middle]);
    left.push(next[middle + 1]);
    loop = next;
  }
  return { deck: loop, wall: [...right, ...left.reverse()] };
}

// The washdown passage turns under the bowl, rises over the trap and
// meets the full round opening marked in DOCX 75.
function waste(shell: Shell, start: number[]) {
  let loop = start;
  const section = (y: number, z: number, angle: number, r: number) => {
    const row = circle(0, y, z, r, r, start.length).map(([x, h, d]): Point =>
      [x, h - (d - z) * Math.sin(angle), z + (d - z) * Math.cos(angle)]);
    const next = shell.ring(row, 0.035 + 0.965 * Math.max(0, 1 - z / 14));
    shell.join(loop, next);
    loop = next;
  };
  for (let i = 1; i <= 28; i++) {
    const t = i * Math.PI / 42;
    section(166 - 55 * Math.sin(t), 245 - 55 * (1 - Math.cos(t)), t, 35);
  }
  for (let i = 14; i >= 0; i--) {
    const t = i * Math.PI / 84;
    section(175 - 57 * (1 - Math.cos(t)), 91 + 57 * Math.sin(t), Math.PI / 2 + t, 35);
  }
  for (const [z, r] of [[68, 39], [44, 50], [10, 50], [1, 50], [0, 52]]) section(175, z, Math.PI / 2, r);
  return loop;
}

export async function writeRossa(file: string, a: Ware) {
  const shell = new Shell();
  const { deck, wall } = casting(shell);
  const bowl = (y: number, i: number) => sampleBowl(
    wallOutline(137.5 - i, 140 + i, 480 - i, y, 131 - i, 130 - i, 110 - i), 245);
  const throat = (y: number, rx: number, rz: number) => circle(0, y, 245, rx, rz, 192);
  const inside = sweep(shell, [
    bowl(360, -6), bowl(360, -2), bowl(359, 0), bowl(355, 0), bowl(344, 0),
    bowl(310, 7), bowl(271, 28), bowl(237, 61), throat(222, 60, 79),
    throat(208, 44, 57), throat(188, 36, 40), throat(166, 35, 35),
  ], ([, y]) => Math.max(0.04, (y - 166) / 194));
  const sockets = [inside.start];
  for (const x of [-80, 80]) {
    const hole = (y: number, r: number) => circle(x, y, 100, r, r, 48);
    const bore = sweep(shell, [hole(360, 9), hole(359, 7), hole(343, 7), hole(342, 6)],
      ([, y]) => Math.max(0.04, (y - 352) / 8));
    shell.fill(bore.end);
    sockets.push(bore.start);
  }
  shell.fill(deck, sockets);
  const ports = [waste(shell, inside.end)];
  for (const [x, y, rx, ry] of [[0, 310, 27.5, 27.5], [-105, 285, 17, 9], [105, 285, 17, 9]]) {
    const port = (z: number, i: number): Ring => circle(x, z, y, rx + i, ry + i, 80).map(([x, z, y]) => [x, y, z]);
    const bore = sweep(shell, [port(0, 2), port(1, 0), port(7, 0), port(72, 0), port(75, -2)],
      ([,, z]) => Math.max(0.025, 1 - z / 11));
    shell.fill(bore.end, [], true, "xy");
    ports.push(bore.start);
  }
  shell.fill(wall, ports, true, "xy");
  const body = shell.geometry();
  a.part("Ceramic_Body", body).setExtras({ rim_mm: 360, opening_mm: [275, 340], outlet_diameter_mm: 100 });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(202, 40, 50), throat(203, 42, 52)]), water);
  const jet = sleeve([[3, 0], [8, 0], [8, 10], [7, 12], [3, 12]]);
  a.part("Jet_Nozzle", jet.rotateX(Math.PI / 2).translate(0, 323, 142), a.chrome);
  a.part("Jet_Recess", disk(3, 1, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 323, 149), a.dark);
  for (const side of [-1, 1]) {
    const cap = solid([circle(0, 0, 0, 37), circle(0, 4, 0, 39), circle(0, 7, 0, 38), circle(0, 8, 0, 35)]);
    a.part("Fixing_Cap", cap.rotateZ(-side * 1.89).translate(side * 152, 277, 86));
  }
  await stamp(a.doc, a.root, body, [180, 334, 67], "right", 66);
  writeRossaSeat(a);
  return a.save(file);
}
