import { writeCloset } from "./ewc.mjs";
// Perryware EWC-S, brochure p. 18. Measurements in mm, +Z toward the front.
// Each pair describes the right half of a horizontal section from the nose
// to the back. The lower rings form the sloping face for the fixing holes.
import { Vector3 } from "three";
import { circle, mirror, section, Shell, type Ring } from "./profile.mjs";
import { Cage } from "./subdivision.mjs";

const dimensions = { depth: 555, width: 375, height: 410, hingeHoles: 160, floorOutlet: 100, bowlOpening: "300 x 340", flushInlet: 55 };
// prettier-ignore
const foot=[0,462, 36,462, 74,447, 106,420, 117,386, 117,361, 117,331, 117,298, 117,259, 117,226, 116,193, 102,162, 72,145, 36,143, 0,143];
// prettier-ignore
const rim=[0,555, 64,555, 123,525, 167,475, 187,410, 189,345, 187,283, 177,219, 159,159, 142,107, 128,63, 119,56, 88,56, 43,56, 0,56];

function bodyRows() {
  // prettier-ignore
  return [
    section(0,foot,7),section(0,foot),section(5,foot),section(30,foot,1),
    section(51,[0,457, 36,457, 73,440, 102,414, 114,386, 109,361, 109,331, 109,298, 109,259, 109,226, 107,193, 97,173, 77,158, 38,154, 0,151]),
    section(72,[0,454, 37,454, 77,442, 104,417, 112,385, 99,361, 99,331, 99,298, 99,259, 99,226, 95,203, 89,191, 79,183, 42,163, 0,158]),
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
      const dy = -r * Math.sin(a);
      return [side * (x - 0.42 * dy), 51 + dy, z + side * r * Math.cos(a)];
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
      bend(82, 158, 129, 234, 78),
      ...(horizontal
        ? [
            bend(105, 154, 178, 193, 69),
            bend(126, 141, 213, 167, 58),
            bend(129, 125, 232, 139, 53),
            bend(130, 106, 231, 106, 51),
            bend(130, 79, 230, 79, 51),
            bend(130, 66, 230, 66, 51),
            bend(130, 58, 230, 58, 51),
            bend(130, 55, 230, 55, 51),
            bend(142, 55, 218, 55, 39),
            bend(143, 57, 217, 57, 38),
            bend(143, 77, 217, 77, 38),
            bend(143, 90, 217, 90, 38),
          ]
        : [
            bend(123, 146, 179, 196, 68),
            bend(154, 134, 223, 164, 57),
            bend(156, 118, 249, 126, 54),
            bend(151, 107, 245, 100, 53),
            bend(143, 101, 242, 48, 52),
            bend(112, 100, 200, 4, 51),
            bend(78, 100, 102, 0, 51),
            bend(57, 100, 57, 0, 51),
            bend(49, 102, 49, -2, 52),
            bend(43, 102, 43, -2, 52),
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
  const web = cage.ring(
    [
      [13, 174, 230],
      [0, 174, 230],
      [-13, 174, 230],
      [-11, 213, 188],
      [-11, 253, 152],
      [-15, 274, 100],
      [0, 274, 99],
      [15, 274, 100],
      [11, 253, 152],
      [11, 213, 188],
    ],
    0.62,
  );
  cage.join(neck, web);
  cage.join(web, lower);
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
    const row: Ring = angles.map((t) => [w * Math.sin(t), y, z + d * Math.cos(t)]);
    last = cage.join(last, cage.ring(row, light));
  }
  cage.faces.push(last);
}

function inlet(cage: Cage, edge: number[]) {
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
          return [r * Math.sin(a), 359 - r * Math.cos(a), z];
        }),
        light,
      ),
    );
  }
  cage.faces.push(last);
}

function body(horizontal = false) {
  const cage = new Cage();
  const rows = bodyRows().map((r, j) => cage.ring(r, j === 13 ? 0.91 : 1));
  const holes = [
    { i: 5, z: 331 },
    { i: 8, z: 226 },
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
  inlet(cage, flush);
  trapway(cage, start, neck, horizontal);
  bowl(cage, rows.at(-1)!);
  const g = cage.geometry();
  // Soft occlusion where the support joins the bowl and the foot.
  const points = g.getAttribute("position");
  const colors = g.getAttribute("color");
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i);
    const radius = Math.hypot(x, (z - 339) * 0.95);
    const rimShadow = Math.exp(-(((y - 319) / 19) ** 2 + ((radius - 170) / 35) ** 2));
    const webShadow = Math.exp(-((x / 56) ** 2 + ((y - 213) / 98) ** 2 + ((z - 202) / 109) ** 2));
    const shade = colors.getX(i) * (1 - 0.15 * rimShadow - 0.37 * webShadow);
    colors.setXYZ(i, shade, shade, shade);
  }
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new Vector3());
  if (horizontal) return g.translate(0, 0, -15).scale(dimensions.width / size.x, 1, 540 / g.boundingBox!.max.z);
  return g.translate(0, 0, -g.boundingBox!.min.z).scale(dimensions.width / size.x, 1, dimensions.depth / size.z);
}

export function writePerrywareS(file: string) {
  return writeCloset(file, { model: "Perryware EWC-S", dimensions, bodyName: "S_Trap_Body", body: body(), spigot: collar(), seatOffset: -35 });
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
  });
}
