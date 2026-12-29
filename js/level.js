(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  /**
   * Reusable factory for a climbing platform with configurable position and size.
   */
  function createPlatform(def, levelNum) {
    const type = def.type || 'solid';
    const x = def.x;
    const y = def.y;
    const w = def.w;
    const h = def.h || CONFIG.PLATFORM_HEIGHT;
    const speedScale = 1 + (levelNum - 1) * 0.12;

    return {
      x,
      y,
      w,
      h,
      type,
      baseX: x,
      range: type === 'moving' ? (def.range || 80) : 0,
      speed: type === 'moving' ? ((def.speed || 1.4) * speedScale) : 0,
      phase: def.phase || 0,
      dx: 0,
      crumbleTimer: 0,
      crumbling: false,
      broken: false
    };
  }

  /**
   * Reusable factory for building stories (floors, structural beams, and windows).
   */
  function createBuildingFloors(building, innerLeft, innerWidth, floorY, topY) {
    const count = Math.max(1, building.FLOOR_COUNT || 5);
    const storyHeight = (floorY - topY) / count;
    const winCount = Math.max(1, building.WINDOWS_PER_FLOOR || 4);
    const winW = building.WINDOW_WIDTH || 68;
    const winH = building.WINDOW_HEIGHT || 48;
    const floors = [];

    for (let i = 0; i < count; i++) {
      const baseY = floorY - i * storyHeight;
      const beamY = baseY - storyHeight;
      const windows = [];
      const spacing = innerWidth / (winCount + 1);

      for (let j = 1; j <= winCount; j++) {
        const wx = innerLeft + spacing * j - winW * 0.5;
        const wy = beamY + (storyHeight - winH) * 0.52;
        windows.push({
          x: wx,
          y: wy,
          w: winW,
          h: winH,
          lit: ((i * 3 + j) % 4 === 0)
        });
      }

      floors.push({
        index: i + 1,
        baseY,
        beamY,
        height: storyHeight,
        windows
      });
    }

    return floors;
  }

  /**
   * Reusable factory for static building obstacles (debris, barriers, damaged beams).
   */
  function createObstacle(def) {
    return {
      x: def.x,
      y: def.y,
      w: def.w,
      h: def.h,
      type: def.type || 'debris',
      solid: true
    };
  }

  /**
   * Reusable factory for a configurable checkpoint marker placed on a platform.
   */
  function createCheckpoint(def, index) {
    return {
      id: def.id || ('cp-' + (index + 1)),
      x: def.x,
      y: def.y,
      w: def.w || 28,
      h: def.h || 40,
      activated: false
    };
  }

  function generateLevel(levelNum) {
    const B = CONFIG.BUILDING;
    const W = CONFIG.WORLD_WIDTH;
    const wall = CONFIG.WALL_THICKNESS;
    const innerLeft = wall;
    const innerWidth = W - wall * 2;
    const floorY = 0;
    const totalHeight = B.TOTAL_HEIGHT;
    const topY = -totalHeight;

    // Ground floor slab
    const platforms = [
      createPlatform(
        { x: innerLeft, y: floorY, w: innerWidth, h: 36, type: 'solid' },
        levelNum
      )
    ];

    // Configurable vertically arranged climbing platforms
    const defs = B.PLATFORMS || [];
    for (let i = 0; i < defs.length; i++) {
      platforms.push(createPlatform(defs[i], levelNum));
    }

    // Collectible orbs
    const orbDefs = B.ORBS || [];
    const orbs = orbDefs.map((o, idx) => ({
      x: o.x,
      y: o.y,
      r: 9,
      collected: false,
      bobPhase: idx * 0.85
    }));

    // Exit hatch positioned on the top floor platform
    const exitW = B.EXIT_WIDTH || 108;
    const exitH = B.EXIT_HEIGHT || 58;
    const topPlat = platforms[platforms.length - 1];
    const exit = {
      x: W * 0.5 - exitW * 0.5,
      y: (topPlat ? topPlat.y : topY + 90) - exitH,
      w: exitW,
      h: exitH
    };

    // Configurable player spawn & per-level checkpoints
    const spawn = B.SPAWN
      ? { x: B.SPAWN.x, y: B.SPAWN.y }
      : { x: W * 0.5 - CONFIG.PLAYER_WIDTH * 0.5, y: floorY - CONFIG.PLAYER_HEIGHT };
    const cpMap = B.CHECKPOINTS || {};
    const cpDefs = cpMap[levelNum] || cpMap[1] || [];
    const checkpoints = cpDefs.map((def, idx) => createCheckpoint(def, idx));

    // Reusable static obstacles (debris, barriers, damaged structural objects)
    const obstacleDefs = B.OBSTACLES || [];
    const obstacles = obstacleDefs.map(def => createObstacle(def));

    // Reusable building stories with windows & structural girders
    const floors = createBuildingFloors(B, innerLeft, innerWidth, floorY, topY);
    const girders = floors.map(f => f.beamY);

    return {
      levelNum,
      width: W,
      wallThickness: wall,
      floorY,
      topY,
      totalHeight,
      spawn,
      checkpoints,
      platforms,
      obstacles,
      orbs,
      exit,
      floors,
      girders
    };
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.createPlatform = createPlatform;
  global.FloodEscape.createObstacle = createObstacle;
  global.FloodEscape.createCheckpoint = createCheckpoint;
  global.FloodEscape.createBuildingFloors = createBuildingFloors;
  global.FloodEscape.generateLevel = generateLevel;
})(window);
