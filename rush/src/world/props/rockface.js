// OLD POCKMARK'S FACE, IN SHAPE (Dreadnought.js `_face`; r13, DRE-R1).
// The round-12 helpers' own verdict, from the inverted Keelhaul (the battleship's hull road, three hundred metres off the rock and
// upside down over it): "the rock's top is still one broad smooth surface: it needs SHAPE (craters with rims and ejecta, boulder
// fields, fracture scarps, a worked quarry face with benches and machines by the auger), draped as detail meshes with far
// versions; the land itself stays 11 m cells". The reviewer from high over it (s 4180-7400): "one broad pale smooth beige
// surface with round boulders scattered on it".
// The land is a grid of triangles eleven metres across: the craters it was given (Broadside.js `pits`) are soft dimples in it,
// and nothing on it is sharper than a cell. What is laid over it here, each a skin of finer triangles DRAPED on the land as it
// is drawn (`meshGround`), standing a few decimetres proud of it and going back into it at every edge, so there is no edge to see:
//  - CRATERS: on each of the land's pits big enough to read, a raised rim with a sharp broken crest, bare dark rock on the crest
//    and down the inner wall in talus streaks, slumped lumps on the wall, the ejecta blanket falling away outside it (bright
//    and fresh on the young ones, darker on the old), and on the young ones rays of bright ejecta flung out across the land
//    (those are the land's own colours: no triangles);
//  - FRACTURE SCARPS: long low cliffs where the rubble pile has cracked and one side has dropped: a talus apron, a dark face of
//    bedded rock with a hard edge at its top, and the tilted block behind it sloping back down into the land;
//  - THE QUARRY FACE beside the auger's cut, on the slope that rises south of it: benches cut into the slope along its contours
//    (each level, a riser of fresh dark rock under each, a safety berm on each lip, tyre tracks along each bench), and in the
//    middle of the face the benches climb one level as haul ramps so every bench is joined to the next. The land under it is
//    cut away (`quarryCut`, in the land's own height) so the benches always stand on it.
// Each piece is a LOD: the near skin, a far one with the same rims, the same faces and the same bench lines (fewer sectors and
// stations; the same rows where a row makes an edge), and nothing beyond a kilometre or so, where a rim is under a pixel.
// They use the land's own material (its grain and its light): they are the same rock.
import { BufferAttribute, BufferGeometry, LOD, Mesh, Object3D } from 'three';
import { spent, slots } from '../../core/Slice.js';
import { fbm3, smoothstep } from '../../core/math.js';

const SL = slots(4);

// THE LAND'S COLOUR at (x, z), as it is drawn (after the regolith's own colouring): the drapes take it and darken or lighten it
export function landColour(S) {
  return (x, z) => {
    for (const i of S.islands) {
      const wx = i.rx * 1.12,
        wz = i.rz * 1.12,
        geo = i.mesh && i.mesh.geometry,
        C = geo && geo.attributes.color;
      if (!i.N || !C || Math.abs(x - i.cx) > wx || Math.abs(z - i.cz) > wz) continue;
      const N = i.N,
        fx = Math.min(N - 1e-6, Math.max(0, ((x - i.cx) / wx + 1) * 0.5 * N)),
        fz = Math.min(N - 1e-6, Math.max(0, ((z - i.cz) / wz + 1) * 0.5 * N)),
        a = Math.floor(fx),
        b = Math.floor(fz),
        tx = fx - a,
        tz = fz - b,
        k = b * (N + 1) + a,
        out = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        const v00 = C.getComponent(k, c),
          v10 = C.getComponent(k + 1, c),
          v01 = C.getComponent(k + N + 1, c),
          v11 = C.getComponent(k + N + 2, c);
        out[c] = (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
      }
      return out;
    }
    return [0.2, 0.18, 0.16];
  };
}

