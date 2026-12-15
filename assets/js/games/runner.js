/* ============================================================
   runner.js — 爱素快跑：Canvas 跑酷小游戏
   资源在首次进入游戏页时加载；离页与隐藏标签页时暂停循环。
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;
  const HIGH_SCORE_KEY = 'aisuRunnerHigh';
  const OBSTACLE_NAMES = ['rana', 'rikki', 'tomorin'];
  const OBSTACLE_CN = { rana: '乐奈', rikki: '立希', tomorin: '灯' };
  const OBSTACLE_COLORS = { rana: '#77DD77', rikki: '#7777AA', tomorin: '#77BBDD' };
  const IMAGE_SOURCES = {
    player: './assets/images/runner-player.webp',
    rana: './assets/images/runner-obstacle-rana.webp',
    rikki: './assets/images/runner-obstacle-rikki.webp',
    tomorin: './assets/images/runner-obstacle-tomorin.webp',
    bg: './assets/images/runner-background.webp',
  };

  function readHighScore() {
    try {
      return parseInt(sessionStorage.getItem(HIGH_SCORE_KEY), 10) || 0;
    } catch (err) {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      sessionStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch (err) {
      // 隐私模式等场景下忽略存储失败，保持游戏可玩
    }
  }

  function isInteractiveTarget(target) {
    if (!(target instanceof Element)) return false;
    return !!target.closest('button, a, input, select, textarea, [contenteditable], [role="button"]');
  }

  register('runnerGame', {
    init() {
      const canvas = document.getElementById('gameCanvas');
      const scoreSpan = document.getElementById('game2-score');
      const highSpan = document.getElementById('game2-high');
      const restartBtn = document.getElementById('game2-restart');
      if (!canvas || !scoreSpan || !highSpan || !restartBtn) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        console.warn('⚠️ 当前浏览器不支持 Canvas，爱素快跑无法运行');
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const SCALE = Math.min(dpr, 2);
      const BASE_W = 560;
      const BASE_H = 260;
      const W = Math.round(BASE_W * SCALE);
      const H = Math.round(BASE_H * SCALE);
      canvas.width = W;
      canvas.height = H;
      const S = SCALE;

      const SIZE = {
        player: { drawW: Math.round(68 * S), drawH: Math.round(104 * S) },
        obstacle: { drawW: Math.round(60 * S), drawH: Math.round(92 * S) },
      };
      const HITBOX = {
        player: {
          w: Math.round(40 * S), h: Math.round(76 * S),
          offsetX: Math.round(14 * S), offsetY: Math.round(20 * S),
        },
        obstacle: {
          w: Math.round(40 * S), h: Math.round(68 * S),
          offsetX: Math.round(10 * S), offsetY: Math.round(16 * S),
        },
      };
      const groundY = Math.round(245 * S);
      const GROUND_OFFSET = Math.round(10 * S);
      const STEP_MS = 1000 / 60;

      // ===== 图片资源（首次进入游戏页时懒加载） =====
      const sprites = {};
      let backgroundImage = null;
      let assetsPromise = null;

      function loadImage(src) {
        return new Promise(function (resolve) {
          const img = new Image();
          img.decoding = 'async';
          img.onload = function () { resolve(img); };
          img.onerror = function () { resolve(null); };
          img.src = src;
        });
      }

      function scaleImage(img, targetW, targetH) {
        if (!img) return null;
        const c = document.createElement('canvas');
        c.width = targetW;
        c.height = targetH;
        const cctx = c.getContext('2d');
        if (!cctx) return null;
        cctx.imageSmoothingEnabled = true;
        cctx.imageSmoothingQuality = 'high';
        cctx.drawImage(img, 0, 0, targetW, targetH);
        return c;
      }

      function ensureAssets() {
        if (assetsPromise) return assetsPromise;
        assetsPromise = Promise.all([
          loadImage(IMAGE_SOURCES.player),
          loadImage(IMAGE_SOURCES.rana),
          loadImage(IMAGE_SOURCES.rikki),
          loadImage(IMAGE_SOURCES.tomorin),
          loadImage(IMAGE_SOURCES.bg),
        ]).then(function (results) {
          const playerImg = results[0];
          const ranaImg = results[1];
          const rikkiImg = results[2];
          const tomorinImg = results[3];
          const bgImg = results[4];
          sprites.player = scaleImage(playerImg, SIZE.player.drawW, SIZE.player.drawH);
          sprites.rana = scaleImage(ranaImg, SIZE.obstacle.drawW, SIZE.obstacle.drawH);
          sprites.rikki = scaleImage(rikkiImg, SIZE.obstacle.drawW, SIZE.obstacle.drawH);
          sprites.tomorin = scaleImage(tomorinImg, SIZE.obstacle.drawW, SIZE.obstacle.drawH);
          backgroundImage = bgImg;
        });
        return assetsPromise;
      }

      // ===== 游戏状态 =====
      let highScore = readHighScore();
      highSpan.textContent = String(highScore);
      let score = 0;
      let speed = 4 * S;
      let frame = 0;
      let obstacles = [];
      let gameRunning = false;
      let gameOver = false;
      let active = false;
      let loopRunning = false;
      let rafId = null;
      let lastTime = 0;
      let accumulator = 0;
      let spawnTimer = null;

      const player = {
        x: Math.round(60 * S),
        y: 0,
        w: SIZE.player.drawW,
        h: SIZE.player.drawH,
        vy: 0,
        gravity: 0.45 * S,
        jumpPower: -12 * S,
        grounded: false,
      };

      function getPlayerGroundY() {
        return groundY - player.h + GROUND_OFFSET;
      }

      function clearSpawnTimer() {
        if (spawnTimer) {
          clearTimeout(spawnTimer);
          spawnTimer = null;
        }
      }

      function getPlayerHitbox() {
        return {
          x: player.x + HITBOX.player.offsetX,
          y: player.y + HITBOX.player.offsetY,
          w: HITBOX.player.w,
          h: HITBOX.player.h,
        };
      }

      function getObstacleHitbox(obs) {
        return {
          x: obs.x + HITBOX.obstacle.offsetX,
          y: obs.y + HITBOX.obstacle.offsetY,
          w: HITBOX.obstacle.w,
          h: HITBOX.obstacle.h,
        };
      }

      function drawPlayer(px, py) {
        const sprite = sprites.player;
        if (sprite) {
          ctx.drawImage(sprite, px, py);
        } else {
          ctx.fillStyle = '#FF8899';
          ctx.fillRect(px, py, SIZE.player.drawW, SIZE.player.drawH);
          ctx.fillStyle = '#fff';
          ctx.font = Math.round(14 * S) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('爱素', px + SIZE.player.drawW / 2, py + SIZE.player.drawH / 2 + Math.round(5 * S));
        }
      }

      function drawObstacle(obs) {
        const sprite = sprites[obs.key];
        if (sprite) {
          ctx.drawImage(sprite, obs.x, obs.y);
        } else {
          ctx.fillStyle = obs.color;
          ctx.fillRect(obs.x, obs.y, SIZE.obstacle.drawW, SIZE.obstacle.drawH);
          ctx.fillStyle = '#fff';
          ctx.font = Math.round(14 * S) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(obs.name, obs.x + SIZE.obstacle.drawW / 2, obs.y + SIZE.obstacle.drawH / 2 + Math.round(5 * S));
        }
      }

      function spawnObstacle() {
        for (let i = 0; i < obstacles.length; i++) {
          if (obstacles[i].x > W - Math.round(150 * S)) return false;
        }
        const key = OBSTACLE_NAMES[Math.floor(Math.random() * OBSTACLE_NAMES.length)];
        obstacles.push({
          x: W + Math.round(20 * S),
          y: groundY - SIZE.obstacle.drawH + GROUND_OFFSET,
          w: SIZE.obstacle.drawW,
          h: SIZE.obstacle.drawH,
          key: key,
          name: OBSTACLE_CN[key],
          color: OBSTACLE_COLORS[key],
        });
        return true;
      }

      function resetGame() {
        clearSpawnTimer();
        gameOver = false;
        gameRunning = true;
        score = 0;
        speed = 4 * S;
        frame = 0;
        obstacles = [];
        player.y = getPlayerGroundY();
        player.vy = 0;
        player.grounded = true;
        scoreSpan.textContent = '0';
        spawnTimer = setTimeout(function () {
          if (gameRunning) spawnObstacle();
        }, Math.round(600 / S));
      }

      function resetToReady() {
        clearSpawnTimer();
        gameOver = false;
        gameRunning = false;
        score = 0;
        speed = 4 * S;
        frame = 0;
        obstacles = [];
        player.y = getPlayerGroundY();
        player.vy = 0;
        player.grounded = true;
        scoreSpan.textContent = '0';
      }

      function jump() {
        if (!gameRunning || gameOver) {
          resetGame();
          return;
        }
        if (player.grounded) {
          player.vy = player.jumpPower;
          player.grounded = false;
        }
      }

      function checkCollision() {
        const ph = getPlayerHitbox();
        for (let i = 0; i < obstacles.length; i++) {
          const oh = getObstacleHitbox(obstacles[i]);
          if (ph.x < oh.x + oh.w && ph.x + ph.w > oh.x && ph.y < oh.y + oh.h && ph.y + ph.h > oh.y) return true;
        }
        return false;
      }

      function update() {
        if (!gameRunning || gameOver) return;
        frame += 1;
        player.vy += player.gravity;
        player.y += player.vy;
        if (player.y >= groundY - player.h) {
          player.y = getPlayerGroundY();
          player.vy = 0;
          player.grounded = true;
        } else {
          player.grounded = false;
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.x -= speed;
          if (obs.x + obs.w < -10 * S) {
            obstacles.splice(i, 1);
            score += 1;
            scoreSpan.textContent = String(score);
            speed = Math.min(4 * S + Math.floor(score / 8) * 0.5 * S, 12 * S);
          }
        }

        if (checkCollision()) {
          gameOver = true;
          gameRunning = false;
          if (score > highScore) {
            highScore = score;
            saveHighScore(highScore);
            highSpan.textContent = String(highScore);
          }
          return;
        }

        const minGap = Math.max(Math.round(55 * S), Math.round((120 - Math.floor(score / 3)) * S));
        if (frame % Math.round(minGap / S) === 0) {
          let canSpawn = true;
          for (let i = 0; i < obstacles.length; i++) {
            if (obstacles[i].x > W - Math.round(180 * S)) {
              canSpawn = false;
              break;
            }
          }
          if (canSpawn && obstacles.length < 4) spawnObstacle();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        if (backgroundImage) {
          ctx.drawImage(backgroundImage, 0, 0, W, H);
        } else {
          const grad = ctx.createLinearGradient(0, 0, 0, H);
          grad.addColorStop(0, '#1a1a2e');
          grad.addColorStop(0.7, '#16213e');
          grad.addColorStop(1, '#0f3460');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.fillStyle = 'rgba(45,45,68,0.6)';
        for (let i = 0; i < W; i += Math.round(40 * S)) {
          const offset = (frame * speed * 0.5) % Math.round(80 * S);
          ctx.fillRect(i - offset, groundY + Math.round(4 * S), Math.round(20 * S), Math.round(2 * S));
        }
        for (let i = 0; i < obstacles.length; i++) drawObstacle(obstacles[i]);
        drawPlayer(player.x, player.y);

        if (gameOver) {
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#FF8899';
          ctx.font = 'bold ' + Math.round(28 * S) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💥 撞到队友了！', W / 2, H / 2 - Math.round(10 * S));
          ctx.fillStyle = '#FFDD88';
          ctx.font = Math.round(16 * S) + 'px sans-serif';
          ctx.fillText('点击"重新开始"再来一次', W / 2, H / 2 + Math.round(34 * S));
        } else if (!gameRunning && !gameOver) {
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#FFB391';
          ctx.font = 'bold ' + Math.round(20 * S) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🎸 空格/点击跳跃 开始！', W / 2, H / 2 + Math.round(8 * S));
        }
      }

      function gameLoop(now) {
        if (!loopRunning) return;
        rafId = requestAnimationFrame(gameLoop);
        if (!lastTime) lastTime = now;
        let delta = now - lastTime;
        lastTime = now;
        if (delta > 100) delta = 100;
        accumulator += delta;
        let steps = 0;
        while (accumulator >= STEP_MS && steps < 3) {
          update();
          accumulator -= STEP_MS;
          steps += 1;
        }
        if (steps === 3) accumulator = 0;
        draw();
      }

      function startLoop() {
        if (loopRunning || !active || document.hidden) return;
        loopRunning = true;
        lastTime = 0;
        accumulator = 0;
        rafId = requestAnimationFrame(gameLoop);
      }

      function stopLoop() {
        loopRunning = false;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      // ===== 输入 =====
      function handleJump(event) {
        if (event) event.preventDefault();
        jump();
      }

      canvas.addEventListener('click', handleJump);
      canvas.addEventListener('touchstart', handleJump, { passive: false });
      restartBtn.addEventListener('click', resetGame);
      restartBtn.addEventListener('touchstart', function (event) {
        event.preventDefault();
        resetGame();
      }, { passive: false });

      document.addEventListener('keydown', function (event) {
        if (!active || event.defaultPrevented) return;
        if (event.code !== 'Space' && event.key !== ' ' && event.key !== 'Spacebar') return;
        if (event.repeat || isInteractiveTarget(event.target)) return;
        event.preventDefault();
        jump();
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stopLoop();
        else if (active) startLoop();
      });

      bus.on('page:change', function (detail) {
        active = detail.pageId === 'game';
        if (active) {
          ensureAssets();
          resetToReady();
          startLoop();
        } else {
          stopLoop();
          clearSpawnTimer();
        }
      });
    },
  });
})();
