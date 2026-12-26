import { CylinderGeometry } from "three";
import { blend, disk, roundRect, sleeve, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, roundedRectangle, sampleBowl, Shell, type Point, type Ring } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";

// These one-piece castings have a continuous ceramic shell and the same
// seat hardware. The foot, bowl, cistern and lid profiles differ.
export const syphonicProfiles = {
  simon: { base: simonBase, rim: 400, tankDepth: 160, opening: 340, nose: 665, lidRadius: 155, lidDepth: 152, bow: 9, lift: 37 },
  selenza: { base: selenzaBase, rim: 395, tankDepth: 194, opening: 345, nose: 750, lidRadius: 93, lidDepth: 70, bow: 12, lift: 43 },
  dream: { base: dreamBase, rim: 400, tankDepth: 178, opening: 350, nose: 665, lidRadius: 76, lidDepth: 61, bow: 7, lift: 35 },
  metro: { base: metroBase, rim: 400, tankDepth: 150, opening: 350, nose: 675, lidRadius: 96, lidDepth: 76, bow: 18, lift: 34 },
  kolar: { base: kolarBase, rim: 395, tankDepth: 162, opening: 345, nose: 670, lidRadius: 111, lidDepth: 81, bow: 12, lift: 44 },
};
type Profile = (typeof syphonicProfiles)[keyof typeof syphonicProfiles];
const axle = 242;
const pivotHeight = 419;
const outlet = 220;
const fixings = [-80, 80];
// wallOutline samples each front half with 12 straight and 32 curved spans.
const corner = 44;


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

function sideReturns(row: Ring, half: number, back: number, y: number, inset: number, tankSide = 110) {
  const side = row.slice(0, corner + 1);
  for (const p of side) p[0] *= (half - inset) / half;
  side.push([half - inset, y, side[corner][2] - 10], [half - inset, y, 220 + back], [half, y, (tankSide + 212) / 2 + back], [half, y, tankSide + back]);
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

// DOCX 36 shows a diagonal shoulder. Lift the rear of each section
// independently so the break rises toward the tank along both flanks.
function dreamBase() {
  function row(y: number, rearY: number, half: number, back: number, front: number, inset = 0) {
    const t = Math.max(0, (front - 526) / 139);
    const ring = outline(y, half, back, front - inset, 59 + 17 * t, 47 + 14 * t, 10, 5 + 2 * t);
    const section = sideReturns(ring, half, back, y, inset, 161);
    for (const p of section) {
      const fraction = Math.max(0, (front - 38 - p[2]) / (front - 38 - back));
      p[1] += (rearY - y) * fraction;
    }
    return section;
  }
  return [
    row(0, 0, 114, 51, 520), row(0, 0, 120, 45, 526), row(9, 9, 120, 45, 526),
    row(86, 128, 120, 45, 526), row(167, 228, 120, 44, 526),
    row(195, 272, 120, 40, 526), row(216, 306, 120, 33, 526),
    row(230, 324, 122, 26, 529), row(245, 333, 126, 21, 546),
    row(275, 347, 137, 11, 576), row(338, 369, 159, 2, 632),
    row(379, 389, 172, 0, 660), row(388, 393, 175, 0, 665),
    row(394, 396, 175, 0, 665), row(399, 399, 175, 0, 665, 2),
    row(400, 400, 175, 0, 665, 6), row(400, 400, 175, 0, 665, 10),
  ];
}

// DOCX 77 and 34. The lower front is nearly upright. Its shallow
// waist blends into a long slope, with a shorter roll over the nose.
function selenzaBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const t = Math.max(0, Math.min(1, (y - 175) / 201));
    const ring = outline(y, half, back, front - inset, 46 + 47 * t, 48 + 22 * t, 10, 5 + 7 * t);
    return sideReturns(ring, half, back, y, inset, 161);
  }
  return [
    row(0, 127, 127, 650), row(0, 134, 122, 663), row(12, 134, 122, 663),
    row(70, 131, 120, 657), row(140, 126, 107, 650), row(175, 123, 97, 646),
    row(198, 123, 88, 648), row(220, 126, 79, 659), row(249, 133, 66, 679),
    row(276, 143, 52, 699), row(304, 154, 32, 717), row(327, 164, 12, 730),
    row(349, 171, 1, 740), row(368, 174, 0, 746), row(382, 175, 0, 749),
    row(389, 175, 0, 750), row(393, 175, 0, 750, 1), row(395, 175, 0, 750, 5),
    row(395, 175, 0, 750, 10),
  ];
}

