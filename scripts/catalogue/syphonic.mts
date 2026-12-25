import { CylinderGeometry } from "three";
import { blend, disk, roundRect, sleeve, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, roundedRectangle, sampleBowl, Shell, type Point, type Ring } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";

// Both one-piece castings have a continuous ceramic shell and the same
// seat hardware. The foot, bowl, cistern and lid profiles differ.
const profiles = {
  metro: { base: metroBase, rim: 400, tankDepth: 150, opening: 350, nose: 675, lidRadius: 96, lidDepth: 76, bow: 18, lift: 34 },
  kolar: { base: kolarBase, rim: 395, tankDepth: 162, opening: 345, nose: 670, lidRadius: 111, lidDepth: 81, bow: 12, lift: 44 },
};
type Profile = (typeof profiles)[keyof typeof profiles];
const axle = 242;
const pivotHeight = 419;
const outlet = 220;
const fixings = [-80, 80];
// wallOutline samples each front half with 12 straight and 32 curved spans.
const corner = 44;
const seam = corner + 4;

// Shallow bow between the two broad front corners. The straight returns
// on either side run all the way back to the cistern.
function outline(y: number, half: number, back: number, front: number, rx: number, rz: number, rear: number, bow: number) {
  return wallOutline(half, back, front, y, rx, rz, rear).map(([x, h, z]): Point =>
    [x, h, z - bow * (x / half) ** 2 * Math.max(0, 1 - (front - z) / rz)]);
}

// The pedestal and tank share a single skin. Keep the back of the top
// row upright while rolling just the exposed sides and nose onto the deck.
function pedestal(y: number, half: number, back: number, front: number, inset = 0) {
  const t = Math.min(1, y / 380);
  const row = outline(y, half, back, front - inset, 100 - 4 * t, 60 + 15 * t, 16 + 5 * t, 15 + 3 * t);
  return sideReturns(row, half, back, y, inset);
}

function sideReturns(row: Ring, half: number, back: number, y: number, inset: number) {
  const side = row.slice(0, corner + 1);
  for (const p of side) p[0] *= (half - inset) / half;
  side.push([half - inset, y, side[corner][2] - 10], [half - inset, y, 220 + back], [half, y, 161 + back], [half, y, 110 + back]);
  return [...side, ...row.slice(corner + 1, -corner), ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
}

function metroBase() {
  return [
    pedestal(0, 140, 78, 623), pedestal(0, 144, 74, 627), pedestal(5, 144, 74, 627),
    pedestal(48, 148, 72, 636), pedestal(154, 158, 65, 652),
    pedestal(245, 167, 51, 664), pedestal(300, 173, 29, 670),
    pedestal(353, 180, 1, 674), pedestal(375, 180, 0, 675),
    pedestal(388, 180, 0, 675), pedestal(396, 180, 0, 675, 1),
    pedestal(400, 180, 0, 675, 5), pedestal(400, 180, 0, 675, 10),
  ];
}

// The lower front is almost semicircular in plan. The nose projects over
// the foot while the back sweeps gradually out toward the vertical tank.
function kolarBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const t = Math.min(1, Math.max(0, (front - 555) / 105));
    const rear = 9 + 12 * Math.min(1, y / 370);
    const ring = outline(y, half, back, front - inset, 136 - 31 * t, 105 - 28 * t, rear, 16 - 4 * t);
    return sideReturns(ring, half, back, y, inset);
  }
  return [
    row(0, 143, 77, 550), row(0, 147, 73, 554), row(5, 147, 73, 554),
    row(72, 147, 76, 554), row(149, 149, 68, 556), row(190, 152, 59, 560),
    row(219, 155, 50, 569), row(243, 158.5, 41, 587), row(266, 162, 32, 614),
    row(285, 165, 23, 647), row(292, 166.1, 20, 657), row(304, 168, 15, 660),
    row(340, 174, 1, 666), row(371, 180, 0, 670), row(382, 180, 0, 670),
    row(391, 180, 0, 670, 1), row(395, 180, 0, 670, 5), row(395, 180, 0, 670, 10),
  ];
}

