// THE ROAD, UP CLOSE. The road's painted texture is 1024 pixels to eighteen metres: a texel is a centimetre and three
// quarters. From the chase camera that is finer than a pixel. From the nose or the cockpit the road two metres ahead is
// drawn eight screen pixels to the texel: the speckle that stands for its stones becomes soft squares, and the bumps made
// from that speckle catch the sun square by square (the owner: "in first person .. the road seems kinda low res .. sorta
// pixelated and shiney .. the close up of the road is just not as high res as I'd like").
// So near the camera the road is given what it is really made of: STONES. A small texture of crushed aggregate in its
// binder, a millimetre and a half to the texel, repeated every 37 cm, and again, turned, every 1.3 m so that the repeat
// is not seen; each stone has its own tone, its own facet to the light and its own polish, and the binder between them is
// dull. It is laid over the painted road within forty metres and takes over from the painted bumps within ten, where those
// have nothing left to say; and the road is a little less of a mirror there. Two more looks at a texture for a pixel of road.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGBAFormat, RepeatWrapping, ShaderChunk, UnsignedByteType } from 'three';
import { makeRng } from '../core/math.js';
import { ROAD_TILE } from './RoadPaint.js';

let TEX = null;
/** Crushed stone in binder, 256 square, repeating: R and G the slope of its surface, B its tone, A how dull it is. */
function stones(maxAniso) {
  if (TEX) return TEX;
  const S = 256,
    h = new Float32Array(S * S), // height
    tone = new Float32Array(S * S).fill(0.34), // (the binder: dark)
    dull = new Float32Array(S * S).fill(0.9), // (and dull)
    rng = makeRng(4117);
  // the fines in the binder
  for (let i = 0; i < S * S; i++) {
    h[i] = rng() * 0.12;
    tone[i] += (rng() - 0.5) * 0.12;
  }
  // the stones: each a low dome with a flat worn top, its own tone and polish; later ones lie over earlier
  for (let n = 0; n < 1500; n++) {
    const cx = rng() * S,
      cy = rng() * S,
      r = 2.2 + rng() * rng() * 6.5,
      ax = 0.7 + rng() * 0.6, // (not round)
      an = rng() * 3.1416,
      ca = Math.cos(an),
      sa = Math.sin(an),
      top = 0.45 + rng() * 0.55,
      t = 0.42 + rng() * 0.5,
      d = 0.28 + rng() * 0.4,
      R = Math.ceil(r * 1.5);
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const u = (x * ca + y * sa) / (r * ax),
          v = (-x * sa + y * ca) / (r / ax),
          q = u * u + v * v;
        if (q >= 1) continue;
        const k = ((((Math.round(cy) + y) % S) + S) % S) * S + ((((Math.round(cx) + x) % S) + S) % S),
          hh = top * Math.min(1, (1 - q) * 2.2); // (domed at the rim, worn flat on top)
        if (hh < h[k]) continue;
        h[k] = hh;
        tone[k] = t * (0.9 + 0.1 * Math.min(1, (1 - q) * 3));
        dull[k] = d + 0.25 * (1 - Math.min(1, (1 - q) * 2.2));
      }
  }
  const data = new Uint8Array(S * S * 4),
    at = (x, y) => h[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4,
        dx = (at(x + 1, y) - at(x - 1, y)) * 1.6,
        dy = (at(x, y + 1) - at(x, y - 1)) * 1.6;
      data[k] = Math.max(0, Math.min(255, 127.5 - dx * 127.5));
      data[k + 1] = Math.max(0, Math.min(255, 127.5 - dy * 127.5));
      data[k + 2] = Math.max(0, Math.min(255, tone[y * S + x] * 255));
      data[k + 3] = Math.max(0, Math.min(255, dull[y * S + x] * 255));
    }
  // (its average tone and dullness, so that laying it on changes the road's grain and not its colour: see the shader)
  let mt = 0,
    md = 0;
  for (let i = 0; i < S * S; i++) {
    mt += data[i * 4 + 2];
    md += data[i * 4 + 3];
  }
  TEX = new DataTexture(data, S, S, RGBAFormat, UnsignedByteType);
  TEX.wrapS = TEX.wrapT = RepeatWrapping;
  TEX.magFilter = LinearFilter;
  TEX.minFilter = LinearMipmapLinearFilter;
  TEX.generateMipmaps = true;
  TEX.anisotropy = maxAniso || 4;
  TEX.colorSpace = NoColorSpace;
  TEX.needsUpdate = true;
  TEX.userData.mean = [mt / (S * S) / 255, md / (S * S) / 255];
  return TEX;
}

