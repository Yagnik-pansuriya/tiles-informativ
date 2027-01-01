import type { CatalogueProduct } from "../../prisma/catalogue";
import { BufferGeometry, Color, Ray, CylinderGeometry, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh/src/index.js";
import type { Node } from "@gltf-transform/core";
import { Shell, circle, type Ring } from "./profile.mjs";
import { Ware, plan, solid, sweep, stamp, disk, roundRect, sleeve, hollowPedestal, tapSocket } from "./ceramic.mjs";
import { writeWallHung } from "./wall-hung.mjs";
import { baby as child, babyBody } from "./baby-one-piece.mjs";
import { onePieceProfiles, wallHungSeats, writeOnePiece } from "./one-piece.mjs";

// Seat elevation, cistern depth, front radius, foot width, rear and nose
// setbacks, waist elevation, band thickness. Plan radii are half-span ratios.
type Profile = [number, number, number, number, number, number, number, number];
const profiles: Record<string, Profile> = {
  "baby-one-piece": [child.rim, 128, 0.97, 0.49, 71, 74, 145, 42],
  "orbit-set": [369, 146, 0.97, 0.78, 62, 63, 123, 12],
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

function assembly(a: Ware, root: Node, p: CatalogueProduct, w: number, d: number) {
  const id = p.slug;
  const [rim, tank, radius] = profiles[id];
  const baby = id === "baby-one-piece";
  const colour = p.modelColor;
  const china = colour ? a.glaze("Ceramic_Body", colour) : a.china;
  const accent = a.glaze("Accent_Line", p.modelColor2 ?? "#252525", 0.22);
  const plastic = a.glaze("Seat_Colour", colour ?? "#f6f6f4", 0.29);
  const scale = baby ? 0.78 : 1;
  const hinge = baby ? child.axle + 6 * scale : tank + 50;
  const nose = d - 6;
  const depth = nose - hinge;
  const opening = baby ? child.front - child.back : Math.min(340 * scale, depth * 0.76);
  const front = baby ? child.front : nose - 39 * scale;
  const back = front - opening;
  const innerW = baby ? child.width : w * (radius > 0.8 ? 0.69 : 0.705);
  return {
    id,
    root,
    a,
    baby,
    china,
    accent,
    plastic,
    w,
    d,
    rim,
    tank,
    radius,
    hinge,
    scale,
    nose,
    depth,
    opening,
    front,
    back,
    innerW,
  };
}
type Assembly = ReturnType<typeof assembly>;

function exterior(c: Assembly) {
  const { w, d, id, rim, radius } = c;
  const [, , , foot, rear, inset, waist, band] = profiles[id];
  const side = (y: number, width: number, back: number, tip: number) => plan(width * w, back, d - tip, y, radius, 0.14);
  const last = rim - band,
    rows: Ring[] = [];
  rows.push(side(0, foot - 0.025, rear + 4, inset + 6), side(0, foot, rear, inset), side(12, foot, rear, inset));
  rows.push(
    side(waist * 0.66, foot, rear, inset + 1),
    side(waist, foot, rear, inset),
    side(waist + (last - waist) * 0.46, foot + (1 - foot) * 0.32, rear * 0.68, inset * 0.66),
    side(last - 28, 0.958, 6, 17),
    side(last - 7, 0.988, 0, 3),
  );
  if (band > 12) rows.push(side(last - 3, 0.992, 0, 2), side(last, 1, 0, 0));
  rows.push(side(rim - 8, 1, 0, 0), side(rim, 1, 0, 0), side(rim, 0.975, 3, 4));
  return rows;
}

function ceramicBody(c: Assembly) {
  const { a, root, china, innerW, radius, rim, scale, front, back } = c;
  const shell = new Shell();
  const outer = sweep(shell, exterior(c));
  const cy = rim - 232 * scale;
  const drain = back + (front - back) * 0.33;
  const bowl = (i: number, h: number) => plan(innerW - i * 2, back + i, front - i, h, Math.max(0.62, radius), 0.66);
  const throat = (rx: number, rz: number, y: number) => circle(0, y, drain, rx * scale, rz * scale, 120);
  const inner = sweep(
    shell,
    [
      bowl(-6, rim),
      bowl(0, rim),
      bowl(2, rim - 5),
      bowl(3, rim - 19),
      bowl(0, rim - 23),
      bowl(-4, rim - 26),
      bowl(-3, rim - 40),
      bowl(10 * scale, rim - 73 * scale),
      bowl(32 * scale, rim - 98 * scale),
      throat(76, 96, rim - 128 * scale),
      throat(58, 72, cy + 83 * scale),
      throat(47, 60, cy + 60 * scale),
      throat(42, 52, cy + 14 * scale),
      throat(39, 46, cy),
      throat(32, 40, cy),
    ],
    ([, y]) => 0.026 + 0.974 * smooth((y - cy) / (rim - cy)),
  );
  shell.fill(outer.end, [inner.start]);
  shell.fill(inner.end);
  {
    const z = 220;
    const bore = sweep(
      shell,
      [55, 50, 50, 48, 44].map((r, i) => circle(0, [0, 0, 5, 39, 41][i], z, r * scale).reverse()),
      ([, y]) => 0.015 + 0.64 * smooth(1 - y / 30),
    );
    shell.fill(outer.start, [bore.start], false);
    shell.fill(bore.end, [], false);
  }
  const g = shell.geometry();
  a.part("Ceramic_Body", g, china, root);
  const water = a.glaze("Water", "#a3d5df", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.41, 0.69, 0.76, 0.46]);
  a.part(
    "Water",
    disk(53 * scale, 1, 0, cy + 66 * scale, drain)
      .scale(1, 1, 1.23)
      .translate(0, 0, -0.23 * drain),
    water,
    root,
  );
  return g;
}

function seat(c: Assembly) {
  const { a, root, plastic, w, rim, scale: s, nose, hinge, back, front, radius, innerW, baby } = c;
  const base = a.group("Seat_Assembly", 0, 0, 0, root);
  const axle = hinge - 6 * s;
  const pivot = a.group("Lid_Pivot", 0, rim + 30 * s, axle, base);
  const gap = 4;
  const outline = (i: number, h: number) => {
    const row = plan(w - 13 - 2 * i, hinge + 3 * s + i, nose - i, rim + (h === 4 ? gap : h * s), radius, 0.22);
    if (baby) {
      for (const p of row) {
        p[0] *= 1 - 0.16 * smooth((330 - p[2]) / 155);
        // Deep, softly bevelled cover above the thin seat.
        p[1] += Math.max(0, h - 23) * 0.75;
      }
    }
    return row;
  };
  const inner = (i: number, h: number) => plan(innerW - 2 * i, back + i, front - i, rim + (h === 4 ? gap : h * s), Math.max(0.62, radius), 0.68);
  const ring = new Shell();
  const outside = sweep(ring, [outline(6, 4), outline(2, 4), outline(1, 8), outline(1, 15), outline(2, 19), outline(6, 19)]);
  const inside = sweep(ring, [inner(-4, 19), inner(1, 19), inner(3, 16), inner(3, 7), inner(2, 4), inner(-4, 4)]);
  ring.fill(outside.end, [inside.start]);
  ring.fill(outside.start, [inside.end], false);
  a.part("Seat_Ring", ring.geometry(), plastic, base);
  const lid = solid([
    outline(68, 23),
    outline(45, 23),
    outline(28, 23),
    outline(17, 23),
    outline(5, 23),
    outline(0, 23),
    outline(-1, 26),
    outline(-1, 31),
    outline(0, 35),
    outline(7, 36),
    outline(18, 36),
    outline(28, 36),
    outline(45, 36),
    outline(68, 36),
  ]);
  // The back edge is raised. Bend the complete cap and underside, including
  // interior vertices, to avoid triangulating a non-planar polygon.
  {
    const pos = lid.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + (baby ? 6 : 22) * s * smooth(1 - (pos.getZ(i) - hinge) / 66));
    lid.computeVertexNormals();
  }
  a.part("Lid", lid.translate(0, -rim - 30 * s, -axle), plastic, pivot);
  a.part("Hinge_Barrel", new CylinderGeometry(7.5 * s, 7.5 * s, w * 0.52, 48).rotateZ(Math.PI / 2), plastic, pivot);
  for (const side of [-1, 1]) {
    const x = side * (baby ? child.fixing : w * 0.226);
    a.part("Seat_Post", disk(8 * s, 29 * s, x, rim + 14.5 * s, axle), plastic, base);
    // A pair of straps turns with the cover and bridges the raised rear edge.
    const arm = (y: number, rear: number, tip: number) => plan(24 * s, rear * s, tip * s, y * s, 0.39);
    const lift = baby ? 5 : 14;
    const strap = solid([arm(-4, -3, 4), arm(-4, -4, 7), arm(1, -5, 15), arm(lift, 6, 26), arm(lift + 4, 11, 25), arm(lift + 5, 14, 22)]);
    a.part("Lid_Strap", strap.translate(side * w * 0.116, 0, 0), plastic, pivot);
    for (const z of [back + (front - back) * 0.24, back + (front - back) * 0.73]) {
      a.part("Seat_Buffer", disk(7 * s, gap, side * w * (baby ? 0.385 : 0.413), rim + gap / 2, z), a.glaze("Rubber", "#bab9b7", 0.62), base);
    }
  }
  a.animate(pivot, baby ? 93 : 92);
}

