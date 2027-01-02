import { CylinderGeometry } from "three";
import { blend, disk, roundRect, sleeve, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, roundedRectangle, sampleBowl, Shell, spline, subdivideRear, type Point, type Ring } from "./profile.mjs";
import { operaBase, operaCasting, operaHood } from "./opera.mjs";
import { opalBase, opalCap, opalHood, opalInlay } from "./opal.mjs";
import { wallOutline } from "./wall-basin.mjs";

// These one-piece castings have a continuous ceramic shell and the same
// seat hardware. The foot, bowl, cistern and lid profiles differ.
export const onePieceProfiles = {
  opera: { base: operaBase, rim: 385, tankDepth: 185, opening: 320, nose: 660, lidRadius: 190, lidDepth: 193, bow: 4, lift: 45 },
  opal: { base: opalBase, rim: 385, tankDepth: 185, opening: 320, nose: 660, lidRadius: 190, lidDepth: 193, bow: 4, lift: 45 },
  onix: { base: onixBase, rim: 380, tankDepth: 154, opening: 340, nose: 655, lidRadius: 181, lidDepth: 181, bow: 5, lift: 39 },
  sonet: { base: sonetBase, rim: 410, tankDepth: 157, opening: 310, nose: 630, lidRadius: 96, lidDepth: 85, bow: 9, lift: 36 },
  niyon: { base: niyonBase, rim: 410, tankDepth: 171, opening: 330, nose: 695, lidRadius: 11, lidDepth: 11, bow: 1, lift: 35 },
  arbo: { base: arboBase, rim: 400, tankDepth: 150, opening: 340, nose: 690, lidRadius: 169, lidDepth: 166, bow: 4, lift: 39 },
  skoda: { base: skodaBase, rim: 400, tankDepth: 145, opening: 340, nose: 660, lidRadius: 91, lidDepth: 72, bow: 12, lift: 34 },
  selon: { base: selonBase, rim: 400, tankDepth: 172, opening: 330, nose: 700, lidRadius: 105, lidDepth: 95, bow: 19, lift: 36 },
  casio: { base: casioBase, rim: 405, tankDepth: 159, opening: 350, nose: 660, lidRadius: 105, lidDepth: 86, bow: 20, lift: 36 },
  spono: { base: sponoBase, rim: 420, tankDepth: 155, opening: 340, nose: 680, lidRadius: 98, lidDepth: 80, bow: 15, lift: 39 },
  asco: { base: ascoBase, rim: 405, tankDepth: 153, opening: 340, nose: 665, lidRadius: 86, lidDepth: 78, bow: 16, lift: 33 },
  simon: { base: simonBase, rim: 400, tankDepth: 160, opening: 340, nose: 665, lidRadius: 155, lidDepth: 152, bow: 9, lift: 37 },
  selenza: { base: selenzaBase, rim: 395, tankDepth: 194, opening: 345, nose: 750, lidRadius: 93, lidDepth: 70, bow: 12, lift: 43 },
  dream: { base: dreamBase, rim: 400, tankDepth: 178, opening: 350, nose: 665, lidRadius: 76, lidDepth: 61, bow: 7, lift: 35 },
  metro: { base: metroBase, rim: 400, tankDepth: 150, opening: 350, nose: 675, lidRadius: 96, lidDepth: 76, bow: 18, lift: 34 },
  kolar: { base: kolarBase, rim: 395, tankDepth: 162, opening: 345, nose: 670, lidRadius: 111, lidDepth: 81, bow: 12, lift: 44 },
};
type Profile = (typeof onePieceProfiles)[keyof typeof onePieceProfiles];
const axle = 242;
const capShelfDrop = 19.7;
const outlet = 220;
const fixings = [-80, 80];

function seatOffset(profile: Profile) {
  if (profile === onePieceProfiles.opal || profile === onePieceProfiles.opera) return 12;
  if (profile === onePieceProfiles.onix) return -22;
  if (profile === onePieceProfiles.sonet) return -24;
  if (profile === onePieceProfiles.selenza) return 36;
  if (profile === onePieceProfiles.spono) return -30;
  if (profile === onePieceProfiles.skoda) return -21;
  if (profile === onePieceProfiles.arbo) return -28;
  if (profile === onePieceProfiles.casio) return -10;
  if (profile === onePieceProfiles.selon) return 6;
  return 0;
}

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

// The raised strip turns from the front edge of the
// cistern onto the rim. Keep the same section through the tank/deck join.
function raisedBand(row: Ring, relief: number, seam = corner, length = 34) {
  const side = row.slice(0, seam + 1);
  const [half, y, z] = side[seam];
  const rear = row.slice(seam + 1, -seam);
  const span = Math.min(length, (z - rear[0][2]) * 0.9);
  for (const [t, drop] of [[0.34, 0], [0.48, 0.08], [0.61, 0.4], [0.72, 0.77], [0.85, 0.96], [1, 1]]) {
    side.push([half - relief * drop, y, z - span * t]);
  }
  for (const p of rear) p[0] -= Math.sign(p[0]) * relief;
  return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
}

// Onix, DOCX 89. The near-vertical heel rolls continuously into the
// back of the cistern. The rounded front flares earlier than the rear.
function onixBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const ring = outline(y, half, back, front - inset, half - 9, half - 7, 14, 6);
    return sideReturns(ring, half, back, y, inset, 135);
  }
  return [
    row(0, 159, 95, 580), row(0, 164, 92, 586), row(5, 165, 91, 589),
    row(40, 168, 91, 605), row(90, 173, 90, 625), row(150, 178, 87, 640),
    row(205, 183, 79, 649), row(255, 187, 65, 654), row(300, 189, 45, 655),
    row(339, 190, 18, 655), row(358, 190, 3, 655), row(368, 190, 0, 655),
    row(375, 190, 0, 655, 1), row(380, 190, 0, 655, 5), row(380, 190, 0, 655, 10),
  ];
}

