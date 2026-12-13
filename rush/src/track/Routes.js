// Routes: open paths that leave the circuit at one named mark and come back to it at another.
//
// A route is a Track like the circuit is (same arrays, same queries), only it does not wrap. Two ways to make one:
//
//  · with the turtle, exactly as a circuit is laid out. It starts as a lane alongside the circuit, so the fork and the merge
//    have to be on straights; in between it can do anything the circuit can. Flex straights are solved so it ends where the
//    circuit is, and whatever is left over is spread along its length.
//  · as an offset from the circuit, sample by sample: a road underneath it, or one that shadows it round a bend.
//
// Cars change path by driving across the open edge between a lane and the circuit (or, for a road underneath, by driving
// into one of the holes above it). Race position is always reckoned in the circuit's own coordinate: see toMain.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { TrackBuilder, FLAG } from './TrackBuilder.js';
import { Track, TrackFrame } from './Track.js';
import { smoothstep } from '../core/math.js';

const W0 = 0.14; // half-width a lane starts from and tapers back to
const F = new TrackFrame();

function poseBeside(track, u, side, out, half = W0) {
  track.frameAt(u, F);
  const r = new Vector3(F.rx, F.ry, F.rz),
    n = new Vector3(F.nx, F.ny, F.nz),
    t = new Vector3(F.tx, F.ty, F.tz);
  out.pos = new Vector3(F.px, F.py, F.pz).addScaledVector(r, side * (F.halfWidth + half));
  out.q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(r, n, t.clone().negate()));
  out.t = t;
  return out;
}

/** Least squares for a handful of flex lengths: Σ x·dir ≈ err. */
function solveFlex(dirs, err) {
  const k = dirs.length,
    A = [],
    b = [];
  for (let i = 0; i < k; i++) {
    A.push(dirs.map((d) => d.dot(dirs[i])));
    A[i][i] += 1e-6;
    b.push(dirs[i].dot(err));
  }
  for (let i = 0; i < k; i++) {
    // Gauss–Jordan, k ≤ 3
    let piv = i;
    for (let j = i + 1; j < k; j++) if (Math.abs(A[j][i]) > Math.abs(A[piv][i])) piv = j;
    [A[i], A[piv]] = [A[piv], A[i]];
    [b[i], b[piv]] = [b[piv], b[i]];
    const d = A[i][i] || 1e-9;
    for (let j = 0; j < k; j++)
      if (j !== i) {
        const f = A[j][i] / d;
        for (let c = i; c < k; c++) A[j][c] -= f * A[i][c];
        b[j] -= f * b[i];
      }
  }
  return b.map((v, i) => v / (A[i][i] || 1e-9));
}

/**
 * Where a lane begins (or ends) beside the circuit, the circuit's rail does not die away to a point with another starting
 * abruptly beside it: it stands at full height to the last row, and the lane's outer rail (28 cm outside it, and widening
 * from there) carries on as the same wall. `dir` −1: the rows up to u; +1: the rows from u on.
 */
function handOver(track, u, side, dir) {
  const h = track.handover || (track.handover = new Map()),
    bit = side > 0 ? 1 : 2;
  for (let k = 0; k <= 5; k++) {
    const i = track._ix(dir < 0 ? Math.ceil(u) - k : Math.floor(u) + k);
    h.set(i, (h.get(i) || 0) | bit);
  }
}

