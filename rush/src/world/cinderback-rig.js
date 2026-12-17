// THE CINDERBACK'S BODY: how its shell, legs, neck, head, jaw and tail are posed each frame (the show, shows/deeps.js, says
// what it is doing: lying, rising, shaking, rearing and roaring, watching, stamping; this says how a tortoise's body does it).
//
// Made from footage of the real animals, stepped frame by frame (16 December; the sources and the beats are in
// docs/shared/animals.md and issues/reports/a5-cinderback.md):
//   - IT STANDS AS A GIANT TORTOISE STANDS: the plastron carried clear on four bent legs; each leg an upper arm (or thigh) out of
//     the body under the rim, the elbow (or knee) high and wide at the shell's edge, the forearm (or shin) a great scaled column
//     down to a foot put flat on the rock. Its feet stay where they are put: when its body moves, its legs bend.
//   - IT STEPS IN DIAGONAL PAIRS (a forefoot with the hindfoot across from it), each foot on the ground most of the time; the
//     forefoot hangs from a bent wrist, sole turned back, as it comes forward, and is put down flat. It steps when a foot is
//     far from where it should be: as it rises, as it turns to face what is coming, as it braces for the rear.
//   - IT RISES FRONT FIRST (forelegs, then hind), and lies down hind first.
//   - IT SHIFTS ITS WEIGHT OFF A FOOT BEFORE IT LIFTS IT, and the shell tilts away from the lifted foot.
//   - IT STAMPS with a forefoot: weight off it, the foot lifted high from a bent wrist, held, then the sole flat and down hard.
//   - IT REARS AS A GALAPAGOS TORTOISE DOES IN A CONTEST: up on straightened legs, the front highest, the neck stretched up and
//     the mouth wide; and its mouth opens as a snapping turtle's does, the skull tipping up as the jaw drops; it snaps shut.
//   - ITS HEAD turns on its neck, not through it: the neck bends towards what it watches and the head turns only so far on it.
//   - ITS TAIL hangs and is swung by the body, a beat behind it; it does not wag.
//   - LYING, IT BREATHES as a tortoise does, with its forelegs and its head: they go out and in a little, slowly.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { LIFE } from './SceneryBase.js';
import { smooth } from './ShowTools.js';

// (`beast`, with each instance's pattern fixed to it. In `beast` the pattern on an instanced part is placed by where the
//  instance stands (SceneryBase `lifePhase`), so on a moving leg or neck joint it slid over the part as it moved: the owner's
//  "the texture .. feels like it is rapidly spinning as he moves his head" was this as much as the joint's roll. Here it is
//  placed by which instance it is, so it stays put on each part.)
//  (Made when the show is set up, not when this file is read: this file is read before SceneryBase has made LIFE.)
export function limbKind() {
  if (!LIFE.beastlimb) LIFE.beastlimb = { ...LIFE.beast, v: (LIFE.beast.v || '') + ' vLifeP = float(gl_InstanceID) * 1.618 + 0.7;' };
}

export const TB = {
  NECK: 6, // joints of neck
  TAIL: 5, // joints of tail
  WRIST: 3.2, // (`tortleg` and `tortfoot`, Deeps.js: the wrist over the sole)
  ELBOW: 15.6, // (`tortleg`: the elbow over the sole)
  L1: 12.5, // upper arm or thigh, shoulder to elbow
  ARM: 2.9, // how thick the upper arm is, as a `tortneck` joint
  STEP: 1.15, // seconds a foot is in the air in a step
  STAMP: 1.5, // and in a stamp
  TOE: 19.6, // (and from the wrist to the tips of its claws, and the angle under the sole at which they hang from it: TOEA)
  TOEA: 0.215,
  TILT: 0.35, // (the most a foot is tipped to lie on the rock)
};
TB.L2 = TB.ELBOW - TB.WRIST;

// where each leg comes out of its body (its own measure, from its origin: the rim is 14 over that), and where each foot goes
// when it lies, when it stands, and braced for the rear. Legs: 0 left fore, 1 right fore, 2 left hind, 3 right hind.
const SH = [-23, 8.5, 26],
  HOME = {
    lie: [
      [39, 36],
      [37, -35],
    ],
    stand: [
      [34, 34],
      [33, -32],
    ],
    rear: [
      [31, 30],
      [33, -31],
    ],
  },
  POLE = [
    [0.95, 0.25, -0.2], // (fore: the elbow out, a little up and back)
    [0.9, 0.2, 0.45], // (hind: the knee out and forward)
  ];

