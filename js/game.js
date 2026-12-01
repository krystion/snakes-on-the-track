import { Scene3D, THREE } from './scene.js';
import { Snake } from './snake.js';
import { Sound } from './audio.js';
import { load, save, newPlayer } from './store.js';
import { Learner, rng, makeQueue, groupSizes, babyLetters, freeTarget, cleanWords } from './learn.js';
import {
  STOPS, WORLDS, BOSSES, ROWS, FINGER, FINGER_NAME, FINGER_COLOR, keysUpTo, CHEERS, BIG_CHEERS, CART_PAINTS,
} from './data.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const OG = params.has('og');
const GEM_SVG = '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/></svg>';
const STAR_SVG = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2l7.2-.8z" fill="#ffc800" stroke="#1b2333" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const STAR_OFF = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2l7.2-.8z" fill="#d6dce6" stroke="#1b2333" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const SHIELD_SVG = '<svg viewBox="0 0 34 38"><path d="M17 2l13 5v10c0 9-6 15-13 19C10 32 4 26 4 17V7z" fill="#1cb0f6" stroke="#1b2333" stroke-width="3" stroke-linejoin="round"/><path d="M17 9v20M10 15h14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/></svg>';
const WORLD_COLOR = ['#3fae47', '#e8873a', '#3a9be0', '#e8483b'];
const POWERS = ['freeze', 'shield', 'rainbow'];
const POWER_ICON = {
  freeze: '<svg viewBox="0 0 24 24"><g stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5"/></g></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8 3.2v6c0 5.3-3.6 8.6-8 10.3-4.4-1.7-8-5-8-10.3v-6z" fill="#fff"/><path d="M12 7v10M8 11h8" stroke="#1cb0f6" stroke-width="2.6" stroke-linecap="round"/></svg>',
  rainbow: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round"><path d="M3 18a9 9 0 0 1 18 0" stroke="#ff4b4b"/><path d="M6 18a6 6 0 0 1 12 0" stroke="#ffd23f"/><path d="M9 18a3 3 0 0 1 6 0" stroke="#58cc02"/></svg>',
};

const data = load();
const sound = new Sound();
let scene;
let player = null;
let learner = new Learner();
let state = 'boot';
let ride = null;
let timeScale = 1;
let frozen = false;
let titleSnakes = [];
let titleT = 0;
const keyEls = {};
let curNext = undefined;

function applySettings() {
  const s = data.settings;
  sound.sound = s.sound;
  sound.musicOn = s.music;
  sound.voice = s.voice;
  document.body.classList.toggle('nokeys', !s.keyboard);
  document.body.classList.toggle('nohands', !s.hands);
  document.body.classList.toggle('caps', s.caps);
  $('btnVoice').classList.toggle('off', !s.voice);
}

function persist() {
  if (player) player.learner = learner.toJSON();
  save(data);
}

function selectPlayer(id) {
  player = data.players.find(p => p.id === id) || null;
  data.current = player ? player.id : null;
  learner = new Learner(player ? player.learner : {});
  if (player && scene) {
    const paint = CART_PAINTS.find(p => p.id === player.paint) || CART_PAINTS[0];
    scene.setCartColor(paint.color);
    scene.setPets(player.pets.map(i => ({ colors: BOSSES[i].colors })));
  }
}

function addPlayer(name) {
  const p = newPlayer(name.trim().slice(0, 14) || `Player ${data.players.length + 1}`);
  data.players.push(p);
  selectPlayer(p.id);
  persist();
  return p;
}

function unlockedIndex() {
  if (!player) return 0;
  let i = 0;
  while (i < STOPS.length && player.stops[i] && player.stops[i].stars > 0) i++;
  return i;
}

function isOpen(i) {
  return data.settings.openAll || i <= unlockedIndex();
}

function playerKeys() {
  const i = clamp(unlockedIndex(), 0, STOPS.length - 1);
  const keys = keysUpTo(data.settings.openAll ? STOPS.length - 1 : i);
  return keys.filter(k => k !== ' ');
}

/* ---------- screens ---------- */

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
}

function setDeck(on) {
  const d = $('deck');
  if (d.hidden === !on) return;
  d.hidden = !on;
}

/* ---------- keyboard and hands ---------- */

function buildKeyboard() {
  const kb = $('kb');
  kb.innerHTML = '';
  ROWS.forEach(row => {
    const r = el('div', 'kr');
    row.forEach(k => {
      const b = el('button', 'key');
      b.type = 'button';
      b.tabIndex = -1;
      b.textContent = k;
      b.dataset.k = k;
      b.style.setProperty('--f', FINGER_COLOR[FINGER[k]]);
      if (k === 'f' || k === 'j') b.classList.add('home');
      r.append(b);
      keyEls[k] = b;
    });
    kb.append(r);
  });
  const sr = el('div', 'kr space');
  const sp = el('button', 'key');
  sp.type = 'button';
  sp.tabIndex = -1;
  sp.textContent = 'space';
  sp.dataset.k = ' ';
  sp.style.setProperty('--f', FINGER_COLOR.th);
  sr.append(sp);
  keyEls[' '] = sp;
  kb.append(sr);
  kb.addEventListener('pointerdown', e => {
    const b = e.target.closest('.key');
    if (!b) return;
    e.preventDefault();
    sound.unlock();
    onKey(b.dataset.k);
  });
}

function setUnlocked(keys) {
  for (const k in keyEls) keyEls[k].classList.toggle('locked', !keys.includes(k));
}

function setNext(k) {
  if (curNext === k) return;
  if (curNext != null && keyEls[curNext]) keyEls[curNext].classList.remove('next');
  curNext = k;
  if (k != null && keyEls[k]) keyEls[k].classList.add('next');
  updateHands(k);
  const h = $('hint');
  if (k == null) {
    h.innerHTML = '';
    return;
  }
  const f = FINGER[k];
  const fc = FINGER_COLOR[f];
  h.innerHTML = k === ' '
    ? `Tap the <b>space bar</b> with your <span class="fn" style="color:${fc}">thumb</span>`
    : `Press <b>${esc(k)}</b> with your <span class="fn" style="color:${fc}">${FINGER_NAME[f]}</span>`;
}

function flashKey(k, cls) {
  const e = keyEls[k];
  if (!e) return;
  e.classList.remove('hit', 'miss');
  void e.offsetWidth;
  e.classList.add(cls);
  clearTimeout(e._t);
  e._t = setTimeout(() => e.classList.remove(cls), 200);
}

const FINGERS_L = [
  ['lp', 8, 40, 17, 46], ['lr', 27, 20, 18, 62], ['lm', 47, 11, 19, 70], ['li', 68, 22, 18, 60],
];

function buildHands() {
  const make = (svg, mirror) => {
    const map = mirror ? { lp: 'rp', lr: 'rr', lm: 'rm', li: 'ri' } : null;
    let s = `<g${mirror ? ' transform="translate(120,0) scale(-1,1)"' : ''}>`;
    for (const [f0, x, y, w, h] of FINGERS_L) {
      const f = map ? map[f0] : f0;
      s += `<g class="fing" data-f="${f}" style="--fc:${FINGER_COLOR[f]}"><rect class="base" x="${x}" y="${y}" width="${w}" height="${h + 20}" rx="${w / 2}"/><circle class="tip" cx="${x + w / 2}" cy="${y + 9}" r="5" fill="${FINGER_COLOR[f]}"/></g>`;
    }
    s += '<path class="glove" d="M8 74 Q8 62 20 62 L82 62 Q92 62 92 74 L92 104 Q92 126 66 126 L32 126 Q8 126 8 104 Z"/>';
    s += `<g class="fing" data-f="th" style="--fc:${FINGER_COLOR.th}"><rect class="base" x="86" y="70" width="18" height="44" rx="9" transform="rotate(-38 95 112)"/></g>`;
    s += '</g>';
    svg.innerHTML = s;
  };
  make($('handL'), false);
  make($('handR'), true);
}

function updateHands(k) {
  const f = k == null ? null : FINGER[k];
  for (const g of document.querySelectorAll('.hand .fing')) {
    const on = f && (g.dataset.f === f || (f === 'th' && g.dataset.f === 'th' && g.closest('#handR')));
    g.classList.toggle('on', !!on);
  }
}

/* ---------- HUD ---------- */

function hudShields(n, max, popIndex = -1) {
  const box = $('shields');
  if (box.children.length !== max) {
    box.innerHTML = '';
    for (let i = 0; i < max; i++) box.insertAdjacentHTML('beforeend', SHIELD_SVG);
  }
  [...box.children].forEach((s, i) => {
    s.classList.toggle('lost', i >= n);
    if (i === popIndex) {
      s.classList.remove('pop');
      void s.getBoundingClientRect();
      s.classList.add('pop');
    }
  });
}

function hudGems(n) {
  $('gems').querySelector('b').textContent = n;
}

function hudDots(total, done) {
  const d = $('dots');
  if (d.children.length !== total) {
    d.innerHTML = '';
    for (let i = 0; i < total; i++) d.append(el('i'));
  }
  [...d.children].forEach((x, i) => x.classList.toggle('on', i < done));
}

function popText(x, y, text, cls = '') {
  const p = el('div', 'pop ' + cls);
  p.textContent = text;
  p.style.left = x + 'px';
  p.style.top = y + 'px';
  $('fxLayer').append(p);
  setTimeout(() => p.remove(), 950);
}

function flyGem(x, y, after) {
  const g = el('div', 'gemfly', GEM_SVG);
  g.style.left = x + 'px';
  g.style.top = y + 'px';
  $('fxLayer').append(g);
  const r = $('gems').getBoundingClientRect();
  const vr = $('view').getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    g.style.transform = `translate(${r.left - vr.left + 22 - x}px, ${r.top - vr.top + 16 - y}px) scale(.8)`;
  }));
  setTimeout(() => {
    g.remove();
    sound.gem();
    if (after) after();
  }, 640);
}

