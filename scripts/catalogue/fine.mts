import { sweep, type Ware } from "./ceramic.mjs";
import { writeIntegratedBasin } from "./integrated-basin.mjs";
import { circle, type Point, type Ring, type Shell } from "./profile.mjs";
import { mountingSlots, wallOutline } from "./wall-basin.mjs";

const tap = 70;
const waste = 178;
const lift = 122;
const outlet = 103;
const roof = 235;
const fixings = [[-62.5, 202], [62.5, 202]];

// The plan has a broad, slightly flattened nose. The base has tighter
// rear corners and a shorter curve into the straight sides.
function arc(angle: number, power: number) {
  const x = Math.sin(angle), z = Math.cos(angle);
  const r = (Math.abs(x) ** power + Math.abs(z) ** power) ** (-1 / power);
  return [x * r, z * r];
}

// Ease into the flare over 32 mm. The shoulder rises in one continuous
// slope with a wider turn at the nose than along the mounting wall.
function outside(y: number, inset = 0, back = 0): Ring {
  const side: Ring = [];
  const rise = Math.min(251, y) - 114;
  const t = (rise > 16 ? rise : Math.max(0, rise + 16) ** 2 / 64) / 137;
  const half = 113 + 67 * t - 14 * t * (1 - t) - inset;
  const front = 297 + 93 * t - 18 * t * (1 - t) - inset;
  const radius = 149 + 44 * t + 18 * t * (1 - t) - inset;
  const rear = 6 + 9 * t - back;
  for (let i = 0; i <= 48; i++) {
    const [x, z] = arc(i * Math.PI / 96, 2.5);
    side.push([half * x, y, front - radius + radius * z]);
  }
  for (let i = 0; i <= 12; i++) {
    const t = i * Math.PI / 24;
    side.push([half - rear + rear * Math.cos(t), y, back + rear - rear * Math.sin(t)]);
  }
  // The back wall is a single span between the rear corners.
  return [...side, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
}

function bowl(y: number, half: number, rear: number, front: number): Ring {
  const mid = front - half * 0.9;
  return Array.from({ length: 192 }, (_, i) => {
    const [x, z] = arc(i * Math.PI / 96, i <= 48 || i >= 144 ? 2.55 : 2);
    return [half * x, y, mid + z * (z > 0 ? front - mid : mid - rear)];
  });
}

// The rear elevation also shows a small round hole near each upper corner.
function openings(shell: Shell) {
  const slots = mountingSlots(shell, fixings, 10, 6);
  for (const x of [-139, 139]) {
    const bore = (z: number, radius: number) =>
      circle(x, z, 225, radius, radius, 48).map(([u, d, v]): Point => [u, v, d]);
    slots.push(sweep(shell, [
      bore(0, 8), bore(0, 7), bore(1, 6), bore(3, 6),
      bore(15, 6), bore(17, 6), bore(18, 7), bore(18, 8),
    ], ([,, z]) => Math.max(0.14, 1 - z / 6)));
  }
  return slots;
}

export async function writeFine(file: string, ware: Ware) {
  const { height } = ware;
  return writeIntegratedBasin(file, ware, {
    tap, waste, lift, outlet, roof, fixings, openings, capRadius: 26, logo: [0, 234, 121], logoWidth: 45,
    archHeight: 161, archPower: 0.09,
    body: [
      outside(0, 3), outside(0.6, 1), outside(2, 0.2), outside(4),
      outside(94), ...Array.from({ length: 39 }, (_, i) => outside(98 + 4 * i)),
      outside(251),
    ],
    rim: [
      outside(height - 2, 0.6, 0.6), outside(height - 0.5, 2, 2),
      outside(height, 4, 4), outside(height, 5, 5),
    ],
    hollow: [
      wallOutline(94, 0, 275, 0, 89, 132, 3),
      wallOutline(92, 0, 273, 4, 87, 130, 3),
      wallOutline(82, 0, 273, outlet, 78, 121, 3),
    ],
    recess: [
      wallOutline(80, 18, 99, outlet, 9, 9, 3),
      wallOutline(80, 18, 99, 163, 9, 9, 3),
      wallOutline(106, 18, 99, 186, 9, 9, 3),
      wallOutline(154, 18, 99, 220, 9, 9, 3),
      wallOutline(157, 18, 99, roof, 9, 9, 3),
    ],
    bowl: [
      bowl(height, 164, 114, 382), bowl(height, 161, 117, 380),
      bowl(254, 158, 119, 378), bowl(251, 155, 121, 375),
      bowl(229, 146, 123, 354), bowl(201, 130, 125, 327),
      bowl(177, 110, 127, 301), bowl(157, 92, 128, 277),
      bowl(148, 79, 129, 265), bowl(142, 64, 130, 241),
    ],
  });
}
