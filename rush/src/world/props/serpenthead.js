// THE SERPENT'S HEAD (Solstice: the heads by the jumps, `x_head`, and the head of each ring, `x_hoop`; kits/solstice.js).
// r18, the owner's rule "animals must move as animals": the head was a squashed ball with a box for a frill on a cylinder,
// and the ring's head a ball. Now ONE HEAD, built as a sea serpent's is, so it can move as one: a skull lofted from the back
// of the head to the snout (broad over the jaw muscles, a ridge over each eye, a long tapering snout), a LOWER JAW of its own
// hinged at the back of the mouth (the life shader opens it: LIFE.serphead in scenery/SolsticeLife.js), a red mouth with a row
// of teeth on each jaw, glowing eyes under the brows, nostrils, gold horns swept back in two pieces, a frill of fins behind the
// cheeks, and (for the heads by the jumps) a NECK in rings, arched out of the water as a moray's is out of its hole, so the
// shader can bend it along its length.
// Model: the head joint (where the neck meets the skull) at the origin, facing +z, up +y; head about 2.4 long, 1.2 wide.
// The jaw is everything below y -0.1 ahead of z -0.1 (the shader goes by that: keep anything else out of that space).
import { BufferAttribute, BufferGeometry, ConeGeometry, SphereGeometry, Matrix4, Quaternion, Euler, Vector3 } from 'three';
import { rgb } from '../Geo.js';

const JADE = rgb(0x1f8a7a),
  DEEP = rgb(0x0f4a44),
  TEAL = rgb(0x38b89e),
  BELLY = rgb(0xe8f0c8),
  GOLD = rgb(0xffc247),
  MOUTH = rgb(0x7a1c22);

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** A loft: `ring(i)` gives the points of section i as [x, y, z, colour]; sections joined in order, ends closed to a point. */
export function loft(n, m, ring, capA, capB) {
  const P = [],
    C = [];
  for (let i = 0; i < n; i++) for (const q of ring(i)) (P.push(q[0], q[1], q[2]), C.push(...q[3]));
  const idx = [];
  for (let i = 1; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (i - 1) * m + j,
        b = (i - 1) * m + ((j + 1) % m),
        c = i * m + j,
        d = i * m + ((j + 1) % m);
      idx.push(a, c, b, b, c, d);
    }
  for (const [cap, i0, flip] of [
    [capA, 0, true],
    [capB, n - 1, false],
  ]) {
    if (!cap) continue;
    const k = P.length / 3;
    P.push(...cap.slice(0, 3));
    C.push(...cap[3]);
    for (let j = 0; j < m; j++) {
      const a = i0 * m + j,
        b = i0 * m + ((j + 1) % m);
      if (flip) idx.push(k, a, b);
      else idx.push(k, b, a);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The skull and snout (above the mouth line) and the lower jaw. */
function skullAndJaw() {
  const M = 18,
    N = 22,
    Z0 = -0.4,
    Z1 = 2.05;
  // profiles along the head (t 0 the back of the skull, 1 the tip of the snout)
  const width = (t) =>
      0.2 + 0.42 * Math.sin(Math.PI * Math.min(1, 0.55 + t * 0.9)) * (1 - 0.35 * sm((t - 0.55) / 0.45)) + 0.06 * Math.exp(-(((t - 0.28) / 0.12) ** 2)),
    top = (t) =>
      0.12 + 0.4 * (1 - sm((t - 0.35) / 0.6)) + 0.1 * Math.exp(-(((t - 0.42) / 0.08) ** 2)) - 0.08 * sm((t - 0.92) / 0.08) - 0.12 * (1 - sm(t / 0.12)),
    mouth = (t) => -0.12 + 0.06 * (1 - sm(t / 0.25)); // (the gape line, rising a little at the back)
  const skull = loft(
    N,
    M,
    (i) => {
      const t = i / (N - 1),
        z = Z0 + (Z1 - Z0) * t,
        w = width(t) * (i === N - 1 ? 0.35 : 1),
        h = top(t),
        yb = mouth(t),
        out = [];
      for (let j = 0; j < M; j++) {
        const a = (j / M) * Math.PI * 2, // (0 the top, round to the side and under)
          ca = Math.cos(a),
          sa = Math.sin(a);
        let y = yb + (h - yb) * (0.5 + 0.5 * ca) ** 0.8,
          x = w * sa * (0.75 + 0.25 * (0.5 + 0.5 * ca));
        let col = ca > 0.55 ? mix(DEEP, JADE, 0.3 + 0.7 * ((i % 4) / 3)) : ca > -0.2 ? TEAL : BELLY;
        if (ca < -0.85) {
          // the palate: flat, red
          y = yb;
          x *= 0.9;
          col = MOUTH;
        } else if (Math.abs(ca - 0.62) < 0.12 && i > 3 && i < N - 4) col = GOLD; // (a gold line along each side of the brow)
        out.push([x, y, z, col]);
      }
      return out;
    },
    [0, mouth(0) + 0.15, Z0 - 0.08, JADE],
    [0, top(1) * 0.5 + mouth(1) * 0.5, Z1 + 0.06, DEEP],
  );
  // the lower jaw: top flat at the gape line (red inside), its chin round and pale underneath
  const jaw = loft(
    N - 3,
    M,
    (i) => {
      const t = i / (N - 4),
        z = -0.2 + (Z1 - 0.15 + 0.2) * t,
        tt = (z - Z0) / (Z1 - Z0),
        w = width(tt) * 0.86 * (i === N - 4 ? 0.4 : 1),
        yb = mouth(tt) - 0.015,
        d = 0.14 + 0.2 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.85)),
        out = [];
      for (let j = 0; j < M; j++) {
        const a = (j / M) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a);
        const y = ca > 0 ? yb : yb + d * ca,
          x = w * sa * (ca > 0 ? 1 : 0.85 + 0.15 * (1 + ca));
        out.push([x, y, z, ca > 0.3 ? MOUTH : ca > -0.5 ? TEAL : BELLY]);
      }
      return out;
    },
    [0, mouth(0.08) - 0.1, -0.24, TEAL],
    [0, mouth(1) - 0.06, Z1 - 0.1, BELLY],
  );
  return { skull, jaw, width, top, mouth, Z0, Z1 };
}