let comboTimer = 0;
function combo(text) {
  const c = $('combo');
  c.textContent = text;
  c.classList.add('on');
  clearTimeout(comboTimer);
  comboTimer = setTimeout(() => c.classList.remove('on'), 1300);
}

/* ---------- labels ---------- */

function labelHtml(text, typed) {
  let s = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const cls = i < typed ? 'd' : i === typed ? 'n' : '';
    if (c === ' ') s += `<span class="sp ${cls}"></span>`;
    else s += cls ? `<span class="${cls}">${esc(c)}</span>` : esc(c);
  }
  return s;
}

function makeLabel(e) {
  const l = el('div', 'lbl' + (e.boss ? ' boss' : ''));
  $('labels').append(l);
  e.label = l;
  e.labelKey = '';
  refreshLabel(e);
}

function refreshLabel(e) {
  if (!e.label) return;
  const key = e.text + '|' + e.typed;
  if (key !== e.labelKey) {
    e.label.innerHTML = (e.power ? `<span class="pw pw-${e.power}">${POWER_ICON[e.power]}</span>` : '') + labelHtml(e.text, e.typed);
    e.label.classList.toggle('power', !!e.power);
    e.labelKey = key;
    e.lw = e.label.offsetWidth;
    e.lh = e.label.offsetHeight;
  }
}

function removeLabel(e) {
  if (e.label) e.label.remove();
  e.label = null;
}

const tmpV = new THREE.Vector3();
const scr = { x: 0, y: 0, vis: false };

function updateLabels() {
  if (!ride) return;
  const list = [];
  for (const e of ride.entries) {
    if (!e.label) continue;
    const show = (e.state === 'emerge' || e.state === 'go' || e.state === 'boss') && e.text && !(e.boss && e.state !== 'boss');
    if (!show) {
      e.label.style.display = 'none';
      continue;
    }
    e.snake.headWorld(tmpV);
    tmpV.y += e.snake.R * e.snake.scaleAll * (e.boss ? 3.2 : 2.3);
    scene.project(tmpV, scr);
    if (!scr.vis) {
      e.label.style.display = 'none';
      continue;
    }
    const d = scene.camera.position.distanceTo(tmpV);
    const sc = e.boss ? clamp(1.5 - d * 0.02, 0.85, 1.25) : clamp(1.32 - d * 0.024, 0.68, 1.2);
    list.push({ e, x: scr.x, y: scr.y, sc, w: (e.lw || 60) * sc, h: (e.lh || 46) * sc });
  }
  list.sort((a, b) => b.e.p - a.e.p);
  for (let i = 0; i < list.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = list[j], b = list[i];
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 6 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 4) {
        b.y = a.y - (a.h + b.h) / 2 - 6;
      }
    }
  }
  for (const it of list) {
    const l = it.e.label;
    l.style.display = '';
    const lock = ride.lock === it.e;
    l.classList.toggle('lock', lock);
    l.style.zIndex = lock ? 5 : 1;
    l.style.transform = `translate(${it.x.toFixed(1)}px, ${(it.y - 12).toFixed(1)}px) translate(-50%, -100%) scale(${(it.sc * (lock ? 1.08 : 1)).toFixed(3)})`;
  }
}

function labelPoint(e) {
  e.snake.headWorld(tmpV);
  tmpV.y += e.snake.R * e.snake.scaleAll * 2;
  scene.project(tmpV, scr);
  return { x: scr.x, y: scr.y };
}

/* ---------- rides ---------- */

const UPV = new THREE.Vector3(0, 1, 0);

class Ride {
  constructor(o) {
    this.kind = o.kind;
    this.index = o.index ?? -1;
    this.stop = this.kind === 'stop' ? STOPS[this.index] : null;
    this.w = o.w ?? (this.stop ? this.stop.w : 0);
    this.world = WORLDS[this.w];
    this.seed = o.seed ?? ((Math.random() * 1e9) | 0);
    this.r = rng(this.seed);
    const sp = { gentle: 1.45, normal: 1, zippy: 0.72 }[data.settings.speed] || 1;
    this.speedMul = sp * (this.stop && this.stop.fast ? 0.78 : 1) * (this.stop && this.stop.safe ? 1.12 : 1);
    this.safe = data.settings.kind || !!(this.stop && this.stop.safe) || this.kind === 'custom';
    this.maxShields = 3;
    this.shields = 3;
    this.stats = { hits: 0, miss: 0, zapped: 0, bonks: 0, gems: 0, typeTime: 0, time: 0, bestStreak: 0 };
    this.entries = [];
    this.lock = null;
    this.lockAt = 0;
    this.lastHitAt = 0;
    this.retry = [];
    this.streak = 0;
    this.v = 0;
    this.clackD = 0;
    this.lastMissKey = null;
    this.missCount = 0;
    this.bossWords = null;
    this.level = o.level || 0;
    this.lap = o.lap || 0;
    this.carry = o.carry || null;
    this.recent = [];

    let groups = [];
    if (this.kind === 'stop') {
      const q = makeQueue(this.index, learner, this.r, { recent: player.rides.slice(-3).flatMap(x => x.words || []) });
      this.allowed = keysUpTo(this.index);
      if (this.stop.mode === 'boss') {
        const warm = babyLetters(3, this.allowed.filter(k => k !== ' '), learner, this.r);
        groups = [[warm[0]], [warm[1], warm[2]]];
        this.bossWords = q;
      } else {
        const sizes = groupSizes(q.length, this.stop.mode, this.r);
        let k = 0;
        for (const n of sizes) {
          groups.push(q.slice(k, k + n));
          k += n;
        }
      }
      this.total = groups.flat().length + (this.bossWords ? this.bossWords.length : 0);
    } else if (this.kind === 'custom') {
      const list = data.custom.slice();
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(this.r() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      const q = list.slice(0, 12);
      const sizes = groupSizes(q.length, 'words', this.r);
      let k = 0;
      for (const n of sizes) {
        groups.push(q.slice(k, k + n));
        k += n;
      }
      this.allowed = Array.from(new Set(q.join('').split('')));
      this.total = q.length;
    } else {
      this.allowed = playerKeys();
      if (this.allowed.length < 2) this.allowed = keysUpTo(3);
      for (let i = 0; i < 9; i++) groups.push(null);
      this.total = 0;
    }
    this.groups = groups;
    this.ambS = groups.map((_, i) => 40 + i * 40);
    const last = this.ambS.length ? this.ambS[this.ambS.length - 1] : 0;
    this.bossS = this.bossWords ? last + 44 : null;
    const tail = this.bossWords ? this.bossS : last;
    this.endS = tail + (this.bossWords ? 70 : 64);
    const bridges = [[12, 26], [tail + (this.bossWords ? 42 : 34), tail + (this.bossWords ? 56 : 48)]];
    scene.build(this.world, { length: this.endS + 40 + 20, seed: this.seed, bridges, endS: this.endS });
    this.S0 = scene.sStart;
    this.s = this.S0;
    this.gi = 0;
    this.phase = 'intro';
    this.typedChars = 0;
    sound.playSong(this.w);
  }

  get name() {
    if (this.kind === 'stop') return this.stop.name;
    if (this.kind === 'custom') return 'My words';
    return 'Free ride';
  }

  begin() {
    this.phase = 'roll';
    this.goal = this.S0 + this.ambS[0];
    this.t0 = performance.now();
  }

  textsFor(g) {
    if (this.groups[g]) return this.groups[g];
    const n = this.level < 2 ? 1 : 1 + Math.floor(this.r() * Math.min(3, 1 + this.level / 3));
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = freeTarget(this.level, this.allowed, learner, this.r, this.recent);
      this.recent.push(t);
      if (this.recent.length > 12) this.recent.shift();
      out.push(t);
    }
    this.groups[g] = out;
    return out;
  }

  spawnGroup(g, atS) {
    const texts = this.textsFor(g).slice();
    if (g === this.groups.length - 1 && this.retry.length && !this.bossWords) texts.push(...this.retry.splice(0, 2));
    this.spawnTexts(texts, atS);
  }

  spawnTexts(texts, atS, o = {}) {
    let delay = 0;
    const n = texts.length;
    texts.forEach((text, k) => {
      let power = null;
      if (!o.baby && (this.kind !== 'stop' || this.index >= 2)) {
        this.powerCount = (this.powerCount || 0) + 1;
        if (this.powerCount % 6 === 4) power = POWERS[(this.powersGiven = (this.powersGiven || 0) + 1) % POWERS.length];
      }
      const e = this.makeEntry(text, k, n, atS, { ...o, power });
      e.delay = delay;
      delay += e.T * (n > 2 ? 0.42 : 0.5) + 0.4;
      this.entries.push(e);
    });
  }

