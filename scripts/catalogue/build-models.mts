// Builds a .glb 3D model for every catalogue product from its brochure dimensions.
// Run: npm run catalogue:models  → public/catalogue/models/<slug>.glb
//
// Models are parametric (lofted superellipse sections sized from the real W × D × H in mm), shaped per
// product type and style. They are accurate in proportion, not photogrammetry scans: when a scanned or
// CAD-exported GLB of a product exists, upload it in Admin → Products and it replaces this one.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Document, NodeIO } from "@gltf-transform/core";
import { catalogueProducts, type CatalogueProduct } from "../../prisma/catalogue";

const OUT_DIR = path.resolve("public/catalogue/models");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;

type Mat = { color: string; metal: number; rough: number };
const M = {
  ceramic: { color: "#f6f5f2", metal: 0, rough: 0.14 },
  chrome: { color: "#e3e6ea", metal: 1, rough: 0.08 },
  dark: { color: "#2b2d31", metal: 0, rough: 0.5 },
  plastic: { color: "#f1f1ee", metal: 0, rough: 0.35 },
  blue: { color: "#2f8fd0", metal: 0, rough: 0.35 },
  ivory: { color: "#e9dcc2", metal: 0, rough: 0.55 },
} satisfies Record<string, Mat>;
const glossy = (color: string): Mat => ({ color, metal: 0, rough: 0.12 });

type Part = { geo: THREE.BufferGeometry; mat: Mat };

// ---------- geometry helpers ----------

/** A horizontal superellipse ring section. n = 2 ellipse, ~4 squircle, ≥8 rounded rectangle. */
type Section = { y: number; w: number; d: number; n?: number; cx?: number; cz?: number };
const SEG = 60;

function ring(s: Section, n: number) {
  const pts: THREE.Vector3[] = [];
  const e = 2 / (s.n ?? n);
  for (let i = 0; i < SEG; i++) {
    const t = (i / SEG) * Math.PI * 2;
    const c = Math.cos(t), si = Math.sin(t);
    pts.push(new THREE.Vector3((s.cx ?? 0) + (s.w / 2) * Math.sign(c) * Math.abs(c) ** e, s.y, (s.cz ?? 0) + (s.d / 2) * Math.sign(si) * Math.abs(si) ** e));
  }
  return pts;
}

function cap(r: THREE.Vector3[], up: boolean) {
  const c = r.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(r.length);
  const pos: number[] = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    const tri = up ? [c, b, a] : [c, a, b];
    for (const p of tri) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Smooth surface through consecutive rings, optional flat caps. */
function loft(sections: Section[], n = 4, opts: { bottom?: boolean; top?: boolean } = { bottom: true, top: true }) {
  const rings = sections.map((s) => ring(s, n));
  const pos: number[] = [];
  const idx: number[] = [];
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < SEG; i++) {
      const a = k * SEG + i, b = k * SEG + ((i + 1) % SEG), c = (k + 1) * SEG + i, d = (k + 1) * SEG + ((i + 1) % SEG);
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = [g];
  if (opts.bottom !== false) out.push(cap(rings[0], false));
  if (opts.top !== false) out.push(cap(rings[rings.length - 1], true));
  return out;
}

/** Hollow vessel: outer sections bottom→top, inner sections top→bottom (inner floor capped). */
function shell(outer: Section[], inner: Section[], n = 4) {
  const [side] = loft([...outer, ...inner], n, { bottom: false, top: false });
  return [side, cap(ring(outer[0], outer[0].n ?? n), false), cap(ring(inner[inner.length - 1], inner[inner.length - 1].n ?? n), true)];
}

const box = (w: number, h: number, d: number, n = 10, y = 0, cx = 0, cz = 0) =>
  loft([{ y, w, d, cx, cz }, { y: y + h, w, d, cx, cz }], n);

function cyl(r: number, h: number, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], r2 = r) {
  const g = new THREE.CylinderGeometry(r, r2, h, 40);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  return g;
}

