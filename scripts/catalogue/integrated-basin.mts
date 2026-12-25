import { blend, stamp, sweep, tapSocket, type Ware } from "./ceramic.mjs";
import { addLowWasteCap, wasteProfile } from "./covered-waste.mjs";
import { Shell, type Point, type Ring } from "./profile.mjs";

// Start at the left end of the mounting wall and finish at the right.
function fromWall(row: Ring) {
  const seam = Math.ceil(row.length / 2);
  return [...row.slice(seam), ...row.slice(0, seam)];
}

// Leave the back edge open on each row. The mounting face spans the
// ends of these strips and follows the arch up inside the shroud.
function shroud(shell: Shell, rows: Ring[], inside = false) {
  const loops = rows.map((row) => shell.ring(fromWall(row), inside ? 0.55 : 1));
  const skip = (i: number) => i === loops[0].length - 1;
  for (let i = 1; i < loops.length; i++) {
    if (inside) shell.join(loops[i], loops[i - 1], skip);
    else shell.join(loops[i - 1], loops[i], skip);
  }
  const left = loops.map((r) => r[0]);
  const right = loops.map((r) => r.at(-1)!);
  return { base: loops[0], top: loops.at(-1)!, left, right };
}

function arch(shell: Shell, row: number[], height: number, power: number) {
  const [half, base, z] = shell.points[row.at(-1)!];
  const curve = [row.at(-1)!];
  for (let i = 1; i < 48; i++) {
    const t = Math.PI * i / 48;
    curve.push(shell.vertex([half * Math.cos(t), base + (height - base) * Math.sin(t) ** power, z], z === 0 ? 1 : 0.55));
  }
  curve.push(row[0]);
  return curve;
}

type IntegratedProfile = {
  body: Ring[];
  rim: Ring[];
  hollow: Ring[];
  recess: Ring[];
  archHeight: number;
  archPower: number;
  openings: (shell: Shell) => { start: number[]; end: number[] }[];
  bowl: Ring[];
  tap: number;
  waste: number;
  lift: number;
  outlet: number;
  roof: number;
  fixings: number[][];
  capRadius: number;
  logo: Point;
  logoWidth: number;
};

export async function writeIntegratedBasin(file: string, ware: Ware, profile: IntegratedProfile) {
  const { tap, waste, lift, outlet, roof, fixings, archHeight, archPower } = profile;
  const shell = new Shell();
  const body = shroud(shell, profile.body);
  let rim = body.top;
  for (const row of profile.rim) {
    const next = shell.ring(fromWall(row));
    shell.join(rim, next);
    rim = next;
  }

  // The lower cavity continues behind the bowl to the underside of the tap shelf.
  const hollow = shroud(shell, profile.hollow, true);
  const recess = shroud(shell, profile.recess, true);
  const entrance = arch(shell, hollow.top, archHeight, archPower);
  const inner = arch(shell, recess.base, archHeight, archPower);
  // Support the two edges so the arch casts a clean shadow into the opening.
  const from = entrance.map((i) => shell.points[i]);
  const to = inner.map((i) => shell.points[i]);
  const through = (t: number) => shell.ring(blend(from, to, t), 1 - 0.45 * t);
  const near = through(0.08);
  const far = through(0.92);
  const skip = (i: number) => i === entrance.length - 1;
  shell.join(near, entrance, skip);
  shell.join(far, near, skip);
  shell.join(inner, far, skip);
  const slots = profile.openings(shell);
  const back = [...body.left, ...body.right.reverse(), ...hollow.right, ...entrance.slice(1, -1), ...hollow.left.reverse()];
  for (const id of back) shell.shades[id] = 1;
  shell.fill(back, slots.map((s) => s.start), true, "xy");
  shell.fill([...recess.left, ...recess.right.reverse(), ...inner.slice(1, -1)], slots.map((s) => s.end), false, "xy");
  shell.fill([...body.base, ...hollow.base.slice().reverse()], [], false);

  const floor = profile.bowl.at(-1)!;
  const basin = sweep(shell, [
    ...profile.bowl,
    ...wasteProfile(floor, waste, "flush", lift, outlet),
  ], ([x, y, z]) => {
    // Shadow under the edge of the separate white cover.
    const radius = Math.hypot(x, z - waste);
    if (radius > 37.5 || y < outlet + 1) return 1;
    return Math.max(0.07, Math.min(1, (radius - 23) / 5));
  }, 4);
  const socket = tapSocket(shell, tap, ware.height, 17.5, roof);
  shell.fill(rim, [basin.start, socket.start]);
  shell.fill(recess.top, [socket.end], false);
  const ceiling = [...hollow.top, near[0], far[0], ...recess.base.slice().reverse(), far.at(-1)!, near.at(-1)!];
  shell.fill(ceiling, [basin.end], false);

  const ceramic = shell.geometry();
  // Keep the flat rear face uniformly lit across the arch and slot cut-outs.
  for (const id of back) ceramic.attributes.normal.setXYZ(id, 0, 0, -1);
  ware.part("Glazed_Basin", ceramic).setExtras({ waste_mm: [0, waste], tap_mm: [0, tap], fixings_mm: fixings });
  addLowWasteCap(ware, waste, lift, profile.capRadius);
  const logo = await stamp(ware.doc, ware.root, ceramic, profile.logo, "front", profile.logoWidth);
  logo.setBaseColorFactor([0, 0, 0, 1]);
  return ware.save(file);
}
