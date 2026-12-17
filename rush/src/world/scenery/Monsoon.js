// HALCYON — Monsoon Falls. The Jade River, inland from the bays the Solstice Circuit runs round: Driftwood Landing,
// the Rapids, Tanglewood, the floating market on Lily Reach, Skyfall (and the plateau lake it falls from), the loggers'
// flume, the Leap and the Veil. The road runs in the river, so the river is built first and the land around it.
// Emerald, jade water, teak and thatch, coral blossom.
import { registerPalette, surfOf, SURF } from '../Surface.js';
import { featureOf, isFeature } from '../../track/Track.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  OctahedronGeometry,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { SceneryBase, propKit } from '../SceneryBase.js';
import { Geo, hipGeo, rgb } from '../Geo.js';
import { fernNear, palmNear, fernFar, palmFar, tuft, tuftCards } from '../props/plants.js';
import { cardStrip } from '../props/canopy.js';
import { Flock, macawGeo, dragonflyGeo } from '../props/flyers.js';
import { shadowFromFar } from '../ShadowFar.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';

const SL = slots(23); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  teak: 0x8a5632,
  dteak: 0x55331f,
  bamboo: 0xcdb85c,
  thatch: 0xbf9a4c,
  leaf: 0x2f9a4c,
  dleaf: 0x1c6a3c,
  lime: 0x8fd04a,
  jade: 0x3fbf9a,
  moss: 0x5c8a3a,
  stone: 0x93a096,
  dstone: 0x5f6e66,
  karst: 0xaab8a6,
  coral: 0xff6a5a,
  pink: 0xff8ab8,
  saffron: 0xf2a020,
  white: 0xf6f2e6,
  red: 0xd8352a,
  gold: 0xe0b040,
  silver: 0xbfe6e0,
};
// (what a colour is, when it is always the same thing in this file. `white` is not: it is the silk of a pennant, the plaster of
//  a pagoda, the teeth of a stone figure and the eye painted on a boat, and each says so where it is used. Nor is `silver`
//  steel here: it is the side of a fish.)
registerPalette(P, { silver: 'paint' });
const G = { lantern: [3.4, 1.7, 0.5], jade: [0.5, 3.0, 2.0], pink: [3.2, 0.8, 1.8], white: [1.1, 1.3, 1.35], foam: [0.55, 0.95, 1.0], red: [3.2, 0.5, 0.3] };
const SILK = [0xff6a5a, 0xf2a020, 0xff8ab8, 0x3fbf9a, 0xf6f2e6];
// (a karst tower's breadth as Declash weighs it, at scale 1, and how far out its foot's box reaches; and each tree's breadth
//  and the reach of its trunk's box: Monsoon.js `_karstSteps`)
const KARST_R = 65,
  KARST_FOOT = 46,
  KARST_TREE = { kapok: [9.5, 7], mangrove: [18.7, 8.5], palm: [17.4, 3] };
const TBAT = 0.082; // (a flume trestle: how much narrower a post's line is at a story's top than at its foot, and so how much narrower the next story up is drawn)

/**
 * WHAT IS IN THE AIR'S WAY: a plan of the world in squares of `cell` metres, each holding the height of the highest solid thing
 * over it: every placed prop (its box, as it stands), every one-off mesh that is not land or water (cliffs, banks, piers), the
 * crowd, and the road with the room a car needs over it; the land itself (`_hAt` where a world has one) is asked as well.
 * For whatever flies to keep clear of (the review of 11 December: macaws flying through the hillside and the big trees,
 * dragonflies in the crowd). Built once, when the world is finished (`skyLife`); `top(x, z, r)`: the highest thing within r.
 */
export function* airPlan(S, cell = 4) {
  const K = 65536,
    M = new Map(),
    key = (i, j) => (i + 32768) * K + (j + 32768),
    stamp = (x0, x1, z0, z1, y) => {
      const i0 = Math.floor(x0 / cell),
        i1 = Math.floor(x1 / cell),
        j0 = Math.floor(z0 / cell),
        j1 = Math.floor(z1 / cell);
      if ((i1 - i0) * (j1 - j0) > 40000) return;
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const k = key(i, j),
            h = M.get(k);
          if (h === undefined || y > h) M.set(k, y);
        }
    };
  const V = new Vector3(),
    E = new Matrix4();
  // every placed prop, as the box round it stands
  for (const b of S.sc.batches.values()) {
    if (spent()) yield;
    const P = S.props[b.prop];
    if (!P || !P.solid || !P.solid.attributes.position.count) continue;
    if (!P.solid.boundingBox) P.solid.computeBoundingBox();
    const bb = P.solid.boundingBox,
      m = b.mats;
    for (let i = 0; i < m.length; i += 16) {
      E.fromArray(m, i);
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9,
        y1 = -1e9;
      for (let c = 0; c < 8; c++) {
        V.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(E);
        x0 = Math.min(x0, V.x);
        x1 = Math.max(x1, V.x);
        z0 = Math.min(z0, V.z);
        z1 = Math.max(z1, V.z);
        y1 = Math.max(y1, V.y);
      }
      stamp(x0, x1, z0, z1, y1);
    }
  }
  // every one-off mesh that stands (not the land, which is asked for its height, and not water), over the whole of its surface
  S.group.updateMatrixWorld(true);
  const mine = new Set();
  for (const b of S.sc.built || []) for (const k of ['solid', 'glow', 'lo']) if (b[k]) mine.add(b[k]);
  const one = [];
  S.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || mine.has(o) || o.userData.land || o.userData.liquid || !o.geometry || !o.geometry.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.transparent || mat.blending === 2) return;
    one.push(o);
  });
  const A = new Vector3(),
    B = new Vector3(),
    C = new Vector3();
  for (const o of one) {
    if (spent()) yield;
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      W = o.matrixWorld,
      nt = (I ? I.count : P.count) / 3;
    for (let t = 0; t < nt; t++) {
      if (t % 4096 === 4095 && spent()) yield;
      A.fromBufferAttribute(P, I ? I.getX(t * 3) : t * 3).applyMatrix4(W);
      B.fromBufferAttribute(P, I ? I.getX(t * 3 + 1) : t * 3 + 1).applyMatrix4(W);
      C.fromBufferAttribute(P, I ? I.getX(t * 3 + 2) : t * 3 + 2).applyMatrix4(W);
      const n = Math.min(24, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(C), B.distanceTo(C)) / cell));
      for (let a = 0; a <= n; a++)
        for (let c = 0; c <= n - a; c++) {
          const u = a / n,
            v = c / n,
            w = 1 - u - v,
            x = A.x * w + B.x * u + C.x * v,
            z = A.z * w + B.z * u + C.z * v;
          stamp(x, x, z, z, A.y * w + B.y * u + C.y * v);
        }
    }
  }
  // the crowd, standing
  const cr = S.crowd || [];
  for (let i = 0; i < cr.length; i += 3) stamp(cr[i] - 0.5, cr[i] + 0.5, cr[i + 2] - 0.5, cr[i + 2] + 0.5, cr[i + 1] + 2);
  if (spent()) yield;
  // the road, and the room over it that the cars drive through
  const T = S.track;
  for (const R of [T, ...(T.routes || [])]) {
    if (spent()) yield;
    for (let i = 0; i < R.count; i++) {
      if (!(R.flags[i] & 1)) continue;
      const hw = R.halfWidth[i] + 1;
      for (let l = -hw; l <= hw; l += cell * 0.75) {
        const x = R.pos[i * 3] + R.rgt[i * 3] * l,
          y = R.pos[i * 3 + 1] + R.rgt[i * 3 + 1] * l,
          z = R.pos[i * 3 + 2] + R.rgt[i * 3 + 2] * l;
        stamp(x, x, z, z, y + 4);
      }
    }
  }
  const ground = typeof S._hAt === 'function' ? (x, z) => S._hAt(x, z) : (x, z) => S.groundAt(x, z, -1e9);
  return {
    top(x, z, r) {
      let h = Math.max(ground(x, z), ground(x + r, z), ground(x - r, z), ground(x, z + r), ground(x, z - r));
      const i0 = Math.floor((x - r) / cell),
        i1 = Math.floor((x + r) / cell),
        j0 = Math.floor((z - r) / cell),
        j1 = Math.floor((z + r) / cell);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const v = M.get(key(i, j));
          if (v !== undefined && v > h) h = v;
        }
      return h;
    },
  };
}
/**
 * A height for something going round a closed path, from what is under each point of it: never lower than `need[j]`, and
 * climbing and sinking no more steeply than `slope` (metres up for each metre along), so that it rises ahead of a hill, and
 * not into it. `d` the length of each step. In place.
 */
export function easeRing(need, d, slope) {
  const n = need.length,
    k = slope * d;
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j < 2 * n; j++) {
      const a = j % n,
        b = (j + 1) % n;
      need[b] = Math.max(need[b], need[a] - k);
    }
    for (let j = 2 * n; j > 0; j--) {
      const a = j % n,
        b = (j - 1) % n;
      need[b] = Math.max(need[b], need[a] - k);
    }
  }
  return need;
}
/**
 * A SHAPE SWEPT ALONG A PATH: a bone, a frond, a trunk that bends, a tusk that twists. (Built of cylinders and boxes these
 * read as cylinders and boxes; the owner, 11 December: "basic polygonal shapes are not acceptable".) `path`: points [x, y, z]
 * (at least two); `sect(t, j, n, i)`: the j-th of n corners of the section at a fraction t along (i the index of the ring), as
 * [u, v] across the path (u along its side, v along its up), going round counter-clockwise seen from the end; `up`: the
 * direction the section's v starts from (it is carried along the path without turning, so a bent path does not twist it);
 * `caps`: close the ends (a tip that comes to a point needs none). Faces outward: checked by tools/inside-out.mjs.
 */
export function sweepGeo(path, sect, n, { up = [0, 1, 0], caps = true, flat = false } = {}) {
  const m = path.length,
    P = path.map((p) => new Vector3(p[0], p[1], p[2])),
    T = [],
    pos = [],
    idx = [];
  for (let i = 0; i < m; i++)
    T.push(
      P[Math.min(m - 1, i + 1)]
        .clone()
        .sub(P[Math.max(0, i - 1)])
        .normalize(),
    );
  // (the section's up, carried along: at each ring the last one with what lies along the path taken out of it)
  let V = new Vector3(up[0], up[1], up[2]);
  if (Math.abs(V.dot(T[0])) > 0.98) V.set(1, 0, 0);
  const U = new Vector3(),
    q = new Vector3();
  let len = 0;
  const L = [0];
  for (let i = 1; i < m; i++) L.push((len += P[i].distanceTo(P[i - 1])));
  for (let i = 0; i < m; i++) {
    V.addScaledVector(T[i], -V.dot(T[i])).normalize();
    U.crossVectors(V, T[i]).normalize(); // (u, v, t right handed: the corners go round counter-clockwise seen from the end)
    const t = len ? L[i] / len : i / (m - 1);
    for (let j = 0; j < n; j++) {
      const [a, b] = sect(t, j, n, i);
      q.copy(P[i]).addScaledVector(U, a).addScaledVector(V, b);
      pos.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i + 1 < m; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n),
        c = a + n,
        d = b + n;
      idx.push(a, b, c, b, d, c);
    }
  const g = new BufferGeometry();
  if (caps) {
    // (each end its own corners, so the light on the end is not bent round onto the sides)
    for (const [i, dir] of [
      [0, -1],
      [m - 1, 1],
    ]) {
      const o = pos.length / 3;
      let cx = 0,
        cy = 0,
        cz = 0;
      for (let j = 0; j < n; j++) {
        const k = (i * n + j) * 3;
        pos.push(pos[k], pos[k + 1], pos[k + 2]);
        cx += pos[k] / n;
        cy += pos[k + 1] / n;
        cz += pos[k + 2] / n;
      }
      pos.push(cx, cy, cz);
      for (let j = 0; j < n; j++) dir > 0 ? idx.push(o + n, o + j, o + ((j + 1) % n)) : idx.push(o + n, o + ((j + 1) % n), o + j);
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  // (`flat`: each face its own normal. A thin blade, a leaf or a petal, has its top and its underside meeting at a sharp edge;
  //  smoothed there, the light of one comes round onto the other and some faces are lit from behind: tools/inside-out.mjs)
  if (flat) {
    const f = g.toNonIndexed();
    g.dispose();
    f.computeVertexNormals();
    return f;
  }
  g.computeVertexNormals();
  return g;
}
/** An oval section for `sweepGeo`: half widths (u, v) at t from `r(t)` → [ru, rv] (or one number), turned by `twist(t)`. */
export const oval =
  (r, twist = null) =>
  (t, j, n) => {
    const R = r(t),
      ru = Array.isArray(R) ? R[0] : R,
      rv = Array.isArray(R) ? R[1] : R,
      a = (j / n) * 6.2832 + (twist ? twist(t) : 0);
    return [Math.cos(a) * ru, Math.sin(a) * rv];
  };
/**
 * A SOLID MADE OF RINGS, each ring its own outline: a karst tower with its flutes and ledges, a pier with its chamfers and batter,
 * a berg. `rings`: [{ y, pts: [[x, z], …] }] from the bottom up, every ring with the same number of corners, going the same way
 * round; `col(x, y, z, ny)` the colour of a corner where it stands (ny: how much the face there looks up), so that stains,
 * moss on the ledges and streaks down the faces are in the shape, not painted on afterwards. Each face is turned out from the
 * ring's own middle (whichever way the corners go), and each triangle has its own normal (`smooth`: one normal a corner, for a
 * mass that is rounded, not cut). `caps`: close the bottom and the top. Faces outward: checked by tools/inside-out.mjs.
 */
export function ringsGeo(rings, col, { caps = true, smooth = false } = {}) {
  const pos = [],
    cen = rings.map((r) => {
      let x = 0,
        z = 0;
      for (const p of r.pts) {
        x += p[0] / r.pts.length;
        z += p[1] / r.pts.length;
      }
      return [x, r.y, z];
    }),
    A = new Vector3(),
    B = new Vector3(),
    C = new Vector3(),
    e1 = new Vector3(),
    e2 = new Vector3(),
    n = new Vector3(),
    o = new Vector3();
  const tri = (a, b, c, ca, cb, cc) => {
    A.set(...a);
    B.set(...b);
    C.set(...c);
    n.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A));
    if (n.lengthSq() < 1e-14) return;
    o.set((ca[0] + cb[0] + cc[0]) / 3, (ca[1] + cb[1] + cc[1]) / 3, (ca[2] + cb[2] + cc[2]) / 3);
    o.set((a[0] + b[0] + c[0]) / 3 - o.x, (a[1] + b[1] + c[1]) / 3 - o.y, (a[2] + b[2] + c[2]) / 3 - o.z);
    if (n.dot(o) < 0) pos.push(...a, ...c, ...b);
    else pos.push(...a, ...b, ...c);
  };
  for (let i = 0; i + 1 < rings.length; i++) {
    const R0 = rings[i],
      R1 = rings[i + 1],
      m = R0.pts.length;
    for (let j = 0; j < m; j++) {
      const j1 = (j + 1) % m,
        a = [R0.pts[j][0], R0.y, R0.pts[j][1]],
        b = [R0.pts[j1][0], R0.y, R0.pts[j1][1]],
        c = [R1.pts[j][0], R1.y, R1.pts[j][1]],
        d = [R1.pts[j1][0], R1.y, R1.pts[j1][1]];
      tri(a, b, d, cen[i], cen[i], cen[i + 1]);
      tri(a, d, c, cen[i], cen[i + 1], cen[i + 1]);
    }
  }
  if (caps)
    for (const i of [0, rings.length - 1]) {
      const R = rings[i],
        m = R.pts.length,
        c = cen[i],
        dn = i === 0 ? -1 : 1;
      for (let j = 0; j < m; j++) {
        const j1 = (j + 1) % m,
          a = [R.pts[j][0], R.y, R.pts[j][1]],
          b = [R.pts[j1][0], R.y, R.pts[j1][1]];
        // (a cap's faces look straight down or straight up)
        n.crossVectors(e1.set(b[0] - c[0], 0, b[2] - c[2]), e2.set(a[0] - c[0], 0, a[2] - c[2]));
        if (n.y * dn > 0) pos.push(...c, ...b, ...a);
        else pos.push(...c, ...a, ...b);
      }
    }
  let g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  if (smooth) {
    // (joined again at the corners, for one normal a corner)
    const key = (k) => pos[k].toFixed(4) + ',' + pos[k + 1].toFixed(4) + ',' + pos[k + 2].toFixed(4),
      seen = new Map(),
      flat = [],
      idx = [];
    for (let k = 0; k < pos.length; k += 3) {
      const kk = key(k);
      if (!seen.has(kk)) {
        seen.set(kk, flat.length / 3);
        flat.push(pos[k], pos[k + 1], pos[k + 2]);
      }
      idx.push(seen.get(kk));
    }
    g.dispose();
    g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(flat), 3));
    g.setIndex(idx);
  }
  g.computeVertexNormals();
  const P = g.attributes.position,
    N = g.attributes.normal,
    cl = new Float32Array(P.count * 3);
  for (let k = 0; k < P.count; k++) {
    const c = col(P.getX(k), P.getY(k), P.getZ(k), N.getY(k));
    cl[k * 3] = c[0];
    cl[k * 3 + 1] = c[1];
    cl[k * 3 + 2] = c[2];
  }
  g.setAttribute('color', new BufferAttribute(cl, 3));
  return g;
}
/** A colour as three numbers 0..1 (for `ringsGeo`'s colours), and a blend of two. */
export const rgb3 = (h) => rgb(h).slice(); // (linear, as Geo keeps its colours)
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/**
 * Far versions cast shadows only within `reach` metres (by prop name; `dflt` for the rest): see MonsoonScenery._farShade. Called
 * from a scenery's afterScatter, once its squares are built. The scatter still decides each square's `castShadow` by distance;
 * a far version's is read through this rule as well. Near versions are not touched.
 */
export function farShade(S, reach = {}, dflt = 250) {
  // (the rule itself is Scatter's now, for every world: `loShade` on each batch, used in Scatter.cull; this only says
  //  which props of this world want a distance of their own)
  const sc = S.sc;
  if (!sc || !sc.built) return;
  for (const b of sc.built) if (b.lo) b.loShade = reach[b.prop] || dflt;
}
/**
 * A WATER-WORN BOULDER: an icosahedron `detail` times split, pushed in and out by noise (Geo.rock's own noise, so the far one
 * made with one split fewer is the same stone), its corners joined so that it is shaded round and not cut, and coloured where
 * each corner is by `col(x, y, z, ny)`. Radius `r`, stretched by sx, sy, sz. Faces outward (a closed shell).
 */
export function boulderGeo(r, sx, sy, sz, seed, detail, rough, col) {
  const ico = new IcosahedronGeometry(1, detail),
    P = ico.attributes.position,
    seen = new Map(),
    flat = [],
    idx = [];
  for (let k = 0; k < P.count; k++) {
    const px = P.getX(k),
      py = P.getY(k),
      pz = P.getZ(k),
      kk = px.toFixed(4) + ',' + py.toFixed(4) + ',' + pz.toFixed(4);
    if (!seen.has(kk)) {
      const d = 1 + (fbm3(px * 1.6 + seed, py * 1.6 + seed * 1.7, pz * 1.6, 3) - 0.5) * 2 * rough;
      seen.set(kk, flat.length / 3);
      flat.push(px * d * r * sx, py * d * r * sy, pz * d * r * sz);
    }
    idx.push(seen.get(kk));
  }
  ico.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(flat), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const Q = g.attributes.position,
    N = g.attributes.normal,
    cl = new Float32Array(Q.count * 3);
  for (let k = 0; k < Q.count; k++) {
    const c = col(Q.getX(k), Q.getY(k), Q.getZ(k), N.getY(k));
    cl.set(c, k * 3);
  }
  g.setAttribute('color', new BufferAttribute(cl, 3));
  return g;
}
// ── FAR VERSIONS ──
// (THE OWNER, 12 December, of a floating island that went from eight beds of rock to three as it came near: "they need to
//  keep similar shapes so the swapping of models is not super obvious". A far version here is made by the SAME builder as
//  the near one, with a `far` flag, from the same numbers and the same draws of the same random stream: it leaves out what
//  is small and inside, and spends fewer corners round a section, but every frond, pad, root, storey, band and ledge the
//  near one shows is there, where it is and the colour it is. These are the cheap shapes it is made of.)
// (every face of a thing made here turned out from its own axis: `ax(i)` the point on the axis a vertex belongs to)
function outwardTris(pts, ax, pos) {
  const e1 = new Vector3(),
    e2 = new Vector3(),
    n = new Vector3(),
    c = new Vector3();
  return (a, b, d) => {
    const A = pts[a],
      B = pts[b],
      D = pts[d];
    e1.subVectors(B, A);
    e2.subVectors(D, A);
    n.crossVectors(e1, e2);
    if (n.lengthSq() < 1e-12) return; // (no area: nothing to draw)
    c.copy(A).add(B).add(D).sub(ax(a)).sub(ax(b)).sub(ax(d));
    const [p, q] = n.dot(c) < 0 ? [D, B] : [B, D];
    pos.push(A.x, A.y, A.z, p.x, p.y, p.z, q.x, q.y, q.z);
  };
}
/**
 * A BLADE OR STALK FOR A FAR VERSION: sweepGeo's rings of corners along `path` (the same frame, carried the same way), but
 * where `sect(t, i)` gives null that end closes to a single point (a leaf's tip, a blade's root): nothing is spent on a ring
 * a few centimetres across. Faces turned out from the path, each with its own normal (a blade's top and underside meet at
 * an edge, as sweepGeo's `flat`).
 */
