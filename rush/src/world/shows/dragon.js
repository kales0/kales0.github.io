// A set piece: the show a circuit names in its `meta.theme.extras.show`. One file, found by the build (tools/registry.mjs); delete the file and
// the show is gone, and a circuit that still asks for it simply has none.
// ── Pyre: the Dragon Wakes ──────────────────────────────────────────────────────────────────────────────────────────
import { erupt, erupting } from './deeps.js';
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

// THE BODY OF A CRATER ERUPTION. The other map's eruptions (deeps.js `erupt`) are drawn for a lake the road runs beside: sparks
// half a metre long and a flash at the foot. This lake is two hundred metres down and three hundred away, where those are a
// thin scatter of dots. So each of the crater's also throws a column of molten gobs (metres across, still white hot as they
// go up and red as they come down), all at once with the blast and over the second after it, each on its own arc under the
// same gravity, and a burst of flame at its foot. It is all emitted at once (the particles' whole lives are worked out on the
// card), so it costs nothing after.
const G_LAVA = 26; // (deeps.js's gravity: what goes up comes down on the same arcs as its sparks)
function fountain(fx, e, y0) {
  // (r13: they went up as one thin stack of round blobs metres across, all from one point and only their speeds upward
  //  different: from the road, "a string of beads". Now a jet and a spray: the jet a dense core of smaller gobs drawn out by
  //  their speed, going up together and fanning a little; the spray thrown out wide and lower, each on its own arc and falling
  //  back into the lake, so the eruption has a crown that opens and comes down.)
  const v = e.v,
    k = e.kind === 1 ? 0.75 : e.kind === 3 ? 0.55 : 1,
    nJ = Math.round(78 + 22 * e.size),
    nS = Math.round(46 + 22 * e.size);
  for (let i = 0; i < nJ; i++) {
    const vy = v * rnd(0.6, 1.0),
      o = e.L ? rnd(-1, 1) * e.L : 0,
      fan = 0.03 + 0.07 * (1 - (vy / v - 0.6) / 0.4);
    fx.emit(
      EMBER,
      PUFF,
      e.x + e.cs * o + rnd(-2.5, 2.5) * k,
      y0 + 1,
      e.z + e.sn * o + rnd(-2.5, 2.5) * k,
      e.lx * rnd(0.6, 1.25) + rnd(-1, 1) * fan * v,
      vy,
      e.lz * rnd(0.6, 1.25) + rnd(-1, 1) * fan * v,
      ((2 * vy) / G_LAVA) * rnd(0.8, 0.96),
      rnd(3.5, 7.5) * k,
      rnd(1.4, 2.8) * k,
      G_LAVA,
      0.01,
      0.035,
      rnd(0, 1.3),
    );
  }
  for (let i = 0; i < nS; i++) {
    const vy = v * rnd(0.3, 0.72),
      an = rnd(0, 6.283),
      out = v * rnd(0.12, 0.26);
    fx.emit(
      EMBER,
      PUFF,
      e.x + rnd(-3, 3) * k,
      y0 + 1,
      e.z + rnd(-3, 3) * k,
      e.lx * 0.6 + Math.cos(an) * out,
      vy,
      e.lz * 0.6 + Math.sin(an) * out,
      (2 * vy) / G_LAVA,
      rnd(2, 4.2) * k,
      rnd(0.9, 1.7) * k,
      G_LAVA,
      0.01,
      0.05,
      rnd(0.1, 1.6),
    );
  }
  for (let i = 0; i < 26; i++)
    fx.emit(
      FIRE,
      PUFF,
      e.x + rnd(-6, 6),
      y0 + 2,
      e.z + rnd(-6, 6),
      rnd(-5, 5),
      rnd(12, 34),
      rnd(-5, 5),
      rnd(1.3, 2.2),
      rnd(10, 16) * k,
      rnd(30, 46) * k,
      -3,
      0.6,
      0,
      rnd(0, 1),
    );
}

