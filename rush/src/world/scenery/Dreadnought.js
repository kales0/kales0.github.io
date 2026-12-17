// DREADNOUGHT RUN — the Frontier Cup's high orbit. Broadside Belt's anchorage (carrier, battleship, Old Pockmark) with one
// thing more on the rock: the miners' auger, a drill shaft four hundred metres long and still turning, which the road goes
// once round.
import { registerPalette } from '../Surface.js';
import { featureOf } from '../../track/Track.js';
import { spent, slots } from '../../core/Slice.js';
import { fbm3, smoothstep, makeRng } from '../../core/math.js';
import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { BroadsideScenery, BROADSIDE, plates } from './Broadside.js';
import { pipeHoopLight } from './Starfall.js';
import { Geo } from '../Geo.js';
import { propKit } from '../SceneryBase.js';
import { plumes } from '../../render/Plume.js';
import { augerParts } from '../props/auger.js';
import { bridgeParts } from '../props/bridge.js';
import { conveyorSpan, conveyorEnd, conveyorTrestle, spoilHeap } from '../props/conveyor.js';
import { haulTruck, faceShovel, lightTower, drillDerrick, surveyMast } from '../props/quarry.js';
import { lay, quarryCut, quarryW, quarryLevel } from '../props/rockface.js';

const UP = new Vector3(0, 1, 0);
const SL = slots(6); // (one count for each loop below that asks whether its time is up: core/Slice.js)

const STEEL = 0x7c858f,
  DARK = 0x343a42,
  HULL = 0x5c636c,
  YELLOW = 0xf2c230,
  AMBER = [3.6, 1.9, 0.5],
  ORE = [3.4, 1.4, 0.3];

export class DreadnoughtScenery extends BroadsideScenery {
  constructor(...a) {
    super(...a);
    this.roundRock = true;
    // IN SPACE: there is no ground here and nothing falls. What is not part of the ship the road is on says what it is.
    this.space = true;
    this.airWhy = {
      ...(this.airWhy || {}),
      spacerock: 'a rock of the belt',
      frigate: 'a ship of the fleet, holding station',
      x_head: 'adrift beside the jump, and it watches',
    };
    // The cut the auger has made: a trench in the rock along its whole length, deep enough for the road to go under the shaft.
    const f = featureOf(this.track, 'The Auger');
    if (f) {
      const s = this.frame(f.u0),
        L = (f.u1 - f.u0) * this.track.ds,
        ax = s.p.x + s.r.x * 32,
        az = s.p.z + s.r.z * 32,
        tl = Math.hypot(s.t.x, s.t.z) || 1,
        tx = s.t.x / tl,
        tz = s.t.z / tl,
        low = s.p.y - 32 - 9;
      this.shape = (x, z, h) => {
        const dx = x - ax,
          dz = z - az,
          al = Math.max(-70, Math.min(L + 110, dx * tx + dz * tz)),
          d = Math.hypot(dx - tx * al, dz - tz * al);
        return d < 78 ? Math.min(h, low + Math.max(0, d - 52) * 2.4) : h;
      };
    }
    // THE MINERS' CUT under each jump that crosses the rock. A ranging ring goes right round the line of flight (Extras.js:
    // `hoop`, radius about twenty-two metres), and where a jump crossed Old Pockmark only fourteen metres up, the bottom of
    // each ring turned through the rock (the motion audit of 12 December: 30 % of the ring in the ground at 1007,465,-614).
    // The rock is not moved off the ring, the jump is given what it jumps: an old working, cut straight along the line of
    // flight, its floor well below the lowest point of any ring and its walls going back up at a steep slope.
    // (Only Escape Velocity crosses the rock that low: the Catapult leaves the carrier's deck hundreds of metres over it and the
    //  Bow Gun's rings clear it by thirty metres or more.)
    const cuts = [];
    for (const j of this.track.features) {
      if (j.type !== 'jump' || j.name !== 'Escape Velocity') continue;
      const a = this.frame(j.u0),
        b = this.frame(j.u1),
        dx = b.p.x - a.p.x,
        dz = b.p.z - a.p.z,
        L = Math.hypot(dx, dz) || 1;
      cuts.push({ x: a.p.x, z: a.p.z, tx: dx / L, tz: dz / L, L, low: Math.min(a.p.y, b.p.y) - 40 });
    }
    if (cuts.length) {
      const was = this.shape;
      this.shape = (x, z, h) => {
        if (was) h = was(x, z, h);
        for (const c of cuts) {
          if (h <= c.low) continue;
          const dx = x - c.x,
            dz = z - c.z,
            al = dx * c.tx + dz * c.tz,
            over = Math.max(0, c.L * 0.16 - al, al - c.L * 0.84), // (the floor runs the middle two thirds; the ends climb out)
            d = Math.hypot(dx - c.tx * al, dz - c.tz * al) + over;
          if (d < 40 + 60) h = Math.min(h, c.low + Math.max(0, d - 40) * 1.9);
        }
        return h;
      };
    }
    // THE QUARRY FACE beside the auger's cut (r13, DRE-R1; props/rockface.js): on the slope that rises south of the cut the miners
    // have worked the rock back in benches. The land there is cut down under where the benches will stand (by the same numbers
    // the benches are laid with, so they always stand on it), clear of every road.
    this.strewN = 560; // (the rest of the rock's boulders lie in fields on the craters' rims: `_face`)
    if (f) {
      const s = this.frame(f.u0),
        ax = s.p.x + s.r.x * 32,
        az = s.p.z + s.r.z * 32,
        tl = Math.hypot(s.t.x, s.t.z) || 1,
        tx = s.t.x / tl,
        tz = s.t.z / tl,
        sg = tx < 0 ? 1 : -1, // (south: the side the land rises on, toward the crater's massif)
        q = { x: ax, z: az, tx, tz, nx: -tz * sg, nz: tx * sg, a0: 50, a1: 340, d0: 58, d1: 150, HB: 10, Y0: s.p.y - 41, ramp: [175, 275] };
      if (q.nz > 0) {
        q.nx = -q.nx;
        q.nz = -q.nz;
      }
      const occ = () => this.occ;
      q.w = (x, z, al, ac) => {
        const w = quarryW(q, al, ac);
        return w > 0 && occ() ? w * smoothstep((occ().skyGap(x, z, 60) - 22) / 22) : w;
      };
      this.quarry = q;
      const was = this.shape,
        cut = quarryCut(q);
      this.shape = (x, z, h) => {
        if (was) h = was(x, z, h);
        const dx = x - q.x,
          dz = z - q.z,
          al = dx * q.tx + dz * q.tz,
          ac = dx * q.nx + dz * q.nz;
        if (al < q.a0 || al > q.a1 || ac < q.d0 || ac > q.d1) return h;
        return h - cut * q.w(x, z, al, ac);
      };
    }
  }
  steps() {
    return [...super.steps(), this._auger, this._spoilLine, this._ejecta, this._regolith, this._face, this._clearShips, this._boreLight];
  }
  // THE BOREHOLE IS LIT BY ITS HOOPS (16 December, the owner's brief for the night circuits: "lighting should feel like it has
  // sources"). Its road had a fill of one level from end to end (`look.pipeFill` 0.09: a pale grey tube, colour 0.2 of the
  // way to grey); the fill is a trace now and each hoop throws a pool of its own colour, red or blue, round the pipe under it,
  // with dark rock-cut road between: `pipeHoopLight` in Starfall.js, one draw.
  *_boreLight() {
    if (spent()) yield;
    pipeHoopLight(this, 'The Borehole', { k: 0.2, fall: 2.0, reach: 5.6 });
    if (spent()) yield;
  }
  // NO ROCK IN A SHIP (round 17, the review DN3: at s 4600 a rock of the belt sat in the lower right engine bell of the frigate
  // dead ahead, hiding its throat and its plume's root). The belt's rocks are strewn before the fleet is placed; here each rock
  // that stands in a frigate (her hull and drive section, 40 of her units round her axis from her stern's bells to her mast)
  // or in her plumes (25 round each, 120 aft of the bells) is moved straight out from her axis until it is clear. Moved, not
  // taken out: the same rocks, the same draws.
  *_clearShips() {
    if (spent()) yield;
    const B = [...this.sc.batches.values()],
      ships = [];
    for (const b of B)
      if (b.prop === 'frigate')
        for (let i = 0; i < b.mats.length; i += 16) {
          const M = b.mats,
            k = Math.hypot(M[i + 8], M[i + 9], M[i + 10]);
          ships.push({ p: [M[i + 12], M[i + 13], M[i + 14]], z: [M[i + 8] / k, M[i + 9] / k, M[i + 10] / k], k });
        }
    let moved = 0;
    for (const b of B) {
      if (b.prop !== 'spacerock') continue;
      if (spent()) yield;
      const M = b.mats;
      for (let i = 0; i < M.length; i += 16) {
        const r = 9 * Math.hypot(M[i], M[i + 1], M[i + 2]);
        for (const sh of ships) {
          const d = [M[i + 12] - sh.p[0], M[i + 13] - sh.p[1], M[i + 14] - sh.p[2]],
            t = (d[0] * sh.z[0] + d[1] * sh.z[1] + d[2] * sh.z[2]) / sh.k,
            o = [d[0] - sh.z[0] * t * sh.k, d[1] - sh.z[1] * t * sh.k, d[2] - sh.z[2] * t * sh.k],
            ol = Math.hypot(...o) || 1,
            R = (t > -232 && t < 235 ? 40 : t > -340 && t <= -232 ? 34 : 0) * sh.k + r;
          if (!R || ol >= R) continue;
          const f = (R + 5) / ol;
          M[i + 12] = sh.p[0] + sh.z[0] * t * sh.k + o[0] * f;
          M[i + 13] = sh.p[1] + sh.z[1] * t * sh.k + o[1] * f;
          M[i + 14] = sh.p[2] + sh.z[2] * t * sh.k + o[2] * f;
          moved++;
        }
      }
    }
    this.r17clear = moved;
  }
  *_carrier() {
    yield* super._carrier();
    if (spent()) yield;
    // her deck's markings, laid on her deck with her own placing (Broadside.js `_carrier`): a prop of their own that casts no shadow
    if (this.carrier) {
      const c = this.carrier;
      this.sc.group('carrier').addBasis('deckpaint', c.p.x, c.p.y - 1.6, c.p.z, c.X, UP, c.T, 1, 1, 1);
    }
    if (spent()) yield;
    if (this.deckLights) this.deckLights = this.deckLights.filter((p) => p.w * 8 < 312);
  } // (her deck lights stop where her deck does)

