// WHO IS IN THE STANDS. This is a race in a far future on other worlds (the owner: "this is a scifi narritive, so the crowds
// of people and spectators in maps needs to include an assortment of aliens too of various designs, humans are fine but their
// clothing needs to be scifiy .. the people I saw in the stands looked too basic stick figury and all human"). Six kinds of
// spectator, each a figure of its own, mixed seat by seat:
//   0 a HUMAN in a flight suit: boots, belt, shoulder pieces, a lit badge; half of them in a helmet with a lit visor and the
//     rest bare-headed, and some with a pack on the back;
//   1 a tall GREY: thin, long-necked, a great head and black eyes;
//   2 a BRUTE: broad, four-armed, tusked, in a breastplate;
//   3 a ROBED one with a domed head and a beard of tentacles that stir;
//   4 a MACHINE: a chassis in its team's colour, a visor band, a mast with a lamp on it;
//   5 a SLUG: a soft cone of a body, three eyes on stalks, a scarf;
// and three SHORT ones, waist high to the rest (the owner: "maybe some short aliens too"):
//   6 a SNOUT: squat, a great head with two horns, goggles and a trunk that swings, in a padded vest;
//   7 a BIRD: an egg of a body under a poncho, a long beak, a crest, bare yellow legs;
//   8 a CART: a low six-sided machine on three wheels, an eye on a tall neck, two grabbers on a yoke.
// (All of our own invention: none is anybody else's creature.)
// Every one is made on the same frame, so that one shader moves them all: feet at y = 0, facing +z, about 1.35 high, shoulders
// at (±0.2, 0.98), a second pair of shoulders at (±0.2, 0.76) for whoever has four arms. Where a figure is placed it is made
// taller or broader for its kind, and no two alike.
//
// WHAT A CORNER CARRIES. Its colour: cloth is white, to take the colour of its owner's seat; anything else is written BELOW
// NOTHING, with a number in the blue that says what it is (hair, human skin, a light, dark gear, bare metal, alien hide) or,
// if the blue is small, simply its own colour; the shader (FIG_COLOUR) gives each spectator its own of each. And its `aSurf`
// (unused by an unlit figure otherwise) says what PART it is of: 0 body; 1 and 2 the right and left arm, 3 and 4 the lower
// pair, which the shader swings about their shoulders; 5 something that stirs (an antenna, a tentacle, an eye stalk); 6, 7
// and 8 things only some wear: 6 and 7 are never worn together (helmet or hair), 8 is the pack.
import { BufferAttribute, CylinderGeometry, ConeGeometry, BoxGeometry, LatheGeometry, OctahedronGeometry, PlaneGeometry, Vector2 } from 'three';
import { Geo } from './Geo.js';

const W = [1, 1, 1],
  CLOTH = [1, 1, 1],
  CLOTH2 = [0.5, 0.5, 0.57], // (the same cloth, darker: trousers, a lining)
  HAIR = [-1, -1, -10],
  SKIN = [-1, -1, -20],
  GLOW = [-1, -1, -30],
  GEAR = [-1, -1, -40],
  METAL = [-1, -1, -50],
  HIDE = [-1, -1, -60],
  own = (r, g, b) => [-(r + 0.004), -(g + 0.004), -(Math.min(b, 0.99) + 0.004)],
  BLACK = own(0.02, 0.02, 0.035),
  BONE = own(0.86, 0.82, 0.7),
  WHITE = own(0.95, 0.95, 0.9);

