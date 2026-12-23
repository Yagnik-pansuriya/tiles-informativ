import { writeCloset } from "./ewc.mjs";
// Perryware EWC-S and EWC-P, brochure p. 18. Measurements in mm, +Z toward the front.
// Each pair describes the right half of a horizontal section from the nose
// to the back. The lower rings form the sloping face for the fixing holes.
import { Vector3 } from "three";
import { circle, mirror, section, Shell, type Ring } from "./profile.mjs";
import { Cage } from "./subdivision.mjs";

const dimensions = { depth: 555, width: 375, height: 410, hingeHoles: 160, floorOutlet: 100, bowlOpening: "300 x 340", flushInlet: 55 };
// prettier-ignore
const sole = [0,465, 38,465, 80,449, 110,414, 117,384, 117,359, 117,321, 117,298, 115,273, 114,248, 111,208, 100,176, 77,155, 41,150, 0,149];
// prettier-ignore
const rim=[0,555, 64,555, 123,525, 167,475, 187,410, 189,345, 187,283, 177,219, 159,159, 142,107, 128,63, 119,56, 88,56, 43,56, 0,56];

function bodyRows() {
  // prettier-ignore
  return [
    section(0,sole,5),section(0,sole),section(4,sole),section(30,sole,2.5),
    section(56,[0,456, 36,456, 76,442, 105,415, 112,383, 105,357, 104,321, 104,298, 104,273, 104,248, 101,211, 95,182, 79,165, 38,155, 0,153]),
    section(73,[0,454, 37,454, 77,442, 104,417, 113,381, 90,361, 88,321, 88,298, 88,273, 88,248, 86,211, 84,183, 80,172, 42,159, 0,155]),
    section(95,[0,451, 39,451, 76,441, 103,415, 110,381, 93,359, 90,331, 90,305, 88,279, 86,258, 84,244, 83,229, 82,213, 42,165, 0,165]),
    section(118,[0,447, 39,447, 75,439, 100,412, 106,380, 90,357, 86,332, 88,315, 88,293, 86,275, 83,255, 80,245, 73,230, 42,186, 0,186]),
    section(139,[0,441, 40,441, 75,436, 98,413, 104,383, 98,360, 91,340, 88,316, 85,294, 78,279, 72,266, 65,259, 55,254, 32,252, 0,252]),
    section(163,[0,436, 40,436, 76,437, 97,415, 103,385, 103,360, 101,334, 96,309, 90,287, 80,270, 67,258, 52,251, 34,251, 17,248, 0,248]),
    section(185,[0,441, 41,441, 78,438, 100,414, 106,386, 106,356, 104,326, 99,302, 91,281, 80,261, 63,245, 48,237, 32,237, 15,234, 0,234]),
    section(235,[0,493, 51,493, 96,469, 123,435, 136,393, 136,353, 131,317, 120,283, 103,251, 82,225, 60,209, 42,197, 28,193, 13,186, 0,185]),
    section(295,[0,527, 60,527, 112,496, 148,453, 161,396, 162,343, 156,293, 141,251, 120,215, 93,182, 62,158, 40,147, 24,134, 14,102, 0,99]),
    section(319,[0,536, 62,536, 114,505, 152,459, 167,402, 169,342, 162,284, 145,236, 124,194, 103,157, 79,130, 58,114, 42,103, 20,99, 0,99]),
    section(327,[0,539, 63,539, 117,508, 153,463, 170,403, 172,343, 165,282, 148,231, 132,184, 118,143, 102,112, 86,95, 67,84, 42,77, 0,77]),
    section(333,[0,547, 63,547, 120,517, 161,467, 179,405, 181,344, 177,281, 163,229, 144,175, 127,133, 113,102, 99,84, 77,79, 44,76, 0,76]),
    section(348,[0,550, 64,550, 121,520, 164,470, 183,408, 186,345, 183,282, 170,224, 152,167, 136,121, 119,92, 107,78, 80,75, 41,75, 0,75]),
    section(382,[0,554, 64,554, 123,524, 166,474, 186,410, 189,345, 186,283, 176,220, 157,160, 140,111, 124,81, 112,75, 83,75, 43,75, 0,75]),
    section(390,[0,554.6, 64,554.6, 123,524.7, 166.5,474, 186.5,410, 189,345, 186.5,283, 176.5,219, 158,159, 141,108, 125,77, 115,74, 86,74, 42,74, 0,74]),
    section(394,rim,0.2),section(400,rim),section(410,rim),section(410,rim,9)
  ];
}

