// The painting of a road's three textures (colour, roughness, bumps): a second of 2D canvas work per look, and nothing but canvas
// work, so it can be done on a worker thread (jobs/index.js `roadPaint`) while the game goes on drawing. No three.js in here.
import { makeRng, fbm3, clamp, smoothstep } from '../core/math.js';

export const ROAD_TILE = 18; // metres per texture repeat

/** Paint a look's road. Returns the three canvases (OffscreenCanvas in a worker). */
export function paintRoadCanvases(th) {
  const S = 1024;
  const mk = () => {
    if (typeof document === 'undefined') return new OffscreenCanvas(S, S);
    const c = document.createElement('canvas');
    c.width = c.height = S;
    return c;
  }; // (in a worker there is no document)
  const alb = mk(),
    rgh = mk(),
    nrm = mk();
  const a = alb.getContext('2d'),
    r = rgh.getContext('2d'),
    n = nrm.getContext('2d');
  const rng = makeRng(77);
  const m = S / ROAD_TILE; // pixels per metre

  // base: warm pale tarmac
  a.fillStyle = th.asphalt;
  a.fillRect(0, 0, S, S);
  r.fillStyle = 'rgb(0,150,0)';
  r.fillRect(0, 0, S, S);
  // aggregate speckle
  const img = a.getImageData(0, 0, S, S),
    d = img.data;
  const rimg = r.getImageData(0, 0, S, S),
    rd = rimg.data;
  const nimg = n.createImageData(S, S),
    nd = nimg.data;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S,
        v = y / S;
      // tileable noise via a torus mapping
      const ax = Math.cos(u * 6.2832),
        ay = Math.sin(u * 6.2832),
        bx = Math.cos(v * 6.2832),
        by = Math.sin(v * 6.2832);
      const big = fbm3(ax * 1.3 + 5, ay * 1.3 + bx * 1.3, by * 1.3, 4);
      const fine = rng();
      h[y * S + x] = big * 0.6 + fine * 0.4;
      const k = (y * S + x) * 4;
      const shade = 0.86 + big * 0.22 + (fine - 0.5) * 0.16;
      d[k] *= shade;
      d[k + 1] *= shade;
      d[k + 2] *= shade;
      rd[k + 1] = clamp(150 + (big - 0.5) * 70 + (fine - 0.5) * 50, 0, 255);
    }
  a.putImageData(img, 0, 0);
  r.putImageData(rimg, 0, 0);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const xl = h[y * S + ((x + S - 1) % S)],
        xr = h[y * S + ((x + 1) % S)];
      const yu = h[((y + S - 1) % S) * S + x],
        yd = h[((y + 1) % S) * S + x];
      const k = (y * S + x) * 4;
      nd[k] = 128 + (xl - xr) * 150;
      nd[k + 1] = 128 + (yu - yd) * 150;
      nd[k + 2] = 255;
      nd[k + 3] = 255;
    }
  n.putImageData(nimg, 0, 0);

  // rubbered-in racing lanes: darker, a little glossier (not much: a mirror lane down a polished road was a white streak under
  // a low sun or a lamp: see the roughness floor in RoadDetail.js)
  const lane = (cx, w, alpha) => {
    const g = a.createLinearGradient((cx - w) * m, 0, (cx + w) * m, 0);
    g.addColorStop(0, `rgba(${th.wear},0)`);
    g.addColorStop(0.5, `rgba(${th.wear},${alpha})`);
    g.addColorStop(1, `rgba(${th.wear},0)`);
    a.fillStyle = g;
    a.fillRect((cx - w) * m, 0, 2 * w * m, S);
    const g2 = r.createLinearGradient((cx - w) * m, 0, (cx + w) * m, 0);
    g2.addColorStop(0, 'rgba(0,105,0,0)');
    g2.addColorStop(0.5, `rgba(0,105,0,${alpha * 1.3})`);
    g2.addColorStop(1, 'rgba(0,105,0,0)');
    r.fillStyle = g2;
    r.fillRect((cx - w) * m, 0, 2 * w * m, S);
  };
  lane(5.4, 2.2, 0.36);
  lane(9, 2.4, 0.42);
  lane(12.6, 2.2, 0.36);
  // streaky tyre marks
  a.globalAlpha = 0.1;
  a.strokeStyle = '#1c1715';
  for (let i = 0; i < 46; i++) {
    const x = rng.range(2.5, 15.5) * m;
    a.lineWidth = rng.range(2, 9);
    a.beginPath();
    a.moveTo(x, 0);
    a.bezierCurveTo(x + rng.range(-20, 20), S * 0.3, x + rng.range(-20, 20), S * 0.6, x, S);
    a.stroke();
  }
  a.globalAlpha = 1;
  // expansion joints — a metronome for speed
  for (const y of [0, S / 3, (2 * S) / 3]) {
    a.fillStyle = `rgba(${th.wear},0.55)`;
    a.fillRect(0, y, S, 3);
    a.fillStyle = 'rgba(255,240,225,0.16)';
    a.fillRect(0, y + 3, S, 2);
  }
  const paint = (x0, w, y0, hgt, color, rough = 95) => {
    a.fillStyle = color;
    a.fillRect(x0 * m, y0, w * m, hgt);
    r.fillStyle = `rgb(0,${rough},0)`;
    r.fillRect(x0 * m, y0, w * m, hgt);
  };
  // rumble strips on both edges
  const blocks = 8,
    bh = S / blocks;
  for (let i = 0; i < blocks; i++) {
    const col = th.kerb[i % 2 ? 0 : 1];
    paint(0, 0.85, i * bh, bh, col);
    paint(ROAD_TILE - 0.85, 0.85, i * bh, bh, col);
  }
  paint(0.85, 0.22, 0, S, th.edge);
  paint(ROAD_TILE - 1.07, 0.22, 0, S, th.edge);
  // NO PAINTED LANE DASHES (the owner, 13 December: "the center dots are lights, but more painted dashed lines are weird for
  // a race track to have"). There were two rows of short faint dashes, one every eighteen metres. The centre is marked by
  // lights set into the surface (TrackMesh._buildStuds), not by paint; the edges by the kerbs and edge lines above.
  // paint wear
  const wear = a.getImageData(0, 0, S, S),
    wd = wear.data;
  for (let k = 0; k < wd.length; k += 4) {
    const f = 0.93 + rng() * 0.07;
    wd[k] *= f;
    wd[k + 1] *= f;
    wd[k + 2] *= f;
  }
  a.putImageData(wear, 0, 0);
  return { alb, rgh, nrm };
}

