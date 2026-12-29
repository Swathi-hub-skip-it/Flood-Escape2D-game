(function (global) {
  'use strict';

  global.FloodEscape = global.FloodEscape || {};

  global.FloodEscape.CONFIG = {
    // Persistence
    BEST_SCORE_KEY: 'flood_escape_best_score_v1',

    // Logical world width; height expands dynamically per sector
    WORLD_WIDTH: 900,
    WALL_THICKNESS: 36,
    PIXELS_PER_METER: 10,

    // Player dimensions & physics
    PLAYER_WIDTH: 28,
    PLAYER_HEIGHT: 40,
    MOVE_SPEED: 340,
    GROUND_ACCEL: 2400,
    GROUND_TURN_ACCEL: 3800,
    AIR_ACCEL: 1850,
    AIR_DRAG: 0.28,
    FRICTION: 2400,
    GRAVITY: 1550,
    MAX_FALL_SPEED: 760,
    JUMP_VELOCITY: -620,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER: 0.12,
    WALL_SLIDE_SPEED: 135,
    WALL_JUMP_X: 370,
    WALL_JUMP_Y: -590,

    // Level scaling & scoring
    BASE_LEVEL_HEIGHT: 1950,
    HEIGHT_PER_LEVEL: 380,
    PLATFORM_HEIGHT: 18,
    CRUMBLE_DURATION: 0.55,
    EXIT_WIDTH: 112,
    EXIT_HEIGHT: 68,
    ORB_SCORE: 100,
    EXIT_BONUS: 250,

    // Camera & loop
    MAX_FRAME_DT: 0.05,
    CAMERA_OFFSET_Y: -60,
    CAMERA_SMOOTHING: 6.5,

    // Water physics
    BASE_WATER_SPEED: 34,
    WATER_SPEED_PER_LEVEL: 9,
    MAX_WATER_SPEED: 115,

    // Visual ambience
    RAIN_DROP_COUNT: 65,

    // Colors
    COLORS: {
      bgTop: '#08111f',
      bgBottom: '#040812',
      shaftFill: '#091224',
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
