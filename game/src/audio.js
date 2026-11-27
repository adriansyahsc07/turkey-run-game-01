// Gobble & Run — sound effects, all synthesised with WebAudio oscillators.
// No audio files: every squawk, ding and thud is generated in code on the fly.

export class SoundKitchen {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a user gesture, so the context is
  // created lazily on the first key press or click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
  }

  tone(freqFrom, freqTo, duration, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // The turkey's panicked squawk when it leaves the ground.
  squawk() {
    this.tone(880, 320, 0.16, 'sawtooth', 0.12);
    this.tone(1320, 500, 0.12, 'square', 0.05, 0.03);
  }

  duckSqueak() {
    this.tone(500, 240, 0.1, 'triangle', 0.1);
  }

  // Bright little chime for every ear of corn grabbed.
  cornDing(step = 0) {
    const base = 660 * Math.pow(1.059, Math.min(step, 12));
    this.tone(base, base, 0.09, 'sine', 0.14);
    this.tone(base * 1.5, base * 1.5, 0.12, 'sine', 0.1, 0.05);
  }

  // Dull thud plus a descending slide when the turkey trips.
  stumbleThud() {
    this.tone(160, 55, 0.22, 'sine', 0.3);
    this.tone(420, 90, 0.3, 'sawtooth', 0.08, 0.02);
  }

  farmerShout() {
    this.tone(220, 180, 0.14, 'square', 0.07);
    this.tone(196, 160, 0.16, 'square', 0.07, 0.16);
  }

  caughtSting() {
    this.tone(392, 392, 0.16, 'triangle', 0.16);
    this.tone(370, 370, 0.16, 'triangle', 0.16, 0.16);
    this.tone(349, 349, 0.16, 'triangle', 0.16, 0.32);
    this.tone(311, 233, 0.42, 'triangle', 0.18, 0.48);
  }

  escapeFanfare() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((n, i) => this.tone(n, n, 0.16, 'triangle', 0.15, i * 0.11));
  }
}
