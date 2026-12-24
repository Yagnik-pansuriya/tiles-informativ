import { stamp, sweep, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { perimeter, Shell, type Patch, type Point } from "./profile.mjs";
import { mountingSlots } from "./wall-basin.mjs";

const waste = 133;
const outlet = 9;
const lift = 32;
const tap = [172, 50] as const;
const fixings = [[-45, 62], [45, 62]];
const ribs = [101, 132, 161];
const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const blendSlopes = (a: number, b: number, width: number) =>
  Math.max(0, Math.min(a, b) - width / 4 * Math.max(0, 1 - Math.abs(a - b) / width) ** 2);

export async function writeShipla(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const half = width / 2;
  const shell = new Shell();

  const surface = (x: number, z: number) => {
    const ends = ease((half - Math.abs(x)) / 91);
    const rear = ease((z - 11) / 93);
    // The front wall turns up close to the rolled rim. The rear wall
    // runs farther into the basin, as seen in the photo and plan.
    const front = ease((depth - z) / 57);
    const distance = Math.hypot(x, z - waste);
    // The left end is a broad ramp that blends into the rear slope.
    // Carry the fall all the way to the rim instead of leaving a flat band.
    const left = 1 - Math.max(0, 1 - (x + half) / 112) ** 1.55;
    const leftBowl = blendSlopes(left, blendSlopes(rear, front, 0.19), 0.25);
    const centralBowl = ends * rear * front;
    const basin = height - 78 * (centralBowl + (leftBowl - centralBowl) * ease((-x - 55) / 90));
    const floor = lift + 15.5 + (basin - lift - 15.5) * ease((distance - 38) / 18);
    const pad = 1 - ease((Math.hypot(x - tap[0], z - tap[1]) - 21) / 30);
    const soap = ease((x - 103) / 47) * ease((half - 3 - x) / 18);
    // Each rib turns toward the tap at the lower end and sweeps forward
    // near the rim. Widen the ceramic blend where it enters the bowl.
    const turn = ease((x - 139) / 63);
    const ridges = ribs.reduce((sum, centre) => {
      const offset = z - centre + 9 - 23 * turn;
      const rippleWidth = 5.5 + 6 * ease(0.5 + offset / 18) + 2.5 * (1 - turn);
      return sum + 11.5 * Math.exp(-((offset / rippleWidth) ** 2));
    }, 0);
    const headroom = height - floor;
    return floor + pad * headroom + (1 - pad) * soap * ridges * Math.min(1, headroom / 13);
  };

  const underside = (x: number, z: number) => {
    const span = Math.hypot(x / 145, (z - 148) / 103);
    const belly = outlet + 107 * ease((span - 0.60) / 0.42);
    const bevel = 9 + 12 * ease((z - 157) / 78) * (1 - (x / half) ** 6);
    const wall = surface(x, z) - bevel;
    // Ease the underside into the outer wall so the belly reads as one curve.
    const underside = Math.min(wall, belly) - 4.5 * Math.max(0, 1 - Math.abs(wall - belly) / 18) ** 2;
    return underside + (wall - underside) * ease((z - 212) / 30);
  };

  // Use the same rounded perimeter on both faces. The four rectangular
  // patches reserve room for the drain and mixer bores.
  const step = 2.5;
  const columns = Math.ceil(width / step);
  const rows = Math.ceil(depth / step);
  const patch = (x: number, z: number, radius: number): Patch => {
    const i = Math.floor((x + half - radius) / width * columns);
    const j = Math.floor((z - radius) / depth * rows);
    return {
      i, j,
      width: Math.ceil((x + half + radius) / width * columns) - i,
      height: Math.ceil((z + radius) / depth * rows) - j,
    };
  };
  const drainPatch = patch(0, waste, 47);
  const tapPatch = patch(...tap, 22);
  const perimeterPatch = { i: 0, j: 0, width: columns, height: rows };

  function face(up: boolean) {
    const patches = [drainPatch, tapPatch];
    const grid = Array.from({ length: rows + 1 }, (_, j) =>
      Array.from({ length: columns + 1 }, (_, i) => {
        if (patches.some((p) => i > p.i && i < p.i + p.width && j > p.j && j < p.j + p.height)) return -1;
        let x = width * (i / columns - 0.5);
        let z = depth * j / rows;
        const corner = 9;
        const u = Math.max(0, Math.abs(x) - half + corner);
        const v = Math.max(0, Math.abs(z - depth / 2) - depth / 2 + corner);
        const radius = Math.hypot(u, v);
        if (radius > corner) {
          const scale = 1 - corner / radius;
          x -= Math.sign(x) * u * scale;
          z -= Math.sign(z - depth / 2) * v * scale;
        }
        z += 11 * Math.max(0, 1 - z / 40) ** 2;
        // Leave room to roll the full front edge over in section.
        z -= 6 * Math.max(0, (z - 222) / 28) ** 2;
        return shell.vertex([x, (up ? surface : underside)(x, z), z], 1);
      }),
    );
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        if (patches.some((p) => i >= p.i && i < p.i + p.width && j >= p.j && j < p.j + p.height)) continue;
        const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i], d = grid[j + 1][i + 1];
        if (up) shell.indices.push(a, c, b, b, c, d);
        else shell.indices.push(a, b, c, b, d, c);
      }
    }
    return {
      outside: perimeter(grid, perimeterPatch).reverse(),
      drain: perimeter(grid, drainPatch).reverse(),
      tap: perimeter(grid, tapPatch).reverse(),
    };
  }

  const top = face(true);
  const bottom = face(false);
  const boundary = top.outside.map((id) => [...shell.points[id]] as Point);
  const shoulders = boundary.map(([x, , z], i) => {
    const previous = boundary.at(i - 1)!;
    const next = boundary[(i + 1) % boundary.length];
    const dx = next[0] - previous[0];
    const dz = next[2] - previous[2];
    const length = Math.hypot(dx, dz);
    const front = ease((z - 228) / 14);
    return { nx: -dz / length, nz: dx / length, front, inset: ease((half - Math.abs(x)) / 9) };
  });
  let edge = bottom.outside;
  for (const [t, swell] of [[0.12, 0.52], [0.28, 0.85], [0.50, 1], [0.72, 0.91], [0.88, 0.62], [0.96, 0.32]]) {
    const row = boundary.map(([x, y, z], i): Point => {
      const low = shell.points[bottom.outside[i]][1];
      const { nx, nz, front, inset } = shoulders[i];
      const round = (6 * front * inset + 0.6 * (1 - front)) * swell;
      const side = Math.min(half, Math.max(-half, x + nx * round));
      return [side, low + (y - low) * t, z + nz * round];
    });
    const next = shell.ring(row);
    shell.join(edge, next);
    edge = next;
  }
  shell.join(edge, top.outside);

  function aperture(edge: number[], cx: number, cz: number) {
    const bearings = edge.map((id) => {
      const [x, , z] = shell.points[id];
      const distance = Math.hypot(x - cx, z - cz);
      return { dx: (x - cx) / distance, dz: (z - cz) / distance };
    });
    const ring = (radius: number, y: number) =>
      bearings.map(({ dx, dz }): Point => [cx + dx * radius, y, cz + dz * radius]);
    const bridge = (edge: number[], hole: number[], sample: typeof surface, up: boolean) => {
      let previous = edge;
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        const next = i === 12 ? hole : shell.ring(edge.map((id, j): Point => {
          const [a, , b] = shell.points[id];
          const [c, , d] = shell.points[hole[j]];
          const x = a + (c - a) * t;
          const z = b + (d - b) * t;
          return [x, sample(x, z), z];
        }));
        if (up) shell.join(previous, next);
        else shell.join(next, previous);
        previous = next;
      }
    };
    return { ring, bridge };
  }

  const drainOpening = aperture(top.drain, 0, waste);
  const drainRim = drainOpening.ring(44, 0).map(([x, , z]): Point => [x, surface(x, z), z]);
  const drainProfile = wasteProfile(drainRim, waste, "flush", lift, outlet, drainOpening.ring);
  const drain = sweep(shell, [drainRim, ...drainProfile], ([x, y, z]) => {
    if (Math.hypot(x, z - waste) > 37.5 || y < outlet + 1) return 1;
    return Math.max(0.07, Math.min(1, (y - lift - 5) / 9));
  });
  drainOpening.bridge(top.drain, drain.start, surface, true);
  drainOpening.bridge(bottom.drain, drain.end, underside, false);

  const tapOpening = aperture(top.tap, ...tap);
  const socket = sweep(shell, [
    [20.5, height], [18, height - 0.5], [17.5, height - 1.5], [17.5, height - 4], [17.5, height - 6],
    [17.8, height - 8], [19.5, height - 9],
  ].map(([r, y]) => tapOpening.ring(r, y)), ([, y]) => Math.max(0.17, 1 - (height - y) / 7));
  tapOpening.bridge(top.tap, socket.start, surface, true);
  tapOpening.bridge(bottom.tap, socket.end, underside, false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [...tap], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, 29);

  const plate = new Shell();
  const panel = (z: number, top: number) => plate.ring([
    [-91, 0, z], [91, 0, z], [99, top, z], [-99, top, z],
  ]);
  const outer = panel(0, 108);
  const inner = panel(18, 120);
  const slots = mountingSlots(plate, fixings, 5, 5);
  plate.join(outer, inner);
  plate.fill(outer, slots.map((slot) => slot.start), true, "xy");
  plate.fill(inner, slots.map((slot) => slot.end), false, "xy");
  ware.part("Mounting_Plate", plate.geometry());
  const logo = await stamp(ware.doc, ware.root, ceramic, [-26, 108, 21], "front", 38);
  logo.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
