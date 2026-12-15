// LAVA. Molten rock is its own thing, not water with the colours changed (the owner: "lava is not water"): it is thick, it has a
// skin, and it gives out light. ONE substance is described here, `lavaBody`, and everything that is lava in the game is drawn with
// it, whether it is running over rock or falling through the air (the owner, when the two were different shaders: "why is the lava
// coming down as falls different still?"):
//   · plates of dark crust riding on it, longer the way it runs, with the fire showing in the cracks between them;
//   · a web of finer cracks across each plate;
//   · `open`: how far the skin has been pulled apart. Lying on a brow it is nearly closed; down a cliff it is torn; in a fall it
//     opens right up, and the plates are drawn out into clots and streaks by the speed it gathers.
// It has textures of its own (cells, not wavelets), baked once.
//   lavaFlowMaterial   on rock: a body with a thickness (the mesh gives it one), a dark rind at its margins
//   lavaFallMaterial   in the air: the same body, pulled into ropes as it gathers speed; solid, not a mist (nothing shows through it)
//   heatGlow           what the lava touches: rock near it glows of itself, red, brighter the nearer
import {
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

let TEX = null;
/** r: plates (0 in a crack between two, rising into each plate)  g: the same, finer  b, a: two smooth fields. All of it tiles. */
export function lavaTex() {
  if (TEX) return TEX;
  const S = 256,
    wrap = (a, p) => ((a % p) + p) % p;
  const h2 = (x, y, s) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const vn = (x, y, per, s) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy),
      a = h2(wrap(xi, per), wrap(yi, per), s),
      b = h2(wrap(xi + 1, per), wrap(yi, per), s),
      c = h2(wrap(xi, per), wrap(yi + 1, per), s),
      d = h2(wrap(xi + 1, per), wrap(yi + 1, per), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, per, s, oct) => {
    let a = 0,
      amp = 0.5,
      n = 0,
      f = 1;
    for (let o = 0; o < oct; o++) {
      a += amp * vn(x * f, y * f, per * f, s + o * 31);
      n += amp;
      amp *= 0.5;
      f *= 2;
    }
    return a / n;
  };
  // how far inside its plate a point is: 0 on the line between two plates
  const cell = (x, y, per, s) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    let f1 = 9,
      f2 = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = xi + i,
          cy = yi + j,
          d = Math.hypot(cx + h2(wrap(cx, per), wrap(cy, per), s) - x, cy + h2(wrap(cx, per), wrap(cy, per), s + 7) - y);
        if (d < f1) {
          f2 = f1;
          f1 = d;
        } else if (d < f2) f2 = d;
      }
    return f2 - f1;
  };
  const D = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const o = (j * S + i) * 4,
        x = i / S,
        y = j / S,
        // (the lines between plates are not straight: the field they are drawn in is pushed about first)
        wx = (fbm(x * 3, y * 3, 3, 5, 3) - 0.5) * 0.9,
        wy = (fbm(x * 3, y * 3, 3, 15, 3) - 0.5) * 0.9;
      D[o] = Math.min(1, cell(x * 5 + wx, y * 5 + wy, 5, 3) * 1.5) * 255;
      D[o + 1] = Math.min(1, cell(x * 12 + wx * 1.6, y * 12 + wy * 1.6, 12, 9) * 1.5) * 255;
      D[o + 2] = fbm(x * 4, y * 4, 4, 21, 5) * 255;
      D[o + 3] = fbm(x * 7, y * 7, 7, 57, 4) * 255;
    }
  const t = new DataTexture(D, S, S, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return (TEX = { value: t });
}

/** The substance. p: metres across it, metres along the way it runs (moving with it). open: 0 skinned over … 1 torn open. */
const BODY = `
  uniform sampler2D uLava; uniform vec3 uHot, uMid, uCool;
  vec3 lavaBody(vec2 p, float open, float seed, out float heat) {
    vec2 q = p * vec2(0.034, 0.021) + seed * vec2(0.37, 0.61);
    vec4 a = texture2D(uLava, q);
    vec4 b = texture2D(uLava, q * 2.3 + vec2(a.b, a.a) * 0.08);
    float w = 0.07 + 0.5 * open + (a.a - 0.5) * 0.12;                               // how wide the cracks between the plates stand
    float big = 1.0 - smoothstep(w * 0.35, w, a.r);
    float fine = (1.0 - smoothstep(0.02, 0.1 + 0.25 * open, b.g)) * (0.35 + 0.5 * open) * smoothstep(0.42, 0.62, a.b + open * 0.3);  // (not everywhere: where the skin is thin)
    heat = clamp(max(big, fine) + (b.b - 0.5) * 0.35 + open * 0.25, 0.0, 1.0);
    vec3 crust = vec3(0.045, 0.014, 0.02) + uCool * (0.1 + 0.45 * b.a * a.b);       // nearly black, a dull red in it
    vec3 col = mix(crust, uCool * 1.5, smoothstep(0.08, 0.32, heat));
    col = mix(col, uMid, smoothstep(0.28, 0.62, heat));
    return mix(col, uHot, smoothstep(0.72, 1.0, heat));
  }`;
