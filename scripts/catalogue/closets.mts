import type { CatalogueProduct } from "../../prisma/catalogue";
import { BufferGeometry, Mesh, MeshBasicMaterial, Raycaster, CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from "three";
import type { Node } from "@gltf-transform/core";
import { Shell, circle, type Point, type Ring } from "./profile.mjs";
import { Ware, plan, solid, sweep, stamp, disk, roundRect, sleeve, hollowPedestal } from "./ceramic.mjs";
import { writeSyphonic } from "./syphonic.mjs";

// Seat elevation, cistern depth, front radius, foot width, rear and nose
// setbacks, waist elevation, band thickness. Plan radii are half-span ratios.
type Profile = [number, number, number, number, number, number, number, number];
const profiles: Record<string, Profile> = {
  dream: [372, 145, 0.58, 0.65, 78, 100, 180, 41],
  selenza: [365, 155, 0.61, 0.57, 85, 94, 177, 20],
  simon: [370, 145, 0.95, 0.52, 68, 101, 175, 47],
  asco: [374, 149, 0.62, 0.9, 73, 23, 150, 8],
  spono: [390, 149, 0.45, 0.67, 82, 70, 196, 16],
  casio: [374, 144, 0.54, 0.62, 74, 87, 173, 21],
  selon: [370, 144, 0.44, 0.62, 81, 94, 191, 45],
  skoda: [370, 142, 0.66, 0.68, 75, 68, 165, 22],
  arbo: [369, 149, 0.94, 0.76, 84, 60, 161, 19],
  niyon: [379, 143, 0.105, 0.58, 81, 110, 189, 67],
  sonet: [380, 137, 0.73, 0.59, 70, 84, 177, 53],
  "baby-one-piece": [260, 112, 0.97, 0.49, 60, 73, 112, 31],
  onix: [369, 142, 0.95, 0.88, 46, 53, 172, 10],
  opal: [365, 183, 0.97, 0.88, 33, 46, 195, 10],
  opera: [364, 177, 0.94, 0.86, 31, 42, 177, 13],
  "orbit-set": [369, 146, 0.97, 0.83, 62, 63, 163, 12],
  rossa: [360, 0, 0.97, 0.37, 8, 226, 91, 14],
  torento: [360, 0, 0.31, 0.82, 0, 62, 92, 10],
  afon: [350, 0, 0.86, 0.82, 0, 86, 83, 19],
  sendy: [360, 0, 0.54, 0.79, 0, 75, 95, 13],
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const pipe = (pts: Point[], r: number) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), 80, r, 12, false);

