// THE FIELD OVER STARFALL'S STANDS. The stands are open to space (the owner: "why are the audiences .. encased in solid boxes?
// .. just add a forcefield protecting them .. they need to be able to see and if I can't see them they are just wasting
// compute"), and what holds their air in is a field between the five ribs of the prop `gallery`: a vault, a quarter of an
// ellipse from the front sill up and over to the head of the back wall, closed by a fan at each end. It is LIGHT ADDED to the
// picture and nothing else (the prop kit's glow is opaque: a "faint" pane made of it was a black wall, which is what the old
// glazing was): all but nothing square on, so the crowd is seen through it; brighter where it is seen edge on (its rim); a
// fine honeycomb in it, which fades out with distance instead of shimmering; and a slow pulse climbing it from the emitters.
// Every stand in one draw.
//
//   standField(list, uTime) -> InstancedMesh      list: [Matrix4] (each stand's place: the prop's own frame)
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, ShaderMaterial } from 'three';

// the vault, as in the prop: semi-axes A (along z) and B (up), centred at (Y0, Z0); HALF its length along x
export const FIELD = { A: 20.6, B: 14.6, Y0: 0.4, Z0: -18.4, HALF: 22.62 }; // (the end fans stand just outside the stand's stepped sides: at 22.2 they lay in the faces of those, and the two fought for the same pixels)

function shell() {
  const { A, B, Y0, Z0, HALF } = FIELD,
    S = 24,
    pos = [],
    nor = [],
    uv = [],
    idx = [];
  let arcLen = 0;
  const pts = [];
  for (let j = 0; j <= S; j++) {
    const q = (j / S) * (Math.PI / 2),
      y = Y0 + B * Math.sin(q),
      z = Z0 + A * Math.cos(q);
    if (j) arcLen += Math.hypot(y - pts[j - 1][0], z - pts[j - 1][1]);
    const ny = Math.sin(q) / B,
      nz = Math.cos(q) / A,
      nl = Math.hypot(ny, nz);
    pts.push([y, z, arcLen, ny / nl, nz / nl]);
  }
  // the vault (uv in metres: along the stand, up the arc)
  for (let j = 0; j <= S; j++)
    for (const e of [-1, 1]) {
      pos.push(e * HALF, pts[j][0], pts[j][1]);
      nor.push(0, pts[j][3], pts[j][4]);
      uv.push(e * HALF, pts[j][2]);
    }
  for (let j = 0; j < S; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  // a fan at each end (uv in metres in its own plane, well away from the vault's so the honeycomb does not line up)
  for (const e of [-1, 1]) {
    const c = pos.length / 3;
    pos.push(e * HALF, Y0, Z0);
    nor.push(e, 0, 0);
    uv.push(100 + Z0, Y0);
    for (let j = 0; j <= S; j++) {
      pos.push(e * HALF, pts[j][0], pts[j][1]);
      nor.push(e, 0, 0);
      uv.push(100 + pts[j][1], pts[j][0]);
    }
    for (let j = 0; j < S; j++) idx.push(c, c + 1 + j, c + 2 + j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function field(geo, list, uTime) {
  const mat = new ShaderMaterial({
    uniforms: { uTime },
    side: DoubleSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      // distance to the nearest edge of a honeycomb of cells c metres across (0 on an edge)
      float hexEdge(vec2 p, float c) {
        p /= c;
        vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
        vec2 a = mod(p, r) - h, b = mod(p - h, r) - h;
        vec2 g = dot(a, a) < dot(b, b) ? a : b;
        g = abs(g);
        return (0.5 - max(g.x, g.x * 0.5 + g.y * 0.8660254)) * c;
      }
      void main() {
        float dist = length(vV);
        float ndv = abs(dot(normalize(vN), vV / dist));
        float rim = pow(max(1.0 - ndv, 0.0), 3.0);                                   // seen edge on: the field's skin
        float e = hexEdge(vUv, 1.6);
        float w = max(fwidth(vUv.x), fwidth(vUv.y));                       // metres a pixel here
        float line = (1.0 - smoothstep(0.0, 0.05 + w * 1.2, e)) * (1.0 - smoothstep(0.12, 0.5, w));   // (gone before it could shimmer)
        float pulse = pow(0.5 + 0.5 * sin(vUv.y * 0.42 - uTime * 1.3), 12.0);     // a band of light climbing from the sill
        float glint = pow(0.5 + 0.5 * sin(vUv.x * 0.23 + vUv.y * 0.31 + uTime * 0.6), 6.0);
        float a = 0.012 + rim * 0.34 + line * (0.05 + 0.1 * pulse + 0.05 * glint) + pulse * 0.022;
        a *= 1.0 - smoothstep(1500.0, 2600.0, dist);
        gl_FragColor = vec4(vec3(0.22, 1.25, 1.6) * a, 1.0);
      }
    `,
  });
  const m = new InstancedMesh(geo, mat, list.length);
  list.forEach((M, i) => m.setMatrixAt(i, M));
  m.instanceMatrix.needsUpdate = true;
  m.name = 'standfield';
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}

/** The vault over a `gallery` (the stands at the start). */
export function standField(list, uTime) {
  return field(shell(), list, uTime);
}

// THE DOME OVER A HOVERING STAND (the prop `saucer`: the owner, after the galleries got their field: "I see random stands in
// the map in other spots that you did not match"). Those stand on a disc open to space all round, so their field is a dome
// over the whole deck, rim to rim, high enough to clear the canopy: the same light, honeycomb and pulse.
function dome(R, H, Y0) {
  const S = 10,
    T = 40,
    pos = [],
    nor = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= S; j++) {
    const f = (j / S) * (Math.PI / 2),
      c = Math.cos(f),
      s = Math.sin(f);
    for (let i = 0; i <= T; i++) {
      const a = (i / T) * Math.PI * 2,
        nx = (c * Math.cos(a)) / R,
        ny = s / H,
        nz = (c * Math.sin(a)) / R,
        nl = Math.hypot(nx, ny, nz);
      pos.push(R * c * Math.cos(a), Y0 + H * s, R * c * Math.sin(a));
      nor.push(nx / nl, ny / nl, nz / nl);
      uv.push((i / T) * Math.PI * 2 * R * (0.35 + 0.65 * c), f * (R + H) * 0.5);
    }
  }
  for (let j = 0; j < S; j++)
    for (let i = 0; i < T; i++) {
      const a = j * (T + 1) + i,
        b = a + T + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
export function standDome(list, uTime, R = 18.9, H = 12.5, Y0 = -0.4) {
  return field(dome(R, H, Y0), list, uTime);
}
