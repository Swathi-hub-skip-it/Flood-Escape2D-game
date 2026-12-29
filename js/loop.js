(function (global) {
  'use strict';

  /**
   * Single-instance requestAnimationFrame game loop with clamped delta-time.
   * Separates update(dt) and render() calls and guarantees only one active loop.
   */
  class GameLoop {
    constructor(options) {
      const opts = options || {};
      this.onUpdate = typeof opts.update === 'function' ? opts.update : function () {};
      this.onRender = typeof opts.render === 'function' ? opts.render : function () {};
      this.maxDelta = typeof opts.maxDelta === 'number' && opts.maxDelta > 0 ? opts.maxDelta : 0.05;

      this.running = false;
      this.rafId = null;
      this.lastTimestamp = null;

      this._tick = this._tick.bind(this);
      this._onVisibilityChange = this._onVisibilityChange.bind(this);
    }

    start() {
      if (this.running) return false;
      this.running = true;
      this.lastTimestamp = null;
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', this._onVisibilityChange);
      }
      this.rafId = global.requestAnimationFrame(this._tick);
      return true;
    }

    stop() {
      if (!this.running) return;
      this.running = false;
      if (this.rafId !== null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(this.rafId);
      }
      this.rafId = null;
      this.lastTimestamp = null;
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', this._onVisibilityChange);
      }
    }

    _onVisibilityChange() {
      // Reset timestamp when returning to the tab to avoid a large delta-time spike.
      if (typeof document !== 'undefined' && !document.hidden) {
        this.lastTimestamp = null;
      }
    }

    _tick(timestamp) {
      if (!this.running) return;

      const now = typeof timestamp === 'number' ? timestamp : global.performance.now();
      let dt = 0;
      if (this.lastTimestamp !== null) {
        dt = Math.min(this.maxDelta, Math.max(0, (now - this.lastTimestamp) / 1000));
      }
      this.lastTimestamp = now;

      // Separate update and render phases
      this.onUpdate(dt);
      this.onRender();

      this.rafId = global.requestAnimationFrame(this._tick);
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.GameLoop = GameLoop;
})(window);
