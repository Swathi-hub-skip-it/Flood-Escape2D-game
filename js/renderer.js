(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.rainDrops = [];
      for (let i = 0; i < 65; i++) {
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
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      const { level, player, water, particles, cameraY, time, mode } = state;

      ctx.clearRect(0, 0, this.width, this.height);

      // Full-screen dark background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, CONFIG.COLORS.bgTop);
      bgGrad.addColorStop(1, CONFIG.COLORS.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Compute responsive world scale so shaft fits cleanly on desktop & mobile
      const scale = Math.min(this.width / level.width, Math.max(0.55, this.height / 760));
      const worldScreenW = level.width * scale;
      const offsetX = (this.width - worldScreenW) * 0.5;
      const offsetY = this.height * 0.56 - cameraY * scale;

      // Subtle falling rain ambience in screen space
      this.drawRain(ctx, time);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      this.drawShaftBackground(ctx, level, cameraY, this.height / scale);
      this.drawWalls(ctx, level, cameraY, this.height / scale);
      this.drawExit(ctx, level.exit, time);
      this.drawPlatforms(ctx, level.platforms, time);
      this.drawOrbs(ctx, level.orbs, time);
      if (player.alive || mode === 'title') {
        this.drawPlayer(ctx, player, time);
      }
      particles.draw(ctx);
      this.drawWater(ctx, level, water, cameraY, this.height / scale);

      ctx.restore();

      // Subtle title-mode vignette to keep title crisp and readable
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

      // Dark chamber interior
      ctx.fillStyle = '#091224';
      ctx.fillRect(innerL, startY, innerW, endY - startY);

      // Horizontal structural girders & subtle height markers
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

        const meters = Math.max(0, Math.round(Math.abs(gy) / 10));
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

        let jitterX = 0;
        if (p.crumbling) {
          jitterX = Math.sin(time * 65) * 3;
        }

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
        ctx.roundRect(x, p.y, p.w, p.h, 5);
        ctx.fill();

        ctx.fillStyle = top;
        ctx.beginPath();
        ctx.roundRect(x, p.y, p.w, 5, [5, 5, 0, 0]);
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
      // Beacon glow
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

      // Hatch frame
      ctx.fillStyle = '#0f2933';
      ctx.strokeStyle = CONFIG.COLORS.exitGlow;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(exit.x, exit.y, exit.w, exit.h, [12, 12, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Label
      ctx.fillStyle = CONFIG.COLORS.exitGlow;
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', exit.x + exit.w * 0.5, exit.y + exit.h * 0.56);
      ctx.restore();
    }

    drawPlayer(ctx, player, time) {
      const cx = player.x + player.w * 0.5;
      const bottomY = player.y + player.h;
      const scaleY = player.squash;
      const scaleX = 1 / scaleY;

      ctx.save();
      ctx.translate(cx, bottomY);
      ctx.scale(scaleX * player.facing, scaleY);

      // Legs animation
      const stride = player.onGround && Math.abs(player.vx) > 20 ? Math.sin(player.animTime * 2.2) * 5 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-9 + stride, -11, 7, 11);
      ctx.fillRect(2 - stride, -11, 7, 11);

      // Suit torso
      ctx.fillStyle = CONFIG.COLORS.playerSuit;
      ctx.beginPath();
      ctx.roundRect(-12, -28, 24, 20, 6);
      ctx.fill();

      // Oxygen tank
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-16, -26, 6, 15, 3);
      ctx.fill();

      // Helmet
      ctx.fillStyle = CONFIG.COLORS.playerBody;
      ctx.beginPath();
      ctx.roundRect(-11, -40, 22, 17, 7);
      ctx.fill();

      // Glowing visor
      ctx.fillStyle = CONFIG.COLORS.playerVisor;
      ctx.beginPath();
      ctx.roundRect(-1, -36, 11, 8, 3);
      ctx.fill();

      ctx.restore();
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

      // Glowing crest line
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
