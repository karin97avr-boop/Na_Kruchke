export function createSoundSystem(isSoundOn, getVolumes) {
  const vols = () => (getVolumes ? getVolumes() : { sfx: 0.85, ambient: 0.75 });
  return {
    ctx: null,
    lastDragAt: 0,
    rainGain: null,
    waterGain: null,
    ambientTimer: 2.5,

    ensure() {
      if (!isSoundOn()) return null;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } catch {
        return null;
      }
      return this.ctx;
    },

    stopAllAmbient() {
      try {
        if (this.rainGain && this.ctx) {
          this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
        }
        if (this.waterGain && this.ctx) {
          this.waterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
        }
      } catch {
        // Ignore
      }
    },

    updateRain(intensity) {
      try {
        const amb = vols().ambient;
        if (!isSoundOn() || intensity <= 0.04 || amb <= 0.01) {
          if (this.rainGain && this.ctx) {
            this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
          }
          return;
        }
        const c = this.ensure();
        if (!c || c.state !== 'running') return;
        if (!this.rainGain) {
          const bufSize = c.sampleRate * 2;
          const buf = c.createBuffer(1, bufSize, c.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

          const noise = c.createBufferSource();
          noise.buffer = buf;
          noise.loop = true;

          const filter = c.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 950;

          this.rainGain = c.createGain();
          this.rainGain.gain.value = 0;

          noise.connect(filter);
          filter.connect(this.rainGain);
          this.rainGain.connect(c.destination);
          noise.start();
        }
        this.rainGain.gain.setTargetAtTime(Math.min(0.07, intensity * 0.06 * vols().ambient), c.currentTime, 0.35);
      } catch {
        // Ignore audio errors
      }
    },

    updateAmbient(dt, { isNight, isWinter, rainIntensity }) {
      if (!isSoundOn() || !this.ctx || this.ctx.state !== 'running') return;
      try {
        // Gentle water lapping when not frozen
        if (!this.waterGain) {
          const bufSize = this.ctx.sampleRate * 2;
          const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < bufSize; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.03 * white) / 1.03;
            data[i] = last * 3.5;
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 280;
          filter.Q.value = 0.8;
          this.waterGain = this.ctx.createGain();
          this.waterGain.gain.value = 0;
          src.connect(filter);
          filter.connect(this.waterGain);
          this.waterGain.connect(this.ctx.destination);
          src.start();
        }
        const amb = vols().ambient;
        const waterTarget = isWinter || amb <= 0.01 ? 0 : 0.022 * amb;
        this.waterGain.gain.setTargetAtTime(waterTarget, this.ctx.currentTime, 0.5);

        // Occasional birds (day, dry, non-winter) or crickets (night, dry, non-winter)
        this.ambientTimer -= dt;
        if (this.ambientTimer <= 0) {
          if (rainIntensity < 0.25 && !isWinter && amb > 0.05) {
            if (isNight) {
              this.playCricket();
              this.ambientTimer = 2.6 + Math.random() * 3.8;
            } else {
              this.playBirdChirp();
              this.ambientTimer = 4.5 + Math.random() * 6.5;
            }
          } else {
            this.ambientTimer = 3.0;
          }
        }
      } catch {
        // Ignore
      }
    },

    playBirdChirp() {
      const c = this.ctx;
      if (!c || c.state !== 'running') return;
      try {
        const now = c.currentTime;
        const base = 2400 + Math.random() * 1100;
        for (let i = 0; i < 2; i++) {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'sine';
          const t0 = now + i * 0.11;
          o.frequency.setValueAtTime(base, t0);
          o.frequency.exponentialRampToValueAtTime(base * 1.28, t0 + 0.06);
          const amb = vols().ambient;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.018 * amb, t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.09);
          o.connect(g);
          g.connect(c.destination);
          o.start(t0);
          o.stop(t0 + 0.1);
        }
      } catch {
        // Ignore
      }
    },

    playCricket() {
      const c = this.ctx;
      if (!c || c.state !== 'running') return;
      try {
        const now = c.currentTime;
        for (let i = 0; i < 3; i++) {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'triangle';
          const t0 = now + i * 0.07;
          o.frequency.setValueAtTime(4200 + Math.random() * 200, t0);
          const amb = vols().ambient;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.012 * amb, t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.055);
          o.connect(g);
          g.connect(c.destination);
          o.start(t0);
          o.stop(t0 + 0.06);
        }
      } catch {
        // Ignore
      }
    },

    beep(freq, dur, type = 'sine', vol = 0.08) {
      const sfx = vols().sfx;
      if (sfx <= 0.01) return;
      const c = this.ensure();
      if (!c) return;
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, c.currentTime);
        g.gain.setValueAtTime(Math.max(0.001, (vol || 0.08) * sfx), c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        o.connect(g);
        g.connect(c.destination);
        o.start();
        o.stop(c.currentTime + dur);
      } catch {
        // Ignore audio errors
      }
    },

    playCast() {
      this.beep(260, 0.14, 'triangle', 0.08);
    },

    playIceDrill() {
      this.beep(180, 0.09, 'sawtooth', 0.06);
      setTimeout(() => this.beep(220, 0.09, 'sawtooth', 0.06), 85);
      setTimeout(() => this.beep(150, 0.12, 'triangle', 0.08), 175);
    },

    playSplash() {
      this.beep(140, 0.2, 'sine', 0.11);
    },

    playRelease() {
      this.beep(320, 0.12, 'sine', 0.07);
      setTimeout(() => this.beep(190, 0.18, 'sine', 0.09), 90);
    },

    playBite() {
      this.beep(780, 0.08, 'square', 0.07);
      setTimeout(() => this.beep(980, 0.1, 'square', 0.07), 110);
    },

    playDragClick() {
      const now = Date.now();
      if (now - this.lastDragAt < 85) return;
      this.lastDragAt = now;
      this.beep(1320, 0.025, 'sawtooth', 0.03);
    },

    playCatch() {
      this.beep(523, 0.12, 'triangle', 0.09);
      setTimeout(() => this.beep(659, 0.12, 'triangle', 0.09), 110);
      setTimeout(() => this.beep(784, 0.24, 'triangle', 0.1), 230);
    },

    playSnap() {
      this.beep(110, 0.28, 'sawtooth', 0.11);
    },
  };
}

export function safeVibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // Ignore vibration errors
  }
}
