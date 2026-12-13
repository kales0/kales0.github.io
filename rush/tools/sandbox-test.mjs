// The game as a hosted page sees it: inside a sandboxed frame with no origin of its own (`sandbox="allow-scripts"`), which is how an
// artifact page is shown. Does it start, and do the worker threads start there (they are made from a blob: URL of the page's own script)?
//   node tools/sandbox-test.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
writeFileSync(
  'dist/_frame.html',
  '<!DOCTYPE html><body style="margin:0;background:#000"><iframe sandbox="allow-scripts allow-pointer-lock" src="index.html#q=low&sky=64x8&nodr" style="border:0;width:100vw;height:100vh"></iframe>',
);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--allow-file-access-from-files'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => {
  if (/^\[jobs\]/.test(m.text()) || m.type() === 'error') errs.push(m.text().slice(0, 200));
});
await page.goto('file://' + resolve('dist/_frame.html'));
const t0 = Date.now();
let frame = null;
while (Date.now() - t0 < 180000) {
  frame = page.frames().find((f) => f !== page.mainFrame());
  if (frame && (await frame.evaluate(() => window.__ready === true).catch(() => false))) break;
  await page.waitForTimeout(400);
}
const r = frame
  ? await frame
      .evaluate(() => ({
        origin: String(self.origin),
        ready: window.__ready === true,
        workers: window.__jobs ? window.__jobs.jobsMode() : '?',
        storage: (() => {
          try {
            localStorage.setItem('_t', '1');
            return 'works';
          } catch (e) {
            return 'refused';
          }
        })(),
      }))
      .catch((e) => ({ error: e.message }))
  : { error: 'no frame' };
console.log(JSON.stringify(r));
const ok = r.ready && /^workers/.test(r.workers || '');
console.log(
  (ok ? 'ok: in a sandboxed frame the game starts and its worker threads start' : 'FAILED') +
    ' | ' +
    (errs.length ? [...new Set(errs)].slice(0, 4).join(' | ') : 'no errors'),
);
await browser.close();
process.exit(ok ? 0 : 1);