function casting(shell: Shell, profile: Profile) {
  const { rim, tankDepth } = profile;
  const base = sweep(shell, profile.base(), () => 1, 4);

  // The rear arc begins at the last straight point on the right side.
  // Complete the section with the front wall, then lift it to the cap.
  const rear = base.end.slice(seam, -seam + 1);
  const tank = (y: number, front: number, inset = 0) =>
    wallOutline(180 - inset, inset, front - inset, y, 34 - inset, front - 110 - inset, 21 - inset);
  const start = tank(rim, tankDepth + 17);
  const face = [rear.at(-1)!, ...shell.ring([...start.slice(1 - corner), ...start.slice(0, corner)]), rear[0]];
  let loop = [...face, ...rear.slice(1, -1)];
  for (const row of [
    tank(rim + 0.6, tankDepth + 11), tank(rim + 3, tankDepth + 6), tank(rim + 7, tankDepth + 2), tank(rim + 14, tankDepth),
    tank(423, tankDepth), tank(718, tankDepth), tank(727, tankDepth),
    tank(730, tankDepth, 1), tank(731, tankDepth, 3), tank(731, tankDepth, 6),
  ]) {
    const next = shell.ring([...row.slice(-corner), ...row.slice(0, -corner)]);
    shell.join(loop, next);
    loop = next;
  }
  shell.fill(loop);
  const deck = [...base.end.slice(-seam + 1), ...base.end.slice(0, seam), ...face.slice().reverse()];
  return { deck, foot: base.start };
}

// The two bends run from the water pocket to a single 220 mm rough-in.
// Use sections normal to the centreline so the passage stays open on turns.
function trap(shell: Shell, start: number[]) {
  const section = (y: number, z: number, angle: number, radius: number) => {
    const ring = circle(0, y, z, radius, radius, start.length).map(([x, h, d]): Point =>
      [x, h - (d - z) * Math.sin(angle), z + (d - z) * Math.cos(angle)]);
    const next = shell.ring(ring, y === 0 ? 1 : Math.max(0.045, 1 - y / 9));
    shell.join(start, next);
    start = next;
  };
  for (let i = 1; i <= 28; i++) {
    const t = i * Math.PI * 0.75 / 28;
    section(218 - 50 * Math.sin(t), 400 - 50 * (1 - Math.cos(t)), t, 32);
  }
  for (let i = 0; i <= 28; i++) {
    const t = (28 - i) * Math.PI * 0.75 / 28;
    section(156 + 50 * Math.sin(t), outlet + 50 * (1 - Math.cos(t)), t, 32);
  }
  for (const [y, r] of [[85, 32], [42, 42], [14, 49], [3, 49], [0, 51], [0, 56]]) section(y, outlet, 0, r);
  return start;
}

function ceramic(a: Ware, profile: Profile) {
  const { rim, opening } = profile;
  const s = new Shell();
  const { deck, foot } = casting(s, profile);
  const bowl = (y: number, inset: number) =>
    sampleBowl(outline(y, 130 - inset, 270 + inset, 270 + opening - inset, 65 - inset / 2, 53 - inset / 2, 105 - inset, 13), 400);
  const throat = (y: number, rx: number, rz: number) => circle(0, y, 400, rx, rz, 192);
  const inner = sweep(s, [
    bowl(rim, -6), bowl(rim, -2), bowl(rim - 1, 0), bowl(rim - 4, 0), bowl(rim - 15, 0),
    bowl(357, 4), bowl(333, 18), bowl(310, 42),
    throat(289, 67, 93), throat(272, 48, 65), throat(249, 37, 48),
    throat(231, 32, 32), throat(218, 32, 32),
  ], ([, y]) => 0.045 + 0.955 * Math.min(1, (y - 218) / 165));
  s.fill(deck, [inner.start]);
  s.fill(foot, [trap(s, inner.end)], false);
  const body = s.geometry();
  a.part("Ceramic_Body", body).setExtras({ rim_mm: rim, outlet_mm: outlet, opening_mm: [260, opening] });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(265, 44, 59), throat(266, 46, 62)]), water);
  return body;
}

