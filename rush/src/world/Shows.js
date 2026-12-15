// Showmanship: THE RUNNER. A circuit names its set piece in `meta.theme.extras.show`; the set piece itself is one file in
// world/shows (found by the build: world/shows/index.js is generated), what they are all made with is world/ShowTools.js, and
// this file wakes the show as the player comes near (or the camera, in the menus), tells it where they are along the lap
// and how fast (so its high point lands as they pass), and puts it to sleep behind them. It also lights whatever in a
// world burns (`FLAMES`) and answers a car going through a ring in a jump gap (`hoopTick`).
//
// Each show is something only that world would do. As the files stand:
//   serpent    Solstice Circuit      the leviathan whose coils stand in the jump gaps breaches beside the Harbour
//                                    Slalom, goes over the road in one long arc and dives the other side. You
//                                    drive under its belly through what is pouring off it.
//   avalanche  Frostbite Peaks       the slope above the Avalanche Chute lets go: it comes down one side, goes over
//                                    the chute as a roof of snow and on down the other, clods of snow with it, and
//                                    under it is a whiteout.
//   dragon     Cinder Crown          the road runs through the ribcage of something long dead. Fire runs rib to
//                                    rib ahead of the car, and the skull at the end of it lifts and answers.
//   convoy     Starfall Station      the freighters holding off Solar Sweep light their drives and jump, one
//                                    after another, as you draw level: flash, shock ring, a trail of light.
//   spouts     Jade Rapids           the vents in the river bed go off just ahead of the car, a column of spray
//                                    either side of the road.
//   breach     Leviathan's Wake      a leviathan goes over each hop of Breach Bay ahead of the car.
//   deeps      Obsidian Deeps        not one set piece: everything in the canyon that answers a car coming.
//   broadside  Dreadnought Run       the battleship's deck guns hold their fire until the car is level with each.
//
// How it stays cheap:
//   · every particle is simulated in the vertex shader from its birth record (position, velocity, drag, gravity,
//     colour ramp row). The CPU writes sixteen floats when one is born and never touches it again, and only the
//     records written this frame are sent to the GPU.
//   · particle fire, smoke, snow, water, shock rings, light trails and the pools of light on the road are all one
//     material and one draw call per circuit: premultiplied alpha lets additive and solid particles share a blend
//     state, so nothing is sorted and nothing changes state. (The fires that burn on props are not particles since
//     round 17 but soft fire, props/softflame.js: see `flameSoft` below. Only their sparks are particles.)
//   · the creatures and ships use the materials every world already has. The serpent's body is one tube skinned on
//     the CPU (about 1,100 vertices) only while it is in the air.
//   · a show is asleep (nothing drawn, nothing ticked) unless the player is within reach of it.
// None of it touches the car.
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  Group,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InstancedMesh,
  InterleavedBufferAttribute,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  BackSide,
  DoubleSide,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Quaternion,
  RedFormat,
  Raycaster,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  SphereGeometry,
  Color,
  Vector3,
} from 'three';
import { Geo } from './Geo.js';
import { leviathan } from './Beasts.js';
import { waterMaterial, fallMaterial, waterEnv } from '../render/Water.js';
import { TrackFrame } from '../track/Track.js';
import {
  C,
  CLOUD,
  COOL,
  CORE,
  DISC,
  DROP,
  DUSK_C,
  EMBER,
  F,
  FIRE,
  FLASH,
  FOAM,
  FX_FRAG,
  FX_VERT,
  Fx,
  GLINT,
  HEAT,
  M,
  MIST,
  POWDER,
  PUFF,
  Q,
  ROWS,
  S1,
  SHEET_FRAG,
  SNOW,
  STREAK,
  softRing,
  TMP_C,
  UP,
  V,
  V2,
  V3,
  VEIL,
  WARP,
  WHITE,
  WHITE_C,
  due,
  frame,
  hex,
  mix3,
  noise,
  ramp,
  rnd,
  sat,
  smooth,
  tubeGeo,
  whiteout,
} from './ShowTools.js';
import { SHOWS } from './shows/index.js';
import { softFlamesAt } from './props/softflame.js';

