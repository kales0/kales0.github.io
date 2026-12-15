// ENGINE EXHAUST. What comes out of a rocket nozzle in vacuum is not a cone: it is a column of glowing gas with no edge to
// it, brightest down the middle, standing shock diamonds a nozzle-width apart just behind the bell, and a tail that
// flickers and frays. So it is drawn as a VOLUME, not as shells: each engine has one closed hull (a smooth envelope a third
// wider than the gas, capped at the nozzle) whose BACK faces are drawn, one fragment for every ray that passes through it;
// that fragment walks its ray through the column in the plume's own frame and adds up the glow of a soft gaussian column
// (the plume) and a narrower one inside it (the hot core). Nothing of the hull is ever seen: the gas is gone long before its
// edge, so there are no rings, no facets and no outline from any side, astern included (the owner, 13 December, of the
// fighters' flame tongues, which were modelled: "low effort and unfinished, why is it just some polygon cones? it even is
// clipping through the engines"). The core takes the plume's tint, pale and hot, never a clipped white disc: the sum is
// eased toward a ceiling keeping its hue. Lit by nothing, added to the picture; everything that moves is done in the
// shader; every engine in one list is one draw call (a world's standing engines are one `plumes` call; a craft that flies
// carries its own, one draw for all of her engines).
//
//   plumes(list, uTime) -> Mesh        list: [{ p: Vector3 (the nozzle), d: Vector3 (unit, the way the gas goes), r, len, tint?, x?, r2? }]
import {
  CustomBlending,
  AddEquation,
  OneFactor,
  ZeroFactor,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  ShaderMaterial,
  Vector3,
} from 'three';

// radius of the gas down the plume (v: 0 at the nozzle, 1 at the tip): out of the bell, a slight swell, then a long taper.
// (The same in the shader, `prof`.)
const prof = (v) => (0.86 + 0.34 * Math.sin(Math.min(1, v * 3.2) * Math.PI)) * Math.pow(Math.max(0, 1 - v), 0.62);
// the hull: as long as the column at its longest breath, as wide as the gas at its widest ripple and then some
const HULL_LEN = 1.18,
  HULL_K = 1.6;

