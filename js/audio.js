(function (global) {
  'use strict';

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    unlock() {
      if (!this.ctx && (global.AudioContext || global.webkitAudioContext)) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    playTone(freqStart, freqEnd, duration, type, gainPeak) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    jump() {
      this.playTone(230, 520, 0.13, 'triangle', 0.08);
    }

    wallJump() {
      this.playTone(290, 620, 0.12, 'triangle', 0.08);
    }

    land() {
      this.playTone(130, 65, 0.07, 'sine', 0.05);
    }

    orb() {
      this.playTone(580, 980, 0.16, 'sine', 0.08);
    }

    target() {
      this.playTone(520, 760, 0.12, 'triangle', 0.065);
    }

    splash() {
      this.playTone(190, 55, 0.35, 'sawtooth', 0.07);
    }

    clear() {
      this.playTone(440, 660, 0.18, 'triangle', 0.08);
      setTimeout(() => this.playTone(660, 880, 0.24, 'triangle', 0.08), 110);
    }

    crumble() {
      this.playTone(110, 48, 0.16, 'triangle', 0.055);
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.SoundManager = SoundManager;
})(window);
