import { writeCloset } from "./ewc.mjs";
// Selvo concealed S-trap. All control points are in mm from the floor and
// the back of the foot. +Z is forward. Only the export converts to metres.
import { Vector3 } from "three";
import { circle, perimeter, section, Shell, spline, STEPS, surface, type Ring } from "./profile.mjs";

const dimensions = { depth: 590, width: 370, height: 410, bowlOpening: "295 x 335", hingeHoles: 160, hingeBore: 18, floorOutlet: 100, flushInlet: 55 };

// Control pairs are (half-width, depth) from the front centre to the back.
// The mounting ledge joins the front pedestal to the domed trap cover.
// prettier-ignore
const foot = [0,443, 53,443, 108,418, 124,354, 123,305, 122,276, 121,269, 120,262, 119,231,
  119,191, 119,184, 119,177, 120,149, 114,79, 92,25, 50,0, 0,0];
// prettier-ignore
const waist = [0,440, 51,440, 106,416, 121,353, 121,305, 118,272, 60,267, 55,262, 57,233,
  70,214, 97,201, 116,187, 119,150, 114,80, 92,27, 50,3, 0,2];
// prettier-ignore
const rim = [0,590, 66,590, 129,552, 166,498, 184,435, 185,387, 185,347, 184,305,
  182,259, 177,207, 171,155, 165,113, 160,93, 151,82, 119,82, 62,82, 0,82];

// Slope the ledge outwards. Carry the same slope across the bore chamfers.
const slope = (x: number) => 0.33 * (96 - Math.abs(x));
function ledge(y: number, t: number): Ring {
  const row = section(
    y,
    foot.map((v, i) => v + (waist[i] - v) * t),
  );
  for (const [i, p] of row.entries()) {
    const k = Math.min(i, row.length - i);
    if (k >= 6 && k <= 10) p[1] = 30 + slope(p[0]);
  }
  return row;
}

// The front step needs several close sections while the trap cover sweeps
// upwards in a broad arc. Blend their heights over three control spans so
// the same continuous shell can describe both, including under the deck.
function shoulder(front: number, back: number, plan: number[], start = 7) {
  const row = section(front, plan);
  for (let k = 0; k < row.length; k++) {
    const t = Math.min(1, Math.max(0, (Math.min(k, row.length - k) - start) / 3));
    row[k][1] += (back - front) * t;
  }
  return row;
}

function exterior() {
  // The pedestal turns in below the bowl. Keep its short, nearly horizontal
  // shoulder separate from the longer sweep up the back of the recess.
  // prettier-ignore
  return surface([
    section(0, foot, 7), section(0, foot), section(6, foot),
    ledge(17, 0), ledge(22, .17), ledge(36, .74), ledge(42, .91), section(53,waist),
    section(82,[0,438, 50,438, 103,413, 118,353, 118,305, 116,276, 58,272, 50,259, 55,240,
      69,219, 100,203, 115,191, 119,154, 113,83, 90,31, 50,9, 0,7]),
    shoulder(148,117,[0,436, 47,436, 98,407, 114,351, 114,307, 114,281, 55,275, 48,258, 49,240,
      65,221, 99,203, 114,187, 118,151, 110,86, 87,36, 49,18, 0,14],5),
    shoulder(193,150,[0,436, 46,436, 95,405, 112,351, 111,307, 110,281, 58,272, 49,254, 48,236,
      63,215, 94,199, 111,181, 115,145, 106,89, 82,45, 47,29, 0,24],5),
    shoulder(207,177,[0,436, 46,436, 95,405, 112,351, 111,306, 111,279, 58,270, 50,251, 48,231,
      56,208, 80,188, 103,173, 110,138, 98,91, 76,55, 44,38, 0,34],5),
    shoulder(209,200,[0,436, 46,436, 95,405, 112,351, 111,306, 111,279, 60,270, 51,246, 47,224,
      53,197, 72,178, 95,162, 102,132, 90,94, 69,65, 40,49, 0,45],5),
    shoulder(210,219,[0,435, 44,435, 89,403, 89,349, 79,307, 83,279, 65,269, 51,242, 46,213,
      50,187, 64,167, 85,151, 91,126, 80,98, 61,76, 36,62, 0,58],5),
    shoulder(218,234,[0,445, 46,445, 90,410, 94,352, 88,308, 87,279, 70,267, 50,245, 45,202,
      46,179, 59,160, 74,140, 78,121, 68,101, 52,87, 31,77, 0,73],5),
    shoulder(226,244,[0,465, 53,465, 102,424, 117,366, 114,321, 106,280, 86,264, 52,259, 45,203,
      43,169, 51,149, 61,132, 64,117, 57,104, 45,97, 27,91, 0,89],5),
    shoulder(236,250,[0,483, 61,483, 114,445, 134,389, 135,342, 122,291, 99,253, 61,253, 45,232,
      42,174, 44,145, 48,129, 50,117, 47,108, 40,104, 24,102, 0,101],5),
    shoulder(252,258,[0,506, 66,506, 128,470, 147,410, 149,355, 138,300, 116,251, 83,237, 52,243,
      42,191, 42,158, 42,135, 42,120, 42,111, 37,108, 24,107, 0,107],5),
    section(271,[0,530, 70,530, 133,494, 155,431, 160,369, 153,310, 132,257, 100,218, 61,232,
      43,213, 42,171, 42,138, 42,122, 42,113, 37,109, 24,108, 0,108]),
    shoulder(303,297,[0,554, 72,554, 135,522, 161,460, 172,393, 172,344, 162,293, 138,237, 108,199,
      67,212, 44,207, 43,169, 43,135, 43,113, 39,109, 25,108, 0,108]),
    shoulder(325,320,[0,567, 71,567, 133,533, 163,474, 177,407, 178,358, 171,309, 153,250, 123,205,
      93,181, 58,207, 46,170, 45,136, 45,109, 43,106, 28,104, 0,104]),
    shoulder(340,324,[0,574, 70,574, 132,538, 164,479, 179,413, 179.5,365, 175,321, 165,273, 147,224,
      116,186, 78,191, 62,166, 60,132, 60,102, 47,96, 31,94, 0,94],9),
    shoulder(349,352,[0,578, 69,578, 131,542, 165,484, 180,419, 181,371, 178,328, 171.3,284, 158.1,239,
      134,194, 102,163, 76,148, 65,123, 64,99, 59,92, 37,89, 0,89],9),
    shoulder(354,365,[0,580, 68.5,580, 130.8,544, 165,486.5, 180.8,422, 181.8,374, 179,332, 174,289, 163.5,246,
      144,201, 116,162, 89,134, 77,112, 74,94, 68,84, 42,82, 0,82],9),
    shoulder(359,373,[0,582, 68,582, 130.5,545.5, 165,489, 181.6,425, 182.4,377, 180,335.5, 176.5,292.5, 168.5,249,
      156,201, 147,156, 144,116, 139,93, 132,82, 106,82, 56,82, 0,82],8),
    shoulder(366,374,[0,584.2, 67.5,584.2, 130,547, 165,491, 182.4,428, 183.2,380, 181.5,339, 179,296, 173,252,
      165,204, 163,155, 159,114, 155,93, 147,82, 116,82, 61,82, 0,82],8),
    shoulder(378,377,[0,587.5, 66.5,587.5, 129.5,550, 165.5,495, 183.5,432, 184.5,384, 183.5,343, 182,301, 179,256,
      173,206, 169,155, 164,113, 159,93, 151,82, 118,82, 62,82, 0,82]),
    section(391,rim), section(410,rim), section(410,rim,9)
  ]);
}

