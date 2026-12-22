import type { CatalogueProduct } from "../../prisma/catalogue";
import { Shell, circle, type Ring } from "./profile.mjs";
import { Ware, plan, solid, shift, stamp, sweep, sleeve } from "./ceramic.mjs";

const smooth = (v: number) => Math.min(1, Math.max(0, v)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, v)));

// The ceramic section goes from the bottom of the socket around the hull,
// over the rim and back down inside the waste. There is no cap across the bore.
function vessel(rows: Ring[], shade: (y: number) => number) {
  const s = new Shell();
  const { start, end } = sweep(s, rows, ([, y]) => shade(y), 4);
  s.join(end, start);
  return s.geometry();
}

export async function writePan(file: string, p: CatalogueProduct) {
  const [d, w, h] = p.mm!;
  const a = new Ware(p.slug, w, d, h, "floor");
  const city = p.slug === "city-pan-20",
    long = p.slug === "orissa-pan-23";
  const deck = h - 10,
    top = deck - 31;
  const opening = long ? 208 : city ? 194 : 187;
  const bore = d * (city ? 0.225 : 0.257);
  const cross = (r: number, y: number) => circle(0, y, bore, r, r, 120);
  const well = (width: number, back: number, front: number, y: number): Ring => {
    const r = width / 2,
      span = front - back;
    return Array.from({ length: 120 }, (_, i) => {
      const t = (i * Math.PI) / 60,
        cs = Math.cos(t),
        sn = Math.sin(t);
      const ratio = Math.min(1, span / width);
      return [
        r * sn * (1 - 0.09 * cs),
        y,
        (back + front) / 2 + r * ratio * cs + ((span - width * ratio) * 0.5 * Math.tanh(2.9 * cs)) / Math.tanh(2.9),
      ];
    });
  };
  const outside = (i: number, y: number) => plan(w - 2 * i, i, d - i, y, city ? 0.04 : 0.069, city ? 0.04 : 0.069);
  const tank: Ring[] = [
    cross(44, 0),
    cross(53, 0),
    cross(54, 6),
    cross(54, 26),
    well(146, bore - 68, bore + 115, 38),
    well(opening + 14, d * 0.105, d * 0.83, h * 0.34),
    well(opening + 38, d * 0.064, d * 0.95, h * 0.59),
    well(opening + 50, 21, d - 13, top - 13),
    well(opening + 51, 15, d - 10, top),
    outside(7, top),
    outside(0, top),
    outside(0, top + 8),
    outside(0, deck - 7),
    outside(0, deck),
    outside(8, deck),
    well(opening + 23, d * 0.121, d * 0.916, deck),
    well(opening + 5, d * 0.13, d * 0.905, deck),
    well(opening, d * 0.135, d * 0.895, deck - 5),
    well(opening - 5, d * 0.14, d * 0.89, deck - 15),
    well(opening - 7, d * 0.15, d * 0.88, deck - 21),
    well(opening - 2, d * 0.147, d * 0.88, deck - 27),
    well(opening - 6, d * 0.144, d * 0.862, deck - 44),
    well(opening - 25, d * 0.151, d * 0.835, h * 0.62),
    well(opening - 39, d * 0.161, d * 0.8, h * 0.53),
    well(131, bore - 59, d * 0.688, h * 0.48),
    well(110, bore - 53, bore + 111, h * 0.438),
    cross(49, h * 0.412),
    cross(42, h * 0.395),
    cross(41, h * 0.34),
    cross(41, 5),
    cross(42, 0),
  ];
  // Recessed pockets under the two footrests return into the underside.
  const shell = new Shell(),
    outer = sweep(shell, tank.slice(0, 9)),
    inner = sweep(shell, tank.slice(9), ([, y]) => 0.08 + 0.92 * smooth(y / (h * 0.54)));
  shell.join(inner.end, outer.start);
  const pockets = [];
  for (const side of [-1, 1]) {
    const span = w / 2 - opening / 2 - 60,
      x = side * (w / 2 - span / 2 - 18);
    const under = (offset: number, y: number) => shift(plan(span - 2 * offset, 38 + offset, d - 39 - offset, y, 0.5, 0.47), x);
    const pocket = sweep(
      shell,
      [under(-3, top), under(0, top), under(2, top + 7), under(4, top + 20), under(9, top + 21)].map((loop) => loop.reverse()),
      ([, y]) => 1 - 0.28 * smooth((y - top) / 21),
    );
    pockets.push(pocket.start);
    shell.fill(pocket.end, [], false);
    const count = long ? 10 : city ? 9 : 11;
    for (let i = 0; i < count; i++) {
      const z = d * ((long ? 0.245 : 0.247) + ((long ? 0.535 : 0.56) * i) / (count - 1));
      const length = (w - opening) * 0.5 - 24;
      const rib = (k: number, width: number, y: number) =>
        circle(0, y, 0, (length * k) / 2, width / 2, 48).map(([u, Y, v]): [number, number, number] => [
          side * ((w + opening) * 0.25) + u,
          Y,
          z + v - side * u * (long ? 0.025 : city ? 0.135 : 0.206),
        ]);
      a.part(
        "Tread_" + (side === 1 ? "R" : "L") + "_" + (i + 1),
        solid([rib(0.92, 22, deck - 1), rib(0.994, 24, deck), rib(0.93, 20, deck + 4), rib(0.85, 13, h), rib(0.66, 8, h)]),
      );
    }
  }
  shell.fill(inner.start, [outer.end, ...pockets], false);
  const body = shell.geometry();
  a.part("Pan", body);
  await stamp(a.doc, a.root, body, [0, deck, d * 0.069], "top", 50);
  return a.save(file);
}