// Sonet (issue.docx, image 23). The rear buttress projects out from
// the narrow foot and blends into the lower edge of the apron.
function sonetBase() {
  function row(y: number, half: number, front: number, support: number, back: number, inset = 0) {
    const width = half - inset;
    const t = Math.max(0, Math.min(1, (y - 210) / 135));
    const side = outline(y, width, back, front - inset, 39 + 57 * t - inset,
      35 + 50 * t - inset, 10, 5 + 4 * t).slice(0, corner + 1);
    // ONE PIECE image 6. Keep the rear step upright below the apron.
    const rib = 154 + 34 * (1 - t);
    side.push([width, y, 340], [width, y, 255]);
    for (const [dz, fraction] of [[13, 0], [8, 0.04], [6, 0.16], [5, 0.84], [3, 0.96], [0, 1]]) {
      side.push([width + fraction * (support - width), y, rib + dz]);
    }
    side.push([support, y, 149], [support, y, 143]);
    const rear = wallOutline(support, back, front, y, 14, 14, 11).slice(corner + 1, -corner);
    return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 103, 535, 137, 91), row(0, 108, 540, 142, 86), row(6, 109, 541, 143, 85),
    row(100, 107, 532, 143, 85), row(185, 106, 523, 144, 78),
    row(211, 107, 521, 146, 71), row(226, 110, 525, 148, 65),
    row(245, 118, 544, 151, 57), row(271, 132, 580, 157, 44),
    row(298, 147, 603, 163, 28), row(328, 162, 615, 170, 11),
    row(341, 167, 618, 173, 6), row(344, 172, 627, 174, 5),
    row(349, 175, 630, 175, 4), row(374, 175, 630, 175, 0),
    row(404, 175, 630, 175, 0), row(409, 175, 630, 175, 0, 2),
    row(410, 175, 630, 175, 0, 6), row(410, 175, 630, 175, 0, 10),
  ];
}

// DOCX 22, 44 and 61. Keep the square apron full width above the
// inclined sides. The narrow pedestal steps out again under the tank.
function niyonBase() {
  function row(y: number, half: number, front: number, support: number, back: number, inset = 0) {
    const width = half - inset;
    const side = wallOutline(width, back, front - inset, y, 14 - inset, 14 - inset, 11).slice(0, corner + 1);
    const step = support - width;
    // ONE PIECE images 1 and 3. Hold a narrow reveal up to the apron.
    const t = Math.max(0, Math.min(1, (y - 215) / 129));
    const rib = 174 - 5 * t;
    side.push(
      [width, y, front - 38], [width, y, 260],
      [width, y, rib + 15], [width + step * 0.04, y, rib + 10],
      [width + step * 0.16, y, rib + 8], [support - step * 0.16, y, rib + 7],
      [support - step * 0.04, y, rib + 4], [support, y, rib],
      [support, y, 165], [support, y, 157],
    );
    const rear = wallOutline(support, back, front, y, 14, 14, 11).slice(corner + 1, -corner);
    return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 103, 579, 139, 86), row(0, 108, 584, 144, 81), row(5, 109, 585, 145, 80),
    row(96, 108, 575, 145, 80), row(193, 107, 565, 145, 80),
    row(211, 107, 564, 145, 79), row(215, 108, 565, 145, 78),
    row(220, 111, 570, 146, 77), row(280, 147, 633, 163, 58),
    row(332, 181, 689, 182, 27), row(337, 184, 694, 184, 24),
    row(341, 185, 695, 185, 21), row(348, 185, 695, 185, 17),
    row(364, 185, 695, 185, 9), row(391, 185, 695, 185, 1),
    row(405, 185, 695, 185, 0), row(409, 185, 695, 185, 0, 2),
    row(410, 185, 695, 185, 0, 6), row(410, 185, 695, 185, 0, 10),
  ];
}

// Arbo (DOCX 13 and 86). The narrow bead wraps around the round nose
// and turns up the tank. The foot flares gently below the waist.
function arboBase() {
  function row(y: number, half: number, back: number, front: number, turn = 0, inset = 0) {
    const ring = outline(y, half, back, front - inset, half - 13, half - 16, 11, 4);
    const sides = sideReturns(ring, half, 0, y, inset, 130 + turn);
    return subdivideRear(raisedBand(sides, Math.max(0, half - 178), corner + 4, 22), arboRearSpans);
  }
  return [
    row(0, 140, 66, 608), row(0, 145, 61, 613), row(6, 145, 61, 613),
    row(88, 138, 67, 605), row(155, 136, 68, 604), row(209, 137, 64, 607),
    row(262, 143, 51, 620), row(300, 152, 34, 638), row(333, 163, 10, 656),
    row(361, 172, 3, 672), row(377, 176, 1, 681, 18), row(381, 177, 0, 683, 21),
    row(383, 178, 0, 684, 19), row(385, 181.5, 0, 689, 13),
    row(388, 182.5, 0, 690, 7), row(393, 182.5, 0, 690, 2),
    row(397, 182.5, 0, 690, 0, 1), row(400, 182.5, 0, 690, 0, 5), row(400, 182.5, 0, 690, 0, 9),
  ];
}

// Keep matching spans on the rear of each ring. At the cap shelf this
// edge becomes the inside of the bowed front wall.
const arboRearSpans = 17;

// The plan shows a shallow bow across both the front wall and the cap.
function arboTankCurve(row: Ring) {
  for (const p of row) p[2] *= 1 - 0.07 * (p[0] / 182.5) ** 2;
  return row;
}

// Skoda (DOCX 57, 87 and 90).
function skodaBase() {
  function row(y: number, half: number, back: number, front: number, turn = 0, inset = 0) {
    const t = Math.min(1, Math.max(0, (y - 150) / 205));
    const ring = outline(y, half, back, front - inset, 43 + 48 * t, 40 + 32 * t, 11, 6 + 6 * t);
    return raisedBand(sideReturns(ring, half, 0, y, inset, 133 + turn), Math.max(0, half - 171), corner + 4);
  }
  return [
    row(0, 116, 58, 586), row(0, 121, 53, 591), row(5, 122, 52, 592),
    row(74, 121, 54, 590), row(143, 122, 53, 589), row(182, 123, 51, 592),
    row(217, 127, 47, 602), row(254, 137, 35, 618), row(297, 155, 20, 638),
    row(327, 166, 8, 649, 12), row(343, 170, 4, 654, 37),
    row(347, 171, 3, 655, 39), row(351, 173, 2, 656, 30),
    row(355, 176, 1, 657, 21), row(362, 177.5, 0, 658, 12),
    row(376, 177.5, 0, 660, 4), row(391, 177.5, 0, 660, 0),
    row(397, 177.5, 0, 660, 0, 1), row(400, 177.5, 0, 660, 0, 6), row(400, 177.5, 0, 660, 0, 10),
  ];
}

