// Menus and HUD. Plain DOM over the canvas; all navigation works with keyboard, gamepad
// or pointer. Game logic stays out of here — screens call back through `handlers`.
import { PAINTS, CARS, CarModel } from '../render/CarModel.js';
import { GarageStage, HOMEWORLDS } from '../render/GarageStage.js';
import { ACTIONS, DEFAULT_BINDS, mergeBinds, keyName, padName } from '../core/Input.js';
import { QUALITY } from '../core/Settings.js';
import { LORE } from '../game/districts.js';
import { DISPLAY_SPEED_SCALE } from '../physics/tuning.js';
import { RIVAL_NAMES } from '../game/AI.js';
import { TRACKS, TRACK_ORDER, CUPS, CUP_GRID } from '../track/tracks.js';
import { TrophyRoom, TROPHY_VIEW, CAR_VIEW, CAR_SHOT, CAR_FACE, CAR_ROW, CAR_POD } from '../render/Trophy.js';
import { wavingFlag, celebrate } from './Fx.js';
import { THUMBS } from './thumbs.js';

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
export const fmtTime = (t) => {
  if (!isFinite(t) || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60),
    s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
};
const ord = (n) => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

const CUP_NAMES = ['', 'Gold', 'Silver', 'Bronze'];
const CAMERAS = { chase: 'Chase', cockpit: 'Cockpit' };
/**
 * Trophy artwork. tier 1 gold (winged, crowned, jewelled), 2 silver, 3 bronze, 0 an empty outline.
 * Plain inline SVG so it scales from a grid-corner badge to the podium.
 */
export function trophySVG(tier, cls = '') {
  if (!tier)
    return `<svg class="trophy t0 ${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 12h24v9c0 9-5 15-12 16-7-1-12-7-12-16zM20 15h-8c0 8 3 12 9 13M44 15h8c0 8-3 12-9 13M29 37h6v8h-6zM21 52c0-4 5-7 11-7s11 3 11 7zM18 52h28v5H18z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const c = [null, ['#fff8c8', '#ffcf3a', '#c27a00', '#7a4a00'], ['#ffffff', '#cfd8e6', '#7e8aa0', '#48526a'], ['#ffd9b0', '#e08a4a', '#8a4318', '#522408']][
    tier
  ];
  const id = 'tg' + tier;
  const defs = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient></defs>`;
  const handles = `<path d="M20 15h-8c0 8 3 12 9 13M44 15h8c0 8-3 12-9 13" fill="none" stroke="url(#${id})" stroke-width="3.2" stroke-linecap="round"/>`;
  const bowl = `<path d="M20 11h24v10c0 9-5 15-12 16-7-1-12-7-12-16z" fill="url(#${id})" stroke="${c[3]}" stroke-width=".8"/><path d="M23 13h4v9c0 5 1 9 4 12-5-2-8-7-8-12z" fill="#fff" opacity=".55"/>`;
  const stem = `<path d="M29 37h6v8h-6z" fill="url(#${id}b)"/><path d="M21 52c0-4 5-7 11-7s11 3 11 7z" fill="url(#${id})" stroke="${c[3]}" stroke-width=".8"/><rect x="17" y="52" width="30" height="6" rx="1.2" fill="url(#${id}b)"/>`;
  let extra = '';
  if (tier === 2) extra = `<path d="M32 16l1.9 4 4.3.5-3.2 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="${c[3]}" opacity=".55"/>`;
  if (tier === 1)
    extra = `
    <g fill="url(#${id})" stroke="${c[3]}" stroke-width=".6"><path d="M12 15C4 13 1 19 3 25c3-1 5-1 7 1-4 1-5 4-4 7 3-2 6-2 9 0-1-6 0-12-3-18z"/><path d="M52 15c8-2 11 4 9 10-3-1-5-1-7 1 4 1 5 4 4 7-3-2-6-2-9 0 1-6 0-12 3-18z"/>
      <path d="M22 11l2-7 4 4 4-6 4 6 4-4 2 7z"/></g>
    <circle cx="32" cy="21" r="4.6" fill="#ff3d8a" stroke="#fff" stroke-width="1"/><circle cx="30.6" cy="19.6" r="1.3" fill="#fff" opacity=".9"/>
    <circle cx="24" cy="3.6" r="1.3" fill="#35e0ff"/><circle cx="32" cy="1.8" r="1.5" fill="#ff3d8a"/><circle cx="40" cy="3.6" r="1.3" fill="#35e0ff"/>
    <path d="M19 55h26" stroke="#fff" stroke-width="1" opacity=".6"/>
    <g class="spark" fill="#fff"><path d="M8 6l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path d="M55 34l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z"/><path d="M50 5l.6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6z"/></g>`;
  return `<svg class="trophy t${tier} ${cls}" viewBox="0 0 64 64" role="img" aria-label="${CUP_NAMES[tier]} cup">${defs}${tier === 1 ? '' : handles}${bowl}${extra}${stem}</svg>`;
}
const outlineSVG = (pts, w = 5) =>
  `<svg class="outline" viewBox="-8 -8 116 116" aria-hidden="true"><polygon points="${pts.map((p) => (p[0] * 100).toFixed(1) + ',' + (p[1] * 100).toFixed(1)).join(' ')}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round"/></svg>`;

// (ON OR OFF, NO SLIDERS: the owner, "motion blur should be on/off not a slider.. bloom, shake.. just on/off, we keep our current
//  presets as just the on value". On is the game's own strength, 1. The speed units row is gone too: "no one cares".)
const ONOFF = [
  { value: 1, label: 'On' },
  { value: 0, label: 'Off' },
];
export class UI {
  constructor(root, settings, handlers) {
    this.root = root;
    this.settings = settings;
    this.h = handlers;
    this.stack = [];
    this.screens = {};
    this.focus = 0;
    this.items = [];
    this.touchCapable = matchMedia('(pointer: coarse)').matches;
    this.trophies = new TrophyRoom();
    // Menus answer to two kinds of input. With a pointer, a row lights up only while the pointer is on it.
    // With keys or a pad there is a selection that moves. Whichever was used last decides which is showing.
    // Nothing is selected until keys or a pad move the selection: not on load, not on a touch screen (where a row only
    // lights while a finger is on it), not with a controller plugged in.
    this.mode = 'pointer';
    this._touch = false;
    window.addEventListener(
      'pointerdown',
      (e) => {
        this._touch = e.pointerType === 'touch';
      },
      true,
    );
    window.addEventListener('touchstart', () => {}, { passive: true }); // (lets :active work on iOS)
    window.addEventListener('pointermove', (e) => {
      if (this.mode === 'pointer' || e.pointerType === 'touch') return;
      this.mode = 'pointer';
      const sc = this.current;
      if (!sc) return;
      const row = e.target.closest ? e.target.closest('.item') : null,
        idx = sc.items.findIndex((it) => it.row === row);
      this._setFocus(idx >= 0 ? idx : sc._focus || 0, false, idx >= 0);
      if (sc.grid) {
        const cell = e.target.closest ? e.target.closest('.cup') : null,
          ci = sc.grid.cells.findIndex((c) => c.el === cell);
        this._gridFocus(sc, ci >= 0 ? ci : sc.grid.focus, false, ci >= 0 || idx >= 0);
      }
    });
    this._build();
  }

  // ── construction ──────────────────────────────────────────────────────
  _screen(id, cls = '') {
    const s = el('div', `screen ${cls}`);
    s.id = id;
    this.root.appendChild(s);
    this.screens[id] = { el: s, items: [], onBack: null };
    return s;
  }

  _build() {
    // loading
    const L = this._screen('loading');
    L.innerHTML = `<div class="logo"><small>${LORE.strap.toUpperCase()}</small>SOLSTICE<br>RUSH</div><div class="loadtrack"><small></small><b></b><p></p></div><div class="loadbar"><b></b></div><div class="loadlabel">Warming up</div><div class="loadtip"></div><div id="start-prompt" class="hidden">Press any key to start</div>`;
    this.loadBar = L.querySelector('.loadbar b');
    this.loadLabel = L.querySelector('.loadlabel');
    this.loadTip = L.querySelector('.loadtip');
    this.startPrompt = L.querySelector('#start-prompt');
    this.loadTrackEl = L.querySelector('.loadtrack');
    this.loadTip.innerHTML = ''; // (no loading tips)
    L.classList.add('show');
    this.toastEl = el('div');
    this.toastEl.id = 'toast';
    this.root.appendChild(this.toastEl);

    this._buildHud();
    this._buildMenus();
  }

  _menu(id, { title, logo, tag, items, onBack, shade = 'shade', center = false, wide = false, extra, hint = true, onOpen = null }) {
    const s = this._screen(id, shade);
    const col = el('div', 'col' + (center ? ' center' : '') + (wide ? ' wide' : ''));
    if (logo) col.appendChild(el('div', 'logo', `<small>${LORE.strap.toUpperCase()}</small>SOLSTICE<br>RUSH`));
    if (title) col.appendChild(el('h2', 'title', title));
    if (tag) col.appendChild(el('p', 'tag', tag));
    if (extra) col.appendChild(extra);
    const list = el('div', 'items');
    col.appendChild(list);
    const sc = this.screens[id];
    sc.onBack = onBack;
    sc.list = list;
    sc.col = col;
    sc.onOpen = onOpen;
    for (const it of items) this._addItem(sc, it);
    s.appendChild(col);
    return sc;
  }

  /**
   * WHAT THE CHOSEN QUALITY LEVEL DOES, in a box to the right of the options (the owner: "list on the options screen what low,
   * medium, and high are doing ... like a info box on the right side"). Read from the level's own numbers (core/Settings.js),
   * so it cannot say one thing while the game does another.
   */
  _qualityInfo() {
    const sc = this.screens.options;
    if (!sc || !sc.col) return;
    let box = this._qBox;
    if (!box) {
      box = this._qBox = el('div');
      box.style.cssText =
        'position:absolute;left:100%;top:0;margin-left:36px;width:270px;padding:16px 18px;border-left:2px solid rgba(255,255,255,.28);background:rgba(8,10,20,.55);font-size:15px;line-height:1.55;letter-spacing:.02em;pointer-events:none';
      sc.col.style.position = 'relative';
      sc.col.appendChild(box);
    }
    // (beside the rows, its top level with the first of them)
    box.style.left = sc.list.offsetLeft + sc.list.offsetWidth + 30 + 'px';
    box.style.top = sc.list.offsetTop + 'px';
    box.style.marginLeft = '0';
    const Q = QUALITY[this.settings.get('quality')] || QUALITY.high,
      on = (v) => (v ? 'On' : 'Off'),
      pct = (v) => Math.round(v * 100) + '%',
      rows = [
        ['Shadows', Q.shadows === 'off' ? 'Off' : Q.shadows === 'single' ? 'Simple' : Q.softShadows ? 'Full, soft' : 'Full'],
        ['Anti-aliasing', Q.msaa ? Q.msaa + '×' : 'Off'],
        ['Corner shading', on(Q.ao)],
        ['Surface relief', on(Q.relief !== false)],
        // (bloom and motion blur are not listed: they have their own On/Off rows. The owner: "those are user controlled toggles right?")
        ['Light rays', on(Q.rays)],
        ['Scenery', pct(Q.scenery)],
        ['Crowds', pct(Q.crowd)],
        ['Track detail to', Q.trackLod + ' m'],
        ['Sky and clouds', Q.skySteps <= 40 ? 'Simple' : Q.skySteps <= 60 ? 'Standard' : Q.skySteps <= 90 ? 'Fine' : 'Finest'],
      ];
    box.innerHTML =
      `<b style="display:block;margin-bottom:6px;letter-spacing:.12em">${Q.label.toUpperCase()}</b>` +
      rows
        .map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:12px"><span style="opacity:.7">${k}</span><span>${v}</span></div>`)
        .join('');
  }

