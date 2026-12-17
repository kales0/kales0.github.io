// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Boreas in the break-up: the Breach ──────────────────────────────────────────────────────────────────────────────
// Breach Bay is two hops over open water, and the water is not empty. As a car comes up to each ramp a leviathan BREACHES beside the
// gap: out of the sea steep, its flippers spread like wings, rolling over at the top with its head over the gap, and it comes down
// on its side and back across the water the car is about to jump, so the car goes through the crash. A hundred metres of animal
// (world/Beasts.js), one for each hop, bent in the vertex shader (`LIFE.levbreach`, scenery/WakeLife.js).
// FROM REFERENCE (the owner's rule, 14 December: animals from footage, frame by frame): "Best Breaching Humpback Whale Footage from
// Maui 2025" (Domenic Biagini), 98.4-104.2 s stepped at a quarter second (issues/reports/a4-wake.md): the head out at about 75 deg;
// the flippers come off its sides and spread wide as it rises, two thirds and more of it out; held near 60 deg at the top, the
// body a little hollowed, ROLLING about its length all the while; falling over on to its side and back, the pitch through 45 deg
// and 30; level, head end in first; the crash runs from the head along the body and stands as a wall of white water two body
// lengths wide for a second and a half. Out to under: 3.5 s for a whale of 14 m; here 3.5 s too (the show has the car coming), and
// the crash 1.1 s more.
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
import { Geo } from '../Geo.js';
import { leviathan } from '../Beasts.js';
import { BREACH, levLife } from '../scenery/WakeLife.js';
import { waterMaterial, fallMaterial, waterEnv } from '../../render/Water.js';
import { TrackFrame, featureOf } from '../../track/Track.js';
import {
  C,
  CLOUD,
  COOL,
  CORE,
  DISC,
  DROP,
  DUSK_C,
  EMBER,
  F,
  FIRE,
  FLASH,
  FOAM,
  FX_FRAG,
  FX_VERT,
  Fx,
  GLINT,
  HEAT,
  M,
  MIST,
  POWDER,
  PUFF,
  Q,
  RING,
  ROWS,
  S1,
  SHEET_FRAG,
  SNOW,
  STREAK,
  TMP_C,
  UP,
  V,
  V2,
  V3,
  VEIL,
  WARP,
  WHITE,
  WHITE_C,
  due,
  frame,
  hex,
  mix3,
  noise,
  ramp,
  rnd,
  sat,
  smooth,
  tubeGeo,
  whiteout,
} from '../ShowTools.js';

// THE BREACH, beat by beat, against k (0: the head breaks the water; KL: level on the water; 1: the crash done and the body under).
// Each row: [k, value]; the values between are a smooth curve through them (Hermite, the slopes from the neighbours).
const KL = 0.76,
  D = 4.6, // (seconds from the head out to the crash done)
  KEYS = {
    pitch: [
      [0, 1.25],
      [0.2, 1.17],
      [0.36, 1.06],
      [0.55, 0.62],
      [0.68, 0.28],
      [KL, 0.08],
      [1, -0.12],
    ],
    roll: [
      [0, 0],
      [0.2, 0.22],
      [0.4, 0.75],
      [0.6, 1.55],
      [KL, 2.2],
      [1, 2.45],
    ],
    bend: [
      [0, 0.05],
      [0.3, 0.16],
      [0.45, 0.24],
      [0.62, 0.1],
      [KL, -0.12],
      [0.86, 0.04],
      [1, 0],
    ],
    stock: [
      [0, -0.32],
      [0.14, 0.12],
      [0.3, 0.04],
      [0.55, 0.06],
      [0.7, 0.22],
      [0.82, -0.12],
      [1, 0],
    ],
    fluke: [
      [0, 0.45],
      [0.12, -0.3],
      [0.3, 0.05],
      [0.6, 0.1],
      [0.72, 0.32],
      [0.84, -0.2],
      [1, 0],
    ],
    flip: [
      [0, -0.35],
      [0.12, 0.55],
      [0.3, 1.12],
      [0.55, 1.18],
      [KL, 0.85],
      [0.9, 0.45],
      [1, 0.3],
    ],
    sweep: [
      [0, -0.1],
      [0.14, 0.4],
      [0.3, 0.75],
      [0.6, 0.7],
      [KL, 0.35],
      [1, 0.1],
    ],
  };