// Things that burn, in any world: [prop, where on it, how big]. They were glowing cones once, and looked like it.
// A row whose prop this world does not have is skipped (`flameSetup`). A fourth entry names a prop only the right world has:
// every world has a `gantry`, but only the fire world's has braziers on it, and without the check the other worlds' start
// lines had two fires hanging in the air above them.
// (Two rows for a `bridgehead` stood here: that prop was a prototype deleted on 12 December, and the rows went on 15 December.)
const FLAMES = [
  ['x_vent', [0, 1.15, 0], 0.5],
  ['ziggurat', [0, 45, 0], 1.85], // (in the temple's top bowl, whose coals are at y 44.8, and short of the roof over it at 50.6: a soft flame rises 2.8 times its size. It was at 51.4 and 3.6: a fire inside the roof, and none in the bowl.)
  ['smelter', [0, 46.6, 0], 3],
  ['gantry', [16, 19.9, 0], 1.2, 'ziggurat'],
  ['gantry', [-16, 19.9, 0], 1.2, 'ziggurat'],
];
// (r17: the gantry's baskets have had their own soft fire since round 16 (scenery/Cinder.js `flameSpots('gantry')`): with the
//  shows' fires soft too, these two would burn a second fire in the same baskets)
const FIRE_HAS_OWN = new Set(['gantry']);
function flameSetup(S) {
  const out = [];
  for (const [prop, at, size, needs] of FLAMES) {
    if (!S.props[prop] || (needs && !S.props[needs])) continue;
    if (FIRE_HAS_OWN.has(prop) && !FIRE_OLD()) continue;
    const a = S._emitters(prop, at),
      b = S._emitters(prop, [at[0], at[1] + 1, at[2]]);
    a.forEach((p, i) => out.push({ p, s: size * p.distanceTo(b[i]) }));
  }
  return out;
}
// THE SHOWS' FIRES ARE SOFT FIRE (r17). They were puffs of the particle fire, camera-facing cards tested against the scene only
// at their middle: from close by a bonfire's flame washed over the logs in front of it (the review, FR1), a torch's over its
// cup. Now each is a flame of the soft fire (props/softflame.js), which is tested against the scene at the depth of the fire it
// shows, in the circuit's one draw of it where there is one (else one draw for all of them). Sized as the puffs were: they rose
// about three times `s` and were about `s` across. Only the sparks are still particles. `__showFire = false` before loading:
// the old puffs.
const FIRE_OLD = () => globalThis.__showFire === false;
function flameSoft(S, flames) {
  if (FIRE_OLD() || !flames.length) return null;
  const spots = flames.map((f) => ({ p: [f.p.x, f.p.y - 0.1 * f.s, f.p.z], h: 2.8 * f.s, r: 0.85 * f.s, kind: 'wood', lean: [0.08, 0.04], bright: 1.25 }));
  return softFlamesAt(S.group, spots, { into: S._fires || null, uLife: S._lifeTime || null });
}
function flameTick(sh, dt, cam) {
  const fx = sh.fx,
    soft = !!sh.soft;
  if (sh.soft && sh.soft !== sh.S._fires) sh.soft.update(sh.cam, (sh.ft = (sh.ft || 0) + dt));
  for (const f of sh.flames) {
    const p = f.p,
      dx = p.x - cam.x,
      dy = p.y - cam.y,
      dz = p.z - cam.z,
      d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 340 * 340) continue;
    const s = f.s;
    let n = due(f, 'n', d2 > 170 * 170 ? 9 : 17, dt);
    while (n--) {
      if (!soft)
        fx.emit(
          FIRE,
          PUFF,
          p.x + rnd(-0.3, 0.3) * s,
          p.y + rnd(0, 0.4) * s,
          p.z + rnd(-0.3, 0.3) * s,
          rnd(-0.7, 0.7) * s,
          rnd(2.6, 5) * s,
          rnd(-0.7, 0.7) * s,
          rnd(0.55, 0.95),
          0.95 * s,
          rnd(1.7, 2.4) * s,
          -3.5 * s,
          1.3,
        );
      if (n % 5 === 0)
        fx.emit(EMBER, STREAK, p.x, p.y + s, p.z, rnd(-2, 2) * s, rnd(4, 9) * s, rnd(-2, 2) * s, rnd(0.6, 1.2), 0.07 * s + 0.08, 0.04, -2, 0.8, 0.02);
    }
  }
}

/** Going through a ring in a jump gap: it flares, a wave goes out from it, and it throws off what it is made of. */
function hoopTick(sh, S, cam) {
  for (const h of sh.hoops) {
    const dx = cam.x - h.p.x,
      dy = cam.y - h.p.y,
      dz = cam.z - h.p.z,
      d2 = dx * dx + dy * dy + dz * dz;
    if (h.fired) {
      if (d2 > h.R * h.R * 16) h.fired = false;
      continue;
    }
    if (d2 > h.R * h.R || Math.abs(dx * h.T.x + dy * h.T.y + dz * h.T.z) > 7) continue;
    h.fired = true;
    h.flash = 1;
    const fx = sh.fx,
      T = h.T,
      X = h.X,
      R = h.R,
      row = h.kit === 'ember' || h.kit === 'fire' ? EMBER : h.kit === 'warp' ? WARP : GLINT; // (h.kit: the kit's hoop style, see world/Extras.js)
    // (the wave that goes out from the ring and its flash: soft puffs round the circle, as the other shows' rings. They were
    //  RINGs, thin hard-edged hoops.)
    softRing(fx, row, h.p, T, R * 0.95, R * 1.6, 0.7, R * 0.16, R * 0.42);
    softRing(fx, h.kit === 'warp' ? FLASH : row, h.p, T, R, R * 0.9, 0.45, R * 0.1, R * 0.24);
    for (let i = 0; i < 80; i++) {
      const a = Math.random() * 6.2832,
        c = Math.cos(a),
        sn = Math.sin(a),
        v = rnd(5, 22),
        w = rnd(18, 70);
      fx.emit(
        h.kit === 'fire' && i % 3 === 0 ? FIRE : row,
        h.kit === 'fire' && i % 3 === 0 ? PUFF : STREAK,
        h.p.x + X.x * c * R,
        h.p.y + sn * R,
        h.p.z + X.z * c * R,
        X.x * c * v + T.x * w,
        sn * v + T.y * w,
        X.z * c * v + T.z * w,
        rnd(0.5, 1.2),
        h.kit === 'fire' && i % 3 === 0 ? 2 : 0.5,
        h.kit === 'fire' && i % 3 === 0 ? 5 : 0.15,
        9,
        1,
        0.03,
      );
    }
    S.booms.push({ x: h.p.x, y: h.p.y, z: h.p.z, size: 0.35 });
  }
}

