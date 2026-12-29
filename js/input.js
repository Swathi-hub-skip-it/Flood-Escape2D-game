(function (global) {
  'use strict';

  /**
   * Handles keyboard and touch controls without coupling to game rules or rendering.
   */
  class InputManager {
    constructor(callbacks) {
      this.callbacks = callbacks || {};
      this.state = {
        left: false,
        right: false,
        jumpHeld: false,
        jumpPressed: false
      };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._boundTouchCleanups = [];
    }

    attach() {
      window.addEventListener('keydown', this._onKeyDown, { passive: false });
      window.addEventListener('keyup', this._onKeyUp);
      this._bindTouch('touch-left', () => { this.state.left = true; }, () => { this.state.left = false; });
      this._bindTouch('touch-right', () => { this.state.right = true; }, () => { this.state.right = false; });
      this._bindTouch(
        'touch-jump',
        () => {
          if (this.callbacks.onUnlockAudio) this.callbacks.onUnlockAudio();
          this.state.jumpPressed = true;
          this.state.jumpHeld = true;
        },
        () => {
          this.state.jumpHeld = false;
        }
      );
    }

    detach() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      this._boundTouchCleanups.forEach(fn => fn());
      this._boundTouchCleanups.length = 0;
    }

    reset() {
      this.state.left = false;
      this.state.right = false;
      this.state.jumpHeld = false;
      this.state.jumpPressed = false;
    }

    isTouchDevice() {
      return (
        (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
        'ontouchstart' in window
      );
    }

    _bindTouch(id, onDown, onUp) {
      const el = document.getElementById(id);
      if (!el) return;
      const start = (ev) => {
        ev.preventDefault();
        if (this.callbacks.onUnlockAudio) this.callbacks.onUnlockAudio();
        onDown();
      };
      const end = (ev) => {
        ev.preventDefault();
        onUp();
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
      this._boundTouchCleanups.push(() => {
        el.removeEventListener('pointerdown', start);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', end);
        el.removeEventListener('pointerleave', end);
      });
    }

    _onKeyDown(e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.state.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.state.right = true;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (this.callbacks.onConfirmAction && this.callbacks.onConfirmAction()) {
          return;
        }
        if (!e.repeat) this.state.jumpPressed = true;
        this.state.jumpHeld = true;
      }

      if (e.code === 'Enter' && this.callbacks.onConfirmAction) {
        this.callbacks.onConfirmAction();
      }

      if ((e.code === 'KeyP' || e.code === 'Escape') && this.callbacks.onPauseToggle) {
        this.callbacks.onPauseToggle();
      }

      if (e.code === 'KeyR' && this.callbacks.onRestart) {
        this.callbacks.onRestart();
      }
    }

    _onKeyUp(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.state.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.state.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.state.jumpHeld = false;
      }
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.InputManager = InputManager;
})(window);