const paint = (geo, c) => {
  const n = geo.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(c, i * 3);
  geo.setAttribute('color', new BufferAttribute(a, 3));
  return geo;
};
// a lathe, without the triangles of no size it makes where its outline touches the axis
const lat = (pts, seg) => {
  const geo = new LatheGeometry(
      pts.map(([r, y]) => new Vector2(r, y)),
      seg,
    ),
    P = geo.attributes.position,
    ix = geo.index.array,
    keep = [],
    same = (p, q) => Math.abs(P.getX(p) - P.getX(q)) + Math.abs(P.getY(p) - P.getY(q)) + Math.abs(P.getZ(p) - P.getZ(q)) < 1e-6;
  for (let i = 0; i < ix.length; i += 3)
    if (!same(ix[i], ix[i + 1]) && !same(ix[i + 1], ix[i + 2]) && !same(ix[i], ix[i + 2])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  geo.setIndex(keep);
  return geo;
};
const tube = (rTop, rBot, h, seg = 3) => new CylinderGeometry(rTop, rBot, h, seg, 1, true),
  knob = (r) => new OctahedronGeometry(r, 0),
  cap = (r) =>
    lat(
      [
        [r, 0],
        [r * 0.72, r * 0.62],
        [0, r * 0.86],
      ],
      4,
    );

/** A figure being made: `add` a shape in a colour, `part` says what the next shapes are part of. */
function fig() {
  const g = new Geo();
  g.cur = 0;
  const F = {
    g,
    part(n) {
      g.cur = n;
      return F;
    },
    add(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      g.add(paint(geo, c), W, x, y, z, rx, ry, rz, sx, sy, sz);
      return F;
    },
    /**
     * An arm from the shoulder at (k·0.2, y0): `len` long, r0 thick at the shoulder and r1 at the wrist, with a hand.
     * `pose` null: made straight up, as part `p`, for the crowd's shader to swing; or radians out from straight down, fixed;
     * or [out, back, sweep]: out from straight down, then swung back about the shoulder (negative: forward), then swept back
     * round it level (negative: forward), as a skater holds an arm.
     */
    arm(p, k, y0, len, r0, r1, c, hand, handC, pose = null) {
      const parts = [[tube(r1, r0, len), c, len / 2]];
      if (hand) parts.push([knob(hand), handC, len + hand * 0.55]);
      for (const [geo, col, up] of parts) {
        if (pose === null) {
          g.cur = p;
          F.add(geo, col, k * 0.235, y0 + up, 0);
        } else {
          const [out, back = 0, sweep = 0] = Array.isArray(pose) ? pose : [pose];
          geo.translate(k * 0.035, up, 0);
          geo.rotateZ(-k * (Math.PI - out));
          if (back) geo.rotateX(back);
          if (sweep) geo.rotateY(k * sweep);
          g.cur = 0;
          F.add(geo, col, k * 0.2, y0, 0);
        }
      }
      g.cur = 0;
      return F;
    },
    /**
     * A leg from the hip at (k·x, top) to the ground, and what it stands in. `stride`: swung this far forward (k>0) or back;
     * `splay`: out to its own side, as a skater's pushing leg. A leg that is swung is made as long as it must be to reach its
     * foot on the ground (it was left short, its boot under it on the ground).
     */
    leg(k, x, top, r0, r1, c, boot, bootC, stride = 0, splay = 0) {
      const foot = boot ? 0.12 : 0,
        dy = Math.cos(splay) * Math.cos(stride), // (how far down the leg runs, a unit of its length)
        h = splay ? (top - foot) / dy : top - foot,
        geo = tube(r0, r1, h);
      geo.translate(0, -h / 2, 0);
      geo.rotateY(Math.PI);
      if (splay) geo.rotateZ(k * splay);
      geo.rotateX(-k * stride);
      F.add(geo, c, k * x, top, 0);
      if (boot) {
        const b = new CylinderGeometry(r1 * 1.15, r1 * 1.4, 0.13, 4, 1, true);
        b.rotateY(Math.PI / 4);
        b.scale(1, 1, 1.5);
        if (splay) F.add(b, bootC, k * x + k * Math.sin(splay) * h, 0.065, 0.02 + Math.sin(k * stride) * Math.cos(splay) * h);
        else F.add(b, bootC, k * x, 0.065, 0.02 + Math.sin(k * stride) * top);
      }
      return F;
    },
    done() {
      return g.build(false); // (no shade where parts meet: these colours are not all colours)
    },
  };
  return F;
}

// ── on the ice ─────────────────────────────────────────────────────────────
// A SKATER is a spectator's own figure in a pose of its own (`sk`, below with `skaters`): its arms (or limbs) held where its
// kind holds them for balance, fixed (part 0: the crowd's shader swings nothing of it), its legs in a push stride, the pushing
// leg back and out, and its body bent forward from `hip` by `lean`. Without `sk` every figure is made as it always was.
const skArm = (sk, k, low = false) => (sk ? (low ? sk.lo : sk.arms)[k > 0 ? 0 : 1] : null),
  skLeg = (sk, k) => (sk ? [sk.stride, k > 0 ? sk.splay * 0.25 : sk.splay] : [0, 0]);
/** Everything above `hip` turned forward about it, by nothing at the hip and by `lean` from `span` over it: a back that bends. */
function bend(geo, sk) {
  const { hip, lean, span = 0.3 } = sk,
    P = geo.attributes.position,
    N = geo.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    if (y <= hip) continue;
    const t = Math.min(1, (y - hip) / span),
      a = lean * t * t * (3 - 2 * t),
      c = Math.cos(a),
      s = Math.sin(a),
      z = P.getZ(i),
      ny = N.getY(i),
      nz = N.getZ(i);
    P.setY(i, hip + (y - hip) * c - z * s).setZ(i, (y - hip) * s + z * c);
    N.setY(i, ny * c - nz * s).setZ(i, ny * s + nz * c);
  }
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}
const made = (F, sk) => (sk ? bend(F.done(), sk) : F.done());

// ── the six ────────────────────────────────────────────────────────────────
function human(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 5;
  for (const k of [-1, 1]) F.leg(k, 0.088, 0.5, 0.09, 0.07, CLOTH2, !far, GEAR, ...skLeg(sk, k));
  F.add(
    lat(
      far
        ? [
            [0.155, 0.46],
            [0.2, 0.96],
            [0.06, 1.09],
          ]
        : [
            [0.155, 0.46],
            [0.14, 0.66],
            [0.2, 0.94],
            [0.17, 1.04],
            [0.06, 1.09],
          ],
      S,
    ),
    CLOTH,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.64,
  );
  F.add(
    lat(
      far
        ? [
            [0.05, 1.07],
            [0.125, 1.2],
            [0, 1.335],
          ]
        : [
            [0.05, 1.07],
            [0.11, 1.14],
            [0.125, 1.22],
            [0.1, 1.3],
            [0, 1.335],
          ],
      S,
    ),
    SKIN,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.94,
  );
  // helmet, or hair
  F.part(6).add(
    lat(
      [
        [0.1, 1.1],
        [0.15, 1.2],
        [0.12, 1.32],
        [0, 1.37],
      ],
      S,
    ),
    METAL,
    0,
    0,
    -0.012,
  );
  if (!far) F.add(new PlaneGeometry(0.15, 0.07), GLOW, 0, 1.215, 0.143);
  F.part(7).add(
    lat(
      [
        [0.13, 1.2],
        [0.108, 1.31],
        [0, 1.352],
      ],
      S,
    ),
    HAIR,
    0,
    0,
    -0.018,
  );
  F.part(0);
  if (!far) {
    F.add(tube(0.15, 0.158, 0.05, 5), GEAR, 0, 0.58, 0, 0, 0, 0, 1, 1, 0.68);
    F.add(new PlaneGeometry(0.07, 0.05), GLOW, 0, 0.9, 0.126);
    for (const k of [-1, 1]) F.add(cap(0.085), METAL, k * 0.195, 0.99, 0);
    F.part(8)
      .add(new BoxGeometry(0.2, 0.26, 0.09), GEAR, 0, 0.86, -0.165)
      .add(new PlaneGeometry(0.1, 0.03), GLOW, 0, 0.93, -0.212, 0, Math.PI, 0)
      .part(0);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.44, 0.052, 0.04, CLOTH, far ? 0 : 0.05, GEAR, skArm(sk, k));
  return made(F, sk);
}