// A SKIN from a grid of vertices (rows x cols, world positions and colours), faces up; a row that repeats the one before it
// (the same points) makes a hard edge: no triangles between the two, and each keeps its own normals.
function skin(S, P, C, rows, cols, wrap, cx, cy, cz, name) {
  const I = [],
    same = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 1e-4;
  let up = 0;
  const cc = wrap ? cols : cols - 1;
  for (let r = 0; r + 1 < rows; r++) {
    if (same(r * cols, (r + 1) * cols) && same(r * cols + ((cols / 2) | 0), (r + 1) * cols + ((cols / 2) | 0))) continue;
    for (let c = 0; c < cc; c++) {
      const A = r * cols + c,
        B = r * cols + ((c + 1) % cols),
        D = (r + 1) * cols + c,
        E = (r + 1) * cols + ((c + 1) % cols);
      I.push(A, D, B, B, D, E);
      // (which way is up: the sum of the first triangle's normal's height over all of them)
      const ux = P[D * 3] - P[A * 3],
        uz = P[D * 3 + 2] - P[A * 3 + 2],
        vx = P[B * 3] - P[A * 3],
        vz = P[B * 3 + 2] - P[A * 3 + 2];
      up += uz * vx - ux * vz;
    }
  }
  if (up < 0)
    for (let k = 0; k < I.length; k += 3) {
      const t = I[k + 1];
      I[k + 1] = I[k + 2];
      I[k + 2] = t;
    }
  const pos = new Float32Array(P.length);
  for (let k = 0; k < P.length; k += 3) {
    pos[k] = P[k] - cx;
    pos[k + 1] = P[k + 1] - cy;
    pos[k + 2] = P[k + 2] - cz;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  g.setIndex(I);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new Mesh(g, S.terrainMat);
  m.receiveShadow = true;
  m.castShadow = false; // (it is the land's shape: the land's own shadow is the one that matters)
  m.matrixAutoUpdate = false;
  m.name = name;
  return m;
}
function lodOf(S, near, far, cx, cy, cz, FAR, GONE, name) {
  const lod = new LOD();
  lod.position.set(cx, cy, cz);
  lod.updateMatrix();
  lod.matrixAutoUpdate = false;
  lod.name = name;
  lod.addLevel(near, 0);
  lod.addLevel(far, FAR);
  lod.addLevel(new Object3D(), GONE);
  S.group.add(lod);
  return lod;
}
const tint = (c, m) => [Math.min(1, c[0] * m), Math.min(1, c[1] * m), Math.min(1, c[2] * m)];

// ── CRATERS ── cr: { x, z, R, fresh, seed }. The land's pit is a bowl to 0.5 R deep inside k = 1 (k: distance / R), a low rim.
export function craterSkin(S, cr, col, far) {
  const { x: X, z: Z, R, fresh, seed } = cr,
    KS = far ? [0.6, 0.72, 0.86, 0.97, 1.0, 1.12, 1.3, 1.72] : [0.6, 0.65, 0.71, 0.77, 0.83, 0.88, 0.93, 0.97, 1.0, 1.03, 1.08, 1.15, 1.24, 1.36, 1.52, 1.72],
    NS = far ? Math.max(14, Math.round(R * 0.5)) : Math.max(36, Math.round(R * 1.3)),
    P = [],
    C = [],
    gy = S.meshGround(X, Z, -1e9);
  for (const k of KS)
    for (let c = 0; c < NS; c++) {
      const th = (c / NS) * Math.PI * 2,
        cs = Math.cos(th),
        sn = Math.sin(th),
        wob = fbm3(cs * 1.4 + seed, sn * 1.4, seed * 0.37, 3), // (no crater is a circle)
        rr = k * R * (0.95 + 0.1 * wob),
        x = X + cs * rr,
        z = Z + sn * rr,
        g = S.meshGround(x, z, -1e9),
        crest = R * 0.055 * (0.55 + 0.9 * fbm3(cs * 3.1 + seed, sn * 3.1, 7.7, 2)),
        lump = R * 0.03 * (fbm3(x * 0.09, seed, z * 0.09, 3) - 0.5) * 2;
      let o = k < 1 ? crest * ((k - 0.6) / 0.4) ** 1.8 : crest * Math.exp(-(k - 1) / 0.2);
      o = 0.35 + Math.max(0, o + lump * (k < 1 ? 1 : 0.7));
      const edge = Math.min(smoothstep((k - 0.6) / 0.05), 1 - smoothstep((k - 1.5) / 0.2));
      o = -0.6 + (o + 0.6) * edge;
      P.push(x, g + o, z);
      // the colour: the land's, with bare dark rock on the crest and the inner wall (in streaks), the blanket bright or dark
      const lc = col(x, z),
        streak = fbm3(cs * R * 0.22, sn * R * 0.22, seed, 2);
      let m;
      if (k < 1) m = 1 + (0.5 + 0.35 * streak - 1) * smoothstep((k - 0.62) / 0.12);
      else if (fresh) m = k < 1.06 ? 0.5 : 0.5 + 0.95 * smoothstep((k - 1.04) / 0.12) - 0.45 * smoothstep((k - 1.3) / 0.4);
      else m = 0.5 + 0.5 * smoothstep((k - 1.02) / 0.5);
      if (k >= 0.97 && k <= 1.03) m = 0.42 + 0.1 * streak;
      m = 1 + (m - 1) * edge;
      C.push(...tint(lc, m));
    }
  void gy;
  return skin(S, P, C, KS.length, NS, true, X, gy, Z, far ? 'crater-far' : 'crater');
}

// ── FRACTURE SCARPS ── sc: { pts: [[x, z] …] every `step` m along it, H, side (+1: the block is on the left of the way it runs) }
// across it (v, metres, + towards the block): talus, the face's foot, the face's top (twice: its hard edge), the block falling back
const SV_NEAR = [-12, -7, -3.5, -1.6, -0.7, 0, 0, 2, 6, 11, 17, 24, 32, 40],
  SV_FAR = [-12, -4.5, -1.6, 0, 0, 6, 17, 40];
export function scarpSkin(S, sc, col, far) {
  const V = far ? SV_FAR : SV_NEAR,
    pts = far ? sc.pts.filter((q, i) => i % 3 === 0 || i === sc.pts.length - 1) : sc.pts,
    n = pts.length,
    P = [],
    C = [],
    ofs = (v, H, j) => {
      if (v <= -12) return -0.6;
      if (v < -1.6) return 0.3 + 0.22 * H * ((v + 12) / 10.4) ** 1.5; // (the talus apron, steepening to the face)
      if (v < 0) return v === -0.7 ? 0.62 * H + 0.3 * j : 0.25 * H; // (the face, a ledge in it)
      if (v >= 40) return -0.6;
      return H * (1 - v / 40) ** 1.3 + 0.35 * (v < 30 ? 1 : (40 - v) / 10);
    };
  let cx = 0,
    cz = 0;
  for (const q of pts) {
    cx += q[0] / n;
    cz += q[1] / n;
  }
  const cy = S.meshGround(cx, cz, -1e9);
  for (let r = 0; r < V.length; r++) {
    const v = V[r];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (-(b[1] - a[1]) / L) * sc.side,
        nz = ((b[0] - a[0]) / L) * sc.side,
        t = i / (n - 1),
        taper = smoothstep(t / 0.15) * smoothstep((1 - t) / 0.15),
        H = sc.H * taper * (0.7 + 0.6 * fbm3(pts[i][0] * 0.02, sc.seed, pts[i][1] * 0.02, 2)),
        j = fbm3(pts[i][0] * 0.3, 3.3, pts[i][1] * 0.3, 2) - 0.5, // (the face is broken: blocks stand out and back)
        vv = v === -0.7 || v === -1.6 ? v + j * 1.4 : v,
        x = pts[i][0] + nx * vv,
        z = pts[i][1] + nz * vv,
        g = S.meshGround(x, z, -1e9);
      let o = ofs(v, H, j);
      if (taper < 1 && v > -12 && v < 40) o = -0.6 + (o + 0.6) * Math.min(1, taper * 3);
      // the top's hard edge: the two rows at v = 0 are the same points
      P.push(x, g + (v === 0 ? H + 0.35 : o), z);
      const lc = col(x, z),
        band = 0.82 + 0.3 * Math.abs(Math.sin((g + o) * 1.7 + j * 2)); // (the beds in the face)
      let m = 1;
      if (v < -1.6 && v > -12)
        m = 1 - 0.32 * smoothstep((v + 12) / 8); // (talus: darker toward the face)
      else if (v >= -1.6 && v <= 0 && !(v === 0 && r > 0 && V[r - 1] === 0))
        m = 0.95 * band; // (r14: the broken face is fresher, paler rock than the weathered top; it was 0.42: black)
      else if (v >= 0 && v <= 6) m = 0.78 + 0.22 * smoothstep(v / 6);
      m = 1 + (m - 1) * Math.min(1, taper * 3);
      C.push(...tint(lc, m));
    }
  }
  return skin(S, P, C, V.length, n, false, cx, cy, cz, far ? 'scarp-far' : 'scarp');
}

