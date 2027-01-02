// Check the committed binary files, including the transforms seen by a GLB
// viewer. This script reads the catalogue and never connects to a database.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { NodeIO, type Node, type Primitive } from "@gltf-transform/core";
import { KHRMaterialsClearcoat, KHRMaterialsIOR } from "@gltf-transform/extensions";
import { Box3, BufferAttribute, BufferGeometry, Color, DoubleSide, Matrix4, Ray, Vector3 } from "three";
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
  // DOCX 42 requests the shorter Fine body in photo 48. Verify its
  // visual height independently and retain the printed dimension in the GLB.
  const expected = slug === "fine" ? [mm[0], mm[1], 255] : mm;
  if (slug === "fine") {
    assert.equal(nodes.find((n) => n.getName() === slug)?.getExtras().catalogue_height_mm, mm[2]);
  }
  for (const [i, value] of measured.entries()) {
    assert(Math.abs(value - expected[i]) < 1, slug + " measures " + measured.map((v) => v.toFixed(1)).join(" × ") + " mm, expected " + expected.join(" × "));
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
  inox: { z: 210, seatHeight: 27 },
  liza: { z: 160, seatHeight: 26 },
  mega: { z: 174, seatHeight: 64.5 },
  spicy: { z: 148, seatHeight: 57.5, outletHeight: 30 },
  stefin: { z: 148, seatHeight: 119.5, outletHeight: 54 },
  shipla: { z: 133, seatHeight: 46.5, outletHeight: 9 },
  sogo: { z: 132, seatHeight: 17.5, outletHeight: 5 },
  motto: { z: 320, seatHeight: 28.5 },
  kia: { z: 200, seatHeight: 735.5, outletHeight: 710 },
  icon: { z: 228, seatHeight: 724.5, outletHeight: 675 },
  salsa: { z: 193, seatHeight: 209.5, outletHeight: 183 },
  fine: { z: 178, seatHeight: 136.5, outletHeight: 103 },
};

function hasCover(slug: string): slug is keyof typeof coveredBasins {
  return Object.hasOwn(coveredBasins, slug);
}

