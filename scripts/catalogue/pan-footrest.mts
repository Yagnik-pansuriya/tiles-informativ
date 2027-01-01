import type { Shell } from "./profile.mjs";

export function ease(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}

// Each footrest shares its boundary vertices with the flat deck. The two
// 20-inch pans have different rib directions, spacing and bowl tapers.
export function footrest(shell: Shell, side: number, rows: number, sample: (row: number, col: number) => [number, number, number]) {
  const grid = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: 31 }, (_, j) => {
      const [x, y, z] = sample(i, j);
      return shell.vertex([side * x, y, z], 1);
    }),
  );
  for (let i = 1; i < grid.length; i++) {
    const a = grid[i - 1], b = grid[i];
    for (let j = 1; j < a.length; j++) {
      const [u, v] = side === 1 ? [a, b] : [b, a];
      shell.indices.push(u[j - 1], v[j - 1], u[j], u[j], v[j - 1], v[j]);
    }
  }
  return [
    ...grid[0], ...grid.slice(1, -1).map(row => row.at(-1)!),
    ...grid.at(-1)!.slice().reverse(), ...grid.slice(1, -1).reverse().map(row => row[0]),
  ];
}