/**
 * Give a road material (a MeshStandardMaterial drawn on the road's own mesh, whose `uv` is metres across and along over
 * ROAD_TILE) its stones. The shadow system puts a hook of its own on lit materials, and takes every hook off and puts its
 * own back at each change of quality: ours is an accessor that runs theirs first, and is put back after them (`ctx.rehooks`).
 */
export function roadDetail(mat, ctx) {
  const tex = stones(ctx.maxAnisotropy),
    [mt, md] = tex.userData.mean;
  const ours = (sh) => {
    sh.uniforms.uRoadStones = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRoadM;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vRoadM = uv * ${ROAD_TILE.toFixed(1)};`);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uRoadStones;\nvarying vec2 vRoadM;\nvec4 gStone; float gStoneK; float gStoneN; float gStoneD;',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float sd = length(vViewPosition);
          gStoneD = sd;
          gStoneK = 1.0 - smoothstep(12.0, 40.0, sd);      // how much of the stones is laid on
          gStoneN = 1.0 - smoothstep(2.5, 10.0, sd);       // how far the painted bumps have given way to them
          vec4 s1 = texture2D(uRoadStones, vRoadM * ${(1 / 0.37).toFixed(4)});
          vec4 s2 = texture2D(uRoadStones, vec2(vRoadM.x * 0.8 + vRoadM.y * 0.6, vRoadM.y * 0.8 - vRoadM.x * 0.6) * ${(1 / 1.31).toFixed(4)} + 0.37);
          float near = 1.0 - smoothstep(5.0, 22.0, sd);    // (the fine layer is for the last few metres; the coarse one carries further)
          gStone = mix(s2, s1 * 0.62 + s2 * 0.38, near);
          gStone.xy = (s1.xy - 0.5) * 2.0 * near + (s2.xy - 0.5) * 1.3;
          diffuseColor.rgb *= 1.0 + (gStone.z - ${mt.toFixed(3)}) * 0.85 * gStoneK;
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + ((gStone.w - ${md.toFixed(3)}) * 0.55 + 0.1) * gStoneK, 0.06, 1.0);`,
      )
      // A ROUGHNESS FLOOR, AND THE GRAIN BREAKING THE HIGHLIGHT. Polished lanes on a polished look went as low as 0.06: the
      // sun, a lamp or the car's own headlamp drew a hard white mirror streak down the road (Starfall's Zero-G Tube, M9 /
      // STA-3 / STAR-G14; the sun on Leviathan Wake, WAKE-G5). Now no road is smoother than 0.3, the stones' own dullness
      // still varies it stone by stone, and where the surface's normal changes faster than a pixel can show (the stones and
      // bumps at middle distance, the edge of the lamp pool) it is rougher still, so it gleams but never glitters or smears.
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        {
          // (only the bumps' own change counts: the derivative of the interpolated normal itself is one constant per triangle,
          //  and where the road twists hard, a corkscrew seen from the turn below, every row of triangles took its own roughness
          //  and the far road drew as a fan of light and dark blades, WAKE-H13)
          vec3 pn = normal - nonPerturbedNormal;
          vec3 dn = max(abs(dFdx(pn)), abs(dFdy(pn)));
          float spec = max(max(dn.x, dn.y), dn.z);
          // (and with distance the painted bumps fade and the floor rises: sub-pixel bumps under a low sun were a hard silver
          //  glitter down the road and up the Zero-G Tube's walls, STARFALL-H2. A far road gleams as a whole, softly.)
          float far = smoothstep(14.0, 70.0, gStoneD);
          material.roughness = min(1.0, max(material.roughness, 0.3 + 0.22 * far + (gStone.w - ${md.toFixed(3)}) * 0.12 * gStoneK) + spec * 1.3);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        ShaderChunk.normal_fragment_maps.replace(
          'mapN.xy *= normalScale;',
          'mapN.xy *= normalScale * (1.0 - 0.65 * gStoneN) * (1.0 - 0.7 * smoothstep(14.0, 60.0, gStoneD));',
        ) +
          `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          normal = normalize(normal + tbn * vec3(gStone.xy * 0.5 * gStoneK, 0.0));
        #endif`,
      );
  };
  // (put on now, and put back whenever the shadow system has taken it off: Graphics `rehooks`)
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get) return;
    let inner = d ? d.value : null;
    Object.defineProperty(mat, 'onBeforeCompile', {
      configurable: true,
      get: () => (sh, r) => {
        if (inner) inner(sh, r);
        ours(sh);
      },
      set: (f) => {
        inner = f;
      },
    });
    mat.needsUpdate = true;
  };
  install();
  if (ctx.rehooks) {
    ctx.rehooks.add(install);
    mat.userData.rehook = install;
  }
  mat.customProgramCacheKey = () => 'roadstones' + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
  return mat;
}