function tube(points: [number, number, number][], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 64, radius, 28, false);
}

const parts = (geos: THREE.BufferGeometry[], mat: Mat): Part[] => geos.map((geo) => ({ geo, mat }));
const moved = (ps: Part[], x: number, y = 0, z = 0) => ps.map((p) => ({ ...p, geo: p.geo.clone().translate(x, y, z) }));

function faucet(x: number, y: number, z: number, h = 0.16): Part[] {
  return parts(
    [
      cyl(0.022, 0.012, [x, y + 0.006, z]),
      cyl(0.015, h, [x, y + h / 2, z]),
      tube([[x, y + h - 0.01, z], [x, y + h + 0.02, z + 0.03], [x, y + h + 0.015, z + 0.1]], 0.011),
      cyl(0.012, 0.02, [x, y + h + 0.005, z + 0.1]),
      cyl(0.009, 0.07, [x, y + h - 0.02, z - 0.03], [Math.PI / 2.6, 0, 0]),
    ],
    M.chrome,
  );
}

// ---------- product builders (all sizes in metres) ----------

const STYLE_N = { square: 5, soft: 3.4, round: 2.2 } as const;

function onePiece(L: number, W: number, H: number, style: keyof typeof STYLE_N, body: Mat, accent: Mat): Part[] {
  const n = STYLE_N[style];
  const seatY = H * 0.53;
  const tankD = L * 0.27;
  const tankZ = -L / 2 + tankD / 2;
  return [
    ...parts(
      loft(
        [
          { y: 0, w: W * 0.6, d: L * 0.56, cz: -L * 0.1 },
          { y: H * 0.2, w: W * 0.64, d: L * 0.6, cz: -L * 0.07 },
          { y: H * 0.38, w: W * 0.86, d: L * 0.82, cz: -L * 0.01 },
          { y: seatY - 0.02, w: W * 0.98, d: L * 0.9, cz: L * 0.03 },
          { y: seatY, w: W * 0.97, d: L * 0.89, cz: L * 0.03 },
        ],
        n,
      ),
      body,
    ),
    // seat + lid
    ...parts(loft([{ y: seatY, w: W * 0.94, d: L * 0.74, cz: L * 0.1 }, { y: seatY + 0.022, w: W * 0.93, d: L * 0.73, cz: L * 0.1 }], n * 0.9), body === accent ? M.ceramic : accent),
    ...parts(loft([{ y: seatY + 0.022, w: W * 0.92, d: L * 0.72, cz: L * 0.1 }, { y: seatY + 0.04, w: W * 0.88, d: L * 0.69, cz: L * 0.1 }], n * 0.9), accent),
    // cistern
    ...parts(
      loft(
        [
          { y: seatY - 0.06, w: W * 0.9, d: tankD, cz: tankZ },
          { y: H - 0.02, w: W * 0.92, d: tankD, cz: tankZ },
          { y: H, w: W * 0.9, d: tankD * 0.94, cz: tankZ },
        ],
        Math.max(n, 3),
      ),
      body,
    ),
    { geo: cyl(0.028, 0.012, [0, H + 0.004, tankZ]), mat: M.chrome },
  ];
}

function wallHung(L: number, W: number, H: number, style: "square" | "round"): Part[] {
  const n = style === "square" ? 5 : 2.3;
  const top = H + 0.18; // mounted at seat height
  const bottom = 0.18;
  return [
    ...parts(
      loft(
        [
          { y: bottom, w: W * 0.5, d: L * 0.55, cz: -L * 0.2 },
          { y: bottom + H * 0.15, w: W * 0.78, d: L * 0.82, cz: -L * 0.08 },
          { y: bottom + H * 0.6, w: W * 0.98, d: L * 0.98, cz: 0 },
          { y: top - 0.025, w: W, d: L, cz: 0 },
        ],
        n,
      ),
      M.ceramic,
    ),
    ...parts(loft([{ y: top - 0.025, w: W * 0.97, d: L * 0.95, cz: L * 0.02 }, { y: top, w: W * 0.94, d: L * 0.93, cz: L * 0.02 }], n), M.ceramic),
    ...parts(box(W * 0.85, H * 0.9, 0.02, 10, bottom + H * 0.05, 0, -L / 2 - 0.01), M.ceramic),
  ];
}