  makeEntry(text, k, n, atS, o = {}) {
    const r = this.r;
    const ahead = (o.ahead ?? 15.5) + k * 2.8 + r() * 3;
    const fs = scene.trackFrame(atS + ahead);
    let lat = n === 1 ? (r() - 0.5) * 4.5 : ((k / (n - 1)) - 0.5) * 8.5 + (r() - 0.5) * 1.5;
    if (o.lat !== undefined) lat = o.lat;
    const start = fs.p.clone().addScaledVector(fs.side, lat);
    const fe = scene.trackFrame(atS + 3.4);
    const end = fe.p.clone().addScaledVector(fe.side, lat * 0.12);
    const cols = o.power ? [0xffd23f, 0xff8a00] : this.world.snakes[Math.floor(r() * this.world.snakes.length)];
    const hat = o.power ? 'none' : this.world.hats[Math.floor(r() * this.world.hats.length)];
    const small = !!o.baby;
    const snake = new Snake(scene.stage, {
      colors: cols, hat, grumpy: r() < 0.45,
      radius: small ? 0.3 : 0.42, length: small ? 3.6 : 5.4 + Math.min(2.4, text.length * 0.3),
      raise: 0.7, amp: 0.38,
    });
    snake.sink = 5;
    snake.pos.copy(start);
    const dir = end.clone().sub(start);
    dir.y = 0;
    snake.dir.copy(dir.normalize());
    const T = learner.approachTime(text, this.speedMul * (small ? 0.9 : 1));
    const kinds = this.world.id === 'jungle' || this.world.id === 'snow' ? ['hole', 'drop', 'hole'] : ['hole', 'hole', 'drop'];
    const e = {
      text, typed: 0, p: 0, T, snake, start, end, state: 'wait', t: 0, delay: 0,
      emerge: kinds[Math.floor(r() * kinds.length)], label: null, baby: small, power: o.power || null,
    };
    snake.group.visible = false;
    return e;
  }

  targetable(e) {
    if (!e || !e.text) return false;
    if (e.boss && this.babiesAlive) return false;
    return e.state === 'emerge' || e.state === 'go' || e.state === 'boss';
  }

  pickLock() {
    const t = this.entries.filter(e => this.targetable(e));
    let best = null;
    for (const e of t) {
      const pe = e.boss ? e.p * 0.85 : e.p;
      if (!best || pe > (best.boss ? best.p * 0.85 : best.p) + 0.001) best = e;
    }
    const cur = this.lock;
    if (cur && this.targetable(cur)) {
      if (cur.typed > 0) return;
      if (best && best !== cur && best.p > cur.p + 0.15 && !(best.boss)) this.setLock(best);
      return;
    }
    this.setLock(best);
  }

  setLock(e) {
    if (this.lock === e) return;
    this.lock = e;
    this.lockAt = performance.now();
    if (e) {
      sound.say(e.text);
      setNext(e.text[e.typed]);
    } else setNext(null);
  }

  key(k) {
    if (this.phase !== 'ambush' && this.phase !== 'boss' && this.phase !== 'roll') {
      return;
    }
    const t = this.lock;
    const expect = t ? t.text[t.typed] : null;
    if (t && k === expect) return this.hit(t, k);
    if (!t || t.typed === 0) {
      const alt = this.entries
        .filter(e => e !== t && this.targetable(e) && e.typed === 0 && e.text[0] === k)
        .sort((a, b) => b.p - a.p)[0];
      if (alt) {
        this.lock = alt;
        this.lockAt = performance.now();
        return this.hit(alt, k);
      }
    }
    if (!t) return;
    this.miss(t, k, expect);
  }

  hit(e, k) {
    const now = performance.now();
    learner.hit(k, now - Math.max(this.lastHitAt, this.lockAt));
    this.lastHitAt = now;
    e.typed++;
    this.stats.hits++;
    this.missCount = 0;
    flashKey(k, 'hit');
    sound.zap(e.typed, e.text.length);
    const head = e.snake.headWorld(new THREE.Vector3());
    head.y += e.snake.R * 0.4;
    scene.zap(head, this.streak >= 5 ? [0xff4b4b, 0xffc800, 0x58cc02, 0x1cb0f6][e.typed % 4] : 0xffe14d, e.boss ? 0.09 : 0.05);
    scene.particles.burst(head, e.boss ? 8 : 5, [0xffe14d, 0xffffff, 0x9ff3ff], { speed: 3, up: 1.5, size: e.boss ? 0.3 : 0.16, life: 0.5 });
    e.snake.flinch = e.boss ? 0.35 : 0.5;
    refreshLabel(e);
    if (e.typed >= e.text.length) {
      if (e.boss) this.bossWordDone(e);
      else this.defeat(e);
    } else {
      setNext(e.text[e.typed]);
    }
  }

  miss(e, k, expect) {
    this.stats.miss++;
    learner.miss(expect);
    sound.miss();
    flashKey(k, 'miss');
    if (e.label) {
      e.label.classList.remove('wob');
      void e.label.offsetWidth;
      e.label.classList.add('wob');
    }
    this.streak = 0;
    if (this.lastMissKey === expect) this.missCount++;
    else this.missCount = 1;
    this.lastMissKey = expect;
    if (this.missCount === 2) sound.say(expect, true);
  }

