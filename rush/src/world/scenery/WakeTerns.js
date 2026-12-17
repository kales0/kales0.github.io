// THE TERNS OF THE WAKE, working the wind over the leads (fourteen; placed by `Wake.skyLife`).
// (The owner, 14 December: animals must move as animals; "how do wings move, stop giving me slop". They were an egg with a ball
//  on it and two flat boards for wings, each swung up and down at the shoulder on one sine: `_flyer`.)
// Now one model, a tern: a slender body, the black cap, the red bill, the deep forked tail with its two streamers, and long narrow
// pointed wings, each with an ARM (shoulder to wrist) and a HAND (wrist to the tip) that bend at the wrist. The beat is in the
// vertex shader; the fourteen are ONE instanced draw (they were three), each copy's place and turn set here every frame.
// FROM REFERENCE, frame by frame (issues/reports/a9-wake.md has the beats): "Arctic Tern Slow Motion Flight" (YouTube, Hot
// Pocket Birding) 24-27.75 s at 0.25 s, and "Arctic Tern Flying in Slow Motion" (YouTube, Art Villem Adojaan) 18.6-21.6 s at
// 0.2 s, terns hovering and flying overhead:
// - TOP: both wings raised high over the back in a V, the hands swept back.
// - DOWNSTROKE (a little over half the beat): the wing fully spread, long and narrow, swept forward and down through the level.
// - BOTTOM: the wings below the body, the tips forward.
// - UPSTROKE: the wing FOLDS AT THE WRIST: the wrist leads up while the hand trails back and down, the span about two thirds;
//   then the hand flicks up and out to the top.
// - The body steady, the head still; in a HOVER the body is pitched up, the beat quicker and higher, the forked tail spread and
//   tipped down; in straight flight the tail is closed to its two streamers. A tern beats about three times a second in life;
//   this one is drawn with wings of nine metres (it is seen from the road, at fifty metres and more up), and beats slower for
//   that: 1.1 a second working along, 1.6 hovering. Short glides between bouts, wings held a little above the level.
import { InstancedMesh, InstancedBufferAttribute, DynamicDrawUsage, BufferAttribute, ConeGeometry, Matrix4, Quaternion, Euler, Vector3 } from 'three';
import { LIFE } from '../SceneryBase.js';
import { Geo } from '../Geo.js';
import { sweepGeo, ringAt } from './Monsoon.js';

const COL = { white: [0.95, 0.96, 0.97], grey: [0.74, 0.77, 0.81], dark: [0.42, 0.44, 0.48], cap: [0.06, 0.06, 0.07], bill: 0xc8321e };
const WRIST = 2.9,
  TIP = 6.8;
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const colour = (g, fn) => {
  const p = g.attributes.position,
    n = g.attributes.normal,
    c = new Float32Array(p.count * 3);
  for (let k = 0; k < p.count; k++) {
    const v = fn(p.getX(k), p.getY(k), p.getZ(k), n.getY(k));
    c[k * 3] = v[0];
    c[k * 3 + 1] = v[1];
    c[k * 3 + 2] = v[2];
  }
  g.setAttribute('color', new BufferAttribute(c, 3));
  return g;
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The mirror of a geometry across x = 0, its faces turned back the right way out. */
function mirrorX(g) {
  const m = g.clone(),
    p = m.attributes.position,
    n = m.attributes.normal;
  for (let k = 0; k < p.count; k++) {
    p.setX(k, -p.getX(k));
    n.setX(k, -n.getX(k));
  }
  const ix = m.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    const t = ix[i + 1];
    ix[i + 1] = ix[i + 2];
    ix[i + 2] = t;
  }
  return m;
}

