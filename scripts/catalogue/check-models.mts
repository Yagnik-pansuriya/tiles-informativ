// Check the committed binary files, including the transforms seen by a GLB
// viewer. This script reads the catalogue and never connects to a database.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { NodeIO, type Node, type Primitive } from "@gltf-transform/core";
import { KHRMaterialsClearcoat, KHRMaterialsIOR } from "@gltf-transform/extensions";
import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh/src/index.js";
import { catalogueProducts, type CatalogueProduct } from "../../prisma/catalogue";

const { validateBytes } = createRequire(import.meta.url)("gltf-validator");
const io = new NodeIO().registerExtensions([KHRMaterialsClearcoat, KHRMaterialsIOR]);

function geometry(primitive: Primitive) {
  const g = new BufferGeometry();
  const position = primitive.getAttribute("POSITION")?.getArray();
  const index = primitive.getIndices()?.getArray();
  assert(position instanceof Float32Array);
  assert(index instanceof Uint16Array || index instanceof Uint32Array);
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setIndex(new BufferAttribute(index.slice(), 1));
  g.boundsTree = new MeshBVH(g);
  return g;
}

// Catalogue measurements describe the ceramic, including the wall plate
// and pedestal. Buttons, seats, caps and applied decoration can extend past it.
function bounds(node: Node) {
  const box = new Box3();
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!;
    box.expandByPoint(new Vector3().fromArray(pos.getMin([])));
    box.expandByPoint(new Vector3().fromArray(pos.getMax([])));
  }
  return box.applyMatrix4(new Matrix4().fromArray(node.getWorldMatrix()));
}

function checkDimensions(nodes: Node[], product: CatalogueProduct) {
  const { slug, model, mm } = product;
  if (!mm) return;
  const box = new Box3();
  for (const node of nodes) {
    if (
      !node.getMesh() ||
      /^(Seat_|Lid|Hinge_|Selloza_|Flush_|Full_Flush|Half_Flush|Button_Recess|Fixing_|Soap_|Side_Inlay|Hood_Edge|Water|Gold_Inlay)/.test(
        node.getName(),
      )
    )
      continue;
    box.union(bounds(node));
  }
  const [x, y, z] = box.getSize(new Vector3()).multiplyScalar(1000).toArray();
  const measured = ["basin", "urinal"].includes(model.kind) ? [x, z, y] : [z, x, y];
  for (const [i, value] of measured.entries()) {
    assert(Math.abs(value - mm[i]) < 1, slug + " measures " + measured.map((v) => v.toFixed(1)).join(" × ") + " mm, expected " + mm.join(" × "));
  }
}

const coveredBasins = {
  lenz: { z: 182.5, seatHeight: 14.5 },
  "gen-x": { z: 160, seatHeight: 14.5 },
  "mini-taj": { z: 180, seatHeight: 30.5 },
  swiften: { z: 187.5, seatHeight: 22.5 },
  sweets: { z: 152.5, seatHeight: 22.5 },
  rado: { z: 200, seatHeight: 29.5 },
  rocket: { z: 187.5, seatHeight: 24 },
  joy: { z: 190, seatHeight: 39.5 },
};

function hasCover(slug: string): slug is keyof typeof coveredBasins {
  return Object.hasOwn(coveredBasins, slug);
}