// DOCX 58 and 38. The rear upright ends flush at the floor. The groove
// runs up its front edge, then widens into the recess under the rim.
function selonBase() {
  function row(y: number, width: number, front: number, waist: number, support: number, back: number, inset = 0) {
    const t = Math.max(0, Math.min(1, (y - 195) / 137));
    const half = width - inset;
    const ring = outline(y, half, back, front - inset, 41 + 64 * t, 38 + 57 * t, 12, 10 + 9 * t);
    const side = ring.slice(0, corner + 1);
    // The underside slopes back towards the tank as the bowl widens.
    // Soften both ends of the recess without rounding off the vertical rib.
    const shoulder = 358 - 56 * t;
    const slope = half - waist;
    // ONE PIECE image 10. Blend the rib back into the support before
    // the bowl shoulder reaches the underside of the rim.
    const blend = Math.max(0, Math.min(1, (y - 196) / 136));
    const step = support - waist;
    // Leave room for the fillet where the cistern rises from the deck.
    const rib = 171 - 32 * blend + 39 * Math.max(0, Math.min(1, (y - 344) / 47));
    side.push(
      [half, y, shoulder + 60], [half, y, shoulder + 18],
      [half - slope * 0.04, y, shoulder + 8], [half - slope * 0.18, y, shoulder + 2],
      [waist + slope * 0.19, y, shoulder - 3], [waist + slope * 0.04, y, shoulder - 9],
      [waist, y, shoulder - 21], [waist, y, rib + 17],
      [waist + step * 0.05, y, rib + 8], [waist + step * 0.19, y, rib + 3],
      [support - step * 0.17, y, rib], [support - step * 0.04, y, rib - 5],
      [support, y, rib - 12], [support, y, rib - 25],
    );
    const rear = wallOutline(support, back, front, y, 30, 30, 12).slice(corner + 1, -corner);
    return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 122, 578, 122, 143, 84), row(0, 128, 584, 128, 149, 79),
    row(7, 128, 584, 128, 149, 79), row(72, 125, 578, 125, 149, 78),
    row(147, 122, 571, 122, 149, 74), row(186, 120, 567, 120, 150, 68),
    row(196, 120, 567, 120, 151, 65), row(205, 121, 573, 120, 152, 62),
    row(229, 129, 599, 120, 157, 53), row(272, 147, 646, 120, 167, 30),
    row(309, 163, 680, 120, 177, 10), row(326, 168, 690, 120, 180, 3),
    row(332, 170, 693, 123, 180, 1), row(334, 172, 694, 131, 180, 0),
    row(335, 176, 697, 170, 180, 0), row(338, 180, 700, 180, 180, 0),
    row(344, 180, 700, 180, 180, 0), row(391, 180, 700, 180, 180, 0),
    row(398, 180, 700, 180, 180, 0, 1), row(400, 180, 700, 175, 180, 0, 5),
    row(400, 180, 700, 170, 180, 0, 10),
  ];
}

// DOCX 40 and 80. The foot draws in gently before the bowl flares out.
// Two longitudinal samples mark the edges of each recessed side panel.
function casioBase() {
  function row(y: number, half: number, back: number, front: number, leading: number, inset = 0) {
    const t = Math.max(0, Math.min(1, (y - 145) / 245));
    const ring = outline(y, half, back, front - inset, 31 + 74 * t, 34 + 52 * t, 11, 4 + 16 * t);
    const tank = Math.max(0, Math.min(1, (y - 354) / 36));
    const side = ring.slice(0, corner + 1);
    for (const p of side) p[0] *= (half - inset) / half;
    const trailing = 131 + 5 * Math.sin(Math.PI * y / 354);
    side.push(
      [half - inset, y, side[corner][2] - 10], [half - inset, y, leading],
      [half, y, trailing + 52 * tank], [half, y, 105 + 39 * tank],
    );
    return [...side, ...ring.slice(corner + 1, -corner), ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 115, 69, 582, 300), row(0, 120, 64, 587, 300), row(6, 120, 64, 587, 300),
    row(32, 116, 65, 581, 301), row(44, 114, 66, 579, 302), row(56, 113, 67, 577, 303),
    row(105, 108, 67, 571, 308), row(155, 105, 63, 568, 312), row(190, 106, 55, 574, 313),
    row(223, 109, 44, 584, 313), row(239, 112, 36, 589, 312), row(247, 114, 32, 592, 308),
    row(280, 122, 17, 604, 286), row(315, 134, 4, 619, 267), row(344, 146, 0, 632, 255),
    row(354, 151, 0, 638, 248), row(364, 156, 0, 643, 242), row(382, 165, 0, 653, 241),
    row(391, 174, 0, 659, 240), row(396, 175, 0, 660, 240), row(400, 175, 0, 660, 240),
    row(404, 175, 0, 660, 240, 2), row(405, 175, 0, 660, 240, 6), row(405, 175, 0, 660, 240, 10),
  ];
}

