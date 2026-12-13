// Where one mark is, seen from another: node tools/marks.mjs <id> <from> <to>  → metres forward / right / up in the first mark's own frame, and the change of heading
import { TRACKS } from '../src/track/tracks.js';
import { Track, TrackFrame } from '../src/track/Track.js';
const [, , id, a, b] = process.argv,
  t = new Track(TRACKS[id].layout.build()),
  A = new TrackFrame(),
  B = new TrackFrame();
if (!a) {
  console.log(
    Object.entries(t.marks)
      .map(([k, u]) => `${k}@${(u * t.ds).toFixed(0)}`)
      .join('  '),
  );
  process.exit(0);
}
t.frameAt(t.marks[a], A);
t.frameAt(t.marks[b], B);
const d = [B.px - A.px, B.py - A.py, B.pz - A.pz],
  dot = (x, y, z) => d[0] * x + d[1] * y + d[2] * z;
console.log(
  `${a} → ${b}: forward ${dot(A.tx, A.ty, A.tz).toFixed(1)}  right ${dot(A.rx, A.ry, A.rz).toFixed(1)}  up ${dot(A.nx, A.ny, A.nz).toFixed(1)}  (world up ${d[1].toFixed(1)});  heading turns ${(Math.atan2(A.tx * B.tz - A.tz * B.tx, A.tx * B.tx + A.tz * B.tz) * -57.2958).toFixed(1)}°, pitch ${(Math.asin(A.ty) * 57.2958).toFixed(1)}° → ${(Math.asin(B.ty) * 57.2958).toFixed(1)}°, by the circuit ${((t.marks[b] - t.marks[a]) * t.ds).toFixed(0)} m`,
);