function checkCoveredBasin(slug: keyof typeof coveredBasins, basin: Node, cap: Node | undefined, tree: MeshBVH) {
  const profile = coveredBasins[slug];
  const { z, seatHeight } = profile;
  const outletHeight = "outletHeight" in profile ? profile.outletHeight : 0;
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
    assert(Math.abs(radius(outletHeight + 6) - 22.5) < 0.05, slug + " waste must be 45 mm");
    const recess = slug === "sweets" ? 55 : 75;
    assert(Math.abs(radius(seatHeight) - recess / 2) < 0.05, slug + " recess must be " + recess + " mm");
  }

  if (slug === "shipla") {
    assert.deepEqual(basin.getExtras().tap_mm, [172, 50], "Shipla corner tap");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-45, 62], [45, 62]], "Shipla fixing centres");
    const top = (x: number, depth: number) => 140 - distance(new Vector3(x, 140, depth), new Vector3(0, -1, 0));
    for (const depth of [112, 143, 172]) {
      assert(top(185, depth) > (top(185, depth - 10) + top(185, depth + 10)) / 2 + 3, "Shipla molded soap ribs");
    }
    assert(top(150, 125) > top(150, 114) + 4, "Shipla soap ribs must curve toward the rear inside the bowl");
    assert(top(-182, 130) < 108 && top(-125, 130) > 54, "Shipla broad left ramp");
    assert(top(0, 235) > 110 && top(0, 190) < 69, "Shipla front wall must rise close to the rim");
    return;
  }

  if (slug === "sogo") {
    assert.deepEqual(basin.getExtras().tap_mm, [133, 47], "Sogo corner tap");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-65, 20], [65, 20]], "Sogo fixing centres");
    const top = (x: number, depth: number) => 140 - distance(new Vector3(x, 140, depth), new Vector3(0, -1, 0));
    assert(Math.abs(top(140, 73) - 130) < 0.1, "Sogo flat corner deck");
    assert(Math.abs(top(105, 110) - 66.8) < 1 && Math.abs(top(-150, 132) - 105.7) < 1, "Sogo straight bowl slopes");
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const bore = distance(new Vector3(133, 122, 47), new Vector3(dx, 0, dz));
      assert(Math.abs(bore - 17.5) < 0.1, "Sogo 35 mm corner tap bore");
      assert(top(133 + 17.2 * dx, 47 + 17.2 * dz) < 108, "Sogo tap must open into the underside cavity");
    }
    const rear = (x: number, y: number) => distance(new Vector3(x, y, -5), new Vector3(0, 0, 1)) - 5;
    for (const x of [-65, 65]) {
      assert(rear(x, 20) > 18, "Sogo mounting bore blocked");
      assert(rear(x, 30) < 0.1, "Sogo wall missing around mounting bore");
    }
    return;
  }

  if (slug === "motto") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 79], "Motto centered corner tap");
    const top = (x: number, depth: number) => 155 - distance(new Vector3(x, 155, depth), new Vector3(0, -1, 0));
    assert(Math.abs(top(0, 124) - 140) < 0.1, "Motto flat corner deck");
    assert(top(0, 193) < 90 && top(0, 419) > 137, "Motto bowl and rolled front rim");
    return;
  }

  if (slug === "fine") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 70], "Fine centred tap");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-62.5, 202], [62.5, 202]], "Fine fixing centres");
    const top = (x: number, depth: number) => 270 - distance(new Vector3(x, 270, depth), new Vector3(0, -1, 0));
    const rear = (x: number, y: number) => distance(new Vector3(x, y, -5), new Vector3(0, 0, 1)) - 5;
    const front = (y: number) => 410 - distance(new Vector3(0, y, 410), new Vector3(0, 0, -1));
    assert(rear(0, 150) > 80 && rear(0, 170) < 0.1, "Fine rear access opening");
    assert(Math.abs(front(15) - 297) < 1 && Math.abs(front(100) - 297) < 1, "Fine short lower wall");
    assert(top(0, 225) < 145 && top(0, 365) > 230, "Fine sloping bowl");
    for (const sign of [-1, 1]) {
      const side = (y: number) => 200 - distance(new Vector3(sign * 200, y, 100), new Vector3(-sign, 0, 0));
      for (const [y, half, depth] of [[15, 113, 297], [114, 115, 299], [150, 128, 318], [190, 147, 344], [230, 168, 373]]) {
        assert(Math.abs(side(y) - half) < 2 && Math.abs(front(y) - depth) < 2, "Fine shoulder profile at " + y + " mm");
      }
      for (const [x, depth] of [[0, 385], [100, 367], [150, 320], [170, 256], [170, 138], [90, 80]]) {
        assert(top(sign * x, depth) > 254, "Fine continuous rounded rim and tap shelf");
      }
      for (const [x, y] of [[62.5, 202], [139, 225]]) {
        assert(rear(sign * x, y) > 80 && rear(sign * x, y + 13) < 0.1, "Fine rear openings through mounting plate");
      }
    }
    return;
  }

  if (slug === "salsa") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 68], "Salsa centered tap");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-62.5, 300], [62.5, 300]], "Salsa fixing centres");
    const top = (x: number, depth: number) => 365 - distance(new Vector3(x, 365, depth), new Vector3(0, -1, 0));
    const rear = (x: number, y: number) => distance(new Vector3(x, y, -5), new Vector3(0, 0, 1)) - 5;
    assert(rear(0, 245) > 100 && rear(0, 265) < 0.1, "Salsa rear arch");
    assert(top(0, 315) < 220 && top(0, 408) > 320, "Salsa floor and front slope");
    for (let x = -200; x <= 200; x += 10) {
      assert(Math.abs(top(x, 433 - 9 * (x / 220) ** 2) - 350) < 0.1, "Salsa continuous front rim");
      assert(Math.abs(top(x, 110) - 350) < 0.1, "Salsa flat tap shelf");
    }
    for (const sign of [-1, 1]) {
      for (let depth = 120; depth <= 410; depth += 10) {
        assert(Math.abs(top(sign * 213, depth) - 350) < 0.1, "Salsa continuous side rim");
      }
      const side = (y: number) => 250 - distance(new Vector3(sign * 250, y, 185), new Vector3(-sign, 0, 0));
      assert(Math.abs(side(12) - 141) < 1 && Math.abs(side(175) - 157) < 2 && side(325) > 208, "Salsa flared shroud");
      const x = sign * 62.5;
      assert(rear(x, 300) > 100 && rear(x, 315) < 0.1, "Salsa mounting slot through rear plate");
    }
    return;
  }

  if (slug === "icon") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 66], "Icon centered tap");
    const top = (x: number, depth: number) => 860 - distance(new Vector3(x, 860, depth), new Vector3(0, -1, 0));
    const front = (x: number) => 430 - distance(new Vector3(x, 837, 430), new Vector3(0, 0, -1));
    assert(Math.abs(top(0, 100) - 845) < 0.1, "Icon rear shelf");
    assert(top(0, 300) < 740 && top(0, 386) > 830, "Icon floor and front lip");
    for (const sign of [-1, 1]) {
      assert(Math.abs(front(sign * 80) - 410) < 0.2, "Icon straight front section");
      assert(Math.abs(front(sign * 200) - 369) < 2, "Icon rounded front shoulders");
      assert(Math.abs(top(sign * 195, 210) - 795) < 2, "Icon sloping bowl sides");
    }
    return;
  }

  if (slug === "kia") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 46], "Kia centered tap");
    const top = (x: number, depth: number) => 855 - distance(new Vector3(x, 855, depth), new Vector3(0, -1, 0));
    assert(Math.abs(top(0, 80) - 840) < 0.1, "Kia rear shelf");
    assert(top(0, 383) > 825 && top(0, 293) < 760, "Kia thin rim and bowl");
    return;
  }

  if (slug === "stefin") {
    assert.deepEqual(basin.getExtras().fixings_mm, [[-65, 143], [65, 143]], "Stefin fixing centres");
    const top = (x: number, depth: number) => 210 - distance(new Vector3(x, 210, depth), new Vector3(0, -1, 0));
    const rear = (x: number, y: number) => {
      const ray = new Ray(new Vector3(x / 1000, y / 1000, -0.005), new Vector3(0, 0, 1));
      const hit = tree.raycastFirst(ray, DoubleSide);
      return hit ? hit.distance * 1000 - 5 : Infinity;
    };
    const front = (x: number) => 320 - distance(new Vector3(x, 196, 320), new Vector3(0, 0, -1));
    assert(Math.abs(front(0) - 310) < 0.2 && rear(0, 10) < 0.1, "Stefin nose and centre support");
    assert(Math.abs(cover.getSize(new Vector3()).x * 1000 - 53) < 0.2, "Stefin cover diameter");
    // The mixer is mounted on the wall. The ledge behind the oval is continuous.
    for (let x = -180; x <= 180; x += 10) assert(Math.abs(top(x, 32) - 192) < 0.5, "Stefin rear ledge");
    for (const sign of [-1, 1]) {
      assert(Math.abs(front(sign * 180) - 277) < 2, "Stefin curved rim");
      assert(rear(sign * 40, 10) === Infinity, "Stefin clearance beside centre support");
      assert(rear(sign * 170, 110) < 0.1 && rear(sign * 170, 100) > 1, "Stefin mounting plate wing");
      const slot = (dx: number, dy: number) => rear(sign * (65 + dx), 143 + dy);
      for (const dx of [-9, 0, 9]) assert(Math.abs(slot(dx, 0) - 38) < 0.1, "Stefin open mounting slots");
      assert(slot(0, -10) < 0.1 && slot(0, 10) < 0.1, "Stefin wall around mounting slots");
      for (const [x, depth, y] of [
        [60, 62, 183], [90, 100, 133], [60, 162, 121], [150, 162, 149],
        [90, 250, 177], [180, 174, 192], [219, 100, 198], [0, 291, 192],
      ]) {
        assert(Math.abs(top(sign * x, depth) - y) < 1.5, `Stefin bowl and ledge at ${sign * x}, ${depth} mm`);
      }
    }
    return;
  }

  if (slug === "spicy") {
    assert.deepEqual(basin.getExtras().tap_mm, [0, 49], "Spicy tap position");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-65, 96], [65, 96]], "Spicy fixing centres");
    const top = (x: number, depth: number) => 160 - distance(new Vector3(x, 160, depth), new Vector3(0, -1, 0));
    const rear = (x: number, y: number) => distance(new Vector3(x, y, -5), new Vector3(0, 0, 1)) - 5;
    const nose = (x: number) => 330 - distance(new Vector3(x, 142, 330), new Vector3(0, 0, -1));
    assert(Math.abs(nose(0) - 320) < 0.1 && rear(0, 49) > 70 && rear(0, 73) < 0.1, "Spicy bow and rear arch");
    assert(Math.abs(cover.getSize(new Vector3()).x * 1000 - 48) < 0.2, "Spicy cover diameter");
    for (const sign of [-1, 1]) {
      assert(Math.abs(nose(sign * 150) - 302) < 0.5, "Spicy curved front");
      assert(rear(sign * 120, 8) < 0.1, "Spicy support feet");
      const slot = (x: number, y: number) => rear(sign * (65 + x), 96 + y);
      assert(slot(-9, 0) > 70 && slot(9, 0) > 70 && slot(0, -9) < 0.1 && slot(0, 9) < 0.1, "Spicy rear slots");
      // Check both the bend under the shelf and the slope into the waste.
      for (const [x, depth, y] of [[50, 87, 71], [100, 87, 92], [155, 87, 123], [100, 185, 77], [100, 254, 99]]) {
        assert(Math.abs(top(sign * x, depth) - y) < 1.5, `Spicy bowl at ${sign * x}, ${depth} mm`);
      }
    }
    return;
  }

  if (slug === "mega") {
    const extras = basin.getExtras();
    assert.deepEqual(extras.tap_mm, [0, 62], "Mega tap position");
    assert.deepEqual(extras.fixings_mm, [[-65, 132], [65, 132]], "Mega fixing centres");
    assert.deepEqual(extras.port_mm, [-194, 142], "Mega third rear opening");
    const height = (x: number, depth: number) => 180 - distance(new Vector3(x, 180, depth), new Vector3(0, -1, 0));
    const rear = (x: number, y: number) => {
      const ray = new Ray(new Vector3(x / 1000, y / 1000, -0.005), new Vector3(0, 0, 1));
      const hit = tree.raycastFirst(ray, DoubleSide);
      return hit ? hit.distance * 1000 - 5 : Infinity;
    };
    assert(rear(-194, 142) > 18 && rear(-194, 152) < 0.1, "Mega side port");
    assert(rear(0, 97) > 80 && rear(0, 124) < 0.1, "Mega rear arch");
    assert(Math.abs(height(0, 360) - 155) < 1, "Mega lowered front lip");
    for (const sign of [-1, 1]) {
      const fixing = (dx: number, dy: number) => rear(sign * (65 + dx), 132 + dy);
      assert(fixing(-9, 0) > 85 && fixing(9, 0) > 85 && fixing(0, -9) < 0.1 && fixing(0, 9) < 0.1, "Mega open slots");
      assert(rear(sign * 142, 70) < 0.1, "Mega mounting foot");
      assert(height(sign * 200, 55) > 169 && Math.abs(height(sign * 100, 55) - 155) < 0.5, "Mega recessed shelf");
      // The rear crease rises into each wing, then falls away towards the waste.
      for (const [x, depth, y] of [[100, 127, 88], [166, 127, 137], [100, 208, 72], [166, 208, 106], [100, 302, 105]]) {
        assert(Math.abs(height(sign * x, depth) - y) < 1.5, `Mega bowl at ${sign * x}, ${depth} mm`);
      }
    }
    return;
  }

  if (slug === "inox" || slug === "liza") {
    const [tapZ, offset, height] = slug === "liza" ? [47, 65, 67] : [53, 85, 76];
    assert.deepEqual(basin.getExtras().tap_mm, [0, tapZ], slug + " tap position");
    assert.deepEqual(basin.getExtras().fixings_mm, [[-offset, height], [offset, height]], slug + " fixing centres");
    for (const sign of [-1, 1]) {
      // Each fixing must pass through the back plate into the access recess.
      const rear = (dy: number) => distance(new Vector3(offset * sign, height + dy, -5), new Vector3(0, 0, 1)) - 5;
      assert(rear(0) > (slug === "liza" ? 72 : 75) && rear(-10) < 0.1 && rear(10) < 0.1, slug + " rear fixing or surround");
      const side = (y: number) => 230 - distance(new Vector3(230 * sign, y, 120), new Vector3(-sign, 0, 0));
      if (slug === "liza") {
        assert(Math.abs(side(11) - 170.7) < 1 && Math.abs(side(104) - 182.5) < 0.2, "Liza side taper");
        assert(side(1) < 165, "Liza rounded base");
        // The outer silhouette cannot distinguish the old boxy bowl from
        // the narrower floor and rising sides in the product close-up.
        for (const [x, y] of [[50, 28], [90, 33], [120, 48], [145, 64], [165, 85]]) {
          const inner = 120 - distance(new Vector3(sign * x, 120, 110), new Vector3(0, -1, 0));
          assert(Math.abs(inner - y) < 1.5, `Liza inner curve at ${sign * x} mm`);
        }
        for (const [x, y] of [[40, 38], [90, 46], [120, 62], [145, 78]]) {
          const back = 130 - distance(new Vector3(sign * x, y, 130), new Vector3(0, 0, -1));
          assert(Math.abs(back - 86) < 1, "Liza inner rear wall must stay nearly vertical");
        }
      } else {
        assert(Math.abs(side(10) - 193.3) < 1 && Math.abs(side(134) - 217.5) < 0.2, "Inox side taper");
      }
    }
    const front = (y: number) => 330 - distance(new Vector3(0, y, 330), new Vector3(0, 0, -1));
    const floor = (depth: number) => 150 - distance(new Vector3(0, 150, depth), new Vector3(0, -1, 0));
    if (slug === "liza") {
      assert(Math.abs(front(11) - 251.8) < 1 && Math.abs(front(104) - 260) < 0.2, "Liza front taper");
      assert(Math.abs(cover.getSize(new Vector3()).x * 1000 - 47) < 0.2, "Liza low drain cover");
    } else {
      assert(Math.abs(front(10) - 300.4) < 1 && Math.abs(front(134) - 320) < 0.2, "Inox front taper");
    }
    assert(floor(z + 59) > floor(z + 50) && floor(z + 50) > floor(z + 43), slug + " floor must slope towards the drain");
    return;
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

function panProbe(nodes: Node[]) {
  const body = nodes.find(n => n.getName() === "Pan");
  assert(body, "Pan ceramic missing");
  const tree = geometry(body.getMesh()!.listPrimitives()[0]).boundsTree!;
  const hit = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const ray = new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz));
    return (tree.raycastFirst(ray, DoubleSide)?.distance ?? Infinity) * 1000;
  };
  return hit;
}

