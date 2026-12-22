/**
 * Main game controller for 合成大西瓜 (Suika Watermelon).
 * Manages canvas rendering, aimer & drop controls (mouse/touch/keyboard),
 * combo chains, danger-line grace timer, jar shake, HUD syncing, and modals.
 */

(function (global) {
const {
  FRUITS,
  MAX_LEVEL,
  MAX_SPAWN_LEVEL,
  getFruitSprite,
  drawFruitFace,
  renderFruitThumbnail,
  PhysicsWorld,
  SoundEngine,
  EffectsManager,
} = global.Suika;

const BOARD_WIDTH = 420;
const BOARD_HEIGHT = 600;
const WALL_PAD = 12;
const DROP_Y = 52;
const DANGER_Y = 112;
const DROP_COOLDOWN = 0.42;
const DANGER_LIMIT = 2.8;
const COMBO_WINDOW = 1.25;
const MAX_SHAKES = 2;

const STORAGE_BEST_KEY = 'suika_watermelon_best_v1';

class SuikaGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.nextCanvas = document.getElementById('next-fruit-canvas');

    // HUD elements
    this.scoreEl = document.getElementById('score-value');
    this.bestEl = document.getElementById('best-value');
    this.comboPillEl = document.getElementById('combo-pill');
    this.watermelonCountEl = document.getElementById('watermelon-count');
    this.soundBtn = document.getElementById('btn-sound');
    this.shakeBtn = document.getElementById('btn-shake');
    this.shakeBadgeEl = document.getElementById('shake-count');
    this.restartBtn = document.getElementById('btn-restart');
    this.celebrationBanner = document.getElementById('celebration-banner');
    this.dangerHintEl = document.getElementById('danger-hint');

    // Game Over modal elements
    this.modalEl = document.getElementById('gameover-modal');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalBestEl = document.getElementById('final-best');
    this.newRecordBadgeEl = document.getElementById('new-record-badge');
    this.finalMergesEl = document.getElementById('final-merges');
    this.finalComboEl = document.getElementById('final-combo');
    this.finalBiggestCanvas = document.getElementById('final-biggest-canvas');
    this.finalBiggestNameEl = document.getElementById('final-biggest-name');
    this.playAgainBtn = document.getElementById('btn-play-again');

    // Evolution ring container
    this.evoContainer = document.getElementById('evolution-list');

    this.world = new PhysicsWorld(BOARD_WIDTH, BOARD_HEIGHT, WALL_PAD);
    this.sound = new SoundEngine();
    this.effects = new EffectsManager();

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.setupCanvas();

    // Game state
    this.bestScore = this.loadBestScore();
    this.bestEl.textContent = String(this.bestScore);

    this.score = 0;
    this.displayScore = 0;
    this.dropCount = 0;
    this.totalMerges = 0;
    this.maxCombo = 0;
    this.biggestLevel = 0;
    this.watermelonsMade = 0;

    this.comboCount = 0;
    this.comboTimer = 0;

    this.currentLevel = 0;
    this.nextLevel = 1;
    this.aimX = BOARD_WIDTH / 2;
    this.dropCooldown = 0;
    this.isPointerDown = false;
    this.keys = { left: false, right: false };

    this.dangerTimer = 0;
    this.lastDangerTick = 0;
    this.screenShake = 0;
    this.shakesLeft = MAX_SHAKES;
    this.shakeDir = 1;

    this.isGameOver = false;
    this.bannerTimer = 0;
    this.lastFrameTime = performance.now();

    this.buildEvolutionChart();
    this.bindEvents();
    this.updateSoundButton();
    this.resetGame();

    // Expose safe debug/inspection handle
    window.__suikaGame = this;

    requestAnimationFrame((t) => this.loop(t));
  }

  setupCanvas() {
    this.canvas.width = Math.round(BOARD_WIDTH * this.dpr);
    this.canvas.height = Math.round(BOARD_HEIGHT * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  loadBestScore() {
    try {
      const val = parseInt(localStorage.getItem(STORAGE_BEST_KEY) || '0', 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  saveBestScore(val) {
    try {
      localStorage.setItem(STORAGE_BEST_KEY, String(val));
    } catch {
      // ignore
    }
  }

  buildEvolutionChart() {
    if (!this.evoContainer) return;
    this.evoContainer.innerHTML = '';
    this.evoItems = [];

    FRUITS.forEach((f) => {
      const item = document.createElement('div');
      item.className = 'evo-item';
      item.dataset.level = String(f.level);
      item.title = `${f.name} (+${f.score}分)`;

      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 40;
      c.className = 'evo-canvas';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'evo-name';
      nameSpan.textContent = f.name;

      item.appendChild(c);
      item.appendChild(nameSpan);
      this.evoContainer.appendChild(item);

      // Render crisp icon
      requestAnimationFrame(() => renderFruitThumbnail(c, f.level, false));
      this.evoItems.push(item);
    });
  }

  highlightDiscoveredEvolution() {
    if (!this.evoItems) return;
    this.evoItems.forEach((el, idx) => {
      el.classList.toggle('discovered', idx <= this.biggestLevel);
      el.classList.toggle('is-current-max', idx === this.biggestLevel && this.totalMerges > 0);
    });
  }

  pickNextSpawnLevel() {
    // Welcoming first 3 drops (only Grape, Cherry, Tangerine)
    if (this.dropCount < 3) {
      return Math.floor(Math.random() * 3);
    }
    let totalWeight = 0;
    for (let i = 0; i <= MAX_SPAWN_LEVEL; i++) {
      totalWeight += FRUITS[i].spawnWeight;
    }
    let roll = Math.random() * totalWeight;
    for (let i = 0; i <= MAX_SPAWN_LEVEL; i++) {
      roll -= FRUITS[i].spawnWeight;
      if (roll <= 0) return i;
    }
    return 0;
  }

  clampAimX(x, level = this.currentLevel) {
    const r = FRUITS[level].radius;
    const minX = WALL_PAD + r + 2;
    const maxX = BOARD_WIDTH - WALL_PAD - r - 2;
    return Math.max(minX, Math.min(maxX, x));
  }

  updateNextPreview() {
    if (this.nextCanvas) {
      renderFruitThumbnail(this.nextCanvas, this.nextLevel, true);
      const nextName = document.getElementById('next-fruit-name');
      if (nextName) nextName.textContent = FRUITS[this.nextLevel].name;
    }
  }

  resetGame() {
    this.world.clear();
    this.effects.clear();
    this.score = 0;
    this.displayScore = 0;
    this.dropCount = 0;
    this.totalMerges = 0;
    this.maxCombo = 0;
    this.biggestLevel = 0;
    this.watermelonsMade = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.dangerTimer = 0;
    this.lastDangerTick = 0;
    this.screenShake = 0;
    this.shakesLeft = MAX_SHAKES;
    this.dropCooldown = 0;
    this.isGameOver = false;
    this.bannerTimer = 0;

    this.currentLevel = 0;
    this.nextLevel = 1;
    this.aimX = BOARD_WIDTH / 2;

    this.scoreEl.textContent = '0';
    this.bestEl.textContent = String(this.bestScore);
    if (this.watermelonCountEl) this.watermelonCountEl.textContent = '0';
    this.updateShakeButton();
    this.updateNextPreview();
    this.highlightDiscoveredEvolution();
    this.hideComboPill();
    this.hideCelebrationBanner();
    this.setDangerHint(false);
    this.modalEl.classList.add('hidden');
    this.modalEl.setAttribute('aria-hidden', 'true');
  }

  updateSoundButton() {
    const muted = this.sound.muted;
    this.soundBtn.setAttribute('aria-pressed', String(!muted));
    this.soundBtn.innerHTML = muted
      ? '<span class="btn-icon" aria-hidden="true">🔇</span><span>静音</span>'
      : '<span class="btn-icon" aria-hidden="true">🔊</span><span>音效</span>';
  }

  updateShakeButton() {
    if (!this.shakeBtn) return;
    this.shakeBtn.disabled = this.shakesLeft <= 0 || this.isGameOver;
    if (this.shakeBadgeEl) {
      this.shakeBadgeEl.textContent = String(this.shakesLeft);
    }
  }

  showComboPill(combo) {
    if (!this.comboPillEl) return;
    this.comboPillEl.textContent = `🔥 ${combo} 连击`;
    this.comboPillEl.classList.remove('hidden', 'pop');
    void this.comboPillEl.offsetWidth;
    this.comboPillEl.classList.add('pop');
  }

  hideComboPill() {
    if (!this.comboPillEl) return;
    this.comboPillEl.classList.add('hidden');
  }

  showCelebrationBanner(text) {
    if (!this.celebrationBanner) return;
    this.celebrationBanner.textContent = text;
    this.celebrationBanner.classList.remove('hidden');
    this.bannerTimer = 2.6;
  }

  hideCelebrationBanner() {
    if (!this.celebrationBanner) return;
    this.celebrationBanner.classList.add('hidden');
  }

  setDangerHint(active, remainSec = 0) {
    if (!this.dangerHintEl) return;
    if (!active) {
      this.dangerHintEl.classList.add('hidden');
      return;
    }
    this.dangerHintEl.classList.remove('hidden');
    this.dangerHintEl.textContent = `⚠️ 即将溢出 ${remainSec.toFixed(1)}s`;
  }

  triggerShake() {
    if (this.isGameOver || this.shakesLeft <= 0 || this.world.bodies.length === 0) return;
    this.shakesLeft -= 1;
    this.shakeDir *= -1;
    this.world.shake(this.shakeDir);
    this.screenShake = 0.28;
    this.sound.playBounce(0.95);
    this.updateShakeButton();
  }

  dropCurrentFruit() {
    if (this.isGameOver || this.dropCooldown > 0) return;

    const dropX = this.clampAimX(this.aimX, this.currentLevel);
    this.world.createFruit(this.currentLevel, dropX, DROP_Y, 0, 28, false);
    this.sound.playDrop();

    if (this.currentLevel > this.biggestLevel) {
      this.biggestLevel = this.currentLevel;
      this.highlightDiscoveredEvolution();
    }

    this.dropCount += 1;
    this.currentLevel = this.nextLevel;
    this.nextLevel = this.pickNextSpawnLevel();
    this.aimX = this.clampAimX(this.aimX, this.currentLevel);
    this.dropCooldown = DROP_COOLDOWN;

    this.updateNextPreview();
  }

  addScore(points) {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
      this.bestEl.textContent = String(this.bestScore);
    }
    this.scoreEl.classList.remove('bump');
    void this.scoreEl.offsetWidth;
    this.scoreEl.classList.add('bump');
  }

  handleMerges(merges) {
    if (merges.length === 0) return;

    for (const m of merges) {
      this.totalMerges += 1;
      if (this.comboTimer > 0) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboTimer = COMBO_WINDOW;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;

      const comboMultiplier = 1 + Math.min(this.comboCount - 1, 6) * 0.25;

      if (m.isSupernova) {
        // Two Giant Watermelons merged!
        const bonus = Math.round(5000 * comboMultiplier);
        this.addScore(bonus);
        this.watermelonsMade += 1;
        if (this.watermelonCountEl) {
          this.watermelonCountEl.textContent = String(this.watermelonsMade);
        }
        this.effects.spawnMergeBurst(m.x, m.y, 120, '#FF4B5C', '#FFD43B', bonus, this.comboCount, true);
        this.sound.playWatermelonFanfare();
        this.screenShake = 0.45;
        this.showCelebrationBanner('🌈 超级双瓜大爆发！+5000');
      } else {
        const fruitDef = FRUITS[m.nextLevel];
        const points = Math.round(fruitDef.score * comboMultiplier);
        this.addScore(points);

        if (m.nextLevel > this.biggestLevel) {
          this.biggestLevel = m.nextLevel;
          this.highlightDiscoveredEvolution();
        }

        const isWatermelon = m.nextLevel === MAX_LEVEL;
        if (isWatermelon) {
          this.watermelonsMade += 1;
          if (this.watermelonCountEl) {
            this.watermelonCountEl.textContent = String(this.watermelonsMade);
          }
          this.sound.playWatermelonFanfare();
          this.screenShake = 0.36;
          this.showCelebrationBanner('🍉 恭喜合成大西瓜！');
        } else {
          this.sound.playMerge(m.nextLevel, this.comboCount);
          if (m.nextLevel >= 7) {
            this.screenShake = Math.max(this.screenShake, 0.14);
          }
        }

        this.effects.spawnMergeBurst(
          m.spawned ? m.spawned.x : m.x,
          m.spawned ? m.spawned.y : m.y,
          fruitDef.radius,
          fruitDef.juiceColor,
          fruitDef.ringColor,
          points,
          this.comboCount,
          isWatermelon
        );
      }

      if (this.comboCount >= 2) {
        this.showComboPill(this.comboCount);
      }
    }
  }

  triggerGameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.setDangerHint(false);
    this.updateShakeButton();
    this.sound.playGameOver();

    const isNewRecord = this.score > 0 && this.score >= this.bestScore;
    this.finalScoreEl.textContent = String(this.score);
    this.finalBestEl.textContent = String(this.bestScore);
    this.finalMergesEl.textContent = String(this.totalMerges);
    this.finalComboEl.textContent = `${Math.max(1, this.maxCombo)} 连击`;
    this.finalBiggestNameEl.textContent = FRUITS[this.biggestLevel].name;

    if (this.newRecordBadgeEl) {
      this.newRecordBadgeEl.classList.toggle('hidden', !isNewRecord);
    }

    this.modalEl.classList.remove('hidden');
    this.modalEl.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      renderFruitThumbnail(this.finalBiggestCanvas, this.biggestLevel, true);
    });
  }

  update(dt) {
    // Keyboard aim movement
    if (!this.isGameOver) {
      const moveSpeed = 340;
      if (this.keys.left) this.aimX = this.clampAimX(this.aimX - moveSpeed * dt);
      if (this.keys.right) this.aimX = this.clampAimX(this.aimX + moveSpeed * dt);
    }

    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - dt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.hideComboPill();
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.hideCelebrationBanner();
      }
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt);
    }

    // Smooth rolling score readout
    if (this.displayScore < this.score) {
      const diff = this.score - this.displayScore;
      this.displayScore += Math.max(1, Math.ceil(diff * Math.min(1, dt * 16)));
      if (this.displayScore > this.score) this.displayScore = this.score;
      this.scoreEl.textContent = String(this.displayScore);
    }

    // Physics step
    if (!this.isGameOver) {
      const { merges, maxImpact } = this.world.step(dt);
      if (maxImpact > 140) {
        this.sound.playBounce(Math.min(1, (maxImpact - 120) / 420));
      }
      this.handleMerges(merges);

      // Danger line check
      let anyBreaching = false;
      for (const b of this.world.bodies) {
        const aboveLine = b.y - b.radius < DANGER_Y;
        const settledEnough = b.graceTimer <= 0;
        b.inDanger = aboveLine && settledEnough;
        if (b.inDanger) {
          anyBreaching = true;
        }
      }

      if (anyBreaching) {
        this.dangerTimer += dt;
        const remain = Math.max(0, DANGER_LIMIT - this.dangerTimer);
        this.setDangerHint(true, remain);
        if (remain < 1.8 && this.dangerTimer - this.lastDangerTick > 0.42) {
          this.lastDangerTick = this.dangerTimer;
          this.sound.playDangerTick();
        }
        if (this.dangerTimer >= DANGER_LIMIT) {
          this.triggerGameOver();
        }
      } else {
        if (this.dangerTimer > 0) {
          this.dangerTimer = Math.max(0, this.dangerTimer - dt * 2.5);
          if (this.dangerTimer === 0) {
            this.lastDangerTick = 0;
            this.setDangerHint(false);
          }
        }
      }
    }

    this.effects.update(dt);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    // Subtle screen shake offset
    if (this.screenShake > 0) {
      const mag = this.screenShake * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Warm orchard jar backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT);
    bgGrad.addColorStop(0, '#FFFDF7');
    bgGrad.addColorStop(0.2, '#FFF7E8');
    bgGrad.addColorStop(1, '#FCECD2');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    // Subtle jar inner depth columns
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(WALL_PAD + 10, 0, 14, BOARD_HEIGHT - WALL_PAD);
    ctx.fillStyle = 'rgba(222, 178, 120, 0.12)';
    ctx.fillRect(BOARD_WIDTH - WALL_PAD - 20, 0, 18, BOARD_HEIGHT - WALL_PAD);

    // 2. Danger line
    const dangerProgress = Math.min(1, this.dangerTimer / DANGER_LIMIT);
    const pulse = dangerProgress > 0 ? 0.55 + Math.sin(performance.now() * 0.015) * 0.45 : 0;

    if (dangerProgress > 0) {
      const warnGrad = ctx.createLinearGradient(0, 0, 0, DANGER_Y + 35);
      warnGrad.addColorStop(0, `rgba(242, 68, 85, ${0.14 + pulse * 0.12})`);
      warnGrad.addColorStop(1, 'rgba(242, 68, 85, 0)');
      ctx.fillStyle = warnGrad;
      ctx.fillRect(WALL_PAD, 0, BOARD_WIDTH - WALL_PAD * 2, DANGER_Y + 35);
    }

    ctx.save();
    ctx.strokeStyle =
      dangerProgress > 0
        ? `rgba(235, 50, 68, ${0.55 + pulse * 0.45})`
        : 'rgba(214, 143, 86, 0.45)';
    ctx.lineWidth = dangerProgress > 0 ? 2.6 : 1.8;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(WALL_PAD + 2, DANGER_Y);
    ctx.lineTo(BOARD_WIDTH - WALL_PAD - 2, DANGER_Y);
    ctx.stroke();
    ctx.restore();

    // 3. Aim guide line & poised fruit at top
    if (!this.isGameOver && this.dropCooldown <= 0.12) {
      const readyAlpha = this.dropCooldown <= 0 ? 1 : 1 - this.dropCooldown / 0.12;
      const aimR = FRUITS[this.currentLevel].radius;
      const ax = this.clampAimX(this.aimX, this.currentLevel);

      ctx.save();
      ctx.globalAlpha = readyAlpha;

      // Vertical drop guide
      const lineGrad = ctx.createLinearGradient(ax, DROP_Y + aimR, ax, BOARD_HEIGHT - WALL_PAD);
      lineGrad.addColorStop(0, 'rgba(214, 134, 62, 0.52)');
      lineGrad.addColorStop(1, 'rgba(214, 134, 62, 0.06)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, DROP_Y + aimR * 0.85);
      ctx.lineTo(ax, BOARD_HEIGHT - WALL_PAD);
      ctx.stroke();
      ctx.setLineDash([]);

      // Soft landing target dot on floor
      ctx.fillStyle = 'rgba(214, 134, 62, 0.3)';
      ctx.beginPath();
      ctx.ellipse(ax, BOARD_HEIGHT - WALL_PAD - 2, Math.min(aimR * 0.55, 20), 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw current poised fruit
      const sprite = getFruitSprite(this.currentLevel, this.dpr);
      const scale = 0.85 + readyAlpha * 0.15;
      ctx.translate(ax, DROP_Y);
      ctx.scale(scale, scale);
      ctx.drawImage(
        sprite.canvas,
        -sprite.logicalSize / 2,
        -sprite.logicalSize / 2,
        sprite.logicalSize,
        sprite.logicalSize
      );
      drawFruitFace(ctx, this.currentLevel, aimR, 'normal');
      ctx.restore();
    }

    // 4. All physics fruits
    for (const b of this.world.bodies) {
      const sprite = getFruitSprite(b.level, this.dpr);

      // Spring pop-in scale for newly merged fruits
      let sx = 1;
      let sy = 1;
      if (b.popTime < 1) {
        const t = b.popTime;
        const overshoot = Math.sin(t * Math.PI) * 0.24 * (1 - t * 0.35);
        const base = 0.55 + 0.45 * Math.min(1, t * 1.45);
        sx = base + overshoot;
        sy = base - overshoot * 0.35;
      }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.scale(sx, sy);

      // Subtle contact drop shadow
      ctx.shadowColor = 'rgba(92, 52, 18, 0.14)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;

      ctx.drawImage(
        sprite.canvas,
        -sprite.logicalSize / 2,
        -sprite.logicalSize / 2,
        sprite.logicalSize,
        sprite.logicalSize
      );

      ctx.shadowColor = 'transparent';

      // Choose expressive mood
      let mood = 'normal';
      if (b.inDanger) mood = 'panic';
      else if (b.happyTimer > 0) mood = 'happy';
      else if (b.vy > 360) mood = 'surprised';
      else if (b.isBlinking) mood = 'blink';

      drawFruitFace(ctx, b.level, b.radius, mood);
      ctx.restore();
    }

    // 5. Particles, rings, confetti & floating score popups
    this.effects.render(ctx);

    // 6. Warm wooden jar borders (left, right, bottom)
    ctx.fillStyle = '#D99B58';
    ctx.fillRect(0, 0, WALL_PAD, BOARD_HEIGHT);
    ctx.fillRect(BOARD_WIDTH - WALL_PAD, 0, WALL_PAD, BOARD_HEIGHT);
    ctx.fillRect(0, BOARD_HEIGHT - WALL_PAD, BOARD_WIDTH, WALL_PAD);

    // Inner wood bevel highlight
    ctx.fillStyle = '#F2C58A';
    ctx.fillRect(WALL_PAD - 3, 0, 3, BOARD_HEIGHT - WALL_PAD);
    ctx.fillRect(BOARD_WIDTH - WALL_PAD, 0, 3, BOARD_HEIGHT - WALL_PAD);
    ctx.fillRect(WALL_PAD - 3, BOARD_HEIGHT - WALL_PAD, BOARD_WIDTH - WALL_PAD * 2 + 6, 3);

    // Outer wood rim shadow
    ctx.strokeStyle = '#9E6129';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, BOARD_WIDTH - 2, BOARD_HEIGHT - 2);

    ctx.restore();
  }

  loop(now) {
    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  canvasClientXToBoardX(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return BOARD_WIDTH / 2;
    return ((clientX - rect.left) / rect.width) * BOARD_WIDTH;
  }

  bindEvents() {
    // Pointer events cover mouse & touch cleanly
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.isGameOver) return;
      this.sound.ensureContext();
      this.isPointerDown = true;
      this.aimX = this.clampAimX(this.canvasClientXToBoardX(e.clientX));
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isGameOver) return;
      if (e.pointerType === 'mouse' || this.isPointerDown) {
        this.aimX = this.clampAimX(this.canvasClientXToBoardX(e.clientX));
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.isPointerDown || this.isGameOver) return;
      this.isPointerDown = false;
      this.aimX = this.clampAimX(this.canvasClientXToBoardX(e.clientX));
      this.dropCurrentFruit();
    });

    this.canvas.addEventListener('pointercancel', () => {
      this.isPointerDown = false;
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = true;
      } else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') {
        if (!this.isGameOver) {
          e.preventDefault();
          this.sound.ensureContext();
          this.dropCurrentFruit();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        this.sound.playClick();
        this.resetGame();
      } else if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.updateSoundButton();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = false;
      }
    });

    // Buttons
    this.soundBtn.addEventListener('click', () => {
      this.sound.toggleMute();
      this.updateSoundButton();
    });

    this.shakeBtn.addEventListener('click', () => {
      this.sound.ensureContext();
      this.triggerShake();
    });

    this.restartBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.resetGame();
    });

    this.playAgainBtn.addEventListener('click', () => {
      this.sound.playClick();
      this.resetGame();
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new SuikaGame();
});
})(window);
