// A SKIN OF BEDDED ROCK OVER A STEEP WALL OF LAND (Jade Rapids).
// THE DRIVER'S EYE, 13 December (his list): the gorge s 5520-6060, "500 m of bare walls in big flat triangles, nothing on them
// but a few trees on the rim (worst 'cheap' stretch so far)"; the slot through the Leap's rock wall s 6300-6540, "two huge flat
// grey faces like concrete boxes (worst)". Both are the land itself: a grid of triangles thirteen metres across, and where
// the river cuts down through the plateau (one and a half in one) or the plateau ends at the Leap its slopes are a few great
// flat facets, one shade each.
// What this lays over them, beside the road only: the face as it is DRAWN (`meshGround`), found square out from the road at
// every station, and over it a skin of horizontal beds of rock, each `BED` metres thick: an undercut at its foot, its wall
// standing out a little, a lip under the next bed and a ledge back to that bed's foot, the ledges mossed. The beds lie level
// along the whole wall (rock is laid down flat), they are broken along their length into blocks that stand out or back by
// themselves (the joints), and the whole face swells and falls back over tens of metres. Where a wall begins or ends, at its
// foot and its top and at both ends of a run, the skin goes back into the land, so there is no edge to see. It never comes
// nearer the road than `clear` metres outside its edge.
// Drawn with the land's own material (its rock and ground grain, its flat facets), so it is the same rock as the country.
// Cost: about 2 triangles a row a station near; a run is cut into pieces ~60 m long, each culled by itself and swapped beyond
// 170 m for a far version a third the size with the same beds (see below).
import { BufferAttribute, BufferGeometry, LOD, Mesh, Object3D, Vector3 } from 'three';
import { spent, slots } from '../../core/Slice.js';
import { fbm3 } from '../../core/math.js';

const SL = slots(6);
const PIECE = 60, // (metres of wall to a piece)
  FAR = 170, // (metres from a piece's centre to its far version)
  GONE = 1100; // (and to none: the far versions were drawn from every corner of the lap, 73k triangles at s 2400)
const BED = 6.5,
  OFF = 2.1,
  // where in a bed the rows lie (0 its foot, 1 the next bed's foot), and how far each stands out from the face (m, + towards the road)
  ROWS = [
    [0.0, -0.8], // the undercut at its foot
    [0.16, 0.35], // the wall
    [0.62, 0.75], // under the lip
    [0.8, 1.9], // the lip
    [0.9, -0.1], // the ledge, going back (a shelf wide enough to catch the sky: in shade it is the beds' light line)
  ];
const hj2 = (v) => Math.abs((Math.sin(v * 12.9898 + 4.1) * 43758.5453) % 1);
const lin = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2);
const ROCK = [lin(0x8c978c), lin(0x6f7d74), lin(0x9eaa9f), lin(0x7b887d)],
  // (r17 W5, the review: "stacked horizontal slabs, regular, one grey". A second rock: a warm buff limestone, whole blocks of it
  //  among the grey-green, and a rust where iron has run out of it)
  ROCK2 = [lin(0xa49a80), lin(0x8c8268), lin(0xb2a68a), lin(0x968a70)],
  MOSS = lin(0x4f7a34),
  DAMP = lin(0x3e4a44),
  STAIN = lin(0x262e28);

/**
 * Lay the skin over the walls each side of the road from lap position u0 to u1 (samples).
 *  o.step: metres between stations; o.band: [below, above] the road, the heights it may cover; o.clear: metres outside the road's
 *  edge it keeps; o.reach: how far out from the road a wall is looked for; o.seed.
 */