function checkCoveredBasin(slug: keyof typeof coveredBasins, basin: Node, cap: Node | undefined, tree: MeshBVH) {
  const { z, seatHeight } = coveredBasins[slug];
  assert.deepEqual(basin.getExtras().waste_mm, [0, z], slug + " waste position");
  assert(cap && cap.getMesh(), slug + " needs a separate drain cover");
  const cover = bounds(cap).applyMatrix4(new Matrix4().fromArray(basin.getWorldMatrix()).invert());
  const middle = cover.getCenter(new Vector3()).multiplyScalar(1000);
  assert(Math.hypot(middle.x, middle.z - z) < 0.1 && Math.abs(cover.min.y * 1000 - seatHeight) < 0.1, slug + " cover displaced");
  const distance = (origin: Vector3, direction: Vector3) => {
    const hit = tree.raycastFirst(new Ray(origin.multiplyScalar(0.001), direction), DoubleSide);
    assert(hit, slug + " missing surface");
    return hit.distance * 1000;
  };
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const radius = (y: number) => distance(new Vector3(0, y, z), out);
    assert(Math.abs(radius(6) - 22.5) < 0.05, slug + " waste must be 45 mm");
    const recess = slug === "sweets" ? 55 : 75;
    assert(Math.abs(radius(seatHeight) - recess / 2) < 0.05, slug + " recess must be " + recess + " mm");
  }

  if (slug === "joy") {
    // Both versions have the same estimated spans. Sample the shoulders
    // and lower wall as well so the old taper fails this check.
    const size = bounds(basin).getSize(new Vector3()).multiplyScalar(1000);
    assert(size.distanceTo(new Vector3(500, 145, 380)) < 0.1, "Joy body proportions");
    assert(Math.abs(cover.getSize(new Vector3()).x * 1000 - 69) < 0.25, "Joy cover diameter");
    for (const sign of [-1, 1]) {
      const outside = (x: number, y: number) =>
        200 - distance(new Vector3(x, y, z + sign * 200), new Vector3(0, 0, -sign));
      assert(Math.abs(outside(0, 10) - 183.4) < 1 && Math.abs(outside(0, 123) - 190) < 0.2, "Joy wall taper");
      for (const x of [-190, 190]) {
        assert(Math.abs(outside(x, 123) - 131) < 1, "Joy oval shoulders");
      }
      const rim = outside(0, 141) - distance(new Vector3(0, 141, z), new Vector3(0, 0, sign));
      assert(Math.abs(rim - 5.7) < 0.5, "Joy rim thickness");
      const floor = 150 - distance(new Vector3(sign * 150, 150, z), new Vector3(0, -1, 0));
      assert(floor > 41 && floor < 44, "Joy bowl floor");
    }
    return;
  }

  if (slug === "rocket") {
    // Rocket has no published dimensions. Guard the proportions fitted to
    // its wide image separately from the catalogue measurement checks.
    const size = bounds(basin).getSize(new Vector3()).multiplyScalar(1000);
    assert(size.distanceTo(new Vector3(600, 115, 375)) < 0.1, "Rocket body proportions");
    assert(Math.abs(cover.getSize(new Vector3()).x * 1000 - 61) < 0.25, "Rocket cover diameter");
    for (const sign of [-1, 1]) {
      const side = (y: number, depth = z) =>
        315 - distance(new Vector3(sign * 315, y, depth), new Vector3(-sign, 0, 0));
      assert(Math.abs(side(10) - 300) < 0.1 && Math.abs(side(105) - 300) < 0.1, "Rocket vertical walls");
      for (const end of [-1, 1]) {
        assert(Math.abs(side(85, z + end * (z - 10)) - 292) < 1, "Rocket corner profile");
      }
      const inside = distance(new Vector3(0, 107, z), new Vector3(0, 0, sign));
      assert(Math.abs(z - inside - 6.2) < 0.5, "Rocket thin rim without tap ledge");
      const floor = 120 - distance(new Vector3(sign * 205, 120, z), new Vector3(0, -1, 0));
      assert(floor > 27 && floor < 29, "Rocket bowl floor");
    }
    return;
  }

  if (slug === "rado") {
    // The waste is offset 7.5 mm toward the back. Sample the walls about
    // the plan centre independently of the drain and cover.
    for (const sign of [-1, 1]) {
      const side = (y: number, depth = 207.5) =>
        270 - distance(new Vector3(sign * 270, y, depth), new Vector3(-sign, 0, 0));
      assert(Math.abs(side(3) - 242) < 1 && Math.abs(side(20) - 252) < 1, "Rado inset foot");
      assert(Math.abs(side(124) - 255) < 0.5 && Math.abs(side(80, 15) - 234) < 3, "Rado side and corner");
      const inside = distance(new Vector3(0, 127, 207.5), new Vector3(0, 0, sign));
      assert(Math.abs(207.5 - inside - 7) < 1, "Rado narrow rim without tap ledge");
      const floor = 140 - distance(new Vector3(sign * 155, 140, z), new Vector3(0, -1, 0));
      assert(floor > 31 && floor < 34, "Rado bowl floor");
    }
    return;
  }

  if (slug === "sweets") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 39], "Sweets tap position");
    for (const sign of [-1, 1]) {
      const back = (x: number) => z - distance(new Vector3(sign * x, 110, z), new Vector3(0, 0, -1));
      assert(Math.abs(back(0) - 72) < 2 && Math.abs(back(75) - 72) < 2 && back(115) < 15, "Sweets tap block");
      const side = (y: number) => 210 - distance(new Vector3(sign * 210, y, z), new Vector3(-sign, 0, 0));
      assert(Math.abs(side(125) - 202.5) < 1 && Math.abs(side(33) - 181) < 2, "Sweets tapered sides");
      // A direct loft from the two rear pockets to the waste can fold
      // under the block. Each vertical ray must meet a single floor.
      for (const x of [70, 85, 95, 110, 125]) {
        for (const depth of [82, 95, 110]) {
          const ray = new Ray(new Vector3(sign * x, 120, depth).multiplyScalar(0.001), new Vector3(0, -1, 0));
          const hits = tree.raycast(ray, DoubleSide).filter((hit) => hit.distance < 0.115);
          assert(hits.length === 1 && hits[0].distance > 0.075, "Sweets floor folded or missing beside tap block");
        }
      }
    }
    return;
  }

  if (slug === "swiften") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 34], "Swiften tap position");
    // A full-width shelf blocks the two pockets to either side of the tap.
    for (const sign of [-1, 1]) {
      const back = (x: number) => z - distance(new Vector3(sign * x, 115, z), new Vector3(0, 0, -1));
      assert(Math.abs(back(0) - 77) < 2 && Math.abs(back(55) - 50) < 5 && back(130) < 12, "Swiften curved ledge");
      const side = (y: number) => 250 - distance(new Vector3(sign * 250, y, z), new Vector3(-sign, 0, 0));
      assert(Math.abs(side(125) - 240) < 1 && Math.abs(side(25) - 230) < 2, "Swiften side taper");
      const floor = 140 - distance(new Vector3(sign * 150, 140, z), new Vector3(0, -1, 0));
      assert(floor > 28 && floor < 35, "Swiften floor depth");
    }
    return;
  }

  if (slug === "mini-taj") {
    // Check the straight runs and the return at both ends. A simple ellipse
    // with the same dimensions would taper too early along the long walls.
    for (const sign of [-1, 1]) {
      const side = (x: number, y: number) => 200 - distance(new Vector3(x, y, z + sign * 200), new Vector3(0, 0, -sign));
      for (const x of [-200, -70, 0, 70, 200]) {
        assert(Math.abs(side(x, 85) - (Math.abs(x) === 200 ? 126 : 180)) < 1, "Mini Taj plan");
      }
      const lip = side(0, 140) - distance(new Vector3(0, 140, z), new Vector3(0, 0, sign));
      assert(lip > 5 && lip < 8, "Mini Taj rim thickness");
      assert(Math.abs(side(0, 6) - 118) < 2 && Math.abs(side(0, 50) - 180) < 1, "Mini Taj inset foot");
      const floor = 150 - distance(new Vector3(sign * 100, 150, z), new Vector3(0, -1, 0));
      assert(floor > 35 && floor < 43, "Mini Taj bowl floor");
    }
    return;
  }

  if (slug === "gen-x") {
    // Regression samples from revision 2. The earlier rim also passed an
    // overall size check but stayed too wide as it curved around each end.
    for (const sign of [-1, 1]) {
      const span = (y: number) => 240 - distance(new Vector3(sign * 240, y, z), new Vector3(-sign, 0, 0));
      const foot = span(10);
      const shoulder = span(80);
      assert(foot > 180 && foot < 192 && shoulder > 217 && shoulder < 225, "Gen-X wall slope");
      for (const side of [-1, 1]) {
        for (const [x, halfDepth] of [[140, 140], [170, 121], [190, 101], [210, 71]]) {
          const measured = 180 - distance(new Vector3(sign * x, 138, z + side * 180), new Vector3(0, 0, -side));
          assert(Math.abs(measured - halfDepth) < 2, `Gen-X rim at ${sign * x} mm, expected half-depth near ${halfDepth} mm`);
        }
      }
      const inner = distance(new Vector3(0, 35, z), new Vector3(sign, 0, 0));
      assert(inner > 182 && inner < 189, "Gen-X lower bowl width");
      const floor = 150 - distance(new Vector3(sign * 100, 150, z), new Vector3(0, -1, 0));
      assert(floor > 17 && floor < 30, "Gen-X bowl floor depth");
    }
    return;
  }

  // Probe all four outer faces at different heights. A tapered foot could
  // still pass the overall dimension check using the width of the rim.
  for (const y of [12, 60, 110]) {
    for (const offset of [-110, 0, 110]) {
      for (const sign of [-1, 1]) {
        const end = distance(new Vector3(sign * 315, y, 182.5 + offset), new Vector3(-sign, 0, 0));
        const side = distance(new Vector3(offset, y, 182.5 + sign * 192.5), new Vector3(0, 0, -sign));
        assert(Math.abs(end - 10) < 0.05 && Math.abs(side - 10) < 0.05, "Lenz sides must be vertical");
      }
    }
  }
}