  defeat(e) {
    e.state = 'die';
    e.t = 0;
    learner.success();
    this.stats.zapped++;
    this.streak++;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak);
    this.typedChars += e.text.length;
    const gems = e.text.length >= 4 ? 2 : 1;
    this.stats.gems += gems;
    const pt = labelPoint(e);
    sound.poof();
    const head = e.snake.headWorld(new THREE.Vector3());
    scene.particles.burst(head, 22, [0xffe14d, 0xff7eb6, 0x9ff3ff, 0x7bd94a, 0xffffff], { speed: 5, up: 3, size: 0.24, life: 0.9 });
    const cheer = this.streak > 0 && this.streak % 5 === 0
      ? BIG_CHEERS[Math.floor(Math.random() * BIG_CHEERS.length)]
      : CHEERS[Math.floor(Math.random() * CHEERS.length)];
    popText(pt.x, pt.y - 20, cheer, this.streak % 5 === 0 ? 'big' : '');
    for (let i = 0; i < gems; i++) setTimeout(() => flyGem(pt.x, pt.y, () => hudGems(player.gems + this.stats.gems)), i * 120);
    if (this.streak >= 3) combo(`${this.streak} in a row!`);
    if (this.streak > 0 && this.streak % 5 === 0) {
      sound.cheer();
      sound.say(`${BIG_CHEERS[Math.floor(Math.random() * 3)]} ${player.name}!`);
    }
    removeLabel(e);
    if (this.lock === e) this.setLock(null);
    if (this.kind === 'stop' || this.kind === 'custom') hudDots(this.total, this.stats.zapped);
    else hudFree(this);
    if (e.power) this.applyPower(e, pt);
  }

  applyPower(e, pt) {
    if (e.power === 'freeze') {
      this.freezeT = 5;
      combo('Freeze! Snakes stop for 5 seconds');
      sound.say('Freeze!');
      [1568, 1319, 1175, 988, 784].forEach((f, i) => sound.tone(f, 0.18, 'sine', 0.08, null, i * 0.06));
      for (const x of this.entries) {
        if (x.state === 'go' || x.state === 'emerge' || x.state === 'boss') {
          x.snake.setFrozen(true);
          scene.particles.burst(x.snake.headWorld(new THREE.Vector3()), 14, [0xbfe9ff, 0xffffff, 0x7fd0ff], { speed: 2.5, up: 1, size: 0.22, gravity: 1 });
        }
      }
    } else if (e.power === 'shield') {
      if (this.shields < this.maxShields) {
        this.shields++;
        hudShields(this.shields, this.maxShields, this.shields - 1);
        combo('Extra shield!');
      } else {
        this.stats.gems += 5;
        hudGems(player.gems + this.stats.gems);
        combo('Shields full: +5 gems!');
      }
      sound.cheer();
      sound.say('Extra shield!');
    } else if (e.power === 'rainbow') {
      combo('Rainbow zap!');
      sound.say('Rainbow zap!');
      const cols = [0xff4b4b, 0xff9f1a, 0xffd23f, 0x58cc02, 0x1cb0f6, 0xb07bff];
      let i = 0;
      for (const x of this.entries.slice()) {
        if (x === e || x.boss || !(x.state === 'go' || x.state === 'emerge')) continue;
        const h = x.snake.headWorld(new THREE.Vector3());
        scene.zap(h, cols[i % cols.length], 0.08);
        i++;
        this.defeat(x);
      }
      [523, 659, 784, 1047, 1319].forEach((f, k) => sound.tone(f, 0.12, 'square', 0.07, null, k * 0.05));
    }
  }

  bonk(e) {
    this.stats.bonks++;
    learner.bonk();
    this.streak = 0;
    sound.bonk();
    scene.shake = 1;
    const lost = this.shields - 1;
    if (!(this.safe && this.shields <= 1)) this.shields = Math.max(0, this.shields - 1);
    hudShields(this.shields, this.maxShields, lost);
    const pt = labelPoint(e);
    popText(pt.x, pt.y, 'Bonk!', 'bad');
    if (!e.boss) {
      e.state = 'leave';
      e.t = 0;
      if (this.kind !== 'free') this.retry.push(e.text);
      removeLabel(e);
      if (this.lock === e) this.setLock(null);
    } else {
      e.p = 0.3;
    }
    if (this.shields <= 0 && !this.safe) {
      setTimeout(() => this.finish('out'), 900);
      this.phase = 'over';
    }
  }

  updateEntry(e, dt) {
    const sn = e.snake;
    e.t += dt;
    if (e.state === 'wait') {
      e.delay -= dt;
      if (e.delay <= 0) {
        e.state = 'emerge';
        e.t = 0;
        sn.group.visible = true;
        if (e.emerge === 'drop') {
          sn.sink = 0;
          sn.lift = 9;
          scene.particles.burst(e.start.clone().add(new THREE.Vector3(0, 9, 0)), 8, [0x58c94a, 0x3faa3a, 0xffffff], { speed: 2, up: 0, size: 0.2 });
        } else {
          sn.sink = sn.R * 8 + 1.5;
          const g = e.start.clone();
          g.y = scene.heightAt(g.x, g.z) + 0.2;
          scene.particles.burst(g, 12, [this.world.dirt, 0x6b4a2a, 0xffffff], { speed: 3, up: 3, size: 0.2, kind: 1 });
        }
        makeLabel(e);
      }
    } else if (e.state === 'emerge') {
      const d = e.emerge === 'drop' ? 0.7 : 0.6;
      const f = clamp(e.t / d, 0, 1);
      if (e.emerge === 'drop') {
        const b = f < 1 ? 9 * (1 - f * f) : 0;
        sn.lift = b + (f >= 1 ? 0 : Math.sin(f * Math.PI) * 0.3);
      } else {
        const ease = 1 - Math.pow(1 - f, 3);
        sn.sink = (sn.R * 8 + 1.5) * (1 - ease);
      }
      if (f >= 1) {
        sn.sink = 0;
        sn.lift = 0;
        e.state = 'go';
        e.t = 0;
      }
    } else if (e.state === 'go') {
      if (!frozen && this.phase !== 'over' && !(this.freezeT > 0)) {
        const slow = this.lock === e && e.typed > 0 ? 0.75 : 1;
        e.p += (dt / e.T) * slow;
      }
      sn.pos.lerpVectors(e.start, e.end, clamp(e.p, 0, 1));
      sn.raise = 0.55 + clamp(e.p, 0, 1) * 0.7;
      sn.wiggle = 2.4 + 3 / e.T * 4;
      if (e.p >= 1) this.bonk(e);
    } else if (e.state === 'die') {
      sn.spin += dt * 16;
      sn.lift += dt * 2.5;
      sn.scaleAll = Math.max(0.001, 1 - e.t / 0.45);
      if (e.t > 0.45) e.state = 'gone';
    } else if (e.state === 'leave') {
      const back = e.start.clone().sub(e.end).setY(0).normalize();
      sn.pos.addScaledVector(back, dt * 6);
      sn.flinch = 0;
      if (e.t > 0.6) {
        scene.particles.burst(sn.headWorld(new THREE.Vector3()), 14, [0xffffff, 0xd6dce6], { speed: 3, up: 2, size: 0.3, kind: 1 });
        sound.noise(0.2, 0.1, 1200, 300);
        e.state = 'gone';
      }
    }
    if (e.state !== 'gone' && e.state !== 'wait') sn.update(dt, (x, z) => scene.heightAt(x, z), scene.camera.position);
  }

  cleanup() {
    for (const e of this.entries) {
      if (e.state === 'gone') {
        e.snake.dispose();
        removeLabel(e);
      }
    }
    this.entries = this.entries.filter(e => e.state !== 'gone');
  }

  update(dt) {
    this.stats.time += dt;
    if (this.lock && (this.phase === 'ambush' || this.phase === 'boss' || this.phase === 'roll')) this.stats.typeTime += dt;
    if (this.freezeT > 0) {
      this.freezeT -= dt;
      if (this.freezeT <= 0) for (const x of this.entries) x.snake.setFrozen(false);
    }
    if (this.phase === 'roll' || this.phase === 'finale') {
      const rem = this.goal - this.s;
      const vmax = this.phase === 'finale' ? 13 : 11;
      const vStop = this.phase === 'finale' ? vmax : Math.sqrt(2 * 6 * Math.max(0, rem));
      this.v = Math.min(vmax, this.v + 7 * dt, vStop);
      this.s += this.v * dt;
      this.clackD += this.v * dt;
      if (this.clackD > 4.2) {
        this.clackD = 0;
        sound.clack();
      }
      if (this.phase === 'roll' && !this.spawned && rem < 11) {
        this.spawned = true;
        if (this.gi < this.groups.length) this.spawnGroup(this.gi, this.goal);
      }
      if (this.phase === 'roll' && rem < 0.03) {
        this.s = this.goal;
        this.v = 0;
        this.phase = this.atBoss ? 'boss' : 'ambush';
        if (this.atBoss) this.startBoss();
      }
      if (this.phase === 'finale' && this.s >= this.goal) this.finish('done');
    } else if (this.phase === 'ambush') {
      const alive = this.entries.some(e => e.state !== 'gone');
      if (!alive) this.afterGroup();
    } else if (this.phase === 'boss') {
      this.updateBoss(dt);
    }
    for (const e of this.entries) this.updateEntry(e, dt);
    this.cleanup();
    if (this.phase === 'ambush' || this.phase === 'boss' || (this.phase === 'roll' && this.entries.length)) this.pickLock();
    scene.speed = this.v;
    scene.setCamera(this.s, dt, { lookUp: this.phase === 'boss' ? 0.9 : 0 });
  }

  idle(dt) {
    for (const e of this.entries) {
      if (e.state !== 'wait' && e.state !== 'gone') e.snake.update(dt, (x, z) => scene.heightAt(x, z), scene.camera.position);
    }
    scene.setCamera(this.s, dt);
  }

  afterGroup() {
    this.gi++;
    this.spawned = false;
    if (this.kind === 'free') {
      this.level++;
      this.speedMul = Math.max(0.55, this.speedMul * 0.975);
    }
    if (this.gi >= this.groups.length && this.retry.length && !this.bossWords && this.kind !== 'free') {
      const texts = this.retry.splice(0, 3);
      this.spawnTexts(texts, this.s);
      popText(scene.w / 2, scene.h * 0.3, 'More snakes!', 'big');
      return;
    }
    if (this.gi < this.groups.length) {
      this.phase = 'roll';
      this.goal = this.S0 + this.ambS[this.gi];
    } else if (this.bossWords && !this.bossDone) {
      this.phase = 'roll';
      this.atBoss = true;
      this.goal = this.S0 + this.bossS;
    } else if (this.kind === 'free') {
      this.nextLap();
    } else {
      this.phase = 'finale';
      this.goal = this.S0 + this.endS;
      this.setLock(null);
    }
  }

  nextLap() {
    this.phase = 'lap';
    $('fade').classList.add('on');
    setTimeout(() => {
      const carry = { stats: this.stats, shields: this.shields, streak: this.streak };
      destroyRide();
      ride = new Ride({ kind: 'free', w: (this.w + 1) % WORLDS.length, level: this.level, lap: this.lap + 1, carry });
      ride.opts = { kind: 'free', w: 0 };
      ride.stats = carry.stats;
      ride.shields = carry.shields;
      ride.streak = carry.streak;
      ride.speedMul = this.speedMul;
      startHud(ride);
      ride.begin();
      $('fade').classList.remove('on');
    }, 380);
  }

  startBoss() {
    const b = BOSSES[this.stop.boss];
    this.bossI = 0;
    this.bossHp = this.bossWords.length;
    const fs = scene.trackFrame(this.s + 19);
    const fe = scene.trackFrame(this.s + 7);
    const sn = new Snake(scene.stage, {
      colors: b.colors, radius: 1.05, length: 15, segments: 44, hat: 'crown', boss: true, grumpy: true, raise: 1.05, amp: 1.1,
    });
    const crownGems = sn.hat.userData.gems;
    crownGems.forEach((g, i) => { g.visible = i < this.bossHp; });
    sn.pos.copy(fs.p);
    sn.dir.copy(fe.p.clone().sub(fs.p).setY(0).normalize());
    sn.sink = 18;
    const e = {
      text: '', typed: 0, p: 0, T: 10, snake: sn, start: fs.p.clone(), end: fe.p.clone(), state: 'rise', t: 0, boss: true, label: null,
    };
    this.boss = e;
    this.entries.push(e);
    makeLabel(e);
    sound.roar();
    scene.shake = 1.2;
    scene.particles.burst(fs.p.clone().setY(scene.heightAt(fs.p.x, fs.p.z) + 0.3), 30, [this.world.dirt, 0x6b4a2a, 0xffffff], { speed: 6, up: 5, size: 0.4, kind: 1 });
    $('bossBar').hidden = false;
    $('bossName').textContent = b.name;
    this.hpBar();
    sound.say(`Watch out! It's ${b.name}!`);
  }

  hpBar() {
    $('bossHp').style.width = `${(this.bossHp / this.bossWords.length) * 100}%`;
  }

  setBossWord() {
    const e = this.boss;
    e.text = this.bossWords[this.bossI];
    e.typed = 0;
    e.T = learner.approachTime(e.text, this.speedMul * 1.35);
    e.state = 'boss';
    refreshLabel(e);
  }

  updateBoss(dt) {
    const e = this.boss;
    if (!e) return;
    const sn = e.snake;
    e.t += dt;
    if (e.state === 'rise') {
      const f = clamp(e.t / 1.3, 0, 1);
      sn.sink = 18 * Math.pow(1 - f, 3);
      if (f >= 1) {
        sn.sink = 0;
        this.setBossWord();
      }
    } else if (e.state === 'boss') {
      const babies = this.entries.some(x => x.baby && x.state !== 'gone');
      this.babiesAlive = babies;
      if (babies && this.lock === e && e.typed === 0) this.setLock(null);
      if (!babies && !frozen && this.phase !== 'over') e.p += (dt / e.T) * (this.lock === e && e.typed > 0 ? 0.75 : 1);
      sn.pos.lerpVectors(e.start, e.end, clamp(e.p, 0, 1));
      sn.raise = 1 + Math.sin(e.t * 2) * 0.12;
      if (e.p >= 1) this.bonk(e);
    } else if (e.state === 'pause') {
      e.p = Math.max(0, e.p - dt * 0.6);
      sn.pos.lerpVectors(e.start, e.end, clamp(e.p, 0, 1));
      if (e.t > 0.7) {
        if (this.bossI === Math.floor(this.bossWords.length / 2) && !this.babiesSent) {
          this.babiesSent = true;
          const letters = babyLetters(2, this.allowed.filter(k => k !== ' '), learner, this.r);
          this.spawnTexts(letters, this.s, { baby: true, ahead: 10 });
          this.total += 2;
          hudDots(this.total, this.stats.zapped);
          sound.say('Baby snakes!');
        }
        this.setBossWord();
      }
    } else if (e.state === 'dizzy') {
      sn.spin = Math.sin(e.t * 7) * 0.5;
      sn.raise = Math.max(0.2, 1 - e.t * 0.4);
      if (Math.random() < dt * 8) {
        const h = sn.headWorld(new THREE.Vector3());
        h.y += sn.R * 2.5;
        scene.particles.burst(h, 2, [0xffe14d, 0xffffff], { speed: 1.5, up: 1, size: 0.3, gravity: 0, life: 0.8, kind: 0 });
      }
      if (e.t > 1.8) {
        e.state = 'shrink';
        e.t = 0;
      }
    } else if (e.state === 'shrink') {
      sn.scaleAll = Math.max(0.05, 1 - e.t / 0.6);
      sn.lift = e.t * 3;
      if (e.t > 0.6) {
        const h = sn.headWorld(new THREE.Vector3());
        scene.particles.burst(h, 60, [0xff4b4b, 0xffc800, 0x58cc02, 0x1cb0f6, 0xff7eb6, 0xffffff], { speed: 9, up: 6, size: 0.35, life: 1.6 });
        e.state = 'gone';
        removeLabel(e);
        this.boss = null;
        this.bossDone = true;
        $('bossBar').hidden = true;
        const bi = this.stop.boss;
        this.newPet = !player.pets.includes(bi);
        if (this.newPet) player.pets.push(bi);
        scene.setPets(player.pets.map(i => ({ colors: BOSSES[i].colors })));
        sound.fanfare();
        popText(scene.w / 2, scene.h * 0.35, `${BOSSES[bi].pet} joined your cart!`, 'big');
        sound.say(`You did it! ${BOSSES[bi].pet} is your friend now and rides in your cart!`);
        setTimeout(() => {
          this.phase = 'finale';
          this.goal = this.S0 + this.endS;
        }, 1600);
      }
    }
    sn.update(dt, (x, z) => scene.heightAt(x, z), scene.camera.position);
  }

  bossWordDone(e) {
    this.stats.zapped++;
    this.streak++;
    this.typedChars += e.text.length;
    this.stats.gems += 3;
    learner.success();
    const pt = labelPoint(e);
    for (let i = 0; i < 3; i++) setTimeout(() => flyGem(pt.x, pt.y, () => hudGems(player.gems + this.stats.gems)), i * 110);
    this.bossHp--;
    this.hpBar();
    sound.bossHit();
    scene.shake = 0.6;
    const gp = e.snake.popGem();
    if (gp) scene.particles.burst(gp, 18, [0xffe14d, 0xff7eb6, 0x9ff3ff], { speed: 5, up: 3, size: 0.3 });
    hudDots(this.total, this.stats.zapped);
    this.bossI++;
    e.snake.flinch = 0.8;
    this.setLock(null);
    if (this.bossI >= this.bossWords.length) {
      e.state = 'dizzy';
      e.t = 0;
      e.text = '';
      popText(pt.x, pt.y, 'Dizzy!', 'big');
      $('bossHp').style.width = '0%';
    } else {
      popText(pt.x, pt.y, ['Ouch!', 'Hey!', 'Oof!', 'Boing!'][this.bossI % 4], 'big');
      e.state = 'pause';
      e.t = 0;
      e.text = '';
    }
  }

  finish(reason) {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'done';
    this.setLock(null);
    showResults(this, reason);
  }

  destroy() {
    for (const e of this.entries) {
      e.snake.dispose();
      removeLabel(e);
    }
    this.entries = [];
  }
}

