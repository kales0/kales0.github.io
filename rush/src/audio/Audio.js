// All sound is synthesised at runtime with WebAudio: engine, wind, tyres, boost, one-shot
// effects and an adaptive soundtrack. No samples to download, and every layer can react
// to the car continuously.
import { clamp, saturate, makeRng } from '../core/math.js';
import { TUNE } from '../physics/tuning.js';
import { renderLava } from './LavaSounds.js';
import { streamFor } from '../core/Determinism.js';
const rnd = streamFor('audio'); // (its own random stream in deterministic mode; Math.random otherwise)

const GEARS = [0, 24, 42, 60, 78, 97, 140];

export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.ready = false;
    this.gear = 1;
    this.rpm = 0.2;
    this._shift = 0;
    this.music = null;
    settings.onChange(() => this.applyVolumes());
  }

  /** Must be called from a user gesture. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = (this.ctx = new AC({ latencyHint: 'balanced' }));
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      this.limiter = comp;
      this.master = ctx.createGain();
      this.master.connect(comp);
      comp.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.musicBus.connect(this.master);
      // shared noise
      const len = ctx.sampleRate * 2,
        buf = ctx.createBuffer(1, len, ctx.sampleRate),
        d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
      this.noise = buf;
      // reverb impulse: decaying stereo noise
      const rl = Math.floor(ctx.sampleRate * 2.4),
        ir = ctx.createBuffer(2, rl, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const x = ir.getChannelData(c);
        for (let i = 0; i < rl; i++) x[i] = (rnd() * 2 - 1) * Math.pow(1 - i / rl, 2.6);
      }
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = ir;
      const rg = ctx.createGain();
      rg.gain.value = 0.5;
      this.reverb.connect(rg);
      rg.connect(this.master);
      // everything that belongs to the race (the car, the wind, what it hits and passes) goes through these two, so it can be
      // faded right out on the score screens while the menus' own sounds and the fanfare stay
      // OUTSIDE A RACE NOTHING OF THE RACE CAN SOUND, BY CONSTRUCTION (the owner, of a burst of the car's own loops at full
      // volume on the title's key press, in Firefox, which he tests in: "no sounds should even be trying to play or buffer, and
      // certainly if we have it set to only play music on the menu it should be hard impossible for other sounds to occur by
      // design in the code at that stage"). Everything of the race leaves through `raceBus` and `raceVerb`, and those two are
      // JOINED TO NOTHING until a race is on (`world`): no setting of any volume can make a thing heard that is not wired to
      // the speakers. The car's loops exist only while a race is on (made at its start, stopped and taken apart at its end), and a sound of the race asked for outside one
      // is refused before a node of it exists. The menu has the music and its own clicks (`ui`), and nothing else.
      // (What that burst was: the loops were made with the sound engine, at the title, their volumes set to 0 and then held
      //  at 0 by `setTargetAtTime` every frame. In Firefox a `setTargetAtTime` that is a parameter's FIRST event set out from
      //  the node's built-in 1, not from the 0 assigned: every loop at full, dying away at its own rate. `quiet()` below makes
      //  a volume that is 0 by construction and whose first event says so.)
      this.raceBus = this.quiet();
      this.raceVerb = this.quiet();
      this.worldBus = ctx.createGain();
      this.worldBus.connect(this.raceBus);
      this.worldVerb = ctx.createGain();
      this.worldVerb.connect(this.raceVerb);
      // THE LAVA'S OWN BUS (the owner: "you sure lava explosions are making sounds? not sure I hear them"; measured, the nearest
      // of them was level with the engine and the music and most of it under 100 Hz, and one 300 m off was 16 dB under them).
      // Everything the lava does is driven into a soft clip here: one eruption comes out dense and loud, twenty at once
      // come out as loud as one and no louder, and the limiter after it pulls the engine down under the big ones.
      {
        const drive = ctx.createGain(),
          clip = ctx.createWaveShaper(),
          out = ctx.createGain(),
          n = 1024,
          curve = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1)) * 2 - 1;
          curve[i] = Math.tanh(1.6 * x) / Math.tanh(1.6);
        }
        clip.curve = curve;
        clip.oversample = '2x';
        drive.gain.value = 1;
        out.gain.value = 0.78; // (the owner: "lava explosion audio could be reduced slightly": two decibels)
        drive.connect(clip);
        clip.connect(out);
        out.connect(this.raceBus);
        this.lavaBus = drive;
        this.lavaTap = (node) => out.connect(node); // (tools/lava-level.mjs listens here)
      }
      // start at the saved volumes, not at full and gliding down
      {
        const s = this.settings;
        this.master.gain.value = this.muted ? 0 : s.get('master');
        this.sfxBus.gain.value = s.get('sfx');
        this.musicBus.gain.value = s.get('music') * 0.85;
      }
      this.music = new Music(this);
      this.applyVolumes();
      this.ready = true;
    } catch {
      this.ctx = null;
    }
  }

  /** A volume that is at nothing: made at 0 (not made at 1 and set), and its first event says 0, so nothing glides from 1. */
  quiet() {
    const g = new GainNode(this.ctx, { gain: 0 });
    g.gain.setValueAtTime(0, 0);
    return g;
  }
  /**
   * A RACE IS ON, OR IS NOT (Game.js says which, every frame). Only while one is are the race's two outputs joined to
   * anything; the car's loops are made when one starts, let out half a second after, and stopped and taken apart when it ends.
   */
  world(on) {
    if (!this.ready) return;
    on = !!on;
    this._worldOn = on;
    const ctx = this.ctx,
      t = ctx.currentTime;
    if (!on) {
      if (this._worldWired) {
        this._worldWired = false;
        this.raceBus.disconnect();
        this.raceVerb.disconnect();
        for (const g of [this.raceBus.gain, this.raceVerb.gain]) {
          g.cancelScheduledValues(0);
          g.setValueAtTime(0, t);
        }
      }
      this._dropLoops();
      return;
    }
    if (!this.engGain) {
      this._buildLoops();
      this._loopsT = t;
    }
    if (!this._worldWired && ctx.state === 'running' && t >= this._loopsT + 0.5) {
      this._worldWired = true;
      this.raceBus.connect(this.sfxBus);
      this.raceVerb.connect(this.reverb);
      for (const g of [this.raceBus.gain, this.raceVerb.gain]) {
        g.cancelScheduledValues(0);
        g.setValueAtTime(0, t);
        g.linearRampToValueAtTime(1, t + 0.2);
      }
    }
  }

  /** While a race is on the music sits a little further forward. */
  raceMix(on) {
    if (!!this._race === !!on) return;
    this._race = !!on;
    this._mixSlow = true;
    this.applyVolumes();
  }
  /** After the flag the music takes over and the car fades into the background; `false` restores the race mix. */
  finishMix(on) {
    if (!!this._finish === !!on) return;
    this._finish = !!on;
    this._mixSlow = true;
    this.applyVolumes();
  }

  /** Everything off, or back on (M): the engine, the world, the music. The volume settings are not touched. */
  setMuted(on) {
    this.muted = !!on;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.settings.get('master'), this.ctx.currentTime, 0.03);
    return this.muted;
  }
  /**
   * How far the ear is from the car (metres; 0 when it is in it). The car, its wind, its tyres and what it hits are heard from
   * the driver's seat, and with the free camera up the driver's seat is not where anybody is: they fall away with distance,
   * to nothing by a couple of hundred metres.
   */
  heardFrom(d) {
    const k = d > 0 ? 1 / (1 + (d / 28) * (d / 28)) : 1;
    if (this._gap !== undefined && Math.abs(k - this._gap) < 0.004) return;
    this._gap = k;
    if (this.ctx && this.worldBus && !this._finish) {
      const t = this.ctx.currentTime;
      this.worldBus.gain.setTargetAtTime(k, t, 0.12);
      this.worldVerb.gain.setTargetAtTime(k, t, 0.12);
    }
  }
  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings,
      t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : s.get('master'), t, 0.05);
    const fin = this._finish ? 1 : 0,
      tc = this._mixSlow ? 0.7 : 0.05;
    this.sfxBus.gain.setTargetAtTime(s.get('sfx'), t, 0.05);
    // once the flag has fallen the car and everything round it die away to nothing over a few seconds, and the music comes
    // up to fill the room: on the score screens there is the music and the menus' own sounds, and nothing else
    if (this.worldBus) {
      const wt = fin ? 1.4 : 0.25,
        k = fin ? 0 : this._gap === undefined ? 1 : this._gap;
      this.worldBus.gain.setTargetAtTime(k, t, wt);
      this.worldVerb.gain.setTargetAtTime(k, t, wt);
    }
    this.musicBus.gain.setTargetAtTime(s.get('music') * 0.85 * (fin ? 1.75 : this._race ? 1.22 : 1), t, fin ? 1.4 : tc);
    this._mixSlow = false;
  }

  _noiseSrc() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.start(0, rnd() * 1.5);
    this._loopSrc.push(s);
    return s;
  }

  _buildLoops() {
    const ctx = this.ctx;
    this._loopSrc = []; // (everything started here, to be stopped when the race is over: `_dropLoops`)
    // ── engine: stacked saws + sub through a driven low-pass ──
    const eg = (this.engGain = this.quiet());
    const filt = (this.engFilter = ctx.createBiquadFilter());
    filt.type = 'lowpass';
    filt.frequency.value = 600;
    filt.Q.value = 2.5;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) {
      const x = i / 256 - 1;
      curve[i] = Math.tanh(x * 2.6);
    }
    shaper.curve = curve;
    this.engOsc = [];
    for (const [type, mul, det, g] of [
      ['sawtooth', 1, 0, 0.5],
      ['sawtooth', 2.01, 7, 0.28],
      ['square', 0.5, -5, 0.4],
      ['sawtooth', 3.02, 0, 0.12],
    ]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og);
      og.connect(shaper);
      o.start();
      this._loopSrc.push(o);
      this.engOsc.push({ o, mul });
    }
    shaper.connect(filt);
    filt.connect(eg);
    eg.connect(this.worldBus);
    // ── wind ──
    const wn = this._noiseSrc();
    const wf = (this.windFilter = ctx.createBiquadFilter());
    wf.type = 'bandpass';
    wf.frequency.value = 500;
    wf.Q.value = 0.6;
    const wg = (this.windGain = this.quiet());
    wn.connect(wf);
    wf.connect(wg);
    wg.connect(this.worldBus);
    // ── water: the car going through a river. Its own sound, only while the wheels are in one (the wind is the same everywhere,
    // and by itself was being taken for water: on a river circuit it sounded no different on the paved parts) ──
    {
      const n1 = this._noiseSrc(),
        f1 = (this.waterFilter = ctx.createBiquadFilter());
      f1.type = 'bandpass';
      f1.frequency.value = 900;
      f1.Q.value = 0.45;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 260;
      const g1 = (this.waterGain = this.quiet());
      n1.connect(f1);
      f1.connect(hp);
      hp.connect(g1);
      g1.connect(this.worldBus);
    }
    // ── tyres ──
    const tn = this._noiseSrc();
    const tf = (this.skidFilter = ctx.createBiquadFilter());
    tf.type = 'bandpass';
    tf.frequency.value = 1700;
    tf.Q.value = 5;
    const tg = (this.skidGain = this.quiet());
    tn.connect(tf);
    tf.connect(tg);
    tg.connect(this.worldBus);
    // ── boost roar + whine ──
    const bn = this._noiseSrc();
    const bf = (this.boostFilter = ctx.createBiquadFilter());
    bf.type = 'bandpass';
    bf.frequency.value = 900;
    bf.Q.value = 0.9;
    const bg = (this.boostGain = this.quiet());
    bn.connect(bf);
    bf.connect(bg);
    bg.connect(this.worldBus);
    bg.connect(this.worldVerb);
    const wh = (this.whine = ctx.createOscillator());
    wh.type = 'triangle';
    wh.frequency.value = 900;
    const whg = (this.whineGain = this.quiet());
    wh.connect(whg);
    whg.connect(this.worldBus);
    wh.start();
    this._loopSrc.push(wh);
    // ── rival engine (nearest car) ──
    const ro = (this.rivalOsc = ctx.createOscillator());
    ro.type = 'sawtooth';
    ro.frequency.value = 110;
    const rf = ctx.createBiquadFilter();
    rf.type = 'lowpass';
    rf.frequency.value = 900;
    const rgn = (this.rivalGain = this.quiet());
    const rp = (this.rivalPan = ctx.createStereoPanner());
    ro.connect(rf);
    rf.connect(rgn);
    rgn.connect(rp);
    rp.connect(this.worldBus);
    ro.start();
    this._loopSrc.push(ro);
    this._loopOut = [eg, wg, this.waterGain, tg, bg, whg, rp];
  }
  /** The race is over: the car's loops are stopped and taken apart. Outside a race they do not exist. */
  _dropLoops() {
    if (!this.engGain) return;
    for (const s of this._loopSrc) {
      try {
        s.stop();
      } catch {}
      s.disconnect();
    }
    for (const n of this._loopOut) n.disconnect();
    this._loopSrc = this._loopOut = this.engOsc = null;
    this.engGain = this.engFilter = this.windGain = this.windFilter = this.waterGain = this.waterFilter = null;
    this.skidGain = this.skidFilter = this.boostGain = this.boostFilter = this.whine = this.whineGain = null;
    this.rivalOsc = this.rivalGain = this.rivalPan = null;
  }

  /** Continuous sounds; call once per frame. */
  update(dt, car, active, nearRival) {
    if (!this.ready) return;
    if (!this.engGain) {
      if (this.music) this.music.update(dt); // (no race yet: there is the music, and no car to sound)
      return;
    }
    const ctx = this.ctx,
      t = ctx.currentTime,
      k = 0.04;
    const v = Math.abs(car.speed);
    // gearbox
    let g = this.gear;
    if (g < 6 && v > GEARS[g] * 0.97) {
      g++;
      this._shift = 0.12;
    } else if (g > 1 && v < GEARS[g - 1] * 0.82) g--;
    this.gear = g;
    const lo = GEARS[g - 1],
      hi = GEARS[g];
    let rpm = 0.34 + 0.66 * saturate((v - lo * 0.75) / (hi - lo * 0.75));
    if (!car.grounded) rpm = Math.min(1, rpm + 0.15);
    this.rpm += (rpm - this.rpm) * Math.min(1, dt * 12);
    if (this._shift > 0) this._shift -= dt;
    const load = car.boosting ? 1 : car.throttle > 0 ? 0.75 : 0.25;
    const f = 46 + this.rpm * 150 + (car.boosting ? 14 : 0);
    for (const e of this.engOsc) e.o.frequency.setTargetAtTime(f * e.mul, t, 0.03);
    this.engFilter.frequency.setTargetAtTime(350 + this.rpm * 2200 * (0.45 + load * 0.55), t, k);
    const eg = active ? (0.08 + load * 0.125) * (this._shift > 0 ? 0.35 : 1) : 0;
    this.engGain.gain.setTargetAtTime(this._duckT && t < this._duckT ? eg * 0.28 : eg, t, this._duckT && t < this._duckT + 0.6 ? 0.18 : 0.03); // (the engine steps back while something that should be heard is sounding: a ship's horn)
    // wind
    const sp = saturate(v / TUNE.boostSpeed);
    const wet = active && car.wet ? 1 : 0;
    this.windGain.gain.setTargetAtTime(active ? sp * sp * (wet ? 0.2 : 0.34) : 0, t, 0.08);
    if (this.waterGain) {
      this.waterGain.gain.setTargetAtTime(wet ? 0.04 + sp * 0.22 + sp * sp * 0.24 : 0, t, wet ? 0.1 : 0.2);
      this.waterFilter.frequency.setTargetAtTime(700 + sp * 1500, t, 0.1);
    }
    this.windFilter.frequency.setTargetAtTime(300 + sp * 1700, t, 0.08);
    // tyres
    const slip = car.grounded ? saturate((Math.abs(car.slip) - 2.5) / 14) + (car.drifting ? 0.35 : 0) : 0;
    this.skidGain.gain.setTargetAtTime(active ? Math.min(0.22, slip * 0.22) : 0, t, 0.05);
    this.skidFilter.frequency.setTargetAtTime(1300 + slip * 900 + Math.sin(t * 31) * 80, t, 0.05);
    // boost
    const b = active && (car.boosting || car.launching) ? 1 : 0;
    this.boostGain.gain.setTargetAtTime(b * 0.3, t, b ? 0.04 : 0.2);
    this.boostFilter.frequency.setTargetAtTime(700 + sp * 1600, t, 0.1);
    this.whineGain.gain.setTargetAtTime(b * 0.035, t, 0.1);
    this.whine.frequency.setTargetAtTime(1100 + sp * 1900, t, 0.15);
    // rival
    if (nearRival && active) {
      const vol = saturate(1 - nearRival.dist / 70);
      this.rivalGain.gain.setTargetAtTime(vol * vol * 0.12, t, 0.05);
      this.rivalPan.pan.setTargetAtTime(clamp(nearRival.side, -1, 1), t, 0.05);
      // doppler-ish: closing cars sound higher
      this.rivalOsc.frequency.setTargetAtTime((70 + nearRival.v * 1.5) * (1 + clamp(nearRival.closing, -30, 30) * 0.004), t, 0.05);
    } else this.rivalGain.gain.setTargetAtTime(0, t, 0.1);
    if (this.music) this.music.update(dt);
  }

  // ── one-shots ──────────────────────────────────────────────────────────
  _env(node, t, a, d, peak) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _tone(freq, endFreq, dur, peak, type = 'sine', pan = 0, verb = 0, when = 0) {
    if (!this.ready || !(this._worldOn || this._ui)) return; // (outside a race: the menu's own clicks, and nothing else)
    const ctx = this.ctx,
      t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    const g = ctx.createGain();
    this._env(g, t, 0.006, dur, peak);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.connect(g);
    g.connect(p);
    p.connect(this._ui ? this.sfxBus : this._direct ? this.raceBus : this.worldBus);
    if (verb) {
      const vg = ctx.createGain();
      vg.gain.value = verb;
      p.connect(vg);
      vg.connect(this._ui ? this.reverb : this._direct ? this.raceVerb : this.worldVerb);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  _noise(f0, f1, dur, peak, q = 1, pan0 = 0, pan1 = 0, verb = 0, type = 'bandpass', when = 0) {
    if (!this.ready || !(this._worldOn || this._ui)) return;
    const ctx = this.ctx,
      t = ctx.currentTime + when;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain();
    this._env(g, t, Math.min(0.03, dur * 0.3), dur, peak);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan0, t);
    p.pan.linearRampToValueAtTime(pan1, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(p);
    p.connect(this._ui ? this.sfxBus : this._direct ? this.raceBus : this.worldBus);
    if (verb) {
      const vg = ctx.createGain();
      vg.gain.value = verb;
      p.connect(vg);
      vg.connect(this._ui ? this.reverb : this._direct ? this.raceVerb : this.worldVerb);
    }
    s.start(t, rnd());
    s.stop(t + dur + 0.1);
  }

  whoosh(side = 0, intensity = 1) {
    this._noise(500, 2600, 0.22, 0.14 * intensity, 1.2, side * 0.9, -side * 0.9);
  }
  pad() {
    this._tone(320, 1500, 0.28, 0.16, 'sawtooth', 0, 0.3);
    this._noise(800, 5000, 0.35, 0.16, 0.8, 0, 0, 0.3);
  }
  turbo(level) {
    this._tone(240 + level * 80, 1200 + level * 300, 0.3, 0.14, 'square', 0, 0.2);
    this._noise(600, 4000, 0.4, 0.14);
  }
  boostStart() {
    this._tone(90, 40, 0.5, 0.4, 'sine', 0, 0.3);
    this._noise(300, 3500, 0.5, 0.22, 0.7, 0, 0, 0.4);
  }
  land(impact) {
    const a = clamp(impact / 30, 0.25, 1);
    this._tone(95, 32, 0.35, 0.5 * a, 'sine');
    this._noise(900, 120, 0.3, 0.3 * a, 0.7, 0, 0, 0.2, 'lowpass');
  }
  wall(strength, side) {
    const a = clamp(strength / 14, 0.2, 1);
    this._noise(2400, 500, 0.22, 0.32 * a, 1.5, side, side, 0.15);
    this._tone(520, 260, 0.16, 0.12 * a, 'square', side);
  }
  bump(strength, side) {
    this._tone(140, 60, 0.18, 0.4 * strength, 'triangle', side);
    this._noise(1800, 300, 0.18, 0.25 * strength, 1, side, side);
  }
  count(final) {
    this._tone(final ? 880 : 440, final ? 880 : 440, final ? 0.7 : 0.18, 0.22, 'square', 0, 0.35);
    if (final) this._tone(1320, 1320, 0.7, 0.1, 'sine', 0, 0.4);
  }
  cannon() {
    this._tone(70, 24, 1.3, 0.7, 'sine', 0, 0.6);
    this._noise(200, 60, 1.1, 0.5, 0.6, 0, 0, 0.7, 'lowpass');
    this._noise(1200, 6000, 0.9, 0.2, 0.7, 0, 0, 0.5);
  }
  /** A big gun somewhere near: `vol` 0..1 by distance. */
  boom(vol) {
    const t = this.ctx ? this.ctx.currentTime : 0;
    if (!this.ctx || !this._worldOn || t - (this._boomT || 0) < 0.12) return;
    this._boomT = t;
    this._tone(64, 22, 1.1, 0.55 * vol, 'sine', 0, 0.5);
    this._noise(170, 50, 1.0, 0.42 * vol, 0.6, 0, 0, 0.6, 'lowpass');
    this._noise(1400, 300, 0.25, 0.12 * vol, 0.8, 0, 0, 0.3);
  }
  /**
   * ONE OF THE LAVA'S SOUNDS (audio/LavaSounds.js makes them: `kind` 0 something going up, 1 something coming down).
   * `vol` 0..1 by its size and distance, `pan` where it is, `size` how big (the bigger, the slower it is played: deeper and
   * longer), `d` metres away (the further, the more of its top the air has taken, and the more of it is the canyon's echo).
   *
   * HOW MANY AT ONCE, AND WHICH (the owner: "maybe a limit for amount of explosions playing at once but it needs to be
   * based on distance .. since I am moving fast, I worry a limit would make all approaching things happening silent"; and
   * of the first answer to that, which faded the faintest out to make room: "I don't want sounds to abruptly cut off").
   * Every sound that starts plays to its end. Up to twelve of each kind are let in freely. Past twelve, a new one is
   * weighed against the faintest sounding (a sound is worth its volume times how much of it is left to play): louder,
   * which is to say nearer, and it is played as well; fainter, and it is left out, being the one that would not have
   * been heard. So what is near is always heard, nothing arriving is shut out by what is being left behind, and nothing
   * is cut. (Forty at the very most; the most measured on a lap is twenty-four of both kinds together.)
   */
  _lavaPlay(kind, vol, pan, size, d) {
    if (!this.ready || !this._worldOn || this._finish || vol < 0.03) return false;
    this.warmLava();
    const takes = kind ? this._lava.impact : this._lava.erupt;
    if (!takes.length) return false;
    const ctx = this.ctx,
      t = ctx.currentTime,
      all = this._lavaLive || (this._lavaLive = [[], []]),
      L = all[kind];
    let loud = 0,
      least = Infinity;
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i];
      if (o.end <= t) {
        L.splice(i, 1);
        continue;
      }
      const worth = o.v * Math.max(0.1, (o.end - t) / (o.end - o.t0));
      loud += worth;
      if (worth < least) least = worth;
    }
    const v = Math.min(1, vol);
    // (nothing that has started is ever stopped: past twelve a new one must be louder than the faintest sounding to be
    //  played at all, and it is played beside the others, not in place of one; forty is the most there can be)
    if ((L.length >= 12 && least >= v) || L.length >= 40) return false;
    // (no two alike: another take, another speed; and a near one is itself whatever else is going on, only the far ones
    //  give way to a crowd)
    let take = Math.floor(rnd() * takes.length);
    if (take === this._lavaLast && takes.length > 1) take = (take + 1) % takes.length;
    this._lavaLast = take;
    const buf = takes[take],
      rate = (0.86 + rnd() * 0.3) / Math.pow(Math.max(0.35, size), kind ? 0.38 : 0.3),
      src = ctx.createBufferSource(),
      lp = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner(),
      gain = ((kind ? 0.7 : 1) * v) / (1 + (loud * (1 - v)) / 3);
    src.buffer = buf;
    src.playbackRate.value = rate;
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    lp.frequency.value = Math.max(450, 17000 * Math.exp(-d / 85));
    g.gain.value = gain;
    p.pan.value = pan;
    src.connect(lp);
    lp.connect(g);
    g.connect(p);
    p.connect(this.lavaBus);
    const vg = ctx.createGain();
    vg.gain.value = Math.min(0.7, 0.22 + d / 450);
    p.connect(vg);
    vg.connect(this.raceVerb);
    src.start(t);
    L.push({ v, t0: t, end: t + buf.duration / rate });
    return true;
  }
  /** Makes the lava's sounds if they are not made (Game.js calls this at the first burst anywhere on the map, heard or not). */
  warmLava() {
    if (this.ready && this._worldOn && !this._lava) this._lava = renderLava(this.ctx);
  }
  /** LAVA ERUPTING: the boom of the crust going, the fwoosh of the fountain and the fire in it. */
  eruption(vol, pan = 0, size = 1, d = 0) {
    return this._lavaPlay(0, vol, pan, size, d);
  }
  /** LAVA COMING BACK DOWN INTO LAVA: it explodes, deep, and throws thick stuff about. */
  lavaSplash(vol, pan = 0, size = 1, d = 0) {
    return this._lavaPlay(1, vol, pan, size, d);
  }
  /**
   * THE CINDERBACK'S ROAR (the owner, of the first, which was six falling tones: "way too weak I need a deep guttural balrog, a
   * demonic roar that digs into the bones"). Five and a quarter seconds, built as a throat is (it was three and a half, and
   * higher: the numbers here are as it sounds now, after SLOWER AND DEEPER in the code below):
   *   a VOICE: five oscillators, octaves and a fifth apart and a little out of tune, scooping up from 27 Hz to 44 and
   *     falling to 18;
   *   the RATTLE in it: the whole voice chopped fifteen to twenty-five times a second, as vocal fry is, which is what makes
   *     a roar a growl;
   *   a THROAT: four moving formants (it opens its mouth and shuts it), and the chest under them unfiltered;
   *   driven until it TEARS (a waveshaper), which is also what puts it within reach of small speakers;
   *   BREATH: noise through the same rattle; a THUMP as it starts; and the canyon giving it back twice.
   */
  roar(vol) {
    const ctx = this.ctx,
      t0 = ctx ? ctx.currentTime : 0;
    if (!this.ready || !this._worldOn || this._finish || t0 - (this._roarT || 0) < 1.2) return;
    this._roarT = t0;
    const v = Math.min(1, vol),
      // (SLOWER AND DEEPER: the owner, "could you slow down the turtle roar and make it a bit more .. deeper?". Half as long
      //  again (`SL`), every event in it that much later; its voice and its rattle three quarters of the pitch they were
      //  (`DP`), its throat lower by a fifth of its pitch (the 0.8 on each formant).)
      SL = 1.5,
      DP = 0.74,
      D = 3.5 * SL,
      t = t0 + 0.02,
      stop = t + D + 0.2,
      G = (x) => {
        const g = ctx.createGain();
        g.gain.value = x;
        return g;
      };
    if (!this._roarCurve) {
      const c = new Float32Array(2048);
      for (let i = 0; i < 2048; i++) {
        const x = i / 1023.5 - 1;
        c[i] = Math.tanh(x * 4.2) * 0.9 + Math.sin(x * 9.4) * 0.06; // (hard, and not quite symmetrical: even harmonics as well as odd)
      }
      this._roarCurve = c;
    }
    const out = G(1),
      env = G(0.0001),
      drive = ctx.createWaveShaper(),
      fry = G(0.5),
      lfo = ctx.createOscillator(),
      lfoG = G(0.5),
      pre = G(1.6);
    drive.curve = this._roarCurve;
    drive.oversample = '2x';
    // the rattle
    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(20 * DP, t);
    lfo.frequency.linearRampToValueAtTime(34 * DP, t + 0.8 * SL);
    lfo.frequency.linearRampToValueAtTime(26 * DP, t + 2 * SL);
    lfo.frequency.linearRampToValueAtTime(15 * DP, t + D);
    lfo.connect(lfoG);
    lfoG.connect(fry.gain);
    lfo.start(t);
    lfo.stop(stop);
    // the voice
    for (const [m, type, lv] of [
      [1, 'sawtooth', 0.5],
      [1.013, 'sawtooth', 0.42],
      [0.5, 'square', 0.5],
      [1.498, 'sawtooth', 0.2],
      [2.02, 'square', 0.12],
    ]) {
      const o = ctx.createOscillator(),
        og = G(lv);
      o.type = type;
      o.frequency.setValueAtTime(36 * DP * m, t);
      o.frequency.exponentialRampToValueAtTime(60 * DP * m, t + 0.4 * SL);
      o.frequency.exponentialRampToValueAtTime(47 * DP * m, t + 1.7 * SL);
      o.frequency.exponentialRampToValueAtTime(25 * DP * m, t + D);
      o.connect(og);
      og.connect(fry);
      o.start(t);
      o.stop(stop);
    }
    // the throat
    for (const [f0, f1, f2, q, lv] of [
      [210, 330, 180, 3, 1.3],
      [520, 820, 430, 4, 1],
      [1150, 1700, 900, 5, 0.55],
      [2400, 3000, 1900, 4, 0.22],
    ]) {
      const f = ctx.createBiquadFilter(),
        fg = G(lv);
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(f0 * 0.8, t);
      f.frequency.exponentialRampToValueAtTime(f1 * 0.8, t + 0.7 * SL);
      f.frequency.exponentialRampToValueAtTime(f2 * 0.8, t + D);
      fry.connect(f);
      f.connect(fg);
      fg.connect(pre);
    }
    {
      const chest = ctx.createBiquadFilter(),
        cg = G(1.5);
      chest.type = 'lowpass';
      chest.frequency.value = 120;
      fry.connect(chest);
      chest.connect(cg);
      cg.connect(pre);
    }
    // its breath: noise, through the rattle too
    for (const [f0, f1, type, q, lv] of [
      [700, 1500, 'bandpass', 0.8, 0.5],
      [260, 90, 'lowpass', 0.7, 0.6],
      [3200, 5200, 'bandpass', 1.2, 0.1],
    ]) {
      const n = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        ng = G(lv);
      n.buffer = this.noise;
      n.loop = true;
      f.type = type;
      f.Q.value = q;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(f1, t + D * 0.6);
      n.connect(f);
      f.connect(ng);
      ng.connect(fry);
      n.start(t, rnd());
      n.stop(stop);
    }
    pre.connect(drive);
    drive.connect(env);
    // it comes on in a quarter of a second, swells, holds, and dies away over the last two and a quarter seconds
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.75 * v, t + 0.16 * SL);
    env.gain.linearRampToValueAtTime(0.95 * v, t + 0.9 * SL);
    env.gain.linearRampToValueAtTime(0.8 * v, t + 2 * SL);
    env.gain.exponentialRampToValueAtTime(0.0001, t + D);
    env.connect(out);
    out.connect(this.raceBus);
    // the canyon gives it back
    for (const [dl, lv] of [
      [0.41, 0.34],
      [0.87, 0.17],
    ]) {
      const d = ctx.createDelay(1),
        lp = ctx.createBiquadFilter(),
        dg = G(lv);
      d.delayTime.value = dl;
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      env.connect(d);
      d.connect(lp);
      lp.connect(dg);
      dg.connect(this.raceBus);
    }
    {
      const vg = G(0.5);
      env.connect(vg);
      vg.connect(this.raceVerb);
    }
    // and what is felt: the blow as it starts, and the floor under all of it
    const was = this._direct;
    this._direct = true;
    this._tone(58, 21, 0.9, 0.9 * v, 'sine', 0, 0.3);
    this._tone(31, 22, 3, 0.55 * v, 'sine', 0, 0.2);
    this._noise(180, 45, 1.2, 0.5 * v, 0.6, 0, 0, 0.5, 'lowpass');
    this._direct = was;
  }
  /** A main-battery gun going off right beside the car: the one you feel. Kept to ten a second so a ripple stays a ripple. */
  broadside(vol) {
    if (this._finish) return; // (the scores are up: only the music plays. The guns go out on their own bus, which the fade does not reach, so they are told here)
    const t = this.ctx ? this.ctx.currentTime : 0;
    if (!this.ready || !this._worldOn || t - (this._bsT || 0) < 0.09) return;
    this._bsT = t;
    // A naval gun, built to be heard on laptop speakers as well as felt on a subwoofer (the first version was nearly all below
    // 60 Hz, which most speakers do not make at all). It goes out on the effects bus, dry and loud, not through the world's.
    const was = this._direct;
    this._direct = true;
    const v = Math.min(1, vol),
      pan = (rnd() - 0.5) * 0.7;
    this._noise(5200, 900, 0.09, 0.8 * v, 0.4, pan, pan, 0.25); // the crack: the shot itself
    this._noise(1800, 260, 0.24, 0.75 * v, 0.5, pan, pan, 0.35); // and the bark behind it
    this._tone(190, 58, 0.34, 0.8 * v, 'triangle', pan, 0.3); // the punch: 190 Hz falling to 60
    this._tone(120, 42, 0.62, 0.7 * v, 'sine', pan, 0.2);
    this._tone(62, 24, 1.3, 0.7 * v, 'sine', 0, 0.3); // the weight under it
    this._noise(700, 120, 1.5, 0.42 * v, 0.7, pan, -pan, 0.8, 'lowpass'); // rolling away
    this._noise(900, 200, 0.5, 0.26 * v, 0.6, -pan, -pan, 0.9, 'bandpass', 0.21); // the report coming back off the hull, twice
    this._noise(600, 140, 0.7, 0.17 * v, 0.6, pan * 0.5, 0, 0.9, 'bandpass', 0.43);
    this._direct = was;
  }
  /** A ship's horn: one long blast and one short. Reeds a fifth and an octave apart, slightly flat as they speak. */
  horn(vol = 1) {
    if (this._finish || !this.ready || !this._worldOn) return;
    // (Loud, and with enough in the middle of it to be heard on small speakers and over an engine: the engine is turned down under it.)
    const ctx = this.ctx,
      t = ctx.currentTime + 0.05,
      out = ctx.createGain(),
      lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;
    lp.Q.value = 0.8;
    out.gain.value = 1.15 * Math.max(0.75, vol);
    lp.connect(out);
    out.connect(this.raceBus);
    this._duckT = t + 4.25;
    const blast = (t0, dur) => {
      for (const [f, g, type] of [
        [73.4, 0.4, 'sawtooth'],
        [110.3, 0.42, 'sawtooth'],
        [146.9, 0.3, 'sawtooth'],
        [36.7, 0.4, 'sine'],
        [220.6, 0.24, 'sawtooth'],
        [294.1, 0.12, 'square'],
        [441.5, 0.05, 'sawtooth'],
      ]) {
        const o = ctx.createOscillator(),
          e = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f * 0.972, t0);
        o.frequency.linearRampToValueAtTime(f, t0 + 0.32);
        e.gain.setValueAtTime(0.0001, t0);
        e.gain.linearRampToValueAtTime(g, t0 + 0.12);
        e.gain.setValueAtTime(g, t0 + dur - 0.35);
        e.gain.linearRampToValueAtTime(0.0001, t0 + dur);
        o.connect(e);
        e.connect(lp);
        o.start(t0);
        o.stop(t0 + dur + 0.05);
      }
    };
    blast(t, 2.8);
    blast(t + 3.15, 1.0);
  }
  respawn() {
    this._tone(200, 900, 0.4, 0.14, 'sine', 0, 0.5);
  }
  lost() {
    this._tone(500, 90, 0.5, 0.18, 'sawtooth', 0, 0.4);
  }
  ui(kind) {
    this._ui = true;
    if (kind === 'move') this._tone(660, 660, 0.05, 0.07, 'triangle');
    else if (kind === 'back') this._tone(440, 300, 0.09, 0.08, 'triangle');
    else {
      this._tone(660, 990, 0.09, 0.09, 'triangle');
      this._tone(990, 1320, 0.12, 0.06, 'sine', 0, 0.3, 0.06);
    }
    this._ui = false;
  }
  stunt(tier, combo) {
    const base = 523.25 * Math.pow(2, (Math.min(combo - 1, 8) / 12) * 2);
    const notes = tier >= 3 ? [1, 1.25, 1.5, 2, 2.5] : tier === 2 ? [1, 1.25, 1.5, 2] : [1, 1.5];
    notes.forEach((m, i) => this._tone(base * m, base * m, 0.16, 0.085, 'triangle', i % 2 ? 0.3 : -0.3, 0.4, i * 0.055));
  }
  lap(final) {
    [0, 4, 7, 12].forEach((s, i) => this._tone(440 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), 0.22, 0.11, 'square', 0, 0.45, i * 0.08));
    if (final) this._noise(3000, 9000, 0.6, 0.1, 0.8, -0.5, 0.5, 0.5, 'bandpass', 0.3);
  }
  fanfare(win) {
    this._direct = true;
    const seq = win ? [0, 4, 7, 12, 16, 19, 24] : [0, 3, 7, 12];
    seq.forEach((s, i) => {
      const f = 261.63 * Math.pow(2, s / 12);
      this._tone(f, f, 0.5, 0.12, 'sawtooth', i % 2 ? 0.4 : -0.4, 0.6, i * 0.11);
      this._tone(f * 2, f * 2, 0.4, 0.05, 'sine', 0, 0.6, i * 0.11);
    });
    this._direct = false;
  }
}

