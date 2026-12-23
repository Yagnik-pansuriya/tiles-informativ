import type { CatalogueProduct } from "../../prisma/catalogue";
import { Shell, circle, mirror, spline, type Ring } from "./profile.mjs";
import { Ware, plan, solid, blend, stamp, sweep, shift, hollowPedestal } from "./ceramic.mjs";
import { writeEuro } from "./euro.mjs";
import { writeLenz } from "./lenz.mjs";

// Front/rear corner radii as a fraction of the half span, deck and
// lip in mm, foot width ratio and fraction of depth occupied by the floor.
// These profiles follow the individual plan and side views in the catalogue.
type Profile = [number, number, number, number, number, number];
const shapes: Record<string, Profile> = {
  "gen-x": [0.83, 0.83, 0, 11, 0.69, 0.45],
  "mini-taj": [0.95, 0.95, 0, 10, 0.92, 0.51],
  swiften: [0.22, 0.18, 79, 10, 0.86, 0.56],
  sweets: [0.35, 0.16, 81, 11, 0.91, 0.53],
  rado: [0.22, 0.22, 0, 10, 0.99, 0.62],
  rocket: [0.12, 0.12, 0, 9, 1, 0.72],
  joy: [1, 1, 0, 10, 0.81, 0.45],
  inox: [0.65, 0.12, 86, 12, 0.91, 0.5],
  liza: [0.31, 0.13, 82, 11, 0.92, 0.52],
  mega: [0.8, 0.08, 99, 17, 0.48, 0.28],
  spicy: [0.37, 0.08, 91, 13, 0.94, 0.43],
  stefin: [0.89, 0.1, 0, 22, 0.37, 0.29],
  shipla: [0.12, 0.12, 0, 10, 0.35, 0.23],
  sogo: [0.23, 0.11, 0, 11, 0.32, 0.26],
  motto: [1, 1, 0, 15, 0.42, 0.28],
  kia: [0.22, 0.14, 92, 11, 0.91, 0.55],
  icon: [0.78, 0.13, 95, 13, 0.56, 0.41],
  salsa: [0.11, 0.11, 95, 10, 0.68, 0.48],
  fine: [0.94, 0.12, 79, 12, 0.75, 0.34],
};
const corner = (y: number, inset: number, w: number, d: number): Ring => {
  // A circular front runs into two short shoulders and straight wall faces.
  // Keep the end tangents close to the three corners as the spline rounds them.
  const a = w / 2 - inset,
    z = d * 0.604,
    r = d - z - inset;
  return spline(
    mirror([
      [0, y, z + r * 1.026],
      [0.393 * r, y, z + 0.948 * r],
      [0.726 * r, y, z + 0.726 * r],
      [0.948 * r, y, z + 0.393 * r],
      [1.026 * r, y, z],
      [1.008 * r, y, z - r * 0.14],
      [0.987 * r, y, z - r * 0.195],
      [0.945 * a, y, d * 0.555],
      [1.0034 * a, y, d * 0.55],
      [1.0034 * a, y, d * 0.538],
      [0.94 * a, y, d * 0.503 + inset * 0.06],
      [0.065 * a, y, d * 0.035 + inset],
      [0, y, -d * 0.0175 + inset],
    ]),
    true,
    5,
  );
};

