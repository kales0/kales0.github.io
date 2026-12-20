// Collects prop placements and turns them into instanced batches: one draw call per
// (district, prop). Each batch gets a bounding sphere so whole districts cull together.
import { heavyBatch, wantsFar } from './PropDef.js';
import { spent, slots } from '../core/Slice.js';
import { kindOf, declashSteps as declashCore } from './Declash.js';
import { awaitJob, jobsMode } from '../core/Jobs.js';
import { decalMesh } from '../render/DecalTex.js';
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix3,
  Matrix4,
  Mesh,
  Quaternion,
  Euler,
  Vector3,
  Sphere,
} from 'three';

const SL = slots(12);
const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 : 0);
/**
 * WHAT ONE DRAW COSTS, IN TRIANGLES, on the owner's card (RTX 3080 Ti, High, Rapids start line, 13 December, `time(40)` ten times
 * each way with the camera held): 2990 more draws of a 48-triangle shape, +8.21 ms a frame (2.75 microseconds a draw); 15.0
 * million more triangles in one draw, +5.16 ms (0.34 ms a million). A draw is worth about 8000 triangles.
 */
const EXCHANGE = 8000; // (one count for each loop below that asks whether its time is up: core/Slice.js)
/** Squares are made coarser until they hold this many triangles each on average (see `buildSteps`). */
const COARSE = 3 * EXCHANGE,
  COARSE_CAP = 4 * EXCHANGE;
