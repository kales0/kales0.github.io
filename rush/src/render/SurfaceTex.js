// THE GRAIN OF THINGS: one small stack of tiling textures, made here when the game starts, and the few lines of shader that
// lay them on every prop. See world/Surface.js for why, and for which surface is which.
//
// Each layer of the stack is one surface, 256 x 256, four numbers a texel:
//   R  how light or dark the surface is here (0.5: as painted)      G  how rough (0.5: as the material says)
//   B  how high (the light is bent by the slope of this: seams, mortar, grain, pits are all really there to the sun)
//   A  how much bare metal shows (plate only: rubbed edges of panels and the heads of rivets)
// They are laid on by the direction a face looks in the prop's OWN space (so a prop that is drawn a thousand times, turned
// and scaled each time, has its grain turn with it and stay the size of the real thing), three samples a pixel.
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType } from 'three';
import { SURF, SURF_COUNT, DECAL_COUNT } from '../world/Surface.js';
import { DECAL_U, D_DEPTH, D_METAL, DECAL_N } from './DecalTex.js';

const N = 256;
// (metres one repeat covers; how deep its relief is, in metres; how strongly it lightens and darkens; roughness and metal it adds)
//            paint  metal  iron  concr  wood  mason  rock  cloth  foliage plaster snow  thatch ground
//                                                                                                   hull  grass
const TILE = [3.0, 4.0, 3.0, 5.0, 2.4, 3.2, 11.0, 1.2, 5.0, 6.0, 6.0, 2.0, 7.0, 2.4, 8.0, 3.4],
  DEPTH = [0.003, 0.012, 0.012, 0.008, 0.012, 0.035, 0.3, 0.004, 0.14, 0.012, 0.06, 0.035, 0.07, 0.06, 0.012, 0.05],
  TONE = [0.1, 0.2, 0.34, 0.24, 0.3, 0.32, 0.3, 0.12, 0.36, 0.18, 0.15, 0.32, 0.3, 0.3, 0.62, 0.5],
  ROUGH = [0.0, -0.22, 0.06, 0.1, 0.02, 0.1, 0.12, 0.12, 0.1, 0.1, -0.1, 0.14, 0.1, 0.02, -0.16, 0.12],
  METAL = [0.0, 0.5, 0.25, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.5, 0.0];
// (the land's slow variation, in the fourth channel of the grass layer: one repeat every MACRO metres, laid turned off the
//  grid, so no line of it runs along the land's rows)
const MACRO = 41.0;

// ── noise that tiles ──
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const sm = (t) => t * t * (3 - 2 * t);
/** value noise on a lattice of fx by fy cells that wraps: u, v in 0..1 */
const vn = (u, v, fx, fy, s) => {
  const x = u * fx,
    y = v * fy,
    x0 = Math.floor(x),
    y0 = Math.floor(y),
    tx = sm(x - x0),
    ty = sm(y - y0),
    a = hash(((x0 % fx) + fx) % fx, ((y0 % fy) + fy) % fy, s),
    b = hash((((x0 + 1) % fx) + fx) % fx, ((y0 % fy) + fy) % fy, s),
    c = hash(((x0 % fx) + fx) % fx, (((y0 + 1) % fy) + fy) % fy, s),
    d = hash((((x0 + 1) % fx) + fx) % fx, (((y0 + 1) % fy) + fy) % fy, s);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
};
const fbm = (u, v, f, oct, s) => {
  let t = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < oct; i++) {
    t += vn(u, v, f << i, f << i, s + i * 17) * a;
    n += a;
    a *= 0.5;
  }
  return t / n;
};
const ridged = (u, v, f, oct, s) => {
  let t = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < oct; i++) {
    const r = 1 - Math.abs(vn(u, v, f << i, f << i, s + i * 31) * 2 - 1);
    t += r * r * a;
    n += a;
    a *= 0.5;
  }
  return t / n;
};
const fr = (x) => x - Math.floor(x),
  cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x),
  ss = (a, b, x) => sm(cl((x - a) / (b - a))),
  /** distance to the nearest line of a grid of n lines a tile, 0..0.5 of a cell */
  seam = (x, n) => {
    const f = fr(x * n);
    return Math.min(f, 1 - f);
  };

