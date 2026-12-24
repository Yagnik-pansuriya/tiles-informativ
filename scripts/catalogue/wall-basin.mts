import { sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { Shell, type Point, type Ring } from "./profile.mjs";

// The front corners are much broader than the returns against the wall.
// Keep the back straight with a single edge between the two tangencies.
export function wallOutline(half: number, back: number, front: number, y: number, rx: number, rz: number, rear: number): Ring {
  const side: Ring = [];
  for (let i = 0; i < 12; i++) side.push([((half - rx) * i) / 12, y, front]);
  for (let i = 0; i <= 32; i++) {
    const a = (i * Math.PI) / 64;
    side.push([half - rx + rx * Math.sin(a), y, front - rz + rz * Math.cos(a)]);
  }
  for (let i = 0; i <= 12; i++) {
    const a = (i * Math.PI) / 24;
    side.push([half - rear + rear * Math.cos(a), y, back + rear - rear * Math.sin(a)]);
  }
  return [...side, ...side.slice(1).reverse().map(([x, h, z]): Point => [-x, h, z])];
}

// Leave the central panel open so the two through slots can be stitched
// into both faces of the mounting wall.
function walls(shell: Shell, rows: Ring[], panelStart: number, inside = false) {
  const loops = rows.map((r) => shell.ring(r, inside ? Math.max(0.4, 0.92 - r[0][1] / 90) : 1));
  const k = Math.floor(loops[0].length / 2);
  for (let i = 0; i < loops.length - 1; i++) {
    const skip = (j: number) => i === panelStart && j === k;
    if (inside) shell.join(loops[i + 1], loops[i], skip);
    else shell.join(loops[i], loops[i + 1], skip);
  }
  const a = loops[panelStart], b = loops[panelStart + 1];
  return { start: loops[0], end: loops.at(-1)!, panel: [a[k], a[k + 1], b[k + 1], b[k]] };
}

type WallBasin = {
  outer: (y: number, inset?: number) => Ring;
  base: Ring[];
  bowl: Ring[];
  tap: number;
  tapRadius: number;
  waste: number;
  lift: number;
  capRadius: number;
  seat: "shallow" | "flush";
  shelfThickness: number;
  accessHalfWidth: number;
  accessFront: number;
  fixingSpacing: number;
  fixingHeight: number;
  slotRadius: number;
  slotHalfRun: number;
};

export function mountingSlots(shell: Shell, fixings: number[][], slotRadius: number, halfRun: number) {
  return fixings.map(([x, y]) => {
    const slot = (z: number, flare = 0): Ring => {
      const loop: Ring = [];
      const radius = slotRadius + flare;
      for (const sign of [1, -1]) {
        for (let i = 0; i <= 24; i++) {
          const a = (i * Math.PI) / 24;
          loop.push([x + sign * (halfRun + radius * Math.sin(a)), y + sign * radius * Math.cos(a), z]);
        }
      }
      return loop;
    };
    return sweep(shell, [
      slot(0, 2), slot(0, 1), slot(1), slot(3), slot(15), slot(17), slot(18, 1), slot(18, 2),
    ], ([,, z]) => Math.max(0.14, 1 - z / 6));
  });
}

export function addWallBasin(ware: Ware, profile: WallBasin) {
  const { height } = ware;
  const { outer, tap, tapRadius, waste, lift, capRadius, accessHalfWidth, accessFront, fixingSpacing, fixingHeight } = profile;
  const shell = new Shell();
  const body = walls(shell, [
    ...profile.base, outer(height - 8), outer(height - 6), outer(height - 3),
    outer(height - 1.5, 0.4), outer(height - 0.4, 1.5), outer(height, 2.6), outer(height, 3.5),
  ], profile.base.length - 1);

  // The drawing dimensions the fixing centres. Slot size and the access
  // recess under the tap shelf are estimates from the available views.
  const roof = height - profile.shelfThickness;
  const recess = (y: number, e = 0) => wallOutline(accessHalfWidth + e, 18 - e, accessFront + e, y, 10 + e, 10 + e, 10 + e);
  const cavity = walls(shell, [
    recess(0, 2.5), recess(0.5, 1), recess(2), recess(6), recess(roof - 4),
    recess(roof - 2), recess(roof - 0.5, -1), recess(roof, -2.5),
  ], 3, true);
  const fixings = [-1, 1].map((sign) => [sign * fixingSpacing / 2, fixingHeight]);
  const slots = mountingSlots(shell, fixings, profile.slotRadius, profile.slotHalfRun);
  shell.fill(body.panel, slots.map((s) => s.start), true, "xy");
  shell.fill(cavity.panel, slots.map((s) => s.end), false, "xy");
  const socket = tapSocket(shell, tap, height, tapRadius, roof);
  const floor = profile.bowl.at(-1)!;
  const bowl = sweep(shell, [
    ...profile.bowl, ...wasteProfile(floor, waste, profile.seat, lift),
  ], ([x, y, z]) => Math.hypot(x, z - waste) > 37.5 || y < 1 ? 1 : Math.min(1, Math.max(0.07, (y - lift - 5) / 9)), 4);

  shell.fill(body.end, [bowl.start, socket.start]);
  shell.fill(body.start, [bowl.end, cavity.start], false);
  shell.fill(cavity.end, [socket.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, capRadius);
  return ceramic;
}
