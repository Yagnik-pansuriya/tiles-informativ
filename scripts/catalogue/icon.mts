import { hollowPedestal, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { sampleBowl, Shell, type Point } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";

const tap = 66;
const waste = 228;
const lift = 710;

export async function writeIcon(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const outlet = height - 170;
  const shell = new Shell();

  // Keep the long runs at the wall square. The front shoulders turn
  // through broad arcs into a short straight section across the nose.
  const apron = (y: number, side: number, rear: number, front: number, radius: number) =>
    wallOutline(width / 2 - side, rear, depth - front, y, radius, radius * 0.97, 5);
  const exterior = sweep(shell, [
    apron(outlet, 158, 10, 135, 30),
    apron(outlet, 155, 10, 132, 33),
    apron(681, 152, 10, 129, 37),
    apron(701, 132, 8, 111, 55),
    apron(723, 97, 6, 84, 80),
    apron(749, 57, 3, 56, 104),
    apron(760, 34, 1, 37, 132),
    apron(765, 12, 0, 19, 151),
    apron(768, 4, 0, 10, 157),
    apron(775, 2, 0, 6, 158),
    apron(831, 0, 0, 0, 157),
    apron(837, 0, 0, 0, 157),
    apron(841, 0, 0, 0, 157),
    apron(844, 1, 1, 1, 156),
    apron(height, 4, 4, 4, 153),
    apron(height, 6, 6, 6, 151),
  ]);

  // The rear edge of the bowl is almost straight. Below the stamp
  // it rolls into a broad floor while the two ends slope inward.
  const inner = (y: number, half: number, rear: number, front: number, radius: number, corner: number) =>
    sampleBowl(wallOutline(half, rear, front, y, radius, radius * 0.91, corner), waste);
  const floor = inner(736, 122, 158, 303, 76, 22);
  const bowl = sweep(shell, [
    inner(height, 239, 115, 395, 146, 8),
    inner(height, 237, 117, 393, 144, 8),
    inner(844, 235, 119, 391, 142, 8),
    inner(840, 232, 121, 389, 140, 9),
    inner(821, 218, 125, 380, 134, 14),
    inner(789, 190, 133, 362, 114, 16),
    inner(752, 152, 142, 328, 92, 19),
    inner(740, 134, 151, 313, 84, 21),
    floor,
    ...wasteProfile(floor, waste, "flush", lift, outlet),
  ], ([x, y, z]) => {
    if (Math.hypot(x, z - waste) > 37.5 || y < outlet + 1) return 1;
    return Math.max(0.07, Math.min(1, (y - lift - 5) / 9));
  }, 4);

  const access = (y: number, inset: number) =>
    wallOutline(68 - inset, 18 + inset, 102 - inset, y, 14, 14, 10);
  const pocket = sweep(shell, [
    access(820, 6), access(820, 3), access(816, 2),
    access(686, 2), access(677, 1), access(outlet, 0),
  ]);
  const socket = tapSocket(shell, tap, height, 13.5, 820);
  shell.fill(exterior.end, [bowl.start, socket.start]);
  shell.fill(exterior.start, [bowl.end, pocket.end], false);
  shell.fill(pocket.start, [socket.end], false);

  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  addLowWasteCap(ware, waste, lift, 32);

  // The light catches a shallow bow across the face of the pedestal.
  // Retain the straight side faces and leave the drain passage open.
  const leg = (y: number, half: number, rear: number, front: number) =>
    wallOutline(half, rear, front, y, 12, 10, 5).map(([x, h, z]): Point =>
      [x, h, z - 19 * (x / half) ** 2 * (z - rear) / (front - rear)]);
  ware.part("Pedestal", hollowPedestal([
    leg(0, 87, 105, 284), leg(0, 91, 101, 288),
    leg(4, 92, 100, 289), leg(11, 92, 100, 289),
    leg(350, 88, 107, 285), leg(667, 85, 112, 272),
    leg(outlet, 85, 112, 272), leg(outlet, 82, 115, 269),
  ], waste));

  const logo = await stamp(ware.doc, ware.root, ceramic, [0, 819, 127], "front", 59);
  logo.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