/**
 * Build the circuit's set piece, if its theme names one (`extras.show`), and light whatever in this world burns.
 * (A generator: a show's own `setup` may be one too, yielding between its pieces of work, so that building it never holds a frame up.)
 */
export function* showSetup(S) {
  const x = S.ctx.theme && S.ctx.theme.extras,
    def = SHOWS[x && x.show];
  let st = def ? def.setup(S) : null;
  if (st && typeof st.next === 'function') st = yield* st;
  yield;
  const flames = flameSetup(S).concat(S._hoopFlames || []),
    hoops = S._hoops || [];
  if (!st && !flames.length && !hoops.length) return;
  const fx = new Fx(10240);
  S.group.add(fx.mesh);
  if (st) {
    if (st.grp) st.grp.visible = true;
    if (st.ice) st.ice.visible = true;
    if (st.sheet) st.sheet.visible = true;
  } // everything is drawn once before it is put to sleep, so no shader is built mid-race
  S._show = { def: st ? def : null, fx, st, flames, hoops, hint: 0, speed: 60, awake: false, warm: 4, S, soft: flameSoft(S, flames), cam: null };
}

/** Each frame: where the player (or the camera) is along the lap and how fast, and whatever the set piece does about it. */
export function showTick(S, dt, camera, focus) {
  const sh = S._show;
  if (!sh || !(dt > 0)) return;
  sh.cam = camera;
  if (sh.flames.length) flameTick(sh, dt, camera.position);
  if (sh.hoops.length) hoopTick(sh, S, camera.position);
  if (!sh.def) {
    sh.fx.update(dt);
    return;
  }
  const t = S.track,
    n = t.count,
    p = focus || camera.position,
    was = sh.hint;
  t.locate(p.x, p.y, p.z, sh.hint, F);
  if ((F.px - p.x) ** 2 + (F.py - p.y) ** 2 + (F.pz - p.z) ** 2 > 200 * 200) {
    // lost it (a teleport, a route, the menus): look again
    let best = 1e18;
    for (let k = 0; k < n; k += 5) {
      const i = k * 3,
        d = (t.pos[i] - p.x) ** 2 + (t.pos[i + 1] - p.y) ** 2 + (t.pos[i + 2] - p.z) ** 2;
      if (d < best) {
        best = d;
        sh.hint = k;
      }
    }
  } else sh.hint = ((F.u % n) + n) % n;
  const u = sh.hint;
  let du = u - was;
  if (du > n / 2) du -= n;
  else if (du < -n / 2) du += n;
  if (Math.abs(du) < 70) sh.speed += (Math.min(180, (Math.max(0, du) * t.ds) / dt) - sh.speed) * Math.min(1, dt * 5);
  const ahead = (at) => {
      let d = at - u;
      d = ((d % n) + n) % n;
      return d > n / 2 ? d - n : d;
    },
    P = { ahead, pos: p, cam: camera && camera.position, eta: (at) => (ahead(at) * t.ds) / Math.max(28, sh.speed) };
  if (sh.def.always) sh.def.always(S, sh.st, sh.fx, dt, P, u); // something this world does wherever the player is (spray off a car in the river)
  const near = Math.abs(ahead(sh.st.u)) < (sh.def.reachOf ? sh.def.reachOf(sh.st) : sh.def.reach);
  if (near) {
    const pr = S.ctx.preset || {},
      L = pr.light || [1, 1, 1],
      k = Math.max(0.3, Math.min(1.05, (pr.intensity === undefined ? 3.4 : pr.intensity) / 3.4)) * (pr.night ? 0.55 : 1);
    sh.fx.mat.uniforms.uLit.value.set(L[0] * k, L[1] * k, L[2] * k);
    sh.def.tick(S, sh.st, sh.fx, dt, P);
    sh.awake = true;
  } else if (sh.awake || sh.warm === 1) {
    sh.awake = false;
    sh.def.sleep(sh.st, S);
  }
  if (sh.warm) sh.warm--;
  sh.fx.update(dt);
}