// DOCX 26 and 92. A full-height rear support stands proud of the
// pedestal. The return between them continues down to the rolled foot.
function simonBase() {
  function row(y: number, width: number, front: number, support: number, back: number, inset = 0) {
    const t = Math.max(0, Math.min(1, (y - 215) / 160));
    const half = width - inset;
    const ring = outline(y, half, back, front - inset, half - 13, half - 10, 12, 6 + 3 * t);
    const side = ring.slice(0, corner + 1);
    // Round both corners of the step. The recess dies out under the rim.
    const ledge = support - half;
    side.push(
      [half, y, 228], [half, y, 190], [half + 0.04 * ledge, y, 183],
      [half + 0.17 * ledge, y, 179], [support - 0.17 * ledge, y, 177],
      [support - 0.04 * ledge, y, 173], [support, y, 166], [support, y, 137],
    );
    const rear = wallOutline(support, back, front, y, 30, 30, 12).slice(corner + 1, -corner);
    return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 124, 568, 141, 93), row(0, 131, 577, 145, 89),
    row(5, 132, 578, 145, 89), row(14, 131, 577, 145, 89),
    row(21, 125, 571, 145, 89), row(23, 114, 558, 145, 89),
    row(26, 110, 554, 145, 89), row(34, 109, 552, 145, 89),
    row(105, 105, 546, 145, 87), row(190, 102, 539, 145, 78),
    row(215, 102, 537, 145, 71), row(222, 103, 538, 145, 68),
    row(231, 107, 545, 146, 64), row(282, 127, 587, 154, 43),
    row(312, 139, 611, 160, 19), row(328, 145, 624, 163, 4),
    row(348, 153, 639, 166, 1), row(372, 161, 657, 169, 0),
    row(375, 165, 662, 170, 0), row(377, 170, 665, 170, 0),
    row(381, 170, 665, 170, 0), row(395, 170, 665, 170, 0),
    row(399, 170, 665, 170, 0, 2), row(400, 170, 665, 170, 0, 5),
    row(400, 170, 665, 170, 0, 10),
  ];
}