function grey(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 6;
  for (const k of [-1, 1]) F.leg(k, 0.07, 0.52, 0.06, 0.045, CLOTH2, !far, GEAR, ...skLeg(sk, k));
  F.add(
    lat(
      [
        [0.12, 0.48],
        [0.1, 0.7],
        [0.15, 0.95],
        [0.05, 1.03],
        [0.04, 1.12],
      ],
      far ? 4 : 5,
    ),
    CLOTH,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.62,
  );
  F.add(
    lat(
      far
        ? [
            [0.04, 1.1],
            [0.16, 1.27],
            [0, 1.43],
          ]
        : [
            [0.04, 1.1],
            [0.1, 1.16],
            [0.16, 1.27],
            [0.14, 1.37],
            [0, 1.43],
          ],
      S,
    ),
    HIDE,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.9,
  );
  if (!far) {
    for (const k of [-1, 1]) F.add(knob(0.055), BLACK, k * 0.066, 1.25, 0.115, 0.25, 0, k * 0.5, 0.9, 1.35, 0.45);
    F.add(tube(0.06, 0.09, 0.05, 5), METAL, 0, 1.05, 0);
    F.add(new PlaneGeometry(0.03, 0.2), GLOW, 0, 0.8, 0.094);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.5, 0.036, 0.026, CLOTH, far ? 0 : 0.045, HIDE, skArm(sk, k));
  return made(F, sk);
}

function brute(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 5;
  for (const k of [-1, 1]) F.leg(k, 0.11, 0.48, 0.115, 0.09, CLOTH2, !far, GEAR, ...skLeg(sk, k));
  F.add(
    lat(
      far
        ? [
            [0.2, 0.44],
            [0.26, 0.92],
            [0.08, 1.12],
          ]
        : [
            [0.2, 0.44],
            [0.19, 0.62],
            [0.26, 0.9],
            [0.24, 1.06],
            [0.08, 1.12],
          ],
      S,
    ),
    HIDE,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.7,
  );
  // a breastplate over the chest, in the seat's colour, and a kilt of the same
  F.add(
    lat(
      [
        [0.215, 0.4],
        [0.2, 0.62],
      ],
      S,
    ),
    CLOTH,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.72,
  );
  if (!far) {
    F.add(new BoxGeometry(0.3, 0.26, 0.05), CLOTH, 0, 0.9, 0.165, -0.12);
    F.add(new PlaneGeometry(0.12, 0.035), GLOW, 0, 0.93, 0.194, -0.12);
    for (const k of [-1, 1]) F.add(cap(0.1), METAL, k * 0.21, 1.02, 0);
  }
  F.add(
    lat(
      [
        [0.07, 1.1],
        [0.115, 1.17],
        [0.09, 1.26],
        [0, 1.29],
      ],
      4,
    ),
    HIDE,
    0,
    0,
    0.03,
  );
  if (!far) {
    for (const k of [-1, 1]) F.add(new ConeGeometry(0.022, 0.09, 3), BONE, k * 0.06, 1.17, 0.125, 0.5, 0, -k * 0.25);
    for (const k of [-1, 1]) F.add(new PlaneGeometry(0.035, 0.018), GLOW, k * 0.045, 1.215, 0.108);
  }
  for (const k of [-1, 1]) {
    F.arm(k > 0 ? 1 : 2, k, 0.98, 0.42, 0.07, 0.055, HIDE, far ? 0 : 0.07, HIDE, skArm(sk, k));
    F.arm(k > 0 ? 3 : 4, k, 0.76, 0.36, 0.06, 0.048, HIDE, far ? 0 : 0.06, HIDE, skArm(sk, k, true));
  }
  return made(F, sk);
}

