// THE FIREBIRDS OF CINDER CROWN, AS SOFT FIRE (r15). They were fire built of polygons (the owner's rule: "No fire, smoke or
// exhaust as polygons"): a ball of glow for a body, flat lit blades for the feathers, cones of light for the tail and crest,
// a brass cone for a beak, four draws a bird. (Round 14 tried solid charred feathers with glowing shafts: from close in flight
// they read as dark louvre slats beside the same flat glowing body, and were reverted.)
//
// Now each bird is a VOLUME of fire, drawn as the engines' exhaust and the comet are (render/Plume.js, props/comet.js): one box
// round the bird, every fragment of its front faces walks its ray through the box in the bird's own frame and adds up the
// light of the fire it passes. Nothing of the box is ever seen. Every bird of the circuit is ONE draw (an instanced box; each
// bird's matrix is written from its mover every frame, `firebirdPlace`).
//
// What is in the fire, in the bird's own metres (as the old model: beak along +z, wings hinged at x = ±1.6, y 0.4, z 0.5, the
// right wing's leading edge arching out 18 m and sweeping back, beating about z):
//   - the BODY: a long flame, white-hot in its heart, licking backwards; the HEAD on a short neck, brighter, with two dark eyes
//     (the fire thinner there), a short white-hot BEAK and a CREST of three licks of flame leaning back;
//   - the WINGS: a sheet of fire laid where the old wing lay, found by meeting the ray with the wing's own (cambered, beating)
//     surface, so it stays sharp at any size: an arm along the leading edge, and nine primaries fanning out behind it, each
//     with a bright shaft, notched apart at the trailing edge, white-hot by the body, embers, red at the tips; the fire runs
//     off the trailing edge in tongues that move;
//   - the TAIL: three long tongues of flame streaming back and spreading, waving as they go, cooling to red.
// No light reaches its walls, so the box is never seen. Lit by nothing, added to the picture, writes no depth.
//
//   firebirdFlock(n, uTime) -> InstancedMesh (count n, frustum culling off), with userData.back: the same birds drawn from
//                              inside (BackSide), used only for a bird whose box the camera is in (`firebirdPlace` sorts it)
//   firebirdPlace(flock, i, object3D, flap, amp, phase, camera)   each frame for each bird
import { AdditiveBlending, BackSide, BoxGeometry, FrontSide, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, Vector3 } from 'three';

// the box, in the bird's own metres: the wings beat 0.75 rad either way (tips 12.3 m up or down), the tail reaches z -19
const B0 = [-21.5, -14.5, -20.5],
  B1 = [21.5, 14.5, 10.5];

