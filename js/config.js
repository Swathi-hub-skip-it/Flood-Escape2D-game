(function (global) {
  'use strict';

  global.FloodEscape = global.FloodEscape || {};

  global.FloodEscape.CONFIG = {
    // Persistence
    BEST_SCORE_KEY: 'flood_escape_best_score_v1',

    // Logical building dimensions (entire building fits within a single screen)
    WORLD_WIDTH: 900,
    WALL_THICKNESS: 36,
    PIXELS_PER_METER: 10,

    // Single-screen building structure & configurable climbing platforms
    // y = 0 is the ground floor; upward is negative y.
    BUILDING: {
      TOTAL_HEIGHT: 660,
      PADDING_X: 28,
      PADDING_Y: 36,
      FLOOR_COUNT: 6,          // Horizontal story dividers
      WINDOWS_PER_FLOOR: 4,    // Windows across each building story
      WINDOW_WIDTH: 68,
      WINDOW_HEIGHT: 48,
      EXIT_WIDTH: 108,
      EXIT_HEIGHT: 58,
      // Configurable player spawn position (relative to building ground floor)
      SPAWN: { x: 436, y: -40 },
      // Configurable checkpoints per level
      CHECKPOINTS: {
        1: [
          { id: 'cp-1', x: 410, y: -196, w: 28, h: 40 },
          { id: 'cp-2', x: 180, y: -476, w: 28, h: 40 }
        ],
        2: [
          { id: 'cp-1', x: 635, y: -116, w: 28, h: 40 },
          { id: 'cp-2', x: 660, y: -486, w: 28, h: 40 }
        ]
      },
      // Vertically arranged, easily configurable climbing platform definitions
      PLATFORMS: [
        // Row 1 (ground -> 1st climb)
        { x: 110, y: -96,  w: 190, h: 18, type: 'solid' },
        { x: 560, y: -116, w: 185, h: 18, type: 'solid' },
        // Row 2
        { x: 320, y: -196, w: 210, h: 18, type: 'solid' },
        // Row 3
        { x: 96,  y: -286, w: 175, h: 18, type: 'solid' },
        { x: 575, y: -296, w: 175, h: 18, type: 'crumbly' },
        // Row 4
        { x: 300, y: -386, w: 195, h: 18, type: 'moving', range: 95, speed: 1.45, phase: 0 },
        // Row 5
        { x: 110, y: -476, w: 170, h: 18, type: 'solid' },
        { x: 590, y: -486, w: 170, h: 18, type: 'solid' },
        // Row 6 (approach to roof exit)
        { x: 315, y: -566, w: 270, h: 20, type: 'solid' }
      ],
      // Optional collectible orb positions
      ORBS: [
        { x: 205, y: -132 },
        { x: 652, y: -152 },
        { x: 425, y: -232 },
        { x: 183, y: -322 },
        { x: 662, y: -332 },
        { x: 195, y: -512 },
        { x: 675, y: -522 }
      ],
      // Reusable static obstacles (debris, barriers, damaged structural objects)
      // Placed to block unsafe low/corner paths and encourage upward climbing.
      OBSTACLES: [
        { x: 52,  y: -38,  w: 64, h: 38, type: 'debris' },
        { x: 770, y: -44,  w: 78, h: 44, type: 'barrier' },
        { x: 356, y: -34,  w: 56, h: 34, type: 'beam' },
        { x: 112, y: -316, w: 46, h: 30, type: 'barrier' },
        { x: 702, y: -514, w: 44, h: 28, type: 'debris' }
      ]
    },

    // Exactly two structured level definitions (platforms, obstacles, checkpoints, flood settings)
    LEVEL_COUNT: 2,
    LEVELS: {
      1: {
        id: 1,
        name: 'SECTOR 1: LOWER SHAFT',
        spawn: { x: 140, y: -40 },
        flood: { startOffset: 34, speed: 24, dangerDistance: 85, submergeRatio: 0.62, failOnTouch: false },
        checkpoints: [
          { id: 'cp-1', x: 350, y: -95, w: 28, h: 40 }
        ],
        // Clear two-step upward climbing layout:
        // Ground (y=0) -> Elevated Platform 1 (y=-95) -> Elevated Platform 2 (y=-195) -> Upper Exit (y=-290)
        platforms: [
          { x: 250, y: -95,  w: 240, h: 20, type: 'solid' }, // Step 1 (elevated platform 1)
          { x: 520, y: -195, w: 240, h: 20, type: 'solid' }, // Step 2 (elevated platform 2)
          { x: 160, y: -290,  w: 300, h: 22, type: 'solid' }  // Upper destination platform (EXIT)
        ],
        // Static obstacles placed along the climbing route
        obstacles: [
          { x: 52,  y: -38,  w: 54, h: 38, type: 'debris' },
          { x: 760, y: -44,  w: 78, h: 44, type: 'barrier' },
          { x: 448, y: -125, w: 40, h: 30, type: 'beam' },
          { x: 530, y: -225, w: 40, h: 30, type: 'barrier' }
        ],
        orbs: [
          { x: 315, y: -135 },
          { x: 645, y: -235 },
          { x: 450, y: -332 }
        ],
        // Reusable moving hazards (horizontal & vertical)
        hazards: [
          { x: 650, y: -165, w: 34, h: 20, type: 'debris', axis: 'x', range: 40, speed: 1.4, phase: 0 }
        ]
      },
      2: {
        id: 2,
        name: 'SECTOR 2: FLOOD CORE',
        spawn: { x: 436, y: -40 },
        flood: { startOffset: 34, speed: 48, dangerDistance: 95, submergeRatio: 0.62, failOnTouch: false },
        exitWidth: 150,
        exitLabel: 'CORE EXIT',
        requireAllTargets: true,
        // Two configurable escape switches/targets that must both be activated to unlock EXIT
        targets: [
          { id: 'sw-a', label: 'A', x: 142, y: -296, w: 34, h: 42 },
          { id: 'sw-b', label: 'B', x: 627, y: -306, w: 34, h: 42 }
        ],
        checkpoints: [
          { id: 'cp-1', x: 690, y: -116, w: 28, h: 40 },
          { id: 'cp-2', x: 625, y: -486, w: 28, h: 40 }
        ],
        platforms: [
          { x: 120, y: -96,  w: 120, h: 18, type: 'crumbly' },
          { x: 635, y: -116, w: 140, h: 18, type: 'solid' },
          { x: 350, y: -206, w: 200, h: 18, type: 'moving', range: 30, speed: 1.2, phase: 0.6 },
          { x: 95,  y: -296, w: 130, h: 18, type: 'solid' },
          { x: 580, y: -306, w: 135, h: 18, type: 'crumbly' },
          { x: 240, y: -396, w: 220, h: 18, type: 'moving', range: 20, speed: 1.5, phase: 1.4 },
          { x: 105, y: -476, w: 125, h: 18, type: 'crumbly' },
          { x: 580, y: -486, w: 135, h: 18, type: 'solid' },
          { x: 300, y: -566, w: 300, h: 20, type: 'final' }
        ],
        obstacles: [
          { x: 54,  y: -44,  w: 76, h: 44, type: 'barrier' },
          { x: 762, y: -38,  w: 66, h: 38, type: 'debris' },
          { x: 342, y: -34,  w: 60, h: 34, type: 'beam' },
          { x: 54,  y: -334, w: 34, h: 26, type: 'beam' }
        ],
        orbs: [
          { x: 202, y: -132 },
          { x: 648, y: -152 },
          { x: 410, y: -242 },
          { x: 180, y: -332 },
          { x: 665, y: -342 },
          { x: 192, y: -512 },
          { x: 672, y: -522 }
        ],
        // Reusable moving hazards (horizontal debris & vertical mechanical saw)
        hazards: [
          { x: 420, y: -160, w: 38, h: 22, type: 'debris',     axis: 'x', range: 95, speed: 1.9, phase: 0 },
          { x: 260, y: -345, w: 34, h: 34, type: 'mechanical', axis: 'y', range: 32, speed: 2.1, phase: 0.7 },
          { x: 650, y: -526, w: 38, h: 22, type: 'debris',     axis: 'x', range: 100, speed: 2.6, phase: 1.1 }
        ]
      }
    },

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
    PLATFORM_HEIGHT: 18,
    CRUMBLE_DURATION: 0.55,
    ORB_SCORE: 100,
    EXIT_BONUS: 250,

    // Camera & loop
    MAX_FRAME_DT: 0.05,
    CAMERA_OFFSET_Y: -60,
    CAMERA_SMOOTHING: 6.5,

    // Water physics (configurable starting level, per-level speeds, danger & failure)
    WATER_START_OFFSET: 34,
    WATER_DANGER_DISTANCE: 85,
    WATER_SUBMERGE_RATIO: 0.62,
    WATER_FAIL_ON_TOUCH: false,
    WATER_BUBBLE_COUNT: 18,
    LEVEL_WATER_SPEEDS: {
      1: 26,
      2: 48
    },
    BASE_WATER_SPEED: 26,
    WATER_SPEED_PER_LEVEL: 10,
    MAX_WATER_SPEED: 90,

    // Visual ambience
    RAIN_DROP_COUNT: 65,

    // Colors
    COLORS: {
      bgTop: '#08111f',
      bgBottom: '#040812',
      shaftFill: '#0b1528',
      wallFill: '#142038',
      wallEdge: '#2c4268',
      floorBeam: '#1d2f4f',
      windowFrame: '#334e75',
      windowDark: '#07111f',
      windowLit: 'rgba(56, 189, 248, 0.22)',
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