function hudFree(r) {
  $('dots').innerHTML = `<span class="pill">${r.stats.zapped} snakes</span>`;
}

function startHud(r) {
  $('hud').hidden = false;
  $('bossBar').hidden = true;
  $('stopName').innerHTML = `<span class="wn">${esc(r.world.name)} · </span>${esc(r.name)}`;
  $('shields').innerHTML = '';
  hudGems(player.gems + r.stats.gems);
  hudShields(r.shields, r.maxShields);
  if (r.kind === 'free') hudFree(r);
  else hudDots(r.total, r.stats.zapped);
  setUnlocked(r.allowed);
}

function destroyRide() {
  if (ride) ride.destroy();
  ride = null;
  $('labels').innerHTML = '';
  setNext(null);
}

/* ---------- flow ---------- */

function buildTitleScene() {
  destroyRide();
  for (const s of titleSnakes) s.dispose();
  titleSnakes = [];
  scene.build(WORLDS[0], { length: 220, seed: 5, bridges: [[34, 48]], endS: 170 });
  const S = scene.sStart;
  const poses = OG
    ? [[12.5, -2.6, 0], [16, 2.4, 2], [21, -0.4, 3]]
    : [[12, -2.8, 0], [15.5, 2.6, 2], [20, -0.3, 3]];
  poses.forEach(([d, lat, ci], i) => {
    const f = scene.trackFrame(S + d);
    const sn = new Snake(scene.stage, {
      colors: WORLDS[0].snakes[ci], hat: ['flower', 'none', 'leaf'][i], grumpy: i === 1, radius: 0.36, length: 5, raise: 1.1,
    });
    sn.pos.copy(f.p.clone().addScaledVector(f.side, lat));
    const to = scene.trackFrame(S + 2).p;
    sn.dir.copy(to.clone().sub(sn.pos).setY(0).normalize());
    titleSnakes.push(sn);
  });
  if (player) selectPlayer(player.id);
  scene.s = S;
  titleT = 0;
}

function titleUpdate(dt) {
  titleT += dt;
  for (const s of titleSnakes) {
    s.raise = 1.1 + Math.sin(titleT * 1.6 + s.phase) * 0.25;
    s.update(dt, (x, z) => scene.heightAt(x, z), scene.camera.position);
  }
  scene.speed = 0;
  scene.setCamera(scene.sStart + Math.sin(titleT * 0.3) * 0.6, dt);
}

function toTitle() {
  state = 'title';
  destroyRide();
  if (!titleSnakes.length) buildTitleScene();
  show('scrTitle');
  setDeck(false);
  $('hud').hidden = true;
  renderPlayers();
  sound.playSong(-1);
}

function renderPlayers() {
  const box = $('players');
  box.innerHTML = '';
  for (const p of data.players) {
    const c = el('button', 'chip' + (player && player.id === p.id ? ' on' : ''));
    c.type = 'button';
    c.textContent = p.name;
    c.onclick = () => {
      selectPlayer(p.id);
      persist();
      renderPlayers();
      sound.unlock();
      sound.click();
    };
    box.append(c);
  }
  $('newName').placeholder = data.players.length ? 'New player' : 'Type your name';
}

function toMap() {
  if (!player) addPlayer($('newName').value || '');
  state = 'map';
  destroyRide();
  if (!titleSnakes.length) buildTitleScene();
  show('scrMap');
  setDeck(false);
  $('hud').hidden = true;
  renderMap();
  sound.playSong(-1);
}

function totalStars() {
  return Object.values(player.stops).reduce((a, s) => a + (s.stars || 0), 0);
}

function bossIcon(bi) {
  const c = ['#2fae5a', '#e0a24a', '#6cc8ff', '#ffcc2e'][bi];
  return `<svg viewBox="0 0 64 64"><path d="M14 44c0-14 8-26 18-26s18 12 18 26" fill="${c}" stroke="#1b2333" stroke-width="3.5"/><path d="M20 20l4-10 8 7 8-7 4 10z" fill="#ffc928" stroke="#1b2333" stroke-width="3" stroke-linejoin="round"/><circle cx="25" cy="32" r="5.5" fill="#fff" stroke="#1b2333" stroke-width="2.5"/><circle cx="39" cy="32" r="5.5" fill="#fff" stroke="#1b2333" stroke-width="2.5"/><circle cx="26" cy="33" r="2.4" fill="#1b2333"/><circle cx="40" cy="33" r="2.4" fill="#1b2333"/><path d="M20 26l9 3M44 26l-9 3" stroke="#1b2333" stroke-width="3" stroke-linecap="round"/><path d="M27 42q5 -4 10 0" fill="none" stroke="#1b2333" stroke-width="3" stroke-linecap="round"/></svg>`;
}

