// Emberlight Pier — original synthesized sounds (WebAudio oscillators and
// filtered noise; no audio files, nothing fetched). Starts on first input,
// M toggles mute. Every cue is a few notes composed for this game.

export class PierSounds {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, at, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(at, dur, gain = 0.08, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = this.ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  play(cue) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    switch (cue) {
      case 'cast': this.noise(0, 0.35, 0.05, 1400); this.tone(520, 0, 0.3, 'sine', 0.04, 240); break;
      case 'bite': this.tone(880, 0, 0.12, 'triangle', 0.14); this.tone(1174, 0.1, 0.18, 'triangle', 0.14); this.noise(0, 0.2, 0.07, 700); break;
      case 'catch':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.09, 0.32, 'triangle', 0.13));
        this.noise(0, 0.4, 0.06, 600);
        break;
      case 'snap': this.tone(220, 0, 0.35, 'sawtooth', 0.07, 70); this.noise(0, 0.25, 0.09, 500); break;
      case 'buy': this.tone(1318, 0, 0.14, 'sine', 0.1); this.tone(1760, 0.08, 0.22, 'sine', 0.1); break;
      default: break;
    }
  }
}
