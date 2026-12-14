// HOW A PROP IS DEFINED. Every prop in every world (a tree, a hut, a cargo container) is `def(name, (solid, glow) => { … }, opts)`:
// a function that builds its shape out of boxes, cylinders and the rest (Geo.js). The shape is not made until something asks for
// it, so a build pays only for the props it uses.
//
// Making one is still real work (the biggest are several thousandths of a second each), and asked for in the middle of a build it
// would hold a frame. So a build asks a WORKER THREAD for the props it is about to need (the 'props' job: the worker runs the same
// definitions, and `pack`s each shape as plain numbers), and `take`s what comes back; the first time the prop is then asked for,
// its geometry is put together from those numbers instead of being made here. The same shape, to the bit: it is the same code.
// A prop nobody sent for, or asked for before the worker answered, is made here as it always was.
import { BufferAttribute, BufferGeometry, Box3, Sphere, Vector3 } from 'three';
import { Geo, withLod } from './Geo.js';
import { SURF } from './Surface.js';
import { useDecals } from '../render/DecalTex.js';
import { kindOf } from './Declash.js';

// (a prop with decals has been made on the page: the decal sheet is made, once, and given to the shaders. Not in a worker.)
const ON_PAGE = typeof document !== 'undefined';
const seen = (g) => {
  if (ON_PAGE && g && g.attributes.aDecal) useDecals();
  return g;
};

/** A built prop geometry as plain data; its buffers are added to `transfer` (they are handed over, not copied). */
function packGeo(g, transfer) {
  const a = g.attributes,
    s = g.boundingSphere,
    b = g.boundingBox,
    d = {
      p: a.position.array,
      n: a.normal.array,
      c: a.color.array,
      m: a.aSurf ? a.aSurf.array : null,
      dc: a.aDecal ? a.aDecal.array : null, // (decals: world/Geo.js `decal`)
      i: g.index.array,
      s: [s.center.x, s.center.y, s.center.z, s.radius],
      b: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z],
    };
  transfer.push(d.p.buffer, d.n.buffer, d.c.buffer, d.i.buffer);
  if (d.m) transfer.push(d.m.buffer);
  if (d.dc) transfer.push(d.dc.buffer);
  return d;
}
/** And back: the geometry Geo.build() would have returned. */
function geoOf(d) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(d.p, 3));
  g.setAttribute('normal', new BufferAttribute(d.n, 3));
  g.setAttribute('color', new BufferAttribute(d.c, 3));
  if (d.m) g.setAttribute('aSurf', new BufferAttribute(d.m, 1));
  if (d.dc) g.setAttribute('aDecal', new BufferAttribute(d.dc, 4));
  g.setIndex(new BufferAttribute(d.i, 1));
  g.boundingSphere = new Sphere(new Vector3(d.s[0], d.s[1], d.s[2]), d.s[3]);
  g.boundingBox = new Box3(new Vector3(d.b[0], d.b[1], d.b[2]), new Vector3(d.b[3], d.b[4], d.b[5]));
  return g;
}
/** Is a batch of `count` of something with `tris` triangles heavy enough to be cut into squares and given a far version? (Scatter.buildSteps) */
export const heavyBatch = (count, tris) => count >= 12 && count * tris >= 60000;
/**
 * Does a batch want a far version at all? Every heavy one; and (r14) a LIGHT one of big things, a few hundred triangles a copy or
 * more: a handful of stands or carriers is not worth cutting into squares, but each copy that is further off than its swap
 * distance is drawn in its far shape all the same (Scatter `_swap` does it copy by copy, so an uncut batch costs nothing more).
 */
export const LIGHT_FAR_TRIS = 800;
// (Not plants, trees or animals: the near ferns and palms beside the road were made to be seen close, and their far versions, made
//  for whole forests, are a cruder plant in another green: seen on the owner's card, 13 December. Things built, and rock, only.)
const LIGHT_FAR_KIND = new Set(['built', 'hut', 'mass', 'rock']);
// (r15: a prop whose far version is HAND-MADE (`far:` in its definition, `own`) takes part whatever its kind: only the automatic
//  far version of a plant was the trouble. The Rapids' `fernnear` / `palmnear` have far versions that are the same plant.)
export const wantsFar = (count, tris, name = '', own = false) =>
  heavyBatch(count, tris) || (tris >= LIGHT_FAR_TRIS && count * tris >= 6000 && (own || LIGHT_FAR_KIND.has(kindOf(name))));

/**
 * Start a prop kit: returns [kit, def]. def(name, (solid, glow) => { … }, { cast, tintGlow, anim, glowAnim, mat, lod }) authors
 * one prop. `far: false` for a kit none of whose props has a far version (see `withLod` in Geo.js).
 */
