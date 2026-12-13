// Where does the ground meet the world's liquid near the road? Prints a few places, with a free-camera view of each.   node tools/shore-find.mjs <circuit> [how many]
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const [, , id, many = '4'] = process.argv;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&sky=64x8&nodr${process.env.HASH || ''}`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(300);
console.log(
  await page.evaluate((many) => {
    const G = window.__game,
      S = G.world.scenery,
      t = G.track,
      fl = S.ctx.theme.floor,
      F = {},
      out = [];
    if (fl == null) return 'this world has no liquid level';
    for (let u = 0; u < t.count && out.length < many * 6; u += 12) {
      t.frameAt(u, F);
      for (const sg of [-1, 1]) {
        let was = null;
        for (let d = 14; d < 260; d += 4) {
          const x = F.px + F.rx * sg * d,
            z = F.pz + F.rz * sg * d,
            g = S.groundAt(x, z, -1e9);
          if (was !== null && was > fl && g <= fl) {
            out.push({
              u,
              x: Math.round(x),
              z: Math.round(z),
              d,
              cam: [
                Math.round(x - F.rx * sg * 26),
                Math.round(fl + 11),
                Math.round(z - F.rz * sg * 26),
                +Math.atan2(-F.rx * sg, -F.rz * sg).toFixed(2),
                -0.32,
              ].join(','),
            });
            break;
          }
          was = g;
        }
      }
    }
    const step = Math.max(1, Math.floor(out.length / many));
    return (
      'liquid level ' +
      fl +
      '\n' +
      out
        .filter((_, i) => i % step === 0)
        .slice(0, many)
        .map((o) => `u ${o.u}  shore at ${o.x},${o.z} (${o.d} m from the road)   view "${o.cam}"`)
        .join('\n')
    );
  }, +many),
);
await browser.close();
