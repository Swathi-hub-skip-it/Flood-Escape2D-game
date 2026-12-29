(function (global) {
  'use strict';

  const FE = global.FloodEscape;
  const CONFIG = FE.CONFIG;

  function bootstrap() {
    // Guard against duplicate initialization so only one game loop can ever run.
    if (FE.loop && FE.loop.running) {
      return;
    }

    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
      throw new Error('Missing #game-canvas element.');
    }

    const renderer = new FE.Renderer(canvas);
    const sound = new FE.SoundManager();
    const particles = new FE.ParticleSystem();
    const ui = new FE.UIManager();

    const input = new FE.InputManager({
      onUnlockAudio: () => sound.unlock(),
      onConfirmAction: () => game.handleConfirmAction(),
      onPauseToggle: () => game.togglePause(),
      onRestart: () => game.handleRestartAction()
    });

    const game = new FE.GameEngine({
      sound,
      particles,
      input,
      onStateChange: (mode) => ui.syncMode(mode, input.isTouchDevice()),
      onHUDUpdate: (data) => ui.updateHUD(data),
      onLevelClear: (levelNum, score, runTime, isFinal) => ui.showClearStats(levelNum, score, runTime, isFinal),
      onGameOver: (heightMeters, score, bestScore, runTime) => ui.showGameOverStats(heightMeters, score, bestScore, runTime)
    });

    function update(dt) {
      game.update(dt);
      input.endFrame();
    }

    function render() {
      renderer.render(game.getRenderSnapshot());
    }

    const loop = new FE.GameLoop({
      update,
      render,
      maxDelta: CONFIG.MAX_FRAME_DT
    });

    ui.bindActions({
      onStart: () => game.startGame(),
      onRestart: () => game.handleRestartAction(),
      onContinueAfterClear: () => game.continueAfterClear(),
      onReturnToTitle: () => game.returnToTitle(),
      onTogglePause: () => game.togglePause(),
      onToggleMute: () => {
        sound.unlock();
        ui.setMuteLabel(sound.toggle());
      }
    });

    ui.setMuteLabel(sound.enabled);
    ui.syncMode(game.mode, input.isTouchDevice());
    input.attach();
    renderer.resize();

    // Maintain responsive canvas scaling on window and container resizes.
    window.addEventListener('resize', () => renderer.resize());
    if (typeof ResizeObserver === 'function' && canvas.parentElement) {
      const ro = new ResizeObserver(() => renderer.resize());
      ro.observe(canvas.parentElement);
    }

    FE.game = game;
    FE.renderer = renderer;
    FE.loop = loop;
    loop.start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
