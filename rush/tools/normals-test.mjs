// world/NormalsSteps.js against three's own computeVertexNormals: every bit of every normal, on shapes made to be awkward
// (corners shared by many triangles, a triangle that names a corner twice, slivers, no index at all, normals already there).
//   node tools/normals-test.mjs
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, TorusKnotGeometry } from 'three';
import { normalsSteps, nonIndexedSteps } from '../src/world/NormalsSteps.js';
let seed = 7;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const cases = [];
{
  const n = 4000,
    pos = new Float32Array(n * 3),
    idx = [];
  for (let i = 0; i < n * 3; i++) pos[i] = (rnd() - 0.5) * (i % 7 ? 300 : 0.001);
  for (let i = 0; i < 30000; i++) {
    const a = (rnd() * n) | 0;
    idx.push(a, i % 50 ? (rnd() * n) | 0 : a, (rnd() * n) | 0);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(idx);
  cases.push(['random soup with an index, repeated corners', g]);
  const h = new BufferGeometry();
  h.setAttribute('position', new BufferAttribute(pos.slice(0, 3999 * 3), 3));
  cases.push(['no index', h]);
  const k = g.clone();
  k.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3).fill(3), 3));
  cases.push(['normals already there', k]);
}
cases.push(['icosahedron, detail 5', new IcosahedronGeometry(40, 5)], ['torus knot', new TorusKnotGeometry(10, 3, 300, 40)]);
let bad = 0;
for (const [name, g] of cases) {
  const a = g.clone(),
    b = g.clone();
  a.computeVertexNormals();
  for (const _ of normalsSteps(b)) void _;
  const A = new Uint32Array(a.attributes.normal.array.buffer),
    B = new Uint32Array(b.attributes.normal.array.buffer);
  let diff = A.length === B.length ? 0 : 1;
  for (let i = 0; i < A.length && !diff; i++) if (A[i] !== B[i]) diff = i + 1;
  if (diff) bad++;
  console.log(`${name}: ${diff ? 'DIFFERENT at value ' + (diff - 1) : 'identical'} (${A.length} values)`);
}
// and nonIndexedSteps against three's toNonIndexed
for (const [name, g] of cases) {
  if (!g.index) continue;
  const a = g.toNonIndexed();
  const it = nonIndexedSteps(g);
  let r;
  do r = it.next();
  while (!r.done);
  const b = r.value;
  let diff = Object.keys(a.attributes).join() === Object.keys(b.attributes).join() && b.index === null ? '' : 'attributes';
  for (const k in a.attributes) {
    const A = new Uint8Array(a.attributes[k].array.buffer),
      B = new Uint8Array(b.attributes[k].array.buffer);
    if (A.length !== B.length || a.attributes[k].itemSize !== b.attributes[k].itemSize) diff = k;
    for (let i = 0; i < A.length && !diff; i++) if (A[i] !== B[i]) diff = k;
  }
  if (diff) bad++;
  console.log(`un-indexed, ${name}: ${diff ? 'DIFFERENT (' + diff + ')' : 'identical'}`);
}
console.log(bad ? 'FAILED' : 'ok');