/** One tern, nose +Z, wings out along x (the shoulders at x ±0.3), the tail's root at z -1.4. */
function ternGeo() {
  const s = new Geo();
  s.surf('paint');
  // THE BODY AND HEAD: [z, y of the middle, radius across, radius up]
  const B = [
    [-1.55, 0.02, 0.1, 0.06],
    [-1.1, 0.02, 0.26, 0.22],
    [-0.4, 0.0, 0.44, 0.4],
    [0.35, 0.02, 0.48, 0.44],
    [0.95, 0.07, 0.38, 0.36],
    [1.25, 0.12, 0.28, 0.28],
    [1.55, 0.16, 0.31, 0.31],
    [1.85, 0.15, 0.24, 0.22],
    [2.02, 0.12, 0.12, 0.1],
  ];
  const body = sweepGeo(
    B.map(([z, y]) => [0, y, z]),
    (t, j, m, i) => {
      const a = (j / m) * 6.2832;
      return [Math.cos(a) * B[i][2], Math.sin(a) * B[i][3]];
    },
    14,
    { up: [0, 1, 0], caps: true },
  );
  s.add(
    colour(body, (x, y, z, ny) => {
      if (z > 1.22 && y > 0.1 + (z - 1.22) * 0.05) return COL.cap; // (the black cap, down to the eye and the nape)
      return mix(COL.white, COL.grey, ss(0.1, 0.5, ny) * ss(1.2, 0.9, z)); // (grey on the back, white below and on the face)
    }),
    [1, 1, 1],
  );
  // THE BILL, red, sharp
  const bill = new ConeGeometry(0.1, 0.95, 7);
  bill.rotateX(Math.PI / 2);
  s.add(bill, COL.bill, 0, 0.1, 2.45);
  // THE TAIL: a short fan of inner feathers and the two long outer streamers, flat blades
  const blade = (x0, z0, x1, z1, w0, w1) => {
    const P = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      P.push([x0 + (x1 - x0) * t, -0.02 - 0.06 * t, z0 + (z1 - z0) * t]);
    }
    return sweepGeo(
      P,
      (t, j, m) => {
        const a = (j / m) * 6.2832,
          w = w0 + (w1 - w0) * t;
        return [Math.cos(a) * w, Math.sin(a) * 0.025 * (1 - 0.6 * t)];
      },
      6,
      { up: [0, 1, 0], caps: true, flat: true },
    );
  };
  for (const k of [-1, 1]) {
    s.add(
      colour(blade(k * 0.08, -1.35, k * 0.42, -2.55, 0.2, 0.12), () => COL.white),
      [1, 1, 1],
    );
    s.add(
      colour(blade(k * 0.12, -1.4, k * 0.72, -3.9, 0.16, 0.015), (x, y, z) => mix(COL.white, COL.dark, ss(-3.0, -3.8, z))),
      [1, 1, 1],
    );
  }
  // THE WINGS: long, narrow, pointed; the arm's chord nearly even to the wrist, the hand swept back to the point. Grey above with
  // the outer primaries' leading edge dark, white below.
  const st = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18,
      x = 0.3 + (TIP - 0.3) * t,
      h = Math.max(0, (x - WRIST) / (TIP - WRIST)),
      le = x < WRIST ? 0.85 - 0.15 * ((x - 0.3) / (WRIST - 0.3)) : 0.7 - 1.75 * h ** 1.25,
      c = x < WRIST ? 1.5 - 0.25 * ((x - 0.3) / (WRIST - 0.3)) : 1.25 * (1 - h) ** 0.85 + 0.06;
    st.push({ x, le, c, th: 0.1 * (1 - 0.75 * t) + 0.012 });
  }
  const wing = sweepGeo(
    st.map((q) => [q.x, 0.03 + 0.04 * Math.sin(Math.min(1, q.x / WRIST) * Math.PI), q.le - q.c / 2]),
    (t, j, m, i) => {
      const a = (j / m) * 6.2832,
        q = st[i];
      // (an airfoil: thick toward the leading edge, the camber up)
      return [Math.cos(a) * q.c * 0.5, (Math.sin(a) > 0 ? 1 : 0.45) * Math.sin(a) * q.th * (0.6 + 0.4 * Math.max(0, -Math.cos(a)))];
    },
    10,
    { up: [0, 1, 0], caps: true },
  );
  colour(wing, (x, y, z, ny) => {
    const ax = Math.abs(x),
      q = st.reduce((b, s2) => (Math.abs(s2.x - ax) < Math.abs(b.x - ax) ? s2 : b)),
      lead = (z - (q.le - q.c)) / Math.max(q.c, 0.05); // (1 at the leading edge, 0 at the trailing)
    if (ny < 0) return mix(COL.white, COL.grey, 0.15 * ss(5.5, 6.7, ax));
    return mix(COL.grey, COL.dark, ss(4.0, 5.2, ax) * ss(0.55, 0.85, lead) + 0.5 * ss(5.6, 6.6, ax));
  });
  s.add(wing, [1, 1, 1]);
  s.add(mirrorX(wing), [1, 1, 1]);
  s.surf(null);
  return s.build();
}