function assembly(a: Ware, root: Node, p: CatalogueProduct, w: number, d: number) {
  const id = p.slug;
  const [rim, tank, radius] = profiles[id];
  const wall = p.model.kind === "wallhung",
    hood = id === "opal" || id === "opera",
    baby = id === "baby-one-piece";
  const colour = id === "onix" ? p.colours?.find((f) => f.name === "Black")?.hex : p.modelColor;
  const china = colour ? a.glaze("Ceramic_Body", colour) : a.china;
  const accent = a.glaze("Accent_Line", p.modelColor2 ?? "#252525", 0.22);
  const plastic = a.glaze("Seat_Colour", id === "opal" ? "#181818" : (colour ?? "#f6f6f4"), 0.29);
  const hinge = wall ? 55 : tank + (baby ? 37 : hood ? 62 : 50);
  const scale = baby ? 0.78 : 1;
  const nose = d - 6;
  const depth = nose - hinge;
  const opening = Math.min(340 * scale, depth * 0.76);
  const front = nose - 39 * scale;
  const back = front - opening;
  const innerW = w * (radius > 0.8 ? 0.69 : 0.705);
  return {
    id,
    root,
    a,
    wall,
    baby,
    hood,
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
  const { w, d, id, rim, radius, wall, hood, baby } = c;
  const [, , , foot, rear, inset, waist, band] = profiles[id];
  const plinth = id === "simon";
  const ledge = plinth || id === "selon";
  const skirt = id === "niyon" || id === "sonet";
  const rearR = wall ? 0.08 : 0.14;
  const side = (y: number, width: number, back: number, tip: number, f = radius, r = rearR) => {
    const loop = plan(width * w, back, d - tip, y, f, r, ledge ? 22 : skirt || id === "casio" || id === "afon" ? 14 : 6);
    for (const q of loop) {
      const [, , z] = q;
      const taper = smooth((z - 72) / 61) * smooth((d - z) / 105);
      // Rear buttresses and the sculpted triangular side pocket on Casio.
      if (ledge && y <= last - 6) {
        // The forward bowl projects beyond a flat pedestal. Narrow the
        // side below the apron and leave a straight return at the back.
        const rib = 1 - smooth((z - rear - 65) / 23);
        const shelf = smooth((z - (plinth ? 157 : 292) - (last - y) * 0.38) / (plinth ? 44 : 64));
        const roll = smooth((y - waist) / (last - waist));
        const base = foot + (plinth ? 0.18 : 0.145) * rib - (plinth ? 0.035 : 0.08) * (1 - rib);
        const under = base + (width - base) * shelf + (plinth ? 0.12 : 0.08) * rib;
        q[0] *= (y < 18 ? base + width - foot : base + (under - base) * roll) / width;
      }
      if (skirt) {
        const gutter = smooth((z - rear - 46) / 18) * smooth((375 - z) / 72) * smooth((last - 12 - y) / 58) * smooth((y - 14) / 22);
        q[0] *= 1 + 0.25 * (1 - smooth((z - rear - 43) / 28)) * (1 - smooth((y - waist) / 92)) - 0.14 * gutter;
      }
      if (["dream", "selenza", "skoda", "arbo"].includes(id)) q[0] *= 1 - 0.038 * taper * Math.sin((Math.PI * y) / rim);
    }
    return loop;
  };
  const last = rim - band,
    rows: Ring[] = [];
  if (id === "rossa") {
    rows.push(
      side(0, 0.26, 0, 250),
      side(0, 0.4, 0, 220),
      side(20, 0.54, 0, 152),
      side(86, 0.74, 0, 79),
      side(168, 0.88, 0, 36),
      side(266, 0.986, 0, 5),
    );
  } else if (id === "sendy") {
    // The wall edge stays straight. Only the nose flares out above the waist.
    rows.push(
      side(0, 0.73, 0, 122),
      side(0, 0.78, 0, 111),
      side(12, 0.79, 0, 106),
      side(122, 0.8, 0, 104),
      side(185, 0.86, 0, 92),
      side(251, 0.96, 0, 35),
      side(312, 0.997, 0, 6),
    );
  } else if (wall) {
    rows.push(
      side(0, foot - 0.05, 0, inset + 13),
      side(0, foot, 0, inset),
      side(12, foot + 0.024, 0, inset * 0.82),
      side(109, 0.93, 0, inset * 0.38),
      side(254, 0.993, 0, 4),
    );
  } else if (ledge) {
    const lip = plinth ? 0.055 : 0;
    rows.push(
      side(0, foot + lip - 0.025, rear + 4, inset + 6),
      side(0, foot + lip, rear, inset),
      side(9, foot + lip, rear, inset),
      side(16, foot, rear, inset + 3),
      side(waist - 14, foot, rear, inset + 4),
      side(waist, foot, rear, inset + 4),
      side(waist + 6, foot + 0.035, rear, inset - 1),
      side(last - 54, 0.86, 24, 46),
      side(last - 12, 0.935, 7, 16),
      side(last - 7, 0.94, 6, 15),
      side(last - 5, 0.96, 4, 11),
    );
  } else if (baby) {
    rows.push(
      side(0, 0.53, 65, 68),
      side(0, 0.59, 60, 63),
      side(10, 0.59, 60, 63),
      side(20, 0.47, 98, 78),
      side(60, 0.44, 192, 80),
      side(95, 0.49, 197, 77),
      side(122, 0.68, 159, 57),
      side(153, 0.83, 110, 23),
      side(188, 0.96, 70, 6),
    );
  } else {
    rows.push(side(0, foot - 0.025, rear + 4, inset + 6), side(0, foot, rear, inset), side(12, foot, rear, inset));
    const curved = ["selenza", "arbo", "spono", "casio", "skoda"].includes(id);
    const full = hood || id === "onix" || id === "asco";
    rows.push(
      side(waist * 0.66, foot + (full ? 0.065 : curved ? -0.035 : 0), rear, inset + (curved ? 13 : full ? -15 : 1)),
      side(waist, foot + (full ? 0.095 : 0), rear, inset + (curved ? 15 : full ? -21 : 0)),
      side(waist + (last - waist) * 0.46, full ? 0.982 : foot + (1 - foot) * 0.32, rear * 0.68, inset * (full ? 0.31 : 0.66)),
      side(last - 28, 0.958, 6, 17),
      side(last - 7, 0.988, 0, 3),
    );
  }
  if (id === "casio") {
    rows.splice(3, 0, side(33, 0.62, 74, 89), side(48, 0.62, 74, 91), side(71, 0.61, 74, 94));
    rows.splice(9, 0, side(289, 0.84, 24, 40), side(313, 0.91, 11, 26));
  }
  if (band > 12) rows.push(side(last - 3, 0.992, 0, 2), side(last, 1, 0, 0));
  if (id === "afon") rows.push(side(last, 1, 0, 0), side(last + 3, 0.99, 0, 2));
  rows.push(side(rim - 8, 1, 0, 0), side(rim, 1, 0, 0), side(rim, 0.975, 3, 4));
  return rows;
}

function ceramicBody(c: Assembly) {
  const { a, root, id, china, wall, baby, innerW, radius, w, d, rim, scale, front, back } = c;
  const shell = new Shell();
  const outer = sweep(shell, exterior(c));
  if (id === "afon") {
    // Straight top edge and upright return of the recessed side panel.
    for (const point of shell.points) {
      const [x, y, z] = point;
      const cut = smooth((z - 44) / 19) * smooth((d - 109 - z) / 148) * smooth((rim - 49 - y) / 8) * smooth(y / 66);
      point[0] -= Math.sign(x) * 7 * cut;
    }
  }
  if (id === "casio") {
    // The return has a broad foot, a flat ceiling and a dog-leg on
    // the front wall. Its upper corner stops short of the washdown bowl.
    for (let i = 0; i < shell.points.length; i++) {
      const [x, y, z] = shell.points[i];
      const leading = 301 + 19 * smooth((y - 57) / 128) - 52 * smooth((y - 207) / 109);
      const trailing = 132 + 12 * smooth(y / 201) - 19 * smooth((y - 206) / 122);
      const cut = smooth((z - trailing) / 22) * smooth((leading - z) / 29) * smooth((y - 32) / 24) * smooth((332 - y) / 20);
      const depth = 44 + 15 * smooth((y - 188) / 69) + 42 * smooth((z - 218) / 68) * smooth((y - 218) / 55);
      const recess = cut * Math.max(0, Math.abs(x) - depth);
      shell.points[i][0] -= Math.sign(x) * recess;
      shell.shades[i] *= 1 - cut * (0.19 + 0.55 * smooth((y - 154) / 116));
    }
  }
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
  if (wall) shell.fill(outer.start, [], false);
  else {
    const z = baby ? 160 : 220;
    const bore = sweep(
      shell,
      [55, 50, 50, 48, 44].map((r, i) => circle(0, (baby ? [0, 0, 3, 7, 8] : [0, 0, 5, 39, 41])[i], z, r * scale).reverse()),
      ([, y]) => 0.015 + 0.64 * smooth(1 - y / 30),
    );
    shell.fill(outer.start, [bore.start], false);
    shell.fill(bore.end, [], false);
  }
  const g = shell.geometry();
  if (id === "opera") {
    // Two continuous waves run through both side elevations and the nose.
    const pos = g.attributes.position;
    for (let i = 0; i <= outer.end.at(-1)!; i++) {
      const y = pos.getY(i),
        z = pos.getZ(i);
      const wave = Math.cos((z / d - 0.31) * Math.PI * 2) * 39;
      pos.setY(i, y + wave * Math.sin((Math.PI * y) / rim));
    }
    g.computeVertexNormals();
    const indices = g.index!,
      white: number[] = [],
      blue: number[] = [];
    for (let i = 0; i < indices.count; i += 3) {
      const u = indices.getX(i),
        v = indices.getX(i + 1),
        t = indices.getX(i + 2);
      const row = Math.floor(Math.min(u, v, t) / 120);
      (Math.max(u, v, t) <= outer.end.at(-1)! && (row < 8 || (row >= 12 && row < 16)) ? white : blue).push(u, v, t);
    }
    g.setIndex([...blue, ...white]);
    g.addGroup(0, blue.length, 0);
    g.addGroup(blue.length, white.length, 1);
  }
  a.part("Ceramic_Body", g, china, root, id === "opera" ? c.accent : undefined);
  const water = a.glaze("Water", "#a3d5df", 0.14).setAlphaMode("BLEND").setBaseColorFactor([0.41, 0.69, 0.76, 0.46]);
  a.part(
    "Water",
    disk(53 * scale, 1, 0, cy + 66 * scale, drain)
      .scale(1, 1, 1.23)
      .translate(0, 0, -0.23 * drain),
    water,
    root,
  );
  if (wall) {
    rearPorts(c);
    for (const sign of [-1, 1]) {
      const z = 78,
        y = rim - 64;
      const x = face(g, [w, y, z], "x");
      a.part(
        "Fixing_Cap",
        disk(id === "afon" ? 17 : 30, 4, 0, 0, 0)
          .rotateZ(Math.PI / 2)
          .translate(sign * x, y, z),
        china,
        root,
      );
    }
  }
  if (baby) {
    a.part(
      "Rear_Leg",
      solid([
        plan(134, 46, 130, 0, 0.3),
        plan(152, 40, 137, 0, 0.25),
        plan(129, 38, 99, 99, 0.22),
        plan(157, 0, 125, 214, 0.24),
        plan(173, 0, 135, rim, 0.3),
      ]),
      china,
      root,
    );
    a.part("Trap_Web", solid([plan(77, 68, 250, 9), plan(76, 68, 250, 122), plan(92, 40, 250, 202)]), china, root);
  }

  return g;
}

function rearPorts(c: Assembly) {
  const { a, w, rim, china, root, id } = c;
  // Cut four real, recessed ports into a single flat mounting face. The local
  // height axis is rotated into -Z after triangulating the bores.
  const shell = new Shell();
  const panel = (y: number, i: number) => plan(w * 0.744 - 2 * i, (id === "rossa" ? 95 : 24) + i, rim - 20 - i, y, 0.1);
  const frame = sweep(shell, [panel(-2, 4), panel(-2, 0), panel(5, 0), panel(6, 1), panel(6, 4)]);
  const spacing = id === "sendy" ? 90 : 105;
  const holes = [
    [0, 161, 52, 52],
    [0, rim - 56, 27.5, 27.5],
    [-spacing, rim - 95, 13, 8],
    [spacing, rim - 95, 13, 8],
  ].map(([x, y, rx, ry]) => {
    const bore = sweep(
      shell,
      [
        [6, 2],
        [6, 0],
        [4, 0],
        [0.4, 0],
        [0.4, -1],
      ].map(([h, i]) => circle(x, h, y, rx + i, ry + i, 64)),
      ([, y]) => 0.01 + 0.91 * smooth((y - 1) / 5),
    );
    shell.fill(bore.end);
    return bore.start;
  });
  shell.fill(frame.end, holes);
  shell.fill(frame.start, [], false);
  a.part("Wall_Mount", shell.geometry().rotateX(-Math.PI / 2), china, root);
}

function seat(c: Assembly) {
  const { a, root, plastic, w, rim, scale: s, nose, hinge, back, front, radius, innerW, baby, wall } = c;
  const base = a.group("Seat_Assembly", 0, 0, 0, root);
  const axle = hinge - 6 * s;
  const pivot = a.group("Lid_Pivot", 0, rim + 30 * s, axle, base);
  const outline = (i: number, h: number) => plan(w - 13 - 2 * i, hinge + 3 * s + i, nose - i, rim + h * s, radius, wall ? 0.23 : 0.22);
  const inner = (i: number, h: number) => plan(innerW - 2 * i, back + i, front - i, rim + h * s, Math.max(0.62, radius), 0.68);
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
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + (wall ? 16 : 22) * s * smooth(1 - (pos.getZ(i) - hinge) / 66));
    lid.computeVertexNormals();
  }
  a.part("Lid", lid.translate(0, -rim - 30 * s, -axle), plastic, pivot);
  a.part("Hinge_Barrel", new CylinderGeometry(7.5 * s, 7.5 * s, w * 0.52, 48).rotateZ(Math.PI / 2), plastic, pivot);
  for (const side of [-1, 1]) {
    const x = side * w * 0.226;
    a.part("Seat_Post", disk(8 * s, 29 * s, x, rim + 14.5 * s, axle), plastic, base);
    // A pair of straps turns with the cover and bridges the raised rear edge.
    const arm = (y: number, rear: number, tip: number) => plan(24 * s, rear * s, tip * s, y * s, 0.39);
    const lift = wall ? 10 : 14;
    const strap = solid([arm(-4, -3, 4), arm(-4, -4, 7), arm(1, -5, 15), arm(lift, 6, 26), arm(lift + 4, 11, 25), arm(lift + 5, 14, 22)]);
    a.part("Lid_Strap", strap.translate(side * w * 0.116, 0, 0), plastic, pivot);
    for (const z of [back + (front - back) * 0.24, back + (front - back) * 0.73]) {
      a.part("Seat_Buffer", disk(7 * s, 4 * s, side * w * 0.413, rim + 2 * s, z), a.glaze("Rubber", "#bab9b7", 0.62), base);
    }
  }
  a.animate(pivot, wall ? 93 : baby ? 91 : 92);
}

