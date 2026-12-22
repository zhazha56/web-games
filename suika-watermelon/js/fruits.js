/**
 * Fruit definitions, procedural high-DPI canvas sprite generator,
 * and expressive live face renderer for 合成大西瓜 (Suika Watermelon).
 */

(function (global) {
const FRUITS = [
  {
    level: 0,
    name: '葡萄',
    en: 'Grape',
    radius: 16,
    score: 2,
    color: '#8B4CE6',
    juiceColor: '#9B5DF2',
    ringColor: '#C49BFF',
    outline: '#5822A8',
    spawnWeight: 32,
  },
  {
    level: 1,
    name: '樱桃',
    en: 'Cherry',
    radius: 22,
    score: 4,
    color: '#F2385A',
    juiceColor: '#FF4B6E',
    ringColor: '#FF8BA0',
    outline: '#A31632',
    spawnWeight: 28,
  },
  {
    level: 2,
    name: '橘子',
    en: 'Tangerine',
    radius: 29,
    score: 8,
    color: '#FF9224',
    juiceColor: '#FFA43A',
    ringColor: '#FFCA7A',
    outline: '#C45B00',
    spawnWeight: 22,
  },
  {
    level: 3,
    name: '柠檬',
    en: 'Lemon',
    radius: 36,
    score: 16,
    color: '#FFE03D',
    juiceColor: '#FFE85C',
    ringColor: '#FFF39E',
    outline: '#C79B00',
    spawnWeight: 12,
  },
  {
    level: 4,
    name: '猕猴桃',
    en: 'Kiwi',
    radius: 44,
    score: 32,
    color: '#76C936',
    juiceColor: '#8AD948',
    ringColor: '#BDF08A',
    outline: '#7E5734',
    spawnWeight: 6,
  },
  {
    level: 5,
    name: '番茄',
    en: 'Tomato',
    radius: 53,
    score: 64,
    color: '#EB3B2D',
    juiceColor: '#FA4D3E',
    ringColor: '#FF968D',
    outline: '#9C1C13',
    spawnWeight: 0,
  },
  {
    level: 6,
    name: '蜜桃',
    en: 'Peach',
    radius: 63,
    score: 128,
    color: '#FF9EAA',
    juiceColor: '#FFB3BE',
    ringColor: '#FFD6DC',
    outline: '#D96477',
    spawnWeight: 0,
  },
  {
    level: 7,
    name: '菠萝',
    en: 'Pineapple',
    radius: 74,
    score: 256,
    color: '#F7B728',
    juiceColor: '#FFCB47',
    ringColor: '#FFE694',
    outline: '#B57308',
    spawnWeight: 0,
  },
  {
    level: 8,
    name: '椰子',
    en: 'Coconut',
    radius: 86,
    score: 512,
    color: '#7B4F35',
    juiceColor: '#F5EFE6',
    ringColor: '#FFFDF8',
    outline: '#4D2D1B',
    spawnWeight: 0,
  },
  {
    level: 9,
    name: '半个西瓜',
    en: 'Half Melon',
    radius: 99,
    score: 1024,
    color: '#F24455',
    juiceColor: '#FF596B',
    ringColor: '#A6EB7C',
    outline: '#277A3B',
    spawnWeight: 0,
  },
  {
    level: 10,
    name: '大西瓜',
    en: 'Watermelon',
    radius: 114,
    score: 2048,
    color: '#22A84B',
    juiceColor: '#FF4B5C',
    ringColor: '#72F08C',
    outline: '#105E29',
    spawnWeight: 0,
  },
];

const MAX_LEVEL = FRUITS.length - 1;
const MAX_SPAWN_LEVEL = 4;

const spriteCache = new Map();

function drawGloss(ctx, r, alpha = 0.42) {
  ctx.save();
  ctx.translate(-r * 0.3, -r * 0.34);
  ctx.rotate(-0.6);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.28, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.28, r * 0.14, r * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx, x, y, len, wid, angle, color = '#47B84F', dark = '#2B8533') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, -wid, len, wid);
  grad.addColorStop(0, color);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1, len * 0.07);
  ctx.beginPath();
  ctx.moveTo(len * 0.15, 0);
  ctx.lineTo(len * 0.8, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFruitArtwork(ctx, level, r) {
  ctx.save();

  // Clip helper inside circle
  const clipCircle = () => {
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
    ctx.clip();
  };

  switch (level) {
    case 0: {
      // Grape: deep glossy purple
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#C78BFF');
      g.addColorStop(0.55, '#8B4CE6');
      g.addColorStop(1, '#5822A8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();
      drawGloss(ctx, r, 0.52);
      // Tiny stem dot
      ctx.fillStyle = '#4B8B3B';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.78, r * 0.14, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 1: {
      // Cherry: ruby red with tiny curved stem & leaf inside rim
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FF7D93');
      g.addColorStop(0.5, '#F2385A');
      g.addColorStop(1, '#A61734');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle top dimple
      ctx.strokeStyle = 'rgba(130, 12, 34, 0.4)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -r * 0.74, r * 0.22, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();

      // Tiny leaf tucked cleanly near top
      drawLeaf(ctx, r * 0.04, -r * 0.72, r * 0.36, r * 0.16, -0.35, '#59D15C', '#2E8F36');
      drawGloss(ctx, r, 0.48);
      break;
    }

    case 2: {
      // Tangerine: juicy orange with pores & star calyx
      const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FFC65C');
      g.addColorStop(0.55, '#FF9224');
      g.addColorStop(1, '#D46006');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Citrus dimples
      ctx.save();
      clipCircle();
      ctx.fillStyle = 'rgba(196, 82, 0, 0.22)';
      const pores = [
        [-0.55, 0.25], [-0.4, 0.55], [0.48, 0.32], [0.58, -0.15],
        [0.35, -0.52], [-0.25, -0.58], [0.15, 0.68], [-0.62, -0.2],
      ];
      for (const [px, py] of pores) {
        ctx.beginPath();
        ctx.arc(px * r, py * r, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Star calyx
      ctx.fillStyle = '#3B9E41';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const ox = Math.cos(a) * r * 0.22;
        const oy = -r * 0.76 + Math.sin(a) * r * 0.11;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        const ia = a + Math.PI / 5;
        ctx.lineTo(Math.cos(ia) * r * 0.09, -r * 0.76 + Math.sin(ia) * r * 0.05);
      }
      ctx.closePath();
      ctx.fill();

      drawGloss(ctx, r, 0.42);
      break;
    }

    case 3: {
      // Lemon: bright sunny yellow with soft radial highlights
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FFF899');
      g.addColorStop(0.55, '#FFE03D');
      g.addColorStop(1, '#E0AC00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle lemon rind speckles
      ctx.save();
      clipCircle();
      ctx.fillStyle = 'rgba(204, 152, 0, 0.2)';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.3;
        const d = r * (0.66 + (i % 2) * 0.12);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Small fresh leaf
      drawLeaf(ctx, 0, -r * 0.78, r * 0.34, r * 0.13, -0.25, '#62D65E', '#33943A');
      drawGloss(ctx, r, 0.5);
      break;
    }

    case 4: {
      // Kiwi: fuzzy brown skin rim + vibrant emerald green flesh + seeds + pale core
      ctx.fillStyle = '#996D46';
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      const fleshG = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 0.88);
      fleshG.addColorStop(0, '#EBF7B2');
      fleshG.addColorStop(0.28, '#D2F27C');
      fleshG.addColorStop(0.55, '#82D13D');
      fleshG.addColorStop(1, '#58A824');
      ctx.fillStyle = fleshG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
      ctx.fill();

      // Radial white rays
      ctx.strokeStyle = 'rgba(244, 255, 204, 0.55)';
      ctx.lineWidth = Math.max(1.2, r * 0.04);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
        ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.stroke();
      }

      // Black kiwi seeds ring
      ctx.fillStyle = '#2B2118';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.12;
        const sx = Math.cos(a) * r * 0.52;
        const sy = Math.sin(a) * r * 0.52;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.06, r * 0.032, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawGloss(ctx, r, 0.34);
      break;
    }

    case 5: {
      // Tomato: rich crimson with bold green calyx leaves
      const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FF7A6B');
      g.addColorStop(0.5, '#EB3B2D');
      g.addColorStop(1, '#A61B12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Green calyx star
      ctx.save();
      ctx.translate(0, -r * 0.68);
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI + (i / 4) * Math.PI;
        drawLeaf(ctx, 0, 0, r * 0.36, r * 0.1, angle * 0.85 + 0.2, '#53C447', '#2A8224');
      }
      ctx.fillStyle = '#2D7D27';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawGloss(ctx, r, 0.44);
      break;
    }

    case 6: {
      // Peach: soft coral pink + warm cream blush + cute peach cleft
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, r * 0.1, r);
      g.addColorStop(0, '#FFF1D9');
      g.addColorStop(0.42, '#FFB5B8');
      g.addColorStop(0.82, '#FF7D92');
      g.addColorStop(1, '#E05570');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle peach cleft line
      ctx.strokeStyle = 'rgba(219, 86, 114, 0.36)';
      ctx.lineWidth = Math.max(2, r * 0.045);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.86);
      ctx.quadraticCurveTo(r * 0.16, -r * 0.56, r * 0.03, -r * 0.34);
      ctx.stroke();

      // Twin pastel leaves
      drawLeaf(ctx, 0, -r * 0.82, r * 0.32, r * 0.13, -0.32, '#6CD96A', '#3CA142');
      drawLeaf(ctx, 0, -r * 0.82, r * 0.26, r * 0.11, -Math.PI + 0.38, '#6CD96A', '#3CA142');

      drawGloss(ctx, r, 0.36);
      break;
    }

    case 7: {
      // Pineapple: golden amber with subtle diamond crosshatch & green tuft hint
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#FFE473');
      g.addColorStop(0.55, '#F7B728');
      g.addColorStop(1, '#C97F0C');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Crosshatch diamond texture inside clip
      ctx.save();
      clipCircle();
      ctx.strokeStyle = 'rgba(171, 98, 5, 0.24)';
      ctx.lineWidth = Math.max(1.5, r * 0.03);
      const step = r * 0.32;
      for (let d = -r * 2; d <= r * 2; d += step) {
        ctx.beginPath();
        ctx.moveTo(d, -r);
        ctx.lineTo(d + r * 1.4, r);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(d, -r);
        ctx.lineTo(d - r * 1.4, r);
        ctx.stroke();
      }
      ctx.restore();

      // Crown leaves at top edge
      ctx.save();
      ctx.translate(0, -r * 0.72);
      drawLeaf(ctx, 0, 0, r * 0.38, r * 0.11, -Math.PI / 2, '#5ED158', '#2A8A30');
      drawLeaf(ctx, 0, 0, r * 0.34, r * 0.1, -Math.PI / 2 - 0.55, '#4EC24A', '#267D2B');
      drawLeaf(ctx, 0, 0, r * 0.34, r * 0.1, -Math.PI / 2 + 0.55, '#4EC24A', '#267D2B');
      ctx.restore();

      drawGloss(ctx, r, 0.38);
      break;
    }

    case 8: {
      // Coconut: rustic brown shell with crisp white meat ring & milky center
      const shellG = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.2, 0, 0, r);
      shellG.addColorStop(0, '#9E6A47');
      shellG.addColorStop(0.7, '#7B4F35');
      shellG.addColorStop(1, '#52301C');
      ctx.fillStyle = shellG;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Crisp white coconut meat
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
      ctx.fill();

      // Soft milky coconut water inner hollow
      const milkG = ctx.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.05, 0, 0, r * 0.66);
      milkG.addColorStop(0, '#F7F3EA');
      milkG.addColorStop(0.75, '#EAE2D3');
      milkG.addColorStop(1, '#DDD2BE');
      ctx.fillStyle = milkG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fill();

      drawGloss(ctx, r, 0.4);
      break;
    }

    case 9: {
      // Half Watermelon (cross-section): dark green rind -> ivory pith -> crimson flesh + teardrop seeds
      ctx.fillStyle = '#24873D';
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rind stripes
      ctx.save();
      clipCircle();
      ctx.strokeStyle = '#155C27';
      ctx.lineWidth = r * 0.08;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
        ctx.stroke();
      }
      ctx.restore();

      // Pale green pith
      ctx.fillStyle = '#D9F5BE';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();

      // Juicy red watermelon flesh
      const fleshG = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.82);
      fleshG.addColorStop(0, '#FF7382');
      fleshG.addColorStop(0.55, '#F23D52');
      fleshG.addColorStop(1, '#C92036');
      ctx.fillStyle = fleshG;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.81, 0, Math.PI * 2);
      ctx.fill();

      // Teardrop seeds arranged in two concentric rings
      ctx.fillStyle = '#2B1B1D';
      const drawSeed = (angle, dist, size) => {
        ctx.save();
        ctx.translate(Math.cos(angle) * dist, Math.sin(angle) * dist);
        ctx.rotate(angle + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(size * 0.65, size * 0.3, 0, size * 0.85);
        ctx.quadraticCurveTo(-size * 0.65, size * 0.3, 0, -size);
        ctx.fill();
        ctx.restore();
      };
      for (let i = 0; i < 10; i++) {
        drawSeed((i / 10) * Math.PI * 2 + 0.15, r * 0.56, r * 0.062);
      }

      drawGloss(ctx, r, 0.32);
      break;
    }

    case 10: {
      // Giant Whole Watermelon! Deep emerald with wavy dark-green tiger stripes
      const g = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.12, 0, 0, r);
      g.addColorStop(0, '#5BE06C');
      g.addColorStop(0.5, '#25B04D');
      g.addColorStop(1, '#126B2D');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.fill();

      // Wavy classic watermelon stripes clipped to globe
      ctx.save();
      clipCircle();
      ctx.strokeStyle = '#0E4D22';
      ctx.lineWidth = r * 0.11;
      ctx.lineCap = 'round';
      const stripeOffsets = [-0.68, -0.34, 0, 0.34, 0.68];
      for (const sx of stripeOffsets) {
        ctx.beginPath();
        for (let step = 0; step <= 16; step++) {
          const t = step / 16;
          const y = -r * 1.05 + t * r * 2.1;
          // Curve gently around globe + wavy wiggle
          const curve = Math.sin(t * Math.PI) * sx * r * 0.36;
          const wave = Math.sin(t * Math.PI * 5 + sx * 4) * r * 0.045;
          const x = sx * r * 0.85 + curve + wave;
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Golden festive inner highlight ring
      ctx.strokeStyle = 'rgba(255, 245, 168, 0.35)';
      ctx.lineWidth = r * 0.04;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();

      drawGloss(ctx, r, 0.45);
      break;
    }
  }

  // Crisp subtle outer stroke so touching same-color fruits stay legible
  ctx.strokeStyle = FRUITS[level].outline;
  ctx.lineWidth = Math.max(1.5, Math.min(3, r * 0.055));
  ctx.beginPath();
  ctx.arc(0, 0, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Returns a cached high-DPI offscreen canvas for the given fruit level.
 */
function getFruitSprite(level, dpr = window.devicePixelRatio || 1) {
  const safeDpr = Math.min(Math.max(dpr, 1), 2.5);
  const key = `${level}@${safeDpr.toFixed(2)}`;
  if (spriteCache.has(key)) {
    return spriteCache.get(key);
  }

  const fruit = FRUITS[level];
  const r = fruit.radius;
  const pad = 4;
  const logicalSize = (r + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalSize * safeDpr);
  canvas.height = Math.ceil(logicalSize * safeDpr);

  const ctx = canvas.getContext('2d');
  ctx.scale(safeDpr, safeDpr);
  ctx.translate(logicalSize / 2, logicalSize / 2);
  drawFruitArtwork(ctx, level, r);

  const entry = { canvas, logicalSize, radius: r };
  spriteCache.set(key, entry);
  return entry;
}

/**
 * Draw a cute kawaii face onto the fruit at local (0, 0) with radius r.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} level
 * @param {number} r
 * @param {'normal'|'happy'|'blink'|'surprised'|'panic'} mood
 */
function drawFruitFace(ctx, level, r, mood = 'normal') {
  const eyeX = r * 0.25;
  const eyeY = -r * 0.03;
  const eyeR = Math.max(1.6, r * 0.072);
  const darkColor = level === 0 || level === 10 ? '#24142E' : '#3A2116';

  ctx.save();

  // Soft rosy cheeks
  const cheekAlpha = level === 1 || level === 5 || level === 9 ? 0.28 : 0.42;
  ctx.fillStyle = `rgba(255, 118, 145, ${cheekAlpha})`;
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.48, eyeY + r * 0.14, r * 0.11, r * 0.065, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.48, eyeY + r * 0.14, r * 0.11, r * 0.065, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = darkColor;
  ctx.fillStyle = darkColor;
  ctx.lineWidth = Math.max(1.4, r * 0.048);
  ctx.lineCap = 'round';

  if (mood === 'blink') {
    // Peaceful closed curved eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, eyeR * 1.05, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (mood === 'happy') {
    // Joyful '^ ^' eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY + eyeR * 0.4, eyeR * 1.15, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    }
  } else if (mood === 'panic') {
    // Worried '> <' eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * (eyeX - eyeR), eyeY - eyeR * 0.7);
      ctx.lineTo(dir * (eyeX + eyeR * 0.6), eyeY);
      ctx.lineTo(dir * (eyeX - eyeR), eyeY + eyeR * 0.7);
      ctx.stroke();
    }
    // Tiny sweat drop
    ctx.fillStyle = '#73D2FF';
    ctx.beginPath();
    ctx.arc(eyeX * 1.65, eyeY - r * 0.24, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic bright sparkling eyes
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // White eye sparkle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dir * eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = darkColor;
    }
  }

  // Mouth
  const mouthY = eyeY + r * 0.13;
  if (mood === 'surprised') {
    ctx.beginPath();
    ctx.arc(0, mouthY + r * 0.03, Math.max(1.5, r * 0.065), 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'panic') {
    ctx.beginPath();
    ctx.arc(0, mouthY + r * 0.1, r * 0.085, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
  } else if (mood === 'happy') {
    // Open cute smile
    ctx.fillStyle = '#D9435A';
    ctx.beginPath();
    ctx.arc(0, mouthY - r * 0.01, r * 0.12, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Cute cat-like 'w' or gentle smile depending on fruit
    if (level >= 6) {
      ctx.beginPath();
      ctx.arc(-r * 0.055, mouthY, r * 0.055, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(r * 0.055, mouthY, r * 0.055, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, mouthY - r * 0.02, r * 0.085, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw a standalone thumbnail of a fruit centered inside a target canvas element.
 */
function renderFruitThumbnail(canvas, level, showFace = true) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const cssW = rect.width || canvas.width || 48;
  const cssH = rect.height || canvas.height || 48;

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const sprite = getFruitSprite(level, dpr);
  const targetDiameter = Math.min(cssW, cssH) * 0.86;
  const scale = targetDiameter / (sprite.radius * 2);

  ctx.save();
  ctx.translate(cssW / 2, cssH / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(
    sprite.canvas,
    -sprite.logicalSize / 2,
    -sprite.logicalSize / 2,
    sprite.logicalSize,
    sprite.logicalSize
  );
  if (showFace) {
    drawFruitFace(ctx, level, sprite.radius, 'normal');
  }
  ctx.restore();
}

global.Suika = Object.assign(global.Suika || {}, {
  FRUITS,
  MAX_LEVEL,
  MAX_SPAWN_LEVEL,
  getFruitSprite,
  drawFruitFace,
  renderFruitThumbnail,
});
})(window);