// The Perryware castings share the rolled apron and the seat deck. The
// wall outlet has a shorter pedestal and a taller return above its elbow.
function castingRows(horizontal: boolean) {
  const rows = bodyRows();
  // The foot narrows toward the bowl before it flares into the apron.
  for (let i = 5; i <= 10; i++) {
    const taper = [1, 4, 7, 8, 7, 4][i - 5];
    for (const q of rows[i]) q[2] -= Math.max(0, (q[2] - 370) / 80) * taper;
  }
  // A flat recessed panel and the upright return beside the paired holes.
  for (let i = 6; i <= 8; i++) {
    for (const side of [1, -1]) {
      const index = (k: number) => (side === 1 ? k : rows[i].length - k);
      rows[i][index(4)][0] = 110 * side;
      rows[i][index(5)][0] = (i === 8 ? 91 : 87) * side;
      for (let k = 6; k <= 9; k++) rows[i][index(k)][0] = (i === 8 ? 86 : 83) * side;
    }
  }
  for (const i of [12, 13]) {
    rows[i][14][2] = 82;
    for (const k of [13, 15]) rows[i][k][2] = 90;
  }
  // The rear shelf overhangs a narrower inlet housing. Two close
  // contours give the apron a distinct return on each side of the inlet.
  for (let i = 14; i <= 18; i++) {
    const offset = [12, 10, 3, 0, 0][i - 14];
    const shoulder = [
      [153, 173], [142, 149], [104, 149], [99, 140], [99, 78], [43, 78], [0, 78],
    ];
    for (const [k, [x, z]] of shoulder.entries()) {
      for (const side of [1, -1]) {
        const q = rows[i][side === 1 ? 8 + k : 20 - k];
        q[0] = side * (x - (k < 5 ? offset : 0));
        q[2] = z + (k < 4 ? offset * 0.66 : 0);
      }
    }
  }
  // One continuous rolled apron. Keep the top face level for the seat,
  // and lift the lower edge slightly as it runs toward the nose.
  for (let i = 12; i <= 18; i++) {
    for (const q of rows[i]) {
      const t = Math.max(0, Math.min(1, (q[2] - 160) / 380));
      q[1] += (i === 12 ? 0.6 : i === 17 ? 0.22 : i === 18 ? 0.08 : 1) * (13 * t - 5);
    }
  }
  if (horizontal) shapeWallOutlet(rows);
  return rows;
}

function shapeWallOutlet(rows: Ring[]) {
  // The factory view (image 30) shows a tapered foot, a shallow pad
  // around the fixing holes and an upright web under the flush shelf.
  for (let i = 0; i <= 10; i++) {
    for (const q of rows[i]) {
      const rear = Math.max(0, Math.min(1, (240 - q[2]) / 75));
      const nose = Math.max(0, Math.min(1, (q[2] - 340) / 98));
      q[2] += rear * (i < 5 ? 1 : 0) - nose * 13;
      if (i >= 8) q[2] -= 10 * Math.max(0, Math.min(1, (275 - q[2]) / 28));
      if (i < 9) {
        const fade = Math.max(0, Math.min(1, (q[2] - 350) / 70));
        q[2] += (i < 4 ? 1 : i < 7 ? 2 : 3) * fade;
      }
    }
  }
  for (const i of [12, 13]) rows[i][14][2] = 72;
  // A straighter taper than the floor-outlet bowl.
  for (const [i, dz] of [[9, 1], [10, 1], [11, -16], [12, -15]]) {
    for (const q of rows[i]) q[2] += dz * Math.max(0, Math.min(1, (q[2] - 340) / 80));
  }
  const span = [310, 292, 275, 257];
  for (let i = 0; i <= 6; i++) {
    for (const [j, z] of span.entries()) {
      for (const k of [6 + j, 22 - j]) rows[i][k][2] = z;
    }
  }
  for (const side of [1, -1]) {
    for (let i = 5; i <= 10; i++) {
      const k = side === 1 ? i : 28 - i;
      rows[3][k][1] = 42;
      rows[3][k][0] = side * 115.5;
      rows[4][k][0] = side * 104;
      rows[5][k][0] = side * 90;
    }
    rows[11][side === 1 ? 13 : 15][2] = 192;
    rows[12][side === 1 ? 12 : 16] = [33 * side, 295, 150];
    rows[12][side === 1 ? 13 : 15] = [20 * side, 302, 84];
    rows[13][side === 1 ? 13 : 15] = [24 * side, 313, 79];
    rows[13][side === 1 ? 11 : 17][2] = 130;
  }
  // A short overhang sits above the straight rear rib.
  for (let i = 14; i <= 18; i++) {
    for (let k = 12; k <= 16; k++) rows[i][k][2] -= 10;
  }
  // Round the shoulder where the straight deck meets the side of the rim.
  for (let i = 19; i < rows.length; i++) {
    for (const k of [10, 18]) rows[i][k][2] += 17;
  }
}