// ── the surfaces: each gives [tone, rough, height, bare] in 0..1 for a point of its tile ──
const MAKE = {
  paint: (u, v) => {
    const n = fbm(u, v, 8, 4, 1),
      streak = vn(u, v, 40, 3, 5);
    return [
      0.5 + (n - 0.5) * 0.5 - (streak > 0.7 ? (streak - 0.7) * 0.5 : 0),
      0.5 + (fbm(u, v, 16, 3, 9) - 0.5) * 0.6,
      0.5 + (fbm(u, v, 32, 2, 3) - 0.5) * 0.5,
      0,
    ];
  },
  metal: (u, v) => {
    // plate in panels two to a tile each way, a seam between them, a rivet every eighth of a tile along each seam
    const du = seam(u, 2) / 2,
      dv = seam(v, 2) / 2,
      d = Math.min(du, dv),
      groove = 1 - ss(0.0, 0.006, d),
      ru = Math.hypot(du - 0.02, seam(v, 16) / 16),
      rv = Math.hypot(dv - 0.02, seam(u, 16) / 16),
      rivet = 1 - ss(0.004, 0.008, Math.min(ru, rv)),
      brush = vn(u, v, 6, 128, 2),
      blot = fbm(u, v, 4, 4, 7),
      panel = hash(Math.floor(u * 2), Math.floor(v * 2), 4),
      grime = Math.exp(-d * 70) * 0.5 + (blot > 0.6 ? (blot - 0.6) * 0.8 : 0),
      wear = ss(0.012, 0.004, d) * 0.0 + rivet * 0.7 + ss(0.72, 0.9, vn(u, v, 48, 48, 12)) * 0.3;
    return [
      0.5 + (panel - 0.5) * 0.22 + (brush - 0.5) * 0.14 - grime * 0.55 + rivet * 0.25,
      0.5 + (brush - 0.5) * 0.5 + grime * 0.5,
      0.5 - groove * 0.45 + rivet * 0.4 + (brush - 0.5) * 0.04,
      cl(wear),
    ];
  },
  // A SHIP'S PLATING (the owner, of Starfall's freighter: "finer details in the texturing, panel lines, small vents, little
  // details, subtle faded alien lettering, greys on greys on greys with some white .. dark lines"). Eight courses of plate to
  // a tile, each cut into panels of uneven length; some courses run two deep; every seam a dark line with fasteners along
  // it and bare metal rubbed along its edge; panels differ in tone, a few nearly white, a few dark; here and there a small
  // vent of slats, an inspection cover with its four screws, and a line of the fleet's figures stencilled on, half worn off.
  hull: (u, v) => {
    const R = 4, // (THE OWNER: "too busy .. I imagined much larger panels and spaced lines, you fit like 4x the panel density": courses 2 m deep now, panels 1 to 4 m long; the small things stay small)
      C = 8,
      row = Math.floor(v * R),
      fv = fr(v * R),
      col = Math.floor(u * C),
      fu = fr(u * C),
      has = (c, r, s, k) => hash(((c % C) + C) % C, ((r % R) + R) % R, s) > k;
    // which seams this cell has: a vertical one on its left and right, a horizontal one under and over it
    const L = has(col, row, 61, 0.52),
      Rt = has(col + 1, row, 61, 0.52),
      Bm = has(col >> 1, row, 62, 0.22),
      Tp = has(col >> 1, row + 1, 62, 0.22);
    let d = 1;
    if (L) d = Math.min(d, fu / C);
    if (Rt) d = Math.min(d, (1 - fu) / C);
    if (Bm) d = Math.min(d, fv / R);
    if (Tp) d = Math.min(d, (1 - fv) / R);
    // (THE OWNER: "angled lines and diagonal and diamond lines look more futuristic than just rectangles or straight lines".
    //  The tile is sixteen blocks; in a quarter of them the plate is cut in DIAMONDS, seams at 45 degrees both ways; in a
    //  third a single family of diagonal seams crosses the courses, so the panels there are trapezia and chevrons; the rest
    //  keep their straight courses.)
    const blk = hash(Math.floor(u * 2), Math.floor(v * 2), 80),
      dA = (seam(u + v, 2) / 2) * 0.7071,
      dB = (seam(u - v + 1, 2) / 2) * 0.7071,
      edge4 = Math.min(seam(u, 2), seam(v, 2)) / 2;
    let diamond = -1;
    if (blk > 0.7) {
      d = Math.min(dA, dB, edge4);
      diamond = hash(Math.floor((u + v) * 2), Math.floor((u - v + 1) * 2), 81);
    } else if (blk < 0.3) d = Math.min(d, blk < 0.15 ? dA : dB);
    const groove = 1 - ss(0.0004, 0.0026, d), // (the owner: "thinner, you made them too thick, and too dark": one texel, three centimetres)
      lip = ss(0.014, 0.005, d) * (1 - groove);
    // the panel this point lies in (near enough: the cell at the left end of its run of cells)
    let c0 = col;
    for (let k = 0; k < 6 && !has(c0, row, 61, 0.52); k++) c0--;
    const pid = diamond >= 0 ? diamond : hash(((c0 % C) + C) % C, row + (blk < 0.3 ? Math.floor((blk < 0.15 ? u + v : u - v + 1) * 2) * 3 : 0), 63),
      tone = (pid - 0.5) * 0.13 + (pid > 0.93 ? 0.17 : 0) - (pid < 0.1 ? 0.15 : 0); // (greys on greys: panels differ a little, a few are pale, a few dark; the LINES carry the pattern)
    // fasteners along the seams
    const fs = Math.hypot(Math.min(L ? fu / C : 1, Rt ? (1 - fu) / C : 1) - 0.006, seam(v, 64) / 64),
      ft = Math.hypot(Math.min(Bm ? fv / R : 1, Tp ? (1 - fv) / R : 1) - 0.006, seam(u, 64) / 64),
      rivet = 1 - ss(0.0016, 0.0034, Math.min(fs, ft));
    // a small vent in one cell in eleven: a frame, slats; an inspection cover in one in nine: a disc, four screws
    const kind = hash(col, row, 64),
      inx = Math.abs(fu - 0.5),
      iny = Math.abs(fv - 0.5);
    let vent = 0,
      frame = 0,
      cover = 0;
    if (kind > 0.86 && inx < 0.16 && iny < 0.14) {
      frame = inx > 0.135 || iny > 0.115 ? 1 : 0;
      vent = frame ? 0 : fr(fv * 20) < 0.55 ? 1 : 0;
    } else if (kind < 0.11) {
      const rr = Math.hypot(fu - 0.5, (fv - 0.5) * 2);
      cover = ss(0.16, 0.15, rr) - ss(0.135, 0.125, rr) + (1 - ss(0.012, 0.02, Math.hypot(Math.abs(fu - 0.5) - 0.085, Math.abs((fv - 0.5) * 2) - 0.085)));
    }
    // lettering: in three courses of the eight a line of five figures, each a spine crossed by one to three slanted bars and
    // a dot, as the fleet writes; worn by a slow noise
    let ink = 0;
    {
      const lr = hash(row, 3, 65);
      if (lr > 0.45) {
        const x0 = Math.floor(hash(row, 5, 66) * 10) / C,
          gh = 0.2 / R,
          gw = gh * 0.62,
          gx = (fr(u - x0 + 1) % 1) / gw,
          n = Math.floor(gx),
          y = (fv - 0.42) / 0.2;
        if (n >= 0 && n < 5 && y > 0 && y < 1) {
          const x = gx - n,
            seg = (ax, ay, bx, by) => {
              const px = x - ax,
                py = y - ay,
                dx = bx - ax,
                dy = by - ay,
                h = cl((px * dx + py * dy) / (dx * dx + dy * dy));
              return Math.hypot(px - dx * h, py - dy * h);
            };
          let dd = seg(0.36, 0.06, 0.36, 0.94);
          // (rings and arcs: "more circles in the lettering, and some curved lines too")
          const rk = hash(n, row, 76),
            rd = Math.hypot(x - 0.4, y - (rk > 0.5 ? 0.7 : 0.34));
          if (rk > 0.25) dd = Math.min(dd, Math.abs(rd - 0.2) + (rk > 0.7 && x < 0.4 ? 1 : 0));
          const nb = 1 + Math.floor(hash(n, row, 67) * 2);
          for (let b = 0; b < nb; b++) {
            const yy = 0.2 + hash(n * 7 + b, row, 68) * 0.6,
              sl = (hash(n * 3 + b, row, 69) - 0.5) * 0.3;
            dd = Math.min(dd, seg(0.1, yy - sl, 0.72, yy + sl));
          }
          dd = Math.min(dd, Math.hypot(x - 0.82, y - (hash(n, row, 70) > 0.5 ? 0.12 : 0.86)) + 0.02);
          ink = (1 - ss(0.05, 0.085, dd)) * ss(0.32, 0.62, fbm(u, v, 24, 3, 71));
        }
      }
    }
    const brush = vn(u, v, 10, 160, 72),
      blot = fbm(u, v, 5, 4, 73),
      streak = ss(0.62, 0.9, vn(u, v, 96, 6, 74)) * ss(0.45, 0.7, blot),
      grime = Math.exp(-d * 400) * 0.12 + (blot > 0.62 ? (blot - 0.62) * 0.7 : 0);
    return [
      0.5 + tone + (brush - 0.5) * 0.07 - groove * 0.3 - grime * 0.3 - streak * 0.12 - vent * 0.42 + frame * 0.1 + cover * 0.1 + rivet * 0.12 - ink * 0.26,
      0.5 + (pid - 0.5) * 0.3 + grime * 0.4 + vent * 0.3 - lip * 0.2,
      0.5 - groove * 0.3 - vent * 0.3 + frame * 0.2 + rivet * 0.3 + cover * 0.12,
      cl(lip * (0.35 + 0.65 * ss(0.4, 0.7, fbm(u, v, 40, 2, 75))) + rivet * 0.6 + frame * 0.4),
    ];
  },
  iron: (u, v) => {
    const rust = ss(0.42, 0.68, fbm(u, v, 5, 5, 21)),
      pit = fbm(u, v, 48, 2, 22),
      flake = ss(0.55, 0.6, fbm(u, v, 12, 3, 23));
    return [0.5 + (rust - 0.5) * 0.5 + (pit - 0.5) * 0.3 - flake * 0.2, 0.55 + rust * 0.4, 0.5 + (pit - 0.5) * 0.6 - flake * 0.25 + rust * 0.1, 0];
  },
  concrete: (u, v) => {
    // board-marked: four lifts to a tile, a tie hole at the quarter points of each, pores, and the stains the rain leaves
    const lift = seam(v, 4) / 4,
      line = 1 - ss(0.0, 0.004, lift),
      hole = 1 - ss(0.006, 0.01, Math.hypot(seam(u + 0.125, 4) / 4, seam(v + 0.125, 4) / 4)),
      grain = fbm(u, v, 64, 2, 31),
      pore = ss(0.86, 0.9, vn(u, v, 96, 96, 32)),
      stain = ss(0.5, 0.9, vn(u, v, 24, 2, 33)) * ss(0.3, 0.7, fbm(u, v, 3, 3, 34)),
      blot = fbm(u, v, 3, 4, 35);
    return [
      0.5 + (blot - 0.5) * 0.5 + (grain - 0.5) * 0.25 - stain * 0.35 - pore * 0.3 - line * 0.2,
      0.6 + (grain - 0.5) * 0.4,
      0.5 + (grain - 0.5) * 0.25 - line * 0.35 - hole * 0.45 - pore * 0.3,
      0,
    ];
  },
  wood: (u, v) => {
    // eight boards to a tile, running along u; each its own tone, with a butt joint somewhere along it and its own grain
    const b = Math.floor(v * 8),
      t = fr(v * 8),
      gap = 1 - ss(0.0, 0.07, Math.min(t, 1 - t)),
      tone = hash(b, 0, 41),
      ju = fr(u + hash(b, 1, 42)),
      joint = 1 - ss(0.0, 0.004, Math.min(ju, 1 - ju)),
      g1 = vn(fr(u + tone), v, 5, 192, 43 + b),
      g2 = vn(fr(u + tone * 3), v, 24, 96, 44),
      kx = fr(u + hash(b, 2, 45)) - 0.5,
      knot = Math.exp(-(kx * kx * 900 + (t - 0.5) * (t - 0.5) * 14)) * (hash(b, 3, 46) > 0.55 ? 1 : 0);
    return [
      0.5 + (tone - 0.5) * 0.5 + (g1 - 0.5) * 0.35 + (g2 - 0.5) * 0.1 - knot * 0.5 - (gap + joint) * 0.5,
      0.55 + (g1 - 0.5) * 0.3,
      0.55 + (g1 - 0.5) * 0.3 - (gap + joint) * 0.5 - knot * 0.1,
      0,
    ];
  },
  masonry: (u, v) => {
    // eight courses to a tile, four blocks to a course, every other course moved half a block; mortar set back
    const c = Math.floor(v * 8),
      uu = fr(u + (c % 2) * 0.125),
      b = Math.floor(uu * 4),
      tx = fr(uu * 4),
      ty = fr(v * 8),
      d = Math.min(Math.min(tx, 1 - tx) / 2, Math.min(ty, 1 - ty)),
      mortar = 1 - ss(0.03, 0.09, d),
      tone = hash(b, c, 51),
      face = fbm(u, v, 24, 3, 52),
      chip = ss(0.62, 0.8, fbm(u, v, 10, 3, 53)) * (1 - ss(0.1, 0.3, d));
    return [
      0.5 + (tone - 0.5) * 0.55 + (face - 0.5) * 0.3 - mortar * 0.35 - chip * 0.2,
      0.6 + (face - 0.5) * 0.3 + mortar * 0.2,
      0.62 + (tone - 0.5) * 0.12 + (face - 0.5) * 0.2 - mortar * 0.55 - chip * 0.3,
      0,
    ];
  },
  rock: (u, v) => {
    const r = ridged(u, v, 3, 5, 61),
      w = fbm(u, v, 4, 3, 62),
      strata = 0.5 + 0.5 * Math.sin((v + (w - 0.5) * 0.25) * 6.2832 * 7),
      crack = 1 - ss(0.0, 0.02, Math.abs(fbm(u, v, 6, 3, 63) - 0.5));
    return [0.5 + (r - 0.45) * 0.6 + (strata - 0.5) * 0.16 - crack * 0.3, 0.6 + (w - 0.5) * 0.4, 0.2 + r * 0.7 + (strata - 0.5) * 0.06 - crack * 0.2, 0];
  },
  cloth: (u, v) => {
    const wu = 0.5 + 0.5 * Math.sin(u * 6.2832 * 64),
      wv = 0.5 + 0.5 * Math.sin(v * 6.2832 * 64),
      weave = wu * (1 - wv) + wv * (1 - wu),
      fold = fbm(u, v, 3, 3, 71);
    return [0.5 + (weave - 0.5) * 0.3 + (fold - 0.5) * 0.4, 0.6 + (weave - 0.5) * 0.3, 0.5 + (weave - 0.5) * 0.5 + (fold - 0.5) * 0.3, 0];
  },
  foliage: (u, v) => {
    // leaves in clumps: bright where a clump faces out, dark in the gaps between them
    const clump = fbm(u, v, 6, 3, 81),
      leaf = fbm(u, v, 28, 2, 82),
      gapd = ss(0.36, 0.5, clump),
      h = gapd * (0.55 + leaf * 0.45);
    return [0.26 + h * 0.62 + (leaf - 0.5) * 0.2, 0.6 + (leaf - 0.5) * 0.3, h, 0];
  },
  plaster: (u, v) => {
    const trowel = fbm(u, v, 5, 4, 91),
      fine = fbm(u, v, 40, 2, 92),
      crack = 1 - ss(0.0, 0.006, Math.abs(fbm(u, v, 4, 4, 93) - 0.5)),
      stain = ss(0.55, 0.95, vn(u, v, 18, 2, 94)) * ss(0.35, 0.65, fbm(u, v, 3, 2, 95)),
      patch = ss(0.66, 0.7, fbm(u, v, 3, 3, 96));
    return [
      0.5 + (trowel - 0.5) * 0.45 + (fine - 0.5) * 0.12 - crack * 0.35 - stain * 0.3 - patch * 0.14,
      0.6 + (fine - 0.5) * 0.4,
      0.5 + (trowel - 0.5) * 0.4 + (fine - 0.5) * 0.15 - crack * 0.45 - patch * 0.2,
      0,
    ];
  },
  snow: (u, v) => {
    // snow the wind has worked: long low ridges lying across it, a crust that breaks into plates between them, the grain of
    // the surface, and the glint of single crystals
    const drift = fbm(u, v, 3, 4, 101),
      ridge = ridged(u + (drift - 0.5) * 0.3, v, 2, 3, 104),
      rip = vn(u + drift * 0.4, v, 6, 40, 105),
      crust = fbm(u, v, 40, 2, 102),
      glint = ss(0.9, 0.96, vn(u, v, 128, 128, 103));
    return [
      0.5 + (drift - 0.5) * 0.5 + (rip - 0.5) * 0.3 + (ridge - 0.4) * 0.3 + glint * 0.4,
      0.5 - glint * 0.5 + (crust - 0.5) * 0.3,
      0.3 + (drift - 0.5) * 0.4 + rip * 0.3 + ridge * 0.25 + (crust - 0.5) * 0.08,
      0,
    ];
  },
  ground: (u, v) => {
    // the ground itself, whatever colour the land gives it: lumps and hollows, grit, and stones lying in it
    const n = fbm(u, v, 5, 5, 121),
      grit = fbm(u, v, 48, 2, 122),
      st = vn(u, v, 36, 36, 123),
      stone = ss(0.7, 0.8, st) * ss(0.3, 0.6, fbm(u, v, 4, 2, 124)),
      patch = ss(0.45, 0.62, fbm(u, v, 3, 3, 125));
    return [
      0.5 + (n - 0.5) * 0.6 + (grit - 0.5) * 0.3 + stone * 0.25 - patch * 0.18,
      0.6 + (grit - 0.5) * 0.4 - stone * 0.2,
      0.35 + n * 0.35 + (grit - 0.5) * 0.12 + stone * 0.3,
      0,
    ];
  },
  grass: (u, v) => {
    // grass seen from above and from the seat: clumps with darker gaps between them, the speckle of blades (some dry and pale),
    // a little bare soil in the gaps. The fourth channel is not the grass: it is the land's slow variation (see MACRO), a
    // smooth noise of four octaves the land's shader reads at a scale twelve times larger.
    const clump = fbm(u, v, 10, 3, 141),
      tuft = vn(u, v, 48, 48, 142),
      blade = vn(u, v, 128, 128, 143),
      blade2 = vn(u + 0.37, v, 96, 160, 144),
      dry = ss(0.78, 0.92, vn(u, v, 128, 96, 145)),
      gap = ss(0.42, 0.25, clump * 0.6 + tuft * 0.4),
      macro = fbm(u, v, 3, 4, 146);
    return [
      0.5 + (clump - 0.5) * 0.45 + (tuft - 0.5) * 0.25 + (blade - 0.5) * 0.3 + (blade2 - 0.5) * 0.2 + dry * 0.28 - gap * 0.3,
      0.62 + (blade - 0.5) * 0.3 + gap * 0.15,
      0.3 + clump * 0.3 + tuft * 0.2 + blade * 0.2 - gap * 0.2,
      macro,
    ];
  },
  tile: (u, v) => {
    // roof tiles: eight courses to a repeat, each tile a barrel, each course lapped over the one below it and moved half a tile
    const c = Math.floor(v * 8),
      t = fr(v * 8),
      uu = fr(u + (c % 2) * 0.0625),
      b = Math.floor(uu * 8),
      tx = fr(uu * 8),
      barrel = Math.sin(tx * Math.PI),
      lip = 1 - ss(0.0, 0.1, t),
      joint = 1 - ss(0.0, 0.06, Math.min(tx, 1 - tx)),
      tone = hash(b, c, 131),
      moss = ss(0.6, 0.8, fbm(u, v, 5, 3, 132)) * (1 - barrel * 0.6);
    return [
      0.5 + (tone - 0.5) * 0.6 + (fbm(u, v, 32, 2, 133) - 0.5) * 0.2 - lip * 0.45 - joint * 0.3 - moss * 0.2,
      0.55 + moss * 0.3,
      0.25 + t * 0.4 + barrel * 0.3 - joint * 0.2,
      0,
    ];
  },
  thatch: (u, v) => {
    const strand = vn(u, v, 160, 5, 111),
      layer = fr(v * 4),
      lip = ss(0.0, 0.12, layer),
      blot = fbm(u, v, 5, 3, 112);
    return [0.5 + (strand - 0.5) * 0.55 + (blot - 0.5) * 0.3 - (1 - lip) * 0.4, 0.7, 0.3 + strand * 0.4 + layer * 0.3, 0];
  },
};

