// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Boreas: Avalanche ───────────────────────────────────────────────────────────────────────────────────────────────
// One slide, released once as the player comes up to the chute, that then runs on its own clock. It comes down the slope on
// one side, goes over the chute as a roof of snow and on down the other side: everything in it moves ACROSS the road, and
// all of it is fixed in the world. The release runs down the chute faster than a car, so the roof closes over ahead of you.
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

// THE FRONT AND WHAT FOLLOWS IT (round 13, FRO-R1: the roof sat solid over the car for some 1.5 km at 150 m/s, barely faster
// than a car, so the driver was never out from under its head, the fog stayed at its thickest the whole way and the masts and
// gallery posts stuck up through it). Now the slide is let go BEHIND the car and runs at 220 m/s, so it overtakes: the HEAD
// (about 200 m of solid roof) comes over and passes ahead, the whiteout is thickest for a second or two under it, a few
// seconds of spindrift follow, and behind the head the body is torn streamers of snow with the sky and the dressing showing
// through, with blowing snow round the car. Wherever something stands up through it (masts, arch feet, the stands' trestles,
// the platforms) the snow parts round it with a heaped, broken edge and powder thrown up off it; over a gallery it runs on
// over the gallery's roof, which is what those roofs are built for. The same two numbers drive the sheet's shader and the
// whiteout, so what is seen overhead and what is felt in the car agree.
const FRONT = 220,
  BODY = 0.42, // (how much of the mass is left behind the head: streamers, not a roof)
  NH = 16; // (gaps in the roof the shader is told about at once: the nearest to the car)
const tails = (ts, s, sEnd) => (1 - smooth((ts - 11) / 4)) * (1 - smooth((s - (sEnd - 560)) / 300));
const roofOf = (ts, s, sEnd) => smooth(ts / 0.35) * (BODY + (1 - BODY) * (1 - smooth((ts - 1.0) / 1.6))) * tails(ts, s, sEnd);
const whiteOf = (ts, s, sEnd) => smooth(ts / 0.3) * (0.2 + 0.8 * (1 - smooth((ts - 0.8) / 2.4))) * tails(ts, s, sEnd);
const ROOF_VERT = `attribute vec3 aP; uniform float uT, uS0, uS1; varying vec2 vUv; varying vec3 vP; varying float vD;
void main() {
  float ts = uT - abs(aP.x - uS0) / ${FRONT.toFixed(1)};
  float head = 1.0 - smoothstep(1.0, 2.6, ts);
  float I = smoothstep(0.0, 0.35, ts) * (${BODY.toFixed(2)} + ${(1 - BODY).toFixed(2)} * head) * (1.0 - smoothstep(11.0, 15.0, ts)) * (1.0 - smoothstep(uS1 - 560.0, uS1 - 260.0, aP.x));
  vP = vec3(I, aP.y, aP.z); vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv;
}`;
const ROOF_FRAG = `precision highp float; uniform sampler2D uNoise; uniform float uTime, uFog; uniform vec3 uLit; uniform vec3 uH[${NH}]; varying vec2 vUv; varying vec3 vP; varying float vD;
void main() {
  float vI = vP.x, L = vP.y; if (vI < 0.002) discard;
  float U = vUv.x - uTime * mix(15.0, 10.0, L), V = vUv.y + L * 37.0;
  float b = texture2D(uNoise, vec2(U / 46.0, V / 38.0)).r;
  float s1 = texture2D(uNoise, vec2(U / 34.0, V / 3.6) + b * 0.15).r, s2 = texture2D(uNoise, vec2(U / 11.0, V / 1.7)).r;
  float c = texture2D(uNoise, vec2(U / 7.0, V / 6.0) + 0.5).r;
  // gaps where something stands up through it: a ragged hole, the snow heaped and churned at its rim
  float h = 9.0;
  for (int i = 0; i < ${NH}; i++) { vec3 q = uH[i]; if (q.z > 0.0) h = min(h, length(vUv - q.xy) / q.z); }
  float rag = (texture2D(uNoise, vUv / 3.1 + uTime * 0.21).r - 0.5) * 0.55;
  float cut = smoothstep(0.85, 1.25, h + rag), rim = (1.0 - smoothstep(1.0, 1.9, h + rag)) * cut;
  float dens = (0.62 + 0.5 * b + 0.22 * s1 + 0.12 * c) * vP.z * mix(1.0, 0.76, L) + (vI - 1.0) * 0.8 + rim * 0.35;
  float a = smoothstep(0.42, 0.62, dens) * 0.98 * cut;
  float l = clamp(0.02 + 0.95 * s1 + 0.5 * s2 + 0.6 * (c - 0.5) + 0.5 * (b - 0.5) + rim * 0.3, 0.0, 1.0), g = dot(uLit, vec3(0.34)) * mix(1.0, 0.82, L);
  float ff = 1.0 - exp(-uFog * uFog * vD * vD);
  gl_FragColor = vec4(mix(mix(vec3(0.6, 0.67, 0.82), vec3(1.2, 1.2, 1.22), l * l) * g, vec3(0.95, 0.97, 1.0), ff) * a, a);
}`;

