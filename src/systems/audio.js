export function createSoundSystem(isSoundOn, getVolumes) {
  const vols = () => (getVolumes ? getVolumes() : { sfx: 0.85, ambient: 0.75 });
  return {
    ctx: null,
    lastDragAt: 0,
    rainGain: null,
    waterGain: null,
    fireGain: null,
    cabinRainGain: null,
    ambientTimer: 2.5,
    fireTimer: 0.35,
    logPopTimer: 3.2,
    creakTimer: 12.0,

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

    suspendForBackground() {
      try {
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend();
        }
      } catch {
        // Ignore
      }
    },

    resumeFromBackground() {
      try {
        if (isSoundOn() && this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } catch {
        // Ignore
      }
    },

    stopLakeAmbient() {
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

    stopCabinAmbient() {
      try {
        if (this.fireGain && this.ctx) {
          this.fireGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
        }
        if (this.cabinRainGain && this.ctx) {
          this.cabinRainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
        }
      } catch {
        // Ignore
      }
    },

    stopAllAmbient() {
      this.stopLakeAmbient();
      this.stopCabinAmbient();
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

    updateCabinAmbient(dt, { rainIntensity = 0, scene = 'fire' } = {}) {
      if (!isSoundOn() || !this.ctx || this.ctx.state !== 'running') return;
      try {
        const amb = vols().ambient;
        const isFire = scene === 'fire';
        const isForest = scene === 'forest';
        const isNightScene = scene === 'night';
        // 1) Тёплый фон камина (только в сцене «Костёр и дождь»)
        if (!this.fireGain) {
          const bufSize = this.ctx.sampleRate * 2;
          const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          let last = 0;
          for (let i = 0; i < bufSize; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.025 * white) / 1.025;
            data[i] = last * 4.2;
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 185;
          this.fireGain = this.ctx.createGain();
          this.fireGain.gain.value = 0;
          src.connect(filter);
          filter.connect(this.fireGain);
          this.fireGain.connect(this.ctx.destination);
          src.start();
        }
        this.fireGain.gain.setTargetAtTime((amb <= 0.01 || !isFire) ? 0 : 0.068 * amb, this.ctx.currentTime, 0.45);

        // 2) Сцены «Утренний лес» (птицы) и «Тихая ночь» (сверчки)
        if ((isForest || isNightScene) && amb > 0.01) {
          this.ambientTimer -= dt;
          if (this.ambientTimer <= 0) {
            this.ambientTimer = isForest ? (2.6 + Math.random() * 3.8) : (2.2 + Math.random() * 3.4);
            if (isForest && typeof this.playBirdChirp === 'function') this.playBirdChirp();
            else if (isNightScene && typeof this.playCricket === 'function') this.playCricket();
          }
        }

        // 3) Приглушённый дождь за стеклом окна избы (в сцене «Костёр» или при дожде)
        if ((isFire ? (rainIntensity > 0.04 || true) : false) && amb > 0.01) {
          if (!this.cabinRainGain) {
            const bufSize = this.ctx.sampleRate * 2;
            const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 340;
            this.cabinRainGain = this.ctx.createGain();
            this.cabinRainGain.gain.value = 0;
            src.connect(filter);
            filter.connect(this.cabinRainGain);
            this.cabinRainGain.connect(this.ctx.destination);
            src.start();
          }
          this.cabinRainGain.gain.setTargetAtTime(
            Math.min(0.032, rainIntensity * 0.03 * amb),
            this.ctx.currentTime,
            0.5
          );
        } else if (this.cabinRainGain) {
          this.cabinRainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
        }

        if (amb <= 0.02) return;

        // 3) Живое потрескивание дров и углей в камине (частые мелкие + редкие громкие щелчки)
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.playFireCrackle(amb, false);
          this.fireTimer = 0.16 + Math.random() * 0.55;
        }

        // 4) Редкий сочный треск горящего полена
        this.logPopTimer -= dt;
        if (this.logPopTimer <= 0) {
          this.playFireCrackle(amb, true);
          this.logPopTimer = 2.4 + Math.random() * 4.2;
        }

        // 5) Редкий тихий скрип старого дерева
        this.creakTimer -= dt;
        if (this.creakTimer <= 0) {
          this.playWoodCreak(amb);
          this.creakTimer = 14 + Math.random() * 12;
        }
      } catch {
        // Ignore
      }
    },

    playFireCrackle(amb, isLogPop = false) {
      const c = this.ctx;
      if (!c) return;
      try {
        const bursts = isLogPop ? 3 : (Math.random() < 0.45 ? 2 : 1);
        for (let b = 0; b < bursts; b++) {
          const t0 = c.currentTime + b * (0.02 + Math.random() * 0.045);
          const dur = isLogPop ? (0.028 + Math.random() * 0.036) : (0.012 + Math.random() * 0.02);
          const len = Math.max(96, Math.floor(c.sampleRate * dur));
          const buf = c.createBuffer(1, len, c.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            const env = Math.pow(1 - i / len, isLogPop ? 1.9 : 2.6);
            d[i] = (Math.random() * 2 - 1) * env;
          }
          const src = c.createBufferSource();
          src.buffer = buf;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = isLogPop
            ? (650 + Math.random() * 900)
            : (1300 + Math.random() * 2400);
          bp.Q.value = isLogPop ? 1.1 : 1.7;
          const g = c.createGain();
          g.gain.value = (isLogPop ? (0.11 + Math.random() * 0.08) : (0.045 + Math.random() * 0.055)) * amb;
          src.connect(bp);
          bp.connect(g);
          g.connect(c.destination);
          src.start(t0);
        }
      } catch {
        // Ignore
      }
    },

    playWoodCreak(amb) {
      const c = this.ctx;
      if (!c) return;
      try {
        const t = c.currentTime;
        const o = c.createOscillator();
        const filter = c.createBiquadFilter();
        const g = c.createGain();
        o.type = 'sawtooth';
        const base = 95 + Math.random() * 35;
        o.frequency.setValueAtTime(base, t);
        o.frequency.linearRampToValueAtTime(base * 1.18, t + 0.16);
        o.frequency.linearRampToValueAtTime(base * 0.92, t + 0.34);
        filter.type = 'bandpass';
        filter.frequency.value = 320;
        filter.Q.value = 3.5;
        g.gain.setValueAtTime(0.0005, t);
        g.gain.linearRampToValueAtTime(0.009 * amb, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0004, t + 0.36);
        o.connect(filter);
        filter.connect(g);
        g.connect(c.destination);
        o.start(t);
        o.stop(t + 0.38);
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

    playFeederBell() {
      const sfx = vols().sfx;
      if (sfx <= 0.01) return;
      const c = this.ensure();
      if (!c) return;
      const ringOnce = (delaySec) => {
        try {
          const t = c.currentTime + delaySec;
          const freqs = [2180, 3290, 4620];
          freqs.forEach((f, idx) => {
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = idx === 0 ? 'triangle' : 'sine';
            o.frequency.setValueAtTime(f + (Math.random() - 0.5) * 35, t);
            const amp = (idx === 0 ? 0.085 : (idx === 1 ? 0.05 : 0.025)) * sfx;
            g.gain.setValueAtTime(Math.max(0.0005, amp), t);
            g.gain.exponentialRampToValueAtTime(0.0004, t + 0.28);
            o.connect(g);
            g.connect(c.destination);
            o.start(t);
            o.stop(t + 0.3);
          });
        } catch {
          // Ignore audio errors
        }
      };
      ringOnce(0);
      ringOnce(0.11);
      ringOnce(0.24);
    },

    playDragClick(tension = 65) {
      const now = Date.now();
      const norm = Math.max(0, Math.min(1, (tension - 40) / 58));
      const minGap = Math.round(92 - norm * 48); // От 92мс до 44мс (визг на пике!)
      if (now - this.lastDragAt < minGap) return;
      this.lastDragAt = now;
      const freq = Math.round(1120 + norm * 1050); // От 1120 Гц до 2170 Гц
      this.beep(freq, 0.022, 'sawtooth', 0.028 + norm * 0.022);
    },

    playCatch() {
      this.beep(523, 0.12, 'triangle', 0.09);
      setTimeout(() => this.beep(659, 0.12, 'triangle', 0.09), 110);
      setTimeout(() => this.beep(784, 0.24, 'triangle', 0.1), 230);
    },

    playSnap() {
      this.beep(110, 0.28, 'sawtooth', 0.11);
    },

    playThunder() {
      const amb = vols().ambient;
      if (!isSoundOn() || amb <= 0.01) return;
      const c = this.ensure();
      if (!c || c.state !== 'running') return;
      try {
        const dur = 2.6;
        const bufSize = Math.floor(c.sampleRate * dur);
        const buf = c.createBuffer(1, bufSize, c.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.06 * white) / 1.06;
          data[i] = last * 3.2;
        }
        const src = c.createBufferSource();
        src.buffer = buf;

        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(175, c.currentTime);
        filter.frequency.exponentialRampToValueAtTime(62, c.currentTime + dur);

        const g = c.createGain();
        const t = c.currentTime;
        const peak = Math.min(0.24, 0.19 * amb);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.18);
        g.gain.linearRampToValueAtTime(peak * 0.55, t + 0.65);
        g.gain.linearRampToValueAtTime(peak * 0.82, t + 1.05);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

        src.connect(filter);
        filter.connect(g);
        g.connect(c.destination);
        src.start(t);
        src.stop(t + dur + 0.05);
      } catch {
        // Ignore audio errors
      }
    },

    playCatPurr() {
      const sfx = vols().sfx;
      if (!isSoundOn() || sfx <= 0.01) return;
      const c = this.ensure();
      if (!c || c.state !== 'running') return;
      try {
        const t = c.currentTime;
        const dur = 1.65;
        // Тёплое мягкое мурлыканье (26 Гц амплитудная модуляция мягкого тона)
        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        const filter = c.createBiquadFilter();
        const mainGain = c.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(52, t);
        osc.frequency.linearRampToValueAtTime(48, t + dur);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(25, t);
        lfoGain.gain.setValueAtTime(0.04 * sfx, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(210, t);

        mainGain.gain.setValueAtTime(0.001, t);
        mainGain.gain.linearRampToValueAtTime(0.075 * sfx, t + 0.22);
        mainGain.gain.setValueAtTime(0.075 * sfx, t + 1.1);
        mainGain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

        lfo.connect(lfoGain);
        lfoGain.connect(mainGain.gain);
        osc.connect(filter);
        filter.connect(mainGain);
        mainGain.connect(c.destination);

        osc.start(t);
        lfo.start(t);
        osc.stop(t + dur + 0.05);
        lfo.stop(t + dur + 0.05);
      } catch {
        // Ignore audio errors
      }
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
