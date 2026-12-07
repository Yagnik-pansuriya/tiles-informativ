// Builds placeholder product models (.glb) from parametric three.js geometry.
// Run: npm run assets:models   → writes public/seed/models/<slug>.glb
// Replace any of these later by uploading a real GLB from Admin → Products.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Document, NodeIO } from "@gltf-transform/core";

const OUT_DIR = path.resolve("public/seed/models");

type MatKey = "ceramic" | "ceramicBlack" | "chrome" | "gold" | "gunmetal" | "marble" | "terracotta" | "stone" | "sage" | "glass";

const MATERIALS: Record<MatKey, { color: [number, number, number]; metal: number; rough: number; alpha?: number }> = {
  ceramic: { color: hex("#f4f2ee"), metal: 0, rough: 0.12 },
  ceramicBlack: { color: hex("#1d1d20"), metal: 0, rough: 0.45 },
  chrome: { color: hex("#e3e6ea"), metal: 1, rough: 0.08 },
  gold: { color: hex("#d4ab6a"), metal: 1, rough: 0.28 },
  gunmetal: { color: hex("#4a4c50"), metal: 1, rough: 0.35 },
  marble: { color: hex("#ebe7e1"), metal: 0, rough: 0.22 },
  terracotta: { color: hex("#b9694b"), metal: 0, rough: 0.75 },
  stone: { color: hex("#8d8a84"), metal: 0, rough: 0.8 },
  sage: { color: hex("#9fae9a"), metal: 0, rough: 0.3 },
  glass: { color: hex("#cfe4ea"), metal: 0, rough: 0.05, alpha: 0.35 },
};

function hex(h: string): [number, number, number] {
  const c = new THREE.Color(h).convertSRGBToLinear();
  return [c.r, c.g, c.b];
}

type Part = { geo: THREE.BufferGeometry; mat: MatKey };

function place(geo: THREE.BufferGeometry, opts: { pos?: number[]; rot?: number[]; scale?: number[] } = {}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...((opts.pos ?? [0, 0, 0]) as [number, number, number])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...((opts.rot ?? [0, 0, 0]) as [number, number, number]))),
    new THREE.Vector3(...((opts.scale ?? [1, 1, 1]) as [number, number, number])),
  );
  return geo.applyMatrix4(m);
}

function lathe(points: [number, number][], segments = 96) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundedBox(w: number, h: number, d: number, r: number, bevel = 0.02) {
  // Extruded rounded rectangle in XZ, height along Y.
  const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return g;
}

// Hollow rounded-rect vessel (walls + floor), used for basins and tubs.
function vessel(w: number, h: number, d: number, r: number, wall: number) {
  const outer = roundedRect(w, d, r);
  outer.holes.push(roundedRect(w - wall * 2, d - wall * 2, Math.max(0.01, r - wall)) as unknown as THREE.Path);
  const walls = new THREE.ExtrudeGeometry(outer, {
    depth: h - 0.02,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 3,
    curveSegments: 20,
  });
  walls.rotateX(-Math.PI / 2);
  walls.translate(0, 0.01, 0);
  const floor = roundedBox(w - wall, wall, d - wall, Math.max(0.01, r - wall / 2), 0.005);
  return [walls, floor];
}

function cylinder(rTop: number, rBottom: number, h: number, seg = 48) {
  return new THREE.CylinderGeometry(rTop, rBottom, h, seg);
}

function tube(points: number[][], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  return new THREE.TubeGeometry(curve, 64, radius, 24, false);
}

// ---------- product builders ----------

