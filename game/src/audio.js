// Embervale Courier — tiny synthesized soundscape: pickup chimes, a scooter
// putter and a soft pentatonic breeze. No audio files, all WebAudio.
"use strict";
const EVA = window.EV || (window.EV = {});

EVA.audio = {
  ctx: null,
  enabled: true,
  breezeTimer: 0,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, gain, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain || 0.08, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  pickup() { this.tone(660, 0.14, "triangle", 0.09); this.tone(990, 0.2, "triangle", 0.07); },
  deliver() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.24, "triangle", 0.09), i * 95));
  },
  talk() { this.tone(440, 0.09, "square", 0.03, 520); },
  mount() { this.tone(140, 0.3, "sawtooth", 0.05, 260); },
  discover() { this.tone(784, 0.3, "sine", 0.09); this.tone(1175, 0.42, "sine", 0.07); },
  win() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.4, "triangle", 0.1), i * 140));
  },

  // A slow pentatonic pluck every few seconds while exploring.
  breeze(dt) {
    if (!this.enabled || !this.ctx) return;
    this.breezeTimer -= dt;
    if (this.breezeTimer <= 0) {
      this.breezeTimer = 3.2 + Math.random() * 3.5;
      const scale = [262, 294, 330, 392, 440, 523];
      this.tone(scale[Math.floor(Math.random() * scale.length)], 1.4, "sine", 0.025);
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
};
