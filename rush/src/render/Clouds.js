// CLOUDS THAT MOVE.
//
// The owner: "some of our maps use kinda large cumulus clouds in the sky .. they look grainy and not great, they don't move even
// a little and it is the same shapes for every map .. could we improve this with a cloud system somehow .. how do professional
// games handle this and keep good performance and get nice clouds? .. each planet needs its own cloud identity".
//
// WHAT THERE WAS. The sky is baked once into a cube (render/Sky.js), and the cumulus was in the bake: a hundred and sixty steps
// of a ray-march a pixel, jittered to hide the steps, which is the grain; and a bake cannot move, and every circuit baked the
// same weather with a different seed.
//
// HOW IT IS DONE ELSEWHERE, and what is done here. The big open-world games march a real volume every frame, through
// two blocks of noise (one for shape, one for lumps) and a map of the weather; they do it at a quarter of the screen and a
// sixteenth of the rays a frame, jittered, and carry the rest over from the frames before. That last part is a great deal of
// machinery, and it is there to hide the jitter. Here the same three ingredients are used, arranged so that NOTHING needs
// hiding and one pass in the sky's own shader is enough:
//
//   · THE BANKS: one 256² texture of four noises that tile (made once, when the sky is first built): the outline of the banks
//     (warped, a few to a side), heaps that fray their edges, a finer one, and a slow one that is the WEATHER, which swells
//     and thins them. Each is spread evenly over 0…1, so `cover: 0.4` IS four tenths of the sky;
//   · THE LUMPS: a 64³ block of billows that tiles every way (made once): what makes the side of a heap a cauliflower;
//   · the deck is a slab of air a couple of kilometres up, and a cloud in it is a heap: flat underneath (curling up at the
//     rim), wide at the base, and only as tall as it is broad, with the lumps pushing its surface out and eating it in;
//   · each ray climbs through the slab in steps (long ones in open sky) until it is in the soft edge of one, then CLOSES ON
//     THE PLACE IT WENT IN (three more looks) and counts its steps inside from there. Steps counted from fixed heights draw
//     those heights across every cloud as contour lines, which is what jitter is for; counted from the cloud's own surface
//     there is nothing to draw. Inside, it adds up how much cloud it meets (soft edges, sky showing through thin places);
//   · LIGHT, once, at the place it went in (every step further in is given the same: lit one by one, each step draws its own
//     outline inside the cloud): how far that place is under the top of its own heap (the underside is dark, the rim light);
//     one look towards the sun to see whether the rest of the heap stands in the way; less in the hollows between the lumps;
//     a floor under all of it, because light rattles about inside a cloud and its shade is never black; towards the sun the
//     lit parts glow (the silver lining); undersides take the light of whatever is below (a sea, a lava lake), flanks and
//     crowns the light of the sky; far ones melt into the sky behind;
//   · WIND: the whole deck drifts, the lumps drift another way and faster, and the weather drifts over both, so heaps swell
//     and thin as they go.
// Every look at a texture says how blurred it wants it (`lod`): inside a loop the card cannot work that out, and guessing
// wrong draws dots. COST: one look a step in open sky, two or three near a cloud, a handful inside; a ray stops when it can
// see no further; one look a ray where the weather says the sky is open; fewer steps at lower quality (Settings
// `cloudSlices`); and the sky is drawn after the world, so only the sky that can be seen is paid for.
// (Tried on the way and thrown out, so that nobody tries them again: a flat deck looked at twice: no volume; slices at fixed
// heights: stacked pancakes; a surface found and shaded hard: rocks; heaps whose height went by how much heap there was over
// how much sky was covered: jars.)
//
// EVERY SKY HAS ITS OWN (`CLOUD_KINDS`, named by the sky's preset in Sky.js): how much of the sky is covered, how big the
// heaps are, how high, how tall, how lumped, how streaked by the wind, how dark underneath, and which way it blows. A sky
// with `clouds: 0` (the aurora's) or `space` has none; a preset may carry a `cloud: {…}` of its own.
import {
  Data3DTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  RedFormat,
  UnsignedByteType,
  Vector3,
  Vector4,
} from 'three';

