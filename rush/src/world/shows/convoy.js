// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── High orbit: Convoy Departure ────────────────────────────────────────────────────────────────────────────────────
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
import { convoyShip, BELLS } from '../props/convoyship.js';
import { plumes } from '../../render/Plume.js';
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

/**
 * A soft shock front: glowing puffs round a circle across the axis t, at `along` metres down it from b, starting r0 from the
 * axis and thrown outward at v (slowed by drag, so they spread and stop), growing from s0 to s1 over `life`. In place of a RING,
 * which is a thin hard-edged hoop. As many puffs as it takes for them to overlap by half all the way round at the end, and each
 * thrown a little faster or slower than the next, so it is one ragged soft torus of light, never a string of beads.
 */
function softRing(fx, row, b, t, along, r0, v, life, s0, s1, delay) {
  const ux = Math.abs(t.y) > 0.9 ? 1 : 0,
    u = new Vector3(ux, 1 - ux, 0).cross(t).normalize(),
    w = new Vector3().crossVectors(t, u),
    D = 1.4,
    R = r0 + (v * (1 - Math.exp(-D * life))) / D,
    n = Math.min(44, Math.max(10, Math.round((6.283 * R) / (0.5 * s1))));
  const cx = b.x + t.x * along,
    cy = b.y + t.y * along,
    cz = b.z + t.z * along;
  for (let k = 0; k < n; k++) {
    const a = ((k + rnd(-0.4, 0.4)) / n) * 6.283,
      c = Math.cos(a),
      sn = Math.sin(a),
      rx = u.x * c + w.x * sn,
      ry = u.y * c + w.y * sn,
      rz = u.z * c + w.z * sn,
      vv = v * rnd(0.7, 1.2),
      r = r0 * rnd(0.6, 1.2),
      sl = rnd(-0.06, 0.06) * v;
    fx.emit(
      row,
      PUFF,
      cx + rx * r,
      cy + ry * r,
      cz + rz * r,
      rx * vv + t.x * sl,
      ry * vv + t.y * sl,
      rz * vv + t.z * sl,
      life * rnd(0.85, 1.1),
      s0,
      s1 * rnd(0.8, 1.2),
      0,
      D,
      0,
      delay,
    );
  }
}