// Probe the exported geometry including its supporting pieces. The inner
// rays must clear the ceramic and any fittings below the removable cover.
function checkBasins(nodes: Node[], slug: string, expected: number) {
  const basins = nodes.filter((n) => /^(Glazed_Basin|Orbit_Basin)$/.test(n.getName()));
  assert.equal(basins.length, expected, slug);
  for (const basin of basins) {
    const center = basin.getExtras().waste_mm;
    assert(Array.isArray(center) && center.length === 2 && center.every(Number.isFinite), slug);
    const parts = nodes.filter((n) => n.getMesh() && n.getParentNode() === basin.getParentNode());
    const covered = hasCover(slug);
    const cover = covered ? parts.find((n) => n.getName() === "Waste_Cap") : undefined;
    const solids = parts.flatMap((n) =>
      n
        .getMesh()!
        .listPrimitives()
        .map((prim) => ({
          node: n,
          tree: geometry(prim).boundsTree!,
          local: new Matrix4().fromArray(n.getWorldMatrix()).invert(),
        })),
    );
    if (covered) {
      const body = solids.find((s) => s.node === basin);
      assert(body, slug + " ceramic missing");
      checkCoveredBasin(slug, basin, cover, body.tree);
    }
    const world = new Matrix4().fromArray(basin.getWorldMatrix());
    const probe = (x: number, z: number) => {
      const ray = new Ray(new Vector3(x / 1000, 2, z / 1000), new Vector3(0, -1, 0)).applyMatrix4(world);
      return solids.filter((s) => s.tree.raycastFirst(ray.clone().applyMatrix4(s.local), DoubleSide));
    };
    for (const radius of [0, 20, 30]) {
      for (let i = 0; i < (radius ? 16 : 1); i++) {
        const t = (Math.PI * i) / 8;
        const hits = probe(center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t));
        if (radius < 22.5) {
          assert.equal(hits.length, cover ? 1 : 0, slug + " obstructed waste");
          if (cover) assert.equal(hits[0].node, cover, slug + " opening obstructed below the cover");
        } else {
          assert(
            hits.some((s) => s.node === basin),
            slug + " gap around waste",
          );
        }
      }
    }
    if (slug === "euro") {
      // Image 64 shows a rectangular hole extending far beyond the drain.
      // Check the full floor, even if an independent fitting hides the gap.
      assert.deepEqual(center, [0, 207.5], "Euro waste must be centred on the 415 mm body");
      for (let x = -160; x <= 160; x += 10) {
        for (let z = 140; z <= 340; z += 10) {
          if (Math.hypot(x, z - center[1]) <= 23) continue;
          assert(probe(x, z).some((s) => s.node === basin), `Euro floor gap at ${x}, ${z} mm`);
        }
      }
    }
    if (slug === "euro" || slug === "swiften" || slug === "sweets") {
      const tap = basin.getExtras().tap_mm;
      assert(Array.isArray(tap) && tap.length === 2 && tap.every(Number.isFinite));
      for (const [origin, radius] of [[tap, 17.5], [center, 22.5]] as const) {
        for (let i = 0; i < 32; i++) {
          const angle = (i * Math.PI) / 16;
          const at = (r: number) => probe(origin[0] + r * Math.cos(angle), origin[1] + r * Math.sin(angle));
          const inside = at(radius - 0.3);
          assert(inside.every((s) => origin === center && s.node === cover), slug + " bore obstructed");
          assert(at(radius + 0.3).some((s) => s.node === basin), slug + " bore too wide");
        }
      }
    }
  }
  return basins.length;
}

