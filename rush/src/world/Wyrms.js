// THE WYRMS OVER STORMCROWN, FLYING (round 19, rebuilt from footage on 16 December: issues/reports/a8-wings.md). The owner, 14
// December: "how do wings move, stop giving me slop"; of the wyrms, 16 December: "well do your best, wyrms don't exist so you may
// need to get creative for reference". What it replaced: a `_flyer` (a rigid body round a circle, two rigid wings on one sine),
// then (A2, the same day) a first build from the literature with no wing footage stepped.
//
// An invented flier, its motion composed from real fliers and the best animated ones, each stepped frame by frame (sheets in
// issues/stills/a8-wings/). WHAT DRIVES WHAT:
// - THE WINGBEAT, from large fruit bats (YouTube PYqkwb7T_vk "Flying fox (megabat) flight in slow motion"; MbhFKcqNFUU "Grey
//   Headed Flying Foxes - Slowmotion and dipping behaviour", from the front and from behind), the same stroke seen on a film
//   dragon with a long body (0mExrd4BJQY, House of the Dragon's Caraxes): TOP, the wings spread in a high V -> DOWNSTROKE, about
//   40% of the beat, the arm leading and the hand lagging so that the wing bends UP behind the wrist and the membrane billows,
//   ending flat or a little below with the tips curled down -> the TURN: the wrist rises while the hand turns down at it ->
//   TUCK: the wings flexed, wrists high and hands hanging, an arch, the span at its least -> UNFOLD: the wrists lead up and out,
//   the hands flick open into the next top. The body rises on the downstroke and sinks on the upstroke.
// - THE BOUT, from condors (O8r5texOfx4, a California condor's take-off): three or four deep full beats that shrink, then the
//   wings SET and it glides. Here a bout is how it climbs back the height it has lost gliding, as it rolls out of a turn.
// - THE GLIDE AND THE BANK, from a soaring Andean condor (ieUOSrh4Npw: not one flap in thirty seconds): wings held out still, a
//   little raised, the hands level or a touch down; straight glides between STEEP turns (45-70 degrees) held for seconds, rolled
//   into and out of smoothly. The path is a rounded polygon round the summit: straight legs and held turns, the bank from the
//   turn's radius and its speed (tan bank = v^2 / (r g)).
// - THE BODY, from a gliding flying snake (gpW5aWMxrEw, Socha lab) and the film dragon's tail: a lateral wave that travels from
//   the shoulders to the tail at the speed the body moves through the air (the bends stay put in the sky), the tail's last third
//   swinging widest, a smaller up-and-down wave; the tail heaves with each beat a beat late; in a turn the whole body follows
//   the curve of its way. THE HEAD stays steady on its line while the body heaves under it, as Prehistoric Planet's
//   Quetzalcoatlus does (YvQRH1BvKSk): the neck takes up the heave.
// It is seen from half a kilometre and more: the beat is big (the span roughly halves in the tuck) and slow for its size (a beat
// of about four and a half seconds: a condor's second or so scaled by the root of the span).
//
// HOW: each wyrm is its body, its two wings (the one wing mirrored) and its body's lights, drawn as before (4 draws). The wave,
// the bend into the turn and the head's steadiness are done in the body's vertex shader; the wing's joints in the wing's vertex
// shader: the shoulder (elevation and sweep, on the wing's group), the ELBOW (the forearm swung forward and bent, carrying the
// wrist and hand, the arm's skin following by its nearness), the twist along the span, and at the wrist the hand: its fingers
// fanning shut, the hand swept back and flexed down, and the membrane between the fingers billowing. Which vertex goes
// with the hand, how far it is from a bone and where it lies in the fan is worked out once from the model (`aWy`).
// Everything by the world's clock.
import { BufferAttribute, DoubleSide, Group, Mesh, MeshStandardMaterial } from 'three';
import { applyWindows } from '../render/SurfaceTex.js';

