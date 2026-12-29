(function (global) {
  'use strict';

  const FE = global.FloodEscape;
  const CONFIG = FE.CONFIG;

  function bootstrap() {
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
      onLevelClear: (levelNum, score) => ui.showClearStats(levelNum, score),
      onGameOver: (heightMeters, score, bestScore) => ui.showGameOverStats(heightMeters, score, bestScore)
    });

    ui.bindActions({
      onStart: () => game.startGame(),
      onNextSector: () => game.nextSector(),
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

    window.addEventListener('resize', () => renderer.resize());

    let lastFrame = performance.now();
    function frame(now) {
      const dt = Math.min(CONFIG.MAX_FRAME_DT, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;

      game.update(dt);
      renderer.render(game.getRenderSnapshot());
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