// ── THE QUARRY FACE ── q: { x, z, tx, tz (along the face), nx, nz (up the slope), a0, a1 (along), d0, d1 (across, from the
// line), HB (a bench's height), Y0 (the bench levels: Y0 + i HB), ramp: [a, b] along where the benches climb one level }.
// The land under it is cut down by CUT * w (w: 1 inside, feathered at its ends): see quarryCut.
const RISER = 0.16; // (of each level, the part that is the riser: the rest is the bench)
export const quarryCut = (q) => (1 - RISER) * q.HB + 0.9;
export function quarryW(q, al, ac) {
  return smoothstep((al - q.a0) / 22) * smoothstep((q.a1 - al) / 22) * smoothstep((ac - q.d0) / 10) * smoothstep((q.d1 - ac) / 18);
}
// the level the benches stand at, for land at h0 (before the cut) at `al` along the face
export function quarryLevel(q, h0, al) {
  const rk = q.ramp ? Math.min(1, Math.max(0, (al - q.ramp[0]) / (q.ramp[1] - q.ramp[0]))) : 0,
    u = (h0 - q.Y0) / q.HB + rk,
    fl = Math.floor(u),
    f = u - fl,
    ss = f < 1 - RISER ? 0 : smoothstep((f - (1 - RISER)) / RISER);
  return { y: q.Y0 + q.HB * (fl + ss - rk), f };
}
export function quarrySkin(S, q, col, far) {
  const dA = far ? 9 : 4,
    dC = far ? 2.6 : 1.3,
    na = Math.ceil((q.a1 - q.a0) / dA) + 1,
    nc = Math.ceil((q.d1 - q.d0) / dC) + 1,
    cut = quarryCut(q),
    P = [],
    C = [],
    mx = q.x + q.tx * (q.a0 + q.a1) * 0.5 + q.nx * (q.d0 + q.d1) * 0.5,
    mz = q.z + q.tz * (q.a0 + q.a1) * 0.5 + q.nz * (q.d0 + q.d1) * 0.5,
    my = S.meshGround(mx, mz, -1e9);
  for (let r = 0; r < nc; r++) {
    const ac = q.d0 + Math.min(q.d1 - q.d0, r * dC);
    for (let i = 0; i < na; i++) {
      const al = q.a0 + Math.min(q.a1 - q.a0, i * dA),
        x = q.x + q.tx * al + q.nx * ac,
        z = q.z + q.tz * al + q.nz * ac,
        w = q.w ? q.w(x, z, al, ac) : quarryW(q, al, ac),
        g = S.meshGround(x, z, -1e9),
        // (the crests are not ruled lines: blasting breaks each bench's lip back unevenly, a metre or so either way)
        jag = q.HB * 0.09 * (fbm3(al * 0.11, ac * 0.07, 2.9, 3) - 0.5) * 2,
        h0 = g + cut * w + jag,
        L = quarryLevel(q, h0, al),
        berm = L.f < 0.06 ? 0.7 : 0, // (the safety berm along each bench's lip, over the riser below)
        y = w >= 0.999 ? L.y + 0.4 + berm : g - 0.6 + (Math.max(L.y + 0.4, g + 0.3) - g + 0.6) * smoothstep((w - 0.15) / 0.85);
      P.push(x, y, z);
      // FRESH ROCK ON THE RISERS (r14: they were drawn dark, and they face away from the sun, so the face read as black bands):
      // a new cut through a rubble pile is PALER than the space-weathered top (as fresh crater ejecta is), with dark seams
      // between the beds and darker blast streaks running down it; the benches dusty with two dark tyre tracks along each
      const lc = col(x, z),
        rise = L.f >= 1 - RISER,
        bd = Math.abs(Math.sin(y * 1.6 + fbm3(x * 0.05, 1.1, z * 0.05, 2) * 4)),
        bed = 0.7 + 0.45 * smoothstep((bd - 0.15) / 0.5),
        streak = 0.8 + 0.4 * fbm3(al * 0.35, 4.4, q.HB, 2),
        tr = L.f / (1 - RISER),
        track = Math.abs(tr - 0.3) < 0.05 || Math.abs(tr - 0.55) < 0.05 ? 0.78 : 1;
      let m = rise ? 1.45 * bed * streak : berm ? 0.88 : 1.0 * track;
      m = 1 + (m - 1) * smoothstep((w - 0.2) / 0.6);
      C.push(...tint(lc, m));
    }
  }
  return skin(S, P, C, nc, na, false, mx, my, mz, far ? 'quarry-far' : 'quarry');
}

