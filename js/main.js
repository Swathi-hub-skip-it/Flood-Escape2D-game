(function (global) {
  'use strict';

  const FE = global.FloodEscape;
  const CONFIG = FE.CONFIG;
  const BEST_KEY = 'flood_escape_best_score_v1';

  const canvas = document.getElementById('game-canvas');
  const renderer = new FE.Renderer(canvas);
  const sound = new FE.SoundManager();
  const particles = new FE.ParticleSystem();

  // UI elements
  const titleScreen = document.getElementById('title-screen');
  const pauseScreen = document.getElementById('pause-screen');
  const clearScreen = document.getElementById('level-clear-screen');
  const gameoverScreen = document.getElementById('gameover-screen');
  const hud = document.getElementById('hud');
  const touchControls = document.getElementById('touch-controls');

  const hudLevel = document.getElementById('hud-level');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudProgressFill = document.getElementById('hud-progress-fill');
  const hudProgressText = document.getElementById('hud-progress-text');

  const clearLevelEl = document.getElementById('clear-level');
  const clearScoreEl = document.getElementById('clear-score');
  const finalHeightEl = document.getElementById('final-height');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const muteBtn = document.getElementById('mute-btn');

  // Game state
  let mode = 'title'; // 'title' | 'playing' | 'paused' | 'clear' | 'gameover'
  let levelNum = 1;
  let score = 0;
  let baseLevelScore = 0;
  let maxHeightReached = 0;
  let bestScore = 0;
  try {
    bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch (e) {
    bestScore = 0;
  }

  let level = FE.generateLevel(1);
  let player = new FE.Player(level.width * 0.5 - CONFIG.PLAYER_WIDTH * 0.5, level.floorY - CONFIG.PLAYER_HEIGHT);
  let water = new FE.FloodWater();
  water.reset(1, level.floorY);

  let cameraY = player.y - 110;
  let elapsed = 0;
  let lastFrame = performance.now();

  const input = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false
  };

  function isTouchDevice() {
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  }

  function showOnlyOverlay(overlay) {
    [titleScreen, pauseScreen, clearScreen, gameoverScreen].forEach(el => {
      el.classList.toggle('active', el === overlay);
    });
  }

  function updateHUD() {
    hudLevel.textContent = String(levelNum);
    hudScore.textContent = String(score);
    hudBest.textContent = String(bestScore);
    const pct = Math.max(0, Math.min(100, (maxHeightReached / level.totalHeight) * 100));
    hudProgressFill.style.width = pct.toFixed(1) + '%';
    hudProgressText.textContent = Math.round(maxHeightReached / 10) + 'm';
  }

  function loadSector(num, resetScore) {
    levelNum = num;
    if (resetScore) {
      score = 0;
    }
    baseLevelScore = score;
    maxHeightReached = 0;
    level = FE.generateLevel(levelNum);
    player.reset(level.width * 0.5 - CONFIG.PLAYER_WIDTH * 0.5, level.floorY - CONFIG.PLAYER_HEIGHT);
    water.reset(levelNum, level.floorY);
    particles.clear();
    cameraY = player.y - 110;
    updateHUD();
  }

  function startGame() {
    sound.unlock();
    loadSector(1, true);
    mode = 'playing';
    showOnlyOverlay(null);
    hud.classList.remove('hidden');
    if (isTouchDevice()) touchControls.classList.remove('hidden');
  }

  function nextSector() {
    sound.unlock();
    loadSector(levelNum + 1, false);
    mode = 'playing';
    showOnlyOverlay(null);
    hud.classList.remove('hidden');
  }

  function returnToTitle() {
    loadSector(1, true);
    mode = 'title';
    showOnlyOverlay(titleScreen);
    hud.classList.add('hidden');
    touchControls.classList.add('hidden');
  }

  function togglePause() {
    if (mode === 'playing') {
      mode = 'paused';
      showOnlyOverlay(pauseScreen);
    } else if (mode === 'paused') {
      mode = 'playing';
      showOnlyOverlay(null);
    }
  }

  function saveBest() {
    if (score > bestScore) {
      bestScore = score;
      try {
        localStorage.setItem(BEST_KEY, String(bestScore));
      } catch (e) {}
    }
  }

  function updatePlatforms(dt) {
    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (p.type === 'moving' && p.range > 0) {
        const oldX = p.x;
        p.x = p.baseX + Math.sin(elapsed * p.speed + p.phase) * p.range;
        p.dx = p.x - oldX;
      } else {
        p.dx = 0;
      }

      if (p.crumbling && !p.broken) {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.broken = true;
          particles.burst(p.x + p.w * 0.5, p.y + p.h * 0.5, 10, {
            color: '#fb7185',
            speedMin: 40,
            speedMax: 150,
            gravity: 500,
            lifeMax: 0.45
          });
        }
      }
    }
  }

  function updateOrbs() {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    for (let i = 0; i < level.orbs.length; i++) {
      const o = level.orbs[i];
      if (o.collected) continue;
      const dist = Math.hypot(px - o.x, py - o.y);
      if (dist < o.r + 22) {
        o.collected = true;
        baseLevelScore += 100;
        sound.orb();
        particles.burst(o.x, o.y, 10, {
          color: '#fde047',
          speedMin: 50,
          speedMax: 160,
          gravity: 160,
          lifeMax: 0.42
        });
      }
    }
  }

  function checkExit() {
    const ex = level.exit;
    const overlap =
      player.x + player.w > ex.x + 8 &&
      player.x < ex.x + ex.w - 8 &&
      player.y + player.h > ex.y + 8 &&
      player.y < ex.y + ex.h;

    if (overlap) {
      baseLevelScore += 250;
      score = baseLevelScore + Math.round(maxHeightReached / 10);
      saveBest();
      sound.clear();
      clearLevelEl.textContent = String(levelNum);
      clearScoreEl.textContent = String(score);
      mode = 'clear';
      showOnlyOverlay(clearScreen);
    }
  }

  function update(dt) {
    elapsed += dt;

    if (mode === 'title') {
      water.update(dt, player.y, false);
      // Gentle idle wave and slow vertical camera drift behind the title card
      cameraY = -180 + Math.sin(elapsed * 0.35) * 45;
      updatePlatforms(dt);
      return;
    }

    if (mode !== 'playing') {
      particles.update(dt);
      return;
    }

    updatePlatforms(dt);
    player.update(dt, input, level, sound, particles);
    updateOrbs();
    water.update(dt, player.y, true);
    particles.update(dt);

    const climbed = Math.max(0, level.floorY - (player.y + player.h));
    if (climbed > maxHeightReached) {
      maxHeightReached = climbed;
    }
    score = baseLevelScore + Math.round(maxHeightReached / 10);
    if (score > bestScore) {
      bestScore = score;
    }
    updateHUD();

    // Smooth vertical camera tracking
    const targetCamY = player.y - 60;
    cameraY += (targetCamY - cameraY) * Math.min(1, dt * 6.5);

    if (water.isPlayerSubmerged(player)) {
      player.alive = false;
      saveBest();
      sound.splash();
      particles.burst(player.x + player.w * 0.5, water.y, 20, {
        color: '#38bdf8',
        speedMin: 80,
        speedMax: 290,
        angleMin: Math.PI * 1.15,
        angleMax: Math.PI * 1.85,
        gravity: 620,
        lifeMax: 0.7
      });
      finalHeightEl.textContent = Math.round(maxHeightReached / 10) + 'm';
      finalScoreEl.textContent = String(score);
      finalBestEl.textContent = String(bestScore);
      mode = 'gameover';
      showOnlyOverlay(gameoverScreen);
      return;
    }

    checkExit();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    update(dt);
    renderer.render({
      level,
      player,
      water,
      particles,
      cameraY,
      time: elapsed,
      mode
    });

    requestAnimationFrame(loop);
  }

  // Keyboard controls
  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (mode === 'title') {
        startGame();
        return;
      }
      if (mode === 'clear') {
        nextSector();
        return;
      }
      if (mode === 'gameover') {
        startGame();
        return;
      }
      if (!e.repeat) {
        input.jumpPressed = true;
      }
      input.jumpHeld = true;
    }

    if (e.code === 'Enter') {
      if (mode === 'title' || mode === 'gameover') startGame();
      else if (mode === 'clear') nextSector();
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (mode === 'playing' || mode === 'paused') togglePause();
    }

    if (e.code === 'KeyR' && (mode === 'playing' || mode === 'paused' || mode === 'gameover')) {
      startGame();
    }
  }

  function onKeyUp(e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      input.jumpHeld = false;
    }
  }

  // Touch button bindings
  function bindTouch(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    const start = (ev) => {
      ev.preventDefault();
      sound.unlock();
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
  }

  bindTouch('touch-left', () => { input.left = true; }, () => { input.left = false; });
  bindTouch('touch-right', () => { input.right = true; }, () => { input.right = false; });
  bindTouch(
    'touch-jump',
    () => { input.jumpPressed = true; input.jumpHeld = true; },
    () => { input.jumpHeld = false; }
  );

  // Button listeners
  document.getElementById('play-btn').addEventListener('click', startGame);
  document.getElementById('resume-btn').addEventListener('click', togglePause);
  document.getElementById('restart-btn-pause').addEventListener('click', startGame);
  document.getElementById('next-level-btn').addEventListener('click', nextSector);
  document.getElementById('retry-btn').addEventListener('click', startGame);
  document.getElementById('title-btn').addEventListener('click', returnToTitle);
  document.getElementById('pause-btn').addEventListener('click', togglePause);

  muteBtn.addEventListener('click', () => {
    sound.unlock();
    const on = sound.toggle();
    muteBtn.textContent = on ? 'SFX: ON' : 'SFX: OFF';
  });

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', () => renderer.resize());

  renderer.resize();
  updateHUD();
  requestAnimationFrame(loop);
})(window);
