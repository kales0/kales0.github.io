// THE COLOSSUS — what sleeps under the viaduct on Boreas. Not something the road was built on: the road stands on its own piers,
// and this came afterwards and lay down through them, because the ice is thin there and the water under it is warm.
//
// A leviathan a third of a mile long, woven under the road so that most of it is beside the road and not under it, where it can
// be seen: its TAIL stands out of the floe on the left as you climb, and lifts and falls; a coil of its body rises on the left,
// another goes under the road between the piers, a third lies along the right with a sail of spines on it as high as the road;
// and its HEAD is up out of the ice on the right where the road leaves for the jump, level with the cars, and it watches them
// come: turns to follow, lifts, and opens its mouth as they go by. Lights run down the whole length of it, and breathe.
//
// Everything is placed from the road as built (S.frame), and nothing here is inside out: the hide is drawn from both sides.
import { spent, slots } from '../core/Slice.js';
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3 } from 'three';
import { wing, vnoise } from './Beasts.js';

const SL = slots(17); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const UP = new Vector3(0, 1, 0);
const HIDE = [0.1, 0.165, 0.27],
  BACK = [0.045, 0.07, 0.125],
  BELLY = [0.5, 0.52, 0.68],
  MOUTH = [0.5, 0.1, 0.17],
  GUM = [0.3, 0.07, 0.13],
  TOOTH = [0.88, 0.84, 0.72],
  HORN = [0.2, 0.24, 0.34];
const GLOW = [0.35, 2.3, 3.0],
  GLOW2 = [2.8, 0.45, 2.1],
  EYE = [3.2, 2.5, 0.5],
  SAIL = [0.06, 0.34, 0.42],
  SAIL2 = [0.1, 0.62, 0.66];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sm = (t) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const table = (xs, ys) => (x) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++)
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + (ys[i] - ys[i - 1]) * sm(t);
    }
  return ys[ys.length - 1];
};