function ewc(L: number, W: number, H: number, trap: "S" | "P"): Part[] {
  const seatY = H - 0.035;
  const ps: Part[] = [
    ...parts(
      loft(
        [
          { y: 0, w: W * 0.55, d: L * 0.5, cz: -L * 0.12 },
          { y: H * 0.35, w: W * 0.5, d: L * 0.5, cz: -L * 0.06 },
          { y: H * 0.72, w: W * 0.8, d: L * 0.78, cz: 0 },
          { y: seatY, w: W * 0.9, d: L * 0.86, cz: L * 0.03 },
        ],
        2.2,
      ),
      M.ceramic,
    ),
    ...parts(loft([{ y: seatY, w: W * 0.92, d: L * 0.86, cz: L * 0.05 }, { y: H, w: W * 0.9, d: L * 0.84, cz: L * 0.05 }], 2.2), M.ceramic),
    ...parts(box(W * 0.45, 0.03, 0.05, 8, seatY - 0.005, 0, -L * 0.42), M.ceramic),
  ];
  const r = 0.045;
  if (trap === "P") ps.push({ geo: tube([[0, H * 0.3, -L * 0.25], [0, H * 0.3, -L * 0.45], [0, H * 0.3, -L * 0.55]], r), mat: M.ceramic });
  else ps.push({ geo: tube([[0, H * 0.3, -L * 0.2], [0, H * 0.25, -L * 0.36], [0, H * 0.05, -L * 0.4], [0, 0.002, -L * 0.4]], r), mat: M.ceramic });
  return ps;
}

const BASIN_N = { rect: 8, soft: 3.6, oval: 2, round: 2.3, corner: 2.1 } as const;

function basinBowl(W: number, D: number, H: number, shape: keyof typeof BASIN_N, y0 = 0, mat: Mat = M.ceramic, deck = false): Part[] {
  const n = BASIN_N[shape];
  const t = 0.012;
  const bowlD = deck ? D * 0.78 : D;
  const bz = deck ? (D - bowlD) / 2 : 0;
  const ps = parts(
    shell(
      [
        { y: y0, w: W * 0.8, d: D * 0.8 },
        { y: y0 + H * 0.35, w: W * 0.96, d: D * 0.96 },
        { y: y0 + H, w: W, d: D },
      ],
      [
        { y: y0 + H, w: W - t * 2, d: bowlD - t * 2, cz: bz },
        { y: y0 + H * 0.55, w: (W - t * 2) * 0.94, d: (bowlD - t * 2) * 0.92, cz: bz },
        { y: y0 + H * 0.22, w: W * 0.6, d: bowlD * 0.56, cz: bz, n: Math.min(n, 3) },
      ],
      n,
    ),
    mat,
  );
  ps.push({ geo: cyl(0.022, 0.004, [0, y0 + H * 0.22 + 0.002, bz]), mat: M.chrome });
  return ps;
}

