// Console errors (shader compile errors among them) from loading one circuit and driving a stretch: node tools/console-check.mjs <track> [s] [seconds] [js to run in the page and print]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , track, s0 = '0', secs = '6', expr = ''] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
const logs = [];
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error' || /THREE|shader|WebGL: INVALID/i.test(m.text())) logs.push(m.text().slice(0, 700));
});
await page.goto('file://' + resolve('dist/index.html') + `#track=${track}&q=med&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(5000);
await page.evaluate(([s]) => window.__game.debugTeleport(+s, 90), [s0]);
await page.waitForTimeout(+secs * 1000);
console.log(
  await page
    .evaluate(() => {
      const g = window.__game,
        sc = g.world.scenery,
        sh = sc && sc._show;
      if (!sh) return 'no show';
      const r = g.gfx.renderer,
        gl = r.getContext(),
        pr = r.properties.get(sh.fx.mat).currentProgram;
      if (!pr) return 'fx program not built';
      const out = ['link ' + gl.getProgramParameter(pr.program, gl.LINK_STATUS), (gl.getProgramInfoLog(pr.program) || '').slice(0, 300)];
      for (const s of gl.getAttachedShaders(pr.program) || [])
        out.push('shader ' + gl.getShaderParameter(s, gl.COMPILE_STATUS) + ' ' + (gl.getShaderInfoLog(s) || '').slice(0, 400));
      return (
        out.join(' | ') +
        ' | visible ' +
        sh.fx.mesh.visible +
        ' time ' +
        sh.fx.time.toFixed(1) +
        ' until ' +
        sh.fx.until.toFixed(1) +
        ' T ' +
        (sh.st.T === undefined ? '' : sh.st.T.toFixed(2))
      );
    })
    .catch((e) => 'eval failed: ' + e.message),
);
if (expr) console.log(await page.evaluate(expr).catch((e) => 'expr failed: ' + e.message));
console.log(
  logs
    .filter((l) => !/GPU stall/.test(l))
    .slice(0, 6)
    .join('\n') || 'console clean',
);
await browser.close();