let TEX = null;
/** The stack, made once (a third of a second of arithmetic: World asks for it while the first circuit is being built). */
export function surfaceTexture() {
  if (TEX) return TEX;
  const data = new Uint8Array(N * N * 4 * SURF_COUNT);
  for (const name in SURF) {
    const L = SURF[name],
      f = MAKE[name] || MAKE.paint;
    let o = L * N * N * 4;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const t = f((x + 0.5) / N, (y + 0.5) / N);
        data[o++] = cl(t[0]) * 255;
        data[o++] = cl(t[1]) * 255;
        data[o++] = cl(t[2]) * 255;
        data[o++] = cl(t[3]) * 255;
      }
  }
  TEX = new DataArrayTexture(data, N, N, SURF_COUNT);
  TEX.format = RGBAFormat;
  TEX.type = UnsignedByteType;
  TEX.wrapS = TEX.wrapT = RepeatWrapping;
  TEX.minFilter = LinearMipmapLinearFilter;
  TEX.magFilter = LinearFilter;
  TEX.generateMipmaps = true;
  TEX.anisotropy = 4;
  TEX.needsUpdate = true;
  return TEX;
}

const arr = (a) => `float[${SURF_COUNT}](${a.map((x) => x.toFixed(4)).join(', ')})`;
const U = { uSurf: { value: null }, uSurfGain: { value: 1 } };
/** How strongly the grain shows (1: as made; 0: flat colour, as it was). */
export const setSurfaceGain = (k) => (U.uSurfGain.value = k);
// RELIEF IS THE DEAR HALF. The grain's tone, roughness and metal come from one look at the texture; its relief (the light
// bent by the slope of the surface) takes two more looks and a bend of the normal for every pixel of every lit thing. The
// lowest quality goes without the relief: a third of the looks. (`surfaceKey` is part of each such material's program key.)
let RELIEF = true;
export const setSurfaceRelief = (on) => (RELIEF = !!on);
export const surfaceKey = () => (RELIEF ? '' : ':flat');

