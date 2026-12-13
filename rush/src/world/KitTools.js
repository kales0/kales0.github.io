// What the kits (world/kits) and the code that places them (world/Extras.js) share.
import { Vector3 } from 'three';
import { TrackFrame } from '../track/Track.js';

export const TF = new TrackFrame(),
  UP = new Vector3(0, 1, 0);
export const lean = (s, geo, col, x, y, z, rx = 0, rz = 0, ry = 0, sx = 1, sy = 1, sz = 1) => s.add(geo, col, x, y, z, rx, ry, rz, sx, sy, sz);