// Both recesses on a given side have the same centre height and depth. The
// chamfer follows the pedestal slope so the whole dark bore stays visible.
function fixing(cage: Cage, edge: number[], side: number, z: number) {
  let last = edge;
  for (const [r, x, shade] of [
    [15, 109, 1],
    [9, 109, 1],
    [6.8, 108, 0.84],
    [6.2, 107, 0.14],
    [6, 104, 0.01],
    [6, 85, 0],
    [6, 84, 0],
  ]) {
    const ring: Ring = edge.map((_, i) => {
      const a = ((i + 0.5) * Math.PI) / 4;
      const radius = r * 0.66;
      const dy = -radius * Math.sin(a);
      return [side * (104 + (x - 109) * 0.8 - dy * 0.82), 56 + dy, z + side * radius * Math.cos(a)];
    });
    last = cage.join(last, cage.ring(ring, shade));
  }
  cage.faces.push(last);
}

// The arch is swept around its bend using inside and outside tangent points
// in the side elevation. +X and -X share the same cross-section.
function bend(innerY: number, innerZ: number, outerY: number, outerZ: number, width: number): Ring {
  return mirror(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      const t = (1 - Math.cos(a)) / 2;
      return [-width * Math.sin(a), innerY + (outerY - innerY) * t, innerZ + (outerZ - innerZ) * t];
    }),
  );
}

function trapway(cage: Cage, start: number[], neck: number[], horizontal: boolean) {
  const arch = [
    start.slice(2).concat(start.slice(0, 2)),
    ...[
      horizontal ? bend(77, 151, 117, 229, 66) : bend(85, 163, 124, 237, 70),
      ...(horizontal
        ? [
            bend(102, 144, 160, 200, 57),
            bend(125, 135, 214, 163, 55),
            bend(130, 110, 233, 126, 52),
            bend(130, 87, 231, 74, 52),
            bend(130, 74, 231, 69, 51),
            bend(130, 66, 230, 66, 51),
            bend(130, 58, 230, 58, 51),
            bend(130, 55, 230, 55, 51),
            bend(142, 55, 218, 55, 39),
            bend(143, 57, 217, 57, 38),
            bend(143, 77, 217, 77, 38),
            bend(143, 90, 217, 90, 38),
          ]
        : [
            bend(116, 148, 162, 201, 64),
            bend(149, 132, 212, 149, 60),
            bend(168, 119, 245, 113, 58),
            bend(167, 102, 249, 79, 55),
            bend(147, 99, 241, 39, 53),
            bend(114, 99, 205, 3, 52),
            bend(78, 100, 102, 0, 51),
            bend(59, 100, 59, 0, 51),
            bend(52, 102, 52, -1.5, 52),
            bend(45, 102, 45, -1.5, 52),
            bend(41, 100, 41, 0, 51),
            bend(40, 88, 40, 12, 39),
            bend(42, 87, 42, 13, 38),
            bend(61, 87, 61, 13, 38),
            bend(85, 87, 85, 13, 38),
          ]),
    ].map((r, i, rings) => cage.ring(r, i === rings.length - 1 ? 0.015 : i === rings.length - 2 ? 0.16 : 1)),
  ];
  const [top] = cage.grid(arch, [{ i: 7, j: 2, width: 2, height: 3 }]);
  cage.faces.push(arch.at(-1)!);
  // The moulded web spans between the arch and the flush shelf. Leave a
  // small opening at its lower end, as seen in the factory side view.
  const lower = top.map((_, i) => top[(2 - i + top.length) % top.length]);
  // Separate contours control the relief opening and the vertical web.
  const rib = (x: number, y: number, z: number, y1: number, z1: number, y2: number, z2: number, y3: number, z3: number, rear = x) =>
    cage.ring(
      [
        [x, y, z],
        [0, y, z],
        [-x, y, z],
        [-x, y1, z1],
        [-x, y2, z2],
        [-rear, y3, z3],
        [0, y3, z3 - 2],
        [rear, y3, z3],
        [x, y2, z2],
        [x, y1, z1],
      ],
      horizontal ? 0.98 : 0.83,
    );
  if (!horizontal) {
    const upper = rib(14, 148, 244, 216, 188, 273, 148, 289, 83);
    const waist = rib(10, 163, 224, 209, 176, 256, 132, 269, 83);
    const lowerRib = rib(12, 173, 199, 205, 167, 248, 117, 251, 82);
    cage.join(neck, upper);
    cage.join(upper, waist);
    cage.join(waist, lowerRib);
    cage.join(lowerRib, lower);
    return;
  }
  // On the P casting the opening rises steeply toward the straight
  // horizontal pipe. A flat triangular web ends in a rounded rear rib.
  const upper = rib(12, 157, 237, 216, 196, 251, 141, 290, 74, 17);
  const waist = rib(10, 177, 220, 206, 180, 244, 127, 265, 74, 17);
  const lowerRib = rib(12, 180, 207, 208, 167, 237, 119, 241, 74, 18);
  cage.join(neck, upper);
  cage.join(upper, waist);
  cage.join(waist, lowerRib);
  cage.join(lowerRib, lower);
}