function checkCityPan(nodes: Node[]) {
  const hit = panProbe(nodes);
  const surface = (x: number, z: number) => 200 - hit(x, 200, z, 0, -1, 0);
  const length = hit(0, 145, 270, 0, 0, 1) + hit(0, 145, 270, 0, 0, -1);
  assert(Math.abs(length - 400) < 1, "City Pan opening length");
  assert(surface(0, 300) > 72 && surface(0, 300) < 90, "City Pan shallow bowl");
  assert(surface(0, 76) > 176 && surface(0, 76) < 180, "City Pan low rear lip");
  for (const side of [-1, 1]) {
    assert(Math.abs(hit(0, 145, 270, side, 0, 0) - 95) < 1, "City Pan opening width");
    assert(Math.abs(hit(side * 203, 0, 260, 0, 1, 0) - 125) < 1, "City Pan deck thickness");
    for (const z of [76, 260, 430]) {
      assert(Math.abs(hit(side * 166, 0, z, 0, 1, 0) - 156) < 1, "City Pan underside pocket");
    }
    // Check the angle on the exported surface at both ends of the ten flutes.
    for (let i = 0; i < 10; i++) {
      const z = 126 + 28.4 * i;
      assert(surface(side * 120, z + 6) > 177 && surface(side * 178, z - 5) > 177, "City Pan angled tread");
      assert(surface(side * 150, z + 14) < 173, "City Pan tread valley");
    }
  }
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16;
    const through = (r: number) => hit(r * Math.sin(angle), -1, 105 + r * Math.cos(angle), 0, 1, 0);
    // Probe the bore from below, since the rear lip overhangs the opening.
    assert(through(42) > 60 && through(49) < 2 && through(51) > 8, "City Pan 100 mm outlet collar");
  }
  assert(hit(0, -1, 105, 0, 1, 0) === Infinity, "City Pan open drain");
}

function checkOrissa20(nodes: Node[]) {
  const hit = panProbe(nodes);
  const surface = (x: number, z: number) => 300 - hit(x, 300, z, 0, -1, 0);
  const length = hit(0, 218, 270, 0, 0, 1) + hit(0, 218, 270, 0, 0, -1);
  assert(Math.abs(length - 400) < 1, "Orissa 20 opening length");
  assert(surface(0, 300) > 106 && surface(0, 300) < 115, "Orissa 20 bowl depth");
  assert(hit(0, 0, 400, 0, 1, 0) < 95 && hit(0, 0, 485, 0, 1, 0) > 100, "Orissa 20 rounded toe");
  for (const side of [-1, 1]) {
    const half = (z: number) => hit(0, 218, z, side, 0, 0);
    assert(Math.abs(half(200) - 102.5) < 0.5 && Math.abs(half(380) - 85) < 2, "Orissa 20 tapered opening");
    assert(Math.abs(hit(side * 202, 0, 260, 0, 1, 0) - 200) < 1, "Orissa 20 deck thickness");
    for (const z of [70, 300, 445]) {
      const ceiling = hit(side * 165, 0, z, 0, 1, 0);
      assert(ceiling > 233 && ceiling < 239, "Orissa 20 underside cavity");
    }
    // The two ends of each rib slope forward toward the outside edge.
    for (let i = 0; i < 10; i++) {
      const z = 149 + 31.3 * i;
      assert(surface(side * 122, z - 5) > 253 && surface(side * 175, z + 5) > 253, "Orissa 20 angled tread");
      assert(surface(side * 150, z + 15) < 246, "Orissa 20 tread spacing");
    }
  }
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16;
    const through = (r: number) => hit(r * Math.sin(angle), -1, 118 + r * Math.cos(angle), 0, 1, 0);
    assert(through(40) > 85 && through(49) < 2 && through(51) > 12, "Orissa 20 open 100 mm collar");
  }
  assert(hit(0, -1, 118, 0, 1, 0) === Infinity, "Orissa 20 clear outlet");
}

function checkOrissa23(nodes: Node[]) {
  const hit = panProbe(nodes);
  const length = hit(0, 243, 295, 0, 0, 1) + hit(0, 243, 295, 0, 0, -1);
  assert(Math.abs(length - 400) < 2, "Orissa 23 opening length");
  // Keep the spigot blended into the wider casting without shortening the toe.
  assert(hit(0, 60, 0, 0, 0, 1) < 75 && hit(0, 170, 0, 0, 0, 1) > 40, "Orissa 23 rear slope");
  assert(hit(0, 200, 590, 0, 0, -1) < 12, "Orissa 23 toe meets apron");
  for (const side of [-1, 1]) {
    assert(hit(side * 125, 0, 285, 0, 1, 0) < 145, "Orissa 23 broad underside");
    assert(hit(side * 181, 0, 139, 0, 1, 0) > 253, "Orissa 23 tread relief");
    assert(Math.abs(hit(0, 243, 295, side, 0, 0) - 95) < 1, "Orissa 23 opening width");
    assert(Math.abs(hit(side * 230, 0, 295, 0, 1, 0) - 220) < 1, "Orissa 23 deck thickness");
    for (const z of [80, 295, 510]) {
      assert(Math.abs(hit(side * 181, 0, z, 0, 1, 0) - 251) < 1, "Orissa 23 recessed underside");
    }
    for (let i = 0; i < 10; i++) {
      const tread = nodes.find(n => n.getName() === "Tread_" + (side > 0 ? "R" : "L") + "_" + (i + 1));
      assert(tread, "Orissa 23 missing tread");
      const box = bounds(tread);
      const centre = box.getCenter(new Vector3()).multiplyScalar(1000);
      assert(Math.abs(centre.x - side * 164) < 1 && Math.abs(centre.z + 156 - 34 * i) < 1, "Orissa 23 tread spacing");
      assert(box.max.x - box.min.x > 0.105 && box.max.y > 0.274 && box.min.y < 0.265, "Orissa 23 tread size");
    }
  }
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16;
    const through = (r: number) => hit(r * Math.sin(angle), -1, 137 + r * Math.cos(angle), 0, 1, 0);
    assert(through(40) === Infinity && through(49) < 2 && through(51) > 20, "Orissa 23 open 100 mm outlet collar");
  }
}

function checkNanoLarge(nodes: Node[]) {
  const body = nodes.find(n => n.getName() === "Urinal");
  assert(body, "Nano Large ceramic missing");
  const tree = geometry(body.getMesh()!.listPrimitives()[0]).boundsTree!;
  const hit = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const ray = new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz));
    return (tree.raycastFirst(ray, DoubleSide)?.distance ?? Infinity) * 1000;
  };
  // The drawing locates the waste from the wall, not the centre of the bowl.
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16;
    const through = (r: number) => hit(r * Math.sin(angle), 100, 105 + r * Math.cos(angle), 0, -1, 0);
    assert(through(22.2) === Infinity && through(22.8) < 100, "Nano Large 45 mm waste at 105 mm");
  }
  const front = (x: number, y: number) => 350 - hit(x, y, 350, 0, 0, -1);
  const lip = 200 - hit(0, 200, 320, 0, -1, 0);
  assert(Math.abs(lip - 115) < 0.5 && front(0, 114) > 329, "Nano Large lip height and projection");
  assert(front(0, 80) < 322 && front(0, 35) < 306, "Nano Large rounded underside");
  assert(front(0, 96) > 325 && front(0, 96) < front(0, 114), "Nano Large continuous roll into the lip");
  assert(front(0, 140) < 35 && front(0, 410) > 30, "Nano Large open bowl and crown");
  for (const side of [-1, 1]) {
    const half = (y: number, z: number) => 170 - hit(170 * side, y, z, -side, 0, 0);
    assert(half(225, 55) > 156 && Math.abs(half(80, 205) - 142) < 3, "Nano Large wing and bowl widths");
    assert(Math.abs(front(side * 140, 355) - 97) < 3 && Math.abs(front(side * 140, 175) - 152) < 3, "Nano Large rising wings");
    assert(hit(side * 75, 225, -1, 0, 0, 1) < 2, "Nano Large mounting plane");
  }
}