// Ray sample a moulded skin for trim. Trim follows the surface as the wall
// flares or curves, instead of crossing the centre of the solid.
function face(g: BufferGeometry, at: Point, axis: "x" | "z") {
  const origin = new Vector3(...at);
  const ray = new Raycaster(origin, axis === "x" ? new Vector3(-1, 0, 0) : new Vector3(0, 0, -1));
  const hit = ray.intersectObject(new Mesh(g, trimMaterial))[0];
  if (!hit) throw new Error("Trim missed surface at " + at);
  return hit.point[axis];
}
const trimMaterial = new MeshBasicMaterial();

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
  const { a, root, id, tank, w, rim, china, baby, hood, accent } = c;
  const b = a.group("Cistern", 0, 0, 0, root);
  const bevel = id === "niyon" ? 0.14 : hood ? 0.88 : baby ? 0.8 : id === "simon" ? 0.43 : 0.28;
  const tw = w * (hood ? 0.91 : id === "simon" ? 0.92 : 0.972);
  const cap = height - (id === "sonet" ? 32 : 24);
  const row = (y: number, front: number, width: number, i = 0) => plan(tw * width - 2 * i, i, front - i, y, bevel, bevel);
  const lip = tank - (id === "selon" || id === "niyon" ? 13 : 5);
  const rows = hood
    ? [
        row(rim - 7, tank + 30, 1),
        row(rim - 7, tank + 34, 1),
        row(rim + 7, tank + 29, 1),
        row(rim + 59, tank + 3, 0.98),
        row(height - 97, tank - 3, 0.96),
        row(height - 45, tank - 21, 0.83),
        row(height - 12, tank - 45, 0.63),
        row(height, tank - 57, 0.49),
        row(height, tank - 57, 0.42),
      ]
    : [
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
  if (!hood) {
    a.part("Cistern_Lid", roundRect(tw, 0, lip, cap + 1, height - cap - 1, bevel, bevel, 6), china, b);
  } else {
    const path: Point[] = [];
    for (let i = 0; i <= 60; i++) {
      const theta = (i * Math.PI) / 60,
        x = -tw * 0.42 * Math.cos(theta),
        y = rim + 2 + (height - rim - 22) * Math.sin(theta);
      const z = face(body, [x, y, tank + 60], "z");
      path.push([x, y, z + 0.65]);
    }
    a.part("Hood_Edge", pipe(path, id === "opal" ? 3.1 : 1.6), id === "opal" ? accent : china, b);
  }
  const z = hood ? (tank - 57) / 2 : lip / 2;
  flushButtons(a, b, height, z, baby ? 19 : 25);
  await stamp(a.doc, b, body, [0, height - (hood ? 52 : 60), lip], "front", baby ? 35 : 48, !!c.a.root.getExtras().colors);
  return body;
}

