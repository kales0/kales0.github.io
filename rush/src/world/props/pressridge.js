// A PRESSURE RIDGE IN THE FLOE (Wake, prop `pressridge`; new in round 12).
//
// Why: the fault list for Leviathan's Wake (issues/wake.md WAK-3..9) found the floe beside the raised road bare for most of the
// lap: "nothing beside the road at all (raised road, bare snow)", "whole stretch empty beside the road", s 3720-5700 the
// longest empty stretch of any circuit. The owner's bar: "basic polygonal shapes are not acceptable, things need smaller
// details"; "always think of what the prop represents, what it is thematically, and if it's position makes sense".
// A pressure ridge is what the sea ice itself builds where two floes are driven together: the edges break into slabs that are
// shoved up on end, tipped against each other and frozen where they stopped, in a wall that wanders across the floe for
// hundreds of metres. On a Sound where the ice is going out and the leviathans are heaving it from below, they are the most
// natural thing to find beside the road (laid end to end where placed: Wake `_verge`).
//
// The model: 24 m of ridge along X, origin on the floe at its middle. A crest of thirteen slabs stood almost on end and leaning
// across its line, each its own broken outline (five straight edges), bevelled where it was ground against the next; a lower
// row of slabs tipped against the crest on either flank, leaning in; rubble of small blocks at both feet; snow packed in a long
// drift along the lee. Everything is coloured where it ends up, not before: snow on what faces up, the clear blue of the ice
// on the broken edges, darker and greener at the foot where the floe was wet. All of it ice (`mat: 'ice'`).
// FAR (`far` true): the same slabs from the same seed at the same places and leans (the crest, both flanks: the outline and
// every step of it), each without its bevel; the drift as the coarse rock of the same box; the rubble at the feet left out.
import { Matrix4 } from 'three';
import { ringsGeo, rgb3, mix3, rockFar } from '../scenery/Monsoon.js';
import { makeRng, fbm3, smoothstep } from '../../core/math.js';

const C = { ice: rgb3(0xd8f0f6), dice: rgb3(0x8fd0e4), deep: rgb3(0x4aa6c8), snow: rgb3(0xfff4f6) };
const SNOW = 0xfff4f6,
  ICE = 0xd8f0f6;
const m4 = new Matrix4();

// one slab: w along x, d along z, th thick (y), a broken outline of five corners
function slab(r, w, d, th, far) {
  const n = 5,
    ang = [],
    rad = [];
  for (let k = 0; k < n; k++) ang.push(((k + 0.2 + r() * 0.6) / n) * 6.2832);
  for (let k = 0; k < n; k++) rad.push(0.78 + r() * 0.3);
  const pl = (k) => ang.map((a, i) => [Math.cos(a) * w * 0.5 * rad[i] * k, Math.sin(a) * d * 0.5 * rad[i] * k]);
  // (far: four of the five corners, the one between the two closest let go, and no bevel: from 120 m on, the same slab)
  const drop = far ? ang.reduce((m, a, i) => ((ang[(i + 1) % n] - a + 6.2832) % 6.2832 < (ang[(m + 1) % n] - ang[m] + 6.2832) % 6.2832 ? i : m), 0) : -1,
    four = (pts) => pts.filter((_, i) => i !== (drop + 1) % n);
  const rings = far
    ? [
        { y: -th / 2, pts: four(pl(1)) },
        { y: th / 2, pts: four(pl(0.97)) },
      ]
    : [
        { y: -th / 2, pts: pl(0.97) },
        { y: th * 0.25, pts: pl(1) },
        { y: th / 2, pts: pl(0.92) },
      ];
  return ringsGeo(rings, () => [1, 1, 1]);
}
// where it ends up: yaw about the upright, then tipped up about its own X by `tilt`, rolled by `roll`; recoloured as it lies
function put(s, g, x, y, z, yaw, tilt, roll, seed) {
  // (order: roll about Z, then tilt about X, then yaw about Y: the slab stands up across its line, then is turned)
  const mz = new Matrix4().makeRotationZ(roll),
    mx = new Matrix4().makeRotationX(-tilt),
    my = new Matrix4().makeRotationY(yaw);
  m4.identity().multiply(my).multiply(mx).multiply(mz);
  m4.setPosition(x, y, z);
  g.applyMatrix4(m4);
  g.computeVertexNormals();
  const P = g.attributes.position,
    N = g.attributes.normal,
    col = g.attributes.color;
  for (let k = 0; k < P.count; k++) {
    const X = P.getX(k),
      Y = P.getY(k),
      Z = P.getZ(k),
      ny = N.getY(k),
      t = fbm3(X * 0.45 + seed, Y * 1.3, Z * 0.45, 2);
    let c = mix3(C.ice, C.dice, 0.25 + t * 0.6);
    c = mix3(c, C.deep, (1 - Math.abs(ny)) * 0.3 + (1 - smoothstep((Y + 0.2) / 0.9)) * 0.45); // (broken edges blue, the foot darker)
    c = mix3(c, C.snow, smoothstep((ny - 0.5) / 0.3) * (0.7 + 0.3 * t)); // (snow on what looks up)
    col.setXYZ(k, c[0], c[1], c[2]);
  }
  s.add(g, [1, 1, 1]);
}

