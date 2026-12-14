// THE PYRAMIDS IN THE SEA OF FIRE (Cinder's horizon: the props `farcone`, `pyramid_temple`, `pyramid_needle`, `pyramid_crown`,
// and the causeway between them, `causeway`).
//
// The owner, 13 December: "I always interpreted these as kinda like.. weird lava pyramids .. and expected for detailed advanced
// lava space pyramids .. let's do something more interesting with these". A review on his card at s 5160 then found stepped
// dark pyramids whose tier faces were flat and plain with one thin glowing strip each, all one model, standing in rows.
// What they are now: four kinds, each from a table of tiers (`SPECS`, which `_horizon` also reads to lay the stairs of fire
// on them, so the two cannot drift apart), all built by one builder:
//   every tier is a battered wall with a dark CORNICE oversailing its top (the shadow line that reads at kilometres), and on
//   each face BUTTRESSES standing out of the batter in a rhythm, with dark BAYS between them on alternate tiers and GLYPH
//   BANDS of light (marks of different lengths, some upright, never one long strip) on the others; a dark doorway under a
//   lintel of light on each face with no stair; spines up the corners.
//   farcone        THE GREAT ONE: six tiers, a stair of fire down all four faces between ramps, the crucible and its horns
//                  holding the capstone.
//   pyramid_temple the lesser ones that line the avenue to it: four steep tiers, one stair of fire, a house on the top with
//                  a pillared front and a lit door.
//   pyramid_needle eight narrow tiers and an obelisk out of the top, ringed with bands of light.
//   pyramid_crown  five broad low tiers, a flat top with a ring of standing blades round a basin of fire.
//   causeway       the processional way across the sea to the great one: a raised road of slabs, a lane of light down it,
//                  lamp pylons along both edges.
// ROUND 13 (a review from 800 m and from the seat: "a dark, near-black stepped mass with recessed panels and short lit dashes
// in rows; the same panel module repeats on every tier and every kind; faces flat and unlit; nothing reads as space or
// advanced; their bases end in a straight cut on the lava with no glow, crust or heat at the waterline"; and "the needle's
// obelisk is plain"): every corner spine carries a CONDUIT of fire from the sea to the top (the edges that read at kilometres,
// lit); the foot of every face is red hot where it stands in the melt (`heatRing` below lights the sea round it); each kind has
// its own face module (`mod`: the great one bays and glyphs, the temples tall slots lit at the foot, the needles chevrons of
// light, the crowns courses: a second cornice through every tier); the temple's house has panels and a lit frieze, the
// needle's obelisk is a plinth, framed faces with columns of glyphs and four lit arrises, the crown's blades are thick with
// a lit inner edge, and the causeway's lamps are tapered pylons with a lantern of bars.
// Units are the model's (they are placed at 1.4-5 times this); origin on the sea at the middle of the base; face 0 looks
// down +Z. They do not smoke.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from 'three';

// (the light of made things: lamps, apertures, craft. Pale gold, so it never reads as the lava, which is one red everywhere)
export const LAMP = [2.9, 2.1, 1.05];
const Q = Math.PI / 4,
  S2 = Math.SQRT2;

/** Tiers (half widths at the foot, heights), the batter, what is on top, and which faces have a stair of fire. */
export const SPECS = {
  farcone: { W: [250, 206, 164, 125, 89, 56], H: [30, 34, 36, 36, 34, 30], BAT: 14, crown: 'crucible', stairs: [0, 1, 2, 3], cw: [22, 7], mod: 'bays' },
  pyramid_temple: { W: [170, 138, 106, 76], H: [42, 44, 44, 40], BAT: 12, crown: 'temple', stairs: [0], cw: [16, 8], mod: 'slots' },
  pyramid_needle: { W: [120, 104, 88, 73, 59, 46, 34, 23], H: [26, 28, 28, 28, 28, 26, 24, 22], BAT: 6, crown: 'needle', stairs: [], mod: 'chevrons' },
  pyramid_crown: { W: [230, 196, 162, 128, 96], H: [18, 20, 20, 20, 18], BAT: 10, crown: 'ring', stairs: [], mod: 'courses' },
};
/** Heights of the tiers' feet (and the top), from a spec. */
export const tierY = (sp) => {
  const Y = [-10];
  for (let i = 0; i < sp.H.length; i++) Y.push(Y[i] + sp.H[i]);
  return Y;
};
/** Half the width of a stair of fire at height y on a spec (its foot is widest). */
export const stairW = (sp, y) => {
  const Y = tierY(sp),
    top = Y[Y.length - 1],
    [w0, w1] = sp.cw || [20, 7];
  return w0 - ((w0 - w1) * (Math.max(-10, Math.min(top, y)) + 10)) / (top + 10);
};

// (a piece made in the frame of one face: x along it, z out of it; `lean` tips its top back with the batter; then it goes on face f)
const put = (to, geo, col, lean, x, y, z, f, col2) => {
  if (lean) geo.rotateX(-lean);
  geo.translate(x, y, z);
  geo.rotateY(f * Math.PI * 0.5);
  to.add(geo, col, 0, 0, 0, 0, 0, 0, 1, 1, 1, col2);
};
// (a bar from a to b, `t` thick: for the lit arrises of the obelisk)
const _q = new Quaternion(),
  _up = new Vector3(0, 1, 0),
  _d = new Vector3();
const rod = (to, col, a, b, t) => {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const L = _d.length(),
    geo = new BoxGeometry(t, L, t);
  _q.setFromUnitVectors(_up, _d.normalize());
  geo.applyQuaternion(_q);
  geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  to.add(geo, col, 0, 0, 0, 0, 0, 0, 1, 1, 1);
};
// marks of a glyph band: widths and whether each is upright, a different run on every tier and face
const GLYPHS = [
  [5, 0],
  [1.4, 1],
  [2.4, 0],
  [1.4, 1],
  [1.4, 1],
  [8, 0],
  [2.4, 0],
  [1.4, 1],
  [3.6, 0],
];

