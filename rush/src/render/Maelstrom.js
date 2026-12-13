// A WHIRLPOOL: the sea turning round a hole in itself. The surface is a real funnel: a wide dish that the sea slides into,
// steepening to a throat sixty metres deep, the water running ROUND it one way (slowly at the lip, fast at the throat, as water
// does going down a drain), streaks of foam drawn out along the turning, arms of white wound in toward the middle, broken water
// at the lip where the sea goes over and froth at the throat, and nothing to be seen down the hole but dark water and a little
// cold light far down.
//
// (The owner, 13 December, of the flat disc of turning spokes that was here: "really does not look like a whirlpool to me",
//  "wouldn't a whirlpool only spin in 1 direction?", and a picture of a funnel: "like this.. is a whirlpool".)
//
// One mesh, one draw. The sea itself is not drawn where the funnel is (render/Ocean.js `uHole`) and lies flat round it (the
// world's chart of the sea: SceneryBase `seaCalm`), and the funnel's rim is laid over the sea and fades into it.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from 'three';
import { seaTextures } from './Ocean.js';

export const WHIRL = { RH: 125, RO: 137, RC: 26, LIP: 0.22 };
const { RH, RO, RC, LIP } = WHIRL,
  DW = 14,
  DC = 46,
  core = (r) => (r < RC ? 1 - (r * r) / (2 * RC * RC) : (RC * RC) / (2 * r * r)),
  CORE_RH = core(RH);
/** The height of the surface `r` metres from the middle (the sea's level is 0), and its slope. */
export function whirlHeight(r) {
  if (r >= RH) {
    // (the rim comes down to the sea as it fades into it: no step at its edge for anything that reads depth to find)
    const k = Math.min(1, (r - RH) / (RO - RH));
    return LIP - (LIP - 0.03) * k * k;
  }
  const k = 1 - r / RH;
  return LIP - (DW * k * k + DC * (core(r) - CORE_RH));
}
const slope = (r) => (r >= RH ? 0 : (2 * DW * (1 - r / RH)) / RH + DC * (r < RC ? r / (RC * RC) : (RC * RC) / (r * r * r)));

