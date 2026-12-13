// How loud is one lava eruption (and one splash) beside everything else that sounds while driving?
//   node tools/lava-level.mjs [track]                      one eruption and one splash at several volumes
//   node tools/lava-level.mjs <track> <from sample> <secs>  that stretch as it is, second by second: [second, everything dB, the lava alone dB]
// Drives for a few seconds, then measures the master bus over 1.2 s: with nothing added, then with one eruption / splash
// at each of several volumes. Printed: RMS and peak in dB, and how far over the driving level each is.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const id = process.argv[2] || 'deeps';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=low&autostart=race&auto=1&sky=128x16&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.keyboard.press('Enter');
for (;;) {
  const v = await page.evaluate(() => window.__game.race.player.speed || 0);
  if (v > 50) break;
  await page.waitForTimeout(500);
}
const from = +process.argv[3] || 0,
  secs = +process.argv[4] || 0;
if (secs) {
  for (;;) {
    const u = await page.evaluate(() => window.__game.race.player.u % window.__game.world.track.count);
    if (u >= from && u < from + 400) break;
    await page.waitForTimeout(400);
  }
  await page.evaluate((n) => (window.__secs = n), secs);
}
const out = await page.evaluate(async () => {
  const a = window.__game.audio,
    ctx = a.ctx;
  // (measured on the audio thread: the page itself is too busy drawing to be asked often enough)
  const src = `registerProcessor('lvl', class extends AudioWorkletProcessor { constructor() { super(); this.s = [0, 0]; this.p = [0, 0]; this.n = 0; this.port.onmessage = () => { this.port.postMessage({ s: this.s, p: this.p, n: this.n }); this.s = [0, 0]; this.p = [0, 0]; this.n = 0; }; }
    process(inputs) { for (let k = 0; k < 2; k++) { const ch = inputs[k] && inputs[k][0]; if (ch) for (let i = 0; i < ch.length; i++) { const v = ch[i]; this.s[k] += v * v; if (Math.abs(v) > this.p[k]) this.p[k] = Math.abs(v); } } this.n += 128; return true; } });`;
  await ctx.audioWorklet.addModule('data:application/javascript;base64,' + btoa(src));
  const node = new AudioWorkletNode(ctx, 'lvl', { numberOfInputs: 2, numberOfOutputs: 0 });
  a.master.connect(node, 0, 0);
  // the lava alone: a bus of its own for the length of the test
  const solo = ctx.createGain();
  solo.connect(node, 0, 1);
  a.lavaTap(solo);
  const take = () => new Promise((res) => ((node.port.onmessage = (e) => res(e.data)), node.port.postMessage(0)));
  const dB = (x) => +(20 * Math.log10(x + 1e-6)).toFixed(1);
  const listen = async (ms) => {
    await take();
    await new Promise((r) => setTimeout(r, ms));
    const d = await take();
    return { all: [dB(Math.sqrt(d.s[0] / d.n)), dB(d.p[0])], alone: [dB(Math.sqrt(d.s[1] / d.n)), dB(d.p[1])] };
  };
  if (window.__secs) {
    // (a stretch of the lap as it is: second by second, everything and the lava alone)
    const rows = [];
    for (let i = 0; i < window.__secs; i++) {
      const r = await listen(1000);
      rows.push([i, r.all[0], r.alone[0]]);
    }
    return rows;
  }
  a.warmLava();
  const rows = [['driving [rms, peak] dB', await listen(1500)]];
  const bus = a.sfxBus,
    verb = a.reverb;
  for (const [fn, v] of [
    ['eruption', 1],
    ['eruption', 0.5],
    ['eruption', 0.2],
    ['eruption', 0.08],
    ['lavaSplash', 1],
    ['lavaSplash', 0.4],
    ['lavaSplash', 0.12],
  ]) {
    // (the same sound twice: once where it goes in the game, once to the meter by itself)
    a[fn](v, 0, 1, 20);
    // (what the lava's own bus puts out, as the effects bus is given it)
    a._lavaLive = null;
    rows.push([fn + ' ' + v, await listen(fn === 'eruption' ? 1200 : 600)]);
    await new Promise((r) => setTimeout(r, 900));
  }
  return rows;
});
for (const r of out) console.log(JSON.stringify(r));
await browser.close();