// Leave a window on each flank. Turn its perimeter inward to form the
// reveals, then join the fixing bore on the sill to the underside.
function casioCasting(shell: Shell, rows: Ring[], mounting: number[][]) {
  const columns = rows[0].map((_, i) => spline(rows.map((row) => row[i]), false, 4));
  const loops = columns[0].map((_, j) => shell.ring(columns.map((column) => column[j])));
  const bottom = columns[0].findIndex(([, y]) => y >= 44);
  const top = columns[0].findIndex(([, y]) => y >= 354);
  const right = corner + 2;
  const left = columns.length - right - 1;
  for (let j = 1; j < loops.length; j++) {
    const cut = j > bottom && j <= top;
    shell.join(loops[j - 1], loops[j], (i) => cut && (i === right || i === left));
  }
  for (const edge of [right, left]) {
    const side = edge === right ? 1 : -1;
    const strip = loops.slice(bottom, top + 1);
    // Round the four corners in elevation before rolling the edge inward.
    for (const row of strip) {
      const y = shell.points[row[edge]][1];
      const d = Math.max(0, 1 - Math.min(y - 44, 354 - y) / 12);
      shell.points[row[edge]][2] -= side * 10 * d ** 3;
      shell.points[row[edge + 1]][2] += side * 10 * d ** 3;
    }
    const boundary = [...strip.map((r) => r[edge + 1]), ...strip.map((r) => r[edge]).reverse()];
    // Start on the bottom edge and follow the same winding as the outer skin.
    boundary.unshift(boundary.pop()!);
    let previous = boundary;
    const reveal = (inset: number, depth: number, shade: number, sill = false) => {
      const loop = boundary.map((id) => {
        const [x, y, z] = shell.points[id];
        const h = (y - 44) / 310;
        const upper = Math.max(0, Math.min(1, (y - 225) / 49));
        const front = z > 200;
        const inner = 59 + upper * (front ? 31 : -7);
        const width = Math.abs(x) + depth * (inner - Math.abs(x));
        const dark = 1 - (1 - shade) * (0.37 + 2.12 * upper);
        return shell.vertex([side * width, y + inset * (1 - 2 * h), z + (front ? -inset : inset)], dark);
      });
      shell.join(previous, loop, (i) => sill && i === 0);
      if (sill) {
        const bore = (y: number, r: number) => circle(side * 85, y, 239, r, r, 48);
        const hole = sweep(shell, [bore(50, 10), bore(50, 9), bore(49, 8), bore(3, 8), bore(0, 9), bore(0, 10)],
          ([, y]) => Math.max(0.06, (y - 40) / 10));
        shell.fill([previous[0], previous[1], loop[1], loop[0]], [hole.start]);
        mounting.push(hole.end);
      }
      previous = loop;
    };
    reveal(3, 0.01, 0.98);
    reveal(5, 0.04, 0.95);
    reveal(6, 0.11, 0.92);
    reveal(6, 0.84, 0.74, true);
    reveal(7, 0.94, 0.71);
    reveal(10, 0.99, 0.69);
    reveal(14, 1, 0.7);
    const span = (i: number) => [previous[(previous.length - i) % previous.length], previous[i + 1]];
    for (let i = 1; i < strip.length; i++) shell.join(span(i - 1), span(i), (j) => j === 1);
  }
  return { start: loops[0], end: loops.at(-1)! };
}

// DOCX 55 and 67. A narrow rolled edge projects beyond the flared bowl
// and runs back to the upright face of the tank.
function sponoBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const t = Math.max(0, Math.min(1, (y - 125) / 275));
    const ring = outline(y, half, back, front - inset, 33 + 65 * t, 36 + 44 * t, 11, 5 + 10 * t);
    const section = sideReturns(ring, half, back, y, inset, 145);
    // Fade the bead into the side of the cistern behind the seat.
    const rearHalf = y >= 405 ? 177 : Math.min(176, half + 6 * t);
    for (const point of section.slice(corner + 3, -corner - 2)) {
      point[0] *= rearHalf / half;
    }
    return section;
  }
  return [
    row(0, 126, 76, 598), row(0, 131, 71, 603), row(6, 131, 71, 603),
    row(72, 128, 73, 594), row(137, 126, 71, 590), row(186, 127, 65, 593),
    row(239, 131, 51, 602), row(281, 137, 31, 614), row(320, 146, 11, 628),
    row(358, 158, 3, 646), row(388, 168, 0, 663), row(400, 171, 0, 670),
    row(402, 173, 0, 673), row(405, 179, 0, 679), row(409, 180, 0, 680),
    row(415, 180, 0, 680), row(419, 180, 0, 680, 1),
    row(420, 180, 0, 680, 5), row(420, 180, 0, 680, 10),
  ];
}

// The front wall rises past the removable cap. Turn the rear of the
// casting forward at the cap seat, leaving the front face uninterrupted.
function insetCapTank(height: number, profile: Profile) {
  const { rim, tankDepth: depth } = profile;
  const skoda = profile === onePieceProfiles.skoda;
  const arbo = profile === onePieceProfiles.arbo;
  const width = arbo ? 182.5 : skoda ? 177.5 : 176;
  const root = arbo || skoda ? width : 177;
  const row = (y: number, half: number, back: number, front = depth, radius = 10, rear = 11) => {
    if (arbo) {
      const setback = 13 * Math.min(1, (y - rim) / (height - rim - 28));
      const ring = wallOutline(half, back < 10 ? back + setback : back, front, y, radius, radius, rear);
      return arboTankCurve(subdivideRear(raisedBand(ring, back < 10 ? 4.5 : 0, corner, 22), arboRearSpans));
    }
    const ring = wallOutline(half, back, front, y, radius, radius, rear);
    return skoda ? raisedBand(ring, back < 10 ? 6.5 : 0) : ring;
  };
  return [
    row(rim, root, 0, depth + 14, skoda ? 26 : 24), row(rim + 1, root, 0, depth + 8, 18),
    row(rim + 4, root, 0, depth + 3, 13), row(rim + 10, width, 0, depth + 0.5, 10.5),
    row(rim + 18, width, 0), row(height - 28, width, 0), row(height - 23, width, 0),
    row(height - 21, width, 1), row(height - 20, width, 4),
    row(height - capShelfDrop, width, depth - 19, depth, 10, 5),
    row(height - 19, width, depth - 16, depth, 10, 4),
    row(height - 16, width, depth - 15, depth, 10, 3),
    row(height - 5, width, depth - 15, depth, 10, 3),
    row(height - 2, width, depth - 14, depth, 10, 2),
    row(height, width - 2, depth - 12, depth - 2, 7, 1),
    row(height, width - 3, depth - 11, depth - 3, 6, 1),
  ];
}