function robed(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 6;
  F.add(
    lat(
      far
        ? [
            [0.24, 0],
            [0.15, 0.7],
            [0.19, 0.96],
            [0.06, 1.09],
          ]
        : [
            [0.24, 0],
            [0.2, 0.3],
            [0.15, 0.7],
            [0.19, 0.95],
            [0.16, 1.05],
            [0.06, 1.09],
          ],
      S,
    ),
    CLOTH,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.8,
  );
  F.add(
    lat(
      far
        ? [
            [0.06, 1.07],
            [0.15, 1.25],
            [0.07, 1.5],
            [0, 1.53],
          ]
        : [
            [0.06, 1.07],
            [0.12, 1.13],
            [0.15, 1.25],
            [0.13, 1.4],
            [0.07, 1.5],
            [0, 1.53],
          ],
      far ? 4 : 5,
    ),
    HIDE,
    0,
    0,
    -0.02,
  );
  if (!far) {
    F.add(tube(0.2, 0.25, 0.06, 6), CLOTH2, 0, 0.03, 0, 0, 0, 0, 1, 1, 0.8);
    F.add(tube(0.1, 0.2, 0.07, 6), METAL, 0, 1.06, 0, 0, 0, 0, 1, 1, 0.85);
    F.add(new PlaneGeometry(0.05, 0.05), GLOW, 0, 0.9, 0.156, 0, 0, Math.PI / 4);
    for (const k of [-1, 1]) F.add(knob(0.035), GLOW, k * 0.075, 1.27, 0.1, 0, 0, 0, 1, 0.6, 0.5);
    F.part(5);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.045;
      F.add(new ConeGeometry(0.024, 0.24 + (i % 2) * 0.06, 3, 1, true), HIDE, x, 1.04 - (i % 2) * 0.03, 0.115 - Math.abs(x) * 0.3, Math.PI - 0.2, 0, 0);
    }
    F.part(0);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.42, 0.075, 0.055, CLOTH, far ? 0 : 0.04, HIDE, skArm(sk, k));
  return made(F, sk);
}

function machine(far, sk = null) {
  const F = fig();
  for (const k of [-1, 1]) {
    if (sk) {
      // (on the ice its feet are its skates: the legs swung and splayed as a skater's, each foot flat on the ice where its leg ends)
      const [st, sp] = skLeg(sk, k),
        h = 0.43 / (Math.cos(st) * Math.cos(sp)),
        leg = tube(0.05, 0.05, h, 4);
      leg.translate(0, -h / 2, 0);
      leg.rotateZ(k * sp);
      leg.rotateX(-k * st);
      F.add(leg, METAL, k * 0.1, 0.52, 0);
      F.add(new BoxGeometry(0.13, 0.09, 0.22), GEAR, k * 0.1 + k * Math.sin(sp) * h, 0.045, 0.03 + Math.sin(k * st) * Math.cos(sp) * h);
      continue;
    }
    F.add(tube(0.05, 0.05, 0.44, 4), METAL, k * 0.1, 0.3, 0);
    F.add(new BoxGeometry(0.13, 0.09, 0.22), GEAR, k * 0.1, 0.045, 0.03);
  }
  F.add(new BoxGeometry(0.26, 0.12, 0.18), GEAR, 0, 0.56, 0);
  // the chassis: broader at the shoulder than the waist
  const body = new CylinderGeometry(0.25, 0.17, 0.42, 4, 1, false);
  body.rotateY(Math.PI / 4);
  F.add(body, CLOTH, 0, 0.84, 0, 0, 0, 0, 1, 1, 0.66);
  F.add(tube(0.05, 0.06, 0.08, 4), GEAR, 0, 1.08, 0);
  F.add(new CylinderGeometry(0.105, 0.115, 0.17, far ? 4 : 6, 1, false), METAL, 0, 1.2, 0);
  if (!far) {
    F.add(new PlaneGeometry(0.15, 0.045), GLOW, 0, 1.21, 0.112);
    F.add(new PlaneGeometry(0.11, 0.11), GEAR, 0, 0.87, 0.118);
    F.add(new PlaneGeometry(0.07, 0.025), GLOW, 0, 0.9, 0.121);
    for (const k of [-1, 1]) F.add(knob(0.065), GEAR, k * 0.215, 0.98, 0);
    F.part(5)
      .add(tube(0.006, 0.01, 0.2, 3), GEAR, 0.06, 1.38, -0.02)
      .add(knob(0.022), GLOW, 0.06, 1.49, -0.02)
      .part(0);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.4, 0.04, 0.04, METAL, far ? 0 : 0.055, GEAR, skArm(sk, k));
  return made(F, sk);
}

function slug(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 6;
  F.add(
    lat(
      far
        ? [
            [0.26, 0],
            [0.27, 0.2],
            [0.17, 0.85],
            [0.13, 1.14],
            [0, 1.18],
          ]
        : [
            [0.26, 0],
            [0.28, 0.18],
            [0.22, 0.55],
            [0.17, 0.85],
            [0.19, 1.02],
            [0.13, 1.14],
            [0, 1.18],
          ],
      S,
    ),
    HIDE,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.9,
  );
  // a scarf in the seat's colour, and its tail down the front
  F.add(tube(0.185, 0.2, 0.09, S), CLOTH, 0, 0.88, 0, 0, 0, 0, 1, 1, 0.9);
  if (!far) {
    F.add(new BoxGeometry(0.07, 0.24, 0.025), CLOTH, 0.07, 0.74, 0.185, -0.12, 0, 0.1);
    F.add(new PlaneGeometry(0.11, 0.03), BLACK, 0, 1.0, 0.172, -0.1);
    F.add(new PlaneGeometry(0.035, 0.035), GLOW, -0.05, 0.9, 0.19, 0, 0, Math.PI / 4);
  }
  // three eyes on stalks
  F.part(5);
  for (const [x, z, h] of [
    [-0.085, 0.03, 0.2],
    [0, 0.06, 0.3],
    [0.085, 0.03, 0.22],
  ]) {
    F.add(tube(0.014, 0.022, h, 3), HIDE, x, 1.13 + h / 2, z);
    F.add(knob(0.045), WHITE, x, 1.15 + h, z);
    if (!far) F.add(new PlaneGeometry(0.03, 0.03), BLACK, x, 1.15 + h, z + 0.046, 0, 0, Math.PI / 4);
  }
  F.part(0);
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.3, 0.05, 0.035, HIDE, far ? 0 : 0.04, HIDE, skArm(sk, k));
  return made(F, sk);
}