// THE BEAT, in GLSL. aTern: x the beat's phase (0 the top of the stroke), y how far it is gliding, z how far it is hovering.
const TERN_FN = `
  attribute vec4 aTern;
  vec3 tnRY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
  vec3 tnRZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); }
  vec3 tnRX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
  vec3 tnPose(vec3 p, inout vec3 nn) {
    float ph = fract(aTern.x), gl = aTern.y, hv = aTern.z;
    float k = p.x < 0.0 ? -1.0 : 1.0, sx = abs(p.x);
    float down = clamp(ph / 0.55, 0.0, 1.0), up = clamp((ph - 0.55) / 0.45, 0.0, 1.0), isUp = step(0.55, ph);
    float top = mix(0.95, 1.15, hv), bot = mix(-0.55, -0.72, hv);
    // the shoulder: high V at the top, through the level, below the body at the bottom, and back up
    float e = mix(mix(top, bot, smoothstep(0.0, 1.0, down)), mix(bot, top, smoothstep(0.0, 1.0, up)), isUp);
    // the wrist: open all the way down, folding on the way up (the hand swept back and trailing), opening again at the top
    float fold = isUp * sin(3.14159 * up);
    float lagH = mix(0.22 * sin(3.14159 * down), -0.6 * fold, isUp);
    float fwd = 0.24 * sin(6.28318 * ph - 0.9);
    e = mix(e, 0.1, gl); fold = mix(fold, 0.22, gl); lagH = mix(lagH, -0.06, gl); fwd = mix(fwd, -0.05, gl);
    vec3 q = p, n = nn;
    float wg = step(0.25, sx) * step(-1.3, p.z);
    if (wg > 0.0) {
      // the hand, at the wrist
      float hw = smoothstep(${(WRIST - 0.6).toFixed(2)}, ${(WRIST + 0.5).toFixed(2)}, sx); // (the bend spread over a metre: a wrist under feathers, not a hinge)
      vec3 W = vec3(k * ${WRIST.toFixed(2)}, 0.06, 0.1);
      q = tnRZ(tnRY(q - W, k * 0.8 * fold * hw), k * lagH * hw) + W;
      n = tnRZ(tnRY(n, k * 0.8 * fold * hw), k * lagH * hw);
      // the whole wing, at the shoulder
      float sw = smoothstep(0.45, 0.95, sx); // (from just outside the body: the body itself does not beat)
      vec3 Sh = vec3(k * 0.3, 0.14, 0.2);
      q = tnRZ(tnRY(q - Sh, -k * fwd * sw), k * e * sw) + Sh;
      n = tnRZ(tnRY(n, -k * fwd * sw), k * e * sw);
    }
    // the tail: spread and tipped down in a hover, closed in straight flight
    float tw = smoothstep(-1.3, -1.6, p.z) * step(sx, 0.9);
    if (tw > 0.0) {
      vec3 Tb = vec3(0.0, 0.0, -1.35);
      float sp = k * (0.08 + 0.32 * hv) * tw, dp = 0.3 * hv * tw;
      q = tnRX(tnRY(q - Tb, -sp), dp) + Tb;
      n = tnRX(tnRY(n, -sp), dp);
    }
    nn = n;
    return q;
  }`;
const TERN_LIFE = {
  fn: TERN_FN,
  n: `{ vec3 tn = objectNormal; tnPose(position, tn); objectNormal = tn; }`,
  v: `{ vec3 tn = vec3(0.0, 1.0, 0.0); transformed = tnPose(position, tn); }`,
};

