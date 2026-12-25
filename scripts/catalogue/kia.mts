import { hollowPedestal, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { sampleBowl, Shell } from "./profile.mjs";
import { wallOutline } from "./wall-basin.mjs";

const waste = 200;
const outlet = 710;
const lift = 721;
const tap = 46;

export async function writeKia(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const shell = new Shell();
  const apron = (y: number, side: number, rear: number, front: number, radius: number) =>
    wallOutline(width / 2 - side, rear, depth - front, y, radius, radius * 0.88, 5);

  // The visible apron turns in at the lower edge. Tuck the deeper
  // ceramic seat under the bowl so it meets the full-height pedestal.
  const exterior = sweep(shell, [
    apron(outlet, 159, 8, 112, 30),
    apron(outlet, 153, 8, 106, 33),
    apron(714, 132, 8, 91, 39),
    apron(726, 79, 7, 60, 53),
    apron(749, 27, 6, 32, 64),
    apron(757, 10, 5, 17, 71),
    apron(765, 5, 4, 10, 73),
    apron(788, 2, 2, 6, 74),
    apron(824, 0, 0, 0, 75),
    apron(829, 0, 0, 0, 75),
    apron(833, 0, 0, 0, 75),
    apron(838, 2, 2, 2, 73),
    apron(height, 5, 5, 5, 70),
    apron(height, 7, 7, 7, 68),
  ]);

  // The front rim is thin. The rear run opens out into a deeper shelf
  // for the single centered mixer.
  const basin = (y: number, half: number, rear: number, front: number, rounding: number) => {
    const outline = wallOutline(half, rear, front, y, rounding, rounding * 0.84, rounding * 0.81);
    return sampleBowl(outline, waste);
  };
  const floor = basin(741, 139, 147, 323, 50);
  const bowl = sweep(shell, [
    basin(height, 245, 102, 390, 70),
    basin(height, 242, 104, 388, 70),
    basin(838, 239, 107, 385, 70),
    basin(831, 234, 112, 380, 70),
    basin(818, 222, 119, 369, 70),
    basin(797, 205, 128, 354, 66),
    basin(775, 183, 137, 339, 61),
    basin(755, 160, 143, 329, 55),
    floor,
    ...wasteProfile(floor, waste, "flush", lift, outlet),
  ], ([x, y, z]) => {
    if (Math.hypot(x, z - waste) > 37.5 || y < outlet + 1) return 1;
    return Math.max(0.07, Math.min(1, (y - lift - 5) / 9));
  }, 4);

  // An open pocket under the shelf gives access to the mixer bore.
  const pocketRing = (y: number, half: number, back: number, front: number) =>
    wallOutline(half, back, front, y, 10, 10, 8);
  const pocket = sweep(shell, [
    pocketRing(815, 47, 20, 78), pocketRing(813, 50, 18, 80),
    pocketRing(804, 51, 18, 81), pocketRing(713, 53, 16, 83),
    pocketRing(outlet, 55, 14, 85),
  ]);
  const socket = tapSocket(shell, tap, height, 13.5, 815);
  shell.fill(exterior.end, [bowl.start, socket.start]);
  shell.fill(exterior.start, [bowl.end, pocket.end], false);
  shell.fill(pocket.start, [socket.end], false);

  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap] });
  addLowWasteCap(ware, waste, lift, 29);

  // Straight, subtly tapered faces and a more rounded front than rear.
  // The round passage stays open underneath the separate ceramic bowl.
  const leg = (y: number, half: number, back: number, front: number) =>
    wallOutline(half, back, front, y, 26, 22, 6);
  ware.part("Pedestal", hollowPedestal([
    leg(0, 84, 135, 277),
    leg(0, 87, 132, 280),
    leg(3, 89, 130, 282),
    leg(10, 90, 129, 283),
    leg(220, 90, 125, 280),
    leg(460, 90, 117, 276),
    leg(704, 89, 112, 278),
    leg(outlet, 89, 112, 278),
    leg(outlet, 86, 115, 275),
  ], waste));

  const logo = await stamp(ware.doc, ware.root, ceramic, [0, 819, 125], "front", 41);
  logo.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
