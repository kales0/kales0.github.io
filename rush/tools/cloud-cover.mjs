// how much of the sky the clouds cover, and how much of each planet they leave clear.
//   node tools/cloud-cover.mjs [preset,preset,…] [quality]
// Boots Solstice once, then for every sky preset that has clouds draws the CLOUD PASS ALONE (the sky's own display shader,
// patched to write the clouds' opacity instead of a colour) into a render target:
//   · the whole upper hemisphere in an equal-area (Lambert) map, so a pixel is the same piece of sky everywhere: the share
//     of pixels with opacity > 0.5 IS the share of the sky covered;
//   · a close patch round the planet: the share of its disc (and of its rings) with opacity < 0.5, and its mean clearness.
// at a dozen times across a long drift (the sky's own clock, uTime).
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const args = process.argv.slice(2);
const q = /^(low|medium|high|ultra)$/.test(args[args.length - 1]) ? args.pop() : 'high';
const presets = (args[0] || 'golden,dawn,noon,dusk,emberdusk,ashfall,monsoon,midnightsun').split(',');
const TIMES = (process.env.TIMES || '0,60,180,400,900,1500,2400,3600,5400,7200,10800,14400').split(',').map(Number);
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
page.on('console', (m) => m.type() === 'error' && logs.push(m.text().slice(0, 600)));
await page.goto('file://' + resolve('dist/index.html') + `#track=solstice&q=${q}&autostart=race&auto=1&sky=256x24&nodr`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const w = window.__game.world,
    S = w.sky,
    src = S.material.fragmentShader;
  const need = ['varying vec3 vDir;', 'vec3 rd = normalize(vDir);', 'vec4 cl = clouds(rd);', '* 256.0 + 1e-6'];
  for (const n of need) if (!src.includes(n)) throw new Error('cloud-cover: shader anchor gone: ' + n);
  const frag = src
    .replace('varying vec3 vDir;', 'varying vec2 vP;\nuniform vec3 uDbgT1, uDbgT2;\nuniform float uDbgMode, uDbgS, uLodK;')
    .replace(
      'vec3 rd = normalize(vDir);',
      `vec3 rd;
  if (uDbgMode < 0.5) {
    float r = length(vP);
    if (r > 1.0) { gl_FragColor = vec4(0.0); return; }
    float th = 2.0 * asin(min(r, 1.0) * 0.70710678);
    vec2 dxy = r > 1e-6 ? vP / r : vec2(0.0);
    rd = vec3(sin(th) * dxy.x, cos(th), sin(th) * dxy.y);
  } else rd = normalize(uPlanet + (vP.x * uDbgT1 + vP.y * uDbgT2) * uDbgS);`,
    )
    .replace(
      'vec4 cl = clouds(rd);',
      `vec4 cl = clouds(rd);
    {
      float inD = step(sqrt(max(0.0, 1.0 - uPlanetR * uPlanetR)), dot(rd, uPlanet)) * step(0.0001, uPlanetR);
      float ring = 0.0, dn = dot(rd, uRingN);
      if (uRings > 0.5 && abs(dn) > 1e-4 && uPlanetR > 0.0001) {
        float tr = dot(uPlanet, uRingN) / dn, b2 = dot(rd, uPlanet), ds = b2 * b2 - (1.0 - uPlanetR * uPlanetR);
        float tp = (ds > 0.0 && b2 > 0.0) ? b2 - sqrt(ds) : -1.0;
        if (tr > 0.0 && (tp < 0.0 || tr < tp)) { float rr = length(rd * tr - uPlanet) / uPlanetR; ring = step(1.36, rr) * step(rr, 2.3); }
      }
      gl_FragColor = vec4(cl.a, inD, ring * step(0.012, rd.y), 1.0);
      return;
    }`,
    )
    .replace('* 256.0 + 1e-6', '* 256.0 * uLodK + 1e-6');
  const Mesh = S.mesh.constructor,
    Mat = S.material.constructor,
    Scene = S._bakeScene.constructor,
    RT = Object.getPrototypeOf(S.cubeRT.constructor),
    Cam = S._cubeCam.children[0].constructor,
    Geo = Object.getPrototypeOf(S.mesh.geometry.constructor),
    Attr = S.mesh.geometry.attributes.position.constructor,
    V3 = S.sunDir.constructor;
  const g = new Geo();
  g.setAttribute('position', new Attr(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const U = Object.assign({}, S.material.uniforms, {
    uDbgT1: { value: new V3() },
    uDbgT2: { value: new V3() },
    uDbgMode: { value: 0 },
    uDbgS: { value: 1 },
    uLodK: { value: 1 },
  });
  const m = new Mat({
    uniforms: U,
    vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const cam = new Cam();
  const PIX = 0.0018; // radians a screen pixel (1080p, 70°): what the clouds' blur (lod) is meant for
  window.__cc = { S, U, scene, cam, RT, V3, PIX, rts: {} };
});
const measure = (preset, t, cov) =>
  page.evaluate(
    async ([preset, t, cov]) => {
      const { S, U, scene, cam, V3, PIX, rts } = window.__cc,
        D = window.__game.world.gfx.device; // (the game's device: src/render/device/Device.js)
      if (S.presetName !== preset) S.setPreset(preset);
      if (cov != null) U.uCA.value.x = cov;
      U.uTime.value = t;
      const pass = { name: 'tool-clouds', scene, camera: cam, target: null, clear: true };
      const draw = async (N, mode, s) => {
        const rt = rts[N] || (rts[N] = D.target(N, N, { depth: true }));
        U.uDbgMode.value = mode;
        U.uDbgS.value = s;
        U.uLodK.value = mode < 0.5 ? PIX / (2.83 / N) : PIX / ((2 * s) / N);
        pass.target = rt;
        D.draw(pass);
        const px = new Uint8Array(N * N * 4);
        await D.read(rt, 0, 0, N, N, px);
        return px;
      };
      const out = { on: U.uCD.value.x };
      // the hemisphere
      {
        const px = await draw(512, 0, 1);
        let n = 0,
          c = 0,
          bands = [0, 0, 0, 0, 0, 0],
          bn = [0, 0, 0, 0, 0, 0];
        // (round the planet: cover within 25 degrees of it and 25-60 degrees off, against the rest, to see whether the sky
        //  round a moon is a hole in a cloudy sky; the owner, 17 December: "this won't be a giant weirdly specific hole")
        const P = U.uPlanet.value,
          hasP = U.uPlanetR.value > 0.0001;
        let nN = 0,
          cN = 0,
          nM = 0,
          cM = 0,
          nF = 0,
          cF = 0;
        for (let j = 0; j < 512; j++)
          for (let i = 0; i < 512; i++) {
            const k = (j * 512 + i) * 4;
            if (px[k + 3] < 128) continue;
            n++;
            const x = ((i + 0.5) / 512) * 2 - 1,
              y = ((j + 0.5) / 512) * 2 - 1,
              el = 90 - (2 * Math.asin(Math.min(1, Math.hypot(x, y) * Math.SQRT1_2)) * 180) / Math.PI,
              b = Math.min(5, Math.floor(el / 15));
            bn[b]++;
            if (px[k] > 127) (c++, bands[b]++);
            if (hasP) {
              const rr = Math.hypot(x, y),
                th = 2 * Math.asin(Math.min(1, rr * Math.SQRT1_2)),
                dx = rr > 1e-6 ? x / rr : 0,
                dy = rr > 1e-6 ? y / rr : 0;
              const ang = (Math.acos(Math.max(-1, Math.min(1, Math.sin(th) * dx * P.x + Math.cos(th) * P.y + Math.sin(th) * dy * P.z))) * 180) / Math.PI;
              const hit = px[k] > 127 ? 1 : 0;
              if (ang < 25) (nN++, (cN += hit));
              else if (ang < 60) (nM++, (cM += hit));
              else (nF++, (cF += hit));
            }
          }
        out.cover = c / n;
        if (hasP) out.round = { near: +(cN / Math.max(1, nN)).toFixed(3), mid: +(cM / Math.max(1, nM)).toFixed(3), rest: +(cF / Math.max(1, nF)).toFixed(3) };
        out.bands = bands.map((v, i) => +(v / Math.max(1, bn[i])).toFixed(2));
      }
      // the planet
      const R = U.uPlanetR.value;
      if (R > 0.0001) {
        const C = U.uPlanet.value,
          up = Math.abs(C.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0),
          t1 = new V3().crossVectors(up, C).normalize(),
          t2 = new V3().crossVectors(C, t1).normalize();
        U.uDbgT1.value.copy(t1);
        U.uDbgT2.value.copy(t2);
        const tanR = R / Math.sqrt(1 - R * R);
        const px = await draw(256, 1, tanR * 1.15);
        let n = 0,
          clear = 0,
          tr = 0;
        for (let k = 0; k < px.length; k += 4)
          if (px[k + 1] > 127) {
            n++;
            if (px[k] < 128) clear++;
            tr += 1 - px[k] / 255;
          }
        out.disc = n ? clear / n : null;
        out.discT = n ? tr / n : null;
        if (U.uRings.value > 0.5) {
          const pr = await draw(256, 1, tanR * 2.6);
          let rn = 0,
            rc = 0;
          for (let k = 0; k < pr.length; k += 4)
            if (pr[k + 2] > 127) {
              rn++;
              if (pr[k] < 128) rc++;
            }
          out.ring = rn ? rc / rn : null;
        }
      }
      return out;
    },
    [preset, t, cov],
  );
const f = (v) => (v == null ? '  -  ' : (v * 100).toFixed(0).padStart(4) + '%');
console.log(`quality ${q}; times ${TIMES.join(',')} s`);
const COVS = process.env.COVS ? process.env.COVS.split(',').map(Number) : [null];
for (const p0 of presets)
  for (const cv of COVS) {
    const p = p0;
    const rows = [];
    for (const t of TIMES) rows.push(await measure(p, t, cv));
    if (cv != null) process.stdout.write(`cover=${cv} `);
    if (!rows[0].on) {
      console.log(`${p.padEnd(12)} no clouds`);
      continue;
    }
    const cov = rows.map((r) => r.cover),
      disc = rows.map((r) => r.disc),
      dT = rows.map((r) => r.discT),
      ring = rows.map((r) => r.ring);
    const mx = (a) => Math.max(...a),
      mn = (a) => (a[0] == null ? null : Math.min(...a)),
      av = (a) => (a[0] == null ? null : a.reduce((s, v) => s + v, 0) / a.length);
    console.log(
      `${p.padEnd(12)} sky covered: mean${f(av(cov))} max${f(mx(cov))} | planet disc clear: min${f(mn(disc))} mean${f(av(disc))} (clearness min${f(mn(dT))}) | rings clear min${f(mn(ring))}`,
    );
    if (rows[0].round) {
      const avR = (k) => rows.reduce((s, r) => s + r.round[k], 0) / rows.length;
      console.log(`${''.padEnd(12)} round the planet, mean cover: within 25°${f(avR('near'))}  25-60°${f(avR('mid'))}  rest of the sky${f(avR('rest'))}`);
    }
    if (process.env.V)
      for (let i = 0; i < rows.length; i++)
        console.log(
          `   t=${String(TIMES[i]).padStart(5)} cover${f(rows[i].cover)} bands(0-15-30-45-60-75°) ${rows[i].bands.join(' ')} disc${f(rows[i].disc)} ring${f(rows[i].ring)}`,
        );
  }
console.log(logs.join('|') || 'no errors');
await browser.close();
