// PYRE — Cinder Crown. A live volcano with a racetrack for a crown: Forgegate, the Ember
// Switchbacks, the Caldera and its watching idols, Hellmouth (bored through the ribcage
// of something that died here), the Eruption Field, the Cinder Wall, Charwood and the Styx.
// Basalt, bone, iron and fire.
import { registerPalette, SURF, surfOf } from '../Surface.js';
import { featureOf } from '../../track/Track.js';
import { sectionPoint } from '../../track/Section.js';
import { spent, slots } from '../../core/Slice.js';
import {
  AdditiveBlending,
  DoubleSide,
  ShaderMaterial,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ConeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  TetrahedronGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  RingGeometry,
  MeshBasicMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { paintVeins } from '../VeinPaint.js';
import { awaitJob } from '../../core/Jobs.js';
import { SceneryBase, propKit } from '../SceneryBase.js';
import { Geo, rgb } from '../Geo.js';
import { flameSpots, softFlames } from '../props/softflame.js';
import { makeGroundMaterial } from '../../render/Ground.js';
import { heatGlow, lavaFallMaterial, lavaFlowMaterial, mistMaterial, lavaTex, LAVA } from '../../render/Lava.js';
import { lavaCascade, lavaStrip, joinRuns } from '../LavaRun.js';
import { puffs, embers, crust } from '../props/cinderAir.js';
import { pyramid, causeway, seaRafts, heatRing, machinery, SPECS, tierY, stairW } from '../props/pyramid.js';
import { Sparks } from '../../render/Particles.js';
import { firebirdFlock, firebirdPlace } from '../props/firebird.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp, clamp } from '../../core/math.js';

const SL = slots(30); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  basalt: 0x4c4650,
  dbasalt: 0x2e2a34,
  obsidian: 0x201a2a,
  ash: 0x6b5f5c,
  lash: 0x8d807a,
  iron: 0x574c50,
  rust: 0x7a3b22,
  brass: 0xb8862e,
  // (r14: "smooth cream, clay-model look": the bones of something dead on a burning mountain for an age are not cream. Old bone,
  //  weathered grey-ivory, darker and sooted where it is thinner or nearer the ash: a step down in both)
  bone: 0xb9ab92,
  dbone: 0x6f6252,
  char: 0x2c2224,
  blood: 0x8a1c14,
  crimson: 0xc22a18,
  stone: 0x625a62,
  dstone: 0x3e3840,
  smoke: 0x4a4246,
  sulphur: 0xd6b830,
  salt: 0xe2dcc4,
};
// (obsidian is glass: smooth, not the grain of rock; smoke is not stone. The red stone of the idols' topknots is said where it is used.)
registerPalette(P, { crimson: 'cloth', blood: 'cloth', obsidian: 'paint', smoke: 'paint' });
const G = { ember: [3.6, 0.85, 0.1], hot: [3.8, 2.4, 0.5], red: [3.2, 0.22, 0.08], blue: [0.5, 1.5, 3.6], lava: [3.4, 1.1, 0.12], white: [3.2, 2.8, 1.8] };
// (how far each strewn thing reaches from its middle at scale 1: what a cleared way keeps out)
const FOOT = { ruin: 11, columns: 9, obelisk: 3, geyser: 4.8, egg: 4.8, geode: 3, fumarole: 3.2, boulder: 6, spire: 4, chartree: 2 };
// (r13b: "candy-coloured": magenta, cyan, violet, green and yellow at full strength. Glowstone grown in a volcano's heat: warm
//  amber and honey most of all, a pale rose, and here and there a cold pale blue or lilac for the eye to rest on; none of
//  them at full saturation)
const CRYSTAL = [0xffb070, 0xffc890, 0xff9a78, 0xf0b0d8, 0xa8d8ff, 0xffb070, 0xc8b0ff];
// THE LIGHT OF GLOWSTONE DEEP'S CRYSTALS (b3, 17 December; the owner, 16 December: "isn't that cave full of crystals that
// should be glowing?"). Every crystal placed in the cave is also a lamp (`glowLights`): its own colour, a strength from its
// size and kind, `k` the metres at which its light is half, gone by `reach`. From them: the road's light (`_caveRoadLight`, one
// additive skin, baked), the rock's (the inner skin's colours, baked) and the crabs' (world/Crabs.js lights each crab from the
// lamps nearest it, every frame). No real-time light and no draw per crystal. `wall`, `side`, `roof`: strength of a crystal on
// the walls, by the road, hanging from the roof; `road`: what the road gives back of it; `rock`: how much each wall crystal
// lights the rock round it (was 0.035 before this light was made).
const CAVE_LIGHT = { wall: 0.6, side: 14, roof: 2.45, reach: { wall: 30, side: 30, roof: 45 }, road: 0.14, rock: 0.06 };
// (the road's piers: from the deck's underside down to the capital's foot, and from the footing's base to the shaft's foot)
// (where the ladle car stands at the end of a smelter's runner, smelter-local z; its x is 9: the crane's hook is over it)
const SMELTER_CAR = 15.6;
const PIER = { head: 5.0, foot: 3.1, top: -0.55, bearings: [-5.6, -2.0, 2.0, 5.6], rocker: 0.62 };
const POOL = new Set(['chartree', 'fumarole', 'spire', 'boulder', 'geyser']); // (r15: one batch each, cut by `cell`: see `begin`)
const FILLERS = new Set(['geode', 'spire', 'columns', 'boulder', 'chartree', 'egg', 'obelisk', 'ruin', 'banner']);

// THE SAME ROCK, LIGHTER, for a far version. Geo.rock at detail 1 is an icosahedron cut once (80 faces) and pushed in and out
// by noise; its far version used to be the uncut one (20 faces), a different and pointier stone. This is the CUT one, with the
// same noise, so every corner but twelve is where the near rock has it: the twelve corners of the uncut solid (the only ones
// five faces meet at) are taken out and each hole closed with three faces. 56 faces, the same outline less its sharpest points.
// (`g` already displaced, as PolyhedronGeometry makes it: three corners a face, unshared.)
function thinIco(g) {
  const p = g.attributes.position,
    ids = new Map(),
    pts = [],
    vid = [];
  for (let k = 0; k < p.count; k++) {
    const key = Math.round(p.getX(k) * 1e4) + ',' + Math.round(p.getY(k) * 1e4) + ',' + Math.round(p.getZ(k) * 1e4);
    if (!ids.has(key)) {
      ids.set(key, pts.length);
      pts.push([p.getX(k), p.getY(k), p.getZ(k)]);
    }
    vid.push(ids.get(key));
  }
  const faces = [],
    deg = new Array(pts.length).fill(0);
  for (let t = 0; t < vid.length; t += 3) {
    faces.push([vid[t], vid[t + 1], vid[t + 2]]);
    for (let e = 0; e < 3; e++) deg[vid[t + e]]++;
  }
  const out = faces.filter((f) => f.every((v) => deg[v] !== 5));
  for (let v = 0; v < pts.length; v++) {
    if (deg[v] !== 5) continue;
    // (the ring round it, in the turn its faces have: each face v, a, b gives the edge a -> b)
    const next = new Map();
    for (const f of faces) {
      const i = f.indexOf(v);
      if (i >= 0) next.set(f[(i + 1) % 3], f[(i + 2) % 3]);
    }
    const ring = [];
    let a = next.keys().next().value;
    for (let k = 0; k < next.size; k++) {
      ring.push(a);
      a = next.get(a);
    }
    for (let k = 1; k < ring.length - 1; k++) out.push([ring[0], ring[k], ring[k + 1]]);
  }
  const arr = new Float32Array(out.length * 9);
  out.forEach((f, i) => f.forEach((v, e) => arr.set(pts[v], i * 9 + e * 3)));
  g.dispose();
  const o = new BufferGeometry();
  o.setAttribute('position', new BufferAttribute(arr, 3));
  o.computeVertexNormals();
  return o;
}
// Geo.rock(r, x, y, z, col, sx, sy, sz, seed, 1, rough, col2), as the far version draws it: the same stone, by thinIco.
function rockLo(s, r, x, y, z, col, sx = 1, sy = 1, sz = 1, seed = 0, rough = 0.35, col2 = null) {
  const g = new IcosahedronGeometry(1, 1),
    pos = g.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const px = pos.getX(k),
      py = pos.getY(k),
      pz = pos.getZ(k),
      d = 1 + (fbm3(px * 1.6 + seed, py * 1.6 + seed * 1.7, pz * 1.6, 3) - 0.5) * 2 * rough;
    pos.setXYZ(k, px * d * r, py * d * r, pz * d * r);
  }
  const was = s.cur,
    own = surfOf(col, -1);
  if (was === null && own !== SURF.snow && own !== SURF.foliage && own !== SURF.ground) s.cur = SURF.rock;
  s.add(thinIco(g), col, x, y, z, 0, seed, 0, sx, sy, sz, col2);
  s.cur = was;
}
// A clot of spatter or a fallen stone (Geo.rock at detail 0) as a far version draws it: an eight-faced lump of the same size,
// turned the same way, made of the same rock. (It lies on a face, not on a corner: stood on its point it was a row of spikes
// along the rim of every fumarole.)
const CLOT_UP = new Quaternion().setFromUnitVectors(new Vector3(1, 1, 1).normalize(), new Vector3(0, 1, 0));
function clotLo(s, r, x, y, z, col, sx = 1, sy = 1, sz = 1, seed = 0, col2 = null) {
  const was = s.cur;
  if (was === null) s.cur = SURF.rock;
  s.add(new OctahedronGeometry(r * 1.15, 0).applyQuaternion(CLOT_UP), col, x, y, z, 0, seed, 0, sx, sy, sz, col2);
  s.cur = was;
}

function cinderProps() {
  const [K, def] = propKit();
  const tilt =
    (geo, col, x, y, z, rx, rz, ry = 0) =>
    (s) =>
      s.add(geo, col, x, y, z, rx, ry, rz);
  // a square rod from one point to another (stays, rails, pipes), and a block that tapers: `top` and `bot` the sides of its
  // two ends when it is one unit square (it is then drawn w by d)
  const rod = (s, col, a, b, th = 0.3) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        L = Math.hypot(dx, dy, dz);
      s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
    },
    frus = (top, bot, h) => {
      const c = new CylinderGeometry(top * Math.SQRT1_2, bot * Math.SQRT1_2, h, 4);
      c.rotateY(Math.PI / 4);
      return c;
    },
    // THE TOP OF A BASALT COLUMN: a flat face, looking up, with its corners exactly where an open CylinderGeometry of `n` sides
    // and radius `r` has its own (they were circles laid flat, which have their corners a half-side round from a cylinder's:
    // every column on the mountain had a lid turned thirty degrees on it, its corners standing out of the faces), in n - 2
    // triangles. Place it with the same turn as its column.
    lid = (r, n = 6) => {
      const pos = [],
        idx = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.2832;
        pos.push(Math.sin(a) * r, 0, Math.cos(a) * r);
      }
      for (let k = 1; k < n - 1; k++) idx.push(0, k, k + 1);
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) {
        g.setIndex(idx.map((v, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]));
        g.computeVertexNormals();
      }
      return g;
    };
  // A BONE (or a horn, or anything grown and not made): a tube along the points `pts`, its radius at each point `rad`, its section
  // an ellipse `flat` times as deep (across the bend) as it is wide, `sides` round, closed at both ends. The section is carried
  // along the line without twisting, so the bone does not wring itself. Its faces look out (checked, and turned if not).
  const bone = (pts, rad, sides = 6, flat = 1, hint = [0, 0, 1], caps = true) => {
    const n = pts.length,
      pos = [],
      idx = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      nrm = (a) => {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
      },
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let N = null;
    for (let i = 0; i < n; i++) {
      const T = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      if (!N) {
        N = crs(hint, T);
        if (Math.hypot(...N) < 1e-4) N = crs([1, 0, 0], T);
      }
      const d = dot(N, T);
      N = nrm([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]);
      const B = crs(T, N);
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * 6.2832,
          c = Math.cos(a) * rad[i] * flat,
          sn = Math.sin(a) * rad[i];
        pos.push(pts[i][0] + N[0] * c + B[0] * sn, pts[i][1] + N[1] * c + B[1] * sn, pts[i][2] + N[2] * c + B[2] * sn);
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < sides; k++) {
        const a = i * sides + k,
          b = i * sides + ((k + 1) % sides);
        idx.push(a, b, a + sides, b, b + sides, a + sides);
      }
    // (`caps`: false for a limb whose root is inside what it grows from and whose tip comes to nothing: its ends are never seen)
    if (caps) {
      const c0 = pos.length / 3,
        c1 = c0 + 1;
      pos.push(...pts[0], ...pts[n - 1]);
      for (let k = 0; k < sides; k++) {
        idx.push(c0, (k + 1) % sides, k);
        idx.push(c1, (n - 1) * sides + k, (n - 1) * sides + ((k + 1) % sides));
      }
    }
    // (which way do the faces look? the first side face against the way out from the line there)
    const P = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]],
      f = crs(sub(P(idx[1]), P(idx[0])), sub(P(idx[2]), P(idx[0]))),
      out = sub(P(idx[0]), pts[0]);
    if (dot(f, out) < 0)
      for (let t = 0; t < idx.length; t += 3) {
        const q = idx[t + 1];
        idx[t + 1] = idx[t + 2];
        idx[t + 2] = q;
      }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  // points along a circle in the XY plane: centre (cx, cy), radius R, from angle a0 to a1, n + 1 of them
  const arcPts = (cx, cy, R, a0, a1, n, z = 0) =>
    Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / n) * R, cy + Math.sin(a0 + ((a1 - a0) * i) / n) * R, z]);
  // ── the mountain's own furniture ──
  // AN OPEN PYRAMID of n sides, its corners where ConeGeometry(r, h, n) has its own (centred the same way), and no more faces than
  // it has sides: ConeGeometry spends twice that on its sides (half of them of no size) and a lid besides. For far versions.
  const pyr = (r, h, n) => {
    const pos = [];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * 6.2832,
        a1 = ((k + 1) / n) * 6.2832;
      pos.push(0, h / 2, 0, Math.sin(a0) * r, -h / 2, Math.cos(a0) * r, Math.sin(a1) * r, -h / 2, Math.cos(a1) * r);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    return g;
  };
  // SHARDS OF VOLCANIC GLASS standing out of a heap of their own breakage. (It was six four-sided cones. Each shard is now
  // a blade in two lengths, the upper one thinner, leaning its own way and broken off aslant at the top; the tallest
  // has a seam of fire up one face; and round their feet lies what has fallen off them.)
  // (`far`: the same five blades in the same two lengths, at the same leans, from the same numbers: the upper length an open
  //  pyramid, the fallen pieces four-faced. It was five single cones: two of the blades lost their broken tops, and the stand
  //  changed shape as it was swapped.)
  const spire = (s, g, far) => {
    const r = makeRng(3);
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.283,
        d = i ? r.range(2, 7) : 0,
        h = i ? r.range(7, 19) : 34,
        w = h * 0.105,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        rx = (r() - 0.5) * 0.6,
        rz = (r() - 0.5) * 0.6,
        ry = r() * 3,
        // (the foot of the upper length is where the lower one ends, whichever way that leans)
        ux = x - Math.sin(rz) * h * 0.56,
        uz = z + Math.sin(rx) * h * 0.56;
      tilt(
        new Geo()
          .add(new CylinderGeometry(w * 0.62, w, h * 0.6, 4, 1, true), i % 2 ? P.obsidian : P.dbasalt, 0, h * 0.3, 0, 0, 0, 0, 1, 1, 1, P.basalt)
          // (its broken top, closed: the upper length leans its own way and does not cover all of it; open, the blade was a
          //  hollow shell seen into from above)
          .add(lid(w * 0.62, 4), P.basalt, 0, h * 0.6, 0)
          .build(),
        [1, 1, 1],
        x,
        -1,
        z,
        rx,
        rz,
        ry,
      )(s);
      tilt(
        far
          ? new Geo().add(pyr(w * 0.6, h * 0.5, 3), P.obsidian, 0, h * 0.25, 0, 0, 0, 0, 1, 1, 1, P.basalt).build()
          : new Geo().cone(w * 0.6, h * 0.5, 0, 0, 0, P.obsidian, 3, P.basalt).build(),
        [1, 1, 1],
        ux,
        h * 0.54 - 1,
        uz,
        rx * 1.5 + 0.06,
        rz * 1.5 - 0.05,
        ry + 0.5,
      )(s);
      if (i % 3 === 0) g.add(new BoxGeometry(w * 0.16, h * 0.42, w * 0.1), i ? G.hot : G.ember, x + w * 0.7, h * 0.24, z, rx, ry, rz);
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + r(),
        d = r.range(3, 8),
        k = r.range(1.2, 2.4);
      // (a piece broken off a blade: a long shard of glass with its facets, half sunk. They were boxes. Near and far alike: eight faces)
      s.add(
        new OctahedronGeometry(0.62, 0),
        i % 2 ? P.obsidian : P.dbasalt,
        Math.cos(a) * d,
        0.1,
        Math.sin(a) * d,
        0.5 + i,
        a,
        0.4,
        k * 1.5,
        k * 0.55,
        k * 0.8,
      );
      if (!far)
        s.add(
          new OctahedronGeometry(0.4, 0),
          P.obsidian,
          Math.cos(a) * d + k * 0.7,
          0.05,
          Math.sin(a) * d - k * 0.3,
          1.1 + i,
          a + 0.8,
          -0.3,
          k * 1.2,
          k * 0.4,
          k * 0.6,
        );
    }
  };
  def('spire', (s, g) => spire(s, g, false), {
    cell: 2000, // (r15: pooled, see `begin`)
    cast: true,
    glowAnim: 'flicker',
    far: (s) => spire(s, new Geo(), true),
  });
  // A STAND OF BASALT COLUMNS, as the lava cooled and cracked into them. (They were nineteen plain six-sided posts with flat
  // tops.) Each column is a prism of its own height; the taller ones are in two drums with the cooling joint between them (the
  // upper a hair narrower and turned a little off the lower, as a column parts where it cracked across); a third of them are
  // broken off at a slant, their tops sloping as the break ran; and one broken length has fallen against the front of the stand,
  // its foot in the ash. No undersides: they stand two metres in the ground. The far version is the same columns from the same
  // numbers (six-sided as near, the same heights and the same broken tops), less the joints and the fallen length.
  const columns = (s, far) => {
    s.surf('rock'); // (the mountain's own columns, tops and all: 'stone' is not laid masonry here)
    const r = makeRng(12),
      n = 6; // (the far ones six-sided too: square shafts read from the road as stacked boxes, and swapped visibly)
    // (a shaft from y0 to y1 at x, z, turned ry, its top sloped by k along the way a: built in place, then added unturned)
    const shaft = (x, z, rad, y0, y1, ry, k, a, c) => {
      const g = new CylinderGeometry(rad, rad, y1 - y0, n, 1, true);
      g.rotateY(ry);
      const q = g.attributes.position;
      for (let v = 0; v < q.count; v++) if (q.getY(v) > 0) q.setY(v, q.getY(v) + k * (q.getX(v) * Math.cos(a) + q.getZ(v) * Math.sin(a)));
      g.computeVertexNormals();
      s.add(g, c, x, (y0 + y1) / 2, z, 0, 0, 0, 1, 1, 1, P.stone);
    };
    const top = (x, z, rad, y, ry, k, a, c) => {
      const g = lid(rad, n);
      g.rotateY(ry);
      const q = g.attributes.position;
      for (let v = 0; v < q.count; v++) q.setY(v, k * (q.getX(v) * Math.cos(a) + q.getZ(v) * Math.sin(a)));
      g.computeVertexNormals();
      s.add(g, c, x, y, z);
    };
    for (let i = 0; i < 19; i++) {
      const q = i % 5,
        w = Math.floor(i / 5),
        h = r.range(4, 22) * (1 - Math.abs(q - 2) * 0.16),
        x = (q - 2) * 3.7 + (w % 2) * 1.85,
        z = (w - 1.5) * 3.2,
        broken = (i * 7) % 5 < 2,
        k = broken ? 0.16 + ((i * 3) % 4) * 0.07 : 0,
        a = i * 1.37,
        // (each its own turn and girth: all nineteen were the same width and squared to one another, so the stand's faces lay
        //  in a few flat planes and read from the road as stacked boxes, near and far alike)
        ry = ((i * 7) % 6) * 0.17,
        rad = 2.1 * (0.82 + ((i * 5) % 7) * 0.05),
        // (four tones, a column each: in two they read from the road as one dark mass in blocks, CIN-G5)
        c = [P.basalt, P.dbasalt, P.dstone, P.stone][(i * 7) % 4],
        // (the joint: on the taller ones only, between a half and two thirds of the way up)
        hj = !far && h > 11 ? -2 + (h + 2) * (0.5 + ((i * 5) % 3) * 0.08) : 0;
      if (hj) {
        shaft(x, z, rad, -2, hj, ry, 0, 0, c);
        top(x, z, rad, hj, ry, 0, 0, P.stone); // (the head of the lower drum, round the foot of the upper)
        shaft(x, z, rad * 0.96, hj, h - 2, ry + 0.06, k, a, c);
        top(x, z, rad * 0.96, h - 2, ry + 0.06, k, a, P.stone);
      } else {
        shaft(x, z, rad, -2, h - 2, ry, k, a, c);
        top(x, z, rad, h - 2, ry, k, a, P.stone);
      }
    }
    // a broken length fallen against the front of the stand: its foot sunk in the ash, its head on the columns behind
    if (!far) s.add(new CylinderGeometry(1.5, 1.5, 4.6, 6, 1), P.dbasalt, 2.3, 0.7, 5.9, -0.95, 0.3, 0.12, 1, 1, 1, P.stone);
    s.surf(null);
  };
  def('columns', (s) => columns(s, false), {
    cast: true,
    // (from a hundred and twenty metres: the same nineteen six-sided columns from the same numbers, with the same broken tops,
    //  less the joints and the fallen length. 617 of these)
    far: (s) => columns(s, true),
  });
  def(
    'boulder',
    (s) => {
      // (the rock itself, with the fire in its cracks: `ember`, the material the rocks that stand in the lava have. It had a
      //  lit rectangle stuck in its side for a crack, and a stone lying against it now.)
      s.rock(5, 0, 2, 0, P.dbasalt, 1.1, 0.8, 0.95, 21, 1, 0.45, P.basalt);
      s.rock(2.1, 4.6, 0.7, 1.6, P.dbasalt, 1.1, 0.7, 0.9, 33, 0, 0.4, P.basalt);
    },
    {
      cast: true,
      anim: 'ember',
      cell: 1500, // (r15: pooled, see `begin`)
      // (far: the same two stones. The big one had been drawn from the uncut solid, which made a pyramid of its crown as it
      //  was swapped: it is the same cut stone less twelve corners now, rockLo; the small one is drawn whole)
      far: (s) => {
        rockLo(s, 5, 0, 2, 0, P.dbasalt, 1.1, 0.8, 0.95, 21, 0.45, P.basalt);
        s.rock(2.1, 4.6, 0.7, 1.6, P.dbasalt, 1.1, 0.7, 0.9, 33, 0, 0.4, P.basalt);
      },
    },
  );
  // A TREE THE MOUNTAIN BURNED. (It was a tapered post with six sticks in it and three lit chips at their ends.) A trunk that
  // leans and kinks as it climbs, flared into three roots that go into the ash, snapped off at the top with a splinter standing
  // up from the break; four limbs out of it, each bending as it goes and burnt back to a point, two with a twig off them; the
  // fire still alive in it: cracks in the bark low on the trunk that glow, and the broken ends of two limbs smouldering. The
  // wood is charred black, going grey with ash up the trunk. (1761 of them: about 150 triangles near, 30 far.)
  const charTree = (s, g, far) => {
    const r = makeRng(7),
      trunk = [
        [0, -0.4, 0],
        [0.12, 1.6, 0.06],
        [-0.14, 3.3, 0.14],
        [0.1, 4.9, -0.08],
        [0.3, 6.1, 0.02],
      ],
      tr = [0.62, 0.43, 0.33, 0.25, 0.19];
    const at = (y) => {
      // (the trunk's middle and radius at height y)
      let k = 0;
      while (k < trunk.length - 2 && trunk[k + 1][1] < y) k++;
      const f = Math.min(1, Math.max(0, (y - trunk[k][1]) / (trunk[k + 1][1] - trunk[k][1])));
      return [trunk[k][0] + (trunk[k + 1][0] - trunk[k][0]) * f, trunk[k][2] + (trunk[k + 1][2] - trunk[k][2]) * f, tr[k] + (tr[k + 1] - tr[k]) * f];
    };
    // (FAR: the same tree from the same numbers. It was the trunk and two of the four limbs, each limb straight: the tree lost
    //  half its crown and its roots as it was swapped. Now the trunk three-sided (a little fatter, so it is as wide), its three
    //  roots, and all four limbs with the bend in them; only the splinter, the twigs and the fire in it are left to the near one.)
    if (far) {
      s.add(
        bone([trunk[0], trunk[2], trunk[4]], [tr[0] * 1.12, tr[2] * 1.12, tr[4] * 1.12], 3, 1, [0, 0, 1], true),
        P.char,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        0x4a3e3a,
      );
    } else {
      s.add(bone(trunk, tr, 5, 1, [0, 0, 1], true), P.char, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0x4a3e3a);
      s.add(new ConeGeometry(0.13, 0.9, 3, 1, true), P.char, 0.36, 6.5, 0.06, 0.1, 0, -0.18); // (the splinter at the break)
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4;
      s.add(
        bone(
          [
            [Math.cos(a) * 0.2, 0.7, Math.sin(a) * 0.2],
            [Math.cos(a) * 1.4, -0.25, Math.sin(a) * 1.4],
          ],
          [0.34, 0.1],
          3,
          1,
          [0, 1, 0],
          false,
        ),
        P.char,
      );
    }
    const limbs = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.62 + r() * 0.6,
        y = 2.5 + i * 0.85,
        l = r.range(2.2, 3.6),
        up = r.range(0.35, 0.8),
        droop = r.range(0.1, 0.5),
        [cx, cz, rr] = at(y),
        ca = Math.cos(a),
        sa = Math.sin(a),
        p0 = [cx + ca * rr * 0.4, y, cz + sa * rr * 0.4],
        p1 = [cx + ca * l * 0.5, y + l * up * 0.6, cz + sa * l * 0.5],
        p2 = [cx + ca * l, y + l * up * 0.6 + l * (up * 0.3 - droop), cz + sa * l];
      limbs.push([p1, p2, a]);
      s.add(bone([p0, p1, p2], [rr * 0.45, rr * 0.28, far ? 0.05 : 0.03], 3, 1, [0, 1, 0], false), P.char);
    }
    if (far) return;
    for (const i of [0, 2]) {
      const [p1, p2, a] = limbs[i],
        b = a + 0.9,
        q = [p1[0] + (p2[0] - p1[0]) * 0.4, p1[1] + (p2[1] - p1[1]) * 0.4, p1[2] + (p2[2] - p1[2]) * 0.4];
      s.add(bone([q, [q[0] + Math.cos(b) * 1.1, q[1] + 0.7, q[2] + Math.sin(b) * 1.1]], [0.08, 0.02], 3, 1, [0, 1, 0], false), P.char);
    }
    // the fire still in it: cracks low on the trunk (strips lying on the bark, facing out), and two smouldering limb ends
    for (const [y, a, h] of [
      [0.9, 0.5, 1.3],
      [1.7, 2.9, 0.9],
      [0.5, 4.6, 0.8],
    ]) {
      const [cx, cz, rr] = at(y);
      // (r14: one face, the one that looks out, at the box's outer face: the crack is ON the bark and nothing sees its sides or
      //  back. Was a box, 12 triangles a crack; now 2. 1744 trees)
      g.add(new PlaneGeometry(0.07, h), G.ember, cx + Math.cos(a) * (rr * 0.86 + 0.035), y, cz + Math.sin(a) * (rr * 0.86 + 0.035), 0, Math.PI / 2 - a, 0.15); // (on the faces of a five-sided trunk: 0.81 of its radius at their middles)
    }
    for (const i of [1, 3]) {
      const p = limbs[i][1];
      g.add(new TetrahedronGeometry(0.16), G.ember, p[0], p[1], p[2], 0.6, 0.6, 0.3);
    }
  };
  def('chartree', (s, g) => charTree(s, g, false), {
    anim: 'sway',
    // (from a hundred and twenty metres: the trunk and two limbs, three-sided)
    far: (s) => charTree(s, null, true),
    cell: 1500, // (r15: pooled, see `begin`)
  });
  // A FUMAROLE: A VENT IN BROKEN CRUST. (Round 9: it was a mound with a glow on top, two stepped cones and a lit disc; the
  // brief: "a vent in broken crust with sulphur crusts, a throat you can see into".) The ground's crust heaved up round a
  // hole and broken into plates that tip back from it; between them the cracks glow. The throat is one turned shape, rim to
  // floor (raised on the rampart its own spatter built: a hole below the ground's level would be under the land's surface), its lip ragged (the radius wanders with the angle, the same at the seam), going down dark nearly a metre to the
  // fire at its bottom; a ring of dull red part way down where the walls are hot. Yellow sulphur has grown on the lip where the
  // gas comes out, with pale salts round it; two clinkers lie by it. The smoke and its shimmer are the particles' job.
  // (`far`: the same throat and the same plates as eight-faced lumps where they lie; no crusts, no clinker.)
  const fumarole = (s, g, far) => {
    s.surf('rock');
    const n = 8, // (the same turn near and far: the hot band of the throat, drawn at every distance, follows its walls)
      wob = (a) => 1 + 0.13 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2.1),
      prof = [
        [2.15, -0.15],
        [1.78, 0.35],
        [1.4, 0.84],
        [1.17, 0.98],
        [0.96, 0.8],
        [0.66, 0.3],
        [0.001, 0.1],
      ].map(([r, y]) => new Vector2(r, y)),
      th = new LatheGeometry(prof, n),
      tp = th.attributes.position;
    for (let k = 0; k < tp.count; k++) {
      const x = tp.getX(k),
        z = tp.getZ(k),
        w = wob(Math.atan2(x, z));
      tp.setXYZ(k, x * w, tp.getY(k), z * w);
    }
    th.computeVertexNormals();
    s.add(th, P.dbasalt, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.ash);
    // the plates of crust, heaved and tipped back from the hole, each its own size, half in the ground
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4 + (i % 2) * 0.3,
        d = 2.15 + (i % 3) * 0.25,
        k = 0.62 + (i % 2) * 0.2,
        x = Math.sin(a) * d,
        z = Math.cos(a) * d,
        c = i % 2 ? P.basalt : P.dbasalt;
      if (far) clotLo(s, k, x, 0.05, z, c, 1.2, 0.28, 0.9, 31 + i * 3);
      else s.rock(k, x, 0.05, z, c, 1.25, 0.26, 0.95, 31 + i * 3, 0, 0.3, P.ash);
    }
    // sulphur grown on the lip where the gas comes out, and the pale salts round it (r15: far too: its yellow is one of the
    // vent's colours, and the far version is drawn from 120 m now, r15 `POOL`)
    s.surf('ground');
    for (const [a, r, sz] of [
      [0.5, 1.17, 0.34],
      [2.2, 1.15, 0.28],
      [3.9, 1.2, 0.3],
    ]) {
      // (crusts: eight-faced lumps, flattened onto the lip)
      const w = wob(a);
      // (r14: "small yellow diamond chips": crusts lie in a skin on the lip, flatter, and the yellow is the dull one of sulphur
      //  stained by soot and the gas, not paint)
      clotLo(s, sz, Math.sin(a) * r * w, 0.94, Math.cos(a) * r * w, 0xa8902e, 1.7, 0.24, 1.3, a * 7);
      if (sz > 0.33) clotLo(s, sz * 0.7, Math.sin(a + 0.3) * r * w * 1.25, 0.68, Math.cos(a + 0.3) * r * w * 1.25, P.salt, 1.3, 0.35, 1.0, a * 9);
    }
    s.surf('rock');
    if (far) return s.surf(null);
    for (const [a, d] of [[1.4, 2.6]]) clotLo(s, 0.32, Math.sin(a) * d, 0.12, Math.cos(a) * d, P.char, 1, 0.7, 1.2, a * 5); // (clinker)
    s.surf(null);
    // the fire at the bottom, a dull ring of hot wall above it, and the cracks between the plates
    // (r14: "a flat orange disc": the floor of the throat was lit white-orange wall to wall. Now the melt is a smaller pool, dull
    //  red round a hotter heart, so the throat reads as a hole going down to fire, not a lit lid)
    g.add(new CircleGeometry(0.5, 7), G.red, 0, 0.13, 0, -Math.PI / 2, 0, 0);
    g.add(new CircleGeometry(0.22, 6), G.ember, 0.05, 0.135, -0.03, -Math.PI / 2, 0, 0);
    {
      // (the hot band of the throat's wall: the same turn of it, a hair inside, wobbling with it)
      const band = new LatheGeometry([new Vector2(0.88, 0.7), new Vector2(0.69, 0.34)], n),
        bp = band.attributes.position;
      for (let k = 0; k < bp.count; k++) {
        const w = wob(Math.atan2(bp.getX(k), bp.getZ(k))) * 0.96;
        bp.setXYZ(k, bp.getX(k) * w, bp.getY(k), bp.getZ(k) * w);
      }
      band.computeVertexNormals();
      g.add(band, [1.3, 0.12, 0.04]); // (r14: a dull heat on the walls, so the throat reads as dark going down to the fire)
    }
    for (let i = 0; i < 4; i += 2) {
      const a = i * 1.571 + 0.4 + (i % 2) * 0.3 + 0.78,
        l = 1.1 + (i % 2) * 0.4,
        d = 1.15 + l / 2;
      // (r14: the crack's top face only, where the box's top was: it lies on the ground between the plates; 2 triangles for 12)
      g.add(new PlaneGeometry(0.07, l).rotateX(-Math.PI / 2), G.ember, Math.sin(a) * d, 0.035 + (d - 1.15) * -0.05, Math.cos(a) * d, 0, a, 0);
    }
  };
  def('fumarole', (s, g) => fumarole(s, g, false), {
    glowAnim: 'throb',
    far: (s) => fumarole(s, null, true),
    // (each district strews its own field of them: a field is one square, near or far as a whole, not twenty squares of a few
    //  vents each: a square is a draw for the crust and another for its glow)
    cell: 3000,
  });
  // A FOUNTAIN OF LAVA out of a ring of its own spatter. (It was three cones of light, forty metres of them, on a cone
  // of rock: the owner has said of fire, more than once, "not cones".) The column is tongues of flame one inside
  // another, each twisting its own way, the white heart of it tallest; lower tongues are thrown out round its foot;
  // and gobs of it hang in the air on their way down.
  // (`far`: the same two steps of the mound and the four clots on its rim, as for the fumarole; it was a squashed rock under a
  //  stump, another shape.)
  // (r13, the review alone on the card: "a mound with four flat rectangular plates standing round a glowing yellow cube:
  //  prototype". It was two eight-sided steps, four squashed clots and a lit disc. Now a SPATTER CONE, what a fountain of lava
  //  builds round itself: a ring of heaped clots of spatter fused into a rim, a lesser ring on that, the throat inside with the
  //  melt standing in it, white at its heart, runs of it down the flanks between the clots, and spatter thrown on the ground
  //  round about. `far` keeps the same rings and core and leaves out the runs, the spatter and the light.)
  const geyser = (s, g, far) => {
    s.surf('rock');
    // the core the clots are heaped on (closed: its top is the floor of the throat)
    s.add(new CylinderGeometry(1.9, 4.3, 2.3, 9, 1), P.char, 0, 1.0, 0, 0, 0.2, 0, 1, 1, 1, P.dbasalt);
    // the lower ring of clots, big and flattened, leaning in; the upper, smaller, making the lip
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3,
        k = 1.5 + (i % 3) * 0.25;
      // (r15, far: the same lump from the same numbers, one step coarser, 20 faces: as eight-faced clots the ring was a crown of
      //  points, and the far version is drawn from 120 m now)
      if (far) s.rock(k, Math.cos(a) * 3.1, 0.7, Math.sin(a) * 3.1, i % 2 ? P.dbasalt : P.basalt, 1.3, 0.75, 1.05, 31 + i * 5, 0, 0.42, P.char);
      else s.rock(k, Math.cos(a) * 3.1, 0.7, Math.sin(a) * 3.1, i % 2 ? P.dbasalt : P.basalt, 1.3, 0.75, 1.05, 31 + i * 5, 1, 0.42, P.char);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.0472 + 0.75,
        k = 0.75 + (i % 2) * 0.22;
      // (r15: the lip near and far alike: these are already the coarse lumps)
      s.rock(k, Math.cos(a) * 2.05, 2.05 + (i % 3) * 0.15, Math.sin(a) * 2.05, i % 2 ? P.char : P.dbasalt, 1.2, 1.0, 0.9, 51 + i * 3, 0, 0.45);
    }
    if (far) return;
    // spatter on the ground round it
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39 + 0.2,
        r = 4.6 + (i % 3) * 0.9;
      s.rock(0.32 + (i % 2) * 0.18, Math.cos(a) * r, 0.05, Math.sin(a) * r, P.char, 1.3, 0.55, 1.1, 71 + i, 0, 0.5);
    }
    // the melt in the throat (proud of its floor), white at the heart
    g.add(new CylinderGeometry(1.55, 1.55, 0.08, 9), G.lava, 0, 2.2, 0);
    g.add(new CylinderGeometry(0.75, 0.75, 0.08, 7), G.hot, 0, 2.27, 0);
    // runs of it down the flanks between the clots: thin strips lying on the core, a little out from it, each in three
    // lengths that wander, thinning and cooling to red as they go
    for (const [a0, len] of [
      [0.93, 1],
      [3.45, 0.8],
      [5.3, 0.9],
    ]) {
      let px = Math.cos(a0) * 1.9,
        pz = Math.sin(a0) * 1.9,
        py = 2.1,
        aa = a0;
      for (let k = 0; k < 3; k++) {
        const r1 = 1.9 + ((4.3 - 1.9) * (k + 1)) / 3,
          y1 = 2.1 - ((2.1 - 0.05) * (k + 1)) / 3,
          a1 = aa + (k % 2 ? -0.08 : 0.1) * len;
        const qx = Math.cos(a1) * r1 * len + Math.cos(a1) * r1 * (1 - len),
          qz = Math.sin(a1) * r1,
          w0 = 0.3 - k * 0.07,
          w1 = 0.24 - k * 0.07,
          // (across: level, square to the run; out: off the slope)
          tx = -Math.sin(aa),
          tz = Math.cos(aa),
          ox = Math.cos(aa) * 0.07,
          oz = Math.sin(aa) * 0.07,
          geo = new BufferGeometry();
        geo.setAttribute(
          'position',
          new BufferAttribute(
            new Float32Array([
              px - tx * w0 + ox,
              py + 0.06,
              pz - tz * w0 + oz,
              px + tx * w0 + ox,
              py + 0.06,
              pz + tz * w0 + oz,
              qx + tx * w1 + ox,
              y1 + 0.06,
              qz + tz * w1 + oz,
              qx - tx * w1 + ox,
              y1 + 0.06,
              qz - tz * w1 + oz,
            ]),
            3,
          ),
        );
        geo.setIndex([0, 2, 1, 0, 3, 2]);
        geo.computeVertexNormals();
        g.add(geo, k ? G.ember : G.lava);
        px = qx;
        pz = qz;
        py = y1;
        aa = a1;
      }
    }
    // (THE FOUNTAIN IS NOT IN THE MODEL. It was five flame shapes 9 to 40 metres tall, five- and four-sided: from the road they
    //  read as "tall orange spikes", "solid angular polygon sheets" (the review on the owner's card, 13 December), and the
    //  owner's rule is no fire, smoke or exhaust as polygons. It is soft light now: `finish` throws two streams of glowing
    //  sprites up out of every geyser's throat, a white-hot core and a wider red spray (SceneryBase `_smoke`), and the gobs
    //  that `tick` bursts out of them.)
  };
  def('geyser', (s, g) => geyser(s, g, false), { glowAnim: 'throb', far: (s) => geyser(s, null, true), cell: 1500 });
  // A crack in an egg's shell, alight: a jagged line from near its crown down one side, each step a thin strip lying ON the
  // shell (lifted a hair off it, facing out), so the fire reads as coming through the shell and not as a lit board stuck to it.
  // The shell is the unit sphere drawn (sx, sy, sz); the line is made in that sphere's frame and placed with the egg.
  const crackOn = (a0, seed, sx, sy, sz, w) => {
    const r = makeRng(seed),
      pos = [],
      idx = [];
    let th = r.range(0.25, 0.5),
      ph = a0;
    const at = (t, p) => {
      const nx = Math.sin(t) * Math.cos(p),
        ny = Math.cos(t),
        nz = Math.sin(t) * Math.sin(p);
      // the point on the shell, and the way out from it there (the normal of the ellipsoid)
      const n = [nx / sx, ny / sy, nz / sz],
        l = Math.hypot(...n);
      return [nx * sx * 1.012, ny * sy * 1.012, nz * sz * 1.012, n[0] / l, n[1] / l, n[2] / l];
    };
    let A = at(th, ph);
    for (let k = 0; k < 5; k++) {
      th += r.range(0.22, 0.4);
      ph += r.range(-0.35, 0.35);
      const B = at(th, ph),
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        dz = B[2] - A[2],
        // (across the line, in the shell: the line's direction crossed with the way out)
        cx = dy * A[5] - dz * A[4],
        cy = dz * A[3] - dx * A[5],
        cz = dx * A[4] - dy * A[3],
        cl = Math.hypot(cx, cy, cz) || 1,
        ww = w * (1 - k * 0.15);
      const b = pos.length / 3;
      for (const [P0, f] of [
        [A, 1],
        [B, 0.7],
      ])
        for (const sd of [-1, 1]) pos.push(P0[0] + ((sd * cx) / cl) * ww * f, P0[1] + ((sd * cy) / cl) * ww * f, P0[2] + ((sd * cz) / cl) * ww * f);
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); // (turned to face out of the shell)
      A = B;
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };
  // A CLUTCH OF EGGS of something that lives in the fire, in a nest. (They were four balls with a lit board stuck on the side
  // of each, in a ring of char.) A bed of ash in a ring of broken basalt; four eggs, each leaning its own way, dark shell
  // going to the colour of dried blood at the top, the fire inside showing through cracks that run jagged from the crown
  // down the side; small stones kicked up against them.
  // (`far`: the same bed, the same ring of eight stones as eight-faced lumps, the same four eggs leaning the same ways, seven
  //  sides round for nine. It was the bed and four upright eggs: the ring of stones went, and the eggs stood up, as it swapped.)
  const egg = (s, g, far) => {
    s.rock(3.6, 0, -0.55, 0, P.ash, 1.15, 0.2, 1.05, 17, 0, 0.3, P.dbasalt); // the bed of ash
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.2,
        d = 3.5 + (i % 3) * 0.25,
        r = 0.75 + (i % 3) * 0.22,
        c = i % 2 ? P.dbasalt : P.char;
      if (far) clotLo(s, r, Math.cos(a) * d, 0.15, Math.sin(a) * d, c, 1.25, 0.6, 1, i * 7 + 3, P.basalt);
      else s.rock(r, Math.cos(a) * d, 0.15, Math.sin(a) * d, c, 1.25, 0.6, 1, i * 7 + 3, 0, 0.45, P.basalt);
    }
    s.surf('plaster'); // (shell: smooth, cracked, stained; not rock)
    for (const [x, z, k, lx, lz, sd] of [
      [0, 0, 1.2, 0.05, -0.08, 3],
      [2.2, 0.8, 0.9, -0.16, 0.1, 5],
      [-1.4, 1.9, 1, 0.12, 0.14, 8],
      [0.6, -2.1, 0.8, 0.1, -0.18, 11],
    ]) {
      const sx = k * 0.85,
        sy = k * 1.2,
        y = sy - 0.12;
      s.add(far ? new SphereGeometry(1, 7, 4) : new SphereGeometry(1, 9, 6), P.dbasalt, x, y, z, lx, sd, lz, sx, sy, sx, P.blood);
      if (!far) for (let c = 0; c < 3; c++) g.add(crackOn(c * 2.1 + sd, sd * 13 + c, sx, sy, sx, 0.05 + k * 0.03), c ? G.ember : G.hot, x, y, z, lx, sd, lz);
    }
    s.surf(null);
  };
  def('egg', (s, g) => egg(s, g, false), { glowAnim: 'throb', far: (s) => egg(s, null, true) });
  // (`lavafall`, a fall of seven lit cylinders before a block of rock, is gone: every fall of fire is a real one now, drawn by
  //  `_fireFall` in the cave, on the Cinder Wall and over the Styx's rim, and by `_caldera` in the crater)
  // ONE CRYSTAL OF A GEODE, FACETED BY ITS OWN LIGHT. (From the road every crystal read as one flat colour: the glow is unlit,
  // so a five-sided shaft coloured only darker at its root than at its top showed no faces.) Each face of the shaft and of the
  // point now carries its own brightness, as a cut stone throws back more from some faces than others; the root is dark in
  // the rock, each face brightens up its length to a glint under the point, and the point is uneven (its apex off the axis),
  // as a grown crystal's is. Same five sides and fifteen triangles as before: only the colours and the apex moved.
  // (r13b, the review on the card: "big flat-shaded prisms in single saturated colours (magenta, cyan, yellow, green) ... the
  //  cave reads as candy". Each crystal is now GROWN, not turned (the Deeps' spars are the idea): its faces of unequal width
  //  (corners neither evenly spaced nor equally far out), its point off the axis, and in two parts: the lower half SOLID,
  //  dark smoky glass that the light of the upper half shows through only at its top, and the upper half the light. A
  //  crystal of light standing in dark glass out of the rock, not a lit prism. `part` 'low' (solid, 0 to 0.46 h) or 'high'
  //  (light, from there to the tip); both from the same corners, so the halves meet.)
  const shard = (w, h, k, turn, part = 'high', sides = 5) => {
    const n = sides,
      R = makeRng(Math.round(turn * 1000 + h * 37 + w * 101) | 0),
      ang = Array.from({ length: n }, (_, j) => turn + (j / n) * 6.283 + (R() - 0.5) * (2.4 / n)),
      crf = Array.from({ length: n }, () => 0.82 + R() * 0.34),
      hs = h * 0.8,
      cut = h * 0.46,
      ax = w * 0.3 * Math.cos(turn * 2.3),
      az = w * 0.3 * Math.sin(turn * 2.3),
      pos = [],
      col = [],
      at = (j, y) => {
        const jj = j % n,
          rr = w * crf[jj] * (1.15 - (0.15 * y) / hs);
        return [Math.cos(ang[jj]) * rr, y, Math.sin(ang[jj]) * rr];
      },
      push = (p, c) => {
        pos.push(...p);
        col.push(c, c, c);
      };
    for (let j = 0; j < n; j++) {
      const b = 0.42 + 0.58 * (0.5 + 0.5 * Math.cos(j * 2.513 + 0.6));
      if (part === 'low') {
        // smoky glass: dark, each face its own shade, catching a little of the light above it at the top
        const lo = 0.07 + 0.06 * b,
          hi = 0.16 + 0.12 * b;
        push(at(j, 0), lo);
        push(at(j, cut), hi);
        push(at(j + 1, 0), lo);
        push(at(j + 1, 0), lo);
        push(at(j, cut), hi);
        push(at(j + 1, cut), hi);
      } else {
        // (r17, the review W1: "candy, flat pastel faces". Each face is lit along its two edges and deep in its middle, as light
        //  runs along a crystal's edges and the body between them looks into the stone: a column down the middle of every face,
        //  darker and so more strongly coloured, the edges and the point's ridges bright)
        const lo = k * 0.3 * b,
          hi = k * (0.8 + 0.45 * b),
          A = at(j, cut),
          B = at(j + 1, cut),
          C = at(j, hs),
          D = at(j + 1, hs),
          mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2],
          M0 = mid(A, B),
          M1 = mid(C, D),
          dl = lo * 0.45,
          dh = hi * 0.42;
        push(A, lo);
        push(C, hi);
        push(M0, dl);
        push(M0, dl);
        push(C, hi);
        push(M1, dh);
        push(M0, dl);
        push(M1, dh);
        push(B, lo);
        push(B, lo);
        push(M1, dh);
        push(D, hi);
        const t = k * (1.0 + 0.7 * (0.5 + 0.5 * Math.cos(j * 2.513 + 2.1)));
        push(C, t);
        push([ax, h, az], k * 1.75);
        push(M1, t * 0.5);
        push(M1, t * 0.5);
        push([ax, h, az], k * 1.75);
        push(D, t);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    geo.computeVertexNormals();
    return geo;
  };
  // (a crystal in both its parts, put in s and g with one placing)
  const shard2 = (s, g, w, h, k, turn, sides, x, y, z, rx, ry, rz) => {
    s.add(shard(w, h, k, turn, 'low', sides), [1, 1, 1], x, y, z, rx, ry, rz);
    g.add(shard(w, h, k, turn, 'high', sides), [1, 1, 1], x, y, z, rx, ry, rz);
  };
  def(
    'geode',
    (s, g) => {
      // a spray of crystal growing out of the rock along +Y; tinted per cluster
      const r = makeRng(31);
      // (the rock: weathered paler where it stands proud, dark at its foot; it read from the road as a black plinth)
      s.rock(2.6, 0, 0.2, 0, P.dbasalt, 1.3, 0.5, 1.3, 6, 1, 0.4, P.ash);
      for (let i = 0; i < 7; i++) {
        const a = r() * 6.283,
          lean = i ? r.range(0.25, 0.8) : 0,
          h = i ? r.range(3, 7.5) : 10,
          w = h * 0.13 + 0.25,
          k = r.range(0.9, 1.5);
        // (shafts and points with no ends that cannot be seen: the foot is in the rock, the point sits on the shaft. 837 of these)
        s.surf('paint');
        shard2(s, g, w, h, k, a * 1.7, 5, Math.cos(a) * lean * 1.4, 0.3, Math.sin(a) * lean * 1.4, Math.sin(a) * lean, 0, -Math.cos(a) * lean);
        s.surf(null);
      }
      // a crust of small dark points on the rock round their feet (druse), as the rock of a geode is lined
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.283,
          d = r.range(1.2, 2.6);
        s.add(
          shard(0.18, r.range(0.5, 1.1), 1, a, 'low', 4),
          [1.3, 1.3, 1.3],
          Math.cos(a) * d,
          0.55 + (2.6 - d) * 0.25,
          Math.sin(a) * d,
          Math.sin(a) * 0.6,
          0,
          -Math.cos(a) * 0.6,
          1,
          2.1,
          1,
        );
      }
    },
    {
      tintGlow: true,
      glowAnim: 'throb',
      // (from a hundred and twenty metres: the rock it grows out of, the same stone less twelve corners (it was the uncut solid,
      //  another and pointier stone); its crystals are its light, and drawn whole)
      // (r16, the review of round 15: "the crystals float": the far version was the rock alone, and the near glow drawn with it
      //  is only the crystals' lit faces, so from afar they hung in the air beside it. The seven shafts are drawn again here, the
      //  same ones from the same numbers, their glow left to the near one's)
      far: (s) => {
        rockLo(s, 2.6, 0, 0.2, 0, P.dbasalt, 1.3, 0.5, 1.3, 6, 0.4);
        const r = makeRng(31),
          ng = new Geo();
        ng.glow = true;
        for (let i = 0; i < 7; i++) {
          const a = r() * 6.283,
            lean = i ? r.range(0.25, 0.8) : 0,
            h = i ? r.range(3, 7.5) : 10,
            w = h * 0.13 + 0.25,
            k = r.range(0.9, 1.5);
          s.surf('paint');
          shard2(s, ng, w, h, k, a * 1.7, 5, Math.cos(a) * lean * 1.4, 0.3, Math.sin(a) * lean * 1.4, Math.sin(a) * lean, 0, -Math.cos(a) * lean);
          s.surf(null);
        }
      },
    },
  );
  // The great ones that hang from the middle of the cave roof are built in tiers, not as one spray: a corolla of short
  // crystals splayed almost flat against the rock, a second ring reaching down past it, and a heart of three long six-sided
  // crystals with shards budding from their flanks, all set in a boss of rock crusted with small points. Two of them, so
  // neighbours differ.
  // (r13b: each of its crystals grown and in two parts as `shard` is: dark smoky glass below, light above)
  const xtal = (s, g, h, w, k, sides, x, y, z, rx, ry, rz) => shard2(s, g, w, h, k, ry * 3.1 + h, sides, x, y, z, rx, ry, rz);
  for (const [name, seed] of [
    ['chandelier_a', 71],
    ['chandelier_b', 113],
  ])
    def(
      name,
      (s, g) => {
        const r = makeRng(seed),
          out = (a, lean) => [Math.sin(a) * lean, r() * 6.283, -Math.cos(a) * lean];
        s.rock(3.5, 0, 0.1, 0, P.dbasalt, 1.25, 0.42, 1.25, seed, 1, 0.4);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + r() * 0.6;
          s.rock(r.range(1.1, 1.8), Math.cos(a) * 3.3, 0.1, Math.sin(a) * 3.3, P.dbasalt, 1, 0.6, 1, seed + i, 1, 0.4);
        }
        const n1 = 9 + (seed % 3);
        for (let i = 0; i < n1; i++) {
          const a = ((i + r.range(-0.3, 0.3)) / n1) * 6.283,
            lean = r.range(0.95, 1.3),
            h = r.range(2.6, 4.6),
            o = out(a, lean);
          xtal(s, g, h, h * 0.11 + 0.2, r.range(0.75, 1.1), 5, Math.cos(a) * 1.9, 0.5, Math.sin(a) * 1.9, o[0], o[1], o[2]);
        }
        for (let i = 0; i < 6; i++) {
          const a = ((i + 0.5 + r.range(-0.25, 0.25)) / 6) * 6.283,
            lean = r.range(0.42, 0.72),
            h = r.range(4.6, 6.8),
            o = out(a, lean);
          xtal(s, g, h, h * 0.1 + 0.22, r.range(0.95, 1.3), 6, Math.cos(a) * 1.15, 0.4, Math.sin(a) * 1.15, o[0], o[1], o[2]);
        }
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094 + r() * 1.2,
            lean = i ? r.range(0.1, 0.22) : 0.03,
            h = [10.3, 8.4, 6.9][i] * r.range(0.94, 1),
            w = [1.0, 0.82, 0.7][i],
            lo = new Geo(),
            hi = new Geo(),
            tw = r() * 6.283;
          lo.add(shard(w, h, 1.25 + i * 0.12, tw, 'low', 6), [1, 1, 1]);
          hi.add(shard(w, h, 1.25 + i * 0.12, tw, 'high', 6), [1, 1, 1]);
          // shards budding from its flank where it is light
          for (let b = 0, nb = 3 - (i > 1); b < nb; b++) {
            const ba = r() * 6.283,
              bh = r.range(1.7, 3.2);
            hi.add(
              shard(bh * 0.12 + 0.12, bh, 1.5, ba, 'high', 5),
              [1, 1, 1],
              Math.cos(ba) * w * 0.6,
              h * r.range(0.5, 0.66) - bh * 0.46,
              Math.sin(ba) * w * 0.6,
              Math.sin(ba) * r.range(0.6, 0.95),
              0,
              -Math.cos(ba) * r.range(0.6, 0.95),
            );
          }
          const o = out(a, lean);
          s.surf('paint');
          s.add(lo.build(), [1, 1, 1], i ? Math.cos(a) * 0.75 : 0, 0.3, i ? Math.sin(a) * 0.75 : 0, o[0], o[1], o[2]);
          s.surf(null);
          g.add(hi.build(), [1, 1, 1], i ? Math.cos(a) * 0.75 : 0, 0.3, i ? Math.sin(a) * 0.75 : 0, o[0], o[1], o[2]);
        }
        for (let i = 0; i < 18; i++) {
          const a = r() * 6.283,
            d = r.range(1.6, 3.9),
            h = r.range(0.7, 1.7),
            k = r.range(0.9, 1.7),
            c = shard(h * 0.2 + 0.08, h, k, a, 'low', 4);
          // (the boss's crust of small points: dark glass, not light: the light is the great crystals')
          s.add(c, [1.4, 1.4, 1.4], Math.cos(a) * d, 0.35, Math.sin(a) * d, Math.sin(a) * r.range(0.2, 0.8), 0, -Math.cos(a) * r.range(0.2, 0.8), 1, 2.1, 1);
        }
      },
      // (no far version: fourteen of them in all, and their boss of six stones lost every stone's shape to the uncut solid as it
      //  was swapped. 480 lit triangles each; the crystals are light and were always drawn whole)
      { tintGlow: true, glowAnim: 'throb', lod: false },
    );
  def(
    'lavapool',
    (s, g) => {
      // A POOL OF LAVA in a ring of broken rock. (It was three lit discs in a dish.) The rim is nine rocks, no two alike;
      // the lava has a skin on it, plates of black crust with the fire in the seams between them, and where it wells up in
      // the middle a dome of it, bright.
      const r = makeRng(23);
      s.surf('rock'); // (the crust on the lava is rock, whatever colour it is)
      s.cyl(8.9, 9.8, 0.9, 0, -0.8, 0, P.dbasalt, 12);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + r() * 0.3,
          k = r.range(1.5, 2.6);
        s.rock(k, Math.cos(a) * 8.7, 0.2, Math.sin(a) * 8.7, i % 2 ? P.dbasalt : P.basalt, 1.2, 0.7, 1, i * 3 + 1, 0, 0.4);
      }
      // (r14: "a flat bright yellow disc with dark plates on it, one flat colour". THE LAVA ITSELF IS NOT IN THE PROP NOW: it is
      //  drawn as the lava of this planet is drawn (render/Lava.js `lavaFlowMaterial`, its skin, its plates, its seams, its rind
      //  at the bank), one mesh for every pool, laid by the cave where the props are placed (`_poolLava`). Under it, the dish.
      //  The rng draws of the nine loose plates that sat on the old disc are still made, so nothing after them moves.)
      for (let i = 0; i < 9; i++) {
        r.range(4, 6.6);
        r.range(1.1, 2.1);
      }
      // stones and cinders strewn on the shore, between the rim rocks and out from them
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628 + 0.35,
          d = 10.2 + r() * 2.2;
        s.rock(0.45 + r() * 0.5, Math.cos(a) * d, 0.1, Math.sin(a) * d, i % 3 ? P.dbasalt : P.ash, 1.3, 0.6, 1, i * 5 + 60, 0, 0.4);
      }
      // the crust has broken edges standing up here and there, the fire lighting their undersides
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + 0.9,
          d = 5.2;
        s.add(new BoxGeometry(1.8, 0.14, 0.7), P.char, Math.cos(a) * d, 0.42, Math.sin(a) * d, 0.35, -a, 0);
      }
      // (the welling in the middle: a low swell of the melt, no longer a white-hot ball on it)
      g.add(new SphereGeometry(2.1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), G.lava, 0.4, 0.12, 0.3, 0, 0, 0, 1, 0.22, 1);
    },
    { glowAnim: 'throb' },
  );
  // THE PYRAMIDS ON THE HORIZON, and the causeway to the great one: src/world/props/pyramid.js (which has the owner's words
  // and what they were). Four kinds from one builder and one table of tiers (`SPECS`, also read by `_horizon` to lay the stairs
  // of fire on them). Under twenty of them, always kilometres off: one shape at every distance.
  for (const name of ['farcone', 'pyramid_temple', 'pyramid_needle', 'pyramid_crown'])
    def(name, (s, g) => pyramid(s, g, name, P, G), { glowAnim: 'throb', lod: false });
  def('causeway', (s, g) => causeway(s, g, P, G), { lod: false });
  // ── what people built here ──
  // (`far`: the idol from the same numbers, its small things left to the near one: the finger cuts, the studs, the mouth's line,
  //  the plugs in its ears, the legs and rim of its fire bowl. It was a plinth of one step and a head without its face: the
  //  steps of the plinth, its frieze bands and corner stones, the brow, the eyes, the cheekbones and three of the four rings
  //  of the topknot went as it was swapped.)
  const idol = (s, g, far) => {
    s.surf('rock'); // (carved from one stone: not coursed masonry, whatever its colours are called)
    // They face the crater. Nobody remembers who carved them. (The review of 11 December: each was nine boxes.) A figure
    // to the waist on a plinth: the body leaning back a little as it narrows, the arms down its sides and the hands
    // brought round onto the belly, a short neck, and the head, which is most of it: wider at the brow than the jaw, the
    // brow a shelf over sockets with fire far back in them, a long nose, a mouth set shut, long ears, a topknot of red
    // stone. A bowl of fire at its feet, and cracks down the chest that the same fire shows through.
    s.box(9, 2.4, 8.4, 0, -2, 0, P.dbasalt);
    s.box(9.6, 0.5, 9, 0, -0.6, 0, P.dstone); // (a lip round the foot of the plinth, where it meets the ground)
    s.box(8, 0.5, 7.4, 0, 0.4, 0, P.dstone);
    // the plinth's face: a frieze of cut marks between two bands, the marks still burning low
    s.box(7.2, 0.24, 0.2, 0, -0.25, 4.25, P.stone);
    s.box(7.2, 0.24, 0.2, 0, -1.55, 4.25, P.stone);
    for (let i = 0; i < 6; i++) {
      if (far) break;
      s.box(0.7, 0.9, 0.16, -3 + i * 1.2, -1.3, 4.22, P.char);
      g.box(i % 2 ? 0.16 : 0.42, i % 2 ? 0.6 : 0.16, 0.06, -3 + i * 1.2, i % 2 ? -1.15 : -0.93, 4.32, G.ember);
    }
    for (const [x, z] of [
      [-3.6, -3.3],
      [3.6, -3.3],
      [-3.6, 3.3],
      [3.6, 3.3],
    ])
      s.box(1, 0.5, 1, x, 0.9, z, P.dbasalt); // corner stones on the top step
    // the body, girt with a carved belt
    s.add(frus(0.9, 1.1, 8.6), P.stone, 0, 5.2, 0, 0, 0, 0, 6.2, 1, 5.2);
    s.add(frus(1.075, 1.09, 0.8), P.dstone, 0, 2.2, 0, 0, 0, 0, 6.2, 1, 5.2);
    s.box(1.2, 1.1, 0.4, 0, 1.75, 2.78, P.rust); // (the belt's buckle stone: red stone, still rock)
    for (const k of [-1, 1]) {
      s.box(1.25, 7.2, 3, k * 3.35, 1.2, 0.2, P.dstone);
      s.box(1.45, 0.5, 3.2, k * 3.35, 1.0, 0.2, P.dbasalt); // (where the arm meets the belt: a cuff)
      s.box(2.4, 0.9, 0.9, k * 1.5, 3.4, 2.75, P.dstone);
      if (!far) for (let f = 0; f < 3; f++) s.box(0.07, 0.8, 0.06, k * (0.75 + f * 0.55), 3.45, 3.21, P.char); // the fingers' cuts
      s.box(0.9, 4.2, 1.5, k * 3.12, 11.2, -0.2, P.dstone);
      if (!far)
        s.surf('iron')
          .cyl(0.42, 0.42, 0.4, k * 3.75, 11.9, -0.2, P.rust, 6, 0, Math.PI / 2)
          .surf('rock'); // ear plugs, of iron
      s.box(1.8, 1, 0.5, k * 1.75, 13.35, 2.7, P.char);
      if (!far) g.box(0.8, 0.3, 0.06, k * 1.75, 13.68, 2.98, G.ember);
      s.add(new BoxGeometry(1.6, 0.7, 0.6), P.dstone, k * 1.9, 12.2, 2.5, 0, k * 0.3, 0); // cheekbones
    }
    s.box(4.4, 1.3, 4, 0, 9.2, 0, P.dstone);
    s.surf('iron').add(new CylinderGeometry(2.5, 2.6, 0.6, 9), P.rust, 0, 9.6, 0, 0, 0, 0, 1, 1, 0.92); // a collar of hammered iron
    s.surf('metal');
    for (let i = 0; i < 9; i++) {
      if (far) break;
      const a = (i / 9) * Math.PI * 2;
      s.ball(0.22, Math.sin(a) * 2.58, 9.6, Math.cos(a) * 2.4, P.brass, 1, 1, 1, 5); // (its brass studs)
    }
    s.surf('rock');
    s.add(frus(1.05, 0.86, 6.6), P.stone, 0, 13.6, 0, 0, 0, 0, 6.2, 1, 5.6);
    s.surf('iron')
      .add(frus(1.075, 1.065, 0.7), P.rust, 0, 16.0, 0, 0, 0, 0, 6.2, 1, 5.6)
      .surf('rock'); // an iron band about the brow
    s.box(7, 1.1, 1.7, 0, 14.5, 2.5, P.dstone);
    s.add(new BoxGeometry(1.5, 4.4, 1.9), P.stone, 0, 12.5, 3.3, -0.2, 0, 0);
    s.box(2.3, 0.6, 1.2, 0, 10.35, 3.05, P.stone);
    s.box(3.2, 0.45, 0.6, 0, 10.9, 2.75, P.dstone);
    if (!far) s.box(2.6, 0.08, 0.1, 0, 10.88, 3.06, P.char); // the line of the shut mouth
    s.cyl(2.3, 2.1, 2.4, 0, 16.9, 0, P.rust, 7);
    s.cyl(2.45, 2.45, 0.35, 0, 18.15, 0, P.dbasalt, 7);
    s.cyl(1.2, 1.3, 0.9, 0, 19.3, 0, P.rust, 6);
    s.cyl(0.5, 0.9, 0.7, 0, 20.2, 0, P.crimson, 6);
    if (far) {
      // (the fire bowl: its bowl)
      s.surf('iron').cyl(1.2, 0.7, 0.8, 0, 1.25, 3.2, P.iron, 7).surf(null);
      return;
    }
    // cracks down the chest, lying in its face
    const hz = (y) => 2.86 - ((y - 0.9) / 8.6) * 0.52;
    g.add(new BoxGeometry(0.16, 3.4, 0.08), G.red, 1.3, 6.2, hz(6.2), -0.06, 0, 0.3);
    g.add(new BoxGeometry(0.14, 2.2, 0.08), G.red, 0.5, 7.9, hz(7.9), -0.06, 0, -0.5);
    g.add(new BoxGeometry(0.14, 2.4, 0.08), G.red, -1.6, 4.4, hz(4.4), -0.06, 0, -0.2);
    // the fire bowl at its feet, on three short legs: iron
    s.surf('iron');
    s.cyl(1.2, 0.7, 0.8, 0, 1.25, 3.2, P.iron, 7);
    s.add(new Geo().torus(1.2, 0.1, 0, 0, 0, P.rust, Math.PI / 2, 0, 6.283, 7).build(), [1, 1, 1], 0, 2.05, 3.2);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      rod(s, P.iron, [Math.cos(a) * 0.55, 1.4, 3.2 + Math.sin(a) * 0.55], [Math.cos(a) * 0.9, 0.9, 3.2 + Math.sin(a) * 0.9], 0.16);
    }
    g.cyl(1.08, 1.08, 0.06, 0, 2.05, 3.2, G.lava, 7);
    // (its fire: soft fire on the coals, props/softflame.js: `flameSpots('idol')` below. r16: it was two twisted lathes of glow)
    s.surf(null);
  };
  flameSpots('idol', [{ p: [0, 2.08, 3.2], h: 2.5, r: 0.66, kind: 'oil', lean: [0.15, 0.05] }]);
  def('idol', (s, g) => idol(s, g, false), {
    cast: true,
    glowAnim: 'flicker',
    far: (s) => idol(s, new Geo(), true),
  });
  {
    // the ziggurat's fires (soft fire, props/softflame.js): the bowls on the stair's cheeks at its foot (25 steps of 43.4 / 25,
    // 1.4 deep, from z 6.5) and at the fifth terrace's corners
    const rise = 43.4 / 25,
      zf = 6.5 + 25 * 1.4 - 0.7;
    flameSpots('ziggurat', [
      ...[-1, 1].map((e) => ({ p: [e * 5.2, rise + 1.92, zf], h: 2.3, r: 0.6, kind: 'oil', lean: [0.12 * e, 0.05] })),
      ...[
        [-11, -11],
        [11, -11],
        [-11, 11],
        [11, 11],
      ].map(([x, z]) => ({ p: [x, 36.02, z], h: 2.7, r: 0.7, kind: 'oil', lean: [0.1, -0.05] })),
    ]);
  }
  def(
    'ziggurat',
    (s, g) => {
      // THE TEMPLE. (It was six boxes with a lit line round each, a board for a stair and a box on top; then a stair that flew
      // over the terraces on nothing.) Six terraces, each with a coping that overhangs and buttresses down its faces, and under
      // each coping a gutter the fire runs in. The great stair up the front, built step on step from the ground and from each
      // terrace it crosses, between two cheek walls, a fire bowl on each cheek at its foot. On the top a platform, four
      // columns and a roof, and the fire that is kept there; a fire bowl at each corner of the fifth terrace.
      s.surf('masonry'); // (cut and laid, every block of it, whatever the stone: not the mountain's own rock)
      for (let i = 0; i < 6; i++) {
        const w = 62 - i * 9.5,
          y = i * 7,
          c = i % 2 ? P.stone : P.dstone;
        s.box(w, 7, w, 0, y, 0, c);
        s.box(w + 1.4, 0.9, w + 1.4, 0, y + 6.1, 0, P.lash);
        s.box(w + 0.8, 0.5, w + 0.8, 0, y, 0, P.dbasalt); // (the plinth course)
        g.box(w + 0.3, 0.5, w + 0.3, 0, y + 5.4, 0, i === 5 ? G.hot : G.red);
        const n = 4 - Math.floor(i / 2);
        for (let k = 0; k < n; k++) {
          const q = (k / (n - 1) - 0.5) * (w - 6);
          for (const e of [-1, 1]) {
            if (!(e > 0 && Math.abs(q) < 7)) s.box(2.6, 5.3, 0.7, q, y, e * (w / 2 + 0.3), c === P.stone ? P.dstone : P.stone);
            s.box(0.7, 5.3, 2.6, e * (w / 2 + 0.3), y, q, c === P.stone ? P.dstone : P.stone);
          }
        }
      }
      // the stair: 25 steps from the ground to the top platform (43.4), each built down to whatever is under its front
      const N = 25,
        rise = 43.4 / N,
        run = 1.4,
        under = (z) => {
          let top = 0;
          for (let i = 0; i < 6; i++) if (31 - i * 4.75 + 0.7 >= z) top = 7 * (i + 1);
          return top;
        };
      for (let k = 0; k < N; k++) {
        const zf = 6.5 + (N - k) * run,
          yt = (k + 1) * rise,
          yb = Math.min(under(zf), yt - rise) - 0.2 - (k % 2) * 0.05; // (every other step's foot a little lower: their undersides lay in one plane where they overlap)
        s.box(9, yt - yb, run + 0.3, 0, yb, zf - run / 2 - 0.15, k % 2 ? P.stone : P.lash);
        for (const e of [-1, 1]) s.box(1.4, yt + 1.1 - yb, run + 0.3, e * 5.2, yb, zf - run / 2 - 0.15, P.dstone);
      }
      for (const e of [-1, 1]) {
        // fire bowls on the cheeks at the stair's foot
        const zf = 6.5 + N * run - 0.7;
        s.surf('iron');
        s.cyl(0.9, 0.5, 0.8, e * 5.2, rise + 1.1, zf, P.iron, 7);
        s.surf('masonry');
        g.cyl(0.8, 0.8, 0.06, e * 5.2, rise + 1.9, zf, G.lava, 7);
        // (its fire: soft fire, `flameSpots('ziggurat')` below)
      }
      for (const [x, z] of [
        [-11, -11],
        [11, -11],
        [-11, 11],
        [11, 11],
      ]) {
        s.surf('iron');
        s.cyl(1.1, 0.6, 1, x, 35, z, P.iron, 7);
        s.surf('masonry');
        g.cyl(1, 1, 0.06, x, 36, z, G.lava, 7);
      }
      s.box(13, 1.4, 13, 0, 42, 0, P.dbasalt);
      for (const [x, z] of [
        [-4.6, -4.6],
        [4.6, -4.6],
        [-4.6, 4.6],
        [4.6, 4.6],
      ]) {
        s.box(2.4, 0.5, 2.4, x, 43.4, z, P.dstone);
        s.cyl(0.9, 1.15, 6.1, x, 43.9, z, P.lash, 9);
        s.cyl(1.25, 0.9, 0.6, x, 49.4, z, P.stone, 9);
        s.box(2.6, 0.6, 2.6, x, 50, z, P.dstone);
      }
      s.box(12.4, 1.5, 12.4, 0, 50.6, 0, P.dbasalt);
      s.box(13, 0.4, 13, 0, 52.1, 0, P.lash);
      s.add(frus(0.25, 1, 3), P.dbasalt, 0, 54.0, 0, 0, 0, 0, 9, 1, 9);
      s.surf('metal');
      s.cyl(0.5, 0.7, 1.4, 0, 55.5, 0, P.brass, 6);
      s.surf('masonry');
      s.surf('iron');
      s.cyl(2.6, 1.6, 1.4, 0, 43.4, 0, P.iron, 8);
      s.surf('masonry');
      g.cyl(2.4, 2.4, 0.06, 0, 44.8, 0, G.lava, 8);
      // (its fire is soft fire, not in the model: the `ziggurat` row of world/Shows.js `FLAMES`, which stands it IN this bowl
      //  and keeps it under the roof. Until 15 December that row was at y 51.4, inside the roof, and the bowl was dark.)
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // A RING OF COLUMNS, most of it down. (It was seven posts with a block on some.) A paved ring for them to stand on, each
  // column on a square plinth and a round base, built of drums with a joint that shows; a capital (a cushion and a slab)
  // on the ones still whole and a jagged broken end on the ones that are not; two lintels still up; drums, a lintel and
  // rubble lying where they fell; and in the middle the stone the ring was built round, with the mark on it still alight.
  // (WHAT IT IS MADE OF: the paving and the plinths are laid blocks, `masonry`; a column drum, a capital, a lintel is ONE
  //  dressed stone each, smooth and weathered, cracked and stained, and given that grain (`plaster`): coursed masonry on a
  //  column made a brick chimney of it. What has broken off shows the raw stone, `rock`.)
  // (`far`: the same ring from the same numbers: every column on its plinth with every drum joint at its height, the capitals,
  //  the broken ends, both lintels with their cornices, what has fallen, the stone. Round things six-sided for seven, open
  //  where their ends are never seen; the paving its top and its outer edge only; the broken ends and the fallen pieces as
  //  eight-faced lumps. It was a flat ring and seven plain posts: the plinths, the joints, the capitals, the fallen drums and
  //  the rubble all went as it was swapped.)
  const ruin = (s, g, far) => {
    const r = makeRng(5),
      sides = far ? 6 : 7;
    s.surf('masonry');
    if (far) {
      // (the paving: the top of each slab and its outer edge, in its colours, the gap where one is gone. Each face is turned to
      //  look the way it must: up, or out from the ring)
      const pos = [],
        col = [],
        A = rgb(P.stone),
        B = rgb(P.dstone),
        tri = (p0, p1, p2, want, c) => {
          const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]],
            v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]],
            n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          pos.push(...p0, ...(n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? [...p2, ...p1] : [...p1, ...p2]));
          for (let k = 0; k < 3; k++) col.push(...c);
        };
      for (let i = 0; i < 10; i++) {
        if (i === 6) continue;
        // (the corners of the slab as the near one lays it: 5.9 along the ring, from 7.4 to 10.6 out)
        const am = (i / 10) * 6.283 + 0.22,
          a0 = -1,
          a1 = 1,
          c = i % 2 ? B : A,
          at = (k, rr, y) => [Math.cos(am) * rr - Math.sin(am) * 2.95 * k, y, Math.sin(am) * rr + Math.cos(am) * 2.95 * k],
          out = [Math.cos(am), 0, Math.sin(am)];
        // (each slab's ends lie over its neighbours': every other one stands 4 cm higher, so no two tops are one plane)
        const y = 0.26 + 0.04 * (i % 2);
        tri(at(a0, 7.4, y), at(a0, 10.6, y), at(a1, 10.6, y), [0, 1, 0], c);
        tri(at(a0, 7.4, y), at(a1, 10.6, y), at(a1, 7.4, y), [0, 1, 0], c);
        tri(at(a0, 10.6, y), at(a1, 10.6, y), at(a1, 10.6, -0.1), out, c);
        tri(at(a0, 10.6, y), at(a1, 10.6, -0.1), at(a0, 10.6, -0.1), out, c);
      }
      const pg = new BufferGeometry();
      pg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      pg.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
      pg.computeVertexNormals();
      s.add(pg, [1, 1, 1]);
    } else
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283 + 0.22;
        if (i === 6) continue; // (one slab gone)
        s.add(new BoxGeometry(5.9, 0.36, 3.2), i % 2 ? P.dstone : P.stone, Math.cos(a) * 9, 0.08, Math.sin(a) * 9, 0, -a + Math.PI / 2, 0.02 * (i % 3));
      }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283,
        whole = i % 3 !== 2,
        h = whole ? 12 : r.range(3, 6),
        x = Math.cos(a) * 9,
        z = Math.sin(a) * 9;
      s.surf('masonry').box(3.1, 0.7, 3.1, x, 0, z, P.stone, a);
      s.surf('plaster');
      if (far) s.add(new CylinderGeometry(1.1, 1.3, h, sides, 1, true), P.lash, x, 0.7 + h / 2, z, 0, 0, 0, 1, 1, 1, P.stone);
      else s.cyl(1.1, 1.3, h, x, 0.7, z, P.lash, 7, 0, 0, P.stone);
      for (let y = 3.6; y < h; y += 3.4) s.add(new CylinderGeometry(1.32, 1.32, 0.22, sides, 1, true), P.dstone, x, y, z);
      if (whole) {
        if (far) s.add(new CylinderGeometry(1.55, 1.12, 0.7, sides, 1, true), P.stone, x, 12.35, z);
        else s.cyl(1.55, 1.12, 0.7, x, 12.0, z, P.stone, 7);
        s.box(2.8, 0.9, 2.8, x, 12.7, z, P.stone, a);
      } else {
        s.surf(null);
        // the break: a ragged lump the column's own width, and a piece of it lying at its foot
        if (far) {
          clotLo(s, 1.15, x, h + 0.7, z, P.lash, 1, 0.55, 1, i * 7 + 3);
          clotLo(s, 0.8, x + Math.cos(a + 1.4) * 2.2, 0.45, z + Math.sin(a + 1.4) * 2.2, P.stone, 1.2, 0.7, 1, i * 3 + 9);
        } else {
          s.rock(1.15, x, h + 0.7, z, P.lash, 1, 0.55, 1, i * 7 + 3, 0, 0.45);
          s.rock(0.8, x + Math.cos(a + 1.4) * 2.2, 0.45, z + Math.sin(a + 1.4) * 2.2, P.stone, 1.2, 0.7, 1, i * 3 + 9, 0, 0.4);
        }
      }
    }
    s.surf('plaster');
    for (const i of [0, 3]) {
      const a0 = (i / 7) * 6.283,
        a1 = ((i + 1) / 7) * 6.283,
        am = (a0 + a1) / 2;
      s.add(new BoxGeometry(9.2, 1.2, 2.2), P.stone, Math.cos(am) * 8.1, 14.2, Math.sin(am) * 8.1, 0, -am - Math.PI / 2, 0);
      s.add(new BoxGeometry(9.4, 0.3, 2.4), P.dstone, Math.cos(am) * 8.1, 14.95, Math.sin(am) * 8.1, 0, -am - Math.PI / 2, 0); // (its cornice)
    }
    s.add(new BoxGeometry(7, 1.2, 2.2), P.dstone, 2, 0.8, -3, 0.2, 0.9, 0.1);
    s.add(new CylinderGeometry(1.2, 1.2, 2.6, sides), P.lash, -5, 1.2, 4, 0, 0.6, Math.PI / 2);
    s.add(new CylinderGeometry(1.2, 1.2, 2.2, sides), P.stone, -3.6, 1.2, -5.6, 0, 2.2, Math.PI / 2);
    s.surf(null);
    for (let i = 0; i < 2; i++) {
      const rr = 0.5 + r() * 0.4;
      if (far) clotLo(s, rr, -6 + i * 3.4, 0.25, 6.2 - i * 2.3, i % 2 ? P.stone : P.dstone, 1.3, 0.6, 1, 50 + i);
      else s.rock(rr, -6 + i * 3.4, 0.25, 6.2 - i * 2.3, i % 2 ? P.stone : P.dstone, 1.3, 0.6, 1, 50 + i, 0, 0.4);
    }
    s.surf('plaster')
      .add(frus(0.8, 1, 1.4), P.dbasalt, 0, 0.7, 0, 0, 0.4, 0, 4.4, 1, 3.2)
      .surf(null);
    if (far) return;
    g.add(new Geo().torus(1.1, 0.08, 0, 0, 0, G.ember, Math.PI / 2, 0, 6.283, 9).build(), [1, 1, 1], 0, 1.44, 0);
    g.box(0.14, 0.06, 2.2, 0, 1.42, 0, G.ember, 0.4);
    g.box(0.14, 0.06, 2.2, 0, 1.42, 0, G.ember, 0.4 + 1.5708);
  };
  def('ruin', (s, g) => ruin(s, g, false), { cast: true, glowAnim: 'throb', far: (s) => ruin(s, null, true) });
  def(
    'obelisk',
    (s, g) => {
      // A MARKER STONE OF WHOEVER WAS HERE BEFORE. (It was a four-sided post with a cap and a column of lit squares.) A
      // stepped foot, a shaft that tapers in three lifts with a band where each begins, a brass cap whose point has been
      // knocked aslant, a chip out of one edge, and writing cut into its face: lines of marks that still burn.
      // (its steps are laid blocks; the shaft is dressed basalt, smooth and weathered, in three stones; the cap is brass)
      s.surf('masonry');
      s.box(5.6, 0.9, 5.6, 0, 0, 0, P.dbasalt);
      s.box(4.4, 0.8, 4.4, 0, 0.9, 0, P.basalt);
      s.surf('plaster');
      const lift = [
        [2.05, 1.75, 8.2, 1.7],
        [1.72, 1.45, 7.6, 9.9],
        [1.42, 1.15, 6.4, 17.5],
      ];
      for (const [r2, r1, h, y] of lift) {
        s.add(new CylinderGeometry(r1, r2, h, 4), P.dbasalt, 0, y + h / 2, 0, 0, Math.PI / 4, 0, 1, 1, 1, P.basalt);
        s.surf('metal')
          .add(new CylinderGeometry(r2 * 1.07, r2 * 1.07, 0.3, 4), P.brass, 0, y + 0.1, 0, 0, Math.PI / 4, 0)
          .surf('plaster');
      }
      s.surf('metal');
      s.add(new CylinderGeometry(0.05, 1.22, 3.6, 4), P.brass, 0.1, 25.7, 0, 0.04, Math.PI / 4, -0.07);
      s.surf(null);
      s.rock(0.8, 1.15, 12.5, 1.1, P.char, 1, 1.6, 1, 91, 0, 0.4); // (where a piece is gone)
      // the writing: rows of marks down the face that looks at the road (+Z), each row its own length
      // (r17: a line of the old figures (`stencil4`, an invented alphabet) burning in each row, laid on the stone's face as a
      //  glow decal: 2 triangles a row. They were 2 to 4 glowing bars a row standing 6 cm proud of the face, 12 triangles each)
      //  Each row its own text: big figures, two lines of small ones, a framed label, a long line, as the cells have them.
      const ROWS = [
        ['stencil1', 1.5, 1],
        ['stencil2', 1.6, 1],
        ['stencil4', 2.2, 0.25],
        ['stencil1', 1.3, 1],
        ['stencil3', 1.2, 1],
        ['stencil2', 1.3, 1],
        ['stencil1', 1.1, 1],
      ];
      for (let row = 0; row < 7; row++) {
        const y = 3.4 + row * 3.0,
          [cell, w0, asp] = ROWS[row],
          [r2, r1, h, y0] = lift[y < 9.9 ? 0 : y < 17.5 ? 1 : 2],
          ap = (yy) => 0.7071 * (r2 + ((r1 - r2) * (yy - y0)) / h), // (the face's distance from the axis at height yy)
          w = Math.min(w0, 2 * ap(y) * 0.86),
          k = ((r2 - r1) * 0.7071) / h,
          n = [0, k / Math.hypot(k, 1), 1 / Math.hypot(k, 1)];
        const yc = row === 2 ? y - 0.1 : y + 0.6; // (clear of the brass band where the second stone begins, 9.9)
        g.decal(cell, w, w * asp, ((row % 3) - 1) * 0.06, yc, ap(yc), { n, col: row % 4 === 0 ? G.hot : G.ember });
      }
    },
    { cast: true, glowAnim: 'throb' },
  );
  // A fire basket on three legs. (The legs were set the wrong way and met in a point under it: it stood on a spike.) The legs
  // splay out to clawed feet and carry the bowl by its rim, a ring binds them half way up and a spider of bars under the
  // bowl's foot; the bowl has a band and a rolled rim, coals heaped in it, and the fire, tongues of flame and not a cone.
  // (`far`: the same legs, feet, ring, bowl, band and rim from the same numbers; the knobs, the spider, the boss and the coals
  //  left to the near one, the ring and the rim three-sided round their tube. It was three legs and a cone: the ring, the
  //  feet and the rim went as it was swapped.)
  const brazier = (s, g, far) => {
    const leg = (y) => 1.6 - (0.3 * y) / 6; // (how far out the legs are at height y)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094,
        c = Math.cos(a),
        sn = Math.sin(a);
      rod(s, P.iron, [c * 1.6, 0.05, sn * 1.6], [c * 1.3, 6.05, sn * 1.3], 0.2);
      s.add(new BoxGeometry(0.55, 0.22, 0.32), P.iron, c * 1.72, 0.11, sn * 1.72, 0, -a, 0); // the foot
      if (far) continue;
      s.box(0.3, 0.3, 0.3, c * 1.3, 6.05, sn * 1.3, P.rust, -a); // a knob where the leg takes the rim
      rod(s, P.iron, [c * leg(4.9), 4.9, sn * leg(4.9)], [c * 0.3, 4.98, sn * 0.3], 0.14);
    }
    const ring = (R, r, col, seg, y) =>
      s.add(
        far ? new TorusGeometry(R, r * 1.3, 3, seg) : new Geo().torus(R, r, 0, 0, 0, col, Math.PI / 2, 0, 6.283, seg).build(),
        far ? col : [1, 1, 1],
        0,
        y,
        0,
        far ? Math.PI / 2 : 0,
        0,
        0,
      );
    ring(leg(2.6), 0.07, P.iron, 6, 2.6);
    s.cyl(1.3, 0.6, 1, 0, 5, 0, P.iron, 9);
    if (!far) s.cyl(0.36, 0.36, 0.14, 0, 4.9, 0, P.rust, 6); // (the boss the spider meets under the bowl)
    if (far) s.add(new CylinderGeometry(1.0, 0.94, 0.16, 9, 1, true), P.rust, 0, 5.48, 0);
    else s.cyl(1.0, 0.94, 0.16, 0, 5.4, 0, P.rust, 9);
    ring(1.32, 0.1, P.rust, 8, 6);
    if (far) return;
    g.cyl(1.2, 1.2, 0.06, 0, 6.0, 0, G.lava, 9);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.3;
      s.rock(0.28, Math.cos(a) * 0.72, 6.1, Math.sin(a) * 0.72, P.char, 1.2, 0.7, 1, i * 5 + 2, 0, 0.3);
    }
    // (its fire: soft fire on the coals, `flameSpots('brazier')` below. r16: it was three twisted lathes of glow)
  };
  flameSpots('brazier', [{ p: [0, 6.05, 0], h: 3.6, r: 0.92, kind: 'oil', lean: [0.12, 0.04] }]);
  def('brazier', (s, g) => brazier(s, g, false), { glowAnim: 'flicker', far: (s) => brazier(s, null, true) });
  // A WAR BANNER bolted to the edge of the deck. (It was a pole, a bar, a slab of cloth and a flattened cone for a tail.) A
  // base plate with its four bolts and the socket and gussets the pole stands in; the pole tapering, two collars, a forged
  // spearhead on top; the crossbar with its knob, a stay up to the pole, five rings round it; and the cloth hung from them in
  // one piece, six centimetres thick, hemmed at the top, bordered down both sides, a band down its middle, cut to a swallow
  // tail. It is coloured where it is put (the hem, the border and the band are that colour darker). `hang:14.2`: everything
  // below 14.2 and more than 0.45 out from the pole billows, the more the lower; the cloth is the only thing there.
  // (`far`: the same, less the bolts, the gussets, the collars and the rings.)
  const banner = (s, far) => {
    s.surf('iron');
    s.box(0.72, 0.06, 0.72, 0, 0, 0, P.iron);
    s.cyl(0.28, 0.3, 0.6, 0, 0.06, 0, P.iron, 8);
    if (!far) {
      for (const [x, z] of [
        [-0.27, -0.27],
        [0.27, -0.27],
        [-0.27, 0.27],
        [0.27, 0.27],
      ])
        s.decal('stud', 0.1, 0.1, x, 0.06, z, { n: [0, 1, 0], col: P.brass }); // (r17: the bolt heads, decals: 2 triangles for 24)
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        s.add(new BoxGeometry(0.05, 0.42, 0.22), P.iron, Math.cos(a) * 0.36, 0.25, Math.sin(a) * 0.36, 0, -a, 0); // (gussets)
      }
    }
    s.cyl(0.14, 0.2, 14.4, 0, 0.6, 0, P.iron, 8);
    if (!far) for (const y of [6, 11]) s.cyl(0.25, 0.25, 0.18, 0, y, 0, P.rust, 8);
    // the spearhead: a socket, a ring, the blade (a diamond, four-faced)
    s.cyl(0.11, 0.15, 0.4, 0, 15.0, 0, P.iron, 8);
    s.add(new TorusGeometry(0.15, 0.04, 4, 8), P.brass, 0, 15.42, 0, Math.PI / 2, 0, 0);
    s.add(new OctahedronGeometry(0.5, 0), P.iron, 0, 15.95, 0, 0, 0.785, 0, 0.36, 1.1, 0.12);
    // the crossbar, its knob, its stay; the rings
    s.add(new CylinderGeometry(0.08, 0.08, 3.5, 8), P.iron, 1.6, 14.45, 0, 0, 0, Math.PI / 2);
    s.ball(0.13, 3.4, 14.45, 0, P.brass, 1, 1, 1, 8);
    rod(s, P.iron, [0.12, 14.98, 0], [2.6, 14.5, 0], 0.06);
    if (!far) for (let i = 0; i < 5; i++) s.add(new TorusGeometry(0.11, 0.025, 3, 6), P.brass, 0.8 + i * 0.55, 14.45, 0, 0, Math.PI / 2, 0);
    s.surf('cloth');
    // the cloth: columns across (doubled where the colour changes, so it changes sharply), rows down to the swallow tail
    const xs = [0.6, 0.76, 0.76, 1.66, 1.66, 2.14, 2.14, 3.04, 3.04, 3.2],
      tone = [0.42, 0.42, 1, 1, 0.62, 0.62, 1, 1, 0.42, 0.42],
      top = 14.38,
      tail = (x) => 3.9 + 1.4 * (1 - Math.abs(x - 1.9) / 1.3),
      ys = (x) => [top, 14.06, 14.0, ...Array.from({ length: 11 }, (_, i) => 13.2 - (i / 10) * (13.2 - tail(x)))],
      NR = 14,
      NC = xs.length,
      pos = [],
      col = [],
      idx = [];
    for (const zs of [1, -1])
      for (let c = 0; c < NC; c++) {
        const Y = ys(xs[c]);
        for (let r = 0; r < NR; r++) {
          pos.push(xs[c], Y[r], zs * 0.03);
          const t = r < 2 ? 0.42 : tone[c];
          col.push(t, t, t);
        }
      }
    const at = (f, c, r) => f * NC * NR + c * NR + r;
    for (let c = 0; c < NC - 1; c++) {
      if (xs[c + 1] === xs[c]) continue;
      for (let r = 0; r < NR - 1; r++) {
        if (r === 1) continue; // (the hem's lower edge: the colour steps there, the rows are doubled)
        const a = at(0, c, r),
          b = at(0, c + 1, r),
          d = at(0, c, r + 1),
          e = at(0, c + 1, r + 1);
        idx.push(a, d, b, b, d, e);
        const A = at(1, c, r),
          B = at(1, c + 1, r),
          D = at(1, c, r + 1),
          E = at(1, c + 1, r + 1);
        idx.push(A, B, D, B, E, D);
      }
    }
    // (the rows at 14.06 and 14.0 are the same edge in two colours: bridge them so the cloth is one sheet)
    for (let c = 0; c < NC - 1; c++) {
      if (xs[c + 1] === xs[c]) continue;
      idx.push(at(0, c, 1), at(0, c, 2), at(0, c + 1, 1), at(0, c + 1, 1), at(0, c, 2), at(0, c + 1, 2));
      idx.push(at(1, c, 1), at(1, c + 1, 1), at(1, c, 2), at(1, c + 1, 1), at(1, c + 1, 2), at(1, c, 2));
    }
    // its edges, all round: the two sides, the top, the tail
    const edge = (p, q) => idx.push(at(0, p[0], p[1]), at(0, q[0], q[1]), at(1, p[0], p[1]), at(0, q[0], q[1]), at(1, q[0], q[1]), at(1, p[0], p[1]));
    for (let r = 0; r < NR - 1; r++) {
      edge([0, r + 1], [0, r]);
      edge([NC - 1, r], [NC - 1, r + 1]);
    }
    for (let c = 0; c < NC - 1; c++) {
      edge([c, 0], [c + 1, 0]);
      edge([c + 1, NR - 1], [c, NR - 1]);
    }
    const cloth = new BufferGeometry();
    cloth.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    cloth.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    cloth.setIndex(idx);
    cloth.computeVertexNormals();
    s.add(cloth, [1, 1, 1]);
    s.surf(null);
  };
  def('banner', (s) => banner(s, false), { anim: 'hang:14.2', far: (s) => banner(s, true) });
  // the forge's fires (soft fire, props/softflame.js): low flames on the coals of each of the five work bays' hearths, and the
  // fire off the iron leaving the furnace's tap hole
  flameSpots('forge', [
    ...[-4, 4, 12, 20, 28].flatMap((x) => [
      { p: [x - 1.35, 3.55, 9.8], h: 1.15, r: 0.42, kind: 'oil', lean: [0.1, 0.0] },
      { p: [x - 0.45, 3.56, 9.85], h: 0.9, r: 0.34, kind: 'furnace', lean: [-0.1, 0.05] },
    ]),
    { p: [-24, 1.34, 10.4], h: 1.0, r: 0.36, kind: 'furnace', lean: [0, 0.15] },
  ]);
  def(
    'forge',
    (s, g) => {
      // THE FORGE THAT GIVES FORGEGATE ITS NAME. (It was a box, a slab on it, a taller box, four cylinders and lit rectangles.)
      // A hall of iron plate on a course of laid basalt, iron pilasters down both long sides, an eave beam, a pitched roof of
      // rusted sheet closed by gables, and along its ridge a raised monitor with its windows lit by the fires below. Beside it
      // the furnace house, a tower of coursed stone with corner piers and a cornice, the great arched mouth of the furnace in its
      // face in a stone surround, and vents in the wall above with iron louvres. Four stacks, each on its plinth with hoops and a
      // flared crown alight, and a hot-air duct from the furnace house across to the hall on trestles. Along the front, five
      // doorways, each in its iron frame under a hood, the light of the work inside; rails on sleepers out of the middle one.
      // (Smoke comes from three of the stacks' crowns: their places are as they were.)
      s.surf('masonry');
      s.box(45, 2.2, 27, 10, 0, 0, P.dbasalt); // the base course
      s.surf('iron');
      // the hall (its west end against the furnace house). Its front wall is its own plate, 0.4 thick at z 12.6 .. 13, with the
      // five doorways cut through it; behind it, between it and the hall's body (z 9), the bays where the smiths work.
      s.box(45.2, 18, 22, 9.4, 1.5, -2, P.iron);
      {
        const D = [-4, 4, 12, 20, 28],
          xs = [-13.2];
        for (const d of D) xs.push(d - 2.5, d + 2.5);
        xs.push(32);
        for (let i = 0; i < xs.length; i += 2) s.box(xs[i + 1] - xs[i], 18, 0.4, (xs[i] + xs[i + 1]) / 2, 1.5, 12.8, P.iron); // (the wall between the doors)
        for (const d of D) s.box(5, 8.5, 0.4, d, 11.0, 12.8, P.iron); // (and over them)
        s.box(45.2, 0.3, 3.6, 9.4, 11.0, 10.8, P.char); // (the bays' ceiling, sooted)
        for (const x of [-13.0, 31.8]) s.box(0.4, 9, 3.6, x, 2.2, 10.8, P.iron); // (their ends)
      }
      for (const x of [-12, -8, 0, 8, 16, 24, 32]) for (const z of [-13.25, 13.25]) s.box(1.0, 18, 0.5, x, 1.5, z, P.rust); // (its pilasters, between the doors)
      s.box(45, 0.8, 27, 10, 19.5, 0, P.rust); // (the eave beam)
      // the roof: two slopes from the eaves (z ±13.5, y 20.3) to the ridge (y 26), its gables, and the monitor on the ridge
      for (const k of [-1, 1])
        s.add(new BoxGeometry(45.6, 0.4, Math.hypot(13.5, 5.7) + 0.8), P.rust, 10, 20.3 + 2.85, k * 6.75, k * Math.atan2(5.7, 13.5), 0, 0);
      for (const x of [-12, 32]) s.add(new ConeGeometry(13.5, 5.7, 4), P.iron, x, 20.3 + 2.85, 0, 0, 0, 0, 0.04, 1, 1);
      s.box(34, 3, 5.4, 10, 24.2, 0, P.iron);
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(35, 0.3, 3.6), P.rust, 10, 27.8, k * 1.45, k * 0.42, 0, 0);
        // (its windows, lit from below. r14 DECALS: they were a lit glow box and nine mullion boxes a side, 120 triangles; now a
        //  row of framed windows on the monitor's face (frame, mullion, transom, putty) with the light in their panes: 4)
        s.decal('window', 32, 1.1, 10, 25.75, k * 2.7, { n: [0, 0, k], col: P.char, rep: [16, 1] });
        g.decal('windowlit', 32, 1.1, 10, 25.75, k * 2.7, { n: [0, 0, k], col: G.ember, rep: [16, 1], lift: 0.03, window: false });
      }
      // the five doorways, each in its frame under a hood, and the rails out of the middle one
      // THE DOORWAYS ARE OPENINGS (round 9: each was a bright flat panel in the wall). Through each, the bay behind: its back
      // wall lit from below by the fire, bright at the floor and going dark towards the sooted ceiling; a hearth of laid stone
      // with its bed of coals and low flames, a hood over it and the flue up through the ceiling; an anvil between the hearth
      // and the door, black against the light; a chain hanging with its hook. An iron threshold plate; a sliding door leaf of
      // riveted plate, run part way back on its rail over the opening, its hangers and rollers and a guide at its foot.
      for (let x = -4; x <= 28; x += 8) {
        const o = 1; // (which way the leaves have been run back: all the same way, so that no two meet between doors)
        g.add(new BoxGeometry(5.6, 8.6, 0.05), [1.5, 0.42, 0.06], x, 6.5, 9.04, 0, 0, 0, 1, 1, 1, [0.14, 0.035, 0.01]);
        s.surf('masonry');
        s.box(2.6, 1.1, 1.4, x - 0.9 * o, 2.2, 9.75, P.dbasalt);
        s.box(2.8, 0.2, 1.6, x - 0.9 * o, 3.3, 9.8, P.stone);
        s.surf('iron');
        g.box(2.1, 0.12, 0.95, x - 0.9 * o, 3.5, 9.8, G.hot);
        // (the low flames on the coals: soft fire, `flameSpots('forge')` below)
        s.add(new CylinderGeometry(0.55, 1.75, 1.7, 4), P.rust, x - 0.9 * o, 6.4, 9.85, 0, Math.PI / 4, 0); // (the hood)
        s.box(0.9, 3.75, 0.9, x - 0.9 * o, 7.25, 9.7, P.rust); // (its flue)
        s.box(0.7, 0.75, 0.55, x + 1.3 * o, 2.2, 11.0, P.iron); // (the anvil's block)
        s.box(1.15, 0.32, 0.46, x + 1.3 * o, 2.95, 11.0, P.char); // (the anvil)
        s.add(new ConeGeometry(0.16, 0.5, 5), P.char, x + 1.3 * o + 0.8, 3.11, 11.0, 0, 0, Math.PI / 2);
        rod(s, P.iron, [x + 2.0 * o, 11.0, 10.4], [x + 2.0 * o, 6.6, 10.4], 0.07); // (the chain)
        s.add(new TorusGeometry(0.22, 0.05, 4, 8, 4.4), P.iron, x + 2.0 * o, 6.45, 10.4, 0, 0, 2.6); // (its hook)
        s.box(5.4, 0.06, 1.3, x, 2.2, 13.0, P.iron); // (the threshold plate)
        // the leaf, 2.8 wide, run back to cover a little of the opening, outside the frame; its rail over the opening
        s.box(2.8, 8.6, 0.18, x + o * 2.9, 2.3, 13.92, P.rust);
        // (r14: tried as riveted 'rivets' decal strips: from 12 m the straps all but vanished into the leaf: kept as geometry)
        for (const y of [3.4, 6.6, 9.8]) s.box(2.84, 0.14, 0.08, x + o * 2.9, y, 14.04, P.iron);
        s.box(0.12, 8.6, 0.08, x + o * 2.9, 2.3, 14.04, P.iron);
        for (const dx of [-1.0, 1.0]) {
          s.box(0.1, 0.36, 0.06, x + o * 2.9 + dx, 10.9, 13.84, P.iron); // (the hangers)
          s.cyl(0.14, 0.14, 0.08, x + o * 2.9 + dx, 11.27, 13.84, P.char, 8, Math.PI / 2, 0); // (the rollers on the rail)
        }
        s.box(0.3, 0.22, 0.3, x + o * 4.1, 2.2, 13.92, P.char); // (the guide at its foot)
        for (const k of [-1, 1]) s.box(0.7, 9.6, 0.9, x + k * 2.85, 1.5, 13.3, P.rust);
        s.box(6.6, 1.2, 0.9, x, 11.1, 13.3, P.iron);
        s.add(new BoxGeometry(7.4, 0.25, 2.6), P.rust, x, 12.9, 14.4, 0.3, 0, 0);
        for (const k of [-1, 1]) rod(s, P.iron, [x + k * 3.4, 10.6, 13.4], [x + k * 3.4, 12.45, 15.4], 0.14);
      }
      s.box(41.2, 0.26, 0.22, 12.4, 11.0, 13.95, P.iron); // (the doors' rail: one length past all five. Each door had its own, 9.2 m long at 8 m apart, and where two overlapped their faces fought)
      for (const k of [-1, 1]) s.box(0.16, 0.18, 13.6, 12 + k * 0.75, 1.62, 20.3, P.iron);
      for (let i = 0; i < 6; i++) s.box(2.6, 0.2, 0.5, 12, 1.42, 14.4 + i * 2.4, P.char);
      // the furnace house
      s.surf('masonry');
      // (its front, z 12, is a wall of its own with the furnace's mouth cut through it: behind the mouth a recess 3 m deep to the
      //  furnace's breast, lit by the fire; see below)
      s.box(22, 30, 19, -24, 0, -0.5, P.dbasalt);
      s.box(22, 14.8, 3.2, -24, 15.2, 10.4, P.dbasalt);
      for (const k of [-1, 1]) s.box(5, 15.2, 3.2, -24 + k * 8.5, 0, 10.4, P.dbasalt);
      for (const x of [-35, -13]) for (const z of [-10, 12]) s.box(1.8, 30, 1.8, x, 0, z, P.stone); // (its corner piers)
      s.box(23.6, 1.2, 23.6, -24, 30, 1, P.stone); // (the cornice)
      for (const [w, d, x, z] of [
        [23.6, 0.8, -24, -10.4],
        [23.6, 0.8, -24, 12.4],
        [0.8, 22, -35.4, 1],
        [0.8, 22, -12.6, 1],
      ])
        s.box(w, 1.1, d, x, 31.2, z, P.dstone); // (the parapet)
      // the furnace mouth in its stone surround: two jambs, a lintel, a sill
      // THE MOUTH IS A RECESS (round 9: it was a bright flat panel). The furnace's breast at its back, glowing white-hot low down
      // and dull red higher up; the tap hole in it with the iron running out into a trough across the floor of the recess and
      // to the sill; the cast-iron door, raised and hanging in the top of the opening; the recess's own cheeks
      // in shadow.
      s.surf('masonry');
      s.box(11.6, 13.8, 0.3, -24, 1.0, 9.15, P.stone); // (the breast, firebrick)
      for (const y of [4.6, 9.8, 13.2]) s.box(11.8, 0.35, 0.22, -24, y, 9.4, P.iron); // (the iron bands round it)
      s.surf('iron');
      // the tuyeres: five ports in a row, each glowing white through its peep sight, fed by a downcomer from the bustle pipe
      s.add(new CylinderGeometry(0.42, 0.42, 11.4, 8), P.rust, -24, 8.9, 10.1, 0, 0, Math.PI / 2);
      for (let i = -2; i <= 2; i++) {
        const x = -24 + i * 2.2;
        s.add(new CylinderGeometry(0.2, 0.2, 2.1, 6), P.rust, x, 7.8, 10.0);
        s.add(new CylinderGeometry(0.34, 0.3, 0.8, 8), P.char, x, 6.6, 9.75, Math.PI / 2, 0, 0); // (the blowpipe's nose into the port)
        g.add(new CylinderGeometry(0.17, 0.17, 0.06, 8), G.white, x, 6.6, 10.17, Math.PI / 2, 0, 0);
      }
      // and low on the breast, round the tap hole, the fire showing through the clay: a glowing slot either side
      for (const k of [-1, 1]) g.box(2.6, 0.24, 0.05, -24 + k * 2.6, 2.3, 9.42, G.ember);
      // (the heat of the hearth through the lower breast: the brick glowing dull red at its foot, fading upward)
      g.add(new BoxGeometry(11.4, 3.5, 0.04), [1.3, 0.36, 0.05], -24, 2.85, 9.33, 0, 0, 0, 1, 1, 1, [0.12, 0.025, 0.005]);
      s.surf('iron');
      s.box(2.2, 2.2, 0.6, -24, 1.6, 9.5, P.char); // (the tap hole's block)
      g.add(new CylinderGeometry(0.45, 0.45, 0.2, 8), G.white, -24, 2.7, 9.85, Math.PI / 2, 0, 0);
      s.box(1.6, 0.5, 3.6, -24, 0.8, 10.8, P.rust); // (the trough)
      g.box(1.0, 0.06, 3.6, -24, 1.3, 10.8, G.lava); // (the iron in it)
      // (the fire off the iron as it leaves the tap hole: soft fire, `flameSpots('forge')` below)
      s.box(11.8, 4.2, 0.35, -24, 11.0, 11.0, P.iron); // (the door, raised)
      for (const x of [-4.5, -1.5, 1.5, 4.5]) s.box(0.12, 4.2, 0.1, -24 + x, 11.0, 11.2, P.char);
      s.surf('masonry');
      for (const k of [-1, 1]) s.box(1.6, 15.2, 1.2, -24 + k * 6.8, 0.8, 12.3, P.stone);
      s.box(15.2, 2, 1.4, -24, 15.4, 12.3, P.stone);
      s.box(14, 0.8, 1.6, -24, 0.4, 12.4, P.dstone);
      // the vents above it, each under an iron louvre
      for (let y = 18; y < 28; y += 4) {
        g.box(16, 1, 0.3, -24, y, 12.1, G.red);
        s.surf('iron')
          .add(new BoxGeometry(16.8, 0.16, 1.1), P.rust, -24, y + 1.15, 12.6, 0.45, 0, 0)
          .surf('masonry');
      }
      // the stacks: each on a plinth, three hoops, a flared crown and the fire in it (bases inside the roof or the tower)
      for (const x of [-30, -18, 8, 22]) {
        const h = 36 + (x % 7);
        if (x > 0) s.box(7.4, 3.4, 7.4, x, 22.4, -5, P.dbasalt);
        s.surf('iron');
        s.cyl(2.6, 3.4, h, x, 20, -5, P.rust, 8, 0, 0, P.char);
        for (let i = 1; i <= 3; i++) {
          const y = 20 + (h * i) / 4,
            r = 3.4 - (0.8 * i) / 4 + 0.12;
          s.cyl(r, r, 0.5, x, y, -5, P.iron, 8);
        }
        s.cyl(3.1, 2.6, 1.6, x, 20 + h - 0.4, -5, P.iron, 8);
        s.surf('masonry');
        // (r15, review C2: the fire stood 2.3 m out in a crown whose throat is 2.6: the far version's coarser crown (six sides,
        //  2.25 to a flat) let it through, four lit rings switching on at the swap. Narrower and lower, inside any crown)
        g.cyl(1.95, 1.95, 0.4, x, 19.55 + h, -5, G.ember, 8); // (below the stack's own top: lit only from above, near or far)
      }
      // the duct from the furnace house to the hall, on two trestles
      s.surf('iron');
      s.add(new CylinderGeometry(1.3, 1.3, 15.6, 8, 1, true), P.rust, -5.4, 23.8, -10.6, 0, 0, Math.PI / 2);
      s.add(new CylinderGeometry(1.3, 1.3, 3.4, 8, 1, true), P.rust, 2.4, 22.1, -10.6); // (and down through the hall's roof)
      s.ball(1.3, 2.4, 23.8, -10.6, P.rust, 1, 1, 1, 8); // (the elbow)
      for (const x of [-9, -3]) {
        s.box(0.4, 3.6, 0.4, x, 20.3, -11.6, P.iron);
        s.box(0.4, 3.6, 0.4, x, 20.3, -9.6, P.iron);
        s.box(0.5, 0.4, 3, x, 22.3, -10.6, P.iron);
      }
      // THE WORK SEEN FROM OUTSIDE (the hall was a lit box with doors; nothing said what was done in it). The hall's walls in
      // bays: girts between the pilasters, and a clerestory of lit windows high along both sides, each with its mullions,
      // the fires inside showing through. Out in front: a power hammer at work, its frame, its steam cylinder, the ram over
      // the anvil and a billet glowing on it, the steam main back to the hall; a quench tank; a rack of bars cooling. Round
      // the furnace house's far side, the coal comes in: a bunker on its legs and a belt up to the furnace house's top in its
      // gantry, on trestles.
      for (let x = -4; x <= 28; x += 8)
        for (const k of [-1, 1]) {
          for (const y of [6.2, 13.7]) {
            if (k > 0 && y < 12) continue; // (the doors)
            s.box(7.0, 0.3, 0.24, x, y, k * 13.12, P.rust);
          }
          g.box(6.2, 1.7, 0.06, x, 14.6, k * 13.04, G.ember);
          for (const d of [-1.55, 0, 1.55]) s.box(0.14, 1.8, 0.1, x + d, 14.55, k * 13.08, P.char);
          s.box(6.6, 0.18, 0.3, x, 16.35, k * 13.15, P.iron); // (the sill over it)
        }
      // the power hammer, by the fourth door
      {
        const X = 22,
          Z = 21.5;
        s.surf('masonry');
        s.box(5.4, 1.0, 4.4, X, -0.4, Z, P.dbasalt); // (its foundation)
        s.surf('iron');
        s.box(1.8, 1.1, 1.4, X, 0.6, Z, P.iron); // (the anvil block)
        s.box(1.4, 0.35, 1.0, X, 1.7, Z, P.char); // (the die)
        g.box(1.3, 0.28, 0.42, X + 0.2, 2.05, Z, G.hot); // (the billet on it)
        for (const k of [-1, 1]) {
          s.box(0.7, 8.0, 1.2, X + k * 2.1, 0.6, Z, P.rust); // (the frame's uprights)
          s.box(0.9, 8.0, 0.16, X + k * 2.1, 0.6, Z + 0.68, P.iron); // (their flanges)
          s.box(0.9, 8.0, 0.16, X + k * 2.1, 0.6, Z - 0.68, P.iron);
          s.box(1.1, 0.6, 1.8, X + k * 2.1, 0.6, Z, P.iron); // (their feet)
        }
        s.box(5.2, 1.2, 1.5, X, 8.6, Z, P.rust); // (the crosshead)
        s.cyl(0.95, 0.95, 2.6, X, 9.8, Z, P.iron, 10); // (the steam cylinder)
        for (const y of [10.0, 12.1]) s.cyl(1.08, 1.08, 0.2, X, y, Z, P.brass, 10);
        s.cyl(0.16, 0.16, 5.2, X, 4.2, Z, P.brass, 6); // (the piston rod)
        s.box(1.3, 1.6, 1.0, X, 3.3, Z, P.iron); // (the ram, raised)
        s.box(1.1, 0.25, 0.9, X, 3.1, Z, P.char); // (its die)
        for (const k of [-1, 1]) s.box(0.2, 5.3, 0.3, X + k * 0.75, 3.4, Z, P.iron); // (the ram's guides)
        rod(s, P.rust, [X, 11.4, Z - 0.9], [X, 11.4, 13.6], 0.4); // (the steam main, back to the hall, into the door's lintel)
        s.cyl(0.32, 0.32, 0.6, X, 11.1, Z - 1.5, P.brass, 6); // (its valve)
        rod(s, P.iron, [X + 1.0, 9.0, Z - 0.5], [X + 2.6, 5.0, Z - 1.6], 0.12); // (the valve lever, down to where the smith works it)
        // (the quench tank and the rack of bars cooling)
        s.box(3.2, 1.3, 2.0, X - 6.5, 0, Z + 0.5, P.iron);
        s.box(2.9, 0.06, 1.7, X - 6.5, 1.22, Z + 0.5, P.obsidian); // (the water)
        for (const k of [-1, 1]) s.box(0.2, 1.6, 2.6, X + 5.2 + k * 1.3, 0, Z, P.iron);
        for (let i = 0; i < 5; i++) g.box(3.0, 0.18, 0.18, X + 5.2, 1.0 + (i % 2) * 0.32, Z - 1.0 + i * 0.5, G.red);
      }
      // the coal: a bunker on four legs, and the belt from under it up to the furnace house's top, in its gantry
      {
        const B = [-58, 0, 1],
          T = [-35.5, 30.5, 1];
        s.cyl(4.2, 1.2, 4.2, B[0], 8.0, B[2], P.rust, 8); // (the hopper)
        s.cyl(4.2, 4.2, 3.2, B[0], 12.2, B[2], P.rust, 8);
        s.cyl(4.4, 4.4, 0.3, B[0], 15.4, B[2], P.iron, 8);
        for (const [dx, dz] of [
          [-2.8, -2.8],
          [2.8, -2.8],
          [-2.8, 2.8],
          [2.8, 2.8],
        ]) {
          s.box(0.45, 13.4, 0.45, B[0] + dx, 0, B[2] + dz, P.iron);
          s.surf('masonry')
            .box(1.0, 0.4, 1.0, B[0] + dx, 0, B[2] + dz, P.dbasalt)
            .surf('iron');
        }
        rod(s, P.iron, [B[0] - 2.8, 1, B[2] - 2.8], [B[0] + 2.8, 7, B[2] - 2.8], 0.16);
        rod(s, P.iron, [B[0] - 2.8, 1, B[2] + 2.8], [B[0] + 2.8, 7, B[2] + 2.8], 0.16);
        // the gantry: from beside the hopper's foot (its chute) to the top of the furnace house, two trusses and a roof
        const A = [B[0] + 1.5, 7.2, B[2]],
          d = [T[0] - A[0], T[1] - A[1]],
          L = Math.hypot(d[0], d[1]),
          at = (t, dy = 0) => [A[0] + d[0] * t, A[1] + d[1] * t + dy];
        for (const k of [-1, 1]) {
          const z = B[2] + k * 1.3;
          rod(s, P.rust, [...at(0), z], [...at(1), z], 0.3);
          rod(s, P.rust, [...at(0, 2.2), z], [...at(1, 2.2), z], 0.26);
          for (let i = 0; i <= 8; i++) {
            const t0 = i / 8,
              t1 = Math.min(1, (i + 1) / 8);
            rod(s, P.iron, [...at(t0), z], [...at(t0, 2.2), z], 0.14);
            if (i < 8) rod(s, P.iron, [...at(t0), z], [...at(t1, 2.2), z], 0.12);
          }
        }
        const ang = Math.atan2(d[1], d[0]);
        s.add(new BoxGeometry(L, 0.14, 2.8), P.iron, (A[0] + T[0]) / 2, (A[1] + T[1]) / 2 + 2.45, B[2], 0, 0, ang); // (its roof)
        s.add(new BoxGeometry(L, 0.2, 1.6), P.char, (A[0] + T[0]) / 2, (A[1] + T[1]) / 2 + 0.3, B[2], 0, 0, ang); // (the belt and its coal)
        rod(s, P.rust, [B[0] + 0.6, 7.6, B[2]], [A[0], A[1] + 0.3, B[2]], 0.9); // (the chute from the hopper onto the belt)
        // (two trestles under it)
        for (const t of [0.33, 0.66]) {
          const [x, y] = at(t);
          for (const k of [-1, 1]) s.box(0.45, y, 0.45, x, 0, B[2] + k * 1.5, P.iron);
          s.box(0.5, 0.4, 3.4, x, y - 0.4, B[2], P.iron);
          rod(s, P.iron, [x, 0.4, B[2] - 1.5], [x, y - 0.5, B[2] + 1.5], 0.14);
        }
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // (`far`: the furnace from the same numbers, at the same heights: every hoop on the stack and the stoves, the gallery deck,
  //  the crown and its lip, the bustle pipe and the tuyeres down from it, the stoves and their domes, the hoist's rails, its
  //  trestles and its skip, the downcomer, the dust catcher on its legs, the cast house with its roof, gables, ridge vent,
  //  mouth and lintel, its pilasters as dark strips on its walls. Left to the near one: the gallery's posts, rails and
  //  brackets, the nozzle boxes, the hoist's rungs and braces, the feet and braces of the dust catcher, the window frames,
  //  the runner. Drums are open where their ends are never seen. It was 164 triangles, a cone, three posts and a box: every
  //  hoop, the gallery, the bustle pipe and the domes went as it was swapped.)
  const smelter = (s, g, far) => {
    // A BLAST FURNACE. (It was a chimney with a lit lid beside a box with a lit door.) The stack in its hoops on a plinth, a
    // gallery with a rail round its top, a crown at the top with the fire coming out of the throat, the bustle pipe round its
    // waist on brackets and the tuyeres down from that, two hot-blast stoves beside it with their mains in, the skip hoist up
    // its back on trestles with a skip on the rails, the downcomer over to the dust catcher, and the cast house with its
    // roof, its gables, its lit windows, its mouth and the runner the iron comes out along.
    s.surf('iron'); // (all of it ironwork, its 'char' frames and roof too; its plinths are laid stone)
    s.surf('masonry');
    s.cyl(7.6, 7.9, 1.2, 0, 0, 0, P.dbasalt, 9);
    s.surf('iron');
    // (an open drum for the far one, as the hoops: its top is in the crown, its foot on the plinth)
    const drum = (r1, r2, h, x, y, z, col, seg, col2 = null) =>
      far
        ? s.add(new CylinderGeometry(r1, r2, h, seg, 1, true), col, x, y + h / 2, z, 0, 0, 0, 1, 1, 1, col2)
        : s.cyl(r1, r2, h, x, y, z, col, seg, 0, 0, col2);
    drum(5, 7, 46, 0, 0, 0, P.rust, 9, P.char);
    for (const y of [10, 17, 24, 31, 38]) drum(7.06 - (y * 2) / 46 + 0.25, 7.06 - (y * 2) / 46 + 0.25, 0.9, 0, y, 0, P.iron, 9);
    // the gallery at y 40: a deck, brackets under it, posts and a rail
    const rs = (y) => 7 - (y * 2) / 46;
    s.add(new CylinderGeometry(8.2, 8.2, 0.35, 12), P.iron, 0, 40.4, 0);
    for (let i = 0; i < 12; i++) {
      if (far) break;
      const a = (i / 12) * 6.283,
        c = Math.cos(a),
        sn = Math.sin(a);
      s.box(0.18, 1.3, 0.18, c * 8, 40.57, sn * 8, P.iron);
      if (i % 2 === 0) rod(s, P.iron, [c * rs(36.5), 36.5, sn * rs(36.5)], [c * 7.8, 40.25, sn * 7.8], 0.3);
    }
    if (!far) {
      s.add(new Geo().torus(8, 0.08, 0, 0, 0, P.iron, Math.PI / 2, 0, 6.283, 12).build(), [1, 1, 1], 0, 41.85, 0);
      s.add(new Geo().torus(8, 0.06, 0, 0, 0, P.iron, Math.PI / 2, 0, 6.283, 12).build(), [1, 1, 1], 0, 41.2, 0);
    }
    // (a ring round, `far`: three sides round its tube)
    const ring = (R, r, col, seg, y) =>
      far
        ? s.add(new TorusGeometry(R, r * 1.15, 3, seg), col, 0, y, 0, Math.PI / 2, 0, 0)
        : s.add(new Geo().torus(R, r, 0, 0, 0, col, Math.PI / 2, 0, 6.283, seg).build(), [1, 1, 1], 0, y, 0);
    // the crown: a closed collar, the fire standing on its top, and a lip round it
    s.cyl(5.9, 5, 2.4, 0, 45.8, 0, P.iron, 9);
    ring(5.9, 0.25, P.iron, 9, 48.2);
    g.cyl(5.5, 5.5, 0.08, 0, 48.2, 0, G.lava, 9);
    // (the fire on the crown is soft fire: not in the model, but lit by world/Shows.js (`FLAMES`, `flameSoft`) in the circuit's
    //  one draw of soft fire, `_fires`. Nine metres of flame drawn as a solid read from the road as "a smelter tower with an
    //  orange cone roof on its top", CIN-11)
    // the bustle pipe round the waist, on brackets, and the tuyeres down from it into the hearth
    if (far) s.add(new TorusGeometry(7.9, 0.75, 4, 12), P.rust, 0, 8, 0, Math.PI / 2, 0, 0);
    else ring(7.9, 0.75, P.rust, 12, 8);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.5,
        c = Math.cos(a),
        sn = Math.sin(a);
      rod(s, P.iron, [c * 7.9, 8, sn * 7.9], [c * 6.6, 3.4, sn * 6.6], 0.6);
      if (far) continue;
      s.cyl(0.5, 0.5, 0.5, c * 6.75, 3.0, sn * 6.75, P.brass, 6); // (the tuyere's nozzle box)
      g.box(0.3, 0.2, 0.3, c * 6.95, 3.15, sn * 6.95, G.hot, -a); // (its peep sight)
      rod(s, P.iron, [c * 7.55, 8.6, sn * 7.55], [c * rs(10.5), 10.5, sn * rs(10.5)], 0.3);
    }
    // two hot-blast stoves on the cast house's far side, each a tall drum with a dome, hoops, a plinth, and its main to the bustle pipe
    for (const z of [-11.5, 11.5]) {
      const x = -5.5;
      s.surf('masonry');
      s.cyl(3.6, 3.8, 1, x, 0, z, P.dbasalt, 9);
      s.surf('iron');
      drum(3, 3, 26, x, 1, z, P.rust, 9, P.char);
      s.add(new SphereGeometry(3, 9, far ? 3 : 4, 0, Math.PI * 2, 0, Math.PI / 2), P.rust, x, 27, z);
      for (const y of [7, 14, 21]) drum(3.15, 3.15, 0.6, x, y, z, P.iron, 9);
      if (!far) s.cyl(0.4, 0.4, 2.2, x, 29.6, z, P.iron, 6); // (the vent on the dome)
      const k = Math.sign(z),
        ax = (x / Math.hypot(x, z)) * 7.9,
        az = (z / Math.hypot(x, z)) * 7.9;
      rod(s, P.rust, [x + 1.2, 8, z - k * 2.75], [ax, 8, az], 1.1);
    }
    // the skip hoist up its back, carried on two trestles
    for (const z of [-1.6, 1.6]) rod(s, P.iron, [-16, 0, z], [-5.2, 46, z], 0.45);
    if (!far) for (let i = 1; i < 9; i++) s.box(0.3, 0.3, 3.6, -16 + i * 1.2, i * 5.1, 0, P.iron);
    for (const y of [14, 28]) {
      const x = -16 + (10.8 * y) / 46;
      for (const z of [-1.9, 1.9]) rod(s, P.iron, [x - 3.2, 0, z * 1.6], [x, y, z], 0.4);
      s.box(0.35, 0.35, 4.2, x - 0.1, y - 0.5, 0, P.iron);
      if (!far) rod(s, P.iron, [x - 3.2 + 3.2 * 0.35, y * 0.35, -3], [x - 3.2 + 3.2 * 0.35, y * 0.35, 3], 0.3);
    }
    s.add(new BoxGeometry(2.6, 1.8, 2.8), P.char, -9.6, 27.6, 0, 0, 0, -0.23);
    s.add(new BoxGeometry(2.9, 0.3, 3.1), P.iron, -9.42, 28.45, 0, 0, 0, -0.23); // (the skip's rim)
    // the downcomer to the dust catcher, which stands on four legs with braces
    rod(s, P.rust, [2, 46, -3], [8.5, 15, -10], 1.3);
    s.cyl(2.6, 2.6, 8.4, 8.5, 6.6, -10, P.rust, 9);
    s.cyl(1.4, 2.6, 1.2, 8.5, 15, -10, P.rust, 9);
    s.cyl(2.75, 2.75, 0.4, 8.5, 9.5, -10, P.iron, 9);
    s.add(new ConeGeometry(2.6, 4.2, 9), P.iron, 8.5, 4.5, -10, Math.PI, 0, 0);
    for (const [x, z] of [
      [6.6, -8.1],
      [10.4, -8.1],
      [6.6, -11.9],
      [10.4, -11.9],
    ]) {
      s.box(0.35, 6.8, 0.35, x, 0, z, P.iron);
      if (far) continue;
      s.surf('masonry');
      s.box(0.9, 0.2, 0.9, x, 0, z, P.dbasalt);
      s.surf('iron');
    }
    if (!far) {
      rod(s, P.iron, [6.6, 0.4, -8.1], [10.4, 6.4, -8.1], 0.18);
      rod(s, P.iron, [6.6, 0.4, -11.9], [10.4, 6.4, -11.9], 0.18);
    }
    // the cast house: walls with a plinth and pilasters, its roof on two gables with a vent along the ridge, a row of lit
    // windows high up, the mouth with its lintel, and the runner
    s.box(14, 8, 12, 9, 0, 0, P.iron);
    s.surf('masonry');
    s.box(14.4, 0.7, 12.4, 9, 0, 0, P.dbasalt);
    s.surf('iron');
    for (const x of [2.2, 5.6, 12.4, 15.8])
      for (const z of [-6.1, 6.1])
        if (far)
          s.add(new PlaneGeometry(0.5, 8), P.char, x, 4, z + Math.sign(z) * 0.04, 0, z > 0 ? 0 : Math.PI, 0); // (a dark strip on the wall's face)
        else s.box(0.5, 8, 0.4, x, 0, z, P.char);
    for (const k of [-1, 1]) s.add(new BoxGeometry(15, 0.4, 7.2), P.char, 9, 9.6, k * 3.1, k * 0.5, 0, 0);
    for (const x of [1.9, 16.1]) s.add(new ConeGeometry(6.2, 3.4, 4), P.iron, x, 9.7, 0, 0, 0, 0, 0.03, 1, 1);
    s.box(9, 1.1, 1.6, 9, 11.0, 0, P.char);
    s.box(9.6, 0.3, 2.2, 9, 12.1, 0, P.iron);
    for (const x of [3.6, 14.4])
      for (const z of [-6.06, 6.06]) {
        if (far) continue;
        // (r15: framed window and its lit panes as decals on the casting house's wall, 4 triangles for 24)
        const n = [0, 0, Math.sign(z)];
        s.decal('window', 2.2, 1.6, x, 6.2, Math.sign(z) * 6.0, { n, col: P.char });
        g.decal('windowlit', 2.2, 1.6, x, 6.2, Math.sign(z) * 6.0, { n, col: G.ember, lift: 0.03, window: false });
      }
    s.box(6.2, 5, 0.6, 9, 0, 5.9, P.char);
    s.surf('masonry');
    s.box(7, 0.8, 0.9, 9, 5, 6, P.dbasalt);
    s.surf('iron');
    g.box(5, 4, 0.06, 9, 0.6, 6.22, G.hot);
    // THE RUNNER AND THE LADLE CAR. (The iron ran out along the ground and stopped; the cranes stood about the yard lifting
    // nothing.) The tap is high in the mouth: the runner is a trough on a causeway of laid stone from the mouth out to a spout,
    // and the iron falls from the spout into a ladle on a car on its rails across the end. A crane (`_cranesSteps`) stands
    // beyond, its hook over the car's ladle.
    s.surf('masonry');
    s.box(2.8, 3.9, 7.8, 9, 0, 9.8, P.dbasalt);
    s.box(3.2, 0.4, 8.0, 9, 0, 9.8, P.basalt); // (its footing course)
    s.surf('iron');
    for (const k of [-1, 1]) s.box(0.35, 0.5, 7.8, 9 + k * 0.85, 3.9, 9.8, P.rust); // (the trough's walls)
    g.box(1.3, 0.12, 8.0, 9, 3.92, 9.9, G.lava); // (the iron in it)
    s.add(new BoxGeometry(1.9, 0.3, 1.6), P.iron, 9, 3.98, 14.3, 0.12, 0, 0); // (the spout, tipped down, out over the ladle)
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.2, 0.45, 1.6), P.iron, 9 + k * 0.85, 4.18, 14.3, 0.12, 0, 0);
    // (the iron falling into it, white-hot, as soft fire: `flameSpots('smelter')` below)
    // the rails across the end, on sleepers, and the car on them with its ladle
    for (const z of [SMELTER_CAR - 0.8, SMELTER_CAR + 0.8]) s.box(17, 0.18, 0.16, 9, 0.12, z, P.iron);
    if (!far) for (let x = 1.4; x < 17; x += 1.4) s.box(0.35, 0.14, 2.4, x, 0, SMELTER_CAR, P.char);
    s.box(4.2, 0.55, 2.4, 9, 0.75, SMELTER_CAR, P.iron); // (the car's frame)
    for (const x of [7.6, 10.4])
      for (const z of [SMELTER_CAR - 0.8, SMELTER_CAR + 0.8]) s.cyl(0.42, 0.42, 0.26, x, 0.72, z, P.char, far ? 5 : 8, Math.PI / 2, 0);
    for (const k of [-1, 1]) s.box(0.5, 0.9, 0.6, 9 + k * 1.9, 1.3, SMELTER_CAR, P.rust); // (the trunnion blocks)
    s.cyl(1.75, 1.4, 2.4, 9, 1.25, SMELTER_CAR, P.rust, far ? 6 : 10, 0, 0, P.char);
    for (const y of [1.9, 2.9]) s.cyl(1.55 + (y - 1.25) * 0.146, 1.55 + (y - 1.25) * 0.146, 0.22, 9, y, SMELTER_CAR, P.iron, far ? 6 : 10);
    for (const k of [-1, 1]) s.cyl(0.3, 0.3, 0.5, 9 + k * 1.75, 2.2, SMELTER_CAR, P.brass, 6, 0, Math.PI / 2);
    // (r17: the iron in the ladle stood at 3.55, under the ladle's own dark lid at 3.65: the car carried a black drum. It is above it now)
    g.cyl(1.6, 1.6, 0.04, 9, 3.665, SMELTER_CAR, G.lava, far ? 6 : 10);
    s.surf(null);
  };
  // (r17: the pour was 0.62 long and its tip hung short of the iron in the ladle, a white tooth under the spout: it reaches in now)
  flameSpots('smelter', [{ p: [9, 3.9, 15.0], h: 0.95, r: 0.17, kind: 'furnace', dir: 'down', bright: 1.3 }]);
  def('smelter', (s, g) => smelter(s, g, false), { cast: true, glowAnim: 'flicker', far: (s) => smelter(s, new Geo(), true) });
  def(
    'crane',
    (s, g) => {
      // A LADLE CRANE. (It was a post, a beam and a pot on a stick.) A braced iron mast on a stepped block of basalt with its
      // feet bolted down, a cab under the jib with its windows lit, a jib that is two chords laced together with a walkway
      // and a lamp at its tip, the stay from the masthead to its tip and the back stay to a counterweight of stacked plates,
      // a trolley on the chords, and the ladle on its ropes: a hook block, a bail, a pot with a rim, trunnions and a lip, and
      // the metal in it, which swings (`dangle`; everything that swings is within 3 m of the line down from the trolley).
      s.surf('masonry'); // (a block of cut basalt, laid)
      s.box(7, 5, 7, 0, 0, 0, P.dbasalt);
      s.box(5, 0.6, 5, 0, 5, 0, P.basalt);
      s.surf('iron'); // (everything on it is ironwork: its ropes and frames were 'char', and came out as planks)
      for (const [x, z] of [
        [-1.1, -1.1],
        [1.1, -1.1],
        [-1.1, 1.1],
        [1.1, 1.1],
      ]) {
        s.box(0.5, 43, 0.5, x, 5, z, P.iron);
        s.box(1.1, 0.3, 1.1, x * 1.2, 5.6, z * 1.2, P.iron); // (the foot plate)
        for (const k of [-1, 1]) s.box(0.22, 0.3, 0.22, x * 1.2 + k * 0.38, 5.9, z * 1.2 + k * 0.38, P.brass); // (its bolts)
      }
      for (let i = 0; i < 7; i++) {
        const y0 = 5 + i * 6.14,
          k = i % 2 ? 1 : -1;
        rod(s, P.iron, [-k * 1.1, y0, 1.1], [k * 1.1, y0 + 6.14, 1.1], 0.26);
        rod(s, P.iron, [1.1, y0, -k * 1.1], [1.1, y0 + 6.14, k * 1.1], 0.26);
        rod(s, P.iron, [k * 1.1, y0, -1.1], [-k * 1.1, y0 + 6.14, -1.1], 0.26);
        rod(s, P.iron, [-1.1, y0, k * 1.1], [-1.1, y0 + 6.14, -k * 1.1], 0.26);
        s.box(2.7, 0.22, 2.7, 0, y0 + 6.03, 0, P.iron); // (a frame at each panel point)
      }
      s.box(3.4, 1, 3.4, 0, 47.6, 0, P.iron);
      s.cyl(2.1, 2.1, 0.5, 0, 47.1, 0, P.brass, 10); // (the slewing ring)
      // the cab, hung on the mast's +x face under the jib, with a bracket under it and windows round its front
      s.box(3, 2.8, 3.2, 2.85, 38.6, 1.0, P.rust);
      s.box(3.3, 0.3, 3.5, 2.85, 41.4, 1.0, P.char);
      rod(s, P.iron, [1.35, 35.6, 0], [3.9, 38.6, 1.0], 0.3);
      rod(s, P.iron, [1.35, 35.6, 2], [3.9, 38.6, 2.2], 0.3);
      // (r17: the windows are decals on the cab's faces, frame, mullions and transom with the lit panes over them: 8 triangles
      //  for the 72 of two glowing slabs, three mullion boxes and a sill box)
      for (const [w, x, z, n] of [
        [2.6, 2.85, 2.6, [0, 0, 1]],
        [2.4, 4.35, 1.0, [1, 0, 0]],
      ]) {
        s.decal('window', w, 1.1, x, 40.45, z, { n, col: P.char });
        g.decal('windowlit', w, 1.1, x, 40.45, z, { n, col: G.hot, lift: 0.03, window: false });
      }
      // the jib: from z = -6 back of the mast to z = 34, dropping as it goes
      const jy = (z) => 43.7 - z * 0.12;
      for (const x of [-0.8, 0.8]) {
        rod(s, P.rust, [x, jy(-6) + 1, -6], [x, jy(34) + 1, 34], 0.5);
        rod(s, P.rust, [x, jy(-6) - 1.2, -6], [x, jy(34) - 0.2, 34], 0.4);
        for (let i = 0; i < 8; i++) {
          const z0 = -6 + i * 5,
            z1 = z0 + 5,
            t0 = i / 8;
          rod(s, P.rust, [x, jy(z0) - 1.2 + t0, z0], [x, jy(z1) + 1, z1], 0.22);
        }
        rod(s, P.iron, [x * 1.9, jy(-6) + 2.3, -6], [x * 1.9, jy(28) + 2.3, 28], 0.1); // (the walkway's hand rail)
        for (let z = -6; z <= 28; z += 6.8) rod(s, P.iron, [x * 1.9, jy(z) + 1.2, z], [x * 1.9, jy(z) + 2.35, z], 0.1);
      }
      for (let i = 0; i <= 8; i++) s.box(1.9, 0.25, 0.25, 0, jy(-6 + i * 5) + 0.9, -6 + i * 5, P.rust);
      s.add(new BoxGeometry(3.2, 0.12, 34), P.iron, 0, jy(11) + 1.28, 11, Math.atan(0.12), 0, 0); // (the walkway, grating on the top chords)
      rod(s, P.char, [0, 52, 0], [0, jy(33) + 1.2, 33], 0.2);
      rod(s, P.iron, [0, 48, 0], [0, 52.2, 0], 0.5);
      s.box(1, 0.6, 1, 0, 52.1, 0, P.iron);
      rod(s, P.char, [0, 52, 0], [0, jy(-6) + 1.2, -6], 0.2);
      // the jib's tip: a sheave and a red lamp
      s.cyl(0.9, 0.9, 0.5, 0, jy(34) + 0.4, 34.3, P.iron, 8, 0, Math.PI / 2);
      s.cyl(0.25, 0.3, 0.6, 0, jy(34) + 1.2, 34, P.char, 6);
      g.ball(0.26, 0, jy(34) + 2.0, 34, G.red, 1, 1, 1, 6);
      // the counterweight: three plates hung on the jib's back end
      for (let i = 0; i < 3; i++) s.box(3 - (i % 2) * 0.3, 1.25, 3 - (i % 2) * 0.3, 0, jy(-6) - 4.6 + i * 1.33, -6, i % 2 ? P.basalt : P.dbasalt);
      // (r17: hazard bands painted round the top and bottom plates, the yard's figures on the middle one, both faces: decals)
      for (const k of [-1, 1]) {
        const n = [0, 0, k];
        for (const i of [0, 2]) s.decal('hazard', 2.8, 0.7, 0, jy(-6) - 4.6 + i * 1.33 + 0.625, -6 + k * 1.5, { n, rep: [4, 1], col: 0xc89a22 });
        s.decal('stencil4', 2.2, 0.55, 0, jy(-6) - 4.6 + 1.33 + 0.625, -6 + k * 1.35, { n, col: 0xb8ab90 });
      }
      // THE HOIST WINCH, on the jib's back end over the mast (so the crane is seen to be worked, not a frame with a pot on it):
      // a deck on the top chords, the drum between its two cheeks with the rope wound on it, the motor beside it in a
      // ribbed housing with a band of amber ports along it, a brake drum, and the rope off the drum along the jib, over a
      // guide sheave at the mast, to the trolley.
      {
        const y0 = jy(-3) + 1.42;
        s.add(new BoxGeometry(3.4, 0.16, 5.6), P.iron, 0, y0, -3.2, Math.atan(0.12), 0, 0); // (the winch deck)
        for (const x of [-1.1, 0.6]) s.box(0.16, 1.6, 1.6, x, y0, -3.6, P.rust); // (the drum's cheeks)
        s.cyl(0.55, 0.55, 1.5, -0.25, y0 + 0.95, -3.6, P.iron, 10, 0, Math.PI / 2); // (the drum)
        for (let i = 0; i < 5; i++) s.cyl(0.6, 0.6, 0.12, -0.85 + i * 0.3, y0 + 0.95, -3.6, P.char, 10, 0, Math.PI / 2); // (the rope wound on it)
        s.cyl(0.62, 0.62, 0.3, 0.83, y0 + 0.95, -3.6, P.brass, 10, 0, Math.PI / 2); // (the brake drum)
        s.box(1.2, 1.3, 2.2, 0.8, y0, -6.0, P.rust); // (the motor's housing)
        s.decal('louvre', 1.0, 1.0, 0.8, y0 + 0.62, -4.9, { col: P.rust }); // (its cooling louvre: r17, a decal for five rib boxes)
        s.box(1.26, 0.3, 2.26, 0.8, y0 + 1.3, -6.0, P.iron); // (its lid)
        for (const k of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.05, 0.16, 0.26, 0.8 + k * 0.62, y0 + 0.82, -6.7 + i * 0.6, G.ember); // (the ports)
        rod(s, P.char, [-0.25, y0 + 1.5, -3.6], [0, jy(0) + 1.62, 0], 0.07); // (the rope off the drum)
        s.cyl(0.32, 0.32, 0.24, 0, jy(0) + 1.3, 0, P.brass, 8, 0, Math.PI / 2); // (the guide sheave)
        s.cyl(0.08, 0.08, 1.6, 0, jy(0) + 1.3, 0, P.iron, 6, 0, Math.PI / 2); // (on its axle, across the chords)
        rod(s, P.char, [0, jy(0) + 1.0, 0.3], [0, 40.6, 29.6], 0.07); // (and on to the trolley)
      }
      // running lights under the jib, amber, one every ten metres
      for (const z of [4, 14, 24]) {
        s.box(1.8, 0.12, 0.12, 0, jy(z) - 1.36, z, P.iron);
        s.box(0.3, 0.3, 0.3, 0, jy(z) - 1.6, z, P.iron);
        g.box(0.2, 0.18, 0.2, 0, jy(z) - 1.77, z, G.ember);
      }
      // a ladder up inside the mast to the cab: two rails and a rung every 0.9 m, on the mast's -z side
      for (const x of [-0.35, 0.35]) s.box(0.08, 33.4, 0.08, x, 5.6, -0.85, P.iron);
      for (let y = 6.2; y < 38.6; y += 0.9) s.box(0.7, 0.05, 0.05, 0, y, -0.85, P.iron);
      // the cab's door and the landing in front of it, on the mast's +z side
      s.box(1.6, 0.12, 1.4, 2.85, 38.45, 3.2, P.iron);
      for (const x of [2.1, 3.6]) s.box(0.06, 1.0, 0.06, x, 38.57, 3.85, P.iron);
      s.box(1.6, 0.06, 0.06, 2.85, 39.52, 3.85, P.iron);
      // the trolley on the lower chords, its wheels, and the ropes down to the hook block (what swings is below 39)
      s.box(2.3, 0.5, 2.4, 0, 39.95, 30, P.iron);
      for (const x of [-0.8, 0.8]) for (const z of [29.1, 30.9]) s.cyl(0.32, 0.32, 0.2, x * 1.25, 40.2, z, P.char, 6, 0, Math.PI / 2);
      s.held(() => {
        for (const x of [-0.5, 0.5]) rod(s, P.char, [x, 39.95, 30], [x, 27.6, 30], 0.12); // (r16: kept in the far version: the load hangs from them)
      });
      s.box(1.6, 1.7, 1, 0, 25.9, 30, P.iron);
      s.cyl(0.6, 0.6, 1.1, 0, 26.75, 30, P.brass, 8, 0, Math.PI / 2); // (the sheave in the block)
      s.add(new Geo().torus(0.55, 0.16, 0, 0, 0, P.char, 0, 0, Math.PI * 1.5, 8).build(), [1, 1, 1], 0, 25.2, 30, 0, 0, 0); // the hook
      // the bail: a bar under the hook and an arm down each side to the trunnions
      s.box(5.5, 0.5, 0.6, 0, 24.3, 30, P.iron);
      for (const k of [-1, 1]) {
        s.held(() => s.box(0.3, 6.1, 0.5, k * 2.55, 18.4, 30, P.iron)); // (the bail's arm: kept far, the pot hangs from it)
        s.cyl(0.32, 0.32, 0.7, k * 2.35, 18.9, 30, P.brass, 8, 0, Math.PI / 2);
      }
      // the pot, closed, its rim, its lip, and the melt standing on its top
      s.cyl(2.2, 1.6, 5, 0, 15, 30, P.iron, 10);
      for (const y of [16.6, 18.2]) s.cyl(1.66 + (y - 15) * 0.12, 1.66 + (y - 15) * 0.12, 0.3, 0, y, 30, P.rust, 10);
      s.add(new Geo().torus(2.2, 0.2, 0, 0, 0, P.rust, Math.PI / 2, 0, 6.283, 10).build(), [1, 1, 1], 0, 20, 30);
      s.add(new BoxGeometry(1, 0.3, 1), P.iron, 0, 19.95, 32.1, 0.35, 0, 0);
      g.cyl(2.05, 2.05, 0.08, 0, 20.0, 30, G.hot, 10);
      g.cyl(1, 1, 0.04, 0.4, 20.08, 30.3, G.white, 7);
      s.surf(null);
    },
    // (the load swings from 39 m: from 40.9 the jib's own lower chord and lacing, which pass at 39.4 to 40.4 over the trolley,
    //  fell inside the swinging region and a piece of the jib swung with the ladle)
    { cast: true, anim: 'dangle:39_0_30', glowAnim: 'throb' },
  );
  // ── the dead dragon ──
  def(
    'ribs',
    (s) => {
      // ONE RIB OF THE DEAD THING, and the bone of its spine it hangs from, arching round the pipe of the road (origin on the
      // pipe's axis, the road running along z). (It was two lengths of a smooth ring, one of them under the ground, and a ball
      // with a cone on it.) The rib is one bone: thick and flat where its head meets the spine, tapering and rounding as it
      // sweeps down round the far side and into the ground; the vertebra on top is a spool of bone along the spine with flared
      // ends, a tall raked blade over it, a knob out to the rib's head, and the stubs that met its neighbours.
      const pts = arcPts(0, -4, 21, Math.PI * 0.43, Math.PI * 1.56, 14),
        rad = pts.map((_, i) => {
          const t = i / 14;
          return 2.2 - 1.55 * t + 0.35 * Math.sin(t * 9) * (1 - t) * 0.3; // (r15: tapering to a blunt end in the ash)
        });
      s.add(bone(pts, rad, 6, 0.62), P.bone, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.dbone); // (r14: graded, sooted toward the ash it goes into)
      // the head of the rib, a knob where it meets the spine
      s.ball(2.4, pts[0][0] + 0.6, pts[0][1] + 0.4, 0, P.dbone, 1, 0.9, 1.15, 7, P.bone);
      // the vertebra: a spool along z with flared rims
      // (r15: long enough to meet the next one's, a thin dark disc between: the vertebrae are one spine down the pipe, not a row
      //  of loose spools; waisted, as a vertebra's body is)
      //  of loose spools 22 m apart. Two vertebrae a rib: its own, and the one between it and the next rib, which carries no rib;
      //  waisted, as a vertebra's body is)
      for (const vz of [0, 11]) {
        s.add(new CylinderGeometry(2.6, 2.6, 9.6, 8, 2, true), P.dbone, 0, 18.6, vz, Math.PI / 2, 0, 0, 0.88, 1, 0.88, P.bone);
        for (const z of [-4.6, 4.6]) s.add(new CylinderGeometry(3.3, 3.0, 1.0, 8), P.bone, 0, 18.6, vz + z, Math.PI / 2, 0, 0);
        s.add(new CylinderGeometry(3.0, 3.0, 0.5, 8), P.char, 0, 18.6, vz + 5.5, Math.PI / 2, 0, 0); // the disc to the next
        // (r16, the review of round 15: "machined spools". A vertebra is a drum with a CANAL over it for the cord, an arch of bone
        //  round the canal, the spine standing off the arch, and two WINGS out to the sides, and none of it even: the wings droop
        //  and are not a pair, the drum is knobbed where the muscles held)
        const vr = vz ? 0.9 : 1.08; // (no two alike)
        for (const z of [-4.75, 4.75]) {
          s.add(new CircleGeometry(1.05 * vr, 8), P.char, 0, 21.9, vz + z, 0, z > 0 ? 0 : Math.PI, 0); // the canal, dark
          s.add(new TorusGeometry(1.3 * vr, 0.5, 5, 8, Math.PI), P.bone, 0, 21.7, vz + z * 0.97, 0, 0, 0, 1.15, 1, 1); // its arch
        }
        s.add(new CylinderGeometry(1.75 * vr, 1.75 * vr, 9.2, 8, 1, true), P.dbone, 0, 21.7, vz, Math.PI / 2, 0, 0, 1.0, 0.75, 1.0, P.bone); // the arch's roof along the canal
        for (const k of [-1, 1])
          s.add(
            bone(
              [
                [k * 2.3, 19.2, vz + 0.4],
                [k * (5.0 + (vz ? 0.4 : -0.3)), 18.0 - (k > 0 ? 0.3 : 0), vz - 0.4],
                [k * (6.6 + (vz ? 0.6 : 0)), 16.7 - (k > 0 ? 0.6 : 0.1), vz - 1.3],
              ],
              [1.15, 0.8, 0.4],
              6,
              0.55,
              [0, 0, 1],
            ),
            P.bone,
          );
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + vz * 0.3 + 0.4;
          s.rock(0.55 + (i % 2) * 0.25, Math.cos(a) * 2.35, 18.6 + Math.sin(a) * 2.35, vz + (i - 1.5) * 2.1, P.bone, 1.2, 0.8, 1.6, i * 7 + vz + 3, 0, 0.35);
        }
        if (vz)
          s.add(
            bone(
              [
                [0, 20, vz + 0.6],
                [0, 23.5, vz - 0.6],
                [0, 27, vz - 2.4],
              ],
              [1.7, 1.2, 0.3],
              6,
              0.4,
              [0, 0, 1],
            ),
            P.bone,
          );
      }
      // the blade over it, raked back along the spine and thinning to its tip, and the stubs that met its neighbours
      s.add(
        bone(
          [
            [0, 20, 0.6],
            [0, 24, -0.6],
            [0, 28, -2.4],
            [0, 31, -4.6],
          ],
          [1.9, 1.5, 0.9, 0.25],
          6,
          0.4,
          [0, 0, 1],
        ),
        P.bone,
      );
      for (const z of [-1, 1])
        s.add(
          bone(
            [
              [0, 20.6, z * 3.6],
              [0, 21.4, z * 7.2],
            ],
            [0.9, 0.55],
            5,
            1,
            [1, 0, 0],
          ),
          P.dbone,
        );
      // the knob out to the rib's head
      s.add(
        bone(
          [
            [0, 18.8, 0],
            [pts[0][0] + 0.4, pts[0][1] + 0.6, 0],
          ],
          [1.5, 1.2],
          6,
          1,
          [0, 0, 1],
        ),
        P.dbone,
      );
    },
    { cast: true },
  );
  def(
    'skull',
    (s, g) => {
      // THE SKULL OF THE THING THAT DIED HERE, lying where it fell, its jaw sunk in the ground (+z: the way its snout points). (It
      // was three balls, two cones for horns and a row of small cones.) The brain case with a crest along it and the brows heavy
      // over the sockets, the fire still far back in them; a long snout narrowing to the nostrils with a ridge down it, the
      // upper teeth along its edge, fangs at the front; the arches of the cheeks back to the hinge; the lower jaw, two blades of
      // bone meeting at the chin, dropped a little open, its teeth turned up; and the horns sweeping back and down.
      s.surf('plaster'); // (bone)
      // r15 ("still stylised: make it read as weathered bone of a great beast: sutures, eye sockets with depth, teeth seated in
      // sockets"). THE BRAIN CASE is no longer a smooth ball: the same size and place, its surface uneven as old bone is, a
      // sagittal crest grown out of it along the top (it was a loose ball laid on it), hollow at the temples behind the eyes,
      // pitted and stained, darker toward the ash it lies in; the EYE SOCKETS are holes in it now: a deep bowl going into the
      // skull, dark at the back, with the fire far down in it, and a rim of bone round each; the SUTURES where its plates grew
      // together wander across the crown (decals); the TEETH stand in a ridge of bone along each jaw, each in its own socket.
      const CC = [0, 14, -8],
        CR = [15, 11.7, 17.25],
        // (a point of the case's surface in the direction of p from its middle, and the way it faces there)
        onCase = (p) => {
          const v = [(p[0] - CC[0]) / CR[0], (p[1] - CC[1]) / CR[1], (p[2] - CC[2]) / CR[2]],
            l = Math.hypot(...v),
            q = [CC[0] + (p[0] - CC[0]) / l, CC[1] + (p[1] - CC[1]) / l, CC[2] + (p[2] - CC[2]) / l],
            n = [(q[0] - CC[0]) / CR[0] ** 2, (q[1] - CC[1]) / CR[1] ** 2, (q[2] - CC[2]) / CR[2] ** 2],
            m = Math.hypot(...n);
          return [q, n.map((c) => c / m)];
        },
        SOCK = [-1, 1].map((k) => onCase([k * 7.8, 15, 4.9])),
        HOLE = 3.0;
      // (r16, the review of round 15: "a plain egg from behind and from below". THE BACK OF THE CASE: a nuchal crest arching across
      //  it where the neck's muscles held, the hole the spine came in by with its rim, the two knuckles either side of it that sat
      //  on the neck, a knob behind each ear, and the temporal lines down the sides; UNDERNEATH, the hinge's sockets and the
      //  palate's ridges between the cheeks, where a driver below the road's edge looks up at it)
      {
        const put = (p, push = 0) => {
          const [q, n] = onCase(p);
          return [q[0] + n[0] * push, q[1] + n[1] * push, q[2] + n[2] * push];
        };
        // the nuchal crest: a ridge of bone over the back, from one side to the other
        const crest = [];
        for (let i = 0; i <= 8; i++) {
          const a = -1.25 + (i / 8) * 2.5;
          crest.push(put([CC[0] + Math.sin(a) * 15, CC[1] + Math.cos(a) * 9 - 2, CC[2] - 16], 0.2));
        }
        s.add(
          bone(
            crest,
            crest.map((_, i) => 1.1 - Math.abs(i - 4) * 0.12),
            6,
            0.6,
            [0, 0, -1],
          ),
          P.bone,
        );
        // the hole for the spine, low on the back, its rim, and the knuckles beside it
        const [fq, fn] = onCase([0, 5.5, -30]),
          fv = new Vector3(...fn),
          fh = new CircleGeometry(2.4, 12);
        fh.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), fv));
        s.add(fh, P.char, fq[0] + fn[0] * 0.08, fq[1] + fn[1] * 0.08, fq[2] + fn[2] * 0.08);
        const fr = new TorusGeometry(2.55, 0.5, 5, 12);
        fr.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), fv));
        s.add(fr, P.dbone, fq[0], fq[1], fq[2]);
        for (const k of [-1, 1]) {
          const c = put([k * 3.6, 3.6, -29], 0.3);
          s.rock(1.5, c[0], c[1], c[2], P.bone, 1.0, 0.85, 1.1, 41 + k, 1, 0.3);
          const m = put([k * 14, 8, -15], 0.4);
          s.rock(2.1, m[0], m[1], m[2], P.bone, 0.8, 1.2, 1.0, 45 + k, 1, 0.3); // (r17: one step rounder: from the road it was a cut gem)
          // the temporal line from the crest down the side to the cheek's root
          s.add(bone([put([k * 9.5, 22, -16], 0.1), put([k * 13.5, 16, -8], 0.1), put([k * 12, 12, 1], 0.1)], [0.55, 0.5, 0.35], 5, 0.5, [k, 0, 0]), P.dbone);
          // underneath: the hinge's socket and a ridge of the palate
          const h = put([k * 10, 3.4, -3], -0.2);
          s.rock(1.7, h[0], h[1], h[2], P.dbone, 1.2, 0.6, 1.4, 49 + k, 1, 0.3);
          s.add(bone([put([k * 4, 2.6, -14], 0.05), put([k * 5, 2.4, -4], 0.05), put([k * 4, 3.2, 4], 0.05)], [0.7, 0.6, 0.5], 5, 0.45, [0, -1, 0]), P.dbone);
        }
      }
      {
        const sph = new SphereGeometry(1, 44, 26),
          sp = sph.attributes.position,
          col = [];
        for (let k = 0; k < sp.count; k++) {
          const x = sp.getX(k),
            y = sp.getY(k),
            z = sp.getZ(k),
            n = fbm3(x * 2.4 + 3.1, y * 2.4, z * 2.4 + 1.7, 3),
            pit = fbm3(x * 9 + 7, y * 9, z * 9, 2),
            d = 1 + (n - 0.5) * 0.07 - Math.max(0, pit - 0.62) * 0.05;
          let X = x * CR[0] * d,
            Y = y * CR[1] * d,
            Z = z * CR[2] * d;
          Y += 2.4 * Math.exp(-(X * X) / 3.2) * Math.max(0, y) ** 2 * (Z < 6 ? 1 : 0.4); // the crest
          X *= 1 - 0.1 * Math.exp(-((Z + 1.5) ** 2) / 30 - (Y - 1) ** 2 / 22); // the temples
          sp.setXYZ(k, X + CC[0], Y + CC[1], Z + CC[2]);
          // (old bone: pale on the crown, stained in its pits and its low parts, sooted where it meets the ash)
          const c = (0.8 + 0.32 * n - Math.max(0, pit - 0.55) * 0.9) * (0.62 + 0.38 * Math.min(1, Math.max(0, (Y + 8) / 16)));
          col.push(c, c * 0.97, c * 0.92);
        }
        sph.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
        sph.computeVertexNormals();
        // (the holes for the eyes: every face whose middle is within HOLE of a socket's mouth is taken out)
        const flat = sph.toNonIndexed(),
          fp = flat.attributes.position,
          keep = [];
        for (let t = 0; t < fp.count; t += 3) {
          const mx = (fp.getX(t) + fp.getX(t + 1) + fp.getX(t + 2)) / 3,
            my = (fp.getY(t) + fp.getY(t + 1) + fp.getY(t + 2)) / 3,
            mz = (fp.getZ(t) + fp.getZ(t + 1) + fp.getZ(t + 2)) / 3;
          if (!SOCK.some(([q]) => Math.hypot(mx - q[0], my - q[1], mz - q[2]) < HOLE)) keep.push(t);
        }
        const out = new BufferGeometry();
        for (const name of ['position', 'normal', 'color']) {
          const A = flat.attributes[name],
            arr = new Float32Array(keep.length * 9);
          keep.forEach((t, j) => {
            for (let v = 0; v < 3; v++) for (let c = 0; c < 3; c++) arr[j * 9 + v * 3 + c] = A.array[(t + v) * 3 + c];
          });
          out.setAttribute(name, new BufferAttribute(arr, 3));
        }
        s.add(out, P.bone);
        flat.dispose();
        sph.dispose();
      }
      // the sutures: wandering seams across the crown where its plates met, one over the top and one down each side
      for (const [px, py, pz, w, ux, uz] of [
        [0, 30, -3.5, 4.4, 0, 1],
        [-5.5, 30, -2.6, 3.6, 0.3, 1],
        [5.5, 30, -2.6, 3.6, -0.3, 1],
        [0, 30, -12, 4.0, 1, 0.15],
        [-9.5, 20, -9, 3.4, 0, 1],
        [9.5, 20, -9, 3.4, 0, 1],
      ]) {
        const [q, n] = onCase([px, py, pz]);
        s.decal('crackglow', w, w * 0.32, q[0], q[1], q[2], { n, up: [ux, 0, uz], col: 0x3c2e24, lift: 0.04 });
      }
      for (const k of [-1, 1]) {
        s.add(new SphereGeometry(1, 8, 5), P.bone, k * 7.5, 19.2, 2.6, 0, k * 0.25, 0, 4.2, 2.4, 7); // a brow
        // the socket: a bowl going into the skull from the hole, dark at the back; a rim of bone round its mouth
        const [q, n] = SOCK[(k + 1) / 2],
          into = new Vector3(-n[0], -n[1], -n[2]),
          bowl = new SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
          bp = bowl.attributes.position,
          bc = [];
        bowl.scale(HOLE + 0.35, 3.4, HOLE + 0.35);
        for (let v = 0; v < bp.count; v++) {
          const t = bp.getY(v) / 3.4; // (0 at the mouth, 1 at the back)
          bc.push(...[0.3, 0.25, 0.21].map((c) => c * (1 - t * 0.9) + 0.025)); // (first seen on the card it was lit pale inside: a cup, not a hollow)
        }
        bowl.setAttribute('color', new BufferAttribute(new Float32Array(bc), 3));
        // (seen from outside, into its hollow: its faces turned to the inside)
        const bi = bowl.index.array;
        for (let v = 0; v < bi.length; v += 3) [bi[v + 1], bi[v + 2]] = [bi[v + 2], bi[v + 1]];
        const bn = bowl.attributes.normal;
        for (let v = 0; v < bn.count; v++) bn.setXYZ(v, -bn.getX(v), -bn.getY(v), -bn.getZ(v));
        bowl.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), into));
        bowl.translate(q[0] - into.x * 0.3, q[1] - into.y * 0.3, q[2] - into.z * 0.3);
        s.surf('paint').add(bowl, 0xffffff).surf('plaster');
        const rim = new TorusGeometry(HOLE + 0.2, 0.62, 5, 16);
        rim.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), into));
        s.add(rim, P.dbone, q[0], q[1], q[2], 0, 0, 0, 1, 1, 1);
        g.ball(0.42, q[0] + into.x * 2.9, q[1] + into.y * 2.9, q[2] + into.z * 2.9, [1.6, 0.14, 0.04], 1, 1, 1, 6); // (the fire far down in the hollow)
        // the cheek's arch back to the hinge, and the hinge
        s.add(
          bone(
            [
              [k * 9, 11.2, 2.5],
              [k * 12.2, 10.6, -3.5],
              [k * 13.6, 9.2, -9.5],
            ],
            [1.7, 1.5, 1.9],
            6,
            0.7,
            [0, 1, 0],
          ),
          P.dbone,
        );
        // the horn
        s.add(
          bone(
            [
              [k * 9.5, 22, -12],
              [k * 13.6, 27, -20],
              [k * 16.6, 26.5, -29],
              [k * 18, 22.5, -37],
              [k * 17.6, 18.5, -41],
            ],
            [3.4, 2.6, 1.8, 0.9, 0.2],
            6,
            1,
            [0, 1, 0],
          ),
          P.dbone,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
        );
        // the lower jaw's blade, from the hinge to the chin
        s.add(
          bone(
            [
              [k * 12.8, 7.6, -7],
              [k * 9.5, 5.4, 8],
              [k * 5.6, 3.9, 20],
              [k * 2, 3.2, 29.4],
            ],
            [2.6, 2.2, 1.8, 1.5],
            6,
            0.5,
            [0, 1, 0],
          ),
          P.bone,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
        );
        s.surf('paint')
          .add(new SphereGeometry(1, 6, 4), P.char, k * 2.2, 12.2, 30.2, 0, 0, 0, 1.2, 0.6, 1.5)
          .surf('plaster'); // (a nostril)
      }
      // the snout, its ridge, and the chin
      s.add(new CylinderGeometry(4.8, 9.5, 27, 10, 1, false), P.bone, 0, 9.6, 17.5, Math.PI / 2, 0, 0, 1.05, 1, 0.62, P.dbone);
      s.add(new SphereGeometry(1, 8, 5), P.bone, 0, 14.2, 17, -0.2, 0, 0, 2.2, 1.3, 13.5);
      s.add(new SphereGeometry(1.6, 7, 4), P.bone, 0, 3.4, 30.6, 0, 0, 0, 1.4, 0.8, 1.1);
      // the teeth: down from the snout's lower edge, up from the jaw, the longest at the front, each standing in its socket in a
      // ridge of bone along the jaw (r15: they were cones stuck to the snout's edge)
      const r = (z) => 9.5 - ((z - 4) / 27) * 4.7;
      for (const k of [-1, 1]) {
        const up = [],
          lo = [];
        for (let i = 0; i <= 9; i++) {
          const z = 6.8 + i * 2.6;
          up.push([k * r(z) * 0.86, 9.6 - r(z) * 0.62 * 0.62 + 0.45, z]);
        }
        for (let i = 0; i <= 7; i++) {
          const t = (i - 0.5) / 6;
          lo.push([k * (9.5 - t * 6.4), 6.6 - t * 2.3 - 0.1, 10 + t * 18]);
        }
        s.add(
          bone(
            up,
            up.map((_, i) => 1.05 - i * 0.03),
            6,
            0.55,
            [0, 1, 0],
          ),
          P.bone,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
          P.dbone,
        );
        s.add(
          bone(
            lo,
            lo.map((_, i) => 0.95 - i * 0.03),
            6,
            0.55,
            [0, 1, 0],
          ),
          P.bone,
          0,
          0,
          0,
          0,
          0,
          0,
          1,
          1,
          1,
          P.dbone,
        );
        for (let i = 0; i < 9; i++) {
          const z = 8 + i * 2.6,
            L = i === 7 ? 3.8 : 1.8 + (i % 3) * 0.5;
          s.add(new ConeGeometry(0.55 + L * 0.1, L + 0.6, 5), P.bone, k * r(z) * 0.86, 9.6 - r(z) * 0.62 * 0.62 - L / 2 + 0.4, z, Math.PI, 0, 0);
          s.add(new CylinderGeometry(0.7 + L * 0.1, 0.62 + L * 0.1, 0.35, 6, 1, true), P.char, k * r(z) * 0.86, 9.6 - r(z) * 0.62 * 0.62 - 0.12, z); // (its socket's lip)
        }
        for (let i = 0; i < 7; i++) {
          const t = i / 6,
            z = 10 + t * 18,
            x = k * (9.5 - t * 6.4),
            L = i === 5 ? 3.6 : 1.4 + (i % 2) * 0.6;
          s.add(new ConeGeometry(0.5 + L * 0.1, L + 0.6, 5), P.dbone, x, 6.6 - t * 2.3 + L / 2 - 0.3, z);
          s.add(new CylinderGeometry(0.66 + L * 0.1, 0.58 + L * 0.1, 0.35, 6, 1, true), P.char, x, 6.6 - t * 2.3 + 0.12, z);
        }
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'throb' },
  );
  // ── set pieces ──
  // THE CINDER WALL: the cliff of columnar basalt the road rolls up on to. (It was twenty-six six-sided pipes of one size laid in
  // two rows in front of a box, with two glowing bars.) Columns of three sizes, packed as basalt packs (each row half a column
  // along from the last), each in drums with the cross-joints showing (every drum a little wider or narrower than the next and
  // turned a little its own way, a lid on every one), their heads broken off at their own heights; and fire in the deep joints
  // between them, a seam at a time. local: X along the road (0..40), -Y into the rock (the road's face is at y +4.5), Z up the
  // face (z 0 is the road's middle: the ground is far below).
  def(
    'cliffwall',
    (s, g) => {
      const r = makeRng(14);
      s.surf('rock');
      const column = (x, y, rad, z0, z1, c) => {
        // the part far under the road and the ground is one long drum; from 20 m under, drums of 8 to 15 m
        let z = z0,
          k = 0;
        const turn0 = r() * 1.05,
          deep = -20 - r() * 7; // (where the drums begin: each column its own, or their lids lie in one plane and fight)
        while (z < z1 - 0.5) {
          const dz = z < deep ? Math.min(deep, z1) - z : Math.min(z1 - z, r.range(8, 15)),
            rr = rad * (1 + (r() - 0.5) * 0.07),
            tt = turn0 + (r() - 0.5) * 0.12;
          if (dz <= 0.3) break;
          s.add(new CylinderGeometry(rr * 0.985, rr, dz, 6, 1, true), k % 2 ? c : P.dbasalt, x, y, z + dz / 2, Math.PI / 2, tt, 0, 1, 1, 1, P.basalt);
          s.add(lid(rr * 0.985), P.stone, x, y, z + dz, Math.PI / 2, tt, 0);
          z += dz;
          k++;
        }
      };
      // three rows, each half a column along from the last; the front row's heads lowest
      // (and a fourth row at the back, lower: the wall stands free of the land behind it, and its back is columns too)
      for (const [row, back, R0, n] of [
        [0, 4.2, 1.9, 14],
        [1, 7.4, 2.3, 12],
        [2, 11.2, 2.6, 10],
        [3, 25.5, 2.6, 10],
      ]) {
        const step = 42 / n;
        for (let i = 0; i < n; i++) {
          const rad = R0 * r.range(0.82, 1.12),
            x = -1 + step * (i + (row % 2 ? 0.5 : 0) + (r() - 0.5) * 0.25),
            top = row === 3 ? r.range(16, 34) : r.range(18, 46) + row * 7;
          column(x, -back - r() * 0.9, rad, -90, top, i % 3 ? P.basalt : P.dbasalt);
        }
      }
      // the mass of the mountain between the front rows and the back one, its top below every column's head. (It was a box
      // forty-four metres long and thirty over the road, its flat top and plain end standing out over the columns: from the
      // cave's mouth it read as "a tall plain dark tower".)
      s.add(new BoxGeometry(38, 10, 76), P.dbasalt, 20, -20.5, -27);
      s.surf(null);
      // fire in the deep joints: thin seams set back between the front columns, each its own length and height
      for (let i = 0; i < 7; i++) {
        const x = 1.5 + i * 5.7 + r() * 1.5,
          z = r.range(-14, 26),
          L = r.range(9, 26);
        g.add(new BoxGeometry(0.22, 0.3, L), i % 3 ? G.ember : G.hot, x, -5.2, z, 0, 0, (r() - 0.5) * 0.12);
      }
    },
    { cast: true },
  );
  // ── race day ──
  // A CAGED LAMP: an iron cap and floor, four corner bars, and the fire between them; its floor at y.
  const cage = (s, g, x, y, z, w = 0.44, h = 0.52) => {
    s.box(w, 0.07, w, x, y + h, z, P.iron);
    s.box(w, 0.07, w, x, y, z, P.iron);
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      s.box(0.045, h, 0.045, x + dx * (w / 2 - 0.03), y + 0.04, z + dz * (w / 2 - 0.03), P.iron);
    g.box(w * 0.68, h - 0.04, w * 0.68, x, y + 0.06, z, G.ember);
  };
  def(
    'anvilstand',
    (s, g) => {
      // A GRANDSTAND OF THE FORGE. (It was eight long boxes in a flight with nothing under them, a back wall, four posts and a
      // flat slab of brass for a roof that the back posts went up through and the front struts never reached.) The terraces
      // are built up solid from the ground in coursed basalt, each with an iron tread plate and its nosing, two aisles of half
      // steps with a hand rail; cheek walls stepped with the terraces and capped in iron; a back wall with pilasters; a parapet
      // along the front with the fire showing in a seam along it. Over it a cantilevered roof of rusted sheet on four trusses,
      // each a top and a bottom chord laced together and carried on a column behind the back wall with a knee brace, purlins
      // across them, a fascia, and a lantern hung under each truss's tip. (Rows: 8, 1.2 high, 2.2 deep: the crowd's seats.)
      s.surf('masonry');
      for (let i = 0; i < 8; i++) s.box(44, (i + 1) * 1.2, 2.2, 0, 0, -i * 2.2, i % 2 ? P.stone : P.dstone);
      for (const k of [-1, 1])
        for (let i = 0; i < 8; i++) {
          s.box(1.3, (i + 1) * 1.2 + 1.1, 2.2, k * 22.65, 0, -i * 2.2, P.dbasalt); // (the cheek wall, stepped with the rows)
          s.surf('iron')
            .box(1.5, 0.18, 2.24, k * 22.65, (i + 1) * 1.2 + 1.1, -i * 2.2, P.iron)
            .surf('masonry'); // (its coping)
        }
      s.box(47.2, 12.6, 1.4, 0, 0, -18.4, P.dbasalt); // the back wall
      s.box(47.6, 0.7, 1.8, 0, 12.6, -18.4, P.stone); // (its coping)
      for (const x of [-21.5, -7, 7, 21.5]) s.box(1.8, 12.6, 0.5, x, 0, -19.3, P.stone); // (pilasters, outside, where the columns stand)
      s.surf('iron');
      for (let i = 0; i < 8; i++) {
        const y = (i + 1) * 1.2,
          z = -i * 2.2;
        s.box(44, 0.12, 2.3, 0, y, z + 0.05, P.iron); // the tread plate
        s.box(44, 0.2, 0.12, 0, y - 0.14, z + 1.14, P.rust); // (its nosing)
        for (const x of [-11, 11]) s.box(1.5, 0.6, 1.1, x, y, z + 0.55, P.dstone); // (the aisle's half step)
      }
      for (const x of [-11, 11]) {
        // (the aisle's hand rail, a metre over the line of the nosings, and its posts down to the treads)
        rod(s, P.iron, [x + 0.85, 2.255, 1.0], [x + 0.85, 11.19, -15.4], 0.1);
        for (let i = 0; i < 8; i += 2) rod(s, P.iron, [x + 0.85, (i + 1) * 1.2, -i * 2.2 + 0.5], [x + 0.85, 2.53 + i * 1.2, -i * 2.2 + 0.5], 0.08);
      }
      // the parapet along the front, a fire seam in its face
      s.box(44.6, 1.1, 0.45, 0, 0, 1.35, P.iron);
      s.box(44.8, 0.14, 0.6, 0, 1.1, 1.35, P.rust);
      g.box(43.6, 0.16, 0.06, 0, 0.42, 1.6, G.red);
      // the roof: a plane from y 18.6 at the back (z -19.6) to y 21.6 at the front edge (z 2.6)
      const ry = (z) => 18.6 + ((z + 19.6) / 22.2) * 3,
        slope = Math.atan2(3, 22.2);
      for (const x of [-21.5, -7, 7, 21.5]) {
        // the column (two flanges and a web), its base plate, and its knee brace up to the truss
        for (const dz of [-0.36, 0.36]) s.box(0.8, ry(-19.9) - 0.6, 0.14, x, 0, -19.9 + dz, P.rust);
        s.box(0.14, ry(-19.9) - 0.6, 0.6, x, 0, -19.9, P.rust);
        s.box(1.4, 0.2, 1.4, x, 0, -19.9, P.iron);
        // the truss: top chord under the roof, bottom chord rising to meet it at the tip, laced
        const top = (z) => ry(z) - 0.35,
          bot = (z) => top(z) - 2.6 * ((2.6 - z) / 22.5) - 0.3;
        rod(s, P.rust, [x, top(-19.9), -19.9], [x, top(2.4), 2.4], 0.34);
        rod(s, P.rust, [x, bot(-19.9), -19.9], [x, bot(2.2), 2.2], 0.3);
        for (let p = 0; p < 5; p++) {
          const z0 = -19.9 + p * 4.46,
            z1 = z0 + 4.46;
          rod(s, P.iron, [x, bot(z0), z0], [x, top(z0), z0], 0.16);
          rod(s, P.iron, [x, bot(z0), z0], [x, top(z1), z1], 0.14);
        }
        rod(s, P.iron, [x, 10.2, -19.75], [x, bot(-15.2), -15.2], 0.28);
        // the lantern under the tip: a hanger, a cap, four bars, the light, a floor
        rod(s, P.iron, [x, bot(1.6), 1.6], [x, ry(1.6) - 4.1, 1.6], 0.06);
        s.box(0.95, 0.14, 0.95, x, ry(1.6) - 4.2, 1.6, P.iron);
        s.box(0.95, 0.12, 0.95, x, ry(1.6) - 5.4, 1.6, P.iron);
        for (const [dx, dz] of [
          [-0.4, -0.4],
          [0.4, -0.4],
          [-0.4, 0.4],
          [0.4, 0.4],
        ])
          s.box(0.07, 1.1, 0.07, x + dx, ry(1.6) - 5.3, 1.6 + dz, P.iron);
        g.box(0.66, 0.95, 0.66, x, ry(1.6) - 5.25, 1.6, G.ember);
      }
      for (let p = 0; p < 6; p++) {
        const z = -19.3 + p * 4.2;
        s.beam(46, 0.26, 0.3, 0, ry(z) - 0.21, z, P.iron); // (the purlins, on the chords, under the sheet)
      }
      s.add(new BoxGeometry(46.6, 0.16, 22.8), P.rust, 0, ry(-8.5), -8.5, -slope, 0, 0); // the sheet
      s.add(new BoxGeometry(46.8, 0.7, 0.2), P.iron, 0, ry(2.7) - 0.2, 2.7, -slope, 0, 0); // (the fascia)
      // THE DECK IT STANDS ON, AND THE WAY IN. (The owner, of the start line: the stands sat ten metres under the raised road and
      // nobody in them could see the race. Each now stands on its own podium, `anvilbase`, built up from the ground so that the
      // front row is level with the road.) A slab of laid stone 0.6 deep under the whole stand, standing out past the podium on
      // every side as a cornice, a corbel under it over each buttress of the podium, and a caged lamp hung from its underside
      // between them, lighting the podium's face. Two doors in the back wall, iron, each with a lamp over it.
      s.surf('masonry');
      s.box(49.6, 0.6, 24.6, 0, -0.6, -9.5, P.dstone);
      for (const x of [-22.9, -15.3, -7.6, 0, 7.6, 15.3, 22.9]) {
        s.box(1.1, 0.25, 0.5, x, -0.85, 2.55, P.stone);
        s.box(0.8, 0.3, 0.32, x, -1.15, 2.5, P.stone);
      }
      s.surf('iron');
      for (const x of [-19.1, -11.45, -3.8, 3.8, 11.45, 19.1]) {
        s.box(0.08, 0.5, 0.08, x, -1.1, 2.4, P.iron); // (the hanger)
        s.box(0.5, 0.08, 0.5, x, -1.18, 2.4, P.iron); // (the cap)
        s.box(0.5, 0.08, 0.5, x, -1.86, 2.4, P.iron); // (the floor)
        for (const [dx, dz] of [
          [-0.21, -0.21],
          [0.21, -0.21],
          [-0.21, 0.21],
          [0.21, 0.21],
        ])
          s.box(0.05, 0.62, 0.05, x + dx, -1.8, 2.4 + dz, P.iron);
        g.box(0.32, 0.56, 0.32, x, -1.78, 2.4, G.ember);
      }
      for (const x of [-14.25, 14.25]) {
        s.box(2.6, 3.0, 0.16, x, 0, -19.16, P.dbasalt); // (the frame)
        // (the door: r14 DECALS, an iron door with its seam, hinges and handle on the frame's face; it was a door box and three
        //  strap boxes, 48 triangles, now 2)
        s.decal('hatch', 2.1, 2.7, x, 1.4, -19.24, { n: [0, 0, -1], col: P.iron });
        s.box(0.12, 0.12, 0.62, x, 3.62, -19.38, P.iron); // (the lamp's bracket)
        cage(s, g, x, 3.1, -19.62);
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // WHAT A GRANDSTAND STANDS ON where the ground falls away from the road: a podium of coursed basalt, one unit tall, drawn as
  // tall as it is from a metre and a half under the ground to the stand's deck slab (0.6 under its floor). Only upright things,
  // so that it can be stretched: the mass, seven buttresses along the front and four down each side, pilasters at the back
  // under the roof's columns, two slits of firelight barred in iron in every bay of the front, downpipes at the back.
  def(
    'anvilbase',
    (s, g) => {
      s.surf('masonry');
      s.box(47.6, 1, 22.6, 0, 0, -9.6, P.dstone);
      for (const x of [-22.9, -15.3, -7.6, 0, 7.6, 15.3, 22.9]) s.box(1.5, 1, 0.75, x, 0, 2.0, P.stone);
      for (const k of [-1, 1]) for (const z of [0.6, -6.4, -13.4, -20.2]) s.box(0.75, 1, 1.4, k * 24.15, 0, z, P.stone);
      for (const x of [-21.5, -7, 7, 21.5]) s.box(1.8, 1, 0.65, x, 0, -21.2, P.stone);
      s.surf('iron');
      for (const x of [-19.1, -11.45, -3.8, 3.8, 11.45, 19.1])
        for (const d of [-1.4, 1.4]) {
          g.box(0.3, 0.62, 0.06, x + d, 0.22, 1.72, G.ember);
          for (const b of [-0.08, 0.08]) s.box(0.05, 0.64, 0.05, x + d + b, 0.21, 1.76, P.iron);
        }
      for (const x of [-3.2, 3.2]) s.cyl(0.13, 0.13, 1, x, 0, -21.02, P.rust, 6);
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker', lod: false },
  );
  // A STRING COURSE round a tall podium's face, between its buttresses (they stand through it), with a drip under it: one every
  // five metres or so up the podium.
  def(
    'anvilband',
    (s) => {
      s.surf('masonry');
      const run = (w, d, x, z) => {
        s.box(w, 0.4, d, x, 0, z, P.stone);
        s.box(w, 0.12, d - 0.16, x, -0.12, z, P.dstone);
      };
      for (let i = 0; i < 6; i++) run(6.2, 0.5, -19.1 + i * 7.64, 1.85);
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++) run(0.5, 5.6, k * 24.0, -2.9 - i * 7);
        run(13.3, 0.5, k * 14.25, -21.05);
      }
      run(12.3, 0.5, 0, -21.05);
      s.surf(null);
    },
    { lod: false },
  );
  // THE STAIR UP TO A LOW PODIUM: sixteen steps of laid stone against its back, 3.2 m from the ground to the deck slab's top at
  // y 3.2, climbing towards -x (placed turned to suit each end), drawn as tall as the podium is (between about 0.25 and 1.7
  // times). Each step built up solid from the ground, a cheek wall stepped with them on the open side, an iron rail over it.
  def(
    'anvilstair',
    (s) => {
      s.surf('masonry');
      for (let i = 0; i < 16; i++) {
        const x = 6.2 - i * 0.4;
        s.box(0.4, (i + 1) * 0.2, 1.8, x, 0, 0, i % 2 ? P.stone : P.dstone);
        if (i % 2) for (const k of [-1, 1]) s.box(0.8, (i + 1) * 0.2 + 0.5, 0.35, x + 0.2, 0, k * 1.07, P.dbasalt); // (the cheek wall, stepped two treads at a time)
      }
      s.surf('iron');
      for (const k of [-1, 1]) {
        rod(s, P.iron, [6.4, 1.3, k * 1.07], [0.0, 4.5, k * 1.07], 0.08);
        for (let i = 1; i < 16; i += 5) rod(s, P.iron, [6.2 - i * 0.4, (i + 1) * 0.2 + 0.5, k * 1.07], [6.2 - i * 0.4, (i + 1) * 0.2 + 1.0, k * 1.07], 0.06);
      }
      s.surf(null);
    },
    { lod: false },
  );
  // THE FOOT OF A TALL PODIUM, at the ground: a battered plinth course round it, the buttresses' feet, and two doorways in its
  // back (people go in under the stand and up), each with its frame, lintel, iron doors, steps, and a lamp over it.
  def(
    'anvilfoot',
    (s, g) => {
      s.surf('masonry');
      // (the plinth course: strips round the podium's foot, broken at the doors; each with a cap course on it)
      const strip = (w, d, x, z) => {
        s.box(w, 1.4, d, x, -0.6, z, P.basalt);
        s.box(w - 0.1, 0.25, d - 0.2, x, 0.8, z, P.stone);
      };
      strip(48.4, 0.5, 0, 1.9);
      for (const k of [-1, 1]) {
        strip(0.6, 23.0, k * 24.0, -9.6);
        strip(8.0, 0.55, k * 20.2, -21.05);
      }
      strip(24.6, 0.55, 0, -21.05);
      for (const x of [-22.9, -15.3, -7.6, 0, 7.6, 15.3, 22.9]) {
        s.box(2.1, 1.9, 1.3, x, -0.6, 2.2, P.basalt);
        s.box(1.8, 0.35, 1.05, x, 1.3, 2.15, P.stone);
      }
      for (const x of [-14.25, 14.25]) {
        s.box(0.7, 3.4, 0.6, x - 1.55, 0, -21.1, P.stone); // (the jambs)
        s.box(0.7, 3.4, 0.6, x + 1.55, 0, -21.1, P.stone);
        s.box(3.9, 0.7, 0.62, x, 3.4, -21.1, P.stone); // (the lintel)
        s.box(4.4, 0.2, 0.7, x, 4.1, -21.1, P.dstone); // (its hood)
        s.box(2.4, 3.4, 0.2, x, 0, -20.9, P.obsidian); // (the dark of the passage)
        s.surf('iron');
        s.box(1.15, 3.1, 0.1, x - 0.6, 0, -21.04, P.iron); // (the doors, one ajar)
        s.box(1.15, 3.1, 0.1, x + 0.85, 0, -21.4, P.iron, 0.9);
        for (const y of [0.5, 1.6, 2.6]) s.box(1.17, 0.1, 0.04, x - 0.6, y, -21.11, P.rust);
        g.box(0.85, 2.9, 0.04, x + 0.25, 0.05, -21.04, G.ember); // (the firelight inside, through the open leaf)
        s.box(0.12, 0.12, 1.1, x, 4.67, -21.43, P.iron); // (the lamp's bracket, out of the wall over the hood)
        cage(s, g, x, 4.1, -21.95);
        s.surf('masonry');
        for (let i = 0; i < 3; i++) s.box(3.6 + i * 0.3, 0.6 - i * 0.15, 0.45, x, -0.6, -21.65 - i * 0.45, P.dstone);
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker', lod: false },
  );
  flameSpots(
    'slabstand',
    [-14.5, 14.5].map((x) => ({ p: [x, 6.72, 5.2], h: 3.2, r: 0.74, kind: 'oil', lean: [0.12, 0.06] })),
  );
  def(
    'slabstand',
    (s, g) => {
      // A SLAB OF THE MOUNTAIN ON A STACK OF BASALT. (It was "persuaded to float": a slab in the air on four dangling rods a
      // hand thick, sixty metres up in one place, with a cone of light on each post. The review of 11 December: nothing
      // stands on nothing. `slabpillar` is put under every one, down to the ground: see _stand below.) The slab, the deck
      // with a kerb along its front, four steps of seats built up solid from the deck, a rail along the back on posts, fire
      // running in a seam along the deck's front edge, and at each end a brazier on a post with its bowl, coals and fire.
      s.add(new Geo().rock(17, 0, 0, 0, P.dbasalt, 1, 0.42, 0.5, 31, 2, 0.3, P.basalt).build(), [1, 1, 1], 0, -6.4, 0);
      s.box(30, 1.4, 12, 0, -1.4, 0, P.basalt);
      s.box(30.4, 0.35, 0.5, 0, -0.05, 5.85, P.dstone); // (the kerb)
      for (let i = 0; i < 4; i++) {
        s.box(28, (i + 1) * 1.1, 2, 0, 0, -1 - i * 2, i % 2 ? P.stone : P.dstone); // (laid blocks: they were iron and stone by turns)
        s.box(28, 0.12, 0.3, 0, (i + 1) * 1.1, -0.15 - i * 2, P.lash); // (the nosing on each seat)
      }
      for (const x of [-14.2, 14.2]) s.box(1.2, 5.6, 8.6, x, 0, -3.7, P.dbasalt); // (the end walls that hold the seats)
      for (let x = -13; x <= 13; x += 6.5) s.box(0.3, 1.4, 0.3, x, 4.4, -7.6, P.iron);
      s.box(28.6, 0.22, 0.26, 0, 5.8, -7.6, P.iron);
      s.box(28.6, 0.14, 0.14, 0, 5.0, -7.6, P.iron);
      g.box(28, 0.16, 0.06, 0, -0.9, 6.03, G.ember);
      for (const x of [-14.5, 14.5]) {
        s.box(0.7, 0.3, 0.7, x, 0, 5.2, P.dbasalt);
        s.box(0.45, 5.7, 0.45, x, 0.3, 5.2, P.iron);
        s.cyl(0.95, 0.45, 0.7, x, 6.0, 5.2, P.iron, 7);
        s.add(new Geo().torus(0.95, 0.08, 0, 0, 0, P.rust, Math.PI / 2, 0, 6.283, 7).build(), [1, 1, 1], x, 6.7, 5.2);
        g.cyl(0.85, 0.85, 0.05, x, 6.7, 5.2, G.lava, 7);
        // (its fire: soft fire, `flameSpots('slabstand')` below)
      }
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // WHAT A SLAB STAND STANDS ON: a stack of basalt columns from the ground up into the slab's rock, in three parts as the road's
  // piers are (it was one stack one unit tall, drawn as tall as it had to be: plain prisms forty metres long with flat lids, and
  // nothing at the foot or the head). `slabpillar`: the columns, one unit tall, drawn to height: seven that go all the way up,
  // each a little short of the next, and a ring of lesser ones stepped round them (only upright faces and flat tops). `slabfoot`
  // (at the ground): the talus, drums broken off the columns and fallen, lying every way, half sunk, and rubble. `slabhead`
  // (under the slab): the columns' broken heads, each its own height, going up into the slab's rock, and the joints where they
  // cracked across, a little way down each, as a shallow step in the column.
  const slabCol = (s, x, z, rad, y, h, c, turn, top = true) => {
    s.add(new CylinderGeometry(rad, rad, h, 6, 1, true), c, x, y + h / 2, z, 0, turn, 0, 1, 1, 1, P.stone);
    if (top) s.add(lid(rad), P.stone, x, y + h, z, 0, turn, 0);
  };
  const SLAB = (() => {
    const r = makeRng(77),
      cols = [[0, 0, 2.5, 1, P.dbasalt, r() * 1.05]];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.3;
      cols.push([Math.cos(a) * 4.2, Math.sin(a) * 4.2, 2.3, r.range(0.8, 0.97), i % 2 ? P.basalt : P.dbasalt, r() * 1.05]);
    }
    const ring = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898 + 0.1;
      ring.push([Math.cos(a) * 8.1, Math.sin(a) * 8.1, 2.2, r.range(0.12, 0.5), i % 2 ? P.dbasalt : P.basalt, r() * 1.05]);
    }
    return { cols, ring };
  })();
  def(
    'slabpillar',
    (s) => {
      s.surf('rock');
      // (the seven that go up are open at the top: their heads are `slabhead`'s; the ring stops short, each with its lid)
      for (const [x, z, rad, h, c, t] of SLAB.cols) slabCol(s, x, z, rad, 0, h, c, t, false);
      for (const [x, z, rad, h, c, t] of SLAB.ring) slabCol(s, x, z, rad, 0, h, c, t);
    },
    { cast: true, lod: false },
  );
  def(
    'slabfoot',
    (s, g) => {
      s.surf('rock');
      const r = makeRng(78);
      // fallen drums: a length of column, six-sided, lying on its side every way, half sunk, closed at both ends
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.283,
          d = r.range(6.5, 12),
          rad = r.range(0.9, 2.0),
          len = r.range(1.6, 4.2);
        s.add(
          new CylinderGeometry(rad, rad, len, 6),
          i % 2 ? P.basalt : P.dbasalt,
          Math.cos(a) * d,
          rad * 0.35,
          Math.sin(a) * d,
          Math.PI / 2 + r.range(-0.3, 0.3),
          a + r(),
          r.range(-0.2, 0.2),
          1,
          1,
          1,
          P.stone,
        );
      }
      for (let i = 0; i < 10; i++) {
        const a = r() * 6.283,
          d = r.range(5, 13);
        s.rock(r.range(0.5, 1.3), Math.cos(a) * d, 0.1, Math.sin(a) * d, i % 2 ? P.ash : P.dbasalt, 1, 0.6, 1, i * 3.1, 0);
      }
      // (a seam of fire in the ground where the rock is split, between two of the fallen drums)
      g.add(new BoxGeometry(5.5, 0.08, 0.3), G.lava, 9.5, 0.03, 2.0, 0, 0.6, 0);
    },
    { cast: true, lod: false },
  );
  def(
    'slabhead',
    (s) => {
      s.surf('rock');
      const r = makeRng(79);
      for (const [x, z, rad, , c, t] of SLAB.cols) {
        const h = r.range(1.2, 3.4);
        // (from 1.5 under the head, where the shaft below is drawn up to, to its broken top in the slab's rock)
        slabCol(s, x, z, rad, -1.5, 1.5 + h * 0.45, c, t);
        // (above the crack: the next length, a hair wider (the step of the joint) and stood a little off true)
        slabCol(s, x + 0.06, z - 0.04, rad * 1.04, h * 0.45 - 0.15, h * 0.55 + 1.75, c === P.basalt ? P.dbasalt : P.basalt, t + 0.04);
      }
    },
    { cast: true, lod: false },
  );
  // THE GATE OF THE START. (It was two cones of glass leaning on two blocks, then a stack of plain columns on a box with a slab of
  // lights across them; the owner: "basic polygonal shapes are not acceptable, things need smaller details .. mechanical stuff
  // need to LOOK functional, and have layers and depth".) Each side: a footing of laid basalt blocks in two courses (each block
  // its own size, shade and set, the mortar showing between them) under a chamfered coping; on it a stack of basalt columns,
  // the great one in four drums with the joints between them bound by tapered iron hoops (each with its bolted lug), two lesser
  // ones stepped against it; on the great one's head a collar with ear plates for the stays, and a fire basket: a forged bowl
  // with a rolled rim, eight straps down its belly, coals in it and the fire. Between them the board of lights: a housing with
  // its chords (flanged) top and bottom, end plates bolted to the columns, a stepped brass cornice, and on each face 24 cells,
  // each a black glass panel with four lamp lenses under a hood, lit in a chequer; under it six downlights on the road. Behind
  // it a service walk on brackets with its rail, reached by a caged ladder up the back of the right-hand column, with a conduit
  // and its clamps down the same column into a junction box on the coping. Stays from the collar to eye plates on the cornice,
  // a turnbuckle in each. (Drawn as wide as the road: x and y scale together; the road's edge is at x 9. One of it: no far
  // version.)
  const gantry = (s, g) => {
    const pipe = (col, a, b, r, seg = 6) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        L = Math.hypot(dx, dy, dz);
      s.add(new CylinderGeometry(r, r, L, seg), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
    };
    const r = makeRng(41);
    for (const k of [-1, 1]) {
      const X = k * 15.1;
      // ── the footing: a core, and the blocks laid round it in two courses ──
      s.surf('masonry');
      s.box(7.0, 7.2, 6.0, X, -6.2, 0, P.dstone);
      for (const [y0, y1] of [
        [-0.9, 0.42],
        [0.45, 1.0],
      ]) {
        const h = y1 - y0;
        // front and back (they run past the corners), then the ends (between them)
        for (const zs of [-1, 1]) {
          let x = -3.56 + (y0 > 0 ? 0.7 : 0) * 0;
          const lens = y0 > 0 ? [1.1, 1.6, 1.3, 1.75, 1.36] : [1.7, 1.25, 1.55, 1.42, 1.2];
          for (const L0 of lens) {
            const L = Math.min(L0, 3.56 - x);
            if (L < 0.3) break;
            const pr = 0.035 + r() * 0.04;
            s.box(L - 0.035, h, 0.3 + pr, X + k * (x + L / 2), y0, zs * (3.0 - 0.15 + pr / 2), r() < 0.5 ? P.stone : P.dstone);
            x += L;
          }
        }
        for (const xs of [-1, 1]) {
          let z = -2.98;
          for (const L0 of y0 > 0 ? [1.45, 1.8, 1.4, 1.31] : [1.9, 1.5, 1.2, 1.36]) {
            const L = Math.min(L0, 2.98 - z);
            if (L < 0.3) break;
            const pr = 0.035 + r() * 0.04;
            s.box(0.3 + pr, h, L - 0.035, X + xs * (3.5 - 0.15 + pr / 2), y0, z + L / 2, r() < 0.5 ? P.stone : P.dstone);
            z += L;
          }
        }
      }
      // the coping: a slab with a chamfered top course (two steps)
      s.box(7.84, 0.3, 6.84, X, 1.0, 0, P.stone);
      s.box(7.5, 0.14, 6.5, X, 1.3, 0, P.lash);
      s.surf('rock');
      // ── the columns, in drums: [x, z, r at the top, height, colour, turn, drums] ──
      for (const [x, z, rt, h, c, t, cut] of [
        [15.4, 0, 1.9, 20.2, P.dbasalt, 0.2, [5.6, 4.9, 5.3, 4.4]],
        [13.0, 1.1, 1.3, 14.2, P.basalt, 0.9, [7.6, 6.6]],
        [16.9, -1.3, 1.2, 10.6, P.basalt, 0.5, [6.1, 4.5]],
      ]) {
        const rb = rt * 1.08,
          rAt = (y) => rb + ((rt - rb) * (y - 1.4)) / h;
        let y = 1.4;
        cut.forEach((dh, i) => {
          const j = 1 + (r() - 0.5) * 0.03,
            tt = t + (r() - 0.5) * (cut.length > 2 ? 0 : 0.05); // (the great column's drums keep one turn: its hoops lie flat on every one of them)
          s.add(new CylinderGeometry(rAt(y + dh) * j, rAt(y) * j, dh, 6, 1, true), i % 2 ? c : P.dbasalt, k * x, y + dh / 2, z, 0, tt, 0, 1, 1, 1, P.stone);
          s.add(lid(rAt(y + dh) * j), P.stone, k * x, y + dh, z, 0, tt, 0);
          y += dh;
        });
      }
      // the hoops over the great column's joints, tapered with it and standing 10 cm proud, each with a bolted lug
      s.surf('iron');
      for (const y of [7.0, 11.9, 17.2]) {
        const rAt = (q) => 2.052 + ((1.9 - 2.052) * (q - 1.4)) / 20.2;
        s.add(new CylinderGeometry(rAt(y + 0.24) * 1.02 + 0.12, rAt(y - 0.24) * 1.02 + 0.12, 0.48, 6, 1), P.rust, k * 15.4, y, 0, 0, 0.2, 0);
        const la = 0.2 + 0.5236 + (k > 0 ? 0 : Math.PI),
          lr = rAt(y) * 0.866 + 0.2;
        for (const dy of [-0.12, 0.12]) s.add(new BoxGeometry(0.34, 0.07, 0.3), P.iron, k * 15.4 + Math.sin(la) * lr, y + dy, Math.cos(la) * lr, 0, la, 0);
        s.add(new CylinderGeometry(0.06, 0.06, 0.42, 6), P.brass, k * 15.4 + Math.sin(la) * (lr + 0.04), y, Math.cos(la) * (lr + 0.04), 0, la, 0);
      }
      // the collar under the basket, and its two ear plates (the stays are made fast to them)
      s.add(new CylinderGeometry(1.92 + 0.13, 1.92 + 0.14, 0.62, 6, 1), P.iron, k * 15.4, 20.55, 0, 0, 0.2, 0);
      for (const z of [-0.45, 0.45]) {
        s.box(0.5, 0.7, 0.12, k * 13.25, 20.2, z, P.iron);
        s.add(new CylinderGeometry(0.09, 0.09, 0.2, 6), P.brass, k * 13.2, 20.55, z, Math.PI / 2, 0, 0);
      }
      // ── the end plate of the board, bolted to the great column, and the corbel under it with its two knee braces ──
      s.box(1.6, 5.4, 1.4, k * 13.5, 10.2, 0, P.iron);
      for (let i = 0; i < 4; i++)
        for (const z of [-0.4, 0.4]) {
          // (bolt heads, square, both faces: washers ten metres up under them were not seen, and were a third of the end plate's triangles)
          s.add(new CylinderGeometry(0.13, 0.13, 0.12, 4), P.brass, k * (13.5 - 0.86), 10.9 + i * 1.3, z, 0, Math.PI / 4, Math.PI / 2);
        }
      s.box(2.6, 1.0, 1.8, k * 12.6, 9.4, 0, P.iron);
      s.box(2.7, 0.12, 1.9, k * 12.6, 9.3, 0, P.rust); // (its sole plate)
      for (const z of [-0.55, 0.55]) rod(s, P.iron, [k * 14.0, 6.0, z], [k * 11.6, 9.5, z], 0.24);
      // ── the stays, collar to the cornice, a turnbuckle in each ──
      for (const z of [-0.45, 0.45]) {
        const A = [k * 13.25, 20.45, z],
          B = [k * 5.5, 15.95, z],
          at = (f) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
        pipe(P.iron, A, at(0.44), 0.07);
        pipe(P.iron, at(0.56), B, 0.07);
        pipe(P.brass, at(0.43), at(0.57), 0.13);
        for (const f of [0.425, 0.575]) pipe(P.iron, at(f - 0.012), at(f + 0.012), 0.17);
        s.box(0.7, 0.45, 0.14, k * 5.5, 15.76, z, P.iron); // (the eye plate on the cornice)
      }
      // ── the fire basket on the great column ──
      const y0 = 21.68,
        bowl = new LatheGeometry(
          [
            [0.001, 0],
            [0.9, 0],
            [1.25, 0.35],
            [1.55, 0.8],
            [1.64, 1.1],
            [1.54, 1.12],
            [1.46, 0.84],
            [1.17, 0.44],
            [0.001, 0.44],
          ].map(([x, y]) => new Vector2(x, y)),
          12,
        );
      s.add(bowl, P.iron, k * 15.4, y0, 0);
      s.add(new TorusGeometry(1.6, 0.09, 5, 12), P.rust, k * 15.4, y0 + 1.11, 0, Math.PI / 2, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832 + 0.2,
          P3 = (rr, yy) => [k * 15.4 + Math.cos(a) * rr, y0 + yy, Math.sin(a) * rr];
        rod(s, P.rust, P3(0.95, 0.02), P3(1.3, 0.36), 0.1);
        rod(s, P.rust, P3(1.3, 0.36), P3(1.6, 0.8), 0.1);
        rod(s, P.rust, P3(1.6, 0.8), P3(1.69, 1.08), 0.1);
      }
      // (the fire on the basket's floor: the coals that were heaped there lay under its rim, out of sight of anything below it)
      s.surf(null);
      if (g) {
        g.cyl(1.2, 1.2, 0.06, k * 15.4, y0 + 0.47, 0, G.lava, 10);
        // (its fire: soft fire, `flameSpots('gantry')` below. r16: it was two twisted lathes of glow)
      }
    }
    // ── the board ──
    s.surf('metal');
    s.box(26.6, 3.3, 0.9, 0, 11.1, 0, P.char); // (the housing)
    s.surf('iron');
    for (const y of [10.4, 14.4]) {
      s.box(27.4, 0.7, 1.5, 0, y, 0, P.iron); // (the chords, flanged top and bottom)
      for (const f of [0, 0.62]) s.box(27.4, 0.08, 1.62, 0, y + f, 0, P.rust);
    }
    s.surf('metal');
    s.box(28.4, 0.5, 2.2, 0, 15.1, 0, P.brass); // (the cornice, stepped)
    s.box(28.1, 0.12, 2.0, 0, 15.02, 0, P.brass);
    s.box(28.8, 0.16, 2.4, 0, 15.6, 0, P.brass);
    // the cells: a black glass panel, four lenses, a hood; lit in a chequer
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        const cx = -11.5 + i * 2.09,
          cy = 11.98 + j * 1.6,
          lit = (i + j) % 2 === 1;
        for (const zs of [-1, 1]) {
          s.surf('paint');
          s.add(new BoxGeometry(1.9, 1.45, 0.06), P.obsidian, cx, cy, zs * 0.48);
          s.surf('iron');
          s.add(new BoxGeometry(1.98, 0.06, 0.42), P.iron, cx, cy + 0.78, zs * 0.68, zs * 0.22, 0, 0); // (the hood)
          for (const dx of [-0.46, 0.46])
            for (const dy of [-0.33, 0.33]) {
              // (a lens: six sides standing 12 cm out of the panel and its face; its back is in the panel. Eight sides were 4.6k of
              //  the gantry's 12.8k triangles, for lenses half a metre across seen from the grid ten metres under them)
              // (r15: a `lamp` decal on the panel's face, round, with its hot middle and dark rim, 2 triangles for 18: seen from the
              //  grid ten metres under it the 12 cm of the old lens's side was not seen)
              const L = lit && g ? g : s,
                c = lit && g ? [2.7, 2.0, 1.05] : P.dstone;
              L.decal('lamp', 0.56, 0.56, cx + dx, cy + dy, zs * 0.51, { n: [0, 0, zs], col: c });
            }
        }
      }
    // six downlights under the bottom chord, on the road
    for (let i = 0; i < 6; i++) {
      const x = -10 + i * 4;
      s.add(new CylinderGeometry(0.24, 0.3, 0.34, 8), P.iron, x, 10.24, 0);
      if (g) g.add(new CylinderGeometry(0.22, 0.22, 0.04, 8), [2.4, 1.9, 1.2], x, 10.06, 0);
    }
    // ── the service walk behind the board, its brackets, rail and landing; the caged ladder; the conduit ──
    s.surf('iron');
    const wz = -1.55;
    s.box(26.6, 0.08, 1.0, 0, 10.24, wz, P.iron); // (the grating)
    s.box(26.6, 0.2, 0.05, 0, 10.32, wz - 0.53, P.rust); // (its toe board)
    for (let i = 0; i <= 6; i++) {
      const x = -13 + i * (26 / 6);
      rod(s, P.iron, [x, 10.2, -0.76], [x, 10.2, wz - 0.4], 0.14); // (the bracket's arm, out of the chord)
      rod(s, P.iron, [x, 9.5, -0.76], [x, 10.18, wz + 0.1], 0.1); // (and its strut)
      rod(s, P.iron, [x, 10.3, wz - 0.48], [x, 11.4, wz - 0.48], 0.07); // (the rail's post)
    }
    rod(s, P.iron, [-13, 11.4, wz - 0.48], [13, 11.4, wz - 0.48], 0.08);
    rod(s, P.iron, [-13, 10.85, wz - 0.48], [13, 10.85, wz - 0.48], 0.06);
    // the landing, out to the ladder at the back of the right-hand column
    s.box(3.2, 0.08, 1.4, 14.6, 10.24, -2.55, P.iron);
    rod(s, P.iron, [13.05, 10.2, wz - 0.4], [13.05, 10.2, -3.2], 0.14);
    for (const x of [13.2, 16.1]) rod(s, P.iron, [x, 10.3, -3.2], [x, 11.4, -3.2], 0.07);
    rod(s, P.iron, [13.2, 11.4, -3.2], [16.1, 11.4, -3.2], 0.08);
    rod(s, P.iron, [16.1, 10.2, -3.2], [16.1, 10.2, -2.0], 0.12);
    // the ladder: two stiles, rungs a foot apart, stand-offs into the column, a cage from head height up
    const lx = 15.75,
      lz = -2.5;
    for (const dx of [-0.25, 0.25]) {
      rod(s, P.iron, [lx + dx, 1.44, lz], [lx + dx, 11.3, lz], 0.07);
      for (const y of [2.2, 5.2, 8.2]) rod(s, P.iron, [lx + dx, y, lz], [lx + dx, y, -1.62], 0.07);
    }
    for (let y = 1.75; y < 10.2; y += 0.3) rod(s, P.iron, [lx - 0.25, y, lz], [lx + 0.25, y, lz], 0.045);
    for (let y = 3.6; y < 11; y += 1.2) s.add(new TorusGeometry(0.45, 0.035, 3, 8, Math.PI), P.iron, lx, y, lz, Math.PI / 2, 0, Math.PI);
    for (const a of [0.5, 1.57, 2.64])
      rod(s, P.iron, [lx + Math.cos(a) * 0.45, 3.6, lz - Math.sin(a) * 0.45], [lx + Math.cos(a) * 0.45, 10.8, lz - Math.sin(a) * 0.45], 0.04);
    // the conduit from the board down the column, clamped, into its junction box on the coping
    const cx = 14.75,
      cz = -2.1;
    pipe(P.iron, [12.9, 11.2, -0.5], [cx, 11.2, -0.5], 0.11);
    pipe(P.iron, [cx, 11.2, -0.5], [cx, 11.2, cz], 0.11);
    pipe(P.iron, [cx, 11.2, cz], [cx, 2.6, cz], 0.11);
    for (let y = 3.2; y < 11; y += 1.9) s.box(0.34, 0.12, 0.44, cx, y, cz + 0.1, P.rust);
    s.box(0.95, 1.15, 0.5, cx, 1.44, cz - 0.1, P.iron);
    s.box(0.82, 1.0, 0.04, cx, 1.52, cz - 0.37, P.rust); // (its door)
    s.surf(null);
  };
  flameSpots(
    'gantry',
    [-1, 1].map((k) => ({ p: [k * 15.4, 21.68 + 0.55, 0], h: 4.6, r: 1.2, kind: 'oil', lean: [0.12, 0.05] })),
  ); // (the fire baskets on the great columns: y0 21.68 in `gantry`)
  def('gantry', (s, g) => gantry(s, g), { cast: true, lod: false }); // (no flicker: the board of lights would flicker with the fire)
  // ── THE ROAD'S PIERS ──
  // (It was one shaft, one unit tall and drawn as tall as the road is high, so everything that lay across it, its hoops, its
  //  crosshead, its knees, was a paper-thin slice at nine metres and a slab five metres thick at two hundred and sixty. The
  //  review of 12 December: "a plain shaft: give it a footing, a shaft with courses and collars, a crosshead that visibly
  //  carries the deck, at every height it is stretched to".) Now FOUR props, and only the shaft is stretched:
  //  `pierfoot`   its own size, on the ground: a battered plinth of dressed basalt in three steps, an iron shoe round the
  //               shaft's foot with its gussets and anchor nuts, rubble heaped against it;
  //  `pier`       the shaft, one unit tall: a six-sided core of coursed basalt with three engaged ribs and a seam of the
  //               mountain's fire in the groove between two of them: nothing in it but upright faces, so it can be any height;
  //  `piercollar` its own size: an iron band clamped round core and ribs, bolted, over a projecting string course, put round
  //               the shaft every eighteen metres or so up its whole height;
  //  `pierhead`   its own size, set square to the deck: corbelled capital, an iron I-girder crosshead with its stiffeners,
  //               raking knees from the capital out under the girder's ends, four rocker bearings whose tops are IN the
  //               deck's underside (5 cm), and a caged lamp under each end of the girder.
  const PR = 2.3, // (the core's corner radius; its faces are PR cos 30 out)
    PA = PR * Math.cos(Math.PI / 6),
    RIB = [Math.PI / 6, (5 * Math.PI) / 6, (3 * Math.PI) / 2], // (the faces the ribs stand on: alternate ones)
    HEAD = PIER.head;
  def(
    'pier',
    (s, g) => {
      s.surf('masonry');
      s.add(new CylinderGeometry(PR, PR, 1, 6, 1, true), P.dbasalt, 0, 0.5, 0);
      for (const t of RIB) s.add(new BoxGeometry(1.15, 1, 0.75), P.basalt, Math.sin(t) * (PA + 0.3), 0.5, Math.cos(t) * (PA + 0.3), 0, t, 0);
      s.surf(null);
      // the seam: a groove of fire in the face between the first two ribs (the face looking along +x)
      s.add(new BoxGeometry(0.12, 1, 0.34), P.obsidian, PA + 0.02, 0.5, 0);
      g.add(new BoxGeometry(0.06, 1, 0.16), G.ember, PA + 0.09, 0.5, 0);
    },
    { cast: true, lod: false, surf: 'masonry' },
  );
  def(
    'piercollar',
    (s) => {
      // the string course: a six-sided band of basalt standing proud of the core, its top weathered off
      s.surf('masonry');
      s.add(new CylinderGeometry(PR + 0.12, PR + 0.3, 0.42, 6), P.basalt, 0, -0.45, 0);
      s.surf('iron');
      // the band round the core and round each rib, on the course
      s.add(new CylinderGeometry(PR + 0.07, PR + 0.07, 0.56, 6), P.iron, 0, 0.06, 0);
      for (const t of RIB) {
        s.add(new BoxGeometry(1.3, 0.56, 0.9), P.iron, Math.sin(t) * (PA + 0.32), 0.06, Math.cos(t) * (PA + 0.32), 0, t, 0);
        // the clamp's lugs either side of the rib and the bolt through them
        for (const k of [-1, 1]) {
          const ox = Math.cos(t) * k * 0.78,
            oz = -Math.sin(t) * k * 0.78;
          s.add(new BoxGeometry(0.26, 0.4, 0.5), P.iron, Math.sin(t) * (PA + 0.5) + ox, 0.06, Math.cos(t) * (PA + 0.5) + oz, 0, t, 0);
          s.add(new BoxGeometry(0.62, 0.12, 0.12), P.rust, Math.sin(t) * (PA + 0.5) + ox, 0.06, Math.cos(t) * (PA + 0.5) + oz, 0, t, 0);
        }
      }
      // bolt heads on the faces between the ribs
      for (const t of [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6])
        for (const k of [-0.5, 0.5])
          s.add(
            new BoxGeometry(0.16, 0.16, 0.1),
            P.rust,
            Math.sin(t) * (PA + 0.1) + Math.cos(t) * k,
            0.06,
            Math.cos(t) * (PA + 0.1) - Math.sin(t) * k,
            0,
            t,
            0,
          );
      s.surf(null);
    },
    { lod: false }, // (no shadows of its own: a hand's breadth of band)
  );
  def(
    'pierfoot',
    (s) => {
      // three steps of dressed basalt, each battered (narrower at its top); its base a metre and a half in the ground
      s.surf('masonry');
      s.add(frus(8.4, 9.4, 1.9), P.dstone, 0, 0.95, 0);
      s.add(frus(6.6, 7.2, 0.9), P.stone, 0, 2.3, 0);
      s.add(new CylinderGeometry(PR + 0.55, PR + 0.75, 0.5, 6), P.dstone, 0, 2.95, 0);
      // a drip course round the top of the big step
      s.add(frus(8.7, 8.7, 0.16), P.basalt, 0, 1.86, 0);
      s.surf('iron');
      // the shoe: an iron band round the shaft's foot, its gussets out on the plinth and a nut on each anchor
      s.add(new CylinderGeometry(PR + 0.1, PR + 0.1, 0.9, 6), P.iron, 0, 3.6, 0);
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * 6.2832 + Math.PI / 6,
          ca = Math.sin(t),
          sa = Math.cos(t);
        if (k % 2 === 0) {
          // (a rib's face: the shoe runs round it)
          s.add(new BoxGeometry(1.35, 0.9, 0.95), P.iron, ca * (PA + 0.32), 3.6, sa * (PA + 0.32), 0, t, 0);
          continue;
        }
        s.add(new BoxGeometry(0.12, 0.8, 0.9), P.iron, ca * (PA + 0.5), 3.55, sa * (PA + 0.5), 0, t, 0);
        for (const o of [-0.55, 0.55]) {
          const bx = ca * (PA + 0.55) + sa * o,
            bz = sa * (PA + 0.55) - ca * o;
          s.add(new BoxGeometry(0.2, 0.16, 0.2), P.rust, bx, 3.28, bz, 0, t, 0); // (the anchor's nut)
        }
      }
      s.surf(null);
      // rubble against the plinth, half in the ground
      for (let k = 0; k < 3; k++) {
        const t = k * 2.17 + 0.3;
        rockLo(s, 0.9 + (k % 3) * 0.35, Math.cos(t) * 5.1, 1.35, Math.sin(t) * 5.1, P.basalt, 1.2, 0.7, 1, k * 3.1, 0.3, P.dbasalt);
      }
    },
    { lod: false }, // (no shadow of its own: it is down on the ground, under the shaft's)
  );
  def(
    'pierhead',
    (s, g) => {
      // (y = 0 is the deck's underside; everything hangs below it. x runs across the road, z along it)
      // the corbelled capital: the shaft goes into its foot; each course steps out across the road, and the last is
      // weathered off to the bed stone the girder sits on
      s.surf('masonry');
      s.add(frus(6.4, 6.0, 1.3), P.dstone, 0, -HEAD + 0.65, 0);
      s.box(7.2, 0.5, 6.6, 0, -HEAD + 1.28, 0, P.basalt);
      s.add(frus(5.6, 7.2, 0.7), P.dstone, 0, -HEAD + 2.11, 0, 0, 0, 0, 1, 1, 0.917);
      s.box(5.2, 0.4, 2.9, 0, -HEAD + 2.44, 0, P.stone); // (the bed stone)
      s.surf('iron');
      // the crosshead: an I-girder 15 m across, flanges and web, a stiffener each side of the web every 2.5 m
      const gy0 = -2.2, // (its foot: 4 cm into the bed stone)
        gy1 = PIER.top; // (its top)
      s.box(15, 0.16, 2.4, 0, gy0, 0, P.iron);
      s.box(15, 0.16, 2.4, 0, gy1 - 0.16, 0, P.iron);
      s.box(15, gy1 - gy0 - 0.3, 0.32, 0, gy0 + 0.15, 0, P.rust);
      for (let x = -6.25; x <= 6.3; x += 2.5) for (const k of [-1, 1]) s.box(0.1, gy1 - gy0 - 0.31, 0.95, x, gy0 + 0.155, k * 0.62, P.iron);
      for (const k of [-1, 1]) s.box(0.2, gy1 - gy0 + 0.02, 2.5, k * 7.55, gy0 - 0.01, 0, P.iron); // (end plates)
      // the knees: from the capital's shoulders out under the girder, a pair each side, with their gusset plates
      for (const k of [-1, 1])
        for (const z of [-0.85, 0.85]) {
          rod(s, P.iron, [k * 2.95, -HEAD + 0.8, z], [k * 6.4, gy0 + 0.02, z], 0.34);
          s.box(0.8, 0.5, 0.08, k * 6.3, gy0 - 0.45, z + Math.sign(z) * 0.2, P.iron);
          s.box(0.08, 0.7, 0.7, k * 3.12, -HEAD + 0.45, z, P.iron);
        }
      // (the bearings stand on the girder's top flange: `pierped`, stretched to where the deck is over each, and the rocker
      //  set on it, `pierrocker`, turned with the deck's bank; their seats: a plate on the flange at each)
      for (const x of PIER.bearings) s.box(1.3, 0.08, 1.7, x, gy1 - 0.03, 0, P.iron);
      // a caged lamp hung under each end of the girder, beside the web, and the conduit along the web to them
      const ly = gy0 - 0.5;
      for (const k of [-1, 1]) {
        s.box(0.08, 0.5, 0.08, k * 6.9, ly, 0.9, P.iron);
        s.add(new CylinderGeometry(0.3, 0.24, 0.12, 6), P.iron, k * 6.9, ly - 0.04, 0.9);
        for (let q = 0; q < 4; q++) {
          const t = q * 1.5708 + 0.785;
          s.add(new BoxGeometry(0.04, 0.56, 0.04), P.iron, k * 6.9 + Math.cos(t) * 0.22, ly - 0.36, 0.9 + Math.sin(t) * 0.22);
        }
        s.add(new CylinderGeometry(0.26, 0.2, 0.08, 6), P.iron, k * 6.9, ly - 0.66, 0.9);
        g.add(new CylinderGeometry(0.17, 0.15, 0.5, 6), G.hot, k * 6.9, ly - 0.36, 0.9);
      }
      s.box(13.9, 0.12, 0.12, 0, gy0 + 0.6, 0.24, P.iron);
      s.surf(null);
      // the seam of fire comes on up the capital from the shaft (the shaft's +x is the head's -x: see _piersSteps)
      s.add(new BoxGeometry(0.12, 1.2, 0.34), P.obsidian, -3.12, -HEAD + 0.6, 0, 0, 0, 0.154);
      g.add(new BoxGeometry(0.06, 1.2, 0.16), G.ember, -3.19, -HEAD + 0.6, 0, 0, 0, 0.154);
    },
    { lod: false, glowAnim: 'flicker' }, // (no shadow of its own: the deck over it casts one that covers it)
  );
  def(
    'pierped',
    (s) => {
      // a bearing's pedestal: one unit tall, as tall as the deck is over the girder there; a box column of plate with an
      // angle on each corner and a stiffener down each face (nothing in it that lies across)
      s.surf('iron');
      s.box(0.9, 1, 1.2, 0, 0, 0, P.iron);
      for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(0.16, 1, 0.16, x * 0.44, 0, z * 0.59, P.rust);
      s.surf(null);
    },
    { lod: false, surf: 'iron' },
  );
  def(
    'pierrocker',
    (s) => {
      // a rocker bearing, its own size, turned with the deck it carries: the sole plate on its pedestal, the lower shoe, the
      // rocker pin, the upper shoe, its top 5 cm up into the deck (PIER.rocker high in all)
      s.surf('iron');
      s.box(1.3, 0.1, 1.6, 0, 0, 0, P.iron);
      s.box(1.0, 0.17, 1.4, 0, 0.08, 0, P.iron);
      s.add(new CylinderGeometry(0.2, 0.2, 1.3, 6), P.rust, 0, 0.36, 0, Math.PI / 2, 0, 0);
      s.box(1.1, 0.17, 1.45, 0, PIER.rocker - 0.17, 0, P.iron);
      s.surf(null);
    },
    { lod: false, surf: 'iron' },
  );
  // ── things that fly ──
  // (THE FIREBIRD is not a prop any more: it was fire built of polygons, a ball of glow, flat lit feathers, cones of light for
  //  tail and crest. r15: it is a volume of soft fire, every bird of the circuit one draw: props/firebird.js, `_firebird`.)
  return K;
}

/** Centre of the circle through three points, in plan. */
function circumcentre(a, b, c) {
  const d = 2 * (a.x * (b.z - c.z) + b.x * (c.z - a.z) + c.x * (a.z - b.z));
  const a2 = a.x * a.x + a.z * a.z,
    b2 = b.x * b.x + b.z * b.z,
    c2 = c.x * c.x + c.z * c.z;
  return new Vector3((a2 * (b.z - c.z) + b2 * (c.z - a.z) + c2 * (a.z - b.z)) / d, 0, (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d);
}

export class CinderScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.landSurf = null; // (the land has the rock of this planet, the same as the Deeps': heat and grain, render/Lava.js: see `begin`)
    this.strictOcc = true;
    this.followArgs = [9, 3];
    {
      const h = featureOf(track, 'Brimstone Twist');
      if (h && h.type !== 'reach') this.clearRows = (i) => i > h.u0 - 12 && i < h.u1 + 12;
    } // the ground stays out of the twist, whichever way up the road is (a layout whose place of that name is a plain reach has no twist to keep it out of)
    this.fillers = FILLERS;
    this.seats = { anvilstand: [8, 44, 1.2, 1.2, 0, -2.2], slabstand: [4, 28, 1.1, 1.1, -1, -2] };
    this.hoverProp = 'slabstand';
    // (every slab stand has a stack of basalt under it, from the ground, or the lava, up into the rock of the slab)
    const stand = this._stand.bind(this);
    this._stand = (prop, x, y, z, ry) => {
      stand(prop, x, y, z, ry);
      if (prop !== 'slabstand') return;
      const gr = this.groundAt(x, z, y - 160),
        g = Math.min(y - 14, gr) - 3,
        top = y - 9; // (the head: its broken columns go up into the slab's rock, whose underside is near y - 13)
      this.sc.add('slabpillar', x, g, z, ry + 0.4, 1, null, top - g);
      this.sc.add('slabhead', x, top, z, ry + 0.4, 1);
      if (gr > y - 160) this.sc.add('slabfoot', x, gr, z, ry + 0.4, 1);
      // (what the crowd looks over to the road is kept clear: an obelisk stood seven metres in front of one stand's seats. Only
      //  what stands within 22 m under the deck can get in the way; spires on the ground far below are left.)
      const fx = Math.sin(ry),
        fz = Math.cos(ry);
      (this.craneWays ||= []).push([x + fx * 9, z + fz * 9, x + fx * 48, z + fz * 48, 13, y - 22]);
      // (and nothing strewn into the stand itself or its stack: a ruin's columns stood through one slab's side)
      this.craneWays.push([x - fx * 8, z - fz * 8, x + fx * 8, z + fz * 8, 14, y - 30]);
    };
    this.crowdColors = [0xd8343a, 0xf2a020, 0xffd86a, 0x8a2a18, 0xf0e0c0, 0xff6a1f, 0x4a3038];
    this.crowdGain = 1.0;
    this.propLook = { roughness: 0.82, metalness: 0.1 };
  }
  /** War banners bolted to the edge of the road deck, both sides, wherever the road is the right way up. */
  _banners(u0, u1, step, tints) {
    for (let u = u0, k = 0; u < u1; u += step, k++)
      for (const side of [1, -1]) {
        const f = this.frame(u);
        if (f.n.y < 0.8) continue;
        const d = f.hw + 2.6;
        this.sc.add(
          'banner',
          f.p.x + f.r.x * side * d,
          f.p.y - 1.2,
          f.p.z + f.r.z * side * d,
          Math.atan2(-f.r.z * side, f.r.x * side),
          1,
          tints[(k + (side > 0 ? 0 : 1)) % tints.length],
        );
      }
  }

  makeProps() {
    this.cloth = { banner: [0.6, 3.2, 0.7, 9.7] };
    return cinderProps();
  }
  /** This world's liquids: the sea of fire, and the lake in the crater (whose shore is its own: `_caldera`'s crust, cinderAir.js;
   *  the common dressing laid one even band round it, which read as a hard bright circle). */
  liquids() {
    const L = super.liquids();
    if (this._lake) L.push({ kind: 'lava', level: this.lakeY, surf: false, where: (x, z) => Math.hypot(x - this._lake.x, z - this._lake.z) < this._lake.r });
    return L;
  }
  /** The land glows: a tiling map of lava veins laid over every hillside as emissive light. Painted once and kept. */
  static veins() {
    if (CinderScenery._veins) return CinderScenery._veins;
    const S = 512;
    return (CinderScenery._veins = CinderScenery._veinTex(paintVeins(S), S));
  }
  /** The same, with the sums done on a worker thread where there is one: for a build, which can wait (SceneryBase calls `beginReady` before `begin`). */
  static *veinsReady() {
    if (CinderScenery._veins) return;
    if (spent()) yield;
    const d = yield* awaitJob('veinPaint', { S: 512 });
    if (spent()) yield;
    if (!CinderScenery._veins) CinderScenery._veins = CinderScenery._veinTex(d, 512);
  }
  *beginReady() {
    yield* CinderScenery.veinsReady();
  }
  static _veinTex(d, S) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d'),
      img = ctx.createImageData(S, S);
    img.data.set(d);
    ctx.putImageData(img, 0, 0);
    const t = new CanvasTexture(cv);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    t.userData.keep = true; // shared by every build of this world
    return t;
  }
  prewarm(device) {
    const t = CinderScenery.veins();
    if (device) device.upload(t); // (render/device/Device.js)
  }
  begin() {
    // r15: THE STREWN THINGS DRAWN IN THEIR HUNDREDS KEEP ONE BATCH EACH, whatever district placed them (`POOL`). Placed district by
    // district (a wastes square, the charwood, the switchbacks …) each batch was some eighty trees or thirty vents: too light for
    // Scatter to give it its far version (heavy: 12000 triangles a batch), so all 1744 burnt trees, 651 vents, 796 spires, 699
    // boulders and 180 geysers were drawn whole at any distance. Pooled, each is cut into squares of its prop's `cell` (as large
    // as the districts were, so no more draws) and every copy beyond its swap distance takes the far shape.
    const sc = this.sc,
      batch = sc._batch.bind(sc);
    sc._batch = (prop) => {
      if (!POOL.has(prop)) return batch(prop);
      const d = sc.district;
      sc.district = 'pool';
      try {
        return batch(prop);
      } finally {
        sc.district = d;
      }
    };
    const tex = (this.veinTex = CinderScenery.veins());
    this.terrainMat.emissiveMap = tex;
    this.terrainMat.emissive = new Color(1, 1, 1);
    this.terrainMat.emissiveIntensity = 3.4;
    // (r13: the veins are a map laid on the land from above, so on a wall steeper than about fifty degrees one vein of it was
    //  drawn out into a smooth bright stripe from the rim to the foot: the crater's walls had "glowing rectangles" of their own,
    //  standing beside the falls, which the falls were blamed for. On steep rock the veins now fade out; the falls, the lake's
    //  light and the heat of the sea light it instead. Run before heatGlow's own change: it calls this first.
    //  r13b: it faded from 39 degrees and was gone by 59, so every steep flank of the island lost its veins with the crater's
    //  walls. Now the veins keep full strength up to 53 degrees (drawn out at most two thirds again, which reads as a vein) and
    //  are gone by 68, which is where the stripes were.)
    this.terrainMat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= smoothstep(0.36, 0.6, dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));',
      );
    };
    // THE SAME ROCK AS THE DEEPS (the owner: "should we use some of the ground texture we made for the other map too, it is
    // the same planet?"): the jointed basalt grain of render/Lava.js on the land, red hot where it stands in the sea of
    // fire, and lit from below by that sea for sixty metres up. The veins of fire on the ground stay as they were.
    // (and THE CRATER IS LIT BY ITS LAKE: a lamp with no cone at the lake (heatGlow `spots`), so the walls round it are red with
    //  its light, each facet by how it faces the fire. They were black: the falls on them hung in the dark like lit planks.
    //  Its place is set once `_land` knows where the crater is.)
    this._spots = {
      uSpotP: { value: Array.from({ length: 10 }, () => new Vector4(0, -1e5, 0, 1)) },
      uSpotD: { value: Array.from({ length: 10 }, () => new Vector4(0, 1, 0, -1)) },
      uSpotC: { value: Array.from({ length: 10 }, () => new Vector3()) },
      uSpotN: { value: 0 },
    };
    (this._lifeInstalls = this._lifeInstalls || []).push(
      heatGlow(this.terrainMat, { level: 0, reach: 4.2, far: 60, farGain: 0.45, grain: true, spots: this._spots }),
    );
  }
  steps() {
    return [
      this._land,
      this._cave,
      this._forge,
      this._switchbacks,
      this._caldera,
      this._hellmouth,
      this._eruption,
      this._wall,
      this._charwood,
      this._styx,
      this._wastes,
      this._waymarks,
      this._horizon,
      // (basalt columns, vents, geysers, eggs and geodes off the ruins, the works, the idols and each other; a fall of lava
      //  into a pool is meant)
      function _apart() {
        const R = {
          ruin: 11,
          smelter: 16,
          ziggurat: 33,
          idol: 5.5,
          forge: 38,
          crane: 5,
          anvilstand: 24,
          chandelier_a: 5,
          chandelier_b: 5,
          obelisk: 3,
          brazier: 1.6,
          lavapool: 14,
          columns: 9,
          geyser: 4.8,
          egg: 4.8,
          geode: 4.4,
          fumarole: 3.2,
        };
        return this._keepOff(R, ['ruin', 'obelisk', 'columns', 'brazier', 'geyser', 'egg', 'geode', 'fumarole'], 1.0);
      },
      // (and nothing strewn stands in a fall of fire)
      function _fallsOff() {
        return this._fallsClear();
      },
      // (a geyser throws its jet thirty metres up and a vent breathes its glow and gas up: neither under any road)
      function _sky() {
        return this._clearSky({ geyser: [6, 3], fumarole: [3, 3] });
      },
      // (the way from each crane's mast to the ladle car it serves is the yard's working ground: nothing strewn in it)
      function* _craneWays() {
        if (spent()) yield;
        const W = this.craneWays || [],
          S = this.sc,
          keep = new Set([
            'smelter',
            'crane',
            'forge',
            'anvilstand',
            'anvilbase',
            'anvilfoot',
            'anvilband',
            'anvilstair',
            'gantry',
            'slabstand',
            'slabpillar',
            'slabhead',
            'slabfoot',
          ]);
        let gone = 0;
        for (const b of S.batches.values()) {
          if (keep.has(b.prop) || b.prop.startsWith('pier')) continue;
          for (let i = b.mats.length - 16; i >= 0; i -= 16) {
            if (spent(SL[SL.length - 1])) yield;
            const x = b.mats[i + 12],
              z = b.mats[i + 14];
            for (const [ax, az, bx, bz, r, y0 = -1e9] of W) {
              if (b.mats[i + 13] < y0) continue;
              const dx = bx - ax,
                dz = bz - az,
                t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), -0.15, 1.1),
                d = Math.hypot(x - ax - dx * t, z - az - dz * t);
              // (by the thing's own footprint, not its middle: a ruin eleven metres across stood with its middle just outside a
              //  slab stand's strip and its arches against the slab)
              if (d > r + 4 + (FOOT[b.prop] || 0) * Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2])) continue;
              b.mats.splice(i, 16);
              b.cols.splice((i / 16) * 3, 3);
              S.count--;
              gone++;
              break;
            }
          }
        }
        this.stats.craneWays = gone;
      },
    ];
  }

  /**
   * NOTHING GOES UP INTO THE ROAD. (The owner, 12 December, of a rocket on its pad under the road: "always consider narritives
   * when choosing prop placements".) What throws something up from where it stands needs open sky over it. Every placement of
   * a prop in `rule` ({ prop: [radius, rise] }, both at scale 1) that has any road within `radius` of it in plan, higher than
   * `rise` over its foot, at whatever height, is taken out. Done once everything is placed, so every other placement stays
   * where the dice put it. (tools/sky-audit.mjs lists what is left.)
   */
  *_clearSky(rule) {
    if (spent()) yield;
    const S = this.sc;
    let gone = 0;
    for (const b of S.batches.values()) {
      const R = rule[b.prop];
      if (!R) continue;
      for (let i = b.mats.length - 16; i >= 0; i -= 16) {
        if (spent(SL[SL.length - 1])) yield;
        const sc = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]);
        if (sc < 1e-4 || !this.occ.roadOver(b.mats[i + 12], b.mats[i + 14], R[0] * sc, b.mats[i + 13] + R[1])) continue;
        b.mats.splice(i, 16);
        b.cols.splice((i / 16) * 3, 3);
        S.count--;
        gone++;
      }
    }
    this.stats.skyCleared = gone;
  }

  /**
   * KEEP THINGS OFF EACH OTHER (the owner, part 6 of the review: "recheck positioning of everything .. for collisions and poor
   * overlaps that are not intended"). Each district strews its own things by its own rule and none of them knows what another
   * has put down; the shared declash takes out a plant or a rock that lands in a building, but two things it counts as built (a
   * drift and a hut, two drifts, two stands of spikes) it can only report. Here, after every district has been built: each
   * placement of the props in `order` (most worth keeping first) is let stand only if its footprint (`R`, a radius at scale 1)
   * is clear of every placement of every prop in `R` already standing, by `k` of the two radii together; otherwise it is taken
   * out. `skip(a, b)`: a pair that is meant to touch.
   */
  *_keepOff(R, order, k = 0.8, skip = () => false) {
    if (spent()) yield;
    const S = this.sc,
      CELL = 64,
      grid = new Map(),
      key = (i, j) => i * 100003 + j,
      put = (x, z, r, p) => {
        const c = key(Math.floor(x / CELL), Math.floor(z / CELL));
        let a = grid.get(c);
        if (!a) grid.set(c, (a = []));
        a.push(x, z, r, p);
      },
      scaleOf = (M, i) => Math.hypot(M[i], M[i + 1], M[i + 2]);
    let big = 0;
    for (const b of S.batches.values()) {
      if (R[b.prop] === undefined || order.includes(b.prop)) continue;
      for (let i = 0; i < b.mats.length; i += 16) {
        if (spent(SL[SL.length - 1])) yield;
        const r = R[b.prop] * scaleOf(b.mats, i);
        big = Math.max(big, r);
        put(b.mats[i + 12], b.mats[i + 14], r, b.prop);
      }
    }
    let gone = 0;
    for (const name of order)
      for (const b of S.batches.values()) {
        if (b.prop !== name) continue;
        const out = [];
        for (let i = 0; i < b.mats.length; i += 16) {
          if (spent(SL[SL.length - 1])) yield;
          const x = b.mats[i + 12],
            z = b.mats[i + 14],
            r = R[name] * scaleOf(b.mats, i),
            reach = Math.ceil((r + big) / CELL),
            ci = Math.floor(x / CELL),
            cj = Math.floor(z / CELL);
          let hit = false;
          for (let a = -reach; a <= reach && !hit; a++)
            for (let c = -reach; c <= reach && !hit; c++) {
              const L = grid.get(key(ci + a, cj + c));
              if (!L) continue;
              for (let q = 0; q < L.length; q += 4)
                if (Math.hypot(L[q] - x, L[q + 1] - z) < (r + L[q + 2]) * k && !skip(name, L[q + 3])) {
                  hit = true;
                  break;
                }
            }
          if (hit) out.push(i);
          else {
            big = Math.max(big, r);
            put(x, z, r, name);
          }
        }
        for (let j = out.length - 1; j >= 0; j--) {
          b.mats.splice(out[j], 16);
          b.cols.splice((out[j] / 16) * 3, 3);
          S.count--;
          gone++;
        }
      }
    this.stats.keptOff = gone;
  }

  // ── the volcano ───────────────────────────────────────────────────────
  *_land() {
    const fol = this.occ.follow(9, 3),
      b = this.track.bounds;
    if (spent()) yield;
    const ring = this.feature('Caldera Ring');
    if (spent()) yield;
    const C = (this.C = circumcentre(this.frame(ring.u0 + 40).p, this.frame((ring.u0 + ring.u1) / 2).p, this.frame(ring.u1 - 40).p));
    if (spent()) yield;
    const ringY = (this.ringY = this.feat('Caldera Ring', 0.5).p.y);
    if (spent()) yield;
    const R = (this.R = Math.hypot(this.feat('Caldera Ring', 0.5).p.x - C.x, this.feat('Caldera Ring', 0.5).p.z - C.z));
    if (spent()) yield;
    this.lakeY = 46;
    if (this._spots) {
      this._spots.uSpotP.value[0].set(C.x, this.lakeY + 6, C.z, 345);
      this._spots.uSpotC.value[0].set(2.6, 0.3, 0.045);
      this._spots.uSpotN.value = 1;
    }
    yield;
    const wall = this.feature('Cinder Wall'),
      w0 = this.frame(wall.u0 - 55).p,
      w1 = this.frame(wall.u1 + 55).p;
    if (spent()) yield;
    const hop = this.feat('Lava Hop', 0.5),
      ht = new Vector3(hop.t.x, 0, hop.t.z).normalize();
    if (spent()) yield;
    this.hop = hop;
    yield;
    const height = (x, z) => {
      const W = fol.W(x, z),
        wk = smoothstep(W / 0.45);
      const n = fbm3(x * 0.004, 6.1, z * 0.004, 4),
        rid = ridged3(x * 0.0018, 2.3, z * 0.0018, 4);
      // away from the road: a scatter of black islands in the fire
      const isle = smoothstep((fbm3(x * 0.0011, 9, z * 0.0011, 3) - 0.47) / 0.1);
      const far = -8 + isle * (16 + rid * 80 + n * 30);
      let h = lerp(far, fol.H(x, z) - 3 + (n - 0.5) * 16 * (1 - wk * 0.65), wk);
      // the cone and its crater
      const r = Math.hypot(x - C.x, z - C.z);
      const rag = (n - 0.5) * 26 + (rid - 0.5) * 22;
      if (r > R - 12) h = Math.max(h, r > R + 12 ? ringY - 7 - (r - R - 12) * 0.5 + rag * smoothstep((r - R - 12) / 60) : ringY - 14);
      else
        h =
          lerp(this.lakeY - 12, ringY - 14, smoothstep(1 - (R - 12 - r) / 78)) + rag * 0.4 * smoothstep((R - 12 - r) / 50) * smoothstep(1 - (R - 12 - r) / 78);
      // keep the land off the Cinder Wall: the road there stands on edge
      {
        const dx = w1.x - w0.x,
          dz = w1.z - w0.z,
          t = clamp(((x - w0.x) * dx + (z - w0.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const d = Math.hypot(x - (w0.x + dx * t), z - (w0.z + dz * t));
        h = Math.min(h, w0.y - 15 + Math.max(0, d - 26) * 1.2);
      }
      // the Styx: a canyon straight down to the fire
      {
        const dx = x - hop.p.x,
          dz = z - hop.p.z,
          along = Math.abs(dx * ht.x + dz * ht.z + (n - 0.5) * 30),
          across = Math.abs(-dx * ht.z + dz * ht.x);
        h = lerp(h, -8, smoothstep(1 - along / 64) * smoothstep(1 - (across - 500) / 200));
      }
      return h;
    };
    if (spent()) yield;
    yield;
    this.land = yield* this._tilesSteps({
      x0: b.minX - 900,
      x1: b.maxX + 900,
      z0: b.minZ - 800,
      z1: b.maxZ + 800,
      size: 660,
      cell: 11.5,
      biome: 'basalt',
      height,
      clearance: 2.4,
      maxH: 300,
      uvScale: 1 / 420,
    });
    if (spent()) yield;
    yield;
    yield* this._piersSteps();
    if (spent()) yield;
    yield;
    // the lava lake in the crater
    const mat = (this.lakeMat = makeGroundMaterial('lava', this.ctx.sky.cubeRT.texture, this.sunDir, this.ctx.preset));
    if (spent()) yield;
    this.timeUniforms.push(mat.uniforms.uTime);
    if (spent()) yield;
    yield;
    const geo = new CircleGeometry(R - 30, 40);
    if (spent()) yield;
    geo.rotateX(-Math.PI / 2);
    if (spent()) yield;
    const lake = new Mesh(geo, mat);
    if (spent()) yield;
    lake.position.set(C.x, this.lakeY, C.z);
    if (spent()) yield;
    lake.matrixAutoUpdate = false;
    lake.updateMatrix();
    if (spent()) yield;
    this._lake = { x: C.x, z: C.z, r: R - 30 }; // (said to `liquids`, so its shore is dressed like the sea's)
    this.group.add(lake);
    if (spent()) yield;
    yield;
  }
  /**
   * The road's piers (see `pier` in the props): wherever the road runs nine metres or more above the ground, every 24 samples,
   * a footing on the ground, the shaft, its collars up its height, and the head set square to the deck, the tops of its
   * bearings in the deck's underside. (SceneryBase._pylonsSteps put one stretched shaft there.) The head is turned with the
   * deck (its bank and its slope); the shaft and footing stand plumb under the middle of the head's foot.
   */
  *_piersSteps(step = 24, minGap = 9) {
    if (spent()) yield;
    const t = this.track,
      gapClear = !!(this.ctx.theme && this.ctx.theme.gapClear),
      sc = this.sc;
    for (let u = 0, k = 0; u < t.count; u += step, k++) {
      if (spent(SL[4])) yield;
      if (k % 12 === 11) yield;
      const f = this.frame(u);
      if (f.n.y < 0.82 || f.kc > 1e-3) continue; // (banked or climbing harder than 35 degrees: not on a pier)
      if (gapClear && this._inGap(u, 14)) continue;
      // the deck's underside at the middle of the road; the deck's height over any point near it (its plane)
      const n = f.n,
        O = new Vector3(f.p.x - n.x * 1.25, f.p.y - n.y * 1.25, f.p.z - n.z * 1.25),
        Rh = new Vector3(f.r.x, 0, f.r.z).normalize(),
        Th = new Vector3(f.t.x, 0, f.t.z).normalize(),
        deckY = (x, z) => O.y - (n.x * (x - O.x) + n.z * (z - O.z)) / n.y,
        across = -(n.x * Rh.x + n.z * Rh.z) / n.y, // (how the deck rises along Rh)
        along = Math.abs((n.x * Th.x + n.z * Th.z) / n.y), // (and along the road, either way)
        ry = Math.atan2(f.t.x, f.t.z),
        w = Math.max(1, Math.min(1.3, f.hw / 11)), // (the crosshead as wide as the road wants)
        bank = -Math.atan(across), // (the rockers turn with the deck: the head's +x is -Rh)
        cb = Math.cos(bank),
        // each bearing: where it stands, and how high its pedestal's top must be for its rocker to meet the deck (its top
        // 5 cm into the deck's underside; where the road climbs, at the uphill edge of the shoe, so no edge stands clear)
        B = PIER.bearings.map((x) => {
          const bx = O.x - Rh.x * x * w,
            bz = O.z - Rh.z * x * w;
          return [bx, bz, deckY(bx, bz) + 0.05 + along * 0.73 - PIER.rocker * cb + 0.06];
        }),
        // the head: level, its girder's top 0.2 m under the lowest pedestal top
        G = Math.min(...B.map((b) => b[2])) - 0.2,
        hy = G - PIER.top,
        fy = hy - PIER.head,
        gr = this.groundAt(O.x, O.z, 0),
        base = gr - 1.5, // (the footing's base: a metre and a half down)
        s0 = base + PIER.foot - 0.2, // (the shaft: from inside the footing…)
        s1 = fy + 0.9; // (…to inside the capital)
      if (hy - gr < minGap || hy - gr > 400) continue;
      if (this.occ.roadAbove(f.p.x, f.p.z, 8) < f.p.y - 9) continue; // another piece of road is underneath
      sc.add('pierfoot', O.x, base, O.z, ry, 1);
      sc.add('pier', O.x, s0, O.z, ry, 1, null, s1 - s0);
      // collars: one every eighteen metres or so, evenly, none within three metres of either end
      const run = s1 - s0 - 7,
        nc = Math.max(0, Math.round(run / 18));
      for (let i = 1; i <= nc; i++) sc.add('piercollar', O.x, s0 + 3.5 + (run * i) / (nc + 1), O.z, ry, 1);
      sc.add('pierhead', O.x, hy, O.z, ry, w, null, 1, 0, 0, 1);
      for (const [bx, bz, top] of B) {
        sc.add('pierped', bx, G - 0.03, bz, ry, 1, null, top - G + 0.03);
        sc.add('pierrocker', bx, top - 0.06, bz, ry, 1, null, 1, 0, bank);
      }
    }
  }
  /** r14: the lava of the cave's pools, as the planet's lava (render/Lava.js): a disc at x, y, z of radius R, its rind at the
   *  bank; `_poolLava(null)` makes the one mesh of all of them. */
  _poolLava(x, y, z, R) {
    const L = this._pools || (this._pools = []);
    if (x !== null) {
      L.push([x, y, z, R]);
      return;
    }
    if (!L.length) return;
    const RING = [0, 0.3, 0.55, 0.75, 0.9, 1],
      N = 18,
      geos = [];
    L.forEach(([px, py, pz, R2], pi) => {
      const nv = 1 + (RING.length - 1) * N,
        pos = new Float32Array(nv * 3),
        nor = new Float32Array(nv * 3),
        uv = new Float32Array(nv * 2),
        fq = new Float32Array(nv * 2),
        idx = [];
      const put = (v, r, a) => {
        const w = 1 + (r > 0.95 ? 0.08 * Math.sin(a * 5 + pi) : 0),
          x = px + Math.cos(a) * r * R2 * w,
          z = pz + Math.sin(a) * r * R2 * w;
        pos.set([x, py, z], v * 3);
        nor.set([0, 1, 0], v * 3);
        uv.set([x * 9, z * 9], v * 2); // (plates of the skin a couple of metres across: the lake's are thirty)
        fq.set([Math.min(1, (1 - r) * 3.2), 0.2 + pi * 0.13], v * 2);
      };
      put(0, 0, 0);
      for (let i = 1; i < RING.length; i++) for (let j = 0; j < N; j++) put(1 + (i - 1) * N + j, RING[i], (j / N) * 6.2832);
      for (let j = 0; j < N; j++) idx.push(0, 1 + ((j + 1) % N), 1 + j);
      for (let i = 1; i < RING.length - 1; i++)
        for (let j = 0; j < N; j++) {
          const a = 1 + (i - 1) * N + j,
            b = 1 + (i - 1) * N + ((j + 1) % N),
            c = a + N,
            d = b + N;
          idx.push(a, b, d, a, d, c);
        }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(pos, 3));
      g.setAttribute('normal', new BufferAttribute(nor, 3));
      g.setAttribute('uv', new BufferAttribute(uv, 2));
      g.setAttribute('fq', new BufferAttribute(fq, 2));
      g.setIndex(idx);
      geos.push(g);
    });
    const uT = this._lavaT || (this._lavaT = { value: 0 });
    if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
    const m = new Mesh(joinRuns(geos), lavaFlowMaterial({ speed: 0.08 }, uT));
    m.matrixAutoUpdate = false;
    m.name = 'pool lava';
    this.group.add(m);
    this._pools = [];
  }
  /** True inside the footprint of the cave, so nothing tall is planted through its roof. */
  _inCave(x, z) {
    const c = this.caveLine;
    if (!c) return false;
    for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i].x - x) < 60 && Math.abs(c[i].z - z) < 60) return true;
    return false;
  }

  /**
   * WHERE A FALL COMES OUT OF THE ROCK (r13): over each head a brow of chilled crust, and round it the rock lit and spattered.
   * `heads`: [{ wH (half width at the head), L (height of its rounded cap), kind, ph }]; `onWall(h, s, u, off)`: the point `s`
   * metres across and `u` up from that head's foot of cap, `off` metres out of the rock. Used by the crater (`_caldera`) and by
   * every other fall (`_fireFallsDraw`).
   */
  _fallHeads(heads, onWall, uT) {
    const bp = [],
      bk = [],
      bu = [],
      bi = [],
      gp = [],
      gq = [],
      gi = [];
    for (const h of heads) {
      // the brow: rows inner foot (on the rock), inner top (out over the fire), outer edge (back on the rock)
      const N = 16,
        fm = Math.PI / 2 + 0.5,
        lw = Math.min(h.kind === 'river' ? 5.5 : h.kind === 'stream' ? 3.4 : 1.6, 0.45 * h.wH + 0.6),
        out = Math.min(h.kind === 'river' ? 2.4 : h.kind === 'stream' ? 1.6 : 0.9, 0.3 * h.wH + 0.4),
        b0 = bp.length / 3;
      for (let i = 0; i <= N; i++) {
        const f = -fm + (2 * fm * i) / N,
          sf = Math.sin(f),
          cf = Math.cos(f),
          taper = Math.abs(f) < Math.PI / 2 ? 1 : 1 - (0.7 * (Math.abs(f) - Math.PI / 2)) / (fm - Math.PI / 2),
          jit = 0.7 + 0.6 * Math.abs(Math.sin(i * 2.3 + h.ph * 17)),
          si = h.wH * 0.86 * sf,
          ui = h.L * 0.9 * cf,
          wo = lw * jit * taper;
        for (const [s, u, off, k] of [
          [si, ui, -0.3, 0],
          [si, ui, out * taper * (0.75 + 0.25 * jit), 1],
          [si + sf * wo, ui + cf * wo * 0.8, 0.1, 2],
        ]) {
          bp.push(...onWall(h, s, u, off));
          bk.push(k);
          bu.push(i * 2.3 + h.ph * 40, k);
        }
      }
      for (let i = 0; i < N; i++)
        for (let r = 0; r < 2; r++) {
          const a = b0 + i * 3 + r,
            b = a + 3;
          bi.push(a, b, a + 1, a + 1, b, b + 1);
        }
      // the light on the rock round it, with the spatter: a grid lying on the wall, half a metre out
      const NS = 10,
        NU = 10,
        Ws = h.wH * 1.9 + 8,
        Hu = h.L + h.wH * 1.1 + 18,
        Hd = h.wH * 0.7 + 8,
        g0 = gp.length / 3;
      for (let j = 0; j <= NU; j++)
        for (let i = 0; i <= NS; i++) {
          const qs = (i / NS) * 2 - 1,
            qu = (j / NU) * 2 - 1,
            s = qs * Ws,
            u = qu > 0 ? qu * Hu : qu * Hd;
          gp.push(...onWall(h, s, u, 0.6));
          gq.push(qs, qu, s, u, h.wH, h.L);
        }
      for (let j = 0; j < NU; j++)
        for (let i = 0; i < NS; i++) {
          const a = g0 + j * (NS + 1) + i,
            c = a + NS + 1;
          gi.push(a, c, a + 1, a + 1, c, c + 1);
        }
    }
    {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(bp), 3));
      g.setAttribute('aK', new BufferAttribute(new Float32Array(bk), 1));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(bu), 2));
      g.setIndex(bi);
      g.computeBoundingSphere();
      const m = new Mesh(
        g,
        new ShaderMaterial({
          uniforms: { uTime: uT, uLava: lavaTex() },
          side: DoubleSide,
          vertexShader: `attribute float aK; varying float vK; varying vec2 vU; varying vec3 vW;
            void main(){ vK = aK; vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; uniform sampler2D uLava; varying float vK; varying vec2 vU; varying vec3 vW;
            void main(){
              vec4 T = texture2D(uLava, vW.xz * 0.05 + vW.y * vec2(0.031, -0.023));
              vec4 F = texture2D(uLava, vW.xz * 0.17 + vW.y * vec2(-0.09, 0.07));
              float face = 1.0 - clamp(vK - 1.0, 0.0, 1.0);
              float lit = (1.0 - smoothstep(0.0, 1.0, vK)) * (0.8 + 0.2 * sin(uTime * 2.7 + vU.x));
              vec3 rind = vec3(0.035, 0.016, 0.017) * (0.5 + 0.9 * F.a) + vec3(0.07, 0.016, 0.008) * face;
              float crack = (1.0 - smoothstep(0.008, 0.03, abs(T.b - 0.5))) * mix(0.2, 1.0, face);
              vec3 c = rind + vec3(1.2, 0.2, 0.03) * crack * (0.7 + 0.3 * sin(uTime * 1.3 + T.a * 9.0));
              c = mix(c, vec3(2.6, 0.75, 0.12) * (0.7 + 0.5 * F.b), lit * 0.9);
              gl_FragColor = vec4(c, 1.0); }`,
        }),
      );
      m.matrixAutoUpdate = false;
      m.name = 'fall brow';
      m.userData.liquid = true;
      this.group.add(m);
    }
    {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(gp), 3));
      // (q: where in the patch, -1..1 across and down/up; then metres across and up from the head; the head's half width and cap)
      const nv = gq.length / 6,
        A = [new Float32Array(nv * 2), new Float32Array(nv * 2), new Float32Array(nv * 2)];
      for (let v = 0; v < nv; v++) for (let k = 0; k < 6; k++) A[k >> 1][v * 2 + (k & 1)] = gq[v * 6 + k];
      g.setAttribute('aQ', new BufferAttribute(A[0], 2));
      g.setAttribute('aM', new BufferAttribute(A[1], 2));
      g.setAttribute('aH', new BufferAttribute(A[2], 2));
      g.setIndex(gi);
      g.computeBoundingSphere();
      const m = new Mesh(
        g,
        new ShaderMaterial({
          uniforms: { uTime: uT },
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          side: DoubleSide,
          vertexShader: `attribute vec2 aQ, aM, aH; varying vec2 vQ, vM, vH;
            void main(){ vQ = aQ; vM = aM; vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; varying vec2 vQ, vM, vH;
            float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            void main(){
              float e = length(vQ), glow = pow(max(0.0, 1.0 - e), 2.2);
              // (hottest round the cap itself, where it comes out)
              vec2 c = vec2(vM.x / (vH.x + 4.0), (vM.y - vH.y * 0.4) / (vH.y + 9.0));
              float core = exp(-dot(c, c) * 2.2);
              float fl = 0.85 + 0.15 * sin(uTime * 2.1 + vM.x * 0.05);
              vec3 col = vec3(0.95, 0.15, 0.03) * (glow * 0.9 + core * 0.9) * fl;
              // the spatter: drops of fire thrown out on the rock, cooling (each comes and goes)
              vec2 cell = floor(vM / vec2(2.4, 2.0)), f = fract(vM / vec2(2.4, 2.0)) - 0.5;
              float r = h21(cell), t = fract(uTime * (0.05 + 0.08 * h21(cell + 7.0)) + r);
              float drop = smoothstep(0.2, 0.06, length(f * vec2(1.0, 0.4) + vec2(h21(cell + 3.0) - 0.5, t * 0.3) * 0.5));
              float sp = drop * step(0.93, r) * (1.0 - t) * (1.0 - smoothstep(0.3, 0.9, e));
              col += mix(vec3(0.9, 0.12, 0.02), vec3(3.4, 1.3, 0.3), 1.0 - t) * sp;
              gl_FragColor = vec4(col, 1.0); }`,
        }),
      );
      m.matrixAutoUpdate = false;
      m.renderOrder = 4;
      m.name = 'fall vent light';
      m.userData.liquid = true;
      this.group.add(m);
    }
  }
  /**
   * FIRE FALLING, OUTSIDE THE CRATER: the cave's firefalls, the falls down the Cinder Wall and the Styx's canyon. They were all
   * one prop, `lavafall`: seven lit cylinders before a dark block of rock, stretched to the drop (from the road in the cave
   * they read as "dark plain box pillars with one lit slit"; the owner, of the same prop in the crater: "what is with these
   * terrible glowing rectangles representing lava"). Now each is a real fall, made as `_caldera` makes the crater's: a path
   * walked from its vent to its foot, drawn by LavaRun.js `lavaCascade` with render/Lava.js `lavaFallMaterial` (one body at
   * its head, its plates drawn out as it gathers speed, torn into ropes lower down), the head narrow and sunk in the rock for
   * its first rows (a rounded tongue welling from the wall, no square top, no line of rocks over it), light on the rock behind
   * it, and where it lands a pool, a boil and sparks. The owner: "wider, bigger, more surface area .. better be spectacular
   * and visible": the narrowest of these is five metres across, the Styx's rivers twenty and more.
   * `_fireFall(set, kind, pts, halo, foot)` keeps one; `_fireFallsDraw(set)` draws a set (one district's) as one mesh a kind, so
   * a district out of view costs nothing.
   */
  _fireFall(set, kind, pts, into, halo = null, foot = null) {
    const F = (this._ff = this._ff || {}),
      S = F[set] || (F[set] = { river: [], stream: [], trickle: [], halos: [], feet: [], boils: [], heads: [] }),
      n = S.river.length + S.stream.length + S.trickle.length;
    // (its head: for its first five rows narrow and sunk in the rock (`into`: the way into the rock there), widening and rising
    //  out of it, as the crater's are)
    // (r13: and ROUNDED over the top: narrowing to a third at the head drew a point, "the falls keep their sharp tops". It keeps
    //  three quarters of its width there, and over it a cap of five rows curves in to nothing, sunk in the rock as it goes, so
    //  where it first shows is an arch of fire coming out of a joint, as the crater's do.)
    const q = pts.map((p, i) => {
      const hd = Math.min(1, i / 5),
        k = 2.6 * (1 - hd * hd * (3 - 2 * hd));
      return { x: p.x + into.x * k, y: p.y + into.y * k, z: p.z + into.z * k, w: p.w * (1 - k / 10) };
    });
    if (q.length > 2) {
      const a = q[0],
        b = q[1],
        ux = a.x - b.x,
        uy = a.y - b.y,
        uz = a.z - b.z,
        ul = Math.hypot(ux, uy, uz) || 1,
        L = Math.min(7, a.w * 0.8 + 1),
        cap = [];
      for (let k = 5; k >= 1; k--) {
        const h = (L * k) / 5,
          sink = 1.2 * (k / 5);
        cap.push({
          x: a.x + (ux / ul) * h + into.x * sink,
          y: a.y + (uy / ul) * h + into.y * sink,
          z: a.z + (uz / ul) * h + into.z * sink,
          w: a.w * Math.sqrt(Math.max(0.03, 1 - (k / 5.35) ** 2)),
        });
      }
      q.unshift(...cap);
      if (Math.abs(into.y) < 0.5) S.heads.push({ p: a, into, wH: a.w, L, kind, ph: (n * 0.618) % 1 }); // (a fall lying on the ground, the Styx's, has no wall to have a brow on)
    }
    S[kind].push(
      lavaCascade(q, { cols: kind === 'river' ? 14 : kind === 'stream' ? 10 : 6, stand: kind === 'trickle' ? 0.3 : 0.6, seed: (n * 0.37 + 0.11) % 1 }),
    );
    if (halo) S.halos.push(lavaCascade(halo, { cols: 2, stand: 0.35, seed: 0 }));
    if (foot) {
      S.feet.push(new Vector3(foot.x, foot.y + 0.6, foot.z));
      if (foot.boil) S.boils.push(foot);
    }
  }
  _fireFallsDraw(set) {
    const S = this._ff && this._ff[set];
    if (!S) return;
    const uT = this._lavaT || (this._lavaT = { value: 0 });
    if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
    const M = (this._ffMat = this._ffMat || {});
    for (const [kind, o] of [
      ['river', { speed: 0.9, tear: 300, lip: 45, wobble: 0.45, roll: 8, adv: 1, open: 0.5 }],
      ['stream', { speed: 1, tear: 190, lip: 22, wobble: 0.4, roll: 5, adv: 1, open: 0.46 }],
      ['trickle', { speed: 1.1, tear: 80, lip: 6, wobble: 0.25, roll: 2, adv: 1, open: 0.4 }],
    ]) {
      if (!S[kind].length) continue;
      // (the falls of the cave are short: their ropes tear sooner, or a twenty-metre fall is all one smooth body)
      // (and the Cinder Wall's: forty metres of fall that never tore was one smooth lit band down the columns, "tall thin
      //  orange-lit slots"; it comes apart into ropes half way down now)
      const key = kind + (set === 'deep' ? 'd' : set === 'wall' ? 'w' : '');
      if (!M[key])
        M[key] = lavaFallMaterial(
          set === 'deep' ? { ...o, tear: o.tear * 0.22, lip: o.lip * 0.3, roll: 1.5 } : set === 'wall' ? { ...o, tear: 32, lip: 7, roll: 3, open: 0.4 } : o,
          uT,
        );
      const m = new Mesh(joinRuns(S[kind]), M[key]);
      m.matrixAutoUpdate = false;
      m.name = 'falling fire';
      m.userData.liquid = true;
      m.renderOrder = 5;
      this.group.add(m);
    }
    // where each comes out of the rock: its brow of crust, the rock lit and spattered round it (`_fallHeads`; the wall is taken
    // as flat across a head, square to the way into the rock)
    if (S.heads.length)
      this._fallHeads(
        S.heads,
        (h, s, u, off) => {
          const ax = h.into.z,
            az = -h.into.x,
            al = Math.hypot(ax, az) || 1;
          return [h.p.x + (ax / al) * s - h.into.x * off, h.p.y + u - h.into.y * off, h.p.z + (az / al) * s - h.into.z * off];
        },
        uT,
      );
    if (S.halos.length) {
      // the rock behind it, red with its light (the crater's `fall light`: soft at both edges, so no rectangle shows)
      M.halo =
        M.halo ||
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          // (r13: it began at full strength in a straight line across and went on as one even band: on the Cinder Wall's flat face
          //  that was a lit rectangle. It comes up over its first ten metres, thins as the fall tears, and is broken by the rock.)
          uniforms: { uTime: uT, uLava: lavaTex() },
          vertexShader: `attribute vec2 fq; varying float vA; varying vec2 vU; varying vec3 vW; void main(){ vA = fq.x; vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; uniform sampler2D uLava; varying float vA; varying vec2 vU; varying vec3 vW;
              void main(){ float a = vA * vA * vA * (0.85 + 0.15 * sin(uTime * 2.3 + vU.y * 0.07));
                a *= smoothstep(0.0, 10.0, vU.y) * mix(1.0, 0.5, smoothstep(10.0, 60.0, vU.y));
                a *= 0.4 + 0.9 * texture2D(uLava, vec2(vW.x + vW.z, vW.y) * 0.021).b;
                gl_FragColor = vec4(vec3(0.95, 0.13, 0.02) * a, 1.0); }`,
        });
      const hm = new Mesh(joinRuns(S.halos), M.halo);
      hm.matrixAutoUpdate = false;
      hm.renderOrder = 4;
      hm.name = 'fall light';
      hm.userData.liquid = true;
      this.group.add(hm);
    }
    if (S.boils.length) {
      // where one goes into the sea of fire: the lava beaten white hot round it, a pool of light with no edge
      const pos = [],
        uv = [],
        idx = [];
      S.boils.forEach((q, k) => {
        const r = 6 + q.w * 2.2;
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          pos.push(q.x + u * r, q.y + 0.14, q.z + v * r);
          uv.push(u, v);
        }
        idx.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3);
      });
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      M.boil =
        M.boil ||
        new ShaderMaterial({
          uniforms: { uTime: uT },
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `precision highp float; uniform float uTime; varying vec2 vU; varying vec3 vW;
              void main(){ float r = length(vU); if (r > 1.0) discard;
                float ring = 0.5 + 0.5 * sin(r * 9.0 - uTime * 3.1 + vW.x * 0.3), k = (1.0 - r) * (1.0 - r);
                vec3 c = mix(vec3(2.4, 0.42, 0.04), vec3(4.6, 2.4, 0.7), k) * k * (0.7 + 0.3 * ring);
                gl_FragColor = vec4(c, 1.0); }`,
        });
      const boil = new Mesh(g, M.boil);
      boil.matrixAutoUpdate = false;
      boil.renderOrder = 4;
      boil.name = 'fall boil';
      boil.userData.liquid = true;
      this.group.add(boil);
    }
    // sparks thrown up where each lands
    if (S.feet.length)
      this._smoke(S.feet, {
        per: 6,
        color: [4.2, 1.5, 0.25],
        rise: set === 'deep' ? 9 : 14,
        spread: 3.5,
        size: 0.28,
        life: 1.8,
        wind: [0.8, 0.5],
        additive: true,
        alpha: 0.95,
        grow: 0.2,
        range: 500,
        seed: 91 + S.feet.length,
      });
    delete this._ff[set];
  }

  /**
   * NOTHING STANDS IN A FALL OF FIRE. Done once everything is placed: every strewn thing (basalt columns, spires, boulders,
   * crystals, vents …) whose footprint, up its height, takes in a point of any fall (the crater's and the others: every mesh
   * called 'falling fire') is taken out. (Columns were seen standing in the crater's falls: the falls are meshes, and the
   * props' own keep-off rule knows only props.)
   */
  *_fallsClear() {
    if (spent()) yield;
    const CELL = 16,
      grid = new Map(),
      key = (i, j) => i * 100003 + j;
    for (const m of this.group.children) {
      if (m.name !== 'falling fire' || !m.geometry) continue;
      const p = m.geometry.attributes.position.array;
      for (let v = 0; v < p.length; v += 3) {
        const c = key(Math.floor(p[v] / CELL), Math.floor(p[v + 2] / CELL));
        let a = grid.get(c);
        if (!a) grid.set(c, (a = []));
        a.push(p[v], p[v + 1], p[v + 2]);
      }
      if (spent(SL[SL.length - 1])) yield;
    }
    if (!grid.size) return;
    const strewn = new Set(['columns', 'spire', 'boulder', 'geode', 'obelisk', 'egg', 'fumarole', 'geyser', 'ruin', 'chartree', 'banner']),
      S = this.sc;
    let gone = 0;
    for (const b of S.batches.values()) {
      if (!strewn.has(b.prop)) continue;
      for (let i = b.mats.length - 16; i >= 0; i -= 16) {
        if (spent(SL[SL.length - 1])) yield;
        const sc = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]),
          x = b.mats[i + 12],
          y = b.mats[i + 13],
          z = b.mats[i + 14],
          r = (FOOT[b.prop] || 3) * sc + 1.5,
          y0 = y - 3,
          y1 = y + (FOOT[b.prop] || 3) * sc * 4 + 4,
          n = Math.ceil(r / CELL);
        let hit = false;
        for (let a = -n; a <= n && !hit; a++)
          for (let c = -n; c <= n && !hit; c++) {
            const L = grid.get(key(Math.floor(x / CELL) + a, Math.floor(z / CELL) + c));
            if (!L) continue;
            for (let q = 0; q < L.length; q += 3)
              if (L[q + 1] > y0 && L[q + 1] < y1 && Math.hypot(L[q] - x, L[q + 2] - z) < r) {
                hit = true;
                break;
              }
          }
        if (!hit) continue;
        b.mats.splice(i, 16);
        b.cols.splice((i / 16) * 3, 3);
        S.count--;
        gone++;
      }
    }
    // (nor in the crater: what the strewing set down on the floor of the lake stood up through the fire as black spikes)
    if (this.C)
      for (const b of S.batches.values()) {
        if (!strewn.has(b.prop)) continue;
        for (let i = b.mats.length - 16; i >= 0; i -= 16) {
          if (Math.hypot(b.mats[i + 12] - this.C.x, b.mats[i + 14] - this.C.z) > this.R - 14 || b.mats[i + 13] > this.ringY - 40) continue;
          b.mats.splice(i, 16);
          b.cols.splice((i / 16) * 3, 3);
          S.count--;
          gone++;
        }
      }
    this.stats.fallsCleared = gone;
  }

  // ── Glowstone Deep: the road goes under the mountain ──────────────────
  *_cave() {
    if (spent()) yield;

    const sc = this.sc.group('deep'),
      f = this.feature('Glowstone Deep'),
      rng = makeRng(141);
    if (spent()) yield;
    const u0 = f.u0 - 116,
      u1 = f.u1 - 3,
      K = 18,
      STEP = 4;
    const pos = [],
      cin = [],
      cout = [],
      idx = [],
      line = [],
      rings = [];
    for (let u = u0, r = 0; u <= u1; u += STEP, r++) {
      if (spent(SL[0])) yield;
      const fr = this.frame(u),
        T = new Vector3(fr.t.x, 0, fr.t.z).normalize(),
        X = new Vector3().crossVectors(new Vector3(0, 1, 0), T);
      const mouth = Math.max(0, 1 - Math.min(u - u0, u1 - u) / (STEP * 5)),
        flare = 1 + mouth * 0.45;
      line.push(fr.p);
      rings.push({ p: fr.p, T, X, hw: fr.hw });
      for (let k = 0; k <= K; k++) {
        if (spent(SL[1])) yield;
        const a = (k / K) * Math.PI,
          n = fbm3(Math.cos(a) * 2.4 + 9, a * 1.9 + u * 0.045, u * 0.06, 3),
          n2 = fbm3(u * 0.02, a * 0.8, 3.3, 2);
        const wide = Math.max(0, fr.hw - 9); // the cavern is as much bigger as the road through it is wider
        // (r15, the cave-mouth mound: "a dark faceted lump". Crags a few metres deep on the scale of the facets, so the hill over
        //  the cave breaks into ledges and knuckles of rock instead of a smooth swelling)
        const n3 = fbm3(Math.cos(a) * 6.5 + 2, a * 5.2 + u * 0.23, u * 0.19, 2),
          R = (33 + wide * 1.05 + (n - 0.5) * 24 + (n2 - 0.5) * 14 + (n3 - 0.5) * 9) * flare,
          H = (27 + wide * 0.5 + (n - 0.5) * 18 + (n2 - 0.5) * 16 + (n3 - 0.5) * 8) * flare;
        const edge = k === 0 || k === K;
        const lx = Math.cos(a) * R + (rng() - 0.5) * 2,
          ly = edge ? -14 : Math.sin(a) * H + 2 + (rng() - 0.5) * 2;
        pos.push(fr.p.x + X.x * lx, fr.p.y + ly, fr.p.z + X.z * lx);
        const sh = 0.5 + n * 0.9;
        cin.push(0.02 * sh, 0.012 * sh, 0.026 * sh);
        // (r15: the island's own rock, a warm dark basalt with lighter knuckles, ash on the upper slopes; it was 0.05-0.12 and blue:
        //  near black, "a dark faceted lump" against the land round it)
        const oc = 0.1 + n * 0.08 + (n3 - 0.5) * 0.06 + Math.max(0, Math.sin(a)) * 0.02; // (0.15+ read beige on the sunlit top)
        cout.push(oc * 1.05, oc * 0.9, oc * 0.8);
      }
      if (r > 0)
        for (let k = 0; k < K; k++) {
          if (spent()) yield;
          const A = (r - 1) * (K + 1) + k,
            B = A + 1,
            C = A + K + 1,
            D = C + 1;
          idx.push(A, B, C, B, D, C);
        }
    }
    if (spent()) yield;
    this.caveLine = line;
    yield;
    const nr = rings.length,
      tintAt = (r, k, c, amt) => {
        for (let dr = -2; dr <= 2; dr++)
          for (let dk = -2; dk <= 2; dk++) {
            const rr = r + dr,
              kk = k + dk;
            if (rr < 0 || rr >= nr || kk < 0 || kk > K) continue;
            const w = amt / (1 + dr * dr + dk * dk),
              o = (rr * (K + 1) + kk) * 3;
            cin[o] += c.r * w;
            cin[o + 1] += c.g * w;
            cin[o + 2] += c.b * w;
          }
      };
    if (spent()) yield;
    const col = new Color(),
      V = new Vector3(),
      Y = new Vector3(),
      Z = new Vector3();
    // (every crystal is a lamp too: see CAVE_LIGHT)
    const lamps = (this.glowLights = []),
      lc = new Color(),
      lamp = (kind, x, y, z, tint, power, k) => {
        // (its light in its own colour, deepened: a pale crystal throws a coloured light, and many of them together still do)
        lc.set(tint);
        const m = Math.max(lc.r, lc.g, lc.b, 1e-3),
          q = (v) => Math.pow(v / m, 1.3) * power;
        lamps.push({ kind, x, y, z, r: q(lc.r), g: q(lc.g), b: q(lc.b), k, reach: CAVE_LIGHT.reach[kind] });
      };
    // crystals on every surface, each lighting the rock around it
    if (spent()) yield;
    for (let i = 0; i < 420 * this.density; i++) {
      if (spent(SL[2])) yield;
      const r = 1 + Math.floor(rng() * (nr - 2)),
        k = 1 + Math.floor(rng() * (K - 1)),
        o = (r * (K + 1) + k) * 3,
        R = rings[r];
      V.set(pos[o], pos[o + 1], pos[o + 2]);
      Y.set(R.p.x - V.x, R.p.y + 7 - V.y, R.p.z - V.z).normalize();
      Z.crossVectors(R.T, Y).normalize();
      const tint = CRYSTAL[(Math.floor(r / 9) + (rng() < 0.3 ? 1 : 0) + (k > K / 2 ? 2 : 0)) % CRYSTAL.length];
      // never longer than the gap to the road: these grow towards it
      const room = Math.hypot(R.p.x - V.x, R.p.y + 3 - V.y, R.p.z - V.z) - (R.hw + 6),
        s = Math.min(rng.range(0.5, 1.5), room / 13);
      if (s < 0.3) continue;
      // (r17: none on the walls of the first and last five rings: the mouths' rock faces close those off now, and a crystal there
      //  stuck out through the face. Skipped after its numbers are drawn, so nothing else in the cave moves)
      if (r < 5 || r > nr - 6) continue;
      sc.addBasis(
        'geode',
        V.x + Y.x * 0.6,
        V.y + Y.y * 0.6,
        V.z + Y.z * 0.6,
        new Vector3().crossVectors(Y, Z),
        Y.clone(),
        Z.clone(),
        s,
        s * rng.range(0.9, 1.25),
        s,
        tint,
      );
      tintAt(r, k, col.set(tint), CAVE_LIGHT.rock * s);
      {
        const up = 0.6 + 4.4 * s; // (the middle of the spray: its shafts are up to ten metres at scale 1)
        lamp('wall', V.x + Y.x * up, V.y + Y.y * up, V.z + Y.z * up, tint, CAVE_LIGHT.wall * s, 2.5 + 3 * s);
      }
    }
    // crystals crowding the roadside too
    if (spent()) yield;
    for (let r = 2; r < nr - 2; r++) {
      if (spent(SL[20])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (rng() < 0.45) continue;
        const R = rings[r],
          d = R.hw + rng.range(8, 16),
          x = R.p.x + R.X.x * side * d,
          z = R.p.z + R.X.z * side * d,
          gy = this.groundAt(x, z) - 0.4,
          ry = rng() * 6.283, // (the numbers drawn in the order they always were: the cave's layout is unchanged)
          k = rng.range(0.5, 1.1),
          tint = CRYSTAL[(Math.floor(r / 9) + 3) % CRYSTAL.length],
          sy = rng.range(0.5, 1.2);
        sc.add('geode', x, gy, z, ry, k, tint, sy, rng.range(-0.25, 0.25), rng.range(-0.25, 0.25));
        lamp('side', x, gy + 4.5 * sy, z, tint, CAVE_LIGHT.side * k, 1.7 + 2.55 * k);
      }
    }
    // FIREFALLS OUT OF THE WALLS, each into its own pool. (They were the `lavafall` prop: a dark block of rock as tall as the
    // drop with seven lit ropes before it, which from the road read as "dark plain box pillars with one lit slit".) Each wells
    // out of a fissure a third of the way up the cavern's side, a rounded tongue sunk in the rock, curls over the lip and falls
    // clear of the wall below (the wall leans out under it) into its pool, lighting the rock round it. See `_fireFall`.
    if (spent()) yield;
    for (let r = 6, n = 0; r < nr - 5; r += 9, n++) {
      if (spent(SL[3])) yield;
      const side = n % 2 ? 1 : -1,
        k = side > 0 ? 3 : K - 3,
        o = (r * (K + 1) + k) * 3,
        R = rings[r];
      // (how far out from the road's middle, on this side, a corner of the shell is)
      const lat = (rr, kk) => {
        const v = (rr * (K + 1) + kk) * 3,
          Q = rings[rr];
        return ((pos[v] - Q.p.x) * Q.X.x + (pos[v + 2] - Q.p.z) * Q.X.z) * side;
      };
      // THE WALL'S LINE ON THIS RING, foot to fissure: for each corner up the side, its height and how far out it is (the nearest
      // of this ring and the two beside it, as the fall is wider than the rings are apart). The fall LIES ON IT: seen first as a
      // pillar of fire standing clear of the rock, it read as a lit monolith in front of the wall.
      const wall = [];
      for (let j = 0; j <= 5; j++) {
        const kk = side > 0 ? j : K - j,
          v = (r * (K + 1) + kk) * 3;
        wall.push({ y: pos[v + 1], d: Math.min(lat(r - 1, kk), lat(r, kk), lat(r + 1, kk)) });
      }
      const wallAt = (y) => {
        for (let j = 0; j < wall.length - 1; j++)
          if (y <= wall[j + 1].y) {
            const t = clamp((y - wall[j].y) / Math.max(0.01, wall[j + 1].y - wall[j].y), 0, 1);
            return lerp(wall[j].d, wall[j + 1].d, t);
          }
        return wall[wall.length - 1].d;
      };
      const at = (d) => ({ x: R.p.x + R.X.x * side * d, z: R.p.z + R.X.z * side * d }),
        // (r13: out of the wall where it begins to lean over into the roof, not a third of the way up: from the seat a fall that
        //  began low read as a lit pillar with a rounded top standing by the road, "tombstones"; begun high, the rock it comes
        //  out of is over it and round it, and it is seen to come from somewhere)
        top = lerp(wall[4].y, wall[5].y, 0.6),
        gF = at(wallAt(R.p.y) - 3),
        g = this.groundAt(gF.x, gF.z);
      if (top - g < 9 || wallAt(g) - 6 < R.hw + 6 || wallAt(top) < R.hw + 4) continue;
      const w = rng.range(3.4, 5),
        pts = [],
        out = { x: R.X.x * side, y: 0, z: R.X.z * side };
      // down the wall from its fissure, a point every two metres of height, standing a little off the rock; at the foot it
      // runs out over the floor into its pool
      // (the wall goes back from the road under the fissure: where it does, the fire leaves it and falls plumb, a hand's
      //  breadth nearer the road each row, never further, so its heaped face is always the road's side; the rock round it is
      //  lit by `tintAt` below)
      const steps = Math.max(5, Math.ceil((top - g) / 2));
      let d = wallAt(top) - 0.35;
      for (let j = 0; j <= steps; j++) {
        const y = top - ((top - g - 0.3) * j) / steps;
        d = Math.min(wallAt(y) - 0.35, d - 0.05);
        const p = at(d);
        pts.push({ x: p.x, y, z: p.z, w: w * (1 + (0.3 * j) / steps) });
      }
      const dFoot = wallAt(g),
        f1 = at(dFoot - 3),
        f2 = at(dFoot - 6);
      pts.push({ x: f1.x, y: g - 0.1, z: f1.z, w: w * 1.35 }, { x: f2.x, y: g - 0.5, z: f2.z, w: w * 1.3 });
      this._fireFall('deep', 'stream', pts, out, null, { x: f2.x, y: g, z: f2.z });
      const dF = dFoot - 3;
      const pc = at(dF - 4);
      {
        const ry = rng() * 6,
          k = rng.range(0.75, 1.0);
        sc.add('lavapool', pc.x, g + 0.4, pc.z, ry, k);
        this._poolLava(pc.x, g + 0.4 + 0.3 * k, pc.z, 8.4 * k);
      }
      // the rock round it lit red: about the fissure, down the wall under it, and the floor at its foot
      tintAt(r, k, col.setRGB(1, 0.3, 0.04), 0.22);
      tintAt(r, side > 0 ? 1 : K - 1, col, 0.16);
      tintAt(r, side > 0 ? 5 : K - 5, col, 0.08);
    }
    // THE MOUTHS (r17). The shell was a half-tube cut off square at each end: from the road before it, and from the drone, the
    // whole cross-section was open, so its far roof and walls, dark and unlit, filled the outline of the hill and read as the
    // hill's own face: a flat dark slab with the cave's crystals stuck on it, the opening no smaller than the hill. Now each end
    // is closed by a face of the same rock from the shell's rim in to a ragged arch about three fifths of its size (the road
    // through it has room to spare): the hill has a face, and the mouth is a hole in it. In the same geometry as the shell (lit
    // outside, the dark inner rock from within): no draw added.
    {
      const mr = makeRng(4242),
        e1 = new Vector3(),
        e2 = new Vector3(),
        nn = new Vector3();
      for (const [r, sgn] of [
        [0, -1],
        [nr - 1, 1],
      ]) {
        const R = rings[r],
          b0 = pos.length / 3;
        // (four rows from the rim in to the arch, each a little further into the hill and broken up: a craggy funnel of rock, not a
        //  flat wall; with flat shading every facet takes the light its own way)
        const ROWS = [0, 0.33, 0.68, 1],
          NRW = ROWS.length;
        for (let k = 0; k <= K; k++) {
          const v = (r * (K + 1) + k) * 3,
            lx = (pos[v] - R.p.x) * R.X.x + (pos[v + 2] - R.p.z) * R.X.z,
            ly = pos[v + 1] - R.p.y,
            edge = k === 0 || k === K,
            f = 0.56 + 0.1 * mr() + 0.05 * Math.sin(k * 1.7 + r);
          for (let j = 0; j < NRW; j++) {
            const t = ROWS[j],
              mid = j > 0 && j < NRW - 1,
              ft = 1 - t * (1 - f) + (mid ? (mr() - 0.5) * 0.12 : 0),
              ix = lx * ft,
              iy = edge ? ly : 2 + (ly - 2) * ft,
              dz = -sgn * (Math.pow(t, 0.8) * 16 + (mid ? (mr() - 0.5) * 6 : 0)); // (into the hill)
            if (j === 0) pos.push(pos[v], pos[v + 1], pos[v + 2]);
            else pos.push(R.p.x + R.X.x * ix + R.T.x * dz, R.p.y + iy, R.p.z + R.X.z * ix + R.T.z * dz);
            const ci = 1 + 0.3 * t;
            cin.push(cin[v] * ci, cin[v + 1] * ci, cin[v + 2] * ci);
            if (j === 0) cout.push(cout[v], cout[v + 1], cout[v + 2]);
            else {
              const oc = 0.085 + 0.06 * mr() - 0.02 * t;
              cout.push(oc * 1.05, oc * 0.9, oc * 0.8);
            }
          }
        }
        // (each triangle wound so that its front looks out of the mouth: the shell draws it from outside, the inner rock from within)
        const tri = (a, b, c) => {
          e1.set(pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]);
          e2.set(pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]);
          nn.crossVectors(e1, e2);
          if (nn.x * R.T.x + nn.z * R.T.z > 0 === sgn > 0) idx.push(a, b, c);
          else idx.push(a, c, b);
        };
        for (let k = 0; k < K; k++)
          for (let j = 0; j < NRW - 1; j++) {
            const a0 = b0 + k * NRW + j,
              a1 = a0 + 1,
              c0 = a0 + NRW,
              c1 = c0 + 1;
            tri(a0, c0, a1);
            tri(c0, c1, a1);
          }
      }
    }
    const nKids = this.group.children.length;
    this._fireFallsDraw('deep');
    this._poolLava(null);
    this._caveOwn = this.group.children.slice(nKids); // (r14: drawn only near the cave, `_caveCull`)
    if (spent()) yield;
    const mk = (colors) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      g.computeBoundingBox();
      return g;
    };
    if (spent()) yield;
    const shell = new Mesh(mk(cout), (this.caveMat = this.gfx.register(this.terrainMat.clone())));
    this._lifeInstalls.push(heatGlow(this.caveMat, { level: 0, reach: 4.2, grain: true })); // (the same rock inside the mountain)
    if (spent()) yield;
    this.caveMat.emissiveMap = null;
    this.caveMat.emissiveIntensity = 0;
    shell.castShadow = true;
    shell.receiveShadow = true;
    shell.matrixAutoUpdate = false;
    yield;
    // inside it is not lit at all: what you see is what the crystals and the fire give it
    const inner = new Mesh(mk(cin), new MeshBasicMaterial({ vertexColors: true, side: BackSide, toneMapped: true }));
    // (r16: the wall nearest the car "read as flat panels like tiled concrete": each facet one even colour. Its colours are
    //  those of round 14, to the third decimal (mean 0.079 / 0.042 / 0.053 then and now): what it lacked was relief. Rock on the
    //  scale of a metre is drawn INTO it from where each pixel is: knuckles and hollows, a light from the crystals on the
    //  knuckles' upper sides, hollows darker, finer grain; gone beyond 120 m where it would only shimmer. No draw added.)
    inner.material.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRw = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vRw;
          float rkH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          float rkN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(rkH(i), rkH(i + vec3(1, 0, 0)), f.x), mix(rkH(i + vec3(0, 1, 0)), rkH(i + vec3(1, 1, 0)), f.x), f.y),
                       mix(mix(rkH(i + vec3(0, 0, 1)), rkH(i + vec3(1, 0, 1)), f.x), mix(rkH(i + vec3(0, 1, 1)), rkH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
          float rkF(vec3 p) { return rkN(p * 0.33) * 0.5 + rkN(p * 0.9) * 0.32 + rkN(p * 2.6) * 0.18; }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            float far = smoothstep(60.0, 120.0, distance(vRw, cameraPosition));
            float h = rkF(vRw), hu = rkF(vRw + vec3(0.0, 0.45, 0.0)), hx = rkF(vRw + vec3(0.45, 0.0, 0.3));
            float lit = clamp(0.5 + (hu - h) * 4.0 + (hx - h) * 1.5, 0.0, 1.0);   // (the knuckles' upper sides catch the light)
            float k = mix(0.55 + 0.75 * h, 1.0, far) * mix(0.7 + 0.6 * lit, 1.0, far);
            diffuseColor.rgb *= k;
          }`,
        );
    };
    inner.material.customProgramCacheKey = () => 'caveRock';
    if (spent()) yield;
    inner.matrixAutoUpdate = false;
    yield;
    this.group.add(shell, inner);
    this._caveOwn.push(inner); // (its back faces are drawn from outside too, under the shell)
    if (spent()) yield;
    yield;
    // and from the middle of the roof, the big ones: geodes hanging like chandeliers, some of them a burst of three. Each
    // stops well above anything a car can reach
    // No two hang alike: each is turned about its own axis and leans a little, the long ones least. The biggest are the
    // tiered chandeliers; the rest are sprays
    const hr = makeRng(977),
      hang = (prop, x, y, z, R, lx, lt, sx, sy, tint) => {
        const Y = new Vector3(0, -1, 0).addScaledVector(R.X, lx).addScaledVector(R.T, lt).normalize(),
          mid = 8 * sy, // (its light from low on it, where its points are)
          X0 = new Vector3().copy(R.X).addScaledVector(Y, -R.X.dot(Y)).normalize(),
          Z0 = new Vector3().crossVectors(X0, Y),
          a = hr() * 6.283;
        lamp('roof', x + Y.x * mid, y + Y.y * mid, z + Y.z * mid, tint, CAVE_LIGHT.roof * Math.sqrt(sx * sy) * (prop === 'geode' ? 1 : 1.4), 3.4 + 2.1 * sy);
        const X = X0.multiplyScalar(Math.cos(a)).addScaledVector(Z0, Math.sin(a));
        sc.addBasis(prop, x, y, z, X, Y, new Vector3().crossVectors(X, Y), sx, sy, sx, tint);
      };
    if (spent()) yield;
    let big = 0;
    for (let r = 5; r < nr - 5; r += 3) {
      if (spent(SL[21])) yield;
      for (const half of r % 2 ? [0] : [0, 1]) {
        if (spent()) yield;
        const R = rings[r],
          k = half ? 10 + Math.floor(rng() * 4) : 5 + Math.floor(rng() * 5),
          v = (r * (K + 1) + k) * 3,
          room = pos[v + 1] - R.p.y - 12;
        if (room < 11) continue;
        const len = Math.min(room, rng.range(18, 34)),
          grand = len > 25.5,
          sy = len / 10.6,
          sx = sy * (grand ? hr.range(0.85, 1.05) : rng.range(0.8, 1.2)),
          tint = CRYSTAL[(Math.floor(r / 10) + (rng() < 0.4 ? 2 : 0) + half) % CRYSTAL.length];
        const la = hr() * 6.283,
          lm = grand ? hr.range(0.03, 0.14) : hr.range(0.08, 0.34);
        // (the roof it hangs from, lit by it: they hung in the dark with no roof to be seen behind them and read as floating, CIN-G6)
        {
          const ca = inner.geometry.attributes.color,
            tc = col.set(tint),
            amt = grand ? 0.16 : 0.09;
          for (let dr = -3; dr <= 3; dr++)
            for (let dk = -3; dk <= 3; dk++) {
              const rr = r + dr,
                kk = k + dk;
              if (rr < 0 || rr >= nr || kk < 0 || kk > K) continue;
              const w = amt / (1 + 0.6 * (dr * dr + dk * dk)),
                o = rr * (K + 1) + kk;
              ca.setXYZ(o, ca.getX(o) + tc.r * w, ca.getY(o) + tc.g * w, ca.getZ(o) + tc.b * w);
            }
          ca.needsUpdate = true;
        }
        hang(
          grand ? (big++ % 2 ? 'chandelier_b' : 'chandelier_a') : 'geode',
          pos[v],
          pos[v + 1] + 1.2,
          pos[v + 2],
          R,
          Math.cos(la) * lm,
          Math.sin(la) * lm,
          sx,
          sy,
          tint,
        );
        if (r % 9 < 3 && !half)
          for (const [dx, dt2, q] of [
            [0.5, 0.2, 0.72],
            [-0.4, -0.35, 0.6],
          ])
            hang(
              'geode',
              pos[v] + R.X.x * dx * 4,
              pos[v + 1] + 1.2,
              pos[v + 2] + R.X.z * dx * 4,
              R,
              dx + hr.range(-0.12, 0.12),
              dt2 + hr.range(-0.12, 0.12),
              sx * q,
              sy * q * hr.range(0.85, 1.15),
              CRYSTAL[(Math.floor(r / 10) + 1) % CRYSTAL.length],
            );
      }
    }
    if (spent()) yield;
    yield;
    // the crystals' light on the road (CAVE_LIGHT, `_caveRoadLight`): HELD BACK by the coordinator, 17 December. As built it
    // lifted the whole road to one even grey-mauve instead of pools of each crystal's colour, which is the flat, greyed look
    // the owner rejects ("we want to work to bold colors and away from neutral greyed out bland lighting"). Redo as pools.
    // yield* this._caveRoadLight(u0, u1);
    // signs of it outside: crystal breaking the surface round both mouths
    for (const R of [rings[0], rings[nr - 1]]) {
      if (spent(SL[22])) yield;
      for (let i = 0; i < 26; i++) {
        if (spent()) yield;
        const a = rng() * 6.283,
          d = rng.range(30, 110),
          x = R.p.x + Math.cos(a) * d,
          z = R.p.z + Math.sin(a) * d,
          y = this.groundAt(x, z),
          k = rng.range(0.9, 2.0); // (it reached 3.4, and stood five metres off the road whatever its size: "very big and close to road")
        // (and the bigger it is the further from the road it stands: at s 5340 one of 2.4 still filled the right of the screen)
        if (this.occ.free(x, z, 4 * k + 6, y, y + 7 * k) && !this.roadNear(x, y - 10, y + 20, z, 10 + 7 * k))
          sc.add('geode', x, y - 0.4, z, a, k, rng.pick(CRYSTAL), k * rng.range(1.0, 1.3), rng.range(-0.4, 0.4), rng.range(-0.4, 0.4));
      }
    }
    if (spent()) yield;
    this._hover(u0 - 40, 1, 30, 8);
    if (spent()) yield;
    yield;
  }

  /**
   * THE CRYSTALS' LIGHT ON GLOWSTONE DEEP'S ROAD (b3, 17 December). The road through the cave took no light from them: lit
   * only by its kerbs and the sky's faint fill, it was one even grey under a roof of glowing crystal. Now the light of every
   * crystal (`glowLights`, CAVE_LIGHT) is worked out once, at the road's corners every 4 m along and 5 m across, each by how
   * far the crystal is and how squarely the road faces it, and laid on the road as a skin added to what is there (as
   * Solstice's `_canyonLight`): pools of each crystal's colour under the hanging ones and along the edges by the roadside
   * ones, darker between. One draw, drawn only with the rest of the cave (`_caveOwn`); its strength is the material's colour.
   */
  *_caveRoadLight(u0, u1) {
    const L = this.glowLights,
      t = this.track;
    if (!L || !L.length) return;
    const n = t.count,
      p = new Vector3(),
      nn = new Vector3(),
      NA = 16,
      rows = [];
    for (let u = u0; u <= u1; u += 2) {
      if (spent()) yield;
      const i = ((Math.round(u) % n) + n) % n,
        w = t.halfWidth[i],
        kc = t.kc[i],
        span = kc > 1e-4 ? Math.min(w, Math.PI / kc) : w,
        row = [];
      for (let a = 0; a <= NA; a++) {
        sectionPoint(t, i, -span + (2 * span * a) / NA, 0.06, p, nn);
        let r = 0,
          g = 0,
          b = 0;
        for (const l of L) {
          const lx = l.x - p.x,
            ly = l.y - p.y,
            lz = l.z - p.z;
          if (Math.abs(lx) > l.reach || Math.abs(lz) > l.reach) continue;
          const d = Math.hypot(lx, ly, lz);
          if (d > l.reach || d < 0.01) continue;
          const face = Math.max(0, (nn.x * lx + nn.y * ly + nn.z * lz) / d),
            e = (face * (1 - smoothstep((d - 0.6 * l.reach) / (0.4 * l.reach)))) / (1 + (d / l.k) ** 2);
          r += l.r * e;
          g += l.g * e;
          b += l.b * e;
        }
        const k = CAVE_LIGHT.road;
        row.push([p.x, p.y, p.z, r * k, g * k, b * k]);
      }
      rows.push(row);
    }
    const pos = [],
      col = [];
    for (let r = 0; r + 1 < rows.length; r++)
      for (let a = 0; a < NA; a++) {
        const A = rows[r][a],
          B = rows[r][a + 1],
          C = rows[r + 1][a + 1],
          D = rows[r + 1][a];
        for (const V of [A, B, C, A, C, D]) {
          pos.push(V[0], V[1], V[2]);
          col.push(V[3], V[4], V[5]);
        }
      }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.computeBoundingSphere();
    const m = new Mesh(
      g,
      new MeshBasicMaterial({
        vertexColors: true,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        fog: false, // (added light: fog would add the fog's colour to the road instead)
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      }),
    );
    m.matrixAutoUpdate = false;
    m.renderOrder = 3;
    this.group.add(m);
    this._caveOwn.push(m);
    this._caveRoad = m;
    this.stats.caveRoadLight = pos.length / 9;
  }

  onSky(tex) {
    if (this.lakeMat) this.lakeMat.uniforms.uSky.value = tex;
  }

  // ── 1 · Forgegate ─────────────────────────────────────────────────────
  *_forge() {
    if (spent()) yield;

    const sc = this.sc.group('forge'),
      rng = makeRng(13);
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    yield;
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[23])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 10),
          z = f.p.z + f.r.z * side * (f.hw + 10),
          ry = Math.atan2(-f.r.x * side, -f.r.z * side);
        // THE FRONT ROW LEVEL WITH THE ROAD. (The owner: the start's stands stood ten metres below the raised deck, and nobody in
        // them could see the race.) The stand's floor a metre under the road, so the first row sits at the road's height and
        // looks over the parapet onto it; where the ground falls away under it, a podium from the ground up (`anvilbase`), with a
        // stair up its back where it is low and doorways at its foot where it is tall.
        const c = Math.cos(ry),
          sn = Math.sin(ry),
          at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
        let gmin = Infinity,
          gmax = -Infinity;
        for (const lx of [-24.8, 0, 24.8])
          for (const lz of [2.8, -9.5, -21.8]) {
            const [px, pz] = at(lx, lz),
              h = this.groundAt(px, pz);
            gmin = Math.min(gmin, h);
            gmax = Math.max(gmax, h);
          }
        const y = Math.max(f.p.y - 1.0, gmax + 0.6),
          rise = y - gmin;
        this._stand('anvilstand', x, y, z, ry);
        sc.add('anvilbase', x, gmin - 1.5, z, ry, 1, null, y - 0.6 - (gmin - 1.5));
        if (rise > 4.5) {
          sc.add('anvilfoot', x, gmin, z, ry, 1);
          const nb = Math.floor((rise - 4.5) / 4.5);
          for (let i = 1; i <= nb; i++) sc.add('anvilband', x, gmin + 2.6 + ((rise - 3.6) * i) / (nb + 1), z, ry, 1);
        } else
          for (const k of [-1, 1]) {
            // (each stair stands on the ground at its own foot, not the lowest ground under the whole stand: at the low end of
            //  the straight two stairs stood 1.8 m deep in the slope, every step but the last under it; where the ground at a
            //  stair's foot comes within 0.8 m of the deck, the slope itself is the way up and no stair is built)
            const [px, pz] = at(k * 11, -22.85),
              g = [6.6, 3.2, 0.2].map((lx) => {
                const [qx, qz] = at(k * (11 + lx), -22.85);
                return this.groundAt(qx, qz);
              }),
              base = Math.min(...g) - 0.05;
            if (y - g[0] < 0.8) continue;
            sc.add('anvilstair', px, base, pz, ry + (k < 0 ? Math.PI : 0), 1, null, (y - base) / 3.2);
          }
      }
    }
    if (spent()) yield;
    {
      const f = this.frame(62),
        x = f.p.x - f.r.x * 58,
        z = f.p.z - f.r.z * 58;
      sc.add('forge', x, this.groundAt(x, z) - 1.5, z, Math.atan2(f.r.x, f.r.z));
    }
    if (spent()) yield;
    this._line('brazier', 0, 165, 8, 3.2, {});
    if (spent()) yield;
    yield;
    // (in the gaps between the stands, not in front of them: nothing between the crowd and the road)
    this._banners(21, 165, 26, [0xc22a18, 0x1a1516, 0xe8a020]);
    if (spent()) yield;
    yield;
    const yard = this._around(this.land, 0, -110, 340, 320);
    if (spent()) yield;
    yield* this._strewSteps(yard, rng, 12, 'smelter', { min: 60, r: 13, height: 60, slopeMax: 7, sc: [0.8, 1.4] });
    if (spent()) yield;
    yield;
    yield* this._cranesSteps(6);
    if (spent()) yield;
    yield;
    yield* this._strewSteps(yard, rng, 60, 'brazier', { min: 60, r: 1.5, slopeMax: 7 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(yard, rng, 30, 'columns', { min: 40, r: 9, height: 22, slopeMax: 14 });
    if (spent()) yield;
    yield;
  }

  /**
   * A CRANE SERVES A FURNACE. (The owner: "always think of what the prop represents .. and if it's position makes sense": the
   * ladle cranes were strewn over the yard wherever there was room, lifting nothing.) Each stands beyond a furnace's cast house,
   * its jib out over the ladle car at the end of the furnace's runner (smelter-local (9, 0, SPOUT_Z)), its hook over the car's
   * ladle: up to `n`, where the ground under the mast is flat and clear, no road passes under the jib's sweep, and no other
   * furnace or crane is in the way.
   */
  *_cranesSteps(n) {
    if (spent()) yield;
    const S = this.sc,
      furn = [];
    // (first, no two furnaces in each other: the strew kept them off the road, not off each other, and two stood 20 m apart
    //  with their stoves through each other's)
    for (const b of S.batches.values())
      if (b.prop === 'smelter')
        for (let i = 0; i < b.mats.length; i += 16) {
          const M = b.mats,
            s = Math.hypot(M[i], M[i + 1], M[i + 2]);
          if (furn.some((o) => Math.hypot(o.x - M[i + 12], o.z - M[i + 14]) < 17 * (o.s + s))) {
            M.splice(i, 16);
            b.cols.splice((i / 16) * 3, 3);
            S.count--;
            i -= 16;
            continue;
          }
          furn.push({ x: M[i + 12], y: M[i + 13], z: M[i + 14], s, sin: M[i + 8] / s, cos: M[i + 10] / s });
        }
    const masts = [];
    let placed = 0;
    for (const F of furn) {
      if (placed >= n) break;
      if (spent(SL[23])) yield;
      // the car's ladle, in the world, and the way out from the furnace past it
      const lx = 9 * F.s,
        lz = SMELTER_CAR * F.s,
        px = F.x + lx * F.cos + lz * F.sin,
        pz = F.z - lx * F.sin + lz * F.cos;
      let dx = px - F.x,
        dz = pz - F.z;
      const dl = Math.hypot(dx, dz);
      dx /= dl;
      dz /= dl;
      const mx = px + dx * 30,
        mz = pz + dz * 30,
        gy = this.groundAt(mx, mz);
      let lo = gy,
        hi = gy;
      for (let q = 0; q < 8; q++) {
        const h = this.groundAt(mx + Math.cos(q * 0.785) * 4.5, mz + Math.sin(q * 0.785) * 4.5);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
      if (hi - lo > 3) continue;
      if (!this.occ.free(mx, mz, 6, lo, lo + 55)) continue;
      if (this.occ.roadOver(mx, mz, 40, lo - 5)) continue; // (the jib sweeps 40 m round the mast: no road in it)
      if (furn.some((o) => o !== F && Math.hypot(o.x - mx, o.z - mz) < 14 * o.s + 6)) continue;
      if (masts.some((m) => Math.hypot(m[0] - mx, m[1] - mz) < 50)) continue;
      masts.push([mx, mz]);
      (this.craneWays ||= []).push([px, pz, mx, mz, 9 * F.s]);
      S.add('crane', mx, lo - 0.5, mz, Math.atan2(-dx, -dz), 1);
      placed++;
    }
    this.stats.cranes = placed;
  }

  // ── 2 · Ember Switchbacks ─────────────────────────────────────────────
  *_switchbacks() {
    this.sc.group('switchbacks');
    if (spent()) yield;
    yield;
    const rng = makeRng(23),
      a = this.featU('Brimstone Twist', 0),
      b = this.feature('Ember Switchbacks');
    if (spent()) yield;
    const c = this.feat('Ember Switchbacks', 0.5),
      reg = this._around(this.land, c.p.x - 30, c.p.z + 120, 300, 330);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 70, 'fumarole', { min: 30, r: 3, slopeMax: 12, sc: [0.8, 2] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 60, 'columns', { min: 30, r: 9, height: 22, slopeMax: 22, sc: [0.7, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 120, 'chartree', { min: 30, r: 2, slopeMax: 12, sc: [0.9, 1.9] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 50, 'boulder', { min: 30, r: 6, slopeMax: 25, sc: [0.6, 2] });
    if (spent()) yield;
    yield;
    this._hover(a + 20, 1, 34, 8);
    if (spent()) yield;
    this._hover(a + 120, -1, 34, 8);
    if (spent()) yield;
    yield;
    this._hover(b.u0 + 30, -1, 30, 12);
    if (spent()) yield;
    this._hover(b.u1 + 20, 1, 30, 12);
    if (spent()) yield;
    yield;
  }

  // ── 3 · The Caldera ───────────────────────────────────────────────────
  *_caldera() {
    if (spent()) yield;
    const sc = this.sc.group('caldera'),
      rng = makeRng(33),
      C = this.C,
      R = this.R;
    // idols round the outside of the rim, all looking in
    if (spent()) yield;
    for (let i = 0; i < 26; i++) {
      if (spent(SL[4])) yield;
      const a = (i / 26) * 6.283,
        d = R + 44 + (i % 2) * 16,
        x = C.x + Math.cos(a) * d,
        z = C.z + Math.sin(a) * d,
        y = this.groundAt(x, z);
      if (y < 150 || !this.occ.free(x, z, 9, y, y + 40)) continue;
      sc.add('idol', x, y - 2, z, Math.atan2(C.x - x, C.z - z), 1.8 + (i % 3) * 0.5);
    }
    if (spent()) yield;
    {
      let best = null;
      for (let i = 0; i < 40; i++) {
        if (spent(SL[5])) yield;
        const a = rng() * 6.283,
          d = R + rng.range(110, 190),
          x = C.x + Math.cos(a) * d,
          z = C.z + Math.sin(a) * d,
          y = this.groundAt(x, z);
        if (this.occ.free(x, z, 46, y - 10, y + 70) && (!best || y > best.y)) best = { x, y, z };
      }
      if (best) sc.add('ziggurat', best.x, best.y - 8, best.z, Math.atan2(C.x - best.x, C.z - best.z), 1.1);
    }
    if (spent()) yield;
    const f = this.feature('Caldera Ring');
    if (spent()) yield;
    this._line('brazier', f.u0, f.u1, 9, 3, { sides: [-1], ground: false, lift: 6 });
    if (spent()) yield;
    yield;
    for (const t of [0.12, 0.34, 0.56, 0.8]) {
      if (spent(SL[24])) yield;
      this._hover(f.u0 + (f.u1 - f.u0) * t, 1, 34, -2);
    }
    if (spent()) yield;
    yield;
    // FIRE DOWN THE INSIDE OF THE CRATER. The wall is two hundred metres of rock at sixty degrees: lava does not lie on that,
    // it FALLS down it, and it is drawn as the falls of the Deeps are (render/Lava.js `lavaFallMaterial`, LavaRun.js
    // `lavaCascade`): one body where it leaves its vent, its plates drawn out as it gathers speed, torn into ropes and gobs
    // lower down. No two alike: five RIVERS that stay whole most of the way, three STREAMS that come apart half way down,
    // and five TRICKLES out of cracks lower in the wall that are ropes almost at once (`SOURCES` below: thirteen, less any
    // the wall will not have at or near its place; `w0` is HALF a fall's width at the rim, so a river is 52 to 76 m across
    // there, a stream 24 to 36 and a trickle 8 to 13, and each draws in as it goes down). Each
    // finds its own way: it goes where the wall is steepest under it (so two may come together in a gully), narrow where
    // it is steep and spreading on a ledge. Where one goes into the lake the lake boils white round it and throws sparks.
    // (They were fourteen copies of one prop, seven lit cylinders, stretched down the wall: the owner, 13 December: "what is
    //  with these terrible glowing rectangles representing lava"; and of a first remaking as flows lying on the rock: "why
    //  do you have it resting on the surface with obvious rectangles there .. why are all the flows so.. uniform .. we have
    //  lava waterfalls solved on the other map, these are clearly flowing down".)
    const kinds = { river: [], stream: [], trickle: [] },
      halos = [],
      mouths = [],
      gy = (x, z) => this.meshGround(x, z, this.lakeY - 30),
      heads = [],
      // (the point of the crater's wall at angle `a` round it and height `y`: the wall rises outward, so it is found by halving)
      wallAt = (a, y) => {
        const ca = Math.cos(a),
          sa = Math.sin(a);
        let lo = R * 0.2,
          hi = R + 12;
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) / 2;
          if (gy(C.x + ca * mid, C.z + sa * mid) < y) lo = mid;
          else hi = mid;
        }
        const r = (lo + hi) / 2;
        return { x: C.x + ca * r, y: Math.min(y, gy(C.x + ca * r, C.z + sa * r)), z: C.z + sa * r };
      },
      // (the way out of the wall there, into the crater)
      wallN = (x, z) => {
        const e = 2.5,
          gxx = (gy(x + e, z) - gy(x - e, z)) / (2 * e),
          gzz = (gy(x, z + e) - gy(x, z - e)) / (2 * e),
          l = Math.hypot(gxx, 1, gzz);
        return [-gxx / l, 1 / l, -gzz / l];
      };
    // (THEY ARE GREAT: the owner, of a first set a few metres wide: "they looked like thin barely noticeable trickles.. we
    //  will be driving fast .. wider, bigger, more surface area .. better be spectacular and visible". A river leaves a
    //  fissure sixty metres long under the rim; nearly half the wall is fire. They draw in as they go down, as the crater
    //  does, and are deeper for it.)
    const SOURCES = [
      [0.35, 'river', 0],
      [0.95, 'trickle', 0.4],
      [1.28, 'stream', 0.06],
      [1.72, 'trickle', 0.55],
      [2.2, 'river', 0],
      [2.68, 'trickle', 0.35],
      [3.02, 'stream', 0.1],
      [3.56, 'river', 0.03],
      [4.05, 'trickle', 0.5],
      [4.5, 'river', 0],
      [4.96, 'trickle', 0.42],
      [5.3, 'stream', 0.08],
      [5.9, 'river', 0.02],
    ];
    for (let i = 0; i < SOURCES.length; i++) {
      if (spent(SL[6])) yield;
      const [a0, kind, down] = SOURCES[i],
        top = R - 27;
      // (where the wall will not have it at its own place (the road's tunnel goes through there, or the rim is a shelf), it is
      //  tried a little way round, either way, before it is given up)
      let pts = null,
        ok = false;
      for (const da of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) {
        const a = a0 + da,
          cx = Math.cos(a),
          cz = Math.sin(a);
        // its vent: under the rim, or (`down`) that share of the way down the wall
        let r0 = top;
        if (down > 0) {
          const yT = gy(C.x + cx * top, C.z + cz * top),
            want = yT - (yT - this.lakeY) * down;
          while (r0 > R * 0.25 && gy(C.x + cx * r0, C.z + cz * r0) > want) r0 -= 2;
        }
        let x = C.x + cx * r0,
          z = C.z + cz * r0,
          y = gy(x, z);
        if (y < this.lakeY + 30) continue;
        const w0 = kind === 'river' ? rng.range(26, 38) : kind === 'stream' ? rng.range(12, 18) : rng.range(4, 6.5),
          ph = rng() * 6.283;
        pts = [];
        let dx = -cx,
          dz = -cz,
          slope = 3,
          n = 0;
        for (; n < 420; n++) {
          if (spent(SL[5])) yield;
          // downhill from here, and inwards: mostly downhill
          const e = 4,
            gxx = gy(x + e, z) - gy(x - e, z),
            gzz = gy(x, z + e) - gy(x, z - e),
            gl = Math.hypot(gxx, gzz) || 1,
            il = Math.hypot(C.x - x, C.z - z) || 1;
          let nx = (-gxx / gl) * 0.7 + ((C.x - x) / il) * 0.3,
            nz = (-gzz / gl) * 0.7 + ((C.z - z) / il) * 0.3;
          nx = dx * 0.55 + nx * 0.45;
          nz = dz * 0.55 + nz * 0.45;
          // IT ONLY EVER GOES INWARD. (One that began a few metres outside the crest of the rim, by the Hellmouth, went down
          // the OUTSIDE of the mountain instead: four hundred metres of fall lying across open ground and the road's tunnel,
          // and its pool of light on a plain. The owner: "whats with this smooth field of yellow?", "these lava lines here
          // just look terrible".) Whatever the ground says, a step takes it nearer the middle of the crater.
          {
            const ux = (x - C.x) / il,
              uz = (z - C.z) / il,
              ro = nx * ux + nz * uz;
            if (ro > -0.2 * Math.hypot(nx, nz)) {
              const k = ro + 0.2 * Math.hypot(nx, nz);
              nx -= ux * k;
              nz -= uz * k;
            }
          }
          const nl = Math.hypot(nx, nz) || 1;
          dx = nx / nl;
          dz = nz / nl;
          // (a point every four metres of the FALL, not of the map: the wall is near upright, and a step of four metres across it
          //  is sixteen down it)
          const st = Math.max(0.9, Math.min(4, 4 / Math.hypot(1, slope))),
            yn = gy(x + dx * st, z + dz * st),
            steep = Math.max(0, (y - yn) / st),
            w =
              w0 *
              (0.3 + (0.7 * Math.hypot(x - C.x, z - C.z)) / top) *
              Math.max(0.8, Math.min(1.2, 1.25 - 0.2 * steep)) *
              (0.9 + 0.2 * Math.sin(n * 0.21 + ph));
          // ITS HEAD COMES OUT OF THE WALL: for its first twenty metres it is narrow and sunk in the rock, widening and rising
          // out of it, so that where it first shows is a rounded tongue of fire welling from the wall. (It began at its full
          // width with a square top, and I had stood a row of boulders over each as the brow of a fissure: the owner: "why do
          // you have random rock lines above each lava flow? with a big gap between the lava and the rocks .. they look super
          // unnatural".)
          // (r13: it no longer narrows to a third there: a head a third as wide as the fall drew a sharp point, "the falls keep
          //  their sharp tops". Now it keeps most of its width and is ROUNDED over the top by a cap welling out from under a
          //  brow of chilled crust, with the rock round it lit and spattered: `heads` below.)
          const hd = Math.min(1, n / 5),
            he = hd * hd * (3 - 2 * hd);
          pts.push({ x, y: Math.max(y, this.lakeY - 2.5) - 2.0 * (1 - he), z, w: w * (0.74 + 0.26 * he) });
          if (y < this.lakeY - 2) break;
          x += dx * st;
          z += dz * st;
          slope = steep;
          // (it never climbs: over a hollow it falls clear)
          y = Math.min(y, yn);
          if (y <= this.lakeY + 0.2) y = Math.min(y, this.lakeY - 0.2 - (pts.length % 3));
        }
        if (pts.length < 8) continue;
        // (and it is a fall INTO THE LAKE or it is nothing: it must begin on the crater's own wall, with the wall falling away
        //  inward under it; reach the lake; and never come within reach of the road)
        {
          const p0 = pts[0],
            pe = pts[pts.length - 1],
            r0p = Math.hypot(p0.x - C.x, p0.z - C.z),
            inY = gy(C.x + ((p0.x - C.x) * (r0p - 14)) / r0p, C.z + ((p0.z - C.z) * (r0p - 14)) / r0p);
          const why = pe.y > this.lakeY + 0.5 ? 'short' : Math.hypot(pe.x - C.x, pe.z - C.z) > R - 40 ? 'outside' : inY > p0.y + 4.2 - 3 ? 'no wall' : '';
          if (why) {
            (this.stats.fallsDropped = this.stats.fallsDropped || []).push(kind + ' ' + a + ': ' + why);
            continue;
          }
          // (the road: its middle and both its edges, every few points. The ring road runs round the rim thirty metres back from
          //  every fall's head: that is not near; a tunnel through the wall under a fall is. Thirty-four metres: at eleven, the
          //  river beside the Magma Dive's cutting (s 2880) was seen edge-on through the gap in the wall as a lit plank.)
          if (
            pts.some((q, j) => {
              if (j % 2 || Math.hypot(q.x - C.x, q.z - C.z) > top - 8) return false;
              const b = pts[Math.min(pts.length - 1, j + 1)],
                a = pts[Math.max(0, j - 1)],
                tl = Math.hypot(b.x - a.x, b.z - a.z) || 1,
                ax = -(b.z - a.z) / tl,
                az = (b.x - a.x) / tl;
              const far = q.y < this.ringY - 45; // (well under the ring road: a cutting or a tunnel, which must not see it edge-on)
              // (roadNear widens the height it looks in by the road's half width and the radius asked: for the wide search the
              //  window is given shrunk by as much, so that it is about thirty metres under the point to forty over it)
              return [-1, 0, 1].some((t) =>
                far
                  ? this.roadNear(q.x + ax * t * q.w, q.y + 18, q.y - 8, q.z + az * t * q.w, 34)
                  : this.roadNear(q.x + ax * t * q.w, q.y - 12, q.y + 30, q.z + az * t * q.w, 11),
              );
            })
          ) {
            (this.stats.fallsDropped = this.stats.fallsDropped || []).push(kind + ' ' + a + ': road');
            continue;
          }
        }
        (this.stats.falls = this.stats.falls || []).push(kind + ' ' + a.toFixed(2));
        ok = true;
        break;
      }
      if (!ok) continue;
      // ITS HEAD: a rounded cap on the wall over where it comes out (so the top of the fire is an arch, not a cut or a point),
      // and the brow of crust, the light and the spatter round it (`heads`, drawn after the loop)
      {
        const p0 = pts[0],
          aH = Math.atan2(p0.z - C.z, p0.x - C.x),
          rH = Math.hypot(p0.x - C.x, p0.z - C.z),
          wH = p0.w,
          L = Math.min(15, wH * 0.42 + 2.5),
          K = 5,
          cap = [];
        for (let k = K; k >= 1; k--) {
          const h = (L * k) / K,
            q = wallAt(aH, p0.y + h);
          cap.push({ x: q.x, y: p0.y + h - 0.9 * (k / K), z: q.z, w: wH * Math.sqrt(Math.max(0.03, 1 - (k / (K + 0.35)) ** 2)) });
        }
        pts = cap.concat(pts);
        heads.push({ aH, rH, y0: p0.y, wH, L, kind, ph: (i * 0.618) % 1 });
      }
      // (where it meets the lake)
      const m = pts.find((q) => q.y <= this.lakeY + 0.4) || pts[pts.length - 1];
      mouths.push({ x: m.x, z: m.z, w: m.w, big: kind === 'river' });
      kinds[kind].push(
        lavaCascade(pts, { cols: kind === 'river' ? 14 : kind === 'stream' ? 10 : 6, stand: kind === 'trickle' ? 0.3 : 0.6, seed: (i * 0.37) % 1 }),
      );
      // the rock round it, red with its light: the same line, twice as wide, lying on the wall behind it
      // the rock round it, red with its light (r13: lying ON the wall, each vertex found on the rock, no ridge down its middle:
      // the old one was the fall's own line twice as wide and standing three metres out of the rock, and where the fall tore
      // into ropes it went on as one smooth bright band beside it, "a glowing rectangle")
      halos.push(pts.slice(7).filter((q, k) => k % 2 === 0));
    }
    {
      const uT = this._lavaT || (this._lavaT = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      for (const [kind, o] of [
        ['river', { speed: 0.9, tear: 300, lip: 45, wobble: 0.45, roll: 8, adv: 1, open: 0.5 }],
        ['stream', { speed: 1, tear: 190, lip: 22, wobble: 0.4, roll: 5, adv: 1, open: 0.46 }],
        ['trickle', { speed: 1.1, tear: 80, lip: 6, wobble: 0.25, roll: 2, adv: 1, open: 0.4 }],
      ]) {
        if (!kinds[kind].length) continue;
        const mat = lavaFallMaterial(o, uT);
        mat.fog = false;
        const m = new Mesh(joinRuns(kinds[kind]), mat);
        m.matrixAutoUpdate = false;
        m.name = 'falling fire';
        m.userData.liquid = true;
        m.renderOrder = 5;
        this.group.add(m);
      }
      if (halos.length) {
        const hp = [],
          hf = [],
          hi = [];
        for (const run of halos) {
          const n = run.length,
            b0 = hp.length / 3;
          for (let k = 0; k < n; k++) {
            const q = run[k],
              a0 = Math.atan2(q.z - C.z, q.x - C.x),
              r0 = Math.max(30, Math.hypot(q.x - C.x, q.z - C.z)),
              W = q.w * 2.2 + 8;
            for (let j = 0; j <= 6; j++) {
              const t = (j / 6) * 2 - 1,
                w = wallAt(a0 + (t * W) / r0, q.y),
                nn = wallN(w.x, w.z);
              hp.push(w.x + nn[0] * 0.7, w.y + nn[1] * 0.7, w.z + nn[2] * 0.7);
              hf.push(t, k / (n - 1 || 1));
            }
          }
          for (let k = 0; k + 1 < n; k++)
            for (let j = 0; j < 6; j++) {
              const a = b0 + k * 7 + j,
                c = a + 7;
              hi.push(a, c, a + 1, a + 1, c, c + 1);
            }
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(hp), 3));
        g.setAttribute('aF', new BufferAttribute(new Float32Array(hf), 2));
        g.setIndex(hi);
        g.computeBoundingSphere();
        const hm = new Mesh(
          g,
          new ShaderMaterial({
            uniforms: { uTime: uT, uLava: lavaTex() },
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            side: DoubleSide,
            vertexShader: `attribute vec2 aF; varying vec2 vF; varying vec3 vW; void main(){ vF = aF; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `precision highp float; uniform float uTime; uniform sampler2D uLava; varying vec2 vF; varying vec3 vW;
              void main(){
                float x = 1.0 - vF.x * vF.x, a = x * x * x;
                a *= smoothstep(0.0, 0.06, vF.y) * mix(1.0, 0.35, vF.y) * smoothstep(1.0, 0.92, vF.y);
                float n = texture2D(uLava, vW.xz * 0.013 + vec2(vW.y * 0.004, -vW.y * 0.003 - uTime * 0.01)).b;
                a *= 0.45 + 0.9 * n;
                a *= 0.85 + 0.15 * sin(uTime * 2.3 + vW.y * 0.07);
                gl_FragColor = vec4(vec3(0.95, 0.13, 0.02) * a * 0.85, 1.0); }`,
          }),
        );
        hm.matrixAutoUpdate = false;
        hm.renderOrder = 4;
        hm.name = 'fall light';
        hm.userData.liquid = true;
        this.group.add(hm);
      }
      // WHERE EACH COMES OUT OF THE ROCK (r13; the round-12 verdict: "the crater's falls keep their sharp tops: each fall's
      // head must come out of the rock (a notch, a lip of crust, spatter, glow on the rock round it), not start as a cut
      // ribbon"). Over each head's rounded cap (above), a BROW of chilled crust: a wedge lying on the wall round the top and
      // down the sides of the cap, its inner face standing a metre or two out of the rock over the fire and lit by it, its
      // back nearly black with red cracks, so the fall wells out from under a lip of its own rind. Round that, the rock is lit
      // red by it, most above (the heat goes up the wall) and spattered with drops of fire thrown out of the vent.
      if (heads.length)
        this._fallHeads(
          heads,
          (h, s, up, off) => {
            const q = wallAt(h.aH + s / h.rH, h.y0 + up),
              n = wallN(q.x, q.z);
            return [q.x + n[0] * off, q.y + n[1] * off, q.z + n[2] * off];
          },
          uT,
        );
      // where they go in: the lake beaten white hot round each, a pool of light on it with no edge
      if (mouths.length) {
        const pos = [],
          uv = [],
          idx = [];
        mouths.forEach((q, k) => {
          const r = 8 + q.w * 2.4;
          for (const [u, v] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            pos.push(q.x + u * r, this.lakeY + 0.14, q.z + v * r);
            uv.push(u, v);
          }
          idx.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3);
        });
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
        g.setIndex(idx);
        const boil = new Mesh(
          g,
          new ShaderMaterial({
            uniforms: { uTime: uT },
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `precision highp float; uniform float uTime; varying vec2 vU; varying vec3 vW;
              void main(){ float r = length(vU); if (r > 1.0) discard;
                float ring = 0.5 + 0.5 * sin(r * 9.0 - uTime * 3.1 + vW.x * 0.3), k = (1.0 - r) * (1.0 - r);
                vec3 c = mix(vec3(2.4, 0.42, 0.04), vec3(4.6, 2.4, 0.7), k) * k * (0.7 + 0.3 * ring);
                gl_FragColor = vec4(c, 1.0); }`,
          }),
        );
        boil.matrixAutoUpdate = false;
        boil.renderOrder = 4;
        boil.name = 'lake boil';
        boil.userData.liquid = true;
        this.group.add(boil);
        this._smoke(
          mouths.map((q) => new Vector3(q.x, this.lakeY + 0.6, q.z)),
          {
            per: 7,
            color: [4.2, 1.5, 0.25],
            rise: 16,
            spread: 5,
            size: 0.32,
            life: 2.2,
            wind: [1.2, 0.8],
            additive: true,
            alpha: 0.95,
            grow: 0.2,
            range: 700,
            seed: 81,
          },
        );
      }
    }
    // THE AIR OF THE CRATER (the owner: "add a smoky mist to the lava surface as well, and some rising smoke.. we did a smoky
    // mist in the other map .. I also want rising embers"). Smoke lying on the lake in drifting wisps, three sheets of it one
    // over another (render/Lava.js `mistMaterial`, as on the Deeps' lake, kept to this lake); smoke going up from where the
    // falls go in and from the lake itself, thinning as it climbs the two hundred metres to the rim; and sparks rising all
    // over it. What jumps out of the lake, and is heard, is the show's (shows/dragon.js `always`).
    {
      const uT = this._lavaT || (this._lavaT = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      // (how far the lake reaches before the wall comes up out of it)
      let rl = 1e9;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283;
        let r = 20;
        while (r < R - 30 && this.meshGround(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r, this.lakeY - 5) < this.lakeY) r += 3;
        rl = Math.min(rl, r);
      }
      this.lakeR = rl;
      const g = new PlaneGeometry((R - 30) * 2, (R - 30) * 2);
      g.rotateX(-Math.PI / 2);
      [2, 6, 12].forEach((y, k) => {
        const m = new Mesh(g, mistMaterial({ y: this.lakeY + y, k: k / 2, gain: 1.5, disc: [C.x, C.z, R - 30] }, uT));
        m.name = 'smoke on the lake';
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        m.renderOrder = 2;
        m.userData.liquid = true;
        this.group.add(m);
      });
      // the lake's edge: a shelf of crust breaking into plates, never a circle (cinderAir.js `crust`)
      this.group.add(crust({ cx: C.x, cz: C.z, y: this.lakeY, r0: rl - 62, r1: rl + 16 }, uT));
      const srng = makeRng(77),
        on = (n, rmax) =>
          Array.from({ length: n }, () => {
            const a = srng() * 6.283,
              r = Math.sqrt(srng()) * rmax;
            return new Vector3(C.x + Math.cos(a) * r, this.lakeY + 1, C.z + Math.sin(a) * r);
          });
      // WHAT IS SEEN OF IT FROM THE ROAD (src/world/props/cinderAir.js, which says why): from the Caldera Ring the driver never
      // sees the lake, only the air over the far wall ahead, from 130 m out to the rim and from 150 m to 350 m up. So the smoke
      // goes up the WALLS: a column out of the lake at the foot of every fall and between them, hugging the wall as it climbs
      // (hot air goes up the inside of a crater) and rolling out over the rim a hundred and fifty metres above the road, lit
      // red from under; the embers go up out of the whole lake and spread to the walls as they climb, on up past the road; and
      // a bank of smoke lies thick on the lake itself, for anyone who looks down into it.
      const air = [],
        foot = [];
      for (const q of mouths) foot.push({ a: Math.atan2(q.z - C.z, q.x - C.x), big: q.big });
      for (let i = foot.length - 1; i >= 0; i--) if (!foot[i].big) foot.splice(i, 1); // (the rivers' feet: the rest between them)
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 6.283 + 0.21;
        if (!foot.some((f) => Math.abs(Math.atan2(Math.sin(f.a - a), Math.cos(f.a - a))) < 0.6)) foot.push({ a, big: false });
      }
      for (const f of foot) {
        const ca = Math.cos(f.a),
          sa = Math.sin(f.a),
          r0 = rl * 0.86,
          out = R - 10 - r0; // (it reaches the rim as it reaches the top of its climb)
        air.push({ x: C.x + ca * r0, y: this.lakeY + 2, z: C.z + sa * r0, wx: ca * out * 1.15 + 15, wz: sa * out * 1.15 + 7, big: f.big });
      }
      const big = air.filter((q) => q.big),
        small = air.filter((q) => !q.big);
      for (const [set, o] of [
        // (r13: from the seat these read as "a warm haze over the wall more than as separate columns": sheets that grew to 135 m
        //  ran into their neighbours. Now each column stays a column: narrower sheets, kept nearer its line and densest on it,
        //  lit red at the root and going dark as it climbs, with clear air between one and the next.)
        [big, { per: 90, life: 34, rise: 500, size: [18, 92], spread: 6, alpha: 0.86, dark: 0.62, core: 0.85, seed: 91 }],
        [small, { per: 64, life: 40, rise: 430, size: [14, 66], spread: 4.5, alpha: 0.72, dark: 0.62, core: 0.85, seed: 92 }],
      ]) {
        if (!set.length) continue;
        const m = puffs(set, { ...o, col: [0.085, 0.06, 0.06], low: [2.6, 0.42, 0.05], lowH: 150, range: 2600 }, uT);
        m.name = 'crater smoke';
        this.group.add(m);
      }
      // the bank lying on the lake. (r16: it was 26 flat puffs, 55-95 m sprites: from above they summed to one flat orange blanket
      //  over the middle of the lake, hiding its crust: a card, not mist. Now one more sheet of the soft drifting smoke the lake
      //  already has (render/Lava.js `mistMaterial`, as the Deeps' lake), thicker, in the bank's place between the three: wisps
      //  with the lake seen between them, thinning at the lake's edge. One draw, as before.)
      {
        const gb = new PlaneGeometry(rl * 2, rl * 2);
        gb.rotateX(-Math.PI / 2);
        const m = new Mesh(gb, mistMaterial({ y: this.lakeY + 8, k: 0.3, gain: 1.9, disc: [C.x, C.z, rl * 0.95] }, uT));
        m.name = 'crater mist bank';
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        m.renderOrder = 2;
        m.userData.liquid = true;
        this.group.add(m);
      }
      // embers: out of the whole lake, spreading to the walls, carried on up past the road
      {
        const m = embers(
          { cx: C.x, cz: C.z, rIn: rl * 0.95, rOut: R - 4, y0: this.lakeY + 1, y1: this.ringY + 150, n: 2600, life: 15, size: 1.7, seed: 93 },
          uT,
        );
        m.name = 'crater embers';
        this.group.add(m);
      }
    }
    if (spent()) yield;
    const rim = this._around(this.land, C.x, C.z, R + 260, R + 260),
      out = (x, z) => Math.hypot(x - C.x, z - C.z) > R + 26;
    if (spent()) yield;
    yield* this._strewSteps(rim, rng, 70, 'obelisk', { min: 120, r: 3, height: 28, slopeMax: 12, where: out, sc: [0.8, 1.6] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(rim, rng, 40, 'ruin', { min: 110, r: 12, slopeMax: 9, where: out });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(rim, rng, 90, 'spire', { min: 60, r: 7, height: 34, slopeMax: 30, where: out, sc: [0.6, 1.8] });
    if (spent()) yield;
    yield;
  }

  // ── 4 · Hellmouth ─────────────────────────────────────────────────────
  *_hellmouth() {
    if (spent()) yield;
    const sc = this.sc.group('hellmouth'),
      f = this.feature('Hellmouth');
    // the pipe runs down the inside of a ribcage
    if (spent()) yield;
    for (let u = f.u0 - 20; u < f.u1 + 30; u += 11) {
      if (spent(SL[7])) yield;
      const fr = this.frame(u);
      if (fr.kc < 1 / 13.6) continue; // only once the pipe has closed: before that a rib would hang in the road
      const rc = 1 / fr.kc;
      sc.addBasis(
        'ribs',
        fr.p.x + fr.n.x * rc,
        fr.p.y + fr.n.y * rc,
        fr.p.z + fr.n.z * rc,
        new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        new Vector3(0, 1, 0),
        new Vector3().crossVectors(new Vector3(fr.r.x, 0, fr.r.z).normalize(), new Vector3(0, 1, 0)),
        1,
        1,
        1,
      );
    }
    if (spent()) yield;
    const out = this.frame(f.u1 + 90),
      x = out.p.x - out.r.x * 64,
      z = out.p.z - out.r.z * 64;
    if (spent()) yield;
    sc.add('skull', x, this.groundAt(x, z) - 3, z, Math.atan2(out.t.x, out.t.z), 1.5);
    if (spent()) yield;
    yield;
    const d = this.feature('Magma Dive');
    if (spent()) yield;
    this._hover(d.u0 - 14, -1, 30, 14);
    if (spent()) yield;
    this._hover(f.u1 + 70, 1, 34, 10);
  }

  // ── 5 · Eruption Field ────────────────────────────────────────────────
  *_eruption() {
    if (spent()) yield;
    const sc = this.sc.group('eruption'),
      rng = makeRng(53),
      f = this.feature('Eruption');
    if (spent()) yield;
    this._line('geyser', f.u0 - 150, f.u0 - 10, 13, 9, { sc: [0.6, 1.3], rng, r: 4, height: 40 });
    if (spent()) yield;
    yield;
    const mid = this.feat('Eruption', 0.5),
      reg = this._around(this.land, mid.p.x, mid.p.z, 330, 330);
    if (spent()) yield;
    const open = (x, z) => !this._inCave(x, z);
    if (spent()) yield;
    yield* this._strewSteps(reg, rng, 40, 'geyser', { min: 20, r: 5, height: 40, slopeMax: 14, sc: [0.5, 1.6], where: open });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 110, 'spire', { min: 10, r: 7, height: 34, slopeMax: 30, sc: [0.6, 2.2], where: open });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(reg, rng, 80, 'fumarole', { min: 10, r: 3, slopeMax: 14, where: open });
    if (spent()) yield;
    yield;
    this.vent = this.frame(f.u0 - 4).p.clone();
    if (spent()) yield;
    yield;
    for (const t of [0.3, 0.6]) {
      if (spent(SL[8])) yield;
      const fr = this.frame(f.u0 + (f.u1 - f.u0) * t),
        x = fr.p.x + fr.r.x * (t < 0.5 ? 60 : -60),
        z = fr.p.z + fr.r.z * (t < 0.5 ? 60 : -60),
        y = fr.p.y - 30;
      if (this.occ.free(x, z, 18, y - 14, y + 8)) this._stand('slabstand', x, y, z, Math.atan2(fr.p.x - x, fr.p.z - z));
    }
    if (spent()) yield;
    this._hover(f.u1 + 60, 1, 34, 6);
    if (spent()) yield;
    yield;
  }

  // ── 6 · The Cinder Wall and the Dragon's Spine ────────────────────────
  *_wall() {
    if (spent()) yield;

    const sc = this.sc.group('wall'),
      rng = makeRng(63),
      f = this.feature('Cinder Wall');
    let moat = null;
    if (spent()) yield;
    for (let u = f.u0 - 34; u < f.u1 + 30; u += 20) {
      if (spent(SL[9])) yield;
      const fr = this.frame(u),
        nn = this.frame(Math.min(Math.max(u, f.u0), f.u1));
      const N = new Vector3(nn.n.x, 0, nn.n.z).normalize(),
        T = new Vector3(nn.t.x, 0, nn.t.z).normalize(),
        Z = new Vector3(0, 1, 0);
      // the cliff is behind the road only once the road has rolled up on to it: where it is still coming round, its edge
      // would be through the rock, so there is no rock there
      let behind = true;
      for (let w = u - 12; w <= u + 12 && behind; w += 4) {
        if (spent(SL[10])) yield;
        const q = this.frame(w);
        if (q.hw * Math.abs(q.r.x * N.x + q.r.z * N.z) > 3.2 || Math.abs((q.p.x - fr.p.x) * N.x + (q.p.z - fr.p.z) * N.z) > 2.5) behind = false;
      }
      if (!behind) continue;
      sc.addBasis('cliffwall', fr.p.x - N.x * 4.5, fr.p.y, fr.p.z - N.z * 4.5, T, N, Z, 1, 1, 1);
      {
        const mx = fr.p.x + N.x * 1.6,
          mz = fr.p.z + N.z * 1.6;
        (moat || (moat = [])).push({ x: mx, y: this.groundAt(mx, mz) + 0.45, z: mz, w: 7 + 1.6 * Math.sin(u * 0.13), N });
      }
      // FIRE DOWN THE FACE OF THE COLUMNS (it was the `lavafall` prop stretched 120-150 m: a dark slab of rock with lit ropes
      // before it). It wells out of a joint between the columns forty or fifty metres over the road (where the road on its edge
      // leaves it in sight), runs down their faces behind the road, and down to the foot of the wall, where it pours out
      // into a pool. (Set back six metres with its head in long rows, it was all hidden in the columns and behind the road.) The columns round it are lit red. See `_fireFall`.
      // (r13b, "the Cinder Wall falls may now read too thin", and the review: "from the seat no fall reads at all". The road
      //  here is the wall: from the seat the face of the columns is the floor, and a fall lying on it is seen edge on, a line.
      //  And the road stands out from the face on its deck, so nothing on the face shows from the seat at all. Now each SPOUTS:
      //  it gushes out of a joint high on the wall and falls free in an arc, thirteen metres out from the face at the last
      //  (from the seat an arch of fire standing up off the wall to the left), on to a shelf of rock jutting from the columns
      //  and tipped back into the wall, twenty metres over the road, and from the shelf it runs on down the face behind the road to the
      //  moat. Wider than they were by half.)
      if (rng() < 0.6) {
        const along = rng.range(4, 30),
          w = rng.range(5.2, 7) * 1.5, // (r14: "Cinder Wall falls small from the seat": half as wide again, and their shelves)
          top = fr.p.y + rng.range(42, 52),
          yL = fr.p.y + 20,
          bx = fr.p.x - N.x * 6.4 + T.x * along,
          bz = fr.p.z - N.z * 6.4 + T.z * along,
          g = this.groundAt(bx + N.x * 7, bz + N.z * 7);
        if (top - g > 30) {
          // the free fall, from the joint to the shelf
          const fall = [],
            ys = [0, 1.2, 2.4, 3.6, 4.8].map((d) => top - d);
          for (let y = top - 7.5; y > yL + 1.5; y -= 3) ys.push(y);
          ys.push(yL + 0.8);
          ys.forEach((y, j) => {
            const d = top - y,
              o = j < 5 ? 0.004 * j : 0.6 + Math.min(13, 2.4 * Math.sqrt(Math.max(0, d - 4.8)));
            fall.push({ x: bx + N.x * o, y, z: bz + N.z * o, w: w * (0.9 + 0.25 * Math.min(1, d / 20)) });
          });
          const oL = 0.6 + Math.min(13, 2.4 * Math.sqrt(top - yL - 4.8));
          this._fireFall('wall', 'stream', fall, { x: -N.x, y: 0, z: -N.z }, null, { x: bx + N.x * oL, y: yL, z: bz + N.z * oL });
          // the shelf it lands on: broken column ends, half in the wall, tipped back
          sc.add('boulder', bx + N.x * 5, yL - 2.2, bz + N.z * 5, Math.atan2(N.x, N.z), 2.1, null, 0.4 * 1.5, -0.1, 0, 1.5 * 2.1);
          // and from the shelf down the face behind the road to the moat
          const pts = [],
            halo = [];
          const fy = [0, 1.2, 2.4].map((d) => yL - 2.6 - d);
          for (let y = yL - 7; y > g + 2; y -= 4) fy.push(y);
          fy.push(g + 2);
          fy.forEach((y, j) => {
            const t = (yL - y) / (yL - g),
              o = 0.004 * j,
              wig = j < 3 ? 0 : 1.6 * Math.sin(j * 0.55 + along) * Math.min(1, (j - 2) / 4);
            pts.push({
              x: bx + N.x * o + T.x * wig,
              y,
              z: bz + N.z * o + T.z * wig,
              w: w * 0.85 * (1 + 0.2 * t) * (0.85 + 0.3 * Math.abs(Math.sin(j * 0.9 + along * 2))),
            });
            if (j >= 2) halo.push({ x: bx - N.x * 0.3, y, z: bz - N.z * 0.3, w: w * 2 + 4 });
          });
          for (const [o, dy] of [
            [2.6, 1.2],
            [5.5, 0.4],
          ])
            pts.push({ x: bx + N.x * o, y: g + dy, z: bz + N.z * o, w: w * 1.2 });
          this._fireFall('wall', 'stream', pts, { x: -N.x, y: 0, z: -N.z }, halo, { x: bx + N.x * 6, y: g, z: bz + N.z * 6 });
        }
      }
    }
    this._fireFallsDraw('wall');
    // THE MOAT AT THE FOOT OF THE WALL. The falls poured each into a pool of its own (the `lavapool` prop) fifteen metres
    // under the road on its edge, where from the seat each read as a lone yellow blot. They run now into one channel of
    // lava along the whole foot of the wall, drawn as the lava of this planet is (render/Lava.js `lavaFlowMaterial`).
    if (moat && moat.length > 2) {
      const N = moat.reduce((a, q) => a.add(q.N), new Vector3()).normalize(),
        uT = this._lavaT || (this._lavaT = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      const pts = [];
      for (let i = 0; i + 1 < moat.length; i++)
        for (let k = 0; k < 4; k++) {
          const a = moat[i],
            b = moat[i + 1],
            t = k / 4,
            x = a.x + (b.x - a.x) * t,
            z = a.z + (b.z - a.z) * t;
          pts.push({ x, y: this.groundAt(x, z) + 0.45, z, w: a.w + (b.w - a.w) * t });
        }
      pts.push(moat[moat.length - 1]);
      const m = new Mesh(
        joinRuns([lavaStrip(pts, N, new Vector3(0, 1, 0), { K: 4, thick: 0.9, seed: 0.3, uvScale: 1 })]),
        lavaFlowMaterial({ speed: 0.7 }, uT),
      );
      m.matrixAutoUpdate = false;
      m.name = 'wall moat';
      this.group.add(m);
    }
    if (spent()) yield;
    // (the dead dragon's spine: its vertebrae are on the ribs that arch over the road; the loose `vertebra` props that were to
    //  stand beside it never found room, and are gone)
    const sp = this.feature("Dragon's Spine");
    if (spent()) yield;
    {
      const fr = this.frame(sp.u1 + 80),
        x = fr.p.x + fr.r.x * 52,
        z = fr.p.z + fr.r.z * 52;
      if (this.occ.free(x, z, 26, fr.p.y - 10, fr.p.y + 50)) sc.add('skull', x, this.groundAt(x, z) - 2, z, Math.atan2(-fr.t.x, -fr.t.z) + 0.5, 1.0);
    }
    if (spent()) yield;
    for (const t of [0.2, 0.7]) {
      if (spent(SL[26])) yield;
      this._hover(sp.u0 + (sp.u1 - sp.u0) * t, t < 0.5 ? 1 : -1, 28, 10);
    }
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 60, 1, 30, 8);
    if (spent()) yield;
    this._hover(f.u1 + 44, 1, 30, 8);
    if (spent()) yield;
    yield;
  }

  // ── 7 · Charwood ──────────────────────────────────────────────────────
  *_charwood() {
    if (spent()) yield;
    this.sc.group('charwood');
    if (spent()) yield;
    yield;
    const rng = makeRng(73),
      lp = this.feat('Firefall Loop', 0.5),
      sl = this.feat('Ash Slalom', 0.5);
    if (spent()) yield;
    for (const [c, k] of [
      [lp, 1],
      [sl, 1.2],
    ]) {
      if (spent(SL[11])) yield;
      const reg = this._around(this.land, c.p.x, c.p.z, 330 * k, 330 * k);
      yield* this._strewSteps(reg, rng, 420, 'chartree', { min: 30, r: 2, slopeMax: 12, sc: [0.9, 2.4] });
      yield* this._strewSteps(reg, rng, 40, 'egg', { min: 30, r: 5, slopeMax: 8, sc: [0.8, 2.2] });
      yield* this._strewSteps(reg, rng, 16, 'ruin', { min: 30, r: 12, slopeMax: 8 });
      yield* this._strewSteps(reg, rng, 40, 'boulder', { min: 30, r: 6, slopeMax: 22, sc: [0.6, 2] });
      yield* this._strewSteps(reg, rng, 24, 'obelisk', { min: 30, r: 3, height: 28, slopeMax: 10 });
    }
    if (spent()) yield;
    const f = this.feature('Firefall Loop');
    if (spent()) yield;
    this._line('geyser', f.u0 - 40, f.u0, 10, 8, { sc: 0.8, r: 4, height: 30 });
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 24, 1, 44, 16);
    if (spent()) yield;
    this._hover(f.u1 + 24, -1, 44, 16);
    if (spent()) yield;
    yield;
    const s = this.feature('Ash Slalom');
    if (spent()) yield;
    this._line('brazier', s.u0, s.u1, 7, 3.4, {});
    if (spent()) yield;
    yield;
    for (const t of [0.25, 0.75]) {
      if (spent(SL[27])) yield;
      this._hover(s.u0 + (s.u1 - s.u0) * t, t < 0.5 ? -1 : 1, 28, 8);
    }
    if (spent()) yield;
    yield;
  }

  // ── 8 · The Styx ──────────────────────────────────────────────────────
  *_styx() {
    if (spent()) yield;
    const sc = this.sc.group('styx'),
      f = this.feature('Lava Hop');
    if (spent()) yield;
    const a = this.frame(f.u0 - 4),
      b = this.frame(f.u1 + 22);
    if (spent()) yield;
    this._banners(f.u0 - 90, f.u0 - 8, 10, [0xc22a18, 0xe8a020]);
    if (spent()) yield;
    yield;
    this._hover(f.u0 - 50, 1, 34, 8);
    if (spent()) yield;
    this._hover(f.u1 + 60, -1, 34, 8);
    if (spent()) yield;
    yield;
    // firefalls pouring into the canyon
    const h = this.hop,
      t = new Vector3(h.t.x, 0, h.t.z).normalize(),
      r = new Vector3(-t.z, 0, t.x),
      rng = makeRng(83);
    if (spent()) yield;
    const falls = [];
    for (let i = 0; i < 10; i++) {
      if (spent(SL[12])) yield;
      const side = i % 2 ? 1 : -1,
        off = rng.range(60, 380) * (i % 4 < 2 ? 1 : -1),
        x = h.p.x + r.x * off + t.x * side * 78,
        z = h.p.z + r.z * off + t.z * side * 78,
        y = this.groundAt(x, z);
      if (y < 40) continue;
      // FIRE DOWN THE CANYON'S WALL into the sea of fire (it was the `lavafall` prop, a slab of lit ropes leaning from rim to
      // foot; made at first as a fall thrown clear of the brink, it arched over the wall like a bridge, for the wall is a long
      // curve and not a cliff). It comes up out of the ground a few metres back from the brink as a rounded tongue, and pours
      // down the face as the crater's falls do, lying on the rock (a point every few metres down it, on the land as drawn),
      // and goes in with a boil and sparks. The rock round it is lit red. Rivers twenty metres across and more, and streams.
      // See `_fireFall`.
      const dx = -t.x * side,
        dz = -t.z * side,
        gm = (d) => this.meshGround(x + dx * d, z + dz * d, -8),
        pts = [];
      for (let d = -9, last = null; d < 160; d += 1) {
        const yy = gm(d);
        if (last && Math.hypot(d - last.d, yy - last.y) < 3.6 && yy > 0) continue;
        pts.push({ d, x: x + dx * d, y: Math.max(yy, -1.6) + 0.15, z: z + dz * d });
        last = { d, y: yy };
        if (yy < -0.8) break;
      }
      const pe = pts[pts.length - 1];
      if (pe.y > 0 || pts.length < 10) continue;
      // (two of them came to the same place on the wall, one in the other: one fall to a stretch of wall)
      if (falls.some(([qx, qz]) => Math.hypot(qx - pe.x, qz - pe.z) < 40)) continue;
      falls.push([pe.x, pe.z]);
      {
        const river = falls.length % 2 === 1,
          w = river ? rng.range(10, 14) : rng.range(5, 7.5),
          n = pts.length;
        pts.forEach((q, j) => (q.w = w * (1 - (0.25 * j) / n) * (0.92 + 0.16 * Math.sin(j * 0.7 + i))));
        const halo = pts.slice(2).map((q) => ({ x: q.x, y: q.y, z: q.z, w: q.w * 2.1 + 6 }));
        this._fireFall('styx', river ? 'river' : 'stream', pts, { x: 0, y: -1, z: 0 }, halo, { x: pe.x, y: 0, z: pe.z, w, boil: true });
      }
    }
    this._fireFallsDraw('styx');
  }

  // ── everything else the mountain owns ─────────────────────────────────
  *_wastes() {
    if (spent()) yield;

    const rng = makeRng(93),
      b = this.track.bounds,
      open = (x, z) => !this._inCave(x, z);
    if (spent()) yield;
    for (let j = 0; j < 4; j++) {
      if (spent(SL[28])) yield;
      for (let i = 0; i < 3; i++) {
        if (spent()) yield;
        this.sc.group('wastes' + i + j);
        const w = (b.maxX - b.minX + 1000) / 3,
          d = (b.maxZ - b.minZ + 800) / 4;
        const reg = this.land.region(b.minX - 500 + i * w, b.minX - 500 + (i + 1) * w, b.minZ - 400 + j * d, b.minZ - 400 + (j + 1) * d);
        yield* this._strewSteps(reg, rng, 60, 'spire', { min: 4, r: 7, height: 34, slopeMax: 30, sc: [0.6, 2.4], where: open });
        yield* this._strewSteps(reg, rng, 50, 'columns', { min: 4, r: 9, height: 22, slopeMax: 26, sc: [0.7, 1.8], where: open });
        yield* this._strewSteps(reg, rng, 60, 'boulder', { min: 4, r: 6, slopeMax: 24, sc: [0.6, 2.4], where: open });
        yield* this._strewSteps(reg, rng, 50, 'fumarole', { min: 4, r: 3, slopeMax: 10, where: open });
        yield* this._strewSteps(reg, rng, 14, 'geyser', { min: 4, r: 5, height: 40, slopeMax: 12, sc: [0.5, 1.5], where: open });
        // (a geode is a crystal the size of a house: kept well back from the road, and none of the largest. The review from the
        //  seat: "very big and close to road". `r` is what `occ.free` keeps clear of the road, so its footprint and as much again)
        yield* this._strewSteps(reg, rng, 26, 'geode', { min: 4, r: 7.5, slopeMax: 20, sc: [0.9, 2.2], tints: CRYSTAL });
        yield* this._strewSteps(reg, rng, 90, 'chartree', { min: 6, r: 2, slopeMax: 10, sc: [0.8, 1.8], where: open });
      }
    }
  }

  /**
   * THE EMPTY STRETCHES (r13b; the review from the seat: "s 1080-1500, 2640-2760, 7740-8340, 8520-8760, 9780: nothing within
   * 150 m of the road but bare dark slopes and sky"). There were things there (two hundred burnt trees along the Ash Slalom)
   * but all of them low and dark under a road raised over them. What is put now is tall enough to stand above the deck, has
   * fire or light in it, and has a reason to be where it is:
   *   s 1080-1500  THE PILGRIMS' WAY up the flank to the Caldera Ring: obelisks paired across the road with a brazier at the
   *                foot of each, and every other pair an idol looking at the crater, as the idols on the rim do; and out on
   *                the flank the works' furnaces, built up here nearer the heat (the road is banked hard: only tall things show).
   *   s 2640-2760  the viaduct off the Ring, 260 m over the plain: two floating stands (the circuit's own) at the lip of the
   *                Magma Dive, where people would come to watch the plunge.
   *   s 7740-8760  CHARWOOD, the burnt forest the foundries burn for charcoal: the charcoal-burners' furnaces (the circuit's
   *                smelters) out among the trees, and a few of the old giants still standing, dead, near the road.
   *   s 9700-9900  the way into Forgegate: obelisks and braziers lining the last of it.
   */
  *_waymarks() {
    if (spent()) yield;
    const sc = this.sc.group('waymarks'),
      rng = makeRng(131),
      ds = this.track.ds,
      U = (sv) => sv / ds,
      C = this.C;
    // (a strip `d0`-`d1` m out from the road between s0 and s1, as a region to strew over and a test of a point)
    const band = (s0, s1, d0, d1) => {
      const pts = [];
      for (let sv = s0; sv <= s1; sv += 10) pts.push(this.frame(U(sv)).p);
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity;
      for (const p of pts) {
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
      return {
        reg: this._around(this.land, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + d1, (z1 - z0) / 2 + d1),
        where: (x, z) => {
          let md = Infinity;
          for (const p of pts) md = Math.min(md, Math.hypot(p.x - x, p.z - z));
          return md > d0 && md < d1;
        },
      };
    };
    // (beside the road at s, on `side`: the first spot from d0 out to d1 metres past the edge where the ground is clear for
    //  the thing's whole height and below the deck; returns where it stood, or null)
    const edge = (prop, sv, side, d0, d1, r, h, k, faceC = false) => {
      const f = this.frame(U(sv));
      for (let d = f.hw + d0; d < f.hw + d1; d += 5) {
        const x = f.p.x + f.r.x * side * d,
          z = f.p.z + f.r.z * side * d,
          y = this.groundAt(x, z, -1e9);
        if (y < -1e8 || y > f.p.y + 3 || f.p.y - y > 50) continue;
        if (!this.occ.free(x, z, r * k, y + 1, y + h * k)) continue;
        sc.add(prop, x, y - 0.6, z, faceC ? Math.atan2(C.x - x, C.z - z) : Math.atan2(-f.r.x * side, -f.r.z * side), k);
        return { x, y, z, f };
      }
      return null;
    };
    // the pilgrims' way
    for (let sv = 1100, k = 0; sv < 1500; sv += 80, k++) {
      if (spent(SL[28])) yield;
      for (const side of [1, -1]) {
        const o = edge('obelisk', sv, side, 18, 75, 3, 30, 1.25);
        if (o) edge('brazier', sv + 5, side, o.f.hw ? Math.hypot(o.x - o.f.p.x, o.z - o.f.p.z) - o.f.hw - 4 : 18, 90, 1.2, 4, 1.4);
        if (k % 2 === 0) edge('idol', sv - 30, side, 30, 95, 5, 30, 2.6, true);
      }
    }
    // and up the flank beside it, the furnaces the works have built nearer the heat (the forge yard's smelters, on terraces of
    // their own): tall enough to stand over the bank of the road, their stacks alight
    {
      const fl = band(1080, 1500, 45, 160);
      yield* this._strewSteps(fl.reg, rng, 6, 'smelter', { min: 0, r: 13, height: 60, slopeMax: 14, sc: [1.1, 1.5], flat: 7, where: fl.where });
    }
    if (spent()) yield;
    // the stands at the lip of the Dive
    for (const [sv, side] of [
      [2650, 1],
      [2745, -1],
    ])
      for (const d of [34, 46, 60, 75]) if (this._hover(U(sv), side, d, 6)) break;
    if (spent()) yield;
    yield;
    // Charwood's furnaces and its dead giants
    for (const [s0, s1, nf, nt] of [
      [7740, 8340, 5, 40],
      [8520, 8760, 2, 18],
    ]) {
      if (spent(SL[28])) yield;
      const far = band(s0, s1, 50, 150),
        near = band(s0, s1, 14, 70);
      yield* this._strewSteps(far.reg, rng, nf, 'smelter', { min: 30, r: 13, height: 60, slopeMax: 7, sc: [0.9, 1.3], flat: 4, where: far.where });
      yield* this._strewSteps(near.reg, rng, nt, 'chartree', { min: 30, r: 2.5, height: 40, slopeMax: 10, sc: [2.6, 4.2], where: near.where });
      yield* this._strewSteps(near.reg, rng, 5, 'obelisk', { min: 30, r: 3, height: 34, slopeMax: 8, sc: [1.1, 1.4], where: near.where });
    }
    if (spent()) yield;
    // the way into Forgegate
    for (let sv = 9700; sv < 9900; sv += 48)
      for (const side of [1, -1]) {
        const o = edge('obelisk', sv, side, 10, 50, 3, 30, 1.3);
        if (o) edge('brazier', sv + 6, side, Math.hypot(o.x - o.f.p.x, o.z - o.f.p.z) - o.f.hw - 3, 60, 1.2, 4, 1.3);
      }
    if (spent()) yield;
    yield;
  }

  *_horizon() {
    const sc = this.sc.group('horizon'),
      rng = makeRng(103),
      b = this.track.bounds;
    if (spent()) yield;
    const cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2,
      pyres = (this._pyres = []),
      // (a pyramid stands square to a direction: its face 0, the one with the stair, looks that way)
      add = (name, x, z, dx, dz, s, sy) => {
        const ry = Math.atan2(dx, dz);
        sc.add(name, x, -6, z, ry, s, null, sy);
        pyres.push({ name, x, z, s, sy, ry, hw: SPECS[name].W[0] * s });
      },
      T = this.track,
      // (r13b: a footprint of half width hw is all in the sea, clear of the road by `gap`, and clear of the others)
      fits = (x, z, hw, gap) => {
        for (const [u, v] of [
          [0, 0],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (this.groundAt(x + u * hw * 1.1, z + v * hw * 1.1, -9) > -2) return false;
        for (let i = 0; i < T.count; i += 5) if (Math.hypot(T.pos[i * 3] - x, T.pos[i * 3 + 2] - z) < hw * 1.42 + gap) return false;
        for (const q of pyres) if (Math.hypot(q.x - x, q.z - z) < (q.hw + hw) * 1.2 + 120) return false;
        return true;
      };
    if (spent()) yield;
    // THEY ARE LAID OUT, NOT STREWN (the review: "identical copies standing in rows"). One GREAT pyramid, out beyond the
    // Eruption field where the road comes nearest them, its stair to the circuit; an AVENUE of six lesser temple pyramids, three
    // a side, facing across it; a CAUSEWAY of light down the middle of the avenue to the great one's stair; and round the rest
    // of the horizon, needles and crowned ones, no two of a size.
    // (r13b: "from the seat at s 5160 they are a small plain cone and some silhouettes". They were placed 4-9 km out and
    //  squashed to a third of their height (sy 1 at s 2-4.6), so from the road, under the haze, they were low dark lumps. Now
    //  they stand at their own proportions, as near the shore as the sea allows, the avenue straight down the line the road
    //  looks along from s 2640 to 4080, each pushed out only as far as it must to stand in the sea clear of the road.)
    const ef = this.frame(this.feature('Eruption').u0).p,
      a0 = Math.atan2(ef.z - cz, ef.x - cx),
      ax = Math.cos(a0),
      az = Math.sin(a0),
      px = -az,
      pz = ax,
      at = (r, lat) => [cx + ax * r + px * lat, cz + az * r + pz * lat];
    let rAv = 0,
      rFirst = 0;
    {
      let r = 2600;
      for (const s of [2.1, 2.3, 2.5]) {
        const hw = SPECS.pyramid_temple.W[0] * s;
        r = Math.max(r, rAv ? rAv + hw + 140 : 0);
        while (r < 9000 && !(fits(...at(r, -1000), hw, 260) && fits(...at(r, 1000), hw, 260))) r += 50;
        for (const k of [-1, 1]) {
          const [x, z] = at(r, k * 1000);
          add('pyramid_temple', x, z, -px * k, -pz * k, s, s);
        }
        if (!rFirst) rFirst = r;
        rAv = r + hw;
      }
    }
    let rG = 0;
    {
      const s = 4.3,
        hw = SPECS.farcone.W[0] * s;
      let r = rAv + 150 + hw;
      while (r < 12000 && !fits(...at(r, 0), hw, 300)) r += 50;
      const [x, z] = at(r, 0);
      add('farcone', x, z, -ax, -az, s, 3.8);
      rG = r - hw;
    }
    // the causeway: lengths of 360 m from the avenue's mouth to the great one's foot
    let r0 = rFirst - 300;
    while (this.groundAt(...at(r0, 0), -9) > -2 && r0 < rG) r0 += 30;
    for (let r = r0 + 180; r < rG - 120; r += 360) {
      const [x, z] = at(r, 0);
      sc.add('causeway', x, -1.5, z, Math.atan2(ax, az), 3);
    }
    this._pyrWay = { a: at(r0 + 40, 0), b: at(rG - 140, 0), y: 2.5 };
    for (let i = 0; i < 10; i++) {
      if (spent(SL[13])) yield;
      const a = a0 + 0.62 + (i / 10) * (6.283 - 1.24) + rng.range(-0.08, 0.08),
        needle = i % 2 === 0,
        s = needle ? rng.range(1.7, 2.4) : rng.range(1.7, 2.5),
        name = needle ? 'pyramid_needle' : 'pyramid_crown',
        hw = SPECS[name].W[0] * s;
      let r = rng.range(2600, 4200),
        x,
        z;
      for (; r < 12000; r += 60) {
        x = cx + Math.cos(a) * r;
        z = cz + Math.sin(a) * r;
        if (fits(x, z, hw, 300)) break;
      }
      add(name, x, z, -Math.cos(a), -Math.sin(a), s, s * (needle ? 0.85 : 0.9));
    }
    // THE STAIRS OF FIRE down the faces that have one: lava from the top, over each tier's edge and down into the sea, drawn as
    // the lava of this planet is drawn (render/Lava.js) and not as a lit strip. One mesh for all of them, from the same table of
    // tiers as the models (props/pyramid.js `SPECS`).
    {
      const strips = [];
      for (const q of pyres) {
        const sp = SPECS[q.name];
        if (!sp.stairs.length) continue;
        const W = sp.W,
          n = W.length,
          Yt = tierY(sp),
          prof =
            sp.crown === 'crucible'
              ? [
                  [29, Yt[n] + 9.6],
                  [33, Yt[n] + 9.6],
                  [39.5, Yt[n] + 1],
                  [42.6, Yt[n] + 0.9],
                ]
              : [[(W[n - 1] - sp.BAT) * 0.45, Yt[n] + 1.5]];
        for (let i = n - 1; i >= 0; i--) prof.push([W[i] - sp.BAT + 0.6, Yt[i + 1] + 0.9], [W[i] + 1.4, Yt[i] + 1.2]);
        prof.push([W[0] + 16, -13]);
        const cr = Math.cos(q.ry),
          sr = Math.sin(q.ry);
        for (const f of sp.stairs) {
          const cf = Math.cos(f * Math.PI * 0.5),
            sf = Math.sin(f * Math.PI * 0.5),
            // (a point of the model's face f → the world: turned to its face, scaled, turned as the pyramid stands, put there)
            to = (lx, ly, lz) => {
              const x1 = (lx * cf + lz * sf) * q.s,
                z1 = (-lx * sf + lz * cf) * q.s;
              return new Vector3(q.x + x1 * cr + z1 * sr, -6 + ly * q.sy, q.z - x1 * sr + z1 * cr);
            },
            o = to(0, 0, 0),
            right = to(1, 0, 0).sub(o).normalize(),
            out = to(0, 0, 1)
              .sub(o)
              .normalize()
              .multiplyScalar(0.7)
              .add(new Vector3(0, 0.7, 0))
              .normalize(),
            pts = [];
          for (let j = 0; j + 1 < prof.length; j++) {
            const [z0, y0] = prof[j],
              [z1, y1] = prof[j + 1],
              nn = Math.max(1, Math.round(Math.hypot(z1 - z0, y1 - y0) / 16));
            for (let k = j ? 1 : 0; k <= nn; k++) {
              const t = k / nn,
                yy = y0 + (y1 - y0) * t,
                p = to(0, yy, z0 + (z1 - z0) * t);
              pts.push({ x: p.x, y: p.y, z: p.z, w: stairW(sp, yy) * q.s });
            }
          }
          strips.push(lavaStrip(pts, right, out, { K: 4, thick: 2.2 * q.s, seed: (strips.length * 0.37) % 1, uvScale: 5.5 * q.s }));
        }
      }
      if (strips.length) {
        const uT = this._lavaT || (this._lavaT = { value: 0 });
        if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
        const mat = lavaFlowMaterial({ speed: 0.55 }, uT);
        mat.uniforms.uGain.value = 1.25;
        const m = new Mesh(joinRuns(strips), mat);
        m.matrixAutoUpdate = false;
        m.name = 'pyrestairs';
        this.group.add(m);
      }
    }
    // (They do not smoke: the owner. There were two meshes of the stairs, one over the other, and a smoke over every capstone.)
    // the sea round them, broken into rafts of crust (props/pyramid.js `seaRafts`)
    {
      const uT = this._lavaT || (this._lavaT = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      this.group.add(seaRafts({ cx, cz, r0: 1500, r1: 22000, uTime: uT, lavaTex: lavaTex(), hot: LAVA.hot, mid: LAVA.mid }));
      // their machinery: the hanging capstones, fields, rings, shards, beams and craft (props/pyramid.js `machinery`)
      this.group.add(machinery(pyres, uT, this._pyrWay));
      // and the heat at each one's foot (props/pyramid.js `heatRing`)
      this.group.add(
        heatRing(
          pyres.map((q) => ({ ...q, W0: SPECS[q.name].W[0] })),
          uT,
          lavaTex(),
        ),
      );
    }
    if (spent()) yield;
    for (let i = 0; i < 70; i++) {
      if (spent(SL[14])) yield;
      const a = rng() * 6.283,
        r = rng.range(1700, 5200),
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (pyres.some((q) => Math.hypot(q.x - x, q.z - z) < q.hw * 1.5 + 60)) continue;
      if (this.groundAt(x, z, -9) < 0 && this.occ.free(x, z, 30, 0, 60)) sc.add('spire', x, -3, z, a, rng.range(2, 6));
    }
  }

  *skyLife() {
    // embers going up, ash coming down
    if (spent()) yield;
    this._weather({ count: 2200, box: 170, color: [3.6, 1.1, 0.15], size: 0.5, vel: [2, 9, 1], sway: 3.2, additive: true, twinkle: 0.7, seed: 6 });
    if (spent()) yield;
    this._weather({ count: 1600, box: 420, color: [0.42, 0.38, 0.38], size: 1.1, vel: [4, -3, 2], sway: 7, alpha: 0.5, seed: 8 });
    // firebirds. Three keep the crater, a third of a turn apart and at the same pace, so they are never bunched; three more
    // each have a long circuit of their own somewhere else over the island. (All six used to wheel over the crater at
    // different speeds, and from the start line, a kilometre off, that was one knot of wings in one patch of sky.)
    if (spent()) yield;
    const C = this.C;
    for (let i = 0; i < 3; i++) {
      if (spent(SL[15])) yield;
      const R = this.R * (0.6 + i * 0.55),
        ph = i * 2.0944 + 0.6,
        y = this.ringY + 70 + i * 55,
        sp = 0.085;
      const g = this._firebird(
        (o, t) => {
          const a = t * sp + ph;
          o.position.set(C.x + Math.cos(a) * R, y + Math.sin(t * 0.4 + ph) * 22, C.z + Math.sin(a) * R);
          o.rotation.set(Math.cos(t * 0.4 + ph) * 0.2, -a, -0.3);
        },
        { flap: 4.2, style: 'soar' }, // (over the crater, on its heat: a beat or two now and then, otherwise soaring)
      );
      g.scale.setScalar(1.6 + i * 0.7);
    }
    if (spent()) yield;
    for (let i = 0, made = 0; i < 9 && made < 3; i++) {
      if (spent(SL[16])) yield;
      const f = this.frame(this.track.count * (0.17 + i * 0.097)),
        side = i % 2 ? 1 : -1,
        X = new Vector3(f.r.x, 0, f.r.z).normalize(),
        R = 240 + (i % 3) * 60,
        cx = f.p.x + X.x * side * 260,
        cz = f.p.z + X.z * side * 260;
      if (Math.hypot(cx - C.x, cz - C.z) < this.R * 2 + R + 250) continue; // not back over the crater
      let y = f.p.y + 120 + (i % 3) * 30,
        ok = false;
      for (let lift = 0; lift < 4 && !ok; lift++, y += 60) {
        if (spent(SL[17])) yield;
        ok = true;
        for (let q = 0; q < 24 && ok; q++) {
          const th = (q / 24) * 6.2832;
          if (this.roadNear(cx + Math.cos(th) * R, y - 40, y + 40, cz + Math.sin(th) * R, 40)) ok = false;
        }
        if (ok) break;
      }
      if (!ok) continue;
      made++;
      const sp = ((i % 2 ? -1 : 1) * 26) / R,
        ph = i * 2.3,
        yy = y;
      const g = this._firebird(
        (o, t) => {
          const a = t * sp + ph;
          o.position.set(cx + Math.cos(a) * R, yy + Math.sin(t * 0.3 + ph) * 18, cz + Math.sin(a) * R);
          o.rotation.set(Math.cos(t * 0.3 + ph) * 0.15, -a + (sp < 0 ? Math.PI : 0), sp < 0 ? 0.3 : -0.3);
        },
        { flap: 4 + (i % 3) * 0.3, style: 'soar' },
      );
      g.scale.setScalar(1.8 + (i % 3) * 0.5);
    }
    // more of them, low enough to meet. Each keeps to a long lazy circuit of its own, beside the road and over it, at the
    // speed something that size flies, banking round the ends. A circuit is only used if nothing stands in it and no other
    // road passes through it, and none goes near the cave.
    if (spent()) yield;
    {
      const t = this.track;
      let made = 0;
      for (let u = 60, k = 0; u < t.count - 60 && made < 9; u += 110, k++) {
        if (spent(SL[18])) yield;
        const f = this.frame(u),
          side = k % 2 ? 1 : -1,
          T = new Vector3(f.t.x, 0, f.t.z).normalize(),
          X = new Vector3(f.r.x, 0, f.r.z).normalize(),
          a = 80 + (k % 3) * 22,
          b = 46 + (k % 2) * 18,
          lift = 30 + (k % 4) * 8;
        const cx = f.p.x + X.x * side * 44,
          cy = f.p.y + lift,
          cz = f.p.z + X.z * side * 44;
        let ok = Math.abs(f.t.y) < 0.2 && Math.abs(f.n.y) > 0.8 && Math.hypot(cx - C.x, cz - C.z) > this.R * 2 + 200; // and not under the crater's own three
        // (and the land under the whole circuit well below it: a bird bobs seven metres and banks, and the tip of a wing then
        //  hangs eighteen below its body. The motion audit of 12 December found one with a sixth of it in a hillside beside
        //  the road at -1196,136,144: the circuit had been tried against the road and the props, not the ground.)
        for (let q = 0; q < 32 && ok; q++) {
          if (spent(SL[19])) yield;
          const th = (q / 32) * 6.2832,
            x = cx + T.x * Math.cos(th) * a + X.x * Math.sin(th) * b,
            z = cz + T.z * Math.cos(th) * a + X.z * Math.sin(th) * b;
          if (this._inCave(x, z) || this.roadNear(x, cy - 16, cy + 22, z, 16) || !this.occ.free(x, z, 9, cy - 14, cy + 20)) ok = false;
          else if (this.groundAt(x, z, cy - 400) > cy - 28) ok = false;
        }
        if (!ok) continue;
        made++;
        let th = k * 1.7,
          last = -1;
        const v = 22 + (k % 3) * 5,
          dir = k % 2 ? 1 : -1;
        const g = this._firebird(
          (o, time) => {
            const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
            last = time;
            const sn = Math.sin(th),
              c = Math.cos(th),
              sp = Math.hypot(a * sn, b * c);
            th += dir * (v / sp) * dt;
            const vx = (-T.x * a * sn + X.x * b * c) * dir,
              vz = (-T.z * a * sn + X.z * b * c) * dir;
            o.position.set(cx + T.x * c * a + X.x * sn * b, cy + Math.sin(th * 2 + k) * 7, cz + T.z * c * a + X.z * sn * b);
            o.rotation.set(Math.cos(th * 2 + k) * -0.12, Math.atan2(vx, vz), -dir * Math.min(0.6, (v * v * a * b) / (sp * sp * sp) / 19.6));
          },
          { flap: 3.4 + (k % 3) * 0.5, style: 'cruise' }, // (bursts of beats between glides, more of them climbing)
        );
        g.scale.setScalar(1.2 + (k % 3) * 0.25);
      }
    }
    // (r15: every firebird is one draw, a volume of fire: props/firebird.js)
    if (this._birds && this._birds.length) {
      const uT = { value: 0 };
      this.timeUniforms.push(uT);
      this._flock = firebirdFlock(this._birds.length, uT);
      this.group.add(this._flock, this._flock.userData.back);
    }
    // everything that burns, smokes
    if (spent()) yield;
    this._smoke(this._emitters('fumarole', [0, 2.6, 0]), {
      per: 4,
      color: [0.62, 0.56, 0.56],
      rise: 26,
      spread: 4,
      size: 7,
      life: 7,
      wind: [4, 2],
      alpha: 0.36,
      seed: 3,
    });
    if (spent()) yield;
    this._smoke(
      [
        ...this._emitters('smelter', [0, 50, 0]),
        ...this._emitters('forge', [-30, 58, -5]),
        ...this._emitters('forge', [8, 58, -5]),
        ...this._emitters('forge', [22, 58, -5]),
      ],
      { per: 9, color: [0.22, 0.17, 0.18], rise: 70, spread: 9, size: 16, life: 9, wind: [9, 4], alpha: 0.55, grow: 2.2, seed: 5 },
    );
    if (spent()) yield;
    this._smoke([...this._emitters('brazier', [0, 7.4, 0]), ...this._emitters('gantry', [16, 22, 0]), ...this._emitters('gantry', [-16, 22, 0])], {
      per: 4,
      color: [3.8, 1.3, 0.2],
      rise: 9,
      spread: 1.6,
      size: 0.55,
      life: 1.9,
      wind: [0.6, 0.3],
      additive: true,
      alpha: 0.95,
      grow: 0.2,
      range: 600,
      seed: 7,
    });
    if (spent()) yield;
    this.jets = this._emitters('geyser', [0, 30, 0]);
    // the geysers' fountains (see `geyser`): a white-hot core going up thirty metres, and round it a wider, redder spray. (Not
    // added light: on this planet's bright sky light added to it does not show, and the fountain vanished against the sky.)
    {
      // (not added light: on this planet's bright sky added light does not show, and the fountain vanished against it)
      // (THEY WERE FAINT AT NOON: point sprites, plain discs, at most ninety pixels, washed out against the midday sky. Now the
      //  same soft sheets as the crater's smoke (props/cinderAir.js `puffs`): a white-hot core of gobs going up thirty metres, a
      //  redder spray round it, and over it a dark crown of the smoke it throws off, which is what shows against a bright sky.)
      const throats = this._emitters('geyser', [0, 2.2, 0]).map((p) => ({ x: p.x, y: p.y, z: p.z, wx: 1.5, wz: 1 }));
      if (throats.length) {
        const uT = this._lavaT || (this._lavaT = { value: 0 });
        if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
        for (const [o, name] of [
          [
            { per: 16, life: 1.3, rise: 32, size: [3.2, 7], spread: 1.4, alpha: 0.95, col: [4.2, 2.0, 0.45], low: [0.6, 0.2, 0.03], lowH: 20, seed: 61 },
            'geyser core',
          ],
          [
            { per: 12, life: 1.8, rise: 22, size: [4.5, 10], spread: 3.4, alpha: 0.7, col: [2.6, 0.55, 0.08], low: [0.4, 0.08, 0.01], lowH: 15, seed: 62 },
            'geyser spray',
          ],
          [
            { per: 8, life: 7, rise: 70, size: [7, 24], spread: 6, alpha: 0.5, col: [0.11, 0.085, 0.085], low: [1.6, 0.3, 0.04], lowH: 18, seed: 63 },
            'geyser smoke',
          ],
        ]) {
          const m = puffs(name === 'geyser smoke' ? throats.map((q) => ({ ...q, y: q.y + 18, wx: 14, wz: 6 })) : throats, { ...o, range: 1100 }, uT);
          m.name = name;
          this.group.add(m);
        }
      }
    }
    // SOFT FIRE on the smelters' crowns and the ziggurat's top (they were solid flames, cones from the road): flame going up in
    // soft sheets, white-yellow at the root and red as it goes, and over it the smoke it makes (props/cinderAir.js `puffs`)
    {
      const uT = this._lavaT || (this._lavaT = { value: 0 });
      if (!this.timeUniforms.includes(uT)) this.timeUniforms.push(uT);
      for (const [prop, at, k] of [
        ['smelter', [0, 48.3, 0], 1],
        ['ziggurat', [0, 44.9, 0], 0.7],
      ]) {
        const pts = this._emitters(prop, at).map((p) => ({ x: p.x, y: p.y, z: p.z, wx: 2 * k, wz: 1 * k }));
        if (!pts.length) continue;
        const fire = puffs(
            pts,
            {
              per: 14,
              life: 1.2,
              rise: 13 * k,
              size: [5 * k, 8 * k],
              spread: 1.6 * k,
              alpha: 0.95,
              col: [3.9, 1.6, 0.3],
              low: [1.2, 0.7, 0.2],
              lowH: 4 * k,
              range: 1500,
              seed: 71,
            },
            uT,
          ),
          smoke = puffs(
            pts.map((q) => ({ ...q, y: q.y + 8 * k, wx: 20, wz: 9 })),
            {
              per: 7,
              life: 9,
              rise: 60 * k,
              size: [8 * k, 26 * k],
              spread: 5,
              alpha: 0.42,
              col: [0.12, 0.09, 0.09],
              low: [1.4, 0.3, 0.05],
              lowH: 10,
              range: 1800,
              seed: 72,
            },
            uT,
          );
        fire.name = prop + ' fire';
        smoke.name = prop + ' smoke';
        this.group.add(fire);
        if (prop !== 'smelter') this.group.add(smoke); // (the smelters' smoke is the stacks' own, below)
      }
    }
    // the mountain spits
    if (spent()) yield;
    this.bombs = new Sparks(600);
    if (spent()) yield;
    this.group.add(this.bombs.points);
    if (spent()) yield;
    this._bombT = 2;
  }

  /**
   * A FIREBIRD'S FLIGHT (r15): a mover like `_flyer`'s, whose object is never drawn: it carries the bird's place, turn and size,
   * which `tick` writes into the flock (props/firebird.js), with how fast its wings beat (`flap`, beats a second x 2pi) and how
   * it flies (`style`: 'soar', long glides on the crater's heat; 'cruise', bursts of beats between glides). The wingbeat
   * itself, its glides and its bursts are worked out in props/firebird.js.
   */
  _firebird(fn, { flap = 3, style = 'cruise' } = {}) {
    const grp = new Group();
    (this._birds ||= []).push({ grp, flap, style, ph: this.movers.length * 1.7 });
    this.movers.push({ grp, fn });
    return grp;
  }

  /**
   * r14 (Cinder over its frame rule): WHAT IS INSIDE THE CAVE IS NOT DRAWN FROM FAR OFF. The Crystal Cave is a closed shell; its
   * crystals, chandeliers, pools, falls and its lit inner skin were all drawn from the start line, 1.6 km away, behind the
   * shell (about 110 thousand triangles and 30 draws a frame there). Beyond `R` metres of the cave's road they are switched off
   * (a little slack, so the line does not flicker); the shell itself, and anything outside it, is always drawn. The props are
   * switched by their batch's `far` (Scatter `cull` keeps them off), the cave's own meshes directly.
   */
  _caveCull(p) {
    const c = this.caveLine;
    if (!c || !this._caveOwn) return;
    const B = this.sc.built;
    if (B && B.length !== this._caveN) {
      // (the batches are made a slice at a time: look again whenever more have come)
      this._caveN = B.length;
      const keep = new Set(['geode', 'chandelier_a', 'chandelier_b', 'lavapool']);
      this._caveB = B.filter((b) => keep.has(b.prop) && this._inCave(b.c.x, b.c.z));
      for (const b of this._caveB) if (b.far0 === undefined) b.far0 = b.far;
      this._caveOff = undefined;
    }
    let d = Infinity;
    for (let i = 0; i < c.length; i += 3) d = Math.min(d, (c[i].x - p.x) ** 2 + (c[i].z - p.z) ** 2);
    d = Math.sqrt(d);
    // (r15: AND WHEREVER A MOUTH IS LOOKED INTO. From further off than R the inside was off, so a camera flying in toward a
    //  mouth saw through it (the shell is drawn from outside only) and then had the whole cave pop in at 520 m. Now the inside
    //  is drawn from any distance up to 2.4 km in front of either mouth, within a wide cone round the way out of it.)
    const n = c.length - 1,
      see = [
        [c[0], c[Math.min(n, 4)]],
        [c[n], c[Math.max(0, n - 4)]],
      ].some(([m, q]) => {
        const tx = m.x - q.x,
          tz = m.z - q.z,
          tl = Math.hypot(tx, tz) || 1,
          vx = p.x - m.x,
          vz = p.z - m.z,
          along = (vx * tx + vz * tz) / tl,
          side = Math.abs((vx * tz - vz * tx) / tl);
        return along > -20 && along < 2400 && side < 90 + along * 0.85;
      });
    const R = 520,
      off = !see && (this._caveOff ? d > R - 40 : d > R);
    if (off === this._caveOff) return;
    this._caveOff = off;
    for (const m of this._caveOwn) m.visible = !off;
    for (const b of this._caveB || []) {
      b.far = off ? -1 : b.far0;
      b.solid.visible = !off && !b.isLo;
      if (b.lo) b.lo.visible = !off && b.isLo;
      if (b.glow) b.glow.visible = !off;
    }
  }

  afterScatter(reg) {
    super.afterScatter(reg);
    // (r16: every flame of the circuit, soft fire, one draw: props/softflame.js)
    this._fires = softFlames(this);
  }
  tick(dt, time, camera) {
    if (this._fires) this._fires.update(camera, time);
    if (this.veinTex) this.veinTex.offset.set(time * 0.0016, time * 0.0011); // the veins creep downhill
    if (camera) this._caveCull(camera.position);
    if (this._flock && camera)
      this._birds.forEach((b, i) => {
        if (!b.grp.visible) b.grp.scale.setScalar(0); // (a mover put away)
        firebirdPlace(this._flock, i, b, dt, time, camera);
      });
    if (!this.bombs) return;
    this._bombT -= dt;
    if (this._bombT <= 0) {
      // GOBS OF FIRE THROWN UP OUT OF THE CRATER'S LAKE. (They were drawn sixteen metres across, a point of light that size at
      // any distance, and four in ten of the bursts came out of the ROAD at the head of the Eruption Field (`this.vent` was a
      // point on the road): from the seat they were "white-hot glare discs beside/over the road". Lava erupts only out of
      // lava: the road's bursts are gone, and a gob is two metres.)
      this._bombT = 0.8 + Math.random() * 2.2;
      const c = this.C,
        y = this.lakeY + 4;
      if (camera.position.distanceToSquared(this._v.set(c.x, y, c.z)) < 3000 * 3000)
        this.bombs.burst(
          40,
          c.x + (Math.random() - 0.5) * 200,
          y,
          c.z + (Math.random() - 0.5) * 200,
          0,
          70,
          0,
          40,
          3.4,
          0.9 + Math.random() * 0.5,
          0.12,
          3.4,
          2.2,
          26,
          1.0,
        );
    }
    // geysers blow now and then: whichever one is nearest the driver's line of sight
    this._jetT = (this._jetT || 0) - dt;
    if (this._jetT <= 0 && this.jets.length) {
      this._jetT = 0.12 + Math.random() * 0.25;
      for (let k = 0; k < 8; k++) {
        const j = this.jets[(Math.random() * this.jets.length) | 0];
        if (camera.position.distanceToSquared(j) < 520 * 520) {
          this.bombs.burst(22, j.x, j.y - 22, j.z, 0, 46, 0, 9, 3.4, 1.0 + Math.random() * 0.6, 0.15, 1.6, 1.4, 30, 0.6); // (gobs a metre and a half: they were ten, glare discs)
          break;
        }
      }
    }
    this.bombs.update(dt);
  }
}
CinderScenery.prototype._v = new Vector3();

/**
 * This world, as the game knows it: its sky, what lies under the circuit, how the road is painted, who builds the scenery and the
 * districts a lap passes through. A file in this folder that exports WORLD is a world (its id is the file's name in lower case);
 * tools/registry.mjs finds it, nothing lists it.
 */
// Kessra — ashfall. Basalt black, ember red, molten orange; blue flame where it matters.
export const WORLD = {
  sky: 'ashfall',
  ground: 'lava',
  floor: 2,
  look: {
    asphalt: '#3b3537',
    wear: '14,9,9',
    kerb: ['#f2c230', '#1c1a1c'],
    edge: '#ffcf70',
    dash: '#ffae5c',
    centre: '#ff4a1a',
    shell: 0x5a4d50,
    shellRough: 0.5,
    shellMetal: 0.35,
    cream: [0.33, 0.28, 0.28],
    dark: [0.07, 0.06, 0.07],
    accent: [1.0, 0.24, 0.04],
    belly: [0.15, 0.11, 0.11],
    glass: 0xffb38a,
    gate: 0x1a1416,
    ice: 0xffffff,
    glow: { base: [3.4, 0.42, 0.08], magnet: [3.3, 2.3, 0.4], launch: [0.5, 1.5, 3.6], pad: [3.3, 2.3, 0.4], white: [2.8, 1.8, 1.0] },
    // CINDER'S GENERAL LIGHT, DOWN (16 December; the owner: "general ambient lighting was jacked up without be asking for it",
    // "lighting should feel like it has sources", "shadows are fun, exciting"). Only the lift is down; every source (lava, fire,
    // crystals, lamps, rings, kerbs, the sun) is as it was. Old values beside each, so any one can be put back. The sky's own
    // light on the ground is the `ashfall` row's envIntensity in render/Sky.js (1.6 → 0.4).
    fill: 0.07, // (was the default 0.25: Graphics' hemisphere fill on every surface)
    // (the road's own light, [thrown from the kerbs, fill across]; was the default [0.06, 0.028]. Only the fill across is down:
    //  the light thrown from the kerbs is the kerb lights' own, a source, kept at 0.06 (the task: take down general light, not
    //  sources). The helper had halved it too, as it lit Glowstone Deep's road grey from kerb to kerb: his call if he wants it.)
    roadSpill: [0.06, 0.004],
    pipeFill: 0.012, // (was 0.09: the Hellmouth's road, a grey tube that washed out the ribs' shadows)
  },
  Scenery: CinderScenery,
  districts: [
    { id: 'forge', name: 'Forgegate', blurb: 'Every car on this grid was hammered out right here.', anchor: null, lead: 0 },
    { id: 'switchbacks', name: 'Ember Switchbacks', blurb: 'Two hairpins up the flank. Mind the fumaroles.', anchor: 'Brimstone Twist', lead: 40 },
    { id: 'caldera', name: 'The Caldera', blurb: 'A lap of the rim, with the old gods watching.', anchor: 'Caldera Ring', lead: 120 },
    { id: 'hellmouth', name: 'Hellmouth', blurb: 'Down the throat, out through the ribs of something enormous.', anchor: 'Magma Dive', lead: 40 },
    { id: 'eruption', name: 'Eruption Field', blurb: 'The volcano throws rocks. Today it throws you.', anchor: 'Eruption', lead: 420 },
    { id: 'deep', name: 'Glowstone Deep', blurb: 'Under the mountain. Crystals, firefalls, and no speed limit.', anchor: 'Glowstone Deep', lead: 230 },
    { id: 'wall', name: 'The Cinder Wall', blurb: 'Sideways past the firefalls.', anchor: 'Cinder Wall', lead: 200 },
    { id: 'firefall', name: 'Charwood', blurb: 'It was a forest once. It is very dry now.', anchor: 'Firefall Loop', lead: 120 },
    { id: 'styx', name: 'The Styx', blurb: 'One river of fire, one bridge, missing.', anchor: 'Lava Hop', lead: 420 },
  ],
  labels: [
    'Waking the volcano',
    'Cooling basalt',
    'Lighting Forgegate',
    'Cutting switchbacks',
    'Raising the idols',
    'Opening Hellmouth',
    'Priming the eruption',
    'Growing crystals',
    'Building the Cinder Wall',
    'Burning Charwood',
    'Flooding the Styx',
    'Scattering ruins',
    'Filling the stands',
    'Releasing the firebirds',
  ],
  ui: ['#ff7a1a', '#ffd23a'],
  music: { root: -5, tempo: 1.06 },
};
