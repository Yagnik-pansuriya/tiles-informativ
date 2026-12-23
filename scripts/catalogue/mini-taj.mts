import { stamp, sweep, type Ware } from "./ceramic.mjs";
import { addWasteCap, wasteProfile } from "./covered-waste.mjs";
import { mirror, Shell, type Ring } from "./profile.mjs";

export async function writeMiniTaj(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const centre = depth / 2;
  const footHeight = 12;
  const wasteLift = 16;
  const shell = new Shell();

  // The plan has two straight runs tangent to half-oval ends. Keep the
  // tangent points aligned on the outside and soften them into the floor.
  function outline(inset: number, y: number, run = 76): Ring {
    const rx = width / 2 - inset - run;
    const rz = centre - inset;
    const quarter: Ring = [];
    for (let i = 0; i < 12; i++) quarter.push([(run * i) / 12, y, centre + rz]);
    for (let i = 0; i <= 36; i++) {
      const t = (Math.PI * i) / 72;
      quarter.push([run + rx * Math.sin(t), y, centre + rz * Math.cos(t)]);
    }
    const rear = quarter.slice(0, -1).reverse().map(([x, h, z]): [number, number, number] => [x, h, depth - z]);
    return mirror([...quarter, ...rear]);
  }
  const floor = outline(81, 42, 55);
  const body = sweep(
    shell,
    [
      // The drawing shows an inset support beneath the rounded lower edge.
      outline(70, 0), outline(64, 0), outline(63, 1), outline(60, footHeight),
      outline(57, 13), outline(42, 16), outline(26, 22), outline(14, 27),
      outline(7, 31), outline(2, 38), outline(0, 47), outline(0, 66),
      outline(0, 96), outline(0, height - 26), outline(1.2, height - 13),
      // Round over the narrow lip in a single continuous glazed surface.
      outline(3.5, height - 4), outline(5, height - 0.6), outline(6, height),
      outline(7, height), outline(8, height), outline(9, height - 1.2),
      outline(10, height - 5), outline(11, height - 16),
      outline(13, 105), outline(18, 84), outline(26, 69, 74),
      outline(38, 55, 70), outline(55, 46, 64), floor,
      ...wasteProfile(floor, centre, "stepped", wasteLift),
    ],
    ([x, y, z]) => {
      const r = Math.hypot(x, z - centre);
      if (r > 43) return 1 - 0.085 * (1 - y / height);
      return y < 1 ? 0.92 : 0.92 * Math.min(1, Math.max(0.07, (y - wasteLift - 6) / 11));
    },
    4,
  );
  shell.fill(body.start, [body.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, centre] });
  addWasteCap(ware, wasteLift);
  const ink = await stamp(ware.doc, ware.root, ceramic, [-38, height - 22, 11], "front", 56);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