function basin(p: CatalogueProduct, W: number, D: number, H: number): Part[] {
  if (p.model.kind !== "basin") return [];
  const { mount, shape, tap } = p.model;
  if (mount === "top") {
    const ps = basinBowl(W, D, H, shape, 0, M.ceramic, !!tap);
    if (tap) ps.push(...faucet(0, H, -D / 2 + 0.05));
    else ps.push(...faucet(0, 0, -D / 2 - 0.06, H + 0.14));
    return ps;
  }
  if (mount === "wall") {
    const y0 = 0.25;
    const ps = basinBowl(W, D, H, shape, y0, M.ceramic, !!tap);
    ps.push(...parts([cyl(0.016, 0.22, [0, y0 - 0.1, -D * 0.05])], M.chrome));
    if (tap) ps.push(...faucet(0, y0 + H, -D / 2 + 0.045));
    return ps;
  }
  if (mount === "pedestal") {
    const bowlH = 0.18;
    const top = H - bowlH;
    const ps = basinBowl(W, D, bowlH, shape, top, M.ceramic, !!tap);
    ps.push(
      ...parts(
        loft(
          [
            { y: 0, w: W * 0.34, d: D * 0.36, cz: -D * 0.12 },
            { y: top * 0.5, w: W * 0.3, d: D * 0.32, cz: -D * 0.14 },
            { y: top + 0.03, w: W * 0.34, d: D * 0.38, cz: -D * 0.12 },
          ],
          3.2,
        ),
        M.ceramic,
      ),
    );
    if (tap) ps.push(...faucet(0, H, -D / 2 + 0.045));
    return ps;
  }
  // integrated: bowl with a flared half pedestal underneath
  const bowlH = 0.16;
  const top = H - bowlH;
  const n = BASIN_N[shape];
  const ps = basinBowl(W, D, bowlH, shape, top, M.ceramic, !!tap);
  ps.push(
    ...parts(
      loft(
        [
          { y: 0, w: W * 0.7, d: D * 0.5, cz: -D * 0.2 },
          { y: top * 0.45, w: W * 0.62, d: D * 0.55, cz: -D * 0.16 },
          { y: top + 0.02, w: W * 0.82, d: D * 0.82, cz: -D * 0.03 },
        ],
        n,
      ),
      M.ceramic,
    ),
  );
  if (tap) ps.push(...faucet(0, H, -D / 2 + 0.045));
  return ps;
}

function urinal(W: number, D: number, H: number, style: "flat" | "round"): Part[] {
  const n = style === "flat" ? 3 : 2.2;
  // Built facing up, then rotated so the opening faces the front (+Z).
  const geos = shell(
    [
      { y: 0, w: W * 0.86, d: H * 0.92, cz: 0 },
      { y: D * 0.5, w: W, d: H, cz: 0 },
      { y: D, w: W * 0.94, d: H * 0.96, cz: -H * 0.01 },
    ],
    [
      { y: D, w: W * 0.76, d: H * 0.72, cz: H * 0.06 },
      { y: D * 0.45, w: W * 0.66, d: H * 0.62, cz: H * 0.04 },
      { y: D * 0.22, w: W * 0.5, d: H * 0.42, cz: H * 0.02 },
    ],
    n,
  ).map((g) => g.rotateX(Math.PI / 2));
  return [...parts(geos, M.ceramic), { geo: cyl(0.016, 0.06, [0, H / 2 + 0.03, D * 0.3]), mat: M.chrome }];
}

function pan(L: number, W: number, H: number): Part[] {
  // Rectangular top plate flowing into an oval bowl (the rim strip between the rings is the flat plate).
  const ps = parts(
    shell(
      [
        { y: 0, w: W * 0.42, d: L * 0.5, cz: -L * 0.05, n: 2 },
        { y: H * 0.7, w: W * 0.6, d: L * 0.8, n: 3 },
        { y: H - 0.035, w: W, d: L, n: 10 },
        { y: H, w: W, d: L, n: 10 },
      ],
      [
        { y: H, w: W * 0.42, d: L * 0.74, cz: -L * 0.02, n: 2.1 },
        { y: H * 0.55, w: W * 0.36, d: L * 0.6, cz: -L * 0.04, n: 2.1 },
        { y: H * 0.15, w: W * 0.2, d: L * 0.3, cz: -L * 0.1, n: 2 },
      ],
      3,
    ),
    M.ceramic,
  );
  // Foot rests (ribs) on both sides of the bowl
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) ps.push(...parts(box(W * 0.2, 0.008, 0.012, 6, H, side * W * 0.34, -L * 0.25 + i * L * 0.075), M.ceramic));
  return ps;
}