const builders: Record<string, () => Part[]> = {
  // Round countertop vessel basin
  "orbit-vessel-basin": () => [
    {
      mat: "ceramic",
      geo: lathe([[0, 0], [0.16, 0], [0.2, 0.01], [0.26, 0.05], [0.29, 0.11], [0.3, 0.15], [0.295, 0.158], [0.28, 0.155], [0.265, 0.12], [0.235, 0.07], [0.18, 0.035], [0.06, 0.03], [0, 0.03]]),
    },
    { mat: "chrome", geo: place(cylinder(0.035, 0.035, 0.006), { pos: [0, 0.033, 0] }) },
  ],
  // Rectangular counter basin in matte black
  "slate-rectangular-basin": () => [
    ...vessel(0.6, 0.14, 0.4, 0.06, 0.025).map((geo) => ({ geo, mat: "ceramicBlack" as MatKey })),
    { mat: "gold", geo: place(cylinder(0.03, 0.03, 0.006), { pos: [0, 0.03, 0] }) },
  ],
  // Wall-hung rimless WC
  "aria-wall-hung-wc": () => [
    {
      mat: "ceramic",
      geo: place(lathe([[0, 0], [0.12, 0], [0.17, 0.04], [0.19, 0.12], [0.2, 0.2], [0.19, 0.215], [0.15, 0.2], [0.09, 0.12], [0.04, 0.1], [0, 0.1]]), { scale: [1, 1, 1.35], pos: [0, 0.15, 0.06] }),
    },
    { mat: "ceramic", geo: roundedBox(0.36, 0.32, 0.18, 0.06, 0.03).translate(0, 0.08, -0.2) },
    { mat: "ceramic", geo: place(cylinder(0.2, 0.2, 0.02, 64), { scale: [1, 1, 1.35], pos: [0, 0.375, 0.06] }) },
    { mat: "chrome", geo: place(cylinder(0.015, 0.015, 0.04), { rot: [0, 0, Math.PI / 2], pos: [0, 0.375, -0.21] }) },
  ],
  // Floor-standing one-piece WC with cistern
  "nova-one-piece-wc": () => [
    { mat: "ceramic", geo: lathe([[0, 0], [0.13, 0], [0.12, 0.2], [0.17, 0.3], [0.2, 0.38], [0.205, 0.4], [0.19, 0.41], [0.15, 0.38], [0.08, 0.3], [0, 0.29]]).scale(1, 1, 1.3).translate(0, 0, 0.08) },
    { mat: "ceramic", geo: roundedBox(0.4, 0.38, 0.2, 0.06, 0.03).translate(0, 0.4, -0.2) },
    { mat: "ceramic", geo: place(cylinder(0.205, 0.205, 0.02, 64), { scale: [1, 1, 1.3], pos: [0, 0.42, 0.08] }) },
    { mat: "ceramic", geo: roundedBox(0.3, 0.35, 0.16, 0.05, 0.02).translate(0, 0.02, -0.17) },
    { mat: "chrome", geo: place(cylinder(0.03, 0.03, 0.01), { pos: [0, 0.785, -0.2] }) },
  ],
  // Tall arc basin mixer, chrome
  "arc-basin-mixer": () => [
    { mat: "chrome", geo: place(cylinder(0.035, 0.04, 0.02), { pos: [0, 0.01, 0] }) },
    { mat: "chrome", geo: place(cylinder(0.024, 0.026, 0.3), { pos: [0, 0.17, 0] }) },
    { mat: "chrome", geo: tube([[0, 0.31, 0], [0, 0.4, 0.04], [0, 0.42, 0.12], [0, 0.38, 0.2], [0, 0.33, 0.22]], 0.014) },
    { mat: "chrome", geo: place(cylinder(0.016, 0.016, 0.02), { pos: [0, 0.325, 0.222] }) },
    { mat: "chrome", geo: place(cylinder(0.026, 0.026, 0.05), { rot: [0, 0, Math.PI / 2], pos: [0.045, 0.24, 0] }) },
    { mat: "chrome", geo: roundedBox(0.11, 0.012, 0.022, 0.008, 0.004).translate(0.1, 0.25, 0) },
  ],
  // Square single-lever mixer, brushed gold
  "cubo-square-mixer": () => [
    { mat: "gold", geo: roundedBox(0.06, 0.02, 0.06, 0.008, 0.004) },
    { mat: "gold", geo: roundedBox(0.045, 0.2, 0.045, 0.006, 0.004).translate(0, 0.02, 0) },
    { mat: "gold", geo: roundedBox(0.04, 0.03, 0.16, 0.006, 0.004).translate(0, 0.19, 0.08) },
    { mat: "gold", geo: roundedBox(0.03, 0.08, 0.012, 0.004, 0.003).translate(0, 0.22, -0.01) },
  ],
  // Wall-mounted rain shower
  "halo-rain-shower": () => [
    { mat: "chrome", geo: place(cylinder(0.04, 0.04, 0.02), { rot: [Math.PI / 2, 0, 0], pos: [0, 0.6, -0.3] }) },
    { mat: "chrome", geo: tube([[0, 0.6, -0.3], [0, 0.62, -0.1], [0, 0.6, 0.05], [0, 0.56, 0.1]], 0.012) },
    { mat: "chrome", geo: place(cylinder(0.15, 0.15, 0.012, 96), { pos: [0, 0.545, 0.12] }) },
    { mat: "gunmetal", geo: place(cylinder(0.13, 0.13, 0.004, 96), { pos: [0, 0.537, 0.12] }) },
  ],
  // Thermostatic shower column
  "linea-shower-column": () => [
    { mat: "gunmetal", geo: place(cylinder(0.012, 0.012, 1.1), { pos: [0, 0.55, 0] }) },
    { mat: "gunmetal", geo: roundedBox(0.3, 0.07, 0.1, 0.02, 0.01).translate(0, 0.3, 0.02) },
    { mat: "gunmetal", geo: tube([[0, 1.1, 0], [0, 1.15, 0.1], [0, 1.12, 0.25]], 0.012) },
    { mat: "gunmetal", geo: roundedBox(0.26, 0.012, 0.26, 0.03, 0.004).translate(0, 1.09, 0.3) },
    { mat: "gunmetal", geo: place(cylinder(0.02, 0.014, 0.2), { pos: [0.08, 0.6, 0.04], rot: [0, 0, 0.15] }) },
    { mat: "gunmetal", geo: place(cylinder(0.04, 0.03, 0.03), { pos: [0.095, 0.71, 0.04] }) },
  ],
  // Freestanding oval tub
  "lune-freestanding-tub": () => [
    {
      mat: "ceramic",
      geo: lathe([[0, 0], [0.36, 0], [0.4, 0.05], [0.44, 0.3], [0.46, 0.56], [0.455, 0.58], [0.43, 0.575], [0.41, 0.3], [0.37, 0.1], [0.3, 0.07], [0, 0.07]], 128).scale(1.85, 1, 1),
    },
    { mat: "chrome", geo: place(cylinder(0.03, 0.03, 0.006), { pos: [0.4, 0.073, 0] }) },
  ],
  // Rectangular built-in tub with sage finish
  "cove-rectangular-tub": () => [
    ...vessel(1.6, 0.55, 0.75, 0.12, 0.06).map((geo) => ({ geo, mat: "sage" as MatKey })),
    { mat: "gold", geo: place(cylinder(0.03, 0.03, 0.006), { pos: [0.6, 0.065, 0] }) },
  ],
  // 3x3 large-format marble tiles
  "marmo-statuario-tile": () => {
    const parts: Part[] = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        parts.push({ mat: (i + j) % 2 ? "marble" : "ceramic", geo: roundedBox(0.6, 0.012, 0.6, 0.004, 0.002).translate((i - 1) * 0.605, 0, (j - 1) * 0.605) });
    parts.push({ mat: "stone", geo: roundedBox(1.84, 0.006, 1.84, 0.004, 0.002).translate(0, -0.004, 0) });
    return parts;
  },
  // Hexagonal terracotta mosaic
  "terra-hex-mosaic": () => {
    const parts: Part[] = [];
    const r = 0.1;
    const w = Math.sqrt(3) * r;
    for (let row = -3; row <= 3; row++)
      for (let col = -3; col <= 3; col++) {
        const x = col * (w + 0.008) + (row % 2 ? (w + 0.008) / 2 : 0);
        const z = row * (1.5 * r + 0.008);
        if (Math.hypot(x, z) > 0.62) continue;
        const mat: MatKey = (row * 7 + col * 3) % 5 === 0 ? "ceramic" : "terracotta";
        parts.push({ mat, geo: place(cylinder(r, r, 0.014, 6), { pos: [x, 0.007, z], rot: [0, Math.PI / 6, 0] }) });
      }
    parts.push({ mat: "stone", geo: place(cylinder(0.66, 0.66, 0.006, 64), { pos: [0, -0.003, 0] }) });
    return parts;
  },
};

