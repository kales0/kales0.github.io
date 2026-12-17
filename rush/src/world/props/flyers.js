// JADE RAPIDS' FLIERS: the scarlet macaws over the river, and the dragonflies over its margins (A3, 16 December).
//
// Before: each was a `_flyer`, a rigid body with two rigid flat wings hinged at the shoulder and swung up and down on one sine.
// Now each kind is ONE instanced mesh (one draw for the whole flock), the model with joints where the animal has them, its
// wings posed in the vertex shader (`LIFE.macaw`, `LIFE.dragonfly`) from a few numbers per bird that the JS sets each frame
// (`Flock.set`): where it is in its wingbeat, how far it is gliding, its tail. Where it flies, its bank and its climb are
// worked out in JS (world/scenery/Monsoon.js `skyLife`).
//
// MACAW WINGBEAT, from two scarlet macaws flying side by side (Adobe Stock 2264401604 "Two Scarlet Macaws Fly against a Pale
// Gray Sky in Tambopata, Peru", 2.00-2.77 s stepped frame by frame; issues/reports/a3-rapids.md):
// - top of the upstroke: both wings raised high over the back, spread, tips up;
// - downstroke (half the beat): the wing goes down fully spread, the hand a little behind the arm, so that the tips are last
//   to come down and finish well below the body;
// - upstroke (the other half): the wing is FOLDED, the wrist bent and the hand swept back along the body, so that at mid
//   upstroke the wing is a short bent thing level with the back; the hand opens again at the top;
// - the long tail is carried straight out behind, only lifting and dipping a little with the beat; the head stays level.
// The beat in that clip (slowed) is 0.48 s; a real scarlet macaw beats about 5 times a second (Pennycuick's formula for 1 kg
// and a metre of span gives 4.9 Hz). These birds are seventeen times that size; a beat scales as the root of the size, so
// they beat about 1.2 times a second, the bigger ones slower.
import { BufferAttribute, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, DynamicDrawUsage } from 'three';
import { LIFE } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { loft, wing, curve, vnoise, smoothstep3, hexRGB, mix3 } from '../Beasts.js';

// (the colours as the renderer wants them, linear: a hex written into a Geo is turned so by three's Color; an array is taken as it is)
const lin = (h) => hexRGB(h).map((v) => v ** 2.2);

const f = (x) => (+x).toFixed(4);
// rotations about x (twist; positive turns +z down), y (sweep; positive turns +x back to -z), z (elevation; positive lifts +x)
const ROTS = `
  mat3 flRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
  mat3 flRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat3 flRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
  attribute float aPart;
  attribute vec4 aFly;
`;

