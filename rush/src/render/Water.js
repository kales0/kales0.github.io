// WATER. One system for everything wet: the river you drive in, the river round it, what goes over an edge, what stands up
// out of it, and what a car does to it.
//
// How it is done is how shipped games do it, not how a shader toy does it:
//  · The surface is TEXTURES, baked once at load: a tiling normal map of wavelets, a foam and caustics sheet. Sampling a
//    mip-mapped texture is cheaper than working noise out per pixel and, unlike that, does not crawl and sparkle at a distance.
//  · It FLOWS by flow mapping (Vlachos, "Water Flow in Portal 2", SIGGRAPH 2010): the normal map is carried along by the
//    current, at one speed from bank to bank (it ran half as fast again in mid-stream once, and on a hill the middle visibly
//    outran the sides) and faster where it goes over an edge, in two layers half a cycle apart cross-faded so the stretch
//    never shows.
//  · It is LIT as water: Fresnel between what is reflected (the sky's own cube map) and what is seen through it (the bed,
//    with caustics moving on it, tinted and dimmed by the depth of water over it: Beer–Lambert), a hard sun glint, light
//    coming through the backs of the waves, and foam that is its own matte white.
//  · FOAM is a texture eroded by an amount, not a colour faded in: thin foam is a few bubbles, thick foam closes over. It
//    gathers at the banks, drifts in patches, covers falling water, and is left behind by whatever goes through.
//  · What goes through it writes into an INTERACTION MAP (WaterInteraction): a small render target that follows the player,
//    in which every car on the water stamps foam each frame and the foam spreads and dies away. The water reads it. That
//    is the wake: it lies where the car actually went, round bends, behind every car.
// Coordinates are metres: x across the flow, y along it. Water runs towards smaller y.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  RGBAFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  CustomBlending,
  MaxEquation,
  OneFactor,
} from 'three';

// ── the baked sheets ───────────────────────────────────────────────────────────────────────────────────────────────
let BAKED = null;
function baked() {
  if (BAKED) return BAKED;
  const S = 256,
    wrap = (a, p) => ((a % p) + p) % p,
    ss = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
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
  // heights of the wavelets: rounded swell with sharper crests on it; the normal map is their slope
  const H = new Float32Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = (i / S) * 8,
        y = (j / S) * 8;
      H[j * S + i] = fbm(x, y, 8, 1, 5) * 0.6 + (1 - Math.abs(2 * fbm(x, y, 8, 9, 4) - 1)) * 0.4;
    }
  const N = new Uint8Array(S * S * 4),
    F = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const o = (j * S + i) * 4,
        x = i / S,
        y = j / S,
        at = (a, b) => H[wrap(b, S) * S + wrap(a, S)];
      let nx = (at(i - 1, j) - at(i + 1, j)) * 11,
        ny = (at(i, j - 1) - at(i, j + 1)) * 11;
      const l = Math.hypot(nx, ny, 1);
      nx /= l;
      ny /= l;
      N[o] = (nx * 0.5 + 0.5) * 255;
      N[o + 1] = (ny * 0.5 + 0.5) * 255;
      N[o + 2] = H[j * S + i] * 255;
      N[o + 3] = fbm(x * 4, y * 4, 4, 77, 3) * 255;
      // foam: a web of bubble walls at two sizes, a smooth sheet to erode by; and caustics (a finer, sharper web, warped)
      const w1 = 1 - ss(0.02, 0.24, cell(x * 9, y * 9, 9, 3)),
        w2 = 1 - ss(0.03, 0.3, cell(x * 23, y * 23, 23, 5)),
        sm = fbm(x * 5, y * 5, 5, 41, 5);
      const wx = x * 7 + (fbm(x * 6, y * 6, 6, 51, 3) - 0.5) * 0.7,
        wy = y * 7 + (fbm(x * 6, y * 6, 6, 61, 3) - 0.5) * 0.7,
        ca = Math.pow(1 - ss(0, 0.42, cell(wx, wy, 7, 13)), 2.6);
      F[o] = Math.min(1, w1 * 0.85 + sm * 0.3) * 255;
      F[o + 1] = Math.min(1, w2 * 0.8 + sm * 0.25) * 255;
      F[o + 2] = sm * 255;
      F[o + 3] = ca * 255;
    }
  const mk = (d) => {
    const t = new DataTexture(d, S, S, RGBAFormat);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  return (BAKED = { nrm: { value: mk(N) }, foam: { value: mk(F) } });
}

// ── what goes through the water ────────────────────────────────────────────────────────────────────────────────────
/** The interaction map every water material reads: the texture, and (x0, z0, span, live) of the square of world it covers. */
export const WATER_FX = { uFx: { value: null }, uFxBox: { value: new Vector4(0, 0, 1, 0) } };
/**
 * Foam left on the water by whatever goes through it. A square of world `span` metres across, centred near the player
 * and stepped a whole texel at a time, kept in a pair of small render targets: each frame the old one is copied across
 * (shifted by however far the square moved, spread a little, faded a little) and the frame's stamps are added on top.
 * One fullscreen pass on a small target (512² unless asked otherwise: 28 cm of water to a texel over 144 m) and a handful of
 * points: nothing, on any GPU.
 */