function snout(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 6;
  for (const k of [-1, 1]) F.leg(k, 0.1, 0.36, 0.1, 0.085, CLOTH2, !far, GEAR, ...skLeg(sk, k));
  F.add(
    lat(
      [
        [0.2, 0.32],
        [0.225, 0.6],
        [0.2, 0.86],
        [0.08, 0.96],
      ],
      far ? 4 : 5,
    ),
    CLOTH,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.8,
  );
  F.add(
    lat(
      far
        ? [
            [0.08, 0.93],
            [0.24, 1.16],
            [0, 1.4],
          ]
        : [
            [0.08, 0.93],
            [0.2, 1.02],
            [0.24, 1.18],
            [0.19, 1.33],
            [0, 1.4],
          ],
      S,
    ),
    HIDE,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.9,
  );
  for (const k of [-1, 1]) F.add(new ConeGeometry(0.035, 0.16, 3), BONE, k * 0.13, 1.4, 0, 0, 0, -k * 0.5);
  if (!far) {
    F.add(tube(0.243, 0.243, 0.05, 6), GEAR, 0, 1.2, 0, 0, 0, 0, 1, 1, 0.9);
    for (const k of [-1, 1]) F.add(knob(0.065), GLOW, k * 0.09, 1.2, 0.185, 0, 0, 0, 1, 1, 0.45);
    F.add(tube(0.228, 0.232, 0.06, 5), GEAR, 0, 0.5, 0, 0, 0, 0, 1, 1, 0.8);
    F.add(new BoxGeometry(0.09, 0.1, 0.05), GEAR, 0.12, 0.47, 0.16);
    F.add(new PlaneGeometry(0.05, 0.03), GLOW, -0.07, 0.74, 0.178);
  }
  // the trunk
  F.part(5)
    .add(new ConeGeometry(0.055, 0.34, 4, 1, true), HIDE, 0, 0.99, 0.215, Math.PI - 0.22, 0, 0)
    .part(0);
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.36, 0.06, 0.05, HIDE, far ? 0 : 0.058, HIDE, skArm(sk, k));
  return made(F, sk);
}

function bird(far, sk = null) {
  const F = fig(),
    S = far ? 4 : 6,
    YEL = own(0.88, 0.6, 0.16);
  for (const k of [-1, 1]) {
    if (sk) {
      // (its bare legs in the stride, from under the body to its feet flat on the ice)
      const [st, sp] = skLeg(sk, k),
        h = 0.36 / (Math.cos(st) * Math.cos(sp)),
        leg = tube(0.028, 0.022, h, 3);
      leg.translate(0, -h / 2, 0);
      leg.rotateZ(k * sp);
      leg.rotateX(-k * st);
      F.add(leg, YEL, k * 0.09, 0.38, 0);
      if (!far) F.add(knob(0.06), YEL, k * 0.09 + k * Math.sin(sp) * h, 0.025, 0.04 + Math.sin(k * st) * Math.cos(sp) * h, 0, 0, 0, 1.3, 0.35, 2.1);
      continue;
    }
    F.add(tube(0.028, 0.022, 0.36, 3), YEL, k * 0.09, 0.2, 0);
    if (!far) F.add(knob(0.06), YEL, k * 0.09, 0.025, 0.04, 0, 0, 0, 1.3, 0.35, 2.1);
  }
  F.add(
    lat(
      [
        [0.1, 0.3],
        [0.22, 0.5],
        [0.24, 0.75],
        [0.16, 0.98],
        [0.07, 1.1],
      ],
      S,
    ),
    HIDE,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1.05,
  );
  // a poncho in the seat's colour
  F.add(
    lat(
      [
        [0.29, 0.6],
        [0.21, 0.9],
        [0.09, 1.07],
      ],
      S,
    ),
    CLOTH,
  );
  F.add(
    lat(
      far
        ? [
            [0.07, 1.05],
            [0.14, 1.24],
            [0, 1.4],
          ]
        : [
            [0.07, 1.05],
            [0.13, 1.16],
            [0.14, 1.26],
            [0.09, 1.36],
            [0, 1.4],
          ],
      far ? 4 : 5,
    ),
    HIDE,
  );
  F.add(new ConeGeometry(0.06, 0.24, 4), YEL, 0, 1.2, 0.21, Math.PI / 2 + 0.25, 0, 0, 1, 1, 0.7);
  if (!far) {
    for (const k of [-1, 1]) F.add(knob(0.03), BLACK, k * 0.1, 1.28, 0.085);
    for (let i = 0; i < 3; i++) F.add(new ConeGeometry(0.025, 0.2 - i * 0.04, 3), GLOW, 0, 1.44 - i * 0.03, -0.02 - i * 0.06, -0.35 - i * 0.35, 0, 0);
    F.add(tube(0.1, 0.12, 0.04, 5), METAL, 0, 1.07, 0);
    F.add(new PlaneGeometry(0.04, 0.04), GLOW, 0, 0.92, 0.2, -0.3, 0, Math.PI / 4);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.34, 0.07, 0.025, HIDE, 0, HIDE, skArm(sk, k));
  return made(F, sk);
}

