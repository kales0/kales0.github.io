// A COMET (Starfall). The owner, of the old one, a rock with two glowing cones behind it: "they are just a glowing cone.. like
// didn't even try". What a comet is, seen from a few kilometres: a small dark nucleus lost in its own COMA (a ball of gas,
// green-white, squeezed on the sunward side and drawn out behind), and TWO tails, neither of them a shape with an edge:
//   - the ION tail: thin, straight, blue, dead away from the sun, knots and kinks running down it;
//   - the DUST tail: broad, pale cream, fanning out and curving off to the side the comet has come from, streaked.
// (In nature both point away from the sun. HERE THEY TRAIL: the owner, 13 December, "comets fly in a direction that does not
//  put their tail behind their momentum, and they look silly .. the tail trailing behind their motion". The mover flies the
//  comet nose first along its frame's +Z, so the tails, along -Z, stream behind it; `uLag` bends the dust tail.)
//
// It is drawn as a VOLUME, as the engines' exhaust is (render/Plume.js): one box round the whole comet whose back faces are
// drawn; every fragment walks its ray through the box in the comet's own frame and adds up the glow of the gas it passes
// through. Nothing of the box is ever seen: the gas has faded to nothing well inside it. Added to the picture, lit by
// nothing, writes no depth; the nucleus (the prop `comet`, a two-lobed rock) is drawn first and sits inside the coma.
//
//   cometTail(uTime) -> Mesh     in the comet's frame: the nucleus at the origin, its way along +Z, the tails along -Z.
//                                 mesh.material.uniforms.uLag.value (Vector3, in that frame): the way the dust tail curves.
import { AdditiveBlending, BackSide, BoxGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';

// the box, in the comet's own metres (the mover scales the whole comet up)
const B0 = [-125, -125, -470],
  B1 = [125, 125, 46];

export function cometTail(uTime) {
  const g = new BoxGeometry(B1[0] - B0[0], B1[1] - B0[1], B1[2] - B0[2]);
  g.translate((B0[0] + B1[0]) / 2, (B0[1] + B1[1]) / 2, (B0[2] + B1[2]) / 2);
  const mat = new ShaderMaterial({
    uniforms: { uTime, uLag: { value: new Vector3(1, 0, 0) } },
    side: BackSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vO;
      void main() {
        vP = position;
        vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;      // the eye, in the comet's frame
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uLag;
      varying vec3 vP;
      varying vec3 vO;
      const vec3 B0 = vec3(${B0.map((v) => v.toFixed(1)).join(', ')}), B1 = vec3(${B1.map((v) => v.toFixed(1)).join(', ')});
      const vec3 COMA = vec3(0.55, 1.25, 0.95), ION = vec3(0.32, 0.72, 1.65), DUST = vec3(1.25, 1.08, 0.8);
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      // the glow of the gas at a point of the comet's frame
      vec3 gas(vec3 p) {
        float u = max(-p.z, 0.0);                                         // metres down the tails
        float end = smoothstep(462.0, 210.0, u);                          // (both are gone before the box is)
        // the coma: squeezed towards the sun, drawn out behind; a small hot heart in a wide faint ball
        float rc = length(p * vec3(1.0, 1.0, p.z > 0.0 ? 1.7 : 0.5));
        vec3 c = COMA * (exp(-rc * rc / 420.0) * 0.8 + exp(-rc * rc / 44.0) * 2.6);
        // the ion tail: thin and straight, widening a little, wavering more the further out, knots running down it
        float si = 3.0 + u * 0.034;
        vec2 wi = vec2(sin(u * 0.021 - uTime * 0.9), cos(u * 0.017 - uTime * 0.7)) * u * 0.011;
        float ri = length(p.xy - wi);
        float kn = 0.5 + 1.0 * noise(vec3(p.xy * 0.11, u * 0.034 - uTime * 1.5));
        float di = exp(-ri * ri / (si * si)) * kn * smoothstep(0.0, 14.0, u) * exp(-u / 240.0) * (5.6 / si);
        // (two faint streamers beside it, as the gas is combed out by the solar wind)
        float a = atan(p.y, p.x), rr = length(p.xy);
        float sr = 5.0 + u * 0.085;
        di += exp(-(rr - sr) * (rr - sr) / (si * si * 0.5)) * pow(0.5 + 0.5 * cos(a * 2.0 + 0.7 + u * 0.004), 6.0) * smoothstep(20.0, 60.0, u) * exp(-u / 150.0) * (2.2 / si);
        // the dust tail: a broad fan, curving off the way the comet has come from, streaked along its length
        vec2 q = p.xy - uLag.xy * (u * u * 0.00042);
        float sd = 6.0 + u * 0.075;
        vec2 ql = vec2(dot(q, uLag.xy), dot(q, vec2(-uLag.y, uLag.x)));     // along the curve, and across it
        float rd2 = ql.x * ql.x / (sd * sd * 2.2) + ql.y * ql.y / (sd * sd * 0.6);
        float st = 0.45 + 0.9 * noise(vec3(ql.y * 0.16, ql.x * 0.03, u * 0.011 - uTime * 0.22));
        float dd = exp(-rd2) * st * smoothstep(0.0, 24.0, u) * exp(-u / 175.0) * (5.2 / sd);
        return c + (ION * di + DUST * dd) * end;
      }
      void main() {
        vec3 rd = normalize(vP - vO), inv = 1.0 / rd;
        vec3 t0 = (B0 - vO) * inv, t1 = (B1 - vO) * inv, lo = min(t0, t1), hi = max(t0, t1);
        float tn = max(max(lo.x, lo.y), max(lo.z, 0.0)), tf = min(hi.x, min(hi.y, hi.z));
        if (tf <= tn) discard;
        // the samples crowd round the point of the ray nearest the comet's axis, where the thin things are
        float tc = clamp(-dot(vO.xy, rd.xy) / max(dot(rd.xy, rd.xy), 1e-5), tn, tf);
        const int N = 40;
        float jit = hash(vec3(gl_FragCoord.xy, 7.0));
        vec3 acc = vec3(0.0);
        for (int i = 0; i < N; i++) {
          float x = (float(i) + jit) / float(N) * 2.0 - 1.0;
          float span = x < 0.0 ? tc - tn : tf - tc;
          float t = tc + span * x * (0.15 + 0.85 * x * x);
          acc += gas(vO + rd * t) * span * (0.15 + 2.55 * x * x) * (2.0 / float(N));
        }
        acc *= 0.05;
        // (never a clipped white: the sum is eased towards a ceiling, keeping its hue)
        float m = max(acc.r, max(acc.g, acc.b));
        acc *= (1.0 - exp(-m)) / max(m, 1e-4) * 2.3;
        gl_FragColor = vec4(acc, 1.0);
      }
    `,
  });
  const m = new Mesh(g, mat);
  m.name = 'comettail';
  m.renderOrder = 4;
  return m;
}
