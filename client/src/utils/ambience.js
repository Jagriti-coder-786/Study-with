// Reusable native Web Audio API procedural ambience engine
class AmbienceEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sourceNode = null;
    this.filterNode = null;
    this.isPlaying = false;
    this.currentMode = 'rain';
    this.volume = 0.4;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _stopNodesOnly() {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }
    if (this.filterNode) {
      try {
        this.filterNode.disconnect();
      } catch {
        // ignore
      }
      this.filterNode = null;
    }
  }

  start(mode = this.currentMode, volume = this.volume) {
    if (!this._ensureContext()) return false;
    this.currentMode = mode;
    this.volume = volume;
    this._stopNodesOnly();

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (mode === 'white_noise') {
        data[i] = white * 0.22;
      } else {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * (mode === 'rain' ? 2.6 : 1.5);
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = mode === 'rain' ? 'bandpass' : mode === 'white_noise' ? 'allpass' : 'lowpass';
    filter.frequency.setValueAtTime(
      mode === 'rain' ? 1100 : mode === 'cafe' ? 650 : 420,
      this.ctx.currentTime
    );

    source.connect(filter);
    filter.connect(this.masterGain);
    source.start();

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(volume, now + 0.15);

    this.sourceNode = source;
    this.filterNode = filter;
    this.isPlaying = true;
    return true;
  }

  setVolume(volume) {
    this.volume = volume;
    if (this.masterGain && this.ctx && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(volume, now + 0.05);
    }
  }

  stop() {
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(0, now + 0.1);
    }
    this._stopNodesOnly();
    this.isPlaying = false;
  }
}

export const ambienceEngine = new AmbienceEngine();
