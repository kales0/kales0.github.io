// What every set piece is made with: the particle system (Fx), tube geometry, the sheet and veil shaders, and the small helpers.
// The set pieces themselves are one file each in world/shows; world/Shows.js runs whichever one a circuit asks for.
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  Group,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InstancedMesh,
  InterleavedBufferAttribute,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  BackSide,
  DoubleSide,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Quaternion,
  RedFormat,
  Raycaster,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SphereGeometry,
  Color,
  Vector3,
} from 'three';
import { Geo } from './Geo.js';
import { leviathan } from './Beasts.js';
import { waterMaterial, fallMaterial, waterEnv } from '../render/Water.js';
import { TrackFrame } from '../track/Track.js';

export const F = new TrackFrame(),
  UP = new Vector3(0, 1, 0),
  M = new Matrix4(),
  Q = new Quaternion(),
  V = new Vector3(),
  V2 = new Vector3(),
  V3 = new Vector3(),
  S1 = new Vector3(),
  C = new Color();
export const frame = (t, u) => {
  t.frameAt(((u % t.count) + t.count) % t.count, F);
  return {
    p: new Vector3(F.px, F.py, F.pz),
    t: new Vector3(F.tx, F.ty, F.tz),
    n: new Vector3(F.nx, F.ny, F.nz),
    r: new Vector3(F.rx, F.ry, F.rz),
    hw: F.halfWidth,
    kc: F.kc,
  };
};
export const rnd = (a, b) => a + Math.random() * (b - a),
  sat = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => {
    x = sat(x);
    return x * x * (3 - 2 * x);
  };
/** Emits at a steady rate whatever the frame time: how many are due this frame. */
export const due = (st, key, rate, dt) => {
  const a = (st[key] || 0) + rate * dt,
    n = Math.floor(a);
  st[key] = a - n;
  return n;
};

