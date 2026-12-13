// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Boreas in the break-up: the Breach ──────────────────────────────────────────────────────────────────────────────
// Breach Bay is two hops over open water, and the water is not empty. As a car comes up each ramp a leviathan comes out
// of the sea beside the gap, goes over it ahead of the car, rolling, and is back in the water on the other side as the
// car goes through what it threw up. A hundred metres of animal (world/Beasts.js), one for each hop.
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
  SHEET_VERT,
  SNOW,
  STREAK,
  TMP_C,
  UP,
  V,
  V2,
  V3,
  VEIL,
  VEIL_FRAG,
  VEIL_VERT,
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

export const show = {
  reach: 640,
  setup(S) {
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
        g = new Geo();
      leviathan(s, g);
      const grp = new Group();
      grp.add(new Mesh(s.build(), S.propMat), new Mesh(g.build(), S.glowMat));
      grp.scale.setScalar(sc);
      grp.visible = false;
      S.group.add(grp);
      items.push({ u, c: new Vector3(m.p.x + fw.x * 16, 0, m.p.z + fw.z * 16), X, top: m.p.y + 42, grp, sc, T: -1, wet: false });
    }
    if (!items.length) return null;
    return { u: Math.round((items[0].u + items[items.length - 1].u) / 2), items };
  },
  sleep(sh) {
    for (const it of sh.items) {
      it.T = -1;
      it.wet = false;
      it.grp.visible = false;
    }
  },
  tick(S, sh, fx, dt, P) {
    for (const it of sh.items) {
      if (it.T < 0) {
        if (it.T > -1.5) {
          const e = P.eta(it.u);
          if (e < 3.0 && e > 1.0) it.T = 0;
        }
        continue;
      }
      const T = (it.T += dt),
        k = T / 3.5,
        o = it.grp;
      if (k >= 1) {
        it.T = -2;
        o.visible = false;
        continue;
      }
      const x = (k - 0.5) * 132,
        y = -30 + (it.top + 30) * Math.sin(k * Math.PI),
        px = it.c.x + it.X.x * x,
        pz = it.c.z + it.X.z * x;
      o.visible = true;
      o.position.set(px, y, pz);
      o.rotation.set(0, Math.atan2(it.X.x, it.X.z), 0);
      o.rotateX(-(0.5 - k) * 2.0);
      o.rotateZ(k * 2.6);
      const out = y > -6;
      if (out !== it.wet) {
        // through the surface, going up or coming down: the sea goes up after it
        it.wet = out;
        const big = out ? 1 : 1.6;
        for (let i = 0; i < 90 * big; i++) {
          const a = rnd(0, 6.283),
            v = rnd(4, 30) * big;
          fx.emit(
            FOAM,
            PUFF,
            px + Math.cos(a) * rnd(0, 14),
            1,
            pz + Math.sin(a) * rnd(0, 14),
            Math.cos(a) * v,
            rnd(14, 46) * big,
            Math.sin(a) * v,
            rnd(1.2, 2.6),
            rnd(2, 4),
            rnd(7, 14),
            26,
            0.7,
          );
        }
        for (let i = 0; i < 110 * big; i++) {
          const a = rnd(0, 6.283),
            v = rnd(6, 40) * big;
          fx.emit(DROP, STREAK, px, 2, pz, Math.cos(a) * v, rnd(24, 64) * big, Math.sin(a) * v, rnd(1.4, 2.8), rnd(0.2, 0.5), 0.1, 30, 0.35, 0.05);
        }
        for (let i = 0; i < 10 * big; i++)
          fx.emit(MIST, CLOUD, px + rnd(-16, 16), rnd(4, 14), pz + rnd(-16, 16), rnd(-5, 5), rnd(3, 9), rnd(-5, 5), rnd(2.4, 4.4), 16, 40, 0, 0.5);
        S.booms.push({ x: px, y: 0, z: pz, size: out ? 0.6 : 1.1 });
      }
      // in the air it sheds the sea it brought with it
      if (out) {
        let n = due(it, 'w', 150, dt);
        while (n--) {
          const d = rnd(-44, 44) * it.sc;
          fx.emit(
            n % 3 ? DROP : FOAM,
            n % 3 ? STREAK : PUFF,
            px + it.X.x * d + rnd(-5, 5),
            y + rnd(-5, 4),
            pz + it.X.z * d + rnd(-5, 5),
            rnd(-3, 3),
            rnd(-6, 4),
            rnd(-3, 3),
            rnd(0.8, 1.6),
            n % 3 ? 0.22 : 1.4,
            n % 3 ? 0.08 : 3.4,
            26,
            0.3,
            0.05,
          );
        }
      }
    }
  },
};
