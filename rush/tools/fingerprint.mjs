// What a circuit's world is MADE of, as numbers: every object in the scene after loading (its name, how many vertices and triangles, how many
// copies, where it is and a sum over its geometry), sorted, and one hash of the lot. Two builds that give the same fingerprint built the same
// world, which is what a refactor of the scenery code must do. Not a picture: shaders, colours in materials and anything that moves are not in it.
//   node tools/fingerprint.mjs [circuit …]            print each circuit's hash and compare with the saved one (tools/fingerprints/<id>.json)
//   node tools/fingerprint.mjs --save [circuit …]     save as the new reference (after a change that was MEANT to alter the world)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { layoutIds } from './registry.mjs';
const args = process.argv.slice(2),
  save = args[0] === '--save';
if (save) args.shift();
const all = layoutIds().filter((id) => /world: '/.test(readFileSync('src/track/layouts/' + id + '.js', 'utf8'))),
  ids = args.length ? args : all,
  DIR = 'tools/fingerprints';
mkdirSync(DIR, { recursive: true });
for (const f of readdirSync(DIR)) if (!all.includes(f.replace(/\.json$/, ''))) rmSync(DIR + '/' + f); // a circuit that is gone takes its reference with it
export async function fingerprint(browser, id) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(() => {
    let x = 123456789;
    Math.random = () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return ((x >>> 0) % 1e9) / 1e9;
    };
  }); // the same dice every time
  await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=64x8&nodr&keepgeo&tod=golden`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
  const snap = () =>
    page.evaluate(() => {
      const G = window.__game,
        out = [];
      G.gfx.scene.traverse((o) => {
        const g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position) return;
        const p = g.attributes.position;
        if (p.usage && p.usage !== 35044) return; // (anything rewritten every frame is not part of what was built)
        let anc = o,
          moving = false;
        while (anc) {
          if (anc.userData && (anc.userData.dynamic || anc.userData.car)) moving = true;
          anc = anc.parent;
        }
        if (moving) return;
        let sum = 0;
        const a = p.array,
          st = Math.max(1, Math.floor(a.length / 3000));
        for (let i = 0; i < a.length; i += st) sum += a[i] * ((i % 7) + 1);
        if (!g.boundingSphere) g.computeBoundingSphere();
        const c = g.boundingSphere.center;
        let inst = 0;
        if (o.isInstancedMesh) {
          inst = o.count;
          const m = o.instanceMatrix.array;
          for (let i = 0; i < m.length; i += Math.max(1, Math.floor(m.length / 2000))) sum += m[i] * 0.37;
        }
        out.push(
          [
            o.name || o.type,
            p.count,
            g.index ? g.index.count / 3 : p.count / 3,
            inst,
            +c.x.toFixed(1),
            +c.y.toFixed(1),
            +c.z.toFixed(1),
            +g.boundingSphere.radius.toFixed(1),
            +sum.toPrecision(7),
          ].join(' '),
        );
      });
      return out.sort();
    });
  const one = await snap();
  await page.waitForTimeout(700);
  const two = new Set(await snap());
  const rows = one.filter((r) => two.has(r)); // (what moved between two looks is alive, not built: left out)
  await page.close();
  return { id, rows, hash: createHash('sha1').update(rows.join('\n')).digest('hex').slice(0, 12), errs };
}
if (process.argv[1] && resolve(process.argv[1]) === resolve('tools/fingerprint.mjs')) {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
  });
  let bad = 0;
  for (const id of ids) {
    const f = await fingerprint(browser, id),
      file = `${DIR}/${id}.json`,
      was = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    if (save || !was) {
      writeFileSync(file, JSON.stringify({ hash: f.hash, rows: f.rows }, null, 0));
      console.log(`${id}: ${f.hash}  ${f.rows.length} objects  saved`);
      continue;
    }
    if (was.hash === f.hash) {
      console.log(`${id}: ${f.hash}  same`);
      continue;
    }
    bad++;
    const A = new Set(was.rows),
      B = new Set(f.rows),
      gone = was.rows.filter((r) => !B.has(r)),
      come = f.rows.filter((r) => !A.has(r));
    console.log(`${id}: CHANGED  ${was.hash} → ${f.hash}   ${gone.length} gone, ${come.length} new`);
    for (const r of gone.slice(0, 6)) console.log('   - ' + r);
    for (const r of come.slice(0, 6)) console.log('   + ' + r);
  }
  await browser.close();
  console.log(bad ? `fingerprint: ${bad} circuit(s) changed` : 'fingerprint: all the same');
  process.exit(bad ? 1 : 0);
}
