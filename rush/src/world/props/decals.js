// DECALS: markings laid on a model in exact places, two triangles each. (The owner: "do make it support it, stop cutting
// corners"; and, for every model from now on, "I expect decals and textures to be used to keep our models' performance good".
// The prop kit's textures are tiling grain laid on by the way a face looks: nothing in them is at a given spot on a given
// model. So lettering had been built of boxes and rings, 16,000 triangles a ship, and then, taken out, could only be
// wherever the tile happened to put it.) A decal is a flat patch a hair off the surface showing one cell of a sheet of
// figures. It is not lit: it DARKENS (or, on dark plate, lightens) what is already drawn there by a third, so a marking is
// always a shade off the plate it is on, in any light. All of a model's decals are one mesh, one draw.
//
//   figureSheet()            the sheet: the fleet's ten figures, each a spine or bars with a ring, an arc or both
//   decalMaterial()          the one material
//   decalGeo(list)           list: [{ ns: [figures], h (m), at: (k) => [x, y, z] (the foot of figure k, left end), ax, up
//                              (unit: the way the line reads, and its up; ax x up is the way the surface faces), pale? }]
import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

const CW = 48,
  CH = 64,
  N = 10,
  SW = 512;
let SHEET = null,
  MAT = null;

export function figureSheet() {
  if (SHEET) return SHEET;
  const data = new Uint8Array(SW * CH * 4);
  const seg = (x, y, ax, ay, bx, by) => {
    const px = x - ax,
      py = y - ay,
      dx = bx - ax,
      dy = by - ay,
      h = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - dx * h, py - dy * h);
  };
  for (let n = 0; n < N; n++)
    for (let j = 0; j < CH; j++)
      for (let i = 0; i < CW; i++) {
        const x = ((i + 0.5) / CW) * 0.75,
          y = 1 - (j + 0.5) / CH;
        let d = 9;
        if (n % 2) d = Math.min(d, seg(x, y, 0.3, 0.1, 0.3, 0.9));
        for (let b = 0; b < 1 + (n % 2); b++) {
          const yy = 0.3 + 0.36 * b + ((n * 13) % 5) * 0.02,
            sl = (((n * 37 + b * 11) % 7) / 7 - 0.5) * 0.24;
          d = Math.min(d, seg(x, y, 0.1, yy - sl, 0.62, yy + sl));
        }
        if (n % 3 !== 2) d = Math.min(d, Math.abs(Math.hypot(x - (n % 2 ? 0.5 : 0.3), y - (n % 3 ? 0.5 : 0.76)) - 0.16));
        if (n % 2 === 0 || n % 3 === 2) {
          const a = Math.atan2(y - 0.44, x - 0.37),
            span = Math.PI * (n % 4 === 0 ? 1 : 0.62),
            da = Math.abs(((a - n * 0.9 - span / 2 + 9 * Math.PI) % (2 * Math.PI)) - Math.PI);
          if (da < span / 2) d = Math.min(d, Math.abs(Math.hypot(x - 0.37, y - 0.44) - 0.28));
        }
        const px = 1 / CH,
          m = 1 - Math.min(1, Math.max(0, (d - 0.05) / (1.5 * px) + 0.5)),
          o = (j * SW + n * CW + i) * 4;
        data[o] = data[o + 1] = data[o + 2] = 255;
        data[o + 3] = Math.round(m * 255);
      }
  SHEET = new DataTexture(data, SW, CH, RGBAFormat, UnsignedByteType);
  SHEET.minFilter = LinearMipmapLinearFilter;
  SHEET.magFilter = LinearFilter;
  SHEET.generateMipmaps = true;
  SHEET.anisotropy = 4;
  SHEET.needsUpdate = true;
  return SHEET;
}

export function decalMaterial() {
  if (MAT) return MAT;
  MAT = new MeshBasicMaterial({
    map: figureSheet(),
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
    fog: false,
  });
  return MAT;
}

export function decalGeo(list) {
  const pos = [],
    uv = [],
    col = [];
  for (const L of list) {
    const { ns, h, at, ax, up } = L,
      c = L.pale ? 0.9 : 0.0,
      nx = ax[1] * up[2] - ax[2] * up[1],
      ny = ax[2] * up[0] - ax[0] * up[2],
      nz = ax[0] * up[1] - ax[1] * up[0],
      w = h * 0.75;
    ns.forEach((n, k) => {
      const o = at(k),
        A = [o[0] + nx * 0.02, o[1] + ny * 0.02, o[2] + nz * 0.02],
        B = [A[0] + ax[0] * w, A[1] + ax[1] * w, A[2] + ax[2] * w],
        C = [B[0] + up[0] * h, B[1] + up[1] * h, B[2] + up[2] * h],
        D = [A[0] + up[0] * h, A[1] + up[1] * h, A[2] + up[2] * h],
        u0 = ((n % N) * CW + 0.5) / SW,
        u1 = ((n % N) * CW + CW - 0.5) / SW;
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      for (let q = 0; q < 6; q++) col.push(c, c, c);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g;
}
