import {writeCloset} from "./ewc.mjs";
// Selvo concealed S-trap. All control points are in mm from the floor and
// the back of the foot. +Z is forward. Only the export converts to metres.
import { Vector3 } from "three";
import { circle, perimeter, section, Shell, spline, STEPS, surface, type Ring } from "./profile.mjs";

const dimensions = { depth: 590, width: 370, height: 410, bowlOpening: "295 x 335", hingeHoles: 160, floorOutlet: 100, flushInlet: 55 };

// The blank has a straight front foot, a recessed waist and a domed rear
// shroud. Shorter control spans around the waist form the two cast fillets.
// Each pair is (half-width, depth) from the front centre around to the back.
// prettier-ignore
const foot = [0,440, 48,440, 102,409, 116,353, 117,306, 117,276, 117,262, 117,248, 117,221,
  117,194, 117,180, 117,165, 117,134, 115,68, 104,20, 67,0, 0,0];
// prettier-ignore
const waist = [0,439, 47,439, 101,408, 115,353, 116,306, 116,272, 65,264, 65,248, 65,221,
  68,196, 93,186, 117,168, 117,129, 114,68, 102,21, 66,1, 0,1];
// prettier-ignore
const rim = [0,590, 66,590, 129,552, 166,498, 184,435, 185,387, 185,347, 184,305,
  180,259, 175,207, 169,155, 165,113, 162,93, 152,82, 119,82, 62,82, 0,82];

// Slope the ledge outwards. Carry the same slope across the bore chamfers.
const slope = (x: number) => 0.27 * (96 - Math.abs(x));
function ledge(y: number, t: number): Ring {
  const row = section(
    y,
    foot.map((v, i) => v + (waist[i] - v) * t),
  );
  for (const [i, p] of row.entries()) {
    const k = Math.min(i, row.length - i);
    if (k >= 6 && k <= 10) p[1] = 34 + slope(p[0]);
  }
  return row;
}

function exterior() {
  // Keep (x,z) pairs together for editing the control net.
  // prettier-ignore
  return surface([
    section(0, foot, 8), section(0, foot), section(6, foot),
    ledge(22, 0), ledge(27, .15), ledge(40, .79), ledge(47, 1), section(58,waist),
    section(91,[0,438, 47,438, 100,407, 114,352, 115,307, 115,272, 60,265, 60,249, 61,227,
      68,203, 101,197, 121,178, 121,129, 115,68, 101,21, 65,4, 0,4]),
    section(143,[0,436, 46,436, 99,404, 113,350, 114,307, 112,272, 56,264, 56,250, 57,226,
      66,203, 109,197, 124,181, 124,128, 114,76, 97,35, 61,14, 0,14]),
    section(192,[0,435, 46,435, 99,403, 113,349, 115,308, 112,273, 59,264, 59,247, 59,225,
      65,199, 97,188, 118,170, 119,129, 109,84, 90,51, 54,33, 0,33]),
    section(205,[0,436, 47,436, 101,404, 114,349, 117,306, 113,273, 78,258, 63,239, 61,217,
      62,195, 93,183, 114,163, 116,128, 105,91, 85,59, 53,42, 0,42]),
    section(211,[0,457, 55,457, 108,415, 120,360, 122,308, 119,275, 98,254, 79,234, 63,213,
      62,190, 91,178, 111,157, 114,127, 102,91, 82,62, 52,46, 0,46]),
    section(235,[0,495, 68,495, 118,450, 137,389, 140,335, 136,294, 126,258, 105,228, 73,200,
      57,177, 65,160, 98,145, 102,121, 89,90, 71,73, 41,61, 0,61]),
    section(264,[0,537, 73,537, 135,489, 154,426, 157,364, 154,314, 143,273, 125,236, 98,204,
      61,177, 52,155, 55,137, 59,120, 58,104, 49,91, 31,88, 0,88]),
    section(310,[0,567, 73,567, 135,526, 162,463, 175,395, 174,346, 167,302, 155,259, 132,221,
      105,188, 78,164, 62,145, 59,128, 58,96, 48,83, 31,83, 0,83]),
    section(349,[0,583, 69,583, 130,544, 165,481, 181,416, 181,365, 178,315, 169,270, 154,229,
      129,193, 99,166, 70,146, 63,129, 61,93, 53,82, 33,82, 0,82]),
    section(360,[0,585.5, 68,585.5, 130,547, 165,486, 182,423, 182,372, 180,323, 173,278, 162,238,
      144,199, 121,162, 103,139, 95,114, 89,94, 73,82, 47,82, 0,82]),
    section(364,[0,586.3, 68,586.3, 130,548, 165,488, 182.4,425, 182.5,375, 180.6,326, 174,280, 165,238,
      157,199, 151,155, 148,116, 144,94, 137,82, 109,82, 57,82, 0,82]),
    section(370,[0,587.2, 68,587.2, 130,549, 165,490, 183,427, 183.2,378, 182,331, 178,287, 170,244,
      168,202, 163,156, 160,117, 157,93, 149,82, 118,82, 62,82, 0,82]),
    section(391,rim), section(410,rim), section(410,rim,9)
  ]);
}

