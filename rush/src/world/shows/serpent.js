// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Halcyon: the Serpent's Crossing ─────────────────────────────────────────────────────────────────────────────────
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
const TMP_V = new Vector3();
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

export const show = {
  reach: 600,
  setup(S) {
    const t = S.track,
      f = featureOf(t, 'Harbour Slalom');
    if (!f) return null;
    const R = 6.5,
      SEA = 0;
    // where along the slalom it can cross without its arc meeting any other road
    let sh = null;
    for (const k of [0.5, 0.38, 0.62, 0.26, 0.74]) {
      const u = Math.round(f.u0 + (f.u1 - f.u0) * k),
        fr = frame(t, u),
        side = new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        fwd = new Vector3(fr.t.x, 0, fr.t.z).normalize(),
        span = fr.hw + 104,
        top = fr.p.y + 25;
      const A = fr.p.clone().addScaledVector(side, -span).setY(SEA),
        B = fr.p.clone().addScaledVector(side, span).setY(SEA),
        at = (p, o) =>
          o
            .copy(A)
            .lerp(B, p)
            .setY(SEA + (top - SEA) * 4 * p * (1 - p));
      let ok = true;
      for (let p = 0.04; p < 1 && ok; p += 0.04) {
        at(p, V);
        if (Math.abs(p - 0.5) * 2 * span > fr.hw + 22 && S.roadNear(V.x, V.y - R - 4, V.y + R + 4, V.z, R + 6)) ok = false;
      }
      if (!ok && sh) continue;
      sh = { u, fr, side, fwd, A, B, at };
      if (ok) break;
    }
    // the path by distance along it, from well under the sea to well under it again
    const P0 = -0.04,
      P1 = 1.04,
      NT = 180,
      tab = new Float32Array(NT + 1);
    let L = 0;
    sh.at(P0, V2);
    for (let i = 1; i <= NT; i++) {
      sh.at(P0 + ((P1 - P0) * i) / NT, V);
      L += V.distanceTo(V2);
      tab[i] = L;
      V2.copy(V);
    }
    const pAt = (s) => {
      s = Math.max(0, Math.min(L, s));
      let a = 0,
        b = NT;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (tab[m] > s) b = m;
        else a = m;
      }
      return P0 + ((P1 - P0) * (a + (s - tab[a]) / (tab[b] - tab[a] || 1))) / NT;
    };
    const sOf = (p) => {
      const x = ((p - P0) / (P1 - P0)) * NT,
        i = Math.min(NT - 1, Math.floor(x));
      return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
    };
    Object.assign(sh, { R, L, pAt, sA: sOf(0), sB: sOf(1), sTop: sOf(0.5), Lb: 330, T: -1, armed: true });
    // paced so its head is back in the sea while the player is still two seconds out, with the whole arch standing over the road,
    // and its tail does not leave the top of the arch until they are through
    sh.v = (sh.sTop + sh.Lb - sh.sB) / 2.7;
    sh.T0 = sh.sB / sh.v + 2.0;
    // the body: one tube, skinned each frame it is in the air. Jade back with darker saddles, pale belly, gold along the flank, a sail down the spine
    const NR = (sh.NR = 124),
      NS = (sh.NS = 16),
      nv = NR * NS + NR * 2,
      pos = (sh.pos = new Float32Array(nv * 3)),
      nor = (sh.nor = new Float32Array(nv * 3)),
      col = new Float32Array(nv * 3),
      idx = [];
    const jade = hex(0x1f8a7a),
      deep = hex(0x135a52),
      teal = hex(0x38b89e),
      belly = hex(0xe8f0c8),
      gold = hex(0xffc247),
      coral = hex(0xff6a48);
    sh.rad = new Float32Array(NR);
    sh.fin = new Float32Array(NR);
    // HOW IT SWIMS (the owner's rule: animals move as animals; footage of a sea krait swimming, stepped frame by frame, and of
    // eels and morays: docs/shared/animals.md, Solstice). A long swimmer bends side to side in a wave that starts as a small
    // kink just behind the head and grows and lengthens toward the tail (about 0.45 of the length a wave at the neck, 0.8 at the
    // tail), running back along the body a little faster than the body goes forward, so the S almost stands still on the water
    // while the body slides through it; the head runs nearly straight on its line and every part follows where it went. Here:
    // a beat of 2.05 s (a stride about half the length, as an eel's), the wave 0.8 times as fast as it would need to be for the
    // body to stand still, the sweep 3 m at the head growing to 17 m in the rear half. `phi` the wave's phase along the body
    // (the wavelength growing from head to tail), `amp` its sweep.
    sh.phi = new Float32Array(NR);
    sh.amp = new Float32Array(NR);
    sh.om = 6.2832 / 2.05;
    {
      const l0 = 0.45 * sh.Lb,
        l1 = 0.85 * sh.Lb,
        c = (l1 - l0) / sh.Lb;
      for (let k = 0; k < NR; k++) {
        const b = (k / (NR - 1)) * sh.Lb,
          w = k / (NR - 1);
        sh.phi[k] = ((2 * Math.PI) / c) * Math.log(1 + (c * b) / l0);
        sh.amp[k] = R * (0.45 + 2.15 * smooth(w / 0.62)) * (1 - 0.25 * smooth((w - 0.85) / 0.15));
      }
    }
    for (let k = 0; k < NR; k++) {
      const w = k / (NR - 1);
      sh.rad[k] = R * (0.62 + 0.38 * smooth(w / 0.16)) * (1 - 0.94 * Math.pow(w, 2.4));
      sh.fin[k] =
        R *
        (1.25 * Math.pow(Math.sin(Math.PI * Math.min(1, w * 1.12 + 0.02)), 0.55) * (0.72 + 0.28 * Math.abs(Math.sin(k * 1.37))) +
          2.2 * smooth((w - 0.9) / 0.1));
      for (let j = 0; j < NS; j++) {
        const c = j <= 2 || j >= NS - 2 ? (k % 9 < 3 ? deep : jade) : j >= 6 && j <= 10 ? belly : k % 5 === 0 ? gold : teal,
          o = (k * NS + j) * 3;
        col[o] = c[0];
        col[o + 1] = c[1];
        col[o + 2] = c[2];
      }
      const fo = (NR * NS + k * 2) * 3;
      col.set(gold, fo);
      col.set(coral, fo + 3);
      if (k) {
        for (let j = 0; j < NS; j++) {
          const a = (k - 1) * NS + j,
            b = (k - 1) * NS + ((j + 1) % NS),
            c = k * NS + j,
            d = k * NS + ((j + 1) % NS);
          idx.push(a, b, c, b, d, c, a, c, b, b, c, d);
        }
        const a = NR * NS + (k - 1) * 2,
          c = a + 2;
        idx.push(a, a + 1, c, a + 1, c + 1, c, a, c, a + 1, a + 1, c, c + 1);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(nor, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setIndex(idx);
    sh.body = new Mesh(g, S.propMat);
    sh.body.frustumCulled = false;
    sh.body.castShadow = false;
    // the head: horns, cheek frills, barbels, a jaw that opens
    const hs = new Geo(),
      hg = new Geo(),
      jw = new Geo(),
      red = 0x7a1c22;
    hs.ball(1.08, 0, 0.12, 0.1, 0x1f8a7a, 1, 0.84, 1.5, 12, 0x135a52);
    hs.ball(0.78, 0, 0.02, 1.7, 0x38b89e, 0.92, 0.56, 1.5, 10, 0x1f8a7a);
    hs.beam(1.2, 0.1, 2.6, 0, -0.34, 1.5, red);
    for (const k of [-1, 1]) {
      hs.ball(0.34, k * 0.62, 0.62, 0.9, 0x135a52, 1, 0.55, 1.5, 6);
      hs.ball(0.14, k * 0.3, 0.3, 2.75, 0x135a52, 1, 0.8, 1, 5);
      hs.add(new ConeGeometry(0.24, 3.2, 6), 0xffc247, k * 0.62, 1.15, -1.5, -1.2, 0, -k * 0.22, 1, 1, 1, 0xfff0c0);
      hs.add(new ConeGeometry(0.15, 1.7, 5), 0xffc247, k * 0.95, 0.75, -0.9, -1.3, 0, -k * 0.55);
      for (let i = 0; i < 3; i++)
        hs.add(
          new ConeGeometry(0.8, 2.6 - i * 0.4, 5),
          0xff6a48,
          k * (1.0 + i * 0.08),
          0.35 - i * 0.42,
          -0.9 - i * 0.1,
          -1.35 + i * 0.25,
          0,
          -k * (0.7 + i * 0.1),
          0.14,
          1,
          1,
          0xffc247,
        );
      hs.add(new CylinderGeometry(0.02, 0.07, 4.2, 4), 0xffc247, k * 0.95, -0.9, 1.0, 1.0, 0, k * 0.3);
      for (let i = 0; i < 6; i++)
        hs.add(new ConeGeometry(0.085, 0.42 - (i % 2) * 0.1, 4), 0xfffbe8, k * (0.56 - i * 0.03), -0.52, 0.9 + i * 0.33, Math.PI, 0, 0);
      hg.ball(0.2, k * 0.8, 0.4, 1.0, [4.4, 2.8, 0.4], 0.6, 1, 1.2, 6);
      for (let i = 0; i < 5; i++) jw.add(new ConeGeometry(0.08, 0.36, 4), 0xfffbe8, k * (0.5 - i * 0.03), 0.22, 1.3 + i * 0.36, 0, 0, 0);
    }
    jw.ball(0.74, 0, -0.14, 1.5, 0xe8f0c8, 0.86, 0.34, 1.75, 10, 0x38b89e);
    jw.beam(1.0, 0.08, 2.4, 0, 0.06, 1.6, red);
    jw.add(new ConeGeometry(0.2, 1.2, 4), 0xffc247, 0, -0.6, 1.4, 2.6, 0, 0);
    sh.head = new Group();
    sh.jaw = new Mesh(jw.build(), S.propMat);
    sh.jaw.position.set(0, -0.3, -0.5);
    sh.head.add(new Mesh(hs.build(), S.propMat), new Mesh(hg.build(), S.glowMat), sh.jaw);
    // two fins behind the head
    const fg = new Geo();
    fg.add(new ConeGeometry(1.5, 5.2, 6), 0xff6a48, 2.6, 0, -0.8, 0, 0, -Math.PI / 2 - 0.5, 0.1, 1, 1, 0xffc247);
    for (let i = 0; i < 4; i++)
      fg.add(new CylinderGeometry(0.03, 0.07, 4.4 - i * 0.5, 4), 0xffc247, 2.3, 0.02, -0.2 - i * 0.55, 0, 0, -Math.PI / 2 - 0.35 - i * 0.14);
    const fgeo = fg.build();
    sh.fins = [1, -1].map((k) => {
      const m = new Mesh(fgeo, S.propMat);
      m.scale.set(k, 1, 1);
      const h = new Group();
      h.add(m);
      return h;
    });
    sh.grp = new Group();
    sh.grp.add(sh.body, sh.head, ...sh.fins);
    sh.grp.traverse((o) => {
      o.frustumCulled = false;
      o.castShadow = false;
    });
    sh.grp.visible = false;
    S.group.add(sh.grp);
    sh.cen = new Float32Array(NR * 3);
    sh.sg = Math.sign(sh.side.z * sh.fwd.x - sh.side.x * sh.fwd.z) || 1;
    return sh;
  },
  sleep(sh) {
    sh.grp.visible = false;
    sh.T = -1;
  },
  tick(S, sh, fx, dt, P) {
    const d = P.ahead(sh.u);
    if (sh.T < 0) {
      if (!sh.armed) {
        if (d < -120) sh.armed = true;
        return;
      }
      if (d <= 4 || P.eta(sh.u) > sh.T0) return;
      sh.T = 0;
      sh.armed = false;
      sh.grp.visible = true;
      sh.in = sh.out = false;
      sh.hf = null;
    }
    // it keeps time with the player all the way in: a set piece that is early or late is not one
    if (d > 0) dt *= Math.max(0.45, Math.min(1.8, 1 + (sh.T0 - P.eta(sh.u) - sh.T) * 0.9));
    const T = (sh.T += dt),
      { NR, NS, R, cen, pos, nor, rad, fin, fwd, sg } = sh,
      SEA_Y = sh.A.y,
      h = sh.v * T,
      seg = sh.Lb / (NR - 1),
      tail = h - sh.Lb;
    // (the swimming wave, sideways to its line: see HOW IT SWIMS in setup. Eased to a third where the body is in the sea, so
    //  where it goes in and comes out stays where the foam is)
    const wt = T * sh.om;
    for (let k = 0; k < NR; k++) {
      const s = h - k * seg;
      sh.at(sh.pAt(s), V);
      const inAir = 0.35 + 0.65 * smooth((V.y - SEA_Y) / (R * 3));
      V.addScaledVector(fwd, sh.amp[k] * inAir * Math.sin(sh.phi[k] - wt));
      cen[k * 3] = V.x;
      cen[k * 3 + 1] = V.y;
      cen[k * 3 + 2] = V.z;
    }
    const Tn = V,
      N = V2,
      B = V3;
    let px = sh.side.x,
      py = 0.6,
      pz = sh.side.z;
    for (let k = 0; k < NR; k++) {
      const a = Math.max(0, k - 1) * 3,
        b = Math.min(NR - 1, k + 1) * 3;
      Tn.set(cen[a] - cen[b], cen[a + 1] - cen[b + 1], cen[a + 2] - cen[b + 2]);
      if (Tn.lengthSq() < 1e-6) Tn.set(px, py, pz);
      Tn.normalize();
      px = Tn.x;
      py = Tn.y;
      pz = Tn.z;
      N.crossVectors(Tn, fwd).multiplyScalar(sg).normalize();
      B.crossVectors(N, Tn);
      const cx = cen[k * 3],
        cy = cen[k * 3 + 1],
        cz = cen[k * 3 + 2],
        r = rad[k];
      for (let j = 0; j < NS; j++) {
        const an = (j / NS) * 6.2832,
          c = Math.cos(an) * 0.88,
          s = Math.sin(an),
          o = (k * NS + j) * 3,
          nx = N.x * c + B.x * s,
          ny = N.y * c + B.y * s,
          nz = N.z * c + B.z * s;
        pos[o] = cx + nx * r;
        pos[o + 1] = cy + ny * r;
        pos[o + 2] = cz + nz * r;
        nor[o] = nx;
        nor[o + 1] = ny;
        nor[o + 2] = nz;
      }
      const o = (NR * NS + k * 2) * 3,
        fh = fin[k];
      pos[o] = cx + N.x * r * 0.8;
      pos[o + 1] = cy + N.y * r * 0.8;
      pos[o + 2] = cz + N.z * r * 0.8;
      // (the sail along its back is soft: its edge sways a beat behind the body under it, more toward the tail)
      const fs = fh * (0.12 + 0.22 * (k / NR)) * Math.sin(sh.phi[k] - wt - 1.1);
      pos[o + 3] = pos[o] + N.x * fh - Tn.x * fh * 0.45 + B.x * fs;
      pos[o + 4] = pos[o + 1] + N.y * fh - Tn.y * fh * 0.45 + B.y * fs;
      pos[o + 5] = pos[o + 2] + N.z * fh - Tn.z * fh * 0.45 + B.z * fs;
      nor[o] = nor[o + 3] = B.x;
      nor[o + 1] = nor[o + 4] = B.y;
      nor[o + 2] = nor[o + 5] = B.z;
      if (k === 0) {
        sh.head.position.set(cx, cy, cz).addScaledVector(Tn, R * 0.5);
        // THE HEAD LEADS, AND LOOKS. Out of the water it turns to the cars under it (up to 0.5 rad off its line, eased in and out
        // as a real head turns, never snapped), and goes back to its line to dive.
        const hf = sh.hf || (sh.hf = Tn.clone());
        let tx = Tn.x,
          ty = Tn.y,
          tz = Tn.z;
        if (P.cam && cy > SEA_Y + R * 2) {
          S1.copy(P.cam).sub(sh.head.position).normalize();
          const an = Math.acos(Math.max(-1, Math.min(1, S1.dot(Tn)))),
            u = Math.min(1, 0.5 / Math.max(an, 1e-3)) * smooth((cy - SEA_Y - R * 2) / (R * 3)) * (an < 2.4 ? 1 : 0);
          tx += (S1.x - Tn.x) * u;
          ty += (S1.y - Tn.y) * u;
          tz += (S1.z - Tn.z) * u;
        }
        const e = 1 - Math.exp(-4 * dt);
        hf.set(hf.x + (tx - hf.x) * e, hf.y + (ty - hf.y) * e, hf.z + (tz - hf.z) * e).normalize();
        if (hf.dot(Tn) < 0.6) hf.lerp(Tn, 0.5).normalize(); // (never more than a neck can turn)
        const hn = S1.copy(N).addScaledVector(hf, -N.dot(hf)).normalize(),
          hb = TMP_V.crossVectors(hn, hf);
        sh.head.quaternion.setFromRotationMatrix(M.makeBasis(hb, hn, hf));
        sh.head.scale.setScalar(R * 0.98);
      }
      if (k === 8)
        for (let i = 0; i < 2; i++) {
          const fn = sh.fins[i];
          fn.position.set(cx, cy, cz);
          fn.quaternion.setFromRotationMatrix(M.makeBasis(B, N, Tn));
          fn.scale.setScalar(R * 0.95);
          fn.children[0].rotation.z = (i ? -1 : 1) * (0.3 + 0.32 * Math.sin(sh.phi[8] - wt + (i ? Math.PI : 0)));
        }
    }
    sh.body.geometry.attributes.position.needsUpdate = true;
    sh.body.geometry.attributes.normal.needsUpdate = true;
    sh.jaw.rotation.x = 0.1 + 0.55 * smooth((h - sh.sA) / 60) * (1 - smooth((h - sh.sB + 50) / 40));
    // the sea where it leaves, and where it goes back in
    const burst = (p, big) => {
      for (let i = 0; i < 46 * big; i++)
        fx.emit(MIST, PUFF, p.x + rnd(-9, 9), 2, p.z + rnd(-9, 9), rnd(-16, 16), rnd(22, 58) * big, rnd(-16, 16), rnd(1.8, 2.8), 7, rnd(20, 30), 26, 0.55);
      for (let i = 0; i < 110 * big; i++)
        fx.emit(DROP, STREAK, p.x + rnd(-6, 6), 2, p.z + rnd(-6, 6), rnd(-30, 30), rnd(30, 84) * big, rnd(-30, 30), rnd(1.4, 2.6), 0.55, 0.3, 30, 0.35, 0.03);
      // (round 13: the foam used to go out as three RINGs, thin hard-edged hoops lying on the sea. Now each wave is a ring of soft
      //  foam puffs on the water rolling outward and spreading, torn and uneven like the real thing, with no edge to it.)
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 28; k++) {
          const a = ((k + rnd(-0.4, 0.4)) / 28) * 6.283,
            v = rnd(34, 46) * (1 + i * 0.25);
          fx.emit(
            FOAM,
            PUFF,
            p.x + Math.cos(a) * 10,
            1,
            p.z + Math.sin(a) * 10,
            Math.cos(a) * v,
            rnd(0, 1.5),
            Math.sin(a) * v,
            2.6 + i * 0.5,
            rnd(9, 12),
            rnd(28, 38),
            0,
            0.75,
            0,
            i * 0.35,
          );
        }
      S.booms.push({ x: p.x, y: 20, z: p.z, size: 1.2 * big });
    };
    const seam = (p, key) => {
      let n = due(sh, key, 34, dt);
      while (n--) fx.emit(MIST, PUFF, p.x + rnd(-8, 8), 1, p.z + rnd(-8, 8), rnd(-9, 9), rnd(8, 24), rnd(-9, 9), rnd(1.2, 2), 5, rnd(12, 18), 22, 0.7);
      n = due(sh, key + 'd', 70, dt);
      while (n--)
        fx.emit(DROP, STREAK, p.x + rnd(-8, 8), 2, p.z + rnd(-8, 8), rnd(-18, 18), rnd(14, 40), rnd(-18, 18), rnd(0.9, 1.6), 0.45, 0.25, 30, 0.3, 0.03);
    };
    if (h > sh.sA - 8 && !sh.out) {
      sh.out = true;
      burst(sh.A, 1);
    }
    if (h > sh.sA && tail < sh.sA) seam(sh.A, 'a');
    if (h > sh.sB - 6 && !sh.in) {
      sh.in = true;
      burst(sh.B, 1.15);
    }
    if (h > sh.sB && tail < sh.sB) seam(sh.B, 'b');
    // and what pours off its belly over the road: rain you drive through, and the mist it hangs in
    let n = due(sh, 'r', 280, dt);
    while (n--) {
      const s = sh.sTop + rnd(-64, 64);
      if (s > h || s < tail + 20) continue;
      sh.at(sh.pAt(s), S1);
      fx.emit(
        DROP,
        STREAK,
        S1.x + fwd.x * rnd(-6, 6),
        S1.y - R * 0.8,
        S1.z + fwd.z * rnd(-6, 6),
        sh.side.x * sh.v * 0.2 + rnd(-3, 3),
        rnd(-8, 2),
        sh.side.z * sh.v * 0.2 + rnd(-3, 3),
        rnd(1.2, 1.9),
        0.8,
        0.4,
        30,
        0.2,
        0.045,
      );
    }
    n = due(sh, 'm', 22, dt);
    while (n--) {
      const s = sh.sTop + rnd(-70, 70);
      if (s > h || s < tail + 20) continue;
      sh.at(sh.pAt(s), S1);
      fx.emit(
        MIST,
        PUFF,
        S1.x + fwd.x * rnd(-6, 6),
        S1.y - R * 0.6,
        S1.z + fwd.z * rnd(-6, 6),
        sh.side.x * sh.v * 0.3,
        -3,
        sh.side.z * sh.v * 0.3,
        rnd(1.6, 2.4),
        5,
        rnd(11, 16),
        9,
        1,
      );
    }
    if (tail > sh.sB + 20) {
      sh.grp.visible = false;
      sh.T = -1;
    }
  },
};
