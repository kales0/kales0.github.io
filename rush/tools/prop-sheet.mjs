// EVERY PROP OF A CIRCUIT ON CONTACT SHEETS, each by itself, to be judged by eye: node tools/prop-sheet.mjs <track> [from=0] [count=all] [quality]
// Forty to a sheet, most looked-at first (the order of tools/prop-census.mjs's `seen`), each turned three-quarters on, lit as the
// circuit is lit, with its name, how many there are, its triangles and what moves it. → review/sheet-<track>-<n>.jpg
// ONLY=name,name,… in the environment: just those, in that order → review/sheet-<track>-new.jpg
// (Its own colours only: the tint each instance is given in the world is not on it. Things that glow are drawn with their glow.)
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
const [, , id = 'deeps', from = '0', count = '9999', q = 'high'] = process.argv;
// MOTION=1 in the environment: IN MOTION. Only the props that move (or those named by ONLY), each drawn FOUR times across a
// row, 0.9 s apart on the animation's clock: look along the row for anything that tears, comes off what holds it, passes
// through its own support, or moves that should not → review/sheet-<track>-motion-N.jpg
const MOTION = !!process.env.MOTION;
// FAR=1 in the environment: NEAR AND FAR. Every prop that has a far version (or those named by ONLY), drawn twice side by
// side from the same place: as it is near, and as it is drawn from far off. The two must be the same shape: the same
// outline, the same big steps and bands; what may go is small → review/sheet-<track>-far-N.jpg
const FAR = !!process.env.FAR;
const BIG = process.env.ONLY || MOTION || FAR ? 2 : 1, // (a few props asked for by name are drawn twice the size: 4 across)
  COLS = 8 / BIG,
  ROWS = BIG > 1 ? 3 : 5,
  CW = 200 * BIG,
  CH = 168 * BIG;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: COLS * CW, height: ROWS * CH } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=${q}&autostart=race&auto=1&sky=64x8&nodr&keepgeo`, { timeout: 0 });
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2500);
const names = await page.evaluate(([ONLY, MOTION, FAR]) => {
  const G = window.__game,
    S = G.world.scenery,
    T = G.world.track,
    by = {};
  G.frame = () => {};
  for (const b of S.sc.built) {
    if (b.isLo && !FAR) continue; // (near and far: a prop whose squares all start far is looked at too)
    const m = b.solid || b.glow;
    if (!m) continue;
    const e = by[b.prop] || (by[b.prop] = { name: b.prop, count: 0, near: 1e9, b });
    e.count += m.count;
    const a = m.instanceMatrix.array;
    for (let i = 0; i < m.count; i += Math.max(1, Math.floor(m.count / 25))) {
      let best = 1e9;
      for (let u = 0; u < T.count; u += 8) best = Math.min(best, (a[i * 16 + 12] - T.pos[u * 3]) ** 2 + (a[i * 16 + 13] - T.pos[u * 3 + 1]) ** 2 + (a[i * 16 + 14] - T.pos[u * 3 + 2]) ** 2);
      e.near = Math.min(e.near, Math.sqrt(best));
      e.scale = Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]);
    }
  }
  const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
  const list = Object.values(by).map((e) => {
    const g = (e.b.solid || e.b.glow).geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    e.size = g.boundingSphere.radius * 2 * e.scale;
    e.seen = (Math.sqrt(e.count) * Math.min(e.size, 80)) / (e.near + 15);
    e.tris = Math.round(tris(e.b.solid && e.b.solid.geometry) + tris(e.b.glow && e.b.glow.geometry));
    const def = S.sc.props[e.name] || {};
    e.anim = def.anim || def.glowAnim || '';
    // (it moves if it is drawn with a material of its own: the scenery's table of what lives, or the prop's own `anim`)
    e.moves = !!((e.b.solid && e.b.solid.material !== S.propMat) || (e.b.glow && e.b.glow.material !== S.glowMat));
    // (and its SHAPE moves: an animation that only changes its light is not looked at in motion)
    const still = /^(throb|flicker|fall|rise|sign|ember|lights)/;
    if (e.moves && [def.anim, def.glowAnim].filter(Boolean).every((k) => still.test(String(k)))) e.moves = false;
    return e;
  });
  list.sort((a, b) => b.seen - a.seen);
  const only = ONLY ? ONLY.split(',') : null;
  window.__props = only ? only.map((n) => list.find((e) => e.name === n)).filter(Boolean) : MOTION ? list.filter((e) => e.moves) : list;
  if (FAR)
    window.__props = (only ? window.__props : list).flatMap((e) => {
      let lo = null;
      try {
        lo = (S.sc.props[e.name] || {}).lod;
      } catch (err) {
        lo = null;
      }
      const t = (g) => Math.round((g.index ? g.index.count : g.attributes.position.count) / 3);
      return lo ? [{ ...e, anim: 'NEAR ' + t(e.b.solid.geometry) + 't' }, { ...e, geo: lo, anim: 'FAR ' + t(lo) + 't' }] : [];
    });
  if (MOTION) window.__props = window.__props.flatMap((e) => [0, 1, 2, 3].map((k) => ({ ...e, at: k * 0.9, anim: (e.anim || 'life') + ' +' + (k * 0.9).toFixed(1) + 's' })));
  return window.__props.map((e) => ({ name: e.name, count: e.count, size: +e.size.toFixed(1), tris: e.tris, anim: String(e.anim), near: Math.round(e.near) }));
  return list.map((e) => ({ name: e.name, count: e.count, size: +e.size.toFixed(1), tris: e.tris, anim: String(e.anim), near: Math.round(e.near) }));
}, [process.env.ONLY || '', MOTION, FAR]);
mkdirSync('review', { recursive: true });
const pick = names.slice(+from, +from + +count);
for (let sheet = 0; sheet * COLS * ROWS < pick.length; sheet++) {
  const cells = pick.slice(sheet * COLS * ROWS, (sheet + 1) * COLS * ROWS);
  await page.evaluate(
    ([i0, n, COLS, CW, CH, H]) => {
      const G = window.__game,
        r = G.gfx.renderer,
        scene = G.gfx.scene,
        cam = G.gfx.camera.clone(),
        keep = [];
      // everything in the world out of sight; each prop stood, in turn, at a place of its own, far above it
      for (const c of scene.children) {
        if (c.isLight || c.type === 'Object3D' && c.children.every((k) => k.isLight)) continue;
        keep.push([c, c.visible]);
        c.visible = false;
      }
      const M = window.__tmpMeshes || (window.__tmpMeshes = []);
      for (const m of M) scene.remove(m);
      M.length = 0;
      // (THROUGH A DEPTH BUFFER. The game's own canvas has none (its picture is drawn into a target of its own and then
      //  copied to the canvas), so a sheet drawn straight to the canvas showed whichever part of a prop was added last on
      //  top, in front or not: lit windows through walls, the back of a dish on its face. A helper found it on 12 December.)
      const W = COLS * CW,
        RT = new G.gfx.post.sceneRT.constructor(W, H, { depthBuffer: true, type: 1015 });
      RT.scissorTest = true;
      r.autoClear = false;
      const tm = r.toneMapping,
        ex = r.toneMappingExposure;
      r.toneMapping = 4; // ACES
      r.toneMappingExposure = 1.25;
      const C = cam.constructor,
        Mesh = G.playerModel.group.children.find((o) => o.isMesh)?.constructor || G.world.sky.mesh.constructor,
        dpr = r.getPixelRatio();
      for (let k = 0; k < n; k++) {
        const e = window.__props[i0 + k],
          col = k % COLS,
          row = Math.floor(k / COLS),
          made = [];
        if (e.at !== undefined) {
          const S = G.world.scenery;
          if (S._lifeTime) S._lifeTime.value = 100 + e.at;
          for (const u of S.timeUniforms || []) u.value = 100 + e.at;
        }
        for (const im of [e.b.solid, e.b.glow]) {
          if (!im) continue;
          const m = new Mesh(e.geo && im === e.b.solid ? e.geo : im.geometry, im.material);
          m.frustumCulled = false;
          m.position.set(0, 5000, 0);
          m.updateMatrixWorld(true);
          scene.add(m);
          made.push(m);
          M.push(m);
        }
        const g = (e.b.solid || e.b.glow).geometry,
          bs = g.boundingSphere,
          R = Math.max(0.3, bs.radius),
          cx = bs.center.x,
          cy = bs.center.y + 5000,
          cz = bs.center.z,
          cc = new C(34, CW / CH, R * 0.05, R * 40),
          d = R / Math.sin((17 * Math.PI) / 180) * 1.02;
        cc.position.set(cx + d * 0.62, cy + d * 0.36, cz + d * 0.7);
        cc.lookAt(cx, cy, cz);
        cc.updateMatrixWorld(true);
        const x = col * CW,
          y = H - (row + 1) * CH;
        RT.viewport.set(x, y, CW, CH);
        RT.scissor.set(x, y, CW, CH);
        r.setRenderTarget(RT);
        r.setClearColor(0x05070a, 1);
        r.clear(true, true, true);
        r.render(scene, cc);
        for (const m of made) m.visible = false;
      }
      // out of the target and onto the page: tone-mapped here (a target holds the light as it is, not as a screen shows it)
      {
        const buf = new Float32Array(W * H * 4);
        r.readRenderTargetPixels(RT, 0, 0, W, H, buf);
        r.setRenderTarget(null);
        RT.dispose();
        let cv = document.getElementById('__sheet');
        if (!cv) {
          cv = document.createElement('canvas');
          cv.id = '__sheet';
          cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9990';
          document.body.appendChild(cv);
        }
        cv.width = W;
        cv.height = H;
        const g2 = cv.getContext('2d'),
          im = g2.createImageData(W, H),
          tone = (v) => Math.pow(1 - Math.exp(-Math.max(0, v) * 1.5), 1 / 2.2) * 255 + 22;
        for (let yy = 0; yy < H; yy++)
          for (let xx = 0; xx < W; xx++) {
            const a = ((H - 1 - yy) * W + xx) * 4,
              b = (yy * W + xx) * 4;
            im.data[b] = tone(buf[a]);
            im.data[b + 1] = tone(buf[a + 1]);
            im.data[b + 2] = tone(buf[a + 2]);
            im.data[b + 3] = 255;
          }
        g2.putImageData(im, 0, 0);
      }
      r.toneMapping = tm;
      r.toneMappingExposure = ex;
      for (const [c, v] of keep) c.visible = v;
      // the names
      let box = document.getElementById('__labels');
      if (!box) {
        box = document.createElement('div');
        box.id = '__labels';
        box.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;font:11px/1.25 monospace;color:#fff';
        document.body.appendChild(box);
        for (const el of document.body.children) if (el !== box && el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
      }
      box.innerHTML = '';
      for (let k = 0; k < n; k++) {
        const e = window.__props[i0 + k],
          d = document.createElement('div');
        d.style.cssText = `position:absolute;left:${(k % COLS) * CW + 3}px;top:${Math.floor(k / COLS) * CH + 2}px;width:${CW - 6}px;text-shadow:0 0 3px #000,0 0 3px #000`;
        d.textContent = `${e.name} ×${e.count}  ${e.size.toFixed(0)}m ${e.tris}t ${e.anim || ''}`;
        box.appendChild(d);
      }
    },
    [+from + sheet * COLS * ROWS, cells.length, COLS, CW, CH, ROWS * CH],
  );
  await page.waitForTimeout(300);
  const file = FAR ? `review/sheet-${id}-far-${sheet}.jpg` : MOTION ? `review/sheet-${id}-motion-${sheet}.jpg` : process.env.ONLY ? `review/sheet-${id}-new.jpg` : `review/sheet-${id}-${Math.floor(+from / (COLS * ROWS)) + sheet}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
  console.log(file + ': ' + cells.map((c) => c.name).join(' '));
}
console.log(logs.join('|') || 'no errors');
await browser.close();
