import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
export type Point = [number, number, number];
export type Ring = Point[];
export const STEPS = 6; // samples per spline span
export const circle = (x: number, y: number, z: number, w: number, d = w, n = 96): Ring =>
  Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    return [x + w * Math.sin(t), y, z + d * Math.cos(t)];
  });

export function sampleBowl(outline: Ring, waste: number): Ring {
  // Follow the same radial columns into the round drain so the bore is
  // sampled evenly even where the bowl has long straight runs.
  return circle(0, outline[0][1], 0, 1, 1, 192).map(([dx, h, dz]): Point => {
    let radius = 0;
    for (const [i, [x, , depth]] of outline.entries()) {
      const z = depth - waste;
      const [nextX, , nextZ] = outline[(i + 1) % outline.length];
      const ex = nextX - x, ez = nextZ - depth;
      const cross = dx * ez - dz * ex;
      if (Math.abs(cross) < 1e-8) continue;
      const t = (x * dz - z * dx) / cross;
      if (t >= 0 && t <= 1) radius = Math.max(radius, (x * ez - z * ex) / cross);
    }
    return [dx * radius, h, waste + dz * radius];
  });
}

// Uniform cubic B-spline. Periodic in plan, clamped at the ends of a profile.
export function spline(points: Ring, closed: boolean, steps: number): Ring {
  const p = closed ? [points.at(-1)!, ...points, points[0], points[1]] : [points[0], ...points, points.at(-1)!];
  const out: Ring = [];
  for (let i = 1; i < p.length - 2; i++) {
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        u = 1 - t;
      const a = u ** 3,
        b = 4 - 6 * t ** 2 + 3 * t ** 3,
        c = 4 - 6 * u ** 2 + 3 * u ** 3,
        d = t ** 3;
      const coord = (k: number) => (a * p[i - 1][k] + b * p[i][k] + c * p[i + 1][k] + d * p[i + 2][k]) / 6;
      out.push([coord(0), coord(1), coord(2)]);
    }
  }
  if (!closed) out.push(points.at(-1)!);
  return out;
}

export function mirror(half: Ring): Ring {
  return [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, y, z]): Point => [-x, y, z]),
  ];
}

// Split the straight back of a mirrored outline before bending the surface.
export function subdivideRear(row: Ring, spans: number) {
  const mid = (row.length - 1) / 2;
  const [half, y, z] = row[mid];
  const rear: Ring = [];
  for (let i = 1; i < spans; i++) rear.push([half * (1 - 2 * i / spans), y, z]);
  return [...row.slice(0, mid + 1), ...rear, ...row.slice(mid + 1)];
}

// Circular corners tangent to four straight runs. Keep the same vertex
// layout at every inset so the lip and bowl can share a continuous surface.
export function roundedRectangle(width: number, back: number, front: number, radius: number, y: number, halfRunSteps = 12): Ring {
  const half = width / 2 - radius;
  const mid = (front + back) / 2;
  const run = (front - back) / 2 - radius;
  const quarter: Ring = [];
  for (let i = 0; i < halfRunSteps; i++) quarter.push([(half * i) / halfRunSteps, y, front]);
  for (let i = 0; i < 24; i++) {
    const t = (Math.PI * i) / 48;
    quarter.push([half + radius * Math.sin(t), y, front - radius + radius * Math.cos(t)]);
  }
  for (let i = 0; i <= 12; i++) quarter.push([width / 2, y, mid + run * (1 - i / 12)]);
  const rear = quarter.slice(0, -1).reverse().map(([x, h, z]): Point => [x, h, 2 * mid - z]);
  return mirror([...quarter, ...rear]);
}

// Round out the straight runs while keeping the specified width and depth
// on the centre lines. Reuse the same vertex layout from base to bowl.
export function bowedRectangle(width: number, depth: number, corner: number, bowX: number, bowZ: number, power = 2) {
  return (inset: number, y: number, radius = corner - inset): Ring => {
    const span = width - 2 * inset;
    const ring = roundedRectangle(span, inset, depth - inset, radius, y);
    return ring.map(([x, h, z]) => {
      const u = x / (span / 2);
      const v = (z - depth / 2) / (depth / 2 - inset);
      return [x - bowX * u * Math.abs(v) ** power, h, z - bowZ * v * Math.abs(u) ** power];
    });
  };
}

export function surface(rows: Ring[], steps = STEPS): Ring[] {
  const cols = rows[0].map((_, i) =>
    spline(
      rows.map((r) => r[i]),
      false,
      steps,
    ),
  );
  return cols[0].map((_, j) =>
    spline(
      cols.map((c) => c[j]),
      true,
      steps,
    ),
  );
}

// Indexed strips share vertices at the seam. Planar closures can have real
// cut-outs, so a view up through the foot also sees the mounting bores.
export class Shell {
  points: Ring = [];
  indices: number[] = [];
  shades: number[] = [];

  vertex(p: Point, shade: number) {
    this.shades.push(shade);
    return this.points.push(p) - 1;
  }

  ring(points: Ring, shade = 1) {
    return points.map((p) => this.vertex(p, shade));
  }

  join(a: number[], b: number[], skip?: (i: number) => boolean) {
    for (let i = 0; i < a.length; i++) {
      if (skip?.(i)) continue;
      const j = (i + 1) % a.length;
      this.indices.push(a[i], a[j], b[i], b[i], a[j], b[j]);
    }
  }

  fill(outer: number[], holes: number[][] = [], up = true, plane: "xz" | "xy" | "zy" = "xz") {
    // Triangulate at export precision so nearly straight segments stay collinear.
    // In the XY plane the default winding faces the mounting wall (-Z).
    const horizontal = plane === "zy" ? 2 : 0;
    const axis = plane === "xz" ? 2 : 1;
    const project = (r: number[]) => r.map((i) => new Vector2(Math.fround(this.points[i][horizontal] * 0.001), Math.fround(this.points[i][axis] * 0.001)));
    const ids = outer.concat(...holes);
    for (const [a, b, c] of ShapeUtils.triangulateShape(project(outer), holes.map(project))) {
      this.indices.push(ids[a], ids[up ? c : b], ids[up ? b : c]);
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.points.flat(), 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    if (this.shades.some((s) => s !== 1)) {
      g.setAttribute(
        "color",
        new Float32BufferAttribute(
          this.shades.flatMap((s) => [s, s, s]),
          3,
        ),
      );
    }
    return g;
  }
}

export function section(y: number, plan: number[], inset = 0): Ring {
  const half: Ring = [];
  for (let i = 0; i < plan.length; i += 2) {
    half.push([plan[i] * (1 - inset / 150), y, plan[i + 1] + ((300 - plan[i + 1]) * inset) / 250]);
  }
  return mirror(half);
}

// Leave a patch out of the spline grid for each aperture. Stitch the
// outline to the chamfer, sharing indices all the way around the opening.
export type Patch = { i: number; j: number; width: number; height: number };
export function perimeter(grid: number[][], { i, j, width, height }: Patch) {
  const edge = [];
  for (let k = 0; k < width; k++) edge.push(grid[j][i + k]);
  for (let k = 0; k < height; k++) edge.push(grid[j + k][i + width]);
  for (let k = 0; k < width; k++) edge.push(grid[j + height][i + width - k]);
  for (let k = 0; k < height; k++) edge.push(grid[j + height - k][i]);
  return edge;
}
