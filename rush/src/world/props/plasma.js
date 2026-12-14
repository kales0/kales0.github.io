// A DRIVE'S JET OF PLASMA (the owner, of the freighter's engines with the soft exhaust of render/Plume.js behind them: "those
// engine plumes need more solid energy .. sorta plasma .. coming out of them, they look too much like exhaust"). Exhaust is
// gas thinning into nothing. This is a BEAM: a core with a flat top and a clean edge, nearly white, as wide as the well it
// comes out of and narrowing to a quarter of that; a thin blue sheath round it; bright knots running down it fast; two
// filaments winding round it; and it ends, it does not fade away for half its length. Drawn as a volume, as the comet and
// the exhaust are (a box's back faces, the fragment walking its ray through the box in the jet's own frame): no polygon of
// it is ever seen. Every jet of a ship in one draw.
//
//   plasmaJets(list, uTime) -> InstancedMesh     list: [{ p: Vector3, d: Vector3 (unit), r (m, the well's radius), len (m) }]
import { AdditiveBlending, BoxGeometry, FrontSide, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, Vector3 } from 'three';

const WIDE = 1.7; // the box is this many radii across, each way from the axis

export function plasmaJets(list, uTime) {
  const geo = new BoxGeometry(2, 2, 1);
  geo.translate(0, 0, 0.5);
  const mat = new ShaderMaterial({
    uniforms: { uTime },
    // (the box's FRONT faces: with its back faces, every pixel of the jet was tested against whatever stood in front of the
    //  box's far side, so seen from astern the engine's own vanes and sleeve hid the jet coming out of them and it looked
    //  drawn BEHIND the engine (the owner: "shouldn't the plasma be obscuring the engine housing a bit?"). From inside the box
    //  nothing is drawn: these are ships in the distance.)
    side: FrontSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec2 par;       // (how many radii long, a seed)
      varying vec3 vP;
      varying vec3 vO;
      varying vec2 vPar;
      varying float vDist;
      void main() {
        mat4 M = modelMatrix * instanceMatrix;
        vDist = distance((M * vec4(0.0, 0.0, 0.3, 1.0)).xyz, cameraPosition);
        vP = position;
        vO = (inverse(M) * vec4(cameraPosition, 1.0)).xyz;
        vPar = par;
        gl_Position = projectionMatrix * viewMatrix * M * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      varying vec3 vP;
      varying vec3 vO;
      varying vec2 vPar;
      varying float vDist;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 jet(vec3 p) {
        float z = p.z, L = vPar.x, sd = vPar.y * 6.2832;
        float rr = length(p.xy) * ${WIDE.toFixed(2)} / mix(1.0, 0.26, pow(clamp(z, 0.0, 1.0), 0.8));      // radii from the axis, the beam narrowing
        float ends = smoothstep(0.0, 0.015, z) * smoothstep(1.0, 0.8, z);
        float knot = pow(0.5 + 0.5 * sin(z * L * 1.25 - uTime * 16.0 + sd), 3.0);
        float core = exp(-pow(rr / 0.5, 4.0)) * (1.7 - 0.8 * z) * (0.72 + 0.6 * knot);
        float sheath = exp(-rr * rr / 0.8) * 0.3 * (1.0 - z);
        float a = atan(p.y, p.x);
        float fil = pow(0.5 + 0.5 * cos(2.0 * a - z * L * 0.8 + uTime * 6.0 + sd), 10.0) * exp(-((rr - 0.68) / 0.16) * ((rr - 0.68) / 0.16)) * (1.0 - z) * 1.3;
        // the mouth: a bloom of light where it leaves the well, wide enough to spill over the well's rim
        float mouth = exp(-z * L * 0.8) * exp(-rr * rr / 0.55) * 0.9;
        return (vec3(0.78, 0.95, 1.25) * (core + mouth * 0.6) + vec3(0.16, 0.5, 1.6) * (sheath + fil + mouth * 0.5)) * ends * smoothstep(1.66, 1.2, rr); // (nothing of it reaches the box's walls: it showed as a square of light)
      }
      void main() {
        vec3 rd = vP - vO;
        // metres are not the same along and across the box: lengths are measured in radii
        vec3 sc = vec3(${WIDE.toFixed(2)}, ${WIDE.toFixed(2)}, vPar.x);
        float unit = length(normalize(rd) * sc);
        rd = normalize(rd);
        vec3 inv = 1.0 / rd, t0 = (vec3(-1.0, -1.0, 0.0) - vO) * inv, t1 = (vec3(1.0, 1.0, 1.0) - vO) * inv, lo = min(t0, t1), hi = max(t0, t1);
        float tn = max(max(lo.x, lo.y), max(lo.z, 0.0)), tf = min(hi.x, min(hi.y, hi.z));
        if (tf <= tn) discard;
        // crowd the samples round the point of the ray nearest the axis
        float tc = clamp(-dot(vO.xy, rd.xy) / max(dot(rd.xy, rd.xy), 1e-6), tn, tf);
        // (a jet a long way off is a few pixels wide: ten samples are as good as twenty-eight there)
        const int N = 28;
        int n = vDist > 1100.0 ? 10 : vDist > 500.0 ? 16 : N;
        float jit = hash(gl_FragCoord.xy);
        vec3 acc = vec3(0.0);
        for (int i = 0; i < N; i++) {
          if (i >= n) break;
          float x = (float(i) + jit) / float(n) * 2.0 - 1.0;
          float span = x < 0.0 ? tc - tn : tf - tc;
          acc += jet(vO + rd * (tc + span * x * (0.2 + 0.8 * x * x))) * span * (0.2 + 2.4 * x * x) * (2.0 / float(n));
        }
        acc *= unit * 1.5;
        // (never a number that is not one: a sample a hair outside the box gave pow() a negative base, and the pixel went
        //  BLACK, a square of it at the mouth of each well)
        acc = max(acc, vec3(0.0));
        float m = max(acc.r, max(acc.g, acc.b));
        acc *= (1.0 - exp(-m)) / max(m, 1e-4) * 3.4;
        if (!(acc.r >= 0.0 && acc.g >= 0.0 && acc.b >= 0.0)) discard;
        gl_FragColor = vec4(acc, 1.0);
      }
    `,
  });
  const mesh = new InstancedMesh(geo, mat, list.length),
    par = new Float32Array(list.length * 2),
    M = new Matrix4(),
    X = new Vector3(),
    Y = new Vector3(),
    Z = new Vector3();
  const local = [];
  list.forEach((e, i) => {
    Z.copy(e.d).normalize();
    X.set(1, 0, 0);
    if (Math.abs(Z.x) > 0.9) X.set(0, 1, 0);
    Y.crossVectors(Z, X).normalize();
    X.crossVectors(Y, Z);
    M.makeBasis(X.clone().multiplyScalar(e.r * WIDE), Y.clone().multiplyScalar(e.r * WIDE), Z.clone().multiplyScalar(e.len));
    M.setPosition(e.p);
    mesh.setMatrixAt(i, M);
    par[i * 2] = e.len / e.r;
    par[i * 2 + 1] = e.seed !== undefined ? e.seed : (i * 0.618034) % 1;
    local.push(M.clone());
  });
  geo.setAttribute('par', new InstancedBufferAttribute(par, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.userData.local = local; // (each jet's matrix in its own ship's frame: `plasmaPlace` puts it on the ship that carries it)
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = 'plasma';
  return mesh;
}

// ONE DRAW FOR A WHOLE FLEET'S JETS (r14: nine flying freighters each carried their own plasma mesh, never culled: eighteen
// draws a frame wherever the camera was). Build one `plasmaJets` with every ship's jets in that ship's own frame (`seed` keeps
// each jet's own phase as it was), then each frame `plasmaPlace(mesh, k, shipMatrix, ship)` for each ship, k its first jet.
const _m = new Matrix4();
export function plasmaPlace(mesh, i, n, M) {
  const L = mesh.userData.local;
  for (let j = 0; j < n; j++) mesh.setMatrixAt(i + j, _m.multiplyMatrices(M, L[i + j]));
  mesh.instanceMatrix.needsUpdate = true;
}
