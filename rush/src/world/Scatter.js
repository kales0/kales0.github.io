// Collects prop placements and turns them into instanced batches: one draw call per
// (district, prop). Each batch gets a bounding sphere so whole districts cull together.
import { heavyBatch } from './PropDef.js';
import { spent, slots } from '../core/Slice.js';
import { kindOf, declashSteps as declashCore } from './Declash.js';
import { awaitJob, jobsMode } from '../core/Jobs.js';
import { Box3, Color, InstancedMesh, Matrix4, Quaternion, Euler, Vector3, Sphere } from 'three';

const SL = slots(12); // (one count for each loop below that asks whether its time is up: core/Slice.js)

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
    this.built = [];
    for (const b of this.batches.values()) {
      if (spent(SL[5])) yield;
      const def = this.props[b.prop],
        total = b.mats.length / 16,
        M = b.mats;
      // which square each placement is in (a batch of a few things, or one that covers little ground, stays whole)
      // (Only a batch heavy enough to be worth it is cut up: sixty thousand triangles or more. A draw call has its own price, and a
      // thousand squares of five flowers each cost far more than they save.)
      const cells = new Map(),
        gs = def.solid,
        tri = gs ? (gs.index ? gs.index.count : gs.attributes.position ? gs.attributes.position.count : 0) / 3 : 0;
      // (and the very heaviest, the forest giants, into smaller squares, so that the far version below can take over square by square)
      const heavy = (heavyBatch(total, tri) || (def.ownFar && total >= 8 && total * tri >= 12000)) && !globalThis.__noChunk,
        lodGeo = heavy && !globalThis.__noLod ? def.lod : null,
        CELL = lodGeo && total * tri >= 400000 ? 320 : 500;
      // (a prop may ask to be cut finer, `cell`; and a world may ask, `spreadCut`, that ANY batch strung out over more than that many
      //  metres be cut: a few hundred houses along five kilometres of canyon wall are light, but as one object they are never out
      //  of view, and all of them are drawn from everywhere)
      let cut = heavy ? def.cell || CELL : 0;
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
          im.receiveShadow = !!isSolid;
          if (mat.transparent && isSolid) im.renderOrder = 4;
          im.matrixAutoUpdate = false;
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
          lo.instanceMatrix = solid.instanceMatrix;
          lo.instanceColor = solid.instanceColor;
          lo.boundingSphere = solid.boundingSphere.clone();
          lo.boundingBox = solid.boundingBox.clone();
          lo.castShadow = solid.castShadow;
          lo.receiveShadow = true;
          lo.renderOrder = solid.renderOrder;
          lo.matrixAutoUpdate = false;
          lo.visible = false;
          lo.name = 'far';
          parent.add(lo);
        }
        // how far off this square is still worth drawing: 240 times the size of the biggest thing in it (about eight pixels high on a
        // 1080 screen), and never nearer than 450 m. Anything six metres or more across, or that glows, is drawn at any distance.
        // (A prop may say its own distance, `reach`: the trim of a town is not worth drawing from the far side of the map because it has a lamp in it.)
        const size = rad * big,
          far = def.reach ? def.reach : size < 6 && !def.glow && !def.far ? Math.max(450, size * 240) : Infinity;
        // (`lodAt`: six times its size, never nearer than 120 m nor further than 350: a forest giant is then about a hundred pixels high on a 1080 screen)
        this.built.push({
          prop: b.prop,
          n,
          solid,
          glow,
          lo,
          isLo: false,
          // (A LANDMARK KEEPS ITS OWN SHAPE FOR LONGER. Something big that there are few of, a floating island, a sea stack,
          //  a ship, is still large on the screen at 350 m, and its change of shape is seen (the owner: "it is super
          //  obvious the model swaps"): nine times its size, up to 900 m. There are few of them: it costs little.)
          lodAt: size > 30 && total <= 40 ? Math.min(900, Math.max(350, size * 9)) : Math.min(350, Math.max(120, size * 6)),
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
   * Each frame: squares of small things too far off to see are not drawn (see `buildSteps`); and nothing further off than shadows
   * are cast (SHADOW_FAR: the cascades end at 1100 m) is drawn into the shadow maps, whose own boxes are wide enough to take in
   * things a long way beyond what they shade.
   */
  cull(cam) {
    if (!this.built || globalThis.__noChunk) return;
    const x = cam.x,
      y = cam.y,
      z = cam.z,
      SHADOW_FAR = 1200;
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
      if (b.lo) {
        // (a little slack between going far and coming back, so a square on the line does not flicker)
        const lo = b.isLo ? d > b.lodAt * 0.9 : d > b.lodAt;
        b.isLo = lo;
        if (b.solid.visible !== (on && !lo)) b.solid.visible = on && !lo;
        if (b.lo.visible !== (on && lo)) b.lo.visible = on && lo;
        if (b.glow && b.glow.visible !== (on || b.lights)) b.glow.visible = on || b.lights;
        continue;
      }
      if (b.far === Infinity) continue;
      if (b.solid.visible !== on) {
        b.solid.visible = on;
        if (b.glow && !b.lights) b.glow.visible = on;
      }
    }
  }

  /**
   * Thin out filler props by drawing only the first fraction of each batch. Placement
   * order is random, so this is an even thinning — and it is instant, no rebuild.
   */
  setDensity(d) {
    for (const b of this.built) {
      if (!b.filler) continue;
      const count = Math.max(1, Math.ceil(b.n * d));
      b.solid.count = count;
      if (b.glow) b.glow.count = count;
      if (b.lo) b.lo.count = count;
    }
  }
}
void Sphere;