const v1 = new Vector3(),
  v2 = new Vector3(),
  v3 = new Vector3(),
  v4 = new Vector3(),
  q1 = new Quaternion(),
  q2 = new Quaternion(),
  m1 = new Matrix4(),
  YUP = new Vector3(0, 1, 0);

/** what the rig keeps, added to the show's W: called once */
export function rigTitan(W) {
  globalThis.__titanW = W; // (for the review tools on his card: how its feet and legs stand)
  W.MB = new Matrix4();
  W.bodyS = new Vector3();
  W.feet = [0, 1, 2, 3].map((i) => ({
    i,
    side: i % 2 ? 1 : -1,
    fore: i < 2,
    P: new Vector3(), // where it stands (on the rock)
    A: new Vector3(), // where a swing is from
    B: new Vector3(), // and to
    H: new Vector3(), // where it should be now
    pos: new Vector3(), // the sole as it is this frame
    N: new Vector3(0, 1, 0), // the rock's up under it (the foot is tipped to lie on it)
    s: -1, // how far through its swing (-1: on the rock)
    prep: 0, // seconds left of taking the weight off it before a stamp
    kind: 'step',
    dur: TB.STEP,
    lift: 4,
    flex: 0,
    set: false,
  }));
  W.yawOff = 0;
  W.yawVel = 0;
  W.shx = 0;
  W.shz = 0;
  W.rl = 0;
  W.pt = 0;
  W.nod = 0;
  W.nodV = 0;
  W.latS = 0;
  W.stampT = -99;
  W.stampSide = 0;
  W.tl = [0, 0, 0, 0, 0];
  W.tv = [0, 0, 0, 0, 0];
  W.gapeTip = 0;
  W.aim = new Vector3(W.F.x, 0, W.F.z);
  W.ikMax = 0;
  // (the rock's height at a place: its own mesh's, `rock.h` (scenery Deeps.js `mound`); off it, the top of its rock as before)
  W.gh = (x, z) => {
    const h = W.rock ? W.rock.h(x, z) : -1e9;
    return h > -1e8 ? h : W.yI;
  };
}

// WHERE A FOOT LIES ON THE ROCK. The rock is not flat where its feet go: its top falls away towards its rim (three metres in the
// last fifth of the way) and is broken by crags and facets. Feet were put at one height, the top's: a sole stood up to two and
// a half metres over the rock, its forearm showing under it. Now the rock is felt under the pad itself, twenty places over it
// (it is some forty metres across), turned as the foot is turned: the sole is put on the plane that fits them and the foot
// tipped to it (20 degrees at most), as a broad foot settles on uneven ground; then raised by whatever still comes up through
// the pad or its claws, so that it rests on the highest. Into `out` (the sole); the plane's up into `n`. Felt when a foot is
// put down and each frame of a step, not while it stands. (The rock is the scenery's own, `mound` in scenery/Deeps.js:
// `rock.h` is the height of the very facet its mesh has there.)
const PADX = [-11, -5.5, 0, 5.5, 11],
  PADZ = [-6, 0, 6, 12],
  CLAW = [
    [-9, 17],
    [0, 18],
    [9, 17],
  ],
  hs = new Float32Array(20),
  px = new Float32Array(20),
  pz = new Float32Array(20);