  // These are ships of space, and this world says so: nothing here has a funnel, a waterline or a keel. The fleet's
  // frigates are spindles with a habitat ring, radiators and guns above and below alike; the flagship's tower carries
  // radiators where Broadside Belt's has a stack; and no engine anywhere is a painted cone (see `skyLife`).
  makeProps() {
    const K = super.makeProps(),
      [N, def] = propKit();
    const C = { hull: 0x5c636c, dhull: 0x343a42, plate: 0x7c858f, red: 0xb8322a, cream: 0xe6e0d2, black: 0x16181c, deck: 0x464a50, navy: 0x24344e };
    registerPalette(C, { cream: 'paint', black: 'metal', red: 'paint', deck: 'metal', navy: 'paint' }); // (the same colours as Broadside.js's, and the same reading)
    const L = { amber: [3.6, 1.9, 0.5], red: [3.4, 0.5, 0.3], engine: [3.8, 2.4, 0.9], blue: [0.6, 1.6, 3.4] };
    const tilt = (s, geo, col, x, y, z, rx, ry, rz) => s.add(geo, col, x, y, z, rx, ry, rz);
    // THIS FLEET'S FIGURES (the same as the station's: scenery/Starfall.js): a spine with strokes off it; no Earth letter or digit.
    // GLYPH[n]: strokes [x0, y0, x1, y1] in a cell 0.6 wide and 1 high. deckGlyph(G, n, x, z, h, col, y): the figure n painted
    // flat on a deck at height y (0: the deck plate), h long, its foot at z and its top towards +z (read from astern), 3 cm proud.
    const GLYPH = [
      [
        [0.3, 0, 0.3, 1],
        [0.52, 0.5, 0.52, 0.5],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.65, 0.55, 0.85],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.65, 0.55, 0.85],
        [0.05, 0.35, 0.55, 0.55],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.85, 0.55, 0.65],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.85, 0.55, 0.65],
        [0.05, 0.55, 0.55, 0.35],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.65, 0.55, 0.85],
        [0.05, 0.55, 0.55, 0.35],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.5, 0.55, 0.7],
        [0.08, 0.18, 0.08, 0.18],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.65, 0.55, 0.85],
        [0.05, 0.35, 0.55, 0.55],
        [0.05, 0.05, 0.55, 0.25],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.85, 0.55, 0.65],
        [0.52, 0.3, 0.52, 0.3],
      ],
      [
        [0.3, 0, 0.3, 1],
        [0.05, 0.35, 0.55, 0.55],
        [0.05, 0.25, 0.55, 0.05],
      ],
    ];
    const deckGlyph = (G, n, x, z, h, col, y = 0) => {
      for (const [x0, y0, x1, y1] of GLYPH[n % 10]) {
        const dx = -(x1 - x0) * h, // (seen from astern, looking to +z, the figure's right is the deck's -x)
          dz = (y1 - y0) * h,
          L = Math.hypot(dx, dz) + h * 0.11;
        G.add(new BoxGeometry(L, 0.05, h * 0.11), col, x - ((x0 + x1) / 2 - 0.3) * h, y + 0.005, z + ((y0 + y1) / 2) * h, 0, -Math.atan2(dz, dx), 0);
      }
    };
    // ── the parts the fleet is built of ──
    // A SOLID LOFTED THROUGH SECTIONS along Z: each section a convex outline [x, y] at its z, all with the same number of
    // corners; the ends closed; every face turned outward (the solid is convex, so outward is away from its middle)
    const loft = (rings) => {
      const out = [],
        c = [0, 0, 0];
      let n = 0;
      for (const r of rings)
        for (const q of r.pts) {
          c[0] += q[0];
          c[1] += q[1];
          c[2] += r.z;
          n++;
        }
      for (let k = 0; k < 3; k++) c[k] /= n;
      const face = (a, b, d) => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
          nx = u[1] * v[2] - u[2] * v[1],
          ny = u[2] * v[0] - u[0] * v[2],
          nz = u[0] * v[1] - u[1] * v[0],
          m = [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
        if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) return;
        out.push(...a, ...(nx * m[0] + ny * m[1] + nz * m[2] < 0 ? [...d, ...b] : [...b, ...d]));
      };
      const P3 = rings.map((r) => r.pts.map((q) => [q[0], q[1], r.z]));
      const K = P3[0].length;
      for (let i = 1; i < P3.length; i++)
        for (let k = 0; k < K; k++) {
          const a = P3[i - 1][k],
            b = P3[i - 1][(k + 1) % K],
            d = P3[i][k],
            e = P3[i][(k + 1) % K];
          face(a, b, e);
          face(a, e, d);
        }
      for (const R of [P3[0], P3[P3.length - 1]]) for (let k = 1; k < K - 1; k++) face(R[0], R[k], R[k + 1]);
      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute(out, 3));
      geo.computeVertexNormals();
      return geo;
    };
    // a ROUND BAR and a SQUARE ONE from point a to point b, ending exactly at both
    const along = (geo, a, b) => {
      const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        Ln = d.length();
      geo.translate(0, Ln / 2, 0);
      geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
      geo.translate(a[0], a[1], a[2]);
      return geo;
    };
    const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const tube = (s, col, a, b, r, n = 6, rb = r, open = false) => s.add(along(new CylinderGeometry(rb, r, dist(a, b), n, 1, open), a, b), col);
    const bar = (s, col, a, b, w, d = w) => s.add(along(new BoxGeometry(w, dist(a, b), d), a, b), col);
    // an ENGINE BELL opening towards -Z from its throat at `at`: the turned skin, its lip rolled, the gimbal collar behind it,
    // and inside it the heat. (r13, DRE-R2: the frigates' bells "glow cream-white inside with facet rings visible from astern":
    // the inside was one flat colour at four tenths of the drive's light and the throat a disc at its full light, both far past
    // white under the bloom, the five steps of the curve showing as rings. Now the liner is graded by depth, from soot at the
    // lip to the drive's own hue at the throat, never past about 1.5 in any channel, and the throat is RECESSED: a short
    // chamber goes on past it into the collar, lined, its floor the injector plate with its ring of ports, so from astern
    // the eye looks down a well that brightens towards the bottom instead of at a lit plate. `hot` is the hue: the frigates
    // pass their plumes' blue.)
    const bell = (s, g, at, r, Ln, hot = L.engine, col = C.dhull, seg = 12) => {
      const prof = [];
      for (let i = 0; i <= 8; i++) {
        const t = 1 - i / 8;
        prof.push([r * (0.36 + 0.64 * Math.pow(t, 0.62)), -t * Ln]);
      }
      const o = new LatheGeometry(
        prof.map(([q, z]) => new Vector2(q, z)),
        seg,
      );
      o.rotateX(Math.PI / 2);
      s.add(o, col, at[0], at[1], at[2]);
      // the liner (inside the skin by a tenth: the far version's skin has fewer sides and its flats come in further) and the
      // chamber past the throat, one lathe from the chamber floor out to the lip, its colour by depth
      const m = Math.max(hot[0], hot[1], hot[2]),
        pk = hot.map((v) => (v / m) * 1.5),
        dch = r * 0.42,
        inner = [
          [r * 0.3, dch],
          [r * 0.33, dch * 0.5],
          ...prof
            .slice()
            .reverse()
            .map(([q, z]) => [q * 0.9, z]),
        ],
        ls = Math.max(seg, 16), // (more sides inside than out: the corner shading drew each fold of a twelve-sided liner as a dark seam)
        lin = new LatheGeometry(
          inner.map(([q, z]) => new Vector2(q, z)),
          ls,
        ),
        n = inner.length,
        cols = [];
      for (let i = 0; i <= ls; i++)
        for (let j = 0; j < n; j++) {
          const d = (inner[j][1] + Ln) / (Ln + dch), // (0 at the lip, 1 at the chamber floor)
            k = 0.03 + 0.97 * Math.pow(d, 2.6),
            w = Math.pow(d, 6) * 0.25; // (the bottom of the well a little paler: hotter, still of its hue)
          cols.push(pk[0] * k + w, pk[1] * k + w, pk[2] * k + w);
        }
      lin.setAttribute('color', new Float32BufferAttribute(cols, 3));
      lin.rotateX(Math.PI / 2);
      g.add(lin, [1, 1, 1], at[0], at[1], at[2]);
      // the injector plate at the chamber floor, facing aft, and its ring of ports a little brighter
      g.add(new CircleGeometry(r * 0.3, seg), [pk[0] * 0.85, pk[1] * 0.85, pk[2] * 0.85], at[0], at[1], at[2] + dch - 0.02, 0, Math.PI, 0);
      g.add(new TorusGeometry(r * 0.17, r * 0.025, 3, seg), [pk[0] + 0.2, pk[1] + 0.2, pk[2] + 0.2], at[0], at[1], at[2] + dch - 0.06);
      s.add(new TorusGeometry(r, Math.max(0.06, r * 0.045), 4, seg), C.black, at[0], at[1], at[2] - Ln);
      s.add(new TorusGeometry(r * 0.8, Math.max(0.05, r * 0.03), 4, seg), C.plate, at[0], at[1], at[2] - Ln * 0.62);
      // the gimbal collar, open at its front so the chamber shows through the throat: an annulus round the throat, the drum,
      // and its back plate (it was a closed drum, and its front cap stood across the throat as a grey disc)
      s.add(new CylinderGeometry(r * 0.46, r * 0.52, r * 0.5, seg, 1, true), C.plate, at[0], at[1], at[2] + r * 0.25, Math.PI / 2, 0, 0);
      s.add(new RingGeometry(r * 0.34, r * 0.52, seg), C.plate, at[0], at[1], at[2] + 0.02, 0, Math.PI, 0);
      s.add(new CircleGeometry(r * 0.46, seg), C.plate, at[0], at[1], at[2] + r * 0.5);
    };
    // a LAMP in a housing on a face that looks along +Y
    const lamp = (s, g, x, y, z, col, sz = 0.5) => {
      s.box(sz * 1.3, sz * 0.5, sz * 1.3, x, y - sz * 0.25, z, C.dhull);
      g.box(sz * 0.8, sz * 0.3, sz * 0.8, x, y + sz * 0.2, z, col);
    };
    // a POINT-DEFENCE MOUNT standing on a face that looks along +Y: its tub, the turret on it, two barrels, a lamp
    const pdGun = (s, g, x, y, z, ry = 0, k = 1) => {
      const q = new Geo();
      q.surf('metal');
      q.cyl(2.2, 2.5, 1.4, 0, 0, 0, C.dhull, 10);
      q.add(new SphereGeometry(1.7, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.hull, 0, 1.4, 0);
      q.box(1.6, 1.0, 1.4, 0, 1.6, 0.9, C.plate);
      for (const x2 of [-0.36, 0.36]) q.add(new CylinderGeometry(0.16, 0.2, 4.2, 6), C.black, x2, 2.1, 3.4, Math.PI / 2, 0, 0); // (a tapered barrel's flank lay, as a plane, a hair off the side of the breech block)
      s.add(q.build(), [1, 1, 1], x, y, z, 0, ry, 0, k, k, k);
    };
    // the carrier's deck plan (Z0 stern, Z1 the end of the deck: the same as `carrier`'s)
    const wear = (a, b) => {
      const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
      return h - Math.floor(h);
    };
    def(
      'deckpaint',
      (s, g) => {
        const Z0 = -240,
          Z1 = 322;
        // THE DECK'S MARKINGS (the brief of 12 December: "painted markings with wear, lit edge studs, numbers that are this fleet's
        // own glyphs"). Paint lies on the deck plate, 3 cm proud and sunk 2 cm into it, and it is worn: each stretch a shade of its
        // own, some scuffed paler, a few rubbed through to the plate where the traffic runs. The safety line outside the road each
        // side, with a lit stud every twelve metres; the hazard band along each deck edge, yellow and black, with an amber stud set
        // into the deck every six metres inside it; the taxi line down each parking row, chevrons on it pointing to the catapult;
        // the ship's number at her stern, each side, ten metres high, in the fleet's figures, read from astern by a pilot coming
        // aboard.
        // (A prop of its own, laid on the carrier's deck by the scenery with the same placing: paint 3 cm thick and studs cast no
        //  shadow worth drawing, and in the carrier they were drawn again into every shadow map: 30 thousand triangles a frame.)
        // (r14, JOB 1: each piece of paint was a box, twelve triangles of which only the top is ever seen (its sides are 5 cm, its
        //  bottom in the deck): now that top alone, two triangles at the same height. The same for the figures, and the dark
        //  housing of each stud is its top face; the lit lens stays a box (it is passed close beside the road).)
        const flat = (w, d) => {
            const p = new PlaneGeometry(w, d);
            p.rotateX(-Math.PI / 2);
            p.translate(0, 0.025, 0);
            return p;
          },
          paint = (w, d, x, z, col, ry = 0) => s.add(flat(w, d), col, x, 0.005, z, 0, ry, 0),
          glyph = (n, x, z, h, col) => {
            for (const [x0, y0, x1, y1] of GLYPH[n % 10]) {
              const dx = -(x1 - x0) * h,
                dz = (y1 - y0) * h,
                L = Math.hypot(dx, dz) + h * 0.11;
              s.add(flat(L, h * 0.11), col, x - ((x0 + x1) / 2 - 0.3) * h, 0.005, z + ((y0 + y1) / 2) * h, 0, -Math.atan2(dz, dx), 0);
            }
          };
        const shade = (col, h) => (h < 0.22 ? (col === YELLOW ? 0xb39a4a : col === C.black ? 0x2a2c30 : 0xa9aba8) : col);
        s.surf('paint');
        for (const k of [-1, 1]) {
          for (let z = Z0 + 14; z < Z1 - 6; z += 6) {
            const h = wear(z, k);
            if (h < 0.07) continue;
            paint(0.5, h < 0.16 ? 3.6 : 5.6, k * 16.2, z, shade(0xe6e6e0, h));
          }
          for (let z = Z0 + 6, i = 0; z < Z1 - 4; z += 4, i++) paint(1.5, 3.96, k * 39.6, z, shade(i % 2 ? C.black : YELLOW, wear(z * 1.3, k)));
          for (let z = Z0 + 12; z < Z1 - 10; z += 6) {
            const h = wear(z * 0.7, k + 3);
            if (h > 0.08) paint(0.36, 5.4, k * 29, z, shade(YELLOW, h));
            if (Math.round(z) % 24 === 0) for (const e of [-1, 1]) paint(0.36, 2.6, k * 29 + e * 0.8, z + 1.6, shade(YELLOW, h), e * 0.62);
          }
          // the ship's number (her hull number in the fleet's figures: seven, four), astern
          glyph(7, k * 31.2, Z0 + 4, 10, shade(0xe6e6e0, 0.5));
          glyph(4, k * 23.8, Z0 + 4, 10, shade(0xe6e6e0, 0.5));
        }
        s.surf('metal');
        for (const k of [-1, 1]) {
          for (let z = Z0 + 9; z < Z1 - 6; z += 6) {
            s.add(flat(0.66, 0.66), C.black, k * 38.3, 0.035, z); // (square studs: round ones were 13 thousand triangles)
            g.box(0.4, 0.08, 0.4, k * 38.3, 0.0, z, L.amber);
          }
          for (let z = Z0 + 17; z < Z1 - 6; z += 12) {
            s.add(flat(0.6, 0.6), C.black, k * 17.0, 0.035, z);
            g.box(0.36, 0.08, 0.36, k * 17.0, 0.0, z, [2.6, 2.7, 3.0]);
          }
        }
      },
      { lod: false }, // (one of it: no far version; no shadow)
    );
    // The carrier, as this circuit needs her: she ends where her catapult does. Off her bow is open space, and the jump is through
    // it (Broadside Belt's carrier runs on a hundred and forty metres further, with a prow that stands up into the flight).
    def(
      'carrier',
      (s, g) => {
        // THE CARRIER, as this circuit needs her: she ends where her catapult does, and off her bow is open space with the jump
        // through it. Deck at y = 0, bow to +Z, the start line at the origin.
        // Her hull is a lofted section, slab-sided above and chined below to her keel, plated: strakes along her sides and a
        // frame every twenty-four metres make the panels; her hangar openings along each side lit within; a red band under
        // her deck edge; point-defence tubs along her sides; the catwalk outside her deck edge on its brackets, railed. Her
        // deck on her hull, its coaming along each edge, its lights and markings, the catapult track and the round-down at its
        // end. Her bow lofted down under the level of the deck to a stem. Her island on its sponson (it stands out past her
        // side, and the sponson under it is carried down into the hull on a sloped face): three tiers stepped back, the
        // bridge's band of glass and the flight control bay looking down the deck, radiators where a ship of the sea would
        // have a stack, a mast of lattice with its yards, its sensor dome and its lamps. At her stern the engine block and
        // three main drives, and the tractor emitter on deck.
        s.surf('metal');
        const Z0 = -240,
          Z1 = 322,
          Ln = Z1 - Z0,
          zc = (Z0 + Z1) / 2,
          WHITE = [3.0, 3.0, 3.2],
          GREEN = [0.5, 3.2, 1.0];
        const sec = [
          [41.6, -0.4],
          [41.6, -3.2],
          [40, -5],
          [40, -26],
          [32, -40],
          [24, -54],
          [-24, -54],
          [-32, -40],
          [-40, -26],
          [-40, -5],
          [-41.6, -3.2],
          [-41.6, -0.4],
        ];
        s.add(
          loft([
            { pts: sec, z: Z0 },
            { pts: sec, z: Z1 },
          ]),
          C.hull,
        );
        // the bow, under the deck all the way out to the stem
        {
          const A = sec.map(([x, y]) => [x * 0.98, Math.min(y, -3.6)]),
            B = sec.map(([x, y]) => [x * 0.07, -12 + (Math.min(y, -3.6) + 3.6) * 0.42]);
          s.add(
            loft([
              { pts: A, z: Z1 - 0.5 },
              { pts: sec.map(([x, y]) => [x * 0.62, -6 + (Math.min(y, -3.6) + 3.6) * 0.78]), z: Z1 + 40 },
              { pts: B, z: Z1 + 78 },
            ]),
            C.hull,
          );
        }
        // the plating: strakes and frames on both sides; the red band; the hangar openings
        for (const k of [-1, 1]) {
          for (const y of [-9.5, -18.5]) s.box(0.5, 0.7, Ln - 6, k * 40.2, y, zc, C.plate);
          for (let z = Z0 + 12; z < Z1; z += 24) s.box(0.45, 21, 0.7, k * 40.18, -26, z, C.plate);
          s.surf('paint');
          s.box(0.4, 1.4, Ln - 4, k * 40.25, -6.6, zc, C.red);
          s.surf('metal');
          for (const z of [-170, -60, 50, 160]) {
            s.box(1.0, 8.2, 31.6, k * 40.0, -23.1, z, C.black);
            s.box(1.3, 0.9, 34, k * 40.0, -14.9, z, C.plate);
            s.box(1.3, 0.9, 34, k * 40.0, -24.0, z, C.plate);
            for (const e of [-1, 1]) s.box(1.3, 10, 1.2, k * 40.0, -24, z + e * 16.4, C.plate);
            g.box(0.3, 0.4, 29, k * 40.62, -15.4, z, L.amber);
            for (let q = -12; q <= 12; q += 6) g.box(0.3, 4.2, 0.6, k * 40.5, -22.6, z + q, [0.9, 0.85, 0.75]);
          }
          // point-defence tubs, on brackets out from her side under the deck edge
          for (const z of [-200, -110, -20, 70, 150, 240]) {
            s.box(4.6, 1.0, 5.4, k * 42.6, -9.2, z, C.dhull);
            bar(s, C.dhull, [k * 40.2, -15, z], [k * 43.8, -9.2, z], 0.8, 1.6);
            pdGun(s, g, k * 42.8, -8.2, z, (k * Math.PI) / 2, 0.85);
          }
          // the catwalk and its rail
          s.box(2.4, 0.3, Ln - 30, k * 43.0, -3.0, zc, C.dhull);
          for (let z = Z0 + 18; z < Z1 - 14; z += 16) {
            s.box(2.0, 0.4, 0.4, k * 42.8, -3.4, z, C.dhull);
            s.box(0.1, 1.2, 0.1, k * 44.1, -2.7, z, C.plate);
          }
          s.box(0.12, 0.12, Ln - 30, k * 44.1, -1.6, zc, C.plate);
        }
        // the deck, its coaming, lights and markings
        s.box(84, 2.4, Ln + 4, 0, -2.4, zc, C.deck);
        for (const k of [-1, 1]) s.box(0.7, 0.6, Ln + 4, k * 41.65, 0, zc, C.plate);
        s.box(84, 3.2, 3, 0, -3.2, Z1 + 1.5, C.plate);
        for (let x = -36; x <= 36; x += 8) g.box(3, 0.5, 0.3, x, -1.6, Z1 + 3.1, x % 16 ? L.amber : L.red); // the round-down at the end of the deck, lit
        void WHITE; // (the deck's markings are their own prop, `deckpaint`, laid on this deck: they cast no shadow)
        for (let z = 170; z < Z1 - 4; z += 7) g.box(12, 0.2, 1.2, 0, 0.1, z, z % 14 ? L.amber : L.red); // the catapult track
        // the island, on its sponson
        s.add(
          loft([
            {
              pts: [
                [39.5, -0.05],
                [62, -0.05],
                [62, -4],
                [39.5, -22],
              ],
              z: -207,
            },
            {
              pts: [
                [39.5, -0.05],
                [62, -0.05],
                [62, -4],
                [39.5, -22],
              ],
              z: -112,
            },
          ]),
          C.dhull,
        );
        const tier = (x0, x1, y0, h, z0, z1, ch, col) =>
          s.add(
            loft([
              {
                pts: [
                  [x0, y0],
                  [x1, y0],
                  [x1, y0 + h - ch],
                  [x1 - ch, y0 + h],
                  [x0 + ch, y0 + h],
                  [x0, y0 + h - ch],
                ],
                z: z0,
              },
              {
                pts: [
                  [x0, y0],
                  [x1, y0],
                  [x1, y0 + h - ch],
                  [x1 - ch, y0 + h],
                  [x0 + ch, y0 + h],
                  [x0, y0 + h - ch],
                ],
                z: z1,
              },
            ]),
            col,
          );
        tier(43, 61, 0, 24, -180, -120, 2, C.plate);
        tier(44.5, 60, 24, 12, -172, -128, 1.5, C.hull);
        tier(46, 58.5, 36, 9, -166, -134, 1.2, C.plate);
        for (let y = 5; y < 22; y += 6) {
          s.box(0.4, 0.5, 58, 42.9, y, -150, C.dhull);
          g.box(0.3, 1.0, 50, 42.85, y + 1.6, -150, L.amber);
        }
        // the bridge's glass, and the flight control bay looking down the deck
        s.box(0.6, 3.2, 30, 45.85, 38.8, -150, C.black);
        g.box(0.3, 2.4, 28, 45.5, 39.2, -150, [2.2, 2.0, 1.6]);
        s.box(16, 5.8, 6.2, 52, 36, -131.1, C.plate);
        s.box(16.4, 0.6, 6.6, 52, 41.8, -130.9, C.dhull);
        s.box(14.6, 2.6, 0.3, 52, 38.8, -127.9, C.black);
        g.box(14, 1.8, 0.3, 52, 39.2, -127.75, [2.2, 2.0, 1.6]);
        // radiators on the island's after face, ribbed and hot along the edge
        for (const x of [47, 57]) {
          s.box(1.0, 26, 18, x, 0, -196, C.hull);
          for (let z = -203; z <= -189; z += 3.5) s.box(1.4, 26.4, 0.4, x, -0.2, z, C.plate);
          g.box(0.4, 25, 0.5, x, 0.5, -205.2, L.red);
          bar(s, C.dhull, [x, 20, -187.4], [x, 20, -180], 0.8, 1.6);
          bar(s, C.dhull, [x, 32, -187.4], [x, 26, -172], 0.8, 1.6);
        }
        // the mast: a lattice of three legs with its yards, the sensor dome, the lamps
        {
          const M = [52.2, 45, -150],
            top = 88;
          for (let i = 0; i < 3; i++) {
            const a = i * 2.094,
              b = [M[0] + Math.cos(a) * 3.2, M[1], M[2] + Math.sin(a) * 3.2],
              t = [M[0] + Math.cos(a) * 0.9, top, M[2] + Math.sin(a) * 0.9];
            tube(s, C.dhull, b, t, 0.35, 5, 0.25, true);
            for (let y = M[1] + 6; y < top - 2; y += 7) {
              const f = (y - M[1]) / (top - M[1]),
                r = 3.2 - 2.3 * f,
                a2 = a + 2.094,
                p1 = [M[0] + Math.cos(a) * r, y, M[2] + Math.sin(a) * r],
                p2 = [M[0] + Math.cos(a2) * r, y, M[2] + Math.sin(a2) * r];
              bar(s, C.plate, p1, p2, 0.2, 0.2);
            }
          }
          for (const [y, w] of [
            [58, 14],
            [70, 10],
            [80, 6],
          ]) {
            s.box(0.4, 0.4, w, M[0], y, M[2], C.dhull);
            for (const e of [-1, 1]) g.box(0.4, 0.4, 0.4, M[0], y - 0.6, M[2] + (e * w) / 2, e > 0 ? GREEN : L.red);
          }
          s.ball(2.4, M[0], 64, M[2] + 5, C.cream, 1, 1, 1, 10);
          bar(s, C.dhull, [M[0], 64, M[2]], [M[0], 64, M[2] + 3], 0.6, 0.6);
          s.cyl(0.12, 0.12, 8, M[0], top, M[2], C.dhull, 4);
          g.ball(0.9, M[0], top + 8.4, M[2], L.red, 1, 1, 1, 6);
        }
        // the stern: the engine block, the three drives, the tractor emitter on deck
        s.add(
          loft([
            {
              pts: [
                [38, -8],
                [38, -48],
                [22, -56],
                [-22, -56],
                [-38, -48],
                [-38, -8],
              ],
              z: Z0 - 9,
            },
            {
              pts: [
                [39, -6],
                [39, -48],
                [23, -56],
                [-23, -56],
                [-39, -48],
                [-39, -6],
              ],
              z: Z0 + 1,
            },
          ]),
          C.dhull,
        );
        for (const x of [-22, 0, 22]) {
          // (r13: the throat was 6 m inside the engine block, whose after face crossed the bell as a dark disc; the bell now stands
          //  aft of the block on its collar, a flange where the collar meets the block, and the plume starts at its new lip)
          s.add(new CylinderGeometry(6.6, 7.2, 1.4, 14), C.plate, x, -30, Z0 - 9.5, Math.PI / 2, 0, 0);
          bell(s, g, [x, -30, Z0 - 13.7], 10.4, 16, L.engine, C.dhull, 14);
        }
        s.cyl(7, 3, 8, 0, -4, -236, C.dhull, 12);
        s.add(new TorusGeometry(7, 0.4, 4, 14), C.plate, 0, 4, -236, Math.PI / 2, 0, 0);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.5708 + 0.785;
          bar(s, C.plate, [Math.cos(a) * 2.6, 0, -236 + Math.sin(a) * 2.6], [Math.cos(a) * 6.4, 3.6, -236 + Math.sin(a) * 6.4], 0.5, 0.5);
        }
        g.cyl(5.4, 5.4, 1, 0, 4.2, -236, GREEN, 12);
        // ── what makes her a carrier of space, at work (the owner's list: her island, deck edge, catapult, arrestor gear, lifts,
        //    hangar mouths). (Nothing raised stands within fifteen metres of her centre line: the road is laid down it.)
        // THE HANGAR MOUTHS: in their frames of armour (above), hazard bands down the jambs, the bay inside lit along its floor,
        // and across the mouth the faint blue of the field that holds her air in
        for (const k of [-1, 1])
          for (const z of [-170, -60, 50, 160]) {
            s.surf('paint');
            // (r14, JOB 1: the hazard bands down each jamb were eight painted blocks: now one `hazard` decal on the jamb's face)
            for (const e of [-1, 1]) s.decal('hazard', 1.0, 8.4, k * 40.73, -19.0, z + e * 16.4, { n: [k, 0, 0], rep: [2.5, 21], col: 0xf2c230, lift: 0.02 });
            s.surf('metal');
            g.box(0.2, 0.25, 30, k * 40.62, -22.95, z, [1.6, 1.4, 1.1]); // (the bay's floor lights, seen through the mouth)
            g.box(0.06, 8.2, 31.6, k * 40.9, -23.1, z, [0.035, 0.08, 0.14]); // the field across the mouth (faint: the lit bay shows through it)
          }
        // (r14, JOB 1: paint laid on the deck and on the coil housings' caps was boxes 5 cm thick, of which only the top is seen: now
        //  that top alone, at the height it had, two triangles for twelve)
        const paintTop = (w, d) => {
          const q = new PlaneGeometry(w, d);
          q.rotateX(-Math.PI / 2);
          q.translate(0, 0.025, 0);
          return q;
        };
        // THE LIFTS: two platforms in the deck, each in a dark seam, its plate a shade apart and a few centimetres proud, hazard
        // chevrons along its edges and a lamp at each corner (one forward to port beyond the stands, one aft to starboard by
        // the island; the parked air group and the stands keep clear of them)
        for (const [x, z] of [
          [-28, 240],
          [28, 22],
        ]) {
          // (12 December: on High and Medium they could not be made out: a plate a shade off the deck. Now the platform is painted
          //  the fleet's navy, in a wide black seam, chevrons right round its edge, its number in the fleet's figures across it,
          //  amber studs every three metres round the seam, and a lamp on a post at each corner)
          s.box(17.8, 0.05, 19.8, x, -0.015, z, C.black);
          s.surf('paint');
          s.box(16, 0.16, 18, x, -0.02, z, C.navy);
          for (let j = -3; j <= 3; j++) for (const e of [-1, 1]) s.add(paintTop(0.7, 2.0), YELLOW, x + e * 6.9, 0.16, z + j * 2.4, 0, 0.6 * e, 0);
          for (let j = -2; j <= 2; j++) for (const e of [-1, 1]) s.add(paintTop(2.0, 0.7), YELLOW, x + j * 2.6, 0.16, z + e * 7.9, 0, 0.6 * e, 0);
          deckGlyph(s, x < 0 ? 5 : 9, x, z - 4.5, 7, 0xe6e6e0, 0.14); // (two-stroke figures: one bar across a spine reads as a cross)
          s.surf('metal');
          for (let q = -8; q <= 8; q += 3)
            for (const e of [-1, 1]) {
              g.cyl(0.18, 0.18, 0.08, x + e * 8.45, 0.0, z + q, L.amber, 6);
              g.cyl(0.18, 0.18, 0.08, x + q * 0.88, 0.0, z + e * 9.45, L.amber, 6);
            }
          for (const ex of [-1, 1])
            for (const ez of [-1, 1]) {
              s.box(0.6, 0.3, 0.6, x + ex * 9.4, 0, z + ez * 10.4, C.dhull);
              s.cyl(0.1, 0.1, 1.4, x + ex * 9.4, 0.3, z + ez * 10.4, C.plate, 5);
              g.ball(0.3, x + ex * 9.4, 1.9, z + ez * 10.4, L.amber, 1, 1, 1, 6);
            }
        }
        // THE CATAPULT: its accelerator coils in housings each side of the track, beyond the road's edge, their windings lit;
        // the feed conduit along them; the shuttle's parking stop at the head of the track
        for (const k of [-1, 1]) {
          // (12 December: small boxes nobody could make out. Now each coil is a housing ten metres long that stands a little over the
          //  road beside it, its windings lit through slots in its inner face, a capping plate in hazard paint, ribs between)
          for (let z = 181; z < Z1 - 8; z += 14) {
            s.box(3.6, 2.1, 10, k * 16.6, 0, z, C.dhull);
            s.box(4.0, 0.3, 10.4, k * 16.6, 2.1, z, C.plate);
            s.surf('paint');
            for (let j = -2; j <= 2; j++) s.add(paintTop(1.0, 2.2), j % 2 ? C.black : YELLOW, k * 16.6, 2.42, z + j * 2.0, 0, 0.5 * k, 0);
            s.surf('metal');
            for (let j = -2; j <= 2; j++) {
              s.box(0.3, 1.6, 0.5, k * 14.75, 0.2, z + j * 2 + 1, C.plate);
              g.box(0.1, 1.2, 1.3, k * 14.78, 0.45, z + j * 2, j % 2 ? [1.8, 0.95, 0.25] : [0.6, 1.6, 3.4]);
            }
            for (const e of [-1, 1]) s.box(4.2, 2.2, 0.4, k * 16.6, 0, z + e * 5.1, C.plate);
          }
          s.box(0.8, 0.8, Z1 - 176, k * 18.4, 0, (Z1 + 176) / 2, C.black);
          s.box(2.0, 1.2, 2.0, k * 15.0, 0, 170, C.plate);
          g.box(0.6, 0.15, 0.6, k * 15.0, 1.2, 170, L.red);
        }
        // THE ARRESTOR: four pairs of field emitters across her stern, a low housing each side beyond the road's edge with its
        // lit head turned in across the deck
        for (const z of [-196, -184, -172, -160])
          for (const k of [-1, 1]) {
            // (12 December: a low box nobody could make out. Now a pylon of armour, its emitter head canted in across the deck,
            //  the lens lit, a ring of light round the pylon's shoulder, and the band painted across the deck from it)
            s.box(2.6, 2.6, 2.2, k * 16.4, 0, z, C.dhull);
            s.box(3.0, 0.3, 2.6, k * 16.4, 2.6, z, C.plate);
            s.add(new BoxGeometry(1.8, 1.2, 1.8), C.plate, k * 15.4, 3.3, z, 0, 0, k * 0.35);
            g.add(new BoxGeometry(0.12, 0.9, 1.3), [0.6, 1.6, 3.4], k * 14.5, 3.05, z, 0, 0, k * 0.35);
            g.box(2.7, 0.2, 2.3, k * 16.4, 2.2, z, [0.6, 1.6, 3.4]);
            s.surf('paint');
            for (let x = 18.6; x < 38; x += 2.5) s.add(paintTop(2.3, 0.9), wear(x, z) < 0.15 ? 0x6a7a90 : 0x9cb4d8, k * x, 0.005, z, 0, 0, 0);
            s.surf('metal');
          }
        // THE DECK EDGE: armour plates along her coaming with their seams, and the edge lights in housings between them
        for (const k of [-1, 1])
          for (let z = Z0 + 6; z < Z1 - 6; z += 24) {
            s.box(0.9, 1.0, 22.6, k * 41.4, -1.2, z + 12, C.dhull);
            s.box(0.5, 0.4, 0.6, k * 41.9, -0.6, z, C.black);
            g.box(0.12, 0.2, 0.4, k * 42.2, -0.5, z, L.amber);
          }
        // THE ISLAND, at work: armour seams on its tiers, the approach lights down its face to the deck, two sensor dishes on its
        // top tier and the comms array between them, beacons at its corners
        for (const y of [4, 12, 20]) s.box(0.3, 0.3, 58, 42.9, y, -150, C.plate);
        s.box(0.3, 0.3, 42, 44.4, 28, -150, C.plate);
        s.box(0.3, 0.3, 30, 45.9, 37.2, -150, C.plate);
        for (let y = 2; y < 22; y += 2.4) g.box(0.2, 0.5, 0.5, 42.92, y, -121.5, y % 4.8 < 2.4 ? L.red : L.amber);
        for (const z of [-160, -140]) {
          s.cyl(0.5, 0.7, 2.2, 54.5, 45, z, C.dhull, 8);
          const d = new LatheGeometry(
            [
              [0.2, 0],
              [2.2, 0.5],
              [3.0, 1.2],
              [2.85, 1.25],
              [2.05, 0.62],
              [0.2, 0.15],
            ].map(([r, y]) => new Vector2(r, y)),
            14,
          );
          s.add(d, C.cream, 54.5, 47.6, z, -0.5, 0, 0.25);
          tube(s, C.dhull, [54.5, 47.9, z], [54.5 - 0.4, 49.4, z + 0.8], 0.06, 4);
        }
        for (let i = 0; i < 4; i++) s.cyl(0.08, 0.08, 4 + i, 47.4 + i * 1.2, 45, -163, C.dhull, 4); // (the comms array, clear of the mast's lattice)
        for (const [x, z] of [
          [46.5, -165.5],
          [58, -165.5],
          [46.5, -134.5],
          [58, -134.5],
        ])
          g.ball(0.35, x, 45.3, z, L.red, 1, 1, 1, 5);
      },
      {
        cast: true,
        lod: false, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
      },
    );
    def(
      'bridge',
      (s, g) => {
        // THE ADMIRAL'S TOWER, standing on the flagship's hull beside the Conning Loop: src/world/props/bridge.js (r12, DRE-G3:
        // it "reads as stacked plain boxes"; now set-in windows with hoods and mullions, a raked lit flag bridge with its wings,
        // plating on every face, the stair up the road side, railed walkways, floodlights, radome, aerials and the lattice mast).
        // Broadside.js stands its two radars on the radar deck at (-5, 44, -8) and (5, 44, 12).
        bridgeParts(s, g);
      },
      { cast: true, lod: false }, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
    );
    // A LINER OF HEAT inside a bell: the inner face of the bell's own curve, and past the throat a short lined chamber going on
    // into the engine (`dch` deep), its vertices coloured by depth from soot at the lip to the drive's hue, `pk`, at the floor
    // of the chamber (a drive is hottest where the gas is densest and cools as it expands), drawn in the glow layer. (r13, as
    // DRE-R2 on the frigates, the reviewer of 13 December on the flagship's drives at s 780-900: "rows of cream-white glowing
    // discs": the liner ran to 3.0 and the throat was a flat disc at 4.0, white under the bloom. Nothing here passes 1.5 a
    // channel but the very bottom of the well, and the throat is a well, not a lid.)
    const hotLiner = (prof, seg, x, y, z, pk, dch) => {
      const Ln = -prof[0][1],
        r0 = prof[prof.length - 1][0],
        inner = [
          [r0 * 0.82, dch],
          [r0 * 0.9, dch * 0.5],
          ...prof
            .slice()
            .reverse()
            .map(([q, h]) => [q * 0.92, h]),
        ],
        geo = new LatheGeometry(
          inner.map(([q, h]) => new Vector2(q, h)),
          seg,
        ),
        n = inner.length,
        col = [];
      for (let i = 0; i <= seg; i++)
        for (let j = 0; j < n; j++) {
          const d = (inner[j][1] + Ln) / (Ln + dch), // (0 at the lip, 1 at the chamber's floor)
            k = 0.03 + 0.97 * Math.pow(d, 2.6),
            w = Math.pow(d, 6) * 0.25;
          col.push(pk[0] * k + w, pk[1] * k + w, pk[2] * k + w);
        }
      geo.setAttribute('color', new Float32BufferAttribute(col, 3));
      geo.rotateX(Math.PI / 2);
      geo.translate(x, y, z);
      return geo;
    };
    // a geometry turned inside out: what was its back is its face (the inside of a shroud, seen from behind it)
    const inward = (geo) => {
      const ix = geo.index.array,
        nr = geo.attributes.normal.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
      return geo;
    };
    def(
      'engine',
      (s, g) => {
        // ONE MAIN DRIVE of the flagship, set into her stern (z = 0 is four metres inside her), firing towards -Z. Not one bucket
        // but a CLUSTER OF SEVEN CHAMBERS INSIDE AN ARMOURED SHROUD, as the fleet builds them: the shroud's outer skin carries
        // twelve radiator fins along it, each hot along its edge, between a band at each end; its inner skin is lined; its lip
        // is rolled and carries four amber lamps. Inside, the thrust plate, ribbed, with the propellant manifold round it and a
        // feed line from the manifold to each chamber; each chamber hangs in its gimbal ring with the two rams that swing it, and
        // its bell is open, its inside graded from white-hot at the throat to dull red at the lip. (The plume, merged from the
        // seven, is drawn by render/Plume.js: `skyLife`, 0, 0, -21. It was one open bell with two pumps beside it.)
        // (Everything stays inside 14.6 m of the axis: the nearest two drives' axes are 31 m apart.)
        s.surf('metal');
        const RO = 13.4,
          RI = 12.5,
          ZF = -0.5,
          ZL = -19.5;
        // the shroud: outer skin, inner skin (facing in), the rolled lip
        s.add(new CylinderGeometry(RO, RO, ZF - ZL, 24, 1, true), C.dhull, 0, 0, (ZF + ZL) / 2, Math.PI / 2, 0, 0);
        s.add(inward(new CylinderGeometry(RI, RI, -2.4 - ZL, 24, 1, true)), C.hull, 0, 0, (-2.4 + ZL) / 2, Math.PI / 2, 0, 0);
        s.add(new TorusGeometry((RO + RI) / 2, (RO - RI) / 2 + 0.12, 4, 24), C.plate, 0, 0, ZL);
        for (const z of [-2.6, -17.2]) s.add(new TorusGeometry(RO + 0.08, 0.42, 3, 24), C.plate, 0, 0, z);
        // the radiator fins, hot along their edges
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, // (the lamps on the lip stand between them, at 45 degrees)
            c = Math.cos(a),
            n = Math.sin(a);
          s.add(new BoxGeometry(0.34, 1.15, 13.8), C.plate, c * (RO + 0.5), n * (RO + 0.5), -9.9, 0, 0, a - Math.PI / 2);
          g.add(new BoxGeometry(0.16, 0.12, 13.2), [1.5, 0.32, 0.14], c * (RO + 1.1), n * (RO + 1.1), -9.9, 0, 0, a - Math.PI / 2);
        }
        // (THE SHROUD FROM THE SIDE, 12 December: from the road it read as a plain dark drum. Now: two more plate seams round it; the
        //  skin blued and bronzed by the heat in three bands towards the lip, a few centimetres proud; between each pair of fins a
        //  coolant line along it in its clamps, from the stern plate to the after band; and on three of the bays an access hatch,
        //  its handle and its lamp.)
        for (const z of [-7.4, -12.4]) s.add(new TorusGeometry(RO + 0.04, 0.13, 3, 24), C.black, 0, 0, z);
        for (const [z0, z1, col] of [
          [-19.3, -18.7, 0x5a6278],
          [-18.7, -18.1, 0x6e6250],
          [-18.1, -17.6, 0x4c4a44],
        ])
          s.add(new CylinderGeometry(RO + 0.04, RO + 0.04, z1 - z0, 24, 1, true), col, 0, 0, (z0 + z1) / 2, Math.PI / 2, 0, 0); // (its height z1 - z0, positive: a negative one turned the band inside out)
        for (let i = 0; i < 12; i++) {
          const a = ((i + 0.5) / 12) * Math.PI * 2,
            c = Math.cos(a),
            n = Math.sin(a);
          tube(s, C.plate, [c * (RO + 0.32), n * (RO + 0.32), -3.0], [c * (RO + 0.32), n * (RO + 0.32), -16.8], 0.26, 5);
          for (const z of [-5, -10, -15]) s.add(new BoxGeometry(0.9, 0.5, 0.4), C.black, c * (RO + 0.22), n * (RO + 0.22), z, 0, 0, a - Math.PI / 2);
          if (i % 4 === 1) {
            const h = ((i + 0.5 + 0.22) / 12) * Math.PI * 2,
              hc = Math.cos(h),
              hn = Math.sin(h);
            s.add(new BoxGeometry(1.7, 0.14, 2.4), C.plate, hc * (RO + 0.06), hn * (RO + 0.06), -8.6, 0, 0, h - Math.PI / 2);
            s.add(new BoxGeometry(0.7, 0.14, 0.12), C.black, hc * (RO + 0.17), hn * (RO + 0.17), -9.4, 0, 0, h - Math.PI / 2);
            g.add(new BoxGeometry(0.3, 0.12, 0.3), L.amber, hc * (RO + 0.16), hn * (RO + 0.16), -7.7, 0, 0, h - Math.PI / 2);
          }
        }
        // the lamps on the lip
        for (let i = 0; i < 4; i++) {
          const a = i * 1.5708 + 0.7854,
            c = Math.cos(a),
            n = Math.sin(a);
          s.add(new BoxGeometry(0.9, 0.5, 0.9), C.black, c * (RO + 0.2), n * (RO + 0.2), ZL + 0.9, 0, 0, a - Math.PI / 2);
          g.add(new BoxGeometry(0.55, 0.2, 0.55), L.amber, c * (RO + 0.5), n * (RO + 0.5), ZL + 0.9, 0, 0, a - Math.PI / 2);
        }
        // the thrust plate, its ribs and the manifold round it
        s.add(new CylinderGeometry(RI + 0.05, RI + 0.05, 2.4, 24), C.dhull, 0, 0, -1.2, Math.PI / 2, 0, 0);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          bar(s, C.plate, [Math.cos(a) * 4.6, Math.sin(a) * 4.6, -2.7], [Math.cos(a) * 12.3, Math.sin(a) * 12.3, -2.7], 0.6, 0.7);
        }
        s.add(new TorusGeometry(11.2, 0.55, 4, 24), C.black, 0, 0, -3.3);
        // the seven chambers
        const CH = [[0, 0, 4.0, 9.5, -8.0]];
        for (let i = 0; i < 6; i++) CH.push([Math.cos((i / 6) * Math.PI * 2 + 0.5236) * 8.2, Math.sin((i / 6) * Math.PI * 2 + 0.5236) * 8.2, 3.8, 9.0, -8.5]);
        for (const [x, y, r, Ln, zt] of CH) {
          const prof = [];
          for (let i = 0; i <= 5; i++) {
            const t = 1 - i / 5;
            prof.push([r * (0.36 + 0.64 * Math.pow(t, 0.62)), -t * Ln]);
          }
          const skin = new LatheGeometry(
            prof.map(([q, h]) => new Vector2(q, h)),
            12,
          );
          skin.rotateX(Math.PI / 2);
          s.add(skin, C.dhull, x, y, zt);
          const PK = [1.5, 0.84, 0.3], // (the drive's hue: its plume's, skyLife)
            dch = r * 0.4;
          g.add(hotLiner(prof, 14, x, y, zt, PK, dch), [1, 1, 1]);
          g.add(
            new CircleGeometry(r * 0.3, 12),
            PK.map((v) => v * 0.85),
            x,
            y,
            zt + dch - 0.02,
            0,
            Math.PI,
            0,
          );
          g.add(
            new TorusGeometry(r * 0.17, r * 0.025, 3, 12),
            PK.map((v) => v + 0.2),
            x,
            y,
            zt + dch - 0.06,
          );
          s.add(new TorusGeometry(r, Math.max(0.08, r * 0.05), 3, 12), C.black, x, y, zt - Ln);
          // the chamber from the plate down to the throat, its gimbal ring, the two rams that swing it, its feed line
          s.add(new CylinderGeometry(r * 0.42, r * 0.38, -2.4 - zt + 0.2, 10, 1, true), C.plate, x, y, (zt - 0.2 - 2.4) / 2, Math.PI / 2, 0, 0);
          s.add(new TorusGeometry(r * 0.55, 0.22, 3, 10), C.black, x, y, zt + 1.6);
          const out = Math.hypot(x, y) > 1 ? [x / Math.hypot(x, y), y / Math.hypot(x, y)] : [1, 0];
          for (const k of [-1, 1]) {
            const px = -out[1] * k,
              py = out[0] * k;
            tube(s, C.plate, [x + px * r * 0.95, y + py * r * 0.95, -2.4], [x + px * r * 0.58, y + py * r * 0.58, zt + 1.4], 0.22, 5);
          }
          if (x || y) tube(s, C.black, [out[0] * 11.2, out[1] * 11.2, -3.3], [x + out[0] * r * 0.42, y + out[1] * r * 0.42, -4.6], 0.3, 5); // (the middle one is fed through the plate)
        }
        s.surf(null);
      },
      { glowAnim: 'flicker', lod: false }, // (six of them: no batch is heavy enough for a far version, Scatter.buildSteps. It casts no shadow: what it would shade is the empty space behind her)
    );
    // an ENGINE BELL opening DOWNWARD from its throat at (x, y, z): the turned skin, its inside lined with the heat, the throat
    // alight, the lip rolled, a stiffening band round it. (Turned about Y as it stands: nothing is rotated, so its glow and its
    // skin cannot part company.)
    // (`far`: the skin in three lengths, no rolled lip or band: the near one's glow is drawn inside it all the same)
    const bellDown = (s, g, x, y, z, r, Ln, seg = 12, far = false) => {
      const prof = [],
        nb = far ? 3 : 5;
      for (let i = 0; i <= nb; i++) {
        const t = 1 - i / nb;
        prof.push([r * (0.36 + 0.64 * Math.pow(t, 0.62)), y - t * Ln]);
      }
      s.add(
        new LatheGeometry(
          prof.map(([q, h]) => new Vector2(q, h)),
          seg,
        ),
        C.dhull,
        x,
        0,
        z,
      );
      if (far) return;
      g.add(
        new LatheGeometry(
          prof
            .slice()
            .reverse()
            .map(([q, h]) => new Vector2(q * 0.95, h)),
          seg,
        ),
        [L.engine[0] * 0.4, L.engine[1] * 0.4, L.engine[2] * 0.4],
        x,
        0,
        z,
      );
      g.add(new CircleGeometry(r * 0.36, seg), L.engine, x, y - 0.05, z, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(r, Math.max(0.05, r * 0.045), 4, seg), C.black, x, y - Ln, z, Math.PI / 2, 0, 0);
      s.add(new TorusGeometry(r * 0.8, Math.max(0.04, r * 0.03), 4, seg), C.plate, x, y - Ln * 0.62, z, Math.PI / 2, 0, 0);
    };
    // WHAT HOLDS THE ROAD UP where nothing else does: a lift unit clamped under the deck (origin on the road, -Y down),
    // its two thrusters burning down. A plate girder across under the road, flanged top and bottom and stiffened down
    // its web, bolted up into the deck through a clamp shoe at each end; under each end a thruster hung in its yoke on
    // a pin, the drum of its pump with its bands, two rams from the girder that steer it, and the bell under it, open,
    // lit inside; between them the tank, strapped to the girder, its feed lines running out along the girder to each
    // drum; a lamp under the tank, red at the port end, green at the starboard. (The plumes are drawn at 5.6, -6.4, 0:
    // see `skyLife`. It was a bar on two lampshades.)
    // (FAR, from 120 m: one builder with the near one. The girder still an I (pale flanges, dark web: it was one dark bar) with
    //  its stiffeners, the shoes, each thruster's yoke and pin, its drum with its two bands as colour, the rams, the bell turned
    //  through the same curve, the tank with its round ends and its brackets. Left out: bolts, lugs, the bells' lips, collars,
    //  straps, feed lines, lamp housings.)
    const NOGLOW = () => {
      const q = new Geo();
      q.glow = true;
      return q;
    };
    const roadpodB = (s, g, far) => {
      s.surf('metal');
      // the girder and its shoes
      s.box(15, 0.3, 3.2, 0, -2.1, 0, C.plate);
      s.box(15, 1.0, 0.5, 0, -3.1, 0, C.dhull);
      s.box(15, 0.3, 3.2, 0, -3.4, 0, C.plate);
      for (let x = -6.25; x <= 6.3; x += 2.5) for (const k of [-1, 1]) s.box(0.22, 1.0, 1.25, x, -3.1, k * 0.86, C.dhull); // (far too: the web's ribs are what the girder looks like from the side)
      for (const k of [-1, 1]) {
        s.box(1.8, 0.4, 4.4, k * 6.6, -2.2, 0, C.dhull);
        if (!far)
          for (const dx of [-0.5, 0.5]) for (const z of [-1.8, 1.8]) s.decal('stud', 0.24, 0.24, k * 6.6 + dx, -2.2, z, { n: [0, -1, 0], col: C.black }); // (r15: the shoe's bolt heads as `stud` decals on its underside: 4 boxes were 48 triangles)
      }
      // the thrusters
      for (const k of [-1, 1]) {
        const x = k * 5.6;
        for (const e of [-1, 1]) s.box(0.3, 1.5, 2.0, x + e * 1.55, -4.9, 0, C.dhull); // the yoke's cheeks
        s.add(new CylinderGeometry(0.3, 0.3, 3.5, far ? 4 : 6, 1, far), C.black, x, -4.3, 0, 0, 0, Math.PI / 2); // the pin
        if (far) {
          // (the drum and its two bands, as colour at the bands' heights; its underside closed)
          for (const [y0, y1, col] of [
            [-4.6, -4.42, C.plate],
            [-4.42, -3.68, C.hull],
            [-3.68, -3.5, C.plate],
          ])
            s.add(new CylinderGeometry(1.26, 1.26, y1 - y0, 8, 1, true), col, x, (y0 + y1) / 2, 0);
          s.add(new CircleGeometry(1.26, 8), C.hull, x, -4.6, 0, Math.PI / 2, 0, 0);
        } else {
          s.cyl(1.25, 1.25, 1.1, x, -4.6, 0, C.hull, 10);
          for (const y of [-4.5, -3.6]) s.add(new TorusGeometry(1.27, 0.08, 3, 10), C.plate, x, y, 0, Math.PI / 2, 0, 0);
          s.cyl(0.66, 0.66, 0.3, x, -4.85, 0, C.dhull, 8); // the gimbal collar at the throat
        }
        // the rams that steer it, from the girder's underside down to lugs on the drum
        for (const z of [-1.25, 1.25]) {
          if (far) {
            s.add(
              along(
                new CylinderGeometry(0.16, 0.16, dist([x - k * 1.6, -3.65, z], [x - k * 0.55, -4.55, z * 0.7]), 3, 1, true),
                [x - k * 1.6, -3.65, z],
                [x - k * 0.55, -4.55, z * 0.7],
              ),
              C.plate,
            );
            continue;
          }
          s.box(0.5, 0.25, 0.5, x - k * 1.6, -3.65, z, C.dhull);
          tube(s, C.plate, [x - k * 1.6, -3.65, z], [x - k * 0.9, -4.3, z * 0.8], 0.14, 5);
          tube(s, C.black, [x - k * 0.9, -4.3, z * 0.8], [x - k * 0.55, -4.55, z * 0.7], 0.08, 4);
        }
        bellDown(s, g, x, -4.6, 0, 1.5, 1.8, far ? 8 : 10, far);
      }
      // the tank, its straps and brackets, the feed lines
      s.add(new CylinderGeometry(0.85, 0.85, 4.6, far ? 8 : 10, 1, true), C.cream, 0, -4.4, 0, 0, 0, Math.PI / 2);
      for (const k of [-1, 1])
        s.add(new SphereGeometry(0.85, far ? 8 : 10, far ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), C.cream, k * 2.3, -4.4, 0, 0, 0, (-k * Math.PI) / 2);
      for (const x of [-1.4, 1.4]) {
        if (!far) s.add(new TorusGeometry(0.88, 0.07, 3, 10), C.dhull, x, -4.4, 0, 0, Math.PI / 2, 0);
        s.box(0.3, 0.5, 1.0, x, -3.75, 0, C.dhull);
      }
      if (!far) {
        for (const k of [-1, 1]) {
          tube(s, C.black, [k * 3.1, -4.4, 0], [k * 3.6, -4.4, 0.6], 0.11, 4);
          tube(s, C.black, [k * 3.6, -4.4, 0.6], [k * 4.4, -4.6, 0.75], 0.11, 4);
          tube(s, C.black, [k * 4.4, -4.6, 0.75], [k * 4.45, -4.5, 0.0], 0.11, 4);
        }
        // the lamps
        s.box(0.5, 0.25, 0.5, 0, -5.5, 0, C.dhull);
        for (const k of [-1, 1]) s.box(0.4, 0.3, 0.4, k * 7.4, -2.9, 0, C.dhull);
      }
      g.box(0.36, 0.14, 0.36, 0, -5.62, 0, L.amber);
      for (const k of [-1, 1]) g.box(0.3, 0.2, 0.3, k * 7.62, -2.85, 0, k > 0 ? [0.5, 3.2, 1.0] : L.red);
      s.surf(null);
    };
    def('roadpod', (s, g) => roadpodB(s, g, false), { glowAnim: 'throb', far: (s) => roadpodB(s, NOGLOW(), true) });
    def(
      'launch',
      (s, g) => {
        // THE ADMIRAL'S BARGE, with the weekend crowd aboard: a little ship that hovers off the course, bow to +X. Her hull
        // lofted, slab-sided above a chine and flat beneath, cream with her red band and a row of lit ports along it, the
        // glazed nose where her pilot sits; her deck on it with its coaming, the four rows of seats stepping up aft (the crowd
        // sits on them: `seats` in Broadside.js) and a rail round the deck on its posts; under her two lift drives in their
        // pods, bolted to her bottom, bells down and lit; at her stern the two cruise drives, the mast with its lamp and the
        // ensign staff; lamps red to port, green to starboard. (It was an egg under a board.)
        s.surf('metal');
        // (a section centred on z = 2 before the turn is centred on z = -2 after it, under the deck)
        const sec = (w, b, c = 0) => [
          [2 + w, -0.98],
          [2 + w, -2.6 + c],
          [2 + w * 0.82, -3.6 + c * 0.6],
          [2 - w * 0.82, -3.6 + c * 0.6],
          [2 - w, -2.6 + c],
          [2 - w, -0.98],
        ];
        const hull = loft([
          { pts: sec(7.0, 0, 0.6), z: -16.2 },
          { pts: sec(8.0, 0), z: -13 },
          { pts: sec(8.0, 0), z: 9 },
          { pts: sec(5.4, 0, 0.5), z: 14.5 },
          { pts: sec(1.4, 0, 1.4), z: 17.6 },
        ]);
        hull.rotateY(Math.PI / 2); // (lofted along Z, laid along X: its z becomes x, its x becomes -z)
        s.add(hull, C.cream);
        // her band, her ports, the glazed nose
        // (along the middle of her, x from -13 to 9, her sides stand at z = -2 +/- 8)
        for (const k of [-1, 1]) {
          s.surf('paint');
          s.box(22, 0.5, 0.12, -2, -2.75, -2 + k * 8.04, C.red);
          s.surf('metal');
          for (let x = -12; x <= 6; x += 3) {
            s.box(1.2, 0.7, 0.14, x, -2.0, -2 + k * 8.05, C.dhull);
            g.box(0.9, 0.45, 0.1, x, -1.88, -2 + k * 8.1, L.amber);
          }
        }
        // the pilot's blister on her nose: a faceted canopy of dark glass on the hull's top, framed, lit within (lofted about z = 2:
        // the turn that lays it along x puts it at z = -2, her middle)
        s.surf('paint');
        s.add(
          loft(
            [
              [13.8, 1.5, 1.05],
              [15.6, 1.25, 0.95],
              [17.0, 0.6, 0.45],
            ].map(([x, w, h]) => ({
              pts: [
                [2 + w, -1.1],
                [2 + w * 0.8, -1.0 + h * 0.75],
                [2 + w * 0.35, -1.0 + h],
                [2 - w * 0.35, -1.0 + h],
                [2 - w * 0.8, -1.0 + h * 0.75],
                [2 - w, -1.1],
              ],
              z: x,
            })),
          ).rotateY(Math.PI / 2),
          C.navy,
        );
        s.surf('metal');
        for (const x of [14.6, 15.9]) s.box(0.12, 0.08, 2.6, x, -1.0 + (x < 15 ? 1.0 : 0.82), -2, C.dhull);
        g.box(0.1, 0.12, 1.8, 14.3, -0.55, -2, [2.2, 2.0, 1.6]);
        // the plating strakes along her sides, the rubbing strake on her chine, the attitude jets on her quarters
        for (const k of [-1, 1]) {
          s.box(26, 0.18, 0.14, -2.5, -3.35, -2 + k * 8.06, C.plate);
          s.box(24, 0.3, 0.22, -2.5, -3.75, -2 + k * 7.0, C.dhull);
          for (const x of [-12.5, 8]) {
            s.box(0.7, 0.6, 0.5, x, -2.6, -2 + k * 8.2, C.dhull);
            for (const [dy, dz] of [
              [0.42, 0],
              [0, k * 0.4],
            ])
              s.add(new CylinderGeometry(0.07, 0.13, 0.22, 6), C.black, x, -2.3 + dy, -2 + k * 8.2 + dz, dz ? (k * Math.PI) / 2 : 0, 0, 0);
          }
        }
        // the deck, its coaming and its rail
        s.box(30, 1, 15.6, 0, -1, -2, C.deck);
        s.box(30.4, 0.35, 0.4, 0, 0, 5.6, C.plate);
        s.box(30.4, 0.35, 0.4, 0, 0, -9.6, C.plate);
        for (const k of [-1, 1]) s.box(0.4, 0.35, 15.6, k * 15, 0, -2, C.plate);
        for (let x = -14; x <= 14; x += 4) s.box(0.14, 1.1, 0.14, x, 0.35, 5.6, C.plate);
        for (const k of [-1, 1]) for (let z = 2; z >= -8; z -= 5) s.box(0.14, 1.1, 0.14, k * 15, 0.35, z, C.plate);
        s.box(29, 0.14, 0.14, 0, 1.4, 5.6, C.plate);
        s.box(29, 0.08, 0.08, 0, 0.85, 5.6, C.plate); // (the mid rail)
        for (const k of [-1, 1]) s.box(0.14, 0.14, 14.8, k * 15, 1.4, -1.8, C.plate);
        // the seats: four rows stepping up aft, a kick strip at the foot of each
        // (each tier a block down to the deck, a lit nosing at its front edge, a painted seat-back along its rear, two aisles
        //  marked through, cheeks at the ends; the back wall behind the top tier with the fleet's band along it)
        for (let i = 0; i < 4; i++) {
          const z = -1 - i * 2,
            top = (i + 1) * 1.1;
          s.box(28, top, 2, 0, 0, z, C.plate);
          s.surf('paint');
          s.box(27.4, 0.5, 0.26, 0, top, z - 0.82, i % 2 ? C.red : C.navy);
          s.surf('metal');
          g.box(28, 0.07, 0.06, 0, top - 0.16, z + 1.03, [1.6, 0.85, 0.25]);
          for (const x of [-5, 5]) s.box(1.2, 0.04, 2, x, top, z, C.black);
          for (const k of [-1, 1]) s.box(0.3, 0.7, 2.0, k * 14.15, top - 0.05, z, C.dhull);
        }
        s.box(28.6, 5.8, 0.3, 0, 0, -8.15, C.dhull);
        s.surf('paint');
        s.box(28.6, 0.5, 0.06, 0, 5.0, -7.97, C.red);
        s.surf('metal');
        g.box(26, 0.3, 0.3, 0, -0.9, 5.95, L.amber);
        // the lift drives, in their pods under her (their plumes: see skyLife, at 12, -5.9, -6)
        for (const x of [-12, 12]) {
          s.cyl(2.3, 2.1, 0.6, x, -4.0, -6, C.dhull, 12);
          s.cyl(2.1, 2.1, 0.5, x, -3.45, -6, C.hull, 12);
          for (const a of [0.4, 2.0, 3.6, 5.2]) s.cyl(0.12, 0.12, 0.15, x + Math.cos(a) * 2.0, -4.12, -6 + Math.sin(a) * 2.0, C.black, 5);
          bellDown(s, g, x, -4.0, -6, 2.0, 1.9, 12);
        }
        // the cruise drives at her stern, their throats glowing, and the block they sit in
        s.box(1.6, 2.2, 8, -16.6, -3.1, -2, C.dhull);
        for (const z of [-4.4, 0.4]) {
          s.add(new CylinderGeometry(1.25, 1.0, 1.8, 10, 1, true), C.black, -18.2, -2.0, z, 0, 0, Math.PI / 2);
          g.add(new CircleGeometry(0.85, 10), L.engine, -17.45, -2.0, z, 0, -Math.PI / 2, 0);
        }
        // the mast and its lamp, the ensign staff, the side lamps
        s.cyl(0.12, 0.18, 7, -14, 0, -8.5, C.dhull, 6);
        s.box(0.12, 0.12, 2.4, -14, 5.2, -8.5, C.dhull);
        g.ball(0.3, -14, 7.2, -8.5, [3.0, 3.0, 3.2], 1, 1, 1, 5);
        s.cyl(0.06, 0.06, 3, -14.6, 0.35, -2, C.plate, 4);
        s.surf('paint');
        s.box(0.05, 0.9, 1.4, -14.6, 2.3, -1.25, C.red);
        s.surf('metal');
        for (const k of [-1, 1]) {
          s.box(0.6, 0.4, 0.5, 4, -1.6, -2 + k * 8.2, C.dhull);
          g.box(0.4, 0.3, 0.3, 4, -1.55, -2 + k * 8.42, k > 0 ? [0.5, 3.2, 1.0] : L.red);
        }
        s.surf(null);
      },
      { cast: true, glowAnim: 'throb', lod: false, air: 'a barge holding station on her lift drives (their plumes burn under her)' }, // (no far version: no batch of it is ever heavy enough for the engine to draw one (Scatter.buildSteps), and a far one that is never drawn only drifts from the near one)
    );
    // (FAR, from 900 m: they hold station two to five kilometres out, sixteen of them, and were drawn whole at any distance: 57
    //  thousand triangles a frame. The same numbers, the habitat ring, turrets and bells in fewer sides, the radiators without
    //  their ribs. Their lamps and lit bells are the near ones still: the glow is drawn at every distance.)
    const FBLUE = [0.62, 1.0, 1.9];
    const frigateB = (s, g, far) => {
      // ANOTHER SHIP OF THE FLEET, a long way off: bow to +Z, and no way up. Her hull lofted through eight-sided sections, slab
      // sided, from her ram bow back to the drive section, banded with a frame every twenty metres; her colours, red bands
      // right round; the habitat ring on its four spokes, lit all round; the turrets above and below alike; four radiators
      // ribbed and hot along the edge; the drive section broader, its after plate and the four open bells, lit inside (the
      // plumes come out of them: `skyLife`, 12, 12, -221.2; each bell stands on its collar 4 m proud of the after plate, its chamber in the collar); the mast at her bow with its blue lamp; lamps along her quarters.
      // (She was a stretched ball.)
      s.surf('metal');
      const oct = (r) => {
        const out = [];
        for (let i = 0; i < 8; i++) out.push([Math.cos((i + 0.5) * 0.7854) * r, Math.sin((i + 0.5) * 0.7854) * r]);
        return out;
      };
      s.add(
        loft([
          { pts: oct(1.5), z: 172 },
          { pts: oct(11), z: 130 },
          { pts: oct(20), z: 60 },
          { pts: oct(22.5), z: -40 },
          { pts: oct(21), z: -118 },
        ]),
        C.hull,
      );
      s.add(
        loft([
          { pts: oct(25), z: -116 },
          { pts: oct(26), z: -150 },
          { pts: oct(26), z: -196 },
          { pts: oct(22), z: -205 },
        ]),
        C.dhull,
      );
      // the frames round her, every twenty metres (eight-sided, as she is)
      for (let z = 120; z > -116; z -= 20) {
        const r = z > 60 ? 20 - ((z - 60) / 70) * 9 : z > -40 ? 20 + ((60 - z) / 100) * 2.5 : 22.5 - ((-40 - z) / 78) * 1.5;
        s.add(new TorusGeometry(r + 0.3, 0.55, 3, 8), C.plate, 0, 0, z, 0, 0, 0.3927); // (its corners on hers)
      }
      for (const z of [-150, -192]) s.add(new TorusGeometry(26.4, 0.7, 3, 8), C.plate, 0, 0, z, 0, 0, 0.3927);
      // her colours
      s.surf('paint');
      for (const [z, r] of [
        [95, 16.5],
        [-60, 22.6],
      ])
        s.add(new TorusGeometry(r + 0.35, 1.6, 3, 8), C.red, 0, 0, z, 0, 0, 0.3927);
      s.surf('metal');
      // the habitat ring and its spokes
      s.torus(46, 3.6, 0, 0, 20, C.dhull, 0, 0, 6.283, far ? 16 : 24);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        tilt(s, new BoxGeometry(3, 26, 4), C.dhull, Math.cos(a) * 33, Math.sin(a) * 33, 20, 0, 0, a - 1.5708);
      }
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283;
        g.box(1.6, 1.6, 0.5, Math.cos(a) * 46, Math.sin(a) * 46, 23.7, L.amber);
      }
      // the radiators, ribbed, on their booms, hot along the after edge
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708,
          c = Math.cos(a),
          n = Math.sin(a);
        // (their roots on the flats of the drive section, 24 m out)
        tilt(s, new BoxGeometry(1.2, 52, 46), C.navy, c * 50, n * 50, -132, 0, 0, a - 1.5708);
        if (!far) for (let z = -152; z <= -112; z += 8) tilt(s, new BoxGeometry(2.0, 52.4, 0.8), C.plate, c * 50, n * 50, z, 0, 0, a - 1.5708);
        tilt(g, new BoxGeometry(0.6, 50, 1), L.red, c * 50.5, n * 50.5, -155.4, 0, 0, a - 1.5708);
      }
      // the turrets, above and below alike
      for (const k of [-1, 1])
        for (const z of [40, 90]) {
          const r = z > 60 ? 20 - ((z - 60) / 70) * 9 : 20 + ((60 - z) / 100) * 2.5,
            y = k * (r * 0.924 - 0.3); // (on the flat of her back, or of her belly)
          s.cyl(7, 8, 4, 0, y - (k < 0 ? 4 : 0), z, C.dhull, far ? 8 : 10);
          s.add(new SphereGeometry(5.6, far ? 8 : 10, far ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2), C.hull, 0, y + k * 4, z, k < 0 ? Math.PI : 0, 0, 0);
          for (const x of [-2, 2]) s.cyl(0.9, 1.1, 30, x, y + k * 5, z + 16, C.black, far ? 4 : 6, Math.PI / 2);
        }
      // lamps along her quarters
      for (let z = -90; z < 110; z += 14)
        for (let i = 0; i < 4; i++) {
          const a = i * 1.5708 + 0.785,
            r = z > 60 ? 20 - ((z - 60) / 70) * 9 : 20 + ((60 - z) / 100) * 2.5;
          g.box(0.7, 0.7, 7, Math.cos(a) * (r * 0.924 + 0.2), Math.sin(a) * (r * 0.924 + 0.2), z, L.amber);
        }
      // the drives
      for (const [x, y] of [
        [-12, -12],
        [12, -12],
        [-12, 12],
        [12, 12],
      ])
        bell(s, g, [x, y, -209.2], 9.4, 12, FBLUE, C.black, far ? 8 : 12); // (her drives burn blue, as her plumes do: skyLife)
      // the mast at her bow
      s.cyl(0.5, 0.5, 60, 0, 0, 200, C.plate, 5, Math.PI / 2);
      g.ball(1.4, 0, 0, 231, L.blue, 1, 1, 1, 6);
      s.surf(null);
    };
    def('frigate', (s, g) => frigateB(s, g, false), { far: (s) => frigateB(s, NOGLOW(), true) });
    // THE SPOIL LINE (src/world/props/conveyor.js, r12 DRE-G6): the belt conveyor from the auger's cut across the Rollers and the
    // Ejecta Field to its head house and heap (`_spoilLine` lays it). A span is laid with a sheared basis (plumb legs, the belt on
    // the slope), so it keeps its far version by hand from the same builder.
    def('conveyor', (s, g) => conveyorSpan(s, g, false), { cast: true, far: (s) => conveyorSpan(s, NOGLOW(), true) });
    def('convhead', (s, g) => conveyorEnd(s, g, false, true), { cast: true, lod: false });
    def('convtail', (s, g) => conveyorEnd(s, g, false, false), { cast: true, lod: false });
    def('spoil', (s, g) => spoilHeap(s, g), { cast: true, lod: false });
    // the mine's machines (props/quarry.js: r13, DRE-R1 / DRE-H9): on the quarry's benches, at the drill site, along the road
    def('haultruck', (s, g) => haulTruck(s, g, false), { far: (s) => haulTruck(s, NOGLOW(), true) }); // (r15: the far version keeps the grille and the load: r14 had it `lod: false` for losing them)
    def('faceshovel', (s, g) => faceShovel(s, g, false), { far: (s) => faceShovel(s, NOGLOW(), true) });
    def('lighttower', (s, g) => lightTower(s, g, false), { far: (s) => lightTower(s, NOGLOW(), true) });
    def('derrick', (s, g) => drillDerrick(s, g, false), { cast: true, far: (s) => drillDerrick(s, NOGLOW(), true) });
    def('surveymast', (s, g) => surveyMast(s, g, false), { glowAnim: 'throb', far: (s) => surveyMast(s, NOGLOW(), true) });
    for (const k in N) K[k] = N[k];
    return K;
  }
  *skyLife() {
    yield* super.skyLife();
    // Every engine in the anchorage, burning: one instanced mesh. Each entry is a prop, where its nozzle is, which way
    // the gas goes, the nozzle's radius and how long the plume stands.
    if (spent()) yield;
    const E = [
      ['roadpod', [5.6, -6.4, 0], [0, -1, 0], 1.45, 10],
      ['roadpod', [-5.6, -6.4, 0], [0, -1, 0], 1.45, 10],
      ['engine', [0, 0, -21], [0, 0, -1], 12.4, 170],
      ['launch', [12, -5.9, -6], [0, -1, 0], 2, 9],
      ['launch', [-12, -5.9, -6], [0, -1, 0], 2, 9],
      ['carrier', [-22, -30, -269.7], [0, 0, -1], 9.6, 130],
      ['carrier', [0, -30, -269.7], [0, 0, -1], 9.6, 130],
      ['carrier', [22, -30, -269.7], [0, 0, -1], 9.6, 130],
      ['frigate', [-12, -12, -221.2], [0, 0, -1], 8.2, 120],
      ['frigate', [12, -12, -221.2], [0, 0, -1], 8.2, 120],
      ['frigate', [-12, 12, -221.2], [0, 0, -1], 8.2, 120],
      ['frigate', [12, 12, -221.2], [0, 0, -1], 8.2, 120],
    ];
    // (r12, DRE-4: "her four drive plumes are very bright white", a frigate ~970 m off over the road at s 4140-4740. Her
    //  drives burn blue: the shell's tint is a deeper, darker blue, so the plume reads as blue gas round a white throat and
    //  not as four white bars. The throat itself is render/Plume.js's, the same for every engine.)
    const list = [];
    for (const [prop, at, d, r, len] of E) {
      if (spent(SL[0])) yield;
      if (!this.props[prop]) continue;
      const a = this._emitters(prop, at),
        b = this._emitters(prop, [at[0] + d[0], at[1] + d[1], at[2] + d[2]]);
      a.forEach((p, i) => {
        const dir = b[i].clone().sub(p),
          k = dir.length();
        list.push({ p, d: dir.divideScalar(k), r: r * k, len: len * k, tint: prop === 'frigate' ? [0.28, 0.46, 0.9] : [1.0, 0.56, 0.2] });
      });
    }
    if (spent()) yield;
    if (!list.length) return;
    if (spent()) yield;
    const uTime = { value: 0 };
    this.timeUniforms.push(uTime);
    if (spent()) yield;
    this.group.add(plumes(list, uTime));
  }

  *_auger() {
    if (spent()) yield;
    const f = featureOf(this.track, 'The Auger');
    if (spent()) yield;
    if (!f) return;
    // the road circles an axis 32 m to its right (see the layout): the shaft lies along that axis, and stops well short of the road
    if (spent()) yield;
    const a = this.frame(f.u0),
      L = (f.u1 - f.u0) * this.track.ds,
      R = 32,
      s = new Geo(),
      g = new Geo();
    if (spent()) yield;
    augerParts(s, g, L); // (src/world/props/auger.js: the screw, its collars, its bit and its drive)
    if (spent()) yield;
    yield;
    const grp = new Group();
    if (spent()) yield;
    grp.add(new Mesh(s.build(), this.propMat), new Mesh(g.build(), this.glowMat));
    if (spent()) yield;
    grp.children[0].castShadow = true;
    const X = new Vector3(a.r.x, a.r.y, a.r.z),
      Y = new Vector3(a.n.x, a.n.y, a.n.z),
      Z = new Vector3(a.t.x, a.t.y, a.t.z);
    if (spent()) yield;
    grp.position.set(a.p.x + X.x * R, a.p.y + X.y * R, a.p.z + X.z * R);
    // (up, right, forward is a right-handed set; right, up, forward is not, and a rotation made from it points the shaft somewhere else)
    if (spent()) yield;
    const q0 = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(Y, X, Z)),
      spin = new Quaternion(),
      AX = new Vector3(0, 0, 1);
    if (spent()) yield;
    grp.quaternion.copy(q0);
    if (spent()) yield;
    this.group.add(grp);
    if (spent()) yield;
    this.movers.push({ grp, fn: (o, t) => o.quaternion.copy(q0).multiply(spin.setFromAxisAngle(AX, t * 0.45)) });
    if (spent()) yield;
    yield;
  }

  // OLD POCKMARK'S FACE (r12: from the inverted Keelhaul the rock's top, three hundred metres under the battleship and lit full
  // by the sun, was "still a large pale surface": the land takes one tone at its height, the regolith's palest, with strata only
  // on steep faces). A rubble pile in space is not one colour: the fine dust drifts into the hollows and lies pale on the level,
  // and the ridges and the flanks of every heave and pit are bare rock, darker and browner; and across it all the big blotches
  // of older and newer ejecta. Each vertex of the rock's land is coloured again from its own slope (the normal it is shaded
  // with) and two scales of noise; the road's own verge, under 40 m from it, is left as it was, and the dust thins out
  // over the next hundred metres.
  *_regolith() {
    if (spent()) yield;
    const bare = [0.062, 0.055, 0.048]; // (linear: a dark stony asteroid's bare rock, as most are; the pale is dust)
    // (how far from the rock's own road, in plan: every road at any height crosses the rock somewhere in plan, the jumps and the
    //  corkscrew high over it, so the occupancy's open-sky distance left most of it as it was)
    const L = (this.rockLine || []).filter((q, i) => i % 3 === 0).map((q) => [q.p.x, q.p.z]),
      far = (x, z) => {
        let m = 1e12;
        for (const q of L) {
          const d = (q[0] - x) ** 2 + (q[1] - z) ** 2;
          if (d < m) m = d;
        }
        return Math.sqrt(m) - 12; // (the points are 36 m apart: a point between two is at most 18 m nearer the road than either)
      };
    if (!L.length) return;
    for (const isl of this.islands) {
      if (spent(SL[4])) yield;
      const geo = isl.mesh && isl.mesh.geometry;
      if (!geo || !geo.attributes.color || !geo.attributes.normal || !geo.index || !geo.index.count) continue;
      const P = geo.attributes.position,
        N = geo.attributes.normal,
        Cl = geo.attributes.color;
      for (let k = 0; k < P.count; k++) {
        if ((k & 255) === 0 && spent(SL[5])) yield;
        const x = P.getX(k),
          y = P.getY(k),
          z = P.getZ(k),
          ny = N.getY(k),
          gap = far(x, z);
        if (gap < 40) continue;
        const keep = smoothstep((gap - 40) / 10),
          away = smoothstep((gap - 60) / 110), // (the dust lies thick only where the road and its traffic are)
          blot = fbm3(x * 0.0042, 3.1, z * 0.0042, 3),
          grain = fbm3(x * 0.031, y * 0.02, z * 0.031, 2),
          rockK = smoothstep((0.93 - ny) / 0.3) * 0.8 + smoothstep((0.5 - blot) / 0.25) * 0.4 + away * 0.7,
          f = Math.min(1, rockK) * keep,
          sh = (0.62 + 0.5 * blot) * (0.86 + 0.28 * grain);
        for (let c = 0; c < 3; c++) {
          const v = Cl.getComponent(k, c);
          Cl.setComponent(k, c, (v + (bare[c] - v) * f) * (1 + (sh - 1) * keep));
        }
      }
      Cl.needsUpdate = true;
    }
    if (spent()) yield;
    yield;
  }

  // THE SPOIL LINE: the belt conveyor that takes what the auger cuts out across the rock (src/world/props/conveyor.js). It runs
  // 68 m off the road's left from the end of The Auger to the far side of the Ejecta Field, a station every 16 m: its belt 13 m
  // over the highest rock near it (so it is seen over the banks of rock the road runs between, and it goes straight over the
  // crater at s 6640 on tall trestles, as a belt would), the heights smoothed so it climbs no steeper than one in ten; every
  // trestle built to the rock under its station (one mesh); broken off wherever the rock rises to it or a road is near; the
  // tail house with its hopper at its start, the head house at its end and the heap under the head chute (the ore falls the
  // last few metres from the chute's mouth onto it, as a stacker drops it).
  // THE ROADSIDE OVER THE ROLLERS AND THE EJECTA FIELD (r13, DRE-H9, the reviewer from the seat at s 6480-7500: "one kilometre of
  // the same picture: low pale banks, the conveyor rail on the left skyline; nothing stands within about sixty metres of the
  // road"). The field is named for what the impact threw out: it is laid with it now, near the road where the driver sees it,
  // in clusters, a big block with smaller ones broken off round it, on both sides 8-50 m from the edge, sunk into the dust; a
  // survey beacon on the bank every hundred and fifty metres where the miners have staked the field.
  *_ejecta() {
    if (spent()) yield;
    const t = this.track,
      a = featureOf(t, 'Regolith Rollers'),
      b = featureOf(t, 'Ejecta Field');
    if (!a || !b) return;
    const sc = this.sc.group('ejecta'),
      rng = makeRng(131),
      ds = t.ds;
    let k = 0;
    for (let s = a.u0 * ds + 60; s <= b.u1 * ds + 60; s += 34, k++) {
      if (spent(SL[4])) yield;
      const fr = this.frame(s / ds),
        hw = t.halfWidth[t._ix(Math.round(s / ds))] || 10,
        side = rng() < 0.5 ? 1 : -1,
        near = rng() < 0.6, // (most on the verge and the banks' faces, where the driver sees them; the rest out on the field)
        off = side * (hw + (near ? rng.range(5, 14) : rng.range(18, 46))),
        cx = fr.p.x + fr.r.x * off + fr.t.x * rng.range(-8, 8),
        cz = fr.p.z + fr.r.z * off + fr.t.z * rng.range(-8, 8),
        big = near ? rng.range(0.3, 0.8) : rng.range(0.5, 1.3),
        n = near ? 1 + Math.floor(rng() * 3) : 1; // (each block's far version is drawn from the start line across the rock: kept few)
      for (let i = 0; i < n; i++) {
        const r = i === 0 ? 0 : rng.range(4, 9) * big * (near ? 1.4 : 1),
          q = rng() * 6.283,
          x = cx + Math.cos(q) * r,
          z = cz + Math.sin(q) * r,
          sz = i === 0 ? big : big * rng.range(0.2, 0.5),
          y = this.groundAt(x, z, -1e9);
        // (clear of this road by its edge and the block's own size, in plan; no road over it. Occupancy's own test takes a
        //  sixteen-metre cell at a time and refused every place beside a road that runs between banks at the land's level)
        const lat = Math.abs((x - fr.p.x) * fr.r.x + (z - fr.p.z) * fr.r.z);
        if (y < -1e8 || lat < hw + 2 + 4 * sz || (!near && this.occ.roadOver(x, z, 6 * sz, y)) || Math.abs(y - fr.p.y) > (near ? 18 : 40)) continue; // (a near one is beside this road by `lat`: `roadOver` counts this road itself where it stands over the verge)
        sc.add('boulder', x, y - 0.6 * sz, z, rng() * 6.283, sz, null, sz * rng.range(0.6, 1.0));
      }
      if (k % 6 === 3) {
        const o2 = -side * (hw + rng.range(14, 22)),
          x = fr.p.x + fr.r.x * o2,
          z = fr.p.z + fr.r.z * o2,
          y = this.groundAt(x, z, -1e9);
        if (y > -1e8 && this.occ.free(x, z, 1.5, y, y + 6) && !this.occ.roadOver(x, z, 2, y))
          sc.add('beacon', x, y, z, rng() * 6.283, 1, rng.pick([0xffb347, 0xff5a4a, 0xffffff]));
      }
    }
  }
  // OLD POCKMARK'S FACE IN SHAPE (r13, DRE-R1; props/rockface.js): rims on the land's craters, with boulder fields on them; the
  // quarry face beside the auger's cut, and the machines working it.
  *_face() {
    if (spent()) yield;
    const L = (this.rockLine || []).filter((q, i) => i % 3 === 0).map((q) => [q.p.x, q.p.z]);
    if (!L.length) return;
    const gap = (x, z) => {
        let m = 1e12;
        for (const q of L) m = Math.min(m, (q[0] - x) ** 2 + (q[1] - z) ** 2);
        return Math.sqrt(m) - 12;
      },
      rng = makeRng(77),
      cr = this.crater,
      q = this.quarry,
      craters = [];
    for (const p of this.pits || []) {
      if (spent(SL[4])) yield;
      const [x, z, R] = p;
      if (R < 22 || this.meshGround(x, z, -1e9) < -1e8 || gap(x, z) < R * 1.75 + 10 || this.occ.skyGap(x, z, R * 1.8 + 12) < R * 1.75 + 10) continue;
      if (cr && Math.hypot(x - cr.C.x, z - cr.C.z) < cr.CR + R * 1.8 + 20) continue;
      if (
        q &&
        Math.abs((x - q.x) * q.nx + (z - q.z) * q.nz) < 160 + R * 1.8 &&
        (x - q.x) * q.tx + (z - q.z) * q.tz > -120 &&
        (x - q.x) * q.tx + (z - q.z) * q.tz < 560
      )
        continue;
      if (craters.some((c) => Math.hypot(c.x - x, c.z - z) < (c.R + R) * 1.6)) continue;
      craters.push({ x, z, R, fresh: rng() < 0.35, seed: rng() * 50 });
    }
    // FRACTURE SCARPS (r14: the r13 pass wrote `scarpSkin` and never laid one): long low cliffs across the rock top where the
    // rubble pile cracked, each on open rock well clear of the roads, the craters and the quarry, on ground that is not steep.
    const scarps = [],
      clearOf = (x, z) => {
        if (this.meshGround(x, z, -1e9) < -1e8 || gap(x, z) < 45 || this.occ.skyGap(x, z, 60) < 45) return false;
        if (craters.some((c) => Math.hypot(c.x - x, c.z - z) < c.R * 1.9 + 24)) return false;
        if (q) {
          const al = (x - q.x) * q.tx + (z - q.z) * q.tz,
            ac = (x - q.x) * q.nx + (z - q.z) * q.nz;
          if (al > q.a0 - 60 && al < q.a1 + 60 && ac > q.d0 - 60 && ac < q.d1 + 60) return false;
        }
        return !scarps.some((s) => s.pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 90));
      };
    for (let k = 0; k < 700 && scarps.length < 14; k++) {
      if (spent(SL[4])) yield;
      const b = L[(rng() * L.length) | 0],
        a0 = rng() * 6.283,
        off = rng.range(80, 420),
        x0 = b[0] + Math.cos(a0) * off,
        z0 = b[1] + Math.sin(a0) * off,
        len = rng.range(140, 300),
        dir = rng() * 6.283,
        bend = rng.range(-0.0025, 0.0025),
        pts = [];
      let ok = true;
      for (let d = 0, h = dir; d <= len; d += 8, h += bend * 8) {
        const x = x0 + Math.cos(h) * d - Math.cos(dir) * len * 0.5,
          z = z0 + Math.sin(h) * d - Math.sin(dir) * len * 0.5;
        if (!clearOf(x, z)) {
          ok = false;
          break;
        }
        pts.push([x, z]);
      }
      if (!ok || pts.length < 12) continue;
      // (not on a steep flank: the face would stand on its side)
      const e = pts.map((p) => this.meshGround(p[0], p[1], -1e9));
      if (Math.max(...e) - Math.min(...e) > 30) continue;
      scarps.push({ pts, H: rng.range(8, 15), side: rng() < 0.5 ? 1 : -1, seed: rng() * 50 });
    }
    yield* lay(this, { craters, scarps, quarry: q });
    // nothing strewn by the rock's dice lies in the quarry's cut (a twenty-metre boulder sat on its benches) or on a scarp's face
    if (q)
      for (let al = q.a0; al <= q.a1 + 1; al += 30) {
        const ac = (q.d0 + q.d1) / 2;
        this.sc.removeNear(/^(boulder|rig|beacon)$/, q.x + q.tx * al + q.nx * ac, q.z + q.tz * al + q.nz * ac, (q.d1 - q.d0) / 2 + 14);
      }
    for (const s of scarps) for (let i = 0; i < s.pts.length; i += 2) this.sc.removeNear(/^(boulder|rig)$/, s.pts[i][0], s.pts[i][1], 14);
    const sc = this.sc.group('face');
    for (const c of craters) {
      if (spent(SL[4])) yield;
      const n = Math.round((c.R / 7) * (c.fresh ? 1.5 : 1));
      for (let i = 0; i < n; i++) {
        const a = rng() * 6.283,
          k = rng.range(0.98, 1.5),
          x = c.x + Math.cos(a) * k * c.R,
          z = c.z + Math.sin(a) * k * c.R,
          y = this.meshGround(x, z, -1e9),
          sz = rng.range(0.5, 1.6) * (k < 1.15 ? 1.3 : 0.8);
        if (y > -1e8) sc.add('boulder', x, y - 0.6 * sz, z, rng() * 6.283, sz, null, sz * rng.range(0.6, 1.0));
      }
    }
    if (!q) return;
    // the machines on the benches: where a bench is wide enough, level, inside the face
    const cut = quarryCut(q),
      spots = [];
    for (let al = q.a0 + 40; al <= q.a1 - 40; al += 6)
      for (let ac = q.d0 + 6; ac <= q.d1 - 12; ac += 1.3) {
        const x = q.x + q.tx * al + q.nx * ac,
          z = q.z + q.tz * al + q.nz * ac;
        if (q.w(x, z, al, ac) < 0.999) continue;
        const g = this.meshGround(x, z, -1e9),
          Lv = quarryLevel(q, g + cut, al);
        if (Lv.f > 0.25 && Lv.f < 0.5) {
          let wide = 0;
          for (let d = -6; d <= 6; d += 1.5) {
            const x2 = x + q.nx * d,
              z2 = z + q.nz * d,
              L2 = quarryLevel(q, this.meshGround(x2, z2, -1e9) + cut, al);
            if (Math.abs(L2.y - Lv.y) < 0.05 && L2.f > 0.06 && L2.f < 0.84) wide++;
          }
          if (wide >= 8) spots.push({ x, z, y: Lv.y + 0.4, al });
        }
      }
    if (spent()) yield;
    const ry = Math.atan2(q.tx, q.tz),
      used = [],
      put = (name, alWant, rot, scl = 1) => {
        let best = null;
        for (const p of spots)
          if (!used.some((u) => Math.hypot(u.x - p.x, u.z - p.z) < 18) && (!best || Math.abs(p.al - alWant) < Math.abs(best.al - alWant))) best = p;
        if (!best || Math.abs(best.al - alWant) > 40) return;
        used.push(best);
        sc.add(name, best.x, best.y, best.z, rot, scl);
      };
    put('faceshovel', 300, Math.atan2(q.nx, q.nz) + 1.2, 0.8);
    put('haultruck', 260, ry + Math.PI, 0.75);
    put('haultruck', 120, ry, 0.75);
    put('lighttower', 90, ry + 2.4);
    put('lighttower', 200, ry - 2.2);
    put('lighttower', 310, ry + 2.0);
    yield* this._roadsideWorks(rng);
  }
  // THE MINE ALONG THE ROAD (r14, DRE-H9: "s 6480-7500, one kilometre of the same picture from the seat: nothing stands within
  // ~60 m of the road"). The drill rigs and survey masts were defined in r13 and never placed. Now, beside the Rollers and the
  // Ejecta Field, on the banks the road runs between: two drill sites (a derrick, its light tower, a truck waiting by it),
  // survey masts on the rises between them, and light towers at the bends, each on ground near the road's own height so the
  // driver sees it over the bank, clear of the road, the conveyor and each other.
  *_roadsideWorks(rng) {
    const a = featureOf(this.track, 'Regolith Rollers'),
      b = featureOf(this.track, 'Ejecta Field');
    if (!a || !b) return;
    const ds = this.track.ds,
      sc = this.sc.group('works'),
      took = [],
      spot = (s, side, d0, d1, r, hmax) => {
        for (let d = d0; d <= d1; d += 3) {
          const fr = this.frame(s / ds),
            x = fr.p.x + fr.r.x * d * side,
            z = fr.p.z + fr.r.z * d * side,
            y = this.groundAt(x, z, -1e9);
          if (y < -1e8 || y - fr.p.y > hmax || y - fr.p.y < -8) continue;
          if (took.some((t) => Math.hypot(t[0] - x, t[1] - z) < r + t[2])) continue;
          if (!this.occ.free(x, z, r, y, y + 30) || this.occ.skyGap(x, z, 40) < r + 4 || this.sc.anyNear(x, z, r, /^(boulder|beacon|rig)$/)) continue;
          const sl = Math.abs(this.groundAt(x + 4, z, y) - y) + Math.abs(this.groundAt(x, z + 4, y) - y);
          if (sl > 3) continue;
          took.push([x, z, r]);
          const yaw = Math.atan2(fr.t.x, fr.t.z);
          return { x, y, z, yaw };
        }
        return null;
      },
      s0 = a.u0 * ds + 140,
      s1 = b.u1 * ds - 40;
    // (the conveyor runs on the left at -68 m; the land on the right rises in a bank that hides what stands behind it, so the
    //  drill sites stand beyond the conveyor on the open plain, the light towers and masts close on either side)
    let k = 0;
    for (let s = s0; s <= s1; s += 85, k++) {
      if (spent(SL[4])) yield;
      const what = k % 4 === 1 ? 'derrick' : k % 4 === 3 ? 'surveymast' : 'lighttower';
      if (what === 'derrick') {
        const p = spot(s, -1, 90, 130, 14, 12) || spot(s, 1, 44, 70, 14, 10); // (beyond the conveyor on the open side, its mast over the bank)
        if (!p) continue;
        sc.add('derrick', p.x, p.y, p.z, p.yaw + rng.range(-0.4, 0.4), 0.8);
        const t = spot(s + 20, 1, 38, 60, 7, 10);
        if (t) sc.add('haultruck', t.x, t.y + 0.2, t.z, t.yaw + Math.PI, 0.75);
      } else {
        const p =
          spot(s + rng.range(-20, 20), k % 2 ? 1 : -1, 36, 56, what === 'surveymast' ? 6 : 4, 8) ||
          spot(s, k % 2 ? -1 : 1, 36, 56, 4, 8) ||
          spot(s, -1, 84, 120, 6, 12);
        if (p) sc.add(what, p.x, p.y, p.z, p.yaw + (k % 2 ? 2.2 : -2.2), 1);
      }
    }
    // THE HIGH WALL ON THE RIGHT (r15: "the right bank hides what the last helper placed: what belongs there that stands above the
    // bank?"). Along the Rollers the land on the right climbs 60-80 m within a hundred metres of the road, a slope in its own shadow
    // with the sun behind it: from the seat it is a black wall, and its foot is refused by the occupancy (no sky). A mine keeps
    // watch on such a wall: survey masts staked along its crest (their prisms and lamps are the slope monitors) and light towers
    // looking down over its edge onto the road, standing against the sky where the driver sees them. Each on the flat top a few
    // metres back from the edge, at the crest as the driver's eye finds it (the highest angle seen from the road).
    for (let s = a.u0 * ds + 100, j = 0; s <= b.u0 * ds + 60; s += 95, j++) {
      if (spent(SL[4])) yield;
      const fr = this.frame(s / ds);
      let best = null;
      for (let d = 60; d <= 150; d += 3) {
        const x = fr.p.x + fr.r.x * d,
          z = fr.p.z + fr.r.z * d,
          y = this.groundAt(x, z, -1e9);
        if (y < -1e8) continue;
        const ang = (y - fr.p.y - 1.2) / d;
        if (!best || ang > best.ang) best = { d, y, ang };
      }
      if (!best || best.y - fr.p.y < 15) continue; // (only where there is a wall)
      const d = best.d + 5,
        x = fr.p.x + fr.r.x * d,
        z = fr.p.z + fr.r.z * d,
        y = this.groundAt(x, z, -1e9),
        r = j % 2 ? 5 : 4;
      if (y < -1e8 || Math.abs(y - best.y) > 3) continue;
      const sl = Math.abs(this.groundAt(x + 4, z, y) - y) + Math.abs(this.groundAt(x, z + 4, y) - y);
      if (sl > 3 || took.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + q[2])) continue;
      if (!this.occ.free(x, z, r, y, y + 30) || this.occ.skyGap(x, z, 40) < r + 4) continue;
      took.push([x, z, r]);
      const toRoad = Math.atan2(-fr.r.x, -fr.r.z); // (+Z of the prop turned to look back at the road)
      // (the wall's own masts are the tall kind (24 m) and its towers the big trailer (15 m): at 1.0 they were ticks on the crest)
      if (j % 2) sc.add('surveymast', x, y, z, toRoad + 0.6, 1.5);
      else sc.add('lighttower', x, y, z, toRoad, 1.4);
    }
  }
  *_spoilLine() {
    if (spent()) yield;
    const a = featureOf(this.track, 'The Auger'),
      b = featureOf(this.track, 'Ejecta Field');
    if (!a || !b) return;
    const ds = this.track.ds,
      sc = this.sc.group('spoil'),
      off = -68,
      st = [];
    for (let s = a.u1 * ds + 12; s <= b.u1 * ds + 120; s += 16) {
      if (spent(SL[4])) yield;
      const fr = this.frame(s / ds),
        x = fr.p.x + fr.r.x * off,
        z = fr.p.z + fr.r.z * off,
        y = this.groundAt(x, z, -1e9);
      st.push({ x, z, g: y, ok: y > -1e8 && this.occ.free(x, z, 6, y, y + 10) && !this.occ.roadOver(x, z, 8, y) });
    }
    if (spent()) yield;
    const n = st.length;
    let h = st.map((q, i) => {
      let m = -1e9;
      for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) m = Math.max(m, st[j].g);
      return m + 13; // (13 m: the road runs between banks of rock here, and a belt lower than that is never seen from it)
    });
    for (let k = 0; k < 4; k++) h = h.map((v, i) => (h[Math.max(0, i - 1)] + v + h[Math.min(n - 1, i + 1)]) / 3);
    for (let i = 0; i < n; i++) {
      st[i].h = Math.max(h[i], st[i].g + 10);
      if (st[i].h - st[i].g > 44) st[i].ok = false;
    }
    // which spans can stand: both stations good, not too steep, the rock under its middle well clear of it
    const span = [];
    for (let i = 0; i + 1 < n; i++) {
      const p = st[i],
        q = st[i + 1],
        gm = this.groundAt((p.x + q.x) / 2, (p.z + q.z) / 2, -1e9);
      span.push(p.ok && q.ok && Math.abs(q.h - p.h) < 1.6 && gm < Math.min(p.h, q.h) - 1.8);
    }
    if (spent()) yield;
    // the longest unbroken run is the line (a conveyor in pieces is no conveyor)
    let best = [0, -1];
    for (let i = 0; i < span.length;) {
      if (!span[i]) {
        i++;
        continue;
      }
      let j = i;
      while (j < span.length && span[j]) j++;
      if (j - i > best[1] - best[0] + 1) best = [i, j - 1];
      i = j;
    }
    if (best[1] - best[0] < 8) return;
    const basis = (p, q) => {
      const T = new Vector3(q.x - p.x, q.h - p.h, q.z - p.z),
        X = new Vector3().crossVectors(UP, new Vector3(T.x, 0, T.z)).normalize();
      return { T: T.multiplyScalar(1 / 16), X, dir: new Vector3(T.x, 0, T.z).normalize() };
    };
    for (let i = best[0]; i <= best[1]; i++) {
      if (spent(SL[5])) yield;
      const p = st[i],
        { T, X } = basis(p, st[i + 1]);
      sc.addBasis('conveyor', p.x, p.h, p.z, X, UP, T, 1, 1, 1);
    }
    if (spent()) yield;
    // the trestles, every one built to the rock under its station, in one mesh
    const TR = new Geo(),
      yawOf = (X) => Math.atan2(-X.z, X.x);
    for (let i = best[0]; i <= best[1] + 1; i++) {
      if (spent(SL[5])) yield;
      const p = st[i],
        { X } = basis(st[Math.min(i, best[1])], st[Math.min(i, best[1]) + 1]),
        q = new Geo();
      conveyorTrestle(q, p.h - p.g + 0.2);
      TR.add(q.build(), [1, 1, 1], p.x, p.h, p.z, 0, yawOf(X), 0);
    }
    if (spent()) yield;
    {
      // the tail at the first station, facing back up the line; the head at the last, facing on; the heap under its chute
      const p0 = st[best[0]],
        b0 = basis(p0, st[best[0] + 1]),
        pe = st[best[1] + 1],
        be = basis(st[best[1]], pe);
      sc.addBasis('convtail', p0.x, p0.h, p0.z, b0.X.clone().negate(), UP, b0.dir.clone().negate(), 1, 1, 1);
      sc.addBasis('convhead', pe.x, pe.h, pe.z, be.X, UP, be.dir, 1, 1, 1);
      const hx = pe.x + be.dir.x * 10.2,
        hz = pe.z + be.dir.z * 10.2,
        hy = this.groundAt(hx, hz, -1e9);
      // the end houses' platforms on their own trestles, built to the rock like the rest
      for (const [p, X, dir] of [
        [p0, b0.X.clone().negate(), b0.dir.clone().negate()],
        [pe, be.X, be.dir],
      ])
        for (const zz of [0.6, 6.4]) {
          const x = p.x + dir.x * zz,
            z = p.z + dir.z * zz,
            gy = this.groundAt(x, z, -1e9),
            q = new Geo();
          if (gy < -1e8) continue;
          conveyorTrestle(q, p.h - gy + 0.2, 2.6);
          TR.add(q.build(), [1, 1, 1], x, p.h, z, 0, yawOf(X), 0);
        }
      const trm = new Mesh(TR.build(), this.propMat);
      trm.castShadow = true;
      trm.receiveShadow = true;
      this.group.add(trm);
      if (hy > -1e8) sc.addBasis('spoil', hx, hy, hz, be.X, UP, be.dir, 1, Math.min(1.7, Math.max(0.6, (pe.h - 8 - hy) / 2.8)), 1);
    }
    if (spent()) yield;
    yield;
  }
}

/** This world, as the game knows it: what it starts from, and what it changes. (A file in this folder that exports WORLD is a world.) */
// (THE NIGHT RULE, 16 December, the owner: "a general ambient brightness is lazy and terrible game design"; "lighting should feel
//  like it has sources". This circuit's own road light: the fill across from 0.028 to a trace, the kerbs' light up from 0.06,
//  the Borehole's fill from 0.09 to a trace (its light is its hoops': `_boreLight`). Defaults: render/TrackMesh.js `roadSpill`.)
export const WORLD = { ...BROADSIDE, look: { ...BROADSIDE.look, roadSpill: [0.08, 0.006], pipeFill: 0.012, fill: 0.06 }, Scenery: DreadnoughtScenery };