export class WaterInteraction {
  constructor(device, size = 512, span = 144) {
    this.size = size;
    this.span = span;
    this.cur = 0;
    this.cx = 0;
    this.cz = 0;
    this.max = 320;
    this.rt = [0, 1].map(
      () => device.target(size, size, { color: 'half' }), // (render/device/Device.js)
    );
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.pass = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { uPrev: { value: null }, uShift: { value: new Vector4() }, uK: { value: new Vector4() } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `precision highp float; uniform sampler2D uPrev; uniform vec4 uShift, uK; varying vec2 vU;
        float tap(vec2 u){ return (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) ? 0.0 : texture2D(uPrev, u).r; }
        void main(){ vec2 u = vU + uShift.xy; float px = uShift.z, c = tap(u), b = (tap(u + vec2(px, 0.0)) + tap(u - vec2(px, 0.0)) + tap(u + vec2(0.0, px)) + tap(u - vec2(0.0, px))) * 0.25;
          c = min(1.5, mix(c, b, uK.y) * uK.x); gl_FragColor = vec4(c, c, c, 1.0); }`,
      }),
    );
    this.pass.frustumCulled = false;
    this.spos = new Float32Array(this.max * 3);
    this.sdat = new Float32Array(this.max * 2);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.spos, 3));
    g.setAttribute('sd', new BufferAttribute(this.sdat, 2));
    // (premultiplied: what a stamp adds is its strength. Without it the blend multiplied by the strength a second time, so a
    // stamp at a tenth strength added a hundredth: nothing. Once stamps were weighted by the frame, which at a high frame rate
    // makes each one faint, a wake vanished altogether on a fast machine and looked fine on a slow one.)
    // (and not added at all now, but the greater of what is there and the stamp: two wakes that cross, or a rear wheel standing in
    // the front one's line, are no whiter than one. It also makes a stamp's strength simply how white the water is under it,
    // whatever the frame rate: nothing builds up frame on frame any more.)
    this.pts = new Points(
      g,
      new ShaderMaterial({
        transparent: true,
        blending: CustomBlending,
        blendEquation: MaxEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'attribute vec2 sd; varying float vA; void main(){ vA = sd.y; gl_Position = vec4(position.xy, 0.0, 1.0); gl_PointSize = sd.x; }',
        fragmentShader:
          'precision highp float; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.3, 1.0, d)) * vA; gl_FragColor = vec4(a, a, a, a); }',
      }),
    );
    this.pts.frustumCulled = false;
    this.sceneA = new Scene();
    this.sceneA.add(this.pass);
    this.sceneB = new Scene();
    this.sceneB.add(this.pts);
    // (the two passes, drawn by the device: render/device/Device.js `draws`; their target is set each frame)
    this._passes = [
      { name: 'water-ripple', scene: this.sceneA, camera: this.cam, target: null, clear: false },
      { name: 'water-stamps', scene: this.sceneB, camera: this.cam, target: null, clear: false },
    ];
  }
  /** stamps: flat [x, z, radius in metres, strength 0…1, …] */
  /** flow: [x, z] metres a second the water is moving where the camera is. Everything in the map is carried along with it. */
  update(device, dt, cx, cz, stamps, flow = null) {
    // The map is kept in the water's own coordinates (the world's, less how far the river has carried everything so far: `dx`, `dz`),
    // so carrying it downstream costs nothing and, above all, never resamples it. (It used to be shifted a fraction of a texel
    // every frame, which blurs it a little every frame: at 144 frames a second a wake was smeared to nothing in a moment, and only
    // one that was stamped again and again in the same place, a parked car's, could be seen. In whole texels there is no blur.)
    if (flow) {
      this.dx = (this.dx || 0) + flow[0] * dt;
      this.dz = (this.dz || 0) + flow[1] * dt;
    }
    const DX = this.dx || 0,
      DZ = this.dz || 0;
    const tex = this.span / this.size,
      nx = Math.round((cx - DX) / tex) * tex,
      nz = Math.round((cz - DZ) / tex) * tex,
      src = this.rt[this.cur],
      dst = this.rt[1 - this.cur],
      u = this.pass.material.uniforms;
    u.uPrev.value = src.texture;
    u.uShift.value.set((nx - this.cx) / this.span, (nz - this.cz) / this.span, 1 / this.size, 0);
    u.uK.value.set(Math.exp(-dt / 1.2), Math.min(0.5, dt * 0.55), 0, 0); // (gone in a second or so: at racing speed anything longer is a white road a hundred metres long behind every car)
    this.cx = nx;
    this.cz = nz;
    let n = 0;
    for (let i = 0; i + 3 < stamps.length && n < this.max; i += 4, n++) {
      this.spos[n * 3] = ((stamps[i] - DX - nx) / this.span) * 2;
      this.spos[n * 3 + 1] = ((stamps[i + 1] - DZ - nz) / this.span) * 2;
      this.spos[n * 3 + 2] = 0;
      this.sdat[n * 2] = Math.max(2.4, (stamps[i + 2] * 2) / tex);
      this.sdat[n * 2 + 1] = stamps[i + 3];
    }
    const g = this.pts.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.sd.needsUpdate = true;
    g.setDrawRange(0, n);
    this._passes[0].target = this._passes[1].target = dst;
    device.draws(this._passes, n ? 2 : 1);
    this.cur = 1 - this.cur;
    WATER_FX.uFx.value = dst.texture;
    WATER_FX.uFxBox.value.set(nx + DX - this.span / 2, nz + DZ - this.span / 2, this.span, 1);
  }
  dispose() {
    for (const r of this.rt) r.dispose();
    WATER_FX.uFxBox.value.w = 0;
  }
}