export function tipGeo(path, sect, up = [0, 1, 0]) {
  const m = path.length,
    P = path.map((p) => new Vector3(p[0], p[1], p[2])),
    V = new Vector3(up[0], up[1], up[2]),
    U = new Vector3(),
    L = [0],
    pts = [],
    axis = [],
    ring = [];
  let len = 0;
  for (let i = 1; i < m; i++) L.push((len += P[i].distanceTo(P[i - 1])));
  for (let i = 0; i < m; i++) {
    const T = P[Math.min(m - 1, i + 1)]
      .clone()
      .sub(P[Math.max(0, i - 1)])
      .normalize();
    if (i === 0 && Math.abs(V.dot(T)) > 0.98) V.set(1, 0, 0);
    V.addScaledVector(T, -V.dot(T)).normalize();
    U.crossVectors(V, T).normalize();
    const sec = sect(len ? L[i] / len : i / (m - 1), i),
      r = [];
    for (const [a, b] of sec || [[0, 0]]) {
      r.push(pts.length);
      pts.push(P[i].clone().addScaledVector(U, a).addScaledVector(V, b));
      axis.push(P[i]);
    }
    ring.push(r);
  }
  const pos = [],
    tri = outwardTris(pts, (k) => axis[k], pos);
  for (let i = 0; i + 1 < m; i++) {
    const A = ring[i],
      B = ring[i + 1];
    if (A.length === 1 && B.length === 1) continue;
    if (A.length === 1) for (let j = 0; j < B.length; j++) tri(A[0], B[j], B[(j + 1) % B.length]);
    else if (B.length === 1) for (let j = 0; j < A.length; j++) tri(A[j], A[(j + 1) % A.length], B[0]);
    else
      for (let j = 0; j < A.length; j++) {
        const j1 = (j + 1) % A.length;
        tri(A[j], A[j1], B[j]);
        tri(A[j1], B[j1], B[j]);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}
/**
 * A SOFT MASS FOR A FAR VERSION (a pad of leaves and the tuft on it, a crown, a cushion of moss): a lathe of `sides` round
 * Y through `prof`, [radius, height] from the bottom pole up to the top pole (a radius of 0 is a pole), the upper part
 * carried over by (dx, dz) towards the top as the near one's tuft sits off the middle of its pad. Turned by `rot`.
 * Smooth normals: it is a mass of leaves, not a cut stone.
 */
export function lumpGeo(prof, sides, dx = 0, dz = 0, rot = 0) {
  const y0 = prof[0][1],
    y1 = prof[prof.length - 1][1],
    pts = [],
    axis = [],
    ring = [];
  for (const [r, y] of prof) {
    const f = ((y - y0) / (y1 - y0 || 1)) ** 2,
      cx = dx * f,
      cz = dz * f,
      o = new Vector3(cx, y, cz),
      R = [];
    for (let j = 0; j < (r > 0 ? sides : 1); j++) {
      const a = rot + (j / sides) * 6.2832;
      R.push(pts.length);
      pts.push(new Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r));
      axis.push(o);
    }
    ring.push(R);
  }
  const idx = [],
    pos = [],
    tri = outwardTris(pts, (k) => axis[k], pos);
  // (built as loose triangles to be turned out, then joined again at the corners for smooth light)
  for (let i = 0; i + 1 < ring.length; i++) {
    const A = ring[i],
      B = ring[i + 1];
    if (A.length === 1) for (let j = 0; j < B.length; j++) tri(A[0], B[j], B[(j + 1) % B.length]);
    else if (B.length === 1) for (let j = 0; j < A.length; j++) tri(A[j], A[(j + 1) % A.length], B[0]);
    else
      for (let j = 0; j < A.length; j++) {
        const j1 = (j + 1) % A.length;
        tri(A[j], A[j1], B[j]);
        tri(A[j1], B[j1], B[j]);
      }
  }
  const key = (k) => pos[k].toFixed(4) + ',' + pos[k + 1].toFixed(4) + ',' + pos[k + 2].toFixed(4),
    seen = new Map(),
    flat = [];
  for (let k = 0; k < pos.length; k += 3) {
    const kk = key(k);
    if (!seen.has(kk)) {
      seen.set(kk, flat.length / 3);
      flat.push(pos[k], pos[k + 1], pos[k + 2]);
    }
    idx.push(seen.get(kk));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(flat), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// (the coarsest rock: not the twenty-faced crystal Geo.rock makes at no detail, whose twelve corners are too few to keep a
//  boulder's shape (a pointed pole up, a pointed pole down), but a pebble: a pole, a ring of six high on the shoulder, a
//  ring of six below the middle turned half a step from the first (so the sides zigzag and are never a prism's flat
//  walls), and a pole, every corner pushed out and in by the same noise as the near rock's at the same place on the
//  sphere: the same lumps where they are, in 24 faces. `rings` 2: a slab (a plate of floe, a drift): one ring round the
//  middle, in 12. Snow, leaf and ground stay what their colours say, as Geo.rock leaves them; anything else is rock.)
function roundRock(r, col, sx, sy, sz, seed, rough, col2, rings = 3) {
  const lats = rings === 2 ? [0] : [0.7, -0.42],
    pts = [new Vector3(0, 1, 0)],
    ring = [[0]];
  lats.forEach((la, k) => {
    const R = [];
    for (let j = 0; j < 6; j++) {
      const a = ((j + k * 0.5) / 6) * 6.2832;
      R.push(pts.length);
      pts.push(new Vector3(Math.cos(a) * Math.cos(la), Math.sin(la), Math.sin(a) * Math.cos(la)));
    }
    ring.push(R);
  });
  ring.push([pts.length]);
  pts.push(new Vector3(0, -1, 0));
  for (const p of pts) p.multiplyScalar(r * (1 + (fbm3(p.x * 1.6 + seed, p.y * 1.6 + seed * 1.7, p.z * 1.6, 3) - 0.5) * 2 * rough));
  const pos = [],
    O = new Vector3(),
    tri = outwardTris(pts, () => O, pos);
  for (let i = 0; i + 1 < ring.length; i++) {
    const A = ring[i],
      B = ring[i + 1];
    if (A.length === 1) for (let j = 0; j < 6; j++) tri(A[0], B[j], B[(j + 1) % 6]);
    else if (B.length === 1) for (let j = 0; j < 6; j++) tri(A[j], A[(j + 1) % 6], B[0]);
    else
      for (let j = 0; j < 6; j++) {
        tri(A[j], A[(j + 1) % 6], B[j]);
        tri(A[(j + 1) % 6], B[(j + 1) % 6], B[j]);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  const own = surfOf(col, -1),
    t = new Geo();
  if (own !== SURF.snow && own !== SURF.foliage && own !== SURF.ground) t.surf('rock');
  return t.add(g, col, 0, 0, 0, 0, seed, 0, sx, sy, sz, col2).build(false);
}
/**
 * A ROCK FOR A FAR VERSION, at the origin: the near one's coarser self, stretched to fill exactly the box the near one fills:
 * the same foot, the same top, the same extents. (A coarse rock lies wholly inside the near one's outline, smaller and
 * rounder: a boulder that shrinks and turns into a different stone as it is passed.) `how`: 'round' (roundRock, a boulder),
 * 'slab' (roundRock in two rings: a plate, a drift), 'ico' (Geo.rock one level coarser, for a rock of detail 2 or more).
 */
export function rockFarGeo(r, col, sx = 1, sy = 1, sz = 1, seed = 0, detail = 1, rough = 0.35, col2 = null, how = 'round') {
  const near = new Geo().rock(r, 0, 0, 0, col, sx, sy, sz, seed, detail, rough, col2).build(false),
    lo =
      detail > 1 || (how === 'ico' && detail > 0)
        ? new Geo().rock(r, 0, 0, 0, col, sx, sy, sz, seed, detail - 1, rough, col2).build(false)
        : roundRock(r, col, sx, sy, sz, seed, rough, col2, how === 'slab' ? 2 : 3),
    a = near.boundingBox,
    b = lo.boundingBox,
    p = lo.attributes.position;
  for (let k = 0; k < p.count; k++)
    p.setXYZ(
      k,
      a.min.x + ((p.getX(k) - b.min.x) * (a.max.x - a.min.x)) / (b.max.x - b.min.x),
      a.min.y + ((p.getY(k) - b.min.y) * (a.max.y - a.min.y)) / (b.max.y - b.min.y),
      a.min.z + ((p.getZ(k) - b.min.z) * (a.max.z - a.min.z)) / (b.max.z - b.min.z),
    );
  lo.computeVertexNormals();
  lo.computeBoundingBox();
  lo.computeBoundingSphere();
  near.dispose();
  return lo;
}
/** rockFarGeo, put where the near rock is put (Geo.rock's own arguments, then `how`). */
export const rockFar = (s, r, x, y, z, col, sx = 1, sy = 1, sz = 1, seed = 0, detail = 1, rough = 0.35, col2 = null, how = 'round') =>
  s.add(rockFarGeo(r, col, sx, sy, sz, seed, detail, rough, col2, how), [1, 1, 1], x, y, z);
/** Read a ring of heights at a fraction f (0..1) of the way round. */
export function ringAt(H, f) {
  const n = H.length,
    x = (((f % 1) + 1) % 1) * n,
    i = Math.floor(x) % n,
    t = x - Math.floor(x);
  return H[i] + (H[(i + 1) % n] - H[i]) * t;
}
const FILLERS = new Set([
  'fern',
  'fernnear',
  'palmnear',
  'bloom',
  'mossrock',
  'palm',
  'lily',
  'log',
  'logpile',
  'reeds',
  'lanternpost',
  'kapok',
  'mangrove',
  'fish',
]);

function monsoonProps() {
  const [K, def] = propKit();
  // a square rod from one point to another: braces, stays, rails
  const rod = (s, col, a, b, th = 0.3) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  const lean =
    (geo, col, x, y, z, rx, rz, ry = 0, sx = 1, sy = 1, sz = 1) =>
    (s) =>
      s.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz);
  // A bar from a to b whose section is laid along fixed axes and not square to it: `v` its second edge (given horizontal, it
  // keeps its width however a one-unit-tall prop is stretched in Y), `d` its depth along Z. (A square rod in a prop that is
  // stretched two hundred times grows two hundred times as thick where it lies flat: the trestle's braces were walls.)
  const bar = (s, col, a, b, v, d) => {
    const u = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      V = new Vector3(v[0], v[1], v[2]),
      W = new Vector3(0, 0, d);
    if (u.clone().cross(V).dot(W) < 0) W.negate();
    const g = new BoxGeometry(1, 1, 1);
    g.applyMatrix4(new Matrix4().makeBasis(u, V, W));
    s.add(g, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  // a lumpy thing that is NOT rock (a cushion of moss): the shape `rock` makes, said outright to be what it is
  const lump = (s, surf, ...a) => {
    s.surf(surf).add(new Geo().rock(...a).build(), [1, 1, 1]);
    s.surf(null);
  };
  // the same shape seen from inside (its faces turned in): the lining of a shell that is open at its ends
  const inward = (g) => {
    const ix = g.index.array,
      n = g.attributes.normal;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    return g;
  };
  // DYED THINGS (THE MATERIALS AUDIT, 12 December): a placement's tint is multiplied into EVERY colour of the prop, and these five
  // were tinted for one part each: a teak house on stilts came out jade or coral all over to colour its door cloth, a sampan's
  // hull took the colour of its awning, a pennant's cane took the silk's, and the green stems and pads of the blooms and the
  // lilies went brown under pink petals. Each is now two props in the same place: the thing itself, untinted, and its dyed
  // parts (everything it paints white, [1, 1, 1]) as `<name>_linen` / `_petals`, which take the tint. Both are put down together
  // (Rapids.js `begin`), and they move together: every animation here takes its phase from where the instance stands.
  const isWhite = (c) => Array.isArray(c) && c[0] === 1 && c[1] === 1 && c[2] === 1;
  const only = (dyed, fn) =>
    fn &&
    ((s, g) => {
      const add0 = s.add;
      s.add = function (geo, col, ...r) {
        if (isWhite(col) === dyed) return add0.call(this, geo, col, ...r);
        geo.dispose();
        return this;
      };
      try {
        fn(s, dyed ? new Geo() : g);
      } finally {
        s.add = add0;
      }
    });
  const defDyed = (name, part, fn, opts = {}) => {
    def(name, only(false, fn), { ...opts, far: only(false, opts.far) });
    const { glowAnim, lights, tintGlow, ...rest } = opts;
    (void glowAnim, lights, tintGlow);
    def(name + part, only(true, fn), { ...rest, far: only(true, opts.far) });
  };
  // ── what grows ──
  def(
    'kapok',
    (s) => {
      // the big trees: a buttressed trunk and a flat crown, forty metres up
      s.cyl(1.3, 2.6, 30, 0, 0, 0, P.dteak, 7, 0, 0, P.teak);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571;
        lean(new BoxGeometry(0.5, 9, 4.4), P.dteak, Math.cos(a) * 2.6, 3.4, Math.sin(a) * 2.6, 0, 0, -a)(s);
      }
      const r = makeRng(4);
      for (let i = 0; i < 5; i++) {
        const a = r() * 6.283,
          d = i ? r.range(6, 11) : 0;
        s.ball(r.range(7, 10), Math.cos(a) * d, 31 + r.range(-2, 4), Math.sin(a) * d, i % 2 ? P.leaf : P.dleaf, 1.25, 0.55, 1.25, 6, P.lime);
      }
      for (let i = 0; i < 3; i++) {
        const a = r() * 6.283,
          d = r.range(4, 10);
        s.beam(0.12, r.range(8, 16), 0.12, Math.cos(a) * d, 24, Math.sin(a) * d, P.moss);
      }
    },
    {
      cast: true,
      anim: 'sway',
      // FROM THREE HUNDRED METRES (the review of 11 December: at the start line of the Rapids the far version of this tree
      // was 499 000 triangles in 158 draws, a fifth of the frame: it was the near one with nothing left out, because
      // nothing in a kapok is small). A trunk with no ends and three slabs of crown where its biggest masses are.
      far: (s) => {
        s.add(new CylinderGeometry(1.3, 2.6, 30, 5, 1, true), P.dteak, 0, 15, 0, 0, 0, 0, 1, 1, 1, P.teak);
        const r = makeRng(4);
        for (let i = 0; i < 3; i++) {
          const a = r() * 6.283,
            d = i ? r.range(6, 11) : 0,
            k = r.range(7, 10);
          s.add(
            new CylinderGeometry(k * 0.75, k * 1.2, k * 0.95, 6),
            i % 2 ? P.leaf : P.dleaf,
            Math.cos(a) * d,
            31 + r.range(-2, 4),
            Math.sin(a) * d,
            0,
            i,
            0,
            1,
            1,
            1,
            P.lime,
          );
        }
      },
    },
  );
  // ── shapes the plants are made of ──
  // A FROND: a leaf on its midrib, swept out from `o` along `dir` (unit, horizontal) to length L, rising and then hanging; the
  // blade a shallow roof either side of the rib, wider in the middle, its edge cut into leaflets (`cut`: every other ring
  // narrower), closed underneath so it is never seen through from below. `rings` along it.
  // (`far`: the same frond for a far version, on the same curve and the same widths, its root and tip closed to points and
  //  `far` rings between them (at the widest, where the near one's rise turns to its droop), the leaflets' cut left out: a
  //  blade of six or twelve triangles that has the near one's reach, arch and spread)
  const frond = (s, col, col2, o, dir, L, W, rise, droop, rings = 7, cut = 0.55, far = 0) => {
    if (far) {
      const ts = far === 1 ? [0, 0.55, 1] : [0, 0.33, 0.7, 1],
        Q = ts.map((t) => [o[0] + dir[0] * L * t, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + dir[2] * L * t]);
      return s.add(
        tipGeo(
          Q,
          (t, i) => {
            if (i === 0 || i === ts.length - 1) return null;
            const T = ts[i],
              w = W * Math.min(1, T * 4) * (1 - T * T * 0.85) + 0.03,
              h = 0.06 + W * 0.04;
            return [
              [w, -w * 0.32],
              [0, h],
              [-w, -w * 0.32],
            ];
          },
          [0, 1, 0],
        ),
        col,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        col2,
      );
    }
    const P = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      P.push([o[0] + dir[0] * L * t, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + dir[2] * L * t]);
    }
    s.add(
      sweepGeo(
        P,
        (t, j, n, i) => {
          const w = W * Math.min(1, t * 4) * (1 - t * t * 0.85) * (i > 1 && i < rings && i % 2 ? cut : 1) + 0.03,
            h = 0.06 + W * 0.04;
          return [
            [w, -w * 0.32],
            [0, h],
            [-w, -w * 0.32],
            [0, -h * 0.5],
          ][j];
        },
        4,
        { up: [0, 1, 0], caps: false, flat: true },
      ),
      col,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      col2,
    );
  };
  const PALMBARK = 0x54473a,
    PALMBARK2 = 0x7d7262;
  // the trunk of a palm: from the ground, leaning out and curving back up, ringed with the scars of old fronds; flared at the root
  const palmPath = (n) => {
    const P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      P.push([4.4 * t * t * (1.2 - 0.2 * t), t * 14.3, 0]);
    }
    return P;
  };
  // A COCONUT PALM, leaning out over the bank. (THE REVIEW: four cylinders and eight flat cones.) The trunk in one curve, ringed
  // with leaf scars and flared where it roots; the crown shaft, the brown boots of old fronds under the crown, a hand of
  // coconuts; and nine fronds on their midribs, each rising out and hanging, the blade cut into leaflets along its edge.
  // (FAR, from 120 m: the same trunk on the same curve and flare in fewer rings and five sides, the same nine fronds each a
  //  bent blade of six triangles; the boots and coconuts, inside the crown, left out. It was five fronds on a thin grey pole.)
  // (r17 W3, the review: "a curved stick with seven flat bent green blades, bright lime, faceted: a toy palm". THE NEAR PALM
  //  REBUILT on the same numbers, so the far one and every placement stay: the trunk on its curve in more, finer rings, every
  //  other ring a leaf scar, its foot swollen; a crown shaft of leaf bases (green-brown, smooth) over the boots; three nuts in
  //  a hand under it; the same nine fronds on the same curves, each now a rib and its LEAFLETS: the `frond` cell (a cut-out of
  //  narrow leaflets with gaps between them, so the edge is feathered and the sky comes through) laid along the rib's arch in three
  //  lengths as a shallow roof, both faces (props/canopy.js `cardStrip`; they were geometry, 896 triangles, for a few days); and two DEAD fronds hanging brown against the trunk under the crown. The
  //  green toned to the land: a deep olive leaf with paler yellow-green tips, not lime. The far version takes the same greens.)
  const PFR = [0x355f28, 0x2c5424, 0x3f6a2c],
    PTIP = 0x7d8f45,
    PDEAD = 0x7a6040,
    PDEADT = 0x5e4a33;
  const palm = (s, far) => {
    s.surf('plaster'); // (bark: smooth, grey, cracked: not sawn planks)
    const ring = (t, i) => (0.42 - t * 0.15 + Math.max(0, 0.12 - t) * 3.2) * (far || i % 2 ? 1 : 0.9);
    s.add(
      sweepGeo(
        far ? palmPath(9).filter((_, i) => [0, 1, 4, 7, 9].includes(i)) : palmPath(11),
        (t, j, n, i) => {
          const r = ring(t, i),
            a = (j / n) * 6.2832;
          return [Math.cos(a) * r, Math.sin(a) * r];
        },
        far ? 5 : 6,
        { caps: !far },
      ),
      PALMBARK,
      0,
      -0.3,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      PALMBARK2,
    );
    s.surf(null);
    const top = [4.4, 14.0, 0];
    if (!far) {
      // the crown shaft: the leaf bases wrapped round the top of the trunk, swelling a little; the boots of old fronds under it
      s.surf('plaster');
      s.add(new CylinderGeometry(0.36, 0.4, 1.1, 7, 1, false), 0x5c6a3a, top[0], top[1] + 0.05, 0, 0, 0, 0, 1, 1, 1, 0x4a4a2e);
      s.add(new CylinderGeometry(0.42, 0.3, 0.55, 7, 1, true), 0x5a4a30, top[0], top[1] - 0.6, 0);
      s.surf('paint');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4;
        s.add(
          new IcosahedronGeometry(0.27, 0),
          i % 2 ? 0x5e6a2a : 0x6e5a2a,
          top[0] + Math.cos(a) * 0.46,
          top[1] - 0.32 - (i % 2) * 0.15,
          Math.sin(a) * 0.46,
          0,
          a,
          0,
          1,
          1.15,
          1,
        );
      }
      s.surf(null);
      // two dead fronds hanging brown under the crown, against the trunk
      for (const a of [2.0, 4.6]) {
        const d = [Math.cos(a), 0, Math.sin(a)];
        const o = [top[0] + d[0] * 0.38, top[1] - 0.45, d[2] * 0.38];
        cardStrip(
          s,
          [o, [o[0] + d[0] * 0.7, o[1] - 1.5, o[2] + d[2] * 0.7], [o[0] + d[0] * 1.1, o[1] - 3.9, o[2] + d[2] * 1.1]],
          [-d[2], 0, d[0]],
          () => 0.5,
          'frondDry',
          PDEAD,
          { bend: 0.35 },
        );
      }
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + (i % 2) * 0.2,
        d = [Math.cos(a), 0, Math.sin(a)],
        o = [top[0] + d[0] * 0.3, top[1] + 0.35, d[2] * 0.3],
        L = 6.8 - (i % 3) * 0.6,
        rise = 0.32 + (i % 3) * 0.14,
        droop = 0.42 + (i % 2) * 0.12,
        c = PFR[i % 3];
      // (a coconut's fronds go out nearly level and hang only at their tips; the young ones in the middle stand up)
      if (far) {
        // (narrower than the old blade: the near frond's leaflets hang, so it is narrower seen from above; leaf, as the near one is)
        s.surf('foliage');
        frond(s, 0x2c5024, 0x3e6430, o, d, L, 0.85, rise, droop, 5, 0.55, 1);
        s.surf(null);
      } else {
        // the rib, three-sided, tapering to the tip
        const Q = [];
        for (let k = 0; k <= 3; k++) {
          const t = k / 3;
          Q.push([o[0] + d[0] * L * t, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + d[2] * L * t]);
        }
        s.surf('foliage');
        s.add(
          sweepGeo(Q, (t, j, n) => [Math.cos((j / n) * 6.2832) * (0.07 - t * 0.05), Math.sin((j / n) * 6.2832) * (0.07 - t * 0.05)], 3, { caps: false }),
          0x6a7a3a,
        );
        s.surf(null);
        // (r17, the coordinator: "decals and textures to keep our models performance good": the leaflets are the `frond` cell, laid
        //  along the rib's own arch in three lengths, a shallow roof either side of it, both faces; 24 triangles a frond)
        cardStrip(s, Q, [-d[2], 0, d[0]], () => L / 8, 'frond', c, { bend: 0.22 });
      }
    }
  };
  def('palm', (s) => palm(s, false), {
    anim: 'sway',
    // (CUT INTO BIG SQUARES, `cell`: a hand-made far version cuts a batch into squares of 320-500 m so the far one can take over square by square, and every square is a draw: the start line went from 587 draws to 741. Squares this big keep most of the saving)
    cell: 800, // (r17: 700 -> 800: the near palm is heavier, and its squares would otherwise be cut finer: one more draw at the start line)
    far: (s) => palm(s, true),
  });
  // A TREE FERN'S YOUNGER COUSIN on the forest floor: a crown of fronds from one root, the outer ones arching out and down,
  // the inner ones still rising, each with its blade cut into pinnae. (THE REVIEW: seven flat cones.) (FAR: the same eight
  // fronds, each a blade of six triangles; the root stone, hidden under them, left out. It was four.)
  const fern = (s, far) => {
    if (!far) s.rock(0.45, 0, 0.1, 0, P.dteak, 1, 0.6, 1, 3, 0, 0.3, P.moss);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + (i % 2) * 0.3,
        d = [Math.cos(a), 0, Math.sin(a)],
        inner = i % 3 === 0;
      frond(
        s,
        i % 2 ? P.lime : P.leaf,
        P.leaf,
        [d[0] * 0.15, 0.25, d[2] * 0.15],
        d,
        inner ? 2.8 : 3.8,
        0.95,
        inner ? 0.75 : 0.42,
        inner ? 0.3 : 0.42,
        4,
        0.45,
        far ? 1 : 0,
      );
    }
  };
  def('fern', (s) => fern(s, false), {
    anim: 'sway',
    reach: 520, // (ground cover: a fern eight metres across is fifteen pixels at 500 m, and its square is measured from its near edge)
    cell: 900, // (big squares: see the palm)
    far: (s) => fern(s, true),
  });
  // THE FERN AND THE PALM A DRIVER PASSES CLOSE (r13 RAP-R2: "a 276-triangle fern, a 652-triangle palm ... fronds with a midrib
  // and leaflets, bark rings, a crown that is not a ball"): props/plants.js. Only those within 15 m of the road's edge are these
  // (Rapids.js `_closeup` moves them); their far versions are the old near ones, on the same numbers, so the swap is of surface.
  // (r15: their far versions are the same plants in the same green with fewer, wider leaflets (props/plants.js `fernFar`,
  //  `palmFar`); they were the old fern and palm, "a cruder plant in a lighter green")
  def('fernnear', (s) => fernNear(s, P), { anim: 'sway', cell: 160, far: (s) => fernFar(s, P) });
  def('palmnear', (s) => palmNear(s, P, palmPath), { anim: 'sway', cell: 160, far: (s) => palmFar(s, P, palmPath) });
  // a tuft of grass on the turf near the road (props/plants.js; laid by props/hillskin.js): drawn only within 140 m
  def('tuftblades', (s) => tuft(s, P), { anim: 'sway', lod: false }); // (the blade model, kept to compare: placed nowhere)
  def('tuft', (s) => tuftCards(s, P), { anim: 'sway', reach: 140, cell: 100 }); // (r14: squares of 100 m, not 300: a 300 m square is drawn whole once its near edge is within 140 m, and half the tufts drawn were past 140 m)
  // FLOWERS THE SIZE OF A HUT. Nobody planted these either. (THE REVIEW: a stick, six squashed balls and a light.) A stem that
  // bends as it climbs, two broad leaves clasping its foot, a green cup under the head, and six petals, each cupped and its tip
  // curled back, round a glowing heart with a ring of stamens. The petals take the colour each is given where it stands.
  // (FAR: the same stem on its bend, the same two leaves, the cup, the same six petals on their curves, each a cupped blade
  //  of nine triangles; the stamens left out. It was a straight green post and five cones stuck out of its top.)
  // (THE STEM, round 8: it was a smooth green tube. Now a stem as a giant herb's is: ridged along its length (three ribs, the
  //  grooves between them), flared where it comes out of the ground (its foot below it, so no edge shows), swollen at
  //  two nodes. Far: the same curve at its ends and middle, round, the nodes left out: at 120 m the stem is two pixels wide.)
  const BLT = [0, 0.1, 0.36, 0.66, 0.85, 1],
    blAt = (t) => [Math.sin(t * 2.2) * 0.45, t * 5.2, 0],
    blR = (t) =>
      0.36 - t * 0.12 + 0.16 * (1 - smoothstep(t / 0.1)) + 0.05 * Math.exp(-(((t - 0.36) / 0.035) ** 2)) + 0.045 * Math.exp(-(((t - 0.66) / 0.035) ** 2));
  const bloom = (s, g, far) => {
    const ts = far ? [0, 0.5, 1] : BLT,
      stem = ts.map(blAt);
    stem[0] = [0, -0.35, 0];
    s.surf('paint');
    s.add(
      sweepGeo(
        stem,
        (t, j, n, i) => {
          const r = (far ? 0.36 - ts[i] * 0.12 : blR(ts[i])) * (far || j % 2 === 0 ? 1 : 0.84),
            a = (j / n) * 6.2832;
          return [Math.cos(a) * r, Math.sin(a) * r];
        },
        far ? 4 : 6,
        { caps: false },
      ),
      P.dleaf,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      P.leaf,
    );
    s.surf(null);
    for (const k of [0, 1])
      frond(s, P.leaf, P.lime, [0, 0.2, 0], [Math.cos(k * 3.4 + 0.5), 0, Math.sin(k * 3.4 + 0.5)], 3.2, 0.75, 0.9, 0.7, far ? 3 : 5, 1, far ? 1 : 0); // (near in five lengths: the blade arches and narrows to its tip, where three made a flat wedge)
    const hx = Math.sin(2.2) * 0.45,
      hy = 5.2;
    s.surf('paint');
    // (far, the cup is a cone into the top of the stem: its narrow foot is inside the stem, and what shows is the same)
    s.add(new CylinderGeometry(0.9, far ? 0 : 0.3, 0.7, far ? 6 : 7), P.leaf, hx, hy + 0.2, 0, 0, 0, 0, 1, 1, 1, P.dleaf);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.26,
        d = [Math.cos(a), 0, Math.sin(a)],
        Q = [];
      for (let j = 0; j <= 3; j++) {
        const t = j / 3;
        Q.push([hx + d[0] * (0.5 + t * 2.3), hy + 0.45 + Math.sin(t * 2.6) * 0.9 - t * t * 0.3, d[2] * (0.5 + t * 2.3)]);
      }
      const w = (t) => 0.25 + Math.sin(t * Math.PI * 0.9) * 0.95;
      if (far) {
        // (root, middle and tip of the same curve; a V across, its edges turned up as the near one's are)
        const F = [0, 0.5, 1].map((t) => {
          const u = t * 3,
            k = Math.min(2, Math.floor(u)),
            f = u - k;
          return Q[k].map((v, c) => v + (Q[k + 1][c] - v) * f);
        });
        s.add(
          tipGeo(F, (t, i) =>
            i === 0
              ? null
              : [
                  [w(t), w(t) * 0.45],
                  [-w(t), w(t) * 0.45],
                  [0, -0.07],
                ],
          ),
          [1, 1, 1],
        );
        continue;
      }
      s.add(
        sweepGeo(
          Q,
          (t, j) =>
            [
              [w(t), w(t) * 0.45],
              [0, 0.07],
              [-w(t), w(t) * 0.45],
              [0, -0.07],
            ][j],
          4,
          { up: [0, 1, 0], caps: false, flat: true },
        ),
        [1, 1, 1],
      );
    }
    s.surf(null);
    if (far) return;
    g.ball(0.62, hx, hy + 0.75, 0, G.lantern, 1, 0.75, 1, 6);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      s.add(
        new CylinderGeometry(0.02, 0.04, 0.95, 3, 1, true),
        P.saffron,
        hx + Math.cos(a) * 0.45,
        hy + 0.98,
        Math.sin(a) * 0.45,
        Math.sin(a) * 0.3,
        0,
        -Math.cos(a) * 0.3,
      );
    }
  };
  defDyed('bloom', '_petals', (s, g) => bloom(s, g, false), {
    anim: 'sway',
    glowAnim: 'throb',
    cell: 1000, // (big squares: see the palm)
    far: (s) => bloom(s, null, true),
  });
  // A CLUMP OF REEDS at the water's edge: blades from the one root, each tapering to its tip and bent by its own weight, the
  // old ones gone straw-coloured, and three bulrush heads on their stalks. (THE REVIEW: a dozen bare cylinders.)
  // (FAR: the same ten blades from the same draws, each from its root ring straight to its tip, three triangles; the three
  //  stalks and their brown heads. It was five cones and no heads.)
  const reeds = (s, far) => {
    const r = makeRng(9);
    s.surf('foliage'); // (green stems and dead ones: a plant, not cut cane)
    for (let i = 0; i < 10; i++) {
      const a = r() * 6.283,
        d = r() * 1.6,
        h = r.range(3, 6),
        lean = r.range(0.2, 1.2),
        x0 = Math.cos(a) * d,
        z0 = Math.sin(a) * d,
        B = [];
      for (let k = 0; k <= 2; k += far ? 2 : 1) {
        const t = k / 2;
        B.push([x0 + Math.cos(a) * lean * t * t, -0.5 + h * t, z0 + Math.sin(a) * lean * t * t]);
      }
      const sec = (t, j, n) => [Math.cos((j / n) * 6.2832 + a) * 0.11 * (1 - t), Math.sin((j / n) * 6.2832 + a) * 0.05 * (1 - t) + 0.001];
      s.add(
        far ? tipGeo(B, (t, k) => (k ? null : [0, 1, 2].map((j) => sec(0, j, 3)))) : sweepGeo(B, sec, 3, { caps: false }),
        i % 3 ? P.lime : P.bamboo,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        i % 3 ? P.leaf : P.thatch,
      );
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5,
        x = Math.cos(a) * 0.7,
        z = Math.sin(a) * 0.7,
        h = 4.6 + i * 0.5;
      s.add(new CylinderGeometry(0.035, 0.05, h, 3, 1, true), P.leaf, x, h / 2 - 0.5, z);
      s.surf('cloth').cyl(0.13, 0.13, 0.75, x, h - 1.1, z, 0x5a3a22, far ? 3 : 5); // (the bulrush: a brown velvet head)
      s.surf('foliage');
    }
    s.surf(null);
  };
  def('reeds', (s) => reeds(s, false), {
    anim: 'sway',
    reach: 450, // (a clump of stems at the water's edge: not a thing to draw from across the map)
    cell: 1000, // (big squares: see the palm)
    far: (s) => reeds(s, true),
  });
  // it stands on its roots, clear of the water. (Roots and trunk are bark, smooth and fissured: `plaster`, not the planks `wood` lays)
  // (FAR: the same seven arches of root, three-sided, the trunk open, the same four lenses of crown where they are, each a
  //  lump of twenty-four triangles with the near one's widest ring and its rounded top. It was four roots and three discs.)
  // (THE ROOTS: it stood on seven half-hoops. A mangrove stands on its prop roots: each leaves the trunk somewhere between two
  //  and seven metres up, arches out and down and goes into the water a few metres off, tapering, crooked, and some fork near
  //  the bottom into two; the trunk itself starts where the highest of them leave it. Each root is one bent stem, five-sided
  //  near (three far), on the same path near and far.)
  const mangrove = (s, far) => {
    s.surf('plaster');
    const rr = makeRng(31),
      n = far ? 3 : 5;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + rr.range(-0.2, 0.2),
        h0 = 2.2 + rr() * 4.8,
        d = 3.6 + rr() * 3.4,
        ca = Math.cos(a),
        sa = Math.sin(a),
        RP = [];
      const m = far ? 3 : 5;
      for (let k = 0; k <= m; k++) {
        const t = k / m,
          rad = 0.7 + (d - 0.7) * Math.sin(t * 1.5708) ** 0.8,
          y = h0 * (1 - t * t) * (1 + 0.25 * Math.sin(t * Math.PI)) - 0.7 * t,
          wob = Math.sin(t * 5 + i) * 0.25 * t;
        RP.push([ca * rad - sa * wob, y, sa * rad + ca * wob]);
      }
      const sect = (t, j, nn) => [Math.cos((j / nn) * 6.2832) * (0.34 - t * 0.17), Math.sin((j / nn) * 6.2832) * (0.34 - t * 0.17)];
      s.add(sweepGeo(RP, sect, n, { caps: true }), P.dteak, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.teak);
      // (and every other one forks near the water: a second root from its last third, out to one side)
      if (i % 2) {
        const q = RP[Math.floor(m * 0.55)],
          b = a + 0.5,
          F = [];
        for (let k = 0; k <= (far ? 2 : 4); k++) {
          const t = k / (far ? 2 : 4);
          F.push([q[0] + Math.cos(b) * 1.8 * t, q[1] * (1 - t) - 0.7 * t, q[2] + Math.sin(b) * 1.8 * t]);
        }
        s.add(
          sweepGeo(F, (t, j, nn) => [Math.cos((j / nn) * 6.2832) * (0.2 - t * 0.08), Math.sin((j / nn) * 6.2832) * (0.2 - t * 0.08)], n, { caps: true }),
          P.dteak,
        );
      }
    }
    // the trunk, from where the highest roots leave it up into the crown
    s.add(new CylinderGeometry(0.9, 1.25, 12.4, far ? 6 : 9), P.dteak, 0, 8.6, 0, 0, 0, 0, 1, 1, 1, P.teak);
    s.surf(null);
    const r = makeRng(6);
    for (let i = 0; i < 4; i++) {
      const a = r() * 6.283,
        d = i ? r.range(3, 6) : 0,
        R = r.range(4.8, 6.4),
        x = Math.cos(a) * d,
        y = 15 + r.range(-1, 2),
        z = Math.sin(a) * d,
        col = i % 2 ? P.dleaf : P.leaf;
      if (far)
        s.add(
          lumpGeo(
            [
              [0, -0.6 * R],
              [1.14 * R, -0.05 * R],
              [0.75 * R, 0.42 * R],
              [0, 0.6 * R],
            ],
            6,
          ),
          col,
          x,
          y,
          z,
          0,
          i,
          0,
          1,
          1,
          1,
          P.lime,
        );
      else s.ball(R, x, y, z, col, 1.2, 0.6, 1.2, 6, P.lime);
    }
  };
  def('mangrove', (s) => mangrove(s, false), {
    cast: true,
    anim: 'sway',
    far: (s) => mangrove(s, true),
  });
  // A KARST TOWER. (THE REVIEW: two lumpy rocks, one on the other.) A tower of limestone a hundred metres high, as the river
  // country's are: flared at the foot into its own fallen scree, waisted, bulging again under an overhang near the top and
  // crowned with a dome of forest; fluted from top to foot where the rain has run for a hundred thousand years, its beds
  // standing out as ledges every so far, and the ledges green where anything can root; streaked black and rust where the
  // water comes down, pale where it is dry, mossed at the foot. A lesser tower stands against its shoulder.
  // (The towers on the horizon, two to six kilometres off and never nearer, are `karsthz`: the same builder with fewer corners.
  //  The near ones swap to that shape only past 900 m: Scatter keeps a landmark's own shape that long.)
  const KST = rgb3(P.karst),
    KST2 = rgb3(0x8f9c8c),
    KPALE = rgb3(0xc9ccbc),
    KDARK = rgb3(0x3c4440),
    KRUST = rgb3(0xa08a62),
    KALG = rgb3(0x4a5a40),
    KLEAF = rgb3(P.dleaf),
    KMOSS = rgb3(P.moss),
    KCAVE = rgb3(0x1c211e);
  // (THE REVIEW OF 12 DECEMBER: "bottles". A smooth round flask with three hoops of ledge round it and a green cork. Now:)
  // The plan of the tower is not a circle: three to five broad buttresses stand out of it with bays between, turning a little
  // as they rise (`lobes`), and every face is cut by the rain's flutes, sharp grooves between rounded ribs, running from crown
  // to foot (`flute`). Its axis wanders as it rises. The beds come out as ledges on ONE SIDE ONLY, where a bed is harder than
  // the one under it, each undercut beneath (the softer bed weathers back) and green on top where anything can root, with
  // trees clinging to it; under each ledge the water that runs off it streaks the face black and algae-green; strata show
  // as faint bands of tone; overhang undersides are dark, dry faces pale, the foot mossed. The crown is a dome of forest, a
  // few trees standing up out of it.
  // (FAR, from 900 m (a landmark: Scatter swaps it late), and `karsthz` on the horizon: the same profile, plan, axis and ledges
  //  from the same numbers at seven corners and a third of the rings; the same leaf masses as cheaper lumps; the cliff trees
  //  and the emergent crowns left out.)
  const tower = (s, far, o, sea = false) => {
    // (near: the plan in FOUR corners to every flute, so that a flute's floor, its two shoulders and the rib between are each a
    //  corner of their own and the grooves are cut into the outline, not smoothed away between corners too far apart; far: the
    //  same plan and profile at a handful of corners, the flutes left out: at 900 m a flute is a third of a pixel)
    // (far, past 350 m: two corners to a flute, its floor and its rib, so that the fluting still shows as it swaps; on the
    //  horizon (`sea`: karsthz, two kilometres and more), and the lesser tower far, the plan's own handful of corners)
    const plain = sea || (far && !o.farFl),
      N = plain ? o.n0 : far ? o.fl * 2 : o.fl * 4;
    // (the profile drawn three percent wider than its numbers: the flutes cut into the outline took the tower's measured breadth
    //  a hair under what it was, and Declash, which weighs a rock against a tree in it by breadth, then took one small tower out
    //  for a kapok at its foot)
    const R = (y) => 1.03 * R0(y);
    const R0 = (y) => {
      const P0 = o.prof;
      if (y <= P0[0][0]) return P0[0][1];
      for (let i = 1; i < P0.length; i++)
        if (y <= P0[i][0]) {
          const [y0, r0] = P0[i - 1],
            [y1, r1] = P0[i];
          return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
        }
      return P0[P0.length - 1][1];
    };
    const axis = (y) => [o.x + o.lean[0] * y + Math.sin(y * 0.031 + o.seed) * o.wob, o.z + o.lean[1] * y + Math.cos(y * 0.027 + o.seed * 1.3) * o.wob];
    const sect = (a, y) => {
      const tw = y * 0.005,
        lobes = 0.15 * Math.cos(o.lb * a + o.seed + tw * o.lb) + 0.08 * Math.cos((o.lb + 2) * a + o.seed * 2.1 - tw),
        // (and great lumps and hollows that come and go up the height: the silhouette is never the same from two sides)
        lump = (fbm3(Math.cos(a) * 0.9 + o.seed * 3, y * 0.016, Math.sin(a) * 0.9, 2) - 0.5) * 0.55,
        n = (fbm3(Math.cos(a) * 1.4 + o.seed, y * 0.03, Math.sin(a) * 1.4, 3) - 0.5) * 0.14;
      return 1 + lobes + lump + n;
    };
    // THE FLUTES: corner j of a ring is the floor of flute j/4, a shoulder, the crown of a rib, or the other shoulder. Each flute
    // its own depth, and that depth coming and going up the height (a groove deepens into a slot, runs out, starts again); none
    // on the dome (the forest is there) nor in the buried flare.
    const fh = (k) => {
      const v = Math.sin(k * 127.1 + o.seed * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const flute = (j, y) => {
      if (plain) return 0;
      const g = far ? j >> 1 : j >> 2,
        ph = far ? (j & 1) * 2 : j & 3,
        d =
          o.fd * (0.45 + 0.9 * fh(g)) * (0.35 + 1.1 * fbm3(g * 1.7 + o.seed, y * 0.022, 0.3, 2)) * smoothstep((o.top - 14 - y) / 10) * smoothstep((y + 2) / 8);
      return ph === 0 ? -d : ph === 2 ? d * 0.12 : -d * 0.3;
    };
    // a ledge stands out only over its own arc (centre angle, half width), as far as `out`
    const win = (L, a) => {
      const c = Math.cos(a - L[1]),
        cw = Math.cos(L[2]);
      return c <= cw ? 0 : Math.sqrt((c - cw) / (1 - cw));
    };
    // CAVES AND NOTCHES (`dents`: [height, centre angle, half width, how tall, how deep]): a cave a narrow, tall hollow going
    // well in, a notch a long low groove along an old water level; each with the rock over it standing out a little as a lip.
    const dents = far ? [] : o.dents || [];
    const dentAt = (a, y) => {
      let k = 0;
      for (const D of dents) k = Math.max(k, win([0, D[1], D[2]], a) * Math.max(0, 1 - Math.abs(y - D[0]) / (D[3] * 0.5)));
      return k;
    };
    const ring = (y, k = 1, L = null, D = null) => {
      const pts = [],
        [cx, cz] = axis(y);
      for (let j = 0; j < N; j++) {
        const a = (j / N) * 6.2832;
        let r = R(y) * sect(a, y) * (L ? 1 + (k - 1) * win(L, a) : k) * (1 + flute(j, y));
        if (D) r *= 1 - D[4] * win([0, D[1], D[2]], a);
        pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
      }
      return { y, pts };
    };
    const lipRing = (y, D) => {
      const pts = [],
        [cx, cz] = axis(y);
      for (let j = 0; j < N; j++) {
        const a = (j / N) * 6.2832,
          r = R(y) * sect(a, y) * (1 + flute(j, y)) * (1 + 0.05 * win([0, D[1], D[2] * 1.1], a));
        pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
      }
      return { y, pts };
    };
    // every ring the tower has, in order up it: its own heights, the four of each ledge, the three of each dent
    const spec = [];
    for (const y of far ? o.far : o.ys) {
      const L = o.ledges.find((l) => Math.abs(l[0] - y) < 0.01);
      if (!L) spec.push({ y, f: () => ring(y) });
      else if (far) spec.push({ y: y - 1.2, f: () => ring(y - 1.2, 1 + L[3] * 0.7, L) }, { y: y + 0.5, f: () => ring(y + 0.5, 1) });
      else
        spec.push(
          { y: y - 3, f: () => ring(y - 3, 1 - L[3] * 0.5, L) },
          { y: y - 0.8, f: () => ring(y - 0.8, 1 + L[3], L) },
          { y, f: () => ring(y, 1 + L[3], L) },
          { y: y + 0.5, f: () => ring(y + 0.5, 1) },
        );
    }
    // (a cave is one ring pulled in, between the tower's own rings either side of it: a tall dark hollow; a notch, long and low,
    //  is three rings of its own, with the lip over it)
    for (const D of dents)
      if (D[2] < 0.5) spec.push({ y: D[0], f: () => ring(D[0], 1, null, D), d: true });
      else
        spec.push(
          { y: D[0] - D[3] * 0.5, f: () => ring(D[0] - D[3] * 0.5) },
          { y: D[0], f: () => ring(D[0], 1, null, D), d: true },
          { y: D[0] + D[3] * 0.5, f: () => lipRing(D[0] + D[3] * 0.5, D), d: true },
        );
    spec.sort((p, q) => p.y - q.y);
    const rings = [];
    for (const p of spec) {
      const last = rings.length ? rings[rings.length - 1] : null;
      if (last && p.y - last.y < 0.45) {
        if (p.d) rings[rings.length - 1] = { ...p.f(), y: Math.max(p.y, last.y) };
        continue;
      }
      rings.push(p.f());
    }
    const under = (x, y, z) => {
      // (how much of the run-off from a ledge above comes down this part of the face: 1 just under it, nothing 22 m down)
      let w = 0;
      const a = Math.atan2(z - axis(y)[1], x - axis(y)[0]);
      for (const L of o.ledges) if (y < L[0] && y > L[0] - 22) w = Math.max(w, win(L, a) * (1 - (L[0] - y) / 22));
      return w;
    };
    s.surf('rock').add(
      ringsGeo(
        rings,
        (x, y, z, ny) => {
          const [cx, cz] = axis(y),
            a = Math.atan2(z - cz, x - cx),
            tone = fbm3(x * 0.05, y * 0.02, z * 0.05, 3),
            streak = fbm3(Math.cos(a) * 3.2 + o.seed, y * 0.004, Math.sin(a) * 3.2, 3),
            rust = fbm3(Math.cos(a) * 2 + 9, y * 0.01, Math.sin(a) * 2, 2),
            bed = 0.5 + 0.5 * Math.sin(y * 0.42 + tone * 3.0),
            drip = under(x, y, z),
            // (the floor of a flute is darker and wetter than the rib beside it: how far in from the ring's own outline this corner lies)
            groove = plain ? 0 : Math.max(0, 1 - Math.hypot(x - cx, z - cz) / Math.max(1, R(y) * sect(a, y))) * 6;
          let c = mix3(KST, KST2, tone * 0.8 + bed * 0.2);
          c = mix3(c, KPALE, Math.max(0, 0.45 - streak) * 1.2 * (1 - drip));
          c = mix3(c, KDARK, Math.min(0.85, Math.max(0, streak - 0.47) * 4.2 + drip * 0.55 + Math.min(0.35, groove * 0.35)));
          c = mix3(c, KALG, drip * (0.4 + 0.4 * tone));
          c = mix3(c, KRUST, Math.max(0, rust - 0.6) * 2.2 * (1 - drip));
          c = mix3(c, KDARK, smoothstep((-ny - 0.25) / 0.5) * 0.55);
          // (in a cave the light fails: its back almost black)
          c = mix3(c, KCAVE, Math.min(1, dentAt(a, y) * 1.6));
          c = mix3(c, KMOSS, 1 - smoothstep((y + 6) / 14));
          // (in the sea: the pale band the water has bleached and the dark wet rock under it, at the height of the sea for a
          //  horizon tower stood 6 m down and drawn 1.4 to 4.4 times as tall: tools placed in Monsoon.js `_horizon`)
          if (sea) c = mix3(mix3(c, KPALE, smoothstep((y - 0.6) / 0.8) * (1 - smoothstep((y - 4.6) / 1.4)) * 0.85), KDARK, 1 - smoothstep((y - 0.4) / 1.0));
          // (scrub wherever anything can hold: in patches over the faces that do not overhang, thicker under the ledges where
          //  they drip and in the grooves; and the crown's forest drapes down its shoulders, raggedly)
          const veg = fbm3(x * 0.045 + o.seed, y * 0.035, z * 0.045, 3);
          c = mix3(
            c,
            mix3(KLEAF, KMOSS, tone * 0.6),
            smoothstep((veg + drip * 0.3 + Math.max(0, ny) * 0.5 - 0.47) / 0.06) * smoothstep((ny + 0.2) / 0.2) * 0.95,
          );
          c = mix3(c, KLEAF, smoothstep((ny - 0.35) / 0.3));
          c = mix3(c, mix3(KLEAF, KMOSS, veg), smoothstep((y - o.top + 17 + (veg - 0.5) * 40) / 4));
          return c;
        },
        { smooth: true, caps: true },
      ),
      [1, 1, 1],
    );
    s.surf(null);
    const r = makeRng(o.seed * 7 + 3),
      // (far, a ledge's scrub is a slab-shaped lump of the same box: it is flat already)
      leafy = (sz, x, y, z, col, sy = 0.55, det = 1) =>
        far
          ? rockFar(s, sz, x, y, z, col, 1.2, sy, 1.2, o.seed + x, det, 0.4, P.lime, det ? 'round' : 'slab')
          : s.rock(sz, x, y, z, col, 1.2, sy, 1.2, o.seed + x, det, 0.4, P.lime);
    // the forest on the crown: masses of leaf ON the dome, each half out of it, from the top down over its shoulders, so that its
    // outline against the sky is the bumpy outline of tree crowns and not the smooth neck of a bottle
    {
      const yc = o.prof[o.prof.length - 1][0],
        [cx, cz] = axis(yc - 4);
      for (let i = 0; i < o.crown; i++) {
        const a = r() * 6.283,
          yy = i ? yc - r.range(2, 15) : yc - 1.5,
          [ax, az] = axis(yy),
          sz = o.cr * r.range(0.7, 1.1),
          d = i ? R(yy) * sect(a, yy) + sz * 0.15 : 0;
        leafy(sz, ax + Math.cos(a) * d, yy, az + Math.sin(a) * d, i % 3 ? P.leaf : P.dleaf, 0.6, i < 2 ? 1 : 0); // (the top two round, the rest on the shoulders in fewer faces: they are seen against the rock, not the sky)
      }
      // (a few crowns standing up out of it: the dome reads as forest, not a cap)
      for (let i = 0; i < 2; i++) {
        const a = r() * 6.283, // (drawn near and far alike, so that both take the same numbers from here on)
          d = R(yc - 6) * r.range(0.2, 0.5),
          x = cx + Math.cos(a) * d,
          z = cz + Math.sin(a) * d,
          y = yc - 3 - d * 0.3;
        if (!far) {
          s.surf('plaster').cyl(0.35, 0.55, 7, x, y - 2, z, P.dteak, 4);
          s.surf(null);
          s.rock(o.cr * 0.55, x, y + 5.5, z, i ? P.leaf : P.lime, 1.3, 0.6, 1.3, o.seed + 40 + i, 0, 0.35, P.dleaf);
        }
      }
    }
    // on each ledge, over its own arc: bushes along it, and a tree or two clinging at its lip, leaning out from the face
    for (const L of o.ledges) {
      const [cx, cz] = axis(L[0]);
      for (let i = 0; i < L[4]; i++) {
        const a = L[1] + (i / Math.max(1, L[4] - 1) - 0.5) * L[2] * 1.1,
          d = R(L[0]) * sect(a, L[0]) * (1 + L[3] * 0.55),
          sz = o.lr * r.range(0.8, 1.2);
        leafy(sz, cx + Math.cos(a) * d, L[0] + sz * 0.12, cz + Math.sin(a) * d, i % 2 ? P.leaf : P.dleaf, 0.6, 0);
        const h = r.range(5, 8);
        if (!far && i % 2 === 0) {
          const dd = R(L[0]) * sect(a, L[0]) * (1 + L[3] * 0.85),
            x = cx + Math.cos(a) * dd,
            z = cz + Math.sin(a) * dd;
          // (the trunk rooted in the ledge, leaning out over the drop; its crown over the lip)
          s.surf('plaster').add(
            new CylinderGeometry(0.16, 0.3, h, 4),
            P.dteak,
            x + Math.cos(a) * h * 0.2,
            L[0] + h * 0.45,
            z + Math.sin(a) * h * 0.2,
            Math.sin(a) * 0.42,
            0,
            -Math.cos(a) * 0.42,
          );
          s.surf(null);
          s.rock(
            o.lr * 0.75,
            x + Math.cos(a) * h * 0.42,
            L[0] + h * 0.92,
            z + Math.sin(a) * h * 0.42,
            P.leaf,
            1.3,
            0.55,
            1.3,
            o.seed + 60 + i,
            0,
            0.35,
            P.lime,
          );
        }
      }
    }
    // FALLEN BLOCKS at the foot: slabs of the face that came away, lying against the flare where they stopped, half sunk in
    // it (where the ground stands higher they are under it; where it falls away they are against the tower, never in the air).
    // Angular: limestone breaks along its beds. Drawn far as well (from 350 m a block is still ten pixels).
    if (!sea)
      for (let i = 0; i < o.blocks; i++) {
        const a = o.seed * 1.7 + i * 2.39,
          yb = 8 + ((i * 1.3) % 3),
          sz = (o.prof[0][1] / 30) * (3.2 + ((i * 0.77) % 1) * 1.8),
          [cx, cz] = axis(yb),
          d = R(yb) * sect(a, yb) + sz * 0.35;
        s.surf('rock').rock(sz, cx + Math.cos(a) * d, yb, cz + Math.sin(a) * d, P.karst, 1.35, 0.75, 1.0, o.seed * 11 + i, 0, 0.3, P.moss);
        s.surf(null);
      }
    // HANGING VINES: from the lips of the ledges and from under the bulge of the crown, the forest's lianas hang down the face,
    // each clear of the rock all the way down (it is stopped where the face below comes out to meet it), tapering, a little
    // bowed. (Near only: a vine is a few centimetres of a pixel from 900 m.)
    if (!far) {
      const vine = (a, y0, out, len, rad, seed) => {
        const [c0x, c0z] = axis(y0),
          r0 = R(y0) * sect(a, y0) * out,
          sx = c0x + Math.cos(a) * r0,
          sz = c0z + Math.sin(a) * r0;
        let L = 0;
        for (let d = 1; d <= len; d += 1) {
          const [cx, cz] = axis(y0 - d),
            face = R(y0 - d) * sect(a, y0 - d) * (1 + o.fd * 0.15) + rad + 0.5;
          if (Math.hypot(sx - cx, sz - cz) < face) break;
          L = d;
        }
        if (L < 3) return;
        const pts = [];
        for (let k = 0; k <= 4; k++) {
          const t = k / 4,
            b = Math.sin(t * Math.PI) * 0.5;
          pts.push([sx + Math.cos(a) * b + Math.sin(seed + t * 3) * 0.25, y0 + 0.4 - t * L, sz + Math.sin(a) * b + Math.cos(seed + t * 2) * 0.25]);
        }
        s.add(
          sweepGeo(
            pts,
            (t, j, n) => {
              const q = (j / n) * 6.2832,
                w = rad * (1 - t * 0.7);
              return [Math.cos(q) * w, Math.sin(q) * w];
            },
            3,
          ),
          seed % 2 ? P.dleaf : P.moss,
        );
      };
      s.surf('foliage');
      for (const L of o.ledges)
        for (let i = 0; i < L[4] + 1; i++) {
          const a = L[1] + (r() - 0.5) * L[2] * 1.4;
          vine(a, L[0] - 0.6, 1 + L[3] * win(L, a) * 0.9, r.range(7, 16), r.range(0.14, 0.22), i + L[0]);
        }
      const yb = o.prof.reduce((m, p) => (p[1] > m[1] && p[0] > o.top * 0.6 ? p : m), [0, 0])[0];
      for (let i = 0; i < o.vines; i++) vine(r() * 6.283, yb - 1, 1.02, r.range(9, 24), r.range(0.15, 0.25), 70 + i);
      s.surf(null);
    }
  };
  // (ledges: [height, centre angle, half width of its arc, how far it stands out, bushes on it])
  // (dents: [height, centre angle, half width, how tall, how deep]: caves and notches; fl: flutes round it; fd: their depth)
  const karst = (s, far, sea = false) => {
    tower(
      s,
      far,
      {
        x: 0,
        z: 0,
        seed: 8,
        fl: 10,
        farFl: true, // (the big tower keeps its flutes past 350 m; the lesser one's are too small to show there)
        fd: 0.14,
        lb: 3,
        n0: 7,
        lean: [0.03, -0.015],
        wob: 2.2,
        top: 107.5,
        prof: [
          [-14, 30],
          [-4, 23],
          [8, 19.5],
          [22, 19],
          [34, 20],
          [46, 17.5],
          [58, 16.5],
          [68, 18.5],
          [78, 21],
          [88, 21.5],
          [95, 19],
          [101, 14.5],
          [105, 8],
          [107.5, 2],
        ],
        ys: [-14, -4, 8, 22, 34, 44, 54, 62, 70, 78, 84, 90, 95, 101, 105, 107.5],
        far: [-14, 6, 34, 62, 84, 96, 107.5],
        ledges: [
          [34, 0.6, 1.2, 0.09, 3],
          [62, 2.9, 1.0, 0.08, 3],
          [84, 4.6, 1.3, 0.1, 4],
        ],
        dents: [
          [15, 1.9, 0.2, 10, 0.34],
          [49, 4.1, 0.15, 7, 0.3],
          [26.5, 3.5, 0.95, 2.6, 0.11],
        ],
        vines: 6,
        blocks: 4,
        crown: 9,
        cr: 6.5,
        lr: 4.2,
      },
      sea,
    );
    tower(
      s,
      far,
      {
        x: 13,
        z: 9,
        seed: 3,
        fl: 6,
        fd: 0.13,
        lb: 2,
        n0: 5,
        lean: [0.04, 0.03],
        wob: 1.4,
        top: 55,
        prof: [
          [-12, 19],
          [-2, 14],
          [12, 12.5],
          [24, 13],
          [34, 12.5],
          [44, 11.5],
          [50, 8],
          [53, 4],
          [55, 1],
        ],
        ys: [-12, 8, 16, 24, 34, 42, 48, 51, 53, 55],
        far: [-12, 10, 24, 48, 55],
        ledges: [[24, 0.9, 1.1, 0.1, 2]],
        dents: [[38, 4.2, 0.22, 6, 0.3]],
        vines: 3,
        blocks: 2,
        crown: 5,
        cr: 4.6,
        lr: 3.2,
      },
      sea,
    );
  };
  def('karst', (s) => karst(s, false), { cast: true, far: (s) => karst(s, true) });
  def('karsthz', (s) => karst(s, true, true), { lod: false });
  // A MOSSY RIVER BOULDER. (THE REVIEW: one lumpy green ball of eighty faces, and from far a cut stone of twenty-four.) A
  // stone the river has rolled and rounded and left on the bank or in the shallows: grey-green granite, darker and wet low
  // down where the water reaches it, a cushion of moss over its crown and down the side the sun does not dry, rusty lichen
  // in patches on the bare rock; a second, smaller stone fetched up against its flank, and cobbles round its foot.
  // (FAR, from 120 m: the same big stone, the lesser one from the same noise with one split fewer, the same colours where they
  //  are; the cobbles left out. Shaded round: the corners are joined, so eighty faces read as a rolled stone and not a cut one.
  //  Near 200 triangles, far 100: there are nine hundred, and the near ones are all drawn again into the shadows.)
  const MSTONE = rgb3(0x6f7a72),
    MSTONE2 = rgb3(0x8a938a),
    MWET = rgb3(0x3c4440),
    MMOSS = rgb3(0x4f7a32),
    MMOSS2 = rgb3(0x6d9a3a),
    MLICH = rgb3(0xa08a5a);
  const mossCol = (lift) => (x, y, z, ny) => {
    const n = fbm3(x * 0.7 + 3, y * 0.7, z * 0.7, 3),
      m = fbm3(x * 0.35, y * 0.5 + 7, z * 0.35, 2);
    let c = mix3(MSTONE, MSTONE2, n);
    c = mix3(c, MLICH, Math.max(0, fbm3(x * 1.9, y * 1.9, z * 1.9 + 5, 2) - 0.62) * 2.5);
    c = mix3(c, MWET, 1 - smoothstep((y - lift) / 0.9));
    const moss = smoothstep((ny + (m - 0.5) * 0.9 - 0.25 + Math.max(0, -z) * 0.04) / 0.35);
    return mix3(c, mix3(MMOSS, MMOSS2, n), moss);
  };
  const mossrock = (s, far) => {
    s.surf('rock');
    s.add(boulderGeo(3.4, 1.2, 0.7, 1, 12, 1, 0.4, mossCol(-0.6)), [1, 1, 1], 0, 1.2, 0);
    s.add(boulderGeo(1.5, 1.1, 0.75, 1.2, 31, far ? 0 : 1, 0.38, mossCol(-0.4)), [1, 1, 1], 3.9, 0.5, 1.7, 0, 0.6, 0);
    if (!far)
      for (const [a, rr] of [
        [2.3, 0.6],
        [4.4, 0.45],
      ])
        s.add(boulderGeo(rr, 1.2, 0.6, 1, 50 + rr * 10, 0, 0.3, mossCol(0.6)), [1, 1, 1], Math.cos(a) * 4.6, rr * 0.15, Math.sin(a) * 3.9, 0, a, 0);
    s.surf(null);
  };
  def('mossrock', (s) => mossrock(s, false), { cast: true, cell: 1000, far: (s) => mossrock(s, true) }); // (big squares: see the palm)
  // ── what floats ──
  // A GIANT WATER LILY (tinted: the flower). (THE REVIEW: three discs and six cones.) The pad, flat on the water with its
  // rim turned up all round and a notch where it splits to the stalk, the ribs that hold it spread across it; and the
  // flower standing out of the water off its edge, petals in two rings round a glowing heart, the outer ones laid back.
  // (FAR: the same pad with its turned-up rim and its notch in fewer facets, the ribs as dark strips laid on it, the stalk,
  //  and the same twelve petals as cupped blades of nine triangles. It was a green drum and a cone.)
  const lily = (s, g, far) => {
    s.surf('paint'); // (one great waxy leaf, smooth: not a mass of small leaves, which is what `foliage` draws)
    s.add(
      new LatheGeometry(
        (far
          ? [
              [0.001, 0.12],
              [5.6, 0.15],
              [6.2, 0.62],
              [5.75, 0.36],
              [0.001, 0.32],
            ]
          : [
              [0.001, 0.12],
              [5.4, 0.12],
              [5.95, 0.25],
              [6.2, 0.62],
              [6.05, 0.7],
              [5.75, 0.36],
              [0.001, 0.32],
            ]
        ).map(([r, h]) => new Vector2(r, h)),
        far ? 10 : 14,
        0.25,
        6.03,
      ),
      P.leaf,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      P.lime,
    );
    // (the two lips of the notch meet at the middle: one stands 2 cm higher than the other, or their tops and feet lie in one plane there: tools/zfight.mjs)
    for (const k of [0.25, 6.28]) s.add(new BoxGeometry(5.9, 0.5, 0.1), P.leaf, Math.cos(k) * 2.95, k < 1 ? 0.4 : 0.42, -Math.sin(k) * 2.95, 0, k, 0);
    for (let i = 0; i < 9; i++) {
      const a = 0.55 + i * 0.64;
      // (far: each rib a dark strip laid just over the pad, two triangles: from that far it is a line, not a ridge)
      if (far) {
        const q = new PlaneGeometry(5.2, 0.16);
        q.rotateX(-Math.PI / 2);
        s.add(q, 0x3a7a3a, Math.cos(a) * 2.7, 0.4, -Math.sin(a) * 2.7, 0, a, 0);
      } else s.add(new BoxGeometry(5.2, 0.08, 0.16), 0x3a7a3a, Math.cos(a) * 2.7, 0.34 + (i % 3) * 0.012, -Math.sin(a) * 2.7, 0, a, 0); // (the ribs meet at the middle: no two neighbours at one height)
    }
    s.cyl(0.18, 0.22, 1.0, 2.6, 0.1, 1.6, P.dleaf, far ? 5 : 6);
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + ring * 0.52,
          d = [Math.cos(a), 0, Math.sin(a)],
          L = ring ? 0.9 : 1.2,
          up = ring ? 0.9 : 0.35,
          Q = [0, 1, 2, 3].map((j) => [2.6 + d[0] * (0.2 + (j / 3) * L), 1.0 + Math.sin((j / 3) * 1.6) * up, 1.6 + d[2] * (0.2 + (j / 3) * L)]),
          w = (t) => 0.12 + Math.sin(t * Math.PI * 0.85) * 0.32;
        s.add(
          far
            ? tipGeo([Q[0], Q.slice(1, 3).reduce((p, q) => p.map((v, c) => (v + q[c]) / 2)), Q[3]], (t, k) =>
                k
                  ? [
                      [w(t), w(t) * 0.4],
                      [-w(t), w(t) * 0.4],
                      [0, -0.04],
                    ]
                  : null,
              )
            : sweepGeo(
                Q,
                (t, j) =>
                  [
                    [w(t), w(t) * 0.4],
                    [0, 0.04],
                    [-w(t), w(t) * 0.4],
                    [0, -0.04],
                  ][j],
                4,
                { caps: false, flat: true },
              ),
          [1, 1, 1],
        );
      }
    s.surf(null);
    if (!far) g.ball(0.32, 2.6, 1.25, 1.6, G.lantern, 1, 0.8, 1, 6);
  };
  defDyed('lily', '_petals', (s, g) => lily(s, g, false), { anim: 'bob', far: (s) => lily(s, null, true) });
  // A SAMPAN (tinted: the awning takes the colour). Bow to +Z. (It was an egg with a drum on it, and a deck wider than the
  // hull it lay on.) A hull of planks that sweeps up at both ends to a stem post, with a keel, a rubbing strake and a
  // gunwale along its sheer and an eye painted either side of the bow; a floor of bamboo poles; the awning, a woven half
  // barrel lined inside and bound on three hoops; baskets, a jar and a coil of rope forward; the sculling oar over the
  // stern on its pin, and a lantern hung from a crooked pole.
  // (FAR, from 120 m: the same hull on the same lines in fewer planks, its posts, gunwale, strake and eyes; the floor in one;
  //  the awning on its three hoops; the baskets of fruit and the jar; the lantern on its pole and the oar. Left out: the keel
  //  under the water, what is inside the awning, the rope, the pin. It was a bare hull with a white sheet over it.)
  const sampan = (s, g, far) => {
    const L = 7.5,
      half = (a) => 2.05 * Math.pow(Math.max(0, 1 - a ** 2.4), 0.55) + 0.06,
      bot = (a) => -0.55 + 0.95 * a ** 2.5,
      top = (a) => 1.0 + 1.0 * a ** 3.5,
      flare = (h) => 0.45 + 0.55 * Math.sqrt(h),
      at = (z) => Math.min(1, Math.abs(z) / L), // (how far towards an end)
      side = (z, h, k) => [k * half(at(z)) * flare(h), bot(at(z)) + h * (top(at(z)) - bot(at(z))), z];
    const hull = new BoxGeometry(1, 1, 1, 2, far ? 2 : 3, far ? 8 : 12),
      p = hull.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        h = p.getY(i) + 0.5,
        z = p.getZ(i) * 2 * L,
        a = at(z);
      p.setXYZ(i, x * 2 * half(a) * flare(h), bot(a) + h * (top(a) - bot(a)) - (h === 0 ? (1 - 4 * x * x) * 0.18 * (1 - a) : 0), z);
    }
    hull.computeVertexNormals();
    s.add(hull, P.dteak, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.teak);
    // keel, stem and stern posts
    const keel = (z) => [0, bot(at(z)) - 0.18 * (1 - at(z)) - 0.05, z];
    if (!far) for (let i = 0; i < 6; i++) rod(s, P.dteak, keel(-7.2 + i * 2.4), keel(-4.8 + i * 2.4), 0.16);
    for (const k of [-1, 1]) rod(s, P.dteak, [0, 0.35, k * 7.35], [0, 2.3, k * 7.75], 0.2);
    // the gunwale along the sheer, and a rubbing strake halfway down
    const ts = [-0.97, -0.62, 0, 0.62, 0.97];
    for (const k of [-1, 1])
      for (let i = 0; i + 1 < ts.length; i++) {
        const z0 = ts[i] * L,
          z1 = ts[i + 1] * L,
          g0 = side(z0, 1, k),
          g1 = side(z1, 1, k),
          r0 = side(z0, 0.58, k),
          r1 = side(z1, 0.58, k);
        rod(s, P.teak, [g0[0] + k * 0.03, g0[1] + 0.05, z0], [g1[0] + k * 0.03, g1[1] + 0.05, z1], 0.16);
        rod(s, P.dteak, [r0[0] + k * 0.04, r0[1], z0], [r1[0] + k * 0.04, r1[1], z1], 0.12);
      }
    // the bow eyes
    for (const k of [-1, 1]) {
      const e = side(6.0, 0.78, k);
      s.surf('paint'); // (painted on the planks)
      s.cyl(0.26, 0.26, 0.05, e[0] + k * 0.04, e[1], 6.0, P.white, far ? 6 : 10, 0, Math.PI / 2 + k * 0.3);
      if (!far) s.cyl(0.13, 0.13, 0.05, e[0] + k * 0.07, e[1], 6.06, 0x1a1410, 8, 0, Math.PI / 2 + k * 0.3);
      s.surf(null);
    }
    // the floor: bamboo poles fore and aft, and a thwart at each end of it (far: the poles as one floor of their colour)
    if (far) s.box(2.98, 0.18, 8.6, 0, 0.97, 0.2, P.bamboo);
    else for (let i = 0; i < 8; i++) s.cyl(0.09, 0.09, 8.6, -1.4 + i * 0.4, 1.06, 0.2, P.bamboo, 5, Math.PI / 2);
    for (const z of [-4.1, 4.5]) s.box(3.5, 0.14, 0.3, 0, 0.98, z, P.teak);
    // the awning: a woven half barrel, lined, on three hoops, its feet on the floor
    s.surf('cloth');
    const shell = (r, len = 5) => {
      const c = new CylinderGeometry(r, r, len, far ? 7 : 12, 1, true, -Math.PI / 2, Math.PI);
      c.rotateX(-Math.PI / 2);
      return c;
    };
    // (r13, RAPIDS-H12: "a bare white half-cylinder of 20 triangles". Near, the awning is six woven mats laid along the boat, each
    //  overlapping the next like the kajang of a river boat, every other one standing 4 cm proud, so the joins read as steps
    //  in the light; a batten along the crown ties them. Far: the one shell, the same size.)
    if (far) s.add(shell(1.86), [1, 1, 1], 0, 1.1, -0.1);
    else {
      for (let i = 0; i < 6; i++) s.add(shell(i % 2 ? 1.9 : 1.86, 0.95), [1, 1, 1], 0, 1.1, -2.2 + i * 0.84);
      s.surf(null);
      s.box(0.12, 0.1, 5.1, 0, 2.93, -0.1, P.dteak); // (the batten along the crown, let into the mats)
      s.surf('cloth');
    }
    s.add(inward(shell(1.8)), [0.8, 0.78, 0.74], 0, 1.1, -0.1);
    s.surf(null);
    for (const z of [-2.58, -0.1, 2.38])
      if (far) s.add(new TorusGeometry(1.83, 0.08, 3, 7, Math.PI), P.dteak, 0, 1.1, z);
      else s.torus(1.83, 0.08, 0, 1.1, z, P.dteak, 0, 0, Math.PI, 8);
    for (const k of [-1, 1]) s.box(0.14, 0.12, 5.1, k * 1.83, 1.06, -0.1, P.dteak);
    if (!far) {
      s.ball(0.55, -0.6, 1.45, -1.2, P.thatch, 1.2, 0.7, 1.5, 6);
      s.ball(0.45, 0.7, 1.4, 0.6, P.thatch, 1.3, 0.75, 1.1, 6);
    }
    // forward: baskets of fruit, a jar, a coil of rope
    for (const [x, z, c] of [
      [-0.75, 3.3, P.saffron],
      [0.7, 3.9, P.coral],
      [-0.15, 4.75, P.lime],
    ]) {
      const y = top(at(z)) + 0.02;
      s.cyl(0.55, 0.42, 0.6, x, y, z, P.thatch, far ? 6 : 8);
      if (!far) s.cyl(0.58, 0.58, 0.08, x, y + 0.56, z, P.dteak, 8);
      s.surf('paint'); // (fruit: smooth skins, not leaf)
      if (far) s.add(new SphereGeometry(0.47, 6, 3), c, x, y + 0.58, z, 0, 0, 0, 1, 0.45, 1);
      else s.ball(0.47, x, y + 0.58, z, c, 1, 0.45, 1, 7);
      s.surf(null);
    }
    s.surf('plaster'); // (the jar is fired clay)
    s.cyl(0.26, 0.4, 0.8, 0.95, top(at(2.9)), 2.9, P.teak, far ? 5 : 7);
    if (!far) {
      s.cyl(0.18, 0.26, 0.14, 0.95, top(at(2.9)) + 0.8, 2.9, P.dteak, 7);
      s.surf('cloth').torus(0.34, 0.1, 0, top(at(5.9)) + 0.1, 5.9, P.thatch, Math.PI / 2, 0, 6.283, 8); // (and that is a coil of rope)
    }
    s.surf(null);
    // aft: the lantern on its crooked pole, the sculling oar on its pin (far: the pole, its crook and the lamp's cap and
    // foot, which hold the light that is drawn at any distance; and the oar)
    const yb = top(at(-4.6));
    s.cyl(0.07, 0.09, 4.2, -1.1, yb - 0.1, -4.6, P.bamboo, far ? 4 : 5);
    if (!far) for (const y of [1.6, 2.8]) s.cyl(0.11, 0.11, 0.1, -1.1, yb + y, -4.6, P.dteak, 5);
    rod(s, P.bamboo, [-1.1, yb + 4.0, -4.6], [-0.2, yb + 4.3, -4.6], 0.1);
    s.box(0.03, 0.42, 0.03, -0.3, yb + 3.9, -4.6, P.dteak);
    s.cyl(0.22, 0.3, 0.1, -0.3, yb + 3.8, -4.6, P.dteak, far ? 5 : 6);
    s.cyl(0.3, 0.22, 0.1, -0.3, yb + 3.04, -4.6, P.dteak, far ? 5 : 6);
    if (!far) g.ball(0.33, -0.3, yb + 3.42, -4.6, G.lantern, 1, 1.15, 1, 7);
    const pin = [0.65, top(at(-6.3)) + 0.2, -6.3];
    if (!far) s.cyl(0.07, 0.07, 0.35, pin[0], pin[1] - 0.25, pin[2], P.dteak, 5);
    const hand = [0.15, yb + 1.5, -4.9],
      d = [pin[0] - hand[0], pin[1] - hand[1], pin[2] - hand[2]],
      end = [pin[0] + d[0] * 1.9, pin[1] + d[1] * 1.9, pin[2] + d[2] * 1.9],
      bl = [pin[0] + d[0] * 1.1, pin[1] + d[1] * 1.1, pin[2] + d[2] * 1.1];
    rod(s, P.bamboo, hand, end, 0.11);
    {
      const dx = end[0] - bl[0],
        dy = end[1] - bl[1],
        dz = end[2] - bl[2],
        Lb = Math.hypot(dx, dy, dz);
      s.add(
        new BoxGeometry(0.42, Lb, 0.07),
        P.teak,
        (bl[0] + end[0]) / 2,
        (bl[1] + end[1]) / 2,
        (bl[2] + end[2]) / 2,
        Math.atan2(dz, dy),
        0,
        -Math.asin(dx / Lb),
      );
    }
  };
  defDyed('sampan', '_linen', (s, g) => sampan(s, g, false), { anim: 'bob', far: (s) => sampan(s, null, true) });
  // A RAFT OF LOGS gone loose from the flume: three trunks in their bark, each with its sawn ends pale and ringed, the
  // stubs of branches, and the two still lashed together where the rope held. (THE REVIEW: three cylinders.)
  // (FAR: the same three trunks, six-sided, bark the same way up, and their pale sawn ends; the branch stubs, the hearts
  //  of the ends and the rope left out. It was three bare cylinders with their colours upside down.)
  // (`land`: the same raft hauled out at the logging camp by the flume, `logpile`: still, not bobbing, each trunk resting on
  //  two skid poles laid across the ground and chocked at the outside so that it cannot roll. The bury audit of 12 December
  //  found these rafts strewn on dry land, sunk to their middles and riding up and down as if afloat.)
  const logs = (s, far, land = false) => {
    const lift = (r) => (land ? 0.5 + r - 0.1 : 0);
    s.surf('plaster'); // (logs in their bark, not sawn planks)
    if (land)
      for (const z of [-3.6, 3.4]) {
        s.cyl(0.26, 0.28, 5.6, 0.05, 0.24, z, P.dteak, far ? 5 : 7, 0, Math.PI / 2, P.teak);
        if (!far)
          for (const k of [-1, 1]) {
            s.surf('wood').box(0.34, 0.3, 0.3, k > 0 ? 2.6 : -2.45, 0.48, z, 0xb08850, 0, 0, k * 0.35);
            s.surf('plaster');
          }
      }
    for (const [x, z, l, r] of [
      [0, 0, 12, 0.8],
      [1.7, 0.8, 10, 0.75],
      [-1.6, -0.6, 11, 0.7],
    ]) {
      const y = 0.1 + lift(r);
      s.cyl(r * 0.92, r, l, x, y, z, P.dteak, far ? 6 : 8, Math.PI / 2, 0, P.teak);
      s.surf('wood'); // (the sawn ends: the wood itself)
      for (const k of [-1, 1]) {
        if (far) {
          // (a disc of six triangles four centimetres proud of the end, facing out)
          s.add(new CircleGeometry(r * 0.86, 6), 0xc8a070, x, y, z + k * (l / 2 + 0.04), 0, k > 0 ? 0 : Math.PI, 0);
          continue;
        }
        // (the sawn face, and its darker heart a hand's breadth across standing three centimetres proud of it: discs,
        //  facing out, over the trunk's own open end; each was a short capped cylinder, eighty triangles an end)
        s.add(new CircleGeometry(r * 0.9, 10), 0xc8a070, x, y, z + k * (l / 2 + 0.035), 0, k > 0 ? 0 : Math.PI, 0);
        s.add(new CircleGeometry(r * 0.3, 6), 0x9a7448, x, y, z + k * (l / 2 + 0.065), 0, k > 0 ? 0 : Math.PI, 0);
      }
      s.surf('plaster');
      if (!far)
        for (let i = 0; i < 2; i++) {
          // (the stubs stand out of the bark on its upper side, where a hauled-out log would not have them rubbed off)
          const a = (land ? 0.6 + i * 1.9 : i * 2.4) + x,
            zz = z + (i ? 2.6 : -3.1);
          s.add(new CylinderGeometry(0.1, 0.18, 0.7, 5), P.dteak, x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1, zz, 0, 0, a - Math.PI / 2);
        }
    }
    s.surf('cloth');
    if (!far)
      for (const z of [-3.5, 3.2]) s.add(new TorusGeometry(1.2, 0.06, 4, 12), 0xb8a070, 0.85, 0.1 + (land ? 0.5 + 0.775 - 0.1 : 0), z, 0, 0, 0, 1.25, 0.85, 1);
    s.surf(null);
  };
  def('log', (s) => logs(s, false), { anim: 'bob', far: (s) => logs(s, true) });
  def('logpile', (s) => logs(s, false, true), { cast: true, far: (s) => logs(s, true, true) });
  def(
    'fish',
    (s) => {
      s.ball(1, 0, 0, 0, P.silver, 0.5, 0.8, 2.3, 7, P.jade);
      lean(new ConeGeometry(0.9, 1.6, 4), P.coral, 0, 0, -2.7, -Math.PI / 2, 0, 0, 1, 1, 0.2)(s);
      lean(new ConeGeometry(0.5, 1.1, 4), P.coral, 0, 0.9, 0, 0, 0, 0, 1, 1, 0.2)(s);
    },
    { anim: 'leap' },
  );
  // ── what people built ──
  // A HOUSE ON STILTS by the water (tinted: the door cloth). (THE REVIEW: four poles, a box and a pyramid.) Six posts of
  // teak, braced crosswise under the floor on two sides and tied at the foot; two bearers and the joists' ends on them; a
  // floor of planks with a veranda at the front behind a rail; walls of split bamboo between a frame of posts, sill and
  // plate, with battens down them; windows lit from inside, a shutter propped open under each; a door hung with cloth; a
  // hip roof of thatch on a closed soffit with a fascia at the eaves, a smoke hood at its peak; a ladder of bamboo up from
  // the ground, and a lantern hung from the eave by the door.
  // (FAR, from 135 m: the same six posts and the crossed braces between them, the ties, the bearers, the floor, the veranda
  //  rail, the walls in their frame with the dark sill and plate round them, the shutters propped out, the door cloth, the
  //  roof on its soffit and fascia with its hips and smoke hood, the ladder's rails and the lamp's cap and foot (the lights
  //  are drawn at any distance, and must hang from something). Left out: joists, plank joints, battens, window frames and
  //  props, the ladder's rungs, the door frame, the cord. It was four poles under a box and a roof.)
  const stilthouse = (s, g, far) => {
    const posts = [
      [-3.9, -3.9],
      [0, -3.9],
      [3.9, -3.9],
      [-3.9, 3.9],
      [0, 3.9],
      [3.9, 3.9],
    ];
    for (const [x, z] of posts)
      if (far) s.add(new CylinderGeometry(0.24, 0.34, 21, 5, 1, true), P.dteak, x, -3.5, z);
      else s.cyl(0.24, 0.34, 21, x, -14, z, P.dteak, 6);
    for (const z of [-3.9, 3.9])
      for (const [x0, x1] of [
        [-3.9, 0],
        [0, 3.9],
      ]) {
        rod(s, P.teak, [x0, 0.4, z], [x1, 5.9, z], 0.16);
        rod(s, P.teak, [x1, 0.4, z], [x0, 5.9, z], 0.16);
      }
    for (const x of [-3.9, 3.9]) {
      rod(s, P.teak, [x, 0.4, -3.9], [x, 5.9, 3.9], 0.16);
      rod(s, P.teak, [x, 0.4, 3.9], [x, 5.9, -3.9], 0.16);
    }
    for (const z of [-3.9, 3.9]) s.box(8.4, 0.16, 0.18, 0, 0.3, z, P.dteak); // (the ties at the foot of the braces)
    // bearers, joists' ends, the floor and its veranda
    for (const z of [-3.9, 3.9]) s.box(9.4, 0.4, 0.4, 0, 6.1, z, P.dteak);
    if (!far) for (let x = -4.4; x <= 4.45; x += 1.1) s.box(0.22, 0.26, 10.2, x, 6.5, 0.3, P.teak);
    s.box(9.6, 0.24, 10.4, 0, 6.76, 0.4, P.teak);
    // (the joints between the floor's planks are the `wood` surface's own, laid on the floor by its colour: round 8 took out the
    //  thirteen dark strips that were drawn over them, which every house within reach drew again into every shadow cascade)
    // (the veranda's front, on two posts of its own down to the ground and a bearer across them under the joists' ends: it
    //  stood out a metre and a half past the house's front posts on nothing. Its rail is open where the ladder comes up: the
    //  ladder used to arrive against the rail)
    for (const x of [-3.9, 3.9])
      if (far) s.add(new CylinderGeometry(0.2, 0.28, 20.5, 4, 1, true), P.dteak, x, -3.6, 5.3);
      else s.cyl(0.2, 0.28, 20.5, x, -13.9, 5.3, P.dteak, 6);
    s.box(9.0, 0.32, 0.32, 0, 6.08, 5.3, P.dteak);
    // (far: the rail whole, its end posts only: from 135 m the gap is a pixel)
    for (const x of [-4.5, -1.5, 1.5, 2.45, 3.55, 4.5]) if (!far || Math.abs(x) > 4) s.box(0.14, 1.1, 0.14, x, 7.0, 5.45, P.dteak);
    for (const y of [7.55, 8.05])
      for (const [x0, x1] of far
        ? [[-4.57, 4.57]]
        : [
            [-4.57, 2.52],
            [3.48, 4.57],
          ])
        s.box(x1 - x0, 0.1, 0.1, (x0 + x1) / 2, y, 5.45, y > 8 ? P.dteak : P.bamboo);
    // the walls: bamboo panels set in a frame, battens down them
    s.box(7.4, 3.9, 7.4, 0, 7.0, -0.4, P.bamboo);
    for (const [x, z] of [
      [-3.75, -4.15],
      [3.75, -4.15],
      [-3.75, 3.35],
      [3.75, 3.35],
    ])
      s.box(0.3, 4.1, 0.3, x, 7.0, z, P.dteak);
    for (const y of [7.0, 10.75]) {
      // (far: the sill and the plate each one ring round the walls, a box they pass through: the same dark bands)
      if (far) {
        s.box(7.78, 0.22, 7.78, 0, y, -0.4, P.dteak);
        continue;
      }
      s.box(7.8, 0.22, 0.12, 0, y, 3.37, P.dteak);
      s.box(7.8, 0.22, 0.12, 0, y, -4.17, P.dteak);
      s.box(0.12, 0.22, 7.8, 3.77, y, -0.4, P.dteak);
      s.box(0.12, 0.22, 7.8, -3.77, y, -0.4, P.dteak);
    }
    s.surf('wood'); // (battens of split cane)
    if (!far)
      for (let u = -2.7; u <= 2.75; u += 1.35) {
        s.box(0.1, 3.7, 0.06, u, 7.1, 3.33, P.thatch);
        s.box(0.1, 3.7, 0.06, u, 7.1, -4.13, P.thatch);
        s.box(0.06, 3.7, 0.1, 3.73, 7.1, u - 0.4, P.thatch);
        s.box(0.06, 3.7, 0.1, -3.73, 7.1, u - 0.4, P.thatch);
      }
    s.surf(null);
    // windows (lit) in their frames, each with a shutter propped out under it on a stick
    for (const [x, z, ry] of [
      [-1.8, 3.42, 0],
      [3.82, 0.2, Math.PI / 2],
      [-3.82, -1.0, -Math.PI / 2],
      [1.2, -4.22, Math.PI],
    ]) {
      const c = Math.cos(ry),
        sn = Math.sin(ry);
      if (!far) g.add(new BoxGeometry(1.4, 1.1, 0.08), G.lantern, x, 8.85, z, 0, ry, 0);
      if (!far) s.add(new BoxGeometry(1.7, 0.14, 0.16), P.dteak, x + sn * 0.02, 9.45, z + c * 0.02, 0, ry, 0);
      if (!far) s.add(new BoxGeometry(1.7, 0.14, 0.2), P.dteak, x + sn * 0.04, 8.25, z + c * 0.04, 0, ry, 0);
      s.add(new BoxGeometry(1.5, 1.2, 0.07), P.teak, x + sn * 0.45, 9.85, z + c * 0.45, -1.0, ry, 0); // (the shutter, propped out)
      if (!far) rod(s, P.bamboo, [x + sn * 0.05, 8.3, z + c * 0.05], [x + sn * 0.85, 9.5, z + c * 0.85], 0.05);
    }
    // the door, its frame, its cloth
    if (!far) {
      s.box(0.16, 2.9, 0.18, 0.55, 7.0, 3.43, P.dteak);
      s.box(0.16, 2.9, 0.18, 2.25, 7.0, 3.43, P.dteak);
      s.box(1.86, 0.18, 0.18, 1.4, 9.9, 3.43, P.dteak);
    }
    // (the door is a hanging cloth: hung in folds from the lintel, a little apart at the foot where it is pushed through. The GPU
    //  review, 13 December: "one flat white panel of 12 triangles")
    s.surf('cloth');
    if (far) s.box(1.5, 2.75, 0.08, 1.4, 7.1, 3.46, [1, 1, 1]);
    else
      for (const k of [-1, 1]) {
        const sh = new Shape(),
          N = 6,
          W = 0.72,
          pts = [];
        for (let i = 0; i <= N; i++) pts.push([(i / N) * W, (i % 2 ? 0.05 : -0.03) + 0.0]);
        pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z)));
        for (let i = N; i >= 0; i--) sh.lineTo((i / N) * W, (i % 2 ? 0.05 : -0.03) + 0.025);
        const geo = new ExtrudeGeometry(sh, { depth: 2.75, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2); // (the folds hang down: carried up Y, from the foot to the lintel)
        s.add(geo, [1, 1, 1], k < 0 ? 0.65 : 2.15, 7.1, 3.46, 0, k < 0 ? 0 : Math.PI, 0);
      }
    s.surf(null);
    // the roof: soffit, fascia, the thatch in a true hip, a smoke hood at the peak
    // (far: soffit and fascia as one slab with the fascia's edge)
    if (far) s.box(10.16, 0.3, 10.86, 0, 10.85, 0.1, P.dteak);
    else {
      s.box(9.9, 0.1, 10.7, 0, 10.92, 0.1, P.dteak);
      s.box(10.1, 0.3, 0.16, 0, 10.85, 5.45, P.dteak);
      s.box(10.1, 0.3, 0.16, 0, 10.85, -5.25, P.dteak);
      s.box(0.16, 0.3, 10.7, 5.0, 10.85, 0.1, P.dteak);
      s.box(0.16, 0.3, 10.7, -5.0, 10.85, 0.1, P.dteak);
    }
    s.add(hipGeo(10.6, 11.4, 0.5, 0), P.thatch, 0, 10.98, 0.1, 0, 0, 0, 1, 1, 1, P.thatch);
    s.add(hipGeo(10.2, 11.0, 4.9, 0.4), P.thatch, 0, 11.0, 0.1, 0, 0, 0, 1, 1, 1, P.bamboo);
    for (const [a, b] of [
      [-5.1, -5.4],
      [5.1, -5.4],
      [5.1, 5.6],
      [-5.1, 5.6],
    ])
      rod(s, P.dteak, [a, 11.15, b], [Math.sign(a) * 0.2, 15.85, 0.1], 0.18); // (the hips, bound)
    s.box(1.1, 0.5, 1.1, 0, 15.65, 0.1, P.thatch);
    s.add(hipGeo(1.5, 1.5, 0.6, 0), P.dteak, 0, 16.12, 0.1);
    if (!far) for (const x of [-0.5, 0.5]) s.box(0.1, 0.5, 0.1, x, 15.7, 0.65, P.dteak);
    // the ladder up to the veranda, through the gap in its rail: its foot let into the ground (the house is turned where it
    // stands so that the ground under the ladder is at its foot: Monsoon.js `_stiltSteps`), its rails standing on past the floor as
    // handholds
    for (const x of [-0.42, 0.42]) {
      rod(s, P.bamboo, [x + 3.0, -2.2, 9.97], [x + 3.0, 6.9, 5.6], 0.12);
      if (!far) rod(s, P.bamboo, [x + 3.0, 6.9, 5.6], [x + 3.0, 8.2, 5.4], 0.12);
    }
    if (!far)
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7,
          y = -0.6 + t * 7.5,
          z = 9.2 - t * 3.6;
        s.box(0.98, 0.09, 0.09, 3.0, y, z, P.bamboo);
      }
    // UNDER THE FLOOR: the family's dugout, slung up out of the wet season on two rope slings from the joists. (Near only: from
    // 135 m it is lost in the shade under the house.)
    if (!far) {
      const hull = [];
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        hull.push([-1.8, 4.6 + Math.pow(Math.abs(t - 0.5) * 2, 3) * 0.35, -3.6 + t * 7.2]);
      }
      s.surf('wood').add(
        sweepGeo(
          hull,
          (t, j, n) => {
            const w = 0.12 + 0.5 * Math.pow(Math.sin(t * Math.PI), 0.6),
              a = Math.PI + (j / (n - 1)) * Math.PI;
            return [Math.cos(a) * w, Math.sin(a) * w * 0.9];
          },
          6,
          { caps: true },
        ),
        P.dteak,
      );
      s.surf('cloth');
      // (each sling: a cord under the hull, clear of it, and up both sides to a joist's underside)
      for (const z of [-2.2, 2.2]) {
        s.box(1.1, 0.05, 0.06, -1.8, 4.19, z, 0xb8a070);
        rod(s, 0xb8a070, [-2.33, 4.17, z], [-2.2, 6.42, z], 0.04);
        rod(s, 0xb8a070, [-1.27, 4.17, z], [-1.1, 6.42, z], 0.04);
      }
      s.surf(null);
    }
    // the lantern by the door, on its cord from the eave
    if (!far) s.box(0.03, 1.1, 0.03, 3.4, 9.8, 5.0, P.dteak);
    s.cyl(0.2, 0.28, 0.12, 3.4, 9.68, 5.0, P.dteak, far ? 4 : 6);
    if (!far) g.ball(0.3, 3.4, 9.3, 5.0, G.lantern, 1, 1.25, 1, 7);
    s.cyl(0.24, 0.16, 0.1, 3.4, 8.88, 5.0, P.dteak, far ? 4 : 6);
  };
  defDyed('stilthouse', '_linen', (s, g) => stilthouse(s, g, false), {
    cast: true,
    far: (s) => stilthouse(s, null, true),
  });
  // A PAGODA of four storeys on a stone footing. (THE REVIEW: boxes with pyramids on, and each storey stood on the point of
  // the roof below, its corners in the air.) Each storey: lime-washed or lacquer-red walls with a red column at every corner
  // and a dark band at foot and head, its windows lit in their frames on all four sides; a row of brackets under the eave; the
  // eave itself, soffit and fascia in one; the roof of glazed tile rising from it to a flat the next storey stands ON, and its
  // four corners swept up. At the top the spire, ringed, and the jade light. Steps up to the door.
  const pagodaRoof = (s, w, y, top, col, far) => {
    const R = (w * 1.42 * Math.SQRT2) / 2;
    s.surf('tile');
    s.add(new CylinderGeometry(R + 0.06, R + 0.06, 0.36, 4), P.dteak, 0, y + 5.98, 0, 0, Math.PI / 4, 0); // (soffit and fascia)
    s.add(new CylinderGeometry(top, R, 2.4, 4), P.jade, 0, y + 7.36, 0, 0, Math.PI / 4, 0, 1, 1, 1, col);
    for (const [kx, kz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const c = (R / Math.SQRT2) * 0.98;
      s.add(new ConeGeometry(0.34, 1.7, far ? 4 : 5), P.jade, kx * c, y + 6.55, kz * c, kz * 0.75, 0, -kx * 0.75); // (the corner, swept up)
    }
    s.surf(null);
  };
  // (FAR, from 280 m: the same four storeys in their colours, each with its four red columns, its dark bands at foot and
  //  head, its eave and roof and the four corners swept up; the footing in its two courses and the steps; the spire and its
  //  five rings. The windows' light is drawn at any distance. Left out: the brackets under the eaves and the window frames.
  //  It was four boxes and four plain pyramids on a block.)
  const pagoda = (s, g, far) => {
    for (let i = 0; i < 4; i++) {
      const w = 15 - i * 2.8,
        y = i * 8.4,
        next = i < 3 ? ((w - 2.8) * Math.SQRT2) / 2 + 0.1 : 0.7;
      s.surf('plaster').box(w, 6, w, 0, y, 0, i % 2 ? P.white : P.red); // (lime-washed and lacquer-red walls)
      s.surf(null);
      for (const [kx, kz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        if (far) s.add(new CylinderGeometry(0.36, 0.4, 6, 5, 1, true), P.red, (kx * w) / 2, y + 3, (kz * w) / 2);
        else s.cyl(0.36, 0.4, 6, (kx * w) / 2, y, (kz * w) / 2, P.red, 8);
      s.box(w + 0.3, 0.45, w + 0.3, 0, y, 0, 0x6a2a20);
      s.box(w + 0.3, 0.5, w + 0.3, 0, y + 5.5, 0, 0x6a2a20);
      pagodaRoof(s, w, y, next, P.jade, far);
      // the brackets under the eave
      if (!far)
        for (const f of [-1, 1])
          for (const k of [-0.3, 0, 0.3]) {
            s.box(0.5, 0.5, 1.4, k * w, y + 5.3, f * (w / 2 + 0.6), P.dteak);
            s.box(1.4, 0.5, 0.5, f * (w / 2 + 0.6), y + 5.3, k * w, P.dteak);
          }
      // the windows, lit, in their frames
      for (const k of [-1, 1])
        for (const f of [-1, 1]) {
          // (r14 JOB 1: each pane was a lit glow box 0.2 m thick, 12 triangles; now a framed window laid on the wall and its lit
          //  panes over it, 4 triangles; the head and sill timbers, which stand off the wall, stay)
          s.decal('window', w * 0.26, 2.4, k * w * 0.24, y + 3.2, f * (w / 2), { n: [0, 0, f], col: P.dteak });
          g.decal('windowlit', w * 0.26, 2.4, k * w * 0.24, y + 3.2, f * (w / 2), { n: [0, 0, f], col: G.lantern, lift: 0.03, window: false });
          s.decal('window', w * 0.26, 2.4, f * (w / 2), y + 3.2, k * w * 0.24, { n: [f, 0, 0], col: P.dteak });
          g.decal('windowlit', w * 0.26, 2.4, f * (w / 2), y + 3.2, k * w * 0.24, { n: [f, 0, 0], col: G.lantern, lift: 0.03, window: false });
          // (r15: the far version has the same windows (the decals above; 4 triangles each): without them its walls read pale
          //  where the near one's are framed and lit (the review of round 14, R1). The timbers over and under them are left out.)
          if (!far)
            for (const yy of [y + 1.75, y + 4.45]) {
              s.box(w * 0.26 + 0.5, 0.22, 0.34, k * w * 0.24, yy, f * (w / 2 + 0.1), P.dteak);
              s.box(0.34, 0.22, w * 0.26 + 0.5, f * (w / 2 + 0.1), yy, k * w * 0.24, P.dteak);
            }
        }
    }
    // (on a footing of dressed stone that goes down into whatever it stands on, with steps up to the door)
    s.surf('masonry');
    s.box(18.5, 5.2, 18.5, 0, -4.4, 0, 0x8d9388);
    s.box(20.5, 3.6, 20.5, 0, -4.6, 0, 0x767c74);
    for (let i = 0; i < 3; i++) s.box(6, 0.4, 1.2, 0, -0.6 + i * 0.4 - 0.4, 10.0 - i * 0.4 + 1.0, 0x8d9388);
    s.surf(null);
    // the spire: a mast with rings, the jade light
    s.cyl(0.3, 0.6, 8, 0, 34, 0, P.gold, far ? 5 : 6);
    for (let i = 0; i < 5; i++)
      if (far) s.add(new CylinderGeometry(0.85 - i * 0.1, 0.85 - i * 0.1, 0.22, 6, 1, true), P.gold, 0, 35.31 + i * 1.1, 0);
      else s.cyl(0.85 - i * 0.1, 0.85 - i * 0.1, 0.22, 0, 35.2 + i * 1.1, 0, P.gold, 8);
    g.ball(0.9, 0, 42.4, 0, G.jade, 1, 1, 1, far ? 5 : 7); // (r15: the far one keeps the jade light too: its glow is its own now)
  };
  def('pagoda', (s, g) => pagoda(s, g, false), { cast: true, far: (s, g) => pagoda(s, g, true) });
  def(
    'guardian',
    (s, g) => {
      // the two that sit either side of Skyfall. They were here before the river
      s.box(26, 12, 20, 0, 0, 0, P.dstone);
      s.box(20, 26, 13, 0, 12, -1, P.stone);
      s.rock(8.6, 0, 46, 0, P.stone, 1, 1.1, 1, 5, 1, 0.12, P.karst);
      for (const k of [-1, 1]) {
        s.box(6, 5, 15, k * 9, 12, 5, P.stone);
        s.box(5, 17, 6, k * 12.2, 17, -1, P.dstone);
        g.box(1.9, 0.9, 0.4, k * 3, 47, 7.9, G.jade);
      }
      s.box(8, 2.4, 1.4, 0, 41.4, 7.6, P.dstone);
      lump(s, 'foliage', 11, 0, 54, -2, P.moss, 1, 0.3, 1, 2, 1, 0.3, P.leaf);
      lump(s, 'foliage', 8, -9, 36, -2, P.moss, 1, 0.3, 1, 7, 1, 0.3, P.leaf);
    },
    { cast: true },
  );
  // (THE REVIEW OF 11 DECEMBER: the guardian stones, the flags, the boats and the mill house of this river were each a
  //  handful of boxes.)
  // (FAR, from 220 m: the same stone with every step and course of it: footing, chamfer, the lower block with its arms and
  //  the rim of the disc, the panels on its flanks, the collar, the head with its brow, sockets, nose, ear plates and spools,
  //  lips, mouth and teeth (one white row), the panels down its back, the crown in its three steps and the crest, the moss
  //  on its head and down its sides. Left out: the frets, the glyphs in the panels, the beads, the cords, the tufts at the
  //  foot and the bowl of flowers. It had no nose, no arms and no spools.)
  const totem = (s, g, far) => {
    // A GUARDIAN STONE of the old river people. (It was three boxes with two lit dots.) A footing and a chamfer course, a
    // lower block with the arms carved across it holding a jade disc in a stone rim, a collar, and the head: a brow over
    // sockets with jade in them, cheek ridges, a broad nose, lips open on teeth and fangs, ear plates with spools and a
    // bead hanging from each, fret panels on the flanks and a column of glyphs down the back, a crown of three steps with
    // beads along its brim and a crest with a jade eye. Moss has it by the head and the foot, and someone has left
    // flowers in a bowl in front of it.
    // (WHAT IT IS MADE OF: the footing is laid blocks, `masonry`; the figure is carved out of one stone, and carved stone
    //  shows the grain and the weathering of the rock it was cut from, not courses and mortar: `rock`, to the crown)
    s.surf('masonry');
    s.box(4.2, 0.8, 4.2, 0, 0, 0, P.dstone);
    s.box(3.9, 0.22, 3.9, 0, 0.8, 0, P.stone);
    s.surf('rock');
    s.box(3.4, 2.2, 3.4, 0, 1.0, 0, P.dstone);
    // the arms: upper arms down the front corners, forearms crossed under the disc, fists either side of it
    for (const k of [-1, 1]) {
      s.box(0.55, 2.0, 0.3, k * 1.38, 1.15, 1.82, P.stone);
      s.box(0.5, 0.5, 0.36, k * 0.72, 1.4, 1.85, P.stone);
    }
    s.box(2.4, 0.42, 0.34, 0, 2.3, 1.85, P.stone);
    if (!far) s.box(2.5, 0.08, 0.06, 0, 2.48, 2.03, P.dstone);
    s.cyl(0.54, 0.54, 0.14, 0, 1.62, 1.8, P.stone, far ? 6 : 10, Math.PI / 2);
    if (!far) g.cyl(0.42, 0.42, 0.1, 0, 1.62, 1.88, G.jade, 10, Math.PI / 2);
    // fret panels on the flanks of the lower block
    for (const k of [-1, 1]) {
      s.box(0.08, 1.5, 2.2, k * 1.72, 1.35, 0, P.stone);
      if (!far)
        for (const [y, z, h, d] of [
          [1.55, -0.55, 0.9, 0.18],
          [1.55, -0.55, 0.18, 0.8],
          [2.27, -0.05, 0.18, 0.9],
          [1.75, 0.55, 0.7, 0.18],
          [1.75, 0.35, 0.18, 0.5],
        ])
          s.box(0.08, h, d, k * 1.78, y, z, P.dstone);
    }
    // the collar, the head
    s.box(3.1, 0.3, 3.1, 0, 3.1, 0, P.stone);
    if (!far) s.box(3.16, 0.06, 3.16, 0, 3.38, 0, P.dstone);
    s.box(2.8, 4.8, 2.8, 0, 3.4, 0, P.stone);
    s.box(3.3, 0.7, 0.9, 0, 6.6, 1.2, P.dstone);
    for (const k of [-1, 1]) {
      s.box(0.9, 0.7, 0.2, k * 0.72, 5.85, 1.36, P.dstone);
      if (!far) g.box(0.55, 0.36, 0.16, k * 0.72, 6.02, 1.42, G.jade);
      if (!far) s.box(0.6, 0.36, 0.16, k * 1.0, 4.75, 1.42, P.stone);
      // ear plates, spools through them, a bead on a stone cord under each
      s.box(0.2, 1.7, 0.8, k * 1.5, 4.5, 0.2, P.dstone);
      s.cyl(0.42, 0.42, 0.4, k * 1.75, 5.25, 0.2, P.stone, far ? 5 : 8, 0, Math.PI / 2);
      if (far) continue;
      s.cyl(0.2, 0.2, 0.06, k * 1.96, 5.25, 0.2, P.dstone, 8, 0, Math.PI / 2);
      s.box(0.12, 0.85, 0.12, k * 1.7, 4.0, 0.2, P.stone);
      s.box(0.24, 0.28, 0.24, k * 1.7, 3.74, 0.2, P.dstone);
    }
    s.add(new BoxGeometry(0.9, 1.5, 0.7), P.stone, 0, 5.3, 1.6, -0.16, 0, 0);
    if (!far) for (const k of [-1, 1]) s.box(0.2, 0.1, 0.12, k * 0.22, 4.56, 1.92, P.dstone);
    // the mouth: lips, the dark inside, upper teeth and two fangs
    s.box(2.1, 0.2, 0.3, 0, 4.38, 1.42, P.stone);
    s.box(1.9, 0.62, 0.2, 0, 3.76, 1.36, P.dstone);
    s.box(2.1, 0.2, 0.3, 0, 3.6, 1.42, P.stone);
    // (the teeth are cut in the same stone, and whitened)
    // (far: the three teeth as one white row)
    if (far) s.box(1.16, 0.3, 0.14, 0, 4.08, 1.44, P.white);
    else for (let i = -1; i <= 1; i++) s.box(0.32, 0.3, 0.14, i * 0.42, 4.08, 1.44, P.white);
    for (const k of [-1, 1]) s.box(0.2, 0.46, 0.14, k * 0.78, 3.9, 1.44, P.white);
    // glyphs down the back
    // (far: the four panels down the back as one dark strip, the same height)
    if (far) s.box(1.1, 3.8, 0.08, 0, 3.9, -1.43, P.dstone);
    else
      for (let i = 0; i < 4; i++) {
        s.box(1.1, 0.8, 0.08, 0, 3.9 + i * 1.0, -1.43, P.dstone);
        if (!far) s.box(0.5, 0.3, 0.06, i % 2 ? 0.2 : -0.2, 4.15 + i * 1.0, -1.5, P.stone);
      }
    // the crown: three steps, beads along the brim, a crest with a jade eye
    s.box(3.6, 0.8, 3.2, 0, 8.2, 0, P.dstone);
    if (!far) for (let i = -2; i <= 2; i++) s.box(0.3, 0.3, 0.14, i * 0.62, 8.45, 1.65, P.stone);
    s.box(2.8, 0.7, 2.5, 0, 9, 0, P.stone);
    s.box(1.9, 0.7, 1.7, 0, 9.7, 0, P.dstone);
    s.box(1.3, 1.0, 0.3, 0, 9.4, 1.0, P.stone);
    s.cyl(0.27, 0.27, 0.06, 0, 9.95, 1.17, P.dstone, far ? 4 : 8, Math.PI / 2);
    if (!far) g.cyl(0.2, 0.2, 0.06, 0, 9.95, 1.21, G.jade, 8, Math.PI / 2);
    // the moss: a cushion on the head, strands down the sides, tufts at the foot; flowers in a bowl in front
    s.surf(null);
    if (far) {
      s.surf('foliage');
      rockFar(s, 1.9, 0.5, 10.3, -0.3, P.moss, 1, 0.4, 1, 3, 1, 0.3, P.lime);
      s.surf(null);
    } else lump(s, 'foliage', 1.9, 0.5, 10.3, -0.3, P.moss, 1, 0.4, 1, 3, 1, 0.3, P.lime);
    for (const [x, z, l] of [
      [1.42, 0.7, 2.6],
      [-1.42, -0.5, 3.4],
      [0.6, -1.42, 2.2],
      [-0.8, 1.42, 1.4],
    ])
      if (!far || l > 2.5) s.box(0.16, l, 0.16, x, 8.2 - l, z, P.moss); // (far: the two long strands)
    if (far) return;
    for (const [x, z, sd] of [
      [1.9, -1.7, 21],
      [-1.8, 1.6, 22],
      [-1.9, -1.2, 23],
    ])
      lump(s, 'foliage', 0.75, x, 0.75, z, P.moss, 1, 0.35, 1, sd, 0, 0.3, P.lime);
    s.surf('plaster').cyl(0.46, 0.3, 0.34, 0.6, 0, 2.7, P.dstone, 8); // (a fired clay bowl)
    s.surf('paint'); // (petals)
    for (const [x, z, c] of [
      [0.5, 2.6, P.coral],
      [0.75, 2.78, P.saffron],
      [0.45, 2.88, P.pink],
    ])
      s.ball(0.17, x, 0.4, z, c, 1, 0.6, 1, 5);
    s.surf(null);
  };
  def('totem', (s, g) => totem(s, g, false), {
    cast: true,
    cell: 1000, // (thirty-four of them over the whole map: big squares, few draws)
    glowAnim: 'throb',
    far: (s) => totem(s, null, true),
  });
  def(
    'millwheel',
    (s) => {
      // AN UNDERSHOT WHEEL that works (the GPU review, 13 December: "no hub or axle and only 8 loose paddles, so it does not look
      // like it works"). A hub on the mill's shaft (the shaft itself is the mill house's: it runs through here along x at y = 5.6,
      // collared at x = ±0.95), flanged each side; from each flange eight spokes to a rim, two rims 1.6 apart; sixteen floats
      // between the rims, each a board on the radius, from just inside the rims to just outside them, so the water has something
      // to push; and a lashing where each spoke meets its rim. All of it turns about the shaft (`wheel:5.6`).
      const Y = 5.6;
      s.surf('wood');
      s.add(new CylinderGeometry(0.62, 0.62, 1.5, 10), P.dteak, 0, Y, 0, 0, 0, Math.PI / 2); // (the hub)
      for (const x of [-0.74, 0.74]) {
        s.add(new CylinderGeometry(0.95, 0.95, 0.14, 10), P.teak, x, Y, 0, 0, 0, Math.PI / 2); // (its flange)
        s.torus(5, 0.16, x, Y, 0, P.dteak, 0, Math.PI / 2, 6.283, 22); // (the rim)
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785;
          s.beam(0.18, 4.15, 0.24, x, Y + Math.cos(a) * 2.95, Math.sin(a) * 2.95, P.teak, a); // (a spoke, flange to rim)
          s.surf('cloth');
          s.beam(0.3, 0.22, 0.34, x, Y + Math.cos(a) * 4.9, Math.sin(a) * 4.9, P.thatch, a); // (lashed to the rim)
          s.surf('wood');
        }
      }
      for (let i = 0; i < 16; i++) {
        const a = i * 0.3927 + 0.196;
        s.beam(1.72, 1.05, 0.09, 0, Y + Math.cos(a) * 4.75, Math.sin(a) * 4.75, P.bamboo, a); // (a float)
      }
      s.surf(null);
    },
    { anim: 'wheel:5.6' },
  );
  def(
    'millhouse',
    (s, g) => {
      // THE MILL HOUSE, on its legs in the river beside its wheel (the wheel is `millwheel`, turning in the plane x = 0 with its
      // shaft at y = 5.6; everything of the house stands clear of it, east of x = 1). Legs braced each to the next and tied at
      // two heights; bearers on the legs, joists on the bearers carried out on knee braces, the floor on the joists standing out
      // round the house as a gallery with a rail; bamboo walls on a timber frame, framed windows with their shutters folded back,
      // a door; a thatch in two tiers on a closed soffit, bound at the hips, with a finial; the shaft running from its outboard
      // bearing on its own post to the bearing on the wall; a ladder up from the water; and lanterns hung under the eaves.
      const X0 = 2.0,
        X1 = 8.6,
        CX = (X0 + X1) / 2,
        legs = [
          [2.6, -2.6],
          [8.0, -2.6],
          [8.0, 2.6],
          [2.6, 2.6],
        ];
      for (const [x, z] of legs) s.cyl(0.3, 0.36, 20, x, -16, z, P.dteak, 6);
      for (let i = 0; i < 4; i++) {
        const a = legs[i],
          b = legs[(i + 1) % 4];
        rod(s, P.teak, [a[0], -6, a[1]], [b[0], 3.8, b[1]], 0.22);
        rod(s, P.teak, [b[0], -6, b[1]], [a[0], 3.8, a[1]], 0.22);
        rod(s, P.dteak, [a[0], -6.3, a[1]], [b[0], -6.3, b[1]], 0.28);
      }
      // bearers on the legs, joists on the bearers, knee braces out to where the gallery overhangs
      for (const z of [-2.6, 2.6]) s.box(8.4, 0.36, 0.4, 5.4, 4.0, z, P.dteak);
      for (const x of [1.4, 2.6, 4.0, 5.3, 6.7, 8.0, 9.4]) s.box(0.26, 0.24, 8.6, x, 4.36, 0, P.teak);
      for (const [x, z] of legs) {
        rod(s, P.teak, [x, 2.2, z], [x, 4.36, z * 1.58], 0.2);
        rod(s, P.teak, [x, 2.2, z], [x < 5 ? 1.45 : 9.35, 4.0, z], 0.2);
      }
      s.box(8.4, 0.4, 8.6, 5.4, 4.6, 0, P.teak);
      s.box(8.5, 0.12, 8.7, 5.4, 4.54, 0, P.dteak);
      // the gallery rail (open where the shaft comes through and where the ladder comes up)
      const rail = (a, b, posts) => {
        for (const p of posts) s.box(0.16, 1.2, 0.16, p[0], 5, p[1], P.dteak);
        for (const y of [5.55, 6.1]) rod(s, y > 6 ? P.dteak : P.bamboo, [a[0], y, a[1]], [b[0], y, b[1]], y > 6 ? 0.14 : 0.09);
      };
      for (const z of [-4.2, 4.2])
        rail(
          [1.3, z],
          [9.5, z],
          [1.3, 3.35, 5.4, 7.45, 9.5].map((x) => [x, z]),
        );
      rail(
        [9.5, -4.2],
        [9.5, 2.3],
        [-2.1, 0, 2.3].map((z) => [9.5, z]),
      );
      rail([9.5, 3.7], [9.5, 4.2], [[9.5, 3.7]]);
      for (const k of [-1, 1])
        rail(
          [1.3, k * 4.2],
          [1.3, k * 0.8],
          [k * 2.5, k * 0.8].map((z) => [1.3, z]),
        );
      // the house: bamboo walls with their slats, on a frame of corner posts, sill and plate
      s.box(X1 - X0, 4.4, 6.6, CX, 5, 0, P.bamboo);
      s.surf('wood'); // (battens of split cane: straw-coloured, not straw)
      for (const x of [2.85, 4.1, 5.3, 6.5, 7.75]) for (const z of [-3.32, 3.32]) s.box(0.12, 4.2, 0.08, x, 5.1, z, P.thatch);
      for (const z of [-2.2, -0.9, 0.9, 2.2]) s.box(0.08, 4.2, 0.12, X1 + 0.02, 5.1, z, P.thatch);
      s.surf(null);
      for (const x of [X0, X1]) for (const z of [-3.3, 3.3]) s.box(0.3, 4.4, 0.3, x, 5, z, P.dteak);
      for (const y of [5.0, 9.1]) {
        for (const z of [-3.33, 3.33]) s.box(X1 - X0, 0.26, 0.14, CX, y, z, P.dteak);
        for (const x of [X0 - 0.03, X1 + 0.03]) s.box(0.14, 0.26, 6.6, x, y, 0, P.dteak);
      }
      // windows: lit, framed, barred, the shutters folded back against the wall
      const win = (x, z, nx, w) => {
        const ax = nx ? 0 : 1, // (along the wall: x for a wall facing z)
          px = (u) => (ax ? x + u : x),
          pz = (u) => (ax ? z : z + u),
          o = nx ? [0.12, 0.16] : [0.16, 0.12];
        g.add(new BoxGeometry(ax ? w : 0.12, 1.2, ax ? 0.12 : w), G.lantern, x, 7.2, z);
        for (const y of [6.52, 7.88])
          s.add(new BoxGeometry(ax ? w + 0.36 : o[0], 0.16, ax ? o[1] : w + 0.36), P.dteak, x + nx * 0.03, y, z + (ax ? Math.sign(z) * 0.03 : 0));
        for (const k of [-1, 1]) {
          s.add(
            new BoxGeometry(ax ? 0.16 : o[0], 1.52, ax ? o[1] : 0.16),
            P.dteak,
            px(k * (w / 2 + 0.08)) + nx * 0.03,
            7.2,
            pz(k * (w / 2 + 0.08)) + (ax ? Math.sign(z) * 0.03 : 0),
          );
          s.add(
            new BoxGeometry(ax ? w / 2 : 0.06, 1.3, ax ? 0.06 : w / 2),
            P.teak,
            px(k * (w * 0.75 + 0.2)) + nx * 0.06,
            7.2,
            pz(k * (w * 0.75 + 0.2)) + (ax ? Math.sign(z) * 0.03 : 0),
          );
          s.add(
            new BoxGeometry(ax ? 0.06 : 0.08, 1.2, ax ? 0.08 : 0.06),
            P.bamboo,
            px(k * w * 0.18) + nx * 0.06,
            7.2,
            pz(k * w * 0.18) + (ax ? Math.sign(z) * 0.06 : 0),
          );
        }
      };
      win(CX, -3.36, 0, 1.6);
      win(CX, 3.36, 0, 1.6);
      win(X1 + 0.04, 1.3, 1, 1.3);
      // the door, in its frame, and a step down to the gallery
      s.box(0.1, 2.7, 1.3, X1 + 0.05, 5.1, -1.6, P.dteak);
      for (const k of [-1, 1]) s.box(0.18, 2.9, 0.16, X1 + 0.06, 5.0, -1.6 + k * 0.73, P.teak);
      s.box(0.18, 0.18, 1.62, X1 + 0.06, 7.9, -1.6, P.teak);
      s.box(0.5, 0.1, 1.4, X1 + 0.3, 5.0, -1.6, P.teak);
      // the roof: a closed soffit, a lower skirt of thatch and an upper hip, each with a fascia at its eave and bound down its hips
      s.box(8.6, 0.06, 8.6, CX, 9.34, 0, P.dteak);
      s.add(new CylinderGeometry(2.6 * Math.SQRT2, 4.3 * Math.SQRT2, 1.8, 4, 1, true), P.thatch, CX, 10.3, 0, 0, Math.PI / 4, 0);
      s.add(hipGeo(5.8, 5.8, 3.0, 0), P.thatch, CX, 11.0, 0, 0, 0, 0, 1, 1, 1, P.bamboo);
      for (const k of [-1, 1]) {
        s.box(8.8, 0.26, 0.2, CX, 9.28, k * 4.3, P.dteak);
        s.box(0.2, 0.26, 8.8, CX + k * 4.3, 9.28, 0, P.dteak);
        s.box(6.0, 0.2, 0.16, CX, 10.92, k * 2.9, P.dteak);
        s.box(0.16, 0.2, 6.0, CX + k * 2.9, 10.92, 0, P.dteak);
        for (const f of [-1, 1]) {
          rod(s, P.dteak, [CX + k * 4.3, 9.5, f * 4.3], [CX + k * 2.6, 11.2, f * 2.6], 0.18);
          rod(s, P.dteak, [CX + k * 2.9, 11.1, f * 2.9], [CX, 14.0, 0], 0.16);
        }
      }
      s.cyl(0.12, 0.2, 1.1, CX, 13.7, 0, P.dteak, 6);
      s.ball(0.26, CX, 14.95, 0, P.gold, 1, 1.3, 1, 7);
      // the shaft: from its outboard bearing, on a post of its own beyond the wheel, to the bearing block on the wall
      s.cyl(0.28, 0.34, 21.1, -1.4, -16, 0, P.dteak, 6);
      s.box(0.8, 0.8, 1.0, -1.4, 5.1, 0, P.dteak);
      s.box(0.9, 0.1, 1.1, -1.4, 5.9, 0, P.teak);
      for (const k of [-1, 1]) rod(s, P.teak, [-1.4, -5.5, 0], [2.6, -1.5, k * 2.6], 0.2);
      rod(s, P.dteak, [-1.4, -6.3, 0], [2.6, -6.3, 0], 0.24);
      s.cyl(0.28, 0.28, 3.6, 0.2, 5.6, 0, P.dteak, 8, 0, Math.PI / 2);
      for (const x of [-0.95, 0.95]) s.cyl(0.38, 0.38, 0.2, x, 5.6, 0, P.teak, 8, 0, Math.PI / 2);
      s.box(0.5, 1.1, 1.1, X0 - 0.25, 5.0, 0, P.dteak);
      // the ladder, its rails carried up past the floor as handholds
      for (const z of [-0.42, 0.42]) {
        rod(s, P.bamboo, [10.1, -15, 3 + z], [9.65, 4.6, 3 + z], 0.13);
        rod(s, P.bamboo, [9.65, 4.6, 3 + z], [9.6, 6.1, 3 + z], 0.13);
      }
      for (let y = -14; y < 4.4; y += 1.1) s.box(0.1, 0.1, 0.84, 10.1 - ((y + 15) / 19.6) * 0.45, y, 3, P.bamboo);
      // lanterns hung under the eaves, each on its cord with a cap and a foot
      for (const [x, z] of [
        [1.7, -3.9],
        [1.7, 3.9],
        [9.1, -3.9],
        [9.1, 3.9],
      ]) {
        s.box(0.03, 0.5, 0.03, x, 8.84, z, P.dteak);
        s.cyl(0.2, 0.28, 0.12, x, 8.72, z, P.dteak, 6);
        g.ball(0.27, x, 8.4, z, G.lantern, 1, 1.25, 1, 7);
        s.cyl(0.24, 0.16, 0.1, x, 8.0, z, P.dteak, 6);
      }
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // A STRING OF PRAYER FLAGS across the road. One unit long: X is scaled to the span (some thirty metres), so nothing in it
  // is made round about X. (THE REVIEW: a square beam and nineteen flat boards.) A line of twisted fibre, round, sagging
  // between the two masts; and on it the silks, each sewn over the line at its head so the line runs through its hem, hanging
  // in a soft fold, tapering a little and cut in a swallowtail at its foot; dyed in the five colours in turn, the hem paler
  // (unbleached where it is doubled over) and a band of darker print across each, and between every few a knot of red cord
  // that keeps them from sliding together. Its ends are at y = 0, made fast to the yard of a mast each (see `_prayerline`).
  // (IN THE WIND, `stream`: everything is blown out along the road (+Z) by how far below the ends it hangs, in gusts, and
  //  lifts a little: the line bows out downwind from its two fixed ends and the silks, hanging lower, lean out further, so
  //  each stays on the line it is sewn to. It was `string`, whose flutter runs along X in waves a tenth of the span long: on
  //  a sagging line that put a zigzag in the line itself (seen in motion). `stream` reads Z > 0 as a streamer's tail, so the
  //  whole string is drawn a hand's breadth behind its own middle, all of it at Z < 0.)
  const PRINT = (c) => mix3(rgb3(c), [0.08, 0.06, 0.05], 0.45),
    HEM = (c) => mix3(rgb3(c), [0.95, 0.92, 0.84], 0.55);
  // a tube along X whose section is in YZ (it stays round however X is stretched): from x0 to x1, its middle at y(x), radius r
  const ropeX = (x0, x1, y, r, n, segs) => {
    const pos = [],
      idx = [];
    for (let i = 0; i <= segs; i++) {
      const x = x0 + ((x1 - x0) * i) / segs;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 6.2832;
        pos.push(x, y(x) + Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    for (let i = 0; i < segs; i++)
      for (let j = 0; j < n; j++) {
        const A = i * n + j,
          B = i * n + ((j + 1) % n);
        idx.push(A, B, A + n, B, B + n, A + n);
      }
    // (the ends: closed with a fan each)
    const c0 = pos.length / 3;
    pos.push(x0, y(x0), 0, x1, y(x1), 0);
    for (let j = 0; j < n; j++) {
      idx.push(c0, (j + 1) % n, j);
      idx.push(c0 + 1, segs * n + j, segs * n + ((j + 1) % n));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // one silk: `w` wide (in this prop's X units), `h` long, its head at y = 0; a box of 2 x 4 cells bent into a fold and cut
  const silk = (w, h, col, ph) => {
    const g = new BoxGeometry(w, h, 0.022, 2, 4, 1),
      P = g.attributes.position,
      cl = new Float32Array(P.count * 3);
    g.translate(0, -h / 2, 0);
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k),
        y = P.getY(k),
        t = -y / h, // (0 at the head, 1 at the foot)
        u = x / (w / 2); // (-1 .. 1 across)
      // the fold: a soft wave down its length and a bow across it; the foot a little narrower, the swallowtail notched up
      P.setX(k, x * (1 - 0.12 * t));
      P.setZ(k, P.getZ(k) + Math.sin(t * 3.4 + ph) * 0.05 * t + (1 - u * u) * 0.035 * t);
      if (t > 0.99 && Math.abs(u) < 0.01) P.setY(k, y + h * 0.14);
      const c = t < 0.2 ? HEM(col) : t > 0.45 && t < 0.55 ? PRINT(col) : rgb3(col);
      cl.set(c, k * 3);
    }
    g.computeVertexNormals();
    g.setAttribute('color', new BufferAttribute(cl, 3));
    return g;
  };
  def(
    'prayerline',
    (s) => {
      const sag = (x) => -1.9 * (1 - 4 * x * x);
      s.surf('cloth'); // (a line of twisted fibre, and flags of printed cotton: not a beam and painted boards)
      const ZB = -0.12;
      s.add(ropeX(-0.5, 0.5, sag, 0.032, 6, 24), P.dteak, 0, 0, ZB);
      for (let i = 0; i < 21; i++) {
        const t = -0.46 + i * 0.046;
        // (each silk's head a little over the line's middle, the line running inside its hem; a red knot after every fifth)
        s.add(silk(0.03, 1.5, SILK[i % 5], i * 1.7), [1, 1, 1], t, sag(t) + 0.02, ZB);
        if (i % 5 === 4)
          s.add(
            ropeX(t + 0.0185, t + 0.0215, (x) => sag(x), 0.06, 5, 1),
            P.red,
            0,
            0,
            ZB,
          );
      }
      s.surf(null);
    },
    { anim: 'stream', lod: false },
  );
  // WHAT A PRAYER LINE HANGS FROM: three canes lashed into one mast, stepped in a cairn of river stones, guyed fore and aft
  // to stakes, a yard at its head braced from below, and a lantern on top. 12.5 high as drawn (scale Y to the height wanted:
  // 1.1 to 1.2 where it is put, so nothing in it is spoilt by that); the line makes fast to the yard's end, on its +X side.
  // (THE REVIEW: canes, four drums, two stones, a stick and a ball under a cone.) The canes with their nodes; each lashing
  // three turns of cord; the cairn of five stones, the biggest at the foot; the guys with a wooden runner on each to tighten
  // it, down to a stake driven in with its head bound; the yard with a strut under it and a cleat at its end where the line
  // is made fast; the lantern a cage of cane under a coral cap, its light inside, a gilt finial over.
  def(
    'linemast',
    (s, g) => {
      s.surf('wood');
      for (const [x, z, h] of [
        [0, 0, 13.3],
        [0.24, 0.12, 12.3],
        [-0.17, 0.2, 11.5],
      ]) {
        s.cyl(0.11, 0.18, h, x, 0, z, P.bamboo, 7);
        // (the nodes of the main cane: a ring a centimetre proud of it, open: its ends are against the cane)
        if (!x)
          for (let y = 1.9; y < h - 0.6; y += 1.55)
            s.add(new CylinderGeometry(0.19 - (y / h) * 0.07, 0.19 - (y / h) * 0.07, 0.07, 7, 1, true), P.bamboo, x, y, z);
      }
      // the lashings: two turns of cord round the bundle, each tight on the outermost canes (the bundle thins as the canes taper)
      s.surf('cloth');
      for (const y of [1.3, 4.4, 7.5, 10.6])
        for (const dy of [-0.05, 0.05]) s.add(new TorusGeometry(0.42 - y * 0.0054, 0.04, 3, 7), P.dteak, 0.03, y + dy, 0.1, Math.PI / 2, 0, 0); // (seven round, as the canes are: eleven was 528 of the mast's 1410 triangles, and a cord round a bundle of three canes is not round)
      s.surf(null);
      // the cairn: a big stone at the foot, four piled round the canes on it
      const r = makeRng(12);
      s.surf('rock');
      s.add(boulderGeo(1.2, 1.3, 0.55, 1.25, 12, 1, 0.38, mossCol(-0.2)), [1, 1, 1], 0, 0.25, 0);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + r.range(-0.2, 0.2),
          d = i < 3 ? 0.95 : 0.55;
        s.add(
          boulderGeo(0.55 - i * 0.04, 1.1, 0.65, 1, 13 + i, i < 2 ? 1 : 0, 0.38, mossCol(0.1)),
          [1, 1, 1],
          Math.cos(a) * d,
          i < 3 ? 0.5 : 0.95,
          Math.sin(a) * d,
        );
      }
      // the yard, its strut, and the cleat the line is made fast to
      s.surf('wood');
      s.beam(1.5, 0.12, 0.12, 0.62, 12.5, 0, P.dteak);
      lean(new CylinderGeometry(0.05, 0.05, 1.36, 5), P.bamboo, 0.56, 11.95, 0, 0, -0.72)(s);
      s.box(0.08, 0.06, 0.32, 1.25, 12.55, 0, P.dteak);
      s.box(0.06, 0.18, 0.08, 1.25, 12.44, 0, P.dteak);
      // the guys, each with a runner, down to their stakes
      for (const k of [-1, 1]) {
        s.surf('cloth');
        lean(new CylinderGeometry(0.03, 0.03, 14.2, 4), P.dteak, 0, 6.15, k * 3.4, -k * 0.516, 0)(s);
        s.surf('wood');
        lean(new BoxGeometry(0.1, 0.42, 0.07), P.teak, 0, 1.25, k * 6.18, -k * 0.516, 0)(s);
        s.cyl(0.11, 0.08, 1.1, 0, -0.45, k * 6.85, P.dteak, 6);
        s.surf('cloth').cyl(0.13, 0.13, 0.1, 0, 0.42, k * 6.85, P.thatch, 6);
      }
      // the lantern: hook, coral cap, cage of cane, foot, light; the finial
      s.surf('wood');
      s.box(0.04, 0.3, 0.04, 0, 13.3, 0, P.dteak);
      s.add(new ConeGeometry(0.56, 0.4, 8), P.coral, 0, 14.62, 0);
      s.cyl(0.5, 0.5, 0.06, 0, 14.38, 0, P.dteak, 8);
      for (let i = 0; i < 6; i++) s.box(0.035, 0.86, 0.035, Math.cos(i * 1.047) * 0.42, 13.5, Math.sin(i * 1.047) * 0.42, P.bamboo);
      s.cyl(0.44, 0.48, 0.08, 0, 13.42, 0, P.dteak, 8);
      s.ball(0.12, 0, 15.0, 0, P.gold, 1, 1.4, 1, 6);
      s.surf(null);
      g.ball(0.36, 0, 13.92, 0, G.lantern, 1, 1.3, 1, 7);
    },
    // (lod: false: 36 of them, never in a batch heavy enough to be drawn far; the far version left out by rule lost the lamp's
    //  arm and shrank the stones at its foot)
    { cast: true, glowAnim: 'flicker', lod: false },
  );
  def(
    'lanternpost',
    (s, g) => {
      s.cyl(0.12, 0.16, 6, 0, 0, 0, P.bamboo, 5);
      s.beam(1.6, 0.12, 0.12, 0.7, 5.8, 0, P.bamboo);
      g.ball(0.5, 1.4, 5, 0, G.lantern, 1, 1.4, 1, 6);
    },
    { glowAnim: 'flicker' },
  );
  defDyed(
    'pennant',
    '_linen',
    (s) => {
      // A RIVER PENNANT: a bamboo pole with its joints and a gilt knob, and a long silk with a band at the hoist, two tails
      // at the fly and a ribbon under it (the silk is given its colour where it is put).
      s.cyl(0.12, 0.16, 11, 0, 0, 0, P.bamboo, 5);
      for (let y = 2.2; y < 11; y += 2.2) s.cyl(0.17, 0.17, 0.12, 0, y, 0, P.bamboo, 5); // (the cane's nodes: a ridge of the cane, `wood` by its colour's name, `bamboo`)
      s.ball(0.24, 0, 11.2, 0, P.gold, 1, 1, 1, 5);
      s.surf('cloth'); // (the silk, its gold band at the hoist, its tails and its ribbon)
      s.add(new BoxGeometry(4.4, 1.6, 0.06, 8, 1, 1), [1, 1, 1], 2.3, 10, 0);
      s.add(new BoxGeometry(0.34, 1.6, 0.08), P.gold, 0.28, 10, 0);
      for (const k of [-1, 1]) s.add(new BoxGeometry(1.7, 0.66, 0.06, 3, 1, 1), [1, 1, 1], 5.3, 10 + k * 0.47, 0);
      s.add(new BoxGeometry(3, 0.22, 0.05, 4, 1, 1), P.white, 1.6, 8.8, 0);
      s.surf(null);
      // (the silk lashed to the pole top and bottom; a collar under the knob; and the foot of the pole
      //  wedged in a heap of river stones, not stood on the ground)
      s.surf('cloth'); // (the lashings are cord)
      for (const y of [9.4, 10.6]) s.cyl(0.17, 0.17, 0.09, 0, y - 0.045, 0, P.dteak, 5);
      s.surf(null);
      s.cyl(0.13, 0.19, 0.2, 0, 10.98, 0, P.gold, 5);
      // (the stones it is wedged in lie fore and aft of the pole, inside the 0.15 m either side of it that `flutter` leaves still:
      //  a heap round it was out in the cloth's moving slab, and rocked with the silk. The owner, 12 December: animations checked
      //  against what they move)
      for (const k of [-1, 1]) s.rock(0.3, 0, 0.1, k * 0.36, P.dstone, 0.48, 0.6, 1.25, 31 + k, 0, 0.3, P.moss);
    },
    {
      anim: 'flutter',
      // (from 120 m: the pole, the silk in one piece and its two tails)
      far: (s) => {
        s.add(new CylinderGeometry(0.12, 0.16, 11, 3, 1, true), P.bamboo, 0, 5.5, 0);
        s.surf('cloth');
        s.add(new BoxGeometry(4.4, 1.6, 0.06, 4, 1, 1), [1, 1, 1], 2.3, 10, 0);
        for (const k of [-1, 1]) s.add(new BoxGeometry(1.7, 0.66, 0.06, 2, 1, 1), [1, 1, 1], 5.3, 10 + k * 0.47, 0);
        s.surf(null);
      },
    },
  );
  def(
    'cascade',
    (s, g) => {
      // one unit tall: scale Y to the drop
      g.box(7, 1, 0.5, 0, 0, 0, G.foam);
      g.box(2.6, 1, 0.8, -0.8, 0, 0, G.white);
      for (const k of [-1, 1]) s.box(1.8, 1, 2.6, k * 4.4, 0, -0.7, P.dstone);
    },
    { glowAnim: 'fall' },
  );
  def(
    'veilrock',
    (s) => {
      // a slab of the cliff behind the wall ride. Local: X along the road, −Y into the rock, Z up the face
      const r = makeRng(14);
      s.surf('rock').beam(18, 12, 130, 8, -9.4, 6, P.dstone); // (the cliff: natural rock, not a laid wall)
      s.surf(null);
      for (let i = 0; i < 7; i++)
        s.rock(r.range(5, 9), r.range(0, 16), -6 - r() * 3, r.range(-50, 60), i % 2 ? P.stone : P.dstone, 1, 0.5, 1.6, i * 3, 1, 0.3, P.moss);
      for (let i = 0; i < 9; i++) s.beam(0.3, 0.3, r.range(8, 22), r.range(0, 16), -2.7, r.range(-30, 50), i % 2 ? P.leaf : P.lime);
    },
    { cast: true },
  );
  // ── race day ──
  def(
    'riverstand',
    (s, g) => {
      // A GRANDSTAND ON STILTS, thatched. (THE REVIEW: eight boxes, eight poles, a slab and a wall.) The eight tiers the crowd
      // sits on (`seats.riverstand`: as they were), each faced with a riser board and a bench plank with its gaps; a stair down
      // each end; under them a frame of posts in three rows, braced crosswise and tied; a roof of thatch on rafters and a ridge
      // beam, carried on the back posts and the front ones, its eaves with a fascia; screens of woven bamboo at the ends and the
      // back; and lanterns hung from the front eave.
      for (let i = 0; i < 8; i++) {
        s.box(44, 1.2, 2.2, 0, i * 1.2, -i * 2.2, i % 2 ? P.teak : P.bamboo);
        s.box(44.1, 0.9, 0.08, 0, i * 1.2 + 0.05, -i * 2.2 + 1.12, P.dteak); // (the riser)
        for (const z of [0.6, 0.15]) s.box(43.6, 0.08, 0.38, 0, i * 1.2 + 1.2, -i * 2.2 + z, P.teak); // (the bench planks)
      }
      // THE ENDS (the driver's eye, 13 December: "flat yellow slabs with dark stair blocks", seen on every approach to the line: the
      // flight was eight loose blocks hanging in the air, outside a screen that walled it off from the tiers it served). Now a
      // flight of sixteen steps at each end, a step to every half tier, on two stringers, with a hand rail on posts on its open
      // side; and outside it the end screen, raked down the stand in steps, a panel to each tier a rail's height over its seats,
      // framed by posts and capped. Each flight is ONE solid profile (a sawtooth) carried across
      // its width: a tread and a riser as separate boxes is twelve triangles each, most of them faces nobody sees.
      const across = (pts, w, col, X) => {
        const sh = new Shape();
        pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
        const geo = new ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
        geo.translate(0, 0, -w / 2);
        geo.rotateY(-Math.PI / 2); // (the profile's x is the stand's z; carried across X)
        s.add(geo, col, X, 0, 0);
      };
      const flight = [[1.1, 0]];
      for (let j = 0; j < 16; j++) flight.push([1.1 - j * 1.1, (j + 1) * 0.6], [1.1 - (j + 1) * 1.1, (j + 1) * 0.6]);
      flight.push([-16.5, 9.0], [-0.1, 0]); // (its soffit, along the pitch under the stringers' line)
      for (const k of [-1, 1]) {
        const X = k * 22.8,
          XS = k * 23.7,
          XR = X + k * 0.62;
        s.surf('wood');
        across(flight, 1.36, P.teak, X);
        s.surf(null);
        for (const dx of [-0.72, 0.72]) rod(s, P.dteak, [X + dx, -0.2, 1.6], [X + dx, 9.45, -16.6], 0.2); // (the stringers, along the line of the inner corners)
        for (const j of [0, 5, 10, 15]) s.box(0.1, 1.15, 0.1, XR, (j + 1) * 0.6 - 0.05, 1.1 - j * 1.1 - 0.4, P.dteak); // (rail posts, on the treads)
        rod(s, P.teak, [XR, 1.65, 0.7], [XR, 10.65, -15.8], 0.09); // (the hand rail)
        for (let i = 0; i < 8; i++) {
          const z0 = i ? -i * 2.2 + 1.1 : 1.3,
            z1 = i < 7 ? -i * 2.2 - 1.1 : -19.25,
            top = i * 1.2 + 2.2;
          // (a woven panel to each tier, two weaves in turn: one bright board end to end read from the road as a flat yellow wall)
          s.surf('thatch').box(0.12, top, z0 - z1 - 0.12, XS, 0, (z0 + z1) / 2, i % 2 ? P.thatch : 0xa88a48);
          s.surf(null);
          s.box(0.26, 0.14, z0 - z1 + 0.06, XS, top, (z0 + z1) / 2, P.dteak); // (the cap)
          s.box(0.22, top + 0.14, 0.2, XS, 0, z0, P.dteak); // (the post at its front)
        }
      }
      // the frame under it: three rows of posts, braced across and tied
      for (const x of [-21.5, -14.3, -7, 0, 7, 14.3, 21.5])
        for (const [z, h] of [
          [1, 1],
          [-8.6, 6],
          [-18.6, 10],
        ]) {
          // (where the roof's own posts come down, at the back and the front, they are the frame's posts too: two posts in one place fought: tools/zfight.mjs)
          if (z !== -8.6 && [-21.5, -7, 7, 21.5].includes(x)) continue;
          // (the middle row open at both ends: its foot is in the river bed and its head under the tier it carries, the caps 12
          //  triangles each that nobody sees; the front and back rows' heads can be seen, and keep theirs)
          if (z === -8.6) s.add(new CylinderGeometry(0.32, 0.36, h + 6, 6, 1, true), P.dteak, x, h / 2 - 3, z);
          else s.cyl(0.32, 0.36, h + 6, x, -6, z, P.dteak, 6);
        }
      for (const z of [1, -8.6, -18.6]) s.box(44, 0.3, 0.3, 0, -1.6, z, P.dteak);
      for (const x of [-21.5, -7, 7, 21.5]) {
        rod(s, P.teak, [x, -5.5, 1], [x, 4.6, -18.6], 0.2);
        rod(s, P.teak, [x, -5.5, -18.6], [x, 0.4, 1], 0.2);
      }
      // the roof: back and front posts, the ridge, rafters, the thatch, the fascia
      for (const x of [-21.5, -7, 7, 21.5]) {
        s.cyl(0.4, 0.42, 24, x, -6, -18.6, P.dteak, 6);
        s.cyl(0.3, 0.32, 17, x, -6, 1, P.dteak, 6);
        rod(s, P.dteak, [x, 10.8, 1], [x, 18.0, -18.6], 0.3);
      }
      for (const [y, z] of [
        [11.0, 1.2],
        [14.4, -8.2],
        [17.8, -18.4],
      ])
        s.box(45, 0.3, 0.3, 0, y, z, P.dteak);
      // (r13, RAPIDS-H8: "the roof one plain flat slab from every side": the thatch is now laid in seven courses up the slope, each a
      //  little steeper than the roof so its butt stands proud of the course below it, in two shades of straw in turn; a thick
      //  fringe at the eave; a rolled ridge along the top; and the rafters between the posts, seen from under it)
      {
        const TH = 0.352,
          K = 7,
          CL = 22.4 / K,
          sn = Math.sin(TH),
          cs = Math.cos(TH);
        s.surf('thatch');
        for (let i = 0; i < K; i++) {
          const zl = -11.2 + (i + 0.5) * CL,
            yl = 0.12 + i * 0.03,
            th = i === K - 1 ? 0.75 : 0.42;
          s.add(
            new BoxGeometry(48.6 + (i % 2) * 0.3, th, CL + 0.9),
            i % 2 ? P.thatch : 0xa8854a,
            0,
            14.85 + yl * cs - zl * sn,
            -8.8 + yl * sn + zl * cs,
            TH + 0.07,
            0,
            0,
          );
        }
        s.add(new CylinderGeometry(0.55, 0.55, 49.2, 8), 0x9c7c44, 0, 18.95, -19.0, 0, 0, Math.PI / 2); // (the ridge roll)
        s.surf(null);
        for (let x = -18.5; x <= 18.6; x += 3.7)
          if (Math.abs(Math.abs(x) - 7) > 1 && Math.abs(Math.abs(x) - 21.5) > 1) rod(s, P.dteak, [x, 10.6, 1.4], [x, 17.8, -18.6], 0.16);
      }
      s.add(new BoxGeometry(48.8, 0.5, 0.2), P.dteak, 0, 10.75, 2.0, 0.352, 0, 0);
      // the woven screen at the back, as wide as the end screens it meets. (r13, RAPIDS-H8: "one flat plain olive panel" from behind:
      // now courses of woven cane a hand's breadth deep, in two weaves and two shades in turn, each standing in or out of the next by
      // eight centimetres, between a rail at mid height and a capping rail)
      s.surf('thatch');
      for (let j = 0; j < 20; j++) s.box(47.6, 0.55, 0.3, 0, j * 0.55, -19.4 + (j % 2 ? 0.08 : -0.02), j % 2 ? P.bamboo : 0xb09a4e);
      s.surf(null);
      s.box(47.8, 0.24, 0.2, 0, 5.4, -19.68, P.dteak); // (the mid rail, proud of the weave on the back, the side the road sees)
      s.box(47.9, 0.26, 0.36, 0, 10.98, -19.4, P.dteak); // (the capping rail)
      for (let x = -20; x <= 20.1; x += 5) s.box(0.16, 11, 0.12, x, 0, -19.22, P.dteak);
      // lanterns hung along the front eave, each on its cord with a cap and a foot
      for (const x of [-21.5, -7, 7, 21.5]) {
        s.box(0.04, 0.6, 0.04, x, 10.6, 1, P.dteak);
        s.cyl(0.32, 0.42, 0.14, x, 10.5, 1, P.dteak, 6);
        g.ball(0.6, x, 10.2, 1, G.lantern, 1, 1.0, 1, 7);
        s.cyl(0.36, 0.26, 0.12, x, 9.6, 1, P.dteak, 6);
      }
    },
    { cast: true },
  );
  def(
    'raftstand',
    (s, g) => {
      // a bamboo raft that four paper lanterns have talked into flying
      s.box(30, 0.8, 12, 0, -0.8, 0, P.bamboo);
      for (let x = -14; x <= 14; x += 4) s.cyl(0.45, 0.45, 12, x, -1.5, 0, P.thatch, 6, Math.PI / 2);
      for (let i = 0; i < 4; i++) s.box(28, 1.1, 2, 0, i * 1.1, -1 - i * 2, i % 2 ? P.teak : P.bamboo);
      for (const [x, z] of [
        [-14, 5],
        [14, 5],
        [-14, -7],
        [14, -7],
      ]) {
        s.beam(0.08, 9, 0.08, x, 5, z, P.dteak);
        g.ball(2.6, x, 12, z, G.lantern, 1, 1.25, 1, 9);
        s.cyl(1.2, 1.2, 0.4, x, 9.2, z, P.red, 8);
      }
    },
    { cast: true },
  );
  def(
    'gantry',
    (s, g) => {
      // THE START, over the river. (THE REVIEW: two pairs of poles with a cone on each and two boxes.) Each tower three great
      // canes lashed into one, their nodes standing out, on a footing of dressed stone; a little roof of thatch on each, a hip
      // with a finial; the beam across, a teak girder on knee braces from both towers with its ends carved; the lit board of
      // the start on it in its frame, under a lacquered fascia; silk tassels hung under it, and a lantern on each tower.
      for (const k of [-1, 1]) {
        const X = k * 12.8;
        s.surf('masonry');
        s.box(3.4, 1.2, 3.4, X, -0.6, 0, 0x8d9388);
        s.box(2.8, 0.4, 2.8, X, 0.6, 0, 0x767c74);
        s.surf(null);
        for (const [dx, dz] of [
          [-0.55, -0.35],
          [0.55, -0.35],
          [0, 0.55],
        ]) {
          s.cyl(0.42, 0.48, 18.6, X + dx, 0.6, dz, P.bamboo, 8);
          for (let y = 3.1; y < 18; y += 2.9) s.cyl(0.5, 0.5, 0.16, X + dx, y, dz, P.thatch, 8); // (the nodes)
        }
        s.surf('cloth');
        for (const y of [1.6, 6.8, 13.2, 17.6]) s.add(new TorusGeometry(1.02, 0.1, 4, 10), 0xb8a070, X, y, 0.05, Math.PI / 2, 0, 0); // (lashings)
        s.surf(null);
        s.box(3.2, 0.4, 2.6, X, 18.6, 0, P.dteak);
        s.add(hipGeo(4.6, 4.0, 0.4, 0.6), P.thatch, X, 19.0, 0, 0, 0, 0, 1, 1, 1, P.thatch);
        s.add(hipGeo(4.4, 3.8, 2.6, 0.6), P.thatch, X, 19.3, 0, 0, 0, 0, 1, 1, 1, P.bamboo);
        s.cyl(0.08, 0.14, 1.4, X, 21.8, 0, P.dteak, 5);
        s.ball(0.28, X, 23.3, 0, P.gold, 1, 1.3, 1, 7);
        // the knee braces under the beam, and the lantern on its bracket
        for (const z of [-0.5, 0.5]) rod(s, P.teak, [X - k * 0.6, 7.2, z], [X - k * 4.4, 9.6, z], 0.28);
        rod(s, P.dteak, [X + k * 0.6, 15.6, 1.0], [X + k * 1.8, 15.6, 1.4], 0.14);
        s.box(0.04, 0.5, 0.04, X + k * 1.8, 15.3, 1.4, P.dteak);
        s.cyl(0.4, 0.55, 0.14, X + k * 1.8, 15.0, 1.4, P.dteak, 6);
        g.ball(0.7, X + k * 1.8, 14.5, 1.4, G.lantern, 1, 1.1, 1, 7);
        s.cyl(0.45, 0.32, 0.12, X + k * 1.8, 13.8, 1.4, P.dteak, 6);
      }
      // the beam, its carved ends, the board in its frame, the fascia
      s.box(26, 0.9, 1.6, 0, 9.4, 0, P.dteak);
      for (const k of [-1, 1]) s.add(new BoxGeometry(1.6, 0.9, 1.7), P.dteak, k * 13.6, 9.6, 0, 0, 0, k * 0.4);
      s.box(25.2, 3.4, 1.1, 0, 10.3, 0, P.teak);
      for (const y of [10.2, 13.6]) s.box(25.6, 0.28, 1.5, 0, y, 0, P.dteak);
      for (const x of [-12.7, 12.7]) s.box(0.28, 3.4, 1.5, x, 10.3, 0, P.dteak);
      s.box(28, 0.7, 2.2, 0, 14.4, 0, P.red);
      s.box(28.4, 0.18, 2.4, 0, 15.1, 0, P.gold);
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) if ((i + j) % 2) for (const z of [0.76, -0.76]) g.box(2.1, 1.5, 0.1, -11.5 + i * 2.09, 11.2 + j * 1.55, z, [2.6, 2.3, 1.6]);
      s.surf('cloth');
      for (let i = 0; i < 9; i++) {
        const x = -11 + i * 2.75;
        s.box(0.05, 0.6, 0.05, x, 9.3, 0.82, P.gold);
        s.cyl(0.18, 0.05, 1.3, x, 7.9, 0.82, i % 2 ? P.red : P.jade, 6);
      }
      s.surf(null);
    },
    { cast: true },
  );
  // A RIVER PIER of coursed stone, one unit tall, drawn as tall as the road is high (11 to 44 m), X across the road. (THE REVIEW
  // OF 12 DECEMBER, still below the bar: a plain battered block on a slab.) It stands in a river, so it is built as river piers
  // are: long in the line of the stream (its X), with a CUTWATER at each end, a pointed nose of stone that parts the current,
  // up to the height of a flood and capped there by a sloped STARLING; above that the shaft goes up square, battered, its
  // corners laid in QUOINS, long and short in turn and standing proud of the face; a string course where the starlings end
  // and another at two thirds; a row of corbels under the cap; and on the cap the timber headstock the road bears on, its
  // overhanging ends carried on struts from the shaft. Dark and green at the foot where the river reaches, streaked under
  // the cap where the road drips. Everything that lies flat is thin in Y: it is stretched as much as the pier is.
  // (lod: false: there are nine.)
  const PST = rgb3(P.stone),
    PST2 = rgb3(0x84918a),
    PDARK = rgb3(P.dstone),
    PALG = rgb3(0x4f6a48),
    pierCol = (x, y, z) => {
      const n = fbm3(x * 0.9, y * 9, z * 0.9, 3),
        streak = fbm3(x * 2.3 + z * 1.7, 0.4, z * 0.3 + x * 0.2, 2);
      let c = mix3(PST, PST2, n);
      c = mix3(c, PDARK, Math.max(0, streak - 0.5) * 1.8 * smoothstep((y - 0.55) / 0.4));
      c = mix3(c, PDARK, 1 - smoothstep((y - 0.06) / 0.12));
      return mix3(c, PALG, (1 - smoothstep((y - 0.02) / 0.1)) * (0.5 + 0.5 * n));
    };
  // a pier's plan at height y: a rectangle `hx` by `hz`, its corners chamfered by `ch`, with a pointed nose `nose` long at each end
  const pierPlan = (y, hx, hz, nose, ch) => {
    // (always twelve corners, the noses too, of no length where there is none: every ring of a loft has the same number)
    const pts = [[hx + nose, 0]];
    pts.push([hx, hz - ch], [hx - ch, hz], [-hx + ch, hz], [-hx, hz - ch]);
    pts.push([-hx - nose, 0]);
    pts.push([-hx, -hz + ch], [-hx + ch, -hz], [hx - ch, -hz], [hx, -hz + ch]);
    return { y, pts };
  };
  def(
    'pier',
    (s) => {
      // (NOT SETTLED: Geo's cure for flush faces grows a part one to three centimetres; this prop is drawn stretched to many times its height, and its thin layers grew into each other and up through what stands on it. Its own layers are kept apart by hand.)
      s._settled = true;
      const bx = (y) => 2.5 - 0.4 * ((y - 0.05) / 0.89),
        bz = (y) => 1.3 - 0.21 * ((y - 0.05) / 0.89),
        nose = (y) => 1.35 - 0.25 * (y / 0.3);
      s.surf('masonry');
      // the footing in two steps, in the cutwaters' plan
      s.add(ringsGeo([pierPlan(-0.01, 3.2, 1.75, 1.6, 0.1), pierPlan(0.026, 3.2, 1.75, 1.6, 0.1)], pierCol), [1, 1, 1]);
      s.add(ringsGeo([pierPlan(0.024, 2.9, 1.55, 1.45, 0.08), pierPlan(0.05, 2.9, 1.55, 1.45, 0.08)], pierCol), [1, 1, 1]);
      // the shaft with its cutwaters up to flood height, then the starlings sloping back into the faces, then the shaft square
      s.add(
        ringsGeo(
          [
            pierPlan(0.048, bx(0.05), bz(0.05), nose(0.05), 0.06),
            pierPlan(0.17, bx(0.17), bz(0.17), nose(0.17), 0.06),
            pierPlan(0.3, bx(0.3), bz(0.3), nose(0.3), 0.06),
            pierPlan(0.34, bx(0.34), bz(0.34), 0, 0.06),
            pierPlan(0.6, bx(0.6), bz(0.6), 0, 0.06),
            pierPlan(0.94, bx(0.94), bz(0.94), 0, 0.06),
          ],
          pierCol,
          { caps: false },
        ),
        [1, 1, 1],
      );
      // string courses: one where the starlings end, one at two thirds (each a band standing a hand proud all round)
      for (const y of [0.342, 0.68]) s.box(2 * bx(y) + 0.24, 0.014, 2 * bz(y) + 0.24, 0, y, 0, 0x8a978e);
      // quoins: long and short in turn up each corner, a few centimetres proud of both faces
      for (let y = 0.36, i = 0; y < 0.9; y += 0.08, i++) {
        if (y > 0.66 && y < 0.7) continue;
        for (const kx of [-1, 1])
          for (const kz of [-1, 1]) {
            const L = i % 2 ? 0.55 : 0.32,
              W = i % 2 ? 0.32 : 0.55,
              X = kx * (bx(y + 0.04) - L / 2 + 0.05),
              Z = kz * (bz(y + 0.04) - W / 2 + 0.05);
            s.box(L, 0.07, W, X, y + 0.004, Z, (i + kx + kz) % 3 ? 0xa2aea4 : 0x8a978e);
          }
      }
      // the corbels under the cap, and the cap in two slabs
      for (let i = 0; i < 3; i++) for (const k of [-1, 1]) s.box(0.45, 0.016, 0.3, -1.4 + i * 1.4, 0.922, k * (bz(0.93) + 0.1), P.dstone);
      s.box(4.6, 0.016, 2.6, 0, 0.94, 0, P.dstone);
      s.box(5.4, 0.02, 3.0, 0, 0.956, 0, P.stone);
      s.surf(null);
      // the timber headstock, its cleats, and the struts under its overhanging ends, two a side, each on a seat on the shaft
      s.box(12, 0.022, 1.4, 0, 0.977, 0, P.teak);
      for (const x of [-5.6, -3, 3, 5.6]) s.box(0.24, 0.025, 1.46, x, 0.972, 0, P.dteak);
      for (const k of [-1, 1])
        for (const z of [-0.42, 0.42]) {
          const a = [k * bx(0.8), 0.8, z],
            b = [k * 5.2, 0.977, z];
          bar(s, P.dteak, a, b, [-k * 0.22, 0.008, 0], 0.28);
          s.box(0.16, 0.03, 0.4, k * (bx(0.79) + 0.06), 0.785, z, P.dteak);
        }
    },
    { cast: true, lod: false },
  );
  // WHAT THE FLUME STANDS ON. (THE REVIEW OF 12 DECEMBER, still below the bar: one bent of four lifts stretched to the whole
  // height, so that over the gorge, two hundred metres down, each lift was fifty metres and every girt two metres thick: a
  // ladder, not a trestle.) Now it is built as tall timber trestles are: in STORIES of about thirty-six metres, each a bent
  // of its own standing on the cap of the one below, each a little narrower than the one under it so that the whole tower
  // tapers as it rises (Monsoon.js `_flume`). A story is one unit tall and half as wide again: four posts, all battered in
  // by the same fraction so that they run on straight from story to story; a girt across both faces at half height; a pair of crossed braces in each lift behind the girts; and the cap. The lowest story stands on concrete pads under a sill (`trestle`); the rest stand on the story below
  // (`trestlestory`). Whatever lies across it is thin in Y and its braces keep their width as they are stretched (see `bar`).
  // (lod: false: few, and every part of one is large.)
  const trestle = (s, foot) => {
    // (NOT SETTLED: Geo's cure for flush faces grows a part one to three centimetres; this prop is drawn stretched to many times its height, and its thin layers grew into each other and up through what stands on it. Its own layers are kept apart by hand.)
    s._settled = true;
    const px = (x0) => (y) => x0 * (1 - TBAT * y),
      posts = [px(-6.1), px(-2.0), px(2.0), px(6.1)],
      ox = posts[3],
      y0 = foot ? 0.008 : 0;
    if (foot) {
      for (const x of [-6.1, -2, 2, 6.1]) s.surf('concrete').box(1.5, 0.008, 1.5, x, 0, 0, 0x8d9388);
      s.surf(null);
      s.box(13.6, 0.007, 0.7, 0, 0.008, 0, P.dteak);
    }
    for (const p of posts) bar(s, P.teak, [p(y0 - 0.004), y0 - 0.004, 0], [p(0.985), 0.985, 0], [0.56, 0, 0], 0.56); // (let into what it stands on, not flush on it)
    for (const z of [-0.36, 0.36]) s.box(2 * ox(0.5) + 0.9, 0.012, 0.16, 0, 0.5 - 0.006, z, P.dteak);
    for (let i = 0; i < 2; i++) {
      const ya = i * 0.5 + (i ? 0.008 : y0 + 0.012),
        yb = (i + 1) * 0.5 - (i ? 0.012 : 0.008);
      for (const z of [-0.36, 0.36])
        for (const k of [-1, 1]) bar(s, P.teak, [-k * ox(ya), ya, z * 0.78], [k * ox(yb), yb, z * 0.78], [-k * 0.42, 0.006, 0], 0.13);
    }
    s.box(13, 0.012, 0.75, 0, 0.988, 0, P.dteak);
  };
  def('trestle', (s) => trestle(s, true), { cast: true, lod: false });
  def('trestlestory', (s) => trestle(s, false), { cast: true, lod: false });
  // (what flies, the macaws and the dragonflies, is not a prop: props/flyers.js, flown by `skyLife`)
  return K;
}

export class MonsoonScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.strictOcc = true;
    this.followArgs = [9, 3];
    {
      const h = featureOf(track, 'Mangrove Twist');
      if (h) this.clearRows = (i) => i > h.u0 - 12 && i < h.u1 + 12;
    }
    this.fillers = FILLERS;
    this.seats = { riverstand: [8, 44, 1.2, 1.2, 0, -2.2], raftstand: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'raftstand';
    this.crowdColors = [0xff6a5a, 0xf2a020, 0xff8ab8, 0x3fbf9a, 0xf6f2e6, 0x2a6ad8, 0xffe07a];
    this.propLook = { roughness: 0.85, metalness: 0.02 };
  }
  /**
   * WHAT A FAR VERSION CASTS. (The frame at the start of the Rapids, 12 December: of 2.57 million triangles a frame, 460 000 and
   * 155 of the 660 draws were the far versions of trees, stones and houses drawn into the shadow maps, out to the 1200 m where
   * the cascades end: a far tree's square is drawn once for the picture and three times for its shadow.) A far version's
   * shadow is a smudge of a few pixels under it, in the coarsest cascade; so the far versions of the big things (a forest
   * giant 450 m, a house 600 m) cast only that far, where they are still a patch of shade on the ground, and those of everything
   * else only out to 250 m. Near versions are not touched. (The scatter sets `castShadow` on each square by its distance; the
   * far one's is read through this rule instead.)
   */
  _farShade() {
    farShade(this, { kapok: 450, stilthouse: 600, pagoda: 600, millhouse: 600, mangrove: 350 });
  }
  afterScatter(reg) {
    super.afterScatter(reg);
    this._farShade();
    shadowFromFar(this);
    this._lazyCull();
  }
  /**
   * THE CULL, ONLY WHERE IT CAN CHANGE ANYTHING. Scatter.cull goes through every square of every prop every frame (five hundred
   * here) and asks, of each, how far it is from the camera and so whether it is drawn, whether in its far shape, whether into
   * the shadows. Almost none of those answers change from one frame to the next: each changes only when the square's distance
   * crosses one of its own lines. A square's distance cannot change by more than the camera has moved; so each square keeps the
   * distance to its nearest line (its slack), the camera's travel is taken off it every frame, and only the squares whose slack
   * is spent are handed to Scatter.cull itself, which decides for them exactly as it always did. Nothing is drawn differently,
   * on any frame, at any frame rate. (The slack is never more than 80 m, so every square is looked at again at least every 80 m
   * the camera goes.)
   * WHERE THE LINES ARE is not written down here: it is ASKED OF Scatter.cull itself, once, when the squares are built. Each
   * square is handed to it alone with a camera put at one distance after another along a line from its middle, walking out and
   * then back in (its far shape comes back a little nearer than it goes: the walk back finds that line), and every distance at
   * which anything about the square changes is found to a centimetre. So if Scatter's own distances (its shadow reach, the
   * lines it draws from a prop's size) are ever changed, these change with them. Then every square is put back as it was.
   * (Any change that is not a matter of distance alone would be missed: `#debugcull` in the page's address checks this
   * against the plain cull every 60th frame and says so in the console; `#nolazycull` turns this off, to compare.)
   */
  _lazyCull() {
    const sc = this.sc;
    if (!sc || !sc.built || sc._lazy) return;
    const hash = typeof location !== 'undefined' ? location.hash : '',
      flag = (k) => new RegExp('(^#|&)' + k + '(&|$)').test(hash);
    if (flag('nolazycull')) return;
    const full = sc.cull.bind(sc),
      B = sc.built,
      lines = B.map((b) => this._cullLines(sc, b, full)),
      slack = new Float32Array(B.length),
      due = [],
      debug = flag('debugcull'),
      state = (b) => [b.solid.visible, b.solid.castShadow, b.lo ? b.lo.visible : 0, b.lo ? b.lo.castShadow : 0, b.glow ? b.glow.visible : 0, b.isLo].join();
    let lx = 0,
      ly = 0,
      lz = 0,
      first = true,
      frame = 0,
      bad = 0;
    sc._lazy = true;
    sc.cull = (cam) => {
      if (sc.built !== B || B.length !== slack.length || globalThis.__noChunk) return full(cam);
      const step = first ? Infinity : Math.hypot(cam.x - lx, cam.y - ly, cam.z - lz);
      first = false;
      lx = cam.x;
      ly = cam.y;
      lz = cam.z;
      due.length = 0;
      for (let i = 0; i < B.length; i++) if ((slack[i] -= step) <= 0) due.push(i);
      if (due.length) {
        const part = due.map((i) => B[i]);
        sc.built = part;
        try {
          full(cam);
        } finally {
          sc.built = B;
        }
        for (const i of due) {
          const b = B[i],
            d = Math.hypot(b.c.x - cam.x, b.c.y - cam.y, b.c.z - cam.z) - b.r;
          let m = 80;
          for (const L of lines[i]) m = Math.min(m, Math.abs(d - L));
          slack[i] = m;
        }
      }
      // (the check: every 60th frame what this left is compared with what the plain cull makes of every square, which then stands)
      if (debug && ++frame % 60 === 0) {
        const was = B.map(state);
        full(cam);
        for (let i = 0; i < B.length; i++) {
          const now = state(B[i]);
          if (now !== was[i]) {
            bad++;
            const b = B[i];
            console.warn(
              'DBG lazycull mismatch',
              b.prop,
              (Math.hypot(b.c.x - cam.x, b.c.y - cam.y, b.c.z - cam.z) - b.r).toFixed(1),
              was[i],
              '->',
              now,
              'lines',
              lines[i].map((v) => v.toFixed(1)).join('/'),
            );
          }
        }
        globalThis.__lazyCull = { checks: frame / 60, bad };
      }
    };
  }
  /** Every distance (camera to the square's bounding sphere) at which Scatter.cull changes anything about square `b`, found by asking it (see `_lazyCull`). */
  _cullLines(sc, b, full) {
    const keep = sc.built,
      save = [b.solid.visible, b.solid.castShadow, b.lo && b.lo.visible, b.lo && b.lo.castShadow, b.glow && b.glow.visible, b.isLo],
      st = () => [b.solid.visible, b.solid.castShadow, b.lo ? b.lo.visible : 0, b.lo ? b.lo.castShadow : 0, b.glow ? b.glow.visible : 0, b.isLo].join(),
      cam = { x: 0, y: 0, z: 0 },
      at = (d) => {
        cam.x = b.c.x + d + b.r;
        cam.y = b.c.y;
        cam.z = b.c.z;
        full(cam);
        return st();
      },
      out = [],
      // (out to 4 km, or past the square's own furthest line if it has one further: nothing in Scatter changes beyond its cascades' reach otherwise)
      MAX = Math.ceil(Math.max(4000, ...[b.far, b.lodAt, b.loShade].filter((v) => Number.isFinite(v)).map((v) => v * 1.2)) / 2.5) * 2.5,
      STEP = 2.5;
    sc.built = [b];
    try {
      // (out, then back in: the distances where the state changes going each way. Steps of 2.5 m, then halved to a centimetre.
      //  Two lines of one square nearer each other than a step would be found as one: the check (`#debugcull`) would show it.)
      for (const dir of [1, -1]) {
        at(dir > 0 ? MAX : 0); // (come to the start from the other end, as the camera would)
        let d0 = dir > 0 ? 0 : MAX,
          s0 = at(d0);
        for (let k = 1; k <= MAX / STEP; k++) {
          const d1 = dir > 0 ? k * STEP : MAX - k * STEP,
            s1 = at(d1);
          if (s1 !== s0) {
            // (between d0, which gave s0, and d1, which gave s1: halve, coming at it from the same side each time so that a line
            //  with slack in it is met as it is met in play)
            let a = d0,
              c = d1;
            while (Math.abs(c - a) > 0.01) {
              const m = (a + c) / 2;
              // (come to a again from where this walk started, and then step to m: the far shape's slack remembers where the
              //  camera came from, and a probe nearer the line than a has left it remembering the wrong side)
              at(dir > 0 ? 0 : MAX);
              at(a);
              if (at(m) === s0) a = m;
              else c = m;
            }
            out.push((a + c) / 2);
            at(dir > 0 ? 0 : MAX);
            at(d0);
            at(d1);
          }
          d0 = d1;
          s0 = s1;
        }
      }
    } finally {
      sc.built = keep;
      b.solid.visible = save[0];
      b.solid.castShadow = save[1];
      if (b.lo) {
        b.lo.visible = save[2];
        b.lo.castShadow = save[3];
      }
      if (b.glow) b.glow.visible = save[4];
      b.isLo = save[5];
    }
    return out;
  }
  /**
   * Houses on stilts, strewn as anything is, each turned (a quarter at a time) so that its ladder comes down where the ground is:
   * its foot is let into the ground between 0.1 and 2.2 of the house's metres under the veranda's level less seven, and on a
   * slope only one side has ground there. The same places, the same draws from `rng`; only the way each faces is chosen.
   */
  *_stiltSteps(isl, rng, n, prop, o) {
    const add = this.sc.add;
    yield* this._strewThrough(
      (pr, x, y, z, ry, s = 1, ...r) => {
        let best = ry,
          bd = Infinity;
        for (let k = 0; k < 4; k++) {
          const a = ry + (k * Math.PI) / 2,
            c = Math.cos(a),
            sn = Math.sin(a),
            lx = 3.0 * s,
            lz = 9.4 * s,
            g = (this.meshGround(x + c * lx + sn * lz, z - sn * lx + c * lz, -1e9) - y) / s,
            d = Math.abs(g + 1.0);
          if (d < bd - 1e-6) {
            bd = d;
            best = a;
          }
        }
        return add.call(this.sc, pr, x, y, z, best, s, ...r);
      },
      isl,
      rng,
      n,
      prop,
      o,
    );
  }
  /**
   * Karst towers, strewn as anything is; and no tree that could win against one is left at its foot. (Declash takes a tree out of
   * a rock it is in, unless the rock is not three times the tree's breadth: then the ROCK goes. Measured by the boxes round
   * them, a small tower and a big kapok standing at its foot overlap, and a whole hundred-metre tower went for one tree; which
   * one went came and went with a hair's difference in the tower's outline.) So as a tower goes down, any kapok, mangrove or palm
   * already standing that close and that big is taken out, and none is planted there afterwards (Rapids.js `begin`): the
   * tower stays, as it always should have.
   */
  *_karstSteps(isl, rng, n, prop, o) {
    const add = this.sc.add;
    yield* this._strewThrough(
      (pr, x, y, z, ry, s = 1, ...r) => {
        const out = add.call(this.sc, pr, x, y, z, ry, s, ...r);
        (this._karsts || (this._karsts = [])).push([x, z, s]);
        this._treeBeatsKarst = (t, tx, tz, ts) => {
          const T = KARST_TREE[t];
          if (!T) return false;
          for (const [kx, kz, ks] of this._karsts) {
            const d = Math.hypot(tx - kx, tz - kz);
            if (d < 24 * ks || (d < KARST_FOOT * ks + T[1] * ts && 3 * T[0] * ts >= KARST_R * ks)) return true;
          }
          return false;
        };
        for (const b of this.sc.batches.values()) {
          if (!KARST_TREE[b.prop]) continue;
          const mats = [],
            cols = [];
          let gone = 0;
          for (let i = 0; i < b.mats.length; i += 16) {
            const tx = b.mats[i + 12],
              tz = b.mats[i + 14],
              ts = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]),
              d = Math.hypot(tx - x, tz - z),
              T = KARST_TREE[b.prop];
            if (d < KARST_FOOT * s + T[1] * ts && 3 * T[0] * ts >= KARST_R * s) {
              gone++;
              continue;
            }
            for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
            const c0 = (i / 16) * 3;
            cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
          }
          if (gone) {
            b.mats = mats;
            b.cols = cols;
            this.sc.count -= gone;
          }
        }
        return out;
      },
      isl,
      rng,
      n,
      prop,
      o,
    );
  }
  /** `_strewSteps` with every placement it makes handed to `fit` instead of put down directly (the same places, the same draws). */
  *_strewThrough(fit, isl, rng, n, prop, o) {
    const sc = this.sc,
      add = sc.add,
      g = this._strewSteps(isl, rng, n, prop, o);
    for (;;) {
      sc.add = fit;
      let r;
      try {
        r = g.next();
      } finally {
        sc.add = add;
      }
      if (r.done) return r.value;
      yield r.value;
    }
  }
  /** A string of prayer flags across the road at `f`, and what holds it up: a mast either side, stepped in the bank or in the river bed, with the line made fast to both. Nothing hangs in the air on its own. */
  _prayerline(f, lift = 11) {
    const Y = new Vector3(0, 1, 0),
      R = new Vector3(f.r.x, 0, f.r.z).normalize(),
      d = f.hw + 3.6,
      top = f.p.y + lift;
    for (const k of [-1, 1]) {
      const x = f.p.x + R.x * k * d,
        z = f.p.z + R.z * k * d,
        g = Math.max(this.groundAt(x, z, -1e9), f.p.y - 22),
        X = R.clone().multiplyScalar(-k);
      this.sc.addBasis('linemast', x, g, z, X, Y, new Vector3().crossVectors(X, Y), 1, Math.max(0.35, (top - g) / 12.5), 1);
    }
    this.sc.addBasis('prayerline', f.p.x, top, f.p.z, R, Y, new Vector3().crossVectors(R, Y), (d - 1.2) * 2, 1, 1);
  }
  makeProps() {
    this.cloth = { pennant: [0.1, 4.5, 9.2, 10.8] };
    return monsoonProps();
  }
  steps() {
    return [
      this._land,
      this._landing,
      this._rapids,
      this._tangle,
      this._lily,
      this._skyfall,
      this._tarn,
      this._flume,
      this._leap,
      this._veil,
      this._stones,
      this._jungle,
      this._horizon,
    ];
  }

  /** Things afloat beside the road: `n` tries between river points i0 and i1, `d` metres off the centre line. */
  _afloat(prop, i0, i1, n, rng, { d = [13, 27], sc = [0.8, 1.2], tints = null, sink = 0, face = false } = {}) {
    const R = this.river;
    n = Math.round(n * this.density);
    for (let k = 0; k < n; k++) {
      const q = R[Math.min(R.length - 1, Math.max(0, Math.round(i0 + rng() * (i1 - i0))))];
      if (q.fall > 0.12) continue;
      const side = rng() < 0.5 ? 1 : -1,
        off = rng.range(d[0], d[1]) * side,
        x = q.p.x + q.r.x * off,
        z = q.p.z + q.r.z * off,
        s = rng.range(sc[0], sc[1]);
      if (!this.occ.free(x, z, 5 * s, q.p.y - 1, q.p.y + 8)) continue;
      this.sc.add(prop, x, q.p.y - sink, z, face ? Math.atan2(q.r.z, -q.r.x) + (rng() - 0.5) : rng() * 6.283, s, tints ? rng.pick(tints) : null);
    }
  }
  /** Index into the river of the point nearest lap position u. */
  _ri(u) {
    const R = this.river,
      N = this.track.count;
    let best = 0,
      bd = 1e9;
    for (let i = 0; i < R.length; i++) {
      let d = Math.abs(R[i].u - u);
      d = Math.min(d, N - d);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  // ── the river, and the country it runs through ────────────────────────
  *_land() {
    if (spent()) yield;

    const t = this.track,
      N = t.count,
      fol = this.occ.follow(9, 3),
      b = t.bounds;
    if (spent()) yield;
    const leap = this.feature('The Leap'),
      sky = this.feature('Skyfall'),
      flume = this.feature('Log Flume'),
      tarn = this.feature('Cloud Tarn');
    // The river is under the road everywhere except on the flume: from the plunge pool, round through the start, up the falls
    // and across the plateau. Its surface is level from bank to bank however the road above it is banked.
    if (spent()) yield;
    const flat = (f) => {
      const l = Math.hypot(f.r.x, f.r.z);
      return l < 0.5 ? null : new Vector3(f.r.x / l, 0, f.r.z / l);
    };
    if (spent()) yield;
    const hide = t.features.filter((f) => f.type === 'corkscrew' || isFeature(t, f, 'Veil Wall'));
    if (spent()) yield;
    const path = (u0, u1) => {
      if (this.riverPath) return this.riverPath(u0, u1); // (a world where the road is the river lays its own)
      const out = [];
      for (let u = u0; u <= u1; u += 5) {
        const f = this.frame(((u % N) + N) % N),
          ft = t.featureAt(f.u);
        if (!(f.flags & 1) || f.kc > 1e-3) continue;
        if (ft && ft.type === 'loop') continue;
        if (hide.some((h) => f.u > h.u0 - 50 && f.u < h.u1 + 50)) continue; // the road leaves the water for these (and climbs first): the river runs straight on underneath
        const r = flat(f);
        if (!r) continue;
        const up = f.n.clone().addScaledVector(r, -f.n.dot(r));
        if (up.lengthSq() < 0.04) continue;
        up.normalize();
        const climb = Math.abs(f.t.y) > 0.5,
          lifted = Math.abs(f.r.y) > 0.5;
        if (lifted) continue;
        out.push({
          p: f.p.clone().addScaledVector(up, -((this.riverDrop ?? 1.3) + Math.abs(f.r.y) * 10)),
          r,
          fall: Math.min(1, Math.abs(f.t.y) * 1.2),
          u: f.u,
          climb,
        });
      }
      return out;
    };
    if (spent()) yield;
    const R = (this.river = path(leap.u1 + 30, N + flume.u0 - 150));
    if (spent()) yield;
    yield;
    const top = (this.upper = path(flume.u1 + 60, leap.u0 - 2)); // the stretch of river that goes over the Leap
    if (spent()) yield;
    const near = this._nearPath([...R, ...top], 150);
    if (spent()) yield;
    yield;
    // Skyfall and the Leap: two walls of rock across the valley
    const fa = this.frame(sky.u1 + 38),
      f0 = this.frame(sky.u0 - 10),
      dA = new Vector3(f0.t.x, 0, f0.t.z).normalize(),
      A = fa.p,
      footY = f0.p.y,
      topY = (this.topY = this.frame(sky.u1 + 145).p.y);
    if (spent()) yield;
    const lipF = this.frame(leap.u0),
      dL = new Vector3(lipF.t.x, 0, lipF.t.z).normalize(),
      Lp = lipF.p,
      lipY = Lp.y,
      basinY = (this.basinY = this.frame(leap.u1 + 140).p.y);
    if (spent()) yield;
    this.lip = lipF;
    this.cliffA = { A, dA, footY, topY };
    // Cloud Tarn: the lake the road goes round
    const ta = this.frame(tarn.u0 + 20).p,
      tb = this.frame((tarn.u0 + tarn.u1) / 2).p,
      tc = this.frame(tarn.u1 - 20).p;
    if (spent()) yield;
    {
      const d = 2 * (ta.x * (tb.z - tc.z) + tb.x * (tc.z - ta.z) + tc.x * (ta.z - tb.z)),
        a2 = ta.x * ta.x + ta.z * ta.z,
        b2 = tb.x * tb.x + tb.z * tb.z,
        c2 = tc.x * tc.x + tc.z * tc.z;
      this.tarn = new Vector3(
        (a2 * (tb.z - tc.z) + b2 * (tc.z - ta.z) + c2 * (ta.z - tb.z)) / d,
        tb.y - 8,
        (a2 * (tc.x - tb.x) + b2 * (ta.x - tc.x) + c2 * (tb.x - ta.x)) / d,
      );
      this.tarnR = Math.hypot(tb.x - this.tarn.x, tb.z - this.tarn.z);
    }
    if (spent()) yield;
    const T = this.tarn,
      TR = this.tarnR;
    yield;
    const height = (x, z) => {
      const W = fol.W(x, z),
        wk = smoothstep(W / 0.45);
      const n = fbm3(x * 0.004, 2.2, z * 0.004, 4),
        rid = ridged3(x * 0.0016, 5.1, z * 0.0016, 4);
      // away from the river: karst islands standing in the sea
      const isle = smoothstep((fbm3(x * 0.0009, 4, z * 0.0009, 3) - 0.4) / 0.12);
      const far = -8 + isle * (12 + rid * rid * 150 + n * 26);
      let h = lerp(far, fol.H(x, z) - 3 + (n - 0.5) * 22 * (1 - wk * 0.6) + rid * 20 * (1 - wk), wk);
      {
        const dx = x - A.x,
          dz = z - A.z,
          al = dx * dA.x + dz * dA.z,
          lat = Math.abs(-dx * dA.z + dz * dA.x),
          k = 1 - smoothstep((lat - 420) / 520);
        if (al > -6) h = Math.max(h, lerp(h, topY - 7 + (n - 0.5) * 34, k * smoothstep((al + 6) / 14) * (1 - smoothstep((al - 700) / 500))));
        else h = lerp(h, Math.min(h, footY + 5 + smoothstep((lat - 40) / 220) * 46), k * (1 - smoothstep((-al - 240) / 160)));
      }
      {
        const dx = x - Lp.x,
          dz = z - Lp.z,
          al = dx * dL.x + dz * dL.z,
          lat = Math.abs(-dx * dL.z + dz * dL.x),
          k = 1 - smoothstep((lat - 380) / 480);
        if (al < 6) h = Math.max(h, lerp(h, lipY - 7 + (n - 0.5) * 30, k * smoothstep((6 - al) / 14) * (1 - smoothstep((-al - 500) / 400))));
        else h = lerp(h, Math.min(h, basinY + 5 + smoothstep((lat - 60) / 220) * 44), k * (1 - smoothstep((al - 420) / 160)));
      }
      const nr = near(x, z);
      // (the river is 62 m from bank to bank; or, where the road is the river, as wide as the road and `bankOff` more each side)
      if (nr) {
        const BW = this.bankOff === undefined ? 31 : t.halfWidth[Math.min(N - 1, Math.max(0, Math.round(nr.u)))] + this.bankOff,
          bed = nr.y - 3.4;
        h += smoothstep((nr.d - BW - 5) / 50) * (5 + n * 12) * (1 - smoothstep((nr.d - 110) / 40));
        h = Math.min(h, nr.d < BW ? bed : bed + (nr.d - BW) * 1.5);
      }
      {
        const d = Math.hypot(x - T.x, z - T.z);
        if (d < TR - 6) h = Math.min(h, T.y - 4 + smoothstep((d - TR + 40) / 34) * 3);
      }
      return h;
    };
    if (spent()) yield;
    yield;
    this.land = yield* this._tilesSteps({
      x0: b.minX - 900,
      x1: b.maxX + 900,
      z0: b.minZ - 900,
      z1: b.maxZ + 900,
      size: 660,
      cell: 13,
      biome: 'jungle',
      height,
      clearance: 2.4,
      maxH: 320,
      steep: true,
      lift: this.landLift ? (x, z, h) => this.landLift(x, z, h) : undefined,
    });
    if (spent()) yield;
    yield;
    // the water itself
    const WATER = { a: [0.03, 0.34, 0.36], b: [0.08, 0.58, 0.52], foam: [0.78, 0.9, 0.88], speed: -11, scale: [6, 0.05], streaks: 0.26 };
    // it all runs to the sea past the Landing: with the lap from the plunge pool to the start line, against it from there up to the tarn
    {
      let cut = R.findIndex((q, i) => i && q.u < R[i - 1].u);
      if (cut < 0) cut = R.length >> 1;
      this._ribbon(R.slice(0, cut + 1), { ...WATER, half: 36 });
      this._ribbon(R.slice(cut), { ...WATER, speed: 11, half: (q) => (q.climb ? 44 : 36) });
    }
    if (spent()) yield;
    yield;
    // Skyfall from the driver's seat: the road goes up a slot in the falls, a sheet of water standing either side of it
    if (!this.oneFall)
      for (const side of [1, -1]) {
        if (spent()) yield;
        const pts = [];
        for (let u = sky.u0 - 6; u < sky.u1 + 150; u += 4) {
          if (spent(SL[0])) yield;
          const f = this.frame(u),
            k = smoothstep((Math.abs(f.t.y) - 0.12) / 0.4);
          if (k <= 0) continue;
          pts.push({
            p: f.p
              .clone()
              .addScaledVector(f.r, side * (f.hw + 4.5))
              .addScaledVector(f.n, 12 * k - 1),
            r: f.n,
            fall: 1,
            k,
          });
        }
        this._ribbon(pts, {
          a: [0.1, 0.46, 0.5],
          b: [0.3, 0.8, 0.8],
          foam: [0.9, 1, 1],
          speed: 13,
          scale: [2.4, 0.05],
          streaks: 0.42,
          alpha: 0.8,
          half: (q) => 13 * q.k,
          edge: 0.3,
        });
      }
    if (spent()) yield;
    yield;
    // …and where it goes over the Leap: along the plateau to the lip, then straight down
    {
      const last = top[top.length - 1],
        pts = top.slice();
      for (let k = 1; k <= 12; k++) {
        if (spent(SL[11])) yield;
        pts.push({
          p: new Vector3(last.p.x + dL.x * (4 + k * 0.6), last.p.y - ((lipY - basinY + 4) * k) / 12, last.p.z + dL.z * (4 + k * 0.6)),
          r: last.r,
          fall: 1,
        });
      }
      this._ribbon(pts, { ...WATER, speed: 11, half: (q) => 30 + q.fall * 12 });
    }
    if (spent()) yield;
    yield;
    // Cloud Tarn
    {
      const g = new CircleGeometry(TR - 4, 40);
      g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv,
        pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        if (spent(SL[12])) yield;
        uv.setXY(i, pos.getX(i) / (2 * (TR - 4)) + 0.5, pos.getZ(i)); // (0…1 across, metres along: `lake` below)
      }
      const m = new Mesh(
        g,
        this._flowMat({
          a: [0.04, 0.34, 0.4],
          b: [0.12, 0.6, 0.58],
          foam: [0.9, 1, 1],
          speed: 1.2,
          scale: [2 * (TR - 4), 1],
          streaks: 0.1,
          lake: 2 * (TR - 4),
        }),
      );
      m.position.copy(T);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      this.group.add(m);
    }
    if (spent()) yield;
    yield;
    yield* this._pylonsSteps('pier', { step: 24, minGap: 9, floor: 0 });
    if (spent()) yield;
    yield;
  }

  // ── 1 · Driftwood Landing ─────────────────────────────────────────────
  *_landing() {
    if (spent()) yield;

    const sc = this.sc.group('landing'),
      rng = makeRng(11);
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[13])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 12),
          z = f.p.z + f.r.z * side * (f.hw + 12);
        this._stand('riverstand', x, f.p.y - 0.4, z, Math.atan2(-f.r.x * side, -f.r.z * side));
      }
    }
    if (spent()) yield;
    yield;
    for (let u = 6; u < 170; u += 15) {
      if (spent(SL[14])) yield;
      this._prayerline(this.frame(u));
    }
    if (spent()) yield;
    this._line('lanternpost', 0, 170, 9, 2.6, { ground: false, lift: -1 });
    if (spent()) yield;
    yield;
    {
      const i = this._ri(60);
      this._afloat('sampan', i - 30, i + 30, 20, rng, { d: [40, 62], tints: SILK, face: true });
    }
    if (spent()) yield;
    const town = this._around(this.land, 0, -90, 300, 330);
    if (spent()) yield;
    yield* this._stiltSteps(town, rng, 46, 'stilthouse', { min: 8, r: 6, height: 16, slopeMax: 8, sink: 0.5, tints: SILK });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(town, rng, 30, 'pennant', { min: 8, r: 1.5, slopeMax: 9, rot: this.wind, tints: SILK });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(town, rng, 60, 'palm', { min: 6, r: 2, slopeMax: 10, sc: [0.8, 1.4] });
    if (spent()) yield;
    yield;
  }
  // ── 2 · The Rapids ────────────────────────────────────────────────────
  *_rapids() {
    if (spent()) yield;
    this.sc.group('rapids');
    if (spent()) yield;
    const rng = makeRng(21),
      f = this.feature('The Rapids'),
      i0 = this._ri(f.u0 - 30),
      i1 = this._ri(f.u1 + 60);
    if (spent()) yield;
    this._afloat('mossrock', i0, i1, 46, rng, { d: [12, 32], sc: [0.6, 1.8], sink: 0.6 });
    if (spent()) yield;
    this._afloat('fish', i0, i1, 26, rng, { d: [11, 24], sc: [0.8, 1.4], face: true });
    if (spent()) yield;
    this._afloat('log', i0, i1, 8, rng, { d: [14, 28] });
    if (spent()) yield;
    yield;
    this._hover(f.u0 + 30, 1, 30, 9);
    if (spent()) yield;
    this._hover(f.u1 - 20, -1, 30, 9);
    if (spent()) yield;
    const ox = this.feat('Oxbow', 0.5),
      reg = this._around(this.land, ox.p.x, ox.p.z, 260, 260);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 24, 'totem', { min: 8, r: 3, slopeMax: 9, sc: [1, 2.2] });
    if (spent()) yield;
    yield;
    {
      const x = ox.p.x - ox.r.x * 60,
        z = ox.p.z - ox.r.z * 60;
      for (let k = 0; k < 3; k++) {
        if (spent(SL[1])) yield;
        const a = k * 2.1,
          px = x + Math.cos(a) * 26,
          pz = z + Math.sin(a) * 26,
          y = this.groundAt(px, pz);
        if (this.occ.free(px, pz, 8, y, y + 14)) {
          this.sc.add('millhouse', px, y, pz, a);
          this.sc.add('millwheel', px, y, pz, a);
        }
      }
    }
    if (spent()) yield;
    yield;
  }
  // ── 3 · Tanglewood ────────────────────────────────────────────────────
  *_tangle() {
    if (spent()) yield;

    this.sc.group('tangle');
    if (spent()) yield;
    const rng = makeRng(31),
      f = this.feature('Mangrove Twist'),
      c = this.feat('Mangrove Twist', 0.5);
    if (spent()) yield;
    for (let u = f.u0 - 70; u < f.u1 + 70; u += 9) {
      if (spent(SL[15])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          d = 17 + rng() * 26,
          x = fr.p.x + fr.r.x * side * d * Math.sign(fr.n.y || 1),
          z = fr.p.z + fr.r.z * side * d * Math.sign(fr.n.y || 1),
          y = this.groundAt(x, z, -1e9);
        if (y < -1e8) continue;
        const s = rng.range(1.2, 2.3);
        if (this.occ.free(x, z, 9 * s, y + 6, y + 30 * s)) this.sc.add('mangrove', x, Math.max(y, 0) + 1, z, rng() * 6.283, s);
      }
    }
    if (spent()) yield;
    yield;
    const reg = this._around(this.land, c.p.x, c.p.z, 330, 260);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 120, 'mangrove', { min: 3, r: 5, height: 22, slopeMax: 12, sc: [0.8, 1.7] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 150, 'reeds', { min: 2, max: 40, r: 1.5, slopeMax: 8, sc: [1, 2.2] });
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 40, 1, 34, 10);
    if (spent()) yield;
    this._hover(f.u1 + 40, -1, 34, 10);
    if (spent()) yield;
    yield;
  }
  // ── 4 · Lily Reach ────────────────────────────────────────────────────
  *_lily() {
    const sc = this.sc.group('lily'),
      rng = makeRng(41),
      a = this.feature('Heron Bend'),
      l = this.feature('Lotus Loop'),
      i0 = this._ri(a.u1),
      i1 = this._ri(l.u1 + 110);
    if (spent()) yield;
    this._afloat('lily', i0, i1, 90, rng, { d: [13, 33], sc: [0.7, 1.9], tints: [0xff8ab8, 0xffffff, 0xff6a5a, 0xffd0e4] });
    if (spent()) yield;
    this._afloat('sampan', i0, i1, 34, rng, { d: [14, 31], tints: SILK, face: true });
    if (spent()) yield;
    this._afloat('fish', i0, i1, 16, rng, { d: [11, 22], face: true });
    if (spent()) yield;
    yield;
    for (let u = l.u0 - 90; u < l.u0 + 10; u += 16) {
      if (spent(SL[16])) yield;
      this._prayerline(this.frame(u));
    }
    if (spent()) yield;
    const c = this.feat('Lotus Loop', 0.5),
      reg = this._around(this.land, c.p.x, c.p.z, 300, 240);
    if (spent()) yield;
    yield* this._stiltSteps(reg, rng, 40, 'stilthouse', {
      min: this.frame(l.u0).p.y - 2,
      max: this.frame(l.u0).p.y + 22,
      r: 6,
      height: 16,
      slopeMax: 8,
      sink: 0.5,
      tints: SILK,
    });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 110, 'bloom', { min: 6, r: 2, slopeMax: 10, sc: [0.8, 2.4], tints: [0xff8ab8, 0xff6a5a, 0xffffff, 0xffb040] });
    if (spent()) yield;
    yield;
    this._hover(l.u0 - 30, 1, 34, 8);
    if (spent()) yield;
    this._hover(l.u1 + 20, -1, 34, 8);
    if (spent()) yield;
    this._hover(a.u0 + 40, -1, 36, 10);
    if (spent()) yield;
    yield;
  }
  // ── 5 · Skyfall ───────────────────────────────────────────────────────
  *_skyfall() {
    if (spent()) yield;

    const sc = this.sc.group('skyfall'),
      rng = makeRng(51),
      { A, dA, footY, topY } = this.cliffA,
      X = new Vector3(-dA.z, 0, dA.x);
    // lesser falls down the same cliff, either side, and the two who sit and watch
    if (spent()) yield;
    for (const k of [-1, 1]) {
      if (spent(SL[2])) yield;
      for (let j = 0; j < 5; j++) {
        if (spent(SL[3])) yield;
        const lat = k * (70 + j * 62 + rng() * 20),
          x = A.x + X.x * lat - dA.x * 3,
          z = A.z + X.z * lat - dA.z * 3,
          g = this.groundAt(x - dA.x * 14, z - dA.z * 14);
        sc.addBasis('cascade', x - dA.x * 6, g - 2, z - dA.z * 6, X, new Vector3(0, 1, 0), dA.clone().negate(), rng.range(0.7, 2.2), topY - g + 4, 1);
      }
      const gx = A.x + X.x * k * 74 - dA.x * 96,
        gz = A.z + X.z * k * 74 - dA.z * 96;
      sc.add('guardian', gx, this.groundAt(gx, gz) - 3, gz, Math.atan2(-dA.x, -dA.z) + k * 0.25, 1.9);
    }
    if (spent()) yield;
    yield;
    for (const s of [-1, 1]) {
      if (spent(SL[17])) yield;
      for (const t of [0.0, 1]) {
        if (spent()) yield;
        const f = this.feature('Skyfall'),
          fr = this.frame(t ? f.u1 + 175 : f.u0 - 80);
        const x = fr.p.x + fr.r.x * s * 44,
          z = fr.p.z + fr.r.z * s * 44;
        if (this.occ.free(x, z, 20, fr.p.y - 10, fr.p.y + 12)) this._stand('raftstand', x, fr.p.y + 8, z, Math.atan2(-fr.r.x * s, -fr.r.z * s));
      }
    }
    if (spent()) yield;
    const reg = this._around(this.land, A.x - dA.x * 200, A.z - dA.z * 200, 360, 260);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 60, 'kapok', { min: 8, r: 6, height: 40, slopeMax: 12, sc: [0.8, 1.5] });
    if (spent()) yield;
    yield;
  }
  // ── 6 · Cloud Tarn ────────────────────────────────────────────────────
  *_tarn() {
    if (spent()) yield;
    const sc = this.sc.group('tarn'),
      rng = makeRng(61),
      T = this.tarn,
      R = this.tarnR;
    // an island temple in the middle, lilies round it, and a shore of pagodas beyond the road
    if (spent()) yield;
    sc.add('pagoda', T.x, T.y - 1, T.z, 0.4, 1.5);
    if (spent()) yield;
    for (let i = 0; i < 60; i++) {
      if (spent(SL[4])) yield;
      const a = rng() * 6.283,
        d = rng.range(28, R - 26),
        x = T.x + Math.cos(a) * d,
        z = T.z + Math.sin(a) * d;
      if (this.occ.free(x, z, 7, T.y - 1, T.y + 6))
        sc.add(i % 5 ? 'lily' : 'sampan', x, T.y, z, a, rng.range(0.8, 1.8), rng.pick([0xff8ab8, 0xffffff, 0xffd0e4, 0xf2a020]));
    }
    if (spent()) yield;
    yield;
    const reg = this._around(this.land, T.x, T.z, R + 260);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 16, 'pagoda', {
      min: T.y - 2,
      r: 11,
      height: 44,
      slopeMax: 8,
      flat: 2.6,
      sc: [0.6, 1.1],
      where: (x, z) => Math.hypot(x - T.x, z - T.z) > R + 30,
    });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 70, 'pennant', { min: T.y - 2, r: 1.5, slopeMax: 9, rot: this.wind, tints: SILK, sc: [1, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 90, 'bloom', { min: T.y - 2, r: 2, slopeMax: 10, sc: [0.8, 2], tints: [0xffffff, 0xff8ab8, 0xffd0e4] });
    if (spent()) yield;
    yield;
    const f = this.feature('Cloud Tarn');
    if (spent()) yield;
    for (const t of [0.15, 0.5, 0.85]) {
      if (spent(SL[18])) yield;
      this._hover(f.u0 + (f.u1 - f.u0) * t, 1, 34, 10);
    }
    if (spent()) yield;
    yield;
  }
  // ── 7 · the Log Flume ─────────────────────────────────────────────────
  *_flume() {
    if (spent()) yield;
    const sc = this.sc.group('flume'),
      rng = makeRng(71),
      f = this.feature('Log Flume');
    // the flume stands on timber: trestles wherever it is clear of the ground
    // (TOPGAP, RAP-13 seen on the GPU from beside the flume at s 4664: the trestles' caps stopped 15.5 m under the road, and the flume's
    //  floor is the road with its underside a metre under it: every trestle stood clear of what it was meant to carry, a gap of
    //  fourteen metres under the channel. The cap is let into the underside now)
    const TOPGAP = 0.9;
    if (spent()) yield;
    for (let u = f.u0 - 90; u < f.u0 + 420; u += 9) {
      if (spent(SL[5])) yield;
      const fr = this.frame(u);
      // (stood on the land AS DRAWN, at the lowest of its four feet: the computed height dips into the river's trench between
      //  the drawn corners, and the bury audit of 12 December found one tower's foot story 42 m inside the bank it rose out of)
      let g = this.groundAt(fr.p.x, fr.p.z);
      {
        const n0 = Math.max(1, Math.round((fr.p.y - TOPGAP - g) / 36)),
          W = 1.5 / Math.pow(1 - TBAT, n0 - 1);
        let lo = Infinity;
        for (const k of [-6.1, -2, 2, 6.1]) lo = Math.min(lo, this.meshGround(fr.p.x + fr.r.x * k * W, fr.p.z + fr.r.z * k * W, -1e9));
        if (lo < Infinity) g = lo; // (the lowest foot, whichever way the computed height errs: above it, the downhill feet hung in the air)
      }
      const gap = fr.p.y - TOPGAP - g;
      if (gap > 3 && gap < 260 && this.occ.roadAbove(fr.p.x, fr.p.z, 8) > fr.p.y - 9) {
        // (in stories of about thirty-six metres, each standing on the one below and TBAT narrower than it: the top one as
        //  wide as the flume needs, 1.5)
        const n = Math.max(1, Math.round(gap / 36)),
          h = gap / n,
          ry = Math.atan2(fr.t.x, fr.t.z);
        for (let k = 0; k < n; k++) sc.add(k ? 'trestlestory' : 'trestle', fr.p.x, g + k * h, fr.p.z, ry, 1.5 / Math.pow(1 - TBAT, n - 1 - k), null, h);
      }
    }
    if (spent()) yield;
    yield;
    const c = this.frame(f.u0 + 160),
      reg = this._around(this.land, c.p.x, c.p.z, 380, 380);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 90, 'kapok', { min: 30, r: 6, height: 40, slopeMax: 14, sc: [0.8, 1.6] });
    if (spent()) yield;
    yield;
    {
      // (hauled out by the flume to be sawn: on skids, on level ground. The rafts that were strewn here are strewn as before with
      //  nothing put down, so that `rng` is left as it always was for everything after; the piles have a sequence of their own.)
      const add = this.sc.add;
      this.sc.add = () => undefined;
      try {
        yield* this._strewSteps(reg, rng, 40, 'log', { min: 30, r: 5, slopeMax: 8, sc: [0.8, 1.3] });
      } finally {
        this.sc.add = add;
      }
      yield* this._strewSteps(reg, makeRng(4243), 12, 'logpile', { min: 30, r: 6, slopeMax: 2.5, sink: 0.08, sc: [0.8, 1.3] });
    }
    if (spent()) yield;
    yield;
    this._hover(f.u0 + 60, 1, 36, 12);
    if (spent()) yield;
    this._hover(f.u0 + 260, -1, 36, 12);
    if (spent()) yield;
    yield;
  }
  // ── 8 · the Leap ──────────────────────────────────────────────────────
  *_leap() {
    if (spent()) yield;

    const sc = this.sc.group('leap'),
      rng = makeRng(81),
      L = this.lip,
      dL = new Vector3(L.t.x, 0, L.t.z).normalize(),
      X = new Vector3(-dL.z, 0, dL.x);
    if (spent()) yield;
    for (const k of [-1, 1]) {
      if (spent(SL[19])) yield;
      for (let j = 0; j < 4; j++) {
        if (spent()) yield;
        const lat = k * (64 + j * 58 + rng() * 20),
          x = L.p.x + X.x * lat + dL.x * 10,
          z = L.p.z + X.z * lat + dL.z * 10,
          g = this.groundAt(x + dL.x * 16, z + dL.z * 16);
        sc.addBasis('cascade', x, g - 2, z, X, new Vector3(0, 1, 0), dL, rng.range(0.7, 2), L.p.y - g + 2, 1);
      }
    }
    if (spent()) yield;
    yield;
    const land = this.frame(this.feature('The Leap').u1 + 60);
    if (spent()) yield;
    for (const s of [1, -1]) {
      if (spent(SL[6])) yield;
      const x = land.p.x + land.r.x * s * 62,
        z = land.p.z + land.r.z * s * 62;
      if (this.occ.free(x, z, 24, this.basinY - 2, this.basinY + 22))
        this._stand('riverstand', x, this.basinY + 1, z, Math.atan2(-land.r.x * s, -land.r.z * s));
    }
    if (spent()) yield;
    const i0 = this._ri(this.feature('The Leap').u1 + 60),
      i1 = i0 + 40;
    if (spent()) yield;
    this._afloat('lily', i0, i1, 20, rng, { d: [14, 34], sc: [0.8, 1.6], tints: [0xff8ab8, 0xffffff] });
    if (spent()) yield;
    this._afloat('fish', i0, i1, 12, rng, { d: [12, 26], face: true });
    if (spent()) yield;
    yield;
  }
  // ── 10 · Stepping Stones ──────────────────────────────────────────────
  *_stones() {
    if (spent()) yield;

    const sc = this.sc.group('stones'),
      rng = makeRng(101),
      f = this.feature('Stepping Stones'),
      i0 = this._ri(f.u0 - 40),
      i1 = this._ri(f.u1 + 120);
    if (spent()) yield;
    this._afloat('mossrock', i0, i1, 40, rng, { d: [13, 34], sc: [1.2, 3.4], sink: 1 });
    if (spent()) yield;
    this._afloat('lily', i0, i1, 30, rng, { d: [13, 32], sc: [0.7, 1.5], tints: [0xff8ab8, 0xffffff] });
    if (spent()) yield;
    this._afloat('fish', i0, i1, 18, rng, { d: [11, 24], face: true });
    if (spent()) yield;
    for (let u = f.u0; u < f.u1 + 40; u += 26) {
      if (spent(SL[20])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        const fr = this.frame(u),
          d = fr.hw + 28 + rng() * 14,
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          y = this.groundAt(x, z);
        if (this.occ.free(x, z, 5, y, y + 22)) sc.add('totem', x, y - 1, z, Math.atan2(-fr.r.x * side, -fr.r.z * side), rng.range(2, 3.4));
      }
    }
    if (spent()) yield;
    yield;
    this._hover(f.u0 + 60, 1, 30, 9);
    if (spent()) yield;
    this._hover(f.u1 - 20, -1, 30, 9);
    if (spent()) yield;
    yield;
  }
  // ── everywhere else: jungle ───────────────────────────────────────────
  *_jungle() {
    this.sc.group('jungle');
    if (spent()) yield;
    const rng = makeRng(111),
      L = this.land;
    if (spent()) yield;
    yield* this._strewSteps(L, rng, 560, 'kapok', { min: 6, r: 6, height: 40, slopeMax: 13, sc: [0.7, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 1000, 'palm', { min: 4, r: 2, slopeMax: 11, sc: [0.8, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 1800, 'fern', { min: 4, r: 1.5, slopeMax: 14, sc: [0.9, 2.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 360, 'bloom', { min: 4, r: 2, slopeMax: 10, sc: [0.7, 1.8], tints: [0xff8ab8, 0xff6a5a, 0xffffff, 0xffb040] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(L, rng, 400, 'mossrock', { min: 3, r: 3, slopeMax: 30, sc: [0.8, 3] });
    if (spent()) yield;
    yield;
    yield* this._karstSteps(L, rng, 44, 'karst', { min: 10, r: 24, height: 120, slopeMax: 40, sc: [0.6, 1.5], sink: 8 });
    if (spent()) yield;
    yield;
    // lanterns and fishers along the whole river
    this._afloat('sampan', 0, this.river.length - 1, 40, rng, { d: [15, 30], tints: SILK, face: true });
    if (spent()) yield;
    this._afloat('log', 0, this.river.length - 1, 30, rng, { d: [14, 30] });
    if (spent()) yield;
    this._afloat('reeds', 0, this.river.length - 1, 260, rng, { d: [27, 36], sc: [1, 2.4] });
    if (spent()) yield;
    yield;
  }
  *_horizon() {
    if (spent()) yield;
    const sc = this.sc.group('horizon'),
      rng = makeRng(121),
      b = this.track.bounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    if (spent()) yield;
    for (let i = 0; i < 70; i++) {
      if (spent(SL[7])) yield;
      const a = rng() * 6.283,
        r = rng.range(2100, 6500),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (this.groundAt(x, z, -9) < 0) sc.add('karsthz', x, -6, z, a, rng.range(1.6, 5), null, rng.range(1.4, 4.4)); // (never nearer than two kilometres: the same tower in fewer corners)
    }
    if (spent()) yield;
    yield;
  }

  *skyLife() {
    // petals coming down, spray going up
    if (spent()) yield;
    this._weather({ count: 900, box: 190, color: [1.0, 0.56, 0.72], size: 0.42, vel: [1.5, -2.4, 0.8], sway: 4, seed: 4 });
    // mist wherever water lands: the foot of Skyfall, the plunge pool under the Leap, the Veil
    if (spent()) yield;
    const { A, dA, footY } = this.cliffA,
      X = new Vector3(-dA.z, 0, dA.x),
      mist = [];
    if (spent()) yield;
    for (let k = -5; k <= 5; k++) {
      if (spent(SL[21])) yield;
      mist.push(new Vector3(A.x + X.x * k * 16 - dA.x * 14, footY + 2, A.z + X.z * k * 16 - dA.z * 14));
    }
    if (spent()) yield;
    {
      const L = this.lip,
        dL = new Vector3(L.t.x, 0, L.t.z).normalize(),
        Y = new Vector3(-dL.z, 0, dL.x);
      for (let k = -4; k <= 4; k++) {
        if (spent(SL[22])) yield;
        mist.push(new Vector3(L.p.x + Y.x * k * 14 + dL.x * 22, this.basinY + 2, L.p.z + Y.z * k * 14 + dL.z * 22));
      }
    }
    if (spent()) yield;
    {
      const f = this.feature('Veil Wall');
      for (let u = f.u0; u < f.u1; u += 16) {
        if (spent(SL[8])) yield;
        const fr = this.frame(u);
        mist.push(new Vector3(fr.p.x + fr.n.x * 11, fr.p.y - 26, fr.p.z + fr.n.z * 11));
      }
    }
    if (spent()) yield;
    this._smoke(mist, { per: 7, color: [0.92, 1.0, 1.0], rise: 44, spread: 12, size: 26, life: 7, wind: [2, 1], alpha: 0.3, grow: 2.2, range: 1500, seed: 3 });
    if (spent()) yield;
    this._smoke([...this._emitters('cascade', [0, 0.02, 1])], {
      per: 4,
      color: [0.92, 1, 1],
      rise: 20,
      spread: 6,
      size: 15,
      life: 6,
      wind: [1, 1],
      alpha: 0.26,
      grow: 2,
      seed: 5,
    });
    if (spent()) yield;
    this._smoke(this._emitters('stilthouse', [0, 15.5, 0]), {
      per: 2,
      color: [0.9, 0.9, 0.86],
      rise: 13,
      spread: 2,
      size: 4,
      life: 6,
      wind: [2, 1],
      alpha: 0.3,
      seed: 7,
    });
    // macaws in pairs along the river, dragonflies low over the water. (THE REVIEW OF 11 DECEMBER, part 6: they flew at a height
    // taken from the road, and beside a road in a gorge that was inside the hillside, through the crowns of the big trees and
    // into the stands. Each now keeps a height worked out once along its whole round from what is under it (`airPlan`): it
    // rises ahead of a hill or a tree and comes down after it, and the four speeds of macaw fly at four heights, so that the
    // quick ones overtake the slow ones over their heads and not through them.)
    if (spent()) yield;
    const t = this.track,
      air = yield* airPlan(this),
      lap = t.count * t.ds;
    // THE MACAWS, rebuilt (A3, 16 December: they were balls and boxes with two flat boards for wings flapping on one sine): the
    // scarlet macaw with jointed wings (props/flyers.js), flying as the pair in the reference flies, side by side, the beats
    // nearly together and drifting in and out of step. Six pairs. Each bird keeps the path worked out for it before (the same
    // four speeds and heights), its mate a wing's length and a half further out and a little behind. They lean into the
    // bends, nose up as they climb, and glide (wings held out, a little bowed) where the path comes down and now and then.
    const MAC = new Flock(this, macawGeo(), 'macaw', 12),
      birds = [];
    for (let i = 0; i < 12; i++) {
      if (spent(SL[9])) yield;
      const pr = i >> 1,
        mate = i & 1,
        sp = 0.012 + (pr % 4) * 0.004,
        scl = (1.5 + (pr % 3) * 0.4) * (mate ? 0.95 : 1),
        span = 10.2 * scl,
        lift = 20 + (pr % 4) * 18 + mate * 2.5,
        off = (pr % 2 ? 1 : -1) * (24 + (pr % 3) * 14 + mate * span * 1.25),
        ph = pr * 0.166 - (mate * 0.7 * span) / lap,
        reach = 5.6 * scl + 2, // (half the span, and what the beat lifts it by)
        at = (f) => {
          const wl = Math.abs(f.r.y) * (Math.abs(off) + 30);
          return [f.p.x + f.r.x * off + f.n.x * wl, f.p.z + f.r.z * off + f.n.z * wl];
        };
      const n = Math.max(64, Math.round(t.count / 3)),
        H = new Float32Array(n),
        // (ITS ROUND, WORKED OUT ONCE: where it is over the ground and which way it heads, at the same corners as its heights.)
        X = new Float32Array(n),
        Z = new Float32Array(n),
        TX = new Float32Array(n),
        TZ = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        if (j % 64 === 63 && spent()) yield;
        const f = this.frame((j / n) * t.count),
          [x, z] = at(f);
        H[j] = Math.max(f.p.y, this.groundAt(f.p.x, f.p.z), air.top(x, z, reach) + reach * 0.75 + 4) + lift;
        X[j] = x;
        Z[j] = z;
        TX[j] = f.t.x;
        TZ[j] = f.t.z;
      }
      easeRing(H, (t.count * t.ds) / n, 0.35);
      // (a beat scales as the root of the size: about 1.2 a second for these; a mate a shade off its partner's, so the two drift)
      birds.push({
        X,
        Z,
        H,
        TX,
        TZ,
        sp,
        ph,
        scl,
        f: 1.25 * Math.sqrt(1.5 / scl) * (mate ? 1.035 : 1),
        phase: pr * 1.9 + mate * 0.5,
        glide: 0,
        roll: 0,
        w: 0,
        vy: 0,
        yaw: null,
        y: null,
        seed: i * 1.37,
      });
    }
    let macT = null;
    this.movers.push({
      grp: MAC.mesh,
      fn: (o, time) => {
        const dt = macT === null ? 0 : Math.min(0.1, Math.max(0, time - macT));
        macT = time;
        birds.forEach((B, i) => {
          const q = (((time * B.sp + B.ph) % 1) + 1) % 1,
            x = ringAt(B.X, q),
            z = ringAt(B.Z, q),
            h = ringAt(B.H, q) + Math.sin(time * 0.5 + B.seed) * 2,
            yaw = Math.atan2(ringAt(B.TX, q), ringAt(B.TZ, q)),
            v = B.sp * lap;
          if (B.yaw !== null && dt > 0) {
            let dy = yaw - B.yaw;
            dy -= Math.round(dy / 6.2832) * 6.2832;
            B.w += (dy / dt - B.w) * Math.min(1, dt * 3);
            B.vy += ((h - B.y) / dt - B.vy) * Math.min(1, dt * 2);
          }
          B.yaw = yaw;
          B.y = h;
          // flap or glide: glides on the way down, and now and then on the level; never while climbing
          const want = B.vy < -2.5 || (Math.sin(time * 0.11 + B.seed) > 0.8 && B.vy < 1) ? 1 : 0;
          B.glide += (want - B.glide) * Math.min(1, dt * 1.4);
          const amp = 0.82 + 0.18 * Math.min(1, Math.max(0, B.vy / 4));
          B.phase += dt * 6.2832 * B.f * (1 - 0.95 * B.glide);
          // leaning into the bend as a bird of its speed must (tan roll = v w / g), no more than forty degrees
          const rollWant = Math.max(-0.7, Math.min(0.7, -Math.atan((v * B.w) / 9.81) * 0.5)) + 0.04 * Math.sin(time * 0.6 + B.seed);
          B.roll += (rollWant - B.roll) * Math.min(1, dt * 2.5);
          const fl = 1 - B.glide,
            heave = -0.14 * B.scl * Math.sin(B.phase) * fl * amp,
            pitch = Math.atan2(B.vy, v) * 0.8 + 0.04 * Math.cos(B.phase) * fl;
          MAC.set(i, x, h + heave, z, yaw, pitch, B.roll, B.scl, B.phase, B.glide, B.roll * 0.35, amp);
        });
        MAC.commit();
      },
    });
    if (spent()) yield;
    // THE DRAGONFLIES (A3; their flight from footage, A8: issues/reports/a8-wings.md): four wings in two pairs (props/flyers.js);
    // each keeps to its stretch of the margin as an emperor dragonfly patrols: it HANGS in the air, wings counter-stroking, body
    // pitched up and still, snapping its heading round to look; turns to face where it will go and ROLLS into the move (the
    // NYT interception: the body is rolled first, then the dash); DARTS, nose down, the hind wings leading; on a long dart sets
    // its wings flat and GLIDES a moment; then flares nose-up and stops dead in the next hover.
    const DRG = new Flock(this, dragonflyGeo(), ['dragonfly', 'dragonwing'], 10, { dragonwing: 0.38 }),
      flies = [];
    for (let i = 0; i < 10; i++) {
      if (spent(SL[10])) yield;
      // (over the bank, never over the road, where the road is the river; and over the bank as it is. It climbs from the water,
      //  and a dragonfly circling twenty metres out from the edge went into it, or into the stands. Each beats up and down a
      //  stretch of the margin, the long way of it along the water, at the height of its own wings over what is there: and of
      //  the stretches near its own, it takes the one where that keeps it lowest, as a dragonfly keeps to the water.)
      const R = 9 + (i % 4) * 4,
        y0 = 4 + (i % 3) * 2,
        ph = i * 1.3,
        n = 48,
        RL = this.river.length,
        k0 = Math.floor(((i + 0.5) / 10) * (RL - 1)),
        step = Math.max(1, Math.round(RL / 60));
      let best = null;
      for (const dk of [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6]) {
        const q = this.river[Math.min(RL - 1, Math.max(0, k0 + dk * step))],
          s0 = q.far || (i % 2 ? 1 : -1),
          hw = this.bankOff === undefined || q.u === undefined ? 14 : t.halfWidth[Math.min(t.count - 1, Math.round(q.u))],
          l = Math.hypot(q.r.x, q.r.z) || 1,
          rx = q.r.x / l,
          rz = q.r.z / l;
        for (const side of [s0, -s0])
          for (const [lat, RW] of [
            [hw + R * 0.5 + 5 + (q.wide || 0), R * 0.5],
            [hw + 3.5 + (q.wide || 0), 1.5],
          ]) {
            const cx = q.p.x + rx * side * lat,
              cz = q.p.z + rz * side * lat,
              y = q.p.y + y0,
              pos = (a) => [cx - rz * Math.cos(a) * R + rx * Math.sin(a * 2) * RW, cz + rx * Math.cos(a) * R + rz * Math.sin(a * 2) * RW],
              H = new Float32Array(n);
            let hi = -1e9;
            for (let j = 0; j < n; j++) {
              const [x, z] = pos((j / n) * 6.2832);
              H[j] = Math.max(y, air.top(x, z, 7.5) + 5.5);
            }
            easeRing(H, (R * 4.4) / n, 0.6);
            for (let j = 0; j < n; j++) hi = Math.max(hi, H[j] - y);
            if (!best || hi < best.hi) best = { hi, H, pos, rx, rz, RW };
          }
        if (best.hi < 2.5) break;
      }
      if (best.hi > 12) continue; // (nowhere near its stretch of river is low enough for one: then there is none there)
      const { H, pos, rx, rz, RW } = best;
      flies.push({ H, pos, rx, rz, RW, R, ph, yaw: null, phase: i * 2.3, D: 1.5 + (i % 4) * 0.35, seed: i * 2.11 });
    }
    let drT = null;
    // where one is at time tt (its own clock): hovering at a place on its stretch, or darting to the next
    const where = (Fl, tt, out) => {
      const { H, pos, D } = Fl,
        k = Math.floor(tt / D),
        u = tt / D - k,
        dart = Math.min(1, Math.max(0, (u - 0.62) / 0.38)),
        e = dart * dart * dart * (dart * (dart * 6 - 15) + 10), // (smootherstep: off fast, stopping dead)
        step = 0.8 + 0.5 * Math.sin(k * 1.7 + Fl.seed),
        a = Fl.ph + (k * 0.95 + e * step) * 1.1,
        [x, z] = pos(a),
        hover = 1 - Math.sin(dart * Math.PI);
      out.x = x + hover * 0.35 * Math.sin(tt * 0.7 + Fl.seed * 3);
      out.z = z + hover * 0.35 * Math.cos(tt * 0.55 + Fl.seed);
      out.y = ringAt(H, a / 6.2832) + Math.sin(tt * 1.3 + Fl.seed) * 0.4 * hover + 0.6 * (1 - hover);
      out.k = k;
      out.u = u;
      out.dart = dart;
      out.step = step;
      return out;
    };
    const W0 = {},
      W1 = {},
      W2 = {};
    this.movers.push({
      grp: DRG.mesh,
      fn: (o, time) => {
        const dt = drT === null ? 0 : Math.min(0.1, Math.max(0, time - drT));
        drT = time;
        flies.forEach((Fl, i) => {
          const tt = time + Fl.seed,
            h = 0.04,
            P = where(Fl, tt, W0),
            Pa = where(Fl, tt - h, W1),
            Pb = where(Fl, tt + h, W2),
            vx = (Pb.x - Pa.x) / (2 * h),
            vz = (Pb.z - Pa.z) / (2 * h),
            ax = (Pb.x - 2 * P.x + Pa.x) / (h * h),
            az = (Pb.z - 2 * P.z + Pa.z) / (h * h),
            v = Math.hypot(vx, vz),
            moving = Math.min(1, v / 14),
            { pos } = Fl;
          // its heading: hovering, it snaps round in small steps to look about, and before a dart turns to face the next place;
          // darting, it faces its way
          const an = Fl.ph + ((P.k + 1) * 0.95 + 0) * 1.1,
            [nx, nz] = pos(an),
            look = (P.u < 0.5 ? 0.3 : 0) * Math.sin(Math.floor(tt * 2.2) * 2.4 + Fl.seed * 5),
            face = Math.atan2(nx - P.x, nz - P.z) + look,
            want = moving > 0.3 ? Math.atan2(vx, vz) : face;
          if (Fl.yaw === null) Fl.yaw = want;
          let dy = want - Fl.yaw;
          dy -= Math.round(dy / 6.2832) * 6.2832;
          Fl.yaw += dy * Math.min(1, dt * 11);
          // its roll and pitch from how it is being thrown about: rolled into the turn (the lift tilted toward where it goes),
          // nose down to speed off and up to brake; pitched up hovering
          const fx = Math.sin(Fl.yaw),
            fz = Math.cos(Fl.yaw),
            aFwd = ax * fx + az * fz,
            aLeft = ax * fz - az * fx,
            roll = -Math.max(-1.0, Math.min(1.0, Math.atan2(aLeft, 60) * 1.6 + dy * 0.8 * (1 - moving))), // (+: its left wing up)
            pitch = Math.max(-0.45, Math.min(0.55, 0.3 * (1 - moving) - 0.12 * moving - aFwd / 260));
          // the wings: counter-stroking hovering, the hind pair a quarter beat ahead darting; a long dart has a glide in it
          const glide = P.step > 1.05 ? Math.max(0, 1 - Math.abs(P.dart - 0.55) / 0.14) : 0,
            amp = 1 - 0.9 * Math.min(1, glide * 1.6);
          Fl.phase += dt * 6.2832 * (5.2 + 0.6 * (1 - moving));
          // (eased a little: the heading it wants jumps when it sets off, and the roll followed it in a twitch)
          if (Fl.roll === undefined) ((Fl.roll = roll), (Fl.pitch = pitch));
          Fl.roll += (roll - Fl.roll) * Math.min(1, dt * 12);
          Fl.pitch += (pitch - Fl.pitch) * Math.min(1, dt * 12);
          DRG.set(i, P.x, P.y, P.z, Fl.yaw, Fl.pitch, Fl.roll, 1.05, Fl.phase, 1 - moving, 0.12 * (1 - moving) - 0.05 * moving, amp);
        });
        DRG.commit();
      },
    });
  }
}

/**
 * What a world grown from this one starts from (sky, ground, road paint, districts). This file is NOT a world itself: the circuit it was
 * written for is gone, and it lives on as the base of the world that imports it.
 */
// ── The Outlands: the same four worlds, a long way from the grandstands of the first cup ──
// Halcyon, inland — the Jade River after the rains. Emerald, jade water, teak, coral blossom.
export const MONSOON = {
  sky: 'monsoon',
  ground: 'ocean',
  sea: { height: 1.45, white: 0.78 }, // (the monsoon's sea: high and breaking: render/Ocean.js)
  floor: 1.5,
  look: {
    asphalt: '#566660',
    wear: '20,34,30',
    kerb: ['#fff4d8', '#ff6a5a'],
    edge: '#fff8e4',
    dash: '#ffe9b8',
    centre: '#3fe0b0',
    shell: 0xd9c9a0,
    shellRough: 0.6,
    shellMetal: 0.05,
    cream: [0.84, 0.76, 0.56],
    dark: [0.2, 0.12, 0.07],
    accent: [1.0, 0.36, 0.28],
    belly: [0.42, 0.28, 0.16],
    glass: 0xb8ffe6,
    gate: 0x4a2e1c,
    ice: 0xffffff,
    glow: { base: [0.4, 3.0, 2.0], magnet: [3.2, 1.0, 1.7], launch: [3.4, 2.2, 0.4], pad: [3.2, 1.0, 1.7], white: [2.6, 2.6, 2.2] },
  },
  Scenery: MonsoonScenery,
  districts: [
    { id: 'landing', name: 'Driftwood Landing', blurb: 'Every boat on the Jade River ties up here. Today none of them are leaving.', anchor: null, lead: 0 },
    { id: 'rapids', name: 'The Rapids', blurb: 'White water, taken upstream. The fish think you are showing off.', anchor: 'The Rapids', lead: 60 },
    { id: 'tangle', name: 'Tanglewood', blurb: 'Mangroves older than the town. Twice round, through the roots.', anchor: 'Mangrove Twist', lead: 150 },
    { id: 'lily', name: 'Lily Reach', blurb: 'A floating market, on pads the size of barns.', anchor: 'Heron Bend', lead: 40 },
    { id: 'skyfall', name: 'Skyfall', blurb: 'The river comes down here. You are going up.', anchor: 'Skyfall', lead: 260 },
    { id: 'tarn', name: 'Cloud Tarn', blurb: 'A lake on top of the world, and the monks who keep it.', anchor: 'Cloud Tarn', lead: 60 },
    { id: 'flume', name: 'The Log Flume', blurb: 'The loggers send timber down this. Today, you.', anchor: 'Log Flume', lead: 170 },
    { id: 'leap', name: 'The Leap', blurb: 'Three seconds of nothing, then the plunge pool.', anchor: 'The Leap', lead: 300 },
    { id: 'veil', name: 'The Veil', blurb: 'Sideways along the cliff, behind the water.', anchor: 'Veil Wall', lead: 170 },
    { id: 'stones', name: 'Stepping Stones', blurb: 'Giants put these here. Nobody has asked them to move.', anchor: 'Stepping Stones', lead: 130 },
  ],
  labels: [
    'Charting the river',
    'Filling the river',
    'Mooring at Driftwood Landing',
    'Stirring the Rapids',
    'Growing Tanglewood',
    'Opening the market',
    'Turning on Skyfall',
    'Filling Cloud Tarn',
    'Building the flume',
    'Measuring the Leap',
    'Drawing the Veil',
    'Placing stones',
    'Planting jungle',
    'Raising the karst',
    'Filling the stands',
    'Releasing the macaws',
  ],
  ui: ['#3fe0b0', '#ff7f6a'],
  music: { root: 5, tempo: 1.02 },
};