export const show = {
  reach: 460,
  setup(S) {
    const t = S.track,
      f = featureOf(t, 'Solar Sweep');
    if (!f) return null;
    // A LONG-HAUL FREIGHTER, built in src/world/props/convoyship.js: spine and keel truss, racks of corrugated containers with
    // their doors and clamps, a plated nose, the drive module with its bridge, radiators and three gimballed engines whose
    // throats glow under the clip. What comes out of her engines is the game's exhaust (render/Plume.js), hung on each ship:
    // idling while she holds station (that is what holds her there, and why she hovers), building as she lights up to jump.
    // (Was a box hull with plain cargo boxes and three flat discs of glow wider than the nozzles, clipped to white: from the
    //  road, "a row of white-hot balls" and "a convoy of plain coloured boxes".)
    const SHIP = convoyShip(),
      solid = SHIP.solid,
      glow = SHIP.glow,
      SC = 2,
      ships = [],
      grp = new Group(),
      uT = { value: 0 },
      PL_LEN = 26; // the plume at full drive, in her own units (52 m drawn)
    // WHERE SHE HOLDS STATION: clear of the road (as before) and now also clear of the props of the world (a girder cube of the
    // Gravity Lattice stood through one of them) and of the ship before her. A ship is a capsule along her heading: 104 m aft
    // of her middle to 100 forward, and the 30 m she creeps forward as she lights up; 24 m round its axis (her hull: her radiators
    // reach 31 m, but only aft).
    const near = [];
    {
      const bb = S.sc && S.sc.batches;
      if (bb)
        for (const b of bb.values()) {
          const P = S.props[b.prop],
            g0 = P && P.solid;
          if (!g0) continue;
          if (!g0.boundingSphere) g0.computeBoundingSphere();
          const r0 = g0.boundingSphere.radius + g0.boundingSphere.center.length(),
            m = b.mats;
          for (let j = 0; j + 15 < m.length; j += 16) {
            const sc = Math.sqrt(
                Math.max(
                  m[j] ** 2 + m[j + 1] ** 2 + m[j + 2] ** 2,
                  m[j + 4] ** 2 + m[j + 5] ** 2 + m[j + 6] ** 2,
                  m[j + 8] ** 2 + m[j + 9] ** 2 + m[j + 10] ** 2,
                ),
              ),
              R = r0 * sc;
            // (the very big things are hollow or far: their sphere says nothing about where they are solid)
            if (R > 150) continue;
            near.push(m[j + 12], m[j + 13], m[j + 14], R);
          }
        }
    }
    const A = new Vector3(),
      B = new Vector3(),
      Pq = new Vector3();
    const segDist = (p, a, b) => {
      B.subVectors(b, a);
      const t = Math.max(0, Math.min(1, Pq.subVectors(p, a).dot(B) / B.lengthSq()));
      return Pq.copy(a).addScaledVector(B, t).distanceTo(p);
    };
    const clear = (p, dir) => {
      A.copy(p).addScaledVector(dir, -104 - 8);
      const a = A.clone(),
        b = p.clone().addScaledVector(dir, 130 + 8);
      for (let i = 0; i < near.length; i += 4) {
        Pq.set(near[i], near[i + 1], near[i + 2]);
        if (Math.abs(Pq.x - p.x) > 400 || Math.abs(Pq.z - p.z) > 400) continue;
        if (segDist(Pq.clone(), a, b) < near[i + 3] * 0.75 + 24) return false; // (a sphere round a prop is generous: three quarters of it)
      }
      for (const o of ships)
        for (let q = -1; q <= 1; q += 0.5) {
          const e = o.home.clone().addScaledVector(o.dir, q * 110);
          if (segDist(e, a, b) < 70) return false;
        }
      return true;
    };
    // (six of them, slots 1-6 of the seven along the sweep: the first slot's road is banked over, and six is the budget)
    for (let k = 1; k < 7; k++) {
      const u = Math.round(f.u0 - 34 + k * ((f.u1 - f.u0 + 130) / 6)),
        fr = frame(t, u),
        dir = new Vector3(fr.t.x, fr.t.y * 0.4, fr.t.z).normalize(),
        ref = UP, // (a ship holding station is level, whatever the road below her does)
        up = new Vector3().copy(ref).addScaledVector(dir, -dir.dot(ref)).normalize(),
        rt = new Vector3().crossVectors(up, dir);
      let home = null;
      const tries = [[k % 2 ? 1 : -1, 66 + (k % 3) * 26, 14 + ((k * 7) % 5) * 9]];
      for (const lat of [80, 110, 140, 170, 200, 240])
        for (const h of [22, 44, 60, 30, 75]) for (const sd of k % 2 ? [1, -1] : [-1, 1]) tries.push([sd, lat, h]);
      for (const [sd, lat, h] of tries) {
        const p = fr.p
          .clone()
          .addScaledVector(rt, sd * (fr.hw + lat))
          .addScaledVector(up, h);
        if (!S.roadNear(p.x, p.y - 44, p.y + 44, p.z, 92) && clear(p, dir)) {
          home = p;
          break;
        }
      }
      if (!home) continue;
      const o = new Group();
      const pl = shipPlumes(SHIP.nozzles, uT, PL_LEN);
      o.add(new Mesh(solid, S.propMat), new Mesh(glow, S.glowMat), pl);
      // (her hull and lights are culled by her bounds: from the road most of the six are beside or behind the camera; the
      //  exhaust is drawn always, as Plume.js wants, and is cheap)
      o.children.forEach((m) => {
        m.frustumCulled = m !== pl;
        m.castShadow = false;
      });
      o.quaternion.setFromRotationMatrix(M.makeBasis(rt, up, dir));
      grp.add(o);
      ships.push({ u, home, dir, up, rt, road: fr.p.clone().addScaledVector(fr.n, 0.5), nrm: fr.n.clone(), o, pl, plF: -1, state: 0, T: 0, k });
    }
    grp.visible = false;
    S.group.add(grp);
    return ships.length ? { u: (f.u0 + f.u1) / 2 + 20, ships, grp, time: 0, SC, uT, nz: SHIP.nozzles, PL_LEN } : null;
  },
  sleep(sh) {
    sh.grp.visible = false;
    for (const s of sh.ships) s.state = 0;
  },
  tick(S, sh, fx, dt, P) {
    sh.grp.visible = true;
    sh.time += dt;
    sh.uT.value = sh.time;
    const SC = sh.SC,
      CH = 1.5;
    // the drives: idling while she holds (short, faint: what keeps her there), building as she lights, full as she jumps
    const drive = (s, gain, len) => {
      s.pl.material.uniforms.uGain.value = gain;
      if (Math.abs(len - s.plF) > 0.02) {
        s.plF = len;
        aimPlumes(s.pl, sh.nz, sh.PL_LEN * len);
      }
    };
    for (const s of sh.ships) {
      const d = P.ahead(s.u),
        h = s.home,
        t = s.dir,
        o = s.o;
      if (s.state === 0) {
        o.visible = true;
        o.scale.setScalar(SC);
        o.position.copy(h).addScaledVector(s.up, Math.sin(sh.time * 0.7 + s.k * 1.9) * 1.6);
        drive(s, 0.07, 0.55);
        if (d > -2 && P.eta(s.u) < CH + 1.3) {
          s.state = 1;
          s.T = 0;
        }
      } else if (s.state === 1) {
        // drives lit: the plume builds and she starts to move
        s.T += dt;
        const q = s.T / CH,
          adv = 30 * q * q;
        o.position.copy(h).addScaledVector(t, adv);
        drive(s, 0.07 + 0.48 * q, 0.55 + 0.65 * q);
        let n = due(s, 'p', 60 + 170 * q, dt);
        while (n--) {
          const e = BELLS[n % 3],
            v = rnd(60, 150) * (0.4 + q);
          V.copy(h)
            .addScaledVector(t, adv - 51 * SC)
            .addScaledVector(s.rt, (e[0] + rnd(-1, 1)) * SC)
            .addScaledVector(s.up, (e[1] + rnd(-1, 1)) * SC);
          fx.emit(q > 0.7 && n % 4 === 0 ? FLASH : WARP, STREAK, V.x, V.y, V.z, -t.x * v, -t.y * v, -t.z * v, rnd(0.3, 0.55), 5 + 4 * q, 1.5, 0, 0.5, 0.09);
        }
        if (s.T > CH) {
          s.state = 2;
          s.T = 0;
          const b = V.copy(h).addScaledVector(t, 30);
          S.booms.push({ x: b.x, y: b.y, z: b.z, size: 1 });
          fx.emit(FLASH, PUFF, b.x, b.y, b.z, 0, 0, 0, 0.4, 40, 130);
          // (round 13: the jump's shock fronts were RINGs, hard-edged hoops. Now each is a soft ring of glowing puffs thrown out
          //  across her line of flight and spreading as it goes: the same size and timing, with no edge to any of it.)
          softRing(fx, WARP, b, t, 0, 20, 300, 1.3, 12, 65, 0);
          softRing(fx, FLASH, b, t, 60, 8, 160, 0.8, 8, 40, 0.1);
          for (let i = 0; i < 64; i++) {
            const q2 = rnd(0, 900),
              v = rnd(200, 520);
            fx.emit(
              i % 4 ? WARP : FLASH,
              STREAK,
              b.x + t.x * q2 + rnd(-9, 9),
              b.y + t.y * q2 + rnd(-9, 9),
              b.z + t.z * q2 + rnd(-9, 9),
              t.x * v,
              t.y * v,
              t.z * v,
              rnd(0.9, 1.9),
              rnd(2, 4.4),
              0.6,
              0,
              1.6,
              0.12,
              q2 / 3200,
            );
          }
          fx.emit(FLASH, PUFF, b.x + t.x * 1700, b.y + t.y * 1700, b.z + t.z * 1700, 0, 0, 0, 0.35, 40, 150, 0, 0, 0, 0.4);
          for (let i = 0; i < 7; i++) {
            const q2 = 60 + i * i * 22;
            softRing(fx, WARP, b, t, q2, 10, 110 - i * 9, 1.1 + i * 0.12, 9, 36 - i * 2, i * 0.035);
          }
          fx.emit(WARP, STREAK, b.x, b.y, b.z, t.x * 1500, t.y * 1500, t.z * 1500, 1.5, 9, 2, 0, 3.2, 0.5);
          fx.emit(FLASH, STREAK, b.x, b.y, b.z, t.x * 1500, t.y * 1500, t.z * 1500, 1.1, 5, 1, 0, 3.2, 0.5);
        }
      } else if (s.state === 2) {
        s.T += dt;
        const q = Math.min(1, s.T / 0.4),
          e = q * q * q;
        o.position.copy(h).addScaledVector(t, 30 + 1700 * e);
        o.scale.set(SC * (1 - 0.6 * q), SC * (1 - 0.6 * q), SC * (1 + 14 * q * q));
        drive(s, 0.6, 1.3);
        if (q >= 1) {
          s.state = 3;
          o.visible = false;
        }
      } else if (d < -210 || d > 480) s.state = 0; // next lap there is another convoy holding
    }
  },
};