// ── noise, for the one thing here that is still worked out per pixel (molten rock) ─────────────────────────────────
export const WATER_GLSL = `
float wh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float wn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
float wfbm(vec2 p){ return wn(p) * 0.55 + wn(p * 2.13 + 7.1) * 0.3 + wn(p * 4.7 + 3.3) * 0.15; }
// Molten rock, by the same noise: bright melt with plates of cooling crust riding on it, hottest in the seams between them.
// rgb, and how much of it is still liquid
vec4 lava(vec2 p, float t, vec3 A, vec3 B, vec3 F, float streaks) {
  vec2 q = vec2(p.x, p.y + t);
  float n1 = wfbm(q * vec2(0.17, 0.09)), n2 = wfbm(q * vec2(0.44, 0.2) + n1 * 1.7 + 3.1), n3 = wn(vec2(p.x * 1.4 + n2 * 1.2, (p.y + t * 1.5) * 0.3));
  float crust = smoothstep(0.50, 0.66, n1 * 0.6 + n2 * 0.4);
  float seam = pow(1.0 - min(1.0, abs(n1 * 0.6 + n2 * 0.4 - 0.5) * 7.0), 2.0);
  vec3 col = mix(A, B, smoothstep(0.25, 0.75, n2)) * (0.75 + 0.5 * n3);
  col = mix(col, F, max(seam * 0.8, smoothstep(0.72, 0.9, n3) * streaks * 0.6) * (1.0 - crust * 0.6));
  col = mix(col, A * 0.12 + vec3(0.035, 0.012, 0.02), crust * (0.78 + 0.2 * n3));
  return vec4(col, 1.0 - crust);
}
`;

// (the tangent frame of a surface from how its position and its water coordinates change from pixel to pixel: no attributes needed)
const FRAME_GLSL = `
  vec3 V = normalize(cameraPosition - vW), dpx = dFdx(vW), dpy = dFdy(vW), Ng = normalize(cross(dpx, dpy)); if (dot(Ng, V) < 0.0) Ng = -Ng;
  vec2 dux = dFdx(CO), duy = dFdy(CO); float sg = (dux.x * duy.y - dux.y * duy.x) < 0.0 ? -1.0 : 1.0;
  vec3 Tw = normalize((dpx * duy.y - dpy * dux.y) * sg + vec3(1e-7)), Bw = normalize((dpy * dux.x - dpx * duy.x) * sg + vec3(1e-7));`;

/**
 * A water material for a strip of mesh whose `uv` is (across, along).
 *   scale      [across, along] multipliers that turn uv into metres
 *   offset     added to the across coordinate before scaling (0.5 for a road's uv, which runs 0…1)
 *   speed      metres a second the water runs on the level, the same from bank to bank (1.8 times it where it falls)
 *   streaks    how much drifting foam there is, 0…1
 *   depth      metres of water in mid-stream (it shelves to 0.2 m at the banks)
 *   fade       how much of each edge fades out to nothing; 0 for none
 *   bank       how much of each edge is foam against a bank; 0 for none
 *   fallAttr   the mesh has a per-vertex `fall` (0 level … 1 falling)
 *   metres     the mesh carries `wp` = (metres across from the middle, metres along, across as −1…1 from bank to bank) and
 *              uv, scale and offset are not used: two meshes given the same `wp` and the same numbers are one sheet of water
 *   across     the water runs across the strip, not along it
 *   lava       molten rock, by the old per-pixel noise (nothing else here applies to it)
 */
