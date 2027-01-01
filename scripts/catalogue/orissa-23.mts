import { type Ware, blend, plan, shift, solid, stamp, sweep } from "./ceramic.mjs";
import { Shell, circle, type Ring } from "./profile.mjs";

// Drawing dimensions in mm. DOCX 24 and 3 show nearly level ribs and
// long recessed pockets. The bore and internal sections are estimates.
export async function writeOrissa23(file: string, a: Ware) {
  const { width, depth, height } = a;
  const base = height - 55;
  const pitch = 34;
  const first = 139;
  const treadX = 164;
  const shell = new Shell();
  const outlet = (r: number, y: number) => circle(0, y, 137, r, r, 120);
  const bowl = (w: number, back: number, front: number, y: number): Ring =>
    circle(0, y, 0, 1, 1, 120).map(([u, h, v]) => {
      // Extend the circular ends into a straight run, narrowing towards the toe.
      const arc = Math.min(w, front - back);
      const run = (front - back - arc) * Math.tanh(3 * v) / Math.tanh(3);
      const z = (back + front + arc * v + run) / 2;
      return [w * u * (1 - 0.09 * (z - back) / (front - back)) / 2, h, z];
    });
  const edge = (inset: number, y: number) => plan(width - 2 * inset, inset, depth - inset, y, 0.064);

  // The underside in DOCX 3 flares around the spigot and carries a broad,
  // nearly square toe right up to the apron. Keep the glazed opening separate.
  const casting = (w: number, back: number, front: number, y: number, square: number) =>
    blend(bowl(w, back, front, y), plan(w, back, front, y, 0.22, 0.64), square)
      .map(([x, h, z]): [number, number, number] =>
        [x * (1 - 0.11 * square * Math.max(0, (z - 275) / 310)), h, z]);
  const outside = sweep(shell, [
    outlet(47, 0), outlet(50, 0), outlet(50, 4), outlet(50, 19),
    outlet(54, 37), outlet(65, 56), bowl(153, 71, 216, 71),
    bowl(185, 63, 246, 82), bowl(211, 57, 320, 88),
    casting(228, 53, 447, 96, 0.12), casting(253, 50, 527, 111, 0.32),
    casting(273, 47, 561, 141, 0.54), casting(286, 44, 579, 177, 0.77),
    casting(291, 42, 582, 208, 0.91), casting(295, 40, 582, 218, 0.93),
    casting(301, 36, 583, 220, 0.94),
  ]);
  const deck = sweep(shell, [
    edge(6, base), edge(0, base), edge(0, base + 5), edge(0, height - 6),
    edge(2, height - 1), edge(7, height), edge(12, height),
    edge(19, height - 10), edge(29, height - 10),
  ]);
  const inside = sweep(shell, [
    bowl(235, 65, 525, 265), bowl(218, 75, 515, 265),
    bowl(199, 95, 495, 254), bowl(199, 95, 495, 243),
    bowl(199, 95, 495, 233), bowl(202, 82, 504, 222),
    bowl(213, 67, 514, 198), bowl(198, 63, 496, 157),
    bowl(170, 65, 453, 132), bowl(133, 72, 364, 120),
    bowl(114, 80, 239, 112), outlet(46, 105), outlet(41, 98),
    outlet(41, 87), outlet(41, 6), outlet(42, 0), outlet(46, 0),
  ], ([, y]) => 0.08 + 0.92 * Math.min(1, y / 210));
  shell.join(inside.end, outside.start);
  shell.fill(deck.end, [inside.start]);

  const pockets = [];
  for (const side of [-1, 1]) {
    // Sample both long walls at the same stations so the underside of each
    // tread can continue across the pocket without a flat triangulated cap.
    const stations = Array.from({ length: 101 }, (_, i) => 95 + 4 * i);
    const recess = (i: number, y: number, relief = 0): Ring => {
      const back = 29 + i, front = depth - 38 - i;
      const point = (sign: number, z: number, inset = 0): [number, number, number] => {
        const flare = 11 * Math.min(1, ((z - 270) / 215) ** 2);
        const x = side * (184 - flare / 2) + sign * (32 + flare / 2 - i - inset);
        const row = (z - first) / pitch;
        const wave = row >= -0.5 && row <= 9.5 ? Math.cos(row * Math.PI) ** 2 : 0;
        return [x, y + relief * wave, z];
      };
      const wall = (sign: number) => [
        point(sign, back, 16), point(sign, back + 2, 7), point(sign, back + 7, 2),
        point(sign, back + 16), ...stations.map(z => point(sign, z)),
        point(sign, front - 16), point(sign, front - 7, 2), point(sign, front - 2, 7),
        point(sign, front, 16),
      ];
      return [...wall(1), ...wall(-1).reverse()];
    };
    const pocket = sweep(shell, [
      recess(0, base), recess(4, base), recess(7, base + 5), recess(9, base + 22),
      recess(10, base + 28, 1), recess(14, base + 31, 3), recess(16, base + 31, 3),
    ], ([, y]) => 1 - (y - base) / 92);
    const rim = pocket.end;
    for (let j = 1; j < rim.length / 2; j++) {
      shell.fill([rim[j - 1], rim[j], rim.at(-1 - j)!, rim.at(-j)!], [], false);
    }
    pockets.push(pocket.start);

    for (let i = 0; i < 10; i++) {
      const rib = (inset: number, half: number, y: number) =>
        shift(plan(113 - 2 * inset, -half, half, y, 0.21, 0.21, 3),
          side * treadX, 0, first + pitch * i);
      a.part("Tread_" + (side > 0 ? "R" : "L") + "_" + (i + 1), solid([
        rib(0, pitch / 2 - 1, height - 11), rib(1, pitch / 2 - 2, height - 10), rib(4, 11, height - 5),
        rib(8, 8, height), rib(13, 4, height),
      ]));
    }
  }
  shell.fill(deck.start, [outside.end, ...pockets], false);
  const body = shell.geometry();
  a.part("Pan", body);
  await stamp(a.doc, a.root, body, [0, height - 10, 79], "top", 45);
  return a.save(file);
}