function flushButtons(a: Ware, b: Node, height: number, z: number, r: number) {
  a.part(
    "Flush_Bezel",
    sleeve(
      [
        [r - 4, height - 0.7],
        [r - 1, height - 0.7],
        [r, height + 1],
        [r - 1, height + 4],
        [r - 3, height + 4],
        [r - 4, height + 3],
      ],
      0,
      z,
    ),
    a.chrome,
    b,
  );
  a.part("Button_Recess", disk(r - 3, 1, 0, height + 0.5, z), a.dark, b);
  for (const sign of [1, -1]) {
    const half = (radius: number, y: number): Ring =>
      Array.from({ length: 41 }, (_, i) => {
        const t = (i * Math.PI) / 40;
        return [sign * radius * Math.sin(t), y, sign * radius * Math.cos(t)];
      });
    const g = solid([half(r - 5.5, -1.15), half(r - 5, -1.15), half(r - 5, 1.15), half(r - 5.5, 1.15)]);
    a.part(sign === 1 ? "Full_Flush" : "Half_Flush", g.translate(sign * 0.55, height + 2, z), a.chrome, b);
  }
}

async function cistern(c: Assembly, height: number) {
  const { a, root, tank, w, rim, china } = c;
  const b = a.group("Cistern", 0, 0, 0, root);
  const bevel = 0.28;
  const tw = w * 0.972;
  const cap = height - 24;
  const row = (y: number, front: number, width: number, i = 0) => plan(tw * width - 2 * i, i, front - i, y, bevel, bevel);
  const lip = tank - 5;
  const rows = [
    row(rim - 5, tank + 22, 1),
    row(rim - 5, tank + 27, 1),
    row(rim + 1, tank + 13, 1),
    row(rim + 9, tank + 3, 1),
    row(rim + 26, tank, 1),
    row(cap - 21, lip, 0.992),
    row(cap - 4, lip, 0.992),
    row(cap, lip, 0.99),
    row(cap, lip, 0.99, 3),
  ];
  const body = solid(rows);
  a.part("Cistern_Body", body, china, b);
  a.part("Cistern_Lid", roundRect(tw, 0, lip, cap + 1, height - cap - 1, bevel, bevel, 6), china, b);
  flushButtons(a, b, height, lip / 2, 25);
  await stamp(a.doc, b, body, [0, height - 60, lip], "front", 48, !!c.a.root.getExtras().colors);
  return body;
}

