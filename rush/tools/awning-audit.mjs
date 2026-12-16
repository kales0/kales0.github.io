// Does any AWNING pass through anything, at rest or anywhere in its swing?  node tools/awning-audit.mjs <track> [out.json]
// The owner, of the Deeps' cliff houses: "the houses with giving awings which si fine but they are placed like shit, clipped into
// columns here and curtains here". The awning (scenery/Narrows.js `awning`, its sizes `AWNING`, read from the source here) is an
// iron rail let into the wall, a canvas laid from it out and down to a front bar on two arms, two tie rods from plates let into
// the wall above, and a valance hung from the bar, which alone is blown, OUTWARD only (`LIFE.awn`: up to 0.13 m a metre under
// the bar's foot). For every placed awning, in its own frame:
//   clip   every edge of every part of it in the open (all but the rail and the plates, which are meant to be in the wall)
//          against every triangle of everything near it (the house it hangs on, its neighbours, signs, lamps, pipes, the built
//          rock), and every edge of those against every triangle of it; the valance at rest, blown full out, and the lines
//          its points sweep between. Then the land under the canvas and the valance.
//   held   is the rail (at its ends and middle) and each tie rod's plate IN something: the first face found looking back at it
//          from in front must be in front of its back face. If not, it hangs from nothing.
// Printed: how many awnings there are, how many clip and with what, how many hang from nothing, and the worst.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , id, OUT] = process.argv;
// (the awning's sizes, as Narrows.js builds it)
const KS = /export const AWNING = (\{[^}]*\})/.exec(readFileSync(resolve('src/world/scenery/Narrows.js'), 'utf8'));
if (!KS) throw new Error('Narrows.js: no `export const AWNING = {…}`');
const K = JSON.parse(KS[1].replace(/(\w+):/g, '"$1":'));
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push(e.message));
await page.goto('file://' + resolve('dist/index.html') + `#track=${id}&q=high&sky=128x16&nodr&keepgeo`);
while (!(await page.evaluate(() => window.__ready === true).catch(() => false))) await page.waitForTimeout(500);
await page.waitForTimeout(2500);
const out = await page.evaluate((K) => {
  const g = window.__game,
    S = g.world.scenery,
    T = g.track,
    M4 = S.group.matrixWorld.constructor,
    lists = (b) => (b.pc && b.lo ? [b.solid, b.lo] : [b.solid || b.glow]).filter((m) => m && m.instanceMatrix);
  // every copy of every prop: { prop, geo (the near shape), M (Float32Array 16), c (centre), r }
  const all = [],
    awn = [];
  for (const b of S.sc.built) {
    const geo = (b.solid || b.glow).geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const bs = geo.boundingSphere;
    for (const m of lists(b)) {
      const a = m.instanceMatrix.array;
      for (let i = 0; i < m.count; i++) {
        const M = a.slice(i * 16, i * 16 + 16),
          sc = Math.max(Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10]));
        if (sc < 1e-5) continue;
        const e = {
          prop: b.prop,
          geo,
          M,
          c: [
            M[0] * bs.center.x + M[4] * bs.center.y + M[8] * bs.center.z + M[12],
            M[1] * bs.center.x + M[5] * bs.center.y + M[9] * bs.center.z + M[13],
            M[2] * bs.center.x + M[6] * bs.center.y + M[10] * bs.center.z + M[14],
          ],
          r: bs.radius * sc,
        };
        all.push(e);
        if (b.prop === 'awning') awn.push(e);
      }
    }
  }
  if (!awn.length) return { n: 0 };
  // plain meshes of the scenery (lofted skins, built rock), with a world box each
  // plain meshes of the scenery (lofted skins, built rock), with a world box each
  const plain = [];
  S.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isPoints || !o.geometry || !o.geometry.attributes.position || o.userData.light) return;
    let p = o,
      vis = true;
    while (p) {
      if (p.visible === false) vis = false;
      p = p.parent;
    }
    if (!vis) return;
    o.updateWorldMatrix(true, false);
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere,
      c = bs.center.clone().applyMatrix4(o.matrixWorld);
    plain.push({
      prop: (o.name || 'mesh') + ' (one mesh)',
      geo: o.geometry,
      M: o.matrixWorld.elements,
      c: [c.x, c.y, c.z],
      r: bs.radius * o.matrixWorld.getMaxScaleOnAxis(),
    });
  });
  const inv = new M4(),
    rel = new M4(),
    tmpM = new M4();
  // segment against triangle, either face: the fraction along the segment, or -1
  const segTri = (o, d, a, b, c) => {
    const e1x = b[0] - a[0],
      e1y = b[1] - a[1],
      e1z = b[2] - a[2],
      e2x = c[0] - a[0],
      e2y = c[1] - a[1],
      e2z = c[2] - a[2],
      px = d[1] * e2z - d[2] * e2y,
      py = d[2] * e2x - d[0] * e2z,
      pz = d[0] * e2y - d[1] * e2x,
      det = e1x * px + e1y * py + e1z * pz;
    if (det > -1e-12 && det < 1e-12) return -1;
    const f = 1 / det,
      sx = o[0] - a[0],
      sy = o[1] - a[1],
      sz = o[2] - a[2],
      u = f * (sx * px + sy * py + sz * pz);
    if (u < 0 || u > 1) return -1;
    const qx = sy * e1z - sz * e1y,
      qy = sz * e1x - sx * e1z,
      qz = sx * e1y - sy * e1x,
      v = f * (d[0] * qx + d[1] * qy + d[2] * qz);
    if (v < 0 || u + v > 1) return -1;
    const t = f * (e2x * qx + e2y * qy + e2z * qz);
    return t >= 0 && t <= 1 ? t : -1;
  };
  // THE AWNING'S OWN SHAPE, from its model: each triangle sorted into its part by where its middle is
  const AG = awn[0].geo,
    AP = AG.attributes.position.array,
    AI = AG.index ? AG.index.array : null,
    AN = AI ? AI.length : AP.length / 3,
    { W, P: PJ, D, A: AY, SC } = K,
    TOP = -D - 0.025, // (`awn`'s top: the bar's foot; under it the valance is blown)
    BLOW = 0.13,
    line = (z) => 0.036 + ((-D + 0.026 - 0.036) * (z - 0.045)) / (PJ - 0.02), // (the canvas's top, unsagged, at z)
    partOf = (x, y, z) =>
      z < 0.055 && Math.abs(y) < 0.05
        ? 'rail'
        : z < 0.05 && y > 0.25
          ? 'plate'
          : z > PJ + 0.012 && y < -D + 0.03
            ? 'valance'
            : Math.abs(y + D) < 0.03 && Math.abs(z - PJ) < 0.03
              ? 'bar'
              : y > line(z) + 0.03
                ? 'tie rod'
                : (Math.abs(x) > W / 2 - 0.08 || Math.abs(x) < 0.05) && y < line(z) - 0.02
                  ? 'arm'
                  : 'canvas',
    own = []; // [part, a, b, c] in its own metres, at rest; and the valance's blown full out
  const blow = (p) => [p[0], p[1], p[2] + BLOW * Math.max(TOP - p[1], 0)];
  for (let t = 0; t < AN; t += 3) {
    const v = [0, 1, 2].map((k) => {
      const i = (AI ? AI[t + k] : t + k) * 3;
      return [AP[i], AP[i + 1], AP[i + 2]];
    });
    const part = partOf((v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3, (v[0][2] + v[1][2] + v[2][2]) / 3);
    if (part === 'rail' || part === 'plate') continue;
    own.push([part, ...v]);
    if (part === 'valance') own.push(['valance blown', ...v.map(blow)]);
  }
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9,
    z1 = -1e9;
  for (let v = 0; v < AP.length; v += 3) {
    x0 = Math.min(x0, AP[v]);
    x1 = Math.max(x1, AP[v]);
    y0 = Math.min(y0, AP[v + 1]);
    y1 = Math.max(y1, AP[v + 1]);
    z1 = Math.max(z1, AP[v + 2]);
  }
  const tri = (m) => (m && m.geometry ? (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 : 0),
    ab = S.sc.built.find((b) => b.prop === 'awning'),
    shape = {
      x: [x0, x1],
      y: [y0, y1],
      z: z1 + BLOW * (TOP - y0),
      parts: [...new Set(own.map((o) => o[0]))],
      tris: [tri(ab.solid), tri(ab.lo)],
    };
  const res = [];
  for (const A of awn) {
    inv.fromArray(A.M).invert();
    const s = Math.hypot(A.M[0], A.M[1], A.M[2]),
      box = [x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, -0.15, shape.z + 0.05];
    // the triangles of everything near, in the awning's own frame, that reach into the box it sweeps
    const tris = [];
    const take = (e) => {
      if (e === A) return;
      const dx = e.c[0] - A.c[0],
        dy = e.c[1] - A.c[1],
        dz = e.c[2] - A.c[2],
        R = e.r + A.r + 1;
      if (dx * dx + dy * dy + dz * dz > R * R) return;
      rel.multiplyMatrices(inv, tmpM.fromArray(e.M));
      const E = rel.elements,
        P = e.geo.attributes.position.array,
        ix = e.geo.index ? e.geo.index.array : null,
        n = ix ? ix.length : P.length / 3,
        L = new Float32Array(P.length);
      for (let v = 0; v < P.length; v += 3) {
        const px = P[v],
          py = P[v + 1],
          pz = P[v + 2];
        L[v] = E[0] * px + E[4] * py + E[8] * pz + E[12];
        L[v + 1] = E[1] * px + E[5] * py + E[9] * pz + E[13];
        L[v + 2] = E[2] * px + E[6] * py + E[10] * pz + E[14];
      }
      for (let t = 0; t < n; t += 3) {
        const i = (ix ? ix[t] : t) * 3,
          j = (ix ? ix[t + 1] : t + 1) * 3,
          k = (ix ? ix[t + 2] : t + 2) * 3;
        if (Math.max(L[i], L[j], L[k]) < box[0] || Math.min(L[i], L[j], L[k]) > box[1]) continue;
        if (Math.max(L[i + 1], L[j + 1], L[k + 1]) < box[2] || Math.min(L[i + 1], L[j + 1], L[k + 1]) > box[3]) continue;
        if (Math.max(L[i + 2], L[j + 2], L[k + 2]) < box[4] || Math.min(L[i + 2], L[j + 2], L[k + 2]) > box[5]) continue;
        tris.push([e.prop, [L[i], L[i + 1], L[i + 2]], [L[j], L[j + 1], L[j + 2]], [L[k], L[k + 1], L[k + 2]]]);
      }
    };
    for (const e of all) take(e);
    for (const e of plain) take(e);
    const ex = {},
      hits = {}, // part → { prop → n }
      hit = (part, prop) => {
        const H = (hits[part] = hits[part] || {});
        H[prop] = (H[prop] || 0) + 1;
      },
      edges = (a, b, c) => [
        [a, b],
        [b, c],
        [c, a],
      ],
      dir = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    // its edges through their triangles, and their edges through its
    for (const [part, a, b, c] of own)
      for (const [prop, p, q, r] of tris) {
        let cut = false;
        for (const [u, v] of edges(a, b, c)) if (segTri(u, dir(u, v), p, q, r) >= 0) cut = true;
        if (!cut) for (const [u, v] of edges(p, q, r)) if (segTri(u, dir(u, v), a, b, c) >= 0) cut = true;
        if (cut) {
          hit(part, prop);
          // (where: the middle of the first triangle of theirs it meets, in its own metres)
          if (!ex[part + ' in ' + prop]) ex[part + ' in ' + prop] = [0, 1, 2].map((k) => +((p[k] + q[k] + r[k]) / 3).toFixed(2));
        }
      }
    // the lines the valance's points sweep, from rest to full out
    for (const [part, a, b, c] of own)
      if (part === 'valance')
        for (const v of [a, b, c]) {
          const w = blow(v);
          if (w[2] - v[2] < 0.002) continue;
          for (const [prop, p, q, r] of tris) if (segTri(v, dir(v, w), p, q, r) >= 0) hit('valance swing', prop);
        }
    // held: the rail at its ends and its middle, each plate: the first face looking back from in front of it, and its back
    const held = [];
    for (const [what, x, y, back] of [
      ['rail', x0 + 0.06, 0, -0.03],
      ['rail', 0, 0, -0.03],
      ['rail', x1 - 0.06, 0, -0.03],
      ['plate', -SC, AY, -0.025],
      ['plate', SC, AY, -0.025],
    ]) {
      let face = null;
      const a = [x, y, 0.1],
        d = [0, 0, -0.3];
      for (const [prop, p, q, r] of tris) {
        const t = segTri(a, d, p, q, r);
        if (t >= 0 && (face === null || t < face.t)) face = { t, prop };
      }
      const zFace = face ? a[2] - face.t * 0.3 : null;
      held.push({ what, z: face ? +zFace.toFixed(3) : null, by: face ? face.prop : null, ok: !!face && zFace >= back + 0.005 && zFace <= 0.06 });
    }
    // the land (and the built rock the scenery answers for): any of the canvas or the valance under it?
    let rock = 0;
    const Wd = (x, y, z) => [
      A.M[0] * x + A.M[4] * y + A.M[8] * z + A.M[12],
      A.M[1] * x + A.M[5] * y + A.M[9] * z + A.M[13],
      A.M[2] * x + A.M[6] * y + A.M[10] * z + A.M[14],
    ];
    for (let i = 0; i < 7; i++)
      for (const [y, z] of [
        [0.03, 0.02],
        [-D / 2, PJ / 2],
        [-D, PJ + 0.03],
        [y0, PJ + 0.03 + BLOW * (TOP - y0)],
      ]) {
        const w = Wd(x0 + ((x1 - x0) * i) / 6, y, z);
        if (S._hAt(w[0], w[2]) > w[1] + 0.05) rock++;
      }
    if (rock) hit('canvas', 'the rock');
    // whose it is: the nearest house, hall or tower
    let host = null,
      hd = 1e9;
    for (const e of all) {
      if (!/^cliff(house|hall|tower)(_b)?$/.test(e.prop)) continue;
      const d = Math.hypot(e.M[12] - A.M[12], e.M[13] - A.M[13], e.M[14] - A.M[14]);
      if (d < hd) ((hd = d), (host = e));
    }
    let lx = null;
    if (host) {
      tmpM.fromArray(host.M).invert();
      const E = tmpM.elements,
        p = [A.M[12], A.M[13], A.M[14]];
      lx = [0, 1, 2].map((k) => +(E[k] * p[0] + E[4 + k] * p[1] + E[8 + k] * p[2] + E[12 + k]).toFixed(2));
    }
    let bu = 0,
      bd = 1e18;
    for (let u = 0; u < T.count; u += 4) {
      const q = (A.M[12] - T.pos[u * 3]) ** 2 + (A.M[14] - T.pos[u * 3 + 2]) ** 2;
      if (q < bd) ((bd = q), (bu = u));
    }
    const clip = Object.values(hits).reduce((n, H) => n + Object.values(H).reduce((a, b) => a + b, 0), 0);
    res.push({
      pos: [Math.round(A.M[12]), Math.round(A.M[13]), Math.round(A.M[14])],
      s: Math.round(bu * T.ds),
      d: Math.round(Math.sqrt(bd)),
      scale: +s.toFixed(2),
      host: host ? host.prop : null,
      on: lx,
      hits,
      ex,
      clip,
      held,
    });
  }
  return { n: awn.length, shape, res };
}, K);
if (!out.n) console.log(id + ': no awnings');
else {
  const R = out.res,
    bad = R.filter((r) => r.clip),
    loose = R.filter((r) => r.held.some((h) => !h.ok)),
    by = {};
  for (const r of R) for (const part in r.hits) for (const p in r.hits[part]) (by[part + ' in ' + p] = by[part + ' in ' + p] || new Set()).add(r);
  console.log(
    `${id}: ${out.n} awnings; ${bad.length} pass through something (at rest or in their swing); ${loose.length} hang from nothing (rail or plate not in anything)`,
  );
  const sh = out.shape;
  console.log(
    `   its shape, measured: x ${sh.x.map((v) => v.toFixed(2)).join(' to ')}, y ${sh.y.map((v) => v.toFixed(2)).join(' to ')}, out to z ${sh.z.toFixed(2)} blown; ${sh.tris[0]} triangles near, ${sh.tris[1] || 'no'} far; parts tested: ${sh.parts.join(', ')}`,
  );
  const hosts = {};
  for (const r of R) {
    const h = (hosts[r.host] = hosts[r.host] || { n: 0, clip: 0, loose: 0 });
    h.n++;
    if (r.clip) h.clip++;
    if (r.held.some((q) => !q.ok)) h.loose++;
  }
  for (const k in hosts) console.log(`   on ${k}: ${hosts[k].n}, of which ${hosts[k].clip} clip and ${hosts[k].loose} hang from nothing`);
  for (const k of Object.keys(by).sort((a, b) => by[b].size - by[a].size)) console.log(`   ${k}: ${by[k].size} awnings`);
  const lr = {};
  for (const r of loose) for (const h of r.held) if (!h.ok) lr[h.what + ' at ' + h.z] = (lr[h.what + ' at ' + h.z] || 0) + 1;
  if (loose.length) console.log('   not held: ' + JSON.stringify(lr));
  console.log('   the worst:');
  for (const r of [...bad].sort((a, b) => b.clip - a.clip).slice(0, 12))
    console.log(
      `      at ${r.pos.join(',')} (${r.s} m, ${r.d} m from the road) on ${r.host} at its ${r.on}: ${r.clip} triangles cut; ` +
        JSON.stringify(r.hits) +
        ' at ' +
        JSON.stringify(r.ex),
    );
  for (const r of loose.slice(0, 6))
    console.log(`      loose at ${r.pos.join(',')} on ${r.host} at its ${r.on}: ` + JSON.stringify(r.held.filter((h) => !h.ok)));
}
if (OUT) writeFileSync(OUT, JSON.stringify(out));
if (logs.length) console.log(logs.join('|'));
await browser.close();
