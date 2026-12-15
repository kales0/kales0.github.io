// THE ICE PALACE on the Mirror Lake (prop `icepalace`, two of them, 130-200 m across where placed; scenery/Frostbite.js).
//
// What it replaced: thirteen plain six-sided cylinders with a cone on each and a thin glowing strip up one side, on a round
// slab (1244 triangles). The GPU review of round 13 (frostbite-gpu2.md, FROST2-H7): "The ice palace's towers are plain prisms
// and cylinders with cone tops and thin pink glow strips; no windows, buttresses, battlements or carved detail. Prominent from
// the road." The owner's bar: "basic polygonal shapes are not acceptable, things need smaller details ... layers and depth ...
// subtle lighting integrated into designs".
//
// What it is now: a palace cut from the lake's own ice, built as a castle is built. A two-tier platform with a battered face, a
// parapet of merlons round each tier and a broad stair up to the gate on +z. A curtain wall round the court between six great
// towers, with a wall-walk behind merlons, buttresses on its outer face and lit slit windows; the gate a pointed arch with its
// passage lit, between the two towers on +z. Six lesser towers inside the ring and the keep in the middle, standing in three
// stages that step in. Every tower: a battered footing, an eight-faced shaft that tapers, string courses round it, lancet
// windows lit from inside (the aurora's colours, pale), a corbelled gallery near its head on brackets with a crenellated
// parapet, and a tall eight-faced spire with a ring at its foot and a lit finial. The ice is tinted: clear blue walls, paler
// courses and parapets, deep blue spires, snow lying on the tops of the courses and the platform.
//
// One builder with a `far` flag from the same numbers (the same towers, heights, stages, gallery, spire, walls and stair): the
// far one has six faces round where the near has eight on the small towers, no merlons, brackets or window frames, and keeps
// the lit windows (lights, heads and roundel) as glow, so the swap at 6x its size changes no outline and no band.

import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';

const TAU = Math.PI * 2;

