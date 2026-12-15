// THE BAY'S FITTINGS, the kit: a few shared surfaces (worn gunmetal, chipped paint, rubber, glows) and a builder that places
// parts in a local frame and gathers them by surface, so a whole room of machines is merged into a handful of draws.
// Used by render/garage/props.js.
import {
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  BoxGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SkinnedMesh,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TIER = { low: 0, medium: 1, high: 2 };

const _e = new Euler(0, 0, 0, 'YXZ'),
  _q = new Quaternion(),
  _p = new Vector3(),
  _s = new Vector3(),
  _n = new Vector3(),
  _c = new Color();

/** A small seeded random, so the room is the same every time it is built. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** T·R·S as a matrix: position, rotation (yaw, pitch, roll: order YXZ) and scale. */
export function trs(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return new Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

const AX = { x: trs(0, 0, 0, 0, 0, -Math.PI / 2), y: new Matrix4(), z: trs(0, 0, 0, 0, Math.PI / 2, 0) };

/**
 * Gathers geometry by surface key, already placed in the room (or, for a skinned batch, in the bind pose) with a colour per
 * vertex and UVs laid by the dominant axis in metres (so textures keep one scale across every part), then merges each key.
 */
export class Batch {
  constructor(tier, skinned = false) {
    this.tier = tier;
    this.lv = TIER[tier] ?? 2;
    this.skinned = skinned;
    this.lists = new Map();
    this.tris = 0;
  }
  /** `o.c` colour (hex sRGB or [r,g,b] linear gains), `o.uv` 'box' (default) | 'keep' | [su, sv] scale of the own UVs,
   *  `o.bone` / `o.bone2` + `o.w2(vertexWorldPos)` the bones a skinned vertex follows. */
  add(key, geo, m, o = {}) {
    let g = geo.index ? geo : geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    g = g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
    g.applyMatrix4(m);
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      U = g.attributes.uv.array;
    const uvm = o.uv || 'box';
    if (uvm === 'box') {
      const s = o.ts || 1;
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(N[i * 3]),
          ay = Math.abs(N[i * 3 + 1]),
          az = Math.abs(N[i * 3 + 2]);
        const x = P[i * 3] * s,
          y = P[i * 3 + 1] * s,
          z = P[i * 3 + 2] * s;
        if (ay >= ax && ay >= az) ((U[i * 2] = x), (U[i * 2 + 1] = z));
        else if (ax >= az) ((U[i * 2] = z), (U[i * 2 + 1] = y));
        else ((U[i * 2] = x), (U[i * 2 + 1] = y));
      }
    } else if (Array.isArray(uvm)) for (let i = 0; i < n; i++) ((U[i * 2] *= uvm[0]), (U[i * 2 + 1] *= uvm[1]));
    const col = new Float32Array(n * 3);
    if (Array.isArray(o.c)) _c.setRGB(o.c[0], o.c[1], o.c[2]);
    else _c.set(o.c ?? 0xffffff);
    for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(col, 3));
    if (this.skinned) {
      const si = new Uint16Array(n * 4),
        sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        si[i * 4] = o.bone || 0;
        if (o.bone2 != null && o.w2) {
          const w = Math.max(0, Math.min(1, o.w2(_n.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))));
          si[i * 4 + 1] = o.bone2;
          sw[i * 4] = 1 - w;
          sw[i * 4 + 1] = w;
        } else sw[i * 4] = 1;
      }
      g.setAttribute('skinIndex', new BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
    }
    if (!this.lists.has(key)) this.lists.set(key, []);
    this.lists.get(key).push(g);
    this.tris += g.index.count / 3;
    this.byKey = this.byKey || {};
    this.byKey[key] = (this.byKey[key] || 0) + g.index.count / 3;
    if (o.tag) (this.byTag = this.byTag || {})[o.tag] = (this.byTag[o.tag] || 0) + g.index.count / 3;
  }
  /** One mesh per key (a SkinnedMesh for a skinned batch), added to `parent`. */
  build(parent, mats) {
    const out = {};
    for (const [key, list] of this.lists) {
      if (!mats[key]) throw new Error('garage props: no material ' + key);
      const g = mergeGeometries(list, false);
      list.forEach((x) => x.dispose());
      g.computeBoundingSphere();
      const m = this.skinned ? new SkinnedMesh(g, mats[key]) : new Mesh(g, mats[key]);
      m.name = 'prop:' + key;
      m.matrixAutoUpdate = this.skinned;
      m.updateMatrix();
      parent.add(m);
      out[key] = m;
    }
    this.lists.clear();
    return out;
  }
}

