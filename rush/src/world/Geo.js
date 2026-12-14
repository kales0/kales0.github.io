// Tiny mesh-authoring helper: merge primitives with per-part vertex colours into one
// BufferGeometry. Every scenery prop is built once with this, then drawn instanced.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { fbm3 } from '../core/math.js';
import { SURF, surfOf, DECAL } from './Surface.js';

// (`#settle=0` in the address: no settling at all; `#settle=2`: a thin part steps out WHOLE instead of its face alone (round 17,
//  item 6: the A/B of what `_settle` does to lattices). Default 1: as before.)
const SETTLE = typeof location !== 'undefined' ? +((/[#&]settle=(\d)\b/.exec(location.hash || '') || [])[1] ?? 1) : 1;
const m4 = new Matrix4(),
  q = new Quaternion(),
  e = new Euler(),
  v = new Vector3(),
  s = new Vector3(),
  c = new Color();

export function rgb(col) {
  if (Array.isArray(col)) return col;
  c.set(col);
  return [c.r, c.g, c.b];
}

/**
 * A LIT WINDOW, in the layer of a prop that gives light: a thin pane between 0.6 and 4.5 m each way. Every one is given a
 * number of its own (2 to 201), and the material that draws lit things (render/SurfaceTex.js, `applyWindows`) makes of it
 * a window that is brighter or dimmer than the next, warm or cool, or dark: a street of houses is not a row of identical
 * yellow rectangles. Anything else that gives light is 0, and is drawn as it always was.
 */
let WIN = 0;
const windowOf = (g) => {
  if (g.type !== 'BoxGeometry' || !g.parameters) return 0;
  const d = [g.parameters.width, g.parameters.height, g.parameters.depth].sort((a, b) => a - b);
  if (d[0] > 0.35 || d[1] < 0.6 || d[2] > 4.5) return 0;
  WIN = (WIN * 73 + 41) % 200;
  return 2 + WIN;
};

/**
 * The FAR version of a prop is the same recipe built coarser: while `fn` runs, every Geo (nested ones too) halves the sides of its
 * round shapes and leaves out any part too small or too thin to be seen from where the far version is drawn (`lod.min`: the
 * smallest part worth keeping, `lod.thin`: the narrowest). Same silhouette, same colours, a third of the triangles.
 */
let LOD = null;
export function withLod(lod, fn) {
  const was = LOD;
  LOD = lod;
  try {
    return fn();
  } finally {
    LOD = was;
  }
}
const half = (seg, least) => (LOD ? Math.max(least, Math.ceil(seg / 2)) : seg);

/**
 * A LIGHT IN A FAR VERSION, COARSER (the far version's glow: PropDef `lodGlow`). A glowing ball, drum or lathe made with its own
 * sides is made again with half of them (never under eight round and five up for a ball, six for a drum or lathe): a lamp 300 m off is a few pixels of light, and its
 * sides are not seen. Only if what was passed in is still the shape its numbers say (one turned or moved before it was passed is
 * left as it is: the box round it must agree).
 */
const bb0 = new Vector3(),
  bb1 = new Vector3();
function coarser(g) {
  const P = g.parameters;
  if (!P) return g;
  let h = null;
  // (a ball of light keeps eight sides round and five up, a drum or lathe six round: fewer and it reads as a gem, a diamond,
  //  even far off: tries at three and at five sides turned a pod's round green lamps into diamonds and gems, seen at 200 m)
  if (g.type === 'SphereGeometry' && P.widthSegments > 8)
    h = new SphereGeometry(
      P.radius,
      Math.max(8, Math.ceil(P.widthSegments / 2)),
      Math.max(5, Math.min(P.heightSegments, Math.ceil(P.heightSegments / 2))),
      P.phiStart,
      P.phiLength,
      P.thetaStart,
      P.thetaLength,
    );
  else if (g.type === 'CylinderGeometry' && P.radialSegments > 6)
    h = new CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, Math.max(6, Math.ceil(P.radialSegments / 2)), 1, P.openEnded, P.thetaStart, P.thetaLength);
  else if (g.type === 'LatheGeometry' && P.segments > 6) h = new LatheGeometry(P.points, Math.max(6, Math.ceil(P.segments / 2)), P.phiStart, P.phiLength);
  if (!h) return g;
  g.computeBoundingBox();
  h.computeBoundingBox();
  const a = g.boundingBox,
    b = h.boundingBox,
    tol = 0.2 * Math.max(a.getSize(bb0).length(), 1e-6);
  // (a coarser round shape is a little smaller across; anything moved or turned is far more than that out)
  if (bb1.subVectors(a.min, b.min).length() > tol || bb1.subVectors(a.max, b.max).length() > tol) {
    h.dispose();
    return g;
  }
  g.dispose();
  return h;
}

export class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = []; // (what each vertex is made of: world/Surface.js)
    this.cur = null;
    this.base = 0; // (what it is made of where neither `surf` nor the colour says)
    this.parts = []; // (each thing added: its first vertex, one past its last, and the box it fills: for the shade where parts meet, in build)
    this.i = [];
    this.lod = LOD;
    this.d = null; // (aDecal, four numbers a vertex, only once a decal is laid: u, v, cell, 0 for a decal and 1 for anything else)
    this.decals = []; // (each decal laid: [first vertex, normal x, y, z]: for `_settle`, which carries a decal out with the face under it)
  }

  /** What is added from here on is made of this ('metal', 'wood', … in world/Surface.js), whatever its colour says; null: go by the colour again. */
  surf(name) {
    this.cur = name === null || name === undefined ? null : (SURF[name] ?? 0);
    return this;
  }
  /** Parts added inside `fn` are kept in the automatic far version whatever their size (what something hangs from or stands on). */
  held(fn) {
    const was = this.hold;
    this.hold = true;
    try {
      fn();
    } finally {
      this.hold = was;
    }
    return this;
  }
  /** Merge a geometry transformed by position / rotation / scale, painted one colour (or a top/bottom gradient). */
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, col2 = null) {
    if (this.glow && (this.lod || this.coarse)) g = coarser(g);
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz));
    g.applyMatrix4(m4);
    if (this.lod && !this.glow) {
      // too small or too thin to see from that far: left out. (NOT what gives light: a lamp, a lit window, a sign is seen from
      //  much further than its size says, at night above all; the far version's glow keeps every one, only coarser.)
      g.computeBoundingBox();
      const bb = g.boundingBox,
        d = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].sort((p, q2) => q2 - p);
      // (r16: A LONG THIN PART IS WHAT HOLDS SOMETHING: a crane's cable, a hoist's rope, a balloon's string, a rail, a lamp's post.
      //  Left out, the load, the cloth or the lamp hangs in the air in the far version: the review of round 15 found a dozen such.
      //  So a part at least five times the smallest size kept is kept however thin; and a builder can say so itself: `s.held(fn)`.)
      if (!this.hold && (d[0] < this.lod.min || (d[1] < this.lod.thin && d[0] < this.lod.min * 5))) {
        g.dispose();
        return this;
      }
    }
    const pos = g.attributes.position,
      nor = g.attributes.normal,
      base = this.p.length / 3;
    const a = rgb(col),
      b = col2 ? rgb(col2) : null;
    let y0 = Infinity,
      y1 = -Infinity;
    if (b)
      for (let k = 0; k < pos.count; k++) {
        const yy = pos.getY(k);
        if (yy < y0) y0 = yy;
        if (yy > y1) y1 = yy;
      }
    const own = g.attributes.color, // nested Geo: keep its colours, tinted by `col`
      ownM = g.attributes.aSurf,
      ownD = g.attributes.aDecal,
      sid = this.glow ? windowOf(g) : (this.cur ?? surfOf(col, this.base));
    if (ownD && !this.d) this._decalsOn();
    const bx = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = 0; k < pos.count; k++) {
      const X = pos.getX(k),
        Y = pos.getY(k),
        Z = pos.getZ(k);
      if (X < bx[0]) bx[0] = X;
      if (Y < bx[1]) bx[1] = Y;
      if (Z < bx[2]) bx[2] = Z;
      if (X > bx[3]) bx[3] = X;
      if (Y > bx[4]) bx[4] = Y;
      if (Z > bx[5]) bx[5] = Z;
      this.m.push(ownM && this.cur === null ? ownM.getX(k) || sid : sid);
      if (this.d) {
        if (ownD) this.d.push(ownD.getX(k), ownD.getY(k), ownD.getZ(k), ownD.getW(k));
        else this.d.push(0, 0, 0, 1);
      }
      this.p.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      this.n.push(nor.getX(k), nor.getY(k), nor.getZ(k));
      if (own) this.c.push(own.getX(k) * a[0], own.getY(k) * a[1], own.getZ(k) * a[2]);
      else if (b) {
        const t = (pos.getY(k) - y0) / (y1 - y0 || 1);
        this.c.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      } else this.c.push(a[0], a[1], a[2]);
    }
    const i0 = this.i.length;
    if (g.index) {
      const ix = g.index;
      for (let k = 0; k < ix.count; k++) this.i.push(base + ix.getX(k));
    } else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
    // A MIRRORED PART KEEPS ITS FACES OUTWARD. A scale below nothing on one axis (or on all three) turns every triangle
    // over: the part would be drawn from its far side only and seen through from the near (tools/inside-out.mjs found
    // Frostbite's trestle braces so). Its triangles are turned back.
    if (sx * sy * sz < 0)
      for (let k = i0; k + 2 < this.i.length; k += 3) {
        const t = this.i[k + 1];
        this.i[k + 1] = this.i[k + 2];
        this.i[k + 2] = t;
      }
    this.parts.push([base, base + pos.count, bx, i0, this.i.length]);
    g.dispose();
    return this;
  }
  _decalsOn() {
    this.d = new Array((this.p.length / 3) * 4);
    for (let k = 0; k < this.d.length; k += 4) {
      this.d[k] = this.d[k + 1] = this.d[k + 2] = 0;
      this.d[k + 3] = 1;
    }
  }
  /**
   * A DECAL: one flat quad (two triangles) textured with a cell of the decal sheet (render/DecalTex.js; the cells by name in
   * world/Surface.js, DECAL_NAMES), drawn in the same draw call as the rest of the prop: louvres, grilles, rivet rows, hatches,
   * window frames, stripes, lettering laid ON a face instead of modelled. Centre at x, y, z (on the face), `w` across and `h`
   * up. Options: `n` the way it faces (default [0, 0, 1]); `up` the cell's upward direction (default [0, 1, 0], or [0, 0, 1]
   * when n is ±y); `rot` radians turned about n; `rep` [across, up] times the cell is tiled over it; `col` the tint (white:
   * the cell's own tones; 0.5 in a cell is `col` exactly); `lift` metres off the face (default 0.02). Not a part: no contact
   * shade, never settled against others; it casts no shadow and is kept in the far version. Where coverage is low it is cut
   * out (see DECALS-READY.md for the cells and what reads well). `g.decal(…)` in the glow geometry: the cell times `col` is light.
   */
  decal(cell, w, h, x, y, z, o = {}) {
    const L = typeof cell === 'number' ? cell : DECAL[cell];
    if (L === undefined) throw new Error(`[decal] there is no decal cell '${cell}'`);
    if (!this.d) this._decalsOn();
    let [nx, ny, nz] = o.n || [0, 0, 1];
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    let [ux, uy, uz] = o.up || (Math.abs(ny) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
    // (up laid into the face; right = up x n, so that across runs left to right as one looks AT the face)
    const k = ux * nx + uy * ny + uz * nz;
    ux -= nx * k;
    uy -= ny * k;
    uz -= nz * k;
    let ul = Math.hypot(ux, uy, uz);
    if (ul < 1e-6) {
      [ux, uy, uz] = Math.abs(ny) > 0.9 ? [0, 0, 1] : [0, 1, 0];
      const k2 = ux * nx + uy * ny + uz * nz;
      ux -= nx * k2;
      uy -= ny * k2;
      uz -= nz * k2;
      ul = Math.hypot(ux, uy, uz);
    }
    ux /= ul;
    uy /= ul;
    uz /= ul;
    let rx = uy * nz - uz * ny,
      ry = uz * nx - ux * nz,
      rz = ux * ny - uy * nx;
    const rot = o.rot || 0;
    if (rot) {
      const c0 = Math.cos(rot),
        s0 = Math.sin(rot),
        Rx = rx * c0 + ux * s0,
        Ry = ry * c0 + uy * s0,
        Rz = rz * c0 + uz * s0;
      ux = ux * c0 - rx * s0;
      uy = uy * c0 - ry * s0;
      uz = uz * c0 - rz * s0;
      rx = Rx;
      ry = Ry;
      rz = Rz;
    }
    const lift = o.lift ?? 0.02,
      cx = x + nx * lift,
      cy = y + ny * lift,
      cz = z + nz * lift,
      [ra, rb] = o.rep || [1, 1],
      a = rgb(o.col ?? 0xffffff),
      hw = w / 2,
      hh = h / 2,
      base = this.p.length / 3;
    // (a lit pane laid as a decal in the glow (`windowlit`) is a window like any other: its own number, so its light differs
    //  from the next one's: render/SurfaceTex.js `applyWindows`)
    let sid = 0;
    if (this.glow && (o.window ?? L === DECAL.windowlit)) {
      WIN = (WIN * 73 + 41) % 200;
      sid = 2 + WIN;
    }
    for (const [su, sv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      this.p.push(cx + rx * hw * su + ux * hh * sv, cy + ry * hw * su + uy * hh * sv, cz + rz * hw * su + uz * hh * sv);
      this.n.push(nx, ny, nz);
      this.c.push(a[0], a[1], a[2]);
      this.m.push(sid);
      this.d.push(((su + 1) / 2) * ra, ((sv + 1) / 2) * rb, L, 0);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.decals.push([base, nx, ny, nz]);
    return this;
  }
  box(w, h, d, x, y, z, col, ry = 0, rx = 0, rz = 0) {
    return this.add(new BoxGeometry(w, h, d), col, x, y + h / 2, z, rx, ry, rz);
  }
  /** Box centred on its own origin (for rotated struts). */
  beam(w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) {
    return this.add(new BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz);
  }
  cyl(r1, r2, h, x, y, z, col, seg = 8, rx = 0, rz = 0, col2 = null) {
    return this.add(new CylinderGeometry(r1, r2, h, half(seg, 3)), col, x, y + (rx || rz ? 0 : h / 2), z, rx, 0, rz, 1, 1, 1, col2);
  }
  cone(r, h, x, y, z, col, seg = 8, col2 = null) {
    return this.add(new ConeGeometry(r, h, half(seg, 3)), col, x, y + h / 2, z, 0, 0, 0, 1, 1, 1, col2);
  }
  ball(r, x, y, z, col, sx = 1, sy = 1, sz = 1, seg = 10, col2 = null) {
    return this.add(LOD ? new SphereGeometry(r, half(seg, 5), 3) : new SphereGeometry(r, seg, Math.max(5, seg - 3)), col, x, y, z, 0, 0, 0, sx, sy, sz, col2);
  }
  dome(r, x, y, z, col, sy = 1, seg = 12) {
    return this.add(new SphereGeometry(r, half(seg, 6), LOD ? 3 : 6, 0, Math.PI * 2, 0, Math.PI / 2), col, x, y, z, 0, 0, 0, 1, sy, 1);
  }
  torus(R, r, x, y, z, col, rx = 0, ry = 0, arc = Math.PI * 2, seg = 24) {
    return this.add(new TorusGeometry(R, r, LOD ? 4 : 6, half(seg, 8), arc), col, x, y, z, rx, ry, 0);
  }
  /** Faceted, noise-displaced blob — rocks, boulders, floating islands. */
  rock(r, x, y, z, col, sx = 1, sy = 1, sz = 1, seed = 0, detail = 1, rough = 0.35, col2 = null) {
    const g = new IcosahedronGeometry(1, LOD ? Math.max(0, detail - 1) : detail);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const px = pos.getX(k),
        py = pos.getY(k),
        pz = pos.getZ(k);
      const d = 1 + (fbm3(px * 1.6 + seed, py * 1.6 + seed * 1.7, pz * 1.6, 3) - 0.5) * 2 * rough;
      pos.setXYZ(k, px * d * r, py * d * r, pz * d * r);
    }
    g.computeVertexNormals();
    // (A ROCK IS ROCK. What this makes is a natural stone, a boulder, a crag, and it is given the grain of living rock
    //  whatever its colour is called in the palette: a colour named `stone` is coursed masonry on a wall and was coursed
    //  masonry on every boulder too. The owner, of Frostbite's: "those boulders have a brick texture when they are ..
    //  natural boulders?". Only what is said outright (`surf`), or a colour that is snow, leaf or ground, overrides it.)
    const was = this.cur,
      own = surfOf(col, -1);
    if (was === null && own !== SURF.snow && own !== SURF.foliage && own !== SURF.ground) this.cur = SURF.rock;
    const out = this.add(g, col, x, y, z, 0, seed, 0, sx, sy, sz, col2);
    this.cur = was;
    return out;
  }
  get empty() {
    return this.p.length === 0;
  }
  /**
   * THE SHADE WHERE PARTS MEET. A thing built of parts reads as built, and not as shapes that happen to be near each other,
   * when the light is shut out of the corners where one part meets another: the foot of a post on its deck, the end of a
   * brace in its wall, the leaves in the middle of a crown. The light of the day cannot do that here (nothing in the game
   * casts shade that fine), so it is put into the colours once, when the prop is made: every vertex of a part that lies
   * in or against another part is darkened, and the face it belongs to shades away from it. A part that lies wholly
   * against another (a frame on a wall, a band round a drum) is left alone: it is not in a corner, it is on a surface.
   */
  _shade() {
    const P = this.parts,
      p = this.p,
      c = this.c,
      n = P.length;
    if (n < 2 || n > 900) return;
    const dark = new Uint8Array(p.length / 3);
    for (let i = 0; i < n; i++) {
      const [v0, v1] = P[i];
      let hit = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const b = P[j][2],
          e = 0.02 + 0.01 * Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]),
          a = P[i][2];
        // (boxes that do not come near each other: nothing to do)
        if (a[0] > b[3] + e || a[3] < b[0] - e || a[1] > b[4] + e || a[4] < b[1] - e || a[2] > b[5] + e || a[5] < b[2] - e) continue;
        for (let k = v0; k < v1; k++) {
          if (dark[k]) continue;
          const x = p[k * 3],
            y = p[k * 3 + 1],
            z = p[k * 3 + 2];
          if (x > b[0] - e && x < b[3] + e && y > b[1] - e && y < b[4] + e && z > b[2] - e && z < b[5] + e) {
            dark[k] = 1;
            hit++;
          }
        }
      }
      // (wholly against other parts: on a surface, not in a corner)
      if (hit > (v1 - v0) * 0.8) for (let k = v0; k < v1; k++) dark[k] = 0;
    }
    for (let k = 0; k < dark.length; k++)
      if (dark[k]) {
        c[k * 3] *= 0.7;
        c[k * 3 + 1] *= 0.7;
        c[k * 3 + 2] *= 0.72;
      }
  }
  /**
   * NO TWO FACES IN ONE PLACE. Where a part was laid flush on another (a plate on a wall, a slab on a slab, a frame in the
   * plane of its panel), two faces lie in one plane over the same ground looking the same way: they are drawn at the same
   * depth, and which is seen changes from pixel to pixel and frame to frame (the owner, of a house: "overlapping bits that
   * seemed to have the tris fighting and flickering.. you need to try to ensure we don't have issues like that"). Every
   * such pair is found here (and every pair less than a centimetre apart, which fight as soon as they are some way
   * off), and the part that was added LATER (it is the detail, laid on what was there) is grown out
   * past the earlier by two or three centimetres on that side: every corner of it that lies in the plane moves, so it
   * stays closed. Three parts in one plane step out one beyond the next. (tools/zfight.mjs measures what is left.)
   */
  _settle() {
    const parts = this.parts;
    if (parts.length < 2) return false;
    const P = this.p,
      I = this.i,
      buckets = new Map(), // plane → triangles in it: [part, first index] pairs, flat
      Q = 0.004;
    // A PROP MADE ONE UNIT TALL (or long, or wide) IS STRETCHED WHERE IT IS PLACED: a pier, a trestle, a pillar, a bridge.
    // A centimetre along that axis here is a third of a metre there. Distances are measured as they will be once it is
    // stretched (sixty times, at a guess: some are stretched ten times and some two hundred, and a helper found the first
    // version of this, which did not know, had grown a pier's layers up through the road): `metric(n)` is how much shorter a
    // step along n is here than there.
    const ext = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const part of parts)
      for (let a = 0; a < 3; a++) {
        if (part[2][a] < ext[a]) ext[a] = part[2][a];
        if (part[2][a + 3] > ext[a + 3]) ext[a + 3] = part[2][a + 3];
      }
    const ST = [0, 1, 2].map((a) => (Math.abs(ext[a + 3] - ext[a] - 1) < 0.06 ? 1 / 60 : 1)),
      metric = (nx, ny, nz) => Math.hypot(nx * ST[0], ny * ST[1], nz * ST[2]);
    for (let pi = 0; pi < parts.length; pi++) {
      const i0 = parts[pi][3],
        i1 = parts[pi][4];
      for (let t = i0; t + 2 < i1; t += 3) {
        const a = I[t] * 3,
          b = I[t + 1] * 3,
          c = I[t + 2] * 3,
          ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2],
          vx = P[c] - P[a],
          vy = P[c + 1] - P[a + 1],
          vz = P[c + 2] - P[a + 2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz);
        if (l < 2e-4) continue; // (smaller than a thumbnail)
        nx /= l;
        ny /= l;
        nz /= l;
        const d = nx * P[a] + ny * P[a + 1] + nz * P[a + 2],
          key = ((Math.round(nx * 30) + 30) * 61 + (Math.round(ny * 30) + 30)) * 61 + (Math.round(nz * 30) + 30) + 226981 * (Math.round(d / Q) + 4000000);
        let list = buckets.get(key);
        if (!list) buckets.set(key, (list = []));
        list.push(pi, t);
      }
    }
    // the area two triangles share in their plane is more than nothing? (b clipped by a's edges; early out)
    const A2 = new Float64Array(6),
      share = (ta, tb, nx, ny, nz) => {
        const ax = Math.abs(nx) < 0.9 ? 1 : 0,
          ay = ax ? 0 : 1;
        let ex = ny * 0 - nz * ay,
          ey = nz * ax - nx * 0,
          ez = nx * ay - ny * ax;
        const el = Math.hypot(ex, ey, ez);
        ex /= el;
        ey /= el;
        ez /= el;
        const fx = ny * ez - nz * ey,
          fy = nz * ex - nx * ez,
          fz = nx * ey - ny * ex;
        for (let k = 0; k < 3; k++) {
          const v = I[ta + k] * 3;
          A2[k * 2] = P[v] * ex + P[v + 1] * ey + P[v + 2] * ez;
          A2[k * 2 + 1] = P[v] * fx + P[v + 1] * fy + P[v + 2] * fz;
        }
        let poly = [];
        for (let k = 0; k < 3; k++) {
          const v = I[tb + k] * 3;
          poly.push(P[v] * ex + P[v + 1] * ey + P[v + 2] * ez, P[v] * fx + P[v + 1] * fy + P[v + 2] * fz);
        }
        const sa = Math.sign((A2[2] - A2[0]) * (A2[5] - A2[1]) - (A2[3] - A2[1]) * (A2[4] - A2[0]));
        if (!sa) return 0;
        for (let e = 0; e < 3 && poly.length; e++) {
          const px = A2[e * 2],
            py = A2[e * 2 + 1],
            qx = A2[((e + 1) % 3) * 2],
            qy = A2[((e + 1) % 3) * 2 + 1],
            next = [];
          for (let i = 0; i < poly.length; i += 2) {
            const cx = poly[i],
              cy = poly[i + 1],
              j = (i + 2) % poly.length,
              dx = poly[j],
              dy = poly[j + 1],
              sc = ((qx - px) * (cy - py) - (qy - py) * (cx - px)) * sa,
              sd = ((qx - px) * (dy - py) - (qy - py) * (dx - px)) * sa;
            if (sc >= 0) next.push(cx, cy);
            if (sc >= 0 !== sd >= 0) {
              const k = sc / (sc - sd);
              next.push(cx + (dx - cx) * k, cy + (dy - cy) * k);
            }
          }
          poly = next;
        }
        let area = 0;
        for (let i = 0; i < poly.length; i += 2) {
          const j = (i + 2) % poly.length;
          area += poly[i] * poly[j + 1] - poly[i + 1] * poly[j];
        }
        return Math.abs(area) / 2;
      };
    // which later part fights which earlier one, in which plane. (Part against part, not triangle against triangle: the
    // parts in a plane are first asked whether the boxes they fill there touch, and a pair is settled by the first two of
    // their triangles found to share ground. A plane with hundreds of parts in it, a floor of tiles, costs little.)
    const moves = [], // [part, nx, ny, nz, d of its own face, the plane's table of who fights whom]
      M = 0.013; // (the boxes are flat, and may lie a centimetre apart)
    for (const [key, list] of buckets) {
      // (and the planes a centimetre further out: two faces a hair apart fight as soon as they are some way off)
      const byPart = new Map(); // part → { t: its triangles here, b: the box they fill }
      for (let k = 0; k <= 3; k++) {
        const L = k ? buckets.get(key + 226981 * k) : list;
        if (!L) continue;
        for (let x = 0; x < L.length; x += 2) {
          let e = byPart.get(L[x]);
          if (!e) byPart.set(L[x], (e = { t: [], b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], own: k === 0 }));
          if (k === 0) e.own = true;
          e.t.push(L[x + 1]);
          for (let c = 0; c < 3; c++) {
            const v = I[L[x + 1] + c] * 3;
            for (let a = 0; a < 3; a++) {
              if (P[v + a] < e.b[a]) e.b[a] = P[v + a];
              if (P[v + a] > e.b[a + 3]) e.b[a + 3] = P[v + a];
            }
          }
        }
      }
      if (byPart.size < 2 || byPart.size > 2500) continue;
      const ids = [...byPart.keys()].sort((a, b) => a - b),
        fought = new Map(); // later part → the earlier parts it fights here
      for (let x = 0; x < ids.length; x++) {
        const lo = ids[x],
          A = byPart.get(lo);
        for (let y = x + 1; y < ids.length; y++) {
          const hi = ids[y],
            B = byPart.get(hi);
          if (!A.own && !B.own) continue; // (a pair wholly in the further planes is met from its own plane)
          if (A.b[0] > B.b[3] + M || B.b[0] > A.b[3] + M || A.b[1] > B.b[4] + M || B.b[1] > A.b[4] + M || A.b[2] > B.b[5] + M || B.b[2] > A.b[5] + M) continue;
          let hit = null,
            tests = 0;
          for (let p = 0; p < A.t.length && !hit && tests < 4000; p++) {
            const ta = A.t[p],
              a = I[ta] * 3,
              b = I[ta + 1] * 3,
              c = I[ta + 2] * 3;
            let nx = (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]),
              ny = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]),
              nz = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]);
            const l = Math.hypot(nx, ny, nz);
            nx /= l;
            ny /= l;
            nz /= l;
            const d = nx * P[a] + ny * P[a + 1] + nz * P[a + 2],
              mt = metric(nx, ny, nz);
            for (let q = 0; q < B.t.length; q++) {
              const v = I[B.t[q]] * 3,
                db = nx * P[v] + ny * P[v + 1] + nz * P[v + 2];
              if (Math.abs(db - d) > 0.012 * mt) continue;
              tests++;
              if (share(ta, B.t[q], nx, ny, nz) < 0.0004) continue;
              hit = [hi, nx, ny, nz, db, fought];
              break;
            }
          }
          if (!hit) continue;
          const got = fought.get(hi);
          if (got) got.add(lo);
          else {
            fought.set(hi, new Set([lo]));
            moves.push(hit);
          }
        }
      }
    }
    if (!moves.length) return false;
    // (how far each steps out: the least number of steps that none of the earlier parts it fights in that plane has taken.
    //  A flight of stairs, each step overlapping the next, alternates one and two; it does not climb for ever.)
    const steps = new Map(),
      stepOf = (m) => {
        if (steps.has(m)) return steps.get(m);
        steps.set(m, 1);
        const taken = new Set([0]);
        for (const lo of m[5].get(m[0])) for (const o of moves) if (o !== m && o[0] === lo && o[5] === m[5]) taken.add(stepOf(o));
        let s = 1;
        while (taken.has(s) && s < 6) s++;
        steps.set(m, s);
        return s;
      };
    const carried = new Set(),
      whole = new Set();
    for (const m of moves) {
      const [pi, nx, ny, nz, d] = m,
        bx = parts[pi][2],
        size = Math.hypot(bx[3] - bx[0], bx[4] - bx[1], bx[5] - bx[2]),
        mt = metric(nx, ny, nz),
        out = Math.min(0.03, Math.max(0.014, size * 0.004)) * stepOf(m) * mt,
        tol = Math.min(0.0035, 0.004 * mt);
      if (Geo.settleMode === 2) {
        // (a thin part (a brace, a rail, a bar) stepped out by its face alone grows by the step on each fighting side, pass after
        //  pass: a 2 cm brace became 10. Thin along the normal: the whole part steps instead, once a pass, and keeps its size)
        let lo = Infinity,
          hi = -Infinity;
        for (let v = parts[pi][0]; v < parts[pi][1]; v++) {
          const e = nx * P[v * 3] + ny * P[v * 3 + 1] + nz * P[v * 3 + 2];
          if (e < lo) lo = e;
          if (e > hi) hi = e;
        }
        if (hi - lo < 0.15 * mt) {
          if (whole.has(pi)) continue;
          whole.add(pi);
          for (let v = parts[pi][0]; v < parts[pi][1]; v++) {
            P[v * 3] += nx * out;
            P[v * 3 + 1] += ny * out;
            P[v * 3 + 2] += nz * out;
          }
          continue;
        }
      }
      for (let v = parts[pi][0]; v < parts[pi][1]; v++) {
        const q = v * 3;
        if (Math.abs(nx * P[q] + ny * P[q + 1] + nz * P[q + 2] - d) < tol) {
          P[q] += nx * out;
          P[q + 1] += ny * out;
          P[q + 2] += nz * out;
        }
      }
      // (A DECAL LAID ON A FACE THAT HAS STEPPED OUT GOES WITH IT: it was laid `lift` off that face, and would otherwise be
      //  left under it. A decal whose middle lies on the face's part, facing its way, a few centimetres off its plane.)
      for (const dc of this.decals) {
        if (carried.has(dc) || dc[1] * nx + dc[2] * ny + dc[3] * nz < 0.97) continue;
        const v0 = dc[0] * 3;
        let mx = 0,
          my = 0,
          mz = 0;
        for (let k = 0; k < 4; k++) {
          mx += P[v0 + k * 3] / 4;
          my += P[v0 + k * 3 + 1] / 4;
          mz += P[v0 + k * 3 + 2] / 4;
        }
        const off = nx * mx + ny * my + nz * mz - d;
        if (off < -0.002 || off > 0.08) continue;
        const e = 0.01;
        if (mx < bx[0] - e || mx > bx[3] + e || my < bx[1] - e || my > bx[4] + e || mz < bx[2] - e || mz > bx[5] + e) continue;
        carried.add(dc);
        for (let k = 0; k < 4; k++) {
          P[v0 + k * 3] += nx * out;
          P[v0 + k * 3 + 1] += ny * out;
          P[v0 + k * 3 + 2] += nz * out;
        }
      }
    }
    return true;
  }
  /**
   * FOR tools/decal-audit.mjs: every part as [triangles, longest side, thickness, cx, cy, cz]. Thickness is the part's extent
   * along the normal of its largest triangle, so a plate lying at any angle is seen as a plate.
   */
  partStats() {
    const out = [],
      p = this.p;
    for (const [v0, v1, bx, i0, i1] of this.parts) {
      let best = 0,
        nx = 0,
        ny = 1,
        nz = 0;
      for (let k = i0; k + 2 < i1; k += 3) {
        const a = this.i[k] * 3,
          b = this.i[k + 1] * 3,
          c = this.i[k + 2] * 3,
          ux = p[b] - p[a],
          uy = p[b + 1] - p[a + 1],
          uz = p[b + 2] - p[a + 2],
          wx = p[c] - p[a],
          wy = p[c + 1] - p[a + 1],
          wz = p[c + 2] - p[a + 2],
          x = uy * wz - uz * wy,
          y = uz * wx - ux * wz,
          z = ux * wy - uy * wx,
          A = x * x + y * y + z * z;
        if (A > best) {
          best = A;
          nx = x;
          ny = y;
          nz = z;
        }
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      let lo = Infinity,
        hi = -Infinity;
      for (let v = v0; v < v1; v++) {
        const d = (p[v * 3] * nx + p[v * 3 + 1] * ny + p[v * 3 + 2] * nz) / l;
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
      const r = (n) => Math.round(n * 1000) / 1000;
      out.push([
        (i1 - i0) / 3,
        r(Math.max(bx[3] - bx[0], bx[4] - bx[1], bx[5] - bx[2])),
        r(hi - lo),
        r((bx[0] + bx[3]) / 2),
        r((bx[1] + bx[4]) / 2),
        r((bx[2] + bx[5]) / 2),
      ]);
    }
    return out;
  }
  /** `shade`: false for geometry that gives its own light (a lamp is not darker where it meets its bracket). */
  build(shade = true) {
    if (shade && !this._shaded) {
      this._shaded = true;
      this._shade();
    }
    if (!this._settled) {
      this._settled = true;
      // (a part that steps out can land in the plane of a third: again, until nothing moves, three times at most)
      for (let pass = 0; pass < 3 && Geo.settleMode && this._settle(); pass++);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute('aSurf', new BufferAttribute(new Uint8Array(this.m), 1));
    if (this.d) g.setAttribute('aDecal', new BufferAttribute(new Float32Array(this.d), 4));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/**
 * A natural arch of rock (or ice), standing in the XY plane with its feet on y = 0 and its legs carried on down below
 * that, so it can be sunk into whatever ground it stands on. Not a bent tube: the legs are thick and flare, one more than
 * the other, the crown thins, the outside steps back in ledges where the beds of rock change, and every face is flat and
 * takes the colour of the bed it was cut from. The opening is never narrower than `inner`.
 * Colours are multipliers (near white), so the same arch can be tinted where it is placed.
 */
export function archGeo({
  seed = 1,
  inner = 21,
  thick = 7,
  deep = 4.2,
  legs = 14,
  rings = 34,
  sides = 8,
  strata = 3.2,
  lean = 0.3,
  rough = 1,
  ledge = 1.1,
  pal = [
    [1, 1, 1],
    [0.8, 0.76, 0.72],
    [0.6, 0.54, 0.5],
    [0.92, 0.9, 0.84],
  ],
} = {}) {
  const R0 = inner + thick,
    L = legs / R0,
    P = [],
    nz = (a, k) => fbm3(a * 1.7 + seed, k * 3.1, seed * 0.37, 3) - 0.5,
    sq = (v) => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let i = 0; i <= rings; i++) {
    const a = -L + ((Math.PI + 2 * L) * i) / rings,
      ac = Math.max(0, Math.min(Math.PI, a)),
      foot = a < 0 || a > Math.PI ? 1 : Math.abs(Math.cos(a)) ** 1.6,
      crown = Math.sin(ac) ** 4;
    const ri = inner + 0.3 + (nz(a, 1) + 0.5) * 1.6 * rough,
      th = (thick + thick * 0.9 * foot - thick * 0.3 * crown + nz(a, 2) * thick * 0.7 * rough) * (1 + lean * Math.cos(ac)),
      dp = deep + deep * 0.8 * foot + nz(a, 3) * deep * 0.6 * rough;
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const f = (j / sides) * 6.2832 + 0.39,
        c = Math.cos(f),
        sn = Math.sin(f),
        jit = (fbm3(i * 0.9 + seed, j * 1.3, 4.2, 2) - 0.5) * 1.6 * rough;
      const zz = dp * sq(sn),
        bed = (yy) => ledge * (((Math.floor((yy + zz * 0.15) / strata) % 3) + 3) % 3) * 0.5,
        r0 = ri + th * 0.5 * (1 + sq(c));
      const rad = r0 + (c > 0.2 ? bed(a < 0 ? a * R0 : a > Math.PI ? -(a - Math.PI) * R0 : Math.sin(a) * r0) : 0) + jit * (c > -0.3 ? 1 : 0.12),
        z = zz + jit * 0.5;
      ring.push(a < 0 ? [rad, a * R0, z] : a > Math.PI ? [-rad, -(a - Math.PI) * R0, z] : [Math.cos(a) * rad, Math.sin(a) * rad, z]);
    }
    P.push(ring);
  }
  const pos = [],
    col = [],
    mid = (i) => {
      const r = P[i];
      let x = 0,
        y = 0;
      for (const q of r) {
        x += q[0];
        y += q[1];
      }
      return [x / sides, y / sides];
    };
  for (let i = 0; i < rings; i++) {
    const m0 = mid(i),
      m1 = mid(i + 1),
      mx = (m0[0] + m1[0]) / 2,
      my = (m0[1] + m1[1]) / 2;
    for (let j = 0; j < sides; j++) {
      const A = P[i][j],
        B = P[i][(j + 1) % sides],
        C = P[i + 1][(j + 1) % sides],
        D = P[i + 1][j];
      const cx = (A[0] + B[0] + C[0] + D[0]) / 4,
        cy = (A[1] + B[1] + C[1] + D[1]) / 4,
        cz = (A[2] + B[2] + C[2] + D[2]) / 4;
      // which way is out? away from the middle of the limb
      const ux = C[0] - A[0],
        uy = C[1] - A[1],
        uz = C[2] - A[2],
        vx = D[0] - B[0],
        vy = D[1] - B[1],
        vz = D[2] - B[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nzz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nzz) || 1;
      nx /= nl;
      ny /= nl;
      nzz /= nl;
      const flip = nx * (cx - mx) + ny * (cy - my) + nzz * cz < 0,
        q = flip ? [A, D, C, A, C, B] : [A, B, C, A, C, D];
      if (flip) {
        ny = -ny;
      }
      const band = Math.floor((cy + (fbm3(cx * 0.08 + seed, 1.3, cz * 0.08, 2) - 0.5) * strata * 1.3) / strata),
        c0 = pal[((band % pal.length) + pal.length) % pal.length];
      const k = (0.86 + 0.14 * ny) * (0.975 + 0.05 * fbm3(i * 2.1, j * 1.7, seed, 1));
      for (const v of q) {
        pos.push(v[0], v[1], v[2]);
        col.push(c0[0] * k, c0[1] * k, c0[2] * k);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A HIP ROOF: `w` by `d` at the eaves, `h` high, with a ridge `ridge` long along x; its foot on y = 0, flat faces, no
 * underside (it sits on its eaves). (A pyramid turned an eighth of a turn and then stretched is not this: stretching it
 * after turning it skews it, and the house it was on had a roof that missed its own corners. The owner saw it.)
 */
export function hipGeo(w, d, h, ridge = Math.max(0, w - d)) {
  const A = [-w / 2, 0, -d / 2],
    B = [w / 2, 0, -d / 2],
    C = [w / 2, 0, d / 2],
    D = [-w / 2, 0, d / 2],
    R1 = [-ridge / 2, h, 0],
    R2 = [ridge / 2, h, 0],
    tris = [D, C, R2, D, R2, R1, B, A, R1, B, R1, R2, C, B, R2, A, D, R1],
    g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A TONGUE OF FLAME, standing on its origin: a belly low down, a waist, and a tip that leans over and curls (never a cone: the
 * owner, more than once: "no fire as cones"). `h` high, `r` across the belly, `lean` how far the tip is carried over (a part
 * of h, towards +X), `twist` radians of turn from foot to tip. Several of different heights, leans and colours, one inside
 * another, are a fire.
 */
export function flameGeo(h = 3, r = 0.6, lean = 0.18, twist = 0.9, seg = 6, light = false) {
  // (`light`: five rings and not eight, for a flame there are hundreds of)
  const pts = (
    light
      ? [
          [0.0, 0.0],
          [1.0, 0.2],
          [0.62, 0.52],
          [0.24, 0.82],
          [0.0, 1.0],
        ]
      : [
          [0.0, 0.0],
          [0.62, 0.05],
          [1.0, 0.2],
          [0.92, 0.36],
          [0.6, 0.55],
          [0.42, 0.7],
          [0.2, 0.86],
          [0.0, 1.0],
        ]
  ).map(([x, y]) => new Vector2(Math.max(0.0001, x * r), y * h));
  const g = new LatheGeometry(pts, seg),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h,
      a = twist * t,
      x = p.getX(i),
      z = p.getZ(i),
      c = Math.cos(a),
      sn = Math.sin(a);
    p.setXYZ(i, x * c - z * sn + lean * h * t * t, p.getY(i), x * sn + z * c + lean * h * 0.35 * t * t * t);
  }
  g.computeVertexNormals();
  return g;
}

// (the A/B switch above, readable and settable for the review: `__Geo.settleMode`)
Geo.settleMode = SETTLE;
if (typeof window !== 'undefined') window.__Geo = Geo;