function cart(far, sk = null) {
  const F = fig();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + Math.PI;
    F.add(knob(0.09), GEAR, Math.sin(a) * 0.2, 0.09, Math.cos(a) * 0.2, 0, 0, 0, 0.7, 1, 1);
  }
  F.add(new CylinderGeometry(0.24, 0.28, 0.22, 6, 1, false), CLOTH, 0, 0.27, 0);
  F.add(new CylinderGeometry(0.15, 0.22, 0.08, 6, 1, false), GEAR, 0, 0.42, 0);
  F.add(tube(0.025, 0.035, 0.62, 4), METAL, 0, 0.76, 0);
  F.add(new BoxGeometry(0.46, 0.045, 0.05), GEAR, 0, 0.98, 0);
  F.add(new BoxGeometry(0.2, 0.13, 0.17), CLOTH, 0, 1.13, 0);
  if (!far) {
    F.add(new PlaneGeometry(0.085, 0.085), GLOW, 0, 1.13, 0.087, 0, 0, Math.PI / 4);
    F.add(new PlaneGeometry(0.2, 0.05), GLOW, 0, 0.3, 0.23);
    for (const k of [-1, 1]) F.add(knob(0.04), GEAR, k * 0.115, 1.13, 0);
    F.part(5)
      .add(tube(0.005, 0.008, 0.2, 3), GEAR, -0.06, 1.3, -0.03)
      .add(knob(0.02), GLOW, -0.06, 1.41, -0.03)
      .part(0);
  }
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.34, 0.03, 0.03, METAL, far ? 0 : 0.05, GEAR, skArm(sk, k));
  return made(F, sk);
}

/**
 * The kinds: the share of the seats each takes, its near shape and its plain far one, how broad and how tall it is made (from, to). The near shapes are made
 * when asked for. (Each kind's skater: `skaters`, below.)
 */
// ── the speck: what a spectator is when he is a few pixels high ────────────────
// Past the distance where a figure is under about eight pixels tall (about a hundred and sixty metres from the seat at the start's
// field of view) nothing of a figure shows but its masses and their colours, and its arms going up. So each kind has a TINY
// shape on the same frame: what stands under the hips in its lower colour, the trunk in its main colour, the head in the
// colour its head is, and its arms (two, or four) as parts the same shader throws up. 31-43 triangles, from 56-116.
function tiny({ low, body, head, arms, four = false, hy = 1.2, hr = 0.13, bw = 0.2, legs = 0.5 }) {
  const F = fig();
  if (low) {
    const l = tube(bw * 0.7, bw * 0.75, legs);
    F.add(l, low, 0, legs / 2, 0, 0, 0, 0, 1, 1, 0.7);
  }
  F.add(
    lat(
      [
        [bw * 0.8, legs - 0.02],
        [bw, 0.96],
        [0, 1.07],
      ],
      3,
    ),
    body,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    0.7,
  );
  F.add(knob(hr), head, 0, hy, 0, 0, 0, 0, 1, 1.15, 1);
  for (const k of [-1, 1]) F.arm(k > 0 ? 1 : 2, k, 0.98, 0.44, 0.05, 0.04, arms, 0, null);
  if (four) for (const k of [-1, 1]) F.arm(k > 0 ? 3 : 4, k, 0.76, 0.4, 0.05, 0.04, arms, 0, null);
  return F.done();
}