/** A frame to build in: every call places a part in this frame's local space. `lod`: the least tier (0 low, 1 medium, 2 high). */
export class Frame {
  constructor(batch, m = new Matrix4(), opts = {}) {
    this.b = batch;
    this.m = m;
    this.o = opts; // defaults for every part (bone, etc.)
  }
  get lv() {
    return this.b.lv;
  }
  child(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, opts) {
    return new Frame(this.b, this.m.clone().multiply(trs(x, y, z, ry, rx, rz)), { ...this.o, ...(opts || {}) });
  }
  /** World position of a local point. */
  at(x, y, z) {
    return new Vector3(x, y, z).applyMatrix4(this.m);
  }
  _put(key, geo, x, y, z, o, pre) {
    if (o.lod != null && this.b.lv < o.lod) return;
    let m = this.m.clone().multiply(trs(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, o.sy || 1, o.sz || 1));
    if (pre) m = m.multiply(pre);
    this.b.add(key, geo, m, { ...this.o, ...o });
    geo.dispose();
  }
  /** A box, bevelled (radius o.r; default a little) on medium and high. */
  box(key, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const mn = Math.min(w, h, d);
    const r = o.r ?? Math.min(0.025, mn * 0.18);
    const geo = r > 0.004 && this.b.lv > 0 && mn > 0.045 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, mn * 0.45)) : new BoxGeometry(w, h, d);
    this._put(key, geo, x, y, z, o);
  }
  /** A cylinder along o.ax ('y' default), radius r (o.r2 at the start end), n sides (fewer on low). */
  cyl(key, r, h, x = 0, y = 0, z = 0, o = {}) {
    const n = Math.max(5, Math.round((o.n ?? 16) * (this.b.lv === 0 ? 0.6 : 1)));
    this._put(key, new CylinderGeometry(r, o.r2 ?? r, h, n, 1, !!o.open), x, y, z, o, AX[o.ax || 'y']);
  }
  tor(key, R, r, x = 0, y = 0, z = 0, o = {}) {
    const n = Math.max(12, Math.round((o.n ?? 32) * (this.b.lv === 0 ? 0.5 : 1)));
    this._put(key, new TorusGeometry(R, r, o.rn ?? 6, n, o.arc ?? Math.PI * 2), x, y, z, o, AX[o.ax || 'z'].clone().multiply(trs(0, 0, 0, 0, Math.PI / 2)));
  }
  /** A turned part: profile [[r, y], ...] about the local y axis (then o.ax). */
  lathe(key, prof, x = 0, y = 0, z = 0, o = {}) {
    const n = Math.max(6, Math.round((o.n ?? 20) * (this.b.lv === 0 ? 0.6 : 1)));
    this._put(
      key,
      new LatheGeometry(
        prof.map(([r, yy]) => new Vector2(r, yy)),
        n,
      ),
      x,
      y,
      z,
      o,
      AX[o.ax || 'y'],
    );
  }
  /** A flat quad facing local +z, its UVs the atlas rectangle `rect` [u0, v0, u1, v1]. */
  plate(key, rect, w, h, x = 0, y = 0, z = 0, o = {}) {
    const g = new PlaneGeometry(w, h);
    const U = g.attributes.uv.array;
    for (let i = 0; i < U.length; i += 2) {
      U[i] = rect[0] + U[i] * (rect[2] - rect[0]);
      U[i + 1] = rect[1] + U[i + 1] * (rect[3] - rect[1]);
    }
    this._put(key, g, x, y, z, { ...o, uv: 'keep' });
  }
  geo(key, geo, x = 0, y = 0, z = 0, o = {}) {
    this._put(key, geo, x, y, z, o);
  }
  /** Hex bolt heads on a face facing local +z: at each [x, y]. */
  bolts(key, pts, z, r = 0.018, o = {}) {
    if (this.b.lv < (o.lod ?? 2)) return;
    for (const [x, y] of pts) this.cyl(key, r, 0.012, x, y, z + 0.006, { n: 6, ax: 'z', ...o, lod: 0 });
  }
  /** A dark seam (panel line) on a face facing local +z, horizontal (w) or vertical (h). */
  seam(w, h, x, y, z, o = {}) {
    this.box('dark', w, h, 0.006, x, y, z + 0.002, { r: 0, lod: 2, ...o });
  }
}

