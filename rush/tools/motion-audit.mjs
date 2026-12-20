// What MOVES, followed through time: does it go through anything?   node tools/motion-audit.mjs <track> [seconds=150]
// (The review of 11 December, part 6: "recheck positioning of everything especially if it is in motion for collisions and poor
//  overlaps that are not intended".) The audits that look at where things stand (float, bury, clash) see a world that is
//  still. This one runs the world as the game does, a watcher carried round the lap so that the shows go off, and every half
//  second asks of everything that has moved since the start: is any of it under the ground, in the space the cars drive
//  through, inside something that stands still, or inside something else that moves? Printed: each kind of moving thing,
//  the worst it did of each, and when and where, so that a person can go and look (tools/look-at.mjs).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const [, , id = 'solstice', secs = '150'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--js-flags=--max-old-space-size=3000'],
});
const page = await browser.newPage({ viewport: process.env.SHOT ? { width: 960, height: 540 } : { width: 320, height: 180 } });
const errs = [];
page.on('pageerror', (e) => errs.push((e.stack || e.message).slice(0, 300)));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=64x8&nodr&keepgeo`, { timeout: 0 });
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForTimeout(1500);

// ── the world as it stands: the ground, the road, and everything that does not move, in boxes of 0.6 m ──
await page.evaluate(() => {
  const G = window.__game,
    W = G.world,
    S = W.scenery,
    T = W.track,
    VOX = 0.6,
    K = 65536;
  G.frame = () => {};
  const A = (window.__ma = { VOX, K, stat: new Map(), names: [], things: [], res: {}, t: 0 });
  A.hAt = typeof S._hAt === 'function' ? (x, z) => S._hAt(x, z) : (x, z) => S.groundAt(x, z, -1e9);
  A.sea = S.seaLevel ?? S.sea ?? 0;
  // the road: its samples in squares of 16 m
  A.road = new Map();
  for (const R of [T, ...(T.routes || [])])
    for (let i = 0; i < R.count; i++) {
      if (!(R.flags[i] & 1)) continue;
      const k = Math.floor(R.pos[i * 3] / 16) + 4096 + (Math.floor(R.pos[i * 3 + 2] / 16) + 4096) * 8192;
      (A.road.get(k) || A.road.set(k, []).get(k)).push([R, i]);
    }
  A.inRoad = (x, y, z) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [R, i] of A.road.get(Math.floor(x / 16) + a + 4096 + (Math.floor(z / 16) + b + 4096) * 8192) || []) {
          const dx = x - R.pos[i * 3],
            dy = y - R.pos[i * 3 + 1],
            dz = z - R.pos[i * 3 + 2],
            al = dx * R.tan[i * 3] + dy * R.tan[i * 3 + 1] + dz * R.tan[i * 3 + 2];
          if (Math.abs(al) > R.ds) continue;
          const lat = dx * R.rgt[i * 3] + dy * R.rgt[i * 3 + 1] + dz * R.rgt[i * 3 + 2],
            up = dx * R.nrm[i * 3] + dy * R.nrm[i * 3 + 1] + dz * R.nrm[i * 3 + 2];
          if (Math.abs(lat) < R.halfWidth[i] - 0.4 && up > 0.35 && up < 3.2) return true;
        }
    return false;
  };
  const key = (x, y, z) => Math.floor(x / VOX) + 32768 + (Math.floor(y / VOX) + 32768) * K + (Math.floor(z / VOX) + 32768) * K * K;
  A.key = key;
  // what stands still: every placed prop (its vertices, and points along its longer edges)
  // (in sixteen maps, by where it is: one map cannot hold a whole jungle)
  A.stats = Array.from({ length: 16 }, () => new Map());
  A.statAt = (k) => A.stats[k & 15].get(k);
  const put = (id, x, y, z) => {
    const k = key(x, y, z);
    A.stats[k & 15].set(k, id);
  };
  const stamp = (id, geo, m) => {
    const P = geo.attributes.position,
      I = geo.index,
      w = (i) => [
        m[0] * P.getX(i) + m[4] * P.getY(i) + m[8] * P.getZ(i) + m[12],
        m[1] * P.getX(i) + m[5] * P.getY(i) + m[9] * P.getZ(i) + m[13],
        m[2] * P.getX(i) + m[6] * P.getY(i) + m[10] * P.getZ(i) + m[14],
      ],
      nt = (I ? I.count : P.count) / 3,
      step = Math.max(1, Math.floor(nt / 400));
    for (let t = 0; t < nt; t += step) {
      const a = w(I ? I.getX(t * 3) : t * 3),
        b = w(I ? I.getX(t * 3 + 1) : t * 3 + 1),
        c = w(I ? I.getX(t * 3 + 2) : t * 3 + 2),
        n = Math.min(12, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])) / VOX));
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++) {
          const u = i / n,
            v = j / n,
            q = 1 - u - v;
          put(id, a[0] * q + b[0] * u + c[0] * v, a[1] * q + b[1] * u + c[1] * v, a[2] * q + b[2] * u + c[2] * v);
        }
    }
  };
  for (const b of S.sc.batches.values()) {
    const P = S.props[b.prop];
    if (!P || !P.solid || /^x_|line|bunting|garland|cord|fern|reeds|bloom|grass/.test(b.prop)) continue;
    const id = A.names.push(b.prop) - 1;
    for (let i = 0; i < b.mats.length; i += 16) stamp(id, P.solid, b.mats.subarray ? b.mats.subarray(i, i + 16) : b.mats.slice(i, i + 16));
  }
  // everything else that is drawn and solid: remembered as it is now, to see later which of it has moved
  S.group.updateMatrixWorld(true);
  const mine = new Set();
  for (const b of S.sc.built || []) for (const k of ['solid', 'glow', 'lo']) if (b[k]) mine.add(b[k]);
  S.group.traverse((o) => {
    if (!o.isMesh || mine.has(o) || !o.geometry || !o.geometry.attributes.position || o.userData.land || o.userData.liquid) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.transparent || mat.blending === 2 || mat === S.glowMat) return;
    const P = o.geometry.attributes.position,
      n = Math.min(90, P.count),
      pts = [];
    for (let i = 0; i < n; i++) {
      const k = Math.floor((i * P.count) / n);
      pts.push(P.getX(k), P.getY(k), P.getZ(k));
    }
    // (many of one mesh that are never rewritten, a city's towers, stand still: they are part of what can be run into)
    if (o.isInstancedMesh && o.instanceMatrix.usage !== 35048) {
      const id = A.names.push(o.name || 'tower') - 1,
        W0 = o.matrixWorld.elements,
        E = new Float32Array(16);
      for (let q = 0; q < o.count; q++) {
        const M = o.instanceMatrix.array;
        for (let c = 0; c < 4; c++)
          for (let r = 0; r < 4; r++)
            E[c * 4 + r] =
              W0[r] * M[q * 16 + c * 4] + W0[4 + r] * M[q * 16 + c * 4 + 1] + W0[8 + r] * M[q * 16 + c * 4 + 2] + W0[12 + r] * M[q * 16 + c * 4 + 3];
        stamp(id, o.geometry, E);
      }
      return;
    }
    A.things.push({
      o,
      pts,
      was: o.isInstancedMesh ? Array.from(o.instanceMatrix.array.subarray(0, Math.min(o.count, 40) * 16)) : Array.from(o.matrixWorld.elements),
      moved: false,
    });
  });
});

// ── run it ──
const N = Math.round(+secs * 2);
// SHOT="t:x,y,z,dist" in the environment: a still of that place taken when the audit's clock reaches t seconds → dist/tour.png
const SHOT = process.env.SHOT ? process.env.SHOT.split(':').map((p, i) => (i ? p.split(',').map(Number) : +p)) : null,
  CH = SHOT ? 1 : 20;
for (let step = 0; step < N; step += CH) {
  if (SHOT && step === Math.round(SHOT[0] * 2)) {
    // (the game's own frame is stopped while the audit runs the world by hand: the still is drawn by hand too)
    await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
    await page
      .evaluate(([x, y, z, d]) => {
        const G = window.__game,
          c = G.gfx.camera,
          keep = [c.position.clone(), c.quaternion.clone()];
        c.position.set(x + d * 0.7, y + d * 0.45, z + d * 0.7);
        c.up.set(0, 1, 0);
        c.lookAt(x, y, z);
        c.updateMatrixWorld(true);
        G.gfx.cockpitVisible = false;
        G.gfx.render(1 / 60);
        // (copied in the same breath as the drawing: a canvas forgets its picture)
        const D = G.gfx.device,
          cv = document.createElement('canvas');
        cv.width = D.picture.width;
        cv.height = D.picture.height;
        D.capture(cv.getContext('2d'), 0, 0);
        const url = cv.toDataURL('image/png');
        c.position.copy(keep[0]);
        c.quaternion.copy(keep[1]);
        return url;
      }, SHOT[1])
      .then((url) => writeFileSync('dist/tour.png', Buffer.from(url.split(',')[1], 'base64')));
  }
  await page.evaluate(
    ([from, to]) => {
      const G = window.__game,
        W = G.world,
        T = W.track,
        S = W.scenery,
        A = window.__ma,
        cam = G.gfx.camera,
        n = T.count;
      const note = (name, what, k, at, with_) => {
        const r = (A.res[name] = A.res[name] || {}),
          e = (r[what] = r[what] || { worst: 0, t: 0, at: null, with: '', steps: 0 });
        e.steps++;
        if (k > e.worst) Object.assign(e, { worst: k, t: +A.t.toFixed(1), at: at.map((v) => Math.round(v)), with: with_ || '' });
      };
      for (let s = from; s < to; s++) {
        for (let f = 0; f < 30; f++) {
          A.t += 1 / 60;
          const u = (A.t * 70) / T.ds,
            i = Math.floor(u) % n,
            j = (i + 8) % n;
          cam.position.set(T.pos[i * 3], T.pos[i * 3 + 1] + 3, T.pos[i * 3 + 2]);
          cam.lookAt(T.pos[j * 3], T.pos[j * 3 + 1] + 3, T.pos[j * 3 + 2]);
          cam.updateMatrixWorld();
          try {
            W.update(1 / 60, cam, { x: cam.position.x, y: cam.position.y, z: cam.position.z });
          } catch (e) {
            A.threw = String(e.stack || e).slice(0, 300);
          }
          S.booms.length = 0;
        }
        S.group.updateMatrixWorld(true);
        const seen = new Map(); // (boxes the moving things are in, this half second)
        for (const th of A.things) {
          const o = th.o,
            inst = o.isInstancedMesh ? Math.min(o.count, 40) : 1;
          if (!th.moved) {
            const now = o.isInstancedMesh ? o.instanceMatrix.array : o.matrixWorld.elements;
            for (let k = 0; k < th.was.length; k++)
              if (Math.abs(now[k] - th.was[k]) > 1e-4) {
                th.moved = true;
                break;
              }
            if (!th.moved) continue;
          }
          let vis = true;
          for (let p = o; p && p !== S.group; p = p.parent) if (!p.visible) vis = false;
          if (!vis) continue;
          // (put away: drawn no size at all, or parked at the middle of the world until its show wants it)
          {
            const e = o.matrixWorld.elements;
            if (Math.hypot(e[0], e[1], e[2]) < 1e-3 || (Math.abs(e[12]) < 1e-6 && Math.abs(e[14]) < 1e-6 && !o.isInstancedMesh)) continue;
          }
          const name = o.name || (o.parent && o.parent.name) || `(mesh of ${o.geometry.attributes.position.count} points${o.isInstancedMesh ? ', many' : ''})`,
            W0 = o.matrixWorld.elements;
          for (let q = 0; q < inst; q++) {
            const M = o.isInstancedMesh ? o.instanceMatrix.array.subarray(q * 16, q * 16 + 16) : null;
            // (one of a pool that is put away, at no size, at the origin: a crab or a creature that is not out. Not a thing in the ground.)
            if (M && Math.hypot(M[0], M[1], M[2]) < 1e-3) continue;
            let under = 0,
              road = 0,
              inside = 0,
              other = 0,
              cx = 0,
              cy = 0,
              cz = 0,
              withS = '',
              withO = '';
            const np = th.pts.length / 3;
            for (let k = 0; k < np; k++) {
              let x = th.pts[k * 3],
                y = th.pts[k * 3 + 1],
                z = th.pts[k * 3 + 2];
              if (M) [x, y, z] = [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
              const wx = W0[0] * x + W0[4] * y + W0[8] * z + W0[12],
                wy = W0[1] * x + W0[5] * y + W0[9] * z + W0[13],
                wz = W0[2] * x + W0[6] * y + W0[10] * z + W0[14];
              cx += wx / np;
              cy += wy / np;
              cz += wz / np;
              const g = A.hAt(wx, wz);
              if (g > A.sea + 0.3 && wy < g - 0.8) under++;
              if (A.inRoad(wx, wy, wz)) road++;
              const kk = A.key(wx, wy, wz),
                st = A.statAt(kk);
              if (st !== undefined) {
                inside++;
                withS = A.names[st];
              }
              const was = seen.get(kk);
              if (was !== undefined && was !== th) {
                other++;
                withO = was.o.name || '(no name)';
              } else seen.set(kk, th);
            }
            const at = [cx, cy, cz];
            if (under / np > 0.1) note(name, 'under the ground', under / np, at);
            if (road / np > 0.04) note(name, 'in the road', road / np, at);
            if (inside / np > 0.12) note(name, 'inside something that stands', inside / np, at, withS);
            if (other / np > 0.12) note(name, 'inside something else that moves', other / np, at, withO);
            (A.count = A.count || {})[name] = Math.max(A.count[name] || 0, q + 1);
          }
        }
      }
    },
    [step, Math.min(N, step + CH)],
  );
}
const out = await page.evaluate(() => ({
  res: window.__ma.res,
  count: window.__ma.count || {},
  threw: window.__ma.threw,
  moved: window.__ma.things.filter((t) => t.moved).length,
  all: window.__ma.things.length,
}));
console.log(`${id}: ${secs} s followed; ${out.moved} of ${out.all} one-off meshes moved (${Object.keys(out.count).length} kinds)`);
const rows = [];
for (const [name, r] of Object.entries(out.res))
  for (const [what, e] of Object.entries(r))
    rows.push([
      /^x_/.test(name) && what === 'in the road' ? 1 : 0,
      `   ${name}: ${what}${e.with ? ' (' + e.with + ')' : ''}, ${Math.round(e.worst * 100)} % of it at worst, t = ${e.t} s at ${e.at.join(',')}; ${e.steps} half-seconds in all`,
    ]);
if (!rows.length) console.log('   nothing that moves goes under the ground, into the road, or through anything');
for (const [, line] of rows.filter((r) => !r[0])) console.log(line);
if (rows.some((r) => r[0])) console.log('   in the road on purpose (obstacles of the course):');
for (const [, line] of rows.filter((r) => r[0])) console.log('   ' + line);
if (out.threw) console.log('THREW ' + out.threw);
console.log(errs.length ? errs.join('\n') : 'no errors');
await browser.close();