/** Loose triangles, flat shaded: spikes (teeth, spines, horns), gems (lights), and plain quads (membrane). */
class Tris {
  constructor(tagged = false) {
    this.p = [];
    this.c = [];
    this.t = tagged ? [] : null;
    this.tag = [0, 0, 0, 0]; // (the body's sway: where along it a vertex is, how much it moves, and its side; see `sway`)
  }
  tri(a, b, c, col, col2 = col, col3 = col2, tags = null) {
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.c.push(...col, ...col2, ...col3);
    if (this.t) for (let k = 0; k < 3; k++) this.t.push(...(tags ? tags[k] : this.tag));
  }
  quad(a, b, c, d, col, col2 = col, ta = null, tb = null) {
    this.tri(a, b, c, col, col, col2, ta && [ta, tb, tb]);
    this.tri(a, c, d, col, col2, col2, ta && [ta, tb, ta]);
  }
  /** A spike from `base` along `dir`, `h` long and `w` across at the foot, four-sided. */
  spike(base, dir, h, w, col, tip = col) {
    const d = dir.clone().normalize(),
      s = new Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new Vector3(1, 0, 0) : UP).normalize(),
      t = new Vector3().crossVectors(d, s),
      top = base.clone().addScaledVector(d, h),
      q = [];
    for (let k = 0; k < 4; k++) {
      const a = k * 1.5708 + 0.785;
      q.push(
        base
          .clone()
          .addScaledVector(s, Math.cos(a) * w)
          .addScaledVector(t, Math.sin(a) * w),
      );
    }
    for (let k = 0; k < 4; k++) this.tri(q[k], q[(k + 1) % 4], top, col, col, tip);
  }
  /** A light: an octahedron, r across, flattened by `flat` along `n`. */
  gem(c, r, col, n = UP, flat = 1) {
    const d = n.clone().normalize(),
      s = new Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new Vector3(1, 0, 0) : UP).normalize(),
      t = new Vector3().crossVectors(d, s),
      P = (a, b, e) =>
        c
          .clone()
          .addScaledVector(s, a * r)
          .addScaledVector(t, b * r)
          .addScaledVector(d, e * r * flat);
    const top = P(0, 0, 1),
      bot = P(0, 0, -1),
      ring = [P(1, 0, 0), P(0, 1, 0), P(-1, 0, 0), P(0, -1, 0)];
    for (let k = 0; k < 4; k++) {
      this.tri(ring[k], ring[(k + 1) % 4], top, col);
      this.tri(ring[(k + 1) % 4], ring[k], bot, col);
    }
  }
  get empty() {
    return !this.p.length;
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    if (this.t) g.setAttribute('aBody', new BufferAttribute(new Float32Array(this.t), 4));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

export function* buildColossus(S, sp, tk) {
  const ds = S.track.ds,
    uM = (sp.u0 + sp.u1) / 2,
    fm = S.frame(uM),
    T = new Vector3(fm.t.x, 0, fm.t.z).normalize(),
    X = new Vector3(fm.r.x, 0, fm.r.z).normalize();
  if (spent()) yield;
  const hide = S.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.04, side: DoubleSide, envMapIntensity: 1.15 }));
  if (spent()) yield;
  const glowMat = S.glowMat.clone();
  if (spent()) yield;
  glowMat.side = DoubleSide;
  S.gfx.register(glowMat);
  // THE BODY BREATHES: a slow wave goes along it from the tail to the head, each coil lifting two metres and swinging more than one as it
  // passes and settling again (`sway`, the same sum here and in the vertex shader). Where it goes through the ice it does not
  // move (the weight in `aBody.y` is nothing at the ice), and the head goes with the end of the neck. Every vertex of the body,
  // its spines, sail and lights carries `aBody` = (metres along the body, weight, side x, side z).
  if (spent()) yield;
  const uBodyT = { value: 0 },
    SWAY = `
      float bPh = uBodyT * 0.62 - aBody.x * 0.04;
      transformed += aBody.y * (vec3(0.0, 2.0 * sin(bPh), 0.0) + vec3(aBody.z, 0.0, aBody.w) * (1.3 * sin(bPh - 1.4)));`,
    swayHook = (key) => ({
      hook(sh) {
        sh.uniforms.uBodyT = uBodyT;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec4 aBody;\nuniform float uBodyT;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>' + SWAY);
      },
      key: () => key,
    }),
    sway = (out, t, s, w, ax, az) => {
      const ph = t * 0.62 - s * 0.04,
        k = w * 1.3 * Math.sin(ph - 1.4);
      return out.set(ax * k, w * 2 * Math.sin(ph), az * k);
    };
  const bodyMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.04, side: DoubleSide, envMapIntensity: 1.15 }),
    bodyGlow = S.glowMat.clone(),
    bodyDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  for (const [m, k] of [
    [bodyMat, 'colbody'],
    [bodyGlow, 'colbodyglow'],
    [bodyDepth, 'colbodydepth'],
  ]) {
    const h = swayHook(k);
    m.onBeforeCompile = h.hook;
    m.customProgramCacheKey = h.key;
  }
  bodyGlow.side = DoubleSide;
  S.gfx.register(bodyMat);
  S.gfx.register(bodyGlow);
  /** A point `lat` metres right of the road at `m` metres along from the middle of the Colossus, at height y. */
  if (spent()) yield;
  const at = (m, lat, y = 0) => {
    const f = S.frame(uM + m / ds);
    return new Vector3(f.p.x + X.x * lat, y, f.p.z + X.z * lat);
  };
  if (spent()) yield;
  const half = ((sp.u1 - sp.u0) * ds) / 2;
  if (spent()) yield;
  const Y0 = (() => {
    let y = 0,
      n = 0;
    for (const [m, l] of [
      [0, 70],
      [0, -70],
      [half, 60],
      [-half, -60],
    ]) {
      const p = at(m, l);
      y += Math.max(0, S.groundAt(p.x, p.z));
      n++;
    }
    return y / n;
  })();
  if (spent()) yield;
  const solids = new Tris(true),
    lights = new Tris(true),
    ice = new Tris(),
    root = new Group();
  if (spent()) yield;
  S.group.add(root);
  if (spent()) yield;
  const add = (geo, mat = hide, parent = root, cast = true) => {
    const m = new Mesh(geo, mat),
      lit = mat === hide || mat === bodyMat;
    m.castShadow = cast && lit;
    m.receiveShadow = lit;
    if (mat === bodyMat) m.customDepthMaterial = bodyDepth;
    parent.add(m);
    return m;
  };
  if (spent()) yield;
  const mark = (p, r) => {
    for (const [dx, dz] of [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ]) {
      S.occ._mark(p.x + dx, p.z + dz, Y0 - 2, false);
      S.occ._mark(p.x + dx, p.z + dz, p.y + r + 4, false);
    }
  };

  /** A length of body along a centre line: scaled plates down the back, pale underneath, lights down both flanks. `loc`: stations are in a group's own space. */
  if (spent()) yield;
  const tube = (pts, rad, { spots = true, tris = lights, loc = false, K = 20, phase = 0, tag = null } = {}) => {
    const n = pts.length - 1,
      st = pts.map((p, i) => {
        const tg = new Vector3().subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize();
        let a = new Vector3().crossVectors(UP, tg);
        if (a.lengthSq() < 1e-4) a.copy(loc ? new Vector3(1, 0, 0) : X);
        a.normalize();
        return { p, a, b: new Vector3().crossVectors(tg, a).normalize(), tg, q: i / n, r: rad(i / n), i };
      });
    const geo = S._loft(
      st,
      (i, s) => {
        const out = [];
        for (let j = 0; j < K; j++) {
          const an = (j / K) * 6.2832,
            c = Math.cos(an),
            sn = Math.sin(an),
            plate =
              (0.86 + 0.1 * Math.sin(s.i * 2.4 + j * 1.3 + phase) + (s.i % 2 ? 0.04 : 0)) *
              (0.86 + 0.28 * vnoise(s.p.x * 0.09 + c * 1.7, s.p.y * 0.09 + sn * 1.7, s.p.z * 0.09)); // (mottled, not striped)
          const col = sn > 0.3 ? mix(HIDE, BACK, (sn - 0.3) / 0.7) : sn < -0.25 ? mix(HIDE, BELLY, (-sn - 0.25) / 0.75) : HIDE;
          out.push([c * s.r * 1.06, sn * s.r * 0.9 * (sn > 0.9 ? 1.1 : 1), col[0] * plate, col[1] * plate, col[2] * plate]);
        }
        return out;
      },
      { closed: true },
    );
    if (spots)
      st.forEach((s, i) => {
        if (spots === true ? i % 2 || i < 1 || i > n - 1 : !spots(i)) return;
        if (tag) tris.tag = tag(i);
        for (const k of [-1, 1]) {
          const c = s.p
            .clone()
            .addScaledVector(s.a, k * s.r * 1.07)
            .addScaledVector(s.b, s.r * 0.12);
          tris.gem(c, 0.42 + s.r * 0.07, (i / 2) % 3 ? GLOW : GLOW2, s.a, 0.35);
          tris.gem(
            c
              .clone()
              .addScaledVector(s.b, -s.r * 0.36)
              .addScaledVector(s.tg, 1.4),
            0.2 + s.r * 0.035,
            GLOW,
            s.a,
            0.35,
          );
        }
      });
    return { geo, st };
  };
  // ── the head ──
  if (spent()) yield;
  const HL = 46,
    zs = [0, 5, 12, 22, 32, 40, 46],
    Wd = table(zs, [7.5, 10.4, 11.4, 9.4, 7.0, 5.0, 2.0]),
    Ht = table(zs, [6.8, 9.4, 9.0, 7.0, 5.2, 3.7, 1.3]),
    Dp = table(zs, [4.6, 5.6, 5.0, 4.0, 3.0, 2.2, 0.9]);
  if (spent()) yield;
  const HS = 1.22,
    B = at(half + 26, 54, Y0),
    face = T.clone().multiplyScalar(-0.966).addScaledVector(X, -0.259).normalize(),
    P = new Vector3(B.x, fm.p.y + 7, B.z).addScaledVector(face, 15),
    yaw0 = Math.atan2(face.x, face.z); // (its head hangs seven metres over the level of the road, beside it)
  if (spent()) yield;

  // ── the body ──
  const under = fm.p.y - 1.3,
    pk1 = Math.min(Y0 + 13, under - 2.6 - 8 * 0.9); // (the coil under the road: as high as it stood, well clear of the deck)
  // ONE centre line, from the root of the tail to the back of the skull: built from the head backwards by bending a heading
  // through a table of curvature (metres from the head, 1/radius), as a swimming snake's body is shaped, so every length of it
  // that shows is an arc of the same curve and nothing meets at a corner. (Until 16 December it was four straight lengths laid
  // at right angles, each lifted on its own, and a neck that went straight up and folded over: the owner's "his body turns to
  // abrutpy here", "something is very wrong with his neck here".) From the head: the neck coils round on a radius of 20 m as
  // it comes up out of the ice, a long bow carries the sail, the body crosses under the road at about 65 degrees between the
  // piers, turns back along the left and bows out to the root of the tail (each coil that shows bent one way only).
  if (spent()) yield;
  const KN = [
      [0, 0],
      [6, 0],
      [10, 0.05],
      [60, 0.05],
      [66, 0.012],
      [166, 0.012],
      [172, 0],
      [232, 0],
      [238, -0.024],
      [272, -0.024],
      [278, 0.012],
      [366, 0.012],
    ],
    LB = 365,
    kAt = (s) => {
      for (let i = 1; i < KN.length; i++) if (s <= KN[i][0]) return KN[i - 1][1] + ((KN[i][1] - KN[i - 1][1]) * (s - KN[i - 1][0])) / (KN[i][0] - KN[i - 1][0]);
      return KN[KN.length - 1][1];
    },
    Xp = X.clone().addScaledVector(T, -X.dot(T)).normalize(),
    C0 = P.clone().addScaledVector(face, 1), // (the neck ends inside the skull)
    plan = [];
  {
    let th = Math.atan2(-face.dot(Xp), -face.dot(T)),
      x = C0.x,
      z = C0.z;
    for (let i = 0; i <= LB; i++) {
      if (spent(SL[2])) yield;
      plan.push([x, z]);
      let k = 0;
      for (let j = -4; j <= 4; j++) k += kAt(Math.max(0, i + j + 0.5)) / 9; // (the table's corners rounded over nine metres)
      th += k;
      x += T.x * Math.cos(th) + Xp.x * Math.sin(th);
      z += T.z * Math.cos(th) + Xp.z * Math.sin(th);
    }
    plan.reverse(); // (from here on, metres from the root of the tail)
  }
  // where it goes under the road: the height of every coil is laid from there, so the coil under the road peaks under it
  if (spent()) yield;
  let sc = 0;
  for (let i = 1; i <= LB; i++) {
    const l0 = (plan[i - 1][0] - fm.p.x) * Xp.x + (plan[i - 1][1] - fm.p.z) * Xp.z,
      l1 = (plan[i][0] - fm.p.x) * Xp.x + (plan[i][1] - fm.p.z) * Xp.z;
    if (l0 * l1 <= 0) sc = i - 1 + l0 / (l0 - l1 || 1);
  }
  // its height: one wave, three coils out of the ice and the back two metres under it between them, then the neck up to the head
  const HW = 44,
    YN = [
      [0, -7.5],
      [Math.max(4, sc - 3 * HW), -10.5],
      [sc - 2 * HW, 9],
      [sc - HW, -10.5],
      [sc, pk1 - Y0],
      [sc + HW, -10.5],
      [sc + 2 * HW, 10],
      [sc + 3 * HW, -10.5],
      [LB, C0.y - Y0],
    ],
    yAt = (s) => {
      for (let i = 1; i < YN.length; i++)
        if (s <= YN[i][0])
          return Y0 + YN[i - 1][1] + ((YN[i][1] - YN[i - 1][1]) * (1 - Math.cos((Math.PI * (s - YN[i - 1][0])) / (YN[i][0] - YN[i - 1][0])))) / 2;
      return C0.y;
    },
    rAt = table([0, sc - 2 * HW, sc, sc + 3 * HW, LB - 30, LB], [7.6, 8.2, 8.5, 9, 7.4, 6.8]), // (one girth, kept through every bend)
    sSail = [sc + HW, sc + 3 * HW];
  // stations every 2.5 m along the body itself (not its plan)
  if (spent()) yield;
  const pts = [],
    sOf = [];
  {
    let acc = 0,
      next = 0,
      prev = null;
    for (let i = 0; i <= LB * 4; i++) {
      if (spent(SL[10])) yield;
      const s = i / 4,
        j = Math.min(LB - 1, Math.floor(s)),
        f = s - j,
        p = new Vector3(plan[j][0] + (plan[j + 1][0] - plan[j][0]) * f, yAt(s), plan[j][1] + (plan[j + 1][1] - plan[j][1]) * f);
      if (prev) acc += p.distanceTo(prev);
      prev = p;
      if (acc >= next || i === LB * 4) {
        pts.push(p);
        sOf.push(s);
        next = acc + 2.5;
      }
    }
  }
  if (spent()) yield;
  const NS = pts.length - 1,
    gr = pts.map((p) => S.groundAt(p.x, p.z)),
    shows = (i) => pts[i].y + rAt(sOf[i]) > gr[i] - 0.4, // (any of it above the ice)
    // (how much each station sways: nothing where its middle is at the ice or under it, all of it a body's depth above)
    tags = pts.map((p, i) => {
      const a = new Vector3().crossVectors(UP, new Vector3().subVectors(pts[Math.min(NS, i + 1)], pts[Math.max(0, i - 1)])).normalize();
      return [sOf[i], sm((p.y - gr[i]) / (rAt(sOf[i]) * 0.9)), a.x, a.z];
    }),
    { geo: bodyGeo, st } = tube(pts, (q) => rAt(sOf[Math.round(q * NS)]), {
      phase: 2,
      spots: (i) => i % 2 === 0 && pts[i].y + rAt(sOf[i]) * 0.3 > gr[i] + 0.4,
      tag: (i) => tags[i],
    });
  {
    const K = bodyGeo.attributes.position.count / (NS + 1),
      ab = new Float32Array(bodyGeo.attributes.position.count * 4);
    for (let i = 0; i <= NS; i++) for (let j = 0; j < K; j++) ab.set(tags[i], (i * K + j) * 4);
    bodyGeo.setAttribute('aBody', new BufferAttribute(ab, 4));
  }
  add(bodyGeo, bodyMat);
  if (spent()) yield;
  for (let i = 0; i <= NS; i += 2) {
    if (spent(SL[0])) yield;
    if (shows(i)) mark(pts[i], rAt(sOf[i]));
  }
  // is a point of the ice under the body (where nothing stands)?
  const underBody = (x, z, pad) => {
    for (let i = 0; i <= NS; i++) {
      const r = rAt(sOf[i]);
      if (pts[i].y - r * 0.9 < gr[i] + 4 && (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2 < (r * 1.06 + pad) ** 2) return true;
    }
    return false;
  };
  /** Where it goes through the ice: black water, the floe broken and stood on end round it; an oval, as long as the body cuts the ice. */
  if (spent()) yield;
  const hole = (c, dir, along, across) => {
    const u = new Vector3(dir.x, 0, dir.z).normalize(),
      v = new Vector3(-u.z, 0, u.x),
      g = (x, z) => S.groundAt(x, z) + 0.14,
      cc = new Vector3(c.x, g(c.x, c.z), c.z),
      ring = [];
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * 6.2832,
        w = 0.9 + 0.2 * Math.sin(k * 2.7 + c.x),
        x = cc.x + (u.x * Math.cos(a) * along + v.x * Math.sin(a) * across) * w,
        z = cc.z + (u.z * Math.cos(a) * along + v.z * Math.sin(a) * across) * w;
      ring.push(new Vector3(x, g(x, z), z));
    }
    for (let k = 0; k < 18; k++) ice.tri(cc, ring[k], ring[(k + 1) % 18], [0.01, 0.035, 0.06]);
    for (let k = 0; k < 12; k++) {
      const a = k * 0.5236 + c.x * 0.01,
        d = 4.5 + (k % 3) * 1.6,
        x = cc.x + u.x * Math.cos(a) * (along + d) + v.x * Math.sin(a) * (across + d),
        z = cc.z + u.z * Math.cos(a) * (along + d) + v.z * Math.sin(a) * (across + d);
      if (!underBody(x, z, 2.5)) S.sc.add('hummock', x, S.groundAt(x, z) - 0.2, z, a * 3.1, 1.1 + (k % 3) * 0.35);
    }
  };
  for (let i = 1; i <= NS; i++) {
    if (spent(SL[1])) yield;
    const d0 = pts[i - 1].y - gr[i - 1],
      d1 = pts[i].y - gr[i];
    if (d0 * d1 > 0) continue;
    const f = d0 / (d0 - d1),
      c = pts[i - 1].clone().lerp(pts[i], f),
      tg = new Vector3().subVectors(pts[i], pts[i - 1]).normalize(),
      r = rAt(sOf[i]),
      sin = Math.max(0.3, Math.abs(tg.y));
    hole(c, tg, (r * 0.95) / sin + 2.6, r * 1.06 + 3);
  }
  // spines down its back (none where the road is close over it); on the coil past the road, the sail: long spines with skin between
  if (spent()) yield;
  {
    let prev = null,
      last = -9;
    st.forEach((s, i) => {
      const sb = sOf[i],
        top = s.p.clone().addScaledVector(s.b, s.r * 0.95),
        up = s.b.clone().addScaledVector(s.tg, -0.35).normalize(),
        sail = sb > sSail[0] && sb < sSail[1],
        out = top.y > S.groundAt(top.x, top.z) + 0.6 && Math.abs((s.p.x - fm.p.x) * X.x + (s.p.z - fm.p.z) * X.z) >= 26 && sb > 3 && sb < LB - 12;
      if (!out) {
        prev = null;
        return;
      }
      solids.tag = lights.tag = tags[i];
      if (sail) {
        const q = (sb - sSail[0]) / (sSail[1] - sSail[0]),
          h = 5 + 19 * Math.pow(Math.sin(Math.PI * q), 0.7) * (0.82 + 0.18 * Math.sin(i * 2.3)),
          tip = top.clone().addScaledVector(up, h);
        solids.spike(top, up, h, 0.55, HORN, mix(HORN, [0.5, 0.9, 1.0], 0.5));
        lights.gem(tip, 0.5, i % 2 ? GLOW : GLOW2);
        if (prev) {
          const m0 = prev.top.clone().lerp(prev.tip, 0.86),
            m1 = top.clone().lerp(tip, 0.86);
          solids.quad(prev.top, top, m1, m0, SAIL, SAIL2, prev.tag, tags[i]); // (the skin's two edges each go with their own spine)
          const e0 = prev.top.clone().lerp(prev.tip, 0.5),
            e1 = top.clone().lerp(tip, 0.5),
            w = up.clone().multiplyScalar(0.16);
          lights.tri(e0, e1, e1.clone().add(w), mix(GLOW, [0, 0, 0], 0.6), undefined, undefined, [prev.tag, tags[i], tags[i]]);
          lights.tri(e0, e1.clone().add(w), e0.clone().add(w), mix(GLOW, [0, 0, 0], 0.6), undefined, undefined, [prev.tag, tags[i], prev.tag]);
        }
        prev = { top, tip, tag: tags[i] };
        last = sb;
      } else if (sb - last > 4.6) {
        // (on the neck they stand longer and lean back further)
        const neck = sm((sb - sSail[1]) / 30);
        solids.spike(
          top,
          s.b
            .clone()
            .addScaledVector(s.tg, -0.35 - 0.15 * neck)
            .normalize(),
          2.6 + s.r * 0.3 + neck * (1.6 + (i % 3) * 1.5),
          0.9,
          HORN,
          BACK,
        );
        last = sb;
        prev = null;
      }
    });
  }
  if (spent()) yield;
  // the road does not rest on it: where the coil goes under, the pier that stood there is gone and there is one either side instead
  if (spent()) yield;
  {
    const c = at(0, 0);
    S.sc.removeNear(/^pier$/, c.x, c.z, 30);
    for (const m of [-34, 34]) {
      if (spent(SL[1])) yield;
      const f = S.frame(uM + m / ds),
        g = Math.max(0, S.groundAt(f.p.x, f.p.z)),
        gap = f.p.y - 1.25 - g;
      S.sc.add('pier', f.p.x, g, f.p.z, Math.atan2(f.t.x, f.t.z), 1, null, gap);
    }
  }

  if (spent()) yield;
  const head = new Group(),
    jaw = new Group();
  if (spent()) yield;
  head.position.copy(P);
  if (spent()) yield;
  head.rotation.order = 'YXZ';
  head.rotation.y = yaw0;
  head.scale.setScalar(HS);
  if (spent()) yield;
  root.add(head);
  if (spent()) yield;
  jaw.position.set(0, -0.3, 3);
  if (spent()) yield;
  head.add(jaw);
  if (spent()) yield;
  {
    const hs = new Tris(),
      hl = new Tris(),
      js = new Tris(),
      jl = new Tris(),
      ax = { a: new Vector3(1, 0, 0), b: new Vector3(0, 1, 0) },
      V = (x, y, z) => new Vector3(x, y, z);
    // the skull, and the roof of the mouth
    const sk = [];
    for (let z = -1.5; z <= HL + 0.01; z += 2.375) {
      if (spent(SL[11])) yield;
      sk.push({ p: V(0, 0, z), ...ax, z, w: z < 0 ? 3 : Wd(z), h: z < 0 ? 3 : Ht(z), e: 1 });
    }
    // (closed at both ends: the snout comes to a rounded point and the back of the skull is shut. Left open, you looked in at the nose and out the other side)
    sk.push({ p: V(0, 0.3, HL + 1.1), ...ax, z: HL, w: 1.1, h: 0.8, e: 0.5 }, { p: V(0, 0.35, HL + 1.7), ...ax, z: HL, w: 0.03, h: 0.03, e: 0 });
    sk.unshift({ p: V(0, 2, -2.2), ...ax, z: -2, w: 0.03, h: 0.03, e: 0 });
    add(
      S._loft(
        sk,
        (i, s) => {
          const w = s.w,
            h = s.h * (1 + (s.z > 12 && s.z < 26 ? 0.12 * Math.sin(((s.z - 12) / 14) * Math.PI) : 0)),
            pl = 0.86 + 0.14 * Math.sin(i * 2.3),
            top = mix(BACK, HIDE, 0.25);
          const e = s.e;
          return [
            [-w, 0.3 * e, HIDE],
            [-w * 0.97, h * 0.5, HIDE],
            [-w * 0.62, h * 0.93, top],
            [0, h, BACK],
            [w * 0.62, h * 0.93, top],
            [w * 0.97, h * 0.5, HIDE],
            [w, 0.3 * e, HIDE],
            [w * 0.7, -0.5 * e, GUM],
            [0, -0.9 * e, MOUTH],
            [-w * 0.7, -0.5 * e, GUM],
          ].map(([x, y, c], j) => [x, y, c[0] * (j < 7 ? pl : 1), c[1] * (j < 7 ? pl : 1), c[2] * (j < 7 ? pl : 1)]);
        },
        { closed: true },
      ),
      hide,
      head,
    );
    // the lower jaw, hinged at the back, and the tongue in it
    const jk = [];
    for (let z = 0; z <= HL - 3 + 0.01; z += 2.15) {
      if (spent(SL[12])) yield;
      jk.push({ p: V(0, 0, z - 3), ...ax, z, w: Wd(z) * 0.9, d: Dp(z), e: 1 });
    }
    jk.push(
      { p: V(0, -0.3, HL - 3 - 3 + 1.2), ...ax, z: HL - 3, w: 1.2, d: 0.6, e: 0.4 },
      { p: V(0, -0.35, HL - 3 - 3 + 1.9), ...ax, z: HL - 3, w: 0.03, d: 0.03, e: 0 },
    );
    jk.unshift({ p: V(0, -2, -3.8), ...ax, z: 0, w: 0.03, d: 0.03, e: 0 });
    add(
      S._loft(
        jk,
        (i, s) => {
          const w = s.w,
            d = s.d;
          const e = s.e;
          return [
            [-w, 0, GUM],
            [-w * 0.55, 0.45 * e, MOUTH],
            [0, 0.9 * e * sm(1 - s.z / 34), [0.62, 0.16, 0.24]],
            [w * 0.55, 0.45 * e, MOUTH],
            [w, 0, GUM],
            [w * 0.86, -d * 0.6, HIDE],
            [w * 0.36, -d, BELLY],
            [-w * 0.36, -d, BELLY],
            [-w * 0.86, -d * 0.6, HIDE],
          ].map(([x, y, c]) => [x, y, c[0], c[1], c[2]]);
        },
        { closed: true },
      ),
      hide,
      jaw,
    );
    // teeth, upper and lower, longer towards the front; and the two tusks that stand up out of the lower jaw
    for (let z = 7; z < HL - 3; z += 2.5) {
      if (spent(SL[13])) yield;
      for (const k of [-1, 1]) {
        if (spent()) yield;
        const g = 1.9 + 1.5 * sm((z - 8) / 30);
        hs.spike(V(k * Wd(z) * 0.84, 0.1, z), V(k * 0.08, -1, 0.1), g, 0.5, TOOTH);
        js.spike(V(k * Wd(z + 1.2) * 0.76, 0.3, z + 1.2 - 3), V(k * 0.06, 1, 0.05), g * 0.85, 0.45, TOOTH);
      }
    }
    for (const k of [-1, 1]) {
      if (spent(SL[3])) yield;
      js.spike(V(k * Wd(36) * 0.82, 0, 33), V(k * 0.32, 1, 0.22), 11, 1.3, [0.8, 0.76, 0.64], TOOTH);
      js.spike(V(k * Wd(27) * 0.86, 0, 24), V(k * 0.4, 1, 0.1), 6, 0.9, [0.8, 0.76, 0.64], TOOTH);
    }
    // three eyes a side, lit from inside, under a brow each; lights down the lip
    [
      [17, 1.7],
      [23, 1.25],
      [28, 0.9],
    ].forEach(([z, r], q) => {
      for (const k of [-1, 1]) {
        const c = V(k * Wd(z) * 0.95, Ht(z) * 0.6, z);
        hl.gem(c, r, EYE, V(k, 0.25, 0), 0.4);
        hs.gem(c.clone().add(V(k * 0.32, 0, 0)), r * 0.42, [0.01, 0.01, 0.02], V(k, 0.25, 0), 0.3);
        hs.spike(c.clone().add(V(-k * 0.6, r * 0.9, -r * 0.6)), V(k * 0.7, 0.5, 0.5), r * 2.2 + q * 0.4, r * 0.7, HORN, BACK);
      }
    });
    for (let z = 5; z < HL - 2; z += 3) {
      if (spent(SL[15])) yield;
      for (const k of [-1, 1]) {
        if (spent(SL[14])) yield;
        hl.gem(V(k * Wd(z) * 1.0, 1.5, z), 0.34, z % 2 ? GLOW : GLOW2, V(k, 0, 0), 0.4);
      }
    }
    // a crown of horns round the back of the skull (and over the join with the neck), lit at the tips
    for (let q = 0; q < 11; q++) {
      if (spent(SL[4])) yield;
      const ph = (q / 10 - 0.5) * 3.7,
        base = V(Math.sin(ph) * Wd(4) * 0.9, Math.cos(ph) * Ht(4) * 0.88, 3.5),
        dir = V(Math.sin(ph) * 0.85, Math.cos(ph) * 0.85, -0.8),
        len = 9 + 5 * Math.cos(ph) + (q % 2) * 2.5;
      hs.spike(base, dir, len, 1.25, HORN, mix(HORN, [0.4, 0.8, 0.9], 0.6));
      hl.gem(base.clone().addScaledVector(dir.clone().normalize(), len), 0.55, q % 2 ? GLOW2 : GLOW);
    }
    // barbels under the chin, lit at the ends
    for (const [x, z, len] of [
      [3.2, 30, 15],
      [-3.2, 30, 15],
      [5.2, 20, 12],
      [-5.2, 20, 12],
      [1.4, 38, 9],
      [-1.4, 38, 9],
    ]) {
      if (spent(SL[5])) yield;
      const base = V(x, -Dp(z) * 0.95, z - 3),
        dir = V(x * 0.05, -1, -0.45);
      js.spike(base, dir, len, 0.5, HIDE, BELLY);
      jl.gem(base.clone().addScaledVector(dir.clone().normalize(), len), 0.5, GLOW);
    }
    add(hs.build(), hide, head);
    add(hl.build(), glowMat, head, false);
    add(js.build(), hide, jaw);
    add(jl.build(), glowMat, jaw, false);
  }
  if (spent()) yield;
  mark(P.clone().addScaledVector(face, 26), 18);
  // (how far the end of its snout is from the middle of the road, for a way of facing: it may look at the cars but not lean over them)
  if (spent()) yield;
  const reach = HL * HS + 2,
    clear = (y) => (P.x + Math.sin(y) * reach - fm.p.x) * X.x + (P.z + Math.cos(y) * reach - fm.p.z) * X.z;

  // ── the tail ──
  if (spent()) yield;
  // (its root is where the body's centre line begins, under the ice, and it goes on the way the body was going)
  const TB = pts[0].clone(),
    tdir = new Vector3(pts[0].x - pts[1].x, 0, pts[0].z - pts[1].z).normalize(),
    tail = new Group();
  if (spent()) yield;
  tail.position.copy(TB);
  if (spent()) yield;
  tail.rotation.order = 'YXZ';
  tail.rotation.y = Math.atan2(tdir.x, tdir.z);
  if (spent()) yield;
  root.add(tail);
  if (spent()) yield;
  {
    const TL = 74,
      pts = [],
      ts = new Tris(),
      tl = new Tris(),
      V = (x, y, z) => new Vector3(x, y, z);
    for (let i = 0; i <= 20; i++) {
      if (spent(SL[6])) yield;
      const q = i / 20;
      pts.push(V(0, 5 * Math.sin(q * Math.PI) * 0.6, q * TL));
    }
    const { geo, st } = tube(pts, (q) => 7.6 - 5.2 * Math.pow(q, 0.85), { tris: tl, loc: true, phase: 5 });
    add(geo, hide, tail);
    st.forEach((s, i) => {
      if (i > 1 && i < 17 && i % 2 === 0)
        ts.spike(s.p.clone().addScaledVector(s.b, s.r * 0.95), s.b.clone().addScaledVector(s.tg, 0.4).normalize(), 3 + s.r * 0.35, 0.8, HORN, BACK);
    });
    // the flukes: two blades, 50 m from tip to tip, made as wings (airfoil sections, swept, thick at the root and set into
    // the end of the tail; round-12 rebuild: they were five flat triangles a side, a cut-out seen edge-on)
    for (const k of [-1, 1]) {
      if (spent(SL[7])) yield;
      const LEN = 26,
        sp = new Vector3(k, 0, 0.5).normalize(),
        c = (q) => 11 * (1 - q) ** 0.7 + 1.6,
        t = (q) => 1.9 * (1 - q) + 0.22,
        le = (q) => 2.5 * q,
        root = [k * 0.6, 0.3, TL - 2.5];
      add(
        wing(
          root,
          [sp.x, sp.y, sp.z],
          [0, 0, -1],
          LEN,
          c,
          t,
          le,
          (q, up, x) => {
            const top = -k * up > 0,
              n = vnoise(q * 7, x * 2.5, k + up);
            return (top ? mix(BACK, HIDE, 0.5 + 0.5 * x * x) : mix(BELLY, HIDE, 0.45 + 0.4 * q)).map((v) => v * (0.82 + 0.3 * n) * (x < -0.8 ? 0.75 : 1));
          },
          12,
          14,
        ),
        hide,
        tail,
      );
      for (let q = 0; q < 6; q++) {
        if (spent(SL[9])) yield;
        const qq = 0.3 + q * 0.11;
        tl.gem(V(root[0] + sp.x * qq * LEN, root[1] + t(qq) * 0.5 + 0.1, root[2] + sp.z * qq * LEN - le(qq) - c(qq) * 0.15), 0.5, q % 2 ? GLOW : GLOW2);
      }
    }
    add(ts.build(), hide, tail);
    add(tl.build(), glowMat, tail, false);
  }
  if (spent()) yield;
  hole(TB.clone().addScaledVector(tdir, 12), tdir, 24, 11); // (the lead it lies in: as it lifts it shows the black water it broke)
  if (spent()) yield;
  mark(TB, 12);
  mark(TB.clone().addScaledVector(tdir, 40), 14);

  if (spent()) yield;
  add(solids.build(), bodyMat);
  if (spent()) yield;
  add(ice.build());
  if (spent()) yield;
  add(lights.build(), bodyGlow, root, false);

  // ── alive ──
  if (spent()) yield;
  let yaw = yaw0,
    pitch = 0,
    gape = 0.08,
    near = 0;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    hv = new Vector3();
  if (spent()) yield;
  return {
    head: P,
    tail: TB,
    tick(dt, time, c) {
      const dx = c.x - P.x,
        dz = c.z - P.z,
        dist = Math.hypot(dx, dz),
        k = 1 - Math.exp(-dt * 1.6);
      near += ((dist < 260 ? 1 : 0) - near) * (1 - Math.exp(-dt * 1.2));
      // it looks at you: as far round as its neck goes, and never across the road
      let want = dist < 700 ? yaw0 + Math.max(-0.8, Math.min(0.8, wrap(Math.atan2(dx, dz) - yaw0))) : yaw0 + 0.25 * Math.sin(time * 0.17) - 0.2;
      for (let q = 0; q < 8 && clear(want) < 24; q++) want = yaw0 + (want - yaw0) * 0.72;
      yaw += wrap(want - yaw) * k;
      pitch +=
        ((dist < 700 ? Math.max(-0.32, Math.min(0.2, Math.atan2(c.y - P.y, Math.max(40, dist)))) : 0) + 0.035 * Math.sin(time * 0.6) + 0.14 * near - pitch) * k;
      gape += (0.07 + 0.05 * Math.sin(time * 0.9) + 0.62 * near * (0.75 + 0.25 * Math.sin(time * 2.6)) - gape) * (1 - Math.exp(-dt * 2.2));
      head.rotation.y = yaw;
      head.rotation.x = -pitch;
      jaw.rotation.x = gape;
      // the tail: up, held, and down on the ice, every eleven seconds or so; never still
      const ph = (time * 0.09) % 1,
        lift =
          ph < 0.55
            ? sm(ph / 0.55)
            : ph < 0.7
              ? 1
              : 1 - sm((ph - 0.7) / 0.1) * 0.86 + (ph > 0.8 ? 0.86 * (1 - sm((ph - 0.8) / 0.2)) - 0.86 * (1 - sm((ph - 0.8) / 0.2)) : 0);
      tail.rotation.x = -(0.3 + 0.52 * Math.max(0.14, lift)) + 0.03 * Math.sin(time * 1.3);
      tail.rotation.y = Math.atan2(tdir.x, tdir.z) + 0.16 * Math.sin(time * 0.31);
      tail.rotation.z = 0.12 * Math.sin(time * 0.23);
      // its lights breathe, the whole length of it together
      glowMat.color.setScalar(0.62 + 0.38 * Math.sin(time * 0.8));
      bodyGlow.color.copy(glowMat.color);
      // the slow wave along the body, and the head carried on the end of the neck
      uBodyT.value = time;
      head.position.copy(P).add(sway(hv, time, ...tags[NS]));
    },
  };
}