function turtleRoute(track, sp) {
  const uA = track.marks[sp.from],
    uB = track.marks[sp.to];
  if (uA === undefined || uB === undefined || uB <= uA) throw new Error(`route ${sp.name}: marks ${sp.from} → ${sp.to} are missing or out of order`);
  const side = sp.side || 1,
    xs = sp.exitSide || side,
    hw = sp.hw || 8;
  // `air`: a road that begins in the middle of a jump, beside the circuit's own flight (the circuit narrows there, and a car outside
  // it is this road's from then on). It has no lane in: it starts full width, in the air, and its builder lays the rest of the flight
  // (`b.fly`) and then its landing.
  const air = !!sp.air;
  const A = poseBeside(track, uA, side, {}, air ? hw : W0),
    B = poseBeside(track, uB, xs, {});
  const inner = side > 0 ? 'openL' : 'openR',
    innerX = xs > 0 ? 'openL' : 'openR';
  const run = (flex) => {
    const b = new TrackBuilder({ step: 1, halfWidth: air ? hw : W0 });
    b.baseHalfWidth = hw;
    b.pos.copy(A.pos);
    b.q.copy(A.q);
    b.startPos = A.pos.clone();
    b.startQ = A.q.clone();
    b._push(air ? FLAG.NORESPAWN : FLAG.SURFACE | FLAG.RAIL | (side > 0 ? FLAG.OPEN_L : FLAG.OPEN_R));
    /** (air) The rest of the flight, `horizontal` metres on, at the speed the circuit's own cars have here; then this road is its own. */
    b.fly = (horizontal, name) => {
      const i = Math.floor(uA),
        v = track.launch[i] || 110;
      b.gap(horizontal, { v0: v, g: sp.g ?? 26, name: name || sp.name });
      b.features.pop();
      return b.mark('_in');
    };
    /** The lane widening out of nothing beside the circuit, then `run` metres still alongside it. */
    b.enter = (taper, runLen = 0, o = {}) => {
      b.seg(taper, { shift: side * (hw - W0), hw, [inner]: true, ...o });
      if (runLen) b.seg(runLen, { [inner]: true, ...o });
      return b.mark('_in');
    };
    /** Alongside the circuit again for `run` metres, then narrowing to nothing. */
    b.exit = (runLen, taper, o = {}) => {
      b.mark('_out');
      if (runLen) b.seg(runLen, { [innerX]: true, ...o });
      return b.seg(taper, { shift: -xs * (hw - W0), hw: W0, [innerX]: true, ...o });
    };
    sp.build(b, flex);
    return b;
  };
  const names = sp.flex || [],
    zero = {};
  for (const k of names) zero[k] = 0;
  const b0 = run(zero),
    dirs = names.map((k) => b0.flexDirs[k]);
  if (dirs.some((d) => !d)) throw new Error(`route ${sp.name}: a flex straight is missing`);
  const flex = { ...zero };
  if (names.length)
    solveFlex(dirs, B.pos.clone().sub(b0.pos)).forEach((v, i) => {
      flex[names[i]] = v;
    });
  const b = names.length ? run(flex) : b0;
  // whatever the flex could not take up is shared out along the middle of the route, so both lanes stay exactly alongside
  const left = B.pos.clone().sub(b.pos),
    i0 = b.marks._in ?? 0,
    i1 = b.marks._out ?? b.points.length - 1;
  b.points.forEach((q, i) => {
    q.p.addScaledVector(left, i <= i0 ? 0 : i >= i1 ? 1 : smoothstep((i - i0) / (i1 - i0)));
  });
  b.open = true;
  const rt = new Track(b);
  const jIn = rt.marks._in ?? 0,
    jOut = rt.marks._out ?? rt.count - 1,
    tail = rt.count - 1 - jOut;
  Object.assign(rt, {
    name: sp.name,
    kind: 'side',
    main: track,
    side,
    exitSide: xs,
    uA,
    uB,
    secret: !!sp.secret,
    ai: sp.ai ?? 0.3,
    label: sp.label || null,
    rough: sp.rough || 0,
    note: sp.note || null,
    tint: sp.tint || null,
    bare: !!sp.bare,
    hidden: !!sp.hidden,
    jIn,
    jOut,
    entry: { u0: uA, u1: uA + jIn, side },
    exit: { j0: jOut, side: -xs },
    xu0: uB - tail,
    flex,
    residual: left.length(),
    headingError: Math.acos(Math.min(1, b.fwd.dot(B.t))) * 57.2958,
    map: { kind: 'lane', tail },
  });
  linkRoute(rt);
  const open = (u0, u1, f) => {
    for (let i = Math.ceil(u0); i <= Math.floor(u1); i++) track.flags[i] |= f;
  };
  open(uA, uA + jIn, side > 0 ? FLAG.OPEN_R : FLAG.OPEN_L);
  open(uB - tail, uB, xs > 0 ? FLAG.OPEN_R : FLAG.OPEN_L);
  handOver(track, uA, side, -1);
  handOver(track, uB, xs, 1);
  return rt;
}