// ── adaptive soundtrack ─────────────────────────────────────────────────────
// A step sequencer: sidechained pads, off-beat bass, plucked arpeggio and a generated
// lead over a vi–IV–I–V progression. `intensity` fades layers in and out with the action.
const PROG = [
  [57, 60, 64, 69],
  [53, 57, 60, 65],
  [48, 52, 55, 64],
  [55, 59, 62, 67],
]; // Am F C G
const SCALE = [0, 2, 4, 7, 9]; // C major pentatonic
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

class Music {
  constructor(audio) {
    this.a = audio;
    const ctx = (this.ctx = audio.ctx);
    this.out = ctx.createBiquadFilter();
    this.out.type = 'lowpass';
    this.out.frequency.value = 900;
    this.out.Q.value = 0.4;
    this.fade = audio.quiet();
    this.fade.connect(audio.musicBus); // the music always arrives by fading in
    this.out.connect(this.fade);
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.8;
    this.padGain.connect(this.out);
    this.delay = ctx.createDelay(1.5);
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const dg = ctx.createGain();
    dg.gain.value = 0.35;
    this.delay.connect(fb);
    fb.connect(this.delay);
    this.delay.connect(dg);
    dg.connect(this.out);
    this.verb = ctx.createGain();
    this.verb.gain.value = 0.5;
    this.verb.connect(audio.reverb);
    this.bpm = 132;
    this.step = 0;
    this.nextTime = 0;
    this.playing = false;
    this.intensity = 0.25;
    this.target = 0.25;
    this.boost = 0;
    this.rng = makeRng(2026);
    this.motif = this._makeMotif();
    this.transpose = 0;
  }
  _makeMotif() {
    // 32 steps (two bars) of lead: mostly rests, stepwise motion, resolves on chord tones
    const m = new Array(64).fill(null);
    let deg = 2;
    for (let i = 0; i < 64; i++) {
      const strong = i % 4 === 0,
        r = this.rng();
      if ((strong && r < 0.62) || (!strong && i % 2 === 0 && r < 0.28)) {
        deg += this.rng.pick([-2, -1, -1, 1, 1, 2]);
        deg = clamp(deg, 0, 9);
        m[i] = { deg, len: this.rng() < 0.3 ? 4 : 2 };
      }
    }
    return m;
  }
  start() {
    if (this.playing) return;
    this.playing = true;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.step = 0;
    this.fade.gain.cancelScheduledValues(0);
    this.fade.gain.setValueAtTime(0, this.ctx.currentTime);
    this._fadeIn = 2.5; // the fade begins with the first note, whenever that turns out to be
  }
  /** Bring the music up from silence over `secs`, starting at time t. */
  _fadeFrom(t, secs) {
    const g = this.fade.gain;
    g.cancelScheduledValues(0);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(1, t + secs);
  }
  stop() {
    this.playing = false;
  }
  setMood(intensity, transpose = 0) {
    this.target = intensity;
    this.transpose = transpose;
  }
  /** Each world gets its own key, tempo and lead line. */
  setTheme({ root = 0, tempo = 1, seed = 2026 } = {}) {
    if (this.key === root && this._seed === seed) return;
    this._seed = seed;
    this.key = root;
    this.bpm = Math.round(132 * tempo);
    this.rng = makeRng(seed);
    this.motif = this._makeMotif();
  }