function renderMap() {
  $('mapName').textContent = player.name;
  $('mapStars').textContent = `${totalStars()}`;
  $('mapGems').innerHTML = `${GEM_SVG}<b>${player.gems}</b>`;
  const freeOpen = data.settings.openAll || unlockedIndex() >= 5;
  $('btnFree').disabled = !freeOpen;
  $('btnFree').querySelector('span').textContent = freeOpen ? 'Endless snakes with all your letters' : 'Opens after the first boss';
  $('mineSub').textContent = data.custom.length ? `${data.custom.length} words from a grown-up` : 'A grown-up can add spelling words';
  const paints = $('paints');
  paints.innerHTML = '';
  for (const p of CART_PAINTS) {
    const owned = player.owned.includes(p.id);
    const b = el('button', 'paint' + (player.paint === p.id ? ' on' : '') + (owned ? '' : ' lockd'));
    b.type = 'button';
    b.style.background = '#' + p.color.toString(16).padStart(6, '0');
    b.title = owned ? p.name : `${p.name}: ${p.cost} gems`;
    b.dataset.cost = p.cost;
    b.setAttribute('aria-label', b.title);
    b.onclick = () => {
      sound.unlock();
      if (!owned) {
        if (player.gems < p.cost) {
          sound.miss();
          b.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 250);
          return;
        }
        player.gems -= p.cost;
        player.owned.push(p.id);
        sound.cheer();
      } else sound.click();
      player.paint = p.id;
      scene.setCartColor(p.color);
      persist();
      renderMap();
    };
    paints.append(b);
  }
  const path = $('path');
  path.innerHTML = '';
  const cur = unlockedIndex();
  let curEl = null;
  WORLDS.forEach((w, wi) => {
    const sec = el('div', 'world');
    const stops = STOPS.map((s, i) => [s, i]).filter(([s]) => s.w === wi);
    const got = stops.reduce((a, [, i]) => a + ((player.stops[i] && player.stops[i].stars) || 0), 0);
    sec.innerHTML = `<div class="world-h" style="background:${WORLD_COLOR[wi]}">${w.name}<small>${got} / ${stops.length * 3} stars</small></div>`;
    const nodes = el('div', 'nodes');
    stops.forEach(([s, i], k) => {
      const wrap = el('div', 'node-wrap');
      const off = Math.sin(k * 1.1 + wi) * 34;
      wrap.style.marginLeft = `calc(50% - 60px + ${off.toFixed(0)}%)`;
      const open = isOpen(i);
      const done = player.stops[i] && player.stops[i].stars > 0;
      const b = el('button', 'node' + (s.mode === 'boss' ? ' boss' : '') + (done ? ' done' : '') + (!open ? ' lockd' : '') + (i === cur && open ? ' cur' : ''));
      b.type = 'button';
      if (done) b.style.background = WORLD_COLOR[wi];
      if (s.mode === 'boss') b.innerHTML = bossIcon(s.boss);
      else if (s.teach && s.teach.trim()) b.textContent = s.teach;
      else b.textContent = ['abc', 'ab', 'a b', 'zz'][Math.min(3, ['words', 'mix', 'phrases', 'tricky'].indexOf(s.mode) + 1)] || 'abc';
      if (s.mode === 'words') b.textContent = s.min >= 5 ? 'long' : 'abc';
      if (s.mode === 'phrases') b.textContent = 'a b';
      if (s.mode === 'animals') b.textContent = 'zoo';
      if (s.mode === 'sentences') b.textContent = 'i see';
      if (s.mode === 'tricky') b.textContent = '?!';
      b.style.fontSize = b.textContent.length > 3 ? '18px' : '';
      b.setAttribute('aria-label', `Stop ${i + 1}: ${s.name}${open ? '' : ' (locked)'}`);
      if (open) b.onclick = () => { sound.unlock(); sound.click(); startStop(i); };
      const st = (player.stops[i] && player.stops[i].stars) || 0;
      wrap.append(b);
      wrap.insertAdjacentHTML('beforeend', `<div class="node-name">${esc(s.name)}</div><div class="node-stars">${[0, 1, 2].map(n => `<i class="${n < st ? 'on' : ''}"></i>`).join('')}</div>`);
      nodes.append(wrap);
      if (i === cur) curEl = wrap;
    });
    sec.append(nodes);
    if (player.pets.includes(wi)) sec.insertAdjacentHTML('beforeend', `<div class="pet-line">${BOSSES[wi].pet} rides in your cart</div>`);
    path.append(sec);
  });
  if (curEl) setTimeout(() => curEl.scrollIntoView({ block: 'center' }), 30);
}

function startStop(i) {
  launch({ kind: 'stop', index: i });
}

function launch(o) {
  $('fade').classList.add('on');
  setTimeout(() => {
    for (const s of titleSnakes) s.dispose();
    titleSnakes = [];
    destroyRide();
    ride = new Ride(o);
    ride.opts = o;
    showIntro(ride);
    $('fade').classList.remove('on');
  }, 260);
}

function showIntro(r) {
  state = 'intro';
  show('scrIntro');
  setDeck(true);
  startHud(r);
  const s = r.stop;
  const keys = $('inKeys');
  keys.innerHTML = '';
  let startKey = ' ';
  let tip = '';
  if (r.kind === 'stop') {
    $('inKicker').textContent = `Stop ${r.index + 1} · ${r.world.name}`;
    $('inTitle').textContent = s.name;
    tip = s.tip || '';
    const teach = (s.teach || '').split('').filter(Boolean);
    if (teach.length) {
      for (const k of teach) {
        const kc = el('div', 'kc' + (k === ' ' ? ' wide' : ''));
        kc.textContent = k === ' ' ? 'space' : k;
        kc.style.background = FINGER_COLOR[FINGER[k]];
        keys.append(kc);
      }
      startKey = teach[0];
    } else if (s.mode === 'boss') {
      keys.innerHTML = `<div class="word">${esc(BOSSES[s.boss].name)}</div>`;
      tip = 'A giant snake guards the track! Type its words to knock the gems off its crown.';
    } else {
      const sample = (r.groups.flat().filter(Boolean).slice(0, 3));
      keys.innerHTML = sample.map(w => `<div class="word">${esc(w)}</div>`).join('');
    }
  } else if (r.kind === 'free') {
    $('inKicker').textContent = r.world.name;
    $('inTitle').textContent = 'Free ride';
    tip = 'How many snakes can you zap? The ride gets faster and goes through every world. You have 3 shields.';
  } else {
    $('inKicker').textContent = r.world.name;
    $('inTitle').textContent = 'My words';
    keys.innerHTML = r.groups.flat().slice(0, 6).map(w => `<div class="word">${esc(w)}</div>`).join('');
    tip = 'Words from your grown-up. Type each one to zap the snake!';
  }
  $('inTip').textContent = tip;
  r.startKey = startKey;
  $('inGo').textContent = startKey === ' ' ? 'Press space to go!' : `Press ${data.settings.caps ? startKey.toUpperCase() : startKey} to go!`;
  setNext(startKey);
  sound.say(startKey === ' ' ? `${$('inTitle').textContent}. Press space to go!` : `New keys: ${teachSay(s.teach)}. Press ${startKey} to go!`);
}

function teachSay(t) {
  const a = (t || '').split('').map(k => (k === ' ' ? 'space bar' : k.toUpperCase()));
  return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join('');
}

function beginRide() {
  if (!ride || state !== 'intro') return;
  state = 'play';
  show(null);
  setNext(null);
  ride.begin();
}

function pauseGame() {
  if (state !== 'play') return;
  state = 'pause';
  show('scrPause');
  renderToggles($('psToggles'));
  if (window.speechSynthesis) window.speechSynthesis.cancel();
}

function resumeGame() {
  if (state !== 'pause') return;
  state = 'play';
  show(null);
}

function renderToggles(box) {
  const items = [['sound', 'Sounds'], ['music', 'Music'], ['voice', 'Read aloud']];
  box.innerHTML = '';
  for (const [k, label] of items) {
    const b = el('button', 'tog' + (data.settings[k] ? ' on' : ''));
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      data.settings[k] = !data.settings[k];
      applySettings();
      persist();
      renderToggles(box);
    };
    box.append(b);
  }
}

function showResults(r, reason) {
  state = 'results';
  const hits = r.stats.hits, miss = r.stats.miss;
  const acc = hits + miss ? hits / (hits + miss) : 1;
  const cpm = r.stats.typeTime > 3 ? Math.round(hits / (r.stats.typeTime / 60)) : 0;
  let stars = 0;
  if (reason === 'done') stars = 1 + (acc >= 0.85 && r.stats.bonks <= 1 ? 1 : 0) + (acc >= 0.94 && r.stats.bonks === 0 ? 1 : 0);
  player.gems += r.stats.gems;
  player.zapped += r.stats.zapped;
  player.time += Math.round(r.stats.time);
  player.bestCpm = Math.max(player.bestCpm || 0, cpm);
  const prev = r.kind === 'stop' ? player.stops[r.index] : null;
  if (r.kind === 'stop') {
    player.stops[r.index] = { stars: Math.max(stars, (prev && prev.stars) || 0), cpm: Math.max(cpm, (prev && prev.cpm) || 0) };
  }
  if (r.kind === 'free') player.freeBest = Math.max(player.freeBest || 0, r.stats.zapped);
  player.rides.push({
    at: Date.now(), name: r.kind === 'stop' ? `${r.index + 1}. ${r.stop.name}` : r.name, stars, acc: Math.round(acc * 100), cpm,
    words: r.groups.flat().filter(Boolean).slice(0, 20),
  });
  if (player.rides.length > 40) player.rides.splice(0, player.rides.length - 40);
  persist();

  show('scrResults');
  setDeck(false);
  $('hud').hidden = true;
  $('labels').innerHTML = '';
  const sbox = $('rsStars');
  sbox.innerHTML = '';
  if (r.kind !== 'free') {
    for (let i = 0; i < 3; i++) {
      sbox.insertAdjacentHTML('beforeend', i < stars ? STAR_SVG : STAR_OFF);
      const svg = sbox.lastElementChild;
      setTimeout(() => {
        svg.classList.add('in');
        if (i < stars) sound.tone(523 * Math.pow(1.26, i), 0.18, 'square', 0.08);
      }, 250 + i * 280);
    }
  }
  let title, sub;
  if (r.kind === 'free') {
    title = `${r.stats.zapped} snakes zapped!`;
    sub = player.freeBest === r.stats.zapped && r.stats.zapped > 0 ? 'That is your best free ride yet!' : `Your best: ${player.freeBest} snakes.`;
  } else if (reason === 'out') {
    title = 'Out of shields!';
    sub = 'The snakes got a little too close. The next ride will start a bit slower. Try again?';
  } else {
    title = stars === 3 ? 'Perfect ride!' : stars === 2 ? 'Great ride!' : 'You made it!';
    sub = stars === 3 ? 'Every snake zapped, hardly a wrong key.' : stars === 2 ? 'Nice typing. Go for three stars?' : 'Keep practising and the stars will come.';
  }
  $('rsTitle').textContent = title;
  $('rsSub').textContent = sub;
  const stat = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  $('rsStats').innerHTML = stat(r.stats.zapped, 'snakes zapped') + stat(`${Math.round(acc * 100)}%`, 'right keys') + stat(cpm || '–', 'keys a minute') + stat(`+${r.stats.gems}`, 'gems');
  let extra = '';
  if (r.kind === 'stop' && r.stop.mode === 'boss' && reason === 'done') {
    extra = `<span class="newpet">${BOSSES[r.stop.boss].pet} is your friend now and rides in your cart!</span>`;
  } else if (r.kind === 'stop' && reason === 'done' && STOPS[r.index + 1] && STOPS[r.index + 1].teach && STOPS[r.index + 1].teach.trim()) {
    extra = `Next up: new keys <b>${esc(STOPS[r.index + 1].teach.toUpperCase().split('').join(' '))}</b>`;
  }
  $('rsExtra').innerHTML = extra;
  const hasNext = r.kind === 'stop' && reason === 'done' && r.index + 1 < STOPS.length;
  $('rsNext').hidden = !hasNext;
  $('rsNext').textContent = 'Next stop';
  $('rsAgain').textContent = reason === 'out' ? 'Try again' : 'Again';
  $('rsAgain').classList.toggle('yellow', !hasNext);
  $('rsAgain').classList.toggle('big', !hasNext);
  if (reason === 'done' && r.kind !== 'free') sound.fanfare();
  const say = r.kind === 'free' ? title : `${title} ${stars} ${stars === 1 ? 'star' : 'stars'}.`;
  setTimeout(() => sound.say(say), 400);
}