// ── particles ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Colour over life, one row per kind of thing: [t, r, g, b, alpha]. Alpha is how much it hides what is behind it: 0 is
// pure light (fire, sparks), anything else is matter (smoke, snow, water) and, if `lit`, takes the scene's light.
export const ROWS = [
  /* 0 FIRE  */ {
    k: [
      [0, 4.6, 2.0, 0.4, 0],
      [0.14, 4.0, 1.2, 0.16, 0],
      [0.38, 2.4, 0.5, 0.05, 0.08],
      [0.6, 0.7, 0.1, 0.02, 0.34],
      [0.8, 0.05, 0.025, 0.02, 0.28],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 1 EMBER */ {
    k: [
      [0, 6, 3, 0.6, 0],
      [0.7, 3, 0.7, 0.08, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 2 SNOW  */ {
    lit: 1,
    k: [
      [0, 0.93, 0.96, 1, 0],
      [0.1, 0.93, 0.96, 1, 0.94],
      [0.6, 0.95, 0.97, 1, 0.64],
      [1, 1, 1, 1, 0],
    ],
  },
  /* 3 MIST  */ {
    lit: 1,
    k: [
      [0, 0.78, 0.9, 0.98, 0],
      [0.15, 0.84, 0.94, 1, 0.5],
      [1, 0.9, 0.97, 1, 0],
    ],
  },
  /* 4 DROP  */ {
    lit: 1,
    k: [
      [0, 0.9, 1, 1.1, 0.85],
      [0.8, 0.9, 1, 1.1, 0.6],
      [1, 1, 1, 1, 0],
    ],
  },
  /* 5 WARP  */ {
    k: [
      [0, 3, 7, 8, 0],
      [0.3, 0.7, 3, 5, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 6 FLASH */ {
    k: [
      [0, 12, 12, 14, 0],
      [0.25, 3.5, 3, 9, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 7 HEAT  */ {
    k: [
      [0, 0, 0, 0, 0],
      [0.2, 0.3, 0.085, 0.01, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 8 FOAM  */ {
    lit: 1,
    k: [
      [0, 1, 1, 1, 0],
      [0.1, 1, 1, 1, 0.7],
      [1, 1, 1, 1, 0],
    ],
  },
  /* 9 COOL  */ {
    k: [
      [0, 0, 0, 0, 0],
      [0.15, 0.06, 0.26, 0.38, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 10 GLINT*/ {
    k: [
      [0, 2.6, 3.2, 3.8, 0],
      [1, 0, 0, 0, 0],
    ],
  },
  /* 11 CORE */ {
    k: [
      [0, 7, 5, 2, 0],
      [0.5, 5, 2, 0.3, 0],
      [1, 1.2, 0.15, 0, 0],
    ],
  },
  /* 12 POWDER*/ {
    lit: 1,
    k: [
      [0, 0.96, 0.98, 1, 0],
      [0.16, 0.96, 0.98, 1, 0.9],
      [0.6, 0.97, 0.98, 1, 0.74],
      [1, 1, 1, 1, 0],
    ],
  },
  /* 13 VEIL */ {
    lit: 1,
    k: [
      [0, 0.97, 0.98, 1, 0],
      [0.25, 0.97, 0.98, 1, 0.34],
      [1, 1, 1, 1, 0],
    ],
  },
];
export const FIRE = 0,
  EMBER = 1,
  SNOW = 2,
  MIST = 3,
  DROP = 4,
  WARP = 5,
  FLASH = 6,
  HEAT = 7,
  FOAM = 8,
  COOL = 9,
  GLINT = 10,
  CORE = 11,
  POWDER = 12,
  VEIL = 13;
export const PUFF = 0,
  RING = 1,
  STREAK = 2,
  DISC = 3,
  CLOUD = 4;

let rampTex = null,
  noiseTex = null;
export function ramp() {
  if (rampTex) return rampTex;
  const W = 64,
    d = new Float32Array(W * ROWS.length * 4);
  ROWS.forEach((row, j) => {
    for (let i = 0; i < W; i++) {
      const t = i / (W - 1),
        k = row.k;
      let a = 0;
      while (a < k.length - 2 && k[a + 1][0] < t) a++;
      const A = k[a],
        B = k[a + 1],
        f = sat((t - A[0]) / (B[0] - A[0] || 1)),
        al = A[4] + (B[4] - A[4]) * f,
        pm = row.lit ? al : 1,
        o = (j * W + i) * 4;
      for (let c = 0; c < 3; c++) d[o + c] = (A[1 + c] + (B[1 + c] - A[1 + c]) * f) * pm;
      d[o + 3] = al;
    }
  });
  rampTex = new DataTexture(d, W, ROWS.length, RGBAFormat, FloatType);
  rampTex.minFilter = rampTex.magFilter = NearestFilter;
  rampTex.needsUpdate = true;
  return rampTex;
}
/** Tileable cloud noise: what gives a puff its billows instead of being a disc. */
export function noise() {
  if (noiseTex) return noiseTex;
  const N = 64,
    d = new Uint8Array(N * N),
    lat = (p) => {
      const g = new Float32Array(p * p);
      for (let i = 0; i < g.length; i++) g[i] = Math.random();
      return (x, y) => {
        const xi = Math.floor(x),
          yi = Math.floor(y),
          fx = smooth(x - xi),
          fy = smooth(y - yi),
          at = (a, b) => g[(((b % p) + p) % p) * p + (((a % p) + p) % p)];
        return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
      };
    };
  const o = [lat(4), lat(8), lat(16), lat(32)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0,
        a = 0.53;
      for (let k = 0; k < 4; k++) {
        const p = 4 << k;
        v += o[k]((x / N) * p, (y / N) * p) * a;
        a *= 0.5;
      }
      d[y * N + x] = Math.round(sat((v - 0.2) * 1.5) * 255);
    }
  noiseTex = new DataTexture(d, N, N, RedFormat);
  noiseTex.wrapS = noiseTex.wrapT = RepeatWrapping;
  noiseTex.minFilter = noiseTex.magFilter = LinearFilter;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

export const FX_VERT = `
attribute vec4 iA, iB, iC, iD;      // birth position + time | velocity + life | size at birth, size at death, gravity, drag | ramp row (+.5 if lit), streak, shape, seed
uniform float uTime, uRows; uniform sampler2D uRamp; uniform vec3 uLit;
varying vec4 vCol, vQ; varying vec2 vS;
void main() {
  float age = uTime - iA.w, t = age / iB.w;
  if (age < 0.0 || t >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = iC.w, e = k > 0.001 ? (1.0 - exp(-k * age)) / k : age, shape = iD.z;
  float size = mix(iC.x, iC.y, 1.0 - (1.0 - t) * (1.0 - t));
  vec4 c = texture2D(uRamp, vec2(t, (floor(iD.x) + 0.5) / uRows));
  c.rgb *= mix(vec3(1.0), uLit, step(0.25, fract(iD.x)));
  vec2 q = position.xy; vec4 mv; float up = q.y;
  if ((shape > 2.5 && shape < 3.5) || (shape > 0.5 && shape < 1.5)) {      // a ring or a disc lying in the world, facing along its "velocity"
    vec3 ax = normalize(iB.xyz), u = normalize(cross(ax, abs(ax.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), w = cross(ax, u);
    mv = viewMatrix * vec4(iA.xyz + (u * q.x + w * q.y) * size, 1.0);
  } else {
    vec3 p = iA.xyz + iB.xyz * e; p.y -= 0.5 * iC.z * e * e;
    mv = viewMatrix * vec4(p, 1.0);
    if (iD.y > 0.0) {      // a streak: drawn along the way it is going, as long as it travels in iD.y seconds
      vec3 v = iB.xyz * exp(-k * age); v.y -= iC.z * e; vec3 vv = (viewMatrix * vec4(v, 0.0)).xyz;
      vec2 d = normalize(vv.xy + vec2(1e-4, 0.0)); mv.xy += d * q.y * (size + 2.0 * iD.y * length(vv)) + vec2(-d.y, d.x) * q.x * size;
    } else {               // a puff: faces the camera, turns slowly, and thins out before the camera is inside it
      float a = iD.w * 6.283 + age * (iD.w - 0.5) * 1.3, cs = cos(a), sn = sin(a); vec2 o = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
      float dist = length(mv.xyz);
      if (shape > 3.5) {      // powder is drawn out along the way it is being blown
        vec3 vv = (viewMatrix * vec4(iB.xyz, 0.0)).xyz; vec2 dv = normalize(vv.xy + vec2(1e-4, 0.0));
        o = dv * q.y * (1.5 + 1.3 * iD.w) + vec2(-dv.y, dv.x) * q.x * 0.85;
      }
      float big = shape > 3.5 ? 1.54 : 1.45; o *= big; q *= big;      // (the square is bigger than the cloud: see FX_FRAG)
      mv.xy += o * size; up = o.y;
      c *= shape > 3.5 ? smoothstep(size * 0.08, size * 0.4 + 2.0, dist) : smoothstep(size * 0.25, size * 0.9 + 4.0, dist);
    }
  }
  vCol = c; vQ = vec4(q, up, shape); vS = vec2(iD.w, t);
  gl_Position = projectionMatrix * mv;
}`;
// (THE SQUARE IS BIGGER THAN THE CLOUD. The noise that tears a puff's outline moves that outline OUT as well as in: by up
//  to 0.45 of its radius for a puff, 0.54 for powder. The square it was drawn on was only as big as the untorn cloud, so
//  where the noise moved the outline out the cloud stopped dead at the square's edge, and a burst of lava was a bright
//  rectangle with a cloud in it (the owner, of the Deeps: "they often get cut off on edges making visible hard
//  rectangles"; and of fading it out sooner: "so they would look smaller, why not just use a bigger quad?"). The square
//  is now 1.45 times the size (1.54 for powder: FX_VERT, `big`), and the cloud drawn on it is exactly the cloud as it
//  was, the same size, with all of its torn edge.)
export const FX_FRAG = `precision highp float;
uniform sampler2D uNoise; varying vec4 vCol, vQ; varying vec2 vS;
void main() {
  float d = length(vQ.xy) * 2.0, a, sh = 1.0;
  if (vQ.w < 0.5) { float n = texture2D(uNoise, vQ.xy * 0.62 + vec2(vS.x * 7.31, vS.x * 3.17 - vS.y * 0.2)).r; a = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.9) * (0.45 + 0.7 * n); sh = (0.5 + 0.62 * (vQ.z + 0.5)) * (0.7 + 0.52 * n); }
  else if (vQ.w < 1.5) a = smoothstep(0.5, 0.9, d) * smoothstep(1.0, 0.93, d);
  else if (vQ.w < 2.5) { float x = 1.0 - abs(vQ.x) * 2.0; a = x * x * smoothstep(0.5, 0.15, abs(vQ.y)) * (0.4 + 1.1 * texture2D(uNoise, vec2(vQ.x * 0.6 + vS.x * 9.0, vQ.y * 0.3 + vS.x * 3.0)).r); }
  else if (vQ.w < 3.5) { a = max(0.0, 1.0 - d); a *= a; }
  else {
    // powder. Its outline is not the quad's and not a circle: density is a warped noise field worn away toward the edge, so
    // every one is a different torn shape, and what light gets through picks out the billows. In its own shadow it is blue.
    vec2 o = vec2(vS.x * 5.7, vS.x * 2.9), uv = vQ.xy;
    float w1 = texture2D(uNoise, uv * 0.35 + o + vS.y * 0.12).r;
    vec2 warp = vec2(w1 - 0.5, texture2D(uNoise, uv * 0.35 - o).r - 0.5) * 0.35;
    float n = texture2D(uNoise, uv * 0.8 + warp + o * 1.7 - vS.y * 0.25).r, m = texture2D(uNoise, uv * 2.1 - warp * 2.0 + o).r;
    float dens = (1.0 - d) * 1.25 + (w1 - 0.5) * 0.9 + (n - 0.5) * 0.7 + (m - 0.5) * 0.3 - 0.28;
    a = smoothstep(0.0, 0.42, dens);
    float l = clamp(0.22 + (n - 0.45) * 1.7 + (w1 - 0.5) * 0.9 + vQ.z * 0.3, 0.0, 1.0), g = dot(vCol.rgb, vec3(0.34));
    gl_FragColor = vec4(vec3(g * 0.94, g * 0.99, g * 1.08) * a * mix(vec3(0.36, 0.5, 0.78), vec3(1.1), l * l), vCol.a * a); return;
  }
  gl_FragColor = vec4(vCol.rgb * a * sh, vCol.a * a);
}`;

export class Fx {
  constructor(max) {
    this.max = max;
    this.next = 0;
    this.time = 0;
    this.until = 0.6;
    this.lo = max;
    this.hi = -1;
    // (ONLY THE LIVE RANGE IS DRAWN: it drew all `max` quads (10240 on every circuit, 20k triangles) whenever one was alive.
    //  `endAt` is when each slot dies; `tail` the oldest slot that may still live. Slots are filled in turn, so the live ones are
    //  tail..next-1; when none is left the ring starts again at 0, and only while it is wrapped round is the whole buffer drawn.)
    this.endAt = new Float32Array(max);
    this.tail = 0;
    this.live = 0;
    const d = (this.d = new Float32Array(max * 16));
    for (let i = 0; i < max; i++) {
      d[i * 16 + 3] = -1e6;
      d[i * 16 + 7] = 1;
    }
    const ib = (this.ib = new InstancedInterleavedBuffer(d, 16, 1).setUsage(DynamicDrawUsage)),
      g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    ['iA', 'iB', 'iC', 'iD'].forEach((n, k) => g.setAttribute(n, new InterleavedBufferAttribute(ib, 4, k * 4)));
    g.instanceCount = 0;
    this.geo = g;
    this.mat = new ShaderMaterial({
      vertexShader: FX_VERT,
      fragmentShader: FX_FRAG,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uRows: { value: ROWS.length },
        uRamp: { value: ramp() },
        uNoise: { value: noise() },
        uLit: { value: new Vector3(1, 1, 1) },
      },
    });
    this.mesh = new Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 22;
  }
  /** One particle. `delay` lets something be born later without anyone having to remember to do it. */
  emit(row, shape, x, y, z, vx, vy, vz, life, s0, s1, grav = 0, drag = 0, streak = 0, delay = 0) {
    const i = this.next,
      o = i * 16,
      d = this.d;
    this.next = (i + 1) % this.max;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = this.time + delay;
    d[o + 4] = vx;
    d[o + 5] = vy;
    d[o + 6] = vz;
    d[o + 7] = life;
    d[o + 8] = s0;
    d[o + 9] = s1;
    d[o + 10] = grav;
    d[o + 11] = drag;
    d[o + 12] = row + (ROWS[row].lit ? 0.5 : 0);
    d[o + 13] = streak;
    d[o + 14] = shape;
    d[o + 15] = Math.random();
    this.endAt[i] = this.time + delay + life;
    if (this.live === this.max) this.tail = this.next;
    else this.live++;
    if (i < this.lo) this.lo = i;
    if (i > this.hi) this.hi = i;
    if (this.time + delay + life > this.until) this.until = this.time + delay + life;
  }
  update(dt) {
    this.time += dt;
    this.mat.uniforms.uTime.value = this.time;
    this.mesh.visible = this.time < this.until;
    const end = this.endAt;
    while (this.live > 0 && end[this.tail] <= this.time) {
      this.tail = (this.tail + 1) % this.max;
      this.live--;
    }
    if (this.live === 0) this.tail = this.next = 0; // (nothing alive)
    this.geo.instanceCount = Math.min(this.max, this.tail + this.live);
    if (this.hi >= this.lo) {
      const ib = this.ib;
      if (ib.addUpdateRange) ib.addUpdateRange(this.lo * 16, (this.hi - this.lo + 1) * 16);
      ib.needsUpdate = true;
      this.lo = this.max;
      this.hi = -1;
    }
  }
}

/**
 * A soft wave of light round a circle across the axis t through b: glowing puffs started r0 from the axis and thrown outward at
 * v (slowed by drag, so they spread and stop), growing from s0 to s1 over `life`. In place of a RING, which is a thin
 * hard-edged hoop. Enough puffs to overlap by half all the way round at the end, each a little faster or slower than the
 * next, so it is one ragged soft torus, never a string of beads. (As shows/convoy.js `softRing`, for the jump-gap hoops.)
 */
export function softRing(fx, row, b, t, r0, v, life, s0, s1) {
  const ux = Math.abs(t.y) > 0.9 ? 1 : 0,
    u = new Vector3(ux, 1 - ux, 0).cross(t).normalize(),
    w = new Vector3().crossVectors(t, u),
    D = 1.4,
    R = r0 + (v * (1 - Math.exp(-D * life))) / D,
    n = Math.min(44, Math.max(10, Math.round((6.283 * R) / (0.5 * s1))));
  for (let k = 0; k < n; k++) {
    const a = ((k + rnd(-0.4, 0.4)) / n) * 6.283,
      c = Math.cos(a),
      sn = Math.sin(a),
      rx = u.x * c + w.x * sn,
      ry = u.y * c + w.y * sn,
      rz = u.z * c + w.z * sn,
      vv = v * rnd(0.7, 1.2),
      r = r0 * rnd(0.9, 1.05);
    fx.emit(row, PUFF, b.x + rx * r, b.y + ry * r, b.z + rz * r, rx * vv, ry * vv, rz * vv, life * rnd(0.85, 1.1), s0, s1 * rnd(0.8, 1.2), 0, D);
  }
}

// ── modelling ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** A tapered tube along a list of points, coloured by col(along 0..1, around 0..1). `ref` is roughly across the curve's plane. */
export function tubeGeo(pts, rad, sides, col, ref = new Vector3(0, 0, 1)) {
  const n = pts.length,
    pos = [],
    nor = [],
    colr = [],
    idx = [],
    T = new Vector3(),
    B = new Vector3(),
    N = new Vector3();
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(n - 1, i + 1)])
      .sub(pts[Math.max(0, i - 1)])
      .normalize();
    B.crossVectors(T, ref).normalize();
    N.crossVectors(B, T);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * 6.2832,
        cx = Math.cos(a),
        sx = Math.sin(a),
        r = rad(i / (n - 1)),
        c = col(i / (n - 1), j / sides);
      pos.push(pts[i].x + (N.x * cx + B.x * sx) * r, pts[i].y + (N.y * cx + B.y * sx) * r, pts[i].z + (N.z * cx + B.z * sx) * r);
      nor.push(N.x * cx + B.x * sx, N.y * cx + B.y * sx, N.z * cx + B.z * sx);
      colr.push(c[0], c[1], c[2]);
    }
    if (i)
      for (let j = 0; j < sides; j++) {
        const a = (i - 1) * sides + j,
          b = (i - 1) * sides + ((j + 1) % sides),
          c = i * sides + j,
          d = i * sides + ((j + 1) % sides);
        idx.push(a, b, c, b, d, c); // (faces OUTWARD: they were wound the other way, and a tube was drawn from its far side: tools/inside-out.mjs)
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colr), 3));
  g.setIndex(idx);
  return g;
}
export const hex = (h) => {
    C.set(h);
    return [C.r, C.g, C.b];
  },
  mix3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const WHITE = [1, 1, 1];

// The body of the avalanche: a roof of snow going over the chute from the slope it came down to the slope below, fixed in
// the world and flowing ACROSS the road, so it tears past overhead as you drive under it. Two layers of mesh a couple of
// metres apart (one draw call), each a field of noise drawn out along the flow and moving at its own speed; the mass is
// this, and it only fills what it covers. The particles and the clods are what it throws off.
export const SHEET_VERT = `attribute vec3 aP; uniform float uT, uS0, uS1; varying vec2 vUv; varying vec3 vP; varying float vD;
void main() { float ts = uT - abs(aP.x - uS0) / 150.0; vP = vec3(smoothstep(0.0, 0.5, ts) * (1.0 - smoothstep(11.0, 15.0, ts)) * (1.0 - smoothstep(uS1 - 560.0, uS1 - 260.0, aP.x)), aP.y, aP.z); vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
export const SHEET_FRAG = `precision highp float; uniform sampler2D uNoise; uniform float uTime, uFog; uniform vec3 uLit; varying vec2 vUv; varying vec3 vP; varying float vD;
void main() {
  float vI = vP.x, L = vP.y; if (vI < 0.002) discard;
  float U = vUv.x - uTime * mix(15.0, 10.0, L), V = vUv.y + L * 37.0;
  float b = texture2D(uNoise, vec2(U / 46.0, V / 38.0)).r;
  float s1 = texture2D(uNoise, vec2(U / 34.0, V / 3.6) + b * 0.15).r, s2 = texture2D(uNoise, vec2(U / 11.0, V / 1.7)).r;
  float c = texture2D(uNoise, vec2(U / 7.0, V / 6.0) + 0.5).r;
  float edge = vP.z;
  float dens = (0.62 + 0.5 * b + 0.22 * s1 + 0.12 * c) * edge * mix(1.0, 0.76, L) + (vI - 1.0) * 0.8;
  float a = smoothstep(0.42, 0.62, dens) * 0.98;
  float l = clamp(0.02 + 0.95 * s1 + 0.5 * s2 + 0.6 * (c - 0.5) + 0.5 * (b - 0.5), 0.0, 1.0), g = dot(uLit, vec3(0.34)) * mix(1.0, 0.82, L);
  // seen through the whiteout it is a darker moving shape in the white, no more
  float ff = 1.0 - exp(-uFog * uFog * vD * vD);
  gl_FragColor = vec4(mix(mix(vec3(0.6, 0.67, 0.82), vec3(1.2, 1.2, 1.22), l * l) * g, vec3(0.95, 0.97, 1.0), ff) * a, a);
}`;

// The whiteout's body: two shells of blowing snow that travel with the camera, nine and eighteen metres out. They are
// drawn from the inside and tested against depth, so the car's own nose is in front of them and everything further off is
// behind them; the pattern on them is fixed in the world and driven by the wind, so it streams past and does not ride
// along on the screen. Fog alone thins out close to the eye; this is what makes it something you are inside.
export const VEIL_VERT = `varying vec3 vW; varying float vUp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUp = normalize(position).y; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const VEIL_FRAG = `precision highp float; uniform sampler2D uNoise; uniform float uTime, uA; uniform vec3 uWind; varying vec3 vW; varying float vUp;
void main() {
  vec3 q = vW - uWind * uTime;
  float n = texture2D(uNoise, q.xz * 0.019 + q.y * 0.013).r * 0.62 + texture2D(uNoise, q.zy * 0.051 + q.x * 0.029 + 0.37).r * 0.38;
  // thinner looking up than looking along the road, so the avalanche can be made out through it
  float a = uA * (0.55 + 0.45 * smoothstep(0.25, 0.7, n)) * mix(1.0, 0.35, smoothstep(0.15, 0.7, vUp));
  gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * a, a);
}`;

// Inside the avalanche the air itself is snow, and you are meant to have trouble seeing: the world's fog goes white and
// closes in to a few car lengths, a blizzard blows across, and the snow that was already falling comes thicker and bigger. Both are put back exactly as they were when it has passed.
export const WHITE_C = new Color(0.95, 0.97, 1);
export const DUSK_C = new Color(0.4, 0.47, 0.6),
  TMP_C = new Color();
export function whiteout(S, sh, w, sn = w, shade = 0) {
  // (`w`: the fog, far off and round the eye. `sn`: the flakes in the air, which the avalanche lets outlast the fog; the same
  //  unless given. `shade`: how far the place is shut off from the sky, 0 to 1: under the avalanche's roof it is in the snow's
  //  shadow, and the owner asked for exactly that, 14 December: "the avalance darkens the tunnel". The sun's light all but
  //  goes, the sky's is more than halved, and the snow in the air is the colour of snow in shade, a blue grey, not white.
  //  What gives its own light is untouched, so lamps and lit things stand out, and the car's lamp shows as a beam in the snow
  //  (render/PostFX.js `air`).)
  // (It was too much of all of it: visibility was a car length or two. The fog is now about half as thick, so there are forty
  // metres to see by. After dark it is not white either: snow in the air at night is the colour of the night, and white fog
  // all round the car looked floodlit from nowhere, behind the lamps as much as in front of them. The veil across the
  // screen, the blizzard and the falling snow are all thinned to match; and Game dips the headlamps by `S.whiteout`, because
  // full beams into this are a wall of glare.)
  // (THE OWNER'S WHITEOUT IS BACK, 14 December. With a still of his old build beside the current one: "the current.. feels ..
  //  different", "like I can see further", "and there is less snow". The cause is the note above: by day everything below is
  //  at the old build's strength again (white fog, +0.06, the veil, blizzard and falling snow at full). After dark it is as
  //  the note above left it; Frostbite, the only circuit with a whiteout, is not a night circuit.)
  const night = !!(S.gfx && S.gfx.preset && S.gfx.preset.night),
    thin = night ? 0.42 : 1;
  S.whiteout = Math.max(0, Math.min(1, w));
  const fog = S.gfx && S.gfx.scene && S.gfx.scene.fog;
  if (fog && fog.density !== undefined) {
    if (w > 0 && !sh.fog0) sh.fog0 = { c: fog.color.clone(), d: fog.density };
    if (sh.fog0) {
      if (w <= 0) {
        fog.color.copy(sh.fog0.c);
        fog.density = sh.fog0.d;
        sh.fog0 = null;
      } else {
        // (snow in shade: about half as bright as in the open, and bluer. Settled by eye on the owner's card, 15 December.)
        TMP_C.setRGB(WHITE_C.r * (1 - 0.5 * shade), WHITE_C.g * (1 - 0.44 * shade), WHITE_C.b * (1 - 0.34 * shade));
        fog.color.copy(sh.fog0.c).lerp(night ? DUSK_C : TMP_C, Math.min(1, w * 1.5));
        fog.density = sh.fog0.d + (night ? 0.032 : 0.06) * w;
      }
    }
  }
  // (the roof takes a good deal less of it than the road does: it has to stay a shape you can just make out, moving, overhead)
  if (sh.sheet) sh.sheet.material.uniforms.uFog.value = w > 0 ? 0.03 * w : 0;
  // (the snow round the eye: it was two shells of haze drawn round the camera, which left a hard ring where each met the road;
  //  it is now laid over the picture by depth, beginning at the eye: render/PostFX.js `air`)
  if (S.gfx && S.gfx.air) {
    const A = S.gfx.air;
    A.k = Math.max(0, Math.min(1, w)) * 0.6 * thin;
    A.len = 12;
    if (fog && w > 0) A.col.copy(fog.color);
    if (S.gfx.setShade) S.gfx.setShade(1 - 0.9 * shade, 1 - 0.55 * shade);
  }
  for (const [p, a] of sh.bliz || []) {
    p.visible = sn > 0.004 && !S.covered;
    p.material.uniforms.uAlpha.value = a * Math.min(1, sn * 1.4) * Math.min(1, thin + 0.2);
  }
  for (const p of S.weather || []) {
    const u = p.material && p.material.uniforms;
    if (!u || !u.uAlpha || !u.uSize || p.userData.own) continue;
    const b = p.userData.base || (p.userData.base = { a: u.uAlpha.value, s: u.uSize.value });
    u.uAlpha.value = b.a * (1 + (night ? 0.8 : 1.3) * sn);
    u.uSize.value = b.s * (1 + (night ? 0.7 : 1.0) * sn);
  }
}