/** Builds the pyramid `name` of SPECS into (s, g) with the circuit's palettes P (solid) and G (light). */
export function pyramid(s, g, name, P, G) {
  G = { lamp: LAMP, ...G };
  const sp = SPECS[name],
    { W, H, BAT } = sp,
    n = W.length,
    Y = tierY(sp),
    TOP = Y[n];
  s.surf('rock');
  // the tiers, and the cornice oversailing each one's top
  for (let i = 0; i < n; i++) {
    s.add(new CylinderGeometry((W[i] - BAT) * S2, W[i] * S2, H[i], 4, 1), i % 2 ? P.basalt : P.dbasalt, 0, Y[i] + H[i] / 2, 0, 0, Q, 0, 1, 1, 1, P.stone);
    const cr = (W[i] - BAT + 2.6) * S2;
    s.add(new CylinderGeometry(cr, cr - 1.2 * S2, 3.2, 4, 1), P.char, 0, Y[i + 1] - 1.2, 0, 0, Q, 0);
  }
  for (let f = 0; f < 4; f++) {
    const stair = sp.stairs.includes(f);
    for (let i = 0; i < n; i++) {
      const la = Math.atan(BAT / H[i]),
        faceZ = (y) => W[i] - (BAT * (y - Y[i])) / H[i], // (where the face is at a height)
        half = W[i] - BAT * 0.5 - 7, // (half the face's length, short of the corner spine)
        clear = stair ? stairW(sp, Y[i] + H[i] / 2) + 16 : i === 0 ? 24 : 0,
        span = half - clear;
      if (span < 18) continue;
      const nb = Math.max(1, Math.round(span / 52)),
        step = span / nb,
        bw = Math.min(8, 2 + W[i] * 0.03);
      for (const k of [-1, 1]) {
        // buttresses, the batter's own lean, standing five units proud of the face and sunk two into it
        for (let b = 0; b <= nb; b++) {
          const x = clear + b * step;
          if (x < 6) continue;
          const hb = H[i] * 0.93,
            ym = Y[i] + hb / 2;
          put(s, new BoxGeometry(bw, hb, 7), P.dbasalt, la, k * x, ym, faceZ(ym) + 1.5, f, P.char);
        }
        // between them: a dark bay (odd tiers) or a band of glyphs of light (even tiers)
        for (let b = 0; b < nb; b++) {
          const x0 = clear + b * step + bw / 2 + 2,
            x1 = clear + (b + 1) * step - bw / 2 - 2,
            wid = x1 - x0;
          if (wid < 6) continue;
          // (r13b) LIT APERTURES IN ORDERED ROWS under every cornice, in every bay of every kind: the one thing that says at a
          // glance and at kilometres that these are made and lived in, floor over floor, and not stepped rock
          {
            const ya = Y[i + 1] - 4.6,
              na = Math.floor(wid / 8);
            for (let q = 0; q < na; q++) {
              const xq = x0 + ((q + 0.5) * wid) / na;
              put(g, new PlaneGeometry(2.6, 2.6), G.lamp, la, k * xq, ya, faceZ(ya) + 0.45, f);
            }
          }
          if (sp.mod === 'slots' && i % 2) {
            // tall narrow slots, each lit at its foot (the temples)
            const ns = Math.max(2, Math.round(wid / 9)),
              hb = H[i] * 0.7,
              ym = Y[i] + H[i] * 0.45;
            for (let q = 0; q < ns; q++) {
              const xq = x0 + ((q + 0.5) * wid) / ns;
              put(s, new BoxGeometry(2.6, hb, 1.6), P.char, la, k * xq, ym, faceZ(ym) + 0.25, f);
              put(g, new PlaneGeometry(1.6, 2.2), G.ember, la, k * xq, ym - hb / 2 + 1.6, faceZ(ym - hb / 2 + 1.6) + 1.15, f);
            }
          } else if (sp.mod === 'chevrons' && i % 2) {
            // a chevron of light, point down, in each bay (the needles)
            const ym = Y[i] + H[i] * 0.5,
              xm = (x0 + x1) / 2,
              cw = Math.min(wid * 0.4, 9);
            for (const sg of [-1, 1]) {
              const pl = new PlaneGeometry(Math.hypot(cw, H[i] * 0.3), 1.3);
              pl.rotateZ(sg * Math.atan2(H[i] * 0.3, cw));
              put(g, pl, G.lava, la, k * xm + (sg * cw) / 2, ym, faceZ(ym) + 0.45, f);
            }
          } else if (sp.mod === 'courses' && i % 2) {
            // a second, lesser cornice through the middle of the tier, and a band of glyphs under it (the crowns)
            const ym = Y[i] + H[i] * 0.55;
            put(s, new BoxGeometry(wid + 4, 1.6, 2.4), P.char, la, (k * (x0 + x1)) / 2, ym, faceZ(ym) + 0.9, f);
            let x = x0 + 1.5,
              j = (i * 5 + f * 3 + b) % GLYPHS.length;
            while (x < x1 - 1.5) {
              const [gw, up] = GLYPHS[j % GLYPHS.length],
                ww = up ? 1.2 : gw * 0.8;
              if (x + ww > x1 - 1.5) break;
              put(g, new PlaneGeometry(ww, up ? 3.6 : 1.2), G.ember, la, k * (x + ww / 2), ym - 4.2, faceZ(ym - 4.2) + 0.45, f);
              x += ww + 2.2;
              j++;
            }
          } else if (i % 2) {
            const hb = H[i] * 0.56,
              ym = Y[i] + H[i] * 0.44;
            put(s, new BoxGeometry(wid, hb, 1.6), P.char, la, (k * (x0 + x1)) / 2, ym, faceZ(ym) + 0.25, f);
          } else {
            const ym = Y[i] + H[i] * 0.58,
              z = faceZ(ym) + 0.45;
            let x = x0 + 1.5,
              j = (i * 3 + f * 5 + (k > 0 ? 2 : 0) + b * 7) % GLYPHS.length;
            while (x < x1 - 1.5) {
              const [gw, up] = GLYPHS[j % GLYPHS.length],
                ww = up ? 1.3 : gw,
                hh = up ? 5.2 : 1.6;
              if (x + ww > x1 - 1.5) break;
              put(g, new PlaneGeometry(ww, hh), G.lava, la, k * (x + ww / 2), ym + (up ? 0 : (j % 3) - 1) * 1.4, z, f);
              x += ww + 1.6 + (j % 2) * 1.2;
              j++;
            }
          }
        }
      }
    }
    if (stair) {
      // the two ramps the stair of fire runs between, foot to top, drawing in as it narrows
      const run = W[0] - W[n - 1] + BAT,
        rise = TOP + 10,
        L = Math.hypot(run, rise),
        ang = Math.atan2(run, rise);
      for (const k of [-1, 1]) {
        const xm = (stairW(sp, -10) + stairW(sp, TOP)) / 2 + 3.5,
          r = new BoxGeometry(9, L, 11);
        r.rotateZ(k * Math.atan2(stairW(sp, -10) - stairW(sp, TOP), L) * 0.9);
        put(s, r, P.dbasalt, ang, k * xm, (TOP - 10) / 2, (W[0] + W[n - 1] - BAT) / 2 + 2, f, P.char);
        // (r13b) a RUNWAY of lamps up the crown of each ramp, foot to top: the approach that craft come down to the summit by,
        // two lines of light either side of the stair of fire that read at kilometres
        const th = Math.atan2(stairW(sp, -10) - stairW(sp, TOP), L) * 0.9,
          zc = (W[0] + W[n - 1] - BAT) / 2 + 2,
          nl = Math.floor(L / 15);
        for (let q = 1; q < nl; q++) {
          const t = q / nl - 0.5,
            off = 5.9;
          put(
            g,
            new PlaneGeometry(3.4, 3.4),
            G.lamp,
            ang,
            k * (xm - Math.sin(th) * L * t),
            (TOP - 10) / 2 + t * L * Math.cos(ang) + off * Math.sin(ang),
            zc - t * L * Math.sin(ang) + off * Math.cos(ang),
            f,
          );
        }
      }
    } else {
      // a doorway at the foot: dark, deep-set between two jambs, a lintel of light over it (all leaning with the batter)
      const la = Math.atan(BAT / H[0]),
        dh = Math.min(H[0] * 0.5, 22),
        fz = (y) => W[0] - (BAT * (y + 10)) / H[0];
      put(s, new BoxGeometry(26, dh, 1.6), P.char, la, 0, -10 + dh / 2, fz(-10 + dh / 2) + 0.3, f);
      for (const k of [-1, 1]) put(s, new BoxGeometry(5, dh + 3, 8), P.dbasalt, la, k * 15.5, -10 + (dh + 3) / 2, fz(-10 + (dh + 3) / 2) + 1.5, f);
      put(s, new BoxGeometry(36, 3, 8), P.dbasalt, la, 0, -10 + dh + 2, fz(-10 + dh + 2) + 1.5, f);
      put(g, new PlaneGeometry(30, 1.8), G.lava, la, 0, -10 + dh + 5, fz(-10 + dh + 5) + 0.45, f);
    }
    // the spine up this corner, bed to bed
    {
      const run = (W[0] - W[n - 1] + BAT) * S2,
        rise = TOP + 10,
        L = Math.hypot(run, rise) + 6,
        sp2 = new BoxGeometry(10, L, 10);
      sp2.rotateX(-Math.atan2(run, rise));
      sp2.translate(0, (TOP - 10) / 2, ((W[0] + W[n - 1] - BAT) / 2) * S2 + 3);
      sp2.rotateY(Q + f * Math.PI * 0.5);
      s.add(sp2, P.basalt, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.char);
      // its conduit: a channel of fire up the spine's back, sea to top, set in a dark lip each side
      const cd = new BoxGeometry(2.4, L - 10, 0.8);
      cd.rotateX(-Math.atan2(run, rise));
      cd.translate(0, (TOP - 10) / 2 + 5.1 * Math.sin(Math.atan2(run, rise)), ((W[0] + W[n - 1] - BAT) / 2) * S2 + 3 + 5.1 * Math.cos(Math.atan2(run, rise)));
      cd.rotateY(Q + f * Math.PI * 0.5);
      g.add(cd, G.lava, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      for (const k of [-1, 1]) {
        const lp = new BoxGeometry(1.4, L - 6, 1.6);
        lp.rotateX(-Math.atan2(run, rise));
        lp.translate(
          k * 2.2,
          (TOP - 10) / 2 + 5.2 * Math.sin(Math.atan2(run, rise)),
          ((W[0] + W[n - 1] - BAT) / 2) * S2 + 3 + 5.2 * Math.cos(Math.atan2(run, rise)),
        );
        lp.rotateY(Q + f * Math.PI * 0.5);
        s.add(lp, P.char, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      }
    }
    // THE FOOT, RED HOT where it stands in the melt: a band of heat along the face at the waterline (the sea is at about
    // y 1-4 of the model wherever one is placed; what is under it is hidden by it), dull red above that
    {
      const la0 = Math.atan(BAT / H[0]),
        fz = (y) => W[0] - (BAT * (y + 10)) / H[0];
      put(g, new PlaneGeometry(2 * (W[0] - BAT * 0.1) - 4, 3.2), G.hot, la0, 0, 2.2, fz(2.2) + 0.35, f);
      put(g, new PlaneGeometry(2 * (W[0] - BAT * 0.2) - 6, 2.4), G.red, la0, 0, 5.2, fz(5.2) + 0.35, f);
    }
  }
  const top = W[n - 1] - BAT; // (half the width of the top terrace)
  if (sp.crown === 'crucible') {
    for (let f = 0; f < 4; f++) {
      const h = new CylinderGeometry(2.2, 6.2, 80, 4, 1);
      h.rotateX(-0.31);
      h.translate(0, TOP + 44, 31.5);
      h.rotateY(Q + f * Math.PI * 0.5);
      s.add(h, P.dbasalt, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.char);
    }
    s.add(new CylinderGeometry(31 * S2, 38 * S2, 9, 4, 1), P.dbasalt, 0, TOP + 4.5, 0, 0, Q, 0, 1, 1, 1, P.stone);
    const pool = new PlaneGeometry(54, 54);
    pool.rotateX(-Math.PI / 2);
    g.add(pool, G.hot, 0, TOP + 9.4, 0);
    // (r13b) the capstone no longer sits on the horns: it hangs over them in their field (`machinery` below, which moves);
    // the horns' tips are the emitters, lit
    for (let f = 0; f < 4; f++) {
      const a = Q + f * Math.PI * 0.5;
      g.add(new BoxGeometry(5, 5, 5), G.hot, Math.sin(a) * 19.3, TOP + 82.4, Math.cos(a) * 19.3, 0.6, a, 0.6);
    }
  } else if (sp.crown === 'temple') {
    // a house on the top: a plinth, a hall with a pillared front to the stair, a stepped roof, a lit door
    const hw = top * 0.62;
    s.box(hw * 2 + 8, 5, hw * 2 + 8, 0, TOP - 1, 0, P.dstone);
    s.box(hw * 2, 30, hw * 1.6, 0, TOP + 3.5, -hw * 0.25, P.dbasalt);
    for (let r = 0; r < 3; r++) s.box(hw * 2 + 6 - r * 12, 4, hw * 1.6 + 10 - r * 12, 0, TOP + 33.5 + r * 4, -hw * 0.25, r % 2 ? P.char : P.dstone);
    for (let k = 0; k < 6; k++) s.box(4.4, 30, 4.4, -hw + 4 + (k * (hw * 2 - 8)) / 5, TOP + 3.5, hw * 0.62, P.stone);
    s.box(hw * 2 + 4, 3, 7, 0, TOP + 33.5, hw * 0.62, P.dstone); // (the beam over the pillars)
    g.box(12, 20, 0.4, 0, TOP + 3.5, hw * 0.55 + 0.4, G.lava);
    g.box(hw * 1.6, 1.4, 0.4, 0, TOP + 26, hw * 0.55 + 0.4, G.ember);
    // its sides and back: pilasters, sunk panels between them, a lit frieze under the roof
    for (const [ax, len, off] of [
      [0, hw * 2, -hw * 1.05],
      [1, hw * 1.6, hw],
      [1, hw * 1.6, -hw],
    ]) {
      const np = 5;
      for (let k = 0; k <= np; k++) {
        const t = -len / 2 + (k * len) / np;
        if (ax) s.box(4, 30, 3.6, off + Math.sign(off) * 1.4, TOP + 3.5, -hw * 0.25 + t, P.dstone);
        else s.box(3.6, 30, 4, t, TOP + 3.5, off - 1.4, P.dstone);
      }
      for (let k = 0; k < np; k++) {
        const t = -len / 2 + ((k + 0.5) * len) / np,
          pw = len / np - 7;
        if (ax) s.box(1.2, 18, pw, off + Math.sign(off) * 0.4, TOP + 7, -hw * 0.25 + t, P.char);
        else s.box(pw, 18, 1.2, t, TOP + 7, off - 0.4, P.char);
      }
      if (ax) g.box(0.4, 1.4, len - 6, off + Math.sign(off) * 0.9, TOP + 28, -hw * 0.25, G.ember);
      else g.box(len - 6, 1.4, 0.4, 0, TOP + 28, off - 0.9, G.ember);
    }
  } else if (sp.crown === 'needle') {
    // an obelisk out of the top, four-sided and tapering, ringed with bands of light, a pyramidion of fire at its tip
    const ob = top * 0.55,
      oh = (TOP + 10) * 0.9;
    s.add(new CylinderGeometry(ob * 0.55 * S2, ob * S2, oh, 4, 1), P.obsidian, 0, TOP + oh / 2, 0, 0, Q, 0, 1, 1, 1, P.dbasalt);
    for (let r = 1; r <= 4; r++) {
      const y = TOP + oh * (r / 5),
        rr = (ob - (ob * 0.45 * r) / 5) * S2 + 0.5;
      g.add(new CylinderGeometry(rr - 0.05, rr, 2.4, 4, 1, true), G.lava, 0, y, 0, 0, Q, 0);
    }
    // (r13b) its pyramidion hangs over the tip in `machinery`; the tip is the emitter, a plate of light
    g.add(new CylinderGeometry(ob * 0.5 * S2, ob * 0.55 * S2, 0.8, 4, 1), G.hot, 0, TOP + oh + 0.3, 0, 0, Q, 0);
    // (r13, "the needle's obelisk is plain") a stepped plinth; its four arrises lit, foot to tip; on each face a sunk panel
    // framed proud, and up it a column of glyphs of light
    s.add(new CylinderGeometry(ob * 1.25 * S2, ob * 1.4 * S2, 6, 4, 1), P.dbasalt, 0, TOP + 3, 0, 0, Q, 0, 1, 1, 1, P.char);
    s.add(new CylinderGeometry(ob * 1.1 * S2, ob * 1.2 * S2, 4, 4, 1), P.char, 0, TOP + 8, 0, 0, Q, 0);
    for (const [cx, cz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      rod(g, G.lava, [cx * (ob + 0.4), TOP + 10, cz * (ob + 0.4)], [cx * (ob * 0.55 + 0.4), TOP + oh - 1, cz * (ob * 0.55 + 0.4)], 1.1);
    const lean = Math.atan((ob * 0.45) / oh),
      hwAt = (y) => ob * (1 - (0.45 * (y - TOP)) / oh);
    for (let f = 0; f < 4; f++) {
      for (const k of [-1, 1]) {
        const ym = TOP + oh * 0.5;
        put(s, new BoxGeometry(2, oh * 0.86, 2), P.dbasalt, lean, k * hwAt(ym) * 0.72, ym, hwAt(ym) + 0.6, f);
      }
      for (let r = 0; r < 14; r++) {
        const y = TOP + 16 + r * ((oh - 30) / 14),
          up = r % 3 === 1,
          ww = up ? 1.1 : 2.2 + (r % 4) * 0.9;
        put(g, new PlaneGeometry(ww, up ? 3.4 : 1.1), G.ember, lean, 0, y, hwAt(y) + 0.3, f);
      }
    }
  } else if (sp.crown === 'ring') {
    // a flat top with a basin of fire, and a ring of standing blades round it, leaning out
    s.add(new CylinderGeometry(top * 0.62, top * 0.7, 6, 12, 1), P.dstone, 0, TOP + 1, 0);
    const pool = new CylinderGeometry(top * 0.5, top * 0.5, 0.6, 12, 1);
    g.add(pool, G.hot, 0, TOP + 4.1, 0);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2,
        hb = 46 + (k % 3) * 10,
        bl = new CylinderGeometry(2.2, 6.5, hb, 4, 1);
      bl.rotateY(Q);
      bl.scale(1, 1, 0.6);
      bl.translate(0, hb / 2, 0);
      bl.rotateX(-0.18);
      bl.translate(0, TOP - 2, top * 0.82);
      bl.rotateY(a);
      s.add(bl, P.obsidian, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.dbasalt);
      // its inner edge lit by the basin
      const ed = new BoxGeometry(1.2, hb * 0.82, 0.6);
      ed.translate(0, hb * 0.43, -2.6);
      ed.rotateX(-0.18);
      ed.translate(0, TOP - 2, top * 0.82);
      ed.rotateY(a);
      g.add(ed, G.ember, 0, 0, 0, 0, 0, 0, 1, 1, 1);
      // and its foot in a socket
      const so = new BoxGeometry(12, 5, 8);
      so.translate(0, TOP + 0.5, top * 0.82);
      so.rotateY(a);
      s.add(so, P.dstone, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    }
  }
}

/**
 * One length of the processional way: 120 units long (along z, from -60 to 60), a road of slabs on a raised bed over the sea,
 * a lane of light down its middle, and a pair of lamp pylons at its far end.
 */
export function causeway(s, g, P, G) {
  s.surf('rock');
  s.box(48, 9, 120, 0, -6, 0, P.dbasalt);
  s.box(52, 2.2, 120, 0, 2.6, 0, P.char); // (the kerb course, oversailing)
  for (let k = 0; k < 6; k++) s.box(40, 0.8, 19, 0, 3.6, -50 + k * 20, k % 2 ? P.dstone : P.stone);
  g.box(2.6, 0.3, 112, 0, 4.25, 0, G.lava);
  for (const x of [-22, 22]) {
    // a tapered pylon on a stepped foot, and a lantern of four bars of light under a cap
    s.box(8, 2, 8, x, 3, 54, P.char);
    s.add(new CylinderGeometry(1.7 * S2, 2.8 * S2, 26, 4, 1), P.dbasalt, x, 18, 54, 0, Q, 0, 1, 1, 1, P.char);
    s.box(6.4, 1.4, 6.4, x, 31, 54, P.char);
    for (const [ox, oz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      g.box(0.8, 5, 0.8, x + ox * 2.2, 32.4, 54 + oz * 2.2, G.hot);
    g.box(2.4, 4.2, 2.4, x, 32.6, 54, G.ember);
    s.add(new CylinderGeometry(0, 4.2 * S2, 3.4, 4, 1), P.char, x, 39.1, 54, 0, Q, 0);
    g.box(1.2, 0.3, 100, x * 0.86, 4.25, 0, G.ember);
  }
}

/**
 * THE SEA UNDER THEM, BROKEN UP (the review: "a lava sea under them that repeats a visible hex pattern"). The sea's own plates
 * are a few hundred metres across and alike everywhere; laid over it from `r0` to `r1` round the circuit, kilometre-wide rafts
 * of chilled crust, nearly black and seamed with fire, and between them the open melt brighter in long channels. The rafts
 * drift. They fade out near the road (the sea there is the sea's own) and into the haze far off.
 */
export function seaRafts({ cx, cz, r0, r1, uTime, lavaTex, hot, mid }) {
  const SEG = 96,
    RINGS = 8,
    pos = [],
    idx = [];
  for (let j = 0; j <= RINGS; j++)
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2,
        r = r0 * Math.pow(r1 / r0, j / RINGS);
      pos.push(cx + Math.cos(a) * r, 0.6, cz + Math.sin(a) * r);
    }
  for (let j = 0; j < RINGS; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i,
        b = a + SEG + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime, uLava: lavaTex, uHot: { value: new Vector3(...hot) }, uMid: { value: new Vector3(...mid) }, uR: { value: [r0, r1, cx, cz] } },
    vertexShader: `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; uniform sampler2D uLava; uniform float uTime; uniform vec3 uHot, uMid; uniform vec4 uR; varying vec3 vW;
      void main(){
        float d = length(vW.xz - cameraPosition.xz), t = uTime * 0.0008;
        vec4 A = texture2D(uLava, vW.xz * 0.00011 + vec2(t, t * 0.4));
        vec4 B = texture2D(uLava, vW.xz * 0.00043 + A.ba * 0.2 - vec2(t * 0.7, 0.0));
        vec4 Cc = texture2D(uLava, vW.xz * 0.0019 + B.ba * 0.1);
        float raft = smoothstep(0.4, 0.52, A.b * 0.6 + B.a * 0.4);
        float seam = 1.0 - smoothstep(0.03, 0.12, Cc.r);
        float chan = (1.0 - smoothstep(0.0, 0.05, abs(B.b - 0.5))) * (1.0 - raft);
        float a = max(raft * (0.9 - seam * 0.6), chan * 0.75);
        // (r13: between the rafts the sea's own plates still showed as one pattern over and over at 1.5-3 km: a third, slower
        //  field turned across the others lays drifts of half-chilled skin over the open melt, so no two stretches match)
        vec2 rw = vec2(vW.x * 0.92 - vW.z * 0.39, vW.z * 0.92 + vW.x * 0.39);
        float mo = smoothstep(0.46, 0.7, texture2D(uLava, rw * 0.00062 - vec2(t * 0.3, t * 0.5)).a) * (1.0 - raft) * (1.0 - chan) * 0.6;
        float fade = smoothstep(500.0, 1600.0, d) * (1.0 - smoothstep(13000.0, 20000.0, d));
        float rc = length(vW.xz - uR.zw);
        fade *= smoothstep(uR.x, uR.x * 1.6, rc) * (1.0 - smoothstep(uR.y * 0.7, uR.y, rc));
        a *= fade;
        mo *= fade;
        float at = a + mo * (1.0 - a);
        if (at < 0.01) discard;
        vec3 c = mix(vec3(0.035, 0.016, 0.018) + uMid * 0.05 * B.a + uMid * seam * 0.35, uHot * 0.8, chan / max(a, 0.01) * 0.75);
        vec3 cm = vec3(0.05, 0.02, 0.02) + uMid * 0.12 * Cc.a;
        gl_FragColor = vec4((c * a + cm * mo * (1.0 - a)) / at, at);
      }`,
  });
  const m = new Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.renderOrder = -800;
  m.name = 'sea rafts';
  return m;
}

/**
 * THE HEAT ROUND THEIR FEET (r13: "their bases end in a straight cut on the lava with no glow, crust or heat at the
 * waterline"): for each pyramid (`pyres`: { x, z, s, ry, W0 }), a square ring lying on the sea from its foot outward, the melt
 * beaten bright against the stone and fading out over a few tens of metres, broken by the sea's own pattern. One mesh.
 */
export function heatRing(pyres, uTime, lavaTex) {
  const pos = [],
    e = [],
    idx = [];
  for (const q of pyres) {
    const hw = q.W0 * q.s - 2,
      R2 = hw + 30 + 22 * q.s,
      c = Math.cos(q.ry),
      sn = Math.sin(q.ry),
      P = (lx, lz) => [q.x + lx * c + lz * sn, 0.9, q.z - lx * sn + lz * c];
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k],
        [bx, bz] = corners[(k + 1) % 4],
        b0 = pos.length / 3;
      pos.push(...P(ax * hw, az * hw), ...P(bx * hw, bz * hw), ...P(bx * R2, bz * R2), ...P(ax * R2, az * R2));
      e.push(0, 0, 1, 1);
      idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); // (wound to face up)
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aE', new BufferAttribute(new Float32Array(e), 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  // (a skirt of chilled crust, plates nearly black with the melt in their seams, reaching out unevenly from the stone and
  //  breaking up as it goes; and right against the stone a line of white-hot melt where it is beaten on the wall. Drawn over
  //  the sea, not added to it: over a bright sea, light added does not show; the dark of the crust does.)
  const m = new Mesh(
    geo,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime, uLava: lavaTex },
      vertexShader: `attribute float aE; varying float vE; varying vec3 vW; void main(){ vE = aE; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D uLava; uniform float uTime; varying float vE; varying vec3 vW;
        void main(){
          vec4 A = texture2D(uLava, vW.xz * 0.0035 + vec2(uTime * 0.002, 0.0));
          vec4 B = texture2D(uLava, vW.xz * 0.016 + A.ba * 0.2);
          float reach = 0.3 + 0.55 * A.b;
          float crust = 1.0 - smoothstep(reach - 0.12, reach + 0.04, vE + (B.b - 0.5) * 0.18);
          float seam = 1.0 - smoothstep(0.03, 0.11, B.r);
          float hot = 1.0 - smoothstep(0.0, 0.06, vE);
          float a = max(crust * (1.0 - seam * 0.75), hot);
          if (a < 0.01) discard;
          vec3 c = vec3(0.04, 0.017, 0.02) + vec3(0.5, 0.09, 0.02) * seam;
          c = mix(c, vec3(3.0, 1.1, 0.2), hot);
          gl_FragColor = vec4(c, a); }`,
    }),
  );
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.renderOrder = -700;
  m.name = 'pyramid heat';
  return m;
}

