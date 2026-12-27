import { circle, mirror, sampleBowl, Shell, spline, type Point, type Ring } from "./profile.mjs";
import { blend, plan, solid, sweep, type Ware } from "./ceramic.mjs";

// The printed 154 mm length conflicts with the scaled plan (~254 mm).
// Follow the drawn opening and retain the printed width and fixing centres.
export const baby = { rim: 304, width: 195, back: 215, front: 469, axle: 157, fixing: 65 };

// The rim and the tank share the curved rear wall from the second
// control point of tankBack onwards. Each span has five samples.
const samples = 5;
function tankBack(y: number, i = 0): Ring {
  const w = 142.5 - i;
  return [
    [w - 16, y, 113 - i], [w - 6, y, 103 - i], [w - 1, y, 89],
    [w, y, 77], [w, y, 63], [w, y, 46], [w - 3, y, 26 + i],
    [w - 14, y, 9 + i], [w - 38, y, i], [70, y, i], [0, y, i],
  ];
}

function tank(y: number, front: number, inset = 0) {
  return spline(mirror([
    [0, y, front], [65, y, front], [98, y, front - 1], [116 - inset, y, front - 5],
    ...tankBack(y, inset),
  ]), true, samples);
}

// Lift the rear part of the rim into the tank with a small fillet at
// the seat deck. Only the exposed front of the deck rolls inwards.
function cistern(shell: Shell, rim: number[]) {
  const seam = 10 * samples;
  const corner = 5 * samples;
  const rear = rim.slice(seam, 1 - seam);
  const start = tank(304, 140);
  const face = shell.ring([...start.slice(1 - corner), ...start.slice(0, corner)]);
  let loop = [...face, ...rear];
  for (const [y, front, i] of [
    [305, 134, 0], [308, 130, 0], [315, 128, 0], [332, 127, 0],
    [490, 124, 2], [510, 124, 2], [513, 123, 3], [514, 120, 6],
  ]) {
    const row = tank(y, front, i);
    const next = shell.ring([...row.slice(1 - corner), ...row.slice(0, 1 - corner)]);
    shell.join(loop, next);
    loop = next;
  }
  shell.fill(loop);
  return [...rim.slice(-seam), ...rim.slice(0, seam + 1), ...face.reverse()];
}

// A shallow channel separates the narrow rear bead from the panel.
// The panel flares toward the tank while the bead follows the rear curve.
function section(y: number, front: number, width: number, web: number, rib: number, back: number, inset = 0) {
  const t = Math.max(0, Math.min(1, (y - 145) / 110));
  const tip = front - inset;
  const shoulder = tip - width * 0.98;
  const z = back + inset;
  const w = width - inset;
  const r = rib - inset;
  const panel = web - inset;
  const groove = Math.min(1, Math.max(0, (y - 29) / 8));
  const support: Ring = [
    [panel + (r - panel) * 0.55, y, z + 79], [r - groove * 10, y, z + 56],
    [r - groove * 7, y, z + 40], [r - groove * 15, y, z + 36],
    [r - groove * 16, y, z + 24], [r - groove * 3, y, z + 20],
    [r, y, z + 17], [r, y, z + 7], [r - 6, y, z], [r * 0.62, y, z], [0, y, z],
  ];
  const transition = Math.min(1, Math.max(0, (y - 247) / 23));
  const side: Ring = [
    [0, y, tip], [w * 0.41, y, tip], [w * 0.79, y, tip - width * 0.28],
    [w, y, shoulder + width * 0.42], [w, y, shoulder],
    [w, y, shoulder - 20], [w, y, 291 - t * 31],
    [panel, y, 261 - t * 53], [panel, y, 194 - t * 40],
    ...blend(support, tankBack(y), transition),
  ];
  return spline(mirror(side), true, samples);
}