// ── DECALS (world/Geo.js `decal`, the sheet in render/DecalTex.js): the lines every material that draws props carries ──
// A vertex is a decal when aDecal.w is 0. Every geometry without decals has no aDecal at all, and an attribute a geometry does
// not have is read as its constant value, whose w is 1 whatever else has been set there (three.js only ever sets two or three
// of its numbers): so nothing that exists is a decal, and a geometry without decals costs no memory at all.
const darr = (a) => `float[${DECAL_COUNT}](${a.map((x) => x.toFixed(4)).join(', ')})`;
const DECAL_VS_HEAD = `attribute vec4 aDecal;\nvarying vec4 vDecal;\nuniform vec2 uDecalPull;\nuniform float uDecalOff;`;
// NEVER FIGHTING THE FACE IT LIES ON. A decal's vertex is drawn pulled toward the eye along its own line of sight (so it does
// not move on the screen) by 4 mm and a part of its distance that suits the depth buffer (render/DecalTex.js `setDecalDepth`):
// with the old 24-bit buffer (near 0.6 m, far 90 km: a step of depth is about d * d / 10 million metres, ten centimetres at 1 km)
// four steps, 0.4 m at 1 km and 3.6 m at 3 km; with the REVERSED float buffer 2 cm a kilometre. At 2 m either is 4 mm on top of
// its 2 cm lift: a rail 5 cm in front still hides it. Only gl_Position: its lighting, fog and shadow are those of where it lies.
// (Which way round the buffer is does not matter here: the vertex really is moved nearer, and the projection does the rest.)
const DECAL_PULL = `
      if (aDecal.w < 0.5 && uDecalOff > 0.5) gl_Position = vec4(4.0, 4.0, 4.0, 1.0); // (the review tools' switch: no decal drawn)
      else if (aDecal.w < 0.5) {
        float dd = max(length(mvPosition.xyz), 1e-3);
        float pull = min(dd * 0.25, 0.004 + dd * (uDecalPull.x + dd * uDecalPull.y));
        gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - pull / dd), 1.0);
      }`;
