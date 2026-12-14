// THE SOLAR CROWN'S PYLONS (Solstice `crownpylon`, Props.js; placed by scenery/Solstice.js `_crownStays`, one each side of the
// Solar Crown loop in Lantern Bay, its stays (`crownstay`, `staysock`, `staylamp`) fanned from its head to the lips of the loop).
//
// r13, issues/solstice-r13.md SOL-R1 (EMPTY): "the half-pipe stretches s 1100-1300 and s 14580-14700: beyond the channel walls there
// is mostly sky. Put things a driver in the pipe can see over its lips (masts, banners strung lip to lip, balloons on tethers, a
// hoverstand alongside, towers), each with a reason." s 1100-1300 is the top of the Solar Crown, a loop 130 m across and 180 m
// high that stood in the bay on its foot alone, nothing holding it against the wind (the owner: "missing supports"). Now it is
// braced as a cable-stayed structure is: an A-frame pylon of concrete stands in the sea each side, 60 m off the loop's plane,
// and a fan of stays runs from a steel anchorage in its head to the lips of the loop's upper half. From the seat in the loop
// the stays leave the lips beside the car and run out over them to the pylons, strung with small lamps as a festival bridge's
// cables are; the pylons' heads carry the Crown's emblem, a gilded sun.
//
// Frame: origin at the waterline between the legs; +x towards the loop (the stays leave the head that way); the legs spread
// along z. `far`: the same numbers with the small parts left out (lift lines, conduits, rails, anchor tubes, lamps).
import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

export const PYLON = { base: 30, top: 2.6, y0: 3, apex: 140, head: 152, sun: 162 };