export const MODEL_SLUGS = Object.keys(builders);

async function writeGlb(slug: string, parts: Part[]) {
  // Normalise: all non-indexed with position/normal/uv, then group by material.
  const byMat = new Map<MatKey, THREE.BufferGeometry[]>();
  for (const { geo, mat } of parts) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.getAttribute("uv")) {
      const count = g.getAttribute("position").count;
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    g = g.clone();
    byMat.set(mat, [...(byMat.get(mat) ?? []), g]);
  }

  // Centre on X/Z, rest on the ground (y = 0), fit in a 1-unit box.
  const merged = new Map<MatKey, THREE.BufferGeometry>();
  const box = new THREE.Box3();
  for (const [mat, geos] of byMat) {
    const g = mergeGeometries(geos, false)!;
    g.computeBoundingBox();
    box.union(g.boundingBox!);
    merged.set(mat, g);
  }
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z);

  const doc = new Document();
  const buffer = doc.createBuffer();
  const mesh = doc.createMesh(slug);

  for (const [matKey, g] of merged) {
    g.translate(-center.x, -box.min.y, -center.z);
    g.scale(scale, scale, scale);
    const def = MATERIALS[matKey];
    const material = doc
      .createMaterial(matKey)
      .setBaseColorFactor([...def.color, def.alpha ?? 1])
      .setMetallicFactor(def.metal)
      .setRoughnessFactor(def.rough)
      .setDoubleSided(true);
    if (def.alpha) material.setAlphaMode("BLEND");

    const attr = (name: string, type: "VEC3" | "VEC2") =>
      doc
        .createAccessor()
        .setType(type)
        .setArray(new Float32Array(g.getAttribute(name).array))
        .setBuffer(buffer);

    mesh.addPrimitive(
      doc
        .createPrimitive()
        .setAttribute("POSITION", attr("position", "VEC3"))
        .setAttribute("NORMAL", attr("normal", "VEC3"))
        .setAttribute("TEXCOORD_0", attr("uv", "VEC2"))
        .setMaterial(material),
    );
  }

  const node = doc.createNode(slug).setMesh(mesh);
  doc.createScene(slug).addChild(node);
  const file = path.join(OUT_DIR, `${slug}.glb`);
  await new NodeIO().write(file, doc);
  return file;
}

await mkdir(OUT_DIR, { recursive: true });
for (const [slug, build] of Object.entries(builders)) {
  const file = await writeGlb(slug, build());
  console.log("✓", path.relative(process.cwd(), file));
}
