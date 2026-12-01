import { WORDS, PHRASES, SENTENCES, ANIMALS, STOPS, keysUpTo } from './data.js';

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Learner {
  constructor(d = {}) {
    this.keys = d.keys || {};
    this.pace = d.pace || 1500;
    this.slack = d.slack || 2.2;
  }

  toJSON() {
    return { keys: this.keys, pace: Math.round(this.pace), slack: Math.round(this.slack * 1000) / 1000 };
  }

  stat(key) {
    return this.keys[key] || (this.keys[key] = { n: 0, err: 0, ms: 0 });
  }

  hit(key, ms) {
    const s = this.stat(key);
    s.n++;
    const m = Math.max(150, Math.min(ms, 8000));
    s.ms = s.ms ? Math.round(s.ms * 0.8 + m * 0.2) : Math.round(m);
    this.pace = this.pace * 0.93 + Math.min(m, 5000) * 0.07;
  }

  miss(key) {
    this.stat(key).err++;
  }

  accuracy(key) {
    const s = this.keys[key];
    if (!s || s.n + s.err === 0) return null;
    return s.n / (s.n + s.err);
  }

  weight(key, isNew) {
    const s = this.keys[key];
    let w = 1;
    if (!s || s.n < 4) w += 1.2;
    else {
      w += (1 - s.n / (s.n + s.err)) * 5;
      if (s.ms > this.pace) w += Math.min(1.5, (s.ms - this.pace) / this.pace);
    }
    if (isNew) w += 2.5;
    return w;
  }

  tricky(allowed, count = 4) {
    return allowed
      .filter(k => k !== ' ' && this.keys[k] && this.keys[k].n >= 3)
      .map(k => [k, this.weight(k, false)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .filter(([, w]) => w > 1.15)
      .map(([k]) => k);
  }

  success() {
    this.slack = Math.max(1.3, this.slack * 0.965);
  }

  bonk() {
    this.slack = Math.min(3.4, this.slack * 1.22);
  }

  approachTime(text, speed = 1) {
    const t = 1.5 + (text.length * this.pace / 1000) * this.slack;
    return Math.max(3.6, Math.min(32, t)) * speed;
  }
}

function pickWeighted(items, weights, r) {
  let sum = 0;
  for (const w of weights) sum += w;
  let x = r() * sum;
  for (let i = 0; i < items.length; i++) {
    x -= weights[i];
    if (x <= 0) return items[i];
  }
  return items[items.length - 1];
}

function onlyKeys(text, allowed) {
  for (const c of text) if (!allowed.has(c)) return false;
  return true;
}

export function wordPool(allowed, min = 1, max = 12) {
  const set = allowed instanceof Set ? allowed : new Set(allowed);
  return WORDS.filter(w => w.length >= min && w.length <= max && onlyKeys(w, set));
}

function letterSeq(n, allowed, teach, learner, r) {
  const out = [];
  for (const k of teach) if (k !== ' ' && out.length < n) out.push(k);
  const keys = allowed.filter(k => k !== ' ');
  while (out.length < n) {
    const w = keys.map(k => learner.weight(k, teach.includes(k)));
    let k = pickWeighted(keys, w, r);
    const l = out.length;
    if (l >= 2 && out[l - 1] === k && out[l - 2] === k) continue;
    out.push(k);
  }
  return out;
}

function wordSeq(n, pool, learner, r, teach, recent) {
  const out = [];
  if (!pool.length) return out;
  const scored = pool.map(w => {
    let s = 0;
    for (const c of w) s += learner.weight(c, teach.includes(c));
    s = s / w.length;
    if (teach && [...teach].some(c => w.includes(c))) s += 2;
    return s;
  });
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const w = pickWeighted(pool, scored, r);
    if ((out.includes(w) || recent.includes(w)) && pool.length > n + 2) continue;
    out.push(w);
  }
  return out;
}

function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeQueue(stopIndex, learner, r, opts = {}) {
  const stop = STOPS[stopIndex];
  const allowedArr = keysUpTo(stopIndex);
  const allowed = new Set(allowedArr);
  const teach = stop.teach || '';
  const recent = opts.recent || [];
  const n = stop.n;
  switch (stop.mode) {
    case 'letters':
      return letterSeq(n, allowedArr, teach, learner, r);
    case 'mix': {
      const nl = Math.ceil(n * 0.4);
      const letters = letterSeq(nl, allowedArr, teach, learner, r);
      let pool = wordPool(allowed, stop.min, stop.max).filter(w => [...teach].some(c => w.includes(c)));
      if (pool.length < 6) pool = wordPool(allowed, stop.min, stop.max);
      return letters.concat(wordSeq(n - nl, pool, learner, r, teach, recent));
    }
    case 'words':
      return wordSeq(n, wordPool(allowed, stop.min, stop.max), learner, r, '', recent);
    case 'phrases':
      return shuffle(PHRASES.slice(), r).slice(0, n);
    case 'animals':
      return shuffle(ANIMALS.slice(), r).slice(0, n);
    case 'sentences':
      return shuffle(SENTENCES.slice(), r).slice(0, n);
    case 'tricky': {
      const keys = learner.tricky(allowedArr, 4);
      const pool = wordPool(allowed, 2, 6);
      if (!keys.length) return wordSeq(n, pool, learner, r, '', recent);
      const hard = pool.filter(w => keys.some(k => w.includes(k)));
      const letters = letterSeq(Math.ceil(n * 0.3), keys, keys.join(''), learner, r);
      return letters.concat(wordSeq(n - letters.length, hard.length >= 4 ? hard : pool, learner, r, keys.join(''), recent));
    }
    case 'boss': {
      if (stop.sentences) {
        const s = shuffle(SENTENCES.slice(), r).slice(0, 3);
        const p = shuffle(PHRASES.slice(), r).slice(0, n - 3);
        return p.concat(s);
      }
      const pool = wordPool(allowed, stop.min, stop.max);
      const ws = wordSeq(n, pool, learner, r, '', recent);
      return ws.sort((a, b) => a.length - b.length);
    }
  }
  return [];
}

export function babyLetters(count, allowedArr, learner, r) {
  return letterSeq(count, allowedArr, '', learner, r);
}

export function cleanWords(text) {
  return Array.from(new Set(
    String(text || '')
      .toLowerCase()
      .split(/[\n,;]+/)
      .map(w => w.replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim())
      .filter(w => w.length > 0 && w.length <= 24)
  )).slice(0, 60);
}

export function freeTarget(level, unlocked, learner, r, recent) {
  const allowed = new Set(unlocked);
  const max = Math.min(3 + Math.floor(level / 3), 8);
  const min = Math.min(1 + Math.floor(level / 4), 5);
  if (level < 2 && r() < 0.5) return letterSeq(1, unlocked, '', learner, r)[0];
  let pool = wordPool(allowed, min, max);
  if (pool.length < 5) pool = wordPool(allowed, 1, 8);
  if (!pool.length) return letterSeq(1, unlocked, '', learner, r)[0];
  return wordSeq(1, pool, learner, r, '', recent)[0];
}

export function groupSizes(n, mode, r) {
  const out = [];
  let left = n;
  let i = 0;
  while (left > 0) {
    let g;
    if (mode === 'letters') g = i < 2 ? 1 : (r() < 0.5 ? 1 : 2);
    else if (mode === 'sentences' || mode === 'phrases') g = 1 + (r() < 0.3 ? 1 : 0);
    else g = i < 1 ? 1 : 1 + Math.floor(r() * 3);
    g = Math.min(g, left);
    out.push(g);
    left -= g;
    i++;
  }
  return out;
}
