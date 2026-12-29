(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  class Player {
    constructor(x, y) {
      this.w = CONFIG.PLAYER_WIDTH;
      this.h = CONFIG.PLAYER_HEIGHT;
      this.spawnX = x;
      this.spawnY = y;
      this.reset(x, y);
    }

    reset(x, y) {
      if (typeof x === 'number') this.spawnX = x;
      if (typeof y === 'number') this.spawnY = y;
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.wallDir = 0; // -1 touching left wall, 1 touching right wall
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.alive = true;
      this.animTime = 0;
      this.squash = 1;
    }

    /** Keeps the survivor inside the shaft walls and ceiling boundary. */
    applyBounds(level) {
      this.wallDir = 0;
      const minX = level.wallThickness;
      const maxX = level.width - level.wallThickness - this.w;
      const minY = level.topY - 120;

      if (this.x <= minX) {
        this.x = minX;
        this.vx = Math.max(0, this.vx);
        this.wallDir = -1;
      } else if (this.x >= maxX) {
        this.x = maxX;
        this.vx = Math.min(0, this.vx);
        this.wallDir = 1;
      }

      if (this.y < minY) {
        this.y = minY;
        this.vy = Math.max(0, this.vy);
      }

      return { minX, maxX };
    }

    update(dt, input, level, sound, particles) {
      if (!this.alive) return;

      const prevBottom = this.y + this.h;
      const wasOnGround = this.onGround;

      if (input.jumpPressed) {
        this.jumpBufferTimer = CONFIG.JUMP_BUFFER;
        input.jumpPressed = false;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.onGround) {
        this.coyoteTimer = CONFIG.COYOTE_TIME;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      // Frame-rate independent horizontal movement (acceleration, turnaround, friction, max speed)
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

      if (moveDir !== 0) {
        const reversing = this.vx !== 0 && Math.sign(this.vx) !== moveDir;
        const accel = this.onGround
          ? (reversing ? CONFIG.GROUND_TURN_ACCEL : CONFIG.GROUND_ACCEL)
          : CONFIG.AIR_ACCEL;
        this.vx += moveDir * accel * dt;
        this.facing = moveDir;
      } else if (this.onGround) {
        const drop = CONFIG.FRICTION * dt;
        if (Math.abs(this.vx) <= drop) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * drop;
      } else {
        this.vx *= Math.pow(CONFIG.AIR_DRAG, dt);
        if (Math.abs(this.vx) < 2) this.vx = 0;
      }

      this.vx = Math.max(-CONFIG.MOVE_SPEED, Math.min(CONFIG.MOVE_SPEED, this.vx));

      // Jump execution (ground / coyote / wall jump)
      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          this.vy = CONFIG.JUMP_VELOCITY;
          this.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.squash = 0.78;
          sound.jump();
          particles.burst(this.x + this.w * 0.5, this.y + this.h, 7, {
            color: '#93c5fd',
            speedMin: 30,
            speedMax: 110,
            angleMin: Math.PI * 1.1,
            angleMax: Math.PI * 1.9,
            gravity: 200,
            lifeMax: 0.35
          });
        } else if (this.wallDir !== 0) {
          this.vy = CONFIG.WALL_JUMP_Y;
          this.vx = -this.wallDir * CONFIG.WALL_JUMP_X;
          this.facing = -this.wallDir;
          this.jumpBufferTimer = 0;
          this.squash = 0.8;
          sound.wallJump();
          particles.burst(
            this.wallDir === -1 ? this.x : this.x + this.w,
            this.y + this.h * 0.5,
            6,
            { color: '#7dd3fc', speedMin: 35, speedMax: 120, gravity: 220, lifeMax: 0.32 }
          );
        }
      }

      // Variable jump height cut when releasing jump early
      if (!input.jumpHeld && this.vy < -220) {
        this.vy += CONFIG.GRAVITY * 1.2 * dt;
      }

      // Gravity
      this.vy += CONFIG.GRAVITY * dt;
      if (this.wallDir !== 0 && !this.onGround && this.vy > CONFIG.WALL_SLIDE_SPEED) {
        this.vy = CONFIG.WALL_SLIDE_SPEED;
      } else {
        this.vy = Math.min(this.vy, CONFIG.MAX_FALL_SPEED);
      }

      // Integrate X & enforce shaft boundaries
      this.x += this.vx * dt;
      const { minX, maxX } = this.applyBounds(level);

      // Integrate Y & one-way platform landing
      this.y += this.vy * dt;
      if (this.y < level.topY - 120) {
        this.y = level.topY - 120;
        this.vy = Math.max(0, this.vy);
      }
      this.onGround = false;

      if (this.vy >= 0) {
        const currBottom = this.y + this.h;
        for (let i = 0; i < level.platforms.length; i++) {
          const p = level.platforms[i];
          if (p.broken) continue;
          const overlapsX = this.x + this.w > p.x + 3 && this.x < p.x + p.w - 3;
          if (overlapsX && prevBottom <= p.y + 8 && currBottom >= p.y) {
            this.y = p.y - this.h;
            this.vy = 0;
            this.onGround = true;

            if (p.type === 'crumbly' && !p.crumbling) {
              p.crumbling = true;
              p.crumbleTimer = CONFIG.CRUMBLE_DURATION;
            }

            if (p.type === 'moving' && p.dx) {
              this.x = Math.max(minX, Math.min(maxX, this.x + p.dx));
            }

            if (!wasOnGround) {
              this.squash = 1.24;
              sound.land();
              particles.burst(this.x + this.w * 0.5, p.y, 5, {
                color: '#cbd5e1',
                speedMin: 20,
                speedMax: 75,
                angleMin: Math.PI * 1.1,
                angleMax: Math.PI * 1.9,
                gravity: 160,
                lifeMax: 0.28
              });
            }
            break;
          }
        }
      }

      // Soft squash recovery & run animation clock
      this.squash += (1 - this.squash) * Math.min(1, dt * 14);
      if (this.onGround && Math.abs(this.vx) > 20) {
        this.animTime += dt * (Math.abs(this.vx) / 60);
      }
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.Player = Player;
})(window);
