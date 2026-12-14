// A SHIP'S SMALL LIGHTS THAT BLINK (the owner: "subtle lights .. little tiny ones, some solid some very slow blinking .. chose
// their spots intentionally .. think mechanically and how other things may do running lights"). The steady ones are part of
// the ship's own prop (tiny lamps of the kit's glow). The ones that blink cannot be (the kit's glow does not change), so
// they are points of light added to each ship that flies: a soft disc each, sized in metres, slowly swelling and fading.
//
//   shipLights(list, uTime) -> Points     list: [{ p: [x, y, z], c: [r, g, b], size (m), period (s), phase (0..1) }]
import { PX } from '../../core/Px.js';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3 } from 'three';

export function shipLights(list, uTime) {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      list.flatMap((l) => l.p),
      3,
    ),
  );
  g.setAttribute(
    'color',
    new Float32BufferAttribute(
      list.flatMap((l) => l.c),
      3,
    ),
  );
  g.setAttribute(
    'par',
    new Float32BufferAttribute(
      list.flatMap((l) => [l.size * (l.scale || 1), l.period, l.phase || 0]),
      3,
    ),
  );
  const m = new Points(
    g,
    new ShaderMaterial({
      uniforms: { uPxK: PX, uTime },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 color;
        attribute vec3 par;
        uniform float uTime;
        varying vec3 vC;
        uniform float uPxK; void main() {
          // (a slow breath: dark most of the time, a soft swell once a period)
          float a = par.y > 0.0 ? pow(0.5 + 0.5 * sin(6.2832 * (uTime / par.y + par.z)), 5.0) : 1.0;
          vC = color * a;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (clamp(par.x * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * 700.0 / max(1.0, -mv.z), 2.0, 48.0)) * uPxK;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec3 vC;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          float d = dot(q, q);
          if (d > 1.0) discard;
          gl_FragColor = vec4(vC * (exp(-d * 5.0) * 1.2 + exp(-d * 40.0) * 1.5), 1.0);
        }
      `,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  m.name = 'shiplights';
  m.userData.local = list.map((l) => new Vector3(l.p[0], l.p[1], l.p[2]));
  return m;
}

// ONE DRAW FOR A WHOLE FLEET'S LIGHTS (r14): one `shipLights` with every ship's lamps in that ship's own frame, each lamp's
// `scale` the scale of its ship (the size is in metres of the ship, as when the points rode on her group), then each frame
// `lightsPlace(points, k, n, shipMatrix)`: lamps k .. k+n-1 put where that ship is now.
const _v = new Vector3();
export function lightsPlace(m, i, n, M) {
  const L = m.userData.local,
    a = m.geometry.attributes.position;
  for (let j = i; j < i + n; j++) {
    _v.copy(L[j]).applyMatrix4(M);
    a.setXYZ(j, _v.x, _v.y, _v.z);
  }
  a.needsUpdate = true;
}