const DECAL_FS_HEAD = `
      uniform highp sampler2DArray uDecal;
      uniform float uDecalMS;
      varying vec4 vDecal;
      const float D_DEPTH[${DECAL_COUNT}] = ${darr(D_DEPTH)};
      const float D_METAL[${DECAL_COUNT}] = ${darr(D_METAL)};
      vec4 gDec; float gDecal;`;
// The cell's texel, and CUT-OUT: where coverage is under a half the fragment is not drawn (the batch stays opaque). On a
// multisampled picture (alpha-to-coverage on the material) the edge is smoothed over the samples, and once a texel is under
// about a third of a pixel the coverage is the cell's mean there (its mipmap), so a far stencil or lattice is a fine tint and
// never sparkles. Without multisampling the cut is at a half of that same coverage.
const DECAL_SAMPLE = `
        vec2 dUV = vDecal.xy, dUx = dFdx(dUV), dUy = dFdy(dUV);
        gDecal = vDecal.w < 0.5 ? 1.0 : 0.0;
        if (gDecal > 0.5) {
          gDec = textureGrad(uDecal, vec3(dUV, vDecal.z), dUx, dUy);
          float tx = max(length(dUx), length(dUy)) * ${DECAL_N.toFixed(1)};
          float cv = gDec.a;
          float a = mix(clamp((cv - 0.5) / max(fwidth(cv), 1e-3) + 0.5, 0.0, 1.0), cv, smoothstep(1.4, 3.0, tx));
          #ifdef ALPHA_TO_COVERAGE
            if (uDecalMS > 0.5) {
              if (a < 0.02) discard;
              diffuseColor.a *= a;
            } else if (a < 0.5) discard;
          #else
            if (a < 0.5) discard;
          #endif
        }`;

// ── THE LAND'S GRAIN (the owner, 14 December, of the land on every circuit: "hills and area read as weirdly geometric with very
// visible triangles either from how we modeled the ground or how we are handling our shading"). The land used to take the
// props' way: each FACE laid the grain in its own two directions and chose ground or rock by its own slope, so the grain broke at
// every edge of the 12 m grid and a slope near 37 degrees was ground and rock a triangle at a time. Now nothing here is taken from
// the face:
//  - the ground's grain lies flat, seen from above (one projection for the whole land: no seam anywhere); rock's on all three
//    planes, each by how much the land faces it (strata level on every face);
//  - which it is, ground, grass or rock, is a WEIGHT worked out at every pixel from the land's smooth normal and its slow
//    variation, not from the triangle: rock comes in from 37 degrees to 54, a little earlier or later from place to place (the
//    colour by the corner had it from 29 to 46, but measured over 24 m, so a bank of a few metres never came to it);
//  - the colour too, where the land says what it is made of (`aLandA`, `aLandB`: Terrain.js `parts`): its soil colour and its
//    rock colour are blended by that same weight, and the rock's strata (a band every 28 m of height) are drawn at the pixel,
//    so neither follows the grid;
//  - grass where the land is green (its own fine grain: clumps, blades, gaps), soil elsewhere and in bare patches;
//  - and a slow variation 41 m a repeat over all of it, laid turned off the grid, strongest from 15 m to 120 m off, where the
//    near grain has gone to its average and the land would otherwise be one tone a triangle.
// Looks: 1 (the slow variation) + 3 a layer with relief (1 without), the layers looked at only where they have weight: on
// open grass 4, on rock facing one way 4, where two meet up to 10.
// land = [flat layer, steep layer, lightness above which the flat layer holds on any slope (snow) or 0, grass layer or -1]
const LAND_FS_HEAD = () => `
      varying vec4 vLandA;
      varying vec4 vLandB;
      vec4 landLook(vec2 uv, vec2 ux, vec2 uy, int L, float w, inout vec4 acc, inout vec2 d, inout float tone) {
        float t = 1.0 / S_TILE[L];
        uv *= t; ux *= t; uy *= t;
        vec4 s = textureGrad(uSurf, vec3(uv, float(L)), ux, uy);
        ${
          RELIEF
            ? `d += vec2(textureGrad(uSurf, vec3(uv + ux, float(L)), ux, uy).b - s.b, textureGrad(uSurf, vec3(uv + uy, float(L)), ux, uy).b - s.b) * S_DEPTH[L] * w;`
            : ''
        }
        tone += (s.r * 2.0 - 1.0) * S_TONE[L] * w;
        acc += s * w;
        return s;
      }`;