// Asco has a continuous taper down to a broad, flat foot. Only the
// rear wall turns in sharply below the cistern.
function ascoBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const t = Math.min(1, y / 380);
    const ring = outline(y, half, back, front - inset, 82 + 4 * t, 75 + 3 * t, 11 + 10 * t, 12 + 4 * t);
    return sideReturns(ring, half, back, y, inset);
  }
  return [
    row(0, 140, 76, 607), row(0, 144, 72, 611), row(5, 144, 72, 611),
    row(95, 153, 70, 628), row(190, 162, 62, 643), row(245, 167, 47, 650),
    row(285, 170, 26, 655), row(330, 174, 5, 660), row(351, 176, 1, 662),
    row(369, 178, 0, 664), row(389, 180, 0, 665), row(397, 180, 0, 665),
    row(402, 180, 0, 665, 1), row(405, 180, 0, 665, 5), row(405, 180, 0, 665, 10),
  ];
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
  const mounting: number[][] = [];
  const casio = profile === onePieceProfiles.casio;
  const arbo = profile === onePieceProfiles.arbo;
  // Occlusion just under the thin overhang, fading out at the tank.
  const shade = ([, y, z]: Point) => arbo
    ? 1 - 0.36 * Math.max(0, 1 - Math.abs(y - 382) / 5) * Math.min(1, Math.max(0, (z - 120) / 40))
    : 1;
  const white: number[] = [];
  const opera = profile === onePieceProfiles.opera;
  const base = opera ? operaCasting(shell, profile.base(), white) : casio ? casioCasting(shell, profile.base(), mounting) : sweep(shell, profile.base(), shade, 4);

  // The rear arc begins at the last straight point on the right side.
  // Complete the section with the front wall, then lift it to the cap.
  const simon = profile === onePieceProfiles.simon;
  const selon = profile === onePieceProfiles.selon;
  const sonet = profile === onePieceProfiles.sonet;
  const niyon = profile === onePieceProfiles.niyon;
  const seam = corner + (opera ? 11 : selon ? 14 : niyon || sonet ? 10 : simon ? 8 : 4);
  const rear = base.end.slice(seam, -seam + 1);
  const square = profile === onePieceProfiles.dream || profile === onePieceProfiles.selenza;
  const upright = niyon || sonet ? 428 : 423;
  const joint = height - (niyon ? 44 : profile === onePieceProfiles.selenza || selon ? 41 : 19);
  const tank = (y: number, front: number, inset = 0) => {
    if (profile === onePieceProfiles.onix) {
      const t = Math.max(0, (y - rim) / (joint - rim));
      return wallOutline(half - 8 * t - inset, inset, front - 20 * t - inset, y,
        19 - inset, front - 135 - inset, 14 - inset);
    }
    if (niyon) {
      // Both sides and the face lean in slightly towards the cap.
      const taper = Math.max(0, (y - upright) / (joint - upright));
      return wallOutline(half - 10 * taper - inset, inset, front - 12 * taper - inset, y,
        14 - inset, front - 157 - inset, 11 - inset);
    }
    const width = half - inset - (casio ? 5 * Math.min(1, (y - rim) / 14) : 0);
    const section = (radius: number, side: number, rear: number) =>
      wallOutline(width, inset, front - inset, y, radius - inset, front - side - inset, rear - inset);
    if (sonet) return section(14, 143, 11);
    if (selon) return section(18, tankDepth - 19, 12);
    if (casio) return section(14, 144, 11);
    if (simon) return section(19, 137, 12);
    return square ? section(14, 161, 10) : section(34, 110, 21);
  };
  const hollow = profile === onePieceProfiles.skoda || arbo;
  const rows = opera ? operaHood() : profile === onePieceProfiles.opal ? opalHood() : profile === onePieceProfiles.spono || hollow ? insetCapTank(height, profile) : [
    tank(rim, tankDepth + 17), tank(rim + 0.6, tankDepth + 11), tank(rim + 3, tankDepth + 6),
    tank(rim + 7, tankDepth + 2), tank(rim + 14, tankDepth), tank(upright, tankDepth),
    tank(joint - 13, tankDepth), tank(joint - 4, tankDepth), tank(joint - 1, tankDepth, 1),
    tank(joint, tankDepth, 3), tank(joint, tankDepth, 6),
  ];
  const start = rows[0];
  const face = [rear.at(-1)!, ...shell.ring([...start.slice(1 - corner), ...start.slice(0, corner)]), rear[0]];
  let loop = [...face, ...rear.slice(1, -1)];
  for (const row of rows.slice(1)) {
    const next = shell.ring([...row.slice(-corner), ...row.slice(0, -corner)]);
    if (hollow && row[0][1] === height - capShelfDrop) {
      // The cap rests on a hollow cistern. Open the long rear span as it
      // turns over the top, then return the walls inside the casting.
      const spans = arbo ? arboRearSpans : 1;
      const first = corner + (loop.length - spans) / 2;
      const end = first + spans;
      shell.join(loop, next, i => i >= first && i < end);
      const cavity = (drop: number, inset: number) =>
        wallOutline(153 - inset, (arbo ? 24 : 15) + inset, tankDepth - 31 - inset, height - drop, 10, 10, 10);
      const tank = sweep(shell, [cavity(20, 0), cavity(23, 1), cavity(240, 1), cavity(260, 5)],
        ([, y]) => Math.max(0.04, (y - height + 60) / 50));
      shell.fill([...loop.slice(first, end + 1), ...next.slice(first, end + 1).reverse()], [tank.start]);
      shell.fill(tank.end);
    } else {
      shell.join(loop, next);
    }
    loop = next;
  }
  shell.fill(loop);
  const deck = [...base.end.slice(-seam + 1), ...base.end.slice(0, seam), ...face.slice().reverse()];
  return { deck, foot: base.start, mounting, white };
}

// The two bends run from the water pocket to a single 220 mm rough-in.
// Use sections normal to the centreline so the passage stays open on turns.
function trap(shell: Shell, start: number[], pocket: number, radius: number) {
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
    section(218 - 50 * Math.sin(t), pocket - 50 * (1 - Math.cos(t)), t, radius);
  }
  for (let i = 0; i <= 28; i++) {
    const t = (28 - i) * bend / 28;
    section(156 + 50 * Math.sin(t), outlet + 50 * (1 - Math.cos(t)), t, radius);
  }
  for (const [y, r] of [[85, radius], [42, 42], [14, 49], [3, 49], [0, 51], [0, 56]]) section(y, outlet, 0, r);
  return start;
}