// ── THE MACAW ────────────────────────────────────────────────────────────────────────────────────────────────────────
// Nose to +Z, back +Y, its own left +X. 8.5 long from beak to tail tip, 10.2 across the wings at scale 1 (a scarlet macaw is
// 0.85 m and 1.0 m: these are seventeen to twenty-three times that, the size the old ones were). Parts (aPart): 0 body and head,
// 1 its left wing (+X), -1 its right, 2 the tail.
const MW = { X0: 0.36, XW: 1.95, ZW: 0.55, TP: -1.0 }; // shoulder, wrist (along the span, and its place along the chord), tail root
export function macawGeo() {
  const red = lin(0xc4162a),
    dred = lin(0x8a0f1e),
    yel = lin(0xf0b826),
    grn = lin(0x3f8a3a),
    blu = lin(0x2558c0),
    dblu = lin(0x2a4aa8),
    sky = lin(0x6ab6e6),
    under = lin(0x8a7650),
    white = [0.88, 0.85, 0.8],
    horn = lin(0xe6dcc4),
    black = [0.06, 0.05, 0.05];
  const s = new Geo(),
    parts = [];
  const mark = (part, fn) => {
    const a = s.p.length / 3;
    fn();
    parts.push([a, s.p.length / 3, part]);
  };
  // THE BODY AND HEAD: one loft from the rump to the hooked beak. Columns: z, half width, top, bottom, centre height.
  const BD = curve([
    [-1.15, 0.2, 0.18, 0.18, 0.06],
    [-0.7, 0.4, 0.36, 0.4, 0.02],
    [0.0, 0.54, 0.46, 0.56, 0.0],
    [0.75, 0.55, 0.48, 0.52, 0.03],
    [1.3, 0.42, 0.42, 0.38, 0.12],
    [1.62, 0.33, 0.36, 0.3, 0.2],
    [1.95, 0.39, 0.42, 0.35, 0.27],
    [2.3, 0.36, 0.38, 0.32, 0.28],
    [2.55, 0.25, 0.33, 0.3, 0.2],
    [2.8, 0.14, 0.25, 0.24, 0.08],
    [3.0, 0.04, 0.07, 0.08, -0.1],
  ]);
  const NR = 26,
    NA = 16,
    rings = [],
    cols = [];
  for (let j = 0; j <= NR; j++) {
    const z = -1.15 + (4.15 * j) / NR,
      [W, T, B, Y] = BD(z),
      ring = [],
      rc = [];
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a),
        x = W * Math.sign(c) * Math.abs(c) ** 0.9,
        y = Y + (sn > 0 ? T * sn ** 0.9 : -B * (-sn) ** 0.9);
      let col = mix3(red, dred, 0.25 * smoothstep3(0.2, -0.8, sn));
      if (z < -0.55 && sn > 0) col = mix3(col, sky, smoothstep3(-0.55, -0.9, z)); // (the pale blue rump)
      if (z > 1.95 && z < 2.5 && Math.abs(c) > 0.55 && sn > -0.35 && sn < 0.6) col = white; // (the bare white face)
      if (z > 2.12 && z < 2.26 && Math.abs(sn - 0.38) < 0.16 && Math.abs(c) > 0.55) col = black; // (the eye)
      if (z > 2.5) col = sn > -0.15 + 0.4 * (z - 2.5) ? horn : black; // (the beak: pale upper mandible, black lower)
      col = col.map((v) => v * (0.9 + 0.18 * vnoise(x * 7, y * 7, z * 7)));
      ring.push([x, y, z]);
      rc.push(col);
    }
    rings.push(ring);
    cols.push(rc);
  }
  s.surf('paint');
  mark(0, () => s.add(loft(rings, cols), 0xffffff));
  // THE TAIL: two long central feathers over shorter ones, red with blue ends, tapering to points (half the bird's length)
  mark(2, () => {
    s.add(
      wing(
        [0, 0.06, MW.TP],
        [0, -0.04, -1],
        [1, 0, 0],
        4.3,
        (q) => 0.72 * Math.max(0, 1 - q) ** 0.75 + 0.05,
        (q) => 0.07 * (1 - q) + 0.02,
        () => 0,
        (q) => mix3(red, blu, smoothstep3(0.55, 0.8, q)),
        9,
        8,
      ),
      0xffffff,
    );
    for (const k of [1, -1])
      s.add(
        wing(
          [0.12 * k, 0.02, MW.TP + 0.1],
          [0.12 * k, -0.06, -1],
          [1, 0, 0],
          2.9,
          (q) => 0.42 * Math.max(0, 1 - q) ** 0.7 + 0.04,
          () => 0.04,
          () => 0,
          (q) => mix3(red, blu, smoothstep3(0.3, 0.7, q)),
          6,
          6,
        ),
        0xffffff,
      );
  });
  // THE WINGS: long, broad at the arm, the hand drawn out to a point; red coverts, a yellow band with green ends, blue flight
  // feathers; dull red and smoky gold beneath
  const chord = (q) => (q < 0.42 ? 2.0 - 0.55 * q : 1.77 * Math.max(0, 1 - (q - 0.42) / 0.58) ** 0.85 + 0.18 /* (max: at the tip q can be a hair over 1, and a negative number to a fractional power is NaN) */),
    lead = (q) => 0.35 * Math.sin(Math.min(q / 0.42, 1) * 1.5708) - 0.9 * Math.max(0, q - 0.42) ** 1.6,
    thick = (q) => 0.17 * (1 - q) + 0.025,
    wcol = (q, up, x) => {
      if (up < 0) return q < 0.35 && x > -0.2 ? mix3(red, dred, 0.4) : under.map((v) => v * (0.9 + 0.2 * q));
      if (q < 0.42 && x > 0.15) return red;
      if (q < 0.5 && x > -0.35) return mix3(yel, grn, smoothstep3(-0.1, -0.35, x) * 0.8);
      return mix3(blu, dblu, smoothstep3(0.5, 1, q) * 0.6);
    };
  for (const k of [1, -1])
    mark(k, () => s.add(wing([MW.X0, 0.16, 0.4], [1, 0, -0.06], [0, 0, 1], 4.75, chord, thick, lead, wcol, 16, 10), 0xffffff, 0, 0, 0, 0, 0, 0, k, 1, 1));
  s.surf(null);
  const g = s.build();
  const P = new Float32Array(g.attributes.position.count);
  for (const [a, b, part] of parts) for (let i = a; i < b; i++) P[i] = part;
  g.setAttribute('aPart', new BufferAttribute(P, 1));
  return g;
}

