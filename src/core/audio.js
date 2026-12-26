// Procedural Web Audio API sound effects — zero external audio assets needed, works offline on mobile

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = m;
  }

  _tone(freq, duration, type = 'sine', gainPeak = 0.14, freqEnd = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  tick(urgent = false) {
    this._tone(urgent ? 1150 : 880, 0.04, 'square', urgent ? 0.09 : 0.045);
  }

  click() {
    this._tone(520, 0.04, 'triangle', 0.12, 240);
  }

  wireSnip() {
    if (this.muted || !this.ctx) return;
    // Short filtered noise burst + metallic ping
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.07);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    this._tone(1600, 0.05, 'triangle', 0.07, 900);
  }

  buttonDown() {
    this._tone(210, 0.05, 'sine', 0.14, 140);
  }

  buttonUp() {
    this._tone(320, 0.045, 'sine', 0.12, 420);
  }

  simonTone(color) {
    const freqs = { red: 330, blue: 440, green: 554.37, yellow: 659.25 };
    this._tone(freqs[color] || 440, 0.28, 'sine', 0.16);
  }

  morseBeep(durationSec = 0.12) {
    this._tone(680, Math.max(0.05, durationSec), 'sine', 0.07);
  }

  moduleSolved() {
    if (this.muted || !this.ctx) return;
    this._tone(523.25, 0.14, 'triangle', 0.14);
    setTimeout(() => this._tone(659.25, 0.14, 'triangle', 0.14), 100);
    setTimeout(() => this._tone(783.99, 0.24, 'triangle', 0.16), 200);
  }

  strike() {
    if (this.muted || !this.ctx) return;
    this._tone(155, 0.38, 'sawtooth', 0.2, 110);
    this._tone(148, 0.38, 'square', 0.12, 104);
  }

  victory() {
    if (this.muted || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this._tone(n, 0.32, 'triangle', 0.16), idx * 120);
    });
  }

  explode() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = 1.6;
    const bufSize = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.8);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    this._tone(90, 0.9, 'sawtooth', 0.28, 24);
  }
}

export const sound = new SoundEngine();