// the body (model units: the head at +z, the tail at about z = -98, the shoulders at z = -11): the swim, the bend into the turn
// (uWyK: the turn's curvature toward its centre, in the body's own frame), and the heave with the beat (uWyV: x the beat's phase,
// y how far into a bout, z the heave in model units), the tail a beat late and the head held where it is
const WAVE = `
  uniform float uWyT;
  uniform float uWyA;
  uniform vec3 uWyK;
  uniform vec3 uWyV;
  float wyHeave(float u) {
    u = fract(u);
    return u < 0.42 ? -cos(3.14159 * u / 0.42) : cos(3.14159 * (u - 0.42) / 0.58);
  }
  vec3 wyWave(vec3 p) {
    float b = clamp((-16.0 - p.z) / 80.0, 0.0, 1.0);
    float a = uWyA * b * (1.5 - 0.5 * b), ph = p.z * 0.07 + uWyT;
    vec3 q = vec3(p.x + sin(ph) * a, p.y + cos(ph * 2.0 + 1.0) * a * 0.15, p.z);
    float h0 = wyHeave(uWyV.x);
    q.y += uWyV.z * uWyV.y * ((wyHeave(uWyV.x - 0.45 * b) - h0) * b - h0 * smoothstep(-8.0, 3.0, p.z));
    float k = length(uWyK.xy);
    if (k > 1.0e-4) {
      // along an arc of the turn: the point (u across, d behind the shoulders) at radius 1/k - u, angle k d round the centre
      vec3 n = vec3(uWyK.xy / k, 0.0);
      float u = dot(q, n), d = -11.0 - q.z, R = 1.0 / k - u, f = k * d;
      q += n * (1.0 / k - R * cos(f) - u);
      q.z = -11.0 - R * sin(f);
    }
    return q;
  }`;
// the wing (built as the right one, its root at the origin, out along +x; the elbow at L, the wrist at W; Frostbite.js `wyrmwing`).
// aWy: x 1 for the hand (fingers and the skin between them), y how slack the skin is there (0 on a bone), z where it lies in the
// fan (its angle round the wrist from the first finger), w how far it goes with the forearm (1 the forearm, the wrist and the
// hand; 0 the upper arm and the body's edge; between, the skin, by how near it is to each). uWyH: x the hand flexed down at the
// wrist, y swept back, z the fan closed (0 open .. 1 shut), w the billow (+: the skin pushed up between the fingers). uWyE: x
// the ELBOW flexed (+: the forearm swung forward in the wing's plane, the wrist drawn in toward the body), y the forearm bent
// down at the elbow (-: up), z the hand turned down about the forearm's length (what hangs a hand that is folded back along
// the forearm: bending it about the body's length, x, only tips an open hand's fingers). uWyP: the twist along the span (+: leading edge down). The hand is folded about the wrist, then the
// forearm and all it carries about the elbow; the shoulder is the group's turn.
const FOLD = `
  uniform vec4 uWyH;
  uniform vec3 uWyE;
  uniform float uWyP;
  attribute vec4 aWy;
  vec3 wyFold(vec3 v, vec3 p, bool dir) {
    vec3 W = vec3(25.5, 3.75, -1.5), L = vec3(9.75, 1.95, -2.4);
    vec3 q = dir ? v : v - W;
    if (!dir) q.y += uWyH.w * aWy.y * 4.0;
    float hw = aWy.x;
    float a = -aWy.z * uWyH.z * hw;
    q = vec3(q.x * cos(a) - q.z * sin(a), q.y, q.x * sin(a) + q.z * cos(a));
    a = -uWyH.y * hw;
    q = vec3(q.x * cos(a) - q.z * sin(a), q.y, q.x * sin(a) + q.z * cos(a));
    a = uWyH.x * hw;
    q = vec3(q.x * cos(a) + q.y * sin(a), -q.x * sin(a) + q.y * cos(a), q.z);
    a = uWyE.z * hw;
    q = vec3(q.x, q.y * cos(a) + q.z * sin(a), -q.y * sin(a) + q.z * cos(a));
    if (!dir) q += W - L;
    vec3 f = q;
    a = uWyE.y;
    f = vec3(f.x * cos(a) + f.y * sin(a), -f.x * sin(a) + f.y * cos(a), f.z);
    a = uWyE.x;
    f = vec3(f.x * cos(a) - f.z * sin(a), f.y, f.x * sin(a) + f.z * cos(a));
    q = mix(q, f, aWy.w);
    if (!dir) q += L;
    float at = uWyP * clamp(p.x / 45.0, 0.0, 1.0);
    return vec3(q.x, q.y * cos(at) - q.z * sin(at), q.y * sin(at) + q.z * cos(at));
  }`;

