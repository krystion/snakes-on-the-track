import { LETTER_SAY } from './data.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

const SONGS = [
  { root: 60, tempo: 112, prog: [0, 5, 3, 4], seed: 3 },
  { root: 57, tempo: 104, prog: [0, 3, 4, 0], seed: 11 },
  { root: 64, tempo: 96, prog: [0, 4, 5, 3], seed: 7 },
  { root: 55, tempo: 120, prog: [0, 3, 0, 4], seed: 19 },
];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export class Sound {
  constructor() {
    this.ctx = null;
    this.sound = true;
    this.musicOn = true;
    this.voice = true;
    this.song = -1;
    this.voices = [];
    if (window.speechSynthesis) {
      const pick = () => { this.voices = window.speechSynthesis.getVoices() || []; };
      pick();
      try { window.speechSynthesis.addEventListener('voiceschanged', pick); } catch (e) { /* old browsers */ }
    }
  }

  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = 0.55;
      this.sfx.connect(this.master);
      this.mus = this.ctx.createGain();
      this.mus.gain.value = 0.11;
      this.mus.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.timer = setInterval(() => this.schedule(), 60);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(f, dur, type = 'square', vol = 0.2, slide = null, when = 0, out = null) {
    if (!this.ctx || (!this.sound && !out)) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out || this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol = 0.2, f1 = 2000, f2 = 400, when = 0, type = 'bandpass', out = null) {
    if (!this.ctx || (!this.sound && !out)) return;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f1, t);
    f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out || this.sfx);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  zap(i, n) {
    const m = 72 + SCALE[Math.min(SCALE.length - 1, Math.max(0, i - 1))];
    this.tone(hz(m), 0.1, 'square', 0.09, hz(m + 12));
    this.tone(hz(m + 12), 0.07, 'sine', 0.07);
    this.noise(0.05, 0.05, 6000, 2000, 0, 'highpass');
  }

  poof() {
    this.noise(0.28, 0.18, 2500, 300);
    this.tone(hz(84), 0.12, 'sine', 0.12, hz(96), 0.02);
    this.tone(hz(91), 0.16, 'triangle', 0.1, null, 0.08);
  }

  miss() {
    this.tone(196, 0.16, 'triangle', 0.14, 150);
  }

  bonk() {
    this.tone(140, 0.3, 'sine', 0.35, 55);
    this.tone(330, 0.18, 'triangle', 0.12, 660, 0.12);
    this.noise(0.15, 0.15, 800, 200, 0, 'lowpass');
  }

  gem() {
    this.tone(hz(88), 0.07, 'sine', 0.08, null, 0.05);
    this.tone(hz(95), 0.1, 'sine', 0.08, null, 0.11);
  }

  cheer() {
    [72, 76, 79, 84].forEach((m, i) => this.tone(hz(m), 0.14, 'square', 0.07, null, i * 0.07));
  }

  fanfare() {
    const n = [[72, 0], [72, 0.12], [72, 0.24], [76, 0.36], [79, 0.6], [76, 0.78], [79, 0.9], [84, 1.05]];
    n.forEach(([m, w]) => {
      this.tone(hz(m), 0.22, 'square', 0.08, null, w);
      this.tone(hz(m - 12), 0.22, 'triangle', 0.08, null, w);
    });
  }

  roar() {
    this.noise(1.1, 0.3, 300, 80, 0, 'lowpass');
    this.tone(70, 1.0, 'sawtooth', 0.12, 45);
  }

  bossHit() {
    this.tone(hz(60), 0.25, 'square', 0.14, hz(48));
    this.noise(0.3, 0.2, 1500, 200);
    this.tone(hz(79), 0.18, 'triangle', 0.1, null, 0.12);
  }

  click() {
    this.tone(900, 0.04, 'square', 0.05);
  }

  clack() {
    this.noise(0.04, 0.05, 900, 400, 0, 'lowpass');
  }

  shield() {
    this.tone(hz(67), 0.2, 'triangle', 0.12, hz(55));
  }

  playSong(i) {
    this.song = i;
    this.step = 0;
    if (this.ctx) this.nextAt = this.ctx.currentTime + 0.1;
    if (i >= 0) this.makeSong(SONGS[i % SONGS.length]);
  }

  makeSong(s) {
    let a = s.seed;
    const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    const phrase = () => {
      const notes = [];
      for (let k = 0; k < 8; k++) notes.push(r() < 0.22 ? null : SCALE[Math.floor(r() * 7)]);
      return notes;
    };
    const A = phrase(), B = phrase(), C = phrase();
    this.mel = [...A, ...B, ...A, ...C];
    this.cur = s;
  }

  schedule() {
    if (!this.ctx || this.song < 0 || !this.musicOn) {
      if (this.ctx) this.nextAt = this.ctx.currentTime + 0.1;
      return;
    }
    const s = this.cur;
    const dt = 60 / s.tempo / 2;
    if (this.nextAt < this.ctx.currentTime) this.nextAt = this.ctx.currentTime + 0.05;
    while (this.nextAt < this.ctx.currentTime + 0.25) {
      const w = this.nextAt - this.ctx.currentTime;
      const st = this.step % 32;
      const bar = Math.floor(st / 8);
      const deg = s.prog[bar];
      const chordRoot = s.root - 12 + MAJOR[deg % 7];
      if (st % 2 === 0) this.tone(hz(chordRoot - 12 + (st % 4 === 2 ? 7 : 0)), dt * 1.6, 'triangle', 0.5, null, w, this.mus);
      const m = this.mel[st];
      if (m !== null && m !== undefined) this.tone(hz(s.root + m), dt * 0.9, 'square', 0.16, null, w, this.mus);
      if (st % 2 === 1) this.noise(0.03, 0.12, 8000, 5000, w, 'highpass', this.mus);
      if (st % 4 === 0) this.tone(120, 0.12, 'sine', 0.5, 45, w, this.mus);
      this.nextAt += dt;
      this.step++;
    }
  }

  say(text, interrupt = true) {
    if (!this.voice || !window.speechSynthesis || !text) return;
    try {
      if (interrupt) window.speechSynthesis.cancel();
      const spoken = text.length === 1 ? (LETTER_SAY[text] || text) : text;
      const u = new SpeechSynthesisUtterance(spoken);
      u.rate = 0.92;
      u.pitch = 1.1;
      u.lang = 'en-US';
      const v = this.voices.find(x => /^en(-|_)(US|GB)/i.test(x.lang) && /female|samantha|zira|aria|jenny|google us/i.test(x.name))
        || this.voices.find(x => /^en/i.test(x.lang));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech is optional */ }
  }
}
