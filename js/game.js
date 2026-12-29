(function (global) {
  'use strict';

  const FE = global.FloodEscape;
  const CONFIG = FE.CONFIG;

  /**
   * Pure game simulation and state machine.
   * Contains no direct DOM queries or canvas drawing calls.
   */
  class GameEngine {
    constructor(deps) {
      this.sound = deps.sound;
      this.particles = deps.particles;
      this.input = deps.input;
      this.onStateChange = deps.onStateChange || function () {};
      this.onHUDUpdate = deps.onHUDUpdate || function () {};
      this.onLevelClear = deps.onLevelClear || function () {};
      this.onGameOver = deps.onGameOver || function () {};

      this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'clear' | 'gameover'
      this.levelNum = 1;
      this.score = 0;
      this.baseLevelScore = 0;
      this.currentHeight = 0;
      this.maxHeightReached = 0;
      this.currentFloor = 1;
      this.highestFloorReached = 1;
      this.bestScore = this._loadBestScore();

      this.levelManager = new FE.LevelManager();
      this.level = this.levelManager.load(1);
      this.activeCheckpoint = null;
      this.player = new FE.Player(this.level.spawn.x, this.level.spawn.y);
      this.water = new FE.FloodWater();
      this.water.reset(1, this.level.floorY, this.level.flood);

      this.cameraY = this.level.topY * 0.5;
      this.elapsed = 0;
      this.runTime = 0;
      this._emitHUD();
    }

    _loadBestScore() {
      try {
        return parseInt(localStorage.getItem(CONFIG.BEST_SCORE_KEY) || '0', 10) || 0;
      } catch (e) {
        return 0;
      }
    }

    _saveBestScore() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        try {
          localStorage.setItem(CONFIG.BEST_SCORE_KEY, String(this.bestScore));
        } catch (e) {}
      }
    }

    _setMode(nextMode) {
      this.mode = nextMode;
      this.onStateChange(this.mode);
    }

    _emitHUD() {
      const pct = Math.max(0, Math.min(100, (this.currentHeight / this.level.totalHeight) * 100));
      const targets = this.level.targets || [];
      this.onHUDUpdate({
        levelNum: this.levelNum,
        score: this.score,
        bestScore: this.bestScore,
        progressPct: pct,
        currentHeightMeters: Math.round(this.currentHeight / CONFIG.PIXELS_PER_METER),
        totalHeightMeters: Math.round(this.level.totalHeight / CONFIG.PIXELS_PER_METER),
        waterLevelMeters: Math.round((this.level.floorY - this.water.y) / CONFIG.PIXELS_PER_METER),
        runTime: this.runTime,
        waterDanger: this.water.isPlayerInDanger(this.player),
        targets: targets.map(target => ({ label: target.label, activated: target.activated })),
        currentFloor: this.currentFloor,
        highestFloor: this.highestFloorReached
      });
    }

    loadLevel(num, resetScore) {
      if (resetScore) {
        this.score = 0;
        this.runTime = 0;
      }
      this.baseLevelScore = this.score;
      this.currentHeight = 0;
      this.maxHeightReached = 0;
      this.currentFloor = 1;
      this.highestFloorReached = 1;
      this.activeCheckpoint = null;
      // Rebuild fresh level entities (platforms, obstacles, orbs, checkpoints) to prevent duplicates
      this.level = this.levelManager.load(num);
      this.levelNum = this.level.levelNum;
      this.player.reset(this.level.spawn.x, this.level.spawn.y);
      this.water.reset(this.levelNum, this.level.floorY, this.level.flood);
      this.particles.clear();
      this.input.reset();
      this.cameraY = this.level.topY * 0.5;
      this._emitHUD();
    }

    loadSector(num, resetScore) {
      this.loadLevel(num, resetScore);
    }

    restartLevel() {
      this.loadLevel(this.levelNum, false);
    }

    /** Respawns the player at the active checkpoint (or level spawn) with clean velocity & grounded state. */
    resetToCheckpoint() {
      const target = this.activeCheckpoint || this.level.spawn;
      this.player.reset(target.x, target.y - this.player.h * (this.activeCheckpoint ? 1 : 0));
      this.input.reset();
    }

    startGame() {
      this.sound.unlock();
      this.loadSector(1, true);
      this._setMode('playing');
    }

    nextSector() {
      this.sound.unlock();
      if (!this.levelManager.hasNext()) return null;
      this.loadLevel(this.levelNum + 1, false);
      this._setMode('playing');
      return this.level;
    }

    continueAfterClear() {
      if (this.levelManager.hasNext()) {
        return this.nextSector();
      }
      this.startGame();
      return this.level;
    }

    returnToTitle() {
      this.loadSector(1, true);
      this._setMode('title');
    }

    togglePause() {
      if (this.mode === 'playing') {
        this._setMode('paused');
      } else if (this.mode === 'paused') {
        this._setMode('playing');
      }
    }

    handleConfirmAction() {
      if (this.mode === 'title' || this.mode === 'gameover') {
        this.startGame();
        return true;
      }
      if (this.mode === 'clear') {
        this.continueAfterClear();
        return true;
      }
      return false;
    }

    handleRestartAction() {
      if (
        this.mode === 'playing' ||
        this.mode === 'paused' ||
        this.mode === 'clear' ||
        this.mode === 'gameover'
      ) {
        this.startGame();
      }
    }

    update(dt) {
      if (this.mode === 'title') {
        this.elapsed += dt;
        this.water.update(dt, this.player.y, false);
        this.cameraY = this.level.topY * 0.5;
        this._updatePlatforms(dt);
        this._updateHazards();
        return;
      }

      if (this.mode !== 'playing') {
        this.particles.update(dt);
        return;
      }

      this.elapsed += dt;
      this.runTime += dt;
      this._updatePlatforms(dt);
      this._updateHazards();
      this.player.update(dt, this.input.state, this.level, this.sound, this.particles);
      this._updateCheckpoints();
      this._updateTargets();
      this._updateOrbs();
      this.water.update(dt, this.player.y, true);
      this.particles.update(dt);

      // Track both current climbing height, peak height, and current building floor
      this.currentHeight = Math.max(0, this.level.floorY - (this.player.y + this.player.h));
      if (this.currentHeight > this.maxHeightReached) {
        this.maxHeightReached = this.currentHeight;
      }

      const floorCount = (this.level.floors && this.level.floors.length) || 1;
      const storyH = this.level.totalHeight / floorCount;
      this.currentFloor = Math.min(floorCount, Math.max(1, Math.floor(this.currentHeight / storyH) + 1));
      if (this.currentFloor > this.highestFloorReached) {
        this.highestFloorReached = this.currentFloor;
      }

      this.score = this.baseLevelScore + Math.round(this.maxHeightReached / CONFIG.PIXELS_PER_METER);
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      this._emitHUD();

      // Keep the entire building framed within the single screen
      this.cameraY = this.level.topY * 0.5;

      if (this.water.hasFailed(this.player) || this._checkHazards()) {
        this._triggerGameOver();
        return;
      }

      this._checkExit();
    }

    _updateHazards() {
      const hazards = this.level.hazards || [];
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        const offset = Math.sin(this.elapsed * h.speed + h.phase) * h.range;
        if (h.axis === 'y') {
          h.x = h.baseX;
          h.y = h.baseY + offset;
        } else {
          h.x = h.baseX + offset;
          h.y = h.baseY;
        }
      }
    }

    _checkHazards() {
      const hazards = this.level.hazards || [];
      const px = this.player.x;
      const py = this.player.y;
      const pw = this.player.w;
      const ph = this.player.h;
      const pad = 2; // Slight forgiveness inset for fair collision feel

      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        if (
          px + pw - pad > h.x + pad &&
          px + pad < h.x + h.w - pad &&
          py + ph - pad > h.y + pad &&
          py + pad < h.y + h.h - pad
        ) {
          this.particles.burst(px + pw * 0.5, py + ph * 0.5, 16, {
            color: '#fb7185',
            speedMin: 60,
            speedMax: 220,
            gravity: 400,
            lifeMax: 0.55
          });
          return true;
        }
      }
      return false;
    }

    _updatePlatforms(dt) {
      for (let i = 0; i < this.level.platforms.length; i++) {
        const p = this.level.platforms[i];
        if (p.type === 'moving' && p.range > 0) {
          const oldX = p.x;
          p.x = p.baseX + Math.sin(this.elapsed * p.speed + p.phase) * p.range;
          p.dx = p.x - oldX;
        } else {
          p.dx = 0;
        }

        if (p.crumbling && !p.broken) {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.broken = true;
            this.sound.crumble();
            this.particles.burst(p.x + p.w * 0.5, p.y + p.h * 0.5, 10, {
              color: CONFIG.COLORS.platCrumblyTop,
              speedMin: 40,
              speedMax: 150,
              gravity: 500,
              lifeMax: 0.45
            });
          }
        }
      }
    }

    isExitUnlocked() {
      if (!this.level.requireAllTargets) return true;
      const targets = this.level.targets || [];
      if (targets.length === 0) return true;
      for (let i = 0; i < targets.length; i++) {
        if (!targets[i].activated) return false;
      }
      return true;
    }

    _updateTargets() {
      const targets = this.level.targets || [];
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (t.activated) continue;
        const overlap =
          this.player.x + this.player.w > t.x &&
          this.player.x < t.x + t.w &&
          this.player.y + this.player.h > t.y - t.h &&
          this.player.y < t.y;
        if (overlap) {
          t.activated = true;
          this.baseLevelScore += 150;
          this.sound.target();
          this.particles.burst(t.x + t.w * 0.5, t.y - t.h * 0.5, 16, {
            color: CONFIG.COLORS.exitGlow,
            speedMin: 45,
            speedMax: 165,
            gravity: 140,
            lifeMax: 0.5
          });
        }
      }
    }

    _updateCheckpoints() {
      const cps = this.level.checkpoints || [];
      for (let i = 0; i < cps.length; i++) {
        const cp = cps[i];
        if (cp.activated) continue;
        const overlap =
          this.player.x + this.player.w > cp.x &&
          this.player.x < cp.x + cp.w &&
          this.player.y + this.player.h > cp.y - cp.h &&
          this.player.y < cp.y;
        if (overlap) {
          cp.activated = true;
          this.activeCheckpoint = { x: cp.x, y: cp.y };
          this.sound.orb();
          this.particles.burst(cp.x + cp.w * 0.5, cp.y - cp.h * 0.6, 12, {
            color: CONFIG.COLORS.exitGlow,
            speedMin: 40,
            speedMax: 150,
            gravity: 160,
            lifeMax: 0.45
          });
        }
      }
    }

    _updateOrbs() {
      const px = this.player.x + this.player.w * 0.5;
      const py = this.player.y + this.player.h * 0.5;
      for (let i = 0; i < this.level.orbs.length; i++) {
        const o = this.level.orbs[i];
        if (o.collected) continue;
        if (Math.hypot(px - o.x, py - o.y) < o.r + 22) {
          o.collected = true;
          this.baseLevelScore += CONFIG.ORB_SCORE;
          this.sound.orb();
          this.particles.burst(o.x, o.y, 10, {
            color: CONFIG.COLORS.orb,
            speedMin: 50,
            speedMax: 160,
            gravity: 160,
            lifeMax: 0.42
          });
        }
      }
    }

    _checkExit() {
      if (!this.isExitUnlocked()) return;
      const ex = this.level.exit;
      const overlap =
        this.player.x + this.player.w > ex.x + 8 &&
        this.player.x < ex.x + ex.w - 8 &&
        this.player.y + this.player.h > ex.y + 8 &&
        this.player.y < ex.y + ex.h;

      if (overlap) {
        this.baseLevelScore += CONFIG.EXIT_BONUS;
        this.score = this.baseLevelScore + Math.round(this.maxHeightReached / CONFIG.PIXELS_PER_METER);
        this._saveBestScore();
        this._emitHUD();
        this.sound.clear();
        this.onLevelClear(this.levelNum, this.score, this.runTime, !this.levelManager.hasNext());
        this._setMode('clear');
      }
    }

    _triggerGameOver() {
      this.player.alive = false;
      this._saveBestScore();
      this._emitHUD();
      this.sound.splash();
      this.particles.burst(this.player.x + this.player.w * 0.5, this.water.y, 20, {
        color: CONFIG.COLORS.waterSurface,
        speedMin: 80,
        speedMax: 290,
        angleMin: Math.PI * 1.15,
        angleMax: Math.PI * 1.85,
        gravity: 620,
        lifeMax: 0.7
      });
      const heightMeters = Math.round(this.maxHeightReached / CONFIG.PIXELS_PER_METER);
      this.onGameOver(heightMeters, this.score, this.bestScore, this.runTime);
      this._setMode('gameover');
    }

    getRenderSnapshot() {
      return {
        level: this.level,
        player: this.player,
        water: this.water,
        inDanger: this.mode === 'playing' && this.water.isPlayerInDanger(this.player),
        exitUnlocked: this.isExitUnlocked(),
        currentHeight: this.currentHeight,
        maxHeightReached: this.maxHeightReached,
        currentFloor: this.currentFloor,
        highestFloor: this.highestFloorReached,
        particles: this.particles.items,
        cameraY: this.cameraY,
        time: this.elapsed,
        mode: this.mode
      };
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.GameEngine = GameEngine;
})(window);
