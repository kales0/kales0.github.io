// Every option with ‹ › arrows, on every menu screen: step through all its values and check the two arrows never move.   node tools/arrows-test.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr');
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(200);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const out = await page.evaluate(() => {
  const U = window.__game.ui,
    res = [];
  for (const [name, sc] of Object.entries(U.screens)) {
    if (!sc.items) continue;
    const was = sc.el.classList.contains('show');
    sc.el.classList.add('show');
    for (const it of sc.items) {
      if (it.type !== 'choice') continue;
      it.refresh();
      const start = it.get(),
        pos = () =>
          [...it.val.querySelectorAll('i')]
            .map((i) => {
              const r = i.getBoundingClientRect();
              return Math.round(r.left * 10) / 10 + ',' + Math.round(r.top * 10) / 10;
            })
            .join('/');
      const seen = new Set(),
        labels = [];
      for (const o of it.options) {
        it.set(o.value);
        it.refresh();
        if (sc.onOpen && name === 'setup') sc.onOpen();
        seen.add(pos());
        labels.push(it.val.querySelector('em span.on').textContent);
      }
      it.set(start);
      it.refresh();
      res.push(`${seen.size === 1 ? 'ok  ' : 'MOVES'} ${name} / ${it.label}: ${labels.join(', ')}${seen.size === 1 ? '' : '  ' + [...seen].join(' | ')}`);
    }
    if (!was) sc.el.classList.remove('show');
  }
  return res;
});
console.log(out.join('\n'));
console.log((out.some((l) => l.startsWith('MOVES')) ? 'FAILED' : 'all arrows stay put') + ' | ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'no errors'));
await browser.close();