// THE EXHAUST ON ONE SHIP: the game's own (render/Plume.js), one instanced mesh of her three, hung in her frame so it goes where
// she goes (and stretches with her as she jumps). Its brightness is turned by `uGain` (one number a ship: idle, lighting,
// full), put into the shader's last line; if Plume.js ever changes that line the exhaust is simply drawn at full.
const PM = new Matrix4(),
  PX = new Vector3(),
  PY = new Vector3(0, 0, -1),
  PZ = new Vector3();
function shipPlumes(nz, uT, len) {
  const m = plumes(
    nz.map((n) => ({ p: n.p, d: PY, r: n.r, len, tint: [0.36, 0.72, 1.0] })),
    uT,
  );
  const mat = m.material,
    END = 'gl_FragColor = vec4(clamp(col * al, 0.0, 8.0), 1.0);';
  mat.uniforms.uGain = { value: 1 };
  if (mat.fragmentShader.includes(END))
    mat.fragmentShader = 'uniform float uGain;\n' + mat.fragmentShader.replace(END, 'gl_FragColor = vec4(clamp(col * al * uGain, 0.0, 8.0), 1.0);');
  return m;
}
/** Lay her plumes out again at another length (in her own units). */
function aimPlumes(m, nz, len) {
  nz.forEach((n, i) => {
    PX.set(n.r, 0, 0);
    PZ.set(0, n.r, 0);
    PM.makeBasis(PX, PY.clone().multiplyScalar(len), PZ).setPosition(n.p);
    m.setMatrixAt(i, PM);
  });
  m.instanceMatrix.needsUpdate = true;
}
