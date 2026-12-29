(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  class FloodWater {
    constructor() {
      this.reset(1, 0);
    }

    reset(levelNum, floorY) {
      this.y = floorY + 260;
      this.baseSpeed = Math.min(
        CONFIG.MAX_WATER_SPEED,
        CONFIG.BASE_WATER_SPEED + (levelNum - 1) * CONFIG.WATER_SPEED_PER_LEVEL
      );
      this.currentSpeed = this.baseSpeed;
      this.waveTime = 0;
    }

    update(dt, playerY, active) {
      this.waveTime += dt;
      if (!active) return;

      // Rubber-band slightly if the player is very far ahead so tension stays high
      const distAhead = this.y - playerY;
      const boost = distAhead > 460 ? 1.55 : distAhead > 320 ? 1.2 : 1.0;
      this.currentSpeed = this.baseSpeed * boost;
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