let TEX = null;
/** The four noises, tiling, in one texture. Made once. */
export function cloudNoise() {
  if (TEX) return TEX;
  const N = 256,
    data = new Uint8Array(N * N * 4),
    hash = (x, y, s) => {
      let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    // value noise that repeats every P cells
    vn = (u, v, P, s) => {
      const x = u * P,
        y = v * P,
        ix = Math.floor(x),
        iy = Math.floor(y);
      let fx = x - ix,
        fy = y - iy;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = hash(ix % P, iy % P, s),
        b = hash((ix + 1) % P, iy % P, s),
        c = hash(ix % P, (iy + 1) % P, s),
        d = hash((ix + 1) % P, (iy + 1) % P, s);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    },
    perlin = (u, v, P, s) => vn(u, v, P, s) * 0.5 + vn(u, v, P * 2, s + 1) * 0.25 + vn(u, v, P * 4, s + 2) * 0.15 + vn(u, v, P * 8, s + 3) * 0.1,
    // 1 at a cell's own point, 0 far from any: billows. Repeats every P cells.
    worley = (u, v, P, s) => {
      const x = u * P,
        y = v * P,
        ix = Math.floor(x),
        iy = Math.floor(y);
      let best = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const cx = (((ix + i) % P) + P) % P,
            cy = (((iy + j) % P) + P) % P,
            px = ix + i + hash(cx, cy, s),
            py = iy + j + hash(cx, cy, s + 7),
            d = (px - x) * (px - x) + (py - y) * (py - y);
          if (d < best) best = d;
        }
      const w = Math.max(0, 1 - best * 1.2); // (by the SQUARE of the distance: a heap's middle is round, not a point;
      return w * w * (3 - 2 * w); //  and eased out to nothing: where it stopped dead, a crease showed in the light on the cloud)
    },
    wfbm = (u, v, P, s) => worley(u, v, P, s) * 0.625 + worley(u, v, P * 2, s + 1) * 0.25 + worley(u, v, P * 4, s + 2) * 0.125,
    // heaps: each its own, pushed out of round (so no two have the same outline), with lesser heaps on their shoulders
    heaps = (u, v, P, s) => {
      const wu = u + 0.05 * (vn(u, v, 4, s + 31) + 0.5 * vn(u, v, 8, s + 32) - 0.75),
        wv = v + 0.05 * (vn(u, v, 4, s + 33) + 0.5 * vn(u, v, 8, s + 34) - 0.75),
        m = (x) => x - Math.floor(x);
      return worley(m(wu), m(wv), P, s) * 0.56 + worley(m(wu), m(wv), P * 2, s + 1) * 0.3 + worley(m(wu), m(wv), P * 4, s + 2) * 0.14;
    };
  // (13 December, round 13: the clouds were a field of separate puffs, one to a heap, in rows to the skyline, whatever the
  //  cell or the cover. A heap of the old texture was the cloud: at a low cover only the middle of each heap stood above
  //  the line, and each heap was a puff. Now the RED channel is the OUTLINE OF THE BANKS: broad, warped noise, a few banks
  //  to a side of the texture, so that what stands above the line is a few wide, irregular masses; the heaps (green) and
  //  the finer billows (blue) only fray their edges and lump their surfaces. The texture is laid over 50-odd km of sky.)
  const m1 = (x) => x - Math.floor(x);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i / N,
        v = j / N,
        // the banks: warped (no two alike, no round blobs), a few to a side, with their own lesser masses on them
        wu = m1(u + 0.09 * (vn(u, v, 3, 91) - 0.5) + 0.04 * (vn(u, v, 7, 92) - 0.5)),
        wv = m1(v + 0.09 * (vn(u, v, 3, 93) - 0.5) + 0.04 * (vn(u, v, 7, 94) - 0.5)),
        bank = perlin(wu, wv, 4, 11) * 0.55 + wfbm(wu, wv, 5, 23) * 0.45,
        k = (j * N + i) * 4;
      data[k] = Math.round(255 * Math.min(1, Math.max(0, bank))); // THE BANKS
      data[k + 1] = Math.round(255 * heaps(u, v, 10, 41)); // heaps on them: what frays an edge into lobes
      data[k + 2] = Math.round(255 * wfbm(u, v, 16, 59)); // and finer: what eats the edges
      data[k + 3] = Math.round(255 * Math.min(1, Math.max(0, (perlin(u, v, 2, 77) - 0.2) / 0.6))); // where the weather is
    }
  // each noise spread evenly over 0…1 (by rank), so that `cover: 0.4` IS four tenths of the sky, on every channel
  for (let c = 0; c < 4; c++) {
    const hist = new Uint32Array(256);
    for (let k = c; k < data.length; k += 4) hist[data[k]]++;
    const map = new Uint8Array(256);
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      map[v] = Math.round((255 * (acc + hist[v] * 0.5)) / (N * N));
      acc += hist[v];
    }
    for (let k = c; k < data.length; k += 4) data[k] = map[data[k]];
  }
  TEX = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
  TEX.wrapS = TEX.wrapT = RepeatWrapping;
  TEX.magFilter = LinearFilter;
  TEX.minFilter = LinearMipmapLinearFilter;
  TEX.generateMipmaps = true;
  TEX.needsUpdate = true;
  return TEX;
}

