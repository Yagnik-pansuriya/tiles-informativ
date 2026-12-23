// Shared EWC surface tools and animated seat. Work in millimetres with +Z
// pointing forward. Export each part in metres, keeping the floor at y = 0.
import { Document, NodeIO, type Material, type Node } from "@gltf-transform/core";
import { KHRMaterialsClearcoat, KHRMaterialsIOR } from "@gltf-transform/extensions";
import { BufferGeometry, CylinderGeometry } from "three";

import { circle, Shell, surface, mirror, spline, type Ring } from "./profile.mjs";
import { stamp, disk, roundRect } from "./ceramic.mjs";
// Both parts of the seat follow the same D-shaped perimeter. Scale around
// the centre of the opening for a rolled edge and a shallow crown on the lid.
function seatPart(lid: boolean, wrapover: boolean, concealed: boolean) {
  const shell = new Shell();
  // prettier-ignore
  const outline = concealed
    ? [0,588, 66,588, 130,549, 169,485, 183,411, 183,347, 174,268, 154,213, 121,183, 88,180, 0,179]
    : [0,588, 72,588, 131,546, 170,484, 183,412, 183,347, 174,266, 157,202, 139,181, 102,180, 0,179];
  // prettier-ignore
  const profile = lid
    ? [[.92,429],[.986,429],[1,434],[1,446],[.98,453],[.93,457],[.78,459],[.46,461],[.16,462],[.06,462]]
    : [[.946,414],[.98,414],[.988,417],[.988,423],[.98,426],[.935,426]];
  // The cover wraps down around a narrower seat. Turn the
  // skirt up towards the pivot to clear both rear bearings when lifted.
  if (wrapover && lid) {
    profile.splice(
      0,
      profile.length,
      [0.78, 429],
      [0.917, 429],
      [0.94, 429],
      [0.943, 426],
      [0.945, 416],
      [0.95, 413],
      [0.983, 413],
      [1.006, 414],
      [1.009, 420],
      [1.01, 437],
      [0.999, 447],
      [0.96, 453],
      [0.87, 455],
      [0.52, 456],
      [0.18, 456],
      [0.06, 456],
    );
  }
  const strips = surface(
    profile.map(([s, y]) => {
      const half: Ring = [];
      for (let i = 0; i < outline.length; i += 2) {
        const inset = wrapover && !lid ? 0.93 : 1;
        const z = 385 + (outline[i + 1] - 385) * s * inset;
        const t = Math.min(1, Math.max(0, (264 - z) / 54));
        const rise = wrapover && lid ? Math.max(0, 429 - y) * t * t * (3 - 2 * t) : 0;
        const hingeRelief = wrapover && lid && outline[i] >= 60 ? 6.5 * t : 0;
        half.push([outline[i] * s * inset, y + rise, z + hingeRelief]);
      }
      return mirror(half);
    }),
    5,
  ).map((row) => shell.ring(row));
  for (let i = 1; i < strips.length; i++) shell.join(strips[i - 1], strips[i]);
  if (lid) {
    shell.fill(strips[0], [], false);
    shell.fill(strips.at(-1)!);
  } else {
    const edge: Ring = [
      [129, 426, 153],
      [121, 426, 145],
      [119, 421, 143],
      [119, 415, 143],
      [125, 414, 149],
    ];
    const inner = spline(edge, false, 5).map(([x, y, z]) => shell.ring(circle(0, y, 365, x, z)));
    shell.fill(strips.at(-1)!, [inner[0]]);
    for (let i = 1; i < inner.length; i++) shell.join(inner[i - 1], inner[i]);
    shell.fill(strips[0], [inner.at(-1)!], false);
  }
  return shell.geometry();
}

type Closet = {
  model: string;
  dimensions: {
    depth: number;
    width: number;
    height: number;
    hingeHoles: number;
    hingeBore?: number;
    floorOutlet?: number;
    wallOutlet?: number;
    outletHeight?: number;
    bowlOpening: string;
    flushInlet: number;
  };
  bodyName: string;
  body: BufferGeometry;
  spigot?: BufferGeometry;
  seatOffset?: number;
  wrapover?: boolean;
  concealed?: boolean;
};