const SL = slots(12); // (one count for each loop below that asks whether its time is up: core/Slice.js)

export const show = {
  reach: 560,
  *setup(S) {
    // (a generator: laying the sheet of snow over the chute is a long sum, done a row at a time)
    const t = S.track,
      f = featureOf(t, 'Avalanche Chute');
    if (!f) return null;

    let u0 = Math.round(f.u0),
      u1 = u0;
    while (u0 > f.u0 - 80 && t.kc[u0 - 1] > 0.02) {
      if (spent(SL[7])) yield;
      u0--;
    }
    while (u1 < f.u0 + 1400 && u1 < t.count - 2 && t.kc[u1 + 1] > 0.02) {
      if (spent(SL[8])) yield;
      u1++;
    }
    // it comes from the higher side
    const m = frame(t, (u0 + u1) / 2);
    let src = 1;
    {
      const g = (k) => S.groundAt(m.p.x + m.r.x * k * 90, m.p.z + m.r.z * k * 90, -1e9),
        a = g(1),
        b = g(-1);
      if (isFinite(a) && isFinite(b) && b > a + 2) src = -1;
    }
    const st = [];
    for (let u = u0 + 2; u < u1; u += 8) {
      if (spent(SL[0])) yield;
      const fr = frame(t, u),
        R = 1 / fr.kc,
        ph = Math.min(2.4, fr.hw * fr.kc),
        H = R * (1 - Math.cos(ph)),
        w = R * Math.sin(ph);
      st.push({ u, s: (u - u0) * t.ds, c: fr.p.clone().addScaledVector(fr.n, H), w, r: new Vector3(fr.r.x, 0, fr.r.z).normalize(), t: fr.t });
    }
    if (!st.length) return null;
    // ONE direction for all of it, whatever the chute does under it: square across the line from the chute's top to its
    // bottom, from the higher ground to the lower. Where the chute bends, the slide does not.
    const A = st[0].c,
      B = st[st.length - 1].c,
      E = new Vector3(B.x - A.x, 0, B.z - A.z).normalize(),
      D = new Vector3(-E.z, 0, E.x);
    {
      const g = (k) => S.groundAt(m.p.x + D.x * k * 90, m.p.z + D.z * k * 90, -1e9),
        up = g(-1),
        dn = g(1);
      if (isFinite(up) && isFinite(dn) ? dn > up + 2 : src > 0 === D.dot(m.r) > 0) D.negate();
    }
    for (const q of st) {
      if (spent(SL[1])) yield;
      const k = -Math.sign(q.r.dot(D)) || 1;
      q.x = Math.abs(q.r.dot(D));
      q.lip = q.x > 0.3 ? q.c.clone().addScaledVector(q.r, k * q.w) : q.c;
      q.far = q.x > 0.3 ? q.c.clone().addScaledVector(q.r, -k * q.w) : q.c;
      q.U = q.c.dot(D);
      q.V = q.c.dot(E);
    }
    // the roof: a sheet laid out on a grid in that direction, over the chute and a way up and down the slope either side of it
    let U0 = 1e9,
      U1 = -1e9,
      V0 = 1e9,
      V1 = -1e9;
    for (const q of st) {
      if (spent(SL[2])) yield;
      U0 = Math.min(U0, q.U - q.w - 56);
      U1 = Math.max(U1, q.U + q.w + 46);
      V0 = Math.min(V0, q.V - q.w - 24);
      V1 = Math.max(V1, q.V + q.w + 24);
    }
    const sheds = S.snowSheds || [],
      DU = 6,
      DV = 8,
      NU = Math.ceil((U1 - U0) / DU),
      NV = Math.ceil((V1 - V0) / DV),
      node = [],
      pos = [],
      uvs = [],
      aP = [],
      idx = [];
    for (let b = 0; b <= NV; b++) {
      if (spent(SL[9])) yield;
      for (let a = 0; a <= NU; a++) {
        if (spent()) yield;
        const Uc = U0 + a * DU,
          Vc = V0 + b * DV;
        let best = null,
          bd = 1e18;
        for (const q of st) {
          const d = (q.U - Uc) ** 2 + (q.V - Vc) ** 2;
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
        const dist = Math.sqrt(bd),
          al = Uc - best.U,
          k = dist > 1 ? Math.abs(al) / dist : 0,
          out = Math.max(0, dist - best.w),
          reach = best.w + 12 + 34 * k;
        let y = best.c.y + 0.9 - Math.sign(al) * out * 0.34 * k,
          lift = false;
        // over a gallery it runs on over the gallery's roof, a couple of metres of it on the boards
        for (const [A, B, ridge, X] of sheds) {
          const x = D.x * Uc + E.x * Vc,
            z = D.z * Uc + E.z * Vc,
            ax = B.x - A.x,
            az = B.z - A.z,
            L2 = ax * ax + az * az || 1,
            t = Math.max(0, Math.min(1, ((x - A.x) * ax + (z - A.z) * az) / L2)),
            px = A.x + ax * t,
            pz = A.z + az * t,
            dl = Math.hypot(x - px, z - pz),
            ea = Math.max(0, -(((x - A.x) * ax + (z - A.z) * az) / Math.sqrt(L2)), ((x - B.x) * ax + (z - B.z) * az) / Math.sqrt(L2)),
            // (over the boards a couple of metres of it, falling away to the eaves; past the eaves it pours off and down to
            //  where it lies on the slope, so it is not a shelf standing out in the air)
            top = A.y + (B.y - A.y) * t + (dl < X ? ridge + 2.6 - 3.8 * (dl / X) : ridge - 1.2 - (dl - X) * 1.5),
            wgt = 1 - smooth(ea / 10);
          if (wgt > 0 && top > y) {
            y += (top - y) * wgt;
            lift = true;
          }
        }
        node.push({ U: Uc, V: Vc, y, lift, in: dist < best.w, s: best.s, m: smooth((reach - dist) / 12) });
      }
    }
    for (let L = 0; L < 2; L++) {
      if (spent(SL[3])) yield;
      const base = pos.length / 3;
      for (const q of node) {
        if (spent(SL[4])) yield;
        // (it sits on the rims and its under-layer dips just inside them: any higher and the sky showed in the gap)
        pos.push(D.x * q.U + E.x * q.V, q.y - (L ? (q.in && !q.lift ? 2.2 : 0.5) : 0), D.z * q.U + E.z * q.V);
        uvs.push(q.U, q.V);
        aP.push(q.s, L, q.m);
      }
      for (let b = 0; b < NV; b++) {
        if (spent(SL[10])) yield;
        for (let a = 0; a < NU; a++) {
          if (spent()) yield;
          const i0 = b * (NU + 1) + a,
            i1 = i0 + 1,
            i2 = i0 + NU + 1,
            i3 = i2 + 1;
          if (node[i0].m + node[i1].m + node[i2].m + node[i3].m <= 0) continue;
          idx.push(base + i0, base + i2, base + i1, base + i1, base + i2, base + i3);
        }
      }
    }
    const sg = new BufferGeometry();
    sg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    sg.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    sg.setAttribute('aP', new BufferAttribute(new Float32Array(aP), 3));
    sg.setIndex(idx);
    const sheet = new Mesh(
      sg,
      new ShaderMaterial({
        vertexShader: ROOF_VERT,
        fragmentShader: ROOF_FRAG,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
        uniforms: {
          uT: { value: -1 },
          uS0: { value: 0 },
          uS1: { value: st[st.length - 1].s },
          uTime: { value: 0 },
          uNoise: { value: noise() },
          uFog: { value: 0 },
          uLit: { value: new Vector3(1, 1, 1) },
          uH: { value: Array.from({ length: NH }, () => new Vector3()) },
        },
      }),
    );
    // what stands up through it (Frostbite.js records them: masts' legs, ice arches' feet, the stands' trestles, the platforms):
    // each a gap in the sheet, with where the snow's surface is there (for the powder thrown up off its rim)
    const holes = [];
    for (const [x, y0, z, r] of S.snowHoles || []) {
      const Uh = x * D.x + z * D.z,
        Vh = x * E.x + z * E.z;
      if (Uh < U0 || Uh > U1 || Vh < V0 || Vh > V1) continue;
      let best = null,
        bd = 1e18;
      for (const q of st) {
        const d = (q.U - Uh) ** 2 + (q.V - Vh) ** 2;
        if (d < bd) {
          bd = d;
          best = q;
        }
      }
      const a = Math.floor((Uh - U0) / DU + 0.5),
        b = Math.floor((Vh - V0) / DV + 0.5),
        nd = node[Math.max(0, Math.min(NV, b)) * (NU + 1) + Math.max(0, Math.min(NU, a))];
      if (!nd || nd.m <= 0) continue;
      holes.push({ U: Uh, V: Vh, r, x, y: nd.y, z, s: best.s });
    }
    sheet.frustumCulled = false;
    sheet.renderOrder = 21;
    sheet.visible = false;
    S.group.add(sheet);
    // clods: lumps of snow carried across in the flow and dropping out of the underside of it
    yield;
    const NB = 150,
      ig = new Geo();
    ig.rock(1, 0, 0, 0, 0xf4f8fd, 1, 0.8, 1.15, 5, 1, 0.5, 0xffffff);
    const ice = new InstancedMesh(ig.build(), S.propMat, NB);
    ice.frustumCulled = false;
    ice.castShadow = false;
    ice.instanceMatrix.setUsage(DynamicDrawUsage);
    ice.visible = false;
    S.group.add(ice);
    const blk = [];
    for (let i = 0; i < NB; i++) {
      if (spent(SL[5])) yield;
      blk.push({ p: new Vector3(), v: new Vector3(), ax: new Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), life: 0, s: 1, w: rnd(3, 9), g: 8 });
      M.makeScale(0, 0, 0);
      ice.setMatrixAt(i, M);
    }
    // the blizzard under it: twelve thousand flakes in a box that wraps round the camera, blown the way the avalanche
    // runs. All of it is done on the graphics card with the shader the falling snow already uses, and it is not drawn at
    // all until the whiteout begins
    const layer = (o) => {
      const p = S._weather(o);
      p.visible = false;
      p.userData.own = true;
      return p;
    };
    // (one layer to a slice: each is thousands of flakes given their places, and three at a go was a dropped frame)
    const bliz = [];
    for (const [o, a] of [
      [{ count: 22000, box: 52, color: [1.7, 1.8, 2.0], size: 0.7, vel: [D.x * 24, -8, D.z * 24], sway: 1.6, alpha: 0, seed: 9, streak: 0.007 }, 0.95],
      [{ count: 4000, box: 150, color: [1.6, 1.7, 1.9], size: 1.6, vel: [D.x * 30, -6, D.z * 30], sway: 4, alpha: 0, seed: 12, streak: 0.012 }, 0.7],
      // and flakes in shadow: against white air it is the darker ones you see coming at you
      [{ count: 9000, box: 40, color: [0.56, 0.63, 0.78], size: 0.6, vel: [D.x * 22, -9, D.z * 22], sway: 1.2, alpha: 0, seed: 15, streak: 0.007 }, 0.55],
    ]) {
      if (spent(SL[6])) yield;
      bliz.push([layer(o), a]);
      yield;
    }
    const veil = [
      [9, 0.32],
      [18, 0.44],
    ].map(([r, a], i) => {
      const m = new Mesh(
        new SphereGeometry(r, 20, 12),
        new ShaderMaterial({
          vertexShader: VEIL_VERT,
          fragmentShader: VEIL_FRAG,
          side: BackSide,
          transparent: true,
          depthWrite: false,
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneMinusSrcAlphaFactor,
          uniforms: {
            uNoise: sheet.material.uniforms.uNoise,
            uTime: sheet.material.uniforms.uTime,
            uA: { value: 0 },
            uWind: { value: new Vector3(D.x * (26 + i * 9), -5, D.z * (26 + i * 9)) },
          },
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 23 - i;
      m.visible = false;
      m.userData.a = a;
      S.group.add(m);
      return m;
    });
    return { u: (u0 + u1) / 2, u0, st, ice, sheet, blk, D, bliz, veil, holes, nb: 0, rumble: 0, live: 0, T: -1, armed: true };
  },
  sleep(sh, S) {
    sh.ice.visible = false;
    sh.sheet.visible = false;
    sh.T = -1;
    sh.armed = true;
    for (const s of sh.st) s.hit = false;
    if (sh.white) {
      sh.white = 0;
      whiteout(S, sh, 0);
    }
  },
  reachOf(sh) {
    return sh.st.length * 4 + 140;
  },
  tick(S, sh, fx, dt, P) {
    const d0 = P.ahead(sh.u0);
    sh.carS = -d0 * S.track.ds; // (where the car is along the chute, in the same metres as the stations' s)
    // it lets go once the player is well inside the chute, from just ahead of where they are, and runs both ways from there
    const fade = (to) => {
      const was = sh.white || 0;
      sh.white = was + (to - was) * Math.min(1, dt * (to > was ? 3.2 : 0.9));
      if (sh.white < 0.004 && to === 0) sh.white = 0;
      if (sh.white !== was) whiteout(S, sh, sh.white);
    };
    if (sh.T < 0) {
      fade(0);
      if (sh.armed && d0 < -40 && d0 > -120) {
        sh.T = 0;
        sh.armed = false;
        // (let go BEHIND the car: the head comes up from behind, passes over and runs on ahead)
        sh.s0 = Math.max(0, -d0 * S.track.ds - 120);
        const r = sh.st[Math.min(sh.st.length - 1, Math.round(sh.s0 / 16))].c;
        S.booms.push({ x: r.x, y: r.y, z: r.z, size: 1.6 });
      } else if (!sh.armed && (d0 > 60 || d0 < -1500)) sh.armed = true;
      return;
    }
    const T = (sh.T += dt),
      FLOW = 15,
      U = sh.sheet.material.uniforms;
    let under = null,
      any = false,
      uI = 0;
    sh.sheet.visible = true;
    U.uT.value = T;
    U.uS0.value = sh.s0;
    U.uTime.value = fx.time;
    U.uLit.value.copy(fx.mat.uniforms.uLit.value);
    const clod = (x, y, z, vx, vy, vz, life, size, g) => {
      const b = sh.blk[sh.nb++ % sh.blk.length];
      b.p.set(x, y, z);
      b.v.set(vx, vy, vz);
      b.life = b.span = life;
      b.s = size;
      b.g = g;
      sh.live = 3;
    };
    const D = sh.D,
      dx = D.x,
      dz = D.z,
      sEnd = sh.st[sh.st.length - 1].s;
    for (const s of sh.st) {
      const ts = T - Math.abs(s.s - sh.s0) / FRONT;
      if (ts > FLOW) continue;
      any = true;
      if (ts < 0) continue;
      // (it thins out over the last few hundred metres and is gone before the chute is: you come out of it into clear air, not out of the chute into it)
      const d = P.ahead(s.u),
        I = roofOf(ts, s.s, sEnd),
        c = s.c,
        r = s.r,
        tn = s.t,
        w = s.w,
        lip = s.lip,
        far = s.far;
      if (d > -4 && d < 6) {
        under = s;
        uI = whiteOf(ts, s.s, sEnd);
      }
      if (d < -30 || d > 230) continue;
      const fine = d < 110,
        al = () => rnd(-8, 8);
      // the leading edge: powder and clods thrown out over the gap as it arrives
      if (!s.hit) {
        s.hit = true;
        for (let i = 0; i < 6; i++) {
          const a = al();
          fx.emit(
            POWDER,
            CLOUD,
            lip.x + tn.x * a,
            c.y + rnd(2, 7),
            lip.z + tn.z * a,
            dx * rnd(26, 46),
            rnd(2, 12),
            dz * rnd(26, 46),
            rnd(1.2, 1.9),
            rnd(7, 10),
            rnd(16, 24),
            6,
            0.8,
          );
        }
        if (fine)
          for (let i = 0; i < 5; i++) {
            const a = al();
            clod(lip.x + tn.x * a, c.y + rnd(2, 5), lip.z + tn.z * a, dx * rnd(26, 40), rnd(3, 11), dz * rnd(26, 40), 1.3, rnd(0.3, 0.8), 14);
          }
      }
      // powder boiling off the lip where it leaves the slope, and thrown up where it lands on the far side
      let n = due(s, 'a', (fine ? 5 : 2) * I, dt);
      while (n--) {
        const a = al();
        fx.emit(
          POWDER,
          CLOUD,
          lip.x - dx * rnd(0, 6) + tn.x * a,
          c.y + rnd(3, 8),
          lip.z - dz * rnd(0, 6) + tn.z * a,
          dx * rnd(18, 34),
          rnd(-2, 5),
          dz * rnd(18, 34),
          rnd(1.0, 1.6),
          rnd(5, 8),
          rnd(12, 17),
          3,
          0.7,
        );
      }
      if (!fine) continue;
      n = due(s, 'b', 4 * I * s.x, dt);
      while (n--) {
        const a = al();
        fx.emit(
          POWDER,
          CLOUD,
          far.x + tn.x * a,
          c.y + rnd(0, 3),
          far.z + tn.z * a,
          dx * rnd(8, 20),
          rnd(6, 15),
          dz * rnd(8, 20),
          rnd(1.0, 1.6),
          rnd(5, 7),
          rnd(13, 18),
          7,
          0.9,
        );
      }
      // rags of it torn off the underside, going the way the flow goes
      n = due(s, 'f', 12 * I, dt);
      while (n--) {
        const a = al(),
          q = rnd(-w, w);
        fx.emit(
          POWDER,
          STREAK,
          c.x + r.x * q + tn.x * a,
          c.y + rnd(0.5, 2.6),
          c.z + r.z * q + tn.z * a,
          dx * rnd(24, 40),
          rnd(-7, 0),
          dz * rnd(24, 40),
          rnd(0.45, 0.8),
          rnd(1.2, 2.6),
          rnd(2.4, 4),
          8,
          0.6,
          rnd(0.06, 0.13),
        );
      }
      // curtains of loose snow coming down out of it into the chute
      n = due(s, 'd', 80 * I, dt);
      while (n--) {
        const a = al(),
          q = rnd(-w, w);
        fx.emit(
          SNOW,
          STREAK,
          c.x + r.x * q + tn.x * a,
          c.y + rnd(0, 2.4),
          c.z + r.z * q + tn.z * a,
          dx * rnd(3, 13),
          rnd(-17, -7),
          dz * rnd(3, 13),
          rnd(0.45, 0.8),
          rnd(0.3, 0.8),
          0.2,
          14,
          0.5,
          0.04,
        );
      }
      // and down the wall under the lip
      n = due(s, 'e', 5 * I * s.x, dt);
      while (n--) {
        const a = al();
        fx.emit(
          POWDER,
          CLOUD,
          lip.x + dx * rnd(0, 2) + tn.x * a,
          c.y + rnd(-1, 2),
          lip.z + dz * rnd(0, 2) + tn.z * a,
          dx * rnd(2, 7),
          rnd(-13, -6),
          dz * rnd(2, 7),
          rnd(0.8, 1.2),
          rnd(3, 4.5),
          rnd(8, 11),
          7,
          0.8,
        );
      }
      // clods: carried across just under the roof, and some let go of and falling in (they are gone well above the road)
      n = due(s, 'k', 9 * I, dt);
      while (n--) {
        const a = al();
        if (Math.random() < 0.6)
          clod(
            lip.x - dx * rnd(0, 4) + tn.x * a,
            c.y + rnd(0.8, 3.2),
            lip.z - dz * rnd(0, 4) + tn.z * a,
            dx * rnd(28, 42),
            rnd(-2, 3),
            dz * rnd(28, 42),
            (2 * w + 12) / 35,
            rnd(0.25, 0.75),
            5,
          );
        else {
          const q = rnd(-w + 2, w - 2);
          clod(c.x + r.x * q + tn.x * a, c.y + rnd(0.5, 2), c.z + r.z * q + tn.z * a, dx * rnd(6, 16), rnd(-8, -2), dz * rnd(6, 16), 0.85, rnd(0.2, 0.6), 20);
        }
      }
    }
    // the gaps round what stands up through it: the nearest to the car go to the shader, and where the mass is passing,
    // powder is thrown up off the heaped rim on the side it comes from and torn off downstream
    {
      const hs = sh.holes,
        me = sh.carS !== undefined ? sh.carS : 0,
        H = U.uH.value;
      hs.sort((a, b) => Math.abs(a.s - me) - Math.abs(b.s - me));
      for (let i = 0; i < NH; i++) {
        const h = hs[i];
        if (!h || Math.abs(h.s - me) > 420) {
          H[i].set(0, 0, 0);
          continue;
        }
        H[i].set(h.U, h.V, h.r);
        const ts = T - Math.abs(h.s - sh.s0) / FRONT;
        if (ts < 0 || ts > FLOW || Math.abs(h.s - me) > 260) continue;
        const I = roofOf(ts, h.s, sEnd);
        let n = due(h, 'p', (2 + h.r * 0.9) * I, dt);
        while (n--) {
          const a = rnd(0, 6.2832),
            rr = h.r * rnd(0.8, 1.3);
          fx.emit(
            POWDER,
            CLOUD,
            h.x + Math.cos(a) * rr - dx * h.r * 0.4,
            h.y + rnd(-0.5, 1.5),
            h.z + Math.sin(a) * rr - dz * h.r * 0.4,
            dx * rnd(10, 26),
            rnd(3, 9),
            dz * rnd(10, 26),
            rnd(0.9, 1.5),
            rnd(2.5, 4) + h.r * 0.4,
            rnd(7, 11) + h.r,
            4,
            0.75,
          );
        }
      }
    }
    // under it: a whiteout. The fog closes in, and the car is driving through loose snow thick enough to streak past the glass
    fade(under ? uI : 0);
    if (sh.white > 0 && P.cam) for (const m of sh.veil) m.position.copy(P.cam);
    if (under && sh.white > 0.05) {
      const q = P.pos,
        tn = under.t,
        r = under.r,
        w = sh.white;
      let n = due(sh, 'w', 900 * w, dt);
      while (n--) {
        const a = rnd(5, 85),
          b = rnd(-17, 17);
        fx.emit(
          SNOW,
          STREAK,
          q.x + tn.x * a + r.x * b,
          q.y + rnd(-1.5, 12),
          q.z + tn.z * a + r.z * b,
          dx * rnd(8, 22),
          -rnd(4, 13),
          dz * rnd(8, 22),
          rnd(0.45, 0.8),
          rnd(0.14, 0.36),
          0.1,
          10,
          0.4,
          0.03,
        );
      }
      n = due(sh, 'h', 24 * w, dt);
      while (n--) {
        const a = rnd(10, 100),
          b = rnd(-14, 14);
        fx.emit(
          VEIL,
          CLOUD,
          q.x + tn.x * a + r.x * b,
          q.y + rnd(2, 12),
          q.z + tn.z * a + r.z * b,
          dx * rnd(6, 14),
          rnd(-2, 1),
          dz * rnd(6, 14),
          rnd(1.2, 1.9),
          rnd(12, 18),
          rnd(22, 30),
          2,
          0.5,
        );
      }
    }
    if (!any && T > 1) {
      sh.T = -1;
      sh.sheet.visible = false;
      for (const s of sh.st) s.hit = false;
      return;
    }
    if (under) {
      sh.rumble -= dt;
      if (sh.rumble <= 0) {
        sh.rumble = 0.36;
        S.booms.push({ x: under.c.x, y: under.c.y, z: under.c.z, size: 0.45 });
      }
    }
    if (sh.live > 0) {
      sh.live -= dt;
      sh.ice.visible = true;
      sh.blk.forEach((b, i) => {
        if (b.life <= 0) {
          M.makeScale(0, 0, 0);
          sh.ice.setMatrixAt(i, M);
          return;
        }
        b.life -= dt;
        b.v.y -= b.g * dt;
        b.p.addScaledVector(b.v, dt);
        M.compose(b.p, Q.setFromAxisAngle(b.ax, b.life * b.w), S1.setScalar(b.s * Math.min(1, b.life * 5, (b.span - b.life) * 8 + 0.2)));
        sh.ice.setMatrixAt(i, M);
        sh.live = Math.max(sh.live, 0.1);
      });
      sh.ice.instanceMatrix.needsUpdate = true;
    } else sh.ice.visible = false;
  },
};