const COARSE_OFF = typeof location !== 'undefined' && /[#&]coarse=0\b/.test(location.hash || '');
const MERGE_OFF = typeof location !== 'undefined' && /[#&]merge=0\b/.test(location.hash || '');
const COARSE_CASTLO_OFF = typeof location !== 'undefined' && /[#&]coarse=1\b/.test(location.hash || '');
/** A square's swap distance from the size of the biggest thing in it and the number of copies in its batch (see `buildSteps`). */
const lodAtOf = (size, total) => (size > 30 && total <= 40 ? Math.min(900, Math.max(350, size * 9)) : Math.min(350, Math.max(120, size * 6)));

const m = new Matrix4(),
  q = new Quaternion(),
  e = new Euler(),
  p = new Vector3(),
  s = new Vector3(),
  c = new Color();

const EMPTY = new Float64Array(0);
const M0 = new Matrix4(),
  B0 = new Box3(),
  S0 = new Sphere();
/**
 * An instanced mesh's bounding sphere and box: what three's own `computeBoundingSphere()` and `computeBoundingBox()` do, call
 * for call (so the same to the bit), as a build step.
 */
function* instanceBoundsSteps(im) {
  const g = im.geometry,
    n = im.count;
  if (im.boundingSphere === null) im.boundingSphere = new Sphere();
  if (g.boundingSphere === null) g.computeBoundingSphere();
  im.boundingSphere.makeEmpty();
  for (let i = 0; i < n; i++) {
    if (spent(SL[10])) yield;
    im.getMatrixAt(i, M0);
    S0.copy(g.boundingSphere).applyMatrix4(M0);
    im.boundingSphere.union(S0);
  }
  if (spent()) yield;
  if (im.boundingBox === null) im.boundingBox = new Box3();
  if (g.boundingBox === null) g.computeBoundingBox();
  im.boundingBox.makeEmpty();
  for (let i = 0; i < n; i++) {
    if (spent(SL[11])) yield;
    im.getMatrixAt(i, M0);
    B0.copy(g.boundingBox).applyMatrix4(M0);
    im.boundingBox.union(B0);
  }
}

/**
 * EACH COPY IN ITS OWN SHAPE. A square's copies are kept in two lists that share nothing: the near shape draws the first `k` of
 * its own list, the far shape the first `k` of its own, and a copy that crosses its swap distance is moved from the front of one
 * list to the front of the other by swapping it with the copy at the boundary (two copies' matrices and tints written, never the
 * whole list). `slot[i]`: where copy i stands in the list; `who[s]`: which copy stands at s. Only the slots that changed are sent
 * to the card (update ranges); after eight of them it sends the whole list at once.
 */
function permOf(attr, col, n, k) {
  const slot = new Int32Array(n),
    who = new Int32Array(n);
  for (let i = 0; i < n; i++) slot[i] = who[i] = i;
  return { attr, col, a: attr.array, c: col ? col.array : null, slot, who, k, lo: n, hi: -1 };
}
function permSwap(P, s1, s2) {
  if (s1 === s2) return;
  const a = P.a,
    o1 = s1 * 16,
    o2 = s2 * 16;
  for (let e = 0; e < 16; e++) {
    const t = a[o1 + e];
    a[o1 + e] = a[o2 + e];
    a[o2 + e] = t;
  }
  const c = P.c;
  if (c)
    for (let e = 0; e < 3; e++) {
      const t = c[s1 * 3 + e];
      c[s1 * 3 + e] = c[s2 * 3 + e];
      c[s2 * 3 + e] = t;
    }
  const i1 = P.who[s1],
    i2 = P.who[s2];
  P.who[s1] = i2;
  P.who[s2] = i1;
  P.slot[i2] = s1;
  P.slot[i1] = s2;
  if (s1 < P.lo) P.lo = s1;
  if (s2 < P.lo) P.lo = s2;
  if (s1 > P.hi) P.hi = s1;
  if (s2 > P.hi) P.hi = s2;
}
const permAdd = (P, i) => permSwap(P, P.slot[i], P.k++);
const permRem = (P, i) => permSwap(P, P.slot[i], --P.k);
function permSend(P) {
  if (P.hi < 0) return;
  for (const [at, w] of [
    [P.attr, 16],
    [P.col, 3],
  ]) {
    if (!at) continue;
    // (a list not drawn for a while gathers ranges: past eight, the whole list goes, which is what no ranges at all means)
    if (at.updateRanges.length >= 8) at.clearUpdateRanges();
    else at.addUpdateRange(P.lo * w, (P.hi - P.lo + 1) * w);
    at.needsUpdate = true;
  }
  P.lo = P.slot.length;
  P.hi = -1;
}

/**
 * The squares of a batch made coarser (see `buildSteps`): twice as wide, and again, while they hold fewer than COARSE triangles
 * on average, never so wide that one square holds more than COARSE_CAP (a square partly out of view, or partly out of a
 * shadow cascade, draws all its copies: past that, what a draw saves is lost again in triangles), nor wider than 8 km.
 */
function* coarser(cells, cut, M, total, tri) {
  let C = cut;
  while (total * tri < COARSE * cells.size && C < 8000) {
    if (spent(SL[6])) yield;
    const cc = new Map(),
      C2 = C * 2;
    for (let i = 0; i < total; i++) {
      const k = Math.floor(M[i * 16 + 12] / C2) + ':' + Math.floor(M[i * 16 + 14] / C2);
      let c = cc.get(k);
      if (!c) cc.set(k, (c = []));
      c.push(i);
    }
    let most = 0;
    for (const c of cc.values()) most = Math.max(most, c.length);
    if (most * tri > COARSE_CAP && cc.size < cells.size) break;
    cells = cc;
    C = C2;
  }
  return cells;
}

export class Scatter {
  constructor(props, solidMat, glowMat) {
    this.props = props;
    this.solidMat = solidMat;
    this.glowMat = glowMat;
    this.batches = new Map();
    this.district = 'world';
    this.count = 0;
  }
  group(name) {
    this.district = name;
    return this;
  }
  _batch(prop) {
    const key = this.district + '/' + prop;
    let b = this.batches.get(key);
    if (!b) {
      // a prop that is not there (its kit's file was deleted, say) is left out and said once: a missing ornament must never stop a circuit loading
      if (!this.props[prop]) {
        const M = this._missing || (this._missing = new Set());
        if (!M.has(prop)) {
          M.add(prop);
          console.warn(`[scenery] there is no prop '${prop}': left out`);
        }
        return { prop, mats: [], cols: [], tinted: false };
      }
      b = { prop, mats: [], cols: [], tinted: false };
      this.batches.set(key, b);
    }
    return b;
  }
  /** Place a prop. `tint` is a hex colour multiplied into its vertex colours. */
  add(prop, x, y, z, ry = 0, sc = 1, tint = null, sy = sc, rx = 0, rz = 0, sz = sc) {
    const b = this._batch(prop);
    m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.set(sc, sy, sz));
    for (let i = 0; i < 16; i++) b.mats.push(m.elements[i]);
    if (tint !== null) {
      c.set(tint);
      b.tinted = true;
      b.cols.push(c.r, c.g, c.b);
    } else b.cols.push(1, 1, 1);
    this.count++;
  }
  /** Place with a full basis (columns X, Y, Z) — for props aligned to the track frame. */
  addBasis(prop, px, py, pz, X, Y, Z, sx = 1, sy = 1, sz = 1, tint = null) {
    const b = this._batch(prop);
    // instanced draws cannot flip winding per instance, so keep every basis right-handed
    const det = X.x * (Y.y * Z.z - Y.z * Z.y) - X.y * (Y.x * Z.z - Y.z * Z.x) + X.z * (Y.x * Z.y - Y.y * Z.x);
    if (det < 0) sz = -sz;
    b.mats.push(X.x * sx, X.y * sx, X.z * sx, 0, Y.x * sy, Y.y * sy, Y.z * sy, 0, Z.x * sz, Z.y * sz, Z.z * sz, 0, px, py, pz, 1);
    if (tint !== null) {
      c.set(tint);
      b.tinted = true;
      b.cols.push(c.r, c.g, c.b);
    } else b.cols.push(1, 1, 1);
    this.count++;
  }
  /**
   * Before anything is drawn: is anything standing inside something it could not be inside? Every placement is looked at
   * against every other near it, by shape (each prop as a stack of flat boxes, five to its height: a tree is a thin trunk
   * under a wide crown, and it is the trunk that counts) and by what the two things are:
   *   rocks in rocks, plants among plants, plants on rocks, anything under a tree's crown: fine, left alone;
   *   a rock or a plant in a building, a pier, a mast or an animal; a tree whose trunk is in a rock or a wall: not fine.
   *     The lesser of the two is taken out (plants before rocks before trees; never a building or an animal), unless it
   *     is far the larger, in which case the other goes;
   *   two buildings, or a building and an animal, well inside each other: nothing here can decide that. It is reported.
   * Things made to touch others (a line between masts, an arch between piers, boards on a gantry) are not looked at.
   * Returns { removed: { 'reeds in aqpier': n, … }, look: { 'hut in pagoda': { n, deep, at }, … } }.
   */
  /** Does anything already placed stand within r of this point (by where it was put, not by its shape)? `skip`: prop names to ignore. */
  anyNear(x, z, r, skip = /line|bunting|lily|reed|fern|grass|moss$/) {
    for (const b of this.batches.values()) {
      if (skip.test(b.prop)) continue;
      const M = b.mats;
      for (let i = 0; i < M.length; i += 16) {
        const dx = M[i + 12] - x,
          dz = M[i + 14] - z;
        if (dx * dx + dz * dz < r * r) return true;
      }
    }
    return false;
  }
  /** Take out every placement of the props that match `re` within r of a point. Returns how many went. */
  removeNear(re, x, z, r) {
    let gone = 0;
    for (const [key, b] of this.batches) {
      if (!re.test(b.prop)) continue;
      const mats = [],
        cols = [];
      for (let i = 0; i < b.mats.length; i += 16) {
        const dx = b.mats[i + 12] - x,
          dz = b.mats[i + 14] - z;
        if (dx * dx + dz * dz < r * r) {
          gone++;
          continue;
        }
        for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
        const c0 = (i / 16) * 3;
        cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
      }
      b.mats = mats;
      b.cols = cols;
      if (!mats.length) this.batches.delete(key);
    }
    this.count -= gone;
    return gone;
  }
  /**
   * Take out what has landed inside something it could not be inside (world/Declash.js). A generator: the finding is done on a
   * worker thread and waited for; what is done here (each prop's shape, and taking out the losers) yields every few milliseconds.
   */
  *declashSteps() {
    // each prop's shape, as five slabs: the box round its points in each fifth of its height
    const shapes = Object.create(null),
      list = [];
    for (const b of this.batches.values()) {
      if (spent(SL[0])) yield;
      list.push({ prop: b.prop, mats: b.mats });
      const name = b.prop;
      if (kindOf(name) === 'skip' || shapes[name] !== undefined) continue;
      let sh = null;
      {
        const g = this.props[name].solid,
          P = g.attributes.position;
        sh = null;
        if (P && P.count) {
          if (!g.boundingBox) g.computeBoundingBox();
          const y0 = g.boundingBox.min.y,
            y1 = g.boundingBox.max.y,
            K = 5,
            sl = [];
          for (let k = 0; k < K; k++) {
            if (spent(SL[8])) yield;
            sl.push(null);
          }
          for (let i = 0; i < P.count; i++) {
            if (spent(SL[1])) yield;
            const k = Math.min(K - 1, Math.floor(((P.getY(i) - y0) / Math.max(1e-6, y1 - y0)) * K)),
              x = P.getX(i),
              z = P.getZ(i),
              q = sl[k] || (sl[k] = [x, x, z, z]);
            if (x < q[0]) q[0] = x;
            if (x > q[1]) q[1] = x;
            if (z < q[2]) q[2] = z;
            if (z > q[3]) q[3] = z;
          }
          if (kindOf(name) === 'tree') {
            sl[3] = sl[4] = null;
          } // (a crown may be over anything)
          sh = { y0, dy: (y1 - y0) / K, sl };
        }
      }
      shapes[name] = sh;
    }
    let found;
    if (jobsMode() === 'main thread') found = yield* declashCore(list, shapes);
    else {
      // (to a worker the placements go as packed numbers, made a batch at a time so that no one copy is long, and then HANDED
      //  OVER, not copied again: copying them into the message was nine milliseconds on Jade Rapids. If the worker fails, the
      //  job is done here from the lists themselves.)
      const packed = [],
        give = [];
      for (const b of list) {
        if (spent(SL[2])) yield;
        const m = kindOf(b.prop) === 'skip' || !shapes[b.prop] ? EMPTY : new Float64Array(b.mats);
        packed.push({ prop: b.prop, mats: m });
        if (m !== EMPTY) give.push(m.buffer);
      }
      found = yield* awaitJob('declash', { batches: packed, shapes }, give, () => ({ batches: list, shapes }));
    }
    // take out what lost
    const all = [...this.batches.values()];
    for (const [bi, offs] of found.dead) {
      if (spent(SL[3])) yield;
      const b = all[bi],
        set = new Set(offs),
        mats = [],
        cols = [];
      for (let i = 0; i < b.mats.length; i += 16) {
        if (spent(SL[4])) yield;
        if (set.has(i)) continue;
        for (let k = 0; k < 16; k++) mats.push(b.mats[i + k]);
        const c0 = (i / 16) * 3;
        cols.push(b.cols[c0], b.cols[c0 + 1], b.cols[c0 + 2]);
      }
      b.mats = mats;
      b.cols = cols;
      this.count -= set.size;
    }
    for (const [key, b] of this.batches) {
      if (spent(SL[9])) yield;
      if (!b.mats.length) this.batches.delete(key);
    }
    return (this.clash = found.out);
  }
  build(parent, fillers = new Set()) {
    for (const _ of this.buildSteps(parent, fillers)) void _;
    return this.draws;
  }
  /**
   * Every heavy (district, prop) batch is cut into squares of land CELL metres across, and each square is its own draw.
   * A batch used to be one draw whatever it covered: nine hundred trees spread over four kilometres were one object, its bounding
   * sphere the whole map, so it was never out of view, and every tree in the world was drawn every frame, and drawn again into
   * every shadow cascade. (Jade Rapids: 6.6 million triangles a frame, most of them behind the camera.) Cut into squares, what is
   * behind the camera or outside a cascade is not drawn; and a square of small things (ferns, reeds, stones) is not drawn at all
   * beyond the distance at which they are a few pixels high (`cull`, each frame). The geometry is shared: nothing is copied.
   */
  *buildSteps(parent, fillers = new Set()) {
    let draws = 0;
    // (it yields every few milliseconds: a batch cut into a hundred squares is a hundred objects to make)
    this.built = this._all = [];
    const work = MERGE_OFF || globalThis.__noChunk ? [...this.batches.values()] : yield* this._mergeDistricts();
    for (const b of work) {
      if (spent(SL[5])) yield;
      const def = this.props[b.prop],
        total = b.mats.length / 16,
        M = b.mats;
      // which square each placement is in (a batch of a few things, or one that covers little ground, stays whole)
      // (Only a batch heavy enough to be worth it is cut up: sixty thousand triangles or more. A draw call has its own price, and a
      // thousand squares of five flowers each cost far more than they save.)
      let cells = new Map();
      const gs = def.solid,
        tri = gs ? (gs.index ? gs.index.count : gs.attributes.position ? gs.attributes.position.count : 0) / 3 : 0;
      // (and the very heaviest, the forest giants, into smaller squares, so that the far version below can take over square by square)
      const heavy = (heavyBatch(total, tri) || (def.ownFar && total >= 8 && total * tri >= 12000)) && !globalThis.__noChunk,
        // (a light batch of big things gets its far version too, `wantsFar`, without being cut: each copy swaps at its own distance)
        // (a batch merged from several districts (`_mergeDistricts`) keeps the far version its parts had or had not: `lodOn`)
        lodGeo =
          (b.lodOn !== undefined ? b.lodOn : heavy || (wantsFar(total, tri, b.prop, def.ownFar) && !globalThis.__noChunk && !globalThis.__noLightLod)) &&
          !globalThis.__noLod
            ? def.lod
            : null,
        CELL = lodGeo && total * tri >= 400000 ? 320 : 500;
      // (a prop may ask to be cut finer, `cell`; and a world may ask, `spreadCut`, that ANY batch strung out over more than that many
      //  metres be cut: a few hundred houses along five kilometres of canyon wall are light, but as one object they are never out
      //  of view, and all of them are drawn from everywhere)
      let cut = heavy ? def.cell || CELL : b.perL ? 500 : 0; // (a batch merged from districts is cut like a heavy one, then made coarser)
      if (!cut && def.cell && total >= 8 && !globalThis.__noChunk) cut = def.cell;
      if (!cut && this.spreadCut && total >= 12 && total * tri >= 6000 && !globalThis.__noChunk) {
        let x0 = Infinity,
          x1 = -Infinity,
          z0 = Infinity,
          z1 = -Infinity;
        for (let i = 0; i < total; i++) {
          const x = M[i * 16 + 12],
            z = M[i * 16 + 14];
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (z < z0) z0 = z;
          if (z > z1) z1 = z;
        }
        if (Math.max(x1 - x0, z1 - z0) > this.spreadCut) cut = 1000; // (big squares: every square is a draw, and a draw has its price too)
      }
      if (cut) {
        for (let i = 0; i < total; i++) {
          if (spent(SL[6])) yield;
          const k = Math.floor(M[i * 16 + 12] / cut) + ':' + Math.floor(M[i * 16 + 14] / cut);
          let c = cells.get(k);
          if (!c) cells.set(k, (c = []));
          c.push(i);
        }
      } else
        cells.set(
          'all',
          Array.from({ length: total }, (_, i) => i),
        );
      const g0 = def.solid;
      if (g0 && !g0.boundingSphere) g0.computeBoundingSphere();
      const rad = g0 && g0.boundingSphere ? g0.boundingSphere.radius + g0.boundingSphere.center.length() : 10;
      // COARSER SQUARES WHERE THEY HOLD LITTLE (r15, helper "draws"). A square is a draw for each of its shapes (near, far, glow,
      // far glow) in the picture and in every cascade it casts into; on the owner's card a draw costs what about EXCHANGE
      // triangles cost, and what a square saves by being left out of view is at most its own triangles. Solstice's 82 boats
      // were 42 squares (34 draws a frame at the start line), its 43 floating rocks 34. So where a batch's squares hold fewer
      // than COARSE triangles each on average, they are made twice as wide, and again, until they do (`coarser`: never past
      // COARSE_CAP triangles in one square, nor 8 km). What is drawn stays: each copy keeps the swap distance its own square of
      // the old size gave it (`pc.L`), and only batches whose squares are drawn at any distance (no `reach`, no size cut-off)
      // are coarsened. (The one thing still decided square by square: whether a far shape casts its shadow, `loShade`; a
      // coarser square casts it from a little further off.) `#coarse=0` in the address: the old squares, to compare.
      let perL = b.perL || null; // (merged from districts: each copy's distance as its own district's batch gave it)
      if (perL && cut && cells.size > 1 && total * tri < COARSE * cells.size) {
        cells = yield* coarser(cells, cut, M, total, tri);
      }
      if (b.part && cells.size >= b.merged) {
        // (never more squares than the districts it was made of: then one square a district, as before)
        cells = new Map();
        for (let i = 0; i < total; i++) {
          let c = cells.get(b.part[i]);
          if (!c) cells.set(b.part[i], (c = []));
          c.push(i);
        }
      } else if (
        !perL &&
        cut &&
        cells.size > 1 &&
        !def.reach &&
        !(def.cast && lodGeo && COARSE_CASTLO_OFF) &&
        !COARSE_OFF &&
        !(this.coarseSkip && this.coarseSkip.has(b.prop)) &&
        total * tri < COARSE * cells.size
      ) {
        perL = new Float32Array(total);
        for (const idx of cells.values()) {
          let big = 0;
          for (const i of idx) {
            const o = i * 16;
            big = Math.max(big, Math.hypot(M[o], M[o + 1], M[o + 2]), Math.hypot(M[o + 4], M[o + 5], M[o + 6]), Math.hypot(M[o + 8], M[o + 9], M[o + 10]));
          }
          const size = rad * big;
          if (size < 6 && !def.glow) {
            perL = null; // (a square of small things has a distance beyond which it is not drawn: left as it is)
            break;
          }
          const L = lodAtOf(size, total);
          for (const i of idx) perL[i] = L;
        }
        if (perL) {
          cells = yield* coarser(cells, cut, M, total, tri);
        }
      }
      // props that are alive (or at least moving) draw with a material whose vertex shader animates them
      const sm = def.anim && this.animMat ? this.animMat(def.anim, false) : def.mat && this.mats && this.mats[def.mat] ? this.mats[def.mat] : this.solidMat, // (`mat`: a world's own material for that kind of prop, where it has one: ice)
        gm = def.glowAnim && this.animMat ? this.animMat(def.glowAnim, true) : def.anim && this.animMat ? this.animMat(def.anim, true) : this.glowMat;
      for (const idx of cells.values()) {
        if (spent(SL[7])) yield;
        const n = idx.length;
        let big = 0;
        const mk = (geo, mat, shadow, isSolid) => {
          const im = new InstancedMesh(geo, mat, n),
            A = im.instanceMatrix.array;
          for (let k = 0; k < n; k++) {
            const o = idx[k] * 16;
            for (let e = 0; e < 16; e++) A[k * 16 + e] = M[o + e];
          }
          if (b.tinted && (isSolid || def.tintGlow))
            for (let k = 0; k < n; k++) {
              const o = idx[k] * 3;
              im.setColorAt(k, c.setRGB(b.cols[o], b.cols[o + 1], b.cols[o + 2]));
            }
          im.castShadow = shadow;
          // (it may cast, though `_cull` stops it while its square is far: the shaders' warm-up, game/Warm.js `_warmShadows`, draws it)
          if (shadow) im.userData.mayCast = true;
          im.receiveShadow = !!isSolid;
          if (mat.transparent && isSolid) im.renderOrder = 4;
          im.matrixAutoUpdate = false;
          decalMesh(im); // (decals: the sheet, and no shadow from them: render/DecalTex.js)
          parent.add(im);
          draws++;
          return im;
        };
        for (let k = 0; k < n; k++) {
          const o = idx[k] * 16;
          big = Math.max(big, Math.hypot(M[o], M[o + 1], M[o + 2]), Math.hypot(M[o + 4], M[o + 5], M[o + 6]), Math.hypot(M[o + 8], M[o + 9], M[o + 10]));
        }
        // (their bounds are worked out here, a slice at a time, not inside `mk`: for a square of thousands of copies it is thousands of boxes turned)
        const solid = mk(def.solid, sm, def.cast, true);
        yield* instanceBoundsSteps(solid);
        const glow = def.glow ? mk(def.glow, gm, false, false) : null;
        if (glow) yield* instanceBoundsSteps(glow);
        // the far version of a heavy prop: the same copies (it shares their matrices and tints), a third of the triangles, drawn
        // INSTEAD of the full one once the whole square is further off than `lodAt`
        let lo = null;
        if (lodGeo) {
          lo = new InstancedMesh(lodGeo, sm, n);
          // (its own lists, not the near shape's: each copy is in one shape or the other, see `permOf`)
          // (left with the default usage: they change only when a copy crosses its line, a few slots at a time)
          lo.instanceMatrix = new InstancedBufferAttribute(new Float32Array(solid.instanceMatrix.array), 16);
          lo.instanceColor = solid.instanceColor ? new InstancedBufferAttribute(new Float32Array(solid.instanceColor.array), 3) : null;
          lo.boundingSphere = solid.boundingSphere.clone();
          lo.boundingBox = solid.boundingBox.clone();
          lo.castShadow = solid.castShadow;
          if (def.cast) lo.userData.mayCast = true; // (likewise: `_cull` lets it cast only from near by)
          lo.receiveShadow = true;
          lo.renderOrder = solid.renderOrder;
          lo.matrixAutoUpdate = false;
          lo.visible = false;
          lo.name = 'far';
          decalMesh(lo);
          parent.add(lo);
        }
        // ITS FAR GLOW, if it has one of its own (PropDef `lodGlow`: every light of the near one, round ones coarser), drawn with
        // the far solid in place of the near glow; otherwise the near glow goes on being drawn with it, as before
        let lg = null;
        const lgGeo = lo && glow ? def.lodGlow : null;
        if (lgGeo) {
          lg = new InstancedMesh(lgGeo, gm, n);
          // (the near glow follows the near shape's lists and the far glow the far shape's: the same copies in the same places)
          glow.instanceMatrix = solid.instanceMatrix;
          if (glow.instanceColor) glow.instanceColor = solid.instanceColor;
          lg.instanceMatrix = lo.instanceMatrix;
          lg.instanceColor = glow.instanceColor ? lo.instanceColor : null;
          lg.boundingSphere = glow.boundingSphere.clone();
          lg.boundingBox = glow.boundingBox.clone();
          lg.castShadow = false;
          lg.receiveShadow = false;
          lg.matrixAutoUpdate = false;
          lg.visible = false;
          lg.name = 'farglow';
          decalMesh(lg);
          parent.add(lg);
        }
        // how far off this square is still worth drawing: 240 times the size of the biggest thing in it (about eight pixels high on a
        // 1080 screen), and never nearer than 450 m. Anything six metres or more across, or that glows, is drawn at any distance.
        // (A prop may say its own distance, `reach`: the trim of a town is not worth drawing from the far side of the map because it has a lamp in it.)
        const size = rad * big,
          far = def.reach ? def.reach : size < 6 && !def.glow && !def.far ? Math.max(450, size * 240) : Infinity;
        // (`lodAt`: six times its size, never nearer than 120 m nor further than 350: a forest giant is then about a hundred pixels high on a 1080 screen)
        // (each copy's place and reach, for `_swap`: where it stands, and the radius of its shape there)
        let pc = null;
        if (lo) {
          const A = solid.instanceMatrix.array,
            pos = new Float32Array(n * 3),
            rr = new Float32Array(n),
            C = solid.boundingSphere.center;
          let ext = 0;
          for (let k = 0; k < n; k++) {
            const o = k * 16;
            pos[k * 3] = A[o + 12];
            pos[k * 3 + 1] = A[o + 13];
            pos[k * 3 + 2] = A[o + 14];
            rr[k] = rad * Math.max(Math.hypot(A[o], A[o + 1], A[o + 2]), Math.hypot(A[o + 4], A[o + 5], A[o + 6]), Math.hypot(A[o + 8], A[o + 9], A[o + 10]));
            ext = Math.max(ext, Math.hypot(A[o + 12] - C.x, A[o + 13] - C.y, A[o + 14] - C.z) + rr[k]);
          }
          pc = {
            pos,
            rr,
            ext,
            st: new Uint8Array(n).fill(1), // (the shape each copy is drawn in: 1 near, 2 far, 0 not drawn at all: thinned out, `setDensity`)
            want: new Uint8Array(n).fill(1), // (the shape its own distance asks for, with its slack)
            mode: 1, // (1 all near, 2 all far, 3 split; 0 not known)
            slack: 0, // (metres the camera may move before this square can change: `_swap`)
            on: undefined,
            // (the triangles one copy saves in its far shape, its glow's included)
            dT: tris(def.solid) + (lg ? tris(def.glow) - tris(lgGeo) : 0) - tris(lodGeo),
            near: permOf(solid.instanceMatrix, solid.instanceColor, n, n),
            far: permOf(lo.instanceMatrix, lo.instanceColor, n, 0),
            // (each copy's own swap distance, where its square is coarser than the one that gave it: see COARSE above)
            L: null,
            Lmin: 0,
            Lmax: 0,
          };
          if (perL) {
            const L = (pc.L = new Float32Array(n));
            let lo0 = Infinity,
              hi0 = 0;
            for (let k = 0; k < n; k++) {
              L[k] = perL[idx[k]];
              lo0 = Math.min(lo0, L[k]);
              hi0 = Math.max(hi0, L[k]);
            }
            pc.Lmin = lo0;
            pc.Lmax = hi0;
            if (lo0 === hi0) pc.L = null; // (one distance for all: the plain rule)
          }
        }
        this.built.push({
          prop: b.prop,
          n,
          pc,
          solid,
          glow,
          lo,
          lg,
          isLo: false,
          // (A LANDMARK KEEPS ITS OWN SHAPE FOR LONGER. Something big that there are few of, a floating island, a sea stack,
          //  a ship, is still large on the screen at 350 m, and its change of shape is seen (the owner: "it is super
          //  obvious the model swaps"): nine times its size, up to 900 m. There are few of them: it costs little.)
          lodAt: pc && perL ? pc.Lmin : lodAtOf(size, total),
          // (A FAR VERSION CASTS ITS SHADOW ONLY FROM NEAR BY. A square drawn in its far shape is a long way off, and so is
          //  its shadow; yet every far square within 1200 m was drawn again into the shadow maps, on the Rapids 460 thousand
          //  triangles and 155 draws a frame for shadows nobody could make out (a helper measured it, 12 December). Ten times
          //  the prop's size, never under 250 m nor over 600; a scenery may say otherwise for a prop: `loShade` below.)
          loShade: Math.min(600, Math.max(250, size * 10)),
          filler: fillers.has(b.prop),
          lights: !!def.lights,
          far,
          cast: !!def.cast,
          c: solid.boundingSphere.center,
          r: solid.boundingSphere.radius,
        });
      }
      this.draws = draws;
      yield;
    }
    this.draws = draws;
  }
  /**
   * ONE BATCH OF A PROP, NOT ONE A DISTRICT (r15, helper "draws"). A world places its props district by district (`group`),
   * and each (district, prop) was a batch of its own: Frostbite's boulders were fourteen batches of 16-90, its drifts fourteen,
   * each a draw (and one in every cascade it casts into). Here the light batches of one prop (not cut into squares, see
   * `buildSteps`) are made one, before the squares are cut; where they are heavy together they are cut and made coarser as
   * any batch is. NOTHING DRAWN CHANGES: each copy keeps the swap distance its own district's batch gave it (`perL`, by that
   * batch's size and count), the merged batch has a far version exactly where its parts had (`lodOn`: parts with and without
   * one are not merged together), and only props drawn at any distance (no `reach`, no size cut-off) are merged.
   * `#merge=0` in the address: one batch a district, as before.
   */
  *_mergeDistricts() {
    const byProp = new Map(),
      out = [];
    for (const b of this.batches.values()) {
      if (spent(SL[5])) yield;
      let L = byProp.get(b.prop);
      if (!L) byProp.set(b.prop, (L = []));
      L.push(b);
    }
    for (const [prop, L] of byProp) {
      if (spent(SL[5])) yield;
      const def = this.props[prop];
      if (L.length < 2 || !def || def.reach || (this.coarseSkip && this.coarseSkip.has(prop))) {
        out.push(...L);
        continue;
      }
      const gs = def.solid,
        tri = tris(gs);
      if (gs && !gs.boundingSphere) gs.computeBoundingSphere();
      const rad = gs && gs.boundingSphere ? gs.boundingSphere.radius + gs.boundingSphere.center.length() : 10,
        groups = new Map(); // (by whether the part has a far version: true / false)
      for (const b of L) {
        const total = b.mats.length / 16,
          M = b.mats;
        // (a batch that is cut into squares (heavy, `cell`, or strung out for `spreadCut`) is left as it is)
        let cutB = heavyBatch(total, tri) || (def.ownFar && total >= 8 && total * tri >= 12000) || (def.cell && total >= 8);
        let big = 0,
          x0 = Infinity,
          x1 = -Infinity,
          z0 = Infinity,
          z1 = -Infinity;
        for (let i = 0; i < total; i++) {
          const o = i * 16;
          big = Math.max(big, Math.hypot(M[o], M[o + 1], M[o + 2]), Math.hypot(M[o + 4], M[o + 5], M[o + 6]), Math.hypot(M[o + 8], M[o + 9], M[o + 10]));
          x0 = Math.min(x0, M[o + 12]);
          x1 = Math.max(x1, M[o + 12]);
          z0 = Math.min(z0, M[o + 14]);
          z1 = Math.max(z1, M[o + 14]);
        }
        if (!cutB && this.spreadCut && total >= 12 && total * tri >= 6000 && Math.max(x1 - x0, z1 - z0) > this.spreadCut) cutB = true;
        const size = rad * big;
        if (cutB || (size < 6 && !def.glow)) {
          out.push(b);
          continue;
        }
        const lodOn = !!(wantsFar(total, tri, prop, def.ownFar) && !globalThis.__noLightLod && !globalThis.__noLod && def.lod);
        let G = groups.get(lodOn);
        if (!G) groups.set(lodOn, (G = []));
        G.push([b, lodAtOf(size, total)]);
      }
      for (const [lodOn, G] of groups) {
        if (G.length < 2) {
          out.push(G[0][0]);
          continue;
        }
        const mats = [],
          cols = [],
          perL = [],
          part = [];
        let tinted = false;
        G.forEach(([b, Lb], j) => {
          for (let i = 0; i < b.mats.length; i++) mats.push(b.mats[i]);
          for (let i = 0; i < b.cols.length; i++) cols.push(b.cols[i]);
          for (let i = 0; i < b.mats.length / 16; i++) {
            perL.push(Lb);
            part.push(j);
          }
          tinted = tinted || b.tinted;
        });
        out.push({ prop, mats, cols, tinted, lodOn, perL: new Float32Array(perL), part, merged: G.length });
      }
    }
    return out;
  }
  /**
   * Each frame: squares of small things too far off to see are not drawn (see `buildSteps`); and nothing further off than shadows
   * are cast (SHADOW_FAR, 1200 m to the nearest edge of the batch: a margin over the 1100 m at which the cascades end,
   * `maxFar` in render/Graphics.js) is drawn into the shadow maps, whose own boxes are wide enough to take in
   * things a long way beyond what they shade. Then every copy of a prop with a far version takes the shape its own distance
   * asks for (`_swap`).
   * (`cull` may be replaced by a scenery (Monsoon's `_lazyCull` does, and calls the plain one, `_cull`, for a few squares at a
   *  time): whatever replaces it, each copy's shape is still settled every frame, after it.)
   */
  get cull() {
    return this._cullOver || this._cull;
  }
  set cull(f) {
    const self = this;
    this._cullOver = function (cam) {
      f.call(this, cam);
      self._swap(cam);
    };
  }
  _cull(cam) {
    if (!this.built || globalThis.__noChunk) return;
    const x = cam.x,
      y = cam.y,
      z = cam.z,
      SHADOW_FAR = 1200,
      perCopy = !globalThis.__squareLod; // (`__squareLod`: the old rule, a whole square in one shape, to compare on the card)
    for (const b of this.built) {
      const d = Math.hypot(b.c.x - x, b.c.y - y, b.c.z - z) - b.r;
      if (b.cast) {
        const sh = d < SHADOW_FAR;
        if (b.solid.castShadow !== sh) b.solid.castShadow = sh;
        if (b.lo) {
          const lo = sh && d < b.loShade;
          if (b.lo.castShadow !== lo) b.lo.castShadow = lo;
        }
      }
      const on = b.far === Infinity || d < b.far;
      b.on = on;
      if (b.lo) {
        // (a little slack between going far and coming back, so a square on the line does not flicker)
        const lo = b.isLo ? d > b.lodAt * 0.9 : d > b.lodAt;
        b.isLo = lo;
        if (perCopy && b.pc) continue; // (its copies are put in their shapes by `_swap`; `isLo` stays: the whole square is far)
        if (b.pc && (b.pc.far.k || b.lo.count !== b.pc.near.k)) this._settle(b, 1); // (back to the old rule: every copy in the near list)
        if (b.pc) b.pc.slack = 0; // (and looked at afresh when the new rule is back)
        if (b.solid.visible !== (on && !lo)) b.solid.visible = on && !lo;
        if (b.lo.visible !== (on && lo)) b.lo.visible = on && lo;
        if (b.lg) {
          const gl = on || b.lights;
          if (b.glow.visible !== (gl && !lo)) b.glow.visible = gl && !lo;
          if (b.lg.visible !== (gl && lo)) b.lg.visible = gl && lo;
        } else if (b.glow && b.glow.visible !== (on || b.lights)) b.glow.visible = on || b.lights;
        continue;
      }
      // (a square drawn at any distance is still put back when something else has switched it off: it used to be skipped here,
      //  so once hidden it stayed hidden, see Cinder's `_caveCull`)
      if (b.solid.visible !== on) {
        b.solid.visible = on;
        if (b.glow && !b.lights) b.glow.visible = on;
      }
    }
    if (this.built === this._all) this._swap(cam);
  }
  /**
   * EACH COPY TAKES ITS FAR SHAPE AT ITS OWN DISTANCE. A square used to be drawn in one shape: near until the whole square was
   * further off than the prop's `lodAt`, so with squares of 320-500 m and `lodAt` of 120-350 m most copies near the road were
   * drawn near however far off they stood (on the Rapids 340 thousand triangles a frame of palms and ferns well past their swap
   * distance). Now a copy goes far when IT is further than `lodAt` (the distance to its own shape, as a whole square's was), and
   * comes back nearer than 0.9 of it; the swap distance is the one it always was, only every copy keeps it. A square on the line
   * is two draws (its near copies and its far ones) instead of one; one wholly on either side is one, as before. Its shadow follows
   * the square, as before. Done by where the camera is, never by time, so the frame rate changes nothing.
   */
  _swap(cam) {
    if (!this.built || globalThis.__noChunk || globalThis.__squareLod) return;
    const x = cam.x,
      y = cam.y,
      z = cam.z,
      // (how far the camera has come since the last frame: a square wholly on one side of its line, `slack` metres from it, cannot
      //  change until the camera has come that far, and is not looked at till then; one shown or hidden by `_cull` is looked at now)
      step = this._sw ? Math.hypot(x - this._sw.x, y - this._sw.y, z - this._sw.z) : Infinity;
    this._sw = { x, y, z };
    for (const b of this.built) {
      const pc = b.pc;
      if (!pc) continue;
      if ((pc.slack -= step) > 0 && pc.on === b.on) continue;
      pc.on = b.on;
      const L = b.lodAt,
        LL = pc.L, // (each copy's own distance, or null: all L)
        Lhi = LL ? pc.Lmax : L,
        dc = Math.hypot(b.c.x - x, b.c.y - y, b.c.z - z);
      pc.slack = Math.max(dc - pc.ext - Lhi, L * 0.9 - dc - pc.ext, 0);
      if (dc - pc.ext > Lhi) {
        // (every copy further off than its swap distance: the whole square far, one draw)
        if (pc.mode !== 2) this._settle(b, 2);
      } else if (dc + pc.ext < L * 0.9) {
        if (pc.mode !== 1) this._settle(b, 1);
      } else {
        // (on the line: what each copy asks for, with its own slack; then whether the square is worth two draws)
        const P = pc.pos,
          R = pc.rr,
          W = pc.want;
        let wN = 0,
          wF = 0;
        for (let i = 0; i < b.n; i++) {
          const w = W[i];
          if (!w) continue;
          const d = Math.hypot(P[i * 3] - x, P[i * 3 + 1] - y, P[i * 3 + 2] - z) - R[i],
            Li = LL ? LL[i] : L;
          if (w === 1 ? d > Li : d < Li * 0.9) W[i] = w === 1 ? 2 : 1;
          if (W[i] === 1) wN++;
          else wF++;
        }
        // (A SECOND DRAW MUST PAY FOR ITSELF. Splitting a square costs one more draw (and one in each shadow cascade the far
        //  copies are cast into); on the owner's card a draw costs what about EXCHANGE triangles cost (measured, see its
        //  note). So while the triangles the far copies would save are fewer than that, they stay in the near shape, as the whole
        //  square did before; a little slack each way so a square does not flip on the line.)
        const hold = wN > 0 && wF > 0 && wF * pc.dT < EXCHANGE * (b.lg ? 2 : 1) * (pc.mode === 1 ? 1.25 : 0.8); // (with a far glow of its own, two draws more)
        if (hold) {
          if (pc.mode !== 1) this._settle(b, 1);
        } else {
          for (let i = 0; i < b.n; i++) if (W[i] !== pc.st[i]) this._move(pc, i, W[i]);
          pc.mode = wN ? (wF ? 3 : 1) : 2;
        }
      }
      permSend(pc.near);
      permSend(pc.far);
      const on = b.on !== false,
        nN = pc.near.k,
        nF = pc.far.k;
      this._counts(b, nN, nF);
      if (b.solid.visible !== (on && nN > 0)) b.solid.visible = on && nN > 0;
      if (b.lo.visible !== (on && nF > 0)) b.lo.visible = on && nF > 0;
      if (b.lg) {
        const gl = on || b.lights;
        if (b.glow.visible !== (gl && nN > 0)) b.glow.visible = gl && nN > 0;
        if (b.lg.visible !== (gl && nF > 0)) b.lg.visible = gl && nF > 0;
      } else if (b.glow && b.glow.visible !== (on || b.lights)) b.glow.visible = on || b.lights;
    }
  }
  /** Copy i of a square into shape `to` (1 near, 2 far). */
  _move(pc, i, to) {
    if (pc.st[i] === 1) permRem(pc.near, i);
    else if (pc.st[i] === 2) permRem(pc.far, i);
    if (to === 1) permAdd(pc.near, i);
    else if (to === 2) permAdd(pc.far, i);
    pc.st[i] = to;
  }
  /** Every copy of a square that is drawn at all into shape `to`. */
  _settle(b, to) {
    const pc = b.pc;
    for (let i = 0; i < b.n; i++)
      if (pc.st[i]) {
        if (pc.st[i] !== to) this._move(pc, i, to);
        // (what a copy asks for is left as it is when the square is held near (it is nearer the line than its far copies pay for))
        if (to === 2 || pc.mode !== 3 || globalThis.__squareLod) pc.want[i] = to;
      }
    pc.mode = to;
    permSend(pc.near);
    permSend(pc.far);
    // (under the old rule (`__squareLod`) the far shape draws every copy, as the near one does: its list holds them all)
    if (globalThis.__squareLod) this._counts(b, pc.near.k, pc.near.k);
    else this._counts(b, pc.near.k, pc.far.k);
  }
  /** How many copies each shape of a square draws. */
  _counts(b, nN, nF) {
    if (b.solid.count !== nN) {
      b.solid.count = nN;
      // (fittings drawn over the near shape with its lists (SceneryBase `_trimOver`) draw as many copies as it does)
      for (const ch of b.solid.children) if (ch.isInstancedMesh && ch.instanceMatrix === b.solid.instanceMatrix) ch.count = nN;
    }
    if (b.lo.count !== nF) b.lo.count = nF;
    if (b.lg) {
      if (b.glow.count !== nN) b.glow.count = nN;
      if (b.lg.count !== nF) b.lg.count = nF;
    }
  }

  /**
   * LIGHTS OF MANY PROPS IN ONE DRAW (r16, helper "draws"). Every batch's lit parts were a draw of their own (its `glow`): on the
   * Deeps' start line 200 draws a frame, many of them a square of a few houses' windows. A glow that is drawn for all its
   * copies whatever the camera does (no far glow of its own: then it always draws every copy) changes only by the batch's
   * distance cut-off (`reach`) and by the frustum. So once a world is built those glows are BAKED, each copy's lit parts
   * moved to where it stands, into one mesh a square of BAKE_CELL metres (at most BAKE_TRIS triangles), drawn with a twin of
   * the glow material in which:
   *  - each window's pattern (which pane is lit, how bright, which tint: render/SurfaceTex.js `applyWindows`) comes from a
   *    seed every vertex carries, `aWxz`, the very numbers the instanced draw took it from (its copy's x and z): the same
   *    windows, lit the same;
   *  - each copy keeps its batch's distance cut-off: `aCut` is the batch's centre and the distance beyond which `_cull` hid
   *    it (its reach plus its radius; none for a prop that `lights` its glow from anywhere); a vertex past it is thrown out of
   *    the picture, and every vertex of a triangle carries the same, so the whole triangle goes.
   * The batches' own glow meshes stay (the tools read them) but are drawn by nobody (layers). Batches a world switches by
   * itself (Cinder's cave, `far0`), thinned ones (fillers), animated glows and tinted ones are left as they were.
   * `__review.feature('glowBake', false)`: drawn as before, to compare.
   */
  bakeGlow(parent, skip = () => false) {
    const BAKE_CELL = 1000,
      BAKE_TRIS = 60000,
      gm = this.glowMat,
      cells = new Map();
    for (const b of this.built || []) {
      const g = b.glow;
      if (!g || b.lg || b.filler || g.material !== gm || g.instanceColor || !g.visible || g.parent !== parent || b.far0 !== undefined || skip(b)) continue;
      if (b.far !== Infinity && !(b.far > 0)) continue;
      const geo = g.geometry;
      if (!geo.index || !geo.attributes.aSurf || !geo.attributes.color || geo.attributes.color.itemSize !== 3) continue;
      const names = Object.keys(geo.attributes).filter((k) => k !== 'aDecal');
      if (names.some((k) => !['position', 'normal', 'color', 'aSurf'].includes(k))) continue;
      const k = Math.floor(b.c.x / BAKE_CELL) + ':' + Math.floor(b.c.z / BAKE_CELL);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(b);
    }
    const out = (this._baked = []),
      from = (this._bakedFrom = []);
    const NM = new Matrix3(),
      V = new Vector3();
    for (const list of cells.values()) {
      // (one mesh, or several while a square holds more than BAKE_TRIS)
      const groups = [];
      let cur = [],
        ct = 0;
      for (const b of list) {
        const t = tris(b.glow.geometry) * b.glow.count;
        if (cur.length && ct + t > BAKE_TRIS) {
          groups.push(cur);
          cur = [];
          ct = 0;
        }
        cur.push(b);
        ct += t;
      }
      if (cur.length) groups.push(cur);
      for (const G of groups) {
        if (G.length < 2 && G[0].glow.count < 2) continue; // (one copy of one prop: nothing to save)
        let nv = 0,
          ni = 0;
        for (const b of G) {
          nv += b.glow.geometry.attributes.position.count * b.glow.count;
          ni += b.glow.geometry.index.count * b.glow.count;
        }
        // (positions about the square's middle: the mesh stands there, so a light 5 km from the world's centre keeps its precision)
        let cx = 0,
          cy = 0,
          cz = 0;
        for (const b of G) ((cx += b.c.x), (cy += b.c.y), (cz += b.c.z));
        cx = Math.round(cx / G.length);
        cy = Math.round(cy / G.length);
        cz = Math.round(cz / G.length);
        const P = new Float32Array(nv * 3),
          N = new Float32Array(nv * 3),
          C = new Float32Array(nv * 3),
          A = new Float32Array(nv),
          D = new Float32Array(nv * 4),
          W = new Float32Array(nv * 2),
          K = new Float32Array(nv * 4),
          I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
        let v = 0,
          o = 0;
        for (const b of G) {
          const geo = b.glow.geometry,
            gp = geo.attributes.position,
            gn = geo.attributes.normal,
            gc = geo.attributes.color,
            ga = geo.attributes.aSurf,
            gd = geo.attributes.aDecal,
            gi = geo.index.array,
            M = b.glow.instanceMatrix.array,
            cut = b.lights || b.far === Infinity ? 0 : b.far + b.r;
          for (let j = 0; j < b.glow.count; j++) {
            m.fromArray(M, j * 16);
            NM.getNormalMatrix(m);
            const v0 = v;
            for (let i = 0; i < gp.count; i++, v++) {
              V.fromBufferAttribute(gp, i).applyMatrix4(m);
              P[v * 3] = V.x - cx;
              P[v * 3 + 1] = V.y - cy;
              P[v * 3 + 2] = V.z - cz;
              if (gn) {
                V.fromBufferAttribute(gn, i).applyMatrix3(NM).normalize();
                N[v * 3] = V.x;
                N[v * 3 + 1] = V.y;
                N[v * 3 + 2] = V.z;
              }
              C[v * 3] = gc.getX(i);
              C[v * 3 + 1] = gc.getY(i);
              C[v * 3 + 2] = gc.getZ(i);
              A[v] = ga.getX(i);
              if (gd) {
                D[v * 4] = gd.getX(i);
                D[v * 4 + 1] = gd.getY(i);
                D[v * 4 + 2] = gd.getZ(i);
                D[v * 4 + 3] = gd.getW(i);
              } else D[v * 4 + 3] = 1; // (what an absent attribute reads: not a decal)
              W[v * 2] = M[j * 16 + 12];
              W[v * 2 + 1] = M[j * 16 + 14];
              K[v * 4] = b.c.x;
              K[v * 4 + 1] = b.c.y;
              K[v * 4 + 2] = b.c.z;
              K[v * 4 + 3] = cut;
            }
            for (let i = 0; i < geo.index.count; i++) I[o++] = gi[i] + v0;
          }
        }
        const bg = new BufferGeometry();
        bg.setAttribute('position', new BufferAttribute(P, 3));
        bg.setAttribute('normal', new BufferAttribute(N, 3));
        bg.setAttribute('color', new BufferAttribute(C, 3));
        bg.setAttribute('aSurf', new BufferAttribute(A, 1));
        bg.setAttribute('aDecal', new BufferAttribute(D, 4));
        bg.setAttribute('aWxz', new BufferAttribute(W, 2));
        bg.setAttribute('aCut', new BufferAttribute(K, 4));
        bg.setIndex(new BufferAttribute(I, 1));
        bg.computeBoundingSphere();
        bg.computeBoundingBox();
        const mesh = new Mesh(bg, this._bakeMat());
        mesh.position.set(cx, cy, cz);
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        mesh.name = 'glowbake';
        decalMesh(mesh);
        parent.add(mesh);
        out.push(mesh);
        for (const b of G) {
          b.glow.layers.disableAll(); // (drawn by nobody: the baked mesh draws it)
          b.baked = mesh;
          from.push(b);
        }
      }
    }
    return out.length;
  }
  /** The glow material's twin for baked lights: the window's seed and the batch's cut-off from each vertex (see `bakeGlow`). */
  _bakeMat() {
    if (this._bm) return this._bm;
    const gm = this.glowMat,
      mat = (this._bm = gm.clone());
    mat.onBeforeCompile = (sh, r) => {
      if (gm.onBeforeCompile) gm.onBeforeCompile(sh, r);
      const seed = 'float wp = 0.0;';
      if (!sh.vertexShader.includes(seed)) console.warn('bakeGlow: the window shader has changed; baked windows take no seed');
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aWxz;\nattribute vec4 aCut;')
        .replace(seed, seed + '\n        wp = fract(sin(dot(aWxz, vec2(12.9898, 78.233))) * 43758.5453);')
        .replace(
          '#include <fog_vertex>',
          '#include <fog_vertex>\n      if (aCut.w > 0.0 && distance(cameraPosition, aCut.xyz) > aCut.w) gl_Position = vec4(4.0, 4.0, 4.0, 1.0);',
        );
    };
    mat.customProgramCacheKey = () => 'win:bake';
    return mat;
  }
  /** The review tools' switch: the baked lights, or the batches' own glows as before. */
  bakeOn(on) {
    for (const m of this._baked || []) m.visible = on;
    for (const b of this._bakedFrom || []) on ? b.glow.layers.disableAll() : b.glow.layers.set(0);
  }
  /**
   * Thin out filler props by drawing only the first fraction of each batch. Placement
   * order is random, so this is an even thinning — and it is instant, no rebuild.
   */
  setDensity(d) {
    for (const b of this.built) {
      if (!b.filler) continue;
      const count = Math.max(1, Math.ceil(b.n * d));
      if (b.pc) {
        // (copies kept in two lists: the first `count` as they were placed are drawn, each in the shape it is in; the rest in neither)
        const pc = b.pc;
        for (let i = 0; i < b.n; i++) {
          if (i >= count && pc.st[i]) this._move(pc, i, 0);
          else if (i < count && !pc.st[i]) this._move(pc, i, 1);
          pc.want[i] = pc.st[i];
        }
        pc.mode = 0; // (looked at afresh next frame)
        pc.slack = 0;
        permSend(pc.near);
        permSend(pc.far);
        if (globalThis.__squareLod) this._counts(b, pc.near.k, pc.near.k + pc.far.k);
        else this._counts(b, pc.near.k, pc.far.k);
        if (b.glow && !b.lg) b.glow.count = count;
        continue;
      }
      b.solid.count = count;
      if (b.glow) b.glow.count = count;
      if (b.lo) b.lo.count = count;
      if (b.lg) b.lg.count = count;
    }
  }
}
void Sphere;