function key(K, k) {
  if (k <= K[0][0]) return K[0][1];
  const n = K.length;
  if (k >= K[n - 1][0]) return K[n - 1][1];
  let i = 0;
  while (K[i + 1][0] < k) i++;
  const [x0, y0] = K[i],
    [x1, y1] = K[i + 1],
    h = x1 - x0,
    sl = (j) => (j <= 0 || j >= n - 1 ? 0 : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0])),
    t = (k - x0) / h,
    t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * sl(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * sl(i + 1);
}
// where its middle is (model z 0), along the line across the gap (x) and up (y), in its own size (sc 1): out of the sea beside the
// gap, up and over, down across the water the car jumps
const KP = 0.36,
  X0 = -40,
  XL = 20,
  Y0 = -32,
  YT = 48; // (the middle's height at the top: the flukes just clear of the water, the body well over the road's line where the car
//  crosses it: the road is 32 m over the water at Breach I)
function mid(k, out) {
  out.x = k < KL ? X0 + (XL - X0) * (k / KL) * (1.15 - 0.15 * (k / KL)) : XL + (k - KL) * 14;
  if (k < KP) out.y = Y0 + (YT - Y0) * Math.sin((k / KP) * Math.PI * 0.5);
  else if (k < KL) out.y = YT - (YT + 1) * ((k - KP) / (KL - KP)) ** 2;
  else {
    const t = (k - KL) / (1 - KL);
    out.y = -1 - 14 * t * t * (3 - 2 * t);
  }
  return out;
}
const _m = { x: 0, y: 0 },
  _v = new Vector3();