function onRock(W, out, n, x, z, ya) {
  const Z = W.SZ,
    cs = Math.cos(ya),
    sn = Math.sin(ya);
  // (the foot's right is (cos, 0, -sin) and its front (sin, 0, cos), as the body's)
  let k = 0,
    sx = 0,
    sz = 0,
    sh = 0;
  for (const lz of PADZ)
    for (const lx of PADX) {
      const ox = (lx * cs + lz * sn) * Z,
        oz = (-lx * sn + lz * cs) * Z;
      px[k] = ox;
      pz[k] = oz;
      hs[k] = W.gh(x + ox, z + oz);
      sx += ox;
      sz += oz;
      sh += hs[k++];
    }
  // the plane that fits them (least squares, about their middle)
  const mx = sx / 20,
    mz = sz / 20,
    mh = sh / 20;
  let xx = 0,
    xz = 0,
    zz = 0,
    xh = 0,
    zh = 0;
  for (let i = 0; i < 20; i++) {
    const dx = px[i] - mx,
      dz = pz[i] - mz,
      dh = hs[i] - mh;
    xx += dx * dx;
    xz += dx * dz;
    zz += dz * dz;
    xh += dx * dh;
    zh += dz * dh;
  }
  const det = xx * zz - xz * xz || 1;
  let gx = (xh * zz - zh * xz) / det,
    gz = (zh * xx - xh * xz) / det;
  const g = Math.hypot(gx, gz),
    gm = Math.tan(TB.TILT);
  if (g > gm) ((gx *= gm / g), (gz *= gm / g));
  // (on it at the wrist, and raised by whatever comes up through the pad; the claws hang a little under it, so 0.8 lower)
  const at = (ox, oz) => mh + gx * (ox - mx) + gz * (oz - mz);
  let lift = 0;
  for (let i = 0; i < 20; i++) lift = Math.max(lift, hs[i] - at(px[i], pz[i]));
  for (const [lx, lz] of CLAW) {
    const ox = (lx * cs + lz * sn) * Z,
      oz = (-lx * sn + lz * cs) * Z;
    lift = Math.max(lift, W.gh(x + ox, z + oz) - at(ox, oz) - 0.8 * Z);
  }
  out.set(x, at(0, 0) + lift, z);
  if (n) n.set(-gx, 1, -gz).normalize();
  return out;
}

// which way a foot's toes point (the forearm's front: forward and out for a foreleg, back and out for a hind)
const footYaw = (W, f) => W.yaw + W.yawOff + f.side * (f.fore ? 0.5 : 2.4);

// a place on its body, in its own measure, into out
const onBody = (W, out, x, y, z) => out.set(x, y, z).applyMatrix4(W.MB);

// where foot f should be now (on the rock, by the rock's middle and the body's turn)
function home(W, f, up, rear) {
  const k = f.fore ? 0 : 1,
    a = HOME.lie[k],
    b = HOME.stand[k],
    c = HOME.rear[k],
    x = (a[0] + (b[0] - a[0]) * up + (c[0] - b[0]) * rear) * f.side,
    z = a[1] + (b[1] - a[1]) * up + (c[1] - b[1]) * rear,
    yaw = W.yaw + W.yawOff,
    cs = Math.cos(yaw),
    sn = Math.sin(yaw),
    Z = W.SZ;
  // (local x is the body's right, z its front: right = (cos, 0, -sin), front = (sin, 0, cos))
  // (only where: how high the rock is there is felt when a foot is put there, onRock)
  f.H.set(W.c.x + (x * cs + z * sn) * Z, W.yI, W.c.z + (-x * sn + z * cs) * Z);
}

/**
 * Poses all of it. `o`: { up, rise, t, dt, shake, swing, shk, rear, breathing, coming, e, want, stampOK, onStamp(f) }
 * W.tg is what it watches. Writes W.hp (where its head is), W.look (where it looks, before the skull tips for the gape) and
 * W.belly (the height of its rim).
 */