function bore(shell: Shell, edge: number[], cx: number, cz: number) {
  const angles = edge.map((id) => {
    const [x, , z] = shell.points[id];
    return Math.atan2(x - cx, z - cz);
  });
  let last = edge;
  // prettier-ignore
  const profile = [[8,34,1],[6.5,33.9,.92],[5.4,33.2,.78],[5.1,32,.55],[5.02,28,.18],[5,8,.09],[5.1,1,.38],[6,0,.6]];
  for (const [r, y, light] of profile) {
    const ring = shell.ring(
      angles.map((t) => {
        const x = cx + r * Math.sin(t);
        return [x, y + slope(x) * Math.max(0, Math.min(1, (y - 1) / 26)), cz + r * Math.cos(t)];
      }),
      light,
    );
    shell.join(last, ring);
    last = ring;
  }
  return last;
}

// 55 mm rear flush inlet. Blend the back of the shelf into the socket.
function inlet(shell: Shell, edge: number[]) {
  const angles = edge.map((id) => {
    const [x, y] = shell.points[id];
    return Math.atan2(x, y - 365);
  });
  let last = edge;
  // prettier-ignore
  const profile = [[32,82,1],[29,82,.93],[27.5,84,.84],[27.5,92,.5],[27.5,132,.07],[26,143,.025],[23,144,.02]];
  for (const [r, z, light] of profile) {
    const ring = shell.ring(
      angles.map((t) => [r * Math.sin(t), 365 + r * Math.cos(t), z]),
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
      x: side * 95,
      z: k === 7 ? 236 : 206,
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
      // Subtle contact shading where the foot and trap turn in under the bowl.
      const recess = Math.max(0, 1 - Math.abs(z - 225) / 88) * Math.min(1, Math.max(0, (119 - Math.abs(x)) / 48));
      const shadow = Math.exp(-(((y - 206) / 48) ** 2)) * Math.max(0, Math.min(1, (z - 110) / 120));
      const arch = Math.exp(-(((y - 267) / 50) ** 2 + ((z - 140) / 85) ** 2));
      return shell.vertex(p, 1 - 0.37 * recess - 0.18 * shadow - 0.23 * arch);
    }),
  );
  for (let j = 0; j < grid.length - 1; j++) {
    shell.join(grid[j], grid[j + 1], (i) => patches.some((p) => p.i <= i && i < p.i + p.width && p.j <= j && j < p.j + p.height));
  }
  inlet(shell, perimeter(grid, rear));
  const exits = holes.map((h) => bore(shell, perimeter(grid, h), h.x, h.z));
  const outlet = shell.ring(circle(0, 0, 100, 51));
  shell.fill(grid[0], [...exits, outlet], false);
  let last = outlet;
  for (const [r, y, light] of [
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

  // Roll the flush lip under the 295 by 335 opening and down to the throat.
  // prettier-ignore
  const profile: Ring = [[155,410,176],[147.5,410,167.5],[147.5,404,167.5],[147.5,391,167.5],
    [150,386,170],[162,385,182],[162,372,182],[150,338,168],[126,307,139],
    [92,286,106],[67,276,77],[56,264,64],[50,231,57],[40,194,47],[34,184,42]];
  const inside = spline(profile, false, 4).map(([rx, y, rz]) => {
    const z = 362.5 - Math.min(1, Math.max(0, (385 - y) / 135)) ** 2 * 62.5;
    return shell.ring(circle(0, y, z, rx, rz, 144), Math.max(0.04, Math.min(1, (y - 191) / 148)));
  });
  shell.fill(grid.at(-1)!, [inside[0]]);
  for (let j = 1; j < inside.length; j++) shell.join(inside[j - 1], inside[j]);
  shell.fill(inside.at(-1)!);
  const g = shell.geometry();
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new Vector3());
  return g.scale(dimensions.width / size.x, dimensions.height / size.y, dimensions.depth / size.z);
}

export function writeSelvo(file: string) {
  return writeCloset(file, { model: "Selvo Concealed EWC-S", dimensions, bodyName: "Concealed_S_Trap_Body", body: ceramicBody() });
}
