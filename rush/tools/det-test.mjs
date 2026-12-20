// IS THE GAME DETERMINISTIC? (18 December; core/Determinism.js, game/Baseline.js.) The same build is loaded twice, each time
// in a fresh browser, with `det=1`; the same places are drawn and their pixels hashed. Every hash must match.
//   node tools/det-test.mjs [track] [places] [quality] [settle]   (defaults: solstice 2 low 20)
// Software rendering costs about 250 ms a frame whatever the size, so this test settles each place for 20 frames, not the
// 240 the reference pictures on the owner's card use (`settle` is stored with each picture, and pictures taken after
// different settles are never compared). 2 places give 5 pictures (drone, seat, cockpit): about two minutes a load.
// It serves dist/ over http (IndexedDB is not given to file:// pages) on a free port.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const [track = 'solstice', n = '2', q = 'low', settle = '20'] = process.argv.slice(2);
const html = readFileSync('dist/index.html');
const srv = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(html);
}).listen(0);
const port = srv.address().port;

async function once(tag) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.goto(`http://localhost:${port}/#track=${track}&q=${q}&autostart=race&nodr&det=1&detsize=320x180`);
  await page.waitForFunction(() => window.__review && window.__review.base, null, { timeout: 120000 });
  const up = await page.evaluate(() => window.__review.up());
  const t0 = Date.now();
  const cap = await page.evaluate(([set, k, st]) => window.__review.base.capture(set, k, { settle: st, replace: true }), [tag, +n, +settle]);
  const det = await page.evaluate(() => window.__det.state());
  await browser.close();
  return { up, cap, det, errs, secs: Math.round((Date.now() - t0) / 1000) };
}

const a = await once('runA');
const b = await once('runB');
srv.close();
const ha = (a.cap.shots || []).map((s) => s.hash),
  hb = (b.cap.shots || []).map((s) => s.hash);
const same = ha.length > 0 && ha.length === hb.length && ha.every((h, i) => h === hb[i]);
console.log(JSON.stringify({ track, places: +n, q, same, a: { ready: a.up.ready ?? a.up.state, hashes: ha, det: a.det, errs: a.errs, secs: a.secs, err: a.cap.err }, b: { hashes: hb, det: b.det, errs: b.errs, secs: b.secs, err: b.cap.err } }, null, 1));
process.exit(same ? 0 : 1);
