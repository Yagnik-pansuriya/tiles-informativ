import { disk, sleeve, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, sampleBowl, Shell, spline, type Point, type Ring } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";
import { wallHungSeats, writeWallHungSeat } from "./one-piece.mjs";

// Torento and Sendy have a shallow bow between the two front corners.
function squareOutline(y: number, half: number, back: number, nose: number, radius: number, rear: number, bow: number) {
  return wallOutline(half, back, nose, y, radius, radius, rear).map(([x, h, z]): Point =>
    [x, h, z - bow * (x / half) ** 2 * Math.max(0, 1 - (nose - z) / radius)]);
}

// Work at the shared 360 mm deck elevation until the shell is closed.
function afonRows(): Ring[] {
  const row = (y: number, half: number, nose: number, inset = 0) => {
    const ring = wallOutline(half - inset, 0, nose - inset, 60 + y, half - 7 - inset, 142 + (nose - 435) * 0.5 - inset, 9);
    const side = ring.slice(0, 45);
    const [x, h] = side[44];
    // Keep the step at a constant depth from the mounting face on every row.
    for (const depth of [280, 248, 216, 184, 152, 132, 104, 80, 65, 60, 58, 56, 54, 52, 48, 35, 20]) {
      side.push([x, h, depth]);
    }
    return [...side, ...ring.slice(45, -44), ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  };
  return [
    row(0, 149, 435, 13), row(0, 149, 435, 6), row(2, 149, 435, 1), row(6, 149, 435),
    row(25, 151, 440), row(60, 156, 449), row(155, 170, 478), row(228, 181, 499),
    row(244, 183, 504), row(248, 184, 505), row(251, 184.5, 506), row(255, 185, 507),
    row(285, 190, 518), row(294, 190, 520), row(299, 190, 520, 2),
    row(300, 190, 520, 6), row(300, 190, 520, 10),
  ];
}

// DOCX 68 marks a horizontal shoulder. Fade the relief into the rounded
// nose and lower edge without bending the shoulder or its upright return.
function recess([x, y, z]: Point): Point {
  const ramp = (t: number) => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };
  const cut = 8 * ramp((z - 53) / 7) * ramp((280 - z) / 150) * ramp((311 - y) / 6) * ramp((y - 66) / 90);
  return [x - Math.sign(x) * cut, y, z];
}

type WallHung = keyof typeof wallHungSeats;

