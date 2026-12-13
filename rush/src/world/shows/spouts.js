// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Halcyon, the Jade River: the Spouts ─────────────────────────────────────────────────────────────────────────────
// The Rapids run over vents in the river bed. As a car comes up the rapids they go, one after another just ahead of it:
// a column of water forty metres high either side of the road, standing for two seconds and coming down as rain.
// The column is a mesh of moving water (render/Water.js) that grows out of the river; its crown, the boil at its foot and
// the rain are particles. `always` is the spray a car throws wherever it is driving in the river.
import { spent, slots } from '../../core/Slice.js';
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

const SL = slots(8); // (one count for each loop below that asks whether its time is up: core/Slice.js)

export const show = {
  reach: 520,
  *setup(S) {
    // (a generator: it looks straight down at the land forty times, and each look is slow)
    const t = S.track,
      f = featureOf(t, 'The Rapids');
    if (!f) return null;
    // A spout is a column of white water thrown up out of the river: two skins of it, one inside the other, each a tube of
    // unit height and unit radius at the foot that narrows and frays towards the top (scaled to the spout: its pattern is
    // in metres for one forty metres tall). The falling-water material runs up it, breaks it into strands with gaps, moves
    // the skin about and fades it where it is seen edge on, so there is no outline of a cone to see.
    const tube = (r0, r1, seed) => {
      const NR = 16,
        NS = 14,
        pos = [],
        nor = [],
        uv = [],
        fq = [],
        idx = [];
      for (let i = 0; i <= NR; i++) {
        const v = i / NR,
          r = (r0 + (r1 - r0) * Math.pow(v, 0.7)) * (1 + 0.12 * Math.sin(v * 9 + seed * 3));
        for (let k = 0; k <= NS; k++) {
          const a = (k / NS) * 6.2832,
            c = Math.cos(a),
            sn = Math.sin(a);
          pos.push(c * r, v, sn * r);
          nor.push(c, 0, sn);
          uv.push(a * 2.6, v * 40);
          fq.push(i === NR ? 0 : i === 0 ? 0.5 : 1, seed);
          if (i && k) {
            const o = i * (NS + 1) + k;
            idx.push(o - NS - 2, o - NS - 1, o - 1, o - NS - 1, o, o - 1);
          }
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      g.setAttribute('fq', new BufferAttribute(new Float32Array(fq), 2));
      g.setIndex(idx);
      return g;
    };
    // (round 12, RAP-7 "smooth white cylinders": the outer skin now opens out as it rises, as a jet of water does when it
    //  loses its push and spreads, and the core inside it narrows to nothing well below the top; neither is ever drawn
    //  edge-on, and a sheath of spray and mist rides up the outside of it, below)
    const geoA = tube(0.95, 1.55, 0),
      geoB = tube(0.62, 0.12, 1);
    const mat = fallMaterial(
      { a: [0.08, 0.5, 0.5], b: [0.4, 0.9, 0.85], foam: [1.1, 1.2, 1.2], speed: 1.7, tear: 15, wobble: 0.3, soft: true },
      (S._spoutTime = { value: 0 }),
    );
    waterEnv(mat, S._skyTex ? S._skyTex() : null, S.sunDir);
    if (S._waters) S._waters.push(mat);
    // (the outer skin is torn and half seen through; inside it is a core that is not: solid white water, the body of the thing)
    const core = fallMaterial(
      { a: [0.3, 0.7, 0.7], b: [0.7, 0.95, 0.93], foam: [1.1, 1.15, 1.15], speed: 2.3, tear: 9, wobble: 0.35, soft: true },
      S._spoutTime,
    );
    waterEnv(core, S._skyTex ? S._skyTex() : null, S.sunDir);
    const grp = new Group(),
      list = [];
    // what is really under a point, as drawn: the highest thing a ray from `from` straight down meets (terrain, bank, water; not trees or props)
    const DBGS = null;
    const ray = new Raycaster(),
      solid = [];
    S.group.traverse((o) => {
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        !o.isPoints &&
        o.geometry &&
        o.geometry.attributes.position &&
        o.geometry.attributes.position.count > 30 &&
        o.visible
      )
        solid.push(o);
    });
    // A ray straight down used to be put to every triangle of everything solid in the world, forty times over: several hundredths
    // of a second each. The five rays for one vent all fall within a few metres, so first the triangles over those few metres are
    // picked out (plain arithmetic, a little at a time), and each solid thing that has any is stood in for by a mesh of just those
    // triangles: the same points, the same place in the world, the same material. The rays are then put to those, by the same
    // code as before, and meet exactly what they met before.
    const under = function* (px, pz, R) {
      const out = [],
        c = new Vector3();
      for (const o of solid) {
        if (spent(SL[0])) yield;
        const g = o.geometry,
          P = g.attributes.position,
          m = o.matrixWorld.elements;
        if (g.boundingSphere === null) g.computeBoundingSphere();
        c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        if (Math.hypot(c.x - px, c.z - pz) > g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() + R + 1) continue; // (no ray here can meet it)
        if (Array.isArray(o.material) || P.isInterleavedBufferAttribute || P.itemSize !== 3 || o.morphTargetInfluences) {
          out.push(o); // (anything out of the ordinary is asked whole, as it was)
          continue;
        }
        const A = P.array,
          I = g.index ? g.index.array : null,
          n0 = Math.max(0, g.drawRange.start),
          n1 = Math.min(I ? I.length : P.count, g.drawRange.start + g.drawRange.count),
          x0 = px - R - 1,
          x1 = px + R + 1,
          z0 = pz - R - 1,
          z1 = pz + R + 1,
          pick = [];
        for (let i = n0; i + 2 < n1; i += 3) {
          if (spent(SL[1])) yield;
          const a = (I ? I[i] : i) * 3,
            b = (I ? I[i + 1] : i + 1) * 3,
            d = (I ? I[i + 2] : i + 2) * 3;
          const ax = m[0] * A[a] + m[4] * A[a + 1] + m[8] * A[a + 2] + m[12],
            bx = m[0] * A[b] + m[4] * A[b + 1] + m[8] * A[b + 2] + m[12],
            dx = m[0] * A[d] + m[4] * A[d + 1] + m[8] * A[d + 2] + m[12];
          if ((ax < x0 && bx < x0 && dx < x0) || (ax > x1 && bx > x1 && dx > x1)) continue;
          const az = m[2] * A[a] + m[6] * A[a + 1] + m[10] * A[a + 2] + m[14],
            bz = m[2] * A[b] + m[6] * A[b + 1] + m[10] * A[b + 2] + m[14],
            dz = m[2] * A[d] + m[6] * A[d + 1] + m[10] * A[d + 2] + m[14];
          if ((az < z0 && bz < z0 && dz < z0) || (az > z1 && bz > z1 && dz > z1)) continue;
          pick.push(a / 3, b / 3, d / 3);
        }
        if (!pick.length) continue;
        const g2 = new BufferGeometry();
        g2.setAttribute('position', P);
        g2.setIndex(pick);
        g2.boundingSphere = g.boundingSphere;
        g2.boundingBox = g.boundingBox;
        const stand = new Mesh(g2, o.material);
        stand.matrixWorld = o.matrixWorld;
        stand.layers.mask = o.layers.mask;
        out.push(stand);
      }
      return out;
    };
    const seen = (x, z, from, among) => {
      ray.set(new Vector3(x, from, z), new Vector3(0, -1, 0));
      ray.far = 60;
      const h = ray.intersectObjects(among, false);
      if (DBGS)
        DBGS.push(
          h
            .slice(0, 3)
            .map(
              (q) =>
                q.point.y.toFixed(1) +
                '/' +
                q.object.geometry.attributes.position.count +
                '/' +
                q.object.material.type.slice(0, 6) +
                '/' +
                q.object.material.side,
            )
            .join(' '),
        );
      return h.length ? h[0].point.y : null;
    };
    for (let k = 0; k < 8; k++) {
      if (spent(SL[2])) yield;
      yield;
      // (in the river, in the strip of water between the kerb and the bank: never on the grass)
      const side = k % 2 ? 1 : -1;
      let u = 0,
        fr = null,
        d = 0,
        okAt = false;
      // (not where something already stands: a lamp, a tree. A few metres up or down the river instead)
      for (const du of [0, 5, -5, 10, -10]) {
        if (spent(SL[3])) yield;
        u = Math.round(f.u0 + 14 + ((k + 0.5) * (f.u1 - f.u0 - 20)) / 8) + du;
        fr = frame(t, u);
        d = fr.hw + 7.5;
        if (!S.sc.anyNear(fr.p.x + fr.r.x * side * d, fr.p.z + fr.r.z * side * d, 6.5)) {
          okAt = true;
          break;
        }
      }
      if (!okAt) continue;
      // Where it comes from: a vent. A mound of river stones with a throat in the middle of it, standing on whatever is really
      // there to stand on (found by looking: a ray straight down on to the ground, the bank or the water as they are drawn,
      // since the bank beside the river is not the terrain and stands higher than it). The column starts inside the throat.
      const px = fr.p.x + fr.r.x * side * d,
        pz = fr.p.z + fr.r.z * side * d;
      const ground = yield* under(px, pz, 3.4);
      let top = -1e9,
        low = 1e9,
        miss = false;
      for (const [ox, oz] of [
        [0, 0],
        [3.4, 0],
        [-3.4, 0],
        [0, 3.4],
        [0, -3.4],
      ]) {
        if (spent(SL[4])) yield;
        yield;
        const y = seen(px + ox, pz + oz, fr.p.y + 14, ground);
        if (y === null) {
          miss = true;
          break;
        }
        if (y > top) top = y;
        if (y < low) low = y;
      }
      if (miss || top > fr.p.y + 8 || top - low > 4.5) continue;
      const p = new Vector3(px, top + 0.5, pz);
      if (S.roadNear(p.x, p.y - 4, p.y + 50, p.z, 6)) continue;
      {
        const pg = new Geo(),
          drop = top - low + 1.6;
        for (let i = 0; i < 11; i++) {
          if (spent(SL[5])) yield;
          const a = i * 0.5712 + k,
            rr = 1.5 + (0.55 * ((i * 7) % 3)) / 2,
            d2 = 3.3 + (0.5 * ((i * 5) % 3)) / 2;
          pg.rock(
            rr,
            Math.cos(a) * d2,
            0.5 - drop * 0.35,
            Math.sin(a) * d2,
            0x7d8a78,
            1.15,
            1.25 + drop * 0.3 + 0.3 * (i % 2),
            1.05,
            20 + i + k * 13,
            1,
            0.34,
            0x5c6a58,
          );
        }
        for (let i = 0; i < 7; i++) {
          if (spent(SL[6])) yield;
          const a = i * 0.8976 + k * 0.7 + 0.3,
            d2 = 5.6 + (i % 3) * 0.5;
          pg.rock(
            1.0 + 0.3 * (i % 2),
            Math.cos(a) * d2,
            -drop * 0.4,
            Math.sin(a) * d2,
            0x86927e,
            1.3,
            0.8 + drop * 0.25,
            1.1,
            60 + i + k * 7,
            1,
            0.34,
            0x5c8a3a,
          );
        }
        pg.cyl(2.7, 2.7, 0.3, 0, 0.55, 0, 0x06302e, 12);
        pg.cyl(2.1, 2.3, 0.34, 0, 0.6, 0, 0xdff5f0, 10); // the throat: dark water, and the white of what is coming up through it
        const vent = new Mesh(pg.build(), S.propMat);
        vent.position.set(px, top, pz);
        vent.castShadow = true;
        vent.receiveShadow = true;
        vent.matrixAutoUpdate = false;
        vent.updateMatrix();
        grp.add(vent);
      }
      const m = new Group();
      for (const ge of [geoA, geoB]) {
        if (spent(SL[7])) yield;
        const q = new Mesh(ge, ge === geoB ? core : mat);
        q.frustumCulled = false;
        q.renderOrder = 5;
        m.add(q);
      }
      m.position.copy(p);
      m.scale.set(0.01, 0.01, 0.01);
      m.visible = false;
      grp.add(m);
      list.push({ u, p, m, T: -1, H: 30 + (k % 3) * 7, R: 2.3 + (k % 2) * 0.5, side, r: new Vector3(fr.r.x, 0, fr.r.z).normalize() });
    }
    S.group.add(grp);
    return list.length ? { u: (f.u0 + f.u1) / 2, list, grp } : null;
  },
  sleep(sh) {
    for (const q of sh.list) {
      q.T = -1;
      q.m.visible = false;
    }
  },
  tick(S, sh, fx, dt, P) {
    S._spoutTime.value += dt;
    for (const q of sh.list) {
      if (q.T < 0) {
        const e = P.eta(q.u);
        if (e < 1.15 && e > -0.2) {
          q.T = 0;
          S.booms.push({ x: q.p.x, y: q.p.y, z: q.p.z, size: 0.5 });
        } else continue;
      }
      const T = (q.T += dt),
        up = smooth(T / 0.45),
        dn = smooth((T - 2.4) / 0.9),
        h = q.H * up * (1 - dn);
      if (T > 3.4) {
        q.T = -2;
        q.m.visible = false;
        continue;
      } // (once a lap: it is re-armed when the set piece goes back to sleep)
      q.m.visible = true;
      q.m.scale.set(q.R * (0.7 + 0.3 * up), Math.max(0.01, h), q.R * (0.7 + 0.3 * up));
      const x = q.p.x,
        y = q.p.y,
        z = q.p.z,
        live = 1 - dn;
      // the river round its foot is churned white (the foam map: render/Water.js), and boils; the top of it bursts, and
      // what it threw up comes down again as rain, on the road as much as anywhere
      (S.waterStamps || (S.waterStamps = [])).push(x, z, 5.5 * (0.5 + 0.5 * live), 1);
      let n = due(q, 'b', 110 * live + 10, dt);
      while (n--) {
        const a = rnd(0, 6.283),
          v = rnd(7, 18);
        fx.emit(
          FOAM,
          PUFF,
          x + Math.cos(a) * q.R * rnd(0.6, 1.3),
          y + 0.4,
          z + Math.sin(a) * q.R * rnd(0.6, 1.3),
          Math.cos(a) * v,
          rnd(4, 11),
          Math.sin(a) * v,
          rnd(0.6, 1.2),
          1.2,
          rnd(3.5, 6),
          16,
          1.3,
        );
      }
      n = due(q, 'c', 180 * up * live, dt);
      while (n--) {
        const a = rnd(0, 6.283),
          v = rnd(6, 22);
        fx.emit(
          n % 4 ? FOAM : MIST,
          n % 4 ? PUFF : CLOUD,
          x + Math.cos(a) * 1.2,
          y + h * rnd(0.9, 1.04),
          z + Math.sin(a) * 1.2,
          Math.cos(a) * v,
          rnd(3, 14),
          Math.sin(a) * v,
          rnd(1.0, 1.9),
          n % 4 ? 1.2 : 3,
          n % 4 ? rnd(4, 8) : rnd(9, 15),
          n % 4 ? 13 : 2,
          0.8,
        );
      }
      // the sheath: spray torn off the outside of the column all the way up, and a haze of mist round its body (so the
      // column has no edge: it is a jet of water losing itself into the air, not a pole)
      n = due(q, 'sh', 150 * up * live, dt);
      while (n--) {
        const a = rnd(0, 6.283),
          hy = h * rnd(0.08, 0.95),
          rr = q.R * (0.9 + 0.7 * (hy / Math.max(1, h))) * rnd(0.85, 1.25),
          v = rnd(1.5, 6);
        fx.emit(
          n % 3 ? FOAM : MIST,
          n % 3 ? PUFF : CLOUD,
          x + Math.cos(a) * rr,
          y + hy,
          z + Math.sin(a) * rr,
          Math.cos(a) * v,
          rnd(2, 12),
          Math.sin(a) * v,
          rnd(0.7, 1.4),
          n % 3 ? 1.4 : 2.6,
          n % 3 ? rnd(3.5, 6.5) : rnd(7, 12),
          n % 3 ? 9 : 1,
          n % 3 ? 0.55 : 0.4,
        );
      }
      n = due(q, 'fog', 22 * up, dt); // the mist that hangs round the head of it (NOT keyed 'm': `due` keeps its count on the spout under that name, and `m` is the spout's own column)
      while (n--) {
        const a = rnd(0, 6.283);
        fx.emit(
          MIST,
          CLOUD,
          x + Math.cos(a) * rnd(1, 5),
          y + h * rnd(0.82, 1.05),
          z + Math.sin(a) * rnd(1, 5),
          Math.cos(a) * rnd(2, 6),
          rnd(-1, 3),
          Math.sin(a) * rnd(2, 6),
          rnd(2.2, 3.6),
          5,
          rnd(14, 24),
          1.2,
          0.5,
        );
      }
      n = due(q, 's', 110 * up * live, dt);
      while (n--) {
        const a = rnd(0, 6.283),
          v = rnd(7, 20);
        fx.emit(DROP, STREAK, x, y + h * rnd(0.85, 1), z, Math.cos(a) * v, rnd(8, 20), Math.sin(a) * v, rnd(1.2, 2.2), rnd(0.14, 0.3), 0.07, 22, 0.25, 0.05);
      }
      n = due(q, 'r', 110 * up, dt);
      while (n--) {
        const a = rnd(0, 6.283),
          d = rnd(2, 20);
        fx.emit(
          DROP,
          STREAK,
          x + Math.cos(a) * d - q.r.x * q.side * rnd(0, 12),
          y + h * rnd(0.5, 1) + 4,
          z + Math.sin(a) * d - q.r.z * q.side * rnd(0, 12),
          rnd(-2, 2),
          -rnd(16, 30),
          rnd(-2, 2),
          rnd(0.6, 1.2),
          rnd(0.1, 0.2),
          0.06,
          20,
          0.2,
          0.035,
        );
      }
    }
  },
  // a car in the river throws water: a bow wave either side, and a tail of spray
  always(S, sh, fx, dt, P, u) {
    const t = S.track,
      sp = S._show.speed,
      wet = t.flags[u] & 4096 && sp > 6;
    if (!wet) return;
    const k = Math.min(1, sp / 105),
      i = u * 3,
      rx = t.rgt[i],
      ry = t.rgt[i + 1],
      rz = t.rgt[i + 2],
      tx = t.tan[i],
      ty = t.tan[i + 1],
      tz = t.tan[i + 2],
      p = P.pos;
    const nx = ry * tz - rz * ty,
      ny = rz * tx - rx * tz,
      nz = rx * ty - ry * tx; // up off the water, whichever way up the water is
    // (the wake on the water itself is the foam map every car writes into: Game.js and render/Water.js)
    const vx = tx * sp,
      vy = ty * sp,
      vz = tz * sp;
    // the rooster tail: water thrown up and back off the rear wheels, hanging in the air behind the car
    let n = due(sh, 'wk', 150 * k, dt);
    while (n--) {
      const s = n % 2 ? 1 : -1,
        o = rnd(0.5, 1.3),
        up = rnd(5, 13) * (0.4 + k),
        f = rnd(0.35, 0.6);
      fx.emit(
        FOAM,
        PUFF,
        p.x + rx * s * o - tx * 1.8,
        p.y + ny * 0.2,
        p.z + rz * s * o - tz * 1.8,
        vx * f + rx * s * rnd(0, 3) + nx * up,
        vy * f + ny * up,
        vz * f + rz * s * rnd(0, 3) + nz * up,
        rnd(0.6, 1.2),
        rnd(0.5, 0.9),
        rnd(2.4, 5),
        15,
        1.6,
      );
    }
    // the bow wave: a sheet off each front corner, out and up and forward
    n = due(sh, 'wb', 110 * k, dt);
    while (n--) {
      const s = n % 2 ? 1 : -1,
        out = rnd(7, 17) * (0.4 + k),
        up = rnd(4, 10) * (0.4 + k);
      fx.emit(
        n % 3 ? DROP : FOAM,
        n % 3 ? STREAK : PUFF,
        p.x + rx * s * 1.1 + tx * 1.5,
        p.y + ny * 0.25,
        p.z + rz * s * 1.1 + tz * 1.5,
        vx * 0.8 + rx * s * out + nx * up,
        vy * 0.8 + ry * s * out + ny * up,
        vz * 0.8 + rz * s * out + nz * up,
        rnd(0.45, 0.9),
        n % 3 ? 0.16 : 0.5,
        n % 3 ? 0.06 : rnd(1.6, 3),
        24,
        n % 3 ? 0.5 : 1.8,
        0.05,
      );
    }
    // and the fine stuff that stays behind
    n = due(sh, 'wm', 14 * k, dt);
    while (n--)
      fx.emit(
        MIST,
        CLOUD,
        p.x - tx * 3 + rnd(-1.5, 1.5),
        p.y + 1 + rnd(0, 1.5),
        p.z - tz * 3 + rnd(-1.5, 1.5),
        vx * 0.25,
        2 + vy * 0.25,
        vz * 0.25,
        rnd(1.2, 2.2),
        rnd(2.5, 4),
        rnd(7, 11),
        0,
        0.9,
      );
  },
};
