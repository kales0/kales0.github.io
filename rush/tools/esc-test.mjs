// Escape around the end of a cup race: during the finish banner, and on the standings. Neither may lose the score screen.   node tools/esc-test.mjs
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=256x24&nodr');
const until = async (fn, ms = 120000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await page.waitForTimeout(300);
  }
  return false;
};
await until(() => window.__ready === true);
await page.evaluate(() => window.__game._begin());
await page.evaluate(() => window.__game.startCup('crossroads-cup'));
await until(() => window.__game.state === 'race' && window.__game.race && window.__game.race.state !== 'countdown', 180000);
const st = () =>
  page.evaluate(() => {
    const g = window.__game;
    return {
      stack: g.ui.stack.join('>'),
      open: g.ui.isOpen,
      paused: g.paused,
      due: !!g.scoreDue,
      cine: !!g.rig.cine,
      hud: getComputedStyle(document.getElementById('hud')).display,
    };
  });
await page.evaluate(() => window.__game.debugFinish(2));
await page.waitForTimeout(700);
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
console.log('esc during finish banner:', JSON.stringify(await st()));
await until(() => window.__game.ui.stack.includes('standings'), 30000);
console.log('standings up:      ', JSON.stringify(await st()));
await page.keyboard.press('Escape');
await page.waitForTimeout(900);
console.log('esc on standings:  ', JSON.stringify(await st()));
await page.evaluate(() => window.__game.setPaused(false));
await page.waitForTimeout(900);
console.log('after a stray resume:', JSON.stringify(await st()));
await page.evaluate(() => window.__game.cupAdvance());
const ok = await until(() => window.__game.state === 'race' && window.__game.trackId === 'frostbite' && !window.__game.scoreDue, 180000);
console.log('next race started:', ok, JSON.stringify(await st()));
console.log(logs.join('\n') || 'no errors');
await browser.close();
