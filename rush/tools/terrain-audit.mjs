// Does the ground poke through the road anywhere?  node tools/terrain-audit.mjs [track,track…] [quality]
import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
for (const t of (process.argv[2] || 'solstice,frostbite,cinder').split(',')) {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.goto('file://' + process.cwd() + '/dist/index.html#q=' + (process.argv[3] || 'high') + '&sky=128x16&nodr&track=' + t);
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const g = window.__game,
      s = g.world.scenery,
      hits = s.auditTerrain();
    return (
      hits
        .slice(0, 14)
        .map((h) => {
          const f = g.track.featureAt ? g.track.featureAt(Math.round(h.u / g.track.ds)) : null;
          return `u=${h.u} over ${h.over} side ${h.side}${f ? ' (' + f.name + ')' : ''}`;
        })
        .join(' | ') +
      ' — ' +
      hits.length +
      ' places'
    );
  });
  console.log(t + ': ' + r);
  const a = await page.evaluate(() => {
    const o = window.__game.world.scenery.audit(1.5);
    return Object.keys(o)
      .map((k) => k + '×' + o[k].length + ' @' + o[k].slice(0, 6).join(','))
      .join(' | ');
  });
  console.log('   props on the racing line: ' + (a || 'none'));
  await page.close();
}
await browser.close();