function seat(a: Ware, profile: Profile) {
  const { rim, nose, lidRadius, lidDepth, bow, lift } = profile;
  // Mount the entire mechanism relative to the 400 mm reference deck.
  const assembly = a.group("Seat_Assembly", 0, rim - 400);
  const pivot = a.group("Lid_Pivot", 0, pivotHeight, axle, assembly);
  const plastic = a.glaze("Seat_Colour", "#f7f7f6", 0.28);
  const rubber = a.glaze("Seat_Pads", "#aaa9a6", 0.6);
  const s = new Shell();
  // Subdivide the straight sides and rear land before bending the seat.
  // Otherwise a long triangle cuts diagonally through the raised cover.
  function sides(row: Ring) {
    const segment = (i: number) => Array.from({ length: 24 }, (_, j) => blend([row[i]], [row[i + 1]], (j + 1) / 25)[0]);
    return [...row.slice(0, corner + 1), ...segment(corner), ...row.slice(corner + 1, -corner), ...segment(row.length - 1 - corner), ...row.slice(-corner)];
  }
  const edge = (y: number, i: number) => sides(outline(y, 176 - i, 255 + i, nose - 4 - i, lidRadius - 2 - i, lidDepth - 2 - i, 14 - i, bow - 1));
  const hole = (y: number, i: number) => sides(outline(y, 122 - i, 301 + i, nose - 60 - i, 60, 51, 91, 11));
  const land = (y: number, t: number) => blend(edge(y, 5), hole(y, -5), t);
  const ring = sweep(s, [
    land(404, 0.5), land(404, 0.25), edge(404, 5), edge(404, 1), edge(406, 0), edge(411, 0), edge(413, 1), edge(413, 5),
    land(413, 0.25), land(413, 0.5), land(413, 0.75), hole(413, -5), hole(413, -1), hole(411, 0), hole(406, 0),
    hole(404, -1), hole(404, -5), land(404, 0.75),
  ], ([, y]) => 0.27 + 0.73 * Math.min(1, (y - 404) / 3));
  s.join(ring.end, ring.start);
  for (const p of s.points) p[1] += 14 * Math.max(0, (302 - p[2]) / 47) ** 2;
  a.part("Seat_Ring", s.geometry(), plastic, assembly);

  // Loft across the lid so its full width curls upwards at the back.
  // Each transverse section has a rolled top and underside.
  const sections: Ring[] = [];
  const slice = (z: number, half: number, thickness = 10) =>
    sections.push(roundedRectangle(2 * half, -thickness / 2, thickness / 2, Math.min(2, thickness * 0.42), z, 3));
  slice(244, 168, 6);
  slice(246, 174);
  slice(252, 177);
  for (let z = 258; z <= 318; z += 6) slice(z, 178);
  slice(410, 178);
  slice(560, 178);
  const flat = 178 - lidRadius;
  for (let i = 0; i <= 32; i++) {
    const t = i * Math.PI / 64;
    const x = flat + lidRadius * Math.cos(t);
    slice(nose - 1 - lidDepth + (lidDepth - bow * (x / 178) ** 2) * Math.sin(t), x);
  }
  for (let x = flat - 7; x >= 5; x -= 5) slice(nose - 1 - bow * (x / 178) ** 2, x);
  const lid = solid(sections, ([,, z]) => 0.2 + 0.8 * Math.min(1, (5 - z) / 2)).rotateX(Math.PI / 2);
  const pos = lid.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const rise = lift * Math.max(0, (313 - pos.getZ(i)) / 69) ** 2;
    pos.setY(i, pos.getY(i) + 420 + rise);
  }
  lid.computeVertexNormals();
  a.part("Lid", lid.translate(0, -pivotHeight, -axle), plastic, pivot);
  a.part("Hinge_Barrel", new CylinderGeometry(9, 9, 324, 48).rotateZ(Math.PI / 2), plastic, pivot);
  for (const x of fixings) {
    a.part("Seat_Post", disk(11, 8, x, 404, axle), a.chrome, assembly);
    // The rotating barrel clears the inside of the fixed sleeves. Each
    // sleeve connects to the back of the stationary seat and its mounting post.
    const bearing = sleeve([[9.4, -10], [11.5, -10], [12, -9], [12, 9], [11.5, 10], [9.4, 10]]);
    a.part("Hinge_Bearing", bearing.rotateZ(Math.PI / 2).translate(x, pivotHeight, axle), plastic, assembly);
    a.part("Seat_Link", roundRect(19, 252, 267, 415, 8, 0.24).translate(x, 0, 0), plastic, assembly);
    const arm = (y: number, back: number, front: number) => outline(y, 11, back, front, 2, 1.5, 1.5, 0);
    const strap = solid([arm(1, -5, 5), arm(4, -6, 8), arm(23, 1, 11), arm(27, 5, 11), arm(28, 6, 10)]);
    a.part("Lid_Strap", strap.translate(Math.sign(x) * 143, 0, 0), plastic, pivot);
    for (const z of [350, 544]) a.part("Seat_Buffer", disk(8, 4, Math.sign(x) * 152, 402, z), rubber, assembly);
  }
  a.animate(pivot, 98);
}

export async function writeSyphonic(file: string, a: Ware, slug: keyof typeof profiles) {
  const profile = profiles[slug];
  const { tankDepth } = profile;
  const body = ceramic(a, profile);
  if (slug === "kolar") {
    // Inbuilt jet below the rear lip of the rimless bowl.
    const nozzle = sleeve([[3, 0], [8, 0], [8, 6], [7, 8], [3, 8]]);
    a.part("Jet_Nozzle", nozzle.rotateX(Math.PI / 2).translate(0, 368, 270), a.chrome);
    a.part("Jet_Recess", disk(3, 1, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 368, 274), a.dark);
  }
  const cap = (y: number, i: number) => wallOutline(180 - i, i, tankDepth - i, y, 34 - i, 40 - i, 21 - i);
  a.part("Cistern_Lid", solid([cap(732, 5), cap(732, 1), cap(734, 0), cap(746, 0), cap(750, 3), cap(750, 8)]));
  seat(a, profile);
  const ink = await stamp(a.doc, a.root, body, [0, 704, tankDepth], "front", 75);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return a.save(file);
}
