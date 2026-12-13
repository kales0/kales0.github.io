// Plan and side views of circuits, coloured by height: node tools/plan-shot.mjs id [id…]  → dist/plan.png
import { chromium } from 'playwright';
import { TRACKS, makeTrack } from '../src/track/tracks.js';
import { Track } from '../src/track/Track.js';
const ids = process.argv.slice(2);
if (!ids.length) ids.push(...Object.keys(TRACKS));
let html = '<body style="margin:0;background:#111;color:#ccc;font:12px sans-serif;display:flex;flex-wrap:wrap">';
for (const id of ids) {
  const t = makeTrack(id),
    b = t.bounds,
    W = 620,
    pad = 30;
  const k = (W - pad * 2) / Math.max(b.maxX - b.minX, b.maxZ - b.minZ),
    H = (b.maxZ - b.minZ) * k + pad * 2;
  let s = '';
  for (let i = 0; i < t.count; i += 3) {
    const j = (i + 3) % t.count,
      y = (t.pos[i * 3 + 1] - b.minY) / (b.maxY - b.minY || 1);
    const surf = t.flags[i] & 1;
    s += `<line x1="${pad + (t.pos[i * 3] - b.minX) * k}" y1="${pad + (t.pos[i * 3 + 2] - b.minZ) * k}" x2="${pad + (t.pos[j * 3] - b.minX) * k}" y2="${pad + (t.pos[j * 3 + 2] - b.minZ) * k}" stroke="hsl(${240 - y * 240},90%,60%)" stroke-width="${surf ? 4 : 1.5}"/>`;
  }
  for (const f of t.features) {
    const i = Math.floor((f.u0 + f.u1) / 2) % t.count;
    s += `<text x="${pad + (t.pos[i * 3] - b.minX) * k + 6}" y="${pad + (t.pos[i * 3 + 2] - b.minZ) * k}" fill="#fff" font-size="10">${f.name}</text>`;
  }
  s += `<circle cx="${pad + (t.pos[0] - b.minX) * k}" cy="${pad + (t.pos[2] - b.minZ) * k}" r="6" fill="#fff"/>`;
  // side view: height against distance
  let e = '';
  const EH = 110;
  for (let i = 0; i < t.count; i += 4) e += `${(i / t.count) * W},${EH - 8 - ((t.pos[i * 3 + 1] - b.minY) / (b.maxY - b.minY || 1)) * (EH - 16)} `;
  html += `<div><div style="padding:4px 8px">${id} · ${(t.length / 1000).toFixed(2)} km · y ${b.minY.toFixed(0)}..${b.maxY.toFixed(0)} · ${(b.maxX - b.minX).toFixed(0)} × ${(b.maxZ - b.minZ).toFixed(0)} m</div><svg width="${W}" height="${H}">${s}</svg><br><svg width="${W}" height="${EH}"><polyline points="${e}" fill="none" stroke="#8cf" stroke-width="1.5"/></svg></div>`;
}
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1260, height: 900 } });
await page.setContent(html);
await page.screenshot({ path: 'dist/plan.png', fullPage: true });
await browser.close();
