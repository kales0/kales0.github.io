// The part of tools/see-through-audit.mjs that runs in the page: `window.__xr`. It is in a file of its own, with no outside
// names, so the very same text can be pasted into the owner's Chrome (his graphics card) as is read into the cloud's page.
window.__xr = (() => {
  const g = window.__game,
    scene = g.gfx.scene,
    cam = g.gfx.camera;
  const shown = (o) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  const chain = (o) => {
    const a = [];
    for (let p = o; p && p !== scene; p = p.parent) if (p.name) a.push(p.name);
    return a.join(' < ') || o.type;
  };
  const matOf = (o, tri) => {
    let m = o.material;
    if (Array.isArray(m)) {
      const gr = o.geometry.groups.find((gr) => tri * 3 >= gr.start && tri * 3 < gr.start + gr.count);
      m = m[gr ? gr.materialIndex : 0];
    }
    return m;
  };
  const SIDE = ['front only', 'back only', 'both sides'],
    BLEND = ['none', 'normal', 'additive', 'subtractive', 'multiply', 'custom'];
  const how = (o, tri) => {
    const m = matOf(o, tri);
    return {
      material: (m.name || m.type) + (m.userData && m.userData.kind ? ' ' + m.userData.kind : ''),
      side: SIDE[m.side],
      depthWrite: m.depthWrite,
      depthTest: m.depthTest,
      seeThrough: m.transparent,
      opacity: m.opacity,
      blending: BLEND[m.blending],
      alphaTest: m.alphaTest || 0,
      colorWrite: m.colorWrite,
      order: o.renderOrder,
      layers: o.layers.mask,
    };
  };
  // the ray through a place in the picture (px, py: 0..1 across and down)
  const rayAt = (px, py) => {
    cam.updateMatrixWorld(true);
    const e = cam.matrixWorld.elements,
      t = Math.tan((cam.fov * Math.PI) / 360) / (cam.zoom || 1),
      x = (px * 2 - 1) * t * cam.aspect,
      y = (1 - py * 2) * t,
      d = [e[0] * x + e[4] * y - e[8], e[1] * x + e[5] * y - e[9], e[2] * x + e[6] * y - e[10]],
      l = Math.hypot(d[0], d[1], d[2]);
    return { o: [e[12], e[13], e[14]], d: [d[0] / l, d[1] / l, d[2] / l] };
  };
  // put the camera somewhere, now (the game's own free camera, `window.__cam`, takes a frame to move it, and in the cloud
  // a frame can take a second: rays cast before then would be from wherever it stood last)
  const stand = (pos, look, fov = 55) => {
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(look[0], look[1], look[2]);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  };
  // one triangle (corners in the world): how far along the ray, or -1; `out.s` is which way it was struck
  const out = { s: 0, ny: 0 };
  const hit = (O, D, ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const e1x = bx - ax,
      e1y = by - ay,
      e1z = bz - az,
      e2x = cx - ax,
      e2y = cy - ay,
      e2z = cz - az,
      px = D[1] * e2z - D[2] * e2y,
      py = D[2] * e2x - D[0] * e2z,
      pz = D[0] * e2y - D[1] * e2x,
      det = e1x * px + e1y * py + e1z * pz;
    if (det > -1e-12 && det < 1e-12) return -1;
    const inv = 1 / det,
      tx = O[0] - ax,
      ty = O[1] - ay,
      tz = O[2] - az,
      u = (tx * px + ty * py + tz * pz) * inv;
    if (u < -1e-7 || u > 1 + 1e-7) return -1;
    const qx = ty * e1z - tz * e1y,
      qy = tz * e1x - tx * e1z,
      qz = tx * e1y - ty * e1x,
      v = (D[0] * qx + D[1] * qy + D[2] * qz) * inv;
    if (v < -1e-7 || u + v > 1 + 1e-7) return -1;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
    if (t <= 0) return -1;
    // the triangle's own normal (as wound) and which side the ray came to
    const nx = e1y * e2z - e1z * e2y,
      ny = e1z * e2x - e1x * e2z,
      nz = e1x * e2y - e1y * e2x,
      nl = Math.hypot(nx, ny, nz) || 1,
      dn = (D[0] * nx + D[1] * ny + D[2] * nz) / nl;
    out.s = dn < 0 ? 1 : -1; // (1: its front, as wound; -1: its back)
    out.ny = ny / nl;
    out.below = (ny >= 0 ? dn : -dn) > 0; // (the ray was going the way the triangle's UPWARD normal points: it came from underneath)
    return t;
  };
  // every plain mesh that is drawn, as triangles in the world
  const meshes = () => {
    scene.updateMatrixWorld(true);
    const L = [];
    scene.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position || !o.material || !shown(o)) return;
      if (!(o.layers.mask & cam.layers.mask)) return; // (kept in the scene but on no layer the camera draws: a mover drawn by its batch)
      L.push(o);
    });
    return L;
  };
  const eachTri = (o, M, fn) => {
    const P = o.geometry.attributes.position,
      A = P.array,
      st = P.isInterleavedBufferAttribute ? P.data.stride : 3,
      off = P.isInterleavedBufferAttribute ? P.offset : 0,
      arr = P.isInterleavedBufferAttribute ? P.data.array : A,
      ix = o.geometry.index,
      dr = o.geometry.drawRange,
      n0 = Math.max(0, dr.start),
      n1 = Math.min(ix ? ix.count : P.count, dr.count === Infinity ? Infinity : dr.start + dr.count),
      e = M.elements;
    for (let t = n0; t + 2 < n1; t += 3) {
      const a = (ix ? ix.array[t] : t) * st + off,
        b = (ix ? ix.array[t + 1] : t + 1) * st + off,
        c = (ix ? ix.array[t + 2] : t + 2) * st + off;
      fn(
        t / 3,
        e[0] * arr[a] + e[4] * arr[a + 1] + e[8] * arr[a + 2] + e[12],
        e[1] * arr[a] + e[5] * arr[a + 1] + e[9] * arr[a + 2] + e[13],
        e[2] * arr[a] + e[6] * arr[a + 1] + e[10] * arr[a + 2] + e[14],
        e[0] * arr[b] + e[4] * arr[b + 1] + e[8] * arr[b + 2] + e[12],
        e[1] * arr[b] + e[5] * arr[b + 1] + e[9] * arr[b + 2] + e[13],
        e[2] * arr[b] + e[6] * arr[b + 1] + e[10] * arr[b + 2] + e[14],
        e[0] * arr[c] + e[4] * arr[c + 1] + e[8] * arr[c + 2] + e[12],
        e[1] * arr[c] + e[5] * arr[c + 1] + e[9] * arr[c + 2] + e[13],
        e[2] * arr[c] + e[6] * arr[c + 1] + e[10] * arr[c + 2] + e[14],
      );
    }
  };
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return { elements: o };
  };
  const sphereHit = (O, D, c, r) => {
    const x = c[0] - O[0],
      y = c[1] - O[1],
      z = c[2] - O[2],
      t = x * D[0] + y * D[1] + z * D[2],
      d2 = x * x + y * y + z * z - (t > 0 ? t * t : 0);
    return d2 <= r * r;
  };
  const sphereOf = (o, M) => {
    const gq = o.geometry;
    if (!gq.boundingSphere) gq.computeBoundingSphere();
    const s = gq.boundingSphere,
      e = M.elements,
      c = s.center,
      sc = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
    return [
      [e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]],
      s.radius * sc * 1.01 + 0.01,
    ];
  };
  // EVERY surface under a place in the picture, nearest first (instanced props too, copy by copy)
  const ray = (px, py, far = 6000) => {
    const R = rayAt(px, py),
      H = [];
    for (const o of meshes()) {
      const copies = o.isInstancedMesh ? o.count : 1;
      for (let i = 0; i < copies; i++) {
        const M = o.isInstancedMesh ? mul(o.matrixWorld.elements, o.instanceMatrix.array.subarray(i * 16, i * 16 + 16)) : o.matrixWorld,
          [c, r] = sphereOf(o, M);
        if (!sphereHit(R.o, R.d, c, r)) continue;
        const e = M.elements,
          flip = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]) < 0;
        eachTri(o, M, (tri, ax, ay, az, bx, by, bz, cx, cy, cz) => {
          const t = hit(R.o, R.d, ax, ay, az, bx, by, bz, cx, cy, cz);
          if (t < 0 || t > far) return;
          const m = matOf(o, tri),
            front = out.s > 0 !== flip, // (a mirrored copy turns its triangles over)
            drawn = m.side === 2 || (m.side === 0) === front;
          H.push({
            m: +t.toFixed(2),
            at: [+(R.o[0] + R.d[0] * t).toFixed(1), +(R.o[1] + R.d[1] * t).toFixed(1), +(R.o[2] + R.d[2] * t).toFixed(1)],
            mesh: chain(o) + (o.isInstancedMesh ? ` [copy ${i}]` : ''),
            triangle: tri,
            struck: (front ? 'front' : 'back') + (out.below ? ', from below' : ', from above'),
            drawnFromHere: drawn,
            ...how(o, tri),
          });
        });
      }
    }
    H.sort((a, b) => a.m - b.m);
    return { eye: R.o.map((v) => +v.toFixed(1)), dir: R.d.map((v) => +v.toFixed(4)), fov: cam.fov, aspect: +cam.aspect.toFixed(4), hits: H };
  };
  // MANY RAYS: the plain meshes round a place, sorted into squares on the ground once, then a grid of rays over the picture
  let acc = null;
  const build = (cx, cz, reach, CELL = 12) => {
    const L = meshes().filter((o) => !o.isInstancedMesh),
      T = [],
      own = [],
      N = Math.ceil((reach * 2) / CELL),
      x0 = cx - reach,
      z0 = cz - reach,
      cells = new Map(),
      used = [],
      flip = [];
    for (const o of L) {
      const [c, r] = sphereOf(o, o.matrixWorld);
      if (Math.hypot(c[0] - cx, c[2] - cz) > reach * 1.5 + r) continue;
      const k0 = used.length,
        e = o.matrixWorld.elements;
      used.push(o);
      flip.push(e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]) < 0 ? -1 : 1);
      eachTri(o, o.matrixWorld, (tri, ax, ay, az, bx, by, bz, ccx, ccy, ccz) => {
        const i0 = Math.floor((Math.min(ax, bx, ccx) - x0) / CELL),
          i1 = Math.floor((Math.max(ax, bx, ccx) - x0) / CELL),
          j0 = Math.floor((Math.min(az, bz, ccz) - z0) / CELL),
          j1 = Math.floor((Math.max(az, bz, ccz) - z0) / CELL);
        if (i1 < 0 || j1 < 0 || i0 >= N || j0 >= N) return;
        const k = own.length / 2;
        T.push(ax, ay, az, bx, by, bz, ccx, ccy, ccz);
        own.push(k0, tri);
        for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++)
          for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
            const key = j * N + i;
            let C = cells.get(key);
            if (!C) cells.set(key, (C = []));
            C.push(k);
          }
      });
    }
    acc = { T: new Float64Array(T), own, used, flip, N, x0, z0, CELL, cells, stamp: new Int32Array(own.length / 2), tick: 0, cx, cz, reach };
    return { meshes: used.length, triangles: own.length / 2 };
  };
  // every surface a ray meets inside the squares, nearest first: [t, mesh number, triangle, struck front (1) or back (-1), from
  // below (1), how far the triangle's own normal is from level (its y)]
  const cast = (O, D) => {
    const A = acc,
      { T, N, x0, z0, CELL } = A,
      H = [];
    // the stretch of the ray that is over the squares
    let t0 = 0,
      t1 = 1e9;
    for (const [o, d, lo, hi] of [
      [O[0], D[0], x0, x0 + N * CELL],
      [O[2], D[2], z0, z0 + N * CELL],
    ]) {
      if (Math.abs(d) < 1e-12) {
        if (o < lo || o > hi) return H;
      } else {
        const a = (lo - o) / d,
          b = (hi - o) / d;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
    }
    if (t0 >= t1) return H;
    const tick = ++A.tick;
    let x = O[0] + D[0] * (t0 + 1e-6),
      z = O[2] + D[2] * (t0 + 1e-6),
      i = Math.min(N - 1, Math.max(0, Math.floor((x - x0) / CELL))),
      j = Math.min(N - 1, Math.max(0, Math.floor((z - z0) / CELL)));
    const si = D[0] > 0 ? 1 : -1,
      sj = D[2] > 0 ? 1 : -1,
      dtx = Math.abs(D[0]) < 1e-12 ? 1e30 : CELL / Math.abs(D[0]),
      dtz = Math.abs(D[2]) < 1e-12 ? 1e30 : CELL / Math.abs(D[2]);
    let tx = Math.abs(D[0]) < 1e-12 ? 1e30 : (x0 + (i + (si > 0 ? 1 : 0)) * CELL - O[0]) / D[0],
      tz = Math.abs(D[2]) < 1e-12 ? 1e30 : (z0 + (j + (sj > 0 ? 1 : 0)) * CELL - O[2]) / D[2];
    for (;;) {
      const C = A.cells.get(j * N + i);
      if (C)
        for (const k of C) {
          if (A.stamp[k] === tick) continue;
          A.stamp[k] = tick;
          const q9 = k * 9,
            t = hit(O, D, T[q9], T[q9 + 1], T[q9 + 2], T[q9 + 3], T[q9 + 4], T[q9 + 5], T[q9 + 6], T[q9 + 7], T[q9 + 8]);
          if (t > 0) H.push([t, A.own[k * 2], A.own[k * 2 + 1], out.s, out.below ? 1 : 0, out.ny]);
        }
      if (tx < tz) {
        if (tx > t1) break;
        i += si;
        tx += dtx;
      } else {
        if (tz > t1) break;
        j += sj;
        tz += dtz;
      }
      if (i < 0 || j < 0 || i >= N || j >= N) break;
    }
    H.sort((a, b) => a[0] - b[0]);
    return H;
  };
  // (what can HIDE what is behind it: solid, and written to the depth buffer; smoke, glow and the streaks on the lens are
  //  looked through and hide nothing)
  const solid = (h) => {
    const m = matOf(acc.used[h[1]], h[2]);
    return m.colorWrite !== false && m.depthWrite && !m.transparent;
  };
  // (…and is it drawn from the side the ray came to: a mesh whose matrix mirrors it has its triangles turned over, and the
  //  renderer turns its idea of the front over with them)
  const drawn = (h) => {
    const o = acc.used[h[1]],
      m = matOf(o, h[2]);
    return m.side === 2 || (m.side === 0) === h[3] * acc.flip[h[1]] > 0;
  };
  // A GRID OF RAYS over the picture as the camera stands. For each, the first solid surface that is DRAWN from the side the
  // ray came to is what the eye sees there. Three things say the eye has seen INTO something, each counted by the names of
  // the surfaces, when it happens within `near` metres (on the ground) of the look point:
  //   'through the back of X'  the ray went through a solid surface from the side it is not drawn from before it reached what
  //                            it sees (or reached nothing): the eye looks out through the inside of X;
  //   'X from below'           what it sees is a sheet struck from underneath (land, a crater, a pool and a flow are each one
  //                            height over the ground, so an eye above the ground can only meet them from above);
  //   'X seen under Y'         what it sees has another solid surface straight above it. 'a hollow': Y is 1.2 m or more off
  //                            it, and the eye is looking into the mountain under Y. 'stands less than 1.2 m off it': Y is
  //                            a sheet lying proud of X with its edge open (a lava flow's margin), seen under from the side.
  //                            (`skip`: names not counted as X or as Y: the road and what is built on it, for ground under
  //                            a bridge is as it should be, and the lights baked out of props, which are not land.)
  const UP = [0, 1, 0];
  const scan = (look, gw = 160, gh = 90, near = 150, skip = /track|glowbake/) => {
    const first = {},
      bad = [],
      cats = {},
      name = (h) => chain(acc.used[h[1]]),
      note = (cat, px, py, t, R) => {
        cats[cat] = (cats[cat] || 0) + 1;
        // (where in the picture, what, how far, and the place in the world)
        if (bad.length < 600)
          bad.push([
            +px.toFixed(4),
            +py.toFixed(4),
            cat,
            +t.toFixed(1),
            +(R.o[0] + R.d[0] * t).toFixed(1),
            +(R.o[1] + R.d[1] * t).toFixed(1),
            +(R.o[2] + R.d[2] * t).toFixed(1),
          ]);
      },
      close = (R, t) => Math.hypot(R.o[0] + R.d[0] * t - look[0], R.o[2] + R.d[2] * t - look[2]) < near;
    let rays = 0,
      flagged = 0;
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        const px = (x + 0.5) / gw,
          py = (y + 0.5) / gh,
          R = rayAt(px, py),
          H = cast(R.o, R.d).filter(solid);
        rays++;
        let back = null,
          h = null;
        for (const q of H) {
          if (drawn(q)) {
            h = q;
            break;
          }
          if (!back) back = q;
        }
        let f = 0;
        if (back && close(R, back[0]) && !skip.test(name(back))) (note('through the back of ' + name(back), px, py, back[0], R), (f = 1));
        if (h) {
          const nm = name(h);
          first[nm] = (first[nm] || 0) + 1;
          if (close(R, h[0]) && !skip.test(nm)) {
            if (h[4]) (note(nm + ' from below', px, py, h[0], R), (f = 1));
            // (straight up from a hair above the place seen)
            const P = [R.o[0] + R.d[0] * h[0], R.o[1] + R.d[1] * h[0] + 0.05, R.o[2] + R.d[2] * h[0]],
              over = cast(P, UP)
                .filter(solid)
                .find((q) => !skip.test(name(q)));
            // (how far off it the thing above stands, square to itself: a flow lying 0.7 m proud of a cliff is four metres
            //  over the rock at its foot, measured straight up; a lid over a hollow is as far as it looks)
            if (over) {
              note(
                nm + ' seen under ' + name(over) + (over[0] * Math.abs(over[5]) < 1.2 ? ', which stands less than 1.2 m off it' : ', a hollow'),
                px,
                py,
                h[0],
                R,
              );
              f = 1;
            }
          }
        }
        flagged += f;
      }
    return { rays, flagged, first, cats, bad };
  };
  // EVERY surface over a place on the ground, highest first: [height, name, struck from below?] (the squares must have been
  // made round it: `build`)
  const column = (x, z) =>
    cast([x, 9000, z], [0, -1, 0])
      .filter(solid)
      .map((h) => [+(9000 - h[0]).toFixed(2), chain(acc.used[h[1]]), h[2]]);
  // WHERE TO STAND. A ring of cameras round a place P: eight bearings at each of five distances, at three heights (a
  // driver's eye, a low free camera, a high one) over the highest thing that stands there, road apart: the land as drawn,
  // a wall, a roof. So none of them is inside the rock, where everything is seen through and nothing is learned...
  const ring = (P, outs = [80, 140, 260, 500, 900], ups = [3, 25, 90]) => {
    const S = g.world.scenery,
      V = [];
    build(P[0], P[2], Math.max(...outs) + 320); // (far enough for every view of the ring: `view` keeps them)
    for (const d of outs)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.2832 + d * 0.01,
          x = P[0] + Math.cos(a) * d,
          z = P[2] + Math.sin(a) * d,
          top = column(x, z).find((c) => !/track/.test(c[1])),
          gnd = Math.max(top ? top[0] : 0, S._hAt ? S._hAt(x, z) : 0, 0);
        for (const up of ups)
          V.push({ cam: [+x.toFixed(1), +(gnd + up).toFixed(1), +z.toFixed(1)], look: P, name: `ring ${d} m out, bearing ${k * 45}, ${up} m up` });
      }
    return V;
  };
  // ...and the driver's eye on every road within `reach` metres of it (the circuit and each of its drawn routes), every
  // `every` metres of road
  const roads = (P, reach = 450, every = 20) => {
    const V = [],
      W = g.world,
      one = (t, name) => {
        if (!t || !t.pos) return;
        const st = Math.max(1, Math.round(every / (t.ds || 1)));
        for (let i = 0; i < t.count; i += st) {
          const x = t.pos[i * 3],
            y = t.pos[i * 3 + 1],
            z = t.pos[i * 3 + 2];
          if (Math.hypot(x - P[0], z - P[2]) > reach) continue;
          const n = t.nrm || t.up,
            ux = n ? n[i * 3] : 0,
            uy = n ? n[i * 3 + 1] : 1,
            uz = n ? n[i * 3 + 2] : 0;
          V.push({
            cam: [+(x + ux * 1.2).toFixed(1), +(y + uy * 1.2).toFixed(1), +(z + uz * 1.2).toFixed(1)],
            look: P,
            name: `${name} at ${Math.round(i * (t.ds || 1))} m`,
          });
        }
      };
    build(P[0], P[2], reach + 320); // (once, for every view from the roads: `view` keeps them)
    one(W.track, 'the circuit');
    for (const s of (W.trackMesh && W.trackMesh.subs) || []) one(s.track, 'route ' + (s.track.name || '?'));
    return V;
  };
  // one view, as the camera stands now: the squares are made round the look point out to the camera and a little beyond
  // (…and are kept from one view to the next when they already reach far enough round the same place: making them is
  //  most of the work, and a ring of cameras all look at one point)
  const view = (c, l, gw, gh, near, skip) => {
    const need = Math.hypot(c[0] - l[0], c[2] - l[2]) + 320;
    if (!acc || acc.cx !== l[0] || acc.cz !== l[2] || acc.reach < need) build(l[0], l[2], need);
    return { meshes: acc.used.length, triangles: acc.own.length / 2, ...scan(l, gw, gh, near, skip) };
  };
  return { ray, rayAt, stand, build, cast, scan, view, column, ring, roads, meshes, chain, how };
})();
