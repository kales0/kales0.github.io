// What stands or floats in the space of a route?  node tools/under-props.mjs <track> <route name part> [y0] [y1]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, nm, y0 = '-6', y1 = '7.5'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
console.log(
  JSON.stringify(
    await page.evaluate(
      ([nm, y0, y1]) => {
        const g = window.__game,
          r = g.track.routes.find((x) => x.name.includes(nm)),
          S = g.world.scenery,
          out = {};
        const near = (x, y, z) => {
          if (y < y0 || y > y1) return false;
          for (let k = 0; k < r.count; k += 3) {
            const dx = r.pos[k * 3] - x,
              dz = r.pos[k * 3 + 2] - z,
              hw = r.halfWidth[k] + 6;
            if (dx * dx + dz * dz < hw * hw) return k;
          }
          return false;
        };
        for (const B of S.sc.batches.values()) {
          const m = B.mats;
          for (let i = 0; i < m.length; i += 16) {
            const k = near(m[i + 12], m[i + 13], m[i + 14]);
            if (k !== false) {
              const o = (out[B.prop] = out[B.prop] || { n: 0, at: [] });
              o.n++;
              if (o.at.length < 4) o.at.push('row ' + k + ' y ' + m[i + 13].toFixed(1));
            }
          }
        }
        const loose = [];
        S.group.traverse((o) => {
          if ((o.isMesh || o.isPoints) && !o.isInstancedMesh && o.geometry && o.geometry.boundingSphere) {
            const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
            if (near(c.x, c.y, c.z) !== false) loose.push((o.name || o.type) + ' ' + o.geometry.attributes.position.count + 'v y ' + c.y.toFixed(1));
          }
        });
        return {
          props: out,
          loose: loose.slice(0, 20),
          movers: S.movers.filter((m) => near(m.grp.position.x, m.grp.position.y, m.grp.position.z) !== false).length,
        };
      },
      [nm, +y0, +y1],
    ),
    null,
    1,
  ).slice(0, 1800),
);
await browser.close();
