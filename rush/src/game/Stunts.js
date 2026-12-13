// Stunt detection and scoring. Rewards feed the boost meter, so showing off is also
// the fastest way round.
import { DISPLAY_SPEED_SCALE } from '../physics/tuning.js';
import { wrap } from '../core/math.js';

const FEATURE_AWARDS = {
  loop: [700, 'LOOP'],
  corkscrew: [900, 'CORKSCREW'],
  ceiling: [800, 'UPSIDE DOWN'],
  wall: [600, 'WALL RIDE'],
  spiral: [700, 'SPIRAL'],
  ladder: [600, 'VERTICAL'],
  plunge: [400, 'FREEFALL'],
  halfpipe: [500, 'BOBSLED'],
  hairpin: [300, 'HAIRPIN'],
  snake: [400, 'SLALOM'],
  rollers: [500, 'ROLLERCOASTER'],
  switch: [250, 'GRAVITY FLIP'],
  pipe: [400, 'PIPELINE'],
  cave: [400, 'SPELUNKER'],
  ice: [350, 'ICE DANCER'],
  orbit: [900, 'KEELHAULED'],
  deck: [200, 'ALL ABOARD'],
};

export class Stunts {
  constructor(track) {
    this.track = track;
    this.reset();
  }
  reset() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.feed = [];
    this.active = null;
    this.activeValid = false;
    this.phiAccum = 0;
    this.phiPrev = 0;
    this.maxPhi = 0;
    this.rolls = 0;
    this.driftTime = 0;
    this.padChain = 0;
    this.padChainTimer = 0;
    this.topSpeedTier = 0;
    this.best = { air: 0, speed: 0, combo: 1 };
    this.count = 0;
  }

  /** Award points; returns the boost to add. */
  award(title, points, detail = '', tier = 1) {
    const pts = Math.round(points * this.combo);
    this.score += pts;
    this.count++;
    this.feed.push({ title, detail, points: pts, combo: this.combo, tier });
    this.best.combo = Math.max(this.best.combo, this.combo);
    this.combo = Math.min(9, this.combo + 1);
    this.comboTimer = 5.5;
    return Math.min(0.35, points / 4200);
  }

  /** @returns boost gained this step */
  step(dt, car, lapU) {
    let gain = 0;
    const t = this.track,
      n = t.count;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (car.evRespawn) {
      this.active = null;
      this.combo = 1;
      this.comboTimer = 0;
      this.driftTime = 0;
      return 0;
    }

    // landings
    if (car.evLand > 0 && car.evLandAir > 0.7) {
      const air = car.evLandAir;
      this.best.air = Math.max(this.best.air, air);
      const f = t.featureAt(wrap(car.u, n) - 30) || t.featureAt(wrap(car.u, n));
      const jumpName = f && f.type === 'jump' ? f.name.toUpperCase() : null;
      if (air > 3.2) gain += this.award(jumpName || 'COLOSSAL AIR', 1600, `${air.toFixed(1)} s hang time`, 3);
      else if (air > 1.5) gain += this.award(jumpName || 'BIG AIR', 800, `${air.toFixed(1)} s hang time`, 2);
      else gain += this.award('AIR', 250, `${air.toFixed(1)} s`);
      const sp = Math.hypot(car.vx, car.vy, car.vz) || 1;
      const align = (car.vx * car.fx + car.vy * car.fy + car.vz * car.fz) / sp;
      if (air > 1.2 && align > 0.992 && Math.abs(car.a) < 6) gain += this.award('PERFECT LANDING', 400, '', 2);
    }

    // set pieces: ride one from end to end without a reset
    const u = wrap(car.u, n);
    const f = t.featureAt(u);
    if (f !== this.active) {
      const prev = this.active;
      if (prev && this.activeValid && prev.type !== 'jump' && u > prev.u1 - 2) {
        const [pts, label] = FEATURE_AWARDS[prev.type] || [300, prev.type.toUpperCase()];
        if (prev.type === 'pipe') {
          if (this.rolls > 0) gain += this.award(this.rolls > 1 ? `BARREL ROLL ×${this.rolls}` : 'BARREL ROLL', 900 * this.rolls, prev.name, 3);
          else if (this.maxPhi > 2.5) gain += this.award('CEILING RIDER', 800, prev.name, 2);
          else gain += this.award(label, pts, prev.name);
        } else gain += this.award(prev.name.toUpperCase(), pts, label, pts >= 700 ? 2 : 1);
      }
      this.active = f;
      this.activeValid = !!f && car.grounded;
      this.phiAccum = 0;
      this.phiPrev = car.phi;
      this.maxPhi = 0;
      this.rolls = 0;
    }
    if (f && f.type === 'pipe') {
      let d = car.phi - this.phiPrev;
      if (d > Math.PI) d -= 2 * Math.PI;
      else if (d < -Math.PI) d += 2 * Math.PI;
      this.phiAccum += d;
      this.phiPrev = car.phi;
      this.maxPhi = Math.max(this.maxPhi, Math.abs(car.phi));
      const r = Math.floor(Math.abs(this.phiAccum) / (2 * Math.PI) + 0.08);
      if (r > this.rolls) this.rolls = r;
    }

    // drifting
    if (car.drifting) this.driftTime += dt;
    else if (this.driftTime > 0) {
      if (this.driftTime > 0.9)
        gain += this.award(
          this.driftTime > 2.5 ? 'MEGA DRIFT' : 'DRIFT',
          150 + this.driftTime * 220,
          `${this.driftTime.toFixed(1)} s sideways`,
          this.driftTime > 2.5 ? 2 : 1,
        );
      this.driftTime = 0;
    }

    // pad chains
    if (this.padChainTimer > 0) {
      this.padChainTimer -= dt;
      if (this.padChainTimer <= 0) {
        if (this.padChain >= 3) gain += this.award(`PAD CHAIN ×${this.padChain}`, 200 * this.padChain, '', 2);
        this.padChain = 0;
      }
    }
    if (car.evPad) {
      this.padChain++;
      this.padChainTimer = 2.6;
      gain += 0.04;
    }

    // speed milestones
    const kmh = Math.abs(car.speed) * DISPLAY_SPEED_SCALE;
    this.best.speed = Math.max(this.best.speed, kmh);
    const tier = kmh >= 520 ? 3 : kmh >= 450 ? 2 : kmh >= 400 ? 1 : 0;
    if (tier > this.topSpeedTier) {
      this.topSpeedTier = tier;
      gain += this.award(['', '400 CLUB', 'WARP 450', 'LUDICROUS 520'][tier], 300 * tier, '', tier);
    }
    void lapU;
    return gain;
  }
}