  _addItem(sc, it) {
    const row = el('div', 'item' + (it.small ? ' small' : '') + (it.primary ? ' primary' : '') + (it.feature ? ' feature' : ''));
    row.appendChild(el('span', '', it.label));
    let val = null;
    if (it.type === 'choice' || it.type === 'slider' || it.type === 'bind') {
      val = el('span', it.type === 'bind' ? 'val binds' : 'val');
      row.appendChild(val);
    }
    const item = { ...it, row, val };
    item.refresh = () => {
      if (it.when) row.style.display = it.when() ? '' : 'none'; // (a row that only applies with another setting one way)
      if (it.after) it.after();
      if (it.dim) {
        // (greyed, and showing Off, while the quality level has it off whatever this row is set to: bloom and motion blur on Low)
        const d = !!it.dim();
        row.style.opacity = d ? '0.38' : '';
        row.style.pointerEvents = d ? 'none' : '';
      }
      if (it.type === 'choice') {
        // every option's label is laid in the same cell and only the current one shown: the value is as wide as its WIDEST option
        // whichever is showing, so the arrows either side of it never move; and the arrows themselves are never rebuilt under the pointer
        const o = it.options,
          cur = it.get(),
          f = o.find((x) => x.value === cur) || o[0],
          key = o.map((x) => x.label).join('\u0001');
        if (val._key !== key) {
          val._key = key;
          val.innerHTML = `<i class="prev">‹</i><em>${o.map((x) => `<span>${x.label}</span>`).join('')}</em><i class="next">›</i>`;
        }
        const sp = val.querySelectorAll('em span');
        o.forEach((x, i) => sp[i].classList.toggle('on', x === f));
      } else if (it.type === 'bind') {
        const b = mergeBinds(this.settings.get('binds')),
          k = b.keys[it.action],
          listening = this.capturing && this.capturing.item === item,
          slot = listening ? this.capturing.slot : '';
        const chip = (cls, text, on) => `<kbd class="${cls}${on ? ' on' : ''}">${on ? '…' : text}</kbd>`;
        const stick = it.action === 'steerL' || it.action === 'steerR' ? '<small>Stick ·</small>' : '';
        val.innerHTML = `<span>${chip('k1', keyName(k[0]), slot === 'k1' || slot === 'auto')}${chip('k2', keyName(k[1]), slot === 'k2')}</span><span>${stick}${chip('pad', padName(b.pad[it.action]), slot === 'pad' || slot === 'auto')}</span>`;
        row.classList.toggle('listening', !!listening);
      } else if (it.type === 'slider') {
        const v = it.get();
        // (with its number beside it: the owner, 17 December, "sliders need a value shown in options")
        const num = it.fmt ? it.fmt(v) : Math.round(v * 100) + '%';
        val.innerHTML = `<span class="bar"><b style="width:${((v - it.min) / (it.max - it.min)) * 100}%"></b></span><small class="num">${num}</small>`;
      }
    };
    item.adjust = (dir) => {
      if (it.dim && it.dim()) return true; // (greyed: not to be changed from here)
      if (it.type === 'choice') {
        const o = it.options;
        let i = o.findIndex((x) => x.value === it.get());
        i = (i + dir + o.length) % o.length;
        it.set(o[i].value);
        item.refresh();
        return true;
      }
      if (it.type === 'slider') {
        const v = Math.min(it.max, Math.max(it.min, +(it.get() + dir * it.step).toFixed(4)));
        it.set(v);
        item.refresh();
        return true;
      }
      return false;
    };
    const idx = sc.items.length;
    row.addEventListener('pointerenter', (e) => {
      if (this.current === sc && e.pointerType !== 'touch') {
        this.mode = 'pointer';
        this._setFocus(idx, false);
      }
    });
    row.addEventListener('pointerleave', () => {
      if (this.current === sc && this.mode === 'pointer' && !sc.grid) this._setFocus(sc._focus || 0, false, false);
    });
    if (it.type === 'slider') {
      // A BAR IS DRAGGED (the owner: "these sliders suck on pc, I can't just click and drag to adjust they don't respond properly
      // at all, was trying to lower effects volume and I just can't"). A click only ever stepped it one notch, up or down by
      // which half was hit. Pressing on the bar puts the value where the pointer is, and it follows the pointer while held.
      const setAt = (e) => {
        const bar = val.querySelector('.bar'),
          r = bar ? bar.getBoundingClientRect() : null;
        if (!r || !(r.width > 0)) return;
        const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
          v = +(it.min + Math.round((k * (it.max - it.min)) / it.step) * it.step).toFixed(4);
        if (v !== it.get()) {
          it.set(v);
          item.refresh();
        }
      };
      val.style.touchAction = 'none';
      val.style.cursor = 'pointer';
      val.addEventListener('pointerdown', (e) => {
        if (this.current !== sc) return;
        item._drag = item._dragged = true;
        try {
          val.setPointerCapture(e.pointerId);
        } catch {}
        this._setFocus(idx, false);
        setAt(e);
        e.preventDefault();
      });
      val.addEventListener('pointermove', (e) => {
        if (item._drag) setAt(e);
      });
      for (const ev of ['pointerup', 'pointercancel']) val.addEventListener(ev, () => (item._drag = false));
    }
    row.addEventListener('click', (e) => {
      if (this.current !== sc) return;
      this._setFocus(idx, false);
      if (it.type === 'slider' && item._dragged) {
        item._dragged = false; // (the press on the bar has already set it: no step on top of that)
        return;
      }
      if (it.type === 'button') {
        this.h.sound('select');
        it.action();
      } else if (it.type === 'bind') {
        const c = e.target.closest('kbd');
        this._listen(item, c ? (c.classList.contains('k1') ? 'k1' : c.classList.contains('k2') ? 'k2' : 'pad') : 'auto');
      } else {
        // left half of the value (the ‹ arrow, or the low end of a bar) steps back, the right half steps on;
        // a click on the label itself steps on
        const v = val.getBoundingClientRect();
        this.h.sound('move');
        item.adjust(e.clientX >= v.left && e.clientX < v.left + v.width / 2 ? -1 : 1);
      }
    });
    sc.items.push(item);
    sc.list.appendChild(row);
    item.refresh();
  }

