// Shared millimetre profiles. Each horizontal loop starts at the front (+Z)
// and winds towards +X, so joined loops can roll over a lip into a bowl.
import { Document, NodeIO, type Node, type Material } from "@gltf-transform/core";
import { KHRMaterialsClearcoat } from "@gltf-transform/extensions";
import { BufferGeometry, Color, CylinderGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Vector3 } from "three";
import sharp from "sharp";
import { Shell, spline, mirror, circle, type Ring, type Point } from "./profile.mjs";

export function plan(w: number, back: number, front: number, y: number, f = 0.2, r = f, samples = 6): Ring {
  f = Math.min(0.98, f);
  r = Math.min(0.98, r);
  const half = w / 2,
    d = (front - back) / 2;
  const a = half * f,
    b = d * f,
    c = half * r,
    e = d * r;
  // Cubic arcs with short, nearly straight centres. Different radii on
  // the two ends allow for D-shaped fronts and a flat mounting edge.
  return spline(
    mirror([
      [0, y, front],
      [0.6 * (half - a), y, front],
      [half - 0.58 * a, y, front],
      [half - 0.225 * a, y, front - 0.225 * b],
      [half, y, front - 0.58 * b],
      [half, y, front - 0.95 * b],
      [half, y, back + 0.95 * e],
      [half, y, back + 0.58 * e],
      [half - 0.225 * c, y, back + 0.225 * e],
      [half - 0.58 * c, y, back],
      [0.6 * (half - c), y, back],
    ]),
    true,
    samples,
  );
}
export const shift = (p: Ring, x = 0, y = 0, z = 0): Ring => p.map(([a, b, c]) => [a + x, b + y, c + z]);
export const blend = (a: Ring, b: Ring, t: number): Ring =>
  a.map(([x, y, z], i) => [x * (1 - t) + b[i][0] * t, y * (1 - t) + b[i][1] * t, z * (1 - t) + b[i][2] * t]);
export function sweep(s: Shell, rows: Ring[], shade: (p: Point) => number = () => 1, steps = 3) {
  const columns = rows[0].map((_, i) =>
    spline(
      rows.map((r) => r[i]),
      false,
      steps,
    ),
  );
  const loops = columns[0].map((_, j) => columns.map((c) => s.vertex(c[j], shade(c[j]))));
  for (let i = 1; i < loops.length; i++) s.join(loops[i - 1], loops[i]);
  return { start: loops[0], end: loops.at(-1)! };
}
// Countersunk edges through a tap deck or full-height block.
export function tapSocket(shell: Shell, tap: number, height: number, radius = 17.5, bottom = 0, x = 0) {
  const hole = (radius: number, y: number) => circle(x, y, tap, radius);
  return sweep(
    shell,
    [
      hole(radius + 2.5, height), hole(radius + 0.5, height), hole(radius, height - 1), hole(radius, height - 4),
      hole(radius, bottom + 5), hole(radius, bottom + 1), hole(radius + 0.5, bottom), hole(radius + 2.5, bottom),
    ],
    ([, y]) => Math.max(0.04, 1 - Math.min(y - bottom, height - y) / 18),
  );
}