// The tank and post turn left. The other inlays wrap around the right side.
// Cast from outside so the strip follows both the taper and the corners.
function gild(c: Assembly, geo: BufferGeometry, lo: number, hi: number, centreZ: number, turn: number, width: number, integrated = false) {
  const tree = new MeshBVH(geo.clone());
  const shell = new Shell();
  const sign = Math.sign(turn);
  // The integrated basin has a bowed stem and a rising return. The other
  // four stems are straight in front elevation (DOCX 71).
  const radius = integrated ? 19 : 14;
  const stem = (y: number) => {
    const t = (y - lo) / (hi - lo);
    return integrated ? -8 * (1 - t) ** 6 - 43 * t ** 2.45 : 0;
  };
  const skin = (angle: number, y: number) => {
    const dir = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const origin = new Vector3(0, y, centreZ).addScaledVector(dir, 900);
    const hit = tree.raycastFirst(new Ray(origin, dir.clone().negate()));
    if (!hit) throw new Error("Orbit inlay missed ceramic at " + y);
    return hit.point.addScaledVector(dir, 0.55);
  };
  let previous: number[] = [];
  function strip(x: number, y: number, bend: number, angle?: number) {
    const distance = skin(0, y).z - centreZ;
    const row = Array.from({ length: 5 }, (_, i) => {
      // The gold narrows towards the ends and broadens at the elbow.
      const taper = 0.55 + 0.75 * (angle !== undefined ? 1 - angle / turn : (y - lo) / (hi - lo));
      const offset = width * taper * (i / 4 - 0.5);
      const a = angle ?? Math.atan((stem(y) + sign * x + offset * Math.cos(bend)) / distance);
      const p = skin(a, y - sign * offset * Math.sin(bend));
      return shell.vertex([p.x, p.y, p.z], 1);
    });
    if (previous.length) {
      for (let i = 1; i < row.length; i++) {
        shell.indices.push(previous[i - 1], previous[i], row[i], previous[i - 1], row[i], row[i - 1]);
      }
    }
    previous = row;
  }
  const count = Math.ceil((hi - radius - lo) / 3);
  for (let i = 0; i <= count; i++) strip(0, lo + (hi - radius - lo) * i / count, 0);
  for (let i = 1; i <= 20; i++) {
    const a = i * Math.PI / 40;
    strip(radius * (1 - Math.cos(a)), hi - radius * (1 - Math.sin(a)), a);
  }
  const start = Math.atan((stem(hi) + sign * radius) / (skin(0, hi).z - centreZ));
  for (let i = 1; i <= 240; i++) {
    const t = i / 240;
    const rise = integrated ? 55 * t ** 2 * (2 - t) : 0;
    strip(0, hi + rise, Math.PI / 2, start + (turn - start) * t);
  }
  c.a.part("Gold_Inlay", shell.geometry(), c.accent, c.root);
}