function trim(c: Assembly, body: BufferGeometry, tankBody: BufferGeometry) {
  const { a, w, rim, d, root, accent, id } = c;
  const points: Point[] = [];
  if (id === "opal") {
    for (let i = 0; i <= 20; i++) {
      const y = 27 + (195 * i) / 20;
      points.push([0, y, face(body, [0, y, d], "z") + 0.6]);
    }
    for (let i = 1; i <= 20; i++) {
      const x = (i * w * 0.385) / 20,
        y = 222 + 17 * (1 - Math.exp(-i / 2));
      points.push([x, y, face(body, [x, y, d], "z") + 0.75]);
    }
    const [, y0, z0] = points.at(-1)!;
    for (let i = 1; i <= 54; i++) {
      const t = i / 54,
        z = z0 + (c.hinge - z0) * t,
        y = y0 + (rim - y0 - 4) * t ** 1.42;
      points.push([face(body, [w, y, z], "x") - 0.5, y, z]);
    }
    const hoodX = w * 0.91 * 0.42;
    const hoodZ = face(tankBody, [hoodX, rim + 2, c.tank + 60], "z");
    points.push([w / 2 - 5, rim, c.hinge - 8], [w / 2 - 12, rim + 1, c.hinge - 19], [hoodX, rim + 2, hoodZ]);
    for (const s of [-1, 1]) {
      const path = points.slice(s === 1 ? 0 : 20).map(([x, y, z]): Point => [s * x, y, z]);
      a.part("Side_Inlay", pipe(path, 3.1), accent, root);
    }
  } else {
    gild(c, body, 21, rim - 65, w, d);
    gild(c, tankBody, rim + 42, a.height - 51, w * 0.88, c.tank);
  }
}