export const show = {
  reach: 640,
  setup(S) {
    levLife(); // (the breach's bend, `levbreach`: scenery/WakeLife.js)
    const t = S.track,
      items = [];
    for (const [name, sd, sc] of [
      ['Breach I', -1, 1],
      ['Breach II', 1, 0.82],
    ]) {
      const f = featureOf(t, name);
      if (!f) continue;
      const u = Math.round((f.u0 + f.u1) / 2),
        m = frame(t, u),
        X = new Vector3(m.r.x, 0, m.r.z).normalize().multiplyScalar(sd),
        fw = new Vector3(m.t.x, 0, m.t.z).normalize();
      const s = new Geo(),
        g = new Geo(),
        n = items.length;
      leviathan(s, g);
      // (its own pair of materials: the bend is set by uniforms, one set for each animal, `BREACH` in scenery/WakeLife.js)
      const life = S._lifeMat ? (gl) => S._lifeMat('levbreach:' + n, gl) : (gl) => (gl ? S.glowMat : S.propMat);
      const grp = new Group(),
        body = new Mesh(s.build(), life(false));
      body.frustumCulled = false; // (bent in the shader: its own bounds no longer hold)
      const lights = new Mesh(g.build(), life(true));
      lights.frustumCulled = false;
      grp.add(body, lights);
      grp.scale.setScalar(sc);
      grp.visible = false;
      S.group.add(grp);
      items.push({ u, c: new Vector3(m.p.x + fw.x * 16, 0, m.p.z + fw.z * 16), X, grp, sc, T: -1, U: BREACH[n], rs: n % 2 ? -1 : 1, out: false, crash: false });
    }
    if (!items.length) return null;
    return { u: Math.round((items[0].u + items[items.length - 1].u) / 2), items };
  },
  sleep(sh) {
    for (const it of sh.items) {
      it.T = -1;
      it.out = false;
      it.crash = false;
      it.grp.visible = false;
    }
  },
  tick(S, sh, fx, dt, P) {
    for (const it of sh.items) {
      if (it.T < 0) {
        // (it is level on the water 3.5 s after its head breaks, and the car is to come through the crash: so it goes when the car
        //  is 3.4 to 4.6 s out)
        if (it.T > -1.5) {
          const e = P.eta(it.u);
          if (e < D && e > 3.4) it.T = 0;
        }
        continue;
      }
      const T = (it.T += dt),
        k = T / D,
        o = it.grp,
        sc = it.sc;
      if (k >= 1) {
        it.T = -2;
        o.visible = false;
        continue;
      }
      mid(k, _m);
      const px = it.c.x + it.X.x * _m.x * sc,
        pz = it.c.z + it.X.z * _m.x * sc,
        y = _m.y * sc;
      o.visible = true;
      o.position.set(px, y, pz);
      o.rotation.set(0, Math.atan2(it.X.x, it.X.z), 0);
      o.rotateX(-key(KEYS.pitch, k));
      o.rotateZ(key(KEYS.roll, k) * it.rs);
      o.updateMatrixWorld();
      it.U.b.value.set(key(KEYS.bend, k), key(KEYS.stock, k), key(KEYS.fluke, k), 0);
      it.U.f.value.set(key(KEYS.flip, k), key(KEYS.sweep, k), 0, 0);
      // a point of the animal (its own units, nose +Z) in the world, as near as its bend matters for spray
      const at = (x, yy, z) => _v.set(x, yy, z).applyMatrix4(o.matrixWorld);
      // OUT: the sea parts round the head as it comes up, and white water boils round the body where it leaves the sea
      if (!it.out) {
        it.out = true;
        at(0, 2, 30);
        for (let i = 0; i < 70; i++) {
          const a = rnd(0, 6.283),
            v = rnd(4, 22);
          fx.emit(
            FOAM,
            PUFF,
            _v.x + Math.cos(a) * rnd(0, 9),
            1,
            _v.z + Math.sin(a) * rnd(0, 9),
            Math.cos(a) * v,
            rnd(10, 34),
            Math.sin(a) * v,
            rnd(1.2, 2.4),
            rnd(2, 4),
            rnd(7, 13),
            26,
            0.7,
          );
        }
        for (let i = 0; i < 80; i++) {
          const a = rnd(0, 6.283),
            v = rnd(6, 30);
          fx.emit(DROP, STREAK, _v.x, 2, _v.z, Math.cos(a) * v, rnd(20, 50), Math.sin(a) * v, rnd(1.2, 2.4), rnd(0.2, 0.45), 0.1, 30, 0.35, 0.05);
        }
        S.booms.push({ x: _v.x, y: 0, z: _v.z, size: 0.6 });
      }
      if (k < KL) {
        // where the spine crosses the water as it slides out, and then where the tail leaves it: foam thrown up there
        let n = due(it, 'w', k < 0.45 ? 90 : 30, dt);
        while (n--) {
          const z = rnd(-52, 30);
          at(rnd(-5, 5), 0, z);
          if (Math.abs(_v.y) > 6 * sc) continue;
          fx.emit(FOAM, PUFF, _v.x + rnd(-4, 4), 0.8, _v.z + rnd(-4, 4), rnd(-6, 6), rnd(6, 22), rnd(-6, 6), rnd(1, 2), rnd(2, 4), rnd(6, 11), 26, 0.6);
        }
        // and in the air it sheds the sea it brought with it, off the body and off the trailing edges of the flippers and flukes
        let m = due(it, 'a', 170, dt);
        while (m--) {
          const r = Math.random();
          if (r < 0.6) at(rnd(-5, 5), rnd(-5, 3), rnd(-50, 30));
          else if (r < 0.85) at(rnd(-1, 1) * 15 * (0.6 + 0.4 * key(KEYS.flip, k)), rnd(-6, -3), rnd(0, 8));
          else at(rnd(-18, 18), 0, -52);
          if (_v.y < 1) continue;
          fx.emit(
            m % 3 ? DROP : FOAM,
            m % 3 ? STREAK : PUFF,
            _v.x,
            _v.y,
            _v.z,
            rnd(-3, 3),
            rnd(-6, 2),
            rnd(-3, 3),
            rnd(0.8, 1.6),
            m % 3 ? 0.24 : 1.6,
            m % 3 ? 0.08 : 3.8,
            26,
            0.3,
            0.05,
          );
        }
      } else if (!it.crash) {
        // THE CRASH: from the head along the body to the flukes, a wall of white water two body lengths wide and more than one high
        it.crash = true;
        for (let j = 0; j <= 10; j++) {
          const z = 34 - j * 8.6,
            dl = j * 0.035; // (the head end in first: the crash runs back along it)
          at(0, 0, z);
          const cx = _v.x,
            cz = _v.z;
          for (let i = 0; i < 26; i++) {
            const a = rnd(0, 6.283),
              v = rnd(4, 26);
            fx.emit(
              FOAM,
              PUFF,
              cx + Math.cos(a) * rnd(0, 10),
              1,
              cz + Math.sin(a) * rnd(0, 10),
              Math.cos(a) * v,
              rnd(18, 58),
              Math.sin(a) * v,
              rnd(1.6, 3.0),
              rnd(3, 5),
              rnd(10, 18),
              26,
              0.7,
              0,
              dl + rnd(0, 0.12),
            );
          }
          for (let i = 0; i < 24; i++) {
            const a = rnd(0, 6.283),
              v = rnd(8, 44);
            fx.emit(DROP, STREAK, cx, 2, cz, Math.cos(a) * v, rnd(26, 70), Math.sin(a) * v, rnd(1.6, 3.0), rnd(0.25, 0.55), 0.1, 30, 0.35, 0.05, dl);
          }
          for (let i = 0; i < 3; i++)
            fx.emit(MIST, CLOUD, cx + rnd(-14, 14), rnd(4, 16), cz + rnd(-14, 14), rnd(-5, 5), rnd(3, 9), rnd(-5, 5), rnd(2.6, 4.6), 18, 44, 0, 0.5, 0, dl);
        }
        at(0, 0, -8);
        S.booms.push({ x: _v.x, y: 0, z: _v.z, size: 1.2 });
      }
    }
  },
};