export async function writeUrinal(file: string, p: CatalogueProduct) {
  const [w, d, h] = p.mm!;
  const flat = p.slug === "flat-back";
  const a = new Ware(p.slug, w, d, h, "wall");
  const drain = flat ? d * 0.4 : d * 0.46;
  const floor = flat ? 63 : 72;
  const cross = (r: number, y: number) => circle(0, y, drain, r, r, 120);
  const section = (width: number, back: number, front: number, y: number) =>
    flat ? circle(0, y, (back + front) / 2, width / 2, (front - back) / 2, 120) : plan(width, back, front, y, 0.98, 0.93);
  // The front scoop turns down continuously as it meets the two tall wings.
  const lip = (inset: number, drop: number): Ring => {
    const row = section(w - 2 * inset, inset, d - inset, 0);
    for (const v of row) {
      const z = v[2] / d;
      const t = flat ? 0.68 * z + 0.32 * smooth(z) + 0.145 * Math.sin(Math.PI * z) ** 2 : smooth((z - 0.33) / 0.58);
      v[1] = (h - (flat ? 36 : 0)) * (1 - t) + (flat ? 104 : 106) * t - drop - (flat ? 0 : 88) * Math.abs(v[0] / (w * 0.5)) ** 2.8 * (1 - t);
      v[0] *= 1 - (flat ? 0.12 : 0.22) * t;
    }
    // Preserve the specified width after rolling the lip towards the nose.
    const span = Math.max(...row.map(([x]) => x));
    for (const v of row) v[0] *= (w / 2 - inset) / span;
    return row;
  };
  const basin = vessel(
    [
      cross(29, 0),
      cross(39, 0),
      cross(39, 16),
      section(w * 0.56, 14, d * 0.7, 20),
      section(w * 0.75, 5, d * 0.86, 33),
      section(w * 0.8, 0, d * 0.97, 61),
      lip(2, 24),
      lip(0, 8),
      lip(0, 2),
      lip(6, 0),
      lip(flat ? 24 : 12, 0),
      lip(flat ? 30 : 19, 5),
      lip(flat ? 31 : 22, 19),
      lip(flat ? 32 : 21, 32),
      section(w * 0.68, 37, d * 0.787, floor + 14),
      section(w * 0.58, 49, d * 0.69, floor + 5),
      cross(49, floor + 1),
      cross(26, floor),
      cross(22.5, floor - 3),
      cross(22.5, 5),
      cross(23, 0),
    ],
    (y) => 0.04 + 0.96 * smooth(y / (floor + 27)),
  );
  a.part("Urinal", basin);
  if (flat) {
    a.part(
      "Inlet_Collar",
      sleeve(
        [
          [13, h - 72],
          [24, h - 72],
          [24, h - 4],
          [22, h],
          [14, h],
          [12.5, h - 4],
          [12.5, h - 22, 0.05],
          [13, h - 43, 0.025],
        ],
        0,
        25,
      ),
    );
    const strainer = new Shell();
    const deck = strainer.ring(circle(0, floor - 2, drain, 23));
    const holes = [
      [0, 0],
      [0, 13],
      [0, -13],
      [11, 6.5],
      [-11, 6.5],
      [11, -6.5],
      [-11, -6.5],
    ].map(([x, z]) => {
      const top = strainer.ring(circle(x, floor - 2, drain + z, 3.6, 3.6, 20));
      const bottom = strainer.ring(circle(x, floor - 8, drain + z, 3.4, 3.4, 20), 0.04);
      strainer.join(top, bottom);
      return { top, bottom };
    });
    const bottom = strainer.ring(circle(0, floor - 8, drain, 23));
    strainer.join(bottom, deck);
    strainer.fill(
      deck,
      holes.map((h) => h.top),
    );
    strainer.fill(
      bottom,
      holes.map((h) => h.bottom),
      false,
    );
    a.part("Strainer", strainer.geometry());
  }
  await stamp(a.doc, a.root, basin, [0, h - (flat ? 82 : 51), d * 0.15], "front", 41);
  return a.save(file);
}