function checkClearance(nodes: Node[], slug: string) {
  const named = (name: string) => {
    const node = nodes.find((n) => n.getName() === name);
    assert(node, slug + " is missing " + name);
    return node;
  };
  const pivot = named("Lid_Pivot");
  const lid = named("Lid");
  assert.equal(lid.getParentNode(), pivot);
  const moving = [lid, ...nodes.filter((n) => n.getName() === "Lid_Strap")].map((n) => ({
    node: n,
    tree: geometry(n.getMesh()!.listPrimitives()[0]).boundsTree!,
  }));
  const solids = nodes.filter((node) =>
    /^(Seat_Ring|Seat_Post|Hinge_Bearing|Cistern_Body|Cistern_Lid|Ceramic_Body|.*Trap_Body|Hood_Edge|Side_Inlay)$/.test(node.getName()),
  );
  const obstacles = solids.flatMap((node) =>
    node
      .getMesh()!
      .listPrimitives()
      .map((part) => ({
        name: node.getName(),
        mesh: geometry(part),
        world: new Matrix4().fromArray(node.getWorldMatrix()),
      })),
  );
  assert(obstacles.length >= 2 && solids.includes(named("Seat_Ring")), slug);
  const body = solids.find((n) => /^(Ceramic_Body|.*Trap_Body)$/.test(n.getName()));
  assert(body, slug);
  const gap = bounds(named("Seat_Ring")).min.y - bounds(body).max.y;
  assert(gap > 0.003 && gap < 0.005, slug + " seat gap");
  const limit = Number(pivot.getExtras().openAngle ?? 100);
  assert(limit >= 90 && limit <= 110, slug + " lid angle");
  for (let angle = 0; angle <= limit; angle++) {
    const theta = (angle * Math.PI) / 360;
    pivot.setRotation([-Math.sin(theta), 0, 0, Math.cos(theta)]);
    for (const { node, tree } of moving) {
      const inverse = new Matrix4().fromArray(node.getWorldMatrix()).invert();
      for (const { name, mesh, world } of obstacles) {
        assert(
          !tree.intersectsGeometry(mesh, inverse.clone().multiply(world)),
          `${slug} ${node.getName()} intersects ${name} at ${angle} degrees`,
        );
      }
    }
  }
}

