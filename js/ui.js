(function (global) {
  'use strict';

  /**
   * Manages DOM overlays, HUD readouts, and button bindings.
   */
  class UIManager {
    constructor() {
      this.titleScreen = document.getElementById('title-screen');
      this.pauseScreen = document.getElementById('pause-screen');
      this.clearScreen = document.getElementById('level-clear-screen');
      this.gameoverScreen = document.getElementById('gameover-screen');
      this.hud = document.getElementById('hud');
      this.touchControls = document.getElementById('touch-controls');

      this.hudLevel = document.getElementById('hud-level');
      this.hudScore = document.getElementById('hud-score');
      this.hudBest = document.getElementById('hud-best');
      this.hudTime = document.getElementById('hud-time');
      this.pauseScore = document.getElementById('pause-score');
      this.pauseTime = document.getElementById('pause-time');
      this.hudWater = document.getElementById('hud-water');
      this.hudWaterChip = document.getElementById('hud-water-chip');
      this.hudTargetChip = document.getElementById('hud-target-chip');
      this.hudTargets = document.getElementById('hud-targets');
      this.hudProgressFill = document.getElementById('hud-progress-fill');
      this.hudProgressText = document.getElementById('hud-progress-text');

      this.clearEyebrowEl = document.getElementById('clear-eyebrow');
      this.clearTitleEl = document.getElementById('clear-title');
      this.clearScoreLabelEl = document.getElementById('clear-score-label');
      this.clearScoreEl = document.getElementById('clear-score');
      this.clearTimeEl = document.getElementById('clear-time');
      this.finalHeightEl = document.getElementById('final-height');
      this.finalScoreEl = document.getElementById('final-score');
      this.finalBestEl = document.getElementById('final-best');
      this.finalTimeEl = document.getElementById('final-time');
      this.clearContinueBtn = document.getElementById('next-level-btn');
      this.muteBtn = document.getElementById('mute-btn');
    }

    bindActions(actions) {
      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el && fn) el.addEventListener('click', fn);
      };

      bind('play-btn', actions.onStart);
      bind('resume-btn', actions.onTogglePause);
      bind('restart-btn-pause', actions.onRestart);
      bind('retry-btn', actions.onRestart);
      bind('next-level-btn', actions.onContinueAfterClear);
      bind('clear-title-btn', actions.onReturnToTitle);
      bind('title-btn-pause', actions.onReturnToTitle);
      bind('title-btn', actions.onReturnToTitle);
      bind('pause-btn', actions.onTogglePause);
      bind('mute-btn', actions.onToggleMute);
    }

    setMuteLabel(enabled) {
      if (this.muteBtn) {
        this.muteBtn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
      }
    }

    syncMode(mode, showTouch) {
      const targetOverlay =
        mode === 'title' ? this.titleScreen :
        mode === 'paused' ? this.pauseScreen :
        mode === 'clear' ? this.clearScreen :
        mode === 'gameover' ? this.gameoverScreen :
        null;

      [this.titleScreen, this.pauseScreen, this.clearScreen, this.gameoverScreen].forEach(el => {
        if (el) el.classList.toggle('active', el === targetOverlay);
      });

      if (this.hud) {
        this.hud.classList.toggle('hidden', mode === 'title');
      }

      if (this.touchControls) {
        this.touchControls.classList.toggle('hidden', !(showTouch && mode === 'playing'));
      }
    }

    updateHUD(data) {
      if (this.hudLevel) this.hudLevel.textContent = String(data.levelNum);
      if (this.hudScore) this.hudScore.textContent = String(data.score);
      if (this.hudBest) this.hudBest.textContent = String(data.bestScore);
      if (this.pauseScore) this.pauseScore.textContent = String(data.score);
      if (this.hudTime) {
        const totalSeconds = Math.max(0, Math.floor(data.runTime || 0));
        const timeText = this._formatTime(totalSeconds);
        if (this.hudTime.textContent !== timeText) this.hudTime.textContent = timeText;
        this.hudTime.setAttribute('datetime', 'PT' + totalSeconds + 'S');
      }
      if (this.pauseTime) this.pauseTime.textContent = this._formatTime(data.runTime);
      if (this.hudWater) {
        const level = Math.round(data.waterLevelMeters || 0);
        const waterText = (level > 0 ? '+' : '') + level + 'm';
        if (this.hudWater.textContent !== waterText) this.hudWater.textContent = waterText;
      }
      if (this.hudWaterChip) {
        this.hudWaterChip.classList.toggle('danger', Boolean(data.waterDanger));
      }
      const targets = data.targets || [];
      if (this.hudTargetChip) {
        this.hudTargetChip.hidden = targets.length === 0;
        this.hudTargetChip.classList.toggle('complete', targets.length > 0 && targets.every(target => target.activated));
      }
      if (this.hudTargets) {
        const targetText = targets.map(target =>
          target.label + ' ' + (target.activated ? 'ON' : 'OFF')
        ).join(' / ');
        if (this.hudTargets.textContent !== targetText) this.hudTargets.textContent = targetText;
      }
      if (this.hudProgressFill) {
        this.hudProgressFill.style.width = data.progressPct.toFixed(1) + '%';
      }
      if (this.hudProgressText) {
        const progressText = 'CLIMB ' + data.currentHeightMeters + 'm / ' + data.totalHeightMeters + 'm';
        if (this.hudProgressText.textContent !== progressText) {
          this.hudProgressText.textContent = progressText;
        }
      }
    }

    _formatTime(seconds) {
      const totalSeconds = Math.max(0, Math.floor(seconds || 0));
      const minutes = Math.floor(totalSeconds / 60);
      const remainder = totalSeconds % 60;
      return String(minutes).padStart(2, '0') + ':' + String(remainder).padStart(2, '0');
    }

    showClearStats(levelNum, score, runTime, isFinal) {
      if (this.clearEyebrowEl) {
        this.clearEyebrowEl.textContent = isFinal ? 'ALL LEVELS CLEARED' : 'LEVEL COMPLETE';
      }
      if (this.clearTitleEl) {
        this.clearTitleEl.textContent = isFinal ? 'YOU ESCAPED!' : 'SECTOR ' + levelNum + ' CLEAR';
      }
      if (this.clearScoreLabelEl) {
        this.clearScoreLabelEl.textContent = isFinal ? 'FINAL SCORE' : 'SCORE';
      }
      if (this.clearScoreEl) this.clearScoreEl.textContent = String(score);
      if (this.clearTimeEl) this.clearTimeEl.textContent = this._formatTime(runTime);
      if (this.clearContinueBtn) {
        this.clearContinueBtn.textContent = isFinal ? 'PLAY AGAIN' : 'NEXT SECTOR';
      }
    }

    showGameOverStats(heightMeters, score, bestScore, runTime) {
      if (this.finalHeightEl) this.finalHeightEl.textContent = heightMeters + 'm';
      if (this.finalScoreEl) this.finalScoreEl.textContent = String(score);
      if (this.finalBestEl) this.finalBestEl.textContent = String(bestScore);
      if (this.finalTimeEl) this.finalTimeEl.textContent = this._formatTime(runTime);
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.UIManager = UIManager;
})(window);
