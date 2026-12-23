import { blend, solid, stamp, sweep, type Ware } from "./ceramic.mjs";
import { circle, roundedRectangle, Shell } from "./profile.mjs";

export async function writeLenz(file: string, ware: Ware) {
  const { width, depth, height } = ware;
  const shell = new Shell();
  const centre = depth / 2;
  // DOCX 14 calls for vertical faces on all sides. The only setback is the
  // small roll under the foot. The plan and installation photo suggest R42.
  const outline = (inset: number, y: number, radius = 42 - inset, endInset = inset) =>
    roundedRectangle(width - 2 * inset, endInset, depth - endInset, radius, y);
  const foot = outline(12, 0);
  const floor = outline(47, 25, 19, 55);
  const drain = (radius: number, y: number) => circle(0, y, centre, radius, radius, floor.length);
  const seat = drain(43, 17);

  // Roll the thin rim directly into the bowl. Gradually tighten the corner
  // radius as the walls turn into the broad rectangular floor in the plan.
  const body = sweep(
    shell,
    [
      foot, outline(7, 0), outline(2, 1), outline(0, 6), outline(0, 10),
      outline(0, 48), outline(0, height - 14), outline(0, height - 3),
      outline(0.6, height - 0.6), outline(2, height), outline(3, height), outline(4, height),
      outline(5.6, height - 0.6), outline(6, height - 3), outline(7, height - 14),
      outline(10, 82, 36), outline(14, 61, 36, 17), outline(20, 44, 32, 25),
      outline(31, 31, 26, 37), floor,
      blend(floor, seat, 0.43), blend(floor, seat, 0.82), seat,
      // Recess the 75 mm waste seat around a 45 mm through-bore.
      drain(39, 16), drain(37.5, 15.5), drain(37.5, 14.5), drain(37.5, 13), drain(35, 11), drain(25, 11),
      drain(22.5, 10), drain(22.5, 8), drain(22.5, 2), drain(23, 0), drain(27, 0), drain(32, 0),
    ],
    ([x, y, z]) => {
      const r = Math.hypot(x, z - centre);
      // Limit the shadow to the bowl. The four outside corners share the
      // same glaze as the long faces, including along the rolled foot.
      const dx = Math.max(0, Math.abs(x) - (width / 2 - 42));
      const dz = Math.max(0, Math.abs(z - centre) - (centre - 42));
      if (y < 1 || Math.hypot(dx, dz) > 37) return 1;
      const shade = 1 - 0.12 * (1 - y / height);
      return r > 43 ? shade : shade * Math.max(0.08, 1 - (17 - y) / 10);
    },
    4,
  );
  shell.fill(body.start, [body.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, centre] });

  // The installation photo shows a low white dome. Keep it removable and
  // leave a gap above the seat so the passage below stays clear.
  const cap = (r: number, y: number) => circle(0, y, centre, r);
  ware.part(
    "Waste_Cap",
    solid(
      [
        cap(28, 14.5), cap(32, 14.5), cap(33, 15.2), cap(33, 17),
        cap(31, 18.5), cap(21, 21.5), cap(9, 22.8), cap(3, 22.8),
      ],
      // The underside is in shadow when seen up through the bore.
      ([, y]) => Math.min(1, 0.07 + (y - 14.5) / 2.5),
    ),
  );
  const ink = await stamp(ware.doc, ware.root, ceramic, [-48, height - 22, 8], "front", 66);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
