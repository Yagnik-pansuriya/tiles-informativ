import { CatmullRomCurve3, Ray, Vector3, type BufferGeometry } from "three";
import { MeshBVH } from "three-mesh-bvh/src/index.js";
import { sweep, type Ware } from "./ceramic.mjs";
import { circle, Shell, spline, subdivideRear, type Point, type Ring } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";

// The catalogue gives the envelope. The rear return, deck and arch are
// fitted to the wide photo. Image 29 in the DOCX shows the old model.
export function opalBase() {
  function row(y: number, half: number, back: number, front: number, inset = 0) {
    const width = half - inset;
    const ring = wallOutline(half, back, front - inset, y, half - 8, width - 5, 14);
    const side = ring.slice(0, 45);
    for (const p of side) p[0] *= width / half;
    const rear = subdivideRear(ring, 16).slice(45, -44);
    side.push([width, y, 350], [width, y, 297], [half, y, 273], [half, y, 250]);
    return [...side, ...rear, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
  }
  return [
    row(0, 159, 94, 602), row(0, 164, 89, 607), row(4, 165, 88, 608),
    row(68, 171, 87, 619), row(132, 177, 80, 629), row(200, 184, 66, 637),
    row(260, 190, 46, 645), row(305, 195, 23, 651), row(337, 198, 8, 655),
    row(354, 199, 3, 658), row(371, 200, 0, 660), row(381, 200, 0, 660),
    row(385, 200, 0, 660, 3), row(385, 200, 0, 660, 8),
  ];
}

// Turn the full-width lower wall up behind the seat, then roll both
// shoulders into the oval cap. The first loop shares the deck's rear arc.
export function opalHood() {
  const section = (y: number, half: number, front: number, radius: number, back = 0, flare = 0) => {
    const row = wallOutline(half, back, front, y, radius, radius, Math.min(radius, 14 + Math.max(0, y - 490) * 0.27));
    // Curl the corners forward beside the hinges, clear of the seat posts.
    for (const p of row) {
      if (p[2] > front - radius - 1) {
        const t = Math.max(0, (Math.abs(p[0]) - 169) / 31);
        p[2] += flare * t * t * (3 - 2 * t);
      }
    }
    return subdivideRear(row, 16);
  };
  const rows = [
    section(385, 200, 231, 15, 0, 34), section(385, 200, 229, 15, 0, 27), section(388, 200, 227, 15, 0, 21),
    section(402, 200, 224, 16, 0, 11), section(425, 200, 218, 16, 0, 5), section(470, 200, 204, 19),
    section(520, 198, 189, 23), section(565, 192, 176, 27, 1), section(598, 180, 166, 30, 3),
    section(620, 162, 155, 33, 4), section(635, 146, 150, 36, 4),
    crown(661, 124, 145, 4), crown(668, 112, 136, 9), crown(669, 107, 126, 14),
    crown(667, 104, 123, 17), crown(664, 104, 123, 17), crown(636, 104, 123, 17),
    section(593, 130, 133, 34, 12), section(477, 153, 148, 35, 12),
    section(419, 153, 148, 35, 12), section(415, 145, 140, 30, 20),
  ];
  const columns = rows[0].map((_, i) => spline(rows.map(r => r[i]), false, 5));
  return columns[0].map((_, j) => columns.map(c => c[j]));
}

// Bend the opening and its separate cover over the same arch.
function crown(y: number, half: number, front: number, back: number) {
  const radius = Math.min(50, (front - back) / 2 - 1);
  const row = subdivideRear(wallOutline(half, back, front, y, 0.6 * half, radius, radius), 16);
  for (const p of row) p[1] -= 0.00112 * p[0] ** 2;
  return row;
}

export function opalCap(a: Ware) {
  const s = new Shell();
  const edge = sweep(s, [
    crown(656, 97, 117, 23), crown(656, 102, 121, 19), crown(659, 102, 121, 19),
    crown(666, 102, 121, 19), crown(669, 101, 120, 20), crown(670, 96, 118, 22),
    crown(670, 66, 113, 27), crown(670, 41, 109, 31),
  ]);
  const hole = (y: number, r: number) => circle(0, y, 70, r);
  const socket = sweep(s, [hole(670, 35), hole(670, 31), hole(668, 30), hole(656, 30), hole(654, 33)]);
  s.fill(edge.end, [socket.start]);
  s.fill(edge.start, [socket.end], false);
  a.part("Cistern_Lid", s.geometry());
}

// One continuous ribbon. Sample across its width as well as along its
// length so the edges stay on the glaze through the nose and both shoulders.
export function opalInlay(body: BufferGeometry) {
  const right: Ring = [
    [195, 346, 465], [199, 354, 391], [200, 362, 327], [200, 368, 285],
    [200, 374, 252], [200, 384, 226], [200, 405, 208], [200, 440, 196], [200, 483, 184],
    [197, 529, 165], [190, 566, 151], [175, 599, 142], [157, 622, 136],
    [135, 638, 133], [111, 649, 133], [80, 657, 135], [42, 662, 136],
  ];
  const path: Ring = [
    [0, 48, 616], [0, 178, 635], [2, 247, 644], [4, 264, 646],
    [9, 277, 647], [20, 284, 648], [39, 290, 645], [84, 302, 630],
    [125, 313, 607], [164, 326, 565], [187, 337, 520],
    ...right, [0, 664, 137], ...right.slice().reverse().map(([x, y, z]): Point => [-x, y, z]),
    // The return on the unseen side is estimated.
    [-194, 340, 489], [-191, 325, 510], [-187, 297, 520], [-182, 230, 521],
    [-173, 145, 519], [-164, 48, 515],
  ];
  const curve = new CatmullRomCurve3(path.map(p => new Vector3(...p)));
  const points = curve.getSpacedPoints(800);
  const tree = new MeshBVH(body.clone());
  const s = new Shell();
  let prev: number[] = [];
  for (const [i, p] of points.entries()) {
    const tangent = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]);
    const normal = new Vector3(p.x, Math.max(0, p.y - 520), Math.max(0, p.z - 464, (p.y - 380) * 0.27)).normalize();
    const across = tangent.cross(normal).normalize();
    const half = 3.5 + 4 * Math.min(1, Math.max(0, (p.y - 235) / 45));
    const row = [-1, -0.9, -0.6, 0, 0.6, 0.9, 1].map(t => {
      const start = p.clone().addScaledVector(across, half * t).addScaledVector(normal, 35);
      const hit = tree.raycastFirst(new Ray(start, normal.clone().negate()));
      if (!hit || hit.distance > 60) throw new Error("Opal inlay missed the casting at " + p.toArray());
      const offset = 0.35 + 0.62 * (1 - t ** 4);
      return s.vertex(hit.point.addScaledVector(normal, offset).toArray(), 1);
    });
    if (i) s.join(prev, row, j => j === row.length - 1);
    prev = row;
  }
  return s.geometry();
}
