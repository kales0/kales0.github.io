// A still of a MOVING PROP (one of the world's movers) from behind and to one side, the camera following it: node tools/chase-shot.mjs <track> <prop> [dist=34]  → dist/chase.png
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, prop, dist = '34'] = process.argv;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const ok = await page.evaluate(([prop, dist]) => {
  const S = window.__game.world.scenery, m = S.movers.find((m) => m.grp.children[0] && m.grp.children[0].name === prop);
  if (!m) return false;
  const tick = () => {
    const g = m.grp, p = g.position, a = g.rotation.y, fx = Math.sin(a), fz = Math.cos(a);
    window.__cam = { pos: [p.x - fx * dist + fz * dist * 0.45, p.y + dist * 0.28, p.z - fz * dist - fx * dist * 0.45], look: [p.x - fx * 6, p.y, p.z - fz * 6], fov: 50 };
    requestAnimationFrame(tick);
  };
  tick();
  return true;
}, [prop, +dist]);
await page.waitForTimeout(2500);
await page.screenshot({ path: 'dist/chase.png' });
console.log(ok, logs.join('|') || 'no errors');
await browser.close();
