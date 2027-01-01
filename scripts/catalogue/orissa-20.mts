import { type Ware, plan, stamp, sweep } from "./ceramic.mjs";
import { Shell, circle, type Ring } from "./profile.mjs";
import { ease, footrest } from "./pan-footrest.mjs";

// DOCX 30 shows the ribs running forward toward the outer edge, with
// the first and last crests about 282 mm apart. All coordinates in mm.
const drain = 118;
const field = 245;
function rib(x: number, z: number) {
  const row = (z - 149 - (x - 150) * 0.18) / 31.3;
  return row < -0.5 || row > 9.5 ? 0 : Math.cos(row * Math.PI) ** 2;
}

// The wide end surrounds the outlet. Carry the side taper into a rounded
// toe instead of the flattened underside on the low City Pan.
function bowl(width: number, rear: number, front: number, y: number, taper = 0.168): Ring {
  const span = front - rear;
  const arc = Math.min(width, span);
  return circle(0, y, 0, 1, 1, 120).map(([u, h, v]) => {
    const run = (span - arc) * Math.tanh(4.2 * v) / Math.tanh(4.2);
    const z = (rear + front + arc * v + run) / 2;
    const t = ease(((z - rear) / span - 0.2) / 0.68);
    return [width * u * (1 - taper * t) / 2, h, z];
  });
}

// DOCX 67 shows two long cavities with faint impressions of the treads.
// Pair stations across the pocket to keep the impressions in the ceramic.
function pocket(shell: Shell, side: number) {
  const stations = Array.from({ length: 101 }, (_, i) => 60 + i * 4);
  const recess = (i: number, y: number, relief = 0): Ring => {
    const point = (sign: number, z: number, inset = 0): [number, number, number] => {
      const flare = 30 * ease((143 - z) / 120) + 22 * ease((z - 280) / 212);
      const x = side * (170 - flare / 2) + sign * (26 + flare / 2 - i - inset);
      return [x, y + relief * rib(Math.abs(x), z), z];
    };
    const wall = (sign: number) => {
      const back = 20 + i, front = 498 - i;
      return [
        point(sign, back, 11), point(sign, back + 2, 5), point(sign, back + 6, 1),
        point(sign, back + 13), ...stations.map(z => point(sign, z)),
        point(sign, front - 13), point(sign, front - 6, 1), point(sign, front - 2, 5),
        point(sign, front, 11),
      ];
    };
    return [...wall(1), ...wall(-1).reverse()];
  };
  const { start, end } = sweep(shell, [
    recess(0, 200), recess(4, 200), recess(6, 205), recess(8, 226),
    recess(10, 232, 1), recess(13, 234, 4), recess(14, 234, 4),
  ], ([, y]) => 1 - (y - 200) / 80);
  for (let j = 1; j < end.length / 2; j++) {
    shell.fill([end[j - 1], end[j], end.at(-1 - j)!, end.at(-j)!], [], false);
  }
  return start;
}

export async function writeOrissa20(file: string, a: Ware) {
  const shell = new Shell();
  const outlet = (r: number, y: number) => circle(0, y, drain, r, r, 120);
  const edge = (i: number, y: number) => plan(420 - 2 * i, i * 1.48, 520 - i * 1.24, y, 0.052, 0.052, 10);
  const deck = sweep(shell, [
    edge(5, 200), edge(0, 200), edge(0, 206), edge(0, 244),
    edge(1, 251), edge(4, 255), edge(6, 255), edge(7, 255), edge(10, 252),
    edge(12, 247), edge(14, field), edge(15, field),
  ]);
  const inside = sweep(shell, [
    bowl(221, 57, 495, field), bowl(218, 62, 492, 247),
    bowl(216, 67, 488, 254), bowl(212, 76, 483, 254),
    bowl(211, 84, 480, 245), bowl(210, 85, 477, 233),
    bowl(210.6, 70, 470, 222), bowl(210.6, 70, 470, 215),
    bowl(211, 65, 474, 199), bowl(207, 60, 470, 166),
    bowl(195, 58, 451, 138), bowl(161, 56, 398, 119),
    bowl(133, 60, 313, 110), bowl(117, 65, 218, 108, 0.1),
    outlet(48, 103), outlet(41, 97), outlet(41, 86), outlet(41, 5),
    outlet(42, 1), outlet(44, 0), outlet(46, 0),
  ], ([x, y, z]) => {
    // Keep the exposed end of the spigot white, shading only the inner bore.
    const lip = ease((Math.hypot(x, z - drain) - 41) / 3) * (1 - ease(y / 6));
    return 0.09 + 0.91 * Math.max(lip, ease((y - 35) / 168));
  });
  const outside = sweep(shell, [
    outlet(47, 0), outlet(50, 0), outlet(50, 4), outlet(50, 14),
    outlet(52, 16), outlet(52, 18), outlet(50, 20), outlet(51, 24),
    outlet(53, 26), outlet(53, 28), outlet(52, 30), outlet(57, 51),
    bowl(146, 57, 201, 68, 0.05), bowl(176, 49, 244, 79, 0.08),
    bowl(201, 43, 320, 84, 0.1), bowl(222, 39, 419, 87, 0.11),
    bowl(243, 33, 477, 99, 0.11), bowl(261, 25, 500, 125, 0.13),
    bowl(274, 19, 508, 169, 0.14), bowl(280, 16, 510, 197, 0.17),
    bowl(288, 13, 511, 200, 0.17),
  ]);
  shell.join(inside.end, outside.start);
  const treads = [], pockets = [];
  for (const side of [-1, 1]) {
    pockets.push(pocket(shell, side));
    treads.push(footrest(shell, side, 186, (i, j) => {
      const z = 96 + i * 2;
      const start = 109 - 15 * ease((z - 221) / 206);
      const x = start + (194 - start) * j / 30;
      const fade = ease(j / 3) * ease((30 - j) / 5);
      return [x, field + 10 * fade * rib(x, z), z];
    }));
  }
  shell.fill(deck.start, [outside.end, ...pockets], false);
  shell.fill(deck.end, [inside.start, ...treads]);
  const body = shell.geometry();
  for (const loop of [deck.end, inside.start, ...treads]) {
    for (const id of loop) body.attributes.normal.setXYZ(id, 0, 1, 0);
  }
  a.part("Pan", body);
  await stamp(a.doc, a.root, body, [0, 250, 73], "top", 34);
  return a.save(file);
}