/**
 * THE MACHINERY OF THE PYRAMIDS (r13b). The owner: "detailed advanced lava space pyramids"; a reviewer from the seat: "nothing
 * about them reads as space". What says, at kilometres and at a glance, that these are made, powered and travel the stars, each
 * with its reason:
 *   farcone   the CAPSTONE hangs over the crucible, held in the field of the four horns (three rings of light turning between
 *             them, the horns' tips lit); the crucible's light is drawn up through the field as a CONDUIT and leaves the
 *             capstone's apex as a BEAM into the sky (a soft shader shaft, never a cone), and craft ride it up; seven SHARDS
 *             of black glass orbit the crown; a HARBOUR of craft lights wheels round its foot, and shuttles ply the causeway.
 *   temple    a broken HALO turning over the house on top (its own small field).
 *   needle    the obelisk's PYRAMIDION hangs over its tip in a ring; a tilted GYRE ring with lit nodes precesses round it.
 *   crown     eight SHARDS orbit over the ring of blades, and a lesser beam rises from the basin.
 * All of it from `pyres` (where `_horizon` put each pyramid: { name, x, z, s, sy, ry }), in the models' own units, then put in
 * the world as the instances are. Three draws in all: the solid parts (lit), the lights, the beams. What moves is moved in
 * the vertex shader: turned round a vertical axis (aC; aM.x radians a second, aM.y phase), bobbed (aM.z), or carried along
 * aL and back to its start (aM.w laps a second, fading in and out at the ends). They do not smoke.
 */