function bore(shell: Shell, edge: number[], cx: number, cz: number) {
  const angles = edge.map((id) => {
    const [x, , z] = shell.points[id];
    return Math.atan2(x - cx, z - cz);
  });
  let last = edge;
  // Finish with a flat ring so neither bore shading nor the chamfer
  // normals spread across the large triangles on the underside.
  // prettier-ignore
  const profile = [[8,30,1],[6.5,29.9,.92],[5.4,29.2,.78],[5.1,28,.55],[5.02,24,.18],[5,8,.09],[5.1,1,.38],[6,0,.75],[8,0,1]];
  for (const [r, y, light] of profile) {
    const ring = shell.ring(
      angles.map((t) => {
        const x = cx + r * Math.sin(t);
        return [x, y + slope(x) * Math.max(0, Math.min(1, (y - 1) / 22)), cz + r * Math.cos(t)];
      }),
      light,
    );
    shell.join(last, ring);
    last = ring;
  }
  return last;
}

// Only the lip follows the sloped back of the deck. The actual 55 mm
// socket runs horizontally into the neck.
function inlet(shell: Shell, edge: number[]) {
  const angles = edge.map((id) => {
    const [x, y] = shell.points[id];
    return Math.atan2(x, y - 365);
  });
  let last = edge;
  // prettier-ignore
  const profile = [[32,82,1,12],[29,82,.93,12],[27.5,84,.84,12],[27.5,103,.5,0],[27.4,132,.07,0],[26,143,.025,0],[23,144,.02,0]];
  for (const [r, z, light, inset] of profile) {
    const ring = shell.ring(
      angles.map((t) => [r * Math.sin(t), 365 + r * Math.cos(t), z + inset * Math.max(0, -Math.cos(t))]),
      light,
    );
    shell.join(last, ring);
    last = ring;
  }
  const center = shell.vertex([0, 365, 144], 0.02);
  last.forEach((a, i) => shell.indices.push(a, last[(i + 1) % last.length], center));
}