export function waterMaterial(
  {
    a,
    b,
    foam = [0.9, 0.98, 0.96],
    speed = 10,
    scale = [1, 1],
    offset = 0,
    streaks = 0.5,
    alpha = 1,
    fade = 0,
    bank = 0,
    depth = 3.2,
    fallAttr = false,
    across = false,
    lava = false,
    metres = false,
    shore = true,
    tint = [1, 1, 1],
  },
  uTime,
) {
  const T = baked();
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uA: { value: new Vector3(...a) },
      uB: { value: new Vector3(...b) },
      uFoam: { value: new Vector3(...foam) },
      uTint: { value: new Vector3(...tint) },
      uK: { value: new Vector3(scale[0], scale[1], offset) },
      uS: { value: new Vector3(speed, streaks, alpha) },
      uE: { value: new Vector3(fade, bank, depth) },
      uSun: { value: new Vector3(0.4, 0.55, 0.5).normalize() },
      uEnv: { value: 0 },
    },
  ]);
  uniforms.uTime = uTime;
  uniforms.uSky = { value: null };
  uniforms.uNrm = T.nrm;
  uniforms.uFoamT = T.foam;
  uniforms.uFx = WATER_FX.uFx;
  uniforms.uFxBox = WATER_FX.uFxBox;
  const head = `precision highp float; uniform float uTime, uEnv; uniform samplerCube uSky; uniform sampler2D uNrm, uFoamT, uFx; uniform vec4 uFxBox; uniform vec3 uA, uB, uFoam, uTint, uS, uE, uSun; varying vec2 vP; varying float vFall, vX; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>`;
  return new ShaderMaterial({
    uniforms,
    fog: true,
    transparent: alpha < 1 || fade > 0,
    depthWrite: alpha >= 1 && fade <= 0,
    side: DoubleSide,
    vertexShader: `${fallAttr ? 'attribute float fall;' : ''} ${metres ? 'attribute vec3 wp;' : ''} uniform vec3 uK; varying vec2 vP; varying float vFall, vX; varying vec3 vW;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vX = ${metres ? 'wp.z' : across ? 'uv.y * uK.z' : '(uv.x - uK.z) * (uK.z > 0.0 ? 2.0 : 1.0)'}; vP = ${metres ? 'wp.xy' : across ? 'vec2(uv.y * uK.x, uv.x * uK.y)' : 'vec2((uv.x - uK.z) * uK.x, uv.y * uK.y)'}; vFall = ${fallAttr ? 'fall' : '0.0'};
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: lava
      ? `${head}
      ${WATER_GLSL}
      void main(){
        float ax = abs(vX);
        if (ax > 0.58 + 0.42 * wn(vec2((vP.y + uTime * uS.x) * 0.16, sign(vX) * 3.0 + 4.0))) discard;
        vec4 w = lava(vP, uTime * uS.x, uA, uB, uFoam, uS.y);
        gl_FragColor = vec4(w.rgb * uTint, uS.z);
        // (nothing that is not a number, and nothing brighter than the eye can take, ever leaves this shader: one such pixel a long way off is a flash across half the screen once bloom has it)
        gl_FragColor = vec4(gl_FragColor.r >= 0.0 ? min(gl_FragColor.r, 6.0) : 0.0, gl_FragColor.g >= 0.0 ? min(gl_FragColor.g, 6.0) : 0.0, gl_FragColor.b >= 0.0 ? min(gl_FragColor.b, 6.0) : 0.0, gl_FragColor.a >= 0.0 ? min(gl_FragColor.a, 1.0) : 1.0);
        #include <fog_fragment>
      }`
      : `${head}
      #define CO vP
      void main(){
        float ax = abs(vX), fall = clamp(vFall, 0.0, 1.0), t = uTime;
        // the current: one speed from bank to bank, 1.8 times it going over an edge
        float mid = uS.x * 0.8, sp = uS.x * (1.0 + fall * 0.8);      // (one speed from bank to bank: it ran half as fast again mid-stream, and on a hill the middle visibly outran the sides)
        vec2 base = vec2(vP.x, vP.y + t * mid);
        float pn = texture2D(uNrm, vP * 0.009).a, ph0 = fract(t / 2.8 + pn), ph1 = fract(ph0 + 0.5), w0 = 1.0 - abs(2.0 * ph0 - 1.0);
        vec2 d0 = vec2(0.0, (sp - mid) * 2.8 * (ph0 - 0.5)), d1 = vec2(0.0, (sp - mid) * 2.8 * (ph1 - 0.5));
        vec4 big = texture2D(uNrm, (base + d0) * 0.048) * w0 + texture2D(uNrm, (base + d1) * 0.048 + 0.41) * (1.0 - w0);
        vec4 fine = texture2D(uNrm, vec2(base.x + 3.0, base.y + t * mid * 0.4) * 0.17) * 0.5 + texture2D(uNrm, vec2(base.x - t * 0.35, base.y + t * mid * 0.15) * 0.41) * 0.5;
        vec2 nxy = ((big.xy - 0.5) * 1.5 + (fine.xy - 0.5) * 1.3) * (1.0 + fall * 1.4); float h = big.z * 0.6 + fine.z * 0.4;
        ${FRAME_GLSL}
        // what went through here: the foam it left, and the water it heaped up either side (the slope of the foam map tilts the surface)
        vec2 fu = (vW.xz - uFxBox.xy) / uFxBox.z; bool fin = uFxBox.w > 0.5 && fu.x > 0.004 && fu.y > 0.004 && fu.x < 0.996 && fu.y < 0.996; float fx = fin ? texture2D(uFx, fu).r : 0.0, fpx = 1.6 / 512.0;
        vec2 fgr = fin ? vec2(texture2D(uFx, fu + vec2(fpx, 0.0)).r - texture2D(uFx, fu - vec2(fpx, 0.0)).r, texture2D(uFx, fu + vec2(0.0, fpx)).r - texture2D(uFx, fu - vec2(0.0, fpx)).r) : vec2(0.0);
        vec3 N = normalize(Ng + (Tw * nxy.x + Bw * nxy.y) * 0.55 - vec3(fgr.x, 0.0, fgr.y) * 0.3); float nv = max(dot(N, V), 0.0);
        // seen through it: the bed, shifted by the depth of water it is seen through, with the light the surface focuses on it
        float dep = mix(0.2 + uE.z * (1.0 - pow(ax, 2.4)), 0.35, fall);
        vec2 vt = vec2(dot(V, Tw), dot(V, Bw)) / max(dot(V, Ng), 0.3), bp = vP - vt * dep * 0.7 + nxy * dep * 0.45;
        float caus = min(texture2D(uFoamT, bp * 0.085 + t * vec2(0.011, 0.017)).a, texture2D(uFoamT, bp * 0.11 - t * vec2(0.014, 0.009) + 0.37).a);
        float sunf = max(dot(N, uSun), 0.0);
        vec3 bed = mix(vec3(0.17, 0.2, 0.14), vec3(0.6, 0.58, 0.42), texture2D(uFoamT, bp * 0.06).b) * (0.5 + caus * 2.6 * max(uSun.y, 0.25));
        vec3 scat = mix(uA, uB, clamp(0.25 + 0.45 * sunf + 0.35 * h, 0.0, 1.0));
        vec3 refr = mix(scat, bed * mix(vec3(1.0), uB * 2.4, 0.4), exp(-dep * vec3(0.66, 0.2, 0.24)));
        // seen in it: the sky, more of it the flatter the view; and the sun
        float fres = 0.02 + 0.98 * pow(max(1.0 - nv, 0.0), 5.0);
        vec3 R = reflect(-V, N); if (dot(R, Ng) < 0.0) R = reflect(R, Ng);
        vec3 refl = uEnv > 0.5 ? textureCube(uSky, R, 1.0).rgb : vec3(0.5, 0.66, 0.8);
        float nh = max(dot(N, normalize(V + uSun)), 0.0), spec = (min(pow(nh, 800.0) * 22.0, 3.0) + pow(nh, 110.0) * 0.7) * (1.0 - smoothstep(60.0, 260.0, length(vW - cameraPosition)));
        vec3 col = mix(refr, refl, fres) + vec3(1.0, 0.9, 0.72) * spec + uB * pow(max(dot(V, -uSun), 0.0), 3.0) * (0.25 + h) * 0.45;
        // foam: against the banks, drifting in patches, torn up by whatever went through, and all over anything falling
        float ero = texture2D(uFoamT, (base + d0) * 0.019 + 0.2).b;
        float web = texture2D(uFoamT, (base + d0 * 0.6) * 0.07).r * 0.66 + texture2D(uFoamT, base * 0.26 + nxy * 0.03).g * 0.46;
        // The shore. Wherever the water meets something (the bank; the weir along the kerb) it is white: a band of foam that
        // comes and goes as the water laps, and a line of wash that leaves the edge, travels a few metres out and dies.
        float wkb = abs(vP.x) / max(ax, 0.05) - 10.0, dkb = ax > 0.2 ? abs(abs(vP.x) - wkb) : 9.0, shore = min(dkb, (1.0 - ax) * (wkb + 10.0));
        float lapw = 1.0 + 0.9 * sin(t * 1.4 + vP.y * 0.21 + texture2D(uFoamT, vec2(vP.y * 0.013, 0.3)).b * 6.0), wash = fract(t * 0.21 + texture2D(uFoamT, vec2(vP.y * 0.007, 0.6)).b) * 5.5;
        float edgeF = max(smoothstep(1.2 + lapw, 0.0, shore) * 0.95, (1.0 - smoothstep(0.0, 0.55, abs(shore - wash))) * smoothstep(5.5, 1.5, shore) * 0.6);
        ${shore ? '' : 'edgeF = 0.0;'}
        float amt = max(uE.y > 0.0 ? smoothstep(1.0 - uE.y, 1.0, ax + (ero - 0.5) * 0.22) * 0.85 : 0.0, smoothstep(0.58, 0.8, ero + (h - 0.5) * 0.4) * uS.y);
        amt = max(amt, min(1.0, fx)); amt = max(amt, edgeF);
        // (falling water is not bubbles on a surface but strands drawn out along the fall: long thin noise, running fast)
        // Falling water. All of a slope is falling water, from its first metre (it used to change over half way down, and the
        // slower river pattern showed through the middle of every fall as a band that seemed to hang). Every strand has its own
        // start, so nothing lines up across the fall into stripes; strands are thick in the middle and thin at the edges, and
        // are lit as if they stood off the rock: bright on the crest, dark in the gap beside it.
        float fk = smoothstep(0.24, 0.5, fall), fy = vP.y + t * uS.x * 2.2;
        float c1 = texture2D(uNrm, vec2(vP.x * 0.043, 0.37)).a, c2 = texture2D(uNrm, vec2(vP.x * 0.19, 0.71)).a, c3 = texture2D(uFoamT, vec2(vP.x * 0.61, 0.13)).b;
        float s1 = texture2D(uFoamT, vec2(vP.x * 0.05, (fy + c1 * 170.0) * 0.008)).b, s2 = texture2D(uNrm, vec2(vP.x * 0.26, (fy * 1.18 + c2 * 90.0) * 0.014)).a, s3 = texture2D(uNrm, vec2(vP.x * 0.9, (fy * 1.4 + c3 * 60.0) * 0.03)).b;
        float st = s1 * 0.5 + s2 * 0.42 + s3 * 0.3 + (c2 - 0.5) * 0.3, thick = smoothstep(0.42, 0.95, st + (h - 0.5) * 0.3);
        // (a wake is not the river's own lace made brighter, which nobody could tell from the river: it is churned white where it
        // is fresh, solid, and only breaks into lace as it dies)
        float wake = smoothstep(0.2, 0.56, fx + (web - 0.5) * 0.26 * (1.0 - smoothstep(0.4, 0.9, fx)));
        float fo = mix(max(smoothstep(0.0, 0.3, amt - (1.0 - web)), wake), max(thick, min(1.0, fx)), fk);
        col = mix(col, col * (0.55 + 0.25 * s3) + vec3(0.02, 0.05, 0.045), fk * (1.0 - thick) * 0.8);      // the wet rock and thin water between strands: darker, so the strands stand off it      // (white strands with green water between them)
        col = mix(col, uFoam * (0.6 + 0.45 * sunf + 0.12 * web + 0.22 * wake), fo) * uTint;
        float al = uS.z * (uE.x > 0.0 ? 1.0 - smoothstep(1.0 - uE.x, 1.0, ax) : 1.0);
        gl_FragColor = vec4(col, mix(al, min(1.0, al + 0.35), fo));
        // (nothing that is not a number, and nothing brighter than the eye can take, ever leaves this shader: one such pixel a long way off is a flash across half the screen once bloom has it)
        gl_FragColor = vec4(gl_FragColor.r >= 0.0 ? min(gl_FragColor.r, 6.0) : 0.0, gl_FragColor.g >= 0.0 ? min(gl_FragColor.g, 6.0) : 0.0, gl_FragColor.b >= 0.0 ? min(gl_FragColor.b, 6.0) : 0.0, gl_FragColor.a >= 0.0 ? min(gl_FragColor.a, 1.0) : 1.0);
        #include <fog_fragment>
      }`,
  });
}

/**
 * The edge of any water that is not a strip with its banks at its sides (a lake, a pool): a band of foam along the waterline,
 * its width breathing as the water laps, and a line of wash that leaves the shore, goes a few metres out and dies. It is the
 * same shore the river's own shader draws along its banks. The mesh is a strip along the waterline: `uv` is (metres along it,
 * metres from it: negative out on the water, positive up the bank), `k` fades its ends.
 */
// (`ring`: the collar round a thing standing in the water rather than the edge of the land. The same white against it, but the waves
// are the other way round: what comes in to a stone comes in soft, hardly seen; it is what goes back out off the stone that shows,
// bright where it leaves and gone by six metres; and nothing at all reaches the rim of the collar, so the collar has no rim.)
export function shoreMaterial({ foam = [0.9, 0.98, 0.96], tint = [1, 1, 1], shallows = 0.5, ring = false }, uTime) {
  const T = baked();
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    { uFoam: { value: new Vector3(...foam) }, uTint: { value: new Vector3(...tint) }, uShal: { value: shallows } },
  ]);
  uniforms.uTime = uTime;
  uniforms.uNrm = T.nrm;
  uniforms.uFoamT = T.foam;
  return new ShaderMaterial({
    uniforms,
    fog: true,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `attribute float k; varying vec2 vU; varying float vK;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vU = uv; vK = k; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    // Surf. Three things, and each is meant to be seen from a car a hundred metres off across bright water, which the thin lace that
    // was here first was not:
    //   - the swash: solid white against the land, a metre or two wide, surging in and drawing back, its outer edge scalloped;
    //   - breakers: wavelets that come in from eight metres out, one after another, each a thin line far out that thickens and
    //     whitens as it reaches the shore, and no two stretches of shore in step;
    //   - and the shallows: for those eight metres the water is the dark green of water with the bed close under it, not a mirror
    //     of the sky. White on a mirror of white cloud is no edge at all; white on dark green is.
    fragmentShader: `precision highp float; uniform float uTime, uShal; uniform sampler2D uNrm, uFoamT; uniform vec3 uFoam, uTint; varying vec2 vU; varying float vK;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        float x = vU.x, o = -vU.y, t = uTime;      // o: metres out from the shore
        float n = texture2D(uNrm, vec2(x * 0.06, t * 0.02)).a, n2 = texture2D(uNrm, vec2(x * 0.21 + 0.3, o * 0.1 - t * 0.05)).a;
        float web = texture2D(uFoamT, vec2(x, o + t * 0.3) * 0.12).r * 0.7 + texture2D(uFoamT, vec2(x + 3.0, o - t * 0.1) * 0.31).g * 0.5;
        float surge = 0.5 + 0.5 * sin(t * 0.9 + x * 0.13 + n * 6.283), w = 0.8 + 1.7 * surge + (n2 - 0.5) * 1.0;
        float swash = 1.0 - smoothstep(w * 0.5, w, o);
        float br = 0.0, rim = smoothstep(8.4, ${ring ? '4.6' : '6.4'}, o);
        ${
          ring
            ? `
        swash = 1.0 - smoothstep(w * 0.35, w * 0.8, o);
        for (int i = 0; i < 2; i++) { float fi = float(i), ph = fract(t * 0.12 + fi / 2.0 + n * 0.7), at = (1.0 - ph) * 8.0;
          br = max(br, (1.0 - smoothstep(0.0, 0.4, abs(o - at + (n2 - 0.5) * 0.8))) * smoothstep(0.0, 0.3, ph) * 0.16); }
        for (int i = 0; i < 3; i++) { float fi = float(i), ph = fract(t * 0.19 + fi / 3.0 + n * 0.7 + 0.37), at = ph * 6.2;
          br = max(br, (1.0 - smoothstep(0.0, 0.2 + 0.55 * ph, abs(o - at + (n2 - 0.5) * 0.7))) * pow(1.0 - ph, 1.7) * 0.85 * (0.55 + 0.45 * web)); }
        float lace = web * smoothstep(3.2, 0.4, o) * 0.35;`
            : `
        for (int i = 0; i < 3; i++) { float fi = float(i), ph = fract(t * 0.15 + fi / 3.0 + texture2D(uFoamT, vec2(x * 0.011, 0.2 + 0.3 * fi)).b * 0.9), at = (1.0 - ph) * 8.0;
          float l = (1.0 - smoothstep(0.0, 0.22 + 0.6 * ph, abs(o - at + (n2 - 0.5) * 1.1))) * smoothstep(0.04, 0.45, ph) * (0.4 + 0.6 * ph);
          br = max(br, l * (0.5 + 0.5 * web)); }
        float lace = web * smoothstep(5.0, 0.6, o) * 0.6;`
        }
        br *= rim;
        float land = smoothstep(-1.3, -0.25, o), ends = smoothstep(0.0, 0.3, min(vK, 1.0)), white = step(1.5, vK);      // (k = 2: this is in water that is white already, under a fall: no dark shallows there, they cut a hole in the foam)
        float fm = clamp(max(swash * (0.78 + 0.22 * web), max(br, lace)), 0.0, 1.0) * land * ends;
        float shal = smoothstep(8.5, 1.5, o) * land * ends * uShal * (1.0 - white) * rim;
        float al = max(fm * 0.97, shal);
        if (al < 0.01) discard;
        vec3 col = mix(vec3(0.03, 0.3, 0.27), uFoam * (1.12 + 0.2 * web), fm / max(al, 0.001) * 0.97) * uTint;
        gl_FragColor = vec4(col, al);
        #include <fog_fragment>
      }`,
  });
}
/** The two baked textures (noise and normals; foam webs) for anything else that wants to look like part of the same water. */
export function bakedWater() {
  return baked();
}
/**
 * Where falling water lands: the white of it on the surface of the pool. A flat mesh whose `uv` is (metres along the foot of the
 * fall, metres out from where the water comes down) and whose `k` is how much fall there is above (0…1). Nothing about it follows
 * the mesh: solid, churning white along a line that wanders with the strands; tongues of it going out twenty to fifty metres,
 * opening into rafts and then into lace as they go; and under and round all of it the pale green of water full of air. It is
 * gone before any edge of the mesh, so there is no edge to see.
 */
