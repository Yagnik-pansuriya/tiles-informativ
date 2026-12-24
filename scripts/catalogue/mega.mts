import { blend, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { circle, mirror, Shell, type Ring } from "./profile.mjs";

// D-shaped sections run from the front to each end of the straight back.
// Keep identical sampling through the raised shoulders and the lowered lip.
const arc = 48,
  side = 32,
  corner = 10,
  backSteps = 32;
const end = arc + side + corner;
const left = end + 2 * backSteps;

function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

function section(half: number, front: number, tangent: number, back: number, radius: number, y: number, drop = 0): Ring {
  const right: Ring = [];
  // The opening meets the wings in a corner. The outside is a full
  // ellipse. Ease that corner out as the bowl rolls into the floor.
  const cut = 0.5 * smooth((tangent - 196) / 58);
  const angle = Math.PI / 2 - cut;
  // Align the ends of the inner lip with the outer roll. Continue the
  // outside arc around the corner on the way back to the wall.
  const extra = Math.round(17 * (1 - smooth((tangent - 190) / 62)));
  for (let i = 0; i < arc + extra; i++) {
    const t = (angle * i) / (arc + extra);
    const x = (half * Math.sin(t)) / Math.sin(angle);
    const z = tangent + ((front - tangent) * (Math.cos(t) - Math.cos(angle))) / (1 - Math.cos(angle));
    const u = Math.min((half - x) / 19, (208 - x) / 32);
    right.push([x, y - drop * smooth(u), z]);
  }
  for (let i = 0; i < side - extra; i++) {
    const t = i / (side - extra);
    right.push([half - 0.2 * Math.sin(Math.PI * t) ** 2, y, tangent + (back + radius - tangent) * t]);
  }
  for (let i = 0; i < corner; i++) {
    const t = (i * Math.PI) / (2 * corner);
    right.push([half - radius * (1 - Math.cos(t)), y, back + radius * (1 - Math.sin(t))]);
  }
  for (let i = 0; i <= backSteps; i++) right.push([(half - radius) * (1 - i / backSteps), y, back]);
  return mirror(right);
}

// Image 63 shows two short feet with a broad arch between them.
function arch(x: number) {
  const u = Math.abs(x);
  const cut = smooth((u - 110) / 20);
  const toe = smooth((u - 154) / 29);
  const bridge = 23 * Math.max(0, 1 - (u / 120) ** 2);
  return bridge - 36 * (cut - toe) + 6 * Math.min(1, ((u - 142) / 20) ** 2) * (cut - toe);
}

function mountingHoles(shell: Shell) {
  // The small third port appears on the right when looking at the rear.
  return [
    [-65, 132, 6, 5],
    [65, 132, 6, 5],
    [-194, 142, 6, 0],
  ].map(([x, y, radius, run]) => {
    const port = (z: number, bevel = 0): Ring => {
      const ring: Ring = [];
      for (const sign of [1, -1]) {
        for (let i = 0; i < (run ? 25 : 24); i++) {
          const t = (Math.PI * i) / 24;
          ring.push([x + sign * (run + (radius + bevel) * Math.sin(t)), y + sign * (radius + bevel) * Math.cos(t), z]);
        }
      }
      return ring;
    };
    return sweep(
      shell,
      [port(0, 2), port(0, 1), port(1), port(4), port(15), port(17), port(18, 1), port(18, 2)],
      ([, , z]) => Math.max(0.09, 1 - z / 2.6),
    );
  });
}

export async function writeMega(file: string, ware: Ware) {
  const shell = new Shell();
  const { height, width, depth } = ware;
  const waste = 174,
    lift = 50,
    tap = 62,
    deck = 155,
    roof = 142;
  const half = width / 2;
  // Build down from the lip. Omit the rear strip where the flat wall plate
  // will connect to the underside, keeping all edges shared.
  const skipBack = (i: number) => i >= end && i < left;
  const back = (ids: number[]) => ids.slice(end, left + 1);
  let prev: number[] = [];
  const outside = (row: Ring, gap = false, shade = 1) => {
    const ids = row.map((p, i) => (gap && i > end && i < left ? -1 : shell.vertex(p, shade)));
    if (prev.length) shell.join(ids, prev, gap || prev[end + 1] < 0 ? skipBack : undefined);
    prev = ids;
    return ids;
  };
  const rim = (i: number, h: number, z: number) => section(half - i, depth - i, 190, z, 12, h, 16);
  const lip = outside(rim(7, height, 6));
  outside(rim(4, height - 0.4, 3));
  outside(rim(1.5, height - 2, 1));
  const plate = [outside(rim(0, height - 5, 0))];
  plate.push(outside(section(230, 370, 190, 0, 12, 157, 16), true));
  plate.push(outside(section(228, 367, 190, 0, 12, 141, 15), true));
  plate.push(outside(section(224, 357, 189, 0, 12, 122, 12), true));
  const lower = (half: number, front: number, z: number, y: number, feet = true) => {
    const row = section(half, front, 185, z, 12, y);
    if (feet) {
      for (let i = end + 1; i < left; i++) {
        const x = row[i][0];
        const edge = smooth((Math.abs(x) - 196) / 7);
        row[i][1] += arch(x) + (1 - edge) * (z === 18 ? 4 : z === 17 ? 1 : 0);
      }
    }
    return row;
  };
  plate.push(outside(lower(215, 345, 0, 97)));
  const span = (rows: number[][]) => [
    ...back(rows[0]),
    ...rows.slice(1, -1).map((r) => r[left]),
    ...back(rows.at(-1)!).reverse(),
    ...rows
      .slice(1, -1)
      .reverse()
      .map((r) => r[end]),
  ];
  const holes = mountingHoles(shell);
  shell.fill(
    span(plate),
    holes.map((s) => s.start),
    true,
    "xy",
  );
  outside(lower(213.5, 343, 1, 95.6));
  outside(lower(212, 341, 4, 94.4));
  outside(lower(210, 338, 14, 93.4));
  outside(lower(209, 336, 17, 93));
  const rail = outside(lower(208, 334, 18, 92.6));
  const passage = [rail];
  for (const [w, f, z, h] of [
    [206, 331, 24, 92],
    [201, 324, 42, 89],
    [195, 316, 68, 86],
    [185, 305, 85, 81.5],
  ]) {
    passage.push(outside(lower(w, f, z, h), true, 0.88));
  }
  const far = outside(lower(181, 299, 89, 80, false), false, 0.96);
  passage.push(far);

  // The tap and rear bores open into the same space under the shelf.
  const cap = passage.map((r, i) => {
    const [x, , z] = shell.points[r[end]];
    const a = x + 11;
    return [shell.vertex([a, roof, z], 0.45), shell.vertex([-a, i === 0 ? 154 : roof, z], 0.45)];
  });
  const notch = shell.vertex([-181, 154, 18], 0.5);
  const shoulder = shell.vertex([-172, roof, 18], 0.5);
  shell.fill(
    [...back(rail), cap[0][1], notch, shoulder, cap[0][0]],
    holes.map((s) => s.end),
    false,
    "xy",
  );
  shell.fill([...back(far), ...cap.at(-1)!.slice().reverse()], [], true, "xy");
  for (let i = 1; i < passage.length; i++) {
    for (const [j, k] of [
      [0, end],
      [1, left],
    ]) {
      const quad = [passage[i - 1][k], cap[i - 1][j], cap[i][j], passage[i][k]];
      const [a, b, c, d] = j ? quad : quad.reverse();
      shell.indices.push(a, b, c, a, c, d);
    }
  }
  const socket = tapSocket(shell, tap, deck, 17.5, roof);
  shell.fill(
    [
      ...cap.map((a) => a[0]),
      ...cap
        .slice(1)
        .map((a) => a[1])
        .reverse(),
      shoulder,
    ],
    [socket.end],
    false,
  );
  shell.indices.push(notch, cap[1][1], cap[0][1], shoulder, cap[1][1], notch);

  // Turn the underside into the central waste boss.
  const foot = (r: number, y: number) => circle(0, y, waste, r, r, lip.length);
  outside(lower(173, 289, 94, 73, false));
  outside(section(156, 271, 174, 103, 34, 63));
  outside(section(129, 252, 172, 111, 43, 54));
  outside(section(98, 239, 170, 119, 49, 46));
  outside(blend(section(81, 234, 172, 120, 48, 41), foot(61, 38), 0.6));
  outside(foot(54, 35));
  outside(foot(48, 32));
  outside(foot(45, 27));
  outside(foot(40, 6));
  outside(foot(38, 2));
  const bottom = outside(foot(34, 0));

  // The rolled nose sits below the two wide wings. The wings continue
  // down to a recessed tap shelf, leaving a raised curb against the wall.
  let last = lip;
  const top = (row: Ring, cut = false) => {
    const ring = shell.ring(row);
    shell.join(last, ring, cut ? skipBack : undefined);
    last = ring;
    return ring;
  };
  const inside = section(188, 352, 260, 12, 10, 170, 12);
  top(blend(rim(7, height, 6), inside, 0.52));
  top(inside);
  top(section(185, 350, 258, 14, 10, 169, 12));
  top(section(183, 348, 256, 16, 10, 166, 11));
  top(section(182, 347, 255, 18, 10, 159, 6));
  const shelf = top(section(181, 346, 254, 22, 10, deck, 4));
  const sill = top(section(179, 344, 253, 106, 10, deck, 8), true);
  shell.fill([...back(shelf), ...back(sill).reverse()], [socket.start]);
  // The crease below the logo rises towards both side rims. Fade that
  // rise into the floor before the circular recess around the drain.
  const insideWall = (row: Ring) => {
    for (const p of row) {
      const [x, y, z] = p;
      const rise = 0.82 * (deck - y) * (Math.abs(x) / 180) ** 2.6;
      p[1] += rise * (1 - smooth((z - 115) / 98));
    }
    return row;
  };
  const floor = insideWall(section(104, 245, 177, 126, 42, 71));
  const walls = [
    section(178, 343, 252, 108, 10, 154, 10),
    section(177, 342, 251, 110, 10, 152, 14),
    section(176, 341, 250, 112, 11, 148, 17),
    section(175, 337, 247, 113, 11, 140, 19),
    section(173, 328, 240, 114, 12, 126, 18),
    section(169, 314, 230, 115, 13, 111, 16),
    section(162, 299, 217, 116, 14, 98, 14),
    section(151, 283, 205, 117, 16, 88, 10),
    section(135, 266, 198, 118, 19, 80, 6),
    section(119, 254, 186, 120, 28, 75, 2),
  ].map(insideWall);
  const bowl = sweep(
    shell,
    [...walls, floor, ...wasteProfile(floor, waste, "shallow", lift)],
    ([x, y, z]) => (Math.hypot(x, z - waste) < 37.5 && y > 1 ? Math.max(0.065, Math.min(1, (y - lift - 5) / 9)) : 1),
    4,
  );
  shell.join(sill, bowl.start);
  shell.fill(bottom, [bowl.end], false);
  // Darken the sheltered side of the bores without tinting the outer wall.
  for (const id of back(far)) shell.shades[id] = 0.46;
  const ceramic = shell.geometry();
  ware.part("Glazed_Basin", ceramic).setExtras({
    waste_mm: [0, waste],
    tap_mm: [0, tap],
    fixings_mm: [
      [-65, 132],
      [65, 132],
    ],
    port_mm: [-194, 142],
  });
  addLowWasteCap(ware, waste, lift, 31);
  const ink = await stamp(ware.doc, ware.root, ceramic, [0, 132, 114], "front", 55);
  ink.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