function nextStop() {
  if (!ride || ride.kind !== 'stop') return toMap();
  const i = ride.index + 1;
  if (i >= STOPS.length) return toMap();
  startStop(i);
}

function again() {
  if (!ride) return toMap();
  const o = { ...ride.opts };
  delete o.seed;
  launch(o);
}

/* ---------- grown-ups ---------- */

let gateAnswer = 0;
let grownFrom = 'title';
let grownTab = 'progress';

function openGrown(tab) {
  grownFrom = state;
  if (state === 'play') pauseGame();
  state = 'grown';
  show('scrGrown');
  setDeck(false);
  if (tab) grownTab = tab;
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
  gateAnswer = a * b;
  $('gateQ').textContent = `${a} × ${b}`;
  $('gateA').value = '';
  $('gate').hidden = false;
  $('gpanel').hidden = true;
  setTimeout(() => $('gateA').focus(), 50);
}

function closeGrown() {
  applySettings();
  persist();
  if (grownFrom === 'pause' || grownFrom === 'play') {
    state = 'pause';
    show('scrPause');
    setDeck(true);
    renderToggles($('psToggles'));
  } else if (grownFrom === 'map') toMap();
  else toTitle();
}

function renderGrown() {
  for (const t of document.querySelectorAll('#tabs .tab')) t.classList.toggle('on', t.dataset.tab === grownTab);
  const body = $('tabBody');
  const s = data.settings;
  if (grownTab === 'progress') {
    if (!player) {
      body.innerHTML = '<p>No player yet. Add one on the start screen.</p>';
      return;
    }
    const done = Object.values(player.stops).filter(x => x.stars > 0).length;
    const tricky = learner.tricky('abcdefghijklmnopqrstuvwxyz'.split(''), 5);
    const kv = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
    let html = `<h3>${esc(player.name)}</h3><div class="kv">${kv(`${done} / ${STOPS.length}`, 'stops finished')}${kv(totalStars(), 'stars')}${kv(Math.round(player.time / 60) + ' min', 'time practising')}${kv(player.zapped, 'snakes zapped')}${kv(player.bestCpm ? Math.round(player.bestCpm / 5) + ' wpm' : '–', `best speed (${player.bestCpm || 0} keys a minute)`)}${kv(player.pets.length, 'bosses befriended')}</div>`;
    html += '<h3>Every key, how it is going</h3><p>Colour shows how often the right key was pressed first time. The small number is the average time to find it. The game automatically sends more snakes with the keys that need practice.</p><div class="heat">';
    for (const row of ROWS) {
      html += '<div class="hr">';
      for (const k of row) {
        if (!/[a-z]/.test(k)) continue;
        const st = learner.keys[k];
        const a = learner.accuracy(k);
        let c = '#e8ecf2';
        if (a !== null && st.n >= 2) c = a >= 0.95 ? '#58cc02' : a >= 0.85 ? '#b5e36a' : a >= 0.7 ? '#ffc800' : '#ff7b7b';
        const t = st && st.ms ? (st.ms / 1000).toFixed(1) + 's' : '';
        html += `<div class="hk" style="background:${c}">${k}<small>${a === null ? '' : Math.round(a * 100) + '%'}${t ? ' ' + t : ''}</small></div>`;
      }
      html += '</div>';
    }
    html += '</div><div class="legend"><span><i style="background:#58cc02"></i>95%+</span><span><i style="background:#b5e36a"></i>85 to 94%</span><span><i style="background:#ffc800"></i>70 to 84%</span><span><i style="background:#ff7b7b"></i>under 70%</span><span><i style="background:#e8ecf2"></i>not tried yet</span></div>';
    html += `<p><b>Keys that need practice now:</b> ${tricky.length ? tricky.map(k => `<b>${k.toUpperCase()}</b>`).join(', ') : 'none yet'}. The "Tricky keys" stop in Lava Temple is built from these.</p>`;
    html += `<p><b>Snake speed right now:</b> a ${learner.approachTime('a').toFixed(1)} second walk for one letter and ${learner.approachTime('cat').toFixed(1)} seconds for a three-letter word. It slows down after a bump and speeds up after each zap.</p>`;
    const rides = player.rides.slice(-10).reverse();
    if (rides.length) {
      html += '<h3>Last rides</h3><table class="ridelist"><tr><th>When</th><th>Ride</th><th>Stars</th><th>Right keys</th><th>Keys a minute</th></tr>';
      for (const r of rides) {
        const d = new Date(r.at);
        html += `<tr><td>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td><td>${esc(r.name)}</td><td>${r.stars}</td><td>${r.acc}%</td><td>${r.cpm || '–'}</td></tr>`;
      }
      html += '</table>';
    }
    body.innerHTML = html;
  } else if (grownTab === 'settings') {
    const row = (title, desc, ctl) => `<div class="setrow"><div><b>${title}</b><span>${desc}</span></div>${ctl}</div>`;
    const sw = k => `<button class="switch${s[k] ? ' on' : ''}" data-set="${k}" aria-pressed="${!!s[k]}" aria-label="${k}"></button>`;
    body.innerHTML =
      row('Snake speed', 'Snakes also adapt to how fast your child types.', `<div class="seg" id="segSpeed">${['gentle', 'normal', 'zippy'].map(v => `<button data-v="${v}" class="${s.speed === v ? 'on' : ''}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>`) +
      row('Read aloud', 'Says each letter and word as the snake arrives (uses the browser voice).', sw('voice')) +
      row('Music', 'A little tune for each world.', sw('music')) +
      row('Sounds', 'Zaps, poofs and bonks.', sw('sound')) +
      row('Capital letters', 'Show letters like the keycaps (A B C). Typing works either way.', sw('caps')) +
      row('On-screen keyboard', 'Shows the next key and which finger to use. Also works as a touch keyboard on tablets.', sw('keyboard')) +
      row('Finger guide hands', 'Two cartoon hands lift the finger to use.', sw('hands')) +
      row('Never run out of shields', 'Snakes can still bump the cart, but a ride never ends early.', sw('kind')) +
      row('Open every stop', 'Skip ahead, for older kids who already know the home row.', sw('openAll'));
    body.querySelectorAll('[data-set]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.set;
        s[k] = !s[k];
        applySettings();
        persist();
        renderGrown();
      };
    });
    body.querySelectorAll('#segSpeed button').forEach(b => {
      b.onclick = () => {
        s.speed = b.dataset.v;
        persist();
        renderGrown();
      };
    });
  } else if (grownTab === 'words') {
    body.innerHTML = `<h3>My words</h3><p>Type this week's spelling words, your child's name, family names or anything else. One per line or separated by commas. Letters and spaces only; up to 60 words.</p><textarea id="wordsBox" spellcheck="false">${esc(data.custom.join('\n'))}</textarea><div class="btnrow"><button class="btn small yellow" id="wordsSave">Save words</button><button class="btn small" id="wordsShare">Copy a link with these words</button><button class="btn small" id="wordsPlay">Play My words now</button></div><p class="note" id="wordsNote">A teacher can share one link with the whole class. Opening the link loads the words; nothing is uploaded anywhere.</p>`;
    $('wordsSave').onclick = () => {
      data.custom = cleanWords($('wordsBox').value);
      persist();
      $('wordsBox').value = data.custom.join('\n');
      $('wordsNote').textContent = `Saved ${data.custom.length} words.`;
    };
    $('wordsShare').onclick = async () => {
      data.custom = cleanWords($('wordsBox').value);
      persist();
      const url = `${location.origin}${location.pathname}#words=${encodeURIComponent(data.custom.join(','))}`;
      try {
        await navigator.clipboard.writeText(url);
        $('wordsNote').textContent = 'Link copied. Paste it into an email or the class page.';
      } catch (e) {
        $('wordsNote').innerHTML = `Copy this link: <br><input type="text" value="${esc(url)}" style="width:100%" onclick="this.select()">`;
      }
    };
    $('wordsPlay').onclick = () => {
      data.custom = cleanWords($('wordsBox').value);
      persist();
      if (!data.custom.length) return;
      if (!player) addPlayer('');
      state = 'map';
      launch({ kind: 'custom', w: 0 });
    };
  } else if (grownTab === 'players') {
    body.innerHTML = `<h3>Players</h3><p>Each player has their own stops, stars, gems and key practice. Pick who is playing on the start screen.</p><div class="plist">${data.players.map(p => `<div class="pl"><b>${esc(p.name)}</b><span>${Object.values(p.stops).filter(x => x.stars > 0).length} stops</span><button class="btn small" data-del="${p.id}">Delete</button></div>`).join('') || '<p>No players yet.</p>'}</div>`;
    body.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = () => {
        const p = data.players.find(x => x.id === b.dataset.del);
        if (!p || !confirm(`Delete ${p.name} and all their progress?`)) return;
        data.players = data.players.filter(x => x.id !== p.id);
        if (player && player.id === p.id) selectPlayer(data.players[0] ? data.players[0].id : null);
        persist();
        renderGrown();
      };
    });
  } else {
    body.innerHTML = `<h3>How it teaches</h3><p>Snakes on the Track follows the usual touch-typing order: the home row first (F and J, the keys with bumps), then the top row, the bottom row, whole words, the space bar and short sentences. Each stop adds one or two keys, and only uses keys your child has already met.</p><p>The game measures how long each key takes and how often it is missed. Keys that need practice come up more often, snakes walk slower after a bump and a little faster after every zap, so the ride stays just hard enough. A wrong key never costs anything: the right key lights up on the keyboard, the hands show which finger to use and, with read aloud on, the letter is said again.</p><h3>Privacy</h3><p>No ads, no accounts, no tracking, no cookies. Progress is kept only in this browser (localStorage). After the page loads the game makes no network requests.</p><h3>Made with</h3><p>three.js (MIT) for the 3D world, Fredoka and Andika fonts (SIL Open Font License), and the browser's own speech and sound. Code is MIT licensed: <a href="https://github.com/krystion/snakes-on-the-track" target="_blank" rel="noopener">github.com/krystion/snakes-on-the-track</a>.</p><p>Built for <a href="https://poidh.xyz/base/bounty/1573" target="_blank" rel="noopener">poidh bounty #1573</a>, "Build a snake battle typing game for kids".</p>`;
  }
}

