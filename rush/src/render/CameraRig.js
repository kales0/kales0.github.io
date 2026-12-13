// Driver's-eye camera (plus hood and chase views). All the "feel" lives here: FOV that
// breathes with speed, a head that leans into g-forces and glances into corners, layered
// shake, landing compression, boost kick.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { clamp, damp, lerp, saturate } from '../core/math.js';
import { TUNE } from '../physics/tuning.js';

const VIEWS = {
  cockpit: { pos: [0, 1.06, 0.3], first: true },
  hood: { pos: [0, 0.92, -0.95], first: false, hideCar: true },
  chase: { pos: [0, 2.35, 7.4], first: false },
};
export const VIEW_ORDER = ['cockpit', 'chase', 'hood'];

// cheap smooth noise for shake
function n1(t) {
  return Math.sin(t * 1.0) * 0.5 + Math.sin(t * 2.31 + 1.7) * 0.3 + Math.sin(t * 4.77 + 0.3) * 0.2;
}

export class CameraRig {
  constructor(gfx, settings) {
    this.gfx = gfx;
    this.settings = settings;
    this.view = settings.get('camera');
    if (!VIEWS[this.view]) this.view = 'cockpit';
    this.f = new Vector3(0, 0, -1);
    this.u = new Vector3(0, 1, 0);
    this.r = new Vector3(1, 0, 0);
    this.pos = new Vector3();
    this._m = new Matrix4();
    this._q = new Quaternion();
    this._q2 = new Quaternion();
    this._tf = new Vector3();
    this._tu = new Vector3();
    this._v = new Vector3();
    this._neg = new Vector3();
    this.fov = 74;
    this.shakeT = 0;
    this.landing = 0;
    this.landingVel = 0; // vertical spring (m)
    this.kick = 0; // boost pull-back
    this.roll = 0;
    this.lookYaw = 0;
    this.sway = 0;
    this.trauma = 0; // decaying impact shake
    this.chasePos = new Vector3();
    this.chaseInit = false;
    this.lookBack = 0;
  }

  nextView() {
    const i = VIEW_ORDER.indexOf(this.view);
    this.view = VIEW_ORDER[(i + 1) % VIEW_ORDER.length];
    this.settings.set('camera', this.view);
    this.chaseInit = false;
    return this.view;
  }
  get firstPerson() {
    return VIEWS[this.view].first;
  }
  get hideCar() {
    return !!VIEWS[this.view].hideCar;
  }

  addTrauma(x) {
    this.trauma = Math.min(1, this.trauma + x);
  }
  land(impact) {
    this.landingVel -= Math.min(3.2, impact * 0.075);
    this.addTrauma(Math.min(0.7, impact * 0.022));
  }

