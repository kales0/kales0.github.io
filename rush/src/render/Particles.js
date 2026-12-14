// Lightweight effects: speed streaks that whip past the cockpit, and a pooled point
// system for sparks, landing dust and finish-line confetti. Fixed pools, zero allocation.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Points,
  ShaderMaterial,
} from 'three';
import { makeRng, saturate } from '../core/math.js';
import { PX } from '../core/Px.js';

export class SpeedStreaks {
  constructor(count = 90) {
    this.count = count;
    const geo = new BoxGeometry(0.045, 0.045, 1);
    this.mat = new MeshBasicMaterial({
      color: new Color(0.9, 0.8, 0.7),
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.mesh = new InstancedMesh(geo, this.mat, count);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    const rng = makeRng(5);
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.z = new Float32Array(count);
    this.len = new Float32Array(count);
    for (let i = 0; i < count; i++) this._spawn(i, rng, true);
    this.rng = rng;
    this._m = new Matrix4();
  }
  _spawn(i, rng, anywhere) {
    // a tube around the car, hollow in the middle so the road ahead stays clean
    const ang = rng() * Math.PI * 2,
      rad = 3.2 + rng() * 9;
    this.x[i] = Math.cos(ang) * rad;
    this.y[i] = Math.abs(Math.sin(ang)) * rad * 0.7 + 0.25;
    this.z[i] = anywhere ? -rng() * 95 : -95 - rng() * 15;
    this.len[i] = 0.6 + rng() * 1.4;
  }
  update(dt, pose, speed, boost) {
    const amt = saturate((speed - 70) / 45) * 0.16 + boost * 0.14;
    this.mat.opacity += (amt - this.mat.opacity) * Math.min(1, dt * 5);
    this.mesh.visible = this.mat.opacity > 0.01;
    if (!this.mesh.visible) return;
    const m = this._m,
      e = m.elements,
      p = pose.p,
      r = pose.r,
      u = pose.u,
      f = pose.f;
    const adv = speed * dt * 1.15,
      stretch = 2 + speed * 0.09 + boost * 6;
    for (let i = 0; i < this.count; i++) {
      this.z[i] += adv;
      if (this.z[i] > 8) this._spawn(i, this.rng, false);
      const x = this.x[i],
        y = this.y[i],
        z = this.z[i],
        l = this.len[i] * stretch;
      e[0] = r.x;
      e[1] = r.y;
      e[2] = r.z;
      e[4] = u.x;
      e[5] = u.y;
      e[6] = u.z;
      e[8] = -f.x * l;
      e[9] = -f.y * l;
      e[10] = -f.z * l;
      e[12] = p.x + r.x * x + u.x * y - f.x * z;
      e[13] = p.y + r.y * x + u.y * y - f.y * z;
      e[14] = p.z + r.z * x + u.z * y - f.z * z;
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const P_VERT = /* glsl */ `
uniform float uPxK;
attribute vec4 color;
attribute float size;
varying vec4 vColor;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (420.0 / max(0.5, -mv.z)) * uPxK;
  gl_Position = projectionMatrix * mv;
}
`;
const P_FRAG = /* glsl */ `
precision highp float;
varying vec4 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.15, length(c)) * vColor.a;
  gl_FragColor = vec4(vColor.rgb * a, a);
}
`;

export class Sparks {
  constructor(max = 700) {
    this.max = max;
    this.next = 0;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(this.col, 4).setUsage(DynamicDrawUsage));
    g.setAttribute('size', new BufferAttribute(this.size, 1).setUsage(DynamicDrawUsage));
    this.mat = new ShaderMaterial({
      uniforms: { uPxK: PX },
      vertexShader: P_VERT,
      fragmentShader: P_FRAG,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.points = new Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 21;
    this.alive = 0;
  }
  /** Emit n particles at (x,y,z) with base velocity v* and random spread. */
  burst(n, x, y, z, vx, vy, vz, spread, r, g, b, life = 0.6, size = 0.12, gravity = 26, drag = 0.5) {
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.max;
      const o = i * 3;
      this.pos[o] = x;
      this.pos[o + 1] = y;
      this.pos[o + 2] = z;
      this.vel[o] = vx + (Math.random() - 0.5) * spread;
      this.vel[o + 1] = vy + (Math.random() - 0.5) * spread;
      this.vel[o + 2] = vz + (Math.random() - 0.5) * spread;
      const c = i * 4,
        h = 0.7 + Math.random() * 0.6;
      this.col[c] = r * h;
      this.col[c + 1] = g * h;
      this.col[c + 2] = b * h;
      this.col[c + 3] = 1;
      this.size[i] = size * (0.6 + Math.random() * 0.8);
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.8);
      this.grav[i] = gravity;
      this.drag[i] = drag;
    }
    this.alive = Math.max(this.alive, life * 1.5);
  }
  update(dt) {
    if (this.alive <= 0) {
      this.points.visible = false;
      return;
    }
    this.alive -= dt;
    this.points.visible = true;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) {
        this.col[i * 4 + 3] = 0;
        continue;
      }
      this.life[i] -= dt;
      const o = i * 3,
        d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[o] *= d;
      this.vel[o + 1] = this.vel[o + 1] * d - this.grav[i] * dt;
      this.vel[o + 2] *= d;
      this.pos[o] += this.vel[o] * dt;
      this.pos[o + 1] += this.vel[o + 1] * dt;
      this.pos[o + 2] += this.vel[o + 2] * dt;
      this.col[i * 4 + 3] = Math.max(0, this.life[i] / this.maxLife[i]);
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
  }
}