function hook(mat, U, kind, glow = false) {
  mat.onBeforeCompile = (sh) => {
    if (glow) applyWindows(sh);
    Object.assign(sh.uniforms, U);
    if (kind === 'wave') {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + WAVE)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = wyWave(transformed);');
    } else {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + FOLD)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = wyFold(objectNormal, position, true);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = wyFold(transformed, position, false);');
    }
  };
  mat.customProgramCacheKey = () => 'wyrm3:' + kind + (glow ? ':g' : '');
  return mat;
}

// the wing's bones as the model has them (Frostbite.js `wyrmwing`, at its S = 1.5): root, wrist, the four finger tips
const ROOT = [0, 0, 3],
  ELBOW = [9.75, 1.95, -2.4],
  WRIST = [25.5, 3.75, -1.5],
  BACK = [3, 0, -15],
  TIPS = [
    [46.5, 1.8, -9],
    [42, 0.9, -19.5],
    [33, 0.15, -26.25],
    [19.5, -0.45, -27],
  ],
  A1 = Math.atan2(TIPS[0][2] - WRIST[2], TIPS[0][0] - WRIST[0]);
const segDist = (p, a, b) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L2));
  return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
};
const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** The wing's joint weights (aWy), once per shape. */
function wingJoints(geo) {
  if (geo.attributes.aWy) return;
  const P = geo.attributes.position,
    n = P.count,
    A = new Float32Array(n * 4),
    p = [0, 0, 0],
    nrm = (v) => {
      const l = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / l, v[1] / l, v[2] / l];
    },
    u1 = nrm([ELBOW[0] - ROOT[0], ELBOW[1] - ROOT[1], ELBOW[2] - ROOT[2]]),
    u2 = nrm([WRIST[0] - ELBOW[0], WRIST[1] - ELBOW[1], WRIST[2] - ELBOW[2]]),
    ax = nrm([u1[0] + u2[0], u1[1] + u2[1], u1[2] + u2[2]]),
    // (inside the arm's skin, root - elbow - wrist - body, seen from above: never the hand's, whatever finger is nearest)
    side = (a, b, x, z) => (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]),
    inTri = (a, b, c, x, z) => {
      const s1 = side(a, b, x, z),
        s2 = side(b, c, x, z),
        s3 = side(c, a, x, z);
      return (s1 >= -0.05 && s2 >= -0.05 && s3 >= -0.05) || (s1 <= 0.05 && s2 <= 0.05 && s3 <= 0.05);
    };
  for (let i = 0; i < n; i++) {
    p[0] = P.getX(i);
    p[1] = P.getY(i);
    p[2] = P.getZ(i);
    const dH = segDist(p, ROOT, ELBOW),
      dFa = segDist(p, ELBOW, WRIST),
      dArm = Math.min(dH, dFa);
    let dF = 1e9;
    for (const t of TIPS) dF = Math.min(dF, segDist(p, WRIST, t));
    const nearW = Math.hypot(p[0] - WRIST[0], p[1] - WRIST[1], p[2] - WRIST[2]) < 1.65,
      armSkin = inTri(ROOT, ELBOW, BACK, p[0], p[2]) || inTri(ELBOW, WRIST, BACK, p[0], p[2]),
      hand = !nearW && !armSkin && dF < dArm ? 1 : 0;
    A[i * 4] = hand;
    A[i * 4 + 1] = sstep((Math.min(dArm, dF) - 1.5) / 3.5) * sstep((p[0] - 4) / 8);
    const qx = p[0] - WRIST[0],
      qz = p[2] - WRIST[2];
    A[i * 4 + 2] = hand && Math.hypot(qx, qz) > 0.3 ? Math.max(-2.5, Math.min(0.3, Math.atan2(qz, qx) - A1)) : 0;
    // with the forearm: the elbow's knuckle split across its bend; a bone, wholly the one it is on; the skin by its nearness to
    // the forearm and the hand against the upper arm and the body's edge (root to the back of the wing)
    const dFo = Math.min(dFa, dF),
      dB = Math.min(dH, segDist(p, ROOT, BACK)),
      dE = Math.hypot(p[0] - ELBOW[0], p[1] - ELBOW[1], p[2] - ELBOW[2]);
    A[i * 4 + 3] =
      dE < 2.2 && Math.min(dH, dFa) < 1.9
        ? sstep(0.5 + ((p[0] - ELBOW[0]) * ax[0] + (p[1] - ELBOW[1]) * ax[1] + (p[2] - ELBOW[2]) * ax[2]) / 2.6)
        : Math.min(dH, dFo) < 1.9
          ? dFo < dH
            ? 1
            : 0
          : dB / (dB + dFo);
  }
  geo.setAttribute('aWy', new BufferAttribute(A, 4));
}

