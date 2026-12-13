// A SWEEP WITH ITS OWN COLOURS, shared by the props in this folder (ribpair.js, hoodoo.js): rings of points round a path, joined
// face to face and closed at both ends, every face looking outward, each point coloured by a function of where it is.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

/**
 * A SWEEP with its own colours: rings of `seg` points round a path, joined and capped at both ends, faces outward.
 * pts: [[x,y,z]…]; sec(i, a) → [radius along N, radius along B] for ring i at angle a (lets a section be oval, grooved, waisted);
 * up: a vector the ring's N axis is kept square to the path towards; col(i, a, p, n) → [r,g,b].
 */
export function sweep(pts, seg, sec, up, col) {
  const P = [],
    C = [],
    I = [],
    n = pts.length,
    T = new Vector3(),
    N = new Vector3(),
    B = new Vector3(),
    U = new Vector3(...up);
  const ring = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)];
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    B.crossVectors(T, U).normalize();
    N.crossVectors(B, T).normalize();
    const r = [];
    for (let k = 0; k < seg; k++) {
      const ang = (k / seg) * Math.PI * 2,
        [rn, rb] = sec(i, ang),
        c = Math.cos(ang),
        s = Math.sin(ang),
        x = pts[i][0] + N.x * c * rn + B.x * s * rb,
        y = pts[i][1] + N.y * c * rn + B.y * s * rb,
        z = pts[i][2] + N.z * c * rn + B.z * s * rb;
      r.push([x, y, z, N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s, ang]);
    }
    ring.push(r);
  }
  // (each ring's points written once; caps get their own centre point)
  for (let i = 0; i < n; i++)
    for (let k = 0; k < seg; k++) {
      const q = ring[i][k];
      P.push(q[0], q[1], q[2]);
      C.push(...col(i, q[6], q, [q[3], q[4], q[5]]));
    }
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k,
        b = i * seg + ((k + 1) % seg),
        c = (i + 1) * seg + k,
        d = (i + 1) * seg + ((k + 1) % seg);
      I.push(a, c, b, b, c, d);
    }
  for (const [i, flip] of [
    [0, true],
    [n - 1, false],
  ]) {
    const m = P.length / 3;
    let cx = 0,
      cy = 0,
      cz = 0;
    for (const q of ring[i]) ((cx += q[0]), (cy += q[1]), (cz += q[2]));
    P.push(cx / seg, cy / seg, cz / seg);
    C.push(...col(i, 0, [cx / seg, cy / seg, cz / seg], [0, 1, 0]));
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k,
        b = i * seg + ((k + 1) % seg);
      if (flip) I.push(m, a, b);
      else I.push(m, b, a);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('color', new Float32BufferAttribute(C, 3));
  g.setIndex(I);
  // (which way round the rings were wound decides which way the faces look: test one side face against the way out)
  const p = g.attributes.position.array,
    i0 = I[0] * 3,
    i1 = I[1] * 3,
    i2 = I[2] * 3,
    ux = p[i1] - p[i0],
    uy = p[i1 + 1] - p[i0 + 1],
    uz = p[i1 + 2] - p[i0 + 2],
    vx = p[i2] - p[i0],
    vy = p[i2 + 1] - p[i0 + 1],
    vz = p[i2 + 2] - p[i0 + 2],
    nx = uy * vz - uz * vy,
    ny = uz * vx - ux * vz,
    nz = ux * vy - uy * vx,
    q0 = ring[0][0];
  if (nx * q0[3] + ny * q0[4] + nz * q0[5] < 0) for (let t = 0; t < I.length; t += 3) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
