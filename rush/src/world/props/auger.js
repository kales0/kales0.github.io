// THE MINERS' AUGER on Old Pockmark (Dreadnought.js `_auger`): a drill shaft four hundred metres long, still turning, that
// the road goes once round. (r12, DRE-G5, from the owner's graphics card: "a big bare black cylinder with glowing yellow ring
// ends lies beside/over the road. Plain tube with no surface detail." It was a 14-sided tube with a row of loose boxes
// spiralling round it.) The owner's bar: "mechanicaly stuff need to LOOK functional, and have layers and depth".
//
// What it is now: a screw conveyor, the way a real auger is built. A SHAFT of jointed sections (24 sides), each joint a
// flanged collar ringed with bolt heads and a lamp ring; round it one continuous FLIGHT, a helical blade 5.6 m deep and
// 0.7 m thick at one turn every 26 m, its outer edge a bright hard-faced lip a hand proud of the blade, scuffed where the rock
// has worn it. At the far end the BIT: a stepped cutting head with carbide teeth set along the flight's own spiral and ore
// glowing in its throat; at the near end the DRIVE: a ribbed gear housing behind a painted flange. All of it turns about the
// shaft's axis (the mover in Dreadnought.js), so everything here is round that axis: nothing strays off it.
//
// augerParts(s, g, L): adds the parts to the Geo `s` (lit) and `g` (glow), in the shaft's own frame: the axis is +z, the
// shaft runs from z = 0 to z = L (and on past both ends into its bit and its drive), radius 8 m, the flight's edge 13.2 m.
import { BufferGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, TorusGeometry, BoxGeometry } from 'three';

const STEEL = 0x7c858f,
  WORN = 0xb4b9bd,
  DARK = 0x343a42,
  HULL = 0x5c636c,
  YELLOW = 0xf2c230,
  AMBER = [3.6, 1.9, 0.5],
  ORE = [3.4, 1.4, 0.3];

const PITCH = 26,
  PER = 24; // (segments a turn: the blade's outline is a smooth spiral at any distance it is seen from the road)

