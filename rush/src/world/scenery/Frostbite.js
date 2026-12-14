// BOREAS — Frostbite Peaks. A mountain that the road was thrown over like a scarf:
// Hearthstone Lodge, Stormcrown Summit, the Avalanche Chute, the Crevasse, Mirror Lake,
// Glacier Gate, the lift line and Timberline village. Snow, timber and warm windows.
import { registerPalette, SURF, surfOf } from '../Surface.js';
import { spent, slots } from '../../core/Slice.js';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  LOD,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  RGBADepthPacking,
  Sphere,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { frostTexture } from '../../render/TrackMesh.js';
import { iceLook } from '../../render/Ice.js';
import { SceneryBase, propKit } from '../SceneryBase.js';
import { Geo, hipGeo, rgb } from '../Geo.js';
import { shore } from '../Terrain.js';
import { makeRng, fbm3, ridged3, smoothstep, lerp } from '../../core/math.js';
import { sectionPoint } from '../../track/Section.js';
import { climbTower, CLIMB } from '../props/climb.js';
import { FLAG } from '../../track/Track.js';
import { iceberg } from '../props/iceberg.js';
import { icePalace } from '../props/icepalace.js';
import { chuteMast, snowShed, chuteDeck, lipFence, openBox, CHUTEDECK_SEATS, PIPE, SHED, LIPFENCE } from '../props/chute.js';

const SL = slots(26); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const P = {
  snow: 0xf4f9ff,
  shade: 0xc9def0,
  ice: 0x9fdcf0,
  deep: 0x4fa8d0,
  pine: 0x1d4a44,
  pine2: 0x2c6a58,
  bark: 0x4a2c1e,
  timber: 0x8a5232,
  dtimber: 0x56301e,
  red: 0xb8323a,
  mustard: 0xe8b030,
  stone: 0x66748a,
  dstone: 0x3e4a60,
  navy: 0x1f2f4f,
  steel: 0x8fa2b8,
  black: 0x161a24,
  cable: 0x2a2e36,
  white: 0xffffff,
  fur: 0x6b4a36,
  tusk: 0xf2ead8,
  orange: 0xff8a2a,
};
// (ice is smooth and hard, not snow's crust: it takes the plain grain, `paint`; the props that are wholly ice have the lake's
//  own ice material besides. Black is ironwork (stovepipes, lanterns, the cable) unless a prop says otherwise.)
registerPalette(P, { ice: 'paint', deep: 'paint', black: 'iron', white: 'plaster', navy: 'metal', cable: 'iron' });
const G = {
  warm: [3.4, 1.8, 0.6],
  fire: [3.6, 1.2, 0.2],
  aurora: [0.4, 3.0, 1.2],
  ice: [0.5, 2.2, 3.0],
  violet: [1.8, 0.6, 3.2],
  red: [3.2, 0.3, 0.2],
  white: [2.2, 2.5, 2.8],
};
// (how far the lift's cable sags at the middle of a span, at most: see `liftcable`)
const LIFT_SAG = 1.4,
  GRIP_PIN = -0.22; // (the height of the pin the car hangs on, under the cable's top, 0.5 out)
const BRIGHT = [0xff4f6a, 0x39c8e6, 0xffd34a, 0x9a6bff, 0x52d68a, 0xff8a3a];
const ICESPIKES = ['icespike', 'icespike2', 'icespike3', 'icespike4'];
const FISHHUTS = ['fishhut', 'fishhut_b', 'fishhut_c', 'fishhut_d'];
const FILLERS = new Set(['pine', 'pine_b', 'pine_c', 'drift', ...ICESPIKES, 'boulder', 'snowman', 'penguin', 'igloo', 'lantern', 'iceberg', 'gateflag']);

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
function frostProps() {
  const [K, def] = propKit();
  // a square rod from one point to another: braces, stays, rails
  const rod = (s, col, a, b, th = 0.3) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(new BoxGeometry(th, L, th), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dz, dy), 0, -Math.asin(dx / L));
  };
  // For the props that are one unit tall and drawn stretched in y (trestle, sledtrestle, icepier): a member from a to b that keeps a
  // level cross-section tw by td however it is stretched (`strut`: legs, posts), and one that keeps an upright cross-section ty
  // (in units of the stretch) by td (`tie`: braces, girts). A rotated box would be stretched across its own thickness instead.
  // (Each matrix has a determinant equal to the run along its long axis: dy for a strut, dx for a tie. Below nothing, the box is
  //  turned inside out, seen through from outside and lit from within (tools/inside-out.mjs found five trestle braces so); the
  //  box is the same from either end, so the ends are swapped instead.)
  const strut = (s, col, a, b, tw, td) => {
      if (b[1] < a[1]) [a, b] = [b, a];
      const g = new BoxGeometry(tw, 1, td);
      g.applyMatrix4(
        new Matrix4().set(1, b[0] - a[0], 0, (a[0] + b[0]) / 2, 0, b[1] - a[1], 0, (a[1] + b[1]) / 2, 0, b[2] - a[2], 1, (a[2] + b[2]) / 2, 0, 0, 0, 1),
      );
      s.add(g, col);
    },
    tie = (s, col, a, b, ty, td) => {
      if (b[0] < a[0]) [a, b] = [b, a];
      const g = new BoxGeometry(1, ty, td);
      g.applyMatrix4(
        new Matrix4().set(b[0] - a[0], 0, 0, (a[0] + b[0]) / 2, b[1] - a[1], 1, 0, (a[1] + b[1]) / 2, b[2] - a[2], 0, 1, (a[2] + b[2]) / 2, 0, 0, 0, 1),
      );
      s.add(g, col);
    };
  // A ROCK AND THE SNOW ON IT, as Geo.rock makes the rock (the same displacement, so the same shape). The snow is laid on the
  // rock and not through it: each corner of the rock is given a depth of snow by how far its (smoothed) face looks up, deepest
  // on the crown and thinning to nothing where the flank is too steep to hold it, lifted along that same direction, so the cap
  // follows every facet and its edge comes down onto the rock in a soft wedge, not a cliff; round its open edge a lip down to
  // the rock so that no gap shows from below. (The old cap was a flattened ball through the top of the rock: its facets poked
  // out of the rock's as two white triangles.) Both in the rock's own frame, radius `r`: place them with the same transform.
  // `up`: the least upward look that holds any snow; `depth`: how deep it lies on the crown, in the rock's own units.
  // (`thin`: the same stone less the twelve corners five faces meet at (thinIco), for a far version)
  function snowRock(r, seed, rough, detail, up, depth = 0.34, thin = false) {
    let g = new IcosahedronGeometry(1, detail);
    {
      const p0 = g.attributes.position;
      for (let k = 0; k < p0.count; k++) {
        const px = p0.getX(k),
          py = p0.getY(k),
          pz = p0.getZ(k),
          d = 1 + (fbm3(px * 1.6 + seed, py * 1.6 + seed * 1.7, pz * 1.6, 4) - 0.5) * 2 * rough;
        p0.setXYZ(k, px * d * r, py * d * r, pz * d * r);
      }
    }
    if (thin) g = thinIco(g);
    const p = g.attributes.position;
    g.computeVertexNormals();
    // (corners in the same place are one corner: its direction is the sum of the faces that meet there, weighted by their size)
    const key = (k) => Math.round(p.getX(k) * 500) + ',' + Math.round(p.getY(k) * 500) + ',' + Math.round(p.getZ(k) * 500),
      nrm = new Map();
    for (let t = 0; t < p.count; t += 3) {
      const ax = p.getX(t),
        ay = p.getY(t),
        az = p.getZ(t),
        ux = p.getX(t + 1) - ax,
        uy = p.getY(t + 1) - ay,
        uz = p.getZ(t + 1) - az,
        vx = p.getX(t + 2) - ax,
        vy = p.getY(t + 2) - ay,
        vz = p.getZ(t + 2) - az,
        f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let e = 0; e < 3; e++) {
        const id = key(t + e),
          n = nrm.get(id) || [0, 0, 0];
        n[0] += f[0];
        n[1] += f[1];
        n[2] += f[2];
        nrm.set(id, n);
      }
    }
    const lay = new Map(); // corner -> [where the snow's surface is over it]
    for (const [id, n] of nrm) {
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      n[0] /= l;
      n[1] /= l;
      n[2] /= l;
      lay.set(id, n);
    }
    // (the rock's own light: half the facet's and half the smoothed corner's, so that its faces still read as split stone but
    //  the edges between them are worn and do not glint like a cut gem)
    const nr = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const n = lay.get(key(k)),
        x = nr.getX(k) * 0.45 + n[0] * 0.55,
        y = nr.getY(k) * 0.45 + n[1] * 0.55,
        z = nr.getZ(k) * 0.45 + n[2] * 0.55,
        l = Math.hypot(x, y, z) || 1;
      nr.setXYZ(k, x / l, y / l, z / l);
    }
    const thick = (k) => {
        const n = lay.get(key(k)),
          f = Math.min(1, Math.max(0, (n[1] - up) / 0.4)),
          drift = 0.75 + 0.5 * fbm3(p.getX(k) * 0.5 + seed, 3.1, p.getZ(k) * 0.5, 2); // (deeper where it has drifted)
        return f * f * (3 - 2 * f) * depth * r * 0.2 * drift;
      },
      lift = (k) => {
        const n = lay.get(key(k)),
          h = thick(k) + 0.035; // (never quite on the rock: the two would flicker where they meet)
        return [p.getX(k) + n[0] * h, p.getY(k) + n[1] * h, p.getZ(k) + n[2] * h];
      },
      base = (k) => [p.getX(k), p.getY(k), p.getZ(k)],
      out = [],
      nrmOut = [],
      colOut = [],
      top = depth * r * 0.2,
      // (thin snow is grey: the rock shows through it. The cap's colour goes from that at its edge to white where it lies deep,
      //  so its edge is a soft thinning and not a line drawn round a facet)
      shadeOf = (k) => {
        const f = Math.min(1, thick(k) / (top * 0.45));
        return 0.6 + 0.4 * f * f * (3 - 2 * f);
      },
      edges = new Map();
    for (let t = 0; t < p.count; t += 3) {
      const ks = [t, t + 1, t + 2];
      if (!ks.some((k) => thick(k) > 0.01)) continue;
      for (const k of ks) {
        out.push(...lift(k));
        nrmOut.push(...lay.get(key(k)));
        const c = shadeOf(k);
        colOut.push(c * 0.97, c * 0.985, c);
      }
      for (let e = 0; e < 3; e++) {
        const a = ks[e],
          b = ks[(e + 1) % 3],
          ka = key(a),
          kb = key(b),
          id = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        if (edges.has(id)) edges.delete(id);
        else edges.set(id, [a, b]);
      }
    }
    // the lip: each open edge (the face it belongs to runs a -> b, so the lip turned the same way faces out)
    for (const [a, b] of edges.values()) {
      const A = lift(a),
        B = lift(b),
        a0 = base(a),
        b0 = base(b);
      out.push(...A, ...a0, ...b0, ...A, ...b0, ...B);
      // (the lip faces out across the edge: the way from the cap's middle out, flattened onto the rock there)
      const na = lay.get(key(a)),
        nb = lay.get(key(b)),
        ca = shadeOf(a) * 0.9,
        cb = shadeOf(b) * 0.9;
      nrmOut.push(...na, ...na, ...nb, ...na, ...nb, ...nb);
      colOut.push(ca, ca, ca, ca, ca, ca, cb, cb, cb, ca, ca, ca, cb, cb, cb, cb, cb, cb);
    }
    const cap = new BufferGeometry();
    cap.setAttribute('position', new BufferAttribute(new Float32Array(out), 3));
    cap.setAttribute('normal', new BufferAttribute(new Float32Array(nrmOut), 3));
    cap.setAttribute('color', new BufferAttribute(new Float32Array(colOut), 3));
    return { rock: g, cap };
  }
  // ── nature ──
  // A TIER OF A SPRUCE, ITS BOUGHS BOWED UNDER THE SNOW. (It was a ragged cone under a white cone: from any distance a stack of
  // party hats.) Each of `seg` boughs runs out from the trunk and down, and its tip hangs below the line of the tier; between
  // two boughs the tier is drawn in and up, so the tier's edge is a star of hanging points and not a circle. The snow lies on
  // the upper boughs and thins down them (white at the trunk, the green coming through towards the tips), and under the
  // tier a shallow cone of shadowed boughs goes back in to the trunk. Every other bough is shorter and hangs a little higher.
  // (`far`: from the apex straight out to the same hanging tips and in to the same valleys, 2 faces a bough and not 6, the
  //  white thinning to green down it; only the lowest tier keeps its underside: the tier below covers the rest from anywhere a
  //  far tree is seen from.)
  const pineTier = (s, r, h, y, seg, rot, far = false, under = true) => {
    const S = [],
      V = [],
      T = [];
    for (let i = 0; i < seg; i++) {
      const a = rot + (i / seg) * 6.2832,
        av = a + 3.1416 / seg,
        o = i % 2,
        rt = r * (o ? 0.84 : 1),
        tw = 0.08 * (o ? -1 : 1);
      S.push([Math.cos(a) * r * 0.42, y + h * (o ? 0.5 : 0.44), Math.sin(a) * r * 0.42]);
      V.push([Math.cos(av) * r * 0.58, y + h * 0.3, Math.sin(av) * r * 0.58]);
      T.push([Math.cos(a + tw) * rt, y - h * (o ? 0.02 : 0.08), Math.sin(a + tw) * rt]);
    }
    const mesh = (pts, tris, up) => {
      const g = new BufferGeometry(),
        idx = [];
      for (const [a, b, c] of tris) {
        // (each face turned out: up and out for the top of the tier, down for its underside)
        const A = pts[a],
          B = pts[b],
          C = pts[c],
          ux = B[0] - A[0],
          uy = B[1] - A[1],
          uz = B[2] - A[2],
          vx = C[0] - A[0],
          vy = C[1] - A[1],
          vz = C[2] - A[2],
          nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx,
          out = up ? nx * (A[0] + B[0] + C[0]) + nz * (A[2] + B[2] + C[2]) + ny * 0.5 : -ny;
        idx.push(...(out < 0 ? [a, c, b] : [a, b, c]));
      }
      g.setAttribute('position', new BufferAttribute(new Float32Array(pts.flat()), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const n = seg,
      capT = [],
      bandT = [],
      unT = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      capT.push([0, 1 + i, 1 + j]);
      bandT.push([i, n + i, 2 * n + i], [i, 2 * n + i, j], [j, 2 * n + i, n + j]);
    }
    if (far) {
      // (from the apex straight out to the hanging tips and in to the valleys: the snow thinning to green down it)
      const pts = [[0, y + h, 0], ...T, ...V],
        tris = [];
      for (let i = 0; i < n; i++) tris.push([0, 1 + i, 1 + n + i], [0, 1 + n + i, 1 + ((i + 1) % n)]);
      s.add(mesh(pts, tris, true), P.pine2, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.snow);
    } else {
      // (the snow on the upper boughs; below it each bough sags out and down to its hanging tip, the valleys between drawn in)
      s.add(mesh([[0, y + h, 0], ...S], capT, true), P.snow);
      s.add(mesh([...S, ...T, ...V], bandT, true), P.pine2, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.shade);
    }
    if (under) {
      // (the underside: from the tips and the valleys in to the trunk)
      const U = [...T, ...V, [0, y + h * 0.1, 0]],
        tris = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        tris.push([i, n + i, 2 * n], [n + i, j, 2 * n]);
      }
      s.add(mesh(U, tris, false), P.pine);
    }
  };
  // THREE SPRUCES THAT ARE NOT ONE TREE SCALED: `pine`, in its prime, four tiers; `pine_b`, old and tall, five narrower tiers
  // high on a long bare trunk; `pine_c`, young and squat, three broad tiers down to the snow and heavy with it. Each has a trunk
  // with its root flare showing under the lowest boughs, and the snow banked round its foot (the tree well).
  const PINES = {
    pine: {
      trunk: [0.2, 0.36, 9.4],
      tiers: [
        [3.3, 3.2, 2.1, 6, 0.2],
        [2.6, 3.0, 4.2, 6, 1.1],
        [1.95, 2.9, 6.2, 5, 0.5],
        [1.25, 3.1, 8.1, 5, 1.6],
      ],
    },
    pine_b: {
      trunk: [0.18, 0.4, 11.6],
      tiers: [
        [2.55, 2.8, 3.5, 6, 0.7],
        [2.2, 2.7, 5.4, 6, 1.5],
        [1.85, 2.6, 7.3, 5, 0.3],
        [1.4, 2.6, 9.1, 5, 1.2],
        [0.9, 2.8, 10.9, 4, 0.1],
      ],
    },
    pine_c: {
      trunk: [0.16, 0.3, 4.6],
      tiers: [
        [2.5, 2.5, 1.05, 6, 0.9],
        [1.85, 2.4, 2.6, 5, 0.1],
        [1.1, 2.5, 4.1, 5, 1.3],
      ],
    },
  };
  const pine = (s, kind, far) => {
    const K = PINES[kind],
      [rt, rb, ht] = K.trunk;
    s.surf('wood');
    s.add(new CylinderGeometry(rt, rb, ht, far ? 3 : 5, 1, true), P.bark, 0, ht / 2 - 0.2, 0);
    if (!far) s.add(new CylinderGeometry(rb, rb * 1.7, 0.5, 5, 1, true), P.bark, 0, 0.05, 0); // (the root flare)
    s.surf(null);
    s.add(new ConeGeometry(rb * 3.6, 0.55, far ? 3 : 5, 1, true), P.snow, 0, 0.12, 0, 0, 0.3, 0); // (the snow banked round its foot)
    // (only the lowest tier has an underside, near or far: the tier below hides the rest from anywhere but right under the
    //  tree, and there the trunk and the lowest boughs are what is seen)
    K.tiers.forEach(([r, h, y, seg, rot], i) => pineTier(s, r, h, y, far ? Math.max(4, seg - 1) : seg, rot, far, i === 0));
  };
  for (const kind of Object.keys(PINES))
    def(kind, (s) => pine(s, kind, false), {
      anim: 'sway',
      // (the same tiers at the same heights, widths and turns, a bough fewer round, each bough's mid point and tip as one)
      far: (s) => pine(s, kind, true),
      // (round 9, draw calls: the three kinds made three sets of squares where there had been one; in squares of 800 m the three
      //  together cost what one did in squares of 500)
      cell: 800,
    });
  // A DRIFT the wind built: long and low on the side the wind comes from, a sharp crest, and the lee side cut steep under a
  // cornice that leans over; a smaller tongue of it trailing off. (It was a smooth flattened ball.)
  // (`far`: the same two lumps from the same numbers, the big one less its twelve sharpest corners (thinIco), the tongue as it
  //  is. It was a flattened ball: the crest, the cornice and the tongue went as it was swapped.)
  // (one lump of drifted snow: `r` across, stretched by sx sy sz, its crest carried over to the lee (+x before `ry` turns it))
  const driftLump = (s, r, x, z, sx, sy, sz, seed, detail, far, y = 0, ry = 0) => {
    const g = new IcosahedronGeometry(1, detail),
      p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      let X = p.getX(k),
        Y = p.getY(k),
        Z = p.getZ(k);
      const d = 1 + (fbm3(X * 1.4 + seed, Y * 1.4, Z * 1.4 + seed, 3) - 0.5) * 0.4;
      X *= d;
      Z *= d;
      Y = Y < 0 ? -0.15 : Y * d;
      X += Y * 0.55; // (the crest carried over to the lee, +x: the cornice)
      p.setXYZ(k, X * r * sx, Y * r * sy, Z * r * sz);
    }
    const o = far && detail === 1 ? thinIco(g) : g;
    o.computeVertexNormals();
    s.add(o, P.snow, x, y, z, 0, ry, 0, 1, 1, 1, P.shade);
  };
  // A DRIFT THE WIND BUILT (round 9: two lumps of noise, a blob). The wind comes from -x. A crescent of snow: the long slope
  // up from the windward side scoured into sastrugi (low sharp ridges running with the wind, each cut steep on its lee), a
  // sharp crest curving back at its ends into two horns trailing downwind, and the lee face falling steep under a CORNICE: a
  // lip of wind-packed snow carried out over the face, undercut, its underside in blue shade. The body is one sheet over a grid
  // (its edges a hand under the ground), the cornice a wedge drawn along the crest. (`far`: the same sheet on a coarser grid and
  // the same cornice in fewer pieces, from the same numbers.)
  const DRIFT = { x0: -7.5, x1: 4.2, w: 4.6, hc: 1.9 },
    driftCrest = (z) => 1.6 - 0.16 * z * z, // (the crest line: forward in the middle, the horns trailing back at the ends)
    driftH = (x, z) => {
      const { x0, w, hc } = DRIFT,
        e = Math.max(0, 1 - (z / w) ** 2),
        h = hc * e ** 0.7,
        xc = driftCrest(z);
      let y;
      if (x <= xc) {
        const t = Math.max(0, (x - x0) / (xc - x0));
        y = h * t ** 1.5;
        // sastrugi: ridges along the wind, sharp-topped, strongest on the upper windward slope
        const rz = z * 2.3 + 0.8 * Math.sin(x * 0.45),
          ridge = (1 - Math.abs(Math.sin(rz))) ** 5;
        y += ridge * 0.22 * t * (1 - t * 0.5) * e;
      } else y = h * Math.max(0, 1 - ((x - xc) / (1.1 + 0.5 * e)) ** 1.4);
      // (the sheet's own edge goes down into the ground all round an oval, so no corner of the grid stands on a slope)
      const ell = Math.hypot((x - (DRIFT.x0 + DRIFT.x1) / 2) / ((DRIFT.x1 - DRIFT.x0) / 2), z / w);
      return y - 0.22 - 2.2 * Math.max(0, ell - 0.82);
    };
  const drift = (s, far) => {
    const { w } = DRIFT,
      // (the grid runs across the crest, not along x: a line of it lies on the crest at every z, so the crest stays sharp with
      //  few triangles; finer near the crest and the lee face, coarser down the long windward slope)
      us = far ? [-9.1, -4.4, -1.5, 0, 1.2, 2.6] : [-9.1, -5.2, -2.6, -1.0, 0, 0.6, 1.4, 2.6],
      nz = far ? 4 : 5,
      nx = us.length - 1,
      pos = [],
      idx = [];
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const z = -w + (2 * w * j) / nz,
          x = driftCrest(z) + us[i];
        pos.push(x, driftH(x, z), z);
      }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const a = i * (nz + 1) + j,
          b = a + 1,
          c = a + nz + 1,
          d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    const sheet = new BufferGeometry();
    sheet.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    sheet.setIndex(idx);
    sheet.computeVertexNormals();
    s.surf('snow').add(sheet, P.shade, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.snow);
    // the cornice: along the crest, a wedge whose top runs on from the crest, whose tip hangs out over the lee face, and whose
    // underside goes back in under it (in section: crest, tip, undercut), thinning to nothing towards the horns
    const n = far ? 3 : 5,
      cp = [],
      ci = [],
      zs = 3.3;
    for (let k = 0; k <= n; k++) {
      const z = -zs + (2 * zs * k) / n,
        e = Math.max(0, 1 - (z / zs) ** 2),
        xc = driftCrest(z),
        yc = driftH(xc, z),
        o = 0.75 * e ** 0.6,
        hh = 0.42 * e ** 0.6;
      cp.push(xc - 0.25, yc - 0.03, z, xc + o, yc - hh * 0.35, z, xc + 0.2, yc - hh, z);
    }
    for (let k = 0; k < n; k++)
      for (let e = 0; e < 3; e++) {
        const a = k * 3 + e,
          b = k * 3 + ((e + 1) % 3),
          c = a + 3,
          d = b + 3;
        ci.push(a, c, b, b, c, d);
      }
    const lip = new BufferGeometry();
    lip.setAttribute('position', new BufferAttribute(new Float32Array(cp), 3));
    lip.setIndex(ci);
    lip.computeVertexNormals();
    s.add(lip, P.shade, 0, 0, 0, 0, 0, 0, 1, 1, 1, P.snow);
    s.surf(null);
  };
  def('drift', (s) => drift(s, false), { far: (s) => drift(s, true) });
  def(
    'boulder',
    (s) => {
      // A BOULDER WITH SNOW LYING ON IT. (The snow was a flattened ball through the top of the rock, and its facets poked out
      // of the rock's in two white triangles.) The cap is made from the rock itself: every face of it that looks up far enough
      // to hold snow, lifted off the rock by the snow's depth, so that it follows every facet; and round its edge a lip down to
      // the rock, so that it has a thickness and no gap shows under it.
      const { rock, cap } = snowRock(5, 13, 0.42, 3, 0.34, 0.5);
      s.surf('rock').add(rock, P.dstone, 0, 2, 0, 0, 13, 0, 1.1, 0.8, 0.95, P.stone).surf(null);
      s.surf('snow').add(cap, P.snow, 0, 2, 0, 0, 13, 0, 1.1, 0.8, 0.95, P.white).surf(null);
    },
    {
      cast: true,
      far: (s) => {
        // (cut twice, not once, less its twelve sharpest corners: cut once, its crown went to a few big facets and the cap of
        //  snow to a box lid as it was swapped)
        const { rock, cap } = snowRock(5, 13, 0.42, 2, 0.34, 0.5, true);
        s.surf('rock').add(rock, P.dstone, 0, 2, 0, 0, 13, 0, 1.1, 0.8, 0.95, P.stone).surf(null);
        s.surf('snow').add(cap, P.snow, 0, 2, 0, 0, 13, 0, 1.1, 0.8, 0.95, P.white).surf(null);
      },
    },
  );
  // Ice spikes, four kinds so a field of them is not one shape stamped out. A lit tip is built on the spike it belongs to,
  // leaning with it: nothing hangs in the air.
  // (A CRYSTAL, as ice grows when it grows slowly: a six-sided prism narrowing as it rises, its point a six-sided pyramid. They
  //  were plain five-sided cones. Each turned its own way about its length, so the facets of a cluster do not all catch the
  //  light together. No lit caps on the tips: they read as paint, not light.)
  const spike = (s, g, h, w, x, z, rx, rz) => {
    const c = new Geo(),
      r0 = h * w,
      r1 = r0 * 0.6,
      spin = (x * 7.3 + z * 3.1 + h) % 6.28; // (about its own length, before it is leant)
    c.add(new CylinderGeometry(r1, r0, h * 0.74, 6, 1, true), P.deep, 0, h * 0.37, 0, 0, spin, 0, 1, 1, 1, P.ice);
    c.add(new ConeGeometry(r1, h * 0.26, 6, 1, true), P.ice, 0, h * 0.87, 0, 0, spin, 0);
    s.add(c.build(), [1, 1, 1], x, -1, z, rx, 0, rz);
  };
  [
    (s, g, r) => {
      spike(s, g, 24, 0.16, 0, 0, r.range(-0.2, 0.2), r.range(-0.2, 0.2), true);
      for (let i = 0; i < 5; i++) {
        const a = r() * 6.283,
          d = r.range(1.5, 5);
        spike(s, g, r.range(6, 15), 0.16, Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5, false);
      }
    },
    (s, g, r) => {
      spike(s, g, 22, 0.14, -2, 0, 0.1, 0.34, true);
      spike(s, g, 17, 0.15, 2.5, 0.5, -0.08, -0.4, true);
      for (let i = 0; i < 4; i++) {
        const a = r() * 6.283,
          d = r.range(2, 5.5);
        spike(s, g, r.range(4, 9), 0.2, Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, false);
      }
    },
    (s, g, r) => {
      for (let i = 0; i < 6; i++) {
        const f = (i - 2.5) / 2.5;
        spike(s, g, 13 + 7 * (1 - Math.abs(f)) + r.range(-2, 2), 0.15, f * 4.5, Math.abs(f) * 1.5, r.range(-0.1, 0.1) + 0.12, -f * 0.62, i === 2 || i === 3);
      }
    },
    (s, g, r) => {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + r(),
          d = i ? r.range(2, 6) : 0;
        spike(s, g, i ? r.range(5, 10) : 13, 0.3, Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8, i < 2);
      }
    },
  ].forEach((fn, k) => {
    def(ICESPIKES[k], (s, g) => fn(s, g, makeRng(8 + k * 5)), { cast: true, mat: 'ice' });
    // (the same stand, casting no shadow: the ones that fill the open stretches far below the road (`_dress`), where a shadow
    //  is not seen and its passes cost draws at the start line, which has them in view)
    if (k === 1) def('icespike_ns', (s, g) => fn(s, g, makeRng(8 + k * 5)), { cast: false, mat: 'ice' });
  });
  // AN ICEBERG frozen into the lake: props/iceberg.js (round 13: rebuilt as a lobed mass broken by planes of fracture; it was
  // a block of stacked flat walls painted in bands, "cartoon look"). One builder with a `far` flag.
  def('iceberg', (s) => iceberg(s, false), {
    cast: true,
    mat: 'ice',
    // (in squares of 2 km: they lie out to five kilometres, and in the usual squares their 77 were cut into 46 objects, a
    //  draw each, for 20 thousand triangles in all)
    cell: 2000,
    far: (s) => iceberg(s, true),
  });
  // (the arch itself is real ice, drawn by `_iceArch` below, icicles and all: this is only the snow drifted against its feet.
  // The icicles used to be separate glowing cones, and were upside down: point up, hanging by their tips)
  // THE SNOW AT THE FEET OF AN ICE ARCH. (It was a flattened ball at each foot, the owner's list: below the bar.) The drift the
  // wind has built against each leg, long on the side the wind comes from and cut steep under a cornice on the other, a tongue
  // of it trailing off, and blocks of ice fallen from the arch lying half buried in it. (No far version: six of them.)
  def(
    'icearch',
    (s) => {
      for (const k of [-1, 1]) {
        driftLump(s, 6.4, k * 26.5 - 1.2, 0.4 * k, 1.35, 0.5, 1.15, 3 + k, 1, false, -2.4, k > 0 ? 0.3 : 2.9);
        driftLump(s, 3.4, k * 26.5 + 5.2 * k, -3.6 * k, 1.5, 0.32, 0.85, 8 + k, 0, false, -2.3, k > 0 ? -0.4 : 2.5);
        s.surf('paint');
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + (k > 0 ? 0.4 : 1.7),
            d = 8.6 + i * 1.4;
          s.add(
            new IcosahedronGeometry(1.0 - i * 0.18, 0),
            i % 2 ? P.ice : P.deep,
            k * 26.5 + Math.cos(a) * d,
            -2.0 - i * 0.05,
            Math.sin(a) * d,
            i,
            a,
            0.5,
            1.4,
            0.8,
            1,
          );
        }
        s.surf(null);
      }
    },
    { cast: true, lod: false },
  );
  // ── the lodge and the village ──
  const roof = (s, w, d, y, h, col) => {
    for (const k of [-1, 1]) s.add(new BoxGeometry(w + 1.2, 0.5, Math.hypot(d / 2, h) + 1), col, 0, y + h / 2, (k * d) / 4, k * Math.atan2(h, d / 2), 0, 0);
  };
  // A MOUNTAIN HOUSE: a stone footing, timber walls with their corner posts, a roof whose boards show under the snow on
  // it and whose gables are closed, a balcony under the front gable, shutters at lit windows with their glazing bars,
  // a door up a step under a lamp, a chimney with its cap, the winter's wood stacked along one wall, and the snow
  // drifted up against the other.
  // (`far`: the house from the same numbers: the footing, the walls and corner posts, the roof's boards and its snow, the
  //  gables, the chimney and its cap, the red shutters and door (flat on the wall, where they are), the step, the balcony's
  //  floor, the wood and the snow on it, the drift. Left to the near one: window frames, sills, the balcony's rail, posts
  //  and brackets, the cut ends, the stakes, the lamp. It was a box with a brown slab across its front and a spike of snow beside
  //  it: the door, the shutters and the balcony went as it was swapped.)
  // A GABLE as a far version draws it: the triangle of the end wall under a pitched roof, half-width `w` and height `h`, its two
  // faces `t` apart looking out along x (a flattened four-sided cone spends twelve triangles on it).
  const gable = (w, h, t) => {
    const pos = [];
    for (const k of [-1, 1]) {
      const x = (k * t) / 2,
        a = [x, 0, -w],
        b = [x, 0, w],
        c = [x, h, 0];
      pos.push(...(k > 0 ? [...a, ...c, ...b] : [...a, ...b, ...c]));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    return g;
  };
  const chalet = (s, g, far, t = s) => {
    s.box(9.4, 1, 7.4, 0, 0, 0, P.stone);
    s.box(9, 4.2, 7, 0, 0, 0, P.timber);
    if (far)
      // (the corner posts: dark strips on the two faces at each corner, standing 4 cm off them)
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          s.add(new PlaneGeometry(0.5, 4.2), P.dtimber, x * 4.29, 2.1, z * 3.54, 0, z > 0 ? 0 : Math.PI, 0);
          s.add(new PlaneGeometry(0.5, 4.2), P.dtimber, x * 4.54, 2.1, z * 3.29, 0, x * Math.PI * 0.5, 0);
        }
    else for (const x of [-4.5, 4.5]) for (const z of [-3.5, 3.5]) s.box(0.5, 4.2, 0.5, x, 0, z, P.dtimber);
    for (const k of [-1, 1]) {
      s.add(new BoxGeometry(10.2, 0.3, Math.hypot(3.5, 3.6) + 1), P.dtimber, 0, 4.2 + 1.72, k * 1.75, k * Math.atan2(3.6, 3.5), 0, 0);
      if (far) s.add(gable(3.5, 3.6, 0.14), P.timber, k * 4.4, 4.2, 0);
      else s.add(new ConeGeometry(3.5, 3.6, 4), P.timber, k * 4.4, 6, 0, 0, 0, 0, 0.04, 1, 1);
    }
    roof(s, 9, 7, 4.36, 3.6, P.snow);
    s.box(1.1, 3, 1.1, 2.6, 5.4, -1.4, P.stone);
    s.box(1.5, 0.5, 1.5, 2.6, 8.4, -1.4, P.snow);
    // (a flat board for the far one: the face of a shutter or the door, its colour where it is, 2 triangles for 12)
    const face = (w, h, x, y, z, col) => s.add(new PlaneGeometry(w, h), col, x, y + h / 2, z);
    for (const x of [-2.6, 2.6]) {
      g.box(1.4, 1.5, 0.12, x, 1.7, 3.54, G.warm);
      if (!far) {
        t.box(1.5, 0.1, 0.2, x, 2.4, 3.56, P.dtimber);
        t.box(0.1, 1.5, 0.2, x, 1.7, 3.56, P.dtimber);
      }
      const w = far ? s : t;
      w.surf('wood');
      for (const k of [-1, 1])
        if (far) face(0.5, 1.7, x + k * 1.0, 1.6, 3.62, P.red);
        else t.box(0.5, 1.7, 0.12, x + k * 1.0, 1.6, 3.55, P.red); // (set into the wall face: at 3.58 their backs hung 2 cm off it, flickering against it from afar)
      w.surf(null);
      if (!far) t.box(1.7, 0.14, 0.4, x, 1.5, 3.7, P.dtimber);
    }
    s.surf('wood');
    if (far) face(1.5, 2.6, 0, 1, 3.67, P.red);
    else s.box(1.5, 2.6, 0.2, 0, 1, 3.56, P.red);
    s.surf(null);
    s.box(2.2, 0.5, 1.2, 0, 0.5, 4.1, P.stone);
    g.box(0.24, 0.3, 0.24, 1.05, 3.1, 3.72, G.fire);
    // the balcony at the window under the gable (the roof comes down to z = 3.5 at y = 4.2: it stands out past it)
    g.box(1.3, 1.3, 0.12, 0, 5, 1.46, G.warm);
    s.box(4, 0.2, 1.2, 0, 4.6, 3.9, P.dtimber);
    if (!far) {
      t.box(4, 0.12, 0.12, 0, 5.6, 4.44, P.dtimber);
      for (let i = -1; i <= 1; i++) t.box(0.12, 0.9, 0.12, i * 1.4, 4.8, 4.44, P.dtimber);
      for (const x of [-1.9, 1.9]) rod(s, P.dtimber, [x, 3.6, 3.56], [x, 4.6, 4.4], 0.16);
    }
    // THE BACK AND THE ENDS (round 13, FRO-R2: "chalet back walls are blank"). The kitchen door at the back under a hood of
    // boards with the snow on it, a step of stone; two windows either side of it, framed, lit, with shutters; one window in each
    // end wall under the gable. (Kept to a few parts: some fifty chalets stand round the start line, near, with their shadows.)
    s.surf('wood');
    if (far) face(1.2, 2.3, 1.2, 1, -3.67, P.dtimber);
    else s.box(1.2, 2.3, 0.2, 1.2, 1, -3.56, P.dtimber);
    s.surf(null);
    if (!far) {
      s.box(1.8, 0.4, 1.0, 1.2, 0.6, -4.0, P.stone); // (the step)
      s.add(new BoxGeometry(2.0, 0.14, 1.2), P.dtimber, 1.2, 3.55, -4.0, -0.35, 0, 0); // (the hood; the far one keeps its snow)
    }
    s.surf('snow')
      .add(new BoxGeometry(2.0, 0.16, 1.1), P.snow, 1.2, 3.7, -4.0, -0.35, 0, 0)
      .surf(null);
    for (const x of [-2.4, 3.3]) {
      g.box(1.1, 1.2, 0.12, x, 1.9, -3.54, G.warm);
      if (!far) t.box(1.4, 0.14, 0.4, x, 1.76, -3.7, P.dtimber); // (the sill)
      if (!far) {
        t.surf('wood');
        for (const k of [-1, 1]) t.box(0.45, 1.4, 0.12, x + k * 0.85, 1.8, -3.55, P.red); // (far: the lit pane alone reads)
        t.surf(null);
      }
    }
    for (const k of [-1, 1]) {
      g.box(0.12, 1.1, 1.0, k * 4.54, 2.1, 0.6, G.warm);
      if (!far) t.box(0.4, 0.14, 1.3, k * 4.7, 1.96, 0.6, P.dtimber); // (its sill)
    }
    // the wood, stacked against the wall between two stakes under a board with the snow on it, the cut ends showing, and the drift
    s.box(1.2, 0.86, 2.9, -5.1, 0, -1.25, P.bark);
    if (far) {
      // (the board and its snow laid on the wood: the stakes that hold them up are too fine to see)
      s.box(1.3, 0.12, 3.1, -5.1, 0.86, -1.25, P.snow);
      s.add(new SphereGeometry(2.6, 6, 3), P.snow, 4.9, 0.1, -1, 0, 0, 0, 0.7, 0.42, 1.5, P.shade);
      return;
    }
    for (let i = 0; i < 3; i++) t.box(0.06, 0.74, 0.5, -5.71, 0.06, -2.3 + i * 1.05, P.timber); // (the cut ends)
    for (const z of [-2.8, 0.3]) t.box(0.14, 1.3, 0.14, -5.75, 0, z, P.dtimber); // (the stakes: they hold the board up)
    s.box(1.4, 0.1, 3.3, -5.1, 1.3, -1.25, P.dtimber);
    s.box(1.3, 0.12, 3.1, -5.1, 1.4, -1.25, P.snow);
    s.ball(2.6, 4.9, 0.1, -1, P.snow, 0.7, 0.42, 1.5, 6, P.shade);
  };
  def('chalet', (s, g) => chalet(s, g, false, new Geo()), { cast: true, far: (s) => chalet(s, new Geo(), true) });
  // THE CHALET'S FITTINGS, drawn without a shadow (round 13, start-line budget): window frames, sills, shutters, the balcony's rail
  // and posts, the cut ends of the wood and its stakes, from the same builder. Never placed on its own: `skyLife` draws it over
  // every square of chalets drawn near, sharing their placements (`_trimOver`). Fifty-odd chalets stand near round the start
  // line, and these small parts were drawn again into every shadow cascade for shadows a few centimetres long.
  def('chalettrim', (s) => chalet(new Geo(), new Geo(), false, s), { cast: false, lod: false, air: "a chalet's fittings, drawn with the chalet" });
  // (`far`: the lodge from the same numbers. Every storey, band, corner post, balcony (its boards and boarded front), roof slope
  //  with its snow and barge boards, gable, dormer, the chimney, the tower with its bands, its roof and its lantern, the terrace
  //  on its posts and the steps down, the drifts; the shutters as flat boards in their colours on the wall where they hang.
  //  Left to the near one: window frames, sills and bars, the balcony and terrace rails, posts and brackets, the tables, the
  //  icicles. It was 106 triangles, a box with a roof and a tower: the balconies, the dormers, the terrace and every shutter
  //  went as it was swapped.)
  const lodge = (s, g, far, t = s) => {
    // HEARTHSTONE LODGE. (It was a long box with a slab roof, a tall box, a chimney, a board for a deck and lit rectangles.)
    // An alpine hotel: a ground storey of coursed stone, three timber storeys over it with corner posts and a band at each
    // floor; windows in dark frames with shutters and sills, lit, each its own; two long balconies across the front on
    // brackets, with their rails and boards; a deep roof whose boards show under a thick lying of snow, closed by gables with
    // a window in each and barge boards along them, and three dormers on its front; the stair tower at one end, stone and
    // timber, under a steep pyramid of snow with a lit lantern on its top; the great chimney (its smoke is drawn at 14, 24.5,
    // -3); a terrace on posts at the front, its rail, a door onto it and steps down; icicles along the eave; the snow
    // drifted against its walls. (+z faces the road.)
    // ── the main block: x -23..23, z -10..10 ──
    s.box(47, 3.6, 21, 0, -1, 0, P.stone); // the stone storey (down into the slope)
    s.box(47.4, 0.4, 21.4, 0, 2.6, 0, P.dstone); // (its string course)
    s.box(46, 10.3, 20, 0, 3, 0, P.timber); // (up into the roof's boards: no slit under the eave)
    for (const x of [-23, 23]) for (const z of [-10, 10]) s.box(0.7, 10.3, 0.7, x, 3, z, P.dtimber);
    for (const y of [6.3, 9.6]) s.box(46.4, 0.35, 20.4, 0, y, 0, P.dtimber); // (the floor bands)
    // windows: one storey in the stone, three in the timber; each a lit pane in a dark frame, shutters each side, a sill
    for (const [y, h, f] of [
      [1.3, 1.2, 0],
      [3.8, 1.9, 1],
      [7.0, 1.9, 2],
      [10.3, 1.8, 3],
    ])
      for (let x = -20; x <= 20; x += 4) {
        if ((f === 0 && x > -6 && x < 10) || (f === 1 && (x === 4 || x === 8))) continue; // (behind the terrace, or beside its door)
        if ((x + f * 4) % 12 === 0 && f) continue;
        const o = f ? 0 : 0.5; // (the stone storey stands half a metre proud of the timber: its windows on its own face)
        if (far) g.box(1.6, h, 0.12, x, y, 10.06 + o, G.warm);
        else {
          // (round 14: the pane, its frame, mullion and transom are decals on the wall: the lit glow box and the glazing bar were
          //  24 triangles a window with no frame; the head and the sill, which stand out and shade, stay built)
          s.decal('window', 1.6, h, x, y + h / 2, 10 + o, { col: P.dtimber });
          g.decal('windowlit', 1.6, h, x, y + h / 2, 10 + o, { col: G.warm, lift: 0.03 });
          t.box(2.0, 0.22, 0.3, x, y + h, 10.1 + o, P.dtimber);
          t.box(2.1, 0.18, 0.5, x, y - 0.18, 10.2 + o, f ? P.dtimber : P.dstone);
        }
        if (f) {
          if (far) {
            s.surf('wood');
            for (const k of [-1, 1]) s.add(new PlaneGeometry(0.75, h + 0.1), f % 2 ? P.red : P.navy, x + k * 1.25, y - 0.05 + (h + 0.1) / 2, 10.18);
            s.surf(null);
          } else
            // (the shutters, boards flat on the wall: a 'planks' decal, its boards upright, for a 10 cm box each)
            for (const k of [-1, 1])
              s.decal('planks', h + 0.1, 0.75, x + k * 1.25, y - 0.05 + (h + 0.1) / 2, 10, {
                up: [-1, 0, 0],
                rep: [(h + 0.1) / 0.75, 1],
                col: f % 2 ? P.red : P.navy,
              });
        }
      }
    // the two balconies: boards, a rail and its posts and boards, brackets under
    for (const y of [6.65, 9.95]) {
      s.box(36, 0.24, 1.8, 0, y, 10.9, P.dtimber);
      s.box(36, 0.5, 0.06, 0, y + 0.42, 11.74, P.timber); // (the boarded front of the rail)
      if (far) continue;
      t.box(36, 0.14, 0.14, 0, y + 1.1, 11.72, P.dtimber);
      for (let x = -18; x <= 18; x += 3) t.box(0.14, 1.1, 0.14, x, y, 11.72, P.dtimber);
      for (let x = -16; x <= 16; x += 8) rod(s, P.dtimber, [x, y - 1.3, 10.05], [x, y, 11.4], 0.2); // (the brackets bear the balcony: they stay with it, and cast)
    }
    // the roof: boards under, snow over, gables, barge boards, the ridge
    const rd = 10.5,
      rh = 9,
      rt = 13,
      ang = Math.atan2(rh, rd),
      L = Math.hypot(rd, rh) + 2.2;
    for (const k of [-1, 1]) {
      const cz = (k * rd) / 2 + k * 0.45,
        cy = rt + rh / 2 - 0.38;
      s.add(new BoxGeometry(49.2, 0.4, L), P.dtimber, 0, cy, cz, k * ang, 0, 0);
      s.add(new BoxGeometry(48.6, 0.7, L - 0.3), P.snow, 0, cy + Math.cos(ang) * 0.52, cz + k * Math.sin(ang) * 0.52, k * ang, 0, 0, 1, 1, 1, P.shade);
      for (const x of [-24.75, 24.75]) s.add(new BoxGeometry(0.35, 0.8, L), P.dtimber, x, cy - 0.1, cz, k * ang, 0, 0); // (barge boards)
    }
    for (const x of [-23, 23]) {
      s.add(new ConeGeometry(rd, rh, 4), P.timber, x, rt + rh / 2, 0, 0, 0, 0, 0.04, 1, 1);
      const xs = Math.sign(x) * 23.27; // (just proud of the gable's boards)
      g.box(0.12, 2.2, 1.8, xs, rt + 1.6, 0, G.warm);
      if (far) continue;
      t.box(0.4, 0.2, 2.3, xs, rt + 1.4, 0, P.dtimber);
      t.box(0.4, 0.24, 2.3, xs, rt + 3.8, 0, P.dtimber);
    }
    // three dormers on the front slope (whose surface is at y = 22 - 9 z / 10.5)
    for (const x of [-12, 0, 12]) {
      s.box(3.4, 3.2, 4.4, x, 15.0, 5.7, P.timber);
      for (const k of [-1, 1]) {
        s.add(new BoxGeometry(2.6, 0.24, 5.0), P.dtimber, x + k * 0.92, 19.0, 5.9, 0, 0, -k * 0.75);
        s.add(new BoxGeometry(2.4, 0.4, 4.8), P.snow, x + k * 1.12, 19.22, 5.9, 0, 0, -k * 0.75);
      }
      s.add(new ConeGeometry(1.75, 1.6, 4), P.timber, x, 18.95, 7.9, 0, 0, 0, 1, 1, 0.04);
      g.box(1.6, 1.7, 0.12, x, 15.6, 7.93, G.warm);
      if (!far) t.box(2.0, 0.2, 0.3, x, 15.4, 7.98, P.dtimber);
    }
    // THE BACK (round 13, FRO-R2: "lodge back walls are blank"): the rooms on the back have their windows too, framed, lit,
    // shuttered, a sill each (fewer: the stair and the kitchens are behind them); the kitchen door in the stone storey under a
    // hood with its step; the tower's back has its windows up the stair.
    for (const [y, h, f] of [
      [1.3, 1.2, 0],
      [3.8, 1.9, 1],
      [7.0, 1.9, 2],
      [10.3, 1.8, 3],
    ])
      for (let x = -18; x <= 20; x += 4) {
        if ((x + f * 8) % 12 === 2 || (f === 0 && x > 2 && x < 10)) continue;
        const o = f ? 0 : 0.5;
        if (far) g.box(1.6, h, 0.12, x, y, -10.06 - o, G.warm);
        else {
          s.decal('window', 1.6, h, x, y + h / 2, -10 - o, { n: [0, 0, -1], col: P.dtimber });
          g.decal('windowlit', 1.6, h, x, y + h / 2, -10 - o, { n: [0, 0, -1], col: G.warm, lift: 0.03 });
          t.box(2.0, 0.22, 0.3, x, y + h, -10.1 - o, P.dtimber);
          t.box(2.1, 0.18, 0.5, x, y - 0.18, -10.2 - o, f ? P.dtimber : P.dstone);
        }
        if (f) {
          if (far) {
            s.surf('wood');
            for (const k of [-1, 1])
              s.add(new PlaneGeometry(0.75, h + 0.1), f % 2 ? P.red : P.navy, x + k * 1.25, y - 0.05 + (h + 0.1) / 2, -10.18, 0, Math.PI, 0);
            s.surf(null);
          } else
            for (const k of [-1, 1])
              s.decal('planks', h + 0.1, 0.75, x + k * 1.25, y - 0.05 + (h + 0.1) / 2, -10, {
                n: [0, 0, -1],
                up: [-1, 0, 0],
                rep: [(h + 0.1) / 0.75, 1],
                col: f % 2 ? P.red : P.navy,
              });
        }
      }
    s.surf('wood');
    if (far) s.add(new PlaneGeometry(1.8, 2.4), P.dtimber, 6, 1.2, -10.7, 0, Math.PI, 0);
    else s.box(1.8, 2.4, 0.3, 6, 0, -10.6, P.dtimber);
    s.surf(null);
    s.box(2.8, 0.5, 1.4, 6, -0.4, -11.3, P.stone);
    s.add(new BoxGeometry(3.0, 0.16, 1.6), P.dtimber, 6, 2.9, -11.25, 0.35, 0, 0);
    s.surf('snow')
      .add(new BoxGeometry(3.0, 0.18, 1.5), P.snow, 6, 3.06, -11.25, 0.35, 0, 0)
      .surf(null);
    for (let f = 0; f < 4; f++)
      for (const x of [-26, -18]) {
        const y = 3.8 + f * 3.3;
        g.box(1.5, 1.9, 0.12, x, y, -4.06, G.warm);
        if (!far) t.box(1.9, 0.2, 0.4, x, y - 0.18, -4.15, P.dtimber);
      }
    // the chimney
    s.box(2.6, 14.8, 2.6, 14, 9.7, -3, P.stone);
    s.box(3.2, 0.5, 3.2, 14, 24.0, -3, P.dstone);
    s.box(1.6, 0.6, 1.6, 14, 24.5, -3, P.black);
    // ── the tower: x -30..-14, z -4..12 ──
    s.box(16.6, 3.6, 16.6, -22, -1, 4, P.stone);
    s.box(16, 15.4, 16, -22, 2.6, 4, P.dtimber);
    for (const x of [-30, -14]) for (const z of [-4, 12]) s.box(0.8, 15.4, 0.8, x, 2.6, z, P.bark);
    for (const y of [6.3, 9.6, 13]) s.box(16.4, 0.35, 16.4, -22, y, 4, P.bark);
    for (let f = 0; f < 4; f++)
      for (const x of [-26, -22, -18]) {
        const y = 3.8 + f * 3.3;
        g.box(1.5, 1.9, 0.12, x, y, 12.06, f === 3 && x === -22 ? G.fire : G.warm);
        if (far) continue;
        t.box(1.9, 0.2, 0.4, x, y - 0.18, 12.15, P.dtimber);
        t.box(1.9, 0.22, 0.3, x, y + 1.9, 12.1, P.dtimber);
      }
    s.surf('wood')
      .add(hipGeo(17.2, 17.2, 8.4, 0), P.dtimber, -22, 18, 4)
      .surf(null);
    s.add(hipGeo(16.8, 16.8, 8.2, 0), P.snow, -22, 18.35, 4, 0, 0, 0, 1, 1, 1, P.shade);
    s.box(3.2, 2.6, 3.2, -22, 24.4, 4, P.dtimber); // the lantern on its top
    for (const [dx, dz] of [
      [0, 1.62],
      [0, -1.62],
      [1.62, 0],
      [-1.62, 0],
    ])
      g.box(dx ? 0.1 : 1.9, 1.5, dz ? 0.1 : 1.9, -22 + dx, 24.9, 4 + dz, G.warm);
    s.surf('wood')
      .add(hipGeo(4.0, 4.0, 2.4, 0), P.dtimber, -22, 27, 4)
      .surf(null);
    s.add(hipGeo(3.6, 3.6, 2.2, 0), P.snow, -22, 27.25, 4);
    // ── the terrace at the front: deck on posts, rail, door, steps, tables ──
    s.box(20, 0.45, 6, 6, 2.6, 13, P.dtimber);
    for (const x of [-3.6, 2, 8, 15.6]) s.box(0.45, 3.6, 0.45, x, -1, 15.7, P.bark);
    if (!far) {
      t.box(20, 0.16, 0.16, 6, 4.1, 15.92, P.dtimber);
      for (const x of [-4, 16]) t.box(0.16, 0.16, 6, x, 4.1, 13, P.dtimber);
      for (let x = -3.5; x <= 15.5; x += 1.9) t.box(0.12, 1.05, 0.12, x, 3.05, 15.92, P.dtimber);
    }
    g.box(2.4, 2.8, 0.12, 6, 3.1, 10.06, G.warm);
    if (!far) t.box(3.0, 0.3, 0.4, 6, 5.9, 10.15, P.dtimber);
    for (let i = 0; i < 4; i++) s.box(0.9, 3.3 - i * 0.8, 3, 16.45 + i * 0.9, -1, 13, P.stone); // (steps down at its end)
    for (const x of [0, 5, 10]) {
      if (far) break;
      t.cyl(0.08, 0.08, 1.0, x, 3.05, 13.4, P.black, 4);
      t.cyl(0.7, 0.7, 0.08, x, 4.05, 13.4, P.dtimber, 8);
    }
    // icicles along the front eave, and the snow drifted against the walls
    if (!far)
      for (let i = 0; i < 11; i++) t.add(new ConeGeometry(0.12, 0.6 + (i % 3) * 0.35, 4), P.ice, -21 + i * 4.1, 12.1 - (i % 3) * 0.17, 11.6, Math.PI, 0, 0);
    s.rock(3.2, 23.6, 0.2, -5, P.snow, 0.8, 0.5, 2.4, 9, 0, 0.25, P.shade);
    s.rock(2.6, -30.6, 0.2, -1, P.snow, 0.8, 0.55, 2.2, 13, 0, 0.25, P.shade);
  };
  def('lodge', (s, g) => lodge(s, g, false, new Geo()), { cast: true, far: (s) => lodge(s, new Geo(), true) });
  // THE LODGE'S FITTINGS, drawn without a shadow (round 13, start-line budget): window frames, sills, glazing bars, shutters, the
  // balcony and terrace rails, the tables and the icicles, from the same builder, placed with the lodge itself (`_lodge`). Their
  // shadows were a few centimetres of dark under each sill, drawn again into every cascade at the start line: some twelve
  // thousand triangles a frame that no one could see. The lodge itself (walls, roof, balconies, brackets, tower) still casts.
  def('lodgetrim', (s) => lodge(new Geo(), new Geo(), false, s), { cast: false, lod: false, air: "the lodge's fittings, placed with the lodge" });
  // A HOUSE OF SNOW. (It was a smooth dome with two lines drawn round it and a half pipe for a door; the owner's list: still
  // below the bar.) The dome laid as it is laid: courses of cut blocks, each course fewer and leaning further in, every block its
  // own size and shade and set a hand apart from the next, with the snow packed into the joints (the dark of the inside shell
  // behind them); a key block on top with the vent through it. The entrance a tunnel of three arches of blocks, the dark of its
  // inside, and the lamp's light coming from deep in it; a window of clear ice in the dome with
  // the same light in it; the snow banked round the foot; spare blocks cut and stacked, a pair of skis and their poles stuck in
  // the snow. (`far`: the same courses, each one ring; the tunnel one arch; no stack, skis or poles.)
  const igloo = (s, g, far) => {
    const R = 3.4,
      H = 0.86, // (the dome is a little lower than it is wide)
      r = makeRng(17),
      courses = [
        [0.02, 16],
        [0.3, 15],
        [0.57, 13],
        [0.82, 11],
        [1.05, 9],
        [1.26, 6],
      ],
      dphi = 0.255;
    // the inside shell, the dark seen between the blocks
    s.surf('snow');
    if (!far) s.dome(R - 0.32, 0, 0, 0, P.shade, H, 10);
    courses.forEach(([phi, n], ci) => {
      const phi1 = ci + 1 < courses.length ? courses[ci + 1][0] : phi + dphi;
      if (far) {
        // one ring for the course, up to where the next begins: a short cone frustum
        const h1 = (Math.sin(phi1) - Math.sin(phi)) * R * H;
        s.add(new CylinderGeometry(Math.cos(phi1) * R, Math.cos(phi) * R, h1, 10, 1, true), ci % 2 ? P.white : P.snow, 0, Math.sin(phi) * R * H + h1 / 2, 0);
        return;
      }
      // (each block CUT TO THE DOME, as snow blocks are trimmed as they are laid: its outer face on the dome, its inner face
      //  0.42 in, its sides along the lines of the dome, a joint round it where the dark of the inside shows. They were boxes
      //  leant back, and every course stood out from the one above it like the steps of a cake.)
      const off = r() * 6.283,
        top = ci + 1 < courses.length ? phi1 - 0.014 : 1.4,
        da = (6.2832 / n) * 0.975;
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * 6.2832 + (r() - 0.5) * 0.03,
          k = 1 + (r() - 0.5) * 0.06,
          bulge = (r() - 0.5) * 0.05,
          b = openBox(1, 1, 1, 'XxYyZ'), // (round 14: its inner face is inside the dark shell, unseen from anywhere: not drawn)
          q = b.attributes.position;
        for (let v = 0; v < q.count; v++) {
          const t = q.getX(v),
            av = a + t * da * k,
            pv = (ci ? phi : -0.04) + (q.getY(v) + 0.5) * (top - (ci ? phi : -0.04)), // (the first course set into the snow)
            rad = R - 0.21 + q.getZ(v) * 0.42 + (q.getZ(v) > 0 ? bulge : 0), // (each block stands its own little way proud of the dome)
            cp = Math.cos(pv) * rad;
          q.setXYZ(v, Math.sin(av) * cp, Math.sin(pv) * rad * H, Math.cos(av) * cp);
        }
        b.computeVertexNormals();
        s.add(b, r() < 0.3 ? P.shade : r() < 0.5 ? P.white : P.snow);
      }
    });
    // the key block, and the vent through it
    s.cyl(0.62, 0.75, 0.32, 0, R * H - 0.22, 0, P.snow, far ? 6 : 8);
    s.surf('paint')
      .cyl(0.2, 0.2, 0.05, 0, R * H + 0.08, 0, P.black, 6)
      .surf('snow');
    // the tunnel: arches of blocks from inside the dome out to z 4.6, the dark inside of it, a skin over the doorway
    const arches = far ? [3.6] : [3.0, 3.6, 4.2];
    for (const z of arches)
      for (let i = 0; i < 5; i++) {
        // (each block cut to the arch, a joint round it: inner face 1.06 out, where the dark of the passage is, outer 1.44)
        const b = new BoxGeometry(1, 1, far ? 1.78 : 0.58, 2, 1, 1),
          q = b.attributes.position;
        for (let v = 0; v < q.count; v++) {
          const av = ((i + 0.5 - q.getX(v) * 0.95) / 5) * Math.PI, // (x runs against the angle: so the block is not turned inside out)
            rr = 1.25 + q.getY(v) * 0.38 + (q.getY(v) > 0 && Math.abs(q.getX(v)) < 0.1 ? 0.03 : 0);
          q.setXY(v, Math.cos(av) * rr, Math.sin(av) * rr - 0.05);
        }
        b.computeVertexNormals();
        s.add(b, i % 2 ? P.shade : P.snow, 0, 0, z);
      }
    s.surf('paint');
    {
      // (the tunnel's inside: half a pipe whose faces look in, so that from the door it is the dark of a passage)
      const t = new CylinderGeometry(1.06, 1.06, 1.95, 8, 1, true, -Math.PI / 2, Math.PI),
        ix = t.index.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      t.computeVertexNormals();
      for (let i = 0; i < t.attributes.normal.count; i++)
        t.attributes.normal.setXYZ(i, -t.attributes.normal.getX(i), -t.attributes.normal.getY(i), -t.attributes.normal.getZ(i));
      s.add(t, P.black, 0, 0, 3.47, -Math.PI / 2, 0, 0);
      s.add(new CircleGeometry(1.06, 8, 0, Math.PI), P.black, 0, 0, 2.55); // (its far end, inside the dome)
    }
    s.surf('snow');
    if (g) g.add(new CircleGeometry(0.55, 8, 0, Math.PI), G.warm, 0, 0, 2.58);
    // the ice window in the dome, with the lamp's light in it
    if (g) g.add(new BoxGeometry(0.62, 0.5, 0.1), [1.6, 1.3, 0.8], Math.sin(-1.9) * 2.9, 1.15, Math.cos(-1.9) * 2.9, -0.35, -1.9, 0);
    // the snow banked round the foot
    s.add(new TorusGeometry(R + 0.05, 0.42, 3, far ? 10 : 18), P.snow, 0, -0.12, 0, Math.PI / 2, 0, 0, 1, 1, 0.7);
    if (far) return;
    // spare blocks cut and stacked; the skis and their poles
    for (const [x, y, z, ry, c] of [
      [-3.9, 0, 2.2, 0.1, P.snow],
      [-3.0, 0, 2.5, -0.15, P.shade],
      [-3.45, 0.52, 2.35, 0.05, P.white],
      [-4.4, 0, 1.2, 0.9, P.snow],
    ])
      s.add(new BoxGeometry(0.9, 0.5, 0.55), c, x, y + 0.25, z, 0, ry, 0);
    s.surf(null);
    for (const k of [-1, 1]) s.add(new BoxGeometry(0.1, 2.2, 0.035), P.red, 3.9 + k * 0.16, 0.95, 2.4, 0.1, 0, k * 0.07);
    for (const k of [-1, 1]) {
      s.add(new CylinderGeometry(0.025, 0.025, 1.4, 4), P.black, 4.35 + k * 0.12, 0.6, 2.9, 0, 0, k * 0.1);
      s.add(new TorusGeometry(0.08, 0.015, 3, 6), P.black, 4.33 + k * 0.1, 0.2, 2.9, Math.PI / 2, 0, 0);
    }
  };
  def('igloo', (s, g) => igloo(s, g, false), { cast: true, far: (s) => igloo(s, null, true) });
  // (THE REVIEW OF 11 DECEMBER: the huts, the houses, the pylons and the flags of this mountain were each a handful of boxes.)
  // (Painted huts in four colours, each its own prop: they were one hut tinted where it was put, and the tint coloured its
  //  snow, its timber and its stovepipe along with its paint: green snow on a green hut.)
  // (`far`, for each hut: the hut from the same numbers: the skids and their turned-up ends, the sill, the boarded skirt, the
  //  painted walls, the belt rail and the corner boards, the door and its step, the roof (the wedge on the walls, the fascia,
  //  the tin, the snow on it and rolled over the eave), the stovepipe and its cap, the woodpile (one stack), the drift and the
  //  hole in the ice. Left to the near one: window frames, the door's frame and fittings, rafters, seams, icicles, the
  //  flashing, the collar and the stay, the lantern, the broken ice, the tip-up and the auger. It was skids, two boxes and a
  //  slab of snow: the belt rail, the corner boards, the tin under the snow and the cap on the pipe went as it was swapped.)
  const fishhut = (s, g, W, D, far) => {
    // AN ICE-FISHING HUT on its skids. (It was a box on a box with a slab on top, a red board for a door and a cross for a
    // window.) Two runners turned up at the front, bearers across them and a sill on those; the walls boarded below and
    // painted above with a belt rail between, boards at every corner; a window in the front and one in the side, each in its
    // frame with a sill and a bar across; the door in its frame, with hinges, a handle, a pane, and a step up to it; a lean
    // roof of standing-seam tin on rafters whose tails show under the eave, a fascia, the snow on it rolled over the edge and
    // icicles under that; the stovepipe through a flashing, its collar, its cap and a stay; a lantern on a bracket by the door;
    // the woodpile against one side and the snow drifted against the back; and out front the hole in the ice with the broken
    // ice round it, a tip-up over it, and the auger leaning on the wall.
    // ── the skids, the bearers, the sill ──
    s.surf('wood');
    for (const z of [-1.8, 1.8]) {
      s.box(4.4, 0.32, 0.42, 0, 0, z, P.dtimber);
      s.add(new BoxGeometry(0.9, 0.32, 0.42), P.dtimber, 2.5, 0.36, z, 0, 0, 0.6);
    }
    if (!far) for (const x of [-1.4, 0, 1.4]) s.box(0.3, 0.16, 4.0, x, 0.3, 0, P.dtimber);
    s.box(3.7, 0.18, 3.7, 0, 0.42, 0, P.dtimber);
    // ── the walls: boarded skirt, belt rail, painted upper, corner boards ──
    s.box(3.4, 1.05, 3.4, 0, 0.6, 0, P.timber);
    s.box(3.4, 2.05, 3.4, 0, 1.6, 0, W);
    s.box(3.52, 0.12, 3.52, 0, 1.6, 0, P.dtimber);
    for (const x of [-1.72, 1.72]) for (const z of [-1.72, 1.72]) s.box(0.16, 3.1, 0.16, x, 0.6, z, P.dtimber);
    // the front window (+z) and the side window (+x): a lit pane, the frame round it, a bar across, a sill
    const win = (cx, cy, cz, ry, w, h) => {
      const c = Math.cos(ry),
        sn = Math.sin(ry),
        at = (dx, dz) => [cx + dx * c + dz * sn, cz - dx * sn + dz * c];
      let [x, z] = at(0, 0.03);
      g.add(new BoxGeometry(w, h, 0.06), G.warm, x, cy, z, 0, ry, 0);
      for (const [dx, dy, bw, bh] of [
        [0, h / 2 + 0.05, w + 0.2, 0.1],
        [0, -h / 2 - 0.05, w + 0.2, 0.1],
        [-w / 2 - 0.05, 0, 0.1, h],
        [w / 2 + 0.05, 0, 0.1, h],
      ]) {
        [x, z] = at(dx, 0.07);
        s.add(new BoxGeometry(bw, bh, 0.08), P.dtimber, x, cy + dy, z, 0, ry, 0);
      }
      [x, z] = at(0, 0.12);
      s.add(new BoxGeometry(w + 0.3, 0.07, 0.2), P.dtimber, x, cy - h / 2 - 0.12, z, 0, ry, 0);
    };
    const winF = (cx, cy, cz, ry, w, h) => {
      // (far: the lit pane alone; its frame is too fine to see)
      const c = Math.cos(ry),
        sn = Math.sin(ry);
      g.add(new BoxGeometry(w, h, 0.06), G.warm, cx + 0.03 * sn, cy, cz + 0.03 * c, 0, ry, 0);
    };
    (far ? winF : win)(0.75, 2.25, 1.7, 0, 0.85, 0.75);
    (far ? winF : win)(1.7, 2.25, -0.3, Math.PI / 2, 0.9, 0.7);
    // the door: frame, leaf, pane, hinges, handle, step
    s.box(1.3, 2.35, 0.08, -0.75, 0.62, 1.72, D);
    if (far) s.box(1.2, 0.18, 0.6, -0.75, 0.25, 2.1, P.dtimber);
    else {
      for (const x of [-1.45, -0.05]) s.box(0.1, 2.45, 0.1, x, 0.62, 1.74, P.dtimber);
      s.box(1.5, 0.12, 0.1, -0.75, 3.06, 1.74, P.dtimber);
      for (const y of [1.0, 2.5]) s.box(0.04, 0.4, 0.3, -1.32, y, 1.78, P.black);
      s.box(0.12, 0.05, 0.08, -0.25, 1.65, 1.8, P.black);
      s.box(0.42, 0.08, 0.12, -0.75, 2.4, 1.77, P.dtimber);
      g.box(0.36, 0.36, 0.05, -0.75, 2.05, 1.775, G.warm);
      s.box(1.2, 0.18, 0.6, -0.75, 0.25, 2.1, P.dtimber);
    }
    s.surf(null);
    // ── the roof: lean, tin on rafters ──
    // (it falls to the front: 3.95 at the back, 3.45 at the front; the sheet from z -2.0 to 2.25)
    const ry = (z) => 3.72 + (1.7 - z) * 0.14;
    s.surf('wood');
    // (the walls rise with the roof: a wedge of the painted boarding on the wall heads, nothing at the front, half a metre
    //  at the back, so the roof lies on the walls all round)
    {
      const wd = new BoxGeometry(3.4, 0.476, 3.4),
        wp = wd.attributes.position;
      for (let k = 0; k < wp.count; k++) if (wp.getY(k) > 0 && wp.getZ(k) > 0) wp.setY(k, -0.238);
      wd.computeVertexNormals();
      s.add(wd, W, 0, 3.65 + 0.238, 0);
    }
    if (!far) for (const x of [-1.5, -0.5, 0.5, 1.5]) s.add(new BoxGeometry(0.12, 0.2, 4.3), P.dtimber, x, ry(0.1) - 0.17, 0.1, 0.14, 0, 0); // (the rafters, their tails out under the eave)
    s.add(new BoxGeometry(3.9, 0.24, 0.08), P.dtimber, 0, ry(2.24) - 0.12, 2.24, 0.14, 0, 0); // (the fascia)
    s.surf('metal');
    s.add(new BoxGeometry(3.95, 0.06, 4.35), P.navy, 0, ry(0.12), 0.12, 0.14, 0, 0);
    if (!far) for (let x = -1.2; x <= 1.3; x += 0.8) s.add(new BoxGeometry(0.05, 0.07, 4.35), P.navy, x, ry(0.12) + 0.05, 0.12, 0.14, 0, 0); // (its seams)
    s.surf('snow');
    s.add(new BoxGeometry(3.8, 0.24, 4.1), P.snow, 0, ry(0.05) + 0.17, 0.05, 0.14, 0, 0, 1, 1, 1, P.shade);
    s.add(new CylinderGeometry(0.15, 0.15, 3.8, far ? 5 : 7, 1), P.snow, 0, ry(2.1) + 0.14, 2.1, 0, 0, Math.PI / 2); // (rolled over the eave)
    s.surf(null);
    if (!far)
      for (const x of [-1.5, -0.95, -0.3, 0.5, 1.05, 1.45])
        s.add(new ConeGeometry(0.07, 0.35 + ((x * 7 + 9) % 4) * 0.12, 4), P.ice, x, ry(2.18) - 0.2 - ((x * 7 + 9) % 4) * 0.06, 2.2, Math.PI, 0, 0);
    // ── the stove pipe ──
    s.surf('iron');
    if (far) {
      s.add(new CylinderGeometry(0.14, 0.14, 1.8, 5, 1, true), P.black, 1, ry(-1) + 0.9, -1);
      s.cone(0.32, 0.22, 1, ry(-1) + 1.92, -1, P.black, 5);
      s.surf('wood').box(0.34, 0.62, 1.78, -1.98, 0.09, -0.56, P.bark).surf(null); // (the woodpile, one stack: where its logs are)
      s.rock(1.6, 0.2, 0.1, -2.1, P.snow, 1.4, 0.45, 0.5, 9, 0, 0.25, P.shade);
      s.surf('paint')
        .add(new CircleGeometry(0.55, 6), P.black, -0.6, 0.06, 3.1, -Math.PI / 2, 0, 0)
        .surf(null); // (the hole in the ice)
      s.surf(null);
      return;
    }
    s.add(new BoxGeometry(0.6, 0.06, 0.6), P.black, 1, ry(-1) + 0.08, -1, 0.14, 0, 0); // (the flashing)
    s.cyl(0.14, 0.14, 1.8, 1, ry(-1), -1, P.black, 7);
    s.cyl(0.18, 0.18, 0.1, 1, ry(-1) + 0.9, -1, P.black, 7);
    s.cone(0.32, 0.22, 1, ry(-1) + 1.92, -1, P.black, 7);
    rod(s, P.black, [1, ry(-1) + 1.5, -1], [1.6, ry(-1.6) + 0.2, -1.6], 0.025);
    // ── the lantern on its bracket by the door ──
    rod(s, P.black, [-1.6, 2.9, 1.73], [-1.6, 2.9, 2.15], 0.05);
    s.box(0.3, 0.05, 0.3, -1.6, 2.32, 2.15, P.black);
    s.add(new ConeGeometry(0.24, 0.18, 4), P.black, -1.6, 2.86, 2.15, 0, Math.PI / 4, 0);
    for (const [dx, dz] of [
      [-0.12, 0.12],
      [0.12, 0.12],
    ])
      s.box(0.025, 0.42, 0.025, -1.6 + dx, 2.36, 2.15 + dz, P.black);
    s.surf(null);
    g.box(0.18, 0.36, 0.18, -1.6, 2.38, 2.15, G.fire);
    // ── the woodpile and the drift ──
    s.surf('wood');
    for (let i = 0; i < 5; i++)
      s.add(
        new CylinderGeometry(0.16, 0.16, 1.1, 5),
        P.bark,
        -1.98,
        0.25 + Math.floor(i / 3) * 0.3,
        -0.9 + (i % 3) * 0.34 + (i > 2 ? 0.17 : 0),
        Math.PI / 2,
        0,
        0,
      );
    s.surf(null);
    s.rock(1.6, 0.2, 0.1, -2.1, P.snow, 1.4, 0.45, 0.5, 9, 0, 0.25, P.shade);
    // ── the hole in the ice, the ice broken round it, the tip-up, the auger ──
    s.surf('paint').cyl(0.55, 0.55, 0.05, -0.6, 0.0, 3.1, P.black, 8).surf(null); // (the hole in the ice: dark water, not iron)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.3;
      s.rock(0.18 + (i % 3) * 0.05, -0.6 + Math.cos(a) * 0.68, 0.03, 3.1 + Math.sin(a) * 0.68, P.shade, 1.3, 0.45, 1, 40 + i, 0, 0.3, P.ice);
    }
    s.surf('wood');
    s.add(new BoxGeometry(1.4, 0.05, 0.06), P.dtimber, -0.6, 0.06, 3.1, 0, 0.6, 0);
    s.add(new BoxGeometry(1.4, 0.05, 0.06), P.dtimber, -0.6, 0.06, 3.1, 0, -0.6, 0);
    s.box(0.05, 0.9, 0.05, -0.6, 0.08, 3.1, P.dtimber);
    s.add(new BoxGeometry(0.04, 1.0, 0.04), P.dtimber, -0.6, 1.25, 3.3, -0.9, 0, 0);
    s.surf('cloth').box(0.3, 0.2, 0.02, -0.6, 1.5, 3.66, P.red).surf(null);
    s.surf('metal');
    rod(s, P.steel, [1.2, 0.02, 2.2], [1.45, 1.75, 1.74], 0.06);
    rod(s, P.black, [1.3, 1.82, 1.6], [1.6, 1.68, 1.88], 0.05);
    s.add(new CylinderGeometry(0.12, 0.12, 0.5, 6, 1, true), P.steel, 1.25, 0.3, 2.13, 0.15, 0, 0); // (its flighting)
    s.surf(null);
  };
  for (const [name, W, D] of [
    ['fishhut', 0xb8323a, 0xf2efe6],
    ['fishhut_b', 0x2f6aa8, 0xf2efe6],
    ['fishhut_c', 0x3d7f52, 0xe8b030],
    ['fishhut_d', 0xd9a02a, 0x8a2a24],
  ])
    def(name, (s, g) => fishhut(s, g, W, D, false), { cast: true, far: (s) => fishhut(s, new Geo(), W, D, true) });
  // A SNOWMAN somebody built. (It was three smooth balls, a box for a scarf, a cylinder for a hat.) Three balls rolled
  // and packed, lumpy as packed snow is, on a heap of the snow scraped up to make them; coal for the eyes, a smile of coal
  // and three coal buttons; a carrot nose; arms of two sticks with their twigs; a knitted scarf wound round the neck with
  // its end hanging; an old top hat with a band, a little askew.
  // (`far`: the same heap and three balls, each less its twelve sharpest corners (rockLo), the carrot, the two arms, the
  //  scarf and its end, the hat with its brim and band, all from the same numbers; the coal, the twigs and the scarf's
  //  stripes left to the near one. It was three balls and a drum: the heap, the arms, the scarf and the brim went as it
  //  was swapped.)
  const snowman = (s, far) => {
    const ball = (r, x, y, z, col, sx, sy, sz, seed, rough, col2 = null) =>
      far ? rockLo(s, r, x, y, z, col, sx, sy, sz, seed, rough, col2) : s.rock(r, x, y, z, col, sx, sy, sz, seed, 1, rough, col2);
    ball(1.5, 0, 0.0, 0, P.snow, 1.15, 0.32, 1.1, 5, 0.25, P.shade); // (the scraped-up heap)
    ball(1.1, 0, 0.95, 0, P.snow, 1, 0.92, 1, 11, 0.08, P.shade);
    ball(0.8, 0, 2.3, 0.02, P.snow, 1, 0.94, 1, 17, 0.08);
    ball(0.56, 0, 3.38, 0.04, P.snow, 1, 0.95, 1, 23, 0.07);
    s.surf('paint');
    if (!far) {
      for (const k of [-1, 1]) s.box(0.11, 0.11, 0.08, k * 0.2, 3.5, 0.52, P.black); // (the coal eyes)
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.32;
        s.box(0.07, 0.07, 0.06, Math.sin(a) * 0.3, 3.22 - Math.cos(a) * 0.07 + Math.abs(i - 2) * 0.03, 0.5, P.black);
      }
      for (let i = 0; i < 3; i++) s.box(0.12, 0.12, 0.08, 0, 1.95 + i * 0.34 - i * i * 0.02, 0.78 - Math.abs(i - 1) * 0.04, P.black); // (the buttons)
    }
    s.add(new ConeGeometry(0.09, 0.62, far ? 4 : 5), P.orange, 0, 3.36, 0.82, Math.PI / 2 + 0.12, 0, 0); // the carrot, its tip a little down
    s.surf(null);
    // the arms: a stick each side out of the middle ball, a twig forking off near its end
    s.surf('wood');
    for (const k of [-1, 1]) {
      rod(s, P.bark, [k * 0.6, 2.45, 0], [k * 1.75, 3.05 + (k > 0 ? 0.35 : -0.1), 0.12], far ? 0.08 : 0.06);
      if (far) continue;
      rod(s, P.bark, [k * 1.4, 2.93 + (k > 0 ? 0.25 : -0.08), 0.1], [k * 1.62, 3.35 + (k > 0 ? 0.3 : 0), -0.05], 0.04);
      rod(s, P.bark, [k * 1.55, 3.0 + (k > 0 ? 0.3 : -0.08), 0.11], [k * 1.95, 2.92 + (k > 0 ? 0.3 : -0.1), 0.25], 0.035);
    }
    s.surf('cloth');
    if (far) s.add(new TorusGeometry(0.52, 0.11, 3, 8), P.red, 0, 2.9, 0.02, Math.PI / 2 + 0.1, 0, 0);
    else s.add(new Geo().torus(0.52, 0.11, 0, 0, 0, P.red, Math.PI / 2, 0, 6.283, 10).build(), [1, 1, 1], 0, 2.9, 0.02, 0.1, 0, 0);
    s.add(new BoxGeometry(0.22, 0.75, 0.07), P.red, 0.24, 2.5, 0.55, 0.15, 0, 0.12); // (its end, hanging)
    if (!far) {
      s.add(new BoxGeometry(0.2, 0.5, 0.06), P.red, 0.4, 2.62, 0.48, 0.25, 0, -0.18);
      for (const y of [2.32, 2.6]) s.box(0.23, 0.05, 0.08, 0.24 - (2.6 - y) * 0.1, y, 0.58, P.white); // (its stripes)
    }
    // the hat, askew: brim, crown, band
    const hs = far ? 7 : 10;
    s.add(
      new Geo().cyl(0.6, 0.6, 0.06, 0, 0, 0, P.black, hs).cyl(0.4, 0.42, 0.62, 0, 0.05, 0, P.black, hs).cyl(0.425, 0.425, 0.12, 0, 0.1, 0, P.red, hs).build(),
      [1, 1, 1],
      0.04,
      3.84,
      -0.02,
      -0.08,
      0,
      0.12,
    );
    s.surf(null);
  };
  def('snowman', (s) => snowman(s, false), { far: (s) => snowman(s, true) });
  // A PENGUIN. (It was two eggs, a white egg on the front, flippers and a beak: 238 triangles of spheres.) Now one body turned
  // on a lathe from its profile, the way the bird is shaped: broad and low in the belly, narrowing to the shoulders, the neck,
  // and a head that sits forward; flattened front to back. A white shirt-front laid on it from the chin down (its own lathe,
  // a hand's breadth round the front, 3 cm proud), a gold patch behind each eye running down into the neck, the beak in two
  // mandibles with a gold stripe on the lower, beads of eyes, flippers that hang from the shoulders flattened and tapering to
  // their tips, a short stiff tail down to the ice behind, and feet: a pad and three toes each. (220 on the lake: about 520
  // triangles; the far one is the same lathe coarser, 120.)
  const penguin = (s, far) => {
    const prof = (pts, k = 1) => pts.map(([y, r]) => new Vector2(Math.max(0.001, r * k), y)),
      // (height, radius) from the feet to the crown
      BODY = [
        [0.06, 0.001],
        [0.1, 0.2],
        [0.22, 0.33],
        [0.45, 0.39],
        [0.68, 0.38],
        [0.9, 0.32],
        [1.08, 0.24],
        [1.22, 0.19],
        [1.32, 0.2],
        [1.44, 0.2],
        [1.54, 0.16],
        [1.6, 0.08],
        [1.62, 0.001],
      ],
      BODYF = [BODY[0], BODY[2], BODY[4], BODY[6], BODY[7], BODY[9], BODY[12]],
      lathe = (pts, seg, a0 = 0, a1 = 6.2832) => new LatheGeometry(prof(pts), seg, a0, a1),
      head = (g) => {
        // (the head and neck lean forward: everything above the shoulders is carried along +z as it rises)
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          p.setZ(i, p.getZ(i) * 0.86 + Math.max(0, y - 1.05) * 0.32);
        }
        g.computeVertexNormals();
        return g;
      };
    s.surf('paint');
    s.add(head(lathe(far ? BODYF : BODY, far ? 6 : 9)), P.black);
    // the shirt-front: from under the chin to the feet, round the front (+z) only
    const SHIRT = [
      [0.12, 0.25],
      [0.24, 0.345],
      [0.45, 0.405],
      [0.68, 0.395],
      [0.9, 0.335],
      [1.08, 0.255],
      [1.22, 0.205],
      [1.33, 0.2],
      [1.37, 0.17],
    ];
    s.add(head(new LatheGeometry(prof(far ? [SHIRT[0], SHIRT[1], SHIRT[3], SHIRT[5], SHIRT[6], SHIRT[8]] : SHIRT, 1.06), far ? 3 : 5, -1.15, 2.3)), P.white);
    if (!far) {
      // the gold patches behind the eyes, down into the neck
      for (const k of [-1, 1]) s.add(new SphereGeometry(0.1, 5, 3), P.mustard, k * 0.17, 1.33, 0.06, 0.5, 0, k * 0.35, 0.35, 1.0, 0.6);
      // eyes
      for (const k of [-1, 1]) s.add(new SphereGeometry(0.03, 4, 3), P.navy, k * 0.15, 1.47, 0.215);
    }
    // the beak: an upper mandible, dark, and the lower with its gold stripe
    s.add(new ConeGeometry(0.055, 0.26, 4), P.black, 0, 1.45, 0.36, Math.PI / 2 + 0.12, Math.PI / 4, 0, 1, 1, 0.7);
    s.add(new ConeGeometry(0.045, 0.22, 4), P.orange, 0, 1.41, 0.35, Math.PI / 2 + 0.28, Math.PI / 4, 0, 1, 1, 0.6);
    // the flippers: flattened and tapering, hung from inside the shoulders, held a little out
    for (const k of [-1, 1]) s.add(new SphereGeometry(0.3, far ? 4 : 6, far ? 3 : 4), P.black, k * 0.31, 0.82, -0.02, 0.1, 0, k * 0.22, 0.17, 1.15, 0.42);
    // the tail, stiff, down to the ice behind
    s.add(new ConeGeometry(0.1, 0.32, 4), P.black, 0, 0.12, -0.33, -1.9, Math.PI / 4, 0, 1, 1, 0.45);
    // the feet: a pad and three toes, the toes splayed forward
    for (const k of [-1, 1]) {
      s.add(new SphereGeometry(0.11, far ? 4 : 5, 3), P.orange, k * 0.13, 0.045, 0.16, 0, 0, 0, 1, 0.42, 1.2);
      if (far) continue;
      for (const t of [-0.4, 0, 0.4])
        s.add(new BoxGeometry(0.05, 0.04, 0.16), P.orange, k * 0.13 + Math.sin(t) * 0.12, 0.022, 0.2 + Math.cos(t) * 0.12, 0, t, 0);
    }
    s.surf(null);
  };
  def('penguin', (s) => penguin(s, false), { anim: 'waddle', far: (s) => penguin(s, true) });
  def(
    'lantern',
    (s, g) => {
      // (It was a pole, a bar, a lit box and a lid.) A post set in a cairn of stones with snow on them, an arm with a brace
      // under it and snow lying along it, and hung from the arm on a hook a lantern with a frame: a roof with snow on it,
      // four bars, the light inside, a floor; and an icicle or two under the arm.
      for (let i = 0; i < 3; i++) s.rock(0.4, Math.cos(i * 2.1) * 0.32, 0.16, Math.sin(i * 2.1) * 0.32, P.stone, 1, 0.7, 1, 30 + i, 0, 0.3); // (the cairn: three stones)
      s.surf('snow');
      s.ball(0.34, 0.1, 0.42, -0.1, P.white, 1.2, 0.45, 1.1, 6);
      s.surf(null);
      s.cyl(0.13, 0.19, 5.2, 0, 0, 0, P.dtimber, 6);
      s.beam(1.75, 0.15, 0.15, 0.62, 5, 0, P.dtimber);
      s.add(new BoxGeometry(0.1, 1.15, 0.1), P.dtimber, 0.42, 4.55, 0, 0, 0, -0.82);
      s.surf('snow');
      s.box(1.5, 0.09, 0.22, 0.7, 5.08, 0, P.white);
      s.surf(null);
      s.surf('snow');
      s.ball(0.2, 0, 5.25, 0, P.white, 1, 0.7, 1, 5);
      s.surf(null);
      s.cyl(0.02, 0.02, 0.32, 1.3, 4.62, 0, P.black, 3);
      s.add(new ConeGeometry(0.52, 0.34, 4), P.black, 1.3, 4.62, 0, 0, Math.PI / 4, 0);
      s.surf('snow');
      s.add(new ConeGeometry(0.4, 0.16, 4), P.white, 1.3, 4.75, 0, 0, Math.PI / 4, 0);
      s.surf(null);
      for (let i = 0; i < 4; i++) s.cyl(0.025, 0.025, 0.72, 1.3 + Math.cos(i * 1.571 + 0.785) * 0.4, 3.74, Math.sin(i * 1.571 + 0.785) * 0.4, P.black, 3);
      g.box(0.46, 0.62, 0.46, 1.3, 3.79, 0, G.warm);
      s.box(0.66, 0.08, 0.66, 1.3, 3.68, 0, P.black);
      for (const [x, l] of [
        [0.45, 0.4],
        [0.85, 0.26],
      ])
        s.surf('snow').add(new ConeGeometry(0.045, l, 4), P.white, x, 4.92 - l / 2, 0, Math.PI, 0, 0);
      s.surf(null);
    },
    {
      glowAnim: 'flicker',
      // (from a hundred metres: the cairn, the post, the arm with its brace and the snow along it, the lantern's roof with its
      //  snow, its floor. The arm had been drawn as one white bar, the snow and the timber under it as one: it went from brown
      //  to white as it was swapped. Now the timber arm and the snow on it are each where the near ones are.)
      cell: 1600, // (190 of them, small: in squares of 1600 m, not half a kilometre, so the near ones are not eighteen draws)
      far: (s) => {
        s.rock(0.6, 0, 0.2, 0, P.stone, 1, 0.6, 1, 31, 0, 0.3);
        s.add(new CylinderGeometry(0.13, 0.19, 5.2, 4, 1, true), P.dtimber, 0, 2.6, 0);
        s.beam(1.75, 0.15, 0.15, 0.62, 5, 0, P.dtimber);
        s.add(new BoxGeometry(0.1, 1.15, 0.1), P.dtimber, 0.42, 4.55, 0, 0, 0, -0.82);
        s.surf('snow');
        s.box(1.5, 0.09, 0.22, 0.7, 5.08, 0, P.white);
        s.add(new ConeGeometry(0.4, 0.16, 4), P.white, 1.3, 4.75, 0, 0, Math.PI / 4, 0);
        s.surf(null);
        s.add(new ConeGeometry(0.52, 0.34, 4), P.black, 1.3, 4.62, 0, 0, Math.PI / 4, 0);
        s.add(new CylinderGeometry(0.03, 0.03, 0.32, 3, 1, true), P.black, 1.3, 4.78, 0); // (the hook it hangs from)
        s.box(0.66, 0.08, 0.66, 1.3, 3.68, 0, P.black);
      },
    },
  );
  def(
    'bonfire',
    (s, g) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283;
        s.rock(0.9, Math.cos(a) * 2.6, 0.4, Math.sin(a) * 2.6, P.stone, 1, 0.8, 1, i, 0);
      }
      // (THE FIRE. It was two cones of light, then tongues of flame as twisted lathes: the owner, of fire, "not cones", and
      //  round 13's list: "the bonfire flame is faceted polygons (no fire as polygons: soft sprites or a shader flame)". So
      //  the flame itself is no longer in the model at all: it is soft fire, rising and fading, drawn by the shows' particle
      //  fire (world/Shows.js flameTick) from the heart of each fire, which `skyLife` below registers (`_hoopFlames`), with
      //  the sparks and the glow of the smoke over it (`_smoke`). What is modelled is what is solid: five logs leant
      //  together, charred, their feet in a bed of glowing coals (lumps, not a disc), and the ring of stones.)
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + 0.5;
        s.add(new BoxGeometry(0.36, 3.5, 0.36), P.bark, Math.cos(a) * 0.55, 1.45, Math.sin(a) * 0.55, Math.sin(a) * 0.42, a, -Math.cos(a) * 0.42);
        // (the foot of each log burnt through: a glowing end where it stands in the coals)
        g.add(new BoxGeometry(0.4, 0.5, 0.4), [2.8, 0.9, 0.18], Math.cos(a) * 0.98, 0.32, Math.sin(a) * 0.98, Math.sin(a) * 0.42, a, -Math.cos(a) * 0.42);
      }
      // the coals: a heap of lumps, glowing, ash-grey ones among them
      s.rock(1.5, 0, -0.05, 0, P.black, 1, 0.22, 1, 4, 1, 0.3); // (the bed of ash and char under them)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          d = 0.25 + (i % 5) * 0.27;
        if (i % 4 === 3) s.rock(0.22, Math.cos(a) * d, 0.2, Math.sin(a) * d, P.stone, 1.2, 0.7, 1, i, 0, 0.4);
        else g.rock(0.2 + (i % 3) * 0.06, Math.cos(a) * d, 0.22, Math.sin(a) * d, i % 2 ? [3.2, 1.1, 0.2] : [2.4, 0.6, 0.1], 1.2, 0.7, 1, i, 0, 0.4);
      }
    },
    { glowAnim: 'flicker' },
  );
  // Strings of fairy lights across the road. Each is one unit long and is scaled in X to its span, so anything round on it
  // is built 1/span as wide: one design per width of road (a single one, stretched over the lake, made ovals of the lamps).
  // The thread hangs in the curve the lamps do and is pale, lit by the sky; a small hover-lamp holds each end up.
  for (const [name, span, nb, sag] of [
    ['garland', 32, 12, 1.8],
    ['garland_m', 46, 16, 2.6],
    ['garland_w', 86, 26, 5],
  ])
    def(
      name,
      (s, g) => {
        const wy = (t) => -0.15 - sag * (1 - 4 * t * t),
          N = 20,
          q = 1 / span,
          pos = [],
          idx = [],
          R = 0.06;
        // THE CORD (round 16; the review of round 15: "from the driver's seat the cords disappear beyond about 40 m, so the
        // lanterns read as beads floating across the road"). It was a pale lit thread 4 cm thick, the colour of the sky behind it.
        // Now a dark tarred rope 12 cm thick, four-sided, solid (it reads as a line against the sky at 150 m), and a pennant in
        // the festival's colours hanging from it half way between each two lanterns, so the line is carried by colour too.
        for (let i = 0; i <= N; i++) {
          const t = i / N - 0.5,
            y = wy(t);
          pos.push(t, y + R, 0, t, y, R, t, y - R, 0, t, y, -R);
          if (i) {
            const a = (i - 1) * 4,
              b = i * 4;
            for (let j = 0; j < 4; j++) {
              const j1 = (j + 1) % 4,
                // (wound so each face looks out from the cord: its corners go round counter-clockwise seen from outside)
                A = a + j,
                B = a + j1,
                C = b + j,
                D = b + j1;
              idx.push(A, B, C, B, D, C);
            }
          }
        }
        const wg = new BufferGeometry();
        wg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
        wg.setIndex(idx);
        wg.computeVertexNormals();
        s.surf('cloth');
        s.add(wg, P.cable);
        // the pennants: a triangle of cloth 0.6 wide and 0.75 deep, both faces, hung from the cord's underside
        const FLAG = [P.red, P.mustard, P.white, P.navy];
        for (let i = 0; i < nb - 1; i++) {
          const t = (i + 1) / nb - 0.5,
            y = wy(t) - R * 0.6,
            w = 0.3 * q,
            fg = new BufferGeometry();
          fg.setAttribute(
            'position',
            new BufferAttribute(new Float32Array([t - w, y, 0, t, y - 0.75, 0, t + w, y, 0, t - w, y, 0, t + w, y, 0, t, y - 0.75, 0]), 3),
          );
          fg.computeVertexNormals();
          s.add(fg, FLAG[i % 4]);
        }
        s.surf(null);
        for (let i = 0; i < nb; i++) {
          const t = (i + 0.5) / nb - 0.5,
            r = 0.3 * (i % 3 === 1 ? 1.25 : 1);
          g.add(new Geo().ball(r, 0, 0, 0, [G.warm, G.aurora, G.fire, G.ice][i % 4], 1, 1, 1, 6).build(), [1, 1, 1], t, wy(t) - r - 0.04, 0, 0, 0, 0, q, 1, 1);
        }
        // (each end is caught on the arm of a lamp mast at the road's edge: `garlandpost`, placed with it. It was held up by a
        //  hover-lamp floating at each end, which read as two lamps and a string hung on nothing. Here only the eye at each end.)
        for (const k of [-0.5, 0.5]) s.add(new BoxGeometry(0.16 * q, 0.16, 0.16), P.steel, k - Math.sign(k) * 0.08 * q, wy(k) + 0.02, 0);
      },
      {
        anim: 'string:0.5',
        glowAnim: 'lights:0.5',
        // (no far version: its lit part was always drawn whole, and the two hover-lamps, 176 triangles, went from round to
        //  six-sided as it was swapped. 33 strings in all)
        lod: false,
      },
    );
  // THE MAST THAT HOLDS A STRING OF LIGHTS UP, at the road's edge (0.3 m out from it), `h` tall to the string: a base plate bolted
  // to the deck's edge, a tapered steel mast painted navy with a mustard band, an arm out over the edge 2.7 m to where the
  // string's end is caught, a brace under the arm, and a lantern hung from the arm's end, lit. (Its +x is away from the road.)
  for (const [name, h] of [['garlandpost', 10]])
    def(
      name,
      (s, g) => {
        s.surf('metal');
        s.box(0.7, 0.1, 0.7, 0, -0.05, 0, P.steel);
        for (const [dx, dz] of [
          [-0.25, -0.25],
          [0.25, -0.25],
          [-0.25, 0.25],
          [0.25, 0.25],
        ])
          s.box(0.08, 0.08, 0.08, dx, 0.04, dz, P.black);
        s.cyl(0.2, 0.22, 0.6, 0, 0.04, 0, P.navy, 8); // (the foot collar)
        s.cyl(0.09, 0.15, h - 0.4, 0, 0.6, 0, P.navy, 8);
        s.cyl(0.13, 0.13, 0.3, 0, h * 0.62, 0, P.mustard, 8);
        s.cyl(0.11, 0.11, 0.25, 0, h - 0.1, 0, P.steel, 8); // (its cap)
        s.add(new BoxGeometry(2.85, 0.14, 0.14), P.navy, 1.35, h - 0.15, 0); // (the arm)
        rod(s, P.navy, [0.05, h - 1.4, 0], [1.6, h - 0.2, 0], 0.08); // (its brace)
        s.box(0.06, 0.4, 0.06, 2.7, h - 0.6, 0, P.black); // (the lantern's hanger)
        s.box(0.42, 0.07, 0.42, 2.7, h - 0.67, 0, P.black);
        s.box(0.42, 0.07, 0.42, 2.7, h - 1.25, 0, P.black);
        for (const [dx, dz] of [
          [-0.18, -0.18],
          [0.18, -0.18],
          [-0.18, 0.18],
          [0.18, 0.18],
        ])
          s.box(0.04, 0.52, 0.04, 2.7 + dx, h - 1.2, dz, P.black);
        g.box(0.28, 0.46, 0.28, 2.7, h - 1.18, 0, G.warm);
        s.surf(null);
      },
      { lod: false },
    );
  // A GATE OF THE COURSE (round 13: it was a pole with a flat rectangle on it, "plain flat red and blue panels on poles" from the
  // seat). Now the race banner every downhill course is lined with: a FEATHER FLAG, its cloth sewn into a sleeve down the pole
  // and over a fibreglass bow that curves out from the pole's head, so the fly edge runs up and rounds over the top; printed in
  // the gate's colour (given where it is put) with a darker sleeve, and a darker band across it;
  // the pole in a ground spike with its foot plate, a heap of snow round it. One builder with a `far` flag (fewer rows and columns):
  // the same outline, the same band, the same sleeve. The cloth lies at x > 0.15 (what `flutter` moves): pole, bow root, spike
  // and heap within 0.15 of the pole's line.
  const featherFlag = (s, far) => {
    const W = rgb(P.white),
      D = rgb(P.steel),
      y0 = 0.95,
      y1 = 5.3,
      // (rows up the cloth: both versions break at the chevron's edges, 0.36 and 0.46, so it is the same band near and far)
      TS = far ? [0, 0.18, 0.36, 0.46, 0.72, 0.86, 0.95, 1] : [0, 0.09, 0.18, 0.27, 0.36, 0.46, 0.55, 0.64, 0.72, 0.79, 0.86, 0.91, 0.95, 0.98, 1],
      NY = TS.length - 1,
      NX = far ? 2 : 4,
      width = (t) => (t < 0.72 ? 0.62 + 0.5 * t : 0.98 * Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2))),
      at = (i, j) => {
        const t = TS[j],
          w = Math.max(0.16, width(t)),
          x = 0.06 + (w - 0.06) * (i / NX);
        return [x, y0 + (y1 - y0) * t, t];
      },
      pos = [],
      col = [];
    for (const z of [0.022, -0.022])
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const a = at(i, j),
            b = at(i + 1, j),
            d = at(i + 1, j + 1),
            e = at(i, j + 1),
            ct = (a[2] + d[2]) / 2,
            // the sleeve down the pole and the band across
            c = i === 0 || (ct > 0.36 && ct < 0.46) ? D : W,
            A = [a[0], a[1], z],
            B = [b[0], b[1], z],
            Dd = [d[0], d[1], z],
            E = [e[0], e[1], z];
          if (z > 0) pos.push(...A, ...B, ...Dd, ...A, ...Dd, ...E);
          else pos.push(...A, ...Dd, ...B, ...A, ...E, ...Dd);
          for (let k = 0; k < 6; k++) col.push(...c);
        }
    const fg = new BufferGeometry();
    fg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    fg.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    fg.computeVertexNormals();
    s.surf('cloth').add(fg, [1, 1, 1]).surf(null);
    // the pole (fibreglass, white) up the sleeve, and the bow over the top
    s.surf('metal');
    s.add(new CylinderGeometry(0.035, 0.045, y1 + 0.05, far ? 4 : 6, 1, false), P.white, 0, (y1 + 0.05) / 2, 0);
    s.surf(null);
    // the heap of snow round the spike, the foot plate
    s.surf('snow')
      .add(new SphereGeometry(0.55, far ? 5 : 8, far ? 3 : 4, 0, Math.PI * 2, 0, Math.PI / 2), P.snow, 0, -0.12, 0, 0, 0, 0, 0.27, 0.42, 0.6, P.shade)
      .surf(null);
    if (!far) {
      s.surf('iron');
      s.cyl(0.1, 0.1, 0.05, 0, 0.18, 0, P.black, 6); // (the foot plate of the ground spike, above the snow)
      s.cyl(0.05, 0.05, 0.35, 0, 0.2, 0, P.black, 5); // (the swivel: the flag turns into the wind on it)
      s.surf(null);
      s.ball(0.06, 0, y1 + 0.08, 0, P.black, 1, 1, 1, 4); // (the cap on the pole's head)
    }
  };
  def('gateflag', (s) => featherFlag(s, false), {
    anim: 'flutter',
    far: (s) => featherFlag(s, true),
  });
  // ── curiosities ──
  // THE YETI that stands by the road and cheers the cars on. (It was a ball on a ball on two posts, a pale ball for a face, two
  // cones for horns, and arms that were posts held out beside it, clear of its body.) Shaggy white fur over a great barrel of a
  // body and a hump of shoulder, the fur hanging in ragged locks at its waist and its shoulders; thick legs bent at the knee onto
  // broad feet with claws; a head sunk into the shoulders under a heavy brow, a blue-grey face with the eyes lit, the mouth open
  // in a roar with its fangs showing; horns that sweep out and back. Its arms (`yetiarm`) come out of the shoulders, which they
  // turn in, raised at the elbow, a hand with three claws. (+z: the way it faces. One of it, drawn 2.2 times this.)
  const limb = (s, col, a, b, r0, r1, seg = 7) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    s.add(
      new CylinderGeometry(r1, r0, L, seg, 1, true),
      col,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      Math.atan2(dz, dy),
      0,
      -Math.asin(dx / L),
    );
  };
  const locks = (s, n, r, y, z0, len, tilt, seed) => {
    // ragged locks of fur hanging round a body of radius r at height y
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832 + seed,
        l = len * (0.75 + 0.5 * (((i * 7 + seed * 3) % 5) / 5));
      s.add(
        new ConeGeometry(0.55, l, 4),
        i % 3 ? P.snow : P.shade,
        Math.sin(a) * r,
        y - l / 2,
        z0 + Math.cos(a) * r * 0.82,
        Math.PI - Math.cos(a) * tilt,
        0,
        Math.sin(a) * tilt,
      );
    }
  };
  // FUR IN THE SILHOUETTE (round 9: the yeti read as balls): tufts standing out of an ellipsoid (centre c, radii r) over the
  // band of it between th0 and th1 down from its crown, each a broad four-sided lock lying out and down, as long fur falls; two
  // shades of it by turns. A tuft's base is sunk in the body it grows from.
  const shag = (s, c, r, n, th0, th1, len, seed, ph0 = 0, ph1 = 6.2832) => {
    const q = makeRng(seed);
    for (let i = 0; i < n; i++) {
      const th = q.range(th0, th1),
        ph = q.range(ph0, ph1),
        nx = Math.sin(th) * Math.sin(ph),
        ny = Math.cos(th),
        nz = Math.sin(th) * Math.cos(ph),
        px = c[0] + nx * r[0],
        py = c[1] + ny * r[1],
        pz = c[2] + nz * r[2],
        l = len * q.range(0.7, 1.25),
        dx = nx * 0.38,
        dy = ny * 0.38 - 0.92,
        dz = nz * 0.38,
        L = Math.hypot(dx, dy, dz);
      s.add(
        new ConeGeometry(l * 0.34, l, 4),
        i % 3 ? P.snow : P.shade,
        px + (dx / L) * l * 0.18 - nx * l * 0.12,
        py + (dy / L) * l * 0.18 - ny * l * 0.12,
        pz + (dz / L) * l * 0.18 - nz * l * 0.12,
        Math.atan2(dz / L, dy / L),
        q() * 6,
        -Math.asin(dx / L),
      );
    }
  };
  def(
    'yeti',
    (s, g) => {
      // the legs, knees bent, and the feet with their claws
      for (const k of [-1, 1]) {
        limb(s, P.snow, [k * 2.3, 7.2, -0.2], [k * 2.7, 3.6, 0.6], 2.0, 1.7);
        limb(s, P.shade, [k * 2.7, 3.6, 0.6], [k * 2.5, 0.9, 0.1], 1.7, 1.35);
        s.ball(1.75, k * 2.7, 3.6, 0.6, P.snow, 1, 1, 1, 7);
        s.ball(1.5, k * 2.6, 0.55, 0.8, P.shade, 1.05, 0.55, 1.6, 7);
        // (three toes splayed on the snow, a claw on each, and the heel behind)
        for (let c = -1; c <= 1; c++) {
          s.ball(0.55, k * 2.6 + c * 0.62, 0.42, 2.45, P.shade, 0.9, 0.75, 1.3, 6);
          s.add(new ConeGeometry(0.2, 0.8, 4), P.tusk, k * 2.6 + c * 0.66, 0.3, 3.35, Math.PI / 2 - 0.25, 0, 0);
        }
        s.ball(0.8, k * 2.6, 0.55, -0.6, P.shade, 1, 0.7, 1, 6);
      }
      // the body and the hump of the shoulders, the fur hanging off them
      s.ball(5, 0, 10.2, 0, P.snow, 1.05, 1.2, 0.86, 10, P.shade);
      s.ball(3.4, 0, 14.3, -0.9, P.snow, 1.25, 0.9, 0.9, 8);
      s.ball(3.2, 0, 9.4, 2.2, P.shade, 1, 1.3, 0.5, 8); // (the chest and belly, where the fur is thinner)
      locks(s, 12, 4.6, 6.6, 0, 2.4, 0.35, 0.2);
      locks(s, 9, 4.3, 14.6, -0.6, 1.8, 0.5, 1.1);
      // the fur standing out of its outline: over the shoulders and the hump, down the flanks, round the thighs and the
      // calves where it falls over the feet, and a ruff round the face
      shag(s, [0, 10.2, 0], [5.2, 6.0, 4.3], 40, 0.55, 1.75, 1.5, 61);
      shag(s, [0, 14.3, -0.9], [4.1, 2.9, 2.9], 20, 0.1, 1.2, 1.3, 62, 2.2, 6.2832 + 0.9);
      for (const k of [-1, 1]) {
        shag(s, [k * 2.5, 5.4, 0.2], [1.9, 2.0, 1.9], 13, 0.9, 2.2, 1.1, 63 + k);
        shag(s, [k * 2.6, 2.0, 0.4], [1.6, 1.5, 1.6], 12, 1.0, 2.0, 1.0, 66 + k);
      }
      // the head, sunk into the shoulders
      s.ball(2.8, 0, 17.1, 0.9, P.snow, 1, 0.95, 1, 9);
      shag(s, [0, 17.0, 1.0], [2.7, 2.6, 2.4], 22, 0.35, 1.9, 0.9, 68, -1.9, 1.9);
      s.ball(2.2, 0, 18.3, 2.3, P.shade, 1.25, 0.45, 0.6, 7); // (the brow)
      s.surf('paint');
      s.ball(1.85, 0, 16.4, 2.5, 0x7d93a8, 1.05, 0.95, 0.62, 8); // (the face: skin, not fur)
      s.ball(1.1, 0, 15.5, 3.35, 0x1a2230, 1.1, 0.7, 0.4, 7); // (the mouth, open)
      for (const k of [-1, 1]) {
        s.add(new ConeGeometry(0.16, 0.7, 4), P.white, k * 0.62, 15.95, 3.55, Math.PI, 0, 0); // (the fangs)
        s.add(new ConeGeometry(0.12, 0.45, 4), P.white, k * 0.55, 15.0, 3.55, 0, 0, 0);
        s.ball(0.4, k * 0.95, 17.3, 3.25, 0x1a2230, 1, 0.8, 0.5, 6); // (the sockets the eyes are in)
        s.ball(0.36, k * 0.95, 17.3, 3.33, 0xe8f4ff, 1, 0.8, 0.6, 6); // (the eyeball, wet and pale round the lit iris)
      }
      s.ball(0.5, 0, 16.75, 3.62, 0x1a2230, 1.2, 0.7, 0.6, 6); // (the nose, broad and flat, dark skin)
      for (const k of [-1, 1]) s.ball(0.17, k * 0.22, 16.62, 3.98, 0x0a0e16, 1, 0.7, 0.6, 5); // (its nostrils)
      s.surf(null);
      for (const k of [-1, 1]) {
        g.ball(0.2, k * 0.95, 17.3, 3.5, G.ice, 1, 0.8, 0.6, 5); // (the iris, lit)
        // the horns: out from the temples, back and up, in three lengths
        limb(s, P.tusk, [k * 2.0, 18.6, 0.6], [k * 3.4, 19.9, -0.4], 0.6, 0.45, 6);
        limb(s, P.tusk, [k * 3.4, 19.9, -0.4], [k * 4.1, 21.4, -1.6], 0.45, 0.28, 6);
        s.add(new ConeGeometry(0.28, 1.3, 6), P.tusk, k * 4.3, 22.3, -2.0, -0.7, 0, -k * 0.35);
      }
    },
    { cast: true },
  );
  def('yetiarm', (s) => {
    // right arm, hinged at the shoulder (the hinge is in the body): the shoulder, the upper arm out and down, the elbow, the
    // forearm raised, the hand with three claws, the fur hanging from the arm
    s.ball(2.1, 0.6, 0, 0, P.snow, 1, 1, 1, 8);
    limb(s, P.snow, [0.6, 0, 0], [4.6, -1.6, 0.6], 1.6, 1.3);
    s.ball(1.35, 4.6, -1.6, 0.6, P.snow, 1, 1, 1, 7);
    limb(s, P.shade, [4.6, -1.6, 0.6], [7.6, 1.8, 1.2], 1.3, 1.05);
    // the hand, raised: a broad palm and four thick fingers, each in two joints curling a little, a claw on each; the thumb
    s.ball(1.15, 8.0, 2.4, 1.3, P.shade, 1.05, 1.0, 0.75, 7);
    for (let c = 0; c < 4; c++) {
      const zf = 0.55 + c * 0.42,
        a = [7.9 + c * 0.05, 3.1, zf],
        b = [8.25 + c * 0.04, 4.25 - Math.abs(c - 1.5) * 0.15, zf + 0.12],
        t = [8.75, 5.05 - Math.abs(c - 1.5) * 0.25, zf + 0.35];
      limb(s, P.shade, a, b, 0.3, 0.26, 5);
      s.ball(0.27, b[0], b[1], b[2], P.shade, 1, 1, 1, 5);
      limb(s, P.shade, b, t, 0.26, 0.2, 5);
      s.add(new ConeGeometry(0.15, 0.6, 4), P.tusk, t[0] + 0.12, t[1] + 0.22, t[2] + 0.12, -0.3, 0, -0.55);
    }
    limb(s, P.shade, [7.6, 2.2, 2.1], [7.4, 3.0, 2.9], 0.32, 0.25, 5); // (the thumb)
    s.add(new ConeGeometry(0.14, 0.5, 4), P.tusk, 7.35, 3.3, 3.1, 0.6, 0, 0.2);
    // fur standing out along the upper arm and the forearm
    shag(s, [2.6, -0.8, 0.3], [2.4, 1.6, 1.6], 15, 0.8, 2.6, 1.0, 71);
    shag(s, [6.0, 0.0, 0.9], [1.7, 1.6, 1.3], 12, 0.9, 2.4, 0.8, 72);
    for (let i = 0; i < 4; i++) s.add(new ConeGeometry(0.45, 1.6, 4), i % 2 ? P.snow : P.shade, 1.6 + i * 0.9, -2.0 - i * 0.2, 0.2, Math.PI, 0, 0.2);
  });
  // THE ICE PALACE: props/icepalace.js (round 13: rebuilt as a castle of ice, platform, curtain, towers with galleries and
  // spires, lit windows; it was thirteen plain cylinders with cones, FROST2-H7). One builder with a `far` flag.
  def('icepalace', (s, g) => icePalace(s, g, false, P, G), { cast: true, mat: 'ice', far: (s, g) => icePalace(s, g || new Geo(), true, P, G) });
  def(
    'observatory',
    (s, g) => {
      // THE OBSERVATORY. (It was a drum under a ball with a board in it; then the shutters were two flat slabs standing up out
      // of the dome, their corners metres clear of it.) A stone drum on a plinth with a door under a hood and a ring of lit
      // windows with sills, under a cornice; a gallery round it with a rail; the dome with ribs and the snow on its weather
      // side; the slit, a dark strip down the dome from crown to eave with the lamplight inside it low down, the two shutters
      // drawn back beside it, curved to the dome; the telescope looking out of it; and an instrument mast.
      s.cyl(10.3, 10.5, 0.8, 0, 0, 0, P.dstone, 12);
      s.cyl(9, 10, 9, 0, 0, 0, P.stone, 12);
      s.cyl(10.2, 10.2, 0.6, 0, 8.6, 0, P.dstone, 12);
      s.cyl(9.6, 9.6, 0.3, 0, 8.3, 0, P.dstone, 12);
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236 + 0.26,
          r = 9.42;
        if (i !== 2) {
          g.box(1.3, 1.9, 0.3, Math.sin(a) * r, 4.2, Math.cos(a) * r, G.warm, a);
          s.box(1.7, 0.2, 0.5, Math.sin(a) * 9.5, 4.0, Math.cos(a) * 9.5, P.dstone, a);
          s.box(1.6, 0.25, 0.4, Math.sin(a) * 9.35, 6.1, Math.cos(a) * 9.35, P.dstone, a);
          s.box(0.1, 1.9, 0.25, Math.sin(a) * 9.5, 4.2, Math.cos(a) * 9.5, P.dstone, a);
        }
        s.surf('metal')
          .box(0.1, 1.1, 0.1, Math.sin(a) * 10, 9.2, Math.cos(a) * 10, P.dstone)
          .surf(null); // (the gallery's rail posts: steel)
      }
      s.surf('metal');
      s.add(new Geo().torus(10, 0.07, 0, 0, 0, P.dstone, Math.PI / 2, 0, 6.283, 12).build(), [1, 1, 1], 0, 10.3, 0);
      s.surf(null);
      s.box(2.4, 3.6, 0.5, Math.sin(1.31) * 9.7, 0, Math.cos(1.31) * 9.7, P.dtimber, 1.31);
      s.add(new BoxGeometry(3.2, 0.25, 1.4), P.navy, Math.sin(1.31) * 10.1, 3.9, Math.cos(1.31) * 10.1, 0.2, 1.31, 0);
      g.box(0.3, 0.3, 0.3, Math.sin(1.18) * 9.95, 3.2, Math.cos(1.18) * 9.95, G.warm);
      // the dome, its ribs, and its snow
      s.dome(9.4, 0, 9.2, 0, P.steel, 1, 12);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        if (Math.abs(Math.sin(a) - 1) < 0.15) continue; // (none under the slit and its shutters)
        s.surf('metal')
          .add(new SphereGeometry(9.46, 1, 5, a, 0.04, 0, Math.PI / 2), P.dstone, 0, 9.2, 0)
          .surf(null); // (a steel rib)
      }
      s.add(new Geo().dome(9.5, 0, 0, 0, P.snow, 1, 12).build(), [1, 1, 1], -0.5, 9.3, -0.5, 0, 0, 0, 0.9, 0.99, 0.9);
      // the slit faces +z (phi = PI/2 in SphereGeometry's terms), from the crown down to the eave
      const w = 0.3;
      s.surf('paint')
        .add(new SphereGeometry(9.45, 2, 7, Math.PI / 2 - w / 2, w, 0, Math.PI / 2), P.black, 0, 9.2, 0)
        .surf(null); // (the dark inside the slit)
      g.add(new SphereGeometry(9.47, 2, 2, Math.PI / 2 - w / 2 + 0.03, w - 0.06, Math.PI * 0.4, Math.PI * 0.07), G.warm, 0, 9.2, 0);
      for (const k of [-1, 1]) {
        // a shutter, drawn back: a curved leaf over the dome beside the slit, with its edge rib
        s.add(new SphereGeometry(9.52, 2, 7, Math.PI / 2 + (k > 0 ? w / 2 : -w / 2 - 0.3), 0.3, 0, Math.PI / 2), P.navy, 0, 9.2, 0);
        s.add(new SphereGeometry(9.58, 1, 7, Math.PI / 2 + k * (w / 2 + 0.01) - 0.015, 0.03, 0, Math.PI / 2), P.steel, 0, 9.2, 0);
      }
      // (the telescope and the instrument mast are steel, whatever their colour is called: `dstone` was brickwork on them)
      s.surf('metal');
      s.add(new CylinderGeometry(1.1, 0.8, 9, 10), P.dstone, 0, 15.5, 5.2, 0.9, 0, 0);
      s.add(new CylinderGeometry(1.2, 1.2, 0.5, 10), P.navy, 0, 17.6, 7.95, 0.9, 0, 0);
      g.add(new CylinderGeometry(0.95, 0.95, 0.2, 10), G.white, 0, 18.35, 8.75, 0.9, 0, 0);
      s.box(0.14, 5, 0.14, -6, 9.2, -6, P.dstone);
      s.box(1.6, 0.08, 0.08, -6, 13.6, -6, P.dstone);
      s.cyl(0.25, 0.25, 0.3, -6.7, 13.68, -6, P.steel, 6);
      s.surf(null);
      g.box(0.25, 0.25, 0.25, -6, 14.3, -6, G.red);
    },
    { cast: true },
  );
  def(
    'mast',
    (s, g) => {
      // A RADIO MAST on the summit. (It was two posts leaning together with bars across.) A three-legged lattice of galvanised
      // steel tapering as it rises, each leg on a concrete pad in the snow; girts round it every four metres and a diagonal
      // across each face of each panel, turning the other way in the next; a grated platform with its rail two thirds of the
      // way up; the dish on its bracket, panel antennas higher up, a whip at the top; red lights at the top and half way.
      const R = (y) => 2.9 * (1 - y / 74),
        leg = (i, y) => {
          const a = i * 2.0944 + Math.PI / 2;
          return [Math.cos(a) * R(y), y, Math.sin(a) * R(y)];
        };
      s.surf('concrete');
      for (let i = 0; i < 3; i++) {
        const [x, , z] = leg(i, 0);
        s.box(1.4, 2.6, 1.4, x * 1.05, -0.4, z * 1.05, P.stone);
      }
      s.surf(null);
      s.rock(3.6, 0, 1.6, 0, P.snow, 1.2, 0.3, 1.2, 4, 0, 0.3, P.shade);
      s.surf('metal');
      for (let i = 0; i < 3; i++) rod(s, P.steel, leg(i, 2), leg(i, 62), 0.34);
      for (let y = 4, n = 0; y <= 60; y += 4, n++)
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          rod(s, P.steel, leg(i, y), leg(j, y), 0.14);
          if (n % 2) rod(s, P.steel, leg(i, y - 4), leg(j, y), 0.1);
          else rod(s, P.steel, leg(j, y - 4), leg(i, y), 0.1);
        }
      // the platform at 42, its rail
      s.add(new CylinderGeometry(3.3, 3.3, 0.18, 3, 1), P.dstone, 0, 42.1, 0); // (its corners where the legs are)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.0944 + Math.PI / 2,
          b = a + 2.0944;
        rod(s, P.steel, [Math.cos(a) * 3.1, 43.2, Math.sin(a) * 3.1], [Math.cos(b) * 3.1, 43.2, Math.sin(b) * 3.1], 0.08);
        rod(s, P.steel, [Math.cos(a) * 3.1, 42.2, Math.sin(a) * 3.1], [Math.cos(a) * 3.1, 43.2, Math.sin(a) * 3.1], 0.08);
      }
      // the dish on its bracket, the panels, the whip
      rod(s, P.steel, leg(0, 44), [0, 44, 3.6], 0.18);
      s.add(new Geo().cyl(3.2, 0.6, 1.6, 0, 0, 0, P.white, 12).build(), [1, 1, 1], 0, 44, 4.2, Math.PI / 2 - 0.2, 0, 0);
      s.add(new CylinderGeometry(0.08, 0.08, 2.4, 4), P.steel, 0, 44.2, 5.4, Math.PI / 2 - 0.2, 0, 0); // (the feed arm)
      for (let i = 0; i < 3; i++) {
        const [x, , z] = leg(i, 54);
        s.box(0.7, 2.6, 0.28, x * 1.22, 53, z * 1.22, P.white, Math.atan2(x, z));
      }
      rod(s, P.steel, [0, 61.6, 0], [0, 67, 0], 0.08);
      s.surf(null);
      g.ball(0.45, 0, 62.4, 0, G.red, 1, 1, 1, 6);
      for (let i = 0; i < 3; i++) {
        const [x, , z] = leg(i, 31);
        g.ball(0.3, x * 1.08, 31, z * 1.08, G.red, 1, 1, 1, 5);
      }
    },
    { cast: true },
  );
  def(
    'wreck',
    (s) => {
      // A SHIP THE ICE CAUGHT, long ago, heeled over where it took her. (She was an egg with three sticks in it, her deck and
      // her sterncastle inside the egg, a sail hanging in the air below its yard.) The hull below the deck with its wales, stove
      // in on the low side so that her ribs show; a deck with a sterncastle and a rail round it on posts, broken where she was
      // holed; a bowsprit; two masts standing in their shrouds with a top on the main, yards cock-billed and what is left of a
      // sail on each; the mizzen gone by the board, its stump and the mast itself lying over the side into the snow; the ice
      // rafted up against her and the snow lying along her deck.
      const W = new Geo(),
        A = 6.8,
        B = 22,
        hw = (z, y = 0) => A * Math.sqrt(Math.max(0, 1 - (z / B) ** 2)) * Math.sqrt(Math.max(0, 1 - (y / 5.2) ** 2));
      W.add(new SphereGeometry(1, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), P.bark, 0, 0.1, 0, 0, 0, 0, A, 5.2, B, P.dtimber);
      for (const t of [0.12, 0.38]) W.add(new SphereGeometry(1.012, 14, 1, 0, Math.PI * 2, Math.PI / 2 + t, 0.07), P.dtimber, 0, 0.1, 0, 0, 0, 0, A, 5.2, B);
      // the hole on the low side (-x), dark, and the ribs across it
      W.surf('paint')
        .add(new SphereGeometry(1.02, 3, 2, -0.32, 0.64, Math.PI / 2 + 0.12, 0.5), P.black, 0, 0.1, 0, 0, 0, 0, A, 5.2, B)
        .surf(null);
      for (let i = 0; i < 5; i++) {
        const z = -5 + i * 2.4;
        W.surf('wood');
        W.add(new BoxGeometry(0.4, 2.8, 0.45), P.tusk, -hw(z, -1.2) - 0.05, -1.3, z, 0, 0, -0.42);
        W.surf(null);
      }
      W.add(new CylinderGeometry(1, 1, 0.4, 16), P.timber, 0, -0.1, 0, 0, 0, 0, A - 0.15, 1, B - 0.4);
      for (let z = -18; z <= 18; z += 3) W.box(hw(z) * 2 - 0.4, 0.03, 0.08, 0, 0.1, z, P.dtimber); // (the deck's seams)
      // the rail on posts round the deck, broken on the low side
      const N = 14,
        pt = (i) => {
          const t = (i / N) * Math.PI * 2;
          return [Math.cos(t) * (A - 0.3), Math.sin(t) * (B - 0.7)];
        };
      for (let i = 0; i < N; i++) {
        const [x0, z0] = pt(i),
          [x1, z1] = pt(i + 1);
        W.box(0.22, 1.1, 0.22, x0, 0.1, z0, P.bark);
        if (i === 6 || i === 7) continue;
        rod(W, P.bark, [x0, 1.15, z0], [x1, 1.15, z1], 0.24);
      }
      // the sterncastle, its rail and its stern windows
      W.box(8.4, 3.2, 7, 0, 0.1, 12.5, P.dtimber);
      W.box(8.9, 0.35, 7.5, 0, 3.3, 12.5, P.bark);
      for (const k of [-1, 1]) {
        W.box(0.25, 1, 7, k * 4.1, 3.65, 12.5, P.bark);
        for (let z = 9.5; z <= 15.5; z += 2) W.box(0.12, 0.9, 0.12, k * 4.1, 3.65, z, P.dtimber);
      }
      W.surf('paint');
      for (const x of [-2.4, 0, 2.4]) W.box(1, 1.1, 0.1, x, 1.4, 16.02, P.black); // (the dark behind the stern windows)
      W.surf(null);
      W.box(0.7, 3, 0.7, 0, 3.6, 13, P.bark); // (the mizzen's stump)
      W.surf('wood');
      W.add(new BoxGeometry(0.75, 0.4, 0.75), P.tusk, 0, 6.65, 13, 0.3, 0, 0.2); // (where it broke)
      W.surf(null);
      // the bowsprit and its stay to the foremast
      rod(W, P.bark, [0, 0.6, -20.5], [0, 4.6, -31], 0.6);
      rod(W, P.dtimber, [0, 4.4, -30.6], [0, 15, -9], 0.08);
      // the masts, their tops, yards and shrouds, and the rags of sail
      for (const [z, h] of [
        [-9, 22],
        [2, 26],
      ]) {
        W.cyl(0.3, 0.38, h, 0, 0, z, P.bark, 7);
        W.box(2.6, 0.3, 2.4, 0, h * 0.62, z, P.dtimber);
        W.add(new BoxGeometry(12, 0.4, 0.4), P.bark, 0, h * 0.72, z, 0, 0, 0.16);
        W.add(new BoxGeometry(8, 0.35, 0.35), P.bark, 0, h * 0.95, z, 0, 0, -0.1);
        for (const k of [-1, 1])
          for (const dz of [-1.6, 0, 1.6]) {
            const x0 = k * (hw(z + dz) - 0.35);
            rod(W, P.dtimber, [k * 1.2, h * 0.62, z], [x0, 1.1, z + dz], 0.07);
          }
      }
      W.surf('cloth');
      W.add(new BoxGeometry(5, 5.5, 0.08), P.shade, -2.13, 15.59, 2.25, 0, 0, 0.16);
      W.surf(null);
      W.surf('cloth');
      W.add(new BoxGeometry(3, 2.4, 0.08), P.shade, 2.66, 15.06, -8.75, 0, 0, 0.16);
      W.surf(null);
      // the mizzen, lying from its stump over the low side into the snow
      rod(W, P.bark, [-0.5, 5.5, 12.4], [-11, -1, 7], 0.6);
      W.ball(3.2, 1.4, 0.3, -4, P.snow, 1.2, 0.18, 3.2, 7, P.shade);
      s.add(W.build(), [1, 1, 1], 0, 2.5, 0, 0, 0, 0.28);
      s.ball(9, 4, 0.2, 0, P.snow, 1.3, 0.3, 2.6, 8);
      for (const [x, z, k] of [
        [-9, -6, 3.2],
        [-8, 5, 2.4],
        [-10, 12, 3.6],
        [8, -14, 2.6],
        [9, 10, 2.2],
      ])
        s.rock(k, x, 0.6, z, P.shade, 1.2, 0.7, 1, x + z, 0, 0.5, P.ice);
      // slabs of ice rafted up against her side and leaning on it
      for (const [x, z, a] of [
        [-7.5, -12, -0.7],
        [-7.8, 1, -0.9],
        [7.6, 4, 0.8],
      ])
        s.add(new BoxGeometry(0.8, 5, 4.5), P.ice, x, 1.6, z, 0, 0, a);
    },
    { cast: true },
  );
  // ── the lift ──
  def(
    'liftpylon',
    (s, g) => {
      // A TOWER OF THE LIFT. (It was a pole with a bar across it.) A foot in the snow, a tapered tube with a ladder, a
      // crossarm braced up from the tube, and on each end of it a train of four sheaves in its rocker that the cable runs
      // over; a gangway under the arm; the snow that lies on all of it; a lamp.
      s.surf('concrete');
      s.box(2.6, 0.8, 2.6, 0, 0, 0, P.stone);
      s.surf(null);
      s.ball(2.6, 0, 0.5, 0, P.snow, 1, 0.3, 1, 7, P.shade);
      s.cyl(0.6, 1.1, 29.4, 0, 0.6, 0, P.steel, 6);
      // the ladder (it was a strip of board a few centimetres thick): two stiles that follow the taper, standing off the tube on
      // brackets, rungs, and a cage of hoops over the upper part
      const tr = (y) => 1.1 - ((y - 0.6) / 29.4) * 0.5; // (the tube's radius at y)
      s.surf('metal');
      for (const x of [-0.25, 0.25]) rod(s, P.dstone, [x, 1.4, tr(1.4) + 0.32], [x, 28.8, tr(28.8) + 0.32], 0.07);
      s.surf(null);
      s.surf('metal');
      for (let y = 2; y < 28.6; y += 1.4) s.box(0.5, 0.05, 0.05, 0, y, tr(y) + 0.32, P.dstone);
      s.surf(null);
      s.surf('metal');
      for (let y = 4; y < 28; y += 6) s.box(0.6, 0.08, 0.36, 0, y, tr(y) + 0.14, P.dstone);
      s.surf(null);
      s.surf('metal');
      for (let y = 12; y < 28; y += 5) s.add(new Geo().torus(0.42, 0.03, 0, 0, 0, P.dstone, Math.PI / 2, 0, Math.PI, 7).build(), [1, 1, 1], 0, y, tr(y) + 0.32);
      s.surf(null);
      for (const [x, z] of [
        [-0.3, 0.61],
        [0.3, 0.61],
        [0, 0.74],
      ]) {
        s.surf('metal');
        rod(s, P.dstone, [x, 12, tr(12) + z], [x, 27.6, tr(27.6) + z], 0.05);
        s.surf(null);
      }
      s.cyl(1.0, 1.0, 0.25, 0, 14.5, 0, P.navy, 8); // (a flange where the tube's two lengths are bolted)
      s.beam(11, 0.8, 0.8, 0, 30, 0, P.steel);
      for (const k of [-1, 1]) {
        rod(s, P.steel, [k * 0.6, 26.4, 0], [k * 4.2, 29.7, 0], 0.3);
        // (the sheave trains are their own prop, `liftsheave`, hung on a pin at each end of the arm and tilted to the cable: on
        //  this mountain the cable leaves some towers at forty-five degrees, and a level train had the cable and the cars'
        //  grips running through the ends of it. Here: the pin's lugs, either side of where the rocker hangs)
        for (const dx of [-0.3, 0.3]) s.box(0.1, 0.66, 0.5, k * 5 + dx, 30.4, 0, P.navy);
        s.surf('metal');
        s.box(0.08, 1, 0.08, k * 3.2, 28.9, 0.75, P.dstone);
        s.surf(null);
        s.surf('metal');
        s.box(0.08, 1, 0.08, k * 3.2, 28.9, -0.75, P.dstone);
        s.surf(null);
      }
      s.surf('metal');
      s.box(7, 0.12, 1.6, 0, 28.8, 0, P.dstone);
      s.surf(null);
      s.surf('metal');
      for (const z of [-0.75, 0.75]) s.box(6.6, 0.07, 0.07, 0, 29.85, z, P.dstone);
      s.surf(null);
      s.surf('snow')
        .add(new CylinderGeometry(0.42, 0.42, 10.4, 7, 1), P.snow, 0, 30.42, 0, 0, 0, Math.PI / 2, 0.5, 1, 1, P.shade)
        .surf(null); // (the snow lying along the arm: a rounded ridge on it, not a slab over it)
      s.surf('metal');
      s.box(0.12, 1.2, 0.12, 0, 30.4, 0, P.dstone);
      s.surf(null);
      g.ball(0.4, 0, 31.8, 0, G.red, 1, 1, 1, 5);
    },
    {
      cast: true,
      // (from a hundred and fifty metres: the foot, the tube, the arm and its braces, the two sheave trains, the gangway)
      far: (s) => {
        s.surf('concrete');
        s.box(2.6, 0.8, 2.6, 0, 0, 0, P.stone);
        s.surf(null);
        s.add(new CylinderGeometry(0.6, 1.1, 29.4, 5, 1, true), P.steel, 0, 15.3, 0);
        s.beam(11, 0.8, 0.8, 0, 30, 0, P.steel);
        for (const k of [-1, 1]) rod(s, P.steel, [k * 0.6, 26.4, 0], [k * 4.2, 29.7, 0], 0.3);
        s.surf('metal');
        s.box(7, 0.12, 1.6, 0, 28.8, 0, P.dstone);
        s.surf(null);
      },
    },
  );
  // THE LIFT WORKS NOW. (The motion audit of 12 December: the cars went through the arms of the towers, a third of each car
  // inside the steel, hung by a rod that went five metres UP from the roof to a cable that was not drawn.) The cable is
  // drawn, tower to tower, lying on top of the sheaves each side (`liftcable`, one unit long). A car hangs from it by a
  // grip and a hanger that goes OUT round the end of the tower's arm and the sheave train, down, and back in under the
  // cable, so that the car rides under its own grip and passes the tower outside and below everything on it.
  // Origin: the cable. +x: away from the tower.
  // THE CABLE ITSELF. (It was a square bar 9 cm across, dead straight from tower to tower.) A wire rope 10 cm thick (the iron
  // grain of its surface for its strands), and it SAGS between its towers as a rope that carries cars does: LIFT_SAG metres at
  // the middle of the span, square to the line from tower to tower. One unit long along z (stretched to the span); the sag is
  // in metres, in y, and is scaled with y where a span must sag less. The cars ride the same curve (skyLife).
  def('liftcable', (s) => {
    const rope = new CylinderGeometry(0.05, 0.05, 1, 8, 16, true);
    rope.rotateX(Math.PI / 2);
    const p = rope.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      p.setY(i, p.getY(i) - 0.05 - LIFT_SAG * (1 - 4 * z * z)); // (its top on the line)
    }
    rope.computeVertexNormals();
    s.surf('iron').add(rope, P.cable).surf(null);
  });
  // A SHEAVE TRAIN: the rocker a lift's cable runs over at each end of a tower's arm. Origin: the pin it swings on (the top of
  // the arm's end); +z along the cable, tilted with it where it is put. A beam with a side plate each side of the wheels, four
  // sheaves with their rubber liners, the axle bosses, the pin through the lugs, and a guard at each end that keeps the cable on.
  // The tops of the sheaves are 0.85 over the pin, where the cable is.
  def(
    'liftsheave',
    (s) => {
      s.surf('metal');
      s.box(0.3, 0.22, 3.5, 0, 0.0, 0, P.navy); // the beam
      for (const x of [-0.17, 0.17]) s.box(0.05, 0.5, 3.3, x, 0.18, 0, P.navy); // (its side plates)
      s.cyl(0.13, 0.13, 0.62, 0, 0.05, 0, P.steel, 7, 0, Math.PI / 2); // (the pin, across)
      s.cyl(0.2, 0.2, 0.06, 0, 0.05, 0.31, P.steel, 6, Math.PI / 2); // (its nut)
      for (let i = 0; i < 4; i++) {
        const z = -1.3 + i * 0.867;
        s.add(new CylinderGeometry(0.4, 0.4, 0.24, 10), P.red, 0, 0.4, z, 0, 0, Math.PI / 2); // a sheave
        s.surf('paint')
          .add(new CylinderGeometry(0.45, 0.45, 0.14, 10, 1), P.black, 0, 0.4, z, 0, 0, Math.PI / 2)
          .surf('metal'); // (its liner: closed, the rim of it standing out of the sheave could be seen into)
        s.add(new CylinderGeometry(0.1, 0.1, 0.46, 6), P.steel, 0, 0.4, z, 0, 0, Math.PI / 2); // (the axle through the plates)
      }
      for (const z of [-1.72, 1.72]) s.add(new BoxGeometry(0.42, 0.08, 0.36), P.steel, 0, 0.92, z, 0, 0, 0); // (the guards over the cable at its ends)
      for (const z of [-1.72, 1.72]) for (const x of [-0.19, 0.19]) s.box(0.04, 0.64, 0.12, x, 0.3, z, P.steel);
      s.surf(null);
    },
    {},
  );
  // THE BULL WHEEL on each end tower, that the cable turns round: a post up from the arm, the hub with its bearing housing, eight
  // spokes, a rim with the groove the cable lies in (its top 1.3 over the arm, where the cable is), and the tower's lamp moved
  // up onto the hub. Origin: the top of the arm's middle.
  def(
    'liftwheel',
    (s, g) => {
      s.surf('metal');
      s.cyl(0.4, 0.45, 0.9, 0, 0, 0, P.navy, 8);
      s.cyl(0.75, 0.75, 0.7, 0, 0.9, 0, P.steel, 10);
      s.cyl(0.5, 0.6, 0.3, 0, 1.6, 0, P.navy, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832;
        rod(s, P.red, [Math.cos(a) * 0.7, 1.2, Math.sin(a) * 0.7], [Math.cos(a) * 4.75, 1.05, Math.sin(a) * 4.75], 0.2);
      }
      // (the rim sits low enough that the cars' grips, whose jaws lie over the cable, pass round over it: its top 1.25; the cable in its groove 5 out, where the cars run round)
      s.add(new Geo().torus(4.9, 0.2, 0, 0, 0, P.red, Math.PI / 2, 0, 6.283, 24).build(), [1, 1, 1], 0, 1.05, 0);
      s.add(new Geo().torus(4.72, 0.08, 0, 0, 0, P.steel, Math.PI / 2, 0, 6.283, 20).build(), [1, 1, 1], 0, 0.92, 0);
      s.surf('iron');
      s.add(new Geo().torus(5.0, 0.06, 0, 0, 0, P.black, Math.PI / 2, 0, 6.283, 24).build(), [1, 1, 1], 0, 1.27, 0); // (the cable in the groove)
      s.surf(null);
      s.box(0.12, 0.5, 0.12, 0, 1.9, 0, P.steel);
      g.ball(0.4, 0, 2.7, 0, G.red, 1, 1, 1, 5);
    },
    { cast: true },
  );
  // A STATION OF THE LIFT, round each end tower. (The cars went round the bull wheel twenty metres up with nowhere to get on or
  // off: the top tower stood in the snow right behind a chalet.) Origin: the end tower's foot; the line runs away along -z, the
  // cars come round the wheel on the +z side, their doors outward. A platform at the cars' floor (the keel is 20.4 over the foot)
  // all round the outside of the cars' path: a half ring round the far side of the wheel and a straight deck along each side of
  // the line, on a ring girder and steel columns braced down to footings; a yellow boarding edge with an amber light strip under
  // its lip; a rail round the outside; a canopy on posts over the deck with snow on it and a warm strip of light under its inner
  // edge; a booth for the attendant with lit windows; and a stair tower down to the snow on the +x side, flights turning at
  // landings, inside a braced frame. (The cars' rocking dies away as they come in: see the mover.)
  const ST = { r0: 7.05, r1: 10.6, top: 20.3, slab: 0.42, z1: -12, roof: 24.3, rr: 11.1 };
  const stationArc = (s, r0, r1, y0, y1, col, seg = 14) =>
    s.add(
      new LatheGeometry(
        [
          [r0, y0],
          [r0, y1],
          [r1, y1],
          [r1, y0],
          [r0, y0],
        ].map(([a, b]) => new Vector2(a, b)),
        seg,
        -Math.PI / 2,
        Math.PI,
      ),
      col,
    );
  // (in two props: `liftstation`, the deck, canopy and booth, which cast shadows; `liftframe`, the columns, the bracing, the rails
  //  and the stair tower, a great many thin members, which do not: their shadows cost more than everything else on the lift)
  function liftStation(s, g, part) {
    const { r0, r1, top, slab, z1, roof, rr } = ST,
      yb = top - slab,
      far = false,
      S0 = s,
      G0 = g,
      sink = new Geo(),
      pick = (p) => (p === part ? [S0, G0] : [sink, sink]);
    [s, g] = pick('deck');
    // the deck: the half ring and the two straight runs (each 5 cm into the ring, so no seam opens at z 0)
    s.surf('metal');
    stationArc(s, r0, r1, yb, top, P.dstone, 10);
    for (const k of [-1, 1]) s.box(r1 - r0, slab, -z1 + 0.05, (k * (r0 + r1)) / 2, yb, z1 / 2 + 0.025, P.dstone);
    // the girders under it: one under each edge, deeper at the outside
    stationArc(s, r1 - 0.45, r1, yb - 0.75, yb, P.navy, 10);
    if (!far) stationArc(s, r0, r0 + 0.3, yb - 0.45, yb, P.navy, 10);
    for (const k of [-1, 1]) {
      s.box(0.45, 0.75, -z1, k * (r1 - 0.225), yb - 0.75, z1 / 2, P.navy);
      if (!far) s.box(0.3, 0.45, -z1, k * (r0 + 0.15), yb - 0.45, z1 / 2, P.navy);
    }
    [s, g] = pick('frame');
    // the columns: round the ring at the girder, and two along each straight run; each on a footing, braced to the next
    const cols = [];
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      cols.push([Math.sin(a) * (r1 - 0.25), Math.cos(a) * (r1 - 0.25)]);
    }
    for (const k of [-1, 1]) for (const z of [-5.5, z1 + 0.4]) cols.push([k * (r1 - 0.25), z]);
    for (const [x, z] of cols) {
      s.cyl(0.26, 0.3, yb - 0.75 + 2.5, x, -2.5, z, P.steel, far ? 6 : 8);
      if (!far) {
        s.cyl(0.42, 0.42, 0.3, x, yb - 1.05, z, P.navy, 8); // (the cap plate under the girder)
        s.cyl(0.4, 0.44, 0.5, x, 0.35, z, P.navy, 8); // (the base flange)
      }
      s.surf('concrete');
      s.box(1.5, 1.6, 1.5, x, -1.2, z, P.stone); // (the footing, most of it in the ground)
      s.surf('metal');
    }
    [s, g] = pick('frame');
    // bracing: an X between each pair of neighbouring columns round the ring, in two tiers, and a ring of struts at mid height
    const ring = cols.slice(0, 5);
    if (!far)
      for (let i = 0; i + 1 < ring.length; i++) {
        const [ax, az] = ring[i],
          [bx, bz] = ring[i + 1];
        for (const [y0, y1] of [
          [1.2, 9.8],
          [10.2, 18.6],
        ]) {
          rod(s, P.navy, [ax, y0, az], [bx, y1, bz], 0.14);
          rod(s, P.navy, [ax, y1, az], [bx, y0, bz], 0.14);
        }
        rod(s, P.steel, [ax, 10, az], [bx, 10, bz], 0.2);
      }
    for (const k of [-1, 1]) {
      const x = k * (r1 - 0.25);
      if (!far)
        for (const [y0, y1] of [
          [1.2, 9.8],
          [10.2, 18.6],
        ]) {
          rod(s, P.navy, [x, y0, -5.5], [x, y1, z1 + 0.4], 0.14);
          rod(s, P.navy, [x, y1, -5.5], [x, y0, z1 + 0.4], 0.14);
        }
      rod(s, P.steel, [x, 10, -5.5], [x, 10, z1 + 0.4], 0.2);
    }
    [s, g] = pick('deck');
    // the boarding edge: a yellow nosing standing 4 cm proud along the inner edge, and under its lip a strip of amber light
    s.surf('paint');
    stationArc(s, r0, r0 + 0.35, top, top + 0.04, P.mustard, 10);
    for (const k of [-1, 1]) s.box(0.35, 0.04, -z1 + 0.05, k * (r0 + 0.175), top, z1 / 2 + 0.025, P.mustard);
    s.surf('metal');
    {
      stationArc(g, r0 - 0.04, r0 + 0.02, top - 0.17, top - 0.07, G.warm, 10);
      for (const k of [-1, 1]) g.add(new BoxGeometry(0.06, 0.1, -z1), G.warm, k * (r0 - 0.01), top - 0.12, z1 / 2);
    }
    [s, g] = pick('frame');
    // the rail round the outside: posts, a top rail and a mid rail, the arcs as part tori; open where the stair lands (+x, z -7.1 .. -5.3)
    const railR = r1 - 0.12;
    s.surf('metal');
    for (const y of [1.05, 0.55]) {
      s.add(new TorusGeometry(railR, y > 1 ? 0.045 : 0.03, 4, far ? 10 : 14, Math.PI), P.steel, 0, top + y, 0, Math.PI / 2, 0, 0);
      s.box(0.09, 0.09, -z1, -railR, top + y - 0.045, z1 / 2, P.steel);
      for (const [za, zb] of [
        [z1, -7.15],
        [-5.25, 0],
      ])
        s.box(0.09, 0.09, zb - za, railR, top + y - 0.045, (za + zb) / 2, P.steel);
    }
    if (!far) {
      for (let i = 0; i <= 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 8;
        s.box(0.07, 1.08, 0.07, Math.sin(a) * railR, top, Math.cos(a) * railR, P.steel);
      }
      for (const k of [-1, 1]) for (const z of [-2.5, -5.2, -7.1, -9.6, z1 + 0.05]) s.box(0.07, 1.08, 0.07, k * railR, top, z, P.steel);
      // (the end of the straight runs, at the line's side: a rail across, so nobody walks off the end)
      for (const k of [-1, 1]) s.box(r1 - r0 - 0.4, 0.09, 0.09, (k * (r0 + r1)) / 2 + k * 0.2, top + 1.0, z1 + 0.05, P.steel);
    }
    [s, g] = pick('deck');
    // the canopy: posts up from the rail line, a roof of panels over the deck, snow on it, a warm strip along its inner edge
    const pr = r1 - 0.35;
    const posts = [];
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      posts.push([Math.sin(a) * pr, Math.cos(a) * pr]);
    }
    for (const k of [-1, 1]) for (const z of [-4.2, -8.0, z1 + 0.3]) posts.push([k * pr, z]);
    for (const [x, z] of posts) s.cyl(0.13, 0.13, roof - top, x, top, z, P.navy, far ? 5 : 7);
    stationArc(s, r0 - 0.05, rr, roof, roof + 0.3, P.navy, 10);
    for (const k of [-1, 1]) s.box(rr - r0 + 0.05, 0.3, -z1 + 0.05, (k * (r0 - 0.05 + rr)) / 2, roof, z1 / 2 + 0.025, P.navy);
    if (!far) {
      // (the roof's ribs, under it, over each post)
      for (const [x, z] of posts.slice(0, 5)) {
        const a = Math.atan2(x, z),
          L = rr - r0;
        s.add(new BoxGeometry(0.16, 0.26, L), P.steel, Math.sin(a) * (r0 + L / 2), roof - 0.13, Math.cos(a) * (r0 + L / 2), 0, a, 0);
      }
      for (const k of [-1, 1]) for (const z of [-4.2, -8.0, z1 + 0.3]) s.box(rr - r0, 0.26, 0.16, (k * (r0 + rr)) / 2, roof - 0.26, z, P.steel);
    }
    s.surf('snow');
    stationArc(s, r0 + 0.1, rr - 0.1, roof + 0.3, roof + 0.52, P.snow, 10);
    for (const k of [-1, 1]) s.box(rr - r0 - 0.2, 0.22, -z1 - 0.15, (k * (r0 + rr)) / 2, roof + 0.3, z1 / 2 + 0.1, P.snow);
    s.surf('metal');
    {
      stationArc(g, r0 + 0.05, r0 + 0.2, roof - 0.06, roof, G.warm, 10);
      for (const k of [-1, 1]) g.add(new BoxGeometry(0.08, 0.06, -z1), G.warm, k * (r0 + 0.12), roof - 0.04, z1 / 2);
    }
    [s, g] = pick('deck');
    // the attendant's booth, on the -x run at the line's end: walls, a roof with snow on it, lit windows in proud frames, a door
    {
      const bx = -(r0 + r1) / 2 - 0.15,
        bz = z1 + 2.1,
        W = 2.6,
        D = 3.2,
        H = 2.5;
      s.surf('plaster');
      s.box(W, H, D, bx, top, bz, P.red);
      s.surf('metal');
      s.box(W + 0.3, 0.18, D + 0.3, bx, top + H, bz, P.navy);
      s.surf('snow');
      s.box(W + 0.1, 0.16, D + 0.1, bx, top + H + 0.18, bz, P.snow);
      s.surf('metal');
      // (windows on the three sides that look at the cars: frames 5 cm proud, the lit glass 3 cm proud inside them)
      for (const [nx, nz, w] of [[1, 0, 2.2]]) {
        const cx = bx + nx * (W / 2),
          cz = bz + nz * (D / 2),
          wx = nz ? w : 0.05,
          wz = nx ? w : 0.05;
        s.box(wx + 0.16 * nz + 0.1 * nx, 0.1, wz + 0.16 * nx + 0.1 * nz, cx + nx * 0.05, top + 1.0, cz + nz * 0.05, P.navy);
        s.box(wx + 0.16 * nz + 0.1 * nx, 0.1, wz + 0.16 * nx + 0.1 * nz, cx + nx * 0.05, top + 2.0, cz + nz * 0.05, P.navy);
        g.add(new BoxGeometry(nz ? w : 0.04, 0.9, nx ? w : 0.04), G.warm, cx + nx * 0.03, top + 1.55, cz + nz * 0.03);
        if (!far) s.add(new BoxGeometry(nz ? 0.08 : 0.1, 0.9, nx ? 0.08 : 0.1), P.navy, cx + nx * 0.05, top + 1.55, cz + nz * 0.05); // (the mullion)
      }
      // (the door, on the end towards the wheel, stood proud of the wall, a lamp over it)
      if (!far) {
        s.box(1.0, 2.1, 0.08, bx - 0.4, top, bz + D / 2 + 0.04, P.navy);
        s.box(0.12, 0.06, 0.06, bx - 0.1, top + 1.0, bz + D / 2 + 0.1, P.steel);
        g.add(new BoxGeometry(0.3, 0.12, 0.12), G.warm, bx - 0.4, top + 2.3, bz + D / 2 + 0.08);
      }
    }
    [s, g] = pick('frame');
    // THE STAIR TOWER: down to the snow on the +x side, x 10.6 .. 14.8, z -12.4 .. -5.3: seven flights of fourteen steps, turning
    // at a landing at each end, in a frame of four corner posts braced on its outer faces
    const X0 = r1,
      X1 = 14.8,
      ZA = -11.05,
      ZB = -7.15,
      ZL0 = -12.45,
      ZL1 = -5.3,
      NF = 7,
      R = top / NF,
      NS = 14,
      xm = (X0 + X1) / 2;
    s.surf('metal');
    for (const [x, z] of [
      [X0 + 0.12, ZL0 + 0.12],
      [X1 - 0.12, ZL0 + 0.12],
      [X0 + 0.12, ZL1 - 0.12],
      [X1 - 0.12, ZL1 - 0.12],
    ]) {
      s.box(0.24, top + 1.1 + 2.5, 0.24, x, -2.5, z, P.navy);
      s.surf('concrete');
      s.box(1.0, 1.4, 1.0, x, -1.1, z, P.stone);
      s.surf('metal');
    }
    s.surf('concrete');
    s.box(X1 - X0 + 1.2, 0.8, 2.6, xm, -0.65, ZL0 + 0.65, P.stone); // (the pad at the foot)
    s.surf('metal');
    for (let i = 0; i < NF; i++) {
      const y0 = i * R,
        up = i % 2 === 0, // (even flights climb +z on the deck side, odd ones come back -z on the outer side)
        xa = up ? X0 + 0.2 : xm + 0.1,
        xb = up ? xm - 0.1 : X1 - 0.2,
        za = up ? ZA : ZB,
        zb = up ? ZB : ZA,
        run = zb - za;
      // the landing it arrives at (the last is the deck's own level and meets the deck at x 10.6)
      const zl = up ? [ZB, ZL1] : [ZL0, ZA];
      s.box(X1 - X0, 0.18, zl[1] - zl[0], xm, y0 + R - 0.18, (zl[0] + zl[1]) / 2, P.dstone);
      if (!far) s.box(X1 - X0, 0.2, 0.12, xm, y0 + R - 0.38, up ? zl[1] - 0.06 : zl[0] + 0.06, P.navy);
      // the stringers, one each side of the flight
      for (const x of [xa + 0.06, xb - 0.06]) rod(s, P.navy, [x, y0 - 0.05, za], [x, y0 + R - 0.15, zb], far ? 0.1 : 0.12);
      // the treads
      if (!far)
        for (let k = 1; k < NS; k++) {
          const t = k / NS;
          s.box(xb - xa - 0.24, 0.05, Math.abs(run) / NS + 0.03, (xa + xb) / 2, y0 + R * t - 0.05, za + run * (t - 0.5 / NS), P.dstone);
        }
      else rod(s, P.dstone, [(xa + xb) / 2, y0 - 0.1, za], [(xa + xb) / 2, y0 + R - 0.2, zb], 0.1);
      // the hand rail on the open side of the flight, on two posts
      if (!far) {
        const xr = up ? xb - 0.06 : xa + 0.06; // (on the side of the well between the flights)
        rod(s, P.steel, [xr, y0 + 1.0, za + run * 0.08], [xr, y0 + R + 0.95, zb], 0.05);
        for (const t of [0.15, 0.85]) s.box(0.05, 0.95, 0.05, xr, y0 + R * t, za + run * t, P.steel);
      }
      // the frame's bracing on its outer face (x 14.8) and its two ends, a storey a flight
      if (!far) {
        rod(s, P.navy, [X1 - 0.12, y0 + 0.2, ZL0 + 0.12], [X1 - 0.12, y0 + R - 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X1 - 0.12, y0 + R - 0.2, ZL0 + 0.12], [X1 - 0.12, y0 + 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X0 + 0.12, y0 + 0.2, ZL0 + 0.12], [X0 + 0.12, y0 + R - 0.2, ZL1 - 0.12], 0.1);
        rod(s, P.navy, [X0 + 0.12, y0 + R - 0.2, ZL0 + 0.12], [X0 + 0.12, y0 + 0.2, ZL1 - 0.12], 0.1);
        for (const z of [ZL0 + 0.12, ZL1 - 0.12])
          rod(s, P.navy, [X0 + 0.12, i % 2 ? y0 + 0.2 : y0 + R - 0.2, z], [X1 - 0.12, i % 2 ? y0 + R - 0.2 : y0 + 0.2, z], 0.1);
      }
    }
    // a guard rail round the top landing's outer sides and a lamp on the stair's corner post
    s.box(0.07, 0.07, ZL1 - ZB, X1 - 0.12, top + 1.0, (ZB + ZL1) / 2, P.steel);
    s.box(X1 - X0, 0.07, 0.07, xm, top + 1.0, ZL1 - 0.12, P.steel);
    s.surf(null);
    [s, g] = pick('deck'); // (the lamp with the other lights, so the frame has no lit part and no draw of its own for one)
    g.box(0.24, 0.3, 0.24, X1 - 0.12, top + 1.4, ZL1 - 0.12, G.warm);
  }
  def('liftstation', (s, g) => liftStation(s, g, 'deck'), { cast: true, lod: false });
  def('liftframe', (s, g) => liftStation(s, g, 'frame'), { lod: false });
  // A CAR OF THE LIFT, in two parts. The GRIP (`gondolagrip`) holds the cable and lies along it, pitched as the cable is (on
  // this mountain a span climbs at forty-five degrees: a grip that stayed level stood off the cable at both ends of its
  // jaw); the CAR (`gondola`) hangs plumb from the grip's pin, as a real one does. skyLife turns the grip with the cable and
  // moves the car so that its hanger's top stays on the pin. Origin of both: the top of the cable. +x: away from the tower.
  def(
    'gondolagrip',
    (s) => {
      s.surf('metal');
      // (it holds the cable from the outside: its body hangs outboard of the sheave train's side plates and guard posts, which
      //  reach 0.21 out, and only its jaw reaches in, over the cable and 1 cm into the rope's top, where nothing on a tower is)
      s.box(0.36, 0.47, 1.1, 0.44, -0.3, 0, P.black); // (the body)
      s.box(0.42, 0.13, 0.62, 0.12, -0.01, 0, P.black); // (the jaw)
      for (const z of [-0.24, 0.24]) s.box(0.08, 0.14, 0.12, -0.1, -0.07, z, P.steel); // (its fingers down over the rope's far side)
      s.box(0.06, 0.2, 0.5, 0.25, 0.0, 0, P.steel); // (the hinge plate)
      s.box(0.42, 0.06, 1.0, 0.44, 0.17, 0, P.mustard); // (the spring housing's cover)
      for (const z of [-0.4, 0.4]) s.add(new CylinderGeometry(0.15, 0.15, 0.14, 8), P.steel, 0.69, 0.06, z, 0, 0, Math.PI / 2); // (the rollers that carry it in a station)
      s.add(new CylinderGeometry(0.11, 0.11, 0.5, 8), P.steel, 0.5, GRIP_PIN, 0, Math.PI / 2, 0, 0); // (the pin the car hangs on)
      s.surf(null);
    },
    { lod: false },
  );
  def(
    'gondola',
    (s, g) => {
      s.surf('metal');
      // the hanger: from the grip's pin out, round the tower's arm, down, and back in over the car's roof
      s.add(new CylinderGeometry(0.16, 0.16, 0.36, 8), P.steel, 0.5, GRIP_PIN, 0, Math.PI / 2, 0, 0); // (its eye round the pin)
      rod(s, P.steel, [0.5, GRIP_PIN, 0], [1.3, -0.7, 0], 0.24);
      rod(s, P.steel, [1.3, -0.6, 0], [1.3, -6.7, 0], 0.22);
      rod(s, P.steel, [1.3, -6.6, 0], [0, -7.4, 0], 0.24);
      s.box(0.5, 0.4, 0.5, 0, -7.75, 0, P.steel);
      // THE CAR. (It was a red box with a lit box in it and a white stripe: a cable car from any ski resort on Earth. This is
      // not Earth.) A lofted pod, as the fleet builds its hulls: turned from one profile, a keel under it, swelling to a belt
      // at the waist and drawing in to a crown; a belt of the lift's gold round the waist, a row of amber ports above it, each
      // between two ribs of the frame; a collar where the hanger takes it, with three radiator fins along the crown; the door
      // on the side away from the line (+x) with its step; a lamp in the keel. (+z along the line, flattened that way.)
      const hull = [
          [-11.3, 0.001],
          [-11.28, 0.55],
          [-11.12, 1.05],
          [-10.75, 1.5],
          [-10.25, 1.74],
          [-9.75, 1.78],
          [-9.0, 1.7],
          [-8.45, 1.42],
          [-8.05, 0.95],
          [-7.88, 0.45],
          [-7.85, 0.001],
        ].map(([y, r]) => new Vector2(r * 0.92, y)),
        SZ = 1.18,
        rAt = (y) => {
          for (let i = 1; i < hull.length; i++)
            if (y <= hull[i].y) return hull[i - 1].x + ((hull[i].x - hull[i - 1].x) * (y - hull[i - 1].y)) / (hull[i].y - hull[i - 1].y);
          return 0;
        };
      s.add(new LatheGeometry(hull, 14), P.red, 0, 0, 0, 0, 0, 0, 1, 1, SZ);
      // the belt: a band standing proud round the waist
      s.add(new CylinderGeometry(rAt(-9.95) + 0.03, rAt(-10.29) + 0.03, 0.34, 14, 1, true), P.mustard, 0, -10.12, 0, 0, 0, 0, 1, 1, SZ);
      s.add(new CylinderGeometry(rAt(-9.92) + 0.045, rAt(-9.92) + 0.045, 0.08, 14), P.navy, 0, -9.92, 0, 0, 0, 0, 1, 1, SZ);
      // the ports: amber glass in a band from -9.7 to -8.9, set in the hull, a rib of the frame between each two
      g.add(new CylinderGeometry(rAt(-8.9) + 0.025, rAt(-9.7) + 0.025, 0.8, 14, 1, true), G.warm, 0, -9.3, 0, 0, 0, 0, 1, 1, SZ);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.2832,
          r0 = rAt(-9.75) + 0.03,
          r1 = rAt(-8.85) + 0.03;
        rod(s, P.navy, [Math.sin(a) * r0, -9.75, Math.cos(a) * r0 * SZ], [Math.sin(a) * r1, -8.85, Math.cos(a) * r1 * SZ], 0.13);
      }
      s.add(new CylinderGeometry(rAt(-8.86) + 0.04, rAt(-8.86) + 0.06, 0.1, 14, 1, true), P.navy, 0, -8.86, 0, 0, 0, 0, 1, 1, SZ);
      // the collar where the hanger takes it, and the radiator fins along the crown
      s.add(new CylinderGeometry(0.42, 0.55, 0.32, 8), P.steel, 0, -7.86, 0);
      s.surf(null);
      s.add(new CylinderGeometry(0.75, 0.75, 0.1, 10), P.snow, 0, -7.96, 0, 0, 0, 0, 1, 1, SZ); // (snow lying on the crown)
      s.surf('metal');
      for (const x of [-0.5, 0, 0.5]) s.box(0.06, 0.32, 1.6 - Math.abs(x) * 0.9, x, -8.18, 0, P.steel);
      // the door, away from the line, and its step
      s.box(0.12, 1.15, 1.1, rAt(-10.3) - 0.02, -10.9, 0, P.navy);
      s.box(0.06, 0.5, 0.08, rAt(-10.3) + 0.06, -10.5, 0.4, P.mustard); // (its handle)
      s.box(0.5, 0.08, 0.9, rAt(-10.95) + 0.1, -11.0, 0, P.steel);
      // the lamp in the keel
      s.add(new CylinderGeometry(0.34, 0.4, 0.1, 8), P.navy, 0, -11.32, 0);
      g.add(new CylinderGeometry(0.22, 0.22, 0.06, 8), G.warm, 0, -11.4, 0);
      s.surf(null);
    },
    {},
  );
  // ── race day ──
  def(
    'lodgestand',
    (s, g) => {
      // A TIMBER GRANDSTAND. (It was eight long boxes in a flight with nothing under them, a back wall, posts, struts that missed
      // the roof, and a slab of snow for the roof.) The rows are built up from the snow, boarded, each with its tread and nosing;
      // two aisles of half steps with a hand rail; cheek walls stepped with the rows, snow lying on their tops; a boarded back
      // wall on posts; a painted parapet along the front. Over it a roof of boards under a thick lying of snow on four timber
      // trusses (a top and a bottom chord laced together, carried on posts behind the back wall with knee braces), purlins
      // across them, a fascia with icicles hanging from it, and a lantern hung under each truss's tip. (Rows: 8, 1.2 high, 2.2
      // deep: the crowd's seats.)
      s.surf('wood');
      for (let i = 0; i < 8; i++) s.box(44, (i + 1) * 1.2, 2.2, 0, 0, -i * 2.2, i % 2 ? P.timber : P.dtimber);
      for (let i = 0; i < 8; i++) {
        const y = (i + 1) * 1.2,
          z = -i * 2.2;
        s.box(44, 0.1, 2.3, 0, y, z + 0.05, P.timber); // the tread
        s.box(44, 0.18, 0.12, 0, y - 0.12, z + 1.14, P.bark); // (its nosing)
        for (const x of [-11, 11]) s.box(1.5, 0.6, 1.1, x, y, z + 0.55, P.dtimber); // (the aisle's half step)
        for (const k of [-1, 1]) {
          s.box(1.2, y + 1.1, 2.2, k * 22.6, 0, z, P.dtimber); // (the cheek wall, stepped)
          s.surf('snow')
            .box(1.4, 0.3, 2.24, k * 22.6, y + 1.1, z, P.snow)
            .surf('wood');
        }
      }
      for (const x of [-11, 11]) {
        rod(s, P.bark, [x + 0.85, 2.255, 1.0], [x + 0.85, 11.19, -15.4], 0.1);
        for (let i = 0; i < 8; i += 2) rod(s, P.bark, [x + 0.85, (i + 1) * 1.2, -i * 2.2 + 0.5], [x + 0.85, 2.53 + i * 1.2, -i * 2.2 + 0.5], 0.08);
      }
      s.box(46.6, 12.4, 1.0, 0, 0, -18.3, P.timber); // the back wall
      s.surf('snow').box(46.8, 0.3, 1.3, 0, 12.4, -18.3, P.snow).surf('wood');
      s.box(44.6, 1.1, 0.35, 0, 0, 1.35, P.red); // the parapet, painted
      s.box(44.8, 0.14, 0.55, 0, 1.1, 1.35, P.dtimber);
      s.surf('snow').box(44.8, 0.14, 0.5, 0, 1.24, 1.35, P.snow).surf('wood');
      // the roof: from y 18.4 at the back (z -19.6) to y 21.4 at the front edge (z 2.6)
      const ry = (z) => 18.4 + ((z + 19.6) / 22.2) * 3,
        slope = Math.atan2(3, 22.2);
      for (const x of [-21.5, -7, 7, 21.5]) {
        s.box(0.9, ry(-19.4) - 0.6, 0.9, x, 0, -19.4, P.bark); // the post
        const top = (z) => ry(z) - 0.35,
          bot = (z) => top(z) - 2.6 * ((2.6 - z) / 22.5) - 0.3;
        rod(s, P.bark, [x, top(-19.4), -19.4], [x, top(2.4), 2.4], 0.4);
        rod(s, P.bark, [x, bot(-19.4), -19.4], [x, bot(2.2), 2.2], 0.34);
        for (let p = 0; p < 5; p++) {
          const z0 = -19.4 + p * 4.36,
            z1 = z0 + 4.36;
          rod(s, P.dtimber, [x, bot(z0), z0], [x, top(z0), z0], 0.22);
          rod(s, P.dtimber, [x, bot(z0), z0], [x, top(z1), z1], 0.2);
        }
        rod(s, P.bark, [x, 9.8, -19.3], [x, bot(-14.8), -14.8], 0.3);
        // the lantern under the tip
        s.surf('iron');
        rod(s, P.black, [x, bot(1.6), 1.6], [x, ry(1.6) - 4.1, 1.6], 0.06);
        s.box(0.95, 0.14, 0.95, x, ry(1.6) - 4.2, 1.6, P.black);
        s.box(0.95, 0.12, 0.95, x, ry(1.6) - 5.4, 1.6, P.black);
        for (const [dx, dz] of [
          [-0.4, -0.4],
          [0.4, -0.4],
          [-0.4, 0.4],
          [0.4, 0.4],
        ])
          s.add(openBox(0.07, 1.1, 0.07, 'XxZz'), P.black, x + dx, ry(1.6) - 5.3 + 0.55, 1.6 + dz); // (ends in its plates: not drawn)
        s.surf('wood');
        g.box(0.66, 0.95, 0.66, x, ry(1.6) - 5.25, 1.6, G.warm);
      }
      for (let p = 0; p < 6; p++) {
        const z = -19.1 + p * 4.15;
        s.beam(46, 0.26, 0.3, 0, ry(z) - 0.21, z, P.dtimber); // (the purlins)
      }
      s.add(new BoxGeometry(46.6, 0.16, 22.8), P.dtimber, 0, ry(-8.5), -8.5, -slope, 0, 0); // the boards
      s.add(new BoxGeometry(46.8, 0.7, 0.24), P.timber, 0, ry(2.7) - 0.2, 2.7, -slope, 0, 0); // (the fascia)
      s.surf('snow');
      s.add(new BoxGeometry(46.2, 0.8, 22.4), P.snow, 0, ry(-8.5) + 0.48, -8.5, -slope, 0, 0, 1, 1, 1, P.shade); // the snow on it
      s.surf(null);
      for (let i = 0; i < 15; i++) {
        const x = -21 + i * 3.0 + (i % 2) * 0.6,
          l = 0.6 + ((i * 7) % 4) * 0.35;
        s.add(new ConeGeometry(0.12, l, 4), P.ice, x, ry(2.7) - 0.55 - l / 2, 2.78, Math.PI, 0, 0);
      }
      // THE DECK IT STANDS ON, AND THE WAY IN. (The owner, of the start line: the stands sat below the road, and the front rows
      // could not see the race. Each now stands on its own timber podium, `lodgebase`, from the snow up, so that the front row is
      // level with the road.) A boarded deck 0.5 deep under the whole stand, standing out past the podium on every side, with a
      // painted fascia and snow along its edge, a lantern hung from its underside in every bay of the front, and two doors in
      // the back wall, each with a lamp over it.
      s.surf('wood');
      s.box(49.2, 0.5, 24.4, 0, -0.5, -9.4, P.dtimber);
      s.box(49.4, 0.32, 0.12, 0, -0.42, 2.86, P.red);
      for (const k of [-1, 1]) s.box(0.12, 0.32, 24.4, k * 24.66, -0.42, -9.4, P.red);
      s.surf('snow').box(49.0, 0.12, 0.7, 0, 0, 2.45, P.snow).surf('wood');
      s.surf('iron');
      for (const x of [-19.1, -11.45, -3.8, 3.8, 11.45, 19.1]) {
        s.box(0.06, 0.4, 0.06, x, -0.88, 2.3, P.black); // (the hanger)
        s.box(0.46, 0.07, 0.46, x, -0.95, 2.3, P.black);
        s.box(0.46, 0.07, 0.46, x, -1.5, 2.3, P.black);
        for (const [dx, dz] of [
          [-0.2, -0.2],
          [0.2, -0.2],
          [-0.2, 0.2],
          [0.2, 0.2],
        ])
          s.add(openBox(0.045, 0.52, 0.045, 'XxZz'), P.black, x + dx, -1.46 + 0.26, 2.3 + dz);
        g.box(0.3, 0.48, 0.3, x, -1.44, 2.3, G.warm);
      }
      for (const x of [-14.25, 14.25]) {
        s.surf('wood');
        s.box(2.6, 3.0, 0.16, x, 0, -18.86, P.bark); // (the frame)
        s.box(2.1, 2.7, 0.12, x, 0, -18.95, P.red); // (the door, painted)
        for (const y of [0.6, 1.5, 2.3]) s.box(2.14, 0.12, 0.05, x, y, -19.03, P.dtimber); // (its ledges)
        s.surf('iron');
        s.box(0.12, 0.12, 0.6, x, 3.62, -19.06, P.black); // (the lamp's bracket)
        s.box(0.44, 0.07, 0.44, x, 3.62, -19.3, P.black);
        s.box(0.44, 0.07, 0.44, x, 3.1, -19.3, P.black);
        for (const [dx, dz] of [
          [-0.19, -0.19],
          [0.19, -0.19],
          [-0.19, 0.19],
          [0.19, 0.19],
        ])
          s.add(openBox(0.045, 0.52, 0.045, 'XxZz'), P.black, x + dx, 3.14 + 0.26, -19.3 + dz);
        g.box(0.3, 0.46, 0.3, x, 3.16, -19.3, G.warm);
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker' },
  );
  // WHAT A TIMBER GRANDSTAND STANDS ON where the snow lies below the road: a podium one unit tall, drawn as tall as it is from a
  // metre under the snow to the stand's deck (0.5 under its floor). Upright things only, so that it can be stretched: a skirt of
  // boards, battens over its joints, heavy posts at the corners and between the bays, a vent in each bay of the front with the
  // warmth showing through its slats (the space under the stand is the crowd's warming room).
  def(
    'lodgebase',
    (s, g) => {
      s.surf('wood');
      s.box(47.4, 1, 22.4, 0, 0, -9.6, P.dtimber);
      // (round 14: only the faces that can be seen. A batten's back is on the skirt, its top under the deck, its foot in the
      //  snow; a post's top and foot likewise; a vent slat's back is against the warm light. 1440 triangles were 790.)
      for (let x = -22.0; x <= 22.05; x += 2.2) {
        s.add(openBox(0.16, 1, 0.08, 'XxZ'), P.timber, x, 0.5, 1.63);
        s.add(openBox(0.16, 1, 0.08, 'Xxz'), P.timber, x, 0.5, -20.83);
      }
      for (const k of [-1, 1]) for (let z = 0.4; z > -20.6; z -= 2.2) s.add(openBox(0.08, 1, 0.16, (k > 0 ? 'X' : 'x') + 'Zz'), P.timber, k * 23.73, 0.5, z);
      s.surf('wood');
      const post = (x, z) => s.add(openBox(0.7, 1, 0.7, 'XxZz'), P.bark, x, 0.5, z);
      for (const x of [-23.4, -15.3, -7.6, 0, 7.6, 15.3, 23.4]) post(x, 1.6);
      for (const k of [-1, 1]) for (const z of [-6.4, -13.4, -20.6]) post(k * 23.4, z);
      for (const x of [-7, 7]) post(x, -20.6);
      for (const x of [-19.1, -11.45, -3.8, 3.8, 11.45, 19.1]) {
        g.add(openBox(1.4, 0.4, 0.05, 'XxYyZ'), G.warm, x, 0.55, 1.7);
        for (let k = 0; k < 6; k++) s.add(openBox(0.09, 0.42, 0.06, 'XxZ'), P.bark, x - 0.6 + k * 0.24, 0.55, 1.74);
      }
      s.surf(null);
    },
    { cast: true, glowAnim: 'flicker', lod: false },
  );
  // THE STAIR UP TO IT: sixteen timber steps against its back, 3.2 m from the snow to the deck's top, climbing towards -x, drawn
  // as tall as the podium is. Each step a box from the ground (a timber crib, boarded), a stringer stepped with them each side,
  // a rail over each on posts, snow lying on the steps' ends.
  def(
    'lodgestair',
    (s) => {
      s.surf('wood');
      for (let i = 0; i < 16; i++) {
        const x = 6.2 - i * 0.4;
        s.box(0.4, (i + 1) * 0.2, 1.8, x, 0, 0, i % 2 ? P.timber : P.dtimber);
        if (i % 2) for (const k of [-1, 1]) s.box(0.8, (i + 1) * 0.2 + 0.29, 0.22, x + 0.2, -0.04, k * 1.0, P.bark); // (the stringer, stepped two treads at a time; its foot 4 cm deeper than the treads', so their undersides are not one plane)
      }
      for (const k of [-1, 1]) {
        rod(s, P.bark, [6.4, 1.2, k * 1.0], [0.0, 4.4, k * 1.0], 0.1);
        for (let i = 1; i < 16; i += 5) rod(s, P.bark, [6.2 - i * 0.4, (i + 1) * 0.2 + 0.25, k * 1.0], [6.2 - i * 0.4, (i + 1) * 0.2 + 0.95, k * 1.0], 0.09);
      }
      s.surf(null);
    },
    { lod: false },
  );
  def(
    'sledstand',
    (s, g) => {
      // A SPECTATOR SLEIGH ON A TIMBER TRESTLE. (It hung "under two weather balloons", seven metres over the snow, still. The
      // review of 11 December: nothing stands on nothing, and the owner had already said no balloons. `sledtrestle` is put
      // under every one, down to the snow or the ice: see _stand below.) The deck on its two runners, four steps of seats,
      // a striped awning over the back rows with snow lying on it, a lantern on a post at each front corner.
      // (a painted timber sleigh: its red and its white are paint on boards; its lamps are iron)
      s.surf('wood');
      s.box(30, 1.2, 12, 0, -1.2, 0, P.dtimber);
      for (const z of [-5, 5]) {
        s.box(34, 0.6, 0.8, 0, -3, z, P.red);
        s.add(new Geo().torus(2, 0.35, 0, 0, 0, P.red, 0, Math.PI / 2, Math.PI, 8).build(), [1, 1, 1], 17, -1, z, 0, 0, Math.PI / 2);
        for (const x of [-11, 0, 11]) s.box(0.5, 1.4, 0.5, x, -2.5, z, P.dtimber);
      }
      for (let i = 0; i < 4; i++) {
        s.box(28, (i + 1) * 1.1, 2, 0, 0, -1 - i * 2, i % 2 ? P.red : P.snow); // (each step built up from the deck: they stood on air)
        s.box(28, 0.1, 0.24, 0, (i + 1) * 1.1, -0.12 - i * 2, P.dtimber);
      }
      s.surf(null);
      for (const x of [-14.6, 14.6]) {
        s.box(0.3, 9.6, 0.3, x, 0, -7.6, P.dtimber);
        s.box(0.3, 8.2, 0.3, x, 0, -1.6, P.dtimber);
        s.box(0.35, 5.6, 0.35, x, 0, 5.2, P.dtimber);
        s.surf('metal').box(1.1, 0.2, 1.1, x, 6.6, 5.2, P.red).surf(null);
        s.box(0.95, 0.12, 0.95, x, 5.5, 5.2, P.dtimber);
        for (const [dx, dz] of [
          [-0.42, -0.42],
          [0.42, -0.42],
          [-0.42, 0.42],
          [0.42, 0.42],
        ])
          s.box(0.1, 1.0, 0.1, x + dx, 5.62, 5.2 + dz, P.dtimber);
        s.cyl(0.08, 0.12, 0.35, x, 6.8, 5.2, P.dtimber, 5);
        g.box(0.62, 0.9, 0.62, x, 5.66, 5.2, G.warm);
      }
      s.surf('cloth');
      for (let i = 0; i < 6; i++) s.add(new BoxGeometry(5, 0.16, 6.4), i % 2 ? P.snow : P.red, -12.5 + i * 5, 8.9, -4.6, 0.23, 0, 0); // (falling to the front: it was tilted the wrong way, off its posts)
      s.surf(null);
      s.add(new BoxGeometry(30.4, 0.3, 3.6), P.snow, 0, 9.4, -6.1, 0.23, 0, 0);
      s.box(30, 0.3, 0.3, 0, 7.95, -1.6, P.dtimber); // (the beam the awning's front edge rests on)
      s.box(30, 0.3, 0.3, 0, 9.35, -7.6, P.dtimber);
      g.box(30.2, 0.25, 0.25, 0, -0.1, 6, G.aurora);
    },
    { cast: true },
  );
  // WHAT A SLEIGH STAND STANDS ON: a timber trestle in four kinds of part, as the road's piers are (it was one frame one unit tall,
  // drawn as tall as it had to be, its girts and braces stretched with it: at fifteen metres a girt was a beam the depth of a
  // man and every brace was skewed). `sledtrestle`: the six posts, one unit tall and drawn to height (nothing in it lies flat).
  // `sledlift`: one lift of the frame, 4.5 m, drawn between 0.75 and 1.25 times that so that a whole number of lifts fills the
  // height: girts round its top, an X of braces in each bay of the long sides and across each end. `sledfoot`: the mudsills on
  // the snow, the cross sills, an iron shoe bolted round each post's foot, snow drifted against the sills. `sledhead`: the cap
  // beams under the sleigh's runners, the cross beams under them, a knee brace from each post up to its cap, iron straps.
  const SLED = { x: [-12, 0, 12], z: [-5, 5], post: 0.7 };
  def(
    'sledtrestle',
    (s) => {
      s.surf('wood');
      for (const x of SLED.x) for (const z of SLED.z) s.box(SLED.post, 1, SLED.post, x, 0, z, P.dtimber);
      s.surf(null);
    },
    { cast: true, lod: false },
  );
  def(
    'sledlift',
    (s) => {
      s.surf('wood');
      const L = 4.5,
        o = SLED.post / 2;
      for (const z of SLED.z) {
        const k = Math.sign(z);
        s.box(24.9, 0.32, 0.26, 0, L - 0.32, z + k * (o + 0.13), P.timber); // (the girt)
        for (const [x0, x1] of [
          [-12, 0],
          [0, 12],
        ]) {
          // (the two braces of an X in one plane, halved into each other where they cross, their ends on the posts' faces)
          rod(s, P.timber, [x0, 0.2, z + k * (o + 0.11)], [x1, L - 0.35, z + k * (o + 0.11)], 0.22);
          rod(s, P.bark, [x0, L - 0.35, z + k * (o + 0.12)], [x1, 0.2, z + k * (o + 0.12)], 0.22);
        }
      }
      for (const x of [-12, 12]) {
        const k = Math.sign(x);
        s.box(0.26, 0.32, 10.9, x + k * (o + 0.13), L - 0.32, 0, P.timber);
        rod(s, P.timber, [x + k * (o + 0.11), 0.2, -5], [x + k * (o + 0.11), L - 0.35, 5], 0.22);
        rod(s, P.bark, [x + k * (o + 0.12), L - 0.35, -5], [x + k * (o + 0.12), 0.2, 5], 0.22);
      }
      // (the posts themselves, this lift's length of them: a lift's posts and the next one's meet end to end, so the trestle
      //  needs no posts of its own, one draw fewer and the same timber)
      for (const x of SLED.x) for (const z of SLED.z) s.box(SLED.post, L, SLED.post, x, 0, z, P.dtimber);
      s.surf(null);
    },
    { cast: true, lod: false },
  );
  def(
    'sledfoot',
    (s) => {
      s.surf('wood');
      for (const x of SLED.x) for (const z of SLED.z) s.box(SLED.post, 1.7, SLED.post, x, -1.2, z, P.dtimber); // (the posts' feet, to the first lift)
      for (const z of SLED.z) s.box(26.4, 0.5, 1.0, 0, -0.3, z, P.bark); // (the mudsills)
      for (const x of SLED.x) s.box(1.0, 0.45, 12.0, x, -0.35, 0, P.dtimber); // (the cross sills, under them)
      s.surf('iron');
      for (const x of SLED.x)
        for (const z of SLED.z) {
          s.box(1.0, 0.7, 1.0, x, 0.2, z, P.black); // (the shoe)
          for (const [dx, dz] of [
            [-0.53, 0],
            [0.53, 0],
            [0, -0.53],
            [0, 0.53],
          ])
            s.box(dx ? 0.08 : 0.18, 0.18, dz ? 0.08 : 0.18, x + dx, 0.45, z + dz, P.steel); // (its bolts)
        }
      s.surf(null);
      // (the snow drifted against the sills, on the windward side)
      for (const z of SLED.z)
        for (const x of [-6, 6])
          s.add(new Geo().rock(1, 0, 0, 0, P.snow, 1, 1, 1, x + z, 0, 0.2).build(), [1, 1, 1], x, 0.05, z - 0.9, 0, 0, 0, 5.2, 0.55, 0.9);
    },
    { cast: true, lod: false },
  );
  def(
    'sledhead',
    (s) => {
      s.surf('wood');
      for (const x of SLED.x) for (const z of SLED.z) s.box(SLED.post, 1.0, SLED.post, x, -1.5, z, P.dtimber); // (the posts' heads, from the last lift up)
      for (const z of SLED.z) s.box(25.8, 0.5, 0.9, 0, -0.5, z, P.dtimber); // (the cap beams, the runners on them)
      for (const x of SLED.x) s.box(0.8, 0.45, 11.4, x, -0.95, 0, P.timber); // (the cross beams)
      for (const x of SLED.x)
        for (const z of SLED.z) for (const d of x === 0 ? [-1, 1] : [-Math.sign(x)]) rod(s, P.bark, [x + d * 0.3, -2.6, z], [x + d * 2.0, -0.5, z], 0.26); // (the knee braces)
      s.surf('iron');
      for (const x of SLED.x) for (const z of SLED.z) s.box(SLED.post + 0.1, 0.12, 1.0, x, -0.62, z, P.black); // (the straps over the caps)
      s.surf(null);
    },
    { cast: true, lod: false },
  );
  // What the foot of an ice arch stands on where the road is in the air: a column of ice from the lake up to it, one unit
  // tall and drawn as tall as that is, with shorter ones frozen to its sides.
  // What the foot of an ice arch stands on where the road is in the air: a column of lake ice from the ice up to it, one unit
  // tall and drawn as tall as that is (so what lies flat in it is thin). (It was one open six-sided pipe, seen into from above,
  // and four stubs.) The column itself, closed at its head; three lesser columns frozen to its sides, each its own height, each
  // with the snow lying on its head; ribs of clearer ice down its faces where the meltwater ran and froze; and at its foot the
  // skirt of ice it froze out of, spread on the lake.
  def(
    'icepier',
    (s) => {
      s.add(new CylinderGeometry(3.4, 5.6, 1, 6, 1, true), P.ice, 0, 0.5, 0, 0, 0.3, 0, 1, 1, 1, P.deep);
      s.add(new CylinderGeometry(3.4, 3.4, 0.004, 6, 1), P.snow, 0, 1.0, 0, 0, 0.3, 0); // (its head, under the snow the arch's foot stands in)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.6,
          h = [0.58, 0.36, 0.82][i],
          rr = [1.9, 1.5, 2.2][i],
          d = 4.6 - h * 1.2;
        s.add(new CylinderGeometry(rr * 0.8, rr, h, 6, 1, true), i % 2 ? P.ice : P.deep, Math.cos(a) * d, h / 2, Math.sin(a) * d, 0, a, 0, 1, 1, 1, P.ice);
        s.add(new CylinderGeometry(rr * 0.8 + 0.12, rr * 0.8 + 0.12, 0.005, 6, 1), P.snow, Math.cos(a) * d, h + 0.0025, Math.sin(a) * d, 0, a, 0);
      }
      // the ribs, on the faces of the column between the lesser ones
      // (each a bar laid on the sloping face from foot to head, built where it lies, not leant: the column is stretched where
      //  it is put, and a leant bar would be skewed by that)
      for (let i = 0; i < 6; i++) {
        const a = 0.3 + (i + 0.5) * 1.0472,
          ca = Math.cos(a),
          sa = Math.sin(a),
          y0 = 0.06 + (i % 3) * 0.05,
          y1 = 0.9 - (i % 2) * 0.12,
          ap = (y) => (5.6 - 2.2 * y) * 0.866,
          b = new BoxGeometry(0.7 - (i % 2) * 0.2, 1, 0.36),
          q = b.attributes.position;
        for (let v = 0; v < q.count; v++) {
          const t = q.getY(v) + 0.5,
            y = y0 + (y1 - y0) * t,
            rr = ap(y) + 0.1 + q.getZ(v) * (1 - t * 0.5),
            w = q.getX(v) * (1 - t * 0.4);
          q.setXYZ(v, sa * rr + ca * w, y, ca * rr - sa * w);
        }
        b.computeVertexNormals();
        s.add(b, P.ice);
      }
      // the skirt it froze out of
      s.add(new CylinderGeometry(5.7, 7.6, 0.012, 9, 1), P.ice, 0, 0.006, 0, 0, 0.1, 0, 1, 1, 1, P.snow);
    },
    { cast: true, mat: 'ice', lod: false },
  );
  def(
    'gantry',
    (s, g) => {
      // THE GATE OF THE START. (It was two leaning square posts on blocks, a box across them with lit squares and a slab of snow
      // on it, and cones of light for icicles.) Each side an A-frame of two logs splayed on a stone footing with the snow heaped
      // round it, a cross brace between them and a knee brace up to the girder; the girder two timber beams with the board of
      // lights between them, the snow lying thick and rounded along its top and falling off its ends; icicles of real ice hanging
      // from its lower beam; a lantern on a bracket at each leg. (Drawn as wide as the road: x and y scale together.)
      const logp = (col, a, b, r0, r1 = r0) => {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dz = b[2] - a[2],
          L = Math.hypot(dx, dy, dz);
        s.add(
          new CylinderGeometry(r1, r0, L, 7, 1, true),
          col,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          (a[2] + b[2]) / 2,
          Math.atan2(dz, dy),
          0,
          -Math.asin(dx / L),
        );
      };
      for (const k of [-1, 1]) {
        s.surf('masonry');
        s.box(4.6, 3.4, 4.6, k * 12.5, -2.0, 0, P.stone);
        s.surf(null);
        s.rock(2.2, k * 12.5, 1.1, 0, P.snow, 1.35, 0.42, 1.35, 5 + k, 0, 0.3, P.shade);
        s.surf('wood');
        for (const z of [-1, 1]) logp(P.bark, [k * 12.6, 1.2, z * 1.55], [k * 12.3, 11.2, z * 0.55], 0.78, 0.66);
        rod(s, P.dtimber, [k * 12.55, 2.6, -1.4], [k * 12.35, 9.0, 0.8], 0.3);
        rod(s, P.dtimber, [k * 12.63, 2.6, 1.4], [k * 12.43, 9.0, -0.8], 0.3); // (a hand's breadth out from the other: where they cross, their faces were one plane)
        for (const z of [-0.55, 0.55]) rod(s, P.dtimber, [k * 12.3, 7.2, z], [k * 8.6, 10.7, z], 0.34);
        s.surf(null);
        // the lantern on its bracket, on the face of the legs that looks down the road
        s.surf('iron');
        rod(s, P.black, [k * 12.3, 8.6, 0.9], [k * 12.3, 8.6, 2.0], 0.1);
        s.box(0.7, 0.12, 0.7, k * 12.3, 7.4, 2.1, P.black);
        s.add(new ConeGeometry(0.55, 0.4, 4), P.black, k * 12.3, 8.6, 2.1, 0, Math.PI / 4, 0);
        for (const [dx, dz] of [
          [-0.28, -0.28],
          [0.28, -0.28],
          [-0.28, 0.28],
          [0.28, 0.28],
        ])
          s.box(0.05, 0.9, 0.05, k * 12.3 + dx, 7.5, 2.1 + dz, P.black);
        s.surf(null);
        g.box(0.44, 0.85, 0.44, k * 12.3, 7.5, 2.1, G.warm);
      }
      // the girder: lower beam, the board, upper beam, the snow on it
      s.surf('wood');
      s.box(27.6, 0.8, 1.5, 0, 10.6, 0, P.dtimber);
      s.box(26.4, 3.0, 0.5, 0, 11.4, 0, P.bark);
      s.box(27.6, 0.8, 1.5, 0, 14.4, 0, P.dtimber);
      for (const x of [-13.4, 13.4]) s.box(0.5, 4.6, 1.6, x, 10.6, 0, P.dtimber); // (the end posts of the board)
      s.surf('snow');
      s.box(28.4, 0.6, 2.2, 0, 15.2, 0, P.snow);
      for (const z of [-1.05, 1.05]) s.add(new CylinderGeometry(0.42, 0.42, 28.4, 7, 1), P.snow, 0, 15.55, z, 0, 0, Math.PI / 2, 1, 1, 1);
      for (const x of [-14.6, 14.6]) s.rock(0.9, x, 15.0, 0, P.snow, 0.8, 1.0, 1.5, 3 + x, 0, 0.3, P.shade); // (falling off its ends)
      s.surf(null);
      for (const z of [-0.8, 0.8])
        for (let i = 0; i < 10; i++) {
          const l = 0.5 + ((i * 7 + (z > 0 ? 3 : 0)) % 5) * 0.32;
          s.add(new ConeGeometry(0.11, l, 4), P.ice, -12.2 + i * 2.7 + (z > 0 ? 1.1 : 0), 10.62 - l / 2, z, Math.PI, 0, 0);
        }
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++)
          if ((i + j) % 2) for (const z of [0.31, -0.31]) g.box(2.0, 1.38, 0.06, -11.5 + i * 2.09, 11.55 + j * 1.45, z, [1.9, 2.0, 2.2]);
    },
    { cast: true },
  );
  // WHAT THE ROAD STANDS ON (round 13, FROST2-H3: "from the jump the landing end reads as a flat grey slab on ONE thin lattice
  // pylon ... it looks like it should fall over"). It was one bent eleven metres wide and under a metre deep under a road twenty-six
  // metres wide: seen along the road a narrow A, seen from the side a single pole. Now a BENT THAT COULD CARRY THE DECK: two braced
  // steel towers under the deck's two edges (x = +-10.4), each four battered legs on a concrete footing set into the ice, braced in
  // three lifts on all four faces with girts at each lift, a strut between the towers at half height, knee braces from the inner
  // legs up under the cross girder; and the cross girder itself (`trestlehead`, not stretched, put on top by `_pylonsSteps`): a
  // plate girder the full width of the deck, flanges, stiffeners, bearings under the deck. The tower is one unit tall, drawn as
  // tall as the road is high, so its members are `strut` and `tie` (they keep their thickness when stretched) and everything
  // flat in it is thin in y. `far`: the same towers from the same numbers, legs and the face bracing, no girts or side braces.
  const TX = 10.4,
    LIFT = [0.015, 0.34, 0.67, 0.985];
  const trestle = (s, far) => {
    for (const k of [-1, 1]) {
      const X = k * TX,
        wx = (y) => 1.75 - 0.6 * y, // (half-width across the road at height y: the legs batter in)
        wz = (y) => 1.55 - 0.5 * y; // (half-depth along the road)
      // the footing in the ice and its plinth
      s.surf('concrete');
      s.box(4.8, 0.012, 4.4, X, -0.004, 0, P.dstone);
      s.box(4.0, 0.02, 3.6, X, 0, 0, P.dstone);
      s.surf(null);
      // the four legs (flanged: a dark web strut in a lighter one)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          strut(s, P.navy, [X + i * wx(0.02), 0.02, j * wz(0.02)], [X + i * wx(1), 1, j * wz(1)], 0.46, 0.46);
          if (!far) strut(s, P.steel, [X + i * wx(0.02), 0.02, j * wz(0.02)], [X + i * wx(1), 1, j * wz(1)], 0.6, 0.18);
        }
      for (let l = 0; l < 3; l++) {
        const y0 = LIFT[l],
          y1 = LIFT[l + 1],
          f = l % 2 ? 1 : -1;
        // the faces across the road (seen from the road): one diagonal a lift, turning each lift
        for (const j of [-1, 1]) tie(s, P.steel, [X - f * wx(y0), y0, j * wz(y0)], [X + f * wx(y1), y1, j * wz(y1)], 0.008, 0.2);
        if (far) continue;
        // the faces along the road
        for (const i of [-1, 1]) strut(s, P.steel, [X + i * wx(y0), y0, -f * wz(y0)], [X + i * wx(y1), y1, f * wz(y1)], 0.2, 0.22);
        // the girts at the head of the lift
        if (l < 2) {
          for (const j of [-1, 1]) tie(s, P.navy, [X - wx(y1), y1, j * wz(y1)], [X + wx(y1), y1, j * wz(y1)], 0.008, 0.24);
          for (const i of [-1, 1]) s.box(0.24, 0.008, 2 * wz(y1), X + i * wx(y1), y1 - 0.004, 0, P.navy);
        }
      }
      // the knee brace from the inner legs up under the girder (it meets the girder's bottom flange a few metres in)
      if (!far) for (const j of [-1, 1]) tie(s, P.navy, [X - k * wx(0.86), 0.86, j * wz(0.86)], [X - k * 4.6, 0.985, j * 0.42], 0.01, 0.22);
    }
    // the strut between the towers at half height, with its pair of ties (the bent's portal)
    tie(s, P.navy, [-TX + 1.45, 0.5, 0], [TX - 1.45, 0.5, 0], 0.012, 0.5);
    if (!far) for (const j of [-0.7, 0.7]) tie(s, P.steel, [-TX + 1.45, 0.5, j], [TX - 1.45, 0.5, j], 0.005, 0.14);
  };
  def('trestle', (s) => trestle(s, false), { cast: true, cell: 400, far: (s) => trestle(s, true) });
  // THE CROSS GIRDER on the two towers (not stretched: placed at the top of each bent). A plate girder 25.6 m long and 2.2 m deep
  // that hangs under the deck: the web, top and bottom flanges, stiffeners in pairs every 2.1 m, the end plates where it is framed
  // into the towers, and four bearings on its top flange under the deck's longitudinal girders.
  const trestleHead = (s, far) => {
    s.surf('metal');
    s.box(25.6, 2.2, 0.14, 0, -2.3, 0, P.navy); // (the web)
    for (const y of [-2.36, -0.22]) s.box(26.0, 0.26, 1.0, 0, y, 0, P.steel); // (bottom and top flanges)
    // (round 16, the review: "the far version changes from an open lattice girder to a solid I-beam": the stiffeners' rhythm along
    //  the web is what reads from afar. The far one keeps every other stiffener, a little wider so the step is the same from there,
    //  and the end plates; held, as they are under its smallest size. Only the bearings go)
    s.held(() => {
      for (let x = -12.6; x <= 12.61; x += far ? 4.2 : 2.1) s.box(far ? 0.18 : 0.12, 1.88, 0.86, x, -2.1, 0, P.steel); // (the stiffeners, through the web)
      for (const x of [-12.9, 12.9]) s.box(0.2, 2.6, 1.3, x, -2.5, 0, P.navy); // (the end plates)
    });
    if (!far) {
      for (const x of [-9, -3, 3, 9]) {
        s.box(1.1, 0.16, 1.1, x, 0.04, 0, P.dstone); // (the bearing's plinth)
        s.box(0.8, 0.12, 0.8, x, 0.2, 0, P.black); // (its pad)
      }
    }
    s.surf(null);
  };
  def('trestlehead', (s) => trestleHead(s, false), { cast: true, cell: 400, far: (s) => trestleHead(s, true) });
  // A TUBE along the points `pts` (radius `rad` at each), `sides` round, closed at both ends; the section carried along
  // without twisting. Faces out (checked).
  const tube = (pts, rad, sides = 8) => {
    const n = pts.length,
      pos = [],
      idx = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      nrm = (a) => {
        const l = Math.hypot(a[0], a[1], a[2]) || 1;
        return [a[0] / l, a[1] / l, a[2] / l];
      },
      crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let N = null;
    for (let i = 0; i < n; i++) {
      const T = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      if (!N) N = nrm(crs([1, 0, 0], T));
      const d = dot(N, T);
      N = nrm([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]);
      const B = crs(T, N);
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * 6.2832,
          c = Math.cos(a) * rad[i],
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
    const c0 = pos.length / 3;
    pos.push(...pts[0], ...pts[n - 1]);
    for (let k = 0; k < sides; k++) {
      idx.push(c0, (k + 1) % sides, k);
      idx.push(c0 + 1, (n - 1) * sides + k, (n - 1) * sides + ((k + 1) % sides));
    }
    const P0 = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]],
      f = crs(sub(P0(idx[1]), P0(idx[0])), sub(P0(idx[2]), P0(idx[0])));
    if (dot(f, sub(P0(idx[0]), pts[0])) < 0)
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
  // A WYRM: something long and pale that lives in the cloud above the summit. (It was fourteen balls in a row with boards
  // standing on them.) One long body that swims in a slow wave, thick behind the head and tapering to the tail, pale as the
  // ice with its belly paler; a row of ice-blue spines down its back, longest over the shoulders; a long head with a ridge
  // over the eyes, a jaw, two horns swept back and the eyes lit with the aurora's green; a fin at the end of its tail. Its
  // wings (`wyrmwing`) are skin stretched between the bones of an arm and three long fingers. (Head at +z.)
  // WHAT HANGS OVER THE AVALANCHE CHUTE: the floodlight gantries, the bents of the avalanche galleries and the spectators'
  // platforms that stand beside the pipe and rise over its lips, where the driver sees them (props/chute.js, FROST-G1).
  def('chutemast', (s, g) => chuteMast(s, g, false), { far: (s) => chuteMast(s, new Geo(), true) });
  // (no shadows: the far cascade of the sun's shadow reaches the chute from the start line, and there they cost draws)
  def('snowshed', (s, g) => snowShed(s, g, false), { far: (s) => snowShed(s, new Geo(), true) });
  def('chutedeck', (s, g) => chuteDeck(s, g, false), { far: (s) => chuteDeck(s, new Geo(), true) });
  def('lipfence', (s, g) => lipFence(s, g, false), { far: (s) => lipFence(s, new Geo(), true), cell: 300 });
  def('wyrm', (s, g) => {
    // (its hide: the GPU review of 13 December saw it as "a flat white cut-out": it was ice and snow and white all over, and from
    //  below, against the sky, nothing on it told one part from another. A slate-blue back fading to frost-grey flanks, a pale
    //  belly in its own shade with dark seams between the plates, a dark head with pale horns, ice spines; wings of dark skin.)
    // (round 12: still "pale against the bright sky and a flat cut-out" from the road: what the road sees is its underside, lit
    //  only by the sky, so the belly and flanks are taken down to slate, the plates' seams darker still, and it is given lines
    //  that draw its form whatever the sky does: a row of pale-lit scales down each flank (the lateral line, as deep-sea things
    //  have), a crest of faint light at the root of every spine, and its eyes.)
    const W = {
      back: 0x101c2c,
      flank: 0x1e2c3a,
      belly: 0x34424f,
      belly2: 0x26323e,
      head: 0x15233a,
      jaw: 0x2c3846,
      limb: 0x1e2c3c,
      limb2: 0x182430,
      horn: 0xdce8f0,
    };
    const N = 24,
      pts = [],
      rad = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1),
        z = 2 - t * 98;
      pts.push([Math.sin(t * 7.5) * 3.2 * t, Math.sin(t * 5.3 + 0.6) * 2.6, z]);
      // (thick behind the head, a swell at the chest where the wings are worked, then tapering; a hint of each segment)
      rad.push(4.4 * (1 - t * 0.93) * (i === 0 ? 0.8 : 1) * (1 + 0.12 * Math.exp(-(((t - 0.13) / 0.06) ** 2))) * (i % 2 ? 0.97 : 1.03));
    }
    s.add(tube(pts, rad, 11), W.flank, 0, 0, 0, 0, 0, 0, 1, 1, 1, W.back);
    // (round 9: "simple shapes: give them the build of living things".) THE BELLY: a row of broad plates down the underside,
    // each overlapping the next like the scutes of a snake, paler than the back: from below, where it is seen from, it reads
    // as a living thing's hide. THE LEGS: two pairs drawn up under it as it flies, each thigh, shin and foot with three claws,
    // the joints showing. THE HEAD: teeth along the jaw, a frill of spines behind it, and two long barbels trailing.
    for (let i = 1; i < N - 3; i++) {
      const [x, y, z] = pts[i],
        r = rad[i];
      s.add(
        new SphereGeometry(r * 0.78, 6, 3, 0, 6.2832, 0, Math.PI / 2),
        i % 2 ? W.belly : W.belly2,
        x,
        y - r * 0.62,
        z - 1.2,
        Math.PI + 0.25,
        0,
        0,
        1,
        0.42,
        1.25,
      );
    }
    for (const [i, s0] of [
      [2, 1],
      [9, 0.8],
    ]) {
      const [x, y, z] = pts[i],
        r = rad[i];
      for (const k of [-1, 1]) {
        const hip = [x + k * r * 0.62, y - r * 0.55, z],
          knee = [x + k * r * 0.95, y - r * 0.95 - 2.2 * s0, z - 2.8 * s0],
          ankle = [x + k * r * 0.8, y - r * 0.9 - 1.6 * s0, z - 6.2 * s0];
        limb(s, W.limb, hip, knee, 1.25 * s0, 0.85 * s0, 6);
        s.ball(0.9 * s0, knee[0], knee[1], knee[2], W.limb2, 1, 1, 1, 6);
        limb(s, W.limb2, knee, ankle, 0.8 * s0, 0.5 * s0, 6);
        s.ball(0.6 * s0, ankle[0], ankle[1], ankle[2], W.limb2, 1.1, 0.7, 1.3, 6);
        for (let c = -1; c <= 1; c++)
          s.add(
            new ConeGeometry(0.22 * s0, 1.6 * s0, 4),
            W.horn,
            ankle[0] + c * 0.45 * s0,
            ankle[1] - 0.15,
            ankle[2] - 1.0 * s0,
            -Math.PI / 2 - 0.35,
            0,
            c * 0.25,
          );
      }
    }
    for (let i = 1; i < N - 2; i++) {
      const [x, y, z] = pts[i],
        r = rad[i],
        L = r * (i < 5 ? 0.9 : 0.6);
      s.add(new ConeGeometry(r * 0.22, L, 4), P.ice, x, y + r * 0.92 + L * 0.35, z - 1.5, -0.55, 0, 0); // (a spine, raked back)
      // the light at the spine's root, and the lit scales of the lateral line either side (set into the hide: their middles a
      // little inside the tube's skin, so only a lens of each shows)
      g.ball(r * 0.13, x, y + r * 0.9, z - 1.2, [0.35, 1.6, 1.9], 1, 0.6, 1.6, 5);
      for (const k of [-1, 1]) g.ball(r * 0.14, x + k * r * 0.92, y - r * 0.08, z - 0.6, [0.4, 1.8, 2.4], 0.55, 1, 1.9, 5);
    }
    // the tail fin
    {
      const [x, y, z] = pts[N - 1];
      s.add(new ConeGeometry(2.2, 7, 4), W.back, x, y, z - 2.5, -Math.PI / 2, 0, 0, 1, 1, 0.15);
    }
    // the head: skull, snout, brow, jaw, horns, eyes
    const [hx, hy, hz] = pts[0];
    s.ball(3.4, hx, hy + 0.6, hz + 2.2, W.jaw, 1, 0.8, 1.3, 9, W.head);
    s.ball(2.2, hx, hy + 0.2, hz + 6.4, W.head, 0.9, 0.6, 1.4, 8);
    s.ball(2.0, hx, hy + 1.9, hz + 3.4, W.back, 1.35, 0.4, 0.9, 7);
    s.ball(2.0, hx, hy - 1.5, hz + 4.8, W.jaw, 0.85, 0.35, 1.5, 7); // (the jaw)
    for (const k of [-1, 1]) {
      s.add(new ConeGeometry(0.75, 6.5, 5), W.horn, hx + k * 1.8, hy + 2.9, hz - 1.2, -1.15, 0, -k * 0.25);
      s.ball(0.62, hx + k * 2.0, hy + 1.2, hz + 4.5, 0x101820, 1, 0.75, 1.05, 6); // (the socket)
      g.ball(0.5, hx + k * 2.05, hy + 1.2, hz + 4.6, G.aurora, 1, 0.7, 1, 5);
      // teeth down the upper jaw, the frill of spines behind the skull, a barbel trailing from the snout
      for (let i = 0; i < 4; i++) s.add(new ConeGeometry(0.16, 0.7, 4), P.white, hx + k * (1.15 - i * 0.12), hy - 0.75, hz + 7.6 - i * 0.9, Math.PI, 0, 0);
      for (let i = 0; i < 4; i++)
        s.add(
          new ConeGeometry(0.28, 2.6 - i * 0.35, 4),
          P.ice,
          hx + k * (2.4 + i * 0.25),
          hy - 0.4 - i * 0.7,
          hz + 0.6 - i * 0.6,
          -1.5,
          0,
          -k * (1.1 + i * 0.12),
        );
      limb(s, W.limb2, [hx + k * 1.0, hy - 0.4, hz + 8.4], [hx + k * 2.6, hy - 2.6, hz + 2.0], 0.22, 0.06, 4);
    }
  });
  def('wyrmwing', (s) => {
    // right wing, hinged at its root (inside the body): the arm out to the wrist, four fingers fanning back from the wrist, and
    // the skin between them, seen from above and below. (Round 12: "a flat cut-out": it was a third the size it wants for a
    // body a hundred metres long and its skin was one flat grey. Now half as big again; the skin scalloped deeper between the
    // tips, darker along the bones and paler toward the trailing edge, where it is thinnest and the sky shows through it;
    // a thin rib down the middle of each panel; and a pale vein along every bone, under and over the skin, so its
    // frame is drawn from below against any sky.)
    const S = 1.5,
      sc = (p) => [p[0] * S, p[1] * S, p[2] * S],
      DARK = [0.012, 0.018, 0.028], // (linear, as the GPU takes vertex colours: the snowfield under it lights its underside hard)
      THIN = [0.05, 0.08, 0.115];
    // a panel of skin with a colour at each corner: ONE face, drawn from both sides by the wyrm's own two-sided skin material
    // (`skyLife`). (It was two faces back to back; the left wing is this one mirrored, and a mirrored mesh has its faces
    // turned, so from below it showed the face that looks UP, lit full by the sun: the wings came out pale whatever their
    // colour.)
    const panel = (A, B, C, ca, cb, cc) => {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array([...A, ...B, ...C]), 3));
      geo.setAttribute('color', new BufferAttribute(new Float32Array([...ca, ...cb, ...cc]), 3));
      geo.setIndex([0, 1, 2]);
      geo.computeVertexNormals();
      return geo;
    };
    const root = sc([0, 0, 2]),
      wrist = sc([17, 2.5, -1]),
      tips = [sc([31, 1.2, -6]), sc([28, 0.6, -13]), sc([22, 0.1, -17.5]), sc([13, -0.3, -18])],
      back = sc([2, 0, -10]);
    const BONE = 0x1a2a3a,
      VEIN = 0x9fbfd2; // (pale: lit, not glowing; a glow of its own was two more draws wherever the wyrms are seen, the start line too)
    rod(s, BONE, root, wrist, 1.5);
    // (each finger starts half a metre out from the middle of the wrist, still inside its knuckle: from the very middle, two of
    //  them lay face on face where they left it, and fought)
    const along = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    for (const t of tips) {
      const L = Math.hypot(t[0] - wrist[0], t[1] - wrist[1], t[2] - wrist[2]);
      rod(s, BONE, along(wrist, t, 0.5 / L), t, 0.7);
    }
    s.ball(1.6, wrist[0], wrist[1], wrist[2], BONE, 1, 1, 1, 6);
    // the skin: from the arm to the first tip, then between each two tips, its trailing edge drawn in toward the wrist
    const mid = (A, B, k) => along(wrist, along(A, B, 0.5), k);
    s.surf('cloth');
    s.add(panel(root, wrist, back, DARK, DARK, THIN), [1, 1, 1]);
    const edges = [back, ...tips.slice().reverse()];
    for (let e = 0; e + 1 < edges.length; e++) {
      const A = edges[e],
        B = edges[e + 1],
        m = mid(A, B, 0.86); // (round 13: at 0.66 the scallops were cut so deep that from below the fingers stood out past a small membrane like spokes)
      s.add(panel(A, wrist, m, THIN, DARK, THIN), [1, 1, 1]);
      s.add(panel(m, wrist, B, THIN, DARK, THIN), [1, 1, 1]);
      // the rib down the middle of the panel, from the wrist to the scallop
      rod(s, BONE, along(wrist, m, 0.12), along(m, wrist, 0.05), 0.28);
    }
    s.surf(null);
    // the veins along the bones, a hand off the skin above and below
    const vein = (a, b) => {
      for (const dy of [-0.32, 0.32]) {
        const A = [a[0], a[1] + dy, a[2]],
          B = [b[0], b[1] + dy, b[2]],
          dx = B[0] - A[0],
          dyy = B[1] - A[1],
          dz = B[2] - A[2],
          L = Math.hypot(dx, dyy, dz);
        s.add(new BoxGeometry(0.16, L, 0.16), VEIN, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, Math.atan2(dz, dyy), 0, -Math.asin(dx / L));
      }
    };
    vein(along(root, wrist, 0.15), along(wrist, root, 0.06));
    for (const t of tips) vein(along(wrist, t, 0.08), along(t, wrist, 0.04));
    for (const t of tips) {
      const L = Math.hypot(t[0] - wrist[0], t[1] - wrist[1], t[2] - wrist[2]),
        f = 2.2 / L;
      s.ball(0.95, wrist[0] + (t[0] - wrist[0]) * f, wrist[1] + (t[1] - wrist[1]) * f, wrist[2] + (t[2] - wrist[2]) * f, BONE, 1, 1, 1, 5);
      const d = [(t[0] - wrist[0]) / L, (t[1] - wrist[1]) / L, (t[2] - wrist[2]) / L];
      s.add(new ConeGeometry(0.55, 2.8, 4), 0xdce8f0, t[0] + d[0] * 1.3, t[1] + d[1] * 1.3, t[2] + d[2] * 1.3, Math.atan2(d[2], d[1]), 0, -Math.asin(d[0])); // (the claw at its tip)
    }
  });
  return K;
}

export class FrostbiteScenery extends SceneryBase {
  constructor(gfx, track, sunDir, ctx) {
    super(gfx, track, sunDir, ctx);
    this.margin = 900;
    this.strictOcc = true;
    this.followArgs = [9, 3];
    this.fillers = FILLERS;
    this.seats = { lodgestand: [8, 44, 1.2, 1.2, 0, -2.2], sledstand: [4, 28, 1.1, 1.1, -1, -2] };
    this.landSurf = ['snow', 'rock', 0.4]; // (the land is snow where it lies flat and rock where it is too steep to hold it)
    this.hoverProp = 'sledstand';
    // (every sleigh stand has a trestle under it, from the snow, or the ice of the lake, up to its runners)
    const stand = this._stand.bind(this);
    this._stand = (prop, x, y, z, ry) => {
      stand(prop, x, y, z, ry);
      if (prop !== 'sledstand') return;
      const gr = Math.max(0, this.groundAt(x, z, 0)),
        top = y - 3; // (the runners' underside)
      if (top - gr < 2.4) return;
      this.sc.add('sledfoot', x, gr, z, ry, 1);
      this.sc.add('sledhead', x, top, z, ry, 1);
      const H = top - 1.0 - (gr + 0.5);
      // (the posts are in the lifts, the foot and the head; a trestle too low for a lift has them whole, as `sledtrestle`)
      if (H < 2.2) return this.sc.add('sledtrestle', x, gr - 1.2, z, ry, 1, null, top - 0.5 - (gr - 1.2));
      const n = Math.max(1, Math.round(H / 4.5)),
        L = H / n;
      for (let i = 0; i < n; i++) this.sc.add('sledlift', x, gr + 0.5 + i * L, z, ry, 1, null, L / 4.5);
    };
    this.crowdColors = [0xff4f6a, 0x39c8e6, 0xffd34a, 0x9a6bff, 0x52d68a, 0xffffff, 0xff8a3a];
    this.propLook = { roughness: 0.7 };
  }
  /**
   * A STAND BESIDE THE CHUTE LOOKS INTO IT. (Round 9: the two sleigh stands along the Avalanche Chute stood 34 m out and 9 m over
   * the road, and the chute is a half-pipe whose walls curl past upright 14 m over its floor: from every seat the crowd saw the
   * outside of the wall and not one metre of the road, tested by rays against the track's own mesh.) Where the road's section
   * is curved (`kc`), a stand that would have stood there stands instead just outside the lip, 7 m out from the trough's widest
   * point and 9 m over the lip, high enough that the back row sees over the lip to the floor (the trestle under it is drawn to
   * the snow, whatever the height). Which stands are put is decided as before, so nothing else moves.
   */
  _hover(u, side, dist = 30, lift = 4, prop = this.hoverProp) {
    const f = this.frame(u);
    if (!(f.kc > 0.02)) return super._hover(u, side, dist, lift, prop);
    const x0 = f.p.x + f.r.x * side * (f.hw + dist),
      z0 = f.p.z + f.r.z * side * (f.hw + dist),
      y0 = f.p.y + lift + Math.abs(f.r.y) * 10;
    if (!this.occ.free(x0, z0, 18, y0 - 14, y0 + 8)) return false;
    const R = 1 / f.kc,
      a = f.hw / R,
      half = a >= Math.PI / 2 ? R : R * Math.sin(a),
      lipY = R * (1 - Math.cos(a)),
      D = half + 7.2,
      x = f.p.x + f.r.x * side * D,
      z = f.p.z + f.r.z * side * D,
      y = f.p.y + lipY + 9;
    if (this.occ.roadOver(x, z, 8, y + 2)) return false; // (no other road over it)
    this._stand(prop, x, y, z, Math.atan2(-f.r.x * side, -f.r.z * side));
    (this.snowHoles = this.snowHoles || []).push([x, y, z, 6.5]); // (its trestle stands up through the avalanche's roof: shows/avalanche.js parts round it)
    return true;
  }
  makeProps() {
    this.cloth = { gateflag: [0.05, 1.2, 0.95, 5.3] };
    return frostProps();
  }
  steps() {
    return [
      this._land,
      this._lodge,
      this._summit,
      this._chute,
      this._crevasse,
      this._lake,
      this._glacier,
      this._lift,
      this._climb,
      this._village,
      this._forest,
      this._dress,
      this._horizon,
      // (drifts off huts, igloos, penguins and each other; a stand of spikes off another and off what is built)
      function _apart() {
        const R = {
          drift: 6,
          icespike: 3.4,
          icespike2: 4.8,
          icespike3: 5.8,
          icespike4: 4.6,
          chalet: 5.8,
          lodge: 26,
          igloo: 4.6,
          penguin: 0.6,
          snowman: 1.7,
          lantern: 0.9,
          gateflag: 0.5,
          fishhut: 3.4,
          fishhut_b: 3.4,
          fishhut_c: 3.4,
          fishhut_d: 3.4,
          bonfire: 3.6,
          wreck: 22,
          iceberg: 16,
          observatory: 11,
          icepalace: 64,
          lodgestand: 22,
          mast: 4,
          liftstation: 15,
        };
        return this._keepOff(R, ['chalet', 'icespike', 'icespike2', 'icespike3', 'icespike4', 'snowman', 'lantern', 'penguin', 'drift'], 1.1);
      },
      // (smoke goes up a chalet's chimney and a bonfire's sparks and smoke rise: neither under any road; no tree over a fire;
      //  the lift's line is cut clear of trees, as a real one is, so the cabins swing through open air)
      function _sky() {
        return this._clearSky({ chalet: [7, 2], bonfire: [5, 2] });
      },
      // (three trees, not one: every spruce placed is one of the three kinds, by where it stands; the young ones a little
      //  larger than placed and the old ones a little smaller, so that the three keep to the heights the woods were made for)
      function* _pines() {
        if (spent()) yield;
        // (and all of them into one batch of each kind, whatever district placed them: a batch is given its far version and cut
        //  into squares only when it is heavy, and the woods of one district, split three ways, were often not; drawn whole and
        //  near from everywhere, they cost more than the one kind did)
        const S = this.sc,
          was = S.district,
          K = { pine: 1, pine_b: 0.92, pine_c: 1.3 };
        S.group('woods');
        for (const [key, b] of [...S.batches]) {
          if (b.prop !== 'pine' || key === 'woods/pine') continue;
          for (let i = 0; i < b.mats.length; i += 16) {
            if (spent(SL[SL.length - 1])) yield;
            const x = b.mats[i + 12],
              z = b.mats[i + 14],
              hsh = (((Math.sin(x * 0.1291 + z * 0.7823) * 43758.5453) % 1) + 1) % 1,
              kind = hsh < 0.5 ? 'pine' : hsh < 0.78 ? 'pine_b' : 'pine_c',
              o = S._batch(kind),
              f = K[kind];
            for (let k = 0; k < 16; k++) o.mats.push(k < 12 ? b.mats[i + k] * f : b.mats[i + k]);
            o.cols.push(b.cols[(i / 16) * 3], b.cols[(i / 16) * 3 + 1], b.cols[(i / 16) * 3 + 2]);
            if (b.tinted) o.tinted = true;
          }
          S.batches.delete(key);
        }
        S.group(was);
      },
    ];
  }

  /**
   * NOTHING GOES UP INTO THE ROAD. (The owner, 12 December, of a rocket on its pad under the road: "always consider narratives
   * when choosing prop placements".) Every placement of a prop in `rule` ({ prop: [radius, rise] }, both at scale 1) with any
   * road within `radius` of it in plan, higher than `rise` over its foot, at whatever height, is taken out: a chalet's chimney
   * smokes, a bonfire throws sparks. Then the trees: none within reach of a bonfire's flames and sparks, and none in the
   * swath cut for the lift (the cabins hang eleven metres under the cable and swing five metres out each side of the line).
   * Done once everything is placed, so every other placement stays where the dice put it. (tools/sky-audit.mjs: what is left.)
   */
  *_clearSky(rule) {
    if (spent()) yield;
    const S = this.sc,
      fires = [];
    let gone = 0;
    const cut = (b, i) => {
      b.mats.splice(i, 16);
      b.cols.splice((i / 16) * 3, 3);
      S.count--;
      gone++;
    };
    for (const b of S.batches.values()) {
      const R = rule[b.prop];
      if (!R) continue;
      for (let i = b.mats.length - 16; i >= 0; i -= 16) {
        if (spent(SL[SL.length - 1])) yield;
        const sc = Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]);
        if (sc < 1e-4) continue;
        if (this.occ.roadOver(b.mats[i + 12], b.mats[i + 14], R[0] * sc, b.mats[i + 13] + R[1])) cut(b, i);
        else if (b.prop === 'bonfire') fires.push(b.mats[i + 12], b.mats[i + 14], sc);
      }
    }
    // the lift's line, as segments in plan (both of its sides and the turns at its ends lie within 7 m of it)
    const L = this.liftLine || [],
      E = this.liftEnds || [],
      toLift = (x, z) => {
        let m = Infinity;
        for (let k = 0; k + 1 < L.length; k++) {
          const a = L[k],
            b = L[k + 1],
            dx = b.x - a.x,
            dz = b.z - a.z,
            t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
          m = Math.min(m, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
        }
        return m;
      };
    // (and no stand of ice spikes round a fire: round 13 found a bonfire burning inside one, the ice through the flames)
    const spikes = new Set([...ICESPIKES, 'icespike_ns']);
    for (const b of S.batches.values()) {
      if (b.prop !== 'pine' && !spikes.has(b.prop)) continue;
      for (let i = b.mats.length - 16; i >= 0; i -= 16) {
        if (spent(SL[SL.length - 1])) yield;
        const x = b.mats[i + 12],
          z = b.mats[i + 14],
          crown = (b.prop === 'pine' ? 3 : 6) * Math.hypot(b.mats[i], b.mats[i + 1], b.mats[i + 2]);
        let hit = toLift(x, z) < 8 + crown;
        for (let e = 0; e < E.length && !hit; e += 2) hit = Math.hypot(E[e] - x, E[e + 1] - z) < 17 + crown; // (the stations' ground)
        for (let f = 0; f < fires.length && !hit; f += 3) hit = Math.hypot(fires[f] - x, fires[f + 1] - z) < 6 * fires[f + 2] + crown;
        if (hit) cut(b, i);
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

  // ── the mountain itself ───────────────────────────────────────────────
  *_land() {
    const fol = this.occ.follow(9, 3),
      b = this.track.bounds;
    if (spent()) yield;
    const sp = this.feat('Summit Spiral', 0.5),
      s0 = this.feat('Summit Spiral', 0.0);
    if (spent()) yield;
    this.horn = new Vector3((sp.p.x + s0.p.x) / 2 + 30, 0, (sp.p.z + s0.p.z) / 2 - 30);
    if (spent()) yield;
    yield;
    const cj = this.feat('Crevasse Leap', 0.5),
      ct = new Vector3(cj.t.x, 0, cj.t.z).normalize();
    if (spent()) yield;
    this.crev = cj;
    yield;
    const height = (x, z) => {
      const W = fol.W(x, z),
        wk = smoothstep(W / 0.45);
      const n = fbm3(x * 0.004, 2.1, z * 0.004, 4),
        rid = ridged3(x * 0.0015, 7.3, z * 0.0015, 4);
      // where the massif ends and the frozen sea begins
      const land =
        smoothstep((1560 + (fbm3(x * 0.0016, 5, z * 0.0016, 3) - 0.5) * 700 - z) / 260) * smoothstep((x + 1150) / 300) * smoothstep((2500 - x) / 300);
      const north = smoothstep((1500 - z) / 1500);
      const far = -8 + land * (26 + rid * (90 + 230 * north) + n * 70);
      let h = lerp(far, fol.H(x, z) - 3 + (n - 0.5) * 18 * (1 - wk * 0.6), wk);
      // Stormcrown: a horn of rock inside the spiral
      const dh = Math.hypot(x - this.horn.x, z - this.horn.z);
      h = Math.max(h, 420 - dh * 2.3 + (n - 0.5) * 30);
      // the crevasse under the leap
      const dx = x - cj.p.x,
        dz = z - cj.p.z,
        along = dx * ct.x + dz * ct.z,
        across = Math.abs(-dx * ct.z + dz * ct.x);
      h -= 95 * smoothstep(1 - Math.abs(along + (n - 0.5) * 30) / 62) * smoothstep(1 - across / 520);
      return h;
    };
    if (spent()) yield;
    yield;
    // (what is ice here is the lake's ice: the spikes, the bergs, the palace. render/Ice.js)
    this.sc.mats = {
      ice: iceLook(
        this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, flatShading: true, envMapIntensity: 1.35 })),
        { s1: 0.06, s2: 0.21, alpha: 0.72 },
      ),
    };
    if (spent()) yield;
    this.land = yield* this._tilesSteps({
      x0: b.minX - 900,
      x1: b.maxX + 900,
      z0: b.minZ - 800,
      z1: 1900,
      size: 640,
      cell: 11.5,
      biome: 'snow',
      height,
      clearance: 2.4,
      maxH: 420,
    });
    if (spent()) yield;
    yield;
    yield* this._pylonsSteps('trestle', { step: 24, minGap: 9, floor: 0, head: 'trestlehead' });
    if (spent()) yield;
    yield;
  }
  _onIce(x, z) {
    return this.groundAt(x, z, -9) < 0.2;
  }

  // ── 1 · Hearthstone Lodge ─────────────────────────────────────────────
  *_lodge() {
    if (spent()) yield;

    const sc = this.sc.group('lodge'),
      rng = makeRng(31);
    if (spent()) yield;
    this._gantry();
    if (spent()) yield;
    yield;
    for (let u = 8; u < 150; u += 26) {
      if (spent(SL[19])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        if (side < 0 && u > 34 && u < 90) continue;
        const f = this.frame(u),
          x = f.p.x + f.r.x * side * (f.hw + 10),
          z = f.p.z + f.r.z * side * (f.hw + 10),
          ry = Math.atan2(-f.r.x * side, -f.r.z * side);
        // THE FRONT ROW LEVEL WITH THE ROAD (the stands stood three metres under it: the front rows saw the kerb and nothing
        // past it). The floor a metre under the road; a podium from the snow up to it, and a stair up its back at each end.
        const c = Math.cos(ry),
          sn = Math.sin(ry),
          at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c];
        let gmin = Infinity,
          gmax = -Infinity;
        for (const lx of [-24.6, 0, 24.6])
          for (const lz of [2.8, -9.4, -21.6]) {
            const [px, pz] = at(lx, lz),
              h = this.groundAt(px, pz);
            gmin = Math.min(gmin, h);
            gmax = Math.max(gmax, h);
          }
        const y = Math.max(f.p.y - 1.0, gmax + 0.5),
          rise = y - gmin;
        this._stand('lodgestand', x, y, z, ry);
        sc.add('lodgebase', x, gmin - 1, z, ry, 1, null, y - 0.5 - (gmin - 1));
        for (const k of [-1, 1]) {
          const [px, pz] = at(k * 11, -22.75);
          sc.add('lodgestair', px, gmin, pz, ry + (k < 0 ? Math.PI : 0), 1, null, rise / 3.2);
        }
      }
    }
    if (spent()) yield;
    {
      const f = this.frame(62),
        x = f.p.x - f.r.x * 52,
        z = f.p.z - f.r.z * 52;
      sc.add('lodge', x, this.groundAt(x, z) - 1, z, Math.atan2(f.r.x, f.r.z));
      sc.add('lodgetrim', x, this.groundAt(x, z) - 1, z, Math.atan2(f.r.x, f.r.z));
    }
    if (spent()) yield;
    // (each string over the gap between two stands, u 8 + 26 k: its masts stood at the road's edge in front of the seats, between
    //  the crowd and the road; now each mast stands in the line of a gap, and its arm and lantern reach into the gap)
    for (let u = 21; u < 130; u += 26) {
      if (spent(SL[0])) yield;
      const f = this.frame(u);
      this._garland(sc, f);
    }
    if (spent()) yield;
    this._line('lantern', 0, 165, 7, 3.5, { face: true, lift: 0 });
    if (spent()) yield;
    yield;
    this._line('bonfire', 20, 160, 45, 24, { sides: [1], r: 4 });
    if (spent()) yield;
    yield;
    const around = this._around(this.land, 0, -120, 330, 300);
    if (spent()) yield;
    yield* this._strewSteps(around, rng, 70, 'chalet', { min: 120, r: 7, slopeMax: 7, sc: [0.9, 1.4] });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(around, rng, 40, 'snowman', { min: 120, r: 2, slopeMax: 5 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(around, rng, 50, 'lantern', { min: 120, r: 1, slopeMax: 6 });
    if (spent()) yield;
    yield;
    yield* this._strewSteps(around, rng, 5, 'bonfire', { min: 120, r: 5, slopeMax: 4 });
    if (spent()) yield;
    yield;
  }

  // ── 2 · Stormcrown Summit ─────────────────────────────────────────────
  *_summit() {
    if (spent()) yield;
    const sc = this.sc.group('summit'),
      rng = makeRng(41),
      h = this.horn;
    if (spent()) yield;
    const top = this.groundAt(h.x, h.z);
    if (spent()) yield;
    sc.add('observatory', h.x, top - 4, h.z, 0.6, 1.5);
    if (spent()) yield;
    yield;
    for (let i = 0; i < 3; i++) {
      if (spent(SL[1])) yield;
      const a = i * 2.1 + 0.4,
        x = h.x + Math.cos(a) * 30,
        z = h.z + Math.sin(a) * 30;
      sc.add('mast', x, this.groundAt(x, z) - 2, z, a, 1.2);
    }
    if (spent()) yield;
    const hx = this.feat('Aurora Helix', 0.5);
    if (spent()) yield;
    {
      const x = hx.p.x + hx.r.x * 95,
        z = hx.p.z + hx.r.z * 95;
      this.yetiAt = [x, this.groundAt(x, z) - 1, z, Math.atan2(-hx.r.x, -hx.r.z)];
    }
    if (spent()) yield;
    const high = this._around(this.land, 330, -480, 620, 420);
    if (spent()) yield;
    for (const nm of ICESPIKES) {
      if (spent(SL[20])) yield;
      yield* this._strewSteps(high, rng, 32, nm, { min: 225, sc: [0.7, 2.2], r: 5, height: 24, slopeMax: 30 });
    }
    if (spent()) yield;
    yield;
    yield* this._strewSteps(high, rng, 90, 'boulder', { min: 200, sc: [0.8, 2.4], r: 6, slopeMax: 25 });
    if (spent()) yield;
    yield;
    const a = this.featU('Aurora Helix', 0);
    if (spent()) yield;
    this._hover(a - 40, 1, 34, 6);
    if (spent()) yield;
    this._hover(a - 20, -1, 34, 6);
    if (spent()) yield;
    const b = this.featU('Blackice Bend', 0.5);
    if (spent()) yield;
    this._hover(b, -1, 30, 5);
    if (spent()) yield;
    this._hover(b + 30, -1, 30, 5);
    if (spent()) yield;
    for (const t of [0.15, 0.5, 0.85]) {
      if (spent(SL[2])) yield;
      const f = this.feat('Blackice Bend', t);
      {
        const k = f.hw < 9.5 ? 0.62 : (f.hw + 12) / 26;
        this._iceArch(f.p.x, f.p.y - (2 * k) / 0.62, f.p.z, f.r, f.n, f.t, k);
      }
    }
  }

  // ── 3 · Avalanche Chute ───────────────────────────────────────────────
  *_chute() {
    if (spent()) yield;

    const sc = this.sc.group('chute'),
      rng = makeRng(51),
      f = this.feature('Avalanche Chute');
    if (spent()) yield;
    const u0 = f.u0 - 40,
      u1 = this.featU('Crevasse Leap', 0) - 90;
    // slalom gates down both banks, red then blue
    if (spent()) yield;
    for (let u = u0, k = 0; u < u1; u += 9, k++) {
      if (spent(SL[21])) yield;
      for (const side of [1, -1]) {
        if (spent()) yield;
        // (The gates stand on the snow of the slope beside the run, fourteen metres outside the lip of its pipe and twenty
        //  below it: the run is a raised trough. tools/sky-audit.mjs counts a third of them "under road" because it looks in
        //  sixteen-metre squares, and the pipe's wall is in the same square; nothing passes over any of them.)
        const fr = this.frame(u),
          d = fr.hw + 5,
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          y = this.groundAt(x, z);
        if (Math.abs(y - fr.p.y) < 14 && !this.onRoute(x, y, z, u, 4)) sc.add('gateflag', x, y, z, this.wind, 1.3, k % 2 ? 0xff4f6a : 0x39a8ff);
      }
    }
    if (spent()) yield;
    for (let u = u0 + 60; u < u1; u += 170) {
      if (spent(SL[3])) yield;
      this._hover(u, 1, 34, 9);
      this._hover(u + 85, -1, 34, 9);
    }
    if (spent()) yield;
    // ARCHES OF ICE OVER THE CHUTE. (The GPU review of 13 December: from the car the chute was "2.3 km of bare half-pipe wall
    // and sky": everything that dresses it stands outside the pipe, below its lips, where the driver cannot see it.) The pipe
    // is a raised trough whose walls curl past upright to a lip 14 m over the floor, so what the driver sees is the strip of
    // sky between the lips. Every 340 m, half way between two sleigh stands, an arch of the lake's ice stands on the snow
    // either side of the trough and crosses over it, its crown well clear of the lips: seen from the floor, a band of ice
    // with its icicles across the sky ahead. Upright (not leaning with the run), sized so that its inner edge is 3 m over
    // the lip where the lip is, its feet in the higher of the two grounds (the other foot on a column of ice down to its own).
    for (let u = u0 + 102; u < u1 - 60; u += 170) {
      if (spent(SL[3])) yield;
      if (this.routeBeside(u)) continue;
      const fr = this.frame(u);
      if (!(fr.kc > 0.02)) continue;
      const R = 1 / fr.kc,
        a = fr.hw / R,
        half = a >= Math.PI / 2 ? R : R * Math.sin(a), // (how far out the wall reaches)
        lip = R * (1 - Math.cos(a)), // (how high the lip is over the floor)
        X = new Vector3(fr.r.x, 0, fr.r.z).normalize(),
        Z = new Vector3(-X.z, 0, X.x);
      let k = 0.9,
        y0 = 0,
        ok = false;
      for (; k <= 2.4; k += 0.05) {
        const gl = this.groundAt(fr.p.x - X.x * 25.7 * k, fr.p.z - X.z * 25.7 * k, -999),
          gr = this.groundAt(fr.p.x + X.x * 25.7 * k, fr.p.z + X.z * 25.7 * k, -999);
        if (gl < -900 || gr < -900 || Math.abs(gl - gr) > 30) continue;
        y0 = Math.max(gl, gr) + 2 * k; // (the foot on the lower side stands on a column of ice, as the arches over the lake do)
        // (nothing of it may come lower than 3 m over the lip anywhere over the pipe: the tube's inside edge, 21.4 of its 26, and
        //  the longest icicle that can hang at each point of the ring, as `_iceArch` makes them)
        let low = Infinity;
        for (let q = 0; q <= 40; q++) {
          const an = (q / 40) * Math.PI,
            pts = [[Math.cos(an) * 21.4, Math.sin(an) * 21.4]];
          if (an > 0.45 && an < 2.69) pts.push([Math.cos(an) * 22.4, Math.sin(an) * 22.4 - 9 * (0.55 + 0.45 * Math.sin(an)) + 0.9]);
          for (const [x, y] of pts) if (Math.abs(x) * k < half + 1.5) low = Math.min(low, y0 + y * k);
        }
        if (25.7 * k > half + 6 && low > fr.p.y + lip + 3) {
          ok = true;
          break;
        }
      }
      if (ok) {
        this._iceArch(fr.p.x, y0, fr.p.z, X, new Vector3(0, 1, 0), Z, k, 'chute');
        // (where its two feet stand up through the avalanche's roof: shows/avalanche.js parts the snow round each)
        for (const sd of [-1, 1]) (this.snowHoles = this.snowHoles || []).push([fr.p.x + X.x * 25.7 * k * sd, y0, fr.p.z + X.z * 25.7 * k * sd, 3.4 * k]);
      }
      (this.chuteArches = this.chuteArches || []).push(ok ? +k.toFixed(2) : 0); // (for the tools: which were put, and how big)
    }
    if (spent()) yield;
    yield* this._chuteDress(u0, u1);
    if (spent()) yield;
    yield* this._chuteWalls(u0, u1);
    if (spent()) yield;
    this._line('boulder', u0, u1, 16, 26, { rng, jitter: 26, sc: [0.6, 1.8], r: 5 });
    if (spent()) yield;
    yield;
    this._line('drift', u0, u1, 6, 12, { rng, jitter: 20, sc: [0.8, 2.2], r: 1, height: 2 });
    if (spent()) yield;
    yield;
  }

  // WHAT HANGS OVER THE CHUTE (FROST-G1: between the seven arches the driver saw 2.3 km of bare wall and sky). In each stretch of
  // 340 m between one sleigh stand on the right and the next (a stand at +0, an arch at +42, the stand on the left at +85, in
  // samples of 2 m) three floodlight gantries span the pipe at +20, +64 and +106; from +122 to +152 an avalanche gallery
  // roofs the run in every other stretch, a spectators' platform hangs over the lip in the others. All of it stands on the
  // snow beside the trough (7.5 m under the floor all the way down: each foot is checked) and is turned to the run.
  *_chuteDress(u0, u1) {
    const sc = this.sc.group('chute'),
      put = (this.chuteDressed = { mast: 0, shed: 0, deck: 0 }),
      crowdRng = makeRng(77),
      pipeAt = (u) => {
        const f = this.frame(u);
        return f.kc > 0.05 && f.hw * f.kc > 1.6 && Math.abs(1 / f.kc - PIPE.R) < 0.5 ? f : null;
      },
      // (the snow at x across the run, as far under the floor as the models' feet are made for; null where it is not)
      footOK = (f, xs, lo = -9.6, hi = -5.6) => {
        const X = new Vector3(f.t.z, 0, -f.t.x).normalize();
        for (const x of xs) {
          const g = this.groundAt(f.p.x + X.x * x, f.p.z + X.z * x, -999) - f.p.y;
          if (!(g > lo && g < hi)) return false;
        }
        return true;
      },
      yawOf = (f) => Math.atan2(f.t.x, f.t.z);
    // the snow fence along both lips, all the way down where the pipe is whole (ten metres a piece)
    {
      const du = LIPFENCE.len / this.track.ds;
      let i = 0;
      for (let u = u0; u < u1; u += du) {
        if (spent(SL[3])) yield;
        const f = pipeAt(u);
        if (!f || f.hw * f.kc < 1.7 || Math.abs(f.t.y + PIPE.fall / Math.hypot(1, PIPE.fall)) > 0.01 || this.routeBeside(u)) continue; // (its slats are laid to the steady fall)
        // (every other piece a hair taller: where two pieces' slats overlap on a straight they are 3 cm apart, not one plane)
        sc.add('lipfence', f.p.x, f.p.y, f.p.z, yawOf(f), 1, null, i++ % 2 ? 1.002 : 1);
        put.fence = i;
      }
    }
    let period = 0;
    for (let P = u0 + 60; P < u1; P += 170, period++) {
      if (spent(SL[3])) yield;
      for (const o of [20, 64, 106]) {
        const u = P + o,
          f = pipeAt(u);
        if (!f || this.routeBeside(u) || !footOK(f, [-15.6, 15.6])) continue;
        sc.add('chutemast', f.p.x, f.p.y, f.p.z, yawOf(f));
        put.mast++;
        // (each mast stands up through the avalanche's roof when it runs: shows/avalanche.js parts the snow round it)
        const X = new Vector3(f.t.z, 0, -f.t.x).normalize();
        for (const sd of [-1, 1]) (this.snowHoles = this.snowHoles || []).push([f.p.x + X.x * 15.6 * sd, f.p.y, f.p.z + X.z * 15.6 * sd, 2.4]);
      }
      if (spent()) yield;
      if (period % 2 === 0) {
        // the gallery: ten bents 4.5 m apart, only where the whole of it is on the steady fall (its roof is laid to 1 in 7.2)
        const n = 10,
          du = SHED.bay / this.track.ds,
          fs = [];
        for (let i = 0; i < n; i++) {
          const f = pipeAt(P + 122 + i * du);
          if (!f || Math.abs(f.t.y + PIPE.fall / Math.hypot(1, PIPE.fall)) > 0.006 || this.routeBeside(f.u) || !footOK(f, [-SHED.X, SHED.X])) break;
          fs.push(f);
        }
        if (fs.length === n) {
          // (every other bent a hair taller, so where two bays' boards overlap on a straight they are 5 cm apart, not one plane)
          fs.forEach((f, i) => sc.add('snowshed', f.p.x, f.p.y, f.p.z, yawOf(f), 1, null, i % 2 ? 1.0022 : 1));
          put.shed++;
          // (the avalanche runs OVER a gallery, as it is built for: shows/avalanche.js lifts its roof of snow over this one)
          (this.snowSheds = this.snowSheds || []).push([fs[0].p.clone(), fs[n - 1].p.clone(), SHED.ridge, SHED.X]);
        }
      } else {
        const f = pipeAt(P + 135);
        if (f && !this.routeBeside(f.u)) {
          // (on the side away from the next stand; turned so its +x looks out to that side)
          const side = period % 4 === 1 ? -1 : 1,
            yaw = yawOf(f),
            lx = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
            ry = lx.dot(f.r) * side > 0 ? yaw : yaw + Math.PI;
          if (footOK(f, [16.2 * side, 19.6 * side])) {
            sc.add('chutedeck', f.p.x, f.p.y, f.p.z, ry);
            {
              // (the avalanche's roof parts round the platform and the people on it: shows/avalanche.js)
              const X = new Vector3(f.t.z, 0, -f.t.x).normalize(),
                sd = X.dot(f.r) * side > 0 ? 1 : -1;
              (this.snowHoles = this.snowHoles || []).push([f.p.x + X.x * 15.7 * sd, f.p.y, f.p.z + X.z * 15.7 * sd, 8.5]);
            }
            const cs = Math.cos(ry),
              sn = Math.sin(ry),
              face = Math.atan2(-cs, sn); // (they look across the pipe: along the deck's -x)
            for (const [x, y, z] of CHUTEDECK_SEATS) {
              if (crowdRng() < 0.25) continue;
              this.crowd.push(f.p.x + x * cs + z * sn, f.p.y + y, f.p.z - x * sn + z * cs);
              this.crowdYaw[this.crowd.length / 3 - 1] = face + (crowdRng() - 0.5) * 0.8;
            }
            put.deck++;
          }
        }
      }
    }
  }

  // THE WALLS OF THE CHUTE THEMSELVES. (What the driver sees of the chute, for most of it, is its two walls and nothing over
  // them: as the car comes in, the avalanche (shows/avalanche.js) lets go and runs on ahead of it, and lays a roof of snow over
  // the lips whose under-layer hangs 12.8 m over the floor, so for some 1.5 km nothing above that is seen at all.) So the walls
  // are made to read as what they are: a trough cut down through the glacier. Bands of older, bluer ice run along each wall in
  // the wings, rising and falling a little as strata do, with thin seams of blue light where the layers part (the aurora
  // through the ice), all stood 4-7 cm off the wall's face; lamps let into the wall every 20 m each side, each in an iron frame;
  // and every 250 m on both walls a board with the metres left to the Crevasse Leap, white figures on navy, framed. All one
  // mesh a 200 m stretch (lit, and its glow), built on the road's own cross-section (track/Section.js), so it lies on the wall
  // exactly however the pipe turns; no shadows. Above 64 degrees the wall is the clear ice of the wings, so nothing here lies
  // in the solid road's lanes. Wheels that ride up the wall pass through 5-10 cm of it: no part is a step to hit.
  *_chuteWalls(u0, u1) {
    if (spent()) yield;
    const t = this.track,
      R = PIPE.R,
      gate = this.featU('Crevasse Leap', 0),
      P0 = new Vector3(),
      N0 = new Vector3(),
      P1 = new Vector3(),
      ok = (i) => {
        const k = t.kc[i];
        return k > 0.05 && Math.abs(1 / k - R) < 0.5 && t.halfWidth[i] * k > 1.6;
      },
      // a box in a frame: centre c, axes X (along), Y (up the wall), Z (out of it), sizes; a mirrored frame turned back
      boxIn = (geo, col, c, X, Y, Z, sx, sy, sz) => {
        const b = new BoxGeometry(sx, sy, sz),
          xx = X.clone();
        if (X.clone().cross(Y).dot(Z) < 0) xx.negate();
        b.applyMatrix4(new Matrix4().makeBasis(xx, Y, Z).setPosition(c));
        geo.add(b, col);
      },
      // the wall's frame at sample i, angle ph (radians up from the floor, side k), offset o off the face
      at = (i, k, ph, o) => {
        sectionPoint(t, i, k * ph * R, o, P0, N0);
        const c = P0.clone(),
          Z = N0.clone();
        sectionPoint(t, i + 1, k * ph * R, o, P1, null);
        const X = P1.clone().sub(c).normalize();
        sectionPoint(t, i, k * (ph + 0.02) * R, o, P1, null);
        const Y = P1.clone().sub(c);
        Y.addScaledVector(Z, -Y.dot(Z)).addScaledVector(X, -Y.dot(X)).normalize(); // (up the wall, square to the run and the face)
        return { c, X, Y, Z };
      },
      // seven-segment figures: which bars each digit lights (a top, b top right, c bottom right, d bottom, e bottom left, f top left, g middle)
      SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
    const iA = Math.ceil(u0),
      iB = Math.floor(u1),
      CH = 100;
    let made = 0;
    for (let c0 = iA; c0 < iB; c0 += CH) {
      if (spent(SL[3])) yield;
      const s = new Geo(),
        g = new Geo(),
        c1 = Math.min(iB, c0 + CH);
      // the bands and seams: ribbons along each wall between two angles, wavy
      const ribbon = (geo, col, k, f0, f1, o, seed) => {
        const pos = [],
          nor = [],
          idx = [];
        let n = 0;
        for (let i = c0; i <= c1; i++) {
          if (!ok(i) || !ok(Math.min(t.count - 1, i + 1))) {
            n = 0;
            continue;
          }
          const sM = i * t.ds,
            wv = 0.045 * Math.sin(sM / 41 + seed) + 0.022 * Math.sin(sM / 13.7 + seed * 2.3),
            a = f0(sM) + wv,
            b = f1(sM) + wv;
          sectionPoint(t, i, k * a * R, o, P0, N0);
          pos.push(P0.x, P0.y, P0.z);
          nor.push(N0.x, N0.y, N0.z);
          sectionPoint(t, i, k * b * R, o, P0, N0);
          pos.push(P0.x, P0.y, P0.z);
          nor.push(N0.x, N0.y, N0.z);
          if (n > 0) {
            const B = pos.length / 3 - 4;
            // (wound to face out of the wall, into the pipe: checked against the normal)
            const ax = pos[B * 3 + 3] - pos[B * 3],
              ay = pos[B * 3 + 4] - pos[B * 3 + 1],
              az = pos[B * 3 + 5] - pos[B * 3 + 2],
              bx = pos[B * 3 + 6] - pos[B * 3],
              by = pos[B * 3 + 7] - pos[B * 3 + 1],
              bz = pos[B * 3 + 8] - pos[B * 3 + 2],
              cx = ay * bz - az * by,
              cy = az * bx - ax * bz,
              cz = ax * by - ay * bx;
            if (cx * N0.x + cy * N0.y + cz * N0.z > 0) idx.push(B, B + 1, B + 2, B + 1, B + 3, B + 2);
            else idx.push(B, B + 2, B + 1, B + 1, B + 2, B + 3);
          }
          n++;
        }
        if (idx.length) {
          const bg = new BufferGeometry();
          bg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
          bg.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
          bg.setIndex(idx);
          geo.add(bg, col);
        }
      };
      for (const k of [-1, 1]) {
        const sd = k > 0 ? 0 : 2.7,
          wid = (base, w, f) => [
            (m) => base - (w / R) * (0.75 + 0.35 * Math.sin(m / f + sd)),
            (m) => base + (w / R) * (0.75 + 0.35 * Math.cos(m / (f * 1.3) + sd)),
          ];
        s.surf('paint');
        // (three bands of older ice: wide and pale, narrow and deep, and one between; colours a shade or two under the wall's)
        ribbon(s, 0xd8e6f0, k, ...wid(1.2, 0.5, 23), 0.04, sd + 0.4); // (a course of packed old snow, white)
        ribbon(s, 0x173f6a, k, ...wid(1.34, 0.3, 17), 0.045, sd + 1.1); // (deep blue ice, squeezed thin)
        ribbon(s, 0x34668f, k, ...wid(1.48, 0.42, 29), 0.04, sd + 1.9);
        // (round 13, "the strata bands are faint": the dust of old summers, a dark grey-brown layer, as glacier walls show)
        ribbon(s, 0x5a5f69, k, ...wid(1.6, 0.14, 37), 0.05, sd + 3.1);
        ribbon(s, 0xc4d8e8, k, ...wid(1.06, 0.16, 31), 0.04, sd + 2.6);
        s.surf(null);
        // (the seams: a hand wide, along the edges of the layers)
        ribbon(
          g,
          [0.25, 0.95, 1.9],
          k,
          (m) => 1.285,
          (m) => 1.285 + 0.06 / R,
          0.065,
          sd + 0.75,
        );
        ribbon(
          g,
          [0.25, 0.95, 1.9],
          k,
          (m) => 1.43,
          (m) => 1.43 + 0.05 / R,
          0.065,
          sd + 1.5,
        );
      }
      if (spent()) yield;
      // the lamps in the walls, every 20 m each side (the two sides 10 m out of step)
      for (let i = c0; i < c1; i++) {
        if (!ok(i) || !ok(i + 1)) continue;
        const sM = Math.round(i * t.ds);
        for (const k of [-1, 1]) {
          if ((sM + (k > 0 ? 0 : 10)) % 20 > 1) continue;
          const F = at(i, k, 1.12, 0);
          const C = (o) => F.c.clone().addScaledVector(F.Z, o);
          s.surf('iron');
          // (round 13: "small lamp boxes": each a long lit strip in an iron housing with its bezel and two brackets)
          boxIn(s, 0x22262e, C(0.04), F.X, F.Y, F.Z, 2.4, 0.5, 0.08);
          boxIn(s, 0x3a4250, C(0.07), F.X, F.Y, F.Z, 2.2, 0.36, 0.04); // (the bezel round the glass)
          for (const dx of [-1.32, 1.32]) boxIn(s, 0x22262e, F.c.clone().addScaledVector(F.X, dx).addScaledVector(F.Z, 0.05), F.X, F.Y, F.Z, 0.16, 0.7, 0.1);
          s.surf(null);
          boxIn(g, [3.2, 2.9, 2.1], C(0.09), F.X, F.Y, F.Z, 2.0, 0.24, 0.02);
        }
      }
      if (spent()) yield;
      // the boards: every 250 m of what is left to the jump, both walls
      for (let i = c0; i < c1; i++) {
        const left = (gate - i) * t.ds;
        if (!(left > 300) || Math.round(left) % 250 > 1 || !ok(i - 3) || !ok(i + 3)) continue;
        const num = String(Math.round(left / 50) * 50);
        for (const k of [-1, 1]) {
          const F = at(i, k, 1.39, 0),
            C = (dx, dy, o) => F.c.clone().addScaledVector(F.X, dx).addScaledVector(F.Y, dy).addScaledVector(F.Z, o),
            BS = 1.8, // (round 13: at 2.3 m tall the figures could not be read from the floor at 80 m: nearly twice the size, lit)
            W = (1.0 * num.length + 0.9) * BS;
          s.surf('wood');
          boxIn(s, 0x3a2a1e, C(0, 0, 0.12), F.X, F.Y, F.Z, W + 0.4, 2.3 * BS, 0.36); // (deep: the wall curves 0.18 m in front of a flat board's top and foot) // (the frame)
          s.surf('paint');
          boxIn(s, 0x1c2c4c, C(0, 0, 0.31), F.X, F.Y, F.Z, W, 2.0 * BS, 0.04); // (the face)
          // the figures: read left to right from the pipe, so along the run on the left wall and against it on the right
          const dir = k > 0 ? -1 : 1;
          [...num].forEach((ch, j) => {
            const x0 = dir * (j - (num.length - 1) / 2) * 1.0 * BS,
              h = 1.4 * BS,
              w = 0.62 * BS,
              b = 0.15 * BS,
              bars = {
                a: [0, h / 2, w, b],
                g: [0, 0, w, b],
                d: [0, -h / 2, w, b],
                f: [-w / 2, h / 4, b, h / 2],
                b: [w / 2, h / 4, b, h / 2],
                e: [-w / 2, -h / 4, b, h / 2],
                c: [w / 2, -h / 4, b, h / 2],
              };
            for (const q of SEG[+ch]) {
              const [bx, by, bw, bh] = bars[q];
              boxIn(g, [2.3, 2.3, 2.1], C(x0 + dir * bx, by, 0.35), F.X, F.Y, F.Z, bw, bh, 0.03); // (lit figures, as a course's boards are)
            }
          });
          s.surf(null);
        }
      }
      if (spent()) yield;
      for (const [geo, mat] of [
        [s, this.propMat],
        [g, this.glowMat],
      ]) {
        if (geo.empty) continue;
        const m = new InstancedMesh(geo.build(false), mat, 1);
        m.name = 'chutewall';
        m.setMatrixAt(0, new Matrix4());
        m.castShadow = false;
        m.receiveShadow = mat === this.propMat;
        m.matrixAutoUpdate = false;
        m.computeBoundingSphere();
        this.group.add(m);
        made++;
      }
      if (spent()) yield;
    }
    this.chuteWalls = made;
  }

  // ── 4 · The Crevasse ──────────────────────────────────────────────────
  *_crevasse() {
    if (spent()) yield;
    const sc = this.sc.group('crevasse'),
      rng = makeRng(61),
      c = this.crev;
    if (spent()) yield;
    const pit = this._around(this.land, c.p.x, c.p.z, 430, 110);
    if (spent()) yield;
    for (const nm of ICESPIKES) {
      if (spent(SL[22])) yield;
      // (`where`: only where the land is really there. The land's own height goes on past its edge, out over the lake, and
      //  twenty-nine spikes stood on that, twenty metres over the ice.)
      yield* this._strewSteps(pit, rng, 38, nm, {
        min: -6,
        max: c.p.y - 45,
        sc: [1, 3.2],
        r: 4,
        height: 20,
        slopeMax: 60,
        where: (x, z) => Math.abs(this.groundAt(x, z, -999) - pit.heightAt(x, z)) < 1.5,
      });
    }
    if (spent()) yield;
    yield;
    const u = this.featU('Crevasse Leap', 0);
    if (spent()) yield;
    for (const k of [70, 40]) {
      if (spent(SL[4])) yield;
      const f = this.frame(u - k),
        q = f.hw < 9.5 ? 0.66 : (f.hw + 12) / 26;
      this._iceArch(f.p.x, f.p.y - (3 * q) / 0.66, f.p.z, f.r, f.n, f.t, q);
    }
    if (spent()) yield;
    this._hover(u - 30, 1, 40, 8);
    if (spent()) yield;
    this._hover(this.featU('Crevasse Leap', 1) + 50, -1, 36, 6);
    if (spent()) yield;
    this._watchers();
    if (spent()) yield;
    this._raised();
    if (spent()) yield;
    yield;
  }

  // THE RAISED STRETCHES, WHAT RISES TO THE ROAD (round 15; the owner's list: "the road is 35-100 m up, so what fills the view
  // must be TALL or NEAR"). The lamp masts on the deck (`_watchers`) were all there was at the road's own height. Now, on each
  // stretch: (1) SPIRES OF ICE standing up out of the ice or the snow below, 12-20 m off the deck's edge, each stand scaled
  // so its tallest spire rises 12-24 m over the road (from the seat they stand beside the car, not down in a hole), one every
  // 60 m on alternate sides, set off from the lamp masts, the spires leaning along the road; (2) STRINGS OF LANTERNS
  // ACROSS the road between masts at its edges (the festival's own strings, `_garland`), half way between two lamp masts,
  // so the deck reads mast, string, mast. The lodge's and the dress's own batches: no new draw.
  _raised() {
    const ds = this.track.ds,
      rng = makeRng(151);
    this.r15 = { spires: 0, strings: 0 };
    for (const [s0, s1] of [
      [1140, 1390],
      [4880, 5000],
      [5880, 6140],
    ]) {
      // the strings: midway between the lamp masts
      for (let s = s0 + 25; s <= s1; s += 50) {
        const f = this.frame(s / ds);
        if (this.airborne(f.u) || this.routeBeside(f.u) || f.n.y < 0.8) continue;
        this._garland(this.sc.group('lodge'), f); // (with the lamp masts: see `_watchers`)
        this.r15.strings++;
      }
      // the spires (over the Slot, where the road jumps and no string may hang, a pair every 40 m, one each side: a gate of
      // ice the car flies through; elsewhere one every 60 m on alternate sides)
      const slot = s0 === 4880;
      for (let s = s0 + 12, i = 0; s <= s1 + (slot ? 80 : 20); s += slot ? 40 : 60, i++)
        for (const side of slot ? [1, -1] : [i % 2 ? -1 : 1]) {
          const f = this.frame(s / ds),
            r1 = rng(),
            r2 = rng();
          let d = f.hw + 20,
            x = f.p.x + f.r.x * side * d,
            z = f.p.z + f.r.z * side * d,
            g = this.groundAt(x, z, -9),
            y = g < 0.2 ? 0 : g;
          const drop = f.p.y - y;
          // (only where the road is up in the air: elsewhere the ground's own spikes do; over the Slot also on the bank of snow
          //  a few metres under its left side)
          if (drop < (slot ? 3 : 12)) continue;
          const sc = Math.min(7, (drop + 16 + r1 * 12) / 20);
          // (the stand reaches 5.5 of its units out from its middle (its small spikes): kept that far and 3 m more off the deck's
          //  edge, so no spike stands over the road and the camera is never inside one)
          d = f.hw + 5.8 * sc + 3 + r2 * 4;
          x = f.p.x + f.r.x * side * d;
          z = f.p.z + f.r.z * side * d;
          g = this.groundAt(x, z, -9);
          y = g < 0.2 ? 0 : g;
          if (this.roadNear(x, y, y + 22 * sc, z, 5.8 * sc + 1)) continue; // (no spike over any road: the Slot's other route runs beside it)
          // (the stand's two long spires lean apart along its own x: turned so that runs along the road, so neither leans
          //  away from it and both tops stand over the deck's height beside it)
          this.sc.group('dress');
          this.sc.add('icespike_ns', x, y - 0.5, z, Math.atan2(f.r.x, f.r.z) + Math.PI / 2 + (rng() - 0.5) * 0.4, sc);
          this.r15.spires++;
        }
    }
    this._greatArch();
  }

  // THE GREAT ARCH OVER THE SLOT (round 16; the review: over s 4925-4975 "the view ahead is still open sky": what a driver sees
  // there must stand beyond, and high). One strong thing: an arch of the sea's own ice, 4.4 times the road's arches, standing
  // on the frozen sea with its feet 115 m either side, and the circuit and the Slot (side by side again after the chicane, 20 m
  // apart, 52 m over the ice) both pass under it 370 m past the Slot's mouth. Its crown is about 90 m over the deck (at 3.4 times it sat low over the chicane's crest from there): from the
  // straight before the chicane (the review's s 4925-4975, 250-300 m short of it) it stands dead ahead, high in that sky, and
  // the car goes under it coming out of the chicane. (A first try put it 90 m past the mouth: the car was under it by s 4950.) The road's own arch, placed once more (the same instanced draw as every other arch, its
  // drifts in their batch): no new draw. (Its icicles were checked against the decks: the lowest over either road hangs 25 m
  // clear of it; the long ones on the shoulders hang beside the decks, outside both.)
  _greatArch() {
    const M = this.track.marks || {},
      slot = (this.track.routes || []).find((r) => r.name === 'The Slot');
    if (!M.slotA || !slot) return;
    const f = this.frame(M.slotA + 370 / this.track.ds);
    let best = 1e12,
      qx = f.p.x,
      qz = f.p.z;
    for (let i = 0; i < slot.count; i++) {
      const dx = slot.pos[i * 3] - f.p.x,
        dz = slot.pos[i * 3 + 2] - f.p.z,
        d = dx * dx + dz * dz;
      if (d < best) {
        best = d;
        qx = slot.pos[i * 3];
        qz = slot.pos[i * 3 + 2];
      }
    }
    if (best > 40 * 40) return; // (the Slot is not beside the road here: then the arch would not span both)
    const k = 4.4,
      cx = (f.p.x + qx) / 2,
      cz = (f.p.z + qz) / 2,
      X = new Vector3(f.r.x, 0, f.r.z).normalize(),
      Z = new Vector3(f.t.x, 0, f.t.z).normalize(),
      ground = (d) => Math.max(0, this.groundAt(cx + X.x * d, cz + X.z * d, -9));
    // (it stands on the lower of its two feet; on a bank under the other the foot's drift is buried a little deeper)
    const g = Math.min(ground(-26.5 * k), ground(26.5 * k));
    this.sc.group('dress');
    this._iceArch(cx, g + 2.2 * k, cz, X, new Vector3(0, 1, 0), Z, k, 'arch', true);
    this.r16arch = [Math.round(cx), Math.round(g + 2.2 * k), Math.round(cz)];
  }

  // THE EMPTY STRETCHES SEEN FROM THE SEAT (round 14; reviews: s 1140-1380, 4920-4980, 5880-6120 "nothing near the road for
  // 150-250 m"). Looked at on the card: on all three the road is a raised ribbon, 100 m over the snow on the summit descent and
  // 35-50 m over the lake ice by the Leap, so nothing standing on the ground can be seen from a car (two floodlight gantries and
  // three calved bergs were tried and did not show). What a driver sees there is the deck itself: so the course is lit as a
  // night downhill is, a lamp mast on the deck's edge every 50 m, alternating sides (the festival strings' own mast, `garlandpost`,
  // its arm out over the edge and its lantern lit), from the summit down to the Aurora Tube, along the Slot, and from the
  // Leap's landing down to the lake road, where the strings take over at s 6480.
  _watchers() {
    // (round 15: in the start's own district, `lodge`, with its strings and masts: as their own district, 'crevasse', they were
    //  one batch strung over 5 km, never out of view, two more draws at the start line; with the lodge's, which the start line
    //  draws anyway, none. Measured from a fixed camera on the grid: 246 draws in the picture pass -> 244 with round 15's strings
    //  added too)
    const sc = this.sc.group('lodge'),
      ds = this.track.ds;
    this.r14 = 0;
    for (const [s0, s1] of [
      [1140, 1390],
      [4880, 5000],
      [5880, 6140],
    ])
      for (let s = s0, i = 0; s <= s1; s += 50, i++) {
        const f = this.frame(s / ds);
        if (this.airborne(f.u) || this.routeBeside(f.u) || f.n.y < 0.8) continue;
        const k = i % 2 ? 1 : -1,
          d = f.hw + 0.3,
          X = new Vector3(f.r.x * k, f.r.y * k, f.r.z * k),
          Z = new Vector3(f.t.x * k, f.t.y * k, f.t.z * k);
        sc.addBasis('garlandpost', f.p.x + f.r.x * k * d, f.p.y + f.r.y * k * d, f.p.z + f.r.z * k * d, X, f.n, Z, 1, 1, 1);
        this.r14++;
      }
  }

  /** Where the two ice palaces of the Glacier Gate stand (each { x, z, s }): asked by the lake, which keeps its huts, igloos and
   *  penguins off their plinths (the clash audit found huts and igloos standing in a palace's plinth, which is 44 m across). */
  _palaces() {
    const u = this.featU('Glacier Loop', 0),
      base = this.frame(u + 40),
      out = [];
    for (const side of [1, -1]) {
      const x = base.p.x + base.r.x * side * 150,
        z = base.p.z + base.r.z * side * 150;
      if (this._onIce(x, z) && this.occ.free(x, z, 46, 0, 100)) out.push({ x, z, s: side > 0 ? 1.25 : 0.8 });
    }
    return out;
  }
  // ── 5 · Mirror Lake ───────────────────────────────────────────────────
  *_lake() {
    if (spent()) yield;
    const sc = this.sc.group('lake'),
      rng = makeRng(71),
      f = this.feature('Mirror Lake');
    if (spent()) yield;
    const palaces = this._palaces(),
      built = [];
    const put = (prop, n, d0, d1, o = {}) => {
      for (let i = 0, k = 0; i < n * this.density && k < n * 6; k++) {
        const fr = this.frame(f.u0 - 120 + rng() * (f.u1 - f.u0 + 330)),
          side = rng() < 0.5 ? 1 : -1,
          d = fr.hw + rng.range(d0, d1);
        const x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d,
          s = rng.range(...(o.sc || [0.9, 1.3]));
        if (!this._onIce(x, z) || !this.occ.free(x, z, (o.r || 3) * s, 0, 12 * s)) continue;
        if (palaces.some((q) => Math.hypot(x - q.x, z - q.z) < 46 * q.s + (o.r || 3) * s)) continue;
        // (and off each other: an igloo stood inside the wreck's hull, drifts in the middle of her deck)
        const rr = (o.r || 3) * s;
        if (built.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + rr)) continue;
        if ((o.r || 3) >= 3) built.push({ x, z, r: rr });
        // (`kinds`: one of several props, picked as a tint was: the same draw of the dice, so nothing moves)
        if (o.kinds) {
          const yaw = rng() * 6.283;
          sc.add(rng.pick(o.kinds), x, 0, z, yaw, s, null);
        } else sc.add(prop, x, 0, z, rng() * 6.283, s, o.tints ? rng.pick(o.tints) : null);
        i++;
      }
    };
    if (spent()) yield;
    yield;
    put('fishhut', 90, 14, 260, { kinds: FISHHUTS });
    if (spent()) yield;
    yield;
    put('igloo', 30, 30, 300, { r: 4 });
    if (spent()) yield;
    yield;
    put('penguin', 220, 8, 160, { r: 0.6, sc: [0.8, 1.4] });
    if (spent()) yield;
    yield;
    put('lantern', 60, 6, 120, { r: 1 });
    if (spent()) yield;
    yield;
    put('bonfire', 8, 40, 200, { r: 4 });
    if (spent()) yield;
    yield;
    put('wreck', 3, 150, 380, { r: 20, sc: [1.2, 1.8] });
    if (spent()) yield;
    yield;
    put('iceberg', 26, 240, 700, { r: 22, sc: [0.8, 2.6] });
    if (spent()) yield;
    yield;
    put('drift', 160, 10, 500, { r: 1, sc: [1, 4] });
    if (spent()) yield;
    yield;
    for (const t of [0.15, 0.45, 0.8]) {
      if (spent(SL[23])) yield;
      this._hover(f.u0 + (f.u1 - f.u0) * t, t === 0.45 ? 1 : -1, 26, 5);
    }
    if (spent()) yield;
    this._camps(sc, palaces, built);
    if (spent()) yield;
    yield;
    for (let u = f.u0, st = this.frame((f.u0 + f.u1) / 2).hw > 20 ? 44 : 30; u < f.u1; u += st) {
      if (spent(SL[6])) yield;
      const fr = this.frame(u);
      this._garland(sc, fr);
    }
    // (round 14: and back along the causeway out from the west shore, from s 6480, the same spacing: the festival's strings
    //  begin where the road leaves the land, over the fishermen's camps. The road there runs 8 m over the ice behind its
    //  barrier, so nothing on the ice is seen from the seat: only what rises over the road is.)
    for (let u = f.u0 - 44, U = 6480 / this.track.ds; u >= U; u -= 44) {
      if (spent(SL[6])) yield;
      this._garland(sc, this.frame(u));
    }
  }

  // THE ICE-FISHING CAMPS ON THE ROAD OUT ONTO THE LAKE (round 14; the reviews: s 6480-6960, "nothing stands near the road for
  // ~500 m", the road crossing bare ice to the lake's garlands). The road out from the west shore is the lake's ice road, and
  // the people who drive it in winter are the fishermen: their huts stand in camps off it, each camp a lane of trodden snow
  // running out from the road with the huts along both sides, doors and fishing holes to the lane, a lantern at the lane's
  // mouth each side and a fire at its end where they meet. Four camps, alternating sides, 120 m apart, the first huts 12 m
  // off the road's edge: placed, not strewn (the strewn huts of the lake proper are 14-260 m out, at any angle).
  _camps(sc, palaces, built) {
    const ds = this.track.ds,
      at = [
        [6530, 1],
        [6650, -1],
        [6770, 1],
        [6890, -1],
      ];
    let n = 0;
    for (const [s, k] of at) {
      const fr = this.frame(s / ds);
      if (this.airborne(fr.u) || this.routeBeside(fr.u)) continue;
      const R = [fr.r.x * k, fr.r.z * k], // (out from the road)
        T = [fr.t.x, fr.t.z],
        L = Math.hypot(...R),
        Tl = Math.hypot(...T),
        out = [R[0] / L, R[1] / L],
        along = [T[0] / Tl, T[1] / Tl],
        p0 = [fr.p.x + out[0] * fr.hw, fr.p.z + out[1] * fr.hw], // (the road's edge)
        P = (d, a) => [p0[0] + out[0] * d + along[0] * a, p0[1] + out[1] * d + along[1] * a],
        // (not `occ.free`: its cells are 16 m and the causeway 8 m over the ice fills them out to 25 m from its edge; these places
        //  are beside this road by construction, and a camp is not put where another route runs beside it)
        ok = (x, z, r) =>
          this._onIce(x, z) && !palaces.some((q) => Math.hypot(x - q.x, z - q.z) < 46 * q.s + r) && !built.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + r),
        yawTo = (v) => Math.atan2(v[0], v[1]); // (a hut's door and hole are on its +z)
      // the huts: three each side of the lane, 10 m apart up it, 6.5 m either side of its middle, door to the lane
      for (let i = 0; i < 3; i++)
        for (const sd of [-1, 1]) {
          const d = 12 + i * 10 + (sd > 0 ? 1.5 : 0),
            [x, z] = P(d, sd * 6.5);
          if (!ok(x, z, 3.2)) continue;
          const face = [-along[0] * sd, -along[1] * sd];
          sc.add(FISHHUTS[(n + i * 2 + (sd > 0 ? 1 : 0)) % 4], x, 0, z, yawTo(face) + ((i * 37 + n * 11) % 9) * 0.012 - 0.05, 1, null);
          built.push({ x, z, r: 3.2 });
        }
      // a lantern each side of the lane's mouth, facing the road, and the fire at the lane's end; and the camp's beacon, a
      // lamp on a 14 m mast at the lane's mouth (to find the camp in a whiteout), the one part of a camp seen over the barrier
      for (const sd of [-1, 1]) {
        const [x, z] = P(7, sd * 3.2);
        if (ok(x, z, 1)) sc.add('lantern', x, 0, z, yawTo([-out[0], -out[1]]), 1, null);
      }
      {
        const [x, z] = P(5, -4.5);
        if (ok(x, z, 1)) sc.add('garlandpost', x, 0, z, yawTo(out) - Math.PI / 2, 1, null, 1.4);
      }
      const [fx, fz] = P(42, 0);
      if (ok(fx, fz, 4)) {
        sc.add('bonfire', fx, 0, fz, n * 1.3, 1, null);
        built.push({ x: fx, z: fz, r: 4 });
      }
      n++;
    }
  }

  // ── 6 · Glacier Gate ──────────────────────────────────────────────────
  *_glacier() {
    if (spent()) yield;
    const sc = this.sc.group('glacier'),
      rng = makeRng(81),
      f = this.feat('Glacier Loop', 0.5),
      u = this.featU('Glacier Loop', 0);
    if (spent()) yield;
    if (spent()) yield;
    const palaces = this._palaces();
    for (const p of palaces) sc.add('icepalace', p.x, -2, p.z, rng() * 6, p.s);
    if (spent()) yield;
    for (let i = 0; i < 90 * this.density; i++) {
      if (spent(SL[8])) yield;
      const a = rng() * 6.283,
        d = rng.range(40, 330),
        x = f.p.x + Math.cos(a) * d,
        z = f.p.z + Math.sin(a) * d,
        s = rng.range(0.8, 2.6);
      if (palaces.some((q) => Math.hypot(x - q.x, z - q.z) < 46 * q.s + 5 * s)) continue; // (not through a palace's plinth)
      if (this._onIce(x, z) && this.occ.free(x, z, 5 * s, 0, 24 * s)) sc.add(ICESPIKES[Math.abs(Math.round(x * 3 + z * 7)) % 4], x, 0, z, a, s);
    }
    if (spent()) yield;
    for (const k of [-50, -24]) {
      if (spent(SL[9])) yield;
      if (this.routeBeside(u + k)) continue;
      const fr = this.frame(u + k),
        q = fr.hw < 9.5 ? 0.66 : (fr.hw + 12) / 26;
      this._iceArch(fr.p.x, fr.p.y - (3 * q) / 0.66, fr.p.z, fr.r, fr.n, fr.t, q);
    }
    if (spent()) yield;
    this._hover(u - 20, 1, 40, 14);
    if (spent()) yield;
    this._hover(this.featU('Glacier Loop', 1) + 20, -1, 40, 14);
    if (spent()) yield;
    yield;
  }

  // ── 7 · the lift line ─────────────────────────────────────────────────
  // THE TOWERS UNDER THE CHAIRLIFT CLIMB (FRO-3, FROST-G18; props/climb.js says what they are and why). Every 48 m up the climb,
  // where the deck is more than 9 m over the snow, and never within 8 m of a hoop (the hoops reach 10.4 m out from the middle of
  // the deck, the columns stand 11.5 m out): one tower built to its own height, its feet on the lower of the two grounds under
  // its columns (the other footing goes into the slope), turned to the climb; the haul rope from each tower's sheaves to the
  // next. All of them one mesh (and one of their lamps): no shadow of their own on the deck but the towers cast.
  *_climb() {
    if (spent()) yield;
    const t = this.track,
      f = this.feature('Chairlift Climb'),
      u0 = Math.floor(f.u0) + 4,
      u1 = Math.ceil(this.featU('Chairlift Climb', 1)) + 150,
      gates = [];
    {
      let last = -100;
      for (let i = u0 - 20; i < u1 + 20; i++) {
        const fl = t.flags[i];
        if (!(fl & FLAG.SURFACE)) continue;
        if ((fl & FLAG.GATES || fl & FLAG.LAUNCH) && i - last >= 10) {
          gates.push(i);
          last = i;
        }
      }
    }
    const s = new Geo(),
      g = new Geo(),
      towers = [];
    for (let u = u0; u < u1; u += 2) {
      if (spent(SL[3])) yield;
      if (towers.length && u - towers[towers.length - 1].u < 24) continue;
      if (gates.some((q) => Math.abs(q - u) < 4)) continue;
      const fr = this.frame(u);
      if (fr.kc > 1e-3 || fr.n.y < 0.75) continue;
      const top = fr.p.y - 1.25 - Math.abs(fr.r.y) * 6.6 - Math.abs(fr.t.y) * 1.6,
        X = new Vector3(fr.t.z, 0, -fr.t.x).normalize(),
        gl = this.groundAt(fr.p.x - X.x * CLIMB.X, fr.p.z - X.z * CLIMB.X, -999),
        gr = this.groundAt(fr.p.x + X.x * CLIMB.X, fr.p.z + X.z * CLIMB.X, -999),
        g0 = Math.min(gl, gr);
      if (g0 < -900 || top - g0 < 9) continue;
      // (nor where the Low Road climbs its headwall beside the column: its own hoops reach 10.4 m out from its middle)
      const lx = fr.p.x - X.x * CLIMB.X,
        lz = fr.p.z - X.z * CLIMB.X,
        rx = fr.p.x + X.x * CLIMB.X,
        rz = fr.p.z + X.z * CLIMB.X;
      let nearL = false,
        nearR = false;
      for (const r of t.routes || []) {
        if (!r.pos) continue;
        for (let j = 0; j < r.pos.length / 3; j++) {
          const px = r.pos[j * 3],
            py = r.pos[j * 3 + 1],
            pz = r.pos[j * 3 + 2];
          if (py < g0 + 4 || py > top + 2) continue;
          if (Math.hypot(px - lx, pz - lz) < 22) nearL = true;
          if (Math.hypot(px - rx, pz - rz) < 22) nearR = true;
        }
      }
      if (nearL && nearR) continue;
      const one = nearL ? 1 : nearR ? -1 : 0; // (a hammerhead pier on the free side, where the other has no room)
      const slope = fr.t.y / Math.hypot(fr.t.x, fr.t.z),
        ry = Math.atan2(fr.t.x, fr.t.z),
        H = top - g0,
        D = fr.p.y - top;
      const ts = new Geo(),
        tg = new Geo();
      climbTower(ts, tg, H, D, slope, false, one);
      s.add(ts.build(false), [1, 1, 1], fr.p.x, g0, fr.p.z, 0, ry, 0);
      if (!tg.empty) g.add(tg.build(false), [1, 1, 1], fr.p.x, g0, fr.p.z, 0, ry, 0);
      // (where the rope runs over this tower's sheaves, in the world)
      const yR = g0 + H + D + CLIMB.head - 1.2 - 1.5 + 0.16,
        cs = Math.cos(ry),
        sn = Math.sin(ry);
      towers.push({ u, rope: [-1.2, 1.2].map((x) => [fr.p.x + x * cs, yR, fr.p.z - x * sn]) });
    }
    // the haul rope, up and down, between each tower and the next
    s.surf('iron');
    for (let i = 0; i + 1 < towers.length; i++)
      for (let k = 0; k < 2; k++) {
        const a = towers[i].rope[k],
          b = towers[i + 1].rope[k],
          N = 10;
        let p = a;
        for (let j = 1; j <= N; j++) {
          const q = j / N,
            c = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - 0.9 * 4 * q * (1 - q), a[2] + (b[2] - a[2]) * q],
            dx = c[0] - p[0],
            dy = c[1] - p[1],
            dz = c[2] - p[2],
            L = Math.hypot(dx, dy, dz);
          s.add(
            new CylinderGeometry(0.045, 0.045, L, 5, 1),
            0x1e2128,
            (p[0] + c[0]) / 2,
            (p[1] + c[1]) / 2,
            (p[2] + c[2]) / 2,
            Math.atan2(dz, dy),
            0,
            -Math.asin(dx / L),
          );
          p = c;
        }
      }
    s.surf(null);
    if (spent()) yield;
    // (drawn only within 1300 m: the start line sees the climb 1.6-1.9 km off, and there it cost six draws and thirty thousand
    //  triangles, shadows and all, for a few grey threads in the haze)
    for (const [geo, mat] of [
      [s, this.propMat],
      [g, this.glowMat],
    ]) {
      if (geo.empty) continue;
      const m = new InstancedMesh(geo.build(false), mat, 1);
      m.name = 'climbtowers';
      m.setMatrixAt(0, new Matrix4());
      m.castShadow = mat === this.propMat;
      m.receiveShadow = mat === this.propMat;
      m.computeBoundingSphere();
      const c = m.boundingSphere.center.clone(),
        lod = new LOD();
      lod.position.copy(c);
      m.position.copy(c).negate();
      m.updateMatrix();
      m.matrixAutoUpdate = false;
      lod.addLevel(m, 0);
      lod.addLevel(new Object3D(), 1300);
      this.group.add(lod);
    }
    this.climbTowers = towers.map((q) => q.u);
  }

  *_lift() {
    if (spent()) yield;
    const sc = this.sc.group('lift'),
      f = this.feature('Chairlift Climb');
    if (spent()) yield;
    const u0 = f.u0 - 20,
      u1 = this.featU('Powder Rollers', 0) - 30;
    if (spent()) yield;
    // THE CARS KEEP CLEAR OF THE ROAD. (The owner's rule: what moves needs the space it moves into. The top of the line was drawn
    // in to 13 m off the edge of the climb where the road stands 45 m up on its viaduct: the top tower stood in the hole under
    // the deck's edge and the cars came round the bull wheel beside the piers.) The line stands further out at its top end, as
    // far as it must (10 m at a time), until no part of it is within 14 m of the road's edge where the road is higher than the
    // cars' feet there (11.3 m under the cable's top, which is 31.7 m over the tower's foot).
    const T = this.track,
      roadNear = (x, z, y) => {
        for (let j = 0; j < T.count; j += 2) {
          const dx = T.pos[j * 3] - x,
            dz = T.pos[j * 3 + 2] - z;
          if (dx * dx + dz * dz > 3600 || T.pos[j * 3 + 1] < y) continue;
          if (Math.hypot(dx, dz) < this.frame(j).hw + 14) return true;
        }
        return false;
      };
    const sideAt = (u, o) => {
        const fr = this.frame(u),
          d = fr.hw + 30 + (o * (u - u0)) / (u1 - u0);
        return [fr.p.x + fr.r.x * d, fr.p.z + fr.r.z * d];
      },
      arcOf = (o) => {
        const [ax, az] = sideAt(u0, o),
          [bx, bz] = sideAt(u1, o),
          [mx, mz] = sideAt((u0 + u1) / 2, o),
          cx = 2 * mx - 0.5 * ax - 0.5 * bx,
          cz = 2 * mz - 0.5 * az - 0.5 * bz;
        return (t) => [(1 - t) * (1 - t) * ax + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) * (1 - t) * az + 2 * t * (1 - t) * cz + t * t * bz];
      };
    let out = 0;
    for (; out < 80; out += 10) {
      if (spent(SL[10])) yield;
      const arc = arcOf(out);
      let clear = true;
      for (let k = 0; k <= 50 && clear; k++) {
        const [x, z] = arc(k / 50);
        if (roadNear(x, z, this.groundAt(x, z) + 31.7 - 11.3 - 3)) clear = false;
      }
      if (clear) break;
    }
    this.stats.liftOut = out;
    const pts = [],
      side = (u) => {
        const fr = this.frame(u),
          d = fr.hw + 30 + (out * (u - u0)) / (u1 - u0);
        return new Vector3(fr.p.x + fr.r.x * d, 0, fr.p.z + fr.r.z * d);
      },
      A = side(u0),
      B = side(u1),
      M = side((u0 + u1) / 2),
      C = M.clone().multiplyScalar(2).addScaledVector(A, -0.5).addScaledVector(B, -0.5), // (the arc passes through M)
      at = (t) => new Vector3((1 - t) * (1 - t) * A.x + 2 * t * (1 - t) * C.x + t * t * B.x, 0, (1 - t) * (1 - t) * A.z + 2 * t * (1 - t) * C.z + t * t * B.z),
      NP = 400,
      path = [];
    for (let k = 0; k <= NP; k++) {
      const q = at(k / NP);
      path.push({ x: q.x, z: q.z, d: k ? path[k - 1].d + Math.hypot(q.x - path[k - 1].x, q.z - path[k - 1].z) : 0 });
    }
    const total = path[NP].d,
      spans = Math.max(1, Math.round(total / 70)),
      stand = (k) => {
        if (k < 0 || k > NP) return false;
        const q = path[k],
          y = this.groundAt(q.x, q.z);
        // (clear of the road: its edge at least 9 m off in plan wherever it is within the tower's height; the coarse grid of
        //  `occ.free` turned away every tower on the last stretch, where the line runs 20 m off the road, and left a 200 m span)
        for (let j = 0; j < T.count; j += 2) {
          const dx = T.pos[j * 3] - q.x,
            dz = T.pos[j * 3 + 2] - q.z,
            ry = T.pos[j * 3 + 1];
          if (dx * dx + dz * dz < 2500 && ry > y - 12 && ry < y + 40 && Math.hypot(dx, dz) < this.frame(j).hw + 9) return false;
        }
        ks.push(k);
        return true;
      },
      ks = [];
    for (let n = 0, k = 0; n <= spans; n++) {
      if (spent(SL[10])) yield;
      const want = (total * n) / spans;
      while (k < NP && path[k].d < want) k++;
      // (here, or as near along the line as a tower can stand: up to a quarter of a span either way)
      const reach = Math.max(2, Math.round((NP / spans) * 0.25));
      for (let o = 0; o <= reach; o++) if (stand(k + o) || (o && stand(k - o))) break;
    }
    // A SPAN OVER A BROW GETS A TOWER IN IT. (The motion audit: a car went 46 % into the snow where the line climbs 66 m in one
    // span over a hill that bulges up between its towers; no sag is little enough for that.) Where the straight line from tower
    // to tower brings the cars (11.3 m under the cable's top, 1.5 m clear) into the snow, a tower is put where it is worst.
    for (let pass = 0; pass < 6; pass++) {
      if (spent(SL[10])) yield;
      ks.sort((a, b) => a - b);
      let add = -1;
      for (let i = 0; i + 1 < ks.length && add < 0; i++) {
        const A = path[ks[i]],
          B = path[ks[i + 1]],
          ya = this.groundAt(A.x, A.z) + 31.7,
          yb = this.groundAt(B.x, B.z) + 31.7;
        let worst = 0,
          wk = -1;
        for (let k = ks[i] + 1; k < ks[i + 1]; k++) {
          const t = (k - ks[i]) / (ks[i + 1] - ks[i]),
            q = path[k],
            short = this.groundAt(q.x, q.z) + 1.5 + 11.3 - (ya + (yb - ya) * t);
          if (short > worst) {
            worst = short;
            wk = k;
          }
        }
        if (wk < 0) continue;
        for (let o = 0; o < 8 && add < 0; o++)
          for (const kk of o ? [wk + o, wk - o] : [wk]) if (add < 0 && kk > ks[i] + 4 && kk < ks[i + 1] - 4 && stand(kk)) add = kk;
      }
      if (add < 0) break;
    }
    ks.sort((a, b) => a - b);
    for (const k of ks) {
      const q = path[k],
        y = this.groundAt(q.x, q.z),
        a = path[Math.max(0, k - 2)],
        b = path[Math.min(NP, k + 2)];
      sc.add('liftpylon', q.x, y, q.z, Math.atan2(b.x - a.x, b.z - a.z), 1);
      pts.push(new Vector3(q.x, y + 30.4, q.z));
    }
    if (spent()) yield;
    this.liftLine = pts;
    // the cable itself: both sides, tower to tower, on top of the sheaves, sagging between them; a span sags less where the
    // cars (11.3 m under the cable's top) would come within 1.5 m of the snow under them
    const sags = (this.liftSag = []);
    for (let k = 0; k + 1 < pts.length; k++) {
      const a = pts[k],
        b = pts[k + 1],
        Z = b.clone().sub(a),
        len = Z.length();
      Z.multiplyScalar(1 / len);
      const X = new Vector3(Z.z, 0, -Z.x).normalize(),
        Y = new Vector3().crossVectors(Z, X);
      let S = LIFT_SAG;
      for (let f = 0.05; f < 0.96; f += 0.05)
        for (const sd of [-5, 5]) {
          const x = a.x + (b.x - a.x) * f - X.x * sd,
            z = a.z + (b.z - a.z) * f - X.z * sd,
            room = a.y + (b.y - a.y) * f + 1.3 - 11.3 - 1.5 - this.groundAt(x, z);
          S = Math.min(S, Math.max(0.15, room / (4 * f * (1 - f))));
        }
      sags.push(S);
      for (const sd of [-5, 5])
        sc.addBasis('liftcable', (a.x + b.x) / 2 - X.x * sd, (a.y + b.y) / 2 + 1.3, (a.z + b.z) / 2 - X.z * sd, X, Y, Z, 1, S / LIFT_SAG, len + 0.2);
    }
    // the sheave trains: at each tower, both ends of its arm, tilted to the mean of the cable's slope in and out (a rocker swings
    // to its cable), turned along it; the tops of their sheaves are under the cable where it lies over the tower
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 1)],
        c = pts[Math.min(pts.length - 1, k + 1)],
        p = pts[k],
        dir = new Vector3(c.x - a.x, 0, c.z - a.z).normalize(),
        sl = (q, r) => Math.atan2(r.y - q.y, Math.hypot(r.x - q.x, r.z - q.z) || 1),
        pitch = k === 0 ? sl(p, c) : k === pts.length - 1 ? sl(a, p) : (sl(a, p) + sl(p, c)) / 2,
        Z = new Vector3(dir.x * Math.cos(pitch), Math.sin(pitch), dir.z * Math.cos(pitch)),
        X = new Vector3(dir.z, 0, -dir.x),
        Y = new Vector3().crossVectors(Z, X);
      // (the two end towers carry the bull wheel the cable turns round instead: the cars go up one side and down the other)
      if (k === 0 || k === pts.length - 1) {
        sc.add('liftwheel', p.x, p.y, p.z, Math.atan2(dir.x, dir.z), 1);
        // (and the station round it: its +z away from the line)
        const s = k === 0 ? -1 : 1;
        sc.add('liftstation', p.x, p.y - 30.4, p.z, Math.atan2(dir.x * s, dir.z * s), 1);
        sc.add('liftframe', p.x, p.y - 30.4, p.z, Math.atan2(dir.x * s, dir.z * s), 1);
        (this.liftEnds ||= []).push(p.x, p.z);
      } else for (const sd of [-5, 5]) sc.addBasis('liftsheave', p.x - X.x * sd, p.y + 0.36, p.z - X.z * sd, X, Y, Z);
    }
    yield;
    this._line('pine', u0, u1, 3, 44, { rng: makeRng(5), jitter: 60, sc: [0.9, 2.1], r: 2 });
    if (spent()) yield;
    yield;
  }

  // ── 8 · Timberline ────────────────────────────────────────────────────
  *_village() {
    if (spent()) yield;
    const sc = this.sc.group('timberline'),
      rng = makeRng(91);
    if (spent()) yield;
    const a = this.feat('Powder Rollers', 0.5),
      b = this.feat('Timber Slalom', 0.5);
    if (spent()) yield;
    for (const c of [a, b]) {
      if (spent(SL[11])) yield;
      const r = this._around(this.land, c.p.x, c.p.z, 300, 300);
      yield* this._strewSteps(r, rng, 60, 'chalet', { min: 100, r: 7, slopeMax: 7, sc: [0.9, 1.5] });
      yield* this._strewSteps(r, rng, 30, 'snowman', { min: 100, r: 2, slopeMax: 5 });
      yield* this._strewSteps(r, rng, 50, 'lantern', { min: 100, r: 1, slopeMax: 7 });
    }
    if (spent()) yield;
    const pr = this.feature('Powder Rollers'),
      ts = this.feature('Timber Slalom');
    if (spent()) yield;
    for (const t of [0.1, 0.5, 0.9]) {
      if (spent(SL[12])) yield;
      this._hover(pr.u0 + (pr.u1 - pr.u0) * t, 1, 28, 10);
      this._hover(pr.u0 + (pr.u1 - pr.u0) * t + 12, -1, 28, 10);
    }
    if (spent()) yield;
    for (let u = pr.u0 - 130; u < pr.u1 + 180; u += 30) {
      if (spent(SL[13])) yield;
      const fr = this.frame(u);
      this._garland(sc, fr);
    }
    if (spent()) yield;
    this._line('lantern', ts.u0, ts.u1, 6, 4, { face: true });
    if (spent()) yield;
    yield;
    this._line('pine', ts.u0 - 30, ts.u1 + 20, 2, 8, { rng, jitter: 30, sc: [1.0, 2.4], r: 2 });
    if (spent()) yield;
    yield;
  }

  // ── the open stretches the driver saw nothing in ──────────────────────
  // (The driver's-seat reviews of 13 December, FRO-3/4/5 and FROST-G4/G5: five stretches of 150-400 m with nothing within a
  //  hundred metres of the road. In most of them the road is high in the air: forty to a hundred metres over the snow at the
  //  foot of the summit and up the lift, fifty over the frozen sea through the Slot and down to the lake. So what fills them
  //  stands on the ground or the ice BELOW the road and is big enough to be seen from it: under the summit, boulders and
  //  the great spikes of ice that grow out of the snow there, and drifts; over the sea, stands of ice spikes and bergs frozen
  //  in; up the lift and into the Powder Rollers, the timberline: groves of pines, and chalets with their lanterns where the
  //  ground comes up to the road. All props the world already draws, placed where the ground (or the ice) really is and
  //  only where the occupancy is free, so no new kind of draw.)
  *_dress() {
    if (spent()) yield;
    const rng = makeRng(131),
      M = this.track.marks || {},
      sp = this.feature('Summit Spiral'),
      cv = this.feature('Crevasse Leap'),
      // (one prop every `step` along the road on each side, `d0`..`d1` m out from its edge, standing on the land, or on the
      //  sea's ice at 0 where there is no land (`ice`), never on nothing)
      put = (
        zone,
        kinds,
        u0,
        u1,
        step,
        d0,
        d1,
        { sc = [1, 1], r = 3, height = 14, ice = false, land = true, face = false, sink = 0, grp = null, below = 1 } = {},
      ) => {
        let n = 0;
        for (let u = u0; u < u1; u += step)
          for (const side of [1, -1]) {
            const f = this.frame(u + (rng() - 0.5) * step),
              d = f.hw + d0 + rng() * (d1 - d0),
              x = f.p.x + f.r.x * side * d,
              z = f.p.z + f.r.z * side * d,
              g = this.groundAt(x, z, -9),
              onIce = g < 0.2;
            if ((onIce && !ice) || (!onIce && !land)) continue;
            const y = onIce ? 0 : g,
              s = sc[0] + rng() * (sc[1] - sc[0]);
            if (y > f.p.y - below) continue; // (nothing up beside the road where it runs low: only below it)
            if (!this.occ.free(x, z, r * s, y + 1, y + height * s)) continue;
            const nm = Array.isArray(kinds) ? kinds[Math.floor(rng() * kinds.length)] : kinds;
            // (one district for all of them, one kind of spike, the bergs with the world's own bergs: each new batch is draws at
            //  the start line, which has these stretches in view far off; a district a stretch, four kinds of spike, cost 13)
            void zone;
            this.sc.group(grp || (nm === 'iceberg' ? 'horizon' : 'dress'));
            this.sc.add(nm, x, y - sink, z, face ? Math.atan2(-f.r.x * side, -f.r.z * side) : rng() * 6.283, s);
            n++;
          }
        return n;
      },
      stats = (this.dressed = {});
    if (spent()) yield;
    if (sp) {
      // (G5: s 1140-1260, the road a hundred metres over the snow at the summit's foot)
      stats.g5 = put('g5', 'icespike_ns', sp.u1 - 80, sp.u1 + 30, 9, 20, 140, { sc: [2, 4.2], r: 5, height: 24 });
    }
    if (spent()) yield;
    if (M.slotA)
      stats.fro4 =
        put('fro4', 'icespike_ns', M.slotA - 30, M.slotA + 70, 8, 15, 150, { sc: [2, 4.5], r: 5, height: 24, ice: true }) +
        put('fro4', 'iceberg', M.slotA - 30, M.slotA + 70, 40, 90, 220, { sc: [0.8, 1.6], r: 22, height: 14, ice: true, land: false, sink: 2 }); // (FRO-4: s 4920-5040)
    if (spent()) yield;
    if (cv)
      stats.g4 =
        put('g4', 'icespike_ns', cv.u1 + 10, cv.u1 + 160, 8, 15, 150, { sc: [1.6, 4], r: 5, height: 24, ice: true }) +
        put('g4', 'iceberg', cv.u1 + 10, cv.u1 + 160, 45, 90, 220, { sc: [0.8, 1.5], r: 22, height: 14, ice: true, land: false, sink: 2 }) +
        put('g4', 'boulder', cv.u1 + 10, cv.u1 + 160, 6, 8, 80, { sc: [1.2, 3], r: 6, height: 8 }); // (G4: s 5880-6120)
    if (spent()) yield;
    // (FRO-3, FRO-5: up the lift and into the Powder Rollers the road runs 30-120 m over the snow, and groves and chalets put
    //  below it were seen from the drone but not from the car, while they cost 20 draws and 60 thousand triangles at the start
    //  line, which sees that end of the lap: left out. What would be seen there is something at the road's own height.)
    // (FRO-3 now has the climb's towers, `_climb`. FRO-5, s 9300-9540: the road is back down, 3-10 m over the snow, and the
    //  village was all strewn at least 100 m off it: so the near edge of Timberline comes up to the road here, into the
    //  village's own batches (no new draw): chalets 22-50 m off it facing it, a lantern on each side every 24 m, snowmen,
    //  pines in clumps behind, and two garlands across.)
    const U0 = 4645,
      U1 = 4775;
    if (spent()) yield;
    stats.fro5 =
      put('fro5', 'chalet', U0, U1, 34, 20, 46, { sc: [0.9, 1.25], r: 8, height: 10, face: true, grp: 'timberline', below: -2 }) +
      put('fro5', 'lantern', U0, U1, 12, 3.5, 5, { r: 1, height: 5, face: true, grp: 'timberline', below: -2 }) +
      put('fro5', 'snowman', U0, U1, 26, 10, 30, { r: 2, height: 3, grp: 'timberline', below: -2 }) +
      put('fro5', ['pine', 'pine_b', 'pine_c'], U0, U1, 7, 30, 90, { sc: [1.0, 2.2], r: 3, height: 16, grp: 'woods', below: -2 });
    if (spent()) yield;
    for (const u of [U0 + 25, U0 + 95]) this._garland(this.sc.group('timberline'), this.frame(u));
    yield;
  }

  // ── forests below the tree line, everywhere ───────────────────────────
  *_forest() {
    if (spent()) yield;

    this.sc.group('forest');
    if (spent()) yield;
    yield;
    const rng = makeRng(101),
      b = this.track.bounds;
    if (spent()) yield;
    const grove = (x, z) => fbm3(x * 0.0035, 4.4, z * 0.0035, 3) > 0.47;
    if (spent()) yield;
    for (let j = 0; j < 4; j++) {
      if (spent(SL[24])) yield;
      for (let i = 0; i < 3; i++) {
        if (spent()) yield;
        this.sc.group('forest' + i + j);
        const w = (b.maxX - b.minX + 1000) / 3,
          d = (2400 + 300) / 4;
        const reg = this.land.region(b.minX - 500 + i * w, b.minX - 500 + (i + 1) * w, b.minZ - 300 + j * d, b.minZ - 300 + (j + 1) * d);
        yield* this._strewSteps(reg, rng, 300, 'pine', { min: 3, max: 250, sc: [0.9, 2.3], r: 2, slopeMax: 11, where: grove });
        yield* this._strewSteps(reg, rng, 26, 'boulder', { min: 3, sc: [0.6, 2.2], r: 6, slopeMax: 20 });
        yield* this._strewSteps(reg, rng, 50, 'drift', { min: 3, sc: [1, 3], r: 1, height: 2, slopeMax: 6 });
      }
    }
  }

  /**
   * An arch of ice over the road. The same half ring it always was, but made of ice the way the lake is: you can see
   * through the clear of it and not through the frost, cracks run in it, its edges catch the light, and from underneath it
   * glows with the sky behind it. Its surface is fluted the way melt carves it, it is heavier at the feet than the crown, and
   * icicles hang from it. All the arches are one draw.
   */
  _iceArch(x, y, z, X, Y, Z, k, set = 'arch', great = false) {
    // (the great arch's own drifts and fallen blocks are part of its ice (below): the road's drift prop is not put under it)
    if (!great) this.sc.addBasis('icearch', x, y, z, X, Y, Z, k, k, k);
    // (where the road is up on its trestles the feet of the arch are too, forty metres over the lake in one place: a column
    //  of ice under each, from the ice, or the ground, up into the snow the foot stands in)
    for (const sd of [-1, 1]) {
      const a = 26.5 * k * sd,
        b = -2.2 * k,
        px = x + X.x * a + Y.x * b,
        py = y + X.y * a + Y.y * b,
        pz = z + X.z * a + Y.z * b,
        g = Math.max(0, this.groundAt(px, pz, 0)) - 1;
      if (py - g > 1.4) this.sc.add('icepier', px, g, pz, sd + px, k, null, py - 0.6 - g, 0, 0, k); // (an arch foot 0.8 m off the snow stood on nothing: the float audit)
    }
    if (!this._archGM) {
      const NA = 52,
        NS = 12,
        R = 26,
        pos = [],
        nor = [],
        uv = [],
        idx = [],
        a0 = -0.16,
        a1 = Math.PI + 0.16;
      // THE GREAT ARCH'S OWN SHAPE (round 17, the review FR3: "one even, round, glossy tube"; its west foot on "a flat angular
      // wedge of a drift"). The same vertices and triangles as the road's arch, with a second position and normal for each
      // (`aPos2`, `aNor2`): the instance flagged great (`iGreat`) draws those, every other draws the first, so the one draw
      // and its triangles stay as they were. Weathered glacier ice: the section swells and pinches along the span (heavy
      // feet, a crown half their thickness, a waist on one shoulder), is cut by big flat fracture planes that change at a few
      // stations along it (a shear step where they change), leans a little out of its plane; in the shader it is layered
      // (bands of clear and bubbly ice with thin dirt lines), streaked down the legs by melt, and its facets show. The drifts
      // banked round both feet and the blocks fallen at them are extra parts only the great instance draws (`aKind` 1, 2).
      const gr = makeRng(57),
        STN = [a0 - 0.01, 0.42, 0.86, 1.3, 1.72, 2.18, 2.62, a1 + 0.01],
        planes = STN.slice(1).map(() => [0, 1, 2].map(() => [gr() * 6.2832, gr.range(0.7, 0.9)])),
        blockOf = (a) => {
          let b = 0;
          while (b < STN.length - 2 && a > STN[b + 1]) b++;
          return b;
        },
        greatAt = (a, f) => {
          const ac = Math.max(0, Math.min(Math.PI, a)),
            foot = Math.abs(Math.cos(ac)) ** 2.2,
            sw =
              1 +
              0.11 * Math.sin(a * 3.1 + 0.7) +
              0.07 * Math.sin(a * 7.9 + 2.1) +
              0.05 * Math.sin(a * 13.3 + 4.0) -
              0.22 * Math.exp(-(((a - 2.25) / 0.22) ** 2)),
            r0 = 4.2 * (1 + 0.7 * foot - 0.42 * Math.sin(ac) ** 4) * sw,
            c = Math.cos(f),
            sn = Math.sin(f);
          let rr = r0 * (1 + 0.04 * Math.cos(f * 3 + a * 2.3));
          for (const [phi, d] of planes[blockOf(a)]) {
            const dt = c * Math.cos(phi) + sn * Math.sin(phi);
            if (dt > 0.05) rr = Math.min(rr, (d * r0) / dt);
          }
          const Rc = R + 0.7 * Math.sin(a * 4.1 + 0.3) * Math.sin(ac),
            zc = 1.1 * Math.sin(a * 2.3 + 1.0) * Math.sin(ac),
            rad = Rc + rr * c * (c < 0 ? 1.12 : 1);
          return [Math.cos(a) * rad, Math.sin(a) * rad, zc + rr * sn * 1.15];
        },
        pos2 = [],
        nor2 = [],
        kind = [];
      for (let i = 0; i <= NA; i++) {
        const a = a0 + ((a1 - a0) * i) / NA,
          ac = Math.max(0, Math.min(Math.PI, a)),
          foot = Math.abs(Math.cos(ac)) ** 2.2;
        const r0 = 4.2 * (1 + 0.42 * foot - 0.1 * Math.sin(ac) ** 6) * (1 + 0.07 * Math.sin(a * 7.3 + 1.1) + 0.05 * Math.sin(a * 13.7));
        for (let j = 0; j <= NS; j++) {
          const f = (j / NS) * 6.2832 + 1.5708,
            c = Math.cos(f),
            sn = Math.sin(f),
            rr = r0 * (1 + 0.07 * Math.cos(f * 5 + a * 1.6) + 0.04 * Math.cos(f * 9 - a * 3.1)),
            rad = R + rr * c * (c < 0 ? 1.12 : 1);
          pos.push(Math.cos(a) * rad, Math.sin(a) * rad, rr * sn * 1.15);
          pos2.push(...greatAt(a, f));
          uv.push((a * R) / 13, (j / NS) * 2);
        }
      }
      for (let i = 0; i < NA; i++)
        for (let j = 0; j < NS; j++) {
          const A = i * (NS + 1) + j,
            B = A + 1,
            C = A + NS + 1,
            D = C + 1;
          idx.push(A, C, B, B, C, D);
        }
      // (the normals of a tube: three's own, with the ring's seam closed: the two copies of each vertex along it share one
      //  normal, or a line shows down the ice)
      const tubeNormals = (P) => {
        const tube = new BufferGeometry();
        tube.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        tube.setIndex(idx);
        tube.computeVertexNormals();
        const n = tube.attributes.normal,
          out = [];
        for (let i = 0; i <= NA; i++) {
          const A = i * (NS + 1),
            B = A + NS,
            v = new Vector3(n.getX(A) + n.getX(B), n.getY(A) + n.getY(B), n.getZ(A) + n.getZ(B)).normalize();
          n.setXYZ(A, v.x, v.y, v.z);
          n.setXYZ(B, v.x, v.y, v.z);
        }
        for (let q = 0; q < n.count; q++) out.push(n.getX(q), n.getY(q), n.getZ(q));
        tube.dispose();
        return out;
      };
      nor.push(...tubeNormals(pos));
      nor2.push(...tubeNormals(pos2));
      for (let q = 0; q < pos.length / 3; q++) kind.push(0);
      // icicles under the crown and down the shoulders, no two the same length
      const r = makeRng(41);
      // (root in the ice, wide end up, point down; on the great arch the same icicle rooted in its own underside, and none
      //  of its tips lower than 16 of its units over its middle (70 m) above the two decks, 9.5 units up between x -8 and 14:
      //  25 m clear of both)
      for (let q = 0; q < 19; q++) {
        const a = 0.45 + ((q + r.range(-0.35, 0.35)) / 19) * 2.24,
          len = r.range(2.4, 9) * (0.55 + 0.45 * Math.sin(a)),
          w = len * r.range(0.085, 0.13) + 0.12,
          zo = r.range(-2.2, 2.2),
          cg = new ConeGeometry(w, len, 7, 2);
        cg.rotateX(Math.PI);
        const p2 = greatAt(a, Math.PI + zo * 0.12);
        let len2 = len * 1.15;
        if (p2[0] > -8 && p2[0] < 14) len2 = Math.min(len2, p2[1] + 0.9 - 16);
        len2 = Math.max(0.6, len2);
        const base = pos.length / 3,
          cp = cg.attributes.position,
          cn = cg.attributes.normal,
          cu = cg.attributes.uv;
        for (let v = 0; v < cp.count; v++) {
          const X0 = cp.getX(v),
            Y0 = cp.getY(v),
            Z0 = cp.getZ(v);
          pos.push(X0 + Math.cos(a) * 22.4, Y0 + Math.sin(a) * 22.4 - len / 2 + 0.9, Z0 + zo);
          // (Y0 runs from +len/2 at the root to -len/2 at the tip: scaled to the great one's length, its root 0.9 up in the ice)
          pos2.push(X0 * 1.3, p2[1] + 0.9 - len2 / 2 + (Y0 * len2) / len, Z0 * 1.3 + p2[2]);
          pos2[pos2.length - 3] += p2[0];
          nor.push(cn.getX(v), cn.getY(v), cn.getZ(v));
          nor2.push(cn.getX(v), cn.getY(v), cn.getZ(v));
          uv.push(q * 0.37 + cu.getX(v) * 0.3, cu.getY(v) * 0.6);
          kind.push(0);
        }
        for (let v = 0; v < cg.index.count; v++) idx.push(base + cg.index.getX(v));
        cg.dispose();
      }
      // the great arch's extra parts (`aKind` 1 ice, 2 snow): drawn by it alone (every other instance folds them to a point)
      const extra = (g, kd, uvs = 1) => {
        const base = pos.length / 3,
          p = g.attributes.position,
          n = g.attributes.normal;
        for (let v = 0; v < p.count; v++) {
          pos.push(p.getX(v), p.getY(v), p.getZ(v));
          pos2.push(p.getX(v), p.getY(v), p.getZ(v));
          nor.push(n.getX(v), n.getY(v), n.getZ(v));
          nor2.push(n.getX(v), n.getY(v), n.getZ(v));
          uv.push(p.getX(v) * 0.08 * uvs, p.getZ(v) * 0.08 * uvs + p.getY(v) * 0.05);
          kind.push(kd);
        }
        if (g.index) for (let v = 0; v < g.index.count; v++) idx.push(base + g.index.getX(v));
        else for (let v = 0; v < p.count; v++) idx.push(base + v);
        g.dispose();
      };
      const GY = -2.2; // (the ice the feet stand on, in the arch's own units)
      for (const sd of [-1, 1]) {
        const fx = sd * 26.6;
        // THE DRIFT round the foot: a sheet of snow banked high against the leg and tapering out over the ice, long on the
        // windward side (+z) with low wind ridges along it, short and steep on the lee, scoured into a moat on the leg's
        // inside; its edge a hand under the ice all round (14 x 12 cells, 336 triangles: each copy of the arches' draw carries
        // the great one's extras, folded away, so they are kept few).
        {
          const NX = 14,
            NZ = 12,
            x0 = -12,
            x1 = 14,
            z0 = -11,
            z1 = 17,
            P = [],
            I = [];
          for (let j = 0; j <= NZ; j++)
            for (let i = 0; i <= NX; i++) {
              const lx = x0 + ((x1 - x0) * i) / NX,
                lz = z0 + ((z1 - z0) * j) / NZ,
                // (lx out from the arch's middle, lz along the road: the leg's foot an oval 7.4 by 8.6)
                e = Math.hypot(lx / 7.4, lz / 8.6),
                out = Math.max(0, e - 1) * 7.6,
                L = lz > 0 ? 4.5 + 0.35 * lz : 2.4 + 0.15 * Math.abs(lx),
                n = fbm3(lx * 0.17 + sd * 7, 3.3, lz * 0.17, 3) - 0.5;
              // (a rounded bank, not a cone: high against the leg, rolling off, its outline wandering where it meets the ice)
              let h = (2.1 * (1 + 0.6 * n)) / (1 + (out / L) ** 1.7) - 0.3 + 0.5 * n;
              h += 0.18 * (1 - Math.abs(Math.sin(lx * 1.1 + lz * 0.12 + n * 2))) ** 4 * Math.min(1, Math.max(0, lz / 4)) * Math.exp(-out / 9);
              if (lx * sd < 0) h *= 1 - 0.55 * Math.exp(-out / 1.6); // (the moat on the inside, scoured by the wind under the arch)
              // (and down to the ice well inside the sheet's own edge, so no outline of the grid shows: a hand under it at the edge)
              const edge = Math.min(i, NX - i, j, NZ - j);
              h *= smoothstep((edge - 0.5) / 3);
              if (edge === 0) h = -1.2;
              else if (edge === 1) h = Math.min(h, -0.3);
              // (half a unit down: the sea ice lies up to two metres under the arch's own footing, and a skirt of the sheet stood
              //  on it with straight edges)
              P.push(fx + lx * sd, GY + h - 0.55, lz);
            }
          for (let j = 0; j < NZ; j++)
            for (let i = 0; i < NX; i++) {
              const A = j * (NX + 1) + i,
                B = A + 1,
                C = A + NX + 1,
                D = C + 1;
              if (sd > 0) I.push(A, C, B, B, C, D);
              else I.push(A, B, C, B, D, C);
            }
          const g = new BufferGeometry();
          g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
          g.setIndex(I);
          g.computeVertexNormals();
          extra(g, 2, 2.5);
        }
        // BLOCKS FALLEN from the arch: four broken lumps of its ice, flat-faced, lying half sunk in the drift and the ice
        for (let b = 0; b < 4; b++) {
          const g0 = new IcosahedronGeometry(1, 0),
            p = g0.attributes.position,
            sz = gr.range(0.7, 1.9) * (b < 2 ? 1.3 : 1),
            ang = gr.range(-1.2, 1.2) + (b % 2 ? Math.PI : 0) + (b > 3 ? Math.PI / 2 : 0),
            dd = gr.range(9.5, 15),
            bx = fx + Math.cos(ang) * dd * 0.9,
            bz = Math.sin(ang) * dd,
            sx = gr.range(0.8, 1.5),
            sy = gr.range(0.45, 0.9),
            sz2 = gr.range(0.7, 1.3),
            rot = gr() * 6.28;
          for (let v = 0; v < p.count; v++) {
            const j = 0.75 + 0.5 * fbm3(p.getX(v) * 2 + b, p.getY(v) * 2, p.getZ(v) * 2 + sd, 2);
            let X0 = p.getX(v) * sx * j,
              Z0 = p.getZ(v) * sz2 * j;
            const Y0 = p.getY(v) * sy * j;
            [X0, Z0] = [X0 * Math.cos(rot) - Z0 * Math.sin(rot), X0 * Math.sin(rot) + Z0 * Math.cos(rot)];
            p.setXYZ(v, bx + X0 * sz, GY - 0.1 + Y0 * sz, bz + Z0 * sz);
          }
          const g = g0.toNonIndexed();
          g0.dispose();
          g.computeVertexNormals();
          extra(g, 1);
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      g.setAttribute('aPos2', new BufferAttribute(new Float32Array(pos2), 3));
      g.setAttribute('aNor2', new BufferAttribute(new Float32Array(nor2), 3));
      g.setAttribute('aKind', new BufferAttribute(new Float32Array(kind), 1));
      g.setIndex(idx);
      // (its bounds hold both shapes: the great one leans and its drifts lie further out)
      g.computeBoundingSphere();
      {
        const s2 = new Sphere().setFromPoints(Array.from({ length: pos2.length / 3 }, (_, q) => new Vector3(pos2[q * 3], pos2[q * 3 + 1], pos2[q * 3 + 2])));
        g.boundingSphere.union(s2);
      }
      // (in the vertex shader, both materials: the instance's own shape, the great one's extras folded away elsewhere)
      const VSEL = `#include <begin_vertex>
          vIceUv = uv; vGreat = iGreat; vSnow = step(1.5, aKind); vArch = aPos2;
          if (iGreat > 0.5) transformed = aPos2; else if (aKind > 0.5) transformed = vec3(0.0);`,
        VHEAD =
          '#include <common>\nvarying vec2 vIceUv; varying float vGreat; varying float vSnow; varying vec3 vArch;\nattribute vec3 aPos2; attribute vec3 aNor2; attribute float aKind; attribute float iGreat;';
      const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0, envMapIntensity: 1.7, transparent: true, side: DoubleSide });
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uFrost = { value: frostTexture() };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', VHEAD)
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (iGreat > 0.5) objectNormal = aNor2;')
          .replace('#include <begin_vertex>', VSEL);
        sh.fragmentShader = sh.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec2 vIceUv; uniform sampler2D uFrost; varying float vGreat; varying float vSnow; varying vec3 vArch;',
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
          { vec4 f1 = texture2D(uFrost, vIceUv * 0.5), f2 = texture2D(uFrost, vIceUv * 1.9 + 0.37);
            float frost = clamp(f1.r * 0.85 + f2.r * 0.35 + f2.g * 0.25, 0.0, 1.0);
            vec3 dirt = vec3(0.0); float dk = 0.0;
            if (vGreat > 0.5) {
              // (layers of the glacier: bands of clear and of bubbly ice, wavy, a thin dirt line at each; melt runnels down the legs)
              float ly = vArch.y * 0.62 + 0.35 * sin(vArch.z * 0.45 + vArch.x * 0.13) + f1.g * 0.5;
              float band = fract(ly), lay = floor(ly);
              float bub = 0.5 + 0.5 * sin(lay * 2.7 + 1.3);
              frost = clamp(frost * mix(0.55, 1.15, bub) + (bub - 0.5) * 0.25, 0.0, 1.0);
              dk = (1.0 - smoothstep(0.0, 0.035 + 0.03 * f2.r, abs(band - 0.5))) * (0.35 + 0.4 * fract(lay * 0.37));
              float legs = 1.0 - smoothstep(9.0, 22.0, vArch.y);
              float run = pow(abs(sin(vIceUv.y * 22.0 + f1.b * 2.5 + vIceUv.x * 0.15)), 18.0) * legs;
              frost *= 1.0 - 0.65 * run;
              dirt = vec3(0.34, 0.37, 0.40);
            }
            diffuseColor.rgb = mix(vec3(0.06, 0.33, 0.56), vec3(0.80, 0.94, 1.0), frost);
            diffuseColor.rgb = mix(diffuseColor.rgb, dirt, dk);
            diffuseColor.a = gl_FrontFacing ? mix(0.5, 0.96, frost) : mix(0.3, 0.8, frost);
            diffuseColor.a = max(diffuseColor.a, dk * 0.9);
            totalEmissiveRadiance += diffuseColor.rgb * (gl_FrontFacing ? 0.06 : 0.42) * (1.0 - dk);
            if (vSnow > 0.5) {
              diffuseColor.rgb = vec3(0.90, 0.94, 1.0) * (0.86 + 0.14 * f2.r);
              diffuseColor.a = 1.0;
              totalEmissiveRadiance = vec3(0.0);
            } }`,
          )
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vGreat > 0.5) roughnessFactor = mix(0.32, 0.9, vSnow);')
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
          if (vGreat > 0.5 && vSnow < 0.5) { vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, fn, 0.55)); }
          if (vSnow < 0.5) { float fr = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5); diffuseColor.a = clamp(diffuseColor.a + fr * 0.45, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.97, 1.0), fr * 0.5); }`,
          );
      };
      mat.customProgramCacheKey = () => 'icearch2';
      // (into the shadow maps the same way: each instance its own shape)
      const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
      depth.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', VHEAD).replace('#include <begin_vertex>', VSEL);
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vIceUv; varying float vGreat; varying float vSnow; varying vec3 vArch;',
        );
      };
      depth.customProgramCacheKey = () => 'icearch2depth';
      this._archGM = [g, mat, depth];
      this._arches = {};
    }
    // (one instanced mesh for each SET of arches: the road's, as they always were, and the chute's seven, without shadows. Put in
    //  with the rest they doubled what the start line drew of arches, shadows and all: fifty thousand triangles.)
    let m = this._arches[set];
    if (!m) {
      // (each set its own geometry over the same buffers: only which instance is the great one is its own)
      const g0 = this._archGM[0],
        g = new BufferGeometry();
      for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]);
      g.setIndex(g0.index);
      g.boundingSphere = g0.boundingSphere.clone();
      g.setAttribute('iGreat', new InstancedBufferAttribute(new Float32Array(16), 1));
      m = this._arches[set] = new InstancedMesh(g, this._archGM[1], 16);
      m.count = 0;
      m.castShadow = set !== 'chute';
      m.customDepthMaterial = this._archGM[2];
      m.renderOrder = 3;
      m.matrixAutoUpdate = false;
      this.group.add(m);
    }
    if (m.count >= 16) return;
    if (great) {
      m.geometry.attributes.iGreat.setX(m.count, 1);
      m.geometry.attributes.iGreat.needsUpdate = true;
    }
    m.setMatrixAt(
      m.count++,
      new Matrix4().makeBasis(X.clone().multiplyScalar(k), Y.clone().multiplyScalar(k), Z.clone().multiplyScalar(k)).setPosition(x, y, z),
    );
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }

  _garland(sc, f) {
    if (this.airborne(f.u)) return; // never over the bumps
    const span = (f.hw + 3) * 2,
      prop = span > 64 ? 'garland_w' : span > 38 ? 'garland_m' : 'garland',
      up = span > 64 ? 13 : 10;
    sc.addBasis(prop, f.p.x + f.n.x * up, f.p.y + f.n.y * up, f.p.z + f.n.z * up, f.r, f.n, f.t, span, 1, 1);
    // (its masts: one at each edge of the road, the arm out over the edge to the string's end)
    const d = f.hw + 0.3;
    for (const k of [-1, 1]) {
      const X = new Vector3(f.r.x * k, f.r.y * k, f.r.z * k),
        Z = new Vector3(f.t.x * k, f.t.y * k, f.t.z * k);
      sc.addBasis('garlandpost', f.p.x + f.r.x * k * d, f.p.y + f.r.y * k * d, f.p.z + f.r.z * k * d, X, f.n, Z, 1, up / 10, 1); // (the wide strings' masts the same mast drawn 1.3 times as tall: one draw for both)
    }
  }

  *_horizon() {
    if (spent()) yield;
    const sc = this.sc.group('horizon'),
      rng = makeRng(111),
      b = this.track.bounds;
    if (spent()) yield;
    const cx = (b.minX + b.maxX) / 2,
      cz = (b.minZ + b.maxZ) / 2;
    // The far ranges of the Crossroads lap are terrain, not props: each massif is its own piece of ground, shaped by a height
    // function and shaded the way the hills round the road are (snow by height, rock with its strata wherever it is too steep
    // to hold snow), so no two are alike and none is a cone. The shape is always lopsided: a long back climbing to a crest
    // or a table, and on the far side of it a face that falls away; ridged noise cuts the buttresses and gullies.
    if (spent()) yield;
    // (Always: they were drawn only for a circuit with extras, and any other got 44 `peak`s, five cones of rock each, the one
    //  prototype left on the mountain. The prop is gone; every circuit on this world gets the real ranges.)
    {
      const sm = (x) => {
        x = Math.max(0, Math.min(1, x));
        return x * x * (3 - 2 * x);
      };
      for (let i = 0; i < 11; i++) {
        if (spent(SL[14])) yield;
        const a = (i / 11) * 6.283 + rng.range(-0.16, 0.16),
          r = rng.range(4300, 7400),
          R = rng.range(950, 1550),
          H = rng.range(620, 1180) * (R / 1250),
          yaw = rng() * 6.283,
          kind = i % 3,
          seed = 20 + i * 7.3;
        const mx = cx + Math.cos(a) * r,
          mz = cz + Math.sin(a) * r;
        if (mz > cz + 900 && i % 4) continue;
        const c = Math.cos(yaw),
          sn = Math.sin(yaw);
        const height = (x, z, rr) => {
          const dx = (x - mx) / R,
            dz = (z - mz) / R,
            wx = (fbm3(x * 0.0011 + seed, 3.1, z * 0.0011, 3) - 0.5) * 0.5,
            wz = (fbm3(x * 0.0011, seed + 9.2, z * 0.0011, 3) - 0.5) * 0.5;
          const u = dx * c + dz * sn + wx,
            v = -dx * sn + dz * c + wz;
          const back = sm((u + 0.95) / 1.25),
            face = 1 - sm((u - 0.3) / (kind === 1 ? 0.42 : 0.15)),
            across = Math.pow(Math.max(0, 1 - v * v * (kind === 2 ? 1.25 : 1.9)), 0.8);
          let h = Math.pow(back, kind === 2 ? 0.5 : 1.25) * face * across;
          if (kind === 1) {
            const u2 = u + 0.3,
              v2 = v - 0.46;
            h = Math.max(h, 0.7 * sm((u2 + 0.8) / 1.0) * (1 - sm((u2 - 0.2) / 0.2)) * Math.pow(Math.max(0, 1 - v2 * v2 * 4.5), 0.8));
          } // a lower shoulder beside it
          if (kind === 2) h = h * 0.7 + (Math.round(h * 5) / 5) * 0.3; // the table comes down in shelves
          return -26 + H * h * (0.72 + 0.44 * ridged3(x * 0.0021 + seed, 1.7, z * 0.0021, 4)) * shore(rr, 0.14);
        };
        this._island({ cx: mx, cz: mz, rx: R * 1.08, rz: R * 1.08, res: 70, biome: 'snow', height, clearance: 4, maxH: H * 0.82, cast: false });
        if (i % 3 === 2) yield;
      }
    }
    if (spent()) yield;
    if (spent()) yield;
    for (let i = 0; i < 60; i++) {
      if (spent(SL[15])) yield;
      const a = rng.range(0.2, 2.9),
        r = rng.range(1600, 5200),
        x = cx + Math.cos(a) * r,
        z = cz + 500 + Math.sin(a) * r;
      if (this._onIce(x, z) && this.occ.free(x, z, 60, 0, 40)) sc.add('iceberg', x, -2, z, a, rng.range(1.5, 5));
    }
  }

  /**
   * A PROP'S FITTINGS WITHOUT THEIR SHADOW. `trim` (a prop built from the same builder as `prop`, holding only its small parts)
   * is drawn over every square of `prop` that is drawn in its near shape: a child of that square's mesh, sharing its placements
   * and tints, so it is shown and hidden with it (and never with the far shape, which has its own flat versions of them), and
   * casts no shadow. Done after the batches are built, so whatever was taken out of the batch is not trimmed.
   */
  _trimOver(prop, trim) {
    const def = this.props[trim];
    if (!def || !this.sc.built) return;
    const geo = def.solid;
    if (!geo || !geo.attributes.position || !geo.attributes.position.count) return;
    for (const b of this.sc.built) {
      if (b.prop !== prop) continue;
      const m = new InstancedMesh(geo, b.solid.material, b.n);
      m.instanceMatrix = b.solid.instanceMatrix;
      m.instanceColor = b.solid.instanceColor;
      m.boundingSphere = b.solid.boundingSphere.clone();
      m.boundingBox = b.solid.boundingBox ? b.solid.boundingBox.clone() : null;
      m.castShadow = false;
      m.receiveShadow = true;
      m.renderOrder = b.solid.renderOrder;
      m.matrixAutoUpdate = false;
      m.name = trim;
      b.solid.add(m);
    }
  }
  *skyLife() {
    // snow: a fine fast fall close in, big lazy flakes further out
    if (spent()) yield;
    this._weather({ count: 2600, box: 150, color: [1.5, 1.6, 1.8], size: 0.55, vel: [5, -9, 2], sway: 2.2, alpha: 0.8, seed: 3, streak: 0.017 });
    if (spent()) yield;
    this._weather({ count: 1400, box: 520, color: [1.2, 1.3, 1.5], size: 1.3, vel: [9, -6, 3], sway: 6, alpha: 0.45, seed: 4, streak: 0.017 });
    // wyrms circling Stormcrown
    if (spent()) yield;
    for (let i = 0; i < 2; i++) {
      if (spent(SL[16])) yield;
      const R = 330 + i * 190,
        sp = 0.05 - i * 0.012,
        ph = i * 3.1,
        y = 520 + i * 90,
        h = this.horn;
      const g = this._flyer(
        'wyrm',
        'wyrmwing',
        (o, t) => {
          const a = t * sp + ph;
          o.position.set(h.x + Math.cos(a) * R, y + Math.sin(t * 0.21 + ph) * 40, h.z + Math.sin(a) * R);
          o.rotation.set(Math.cos(t * 0.21 + ph) * 0.14, -a, Math.sin(t * 0.3 + ph) * 0.2);
        },
        { flap: 1.5, amp: 0.5, hinge: [2.5, 1, -12] },
      );
      g.scale.setScalar(2.2 - i * 0.5);
      // (its own hide: the props' material takes most of its light from the world round it, and five hundred metres over a
      //  snowfield that is the snow, so its underside, all the road ever sees, came out as pale as the sky behind it whatever
      //  colour it was painted (seen on the GPU with its vertex colours drawn unlit: dark slate; lit: pale grey). The same
      //  colours, with the world's light on it cut to a third.)
      if (!this._wyrmMat) {
        this._wyrmMat = this.gfx.register(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.3 }));
        this._wyrmSkin = this.gfx.register(
          new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0.3, side: DoubleSide }),
        );
      }
      const wingGeo = this.props.wyrmwing.solid;
      // (round 13, FRO-R4: still "greyed by haze into a pale cut-out" at 600-900 m and over the village. It flies in the cloud
      //  over the summit, half a kilometre up, and the world's haze is laid on by distance along the ground: the same haze over
      //  that much air turned its dark hide the colour of the sky. Drawn with the haze at less than half its density, so its
      //  form stays a dark shape against the sky: the fog's density is lowered just while each of its meshes is drawn (the
      //  material's fog values are read from the scene as it is drawn) and put back straight after.)
      const scene = this.gfx.scene;
      g.traverse((o) => {
        if (o.isMesh && o.material === this.propMat) o.material = o.geometry === wingGeo ? this._wyrmSkin : this._wyrmMat;
        if (o.isMesh) {
          o.onBeforeRender = () => {
            const f = scene.fog;
            if (f && f.density !== undefined && o.userData.fd === undefined) {
              o.userData.fd = f.density;
              f.density *= 0.42;
            }
          };
          o.onAfterRender = () => {
            if (o.userData.fd !== undefined) {
              if (scene.fog) scene.fog.density = o.userData.fd;
              o.userData.fd = undefined;
            }
          };
        }
      });
    }
    // the yeti, cheering the cars on
    if (spent()) yield;
    if (this.yetiAt) {
      const [x, y, z, ry] = this.yetiAt;
      const g = this._flyer(
        'yeti',
        'yetiarm',
        (o, t) => {
          o.position.set(x, y + Math.abs(Math.sin(t * 2.4)) * 1.2, z);
          o.rotation.y = ry + Math.sin(t * 0.5) * 0.25;
        },
        { flap: 2.4, amp: 0.45, hinge: [3.3, 13.8, 0] },
      );
      g.scale.setScalar(2.2);
      g.children.forEach((c) => {
        c.castShadow = true;
      });
    }
    // the chalets' fittings over every chalet drawn near (`chalettrim`: no shadow)
    if (spent()) yield;
    this._trimOver('chalet', 'chalettrim');
    // smoke from every chimney, sparks off every fire
    if (spent()) yield;
    this._smoke(
      [...this._emitters('chalet', [2.6, 9, -1.4]), ...this._emitters('lodge', [14, 24.5, -3]), ...FISHHUTS.flatMap((h) => this._emitters(h, [1, 5.8, -1]))],
      {
        per: 5,
        color: [0.86, 0.88, 0.94],
        rise: 16,
        spread: 2.2,
        size: 4.6,
        life: 7,
        wind: [3, 1.2],
        alpha: 0.42,
      },
    );
    if (spent()) yield;
    // the bonfires' flames: soft fire from the heart of each (Shows.js flameTick), at the size each fire is drawn
    {
      const a = this._emitters('bonfire', [0, 0.7, 0]),
        b = this._emitters('bonfire', [0, 1.7, 0]);
      // (three tongues to a fire, a big one in the middle and two leaning off it: one alone was a faint glow against the snow)
      const c = this._emitters('bonfire', [0.45, 0.5, 0.3]),
        e = this._emitters('bonfire', [-0.4, 0.5, -0.35]);
      a.forEach((p, i) => {
        const k = p.distanceTo(b[i]);
        (this._hoopFlames = this._hoopFlames || []).push({ p, s: 1.45 * k }, { p: c[i], s: 0.95 * k }, { p: e[i], s: 0.85 * k });
      });
    }
    this._smoke(this._emitters('bonfire', [0, 3, 0]), {
      per: 7,
      color: [3.6, 1.5, 0.3],
      rise: 13,
      spread: 2.6,
      size: 0.7,
      life: 2.6,
      wind: [1, 0.4],
      additive: true,
      alpha: 0.9,
      grow: 0.2,
      range: 700,
    });
    // skaters out on Mirror Lake
    if (spent()) yield;
    {
      const f = this.feature('Mirror Lake'),
        rng = makeRng(19),
        spots = [];
      for (let i = 0; i < 400 && spots.length < 110; i++) {
        if (spent(SL[17])) yield;
        const fr = this.frame(f.u0 - 60 + rng() * (f.u1 - f.u0 + 160)),
          side = rng() < 0.5 ? 1 : -1,
          d = fr.hw + rng.range(42, 230),
          x = fr.p.x + fr.r.x * side * d,
          z = fr.p.z + fr.r.z * side * d;
        if (this._onIce(x, z) && this.occ.free(x, z, 30, 0, 4)) spots.push(new Vector3(x, 0.05, z));
      }
      this._gliders(spots, BRIGHT, { radius: [5, 17], speed: 0.6 });
    }
    // gondolas riding the cable up and down
    // (ROUND A LOOP, as a lift's cable runs: up one side of the line, round the bull wheel on the top tower, down the other side
    //  and round the wheel on the bottom one, at five metres a second, by the clock. They went up and down a side each and, at
    //  the end of the line, vanished and came back at the other end.)
    if (spent()) yield;
    const L = this.liftLine;
    if (L && L.length > 2) {
      const segs = [];
      let Ltot = 0;
      for (let k = 0; k + 1 < L.length; k++) {
        const a = L[k],
          b = L[k + 1],
          l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z),
          h = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        // (Y: the cable's sag is square to the line from tower to tower, as `liftcable` is placed; S: how far this span sags)
        const Zs = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(),
          Ys = new Vector3().crossVectors(Zs, new Vector3(Zs.z, 0, -Zs.x).normalize());
        segs.push({
          a,
          b,
          l,
          d0: Ltot,
          D: [(b.x - a.x) / h, (b.z - a.z) / h],
          Y: Ys,
          S: (this.liftSag && this.liftSag[k]) || 0,
          p: Math.asin((b.y - a.y) / l),
        });
        Ltot += l;
      }
      const R = 5,
        turn = Math.PI * R,
        loop = 2 * Ltot + 2 * turn,
        v = 5,
        segAt = (d) => {
          let k = 0;
          while (k < segs.length - 1 && segs[k].d0 + segs[k].l < d) k++;
          return segs[k];
        };
      // (ALL TEN IN THREE DRAWS: the cars, their lit ports and their grips, each one instanced mesh of ten, the matrices written
      //  each frame; they were ten groups of three meshes, thirty draws wherever the lift was in view. Shadows as before: none.)
      const N = 10,
        bound = new Sphere(),
        mk = (geo, mat, name) => {
          const im = new InstancedMesh(geo, mat, N);
          im.name = name;
          im.instanceMatrix.setUsage(DynamicDrawUsage);
          // (the bounds of all ten are the whole line's, set once: drawn whenever any of the line is in view, never when none is)
          im.boundingSphere = bound;
          im.castShadow = false;
          return im;
        },
        carM = mk(this.props.gondola.solid, this.propMat, 'gondola'),
        glowM = this.props.gondola.glow ? mk(this.props.gondola.glow, this.glowMat, 'gondola') : null,
        gripM = mk(this.props.gondolagrip.solid, this.propMat, 'gondolagrip'),
        grp = new Group(),
        D = new Object3D(),
        Dg = new Object3D(),
        Dc = new Object3D();
      D.add(Dg, Dc);
      bound.setFromPoints(L.map((p) => new Vector3(p.x, p.y - 6, p.z)));
      bound.radius += 20;
      grp.add(carM, gripM);
      if (glowM) grp.add(glowM);
      this.group.add(grp);
      this.movers.push({
        grp,
        fn: (o, t) => {
          for (let i = 0; i < N; i++) {
            const ph = (i / N) * loop,
              m = (((t * v + ph) % loop) + loop) % loop;
            let x,
              y,
              z,
              ox,
              oz,
              rock = 1,
              pitch = 0; // (where it is, and the way out from the line: its hanger is on that side, away from the towers)
            if (m < Ltot || (m >= Ltot + turn && m < 2 * Ltot + turn)) {
              const up = m < Ltot,
                d = up ? m : 2 * Ltot + turn - m,
                g = segAt(d),
                f = Math.min(1, Math.max(0, (d - g.d0) / g.l)),
                sd = up ? 1 : -1;
              ox = -g.D[1] * sd;
              oz = g.D[0] * sd;
              // (on the cable as it sags: down, square to the chord, by S at the middle; the grip lies along it, so its pitch is
              //  the chord's less the sag's slope there. The car's own +z runs down the line going up and up it coming down.)
              const sg = g.S * 4 * f * (1 - f),
                tl = g.p - Math.atan((g.S * 4 * (1 - 2 * f)) / g.l);
              x = g.a.x + (g.b.x - g.a.x) * f + ox * R - g.Y.x * sg;
              y = g.a.y + (g.b.y - g.a.y) * f - g.Y.y * sg;
              z = g.a.z + (g.b.z - g.a.z) * f + oz * R - g.Y.z * sg;
              pitch = up ? tl : -tl;
              rock = Math.min(1, Math.min(d, Ltot - d) / 25); // (steadied by the guides as it comes into a station, still in it)
            } else {
              const top = m < 2 * Ltot + turn,
                g = top ? segs[segs.length - 1] : segs[0],
                C = top ? g.b : g.a,
                ph2 = (top ? m - Ltot : m - 2 * Ltot - turn) / R,
                k = top ? 1 : -1,
                c = Math.cos(ph2),
                sn = Math.sin(ph2);
              // (from the side it came up on, round the far side of the end tower, to the other)
              ox = k * (-g.D[1] * c + g.D[0] * sn);
              oz = k * (g.D[0] * c + g.D[1] * sn);
              x = C.x + ox * R;
              y = C.y;
              z = C.z + oz * R;
              rock = 0;
            }
            D.position.set(x, y + 1.3, z);
            D.rotation.set(0, Math.atan2(-oz, ox), Math.sin(t * 1.1 + i * 2.3) * 0.07 * rock); // they rock on the cable
            // the grip pitched with the cable about the cable's top; the car moved so that its hanger's eye stays on the grip's pin
            Dg.rotation.x = pitch;
            Dc.position.set(0, GRIP_PIN * Math.cos(pitch) - GRIP_PIN, GRIP_PIN * Math.sin(pitch));
            D.updateMatrixWorld(true);
            gripM.setMatrixAt(i, Dg.matrixWorld);
            carM.setMatrixAt(i, Dc.matrixWorld);
            if (glowM) glowM.setMatrixAt(i, Dc.matrixWorld);
          }
          gripM.instanceMatrix.needsUpdate = true;
          carM.instanceMatrix.needsUpdate = true;
          if (glowM) glowM.instanceMatrix.needsUpdate = true;
        },
      });
    }
  }
}

/**
 * This world, as the game knows it: its sky, what lies under the circuit, how the road is painted, who builds the scenery and the
 * districts a lap passes through. A file in this folder that exports WORLD is a world (its id is the file's name in lower case);
 * tools/registry.mjs finds it, nothing lists it.
 */
// Boreas — polar twilight. Snow white, glacier blue, pine, timber and warm windows; aurora green and violet light.
export const WORLD = {
  sky: 'aurora',
  ground: 'ice',
  floor: 0.6,
  look: {
    asphalt: '#8494a8',
    wear: '34,46,66',
    kerb: ['#ffffff', '#2f8fe8'],
    edge: '#f2fbff',
    dash: '#e4f4ff',
    centre: '#74f0c8',
    shell: 0xeaf3ff,
    shellRough: 0.3,
    shellMetal: 0.2,
    cream: [0.86, 0.93, 1.0],
    dark: [0.1, 0.16, 0.27],
    accent: [0.16, 0.62, 1.0],
    belly: [0.3, 0.4, 0.54],
    glass: 0xb8f4ff,
    gate: 0x1c2738,
    ice: 0x9fe6ff,
    glow: { base: [1.1, 1.9, 3.0], magnet: [0.3, 3.0, 1.2], launch: [2.6, 0.6, 3.4], pad: [0.3, 3.0, 1.2], white: [2.0, 2.3, 2.7] },
  },
  Scenery: FrostbiteScenery,
  districts: [
    { id: 'lodge', name: 'Hearthstone Lodge', blurb: 'Last hot chocolate for eight kilometres.', anchor: null, lead: 0 },
    { id: 'summit', name: 'Stormcrown Summit', blurb: 'Round the horn, into the lights.', anchor: 'Summit Spiral', lead: 60 },
    { id: 'chute', name: 'Avalanche Chute', blurb: 'The mountain made this run. It would like it back.', anchor: 'Avalanche Chute', lead: 180 },
    { id: 'crevasse', name: 'The Crevasse', blurb: 'Nobody has found the bottom. The mammoths stopped looking.', anchor: 'Crevasse Leap', lead: 260 },
    { id: 'lake', name: 'Mirror Lake', blurb: 'Black ice. Steer early, steer gently, pray.', anchor: 'Mirror Lake', lead: 320 },
    { id: 'glacier', name: 'Glacier Gate', blurb: 'A palace nobody built, and a loop somebody did.', anchor: 'Glacier Loop', lead: 120 },
    { id: 'lift', name: 'The Lift Line', blurb: 'Thirty degrees, straight up, faster than the gondolas.', anchor: 'Chairlift Climb', lead: 100 },
    { id: 'timberline', name: 'Timberline', blurb: 'Through the village, between the pines, home.', anchor: 'Powder Rollers', lead: 120 },
  ],
  labels: [
    'Surveying the mountain',
    'Piling up snow',
    'Stoking the lodge fires',
    'Climbing Stormcrown',
    'Grooming the chute',
    'Opening the crevasse',
    'Freezing Mirror Lake',
    'Carving Glacier Gate',
    'Stringing the lift',
    'Waking Timberline',
    'Planting pines',
    'Raising the far peaks',
    'Filling the stands',
    'Letting it snow',
  ],
  ui: ['#7df0ff', '#52e08a'],
  music: { root: -3, tempo: 0.94 },
};
