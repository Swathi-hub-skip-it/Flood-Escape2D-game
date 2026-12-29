(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  /**
   * Rising floodwater simulation with configurable starting level,
   * per-level rising speeds, and delta-time-consistent movement.
   */
  class FloodWater {
    constructor() {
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
      if (!active) return;

      // Increase water height continuously using delta time
      this.currentSpeed = this.baseSpeed;
      this.y -= this.currentSpeed * dt;
    }

    surfaceHeightAt(x) {
      return (
        this.y +
        Math.sin(x * 0.018 + this.waveTime * 2.8) * 6 +
        Math.cos(x * 0.037 - this.waveTime * 2.1) * 3
      );
    }

    isPlayerSubmerged(player) {
      const midX = player.x + player.w * 0.5;
      const surface = this.surfaceHeightAt(midX);
      return player.y + player.h * 0.62 > surface;
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.FloodWater = FloodWater;
})(window);