const landGrain = (land) => {
  const F = land[0] | 0,
    R = land[1] | 0,
    thr = +land[2] || 0,
    G = land[3] === undefined ? -1 : land[3] | 0;
  return `
      {
        vec3 q = vSurfP, qx = dFdx(q), qy = dFdy(q);
        float snl = length(vSurfN);
        vec3 sn = snl > 1e-4 ? vSurfN / snl : vec3(0.0, 1.0, 0.0);
        float dist = length(vViewPosition);
        // (the slow variation: x is its smooth noise, y a second, rougher one from the grass's own clumps at that scale)
        const mat2 MR = mat2(0.8, -0.6, 0.6, 0.8);
        vec2 mq = MR * q.xz * ${(1 / MACRO).toFixed(6)}, mx = MR * qx.xz * ${(1 / MACRO).toFixed(6)}, my = MR * qy.xz * ${(1 / MACRO).toFixed(6)};
        vec4 mS = textureGrad(uSurf, vec3(mq, ${SURF.grass.toFixed(1)}), mx, my);
        float mac = mS.a, mac2 = mS.r;
        float up = abs(sn.y), tn = sqrt(max(1.0 - up * up, 0.0)) / max(up, 0.05);
        bool parts = vLandB.a > 1.5;
        vec3 col = diffuseColor.rgb;
        float wR;
        if (parts) {
          wR = smoothstep(0.75, 1.35, tn + (mac - 0.5) * 0.5);
          float n = vLandA.a, band = 0.78 + 0.15 * sin(q.y * 0.22 + n * 5.0) + (n - 0.5) * 0.3;
          col = diffuse * mix(vLandA.rgb, vLandB.rgb * band, wR);
        } else wR = smoothstep(0.75, 1.2, tn + (mac - 0.5) * 0.3);
        ${thr ? `wR *= 1.0 - smoothstep(${(thr - 0.06).toFixed(3)}, ${(thr + 0.06).toFixed(3)}, dot(col, vec3(0.3333)));` : ''}
        float wG = 0.0, bare = 0.0;
        ${
          G >= 0
            ? `wG = smoothstep(0.012, 0.05, col.g - max(col.r, col.b)) * (1.0 - wR);
        bare = smoothstep(0.6, 0.78, mac2) * smoothstep(0.35, 0.6, mac);
        // (bare patches: the green turned toward the soil it grows in)
        // (earth, not the green greyed: a warm brown, darker where the slow variation is low, as damp soil is; mixed in fully at
        //  a patch's heart so it does not read as olive. The owner, 16 December: the patches were "not reading as soil")
        float lum = dot(col, vec3(0.3, 0.59, 0.11));
        vec3 dirt = lum * mix(vec3(0.95, 0.58, 0.3), vec3(1.3, 0.86, 0.46), mac);
        col = mix(col, dirt, wG * bare * 0.9);
        wG *= 1.0 - bare * 0.8;`
            : ''
        }
        float wF = max(0.0, 1.0 - wR - wG);
        vec4 acc = vec4(0.0); vec2 d = vec2(0.0); float tone = 0.0, ws = 0.0;
        if (wF > 0.02) { landLook(q.xz, qx.xz, qy.xz, ${F}, wF, acc, d, tone); ws += wF; }
        ${
          G >= 0
            ? `if (wG > 0.02) {
          vec4 gs = landLook(q.xz, qx.xz, qy.xz, ${G}, wG, acc, d, tone); ws += wG;
          // (grass is not one green: the pale blades are straw, and from patch to patch over tens of metres it is yellower or
          //  bluer, by the slow variation)
          float m = clamp((mac - 0.3) / 0.4, 0.0, 1.0);
          col *= mix(vec3(1.0), mix(vec3(0.86, 1.0, 1.1), vec3(1.2, 1.04, 0.62), m), wG);
          col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(1.2, 1.15, 0.72), wG * smoothstep(0.66, 0.9, gs.r) * 0.35);
        }`
            : ''
        }
        if (wR > 0.02) {
          // (rock on all three planes, each as much as the land faces it: a fourth power of the normal, so a face takes one
          //  plane except where it turns)
          vec3 t3 = sn * sn; t3 *= t3; t3 /= max(t3.x + t3.y + t3.z, 1e-6);
          if (t3.x > 0.02) { landLook(q.zy, qx.zy, qy.zy, ${R}, wR * t3.x, acc, d, tone); ws += wR * t3.x; }
          if (t3.z > 0.02) { landLook(q.xy, qx.xy, qy.xy, ${R}, wR * t3.z, acc, d, tone); ws += wR * t3.z; }
          if (t3.y > 0.02) { landLook(q.xz, qx.xz, qy.xz, ${R}, wR * t3.y, acc, d, tone); ws += wR * t3.y; }
        }
        ws = max(ws, 1e-4);
        gSurf = acc / ws;
        gSurfL = wR > 0.5 ? ${R.toFixed(1)} : ${G >= 0 ? `wG > wF ? ${G.toFixed(1)} : ` : ''}${F.toFixed(1)};
        ${
          RELIEF
            ? `float px = max(length(dFdx(vViewPosition)), 1e-5), py = max(length(dFdy(vViewPosition)), 1e-5);
        gSurfD = clamp(d / ws / vec2(px, py), -1.6, 1.6) * (1.0 - smoothstep(90.0, 260.0, -vViewPosition.z)) * uSurfGain;`
            : 'gSurfD = vec2(0.0);'
        }
        // (snow takes a third of it: on snow the slow variation read as dirt)
        float slow = ((mac - 0.5) * 0.55 + (mac2 - 0.5) * 0.25) * (1.0 - wF * ${F === SURF.snow ? '0.65' : '0.0'});
        diffuseColor.rgb = col * (1.0 + (tone / ws) * uSurfGain) * (1.0 + slow * (0.45 + 0.55 * smoothstep(15.0, 120.0, dist)) * uSurfGain);
      }`;
};

