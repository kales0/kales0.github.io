import { spent, slots } from '../core/Slice.js';

const SL = slots(5); // (one count for each loop below that asks whether its time is up: core/Slice.js)
// PROPS INSIDE PROPS. Scatter puts tens of thousands of things down, each by its own rule, and some land inside others: a fern in a
// boulder, a tree through a hut. This goes through every upright placement as a stack of flat boxes (five slabs of its shape),
// finds the pairs that are well into each other, and says which of each pair is to go (the lesser thing: plants before rocks before
// trees before huts), or, where both are things that were put there on purpose, reports the pair for a person to look at
// (tools/clash-audit.mjs). It is arithmetic on plain numbers and nothing else, so it is a JOB (jobs/index.js, 'declash'): done on a
// worker thread while the page goes on drawing, or, where there are no workers, here, a few milliseconds at a time.
// (`floatrock`, `seastack`: rocks that things are stood on on purpose, palms on a stack, a mushroom and a crowd on a floating
//  rock. As rocks they lost to the trees planted in them, and were taken out from under them: the review of 11 December.)
export const KIND = [
  [
    'skip',
    /floatrock|seastack|line|bunting|garland|x_pier|x_boardpost|x_ahead|x_fork|x_gantry|x_hole|x_spout|x_hoop|x_coil|beamring|bolt|cascade|ports|casemate|colspot|coleye|colknob|veilrock|belly|aqarch|^rib|ribarch|vertebra|skull|jawbone|trestle|^pier|wallslab|roofslab|spantower|roadpod|engine|weirstake|millwheel|wing$/,
  ],
  [
    'mass',
    /cliffhouse|cliffhall|clifftower|shadesail|slab|adobe|carrier|deckstand|fighter|gantry|blowhole|lavamouth|whirligig|radar|bridge|turret|quay|dock|wharf/,
  ],
  ['hut', /stilthouse|sampan|shanty|^hut|house$|junk$|boat$|stall|tent/],
  ['creature', /mammoth|whale|seal|penguin|fish|macaw|turtle|drake|leviathan|bird|jelly|crab|koi|dragon|tern|walrus|bear|yak|llama|camel/],
  ['tree', /tree|kapok|palm|mangrove|cypress|mushroom|tentacle|cactus|pine|fir$|joshua|baobab/],
  ['low', /fern|reed|bush|bloom|lily|grass|coral|pod|flower|agave|shrub|moss$|log$|crate|barrel|net$|rack/],
  ['rock', /rock|boulder|karst|stone|berg|hummock|floe(?!stand)|serac|spire|stalag|crag|scree|cairn|growler|seastack|mesa|butte|bonepile/],
];
export const kindOf = (n) => {
    for (const [k, re] of KIND) if (re.test(n)) return k;
    return 'built';
  },
  RANK = { low: 1, rock: 2, tree: 3, hut: 4, built: 5, mass: 5, creature: 5 };
// (`mass`: things built into and on top of each other on purpose: a cliff town, a ship and what stands on its deck. `hut`: a house or a boat put down by the dozen, which can be taken out like a tree if it lands in something)
const fine = (a, b) =>
  (a === 'mass' && (b === 'mass' || b === 'built' || b === 'creature')) ||
  (b === 'mass' && (a === 'built' || a === 'creature')) ||
  (a === b && a !== 'built' && a !== 'creature' && a !== 'hut') ||
  (a === 'low' && b !== 'built' && b !== 'creature') ||
  (b === 'low' && a !== 'built' && a !== 'creature');

/**
 * batches: [{ prop, mats }] (mats: 16 numbers a placement, as Scatter keeps them); shapes: { prop: { y0, dy, sl } | null } for every
 * prop that is not `skip`. A generator (it yields every few milliseconds); returns { out: { removed, look }, dead: [[batch index,
 * Int32Array of the offsets into its mats that are to go]] }.
 */