/** Metres across the flow before `lavaBody`'s plates come round again (its 0.034: keep the two together). */
export const LAVA_PLATES = 1 / 0.034;
// THE COLOURS OF LAVA, for the whole game to take from (the owner: "adjust the lava hues throughout the level to be a bit more red,
// feels kinda brown .. ensure we have a cohesive consistent lava coloring"). They are the lake's own (render/Ground.js: its seams
// run from [2.6, 0.22, 0.02] to [4.6, 1.9, 0.35]). What made it brown was orange gone dim: a dim lava here is RED, and only the
// brightest of it goes through orange towards yellow.
export const LAVA = {
  hot: [4.4, 1.7, 0.32], // the fire itself: the heart of a crack, the front of a fall
  mid: [2.7, 0.36, 0.03], // the body of it
  cool: [0.9, 0.06, 0.02], // what has skinned over and still shows red
  glow: [3.5, 0.72, 0.07], // a thing lit from inside by it: a throat, a lamp of lava glass
  bright: [4.0, 1.2, 0.16], // the same, hotter
};
const HOT = LAVA.hot,
  MID = LAVA.mid,
  COOL = LAVA.cool,
  V0 = 2.6; // metres a second it creeps at, on rock; and so the speed it goes over a lip at

/**
 * Lava RUNNING OVER ROCK. Opaque: a body, not a sheet. `uv` is (metres across, metres from where it began), `fq` is (0 at the
 * margin … 1 in the middle, a number that makes one flow differ from the next). Towards its margins it has cooled to a rind that
 * is nearly black, with a seam of fire where it lies on the rock. The steeper the rock, the more its skin is torn.
 */
export function lavaFlowMaterial({ hot = HOT, mid = MID, cool = COOL, speed = 1 }, uTime) {
  return new ShaderMaterial({
    uniforms: {
      uHot: { value: new Vector3(...hot) },
      uMid: { value: new Vector3(...mid) },
      uCool: { value: new Vector3(...cool) },
      uSpeed: { value: speed },
      uGain: { value: 1 },
      uTime,
      uLava: lavaTex(),
    },
    side: DoubleSide,
    vertexShader: `attribute vec2 fq; varying vec2 vU, vQ; varying float vUp;
      void main(){ vU = uv; vQ = fq; vUp = abs(normalize(mat3(modelMatrix) * normal).y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; uniform float uTime, uSpeed, uGain; varying vec2 vU, vQ; varying float vUp;
      ${BODY}
      void main(){
        float heat, open = mix(0.42, 0.1, smoothstep(0.35, 0.95, vUp));
        vec3 col = lavaBody(vec2(vU.x, vU.y - uTime * uSpeed * ${V0.toFixed(1)}), open, vQ.y, heat);
        float rind = 1.0 - smoothstep(0.0, 0.28, vQ.x);
        col = mix(col, vec3(0.04, 0.014, 0.018) + uCool * 0.3 * heat, rind * 0.85);
        col += uMid * smoothstep(0.09, 0.0, vQ.x) * 0.9;
        gl_FragColor = vec4(min(col * uGain, vec3(6.0)), 1.0);
      }`,
  });
}