function casting(shell: Shell, profile: Profile, half: number, height: number) {
  const { rim, tankDepth } = profile;
  const base = sweep(shell, profile.base(), () => 1, 4);

  // The rear arc begins at the last straight point on the right side.
  // Complete the section with the front wall, then lift it to the cap.
  const simon = profile === syphonicProfiles.simon;
  const seam = corner + (simon ? 8 : 4);
  const rear = base.end.slice(seam, -seam + 1);
  const square = profile === syphonicProfiles.dream || profile === syphonicProfiles.selenza;
  const joint = height - (profile === syphonicProfiles.selenza ? 41 : 19);
  const tank = (y: number, front: number, inset = 0) => simon
    ? wallOutline(half - inset, inset, front - inset, y, 19 - inset, front - 137 - inset, 12 - inset)
    : wallOutline(half - inset, inset, front - inset, y,
      (square ? 14 : 34) - inset, front - (square ? 161 : 110) - inset, (square ? 10 : 21) - inset);
  const start = tank(rim, tankDepth + 17);
  const face = [rear.at(-1)!, ...shell.ring([...start.slice(1 - corner), ...start.slice(0, corner)]), rear[0]];
  let loop = [...face, ...rear.slice(1, -1)];
  for (const row of [
    tank(rim + 0.6, tankDepth + 11), tank(rim + 3, tankDepth + 6), tank(rim + 7, tankDepth + 2), tank(rim + 14, tankDepth),
    tank(423, tankDepth), tank(joint - 13, tankDepth), tank(joint - 4, tankDepth),
    tank(joint - 1, tankDepth, 1), tank(joint, tankDepth, 3), tank(joint, tankDepth, 6),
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
function trap(shell: Shell, start: number[], pocket: number) {
  // A longer span from the bowl to the outlet needs a shallower turn.
  const bend = pocket === 400 ? Math.PI * 0.75 : 107 * Math.PI / 180;
  const section = (y: number, z: number, angle: number, radius: number) => {
    const ring = circle(0, y, z, radius, radius, start.length).map(([x, h, d]): Point =>
      [x, h - (d - z) * Math.sin(angle), z + (d - z) * Math.cos(angle)]);
    const next = shell.ring(ring, y === 0 ? 1 : Math.max(0.045, 1 - y / 9));
    shell.join(start, next);
    start = next;
  };
  for (let i = 1; i <= 28; i++) {
    const t = i * bend / 28;
    section(218 - 50 * Math.sin(t), pocket - 50 * (1 - Math.cos(t)), t, 32);
  }
  for (let i = 0; i <= 28; i++) {
    const t = (28 - i) * bend / 28;
    section(156 + 50 * Math.sin(t), outlet + 50 * (1 - Math.cos(t)), t, 32);
  }
  for (const [y, r] of [[85, 32], [42, 42], [14, 49], [3, 49], [0, 51], [0, 56]]) section(y, outlet, 0, r);
  return start;
}

function ceramic(a: Ware, profile: Profile) {
  const { rim, opening } = profile;
  const s = new Shell();
  const { deck, foot } = casting(s, profile, a.width / 2, a.height);
  const dream = profile === syphonicProfiles.dream;
  const selenza = profile === syphonicProfiles.selenza;
  const pocket = selenza ? 460 : 400;
  const rear = selenza ? 350 : 270;
  const simon = profile === syphonicProfiles.simon;
  const bowl = (y: number, inset: number) => {
    if (simon) {
      // The D-shaped opening has a short straight back and a round nose.
      const half = 130 - inset;
      return sampleBowl(outline(y, half, 278 + inset, 618 - inset, half - 9, half - 5, 28, 6), pocket);
    }
    return sampleBowl(dream
      ? outline(y, 125 - inset, 280 + inset * 0.61, 630 - inset, 118 - inset, 120 - inset, 63 - inset, 4)
      : outline(y, 130 - inset, rear + inset, rear + opening - inset, 65 - inset / 2, 53 - inset / 2, 105 - inset, 13), pocket);
  };
  const throat = (y: number, rx: number, rz: number) => circle(0, y, pocket, rx, rz, 192);
  const inner = sweep(s, [
    bowl(rim, -6), bowl(rim, -2), bowl(rim - 1, 0), bowl(rim - 4, 0), bowl(rim - 15, 0),
    bowl(357, dream || simon ? 13 : 4), bowl(333, dream || simon ? 34 : 18), bowl(310, dream || simon ? 58 : 42),
    throat(289, 67, 93), throat(272, 48, 65), throat(249, 37, 48),
    throat(231, 32, 32), throat(218, 32, 32),
  ], ([, y]) => 0.045 + 0.955 * Math.min(1, (y - 218) / 165));
  s.fill(deck, [inner.start]);
  s.fill(foot, [trap(s, inner.end, pocket)], false);
  const body = s.geometry();
  a.part("Ceramic_Body", body).setExtras({ rim_mm: rim, outlet_mm: outlet, opening_mm: [dream ? 250 : 260, opening] });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(265, 44, 59), throat(266, 46, 62)]), water);
  return body;
}