// The pose of a vertex. aFly: x the wingbeat's phase (radians, 0 at the top of the upstroke), y how far it is gliding (0..1),
// z the tail's turn (radians, with the bank), w how hard it beats (0..1).
const MACAW_FN = `${ROTS}
  void mcWing(float ph, float gl, float A, out mat3 Ra, out mat3 Rh, out float fold) {
    float c = cos(ph), sn = sin(ph);
    float flex = (1.0 - gl) * smoothstep(0.0, 0.85, -sn) * A;                  // the upstroke: wrist bent, hand swept back
    float E = mix(0.1 + 0.95 * A * c, -0.06, gl);                                // the arm: high at the top, low at the bottom
    float Eh = mix(0.1 + 1.05 * A * cos(ph - 0.75) - (0.1 + 0.95 * A * c), -0.08, gl); // the hand comes down after the arm
    float Sa = mix(0.2 * flex - 0.05, 0.08, gl), Sh = mix(0.95 * flex + 0.06, 0.12, gl);
    float Ta = mix(0.12 * sn * A, 0.02, gl), Th = mix(0.26 * sn * A, 0.03, gl);
    Ra = flRZ(E) * flRY(Sa) * flRX(Ta);
    Rh = flRZ(Eh - 0.35 * flex) * flRY(Sh) * flRX(Th - Ta);
    fold = 1.0 - 0.3 * flex;
  }
  vec3 mcPose(vec3 p, out mat3 R) {
    R = mat3(1.0);
    if (abs(aPart) > 0.5 && abs(aPart) < 1.5) {
      float k = sign(aPart);
      vec3 q = vec3(abs(p.x) - ${f(MW.X0)}, p.y, p.z);
      mat3 Ra, Rh; float fold;
      mcWing(aFly.x, aFly.y, aFly.w, Ra, Rh, fold);
      vec3 W = vec3(${f(MW.XW - MW.X0)}, 0.16, ${f(MW.ZW)});
      vec3 h = q - W; h.x *= fold;
      vec3 qa = Ra * q, qh = Ra * (W + Rh * h);
      float wh = smoothstep(W.x - 0.45, W.x + 0.45, q.x);
      vec3 r = mix(qa, qh, wh);
      R = wh > 0.5 ? Ra * Rh : Ra;
      R = mat3(R[0].x, R[0].y * k, R[0].z * k, R[1].x * k, R[1].y, R[1].z, R[2].x * k, R[2].y, R[2].z); // (mirrored: M R M)
      return vec3(k * (r.x + ${f(MW.X0)}), r.y, r.z);
    }
    if (aPart > 1.5) {
      // the tail: from its root, lifting and dipping a little with the beat, and turned with the bank
      float w = 1.0 - smoothstep(${f(MW.TP - 0.7)}, ${f(MW.TP)}, p.z);
      R = flRY(aFly.z * w) * flRX((0.07 * sin(aFly.x + 0.9) * aFly.w * (1.0 - aFly.y) - 0.03) * w);
      vec3 o = vec3(0.0, 0.06, ${f(MW.TP)});
      return o + R * (p - o);
    }
    return p;
  }
`;
LIFE.macaw = {
  fn: MACAW_FN,
  n: `{ mat3 R; mcPose(position, R); objectNormal = normalize(R * objectNormal); }`,
  v: `{ mat3 R; transformed = mcPose(position, R); }`,
};

