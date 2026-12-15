// The course select screen: pictures in rows by cup. A click or the arrow keys choose; the chosen circuit comes up behind the menu;
// down from the pictures reaches the options, up goes back to the chosen picture; confirm on a picture goes to Start; Start races the chosen circuit.
//   node tools/course-test.mjs
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [],
  bad = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#track=wake&q=low&sky=128x16&nodr'); // (starting on the circuit that will be chosen, with another selected: the awkward case)
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(200);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const st = () =>
  page.evaluate(() => {
    const G = window.__game,
      U = G.ui,
      sc = U.screens.setup;
    return {
      sel: [...document.querySelectorAll('.ctile.sel')].map((t) => t.querySelector('b').textContent).join('+'),
      act: (document.querySelector('.ctile.active b') || {}).textContent || '',
      row: (document.querySelector('#setup .item.active span') || {}).textContent || '',
      card: document.querySelector('#setup .tc b').textContent,
      track: G.settings.get('track'),
      show: G.trackId,
      pv: G.pendingPreview ? G.pendingPreview.track : '',
      state: G.state,
      tiles: document.querySelectorAll('.ctile').length,
      groups: [...document.querySelectorAll('.cghead b')].map((b) => b.textContent).join(' | '),
      thumbs: [...document.querySelectorAll('.ctile')].filter((t) => t.style.backgroundImage).length,
    };
  });
const expect = (what, ok, s) => {
  console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '  ' + JSON.stringify(s)));
  if (!ok) bad.push(what);
};
const key = async (k) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(450);
};
await page.evaluate(() => {
  const G = window.__game;
  G._bgWarm = null;
  G.settings.set('track', 'solstice');
  G.ui.open('setup');
});
await page.waitForTimeout(500);
let s = await st();
expect(`${s.tiles} pictures (${s.thumbs} with a picture) in groups: ${s.groups}`, s.tiles === 8 && s.thumbs === 8 && /Crossroads.*Frontier/.test(s.groups), s);
await page.locator('.ctile').nth(5).click();
await page.waitForTimeout(300);
s = await st();
expect("a click chooses (Leviathan's Wake)", s.track === 'wake' && /Leviathan/.test(s.sel) && /Leviathan/.test(s.card), s);
{
  const t0 = Date.now();
  for (;;) {
    s = await st();
    if (s.show === 'wake' && !s.pv) break;
    if (Date.now() - t0 > 90000) break;
    await page.waitForTimeout(500);
  }
  expect(`the chosen circuit comes up behind the menu (${((Date.now() - t0) / 1000).toFixed(0)} s here)`, s.show === 'wake', s);
}
await page.mouse.move(5, 5);
await key('ArrowRight');
await key('ArrowRight');
s = await st();
expect('the arrow keys choose as they go (→ Obsidian Deeps)', s.track === 'deeps' && /Obsidian/.test(s.sel) && /Obsidian/.test(s.act), s);
await key('ArrowUp');
s = await st();
expect('up: the row above (Cinder Crown)', s.track === 'cinder', s);
await key('ArrowDown');
await key('ArrowDown');
s = await st();
expect('down off the bottom row: the options (Mode)', s.row === 'Mode' && s.track === 'deeps' && !s.act, s);
await key('ArrowUp');
s = await st();
expect('up from the options: back on the chosen picture', /Obsidian/.test(s.act) && !s.row, s);
await key('Enter');
s = await st();
expect('confirm on a picture: Start', /Start/i.test(s.row), s);
await key('Enter');
await page.waitForTimeout(2500);
s = await st();
expect('Start races the chosen circuit', s.state !== 'menu' ? s.show === 'deeps' : false, s);
console.log((bad.length ? 'FAILED: ' + bad.join(' | ') : 'ok') + ' | ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'no errors'));
await browser.close();