const f = (n) => n.toFixed(2);
const VERT = /* glsl */ `
attribute float aS;
varying vec3 vW; varying vec2 vL; varying float vS;
void main() {
  vL = position.xz; vS = aS;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform samplerCube uSky; uniform vec3 uSun; uniform float uTime, uDay; uniform sampler2D uGrain;
varying vec3 vW; varying vec2 vL; varying float vS;
const float RH = ${f(RH)}, RO = ${f(RO)}, RC = ${f(RC)};
void main() {
  float r = length(vL), a = atan(vL.y, vL.x);
  vec2 rh = vL / max(r, 1e-3), th = vec2(-rh.y, rh.x);
  // (the angle has a seam where it wraps; its rate of change across the screen is taken from whichever of two angles has no seam here)
  float a2 = atan(-vL.y, -vL.x);
  vec2 dA = abs(a) < 1.6 ? vec2(dFdx(a), dFdy(a)) : vec2(dFdx(a2), dFdy(a2));
  // THE TURNING, all one way: how fast the water goes round at this distance (radians a second)
  float om = 0.62 / (1.0 + pow(r / 34.0 + 1e-4, 1.6)), om0 = 0.06;
  // what the water carries is drawn out along the turning. Two copies of the pattern, each wound up for nine seconds and then
  // begun again while the other is at its clearest, so it shears as water does and never winds itself into a blur.
  float T = 9.0, p1 = fract(uTime / T), p2 = fract(uTime / T + 0.5), w1 = 1.0 - abs(2.0 * p1 - 1.0), w2 = 1.0 - w1;
  float rr = pow(max(r, 1e-3), 0.82);
  float f1 = a - om0 * uTime - (om - om0) * T * p1, f2 = a - om0 * uTime - (om - om0) * T * p2 + 2.1;
  vec2 dvx = vec2(dFdx(rr), dFdy(rr));
  vec2 u1 = vec2(f1 * 0.63662, rr / 7.5), u2 = vec2(f2 * 0.63662, rr / 7.5 + 0.37);        // (four repeats to the turn)
  vec4 g1 = textureGrad(uGrain, u1, vec2(dA.x * 0.63662, dvx.x / 7.5), vec2(dA.y * 0.63662, dvx.y / 7.5));
  vec4 g2 = textureGrad(uGrain, u2, vec2(dA.x * 0.63662, dvx.x / 7.5), vec2(dA.y * 0.63662, dvx.y / 7.5));
  vec4 g = g1 * w1 + g2 * w2;
  // (and fine lines running round, eight repeats to the turn: long thin streaks, which are most of what is seen)
  vec2 v1 = vec2(f1 * 1.27324, rr / 2.1), v2 = vec2(f2 * 1.27324, rr / 2.1 + 0.61);
  float l1 = textureGrad(uGrain, v1, vec2(dA.x * 1.27324, dvx.x / 2.1), vec2(dA.y * 1.27324, dvx.y / 2.1)).a;
  float l2 = textureGrad(uGrain, v2, vec2(dA.x * 1.27324, dvx.x / 2.1), vec2(dA.y * 1.27324, dvx.y / 2.1)).a;
  float lines = l1 * w1 + l2 * w2;

  // the surface: the funnel's own slope, roughened by what runs on it
  vec2 rough = (g.rg - 0.5) * 0.7;
  vec3 N = normalize(vec3(-vS * rh.x + rough.x * th.x + rough.y * rh.x, 1.0, -vS * rh.y + rough.x * th.y + rough.y * rh.y));
  vec3 toCam = cameraPosition - vW; float dist = length(toCam); vec3 V = toCam / dist;
  float ndv = max(dot(N, V), 0.0), fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; R = normalize(R);
  vec3 refl = textureCube(uSky, R, 1.5).rgb;
  float down = clamp(-vW.y / 58.0, 0.0, 1.0);                      // how far down the hole
  float facing = clamp(dot(N, normalize(vec3(uSun.x, 0.35, uSun.z))) * 0.5 + 0.5, 0.0, 1.0);
  vec3 water = mix(vec3(0.010, 0.085, 0.13), vec3(0.03, 0.30, 0.33), facing * facing);
  water = mix(water, vec3(0.002, 0.012, 0.022), smoothstep(0.06, 0.8, down));
  vec3 col = mix(water * uDay, refl * (1.0 - 0.9 * smoothstep(0.2, 0.85, down)), fres);

  // THE WHITE. Arms wound in toward the middle (the inner water leads, so they trail); the broken water at the lip; the froth
  // where it steepens into the throat. All of it torn into streaks by the grain the water carries.
  float inward = 1.0 - smoothstep(RC, RH, r);
  float arms = smoothstep(0.3, 0.95, 0.5 + 0.5 * sin(3.0 * (a - 0.11 * uTime) + 6.4 * log(r + 14.0)));
  float lip = smoothstep(RH * 0.7, RH * 0.9, r) * (1.0 - smoothstep(RH * 0.96, RO, r));
  float throat = smoothstep(RC * 2.9, RC * 1.3, r);
  // how much of the water is white here; then the streaks the water carries say which of it
  float much = clamp(0.05 + 0.4 * arms * (0.4 + 0.6 * inward) + 0.3 * lip + 0.3 * throat + (g.b - 0.5) * 0.55, 0.0, 0.85);
  float carried = lines * 0.62 + g.a * 0.38;
  float foam = smoothstep(1.0 - much - 0.1, 1.0 - much + 0.1, carried + 0.06);
  foam *= 1.0 - smoothstep(0.74, 0.97, down);
  float streak = smoothstep(0.4, 0.68, g.b);
  vec3 amb = textureCube(uSky, vec3(0.0, 1.0, 0.0), 5.0).rgb;
  vec3 white = vec3(0.9, 0.95, 0.96) * (amb * 0.8 + vec3(1.0, 0.88, 0.72) * 0.5 * uDay) * (1.0 - 0.72 * smoothstep(0.1, 0.9, down));
  // AFTER DARK THE CHURNED WATER SHINES: this sea has its own cold light in it wherever it is beaten white (the wakes of the
  // junks have it too), most where it is beaten hardest. Without it a whirlpool at nightfall is a black hole in black water.
  float night = 1.0 - smoothstep(0.08, 0.45, uDay);
  white += vec3(0.05, 0.42, 0.5) * night * (0.3 + 0.7 * inward) * (1.0 - 0.55 * smoothstep(0.3, 0.95, down));
  col = mix(col, white, foam * 0.9);
  // far down, a little cold light: the only thing in the hole
  col += vec3(0.008, 0.085, 0.11) * smoothstep(0.55, 1.0, down) * (0.6 + 0.4 * streak) * (1.0 + 3.5 * night);
  float sun = pow(max(dot(R, uSun), 0.0), 420.0) * 60.0 + pow(max(dot(R, uSun), 0.0), 40.0) * 0.9;
  col += vec3(1.0, 0.70, 0.38) * sun * fres * 2.2 * mix(0.25, 1.0, uDay) * (1.0 - smoothstep(0.1, 0.5, down));
  // the rim fades into the sea it lies on, keeping its white a little further out than its water
  float edge = 1.0 - smoothstep(RH * 0.98, RO, r);
  gl_FragColor = vec4(col, edge * mix(0.75, 1.0, max(foam, step(r, RH * 0.98))));
}`;

