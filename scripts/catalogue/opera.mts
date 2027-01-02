import { opalBase, opalHood } from "./opal.mjs";
import { spline, type Point, type Ring, type Shell } from "./profile.mjs";

// Keep the deck and cap common to the two 660 mm castings. Opera's
// shoulders start rolling in lower down, below the area marked in DOCX 31.
export function operaHood() {
  return opalHood().map(row => {
    for (const p of row) {
      const t = Math.max(0, 1 - ((p[1] - 571) / 83) ** 2);
      p[0] *= 1 - 0.047 * t ** 2;
    }
    return sideSamples(row, 44);
  });
}

// Extra columns keep the waves smooth along the straight returns.
function sideSamples(row: Ring, side: number) {
  const [x, y, z] = row[side];
  const run: Ring = Array.from({ length: 7 }, (_, i) => [x, y, z + (row[side + 1][2] - z) * (i + 1) / 8]);
  return [...row.slice(0, side + 1), ...run, ...row.slice(side + 1, -side),
    ...run.reverse().map(([x, y, z]): Point => [-x, y, z]), ...row.slice(-side)];
}

export function operaBase() {
  return opalBase().map(row => {
    for (const p of row) {
      const t = Math.max(0, 1 - p[1] / 350);
      p[0] *= 1 + 0.035 * t - 0.05 * Math.max(0, 1 - p[1] / 68) ** 2;
      // The white foot rolls inward below the lower wave on Opera.
      p[2] += 17 * t * Math.max(0, 1 - p[2] / 250)
        - 13 * Math.max(0, 1 - p[1] / 95) ** 2 * Math.max(0, (p[2] - 350) / 258);
    }
    return sideSamples(sideSamples(row, 48), 44);
  });
}

// Three heights at each station describe the white foot and the two
// edges of the upper white band. Mirror the visible sweep on the far side.
const levels = spline([
  [105, 173, 326], [105, 173, 326], [92, 177, 318], [70, 190, 301],
  [55, 209, 280], [56, 216, 268], [63, 208, 271], [72, 193, 276],
  [81, 179, 286], [85, 165, 299], [84, 151, 306], [76, 143, 306],
  [62, 142, 297], [52, 149, 281], [49, 161, 266], [48, 171, 251],
  [48, 181, 240],
], false, 128);

export function operaCasting(s: Shell, rows: Ring[], white: number[]) {
  const columns = rows[0].map((_, i) => spline(rows.map(row => row[i]), false, 5));
  const stations = rows[0].map((_, i) => {
    const j = Math.min(i, rows[0].length - i);
    // The nose is sampled by angle. Use distance along the straight
    // side to avoid kinks where the spacing changes near the hinge.
    const z = atHeight(columns[i], 200)[2];
    const t = j < 12 ? j / 12 : j <= 44 ? 1 + (j - 12) * 4.5 / 32
      : Math.min(16, 5.5 + (458 - z) / 40);
    return [5, ...levels[Math.round(t * 128)], 337];
  });
  // Resample each column at the glaze boundaries. Both materials share
  // vertices and normals, including at the narrow waist of the wave.
  const start = s.ring(columns.map(c => c[0]));
  let end = start;
  const join = (row: Ring, isWhite: boolean) => {
    const next = s.ring(row);
    const offset = s.indices.length;
    s.join(end, next);
    if (isWhite) white.push(...s.indices.splice(offset));
    end = next;
  };
  for (const y of [0.2, 1, 2, 3]) join(columns.map(c => atHeight(c, y)), true);
  for (let band = 0; band < 4; band++) {
    for (let k = 1; k <= 10; k++) {
      join(columns.map((c, i) => {
        const h = stations[i];
        return atHeight(c, h[band] + (h[band + 1] - h[band]) * k / 10);
      }), band % 2 === 0);
    }
  }
  for (let i = columns[0].findIndex(p => p[1] > 337); i < columns[0].length; i++) {
    join(columns.map(c => c[i]), false);
  }
  return { start, end };
}

function atHeight(column: Ring, y: number): Point {
  const i = column.findIndex(p => p[1] >= y);
  const a = column[i - 1], b = column[i];
  const t = (y - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
}