export const show = {
  reach: 520,
  setup(S) {
    const t = S.track,
      f = featureOf(t, "Dragon's Spine");
    if (!f) return null;
    const bone = hex(0xb3a488),
      dbone = hex(0x5e5348),
      char = hex(0x1c1518);
    // one rib: up out of the dark under the road, round, and in over it. Right-hand side; the left is its mirror
    const arc = (th, out) => out.set(5.5 + 17.5 * Math.cos(th), -8 + 35 * Math.sin(th), 0),
      pts = [],
      vein = [];
    for (let i = 0; i <= 15; i++) pts.push(arc(-1.25 + ((Math.PI / 2 + 1.25) * i) / 15, new Vector3()));
    for (let i = 0; i <= 10; i++) {
      const th = -0.5 + ((Math.PI / 2 + 0.44) * i) / 10;
      vein.push(arc(th, new Vector3()).add(new Vector3(-Math.cos(th), -Math.sin(th) * 0.6, 0).multiplyScalar(1.5 - i * 0.09)));
    }
    const ribG = new Geo();
    ribG.add(
      tubeGeo(
        pts,
        (a) => 2.5 - 1.95 * a,
        6,
        (a, j) => mix3(mix3(char, dbone, smooth(a * 2.2)), bone, smooth(a * 1.3 - 0.2) * (j < 0.5 ? 1 : 0.55)),
      ),
      WHITE,
    );
    ribG.add(new ConeGeometry(0.62, 5, 5), 0xb3a488, 4.0, 27.2, 0, 0, 0, 1.25);
    for (let i = 0; i < 4; i++) {
      arc(-0.1 + i * 0.36, V);
      ribG.add(new ConeGeometry(0.5, 3 - i * 0.4, 4), 0x5e5348, V.x + 1.6, V.y + 0.6, 0, 0, 0, -1.3 + i * 0.3);
    }
    const stations = [];
    for (let u = Math.round(f.u0) - 4; u < f.u1 + 4; u += 9) stations.push(u);
    const n = stations.length * 2,
      ribs = new InstancedMesh(ribG.build(), S.propMat, n),
      veinMat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      veins = new InstancedMesh(
        tubeGeo(
          vein,
          (a) => 0.85 - 0.5 * a,
          5,
          () => WHITE,
        ),
        veinMat,
        n,
      );
    const rib = [];
    stations.forEach((u, i) => {
      const fr = frame(t, u),
        side = new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        sc = 0.9 + 0.16 * Math.sin(i * 0.9);
      for (const k of [1, -1]) {
        V.copy(side).multiplyScalar(k * sc);
        V3.crossVectors(V, UP).normalize().multiplyScalar(sc);
        M.makeBasis(V, V2.set(0, sc, 0), V3).setPosition(fr.p);
        ribs.setMatrixAt(rib.length, M);
        veins.setMatrixAt(rib.length, M);
        veins.setColorAt(rib.length, C.setRGB(0, 0, 0));
        rib.push({
          i: rib.length,
          u,
          heat: 0,
          lit: 0,
          tip: fr.p
            .clone()
            .addScaledVector(side, k * 4.6 * sc)
            .addScaledVector(UP, 27.5 * sc),
          road: fr.p.clone(),
        });
      }
    });
    for (const m of [ribs, veins]) {
      m.frustumCulled = false;
      m.castShadow = false;
      m.instanceMatrix.needsUpdate = true;
    }
    // the skull, reared over the road at the far end, looking back down it. Metres; +Z is where it looks
    const sk = new Geo(),
      jw = new Geo(),
      B = 0xc9bc9f,
      D = 0x6a5e52,
      K = 0x140e12;
    // (r17, the review: "a smooth pale-peach dome with two big round sockets: from the road a cartoon pig-skull, one flat colour,
    //  no weathering". Old bone now: the surface of weathered bone (`plaster`, as the dead thing's other skull), the case and the
    //  snout stained darker low down and in their hollows, a crest of bone along the crown and a ridge across the back where the
    //  neck held, heavy brows over the sockets, knuckles at the back of the jaw, and the sutures where its plates grew together
    //  wandering over the crown, dark (decals))
    sk.surf('plaster');
    sk.ball(9, 0, 3, -4, B, 1, 0.78, 1.25, 16, D);
    sk.ball(6.6, 0, 0.6, 9, B, 0.86, 0.6, 1.9, 14, D);
    sk.ball(3, 0, 3.4, 4, D, 2.2, 0.5, 1.4, 8);
    {
      // a point on the case (centre 0, 3, -4; radii 9, 7.02, 11.25) above (x, z), and the way it faces there
      const CR = [9, 7.02, 11.25],
        onCase = (x, z) => {
          const u = x / CR[0],
            w = (z + 4) / CR[2],
            y = CR[1] * Math.sqrt(Math.max(0.02, 1 - u * u - w * w)),
            n = new Vector3(x / CR[0] ** 2, y / CR[1] ** 2, (z + 4) / CR[2] ** 2).normalize();
          return [[x, 3 + y, z], n];
        };
      const crest = [];
      for (let i = 0; i <= 8; i++) {
        const z = -13.5 + i * 2.2,
          [q] = onCase(0, z);
        crest.push(new Vector3(q[0], q[1] + 0.15, q[2]));
      }
      sk.add(
        tubeGeo(
          crest,
          (a) => 0.9 * Math.sin(Math.PI * (0.15 + 0.85 * a)) + 0.2,
          5,
          () => bone,
          new Vector3(1, 0, 0),
        ),
        WHITE,
      );
      const nuch = [];
      for (let i = 0; i <= 6; i++) {
        const x = -7 + (i / 6) * 14,
          [q, n] = onCase(x, -13.2);
        nuch.push(new Vector3(q[0] + n.x * 0.2, q[1] - 1.4 + n.y * 0.2, q[2] + n.z * 0.2));
      }
      sk.add(
        tubeGeo(
          nuch,
          (a) => 0.85 - Math.abs(a - 0.5) * 0.7,
          5,
          () => dbone,
          new Vector3(0, 0, -1),
        ),
        WHITE,
      );
      for (const k of [-1, 1]) {
        sk.ball(2.7, k * 4.7, 6.0, 3.6, B, 1.25, 0.5, 0.95, 8, D); // (the brow)
        sk.rock(1.9, k * 5.6, -0.8, -12.5, D, 1, 0.8, 1.2, 61 + k, 1, 0.35); // (the knuckle at the jaw's hinge)
      }
      for (const [x, z, w, ux, uz] of [
        [0, 1.5, 4.2, 0, 1],
        [0, -7, 4.6, 0, 1],
        [-3.6, -3, 3.6, 0.35, 1],
        [3.6, -3, 3.6, -0.35, 1],
        [0, -10.5, 4.2, 1, 0.2],
        [-6.4, -6, 3.2, 0, 1],
        [6.4, -6, 3.2, 0, 1],
      ]) {
        const [q, n] = onCase(x, z);
        sk.decal('crackglow', w, w * 0.32, q[0], q[1], q[2], { n: [n.x, n.y, n.z], up: [ux, 0, uz], col: 0x3a2c22, lift: 0.04 });
      }
    }
    sk.beam(7, 0.5, 17, 0, -2.6, 9, K);
    for (const k of [-1, 1]) {
      sk.ball(3.1, k * 4.6, 3.0, 2.4, K, 0.62, 0.9, 1.1, 8);
      sk.ball(1.1, k * 1.6, 2.2, 19.5, K, 1, 0.8, 1.3, 6);
      const horn = [];
      for (let i = 0; i <= 8; i++) {
        const a = i / 8;
        horn.push(new Vector3(k * (5 + 5 * a + 3 * a * a), 7 + 9 * a - 5 * a * a, -8 - 20 * a));
      }
      sk.add(
        tubeGeo(
          horn,
          (a) => 2.3 - 2.05 * a,
          6,
          (a) => mix3(dbone, bone, a),
          new Vector3(1, 0, 0),
        ),
        WHITE,
      );
      const h2 = [];
      for (let i = 0; i <= 6; i++) {
        const a = i / 6;
        h2.push(new Vector3(k * (7.2 + 5 * a), 0.5 - 2 * a * a, -5 - 11 * a));
      }
      sk.add(
        tubeGeo(
          h2,
          (a) => 1.4 - 1.25 * a,
          5,
          (a) => mix3(dbone, bone, a),
          new Vector3(0, 1, 0),
        ),
        WHITE,
      );
      for (let i = 0; i < 9; i++) {
        const big = i === 7 || i === 2;
        sk.add(
          new ConeGeometry(big ? 0.75 : 0.5, big ? 5 : 2.6 + (i % 2) * 0.8, 5),
          0xfff4dc,
          k * (4.6 - Math.max(0, i - 4) * 0.55),
          -2.6 - (big ? 2.5 : 1.3),
          2.5 + i * 2.05,
          Math.PI,
          0,
          0,
        );
        if (i < 8) jw.add(new ConeGeometry(0.5, 2.4 + (i % 3) * 0.6, 5), 0xfff4dc, k * (4.1 - Math.max(0, i - 4) * 0.5), 1.6, 5 + i * 2.0, 0, 0, 0);
      }
      jw.ball(2.2, k * 4.6, 0.6, -1, D, 0.5, 1.6, 0.9, 6);
    }
    jw.ball(5.6, 0, -0.6, 10, B, 0.82, 0.3, 1.95, 10, D);
    jw.beam(6.4, 0.4, 15, 0, 0.5, 9.5, K);
    // the neck, going down and away behind it into the dark
    {
      const nk = [];
      for (let i = 0; i <= 10; i++) {
        const a = i / 10;
        nk.push(new Vector3(72 * a * a, -3 - 18 * a - 64 * a * a, -11 - 58 * a));
      }
      sk.add(
        tubeGeo(
          nk,
          (a) => 4.6 - 1.6 * a,
          7,
          (a, j) => mix3(dbone, bone, j < 0.5 ? 0.8 : 0.2),
        ),
        WHITE,
      );
      for (let i = 1; i < 10; i++) {
        const q = nk[i];
        sk.ball(3.4 - i * 0.12, q.x, q.y + 2.6, q.z, D, 1, 0.9, 1.5, 6, B);
        sk.add(new ConeGeometry(1.2, 8 - i * 0.4, 5), B, q.x - 1, q.y + 7.5, q.z - 1.5, -0.5, 0, 0.3);
      }
    }
    const us = Math.round(f.u1) + 64,
      fs = frame(t, us),
      back = new Vector3(-fs.t.x, 0, -fs.t.z).normalize();
    const skull = new Group(),
      hot = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: 0x000000 }),
      eg = new Geo();
    for (const k of [-1, 1]) eg.ball(1.7, k * 4.5, 3.0, 3.2, [1, 0.42, 0.06], 0.6, 0.9, 1, 7);
    eg.ball(3.2, 0, -1.2, 1.5, [1, 0.5, 0.1], 1, 0.7, 1.6, 8);
    const jaw = new Mesh(jw.build(), S.propMat);
    jaw.position.set(0, -3.4, -3);
    skull.add(new Mesh(sk.build(), S.propMat), new Mesh(eg.build(), hot), jaw);
    const sd = new Vector3(fs.r.x, 0, fs.r.z).normalize();
    let lat = 42;
    {
      const q = (k) => {
        V.copy(fs.p).addScaledVector(sd, k * 42);
        return S.roadNear(V.x, fs.p.y - 50, fs.p.y + 70, V.z, 40);
      };
      if (q(1) && !q(-1)) lat = -42;
    }
    skull.position.copy(fs.p).addScaledVector(sd, lat).addScaledVector(UP, 33);
    skull.scale.setScalar(1.45);
    if (lat > 0) skull.scale.x = -1.45; // it stands beside the road and looks across it, back down the way the cars come
    back
      .multiplyScalar(125)
      .addScaledVector(sd, -lat * 1.45)
      .normalize();
    skull.traverse((o) => {
      o.frustumCulled = false;
      o.castShadow = false;
    });
    const grp = new Group();
    grp.add(ribs, veins, skull);
    grp.visible = false;
    S.group.add(grp);
    return { u: (f.u0 + f.u1) / 2 + 30, rib, ribs, veins, skull, jaw, hot, yaw: Math.atan2(back.x, back.z), us, roadY: fs.p.y + 0.6, roar: -1, wake: 0, grp };
  },
  sleep(sh) {
    sh.grp.visible = false;
  },
  // THE CRATER'S LAKE THROWS FIRE (the owner, 13 December: "some jumping lava explosions (you can copy those from the other map
  // too including their sounds)"). They ARE the other map's: shows/deeps.js `erupt` (a fountain, a fissure, a burst or a
  // geyser, no two alike, each heard going up and heard again when what it threw comes down). While the player is within
  // 750 m of the crater one goes up somewhere on the lake every few seconds, big ones: the lake is two hundred metres down.
  always(S, sh, fx, dt, P) {
    // (`P.pos` is where the player is: P has no x and z of its own. Written as P.x, the distance was NaN and not one eruption
    //  ever went up: that is why none was ever seen.)
    if (!S.C || !S.lakeY || !P || !P.pos) return;
    const cr = sh.crater || (sh.crater = { erupts: [], backs: [], S, ringY: S.lakeY, idle: 1.5 });
    cr.cam = P.cam;
    P = P.pos;
    // (SEEN FROM THE ROAD: from the Caldera Ring the driver sees only the air over the far wall AHEAD, 130 m and more out from
    //  the middle and 150-350 m up, never the lake (props/cinderAir.js). So two in three go up at the edge of the lake under that
    //  stretch of wall, tall enough to stand up into it, leaning out towards the wall; and they come every second or two.)
    const pa = Math.atan2(P.z - S.C.z, P.x - S.C.x);
    if (cr.pa !== undefined) {
      const da = Math.atan2(Math.sin(pa - cr.pa), Math.cos(pa - cr.pa));
      if (Math.abs(da) > 1e-5) cr.dir = Math.sign(da);
    }
    cr.pa = pa;
    if ((P.x - S.C.x) ** 2 + (P.z - S.C.z) ** 2 < 750 * 750 && (cr.idle -= dt) <= 0) {
      // (r13: caught in one still in ten from the seat. More of them, more of them where the driver looks, and taller, so the
      //  crown of each stands up into the air over the far wall: 220-320 m)
      cr.idle = 0.6 + Math.random() * 1.1;
      const seen = Math.random() < 0.78,
        a = seen ? pa + (cr.dir || 1) * (0.45 + Math.random() * 0.9) : Math.random() * 6.283,
        r = (S.lakeR || 50) * (seen ? 0.72 + Math.random() * 0.2 : Math.sqrt(Math.random()) * 0.82),
        x = S.C.x + Math.cos(a) * r,
        z = S.C.z + Math.sin(a) * r,
        n = cr.erupts.length;
      erupt(cr, x, z, 2.4 + Math.random() * 2, seen ? 220 + Math.random() * 100 : 80 + Math.random() * 120, 0, -1, S.lakeY);
      const e = cr.erupts[n];
      if (e) {
        if (seen) {
          e.lx = Math.cos(a) * 0.13 * e.v;
          e.lz = Math.sin(a) * 0.13 * e.v;
        }
        fountain(fx, e, S.lakeY);
      }
    }
    if (cr.erupts.length || cr.backs.length) erupting(cr, fx, dt, null);
  },
  tick(S, sh, fx, dt, P) {
    sh.grp.visible = true;
    let dirty = false;
    // fire runs up the ribs, a pair at a time, just ahead of the car
    for (const r of sh.rib) {
      const d = P.ahead(r.u);
      if (!r.done && d > -2 && P.eta(r.u) < 0.8) {
        r.done = true;
        r.lit = 3.2;
        const p = r.tip;
        for (let i = 0; i < 9; i++)
          fx.emit(
            FIRE,
            PUFF,
            p.x + rnd(-1, 1),
            p.y + rnd(-2, 1),
            p.z + rnd(-1, 1),
            rnd(-4, 4),
            rnd(10, 24),
            rnd(-4, 4),
            rnd(0.5, 0.9),
            2.0,
            rnd(4, 6), // (r17: the burst a little smaller: it was 6-9 m balls)
            -6,
            1.2,
          );
        for (let i = 0; i < 14; i++) fx.emit(EMBER, STREAK, p.x, p.y, p.z, rnd(-16, 16), rnd(6, 34), rnd(-16, 16), rnd(0.7, 1.5), 0.32, 0.1, 16, 0.6, 0.02);
        fx.emit(HEAT, DISC, r.road.x, r.road.y + 0.5, r.road.z, 0, 1, 0, 1.5, 30, 52);
      } else if (r.done && (d < -170 || d > 430)) {
        r.done = false;
        r.lit = 0;
      }
      const want = r.lit > 0 ? 1 : r.done ? 0.16 : 0,
        h0 = r.heat;
      r.lit -= dt;
      r.heat += (want - r.heat) * Math.min(1, dt * (want > r.heat ? 9 : 0.6));
      if (Math.abs(r.heat - h0) > 1e-4) {
        const h = r.heat;
        sh.veins.setColorAt(r.i, C.setRGB(Math.pow(h, 1.3) * 3.4, Math.pow(h, 2.4) * 0.95, Math.pow(h, 4) * 0.12));
        dirty = true;
      }
      if (r.lit > 0) {
        // (r17, the review: "round puffs of orange cloud, cotton-ball fireballs, not flames licking up". The burning that follows
        //  the burst: twice as many puffs, a third the size, rising faster and dying sooner, so they stream up off the bone's point
        //  in tongues and do not swell into balls)
        let n = due(r, 'f', 34, dt);
        while (n--)
          fx.emit(
            FIRE,
            PUFF,
            r.tip.x + rnd(-0.7, 0.7),
            r.tip.y + rnd(-1.2, 0),
            r.tip.z + rnd(-0.7, 0.7),
            rnd(-1.2, 1.2),
            rnd(12, 20),
            rnd(-1.2, 1.2),
            rnd(0.3, 0.55),
            1.4,
            rnd(1.6, 2.6),
            -8,
            1.4,
          );
      }
    }
    if (dirty) sh.veins.instanceColor.needsUpdate = true;
    // the skull: its eyes come up as the fire reaches it, it lifts, and it answers
    const e = P.eta(sh.us),
      d = P.ahead(sh.us),
      near = d > -6 && e < 5.2;
    sh.wake = Math.max(0, Math.min(6, sh.wake + dt * (near || sh.roar >= 0 ? 1 : -0.35)));
    if (sh.roar < 0 && !sh.roared && d > 4 && e < 3.4) {
      sh.roar = 0;
      sh.roared = true;
      S.booms.push({ x: sh.skull.position.x, y: sh.skull.position.y, z: sh.skull.position.z, size: 1.6 });
    }
    if (sh.roared && sh.roar < 0 && (d < -220 || d > 460)) sh.roared = false;
    const k = smooth(sh.wake / 1.6),
      DUR = 3.3;
    let open = 0,
      lunge = 0;
    if (sh.roar >= 0) {
      sh.roar += dt;
      open = smooth(sh.roar / 0.3) * (1 - smooth((sh.roar - DUR) / 0.5));
      lunge = Math.sin(Math.min(1, sh.roar / 0.5) * Math.PI) * 0.5 + open * 0.5;
      if (sh.roar > DUR + 0.6) sh.roar = -1;
    }
    const sk = sh.skull;
    sk.rotation.set(0.62 - 0.46 * k - 0.05 * lunge + Math.sin(sh.wake * 1.3) * 0.02 * k, sh.yaw + Math.sin(sh.wake * 0.8) * 0.05 * k, 0, 'YXZ');
    sh.jaw.rotation.x = 0.06 + 0.5 * open;
    const glow = k * (0.7 + 0.3 * Math.sin(sh.wake * 17)) * 4 + open * 5;
    sh.hot.color.setRGB(glow, glow, glow);
    if (open > 0.5 && sh.roar < DUR) {
      // a river of fire down the road, over the top of the cars coming up it
      sk.updateMatrixWorld();
      const m = V.set(0, -2.6, 12).applyMatrix4(sk.matrixWorld),
        a = V2.set(0, 0.03, 1).transformDirection(sk.matrixWorld),
        mx = m.x,
        my = m.y,
        mz = m.z,
        ax = a.x,
        ay = a.y,
        az = a.z;
      let n = due(sh, 'b', 105, dt);
      while (n--) {
        const v = rnd(84, 120);
        fx.emit(
          FIRE,
          PUFF,
          mx + rnd(-3, 3),
          my + rnd(-2, 2),
          mz + rnd(-3, 3),
          ax * v + rnd(-11, 11),
          ay * v + rnd(-8, 8),
          az * v + rnd(-11, 11),
          rnd(1.1, 1.7),
          4.5,
          rnd(14, 21),
          -4,
          0.55,
        );
      }
      n = due(sh, 'c', 40, dt);
      while (n--) {
        const v = rnd(110, 140);
        fx.emit(CORE, PUFF, mx, my, mz, ax * v + rnd(-5, 5), ay * v + rnd(-5, 5), az * v + rnd(-5, 5), rnd(0.4, 0.7), 3.6, 8, 0, 0.9);
      }
      n = due(sh, 'e', 80, dt);
      while (n--) {
        const v = rnd(60, 120);
        fx.emit(EMBER, STREAK, mx, my, mz, ax * v + rnd(-22, 22), ay * v + rnd(-16, 22), az * v + rnd(-22, 22), rnd(0.8, 1.7), 0.34, 0.1, 12, 0.7, 0.02);
      }
      n = due(sh, 'g', 4, dt);
      while (n--) {
        const q = rnd(30, 110);
        fx.emit(HEAT, DISC, mx + ax * q, sh.roadY, mz + az * q, 0, 1, 0, 0.9, 40, 64);
      }
    }
  },
};