function tank(style: 1 | 2 | 3): Part[] {
  if (style === 2) {
    return [...parts(box(0.3, 0.42, 0.12, 14), M.plastic), ...parts(box(0.09, 0.05, 0.01, 10, 0.3, 0, 0.065), M.chrome)];
  }
  const ps = parts(loft([{ y: 0.04, w: 0.42, d: 0.15 }, { y: 0.3, w: 0.44, d: 0.16 }, { y: 0.34, w: 0.43, d: 0.15 }], 8), M.plastic);
  ps.push(...parts([cyl(0.012, 0.05, [-0.08, 0.02, 0]), cyl(0.02, 0.05, [0.05, 0.02, 0])], M.plastic));
  if (style === 1) ps.push(...parts(box(0.012, 0.02, 0.07, 6, 0.27, 0.23, 0.03), M.chrome));
  if (style === 3) {
    ps.push(...parts(box(0.445, 0.008, 0.165, 10, 0.16), M.dark));
    for (let i = 0; i < 4; i++) ps.push(...parts([tube([[-0.2, 0.2 + i * 0.03, 0.08], [0, 0.215 + i * 0.03, 0.085], [0.2, 0.2 + i * 0.03, 0.08]], 0.006)], M.plastic));
  }
  ps.push(...parts([cyl(0.025, 0.01, [0.1, 0.345, 0])], M.chrome));
  return ps;
}

function fitting(): Part[] {
  return [
    ...parts([cyl(0.04, 0.2, [-0.12, 0.1, 0])], M.plastic),
    ...parts([cyl(0.045, 0.03, [-0.12, 0.015, 0])], M.blue),
    ...parts([cyl(0.012, 0.3, [0.06, 0.15, 0]), cyl(0.012, 0.16, [0.12, 0.26, 0], [0, 0, Math.PI / 2])], M.plastic),
    ...parts(box(0.07, 0.06, 0.05, 4, 0.23, 0.22, 0), M.blue),
    ...parts([cyl(0.03, 0.012, [-0.12, 0.25, 0]), cyl(0.006, 0.08, [-0.1, 0.21, 0])], M.chrome),
  ];
}

function trap(type: "P" | "S"): Part[] {
  const r = 0.05;
  const socket = cyl(0.075, 0.07, [0, 0.27, 0], [0, 0, 0], 0.07);
  if (type === "P") return parts([socket, tube([[0, 0.24, 0], [0, 0.14, 0], [0, 0.1, 0.06], [0, 0.12, 0.16], [0, 0.12, 0.3]], r), cyl(0.065, 0.06, [0, 0.12, 0.32], [Math.PI / 2, 0, 0])], M.ivory);
  return parts([socket, tube([[0, 0.24, 0], [0, 0.12, 0], [0, 0.06, 0.08], [0, 0.12, 0.17], [0, 0.22, 0.2], [0, 0.12, 0.25], [0, 0.02, 0.26]], r)], M.ivory);
}

function orbitSet(body: Mat, accent: Mat): Part[] {
  const ped = basinBowl(0.5, 0.4, 0.17, "oval", 0.67, body).concat(
    parts(loft([{ y: 0, w: 0.2, d: 0.17, cz: -0.06 }, { y: 0.7, w: 0.17, d: 0.15, cz: -0.06 }], 3), body),
  );
  const wc = onePiece(0.66, 0.38, 0.72, "round", body, body);
  const integ = parts(loft([{ y: 0, w: 0.3, d: 0.28 }, { y: 0.55, w: 0.36, d: 0.34 }, { y: 0.84, w: 0.42, d: 0.4 }], 4), body).concat(
    parts(shell([{ y: 0.84, w: 0.42, d: 0.4 }, { y: 0.86, w: 0.42, d: 0.4 }], [{ y: 0.86, w: 0.36, d: 0.34 }, { y: 0.72, w: 0.3, d: 0.28 }], 4), body),
  );
  // gold accent lines
  const lines = parts([tube([[-0.12, 0.05, 0.1], [-0.12, 0.6, 0.12]], 0.006), tube([[0.6, 0.05, 0.16], [0.6, 0.8, 0.21]], 0.006)], { ...accent, metal: 1, rough: 0.25 });
  return [...moved(ped, -0.62), ...wc, ...moved(integ, 0.62), ...lines];
}