/** The neck: rings along an arch from under the water up to the back of the skull (its back jade, its belly pale). */
function neck() {
  const pts = [],
    N = 26,
    M = 16;
  // a moray's neck out of its hole: up out of the water, curving forward, the head carried level
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    pts.push([0, -3.6 + 3.55 * Math.sin((t * Math.PI) / 2) ** 0.9, -1.15 + 0.95 * t * t]);
  }
  return loft(N, M, (i) => {
    const t = i / (N - 1),
      [x0, y0, z0] = pts[i],
      [x1, y1, z1] = pts[Math.min(N - 1, i + 1)],
      [xa, ya, za] = pts[Math.max(0, i - 1)];
    let ty = y1 - ya,
      tz = z1 - za;
    const l = Math.hypot(ty, tz) || 1;
    ty /= l;
    tz /= l;
    // (in the y-z plane, square to the line: nb the back (up and behind), and x across)
    const nby = tz,
      nbz = -ty,
      r = 0.5 - 0.1 * t,
      out = [];
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2,
        ca = Math.cos(a),
        sa = Math.sin(a),
        band = i % 5 < 2;
      out.push([x0 + sa * r * 1.05, y0 + nby * ca * r, z0 + nbz * ca * r, ca > 0.35 ? (band ? DEEP : JADE) : ca > -0.45 ? (i % 5 === 0 ? GOLD : TEAL) : BELLY]);
    }
    return out;
  });
}