// (for other props: one broken slab of floe, w x d x th, put where it lies and coloured as it lies: the hulk's crushing ice)
export function iceSlab(s, r, x, y, z, yaw, tilt, roll, w, d, th, seed, far) {
  put(s, slab(r, w, d, th, far), x, y, z, yaw, tilt, roll, seed);
}

export function pressRidge(s, g, far, seed = 7) {
  // (each seed its own ridge, not the same one jittered: where the crest peaks, how far it wanders, how high it stands, and how
  //  much of each flank was shoved up. The props sheet showed the two seeds as one ridge: the same envelope, the same flanks.)
  const r = makeRng(seed),
    L = 12,
    xp = r.range(-5, 5),
    hk = r.range(2.3, 3.1),
    wav = r.range(0.6, 1.9),
    fq = r.range(0.11, 0.24),
    flank = [r.int(3, 7), r.int(4, 7)],
    H = (x) => hk * Math.max(0, 1 - ((x - xp) / (L + 0.6 + Math.abs(xp))) ** 2) ** 0.6 * (0.8 + 0.45 * fbm3(x * 0.16 + seed, 0.3, 0.7, 2)),
    zc = (x) => wav * Math.sin(x * fq + seed);
  // the crest: slabs stood nearly on end, leaning across the line, alternately one way and the other
  for (let i = 0; i < 13; i++) {
    const x = -L + 0.9 + (i * (2 * L - 1.8)) / 12 + r.range(-0.3, 0.3),
      h = Math.max(0.9, H(x)),
      tilt = r.range(1.0, 1.32),
      w = r.range(1.7, 2.7),
      th = r.range(0.32, 0.6),
      d = (h + 0.35) / Math.sin(tilt),
      side = i % 2 ? Math.PI : 0;
    put(s, slab(r, w, d, th, far), x, (d / 2) * Math.sin(tilt) - 0.35, zc(x), side + r.range(-0.35, 0.35), tilt, r.range(-0.2, 0.2), seed + i);
  }
  // the flanks: a lower row tipped against the crest from either side, leaning in to it
  for (const k of [-1, 1])
    for (let i = 0, n = flank[k > 0 ? 1 : 0]; i < n; i++) {
      const x = -L + 2.2 + (i * (2 * L - 4.4)) / (n - 1) + r.range(-0.6, 0.6),
        h = Math.max(0.5, H(x) * r.range(0.45, 0.65)),
        tilt = r.range(0.5, 0.8),
        w = r.range(1.5, 2.4),
        th = r.range(0.28, 0.48),
        d = (h + 0.3) / Math.sin(tilt),
        out = 0.6 + Math.cos(tilt) * d * 0.5;
      // (its foot out on the floe, its top in against the crest: yaw 0 leans toward +z, so the -z flank yaws 0, the +z flank pi)
      put(
        s,
        slab(r, w, d, th, far),
        x,
        (d / 2) * Math.sin(tilt) - 0.3,
        zc(x) + k * out,
        k > 0 ? Math.PI + r.range(-0.3, 0.3) : r.range(-0.3, 0.3),
        tilt,
        r.range(-0.25, 0.25),
        seed + 40 + i,
      );
    }
  // the drift in the lee (+z): two long low lumps of packed snow against the foot of the flank
  // (low and close in under the flank: a drift is packed against the slabs, not a lens of snow lying out on its own)
  for (const [x, sx] of [
    [-5.5, 4.2],
    [5, 4.6],
  ]) {
    if (far) rockFar(s, 1, x, -0.3, zc(x) + 2.2, SNOW, sx, 0.55, 1.2, seed + x, 1, 0.22, ICE, 'slab');
    else s.rock(1, x, -0.3, zc(x) + 2.2, SNOW, sx, 0.55, 1.2, seed + x, 1, 0.22, ICE);
  }
  if (far) return;
  // rubble at both feet: blocks a hand to a metre across, lying about where they fell
  for (let i = 0; i < 12; i++) {
    const x = r.range(-L + 1, L - 1),
      k = i % 2 ? 1 : -1,
      w = r.range(0.4, 1.0);
    put(
      s,
      slab(r, w, w * r.range(0.6, 0.9), w * r.range(0.35, 0.6), true),
      x,
      w * 0.15,
      zc(x) + k * r.range(3.0, 4.4),
      r() * 6.28,
      r.range(0, 0.6),
      r.range(-0.3, 0.3),
      seed + 80 + i,
    );
  }
}