export function crownPylon(s, g, far, { P, G, bar, pipe }) {
  const { base, top, y0, apex, head, sun } = PYLON;
  const lean = Math.atan2(base - top, apex - y0),
    L = Math.hypot(base - top, apex - y0),
    zAt = (y) => base - ((base - top) * (y - y0)) / (apex - y0);
  // ---- caissons (one under each leg), a tie beam between them at the water, fenders round them
  s.surf('concrete');
  for (const k of [-1, 1]) {
    s.cyl(6.4, 7.0, 7, 0, -4, k * base, P.concrete, 10);
    // (the cap stands proud of the drum, and the leg's plinth stands on the cap)
    s.cyl(6.9, 6.9, 0.7, 0, 3, k * base, 0x9a968e, 10);
    s.add(new BoxGeometry(7.6, 2.2, 7.4), 0xb1ada5, 0, 4.7, k * base);
    if (!far) {
      s.surf('iron');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        s.cyl(0.45, 0.45, 3.6, Math.cos(a) * 6.95, -1.4, k * base + Math.sin(a) * 6.95, P.black, 6);
      }
      s.surf('concrete');
    }
  }
  s.add(new BoxGeometry(4.2, 3.4, 2 * base - 12), 0x9f9b93, 0, 1.4, 0);
  // ---- the legs: chamfered (octagonal, flattened) hollow concrete, tapering, leaning in to meet at the head; each from inside its
  //      plinth (y 5) to inside the head (y 137); flats to the axes (the octagon turned an eighth before it is flattened)
  const yb = 5,
    yt = apex - 3,
    La = (yt - yb) / Math.cos(lean),
    rAt = (y) => 2.75 + (1.75 - 2.75) * ((y - yb) / (yt - yb)),
    oct = (r0, r1, h, open) => new CylinderGeometry(r0, r1, h, 8, 1, open).rotateY(Math.PI / 8);
  for (const k of [-1, 1]) {
    const yc = (yb + yt) / 2;
    s.add(oct(1.75, 2.75, La, true), P.concrete, 0, yc, zAt(yc) * k, -k * lean, 0, 0, 1.15, 1, 0.9); // (r14: open: both ends are buried, in the plinth and in the head)
    if (!far) {
      // the lift lines of the slip-form, every 6 m (bands 5 cm proud of the leg)
      for (let y = y0 + 12; y < yt - 6; y += 6) {
        const r = rAt(y) + 0.05;
        s.add(oct(r, r, 0.28, true), 0x8f8b84, 0, y, zAt(y) * k, -k * lean, 0, 0, 1.15, 1, 0.9);
      }
      // a conduit up the inner face, a door at its foot (on the face away from the loop)
      const ap = (y) => rAt(y) * 0.9 * 0.924 + 0.15;
      s.surf('metal');
      pipe(s, P.dsteel, [1.0, 9, k * (zAt(9) - ap(9))], [1.0, 126, k * (zAt(126) - ap(126))], 0.13, 5);
      s.surf('paint');
      s.add(new BoxGeometry(0.2, 2.4, 1.2), 0x3a4048, -(rAt(7.2) * 1.15 * 0.924 + 0.03), 7.2, k * zAt(7.2), 0, 0, 0);
      s.surf('concrete');
    }
  }
  // ---- two cross-beams between the legs (a box with its underside chamfered), a walkway along the upper one
  for (const [y, h] of [
    [56, 4],
    [104, 3.4],
  ]) {
    const w = 2 * zAt(y) - 3.2;
    s.add(new BoxGeometry(3.2, h, w), 0xaeaaa2, 0, y, 0);
    s.add(new BoxGeometry(2.0, 0.9, w - 1.2), 0x9a968e, 0, y - h / 2 - 0.4, 0);
    if (!far) {
      s.surf('metal');
      for (const x of [-1, 1]) {
        s.add(new BoxGeometry(0.08, 0.08, w - 0.6), P.steel, x * 1.4, y + h / 2 + 1.05, 0);
        for (let z = -w / 2 + 1; z < w / 2; z += 2.4) s.add(new BoxGeometry(0.07, 1.05, 0.07), P.steel, x * 1.4, y + h / 2 + 0.52, z);
      }
      // floodlights on the beam's loop face, aimed up the loop
      for (const z of [-w / 3, 0, w / 3]) {
        s.add(new BoxGeometry(0.9, 0.7, 1.1), P.dsteel, 1.9, y + 0.4, z, 0, 0, 0.5);
        if (g) g.add(new BoxGeometry(0.06, 0.52, 0.86), G.white, 2.32, y + 0.63, z, 0, 0, 0.5);
      }
      s.surf('concrete');
    }
  }
  // ---- the head: the legs run into a steel anchorage box, the stays' sockets on its loop face
  s.add(new BoxGeometry(5.4, 6, 10.6), P.concrete, 0, apex - 5, 0);
  s.surf('metal');
  s.add(new BoxGeometry(4.6, head - apex + 2, 7.2), 0xd9d4ca, 0, (apex - 2 + head) / 2, 0);
  for (let y = apex; y < head; y += 3) s.add(new BoxGeometry(4.75, 0.3, 7.35), P.steel, 0, y, 0);
  s.add(new BoxGeometry(5.6, 0.5, 8.4), P.dsteel, 0, head + 0.25, 0);
  if (!far) {
    for (let i = 0; i < 6; i++)
      for (const z of [-1.9, 1.9]) s.add(new CylinderGeometry(0.42, 0.42, 1.3, 8), P.dsteel, 2.55, apex + 1 + i * 1.9, z, 0, 0, Math.PI / 2);
    // rails round the top, a lightning rod, red warning lamps at the corners
    for (const [x, z, w, d] of [
      [2.6, 0, 0.07, 8.2],
      [-2.6, 0, 0.07, 8.2],
      [0, 4.1, 5.2, 0.07],
      [0, -4.1, 5.2, 0.07],
    ])
      s.add(new BoxGeometry(w, 0.07, d), P.steel, x, head + 1.5, z);
    for (const x of [-2.6, 2.6]) for (const z of [-4.1, 4.1]) s.add(new BoxGeometry(0.08, 1.0, 0.08), P.steel, x, head + 1.0, z);
    s.cyl(0.04, 0.06, 4, -1.8, head + 0.5, -3.2, P.dsteel, 4);
    if (g) {
      for (const x of [-2.3, 2.3]) for (const z of [-3.8, 3.8]) g.ball(0.28, x, head + 0.85, z, G.red, 1, 1, 1, 6);
      for (const k of [-1, 1]) g.ball(0.35, 0, 80, k * (zAt(80) + 2.1), G.red, 1, 1, 1, 6);
    }
  }
  // ---- the Crown's emblem: a gilded sun on a mast, its face to the loop, rays round a disc
  s.surf('metal');
  s.cyl(0.55, 0.75, sun - head - 0.5, 0, head + 0.5, 0, P.dsteel, 8);
  s.add(new CylinderGeometry(3.2, 3.2, 0.7, 20), P.gold, 0, sun, 0, 0, 0, Math.PI / 2);
  s.add(new CylinderGeometry(2.2, 2.4, 0.35, 16), 0xd99a22, 0.45, sun, 0, 0, 0, Math.PI / 2);
  s.add(new CylinderGeometry(2.2, 2.4, 0.35, 16), 0xd99a22, -0.45, sun, 0, 0, 0, Math.PI / 2);
  s.add(new TorusGeometry(5.0, 0.22, 6, far ? 24 : 32), P.gold, 0, sun, 0, 0, Math.PI / 2, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      r0 = 3.0,
      r1 = i % 2 ? 7.2 : 9.0,
      w = i % 2 ? 0.55 : 0.8;
    // a blade from the disc out through the ring, tapering (two boxes: wide at the root, narrow at the tip)
    const c = Math.cos(a),
      sn = Math.sin(a);
    s.add(new BoxGeometry(0.3, (r1 - r0) * 0.55, w), P.gold, 0, sun + c * (r0 + (r1 - r0) * 0.27), sn * (r0 + (r1 - r0) * 0.27), a, 0, 0);
    s.add(new BoxGeometry(0.22, (r1 - r0) * 0.5, w * 0.5), 0xe8a92a, 0, sun + c * (r0 + (r1 - r0) * 0.74), sn * (r0 + (r1 - r0) * 0.74), a, 0, 0);
  }
  if (g && !far) {
    // a warm ring of lamps in the sun's face (both faces), so it reads at night
    for (const x of [-0.72, 0.72]) g.add(new TorusGeometry(1.5, 0.12, 4, 24), G.warm, x, sun, 0, 0, Math.PI / 2, 0);
  }
  s.surf(null);
}

