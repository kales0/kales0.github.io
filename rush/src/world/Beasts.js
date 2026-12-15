// The big animals, built once and used wherever they turn up (as scenery, and in the set pieces, world/shows/*.js).
//
// THE LEVIATHAN (rebuilt, round 12; the GPU review of Wake, WAKE-G7: "flat blue-grey, faceted bodies with spikes and rows of
// white dots .. up close they read low-poly"). It was an egg with cones stuck on. Now it is an animal: one smooth skin
// lofted round a spine (a rorqual's long body, the head a third of it, a tall narrow tail stock with a keel to the flukes),
// shaded dark above and pale below with a wavering line between, mottled and scarred, its throat pleated (grooves in the skin
// and dark in the colour), a mouth line and an eye, two blowholes; flukes and long humpback flippers made as real wings
// (airfoil sections, swept, the flipper's leading edge knobbed with tubercles); twisted tusks; a row of hooked spines down
// the back set into the skin; barnacles on the chin; and its lights along each flank sitting on the skin, not in the air.
// Every part is a closed shell with its faces out (its winding is checked by its volume when it is made).
import { BufferAttribute, BufferGeometry } from 'three';

export const LEVI = { hide: 0x33435f, belly: 0xc9d6e2, dark: 0x1f2940, tusk: 0xf4ecd8, glow: [0.45, 2.5, 2.9], glow2: [3.2, 1.1, 1.9] };

// ── small tools ──
const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function h3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** smooth value noise, 0..1 */
function vnoise(x, y, z) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z),
    f = (t) => t * t * (3 - 2 * t),
    u = f(x - xi),
    v = f(y - yi),
    w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
/** a smooth curve through control points [[x, a, b, …], …] (x rising): every value at x, by cubic Hermite (Catmull-Rom tangents) */
function curve(pts) {
  return (x) => {
    const n = pts.length;
    if (x <= pts[0][0]) return pts[0].slice(1);
    if (x >= pts[n - 1][0]) return pts[n - 1].slice(1);
    let i = 0;
    while (pts[i + 1][0] < x) i++;
    const p0 = pts[Math.max(0, i - 1)],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[Math.min(n - 1, i + 2)],
      h = p2[0] - p1[0],
      t = (x - p1[0]) / h,
      t2 = t * t,
      t3 = t2 * t;
    const out = [];
    for (let k = 1; k < p1.length; k++) {
      const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1)) * h,
        m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * h;
      out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
    }
    return out;
  };
}

/**
 * A closed skin through rings of points (each ring the same count, going round the same way), capped at both ends, smooth
 * shaded, with a colour for every point. Its faces are turned outward whichever way the rings went (by the sign of its volume).
 */