async function orbitBasin(c: Assembly, tall: boolean) {
  const { a, china } = c;
  const root = a.group(tall ? "Monolith" : "Pedestal_Basin", tall ? 745 : -745, 0, 110);
  const w = tall ? 446 : 504,
    d = tall ? 384 : 410,
    h = tall ? 850 : 845;
  const y = tall ? 0 : 684;
  const row = (scale: number, height: number) => plan(w * scale, 0, d * (0.32 + 0.68 * scale), height, tall ? 0.29 : 0.83, 0.2);
  const shell = new Shell();
  const outer = sweep(shell, [
    row(0.62, y),
    row(0.69, y),
    row(0.69, y + 6),
    row(tall ? 0.73 : 0.84, tall ? 425 : 709),
    row(tall ? 0.86 : 0.96, h - 98),
    row(1, h - 30),
    row(1, h),
    row(0.977, h),
  ]);
  const b = (i: number, height: number) => plan(w - 36 - i * 2, 87 + i, d - 19 - i, height, tall ? 0.36 : 0.98, 0.38);
  const center = (d + 70) / 2;
  const inside = sweep(
    shell,
    [
      b(-4, h),
      b(0, h),
      b(4, h - 27),
      b(13, h - 74),
      b(43, h - 108),
      ...[
        [55, h - 116],
        [25, h - 119],
        [22.5, h - 123],
        [22.5, y + 6],
        [22.5, y + 1],
        [22.5, y],
        [23, y],
        [27, y],
      ].map(([r, Y]) => circle(0, Y, center, r, r, 120)),
    ],
    ([, Y]) => 0.05 + 0.95 * smooth((Y - h + 141) / 29),
  );
  const tap = 42;
  const bore = tapSocket(shell, tap, h, 17.5, y);
  shell.fill(outer.end, [inside.start, bore.start]);
  shell.fill(outer.start, [inside.end, bore.end], false);
  const geo = shell.geometry();
  a.part("Orbit_Basin", geo, china, root).setExtras({ waste_mm: [0, center], tap_mm: [0, tap] });
  const part = { ...c, root };
  if (tall) gild(part, geo, 34, 704, d / 2, 2.02, 15, true);
  else gild(part, geo, y + 22, h - 53, d / 2, 1.94, 12);
  if (!tall) {
    const row = (height: number, i: number) => plan(178 - 2 * i, 99 + i, 294 - i, height, 0.46, 0.24);
    const post = hollowPedestal([row(0, 7), row(0, 0), row(7, 0), row(y - 5, 0), row(y, 0), row(y, 7)], center);
    a.part("Pedestal", post, china, root);
    gild(part, post, 36, 547, 198, -1.35, 12);
  }
  await stamp(a.doc, root, geo, [-100, h, 44], "top", 42, true);
}

