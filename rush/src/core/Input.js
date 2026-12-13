// Unified input: keyboard, gamepad and touch feed one `state` the game reads each tick.
// Menu navigation is exposed as edge-triggered actions so UI code never touches devices.
import { clamp } from './math.js';

/** Menus are driven by fixed keys so no binding can ever lock you out of them. */
const MENU = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  confirm: ['Enter', 'NumpadEnter', 'Space'],
  back: ['Backspace'],
  pause: ['Escape'],
};
/** Driving actions, in the order the Controls screen lists them. */
export const ACTIONS = [
  ['steerL', 'Steer left'],
  ['steerR', 'Steer right'],
  ['accel', 'Accelerate'],
  ['brake', 'Brake / reverse'],
  ['boost', 'Boost'],
  ['drift', 'Drift'],
  ['look', 'Look back'],
  ['camera', 'Change camera'],
  ['reset', 'Reset to track'],
  ['pause', 'Pause'],
];
/** Two keys and one controller button per action. The left stick always steers as well. */
export const DEFAULT_BINDS = {
  keys: {
    steerL: ['ArrowLeft', 'KeyA'],
    steerR: ['ArrowRight', 'KeyD'],
    accel: ['ArrowUp', 'KeyW'],
    brake: ['ArrowDown', 'KeyS'],
    boost: ['ShiftLeft', 'KeyX'],
    drift: ['Space', null],
    look: ['KeyV', null],
    camera: ['KeyC', null],
    reset: ['KeyR', null],
    pause: ['KeyP', null],
  },
  pad: { steerL: 14, steerR: 15, accel: 7, brake: 6, boost: 0, drift: 2, look: 11, camera: 3, reset: 8, pause: 9 },
};
const cloneBinds = (b) => ({ keys: Object.fromEntries(Object.entries(b.keys).map(([k, v]) => [k, [v[0] || null, v[1] || null]])), pad: { ...b.pad } });
/** Saved bindings laid over the defaults, so a new action added later still has keys. */
export function mergeBinds(saved) {
  const b = cloneBinds(DEFAULT_BINDS);
  if (saved && saved.keys) for (const k in b.keys) if (Array.isArray(saved.keys[k])) b.keys[k] = [saved.keys[k][0] || null, saved.keys[k][1] || null];
  if (saved && saved.pad) for (const k in b.pad) if (saved.pad[k] !== undefined) b.pad[k] = saved.pad[k];
  return b;
}
const KEY_NAMES = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Space',
  ShiftLeft: 'L Shift',
  ShiftRight: 'R Shift',
  ControlLeft: 'L Ctrl',
  ControlRight: 'R Ctrl',
  AltLeft: 'L Alt',
  AltRight: 'R Alt',
  Enter: 'Enter',
  NumpadEnter: 'Num Enter',
  Backspace: 'Bksp',
  Tab: 'Tab',
  CapsLock: 'Caps',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
};
export const keyName = (code) =>
  !code
    ? '—'
    : KEY_NAMES[code] ||
      code
        .replace(/^Key/, '')
        .replace(/^Digit/, '')
        .replace(/^Numpad/, 'Num ');
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Home'];
export const padName = (i) => (i === null || i === undefined || i < 0 ? '—' : PAD_NAMES[i] || 'Button ' + i);

export class Input {
  constructor(target = window) {
    this.down = new Set();
    this.state = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false, lookBack: false };
    this.actions = new Set(); // edge-triggered this frame: up, down, left, right, confirm, back, pause, reset, camera
    this.device = 'keyboard';
    this.touch = { active: false, steer: 0, boost: false, drift: false, brake: false };
    this._padPrev = [];
    this._padAxisPrev = { x: 0, y: 0 };
    this.rumbleEnabled = true;
    this.anyKey = false;
    this.binds = mergeBinds(null);
    this._capture = null; // while set, the next key or button goes to the Controls screen instead of the game