const VERT = /* glsl */ `
  attribute vec4 flap;       // (beats a second x 2pi, amplitude, phase, 0)
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vFlap;
  varying float vDist;
  void main() {
    mat4 M = modelMatrix * instanceMatrix;
    vDist = distance((M * vec4(0.0, 0.0, 0.0, 1.0)).xyz, cameraPosition) / length(M[0].xyz); // (in the bird's metres)
    vP = position;
    vO = (inverse(M) * vec4(cameraPosition, 1.0)).xyz;
    vFlap = flap;
    gl_Position = projectionMatrix * viewMatrix * M * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  varying vec3 vP;
  varying vec3 vO;
  varying vec4 vFlap;
  varying float vDist;
  const vec3 B0 = vec3(${B0.map((v) => v.toFixed(1)).join(', ')}), B1 = vec3(${B1.map((v) => v.toFixed(1)).join(', ')});
  const vec3 HOT = vec3(3.0, 2.1, 0.75), EMBER = vec3(3.2, 0.95, 0.14), RED = vec3(2.4, 0.24, 0.06);
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // heat 0..1 to light: red, embers, white-hot
  vec3 heat(float h) { return h < 0.5 ? mix(RED, EMBER, h * 2.0) : mix(EMBER, HOT, h * 2.0 - 1.0); }
  // distance from p to the segment a-b, and how far along it (0..1)
  vec2 seg(vec3 p, vec3 a, vec3 b) {
    vec3 ab = b - a;
    float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    return vec2(length(p - a - ab * t), t);
  }

  // THE BODY, HEAD AND TAIL: the light of the fire at a point (bird frame)
  vec3 core(vec3 p, float fl) {
    vec3 c = vec3(0.0);
    // the body: a long flame, its heart white-hot; the fire licks backwards (fl: a flicker carried astern)
    vec3 e = (p - vec3(0.0, 0.25, -0.3)) / vec3(1.75, 1.5, 5.0);
    float b = exp(-dot(e, e) * 2.6);
    c += mix(EMBER, HOT, b * b) * b * (0.5 + 0.7 * fl) * 0.55;
    // the neck and the head, brighter, and two eyes where the fire is thin
    vec2 nk = seg(p, vec3(0.0, 0.6, 3.6), vec3(0.0, 1.05, 5.6));
    float h = exp(-nk.x * nk.x / (0.9 + 0.5 * (1.0 - nk.y)));
    vec3 hp = p - vec3(0.0, 1.15, 5.9);
    h += exp(-dot(hp, hp * vec3(1.0, 1.1, 0.75)) / 1.1) * 1.4;
    vec3 ex = vec3(abs(p.x) - 0.72, p.y - 1.45, p.z - 6.35);
    h *= 1.0 - 0.9 * exp(-dot(ex, ex) / 0.045);
    c += mix(EMBER, HOT, min(h, 1.0)) * h * 0.9;
    // the beak: short, tapering, white
    vec2 bk = seg(p, vec3(0.0, 1.0, 6.9), vec3(0.0, 0.7, 9.0));
    float br = mix(0.42, 0.06, bk.y);
    c += vec3(3.4, 2.9, 2.0) * exp(-bk.x * bk.x / (br * br)) * 1.6;
    // the crest: three licks of flame from the crown, leaning back, swaying
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec3 a = vec3(0.0, 2.0, 6.0 - fi * 0.65);
      float len = 2.6 - fi * 0.55;
      vec3 d = normalize(vec3(sin(uTime * 7.0 + fi * 2.1) * 0.12, 0.8, -0.75));
      vec2 q = seg(p, a, a + d * len);
      float r = mix(0.38, 0.05, q.y);
      c += mix(HOT, EMBER, q.y) * exp(-q.x * q.x / (r * r)) * (1.0 - q.y * 0.6) * 1.1;
    }
    // the tail: three tongues streaming back from the rump, spreading and waving, white at the root, red at the ends
    if (p.z < 1.2) { // (behind the root's own reach only: cut nearer, at z -2, it was a straight edge across the tail's root)
      for (int j = 0; j < 3; j++) {
        float fj = float(j) - 1.0;
        float yaw = fj * 0.2, len = j == 1 ? 14.5 : 11.5;
        vec3 a = vec3(fj * 0.4, 0.3, -3.6);
        vec3 d = vec3(sin(yaw), 0.07, -cos(yaw));
        float u = clamp(dot(p - a, d), 0.0, len), w = u / len;
        vec3 ax = a + d * u;
        ax.x += sin(u * 0.42 - uTime * 4.6 + fj * 1.9) * u * 0.07;
        ax.y += sin(u * 0.31 - uTime * 3.7 + fj) * u * 0.05;
        float r = 1.25 * pow(max(1.0 - w, 0.0), 0.7) + 0.12;
        vec3 dd = p - ax;
        // (thin, and fraying as it goes: seen down its length the three tongues lie one behind the other, and a strong tail
        //  summed there to a flat block of light with straight edges)
        float fr2 = noise(vec3(dd.x * 0.9 + fj * 4.0, dd.y * 0.9, u * 0.5 - uTime * 5.5));
        float t = exp(-dot(dd, dd) / (r * r)) * (1.0 - w) * (1.0 - w) * (0.15 + 1.2 * fr2 * fr2) * (0.6 + 0.6 * fl);
        c += heat(1.0 - w * 1.2) * t * 0.45;
      }
    }
    return c;
  }

  // THE WING: the light of its sheet at a point w of the RIGHT wing's own frame (x out along the span, z forward), and the
  // camber of the sheet there (its height)
  float camber(float x, float back) {
    float t = clamp(x / 18.0, 0.0, 1.0);
    return 2.4 * t * (1.0 - t) - (0.03 + 0.05 * t) * max(back, 0.0);
  }
  vec3 sheet(vec3 w) {
    if (w.x < 0.0 || w.x > 21.0) return vec3(0.0);
    float t = clamp(w.x / 18.0, 0.0, 1.0);
    float zle = 0.3 - 1.6 * t * t;                      // the leading edge, sweeping back
    float back = zle - w.z;                             // metres behind it
    // each primary fans out as it goes back: where along the leading edge this point's feather is rooted
    float tf = clamp((w.x - back * (0.12 + 0.75 * t) * 0.62) / 18.0, 0.0, 1.08);
    float L = 3.0 + 6.5 * sin(3.14159 * min(1.0, tf * 1.15)) * (0.5 + 0.6 * tf);
    float fi = tf * 9.0 - 0.5, fr = fract(fi) - 0.5;    // which feather, and where across it (-0.5..0.5)
    float c = back / L;                                 // how far down the feather (0 root, 1 tip)
    // the fire running off the trailing edge in tongues
    float n = noise(vec3(w.x * 0.55, w.z * 0.5 + uTime * 3.4, uTime * 0.9 + floor(fi) * 3.7));
    float tipc = 1.0 - 1.3 * fr * fr + (n - 0.5) * 0.42;      // each feather's tip rounded, notched from the next
    float body = smoothstep(-0.35, 0.3, back) * smoothstep(tipc, tipc - 0.28, c);
    // (the root fades into the body over its first three metres: cut there, it was a straight edge of light across the body)
    float span = smoothstep(0.0, 3.0, w.x) * smoothstep(1.06, 0.94, tf);
    // the arm: a bright band along the leading edge
    float arm = exp(-(back - 0.4) * (back - 0.4) / 0.5) * smoothstep(1.02, 0.7, t);
    // the feather's shaft, brighter, and its vanes
    float shaft = exp(-fr * fr / 0.0035) * smoothstep(0.05, 0.25, c) * (1.0 - c);
    // flames combed out along each feather, running out to its tip: the sheet is fire, thick here, thin there, never a board
    float st = noise(vec3(fr * 7.0 + floor(fi) * 5.3, c * 3.2 - uTime * 2.6, uTime * 0.7));
    float st2 = noise(vec3(w.x * 1.6, w.z * 1.1 - uTime * 4.0, 2.0));
    float k = body * span * (0.18 + 0.75 * st * st + 0.35 * st2);
    float h = clamp(1.0 - t * 0.8 - c * 0.6 + (st - 0.5) * 0.3, 0.0, 1.0);
    return heat(h) * (k * (0.45 + 0.8 * shaft) + arm * span * (0.5 + 0.5 * st2));
  }
  // the light of one wing along the ray o + d s (bird frame), s in [tn, tf]: the ray met with the wing's beating, cambered sheet
  vec3 wing(vec3 o, vec3 d, float side, float a, float tn, float tf) {
    vec3 q = o - vec3(side * 1.6, 0.4, 0.5);
    q.x *= side;
    vec3 dq = d;
    dq.x *= side;
    float ca = cos(a), sa = sin(a);
    vec3 wo = vec3(ca * q.x + sa * q.y, -sa * q.x + ca * q.y, q.z), wd = vec3(ca * dq.x + sa * dq.y, -sa * dq.x + ca * dq.y, dq.z);
    if (abs(wd.y) < 1e-4) wd.y = 1e-4;
    float h = 0.3, s = 0.0;
    vec3 w;
    for (int i = 0; i < 2; i++) {
      s = (h - wo.y) / wd.y;
      w = wo + wd * s;
      h = camber(w.x, 0.3 - 1.6 * clamp(w.x / 18.0, 0.0, 1.0) * clamp(w.x / 18.0, 0.0, 1.0) - w.z);
    }
    s = (h - wo.y) / wd.y;
    if (s < tn || s > tf) return vec3(0.0);
    w = wo + wd * s;
    // (a sheet of fire 0.8 m deep: seen edge-on it is a bright line, never a band wider than its own depth)
    return sheet(w) * min(0.8 / abs(wd.y), 2.6);
  }
  void main() {
    vec3 rd = normalize(vP - vO), inv = 1.0 / rd;
    vec3 t0 = (B0 - vO) * inv, t1 = (B1 - vO) * inv, lo = min(t0, t1), hi = max(t0, t1);
    float tn = max(max(lo.x, lo.y), max(lo.z, 0.0)), tf = min(hi.x, min(hi.y, hi.z));
    if (tf <= tn) discard;
    float a = sin(uTime * vFlap.x + vFlap.z) * vFlap.y;
    vec3 acc = wing(vO, rd, 1.0, a, tn, tf) + wing(vO, rd, -1.0, a, tn, tf);
    // the body, head and tail: marched through their own box (x +-6.8, y -3..5.6, z -20.4..9.8)
    vec3 c0 = vec3(-6.8, -3.0, -20.4), c1 = vec3(6.8, 5.6, 9.8);
    vec3 u0 = (c0 - vO) * inv, u1 = (c1 - vO) * inv, ulo = min(u0, u1), uhi = max(u0, u1);
    float sn = max(max(ulo.x, ulo.y), max(ulo.z, tn)), sf = min(min(uhi.x, uhi.y), min(uhi.z, tf));
    if (sf > sn) {
      // (a bird far off is a few pixels: fewer steps there)
      int n = vDist > 500.0 ? 6 : vDist > 160.0 ? 10 : 18; // (r15: measured on the card: 28 steps cost about 0.4 ms of the card a frame at the start)
      float jit = hash(vec3(gl_FragCoord.xy, fract(uTime) * 7.0));
      float ds = (sf - sn) / float(n);
      vec3 cc = vec3(0.0);
      for (int i = 0; i < 18; i++) {
        if (i >= n) break;
        vec3 p = vO + rd * (sn + (float(i) + jit) * ds);
        float fl = noise(vec3(p.x * 0.7, p.y * 0.7, p.z * 0.45 + uTime * 6.5));
        cc += core(p, fl);
      }
      acc += cc * ds * 0.42;
    }
    acc = max(acc, vec3(0.0)) * 0.42;
    // (never a clipped white: the sum is eased towards a ceiling, keeping its hue)
    float m = max(acc.r, max(acc.g, acc.b));
    acc *= (1.0 - exp(-m)) / max(m, 1e-4) * 2.8;
    if (!(acc.r >= 0.0 && acc.g >= 0.0 && acc.b >= 0.0)) discard;
    gl_FragColor = vec4(acc, 1.0);
  }
`;