export function machinery(pyres, uTime, way) {
  const L = { pos: [], nor: [], col: [], c: [], m: [], l: [] },
    Gl = { pos: [], nor: [], col: [], c: [], m: [], l: [] },
    beams = [],
    hot = [3.8, 2.4, 0.5],
    lava = [3.4, 1.1, 0.12],
    obs = new Color(0x201a2a),
    iron = new Color(0x3a3036),
    _v = new Vector3();
  const push = (A, geo, col, X, C, M, Lv = [0, 0, 0]) => {
    const gg = geo.index ? geo.toNonIndexed() : geo;
    if (!gg.attributes.normal) gg.computeVertexNormals();
    const p = gg.attributes.position,
      nn = gg.attributes.normal,
      cc = col.isColor ? [col.r, col.g, col.b] : col;
    for (let i = 0; i < p.count; i++) {
      A.pos.push(...X.p(p.getX(i), p.getY(i), p.getZ(i)));
      A.nor.push(...X.n(nn.getX(i), nn.getY(i), nn.getZ(i)));
      A.col.push(...cc);
      A.c.push(...C);
      A.m.push(...M);
      A.l.push(...Lv);
    }
  };
  // (a piece's frame: the pyramid's, model units → the world)
  const frame = (q) => {
    const c = Math.cos(q.ry),
      sn = Math.sin(q.ry);
    return {
      p: (x, y, z) => [q.x + (x * c + z * sn) * q.s, -6 + y * q.sy, q.z + (-x * sn + z * c) * q.s],
      n: (x, y, z) => {
        _v.set(x / q.s, y / q.sy, z / q.s).normalize();
        return [_v.x * c + _v.z * sn, _v.y, -_v.x * sn + _v.z * c];
      },
    };
  };
  // (a ring broken into `n` arcs, horizontal, radius R, a tube of t; tilted `tilt` about x. Its arcs' ends are capped by nodes)
  const arcs = (R, t, n, gap, tilt, flatY = 0.55) => {
    const out = [],
      nodes = [];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2,
        arc = ((Math.PI * 2) / n) * (1 - gap),
        tg = new TorusGeometry(R, t, 4, Math.max(4, Math.round(arc * 10)), arc);
      tg.scale(1, 1, flatY);
      tg.rotateX(Math.PI / 2);
      tg.rotateY(-a0);
      if (tilt) tg.rotateX(tilt);
      out.push(tg);
      for (const e of [a0, a0 + arc]) {
        const nd = new OctahedronGeometry(t * 1.9);
        nd.translate(Math.cos(e) * R, 0, Math.sin(e) * R);
        if (tilt) nd.rotateX(tilt);
        nodes.push(nd);
      }
    }
    return { out, nodes };
  };
  const shard = (h, w) => {
    const o = new OctahedronGeometry(1);
    o.scale(w, h, w * 0.7);
    return o;
  };
  for (const q of pyres) {
    const sp = SPECS[q.name],
      X = frame(q),
      Y = tierY(sp),
      TOP = Y[sp.W.length],
      top = sp.W[sp.W.length - 1] - sp.BAT,
      C = [q.x, 0, q.z],
      ph = (q.x * 0.013 + q.z * 0.007) % 6.283,
      wy = (y) => -6 + y * q.sy; // (a model height in the world)
    if (sp.crown === 'crucible') {
      // the capstone, bobbing slowly in the field, turning slower still; its underside lit by the crucible
      const cap = new CylinderGeometry(0, 18 * S2, 44, 4, 1);
      cap.rotateY(Q);
      cap.translate(0, TOP + 124, 0);
      push(L, cap, obs, X, C, [0.05, ph, 3 * q.sy, 0]);
      const under = new CylinderGeometry(17 * S2, 0, 7, 4, 1);
      under.rotateY(Q);
      under.translate(0, TOP + 98.4, 0);
      push(Gl, under, hot, X, C, [0.05, ph, 3 * q.sy, 0]);
      // a lit band round its waist
      const band = new CylinderGeometry(14.2 * S2, 14.6 * S2, 1.6, 4, 1, true);
      band.rotateY(Q);
      band.translate(0, TOP + 112, 0);
      push(Gl, band, lava, X, C, [0.05, ph, 3 * q.sy, 0]);
      // the field: three broken rings turning against each other between the horns' tips and the capstone
      [
        [26, TOP + 64, 0.22],
        [22, TOP + 77, -0.3],
        [18, TOP + 90, 0.4],
      ].forEach(([R, y, w], k) => {
        const { out, nodes } = arcs(R, 0.9, 6, 0.28, 0);
        for (const a of out) push(Gl, a.translate(0, y, 0), k === 1 ? lava : hot, X, C, [w, ph + k, 0, 0]);
        for (const a of nodes) push(Gl, a.translate(0, y, 0), hot, X, C, [w, ph + k, 0, 0]);
      });
      // seven shards orbiting the crown, each a little higher or lower, a lit tip under each
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2,
          R = 82 + (k % 3) * 9,
          y = TOP + 36 + ((k * 37) % 5) * 9,
          h = 13 + (k % 3) * 4,
          sh = shard(h, 4.2);
        sh.rotateZ(0.25);
        sh.translate(Math.cos(a) * R, y, Math.sin(a) * R);
        push(L, sh, obs, X, C, [0.035, ph, 2.4 * q.sy, 0]);
        const tip = new OctahedronGeometry(1.8);
        tip.translate(Math.cos(a) * R + Math.sin(0.25) * h, y - h * Math.cos(0.25) - 0.5, Math.sin(a) * R);
        push(Gl, tip, hot, X, C, [0.035, ph, 2.4 * q.sy, 0]);
      }
      // the conduit (crucible to capstone) and the beam (out of the apex into the sky)
      const [bx, , bz] = X.p(0, 0, 0);
      beams.push({ x: bx, z: bz, y0: wy(TOP + 9.4), y1: wy(TOP + 99), w: 7 * q.s, i: 3.2 });
      beams.push({ x: bx, z: bz, y0: wy(TOP + 146), y1: wy(TOP + 146) + 3200, w: 15 * q.s, i: 3.0 });
      // craft riding the beam up, a light each, fading out high
      for (let k = 0; k < 5; k++) {
        const o = new OctahedronGeometry(3.2 * q.s);
        const y0 = wy(TOP + 150);
        o.translate(bx, y0 + 700, bz);
        push(Gl, o, LAMP, { p: (x, y, z) => [x, y, z], n: (x, y, z) => [x, y, z] }, [bx, y0 + 700, bz], [0, k * 1.3, 0, 0.035], [0, 700, 0]);
      }
      // the harbour: craft lights wheeling round its foot at a few heights, each pair a craft
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2 + (k % 2) * 0.2,
          R = sp.W[0] + 40 + (k % 4) * 30,
          y = 8 + (k % 5) * 9,
          w = (k % 2 ? 1 : -1) * (0.018 + (k % 3) * 0.008);
        for (const d of [0, 5]) {
          const o = new OctahedronGeometry(3.4);
          o.translate(Math.cos(a + d / R) * R, y, Math.sin(a + d / R) * R);
          push(Gl, o, d ? lava : LAMP, X, C, [w, ph, 1.5 * q.sy, 0]);
        }
      }
    } else if (sp.crown === 'temple') {
      const { out, nodes } = arcs(top * 0.72, 1.3, 8, 0.25, 0);
      for (const a of out) push(Gl, a.translate(0, TOP + 66, 0), hot, X, C, [0.14, ph, 2 * q.sy, 0]);
      for (const a of nodes) push(Gl, a.translate(0, TOP + 66, 0), LAMP, X, C, [0.14, ph, 2 * q.sy, 0]);
    } else if (sp.crown === 'needle') {
      const ob = top * 0.55,
        oh = (TOP + 10) * 0.9,
        yb = TOP + oh + ob * 0.42;
      const pyd = new CylinderGeometry(0, ob * 0.6 * S2, ob * 1.1, 4, 1);
      pyd.rotateY(Q);
      pyd.translate(0, yb + ob * 0.55, 0);
      push(Gl, pyd, hot, X, C, [0.1, ph, 1.6 * q.sy, 0]);
      {
        const { out, nodes } = arcs(ob * 0.85, 0.7, 4, 0.3, 0);
        for (const a of out) push(Gl, a.translate(0, TOP + oh + ob * 0.2, 0), lava, X, C, [-0.3, ph, 0, 0]);
        for (const a of nodes) push(Gl, a.translate(0, TOP + oh + ob * 0.2, 0), LAMP, X, C, [-0.3, ph, 0, 0]);
      }
      // the gyre: a broad ring tilted, turning, so it seems to wobble round the obelisk
      {
        const { out, nodes } = arcs(ob * 3.6, 1.7, 5, 0.16, 0.45, 0.8);
        for (const a of out) push(L, a.translate(0, TOP + oh * 0.55, 0), iron, X, C, [0.12, ph, 0, 0]);
        for (const a of nodes) push(Gl, a.translate(0, TOP + oh * 0.55, 0), LAMP, X, C, [0.12, ph, 0, 0]);
      }
    } else if (sp.crown === 'ring') {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2,
          R = top * 0.58,
          y = TOP + 78 + (k % 2) * 8,
          sh = shard(10 + (k % 3) * 3, 3.4);
        sh.translate(Math.cos(a) * R, y, Math.sin(a) * R);
        push(L, sh, obs, X, C, [0.07, ph, 2 * q.sy, 0]);
        const tip = new OctahedronGeometry(1.6);
        tip.translate(Math.cos(a) * R, y - 11 - (k % 3) * 3, Math.sin(a) * R);
        push(Gl, tip, hot, X, C, [0.07, ph, 2 * q.sy, 0]);
      }
      const [bx, , bz] = X.p(0, 0, 0);
      beams.push({ x: bx, z: bz, y0: wy(TOP + 4.5), y1: wy(TOP + 4.5) + 1300, w: 8 * q.s, i: 1.8 });
    }
  }
  // shuttles plying the causeway, both ways, a pair of lights each, hovering over the deck
  if (way) {
    const dx = (way.b[0] - way.a[0]) / 2,
      dz = (way.b[1] - way.a[1]) / 2,
      mx = way.a[0] + dx,
      mz = way.a[1] + dz,
      len = Math.hypot(dx, dz),
      px = -dz / len,
      pz = dx / len,
      I = { p: (x, y, z) => [x, y, z], n: (x, y, z) => [x, y, z] };
    for (let k = 0; k < 16; k++) {
      const dir = k % 2 ? 1 : -1,
        lat = dir * 24;
      for (const d of [0, 1]) {
        const o = new OctahedronGeometry(3.4);
        const cx = mx + px * lat - (dx / len) * d * 9 * dir,
          cz = mz + pz * lat - (dz / len) * d * 9 * dir;
        o.translate(cx, way.y + 10, cz);
        push(Gl, o, d ? lava : LAMP, I, [cx, way.y + 10, cz], [0, (k / 16) * 6.283, 0, 0.012], [dx * dir, 0, dz * dir]);
      }
    }
  }
  const group = new Group();
  group.name = 'pyramid machinery';
  const mk = (A, mat) => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(A.pos), 3));
    geo.setAttribute('normal', new BufferAttribute(new Float32Array(A.nor), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(A.col), 3));
    geo.setAttribute('aC', new BufferAttribute(new Float32Array(A.c), 3));
    geo.setAttribute('aM', new BufferAttribute(new Float32Array(A.m), 4));
    geo.setAttribute('aL', new BufferAttribute(new Float32Array(A.l), 3));
    const m = new Mesh(geo, mat);
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  // (a piece that is carried along aL grows out of nothing at the start and shrinks to nothing at the end, about its own middle
  //  aC: the lights are opaque, so fading their colour would leave a black speck)
  const MOVE = `attribute vec3 aC; attribute vec4 aM; attribute vec3 aL; uniform float uTime;
    vec2 turnXZ(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
    float turnA(){ return aM.x * uTime + aM.y * step(1e-6, abs(aM.x)); }`;
  const POS = `#include <begin_vertex>
    if (aM.w > 0.0) {
      float sw = fract(uTime * aM.w + aM.y * 0.159);
      transformed = aC + (transformed - aC) * smoothstep(0.0, 0.08, sw) * (1.0 - smoothstep(0.9, 1.0, sw)) + aL * (sw * 2.0 - 1.0);
    } else {
      transformed.xz = aC.xz + turnXZ(transformed.xz - aC.xz, turnA());
      transformed.y += aM.z * sin(uTime * 0.55 + aM.y);
    }`;
  const hook = (mat, key, lit) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = MOVE + '\n' + sh.vertexShader.replace('#include <begin_vertex>', POS);
      if (lit)
        sh.vertexShader = sh.vertexShader.replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n objectNormal.xz = turnXZ(objectNormal.xz, turnA());',
        );
    };
    mat.customProgramCacheKey = () => key;
  };
  if (L.pos.length) {
    const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 });
    hook(mat, 'pyrmach-lit', true);
    mk(L, mat).name = 'pyramid machinery (solid)';
  }
  if (Gl.pos.length) {
    const mat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    hook(mat, 'pyrmach-glow', false);
    mk(Gl, mat).name = 'pyramid machinery (lights)';
  }
  if (beams.length) {
    // THE BEAMS: each a ribbon turned to the camera about its own upright axis; across it a hot core in a soft sheath, up it
    // fading into the sky, slow pulses climbing it. Light added, never a solid.
    const pos = [],
      uv = [],
      bw = [],
      idx = [];
    beams.forEach((b, k) => {
      const o = pos.length / 3;
      for (const [u, t] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(b.x, b.y0 + (b.y1 - b.y0) * t, b.z);
        uv.push(u, t);
        bw.push(b.w, b.i, k * 1.7, b.y1 - b.y0);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('aU', new BufferAttribute(new Float32Array(uv), 2));
    geo.setAttribute('aB', new BufferAttribute(new Float32Array(bw), 4));
    geo.setIndex(idx);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime, uHot: { value: new Vector3(...hot) }, uLava: { value: new Vector3(...lava) } },
      vertexShader: `attribute vec2 aU; attribute vec4 aB; varying vec2 vU; varying vec3 vB; varying float vD;
        void main(){
          vec3 toC = cameraPosition - position; toC.y = 0.0;
          vec3 r = normalize(vec3(toC.z, 0.0, -toC.x) + 1e-5); // (so the ribbon is wound to face the camera)
          vec3 p = position + r * aU.x * aB.x;
          vU = aU; vB = vec3(aB.y, aB.z, aB.w); vD = length(cameraPosition - p);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `precision highp float; uniform float uTime; uniform vec3 uHot, uLava; varying vec2 vU; varying vec3 vB; varying float vD;
        void main(){
          float u = vU.x, t = vU.y;
          float core = exp(-u * u * 22.0), sheath = exp(-u * u * 3.5) * 0.28;
          float along = smoothstep(0.0, 0.015, t) * pow(max(1.0 - t, 0.0), 1.7);
          float climb = 0.78 + 0.22 * sin(t * vB.z * 0.02 - uTime * 2.2 + vB.y);
          float fog = exp(-pow(vD * 0.00009, 2.0));
          vec3 c = mix(uLava * 0.6, uHot, core);
          gl_FragColor = vec4(c * (core + sheath) * along * climb * vB.x * fog, 1.0); }`,
    });
    const m = new Mesh(geo, mat);
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    m.renderOrder = 5;
    m.name = 'pyramid beams';
    group.add(m);
  }
  return group;
}
