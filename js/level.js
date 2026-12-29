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

  /**
   * Reusable factory for an escape target/switch that helps unlock the exit.
   */
  function createTarget(def, index) {
    return {
      id: def.id || ('target-' + (index + 1)),
      label: def.label || String(index + 1),
      x: def.x,
      y: def.y,
      w: def.w || 34,
      h: def.h || 42,
      activated: false
    };
  }

  /**
   * Reusable factory for moving hazards (moving debris or mechanical obstacles).
   * Supports both horizontal ('x') and vertical ('y') oscillation.
   */
  function createHazard(def) {
    return {
      x: def.x,
      y: def.y,
      baseX: def.x,
      baseY: def.y,
      w: def.w || 34,
      h: def.h || 24,
      type: def.type || 'debris',
      axis: def.axis === 'y' ? 'y' : 'x',
      range: typeof def.range === 'number' ? def.range : 60,
      speed: typeof def.speed === 'number' ? def.speed : 1.5,
      phase: typeof def.phase === 'number' ? def.phase : 0
    };
  }

  function generateLevel(levelNum) {
    const B = CONFIG.BUILDING;
    const levelsMap = CONFIG.LEVELS || {};
    const maxLevels = CONFIG.LEVEL_COUNT || Object.keys(levelsMap).length || 2;
    const clampedNum = Math.max(1, Math.min(maxLevels, Math.floor(levelNum || 1)));
    const data = levelsMap[clampedNum] || null;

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
        clampedNum
      )
    ];

    // Configurable vertically arranged climbing platforms from level data
    const defs = (data && data.platforms) || B.PLATFORMS || [];
    for (let i = 0; i < defs.length; i++) {
      platforms.push(createPlatform(defs[i], clampedNum));
    }

    // Collectible orbs
    const orbDefs = (data && data.orbs) || B.ORBS || [];
    const orbs = orbDefs.map((o, idx) => ({
      x: o.x,
      y: o.y,
      r: 9,
      collected: false,
      bobPhase: idx * 0.85
    }));

    // Exit hatch positioned on the top floor platform
    const exitW = (data && data.exitWidth) || B.EXIT_WIDTH || 108;
    const exitH = B.EXIT_HEIGHT || 58;
    const topPlat = platforms[platforms.length - 1];
    const exit = {
      x: W * 0.5 - exitW * 0.5,
      y: (topPlat ? topPlat.y : topY + 90) - exitH,
      w: exitW,
      h: exitH,
      label: (data && data.exitLabel) || 'EXIT'
    };

    // Configurable player spawn & per-level checkpoints
    const spawnDef = (data && data.spawn) || B.SPAWN;
    const spawn = spawnDef
      ? { x: spawnDef.x, y: spawnDef.y }
      : { x: W * 0.5 - CONFIG.PLAYER_WIDTH * 0.5, y: floorY - CONFIG.PLAYER_HEIGHT };
    const cpDefs = (data && data.checkpoints) || ((B.CHECKPOINTS && (B.CHECKPOINTS[clampedNum] || B.CHECKPOINTS[1])) || []);
    const checkpoints = cpDefs.map((def, idx) => createCheckpoint(def, idx));

    // Escape targets / switches (e.g., dual simultaneous targets in Level 2)
    const targetDefs = (data && data.targets) || [];
    const targets = targetDefs.map((def, idx) => createTarget(def, idx));
    const requireAllTargets = Boolean(data && data.requireAllTargets && targets.length > 0);

    // Reusable static obstacles (debris, barriers, damaged structural objects)
    const obstacleDefs = (data && data.obstacles) || B.OBSTACLES || [];
    const obstacles = obstacleDefs.map(def => createObstacle(def));

    // Reusable moving hazards (horizontal/vertical debris & mechanical obstacles)
    const hazardDefs = (data && data.hazards) || [];
    const hazards = hazardDefs.map(def => createHazard(def));

    // Flood settings stored per level
    const flood = (data && data.flood)
      ? Object.assign({}, data.flood)
      : {
          startOffset: CONFIG.WATER_START_OFFSET,
          speed: (CONFIG.LEVEL_WATER_SPEEDS && CONFIG.LEVEL_WATER_SPEEDS[clampedNum]) || CONFIG.BASE_WATER_SPEED,
          dangerDistance: CONFIG.WATER_DANGER_DISTANCE,
          submergeRatio: CONFIG.WATER_SUBMERGE_RATIO,
          failOnTouch: CONFIG.WATER_FAIL_ON_TOUCH
        };

    // Reusable building stories with windows & structural girders
    const floors = createBuildingFloors(B, innerLeft, innerWidth, floorY, topY);
    const girders = floors.map(f => f.beamY);

    return {
      levelNum: clampedNum,
      name: (data && data.name) || ('SECTOR ' + clampedNum),
      width: W,
      wallThickness: wall,
      floorY,
      topY,
      totalHeight,
      spawn,
      flood,
      requireAllTargets,
      targets,
      checkpoints,
      platforms,
      obstacles,
      colliders: platforms.concat(obstacles),
      hazards,
      orbs,
      exit,
      floors,
      girders
    };
  }

  /**
   * Reusable level management system configured for exactly two levels.
   */
  class LevelManager {
    constructor() {
      this.maxLevels = CONFIG.LEVEL_COUNT || 2;
      this.currentLevelNum = 1;
      this.currentLevel = null;
    }

    getLevelCount() {
      return this.maxLevels;
    }

    hasLevel(levelNum) {
      return typeof levelNum === 'number' && levelNum >= 1 && levelNum <= this.maxLevels;
    }

    getLevelData(levelNum) {
      const levelsMap = CONFIG.LEVELS || {};
      return levelsMap[levelNum] || null;
    }

    load(levelNum) {
      const target = this.hasLevel(levelNum) ? Math.floor(levelNum) : 1;
      this.currentLevelNum = target;
      this.currentLevel = generateLevel(target);
      return this.currentLevel;
    }

    restart() {
      return this.load(this.currentLevelNum);
    }

    hasNext() {
      return this.currentLevelNum < this.maxLevels;
    }

    next() {
      if (!this.hasNext()) return null;
      return this.load(this.currentLevelNum + 1);
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.createPlatform = createPlatform;
  global.FloodEscape.createObstacle = createObstacle;
  global.FloodEscape.createHazard = createHazard;
  global.FloodEscape.createCheckpoint = createCheckpoint;
  global.FloodEscape.createTarget = createTarget;
  global.FloodEscape.createBuildingFloors = createBuildingFloors;
  global.FloodEscape.LevelManager = LevelManager;
  global.FloodEscape.generateLevel = generateLevel;
})(window);