// THE WINGBEAT (from the bats, above): the pose through one beat. Channels: shoulder elevation E (+ up), shoulder sweep SW (+ back),
// hand flexed down F, hand swept back HB, fan closed C, twist P (+ leading edge down), billow BL, elbow flexed EF (+ the forearm
// swung forward, the wrist drawn in), forearm bent at the elbow EB (+ down), hand turned down about the forearm HR. u: 0 the top
// of the stroke.
// (b2, 17 December: the fold was at the shoulder and the wrist only, the arm one straight rod, and from behind the tuck was square:
//  arms straight up, hands straight down. Now, as the bats do it, the upstroke draws the wrist in and forward at the ELBOW, the hand
//  is turned down at the wrist (about the body's length and the forearm's) and hangs, carried back by the forearm's swing, and
//  the forearm droops a little from the raised upper arm: tucked, each wing is a triangle of skin from the high wrist down to
//  the body with the hand hanging outside it, the "M" of the flying foxes from behind (MbhFKcqNFUU 97.53-97.67) and their
//  compact tuck from in front (75.40-75.53), not a frame; the wrists lead the unfold, the elbow opening behind them. The
//  hand's angles for the tuck were solved so that its fingers hang down, a little out and back, with the arm where it is.)
const KEY_U = [0, 0.2, 0.42, 0.52, 0.7, 0.86];
const KEYS = [
  [0.8, -0.1, -0.15, 0.0, 0.05, 0.0, 0.0, 0.0, -0.05, 0.0], // TOP: wings spread in a high V, the arm straight
  [0.1, -0.05, -0.38, 0.0, 0.0, 0.16, 1.0, -0.06, -0.12, 0.0], // mid-DOWNSTROKE: the hand lagging (bent up behind the wrist), the skin billowing up
  [-0.42, 0.05, 0.3, 0.05, 0.05, 0.05, 0.4, 0.0, 0.05, 0.0], // BOTTOM: flat out a little below level, the tips curled down
  [-0.12, 0.15, 1.15, 0.15, 0.35, -0.15, -0.3, 0.45, -0.25, 0.35], // the TURN: the elbow bending, the wrist rising ahead, the hand turned down at it
  [0.85, 0.35, 1.9, 0.0, 0.9, -0.2, -0.6, 1.0, 0.2, 0.45], // TUCK: elbows bent, wrists drawn in and high, hands folded back and hanging: the span at its least
  [0.95, 0.08, 0.8, 0.1, 0.35, -0.1, 0.0, 0.45, -0.15, 0.2], // UNFOLD: wrists lead up and out, the elbow opening, the hands flicking open
];
// the glide: held out, a little raised at the arm, the hands level or a touch down, the skin cambered under the load
const GLIDE = [0.1, 0.0, 0.1, 0.0, 0.0, 0.02, 0.35, 0.0, 0.0, 0.0];
function beatPose(u, out) {
  u -= Math.floor(u);
  const n = KEY_U.length;
  let i = n - 1;
  while (i > 0 && KEY_U[i] > u) i--;
  const u0 = KEY_U[i],
    u1 = i + 1 < n ? KEY_U[i + 1] : 1,
    s = (u - u0) / (u1 - u0),
    k0 = KEYS[(i + n - 1) % n],
    k1 = KEYS[i],
    k2 = KEYS[(i + 1) % n],
    k3 = KEYS[(i + 2) % n];
  // (Catmull-Rom through the keys: smooth through each, no stops)
  for (let c = 0; c < 10; c++) {
    const a = k0[c],
      b = k1[c],
      d = k2[c],
      e = k3[c];
    out[c] = 0.5 * (2 * b + (-a + d) * s + (2 * a - 5 * b + 4 * d - e) * s * s + (-a + 3 * b - 3 * d + e) * s * s * s);
  }
  return out;
}
const heave = (u) => {
  u -= Math.floor(u);
  return u < 0.42 ? -Math.cos((Math.PI * u) / 0.42) : Math.cos((Math.PI * (u - 0.42)) / 0.58);
};

