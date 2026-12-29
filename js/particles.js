(function (global) {
  'use strict';

  class ParticleSystem {
    constructor() {
      this.items = [];
    }

    clear() {
      this.items.length = 0;
    }

    burst(x, y, count, options) {
      const opts = options || {};
      const speedMin = opts.speedMin ?? 40;
      const speedMax = opts.speedMax ?? 180;
      const color = opts.color || '#bae6fd';
      const sizeMin = opts.sizeMin ?? 2;
      const sizeMax = opts.sizeMax ?? 5;
      const lifeMin = opts.lifeMin ?? 0.25;
      const lifeMax = opts.lifeMax ?? 0.65;
      const gravity = opts.gravity ?? 420;
      const angleMin = opts.angleMin ?? 0;
      const angleMax = opts.angleMax ?? Math.PI * 2;

      for (let i = 0; i < count; i++) {
        const angle = angleMin + Math.random() * (angleMax - angleMin);
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
        this.items.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          color,
          life: maxLife,
          maxLife,
          gravity
        });
      }
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.items.length; i++) {
        const p = this.items[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.ParticleSystem = ParticleSystem;
})(window);
