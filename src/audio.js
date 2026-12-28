export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
      if (this.ctx) {
        this.noiseBuffer = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * 0.14), this.ctx.sampleRate);
        const samples = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
      }
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  shot(freq = 220, vol = 0.14, len = 0.09) {
    if (!this.ctx || vol < 0.008) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const crack = this.ctx.createGain();
    noise.buffer = this.noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(5200, Math.max(900, freq * 8)), t);
    filter.Q.value = 0.72;
    crack.gain.setValueAtTime(vol * 0.62, t);
    crack.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.075, len * 0.78));
    noise.connect(filter).connect(crack).connect(this.ctx.destination);
    noise.start(t);
    noise.stop(t + Math.min(0.08, len));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + len);
    gain.gain.setValueAtTime(vol * 0.48, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + len);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + len);
  }

  boom(vol = 0.28) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.48);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.48);
  }

  elim() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(780, t + 0.09);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.28);
  }
}