function seat(a: Ware, profile: Profile) {
  const { rim, lidRadius, lidDepth, bow, lift } = profile;
  const offset = profile === syphonicProfiles.selenza ? 36 : 0;
  const nose = profile.nose - offset;
  // Mount the entire mechanism relative to the 400 mm reference deck.
  const assembly = a.group("Seat_Assembly", 0, rim - 400, offset);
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
  const half = a.width / 2 - 2;
  const dream = profile === syphonicProfiles.dream;
  const edge = (y: number, i: number) => sides(outline(y, half - 2 - i, 255 + i, nose - 4 - i, lidRadius - 2 - i, lidDepth - 2 - i, 14 - i, bow - 1));
  const hole = (y: number, i: number) => {
    if (profile === syphonicProfiles.simon) return sides(outline(y, 122 - i, 302 + i, 606 - i, 111 - i, 115 - i, 35, 5));
    return sides(dream
      ? outline(y, 117 - i, 304 + i, 618 - i, 110, 114, 59, 5)
      : outline(y, 122 - i, 301 + offset + i, nose - 60 - i, 60, 51, 91, 11));
  };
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
  slice(244, half - 10, 6);
  slice(246, half - 4);
  slice(252, half - 1);
  for (let z = 258; z <= 318; z += 6) slice(z, half);
  slice(410, half);
  if (nose - 1 - lidDepth > 560) slice(560, half);
  const flat = half - lidRadius;
  for (let i = 0; i <= 32; i++) {
    const t = i * Math.PI / 64;
    const x = flat + lidRadius * Math.cos(t);
    slice(nose - 1 - lidDepth + (lidDepth - bow * (x / half) ** 2) * Math.sin(t), x);
  }
  for (let x = flat - 7; x >= 5; x -= 5) slice(nose - 1 - bow * (x / half) ** 2, x);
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

export async function writeSyphonic(file: string, a: Ware, slug: keyof typeof syphonicProfiles) {
  const profile = syphonicProfiles[slug];
  const { tankDepth } = profile;
  const body = ceramic(a, profile);
  if (slug !== "metro" && slug !== "simon") {
    // Inbuilt jet below the rear lip of the bowl.
    const rear = { dream: 282, kolar: 270, selenza: 350 }[slug];
    const nozzle = sleeve([[3, 0], [8, 0], [8, 6], [7, 8], [3, 8]]);
    a.part("Jet_Nozzle", nozzle.rotateX(Math.PI / 2).translate(0, 368, rear), a.chrome);
    a.part("Jet_Recess", disk(3, 1, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 368, rear + 4), a.dark);
  }
  if (slug === "simon") {
    const lid = (drop: number, i: number) => wallOutline(170 - i, i, tankDepth - i, a.height - drop, 19 - i, 23 - i, 12 - i);
    a.part("Cistern_Lid", solid([lid(18, 5), lid(18, 1), lid(16, 0), lid(4, 0), lid(0, 3), lid(0, 8)]));
  } else if (slug === "selenza") {
    const lid = (drop: number, i: number) => wallOutline(175 - i, i, tankDepth - i, a.height - drop, 14 - i, 16 - i, 10 - i);
    a.part("Cistern_Lid", solid([lid(40, 6), lid(40, 2), lid(38, 0), lid(4, 0), lid(0, 3), lid(0, 8)]));
  } else {
    const cap = (drop: number, i: number) => slug === "dream"
      ? wallOutline(173 - i, 2 + i, tankDepth - 2 - i, a.height - drop, 13 - i, 14 - i, 10 - i)
      : wallOutline(180 - i, i, tankDepth - i, a.height - drop, 34 - i, 40 - i, 21 - i);
    a.part("Cistern_Lid", solid([cap(18, 5), cap(18, 1), cap(16, 0), cap(4, 0), cap(0, 3), cap(0, 8)]));
  }
  seat(a, profile);
  const ink = await stamp(a.doc, a.root, body, [0, a.height - (slug === "selenza" ? 64 : 46), tankDepth], "front", 75);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return a.save(file);
}