// ── THE DRAGONFLY ────────────────────────────────────────────────────────────────────────────────────────────────────
// Nose +Z. 6.2 long, 8.4 across the forewings at scale 1 (an emperor dragonfly, Anax, at about seventy-five times). Parts:
// 0 body, ±1 forewings, ±3 hindwings (the sign: which side). From high-speed footage stepped frame by frame (issues/reports/
// a8-wings.md: YouTube IBSzvtBfJ1E emperor dragonfly at 180 fps; uUCoKoPst7w Fastec, a flame skimmer taking off, flying and
// landing; cJJowVxiaRU University of Virginia, side and top views in the lab; fE8IYukB7KE NYT ScienceTake, a dragonfly
// intercepting):
// - the four wings beat as two pairs out of step: flying forward the HIND pair leads the fore by a quarter of a beat (UVA side
//   view: the hind goes down first while the fore is still up); hovering and flying slowly they all but COUNTER-STROKE, the
//   fore half a beat behind (the emperor hovering, the skimmer's approach);
// - the stroke is not straight up and down but tilted to the body: down-and-forward, up-and-back (wider still hovering, when
//   the body is pitched up and the stroke plane lies near level);
// - each wing is FLAT to the stroke going down (pronated a little: the leading edge down) and turned nearly EDGE-ON coming up
//   (the skimmer's upstroke wing is a thin line); the outer half lags the stroke, bending the wing along its span;
// - between bouts of beats the emperor GLIDES, the wings held flat and still (aFly.w near 0: the wings stop out flat).
const DW = { X0: 0.28 };
export function dragonflyGeo() {
  let s = new Geo(),
    parts = [];
  const mark = (part, fn) => {
    const a = s.p.length / 3;
    fn();
    parts.push([a, s.p.length / 3, part]);
  };
  const done = () => {
    const g = s.build();
    const P = new Float32Array(g.attributes.position.count);
    for (const [a, b, part] of parts) for (let i = a; i < b; i++) P[i] = part;
    g.setAttribute('aPart', new BufferAttribute(P, 1));
    s = new Geo();
    parts = [];
    return g;
  };
  const thor = lin(0x2f8a5a),
    abd = lin(0x2aa6c8),
    dark = lin(0x10241e),
    eye = lin(0x2a6a9a),
    vein = [0.12, 0.14, 0.13],
    film = [0.72, 0.86, 0.84];
  // body: the big eyes, the thorax, the long abdomen in segments (rings darker between)
  const BD = curve([
    [-4.3, 0.06, 0.07],
    [-3.6, 0.13, 0.14],
    [-1.4, 0.15, 0.16],
    [-0.75, 0.22, 0.24],
    [-0.55, 0.15, 0.17],
    [-0.35, 0.34, 0.4],
    [0.4, 0.42, 0.5],
    [0.85, 0.3, 0.34],
    [1.05, 0.55, 0.5],
    [1.55, 0.6, 0.52],
    [1.85, 0.3, 0.28],
    [1.95, 0.04, 0.04],
  ]);
  const NR = 30,
    NA = 10,
    rings = [],
    cols = [];
  for (let j = 0; j <= NR; j++) {
    const z = -4.3 + (6.25 * j) / NR,
      [W, H] = BD(z),
      ring = [],
      rc = [];
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * 6.2832,
        x = Math.cos(a) * W,
        y = Math.sin(a) * H;
      let col = z > 0.95 ? eye : z > -0.45 ? thor : abd;
      if (z < -0.5 && (z * 2.2) % 1 > -0.12) col = mix3(col, dark, 0.7); // (the joints between the segments)
      if (z > -0.45 && z < 0.9 && Math.sin(a) > 0.2 && Math.abs(Math.cos(a)) < 0.35) col = mix3(col, dark, 0.6); // (stripes on the thorax)
      if (z < -0.5 && Math.sin(a) < -0.3) col = mix3(col, dark, 0.5);
      ring.push([x, y, z]);
      rc.push(col);
    }
    rings.push(ring);
    cols.push(rc);
  }
  s.surf('paint');
  mark(0, () => s.add(loft(rings, cols), 0xffffff));
  const body = done();
  // wings: long and narrow, clear with dark veins at the leading edge and a dark spot (the pterostigma) near each tip
  const wc = (q, up, x) => (x > 0.75 ? vein : q > 0.82 && q < 0.9 && x > 0 ? dark : film);
  for (const [part, z0, len, ch] of [
    [1, 0.42, 4.1, 0.62],
    [3, -0.05, 3.9, 0.78],
  ])
    for (const k of [1, -1])
      mark(part * k, () =>
        s.add(
          wing(
            [DW.X0, 0.38, z0],
            [1, 0, -0.03],
            [0, 0, 1],
            len,
            (q) => ch * (1 - 0.35 * q) * Math.sqrt(Math.max(0.02, 1 - q ** 6)) + 0.04,
            () => 0.025,
            (q) => -0.15 * q,
            wc,
            10,
            6,
          ),
          0xffffff,
          0,
          0,
          0,
          0,
          0,
          0,
          k,
          1,
          1,
        ),
      );
  s.surf(null);
  // (two shapes: the body, and the wings, which are drawn see-through, a film with dark veins: `Flock` with two kinds)
  return [body, done()];
}
// aFly: x the beat's phase, y hover (0 cruising .. 1 hovering), z the abdomen's lift, w the stroke's amplitude
const DRAGON_FN = `${ROTS}
  vec3 dfPose(vec3 p, out mat3 R) {
    R = mat3(1.0);
    float ap = abs(aPart);
    if (ap > 0.5) {
      float k = sign(aPart), hind = step(2.0, ap);
      // the hindwings lead by a quarter beat flying forward, half a beat hovering
      float ph = aFly.x + hind * mix(1.5708, 3.1416, aFly.y), sp = sin(ph), cp = cos(ph);
      float E = 0.12 + (0.62 + 0.2 * aFly.y) * aFly.w * cp;
      // flat to the stroke going down, turned edge-on coming up (sp > 0: the downstroke)
      float T = aFly.w * (sp > 0.0 ? 0.3 * sp : 1.05 * sp);
      // the stroke plane tilted to the body: back at the top, forward at the bottom
      float S = (hind > 0.5 ? 0.12 : -0.08) + aFly.w * (0.28 + 0.14 * aFly.y) * cp;
      vec3 o = vec3(${f(DW.X0)}, 0.38, 0.0), q = vec3(abs(p.x), p.y, p.z) - o;
      // the wing bends along its span a little through the stroke (it is not a board): the outer half lags
      float lag = 0.14 * aFly.w * sp * smoothstep(1.2, 4.0, q.x);
      mat3 Rw = flRZ(E - lag) * flRY(S) * flRX(T);
      vec3 r = o + Rw * q;
      R = mat3(Rw[0].x, Rw[0].y * k, Rw[0].z * k, Rw[1].x * k, Rw[1].y, Rw[1].z, Rw[2].x * k, Rw[2].y, Rw[2].z); // (mirrored: M R M)
      return vec3(k * r.x, r.y, r.z);
    }
    if (p.z < -0.5) {
      // the abdomen: bent up or down a little from its root
      float w = clamp((-0.5 - p.z) / 3.8, 0.0, 1.0);
      R = flRX(-aFly.z * w);
      vec3 o = vec3(0.0, 0.0, -0.5);
      return o + R * (p - o);
    }
    return p;
  }
`;
LIFE.dragonfly = {
  fn: DRAGON_FN,
  n: `{ mat3 R; dfPose(position, R); objectNormal = normalize(R * objectNormal); }`,
  v: `{ mat3 R; transformed = dfPose(position, R); }`,
};
LIFE.dragonwing = LIFE.dragonfly; // (the same pose; its own material, see-through)