export function* declashSteps(batches, shapes) {
  // every placement that stands upright, as boxes in the world
  const all = [],
    cell = 36,
    grid = new Map();
  for (const b of batches) {
    if (spent(SL[0])) yield;
    const kind = kindOf(b.prop);
    if (kind === 'skip') continue;
    const sh = shapes[b.prop];
    if (!sh) continue;
    const M = b.mats;
    for (let i = 0; i < M.length; i += 16) {
      if (spent(SL[1])) yield;
      const sy = Math.hypot(M[i + 4], M[i + 5], M[i + 6]);
      if (sy < 1e-6 || Math.abs(M[i + 5]) / sy < 0.92) continue;
      const o = { b, i, kind, prop: b.prop, dead: false, bx: [], r: 0, x: M[i + 12], z: M[i + 14] };
      sh.sl.forEach((q, k) => {
        if (!q) return;
        const cx = (q[0] + q[1]) / 2,
          cz = (q[2] + q[3]) / 2,
          hx = (q[1] - q[0]) / 2,
          hz = (q[3] - q[2]) / 2,
          ya = M[i + 13] + M[i + 5] * (sh.y0 + k * sh.dy),
          yb = M[i + 13] + M[i + 5] * (sh.y0 + (k + 1) * sh.dy);
        const X = M[i] * cx + M[i + 8] * cz + M[i + 12],
          Z = M[i + 2] * cx + M[i + 10] * cz + M[i + 14],
          ax = M[i] * hx,
          az = M[i + 2] * hx,
          bx = M[i + 8] * hz,
          bz = M[i + 10] * hz;
        o.bx.push([Math.min(ya, yb), Math.max(ya, yb), X, Z, ax, az, bx, bz, Math.min(Math.hypot(ax, az), Math.hypot(bx, bz))]);
        o.r = Math.max(o.r, Math.hypot(X - o.x, Z - o.z) + Math.hypot(ax, az) + Math.hypot(bx, bz));
      });
      if (!o.bx.length) continue;
      all.push(o);
      for (let gx = Math.floor((o.x - o.r) / cell); gx <= Math.floor((o.x + o.r) / cell); gx++) {
        if (spent(SL[2])) yield;
        for (let gz = Math.floor((o.z - o.r) / cell); gz <= Math.floor((o.z + o.r) / cell); gz++) {
          const key = gx * 100003 + gz;
          (grid.get(key) || grid.set(key, []).get(key)).push(o);
        }
      }
    }
  }
  // how far two flat boxes are into each other (0 if they are not): separating axes, in plan
  const into = (A, B) => {
    let pen = 1e9;
    for (const [ux, uz] of [
      [A[4], A[5]],
      [A[6], A[7]],
      [B[4], B[5]],
      [B[6], B[7]],
    ]) {
      const l = Math.hypot(ux, uz);
      if (l < 1e-6) continue;
      const nx = ux / l,
        nz = uz / l;
      const ra = Math.abs(A[4] * nx + A[5] * nz) + Math.abs(A[6] * nx + A[7] * nz),
        rb = Math.abs(B[4] * nx + B[5] * nz) + Math.abs(B[6] * nx + B[7] * nz),
        d = ra + rb - Math.abs((B[2] - A[2]) * nx + (B[3] - A[3]) * nz);
      if (d <= 0) return 0;
      if (d < pen) pen = d;
    }
    return pen;
  };
  const out = { removed: {}, look: {} },
    seen = new Set();
  for (const list of grid.values()) {
    if (spent(SL[3])) yield;
    for (let p1 = 0; p1 < list.length; p1++) {
      if (spent()) yield;
      for (let p2 = p1 + 1; p2 < list.length; p2++) {
        const A = list[p1],
          B = list[p2];
        if (A.dead || B.dead || fine(A.kind, B.kind)) continue;
        const dx = A.x - B.x,
          dz = A.z - B.z,
          R = A.r + B.r;
        if (dx * dx + dz * dz > R * R) continue;
        let deep = 0,
          need = 1e9;
        for (const a of A.bx)
          for (const c of B.bx) {
            if (Math.min(a[1], c[1]) - Math.max(a[0], c[0]) < 0.4) continue;
            const d = into(a, c);
            if (d > deep) {
              deep = d;
              need = Math.max(0.5, 0.35 * 2 * Math.min(a[8], c[8]));
            }
          }
        if (deep < need) continue;
        const ra = RANK[A.kind],
          rb = RANK[B.kind];
        let lose = ra < rb ? A : rb < ra ? B : A.r < B.r ? A : B,
          win = lose === A ? B : A;
        if (RANK[lose.kind] <= 4 && lose.r > 3 * win.r && RANK[win.kind] <= 4) {
          const t = lose;
          lose = win;
          win = t;
        } // (a sapling in a mountain: it is the sapling that is in the wrong place)
        if (RANK[lose.kind] <= 4) {
          lose.dead = true;
          const k = lose.prop + ' in ' + win.prop;
          out.removed[k] = (out.removed[k] || 0) + 1;
        } else {
          const id = A.b.prop + A.i + '/' + B.b.prop + B.i;
          if (seen.has(id)) continue;
          seen.add(id);
          if (deep < Math.max(1.2, 2 * need)) continue;
          const k = [A.prop, B.prop].sort().join(' in '),
            r = out.look[k] || (out.look[k] = { n: 0, deep: 0, at: '' });
          r.n++;
          if (deep > r.deep) {
            r.deep = +deep.toFixed(1);
            r.at = Math.round(A.x) + ',' + Math.round(A.b.mats[A.i + 13]) + ',' + Math.round(A.z);
          }
        }
      }
    }
  }
  const dead = new Map();
  for (const o of all) {
    if (spent(SL[4])) yield;
    if (o.dead) (dead.get(o.b) || dead.set(o.b, []).get(o.b)).push(o.i);
  }
  return { out, dead: [...dead].map(([b, list]) => [batches.indexOf(b), Int32Array.from(list)]) };
}
/** The same in one go (what the worker does). */
export function declashAll(batches, shapes) {
  const g = declashSteps(batches, shapes);
  let r;
  do r = g.next();
  while (!r.done);
  return r.value;
}
