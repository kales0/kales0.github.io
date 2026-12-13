// Draw-call / triangle comparison of two builds from identical viewpoints.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const files = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const q of ['high', 'low'])
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    await page.goto('file://' + resolve(f) + `#q=${q}&sky=256x20&nodr&autostart=race`);
    await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
    await page.waitForTimeout(2500);
    const out = [];
    for (const [label, js] of [
      ['grid', '0'],
      ['chase', "window.__game.rig.view='chase';window.__game.rig.chaseInit=false"],
      ['loop', "window.__game.rig.view='cockpit';window.__game.debugTeleport(700,90)"],
      ['xeno', 'window.__game.debugTeleport(7480,90)'],
    ]) {
      await page.evaluate(js);
      await page.waitForTimeout(1500);
      const i = await page.evaluate(() => window.__debugInfo());
      out.push(`${label} ${i.calls} calls / ${(i.tris / 1e6).toFixed(2)}M tris`);
    }
    console.log(`${q.padEnd(5)} ${f.split('/').pop().padEnd(22)} ${out.join('  |  ')}`);
    await page.close();
  }
await browser.close();