/**
 * Lava FALLING: the same body gone over a lip. `uv` is (metres across, metres it has come), `fq` is (0 at the sheet's side edges …
 * 1, a number of the fall's own). It leaves the lip as one piece at the speed it crept there, and gathers speed: the plates on it
 * are drawn out longer and longer, the cracks between them open into the fire inside, and because it is going faster there is
 * less of it across, so it parts into ropes (thick ones: metres across, each cooling dark at its edges) and the ropes into gobs.
 * Solid: nothing is seen through it.
 *   speed   1 is a fall                       tear   metres it falls before it has come apart into ropes
 *   lip     metres below the lip that stay whole   roll   metres of the sheet that still lie on the rock before the lip (uv.y there is < roll)
 *   uReach  how far down it has got (a fall that has just been let go has a front, and nothing below it)
 *   uGain   1: running. Towards 0 it is being shut off: the ropes thin, part and are gone
 *   open    how much of its skin is torn open to the fire while it is still one body (0.12: a crusted sheet; 0.35: a river going fast)
 * WHERE A FLOW GOES OVER A LIP AND BECOMES A FALL (the Firefall of the Deeps; the owner: "anything we can do to not have this visible
 * seam where the lava transitions into the waterfall ? .. like somehow align the textures better"). The flow on the rock is
 * `lavaFlowMaterial` and the fall is this, and they are one body only if, at the line where one mesh ends and the other begins,
 * both give `lavaBody` the same place, the same `open` and the same number, and do the same to its margins. The place and the number
 * are the geometry's to give (the flow's `uv` is the fall's `uv` carried up the rock: the fall adds `fq.y * 37` to its `uv.x`, so the
 * flow's `uv.x` has that added to it; both creep at V0). Three things are this material's, and none is on unless asked for (a fall
 * that does not ask is drawn by the very shader it was drawn by before):
 *   rind    true: while it is still one body (`lip` metres) its two side edges (`fq.x` towards 0) are a flow's margins: the same
 *           dark rind and seam of fire, by the same law, so that the end of a lip is not a line either. It goes as the body
 *           parts into ropes, which have dark edges of their own.
 *   skew    for a sheet hundreds of metres long whose ropes go down with it (`adv` 1): the ropes and gaps are this much further
 *           on in the flow for each metre along the lip (0.08: one turn of their slowest pattern in the Firefall's 285 m).
 *           Without it every part of the lip is at the same place in that pattern at the same moment, and the whole sheet
 *           thickens and thins together: half of it there, then all of it, every nine seconds. Only the ropes: the plates on
 *           the body are not skewed (theirs would lean in the fall, every one the same way).
 *   part    how far it comes apart once it has fallen `tear` metres (0.45 unless said: about a third of it gaps; 0.4: a fifth).
 *           The Firefall's sheet had its ropes fixed in place (`adv` 0) and the places it happened to have were fuller than
 *           the pattern is on the whole: four fifths of it there from eight metres down (worked out from the texture, the whole
 *           lip, ten moments). With its ropes going down with it (`adv` 1) it shows the whole pattern in turn and was two thirds
 *           there. 0.4 gives it back what it had.
 */
