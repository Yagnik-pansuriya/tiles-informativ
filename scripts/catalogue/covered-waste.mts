import { blend, solid, sweep, type Ware } from "./ceramic.mjs";
import { circle, Shell, type Ring } from "./profile.mjs";

// The 45 mm bore exits at the underside of the bowl. On an arched
// base that can be higher than the feet. Both heights are in mm.
export function wasteProfile(
  floor: Ring, centre: number, profile: "stepped" | "sloped" | "shallow" | "flush" = "stepped",
  lift = 0, bottom = 0,
  ring = (radius: number, y: number) => circle(0, y, centre, radius, radius, floor.length),
): Ring[] {
  const bore = (radius: number, y: number) => ring(radius, y + bottom);
  const drain = (radius: number, y: number) => ring(radius, y + lift);
  const seat = drain(43, profile === "shallow" || profile === "flush" ? 15 : 17);
  // Keep the 75 mm diameter at y = 14.5 and clearance under the fitted cap.
  const recess = {
    // A small cover needs a flat land close to the bore.
    flush: [[40, 14.8], [37.5, 14.5], [35, 14.2], [29, 14.1], [24, 14], [22.8, 13.9], [22.5, 13.5], [22.5, 13]],
    shallow: [[40, 14.8], [37.5, 14.5], [35, 14.2], [32, 13.6], [30, 12.4], [25, 11]],
    sloped: [[40, 16.2], [37.5, 14.5], [35, 12.8], [30, 11.6], [25, 11]],
    stepped: [[39, 16], [37.5, 15.5], [37.5, 14.5], [37.5, 13], [35, 11], [25, 11]],
  }[profile];
  return [
    blend(floor, seat, 0.43), blend(floor, seat, 0.82), seat,
    ...recess.map(([radius, y]) => drain(radius, y)),
    drain(22.5, 10), drain(22.5, 8), ...(lift > bottom ? [bore(22.5, 8)] : []),
    bore(22.5, 2), bore(23, 0), bore(27, 0), bore(32, 0),
  ];
}

// Sweep from the mounting plane around the lip and down through the waste.
// The low cover sits almost flush with the surrounding floor.
export function addBasinWithLowCover(
  ware: Ware,
  profile: Ring[],
  { centre, lift, radius }: { centre: number; lift: number; radius: number },
) {
  const shell = new Shell();
  const body = sweep(
    shell,
    [...profile, ...wasteProfile(profile.at(-1)!, centre, "shallow", lift)],
    ([x, y, z]) => {
      const shade = 1 - 0.08 * (1 - y / ware.height);
      if (Math.hypot(x, z - centre) > 37.5 || y < 1) return shade;
      return shade * Math.min(1, Math.max(0.07, (y - lift - 5) / 9));
    },
    4,
  );
  shell.fill(body.start, [body.end], false);
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, centre] });
  addLowWasteCap(ware, centre, lift, radius);
  return ceramic;
}

export function addLowWasteCap(ware: Ware, centre: number, lift: number, radius: number) {
  const cap = (r: number, y: number) => circle(0, lift + y, centre, r * (radius / 31));
  ware.part(
    "Waste_Cap",
    solid(
      [
        cap(27, 14.5), cap(30, 14.5), cap(31, 15), cap(31, 15.5),
        cap(30, 16.1), cap(23, 18), cap(12, 19), cap(3, 19),
      ],
      ([, y]) => Math.min(1, 0.24 + (y - lift - 14.5) / 0.85),
    ),
  );
}

export function addWasteCap(ware: Ware, lift = 0, radius = 33) {
  const centre = ware.depth / 2;
  // The installation photo shows a low white dome. Keep it removable and
  // leave a gap above the seat so the passage below stays clear.
  const cap = (r: number, y: number) => circle(0, y + lift, centre, r * (radius / 33));
  ware.part(
    "Waste_Cap",
    solid(
      [
        cap(28, 14.5), cap(32, 14.5), cap(33, 15.2), cap(33, 17),
        cap(31, 18.5), cap(21, 21.5), cap(9, 22.8), cap(3, 22.8),
      ],
      // The underside is in shadow when seen up through the bore.
      ([, y]) => Math.min(1, 0.07 + (y - lift - 14.5) / 2.5),
    ),
  );
}
