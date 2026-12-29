(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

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
      const minX = level.wallThickness;
      const maxX = level.width - level.wallThickness - this.w;
      const minY = level.topY;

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

      return { minX, maxX, minY };
    }

    update(dt, input, level, sound, particles) {
      if (!this.alive) return;

      const wasOnGround = this.onGround;
      const prevBottom = this.y + this.h;
      const prevTop = this.y;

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

      // Buffered jumps also accept a short coyote window and a wall kick.
      if (this.jumpBufferTimer > 0 && (this.onGround || this.coyoteTimer > 0 || this.wallDir !== 0)) {
        const wallJump = !this.onGround && this.coyoteTimer <= 0 && this.wallDir !== 0;
        this.vy = wallJump ? CONFIG.WALL_JUMP_Y : CONFIG.JUMP_VELOCITY;
        if (wallJump) {
          this.vx = -this.wallDir * CONFIG.WALL_JUMP_X;
          this.facing = -this.wallDir;
        }
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squash = 0.78;
        if (wallJump) sound.wallJump();
        else sound.jump();
        particles.burst(this.x + this.w * 0.5, this.y + this.h, wallJump ? 9 : 7, {
          color: wallJump ? '#fbbf24' : '#93c5fd',
          speedMin: 30,
          speedMax: wallJump ? 145 : 110,
          angleMin: wallJump ? (this.wallDir < 0 ? -0.8 : Math.PI + 0.8) : Math.PI * 1.1,
          angleMax: wallJump ? (this.wallDir < 0 ? 0.8 : Math.PI + 2.4) : Math.PI * 1.9,
          gravity: 200,
          lifeMax: 0.35
        });
      }

      // Variable jump height cut when releasing jump early
      if (!input.jumpHeld && this.vy < -220) {
        this.vy += CONFIG.GRAVITY * 1.2 * dt;
      }

      // Gravity & fall speed limit
      this.vy += CONFIG.GRAVITY * dt;
      if (this.wallDir !== 0 && !this.onGround && this.vy > CONFIG.WALL_SLIDE_SPEED) {
        this.vy = CONFIG.WALL_SLIDE_SPEED;
      } else {
        this.vy = Math.min(this.vy, CONFIG.MAX_FALL_SPEED);
      }

      // --- X-Axis Integration & Wall/Side Platform Collision ---
      this.wallDir = 0;
      this.x += this.vx * dt;
      this.applyBounds(level);

      const platforms = level.platforms || [];
      const obstacles = level.obstacles || [];
      const colliders = level.colliders || platforms.concat(obstacles);

      for (let i = 0; i < colliders.length; i++) {
        const p = colliders[i];
        if (p.broken) continue;
        if (!overlaps(this.x, this.y, this.w, this.h, p.x, p.y, p.w, p.h)) continue;

        if (this.vx > 0) {
          this.x = p.x - this.w;
          this.vx = 0;
          this.wallDir = 1;
        } else if (this.vx < 0) {
          this.x = p.x + p.w;
          this.vx = 0;
          this.wallDir = -1;
        }
      }

      // --- Y-Axis Integration, Landing & Ceiling Collision ---
      this.y += this.vy * dt;
      this.onGround = false;
      this.applyBounds(level);

      for (let i = 0; i < colliders.length; i++) {
        const p = colliders[i];
        if (p.broken) continue;

        const overlapsX = this.x + this.w > p.x + 1 && this.x < p.x + p.w - 1;
        if (!overlapsX) continue;

        const currBottom = this.y + this.h;
        const currTop = this.y;

        // Landing on top of static or moving platform (swept check prevents tunneling)
        if (this.vy >= 0 && prevBottom <= p.y + 10 && currBottom >= p.y) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;

          if (p.type === 'crumbly' && !p.crumbling) {
            p.crumbling = true;
            p.crumbleTimer = CONFIG.CRUMBLE_DURATION;
          }

          // Carry player smoothly with moving platform without pushing through walls
          if (p.type === 'moving' && p.dx) {
            this.x += p.dx;
            this.applyBounds(level);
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

        // Ceiling / underside collision when jumping upward into a platform
        if (this.vy < 0 && prevTop >= p.y + p.h - 10 && currTop <= p.y + p.h) {
          this.y = p.y + p.h;
          this.vy = 0;
          break;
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
