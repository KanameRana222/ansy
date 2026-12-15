/* ============================================================
   sakura.js — 樱花飘落背景（预渲染花瓣贴图 + 60fps 节流 + 离屏暂停）
   ============================================================ */
(function () {
  'use strict';

  const { register, utils } = window.Ansy;
  const FRAME_INTERVAL = 1000 / 60;
  const CONFIG = {
    count: 30,
    mobileCount: 18,
    minSize: 8,
    maxSize: 20,
    speedX: -1.0,
    speedY: 2.0,
    speedXSpread: 0.25,
    speedYSpread: 0.3,
    swayAmplitude: 1.0,
    swayFrequency: 0.020,
    rotSpeedBase: 0.016,
    colors: [
      { r: 255, g: 210, b: 215, a: 0.85 },
      { r: 255, g: 195, b: 200, a: 0.80 },
      { r: 250, g: 180, b: 190, a: 0.75 },
      { r: 245, g: 165, b: 175, a: 0.70 },
      { r: 235, g: 150, b: 165, a: 0.65 },
    ],
  };

  // 预渲染贴图：以 3 倍精度绘制一次花瓣，之后每帧只做 drawImage。
  // baseX/baseY 是花瓣旋转支点（原版在 (0,0) 即花瓣根部旋转），保持同样的飘动姿态。
  const SPRITE = { width: 96, height: 108, scale: 3, baseX: 48, baseY: 96 };

  const rand = function (min, max) { return min + Math.random() * (max - min); };

  function paintPetal(context, color) {
    const r = color.r;
    const g = color.g;
    const b = color.b;
    const a = color.a;

    context.beginPath();
    context.moveTo(0, 0);
    context.bezierCurveTo(8, -6, 12, -18, 6, -26);
    context.lineTo(3.5, -22);
    context.lineTo(0, -28);
    context.lineTo(-3.5, -22);
    context.bezierCurveTo(-12, -18, -8, -6, 0, 0);
    context.closePath();

    const grad = context.createLinearGradient(0, 0, 0, -28);
    grad.addColorStop(0, 'rgba(' + (r - 20) + ', ' + (g - 20) + ', ' + (b - 20) + ', ' + (a * 0.95) + ')');
    grad.addColorStop(0.4, 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')');
    grad.addColorStop(0.8, 'rgba(' + (r + 25) + ', ' + (g + 25) + ', ' + (b + 25) + ', ' + (a * 0.90) + ')');
    grad.addColorStop(1, 'rgba(' + (r + 35) + ', ' + (g + 35) + ', ' + (b + 35) + ', ' + (a * 0.60) + ')');
    context.fillStyle = grad;
    context.fill();

    context.strokeStyle = 'rgba(' + (r - 30) + ', ' + (g - 30) + ', ' + (b - 30) + ', 0.10)';
    context.lineWidth = 0.6;
    context.stroke();

    context.beginPath();
    context.moveTo(0, -2);
    context.quadraticCurveTo(0.5, -14, 0, -24);
    context.strokeStyle = 'rgba(' + (r - 35) + ', ' + (g - 35) + ', ' + (b - 35) + ', 0.15)';
    context.lineWidth = 0.8;
    context.stroke();
  }

  function createSprite(color) {
    const sprite = document.createElement('canvas');
    sprite.width = SPRITE.width;
    sprite.height = SPRITE.height;
    const spriteCtx = sprite.getContext('2d');
    if (!spriteCtx) return null;
    spriteCtx.translate(SPRITE.baseX, SPRITE.baseY);
    spriteCtx.scale(SPRITE.scale, SPRITE.scale);
    paintPetal(spriteCtx, color);
    return sprite;
  }

  register('sakura', {
    init() {
      if (utils.prefersReducedMotion()) return;
      const container = document.getElementById('sakura-container');
      if (!container) return;

      const canvas = document.createElement('canvas');
      canvas.className = 'sakura-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sprites = CONFIG.colors.map(createSprite);
      if (sprites.some(function (sprite) { return !sprite; })) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let width = 0;
      let height = 0;
      let petals = [];
      let running = false;
      let rafId = null;
      let lastTime = 0;

      function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function createPetal() {
        return {
          x: rand(width * 0.5, width + 30),
          y: rand(-height * 0.2, height * 0.3),
          size: rand(CONFIG.minSize, CONFIG.maxSize),
          colorIndex: Math.floor(Math.random() * CONFIG.colors.length),
          vx: CONFIG.speedX + rand(-CONFIG.speedXSpread, CONFIG.speedXSpread),
          vy: CONFIG.speedY + rand(-CONFIG.speedYSpread, CONFIG.speedYSpread),
          rotation: rand(0, Math.PI * 2),
          rotSpeed: rand(-CONFIG.rotSpeedBase, CONFIG.rotSpeedBase),
          phase: rand(0, Math.PI * 2),
        };
      }

      function initPetals() {
        const count = window.innerWidth < 640 ? CONFIG.mobileCount : CONFIG.count;
        petals = [];
        for (let i = 0; i < count; i++) petals.push(createPetal());
      }

      function updatePetal(petal) {
        const sway = Math.sin(petal.phase) * CONFIG.swayAmplitude;
        petal.x += petal.vx + sway;
        petal.y += petal.vy;
        petal.rotation += petal.rotSpeed;
        petal.phase += CONFIG.swayFrequency;

        if (petal.y > height + 50 || petal.x < -60) {
          petal.x = rand(width * 0.5, width + 50);
          petal.y = rand(-height * 0.3, -20);
          petal.vx = CONFIG.speedX + rand(-CONFIG.speedXSpread, CONFIG.speedXSpread);
          petal.vy = CONFIG.speedY + rand(-CONFIG.speedYSpread, CONFIG.speedYSpread);
          petal.rotation = rand(0, Math.PI * 2);
          petal.phase = rand(0, Math.PI * 2);
          petal.size = rand(CONFIG.minSize, CONFIG.maxSize);
          petal.colorIndex = Math.floor(Math.random() * CONFIG.colors.length);
        }
      }

      function drawPetal(petal) {
        const sprite = sprites[petal.colorIndex];
        // 原版：scale = size / 24；贴图已按 SPRITE.scale 预渲染，因此再除以 SPRITE.scale。
        const k = (petal.size / 24) / SPRITE.scale;
        ctx.save();
        ctx.translate(petal.x, petal.y);
        ctx.rotate(petal.rotation);
        ctx.drawImage(
          sprite,
          -SPRITE.baseX * k,
          -SPRITE.baseY * k,
          SPRITE.width * k,
          SPRITE.height * k
        );
        ctx.restore();
      }

      function animate(now) {
        if (!running) return;
        rafId = requestAnimationFrame(animate);
        // 高刷新率屏幕上限制为约 60fps，保持与原版一致的速度并降低 CPU 占用
        if (now - lastTime < FRAME_INTERVAL - 1) return;
        lastTime = now;
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < petals.length; i++) {
          updatePetal(petals[i]);
          drawPetal(petals[i]);
        }
      }

      function start() {
        if (running || document.hidden) return;
        running = true;
        lastTime = 0;
        rafId = requestAnimationFrame(animate);
      }

      function stop() {
        running = false;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      const onResize = utils.debounce(function () {
        resize();
        initPetals();
      }, 150);

      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop();
        else start();
      });

      resize();
      initPetals();
      start();
    },
  });
})();
