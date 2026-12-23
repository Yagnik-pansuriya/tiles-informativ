import { stamp, sweep, type Ware } from "./ceramic.mjs";
import { addWasteCap, wasteProfile } from "./covered-waste.mjs";
import { circle, Shell } from "./profile.mjs";

export async function writeGenX(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const half = width / 2;
  const centre = depth / 2;
  const shell = new Shell();

  // Fit the long edges and the return at each end separately. The rim
  // traced in DOCX 16 narrows earlier at the shoulders than the foot.
  // Both corrections vanish at the axes, preserving the published spans.
  const outline = (x: number, z: number, y: number) => {
    const taper = (1 - y / height) ** 3;
    const row = circle(0, y, centre, x, z, 192);
    for (const point of row) {
      const u = (point[0] / x) ** 2;
      const v = 1 - u;
      point[0] *= 1 - (1 - taper) * v * (0.06 + 0.05 * v);
      point[2] += (point[2] - centre) * u * (0.45 + (0.45 * taper - 0.23) * u);
    }
    return row;
  };
  const rim = (inset: number, drop: number) => outline(half - inset, centre - inset, height - drop);
  const floor = outline(161, 105, 25);
  const body = sweep(
    shell,
    [
      // The foot blends into the convex sides without a projecting step.
      outline(132, 88, 0), outline(151, 98, 0), outline(174, 115, 4),
      outline(188, 126, 11), outline(201, 136, 25), outline(210, 144, 42),
      outline(218, 151, 64), outline(224, 156, 90), rim(1, 29),
      // Thin rolled lip, with a smooth return to the inside wall.
      rim(0, 12), rim(0, 6), rim(0, 3), rim(0.8, 0.7),
      rim(2.4, 0), rim(3.6, 0), rim(4.8, 0), rim(6.7, 0.9), rim(7, 3),
      rim(7.5, 12), rim(9.5, 26), outline(214, 146, 98),
      // Carry the inner wall down to the wider floor seen in image 16.
      outline(209, 142, 76), outline(202, 136, 54), outline(190, 128, 37),
      outline(176, 117, 29),
      floor, ...wasteProfile(floor, centre, "sloped"),
    ],
    ([x, y, z]) => {
      const shade = 1 - 0.13 * (1 - y / height);
      if (Math.hypot(x, z - centre) > 43) return shade;
      return y < 1 ? 0.87 : shade * Math.min(1, Math.max(0.08, (y - 3) / 7));
    },
    4,
  );
  shell.fill(body.start, [body.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, centre] });
  addWasteCap(ware);
  // The black mark sits inside the rear wall, left of centre in the photo.
  const ink = await stamp(ware.doc, ware.root, ceramic, [-91, height - 26, 16], "front", 49);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