// each kind's share of the seats, and how broad and how tall it is made (from, to): the crowd's and the skaters'
const KIND = [
  { share: 0.28, wide: [0.96, 1.1], tall: [0.94, 1.08] },
  { share: 0.1, wide: [0.82, 0.92], tall: [1.16, 1.34] },
  { share: 0.1, wide: [1.12, 1.3], tall: [1.0, 1.14] },
  { share: 0.11, wide: [0.95, 1.1], tall: [0.98, 1.14] },
  { share: 0.1, wide: [0.9, 1.1], tall: [0.9, 1.12] },
  { share: 0.09, wide: [0.95, 1.2], tall: [0.7, 0.95] },
  { share: 0.09, wide: [0.8, 0.98], tall: [0.52, 0.66] },
  { share: 0.07, wide: [0.72, 0.9], tall: [0.56, 0.72] },
  { share: 0.06, wide: [0.8, 1.0], tall: [0.5, 0.64] },
];
export function crowdKinds() {
  return [
    {
      ...KIND[0],
      near: human(false),
      far: human(true),
      tiny: tiny({ low: CLOTH2, body: CLOTH, head: SKIN, arms: CLOTH }),
    },
    {
      ...KIND[1],
      near: grey(false),
      far: grey(true),
      tiny: tiny({ low: CLOTH2, body: CLOTH, head: HIDE, arms: CLOTH, hy: 1.3, hr: 0.17, bw: 0.15 }),
    },
    {
      ...KIND[2],
      near: brute(false),
      far: brute(true),
      tiny: tiny({ low: CLOTH2, body: HIDE, head: HIDE, arms: HIDE, four: true, bw: 0.26 }),
    },
    {
      ...KIND[3],
      near: robed(false),
      far: robed(true),
      tiny: tiny({ low: CLOTH, body: CLOTH, head: HIDE, arms: CLOTH, hy: 1.25, hr: 0.15, bw: 0.24 }),
    },
    {
      ...KIND[4],
      near: machine(false),
      far: machine(true),
      tiny: tiny({ low: GEAR, body: CLOTH, head: METAL, arms: METAL, bw: 0.22 }),
    },
    {
      ...KIND[5],
      near: slug(false),
      far: slug(true),
      tiny: tiny({ low: HIDE, body: HIDE, head: HIDE, arms: HIDE, hy: 1.25, hr: 0.12, bw: 0.3 }),
    },
    {
      ...KIND[6],
      near: snout(false),
      far: snout(true),
      tiny: tiny({ low: CLOTH2, body: CLOTH, head: HIDE, arms: HIDE, hy: 1.22, hr: 0.2, bw: 0.24 }),
    },
    {
      ...KIND[7],
      near: bird(false),
      far: bird(true),
      tiny: tiny({ low: HIDE, body: CLOTH, head: HIDE, arms: HIDE, hy: 1.2, hr: 0.15, bw: 0.25 }),
    },
    {
      ...KIND[8],
      near: cart(false),
      far: cart(true),
      tiny: tiny({ low: GEAR, body: CLOTH, head: METAL, arms: METAL, bw: 0.26, legs: 0.4 }),
    },
  ];
}
// THE SKATERS (Frostbite's Mirror Lake). The owner, of skaters who were all human: "who do I see no aliens skating? we agreed
// long ago this universe is not only humans, so when you add people doing things it is forbidden to do humans only". So every
// kind of the crowd skates, as many of each as there are of it in the stands, each in the way its body skates (`sk`: arms
// [out, back, sweep] for its left (+x, the side of the leg that is forward) then its right, and `lo` for the lower pair; the stride; the splay of the pushing leg; the bend):
//   HUMAN   bent at the hips, the pushing leg back and out, the arms out and swinging against the stride;
//   GREY    tall and stiff, hardly bent, its long arms held out level and a little forward like a rope walker's;
//   BRUTE   down in a speed skater's crouch, the upper hands behind its back and the lower arms out for balance;
//   ROBED   no legs to see: it glides on what is under its robe, upright, its sleeves spread and swept back;
//   MACHINE the stride of a skater on its foot plates, its arms straight out level, as a machine would hold them;
//   SLUG    it slides on its own foot, the whole of it leaning into the way it goes, its short arms out;
//   SNOUT   short legs in a long push, its arms swinging wide;
//   BIRD    leaning far forward, its wings out and swept back, its bare feet in the stride;
//   CART    on its wheels, its neck leaned into the way it goes and its two grabbers held out wide.
/** Every kind's skater: { share, geo, wide, tall } (the crowd's own shares and sizes), each made on the crowd's frame. */
export function skaters() {
  const S = [
    [
      human,
      {
        stride: 0.36,
        splay: 0.34,
        hip: 0.5,
        lean: 0.34,
        arms: [
          [1.1, 0.35, 0.1],
          [1.1, -0.35, -0.1],
        ],
      },
    ],
    [
      grey,
      {
        stride: 0.24,
        splay: 0.26,
        hip: 0.52,
        lean: 0.12,
        arms: [
          [1.5, 0, -0.18],
          [1.5, 0, -0.18],
        ],
      },
    ],
    [
      brute,
      {
        stride: 0.4,
        splay: 0.42,
        hip: 0.48,
        lean: 0.62,
        arms: [
          [0.22, 1.5, 0.35],
          [0.22, 1.5, 0.35],
        ],
        lo: [
          [1.3, 0.15, 0.1],
          [1.3, -0.15, 0.1],
        ],
      },
    ],
    [
      robed,
      {
        stride: 0,
        splay: 0,
        hip: 0.3,
        span: 0.6,
        lean: 0.14,
        arms: [
          [1.3, 0, 0.3],
          [1.3, 0, 0.3],
        ],
      },
    ],
    [
      machine,
      {
        stride: 0.3,
        splay: 0.3,
        hip: 0.52,
        lean: 0.2,
        arms: [
          [1.55, 0, 0],
          [1.55, 0, 0],
        ],
      },
    ],
    [
      slug,
      {
        stride: 0,
        splay: 0,
        hip: 0.12,
        span: 0.9,
        lean: 0.3,
        arms: [
          [1.3, 0.25, 0],
          [1.3, -0.25, 0],
        ],
      },
    ],
    [
      snout,
      {
        stride: 0.42,
        splay: 0.36,
        hip: 0.36,
        lean: 0.3,
        arms: [
          [1.25, 0.45, 0],
          [1.25, -0.45, 0],
        ],
      },
    ],
    [
      bird,
      {
        stride: 0.3,
        splay: 0.28,
        hip: 0.38,
        span: 0.4,
        lean: 0.6,
        arms: [
          [1.5, 0, 0.75],
          [1.5, 0, 0.75],
        ],
      },
    ],
    [
      cart,
      {
        stride: 0,
        splay: 0,
        hip: 0.45,
        span: 0.5,
        lean: 0.32,
        arms: [
          [1.45, 0, -0.25],
          [1.45, 0, -0.25],
        ],
      },
    ],
  ];
  return KIND.map((K, q) => ({ ...K, geo: S[q][0](false, S[q][1]) }));
}