function ceramic(a: Ware, profile: Profile, accent?: string) {
  const { rim, opening } = profile;
  const s = new Shell();
  const { deck, foot, mounting, white } = casting(s, profile, a.width / 2, a.height);
  const dream = profile === onePieceProfiles.dream;
  const selenza = profile === onePieceProfiles.selenza;
  // The washdown casting has a wider throat and trapway.
  const asco = profile === onePieceProfiles.asco;
  const spono = profile === onePieceProfiles.spono;
  const casio = profile === onePieceProfiles.casio;
  const selon = profile === onePieceProfiles.selon;
  const skoda = profile === onePieceProfiles.skoda;
  const arbo = profile === onePieceProfiles.arbo;
  const sonet = profile === onePieceProfiles.sonet;
  const niyon = profile === onePieceProfiles.niyon;
  const onix = profile === onePieceProfiles.onix;
  const arched = profile === onePieceProfiles.opal || profile === onePieceProfiles.opera;
  const washdown = arched || onix || asco || spono || casio || selon || skoda || arbo || niyon || sonet;
  const radius = washdown ? 38 : 32;
  const pocket = selenza ? 460 : 400;
  const rear = selenza ? 350 : 270;
  const simon = profile === onePieceProfiles.simon;
  const bowl = (y: number, inset: number) => {
    if (arched || onix) {
      const half = 130 - inset;
      const back = arched ? 290 : 268;
      return sampleBowl(outline(y, half, back + inset, back + opening - inset, half - 6, half - 5, 80 - inset / 2, 4), pocket);
    }
    if (niyon) {
      // A square nose with small corner radii and a much rounder back.
      return sampleBowl(outline(y, 130 - inset, 307 + inset, 637 - inset, 17, 17, 63 - inset / 2, 1), pocket);
    }
    if (sonet) {
      const half = 130 - inset;
      return sampleBowl(outline(y, half, 265 + inset, 575 - inset, half - 5, half - 8, 58 - inset / 2, 4), pocket);
    }
    if (arbo) {
      const half = 137.5 - inset;
      return sampleBowl(outline(y, half, 297 + inset, 637 - inset, half - 6, half - 5, 65 - inset / 2, 4), pocket);
    }
    if (skoda) {
      return sampleBowl(outline(y, 132.5 - inset, 266 + inset, 606 - inset, 60 - inset / 2, 48 - inset / 2, 77 - inset, 9), pocket);
    }
    if (selon) {
      return sampleBowl(outline(y, 125 - inset, 296 + inset, 626 - inset, 56 - inset / 2, 47 - inset / 2, 82 - inset, 9), pocket);
    }
    if (casio) {
      return sampleBowl(outline(y, 130 - inset, 255 + inset, 605 - inset, 68 - inset / 2, 50 - inset / 2, 44 - inset / 2, 12), pocket);
    }
    if (spono) {
      return sampleBowl(outline(y, 132.5 - inset, 272 + inset, 612 - inset, 66 - inset / 2, 48 - inset / 2, 44 - inset / 2, 12), pocket);
    }
    if (asco) {
      return sampleBowl(outline(y, 125 - inset, 280 + inset, 620 - inset, 60 - inset / 2, 51 - inset / 2, 110 - inset, 12), pocket);
    }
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
  const steep = dream || simon || casio || selon || arbo || niyon || sonet;
  // Skoda has a short vertical lip, a recessed wash channel and a
  // broad shelf running down to the pocket in the factory top view.
  const basin = arched || onix ? [
    bowl(348, 6), bowl(321, 23), bowl(304, 48), throat(286, 66, 87),
  ] : skoda ? [
    bowl(366, 3), bowl(359, 4), bowl(356, 8), bowl(352, 0), bowl(343, -2),
    bowl(318, 8), bowl(303, 21), bowl(295, 42), throat(288, 61, 78),
  ] : [
    bowl(357, steep ? 13 : 4), bowl(333, steep ? 34 : 18), bowl(310, steep ? 58 : 42),
    throat(289, 67, 93),
  ];
  const inner = sweep(s, [
    bowl(rim, -6), bowl(rim, -2), bowl(rim - 1, 0), bowl(rim - 4, 0), bowl(rim - 15, 0),
    ...basin, throat(272, 48, 65), throat(249, washdown ? 41 : 37, 48),
    throat(231, radius, radius), throat(218, radius, radius),
  ], ([, y]) => 0.045 + 0.955 * Math.min(1, (y - 218) / 165));
  const holes = [inner.start];
  if (arched || onix || spono || casio || selon || skoda || arbo || niyon || sonet) {
    // Mounting sockets in the bare ceramic deck.
    for (const x of fixings) {
      const socket = (drop: number, r: number) => circle(x, rim - drop, axle + seatOffset(profile), r, r, 48);
      const bore = sweep(s, [socket(0, 9), socket(0, 8), socket(1, 7), socket(16, 7), socket(17, 6)],
        ([, y]) => Math.max(0.04, 1 - (rim - y) / 6));
      s.fill(bore.end);
      holes.push(bore.start);
    }
  }
  s.fill(deck, holes);
  s.fill(foot, [trap(s, inner.end, pocket, radius), ...mounting], false);
  const split = s.indices.length;
  if (white.length) s.indices.push(...white);
  const body = s.geometry();
  if (white.length) {
    body.addGroup(0, split, 0);
    body.addGroup(split, white.length, 1);
  }
  const bands = white.length && accent ? a.glaze("Accent_Line", accent) : undefined;
  a.part("Ceramic_Body", body, a.china, a.root, bands).setExtras({ rim_mm: rim, outlet_mm: outlet, opening_mm: [arbo ? 275 : spono || skoda ? 265 : dream || asco || selon ? 250 : 260, opening] });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(265, 44, 59), throat(266, 46, 62)]), water);
  return body;
}

// Wall-hung closets share the moving hardware at different setbacks.
export const wallHungSeats = {
  rossa: { rim: 360, nose: 520, lidRadius: 171, lidDepth: 169, bow: 5, lift: 37, axle: 100 },
  torento: { rim: 360, nose: 525, lidRadius: 65, lidDepth: 65, bow: 21, lift: 38, axle: 100 },
  afon: { rim: 300, nose: 520, lidRadius: 180, lidDepth: 182, bow: 5, lift: 26, axle: 80 },
  sendy: { rim: 360, nose: 520, lidRadius: 62, lidDepth: 62, bow: 12, lift: 39, axle: 85 },
};

export function writeWallHungSeat(a: Ware, slug: keyof typeof wallHungSeats) {
  const profile = wallHungSeats[slug];
  seat(a, profile, profile.axle - axle);
}

