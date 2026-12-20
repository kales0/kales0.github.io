// A NEAR SQUARE'S SHADOW FROM ITS FAR SHAPE, for every world (r14, helper "rapids"; first written for the Rapids in
// scenery/Monsoon.js). Called by SceneryBase after the scatter is built (and by MonsoonScenery itself; a square is only ever
// given one twin).
import { InstancedMesh, Sphere, Vector3 } from 'three';

/**
 * A NEAR SQUARE'S SHADOW FROM ITS FAR SHAPE (r14, JOB 1 / the gorge's count). Measured on the owner's card at s 5000 and in the
 * gorge at s 5800: the near versions of the forest giants, stones and houses drawn into the shadow cascades were the largest
 * single cost of the frame (kapok alone 300-314 thousand shadow triangles a frame, of 1.2-1.3 million). A shadow is an outline
 * on the ground; the far versions are built on the near ones' numbers (same outline, same big steps: docs/archive 4ap), so beyond
 * `near` metres, and in every cascade but the finest, a near square casts the far version's outline instead: a twin of the
 * square in the far geometry, sharing its copies' matrices, drawn only into the shadow maps, while the full square casts
 * nothing there. (The squares are 300-700 m across, so distance alone rarely applies; the cascades on High are 454, 996 and
 * 2662 m wide on a 2048 map: texels of 0.22, 0.49 and 1.3 m. A cascade wider than `coarse` cannot draw what the near version
 * adds to the far one's outline.) In the finest cascade, within `near` metres, where a shadow's small shapes can be made out,
 * the full square casts as before.
 * What is drawn in the picture, and every decision of the cull (what is seen, in which shape, whether it casts), is untouched.
 *
 * HOW, SO THAT IT COSTS NOTHING (r14, helper "perf"). The first way gave each twinned square three callbacks of its own and
 * left the full square in every cascade with its copies set to none: three.js issues a draw for an instanced mesh of no
 * copies all the same, so every twinned square was TWO draws a cascade instead of one, and every square carried callbacks
 * of its own (on the owner's card the frame is bound by the script that issues the draws, not by triangles: the merged
 * round-14 build drew 10-25 % fewer triangles and was slower). Now nothing is put on the meshes: before each cascade is
 * drawn (a rule given to the device's shadow pass, render/device/Device.js) each twinned square is given to that cascade in
 * ONE shape, by its `castShadow` and its twin's; the twins are shown only while the shadow maps are drawn, and everything is
 * put back after it. One draw a square a cascade, as without twins.
 * A square is twinned only where its far shape saves at least `MIN_SAVE` triangles over all its copies (less is nothing on
 * this card, and every object in the scene is a little script each frame).
 */
const MIN_SAVE = 3000;
const LIVE = new Set(); // (the twin lists of the sceneries that have them; one that is no longer in a scene is passed over)

const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/**
 * A COARSE CASCADE DRAWS ONLY WHAT CAN SHADE ITS OWN STRETCH (r15, helper "draws"). Each cascade's map is sampled only by
 * the pixels in its own band of distance from the eye (three's CSM: depth along the view, the bands of `csm.breaks`, each
 * widened by its fade margin). Yet every caster inside a cascade's box was drawn into it: the road, the land, the houses by
 * the road, drawn three times, once for the band they shade and twice for bands that never sample them (about a third of
 * all shadow draws). So before cascade k (k > 0) every caster whose shadow cannot reach band k is left out of it: its
 * bounding sphere swept along the sun's direction down to the lowest ground of the world (`floor`), all of it nearer the eye
 * than where band k begins (its fade included, with 5 % to spare). Where its shadow falls, the pixels sample a finer
 * cascade, which draws it as before; nothing it shades is sampled from band k. Objects not culled by the frustum
 * (`frustumCulled` false) and skinned ones are left alone. `__review.feature('shadowDepth', false)`: drawn into all, to compare.
 */
const SPH = new Sphere(),
  V1 = new Vector3(),
  V2 = new Vector3();
let CASTERS = null; // ({ list, at, scene }: every mesh of the scene, found again every few seconds)
function casters(scene, frame) {
  if (CASTERS && CASTERS.scene === scene && frame - CASTERS.at < 120) return CASTERS.list;
  const list = [];
  scene.traverse((o) => {
    if ((o.isMesh || o.isInstancedMesh) && !o.isSkinnedMesh && o.frustumCulled !== false && o.geometry) list.push(o);
  });
  CASTERS = { list, at: frame, scene };
  return list;
}
let FLOOR = { key: null, y: -100 };
function floorOf(gfx) {
  // (the lowest ground there is: the land's and the roads' lowest points, less a margin; worked out once a world)
  const S = gfx.__scenery;
  const key = S || gfx.scene;
  if (FLOOR.key === key) return FLOOR.y;
  let y = Infinity;
  if (S) {
    for (const i of S.islands || []) {
      const g = i.mesh && i.mesh.geometry;
      if (!g || !g.attributes.position) continue;
      if (!g.boundingBox) g.computeBoundingBox();
      if (g.boundingBox.min.y < y) y = g.boundingBox.min.y;
    }
    const T = S.track;
    for (const t of T ? [T, ...(T.routes || [])] : []) for (let k = 1; k < t.pos.length; k += 3) if (t.pos[k] < y) y = t.pos[k];
  }
  FLOOR = { key, y: (Number.isFinite(y) ? y : -100) - 30 };
  return FLOOR.y;
}

