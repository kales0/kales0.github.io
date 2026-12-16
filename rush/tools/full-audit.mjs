// What stands in the road, anywhere on a circuit?  node tools/full-audit.mjs <track> [step=3] [top=3.5] [min=0.35]
// The whole lap and every route: rays are dropped on to the driving surface from `top` metres above it, kerb to kerb
// (and round the wall of a pipe), every `step` samples. Anything they meet more than `min` above the surface is named, with
// where (u:metres across) and how high it stands. Unlike clip-audit this meets faces, not vertices, so a big flat thing
// lying across the road is found; unlike ray-audit it does the routes too, and is quick enough to run over a whole lap
// (instanced props are tested one instance at a time, and only the ones near the row).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, step = '3', top = '3.5', min = '0.35'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2500); // let the movers take their places
const out = await page.evaluate(
  ([step, top, min]) => {
    const g = window.__game,
      T = g.track,
      F = new T.constructor.Frame(),
      scene = g.gfx.scene,
      res = {};
    const V3 = scene.position.constructor,
      O = new V3(),
      D = new V3(),
      tmp = new V3(),
      c = new V3();
    const RC = {
      near: 0,
      far: top - min,
      ray: {
        origin: O,
        direction: D,
        intersectsSphere(sp) {
          tmp.copy(sp.center).sub(O);
          const t = tmp.dot(D),
            d2 = tmp.lengthSq() - (t > 0 ? t * t : 0);
          return d2 <= sp.radius * sp.radius;
        },
      },
    };
    scene.updateMatrixWorld(true);
    const names = new Map();
    for (const b of g.world.scenery.sc.built || []) for (const m of [b.solid, b.glow]) if (m) names.set(m, b.prop);
    let Mesh = null;
    const plain = [],
      inst = [],
      cars = new Set();
    for (const k of Object.keys(g)) {
      const v = g[k];
      for (const c of Array.isArray(v) ? v : [v])
        if (c && typeof c === 'object')
          for (const kk of ['mesh', 'group', 'model', 'obj']) if (c[kk] && c[kk].isObject3D && /car|racer|rival|player|ghost/i.test(k)) cars.add(c[kk]);
    }
    scene.traverse((o) => {
      if (!o.isMesh || o.isPoints || !o.geometry || !o.geometry.attributes.position || !o.material || o.isSkinnedMesh) return;
      if (o.userData.light) return; // (light in the air, or laid on a road: a beam, a pool of it. Nothing a car can meet)
      let p = o,
        tr = false,
        vis = true;
      while (p) {
        if (p.name === 'track' || cars.has(p)) tr = true;
        if (p.visible === false) vis = false;
        p = p.parent;
      }
      if (tr || !vis) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const bs = o.geometry.boundingSphere;
      if (o.isInstancedMesh) {
        const M = o.matrixWorld.clone(),
          I = o.matrixWorld.clone(),
          list = [];
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, I);
          const W = M.clone().multiply(I),
            e = W.elements,
            s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
          if (s < 1e-5) continue;
          const cc = bs.center.clone().applyMatrix4(W);
          list.push({ W, x: cc.x, y: cc.y, z: cc.z, r: bs.radius * s });
        }
        inst.push({ o, list });
      } else {
        if (!Mesh && o.constructor && !o.isBatchedMesh) Mesh = o.constructor;
        const e = o.matrixWorld.elements,
          s = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
        const cc = bs.center.clone().applyMatrix4(o.matrixWorld);
        plain.push({ o, x: cc.x, y: cc.y, z: cc.z, r: bs.radius * s });
      }
    });
    const probe = Mesh ? new Mesh() : null;
    const paths = [['main', T, T.count], ...(T.routes || []).map((r) => [r.name, r, r.count])];
    for (const [pn, P, n] of paths) {
      for (let u = 0; u < n - (P === T ? 0 : 1); u += step) {
        if (P.frameAt) P.frameAt(u, F);
        else continue;
        if (!(F.flags & 1) && !(F.flags & 16)) continue;
        const hw = F.halfWidth,
          kc = F.kc || 0;
        if (hw < 0.5) continue;
        c.set(F.px, F.py, F.pz);
        const reach = hw + top + 2;
        const near = [];
        for (const t of plain) {
          const dx = t.x - c.x,
            dy = t.y - c.y,
            dz = t.z - c.z,
            R = t.r + reach;
          if (dx * dx + dy * dy + dz * dz < R * R) near.push(t);
        }
        const nearI = [];
        for (const t of inst)
          for (const q of t.list) {
            const dx = q.x - c.x,
              dy = q.y - c.y,
              dz = q.z - c.z,
              R = q.r + reach;
            if (dx * dx + dy * dy + dz * dz < R * R) nearI.push([t.o, q]);
          }
        if (!near.length && !nearI.length) continue;
        for (let d = -hw + 0.4; d <= hw - 0.4; d += 1.3) {
          let px, py, pz, nx, ny, nz;
          if (kc > 1e-4) {
            const R = 1 / kc,
              a = d * kc,
              s = Math.sin(a) * R,
              cz = (1 - Math.cos(a)) * R;
            px = F.px + F.rx * s + F.nx * cz;
            py = F.py + F.ry * s + F.ny * cz;
            pz = F.pz + F.rz * s + F.nz * cz;
            nx = F.nx * Math.cos(a) - F.rx * Math.sin(a);
            ny = F.ny * Math.cos(a) - F.ry * Math.sin(a);
            nz = F.nz * Math.cos(a) - F.rz * Math.sin(a);
          } else {
            px = F.px + F.rx * d;
            py = F.py + F.ry * d;
            pz = F.pz + F.rz * d;
            nx = F.nx;
            ny = F.ny;
            nz = F.nz;
          }
          O.set(px + nx * top, py + ny * top, pz + nz * top);
          D.set(-nx, -ny, -nz);
          const hits = [];
          for (const t of near) {
            try {
              t.o.raycast(RC, hits);
            } catch (e) {
              res.err = String(e).slice(0, 120);
            }
          }
          for (const [o, q] of nearI) {
            probe.geometry = o.geometry;
            probe.material = o.material;
            probe.matrixWorld = q.W;
            const h0 = hits.length;
            try {
              probe.raycast(RC, hits);
            } catch (e) {
              res.err = String(e).slice(0, 120);
            }
            for (let k = h0; k < hits.length; k++) hits[k].object = o;
          }
          if (!hits.length) continue;
          hits.sort((a, b) => a.distance - b.distance);
          const h = hits[0],
            o = h.object;
          let nm = names.get(o) || o.name || '';
          let p = o;
          const chain = [];
          while (p && chain.length < 3) {
            chain.push(p.name || p.type);
            p = p.parent;
          }
          const key = (nm || chain.join('<')) + ' [' + o.geometry.attributes.position.count + 'v' + (o.isInstancedMesh ? ' inst' : '') + ']';
          const r = (res[key] = res[key] || { n: 0, hi: 0, at: [] });
          r.n++;
          r.hi = Math.max(r.hi, +(top - h.distance).toFixed(1));
          const tag = (pn === 'main' ? '' : pn + ' ') + Math.round(u) + ':' + Math.round(d);
          if (r.at.length < 10 && (!r.at.length || Math.abs(parseInt(r.at[r.at.length - 1].split(' ').pop()) - u) > 6 || r.at.length < 2)) r.at.push(tag);
        }
      }
    }
    // The road against itself: any part of the circuit, or of a route, that comes inside the driving space of another part (kerb to
    // kerb, from just above the surface to `top` over it) other than the stretch it is joined to. A loop whose way in and way out
    // overlap, a road crossing another at the same height, a route laid on top of the road.
    {
      const P = paths.map(([pn, p, n]) => ({ pn, p, n })),
        pt = (q, i, a) => {
          const k = i * 3;
          return [q.pos[k] + q.rgt[k] * a, q.pos[k + 1] + q.rgt[k + 1] * a, q.pos[k + 2] + q.rgt[k + 2] * a];
        };
      for (const A of P)
        for (let i = 0; i < A.n - 1; i += 2) {
          const a = A.p;
          if (!(a.flags[i] & 1) || a.kc[i] > 1e-4) continue;
          const k = i * 3,
            hw = a.halfWidth[i];
          if (hw < 2) continue;
          for (const B of P) {
            const b = B.p;
            for (let j = 0; j < B.n - 1; j += 2) {
              if (A === B) {
                let d = Math.abs(i - j);
                d = Math.min(d, A.n - d);
                if (d < 45) continue;
              } else if (A.p === T ? j < 30 || j > B.n - 30 : i < 30 || i > A.n - 30) continue;
              if (!(b.flags[j] & 1) || b.halfWidth[j] < 2) continue;
              const dx0 = b.pos[j * 3] - a.pos[k],
                dy0 = b.pos[j * 3 + 1] - a.pos[k + 1],
                dz0 = b.pos[j * 3 + 2] - a.pos[k + 2];
              if (dx0 * dx0 + dy0 * dy0 + dz0 * dz0 > 3600) continue;
              for (const e of [-1, 0, 1]) {
                const q = pt(b, j, e * b.halfWidth[j]),
                  dx = q[0] - a.pos[k],
                  dy = q[1] - a.pos[k + 1],
                  dz = q[2] - a.pos[k + 2];
                const al = dx * a.tan[k] + dy * a.tan[k + 1] + dz * a.tan[k + 2],
                  la = dx * a.rgt[k] + dy * a.rgt[k + 1] + dz * a.rgt[k + 2],
                  h = dx * a.nrm[k] + dy * a.nrm[k + 1] + dz * a.nrm[k + 2];
                if (Math.abs(al) < 2.2 && Math.abs(la) < hw - 0.3 && h > -1.2 && h < top) {
                  const key = 'ROAD AGAINST ROAD: ' + (B.pn === 'main' ? 'the circuit' : B.pn) + ' in the way of ' + (A.pn === 'main' ? 'the circuit' : A.pn),
                    r = (res[key] = res[key] || { n: 0, hi: 0, at: [] });
                  r.n++;
                  r.hi = Math.max(r.hi, +h.toFixed(1));
                  if (r.at.length < 8 && (!r.at.length || Math.abs(parseInt(r.at[r.at.length - 1]) - i) > 10))
                    r.at.push(i + ':' + Math.round(la) + ' (its ' + j + ')');
                }
              }
            }
          }
        }
    }
    // One part of the circuit over (or hard by) another, however far above: a road hanging over a canyon the lap comes back
    // through, a bend whose inside line cuts into the level below. Not always wrong (a loop is over itself), so the stunts
    // that do it on purpose are left out; anything named here needs looking at.
    {
      const SELF = new Set(['loop', 'corkscrew', 'orbit', 'pipe', 'halfpipe', 'jump']),
        ft = (u) => {
          const f = T.featureAt ? T.featureAt(u) : null;
          return f ? f.type + ':' + f.name : '';
        };
      for (let i = 0; i < T.count; i += 6) {
        if (!(T.flags[i] & 1)) continue;
        const fi = ft(i);
        for (let j = i + 90; j < T.count; j += 6) {
          if (T.count - j + i < 90 || !(T.flags[j] & 1)) continue;
          const dx = T.pos[j * 3] - T.pos[i * 3],
            dz = T.pos[j * 3 + 2] - T.pos[i * 3 + 2],
            dy = T.pos[j * 3 + 1] - T.pos[i * 3 + 1],
            gap = Math.hypot(dx, dz) - T.halfWidth[i] - T.halfWidth[j];
          if (gap > (Math.abs(dy) > 30 ? 45 : 8) || Math.abs(dy) < top) continue;
          const fj = ft(j);
          if (fi && fi === fj && SELF.has(fi.split(':')[0])) continue;
          if ((j - i) * 2.0 < Math.hypot(dx, dy, dz) * 1.25) continue; // (one straight climb: its top is over its foot only in the sense that any ramp's is)
          // (a road standing on end is over itself, and a loop is over its own way in and out: neither is news)
          if (Math.abs(T.tan[i * 3 + 1]) > 0.45 || Math.abs(T.tan[j * 3 + 1]) > 0.45 || T.nrm[i * 3 + 1] < 0.3 || T.nrm[j * 3 + 1] < 0.3) continue;
          if ((fi.startsWith('loop') || fj.startsWith('loop')) && j - i < 260) continue;
          const key = 'ROAD OVER ROAD: ' + (fi.split(':')[1] || 'road at ' + i) + ' and ' + (fj.split(':')[1] || 'road at ' + j),
            r = (res[key] = res[key] || { n: 0, hi: 0, at: [] });
          r.n++;
          r.hi = Math.max(r.hi, +Math.abs(dy).toFixed(0));
          if (r.at.length < 3) r.at.push(i + '/' + j + ' gap ' + Math.round(gap));
        }
      }
    }
    return res;
  },
  [+step, +top, +min],
);
const keys = Object.keys(out);
console.log(id + ': ' + (keys.length ? '' : 'nothing stands in the road'));
for (const k of keys) console.log('   ' + k + ' ×' + (out[k].n ?? '') + ' up to ' + (out[k].hi ?? '') + ' m @ ' + (out[k].at || [out[k]]).join(', '));
if (logs.length) console.log(logs.join('|'));
await browser.close();