// Exposed, unglazed double-bead outlet collar, concentric with the trap.
function collar() {
  const shell = new Shell();
  const rings = [
    [38, 1],
    [38, 0],
    [48, 0],
    [50, 2],
    [50, 15],
    [49, 18],
    [48.5, 20],
    [49, 22],
    [50, 24],
    [50, 40],
    [49, 42],
    [38, 42],
  ].map(([r, y]) => shell.ring(circle(0, y, 50, r)));
  rings.forEach((r, i) => shell.join(r, rings[(i + 1) % rings.length]));
  return shell.geometry();
}

// Two recessed sockets at the 160 mm hinge centres specified in the plan.
// Use the existing deck boundary so the openings remain part of the casting.
function sockets(cage: Cage, deck: number[], bowl: number[]) {
  const cuts = [10, 15].map((i) => ({ i, j: 0, width: 3, height: 1 }));
  const loops = cage.grid([deck, bowl], cuts);
  for (const [i, edge] of loops.entries()) {
    // Leave allowance for the lateral shrinkage during subdivision.
    const x = (i === 0 ? 1 : -1) * (dimensions.hingeHoles / 2 + 0.4);
    const z = 107.4;
    const phase = (Math.PI * 5) / 8;
    let last = edge;
    for (const [r, y, shade] of [
      [17, 410, 1],
      [10, 410, 1],
      [8.8, 409, 0.77],
      [8.6, 398, 0.04],
      [8.4, 388, 0],
    ]) {
      const row: Ring = edge.map((_, j) => {
        const theta = phase + (j * Math.PI) / 4;
        return [x + r * Math.sin(theta), y, z + r * Math.cos(theta)];
      });
      last = cage.join(last, cage.ring(row, shade));
    }
    cage.faces.push(last);
  }
}

function bowl(cage: Cage, outer: number[]) {
  // Corresponding angles keep the lip tangent around the D-shaped rear.
  const angles = outer.map((id) => Math.atan2(cage.points[id].x, cage.points[id].z - 340));
  let last = outer;
  for (const [w, d, y, z, light] of [
    [162, 182, 410, 340, 1],
    [152, 172, 410, 340, 1],
    [151, 171, 405, 340, 1],
    [151, 171, 392, 340, 0.98],
    [153, 173, 387, 340, 0.97],
    [162, 181, 384, 340, 0.95],
    [162, 181, 374, 340, 0.88],
    [148, 166, 339, 337, 0.87],
    [120, 135, 302, 325, 0.85],
    [84, 98, 282, 294, 0.72],
    [61, 72, 274, 265, 0.6],
    [55, 63, 255, 265, 0.5],
    [49, 54, 220, 265, 0.24],
    [40, 45, 198, 265, 0.025],
  ]) {
    // Compensate for subdivision at the 300 × 340 mm throat. Both
    // catalogue plans show a rounded rectangular sump.
    const rx = y >= 387 ? w + 2.3 : w;
    const rz = y >= 387 ? d + 0.5 : d;
    const row: Ring = angles.map((t) => {
      const dx = Math.sin(t),
        dz = Math.cos(t);
      const k = y <= 274 ? 1 / Math.pow(dx ** 4 + dz ** 4, 0.25) : 1;
      return [rx * dx * k, y, z + rz * dz * k];
    });
    const next = cage.ring(row, light);
    if (last === outer) sockets(cage, last, next);
    else cage.join(last, next);
    last = next;
  }
  cage.faces.push(last);
}

