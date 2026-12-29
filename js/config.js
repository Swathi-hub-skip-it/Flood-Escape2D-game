(function (global) {
  'use strict';

  global.FloodEscape = global.FloodEscape || {};

  global.FloodEscape.CONFIG = {
    // Logical world width; height expands dynamically per level
    WORLD_WIDTH: 900,
    WALL_THICKNESS: 36,

    // Player dimensions & physics
    PLAYER_WIDTH: 28,
    PLAYER_HEIGHT: 40,
    MOVE_SPEED: 340,
    GROUND_ACCEL: 2400,
    AIR_ACCEL: 1700,
    FRICTION: 2200,
    GRAVITY: 1550,
    MAX_FALL_SPEED: 760,
    JUMP_VELOCITY: -620,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER: 0.12,
    WALL_SLIDE_SPEED: 135,
    WALL_JUMP_X: 370,
    WALL_JUMP_Y: -590,

    // Level scaling
    BASE_LEVEL_HEIGHT: 1950,
    HEIGHT_PER_LEVEL: 380,
    PLATFORM_HEIGHT: 18,
    EXIT_WIDTH: 112,
    EXIT_HEIGHT: 68,

    // Water physics
    BASE_WATER_SPEED: 34,
    WATER_SPEED_PER_LEVEL: 9,
    MAX_WATER_SPEED: 115,

    // Colors
    COLORS: {
      bgTop: '#08111f',
      bgBottom: '#040812',
      wallFill: '#111a2d',
      wallEdge: '#233554',
      platSolid: '#1f3250',
      platSolidTop: '#4f7cac',
      platMoving: '#1e3a4c',
      platMovingTop: '#22d3ee',
      platCrumbly: '#3f2a38',
      platCrumblyTop: '#fb7185',
      playerBody: '#e2f1ff',
      playerVisor: '#22d3ee',
      playerSuit: '#0284c7',
      orb: '#fde047',
      orbGlow: 'rgba(253, 224, 71, 0.35)',
      exitGlow: '#2dd4bf',
      waterSurface: '#38bdf8',
      waterDeep: 'rgba(2, 54, 96, 0.92)',
      waterMid: 'rgba(6, 118, 168, 0.72)'
    }
  };
})(window);
