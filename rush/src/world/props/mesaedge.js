// THE MESA'S EDGES: BEDDED SANDSTONE OVER THE LAND'S STEEP WALLS (Solstice, r13).
// THE COORDINATOR, from the review on the owner's card (issues/solstice-gpu2.md, item (a)): the Cliffhanger mesa's edges at
// s 12960-13900 were "shards of plain brown slab". Two things made them: the Cliffhanger ridge ran 180 m past the edge of the
// grid of the mesa it was part of, so its north end stopped in a straight cut, a thin brown shell seen edge on from the road as
// it comes south at s 12960-13440 (and the plateau's south end was cut the same way at z -491); and every wall of it is the land's
// grid, cells eleven by twenty-three metres, so a wall 140 m high was one or two flat facets of one brown.
// The ridge is now an island of its own whose grid holds all of it (Solstice.js `_mesa`); and over its walls this lays a skin
// of horizontal beds (the Jade Rapids' `cliffSkin`, props/cliffskin.js, along lines laid out round the ridge: undercut, wall,
// lip standing out over the undercut with its shadow, ledge), recoloured here to the mesa's own sandstone: each bed its own
// shade of red-brown, a pale band every few beds, the undercuts dark, the ledges dusted with pale sand and dry scrub. Then: a
// talus of fallen blocks at the wall's foot (the land itself carries a scree apron there: the height function) and a few
// shrubs clinging to the ledges. Shape, cost and far versions are cliffSkin's own (pieces 60 m long, far beyond 170 m).
import { cliffSkin } from './cliffskin.js';
import { fbm3 } from '../../core/math.js';

const lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2);
// the mesa's beds (the land's own rock colour 0xb5623c among them, so the skin and the land meet in one rock)
const BEDS = [0xb5623c, 0xc0714a, 0x9e5034, 0xb86a44, 0xa95a3a, 0xc8835a].map(lin),
  PALE = lin(0xd9a676), // (a pale bed every few: the band a mesa is known by)
  SCRUB = lin(0x8a7d4a), // (the ledges: dust and dry scrub)
  REF = 0.2; // (the luminance of cliffSkin's own grey-green rock, which carries the shading of each row: undercut dark, lip lit)

/** The bed colour at height y (world): beds about 6.5 m thick, a pale one in every five or so. */
export function bedColour(y, seed = 0) {
  const b = Math.floor((y + 1.1) / 6.5),
    h = Math.abs((Math.sin(b * 78.233 + seed * 12.9898) * 43758.5453) % 1);
  return b % 5 === 2 ? PALE : BEDS[Math.floor(h * BEDS.length) % BEDS.length];
}

/** Recolour a skin made by cliffSkin (an array of LODs) to the mesa's sandstone, keeping its shading row by row. */
function recolour(lods, seed) {
  for (const lod of lods)
    for (const lv of lod.levels) {
      const m = lv.object;
      if (!m.isMesh) continue;
      const P = m.geometry.getAttribute('position'),
        C = m.geometry.getAttribute('color'),
        oy = lod.position.y;
      for (let i = 0; i < C.count; i++) {
        const r = C.getX(i),
          g = C.getY(i),
          b = C.getZ(i),
          L = 0.3 * r + 0.59 * g + 0.11 * b,
          moss = Math.min(1, Math.max(0, (g / Math.max(1e-3, r) - 1.35) / 1.2)),
          y = P.getY(i) + oy,
          n = fbm3(P.getX(i) * 0.04 + lod.position.x * 0.04, y * 0.09, seed, 2),
          base = bedColour(y, seed),
          k = (L / REF) * (0.9 + 0.2 * n),
          s = moss * 0.7;
        C.setXYZ(i, (base[0] * (1 - s) + SCRUB[0] * s) * k, (base[1] * (1 - s) + SCRUB[1] * s) * k, (base[2] * (1 - s) + SCRUB[2] * s) * k);
      }
      C.needsUpdate = true;
    }
}

/**
 * Points on the skin's ledges where something can root (a shrub): world positions of upward-facing vertices of the near meshes
 * between `y0` and `y1`, at most `n` of them, spread out.
 */
function ledges(lods, rng, n, y0, y1) {
  const out = [];
  for (const lod of lods) {
    const m = lod.levels[0].object,
      P = m.geometry.getAttribute('position'),
      N = m.geometry.getAttribute('normal');
    const cand = [];
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) + lod.position.y;
      if (N.getY(i) > 0.75 && y > y0 && y < y1) cand.push(i);
    }
    for (let k = 0; k < 2 && cand.length; k++) {
      const i = cand[Math.floor(rng() * cand.length)];
      out.push([P.getX(i) + lod.position.x, P.getY(i) + lod.position.y, P.getZ(i) + lod.position.z]);
    }
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, n);
}

/**
 * Dress a wall: `lines` are cliffSkin lines ({ p0, along, out, len, skip, near }) laid in front of the wall looking into it.
 *  (a line may carry its own `steep` (the rise in 3 m that counts as a wall), `band` and `reach`)
 *  o: { seed, band, step, reach, steep, shrubs (how many), rng, add(prop, x, y, z, ry, s), ground(x, z) }
 */
export function* mesaEdge(S, lines, o) {
  const all = [];
  let seed = o.seed || 1;
  for (const line of lines) {
    const lods = yield* cliffSkin(S, 0, 0, {
      seed: seed++,
      crest: true,
      step: o.step || 4,
      reach: line.reach || o.reach || 150,
      steep: line.steep || o.steep || 3,
      band: line.band || o.band,
      line,
    });
    recolour(lods, seed);
    all.push(...lods);
  }
  // shrubs on the ledges (each a little one, rooted in the ledge: sunk a few centimetres into it)
  if (o.add && o.shrubs)
    for (const [x, y, z] of ledges(all, o.rng, o.shrubs, o.band[0] + 14, o.band[1] - 6)) o.add('bush', x, y - 0.15, z, o.rng() * 6.283, 0.5 + o.rng() * 0.5);
  return all;
}
