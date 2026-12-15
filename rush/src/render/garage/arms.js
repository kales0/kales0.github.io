// THE SERVICE ARMS: two six-axis arms on floor mounts behind the pedestal. Built in their rest pose (straight up) into the
// skinned batch of render/garage/props.js, one bone per joint, then eased between a few working poses: parked over the wall
// machines, scanning the car from above, looking at their own tool. Every pose and every move between two of them is checked
// at build time to keep the arm out of a 4.2 m cylinder round the pedestal below 2.4 m (the car's top is about 1.8 m).
import { Bone } from 'three';

// the chain, in metres: the shoulder's pivot above the floor and ahead of the turret's axis, the two links, wrist to tip
export const ARM = { SH_X: 0.25, SH_Y: 1.14, L1: 1.7, L2: 1.45, WT: 0.2, TL: 0.68 };
const CLEAR_R = 4.2,
  CLEAR_Y = 2.4,
  MARGIN = 0.22;

/** Joint angles for a pose: yaw `psi`, tool tip at `h` out and `y` up, the tool pointing at `a` from straight up. */
export function solve(psi, h, y, a, roll = 0) {
  const { SH_X, SH_Y, L1, L2, TL } = ARM;
  const wx = h - Math.sin(a) * TL - SH_X,
    wy = y - Math.cos(a) * TL - SH_Y;
  let d = Math.hypot(wx, wy);
  d = Math.min(L1 + L2 - 0.03, Math.max(Math.abs(L1 - L2) + 0.05, d));
  const phi = Math.atan2(wx, wy),
    al = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))),
    be = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
  const t1 = phi - al,
    t2 = Math.PI - be;
  return [psi, t1, t2, a - t1 - t2, roll];
}

/** Points along the arm (world x, y, z) for joint angles `j` of an arm based at (bx, bz). */
export function armPoints(bx, bz, j) {
  const { SH_X, SH_Y, L1, L2, TL } = ARM;
  const [psi, t1, t2, t3] = j;
  const fx = Math.cos(psi),
    fz = -Math.sin(psi);
  const pts = [];
  let h = SH_X,
    y = SH_Y,
    a = 0;
  const seg = (len, ang, n) => {
    for (let k = 1; k <= n; k++)
      pts.push([bx + fx * (h + Math.sin(ang) * len * (k / n)), y + Math.cos(ang) * len * (k / n), bz + fz * (h + Math.sin(ang) * len * (k / n))]);
    h += Math.sin(ang) * len;
    y += Math.cos(ang) * len;
  };
  a = t1;
  seg(L1, a, 6);
  a += t2;
  seg(L2, a, 6);
  a += t3;
  seg(TL, a, 3);
  return pts;
}

/** The worst intrusion (metres, > 0 is a hit) of the arm into the keep-out cylinder, and the highest point. */
export function clearance(bx, bz, j) {
  let worst = -9,
    top = 0;
  for (const [x, y, z] of armPoints(bx, bz, j)) {
    top = Math.max(top, y);
    if (y - MARGIN < CLEAR_Y) worst = Math.max(worst, CLEAR_R + MARGIN - Math.hypot(x, z));
  }
  return { worst, top };
}

const lerpA = (a, b, k) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};
const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);

/** Bones for one arm based at (bx, bz), parented to `root`. Returns the arm (its bones and their indices in `list`). */
export function makeArmBones(root, list, bx, bz) {
  const { SH_X, SH_Y, L1, L2, WT } = ARM;
  const add = (parent, x, y, z) => {
    const b = new Bone();
    b.position.set(x, y, z);
    parent.add(b);
    list.push(b);
    return [b, list.length - 1];
  };
  const turret = add(root, bx, 0.62, bz);
  const shoulder = add(turret[0], SH_X, SH_Y - 0.62, 0);
  const elbow = add(shoulder[0], 0, L1, 0);
  const wrist = add(elbow[0], 0, L2, 0);
  const tool = add(wrist[0], 0, WT, 0);
  return { bx, bz, turret, shoulder, elbow, wrist, tool };
}

/**
 * The arm's idle: a loop of poses (each [psi, h, y, toolAngle, hold seconds]), eased between in `move` seconds.
 * Checked here; a pose or a move that would reach into the car's space is dropped with a warning.
 */
export function armIdle(arm, poses, phase = 0, move = 6) {
  const J = poses.map((p) => solve(p[0], p[1], p[2], p[3]));
  const ok = (j) => clearance(arm.bx, arm.bz, j).worst <= 0;
  const keep = [];
  J.forEach((j, i) => {
    if (ok(j)) keep.push(i);
    else console.warn('garage arm: pose', i, 'reaches into the car', clearance(arm.bx, arm.bz, j));
  });
  const mix = (a, b, k) => a.map((v, i) => (i === 0 || i === 4 ? lerpA(v, b[i], k) : v + (b[i] - v) * k));
  for (let n = 0; n < keep.length; n++) {
    const a = J[keep[n]],
      b = J[keep[(n + 1) % keep.length]];
    for (let s = 1; s < 24; s++)
      if (!ok(mix(a, b, ease(s / 24)))) {
        console.warn('garage arm: the move from pose', keep[n], 'reaches into the car');
        break;
      }
  }
  const seq = keep.map((i) => ({ j: J[i], hold: poses[i][4] }));
  const total = seq.reduce((s, p) => s + p.hold + move, 0);
  const cur = J[keep[0]].slice();
  const B = [arm.turret[0], arm.shoulder[0], arm.elbow[0], arm.wrist[0], arm.tool[0]];
  return {
    J: cur,
    update(t) {
      let u = (t + phase * total) % total;
      let i = 0;
      while (u > seq[i].hold + move) ((u -= seq[i].hold + move), (i = (i + 1) % seq.length));
      const a = seq[i].j,
        b = seq[(i + 1) % seq.length].j;
      const k = u < seq[i].hold ? 0 : ease((u - seq[i].hold) / move);
      for (let q = 0; q < 4; q++) cur[q] = q === 0 ? lerpA(a[q], b[q], k) : a[q] + (b[q] - a[q]) * k;
      // (a little life in a held pose: the wrist breathes, the tool turns slowly)
      const life = Math.sin(t * 0.6 + phase * 9) * 0.04 * (1 - k);
      B[0].rotation.y = cur[0];
      B[1].rotation.z = -cur[1];
      B[2].rotation.z = -cur[2];
      B[3].rotation.z = -(cur[3] + life);
      B[4].rotation.y = t * 0.25 + phase * 3;
    },
  };
}