function casting(shell: Shell, slug: WallHung) {
  const torento = slug === "torento";
  const sendy = slug === "sendy";
  const row = (y: number, half: number, nose: number, inset = 0) => {
    const ring = torento || sendy
      ? squareOutline(y, half - inset, 0, nose - inset, (sendy ? 61 : 65) - inset, 9, sendy ? 12 : 21)
      : wallOutline(half - inset, 0, nose - inset, y, half - 6 - inset, half - 3 - inset, 9);
    // Split the long tangent spans so the rear corner does not pull
    // the normals across the full length of the bowl.
    const side = ring.slice(0, 45);
    const [x, , z] = side[44];
    for (let i = 1; i < 24; i++) side.push([x, y, z + (9 - z) * i / 24]);
    return [...side, ...ring.slice(45, -44), ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  };
  // Torento has straight, inclined faces with a small roll at each end.
  // Rossa (DOCX 20 and 63) curves into a much narrower keel.
  // DOCX 45 keeps Sendy's back at z = 0 through the full height.
  // Its narrow foot stays upright before the bowl flares toward the rim.
  const rows = slug === "afon" ? afonRows() : slug === "sendy" ? [
    row(0, 132, 435, 11), row(0, 132, 435, 4), row(2, 132, 435), row(8, 132, 435),
    row(70, 132, 435), row(110, 132, 435), row(148, 137, 439),
    row(188, 145, 454), row(229, 155, 478), row(270, 166, 497),
    row(310, 174, 512), row(337, 179, 518), row(350, 180, 520),
    row(356, 180, 520), row(360, 180, 520, 3), row(360, 180, 520, 9),
  ] : torento ? [
    row(18, 145, 451, 11), row(18, 145, 451, 5), row(20, 145, 451, 1),
    row(25, 145.5, 452), row(95, 152, 468), row(265, 168, 506),
    row(341, 175, 525), row(354, 175, 525), row(359, 175, 525, 2),
    row(360, 175, 525, 6), row(360, 175, 525, 10),
  ] : [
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
    const section = columns.map(c => c[j]);
    const next = shell.ring(slug === "afon" ? section.map(recess) : section);
    if (j === 0 && torento) {
      // The shallow projection below the flat underside is included in
      // the drawing's 360 mm overall height.
      const bottom = (y: number, r: number) => circle(0, y, 217, r, r, 96);
      const keel = sweep(shell, [bottom(0, 12), bottom(1, 31), bottom(7, 55), bottom(18, 70), bottom(18, 78)]);
      shell.fill(keel.start, [], false);
      shell.fill(next, [keel.end], false);
    } else if (j === 0) shell.fill(next, [], false);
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

export async function writeWallHung(file: string, a: Ware, slug: WallHung) {
  const torento = slug === "torento";
  const shell = new Shell();
  const afon = slug === "afon";
  const sendy = slug === "sendy";
  const drop = 360 - a.height;
  const { deck, wall } = casting(shell, slug);
  // Torento's printed 150 mm conflicts with the plan. The selected
  // 250 mm width follows the illustration relative to the 350 mm body.
  const width = slug === "rossa" ? 275 : 250;
  const bowl = (y: number, i: number) => sampleBowl(torento || sendy
    ? squareOutline(y, width / 2 - i, 140 + i, 480 - i, sendy ? 32 : 24, 46, 9)
    : wallOutline(width / 2 - i, 140 + i, 480 - i, y, width / 2 - 6.5 - i, 130 - i, (afon ? 100 : 110) - i), 245);
  const throat = (y: number, rx: number, rz: number) => circle(0, y, 245, rx, rz, 192);
  const inside = sweep(shell, [
    bowl(360, -6), bowl(360, -2), bowl(359, 0), bowl(355, 0), bowl(344, 0),
    bowl(310, 7), bowl(271, 28), bowl(237, 61), throat(222, 60, 79),
    throat(208, 44, 57), throat(188, 36, 40), throat(166, 35, 35),
  ], ([, y]) => Math.max(0.04, (y - 166) / 194));
  const sockets = [inside.start];
  for (const x of [-80, 80]) {
    const hole = (y: number, r: number) => circle(x, y, wallHungSeats[slug].axle, r, r, 48);
    const bore = sweep(shell, [hole(360, 9), hole(afon ? 360 : 359, 7), hole(343, 7), hole(342, 6)],
      ([, y]) => Math.max(0.04, (y - 352) / 8));
    shell.fill(bore.end);
    sockets.push(bore.start);
  }
  shell.fill(deck, sockets);
  const ports = [waste(shell, inside.end)];
  const spacing = sendy ? 90 : 105;
  for (const [x, y, rx, ry] of [[0, 310, 27.5, 27.5], [-spacing, 285, 17, 9], [spacing, 285, 17, 9]]) {
    const port = (z: number, i: number): Ring => circle(x, z, y, rx + i, ry + i, 80).map(([x, z, y]) => [x, y, z]);
    // Keep both control rows on Sendy’s mounting plane so the spline starts flush.
    const bore = sweep(shell, [port(0, 2), port(sendy ? 0 : 1, 0), port(7, 0), port(72, 0), port(75, -2)],
      ([,, z]) => Math.max(0.025, 1 - z / 11));
    shell.fill(bore.end, [], true, "xy");
    ports.push(bore.start);
  }
  shell.fill(wall, ports, true, "xy");
  const body = shell.geometry();
  if (drop) body.translate(0, -drop, 0);
  a.part("Ceramic_Body", body).setExtras({ rim_mm: a.height, opening_mm: [width, 340], outlet_diameter_mm: 100 });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(202 - drop, 40, 50), throat(203 - drop, torento ? 46 : 42, torento ? 58 : 52)]), water);
  const jet = sleeve([[3, 0], [8, 0], [8, 10], [7, 12], [3, 12]]);
  a.part("Jet_Nozzle", jet.rotateX(Math.PI / 2).translate(0, 323 - drop, 142), a.chrome);
  a.part("Jet_Recess", disk(3, 1, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 323 - drop, 149), a.dark);
  for (const side of [-1, 1]) {
    if (afon) {
      const cap = solid([circle(0, 0, 0, 29), circle(0, 3, 0, 30), circle(0, 5, 0, 29), circle(0, 6, 0, 27)]);
      a.part("Fixing_Cap", cap.rotateZ(-side * (Math.PI / 2 + 0.16)).translate(side * 166, 213, 95));
      continue;
    }
    const cap = solid([circle(0, 0, 0, 37), circle(0, 4, 0, 39), circle(0, 7, 0, 38), circle(0, 8, 0, 35)]);
    // Align each cap with the local slope of the side wall.
    if (sendy) {
      a.part("Fixing_Cap", cap.scale(1.07, 1, 1.07).rotateZ(-side * (Math.PI / 2 + 0.25)).translate(side * 154.5, 248, 94));
      continue;
    }
    const fixing = torento
      ? cap.rotateZ(-side * (Math.PI / 2 + 0.092)).translate(side * 164, 255, 101)
      : cap.rotateZ(-side * 1.89).translate(side * 152, 277, 86);
    a.part("Fixing_Cap", fixing);
  }
  await stamp(a.doc, a.root, body, [180, 334 - drop, 67], "right", 66);
  writeWallHungSeat(a, slug);
  return a.save(file);
}
