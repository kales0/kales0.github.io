// ICE. One look for all of it: the Mirror Lake's (render/TrackMesh.js), which is the ice people liked. Clear and deep blue where
// it is bare, white where it is frosted, cracked right through, glossy, and where a thing is small enough to be seen through, seen
// through. `iceLook` gives that to any vertex-coloured standard material: what the model was painted stays as its tint.
import { frostTexture } from './TrackMesh.js';

/**
 * s1, s2: the scale of the frost and of the cracks (repeats per metre). alpha: how much of the bare ice is solid (1: opaque).
 * planar: map it from above only (ground: two texture reads, not six). glow: light from inside the bare ice.
 */
export function iceLook(mat, { s1 = 0.021, s2 = 0.085, alpha = 1, planar = false, glow = 0.12 } = {}) {
  const frost = frostTexture();
  if (alpha < 1) {
    mat.transparent = true;
    mat.depthWrite = true;
  }
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFrost = { value: frost };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      { vec4 iceP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          iceP = instanceMatrix * iceP;
        #endif
        vIceW = (modelMatrix * iceP).xyz; }`,
    );
    const tap = planar
      ? '#define ICET(s, o) texture2D(uFrost, vIceW.xz * s + o)'
      : '#define ICET(s, o) (texture2D(uFrost, vIceW.zy * s + o) * iw.x + texture2D(uFrost, vIceW.xz * s + o) * iw.y + texture2D(uFrost, vIceW.xy * s + o) * iw.z)';
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW; uniform sampler2D uFrost;').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      { ${planar ? '' : 'vec3 iw = abs(normalize(cross(dFdx(vIceW), dFdy(vIceW)))); iw = iw * iw; iw /= max(iw.x + iw.y + iw.z, 1e-4);'}
        ${tap}
        vec4 f1 = ICET(${s1.toFixed(4)}, 0.0), f2 = ICET(${s2.toFixed(4)}, 0.37);
        float fr = clamp(f1.r * 0.85 + f2.r * 0.35 + f2.g * 0.25, 0.0, 1.0), crack = smoothstep(0.4, 0.66, min(f2.r, f2.g) * 1.35), lum = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        float snow = smoothstep(0.86, 0.98, lum);      // (what was painted as snow stays snow)
        vec3 bare = diffuseColor.rgb * vec3(0.26, 0.6, 0.82), white = mix(diffuseColor.rgb, vec3(0.94, 0.98, 1.0), 0.5);
        vec3 ice = mix(mix(bare, white, fr), vec3(0.97, 0.99, 1.0), crack * 0.85);
        diffuseColor.rgb = mix(ice, diffuseColor.rgb, snow);
        diffuseColor.a *= mix(mix(${alpha.toFixed(3)}, 1.0, max(fr, crack)), 1.0, snow);
        totalEmissiveRadiance += bare * ${glow.toFixed(3)} * (1.0 - fr) * (1.0 - snow); }`,
    );
  };
  mat.customProgramCacheKey = () => `ice:${s1}:${s2}:${alpha}:${planar}:${glow}`;
  return mat;
}