    target.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (this._isGameKey(e.code)) e.preventDefault();
        return;
      }
      if (this._capture) {
        e.preventDefault();
        const cb = this._capture;
        if (cb({ type: 'key', code: e.code }) !== false) this._capture = null;
        return;
      }
      this.down.add(e.code);
      this.device = 'keyboard';
      this.anyKey = true;
      for (const a in MENU) if (MENU[a].includes(e.code)) this.actions.add(a);
      for (const a of ['pause', 'reset', 'camera']) if (this.binds.keys[a].includes(e.code)) this.actions.add(a);
      if (this._isGameKey(e.code)) e.preventDefault();
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  _isGameKey(code) {
    for (const k in MENU) if (MENU[k].includes(code)) return true;
    for (const k in this.binds.keys) if (this.binds.keys[k].includes(code)) return true;
    return false;
  }
  _held(name) {
    for (const c of this.binds.keys[name]) if (c && this.down.has(c)) return true;
    return false;
  }
  /** Use these bindings from now on (a saved set, or null for the defaults). */
  setBinds(saved) {
    this.binds = mergeBinds(saved);
  }
  /** Hand the next key press or controller button to `cb({ type: 'key', code } | { type: 'pad', index })`. Return false from cb to keep listening. */
  capture(cb) {
    this._capture = cb;
    this.down.clear();
  }

  /** Bind on-screen touch controls (elements created by the HUD). */
  bindTouch(root) {
    const zone = (sel, on, off) => {
      const el = root.querySelector(sel);
      if (!el) return;
      const start = (e) => {
        e.preventDefault();
        this.device = 'touch';
        this.touch.active = true;
        on(e);
      };
      const end = (e) => {
        e.preventDefault();
        off(e);
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
    };
    zone(
      '[data-touch=left]',
      () => (this.touch.steer = -1),
      () => {
        if (this.touch.steer < 0) this.touch.steer = 0;
      },
    );
    zone(
      '[data-touch=right]',
      () => (this.touch.steer = 1),
      () => {
        if (this.touch.steer > 0) this.touch.steer = 0;
      },
    );
    zone(
      '[data-touch=boost]',
      () => (this.touch.boost = true),
      () => (this.touch.boost = false),
    );
    zone(
      '[data-touch=drift]',
      () => (this.touch.drift = true),
      () => (this.touch.drift = false),
    );
    zone(
      '[data-touch=brake]',
      () => (this.touch.brake = true),
      () => (this.touch.brake = false),
    );
  }

  /** Poll devices. Call once per rendered frame before simulation. */
  poll(autoAccel = false) {
    const s = this.state;
    let steer = (this._held('steerR') ? 1 : 0) - (this._held('steerL') ? 1 : 0);
    let throttle = this._held('accel') ? 1 : 0,
      brake = this._held('brake') ? 1 : 0;
    let handbrake = this._held('drift'),
      boost = this._held('boost'),
      look = this._held('look');
    let analog = false;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const b = (i) => (p.buttons[i] ? p.buttons[i].value : 0);
      const ax = Math.abs(p.axes[0]) > 0.12 ? p.axes[0] : 0,
        ay = Math.abs(p.axes[1]) > 0.5 ? p.axes[1] : 0;
      const used = ax !== 0 || b(7) > 0.05 || b(6) > 0.05 || p.buttons.some((x) => x.pressed);
      if (used) this.device = 'gamepad';
      if (ax !== 0) {
        steer = Math.sign(ax) * Math.pow(Math.abs(ax), 1.6);
        analog = true;
      }
      const P = this.binds.pad,
        prev = this._padPrev,
        just = [];
      for (let k = 0; k < p.buttons.length; k++) {
        const now = b(k) > 0.5;
        just[k] = now && !prev[k];
        prev[k] = now;
      }
      if (this._capture) {
        // the Controls screen is waiting for a button
        const k = just.indexOf(true);
        if (k >= 0) {
          const cb = this._capture;
          if (cb({ type: 'pad', index: k }) !== false) this._capture = null;
        }
        this._pad = p;
        break;
      }
      if (b(P.steerL) > 0.5) steer = -1;
      if (b(P.steerR) > 0.5) steer = 1;
      throttle = Math.max(throttle, b(P.accel));
      brake = Math.max(brake, b(P.brake));
      handbrake = handbrake || b(P.drift) > 0.5;
      boost = boost || b(P.boost) > 0.5;
      look = look || b(P.look) > 0.5;
      // edges: menus on fixed buttons, the rest wherever they are bound (Start always pauses unless given another job)
      const edge = (k, action) => {
        if (just[k]) this.actions.add(action);
      };
      edge(0, 'confirm');
      edge(1, 'back');
      edge(12, 'up');
      edge(13, 'down');
      edge(14, 'left');
      edge(15, 'right');
      edge(P.pause, 'pause');
      edge(P.camera, 'camera');
      edge(P.reset, 'reset');
      if (!Object.values(P).includes(9)) edge(9, 'pause');
      const px = this._padAxisPrev;
      const sx = Math.abs(p.axes[0]) > 0.6 ? Math.sign(p.axes[0]) : 0,
        sy = ay ? Math.sign(ay) : 0;
      if (sx && sx !== px.x) this.actions.add(sx < 0 ? 'left' : 'right');
      if (sy && sy !== px.y) this.actions.add(sy < 0 ? 'up' : 'down');
      px.x = sx;
      px.y = sy;
      this._pad = p;
      break;
    }

    if (this.touch.active && this.device === 'touch') {
      steer = this.touch.steer;
      boost = this.touch.boost;
      handbrake = this.touch.drift;
      brake = this.touch.brake ? 1 : 0;
      throttle = brake ? 0 : 1;
    }
    if (autoAccel && brake === 0) throttle = 1;

    s.steer = clamp(steer, -1, 1);
    s.analog = analog;
    s.throttle = throttle;
    s.brake = brake;
    s.handbrake = handbrake;
    s.boost = boost;
    s.lookBack = look;
  }

  /** True once if the action fired since the last endFrame(). */
  hit(action) {
    return this.actions.has(action);
  }
  endFrame() {
    this.actions.clear();
    this.anyKey = false;
  }

  rumble(strong, weak, ms) {
    const p = this._pad;
    if (!this.rumbleEnabled || !p || this.device !== 'gamepad' || !p.vibrationActuator) return;
    try {
      p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) });
    } catch {
      /* unsupported */
    }
  }
}
