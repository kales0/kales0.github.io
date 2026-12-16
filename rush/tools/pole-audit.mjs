// What STANDS ON a drivable surface, anywhere on a circuit?  node tools/pole-audit.mjs <track> [all] [json]
// The owner, of the Deeps' market: "just random poles in the middle of the road here wtf"; and of a sign: "I do not like this
// having poles in the middle of the road". full-audit drops a ray every 1.3 m across the road (a post 0.26 m thick falls between
// two of them) and knows nothing of walls that stand in a road by design (a market's terraces), so on such a circuit everything
// in the market was on its list of things "by design", posts and all. This asks the question the owner asked:
//   for every placed prop, and every separate thing in a merged mesh, WHERE IS ITS FOOT? If the foot is on the surface of the
//   circuit or of a route (kerb to kerb, within 1.2 m of the surface) and NOT inside a wall the layout puts in that road, nor on
//   the shelf in front of such a wall (0.45 m: a step, a jar, a drainpipe; a car hard against the wall cannot reach it), then it
//   stands in the road.
// POLE-LIKE: two metres tall or more, its foot no more than 1.6 m across, and at least twice as tall as its foot is wide: a post, a
// mast, a lamp standard, a sign's leg. Those are listed one by one (road, metres round it, metres across, how tall). With `all`
// the other things standing in a road are listed too, by kind. Things a show moves and the layout's own obstacles are left out.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id, ...flags] = process.argv;
const ALL = flags.includes('all'),
  JSONOUT = flags.find((f) => f.endsWith('.json'));
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2500);
const out = await page.evaluate(() => {
  const g = window.__game,
    T = g.track,
    S = g.world.scenery,
    paths = [T, ...(T.routes || [])],
    SHELF = 0.45,
    CELL = 32,
    hash = new Map(),
    key = (cx, cz) => (cx + 32768) * 65536 + cz + 32768;
  let widest = 0;
  paths.forEach((p, pi) => {
    for (let k = 0; k < p.count; k++) {
      if (!(p.flags[k] & 1) && !(p.flags[k] & 16)) continue;
      if (p.halfWidth[k] > widest) widest = p.halfWidth[k];
      const q = key(Math.floor(p.pos[k * 3] / CELL), Math.floor(p.pos[k * 3 + 2] / CELL));
      let a = hash.get(q);
      if (!a) hash.set(q, (a = []));
      a.push(pi, k);
    }
  });
  const reach = Math.ceil((widest + 4) / CELL);
  const walls = paths.map((p) => (p.obstacles || []).filter((o) => o.wall === true));
  // how far inside a wall of path pi is (sample k, d across)? > 0: inside it by that much; otherwise the distance to its face, negative
  const inWall = (pi, k, d) => {
    const p = paths[pi];
    let best = -1e9;
    for (const o of walls[pi]) {
      let du = k - o.u;
      if (!p.open) {
        const n = p.count;
        du = ((du % n) + n) % n;
        if (du > n / 2) du -= n;
      }
      const along = du * p.ds,
        L = (o.u1 - o.u) * p.ds;
      if (along > L + o.rm + 3 || along < -o.rm - 3) continue;
      let wa = o.a,
        wr = o.r;
      if (o.sa) {
        const f = Math.max(0, Math.min(1, along / L)) * (o.sa.length - 1),
          i = Math.min(o.sa.length - 2, Math.floor(f)),
          q = f - i;
        wa = o.sa[i] + (o.sa[i + 1] - o.sa[i]) * q;
        wr = o.sr[i] + (o.sr[i + 1] - o.sr[i]) * q;
      }
      const over = along < 0 ? -along : along > L ? along - L : 0,
        dist = Math.hypot(d - wa, over);
      if (wr - dist > best) best = wr - dist;
    }
    return best;
  };
  // (which samples could be under a point of each 4 m square of the map: found once a square, not once a point)
  const cand = new Map(),
    candOf = (x, z) => {
      const gx = Math.floor(x / 4),
        gz = Math.floor(z / 4),
        q = key(gx, gz);
      let L = cand.get(q);
      if (L) return L;
      L = [];
      const mx = gx * 4 + 2,
        mz = gz * 4 + 2,
        cx = Math.floor(mx / CELL),
        cz = Math.floor(mz / CELL);
      for (let ix = cx - reach; ix <= cx + reach; ix++)
        for (let iz = cz - reach; iz <= cz + reach; iz++) {
          const a = hash.get(key(ix, iz));
          if (!a) continue;
          for (let e = 0; e < a.length; e += 2) {
            const p = paths[a[e]],
              k = a[e + 1],
              i = k * 3,
              dx = mx - p.pos[i],
              dz = mz - p.pos[i + 2];
            if (dx * dx + dz * dz > (p.halfWidth[k] + 3) ** 2) continue;
            // (a road that is near level: only the samples this square is beside; a steep one, every sample near enough)
            if (Math.abs(p.tan[i + 1]) < 0.15 && Math.abs(dx * p.tan[i] + dz * p.tan[i + 2]) > 0.6 * p.ds + 3.5) continue;
            L.push(a[e], k);
          }
        }
      cand.set(q, L);
      return L;
    };
  // the road a point is on or over: { pi, k, d, h, hw, wall } (the nearest surface under or just over it), or null
  const where = (x, y, z) => {
    const a = candOf(x, z);
    let best = null;
    for (let e = 0; e < a.length; e += 2) {
      const p = paths[a[e]],
        k = a[e + 1],
        i = k * 3,
        dx = x - p.pos[i],
        dy = y - p.pos[i + 1],
        dz = z - p.pos[i + 2],
        al = dx * p.tan[i] + dy * p.tan[i + 1] + dz * p.tan[i + 2];
      if (al < -0.6 * p.ds || al > 0.6 * p.ds) continue;
      const d = dx * p.rgt[i] + dy * p.rgt[i + 1] + dz * p.rgt[i + 2],
        hw = p.halfWidth[k];
      if (Math.abs(d) > hw) continue;
      const h = dx * p.nrm[i] + dy * p.nrm[i + 1] + dz * p.nrm[i + 2];
      if (h < -1.2 || h > 60) continue;
      if (!best || Math.abs(h) < Math.abs(best.h)) best = { pi: a[e], k, d, h, hw };
    }
    if (best) best.wall = inWall(best.pi, best.k, best.d);
    return best;
  };
  const nearRoad = (x, z, r) => {
    const R = widest + r,
      x0 = Math.floor((x - R) / CELL),
      x1 = Math.floor((x + R) / CELL),
      z0 = Math.floor((z - R) / CELL),
      z1 = Math.floor((z + R) / CELL);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) if (hash.has(key(ix, iz))) return true;
    return false;
  };
  const meant = new Set((T.obstacles || []).map((o) => 'x_' + o.kind)),
    res = {},
    note = (name, w, H, foot, x, y, z) => {
      const pole = H >= 2 && foot <= 1.6 && H >= 2 * foot,
        p = paths[w.pi],
        r = (res[name] = res[name] || { n: 0, poles: 0, at: [] });
      r.n++;
      if (pole) r.poles++;
      if (pole || r.at.length < 8)
        r.at.push({
          pole,
          road: w.pi ? p.name : 'circuit',
          s: Math.round(w.k * p.ds),
          across: +w.d.toFixed(1),
          hw: +w.hw.toFixed(1),
          wall: w.wall < -1e8 ? null : +(-w.wall).toFixed(2),
          tall: +H.toFixed(1),
          foot: +foot.toFixed(2),
          pos: [Math.round(x), Math.round(y), Math.round(z)],
        });
    };
  // the foot of a set of points (world): the ones within 0.35 m of the lowest. Does any of it stand on a road, clear of the walls?
  const judge = (name, pts) => {
    let y0 = 1e9,
      y1 = -1e9;
    for (let i = 1; i < pts.length; i += 3) {
      if (pts[i] < y0) y0 = pts[i];
      if (pts[i] > y1) y1 = pts[i];
    }
    let fx0 = 1e9,
      fx1 = -1e9,
      fz0 = 1e9,
      fz1 = -1e9,
      hit = null;
    for (let i = 0; i < pts.length; i += 3) {
      if (pts[i + 1] > y0 + 0.35) continue;
      const x = pts[i],
        z = pts[i + 2];
      if (x < fx0) fx0 = x;
      if (x > fx1) fx1 = x;
      if (z < fz0) fz0 = z;
      if (z > fz1) fz1 = z;
      if (hit) continue;
      const w = where(x, pts[i + 1], z);
      if (w && w.h < 1.2 && Math.abs(w.d) < w.hw - 0.05 && w.wall < -SHELF - 0.02) hit = w;
    }
    if (hit) note(name, hit, y1 - y0, Math.max(fx1 - fx0, fz1 - fz0), (fx0 + fx1) / 2, y0, (fz0 + fz1) / 2);
  };
  // every placed prop, one copy at a time (both lists of a square that has a far shape: Scatter `_swap`)
  const seen = new Set(),
    V = S.group.position.constructor,
    c = new V();
  const copies = (mesh, name) => {
    const P = mesh.geometry.attributes.position.array,
      IM = mesh.instanceMatrix.array,
      nV = P.length / 3,
      st = Math.max(1, Math.floor(nV / 1500));
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const bs = mesh.geometry.boundingSphere,
      pts = new Float32Array(Math.ceil(nV / st) * 3);
    for (let i = 0; i < mesh.count; i++) {
      const M = IM.subarray(i * 16, i * 16 + 16),
        sc = Math.max(Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10]));
      if (sc < 1e-5) continue;
      c.copy(bs.center);
      const x = M[0] * c.x + M[4] * c.y + M[8] * c.z + M[12],
        z = M[2] * c.x + M[6] * c.y + M[10] * c.z + M[14];
      if (!nearRoad(x, z, bs.radius * sc)) continue;
      let n = 0;
      for (let v = 0; v < nV; v += st) {
        const px = P[v * 3],
          py = P[v * 3 + 1],
          pz = P[v * 3 + 2];
        pts[n++] = M[0] * px + M[4] * py + M[8] * pz + M[12];
        pts[n++] = M[1] * px + M[5] * py + M[9] * pz + M[13];
        pts[n++] = M[2] * px + M[6] * py + M[10] * pz + M[14];
      }
      judge(name, pts.subarray(0, n));
    }
  };
  for (const b of S.sc.built) {
    if (meant.has(b.prop)) continue;
    // (the near shape's list holds every copy unless the square is split; a far shape's list then holds the rest)
    const lists = b.pc && b.lo ? [b.solid, b.lo] : [b.solid || b.glow];
    for (const m of lists)
      if (m && m.instanceMatrix && !seen.has(m)) {
        seen.add(m);
        copies(m, b.prop);
      }
    for (const m of [b.solid, b.glow, b.lo]) if (m) seen.add(m);
  }
  // every other mesh of the scenery: a merged mesh is taken apart into the separate things in it that have a foot on a road
  let hidden = 0;
  S.group.traverse((o) => {
    if (!o.isMesh || o.isPoints || seen.has(o) || !o.geometry || !o.geometry.attributes.position) return;
    if (o.userData.light || o.userData.moves) return;
    let p = o,
      vis = true;
    while (p) {
      if (p.visible === false) vis = false;
      p = p.parent;
    }
    if (!vis) return void hidden++;
    if (o.isInstancedMesh) return void copies(o, o.name || 'instanced mesh');
    o.updateWorldMatrix(true, false);
    const P = o.geometry.attributes.position.array,
      E = o.matrixWorld.elements,
      nV = P.length / 3,
      low = new Map(), // 1 m squares that hold a vertex at the surface of a road, clear of walls → [the road, lowest, highest]
      high = new Map(); // and the highest vertex (world y) over each such square
    const ck = (x, z) => (Math.floor(x) + 32768) * 65536 + Math.floor(z) + 32768;
    for (let v = 0; v < nV; v++) {
      const px = P[v * 3],
        py = P[v * 3 + 1],
        pz = P[v * 3 + 2],
        x = E[0] * px + E[4] * py + E[8] * pz + E[12],
        y = E[1] * px + E[5] * py + E[9] * pz + E[13],
        z = E[2] * px + E[6] * py + E[10] * pz + E[14];
      if (!nearRoad(x, z, 0)) continue;
      const w = where(x, y, z);
      if (!w || Math.abs(w.d) > w.hw - 0.05 || w.wall > -SHELF - 0.02) continue;
      const q = ck(x, z);
      if (w.h < 1.2) {
        const L = low.get(q);
        if (!L) low.set(q, { w, x, y, z });
      }
      const hh = high.get(q);
      if (hh === undefined || y > hh) high.set(q, y);
    }
    // squares joined edge to edge or corner to corner are one thing
    const done = new Set();
    for (const [q0, L0] of low) {
      if (done.has(q0)) continue;
      const stack = [q0];
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9,
        top = -1e9,
        n = 0;
      done.add(q0);
      while (stack.length) {
        const q = stack.pop(),
          cx = Math.floor(q / 65536) - 32768,
          cz = (q % 65536) - 32768;
        n++;
        if (cx < x0) x0 = cx;
        if (cx > x1) x1 = cx;
        if (cz < z0) z0 = cz;
        if (cz > z1) z1 = cz;
        const hh = high.get(q);
        if (hh > top) top = hh;
        for (let ix = -1; ix <= 1; ix++)
          for (let iz = -1; iz <= 1; iz++) {
            const r = (cx + ix + 32768) * 65536 + cz + iz + 32768;
            if (low.has(r) && !done.has(r)) {
              done.add(r);
              stack.push(r);
            }
          }
      }
      if (top - L0.y < 1.2) continue; // (it lies on the road: a rug, a painted band, a decal, a kerb)
      const foot = Math.max(x1 - x0, z1 - z0) + 0.6; // (squares are a metre: a post in one square is 0.6 at most by this measure)
      note((o.name || o.geometry.type) + ' (one mesh, ' + nV + 'v)', L0.w, top - L0.y, foot, L0.x, L0.y, L0.z);
    }
  });
  return { res, hidden, roads: paths.map((p, i) => (i ? p.name : 'circuit')), widest };
});
const names = Object.keys(out.res).sort((a, b) => out.res[b].poles - out.res[a].poles || out.res[b].n - out.res[a].n);
let poles = 0,
  others = 0;
for (const k of names) ((poles += out.res[k].poles), (others += out.res[k].n - out.res[k].poles));
console.log(`${id}: ${poles} pole-like thing(s) with a foot on a drivable surface; ${others} other thing(s) standing on one (roads: ${out.roads.join(', ')})`);
for (const k of names) {
  const r = out.res[k];
  if (!r.poles && !ALL) continue;
  console.log(`   ${k}: ${r.poles} pole-like, ${r.n - r.poles} other`);
  for (const a of r.at)
    if (a.pole || ALL)
      console.log(
        `      ${a.pole ? 'POLE ' : '      '}${a.road} ${a.s} m, ${a.across} across of ±${a.hw}${a.wall === null ? '' : ', ' + a.wall + ' m off a wall'}; ${a.tall} m tall on a foot ${a.foot} m; at ${a.pos.join(',')}`,
      );
}
if (JSONOUT) writeFileSync(JSONOUT, JSON.stringify(out, null, 1));
if (logs.length) console.log(logs.join('|'));
await browser.close();