export function babyBody(a: Ware) {
  const shell = new Shell();
  const base = sweep(shell, [
    section(0, 431, 87, 85, 100, 32, 5), section(0, 431, 87, 85, 100, 32),
    section(5, 431, 87, 85, 100, 32), section(21, 430, 86, 84, 99, 32),
    section(27, 428, 84, 82, 98, 32), section(29, 425, 82, 80, 96, 34),
  ]);
  const outside = sweep(shell, [
    section(29, 422, 78, 52, 90, 41), section(33, 421, 76, 49, 90, 41),
    section(46, 420, 75, 48, 91, 39), section(112, 415, 70, 50, 104, 29),
    section(141, 412, 68, 54, 111, 23), section(153, 417, 75, 57, 114, 21),
    section(164, 443, 92, 60, 117, 19), section(186, 475, 116, 67, 123, 15),
    section(216, 494, 132, 79, 130, 7), section(239, 497, 137, 92, 134, 2),
    section(253, 498, 138, 97, 135, 0), section(260, 499, 138, 102, 135, 0),
    section(262, 504, 142, 118, 142, 0), section(270, 505, 142.5, 120, 142.5, 0),
    section(297, 505, 142.5, 120, 142.5, 0), section(303, 505, 142.5, 120, 142.5, 0),
    section(304, 505, 142.5, 120, 142.5, 0, 3), section(304, 505, 142.5, 120, 142.5, 0, 6),
  ], ([, y, z]) => {
    const recess = Math.min(1, Math.max(0, (y - 29) / 16), Math.max(0, (264 - y) / 28));
    // Ambient occlusion in the narrow return and under the overhang.
    const channel = z - Math.max(0, 49 - y * 0.19);
    const shadow = Math.exp(-Math.pow((channel - 34) / 9, 2));
    const panel = Math.min(1, Math.max(0, (290 - z) / 65), Math.max(0, (channel - 32) / 44));
    const overhang = Math.max(0, 1 - Math.abs(235 - z) / 100);
    return 1 - 0.22 * Math.max(0, 1 - Math.abs(y - 30) / 12) - recess * (shadow * 0.68 + panel * (0.08 + 0.34 * overhang));
  });

  const cap = (y: number, i: number) => tank(y, 124 - i, i);
  a.part("Cistern_Lid", solid([cap(515, 7), cap(515, 2), cap(519, 1), cap(543, 1), cap(550, 5), cap(550, 10)]));

  // Recessed floor fixings through the two ledges of the plinth.
  const ledge = [outside.start];
  const underside = [];
  for (const x of [-66, 66]) {
    const bore = (y: number, r: number) => circle(x, y, 202, r, r, 48);
    const fixing = sweep(shell, [bore(29, 7), bore(28, 5), bore(3, 5), bore(0, 6)],
      ([, y]) => Math.max(0.04, (y - 25) / 4));
    ledge.push(fixing.start);
    underside.push(fixing.end);
  }
  shell.fill(base.end, ledge);

  const pocket = 303;
  const bowl = (y: number, i: number) => sampleBowl(
    plan(baby.width - i * 2, baby.back + i, baby.front - i, y, 0.97, 0.63), pocket);
  const throat = (y: number, rx: number, rz: number) => circle(0, y, pocket, rx, rz, 192);
  const inner = sweep(shell, [
    bowl(304, -5), bowl(304, -1), bowl(303, 0), bowl(300, 0), bowl(286, 0),
    bowl(278, -3), bowl(252, 4), bowl(222, 21), bowl(200, 45),
    throat(188, 43, 58), throat(172, 32, 40), throat(158, 27, 28), throat(146, 26, 26),
  ], ([, y]) => Math.max(0.04, (y - 146) / 158));
  const holes = [inner.start];
  for (const x of [-baby.fixing, baby.fixing]) {
    const hole = (y: number, r: number) => circle(x, y, baby.axle, r, r, 36);
    const bore = sweep(shell, [hole(304, 7), hole(303, 6), hole(289, 6), hole(288, 5)],
      ([, y]) => Math.max(0.05, (y - 297) / 7));
    shell.fill(bore.end);
    holes.push(bore.start);
  }
  shell.fill(cistern(shell, outside.end), holes);

  // Turn the throat back through the web, then down to the floor outlet.
  let loop = inner.end;
  function passage(y: number, z: number, angle: number, radius = 26) {
    const ring = circle(0, y, z, radius, radius, loop.length).map(([x, h, d]): Point =>
      [x, h - (d - z) * Math.sin(angle), z + (d - z) * Math.cos(angle)]);
    const next = shell.ring(ring, y === 0 ? 1 : 0.05);
    shell.join(loop, next);
    loop = next;
  }
  for (let j = 1; j <= 24; j++) {
    const t = j * Math.PI / 36;
    passage(146 - 38 * Math.sin(t), pocket - 38 * (1 - Math.cos(t)), t);
  }
  for (let j = 24; j >= 0; j--) {
    const t = j * Math.PI / 36;
    passage(97 + 38 * Math.sin(t), 160 + 38 * (1 - Math.cos(t)), t);
  }
  for (const [y, r] of [[65, 26], [28, 36], [6, 36], [0, 38], [0, 42]]) passage(y, 160, 0, r);
  shell.fill(base.start, [loop, ...underside], false);
  const body = shell.geometry();
  a.part("Ceramic_Body", body).setExtras({ rim_mm: baby.rim, outlet_mm: 160 });
  const water = a.glaze("Water", "#add8de", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.46, 0.72, 0.78, 0.48]);
  a.part("Water", solid([throat(171, 31, 39), throat(172, 32, 40)]), water);
  return body;
}