// ── textures, drawn once ──

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, srgb, repeat = true) {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** The kit's surfaces. Returns { mats, tex } with mats keyed as the batches use them. */
export function makeSurfaces(tier, strip) {
  const lv = TIER[tier] ?? 2,
    S = lv === 2 ? 512 : 256,
    R = rng(7);
  // painted steel: a little grime and streaking, chips to bare metal (B: metal, G: roughness)
  const [pc, pg] = canvas(S),
    [rc, rg] = canvas(S);
  pg.fillStyle = '#e8e8e8';
  pg.fillRect(0, 0, S, S);
  rg.fillStyle = 'rgb(0,150,30)';
  rg.fillRect(0, 0, S, S);
  for (let i = 0; i < 700; i++) {
    const x = R() * S,
      y = R() * S,
      r = 6 + R() * 50;
    pg.fillStyle = `rgba(${R() < 0.6 ? '40,36,30' : '255,255,255'},${R() * 0.025})`;
    pg.beginPath();
    pg.arc(x, y, r, 0, 7);
    pg.fill();
    rg.fillStyle = `rgba(0,${120 + R() * 110},30,${R() * 0.25})`;
    rg.beginPath();
    rg.arc(x, y, r, 0, 7);
    rg.fill();
  }
  for (let i = 0; i < 70; i++) {
    // streaks running down
    const x = R() * S,
      y = R() * S,
      l = 20 + R() * 140;
    const gr = pg.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, 'rgba(30,26,20,.18)');
    gr.addColorStop(1, 'rgba(30,26,20,0)');
    pg.fillStyle = gr;
    pg.fillRect(x, y, 1 + R() * 3, l);
  }
  for (let i = 0; i < 90; i++) {
    // chips: small ragged flecks of bare metal
    const x = R() * S,
      y = R() * S,
      r = 0.8 + Math.pow(R(), 4) * 5;
    pg.fillStyle = '#77777c';
    rg.fillStyle = 'rgb(0,90,255)';
    for (const [g] of [[pg], [rg]]) {
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.283,
          rr = r * (0.5 + 0.8 * ((Math.sin(x * 13 + k * 7.1) + 1) / 2));
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.fill();
    }
  }
  for (let i = 0; i < 120; i++) {
    // scratches
    const x = R() * S,
      y = R() * S,
      a = R() * 6.28,
      l = 4 + R() * 30;
    pg.strokeStyle = 'rgba(200,200,205,.35)';
    pg.lineWidth = 0.7;
    pg.beginPath();
    pg.moveTo(x, y);
    pg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    pg.stroke();
  }
  // bare metal: brushed along u, grime, a few scratches
  const [mc, mg] = canvas(S),
    [mr, mrg] = canvas(S);
  mg.fillStyle = '#d0d0d4';
  mg.fillRect(0, 0, S, S);
  mrg.fillStyle = 'rgb(0,105,0)';
  mrg.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const y = R() * S,
      x = R() * S,
      l = 30 + R() * 200,
      v = R() < 0.5 ? 255 : 0;
    mg.fillStyle = `rgba(${v},${v},${v},${R() * 0.07})`;
    mg.fillRect(x, y, l, 1);
    mrg.fillStyle = `rgba(0,${R() < 0.5 ? 160 : 70},0,${R() * 0.15})`;
    mrg.fillRect(x, y, l, 1);
  }
  for (let i = 0; i < 300; i++) {
    const x = R() * S,
      y = R() * S,
      r = 6 + R() * 50;
    mg.fillStyle = `rgba(20,18,16,${R() * 0.08})`;
    mg.beginPath();
    mg.arc(x, y, r, 0, 7);
    mg.fill();
    mrg.fillStyle = `rgba(0,${150 + R() * 90},0,${R() * 0.2})`;
    mrg.beginPath();
    mrg.arc(x, y, r, 0, 7);
    mrg.fill();
  }
  // rubber: one rib per tile along u (a normal map)
  const [nc, ng] = canvas(64, 8);
  const id = ng.createImageData(64, 8);
  for (let x = 0; x < 64; x++) {
    const u = x / 64,
      d = Math.cos(u * 6.283) * 0.9; // the slope of h = sin
    const nx = -d * 0.7,
      l = Math.hypot(nx, 1);
    for (let y = 0; y < 8; y++) id.data.set([((nx / l) * 0.5 + 0.5) * 255, 128, ((1 / l) * 0.5 + 0.5) * 255, 255], (y * 64 + x) * 4);
  }
  ng.putImageData(id, 0, 0);

  const T = {
    paint: tex(pc, true),
    paintRM: tex(rc, false),
    metal: tex(mc, true),
    metalR: tex(mr, false),
    ribs: tex(nc, false),
  };
  const atlas = makeAtlas(lv);
  T.atlas = atlas.tex;
  T.hazard = hazardTex();

  return { T, rects: atlas.rects, lv };
}