/**
 * HOW FAR A STILL CASTER'S SHADOW CAN RUN, by the land under it (for `depthCull`). From the top of its sphere along the sun,
 * in steps, until that ray is below the lowest ground anywhere across the sphere's width at that step (`groundAt`: the
 * land's own heights): past there every ray from it is inside the land, which shades that ground itself. A world with land
 * of its own making that `groundAt` does not know (shafts, decks: any mesh marked `land` that is not one of its islands)
 * uses the floor alone. Kept for each object while it stays where it is and the sun stays; a few worked out a frame.
 */
const RUN = new WeakMap();
let RUN_BUDGET = 0;
function runOf(S, o, c, rr, L, floor) {
  const k = RUN.get(o);
  if (k && k.lx === L.x && k.ly === L.y && k.lz === L.z && Math.abs(k.x - c.x) + Math.abs(k.y - c.y) + Math.abs(k.z - c.z) < 0.5) return k.len;
  const full = Math.max(0, (c.y + rr - floor) / -L.y);
  if (k && k.moved > 2) return full; // (it moves: the floor only)
  if (!S || !S.groundAt || S.__ownLand === true || RUN_BUDGET <= 0) return full;
  RUN_BUDGET--;
  const n = 16,
    step = full / n,
    top = c.y + rr;
  let len = full;
  for (let i = 1; i <= n; i++) {
    const t = i * step,
      x = c.x + L.x * t,
      z = c.z + L.z * t,
      y = top + L.y * t;
    let g = Infinity;
    for (const [dx, dz] of [
      [0, 0],
      [rr, 0],
      [-rr, 0],
      [0, rr],
      [0, -rr],
    ])
      g = Math.min(g, S.groundAt(x + dx, z + dz, floor));
    if (y < g) {
      len = t;
      break;
    }
  }
  RUN.set(o, { lx: L.x, ly: L.y, lz: L.z, x: c.x, y: c.y, z: c.z, len, moved: k ? k.moved + 1 : 0 });
  return len;
}