function build(p: CatalogueProduct): Part[] {
  const [a, b, c] = (p.mm ?? [520, 360, 360]).map((v) => v / 1000);
  const body = p.modelColor ? glossy(p.modelColor) : M.ceramic;
  const accent = p.modelColor2 ? glossy(p.modelColor2) : body;
  const m = p.model;
  switch (m.kind) {
    case "onepiece":
      return onePiece(a, b, c, m.style, body, accent);
    case "wallhung":
      return wallHung(a, b, c, m.style);
    case "ewc":
      return ewc(a, b, c, m.trap);
    case "basin":
      return basin(p, ...((p.mm ? [a, b, c] : m.mount === "top" ? [0.5, 0.38, 0.14] : [0.45, 0.35, 0.14]) as [number, number, number]));
    case "urinal":
      return urinal(a, b, c, m.style);
    case "pan":
      return pan(a, b, c);
    case "tank":
      return tank(m.style);
    case "fitting":
      return fitting();
    case "trap":
      return trap(m.type);
    case "set":
      return orbitSet(body, accent);
  }
}

// ---------- GLB writer ----------

async function writeGlb(slug: string, ps: Part[]) {
  const byMat = new Map<string, { mat: Mat; geos: THREE.BufferGeometry[] }>();
  for (const { geo, mat } of ps) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    g = g.clone();
    const key = `${mat.color}|${mat.metal}|${mat.rough}`;
    const entry = byMat.get(key) ?? { mat, geos: [] };
    entry.geos.push(g);
    byMat.set(key, entry);
  }

  // Centre on X/Z, stand on y = 0, fit in a 1-unit box.
  const merged: { mat: Mat; g: THREE.BufferGeometry }[] = [];
  const bbox = new THREE.Box3();
  for (const { mat, geos } of byMat.values()) {
    const g = mergeGeometries(geos, false)!;
    g.computeBoundingBox();
    bbox.union(g.boundingBox!);
    merged.push({ mat, g });
  }
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z);

  const doc = new Document();
  const buffer = doc.createBuffer();
  const mesh = doc.createMesh(slug);
  merged.forEach(({ mat, g }, i) => {
    g.translate(-center.x, -bbox.min.y, -center.z);
    g.scale(scale, scale, scale);
    const col = new THREE.Color(mat.color).convertSRGBToLinear();
    const material = doc
      .createMaterial(`m${i}`)
      .setBaseColorFactor([col.r, col.g, col.b, 1])
      .setMetallicFactor(mat.metal)
      .setRoughnessFactor(mat.rough)
      .setDoubleSided(true);
    const attr = (name: string, type: "VEC3" | "VEC2") => doc.createAccessor().setType(type).setArray(new Float32Array(g.getAttribute(name).array)).setBuffer(buffer);
    mesh.addPrimitive(
      doc.createPrimitive().setAttribute("POSITION", attr("position", "VEC3")).setAttribute("NORMAL", attr("normal", "VEC3")).setAttribute("TEXCOORD_0", attr("uv", "VEC2")).setMaterial(material),
    );
  });
  doc.createScene(slug).addChild(doc.createNode(slug).setMesh(mesh));
  const file = path.join(OUT_DIR, `${slug}.glb`);
  await new NodeIO().write(file, doc);
  return file;
}

await mkdir(OUT_DIR, { recursive: true });
for (const p of catalogueProducts) {
  if (ONLY && !ONLY.includes(p.slug)) continue;
  const file = await writeGlb(p.slug, build(p));
  console.log("✓", path.relative(process.cwd(), file));
}