export function propKit({ far = true, surf = null } = {}) {
  const K = {};
  const def = (name, fn, opts = {}) => {
    // (`surf`: what this prop is made of where its colours do not say (world/Surface.js). A kit may give a rule for all
    //  its props, by name: `propKit({ surf: (name) => 'plaster' })`)
    const base = SURF[opts.surf ?? (typeof surf === 'function' ? surf(name) : surf)] ?? 0;
    let built = null,
      lod = null,
      lodGlow = null, // (the far version's glow, or false: none of its own, the near glow is drawn with the far solid)
      sent = null; // (this prop as a worker made it, not yet taken up)
    const make = () => {
      if (!built) {
        if (sent && sent.solid) built = { solid: geoOf(sent.solid), glow: sent.glow ? geoOf(sent.glow) : null };
        else {
          const s = new Geo(),
            g = new Geo();
          s.base = base;
          g.glow = true;
          fn(s, g);
          built = { solid: s.build(), glow: g.empty ? null : g.build(false) };
        }
        seen(built.solid);
        seen(built.glow);
      }
      return built;
    };
    // the far version: built only if asked for, and only kept if it really is much lighter
    const makeLod = () => {
      if (lod === null) {
        if (sent && sent.lod !== undefined) {
          lod = sent.lod ? geoOf(sent.lod) : false;
          lodGlow = sent.lodGlow ? geoOf(sent.lodGlow) : false;
        } else if (typeof opts.far === 'function') {
          // (`far: (solid, glow) => …`: this prop's far version is drawn by hand, not got by leaving small parts out: for a prop
          //  whose detail is all in small parts of about one size, where leaving them out leaves nothing, or everything. A
          //  builder that fills `glow` gives the far version its own lights; one that leaves it empty keeps the near ones.)
          const s = new Geo(),
            g = new Geo();
          s.base = base;
          g.glow = true;
          g.coarse = true; // (its lights' round shapes with half their sides: Geo `coarser`)
          opts.far(s, g);
          lod = s.empty ? false : s.build();
          lodGlow = lod && !g.empty ? g.build(false) : false;
          // (kept only if it is lighter than the near glow: else the near one is drawn, as before)
          const ng = lodGlow && make().glow;
          if (lodGlow && ng && lodGlow.index.count >= ng.index.count) {
            lodGlow.dispose();
            lodGlow = false;
          }
        } else {
          const full = make().solid,
            R = full.boundingSphere.radius,
            lo = withLod({ min: R * 0.05, thin: R * 0.012 }, () => {
              const s = new Geo(),
                g = new Geo();
              s.base = base;
              g.glow = true;
              fn(s, g);
              return s.empty ? null : [s.build(), g.empty ? null : g.build(false)];
            });
          if (lo && lo[0].index.count <= full.index.count * 0.7) {
            lod = lo[0];
            // (its glow: every light the near one has, round ones coarser (Geo `withLod`); kept only if that saves something)
            const ng = make().glow;
            lodGlow = lo[1] && ng && lo[1].index.count < ng.index.count ? lo[1] : false;
            if (lo[1] && !lodGlow) lo[1].dispose();
          } else {
            if (lo) {
              lo[0].dispose();
              if (lo[1]) lo[1].dispose();
            }
            lod = false;
            lodGlow = false;
          }
        }
        seen(lod || null);
        seen(lodGlow || null);
      }
      return lod || null;
    };
    const hasFar = opts.lod === true || typeof opts.far === 'function' || (far && opts.lod !== false); // (`lod: true`: this prop has a far version even in a kit that has none)
    K[name] = {
      get solid() {
        return make().solid;
      },
      get glow() {
        return make().glow;
      },
      get lod() {
        return hasFar ? makeLod() : null;
      },
      /** The far version's own glow (null: the near glow goes with the far solid). Ask for `lod` first. */
      get lodGlow() {
        return hasFar && makeLod() ? lodGlow || null : null;
      },
      get made() {
        return !!built;
      },
      get farMade() {
        return !hasFar || lod !== null;
      },
      // (for tools/decal-audit.mjs: this prop built again, part by part: [solid parts, glow parts]. Nothing in the game calls it.)
      audit() {
        const s = new Geo(),
          g = new Geo();
        s.base = base;
        g.glow = true;
        fn(s, g);
        return [s.partStats(), g.partStats(), s.decals.length + g.decals.length];
      },
      cast: !!opts.cast,
      ownFar: typeof opts.far === 'function', // (its far version is hand-made: worth cutting even a light batch of it into squares for)
      // (`air`: this prop is MEANT to be off the ground, and this is why, in a few words: 'lifters underneath', 'a balloon', 'on the
      //  wing'. Nothing may be in the air without a reason that can be seen, and it must move: tools/float-audit.mjs holds every prop to it)
      air: opts.air || null,
      // (`reach`: metres beyond which a square of these is not drawn at all, lights and all; without it, see Scatter.buildSteps)
      reach: opts.reach || 0,
      // (`lights`: with `reach`, its lights are drawn at any distance all the same. `cell`: cut every batch of it into squares this many
      //  metres across, however light it is, so that the far end of a street of them can be left out while the near end is drawn)
      lights: !!opts.lights,
      cell: opts.cell || 0,
      tintGlow: !!opts.tintGlow,
      anim: opts.anim || null,
      glowAnim: opts.glowAnim || null,
      mat: opts.mat || null,
      /** (in a worker) This prop as plain data, with its far version if a batch of `count` of it would want one. */
      pack(count, transfer, farOnly) {
        const m = make(),
          d = {};
        if (hasFar && wantsFar(count, m.solid.index.count / 3, name, typeof opts.far === 'function')) {
          const lo = makeLod();
          d.lod = lo ? packGeo(lo, transfer) : false;
          d.lodGlow = lo && lodGlow ? packGeo(lodGlow, transfer) : false;
        }
        if (!farOnly) {
          d.solid = packGeo(m.solid, transfer);
          d.glow = m.glow ? packGeo(m.glow, transfer) : null;
        }
        return d;
      },
      /** (on the page) What a worker made of this prop: used the first time the prop is asked for, if that has not happened yet. */
      take(data) {
        if (!built || (lod === null && data.lod !== undefined)) sent = data;
      },
      /** The build is over: whatever was sent and never asked for is let go. */
      drop() {
        sent = null;
      },
    };
  };
  return [K, def];
}