// Flat inlaid line centred on the face, returning horizontally at the top.
function gild(c: Assembly, geo: BufferGeometry, lo: number, hi: number, w: number, d: number) {
  const { a, accent, root } = c;
  const shell = new Shell();
  const rows: Point[] = [];
  for (let i = 0; i <= 32; i++) rows.push([0, lo + ((hi - lo - 9) * i) / 32, 0]);
  for (let i = 1; i <= 9; i++) rows.push([9 - 9 * Math.cos((Math.PI * i) / 18), hi - 9 + 9 * Math.sin((Math.PI * i) / 18), 0]);
  for (let i = 1; i <= 30; i++) rows.push([9 + ((w * 0.41 - 9) * i) / 30, hi, 0]);
  const edges = rows.map(([x, y], i) => {
    const [x0, y0] = rows[Math.max(0, i - 1)],
      [x1, y1] = rows[Math.min(i + 1, rows.length - 1)];
    const k = 2.6 / Math.hypot(x1 - x0, y1 - y0);
    return [-1, 1].map((s) => {
      const X = x + s * k * (y1 - y0),
        Y = y - s * k * (x1 - x0);
      return shell.vertex([X, Y, face(geo, [X, Y, d + 60], "z") + 0.35], 1);
    });
  });
  for (let i = 1; i < edges.length; i++) {
    const [l, r] = edges[i - 1],
      [u, v] = edges[i];
    shell.indices.push(l, r, u, r, v, u);
  }
  a.part("Gold_Inlay", shell.geometry(), accent, root);
}