export async function writeBasin(file: string, p: CatalogueProduct) {
  if (p.model.kind !== "basin") throw new Error(p.slug);
  const id = p.slug,
    mount = p.model.mount;
  const [w, d, H] = p.mm ?? (id === "rocket" ? [600, 380, 125] : [500, 380, 145]);
  const a = new Ware(id, w, d, H, mount);
  if (id === "euro") return writeEuro(file, a, w, d, H);
  if (id === "lenz") return writeLenz(file, a);
  const [f, r, deck, lip, foot, floor] = shapes[id];
  const pedestal = mount === "pedestal",
    integrated = mount === "integrated";
  const h = pedestal ? (id === "kia" ? 130 : 170) : H,
    y0 = H - h;
  const motto = id === "motto",
    mega = id === "mega",
    shipla = id === "shipla",
    sogo = id === "sogo",
    stefin = id === "stefin";
  const tap = shipla ? [w / 2 - 43, 46] : sogo ? [w / 2 - 42, 41] : motto ? [0, 66] : deck ? [0, deck * 0.49] : null;
  const tapR = ["kia", "icon", "inox"].includes(id) ? 13.5 : 17.5;
  const drainZ = integrated ? d * 0.51 : motto ? d * 0.604 : mega ? d * 0.5 : shipla ? d * 0.54 : (d + deck) * 0.5;
  const drainX = sogo ? 10 : 0;
  const z0 = deck || lip;
  // Mini Taj has short straight runs between semicircular ends in plan.
  const oval = (y: number, rx: number, rz: number): Ring => {
    const ring = circle(0, y, d / 2, rx, rz, 120);
    if (id === "mini-taj") {
      for (const q of ring) {
        const sin = q[0] / rx;
        q[0] = rz * sin + ((rx - rz) * Math.tanh(3.8 * sin)) / Math.tanh(3.8);
      }
    }
    return ring;
  };
  const top = (inset: number, y: number) => {
    if (motto) return corner(y, inset, w, d);
    if (mega) return plan(w - 2 * inset, 10 + inset, d - inset, y, f, r);
    if (id === "joy" || id === "mini-taj") return oval(y, w / 2 - inset, d / 2 - inset);
    return plan(w - 2 * inset, inset, d - inset, y, f, r);
  };
  const inner = (i: number, y: number): Ring => {
    const b = z0 + i,
      fw = d - lip - i,
      width = w - 2 * (lip + i);
    if (motto) return circle(0, y, drainZ, d - drainZ - lip - i, d - drainZ - lip - i, 120);
    if (id === "joy" || id === "mini-taj") return top(lip + i, y);
    if (id === "fine") return circle(0, y, d * 0.585, w * 0.443 - i, d * 0.382 - i, 120);
    if (stefin) return circle(0, y, d * 0.51, w * 0.412 - i, d * 0.414 - i, 120);
    if (shipla || sogo) {
      // Leave room at the right-hand corner for the tap, and the
      // integral ribbed soap shelf on Shipla.
      const offset = shipla ? 76 : 0;
      const ring = shift(plan(width - offset, b, fw, y, f, r), -offset / 2);
      if (sogo) for (const q of ring) q[0] -= Math.max(0, q[0] + 125 - q[2] * 0.68 - w / 2) * 0.92;
      return ring;
    }
    return plan(width, b, fw, y, deck ? Math.min(0.98, f * 1.27) : f, mega ? 0.23 : deck ? 0.33 : r);
  };
  const shell = new Shell();
  const section = (ratio: number, y: number, round = f, back = r) =>
    id === "joy" || id === "mini-taj"
      ? oval(y, (w / 2) * ratio, (d / 2) * ratio)
      : plan(w * ratio, d * (1 - ratio) * 0.5, d * (1 + ratio) * 0.5, y, round, back);
  const base = (y: number, shrink = 0) => section(foot - shrink, y, f, r);
  const outer: Ring[] = [];
  if (integrated) {
    const leg = (y: number, t: number) => plan(w * t, 0, d * t, y, f, r);
    outer.push(
      leg(0, foot + 0.015),
      leg(0, foot + 0.045),
      leg(9, foot + 0.045),
      leg(H * 0.375, foot + 0.052),
      leg(H * 0.64, 0.92),
      leg(H * 0.82, id === "fine" ? 0.954 : 0.985),
    );
  } else if (mega || stefin || shipla || sogo || motto || id === "icon") {
    const stem = (y: number, scale: number) => shift(circle(0, y, drainZ, w * foot * 0.5 * scale, d * foot * 0.45 * scale, 120), drainX);
    outer.push(stem(y0, 0.9), stem(y0, 1), stem(y0 + 6, 1), stem(y0 + h * 0.21, 1.02), stem(y0 + h * 0.25, 1.14));
    if (motto) outer.push(stem(y0 + h * 0.4, 1.66), stem(y0 + h * 0.72, 1.97), top(6, H - 24));
    else if (shipla || sogo) outer.push(section(0.62, y0 + h * 0.46), section(0.91, H - 37), top(0, H - 22));
    else if (mega) outer.push(plan(w * 0.74, 85, d - 46, 49, f, 0.32), plan(w * 0.95, 46, d - 11, 88, f, 0.39), top(1, H - 41));
    else outer.push(section(0.74, y0 + h * 0.29), section(0.94, y0 + h * 0.52), top(1, H - h * 0.24));
  } else {
    outer.push(base(y0, 0.035), base(y0), base(y0 + 8));
    if (id === "gen-x" || id === "mini-taj" || id === "joy") outer.push(section(0.94, y0 + h * 0.23), section(1, y0 + h * 0.63));
    else outer.push(section((1 + foot) / 2, y0 + h * 0.5));
  }
  outer.push(top(0, H - 8), top(0, H), top(2, H));
  const outside = sweep(shell, outer);
  // One continuous graded bowl and bore. The bottom runs all the way
  // around the drain instead of leaving an open rectangular patch.
  const depth = integrated ? (id === "fine" ? 118 : 136) : h * (mega ? 0.64 : stefin ? 0.63 : shipla ? 0.55 : sogo ? 0.56 : 0.76);
  const bottom = H - depth;
  const throat = (radius: number, y: number) => circle(drainX, y, drainZ, radius, radius, 120);
  const floorRing = blend(inner(6, bottom + 9), throat(32, bottom + 9), 1 - floor);
  const bowl: Ring[] = [inner(-1.8, H), inner(0, H), inner(2, H - 6)];
  if (integrated) {
    bowl.push(inner(12, H - depth * 0.27), inner(40, H - depth * 0.69), blend(inner(47, bottom + 11), floorRing, 0.65));
  } else if (shipla || sogo) {
    bowl.push(inner(4, H - 14), blend(inner(4, H - 14), throat(37, bottom), 0.56));
  } else if (mega || stefin || motto || id === "icon" || id === "mini-taj") {
    bowl.push(inner(4, H - depth * 0.29), inner(16, H - depth * 0.57), blend(inner(18, bottom + 11), floorRing, 0.54));
  } else {
    bowl.push(inner(5, H - depth * 0.51), inner(13, bottom + 24), inner(25, bottom + 13));
  }
  bowl.push(
    floorRing,
    throat(41, bottom + 2),
    throat(28, bottom + 1),
    throat(23, bottom),
    throat(22.5, bottom - 5),
    throat(22.5, y0 + 4),
    throat(23, y0),
    throat(28, y0),
  );
  const inside = sweep(shell, bowl, ([x, y, z]) => {
    const rim = Math.min(1, Math.max(0, (H - y) / depth));
    const inBore = Math.min(1, Math.max(0, (bottom + 2 - y) / 13));
    const edge = Math.exp(-(((Math.hypot(x - drainX, z - drainZ) - 24) / 6) ** 2));
    return (1 - 0.12 * rim - 0.18 * edge) * (1 - 0.96 * inBore);
  });
  const holes = [inside.start];
  if (tap) {
    const rows = [
      [tapR + 3, H],
      [tapR, H],
      [tapR, H - 4],
      [tapR, H - 20],
      [tapR - 0.5, H - 23],
    ].map(([rr, y]) => circle(tap[0], y, tap[1], rr, rr, 60));
    const bore = sweep(shell, rows, ([, y]) => Math.max(0.012, 1 - (H - y) / 15));
    holes.push(bore.start);
    shell.fill(bore.end);
  }
  shell.fill(outside.end, holes);
  shell.fill(outside.start, [inside.end], false);
  const g = shell.geometry();
  a.part("Glazed_Basin", g).setExtras({ waste_mm: [drainX, drainZ] });
  if (pedestal) {
    const leg = (y: number, scale: number) => plan(177 * scale, drainZ - 143 * scale, drainZ + 54 * scale, y, id === "kia" ? 0.29 : 0.54, 0.12);
    a.part(
      "Pedestal",
      hollowPedestal(
        [leg(0, 0.95), leg(0, 1), leg(7, 1), leg(y0 * 0.7, 0.98), leg(y0 - 30, 0.98), leg(y0 + 1, 1.03), leg(y0 + 1, 0.92)],
        drainZ,
      ),
    );
  }
  if (shipla) {
    for (let j = 0; j < 3; j++) {
      const z = 102 + j * 34;
      const rib = (width: number, depth: number, y: number) => shift(plan(width, z - depth / 2, z + depth / 2, y, 0.9), w / 2 - 49);
      a.part("Soap_Rib_" + j, solid([rib(67, 27, H - 1), rib(64, 24, H + 1), rib(50, 12, H + 7), rib(39, 6, H + 7)]));
    }
  }
  if (mega) {
    // Rear view in image 63. The wall face rolls under the lip and
    // returns towards the bowl in two feet with an arch between them.
    const rail = new Shell();
    const face = (depth: number, bevel: number) => {
      const x = w / 2 - bevel;
      return spline(
        mirror([
          [0, depth, H - bevel],
          [x - 16, depth, H - bevel],
          [x, depth, H - bevel],
          [x, depth, H - 13],
          [x - 5, depth, H - 69],
          [x - 8, depth, H - 72],
          [x - 47, depth, H - 72],
          [x - 48, depth, H - 104 + bevel],
          [x - 56, depth, H - 110 + bevel],
          [x - 91, depth, H - 110 + bevel],
          [x - 94, depth, H - 78],
          [x - 137, depth, H - 55],
          [0, depth, H - 55],
        ]),
        true,
        5,
      );
    };
    const frame = sweep(rail, [face(-28, 7), face(-27, 0), face(-5, 0), face(0, 0), face(0, 5)]);
    const ports = [
      [-84, 33, 11],
      [84, 33, 11],
      [201, 24, 7],
    ].map(([x, drop, rx]) => {
      const hole = sweep(
        rail,
        [
          [0, 2],
          [0, 0],
          [-3, 0],
          [-7, 0],
          [-8, -1],
        ].map(([t, i]) => circle(x, t, H - drop, rx + i, 6 + i, 48)),
        ([, t]) => Math.max(0.012, 1 + t / 5),
      );
      rail.fill(hole.end);
      return hole.start;
    });
    rail.fill(frame.end, ports);
    rail.fill(frame.start, [], false);
    a.part("Back_Rail", rail.geometry().rotateX(-Math.PI / 2));
  }
  if (deck) await stamp(a.doc, a.root, g, [-w * 0.235, H, deck * 0.47], "top", 39);
  else if (motto) await stamp(a.doc, a.root, g, [0, H - 19, d], "front", 36);
  else await stamp(a.doc, a.root, g, [0, H - (shipla || sogo ? 12 : 22), d], "front", shipla ? 32 : 42);
  return a.save(file);
}