  update(dt) {
    if (!this.playing) return;
    const ctx = this.ctx;
    this.intensity += (this.target - this.intensity) * Math.min(1, dt * 0.9);
    this.out.frequency.setTargetAtTime(700 + this.intensity * 9000 + this.boost * 5000, ctx.currentTime, 0.2);
    this.delay.delayTime.value = (60 / this.bpm) * 0.75;
    const sixteenth = 60 / this.bpm / 4;
    while (this.nextTime < ctx.currentTime + (this.lookahead || 0.14)) {
      // Fell behind (the page was busy, or the tab asleep): drop what was missed rather than play it all at once.
      if (this.nextTime < ctx.currentTime - 0.02) {
        const missed = Math.ceil((ctx.currentTime - this.nextTime) / sixteenth);
        if (missed * sixteenth > 0.35 && !this._fadeIn) this._fadeIn = 1.4; // there has been a real silence: come back in gently, not at full
        for (let i = 0; i < Math.min(missed, 128); i++) if ((this.step + i) % 32 === 0) this._owePad = true;
        this.step = (this.step + missed) % 128;
        this.nextTime += missed * sixteenth;
        continue;
      }
      if (this._fadeIn) {
        this._fadeFrom(this.nextTime, this._fadeIn);
        this._fadeIn = 0;
      }
      this._tick(this.step, this.nextTime, sixteenth);
      this.step = (this.step + 1) % 128;
      this.nextTime += sixteenth;
    }
  }

