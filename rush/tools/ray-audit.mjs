// What stands in the road? Rays are dropped onto the driving surface from 3.5 m above it, kerb to kerb, along a stretch
// of the circuit; anything they meet more than 0.35 m above the surface is named.  node tools/ray-audit.mjs <track> <u0> <u1> [step=2] [margin=-1] [up]
// (margin: how far past each kerb the rays go, in metres: -1, the default, stops a metre inside the kerb, and from 0 up the road's own
//  furniture is tested as well. A last argument `up` looks for what hangs OVER the road instead, to 40 m.)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, u0, u1, step = '2', margin = '-1', up = ''] = process.argv; // a sixth argument 'up' looks for things OVER the road instead (to 40 m)
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
const out = await page.evaluate(
  ([u0, u1, step, margin, up]) => {
    const g = window.__game,
      T = g.track,
      F = new T.constructor.Frame(),
      scene = g.gfx.scene,
      res = {};
    // three is not exposed, so the ray is a stand-in with just what Mesh.raycast asks of one
    const V3 = scene.position.constructor,
      O = new V3(),
      D = new V3(),
      tmp = new V3();
    const RC = {
      near: 0,
      far: 3.15,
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
    const targets = [];
    scene.traverse((o) => {
      if (o.isMesh && !o.isPoints && o.geometry && o.geometry.attributes.position && o.material && !o.isSkinnedMesh) {
        let p = o,
          tr = false;
        while (p) {
          if (p.name === 'track') tr = true;
          p = p.parent;
        }
        if (!tr || margin >= 0) targets.push(o);
      }
    });
    for (let u = u0; u <= u1; u += step) {
      T.frameAt(u, F);
      const hw = F.halfWidth,
        kc = F.kc || 0;
      for (let d = -hw - margin; d <= hw + margin; d += 1.5) {
        let px, py, pz, nx, ny, nz;
        if (kc > 1e-4) {
          const R = 1 / kc,
            a = d * kc,
            s = Math.sin(a) * R,
            c = (1 - Math.cos(a)) * R;
          px = F.px + F.rx * s + F.nx * c;
          py = F.py + F.ry * s + F.ny * c;
          pz = F.pz + F.rz * s + F.nz * c;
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
        if (up) {
          O.set(px + nx * 4, py + ny * 4, pz + nz * 4);
          D.set(nx, ny, nz);
          RC.far = 36;
        } else {
          O.set(px + nx * 3.5, py + ny * 3.5, pz + nz * 3.5);
          D.set(-nx, -ny, -nz);
        }
        const hits = [];
        for (const o of targets) {
          try {
            o.raycast(RC, hits);
          } catch (e) {
            res.err = String(e).slice(0, 120);
          }
        }
        if (!hits.length) continue;
        hits.sort((a, b) => a.distance - b.distance);
        const h = hits[0],
          o = h.object;
        let nm = names.get(o) || o.name || '';
        let p = o;
        const chain = [];
        while (p && chain.length < 4) {
          chain.push(p.name || p.type);
          p = p.parent;
        }
        const key = (nm || chain.join('<')) + ' [' + o.geometry.attributes.position.count + 'v' + (o.isInstancedMesh ? ' inst' : '') + ']';
        const r = (res[key] = res[key] || { n: 0, at: [], hi: 0 });
        r.n++;
        r.hi = up ? Math.min(r.hi || 99, +(4 + h.distance).toFixed(1)) : Math.max(r.hi, +(3.5 - h.distance).toFixed(1));
        if (r.at.length < 8) r.at.push(u + ':' + Math.round(d));
      }
    }
    return res;
  },
  [+u0, +u1, +step, +margin, up === 'up'],
);
console.log(JSON.stringify(out, null, 0).replace(/},/g, '},\n'), logs.join('|'));
await browser.close();