function loft(rings, cols) {
  const M = rings[0].length,
    R = rings.length,
    pos = [],
    col = [],
    idx = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < M; i++) {
      pos.push(...rings[j][i]);
      col.push(...cols[j][i]);
    }
  for (let j = 0; j < R - 1; j++)
    for (let i = 0; i < M; i++) {
      const a = j * M + i,
        b = j * M + ((i + 1) % M),
        c = a + M,
        d = b + M;
      idx.push(a, b, c, b, d, c);
    }
  for (const [j, flip] of [
    [0, true],
    [R - 1, false],
  ]) {
    const ctr = [0, 0, 0],
      cc = [0, 0, 0];
    for (let i = 0; i < M; i++)
      for (let k = 0; k < 3; k++) {
        ctr[k] += rings[j][i][k] / M;
        cc[k] += cols[j][i][k] / M;
      }
    const ci = pos.length / 3;
    pos.push(...ctr);
    col.push(...cc);
    for (let i = 0; i < M; i++) {
      const a = j * M + i,
        b = j * M + ((i + 1) % M);
      if (flip) idx.push(ci, b, a);
      else idx.push(ci, a, b);
    }
  }
  // (faces out: a closed shell wound inward has a negative volume)
  let vol = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const [a, b, c] = [idx[k] * 3, idx[k + 1] * 3, idx[k + 2] * 3];
    vol +=
      pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) -
      pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) +
      pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (vol < 0)
    for (let k = 0; k < idx.length; k += 3) {
      const t = idx[k + 1];
      idx[k + 1] = idx[k + 2];
      idx[k + 2] = t;
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * A WING (fluke, flipper): stations along a span from `root` in `span` direction, each an airfoil section in the plane of
 * `chord` (the way the leading edge faces) and the thickness axis: chord c(s), thickness t(s), the leading edge set forward
 * by le(s); `col(s, up, chordPos)` its colour. S stations, A points round each section.
 */
function wing(root, span, chord, len, c, t, le, col, S = 10, A = 10) {
  const sp = norm3(span),
    ch = norm3(add3(chord, sp, -(chord[0] * sp[0] + chord[1] * sp[1] + chord[2] * sp[2]))),
    up = norm3(cross3(ch, sp)),
    rings = [],
    cols = [];
  for (let j = 0; j <= S; j++) {
    const s = (j / S) ** 0.9,
      C = Math.max(0.05, c(s)),
      T = Math.max(0.03, t(s)),
      L = le(s),
      ctr = add3(root, sp, s * len),
      ring = [],
      rc = [];
    for (let i = 0; i < A; i++) {
      // round the section: the leading edge full, the trailing edge drawn out thin
      const a = (i / A) * Math.PI * 2,
        x = Math.cos(a), // +1 leading edge, -1 trailing
        y = Math.sin(a),
        along = L - C * 0.5 + C * 0.5 * (1 + x),
        th = T * 0.5 * y * (x > 0 ? 1 : 0.35 + 0.65 * (1 + x)),
        p = add3(add3(ctr, ch, along), up, th);
      ring.push(p);
      rc.push(col(s, y, x));
    }
    rings.push(ring);
    cols.push(rc);
  }
  return loft(rings, cols);
}

/** A horn or tusk: from `base` along `dir`, radius r(t), bent toward `bend` by bendK·t², grooved in a spiral if `twist`. */
function horn(base, dir, len, r, colFn, bend = [0, 0, 0], bendK = 0, twist = 0, S = 12, A = 8) {
  const d = norm3(dir),
    side = norm3(cross3(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    up = cross3(side, d),
    rings = [],
    cols = [];
  for (let j = 0; j <= S; j++) {
    const t = j / S,
      ctr = add3(add3(base, d, t * len), bend, bendK * t * t),
      R = Math.max(0.015, r(t)),
      ring = [],
      rc = [];
    for (let i = 0; i < A; i++) {
      const a = (i / A) * Math.PI * 2,
        g = twist ? 1 + twist * Math.cos(3 * a + t * 26) : 1;
      ring.push(add3(add3(ctr, side, Math.cos(a) * R * g), up, Math.sin(a) * R * g));
      rc.push(colFn(t, g));
    }
    rings.push(ring);
    cols.push(rc);
  }
  return loft(rings, cols);
}

// ── the leviathan's body, nose to +Z, as numbers both the skin and what sits on it use ──
// z: half width, height of the back above the spine, depth of the belly below it, how high the spine runs
const BODY = curve([
  [-50.5, 0.55, 0.85, 0.75, 0.2],
  [-46, 0.95, 1.7, 1.35, 0.2],
  [-40, 1.5, 2.5, 2.1, 0.1],
  [-31, 2.6, 3.3, 3.0, 0],
  [-20, 4.3, 4.3, 4.1, 0],
  [-8, 5.8, 5.0, 5.0, 0],
  [4, 6.4, 5.2, 5.4, -0.1],
  [13, 6.3, 4.9, 5.7, -0.3],
  [21, 5.7, 4.0, 5.2, -0.5],
  [27, 4.5, 2.9, 3.9, -0.6],
  [31, 3.0, 1.8, 2.5, -0.6],
  [33.4, 1.2, 0.8, 1.0, -0.6],
  [34.2, 0.15, 0.1, 0.12, -0.6],
]);
const KEEL = (z) => sstep(-24, -42, z) * 0.9; // (the keel the tail stock carries above and below, to the flukes)
const BACK = (z) => sstep(-46, -10, z) * (1 - sstep(10, 30, z)) * 0.25; // (a low ridge down the spine)

/** A point of the skin at z, round angle a (0 at +x, π/2 on top), and how far out it is pushed (pleats). */
function skin(z, a, push = 0) {
  const [W, T, B, Y] = BODY(z),
    c = Math.cos(a),
    s = Math.sin(a),
    up = s > 0,
    // (a full back, a flatter belly; the keel pinches the tail stock above and below)
    ky = up ? T * Math.pow(s, 0.85) : -B * Math.pow(-s, 0.8),
    keel = KEEL(z) * Math.exp(-(((Math.abs(a) - Math.PI / 2) / 0.22) ** 2)),
    ridge = up ? BACK(z) * Math.exp(-(((a - Math.PI / 2) / 0.18) ** 2)) : 0,
    x = W * Math.sign(c) * Math.pow(Math.abs(c), 0.92),
    y = Y + ky + Math.sign(ky) * keel * Math.min(T, B) * 0.6 + ridge,
    f = 1 + push * 0.1;
  return [x * f, Y + (y - Y) * f, z];
}
/** Where the skin is at height y on one flank at z (k: -1, +1): its x. */
function flank(z, y, k) {
  const [W, T, B, Y] = BODY(z),
    s = Math.max(-0.98, Math.min(0.98, (y - Y) / (y > Y ? T : B))),
    a = Math.asin(Math.sign(s) * Math.pow(Math.abs(s), y > Y ? 1 / 0.85 : 1 / 0.8));
  return k * W * Math.pow(Math.cos(a), 0.92);
}

/**
 * A leviathan of Boreas, nose to +Z, a hundred metres from tusk to fluke, spine along Z through the origin, belly at y ≈ −5.
 * Pale below and slate above, throat grooved like a rorqual's; two tusks; a row of spines down the back; and two rows of
 * lights along each flank, which is how they find each other under the ice.
 * @param s the Geo the animal goes into   @param g the Geo its lights go into
 */
export function leviathan(s, g) {
  const C = LEVI,
    lod = !!s.lod,
    hide = hex(C.hide),
    belly = hex(C.belly),
    dark = hex(C.dark),
    scar = [0.62, 0.68, 0.74],
    WHITE = 0xffffff;

  // THE SKIN
  const NR = lod ? 26 : 46,
    NA = lod ? 20 : 56,
    rings = [],
    cols = [];
  for (let j = 0; j <= NR; j++) {
    // (rings closer where the shape turns fastest: the tail stock and the head)
    const u = j / NR,
      z = -50.5 + 84.7 * (u - 0.08 * Math.sin(u * Math.PI * 2)),
      ring = [],
      rc = [];
    const [W, T, B, Y] = BODY(z);
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2 - Math.PI / 2 + Math.PI / NA, // (no seam point exactly on the keel)
        sa = Math.sin(a);
      // the throat pleats: grooves down the belly from the chin to the navel
      const throat = sstep(-6, 4, z) * (1 - sstep(29, 33, z)),
        onBelly = sa < -0.25 ? sstep(-0.25, -0.55, sa) : 0,
        pleat = 0.5 + 0.5 * Math.cos(a * 14),
        push = lod ? 0 : -throat * onBelly * pleat * 0.35;
      const p = skin(z, a, push);
      // colour: slate above, pale below, the line between wavering along the body; mottled; scars; the grooves dark
      const yy = (p[1] - Y) / (p[1] > Y ? T : B),
        wav = 0.18 * Math.sin(z * 0.21 + 1.3) + 0.1 * Math.sin(z * 0.53),
        cs = sstep(-0.55 + wav, -0.05 + wav, sa),
        n1 = vnoise(p[0] * 0.35 + 7, p[1] * 0.35, p[2] * 0.35),
        n2 = vnoise(p[0] * 1.6, p[1] * 1.6 + 3, p[2] * 1.6),
        mot = 0.82 + 0.3 * n1 + 0.12 * (n2 - 0.5);
      let c = mix3(
        belly,
        hide.map((v) => v * 0.82),
        cs,
      );
      c = c.map((v) => v * mot);
      // pale scars, raked along the flanks (old fights, the ice)
      const sc = Math.abs(vnoise(p[2] * 0.12 + p[1] * 0.5, p[0] * 0.2, 11) - 0.5);
      if (sc < 0.018 && Math.abs(yy) < 0.85) c = mix3(c, scar, 0.55 * (1 - sc / 0.018));
      // the throat grooves, dark in their bottoms
      if (throat * onBelly > 0.01) c = c.map((v) => v * (1 - 0.45 * throat * onBelly * pleat));
      // the mouth: a dark line from the snout back along the jaw, under the eye
      const mz = sstep(12, 18, z),
        my = Y - 0.35 - 0.6 * sstep(26, 34, z) + 0.15 * Math.sin(z * 0.4);
      if (mz > 0 && Math.abs(Math.cos(a)) > 0.3 && Math.abs(p[1] - my) < 0.16) c = mix3(c, dark, 0.85 * mz);
      // two blowholes on top of the head
      if (!lod && Math.abs(z - 19.5) < 1.1 && sa > 0.97) {
        const off = Math.abs(p[0]) - 0.45;
        if (Math.abs(off) < 0.22) c = mix3(c, dark, 0.9);
      }
      ring.push(p);
      rc.push(c);
    }
    rings.push(ring);
    cols.push(rc);
  }
  s.surf('paint');
  s.add(loft(rings, cols), WHITE);

  // THE FLUKES: swept wings with a notch between them, sunk into the end of the tail stock
  const flukeCol = (sp, up, x) => {
    const n = vnoise(sp * 6, x * 2, up * 2 + 5),
      c = up > 0 ? hide : mix3(hide, belly, 0.55 + 0.35 * sp);
    return c.map((v) => v * (0.85 + 0.25 * n) * (x < -0.7 ? 0.8 : 1)); // (the trailing edge darker, worn)
  };
  for (const k of [-1, 1])
    s.add(
      wing(
        [k * 0.25, 0.2, -48.2],
        [k, 0.04, -0.12],
        [0, 0, 1],
        15,
        (q) => 6.2 * (1 - q) ** 0.7 + 0.9 * Math.sin(q * Math.PI) * 0.4,
        (q) => 1.1 * (1 - q) + 0.14,
        (q) => -5.5 * q ** 1.4 + 1.2 * (1 - q),
        flukeCol,
        lod ? 6 : 12,
        lod ? 8 : 12,
      ),
      WHITE,
    );

  // THE FLIPPERS: long, narrow, white below, with the knobs (tubercles) down the leading edge a humpback has
  const finCol = (sp, up, x) => {
    const c = up > 0.2 ? mix3(hide, belly, 0.25 + 0.5 * sp) : belly,
      n = vnoise(sp * 9, x * 3, up * 3);
    return c.map((v) => v * (0.82 + 0.28 * n));
  };
  for (const k of [-1, 1]) {
    const root = [flank(10, -3.3, k) - k * 0.9, -3.3, 10.5];
    s.add(
      wing(
        root,
        [k, -0.42, -0.42],
        [0.12 * k, 0.15, 1],
        17.5,
        (q) => (3.4 * (1 - q) ** 0.6 + 0.4) * (lod ? 1 : 1 + 0.07 * Math.max(0, Math.sin(q * 56.5))),
        (q) => 0.75 * (1 - q) + 0.12,
        (q) => (lod ? 0 : 0.18 * Math.max(0, Math.sin(q * 56.5))) - 0.6 * q,
        finCol,
        lod ? 7 : 30,
        lod ? 8 : 10,
      ),
      WHITE,
    );
  }

  // THE TUSKS, spiralled, out of the upper jaw, their roots in the skin
  s.surf('plaster');
  const tc = hex(C.tusk);
  for (const k of [-1, 1]) {
    s.add(
      horn(
        [k * 1.7, -1.0, 24],
        [k * 0.085, -0.02, 1],
        28.5,
        (t) => 0.78 * (1 - t) ** 1.15 + 0.03,
        (t, gg) => tc.map((v, i) => v * (0.78 + 0.22 * gg) * (1 - 0.25 * (1 - sstep(0, 0.2, t))) * (i === 2 ? 0.96 : 1)),
        [k, 0, 0],
        0.6,
        lod ? 0 : 0.08,
        lod ? 6 : 14,
        lod ? 6 : 9,
      ),
      WHITE,
    );
  }

  // THE SPINES down the back, hooked back, set into the skin
  s.surf('paint');
  const dk = dark;
  for (let i = 0; i < 9; i++) {
    const z = 15 - i * 5.0,
      top = skin(z, Math.PI / 2)[1],
      h = 3.0 - Math.abs(i - 3) * 0.32;
    s.add(
      horn(
        [0, top - 0.5, z],
        [0, 1, -0.35],
        h + 0.5,
        (t) => (0.95 - Math.abs(i - 3) * 0.05) * (1 - t) ** 1.2 + 0.03,
        (t) => mix3(hide, dk, 0.4 + 0.5 * t).map((v) => v * 0.9),
        [0, 0, -1],
        0.9,
        0,
        lod ? 3 : 6,
        lod ? 5 : 7,
      ),
      WHITE,
    );
  }

  if (!lod) {
    // the eyes: dark and wet, in a pale lid
    for (const k of [-1, 1]) {
      const ex = flank(16.5, -0.2, k);
      s.ball(0.75, ex - k * 0.42, -0.2, 16.5, C.belly, 0.7, 0.85, 1.25, 8);
      s.ball(0.5, ex - k * 0.08, -0.2, 16.6, 0x0b0f18, 0.7, 1, 1.1, 8);
    }
    // barnacles on the chin and the snout
    for (let i = 0; i < 16; i++) {
      const z = 22 + h3(i, 3, 7) * 9,
        a = -Math.PI / 2 + (h3(i, 5, 1) - 0.5) * 2.2,
        p = skin(z, a),
        r = 0.18 + h3(i, 9, 2) * 0.22;
      s.rock(r, p[0] * 0.97, p[1] * 0.97 + BODY(z)[3] * 0.03, z, 0xd9dcd4, 1, 0.5, 1, i, 0, 0.3);
    }
  }

  // THE LIGHTS: two rows down each flank, short streaks set into the skin (only their crowns show), and one by each eye
  for (const k of [-1, 1]) {
    g.ball(0.42, flank(24, 0.8, k) - k * 0.1, 0.8, 24, C.glow, 0.32, 0.8, 1.5, 6);
    for (let i = 0; i < 10; i++) {
      const z = 21 - i * 4.4;
      g.ball(0.5 - i * 0.025, flank(z, 1.3, k) - k * 0.1, 1.3, z, i % 3 ? C.glow : C.glow2, 0.32, 0.7, 1.9, 6);
      if (i % 2 === 0) g.ball(0.34, flank(z - 2, -1.4, k) - k * 0.08, -1.4, z - 2, C.glow, 0.32, 0.7, 1.7, 6);
    }
  }
  s.surf(null);
}

// (the same tools, for the smaller animals of world/Creatures.js)
export { loft, wing, horn, vnoise, curve, sstep as smoothstep3, hex as hexRGB, mix3 };
