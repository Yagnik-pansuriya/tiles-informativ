import { ease, footrest } from "./pan-footrest.mjs";
import { type Ware, blend, plan, sweep } from "./ceramic.mjs";
import { Shell, circle, type Ring } from "./profile.mjs";

// The drawing gives the envelope and throat dimensions. The casting, drain
// bore and angle of the flutes are estimated from DOCX 77 (top) and 17 (base).
const pitch = 28.4;
const first = 126;
const drainZ = 105;
const field = 172;

// A continuous wave across each footrest, fading into the deck at both
// ends of each flute. Photo 77 shows a little less rake toward the toe.
function flute(x: number, z: number) {
  const row = (z - first + (x - 150) * 0.222) / (pitch + (x - 150) * 0.007);
  return row < -0.5 || row > 9.5 ? 0 : Math.cos(Math.PI * row) ** 2;
}

export async function writeCityPan(file: string, a: Ware) {
  const shell = new Shell();
  const outlet = (r: number, y: number) => circle(0, y, drainZ, r, r, 120);
  const bowl = (w: number, back: number, front: number, y: number): Ring =>
    circle(0, y, 0, 1, 1, 120).map(([u, h, v]) => {
      const arc = Math.min(w, front - back);
      const run = (front - back - arc) * Math.tanh(3.6 * v) / Math.tanh(3.6);
      const z = (back + front + arc * v + run) / 2;
      const taper = 1 - 0.08 * ease((z - back) / (front - back));
      return [w * u * taper / 2, h, z];
    });
  const edge = (i: number, y: number) =>
    plan(420 - 2 * i, 1.48 * i, 520 - 1.38 * i, y, 0.045, 0.045, 10).map(([x, h, z]): [number, number, number] =>
      [x, h, z + (z < 260 ? 5 : -2) * (1 - ease(Math.abs(x) / 170))]);
  const deck = sweep(shell, [
    edge(5, 125), edge(0, 125), edge(0, 130), edge(0, 169),
    edge(1, 176), edge(4, 180), edge(5, 180), edge(7, 180), edge(10, 178),
    edge(13, 173), edge(16, field), edge(17, field),
  ]);
  // Rounded low lip with a wider return over the rear outlet.
  const inside = sweep(shell, [
    bowl(214, 60, 485, field), bowl(212, 64, 482, 174),
    bowl(207, 70, 478, 179), bowl(201, 78, 475, 178),
    bowl(199, 97, 472, 170), bowl(198, 97, 470, 159),
    bowl(198, 70, 470, 150), bowl(198, 70, 470, 142),
    bowl(199, 65, 469, 129), bowl(193, 59, 464, 112),
    bowl(184, 56, 450, 94), bowl(152, 56, 413, 84),
    bowl(133, 57, 302, 77), bowl(116, 54, 206, 73),
    outlet(48, 67), outlet(43, 60), outlet(43, 49), outlet(43, 5),
    outlet(44, 0), outlet(46, 0),
  ], ([, y, z]) => (0.055 + 0.945 * ease((y - 34) / 113)) * (1 - 0.28 * ease((150 - y) / 45) * ease((190 - z) / 120)));
  const casting = (w: number, back: number, front: number, y: number, square: number) =>
    blend(bowl(w, back, front, y), plan(w, back, front, y, 0.22, 0.64), square)
      .map(([x, h, z]): [number, number, number] =>
        [x * (1 - 0.14 * square * ease((z - 220) / 290)), h, z]);
  const outside = sweep(shell, [
    outlet(47, 0), outlet(50, 0), outlet(50, 5), outlet(51, 17),
    outlet(55, 28), bowl(132, 46, 193, 41), bowl(166, 41, 223, 50),
    bowl(193, 38, 299, 54), casting(211, 35, 403, 57, 0.17),
    casting(228, 34, 464, 66, 0.37), casting(240, 29, 496, 80, 0.65),
    casting(249, 25, 509, 106, 0.88), casting(254, 23, 511, 123, 0.92),
    casting(260, 21, 512, 125, 0.94),
  ]);
  shell.join(inside.end, outside.start);
  const pockets = [];
  const treads = [];
  for (const side of [-1, 1]) {
    treads.push(footrest(shell, side, 171, (i, j) => {
      const z = 84 + 2 * i;
      const x = 106 + 2.85 * j;
      const gain = ease(j / 4) * ease((30 - j) / 6);
      return [x, field + 6.5 * gain * flute(x, z), z];
    }));
    // Recesses widen at the ends and closely follow the sides of the bowl.
    const recess = (i: number, y: number): Ring =>
      plan(64 - 2 * i, 24 + i, 492 - i, y, 0.25, 0.25).map(([x, h, z]): [number, number, number] => {
        const flare = z < 231 ? 17 * ease((130 - z) / 110) : 16 * ease((z - 260) / 230);
        return [side * (166 - flare / 2) + x * (1 + flare / 64), h, z];
      }).reverse();
    const pocket = sweep(shell, [
      recess(0, 125), recess(4, 125), recess(7, 130), recess(10, 147),
      recess(13, 154), recess(18, 156),
    ], ([, y]) => 1 - (y - 125) / 125);
    shell.fill(pocket.end, [], false);
    pockets.push(pocket.start);
  }
  shell.fill(deck.start, [outside.end, ...pockets], false);
  shell.fill(deck.end, [inside.start, ...treads]);
  // Flat deck triangles can be very long. Keep the tangent at the joins
  // vertical so their area does not pull the normals around the rolled lip.
  const body = shell.geometry();
  for (const loop of [deck.end, inside.start, ...treads]) {
    for (const id of loop) body.attributes.normal.setXYZ(id, 0, 1, 0);
  }
  a.part("Pan", body);
  return a.save(file);
}
