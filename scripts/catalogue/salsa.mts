import type { Ware } from "./ceramic.mjs";
import { writeIntegratedBasin } from "./integrated-basin.mjs";
import { roundedRectangle, type Point, type Ring } from "./profile.mjs";
import { mountingSlots, wallOutline } from "./wall-basin.mjs";

const tap = 68;
const waste = 193;
const lift = 195;
const outlet = 183;
const roof = 329;
const fixings = [[-62.5, 300], [62.5, 300]];

// The plan has straight sides and a slight bow across the front.
function bowed(row: Ring, half: number, front: number, bow: number) {
  return row.map(([x, y, z]): Point => [x, y, z - bow * (x / half) ** 2 * Math.max(0, 1 - (front - z) / 100)]);
}

export async function writeSalsa(file: string, ware: Ware) {
  const { height, width, depth } = ware;
  const shoulder = height - 6;
  const outer = (y: number, inset = 0, back = 0) => {
    const t = Math.min(1, y / shoulder);
    const half = 141 + (width / 2 - 141) * t ** 2.35 - inset;
    const front = 307 + (depth - 307) * t ** 2.15 - inset;
    const radius = 13 + 5 * t - inset;
    return bowed(wallOutline(half, back, front, y, radius, radius, 7 - back), half, front, 5 + 4 * t);
  };
  // A single soft roll into three planar slopes, with a nearly vertical
  // back beneath the logo. Keep the rim level across the tap shelf.
  const bowl = (y: number, half: number, back: number, front: number, radius: number, bow: number) =>
    bowed(roundedRectangle(2 * half, back, front, radius, y), half, front, bow);
  const floor = bowl(216, 122, 139, 326, 11, 0);
  return writeIntegratedBasin(file, ware, {
    tap, waste, lift, outlet, roof, fixings, capRadius: 25, logo: [0, 324, 132], logoWidth: 60,
    archHeight: 258, archPower: 0.64,
    openings: (shell) => mountingSlots(shell, fixings, 10, 5),
    body: [
      outer(0, 3), outer(0.7, 1), outer(2, 0.3), outer(4),
      ...Array.from({ length: 40 }, (_, i) => outer(shoulder * (i + 1) / 40)),
      outer(height - 4),
    ],
    rim: [outer(height - 2, 0.8, 0.6), outer(height - 0.5, 2.5, 2), outer(height, 4, 3.5), outer(height, 5, 4.5)],
    hollow: [
      wallOutline(118, 0, 271, 0, 15, 15, 3),
      wallOutline(116, 0, 269, 4, 14, 14, 3),
      wallOutline(110, 0, 280, 110, 14, 14, 3),
      wallOutline(105, 0, 295, outlet, 14, 14, 3),
    ],
    recess: [
      wallOutline(96, 18, 108, outlet, 9, 9, 3),
      wallOutline(96, 18, 108, roof, 9, 9, 3),
    ],
    bowl: [
      bowl(height, 211, 122, 430, 13, 9),
      bowl(height, 209, 124, 428, 12, 9),
      bowl(349, 207, 126, 426, 11, 9),
      bowl(345, 204, 127, 423, 10, 9),
      bowl(285, 169, 131, 380, 10, 5),
      bowl(225, 134, 135, 337, 10, 1),
      bowl(218, 130, 136, 332, 10, 0),
      floor,
    ],
  });
}