// lay them all (one LOD each): craters, scarps, the quarry face
export function* lay(S, { craters = [], scarps = [], quarry = null }) {
  const col = landColour(S),
    out = [];
  for (const cr of craters) {
    if (spent(SL[0])) yield;
    const near = craterSkin(S, cr, col, false),
      far = craterSkin(S, cr, col, true);
    out.push(lodOf(S, near, far, cr.x, S.meshGround(cr.x, cr.z, -1e9), cr.z, Math.max(260, cr.R * 6), 1100, 'crater'));
  }
  for (const sc of scarps) {
    if (spent(SL[1])) yield;
    const near = scarpSkin(S, sc, col, false),
      far = scarpSkin(S, sc, col, true),
      m = sc.pts[(sc.pts.length / 2) | 0];
    out.push(lodOf(S, near, far, m[0], S.meshGround(m[0], m[1], -1e9), m[1], 300, 1200, 'scarp'));
  }
  if (quarry) {
    if (spent(SL[2])) yield;
    const q = quarry,
      mx = q.x + q.tx * (q.a0 + q.a1) * 0.5 + q.nx * (q.d0 + q.d1) * 0.5,
      mz = q.z + q.tz * (q.a0 + q.a1) * 0.5 + q.nz * (q.d0 + q.d1) * 0.5;
    out.push(lodOf(S, quarrySkin(S, q, col, false), quarrySkin(S, q, col, true), mx, S.meshGround(mx, mz, -1e9), mz, 380, 2200, 'quarry'));
  }
  return out;
}
