// Does the game carry on, and say so, when a part of it throws? node tools/fault-test.mjs [track]
// Mid-race, in turn: the sound's update is made to throw every frame; a scenery event is fired that throws; the world's update throws.
// After each: is the picture still changing, and what does the box on the screen say. → dist/fault.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id = 'deeps'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=64x8&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
for (;;) {
  if ((await page.evaluate(() => window.__game.race.player.u)) > 60) break;
  await page.waitForTimeout(500);
}
const look = async (tag) => {
  const clip = { x: 500, y: 150, width: 300, height: 120 },
    a = await page.screenshot({ clip });
  await page.waitForTimeout(1200);
  const b = await page.screenshot({ clip }),
    box = await page.evaluate(() => (window.__game._faults && window.__game._faults.el ? window.__game._faults.el.textContent : '(no box)'));
  console.log(`${tag}: ${a.equals(b) ? 'PICTURE NOT CHANGING' : 'picture changing'}\n   ${box.replace(/\n/g, '\n   ')}`);
};
await look('before');
await page.evaluate(() => {
  const A = window.__game.audio;
  A._update = A.update;
  A.update = function () {
    this.engGain.gain.setTargetAtTime(NaN, 0, 0.1);
  };
});
await look('sound throwing every frame');
await page.evaluate(() => {
  const G = window.__game;
  G.audio.update = G.audio._update;
  G.audio.boom = () => {
    throw new Error('a made-up fault in an event');
  };
  G.world.scenery.booms.push({ x: 0, y: 0, z: 0, size: 1 });
});
await look('an event that throws');
await page.evaluate(() => {
  const W = window.__game.world;
  W.scenery.update = () => {
    throw new TypeError('a made-up fault in the world');
  };
});
await look('the world throwing every frame');
await page.screenshot({ path: 'dist/fault.png' });
const at = await page.evaluate(() => window.__game._faults.at);
console.log('positions: ' + at + '   build ' + (await page.evaluate(() => window.__game._faults.el.textContent.match(/build (\S+)/)[1])));
await browser.close();
