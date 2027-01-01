import { writeNanoLarge } from "./nano-large.mjs";
import { writeFlatBack } from "./flat-back.mjs";
import type { CatalogueProduct } from "../../prisma/catalogue";
import { Shell, circle, type Ring } from "./profile.mjs";
import { Ware, plan, solid, shift, stamp, sweep } from "./ceramic.mjs";

const smooth = (v: number) => Math.min(1, Math.max(0, v)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, v)));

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
  const a = new Ware(p.slug, w, d, h, "wall");
  if (p.slug === "flat-back") return writeFlatBack(file, a);
  if (p.slug === "nano-large") return writeNanoLarge(file, a);
  throw new Error("Missing urinal profile for " + p.slug);
}