function seat(a: Ware, profile: Pick<Profile, "rim" | "nose" | "lidRadius" | "lidDepth" | "bow" | "lift">, offset: number, seatColour = "#f7f7f6") {
  const { rim, lidRadius, lidDepth, bow, lift } = profile;
  const nose = profile.nose - offset;
  // Mount the entire mechanism relative to the 400 mm reference deck.
  // The arched hood sweeps forward beside the seat. Raise the hinge into
  // the upturned end of the lid so it clears the hood throughout the arc.
  const arched = profile === onePieceProfiles.opal || profile === onePieceProfiles.opera;
  const rise = arched ? 18 : 0;
  const pivotHeight = 419 + rise;
  const assembly = a.group("Seat_Assembly", 0, rim - 400, offset);
  const pivot = a.group("Lid_Pivot", 0, pivotHeight, axle, assembly);
  const plastic = a.glaze("Seat_Colour", seatColour, 0.28);
  if (profile === onePieceProfiles.onix || profile === onePieceProfiles.opera) plastic.setBaseColorFactor(a.china.getBaseColorFactor());
  const rubber = a.glaze("Seat_Pads", "#aaa9a6", 0.6);
  const s = new Shell();
  // Subdivide the straight sides and rear land before bending the seat.
  // Otherwise a long triangle cuts diagonally through the raised cover.
  function sides(row: Ring) {
    const segment = (i: number) => Array.from({ length: 24 }, (_, j) => blend([row[i]], [row[i + 1]], (j + 1) / 25)[0]);
    return [...row.slice(0, corner + 1), ...segment(corner), ...row.slice(corner + 1, -corner), ...segment(row.length - 1 - corner), ...row.slice(-corner)];
  }
  const half = a.width / 2 - 2;
  const dream = profile === onePieceProfiles.dream;
  const edge = (y: number, i: number) => sides(outline(y, half - 2 - i, 255 + i, nose - 4 - i, lidRadius - 2 - i, lidDepth - 2 - i, 14 - i, bow - 1));
  const hole = (y: number, i: number) => {
    if (arched) return sides(outline(y, 122 - i, 303 + i, 586 - i, 116 - i, 117 - i, 69, 4));
    if (profile === onePieceProfiles.onix) return sides(outline(y, 122 - i, 303 + i, 618 - i, 116 - i, 117 - i, 69, 4));
    if (profile === wallHungSeats.sendy) return sides(outline(y, 116 - i, 318 + i, 622 - i, 37, 37, 55, 7));
    if (profile === wallHungSeats.afon) return sides(outline(y, 118 - i, 313 + i, 625 - i, 112 - i, 125 - i, 88, 5));
    if (profile === wallHungSeats.torento) return sides(outline(y, 115 - i, 308 + i, 603 - i, 35, 33, 53, 9));
    if (profile === wallHungSeats.rossa) return sides(outline(y, 130 - i, 296 + i, 610 - i, 124 - i, 120 - i, 94, 5));
    if (profile === onePieceProfiles.sonet) return sides(outline(y, 122 - i, 301 + i, 587 - i, 116 - i, 111 - i, 52, 4));
    if (profile === onePieceProfiles.niyon) return sides(outline(y, 122 - i, 320 + i, 625 - i, 22, 22, 57, 1));
    if (profile === onePieceProfiles.arbo) return sides(outline(y, 129 - i, 339 + i, 653 - i, 120 - i, 118 - i, 56, 4));
    if (profile === onePieceProfiles.skoda) return sides(outline(y, 124 - i, 309 + i, 614 - i, 57, 45, 68, 8));
    if (profile === onePieceProfiles.selon) return sides(outline(y, 117 - i, 307 + i, 610 - i, 55, 46, 72, 9));
    if (profile === onePieceProfiles.casio) return sides(outline(y, 122 - i, 292 + i, 603 - i, 64, 48, 40, 10));
    if (profile === onePieceProfiles.spono) return sides(outline(y, 124 - i, 314 + i, 624 - i, 60, 45, 42, 10));
    if (profile === onePieceProfiles.asco) return sides(outline(y, 117 - i, 302 + i, 606 - i, 56, 49, 96, 10));
    if (profile === onePieceProfiles.simon) return sides(outline(y, 122 - i, 302 + i, 606 - i, 111 - i, 115 - i, 35, 5));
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
    const bend = Math.max(0, (313 - pos.getZ(i)) / 69) ** 2;
    if (arched) pos.setX(i, pos.getX(i) * (1 - 0.073 * bend));
    // The colour collection has a softer rolled edge above the hinge.
    const riseAtBack = arched ? lift * bend * (1.4 - 0.4 * bend) : lift * bend;
    pos.setY(i, pos.getY(i) + 420 + riseAtBack);
  }
  lid.computeVertexNormals();
  a.part("Lid", lid.translate(0, -pivotHeight, -axle), plastic, pivot);
  a.part("Hinge_Barrel", new CylinderGeometry(9, 9, profile === wallHungSeats.afon ? 353 : 324, 48).rotateZ(Math.PI / 2), plastic, pivot);
  for (const x of fixings) {
    a.part("Seat_Post", disk(11, 8 + rise, x, 404 + rise / 2, axle), a.chrome, assembly);
    // The rotating barrel clears the inside of the fixed sleeves. Each
    // sleeve connects to the back of the stationary seat and its mounting post.
    const bearing = sleeve([[9.4, -10], [11.5, -10], [12, -9], [12, 9], [11.5, 10], [9.4, 10]]);
    a.part("Hinge_Bearing", bearing.rotateZ(Math.PI / 2).translate(x, pivotHeight, axle), plastic, assembly);
    a.part("Seat_Link", roundRect(19, 252, 267, 415, arched ? 17 : 8, 0.24).translate(x, 0, 0), plastic, assembly);
    if (arched || profile === onePieceProfiles.onix || profile === wallHungSeats.torento || profile === wallHungSeats.afon || profile === wallHungSeats.sendy) {
      // The seat rises over the ends of the barrel.
      const cover = (y: number, back: number, front: number, half = 4) =>
        wallOutline(half, axle + back, axle + front, y, 2, 2, 2);
      const end = solid(arched ? [
        cover(405, 6, 48, 3), cover(406, 0, 51), cover(411, -10, 46), cover(424, -13, 26),
        cover(437, -13, 11), cover(446, -9, 6), cover(449, -4, 2, 3),
      ] : [
        cover(405, 6, 48, 3), cover(406, 0, 51), cover(411, -10, 46),
        cover(419, -13, 29), cover(428, -12, 16), cover(434, -8, 8), cover(435, -4, 3, 3),
      ]);
      a.part("Hinge_Cover", end.translate(Math.sign(x) * (profile === wallHungSeats.afon ? 181 : 166.5), 0, 0), plastic, assembly);
    }
    const arm = (y: number, back: number, front: number) => outline(y, 11, back, front, 2, 1.5, 1.5, 0);
    const reach = arched ? 18 : profile === wallHungSeats.afon ? 21 : 28;
    const strap = solid([arm(1, -5, 5), arm(4, -6, 8), arm(reach - 5, 1, 11), arm(reach - 1, 5, 11), arm(reach, 6, 10)]);
    a.part("Lid_Strap", strap.translate(Math.sign(x) * 143, 0, 0), plastic, pivot);
    for (const z of [350, 544]) a.part("Seat_Buffer", disk(8, 4, Math.sign(x) * 152, 402, z), rubber, assembly);
  }
  a.animate(pivot, 98);
}