export function* cliffSkin(S, u0, u1, o = {}) {
  const { step = 3, band = [-40, 60], clear = 3, reach = 140, seed = 1, minH = 7, steep = 2.4 } = o; // (steep: the rise in 3 m that counts as a wall)
  const UP = new Vector3(0, 1, 0);
  const ground = (x, z) => S.meshGround(x, z, -1e9);
  const ds = S.track.ds || 2; // (metres a sample)
  const out = [];
  // (`o.line`: not beside the road but along a line of its own, { p0, along, out, len, skip(p) }: a wall the road comes at head on)
  const L = o.line;
  // (which way round the faces go so that the side towards the road is the front: for a line, by which way its stations run
  //  across the way it looks. Every line skin was wound the road's way round and so was seen from behind: back faces, culled.
  //  The wall behind Skyfall and the Leap's ridge showed nothing but the crest and the odd fold; RAP-1 and RAP-5 were still bare)
  const lineWind = L ? (L.along.z * L.out.x - L.along.x * L.out.z > 0 ? -1 : 1) : 0;
  for (const side of L ? [1] : [-1, 1]) {
    const wind = L ? lineWind : side;
    // ── the face at every station: the land's height square out from the road, a metre at a time ──
    const st = [];
    const n = L ? Math.floor(L.len / step) : Math.floor(((u1 - u0) * ds) / step);
    for (let k = 0; k <= n; k++) {
      if (spent(SL[0])) yield;
      let f, a, d0;
      if (L) {
        const p = L.p0.clone().addScaledVector(L.along, k * step);
        if (L.skip && L.skip(p)) continue;
        f = { p, hw: 0 };
        a = L.out.clone();
        d0 = 0;
        // (`L.near(x, z)`: true where a road is; the face is looked for only beyond it, so a line may be laid across the valley floor
        //  in front of a wall's lowest foot even where a road runs between)
        if (L.near) while (d0 < reach && L.near(p.x + a.x * d0, p.z + a.z * d0)) d0 += 2;
        if (d0 >= reach) continue;
      } else {
        f = S.frame(u0 + (k * step) / ds);
        a = new Vector3(f.r.x, 0, f.r.z);
        if (a.lengthSq() < 0.1) continue;
        a.normalize().multiplyScalar(side);
        d0 = f.hw + clear;
      }
      const u = L ? k : f.u,
        prof = [];
      for (let d = d0; d <= d0 + reach; d += 1) prof.push(ground(f.p.x + a.x * d, f.p.z + a.z * d));
      // the wall's risers, going out: each from where the land starts to climb steeply to where it stops (a benched wall, like
      // the one behind Skyfall, is several of them with a bench between: the first helper's skin stopped at the first)
      const segs = [];
      for (let i0 = 0; i0 + 3 < prof.length;) {
        let foot = -1;
        for (let i = i0; i + 3 < prof.length; i++)
          if (prof[i + 3] - prof[i] > steep) {
            foot = i;
            break;
          }
        if (foot < 0) break;
        let top = foot;
        for (let i = foot; i + 4 < prof.length; i++) {
          if (prof[i + 4] - prof[i] > steep * 0.92) top = i + 4;
          else if (i > top + 6) break;
        }
        const lo = Math.max(prof[foot], f.p.y + band[0]),
          hi = Math.min(prof[top], f.p.y + band[1]);
        if (hi - lo > minH) segs.push({ i0: foot, i1: top, yLo: lo, yHi: hi });
        i0 = top + 1;
      }
      const yLo = segs.length ? segs[0].yLo : 0,
        yHi = segs.length ? segs[segs.length - 1].yHi : 0;
      // (a gap in the line breaks the run: a dead station at each side of it, each where the station beside it is, so that neither
      //  run reaches across the gap: the one marker that was put here stood on the far side, and the run before it bridged the gap)
      if (L && L.skip && st.length && st[st.length - 1].k !== k - 1 && st[st.length - 1].k >= 0) {
        const pv = st[st.length - 1];
        st.push({ ...pv, wall: false, segs: [], k: -1 });
        st.push({ f, a, d0, prof, wall: false, segs: [], yLo, yHi, u, k: -1 });
      }
      st.push({ f, a, d0, prof, wall: segs.length > 0, segs, yLo, yHi, u, k });
    }
    // ── runs of stations with a wall (a gap of one station is bridged) ──
    let i = 0;
    while (i < st.length) {
      if (spent(SL[1])) yield;
      if (!st[i].wall) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < st.length && (st[j + 1].wall || (j + 2 < st.length && st[j + 2].wall))) j++;
      // a station either side of the run, where the skin is all back in the land
      const run = st.slice(Math.max(0, i - 1), Math.min(st.length, j + 2));
      i = j + 1;
      if (run.length < 4) continue;
      let lo = 1e9,
        hi = -1e9;
      for (const q of run)
        if (q.wall) {
          lo = Math.min(lo, q.yLo);
          hi = Math.max(hi, q.yHi);
        }
      // the rows: every bed between the lowest foot and the highest top of the run, at the same heights all along it
      // (each bed its own thickness, 4.3 to 8.7 m: rock is not laid down in equal courses; and the beds dip a little along the run)
      const hb = (b) => (Math.sin(b * 78.233 + seed * 12.9898) * 43758.5453) % 1,
        // (r13, the last helper's own "still below the bar": "the beds are very even". Each bed's foot wanders 3.6 m now, so beds run
        //  from under three metres thick to near ten, a thin parting now and then between two thick ones)
        bedY = (b) => b * BED + 3.6 * Math.abs(hb(b)) - 1.8,
        DIP = 0.012,
        runLen = run.reduce((L, q, k) => L + (k ? q.f.p.distanceTo(run[k - 1].f.p) : 0), 0),
        b0 = Math.floor((lo - DIP * runLen) / BED) - 2,
        b1 = Math.ceil(hi / BED) + 2,
        rows = [];
      for (let b = b0; b <= b1; b++) for (const [t, out] of ROWS) rows.push({ b, t, out });
      // (o.crest: the wall's top broken into tors, a block of rock standing 1.5 to 7.5 m up above the rim at every joint, its top
      //  going back over the land and into it: a plateau's edge seen against the sky was one ruled line, a "concrete box")
      if (o.crest) rows.push({ cap: 1, t: -1, b: b1 }, { cap: 2, t: -2, b: b1 }, { cap: 3, t: -3, b: b1 });
      const pos = [],
        col = [];
      let along = 0;
      run.forEach((q, k) => {
        if (k) along += q.f.p.distanceTo(run[k - 1].f.p);
        const end = q.wall ? Math.min(1, Math.min(k, run.length - 1 - k) / 2) : 0,
          // the joints: blocks 9-17 m long, each standing out or back by itself; and the whole face's slow swell
          blk = Math.floor((along + 18 * fbm3(along * 0.01, seed, 0.5, 2)) / 11),
          swell = 1.6 * (fbm3(along * 0.012, seed * 1.7, side, 3) - 0.5),
          // (r13: the joints show: where one block ends and the next begins the face is cut back a metre, a vertical groove through
          //  the beds, so the long level lines of the lips are broken every ten or so metres)
          prevAlong = k ? along - q.f.p.distanceTo(run[k - 1].f.p) : along,
          joint = k > 0 && Math.floor((prevAlong + 18 * fbm3(prevAlong * 0.01, seed, 0.5, 2)) / 11) !== blk ? 1 : 0,
          // water stains: dark streaks down the face from the lips, here and there along it, greener lower in each bed
          stain = Math.max(0, fbm3(along * 0.09, seed * 2.3, 7.1, 2) - 0.56) * 4.5,
          // (r17 W5: THE COURSES BROKEN. Each block is dropped or lifted by itself (a fault at every joint, up to 1.6 m either way), so
          //  a lip does not run on level from one block to the next; a block in three is the warm buff stone; and narrow dark
          //  streaks run down from under each lip where water seeps (`streak`, a few metres wide, many more than the old stains))
          shift = (hj2(blk * 2.31 + seed) - 0.5) * 3.2 * (q.wall ? 1 : 0),
          buff = hj2(blk * 5.77 + seed * 1.3) < 0.34,
          streak = Math.max(0, fbm3(along * 0.33, seed * 3.1, 2.7, 2) - 0.5) * 3.2;
        for (const r of rows) {
          if (r.cap) {
            let sg = q.wall ? q.segs[q.segs.length - 1] : null;
            const P = q.prof;
            // (r13, RAPIDS-H1: where the wall's top jumps between one station and the next, the Leap's ridge going from its 130 m
            //  shoulder to the 280 m block beside the slot, the crest's tors were joined across the jump into great flat sails standing
            //  against the sky, "a sharp dark wedge of big flat faces". A crest is drawn only where the top runs on level with its
            //  neighbours' (within 8 m); elsewhere it folds into the last bed.)
            if (sg)
              for (const nb of [run[k - 1], run[k + 1]]) {
                const ns = nb && nb.wall ? nb.segs[nb.segs.length - 1] : null;
                if (sg && ns && Math.abs(ns.yHi - sg.yHi) > 8) sg = null;
              }
            if (!sg) {
              // (no wall here: the crest is folded into the last point)
              const v = pos.length - 3,
                c = col.length - 3;
              pos.push(pos[v], pos[v + 1], pos[v + 2]);
              col.push(col[c], col[c + 1], col[c + 2]);
              continue;
            }
            let dT = sg.i1;
            for (let m = Math.max(0, sg.i0 - 1); m + 1 < P.length && m <= sg.i1 + 1; m++)
              if (P[m] <= sg.yHi - 0.5 && P[m + 1] > sg.yHi - 0.5) {
                dT = m + (sg.yHi - 0.5 - P[m]) / (P[m + 1] - P[m]);
                break;
              }
            const hj = (v) => Math.abs((Math.sin(v * 12.9898 + seed * 4.1) * 43758.5453) % 1),
              h = (1.5 + 6 * hj(blk * 7.7)) * end,
              dd = r.cap === 1 ? dT - OFF * 0.6 * end : r.cap === 2 ? dT + (2 + 3 * hj(blk * 3.3)) * end : dT + 9,
              yy = r.cap === 3 ? P[Math.min(P.length - 1, Math.round(dT + 9))] - 1.5 : sg.yHi + h - (r.cap === 2 ? 0.4 : 0);
            pos.push(q.f.p.x + q.a.x * (q.d0 + dd), yy, q.f.p.z + q.a.z * (q.d0 + dd));
            const n = fbm3(along * 0.05, yy * 0.11, seed, 2),
              base = ROCK[Math.floor(hj(blk) * 4) % 4],
              m = r.cap === 1 ? 0.1 : r.cap === 2 ? 0.55 : 0.8,
              sh = 0.85 + 0.3 * n;
            col.push((base[0] * (1 - m) + MOSS[0] * m) * sh, (base[1] * (1 - m) + MOSS[1] * m) * sh, (base[2] * (1 - m) + MOSS[2] * m) * sh);
            continue;
          }
          // this row's height here: its bed's own foot and top, each wandering up and down a little along the wall, and dipping
          const wob = (b) => bedY(b) + 1.6 * (fbm3(along * 0.021, b * 0.71, seed, 2) - 0.5) - DIP * along + shift;
          r.y = wob(r.b) + r.t * (wob(r.b + 1) - wob(r.b));
          // the face at this height: where the land comes up to it, going out from the road (on the riser this height is on)
          const P = q.prof,
            sg = q.wall ? q.segs.find((g) => r.y >= g.yLo - 0.01 && r.y <= g.yHi + 0.01) : null;
          let d = -1;
          if (sg)
            for (let m = Math.max(0, sg.i0 - 1); m + 1 < P.length && m <= sg.i1 + 1; m++)
              if (P[m] <= r.y && P[m + 1] > r.y) {
                d = m + (r.y - P[m]) / (P[m + 1] - P[m]);
                break;
              }
          const inWall = !!sg && d >= 0,
            y = Math.min(Math.max(r.y, q.yLo), q.yHi);
          if (d < 0) {
            // (no crossing: the land is all above or all below this height here) the nearest height that has one
            for (let m = 0; m + 1 < P.length; m++)
              if (P[m] <= y && P[m + 1] > y) {
                d = m + (y - P[m]) / (P[m + 1] - P[m]);
                break;
              }
            if (d < 0) d = P[0] > y ? 0 : P.length - 1;
          }
          const jb = (Math.sin((blk + r.b * 3.1) * 12.9898) * 43758.5453) % 1,
            k2 = inWall ? end * Math.min(1, (r.y - sg.yLo) / 3, (sg.yHi - r.y) / 3) : 0,
            // (OFF: the whole skin stands that far out from the land's face. It is measured square out from the road, and on a face
            //  that is nearly on end, as the Leap's ridge is, a block standing back from the wall row by its joint and the swell was
            //  BEHIND the land, and only the lips showed: RAP-1 was still a flat face with thin lines on it)
            // (and a lip that has broken away along some blocks: the bed's wall runs on up into the ledge with no overhang)
            lipGone = r.t === 0.8 && Math.abs(Math.sin((blk * 5.1 + r.b * 2.7) * 12.9898) * 43758.5453) % 1 < 0.3 ? 1.2 : 0,
            stand = k2 > 0 ? (OFF + r.out - lipGone + 1.8 * (Math.abs(jb) - 0.5) + swell - joint * 2.4) * k2 - (1 - k2) * 1.2 : -1.4;
          const dd = Math.max(0, d - stand),
            yy = inWall ? r.y : y - 0.6;
          pos.push(q.f.p.x + q.a.x * (q.d0 + dd), yy, q.f.p.z + q.a.z * (q.d0 + dd));
          // its colour: each bed its own shade of the country's grey-green rock, damp in the undercut, moss on the ledge
          const n = fbm3(along * 0.05, r.y * 0.11, seed, 2),
            base = (buff ? ROCK2 : ROCK)[((((r.b % 4) + 4) % 4) + (n > 0.62 ? 1 : 0)) % 4],
            m = r.t === 0.9 ? 0.75 : r.t === 0.8 ? 0.25 * n : 0,
            dmp = r.t === 0 ? 0.55 : 0,
            sh = (0.85 + 0.3 * n) * (0.82 + 0.36 * Math.abs(hb(r.b))), // (each bed lighter or darker as a whole: in shade, where the relief shows little, the beds still read)
            // (r13: "read dark in shade". The light the river throws back up onto the lower walls: lighter and a little cooler
            //  within twenty-five metres over the road, most on the undercuts and walls that face down to it; and the stains)
            bounce = Math.max(0, Math.min(1, 1 - (yy - q.f.p.y) / 25)) * (r.t === 0 || r.t === 0.62 ? 1.3 : 1),
            st2 = Math.min(0.42, stain * (r.t === 0.9 ? 0.2 : 1)) * (0.6 + 0.4 * r.t),
            // (the seep streak: darkest just under the lip of the bed below, fading down the wall; none on the ledges; the joint dark)
            sk = r.t === 0.9 || r.t === 0.8 ? 0 : Math.min(0.7, streak * (r.t === 0.62 ? 1 : r.t === 0.16 ? 0.7 : 0.45)) + joint * 0.35,
            L = (1.1 + 0.3 * bounce) * (1 - st2);
          col.push(
            (base[0] * (1 - m - dmp) + MOSS[0] * m + DAMP[0] * dmp) * sh * L * (1 - 0.06 * bounce) * (1 - sk) + STAIN[0] * sk,
            (base[1] * (1 - m - dmp) + MOSS[1] * m + DAMP[1] * dmp) * sh * L * (1 + 0.1 * st2) * (1 - sk) + STAIN[1] * sk,
            (base[2] * (1 - m - dmp) + MOSS[2] * m + DAMP[2] * dmp) * sh * L * (1 + 0.05 * bounce - 0.2 * st2) * (1 - sk) + STAIN[2] * sk,
          );
          // plants on the ledges: a fern on the shelf here and there, near the road where they can be seen
          // (r17: twice as many, and on the lips too, where a bed has broken back: "ledges with plants")
          if (o.plants !== false && inWall && (r.t === 0.9 || (r.t === 0.8 && lipGone)) && k2 > 0.6 && dd < 60 && S.sc && hj2(along * 0.37 + r.b * 1.3) < 0.1)
            S.sc.add(
              'fern',
              q.f.p.x + q.a.x * (q.d0 + dd - 1.0),
              yy - 0.3,
              q.f.p.z + q.a.z * (q.d0 + dd - 1.0),
              hj2(along) * 6.283,
              0.5 + 0.7 * hj2(along * 1.7),
            );
        }
      });
      // (r17 W5: FALLEN BLOCKS. Here and there along the foot of the wall a block that has come down off it lies at the water's edge,
      //  half sunk: the circuit's mossed boulders (`mossrock`, an existing batch), big, turned any way)
      if (o.fallen !== false && S.sc && !L)
        run.forEach((q, k) => {
          if (!q.wall || hj2(k * 3.7 + seed * 11.1) > 0.07) return;
          const sg = q.segs[0],
            dd = Math.max(2.5, sg.i0 - 1.5 - 2 * hj2(k * 1.9));
          const x = q.f.p.x + q.a.x * (q.d0 + dd),
            z = q.f.p.z + q.a.z * (q.d0 + dd),
            y = ground(x, z);
          if (y > q.f.p.y + 6) return;
          S.sc.add('mossrock', x, y - 0.6, z, hj2(k * 7.3) * 6.283, 2.2 + 2.2 * hj2(k * 2.9 + seed));
        });
      // faces: rows go up, stations go along; wound so that the side towards the road is the front. The run's normals are worked
      // out over the whole run first, so the pieces it is cut into below shade as one face across their joins.
      const K = rows.length,
        idx = [];
      for (let k = 1; k < run.length; k++)
        for (let r = 0; r + 1 < K; r++) {
          const A = (k - 1) * K + r,
            B = A + 1,
            C = A + K,
            D = C + 1;
          if (wind > 0) idx.push(A, B, C, B, D, C);
          else idx.push(A, C, B, B, C, D);
        }
      if (spent()) yield;
      // (r13, RAPIDS-H1: nothing of the skin stands in the air. A row above the top of the wall at some station, where the profile had
      //  no crossing at its height, was put at the far end of the profile at that height: on the Leap's ridge that was 150-280 m over
      //  the gorge, joined to the rows round it into thin flat sheets, "a sharp dark wedge of big flat faces against the sky" over
      //  the slot's right wall at s 6240-6300. Any point higher than 8 m over the highest land within 12 m of it is folded onto the row below it.)
      for (let v = 0; v < pos.length; v += 3) {
        if (spent(SL[2])) yield;
        const x = pos[v],
          z = pos[v + 2];
        let top = ground(x, z);
        if (pos[v + 1] < top + 8) continue;
        for (let a = 0; a < 8 && pos[v + 1] >= top + 8; a++) top = Math.max(top, ground(x + 12 * Math.cos(a * 0.785), z + 12 * Math.sin(a * 0.785)));
        if (pos[v + 1] < top + 8) continue;
        // (onto the row below it at the same station, already settled: the faces between fold to nothing; a station's first row onto the land)
        if ((v / 3) % rows.length) {
          pos[v] = pos[v - 3];
          pos[v + 1] = pos[v - 2];
          pos[v + 2] = pos[v - 1];
        } else pos[v + 1] = ground(x, z) - 1.5;
      }
      const whole = new BufferGeometry();
      whole.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      whole.setIndex(idx);
      whole.computeVertexNormals();
      const nor = whole.getAttribute('normal').array;
      whole.dispose();
      if (spent()) yield;
      // THE COST (r12: ~190k triangles round the lap, 80k in the gorge's view, each run one mesh hundreds of metres long, drawn
      // whole whenever any of it was in view). Now each run is cut into pieces about `PIECE` metres long, each culled by itself, and
      // each piece has a far version that it swaps to beyond `FAR` metres: every other station, and three rows to a bed of the
      // five (the undercut, under the lip, the lip) at the SAME heights and the same stand-off, so every bed, its lip and its
      // shadow line stay where they were and the swap does not show; the ledge's moss is carried on the lip's row instead.
      const per = Math.max(4, Math.round(PIECE / step)),
        farRows = [];
      rows.forEach((r, j) => {
        if (r.t === 0 || r.t === 0.62 || r.t === 0.8 || r.cap) farRows.push(j);
      });
      for (let k0 = 0; k0 < run.length - 1; k0 += per) {
        if (spent(SL[2])) yield;
        const k1 = Math.min(run.length - 1, k0 + per),
          nearSt = [],
          farSt = [];
        for (let k = k0; k <= k1; k++) {
          nearSt.push(k);
          if ((k - k0) % 2 === 0 || k === k1) farSt.push(k);
        }
        const all = rows.map((_, j) => j);
        // the piece's centre (the far swap is judged from it)
        let cx = 0,
          cy = 0,
          cz = 0;
        for (const k of [k0, k1]) {
          const v = (k * K + (K >> 1)) * 3;
          cx += pos[v] / 2;
          cy += pos[v + 1] / 2;
          cz += pos[v + 2] / 2;
        }
        const piece = (S2, R2, far) => {
          const P2 = [],
            C2 = [],
            N2 = [],
            I2 = [],
            KR = R2.length;
          for (const k of S2)
            for (const j of R2) {
              const v = (k * K + j) * 3;
              P2.push(pos[v] - cx, pos[v + 1] - cy, pos[v + 2] - cz);
              N2.push(nor[v], nor[v + 1], nor[v + 2]);
              if (far && rows[j].t === 0.8) {
                // (the lip's row stands for the ledge above it too: some of the ledge's moss on it)
                const m = 0.35;
                C2.push(col[v] * (1 - m) + MOSS[0] * m, col[v + 1] * (1 - m) + MOSS[1] * m, col[v + 2] * (1 - m) + MOSS[2] * m);
              } else C2.push(col[v], col[v + 1], col[v + 2]);
            }
          for (let k = 1; k < S2.length; k++)
            for (let r = 0; r + 1 < KR; r++) {
              const A = (k - 1) * KR + r,
                B = A + 1,
                C = A + KR,
                D = C + 1;
              if (wind > 0) I2.push(A, B, C, B, D, C);
              else I2.push(A, C, B, B, C, D);
            }
          const g = new BufferGeometry();
          g.setAttribute('position', new BufferAttribute(new Float32Array(P2), 3));
          g.setAttribute('normal', new BufferAttribute(new Float32Array(N2), 3));
          g.setAttribute('color', new BufferAttribute(new Float32Array(C2), 3));
          g.setIndex(I2);
          g.computeBoundingSphere();
          g.computeBoundingBox();
          const mesh = new Mesh(g, S.terrainMat);
          mesh.receiveShadow = true;
          mesh.castShadow = false; // (it lies on the land and is the land's shape: the land's own shadow is the one that matters)
          mesh.matrixAutoUpdate = false;
          mesh.name = far ? 'cliffskin-far' : 'cliffskin';
          return mesh;
        };
        const lod = new LOD();
        lod.position.set(cx, cy, cz);
        lod.updateMatrix();
        lod.matrixAutoUpdate = false;
        lod.name = 'cliffskin';
        lod.addLevel(piece(nearSt, all, false), 0);
        lod.addLevel(piece(farSt, farRows, true), FAR);
        lod.addLevel(new Object3D(), GONE); // (beyond this a bed is under a pixel and the skin is the land's own shape: nothing is drawn)
        S.group.add(lod);
        out.push(lod);
      }
      void UP;
    }
  }
  return out;
}
