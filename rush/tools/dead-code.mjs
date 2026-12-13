// Which functions does the game never run? Every circuit is loaded and raced for a few seconds on autopilot with the browser counting calls;
// a function no circuit called is listed under its source file. A list of SUSPECTS, not a verdict: things that only happen late in a race,
// at night, on a podium or in the menus are not exercised here. Most useful on the scenery code, which runs whole at load.
//   node tools/dead-code.mjs [path filter, default src/world/]      → dist/dead-code.txt and a summary
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { layoutIds } from './registry.mjs';
const filter = process.argv[2] || 'src/world/';
execFileSync('node', ['tools/build.mjs', 'src/main.js', 'dist/dev.html', '--dev'], { stdio: 'ignore' });
const html = readFileSync('dist/dev.html', 'utf8');
const ids = layoutIds().filter((id) => /world: '/.test(readFileSync('src/track/layouts/' + id + '.js', 'utf8')));
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const used = new Map(); // "start:end" → { name, count }
let text = null;
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: true });
  await page.goto('file://' + resolve('dist/dev.html') + `#track=${id}&q=low&sky=64x8&nodr&autostart=race&auto=1`);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
  await page.waitForTimeout(9000);
  const cov = await page.coverage.stopJSCoverage();
  await page.close();
  const big = cov.sort((a, b) => b.source.length - a.source.length)[0];
  text = big.source;
  for (const f of big.functions) {
    const r = f.ranges[0],
      k = r.startOffset + ':' + r.endOffset,
      u = used.get(k) || { name: f.functionName, count: 0 };
    u.count += r.count;
    used.set(k, u);
  }
  console.log(`${id}: ${big.functions.length} functions seen`);
}
await browser.close();
// which source file each stretch of the bundle came from (the bundler leaves a comment at the head of each)
const marks = [];
for (const m of text.matchAll(/^\s*\/\/ (src\/[\w./-]+\.js)$/gm)) marks.push([m.index, m[1]]);
const fileAt = (o) => {
  let f = null;
  for (const [i, n] of marks) {
    if (i > o) break;
    f = n;
  }
  return f;
};
const dead = new Map();
let all = 0,
  none = 0;
for (const [k, u] of used) {
  const o = +k.split(':')[0],
    f = fileAt(o);
  if (!f || !u.name) continue;
  all++;
  if (u.count) continue;
  none++;
  if (!dead.has(f)) dead.set(f, []);
  dead.get(f).push(u.name + ' (' + (+k.split(':')[1] - o) + ' ch)');
}
const lines = [];
for (const [f, list] of [...dead].sort()) {
  if (!f.includes(filter)) continue;
  lines.push(`${f}  (${list.length})`);
  for (const n of list) lines.push('    ' + n);
}
writeFileSync('dist/dead-code.txt', lines.join('\n') + '\n');
console.log(`${none} of ${all} named functions never ran; under ${filter}: ${lines.filter((l) => l.startsWith('    ')).length} → dist/dead-code.txt`);
for (const [f, list] of [...dead].sort()) if (f.includes(filter)) console.log(`  ${f}: ${list.length}`);
