// Small 2D-canvas effects for the result screens: a chequered flag in the wind, and fireworks and streamers for the
// award ceremony. Each runs itself while its canvas is on the page and its screen is showing, and stops when it is not.

const showing = (c) => {
  if (!c.isConnected) return null;
  const s = c.closest('.screen');
  return !s || s.classList.contains('show');
};
function fit(c, max = 2) {
  const dpr = Math.min(max, window.devicePixelRatio || 1),
    w = Math.round(c.clientWidth * dpr),
    h = Math.round(c.clientHeight * dpr);
  if (w > 1 && h > 1 && (c.width !== w || c.height !== h)) {
    c.width = w;
    c.height = h;
  }
  return dpr;
}

/** A chequered flag on its staff, flying. The staff is at the canvas's left edge. */
export function wavingFlag(c) {
  const g = c.getContext('2d'),
    COLS = 9,
    ROWS = 6,
    SL = 54;
  const draw = (now) => {
    const on = showing(c);
    if (on === null) return;
    requestAnimationFrame(draw);
    if (!on) return;
    fit(c);
    const W = c.width,
      H = c.height,
      t = now / 1000,
      pole = W * 0.045,
      fw = W - pole * 2.4,
      fh = H * 0.62,
      top = H * 0.07;
    g.clearRect(0, 0, W, H);
    // staff
    g.fillStyle = '#fff4e0';
    g.fillRect(pole * 0.5, 0, pole * 0.42, H);
    g.beginPath();
    g.arc(pole * 0.71, pole * 0.5, pole * 0.5, 0, 6.3);
    g.fillStyle = '#ffc247';
    g.fill();
    // cloth, a slice at a time: each slice rides a travelling wave that grows away from the staff
    for (let s = 0; s < SL; s++) {
      const u = s / SL,
        x = pole + u * fw,
        amp = fh * 0.11 * (0.25 + u),
        ph = u * 7.2 - t * 5.2;
      const y = top + Math.sin(ph) * amp + Math.sin(ph * 0.47 + 1.3) * amp * 0.5 + u * fh * 0.05,
        slope = Math.cos(ph);
      const shade = 0.5 + 0.5 * slope,
        col = Math.floor(u * COLS),
        sw = fw / SL + 1;
      for (let r = 0; r < ROWS; r++) {
        const light = (col + r) % 2 === 0,
          v = light ? 205 + 50 * shade : 22 + 34 * shade;
        g.fillStyle = `rgb(${v | 0},${(light ? v * 0.98 : v * 0.9) | 0},${(light ? v * 0.94 : v * 1.05) | 0})`;
        g.fillRect(x, y + (r * fh) / ROWS, sw, fh / ROWS + 1);
      }
    }
  };
  requestAnimationFrame(draw);
  return c;
}

/**
 * The ceremony: rockets going up behind everything and streamers coming down in front of them. `tier` 1 is gold (the full
 * show), 2 and 3 are quieter, 0 (no trophy) is a few streamers and no fireworks.
 */
export function celebrate(c, { tier = 1, colors = ['#ffc247', '#ff4fa3'] } = {}) {
  const g = c.getContext('2d'),
    sparks = [],
    ribbons = [],
    rockets = [];
  const PAL = [...colors, '#ffe08a', '#ffffff', '#58e6c8', '#ff8a2a'];
  const rate = [0.25, 1.5, 0.9, 0.6][tier] || 0,
    nRib = [30, 110, 70, 50][tier] || 30;
  let last = 0,
    due = 0.3;
  const draw = (now) => {
    const on = showing(c);
    if (on === null) return;
    requestAnimationFrame(draw);
    if (!on) {
      last = 0;
      return;
    }
    const dpr = fit(c, 1.5),
      W = c.width,
      H = c.height,
      dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    g.clearRect(0, 0, W, H);
    // rockets
    due -= dt;
    if (rate && due <= 0) {
      due = (0.35 + Math.random() * 0.9) / rate;
      rockets.push({
        x: W * (0.12 + Math.random() * 0.76),
        y: H,
        vy: -H * (0.85 + Math.random() * 0.4),
        top: H * (0.12 + Math.random() * 0.3),
        col: PAL[(Math.random() * PAL.length) | 0],
      });
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy * dt;
      r.vy += H * 0.5 * dt;
      g.fillStyle = r.col;
      g.fillRect(r.x - dpr, r.y, 2 * dpr, 10 * dpr);
      if (r.y <= r.top || r.vy > -H * 0.12) {
        const n = 46 + ((Math.random() * 30) | 0),
          sp = H * (0.16 + Math.random() * 0.12);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * 6.283 + Math.random() * 0.2,
            v = sp * (0.55 + Math.random() * 0.6);
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col: Math.random() < 0.2 ? '#ffffff' : r.col });
        }
        rockets.splice(i, 1);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt * 0.75;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      s.vx *= 1 - 1.4 * dt;
      s.vy = s.vy * (1 - 1.4 * dt) + H * 0.22 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      g.globalAlpha = Math.min(1, s.life * 1.6);
      g.fillStyle = s.col;
      const z = (1.2 + s.life * 1.8) * dpr;
      g.fillRect(s.x - z / 2, s.y - z / 2, z, z);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // streamers
    while (ribbons.length < nRib)
      ribbons.push({
        x: Math.random() * W,
        y: -Math.random() * H,
        vy: H * (0.1 + Math.random() * 0.16),
        sway: Math.random() * 6.3,
        rot: Math.random() * 6.3,
        vr: (Math.random() - 0.5) * 7,
        w: (5 + Math.random() * 7) * dpr,
        h: (12 + Math.random() * 16) * dpr,
        col: PAL[(Math.random() * PAL.length) | 0],
      });
    for (const r of ribbons) {
      r.y += r.vy * dt;
      r.sway += dt * 2.2;
      r.rot += r.vr * dt;
      r.x += Math.sin(r.sway) * 40 * dpr * dt;
      if (r.y > H + 30) {
        r.y = -30;
        r.x = Math.random() * W;
      }
      g.save();
      g.translate(r.x, r.y);
      g.rotate(r.rot);
      g.scale(1, Math.cos(r.sway * 1.7));
      g.fillStyle = r.col;
      g.globalAlpha = 0.9;
      g.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
      g.restore();
    }
    g.globalAlpha = 1;
  };
  requestAnimationFrame(draw);
  return c;
}