export async function writeCloset(file: string, options: Closet) {
  const { model, dimensions, bodyName, body, spigot, seatOffset = 0, wrapover = false, concealed = false } = options;
  const doc = new Document();
  const buffer = doc.createBuffer();
  const clearcoat = doc.createExtension(KHRMaterialsClearcoat);
  const ior = doc.createExtension(KHRMaterialsIOR);
  const china = doc
    .createMaterial("Ceramic_Gloss_White")
    .setBaseColorFactor([0.88, 0.88, 0.862, 1])
    .setMetallicFactor(0)
    .setRoughnessFactor(0.18)
    .setExtension(KHRMaterialsClearcoat.EXTENSION_NAME, clearcoat.createClearcoat().setClearcoatFactor(0.8).setClearcoatRoughnessFactor(0.07));
  const plastic = doc
    .createMaterial("PP_Seat_White")
    .setBaseColorFactor([0.92, 0.92, 0.9, 1])
    .setMetallicFactor(0)
    .setRoughnessFactor(0.32)
    .setExtension(KHRMaterialsClearcoat.EXTENSION_NAME, clearcoat.createClearcoat().setClearcoatFactor(0.35).setClearcoatRoughnessFactor(0.2));
  const rubber = doc.createMaterial("Seat_Pads").setBaseColorFactor([0.53, 0.53, 0.51, 1]).setMetallicFactor(0).setRoughnessFactor(0.7);
  const water = doc
    .createMaterial("Water")
    .setBaseColorFactor([0.64, 0.82, 0.87, 0.4])
    .setMetallicFactor(0)
    .setRoughnessFactor(0.03)
    .setAlphaMode("BLEND")
    .setExtension(KHRMaterialsIOR.EXTENSION_NAME, ior.createIOR().setIOR(1.33));

  function part(parent: Node, name: string, g: BufferGeometry, material: Material) {
    g.scale(0.001, 0.001, 0.001);
    const primitive = doc.createPrimitive().setMaterial(material);
    for (const [attr, semantic] of [
      ["position", "POSITION"],
      ["normal", "NORMAL"],
      ["color", "COLOR_0"],
    ]) {
      const a = g.getAttribute(attr);
      if (!a) continue;
      const data = attr === "color" ? Uint8Array.from(a.array, (v) => Math.round(v * 255)) : new Float32Array(a.array);
      primitive.setAttribute(
        semantic,
        doc
          .createAccessor()
          .setType("VEC3")
          .setBuffer(buffer)
          .setArray(data)
          .setNormalized(attr === "color"),
      );
    }
    const indices = g.getIndex()?.array;
    if (!(indices instanceof Uint16Array || indices instanceof Uint32Array)) throw new Error(`Missing indices for ${name}`);
    const mesh = doc.createMesh(name).addPrimitive(primitive);
    const indexBuffer = (start: number, end?: number) =>
      doc.createAccessor().setType("SCALAR").setBuffer(buffer).setArray(indices.slice(start, end));
    if (g === body && g.groups.length === 2) {
      // The interior of a fixing bore is matte. A glazed wall catches the
      // studio lights strongly enough to hide the shape of the opening.
      const matte = doc.createMaterial("Recess").setMetallicFactor(0).setRoughnessFactor(1);
      const split = g.groups[1].start;
      primitive.setIndices(indexBuffer(0, split));
      mesh.addPrimitive(primitive.clone().setMaterial(matte).setIndices(indexBuffer(split)));
    } else primitive.setIndices(indexBuffer(0));
    parent.addChild(doc.createNode(name).setMesh(mesh));
  }

  const product = doc
    .createNode(model.toUpperCase().replace(/[ -]/g, "_"))
    .setTranslation([0, 0, -dimensions.depth / 2000])
    .setExtras({
      mount: "floor",
      product: model.toUpperCase(),
      dimensions_mm: dimensions,
      note: spigot
        ? "Dimensions from the catalogue. Trap curvature and pedestal sections estimated from the factory photos."
        : "Ceramic dimensions from the catalogue. Shroud contours and fixing positions estimated from the factory photo.",
    });
  doc.createScene(model).addChild(product);
  const ceramic = doc.createNode("Ceramic");
  const seat = doc.createNode("Seat_Assembly");
  const pivot = doc.createNode("Lid_Pivot").setTranslation([0, 0.432, 0.172]);
  product.addChild(ceramic).addChild(seat);
  seat.setTranslation([0, 0, seatOffset / 1000]);
  seat.addChild(pivot);
  if (concealed) await stamp(doc, ceramic, body, [185, 386, 146], "right", 49);
  else await stamp(doc, ceramic, body, wrapover ? [185, 372, 203] : [185, 366, 335], "right", wrapover ? 52 : 46);
  part(ceramic, bodyName, body, china);
  if (spigot) {
    const clay = doc.createMaterial("Spigot_Unglazed").setBaseColorFactor([0.69, 0.54, 0.34, 1]).setRoughnessFactor(0.85).setMetallicFactor(0);
    part(ceramic, "Outlet_Spigot_Unglazed", spigot, clay);
  }
  const pool = concealed
    ? roundRect(94, 246, 361, 132, 1, 0.22)
    : new CylinderGeometry(60, 59, 1, 96).scale(1, 1, 1.15).translate(0, 259, 300 + seatOffset);
  part(ceramic, "Water", pool, water);
  part(seat, "Seat_Ring", seatPart(false, wrapover, concealed), plastic);
  part(pivot, "Lid", seatPart(true, wrapover, concealed).translate(0, -432, -172), plastic);
  part(pivot, "Hinge_Barrel", new CylinderGeometry(10, 10, 121, 48).rotateZ(Math.PI / 2), plastic);
  if (concealed) part(seat, "Hinge_Cover", roundRect(225, 116, 158, 410, 17, 0.20), plastic);
  for (const side of [-1, 1]) {
    const x = (dimensions.hingeHoles / 2) * side;
    if (wrapover) {
      part(seat, "Seat_Link", roundRect(21, 168, 211, 417, 8, 0.42).translate(x, 0, 0), plastic);
      part(seat, "Hinge_Pin", disk(6.8, 17, x, 403, 143), plastic);
      if (!concealed) {
        part(seat, "Hinge_Nut", disk(7.4, 6, x, 318, 143), plastic);
        part(seat, "Hinge_Stud", disk(4.6, 19, x, 316, 143), plastic);
      }
    }
    part(seat, "Hinge_Bolt_Cap", new CylinderGeometry(15, 16, 7, 48).translate(x, 413.5, 143), plastic);
    part(seat, "Hinge_Plate", new CylinderGeometry(7, 7, 35, 40).rotateX(Math.PI / 3).translate(x, 422.5, 157), plastic);
    part(seat, "Hinge_Bearing", new CylinderGeometry(8, 8, 38, 48).rotateZ(Math.PI / 2).translate(x, 432, 172), plastic);
    for (const [dx, z] of [
      [wrapover ? 129 : 112, 490],
      [wrapover ? 145 : 137, 286],
    ]) {
      part(seat, "Seat_Buffer", new CylinderGeometry(wrapover ? 7 : 8, wrapover ? 7 : 8, 4, 32).translate(side * dx, 412, z), rubber);
    }
    part(pivot, "Lid_Buffer", new CylinderGeometry(6, 6, 3, 32).translate(side * 109, -4.5, 310), rubber);
  }

  const times = [0, 0.5, 1, 1.6, 3, 3.6];
  const rotations = [0, 55, 100, 100, 40, 0].flatMap((deg) => [-Math.sin((deg * Math.PI) / 360), 0, 0, Math.cos((deg * Math.PI) / 360)]);
  const sampler = doc
    .createAnimationSampler()
    .setInput(doc.createAccessor().setBuffer(buffer).setType("SCALAR").setArray(new Float32Array(times)))
    .setOutput(doc.createAccessor().setBuffer(buffer).setType("VEC4").setArray(new Float32Array(rotations)));
  const channel = doc.createAnimationChannel().setTargetNode(pivot).setTargetPath("rotation").setSampler(sampler);
  doc.createAnimation("Lid_Open_Close").addSampler(sampler).addChannel(channel);
  await new NodeIO().registerExtensions([KHRMaterialsClearcoat, KHRMaterialsIOR]).write(file, doc);
  return file;
}