  _osc(type, freq, t, dur, peak, dest, attack = 0.005, detune = 0) {
    const ctx = this.ctx,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
    return g;
  }
  _hit(f0, f1, t, dur, peak, type, q = 1) {
    const ctx = this.ctx,
      s = ctx.createBufferSource();
    s.buffer = this.a.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.out);
    s.start(t, rnd());
    s.stop(t + dur + 0.02);
  }

  _tick(step, t, s16) {
    const I = this.intensity,
      tr = this.transpose + (this.key || 0);
    const bar = Math.floor(step / 16),
      beat = step % 16;
    const chord = PROG[Math.floor(bar / 2) % 4];
    // kick: four on the floor once the race is on
    if (I > 0.45 && beat % 4 === 0) {
      const ctx = this.ctx,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g);
      g.connect(this.out);
      o.start(t);
      o.stop(t + 0.3);
      // sidechain the pad
      this.padGain.gain.cancelScheduledValues(t);
      this.padGain.gain.setValueAtTime(0.22, t);
      this.padGain.gain.linearRampToValueAtTime(0.8, t + s16 * 3.2);
    }
    if (I > 0.55 && beat % 8 === 4) {
      this._hit(1700, 900, t, 0.16, 0.22, 'bandpass', 0.8);
      this._hit(5000, 3000, t, 0.09, 0.08, 'highpass');
    }
    if (I > 0.35 && beat % 2 === 0) this._hit(8000, 7000, t, beat % 4 === 2 ? 0.07 : 0.03, beat % 4 === 2 ? 0.07 : 0.035, 'highpass');
    if (I > 0.8 && beat % 2 === 1) this._hit(9000, 8000, t, 0.025, 0.03, 'highpass');
    // snare roll into each 8-bar turnaround at full tilt
    if (I > 0.85 && bar % 8 === 7 && beat >= 8) this._hit(1500, 1200, t, 0.06, 0.05 + (beat - 8) * 0.012, 'bandpass', 0.7);
    // bass: off-beat pulse on the chord root
    if (I > 0.3 && (beat % 4 === 2 || (I > 0.7 && beat % 4 === 3))) {
      const f = mtof(chord[0] - 24 + tr);
      const g = this._osc('sawtooth', f, t, s16 * 1.7, 0.2, this.out, 0.008);
      void g;
      this._osc('square', f, t, s16 * 1.7, 0.09, this.out, 0.008);
    }
    // pad: restrike every two bars
    if (step % 32 === 0 || this._owePad) {
      this._owePad = false;
      for (const n of chord) for (const d of [-9, 8]) this._osc('sawtooth', mtof(n + tr), t, s16 * (33 - (step % 32)), 0.028 + I * 0.012, this.padGain, 0.6, d);
    }
    // pluck arpeggio
    const arpOn = I > 0.15 && (I > 0.5 || beat % 2 === 0);
    if (arpOn) {
      const n = chord[(step * 3) % 4] + 12 + (step % 8 >= 6 ? 12 : 0) + tr;
      const g = this._osc('square', mtof(n), t, s16 * 1.2, 0.045, this.out, 0.003);
      g.connect(this.delay);
    }
    // lead
    if (I > 0.6) {
      const m = this.motif[step % 64];
      if (m) {
        const oct = Math.floor(m.deg / 5),
          n = 72 + SCALE[m.deg % 5] + oct * 12 + tr;
        const dur = s16 * m.len * 1.1;
        const g = this._osc('sawtooth', mtof(n), t, dur, 0.05, this.out, 0.02, 6);
        this._osc('triangle', mtof(n), t, dur, 0.06, this.out, 0.02, -6);
        g.connect(this.delay);
        g.connect(this.verb);
      }
    }
  }
}