export async function writeOnePiece(file: string, a: Ware, slug: keyof typeof onePieceProfiles, accent?: string) {
  const profile = onePieceProfiles[slug];
  const { tankDepth } = profile;
  const body = ceramic(a, profile, accent);
  if (slug !== "metro" && slug !== "simon") {
    // Inbuilt jet below the rear lip of the bowl.
    const rear = { opera: 290, opal: 290, onix: 268, sonet: 272, niyon: 314, arbo: 302, skoda: 268, selon: 301, casio: 261, spono: 272, asco: 280, dream: 282, kolar: 270, selenza: 350 }[slug];
    const jetHeight = slug === "opal" || slug === "opera" ? 359 : slug === "onix" ? 354 : 368;
    const nozzle = sleeve([[3, 0], [8, 0], [8, 6], [7, 8], [3, 8]]);
    a.part("Jet_Nozzle", nozzle.rotateX(Math.PI / 2).translate(0, jetHeight, rear), a.chrome);
    a.part("Jet_Recess", disk(3, 1, 0, 0, 0).rotateX(Math.PI / 2).translate(0, jetHeight, rear + 4), a.dark);
  }
  if (slug === "opera") {
    opalCap(a);
  } else if (slug === "opal") {
    if (!accent) throw new Error("Opal requires a contrasting glaze");
    opalCap(a);
    a.part("Side_Inlay", opalInlay(body), a.glaze("Accent_Line", accent, 0.2));
  } else if (slug === "onix") {
    const cap = (drop: number, i: number) => wallOutline(182 - i, i, 134 - i, a.height - drop, 19 - i, 19 - i, 14 - i);
    a.part("Cistern_Lid", solid([cap(18, 6), cap(18, 1), cap(16, 0), cap(6, 0), cap(0, 4), cap(0, 10)]));
  } else if (slug === "niyon") {
    const cap = (drop: number, i: number) => {
      const taper = 2 * (1 - drop / 43);
      return wallOutline(175 - i - taper, i, 159 - i - taper, a.height - drop, 14 - i, 14 - i, 11 - i);
    };
    a.part("Cistern_Lid", solid([cap(43, 6), cap(43, 2), cap(41, 0), cap(5, 0), cap(0, 3), cap(0, 8)]));
  } else if (slug === "skoda" || slug === "arbo") {
    const s = new Shell();
    const cap = (drop: number, i: number) => slug === "arbo"
      ? arboTankCurve(wallOutline(178 - i, 13 + i, tankDepth - 17 - i, a.height - drop, 9 - i, 9 - i, 11 - i))
      : wallOutline(173 - i, 1 + i, tankDepth - 17 - i, a.height - drop, 8 - i, 8 - i, 10 - i);
    const outer = sweep(s, [cap(19, 5), cap(19, 1), cap(17, 0), cap(4, 0), cap(0, 3), cap(0, 6)]);
    const hole = (drop: number, r: number) => circle(0, a.height - drop, tankDepth / 2, r, r, 64);
    const socket = sweep(s, [hole(0, 32), hole(0, 31), hole(2, 30), hole(17, 30), hole(19, 32)],
      ([, y]) => Math.max(0.05, 1 - (a.height - y) / 13));
    s.fill(outer.end, [socket.start]);
    s.fill(outer.start, [socket.end], false);
    a.part("Cistern_Lid", s.geometry());
  } else if (slug === "casio" || slug === "sonet") {
    const lid = (drop: number, i: number) => wallOutline(a.width / 2 - 4 - i, i, tankDepth - i, a.height - drop, 14 - i, 15 - i, 11 - i);
    a.part("Cistern_Lid", solid([lid(18, 5), lid(18, 1), lid(16, 0), lid(4, 0), lid(0, 3), lid(0, 8)]));
  } else if (slug === "spono") {
    const cap = (drop: number, i: number) => wallOutline(175 - i, 1 + i, tankDepth - 17 - i, a.height - drop, 8 - i, 8 - i, 10 - i);
    a.part("Cistern_Lid", solid([cap(19, 5), cap(19, 1), cap(17, 0), cap(4, 0), cap(0, 3), cap(0, 6)]));
  } else if (slug === "simon") {
    const lid = (drop: number, i: number) => wallOutline(170 - i, i, tankDepth - i, a.height - drop, 19 - i, 23 - i, 12 - i);
    a.part("Cistern_Lid", solid([lid(18, 5), lid(18, 1), lid(16, 0), lid(4, 0), lid(0, 3), lid(0, 8)]));
  } else if (slug === "selenza" || slug === "selon") {
    const lid = (drop: number, i: number) => slug === "selon"
      ? wallOutline(180 - i, i, tankDepth - i, a.height - drop, 18 - i, 19 - i, 12 - i)
      : wallOutline(175 - i, i, tankDepth - i, a.height - drop, 14 - i, 16 - i, 10 - i);
    a.part("Cistern_Lid", solid([lid(40, 6), lid(40, 2), lid(38, 0), lid(4, 0), lid(0, 3), lid(0, 8)]));
  } else {
    const cap = (drop: number, i: number) => slug === "dream"
      ? wallOutline(173 - i, 2 + i, tankDepth - 2 - i, a.height - drop, 13 - i, 14 - i, 10 - i)
      : wallOutline(180 - i, i, tankDepth - i, a.height - drop, 34 - i, 40 - i, 21 - i);
    a.part("Cistern_Lid", solid([cap(18, 5), cap(18, 1), cap(16, 0), cap(4, 0), cap(0, 3), cap(0, 8)]));
  }
  seat(a, profile, seatOffset(profile), slug === "opal" ? accent : undefined);
  const stampDrop = slug === "opal" || slug === "opera" ? 35 : slug === "niyon" ? 71 : slug === "selenza" || slug === "selon" ? 64 : slug === "asco" ? 41 : 46;
  const ink = await stamp(a.doc, a.root, body, [0, a.height - stampDrop, tankDepth], "front", slug === "opal" ? 56 : 75, slug === "onix" || slug === "opal" || slug === "opera");
  if (slug === "opal") ink.setBaseColorFactor([0.018, 0.018, 0.018, 1]);
  else if (slug !== "onix" && slug !== "opera") ink.setBaseColorFactor([0, 0, 0, 1]);
  return a.save(file);
}