/**
 * Put the grain into a lit material's shader (a MeshStandardMaterial with vertex colours whose geometry has `aSurf`).
 * Called from the material's onBeforeCompile; a material that has been through here must say so in its program key.
 */
export function applySurface(sh, land = null) {
  U.uSurf.value = surfaceTexture();
  sh.uniforms.uSurf = U.uSurf;
  sh.uniforms.uSurfGain = U.uSurfGain;
  sh.vertexShader = sh.vertexShader
    .replace(
      '#include <common>',
      `#include <common>\n${land ? 'attribute vec4 aLandA;\nattribute vec4 aLandB;\nvarying vec4 vLandA;\nvarying vec4 vLandB;' : 'attribute float aSurf;\n' + DECAL_VS_HEAD}\nvarying float vSurf;\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        vec3 sk = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        #ifdef USE_INSTANCING
          sk *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vSurf = ${land ? '0.0' : 'aSurf'};
        vSurfP = position * sk;
        vSurfN = normal;
        ${land ? 'vLandA = aLandA;\n        vLandB = aLandB;' : 'vDecal = aDecal;'}
      }`,
    )
    .replace('#include <project_vertex>', '#include <project_vertex>' + (land ? '' : DECAL_PULL));
  if (!land) {
    sh.uniforms.uDecal = DECAL_U.uDecal;
    sh.uniforms.uDecalMS = DECAL_U.uDecalMS;
    sh.uniforms.uDecalPull = DECAL_U.uDecalPull;
    sh.uniforms.uDecalOff = DECAL_U.uDecalOff;
  }
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform highp sampler2DArray uSurf;
      uniform float uSurfGain;
      varying float vSurf;
      varying vec3 vSurfP;
      varying vec3 vSurfN;
      const float S_TILE[${SURF_COUNT}] = ${arr(TILE)};
      const float S_DEPTH[${SURF_COUNT}] = ${arr(DEPTH)};
      const float S_TONE[${SURF_COUNT}] = ${arr(TONE)};
      const float S_ROUGH[${SURF_COUNT}] = ${arr(ROUGH)};
      const float S_METAL[${SURF_COUNT}] = ${arr(METAL)};
      vec4 gSurf; float gSurfL; vec2 gSurfD;${land ? LAND_FS_HEAD() : DECAL_FS_HEAD}`,
    )
    .replace(
      '#include <color_fragment>',
      land
        ? '#include <color_fragment>\n' + landGrain(land)
        : `#include <color_fragment>
      {
        // THE GRAIN LIES THE SAME WAY ON EVERY FACE, whichever way the face looks (the owner, of a roof whose tiles ran
        // across on one side and up and down on the next: "ensure you are texturing smart"). Each face is given its own
        // two directions: vd straight up the face (the way water would run off it, backwards) and ud level across
        // it. Courses of tile, of brick, of board then lie level on every wall and every pitch of every roof, whatever
        // it is turned to. The face's own slope is taken from the face itself, not from the smoothed normals of the model.
        vec3 q = vSurfP, qx = dFdx(q), qy = dFdy(q);
        vec3 fn = cross(qx, qy);
        float fl = length(fn);
        fn = fl > 1e-14 ? fn / fl : vec3(0.0, 1.0, 0.0);
        vec3 vd = vec3(0.0, 1.0, 0.0) - fn * fn.y;
        float vl = length(vd);
        vd = vl > 0.12 ? vd / vl : vec3(0.0, 0.0, 1.0);
        vec3 ud = normalize(cross(vd, fn));
        ${land ? `int L = (abs(fn.y) > 0.8${land[2] ? ` || dot(diffuseColor.rgb, vec3(0.3333)) > ${(+land[2]).toFixed(3)}` : ''}) ? ${land[0]} : ${land[1]};` : `int L = int(vSurf + 0.5);`}
        gSurfL = float(L);
        float tile = 1.0 / S_TILE[L];
        vec2 uv = vec2(dot(q, ud), dot(q, vd)) * tile,
          ux = vec2(dot(qx, ud), dot(qx, vd)) * tile,
          uy = vec2(dot(qy, ud), dot(qy, vd)) * tile;
        gSurf = textureGrad(uSurf, vec3(uv, gSurfL), ux, uy);
        ${
          RELIEF
            ? `// the slope of the relief, in metres a metre: two more samples, a pixel along and a pixel up
        float hx = textureGrad(uSurf, vec3(uv + ux, gSurfL), ux, uy).b, hy = textureGrad(uSurf, vec3(uv + uy, gSurfL), ux, uy).b;
        float px = max(length(dFdx(vViewPosition)), 1e-5), py = max(length(dFdy(vViewPosition)), 1e-5);
        float fade = 1.0 - smoothstep(90.0, 260.0, -vViewPosition.z);
        gSurfD = clamp(vec2(hx - gSurf.b, hy - gSurf.b) * S_DEPTH[L] / vec2(px, py), -1.6, 1.6) * fade * uSurfGain;`
            : 'gSurfD = vec2(0.0);'
        }
        ${
          land
            ? 'diffuseColor.rgb *= 1.0 + (gSurf.r * 2.0 - 1.0) * S_TONE[L] * uSurfGain;'
            : `${DECAL_SAMPLE}
        if (gDecal > 0.5) {
          // (a decal is lit as the face it lies on, by its own normal, bent by its own relief; the grain of the surface stack
          //  is not under it: its own cell gives tone, roughness and relief)
          ${
            RELIEF
              ? `float dh = gDec.b, dhx = textureGrad(uDecal, vec3(dUV + dUx, vDecal.z), dUx, dUy).b, dhy = textureGrad(uDecal, vec3(dUV + dUy, vDecal.z), dUx, dUy).b;
          gSurfD = clamp(vec2(dhx - dh, dhy - dh) * D_DEPTH[int(vDecal.z + 0.5)] / max(vec2(length(dUx), length(dUy)), vec2(1e-6)), -1.6, 1.6) * fade;`
              : 'gSurfD = vec2(0.0);'
          }
          diffuseColor.rgb *= gDec.r * 2.0;
        } else diffuseColor.rgb *= 1.0 + (gSurf.r * 2.0 - 1.0) * S_TONE[L] * uSurfGain;`
        }
      }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = ${land ? '' : 'gDecal > 0.5 ? clamp(gDec.g, 0.08, 1.0) : '}clamp(roughnessFactor + (S_ROUGH[int(gSurfL)] + (gSurf.g - 0.5) * 0.5) * uSurfGain, 0.08, 1.0);
      // FAR THINGS DO NOT GLINT (the owner, of the convoy's ships a kilometre off: "still seeing that rapid flickering on these
      // distant ships .. seems to have something to do with the shiny highlights on the crates"). A polished face a long way
      // off is a pixel or less; when it catches the sun it is many times brighter than white for one frame and not the next,
      // as it or the camera moves, and four samples a pixel cannot average that. So the further off a surface is, the
      // rougher it is drawn: nothing changes within 120 m; from 700 m on nothing is glossier than 0.72, which spreads the
      // highlight wide and dim. (Close to, every surface is as shiny as it was.)
      roughnessFactor = max(roughnessFactor, 0.72 * smoothstep(120.0, 700.0, length(vViewPosition)));`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      metalnessFactor = ${land ? '' : 'gDecal > 0.5 ? clamp(metalnessFactor + D_METAL[int(vDecal.z + 0.5)] * smoothstep(0.62, 0.3, gDec.g), 0.0, 1.0) : '}clamp(metalnessFactor + S_METAL[int(gSurfL)] * (0.55 + 0.45 * gSurf.a) * uSurfGain, 0.0, 1.0);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      !RELIEF
        ? '#include <normal_fragment_maps>'
        : `#include <normal_fragment_maps>
      {
        // (the light is bent by the slope: three.js's own way of doing it for a height map, with our slope)
        vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        vec3 grad = sign(det) * (gSurfD.x * r1 + gSurfD.y * r2);
        normal = normalize(abs(det) * normal - grad);
      }`,
    );
}

/**
 * DECALS ON A LIT MATERIAL THAT HAS NO GRAIN (round 16: render/Ice.js; Frostbite's ice palace had to model its windows as
 * geometry for want of it). The decal parts of `applySurface` alone: the attribute and the pull toward the eye, the sheet, the
 * cut-out, the cell's tone, roughness, metal and relief. Call it from the material's hook AFTER the material's own changes to
 * `color_fragment`, so the decal is sampled first and those changes can be left out under it (`gDecal > 0.5`: a decal). A
 * material that has been through here must say so in its program key.
 */
export function applyDecals(sh) {
  sh.uniforms.uDecal = DECAL_U.uDecal;
  sh.uniforms.uDecalMS = DECAL_U.uDecalMS;
  sh.uniforms.uDecalPull = DECAL_U.uDecalPull;
  sh.uniforms.uDecalOff = DECAL_U.uDecalOff;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\n${DECAL_VS_HEAD}`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n      vDecal = aDecal;')
    .replace('#include <project_vertex>', '#include <project_vertex>' + DECAL_PULL);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>${DECAL_FS_HEAD}\n      vec2 gDecD;`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      {${DECAL_SAMPLE}
        gDecD = vec2(0.0);
        if (gDecal > 0.5) {
          ${
            RELIEF
              ? `float dh = gDec.b, dhx = textureGrad(uDecal, vec3(dUV + dUx, vDecal.z), dUx, dUy).b, dhy = textureGrad(uDecal, vec3(dUV + dUy, vDecal.z), dUx, dUy).b;
          gDecD = clamp(vec2(dhx - dh, dhy - dh) * D_DEPTH[int(vDecal.z + 0.5)] / max(vec2(length(dUx), length(dUy)), vec2(1e-6)), -1.6, 1.6) * (1.0 - smoothstep(90.0, 260.0, -vViewPosition.z));`
              : ''
          }
          diffuseColor.rgb *= gDec.r * 2.0;
        }
      }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      if (gDecal > 0.5) roughnessFactor = max(clamp(gDec.g, 0.08, 1.0), 0.72 * smoothstep(120.0, 700.0, length(vViewPosition)));`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      if (gDecal > 0.5) metalnessFactor = clamp(metalnessFactor + D_METAL[int(vDecal.z + 0.5)] * smoothstep(0.62, 0.3, gDec.g), 0.0, 1.0);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      !RELIEF
        ? '#include <normal_fragment_maps>'
        : `#include <normal_fragment_maps>
      if (gDecal > 0.5) {
        vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (gDecD.x * r1 + gDecD.y * r2));
      }`,
    );
}