let models = 0,
  basins = 0,
  measured = 0,
  lids = 0;
for (const product of catalogueProducts) {
  if (product.category === "accessories") continue;
  const { slug, model, colours } = product;
  const file = `public/catalogue/models/${slug}.glb`;
  const bytes = await readFile(file);
  const { issues } = await validateBytes(new Uint8Array(bytes), { uri: file });
  assert.equal(issues.numWarnings + issues.numErrors, 0, slug + JSON.stringify(issues.messages.slice(0, 3)));
  const root = (await io.readBinary(bytes)).getRoot();
  const nodes = root.listNodes();
  const hasLid = ["onepiece", "wallhung", "ewc", "set"].includes(model.kind);
  assert.equal(root.listAnimations().length, hasLid ? 1 : 0, slug);
  assert.equal(nodes.filter((n) => n.getName() === "Selloza_Stamp").length, model.kind === "set" ? 3 : 1, slug);
  assert(!nodes.some((n) => /mixer|faucet|spout/i.test(n.getName())), slug);
  if (colours) {
    const meta = root.listScenes()[0].listChildren()[0].getExtras();
    assert.deepEqual(meta.colors, colours, slug);
    assert(colours[Number(meta.defaultColor)], slug + " default finish");
  }
  if (product.mm) {
    checkDimensions(nodes, product);
    measured++;
  }
  basins += checkBasins(nodes, slug, model.kind === "basin" ? 1 : model.kind === "set" ? 2 : 0);
  if (hasLid) {
    checkClearance(nodes, slug);
    lids++;
  }
  models++;
}
console.log(
  `Validated ${models} public models, ${measured} sets of catalogue dimensions and ${basins} basin wastes. Sampled ${lids} lids at one-degree intervals.`,
);