export function firebirdFlock(n, uTime) {
  const g = new BoxGeometry(B1[0] - B0[0], B1[1] - B0[1], B1[2] - B0[2]);
  g.translate((B0[0] + B1[0]) / 2, (B0[1] + B1[1]) / 2, (B0[2] + B1[2]) / 2);
  g.setAttribute('flap', new InstancedBufferAttribute(new Float32Array(n * 4), 4));
  const make = (side) =>
    new ShaderMaterial({
      uniforms: { uTime },
      side,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
  const mesh = new InstancedMesh(g, make(FrontSide), n),
    back = new InstancedMesh(g, make(BackSide), 1);
  for (const m of [mesh, back]) {
    m.frustumCulled = false;
    m.renderOrder = 5;
    m.matrixAutoUpdate = false;
  }
  mesh.name = 'firebirds';
  back.name = 'firebird inside';
  back.count = 0;
  back.visible = false;
  // (the back mesh has its own flap attribute: it shares the geometry, so it reads the same one: its one bird is written into
  //  slot 0 of a second geometry)
  const g2 = g.clone();
  g2.setAttribute('flap', new InstancedBufferAttribute(new Float32Array(4), 4));
  back.geometry = g2;
  mesh.userData.back = back;
  mesh.userData.inside = -1;
  return mesh;
}

const _m = new Matrix4(),
  _z = new Matrix4().makeScale(0, 0, 0),
  _v = new Vector3();
/** Bird i of the flock where `o` (its mover's object: position, rotation, scale) is now; the camera decides which mesh draws it. */
export function firebirdPlace(flock, i, o, flap, amp, ph, camera) {
  o.updateMatrix();
  const F = flock.geometry.attributes.flap;
  F.setXYZW(i, flap, amp, ph, 0);
  F.needsUpdate = true;
  // (the camera inside this bird's box: front faces would be behind it and the bird would vanish; it is drawn from inside)
  _m.copy(o.matrix).invert();
  _v.copy(camera.position).applyMatrix4(_m);
  const inside = _v.x > B0[0] - 1 && _v.x < B1[0] + 1 && _v.y > B0[1] - 1 && _v.y < B1[1] + 1 && _v.z > B0[2] - 1 && _v.z < B1[2] + 1;
  const back = flock.userData.back;
  if (inside) {
    flock.setMatrixAt(i, _z);
    back.setMatrixAt(0, o.matrix);
    back.instanceMatrix.needsUpdate = true;
    const B = back.geometry.attributes.flap;
    B.setXYZW(0, flap, amp, ph, 0);
    B.needsUpdate = true;
    back.count = 1;
    back.visible = true;
    flock.userData.inside = i;
  } else {
    flock.setMatrixAt(i, o.matrix);
    if (flock.userData.inside === i) {
      back.count = 0;
      back.visible = false;
      flock.userData.inside = -1;
    }
  }
  flock.instanceMatrix.needsUpdate = true;
}
