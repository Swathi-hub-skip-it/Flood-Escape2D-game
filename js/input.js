(function (global) {
  'use strict';

  const PREVENT_DEFAULT_CODES = new Set([
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Space'
  ]);

  const PREVENT_DEFAULT_KEYS = new Set([
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    ' ',
    'Spacebar'
  ]);

  const ACTION_KEYS = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    jump: ['Space', 'ArrowUp', 'KeyW'],
    restart: ['KeyR'],
    pause: ['KeyP', 'Escape']
  };

  /**
   * Handles keyboard and touch input with full press, hold, and release tracking.
   * Prevents unwanted browser scrolling on arrow keys and Space.
   */
  class InputManager {
    constructor(callbacks) {
      this.callbacks = callbacks || {};

      // Low-level per-key state tracking (keyed by KeyboardEvent.code)
      this.keysHeld = new Set();
      this.keysPressed = new Set();
      this.keysReleased = new Set();

      // Touch button state kept separate so keyboard and touch never clobber each other
      this._touch = {
        left: false,
        right: false,
        jump: false
      };

      // High-level action snapshot consumed by Player / GameEngine
      this.state = {
        left: false,
        right: false,
        jumpHeld: false,
        jumpPressed: false,
        jumpReleased: false
      };

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onBlur = this._onBlur.bind(this);
      this._boundTouchCleanups = [];
    }

    attach() {
      window.addEventListener('keydown', this._onKeyDown, { passive: false });
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);

      this._bindTouch(
        'touch-left',
        () => { this._touch.left = true; this._syncState(); },
        () => { this._touch.left = false; this._syncState(); }
      );
      this._bindTouch(
        'touch-right',
        () => { this._touch.right = true; this._syncState(); },
        () => { this._touch.right = false; this._syncState(); }
      );
      this._bindTouch(
        'touch-jump',
        () => {
          if (this.callbacks.onUnlockAudio) this.callbacks.onUnlockAudio();
          this._touch.jump = true;
          this.state.jumpPressed = true;
          this._syncState();
        },
        () => {
          this._touch.jump = false;
          this.state.jumpReleased = true;
          this._syncState();
        }
      );
    }

    detach() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
      this._boundTouchCleanups.forEach(fn => fn());
      this._boundTouchCleanups.length = 0;
    }

    /** Clears per-frame press and release edge flags after the update step. */
    endFrame() {
      this.keysPressed.clear();
      this.keysReleased.clear();
      this.state.jumpReleased = false;
    }

    /** Clears all held, pressed, released, and touch states (e.g. on reset or blur). */
    reset() {
      this.keysHeld.clear();
      this.keysPressed.clear();
      this.keysReleased.clear();
      this._touch.left = false;
      this._touch.right = false;
      this._touch.jump = false;
      this.state.left = false;
      this.state.right = false;
      this.state.jumpHeld = false;
      this.state.jumpPressed = false;
      this.state.jumpReleased = false;
    }

    isDown(code) {
      return this.keysHeld.has(code);
    }

    wasPressed(code) {
      return this.keysPressed.has(code);
    }

    wasReleased(code) {
      return this.keysReleased.has(code);
    }

    isActionHeld(action) {
      const codes = ACTION_KEYS[action];
      if (!codes) return false;
      for (let i = 0; i < codes.length; i++) {
        if (this.keysHeld.has(codes[i])) return true;
      }
      return false;
    }

    isTouchDevice() {
      return (
        (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
        'ontouchstart' in window
      );
    }

    _syncState() {
      this.state.left = this._touch.left || this.isActionHeld('left');
      this.state.right = this._touch.right || this.isActionHeld('right');
      this.state.jumpHeld = this._touch.jump || this.isActionHeld('jump');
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

    _shouldPreventScroll(e) {
      return PREVENT_DEFAULT_CODES.has(e.code) || PREVENT_DEFAULT_KEYS.has(e.key);
    }

    _onKeyDown(e) {
      if (this._shouldPreventScroll(e)) {
        e.preventDefault();
      }

      const code = e.code;
      const isFreshPress = !e.repeat && !this.keysHeld.has(code);

      if (code) {
        this.keysHeld.add(code);
        if (isFreshPress) {
          this.keysPressed.add(code);
        }
      }

      this._syncState();

      if (ACTION_KEYS.jump.includes(code)) {
        if (isFreshPress && this.callbacks.onConfirmAction && this.callbacks.onConfirmAction()) {
          return;
        }
        if (isFreshPress) {
          this.state.jumpPressed = true;
        }
      }

      if (code === 'Enter' && isFreshPress && this.callbacks.onConfirmAction) {
        this.callbacks.onConfirmAction();
      }

      if (ACTION_KEYS.pause.includes(code) && isFreshPress && this.callbacks.onPauseToggle) {
        this.callbacks.onPauseToggle();
      }

      if (ACTION_KEYS.restart.includes(code) && isFreshPress && this.callbacks.onRestart) {
        this.callbacks.onRestart();
      }
    }

    _onKeyUp(e) {
      const code = e.code;
      if (code) {
        this.keysHeld.delete(code);
        this.keysReleased.add(code);
      }

      this._syncState();

      if (ACTION_KEYS.jump.includes(code) && !this.state.jumpHeld) {
        this.state.jumpReleased = true;
      }
    }

    _onBlur() {
      // Prevent stuck movement/jump keys if the user switches tabs or windows.
      this.reset();
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.InputManager = InputManager;
})(window);