export function lavaFallMaterial(
  { hot = HOT, mid = MID, cool = COOL, speed = 1, tear = 30, lip = 3, wobble = 0.35, roll = 0, adv = 0, open = 0.12, skew = 0, rind = false, part = 0.45 },
  uTime,
) {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uHot: { value: new Vector3(...hot) },
      uMid: { value: new Vector3(...mid) },
      uCool: { value: new Vector3(...cool) },
      uS: { value: new Vector3(speed, tear, wobble) },
      uLip: { value: lip },
      uRoll: { value: roll },
      uAdv: { value: adv },
      uOpen: { value: open },
      uGain: { value: 1 },
      uReach: { value: 1e6 },
      uSkew: { value: skew },
      uPart: { value: part },
    },
  ]);
  uniforms.uTime = uTime;
  uniforms.uLava = lavaTex();
  const defines = {};
  if (skew) defines.LAVA_SKEW = 1;
  if (rind) defines.LAVA_RIND = 1;
  if (part !== 0.45) defines.LAVA_PART = 1;
  return new ShaderMaterial({
    uniforms,
    defines,
    fog: true,
    side: DoubleSide,
    vertexShader: `attribute vec2 fq; uniform float uTime, uRoll; uniform vec3 uS; varying vec2 vU, vQ;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vU = uv; vQ = fq; float d = max(uv.y - uRoll, 0.0);
        vec3 p = position + normal * (sin(d * 0.3 - uTime * 3.4 * uS.x + uv.x * 0.5 + fq.y * 2.0) * 0.6 + sin(d * 0.13 - uTime * 2.1 * uS.x + uv.x * 0.21) * 0.4) * uS.z * smoothstep(0.0, 10.0, d);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `precision highp float; uniform float uTime, uLip, uRoll, uGain, uReach, uAdv, uOpen; uniform vec3 uS; varying vec2 vU, vQ;
      #ifdef LAVA_SKEW
        uniform float uSkew;
      #endif
      #ifdef LAVA_PART
        uniform float uPart;
      #else
        #define uPart 0.45
      #endif
      #include <common>
      #include <fog_pars_fragment>
      ${BODY}
      void main(){
        if (vU.y > uReach) discard;
        float s = max(vU.y, 0.0), d = max(s - uRoll, 0.0), x = vU.x + vQ.y * 37.0;
        float v0 = ${V0.toFixed(1)} * uS.x, T = (sqrt(v0 * v0 + 16.0 * d) - v0) / 8.0;          // seconds since this left the lip
        float along = min(s, uRoll) + v0 * T - uTime * v0;                                    // where it is in the flow: the plates are fixed in that
        #ifdef LAVA_SKEW
          float ropes = along + uSkew * vU.x;                                                 // (where the ROPES are in it: see \`skew\`)
        #else
          #define ropes along
        #endif
        float brk = smoothstep(0.0, 1.0, d / uS.y), solid = 1.0 - smoothstep(0.0, uLip, d);
        // the ropes: they keep their places (it pours where it poured), sway a little, and each is narrower the further it has come
        // (\`uAdv\` 1: the ropes and the gaps between them are IN the flow and go down with it, drawn out as it gathers speed. With
        //  the ropes fixed in place and only their sway changing, a fall seen moving did not fall: the owner, of the canyon's
        //  falls: "it is not flowing down .. the lava parts phase in and out of existence". 0: as it was.)
        float sway = (texture2D(uLava, vec2(x * 0.011, mix(d * 0.009 - uTime * 0.02, ropes * 0.007, uAdv))).a - 0.5) * 4.0 * brk, xs = x + sway;
        float r = texture2D(uLava, vec2(xs * 0.021, vQ.y * 0.31 + mix(d * 0.0015, ropes * 0.011, uAdv))).b * 0.62
          + texture2D(uLava, vec2(xs * 0.06, 0.4 + mix(d * 0.004, ropes * 0.024, uAdv))).a * 0.38;
        float gob = texture2D(uLava, vec2(xs * 0.04, ropes * 0.03)).b - 0.5;
        float thr = mix(0.1, uPart, pow(brk, 0.8)) + gob * 0.55 * brk * brk + (1.0 - smoothstep(0.0, 0.4, vQ.x)) * 0.5 + (1.0 - uGain) * 0.9 - solid;
        float m = r - thr;
        if (m < 0.0) discard;
        float heat;
        vec3 col = lavaBody(vec2(xs, along), mix(uOpen, 0.5, smoothstep(0.0, 0.8, brk)), vQ.y, heat);
        #ifdef LAVA_RIND
          // (the margins of a flow, by the flow's own law and numbers: lavaFlowMaterial, above. Only while it is one body.)
          col = mix(col, vec3(0.04, 0.014, 0.018) + uCool * 0.3 * heat, (1.0 - smoothstep(0.0, 0.28, vQ.x)) * 0.85 * solid);
          col += uMid * (1.0 - smoothstep(0.0, 0.09, vQ.x)) * 0.9 * solid;
        #endif
        // what is thin has cooled: every rope is dark at its edge and red inside that (which is also what makes it look round)
        float rim = (1.0 - clamp(m / 0.1, 0.0, 1.0)) * (1.0 - solid);
        col = mix(col, vec3(0.05, 0.016, 0.02) + uCool * 0.6, rim * 0.8);
        col = mix(col, uHot, smoothstep(uReach - 5.0, uReach, vU.y) * 0.8);                     // the front of it, white hot
        gl_FragColor = vec4(min(col * mix(0.4, 1.0, uGain), vec3(6.0)), 1.0);
        #include <fog_fragment>
      }`,
  });
}

/**
 * SMOKE LYING ON THE LAKE (the owner: "could there be a smokey mist rising off the lava, close to the lava surface and rising up
 * dissipating .. a bit more smoky but we wanna be careful not to obscure view too much, still want to let that lava glow
 * through"). Not particles (a car inside one sees grey) and not fog (that would take the glow): a few level SHEETS of it a few
 * metres over the lake, each a drifting pattern of wisps with clear lake between them. `uK` is how high a sheet is among them
 * (0 the lowest … 1 the highest): a higher sheet shows what the one below showed a few seconds before, thinner, so the wisps
 * are seen to rise and thin out. A sheet goes where the camera goes (its plane is drawn round the camera; the pattern is fixed
 * in the world); it is not drawn within 30 m of the eye, fades to nothing by 900 m, and fades when it is looked at edge on.
 * Every road is higher than the highest sheet.
 */
export function mistMaterial({ y = 2, k = 0, gain = 1, disc = null }, uTime) {
  // (`disc`: [x, z, r]: the smoke of ONE lake, a crater's: the sheet lies where the lake is instead of going with the camera,
  //  and thins away at the lake's edge)
  return new ShaderMaterial({
    uniforms: {
      uTime,
      uLava: lavaTex(),
      uY: { value: y },
      uK: { value: k },
      uGain: { value: gain },
      uDisc: { value: new Vector3(disc ? disc[0] : 0, disc ? disc[1] : 0, disc ? disc[2] : 0) },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `uniform float uY; uniform vec3 uDisc; varying vec3 vW;
      void main(){ vec2 o = uDisc.z > 0.0 ? uDisc.xy : cameraPosition.xz; vW = vec3(position.x + o.x, uY, position.z + o.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `precision highp float; uniform sampler2D uLava; uniform float uTime, uK, uGain; uniform vec3 uDisc; varying vec3 vW;
      void main(){
        float d = length(vW.xz - cameraPosition.xz), t = uTime - uK * 3.5;
        vec2 p = vW.xz * 0.0065 + vec2(t * 0.012, t * 0.007);
        float n = texture2D(uLava, p).b * 0.6 + texture2D(uLava, p * 2.7 + vec2(-t * 0.02, t * 0.013)).a * 0.4;
        float a = smoothstep(0.36 + uK * 0.07, 0.68, n) * (1.0 - uK * 0.5) * uGain;
        a *= smoothstep(30.0, 110.0, d) * (1.0 - smoothstep(650.0, 900.0, d));
        if (uDisc.z > 0.0) a *= 1.0 - smoothstep(uDisc.z * 0.72, uDisc.z, length(vW.xz - uDisc.xy));
        a *= smoothstep(0.03, 0.2, abs(normalize(cameraPosition - vW).y));
        if (a < 0.004) discard;
        // (the owner: "not really seeing the smoky fog near the lava maybe it can be more intense": more of the lake under it,
        //  half as thick again, and lit warmer by what it lies on)
        gl_FragColor = vec4(mix(vec3(0.17, 0.08, 0.08), vec3(0.62, 0.26, 0.14), n * 0.6), a * 0.52);
      }`,
  });
}

/**
 * WHAT THE ROCK IS MADE OF (the owner: "all the rock on the map has a nice coloring and glow but seems very flat what can we do
 * to improve the texturing?"). The land here is flat facets with a colour a vertex: nothing smaller than a facet, which is
 * tens of metres. This is drawn INTO those facets (`grain` on `heatGlow`), from where each pixel is in the world and nothing
 * else, so it needs no texture and no UVs and lies the same on the land, on rock raised over it, and on a roof of rock:
 *   TIERS: the rock is flows of old lava one on another, their beds heaving a little. Each tier is a
 *     little lighter or darker than the next, and has a dark line under its ledge. (Fifteen metres a tier: at six, with the
 *     columns, a wall read as laid stone.)
 *   COLUMNS: basalt cools into columns. Each tier is cut into them (cells three or four metres across, drawn in plan, so on a
 *     wall they are upright joints and on the flat they are the polygons of a causeway), each column its own shade, the
 *     joints between them dark, and where they are near the fire, lit from inside.
 *   and a GRAIN over all of it, half a metre.
 * The joints and ledges also TURN THE LIGHT (a bump: the normal leans into every groove), which is what makes a facet stop
 * reading as one flat thing. All of it thins away between 150 and 330 m, where it would only shimmer.
 */
const GRAIN_FN = `
  float rgCrack = 0.0, rgH = 0.0, rgK = 0.0;
  float rgHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 rgHash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float rgNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rgHash(i), rgHash(i + vec2(1.0, 0.0)), f.x), mix(rgHash(i + vec2(0.0, 1.0)), rgHash(i + vec2(1.0, 1.0)), f.x), f.y); }
  vec2 rgCells(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0, id = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 r = g + rgHash2(i + g) - f; float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; id = rgHash(i + g + 7.7); } else if (d < d2) d2 = d; }
    return vec2(sqrt(d2) - sqrt(d1), id); }
`;
const GRAIN_COLOUR = `
  { rgK = 1.0 - smoothstep(150.0, 330.0, length(vHeatW - cameraPosition));
    // (…nor where a pixel is wider than a joint: there the joints are noise)
    rgK *= 1.0 - smoothstep(0.25, 0.9, length(fwidth(vHeatW)));
    float st = (vHeatW.y + rgNoise(vHeatW.xz * 0.013) * 14.0) / 15.0, ti = floor(st), tf = fract(st);
    float tier = rgHash(vec2(ti, 3.1));
    float shade = 0.84 + 0.3 * tier;
    if (rgK > 0.0) {
      float ledge = 1.0 - smoothstep(0.0, 0.035, tf);
      vec2 cl = rgCells(vHeatW.xz / 3.1 + ti * 5.37);
      float crack = 1.0 - smoothstep(0.015, 0.085, cl.x);
      rgCrack = crack * rgK * (1.0 - ledge);
      rgH = (crack * 0.55 + ledge * 0.8) * rgK;
      shade = mix(shade, shade * (0.9 + 0.2 * cl.y) * (1.0 - 0.42 * crack) * (1.0 - 0.35 * ledge) * (0.93 + 0.14 * rgNoise(vHeatW.xz * 1.9 + vHeatW.y * 1.3)), rgK);
    }
    diffuseColor.rgb *= shade; }
`;
const GRAIN_NORMAL = `
  if (rgK > 0.0) { vec3 gpx = dFdx(-vViewPosition), gpy = dFdy(-vViewPosition); float ghx = dFdx(rgH), ghy = dFdy(rgH);
    vec3 r1 = cross(gpy, normal), r2 = cross(normal, gpx); float det = dot(gpx, r1);
    // (GENTLY. Leant as far as the slope of a joint asked, a wall seen along itself was strewn with bright dashes: every
    //  joint there is a pixel wide and its slope is whatever two neighbouring pixels happen to differ by. The owner: "since
    //  we textured them the rock walls seem too .. shiny? I get these bright highlights when I look from the side". The
    //  lean is never more than a fifth of the way over, and there is none at all on a face seen at a glancing angle.)
    vec3 gg = sign(det) * (ghx * r1 + ghy * r2); float gl = length(gg), gm = abs(det) * 0.22;
    if (gl > gm) gg *= gm / max(gl, 1e-6);
    float gz = clamp(abs(dot(normal, normalize(vViewPosition))) * 3.0 - 0.6, 0.0, 1.0);
    normal = normalize(abs(det) * normal + gz * gg); }
`;

/**
 * WHAT THE LAVA TOUCHES IS RED HOT (the owner: "rocks boulders etc touching lava on the edges as terrain should be more reddish ..
 * red hot .. with emissive light"). Put on a lit material (the land's, the props'), it makes whatever that material draws give
 * out light of its own near the fire: within `reach` metres above the lake of it (`level`), and, with `attr`, wherever the
 * geometry's own `heat` attribute (0…1 a vertex) says a flow runs by (and with `lit`, a direction TOWARDS the fire, a negative
 * `heat` is rock the lava lights without heating: see below). Returns the function that puts the hook back if it has been
 * replaced (the shadow system re-installs its own on every quality change: the scenery keeps these and re-runs them).
 */
export function heatGlow(mat, { level = 0.3, reach = 3.6, gain = 1, attr = false, lit = null, far = 0, farGain = 1, spots = null, grain = false } = {}) {
  const uHeat = { value: new Vector3(level, reach, gain) },
    uLit = { value: lit ? lit.clone().normalize() : new Vector3(0, -1, 0) },
    uFar = { value: new Vector3(far || 1, farGain, 0) };
  const apply = (sh) => {
    sh.uniforms.uHeat = uHeat;
    sh.uniforms.uLit = uLit;
    sh.uniforms.uFar = uFar;
    if (spots) Object.assign(sh.uniforms, spots);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${attr ? 'attribute float heat;' : ''} varying float vHeatY, vHeatA; varying vec3 vHeatW;`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 hp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            hp = instanceMatrix * hp;
          #endif
          vHeatW = (modelMatrix * hp).xyz; vHeatY = vHeatW.y; vHeatA = ${attr ? 'heat' : '0.0'}; }`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uHeat, uLit, uFar; varying float vHeatY, vHeatA; varying vec3 vHeatW;' +
          (spots ? ' uniform vec4 uSpotP[10], uSpotD[10]; uniform vec3 uSpotC[10]; uniform int uSpotN;' : '') +
          (grain ? GRAIN_FN : ''),
      )
      .replace('#include <color_fragment>', '#include <color_fragment>' + (grain ? GRAIN_COLOUR : ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (grain ? GRAIN_NORMAL : ''))
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        { float hk = max(1.0 - smoothstep(0.0, uHeat.y, vHeatY - uHeat.x), vHeatA); hk *= hk;
          totalEmissiveRadiance += mix(vec3(0.5, 0.03, 0.012), vec3(1.6, 0.17, 0.02), hk) * hk * uHeat.z;
          ${grain ? '// (the joints between the columns show the fire in them, low down and dully: nothing by sixteen metres over the lake)\n          totalEmissiveRadiance += vec3(0.8, 0.09, 0.015) * rgCrack * (1.0 - smoothstep(0.0, 16.0, vHeatY - uHeat.x)) * uHeat.z;' : ''}
          ${
            far
              ? `// THE LAKE LIGHTS THE CANYON (a survey of the lap from the driver's seat: its walls were black shapes against the sky
          // for most of it). Rock within \`far\` metres above the lake is lit by it, red, less with height, and each facet by how it
          // faces the fire below: what looks down or out is lit, what looks up is not.
          { float hf = 1.0 - smoothstep(0.0, uFar.x, vHeatY - uHeat.x);
            vec3 fn = inverseTransformDirection(normal, viewMatrix);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(5.5, 0.55, 0.07) * hf * sqrt(hf) * clamp(0.72 - 0.62 * fn.y, 0.12, 1.0) * uFar.y; }`
              : ''
          }
          ${
            lit
              ? `// a NEGATIVE heat is rock that is not hot but is LIT by the lava (by that much): each facet by how it faces the fire,
          // which is what shows the shape of a roof of rock that no other light reaches
          float hl = max(-vHeatA, 0.0);
          if (hl > 0.0) { vec3 wn = inverseTransformDirection(normal, viewMatrix);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(8.5, 0.95, 0.1) * hl * pow(max(dot(wn, uLit), 0.0), 1.4) * uHeat.z; }`
              : ''
          }
          ${
            spots
              ? `// LIGHTS (\`spots\`: ten of them at most, whichever a world says are nearest. A cone whose cosine is -1 is no cone: a lamp
          // that lights everything under it, which is what a crystal on a roof is; uSpotP = where it is and how far it reaches,
          // uSpotD = which way it looks and the cosine of half its cone, uSpotC = its colour). What is in a cone is lit by it, each
          // facet by how it faces the lamp; no shadows.
          for (int si = 0; si < uSpotN; si++) {
            vec3 sl = vHeatW - uSpotP[si].xyz; float sd = length(sl);
            if (sd > uSpotP[si].w) continue; // (out of its reach: nothing more to work out for this lamp)
            sl /= max(sd, 0.001);
            float sc = smoothstep(uSpotD[si].w, mix(uSpotD[si].w, 1.0, 0.5), dot(sl, uSpotD[si].xyz));
            if (sc > 0.0) totalEmissiveRadiance += diffuseColor.rgb * uSpotC[si] * sc * (1.0 - smoothstep(uSpotP[si].w * 0.75, uSpotP[si].w, sd))
              * (0.22 + 0.78 * max(dot(normal, -(viewMatrix * vec4(sl, 0.0)).xyz), 0.0)); }`
              : ''
          } }`,
      );
  };
  const install = () => {
    const d = Object.getOwnPropertyDescriptor(mat, 'onBeforeCompile');
    if (d && d.get) return;
    let inner = d ? d.value : null;
    Object.defineProperty(mat, 'onBeforeCompile', {
      configurable: true,
      get: () => (sh, r) => {
        if (inner) inner(sh, r);
        apply(sh);
      },
      set: (f) => {
        inner = f;
      },
    });
    mat.needsUpdate = true;
  };
  install();
  mat.customProgramCacheKey = () => 'heat:' + (attr ? 'a' : '') + (lit ? 'l' : '') + (far ? 'f' : '') + (mat.defines && mat.defines.USE_CSM ? ':csm' : '');
  return install;
}