// ── the shader ─────────────────────────────────────────────────────────────
/** After `#include <common>` in the vertex shader of an unlit instanced material that draws these figures. */
export const FIG_DECL = `attribute float aSurf; uniform vec3 uSun, uSkin;`;
/** In `begin_vertex`, first: what this one does not wear is folded away to nothing. */
export const FIG_WEAR = `
          float fk = instanceMatrix[3].x * 1.37 + instanceMatrix[3].z * 2.11, fA = fract(fk * 0.613), fB = fract(fk * 2.917);
          if ((aSurf > 5.5 && aSurf < 6.5 && fA < 0.5) || (aSurf > 6.5 && aSurf < 7.5 && fA >= 0.5) || (aSurf > 7.5 && fB < 0.6)) transformed = vec3(0.0, 0.7, 0.0);`;
/** In `begin_vertex`, after FIG_WEAR: the crowd's life. Arms hang from their shoulders and are thrown up when their owner jumps; what stirs, stirs. */
export const FIG_CHEER = `
          float ph = fk;
          float hop = max(0.0, sin(uTime * (5.0 + fract(ph) * 3.0) + ph));
          if (aSurf > 0.5 && aSurf < 4.5) {
            float sd = mod(aSurf, 2.0) > 0.5 ? 1.0 : -1.0, low = step(2.5, aSurf);
            vec2 pv = vec2(sd * 0.2, mix(0.98, 0.76, low)), rel = transformed.xy - pv;
            float an = sd * mix(mix(2.75, 2.3, low), mix(0.35, 1.0, low), hop * hop), cs = cos(an), sn = sin(an);
            transformed.xy = pv + vec2(rel.x * cs + rel.y * sn, -rel.x * sn + rel.y * cs);
          } else if (aSurf > 4.5 && aSurf < 5.5) {
            float sw = uTime * 2.1 + ph * 5.0 + position.x * 9.0, amp = max(0.0, abs(position.y - 1.16) - 0.08) * 0.45;
            transformed.x += sin(sw) * amp; transformed.z += cos(sw * 0.83) * amp * 0.7;
          }
          transformed.y += hop * hop * 0.45;
          transformed.x += sin(uTime * 1.7 + ph * 3.0) * 0.04 * position.y;`;
/** In place of `#include <color_vertex>`: each one's own skin or hide, hair and lights, and the sun on it. */
export const FIG_COLOUR = `#include <color_vertex>
          {
            float pk = instanceMatrix[3].x * 1.37 + instanceMatrix[3].z * 2.11;
            float lit = 1.0;
            if (color.r < 0.0) {
              float tone = fract(pk * 0.731), hk = fract(pk * 1.913), ak = fract(pk * 3.371), gk = fract(pk * 4.77);
              vec3 c;
              if (color.b > -5.0) c = -color.rgb;
              else if (color.b > -15.0) c = hk < 0.5 ? vec3(0.07, 0.055, 0.05) : hk < 0.72 ? vec3(0.3, 0.17, 0.08) : hk < 0.84 ? vec3(0.78, 0.6, 0.3) : hk < 0.92 ? vec3(0.72, 0.72, 0.74) : vec3(0.2, 0.75, 0.85);
              else if (color.b > -25.0) c = uSkin * mix(vec3(1.0), vec3(0.42, 0.33, 0.28), tone * tone);
              else if (color.b > -35.0) { c = (gk < 0.3 ? vec3(0.3, 1.5, 1.7) : gk < 0.55 ? vec3(1.7, 0.35, 1.3) : gk < 0.8 ? vec3(1.8, 1.1, 0.25) : vec3(0.7, 1.7, 0.3)) * (fract(pk * 6.13) < 0.35 ? 0.62 : 0.3); lit = 0.0; }
              else if (color.b > -45.0) c = vec3(0.085, 0.085, 0.105);
              else if (color.b > -55.0) c = vec3(0.6, 0.63, 0.68);
              else c = (ak < 0.2 ? vec3(0.34, 0.6, 0.3) : ak < 0.38 ? vec3(0.3, 0.48, 0.8) : ak < 0.55 ? vec3(0.55, 0.38, 0.75) : ak < 0.7 ? vec3(0.85, 0.5, 0.25) : ak < 0.86 ? vec3(0.24, 0.64, 0.6) : vec3(0.76, 0.6, 0.64)) * (0.72 + 0.45 * tone);
              vColor.rgb = c;
            }
            vec3 wn = normalize(mat3(instanceMatrix) * normal);
            vColor.rgb *= mix(1.0, 0.6 + 0.42 * max(0.0, dot(wn, uSun)) + 0.1 * wn.y, lit);
            // (round 12, DEEPS-G22, "the grandstand crowd reads as coloured noise from the car". Three things calm it, as a real
            //  crowd seen from a distance is calm: each figure is shaded down toward its feet, in the shadow of the row in front;
            //  cloth is a little less loud than its seat colour; and with distance every figure's colours close in on one
            //  shared tone of the stand, the small lights fading, so that at a hundred metres a stand is a textured mass of
            //  people and not a field of confetti. Up close each one is still its own.)
            vColor.rgb *= mix(1.0, 0.66 + 0.34 * smoothstep(0.15, 1.25, position.y), lit);
            float fl = dot(vColor.rgb, vec3(0.3, 0.59, 0.11));
            if (color.r >= 0.0) vColor.rgb = mix(vColor.rgb, vec3(fl), 0.25);
            vec3 fw = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
            float fd = smoothstep(30.0, 140.0, distance(fw, cameraPosition));
            vColor.rgb = mix(vColor.rgb, mix(vec3(fl), vec3(0.34, 0.33, 0.36), 0.45) * mix(0.75, 1.0, lit), fd * 0.6);
          }`;
