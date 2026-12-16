// Stills of a moving prop from cameras fixed to it: node tools/mover-shot.mjs <circuit> <prop> "ox,oy,oz[,lx,ly,lz]" … [q=high]  → dist/mover.png
// (where the camera stands and what it looks at are offsets in the mover's own frame, unscaled by it; each view is shot 3 times, 1.0 s apart; rows = views)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, prop, ...rest] = process.argv;
const q = /^(low|medium|high|ultra)$/.test(rest[rest.length - 1]) ? rest.pop() : 'high';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=256x24&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(4000);
await page.addStyleTag({ content: '#hud, .hud, #announce, #feed, #ui { display: none !important; }' });
const shots = [];
for (const v of rest) {
  const n = v.split(',').map(Number);
  for (let k = 0; k < 3; k++) {
    const ok = await page.evaluate(
      ([prop, n]) => {
        const S = window.__game.world.scenery,
          geo = S.props[prop].solid;
        let grp = null;
        S.group.traverse((o) => {
          if (!grp && o.isMesh && o.geometry === geo) grp = o.parent;
        });
        if (!grp) return false;
        grp.updateMatrixWorld(true);
        const e = grp.matrixWorld.elements,
          sc = Math.hypot(e[0], e[1], e[2]),
          T = (x, y, z) => [e[12] + (e[0] * x + e[4] * y + e[8] * z) / sc, e[13] + (e[1] * x + e[5] * y + e[9] * z) / sc, e[14] + (e[2] * x + e[6] * y + e[10] * z) / sc];
        window.__cam = { pos: T(n[0], n[1], n[2]), look: T(n[3] || 0, n[4] || 0, n[5] || 0), fov: 50 };
        return true;
      },
      [prop, n],
    );
    if (!ok) logs.push('no mover ' + prop);
    await page.waitForTimeout(250);
    shots.push((await page.screenshot({ type: 'jpeg', quality: 84 })).toString('base64'));
    await page.waitForTimeout(750);
  }
}
const sheet = await browser.newPage({ viewport: { width: 1920, height: Math.ceil(shots.length / 3) * 360 } });
await sheet.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">' + shots.map((b) => `<img width="640" height="360" src="data:image/jpeg;base64,${b}">`).join(''));
await sheet.screenshot({ path: 'dist/mover.png' });
console.log(logs.join('|') || 'no errors');
await browser.close();
