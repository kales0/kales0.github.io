// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── High orbit, the battle fleet: the Broadside ─────────────────────────────────────────────────────────────────────
// The battleship's deck guns stop keeping their own time when a car comes aboard: each turret holds its fire until the car
// is almost level with it and then lets go, so the whole broadside rolls down the deck with the player in the middle of
// it. The guns, their bolts and their muzzles are the scenery's (Broadside.js); this is the timing, the blast and the noise.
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
  reach: 560,
  setup(S) {
    const t = S.track,
      f = featureOf(t, 'Gun Deck');
    if (!f || !S.guns || !S._fire) return null;
    // (round 13, DRE-H10: the deck guns used to be taken three at a time straight down the whole list, casemates first, so a
    //  "turret" was two barrels of one gunhouse and one of the next, and the dust went down between them at the road's edge.
    //  A turret's three barrels are the three main-battery guns pushed one after another by Broadside.js `_guns` (size 1.2,
    //  period 4.6, the middle one on the turret's own line); the turret stands 33 m (x 1.15) back down that line and 8 m below.)
    const main = S.guns.filter((g) => !g.far && g.size === 1.2 && g.period === 4.6),
      tur = [];
    for (let i = 0; i + 2 < main.length; i += 3) {
      const g3 = main.slice(i, i + 3),
        mid = g3[1],
        house = mid.p
          .clone()
          .addScaledVector(UP, -8)
          .addScaledVector(mid.d, -33 * 1.15);
      let bu = f.u0,
        bd = 1e18;
      for (let u = Math.floor(f.u0) - 60; u < f.u1 + 60; u++) {
        const k = u * 3,
          d = (t.pos[k] - house.x) ** 2 + (t.pos[k + 2] - house.z) ** 2;
        if (d < bd) {
          bd = d;
          bu = u;
        }
      }
      tur.push({ g: g3, u: bu, fired: false, house });
    }
    return tur.length ? { u: (f.u0 + f.u1) / 2, f, tur } : null;
  },
  sleep(sh) {
    for (const q of sh.tur) {
      q.fired = false;
      for (const g of q.g) g.hold = false;
    }
  },
  tick(S, sh, fx, dt, P) {
    const on = P.ahead(sh.f.u0) < 170 && P.ahead(sh.f.u1) > -40;
    for (const q of sh.tur) {
      for (const g of q.g) g.hold = on;
      if (!on) {
        q.fired = false;
        continue;
      }
      const eta = P.eta(q.u);
      // (the muzzles are thirty metres up the deck from the turret: fired a fifth of a second early, the blast is abeam as the car arrives)
      if (q.fired || eta > 0.2 || eta < -0.6) continue;
      q.fired = true;
      const cam = P.cam || P.pos;
      for (const g of q.g) {
        // (round 12, DRE-3: the gun's own flash is capped by how far it is from the eye, so it is told the distance; and the
        //  muzzle flash here is a short soft burst capped the same way, no longer a flat disc growing to 30 m: fired abeam of
        //  the car that disc was the white-hot blob filling the left of the screen)
        const dist = cam ? cam.distanceTo(g.p) : 1e9,
          cap = (v) => Math.min(v, dist * 0.05);
        S._fire(g, false, dist);
        const p = g.p,
          d = g.d;
        fx.emit(FLASH, PUFF, p.x + d.x * 4, p.y + d.y * 4, p.z + d.z * 4, d.x * 26, d.y * 26, d.z * 26, 0.14, cap(3.5), cap(9), 0, 1.1);
        for (let k = 0; k < 9; k++) {
          const a = rnd(2, 14),
            v = rnd(40, 120);
          fx.emit(
            k % 3 ? FIRE : CORE,
            PUFF,
            p.x + d.x * a,
            p.y + d.y * a,
            p.z + d.z * a,
            d.x * v + rnd(-14, 14),
            d.y * v + rnd(-10, 14),
            d.z * v + rnd(-14, 14),
            rnd(0.3, 0.7),
            rnd(2.4, 4),
            rnd(7, 12),
            0,
            3,
          );
        }
        for (let k = 0; k < 8; k++)
          fx.emit(
            EMBER,
            STREAK,
            p.x,
            p.y,
            p.z,
            d.x * rnd(60, 160) + rnd(-30, 30),
            d.y * rnd(60, 160) + rnd(-20, 30),
            d.z * rnd(60, 160) + rnd(-30, 30),
            rnd(0.4, 0.9),
            rnd(0.14, 0.3),
            0.05,
            -6,
            1.2,
            0.03,
          );
        // (round 13, DRE-H5: the heat used to be a RING, a thin hard-edged pink hoop hanging round every flash. Now soft: a few
        //  dim heat puffs strung out down the line of fire, swelling and gone in under a second, with no edge to any of them.)
        for (let k = 0; k < 3; k++) {
          const a = 5 + k * 7;
          fx.emit(
            HEAT,
            PUFF,
            p.x + d.x * a,
            p.y + d.y * a,
            p.z + d.z * a,
            d.x * (30 - k * 6),
            d.y * (30 - k * 6),
            d.z * (30 - k * 6),
            0.5 + k * 0.15,
            cap(3 + k),
            cap(10 + k * 4),
            0,
            1.6,
          );
        }
      }
      // the deck jumps: dust kicks up off the plate all round the gunhouse and rolls outward. (Round 12 put it at the road point
      // nearest the turret, under the car, DRE-1; then 24 m off the road between the rows, DRE-H10. It is at the turret's own
      // foot now: `house`, found from its barrels. Puffs only, no ring: a ring is a hard-edged hoop, DRE-H5.)
      const b = q.house; // (the puffs ride 4 m up: lower, the plate cut their soft bottoms off in a hard line)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283 + rnd(-0.2, 0.2),
          r = rnd(9, 13);
        fx.emit(
          MIST,
          PUFF,
          b.x + Math.cos(a) * r,
          b.y + 4,
          b.z + Math.sin(a) * r,
          Math.cos(a) * rnd(7, 16),
          rnd(1.5, 4),
          Math.sin(a) * rnd(7, 16),
          rnd(0.9, 1.5),
          rnd(2.5, 3.5),
          rnd(6, 8),
          0,
          1.2,
        );
      }
      const m = q.g[1].p;
      S.booms.push({ x: m.x, y: m.y, z: m.z, size: 1.4, big: 1 });
    }
  },
};