/** Into the kit's solid `s` and glow `g`: the head (and neck if `withNeck`), every part moved by `m` (a Matrix4) first. */
export function serpentHead(s, g, { withNeck = false, m = null, frill = true, gape = 0 } = {}) {
  // (`gape`: the jaw built open by that much, about its hinge: the ring's serpent holds its tail in its mouth)
  const hinge = new Matrix4()
    .makeTranslation(0, -0.1, -0.2)
    .multiply(new Matrix4().makeRotationX(gape))
    .multiply(new Matrix4().makeTranslation(0, 0.1, 0.2));
  let inJaw = false;
  const put = (geo, col, ...rest) => {
    if (m || inJaw) {
      // (a part placed by its own transform first, then the whole head by m)
      const t = new Matrix4();
      if (rest.length) {
        const [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] = rest;
        geo.applyMatrix4(t.compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(sx, sy, sz)));
      }
      if (inJaw) geo.applyMatrix4(hinge);
      if (m) geo.applyMatrix4(m);
      return [geo, col];
    }
    return [geo, col, ...rest];
  };
  const H = skullAndJaw();
  s.surf('paint');
  s.add(...put(H.skull, [1, 1, 1]));
  inJaw = true;
  s.add(...put(H.jaw, [1, 1, 1]));
  inJaw = false;
  if (withNeck) s.add(...put(neck(), [1, 1, 1]));
  // teeth: a row along each jaw (upper pointing down, lower pointing up), longer fangs at the front
  for (const k of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const z = 0.35 + i * 0.22,
        t = (z - H.Z0) / (H.Z1 - H.Z0),
        x = k * H.width(t) * 0.82,
        fang = i === 5 ? 1.8 : 1;
      s.add(...put(new ConeGeometry(0.04, 0.13 * fang, 4), 0xfffbe8, x, H.mouth(t) - 0.05 * fang, z, Math.PI, 0, 0));
      inJaw = true;
      if (i < 6) s.add(...put(new ConeGeometry(0.035, 0.1, 4), 0xfffbe8, x * 0.9, H.mouth(t) + 0.03, z + 0.1, 0, 0, 0));
      inJaw = false;
    }
  for (const k of [-1, 1]) {
    // the eye: a dark socket under the brow, the eye glowing in it
    const ze = 0.62,
      te = (ze - H.Z0) / (H.Z1 - H.Z0),
      xe = k * H.width(te) * 0.78,
      ye = H.top(te) * 0.55;
    s.add(...put(new SphereGeometry(0.13, 8, 6), 0x0a1a18, xe, ye, ze, 0, 0, 0, 0.7, 0.8, 1.1));
    g.add(...put(new SphereGeometry(0.1, 8, 6), [4.4, 2.8, 0.4], xe + k * 0.03, ye, ze + 0.02, 0, 0, 0, 0.6, 0.75, 1));
    // the nostril
    s.add(...put(new SphereGeometry(0.045, 5, 4), 0x0a1a18, k * 0.11, H.top(0.93) + 0.0, 1.85));
    // the horns, swept back in two pieces
    s.surf('metal');
    s.add(...put(new ConeGeometry(0.1, 0.8, 6), 0xffc247, k * 0.26, H.top(0.3) + 0.25, -0.05, -1.05, 0, -k * 0.25));
    s.add(...put(new ConeGeometry(0.055, 0.6, 5), 0xffc247, k * 0.38, H.top(0.3) + 0.45, -0.55, -1.6, 0, -k * 0.35));
    s.surf('paint');
    // the frill behind the cheek: three fins fanned out and back
    if (frill)
      for (let i = 0; i < 3; i++)
        s.add(
          ...put(
            new ConeGeometry(0.16, 0.9 - i * 0.15, 4),
            i === 1 ? 0xffc247 : 0xff6a48,
            k * (0.55 + i * 0.03),
            0.1 - i * 0.16,
            -0.25 - i * 0.05,
            -1.3 + i * 0.25,
            0,
            -k * (0.9 + i * 0.12),
            0.25,
            1,
            1,
          ),
        );
  }
}