/**
 * sp.offset(t, frame, E) → { lat, lift, hw, flags } for t 0..1 between the two marks: the route's centre line is the circuit's,
 * moved `lat` to the right and `lift` along its normal. E is the lateral distance at which a lane of half-width sp.hw sits
 * exactly alongside. sp.mergeFrom: the fraction after which it is a lane alongside on `exitSide` (cars may cross back).
 */
function offsetRoute(track, sp) {
  const uA = track.marks[sp.from],
    uB = track.marks[sp.to];
  if (uA === undefined || uB === undefined || uB <= uA) throw new Error(`route ${sp.name}: marks ${sp.from} → ${sp.to} are missing or out of order`);
  // (a road over the roofs: it is got on to by a ramp standing in the circuit's own road and left by its end or its edge, so it has no lanes)
  const roof = sp.kind === 'roof';
  const xs = sp.exitSide || 1,
    hw = sp.hw || 8,
    points = [],
    mf = roof ? 2 : (sp.mergeFrom ?? 0.85),
    ef = sp.enterTo ?? 0,
    es = sp.side || xs;
  for (let i = Math.ceil(uA); i <= Math.floor(uB); i++) {
    track.frameAt(i, F);
    const t = (i - uA) / (uB - uA),
      s = sp.offset(t, F, F.halfWidth + (sp.hw || 8));
    const fl =
      (s.flags ?? FLAG.SURFACE | FLAG.RAIL) |
      (t >= mf ? (xs > 0 ? FLAG.OPEN_L : FLAG.OPEN_R) : 0) |
      (t <= ef && ef > 0 ? (es > 0 ? FLAG.OPEN_L : FLAG.OPEN_R) : 0);
    points.push({
      p: new Vector3(F.px + F.rx * s.lat + F.nx * s.lift, F.py + F.ry * s.lat + F.ny * s.lift, F.pz + F.rz * s.lat + F.nz * s.lift),
      u: new Vector3(F.nx, F.ny, F.nz),
      hw: s.hw ?? hw,
      kc: 0,
      launch: 0,
      flags: fl,
    });
  }
  const rt = new Track({ points, features: [], pads: [], open: true });
  const jOut = Math.round(mf * (rt.count - 1)),
    k = (uB - uA) / (rt.count - 1);
  Object.assign(rt, {
    name: sp.name,
    kind: sp.kind || (ef > 0 ? 'side' : 'drop'),
    main: track,
    side: es,
    exitSide: xs,
    uA,
    uB,
    note: sp.note || null,
    tint: sp.tint || null,
    bare: !!sp.bare,
    hidden: !!sp.hidden,
    rough: sp.rough || 0,
    secret: !!sp.secret,
    ai: ef > 0 || roof ? (sp.ai ?? 0.3) : 0,
    label: sp.label || null,
    under: !!sp.under,
    // the foot of the ramp, in the circuit's samples: a car in the road that drives on to it there is on this route (Vehicle._locate)
    ramp: roof ? { u0: uA + sp.ramp[0] / track.ds, u1: uA + sp.ramp[1] / track.ds } : null,
    fall: roof, // off its edge is on to the circuit underneath
    jIn: ef > 0 ? Math.round(ef * (rt.count - 1)) : -1,
    jOut,
    entry: ef > 0 ? { u0: uA, u1: uA + (uB - uA) * ef, side: es } : null,
    exit: { j0: jOut, side: -xs },
    xu0: uA + (uB - uA) * mf,
    holes: [],
    residual: 0,
    headingError: 0,
    flex: {},
    map: { kind: 'offset', k },
  });
  linkRoute(rt);
  // strips: [fraction along, length in metres, place across −1…+1]
  for (const [t, len, frac] of sp.pads || []) {
    const j0 = Math.round(t * (rt.count - 1)),
      j1 = j0 + Math.round(len / rt.ds),
      c = frac * (hw - 3.6),
      q = rt.pads.length;
    rt.pads.push({ u0: j0, u1: j1, a0: c - 2.2, a1: c + 2.2 });
    for (let j = j0; j <= j1 && j < rt.count; j++) rt.padIndex[j] = q;
  }
  if (roof) return rt;
  for (let i = Math.ceil(uA + (uB - uA) * mf); i <= Math.floor(uB); i++) track.flags[i] |= xs > 0 ? FLAG.OPEN_R : FLAG.OPEN_L;
  if (ef > 0) for (let i = Math.ceil(uA); i <= Math.floor(uA + (uB - uA) * ef); i++) track.flags[i] |= es > 0 ? FLAG.OPEN_R : FLAG.OPEN_L;
  if (ef > 0) handOver(track, uA, es, -1);
  handOver(track, uB, xs, 1);
  return rt;
}