  _buildMenus() {
    const S = this.settings,
      H = this.h;
    const set = (k) => (v) => S.set(k, v),
      get = (k) => () => S.get(k);
    const rec = el('div', 'records');
    this.recEl = rec;
    rec.addEventListener('click', (e) => {
      if (this.current !== this.screens.main) return;
      if (e.target.closest('.camtoggle')) this.cycleCamera();
      else if (e.target.closest('.menucar')) {
        this.h.sound('select');
        this.open('garage');
      }
    });
    this._menu('main', {
      logo: true,
      tag: LORE.tagline,
      extra: rec,
      items: [
        { type: 'button', feature: true, label: 'Grand Prix', action: () => this.openCups() },
        { type: 'button', label: 'Select Course', action: () => this.open('setup') },
        { type: 'button', label: 'Garage', action: () => this.open('garage') },
        { type: 'button', label: 'Options', action: () => this.open('options') },
        { type: 'button', label: 'Controls', action: () => this.open('help') },
      ],
    });
    rec.parentNode.appendChild(rec); // records under the buttons

    // ── grand prix: the cup grid ──
    const grid = el('div', 'cupgrid');
    this.cupGrid = grid;
    const cups = this._menu('cups', {
      title: 'Grand Prix',
      extra: grid,
      wide: true,
      onBack: () => this.back(),
      items: [{ type: 'button', small: true, label: 'Back', action: () => this.back() }],
    });
    cups.grid = { cols: 3, cells: [], focus: 0 };
    // ── one cup: its four rounds ──
    const cupBody = el('div', 'rounds');
    this.cupBody = cupBody;
    this._menu('cup', {
      title: 'Cup',
      extra: cupBody,
      onBack: () => this.back(),
      items: [
        { type: 'button', primary: true, label: 'Start', action: () => H.startCup(this._cupId) },
        {
          type: 'choice',
          label: 'Difficulty',
          options: [
            { value: 0, label: 'Rookie' },
            { value: 1, label: 'Pro' },
            { value: 2, label: 'Legend' },
          ],
          get: get('difficulty'),
          set: (v) => {
            S.set('difficulty', v);
            this._cupPrize();
          },
        },
        {
          type: 'choice',
          label: 'Laps',
          options: [1, 2, 3].map((n) => ({ value: n, label: String(n) })),
          get: () => S.get('cupLaps') || 1,
          set: set('cupLaps'),
        },
        { type: 'button', label: 'Back', small: true, action: () => this.back() },
      ],
    });
    // ── single race / time attack: pick a circuit ──
    // ── course select: every circuit as a picture, in rows by cup ─────────
    const getTrack = () => (TRACKS[S.get('track')] ? S.get('track') : TRACKS[H.trackId()] ? H.trackId() : TRACK_ORDER[0]);
    const card = el('div', 'trackcard'),
      pick = el('div', 'coursepick'),
      tiles = [];
    const fill = () => {
      card.innerHTML = this._trackCard(getTrack());
    };
    const isRace = () => S.get('courseMode') !== 'timeattack';
    // rows that only matter to a standard race dim out for a time trial
    const dim = () => {
      const sc = this.screens.setup;
      if (sc) for (const it of sc.items) if (it.raceOnly) it.row.classList.toggle('off', !isRace());
    };
    const mark = () => {
      const cur = getTrack();
      for (const t of tiles) t.el.classList.toggle('sel', t.id === cur);
    };
    // the circuit that has been picked is the one behind the menu: a moment after the choice settles, so walking along a row does not build every world it passes
    const show = (wait = 280) => {
      clearTimeout(this._showT);
      this._showT = setTimeout(() => {
        if (this.current === this.screens.setup) H.previewNow(getTrack());
      }, wait);
    }; // (even when it is the one already showing: another may be on its way in, and must be called off)
    const choose = (id) => {
      if (id !== getTrack()) {
        S.set('track', id);
        fill();
      }
      mark();
      show();
    };
    {
      const inCup = new Set(CUPS.flatMap((c) => c.tracks)),
        loose = TRACK_ORDER.filter((id) => !inCup.has(id));
      const groups = CUPS.map((c) => ({ name: c.name, tracks: c.tracks, color: c.colors[0] }));
      if (loose.length) groups.push({ name: 'More circuits', tracks: loose, color: '#ffd9a0' });
      for (const g of groups) {
        const box = el('div', 'cgroup'),
          row = el('div', 'cgrow');
        box.style.setProperty('--c1', g.color);
        box.append(el('div', 'cghead', `<b>${g.name}</b><i></i>`), row);
        g.tracks.forEach((id, k) => {
          const d = TRACKS[id],
            t = el(
              'div',
              'ctile',
              `<span class="cn">${k + 1}</span><span class="co"></span><div class="cl"><small>${d.place}</small><b>${d.name}</b></div><em></em>`,
            ),
            i = tiles.length;
          t.style.setProperty('--c1', d.colors[0]);
          t.style.setProperty('--c2', d.colors[1]);
          if (THUMBS[id]) t.style.backgroundImage = `url(${THUMBS[id]})`;
          t.addEventListener('click', () => {
            const sc = this.screens.setup;
            if (this.current === sc) {
              this.h.sound('move');
              this._gridFocus(sc, i, false);
              choose(id);
            }
          });
          t.addEventListener('pointerenter', (e) => {
            const sc = this.screens.setup;
            if (this.current === sc && e.pointerType !== 'touch') {
              this.mode = 'pointer';
              this._gridFocus(sc, i, false);
            }
          });
          t.addEventListener('pointerleave', () => {
            const sc = this.screens.setup;
            if (this.current === sc && this.mode === 'pointer') this._gridFocus(sc, i, false, false);
          });
          row.appendChild(t);
          tiles.push({ id, el: t });
        });
        pick.appendChild(box);
      }
    }
    // (the outlines and the best laps are read when the screen opens: neither is known yet)
    const dress = () => {
      const rec = (S.get('records') || {}).tracks || {};
      for (const t of tiles) {
        t.el.querySelector('.co').innerHTML = outlineSVG(this.h.outline(t.id), 6);
        const r = rec[t.id] || {};
        t.el.querySelector('em').textContent = r.bestLap ? fmtTime(r.bestLap) : '';
      }
    };
    const setup = this._menu('setup', {
      title: 'Select Course',
      extra: pick,
      wide: true,
      onBack: () => this.back(),
      onOpen: () => {
        fill();
        dim();
        dress();
        mark();
        const sc = this.screens.setup;
        sc.grid.focus = Math.max(
          0,
          tiles.findIndex((t) => t.id === getTrack()),
        );
        show(450);
      },
      items: [
        {
          type: 'choice',
          small: true,
          label: 'Mode',
          options: [
            { value: 'race', label: 'Standard race' },
            { value: 'timeattack', label: 'Time trial' },
          ],
          get: () => (isRace() ? 'race' : 'timeattack'),
          set: (v) => {
            S.set('courseMode', v);
            dim();
          },
        },
        {
          type: 'choice',
          small: true,
          label: 'Laps',
          raceOnly: true,
          options: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) })),
          get: get('laps'),
          set: set('laps'),
        },
        {
          type: 'choice',
          small: true,
          label: 'Difficulty',
          raceOnly: true,
          options: [
            { value: 0, label: 'Rookie' },
            { value: 1, label: 'Pro' },
            { value: 2, label: 'Legend' },
          ],
          get: get('difficulty'),
          set: set('difficulty'),
        },
        { type: 'button', primary: true, label: 'Start', action: () => H.start(isRace() ? 'race' : 'timeattack', getTrack()) },
        { type: 'button', label: 'Back', small: true, action: () => this.back() },
      ],
    });
    setup.col.classList.add('coursecol');
    {
      const band = el('div', 'courseband');
      setup.col.insertBefore(band, setup.list);
      band.append(card, setup.list);
    } // the chosen circuit's card beside the list, under the pictures
    // walking the pictures with the keys chooses as it goes; confirm on one goes on to Start
    setup.grid = {
      cols: 4,
      geo: true,
      live: true,
      focus: 0,
      cells: tiles.map((t) => ({
        el: t.el,
        action: () => {
          choose(t.id);
          t.el.scrollIntoView({ block: 'nearest' });
        },
      })),
      home: () =>
        Math.max(
          0,
          tiles.findIndex((t) => t.id === getTrack()),
        ),
      confirm: () => {
        this.h.sound('select');
        this._gridFocus(setup, -1, false);
        this._setFocus(
          setup.items.findIndex((it) => it.primary),
          false,
        );
      },
    };
    setup.items.forEach((it) => {
      it.row.addEventListener('pointerenter', (e) => {
        if (this.current === setup && e.pointerType !== 'touch') {
          this.mode = 'pointer';
          this._gridFocus(setup, -1, false);
        }
      });
      it.row.addEventListener('pointerleave', () => {
        if (this.current === setup && this.mode === 'pointer') this._gridFocus(setup, -1, false, false);
      });
    });
    // GARAGE: a hangar bay of its own (render/GarageStage.js), the car on a pedestal, its home world through the viewport. Down
    // the left: the cars as pictures in your paint, the paints as round chips; each a section of its own, so that more kinds
    // of choice can be added as sections later. Bottom right: the chosen car's home world.
    const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
    const sw = el('div', 'gpanel'),
      carSec = el('div', 'gsec', '<div class="ghead"><span>Car</span></div>'),
      picks = el('div', 'gcars'),
      paintSec = el('div', 'gsec', '<div class="ghead"><span>Paint</span><em class="gpname"></em></div>'),
      paints = el('div', 'gpaints');
    carSec.appendChild(picks);
    paintSec.appendChild(paints);
    sw.append(carSec, paintSec);
    this.paintName = paintSec.querySelector('.gpname');
    this.swatches = [];
    this.carBtns = [];
    const gcell = (d, i) => {
      d.addEventListener('click', () => {
        const g = this.screens.garage;
        if (this.current === g) {
          this._gridFocus(g, i, false);
          g.grid.cells[i].action();
        }
      });
      d.addEventListener('pointerenter', (e) => {
        const g = this.screens.garage;
        if (this.current === g && e.pointerType !== 'touch') {
          this.mode = 'pointer';
          this._gridFocus(g, i, false);
        }
      });
      d.addEventListener('pointerleave', () => {
        const g = this.screens.garage;
        if (this.current === g && this.mode === 'pointer') this._gridFocus(g, i, false, false);
      });
    };
    // the cars are their own buttons: a picture of each, in your paint, on a strip of its world's colour
    CARS.forEach((c, i) => {
      const d = el('div', 'gcar', '<span class="carface"></span>'); // (pictures only: the chosen car's name stands bottom right)
      d.title = c.name;
      d.style.setProperty('--w', hexs(HOMEWORLDS[i].light));
      d.style.setProperty('--w2', hexs(HOMEWORLDS[i].second));
      d.style.setProperty('--n', i);
      gcell(d, i);
      picks.appendChild(d);
      this.carBtns.push(d);
    });
    PAINTS.forEach((p, i) => {
      const d = el('div', 'gchip', '<i></i>');
      d.style.setProperty('--b', hexs(p.body));
      d.style.setProperty('--a', hexs(p.accent));
      d.style.setProperty('--n', i);
      d.title = p.name;
      gcell(d, CARS.length + i);
      // the paint's name stands beside the heading while you look at it
      d.addEventListener('pointerenter', () => (this.paintName.textContent = p.name));
      d.addEventListener('pointerleave', () => (this.paintName.textContent = PAINTS[this.settings.get('paint')].name));
      paints.appendChild(d);
      this.swatches.push(d);
    });
    this._menu('garage', {
      title: 'Garage',
      shade: 'garage',
      extra: sw,
      onBack: () => this.back(),
      onOpen: () => {
        this.screens.garage.grid.focus = S.get('car') || 0;
        this._refreshSwatches();
        this._showroom();
        this._carFaces();
      },
      items: [{ type: 'button', label: 'Back', small: true, action: () => this.back() }],
    });
    this._refreshSwatches();
    // the swatches are the control: a grid you can click, or walk with the arrow keys (which paints as it goes)
    this.screens.garage.grid = {
      cols: 4,
      geo: true,
      focus: 0,
      live: true,
      cells: [
        ...this.carBtns.map((d, i) => ({ el: d, action: () => this._pickCar(i) })),
        ...this.swatches.map((d, i) => ({ el: d, action: () => this._pickPaint(i) })),
      ],
    };
    {
      const g = this.screens.garage;
      g.items.forEach((it) => {
        it.row.addEventListener('pointerenter', (e) => {
          if (this.current === g && e.pointerType !== 'touch') {
            this.mode = 'pointer';
            this._gridFocus(g, -1, false);
          }
        });
        it.row.addEventListener('pointerleave', () => {
          if (this.current === g && this.mode === 'pointer') this._gridFocus(g, -1, false, false);
        });
      });
    }
    this.showroomEl = el('div', 'showroom'); // (only if the bay cannot be drawn: the old turntable over the race)
    {
      const g = this.screens.garage.el;
      this.garageHost = el('div', 'gstage');
      g.insertBefore(el('div', 'gshade'), g.firstChild);
      g.insertBefore(this.garageHost, g.firstChild);
      // (the world's name only: the planet itself is in the viewport. The owner, 15 December, of a line under it and a small
      //  planet beside it: "no bs like a world on fire, minimize descriptions", "the one on the right is redundant")
      this.homePlate = el('div', 'gplate', '<b></b>');
      g.append(this.showroomEl, this.homePlate);
    }
    this._menu('options', {
      title: 'Options',
      onBack: () => this.back(),
      items: [
        {
          type: 'choice',
          small: true,
          label: 'Graphics quality',
          after: () => this._qualityInfo(),
          options: Object.entries(QUALITY).map(([k, v]) => ({ value: k, label: v.label })),
          get: get('quality'),
          set: (v) => {
            S.set('quality', v);
            S.set('autoQuality', false);
            H.quality(v);
            this.screens.options.items.forEach((i) => i.refresh());
          },
        },
        {
          type: 'choice',
          small: true,
          label: 'Lower quality to maintain performance',
          options: [
            { value: true, label: 'On' },
            { value: false, label: 'Off' },
          ],
          get: get('autoQuality'),
          set: set('autoQuality'),
        },
        {
          type: 'choice',
          small: true,
          label: 'Dynamic resolution',
          options: [
            { value: true, label: 'On' },
            { value: false, label: 'Off' },
          ],
          get: get('dynamicRes'),
          set: (v) => {
            set('dynamicRes')(v);
            this.screens.options.items.forEach((i) => i.refresh()); // (the row under it changes with it: `when`)
          },
        },
        {
          // (the owner: "dynamic resolution on/off; super sampling on/off <-- (when dynamic is on); and when off.. offer options to
          //  chose your own scale")
          type: 'choice',
          small: true,
          label: 'Super sampling',
          when: () => !!this.settings.get('dynamicRes'),
          options: [
            { value: true, label: 'On' },
            { value: false, label: 'Off' },
          ],
          get: get('superSample'),
          set: set('superSample'),
        },
        {
          // (the owner: "most games just have a 'Render Scale' selector .. up to 200% (super sampling) or smaller and scaling up")
          type: 'choice',
          small: true,
          label: 'Render scale',
          when: () => !this.settings.get('dynamicRes'),
          options: [0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2].map((v) => ({ value: v, label: Math.round(v * 100) + '%' })),
          get: get('renderScale'),
          set: set('renderScale'),
        },
        {
          type: 'choice',
          small: true,
          label: 'Motion blur',
          options: ONOFF,
          dim: () => this.settings.get('quality') === 'low',
          get: () => (this.settings.get('quality') !== 'low' && this.settings.get('motionBlur') > 0 ? 1 : 0),
          set: set('motionBlur'),
        },
        {
          type: 'choice',
          small: true,
          label: 'Bloom',
          options: ONOFF,
          dim: () => this.settings.get('quality') === 'low',
          get: () => (this.settings.get('quality') !== 'low' && this.settings.get('bloom') > 0 ? 1 : 0),
          set: set('bloom'),
        },
        { type: 'choice', small: true, label: 'Camera shake', options: ONOFF, get: () => (this.settings.get('shake') > 0 ? 1 : 0), set: set('shake') },
        { type: 'slider', small: true, label: 'Field of view', min: 60, max: 95, step: 5, get: get('fov'), set: set('fov'), fmt: (v) => Math.round(v) + '°' },
        { type: 'slider', small: true, label: 'Master volume', min: 0, max: 1, step: 0.1, get: get('master'), set: set('master') },
        { type: 'slider', small: true, label: 'Music', min: 0, max: 1, step: 0.1, get: get('music'), set: set('music') },
        { type: 'slider', small: true, label: 'Effects', min: 0, max: 1, step: 0.1, get: get('sfx'), set: set('sfx') },
        {
          type: 'choice',
          small: true,
          label: 'Auto accelerate',
          options: [
            { value: false, label: 'Off' },
            { value: true, label: 'On' },
          ],
          get: get('autoAccel'),
          set: set('autoAccel'),
        },
        { type: 'button', small: true, label: 'Back', action: () => this.back() },
      ],
    });
    // controls
    if (this.touchCapable) {
      const map = el(
        'div',
        'touchmap',
        `<div class="tm-screen"><span class="tm tl"><i class="tri l"></i></span><span class="tm tr"><i class="tri r"></i></span><span class="tm tb">BOOST</span><span class="tm td">DRIFT</span><span class="tm tk">BRK</span><em>Accelerates by itself</em></div>`,
      );
      this._menu('help', {
        title: 'Controls',
        extra: map,
        onBack: () => this.back(),
        items: [{ type: 'button', label: 'Back', small: true, action: () => this.back() }],
      });
    } else {
      const head = el('div', 'bindhead', '<span></span><span>Keyboard</span><span>Controller</span>');
      this._menu('help', {
        title: 'Controls',
        extra: head,
        wide: true,
        onBack: () => {
          if (!this.capturing) this.back();
        },
        items: [
          ...ACTIONS.map(([id, label]) => ({ type: 'bind', small: true, label, action: id })),
          {
            type: 'button',
            small: true,
            label: 'Restore defaults',
            action: () => {
              S.set('binds', null);
              H.binds(null);
              this.screens.help.items.forEach((it) => it.refresh());
            },
          },
          { type: 'button', small: true, label: 'Back', action: () => this.back() },
        ],
      });
    }
    this._menu('pause', {
      title: 'Paused',
      tag: '&nbsp;',
      shade: 'shade full',
      center: true,
      onBack: () => H.resume(),
      // (where you are: the circuit, and the Grand Prix and which race of it, if it is one)
      onOpen: () => {
        const w = H.where ? H.where() : null,
          t = this.screens.pause.col.querySelector('.tag');
        if (!t) return;
        const tr = w && w.track;
        t.innerHTML = tr
          ? `<b>${tr.name}</b>${tr.place ? ' &nbsp;·&nbsp; ' + tr.place : ''}${w.cup ? `<br>${w.cup.name} &nbsp;·&nbsp; Race ${w.cup.round} of ${w.cup.rounds}` : ''}`
          : '&nbsp;';
      },
      items: [
        { type: 'button', label: 'Resume', action: () => H.resume() },
        { type: 'button', label: 'Restart', action: () => H.restart() },
        { type: 'button', label: 'Options', action: () => this.open('options') },
        { type: 'button', label: 'Controls', action: () => this.open('help') },
        { type: 'button', label: 'Quit to menu', action: () => H.quit() },
      ],
    });
    const body = el('div');
    this.resultBody = body;
    this._menu('results', {
      extra: body,
      onBack: () => H.quit(),
      items: [
        { type: 'button', label: 'Race again', action: () => H.restart() },
        { type: 'button', label: 'Main menu', action: () => H.quit() },
      ],
    });
    const sbody = el('div', 'standings');
    this.standBody = sbody;
    this._menu('standings', {
      title: 'Standings',
      extra: sbody,
      wide: true,
      shade: 'shade full',
      center: true,
      onBack: null,
      items: [{ type: 'button', primary: true, label: 'Next race', action: () => H.cupAdvance() }],
    });
    const pbody = el('div', 'podium');
    this.podBody = pbody;
    this._menu('podium', {
      extra: pbody,
      wide: true,
      shade: 'shade full',
      center: true,
      onBack: () => H.quit(),
      hint: false,
      items: [
        {
          type: 'button',
          label: 'Grand Prix',
          action: () => {
            H.quit();
            this.openCups();
          },
        },
        { type: 'button', label: 'Main menu', action: () => H.quit() },
      ],
    });
  }

  /**
   * Garage: your car on the pedestal in the hangar bay (render/GarageStage.js), in the paint you are looking at. The race is not
   * drawn while the bay is up (`garageUp`, read by Game._frame). Where the bay cannot be made (no second WebGL context), the
   * old turntable beside the menu over the race.
   */
  _showroom() {
    if (!this._car()) return;
    this._paintShowroom();
    const car = this._garageCar,
      sc = this.screens.garage,
      st = this._bay();
    sc.el.classList.toggle('room', !!st);
    if (st) {
      st.setWorld(this.settings.get('car') || 0, !st.live);
      st.start();
      return;
    }
    const v = this.trophies.spin(this.showroomEl, car.group, CAR_VIEW);
    // burners lit, so you can see what the others will see
    if (v) v.onFrame = (dt, t) => this._burners(car, t);
  }
  /** The garage's hangar bay, made (or remade for a new quality level) if need be, the UI's car on its pedestal; null if it cannot be. */
  _bay() {
    const car = this._car();
    if (!car) return null;
    const q = this.settings.get('quality') || 'high',
      sc = this.screens.garage;
    if (this.garageStage && this.garageStage.tier !== q) {
      this.garageStage.dispose();
      this.garageStage = undefined;
    }
    if (this.garageStage === undefined) {
      const st = new GarageStage(this.garageHost, q);
      this.garageStage = st.ok ? st : null;
      if (st.ok) {
        st.isUp = () => sc.el.classList.contains('show');
        // (the player's options, read as a race reads them: render scale, dynamic resolution, super sampling, bloom)
        st.settings = this.settings;
        st.minScale = (QUALITY[q] || QUALITY.high).minScale;
      }
    }
    const st = this.garageStage;
    if (st) {
      st.setCar(car.group);
      st.onFrame = (dt, t) => this._burners(car, t);
    }
    return st;
  }
  /** True while the hangar bay covers the screen: the race behind it need not be drawn. */
  garageUp() {
    return !!(this.garageStage && this.garageStage.live && this.screens.garage.el.classList.contains('show'));
  }
  /** A car shown off with its burners lit: the garage, the main menu, the winner's step. One look and one flicker for all of them. */
  _burners(car, t) {
    const f = car.flames;
    f.visible = true;
    f.material.opacity = 0.8;
    f.material.color.setRGB(0.2, 0.62, 1.25);
    // (a steady burn at full length, as in a race, with only a shimmer to it. It pumped by a third of its length 23 times a
    //  second, and the owner, 15 December: "they feel like they are bouncing out too far from the car now")
    f.scale.z = 1 + 0.025 * Math.sin(t * 23) + 0.012 * Math.sin(t * 37.7);
  }
  /** The four cars on their buttons, in the paint that is chosen. */
  _carFaces(warm = false) {
    const tc = performance.now();
    const car = this._car();
    if (!car || (!warm && !this.screens.garage.el.classList.contains('show'))) return;
    const paint = this.settings.get('paint');
    this.carBtns.forEach((d, i) => {
      const face = d.querySelector('.carface');
      if (face.dataset.paint === String(paint) && (face.dataset.bay === '1' || !this.garageStage)) return; // (one taken off the bay is retaken on it)
      car.setPaint(paint);
      if (car.design !== i) car.setDesign(i);
      car.flames.visible = false;
      // (taken in the bay, lit as the car on the pedestal is; the menus' little stage only where the bay could not be made)
      const st = this.garageStage,
        bay = st ? st.portrait(car.group, 480, 220, 2.25, i) : '',
        url = bay || this.trophies.snapshotObject('face:' + i + ':' + paint, car.group, CAR_FACE, 480, 220, 2.25);
      face.dataset.bay = bay ? '1' : '0';
      if (url) {
        face.innerHTML = `<img src="${url}" alt="">`;
        face.dataset.paint = String(paint);
      }
    });
    this._paintShowroom();
    if (this.garageStage) this.garageStage.timing.faces = performance.now() - tc;
  }
  /** The UI's own copy of the car model, for the garage turntable and the portraits in the results. */
  _car() {
    if (this._garageCar === undefined) {
      try {
        const car = new CarModel({ register: (m) => m }, this.settings.get('paint'), false);
        // the showroom has its own renderer: give it private copies of the materials the race shares
        const own = new Set([car.paintMat, car.accentMat, car.rimMat, car.glowMat]),
          copies = new Map();
        const copy = (m) => {
          if (own.has(m)) return m;
          if (!copies.has(m)) copies.set(m, m.clone());
          return copies.get(m);
        };
        car.group.traverse((o) => {
          if (o.material) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
        });
        this._garageCar = car;
      } catch {
        this._garageCar = null;
      }
    }
    return this._garageCar;
  }
  /** A small picture of a car in the given paint (empty string if 3D is not available). */
  _carImg(paint, design = 0, cls = '') {
    const car = this._car();
    if (!car) return '';
    car.setPaint(paint);
    if (car.design !== design) car.setDesign(design);
    car.flames.visible = false;
    const url = this.trophies.snapshotObject('car:' + design + ':' + paint, car.group, CAR_SHOT, 288, 132, 2.25);
    this._paintShowroom();
    return url ? `<img class="carimg ${cls}" src="${url}" alt="">` : '';
  }
  _paintShowroom() {
    const c = this._garageCar;
    if (!c) return;
    c.setPaint(this.settings.get('paint'));
    const d = this.settings.get('car') || 0;
    if (c.design !== d) c.setDesign(d);
  }
  _pickCar(i) {
    if ((this.settings.get('car') || 0) === i) return;
    this.settings.set('car', i);
    this._refreshSwatches();
    this.h.sound('select');
    this.h.car(i);
    this._paintShowroom();
    if (this.garageStage) this.garageStage.setWorld(i);
  }
  _pickPaint(i) {
    this.settings.set('paint', i);
    this._refreshSwatches();
    this.h.sound('select');
    this.h.paint(i);
    this._carFaces();
    this._paintShowroom();
  }
  _refreshSwatches() {
    const p = this.settings.get('paint'),
      c = this.settings.get('car') || 0;
    this.swatches.forEach((d, i) => d.classList.toggle('chosen', i === p));
    this.carBtns.forEach((d, i) => d.classList.toggle('chosen', i === c));
    if (this.paintName) this.paintName.textContent = PAINTS[p] ? PAINTS[p].name : '';
    if (this.homePlate) {
      const W = HOMEWORLDS[c] || HOMEWORLDS[0],
        hx = (n) => '#' + n.toString(16).padStart(6, '0');
      this.homePlate.querySelector('b').textContent = CARS[c] ? CARS[c].name : ''; // (the car's name: the owner, 15 December, "why planet name top right why not car name")
      this.homePlate.style.setProperty('--w', hx(W.light));
      this.homePlate.style.setProperty('--w2', hx(W.second));
      this.homePlate.dataset.world = String(c);
      // (the plate comes in again when the world changes)
      this.homePlate.classList.remove('swap');
      void this.homePlate.offsetWidth;
      this.homePlate.classList.add('swap');
    }
  }

  // ── navigation ────────────────────────────────────────────────────────
  get current() {
    return this.stack.length ? this.screens[this.stack[this.stack.length - 1]] : null;
  }
  get isOpen() {
    return this.stack.length > 0;
  }
  open(id, replace = false) {
    const cur = this.current;
    if (cur) cur.el.classList.remove('show');
    if (replace) this.stack.length = 0;
    if (id !== 'podium' && id !== 'garage') this.trophies.stop();
    this.stack.push(id);
    const sc = this.screens[id];
    sc.el.classList.add('show');
    this._openedAt = performance.now();
    if (sc.onOpen) sc.onOpen();
    sc.items.forEach((i) => i.refresh());
    const keys = this.mode === 'keys';
    this._setFocus(0, false, keys);
    if (sc.grid) this._gridFocus(sc, sc.grid.focus < 0 ? 0 : sc.grid.focus, false, keys);
    if (id === 'main') this._refreshRecords();
  }
  back() {
    const cur = this.current;
    if (!cur) return;
    cur.el.classList.remove('show');
    this.stack.pop();
    this.trophies.stop();
    this.h.sound('back');
    const n = this.current;
    if (n) {
      n.el.classList.add('show');
      this._setFocus(n._focus || 0, false, this.mode === 'keys');
      if (n.grid) this._gridFocus(n, n.grid.focus, false, this.mode === 'keys');
    }
  }
  closeAll() {
    for (const id of this.stack) this.screens[id].el.classList.remove('show');
    this.stack.length = 0;
    this.trophies.stop();
  }
  /** `visible` false remembers the row without lighting it (pointer mode, nothing hovered). */
  _setFocus(i, sound = true, visible = true) {
    const sc = this.current;
    if (!sc || !sc.items.length) return;
    i = (i + sc.items.length) % sc.items.length;
    {
      // (a row that is not shown is stepped over, the way the focus was going)
      const n = sc.items.length,
        dir = sc._focus === undefined || i === sc._focus ? 1 : (i - sc._focus + n) % n <= n / 2 ? 1 : -1;
      for (let k = 0; k < n && sc.items[i].row.style.display === 'none'; k++) i = (i + dir + n) % n;
    }
    if (this._touch && this.mode !== 'keys') visible = false; // a tap never leaves a row selected
    sc._shown = visible;
    sc.items.forEach((it, k) => it.row.classList.toggle('active', visible && k === i));
    if (sound && sc._focus !== i) this.h.sound('move');
    sc._focus = i;
  }
  /** Feed edge-triggered input actions. */
  nav(input) {
    const sc = this.current;
    if (!sc || this.capturing) return;
    // first press after using the mouse just shows where the selection is
    // (the press that brought this screen up, the start button say, is not a first press on it)
    const moved = input.hit('up') || input.hit('down') || input.hit('left') || input.hit('right');
    if (this.mode !== 'keys' && !moved && input.hit('confirm') && performance.now() - (this._openedAt || 0) < 700) return;
    if (this.mode !== 'keys' && (moved || input.hit('confirm'))) {
      this.mode = 'keys';
      this._touch = false;
      const lit = sc.grid ? sc.grid.shown : sc._shown;
      if (sc.grid) this._gridFocus(sc, sc.grid.focus, false, true);
      else this._setFocus(sc._focus || 0, false, true);
      if (!lit) return;
    }
    if (sc === this.screens.main && input.hit('camera')) this.cycleCamera();
    if (sc.grid && this._navGrid(sc, input)) return;
    const f = sc._focus || 0,
      it = sc.items[f];
    if (input.hit('up')) this._setFocus(f - 1);
    if (input.hit('down')) this._setFocus(f + 1);
    if (sc.onSide && (input.hit('left') || input.hit('right'))) {
      sc.onSide(input.hit('left') ? -1 : 1);
      return;
    }
    if (it && input.hit('left') && it.adjust(-1)) this.h.sound('move');
    if (it && input.hit('right') && it.adjust(1)) this.h.sound('move');
    if (it && input.hit('confirm')) {
      if (it.type === 'button') {
        this.h.sound('select');
        it.action();
      } else if (it.type === 'bind') this._listen(it, 'auto');
      else if (it.adjust(1)) this.h.sound('move');
    } else if (input.hit('back') || input.hit('pause')) {
      if (sc.onBack) sc.onBack();
    }
  }

  // ── rebinding ─────────────────────────────────────────────────────────
  /**
   * Wait for the next key or controller button and give it to this action. `slot` is 'k1', 'k2',
   * 'pad', or 'auto' (a key goes to the first key slot, a button to the controller slot).
   * Esc cancels; Delete or Backspace clears the slot.
   */
  _listen(item, slot) {
    if (this.capturing) return;
    this.capturing = { item, slot };
    item.refresh();
    this.h.sound('move');
    const done = () => {
      this.capturing = null;
      this.screens.help.items.forEach((it) => it.refresh());
    };
    this.h.capture((ev) => {
      const b = mergeBinds(this.settings.get('binds')),
        a = item.action;
      if (ev.type === 'key') {
        if (ev.code === 'Escape') {
          done();
          return;
        }
        if (slot === 'pad') return false; // waiting for a button, not a key
        const si = slot === 'k2' ? 1 : 0;
        if (ev.code === 'Delete' || ev.code === 'Backspace') b.keys[a][si] = null;
        else {
          for (const k in b.keys) b.keys[k] = b.keys[k].map((c) => (c === ev.code ? null : c)); // a key does one job
          if (slot === 'auto' && b.keys[a][0] && b.keys[a][0] !== ev.code) b.keys[a][1] = b.keys[a][0];
          b.keys[a][si] = ev.code;
        }
      } else {
        if (slot === 'k1' || slot === 'k2') return false;
        const old = b.pad[a];
        for (const k in b.pad) if (b.pad[k] === ev.index) b.pad[k] = old; // swap with whoever had it
        b.pad[a] = ev.index;
      }
      this.settings.set('binds', b);
      this.h.binds(b);
      this.h.sound('select');
      done();
    });
  }

  // ── grids (the cup select) ────────────────────────────────────────────
  /** Focus cell i of a grid screen, or -1 to hand focus to the list under it. */
  _gridFocus(sc, i, sound = true, visible = true) {
    const G = sc.grid;
    if (this._touch && this.mode !== 'keys') visible = false;
    if (sound && G.focus !== i) this.h.sound('move');
    G.focus = i;
    G.shown = visible;
    sc._shown = visible;
    G.cells.forEach((c, k) => c.el.classList.toggle('active', visible && k === i));
    if (G.live && visible && i >= 0 && this.mode === 'keys') G.cells[i].action(); // walking a live grid with the keys applies as it goes
    sc.items.forEach((it) => it.row.classList.toggle('active', visible && i < 0 && it === sc.items[sc._focus || 0]));
  }
  /** Arrow-key navigation over a grid; returns true if it handled this frame's input. */
  _navGrid(sc, input) {
    const G = sc.grid,
      n = G.cells.length,
      f = G.focus;
    if (G.geo) {
      // rows of different lengths (big car buttons over small swatches): go by where things are on screen
      const mid = (i) => {
        const r = G.cells[i].el.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2, r.height];
      };
      const go = (dx, dy) => {
        const a = mid(f);
        let best = -1,
          bd = 1e9;
        for (let i = 0; i < n; i++) {
          if (i === f) continue;
          const b = mid(i),
            x = b[0] - a[0],
            y = b[1] - a[1],
            same = Math.abs(y) < Math.min(a[2], b[2]) * 0.5;
          if (dx ? !same || Math.sign(x) !== dx : same || Math.sign(y) !== dy) continue;
          const d = dx ? Math.abs(x) : Math.round(Math.abs(y) / 6) * 1e4 + Math.abs(x);
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
        return best;
      };
      if (f < 0) {
        if (input.hit('up') && (sc._focus || 0) === 0) {
          this._gridFocus(sc, G.home ? G.home() : n - (n > 4 ? 4 : 1));
          return true;
        }
        return false;
      }
      let to = -1;
      if (input.hit('left')) to = go(-1, 0);
      else if (input.hit('right')) to = go(1, 0);
      else if (input.hit('up')) to = go(0, -1);
      else if (input.hit('down')) {
        to = go(0, 1);
        if (to < 0) {
          this._gridFocus(sc, -1);
          return true;
        }
      } // off the bottom: on to the list
      if (to >= 0) this._gridFocus(sc, to);
      if (input.hit('confirm')) {
        if (G.confirm) G.confirm();
        else G.cells[G.focus].action();
      } else if (input.hit('back') || input.hit('pause')) {
        if (sc.onBack) sc.onBack();
      }
      return true;
    }
    if (f < 0) {
      if (input.hit('up') && (sc._focus || 0) === 0) {
        this._gridFocus(sc, Math.max(0, n - G.cols));
        return true;
      }
      return false; // the list handles everything else
    }
    if (input.hit('left') && f % G.cols > 0) this._gridFocus(sc, f - 1);
    if (input.hit('right') && f % G.cols < G.cols - 1 && f + 1 < n) this._gridFocus(sc, f + 1);
    if (input.hit('up') && f - G.cols >= 0) this._gridFocus(sc, f - G.cols);
    if (input.hit('down')) this._gridFocus(sc, f + G.cols < n ? f + G.cols : -1);
    if (input.hit('confirm')) G.cells[f].action();
    else if (input.hit('back') || input.hit('pause')) {
      if (sc.onBack) sc.onBack();
    }
    return true;
  }

  /**
   * A cup's own 3D trophy, live: a canvas that _mountTrophies() sets turning. `tier` 0 is the
   * trophy not won yet, shown as a dark casting. Falls back to flat artwork without WebGL.
   */
  _trophy(cup, tier, cls = '') {
    if (!this.trophies.available) return trophySVG(tier, cls);
    return `<canvas class="trophy live t${tier} ${cls}" data-cup="${cup.id}" data-tier="${tier}" role="img" aria-label="${tier ? CUP_NAMES[tier] + ' ' + cup.name + ' trophy' : cup.name + ' trophy, not won yet'}"></canvas>`;
  }
  /** Start every trophy canvas under `root` turning. */
  _mountTrophies(root) {
    root.querySelectorAll('canvas.trophy.live').forEach((c, i) => {
      const cup = CUPS.find((x) => x.id === c.dataset.cup) || CUPS[0];
      this.trophies.attachTrophy(c, cup, +c.dataset.tier, i * 1.9);
    });
  }

  /** The best trophy won in a cup at the difficulty now selected (1 gold … 3 bronze, 0 none). A trophy belongs to the difficulty it was won on. */
  _cupBest(id) {
    const r = this.settings.get('records') || {},
      d = this.settings.get('difficulty') ?? 1;
    return ((r.cupsBy || {})[d] || {})[id] || 0;
  }
  /** The prize shown on the cup screen, for the difficulty selected: redrawn when the difficulty is changed. */
  _cupPrize() {
    const cup = CUPS.find((c) => c.id === this._cupId);
    if (!cup || !this.cupBody) return;
    const best = this._cupBest(cup.id),
      goal = this.cupBody.querySelector('.cupgoal');
    if (goal) {
      goal.innerHTML = `${this._trophy(cup, best)}${best ? `<b>${CUP_NAMES[best]}</b>` : ''}`;
      this._mountTrophies(goal);
    }
    if (!this.cupShowEl) {
      this.cupShowEl = el('div', 'cupshow');
      this.screens.cup.el.appendChild(this.cupShowEl);
    }
    this.cupShowEl.className = 'cupshow' + (best ? ' won' + best : '');
    this.cupShowEl.innerHTML = this._trophy(cup, best, 'huge') + (best ? `<i>${CUP_NAMES[best]}</i>` : '');
    this._mountTrophies(this.cupShowEl);
  }
  /** The Grand Prix screen: one square per cup, the best trophy won pinned to its corner. */
  openCups() {
    const sc = this.screens.cups,
      G = sc.grid;
    this.cupGrid.innerHTML = '';
    G.cells = [];
    CUPS.forEach((cup, i) => {
      const best = this._cupBest(cup.id);
      const d = el('div', 'cup' + (best ? ' won' + best : ''));
      d.style.setProperty('--c1', cup.colors[0]);
      d.style.setProperty('--c2', cup.colors[1]);
      d.innerHTML = `<div class="prize" title="${best ? CUP_NAMES[best] + ' cup' : 'No trophy yet'}">${this._trophy(cup, best)}</div>
        <div class="thumbs">${cup.tracks
          .map(
            (t) =>
              `<span style="color:${TRACKS[t].colors[0]}${THUMBS[t] ? `;background-image:url(${THUMBS[t]})` : ''}">${outlineSVG(this.h.outline(t), 7)}</span>`,
          )
          .join('')}</div>
        <div class="cupname">${cup.name}</div><div class="cupsub">${best ? CUP_NAMES[best] + ' · ' : ''}${cup.tracks.length} races</div>`;
      const action = () => {
        this.h.sound('select');
        this.h.prepareCup(cup.id, () => this.openCup(cup.id));
      }; // (behind a loading screen first, if any of its circuits has not been loaded yet)
      d.addEventListener('pointerenter', (e) => {
        if (this.current === sc && e.pointerType !== 'touch') {
          this.mode = 'pointer';
          this._gridFocus(sc, i, false);
        }
      });
      d.addEventListener('pointerleave', () => {
        if (this.current === sc && this.mode === 'pointer') this._gridFocus(sc, i, false, false);
      });
      d.addEventListener('click', () => {
        if (this.current === sc) {
          this._gridFocus(sc, i, false);
          action();
        }
      });
      this.cupGrid.appendChild(d);
      G.cells.push({ el: d, action });
    });
    // the rest of the grid is simply empty
    for (let i = CUPS.length; i < CUP_GRID; i++) this.cupGrid.appendChild(el('div', 'cup blank'));
    if (!this._cupsHover) {
      this._cupsHover = true;
      sc.items.forEach((it) => {
        it.row.addEventListener('pointerenter', (e) => {
          if (this.current === sc && e.pointerType !== 'touch') {
            this.mode = 'pointer';
            this._gridFocus(sc, -1, false);
          }
        });
        it.row.addEventListener('pointerleave', () => {
          if (this.current === sc && this.mode === 'pointer') this._gridFocus(sc, -1, false, false);
        });
      });
    }

    if (G.focus >= G.cells.length) G.focus = 0;
    this.open('cups');
    this._mountTrophies(this.cupGrid);
  }
  openCup(id) {
    const cup = CUPS.find((c) => c.id === id),
      rec = this.settings.get('records') || {};
    this._cupId = id;
    const sc = this.screens.cup;
    sc.col.classList.add('cupcol');
    sc.col.querySelector('h2.title').textContent = cup.name;
    this.cupBody.innerHTML = `<div class="roundrow">${cup.tracks
      .map((t, i) => {
        const d = TRACKS[t],
          r = (rec.tracks || {})[t] || {};
        return `<div class="round" data-i="${i}" style="--c1:${d.colors[0]};--c2:${d.colors[1]}"><div class="pic"${THUMBS[t] ? ` style="background-image:url(${THUMBS[t]})"` : ''}><span class="rn">${i + 1}</span>${outlineSVG(this.h.outline(t), 5)}</div><b>${d.name}</b><small>${d.place}</small><em>${r.bestLap ? fmtTime(r.bestLap) : '—'}</em></div>`;
      })
      .join('')}</div><div class="cupgoal narrow"></div>`;
    // the prize, large, beside the rounds: the best one won at this difficulty, or its silhouette
    // a round is a button: click it and that circuit is the one behind the menu, at once
    this.cupBody.querySelectorAll('.round').forEach((r) =>
      r.addEventListener('click', () => {
        if (this.current !== this.screens.cup) return;
        this.h.sound('move');
        this.h.previewNow(cup.tracks[+r.dataset.i]);
        this.cupBody.querySelectorAll('.round').forEach((x) => x.classList.toggle('previewing', x === r));
        this._pvShown = performance.now();
      }),
    );
    this._cupPrize();
    this.open('cup');
    this.previewShown(this.h.trackId());
    this._pvShown = performance.now() - 2000;
  }
  /** Behind the first loading screen: start the little 3D stage the menus use (trophies, the garage car), so opening the menu does not have to. */
  warm() {
    if (!this.trophies.available) return;
    for (const cup of CUPS) this.trophies.warm(this.trophies._model(cup, this._cupBest(cup.id)), TROPHY_VIEW);
    const car = this._car();
    if (car) this.trophies.warm(car.group, CAR_SHOT);
    // THE GARAGE, MADE HERE, behind the first loading screen: the bay built, its programs compiled and one frame of it drawn,
    // the cards' pictures taken; opening the garage then only shows it. The owner, 15 December: "clicking garage takes too
    // long to load, add it to the main game loading before menu is shown".
    const st = this._bay();
    if (st) {
      this._paintShowroom();
      st.setWorld(this.settings.get('car') || 0, true);
      st.warm();
      this._carFaces(true);
    }
  }
  get cupOpen() {
    return this.current === this.screens.cup;
  }
  /** Is a screen open that shows a chosen circuit behind it (a cup's rounds, or the course select)? */
  get placeOpen() {
    return this.current === this.screens.cup || this.current === this.screens.setup;
  }
  /** The circuit behind the menu has changed: ring its round. */
  previewShown(trackId) {
    const cup = CUPS.find((c) => c.id === this._cupId);
    if (!cup || !this.cupBody) return;
    this._pvShown = performance.now();
    const at = cup.tracks.indexOf(trackId);
    this.cupBody.querySelectorAll('.round').forEach((r) => r.classList.toggle('previewing', +r.dataset.i === at));
  }
  /** Once a frame in the menus: while a cup is open, keep the next of its rounds building in the background; they take turns, in order. */
  tickCup() {
    if (!this.cupOpen || !this._cupId || this.h.previewing()) return;
    if (performance.now() - (this._pvShown || 0) < 3000) return; // let the one that has just arrived have the machine to itself for a moment
    const cup = CUPS.find((c) => c.id === this._cupId),
      at = cup.tracks.indexOf(this.h.trackId());
    this.h.preview(cup.tracks[(at + 1) % cup.tracks.length], at < 0 ? 0 : 5);
  }
  _trackCard(id) {
    const d = TRACKS[id],
      r = ((this.settings.get('records') || {}).tracks || {})[id] || {};
    return `<div class="tc" style="--c1:${d.colors[0]};--c2:${d.colors[1]}">${outlineSVG(this.h.outline(id), 4)}<div><small>${d.place}</small><b>${d.name}</b><span>Best lap <i>${fmtTime(r.bestLap)}</i></span><span>Best finish <i>${r.bestPos ? ord(r.bestPos) : '—'}</i></span></div></div>`;
  }

  /** Under the main menu's buttons: the camera toggle and nothing else (best laps and scores belong with the circuits and the cups). */
  _refreshRecords() {
    this.recEl.innerHTML = `<div class="camtoggle" role="button" title="Change driving camera (C)">Camera<b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2.5h6L17 7h3a1.5 1.5 0 011.5 1.5v9A1.5 1.5 0 0120 19H4a1.5 1.5 0 01-1.5-1.5v-9A1.5 1.5 0 014 7zm8 2.2a3.8 3.8 0 100 7.6 3.8 3.8 0 000-7.6z" fill="currentColor" fill-rule="evenodd"/></svg>${CAMERAS[this.settings.get('camera')] || 'Chase'}</b></div><canvas class="menucar" role="button" title="Garage"></canvas>`;
    // your car as it stands in the garage, burners lit, turning. One model shared with the podium, repainted as it is drawn
    const mc = this.recEl.querySelector('canvas.menucar'),
      model = mc && this._car();
    if (model) {
      const v = this.trophies.attach(mc, model.group, CAR_POD, 0.6);
      if (v)
        v.onFrame = (dt, t) => {
          model.setPaint(this.settings.get('paint'));
          const d = this.settings.get('car') || 0;
          if (model.design !== d) model.setDesign(d);
          this._burners(model, t);
        };
    }
  }
  /** Step to the next driving camera. On the main menu this is the camera icon, or C / Y. */
  cycleCamera() {
    const order = Object.keys(CAMERAS),
      v = order[(order.indexOf(this.settings.get('camera')) + 1) % order.length];
    this.settings.set('camera', v);
    this.h.camera(v);
    this.h.sound('move');
    this._refreshRecords();
  }

  /** Brief message along the bottom edge, visible over menus and the race alike. */
  toast(text, seconds = 4) {
    const t = this.toastEl;
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), seconds * 1000);
  }

  // ── loading ───────────────────────────────────────────────────────────
  /** Put the loading screen up for a circuit. The first one of a session keeps the big logo. */
  showLoading(def, first) {
    const L = this.screens.loading.el,
      t = this.loadTrackEl;
    L.classList.toggle('travel', !first);
    L.style.setProperty('--c1', def.colors[0]);
    L.style.setProperty('--c2', def.colors[1]);
    t.children[0].textContent = def.place;
    t.children[1].textContent = def.name;
    t.children[2].textContent = ''; // (names only: the owner, 14 December: "I need level descriptions cut, names only, and loading tips removed … say less, intuitive ui, obvious things are cluttering the screen")
    this.startPrompt.classList.add('hidden');
    this.loadTip.innerHTML = ''; // (no loading tips)
    this.loadBar.style.width = '0%';
    this.loadLabel.textContent = 'Warming up';
    L.classList.add('show');
  }
  setLoading(p, label) {
    this.loadBar.style.width = `${Math.round(p * 100)}%`;
    if (label) this.loadLabel.textContent = label;
  }
  loadingReady(onStart) {
    this.loadLabel.textContent = 'Ready';
    this.loadBar.style.width = '100%';
    this.startPrompt.classList.remove('hidden');
    this.startPrompt.textContent = this.touchCapable ? 'Tap to start' : 'Press any key to start';
    const go = () => {
      window.removeEventListener('keydown', go);
      window.removeEventListener('pointerdown', go);
      onStart();
    };
    window.addEventListener('keydown', go);
    window.addEventListener('pointerdown', go);
    this._gpStart = onStart;
  }
  hideLoading() {
    this.screens.loading.el.classList.remove('show');
  }

  // ── HUD ───────────────────────────────────────────────────────────────
  _buildHud() {
    const h = el('div');
    h.id = 'hud';
    {
      // LESS ON THE SCREEN (the owner, a still of a race with crosses through it: "a lot of this ui can go .. the 'trick' popups in
      // middle of screen we are just driving this ain't a trick game.. the combo popups and score top right who cares about
      // scores it is about placement.. the 'boost L shift' reminder info is just garbage people know thier controls .. you
      // could add the word boost into the boost meter; the list of players bottom left can go who cares"). Gone from the
      // race: the stunt feed, the score, the combo, the standings list, the boost key reminder. The meter says BOOST itself.
      const st = document.createElement('style');
      st.textContent =
        '#hud #feed,#hud #score,#hud #combo,#hud #order,#hud #boostlbl,#hud #announce .s{display:none!important}' +
        '#hud #boostbar{position:relative}' +
        "#hud #boostbar::after{content:'BOOST';position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-size:10px;line-height:1;letter-spacing:.34em;font-weight:700;color:#fff;mix-blend-mode:difference;pointer-events:none}";
      document.head.appendChild(st);
    }
    this.hud = h;
    this.root.appendChild(h);
    h.innerHTML = `
      <div class="hud-tl">
        <div class="plate" id="pos"><span class="lbl">Position</span><span class="big"><span id="posn">8</span><small id="post">/8</small></span></div>
        <div class="plate"><span class="lbl">Lap</span><span class="big"><span id="lapn">1</span><small id="lapt">/2</small></span></div>
      </div>
      <div class="hud-tc"><div id="timer">0:00.000</div><div id="laptimes"></div><div id="district"></div></div>
      <div class="hud-tr"><canvas id="minimap" width="220" height="220"></canvas><div id="score"><small>SCORE</small><span id="scoren">0</span></div><div id="combo"></div></div>
      <div class="hud-bl"><div id="slip">Slipstream ›››</div><div id="order"></div></div>
      <div class="hud-br"><div id="speed">0</div><div id="unit">KM/H</div><div id="boostbar"><b></b></div><div id="drift"><b></b></div><div id="boostlbl">BOOST · SHIFT</div></div>
      <div id="feed"></div>
      <div id="announce"><div class="n"></div><div class="s"></div></div>
      <div id="count"></div><div id="warn">WRONG WAY</div><div id="lapflash"></div>
      <div id="touch"><div data-touch="left"><i class="tri l"></i></div><div data-touch="right"><i class="tri r"></i></div><div data-touch="boost">BOOST</div><div data-touch="drift">DRIFT</div><div data-touch="brake">BRK</div></div>`;
    const q = (s) => h.querySelector(s);
    this.e = {
      posn: q('#posn'),
      post: q('#post'),
      lapn: q('#lapn'),
      lapt: q('#lapt'),
      timer: q('#timer'),
      laptimes: q('#laptimes'),
      district: q('#district'),
      map: q('#minimap'),
      scoren: q('#scoren'),
      combo: q('#combo'),
      slip: q('#slip'),
      order: q('#order'),
      speed: q('#speed'),
      unit: q('#unit'),
      boost: q('#boostbar'),
      boostFill: q('#boostbar b'),
      drift: q('#drift'),
      driftFill: q('#drift b'),
      boostlbl: q('#boostlbl'),
      feed: q('#feed'),
      ann: q('#announce'),
      annN: q('#announce .n'),
      annS: q('#announce .s'),
      count: q('#count'),
      warn: q('#warn'),
      lapflash: q('#lapflash'),
      touch: q('#touch'),
      pos: q('#pos'),
    };
    this._c = {};
    this._annT = 0;
    this._lapT = 0;
    this._orderT = 0;
  }
  _set(key, node, value) {
    if (this._c[key] !== value) {
      this._c[key] = value;
      node.textContent = value;
    }
  }

  showHud(on) {
    this.hud.classList.toggle('show', on);
    if (on && this.touchCapable) this.e.touch.classList.add('on');
  }

  buildMinimap(track) {
    const b = track.bounds,
      pad = 14,
      S = 220;
    const sc = Math.min((S - pad * 2) / (b.maxX - b.minX), (S - pad * 2) / (b.maxZ - b.minZ));
    const ox = (S - (b.maxX - b.minX) * sc) / 2,
      oz = (S - (b.maxZ - b.minZ) * sc) / 2;
    this.mapXf = (x, z) => [ox + (x - b.minX) * sc, oz + (z - b.minZ) * sc];
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.lineJoin = g.lineCap = 'round';
    const path = () => {
      g.beginPath();
      for (let i = 0; i <= track.count; i += 3) {
        const k = (i % track.count) * 3;
        const [x, y] = this.mapXf(track.pos[k], track.pos[k + 2]);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
    };
    g.strokeStyle = 'rgba(26,14,22,.75)';
    g.lineWidth = 9;
    path();
    g.stroke();
    g.strokeStyle = '#fff4e0';
    g.lineWidth = 3.5;
    path();
    g.stroke();
    // the other ways round, thinner (the ones nobody is told about are not drawn)
    for (const r of track.routes || []) {
      if (r.secret || r.under) continue;
      g.beginPath();
      for (let i = 0; i < r.count; i += 3) {
        const [x, y] = this.mapXf(r.pos[i * 3], r.pos[i * 3 + 2]);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.strokeStyle = 'rgba(26,14,22,.75)';
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = '#ffc247';
      g.lineWidth = 1.8;
      g.stroke();
    }
    const [sx, sy] = this.mapXf(track.pos[62 * 3], track.pos[62 * 3 + 2]);
    g.fillStyle = '#ff4fa3';
    g.fillRect(sx - 6, sy - 2, 12, 4);
    this.mapBase = c;
    this.mapCtx = this.e.map.getContext('2d');
  }

  /** Per-frame HUD refresh. Text nodes only change when their value does. */
  updateHud(dt, race, districtName) {
    const e = this.e,
      p = race.player,
      S = this.settings;
    const mph = S.get('units') === 'mph';
    const v = Math.abs(p.speed) * DISPLAY_SPEED_SCALE * (mph ? 0.621371 : 1);
    this._set('speed', e.speed, String(Math.round(v)));
    this._set('unit', e.unit, mph ? 'MPH' : 'KM/H');
    // NOTHING HERE TOUCHES THE PAGE UNLESS WHAT IT SHOWS HAS CHANGED (the review of 11 December: this was a tenth of the
    // script of a frame, most of it strings made and thrown away: the bindings merged afresh, the score put into words,
    // three lap times formatted, sixty times a second, to write what was already written).
    const c = this._c,
      flag = (k, el, cls, on) => {
        if (c[k] !== on) {
          c[k] = on;
          el.classList.toggle(cls, on);
        }
      };
    flag('fBoost', e.speed, 'boost', !!(p.boosting || p.launching));
    const bf = Math.round(p.boost * 500);
    if (c.bf !== bf) {
      c.bf = bf;
      e.boostFill.style.transform = `scaleX(${(bf / 500).toFixed(3)})`;
    }
    flag('fOn', e.boost, 'on', !!p.boosting);
    {
      const df = p.drifting ? Math.round(p.driftCharge * 100) : -1,
        dc = !p.drifting ? '' : 'on ' + (p.driftCharge >= 1 ? 'l3' : p.driftCharge >= 0.6 ? 'l2' : '');
      if (c.df !== df && df >= 0) e.driftFill.style.transform = `scaleX(${(df / 100).toFixed(2)})`;
      c.df = df;
      if (c.dc !== dc) {
        c.dc = dc;
        e.drift.className = dc;
      }
    }
    const race_ = race.mode === 'race';
    flag('fPos', e.pos, 'hidden', !race_);
    if (race_) {
      this._set('posn', e.posn, String(race.position));
      this._set('post', e.post, '/' + (race.rivals.length + 1));
    }
    this._set('lapn', e.lapn, String(Math.min(race.laps, race.lap + 1)));
    this._set('lapt', e.lapt, '/' + race.laps);
    this._set(
      'timer',
      e.timer,
      fmtTime(race.mode === 'timeattack' ? race.lapTime : race.state === 'finished' ? race.finishTime : race.time).replace('--:--.---', '0:00.000'),
    ); // (the clock stops on the line: the race's own goes on, for the cars still out there)
    if ((this._ltT = (this._ltT || 0) - dt) <= 0) {
      this._ltT = 0.1;
      const lt =
        race.mode === 'timeattack'
          ? `BEST <b>${fmtTime(race.bestLap)}</b>`
          : `LAP ${fmtTime(race.state === 'finished' ? race.lastLap : race.lapTime)}${isFinite(race.bestLap) ? ` · BEST <b>${fmtTime(race.bestLap)}</b>` : ''}`;
      if (c.lt !== lt) {
        c.lt = lt;
        e.laptimes.innerHTML = lt;
      }
      // (the name of the boost key: it changes when the player picks up a pad or rebinds, and a tenth of a second late is soon enough)
      const b = mergeBinds(S.get('binds'));
      this._set(
        'boostlbl',
        e.boostlbl,
        this.touchCapable ? 'BOOST' : 'BOOST · ' + (this.h.device() === 'gamepad' ? padName(b.pad.boost) : keyName(b.keys.boost[0])).toUpperCase(),
      );
    }
    this._set('district', e.district, districtName || '');
    if (c.scoreN !== race.stunts.score) {
      c.scoreN = race.stunts.score;
      this._set('score', e.scoren, race.stunts.score.toLocaleString());
    }
    if (c.comboN !== race.stunts.combo) {
      c.comboN = race.stunts.combo;
      this._set('combo', e.combo, race.stunts.combo > 1 ? `COMBO ×${race.stunts.combo}` : '');
    }
    flag('fSlip', e.slip, 'on', race.slip > 0.3);
    flag('fWarn', e.warn, 'show', race.wrongWay > 1.2);
    if (this._annT > 0) {
      this._annT -= dt;
      if (this._annT <= 0) e.ann.classList.remove('show');
    }
    if (this._lapT > 0) {
      this._lapT -= dt;
      if (this._lapT <= 0) e.lapflash.classList.remove('show');
    }

    // running order (a few times a second)
    this._orderT -= dt;
    if (race_ && this._orderT <= 0) {
      this._orderT = 0.5;
      const st = race.standings(),
        me = st.findIndex((x) => x.isPlayer);
      const from = Math.max(0, Math.min(st.length - 4, me - 1));
      e.order.innerHTML = st
        .slice(from, from + 4)
        .map((x, i) => `<div class="${x.isPlayer ? 'me' : ''}">${from + i + 1} ${x.name}</div>`)
        .join('');
    } else if (!race_ && this._c.order !== '') {
      this._c.order = '';
      e.order.innerHTML = '';
    }

    // minimap: 20 Hz is plenty
    if ((this._mapT = (this._mapT || 0) - dt) > 0) return;
    this._mapT = 0.05;
    const g = this.mapCtx;
    g.clearRect(0, 0, 220, 220);
    g.drawImage(this.mapBase, 0, 0);
    for (const r of race.rivals) {
      const [x, y] = this.mapXf(r.px, r.pz);
      g.fillStyle = '#35e0ff';
      g.beginPath();
      g.arc(x, y, 3.6, 0, 6.3);
      g.fill();
    }
    const [x, y] = this.mapXf(p.px, p.pz);
    g.fillStyle = '#1a1016';
    g.beginPath();
    g.arc(x, y, 7.5, 0, 6.3);
    g.fill();
    g.fillStyle = '#ffc247';
    g.beginPath();
    g.arc(x, y, 5.2, 0, 6.3);
    g.fill();
  }

  popStunt(f) {
    const feed = this.e.feed;
    while (feed.children.length >= 3) feed.removeChild(feed.firstChild);
    const d = el(
      'div',
      `pop t${f.tier || 1}`,
      `<div class="t">${f.title}</div><div class="p">+${f.points.toLocaleString()}${f.combo > 1 ? ` · ×${f.combo}` : ''}${f.detail ? ` · ${f.detail}` : ''}</div>`,
    );
    feed.appendChild(d);
    setTimeout(() => {
      if (d.parentNode) d.parentNode.removeChild(d);
    }, 2300);
  }
  /** Under water: a blue cast over the picture, faded in and out by the stylesheet. */
  setWet(on) {
    if (on === this._wet) return;
    this._wet = on;
    if (!this._wetEl) {
      this._wetEl = document.createElement('div');
      this._wetEl.className = 'wet';
      document.getElementById('game').after(this._wetEl);
    }
    this._wetEl.classList.toggle('on', !!on);
  }
  announce(name, sub, time = 2.4, big = false) {
    const e = this.e;
    e.annN.textContent = name.toUpperCase();
    e.annS.textContent = sub || '';
    e.ann.classList.toggle('big', big);
    e.ann.classList.add('show');
    this._annT = time;
  }
  countdown(text) {
    const c = this.e.count;
    c.textContent = text;
    c.classList.remove('tick');
    void c.offsetWidth;
    c.classList.add('tick');
  }
  lapFlash(text) {
    const l = this.e.lapflash;
    l.innerHTML = text;
    l.classList.add('show');
    this._lapT = 3.2;
  }
  clearHud() {
    this.e.feed.innerHTML = '';
    this.e.ann.classList.remove('show');
    this.e.lapflash.classList.remove('show');
    this.e.warn.classList.remove('show');
    this._c.fWarn = false; // (updateHud writes only what has changed: tell it this has)
    this.e.count.classList.remove('tick');
  }

  showResults(race, records, ctx = {}) {
    const st = race.finalStandings || race.standings(),
      s = race.stunts;
    const pos = race.position,
      ta = race.mode === 'timeattack',
      name = ctx.track ? ctx.track.name : '';
    const head = ta
      ? `<div class="result-pos">${fmtTime(race.bestLap)}</div><div class="result-sub">Best lap · ${name}${records.newLap ? '<span class="new">New record!</span>' : ''}</div>`
      : `<div class="result-pos">${ord(pos)}</div><div class="result-sub">${pos === 1 ? `Winner · ${name}` : pos <= 3 ? `On the podium · ${name}` : name}${records.newPos ? '<span class="new">Personal best!</span>' : ''}</div>`;
    const stats = `<div class="stats"><div>Race time<b>${fmtTime(race.finishTime)}</b></div><div>Best lap<b>${fmtTime(race.bestLap)}</b>${records.newLap && !ta ? '<span class="new">Record</span>' : ''}</div><div>Stunt score<b>${s.score.toLocaleString()}</b>${records.newScore ? '<span class="new">Record</span>' : ''}</div>
      <div>Longest air<b>${s.best.air.toFixed(1)} s</b></div><div>Top speed<b>${Math.round(s.best.speed * (this.settings.get('units') === 'mph' ? 0.621371 : 1))}</b></div><div>Best combo<b>×${s.best.combo}</b></div></div>`;
    const table = ta
      ? ''
      : `<div class="table">${st.map((x, i) => `<div class="${x.isPlayer ? 'me' : ''}"><span class="no">${i + 1}</span>${this._carImg(this.h.paintOf(x), this.h.carOf(x))}<span class="nm">${x.name}</span><span>${x.finished ? fmtTime(x.time) : '+' + Math.max(0.1, (x.est || 0) - race.finishTime).toFixed(1) + 's'}</span></div>`).join('')}</div>`;
    this.resultBody.innerHTML = '<canvas class="chq"></canvas>' + head + stats + table;
    this.open('results', true);
    wavingFlag(this.resultBody.querySelector('canvas.chq'));
  }

  /**
   * After a cup race, one screen: where you finished, then two tables on tabs. This race's order shows first, and after a
   * moment it turns over by itself to the championship, which is the one that counts. Rows arrive one after another, and
   * the cars in them turn together.
   */
  showStandings({ pos, order, track, newLap, cup, round, rounds, table, next, max }) {
    const sc = this.screens.standings,
      live = this.trophies.available && !!this._car();
    sc.col.querySelector('h2.title').textContent = cup.name;
    const medal = ['', 'g', 's', 'b'];
    const car = (r) =>
      `<span class="st-car" data-paint="${r.paint}" data-car="${r.car}">${live ? '' : `<span class="st-chip" style="background:linear-gradient(135deg, ${(r.chip || ['#888', '#444'])[0]} 58%, ${(r.chip || ['#888', '#444'])[1]} 58%)"></span>`}</span>`;
    const raceRows = order
      .map(
        (r, i) => `<div class="st-row rc${r.isPlayer ? ' me' : ''}" style="--d:${i * 80}ms">
        <span class="st-rank ${medal[i + 1] || ''}">${i + 1}</span>${car(r)}
        <span class="st-name">${r.name}</span>
        <span class="st-time">${r.finished ? fmtTime(r.time) : '+' + r.gap.toFixed(1) + 's'}</span>
        <span class="st-gain">+${r.pts}</span></div>`,
      )
      .join('');
    const rows = table
      .map((r, i) => {
        const move = r.was ? r.was - r.rank : 0;
        const before = ((r.total - r.gained) / max) * 100,
          now = (r.total / max) * 100;
        return `<div class="st-row${r.isPlayer ? ' me' : ''}" style="--d:${i * 80}ms">
        <span class="st-rank ${medal[r.rank] || ''}">${r.rank}</span>
        <span class="st-move ${move > 0 ? 'up' : move < 0 ? 'down' : ''}">${move > 0 ? '<i class="tri u"></i>' + move : move < 0 ? '<i class="tri d"></i>' + -move : r.was ? '–' : ''}</span>${car(r)}
        <span class="st-name">${r.name}</span>
        <span class="st-bar"><b data-w="${now.toFixed(1)}" data-from="${before.toFixed(1)}" style="width:${before.toFixed(1)}%"></b></span>
        <span class="st-gain">+${r.gained}</span>
        <span class="st-total">${r.total}</span></div>`;
      })
      .join('');
    this.standBody.innerHTML = `<div class="st-top"><canvas class="chq"></canvas><div class="result-pos">${ord(pos)}</div><div class="st-head">${track.name} · race ${round} of ${rounds}<span class="pips">${Array.from({ length: rounds }, (_, i) => `<i class="${i < round ? 'on' : ''}"></i>`).join('')}</span>${newLap ? '<span class="new">Lap record!</span>' : ''}</div></div>
      <div class="st-tabs"><span class="st-tab" data-tab="race">This race</span><span class="st-tab" data-tab="gp">Grand Prix</span></div>
      <div class="st-rows" data-pane="race">${raceRows}</div><div class="st-rows" data-pane="gp" hidden>${rows}</div>
      <div class="st-next">${next ? `Next · <b>${next.name}</b> · ${next.place}` : 'That was the last race. To the podium.'}</div>`;
    sc.items[0].row.firstChild.textContent = next ? 'Next race' : 'Award ceremony';
    this.standBody.querySelectorAll('.st-tab').forEach((t) =>
      t.addEventListener('click', () => {
        this.h.sound('move');
        this._standTab(t.dataset.tab, true);
      }),
    );
    sc.onSide = (d) => {
      this.h.sound('move');
      this._standTab(d < 0 ? 'race' : 'gp', true);
    };
    this.open('standings', true);
    wavingFlag(this.standBody.querySelector('canvas.chq'));
    this._standTab('race');
    clearTimeout(this._tabTimer);
    this._tabTimer = setTimeout(() => {
      if (this.current === sc && this._tab === 'race') this._standTab('gp');
    }, 4600);
    // the cars: one model, drawn into each row, every one at the same angle
    if (live) {
      const model = this._car();
      const slots = [...this.standBody.querySelectorAll('.st-car')].map((el) => {
        const row = el.closest('.st-row'),
          paint = +el.dataset.paint,
          design = +el.dataset.car;
        return {
          el,
          prepare: () => {
            model.setPaint(paint);
            if (model.design !== design) model.setDesign(design);
            model.flames.visible = false;
          },
          scale: () => +getComputedStyle(row).opacity,
        };
      });
      this.trophies.board(this.standBody, slots, model.group, CAR_ROW);
    }
  }
  /** Turn the results screen to one of its tables. `byHand` stops it turning over by itself. */
  _standTab(name, byHand = false) {
    if (byHand) clearTimeout(this._tabTimer);
    if (this._tab === name && byHand) return;
    this._tab = name;
    this.standBody.querySelectorAll('.st-tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === name));
    this.standBody.querySelectorAll('.st-rows').forEach((p) => {
      p.hidden = p.dataset.pane !== name;
    });
    // the championship bars grow from last round's totals to this round's each time the table is shown
    if (name === 'gp') {
      const bars = [...this.standBody.querySelectorAll('.st-bar b')];
      for (const b of bars) {
        b.style.transition = 'none';
        b.style.width = b.dataset.from + '%';
      }
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          for (const b of bars) {
            b.style.transition = '';
            b.style.width = b.dataset.w + '%';
          }
        }),
      );
    }
  }

  /** The ceremony: the trophy you earned (or did not), and the top three. */
  showPodium({ cup, table, rank, improved }) {
    const top = table.slice(0, 3),
      me = table.find((r) => r.isPlayer);
    const title = rank <= 3 ? `${CUP_NAMES[rank]} cup` : `${ord(rank)} overall`;
    const sub = rank === 1 ? `${cup.name} champion` : rank <= 3 ? `${cup.name} · on the podium` : `${cup.name} · no trophy this time`;
    const live = this.trophies.available && !!this._car();
    const step = (r, n) =>
      r
        ? `<div class="step s${n}${r.isPlayer ? ' me' : ''}">${live ? `<canvas class="podcar" data-paint="${r.paint}" data-car="${r.car}" data-n="${n}"></canvas>` : `<span class="st-chip" style="background:linear-gradient(135deg, ${r.chip[0]} 58%, ${r.chip[1]} 58%)"></span>`}<b>${r.name}</b><small>${r.total} pts</small><div class="block">${n}</div></div>`
        : '';
    this.podBody.className = 'podium rank' + Math.min(rank, 4);
    const tier = rank <= 3 ? rank : 0;
    this.podBody.innerHTML = `<div class="award"><div class="rays"></div><div class="tslot">${this._trophy(cup, tier, 'big')}</div></div>
      <div class="pod-title">${title}</div><div class="pod-sub">${sub} · ${me.total} points${improved ? '<span class="new">New best!</span>' : ''}</div>
      <div class="steps">${step(top[1], 2)}${step(top[0], 1)}${step(top[2], 3)}</div>`;
    this.open('podium', true);
    this._mountTrophies(this.podBody);
    // the three cars turn on their steps (one model, repainted for each as it is drawn), the winner's with its burners lit
    if (live) {
      const model = this._car();
      this.podBody.querySelectorAll('canvas.podcar').forEach((c, i) => {
        const paint = +c.dataset.paint,
          design = +c.dataset.car,
          first = c.dataset.n === '1';
        const v = this.trophies.attach(c, model.group, CAR_POD, i * 2.1);
        if (v)
          v.onFrame = (dt, t) => {
            model.setPaint(paint);
            if (model.design !== design) model.setDesign(design);
            if (first) this._burners(model, t);
            else model.flames.visible = false;
          };
      });
    }
    // and the sky behind them
    const sc = this.screens.podium;
    if (!this._fxEl) {
      this._fxEl = document.createElement('canvas');
      this._fxEl.className = 'celebrate';
      sc.el.insertBefore(this._fxEl, sc.el.firstChild);
    } else {
      const old = this._fxEl;
      this._fxEl = document.createElement('canvas');
      this._fxEl.className = 'celebrate';
      old.replaceWith(this._fxEl);
    }
    celebrate(this._fxEl, { tier, colors: cup.colors });
  }
}
export { ord, RIVAL_NAMES };