export function icePalace(s, g, far, P, G) {
  const SEG = far ? 6 : 8,
    // [angle, distance, height of shaft, radius at foot]; the keep first
    towers = [[0, 0, 70, 10.5]];
  // the six great towers on the curtain, the six lesser inside it (the same dice as before: heights 26-58, radii 4.5-7.5)
  let seed = 2;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 12; i++) {
    const outer = i % 2 === 0,
      a = (i / 12) * TAU,
      d = outer ? 32 : 20,
      h = outer ? 30 + rnd() * 16 : 38 + rnd() * 20,
      w = outer ? 5.8 + rnd() * 1.0 : 4.6 + rnd() * 1.6;
    towers.push([a, d, h, w]);
  }
  const at = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
  // A LANCET WINDOW (round 15, from round 14's list of what was not done: the palace's ice material took no decals then, so
  // the windows were to be given a frame and tracery worth the name as geometry. They were a lit slit 0.7 m wide with a sill,
  // nothing round it.) (SINCE ROUND 16 ICE DOES TAKE DECALS, render/Ice.js. The windows were tried as decals on 14 December
  // and put back: as decals they lose the glowing lights and the frames' depth. They stay geometry.) Now a pointed window of two lights
  // under a roundel, as a Gothic window is cut: the two lit lights, each with its pointed head, and the lit roundel over them
  // (glow, near and far: the far version keeps the shape of the light); round it a frame of pale ice standing proud of the
  // wall: the jambs, the two halves of the pointed arch meeting at its apex, the mullion between the lights rising into a Y of
  // tracery that holds the roundel (near only). On the face of tower (x, z) that looks out along `th`, `rw` out from its axis,
  // its sill at `yw`, `wh` the height the slit had. In local terms: lx across the face, ly up, out along the face's normal.
  const lancet = (x, z, th, rw, yw, wh, col) => {
    const c = Math.cos(th),
      sn = Math.sin(th),
      put = (geo, colr, lx, ly, out, rz, glow) => (glow ? g : s).add(geo, colr, x + sn * (rw + out) + c * lx, yw + ly, z + c * (rw + out) - sn * lx, 0, th, rz),
      lh = wh * 0.74, // (the lights' straight sides)
      sp = lh, // (the springing of the arch)
      HW = 0.8; // (half the opening's width)
    // the lights and their heads, the roundel: one flat lit face (it lies 6 cm proud of the wall, as the slit's front did), a
    // pentagon a light and a lozenge, 8 triangles where the slit's box was 12
    {
      const P5 = [];
      const tri = (a, b, d) => P5.push(...a, ...b, ...d);
      for (const k of [-1, 1]) {
        const x0 = k * 0.36 - 0.28,
          x1 = k * 0.36 + 0.28,
          A = [x0, 0, 0],
          B = [x1, 0, 0],
          C = [x1, lh, 0],
          E = [x0, lh, 0],
          T = [k * 0.36, lh + 0.3, 0];
        (tri(A, B, C), tri(A, C, E), tri(E, C, T));
      }
      const ry = sp + 0.66;
      (tri([0, ry - 0.24, 0], [0.24, ry, 0], [0, ry + 0.24, 0]), tri([0, ry - 0.24, 0], [0, ry + 0.24, 0], [-0.24, ry, 0]));
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(P5), 3));
      geo.computeVertexNormals();
      put(geo, col, 0, 0, 0.06, 0, true);
    }
    if (far) return;
    // the frame: jambs, the arch's two halves (each from a jamb's head to the apex), the mullion and its Y
    const D = 0.36,
      o = 0.12;
    for (const k of [-1, 1]) {
      put(new BoxGeometry(0.24, lh, D), P.white, k * (HW + 0.12), lh / 2, o, 0);
      put(new BoxGeometry(0.24, 1.42, D), P.white, k * 0.5, sp + 0.5, o, k * 0.79);
      put(new BoxGeometry(0.11, 0.62, D - 0.06), P.white, k * 0.2, sp + 0.2, o, -k * 0.79);
    }
    put(new BoxGeometry(0.14, lh, D - 0.06), P.white, 0, lh / 2, o, 0);
  };

  // ── the platform: two tiers, battered, parapets, snow, the stair ──
  s.cyl(44, 47, 3, 0, -2, 0, P.shade, far ? 16 : 24, 0, 0, P.deep); // (the foot, from under the lake's ice)
  s.cyl(42.5, 44, 2.2, 0, 1, 0, P.ice, far ? 16 : 24);
  s.surf('snow')
    .cyl(42.6, 42.6, 0.25, 0, 3.15, 0, P.snow, far ? 16 : 24)
    .surf(null);
  s.cyl(38, 39.2, 2.6, 0, 3.4, 0, P.ice, far ? 16 : 24);
  s.surf('snow')
    .cyl(38.1, 38.1, 0.25, 0, 5.95, 0, P.snow, far ? 16 : 24)
    .surf(null);
  if (!far) {
    // merlons round the lower tier's edge, gaps where the stair comes up
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      if (Math.abs(((a + Math.PI) % TAU) - Math.PI) < 0.16) continue;
      const [x, z] = at(a, 42.0);
      s.box(1.9, 1.1, 0.7, x, 3.3, z, P.white, a);
    }
  }
  // the stair to the gate (+z): flights of steps, each a slab
  for (let k = 0; k < (far ? 3 : 8); k++) {
    const n = far ? 3 : 8,
      y = -0.5 + ((k + 1) / n) * 6.4,
      z = 47.5 - (k / n) * 9.5;
    s.box(9, y + 0.5, 9.5 / n + 0.05, 0, -0.5, z, k % 2 ? P.ice : P.shade);
  }
  // ── the curtain wall between the great towers ──
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * TAU,
      a1 = ((i + 1) / 6) * TAU,
      [x0, z0] = at(a0, 32),
      [x1, z1] = at(a1, 32),
      mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2,
      L = Math.hypot(x1 - x0, z1 - z0),
      ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, // (the wall's length along its local x)
      H = 15;
    const nx = Math.sin(ry),
      nz = Math.cos(ry); // (its local z: out of the court, or in)
    const out = mx * nx + mz * nz > 0 ? 1 : -1;
    s.box(L, H, 2.6, mx, 6, mz, P.ice, ry);
    s.box(L, 0.6, 3.4, mx, 6 + H - 2.2, mz, P.white, ry); // (the string course under the wall-walk)
    s.surf('snow')
      .box(L, 0.3, 2.7, mx, 6 + H, mz, P.snow, ry)
      .surf(null);
    // buttresses on the outer face, battered
    for (const f of [-0.3, 0, 0.3]) {
      const bx = mx + Math.cos(ry) * L * f + nx * out * 1.9,
        bz = mz - Math.sin(ry) * L * f + nz * out * 1.9;
      s.box(2.2, H * 0.72, 1.4, bx, 6, bz, P.shade, ry);
      s.box(2.2, 1.2, 0.8, bx - nx * out * 0.2, 6 + H * 0.72, bz - nz * out * 0.2, P.white, ry); // (its weathering, stepped back)
    }
    // the merlons along the wall-walk, outer edge
    if (!far)
      for (let m = 0; m < 9; m++) {
        const f = (m + 0.5) / 9 - 0.5,
          bx = mx + Math.cos(ry) * L * f + nx * out * 1.05,
          bz = mz - Math.sin(ry) * L * f + nz * out * 1.05;
        s.box(L / 9 - 1.1, 1.4, 0.6, bx, 6 + H + 0.25, bz, P.white, ry);
      }
    // slit windows, lit, between the buttresses
    for (const f of [-0.15, 0.15]) {
      const bx = mx + Math.cos(ry) * L * f + nx * out * 1.33,
        bz = mz - Math.sin(ry) * L * f + nz * out * 1.33;
      g.box(0.5, 3.2, 0.12, bx, 6 + 6.5, bz, i % 2 ? G.ice : G.violet, ry);
      if (!far) s.box(1.1, 0.35, 0.5, bx, 6 + 6.2, bz, P.white, ry); // (its sill)
    }
  }
  // ── the towers ──
  towers.forEach(([a, d, h, w], ti) => {
    const [x, z] = at(a, d),
      keep = ti === 0,
      outer = d > 30,
      seg = keep || outer ? 8 : 6, // (the lesser towers six-faced, near and far: they are seen from 1 km at the start line)
      y0 = outer ? 3.3 : 6, // (the great towers stand on the lower tier, their footings rising past the upper one)
      top = w * 0.78,
      rAt = (y) => w + (top - w) * (y / h),
      win = ti % 3 === 0 ? G.violet : G.ice,
      stages = keep ? 3 : 1;
    // the footing, battered out
    const fh = outer ? 6.1 : 3.2;
    s.cyl(w * 1.02, w * 1.22, fh, x, y0, z, P.shade, seg);
    s.surf('snow')
      .cyl(w * 1.0, w * 1.12, 0.3, x, y0 + fh * 0.55, z, P.snow, seg)
      .surf(null); // (snow on its batter)
    let base = y0 + fh,
      r0 = w * 1.02;
    for (let st = 0; st < stages; st++) {
      const hh = keep ? [32, 22, 16][st] : h - 3.2 - (outer ? 2.9 : 0),
        r1 = keep ? r0 * 0.86 : top;
      s.cyl(r1, r0, hh, x, base, z, P.ice, seg);
      // string courses up the shaft, a hand proud, snow on each
      const nc = Math.max(1, Math.round(hh / 12));
      for (let c = 1; c <= nc; c++) {
        const yc = base + (hh * c) / (nc + 0.6),
          rc = r0 + (r1 - r0) * ((yc - base) / hh);
        s.cyl(rc + 0.35, rc + 0.45, 0.55, x, yc, z, P.white, seg);
      }
      // lancet windows on alternate faces, two levels (lit; frames on the near one)
      for (let lv = 0; lv < 2; lv++) {
        const yw = base + hh * (0.3 + lv * 0.36),
          rw = (r0 + (r1 - r0) * ((yw - base) / hh)) * Math.cos(Math.PI / seg) + 0.05,
          wh = Math.min(4.2, hh * 0.18);
        for (let f = 0; f < seg; f += 2) {
          const th = ((f + 0.5) / seg) * TAU + (lv ? TAU / seg : 0);
          lancet(x, z, th, rw, yw, wh, win);
          if (!far) {
            s.box(2.3, 0.3, 0.5, x + Math.sin(th) * (rw + 0.12), yw - 0.3, z + Math.cos(th) * (rw + 0.12), P.white, th); // (the sill)
          }
        }
      }
      base += hh;
      // a stage of the keep ends in a gallery; the others go straight to theirs
      r0 = r1;
      if (keep && st < stages - 1) {
        s.cyl(r0 + 1.2, r0 + 0.4, 1.4, x, base - 0.2, z, P.white, seg);
        s.surf('snow')
          .cyl(r0 + 1.15, r0 + 1.15, 0.25, x, base + 1.2, z, P.snow, seg)
          .surf(null);
        if (!far)
          for (let m = 0; m < seg * 2; m++) {
            const th = ((m + 0.5) / (seg * 2)) * TAU;
            s.box(1.1, 1.1, 0.5, x + Math.sin(th) * (r0 + 0.95), base + 1.2, z + Math.cos(th) * (r0 + 0.95), P.white, th);
          }
        base += 1.2;
        r0 = r0 * 0.94;
      }
    }
    // the corbelled gallery at the head: brackets under a wider ring, a parapet with merlons
    const rg = r0 + 1.3;
    if (!far && (keep || outer))
      for (let b = 0; b < seg; b++) {
        const th = ((b + 0.5) / seg) * TAU;
        s.box(0.6, 1.6, 1.4, x + Math.sin(th) * (r0 + 0.55), base - 1.7, z + Math.cos(th) * (r0 + 0.55), P.shade, th);
      }
    s.cyl(rg, r0 + 0.2, 1.0, x, base - 0.2, z, P.white, seg);
    s.cyl(rg, rg, 1.3, x, base + 0.8, z, P.ice, seg); // (the parapet's wall)
    if (!far)
      for (let m = 0; m < seg; m++) {
        const th = ((m + 0.5) / seg) * TAU;
        s.box(Math.min(1.6, (rg * TAU) / (seg * 2.6)), 1.1, 0.55, x + Math.sin(th) * (rg - 0.2), base + 2.1, z + Math.cos(th) * (rg - 0.2), P.white, th);
      }
    // the spire: a ring at its foot, eight faces, deep blue ice, a lit finial
    const sh = keep ? 40 : h * 0.55;
    s.cyl(r0 * 0.98, r0 * 1.0, 0.9, x, base + 0.8, z, P.white, seg);
    s.cone(r0 * 0.96, sh, x, base + 1.7, z, P.deep, seg, P.ice);
    s.cyl(r0 * 0.3, r0 * 0.34, 0.6, x, base + 1.7 + sh * 0.62, z, P.white, seg); // (a band two thirds up)
    g.ball(keep ? 1.2 : 0.7, x, base + 1.7 + sh + 0.4, z, G.aurora, 1, 1.4, 1, 5);
    // the gate: through the great tower on +z, at the head of the stair: a pointed arch, its jambs and voussoirs proud of the
    // tower's face, the passage behind it lit
    if (ti === 1) {
      const zf = z + w * 1.22 * Math.cos(Math.PI / 8) + 0.1;
      g.box(4.2, 7.2, 0.2, x, y0 + 2.9, zf - 0.15, G.white);
      for (const k of [-1, 1]) {
        s.box(1.1, 7.6, 1.2, x + k * 2.65, y0 + 2.7, zf + 0.2, P.white); // (a jamb)
        s.add(new BoxGeometry(0.9, 3.6, 1.2), P.white, x + k * 1.1, y0 + 2.9 + 7.4 + 1.2, zf + 0.2, 0, 0, k * 0.62); // (the two halves of the pointed head)
      }
      s.box(7.2, 0.7, 1.6, x, y0 + 2.4, zf + 0.25, P.shade); // (the threshold at the stair's head)
    }
  });
}
