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

function checkLenz(basin: Node, cap: Node | undefined, tree: MeshBVH) {
  assert(cap && cap.getMesh(), "Lenz needs a separate white drain cover");
  const cover = bounds(cap).applyMatrix4(new Matrix4().fromArray(basin.getWorldMatrix()).invert());
  const middle = cover.getCenter(new Vector3()).multiplyScalar(1000);
  assert(Math.hypot(middle.x, middle.z - 182.5) < 0.1 && cover.min.y > 0.013, "Lenz cover displaced or inside the bore");
  const distance = (origin: Vector3, direction: Vector3) => {
    const hit = tree.raycastFirst(new Ray(origin.multiplyScalar(0.001), direction), DoubleSide);
    assert(hit, "Missing Lenz surface");
    return hit.distance * 1000;
  };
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
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const radius = (y: number) => distance(new Vector3(0, y, 182.5), out);
    assert(Math.abs(radius(6) - 22.5) < 0.05, "Lenz waste must be 45 mm");
    assert(Math.abs(radius(14.5) - 37.5) < 0.05, "Lenz recess must be 75 mm");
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
    const cover = slug === "lenz" ? parts.find((n) => n.getName() === "Waste_Cap") : undefined;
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
    if (slug === "lenz") {
      assert.deepEqual(center, [0, 182.5], "Lenz waste must be centred");
      const body = solids.find((s) => s.node === basin);
      assert(body, "Lenz ceramic missing");
      checkLenz(basin, cover, body.tree);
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
          if (cover) assert.equal(hits[0].node, cover, "Only the removable cover may span the Lenz opening");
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
      const tap = basin.getExtras().tap_mm;
      assert(Array.isArray(tap) && tap.length === 2 && tap.every(Number.isFinite));
      for (const [origin, radius] of [[tap, 17.5], [center, 22.5]] as const) {
        for (let i = 0; i < 32; i++) {
          const angle = (i * Math.PI) / 16;
          const at = (r: number) => probe(origin[0] + r * Math.cos(angle), origin[1] + r * Math.sin(angle));
          assert.equal(at(radius - 0.3).length, 0, "Euro bore obstructed");
          assert(at(radius + 0.3).some((s) => s.node === basin), "Euro bore too wide");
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
