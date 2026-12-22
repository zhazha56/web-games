/**
 * Juicy visual particle effects: juice droplets, expanding merge shockwave rings,
 * floating score/combo popups, and celebratory watermelon confetti.
 */

(function (global) {
class EffectsManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.confetti = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.popups.length = 0;
    this.confetti.length = 0;
  }

  spawnMergeBurst(x, y, radius, juiceColor, ringColor, points, combo = 1, isWatermelon = false) {
    // 1. Expanding shockwave ring
    this.rings.push({
      x,
      y,
      r: radius * 0.55,
      maxR: radius * (isWatermelon ? 2.8 : 1.95),
      color: ringColor,
      lineWidth: isWatermelon ? 8 : Math.max(3, radius * 0.1),
      life: 0,
      maxLife: isWatermelon ? 0.55 : 0.36,
    });

    // 2. Juicy droplets + sparkles
    const count = isWatermelon ? 36 : Math.min(24, 10 + Math.floor(radius * 0.16));
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = (isWatermelon ? 160 : 90) + Math.random() * (isWatermelon ? 260 : 170);
      this.particles.push({
        x: x + Math.cos(angle) * radius * 0.35,
        y: y + Math.sin(angle) * radius * 0.35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: (isWatermelon ? 5 : 3) + Math.random() * (isWatermelon ? 7 : 5),
        color: i % 4 === 0 ? '#FFFFFF' : (i % 3 === 0 ? ringColor : juiceColor),
        life: 0,
        maxLife: 0.38 + Math.random() * 0.34,
        gravity: 480,
      });
    }

    // 3. Floating score popup
    const label = combo >= 2 ? `+${points}  ${combo}连击!` : `+${points}`;
    this.popups.push({
      x,
      y: y - radius * 0.35,
      vy: -68,
      text: label,
      color: combo >= 2 ? '#FF5E3A' : '#FFFFFF',
      stroke: combo >= 2 ? '#7A1C00' : '#4A2B13',
      scale: isWatermelon ? 1.5 : (combo >= 2 ? 1.22 : 1.0),
      life: 0,
      maxLife: isWatermelon ? 1.35 : 0.92,
    });

    if (isWatermelon) {
      this.spawnConfetti(x, y, 55);
    }
  }

  spawnConfetti(originX, originY, count = 48) {
    const palette = ['#FF4B6E', '#FFD43B', '#51CF66', '#339AF0', '#FF922B', '#CC5DE8', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 160 + Math.random() * 280;
      this.confetti.push({
        x: originX + (Math.random() - 0.5) * 60,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 1.5 + Math.random() * 0.9,
      });
    }
  }

  update(dt) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life += dt;
      if (ring.life >= ring.maxLife) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 0.97;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        this.confetti.splice(i, 1);
        continue;
      }
      c.vy += 420 * dt;
      c.vx *= 0.985;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
    }
  }

  render(ctx) {
    // 1. Shockwave rings
    for (const ring of this.rings) {
      const t = ring.life / ring.maxLife;
      const easeOut = 1 - (1 - t) * (1 - t);
      const currentR = ring.r + (ring.maxR - ring.r) * easeOut;
      const alpha = (1 - t) * 0.85;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.lineWidth * (1 - t * 0.7);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, currentR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Juice droplets
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = 1 - t * t;
      const size = p.size * (1 - t * 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, size), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Confetti ribbons
    for (const c of this.confetti) {
      const t = c.life / c.maxLife;
      const alpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // 4. Score popups
    for (const pop of this.popups) {
      const t = pop.life / pop.maxLife;
      const popIn = t < 0.16 ? 0.6 + (t / 0.16) * 0.55 : 1.15 - Math.min(0.15, (t - 0.16) * 0.5);
      const alpha = t > 0.65 ? (1 - t) / 0.35 : 1;
      const fontSize = Math.round(18 * pop.scale);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(pop.x, pop.y);
      ctx.scale(popIn, popIn);
      ctx.font = `800 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pop.stroke;
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }
}

global.Suika = Object.assign(global.Suika || {}, { EffectsManager });
})(window);