/** Labels, warning plates, pegboard, grating, vents: one picture, one draw for every plate in the room. */
function makeAtlas(lv) {
  const W = 1024,
    [c, g] = canvas(W, W);
  g.fillStyle = '#222';
  g.fillRect(0, 0, W, W);
  const rects = {};
  let cx = 0,
    cy = 0,
    rowH = 0;
  const region = (name, w, h, draw) => {
    if (cx + w > W) ((cx = 0), (cy += rowH + 2), (rowH = 0));
    g.save();
    g.translate(cx, cy);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw(g, w, h);
    g.restore();
    rects[name] = [(cx + 1) / W, 1 - (cy + h - 1) / W, (cx + w - 1) / W, 1 - (cy + 1) / W];
    cx += w + 2;
    rowH = Math.max(rowH, h);
  };
  const R = rng(31);
  const grime = (g, w, h, n = 60, a = 0.12) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(20,16,10,${R() * a})`;
      g.beginPath();
      g.arc(R() * w, R() * h, 2 + R() * w * 0.1, 0, 7);
      g.fill();
    }
  };
  const plateText =
    (bg, fg, lines, opts = {}) =>
    (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = fg;
      g.lineWidth = Math.max(2, h * 0.04);
      g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
      g.fillStyle = fg;
      g.textBaseline = 'middle';
      g.textAlign = opts.align || 'center';
      lines.forEach(([t, size, weight = 700], i) => {
        g.font = `${weight} ${size * h}px "Arial Narrow", Arial, sans-serif`;
        g.fillText(t, opts.align === 'left' ? h * 0.25 : w / 2, h * ((i + 1) / (lines.length + 1)));
      });
      grime(g, w, h, 30, 0.1);
    };
  // hazard stripes, worn
  region('hazard', 512, 48, (g, w, h) => {
    g.fillStyle = '#d9a400';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#141414';
    for (let x = -h; x < w + h; x += 48) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 24, h);
      g.lineTo(x + 24 + h, 0);
      g.lineTo(x + h, 0);
      g.fill();
    }
    grime(g, w, h, 80, 0.25);
  });
  region('pegboard', 256, 256, (g, w, h) => {
    g.fillStyle = '#2b2d31';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) ((g.fillStyle = '#08090a'), g.beginPath(), g.arc(x, y, 3.2, 0, 7), g.fill());
    grime(g, w, h, 40, 0.15);
  });
  region('grate', 256, 96, (g, w, h) => {
    g.fillStyle = '#6a6d73';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0a0a0b';
    for (let x = 10; x < w - 6; x += 12) g.fillRect(x, 8, 6, h - 16);
    g.strokeStyle = '#8a8d93';
    g.lineWidth = 3;
    g.strokeRect(2, 2, w - 4, h - 4);
    grime(g, w, h, 30, 0.2);
  });
  region('vent', 128, 128, (g, w, h) => {
    g.fillStyle = '#1c1d20';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 6; y += 10) {
      g.fillStyle = '#020202';
      g.fillRect(8, y, w - 16, 5);
      g.fillStyle = '#4a4c52';
      g.fillRect(8, y + 5, w - 16, 1);
    }
  });
  region(
    'hv',
    256,
    96,
    plateText('#e0a800', '#111', [
      ['DANGER', 0.32, 800],
      ['HIGH VOLTAGE  900 V DC', 0.17],
    ]),
  );
  region(
    'h2',
    256,
    96,
    plateText('#1d2227', '#e8eef2', [
      ['H-CELL CHARGE', 0.24, 800],
      ['BAY 07  ·  700 BAR', 0.15],
    ]),
  );
  region(
    'cool',
    256,
    96,
    plateText('#1b3d5c', '#e6f2ff', [
      ['COOLANT', 0.3, 800],
      ['LN2 LOOP B  -196 C', 0.15],
    ]),
  );
  region(
    'noflame',
    256,
    96,
    plateText('#a51d16', '#fff', [
      ['NO NAKED FLAME', 0.22, 800],
      ['OXIDISER STORE', 0.16],
    ]),
  );
  region('lift', 192, 64, plateText('#e0a800', '#111', [['LIFT POINT', 0.36, 800]]));
  region('keep', 256, 64, plateText('#e8e8e8', '#b00', [['KEEP CLEAR OF ARM', 0.3, 800]]));
  region(
    'cells',
    256,
    96,
    plateText('#1d2227', '#9fe8ff', [
      ['ENERGY CELLS', 0.26, 800],
      ['CLASS 4 · HANDLE WITH CARE', 0.13],
    ]),
  );
  region('tools', 256, 64, plateText('#2a2c30', '#e8e8e8', [['TOOL STATION 3', 0.34, 800]]));
  region('o2', 128, 128, (g, w, h) => {
    g.fillStyle = '#e8e8e8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1659a8';
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.42, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `800 ${h * 0.4}px Arial`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('O2', w / 2, h / 2);
  });
  region('warn', 128, 112, (g, w, h) => {
    g.fillStyle = '#e0a800';
    g.beginPath();
    g.moveTo(w / 2, 4);
    g.lineTo(w - 4, h - 4);
    g.lineTo(4, h - 4);
    g.fill();
    g.strokeStyle = '#111';
    g.lineWidth = 7;
    g.stroke();
    g.fillStyle = '#111';
    g.font = `900 ${h * 0.55}px Arial`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('!', w / 2, h * 0.62);
  });
  // serial plates and numbers
  for (let k = 0; k < 6; k++)
    region('num' + k, 96, 64, (g, w, h) => {
      g.fillStyle = k % 2 ? '#d8d8d8' : '#2a2c30';
      g.fillRect(0, 0, w, h);
      g.fillStyle = k % 2 ? '#111' : '#f0f0f0';
      g.font = `800 ${h * 0.62}px "Arial Narrow", Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(['A1', 'B4', '07', 'C2', '12', 'D9'][k], w / 2, h * 0.55);
    });
  region('serial', 192, 64, (g, w, h) => {
    g.fillStyle = '#b9bcc2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#222';
    g.font = `600 ${h * 0.2}px monospace`;
    g.fillText('SOLSTICE ORBITAL WORKS', 8, h * 0.3);
    g.fillText('SN 4471-0098-B  MK III', 8, h * 0.55);
    for (let x = 8; x < w - 8; x += 3) if (R() < 0.6) g.fillRect(x, h * 0.68, 2, h * 0.24);
  });
  // a gauge face (needle drawn as geometry)
  region('gauge', 128, 128, (g, w, h) => {
    g.fillStyle = '#e9e6dc';
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 2, 0, 7);
    g.fill();
    g.strokeStyle = '#111';
    g.lineWidth = 2;
    for (let k = 0; k <= 20; k++) {
      const a = Math.PI * 0.75 + (k / 20) * Math.PI * 1.5,
        r0 = k % 5 ? 0.36 : 0.3;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * w * r0, h / 2 + Math.sin(a) * h * r0);
      g.lineTo(w / 2 + Math.cos(a) * w * 0.42, h / 2 + Math.sin(a) * h * 0.42);
      g.stroke();
    }
    g.strokeStyle = '#c21';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.4, Math.PI * 1.95, Math.PI * 2.25);
    g.stroke();
    g.fillStyle = '#111';
    g.font = `700 ${h * 0.11}px Arial`;
    g.textAlign = 'center';
    g.fillText('BAR', w / 2, h * 0.72);
  });
  const t = tex(c, true, false);
  t.anisotropy = lv === 2 ? 8 : 4;
  return { tex: t, rects };
}

function hazardTex() {
  const [c, g] = canvas(128, 32);
  g.fillStyle = '#c99600';
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#121212';
  for (let x = -32; x < 160; x += 64) {
    g.beginPath();
    g.moveTo(x, 32);
    g.lineTo(x + 32, 32);
    g.lineTo(x + 64, 0);
    g.lineTo(x + 32, 0);
    g.fill();
  }
  const R = rng(5);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? '10,8,6' : '120,120,120'},${R() * 0.3})`;
    g.fillRect(R() * 128, R() * 32, 1 + R() * 5, 1 + R() * 3);
  }
  return tex(c, true);
}
