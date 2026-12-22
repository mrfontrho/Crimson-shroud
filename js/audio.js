'use strict';
// ---- Synthesised sound effects + a tiny chiptune sequencer (Web Audio, no files) ----

const AU = {
  ctx: null, sfxOn: true, musicOn: true, last: {},
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C();
      this.out = this.ctx.createGain(); this.out.gain.value = 0.55; this.out.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain(); this.sfx.connect(this.out);
      this.mus = this.ctx.createGain(); this.mus.gain.value = 0.32; this.mus.connect(this.out);
      const len = this.ctx.sampleRate; this.nbuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (this.wantMusic) this.startMusic(this.wantMusic);
    } catch (e) { this.ctx = null; }
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(f, dur, type = 'square', vol = 0.1, slide = 0, t0 = 0, dest) {
    const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq = 2000, t0 = 0, dest, q = 0.7) {
    const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.2), t + dur); f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  play(n) {
    if (!this.ctx || !this.sfxOn) return;
    const now = this.ctx.currentTime, gap = { shoot: 0.07, coin: 0.05, hit: 0.05, hurt: 0.06, pop: 0.03, zap: 0.08, rocket: 0.12, clang: 0.09, blade: 0.15, break: 0.05 }[n] || 0;
    if (gap && now - (this.last[n] || 0) < gap) return; this.last[n] = now;
    switch (n) {
      case 'shoot': this.tone(880, 0.05, 'square', 0.025, 0.5); break;
      case 'cannon': this.tone(160, 0.18, 'sawtooth', 0.06, 0.4); this.noise(0.15, 0.08, 1200); break;
      case 'zap': this.tone(1400, 0.08, 'sawtooth', 0.03, 0.3); this.noise(0.06, 0.04, 6000); break;
      case 'rocket': this.noise(0.25, 0.04, 3000); break;
      case 'hit': this.noise(0.04, 0.05, 4000); break;
      case 'pop': this.noise(0.18, 0.14, 1800); this.tone(220, 0.12, 'square', 0.04, 0.4); break;
      case 'boom': this.noise(0.45, 0.25, 1400); this.tone(110, 0.35, 'sawtooth', 0.08, 0.3); break;
      case 'bigboom': this.noise(1.4, 0.4, 900); this.tone(70, 1.1, 'sawtooth', 0.14, 0.3); this.noise(0.8, 0.25, 2200, 0.25); break;
      case 'coin': this.tone(1320, 0.06, 'square', 0.035); this.tone(1980, 0.08, 'square', 0.03, 0, 0.05); break;
      case 'hurt': this.noise(0.25, 0.2, 1000); this.tone(140, 0.2, 'square', 0.08, 0.5); break;
      case 'bomb': this.noise(1.6, 0.45, 600); this.tone(55, 1.4, 'sine', 0.3, 0.5); this.tone(880, 0.6, 'triangle', 0.08, 0.2); break;
      case 'roar': this.tone(190, 0.5, 'sawtooth', 0.06, 0.45); this.noise(0.5, 0.06, 900); break;
      case 'siren': for (let i = 0; i < 3; i++) { this.tone(440, 0.45, 'square', 0.05, 1.5, i * 0.9); this.tone(660, 0.45, 'square', 0.05, 0.66, i * 0.9 + 0.45); } break;
      case 'level': [0, 4, 7, 12, 16].forEach((s, i) => this.tone(523 * Math.pow(2, s / 12), 0.18, 'square', 0.05, 0, i * 0.08)); break;
      case 'pickup': [0, 7, 12].forEach((s, i) => this.tone(660 * Math.pow(2, s / 12), 0.12, 'triangle', 0.08, 0, i * 0.06)); break;
      case 'buy': this.tone(660, 0.08, 'square', 0.05); this.tone(990, 0.14, 'square', 0.05, 0, 0.08); break;
      case 'beam': this.tone(1200, 0.3, 'sawtooth', 0.05, 0.15); this.noise(0.25, 0.1, 5000); break;
      case 'clang': this.tone(1700, 0.09, 'triangle', 0.06, 0.8); this.noise(0.03, 0.04, 7000); break;
      case 'blade': this.noise(0.16, 0.05, 5500); this.tone(700, 0.14, 'triangle', 0.03, 1.6); break;
      case 'strike': this.noise(0.35, 0.16, 6500); this.tone(1500, 0.3, 'sawtooth', 0.06, 0.12); this.tone(90, 0.3, 'sine', 0.16, 0.5); break;
      case 'break': this.noise(0.3, 0.16, 3200); this.tone(320, 0.25, 'square', 0.06, 0.4); break;
      case 'tele': this.tone(300, 0.3, 'square', 0.04, 2.2); break;
      case 'od': [0, 5, 10, 15].forEach((k, i) => this.tone(440 * Math.pow(2, k / 12), 0.1, 'sawtooth', 0.04, 0, i * 0.05)); break;
      case 'click': this.tone(520, 0.04, 'square', 0.04); break;
      case 'deny': this.tone(180, 0.18, 'square', 0.06, 0.7); break;
    }
  },
  // ---- music ----
  mode: null, timer: null,
  startMusic(mode) {
    this.wantMusic = mode;
    if (!this.ctx) return;
    if (this.mode === mode && this.timer) return;
    this.mode = mode; this.step = 0; this.next = this.ctx.currentTime + 0.08;
    if (!this.timer) this.timer = setInterval(() => this.sched(), 25);
  },
  stopMusic() { clearInterval(this.timer); this.timer = null; this.mode = null; },
  sched() {
    const c = this.ctx; if (!c) return;
    const bpm = this.mode === 'boss' ? 156 : this.mode === 'menu' ? 104 : 132, spb = 60 / bpm / 4;
    while (this.next < c.currentTime + 0.12) { if (this.musicOn) this.note(this.step, this.next - c.currentTime); this.next += spb; this.step++; }
  },
  note(s, t0) {
    const mf = m => 440 * Math.pow(2, (m - 69) / 12);
    const prog = this.mode === 'boss' ? [[40, 0], [41, 1], [40, 0], [43, 1]] : this.mode === 'menu' ? [[45, 0], [41, 1], [43, 1], [40, 0]] : [[45, 0], [41, 1], [43, 1], [40, 0]];
    const bar = Math.floor(s / 16) % 4, i = s % 16, [root, maj] = prog[bar];
    const chord = [0, maj ? 4 : 3, 7, 12];
    const M = this.mus;
    if (this.mode === 'menu') {
      if (i % 4 === 0) this.tone(mf(root), 0.5, 'triangle', 0.22, 0, t0, M);
      if (i % 2 === 0) this.tone(mf(root + 24 + chord[(i / 2) % 4]), 0.25, 'square', 0.025, 0, t0, M);
      return;
    }
    if (i % 2 === 0) this.tone(mf(root + (i % 4 === 2 ? 12 : 0)), 0.14, 'square', 0.07, 0, t0, M);
    if (i % 4 === 0) this.tone(150, 0.12, 'sine', 0.35, 0.3, t0, M);
    if (i % 4 === 2) this.noise(0.04, 0.05, 8000, t0, M);
    if (i === 4 || i === 12) this.noise(0.12, 0.12, 2500, t0, M);
    const arp = root + 24 + chord[i % 4] + (i >= 8 ? 12 : 0);
    this.tone(mf(arp), 0.09, 'square', 0.022, 0, t0, M);
    const mel = this.mode === 'boss' ? [0, -1, 3, -1, 7, -1, 6, 3, 0, -1, 12, -1, 10, 7, 6, 3] : [12, -1, 10, -1, 7, -1, -1, 3, 5, -1, 7, -1, 3, -1, 2, -1];
    if (bar % 2 === 1 && mel[i] >= 0) this.tone(mf(root + 24 + mel[i]), 0.16, 'triangle', 0.09, 0, t0, M);
  },
};