const M = new Matrix4(),
  Q = new Quaternion(),
  E = new Euler(0, 0, 0, 'YXZ'),
  V = new Vector3(),
  SC = new Vector3();

/**
 * The flock: `list` is one entry a bird, { c: the middle of its circle, R, sp (its pace round it, rad/s), ph, H (its height round
 * the circle, `airPlan`) }. Adds one instanced mesh to the scenery and returns { tick(time) }.
 */
export function buildTerns(S, list, scale = 1.4) {
  LIFE.ternfly = TERN_LIFE;
  const n = list.length,
    geo = ternGeo(),
    a = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  a.setUsage(DynamicDrawUsage);
  geo.setAttribute('aTern', a);
  const mesh = new InstancedMesh(geo, S._lifeMat('ternfly'), n);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false; // (they fly round circles hundreds of metres across)
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'x_tern flock';
  S.group.add(mesh);
  const birds = list.map((b, i) => ({
    ...b,
    i,
    beat: (i * 0.37) % 1,
    tWas: null,
    // a hover now and then: a round of 22-28 s, the last part of it slowing to a stop, held, and away again
    C: 22 + 6 * ((i * 0.618) % 1),
    r: 1.1,
    h: 3.2 + 1.4 * ((i * 0.41) % 1),
  }));
  // how far along its circle it has got by time t, its pace slowing to nothing over r s, held h s, and back up over r s
  const along = (B, t) => {
    const w0 = B.C - 2 * B.r - B.h,
      n0 = Math.floor(t / B.C),
      u = t - n0 * B.C;
    let lost = 0,
      f = 1;
    if (u > w0) {
      const s1 = u - w0;
      if (s1 < B.r) ((lost = (s1 * s1) / (2 * B.r)), (f = 1 - s1 / B.r));
      else if (s1 < B.r + B.h) ((lost = B.r / 2 + (s1 - B.r)), (f = 0));
      else {
        const s3 = s1 - B.r - B.h;
        lost = B.r / 2 + B.h + s3 - (s3 * s3) / (2 * B.r);
        f = s3 / B.r;
      }
    }
    return [t - n0 * (B.r + B.h) - lost, 1 - f];
  };
  const tick = (time) => {
    for (const B of birds) {
      const [run, hov] = along(B, time + B.i * 3.1),
        ang = B.ph + B.sp * run,
        hv = ss(0.15, 0.85, hov),
        // a glide now and then while it works along: about one second in every seven
        gl = (1 - hv) * ss(0.55, 0.85, Math.sin(time * 0.9 + B.i * 2.3)) * ss(0.2, 0.6, Math.sin(time * 0.31 + B.i));
      // the beat, its pace as it is flying (1.1 a second along, 1.6 hovering, slowing into a glide)
      const dt = B.tWas === null ? 0 : Math.min(0.1, Math.max(0, time - B.tWas));
      B.tWas = time;
      B.beat = (B.beat + dt * (1.1 + 0.5 * hv) * (1 - 0.85 * gl)) % 1;
      a.setXYZW(B.i, B.beat, gl, hv, 0);
      // where it is: round its circle, at the height planned for that part of it, rising and falling; held still in a hover
      const y = ringAt(B.H, ang / 6.2832) + Math.sin(time * 0.5 + B.ph) * 8 * (1 - hv) + Math.sin(time * 1.3 + B.i) * 0.6 * hv;
      V.set(B.c.x + Math.cos(ang) * B.R, y, B.c.z + Math.sin(ang) * B.R);
      // nose along the circle, leaning into the turn; pitched up, level across, in a hover; a little bob of the body with the beat
      E.set(-0.45 * hv + 0.04 * Math.sin(B.beat * 6.2832), -ang, -0.4 * (1 - hv) * (1 - 0.3 * gl));
      Q.setFromEuler(E);
      M.compose(V, Q, SC.setScalar(scale));
      mesh.setMatrixAt(B.i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    a.needsUpdate = true;
  };
  tick(0);
  return { mesh, tick, birds };
}
