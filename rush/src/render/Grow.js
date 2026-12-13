// LISTS OF NUMBERS THAT GROW, WITHOUT THE GARBAGE. A builder that does `positions.push(x, y, z)` a million times on a plain array
// leaves the collector a great deal to do: the array is moved every time it outgrows itself, and until it is finished it is copied
// by every minor collection that comes along (half of all the memory that outlived one, while circuits were being prepared, was
// the road's own vertex lists). These hold the same numbers in the kind of array they are going to end up in anyway, which the
// collector never has to move, and hand over exactly what `new Float32Array(list)` or `setIndex(list)` would have made.
import { Uint16BufferAttribute, Uint32BufferAttribute } from 'three';

/** Floats, three at a time (a position, a normal, a colour). `length` is how many numbers are in it. */
export class Floats {
  constructor(room = 6144) {
    this.a = new Float32Array(room);
    this.length = 0;
  }
  push(x, y, z) {
    let a = this.a;
    const i = this.length;
    if (i + 3 > a.length) {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      a = this.a = b;
    }
    a[i] = x;
    a[i + 1] = y;
    a[i + 2] = z;
    this.length = i + 3;
  }
  /** Two at a time (a texture coordinate). */
  push2(x, y) {
    let a = this.a;
    const i = this.length;
    if (i + 2 > a.length) {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      a = this.a = b;
    }
    a[i] = x;
    a[i + 1] = y;
    this.length = i + 2;
  }
  /** One. */
  push1(x) {
    let a = this.a;
    const i = this.length;
    if (i + 1 > a.length) {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      a = this.a = b;
    }
    a[i] = x;
    this.length = i + 1;
  }
  /** The numbers, in an array of exactly their own length. */
  done() {
    return this.a.slice(0, this.length);
  }
}
/** Triangle corners, six at a time (two triangles). */
export class Corners {
  constructor(room = 6144) {
    this.a = new Uint32Array(room);
    this.length = 0;
    this.max = 0;
  }
  push(a0, a1, a2, a3, a4, a5) {
    let a = this.a;
    const i = this.length;
    if (i + 6 > a.length) {
      const b = new Uint32Array(a.length * 2);
      b.set(a);
      a = this.a = b;
    }
    a[i] = a0;
    a[i + 1] = a1;
    a[i + 2] = a2;
    a[i + 3] = a3;
    a[i + 4] = a4;
    a[i + 5] = a5;
    this.length = i + 6;
    const m = Math.max(a0, a1, a2, a3, a4, a5);
    if (m > this.max) this.max = m;
  }
  /** What `geometry.setIndex(plain array)` makes of them: 16-bit if every corner fits, 32-bit if not. */
  index() {
    return new (this.max >= 65535 ? Uint32BufferAttribute : Uint16BufferAttribute)(this.a.subarray(0, this.length), 1);
  }
}
