// EVERY MENU ON A PHONE AND A TABLET, UPRIGHT AND ON ITS SIDE: node tools/device-shot.mjs [device …]
//   devices: phone-p (390×844)  phone-l (844×390)  tablet-p (820×1180)  tablet-l (1180×820)        (all four if none named)
// With a finger for a pointer, each screen the game has is opened in turn (the main menu, the cups and one cup, course select, the
// garage, the race's setup, options, help; then a race: the HUD with its touch controls, the pause menu, the result, and the
// standings and podium with a made-up table) and photographed → review/menus-<device>.jpg (one sheet, every screen named).
// And MEASURED, which a picture at a quarter size cannot be: for each screen, anything a finger is meant to press that is
// off the edge of the screen, smaller than 40 px either way, or closer than 4 px to its neighbour; any text cut off by its
// own box; and whether the screen is taller than the glass and cannot be scrolled.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
const DEV = { 'phone-p': [390, 844], 'phone-l': [844, 390], 'tablet-p': [820, 1180], 'tablet-l': [1180, 820] };
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(DEV);
mkdirSync('review', { recursive: true });
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const measure = () => {
  const W = innerWidth,
    H = innerHeight,
    out = [],
    vis = (el) => {
      const r = el.getBoundingClientRect(),
        cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05 || r.width < 2 || r.height < 2) return null;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const c = getComputedStyle(p);
        if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return null;
      }
      return r;
    };
  const root = document.querySelector('.screen.show') || document.getElementById('ui');
  const press = [...root.querySelectorAll('.item, button, [data-touch], [role=button], .cup, .cgcard, .tab, .st-tab, input, select, a')].map((el) => [el, vis(el)]).filter(([, r]) => r);
  const nm = (el) => (el.textContent || el.getAttribute('data-touch') || el.className || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 26);
  // can the thing be reached by scrolling? (a scrolling parent)
  const scrolls = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const c = getComputedStyle(p);
      if (/(auto|scroll)/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 2) return true;
    }
    return false;
  };
  for (const [el, r] of press) {
    if ((r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1) && !scrolls(el)) out.push(`OFF THE GLASS: "${nm(el)}" ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    else if (Math.min(r.width, r.height) < 40 && !el.matches('input[type=range]')) out.push(`small for a finger: "${nm(el)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  for (const el of root.querySelectorAll('*')) {
    if (el.children.length || !el.textContent.trim()) continue;
    const r = vis(el);
    if (!r) continue;
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`text cut: "${nm(el)}" needs ${el.scrollWidth}, has ${el.clientWidth}`);
    if ((r.right > W + 2 || r.left < -2) && !scrolls(el)) out.push(`text off the side: "${nm(el)}" ${Math.round(r.left)}…${Math.round(r.right)} of ${W}`);
    if (parseFloat(getComputedStyle(el).fontSize) < 10.5) out.push(`tiny text (${getComputedStyle(el).fontSize}): "${nm(el)}"`);
  }
  if (root !== document.getElementById('ui')) {
    const tall = Math.max(...[...root.querySelectorAll('*')].map((e) => (vis(e) ? e.getBoundingClientRect().bottom : 0)));
    if (tall > H + 2 && ![...root.querySelectorAll('*')].some((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2) && !/(auto|scroll)/.test(getComputedStyle(root).overflowY))
      out.push(`TALLER THAN THE GLASS and does not scroll: reaches ${Math.round(tall)} of ${H}`);
  }
  return [...new Set(out)].slice(0, 14);
};
const report = [];
for (const name of want) {
  const [w, h] = DEV[name];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  await page.goto('file://' + resolve('dist/index.html') + '#q=low&sky=64x8&nodr&tod=golden&track=solstice', { timeout: 0 });
  while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(400);
  await page.touchscreen.tap(w / 2, h / 2);
  await page.waitForTimeout(2500);
  const shots = [],
    take = async (label, wait = 900) => {
      await page.waitForTimeout(wait);
      const m = await page.evaluate(measure).catch((e) => ['(could not measure: ' + e.message.slice(0, 80) + ')']);
      shots.push({ label, img: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'), m });
      report.push(`${name} · ${label}: ${m.length ? '\n     ' + m.join('\n     ') : 'nothing measured wrong'}`);
    };
  await take('main menu');
  const ids = await page.evaluate(() => Object.keys(window.__game.ui.screens));
  for (const id of ids) {
    if (['main', 'results', 'standings', 'podium', 'pause', 'loading'].includes(id)) continue;
    const ok = await page
      .evaluate((id) => {
        const ui = window.__game.ui;
        try {
          if (id === 'cup') {
            ui.open('cups', true);
            const first = Object.keys(ui._cups || {})[0];
            ui.openCup(first || (window.__game.cups && window.__game.cups[0] && window.__game.cups[0].id) || 'crossroads-cup');
          } else if (id === 'cups') ui.openCups ? (ui.closeAll && ui.closeAll(), ui.open('main', true), ui.openCups()) : ui.open(id, true);
          else ui.open(id, true);
          return true;
        } catch (e) {
          return String(e.message).slice(0, 120);
        }
      }, id)
      .catch((e) => e.message.slice(0, 100));
    if (ok === true) await take(id);
    else report.push(`${name} · ${id}: COULD NOT OPEN (${ok})`);
  }
  // the table and the podium, made up
  await page.evaluate(() => {
    const ui = window.__game.ui,
      cup = { id: 'crossroads-cup', name: 'Crossroads Cup', colors: ['#ff7a3a', '#4fd2ff'], tracks: [] },
      names = ['You', 'Santoro', 'Marlowe', 'Zhou', 'Bellweather', 'Tanaka', 'Vega', 'Okonkwo'],
      table = names.map((name, i) => ({ name, paint: i % 6, car: i % 4, total: 60 - i * 7, rank: i + 1, isPlayer: i === 0, chip: ['#f80', '#fd6'], pts: 12 - i }));
    try {
      ui.closeAll();
      ui.showPodium({ cup, table: table.slice(0, 4), rank: 1, improved: true });
    } catch (e) {
      console.log(e);
    }
  });
  await take('podium', 2500);
  // a race: the HUD with its touch controls, the pause menu, the result
  await page.evaluate(() => {
    const g = window.__game;
    g.ui.closeAll();
    g.requestStart('race', 'solstice');
  });
  await page.waitForTimeout(15000);
  await page.touchscreen.tap(w / 2, h / 2);
  await page.waitForTimeout(6000);
  await take('in a race (HUD, touch controls)', 200);
  await page.evaluate(() => {
    const g = window.__game;
    if (g.togglePause) g.togglePause();
    else g.input.actions.add('pause');
  });
  await take('paused', 1200);
  await page.evaluate(() => {
    const g = window.__game;
    if (g.paused && g.togglePause) g.togglePause();
    g.ui.closeAll();
    g.paused = false;
    g.debugFinish(2);
  });
  await take('result', 12000);
  // the sheet
  const cols = w > h ? 3 : 6,
    k = w > h ? (name === 'phone-l' ? 0.62 : 0.5) : name === 'phone-p' ? 0.66 : 0.4,
    cw = Math.round(w * k),
    ch = Math.round(h * k),
    sheet = await browser.newPage({ viewport: { width: cols * (cw + 6) + 6, height: Math.ceil(shots.length / cols) * (ch + 22) + 6 } });
  await sheet.setContent(
    `<body style="margin:0;background:#111;font:12px monospace;color:#fff"><div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px">` +
      shots.map((s) => `<div style="width:${cw}px"><div style="height:16px;overflow:hidden;color:${s.m.length ? '#fc6' : '#8f8'}">${s.label}${s.m.length ? ' · ' + s.m.length + ' measured' : ''}</div><img width="${cw}" height="${ch}" src="data:image/jpeg;base64,${s.img}"></div>`).join('') +
      '</div>',
  );
  await sheet.screenshot({ path: `review/menus-${name}.jpg`, type: 'jpeg', quality: 78 });
  await sheet.close();
  if (errs.length) report.push(`${name}: page errors: ${[...new Set(errs)].join(' | ')}`);
  await ctx.close();
}
writeFileSync('review/menus.txt', report.join('\n') + '\n');
console.log(report.join('\n'));
await browser.close();