function hull() {
  const S = 12,
    R = 10,
    pos = [],
    idx = [];
  for (let j = 0; j <= R; j++) {
    const u = j / R,
      y = u ** 1.2 * HULL_LEN,
      w = y / HULL_LEN,
      r = HULL_K * prof(w) + 1.2 * w * w * (1 - w); // (room for the tail's whip)
    for (let i = 0; i < S; i++) {
      const a = (i / S) * 6.2832;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  for (let j = 0; j < R; j++)
    for (let i = 0; i < S; i++) {
      const a = j * S + i,
        b = j * S + ((i + 1) % S),
        c = a + S,
        d = b + S;
      idx.push(a, c, b, b, c, d); // (wound to face out)
    }
  // the cap across the nozzle (faces into the engine: seen from astern it is a back face, and closes the hull there)
  const ctr = pos.length / 3;
  pos.push(0, 0, 0);
  for (let i = 0; i < S; i++) idx.push(ctr, i, (i + 1) % S);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

export function plumeMaterial(uTime) {
  return new ShaderMaterial({
    uniforms: { uTime },
    transparent: true,
    depthWrite: false,
    side: BackSide,
    // ADDED LIGHT THAT LEAVES THE PICTURE'S ALPHA ALONE. Plain AdditiveBlending also adds the shader's alpha (1) into the
    // canvas's alpha. In a race the canvas is opaque and that changes nothing; in the menu's and the garage's car picture the
    // canvas is see-through, and every pixel of the plume's hull became opaque: a black box round the flame (the owner, 15
    // December: "there is black outlines around the flame behind the car"). Colour: one of the plume plus what is there;
    // alpha: what is there.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec4 pl;       // (seed, how many nozzle-widths long, far limit in metres, 1: out of a slot)
      attribute vec3 tint;
      varying vec3 vCam, vPos, vSc, vTint; varying float vS, vW;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position, 1.0);
        // the ray is walked in the plume's own frame: there the column is one nozzle radius wide and one long
        vCam = (inverse(m) * vec4(cameraPosition, 1.0)).xyz;
        vPos = position;
        mat3 im = mat3(instanceMatrix);
        float rr = max(length(im[0]), 1e-4);
        vSc = vec3(1.0, length(im[1]) / rr, length(im[2]) / rr);      // (a step of the walk in nozzle radii)
        vS = pl.x; vW = pl.y; vTint = tint * (pl.w > 0.5 ? 1.6 : 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
        // too far to be more than a point: not drawn. THE WHOLE BOX GOES AT ONCE (measured from its origin, not from each
        // corner): a box with some corners kept and some thrown out is a triangle stretched to a point far outside the
        // picture, and with the depth buffer running from 0 to 1 (Graphics: the reversed buffer) that is a thin bright line
        // across the screen (seen from the seat on Dreadnought at s 3030)
        if (distance(cameraPosition, (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz) > pl.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vCam, vPos, vSc, vTint; varying float vS, vW;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      // (no pow() of a base that can reach zero: it comes back as not-a-number on some drivers)
      float prof(float v) { return (0.86 + 0.34 * sin(min(1.0, v * 3.2) * 3.14159)) * exp(0.62 * log(max(1.0 - v, 1e-4))); }
      void main() {
        float t = uTime, s = vS;
        vec3 d = vPos - vCam;      // from the eye to this back face: the ray ends here
        // where the ray comes into the column's bounds: a cylinder round the axis, from the nozzle plane to the tip
        float t0 = 0.0, RB = ${(HULL_K * 1.05 + 0.1).toFixed(3)};
        float qa = dot(d.xz, d.xz), qb = dot(vCam.xz, d.xz), qc = dot(vCam.xz, vCam.xz) - RB * RB, disc = qb * qb - qa * qc;
        if (qa > 1e-8 && disc > 0.0) t0 = max(t0, (-qb - sqrt(disc)) / qa);
        if (abs(d.y) > 1e-6) t0 = max(t0, min(-vCam.y / d.y, (${HULL_LEN.toFixed(2)} - vCam.y) / d.y));
        t0 = clamp(t0, 0.0, 1.0);
        // the whole column breathes
        float beat = 1.0 + 0.07 * sin(t * 27.0 + s * 40.0) + 0.05 * sin(t * 63.0 + s * 17.0) + 0.04 * sin(t * 11.0 + s * 5.0);
        float jit = hash(gl_FragCoord.xy);
        vec3 accO = vec3(0.0), accC = vec3(0.0), mid = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < 10; i++) {
          vec3 q = vCam + d * mix(t0, 1.0, (float(i) + jit) / 10.0);
          float v = q.y / beat;
          if (v < 0.0 || v > 1.0) continue;
          // ripples run down it away from the bell; the tail whips
          vec2 xz = q.xz - v * v * 0.25 * vec2(sin(t * 9.0 + s * 21.0 + v * 6.0), cos(t * 7.3 + s * 13.0 + v * 5.0));
          float rip = 1.0 + (0.07 + 0.1 * v) * sin(v * 22.0 - t * 34.0 + s * 9.0) + 0.05 * sin(v * 51.0 - t * 77.0 + s * 3.0);
          float rr = dot(xz, xz);
          // shock diamonds: bright knots a nozzle-width apart, strongest just behind the bell
          float dc = clamp(0.5 + 0.5 * cos(v * vW * 6.2832 * 0.55 - 0.6), 0.0, 1.0), dia = dc * dc * dc * dc * dc * exp(-v * 4.2);
          float iv = 1.0 - v, along = iv * sqrt(iv) * smoothstep(0.0, 0.05, v);
          float so = 0.55 * prof(v) * rip + 1e-3, go = exp(-rr / (so * so)) * along * (0.8 + 0.7 * dia);
          accO += go * mix(vTint * 1.25, vTint * vec3(1.0, 0.42, 0.3), smoothstep(0.15, 0.95, v));
          mid += q * go; wsum += go;
          // the core: a third as wide, six tenths as long, pale and hot but of the plume's own colour
          float vc = v / 0.62;
          if (vc < 1.0) {
            float sc = 0.19 * prof(vc) * rip + 1e-3, ivc = 1.0 - vc;
            float gc = exp(-rr / (sc * sc)) * ivc * sqrt(ivc) * smoothstep(0.0, 0.1, vc) * (0.5 + 1.3 * dia);
            accC += gc * mix(mix(vTint, vec3(1.0), 0.42) * 1.35, vTint * 1.5, smoothstep(0.1, 0.9, vc));
          }
        }
        float dl = length(d * (1.0 - t0) * vSc) * 0.1;      // one step, in nozzle radii
        // gas streaming away from the nozzle: long streaks, and a faster, finer flicker over them (where most of the glow is)
        mid /= max(wsum, 1e-5);
        // (a ray that met no gas has mid = 0, and atan(0, 0) is undefined: on some drivers, and in the cloud's renderer, it is
        //  not-a-number, which turned every such pixel of the hull black, a dark box round the flame. The angle only places
        //  the streaks, so where there is no gas any angle will do.)
        float an = atan(mid.z, abs(mid.x) + abs(mid.z) > 1e-6 ? mid.x : 1.0) * 0.9549, mv = mid.y / beat;
        float st = noise(vec2(an, mv * 3.0 - t * 5.0 + s * 7.0)) * 0.6 + noise(vec2(an * 2.0 + 3.0, mv * 9.0 - t * 13.0 + s)) * 0.4;
        vec3 sum = (accO * 2.4 * (0.45 + 0.9 * st) + accC * 4.2) * dl;
        // eased toward a ceiling, keeping its hue: a long look down the column is brighter, never a clipped white disc
        float mx = max(sum.r, max(sum.g, sum.b));
        vec3 col = sum / (1.0 + mx / 2.4);
        float al = 0.85 + 0.15 * sin(t * 41.0 + s * 30.0);
        gl_FragColor = vec4(clamp(col * al, 0.0, 8.0), 1.0);
      }`,
  });
}

/** Every plume in `list` as one instanced mesh. */
export function plumes(list, uTime) {
  const n = list.length,
    geo = hull(),
    mesh = new InstancedMesh(geo, plumeMaterial(uTime), n);
  const pl = new Float32Array(n * 4),
    tint = new Float32Array(n * 3),
    M = new Matrix4(),
    X = new Vector3(),
    Z = new Vector3(),
    Y = new Vector3(),
    c = new Color();
  list.forEach((e, i) => {
    Y.copy(e.d).normalize();
    // (`x`, `r2`: a plume out of a SLOT: `x` the way the slot runs, `r` half its length, `r2` half its height)
    if (e.x) X.copy(e.x).normalize();
    else {
      X.set(1, 0, 0);
      if (Math.abs(Y.x) > 0.9) X.set(0, 0, 1);
    }
    Z.crossVectors(X, Y).normalize();
    X.crossVectors(Y, Z);
    M.makeBasis(X.clone().multiplyScalar(e.r), Y.clone().multiplyScalar(e.len), Z.clone().multiplyScalar(e.r2 ?? e.r));
    M.setPosition(e.p);
    mesh.setMatrixAt(i, M);
    pl[i * 4] = (i * 0.618034) % 1;
    pl[i * 4 + 1] = e.len / (2 * (e.r2 ?? e.r));
    pl[i * 4 + 2] = Math.max(500, e.len * 90);
    pl[i * 4 + 3] = e.x ? 1 : 0;
    const t = e.tint || [1.0, 0.56, 0.2];
    c.setRGB(t[0], t[1], t[2]);
    tint[i * 3] = c.r;
    tint[i * 3 + 1] = c.g;
    tint[i * 3 + 2] = c.b;
  });
  geo.setAttribute('pl', new InstancedBufferAttribute(pl, 4));
  geo.setAttribute('tint', new InstancedBufferAttribute(tint, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.matrixAutoUpdate = false;
  return mesh;
}
