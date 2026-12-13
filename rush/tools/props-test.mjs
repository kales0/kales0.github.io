// Every prop of every circuit, made on the page and made on a worker thread (the 'props' job, world/PropDef.js): every number of
// every shape must be the same, the far versions too, and whether there is one.
//   node tools/props-test.mjs [circuit …]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const only = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const page = await browser.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message)));
await page.goto('file://' + resolve('dist/index.html') + '#track=solstice&q=low');
await page.waitForFunction(() => window.__game && window.__propTable && window.__jobs, null, { timeout: 120000 });
const out = await page.evaluate(async (only) => {
  const J = window.__jobs,
    rows = [J.jobsMode()];
  for (const id of window.__tracks) {
    if (only.length && !only.includes(id)) continue;
    const K = window.__propTable(id),
      names = Object.keys(K)
        .filter((k) => K[k].pack)
        .map((k) => [k, 1e9, false]);
    const t0 = performance.now(),
      there = await J.runJob('props', { id, names }),
      t1 = performance.now();
    let n = 0,
      far = 0;
    const bad = [];
    const same = (a, b, at) => {
      if (bad.length > 4) return;
      if (a === null || a === false || a === undefined || b === null || b === false || b === undefined) {
        if (a !== b) bad.push(`${at}: ${a} here, ${b} there`);
        return;
      }
      for (const k of ['p', 'n', 'c', 'i', 's', 'b']) {
        const x = a[k],
          y = b[k];
        if (x.constructor !== y.constructor || x.length !== y.length)
          return bad.push(`${at}.${k}: ${x.constructor.name}[${x.length}] here, ${y.constructor.name}[${y.length}] there`);
        for (let i = 0; i < x.length; i++) {
          n++;
          if (!Object.is(x[i], y[i])) return bad.push(`${at}.${k}[${i}]: ${x[i]} here, ${y[i]} there`);
        }
      }
    };
    const t2 = performance.now();
    for (const [name] of names) {
      const here = K[name].pack(1e9, []),
        t = there[name];
      if (!t) {
        bad.push(name + ': not sent');
        continue;
      }
      same(here.solid, t.solid, name);
      same(here.glow, t.glow, name + ' (glow)');
      same(here.lod, t.lod, name + ' (far)');
      if (here.lod) far++;
    }
    rows.push(
      `${id}: ${bad.length ? 'DIFFERENT: ' + bad.join('; ') : 'identical'} (${names.length} props, ${far} with a far version, ${n} values); ${Math.round(performance.now() - t2)} ms to make them here, ${Math.round(t1 - t0)} ms on a worker`,
    );
  }
  return rows;
}, only);
console.log(out.join('\n'));
const ok = /^workers/.test(out[0]) && !out.some((l) => /DIFFERENT/.test(l)) && !errs.length;
console.log(ok ? 'ok' : 'FAILED' + (errs.length ? ' | ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
process.exit(ok ? 0 : 1);
