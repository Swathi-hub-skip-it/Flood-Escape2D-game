(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function generateLevel(levelNum) {
    const W = CONFIG.WORLD_WIDTH;
    const wall = CONFIG.WALL_THICKNESS;
    const innerLeft = wall;
    const innerRight = W - wall;
    const innerWidth = innerRight - innerLeft;

    const totalHeight = CONFIG.BASE_LEVEL_HEIGHT + (levelNum - 1) * CONFIG.HEIGHT_PER_LEVEL;
    const floorY = 0; // Ground floor is y = 0; upward is negative y
    const topY = -totalHeight;

    const platforms = [];
    const orbs = [];

    // Wide starting floor
    platforms.push({
      x: innerLeft,
      y: floorY,
      w: innerWidth,
      h: 44,
      type: 'solid',
      baseX: innerLeft,
      range: 0,
      speed: 0,
      phase: 0,
      crumbleTimer: 0,
      crumbling: false,
      broken: false
    });

    // Build upward steps ensuring every gap is comfortably reachable
    let currentY = floorY;
    let lastCenterX = W / 2;
    let row = 0;

    while (currentY > topY + 130) {
      const gapY = rand(82, Math.min(118, 92 + levelNum * 4));
      currentY -= gapY;
      row++;

      const progress = Math.abs(currentY) / totalHeight;
      const platW = rand(
        Math.max(96, 138 - levelNum * 6 - progress * 20),
        Math.max(145, 205 - levelNum * 7 - progress * 24)
      );

      // Keep horizontal distance reachable from previous platform
      const maxShift = Math.min(260, 175 + levelNum * 12);
      let minX = Math.max(innerLeft + 18, lastCenterX - maxShift - platW * 0.5);
      let maxX = Math.min(innerRight - 18 - platW, lastCenterX + maxShift - platW * 0.5);
      if (minX > maxX) {
        minX = innerLeft + 18;
        maxX = innerRight - 18 - platW;
      }

      const x = rand(minX, maxX);
      let type = 'solid';
      const roll = Math.random();
      if (row > 2 && levelNum >= 2 && roll < Math.min(0.28, 0.12 + levelNum * 0.03)) {
        type = 'moving';
      } else if (row > 3 && roll > 1 - Math.min(0.24, 0.1 + levelNum * 0.025)) {
        type = 'crumbly';
      }

      const moveRange = type === 'moving' ? Math.min(110, Math.min(x - innerLeft - 14, innerRight - 14 - (x + platW))) : 0;
      const plat = {
        x,
        y: currentY,
        w: platW,
        h: CONFIG.PLATFORM_HEIGHT,
        type: moveRange > 24 ? type : (type === 'moving' ? 'solid' : type),
        baseX: x,
        range: moveRange > 24 ? moveRange : 0,
        speed: rand(1.1, 1.9 + levelNum * 0.12),
        phase: rand(0, Math.PI * 2),
        crumbleTimer: 0,
        crumbling: false,
        broken: false
      };
      platforms.push(plat);

      // Occasional safety/alternate side ledge so routes feel dynamic
      if (row % 3 === 0 && platW < 180) {
        const altW = rand(86, 128);
        const placeLeft = x + platW * 0.5 > W * 0.5;
        const altX = placeLeft
          ? rand(innerLeft + 16, Math.max(innerLeft + 24, W * 0.42 - altW))
          : rand(Math.min(innerRight - altW - 24, W * 0.58), innerRight - altW - 16);
        if (Math.abs(altX - x) > platW * 0.65) {
          platforms.push({
            x: altX,
            y: currentY + rand(-18, 20),
            w: altW,
            h: CONFIG.PLATFORM_HEIGHT,
            type: 'solid',
            baseX: altX,
            range: 0,
            speed: 0,
            phase: 0,
            crumbleTimer: 0,
            crumbling: false,
            broken: false
          });
        }
      }

      // Add collectible orb above some platforms
      if (Math.random() < 0.52) {
        orbs.push({
          x: x + platW * 0.5,
          y: currentY - 36,
          r: 9,
          collected: false,
          bobPhase: rand(0, Math.PI * 2)
        });
      }

      lastCenterX = x + platW * 0.5;
    }

    // Final top exit platform
    const exitPlatW = 240;
    const exitPlatX = (W - exitPlatW) / 2;
    const exitPlatY = topY + 20;
    platforms.push({
      x: exitPlatX,
      y: exitPlatY,
      w: exitPlatW,
      h: 24,
      type: 'solid',
      baseX: exitPlatX,
      range: 0,
      speed: 0,
      phase: 0,
      crumbleTimer: 0,
      crumbling: false,
      broken: false
    });

    const exit = {
      x: W / 2 - CONFIG.EXIT_WIDTH / 2,
      y: exitPlatY - CONFIG.EXIT_HEIGHT,
      w: CONFIG.EXIT_WIDTH,
      h: CONFIG.EXIT_HEIGHT
    };

    // Decorative background pipes & girder markers
    const girders = [];
    for (let y = 0; y >= topY - 120; y -= 200) {
      girders.push(y);
    }

    return {
      levelNum,
      width: W,
      wallThickness: wall,
      floorY,
      topY,
      totalHeight,
      platforms,
      orbs,
      exit,
      girders
    };
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.generateLevel = generateLevel;
})(window);