let TEX3 = null;
/**
 * The LUMPS: billows in all three directions (a block of noise that tiles every way), which is what makes the side of a heap
 * a cauliflower and not the side of a jar. 64³, one number each; made once.
 */
export function cloudLumps() {
  if (TEX3) return TEX3;
  const N = 64,
    data = new Uint8Array(N * N * N),
    hash = (x, y, z, s) => {
      let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(s, 2246822519)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    // the cells' own points, worked out once a size
    points = (P, s) => {
      const a = new Float32Array(P * P * P * 3);
      for (let z = 0, k = 0; z < P; z++)
        for (let y = 0; y < P; y++)
          for (let x = 0; x < P; x++, k += 3) ((a[k] = hash(x, y, z, s)), (a[k + 1] = hash(x, y, z, s + 5)), (a[k + 2] = hash(x, y, z, s + 9)));
      return a;
    },
    oct = [
      [4, points(4, 3), 0.6],
      [8, points(8, 17), 0.4],
    ];
  for (let z = 0, k = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, k++) {
        let v = 0;
        for (const [P, pts, w] of oct) {
          const fx = (x / N) * P,
            fy = (y / N) * P,
            fz = (z / N) * P,
            ix = Math.floor(fx),
            iy = Math.floor(fy),
            iz = Math.floor(fz);
          let best = 9;
          for (let c = -1; c <= 1; c++)
            for (let b = -1; b <= 1; b++)
              for (let a = -1; a <= 1; a++) {
                const q = ((((iz + c) % P) + P) % P) * P * P + ((((iy + b) % P) + P) % P) * P + ((((ix + a) % P) + P) % P),
                  dx = ix + a + pts[q * 3] - fx,
                  dy = iy + b + pts[q * 3 + 1] - fy,
                  dz = iz + c + pts[q * 3 + 2] - fz,
                  d = dx * dx + dy * dy + dz * dz;
                if (d < best) best = d;
              }
          const f = Math.max(0, 1 - best * 1.4);
          v += w * f * f * (3 - 2 * f); // (round in the middle and eased out at the rim, as the heaps are)
        }
        data[k] = Math.round(255 * Math.min(1, v * 1.25));
      }
  TEX3 = new Data3DTexture(data, N, N, N);
  TEX3.format = RedFormat;
  TEX3.type = UnsignedByteType;
  TEX3.wrapS = TEX3.wrapT = TEX3.wrapR = RepeatWrapping;
  TEX3.magFilter = LinearFilter;
  TEX3.minFilter = LinearMipmapLinearFilter;
  TEX3.generateMipmaps = true;
  TEX3.unpackAlignment = 1;
  TEX3.needsUpdate = true;
  return TEX3;
}

/**
 * A sky's clouds. Every number is a thing one can point at:
 *   cover   how much of the sky they fill, 0…1          cell    metres across the texture (four or five BANKS to a side)
 *   alt     metres up to their base                       thick   metres from base to the highest top
 *   tall    how much of that the heaps reach (0.3 a sheet … 1.1 towers)   dome   how round their tops are (1 cones … 2 domes)
 *   erode   how lumped the edges are                      dens    how solid (5 thin, sky showing through … 14 hard; 11 if not given)
 *   streak  1 round … 3 drawn out along the wind          soft    how wide the edge is (0.08 crisp, 0.3 hazy)
 *   belly   how dark the undersides are, and how much they take the light from below
 *   silver  how bright thin edges towards the sun are     wind    metres a second, east and south
 *   churn   how fast the shapes change as they drift      reach   metres at which they have faded into the sky
 */
// (The owner, 13 December: "larger wider clouds look better then tons of tiny clouds": every kind's `cell` is about 1.7 times
//  what it was; with the lower covers that the half-sky rule needs, small cells made a sky of scraps.)
// (Round 13: that did not change the look, because the size of a cloud was never the cell: it was the heap, and every heap
//  was one puff. The texture's red is now the outline of the banks, and `cell` is 44-60 km: a bank is 8-15 km across, its
//  edge frayed into lobes a few km across, its surface lumped at 1.2 km and finer (LUMP). Big banks swing the cover more
//  from hour to hour (one bank overhead, or a gap): tools/cloud-cover.mjs, 12 times over 4 h, means 17-34 %, max 33-50 %.)
export const CLOUD_KINDS = {
  // fair weather over a sea: white heaps, flat underneath, plenty of sky between
  golden: {
    cover: 0.19,
    cell: 52000,
    alt: 2400,
    thick: 1300,
    tall: 1,
    dome: 1.6,
    billow: 0.85,
    erode: 0.8,
    streak: 1,
    soft: 0.2,
    belly: 0.6,
    silver: 1.0,
    wind: [9, 4],
    churn: 1,
    reach: 46000,
  },
  // first light: long rolls of it, low, lit from the side
  dawn: {
    cover: 0.25,
    cell: 56000,
    alt: 2000,
    thick: 800,
    tall: 0.8,
    dome: 1.5,
    billow: 0.6,
    erode: 0.7,
    streak: 1.5,
    soft: 0.24,
    belly: 0.5,
    silver: 1.3,
    wind: [6, 7],
    churn: 0.8,
    reach: 50000,
  },
  // noon: small, bright, a great many
  noon: {
    cover: 0.157,
    cell: 44000,
    alt: 2500,
    thick: 1100,
    tall: 1,
    dome: 1.6,
    billow: 0.95,
    erode: 0.9,
    streak: 1,
    soft: 0.18,
    belly: 0.5,
    silver: 0.7,
    wind: [11, 2],
    churn: 1.1,
    reach: 52000,
  },
  // dusk: heavier, their undersides dark against the last of the light
  dusk: {
    cover: 0.215,
    cell: 54000,
    alt: 2400,
    thick: 1400,
    tall: 0.95,
    dome: 1.6,
    billow: 0.7,
    erode: 0.8,
    streak: 1.3,
    soft: 0.2,
    belly: 0.8,
    silver: 2.2,
    wind: [7, 6],
    churn: 0.9,
    reach: 44000,
  },
  // Cinder: ash. Once a lid of it from skyline to skyline; the owner wants at most half the sky filled, so it is fewer and
  // bigger masses of it, heavier and darker, streaked out down the wind, lit red from under, with the dark sky between
  ashfall: {
    cover: 0.11,
    cell: 56000,
    alt: 2800,
    thick: 1000,
    tall: 0.7,
    dome: 1.8,
    billow: 0.2,
    erode: 0.9,
    streak: 2.4,
    soft: 0.26,
    dens: 15,
    belly: 1.0,
    silver: 0.3,
    wind: [17, 3],
    churn: 1.4,
    reach: 36000,
  },
  // Halcyon: the morning after the rains. Towers of it, very white, very tall
  monsoon: {
    cover: 0.125,
    cell: 50000,
    alt: 3000,
    thick: 2600,
    tall: 1.05,
    dome: 1.3,
    billow: 1,
    erode: 1.0,
    streak: 1,
    soft: 0.18,
    belly: 0.5,
    silver: 1.2,
    wind: [13, -6],
    churn: 1.2,
    reach: 58000,
  },
  // the midnight sun: a mackerel sky, high and thin, pink underneath
  // (13 December: this was a mackerel sky, 0.4 cover in 9 km cells: "tons of tiny clouds" from horizon to horizon, which the owner
  //  had already said he does not want ("larger wider clouds look better"); now fewer, wider banks)
  midnightsun: {
    cover: 0.25,
    cell: 60000,
    alt: 4600,
    thick: 700,
    tall: 0.7,
    dome: 1.5,
    billow: 1,
    erode: 0.4,
    streak: 1.35,
    soft: 0.26,
    belly: 0.4,
    silver: 0.9,
    wind: [20, 8],
    churn: 0.7,
    reach: 70000,
  },
  // Kessra: what rises off a world of fire. Dark-bellied, the fire under them showing on them, their edges rose
  emberdusk: {
    cover: 0.195,
    cell: 54000,
    alt: 2500,
    thick: 1500,
    tall: 1,
    dome: 1.5,
    billow: 0.85,
    erode: 0.9,
    streak: 1.2,
    soft: 0.2,
    belly: 0.9,
    silver: 1.4,
    wind: [10, 5],
    churn: 1.1,
    reach: 44000,
  },
};
const NAMES = Object.keys(CLOUD_KINDS);

/** The uniforms the sky's display shader needs for them. */
export function cloudUniforms() {
  return {
    uCN: { value: cloudNoise() },
    uCL: { value: cloudLumps() },
    uCA: { value: new Vector4(0, 1, 2000, 1000) }, // cover, 1/cell, alt, thick
    uCB: { value: new Vector4(0, 0, 1, 0) }, // wind x, wind z, churn, a start time of its own
    uCC: { value: new Vector4(1, 0.9, 1, 0.1) }, // tall, erode, streak, soft
    uCD: { value: new Vector4(0, 0.6, 1, 46000) }, // on, belly, silver, reach
    uCE: { value: new Vector4(1.7, 5, 0.8, 12) }, // dome, how solid, billow, steps a ray (by quality)
    uCSun: { value: new Vector3() },
    uCTop: { value: new Vector3() },
    uCBot: { value: new Vector3() },
  };
}

/** Does this sky have a deck of its own (and so no cumulus in its bake)? `name`: the preset's key; `p`: the preset. */
export function cloudKind(name, p) {
  if (!p || p.clouds === 0 || p.space) return null;
  return p.cloud || CLOUD_KINDS[name] || CLOUD_KINDS.golden;
}

/** Set them for a sky. */
export function applyCloud(u, name, p) {
  const k = cloudKind(name, p);
  u.uCD.value.x = k ? 1 : 0;
  if (!k) return;
  u.uCA.value.set(k.cover + (p.cover || 0) * 0.4, 1 / k.cell, k.alt, k.thick);
  u.uCB.value.set(k.wind[0], k.wind[1], k.churn, 700 + 913 * Math.max(0, NAMES.indexOf(name))); // (no two skies start from the same weather)
  u.uCC.value.set(k.tall, k.erode, k.streak, k.soft);
  u.uCD.value.set(1, k.belly, k.silver, k.reach);
  u.uCE.value.set(k.dome, k.dens || 11, k.billow, u.uCE.value.w);
  u.uCSun.value.copy(p.cloudSun);
  u.uCTop.value.copy(p.ambTop);
  u.uCBot.value.copy(p.ambBot);
}

/**
 * The shader's part. `clouds(rd)` → the light of the clouds along rd (already weighted by how much of them there is) and
 * how much of the sky behind they hide. The caller: `col = col * (1.0 - c.a) + c.rgb`. Needs uSun, uTime, uPlanet, uPlanetR
 * (the planet whose face the weather never wholly hides: uPlanetR 0 for none).
 */
export const CLOUD_GLSL = /* glsl */ `
uniform sampler2D uCN;
uniform highp sampler3D uCL;
uniform vec4 uCA, uCB, uCC, uCD, uCE;
uniform vec3 uCSun, uCTop, uCBot;
// (every look at a texture here says how blurred it wants it, "lod": inside a loop the card cannot work that out for itself,
//  and where it guesses wrong it draws dots)
// how much heap there is over a place on the deck: 0 at its rim … 1 at its middle (below 0: open sky). cov: how much of the sky is cloud there
float cHeap(vec2 uv, float cov, float lod) {
  vec4 a = textureLod(uCN, uv, lod);
  // the outline of the banks (red), its edge frayed into lobes by the heaps (green) and eaten by the finer billows (blue):
  // "billow" is how frayed. (Once the heaps WERE the clouds: one puff to a heap, in rows to the skyline.)
  float base = a.r + ((a.g - 0.5) * 0.75 + (a.b - 0.5) * 0.45) * 0.2 * uCE.z;
  return (base - (1.0 - cov)) / 0.5;                                    // (NOT over cov: a thin scatter of cloud would be all steep-sided jars)
}
// the lumps are a size of their own, in metres (a block of them is LUMP m across), whatever the size of the banks
const float LUMP = 5000.0;
// how high a heap of that much stands, 0…1 of the slab
float cTop(float e) { return pow(clamp(e, 0.0, 1.0), 1.0 / uCE.x) * uCC.x; }
// and how much heap it takes to stand that high: the same curve the other way. (A small heap is a LOW one: were the curve
// steep at the rim, every scrap of cloud would stand as tall as the greatest, like a jar.)
float cNeed(float h) { return pow(min(h / uCC.x, 1.0), uCE.x); }
// how far inside a cloud a place is (more than 0: inside). h: 0 at the base … 1 at the top of the slab. e: the heap there; det: its lumps there
float cIn(vec2 uv, float h, float cov, vec3 churn, float lod, out float e, out float det) {
  e = cHeap(uv, cov, lod);
  // (and the underside is flat only in the middle: towards the rim it curls up)
  float d = e - cNeed(h) - max(0.12 - h, 0.0) * 2.2 * (1.0 - smoothstep(0.0, 0.45, e));
  det = 0.5;
  if (d > -(0.36 * uCC.y + uCC.w) && d < 0.9) {                          // (only where the lumps could make a difference)
    // LUMPS: billows as big up and down as they are across, pushing the surface out and eating it in. They are what makes
    // the side of a heap a cauliflower; less of them at the very base, which is flat. The finer ones only on near clouds.
    float lk = 1.0 / (uCA.y * LUMP), lodL = lod + log2(lk * 0.25);
    vec3 q = vec3(uv * lk, h * uCA.w / LUMP) + churn;
    float fine = 0.3 * clamp(2.6 - lodL, 0.0, 1.0);
    det = textureLod(uCL, q, lodL).r;
    if (fine > 0.0) det = mix(det, textureLod(uCL, q * 2.7 + 0.37, lodL + 1.4).r, fine);
    det = min(det, 0.85);
    d += (det - 0.42) * uCC.y * (0.42 + 0.4 * smoothstep(0.0, 0.3, h)) * (1.0 - smoothstep(0.3, 0.9, d));
  }
  return d;
}
// HOW MUCH OF WHAT IS BEYOND THE DECK (the planet or moon) a ray's clouds hide, set by clouds() beside what it returns. A far
// cloud melts into the sky (its haze), and what it returns is thinned with it: right for the air's colour, but a cloud is
// no less solid for being far off, and the moon behind it is still hidden. (Taken from the thinned opacity, a low moon
// shone through every far bank, as if in front of it.)
float clHide;
vec4 clouds(vec3 rd) {
  clHide = 0.0;
  // a shell, not a plane (a plane has no horizon: its clouds would crowd up to the skyline and stop)
  float ry = max(rd.y, 0.0);
  float k = 1.0 / (ry + 0.07 * (1.0 - ry) * (1.0 - ry));
  float tm = uTime + uCB.w;
  // along the wind and across it: a streaked sky is drawn out along it
  vec2 wd = normalize(uCB.xy + vec2(1e-3, 0.0)), wx = vec2(-wd.y, wd.x);
  mat2 W = mat2(wd.x / uCC.z, wx.x, wd.y / uCC.z, wx.y) * uCA.y;        // metres on the deck → the texture
  vec2 gp = rd.xz * k;
  vec2 uvA = W * (gp * uCA.z + uCB.xy * tm), uvB = W * (gp * uCA.w);     // the ray, base to top: uvA + uvB * h
  // how much of the texture a pixel covers out there (worked out here, before anything branches)
  float lod = log2(max(length(dFdx(uvA)), length(dFdy(uvA))) * 256.0 + 1e-6);
  if (uCD.x < 0.5 || rd.y < 0.012) return vec4(0.0);
  // the weather: where the banks are and where the sky is open. Once a ray; it drifts over the heaps, so they swell and thin
  vec2 bo = vec2(0.37, 0.11) + tm * 0.0004 * uCB.z;
  // AT MOST HALF THE SKY (the owner). Half of what one sees overhead is the deck within a few kilometres of the zenith,
  // and there the weather is one bank or one gap: a bank parked overhead filled four fifths of the sky. So the weather is
  // measured against itself blurred (as wide as the high sky): only what is finer than that makes banks and gaps, and the
  // broad swell of it is kept to a little. Whatever drifts overhead, the sky is about as covered as its own cover says.
  // (The same look a ray, a second time, more blurred: no other cost.)
  // (Round 13: the banks themselves are now in the texture's red, a few to a side; the weather only swells and thins them.)
  vec2 bu = (uvA + uvB * 0.5) * 0.5 + bo;
  float bank = textureLod(uCN, bu, lod - 1.0).a, bankW = textureLod(uCN, bu, max(lod - 1.0, 4.6)).a;
  float cov = uCA.x + (bank - bankW) * 0.25 + (bankW - 0.5) * 0.08;
  // THE PLANET IS NEVER WHOLLY HIDDEN, AND NEVER KEPT CLEAR (the owner: "don't try to fully avoid covering the planets
  // cause that will look unnatural, I just need at least 30% not covered when it is a very cloudy sky .. 100% uncovered when
  // the sky is otherwise full of clouds would be weird"). The weather crosses its face as it crosses the rest of the sky,
  // only thinner in a BROAD, RAGGED CLEAR PATCH of that part of the sky: some three of its radii and a fifth of a radian
  // across before it starts to fade, its outline bent by slow broad noise and drifting, the planet somewhere in it but not
  // pinned to the middle. Banks thin out as they drift into it, as weather does.
  // (Until 16 December the cut was a ring of rifts hugging the disc, gone by 1.6 radii: a hole the shape of the moon in
  // every bank, the banks seeming to bend round it. The owner, of Wake's moon: "am I crazy or does it look liek the clouds
  // are physically wrapping around the moon?" .. "and if some space is cut out near the moon, cut more beyond so it feel
  // normal, moon only looks bizarre".)
  // A MOON'S SKY CLOUDS OVER LESS: no cut. The cover falls off round it so gently and so wide (a bell some two of its patch
  // widths across) that the clouds simply form less there; every gap is the clouds' own edge, nothing has the patch's shape.
  // (A cut with a steep edge drew a clean hole in every bank crossing a moon, the shape of the cut, not of cloud: the owner,
  // 17 December: "the opening needs to look natual like part of the clouds, the clouds just need to generate less around
  // the thing, that cut away is so dumb". Before that, 16 December, a ring of rifts hugging the disc: "am I crazy or does it
  // look liek the clouds are physically wrapping around the moon?")
  if (uPlanetR > 1e-4) {
    float ca = dot(rd, uPlanet), S = 3.0 * asin(min(uPlanetR, 0.99)) + 0.2;          // S: the reach (radians)
    vec3 t1 = normalize(cross(uPlanet, vec3(0.0, 1.0, 0.02))), t2 = cross(uPlanet, t1);
    vec2 q = vec2(dot(rd, t1), dot(rd, t2)) / S;
    // (0.45 at the middle, a bell a little narrower than the reach: measured with tools/cloud-cover.mjs over 12 times of
    //  drift, the cover within 25 degrees of each planet stays near the rest of its sky's (the Deeps 21 % against 20 %, Wake
    //  14 against 26, Rapids 38 against 26; Solstice's sky is clearer there of itself, 17 % with no thinning) while the
    //  planet is seen 60 to 98 % of the time; at 0.6 and twice as wide, Wake's and Solstice's read as clear zones, 8 %)
    if (ca > 0.0) cov *= 1.0 - 0.45 * exp(-dot(q, q)) * smoothstep(0.0, 0.3, ca);
  }
  cov = clamp(cov, 0.0, 0.97);
  if (cov < 0.03) return vec4(0.0);
  vec3 churn = vec3(0.0023, -0.0016, 0.0011) * tm * uCB.z;
  // more steps the longer the slant
  float hMax = min(1.0, uCC.x);
  float n = clamp(floor(uCE.w * (0.5 + 0.45 * k)), 5.0, 36.0), dh = hMax / n;
  // (and in open sky, longer ones: the further from any cloud, the further it is safe to go)
  float far = 1.1 / (12.0 * length(uvB) + 1.2);
  float sig = uCE.y * dh * min(k, 4.0);                                 // how much one step of solid cloud hides
  // towards the sun, a look a step: is the rest of the heap in the way?
  vec2 sh = normalize(uSun.xz + vec2(1e-4, 0.0));
  float sl = uSun.y / max(length(uSun.xz), 0.05);                       // how steeply the sun's ray climbs
  vec2 s1 = W * (sh * uCA.w * 0.3);
  float rise = 0.3 * sl, high = clamp(uSun.y * 1.6, 0.25, 1.0);
  float glow = 1.0 + uCD.z * 1.6 * pow(max(dot(rd, uSun), 0.0), 6.0);   // the silver lining
  vec3 bot = uCBot * (0.4 + 0.6 * uCD.y);
  vec3 acc = vec3(0.0), cl = vec3(0.0);
  float T = 1.0, e, det, h = 0.0, hP = 0.0, dP = -1.0;
  bool inside = false;
  for (int i = 0; i < 44; i++) {
    if (h > hMax) break;
    float d = cIn(uvA + uvB * h, h, cov, churn, lod, e, det) + uCC.w;   // (more than 0: in its soft edge, or further in)
    if (d > 0.0) {
      if (!inside) {
        inside = true;
        if (i > 0) {
          // just gone in. Close on WHERE, and count the steps inside from there: steps counted from fixed heights would
          // draw those heights across every cloud, as contour lines
          float a0 = hP, b0 = h, da = dP, db = d;
          for (int j = 0; j < 3; j++) {
            float m = a0 + (b0 - a0) * da / (da - db), dm = cIn(uvA + uvB * m, m, cov, churn, lod, e, det) + uCC.w;
            if (dm > 0.0) { b0 = m; db = dm; } else { a0 = m; da = dm; }
          }
          h = a0 + (b0 - a0) * da / (da - db);
        }
        // LIGHT, once, at the place it went in: every step further into this cloud is given the same, so that the steps
        // cannot be told apart (lit one by one, each draws its own outline inside the cloud). All of it is smooth from
        // place to place.
        vec2 uv = uvA + uvB * h;
        float top = cTop(e), under = max(top - h, 0.0);
        float occ = smoothstep(-0.15, 0.4, cTop(cHeap(uv + s1, cov, lod)) - h - rise);
        // (the lumps as the LIGHT sees them: blurred. Taken sharp, the creases between the billows printed a honeycomb on
        //  the flat underside of every bank)
        float lkL = 1.0 / (uCA.y * LUMP);
        float detL = mix(0.5, textureLod(uCL, vec3(uv * lkL, h * uCA.w / LUMP) + churn, lod + log2(lkL * 0.25) + 2.2).r, 0.8);
        float tau = under * (1.2 + 2.6 * uCD.y) * high + occ * 2.3 + (1.0 - detL) * 0.8;
        float lit = max(exp(-tau), 0.3 * exp(-0.28 * tau));             // (the second: light that has rattled about inside)
        float crown = smoothstep(0.03, 0.6, h / uCC.x) * (1.0 - 0.45 * occ);
        cl = uCSun * lit * glow + mix(bot, uCTop, crown) * (0.75 + 0.35 * detL);
        cl *= 1.0 - 0.6 * uCD.y * smoothstep(0.06, 0.45, under);        // bellies
        if (i > 0) {
          h += 0.5 * dh;
          d = cIn(uvA + uvB * h, h, cov, churn, lod, e, det) + uCC.w;
        }
      }
      // (thin where the bank is thin: its margins are veils with the sky through them, not a hard rim)
      float a = 1.0 - exp(-smoothstep(0.0, 2.0 * uCC.w, d) * sig * (0.4 + 0.6 * smoothstep(0.0, 0.3, e)));
      acc += T * a * cl;
      T *= 1.0 - a;
      if (T < 0.05) break;
    } else inside = false;
    hP = h; dP = d; h += inside ? dh : clamp(-d * far, dh, 3.0 * dh);
  }
  // far ones melt into the sky behind them, and there are none right down on the skyline
  float skyline = smoothstep(0.012, 0.07, rd.y), haze = exp(-length(gp) * uCA.z / uCD.w) * skyline;
  clHide = (1.0 - T) * skyline;
  return vec4(acc, 1.0 - T) * haze;
}
`;
