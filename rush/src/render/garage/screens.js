// THE BAY'S SCREENS: one small canvas holds every screen in the room (a grid of cells), redrawn a few times a second:
// scrolling telemetry, a turning wireframe of the car, graphs, a charge readout, a radar sweep. One texture, one draw.
import { CanvasTexture, SRGBColorSpace, LinearFilter } from 'three';

const CYAN = '#5fe6ff',
  AMBER = '#ffb347',
  RED = '#ff5a4a',
  GREEN = '#7dff9a';
const COLS = 4,
  ROWS = 3;
export const SLOTS = ['tele', 'wire', 'graph', 'charge', 'diag', 'radar', 'bars', 'tele2', 'cells', 'log', 'wave', 'status'];

/** `lv` 2 high (1024 wide), 1 medium (512), 0 low (256). */
export function makeScreens(lv) {
  const W = lv === 2 ? 1024 : lv === 1 ? 512 : 256,
    cw = W / COLS,
    ch = Math.round(cw * 0.625),
    H = ch * ROWS;
  const c = document.createElement('canvas');
  c.width = W;
  // (a power of two tall, the cells in its top part)
  c.height = 1 << Math.ceil(Math.log2(H));
  const g = c.getContext('2d');
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  const rect = (name) => {
    const i = SLOTS.indexOf(name),
      x = (i % COLS) * cw,
      y = Math.floor(i / COLS) * ch;
    return [(x + 2) / W, 1 - (y + ch - 2) / c.height, (x + cw - 2) / W, 1 - (y + 2) / c.height];
  };
  const s = cw / 256; // (drawn at 256 per cell, scaled)
  let seed = 17;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lines = Array.from({ length: 40 }, () => {
    const k = Math.floor(R() * 6);
    return ['PWR', 'TMP', 'FLX', 'ION', 'H2P', 'RPM'][k] + ' ' + (R() * 999).toFixed(1).padStart(6, ' ') + '  ' + (R() < 0.85 ? 'OK' : 'CHK');
  });
  const logs = ['ARM-L  CAL OK', 'ARM-R  CAL OK', 'CELL 4 92%', 'H2 LINE PRESS', 'COOLANT 3.2 L/M', 'TYRE FL 88 C', 'BAY DOOR SEALED', 'GRAV PLATE ON'];
  const bars = Array.from({ length: 12 }, () => R());

  const frame = (x, y, col) => {
    g.fillStyle = '#020a10';
    g.fillRect(x, y, cw, ch);
    const gr = g.createRadialGradient(x + cw / 2, y + ch / 2, 10, x + cw / 2, y + ch / 2, cw * 0.7);
    gr.addColorStop(0, 'rgba(30,80,110,.35)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, cw, ch);
    g.strokeStyle = col;
    g.globalAlpha = 0.5;
    g.lineWidth = 1;
    g.strokeRect(x + 4 * s, y + 4 * s, cw - 8 * s, ch - 8 * s);
    g.globalAlpha = 1;
  };
  const text = (t, x, y, size, col, align = 'left') => {
    g.font = `600 ${size * s}px monospace`;
    g.fillStyle = col;
    g.textAlign = align;
    g.fillText(t, x, y);
  };

  const draw = {
    tele(x, y, t, alt) {
      frame(x, y, CYAN);
      const lh = 13 * s,
        off = (t * (alt ? 9 : 14)) % lh,
        first = Math.floor((t * (alt ? 9 : 14)) / lh);
      g.save();
      g.beginPath();
      g.rect(x + 6 * s, y + 18 * s, cw - 12 * s, ch - 24 * s);
      g.clip();
      for (let k = 0; k < 12; k++) {
        const L = lines[(first + k + (alt ? 13 : 0)) % lines.length];
        text(L, x + 10 * s, y + 30 * s + k * lh - off, 11, L.endsWith('CHK') ? AMBER : CYAN);
      }
      g.restore();
      text(alt ? 'SYS BUS B' : 'TELEMETRY', x + 10 * s, y + 15 * s, 10, '#cfefff');
    },
    tele2(x, y, t) {
      this.tele(x, y, t, true);
    },
    wire(x, y, t) {
      frame(x, y, CYAN);
      // a car's hull as a wire box with wheels, turning
      const cx = x + cw / 2,
        cy = y + ch * 0.58,
        a = t * 0.5,
        ca = Math.cos(a),
        sa = Math.sin(a),
        k = 40 * s;
      const P = (px, py, pz) => {
        const rx = px * ca - pz * sa,
          rz = px * sa + pz * ca;
        return [cx + rx * k, cy - py * k + rz * k * 0.25];
      };
      g.strokeStyle = CYAN;
      g.lineWidth = 1;
      const hull = [
        [-2.4, 0.2],
        [-2.2, 0.55],
        [-0.6, 0.75],
        [0.3, 1.1],
        [1.3, 1.05],
        [2.4, 0.6],
        [2.5, 0.2],
      ];
      for (const z of [-0.9, 0.9]) {
        g.beginPath();
        hull.forEach(([px, py], i) => (i ? g.lineTo : g.moveTo).call(g, ...P(px, py, z)));
        g.closePath();
        g.stroke();
      }
      for (const [px, py] of hull) {
        g.beginPath();
        g.moveTo(...P(px, py, -0.9));
        g.lineTo(...P(px, py, 0.9));
        g.stroke();
      }
      g.strokeStyle = AMBER;
      for (const px of [-1.6, 1.6])
        for (const z of [-1.0, 1.0]) {
          g.beginPath();
          for (let i = 0; i <= 16; i++) {
            const q = (i / 16) * 6.283;
            (i ? g.lineTo : g.moveTo).call(g, ...P(px + Math.cos(q) * 0.42, 0.42 + Math.sin(q) * 0.42, z));
          }
          g.stroke();
        }
      text('HULL SCAN', x + 10 * s, y + 15 * s, 10, '#cfefff');
      text((((t * 7) % 100) | 0) + '%', x + cw - 10 * s, y + 15 * s, 10, CYAN, 'right');
    },
    graph(x, y, t) {
      frame(x, y, CYAN);
      g.strokeStyle = 'rgba(95,230,255,.18)';
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        g.moveTo(x + 8 * s, y + (k * ch) / 5);
        g.lineTo(x + cw - 8 * s, y + (k * ch) / 5);
        g.stroke();
      }
      for (const [col, f, amp, ph] of [
        [CYAN, 0.9, 0.22, 0],
        [AMBER, 0.45, 0.14, 2],
      ]) {
        g.strokeStyle = col;
        g.lineWidth = 1.5 * s;
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60,
            v = u * 8 + t * f + ph;
          const yy = y + ch * (0.55 - amp * (Math.sin(v) * 0.6 + Math.sin(v * 2.7 + 1) * 0.3 + Math.sin(v * 6.1) * 0.1));
          (i ? g.lineTo : g.moveTo).call(g, x + 8 * s + u * (cw - 16 * s), yy);
        }
        g.stroke();
      }
      text('OUTPUT kW', x + 10 * s, y + 15 * s, 10, '#cfefff');
    },
    charge(x, y, t) {
      frame(x, y, GREEN);
      const p = 0.62 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.05));
      text('CHARGING', x + 10 * s, y + 20 * s, 12, '#d8ffe4');
      text(Math.round(p * 100) + '%', x + cw / 2, y + ch * 0.62, 44, GREEN, 'center');
      g.strokeStyle = GREEN;
      g.strokeRect(x + 14 * s, y + ch * 0.75, cw - 28 * s, 12 * s);
      g.fillStyle = GREEN;
      const n = 20;
      for (let i = 0; i < n * p; i++) g.fillRect(x + 16 * s + i * ((cw - 32 * s) / n), y + ch * 0.75 + 2 * s, (cw - 32 * s) / n - 2 * s, 8 * s);
    },
    diag(x, y, t) {
      frame(x, y, CYAN);
      text('TYRES', x + 10 * s, y + 15 * s, 10, '#cfefff');
      const cx = x + cw / 2,
        cy = y + ch * 0.55;
      g.strokeStyle = CYAN;
      g.strokeRect(cx - 22 * s, cy - 40 * s, 44 * s, 80 * s);
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([sx, sy], i) => {
        const v = 80 + Math.sin(t * 0.3 + i * 1.7) * 6;
        g.fillStyle = v > 84 ? AMBER : CYAN;
        g.fillRect(cx + sx * 34 * s - 7 * s, cy + sy * 28 * s - 12 * s, 14 * s, 24 * s);
        text(v.toFixed(0) + 'C', cx + sx * 70 * s, cy + sy * 28 * s + 4 * s, 11, g.fillStyle, 'center');
      });
    },
    radar(x, y, t) {
      frame(x, y, CYAN);
      const cx = x + cw / 2,
        cy = y + ch / 2,
        r = ch * 0.4;
      g.strokeStyle = 'rgba(95,230,255,.4)';
      for (const k of [0.33, 0.66, 1]) {
        g.beginPath();
        g.arc(cx, cy, r * k, 0, 7);
        g.stroke();
      }
      const a = t * 0.8;
      const gr = g.createConicGradient ? g.createConicGradient(a - 1.2, cx, cy) : null;
      if (gr) {
        gr.addColorStop(0, 'rgba(95,230,255,0)');
        gr.addColorStop(0.19, 'rgba(95,230,255,.45)');
        gr.addColorStop(0.191, 'rgba(95,230,255,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(cx, cy, r, 0, 7);
        g.fill();
      }
      g.strokeStyle = CYAN;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
      g.fillStyle = AMBER;
      for (const [bx, by] of [
        [0.4, -0.3],
        [-0.5, 0.2],
        [0.1, 0.6],
      ])
        g.fillRect(cx + bx * r - 2 * s, cy + by * r - 2 * s, 4 * s, 4 * s);
      text('TRAFFIC', x + 10 * s, y + 15 * s, 10, '#cfefff');
    },
    bars(x, y, t) {
      frame(x, y, AMBER);
      text('CELL BANK', x + 10 * s, y + 15 * s, 10, '#ffe9cf');
      const n = bars.length,
        bw = (cw - 24 * s) / n;
      for (let i = 0; i < n; i++) {
        const v = 0.35 + 0.6 * (bars[i] * 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.4 + i)));
        g.fillStyle = v > 0.85 ? RED : i % 3 ? AMBER : CYAN;
        g.fillRect(x + 12 * s + i * bw, y + ch - 12 * s - v * (ch - 36 * s), bw - 3 * s, v * (ch - 36 * s));
      }
    },
    cells(x, y, t) {
      frame(x, y, CYAN);
      text('CELLS 1-15', x + 10 * s, y + 15 * s, 10, '#cfefff');
      for (let i = 0; i < 15; i++) {
        const cx2 = x + 16 * s + (i % 5) * 46 * s,
          cy2 = y + 28 * s + Math.floor(i / 5) * 40 * s;
        const on = (i * 7 + Math.floor(t * 0.2)) % 11 !== 0;
        g.strokeStyle = on ? CYAN : AMBER;
        g.strokeRect(cx2, cy2, 38 * s, 30 * s);
        g.fillStyle = on ? 'rgba(95,230,255,.35)' : 'rgba(255,179,71,.5)';
        g.fillRect(cx2 + 2 * s, cy2 + 30 * s - 26 * s * (0.4 + (0.6 * ((i * 37) % 10)) / 10), 34 * s, 26 * s * (0.4 + (0.6 * ((i * 37) % 10)) / 10) - 2 * s);
      }
    },
    log(x, y, t) {
      frame(x, y, CYAN);
      text('EVENTS', x + 10 * s, y + 15 * s, 10, '#cfefff');
      const first = Math.floor(t / 2.5);
      for (let k = 0; k < 8; k++) {
        const L = logs[(first + k) % logs.length];
        text('> ' + L, x + 10 * s, y + 32 * s + k * 15 * s, 11, k === 7 ? AMBER : CYAN);
      }
    },
    wave(x, y, t) {
      frame(x, y, CYAN);
      text('FIELD', x + 10 * s, y + 15 * s, 10, '#cfefff');
      g.strokeStyle = CYAN;
      g.lineWidth = 1.2 * s;
      for (let r = 0; r < 3; r++) {
        g.beginPath();
        for (let i = 0; i <= 50; i++) {
          const u = i / 50;
          (i ? g.lineTo : g.moveTo).call(
            g,
            x + 10 * s + u * (cw - 20 * s),
            y + ch * (0.35 + r * 0.2) + Math.sin(u * 14 + t * (1.2 + r * 0.4)) * Math.sin(u * 3.14) * 12 * s,
          );
        }
        g.stroke();
      }
    },
    status(x, y, t) {
      frame(x, y, GREEN);
      text('BAY 07', x + 10 * s, y + 20 * s, 14, '#d8ffe4');
      ['PRESSURE', 'O2 MIX', 'GRAV', 'POWER', 'DOCK'].forEach((L, k) => {
        text(L, x + 14 * s, y + 44 * s + k * 20 * s, 11, '#cfefff');
        const ok = !(k === 3 && Math.sin(t * 0.3) > 0.7);
        text(ok ? 'NOMINAL' : 'PEAK', x + cw - 14 * s, y + 44 * s + k * 20 * s, 11, ok ? GREEN : AMBER, 'right');
      });
    },
  };

  let acc = 1e9;
  const period = lv === 2 ? 0.1 : lv === 1 ? 0.15 : 0.25;
  return {
    tex,
    rect,
    update(t, dt) {
      acc += dt;
      if (acc < period) return;
      acc = 0;
      SLOTS.forEach((name, i) => {
        g.save();
        draw[name].call(draw, (i % COLS) * cw, Math.floor(i / COLS) * ch, t);
        g.restore();
        // scan lines
      });
      g.fillStyle = 'rgba(0,0,0,.18)';
      for (let yy = 0; yy < H; yy += 3) g.fillRect(0, yy, W, 1);
      tex.needsUpdate = true;
    },
  };
}