async function orbitBasin(c: Assembly, tall: boolean) {
  const { a, china } = c;
  const root = a.group(tall ? "Monolith" : "Pedestal_Basin", tall ? 745 : -745, 0, 110);
  const w = tall ? 446 : 504,
    d = tall ? 384 : 410,
    h = tall ? 850 : 845;
  const y = tall ? 0 : 684;
  const row = (scale: number, height: number) => plan(w * scale, d * 0.5 * (1 - scale), d * 0.5 * (1 + scale), height, tall ? 0.29 : 0.83, 0.2);
  const shell = new Shell();
  const outer = sweep(shell, [
    row(0.61, y),
    row(0.69, y),
    row(0.69, y + 6),
    row(tall ? 0.71 : 0.84, tall ? 470 : 696),
    row(0.91, h - 116),
    row(1, h - 36),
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
        [22.5, y + 5],
        [22.5, y],
        [28, y],
      ].map(([r, Y]) => circle(0, Y, center, r, r, 120)),
    ],
    ([, Y]) => 0.05 + 0.95 * smooth((Y - h + 141) / 29),
  );
  const bore = sweep(
    shell,
    [
      [19, h],
      [17.5, h],
      [17.5, h - 6],
      [17.5, h - 24],
      [16, h - 25],
    ].map(([r, Y]) => circle(0, Y, 42, r)),
    ([, Y]) => 0.01 + 0.99 * smooth((Y - h + 19) / 18),
  );
  shell.fill(outer.end, [inside.start, bore.start]);
  shell.fill(bore.end);
  shell.fill(outer.start, [inside.end], false);
  const geo = shell.geometry();
  a.part("Orbit_Basin", geo, china, root).setExtras({ waste_mm: [0, center] });
  const part = { ...c, root };
  gild(part, geo, y + 41, h - 49, w, d);
  if (!tall) {
    const row = (height: number, i: number) => plan(178 - 2 * i, 99 + i, 294 - i, height, 0.46, 0.24);
    const post = hollowPedestal([row(0, 7), row(0, 0), row(7, 0), row(y - 5, 0), row(y + 2, 0), row(y + 2, 7)], center);
    a.part("Pedestal", post, china, root);
    gild(part, post, 36, 563, 170, 294);
  }
  await stamp(a.doc, root, geo, [-100, h, 44], "top", 42, true);
}