// THE RULE given to the device's shadow pass (render/device/Device.js `addRule`), once per device: for the whole pass the
// twins are shown and given their squares' counts (`begin`), before each cascade each square is put in one shape and the
// casters that cannot shade the cascade's band are left out (`cascade`), and everything is put back after (`end`).
const RULED = new WeakSet(); // (the devices given the rule)
function hook(gfx) {
  const dev = gfx.device;
  if (!dev || RULED.has(dev)) return;
  RULED.add(dev);
  let cam = null,
    frame = 0,
    twinned = false;
  const off = []; // (casters left out of the cascade being drawn: put back before the next and after the last)
  const putBack = () => {
    for (const o of off) o.castShadow = true;
    off.length = 0;
  };
  // (before each cascade: each square in one shape for it)
  const cascade = (shadow) => {
    putBack();
    twins(shadow);
    depthCull(shadow);
  };
  const depthCull = (shadow) => {
    const csm = gfx.csm;
    if (!csm || globalThis.__perf?.noShadowDepth) return;
    let k = -1;
    for (let i = 0; i < csm.lights.length; i++) if (csm.lights[i].shadow === shadow) k = i;
    if (k < 1 || !csm.breaks || csm.breaks.length <= k) return;
    const far = Math.min(cam.far, csm.maxFar),
      x = csm.breaks[k - 1],
      // (where band k begins, its fade margin included (CSMShader: margin 0.25 x², half of it before the break), 5 % to spare)
      limit = (x - 0.125 * x * x) * (far - cam.near) * 0.95,
      L = csm.lightDirection, // (from the sun, down)
      e = cam.matrixWorld.elements,
      fx = -e[8],
      fy = -e[9],
      fz = -e[10],
      cx = e[12],
      cy = e[13],
      cz = e[14],
      floor = floorOf(gfx),
      S = gfx.__scenery;
    if (!(L.y < -0.05)) return; // (a sun on the horizon: shadows without end; everything drawn)
    if (S && S.__ownLand === undefined) {
      // (land the islands do not know: see `runOf`)
      const isl = new Set((S.islands || []).map((i) => i.mesh));
      let own = false;
      S.group.traverse((q) => {
        if (q.userData && q.userData.land && q.isMesh && !isl.has(q) && q.name !== 'land') own = true;
      });
      S.__ownLand = own;
    }
    if (k === 1) RUN_BUDGET = 40; // (so many worked out a frame: the first frames of a world draw a little more, never less)
    for (const o of casters(gfx.scene, frame)) {
      if (!o.castShadow) continue;
      const bs = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
      if (!bs || bs.isEmpty()) continue;
      SPH.copy(bs).applyMatrix4(o.matrixWorld);
      const c = SPH.center,
        rr = SPH.radius,
        // (how far the shadow can run: from the top of the sphere down to the floor, along the sun)
        len = runOf(S, o, c, rr, L, floor),
        d1 = (c.x - cx) * fx + (c.y - cy) * fy + (c.z - cz) * fz,
        d2 = d1 + (L.x * fx + L.y * fy + L.z * fz) * len;
      if (Math.max(d1, d2) + rr < limit) {
        o.castShadow = false;
        off.push(o);
      }
    }
  };
  const twins = (shadow) => {
    if (globalThis.__perf?.noShadowFar) return;
    const sc = shadow.camera,
      w = sc.right - sc.left,
      p = cam.position;
    for (const L of LIVE) {
      if (!L.on) continue;
      const near = L.near,
        coarse = L.coarse,
        wide = w > coarse;
      for (const t of L.list) {
        if (!t.base) continue;
        const c = t.c,
          far = wide || Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) - t.r > near;
        t.sol.castShadow = !far;
        t.tw.castShadow = far;
      }
    }
  };
  dev.shadows.addRule({
    begin() {
      // (counted only for frames on which the depth cull, its one user, runs: the shader warm-up's pass (`noShadowDepth`) must
      //  not move the 120-frame refresh of the cached casters, or the frames after it cull another set than before it; and the
      //  review switch `feature('shadowFar', false)` (`noShadowFar` alone) must not stop the refresh while the cull goes on)
      if (!globalThis.__perf?.noShadowDepth) frame++;
      cam = gfx.camera;
      twinned = false;
      if (!LIVE.size || globalThis.__perf?.noShadowFar) return; // (no twins to deal: only the cascades' depth cull, `depthCull`)
      for (const L of LIVE) {
        if (L.S.disposed) {
          LIVE.delete(L);
          continue;
        }
        // (a scenery taken out of the scene, or not yet in it, is left alone)
        L.on = !!(L.S.group && L.S.group.parent);
        if (!L.on) continue;
        twinned = true;
        for (const t of L.list) {
          const s = t.sol;
          t.base = s.visible && s.castShadow && s.count > 0;
          t.tw.visible = t.base;
          if (t.base) t.tw.count = s.count;
        }
      }
    },
    // (the cascades are the sun's: CSM's lights. Any other shadow light is left alone)
    cascade(shadow, light) {
      if (cam && gfx.csm && gfx.csm.lights.includes(light)) cascade(shadow);
    },
    end() {
      putBack();
      cam = null;
      if (!twinned) return;
      for (const L of LIVE) {
        if (!L.on) continue;
        for (const t of L.list) {
          if (t.base) t.sol.castShadow = true;
          t.tw.visible = false;
          t.tw.castShadow = false;
        }
      }
    },
  });
}

export function shadowFromFar(S, near = 90, coarse = 700) {
  const sc = S.sc;
  if (!sc || !sc.built) return;
  // (a scenery may keep a prop out of this, `shadowFarSkip`: a list of prop names whose near shape must cast its own shadow)
  const skip = new Set(S.shadowFarSkip || []);
  let L = null;
  for (const l of LIVE) if (l.S === S) L = l;
  if (!L) LIVE.add((L = { S, near, coarse, list: [], on: false }));
  // (sceneries that have been thrown away: their groups have no parent and never will again; a parked one keeps its entry)
  for (const l of LIVE) if (l !== L && l.S.disposed) LIVE.delete(l);
  for (const b of sc.built) {
    const sol = b.solid;
    if (!b.lo || !b.cast || !sol.parent || b.twin || skip.has(b.prop)) continue;
    if ((tris(sol.geometry) - tris(b.lo.geometry)) * b.n < MIN_SAVE) continue;
    const tw = new InstancedMesh(b.lo.geometry, sol.material, sol.instanceMatrix.count);
    tw.instanceMatrix = sol.instanceMatrix;
    tw.instanceColor = sol.instanceColor;
    tw.boundingSphere = sol.boundingSphere.clone();
    tw.boundingBox = sol.boundingBox ? sol.boundingBox.clone() : null;
    if (sol.customDepthMaterial) tw.customDepthMaterial = sol.customDepthMaterial;
    if (sol.customDistanceMaterial) tw.customDistanceMaterial = sol.customDistanceMaterial;
    tw.matrix.copy(sol.matrix);
    tw.matrixWorld.copy(sol.matrixWorld);
    tw.matrixAutoUpdate = false;
    tw.castShadow = false;
    tw.receiveShadow = false;
    tw.name = 'shadowtwin';
    tw.userData.mayCast = true; // (it casts only by this rule's say: the shaders' warm-up, game/Warm.js `_warmShadows`, draws it)
    tw.count = 0;
    tw.visible = false;
    sol.parent.add(tw);
    b.twin = tw;
    L.list.push({ sol, tw, c: b.c, r: b.r, base: false });
  }
  if (S.gfx) {
    S.gfx.__scenery = S; // (the world whose ground is the floor of `depthCull`)
    hook(S.gfx);
  }
}