export function solid(rows: Ring[], shade?: (p: Point) => number) {
  const s = new Shell(),
    { start, end } = sweep(s, rows, shade);
  s.fill(start, [], false);
  s.fill(end);
  return s.geometry();
}
// Keep the waste open through the joint between the bowl and its stand.
export function hollowPedestal(rows: Ring[], drainZ: number) {
  const shell = new Shell();
  const column = sweep(shell, rows);
  const height = rows.at(-1)![0][1];
  const throat = (r: number, y: number) => circle(0, y, drainZ, r, r, 120);
  const outlet = sweep(shell, [throat(37, height), throat(32, height), throat(32, 40), throat(32, 0), throat(37, 0)], () => 0.08);
  shell.fill(column.end, [outlet.start]);
  shell.fill(column.start, [outlet.end], false);
  return shell.geometry();
}
export function roundRect(w: number, back: number, front: number, y: number, h: number, f = 0.15, r = f, bevel = 3) {
  const b = Math.min(bevel, h * 0.46, w / 5, (front - back) / 5);
  const section = (dy: number, i: number) => plan(w - i * 2, back + i, front - i, y + dy, f, r);
  return solid([section(0, b), section(0, 0), section(b, 0), section(h - b, 0), section(h, 0), section(h, b)]);
}
export function disk(radius: number, height: number, x: number, y: number, z: number) {
  return new CylinderGeometry(radius, radius, height, 64).translate(x, y, z);
}
export function sleeve(profile: number[][], x = 0, z = 0) {
  const shell = new Shell();
  const loops = profile.map(([r, h, shade]) => shell.ring(circle(x, h, z, r), shade));
  loops.forEach((loop, i) => shell.join(loop, loops[(i + 1) % loops.length]));
  return shell.geometry();
}

// Conform the factory stamp to the glazed surface, including curved cisterns.
// Coordinates of the target are in mm. axis is the direction facing the viewer.
export async function stamp(
  doc: Document,
  parent: Node,
  body: BufferGeometry,
  at: Point,
  axis: "top" | "front" | "right",
  width: number,
  light = false,
) {
  const image = await sharp("public/catalogue/brand/logo" + (light ? "-light" : "") + ".svg", { density: 90 })
    .resize(384)
    .png()
    .toBuffer();
  const tex = doc.createTexture("Selloza").setImage(new Uint8Array(image)).setMimeType("image/png");
  const ink = doc
    .createMaterial("Fired_Logo")
    .setMetallicFactor(0)
    .setRoughnessFactor(0.38)
    .setAlphaMode("MASK")
    .setAlphaCutoff(0.45)
    .setBaseColorTexture(tex);
  const plane = new PlaneGeometry(width, (width * 502) / 1659, 10, 3);
  const outward = new Vector3(0, 0, 1);
  if (axis === "top") {
    plane.rotateX(-Math.PI / 2);
    outward.set(0, 1, 0);
  }
  if (axis === "right") {
    plane.rotateY(Math.PI / 2);
    outward.set(1, 0, 0);
  }
  const mesh = new Mesh(body, new MeshBasicMaterial());
  const p = plane.attributes.position;
  const ray = new Raycaster();
  for (let i = 0; i < p.count; i++) {
    const pos = new Vector3().fromBufferAttribute(p, i).add(new Vector3(...at));
    ray.set(pos.addScaledVector(outward, 80), outward.clone().negate());
    const hit = ray.intersectObject(mesh)[0];
    if (!hit) throw new Error("Stamp missed " + parent.getName() + " at " + at);
    const v = hit.point.addScaledVector(outward, 0.22);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  plane.computeVertexNormals();
  // glTF textures start in the upper left.
  const uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  addPart(doc, parent, "Selloza_Stamp", plane, ink);
  return ink;
}

function addPart(doc: Document, parent: Node, name: string, geo: BufferGeometry, material: Material, second?: Material) {
  const buffer = doc.getRoot().listBuffers()[0];
  const prim = doc.createPrimitive().setMaterial(material);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  for (const [attr, semantic] of [
    ["position", "POSITION"],
    ["normal", "NORMAL"],
    ["color", "COLOR_0"],
    ["uv", "TEXCOORD_0"],
  ]) {
    const a = geo.getAttribute(attr);
    if (!a || (attr === "uv" && !material.getBaseColorTexture())) continue;
    const data =
      attr === "color"
        ? Uint8Array.from(a.array, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255))
        : Float32Array.from(a.array, (v) => (attr === "position" ? v * 0.001 : v));
    if (data.some((v) => !Number.isFinite(v))) throw new Error("Nonfinite vertex on " + name);
    prim.setAttribute(
      semantic,
      doc
        .createAccessor()
        .setType(attr === "uv" ? "VEC2" : "VEC3")
        .setArray(data)
        .setNormalized(attr === "color")
        .setBuffer(buffer),
    );
  }
  const index = geo.getIndex()?.array;
  if (index instanceof Uint16Array || index instanceof Uint32Array)
    prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(index.slice()).setBuffer(buffer));
  const mesh = doc.createMesh(name).addPrimitive(prim);
  if (second && index) {
    const split = geo.groups[1].start;
    prim.getIndices()!.setArray(index.slice(0, split) as Uint16Array<ArrayBuffer>);
    mesh.addPrimitive(
      prim
        .clone()
        .setMaterial(second)
        .setIndices(
          doc
            .createAccessor()
            .setType("SCALAR")
            .setArray(index.slice(split) as Uint16Array<ArrayBuffer>)
            .setBuffer(buffer),
        ),
    );
  }
  const node = doc.createNode(name).setMesh(mesh);
  parent.addChild(node);
  return node;
}

