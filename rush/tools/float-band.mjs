// Is anything touching nothing, in ONE STRIP of the world?  BN=4 BI=0 node tools/float-band.mjs <track> [quiet]   (then BI=1, 2, 3)
// The audit of tools/float-audit.mjs for a world too big to do whole in memory: the world is cut into BN strips by x, and only the things
// standing in strip BI are judged (whatever is within 40 m of the strip is still sampled, so what they touch is there). Without BN: the whole world.
// The rule: every solid thing in a world touches something: the ground, the water, a road, a building, another prop that itself
// touches something. Not "is there road near it": its own surface, flush (within about 0.4 m) to another surface, anywhere on
// it: a stall stands, a sign is fixed by its back, a lantern hangs from its bracket, a house is built into the cliff.
// The one way out is a reason that can be SEEN: a prop that is meant to be in the air says why (`air: 'lifters underneath'` in its
// definition) and must move (`anim`), and things a show moves are listed for a person to judge. Everything else that touches
// nothing is a fault, listed by prop with how many, where, and how far above what is under it.
// How: every prop instance and every one-off mesh is sampled all over its surface into a grid of 0.3 m boxes; two things that
// put a sample in the same or neighbouring boxes touch; so does a sample at or under the ground, in a road's slab, or in the water.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, quiet] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--js-flags=--max-old-space-size=3500'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
const out = await page.evaluate(([BI, BN]) => {
  const g = window.__game,
    S = g.world.scenery,
    VOX = 0.3,
    EPS = 0.3,
    K = 65536,
    sea = S.seaLevel ?? S.sea ?? 0,
    // (a world may have solid ground the land's own height does not know of: walls of rock built where land cannot stand.
    //  It says so with `_hAt(x, z)`, and that is the ground here)
    hAt = typeof S._hAt === 'function' ? (x, z) => S._hAt(x, z) : (x, z) => S.groundAt(x, z, -1e9);
  let bx0 = 1e9, bx1 = -1e9;
  for (const b of S.sc.batches.values()) for (let i = 12; i < b.mats.length; i += 16) { bx0 = Math.min(bx0, b.mats[i]); bx1 = Math.max(bx1, b.mats[i]); }
  const blo = BI === 0 ? -1e9 : bx0 + ((bx1 - bx0) * BI) / BN, bhi = BI === BN - 1 ? 1e9 : bx0 + ((bx1 - bx0) * (BI + 1)) / BN, MARG = 40;
  // ── the roads, drawn into a plan of 2.5 m squares: the heights of every road surface over each square ──
  const RC = 2.5,
    road = new Map(),
    stamp = (x, y, z) => {
      const k = Math.floor(x / RC) + 32768 + (Math.floor(z / RC) + 32768) * K,
        a = road.get(k);
      if (!a) road.set(k, [y]);
      else if (!a.some((h) => Math.abs(h - y) < 0.3)) a.push(y);
    };
  for (const T of [g.track, ...(g.track.routes || [])]) {
    const n = T.count;
    for (let i = 0; i < n; i++) {
      if (!(T.flags[i] & 1)) continue;
      const j = Math.min(n - 1, i + 1),
        hw = T.halfWidth[i] + 1.5;
      for (const f of [0, 0.5]) {
        const px = T.pos[i * 3] + (T.pos[j * 3] - T.pos[i * 3]) * f,
          py = T.pos[i * 3 + 1] + (T.pos[j * 3 + 1] - T.pos[i * 3 + 1]) * f,
          pz = T.pos[i * 3 + 2] + (T.pos[j * 3 + 2] - T.pos[i * 3 + 2]) * f;
        for (let lat = -hw; lat <= hw; lat += 1) stamp(px + T.rgt[i * 3] * lat, py + T.rgt[i * 3 + 1] * lat, pz + T.rgt[i * 3 + 2] * lat);
      }
    }
  }
  const roadUnder = (x, y, z) => {
    let best = -1e9;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const h of road.get(Math.floor(x / RC) + a + 32768 + (Math.floor(z / RC) + b + 32768) * K) || []) if (h <= y + 2 && h > best) best = h;
    return best;
  };
  // is this point in a road (on it, or in the 2 m of structure under it)?
  const inRoad = (x, y, z) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const h of road.get(Math.floor(x / RC) + a + 32768 + (Math.floor(z / RC) + b + 32768) * K) || [])
          if (y - h < EPS + 0.5 && y - h > -2.4) return true;
    return false;
  };
  // ── who there is ──
  const own = [{ name: '(the world)' }], // 0 is the ground, the roads and the water
    par = [0],
    find = (a) => {
      while (par[a] !== a) a = par[a] = par[par[a]];
      return a;
    },
    join = (a, b) => {
      a = find(a);
      b = find(b);
      if (a !== b) par[Math.max(a, b)] = Math.min(a, b);
    },
    // (a Map holds 16 million entries at most, and a world is more boxes than that: 256 of them, by the low bits of where the box is)
    vox = Array.from({ length: 256 }, () => new Map()),
    shard = (ix, iz) => vox[((ix & 15) << 4) | (iz & 15)];
  let samples = 0;
  const put = (o, id, x, y, z) => {
    samples++;
    if (y < o.low) {
      o.low = y;
      o.lx = x;
      o.lz = z;
    }
    if (!o.seed && (y <= sea + EPS || y <= hAt(x, z) + EPS || inRoad(x, y, z))) {
      o.seed = true;
      join(id, 0);
    }
    if (x < blo - MARG || x > bhi + MARG) return;
    const ix = Math.floor(x / VOX) + 32768,
      iz = Math.floor(z / VOX) + 32768,
      k = ix + (Math.floor(y / VOX) + 32768) * K + iz * K * K,
      M = shard(ix, iz),
      was = M.get(k);
    if (was === undefined) M.set(k, id);
    else if (was !== id) join(was, id);
  };
  const W = new Float32Array(3 * 200000);
  const add = (name, kind, geo, m, def) => {
    const P = geo.attributes.position,
      I = geo.index,
      nv = P.count;
    if (!nv || nv * 3 > W.length) return;
    for (let i = 0; i < nv; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      W[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
      W[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      W[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
    const nt = (I ? I.count : nv) / 3,
      ix = (t, c) => (I ? I.getX(t * 3 + c) : t * 3 + c) * 3;
    // (a giant, a volcano on the horizon, is sampled more coarsely: no more than about 120,000 samples for one thing)
    let area = 0;
    for (let t = 0; t < nt; t++) {
      const a = ix(t, 0),
        b = ix(t, 1),
        c = ix(t, 2),
        ux = W[b] - W[a],
        uy = W[b + 1] - W[a + 1],
        uz = W[b + 2] - W[a + 2],
        vx = W[c] - W[a],
        vy = W[c + 1] - W[a + 1],
        vz = W[c + 2] - W[a + 2];
      area += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    }
    const sp = Math.max(VOX * 0.9, Math.sqrt(area / 60000)),
      idn = own.length,
      o = { name, kind, def, low: 1e9, lx: 0, lz: 0, seed: false, at: [m[12], m[13], m[14]] };
    own.push(o);
    par.push(idn);
    for (let t = 0; t < nt; t++) {
      const a = ix(t, 0),
        b = ix(t, 1),
        c = ix(t, 2),
        e = Math.max(
          Math.hypot(W[b] - W[a], W[b + 1] - W[a + 1], W[b + 2] - W[a + 2]),
          Math.hypot(W[c] - W[a], W[c + 1] - W[a + 1], W[c + 2] - W[a + 2]),
          Math.hypot(W[c] - W[b], W[c + 1] - W[b + 1], W[c + 2] - W[b + 2]),
        ),
        n = Math.max(1, Math.ceil(e / sp));
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++) {
          const u = i / n,
            v = j / n,
            w = 1 - u - v;
          put(o, idn, W[a] * w + W[b] * u + W[c] * v, W[a + 1] * w + W[b + 1] * u + W[c + 1] * v, W[a + 2] * w + W[b + 2] * u + W[c + 2] * v);
        }
    }
  };
  // every placed prop
  for (const b of S.sc.batches.values()) {
    const P = S.props[b.prop];
    if (!P || !P.solid || !P.solid.attributes.position.count) continue;
    for (let i = 0; i < b.mats.length; i += 16) add(b.prop, 'prop', P.solid, b.mats.slice ? b.mats.slice(i, i + 16) : Array.from(b.mats).slice(i, i + 16), P);
  }
  // every one-off mesh that is solid and is not the land; what hangs in a group of its own is something a show or the game moves
  S.group.updateMatrixWorld(true);
  // (and what a world draws many of without going through its props: a city's towers. Their roofs carry things.)
  {
    const mine = new Set();
    for (const b of S.sc.built || []) for (const k of ['solid', 'glow', 'lo']) if (b[k]) mine.add(b[k]);
    const E = new Float32Array(16);
    S.group.traverse((o) => {
      if (!o.isInstancedMesh || mine.has(o) || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mat || mat.transparent || mat.blending === 2 || mat === S.glowMat) return;
      const A = o.instanceMatrix.array,
        W0 = o.matrixWorld.elements;
      for (let i = 0; i < o.count; i++) {
        for (let c = 0; c < 4; c++)
          for (let r = 0; r < 4; r++) E[c * 4 + r] = W0[r] * A[i * 16 + c * 4] + W0[4 + r] * A[i * 16 + c * 4 + 1] + W0[8 + r] * A[i * 16 + c * 4 + 2] + W0[12 + r] * A[i * 16 + c * 4 + 3];
        add(o.name || '(many of a mesh with no name)', 'mesh', o.geometry, Array.from(E), null);
      }
    });
  }
  S.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.land || o.userData.liquid || !o.geometry || !o.geometry.attributes.position) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.transparent || mat.blending === 2 || mat === S.glowMat) return;
    let vis = true;
    for (let p = o; p && p !== S.group; p = p.parent) if (!p.visible) vis = false;
    if (!vis) return;
    add(o.name || '(a mesh with no name)', o.parent === S.group ? 'mesh' : 'mover', o.geometry, o.matrixWorld.elements, null);
  });
  // neighbours: two things with samples in boxes that touch, touch
  const OFF = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a + b * 3 + c * 9 > 0) OFF.push([a, b, c]);
  let boxes = 0;
  for (const M of vox) {
    boxes += M.size;
    for (const [k, id] of M) {
      const ix = k % K,
        iz = Math.floor(k / (K * K));
      for (const [a, b, c] of OFF) {
        const o = shard(ix + a, iz + c).get(k + a + b * K + c * K * K);
        if (o !== undefined && o !== id) join(o, id);
      }
    }
  }
  // ── the verdict ──
  const root = find(0),
    res = {};
  let loose = 0;
  // (what stands on a thing that is in the air with a reason is carried by it: the mushroom on a floating rock, the string
  //  between two hovering buoys. `moves`: its own shape moves, or the part of it that holds it up can be seen working.)
  // (IN SPACE (`space` on the scenery) there is no ground and nothing falls: a ship, a rock, a man in a suit is where it is
  //  because it is in orbit, and says so (`air`), moving or not; a thing built of parts that touch each other is a thing.
  //  What is still a fault out there is a PART fixed to nothing: one thing, alone, with no word of why.)
  const space = !!S.space,
    moves = (d) => !!(d && (space || d.anim || d.glowAnim)),
    carried = new Map(),
    size = new Map();
  for (let i = 1; i < own.length; i++) {
    const o = own[i],
      f = find(i);
    if (f === root) continue;
    size.set(f, (size.get(f) || 0) + 1);
    if (o.def && o.def.air && moves(o.def) && !carried.has(f)) carried.set(f, o.name);
  }
  if (space) for (const [f, n] of size) if (n > 1 && !carried.has(f)) carried.set(f, 'thing of ' + n + ' parts');
  for (let i = 1; i < own.length; i++) {
    if (find(i) === root) continue;
    if (own[i].at[0] < blo || own[i].at[0] >= bhi) continue;
    loose++;
    const o = own[i],
      under = Math.max(hAt(o.lx, o.lz), roadUnder(o.lx, o.low, o.lz), sea),
      gap = +(o.low - under).toFixed(1),
      by = carried.get(find(i)),
      why = o.kind === 'mover' ? 'show' : o.def && o.def.air ? (moves(o.def) ? 'air' : 'still') : by ? 'air' : 'fault',
      r = (res[why + '|' + o.name] = res[why + '|' + o.name] || { why, name: o.name, n: 0, hi: -1, at: '', air: (o.def && o.def.air) || (space ? 'part of a ' : 'on a ') + by, kind: o.kind });
    r.n++;
    if (gap > r.hi) {
      r.hi = gap;
      r.at = o.at.map((v) => Math.round(v)).join(',');
    }
  }
  return { res: Object.values(res), things: own.length - 1, samples, boxes, loose, band: [blo, bhi] };
}, [+(process.env.BI || 0), +(process.env.BN || 1)]);
const by = (w) => out.res.filter((r) => r.why === w).sort((a, b) => b.n - a.n);
const faults = [...by('fault'), ...by('still')];
console.log('band x ' + out.band.map(Math.round).join('..'));
console.log(
  `${id}: ${out.things} things, ${Math.round(out.samples / 1000)}k samples. ` +
    (faults.length
      ? `${faults.length} kinds of thing TOUCH NOTHING and have no reason to be in the air`
      : 'everything touches something, or says why it is in the air and moves'),
);
for (const r of faults)
  console.log(
    `   ${r.name}${r.kind === 'mesh' ? ' (a mesh)' : ''} ×${r.n}  worst ${r.hi} m clear, at ${r.at}` +
      (r.why === 'still' ? `   (says '${r.air}' but does not move)` : ''),
  );
if (!quiet) {
  if (by('air').length)
    console.log(
      '   in the air, with a reason, and moving: ' +
        by('air')
          .map((r) => `${r.name} ×${r.n} (${r.air})`)
          .join(', '),
    );
  if (by('show').length)
    console.log(
      '   moved by a show or the game, for a person to judge: ' +
        by('show')
          .map((r) => `${r.name} ×${r.n}`)
          .join(', '),
    );
}
console.log(logs.join('|') || 'no errors');
await browser.close();
process.exitCode = faults.length ? 1 : 0;
