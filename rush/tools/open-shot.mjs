// Plan view of unclosed layouts (all flex = 0), to see what closure has to make up: node tools/open-shot.mjs id [id…] → dist/open.png
import { chromium } from 'playwright';
import { TRACKS } from '../src/track/tracks.js';
const ids = process.argv.slice(2);
let html = '<body style="margin:0;background:#111;color:#ccc;font:12px sans-serif;display:flex;flex-wrap:wrap">';
for (const id of ids) {
  const b = TRACKS[id].layout.layoutOpen(),
    P = b.points;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const p of P) {
    x0 = Math.min(x0, p.p.x);
    x1 = Math.max(x1, p.p.x);
    z0 = Math.min(z0, p.p.z);
    z1 = Math.max(z1, p.p.z);
  }
  const W = 620,
    pad = 30,
    k = (W - pad * 2) / Math.max(x1 - x0, z1 - z0),
    H = (z1 - z0) * k + pad * 2;
  let s = '<polyline fill="none" stroke="#6cf" stroke-width="2" points="';
  for (let i = 0; i < P.length; i += 4) s += `${pad + (P[i].p.x - x0) * k},${pad + (P[i].p.z - z0) * k} `;
  s += '"/>';
  for (const f of b.features) {
    const p = P[Math.floor((f.i0 + f.i1) / 2)].p;
    s += `<text x="${pad + (p.x - x0) * k + 5}" y="${pad + (p.z - z0) * k}" fill="#fff" font-size="10">${f.name}</text>`;
  }
  s += `<circle cx="${pad + (P[0].p.x - x0) * k}" cy="${pad + (P[0].p.z - z0) * k}" r="6" fill="#fff"/><circle cx="${pad + (b.pos.x - x0) * k}" cy="${pad + (b.pos.z - z0) * k}" r="6" fill="#f55"/>`;
  html += `<div><div style="padding:4px 8px">${id} open · ${(x1 - x0).toFixed(0)} × ${(z1 - z0).toFixed(0)} m</div><svg width="${W}" height="${H}">${s}</svg></div>`;
}
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1260, height: 700 } });
await page.setContent(html);
await page.screenshot({ path: 'dist/open.png', fullPage: true });
await browser.close();