/**
 * LIT WINDOWS ARE NOT ALL ALIKE. In the unlit material that draws everything that gives light: a pane the prop's builder
 * marked as a window (world/Geo.js, `windowOf`) is given, by its own number and by where its building stands, a light of
 * its own: most are lit, some bright and some low, one in seven is dark, and a few are the cold light of a screen.
 */
export function applyWindows(sh) {
  sh.uniforms.uDecal = DECAL_U.uDecal;
  sh.uniforms.uDecalMS = DECAL_U.uDecalMS;
  sh.uniforms.uDecalPull = DECAL_U.uDecalPull;
  sh.uniforms.uDecalOff = DECAL_U.uDecalOff;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\nattribute float aSurf;\nvarying float vWin;\n${DECAL_VS_HEAD}`)
    .replace('#include <project_vertex>', '#include <project_vertex>' + DECAL_PULL)
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vDecal = aDecal;
      {
        float wp = 0.0;
        #ifdef USE_INSTANCING
          wp = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #endif
        vWin = aSurf < 1.5 ? -1.0 : fract((aSurf - 2.0) / 200.0 + wp);
      }`,
    );
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vWin;${DECAL_FS_HEAD}`).replace(
    '#include <color_fragment>',
    `#include <color_fragment>
      {${DECAL_SAMPLE}
        if (gDecal > 0.5) diffuseColor.rgb *= gDec.r * 2.0;
      }
      if (vWin >= 0.0) {
        float lit = vWin < 0.14 ? 0.05 : mix(0.4, 1.15, fract(vWin * 7.31));
        vec3 tint = mix(vec3(1.0, 0.88, 0.66), vec3(0.72, 0.95, 1.15), step(0.86, fract(vWin * 3.7)));
        diffuseColor.rgb *= lit * tint;
      }`,
  );
}
