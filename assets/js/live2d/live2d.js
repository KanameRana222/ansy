/* ============================================================
   live2d.js — 爱音 / 素世 Live2D 角色
   - 依赖库与模型都按需加载（首屏渲染后再在浏览器空闲时启动）
   - 两个角色共用一套角色控制器，避免重复逻辑
   - 离开首页时仅暂停渲染循环，返回首页无需重新下载与初始化
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;
  const VENDOR = {
    pixi: './assets/vendor/pixi.min.js',
    cubismCore: './assets/vendor/live2dcubismcore.min.js',
    display: './assets/vendor/pixi-live2d-display-cubism4.min.js',
  };

  const CHARACTERS = [
    {
      key: 'anon',
      name: '爱音',
      side: 'left',
      containerId: 'l2d-container-anon',
      loadingId: 'l2d-loading-anon',
      bubbleId: 'thoughtBubble-anon',
      bubbleTextId: 'bubbleText-anon',
      modelPath: './live2d/anon/model3.json',
      expressionName: 'exp_smile01',
      tapMotionIndex: 0, // 模型仅保留 mtn_wink01_C（原索引 63）
      thoughts: [
        '素世世今天有在想我吗？',
        '素世世今天又对我笑了。',
        '素世世傲娇的样子很可爱~',
        '想和素世世住在一起~',
        '一被素世世夸就会很有干劲！',
        '又想看素世世吃醋的样子了，但好像每次都是我反过来被她看穿。',
        '想和soyorin组一辈子乐队！',
      ],
    },
    {
      key: 'soyo',
      name: '素世',
      side: 'right',
      containerId: 'l2d-container-soyo',
      loadingId: 'l2d-loading-soyo',
      bubbleId: 'thoughtBubble-soyo',
      bubbleTextId: 'bubbleText-soyo',
      modelPath: './live2d/soyo/model3.json',
      expressionName: 'exp_smile01',
      tapMotionIndex: 0, // 模型仅保留 mtn_smile02_L（原索引 52）
      thoughts: [
        '爱音又跑来找我了呢。',
        '真是拿她没办法...',
        '爱音今天练习很认真呢。',
        '偶尔这样也不错。',
        '她说想住在一起……真是的，这种话别让我独自在家时反复想啊。',
        '有时候希望她能稍微安静一点，但如果她真的安静了，我又会觉得少了什么。',
        '感冒了就说，别硬撑着来排练，我会……大家都会担心。',
      ],
    },
  ];

  const BUBBLE_DISPLAY_MS = 3000;
  const BUBBLE_FADE_MS = 600;
  const TAP_COOLDOWN_MS = 500;

  let librariesPromise = null;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.addEventListener('load', function () { resolve(); }, { once: true });
      script.addEventListener('error', function () {
        script.remove();
        reject(new Error('无法加载脚本：' + src));
      }, { once: true });
      document.head.appendChild(script);
    });
  }

  /** 按 PixiJS → Cubism Core → pixi-live2d-display 的顺序按需加载依赖。 */
  function loadLibraries() {
    if (librariesPromise) return librariesPromise;
    librariesPromise = (async function () {
      if (typeof window.PIXI === 'undefined') {
        await loadScript(VENDOR.pixi);
      }
      if (typeof window.Live2DCubismCore === 'undefined') {
        await loadScript(VENDOR.cubismCore);
      }
      if (typeof window.PIXI === 'undefined' || typeof window.PIXI.live2d === 'undefined') {
        await loadScript(VENDOR.display);
      }
      if (typeof window.PIXI === 'undefined' || typeof window.PIXI.live2d === 'undefined') {
        throw new Error('PIXI 或 Live2D 库未加载');
      }
    })().catch(function (err) {
      // 允许用户下次返回首页时重试
      librariesPromise = null;
      throw err;
    });
    return librariesPromise;
  }

  function isNoMouseL2DMode() {
    return window.matchMedia('(hover: none), (pointer: coarse), (max-width: 640px)').matches;
  }

  function setEyeTarget(model, x, y) {
    if (!model || !model.internalModel) return;
    try {
      const core = model.internalModel.coreModel;
      core.setParameterValueById('ParamEyeBallX', x);
      core.setParameterValueById('ParamEyeBallY', y);
      core.setParameterValueById('ParamAngleX', x * 20);
      core.setParameterValueById('ParamAngleY', y * 20);
      core.setParameterValueById('ParamBodyAngleX', x * 8);
    } catch (err) {
      // 参数缺失时忽略，不影响渲染
    }
  }

  const characters = [];

  /** 触屏 / 小屏设备：让两位角色互相注视。 */
  function applyNoMouseMutualGaze() {
    if (!isNoMouseL2DMode()) return;
    characters.forEach(function (character) {
      if (!character.ready || !character.model) return;
      const x = character.config.key === 'anon' ? 0.45 : -0.45;
      setEyeTarget(character.model, x, 0.02);
    });
  }

  class Live2DCharacter {
    constructor(config) {
      this.config = config;
      this.container = document.getElementById(config.containerId);
      this.loadingEl = document.getElementById(config.loadingId);
      this.bubbleEl = document.getElementById(config.bubbleId);
      this.bubbleTextEl = document.getElementById(config.bubbleTextId);
      this.app = null;
      this.model = null;
      this.ready = false;
      this.loadingPromise = null;
      this.shouldRun = false;
      this.resizeObserver = null;
      this.tapBusy = false;
      this.tapTimer = null;
      this.bubbleTimer = null;
      this.bubbleFadeTimer = null;
      this.boundResize = this.resize.bind(this);
      this.boundPointerMove = this.onPointerMove.bind(this);
      this.boundPointerLeave = this.onPointerLeave.bind(this);
    }

    resetLoadingTip() {
      if (!this.loadingEl) return;
      this.loadingEl.textContent = '✦ 加载中 ✦';
      this.loadingEl.style.color = '';
      this.loadingEl.style.animation = '';
      this.loadingEl.classList.remove('hidden');
    }

    handleLoadError(err) {
      console.error('❌ ' + this.config.name + ' Live2D 加载失败:', err);
      if (this.loadingEl) {
        this.loadingEl.textContent = '⚠️ 加载失败';
        this.loadingEl.style.color = '#ff6b6b';
        this.loadingEl.style.animation = 'none';
        this.loadingEl.classList.remove('hidden');
      }
      this.cleanupFailedSetup();
    }

    cleanupFailedSetup() {
      this.ready = false;
      this.model = null;
      if (this.app) {
        try {
          if (this.app.view && this.app.view.parentNode) this.app.view.parentNode.removeChild(this.app.view);
        } catch (err) { /* 忽略 */ }
        try { this.app.destroy(true); } catch (err) { /* 忽略 */ }
        this.app = null;
      }
      if (this.resizeObserver) {
        try { this.resizeObserver.disconnect(); } catch (err) { /* 忽略 */ }
        this.resizeObserver = null;
      }
      window.removeEventListener('resize', this.boundResize);
    }

    waitForContainer() {
      const self = this;
      let rect = this.container.getBoundingClientRect();
      let retries = 0;
      return new Promise(function (resolve) {
        function check() {
          if ((rect.width > 0 && rect.height > 0) || retries >= 20) {
            resolve(rect);
            return;
          }
          retries += 1;
          setTimeout(function () {
            rect = self.container.getBoundingClientRect();
            check();
          }, 100);
        }
        check();
      });
    }

    load() {
      if (this.ready) return Promise.resolve(this);
      if (this.loadingPromise) return this.loadingPromise;
      this.resetLoadingTip();
      const self = this;
      this.loadingPromise = this.setup()
        .then(function () {
          self.loadingPromise = null;
          return self;
        })
        .catch(function (err) {
          self.loadingPromise = null;
          self.handleLoadError(err);
          throw err;
        });
      return this.loadingPromise;
    }

    async setup() {
      if (!this.container) throw new Error('找不到 Live2D 容器');
      await loadLibraries();

      const rect = await this.waitForContainer();
      const initialW = rect.width || 180;
      const initialH = rect.height || 260;

      if (typeof window.PIXI === 'undefined' || typeof window.PIXI.live2d === 'undefined') {
        throw new Error('PIXI 或 Live2D 库未加载');
      }

      this.app = new window.PIXI.Application({
        width: initialW,
        height: initialH,
        backgroundColor: 0x000000,
        backgroundAlpha: 0,
        transparent: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        antialias: true,
        autoStart: false,
      });
      this.container.prepend(this.app.view);

      const model = await window.PIXI.live2d.Live2DModel.from(this.config.modelPath, {
        autoUpdate: true,
        autoInteract: true,
      });

      this.model = model;
      model.anchor.set(0.5, 0.5);
      this.app.stage.addChild(model);

      // 两个 PIXI 应用各有一个 WebGL 上下文。沿用原项目做法：每帧把 glContextID
      // 重置为 -1，强制模型重新绑定纹理/缓冲区；否则第二个模型会报 WebGL 无效操作并出现空白。
      const self = this;
      this.app.ticker.add(function () {
        if (self.model) self.model.glContextID = -1;
      });

      this.layout(initialW, initialH);
      this.bindResizeHandlers();
      this.bindCanvasInteractions();
      this.bindTapInteractions();

      this.ready = true;
      if (this.loadingEl) this.loadingEl.classList.add('hidden');

      applyNoMouseMutualGaze();
      this.setShouldRun(this.shouldRun);
    }

    layout(width, height) {
      if (!this.app || !this.model) return;
      const origW = this.model.internalModel.originalWidth;
      const origH = this.model.internalModel.originalHeight;
      if (!origW || !origH) return;
      this.app.renderer.resize(width, height);
      const newScale = Math.min(width / origW, height / origH) * 1.5;
      this.model.scale.set(newScale, newScale);
      this.model.position.set(width / 2, height / 2 + 20);
    }

    resize() {
      if (!this.app || !this.model) return;
      if (this.app.stage.children.indexOf(this.model) === -1) return;
      const rect = this.container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.layout(rect.width, rect.height);
    }

    bindResizeHandlers() {
      if (typeof ResizeObserver === 'function' && !this.resizeObserver) {
        this.resizeObserver = new ResizeObserver(this.boundResize);
        this.resizeObserver.observe(this.container);
      }
      window.addEventListener('resize', this.boundResize);
    }

    bindCanvasInteractions() {
      const view = this.app.view;
      view.addEventListener('mousemove', this.boundPointerMove);
      view.addEventListener('mouseleave', this.boundPointerLeave);
    }

    onPointerMove(event) {
      if (isNoMouseL2DMode() || !this.model) return;
      const rect = this.app.view.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      setEyeTarget(this.model, (x - 0.5) * 2, (y - 0.5) * -2);
    }

    onPointerLeave() {
      if (isNoMouseL2DMode()) {
        applyNoMouseMutualGaze();
        return;
      }
      if (this.model) setEyeTarget(this.model, 0, 0);
    }

    bindTapInteractions() {
      const self = this;

      function pointerTap(clientX, clientY) {
        if (self.loadingEl && !self.loadingEl.classList.contains('hidden')) return;
        const rect = self.container.getBoundingClientRect();
        const cx = clientX - rect.left;
        const cy = clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2 + 10;
        const hitRadius = Math.min(rect.width, rect.height) * 0.45;
        const dx = cx - centerX;
        const dy = cy - centerY;
        if (Math.sqrt(dx * dx + dy * dy) > hitRadius) return;
        self.handleTap();
      }

      this.container.addEventListener('click', function (event) {
        pointerTap(event.clientX, event.clientY);
      });
      this.container.addEventListener('touchstart', function (event) {
        event.preventDefault();
        const touch = event.touches[0];
        if (touch) pointerTap(touch.clientX, touch.clientY);
      }, { passive: false });
      this.container.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        self.handleTap();
      });
    }

    handleTap() {
      if (!this.ready || !this.model || this.tapBusy) return;
      const self = this;
      this.tapBusy = true;
      try {
        const thoughts = this.config.thoughts;
        const thought = thoughts[Math.floor(Math.random() * thoughts.length)];
        this.showThought(thought);
        try { this.model.expression(this.config.expressionName); } catch (err) { /* 忽略 */ }
        try { this.model.motion('Motion', this.config.tapMotionIndex, 2); } catch (err) { /* 忽略 */ }
      } catch (err) {
        console.warn('Live2D 交互出错:', err);
      } finally {
        if (this.tapTimer) clearTimeout(this.tapTimer);
        this.tapTimer = setTimeout(function () {
          self.tapTimer = null;
          self.tapBusy = false;
        }, TAP_COOLDOWN_MS);
      }
    }

    showThought(text) {
      if (window.innerWidth < 640) return;
      if (!this.bubbleEl || !this.bubbleTextEl) return;

      if (this.bubbleTimer) { clearTimeout(this.bubbleTimer); this.bubbleTimer = null; }
      if (this.bubbleFadeTimer) { clearTimeout(this.bubbleFadeTimer); this.bubbleFadeTimer = null; }
      this.bubbleEl.classList.remove('fade-out');
      this.bubbleTextEl.textContent = text;

      const rect = this.bubbleEl.parentElement.getBoundingClientRect();
      const bubbleWidth = 130;
      this.bubbleEl.style.maxWidth = bubbleWidth + 'px';
      this.bubbleEl.style.width = bubbleWidth + 'px';
      if (this.config.side === 'right') {
        this.bubbleEl.style.right = '-50px';
        this.bubbleEl.style.left = 'auto';
      } else {
        this.bubbleEl.style.left = '-50px';
        this.bubbleEl.style.right = 'auto';
      }
      this.bubbleEl.style.top = (rect.height * 0.08) + 'px';
      this.bubbleEl.classList.add('show');

      const self = this;
      this.bubbleTimer = setTimeout(function () {
        self.bubbleTimer = null;
        self.bubbleEl.classList.add('fade-out');
        self.bubbleFadeTimer = setTimeout(function () {
          self.bubbleFadeTimer = null;
          self.bubbleEl.classList.remove('show', 'fade-out');
        }, BUBBLE_FADE_MS);
      }, BUBBLE_DISPLAY_MS);
    }

    hideBubble() {
      if (this.bubbleTimer) { clearTimeout(this.bubbleTimer); this.bubbleTimer = null; }
      if (this.bubbleFadeTimer) { clearTimeout(this.bubbleFadeTimer); this.bubbleFadeTimer = null; }
      if (this.bubbleEl) this.bubbleEl.classList.remove('show', 'fade-out');
    }

    startTicker() {
      if (!this.app) return;
      try {
        if (typeof this.app.start === 'function') this.app.start();
        else this.app.ticker.start();
      } catch (err) {
        console.warn(this.config.name + ' Live2D 启动出错:', err);
      }
    }

    stopTicker() {
      if (!this.app) return;
      try {
        if (typeof this.app.stop === 'function') this.app.stop();
        else this.app.ticker.stop();
      } catch (err) { /* 忽略 */ }
    }

    /** 首页激活 / 离开时由管理器调用；离开时暂停渲染并清理气泡与点击冷却。 */
    setShouldRun(shouldRun) {
      this.shouldRun = !!shouldRun;
      if (!this.ready) return;
      if (this.shouldRun) {
        this.startTicker();
      } else {
        this.stopTicker();
        this.hideBubble();
        if (this.tapTimer) { clearTimeout(this.tapTimer); this.tapTimer = null; }
        this.tapBusy = false;
      }
    }
  }

  let isHomePage = false;
  let hasActivated = false;

  function requestWhenIdle(callback) {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(function () { callback(); }, { timeout: 1200 });
    } else {
      window.setTimeout(callback, 300);
    }
  }

  function loadCharacter(character) {
    character.load().catch(function () {
      // 错误提示已在角色控制器内处理，这里吞掉以避免未处理的 Promise 拒绝
    });
  }

  register('live2d', {
    init() {
      CHARACTERS.forEach(function (config) {
        const character = new Live2DCharacter(config);
        if (!character.container) {
          console.warn('找不到 Live2D 容器：' + config.containerId);
          return;
        }
        characters.push(character);
      });

      window.addEventListener('resize', applyNoMouseMutualGaze);
      window.addEventListener('orientationchange', applyNoMouseMutualGaze);

      bus.on('page:change', function (detail) {
        if (detail.pageId !== 'home') {
          isHomePage = false;
          characters.forEach(function (character) { character.setShouldRun(false); });
          return;
        }

        isHomePage = true;
        characters.forEach(function (character) { character.setShouldRun(true); });

        if (!hasActivated) {
          hasActivated = true;
          // 首次回到首页：延后到浏览器空闲时再加载约 10 MB 的 Live2D 资源
          requestWhenIdle(function () {
            if (!isHomePage) return;
            characters.forEach(loadCharacter);
          });
          return;
        }

        // 之后每次回到首页：仅补加载尚未完成的角色，已加载的角色由 setShouldRun 直接恢复
        characters.forEach(function (character) {
          if (!character.ready && !character.loadingPromise) loadCharacter(character);
        });
      });
    },
  });
})();