// a stay: a cable one metre long up its own y, scaled to its length where placed (nothing across it, so it stretches cleanly)
export function crownStay(s, { P }) {
  s.surf('metal');
  s.add(new CylinderGeometry(0.17, 0.17, 1, 6, 1, true), 0x2c3038, 0, 0.5, 0);
  s.surf(null);
}

// the stay's socket at the loop's lip: a clevis plate welded to the deck's edge, the socket and its damper sleeve up the cable
// (the cable leaves along +y; origin at the pin)
export function staySock(s, { P }) {
  s.surf('metal');
  s.add(new BoxGeometry(0.12, 1.4, 1.2), P.dsteel, -0.22, 0, 0);
  s.add(new BoxGeometry(0.12, 1.4, 1.2), P.dsteel, 0.22, 0, 0);
  s.add(new CylinderGeometry(0.12, 0.12, 0.7, 6), P.steel, 0, 0, 0, 0, 0, Math.PI / 2);
  s.add(new CylinderGeometry(0.3, 0.36, 1.6, 8), P.steel, 0, 1.1, 0);
  s.add(new CylinderGeometry(0.26, 0.3, 2.6, 8), 0x3a3f47, 0, 3.2, 0);
  s.add(new CylinderGeometry(0.31, 0.31, 0.2, 8), P.dsteel, 0, 4.55, 0);
  s.surf(null);
}

// one lamp clipped to a stay (the cable passes through it along y)
export function stayLamp(s, g, { P, G }) {
  s.surf('metal');
  s.add(new CylinderGeometry(0.3, 0.3, 0.3, 6), P.dsteel, 0, 0, 0);
  s.surf(null);
  // (a globe round the cable: 0.2 m read as nothing at nightfall from the seat, seen from 20-90 m)
  if (g) g.add(new CylinderGeometry(0.34, 0.34, 0.6, 6), [4.2, 2.4, 0.9], 0, 0.42, 0);
}
