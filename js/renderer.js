(function (global) {
  'use strict';

  const CONFIG = global.FloodEscape.CONFIG;

  /**
   * Pure HTML5 Canvas 2D renderer.
   * Frames the entire building within a single responsive screen.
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
      const { level, player, water, particles, time, mode } = snapshot;

      ctx.clearRect(0, 0, this.width, this.height);

      // Full-screen dark background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, CONFIG.COLORS.bgTop);
      bgGrad.addColorStop(1, CONFIG.COLORS.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Fit the entire building within a single screen (responsive desktop & mobile)
      const padX = CONFIG.BUILDING.PADDING_X;
      const padY = CONFIG.BUILDING.PADDING_Y;
      const fullBuildingH = level.totalHeight + 36; // include ground slab
      const scale = Math.min(
        (this.width - padX * 2) / level.width,
        (this.height - padY * 2) / fullBuildingH
      );
      const safeScale = Math.max(0.25, scale);
      const worldScreenW = level.width * safeScale;
      const offsetX = (this.width - worldScreenW) * 0.5;
      const buildingMidY = (level.topY + level.floorY + 36) * 0.5;
      const offsetY = this.height * 0.52 - buildingMidY * safeScale;

      this.drawRain(ctx, time);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(safeScale, safeScale);

      this.drawBuildingInterior(ctx, level);
      this.drawMaxHeightMarker(ctx, level, snapshot.maxHeightReached);
      this.drawWallsAndRoof(ctx, level);
      this.drawExit(ctx, level.exit, time, snapshot.exitUnlocked !== false);
      this.drawPlatforms(ctx, level.platforms, time);
      this.drawObstacles(ctx, level.obstacles || []);
      this.drawHazards(ctx, level.hazards || [], time);
      this.drawCheckpoints(ctx, level.checkpoints || [], time);
      this.drawTargets(ctx, level.targets || [], time);
      this.drawOrbs(ctx, level.orbs, time);
      if (player.alive || mode === 'title') {
        this.drawPlayer(ctx, player);
      }
      this.drawParticles(ctx, particles);
      this.drawWater(ctx, level, water, snapshot.inDanger);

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

    drawBuildingInterior(ctx, level) {
      const innerL = level.wallThickness;
      const innerW = level.width - level.wallThickness * 2;

      // Building interior shell
      ctx.fillStyle = CONFIG.COLORS.shaftFill;
      ctx.fillRect(innerL, level.topY, innerW, level.totalHeight + 36);

      // Vertical structural support columns
      ctx.fillStyle = 'rgba(30, 41, 59, 0.52)';
      ctx.fillRect(innerL + 36, level.topY, 14, level.totalHeight);
      ctx.fillRect(innerL + innerW - 50, level.topY, 14, level.totalHeight);
      ctx.fillRect(level.width * 0.5 - 7, level.topY, 14, level.totalHeight);

      // Service pipes and damp streaks make the shaft read as a flooded utility core.
      ctx.fillStyle = 'rgba(71, 106, 137, 0.3)';
      ctx.fillRect(innerL + 17, level.topY, 5, level.totalHeight + 36);
      ctx.fillRect(level.width - innerL - 22, level.topY, 5, level.totalHeight + 36);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.12)';
      ctx.fillRect(innerL + 18, level.topY, 1, level.totalHeight + 36);
      ctx.fillRect(level.width - innerL - 21, level.topY, 1, level.totalHeight + 36);

      // Reusable building floors: horizontal beams & windows
      const floors = level.floors || [];
      for (let i = 0; i < floors.length; i++) {
        const f = floors[i];

        // Story beam / girder
        ctx.fillStyle = CONFIG.COLORS.floorBeam;
        ctx.fillRect(innerL, f.beamY - 6, innerW, 12);
        ctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
        ctx.fillRect(innerL, f.beamY - 6, innerW, 2);

        // Floor number badge
        ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('F' + f.index, innerL + 10, f.baseY - 12);

        // Windows on this story
        for (let j = 0; j < f.windows.length; j++) {
          const w = f.windows[j];
          ctx.fillStyle = w.lit ? CONFIG.COLORS.windowLit : CONFIG.COLORS.windowDark;
          ctx.fillRect(w.x, w.y, w.w, w.h);

          // Window frame & cross mullions
          ctx.strokeStyle = CONFIG.COLORS.windowFrame;
          ctx.lineWidth = 2;
          ctx.strokeRect(w.x, w.y, w.w, w.h);
          ctx.beginPath();
          ctx.moveTo(w.x + w.w * 0.5, w.y);
          ctx.lineTo(w.x + w.w * 0.5, w.y + w.h);
          ctx.moveTo(w.x, w.y + w.h * 0.52);
          ctx.lineTo(w.x + w.w, w.y + w.h * 0.52);
          ctx.stroke();

          // Window sill
          ctx.fillStyle = '#253858';
          ctx.fillRect(w.x - 4, w.y + w.h, w.w + 8, 5);
        }
      }
    }

    drawMaxHeightMarker(ctx, level, maxHeightReached) {
      if (!maxHeightReached || maxHeightReached < 40) return;
      const y = level.floorY - maxHeightReached;
      const innerL = level.wallThickness;
      const innerR = level.width - level.wallThickness;

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(innerL, y);
      ctx.lineTo(innerR, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(45, 212, 191, 0.72)';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      const meters = Math.round(maxHeightReached / CONFIG.PIXELS_PER_METER);
      ctx.fillText('PEAK ' + meters + 'm', innerR - 10, y - 4);
      ctx.restore();
    }

    drawWallsAndRoof(ctx, level) {
      const wt = level.wallThickness;
      const wallH = level.totalHeight + 36;

      // Left & right structural walls
      ctx.fillStyle = CONFIG.COLORS.wallFill;
      ctx.fillRect(0, level.topY, wt, wallH);
      ctx.fillRect(level.width - wt, level.topY, wt, wallH);

      // Horizontal wall seam lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let y = level.floorY; y >= level.topY; y -= 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(wt, y);
        ctx.moveTo(level.width - wt, y);
        ctx.lineTo(level.width, y);
        ctx.stroke();
      }

      // Inner wall trim
      ctx.fillStyle = CONFIG.COLORS.wallEdge;
      ctx.fillRect(wt - 4, level.topY, 4, wallH);
      ctx.fillRect(level.width - wt, level.topY, 4, wallH);

      // Roof cap / cornice
      ctx.fillStyle = '#1b2c49';
      ctx.fillRect(-6, level.topY - 14, level.width + 12, 16);
      ctx.fillStyle = '#38547d';
      ctx.fillRect(-6, level.topY - 14, level.width + 12, 4);
    }

    drawPlatforms(ctx, platforms, time) {
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.broken) continue;

        const jitterX = p.crumbling ? Math.sin(time * 65) * 3 : 0;
        const x = p.x + jitterX;

        // Subtle support brackets beneath elevated platforms
        if (p.y < 0) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.fillRect(x + 10, p.y + p.h, 8, 8);
          ctx.fillRect(x + p.w - 18, p.y + p.h, 8, 8);
        }

        let fill = CONFIG.COLORS.platSolid;
        let top = CONFIG.COLORS.platSolidTop;
        if (p.type === 'moving') {
          fill = CONFIG.COLORS.platMoving;
          top = CONFIG.COLORS.platMovingTop;
        } else if (p.type === 'crumbly') {
          fill = CONFIG.COLORS.platCrumbly;
          top = CONFIG.COLORS.platCrumblyTop;
        } else if (p.type === 'final') {
          fill = '#29243d';
          top = '#c4b5fd';
        }

        ctx.fillStyle = fill;
        ctx.beginPath();
        this._roundedRect(ctx, x, p.y, p.w, p.h, 5);
        ctx.fill();

        ctx.fillStyle = top;
        ctx.beginPath();
        this._roundedRect(ctx, x, p.y, p.w, 5, [5, 5, 0, 0]);
        ctx.fill();

        // Small fasteners and a wet edge give each ledge a readable metal/concrete finish.
        ctx.fillStyle = 'rgba(226, 241, 255, 0.52)';
        ctx.beginPath();
        ctx.arc(x + 10, p.y + p.h * 0.58, 1.5, 0, Math.PI * 2);
        ctx.arc(x + p.w - 10, p.y + p.h * 0.58, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
        ctx.fillRect(x + 8, p.y + p.h - 3, Math.max(0, p.w - 16), 2);

        if (p.type === 'crumbly') {
          ctx.strokeStyle = 'rgba(254, 205, 211, 0.72)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + p.w * 0.58, p.y + 5);
          ctx.lineTo(x + p.w * 0.53, p.y + p.h * 0.55);
          ctx.lineTo(x + p.w * 0.61, p.y + p.h - 2);
          ctx.stroke();
        }

        if (p.type === 'final') {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(x + 14, p.y + p.h - 4, p.w - 28, 2);
          ctx.fillRect(x + 14, p.y + p.h + 3, 10, 3);
          ctx.fillRect(x + p.w - 24, p.y + p.h + 3, 10, 3);
        }
      }
    }

    drawObstacles(ctx, obstacles) {
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        ctx.save();

        if (o.type === 'barrier') {
          // Hazard barricade legs
          ctx.fillStyle = '#334155';
          ctx.fillRect(o.x + 6, o.y + 8, 6, o.h - 8);
          ctx.fillRect(o.x + o.w - 12, o.y + 8, 6, o.h - 8);

          // Main hazard board
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          this._roundedRect(ctx, o.x, o.y, o.w, Math.min(20, o.h * 0.6), 3);
          ctx.fill();

          // Dark warning stripes
          ctx.fillStyle = '#1e293b';
          const barH = Math.min(20, o.h * 0.6);
          for (let sx = o.x + 6; sx < o.x + o.w - 8; sx += 16) {
            ctx.fillRect(sx, o.y, 7, barH);
          }
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(o.x, o.y, o.w, barH);
        } else if (o.type === 'beam') {
          // Damaged steel girder block
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          this._roundedRect(ctx, o.x, o.y, o.w, o.h, 3);
          ctx.fill();

          ctx.fillStyle = '#475569';
          ctx.fillRect(o.x, o.y, o.w, 6);
          ctx.fillRect(o.x, o.y + o.h - 6, o.w, 6);

          // Damage crack line
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(o.x + o.w * 0.4, o.y + 2);
          ctx.lineTo(o.x + o.w * 0.52, o.y + o.h * 0.55);
          ctx.lineTo(o.x + o.w * 0.44, o.y + o.h - 2);
          ctx.stroke();
        } else {
          // Concrete debris / rubble pile
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          this._roundedRect(ctx, o.x, o.y + o.h * 0.25, o.w, o.h * 0.75, 5);
          ctx.fill();

          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          this._roundedRect(ctx, o.x + o.w * 0.14, o.y, o.w * 0.52, o.h * 0.55, 4);
          ctx.fill();

          ctx.fillStyle = '#334155';
          ctx.fillRect(o.x + o.w * 0.62, o.y + o.h * 0.35, o.w * 0.28, o.h * 0.35);
        }

        ctx.restore();
      }
    }

    drawHazards(ctx, hazards, time) {
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i];
        const cx = h.x + h.w * 0.5;
        const cy = h.y + h.h * 0.5;

        ctx.save();
        if (h.type === 'mechanical') {
          // Guide rail for vertical/horizontal mechanical hazard
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (h.axis === 'y') {
            ctx.moveTo(cx, h.baseY + h.h * 0.5 - h.range);
            ctx.lineTo(cx, h.baseY + h.h * 0.5 + h.range);
          } else {
            ctx.moveTo(h.baseX + h.w * 0.5 - h.range, cy);
            ctx.lineTo(h.baseX + h.w * 0.5 + h.range, cy);
          }
          ctx.stroke();

          // Spinning sawblade / gear
          ctx.translate(cx, cy);
          ctx.rotate(time * 5.2);
          const outerR = Math.min(h.w, h.h) * 0.5;
          const innerR = outerR * 0.72;
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          const teeth = 8;
          for (let t = 0; t < teeth * 2; t++) {
            const ang = (t * Math.PI) / teeth;
            const r = t % 2 === 0 ? outerR : innerR;
            const tx = Math.cos(ang) * r;
            const ty = Math.sin(ang) * r;
            if (t === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Moving debris chunk with crimson warning border
          ctx.shadowColor = 'rgba(251, 113, 133, 0.48)';
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          ctx.beginPath();
          this._roundedRect(ctx, h.x, h.y, h.w, h.h, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#334155';
          ctx.fillRect(h.x + 5, h.y + 5, h.w * 0.45, h.h * 0.45);
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fecdd3';
          ctx.fillRect(h.x + h.w - 10, h.y + 4, 4, 3);
        }
        ctx.restore();
      }
    }

    drawCheckpoints(ctx, checkpoints, time) {
      for (let i = 0; i < checkpoints.length; i++) {
        const cp = checkpoints[i];
        const poleX = cp.x + cp.w * 0.5;
        const topY = cp.y - cp.h;
        const color = cp.activated ? CONFIG.COLORS.exitGlow : '#f59e0b';
        const pulse = cp.activated ? 0.7 + 0.3 * Math.sin(time * 5) : 0.75;

        ctx.save();
        // Pole
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(poleX, cp.y);
        ctx.lineTo(poleX, topY);
        ctx.stroke();

        // Flag / beacon
        ctx.globalAlpha = pulse;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(poleX, topY);
        ctx.lineTo(poleX + 16, topY + 8);
        ctx.lineTo(poleX, topY + 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    drawTargets(ctx, targets, time) {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const active = t.activated;
        const topY = t.y - t.h;
        const color = active ? CONFIG.COLORS.exitGlow : '#f97316';
        const pulse = active ? 0.85 : (0.65 + 0.35 * Math.sin(time * 5 + i));

        ctx.save();
        // Switch housing
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        this._roundedRect(ctx, t.x, topY, t.w, t.h, 6);
        ctx.fill();
        ctx.stroke();

        // Indicator light bar
        ctx.globalAlpha = pulse;
        ctx.fillStyle = color;
        ctx.fillRect(t.x + 6, topY + 6, t.w - 12, 8);
        ctx.globalAlpha = 1;

        // Label (A / B) and ON / OFF state
        ctx.fillStyle = color;
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.label, t.x + t.w * 0.5, topY + 26);
        ctx.font = '700 9px "Segoe UI", sans-serif';
        ctx.fillText(active ? 'ON' : 'OFF', t.x + t.w * 0.5, topY + 37);
        ctx.restore();
      }
    }

    drawOrbs(ctx, orbs, time) {
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (o.collected) continue;
        const bobY = o.y + Math.sin(time * 3.8 + o.bobPhase) * 4;

        ctx.fillStyle = CONFIG.COLORS.orbGlow;
        ctx.beginPath();
        ctx.arc(o.x, bobY, o.r * 1.9, 0, Math.PI * 2);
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

    drawExit(ctx, exit, time, unlocked) {
      const isUnlocked = unlocked !== false;
      const pulse = 0.65 + 0.35 * Math.sin(time * 4.5);
      const color = isUnlocked ? CONFIG.COLORS.exitGlow : '#f59e0b';

      ctx.save();
      const glow = ctx.createRadialGradient(
        exit.x + exit.w * 0.5,
        exit.y + exit.h * 0.5,
        10,
        exit.x + exit.w * 0.5,
        exit.y + exit.h * 0.5,
        exit.w * 1.05
      );
      glow.addColorStop(0, isUnlocked ? `rgba(45, 212, 191, ${0.4 * pulse})` : `rgba(245, 158, 11, ${0.22 * pulse})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(exit.x - 50, exit.y - 50, exit.w + 100, exit.h + 80);

      ctx.fillStyle = isUnlocked ? '#0f2933' : '#1f1a10';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      this._roundedRect(ctx, exit.x, exit.y, exit.w, exit.h, [12, 12, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      const label = isUnlocked ? (exit.label || 'EXIT') : 'LOCKED';
      ctx.font = '800 ' + (label.length > 6 ? '14px' : '13px') + ' "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, exit.x + exit.w * 0.5, exit.y + exit.h * 0.58);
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

      if (player.onGround) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 1, player.w * 0.52, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.scale(scaleX * player.facing, scaleY);

      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      this._roundedRect(ctx, -4 - armSwing * 0.6, -24, 6, 12, 3);
      ctx.fill();

      // Compact air cylinder and its reflective straps.
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      this._roundedRect(ctx, -15, -28, 5, 15, 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-14, -25, 3, 2);
      ctx.fillRect(-14, -19, 3, 2);

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      this._roundedRect(ctx, -9 + stride, -11, 7, 11, 2.5);
      this._roundedRect(ctx, 2 - stride, -11, 7, 11, 2.5);
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      this._roundedRect(ctx, -17, -27, 7, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.arc(-13.5, -23, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.playerSuit;
      ctx.beginPath();
      this._roundedRect(ctx, -11, -28, 22, 19, 6);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, -21, 20, 3);
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, -16, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      this._roundedRect(ctx, 2 + armSwing * 0.6, -24, 6, 12, 3);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.playerBody;
      ctx.beginPath();
      this._roundedRect(ctx, -10.5, -40, 21, 16, 7);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.playerVisor;
      ctx.beginPath();
      this._roundedRect(ctx, -1, -36, 10.5, 7.5, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(1, -35, 2, 2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -38);
      ctx.lineTo(8, -38);
      ctx.stroke();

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

    drawWater(ctx, level, water, inDanger) {
      const bottomY = level.floorY + 36;
      if (water.y > bottomY + 120) return;

      const wt = level.wallThickness;
      const startX = wt;
      const endX = level.width - wt;
      const innerW = endX - startX;
      const step = 18;

      ctx.save();

      // Secondary back wave for subtle depth
      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(x, endX);
        const sy = Math.min(bottomY, Math.max(level.topY, water.surfaceHeightAt(clampedX, 1.8) - 4));
        ctx.lineTo(clampedX, sy);
      }
      ctx.lineTo(endX, bottomY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(14, 116, 144, 0.34)';
      ctx.fill();

      // Primary foreground floodwater body
      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(x, endX);
        const sy = Math.min(bottomY, Math.max(level.topY, water.surfaceHeightAt(clampedX, 0)));
        ctx.lineTo(clampedX, sy);
      }
      ctx.lineTo(endX, bottomY);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, water.y - 20, 0, bottomY);
      grad.addColorStop(0, CONFIG.COLORS.waterMid);
      grad.addColorStop(0.35, CONFIG.COLORS.waterDeep);
      grad.addColorStop(1, 'rgba(3, 18, 42, 0.98)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Lightweight surface reflections (shimmering vertical streaks)
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.12)';
      for (let i = 0; i < 6; i++) {
        const rx = startX + ((i + 0.5) / 6) * innerW + Math.sin(water.waveTime * 1.4 + i) * 14;
        const rw = 16 + (i % 2) * 12;
        ctx.fillRect(rx - rw * 0.5, water.y - 10, rw, 58);
      }

      // Rising bubbles inside water column
      const bubbles = water.bubbles || [];
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const bx = startX + b.nx * innerW + Math.sin(water.waveTime * 2.2 + b.drift) * 4;
        const by = water.y + b.depth;
        if (by > bottomY || by < water.y + 4) continue;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Glowing wave crest (pulses slightly warmer when player is in danger)
      ctx.beginPath();
      for (let x = startX; x <= endX + step; x += step) {
        const clampedX = Math.min(x, endX);
        const sy = Math.min(bottomY, Math.max(level.topY, water.surfaceHeightAt(clampedX, 0)));
        if (x === startX) ctx.moveTo(clampedX, sy);
        else ctx.lineTo(clampedX, sy);
      }
      ctx.strokeStyle = inDanger ? '#fb7185' : CONFIG.COLORS.waterSurface;
      ctx.lineWidth = inDanger ? 5 : 4;
      ctx.stroke();

      // Short broken highlights suggest ripples without adding a separate particle layer.
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.48)';
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const rx = startX + ((i + 0.35) / 7) * innerW + Math.sin(water.waveTime * 1.7 + i) * 7;
        const ry = water.surfaceHeightAt(rx, 0.35) + 5;
        ctx.moveTo(rx - 8, ry);
        ctx.quadraticCurveTo(rx, ry + Math.sin(water.waveTime * 2 + i) * 2, rx + 8, ry);
      }
      ctx.stroke();

      ctx.restore();
    }
  }

  global.FloodEscape = global.FloodEscape || {};
  global.FloodEscape.Renderer = Renderer;
})(window);