export class Maelstrom {
  /** @param sky the sky's cube map, @param sun its direction, @param day how light the sea is (the sky preset's `seaLight`) */
  constructor(x, z, sky, sun, day = 1) {
    const SEG = 128,
      RINGS = 72,
      pos = new Float32Array((1 + RINGS * SEG) * 3),
      sl = new Float32Array(1 + RINGS * SEG),
      idx = [];
    pos[1] = whirlHeight(0);
    let v = 1;
    for (let j = 1; j <= RINGS; j++) {
      const r = RO * Math.pow(j / RINGS, 1.45),
        y = whirlHeight(r),
        s = slope(r);
      for (let i = 0; i < SEG; i++, v++) {
        const a = (i / SEG) * 6.283185307;
        pos[v * 3] = Math.cos(a) * r;
        pos[v * 3 + 1] = y;
        pos[v * 3 + 2] = Math.sin(a) * r;
        sl[v] = s;
      }
    }
    for (let i = 0; i < SEG; i++) idx.push(0, 1 + ((i + 1) % SEG), 1 + i);
    for (let j = 0; j + 1 < RINGS; j++) {
      const a = 1 + j * SEG,
        b = a + SEG;
      for (let i = 0; i < SEG; i++) {
        const i1 = (i + 1) % SEG;
        idx.push(a + i, a + i1, b + i, a + i1, b + i1, b + i);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aS', new BufferAttribute(sl, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      uniforms: {
        uSky: { value: sky },
        uSun: { value: sun },
        uTime: { value: 0 },
        uDay: { value: day },
        uGrain: { value: seaTextures().ripple },
      },
    });
    this.mesh = new Mesh(g, this.material);
    this.mesh.position.set(x, 0, z);
    this.mesh.renderOrder = -850; // (the first of what is drawn after the solid world: the foam on the sea round it goes over it)
    this.mesh.name = 'maelstrom';
    /** Inside this radius the sea itself must not be drawn: the funnel is under its level there. */
    let lo = 0,
      hi = RH;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (whirlHeight(m) < 0.03) lo = m;
      else hi = m;
    }
    this.hole = lo;
  }
}