/**
 * Its way: a rounded polygon of N straight legs round the summit, the turns of radius r, the legs' lines A from its middle.
 * → { x, z, hx, hz (its heading), k (the curvature, + turning to its left) } at s metres along it.
 */
function polyPath(N, A, r) {
  const T = Math.tan(Math.PI / N),
    Ls = 2 * (A - r) * T,
    La = (r * 2 * Math.PI) / N,
    L = N * (Ls + La),
    out = { x: 0, z: 0, hx: 0, hz: 0, k: 0 };
  const at = (s, th0) => {
    s -= Math.floor(s / L) * L;
    const k = Math.floor(s / (Ls + La)),
      d = s - k * (Ls + La),
      th = th0 + (k * 2 * Math.PI) / N,
      nx = Math.cos(th),
      nz = Math.sin(th),
      tx = -nz,
      tz = nx;
    if (d < Ls) {
      const f = d - Ls / 2;
      out.x = nx * A + tx * f;
      out.z = nz * A + tz * f;
      out.hx = tx;
      out.hz = tz;
      out.k = 0;
    } else {
      const C = (A - r) / Math.cos(Math.PI / N),
        cx = Math.cos(th + Math.PI / N) * C,
        cz = Math.sin(th + Math.PI / N) * C,
        a = th + (d - Ls) / r;
      out.x = cx + Math.cos(a) * r;
      out.z = cz + Math.sin(a) * r;
      out.hx = -Math.sin(a);
      out.hz = Math.cos(a);
      out.k = -1 / r; // (round the summit the way it goes, its turns are to its right: its left is +x)
    }
    return out;
  };
  return { at, L, Ls, La };
}

/**
 * One wyrm. `o`: { R, N, r, y, ph, scale, horn } its way (N legs whose lines are R from the summit, turns of radius r), its
 * height, its phase, its size, the summit it circles. `fog(mesh)`: the scenery's haze rule for it (Frostbite.js). → the group.
 */