export class Ware {
  doc = new Document();
  coat = this.doc.createExtension(KHRMaterialsClearcoat);
  root: Node;
  palette = new Map<string, Material>();
  constructor(
    slug: string,
    public width: number,
    public depth: number,
    public height: number,
    mount: string,
  ) {
    this.doc.createBuffer();
    this.root = this.doc
      .createNode(slug)
      .setTranslation([0, 0, -depth / 2000])
      .setExtras({
        mount,
        product: slug,
        dimensions_mm: { width, depth, height },
        note: "Catalogue model. Curves and undimensioned details estimated from reference images.",
      });
    this.doc.createScene(slug).addChild(this.root);
  }
  glaze(name: string, color: string, rough = 0.19, metal = 0) {
    const prev = this.palette.get(name);
    if (prev) return prev;
    const { r, g, b } = new Color(color);
    const mat = this.doc.createMaterial(name).setBaseColorFactor([r, g, b, 1]).setMetallicFactor(metal).setRoughnessFactor(rough);
    if (!metal && rough < 0.35)
      mat.setExtension(
        KHRMaterialsClearcoat.EXTENSION_NAME,
        this.coat.createClearcoat().setClearcoatFactor(0.76).setClearcoatRoughnessFactor(0.09),
      );
    this.palette.set(name, mat);
    return mat;
  }
  china = this.glaze("Ceramic_Gloss_White", "#f2f2ef");
  dark = this.glaze("Recess", "#171616", 1);
  chrome = this.glaze("Chrome", "#dfe2e4", 0.19, 1);
  group(name: string, x = 0, y = 0, z = 0, parent = this.root) {
    const node = this.doc.createNode(name).setTranslation([x / 1000, y / 1000, z / 1000]);
    parent.addChild(node);
    return node;
  }
  part(name: string, g: BufferGeometry, m = this.china, parent = this.root, second?: Material) {
    return addPart(this.doc, parent, name, g, m, second);
  }
  animate(pivot: Node, angle: number) {
    const doc = this.doc,
      buffer = doc.getRoot().listBuffers()[0];
    const times = [0, 0.65, 1.1, 2, 2.75, 3.5];
    const rotations = [0, angle * 0.64, angle, angle, angle * 0.36, 0].flatMap((a) => [
      -Math.sin((a * Math.PI) / 360),
      0,
      0,
      Math.cos((a * Math.PI) / 360),
    ]);
    const sampler = doc
      .createAnimationSampler()
      .setInput(doc.createAccessor().setBuffer(buffer).setType("SCALAR").setArray(new Float32Array(times)))
      .setOutput(doc.createAccessor().setBuffer(buffer).setType("VEC4").setArray(new Float32Array(rotations)));
    pivot.setExtras({ openAngle: angle });
    doc
      .createAnimation("Lid_Open_Close")
      .addSampler(sampler)
      .addChannel(doc.createAnimationChannel().setTargetNode(pivot).setTargetPath("rotation").setSampler(sampler));
  }
  async save(file: string) {
    await new NodeIO().registerExtensions([KHRMaterialsClearcoat]).write(file, this.doc);
    return file;
  }
}