export function poseTitan(W, o) {
  const { up, rise, t, dt, shake, swing, rear } = o,
    Z = W.SZ,
    feet = W.feet;

  // ── WHERE IT FACES. Once it is up and still, it turns a little to face what is coming, slowly, as a heavy thing does; its feet
  //    are left behind by the turn and step after it. Lying, it stays as it last stood.
  if (up > 0.9 && shake < 0.05 && rear < 0.05) {
    v1.set(W.tg.x - W.c.x, 0, W.tg.z - W.c.z);
    const ang = Math.atan2(v1.x * W.X.x + v1.z * W.X.z, v1.x * W.F.x + v1.z * W.F.z),
      want = Math.max(-0.22, Math.min(0.22, ang * 0.3)),
      step = Math.max(-0.12 * dt, Math.min(0.12 * dt, (want - W.yawOff) * dt * 1.5));
    W.yawOff += step;
    W.yawVel = step / Math.max(dt, 1e-4);
  } else W.yawVel = 0;

  // ── ITS FEET ──
  for (const f of feet) home(W, f, up, rear);
  if (!feet[0].set) for (const f of feet) (onRock(W, f.P, f.N, f.H.x, f.H.z, footYaw(W, f)), (f.set = true));
  let busy = 0;
  for (const f of feet) if (f.s >= 0 || f.prep > 0) busy++;
  // a stamp, when the show allows one: a forefoot, the other each time, once in a while
  if (o.stampOK && !busy && t - W.stampT > 2.3) {
    const f = feet[W.stampSide];
    W.stampSide ^= 1;
    W.stampT = t;
    f.kind = 'stamp';
    f.prep = 0.45;
    f.dur = TB.STAMP;
    f.lift = 11;
    f.A.copy(f.P);
    // (a little forward of where it stood: it brings it down where it was looking)
    f.B.copy(f.H).addScaledVector(W.F, 2 * Z);
    onRock(W, f.B, null, f.B.x, f.B.z, footYaw(W, f));
    busy++;
  }
  // a step, for the foot furthest from where it should be: one at a time, or with its diagonal partner
  if (up > 0.35 && rear < 0.05) {
    let best = null,
      bd = (shake > 0.05 ? 6 : 2.5) * Z;
    for (const f of feet) {
      if (f.s >= 0 || f.prep > 0) continue;
      const d = Math.hypot(f.H.x - f.P.x, f.H.z - f.P.z);
      if (d <= bd) continue;
      const partner = feet[3 - f.i];
      let ok = true;
      for (const g of feet) if (g !== f && (g.s >= 0 || g.prep > 0) && !(g === partner && g.kind === 'step' && g.s > 0.1)) ok = false;
      if (ok) ((best = f), (bd = d));
    }
    if (best) {
      const f = best;
      f.kind = 'step';
      f.dur = TB.STEP;
      f.lift = 4 + Math.min(3, bd / Z / 3);
      f.A.copy(f.P);
      onRock(W, f.B, null, f.H.x, f.H.z, footYaw(W, f));
      f.s = 0;
    }
  }
  for (const f of feet) {
    let h = 0,
      fl = 0;
    if (f.prep > 0) {
      f.prep -= dt;
      if (f.prep <= 0) f.s = 0;
      f.pos.copy(f.P);
    } else if (f.s >= 0) {
      f.s = Math.min(1, f.s + dt / f.dur);
      const s = f.s;
      if (f.kind === 'stamp') {
        // up from a bent wrist, held, the sole turned flat, and down hard (faster all the way to the ground)
        h = f.lift * (s < 0.5 ? smooth(s / 0.5) : s < 0.7 ? 1 : 1 - ((s - 0.7) / 0.3) ** 2);
        fl = 1.15 * smooth(s / 0.3) * (1 - smooth((s - 0.6) / 0.22));
        f.pos.copy(f.A).lerp(f.B, smooth(Math.min(1, s / 0.75)));
      } else {
        h = f.lift * Math.sin(Math.PI * s) ** 0.8;
        fl = (f.fore ? 1.1 : 0.6) * Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 0.7;
        f.pos.copy(f.A).lerp(f.B, smooth(s));
      }
      // (over a hump of rock between where it lifted and where it goes, it goes over the hump; tipped to the rock under it)
      f.pos.y = Math.max(f.pos.y, onRock(W, v4, f.N, f.pos.x, f.pos.z, footYaw(W, f)).y);
      if (s >= 1) {
        f.P.copy(f.B);
        onRock(W, v4, f.N, f.P.x, f.P.z, footYaw(W, f));
        f.s = -1;
        h = fl = 0;
        if (f.kind === 'stamp') {
          W.nodV -= 5; // (its head jolts down with the blow)
          if (o.onStamp) o.onStamp(f);
        } else if (f.fore) W.nodV -= 1.2;
      }
      f.pos.y += h * Z;
    } else f.pos.copy(f.P);
    const gy = f.s >= 0 ? v4.y : f.P.y; // (the rock under its sole)
    f.flex += (fl - f.flex) * Math.min(1, dt * 14);
    // (THE TOES MUST NOT GO INTO THE ROCK: the foot bends at the wrist only as far as the height of its wrist over the rock under
    //  its claws lets it. That was worked out from the sole's lift and a toe of 12.5, where its claws reach 19.6 from the wrist
    //  and hang below it: in a stamp they went five metres into the rock.)
    {
      const ya = footYaw(W, f),
        tx = f.pos.x + Math.sin(ya) * TB.TOE * Z,
        tz = f.pos.z + Math.cos(ya) * TB.TOE * Z,
        clear = (f.pos.y + TB.WRIST * Z - Math.max(W.gh(tx, tz), gy)) / Z,
        fm = Math.max(0, Math.asin(Math.min(1, Math.max(0, clear / TB.TOE))) - TB.TOEA);
      if (f.flex > fm) f.flex = fm;
    }
    f.h = h;
  }

  // ── ITS SHELL. Front first as it rises, hind first as it lies down; up on straightened legs for the rear, the front highest;
  //    weight off any foot that is off the rock (or about to be), the shell tipping away from it; the shake; a slow sway. ──
  const fU = smooth(Math.min(1, rise * 1.7)),
    hU = smooth(Math.max(0, (rise - 0.3) / 0.7)),
    breathe = Math.sin(t * 1.3), // (the breath: the glow comes and goes with it too, in the show)
    // (as it shakes it crouches a little, as a shaking dog does: and the legs on the side the shell rolls up to stay in reach)
    rimF = 13.4 + 8 * fU + 5.5 * rear + 0.35 * breathe * (1 - up) - 1.8 * shake,
    rimH = 13.4 + 8 * hU + 2 * rear - 1.8 * shake;
  let sx = 0,
    sz = 0,
    rl = 0;
  for (const f of feet)
    if (f.s >= 0 || f.prep > 0) {
      const w = f.kind === 'stamp' ? 1 : 0.6;
      sx -= f.side * 3.2 * w;
      sz -= (f.fore ? 1 : -1) * 2.4 * w;
      rl += f.side * 0.03 * w;
    }
  const kk = Math.min(1, dt * 2.6);
  W.shx += (sx * up - W.shx) * kk;
  W.shz += (sz * up - W.shz) * kk;
  W.rl += (rl * up - W.rl) * kk;
  const belly = W.yI + ((rimF + rimH) / 2 + Math.sin(t * 0.8) * 0.4 * up) * Z,
    pitch = -Math.atan2(rimF - rimH, 53) + Math.sin(t * 0.6) * 0.008 * up,
    roll = W.rl + Math.sin(t * 0.71) * 0.01 * up + swing * 0.16,
    yaw = W.yaw + W.yawOff + Math.sin(o.shk - 0.9) * 0.05 * shake;
  W.belly = belly;
  W.rollNow = roll;
  const B = W.body,
    yb = belly - 14 * Z; // (its rim is drawn fourteen over its origin)
  B.rotation.order = 'YXZ';
  B.rotation.set(pitch, yaw, roll);
  const cs = Math.cos(yaw),
    sn = Math.sin(yaw);
  B.position.set(W.c.x + (W.shx * cs + W.shz * sn) * Z, yb, W.c.z + (-W.shx * sn + W.shz * cs) * Z);
  B.scale.setScalar(Z);
  W.MB.compose(B.position, B.quaternion, W.bodyS.setScalar(Z));
  // (NO FURTHER THAN ITS LEGS REACH. Its feet are on the rock now, and the rock falls away under them towards its rim: reared on
  //  the lower ground a foreleg would have had to be longer than it is, and the foot was lifted off the rock to meet it. As a
  //  real one can rear only as high as its legs are long, the body is let down by what the furthest leg lacks.)
  {
    const reach = (TB.L1 + TB.L2) * Z * 0.985;
    let drop = 0;
    for (const f of feet) {
      const S = onBody(W, v1, SH[0] * -f.side, SH[1], SH[2] * (f.fore ? 1 : -1)),
        wr = v2.copy(f.pos).addScaledVector(f.N, TB.WRIST * Z),
        hd2 = (S.x - wr.x) ** 2 + (S.z - wr.z) ** 2;
      if (hd2 < reach * reach) drop = Math.max(drop, S.y - wr.y - Math.sqrt(reach * reach - hd2));
    }
    W.drop = drop; // (for the review tools: how far it is let down)
    if (drop > 0) {
      B.position.y -= drop;
      W.belly -= drop;
      W.MB.compose(B.position, B.quaternion, W.bodyS.setScalar(Z));
    }
  }

  // ── ITS LEGS: shoulder to elbow to wrist, solved each frame (two bones and which way the elbow points); the foot at the wrist ──
  for (const f of feet) {
    const S = onBody(W, v1, SH[0] * -f.side, SH[1], SH[2] * (f.fore ? 1 : -1)),
      wr = v2.copy(f.pos).addScaledVector(f.N, TB.WRIST * Z);
    let d = S.distanceTo(wr);
    const a = TB.L1 * Z,
      b = TB.L2 * Z,
      dmax = (a + b) * 0.995,
      dmin = Math.abs(a - b) + 0.5 * Z;
    W.ikMax = Math.max(W.ikMax * 0.999, d / (a + b));
    const dir = W.vz.copy(wr).sub(S).normalize();
    if (d > dmax) (wr.copy(S).addScaledVector(dir, dmax), (d = dmax)); // (never: its feet are set where its legs reach)
    if (d < dmin) d = dmin;
    const x = (a * a - b * b + d * d) / (2 * d),
      hh = Math.sqrt(Math.max(0, a * a - x * x)),
      P = POLE[f.fore ? 0 : 1];
    // (the pole, in the body's measure, then in the world's)
    W.vx.set(P[0] * f.side, P[1], P[2]).transformDirection(W.MB);
    W.vx.addScaledVector(dir, -W.vx.dot(dir)).normalize();
    const E = v3.copy(S).addScaledVector(dir, x).addScaledVector(W.vx, hh);
    // the upper arm: one more joint of the neck's kind, its spikes on top
    limb(W, W.N - 4 + f.i, S, E, TB.ARM);
    // the forearm: from the wrist to the elbow, its front (the big scales) forward and out for a foreleg, back and out for a hind
    const fy = W.vy.copy(E).sub(wr).normalize(),
      ya = yaw + f.side * (f.fore ? 0.5 : 2.4),
      fz = W.vz.set(Math.sin(ya), 0, Math.cos(ya));
    fz.addScaledVector(fy, -fz.dot(fy)).normalize();
    const fx = W.k.crossVectors(fy, fz);
    W.M.makeBasis(fx, fy, fz);
    W.M.scale(W.legS.setScalar(Z));
    W.M.setPosition(wr.x - fy.x * TB.WRIST * Z, wr.y - fy.y * TB.WRIST * Z, wr.z - fy.z * TB.WRIST * Z);
    W.legs.setMatrixAt(f.i, W.M);
    if (W.legFire) W.legFire.setMatrixAt(f.i, W.M);
    // the foot: flat on the rock (tipped to it), toes the way the forearm faces, turned down at the wrist by its bend
    q1.setFromUnitVectors(YUP, f.N).multiply(q2.setFromAxisAngle(YUP, ya));
    W.legQ.setFromAxisAngle(W.k.set(1, 0, 0), f.flex);
    q1.multiply(W.legQ);
    W.vy.set(0, TB.WRIST * Z, 0).applyQuaternion(q1);
    m1.compose(W.k.copy(wr).sub(W.vy), q1, W.legS.setScalar(Z));
    W.feetM.setMatrixAt(f.i, m1);
  }

  // ── ITS NECK AND HEAD ──
  {
    const rearUp = rear;
    // (lying, its head is down in front of it and goes out and in a little with its breath; up, its neck carries it out towards
    //  the road's edge and bends towards what it watches; for the rear it is stretched up)
    v1.set(W.tg.x - W.c.x, 0, W.tg.z - W.c.z).normalize();
    const latWant = up > 0.5 ? Math.max(-15, Math.min(15, (v1.x * W.X.x + v1.z * W.X.z) * 18)) : 0;
    W.latS += (latWant - W.latS) * Math.min(1, dt * 0.9);
    const lx = Math.sin(t * 0.63) * 4 + W.latS + Math.sin(o.shk + 0.7) * 8 * shake,
      ly = 15.5 + Math.sin(t * 0.9) * 2 + rearUp * 13 - 3 * shake,
      lz = 60 + Math.sin(t * 0.47) * 2 - rearUp * 4,
      u2 = up * up,
      hx = lx * u2,
      hy = 6.5 + (ly - 6.5) * u2,
      hz = 40 + 1.3 * breathe * (1 - up) + (lz - 40) * u2;
    // (a nod: a spring, kicked down when a forefoot lands)
    W.nodV += (-W.nod * 18 - W.nodV * 5) * dt;
    W.nod += W.nodV * dt;
    onBody(W, W.a, 0, 7, 33 + 0.6 * breathe * (1 - up));
    onBody(W, W.hp, hx, hy + W.nod, hz);
    // (ITS CHIN ON THE ROCK, NOT IN IT. Lying, its head was put as low as if the rock were not there: its lower jaw went twelve
    //  metres into the rock and the head was cut off at the eyes by it. The underside of its jaw is about 16 under the head's
    //  place (the head drawn ten over its origin, the jaw hung 5.4 up from that and reaching 9.5 below its hinge), more as the
    //  mouth opens; the head is kept that far over the rock beneath it, so that lying it rests its chin on the rock.)
    W.hp.y = Math.max(W.hp.y, W.gh(W.hp.x, W.hp.z) + (16 + 8 * W.gape) * Z);
    W.c2.copy(W.a).lerp(W.hp, 0.6);
    W.c2.y = W.a.y + (up + rearUp * 4) * Z;
    for (let i = 0; i < TB.NECK; i++) {
      W.bez(W.p, i / TB.NECK);
      W.bez(W.b, (i + 1) / TB.NECK);
      W.joint(i, W.p, W.b, (1.95 - i * 0.03) * (1 + 0.035 * Math.sin(t * 2.1 - i * 0.9)));
    }
    // where it looks: at what it minds (the show's W.tg), up for the rear; but its head turns only so far on its neck
    W.vz.set(W.tg.x - W.hp.x, (W.tg.y - W.hp.y) * 0.6 + rearUp * 40, W.tg.z - W.hp.z).normalize();
    if (shake > 0) W.vz.addScaledVector(W.X, Math.sin(o.shk + 1.2) * 0.7 * shake).normalize();
    W.bez(W.b, 0.8);
    W.k.copy(W.hp).sub(W.b).normalize(); // (the way the end of its neck points)
    if (!o.coming || up < 0.2) {
      W.k.y = -0.1;
      W.vz.copy(W.k).normalize();
    } else {
      const c = W.vz.dot(W.k),
        lim = Math.cos(0.8);
      if (c < lim) {
        // (turned back towards the neck's own line until it is no more than 0.8 off it)
        W.vx.copy(W.vz).addScaledVector(W.k, -c).normalize();
        W.vz
          .copy(W.k)
          .multiplyScalar(lim)
          .addScaledVector(W.vx, Math.sqrt(1 - lim * lim))
          .normalize();
      }
    }
    W.look.lerp(W.vz, Math.min(1, dt * (3.2 + 9 * shake))).normalize();
    // (its breath goes where it looks, but level or a little up: from a head reared for the roar it was going straight up into
    //  the dark. The owner's beat is fire "over the road above the cars".)
    W.aim.copy(W.look);
    W.aim.y = Math.max(-0.2, Math.min(0.18, W.aim.y));
    W.aim.normalize();
    // its jaw: shut, or a little open, while it watches; wide for the rear and the roar and while it breathes fire, the skull
    // tipping up as the jaw drops; and it SNAPS shut
    const big = Math.max(rearUp, o.breathing),
      gape = up * (0.05 + 0.03 * Math.sin(t * 0.7)) + big * 0.85;
    W.gape += (gape - W.gape) * Math.min(1, dt * (gape < W.gape ? 16 : 5));
    W.gapeTip = Math.max(0, W.gape - 0.1) * 0.36;
    W.vz.copy(W.look);
    W.k.crossVectors(YUP, W.vz);
    if (W.k.lengthSq() > 0.01) W.vx.copy(W.k).normalize();
    W.vy.crossVectors(W.vz, W.vx).normalize();
    // (the skull tipped up about its own right)
    const ct = Math.cos(W.gapeTip),
      st = Math.sin(W.gapeTip);
    W.k.copy(W.vz).multiplyScalar(ct).addScaledVector(W.vy, st);
    W.vy.multiplyScalar(ct).addScaledVector(W.vz, -st);
    W.vz.copy(W.k);
    W.head.quaternion.setFromRotationMatrix(W.M.makeBasis(W.vx, W.vy, W.vz));
    W.head.scale.setScalar(Z);
    W.head.position.copy(W.hp).addScaledVector(W.vy, -10 * Z); // (its head is drawn ten over its origin)
    W.jaw.quaternion.copy(W.head.quaternion).multiply(q1.setFromAxisAngle(W.k.set(1, 0, 0), W.gape));
    W.jaw.position
      .copy(W.head.position)
      .addScaledVector(W.vy, 5.4 * Z)
      .addScaledVector(W.vz, Z) // (the hinge)
      .addScaledVector(W.k.set(0, 1, 0).applyQuaternion(W.jaw.quaternion), -10 * Z); // (and it too is drawn ten over its origin)
    W.jaw.scale.setScalar(Z);
  }

  // ── ITS TAIL: hanging, swung by the body a beat behind it (each joint a spring led by the one before it); pressed down on the
  //    rock as it rears ──
  {
    const drive = -W.rollNow * 70 - W.yawVel * 60;
    for (let j = 0; j < TB.TAIL; j++) {
      const want = (j ? W.tl[j - 1] * 1.25 : drive) + Math.sin(o.shk - 1.4 - j * 0.5) * (j + 1) * 3 * shake + 0.5 * Math.sin(t * 0.5 - j * 0.4);
      W.tv[j] += ((want - W.tl[j]) * 9 - W.tv[j] * 3.2) * dt;
      W.tl[j] += W.tv[j] * dt;
    }
    onBody(W, W.a, 0, 7, -31);
    for (let j = 0; j < TB.TAIL; j++) {
      onBody(W, W.b, W.tl[j], 7 - (j + 1) * 1.3 - rear * (j + 1) * 0.5, -31 - (j + 1) * 5.2);
      // (and it lies ON the rock: as its front rose first, its tail was driven seven metres into the rock behind it. The
      //  underside of a joint is about 3.4 of its thickness under its line, as its spikes lie)
      W.b.y = Math.max(W.b.y, W.gh(W.b.x, W.b.z) + 3.4 * (1.9 - j * 0.3) * Z);
      W.joint(TB.NECK + j, W.a, W.b, 1.9 - j * 0.3);
      W.a.copy(W.b);
    }
  }
  W.joints.instanceMatrix.needsUpdate = W.legs.instanceMatrix.needsUpdate = W.feetM.instanceMatrix.needsUpdate = true;
  if (W.fire) W.fire.instanceMatrix.needsUpdate = true;
  if (W.legFire) W.legFire.instanceMatrix.needsUpdate = true;
  if (W.feetFire) W.feetFire.instanceMatrix.needsUpdate = true;
}

// a joint of the neck's kind for an upper arm or thigh, from p0 to p1: its up is the world's, squared against its length
function limb(W, i, p0, p1, sc) {
  const Z = W.SZ,
    vz = W.b.copy(p1).sub(p0),
    len = vz.length();
  vz.multiplyScalar(1 / (len || 1));
  const vy = W.c2.copy(YUP).addScaledVector(vz, -YUP.dot(vz));
  if (vy.lengthSq() < 1e-4) vy.copy(W.F);
  vy.normalize();
  const vx = W.p.crossVectors(vy, vz).normalize();
  W.M.makeBasis(vx, vy, vz)
    .scale(W.k.set(sc * Z, sc * Z, Math.max(0.2, len / 4.4)))
    .setPosition((p0.x + p1.x) / 2 - vy.x * 8 * sc * Z, (p0.y + p1.y) / 2 - vy.y * 8 * sc * Z, (p0.z + p1.z) / 2 - vy.z * 8 * sc * Z);
  W.joints.setMatrixAt(i, W.M);
  if (W.fire) W.fire.setMatrixAt(i, W.M);
}