export function plungeMaterial({ foam = [0.95, 1.0, 0.98], aqua = [0.42, 0.82, 0.74], tint = [1, 1, 1] }, uTime) {
  const T = baked();
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    { uFoam: { value: new Vector3(...foam) }, uAqua: { value: new Vector3(...aqua) }, uTint: { value: new Vector3(...tint) } },
  ]);
  uniforms.uTime = uTime;
  uniforms.uNrm = T.nrm;
  uniforms.uFoamT = T.foam;
  return new ShaderMaterial({
    uniforms,
    fog: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `attribute float k; varying vec2 vU; varying float vK;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vU = uv; vK = k; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `precision highp float; uniform float uTime; uniform sampler2D uNrm, uFoamT; uniform vec3 uFoam, uAqua, uTint; varying vec2 vU; varying float vK;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        float x = vU.x, d = vU.y, t = uTime;
        float wob = (texture2D(uNrm, vec2(x * 0.021, t * 0.03)).a - 0.5) * 8.0 + (texture2D(uNrm, vec2(x * 0.09, t * 0.07 + 0.3)).a - 0.5) * 3.0;
        float dd = d + wob;
        float reach = mix(24.0, 86.0, smoothstep(0.25, 0.75, texture2D(uNrm, vec2(x * 0.0085 + 0.11, t * 0.006)).a)) * (0.3 + 0.7 * vK);
        float away = max(dd, 0.0) / reach, behind = smoothstep(-9.0, -2.0, dd);
        float flow = t * 1.5; vec2 q = vec2(x, d);
        float big = texture2D(uFoamT, q * 0.013 + vec2(0.0, -flow * 0.013)).b;
        // (the bubble walls small, and two sizes of them laid across each other: one size alone, three metres to the cell, was a honeycomb)
        float web = texture2D(uFoamT, q * 0.12 + vec2(big * 0.25, -flow * 0.08)).r * 0.6 + texture2D(uFoamT, q.yx * 0.21 + vec2(0.4 - flow * 0.1, big * 0.3)).g * 0.55;
        float fine = texture2D(uFoamT, q * 0.14 + vec2(0.3, -flow * 0.08)).g;
        float boil = texture2D(uNrm, q * 0.07 + vec2(t * 0.11, -t * 0.21)).a * 0.6 + texture2D(uNrm, q * 0.19 - vec2(t * 0.17, t * 0.13)).a * 0.4;
        float dens = (1.0 - smoothstep(0.0, 1.0, away)) * behind * smoothstep(0.02, 0.3, vK);
        float core = smoothstep(0.6, 0.92, dens + (boil - 0.5) * 0.55);
        // (solid rafts of it, where the big slow noise says, as long as there is plenty; and lace, the walls of the bubbles, between the rafts and beyond them)
        float big2 = texture2D(uNrm, q * 0.031 + vec2(0.4, -flow * 0.022)).a;
        float raft = smoothstep(1.0 - dens * 1.15, 1.2 - dens * 1.0, big * 0.6 + big2 * 0.5 + fine * 0.22);
        float lace = web * smoothstep(0.0, 0.3, dens) * (0.4 + 0.4 * fine) * (0.45 + 0.55 * big2);
        float fm = clamp(max(core, max(raft, lace * 0.9)), 0.0, 1.0);
        float air = smoothstep(0.0, 0.7, dens) * (0.5 + 0.5 * big);
        vec3 col = mix(uAqua * (0.85 + 0.3 * big), uFoam * (0.78 + 0.26 * boil), fm) * uTint;
        float al = max(fm * 0.96, air * 0.5);
        if (al < 0.01) discard;
        gl_FragColor = vec4(col, al);
        #include <fog_fragment>
      }`,
  });
}
/** Give a water material the sky to reflect and the sun to glitter (`skyTex` is the sky's cube map). */
export function waterEnv(mat, skyTex, sunDir) {
  const u = mat && mat.uniforms;
  if (!u || !u.uEnv || !u.uSky) return;
  u.uSky.value = skyTex || null;
  u.uEnv.value = skyTex ? 1 : 0;
  if (sunDir) u.uSun.value.copy(sunDir).normalize();
}

/**
 * Falling water: a curtain coming off a lip, or a column standing up. The mesh's `uv` is (metres along the lip, metres
 * fallen), `fq` is (how much of it there is here, 0…1, for fading the ends out; a number that makes one sheet differ from
 * another), and it has normals (the sheet is pushed about along them, so its outline is never a ruled line).
 * The pattern lives in the time since each drop left the lip, so it speeds up and draws out as it falls, the way falling
 * water does. At the lip it is a smooth glassy sheet the sky can be seen in; lower down it thins, tears into strands with
 * gaps you can see through, and goes white. With the sun behind it, it lights up.
 *   speed   1 is a fall; negative runs it upwards (a spout)      tear   metres it falls before it has come apart
 *   wobble  metres the sheet moves about                         soft   fade it out where it is seen edge on (a column has no hard edge)
 */
export function fallMaterial(
  { a = [0.03, 0.34, 0.36], b = [0.2, 0.72, 0.66], foam = [0.92, 1.0, 0.98], speed = 1, tear = 26, wobble = 0.5, soft = false, tint = [1, 1, 1], lip = 0 },
  uTime,
) {
  const T = baked();
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uA: { value: new Vector3(...a) },
      uB: { value: new Vector3(...b) },
      uFoam: { value: new Vector3(...foam) },
      uTint: { value: new Vector3(...tint) },
      uS: { value: new Vector3(speed, tear, wobble) },
      uSun: { value: new Vector3(0.4, 0.55, 0.5).normalize() },
      uEnv: { value: 0 },
      uSoft: { value: soft ? 1 : 0 },
      uLip: { value: lip },
    },
  ]);
  uniforms.uTime = uTime;
  uniforms.uSky = { value: null };
  uniforms.uNrm = T.nrm;
  uniforms.uFoamT = T.foam;
  return new ShaderMaterial({
    uniforms,
    fog: true,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `attribute vec2 fq; uniform float uTime; uniform vec3 uS; varying vec2 vU, vQ; varying vec3 vW;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vU = uv; vQ = fq; float d = max(uv.y, 0.0);
        vec3 p = position + normal * (sin(d * 0.42 - uTime * 5.2 * uS.x + uv.x * 0.6 + fq.y * 2.0) * 0.55 + sin(d * 0.17 - uTime * 3.1 * uS.x + uv.x * 0.23) * 0.45) * uS.z * smoothstep(0.0, 8.0, d);
        vW = (modelMatrix * vec4(p, 1.0)).xyz;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `precision highp float; uniform float uTime, uEnv, uSoft, uLip; uniform samplerCube uSky; uniform sampler2D uNrm, uFoamT; uniform vec3 uA, uB, uFoam, uTint, uS, uSun; varying vec2 vU, vQ; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>
      #define CO vU
      void main(){
        float d = max(vU.y, 0.0), x = vU.x + vQ.y * 37.0, tau = sqrt(d * 0.3 + 0.04), t = uTime * 0.62 * uS.x;
        float k1 = texture2D(uNrm, vec2(x * 0.047, 0.37)).a, k2 = texture2D(uNrm, vec2(x * 0.21, 0.71)).a;      // (each strand its own start: nothing lines up across the fall)
        float a1 = texture2D(uFoamT, vec2(x * 0.03, (tau - t + k1 * 4.0) * 0.34) + vQ.y * 0.31).b;
        float a2 = texture2D(uNrm, vec2(x * 0.22 + a1 * 0.05, (tau - t * 1.12 + k2 * 7.0) * 0.16)).a * 0.62 + texture2D(uFoamT, vec2(x * 0.09, (tau - t * 1.05 + k1 * 5.0) * 0.2) + 0.4).b * 0.5;      // strands: thin across, long down
        float a3 = texture2D(uNrm, vec2(x * 0.8, (tau - t * 1.3 + k2 * 3.0) * 0.4)).b;
        vec2 nxy = (texture2D(uNrm, vec2(x * 0.085, (tau - t * 1.1) * 0.66)).xy - 0.5) * 2.0;
        float brk = smoothstep(0.0, 1.0, d / uS.y);                                   // how far it has torn: 0 at the lip
        float thick = mix(0.92 - 0.14 * a2, a1 * 0.95 + a2 * 0.4, brk);               // how much water is here
        float cover = smoothstep(0.36, 0.6, thick + (1.0 - brk) * 0.5);               // the gaps open as it falls
        float white = smoothstep(0.42, 0.9, a2 * 0.62 + a3 * 0.5 + brk * 0.3) * (0.2 + 0.8 * brk);
        ${FRAME_GLSL}
        vec3 N = normalize(Ng + (Tw * nxy.x + Bw * nxy.y) * 0.7);
        float fres = pow(1.0 - abs(dot(N, V)), 3.0), back = pow(max(dot(-V, uSun), 0.0), 5.0), lit = 0.5 + 0.5 * max(dot(N, uSun), 0.0);
        vec3 col = mix(uA, uB, thick) * (lit + 1.4 * back);
        if (uEnv > 0.5) col = mix(col, textureCube(uSky, reflect(-V, N), 1.5).rgb, fres * 0.7 * (1.0 - white));
        col = mix(col, uFoam * (0.66 + 0.3 * a3 + 0.3 * lit + 1.1 * back), white);
        col += vec3(1.0, 0.95, 0.85) * pow(a3, 6.0) * (0.3 + 2.4 * back) * (0.25 + white);
        // (lip: for that many metres from where it leaves the edge it is still a body of water, not a curtain: solid, and the colour
        // of the pool it came out of. A curtain you can see through from its first centimetre shows the rock behind it, dark, against
        // the bright pool: a hard line along the top of the fall, exactly where the eye goes.)
        float solid = uLip > 0.0 ? 1.0 - smoothstep(0.0, uLip, d) : 0.0;
        col = mix(col, (uA * 0.55 + uB * 0.45) * (lit + 0.2) + (uEnv > 0.5 ? textureCube(uSky, reflect(-V, N), 1.5).rgb * fres * 0.5 : vec3(0.0)), solid * (1.0 - white) * 0.75);
        float al = max(cover, solid) * mix(mix(0.36, 0.96, white), 0.97, solid) * smoothstep(0.0, 0.25, vQ.x);
        if (uSoft > 0.5) al *= smoothstep(0.04, 0.5, abs(dot(Ng, V)));
        if (al < 0.01) discard;
        gl_FragColor = vec4(col * uTint, al);
        // (nothing that is not a number, and nothing brighter than the eye can take, ever leaves this shader: one such pixel a long way off is a flash across half the screen once bloom has it)
        gl_FragColor = vec4(gl_FragColor.r >= 0.0 ? min(gl_FragColor.r, 6.0) : 0.0, gl_FragColor.g >= 0.0 ? min(gl_FragColor.g, 6.0) : 0.0, gl_FragColor.b >= 0.0 ? min(gl_FragColor.b, 6.0) : 0.0, gl_FragColor.a >= 0.0 ? min(gl_FragColor.a, 1.0) : 1.0);
        #include <fog_fragment>
      }`,
  });
}
