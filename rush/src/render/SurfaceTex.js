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
import { SURF, SURF_COUNT } from '../world/Surface.js';

const N = 256;
// (metres one repeat covers; how deep its relief is, in metres; how strongly it lightens and darkens; roughness and metal it adds)
//            paint  metal  iron  concr  wood  mason  rock  cloth  foliage plaster snow  thatch ground
const TILE = [3.0, 4.0, 3.0, 5.0, 2.4, 3.2, 11.0, 1.2, 5.0, 6.0, 6.0, 2.0, 7.0, 2.4],
  DEPTH = [0.003, 0.012, 0.012, 0.008, 0.012, 0.035, 0.3, 0.004, 0.14, 0.012, 0.06, 0.035, 0.07, 0.06],
  TONE = [0.1, 0.2, 0.34, 0.24, 0.3, 0.32, 0.3, 0.12, 0.36, 0.18, 0.15, 0.32, 0.3, 0.3],
  ROUGH = [0.0, -0.22, 0.06, 0.1, 0.02, 0.1, 0.12, 0.12, 0.1, 0.1, -0.1, 0.14, 0.1, 0.02],
  METAL = [0.0, 0.5, 0.25, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];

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
      `#include <common>\n${land ? '' : 'attribute float aSurf;'}\nvarying float vSurf;\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;`,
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
      }`,
    );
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
      vec4 gSurf; float gSurfL; vec2 gSurfD;`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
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
        diffuseColor.rgb *= 1.0 + (gSurf.r * 2.0 - 1.0) * S_TONE[L] * uSurfGain;
      }`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (S_ROUGH[int(gSurfL)] + (gSurf.g - 0.5) * 0.5) * uSurfGain, 0.08, 1.0);`,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      metalnessFactor = clamp(metalnessFactor + S_METAL[int(gSurfL)] * (0.55 + 0.45 * gSurf.a) * uSurfGain, 0.0, 1.0);`,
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
 * LIT WINDOWS ARE NOT ALL ALIKE. In the unlit material that draws everything that gives light: a pane the prop's builder
 * marked as a window (world/Geo.js, `windowOf`) is given, by its own number and by where its building stands, a light of
 * its own: most are lit, some bright and some low, one in seven is dark, and a few are the cold light of a screen.
 */
export function applyWindows(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aSurf;\nvarying float vWin;`).replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
      {
        float wp = 0.0;
        #ifdef USE_INSTANCING
          wp = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #endif
        vWin = aSurf < 1.5 ? -1.0 : fract((aSurf - 2.0) / 200.0 + wp);
      }`,
  );
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vWin;`).replace(
    '#include <color_fragment>',
    `#include <color_fragment>
      if (vWin >= 0.0) {
        float lit = vWin < 0.14 ? 0.05 : mix(0.4, 1.15, fract(vWin * 7.31));
        vec3 tint = mix(vec3(1.0, 0.88, 0.66), vec3(0.72, 0.95, 1.15), step(0.86, fract(vWin * 3.7)));
        diffuseColor.rgb *= lit * tint;
      }`,
  );
}