export function wyrmSetup(S, o, fog = null) {
  const P = S.props,
    { R, N = 3, r = 200, y, ph, scale, horn, hinge = [2.5, 1, -12] } = o,
    U = {
      uWyT: { value: 0 },
      uWyA: { value: 7 },
      uWyK: { value: [0, 0, 0] },
      uWyV: { value: [0, 0, 0] },
      uWyH: { value: [0, 0, 0, 0] },
      uWyE: { value: [0, 0, 0] },
      uWyP: { value: 0 },
    };
  wingJoints(P.wyrmwing.solid);
  // (the swim and the bend carry the tail well outside the body's own sphere: grown, so it is not culled while in view)
  for (const g of [P.wyrm.solid, P.wyrm.glow])
    if (g && g.attributes.position.count && !g.userData.wyGrown) {
      g.computeBoundingSphere();
      g.boundingSphere.radius += 45;
      g.userData.wyGrown = true;
    }
  // (its own hide, as before: the world's light on it cut to a third; now with the swim and the fold in it)
  const body = S.gfx.register(hook(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.3 }), U, 'wave'));
  const skin = S.gfx.register(
    hook(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0.3, side: DoubleSide }), U, 'fold'),
  );
  const lights = hook(S.glowMat.clone(), U, 'wave', true);
  const grp = new Group(),
    wings = [];
  const add = (geo, mat, parent) => {
    if (!geo || !geo.attributes.position.count) return;
    const m = new Mesh(geo, mat);
    m.name = 'wyrm';
    if (fog) fog(m);
    parent.add(m);
  };
  add(P.wyrm.solid, body, grp);
  add(P.wyrm.glow, lights, grp);
  for (const k of [1, -1]) {
    const w = new Group();
    w.position.set(hinge[0] * k, hinge[1], hinge[2]);
    w.scale.x = k;
    w.rotation.order = 'YZX';
    add(P.wyrmwing.solid, skin, w);
    grp.add(w);
    wings.push(w);
  }
  grp.scale.setScalar(scale);
  S.group.add(grp);
  // ── its flight ──
  const sz = scale / 2.2,
    speed = 45 * Math.sqrt(sz), // (m/s along its way: a bigger flier flies faster)
    g = 9.8,
    BEAT = 4.6 * Math.sqrt(sz), // (s: a condor's second scaled by the root of the span)
    BEATS = 4, // (a bout: four beats, the first deepest, shrinking; the wings set on the last downstroke)
    BOUT = (BEATS - 0.3) * BEAT,
    HEAVE = 10 * sz, // (m the body rises on a downstroke)
    CLIMB = 45, // (m won back in a bout, and lost again gliding)
    path = polyPath(N, R, r),
    bouts = N > 3 ? 2 : 1, // (a bout as it rolls out of a turn: every turn of three, every other turn of four)
    CYC = path.L / bouts / speed,
    s0 = ph * 1000,
    pose = new Array(10),
    G = new Array(10);
  // where it is at time t (its height: climbing through a bout, gliding down the rest of the round)
  const height = (t) => {
    const c = ((((t * speed + s0) % (path.L / bouts)) + path.L) % (path.L / bouts)) / speed;
    return y + CLIMB * (c < BOUT ? sstep(c / BOUT) : 1 - sstep((c - BOUT) / (CYC - BOUT))) - CLIMB / 2;
  };
  // the curvature, eased over a few seconds either side (the roll into and out of a turn takes its time). Taken from how far
  // its heading turns across the window, which changes smoothly as it flies on: the mean of nine samples of a curvature that
  // is either nothing (a leg) or all of it (a turn) jumped by a ninth each time a sample crossed from one to the other, so the
  // bank SNAPPED to a new angle nine times through every turn (the owner, 17 December: "the dragons in frostbite peaks are
  // turning in the air by snapping to new bank angles immediately, making them look jittery and absurd, instead of smoothly
  // transitioning"). Five overlapping windows, so the roll also starts and ends gently.
  const W = speed * 1.8,
    head = (s) => {
      const a = path.at(s, 0);
      return Math.atan2(a.hx, a.hz);
    },
    turn = (s) => {
      let d = head(s + W) - head(s - W);
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      return d / (2 * W); // (dψ/ds over the window is the mean curvature: on a turn ψ = -a, and k = -1/r)
    };
  const curv = (s) => {
    let k = 0;
    for (let j = -2; j <= 2; j++) k += turn(s + j * W * 0.5);
    return k / 5;
  };
  const fn = (grpo, t) => {
    const s = t * speed + s0,
      th0 = ph + t * 0.003, // (the round turns slowly about the summit, so its legs are not always the same)
      at = path.at(s, th0),
      x = horn.x + at.x,
      z = horn.z + at.z,
      hx = at.hx,
      hz = at.hz,
      yaw = Math.atan2(hx, hz),
      vy = (height(t + 0.5) - height(t - 0.5)) / 1,
      pitch = -Math.atan2(vy, speed),
      k = curv(s),
      bank = Math.atan2(speed * speed * k, g); // (the lift tilted toward the middle of the turn: tan bank = v^2 k / g)
    // the wings: a bout of beats as it climbs, or gliding
    const c = (((s % (path.L / bouts)) + path.L) % (path.L / bouts)) / speed,
      Ub = 0.75 + c / BEAT, // (the bout starts from the glide rising to the first top)
      inBout = c < BOUT,
      e = inBout ? sstep((Ub - 0.75) / 0.25) * (1 - sstep((Ub - (BEATS + 0.15)) / 0.3)) : 0,
      m = Math.max(0.7, Math.min(1.05, 1.05 - 0.14 * (Ub - 1)));
    beatPose(Ub, pose);
    G[0] = GLIDE[0] + 0.025 * Math.sin(t * 0.37 + ph) - 0.04 * Math.abs(Math.sin(bank));
    G[1] = GLIDE[1] + 0.02 * Math.sin(t * 0.23 + ph * 2);
    G[2] = GLIDE[2] + 0.05 * Math.sin(t * 0.29 + 2 + ph);
    G[3] = GLIDE[3];
    G[4] = GLIDE[4];
    G[5] = GLIDE[5] + 0.03 * Math.sin(t * 0.53 + 1 + ph);
    G[6] = GLIDE[6];
    G[7] = GLIDE[7] + 0.03 * Math.sin(t * 0.31 + 0.5 + ph); // (the elbow eased a little in and out, as a soaring bird trims its span)
    G[8] = GLIDE[8];
    G[9] = GLIDE[9];
    for (let i = 0; i < 10; i++) pose[i] = G[i] + (pose[i] - G[i]) * m * e;
    const [E, SW, F, HB, C, PT, BL, EF, EB, HR] = pose;
    for (let j = 0; j < 2; j++) {
      const kk = j ? -1 : 1;
      wings[j].rotation.set(0, kk * SW, kk * E);
    }
    U.uWyH.value[0] = F;
    U.uWyH.value[1] = HB;
    U.uWyH.value[2] = C;
    U.uWyH.value[3] = BL;
    U.uWyP.value = PT;
    U.uWyE.value[0] = EF;
    U.uWyE.value[1] = EB;
    U.uWyE.value[2] = HR;
    // the body: the swim's phase (bends that stay put in the sky: the wave runs back at its speed through the air), the bend into
    // the turn (in its own frame, the roll taken into account), the heave of the beat
    const kl = k * scale;
    U.uWyT.value = ((t * speed) / scale) * 0.07 + ph * 7;
    U.uWyA.value = 7 + 2 * e;
    U.uWyK.value[0] = kl * Math.cos(bank);
    U.uWyK.value[1] = kl * Math.sin(bank);
    U.uWyV.value[0] = Ub;
    U.uWyV.value[1] = e;
    U.uWyV.value[2] = HEAVE / scale;
    grpo.position.set(x, height(t) + HEAVE * e * heave(Ub), z);
    grpo.rotation.set(pitch, yaw, -bank, 'YXZ');
  };
  S.movers.push({ grp, fn });
  fn(grp, 0);
  return grp;
}