/** A helical band from radius r0 to r1, `t` either side of its middle along the axis; faces: top (+z), bottom, and the outer rim if `rim`. */
function helixBand(z0, z1, r0, r1, t, rim, shade) {
  const pos = [],
    col = [],
    idx = [];
  const n = Math.max(2, Math.round(((z1 - z0) / PITCH) * PER)),
    dz = (z1 - z0) / n,
    da = (Math.PI * 2 * dz) / PITCH;
  const strip = (pa, pb, flip) => {
    const base = pos.length / 3;
    for (let k = 0; k <= n; k++) {
      const a = k * da,
        z = z0 + k * dz,
        c = Math.cos(a),
        s = Math.sin(a),
        w = shade(k, a);
      const A = pa(c, s, z),
        B = pb(c, s, z);
      pos.push(...A, ...B);
      col.push(w, w, w, w, w, w);
    }
    for (let k = 0; k < n; k++) {
      const a = base + k * 2,
        b = a + 1,
        c2 = a + 2,
        d = a + 3;
      if (flip) idx.push(a, c2, b, b, c2, d);
      else idx.push(a, b, c2, b, d, c2);
    }
  };
  strip(
    (c, s, z) => [r0 * c, r0 * s, z + t],
    (c, s, z) => [r1 * c, r1 * s, z + t],
    false,
  ); // top
  strip(
    (c, s, z) => [r0 * c, r0 * s, z - t],
    (c, s, z) => [r1 * c, r1 * s, z - t],
    true,
  ); // bottom
  if (rim)
    strip(
      (c, s, z) => [r1 * c, r1 * s, z - t],
      (c, s, z) => [r1 * c, r1 * s, z + t],
      true,
    ); // outer edge
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function augerParts(s, g, L) {
  const Z0 = -36,
    Z1 = L + 40,
    H = Math.PI / 2;
  // THE SHAFT, in sections: the plain tube, and at every joint a flanged collar with its bolts and a ring of lamps
  s.surf('metal');
  s.add(new CylinderGeometry(8, 8, Z1 - Z0, 24, 1, true), HULL, 0, 0, (Z0 + Z1) / 2, H, 0, 0);
  for (let z = 0; z <= L; z += 54) {
    s.add(new CylinderGeometry(9.1, 9.1, 2.6, 24), DARK, 0, 0, z, H, 0, 0);
    s.surf('paint');
    s.add(new CylinderGeometry(8.55, 8.55, 1.2, 24, 1, true), YELLOW, 0, 0, z + 2.0, H, 0, 0);
    s.surf('metal');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13;
      s.add(new CylinderGeometry(0.32, 0.32, 0.5, 6), WORN, Math.cos(a) * 9.15, Math.sin(a) * 9.15, z + 0.7, 0, 0, a - H); // (bolt heads stand out of the flange's rim)
      s.add(new CylinderGeometry(0.32, 0.32, 0.5, 6), WORN, Math.cos(a) * 9.15, Math.sin(a) * 9.15, z - 0.7, 0, 0, a - H);
    }
    g.add(new TorusGeometry(8.7, 0.22, 5, 24), AMBER, 0, 0, z + 2.0);
  }
  // THE FLIGHT: the blade (its inner edge sunk in the shaft), and the hard-faced lip on its outer edge, 8 cm proud of it
  // on both faces, scuffed lighter and darker along its length where the rock has worn it
  const scuff = (k, a) => 0.82 + 0.14 * Math.sin(k * 0.37) * Math.sin(k * 0.11 + 1.3) + 0.06 * Math.sin(k * 2.3);
  s.add(
    helixBand(Z0 + 4, Z1 - 4, 7.6, 12.6, 0.35, false, (k) => 0.9 + 0.1 * Math.sin(k * 0.23)),
    STEEL,
  );
  s.add(helixBand(Z0 + 4, Z1 - 4, 12.5, 13.2, 0.43, true, scuff), WORN);
  // THE BIT at the far end: a stepped cutting head, its teeth set on the flight's spiral, ore glowing in its throat
  s.add(new CylinderGeometry(12.5, 13.5, 6, 24), DARK, 0, 0, L + 43, H, 0, 0);
  s.add(new CylinderGeometry(9, 12.5, 10, 24), HULL, 0, 0, L + 51, H, 0, 0);
  s.add(new ConeGeometry(9, 26, 16), DARK, 0, 0, L + 69, H, 0, 0);
  for (let i = 0; i < 14; i++) {
    const zt = L + 46 + i * 2.2,
      r = 13 - i * 0.62,
      a = ((zt - L) / PITCH) * Math.PI * 2;
    s.add(new ConeGeometry(0.9, 3.2, 5), WORN, Math.cos(a) * r, Math.sin(a) * r, zt, 0, 0, a - H); // (each tooth points out from the head)
    s.add(new ConeGeometry(0.9, 3.2, 5), WORN, -Math.cos(a) * r, -Math.sin(a) * r, zt, 0, 0, a + H);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.3;
    g.add(new BoxGeometry(0.9, 0.9, 4), ORE, Math.cos(a) * 9.4, Math.sin(a) * 9.4, L + 49.5);
  }
  // THE DRIVE at the near end: a painted flange, then the gear housing, ribbed, with its end plate and a ring of lamps
  s.surf('paint');
  s.add(new CylinderGeometry(15, 15, 3, 24), YELLOW, 0, 0, Z0 + 1.5, H, 0, 0);
  s.surf('metal');
  s.add(new CylinderGeometry(13.6, 13.6, 26, 24), HULL, 0, 0, Z0 - 13, H, 0, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    s.add(new BoxGeometry(1.1, 1.4, 24), DARK, Math.cos(a) * 14, Math.sin(a) * 14, Z0 - 13, 0, 0, a + H);
  }
  s.add(new CylinderGeometry(14.4, 14.4, 1.6, 24), DARK, 0, 0, Z0 - 26.2, H, 0, 0);
  s.add(new CylinderGeometry(6, 7.5, 4, 16), STEEL, 0, 0, Z0 - 28.8, -H, 0, 0);
  g.add(new TorusGeometry(12, 0.45, 5, 24), AMBER, 0, 0, Z0 - 27.2);
  s.surf(null);
}
