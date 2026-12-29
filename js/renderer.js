(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  /**
   * Pure HTML5 Canvas 2D renderer.
   * Reads a state snapshot from GameEngine and performs no game logic mutations.
   */
  class Renderer {
    constructor(canvas) {
      if (!canvas || typeof canvas.getContext !== 'function') {
        throw new Error('FloodEscape.Renderer requires a valid HTML5 <canvas> element.');
      }
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) {
        throw new Error('Unable to acquire 2D rendering context.');
      }

      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.rainDrops = [];
      for (let i = 0; i < CONFIG.RAIN_DROP_COUNT; i++) {
        this.rainDrops.push({
          x: Math.random(),
          y: Math.random(),
          len: 10 + Math.random() * 18,
          speed: 0.35 + Math.random() * 0.45
        });
      }
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, Math.floor(rect.width || window.innerWidth));
      this.height = Math.max(1, Math.floor(rect.height || window.innerHeight));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(snapshot) {
      const ctx = this.ctx;
      const { level, player, water, particles, cameraY, time, mode } = snapshot;

      ctx.clearRect(0, 0, this.width, this.height);

      // Full-screen dark background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, CONFIG.COLORS.bgTop);
      bgGrad.addColorStop(1, CONFIG.COLORS.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Responsive scale so the shaft fits cleanly across desktop and mobile
      const scale = Math.min(this.width / level.width, Math.max(0.55, this.height / 760));
      const worldScreenW = level.width * scale;
      const offsetX = (this.width - worldScreenW) * 0.5;
      const offsetY = this.height * 0.56 - cameraY * scale;

      this.drawRain(ctx, time);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      const viewH = this.height / scale;
      this.drawShaftBackground(ctx, level, cameraY, viewH);
      this.drawWalls(ctx, level, cameraY, viewH);
      this.drawExit(ctx, level.exit, time);
      this.drawPlatforms(ctx, level.platforms, time);
      this.drawOrbs(ctx, level.orbs, time);
      if (player.alive || mode === 'title') {
        this.drawPlayer(ctx, player);
      }
      this.drawParticles(ctx, particles);
      this.drawWater(ctx, level, water, cameraY, viewH);

      ctx.restore();

      if (mode === 'title') {
        const vig = ctx.createRadialGradient(
          this.width * 0.5,
          this.height * 0.48,
          Math.min(this.width, this.height) * 0.18,
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.72
        );
        vig.addColorStop(0, 'rgba(7, 11, 20, 0.12)');
        vig.addColorStop(1, 'rgba(4, 7, 13, 0.68)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    _roundedRect(ctx, x, y, w, h, radii) {
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, radii);
        return;
      }
      const r = Array.isArray(radii) ? radii[0] : (radii || 0);
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }

    drawRain(ctx, time) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        const x = d.x * this.width;
        const y = ((d.y + time * d.speed) % 1.1) * this.height - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawShaftBackground(ctx, level, cameraY, viewH) {
      const innerL = level.wallThickness;
      const innerW = level.width - level.wallThickness * 2;
      const startY = cameraY - viewH * 0.8;
      const endY = cameraY + viewH * 0.8;

      ctx.fillStyle = CONFIG.COLORS.shaftFill;
      ctx.fillRect(innerL, startY, innerW, endY - startY);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 2;
      for (let i = 0; i < level.girders.length; i++) {
        const gy = level.girders[i];
        if (gy < startY - 40 || gy > endY + 40) continue;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
        ctx.fillRect(innerL, gy - 8, innerW, 16);
        ctx.beginPath();
        ctx.moveTo(innerL, gy);
        ctx.lineTo(innerL + innerW, gy);
        ctx.stroke();

        const meters = Math.max(0, Math.round(Math.abs(gy) / CONFIG.PIXELS_PER_METER));
        ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.font = '700 13px "Segoe UI", sans-serif';
        ctx.fillText(meters + 'm', innerL + 14, gy - 14);
      }
    }

    drawWalls(ctx, level, cameraY, viewH) {
      const startY = cameraY - viewH * 0.8;
      const h = viewH * 1.6;
      const wt = level.wallThickness;

      ctx.fillStyle = CONFIG.COLORS.wallFill;
      ctx.fillRect(0, startY, wt, h);
      ctx.fillRect(level.width - wt, startY, wt, h);

      ctx.fillStyle = CONFIG.COLORS.wallEdge;
      ctx.fillRect(wt - 4, startY, 4, h);
      ctx.fillRect(level.width - wt, startY, 4, h);
    }

    drawPlatforms(ctx, platforms, time) {
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.broken) continue;

        const jitterX = p.crumbling ? Math.sin(time * 65) * 3 : 0;
        const x = p.x + jitterX;

        let fill = CONFIG.COLORS.platSolid;
        let top = CONFIG.COLORS.platSolidTop;
        if (p.type === 'moving') {
          fill = CONFIG.COLORS.platMoving;
          top = CONFIG.COLORS.platMovingTop;
        } else if (p.type === 'crumbly') {
          fill = CONFIG.COLORS.platCrumbly;
          top = CONFIG.COLORS.platCrumblyTop;
        }

        ctx.fillStyle = fill;
        ctx.beginPath();
        this._roundedRect(ctx, x, p.y, p.w, p.h, 5);
        ctx.fill();

        ctx.fillStyle = top;
        ctx.beginPath();
        this._roundedRect(ctx, x, p.y, p.w, 5, [5, 5, 0, 0]);
        ctx.fill();
      }
    }

    drawOrbs(ctx, orbs, time) {
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (o.collected) continue;
        const bobY = o.y + Math.sin(time * 3.8 + o.bobPhase) * 5;

        ctx.fillStyle = CONFIG.COLORS.orbGlow;
        ctx.beginPath();
        ctx.arc(o.x, bobY, o.r * 2.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = CONFIG.COLORS.orb;
        ctx.beginPath();
        ctx.arc(o.x, bobY, o.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffef0';
        ctx.beginPath();
        ctx.arc(o.x - 2.5, bobY - 2.5, o.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawExit(ctx, exit, time) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 4.5);

      ctx.save();
      const glow = ctx.createRadialGradient(
        exit.x + exit.w * 0.5,
        exit.y + exit.h * 0.5,
        10,
        exit.x + exit.w * 0.5,
        exit.y + exit.h * 0.5,
        exit.w * 1.15
      );
      glow.addColorStop(0, `rgba(45, 212, 191, ${0.42 * pulse})`);
      glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(exit.x - 60, exit.y - 60, exit.w + 120, exit.h + 100);

      ctx.fillStyle = '#0f2933';
      ctx.strokeStyle = CONFIG.COLORS.exitGlow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      this._roundedRect(ctx, exit.x, exit.y, exit.w, exit.h, [12, 12, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = CONFIG.COLORS.exitGlow;
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', exit.x + exit.w * 0.5, exit.y + exit.h * 0.56);
      ctx.restore();
    }

    drawPlayer(ctx, player) {
      const cx = player.x + player.w * 0.5;
      const bottomY = player.y + player.h;
      const scaleY = player.squash;
      const scaleX = 1 / scaleY;
      const isRunning = player.onGround && Math.abs(player.vx) > 20;
      const stride = isRunning ? Math.sin(player.animTime * 2.2) * 5 : (player.onGround ? 0 : 3);
      const armSwing = isRunning ? -Math.sin(player.animTime * 2.2) * 5 : (player.onGround ? 0 : -4);

      ctx.save();
      ctx.translate(cx, bottomY);

      // Soft ground contact shadow when grounded
      if (player.onGround) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 1, player.w * 0.52, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.scale(scaleX * player.facing, scaleY);

      // Back arm
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      this._roundedRect(ctx, -4 - armSwing * 0.6, -24, 6, 12, 3);
      ctx.fill();

      // Boots / legs
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      this._roundedRect(ctx, -9 + stride, -11, 7, 11, 2.5);
      this._roundedRect(ctx, 2 - stride, -11, 7, 11, 2.5);
      ctx.fill();

      // Survival backpack / oxygen tank
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      this._roundedRect(ctx, -17, -27, 7, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.arc(-13.5, -23, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Rescue suit torso with reflective vest stripe
      ctx.fillStyle = CONFIG.COLORS.playerSuit;
      ctx.beginPath();
      this._roundedRect(ctx, -11, -28, 22, 19, 6);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, -21, 20, 3);

      // Front arm
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      this._roundedRect(ctx, 2 + armSwing * 0.6, -24, 6, 12, 3);
      ctx.fill();

      // Helmet
      ctx.fillStyle = CONFIG.COLORS.playerBody;
      ctx.beginPath();
      this._roundedRect(ctx, -10.5, -40, 21, 16, 7);
      ctx.fill();

      // Glowing visor
      ctx.fillStyle = CONFIG.COLORS.playerVisor;
      ctx.beginPath();
      this._roundedRect(ctx, -1, -36, 10.5, 7.5, 3);
      ctx.fill();

      // Small headlamp glow facing forward
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.beginPath();
      ctx.moveTo(9, -32.5);
      ctx.lineTo(36, -42);
      ctx.lineTo(36, -22);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawWater(ctx, level, water, cameraY, viewH) {
      const bottomY = Math.max(water.y + 900, cameraY + viewH);
      const wt = level.wallThickness;
      const startX = wt;
      const endX = level.width - wt;
      const step = 18;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(x, endX);
        ctx.lineTo(clampedX, water.surfaceHeightAt(clampedX));
      }
      ctx.lineTo(endX, bottomY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, water.y - 20, 0, water.y + 380);
      grad.addColorStop(0, CONFIG.COLORS.waterMid);
      grad.addColorStop(0.28, CONFIG.COLORS.waterDeep);
      grad.addColorStop(1, 'rgba(3, 18, 42, 0.98)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(x, endX);
        const sy = water.surfaceHeightAt(clampedX);
        if (x === startX) ctx.moveTo(clampedX, sy);
        else ctx.lineTo(clampedX, sy);
      }
      ctx.strokeStyle = CONFIG.COLORS.waterSurface;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.restore();
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.Renderer = Renderer;
})(window);
