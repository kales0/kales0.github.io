// Listens to the first seconds after "press any key". The level is measured on the audio thread (a worklet), so nothing is
// missed while the page is busy. Prints the peak of the master bus (before the limiter) and of the final output in 50 ms slices.
//   node tools/audio-test.mjs [Key|click] [hash params] [seconds] [stall ms after the key] [early]
// `stall` freezes the page for that long straight after the key (as a real machine can); `early` wakes the audio with a key during loading.
import { chromium } from 'playwright';
const key = process.argv[2] || 'Enter',
  secs = +(process.argv[4] || 5),
  stall = +(process.argv[5] || 0),
  early = process.argv[6] === 'early';
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/index.html#q=low&sky=128x16&nodr' + (process.argv[3] ? '&' + process.argv[3] : ''));
while (!(await page.evaluate(() => !!(window.__game && window.__game.audio)).catch(() => false))) await page.waitForTimeout(50);
const hook = async (stall) => {
  const AC = window.AudioContext,
    pre = new AC({ latencyHint: 'interactive' });
  const src = `registerProcessor('peak', class extends AudioWorkletProcessor { constructor() { super(); this.n = 0; this.p = [0, 0, 0]; }
    process(inputs) { for (let k = 0; k < 3; k++) { const ch = inputs[k] && inputs[k][0]; if (ch) for (let i = 0; i < ch.length; i++) { const v = Math.abs(ch[i]); if (v > this.p[k]) this.p[k] = v; } }
      this.n += 128; if (this.n >= sampleRate * 0.05) { this.port.postMessage(this.p); this.p = [0, 0, 0]; this.n = 0; } return true; } });`;
  await pre.audioWorklet.addModule('data:application/javascript;base64,' + btoa(src));
  const node = new AudioWorkletNode(pre, 'peak', { numberOfInputs: 3, numberOfOutputs: 0 });
  window.__lv = [];
  node.port.onmessage = (e) => window.__lv.push(e.data);
  await pre.suspend();
  window.AudioContext = function () {
    pre.resume();
    return pre;
  }; // the game gets this context when it asks for one
  const a = window.__game.audio,
    unlock = a.unlock.bind(a);
  a.unlock = () => {
    const had = !!a.ctx;
    unlock();
    if (!had && a.ctx) {
      a.master.connect(node, 0, 0);
      const comp = a.ctx.createGain();
      a.limiter && a.limiter.connect(comp);
      comp.connect(node, 0, 1);
      a.sfxBus.connect(node, 0, 2);
      window.__t0 = pre.currentTime;
    }
  };
  if (stall) {
    const g = window.__game,
      em = g.enterMenu.bind(g);
    g.enterMenu = () => {
      em();
      if (!g._stalled) {
        g._stalled = true;
        window.__began = pre.currentTime;
        const t = performance.now();
        while (performance.now() - t < stall) {
          /* busy */
        }
      }
    };
  } else {
    const g = window.__game,
      em = g.enterMenu.bind(g);
    g.enterMenu = () => {
      em();
      if (window.__began === undefined) window.__began = pre.currentTime;
    };
  }
};
await page.evaluate(hook, stall);
if (early) {
  await page.keyboard.press('KeyF');
  console.log('audio woken during loading');
}
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
await page.evaluate(() => {
  window.__lv.length = 0;
});
if (key === 'click') {
  await page.mouse.move(200, 200);
  await page.mouse.click(200, 200);
  await page.mouse.move(210, 215, { steps: 4 });
} else await page.keyboard.press(key);
await page.waitForTimeout(secs * 1000);
const lv = await page.evaluate(() => window.__lv);
const row = (k) => lv.map((s) => (s[k] < 0.005 ? '.' : s[k].toFixed(2))).join(' ');
console.log(
  key +
    (stall ? ` + ${stall} ms stall` : '') +
    (early ? ' + early wake' : '') +
    ` — peak per 50 ms, ${lv.length} slices\nmaster bus: ` +
    row(0) +
    '\nof which sfx: ' +
    row(2),
);
console.log('loudest: master ' + Math.max(...lv.map((s) => s[0])).toFixed(3) + ', output ' + Math.max(...lv.map((s) => s[1])).toFixed(3));
console.log(errs.join('\n') || 'no errors');
await browser.close();
