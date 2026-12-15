// DEAD CODE TAKEN OUT OF src/ ON 15 DECEMBER 2026 (the truth pass over comments and leftovers: issues/reports/code-c1.md).
// Nothing here is built or run. Each piece is as it stood in the source, under the file it came from and why it was dead.
// Before any was removed, its name was searched for in all of src/ and tools/ (as code, as a string, and in comments): nothing
// used it. Kept here so that nothing is lost: copy a piece back to where it came from if it is ever wanted.

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/Geo.js: `flameGeo` (a flame as a twisted lathe of glow). Called by nothing: every flame is soft fire, props/softflame.js.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * A TONGUE OF FLAME, standing on its origin: a belly low down, a waist, and a tip that leans over and curls (never a cone: the
 * owner, more than once: "no fire as cones"). `h` high, `r` across the belly, `lean` how far the tip is carried over (a part
 * of h, towards +X), `twist` radians of turn from foot to tip. Several of different heights, leans and colours, one inside
 * another, are a fire.
 */
export function flameGeo(h = 3, r = 0.6, lean = 0.18, twist = 0.9, seg = 6, light = false) {
  // (`light`: five rings and not eight, for a flame there are hundreds of)
  const pts = (
    light
      ? [
          [0.0, 0.0],
          [1.0, 0.2],
          [0.62, 0.52],
          [0.24, 0.82],
          [0.0, 1.0],
        ]
      : [
          [0.0, 0.0],
          [0.62, 0.05],
          [1.0, 0.2],
          [0.92, 0.36],
          [0.6, 0.55],
          [0.42, 0.7],
          [0.2, 0.86],
          [0.0, 1.0],
        ]
  ).map(([x, y]) => new Vector2(Math.max(0.0001, x * r), y * h));
  const g = new LatheGeometry(pts, seg),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h,
      a = twist * t,
      x = p.getX(i),
      z = p.getZ(i),
      c = Math.cos(a),
      sn = Math.sin(a);
    p.setXYZ(i, x * c - z * sn + lean * h * t * t, p.getY(i), x * sn + z * c + lean * h * 0.35 * t * t * t);
  }

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/ShowTools.js: `SHEET_VERT` (the avalanche roof's first vertex shader). Used by nothing since shows/avalanche.js got its own, `AV_VERT`, 14 December.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const SHEET_VERT = `attribute vec3 aP; uniform float uT, uS0, uS1; varying vec2 vUv; varying vec3 vP; varying float vD;
void main() { float ts = uT - abs(aP.x - uS0) / 150.0; vP = vec3(smoothstep(0.0, 0.5, ts) * (1.0 - smoothstep(11.0, 15.0, ts)) * (1.0 - smoothstep(uS1 - 560.0, uS1 - 260.0, aP.x)), aP.y, aP.z); vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/ShowTools.js: `VEIL_VERT`, `VEIL_FRAG` (the whiteout's two shells of blowing snow round the camera). Drawn by nothing since 15 December: each left a hard ring on the road.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// The whiteout's body: two shells of blowing snow that travel with the camera, nine and eighteen metres out. They are
// drawn from the inside and tested against depth, so the car's own nose is in front of them and everything further off is
// behind them; the pattern on them is fixed in the world and driven by the wind, so it streams past and does not ride
// along on the screen. Fog alone thins out close to the eye; this is what makes it something you are inside.
export const VEIL_VERT = `varying vec3 vW; varying float vUp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUp = normalize(position).y; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const VEIL_FRAG = `precision highp float; uniform sampler2D uNoise; uniform float uTime, uA; uniform vec3 uWind; varying vec3 vW; varying float vUp;
void main() {
  vec3 q = vW - uWind * uTime;
  float n = texture2D(uNoise, q.xz * 0.019 + q.y * 0.013).r * 0.62 + texture2D(uNoise, q.zy * 0.051 + q.x * 0.029 + 0.37).r * 0.38;
  // thinner looking up than looking along the road, so the avalanche can be made out through it
  float a = uA * (0.55 + 0.45 * smoothstep(0.25, 0.7, n)) * mix(1.0, 0.35, smoothstep(0.15, 0.7, vUp));
  gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * a, a);
}`;

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/Shows.js: two rows of `FLAMES` for the prop `bridgehead`, a prototype deleted on 12 December (no such prop is defined: the rows were skipped).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
  ['bridgehead', [15, 20.8, 10], 1.7],
  ['bridgehead', [-15, 20.8, 10], 1.7],

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/scenery/Frostbite.js: `_chuteWalls` (round 13's bands, lamps and number boards on the chute's walls). Called by nothing since the owner rejected all three, 14 December.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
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
      // (NO LAMPS IN THE WALLS. There was a lit strip in an iron housing every 20 m each side (round 13). The owner, 14 December:
      //  "the added lights too are bad, the point was the avalance reduces visiblity". Removed: the chute is lit by what comes
      //  down it and by its seams, nothing else.)
      if (spent()) yield;
      // (NO NUMBER BOARDS. There was a board every 250 m on both walls counting down the metres left to the jump in lit
      //  seven-segment figures. The owner, 14 December: "why would I want countdowns in that part of the road and no where else,
      //  they are dumb". Removed.)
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

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/scenery/Frostbite.js: the four places that filled `this.snowHoles` ([x, y, z, radius] where something stands up through the avalanche's roof). Read by nothing: the roof put back on 14 December does not part.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
    (this.snowHoles = this.snowHoles || []).push([x, y, z, 6.5]); // (its trestle stands up through the avalanche's roof: shows/avalanche.js parts round it)
        for (const sd of [-1, 1]) (this.snowHoles = this.snowHoles || []).push([fr.p.x + X.x * 25.7 * k * sd, y0, fr.p.z + X.z * 25.7 * k * sd, 3.4 * k]);
        for (const sd of [-1, 1]) (this.snowHoles = this.snowHoles || []).push([f.p.x + X.x * 15.6 * sd, f.p.y, f.p.z + X.z * 15.6 * sd, 2.4]);
              (this.snowHoles = this.snowHoles || []).push([f.p.x + X.x * 15.7 * sd, f.p.y, f.p.z + X.z * 15.7 * sd, 8.5]);

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/scenery/Wake.js: the props `coleye`, `colspot`, `colknob`, `colfluke` (the Colossus as placed props). Placed by nothing: the animal is one model, world/Colossus.js.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
  // the Colossus's own: an eye (looking along +Z), a flank light, a knuckle of spine, and the flukes (hinged at the origin, lying back along −Z)
  def('coleye', (s, g) => {
    s.ball(1, 0, 0, -0.6, LEVI.dark, 3.4, 2.6, 1.2, 9);
    g.ball(1, 0, 0, 0.2, [0.5, 2.6, 3.0], 2.3, 1.7, 0.6, 9);
    s.ball(1, 0, 0, 0.75, 0x06090f, 0.8, 1.5, 0.3, 7);
  });
  def(
    'colspot',
    (s, g) => {
      g.ball(1, 0, 0, 0, LEVI.glow, 1.3, 0.8, 0.3, 6);
      g.ball(0.5, 0, -2.4, 0, LEVI.glow2, 1, 1, 0.4, 5);
    },
    { glowAnim: 'throb' },
  );
  def(
    'colknob',
    (s) => {
      s.add(new ConeGeometry(2.4, 5.4, 5), LEVI.dark, 0, 2.2, 0, 0, 0, 0, 1, 1, 1.5);
      s.ball(2.6, 0, 0, 0, LEVI.hide, 1, 0.6, 1.5, 6, LEVI.dark);
    },
    { cast: true },
  );
  def('colfluke', (s) => {
    s.add(new Geo().cyl(2.4, 5, 30, 0, 0, 0, LEVI.hide, 8).build(), [1, 1, 1], 0, 0, 2, -Math.PI / 2, 0, 0);
    for (const k of [-1, 1]) {
      s.ball(1, k * 15, 0, -30, LEVI.hide, 16, 1.6, 9, 9, LEVI.dark);
      s.add(new ConeGeometry(5, 16, 4), LEVI.dark, k * 30, 0, -35, 0, 0, k * 1.35, 1, 1, 0.25);
    }
  });

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/props/canopy.js: `palmFrond` (round 17's palm frond as geometry). Called by nothing: the fronds are `cardStrip` cards.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * A PALM FROND OF LEAFLETS (r17 W3): the frond's rib on the old frond's curve (out from `o` along `dir`, length L, rising by
 * `rise` and hanging by `droop`), and `n` leaflets each side, each one narrow blade from the rib out to a point, angled toward
 * the tip and hanging more the further out it is: one triangle a leaflet a face, the gaps between them open, so the frond's
 * edge is feathered and the sky shows through it. Both faces (never seen through from below), lit as a soft mass (the normals
 * half way to straight up, so a frond does not go black edge-on to the sun). Colour per vertex: `cRoot` at the rib, `cTip` at
 * the leaflet's point, each leaflet a shade of its own. `fold` (0..1): the leaflets folded down against each other (a dead
 * frond hanging under the crown). 4n triangles.
 */
export function palmFrond(s, o, dir, L, W, rise, droop, n, cRoot, cTip, { fold = 0, seed = 0, tipLen = 1, out = 1, foot = 0.8 } = {}) {
  const pos = [],
    nor = [],
    col = [],
    A = rgb(cRoot),
    B = rgb(cTip),
    at = (t) => [o[0] + dir[0] * L * t * out, o[1] + L * (rise * Math.sin(t * 2.4) - droop * t * t), o[2] + dir[2] * L * t * out],
    side = [-dir[2], 0, dir[0]];
  const push = (p, nn, c) => {
    pos.push(p[0], p[1], p[2]);
    nor.push(nn[0], nn[1], nn[2]);
    col.push(c[0], c[1], c[2]);
  };
  for (let i = 0; i < n; i++) {
    const t0 = 0.08 + (0.9 * i) / n,
      t1 = t0 + (0.9 / n) * foot, // (the leaflet's foot covers `foot` of its share of the rib: a gap at the rib too)
      tm = (t0 + t1) / 2,
      P0 = at(t0),
      P1 = at(t1),
      Pm = at(tm),
      T = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]],
      tl = Math.hypot(T[0], T[1], T[2]) || 1,
      len = W * Math.sin(Math.min(1, tm * 1.15) * 2.9) * tipLen + 0.12, // (longest at the middle, short at root and tip)
      hang = 0.25 + tm * 0.9 + fold * 1.6;
    for (const sd of [-1, 1]) {
      const k = 0.88 + 0.24 * Math.abs(Math.sin(i * 12.9898 + sd * 4.1 + seed * 7.3)),
        fw = 0.62 * (1 - fold * 0.7), // (out to the side; folded: close to the rib)
        dx = (T[0] / tl) * 0.55 + side[0] * sd * fw,
        dz = (T[2] / tl) * 0.55 + side[2] * sd * fw,
        dy = (T[1] / tl) * 0.55 - hang * 0.5,
        dl = Math.hypot(dx, dy, dz),
        tip = [Pm[0] + (dx / dl) * len, Pm[1] + (dy / dl) * len, Pm[2] + (dz / dl) * len],
        // the face's normal, half way to up
        ux = P1[0] - P0[0],
        uy = P1[1] - P0[1],
        uz = P1[2] - P0[2],
        vx = tip[0] - P0[0],
        vy = tip[1] - P0[1],
        vz = tip[2] - P0[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const nl = Math.hypot(nx, ny, nz) || 1,
        N = [nx / nl, ny / nl + 1.2, nz / nl],
        ml = Math.hypot(N[0], N[1], N[2]),
        Nn = [N[0] / ml, N[1] / ml, N[2] / ml],
        cr = [A[0] * k, A[1] * k, A[2] * k],
        ct = [B[0] * k, B[1] * k, B[2] * k];
      // both faces: one wound each way
      push(P0, Nn, cr);
      push(tip, Nn, ct);
      push(P1, Nn, cr);
      push(P0, Nn, cr);
      push(P1, Nn, cr);
      push(tip, Nn, ct);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  s.surf('foliage');
  s.add(g, [1, 1, 1]);
  s.surf(null);
}

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/world/props/softflame.js: `hasFlames`. Called by nothing.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const hasFlames = (prop) => SPOTS.has(prop) || PENDING.some((e) => e.prop === prop);

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/core/Settings.js: `scale` and `maxPixels` in each level of QUALITY. Read by nothing since 14 December (the picture's size is the player's).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
  low:    scale: 0.75, maxPixels: 1280 * 720,
  medium: scale: 0.9,  maxPixels: 1920 * 1080,
  high:   scale: 1.0,  maxPixels: 2560 * 1440,
  ultra:  scale: 1.0,  maxPixels: 3840 * 2160,

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// src/render/Graphics.js `_dynamicRes`: a test that could never be true (Game._frame caps the frame time at 0.1 s; the tools pass 1/60 or 0).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
    if (dt > 0.25) return;