function ceramicBody() {
  const shell = new Shell();
  const rows = exterior();
  const n = rows[0].length;
  // Two through-bores per landing, mirrored across the centreline.
  const holes = [1, -1].flatMap((side) =>
    [7, 8].map((k) => ({
      i: side === 1 ? k * STEPS : n - (k + 1) * STEPS,
      j: 4 * STEPS,
      width: STEPS,
      height: STEPS,
      x: side * 94,
      z: k === 7 ? 249 : 219,
    })),
  );
  // Back-centre patch between the rows at 329 and 403 mm.
  const bottom = rows.findIndex((row) => row[n / 2][1] >= 328);
  const top = rows.findIndex((row) => row[n / 2][1] >= 402);
  const span = Math.round((4 * STEPS) / 3);
  const rear = { i: n / 2 - span, j: bottom, width: 2 * span, height: top - bottom };
  const patches = [...holes, rear];
  const grid = rows.map((row, j) =>
    row.map((p, i) => {
      if (patches.some((p) => p.i < i && i < p.i + p.width && p.j < j && j < p.j + p.height)) return -1;
      const [x, y, z] = p;
      // Occlusion in the return under the rim and along the two fillets.
      const inset = Math.max(0, Math.min(1, (119 - Math.abs(x)) / 62));
      const recess = Math.exp(-(((z - 244) / 55) ** 2)) * inset;
      const underside = Math.exp(-(((y - 217) / 12) ** 2 + ((z - 330) / 110) ** 2));
      const arch = Math.exp(-(((y - 272) / 80) ** 2 + ((z - 164) / 99) ** 2)) * inset;
      return shell.vertex(p, y === 0 ? 1 : (1 - 0.71 * recess) * (1 - 0.46 * underside) * (1 - 0.8 * arch));
    }),
  );
  for (let j = 0; j < grid.length - 1; j++) {
    shell.join(grid[j], grid[j + 1], (i) => patches.some((p) => p.i <= i && i < p.i + p.width && p.j <= j && j < p.j + p.height));
  }
  inlet(shell, perimeter(grid, rear));
  const exits = holes.map((h) => bore(shell, perimeter(grid, h), h.x, h.z));
  const outlet = shell.ring(circle(0, 0, 100, 54));
  shell.fill(grid[0], [...exits, outlet], false);
  let last = outlet;
  for (const [r, y, light] of [
    [51, 0, 1],
    [50, 1, 0.85],
    [50, 6, 0.58],
    [50, 28, 0.08],
    [49, 42, 0.02],
  ]) {
    const loop = shell.ring(circle(0, y, 100, r), light);
    shell.join(loop, last);
    last = loop;
  }
  const plug = shell.ring(circle(0, 43, 100, 43), 0.02);
  shell.join(plug, last);
  shell.fill(plug, [], false);

  // Rounded fixing sockets on 160 mm centres, as shown in the plan.
  const sockets = [-1, 1].map((side) => {
    const x = (side * dimensions.hingeHoles) / 2;
    const radius = dimensions.hingeBore / 2;
    let loop = shell.ring(circle(x, 410, 143, 11));
    const mouth = loop;
    for (const [r, y, shade] of [[radius, 409, 0.8], [radius, 405, 0.6], [radius, 391, 0.08], [8, 386, 0.025]]) {
      const next = shell.ring(circle(x, y, 143, r), shade);
      shell.join(loop, next);
      loop = next;
    }
    shell.fill(loop);
    return mouth;
  });

  // Roll the flush lip under the 295 by 335 opening. The lower sump
  // narrows towards the front, with rounded corners in the catalogue plan.
  // prettier-ignore
  const profile: Ring = [[155,410,176],[147.3,410,167.4],[147.3,404,167.4],[147.3,391,167.4],
    [150,386,170],[162,385,182],[162,372,182],[150,338,168],[126,307,139],
    [92,286,106],[67,261,79],[48,235,59],[43,212,53],[42,170,53],[42,128,53],
    [42,94,53],[40,62,49],[32,35,41],[20,24,26],[9,21,12]];
  const inside = spline(profile, false, 4).map(([rx, y, rz]) => {
    const z = 362.5 - Math.min(1, Math.max(0, (338 - y) / 125)) ** 2 * 59;
    const square = Math.max(0, Math.min(1, (302 - y) / 80));
    const loop = circle(0, y, z, 1, 1, 144).map(([x, h, depth]): [number, number, number] => {
      const dz = depth - z;
      const scale = 1 + square * ((x ** 6 + dz ** 6) ** (-1 / 6) - 1);
      return [x * rx * scale * (1 - 0.11 * square * dz), h, z + dz * rz * scale];
    });
    return shell.ring(loop, Math.max(0.06, Math.min(1, (y - 20) / 304)));
  });
  shell.fill(grid.at(-1)!, [inside[0], ...sockets]);
  for (let j = 1; j < inside.length; j++) shell.join(inside[j - 1], inside[j]);
  shell.fill(inside.at(-1)!);
  const g = shell.geometry();
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new Vector3());
  return g.scale(dimensions.width / size.x, dimensions.height / size.y, dimensions.depth / size.z);
}

export function writeSelvo(file: string) {
  return writeCloset(file, {
    model: "Selvo Concealed EWC-S",
    dimensions,
    bodyName: "Concealed_S_Trap_Body",
    body: ceramicBody(),
    wrapover: true,
    concealed: true,
  });
}
