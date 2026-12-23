// Catmull-Clark subdivision for closed ceramic shells. The fourth coordinate
// carries baked contact shading and is interpolated along with the surface.
import { BufferGeometry, Float32BufferAttribute, Vector3, Vector4 } from "three";
import { perimeter, type Patch, type Ring } from "./profile.mjs";

type Face = number[];
const mean = (points: Vector4[]) => points.reduce((v, p) => v.add(p), new Vector4(0, 0, 0, 0)).divideScalar(points.length);

export class Cage {
  points: Vector4[] = [];
  faces: Face[] = [];

  ring(row: Ring, shade = 1) {
    return row.map((p) => this.points.push(new Vector4(...p, shade)) - 1);
  }

  join(a: Face, b: Face, skip?: (i: number) => boolean) {
    if (a.length !== b.length) throw new Error("Mismatched cross-sections");
    for (let i = 0; i < a.length; i++) {
      if (skip?.(i)) continue;
      const n = (i + 1) % a.length;
      this.faces.push([a[i], a[n], b[n], b[i]]);
    }
    return b;
  }

  // Omit faces under each opening and return their oriented boundary loops.
  grid(rows: Face[], cuts: Patch[]) {
    for (let j = 0; j < rows.length - 1; j++) {
      this.join(rows[j], rows[j + 1], (i) => cuts.some((p) => i >= p.i && i < p.i + p.width && j >= p.j && j < p.j + p.height));
    }
    return cuts.map((p) => perimeter(rows, p));
  }

  private refine() {
    const p = this.points;
    const next = this.faces.map((f) => mean(f.map((i) => p[i])));
    const edges = new Map<number, number>();
    const adjacent = p.map(() => [] as number[]);
    const neighbors = p.map(() => [] as number[]);
    const splits = this.faces.map((face, j) =>
      face.map((a, k) => {
        const b = face[(k + 1) % face.length];
        adjacent[a].push(j);
        neighbors[a].push(b);
        const key = Math.min(a, b) * p.length + Math.max(a, b);
        const index = edges.get(key);
        if (index !== undefined) {
          next[index].add(next[j]).multiplyScalar(0.25);
          edges.delete(key);
          return index;
        }
        const id = next.push(p[a].clone().add(p[b]).add(next[j])) - 1;
        edges.set(key, id);
        return id;
      }),
    );
    if (edges.size) throw new Error(`Unclosed surface with ${edges.size} unmatched edges`);
    const vertex = p.map((v, i) => {
      const n = adjacent[i].length;
      if (!n) return -1;
      const result = mean(adjacent[i].map((id) => next[id])).add(mean(neighbors[i].map((id) => p[id])));
      return next.push(result.addScaledVector(v, n - 2).divideScalar(n)) - 1;
    });
    this.faces = this.faces.flatMap((face, j) => face.map((a, k) => [vertex[a], splits[j][k], j, splits[j][(k + face.length - 1) % face.length]]));
    this.points = next;
  }

  // Fair selected transitions along the edges of the subdivided quads.
  // Sample the same surface for every vertex in a pass to preserve symmetry.
  geometry(fairing?: (p: Vector4) => number) {
    for (let i = 0; i < 2; i++) this.refine();
    if (fairing) {
      const weights = this.points.map(fairing);
      const neighbors = new Map<number, number[]>();
      for (const face of this.faces) {
        face.forEach((v, j) => {
          if (!weights[v]) return;
          if (!neighbors.has(v)) neighbors.set(v, []);
          neighbors.get(v)!.push(face[(j + 1) % face.length]);
        });
      }
      for (let pass = 0; pass < 8; pass++) {
        const next = this.points.slice();
        for (const [id, ring] of neighbors) {
          const average = mean(ring.map((v) => this.points[v]));
          next[id] = this.points[id].clone().lerp(average, weights[id]);
        }
        this.points = next;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        this.points.flatMap(({ x, y, z }) => [x, y, z]),
        3,
      ),
    );
    g.setAttribute(
      "color",
      new Float32BufferAttribute(
        this.points.flatMap(({ w }) => [w, w, w]),
        3,
      ),
    );
    const glazed: number[] = [],
      matte: number[] = [];
    // Only switch to matte inside the recesses. Keep the chamfers glossy.
    for (const [a, b, c, d] of this.faces) {
      const group = Math.max(this.points[a].w, this.points[b].w, this.points[c].w, this.points[d].w) < 0.26 ? matte : glazed;
      group.push(a, b, c, a, c, d);
    }
    g.setIndex(glazed.concat(matte));
    g.addGroup(0, glazed.length, 0);
    g.addGroup(glazed.length, matte.length, 1);
    // Weight both diagonals equally to avoid a diagonal highlight cutting
    // across rounded transitions when quads are triangulated for glTF.
    const normals = this.points.map(() => new Vector3());
    const xyz = this.points.map(({ x, y, z }) => new Vector3(x, y, z));
    for (const [a, b, c, d] of this.faces) {
      const n = xyz[c].clone().sub(xyz[a]).cross(xyz[d].clone().sub(xyz[b]));
      for (const i of [a, b, c, d]) normals[i].add(n);
    }
    g.setAttribute(
      "normal",
      new Float32BufferAttribute(
        normals.flatMap((n) => n.normalize().toArray()),
        3,
      ),
    );
    return g;
  }
}