function hasWallHungProfile(slug: string): slug is keyof typeof wallHungSeats {
  return Object.hasOwn(wallHungSeats, slug);
}

function hasOnePieceProfile(slug: string): slug is keyof typeof onePieceProfiles {
  return Object.hasOwn(onePieceProfiles, slug);
}

export async function writeClosetModel(file: string, p: CatalogueProduct) {
  const set = p.model.kind === "set",
    wall = p.model.kind === "wallhung";
  // Afon and Sendy have catalogue cutouts but no dimensioned drawings.
  const [d, w, h] = p.mm ?? (set ? [675, 370, 740] : p.slug === "afon" ? [520, 380, 300] : [520, 360, 360]);
  const a = new Ware(p.slug, w, d, h, wall ? "wall" : "floor");
  if (wall) {
    if (!hasWallHungProfile(p.slug)) throw new Error("Missing wall-hung profile for " + p.slug);
    return writeWallHung(file, a, p.slug);
  }
  if (p.colours) {
    const defaultColor = p.colours.findIndex((col) => p.slug === "onix" ? col.name === "Black" : col.hex === p.modelColor);
    a.root.setExtras({ ...a.root.getExtras(), colors: p.colours, defaultColor });
    if (p.slug === "onix" || p.slug === "opal" || p.slug === "opera") {
      const { r, g, b } = new Color(p.colours[defaultColor].hex);
      a.china.setName("Ceramic_Body").setBaseColorFactor([r, g, b, 1]);
    }
  }
  if (hasOnePieceProfile(p.slug)) {
    const button = p.slug === "opal" || p.slug === "opera" ? 70 : p.slug === "onix" ? 67 : onePieceProfiles[p.slug].tankDepth / 2;
    flushButtons(a, a.root, h, button, 34);
    return writeOnePiece(file, a, p.slug, p.modelColor2);
  }
  const root = set ? a.group("Orbit_Closet") : a.root;
  const c = assembly(a, root, p, w, d);
  const body = c.baby ? babyBody(a) : ceramicBody(c);
  if (c.baby) {
    flushButtons(a, root, h, 62, 25);
    await stamp(a.doc, root, body, [0, h - 60, 124], "front", 49);
  } else {
    const tankBody = await cistern(c, h);
    if (set) {
      gild(c, body, 21, c.rim - 65, 337, 2.24, 12);
      gild(c, tankBody, c.rim + 42, h - 51, 70, -1.32, 11);
    }
  }
  seat(c);
  if (set) {
    await orbitBasin(c, false);
    await orbitBasin(c, true);
  }
  return a.save(file);
}