/**
 * Past the end of a lane the two roads are still edge to edge for a few metres before they part (and the same before one
 * comes back). Neither has a rail or a rim there, or each would stand on the other's surface: both start at the point of the gore.
 */
function gore(track, rt) {
  const G = new TrackFrame(),
    n = track.count,
    wrap = (u) => ((u % n) + n) % n;
  const walk = (j0, dir, mainSide, each) => {
    const mine = mainSide > 0 ? FLAG.OPEN_L : FLAG.OPEN_R,
      theirs = mainSide > 0 ? FLAG.OPEN_R : FLAG.OPEN_L;
    for (let j = j0, k = 0; j > 0 && j < rt.count - 1 && k < 14; j += dir, k++) {
      // (a few metres only: two roads that run on side by side keep their rails)
      const i = j * 3,
        a = -mainSide * rt.halfWidth[j];
      track.locate(rt.pos[i] + rt.rgt[i] * a, rt.pos[i + 1] + rt.rgt[i + 1] * a, rt.pos[i + 2] + rt.rgt[i + 2] * a, rt.toMain(j), G);
      const gap = mainSide * G.d - G.halfWidth;
      if (gap > 1.0 || gap < -3 || Math.abs(G.h) > 0.8) break;
      rt.flags[j] |= mine;
      track.flags[wrap(Math.floor(G.u))] |= theirs;
      track.flags[wrap(Math.ceil(G.u))] |= theirs;
      each(j, G.u);
    }
  };
  if (rt.entry && rt.jIn >= 0)
    walk(Math.ceil(rt.jIn), 1, rt.side, (j, u) => {
      rt.entry.u1 = Math.max(rt.entry.u1, u);
    });
  walk(Math.floor(rt.jOut), -1, rt.exitSide, (j, u) => {
    rt.exit.j0 = Math.min(rt.exit.j0, j);
    rt.xu0 = Math.min(rt.xu0, u);
  });
}

/** For offset routes: a lane's lateral offset and half-width where it tapers in over the first `a` of its length and out over the last `b`. */
export function laneTaper(t, a, b, hw) {
  const k = Math.min(1, t / a, (1 - t) / b);
  return W0 + (hw - W0) * smoothstep(k);
}
/**
 * Give a route its two conversions: its own sample j → the circuit's u, and back. They are worked out from numbers the route
 * carries (`map`, with uA, uB, jIn, jOut and count), not from anything captured when it was built, so a route that has come
 * across from a worker thread as plain data (track/Carry.js) is given exactly the same ones.
 */
export function linkRoute(rt) {
  const { uA, uB, jIn, jOut } = rt,
    last = rt.count - 1;
  if (rt.map.kind === 'offset') {
    const k = rt.map.k;
    rt.toMain = (j) => uA + j * k;
    rt.fromMain = (u) => (u - uA) / k;
  } else {
    const tail = rt.map.tail;
    rt.toMain = (j) => (j <= jIn ? uA + j : j >= jOut ? uB - (last - j) : uA + jIn + ((uB - tail - uA - jIn) * (j - jIn)) / (jOut - jIn));
    rt.fromMain = (u) =>
      u <= uA + jIn ? u - uA : u >= uB - tail ? last - (uB - u) : jIn + ((jOut - jIn) * (u - uA - jIn)) / Math.max(1, uB - tail - uA - jIn);
  }
  return rt;
}
/** Build every route in `specs` and hang them on the circuit. */
export function buildRoutes(track, specs) {
  track.routes = specs.map((sp) => (sp.offset ? offsetRoute(track, sp) : turtleRoute(track, sp)));
  for (const r of track.routes) gore(track, r);
  for (const h of track.holes) {
    const r = track.routes.find((x) => x.name === h.route);
    if (r) r.holes.push(h);
  }
  return track.routes;
}
