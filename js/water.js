(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  /**
   * Rising floodwater simulation with configurable starting level,
   * per-level rising speeds, danger/failure checks, waves, and bubbles.
   */
  class FloodWater {
    constructor() {
      this.bubbles = [];
      this.reset(1, 0);
    }

    getSpeedForLevel(levelNum) {
      const table = CONFIG.LEVEL_WATER_SPEEDS || {};
      if (typeof table[levelNum] === 'number') {
        return Math.min(CONFIG.MAX_WATER_SPEED, Math.max(0, table[levelNum]));
      }
      return Math.min(
        CONFIG.MAX_WATER_SPEED,
        CONFIG.BASE_WATER_SPEED + Math.max(0, levelNum - 1) * CONFIG.WATER_SPEED_PER_LEVEL
      );
    }

    reset(levelNum, floorY, options) {
      const opts = options || {};
      const startOffset = typeof opts.startOffset === 'number'
        ? opts.startOffset
        : (typeof CONFIG.WATER_START_OFFSET === 'number' ? CONFIG.WATER_START_OFFSET : 34);

      this.floorY = floorY;
      this.startY = typeof opts.startY === 'number' ? opts.startY : (floorY + startOffset);
      this.y = this.startY;
      this.baseSpeed = typeof opts.speed === 'number' ? opts.speed : this.getSpeedForLevel(levelNum);
      this.currentSpeed = this.baseSpeed;
      this.waveTime = 0;

      // Lightweight rising bubbles (normalized x in [0,1], depth offset below surface)
      const count = CONFIG.WATER_BUBBLE_COUNT || 18;
      this.bubbles = [];
      for (let i = 0; i < count; i++) {
        this.bubbles.push({
          nx: Math.random(),
          depth: Math.random() * 140,
          r: 2 + Math.random() * 3.5,
          speed: 22 + Math.random() * 32,
          drift: Math.random() * Math.PI * 2
        });
      }
    }

    setSpeed(speed) {
      if (typeof speed === 'number' && speed >= 0) {
        this.baseSpeed = Math.min(CONFIG.MAX_WATER_SPEED, speed);
        this.currentSpeed = this.baseSpeed;
      }
    }

    getHeight() {
      return Math.max(0, this.startY - this.y);
    }

    update(dt, playerY, active) {
      this.waveTime += dt;

      // Update lightweight bubbles
      for (let i = 0; i < this.bubbles.length; i++) {
        const b = this.bubbles[i];
        b.depth -= b.speed * dt;
        if (b.depth < 6) {
          b.depth = 100 + Math.random() * 120;
          b.nx = Math.random();
        }
      }

      if (!active) return;

      // Increase water height continuously using delta time
      this.currentSpeed = this.baseSpeed;
      this.y -= this.currentSpeed * dt;
    }

    surfaceHeightAt(x, layerOffset) {
      const phase = layerOffset || 0;
      return (
        this.y +
        Math.sin(x * 0.018 + this.waveTime * 2.8 + phase) * 6 +
        Math.cos(x * 0.037 - this.waveTime * 2.1 - phase) * 3
      );
    }

    /** True when the player's feet touch the animated wave surface. */
    isPlayerTouching(player) {
      const midX = player.x + player.w * 0.5;
      const surface = this.surfaceHeightAt(midX);
      return player.y + player.h >= surface;
    }

    /** True when the player is submerged beyond CONFIG.WATER_SUBMERGE_RATIO. */
    isPlayerSubmerged(player) {
      const midX = player.x + player.w * 0.5;
      const surface = this.surfaceHeightAt(midX);
      const ratio = typeof CONFIG.WATER_SUBMERGE_RATIO === 'number' ? CONFIG.WATER_SUBMERGE_RATIO : 0.62;
      return player.y + player.h * ratio > surface;
    }

    /** True when floodwater is dangerously close below the player. */
    isPlayerInDanger(player) {
      const midX = player.x + player.w * 0.5;
      const surface = this.surfaceHeightAt(midX);
      const dist = surface - (player.y + player.h);
      const threshold = typeof CONFIG.WATER_DANGER_DISTANCE === 'number' ? CONFIG.WATER_DANGER_DISTANCE : 85;
      return dist <= threshold;
    }

    /** Evaluates the configured failure condition (touch vs. submerged). */
    hasFailed(player) {
      if (CONFIG.WATER_FAIL_ON_TOUCH) {
        return this.isPlayerTouching(player);
      }
      return this.isPlayerSubmerged(player);
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.FloodWater = FloodWater;
})(window);