/* ---------- input ---------- */

function onKey(k) {
  if (k.length !== 1) return;
  k = k.toLowerCase();
  if (state === 'intro') {
    if (ride && (k === ride.startKey || k === ' ')) {
      flashKey(k, 'hit');
      sound.zap(1, 1);
      beginRide();
    } else {
      flashKey(k, 'miss');
      sound.miss();
    }
    return;
  }
  if (state === 'play' && ride) ride.key(k);
  else if (state === 'results' && k === ' ') {
    if (!$('rsNext').hidden) nextStop();
    else again();
  }
}

window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  sound.unlock();
  const k = e.key;
  if (k === 'Escape') {
    if (state === 'play') pauseGame();
    else if (state === 'pause') resumeGame();
    else if (state === 'grown') closeGrown();
    return;
  }
  if (k === 'Enter') {
    if (state === 'title') { e.preventDefault(); toMap(); }
    else if (state === 'intro') beginRide();
    else if (state === 'results') { e.preventDefault(); if (!$('rsNext').hidden) nextStop(); else again(); }
    return;
  }
  if (k === ' ' || k === "'" || k === '/') e.preventDefault();
  if (e.repeat) return;
  if (k.length === 1) onKey(k);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') pauseGame();
});
window.addEventListener('blur', () => {
  if (state === 'play' && !TEST) pauseGame();
});

function wire() {
  $('btnPlay').onclick = () => { sound.unlock(); toMap(); };
  $('newPlayer').onsubmit = e => {
    e.preventDefault();
    const n = $('newName').value.trim();
    if (!n) return;
    addPlayer(n);
    $('newName').value = '';
    renderPlayers();
    sound.unlock();
    sound.cheer();
  };
  $('btnGrown').onclick = () => openGrown('progress');
  $('mapGrown').onclick = () => openGrown('progress');
  $('mapBack').onclick = () => toTitle();
  $('btnFree').onclick = () => { sound.unlock(); launch({ kind: 'free', w: 0 }); };
  $('btnMine').onclick = () => {
    sound.unlock();
    if (!data.custom.length) return openGrown('words');
    launch({ kind: 'custom', w: 0 });
  };
  $('inGo').onclick = () => { sound.unlock(); beginRide(); };
  $('btnPause').onclick = () => pauseGame();
  $('btnVoice').onclick = () => {
    data.settings.voice = !data.settings.voice;
    applySettings();
    persist();
    if (data.settings.voice && ride && ride.lock) sound.say(ride.lock.text);
  };
  $('psResume').onclick = () => resumeGame();
  $('psRestart').onclick = () => again();
  $('psMap').onclick = () => toMap();
  $('rsMap').onclick = () => toMap();
  $('rsAgain').onclick = () => again();
  $('rsNext').onclick = () => nextStop();
  $('gateForm').onsubmit = e => {
    e.preventDefault();
    if (parseInt($('gateA').value, 10) === gateAnswer) {
      $('gate').hidden = true;
      $('gpanel').hidden = false;
      renderGrown();
    } else {
      $('gateA').value = '';
      $('gateA').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250);
    }
  };
  $('gateBack').onclick = () => closeGrown();
  $('gClose').onclick = () => closeGrown();
  for (const t of document.querySelectorAll('#tabs .tab')) {
    t.onclick = () => {
      grownTab = t.dataset.tab;
      renderGrown();
    };
  }
}

/* ---------- loop ---------- */

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (document.hidden) return;
  dt *= timeScale;
  scene.cart.visible = !!ride || OG;
  if (ride && state === 'play') ride.update(dt);
  else if (ride && (state === 'intro' || state === 'results')) ride.idle(dt);
  else if (ride && (state === 'pause' || state === 'grown')) scene.setCamera(ride.s, 0);
  else titleUpdate(dt);
  scene.updateFx(state === 'pause' ? 0 : dt);
  updateLabels();
  scene.render();
}

function resize() {
  const v = $('view');
  scene.resize(Math.max(1, v.clientWidth), Math.max(1, v.clientHeight));
}

function importHashWords() {
  const m = location.hash.match(/^#words=(.*)$/);
  if (!m) return 0;
  let list = [];
  try {
    list = cleanWords(decodeURIComponent(m[1]).replace(/,/g, '\n'));
  } catch (e) {
    list = [];
  }
  if (list.length) {
    data.custom = list;
    save(data);
  }
  history.replaceState(null, '', location.pathname + location.search);
  return list.length;
}

function boot() {
  scene = new Scene3D($('c'));
  buildKeyboard();
  buildHands();
  applySettings();
  wire();
  const got = importHashWords();
  if (data.current) selectPlayer(data.current);
  else if (data.players.length) selectPlayer(data.players[0].id);
  new ResizeObserver(resize).observe($('view'));
  resize();
  buildTitleScene();
  if (OG) document.body.classList.add('og');
  toTitle();
  if (got) setTimeout(() => popText(scene.w / 2, scene.h * 0.2, `${got} words loaded for My words`, ''), 600);
  requestAnimationFrame(frame);
  if (TEST || OG) {
    window.__sott = {
      state: () => ({
        state, phase: ride && ride.phase, s: ride && ride.s, lock: ride && ride.lock && ride.lock.text,
        gi: ride && ride.gi, groups: ride && ride.groups && ride.groups.length, goal: ride && ride.goal, v: ride && ride.v,
        entries: ride && ride.entries ? ride.entries.map(e => ({ text: e.text, typed: e.typed, state: e.state, p: +(e.p || 0).toFixed(2), power: e.power || null })) : [],
        stats: ride && ride.stats, shields: ride && ride.shields,
      }),
      player: () => player,
      addPlayer: n => { addPlayer(n); renderPlayers(); },
      toMap,
      startStop: i => { if (!player) addPlayer('Mia'); startStop(i); },
      launch: o => { if (!player) addPlayer('Mia'); launch(o); },
      begin: () => beginRide(),
      freeze: b => { frozen = !!b; },
      speed: k => { timeScale = k; },
      key: k => onKey(k),
      lockText: () => ride && ride.lock && ride.lock.text,
      grown: tab => { openGrown(tab); $('gate').hidden = true; $('gpanel').hidden = false; renderGrown(); },
      finish: () => ride && ride.finish('done'),
      unlockAll: () => { data.settings.openAll = true; persist(); },
      setWords: list => { data.custom = cleanWords(list.join('\n')); persist(); return data.custom; },
      pause: () => pauseGame(),
      seedPlayer: () => {
        if (!player) addPlayer('Mia');
        for (let i = 0; i < 9; i++) player.stops[i] = { stars: 1 + (i % 3), cpm: 40 + i * 4 };
        player.gems = 140;
        player.pets = [0];
        'asdfghjklqwertyuiop'.split('').forEach((k, i) => { learner.keys[k] = { n: 20 + i, err: [0, 1, 2, 4, 6, 9][i % 6], ms: 600 + (i % 5) * 300 }; });
        player.rides.push({ at: Date.now() - 3600e3, name: '8. R and U', stars: 3, acc: 96, cpm: 52 }, { at: Date.now(), name: '9. T and Y', stars: 2, acc: 88, cpm: 47 });
        selectPlayer(player.id);
        persist();
      },
      og: () => setupOg(),
    };
  }
}

function setupOg() {
  state = 'og';
  show(null);
  setDeck(false);
  $('hud').hidden = true;
  titleT = 2.2;
  const card = el('div', 'ogcard', `<div class="og-logo"><span class="l1">Snakes</span><span class="l2">on the</span><span class="l3">Track</span></div><div class="og-sub">A mine-cart typing game for kids</div><div class="og-tag">Made for poidh bounty #1573</div>`);
  $('view').append(card);
  const fake = [{ text: 'sun', typed: 1 }, { text: 'f', typed: 0 }, { text: 'frog', typed: 0 }];
  titleSnakes.forEach((sn, i) => {
    const e = { text: fake[i].text, typed: fake[i].typed, state: 'go', snake: sn, p: 1 - i * 0.2, boss: false };
    makeLabel(e);
    if (!ride) ride = { entries: [], lock: null };
    ride.entries.push(e);
    if (i === 0) ride.lock = e;
  });
}

boot();
