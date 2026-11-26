// Synthesised sound: engine hum, wind, and event chimes, all from WebAudio.
// No audio files are loaded; every sound is generated at run time.
// Meridian Ridge Run — original code, written for this entry.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.windGain = null;
  }

  // Must be called from a user gesture at least once; safe to call any time.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'square';
      this.engineOsc2.frequency.value = 110;
      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.25;
      this.engineOsc.connect(this.engineGain);
      this.engineOsc2.connect(osc2Gain);
      osc2Gain.connect(this.engineGain);
      this.engineOsc.start();
      this.engineOsc2.start();
      // Looping filtered noise for wind.
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 700;
      filter.Q.value = 0.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      noise.connect(filter);
      filter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);
      noise.start();
    } catch (e) {
      this.ctx = null;
    }
  }

  setEngine(throttle, speed, flying) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const level = flying ? 0.045 + throttle * 0.05 : 0;
    this.engineGain.gain.setTargetAtTime(level, t, 0.1);
    this.engineOsc.frequency.setTargetAtTime(48 + throttle * 70 + speed * 0.25, t, 0.1);
    this.engineOsc2.frequency.setTargetAtTime(96 + throttle * 140 + speed * 0.5, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed * 0.00035) : 0, t, 0.15);
  }

  blip(freq, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch (e) {}
  }

  ring() {
    this.blip(880, 0.14, 'sine', 0.14);
    setTimeout(() => this.blip(1318, 0.2, 'sine', 0.14), 90);
  }

  perfect() {
    this.blip(1046, 0.12, 'triangle', 0.14);
    setTimeout(() => this.blip(1568, 0.22, 'triangle', 0.14), 80);
  }

  alarm() {
    this.blip(440, 0.16, 'square', 0.06);
  }

  crash() {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.5);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    } catch (e) {}
  }

  land() {
    this.blip(523, 0.15, 'triangle', 0.14);
    setTimeout(() => this.blip(659, 0.15, 'triangle', 0.14), 120);
    setTimeout(() => this.blip(784, 0.3, 'triangle', 0.14), 240);
  }
}