/**
 * THE SAME ASPHALT WITH NOTHING PAINTED ON IT: the ground of an open area (TrackMesh `roadOpen`). The road's picture is a road:
 * kerbs and edge lines at its sides, three rubbered-in lanes and streaks of tyre marks along it, a joint across it every six
 * metres. Squeezed or stretched to fit a place a hundred metres wide those are what smeared into streaks and "squiggles" (the
 * owner, of Solstice's Lantern Parade); laid at their true size, edge to edge and over again, they would be lanes and lines
 * down a place that is meant to have none ("none of the maps with big open areas should be forcing ugly roads down the middle
 * .. it should feel like a open area to drive and chose your own path"). So an open area is given this: the road's own base,
 * stone for stone (the same numbers in the same order as `paintRoadCanvases` begins with, so it is the same asphalt and no
 * "different texture"), with the same wear on it and none of the paint. It repeats every eighteen metres BOTH ways without a
 * seam (the big tone is made on a torus, the speckle has no neighbours), which the road's picture cannot do across.
 * One picture, 1024 square: red, green and blue the colour (as the canvas has it: sRGB), and in the fourth channel how rough
 * it is, which the road keeps in a picture of its own. Bytes, not a canvas: a canvas multiplies colour by its fourth channel.
 */
export function paintRoadPlain(th) {
  const S = 1024,
    one = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), { width: 1, height: 1 }),
    g = one.getContext('2d');
  g.fillStyle = th.asphalt;
  g.fillRect(0, 0, 1, 1);
  const base = g.getImageData(0, 0, 1, 1).data, // (the asphalt as the road's own canvas reads it, to the byte)
    out = new Uint8ClampedArray(S * S * 4),
    rng = makeRng(77), // (the road's own seed: the same stones)
    worn = makeRng(7741);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const u = x / S,
        v = y / S,
        ax = Math.cos(u * 6.2832),
        ay = Math.sin(u * 6.2832),
        bx = Math.cos(v * 6.2832),
        by = Math.sin(v * 6.2832),
        big = fbm3(ax * 1.3 + 5, ay * 1.3 + bx * 1.3, by * 1.3, 4),
        fine = rng(),
        shade = 0.86 + big * 0.22 + (fine - 0.5) * 0.16,
        f = 0.93 + worn() * 0.07,
        k = (y * S + x) * 4;
      // (in two steps, each rounded to a byte, as the road's canvas is shaded and then worn)
      for (let c = 0; c < 3; c++) {
        out[k + c] = base[c] * shade;
        out[k + c] *= f;
      }
      out[k + 3] = 150 + (big - 0.5) * 70 + (fine - 0.5) * 50;
    }
  return out;
}
void clamp;
void smoothstep;