function checkFlatBack(nodes: Node[]) {
  const body = nodes.find(n => n.getName() === "Urinal");
  assert(body && !nodes.some(n => n.getName() === "Mounting_Lug"), "Flat Back integral fixing pads");
  const tree = geometry(body.getMesh()!.listPrimitives()[0]).boundsTree!;
  const hit = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const ray = new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz).normalize());
    return (tree.raycastFirst(ray, DoubleSide)?.distance ?? Infinity) * 1000;
  };
  // Check sections of the casting, since small protrusions can give a
  // narrow bowl the correct overall bounding box.
  const depth = (x: number, y: number) => 280 - hit(x, y, 280, 0, 0, -1);
  assert(Math.abs(depth(0, 35) - 235) < 3, "Flat Back extended base under scoop");
  assert(Math.abs(depth(0, 20) - 206) < 3 && Math.abs(depth(0, 60) - 255) < 3, "Flat Back rounded underside");
  for (const side of [-1, 1]) {
    const halfWidth = (y: number, z: number) => 180 - hit(side * 180, y, z, -side, 0, 0);
    assert(Math.abs(halfWidth(315, 55) - 145) < 2, "Flat Back shoulder span");
    assert(Math.abs(halfWidth(140, 160) - 135) < 2, "Flat Back lower bowl span");
    assert(Math.abs(depth(side * 120, 140) - 205) < 3 && Math.abs(depth(side * 120, 234) - 114) < 3, "Flat Back scoop projection");
    for (const y of [207, 261]) {
      const bore = (x: number) => hit(side * x, y, -1, 0, 0, 1);
      assert(bore(146) === Infinity && bore(156) === Infinity, "Flat Back fixing hole obstructed");
      assert(bore(142) < 25 && bore(160) < 46, "Flat Back missing fixing land");
    }
    assert(hit(side * 80, 260, -1, 0, 0, 1) < 2, "Flat Back mounting plane");
    assert(hit(side * 12, 470, 36, 0, -1, 0) > 30 && hit(side * 14, 470, 36, 0, -1, 0) < 6, "Flat Back 25 mm inlet");
    assert(hit(side * 21, -1, 68, 0, 1, 0) > 40 && hit(side * 26, -1, 68, 0, 1, 0) < 2, "Flat Back open spigot");
  }
  assert(hit(0, 470, 36, 0, -1, 0) > 390, "Flat Back inlet connects to scoop");
  assert(hit(0, 85, 280, 0, 0, -1) < 12 && hit(0, 140, 280, 0, 0, -1) > 250, "Flat Back low rolled lip");
  const holes = [[0, 68], [0, 93]];
  for (let i = 0; i < 6; i++) holes.push([13 * Math.sin(i * Math.PI / 3), 68 + 13 * Math.cos(i * Math.PI / 3)]);
  for (const [x, z] of holes) {
    assert(hit(x, 60, z, 0, -1, 0) > 15, "Flat Back blocked perforation");
    assert(hit(x + 5, 60, z, 0, -1, 0) < 4, "Flat Back missing ceramic between perforations");
  }
  assert(hit(0, 60, 68, 0, -1, 0) === Infinity, "Flat Back waste must be open through the outlet");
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
    if (slug === "orbit-set") {
      assert.deepEqual(basin.getExtras().tap_mm, [0, 42], "Orbit centred tap");
      const stand = parts.find(n => n.getName() === "Pedestal");
      assert.deepEqual(center, [0, stand ? 240 : 227], "Orbit centred waste");
      if (stand) assert(Math.abs(bounds(stand).max.y - bounds(basin).min.y) < 0.0001, "Orbit pedestal joint");
    }
    if (slug === "icon") {
      const stand = parts.find((node) => node.getName() === "Pedestal");
      assert(stand, "Icon missing pedestal");
      const base = bounds(stand);
      assert(Math.abs(base.max.y - 0.675) < 0.0001 && Math.abs(bounds(basin).min.y - base.max.y) < 0.0001, "Icon pedestal joint");
      assert(Math.abs(base.getSize(new Vector3()).x - 0.184) < 0.001, "Icon pedestal width");
    }
    if (slug === "shipla") {
      const plate = solids.find((s) => s.node.getName() === "Mounting_Plate");
      assert(plate, "Shipla mounting plate missing");
      const rear = (x: number, y: number) =>
        plate.tree.raycastFirst(new Ray(new Vector3(x, y, -5).multiplyScalar(0.001), new Vector3(0, 0, 1)), DoubleSide);
      for (const x of [-45, 45]) {
        assert(!rear(x, 62), "Shipla mounting slots must go through the plate");
        assert(rear(x, 72), "Shipla missing wall around mounting slot");
      }
    }
    if (slug === "motto") {
      for (const side of [-1, 1]) {
        const cheek = solids.find(({ node }) => node.getName() === (side < 0 ? "Left_Cheek" : "Right_Cheek"));
        assert(cheek, "Motto missing side support");
        for (const [height, depth] of [[12, 267], [43, 235], [90, 215]]) {
          const ray = new Ray(new Vector3(side * 0.2, height / 1000, depth / 1000), new Vector3(-side, 0, 0));
          assert(cheek.tree.raycastFirst(ray, DoubleSide), "Motto open side at " + height + " mm");
        }
      }
      for (const name of ["Left_Mounting_Plate", "Right_Mounting_Plate"]) {
        const plate = solids.find(({ node }) => node.getName() === name);
        assert(plate, "Motto missing " + name);
        const { slot_mm, slot_axis } = plate.node.getExtras();
        assert(Array.isArray(slot_mm) && Array.isArray(slot_axis), "Motto missing fixing coordinates");
        const axis = new Vector3().fromArray(slot_axis);
        const origin = new Vector3().fromArray(slot_mm).multiplyScalar(0.001).addScaledVector(axis, -0.005);
        assert(!plate.tree.raycastFirst(new Ray(origin, axis), DoubleSide), "Motto mounting slot blocked");
        assert(plate.tree.raycastFirst(new Ray(origin.clone().add(new Vector3(0, 0.012, 0)), axis), DoubleSide), "Motto missing wall above mounting slot");
      }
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
    if (["euro", "swiften", "sweets", "inox", "liza", "mega", "spicy", "shipla", "motto", "kia", "icon", "salsa", "fine", "orbit-set"].includes(slug)) {
      const tap = basin.getExtras().tap_mm;
      assert(Array.isArray(tap) && tap.length === 2 && tap.every(Number.isFinite));
      for (const [origin, radius] of [[tap, ["inox", "kia", "icon"].includes(slug) ? 13.5 : 17.5], [center, 22.5]] as const) {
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

// Dimensions in mm, independent of the generator profiles.
const integratedTanks = new Map([
  ["opera",   { rim: 385, opening: 320, halfOpening: 130, bowlRear: 290 }],
  ["opal",    { rim: 385, opening: 320, halfOpening: 130, bowlRear: 290 }],
  ["onix",    { rim: 380, opening: 340, halfOpening: 130, bowlRear: 268 }],
  ["metro",   { rim: 400, opening: 350, halfOpening: 130, bowlRear: 270 }],
  ["kolar",   { rim: 395, opening: 345, halfOpening: 130, bowlRear: 270 }],
  ["dream",   { rim: 400, opening: 350, halfOpening: 125, bowlRear: 280 }],
  ["selenza", { rim: 395, opening: 345, halfOpening: 130, bowlRear: 350 }],
  ["simon",   { rim: 400, opening: 340, halfOpening: 130, bowlRear: 278 }],
  ["asco",    { rim: 405, opening: 340, halfOpening: 125, bowlRear: 280 }],
  ["spono",   { rim: 420, opening: 340, halfOpening: 132.5, bowlRear: 272 }],
  ["casio",   { rim: 405, opening: 350, halfOpening: 130, bowlRear: 255 }],
  ["selon",   { rim: 400, opening: 330, halfOpening: 125, bowlRear: 296 }],
  ["skoda",   { rim: 400, opening: 340, halfOpening: 132.5, bowlRear: 266 }],
  ["arbo",    { rim: 400, opening: 340, halfOpening: 137.5, bowlRear: 297 }],
  ["sonet",   { rim: 410, opening: 310, halfOpening: 130, bowlRear: 265 }],
  ["niyon",   { rim: 410, opening: 330, halfOpening: 130, bowlRear: 307 }],
]);

function checkClearance(nodes: Node[], slug: string) {
  const named = (name: string) => {
    const node = nodes.find((n) => n.getName() === name);
    assert(node, slug + " is missing " + name);
    return node;
  };
  const pivot = named("Lid_Pivot");
  const lid = named("Lid");
  assert.equal(lid.getParentNode(), pivot);
  const parts = [lid, ...nodes.filter((n) => n.getName() === "Lid_Strap")];
  const integratedTank = integratedTanks.get(slug);
  const wallHung = slug === "rossa" || slug === "torento" || slug === "afon" || slug === "sendy";
  if (integratedTank || wallHung) {
    const barrel = named("Hinge_Barrel");
    assert.equal(barrel.getParentNode(), pivot);
    parts.push(barrel);
    assert.equal(pivot.getExtras().openAngle, 98);
  }
  const moving = parts.map((n) => ({
    node: n,
    tree: geometry(n.getMesh()!.listPrimitives()[0]).boundsTree!,
  }));
  const solids = nodes.filter((node) =>
    /^(Seat_Ring|Seat_Post|Seat_Link|Hinge_Bearing|Hinge_Cover|Cistern_Body|Cistern_Lid|Ceramic_Body|.*Trap_Body|Hood_Edge|Side_Inlay)$/.test(node.getName()),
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
  // The integrated cistern rises out of the same ceramic mesh as the rim.
  // Probe the deck below the seat instead of using the top of the tank.
  let rimHeight = bounds(body).max.y;
  if (integratedTank) {
    const kolar = slug === "kolar";
    const dream = slug === "dream";
    const selenza = slug === "selenza";
    const simon = slug === "simon";
    const asco = slug === "asco";
    const spono = slug === "spono";
    const casio = slug === "casio";
    const selon = slug === "selon";
    const skoda = slug === "skoda";
    const arbo = slug === "arbo";
    const niyon = slug === "niyon";
    const { rim, opening, halfOpening, bowlRear } = integratedTank;
    const [tree, bands] = obstacles.filter(o => o.name === "Ceramic_Body").map(o => o.mesh.boundsTree!);
    const surface = (ray: Ray) => {
      const primary = tree.raycastFirst(ray, DoubleSide);
      const stripe = slug === "opera" && bands.raycastFirst(ray, DoubleSide);
      return stripe && (!primary || stripe.distance < primary.distance) ? stripe : primary;
    };
    const distance = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
      const hit = surface(new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz)));
      assert(hit, slug + " surface missing");
      return hit.distance * 1000;
    };
    const arched = slug === "opal" || slug === "opera";
    if (slug === "opera") {
      for (const side of [-1, 0, 1]) {
        for (const y of [40, 120, 225, 345]) {
          const ray = new Ray(new Vector3(side * 0.22, y / 1000, side ? 0.36 : 0.7), new Vector3(-side, 0, side ? 0 : -1));
          const hit = surface(ray);
          assert(hit, "Opera exterior");
          assert.equal(hit.distance === bands.raycastFirst(ray, DoubleSide)?.distance, y === 40 || y === 225, "Opera wave at " + y);
        }
      }
    }
    rimHeight = (440 - distance(151, 440, 425, 0, -1, 0)) / 1000;
    assert(Math.abs(rimHeight - rim / 1000) < 0.0001, slug + " rim height");
    for (const side of [-1, 1]) {
      assert(Math.abs(distance(0, rim - 9, bowlRear + 165, side, 0, 0) - halfOpening) < 0.5, slug + " bowl width");
      assert(Math.abs(distance(0, rim - 9, bowlRear + opening / 2, 0, 0, side) - opening / 2) < 0.5, slug + " bowl length");
      const halfWidth = (y: number) => 200 - distance(side * 200, y, 360, -side, 0, 0);
      if (kolar) {
        assert(Math.abs(halfWidth(12) - 147) < 2 && Math.abs(halfWidth(240) - 158) < 2, "Kolar broad foot");
        const front = (x: number, y: number) => 700 - distance(x, y, 700, 0, 0, -1);
        assert(Math.abs(front(0, 12) - 554) < 2 && front(side * 120, 12) < 510, "Kolar rounded front");
        assert(front(0, 190) < 565 && front(0, 245) > 585 && front(0, 300) > 658, "Kolar curved neck");
      } else if (dream) {
        const shoulder = (z: number) => 200 - distance(side * 200, 300, z, -side, 0, 0);
        assert(Math.abs(halfWidth(12) - 120) < 2 && Math.abs(halfWidth(220) - 120) < 2, "Dream narrow upright foot");
        assert(shoulder(150) < 126 && shoulder(485) > 138, "Dream shoulder rises toward the tank");
        assert(halfWidth(390) > 173, "Dream full width at the rim");
      } else if (selenza) {
        assert(Math.abs(halfWidth(12) - 134) < 2 && Math.abs(halfWidth(210) - 124) < 2, "Selenza flared foot");
        assert(halfWidth(300) > 150 && halfWidth(380) > 173, "Selenza bowl widens above the waist");
      } else if (arched) {
        assert(Math.abs(halfWidth(10) - 165) < 2 && halfWidth(340) > 197, slug + " flared pedestal");
        assert(distance(side * 80, 440, 254, 0, -1, 0) > 70, slug + " seat sockets");
        const shoulder = (y: number) => 210 - distance(side * 210, y, 90, -side, 0, 0);
        assert(shoulder(510) > (slug === "opal" ? 195 : 193) && Math.abs(shoulder(620) - (slug === "opal" ? 161 : 158)) < 2 && shoulder(640) < 137, slug + " arched tank");
      } else if (slug === "onix") {
        assert(Math.abs(halfWidth(10) - 165) < 2 && halfWidth(300) > 188, "Onix tapered foot");
        assert(distance(side * 80, 440, 220, 0, -1, 0) > 75, "Onix fixing sockets");
      } else if (slug === "sonet") {
        const support = 200 - distance(side * 200, 150, 140, -side, 0, 0);
        const front = (x: number, y: number) => 700 - distance(x, y, 700, 0, 0, -1);
        assert(support - halfWidth(150) > 32, "Sonet recessed pedestal");
        const wall = (z: number) => 200 - distance(side * 200, 150, z, -side, 0, 0);
        assert(wall(191) - wall(196) > 29, "Sonet sharp rear step");
        assert(front(0, 12) - front(0, 210) > 15, "Sonet inclined foot");
        assert(front(0, 350) - front(0, 340) > 9 && halfWidth(350) > 174, "Sonet apron");
        assert(front(0, 380) - front(side * 150, 380) > 28, "Sonet rounded front");
        assert(distance(side * 80, 440, 218, 0, -1, 0) > 45, "Sonet fixing sockets");
      } else if (niyon) {
        const wall = (y: number, z: number) => 200 - distance(side * 200, y, z, -side, 0, 0);
        assert(Math.abs(halfWidth(150) - 108) < 2 && wall(150, 145) - halfWidth(150) > 35, "Niyon stepped rear support");
        assert(wall(150, 178) - wall(150, 184) > 30, "Niyon narrow rear reveal");
        for (const y of [230, 260, 300, 325]) {
          assert(Math.abs(halfWidth(y) - (111 + (y - 220) * 0.625)) < 2, "Niyon straight shoulder at " + y + " mm");
        }
        assert(Math.abs(halfWidth(280) - 146) < 2 && halfWidth(350) > 184 && halfWidth(401) > 184, "Niyon taper and wide apron");
        assert(Math.abs(distance(side * 165, 370, 700, 0, 0, -1) - 5) < 1, "Niyon square nose");
        assert(distance(side * 80, 440, 242, 0, -1, 0) > 45, "Niyon seat socket");
      } else if (arbo) {
        const wall = (y: number, z: number) => 200 - distance(side * 200, y, z, -side, 0, 0);
        assert(Math.abs(halfWidth(12) - 144) < 2 && Math.abs(halfWidth(150) - 137) < 2, "Arbo waist and foot");
        assert(wall(600, 125) - wall(600, 70) > 4 && halfWidth(390) - halfWidth(380) > 5, "Arbo narrow raised edge");
        assert(distance(side * 80, 440, 214, 0, -1, 0) > 55, "Arbo seat socket");
        assert(distance(side * 135, 390, 700, 0, 0, -1) > 60, "Arbo round nose");
      } else if (skoda) {
        const wall = (y: number, z: number) => 200 - distance(side * 200, y, z, -side, 0, 0);
        assert(Math.abs(halfWidth(12) - 122) < 2 && Math.abs(halfWidth(150) - 122) < 2, "Skoda upright foot");
        assert(wall(600, 130) - wall(600, 70) > 6 && halfWidth(375) - halfWidth(345) > 6, "Skoda raised tank and rim band");
        assert(distance(side * 80, 440, 221, 0, -1, 0) > 55, "Skoda seat socket");
      } else if (selon) {
        // The groove in DOCX 58 separates the rear support from the bowl.
        const wall = (y: number, z: number) => 200 - distance(side * 200, y, z, -side, 0, 0);
        assert(wall(12, 130) - wall(12, 195) > 18, "Selon rear rib at the floor");
        assert(wall(300, 165) < 123 && wall(190, 165) > 145, "Selon rib blends towards the rear");
        assert(wall(300, 130) > 170 && wall(300, 265) < 123 && wall(300, 410) > 155, "Selon recessed sides");
        assert(wall(250, 320) < 124 && wall(320, 320) > 160, "Selon diagonal shoulder");
        assert(wall(340, 265) > 178 && halfWidth(390) > 179, "Selon full-width rim band");
        assert(distance(side * 80, 440, 248, 0, -1, 0) > 55, "Selon seat socket");
      } else if (casio) {
        // DOCX 39 and 40 show the narrow waist. DOCX 18 and 80 show
        // a deep side recess that shortens toward the top.
        assert(Math.abs(halfWidth(12) - 119) < 2 && Math.abs(halfWidth(150) - 106) < 2, "Casio foot and waist");
        assert(halfWidth(300) < 133 && halfWidth(395) > 174, "Casio flared rim");
        const panel = (y: number, z: number) => 200 - distance(side * 200, y, z, -side, 0, 0);
        assert(panel(150, 195) < 61 && panel(150, 295) < 61 && panel(150, 120) > 100, "Casio recessed sides");
        assert(panel(335, 195) < 80 && panel(335, 270) > 140 && panel(359, 195) > 150, "Casio sloping return");
        assert(distance(side * 80, 440, 232, 0, -1, 0) > 50, "Casio seat socket");
        assert(distance(side * 85, -1, 239, 0, 1, 0) > 300, "Casio fixing bore through base");
        assert(Math.abs(distance(side * 85, 80, 258, 0, -1, 0) - 30) < 0.1, "Casio fixing ledge");
      } else if (spono) {
        assert(Math.abs(halfWidth(12) - 131) < 2 && Math.abs(halfWidth(150) - 126) < 2, "Spono foot and waist");
        assert(halfWidth(410) > 179 && halfWidth(410) - halfWidth(399) > 7, "Spono raised rim edge");
        assert(distance(side * 80, 440, 212, 0, -1, 0) > 35, "Spono mounting socket");
      } else if (asco) {
        assert(Math.abs(halfWidth(12) - 145) < 2 && Math.abs(halfWidth(210) - 164) < 2, "Asco tapered sides");
        assert(halfWidth(390) > 179, "Asco full width at the rim");
      } else if (simon) {
        const support = 200 - distance(side * 200, 150, 150, -side, 0, 0);
        const recess = 200 - distance(side * 200, 150, 195, -side, 0, 0);
        assert(support - recess > 38 && Math.abs(recess - halfWidth(150)) < 1, "Simon recessed side panel");
        assert(halfWidth(10) > 129 && halfWidth(28) < 112, "Simon rolled base lip");
        assert(halfWidth(370) < 163 && halfWidth(380) > 169, "Simon slim rim band");
      } else {
        assert(Math.abs(halfWidth(12) - 145) < 2 && Math.abs(halfWidth(240) - 167) < 2, slug + " full tapered pedestal");
      }
    }
    if (dream) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      assert(Math.abs(front(15) - front(200)) < 1 && Math.abs(front(200) - 526) < 2, "Dream vertical front");
      assert(front(300) > 590 && front(300) < 603 && front(390) > 663, "Dream inclined nose");
    }
    if (selenza) {
      const front = (y: number) => 800 - distance(0, y, 800, 0, 0, -1);
      const back = (y: number) => distance(0, y, -1, 0, 0, 1) - 1;
      // DOCX 77 shows a nearly upright front with a shallow waist.
      const flare = front(12) - front(175);
      assert(flare > 13 && flare < 18, "Selenza lower front flare");
      for (const [height, depth] of [[12, 663], [175, 647], [220, 660], [275, 698], [325, 729], [380, 748]]) {
        assert(Math.abs(front(height) - depth) < 3, "Selenza front profile at " + height + " mm");
      }
      assert(back(12) > 119 && back(200) > 84 && back(300) < 37, "Selenza rear sweep");
      const cap = bounds(named("Cistern_Lid"));
      assert(Math.abs(cap.max.y - cap.min.y - 0.04) < 0.001, "Selenza deep tank lid");
    }
    if (asco) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      for (const [height, depth] of [[12, 613], [150, 637], [250, 651], [350, 662], [395, 665]]) {
        assert(Math.abs(front(height) - depth) < 2, "Asco front profile at " + height + " mm");
      }
      assert(Math.abs(distance(0, 222, 400, 1, 0, 0) - 38) < 0.2, "Asco washdown throat");
    }
    if (spono) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      assert(Math.abs(front(12) - 602) < 2 && Math.abs(front(150) - 591) < 2, "Spono shallow front curve");
      assert(Math.abs(front(300) - 621) < 2 && front(410) - front(399) > 8, "Spono flare and rolled edge");
      const cap = bounds(named("Cistern_Lid"));
      const capFront = (cap.max.z - body.getWorldTranslation()[2]) * 1000;
      assert(Math.abs(front(775) - front(455)) < 0.5 && front(775) - capFront > 15, "Spono cap behind full-height tank face");
    }
    if (casio) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      assert(Math.abs(front(10) - 586) < 2 && Math.abs(front(150) - 570) < 2, "Casio shallow front flare");
      assert(Math.abs(front(300) - 613) < 2 && front(395) > 659, "Casio nose");
    }
    if (selon) {
      const back = (y: number) => distance(0, y, -1, 0, 0, 1) - 1;
      assert(Math.abs(back(8) - back(100)) < 4 && back(8) > 76, "Selon rear support without projecting foot");
      for (const [height, depth] of [[8, 584], [190, 567], [250, 622], [300, 671], [350, 700]]) {
        assert(Math.abs(750 - distance(0, height, 750, 0, 0, -1) - depth) < 2, "Selon front profile at " + height + " mm");
      }
      const cap = bounds(named("Cistern_Lid"));
      assert(Math.abs(cap.max.y - cap.min.y - 0.04) < 0.001, "Selon deep tank lid");
    }
    if (skoda) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      const back = (y: number) => distance(0, y, -1, 0, 0, 1) - 1;
      assert(Math.abs(back(8) - back(100)) < 3 && back(8) > 50, "Skoda rear without projecting step");
      assert(Math.abs(front(12) - 592) < 2 && Math.abs(front(150) - 590) < 2, "Skoda shallow waist");
      assert(Math.abs(front(250) - 616) < 2 && Math.abs(front(300) - 639) < 2, "Skoda front flare");
    }
    if (arbo) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      assert(Math.abs(front(12) - 612) < 2 && Math.abs(front(150) - 605) < 2, "Arbo shallow front curve");
      assert(Math.abs(front(300) - 638) < 2 && front(390) > 689, "Arbo shoulder and rim");
      assert(front(600) - (250 - distance(155, 600, 250, 0, 0, -1)) > 6, "Arbo bowed tank face");
    }
    if (slug === "opal") {
      const inlay = obstacles.find(o => o.name === "Side_Inlay")!.mesh;
      assert(!tree.intersectsGeometry(inlay, new Matrix4()), "Opal inlay cuts into the ceramic");
      // Follow the stem, side sweep and shoulders over the crown. Each
      // sample must hit the contrasting glaze just above the casting.
      const trace = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
        const ray = new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz));
        const hit = inlay.boundsTree!.raycastFirst(ray, DoubleSide);
        assert(hit, "Opal inlay missing at " + [x, y, z]);
        const lift = distance(x, y, z, dx, dy, dz) - hit.distance * 1000;
        assert(lift > 0 && lift < 1.5, "Opal inlay follows the ceramic");
      };
      trace(0, 150, 700, 0, 0, -1);
      trace(210, 325, 568, -1, 0, 0);
      for (const side of [-1, 1]) {
        for (const [y, z] of [[360, 340], [380, 237], [445, 195], [510, 175]]) {
          trace(side * 210, y, z, -side, 0, 0);
        }
      }
      trace(0, 700, 135, 0, -1, 0);
    }
    if (skoda || arbo || arched) {
      const top = arched ? 670 : arbo ? 770 : 750;
      const centre = arched ? 70 : arbo ? 75 : 72.5;
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      const capFront = (bounds(named("Cistern_Lid")).max.z - body.getWorldTranslation()[2]) * 1000;
      if (arched) {
        const button = bounds(named("Flush_Bezel")).getCenter(new Vector3()).sub(new Vector3(...body.getWorldTranslation()));
        assert(Math.abs(button.x) < 0.0001 && Math.abs(button.z * 1000 - centre) < 0.1, slug + " centred flush button");
        assert(front(455) - front(630) > 55 && front(630) - capFront > 25, slug + " sloping tank and inset cap");
        assert(Math.abs(front(565) - 176) < 2, slug + " rounded upper tank face");
        if (slug === "opera") assert(front(10) < 602 && front(80) > 617, "Opera rolled white foot");
      } else {
        assert(Math.abs(front(top - 10) - front(455)) < 0.5 && front(top - 10) - capFront > 15, slug + " inset cap");
      }
      assert(distance(0, top + 10, centre, 0, -1, 0) > 240, slug + " hollow cistern");
      const capMesh = obstacles.find(o => o.name === "Cistern_Lid")!.mesh;
      assert(!tree.intersectsGeometry(capMesh, new Matrix4()), slug + " tank cap clears the front wall");
      const cap = capMesh.boundsTree!;
      const hitsCap = (x: number) => cap.raycastFirst(new Ray(new Vector3(x, top + 10, centre).multiplyScalar(0.001), new Vector3(0, -1, 0)), DoubleSide);
      assert(!hitsCap(0) && !hitsCap(29) && hitsCap(33), slug + " flush button opening");
    }
    if (niyon) {
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      assert(Math.abs(front(12) - 584) < 2 && Math.abs(front(205) - 565) < 2, "Niyon inclined foot");
      assert(Math.abs(front(280) - 633) < 2 && front(350) > 694, "Niyon shoulder below the apron");
      assert(front(440) - front(700) > 10, "Niyon tapered tank face");
      const cap = bounds(named("Cistern_Lid"));
      assert(Math.abs(cap.max.y - cap.min.y - 0.043) < 0.001, "Niyon deep cap");
      // DOCX 12 marks a gap under the former separate tank.
      for (const y of [405, 409, 411, 415]) {
        assert(distance(0, y, -1, 0, 0, 1) < 1.2, "Niyon continuous rear wall");
      }
    }
    if (!simon && slug !== "metro") assert(bounds(named("Jet_Nozzle")).max.y < rimHeight, slug + " built-in jet below rim");
    const setback = dream ? 42 : skoda ? 50 : arbo ? 60 : casio ? 63 : 70;
    assert(distance(0, 25, -1, 0, 0, 1) > setback && distance(0, niyon ? 400 : dream ? 390 : 375, -1, 0, 0, 1) < 3, slug + " curved rear return");
    assert(Math.abs(distance(0, 10, 220, 1, 0, 0) - 49) < 0.1, slug + " floor outlet at 220 mm");
    const posts = solids.filter((o) => o.getName() === "Seat_Post").map((o) => bounds(o).getCenter(new Vector3()).x);
    assert.equal(posts.length, 2);
    assert(Math.abs(Math.abs(posts[0] - posts[1]) - 0.16) < 0.0001, slug + " 160 mm fixing centres");
    assert(bounds(named("Seat_Ring")).min.z > bounds(named("Hinge_Barrel")).max.z, slug + " hinge behind seat");
    const tankFront = 250 - distance(0, 455, 250, 0, 0, -1);
    if (selon) {
      const capFront = (bounds(named("Cistern_Lid")).max.z - body.getWorldTranslation()[2]) * 1000;
      assert(Math.abs(tankFront - 172) < 0.5 && Math.abs(capFront - tankFront) < 0.5, "Selon tank depth and flush cap");
    }
    if (slug === "onix") {
      // Image 89 marks a continuous sweep from the foot into the tank.
      const rear = (y: number) => distance(0, y, -1, 0, 0, 1) - 1;
      const front = (y: number) => 700 - distance(0, y, 700, 0, 0, -1);
      for (const [y, z] of [[25, 91], [150, 86], [225, 73], [300, 43], [350, 10], [375, 0]]) {
        assert(Math.abs(rear(y) - z) < 2, "Onix curved rear foot at " + y + " mm");
      }
      assert(Math.abs(front(25) - 598) < 2 && Math.abs(front(150) - 639) < 2 && front(300) > 654, "Onix rounded nose");
      assert(tankFront - front(700) > 12, "Onix sloped tank face");
    }
    if (simon) {
      const front = (x: number, y: number) => 700 - distance(x, y, 700, 0, 0, -1);
      assert(Math.abs(tankFront - 160) < 0.5, "Simon tank depth");
      assert(front(0, 10) - front(0, 34) > 22 && Math.abs(front(0, 210) - 537) < 2, "Simon foot and waist");
      assert(distance(0, 350, -1, 0, 0, 1) < 3 && distance(0, 150, -1, 0, 0, 1) > 80, "Simon curved rear support");
      assert(front(0, 390) - front(135, 390) > 55, "Simon rounded nose");
    }
    const seatBack = bounds(named("Seat_Ring")).min.z * 1000 - body.getWorldTranslation()[2] * 1000;
    assert(seatBack - tankFront > 40, slug + " tank clearance");
  }
  if (wallHung) {
    const torento = slug === "torento";
    const afon = slug === "afon";
    const sendy = slug === "sendy";
    const rim = afon ? 300 : 360;
    const halfOpening = slug === "rossa" ? 137.5 : 125;
    if (afon || sendy) {
      const { x, y, z } = bounds(body).getSize(new Vector3()).multiplyScalar(1000);
      assert(Math.abs(x - (afon ? 380 : 360)) < 1 && Math.abs(y - rim) < 1 && Math.abs(z - 520) < 1, slug + " estimated body dimensions");
      assert.equal(nodes.filter(n => n.getName() === "Fixing_Cap").length, 2, slug + " side covers");
    }
    const tree = obstacles.find(o => o.name === "Ceramic_Body")!.mesh.boundsTree!;
    const distance = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
      const hit = tree.raycastFirst(new Ray(new Vector3(x, y, z).multiplyScalar(0.001), new Vector3(dx, dy, dz)), DoubleSide);
      assert(hit, slug + " surface missing");
      return hit.distance * 1000;
    };
    const posts = solids.filter(n => n.getName() === "Seat_Post").map(n => bounds(n).getCenter(new Vector3()).x);
    assert.equal(posts.length, 2);
    assert(Math.abs(Math.abs(posts[0] - posts[1]) - 0.16) < 0.0001, slug + " seat centres");
    for (const side of [-1, 1]) {
      assert(Math.abs(distance(0, rim - 10, 310, side, 0, 0) - halfOpening) < 0.5, slug + " opening width");
      assert(Math.abs(distance(0, rim - 10, 310, 0, 0, side) - 170) < 0.5, slug + " opening length");
      assert(distance(side * 80, rim + 1, afon ? 80 : sendy ? 85 : 100, 0, -1, 0) > 18, slug + " seat socket");
      assert(distance(side * (sendy ? 90 : 105), rim - 75, -1, 0, 0, 1) > 74, slug + " wall fixing");
      const width = (y: number, z = 85) => 200 - distance(side * 200, y, z, -side, 0, 0);
      if (sendy) {
        // DOCX 45. Sample the mounting face down to the base, clear of the ports.
        for (const y of [10, 80, 150, 230, 310, 350]) {
          assert(Math.abs(distance(side * 65, y, -1, 0, 0, 1) - 1) < 0.1, "Sendy straight back");
        }
        assert(Math.abs(width(25) - 132) < 1 && Math.abs(width(210) - 150) < 1 && width(350) > 179, "Sendy flared sides");
        assert(530 - distance(side * 125, 350, 530, 0, 0, -1) > 510, "Sendy square front corners");
      } else if (afon) {
        // DOCX 68. Compare the panel with the uncut rear edge at each
        // depth to detect a sloping shoulder even as the relief fades out.
        const inset = (y: number, z: number) => width(y, 40) - width(y, z);
        for (const z of [70, 130, 170, 200]) {
          assert(inset(245, z) > 4 && inset(251, z) < 0.2, "Afon horizontal side recess");
        }
        assert(inset(150, 70) > 7.5 && inset(150, 280) < 0.1, "Afon return to rounded nose");
        assert(530 - distance(side * 125, 290, 530, 0, 0, -1) < 483, "Afon rounded front corners");
      } else if (torento) {
        assert(Math.abs(width(25) - 145) < 1 && Math.abs(width(190) - 161) < 1 && width(350) > 174, "Torento side taper");
        for (const y of [30, 175, 350]) {
          assert(Math.abs(distance(side * 85, y, -1, 0, 0, 1) - 1) < 0.1, "Torento flat mounting face");
        }
        assert(530 - distance(side * 125, 350, 530, 0, 0, -1) > 508, "Torento square corners");
      } else {
        assert(width(12) < 43 && width(165) > 119 && width(350) > 178, "Rossa tapered front");
      }
    }
    // DOCX 50 and 75 show a shelf blocking half of the outlet. Probe the
    // entire perimeter and the passage behind it, including the upper arc.
    const outlet = rim - 185;
    for (let i = 0; i < 24; i++) {
      const x = Math.sin(i * Math.PI / 12), y = Math.cos(i * Math.PI / 12);
      assert(Math.abs(distance(0, outlet, 18, x, y, 0) - 50) < 0.2, slug + " 100 mm outlet");
      assert(distance(48 * x, outlet + 48 * y, -1, 0, 0, 1) > 37, slug + " obstructed outlet");
      assert(Math.abs(distance(0, rim - 50, 18, x, y, 0) - 27.5) < 0.2, slug + " 55 mm inlet");
    }
    const front = (y: number) => 530 - distance(0, y, 530, 0, 0, -1);
    if (sendy) {
      assert(Math.abs(front(25) - 435) < 1 && Math.abs(front(100) - 435) < 1, "Sendy upright base");
      assert(Math.abs(front(210) - 467) < 1 && Math.abs(front(310) - 511) < 1 && front(350) > 519, "Sendy bowl flare");
    } else if (afon) {
      assert(Math.abs(front(25) - 440) < 1 && Math.abs(front(150) - 476) < 1 && front(290) > 518, "Afon front taper");
    } else if (torento) {
      assert(Math.abs(front(25) - 452) < 1 && Math.abs(front(190) - 489) < 1 && front(350) > 524, "Torento inclined front");
      assert(distance(0, -1, 217, 0, 1, 0) < 1.5 && Math.abs(distance(0, -1, 345, 0, 1, 0) - 19) < 0.1, "Torento underside");
      assert.equal(nodes.filter(n => n.getName() === "Fixing_Cap").length, 2, "Torento side covers");
    } else {
      assert(front(12) > 240 && front(12) < 265 && front(118) > 410 && front(218) > 480, "Rossa curved underside");
    }
    assert(bounds(named("Jet_Nozzle")).max.y < rimHeight, slug + " jet below rim");
  }
  if (slug === "baby-one-piece") {
    const tree = obstacles.find((o) => o.name === "Ceramic_Body")!.mesh.boundsTree!;
    const probe = (origin: number[], direction: number[], expected: number, label: string) => {
      const ray = new Ray(new Vector3().fromArray(origin).multiplyScalar(0.001), new Vector3().fromArray(direction));
      const hit = tree.raycastFirst(ray, DoubleSide);
      assert(hit && Math.abs(hit.distance * 1000 - expected) < 1, slug + " " + label + " " + hit?.distance);
    };
    const deck = tree.raycastFirst(new Ray(new Vector3(0.116, 0.35, 0.35), new Vector3(0, -1, 0)), DoubleSide);
    assert(deck, "Baby seat deck missing");
    rimHeight = deck.point.y;
    assert(Math.abs(rimHeight - 0.304) < 0.0005, "Baby rim height");
    assert.equal(pivot.getExtras().openAngle, 93);
    const posts = solids.filter(n => n.getName() === "Seat_Post").map(n => bounds(n).getCenter(new Vector3()).x);
    assert.equal(posts.length, 2);
    assert(Math.abs(Math.abs(posts[0] - posts[1]) - 0.13) < 0.0001, "Baby fixing centres");
    for (const side of [-1, 1]) {
      probe([0, 295, 345], [side, 0, 0], 97.5, "opening width");
      probe([0, 295, 342], [0, 0, side], 127, "estimated opening length");
      probe([65 * side, 310, 157], [0, -1, 0], 22, "seat socket");
      probe([66 * side, 14, 202], [side, 0, 0], 5, "plinth bore");
      probe([0, 12, 160], [side, 0, 0], 36, "floor outlet");
      probe([150 * side, 88, 200], [-side, 0, 0], 97, "recessed web");
      // Follow the slim rib and the channel beside it from foot to tank.
      for (const [y, z, half] of [[88, 45, 99], [150, 35, 113], [216, 20, 130]]) {
        probe([150 * side, y, z], [-side, 0, 0], 150 - half, "rear rib");
        probe([150 * side, y, z + 15], [-side, 0, 0], 150 - half + 15, "rear channel");
      }
    }
    probe([0, 12, 510], [0, 0, -1], 79, "plinth nose");
    probe([0, 285, 510], [0, 0, -1], 5, "bowl nose");
  }
  const gap = bounds(named("Seat_Ring")).min.y - rimHeight;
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
  // Factory photo 77 shows no applied mark on the City Pan deck.
  const stamps = slug === "city-pan-20" ? 0 : model.kind === "set" ? 3 : 1;
  assert.equal(nodes.filter((n) => n.getName() === "Selloza_Stamp").length, stamps, slug);
  assert(!nodes.some((n) => /mixer|faucet|spout/i.test(n.getName())), slug);
  if (colours) {
    const meta = root.listScenes()[0].listChildren()[0].getExtras();
    assert.deepEqual(meta.colors, colours, slug);
    assert(colours[Number(meta.defaultColor)], slug + " default finish");
    if (slug === "orbit-set") {
      const finish = colours[Number(meta.defaultColor)];
      assert.equal(finish.name, "Green & Gold");
      assert.equal(new Set(colours.map(c => c.hex + c.hex2)).size, 10, "Orbit distinct finish pairs");
      const trim = nodes.filter(n => n.getName() === "Gold_Inlay");
      assert.equal(trim.length, 5);
      // DOCX 71. Probe each upright below its elbow and check the return
      // direction in the local coordinates of the corresponding fixture.
      for (const [parent, height, reach] of [
        ["Orbit_Closet", 150, 170], ["Orbit_Closet", 540, -175],
        ["Pedestal_Basin", 740, 245], ["Pedestal_Basin", 300, -85], ["Monolith", 400, 200],
      ] as const) {
        const line = trim.find(n => n.getParentNode()?.getName() === parent && bounds(n).min.y < height / 1000 && bounds(n).max.y > height / 1000);
        assert(line, "Orbit missing trim on " + parent);
        const part = line.getMesh()!.listPrimitives()[0];
        const material = part.getMaterial()!;
        assert.equal(material.getName(), "Accent_Line");
        assert.equal("#" + new Color().fromArray(material.getBaseColorFactor()).getHexString(), finish.hex2);
        const mesh = geometry(part);
        mesh.computeBoundingBox();
        const box = mesh.boundingBox!;
        assert(reach > 0 ? box.max.x * 1000 > reach : box.min.x * 1000 < reach, "Orbit return on " + parent);
        const hit = (x: number) => mesh.boundsTree!.raycastFirst(new Ray(new Vector3(x, height / 1000, 1), new Vector3(0, 0, -1)), DoubleSide);
        if (parent === "Monolith") {
          // Check the bow at three heights, the lower elbow and the tip
          // on the right side against the integrated basin photo.
          const probe = (x: number, y: number) => mesh.boundsTree!.raycastFirst(
            new Ray(new Vector3(x / 1000, y / 1000, 1), new Vector3(0, 0, -1)), DoubleSide);
          assert(probe(-7, 45) && hit(-0.01) && probe(-35, 650) && !probe(0, 650), "Orbit bowed stem");
          assert(probe(0, 704) && !probe(0, 780), "Orbit elbow below rim");
          const tip = new Ray(new Vector3(1, 0.758, 0.096), new Vector3(-1, 0, 0));
          assert(mesh.boundsTree!.raycastFirst(tip, DoubleSide), "Orbit rising side return");
        } else {
          assert(hit(0) && !hit(-0.009) && !hit(0.009), "Orbit centred upright on " + parent);
        }
      }
    }
    if (slug === "opera") {
      const finish = colours[Number(meta.defaultColor)];
      assert.equal(finish.name, "Navy Blue & White");
      assert.equal(new Set(colours.map(c => c.hex)).size, 8, "Opera distinct finishes");
      assert(colours.every(c => c.hex2 && c.hex2 === finish.hex2), "Opera white waves");
      for (const part of ["Ceramic_Body", "Cistern_Lid", "Seat_Ring", "Lid", "Hinge_Cover"]) {
        const [main, stripe] = nodes.find(n => n.getName() === part)!.getMesh()!.listPrimitives();
        assert.equal("#" + new Color().fromArray(main.getMaterial()!.getBaseColorFactor()).getHexString(), finish.hex);
        if (part === "Ceramic_Body") {
          assert.equal(stripe.getMaterial()!.getName(), "Accent_Line");
          assert.equal("#" + new Color().fromArray(stripe.getMaterial()!.getBaseColorFactor()).getHexString(), finish.hex2);
        }
      }
    }
    if (slug === "opal") {
      const finish = colours[Number(meta.defaultColor)];
      assert.equal(finish.name, "Sky Blue & Black");
      assert(colours.every(c => c.hex2 && c.hex !== c.hex2), "Opal two-tone swatches");
      assert.equal(new Set(colours.map(c => c.hex + c.hex2)).size, 13, "Opal distinct finishes");
      for (const [name, parts, hex] of [
        ["Ceramic_Body", ["Ceramic_Body", "Cistern_Lid"], finish.hex],
        ["Seat_Colour", ["Seat_Ring", "Lid", "Hinge_Cover"], finish.hex2],
        ["Accent_Line", ["Side_Inlay"], finish.hex2],
      ] as const) {
        for (const part of parts) {
          const glaze = nodes.find(n => n.getName() === part)?.getMesh()?.listPrimitives()[0].getMaterial();
          assert(glaze && glaze.getName() === name, "Opal finish material for " + part);
          assert.equal("#" + new Color().fromArray(glaze.getBaseColorFactor()).getHexString(), hex, "Opal colour for " + part);
        }
      }
    }
    if (slug === "onix") {
      assert.equal(new Set(colours.map(c => c.hex)).size, 10, "Onix distinct finishes");
      assert.equal(colours[Number(meta.defaultColor)].name, "Black");
      const material = (name: string) => nodes.find(n => n.getName() === name)?.getMesh()?.listPrimitives()[0].getMaterial();
      for (const part of ["Ceramic_Body", "Cistern_Lid", "Seat_Ring", "Lid", "Hinge_Cover"]) {
        const glaze = material(part);
        assert(glaze && glaze.getName() === (part === "Ceramic_Body" || part === "Cistern_Lid" ? "Ceramic_Body" : "Seat_Colour"), part + " responds to finish");
        assert.deepEqual(glaze.getBaseColorFactor(), material("Ceramic_Body")?.getBaseColorFactor(), part + " matches body");
      }
    }
  }
  if (product.mm) {
    checkDimensions(nodes, product);
    measured++;
  }
  if (slug === "flat-back") checkFlatBack(nodes);
  if (slug === "city-pan-20") checkCityPan(nodes);
  if (slug === "orissa-pan-20") checkOrissa20(nodes);
  if (slug === "orissa-pan-23") checkOrissa23(nodes);
  if (slug === "nano-large") checkNanoLarge(nodes);
  basins += checkBasins(nodes, slug, model.kind === "basin" ? 1 : model.kind === "set" ? 2 : 0);
  if (hasLid) {
    checkClearance(nodes, slug);
    lids++;
  }
  models++;
}
console.log(
  `Validated ${models} public models, ${measured} sets of model dimensions and ${basins} basin wastes. Sampled ${lids} lids at one-degree intervals.`,
);