  /**
   * @param car render-interpolated car pose { p, f, u } (Vector3s) and physics body for dynamics
   */
  update(dt, pose, body, lookBack) {
    const cam = this.gfx.camera,
      V = VIEWS[this.view];
    const shakeUser = this.settings.get('shake');
    const sp = Math.abs(body.speed),
      spN = saturate(sp / TUNE.boostSpeed);
    const boost = body.boosting || body.launching ? 1 : 0;

    // orientation follows the car with a touch of lag so the horizon rolls, not snaps
    const k = this.view === 'chase' ? 7 : 26;
    this.f.lerp(pose.f, Math.min(1, k * dt)).normalize();
    this.u.lerp(pose.u, Math.min(1, k * dt));
    this.u.addScaledVector(this.f, -this.u.dot(this.f)).normalize();
    this.r.crossVectors(this.f, this.u);

    // springs
    const acc = -this.landing * 190 - this.landingVel * 17;
    this.landingVel += acc * dt;
    this.landing += this.landingVel * dt;
    this.kick = damp(this.kick, boost, boost ? 9 : 2.5, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.roll = damp(this.roll, clamp(-body.gLat * 0.0016, -0.075, 0.075) + body.steer * -0.012, 6, dt);
    this.lookYaw = damp(this.lookYaw, clamp(body.yawRate * 0.085, -0.16, 0.16), 5, dt);
    this.sway = damp(this.sway, clamp(-body.gLat * 0.0011, -0.05, 0.05), 5, dt);
    this.lookBack = damp(this.lookBack, lookBack ? 1 : 0, 14, dt);

    // shake: road buzz that scales with speed, boost rattle, impact trauma
    this.shakeT += dt * (22 + spN * 46);
    const t = this.shakeT;
    const buzz = (body.grounded ? spN * spN * 0.0042 : 0.0006) + this.kick * 0.006;
    const tr = this.trauma * this.trauma;
    const amp = (buzz + tr * 0.05) * shakeUser;
    const sx = n1(t * 1.13) * amp,
      sy = n1(t * 0.97 + 5.0) * amp,
      sr = n1(t * 0.71 + 9.0) * amp * 0.55;

    const o = V.pos;
    if (this.view === 'chase') {
      // spring-arm: target sits behind/above along the smoothed basis
      const dist = o[2] + this.kick * 1.1 + spN * 1.2;
      // (looking behind: the same arm swung round to the front of the car, looking back over it. It cuts there and back: it does not sweep through the car)
      const lb = lookBack ? 1 : 0;
      this._v
        .copy(pose.p)
        .addScaledVector(this.u, o[1])
        .addScaledVector(this.f, lb ? dist : -dist);
      if (!this.chaseInit || lb !== this._lb) {
        this.chasePos.copy(this._v);
        this.chaseInit = true;
        this._lb = lb;
      }
      this.chasePos.lerp(this._v, Math.min(1, 16 * dt));
      this.pos.copy(this.chasePos);
      this._tf
        .copy(pose.p)
        .addScaledVector(pose.u, 1.2)
        .addScaledVector(pose.f, lb ? -6 : 6)
        .sub(this.pos)
        .normalize();
    } else {
      this.pos
        .copy(pose.p)
        .addScaledVector(pose.r, o[0] + this.sway)
        .addScaledVector(pose.u, o[1] + this.landing * 0.12 + sy)
        .addScaledVector(pose.f, -o[2] - this.kick * 0.045);
      this.pos.addScaledVector(pose.r, sx);
      // look into the corner, glance over the shoulder on demand
      const yaw = this.lookYaw + this.lookBack * Math.PI;
      this._tf.copy(this.f).multiplyScalar(Math.cos(yaw)).addScaledVector(this.r, Math.sin(yaw));
      this._tf.addScaledVector(this.u, this.landing * 0.035 + sy * 0.8).normalize();
    }
    if (this.cine) {
      // Score screens: the car takes itself round and the camera is a film crew. Three set-ups, changed every seven seconds:
      // a slow orbit low and close, a long lens ahead and to one side that lets the car come past, a high three-quarter follow.
      const t = (this.cineT = (this.cineT || 0) + dt),
        n = Math.floor(t / 7),
        shot = n % 3,
        q = (t % 7) / 7,
        side = n % 2 ? 1 : -1;
      if (shot === 0) {
        const a = t * 0.32;
        this._v
          .copy(pose.p)
          .addScaledVector(this.f, Math.cos(a) * 11)
          .addScaledVector(this.r, Math.sin(a) * 11)
          .addScaledVector(this.u, 2.2 + Math.sin(t * 0.21) * 0.8);
      } else if (shot === 1)
        this._v
          .copy(pose.p)
          .addScaledVector(this.f, 26 - q * 34)
          .addScaledVector(this.r, side * (7 + q * 3))
          .addScaledVector(this.u, 1.4 + q * 1.2);
      else
        this._v
          .copy(pose.p)
          .addScaledVector(this.f, -15)
          .addScaledVector(this.r, side * 9)
          .addScaledVector(this.u, 8.5);
      if (this.cineShot !== n) {
        this.cineShot = n;
        this.chasePos.copy(this._v);
      }
      this.chasePos.lerp(this._v, Math.min(1, 9 * dt));
      this.pos.copy(this.chasePos);
      this._tf.copy(pose.p).addScaledVector(pose.u, 0.8).sub(this.pos).normalize();
    }
    // build orientation from forward + rolled up
    this._tu.copy(this.u).addScaledVector(this.r, this.roll + sr);
    this._v.crossVectors(this._tf, this._tu).normalize(); // right
    this._tu.crossVectors(this._v, this._tf).normalize(); // true up
    this._neg.copy(this._tf).negate();
    this._m.makeBasis(this._v, this._tu, this._neg);
    cam.quaternion.setFromRotationMatrix(this._m);
    cam.position.copy(this.pos);

    // FOV: widens with speed, punches on boost
    const base = this.cine ? 48 : this.settings.get('fov') + (this.view === 'chase' ? -8 : 0);
    const target = base + spN * spN * 20 + this.kick * 9 + (body.grounded ? 0 : 3);
    this.fov = damp(this.fov, target, 5, dt);
    this.gfx.setFov(this.fov, lerp(base - 4, this.fov, 0.45));
  }
}