function inlet(cage: Cage, edge: number[], horizontal: boolean) {
  let last = edge;
  for (const [r, z, light] of [
    [31, 76, 1],
    [28.5, 76, 0.85],
    [28.5, 81, 0.7],
    [28.5, 91, 0.38],
    [28.5, 126, 0.02],
    [25, 136, 0],
  ]) {
    last = cage.join(
      last,
      cage.ring(
        edge.map((_, i) => {
          const a = ((1 - i) * Math.PI) / 6;
          return [(r + 0.33) * Math.sin(a), 359 - (r + 0.2) * Math.cos(a), horizontal ? z - 10 : z];
        }),
        light,
      ),
    );
  }
  cage.faces.push(last);
}

function body(horizontal = false) {
  const cage = new Cage();
  const rows = castingRows(horizontal).map((r, j) => cage.ring(r, j === 13 ? 0.91 : 1));
  const holes = [
    { i: 5, z: horizontal ? 310 : 321 },
    { i: 8, z: horizontal ? 257 : 248 },
  ].flatMap(({ i, z }) =>
    [1, -1].map((side) => ({
      i: side === 1 ? i : 28 - i - 2,
      j: 3,
      width: 2,
      height: 2,
      side,
      z,
    })),
  );
  const [start, neck, flush, ...fixings] = cage.grid(rows, [
    { i: 12, j: 4, width: 4, height: 4 },
    { i: 13, j: 9, width: 2, height: 3 },
    { i: 13, j: 14, width: 2, height: 4 },
    ...holes,
  ]);
  cage.faces.push([...rows[0]].reverse());
  holes.forEach(({ side, z }, i) => fixing(cage, fixings[i], side, z));
  inlet(cage, flush, horizontal);
  trapway(cage, start, neck, horizontal);
  bowl(cage, rows.at(-1)!);
  // Blend the elbow into the pedestal without rounding off the fixing
  // bores, the back of the socket or the edge of the relief.
  const g = cage.geometry(
    horizontal
      ? ({ x, y, z }) => {
          const d = ((Math.abs(x) - 59) / 49) ** 2 + ((y - 116) / 78) ** 2 + ((z - 210) / 77) ** 2;
          return 0.8 * Math.max(0, 1 - d) ** 2;
        }
      : undefined,
  );
  // Soft occlusion where the support joins the bowl and the foot.
  const points = g.getAttribute("position");
  const colors = g.getAttribute("color");
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const radius = Math.hypot(x, (z - 339) * 0.95);
    const webShadow = Math.exp(-((x / 56) ** 2 + ((y - 213) / 98) ** 2 + ((z - 202) / 109) ** 2));
    const underRim = Math.exp(-(((y - 323 - (z - 160) * 0.032) / 10) ** 2 + ((radius - 163) / 34) ** 2));
    const web = Math.exp(-((x / 54) ** 2 + ((y - 253) / 83) ** 2 + ((z - 142) / 124) ** 2));
    const shade = colors.getX(i) * (1 - 0.16 * underRim - (horizontal ? 0.15 : 0.38) * webShadow - (horizontal ? 0.04 : 0.4) * web);
    colors.setXYZ(i, shade, shade, shade);
  }
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new Vector3());
  if (horizontal) return g.translate(0, 0, -15).scale(dimensions.width / size.x, 1, 540 / g.boundingBox!.max.z);
  return g.translate(0, 0, -g.boundingBox!.min.z).scale(dimensions.width / size.x, 1, dimensions.depth / size.z);
}

export function writePerrywareS(file: string) {
  return writeCloset(file, {
    model: "Perryware EWC-S",
    dimensions,
    bodyName: "S_Trap_Body",
    body: body(),
    spigot: collar(),
    seatOffset: -35,
    wrapover: true,
  });
}

// The P outlet exits the wall at 180 mm. Its socket is the rearmost part.
export function writePerrywareP(file: string) {
  const { width, height, hingeHoles, bowlOpening, flushInlet } = dimensions;
  return writeCloset(file, {
    model: "Perryware EWC-P",
    dimensions: { width, height, hingeHoles, bowlOpening, flushInlet, depth: 540, wallOutlet: 100, outletHeight: 180 },
    bodyName: "P_Trap_Body",
    body: body(true),
    spigot: collar()
      .translate(0, 0, -50)
      .rotateX(Math.PI / 2)
      .translate(0, 180, 0),
    seatOffset: -50,
    wrapover: true,
  });
}