export async function writeClosetModel(file: string, p: CatalogueProduct) {
  const set = p.model.kind === "set",
    wall = p.model.kind === "wallhung";
  const [d, w, h] = p.mm ?? (set ? [675, 370, 740] : [520, 360, p.slug === "afon" ? 350 : 360]);
  const a = new Ware(p.slug, w, d, h, wall ? "wall" : "floor");
  if (p.slug === "metro" || p.slug === "kolar") {
    flushButtons(a, a.root, h, p.slug === "metro" ? 75 : 81, 34);
    return writeSyphonic(file, a, p.slug);
  }
  // The recessed mounting plate occupies the first 6 mm of projection.
  const root = set ? a.group("Orbit_Closet") : wall ? a.group("Wall_Hung", 0, 0, 6) : a.root;
  if (p.colours)
    a.root.setExtras({
      ...a.root.getExtras(),
      colors: p.colours,
      defaultColor: p.colours.findIndex((col) => (p.slug === "onix" ? col.name === "Black" : col.hex === p.modelColor)),
    });
  const c = assembly(a, root, p, w, wall ? d - 6 : d);
  const body = ceramicBody(c);
  if (wall) await stamp(a.doc, root, body, [w / 2, c.rim - 37, d * 0.55], "right", 44);
  else {
    const tankBody = await cistern(c, h);
    if (c.id === "opal" || set) trim(c, body, tankBody);
  }
  seat(c);
  if (set) {
    await orbitBasin(c, false);
    await orbitBasin(c, true);
  }
  return a.save(file);
}