// ── THE FLOCK: one instanced mesh, set bird by bird each frame ─────────────────────────────────────────────────────────
const _m = new Matrix4(),
  _q = new Quaternion(),
  _e = new Euler(0, 0, 0, 'YXZ'),
  _p = new Vector3(),
  _s = new Vector3();
export class Flock {
  /** geo, kind: one shape and its motion, or lists of them (drawn as several instanced meshes sharing every copy's place and pose). */
  constructor(S, geo, kind, n, see = {}) {
    const geos = Array.isArray(geo) ? geo : [geo],
      kinds = Array.isArray(kind) ? kind : [kind];
    this.fly = new Float32Array(n * 4);
    const fly = new InstancedBufferAttribute(this.fly, 4).setUsage(DynamicDrawUsage);
    this.meshes = [];
    geos.forEach((g, j) => {
      g.setAttribute('aFly', fly);
      const mat = S._lifeMat(kinds[j]);
      if (see[kinds[j]]) {
        // (see-through: a film; drawn after what is solid, not hiding what is behind it)
        mat.transparent = true;
        mat.opacity = see[kinds[j]];
        mat.depthWrite = false;
        mat.side = 2;
      }
      const m = new InstancedMesh(g, mat, n);
      m.name = kinds[j] + ' flock';
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = !see[kinds[j]];
      m.count = 0;
      if (j) m.instanceMatrix = this.meshes[0].instanceMatrix;
      else m.instanceMatrix.setUsage(DynamicDrawUsage);
      S.group.add(m);
      this.meshes.push(m);
    });
    this.mesh = this.meshes[0];
  }
  /** Bird i at (x, y, z), heading `yaw` (atan2 of its way along x and z), nose up by `pitch`, rolled by `roll` (+: its left wing up), size s. */
  set(i, x, y, z, yaw, pitch, roll, s, a, b, c, d) {
    _e.set(-pitch, yaw, roll, 'YXZ');
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(s));
    this.mesh.setMatrixAt(i, _m);
    const F = this.fly;
    F[i * 4] = a;
    F[i * 4 + 1] = b;
    F[i * 4 + 2] = c;
    F[i * 4 + 3] = d;
    if (i >= this.mesh.count) for (const m of this.meshes) m.count = i + 1;
  }
  commit() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.aFly.needsUpdate = true;
  }
}
