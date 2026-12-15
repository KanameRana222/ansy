/* ============================================================
   app.js — 命名空间、模块注册、事件总线与通用工具
   ============================================================ */
(function () {
  'use strict';

  // 过滤本地预览与 Live2D SDK 的启动日志，保持控制台整洁（沿用原版行为）
  (function filterSdkLogs() {
    const originalLog = console.log;
    const originalInfo = console.info;
    const blockedPatterns = [
      'live2d cubism core version',
      'live2d cubism sdk core version',
      'live reload enabled',
      'cubismframework.startup() is complete',
      'cubismframework.initialize() is complete',
      'pixijs',
    ];
    function shouldBlock(args) {
      const message = Array.prototype.map.call(args, String).join(' ').toLowerCase();
      return blockedPatterns.some(function (pattern) { return message.indexOf(pattern) !== -1; });
    }
    console.log = function () {
      if (!shouldBlock(arguments)) originalLog.apply(console, arguments);
    };
    console.info = function () {
      if (!shouldBlock(arguments)) originalInfo.apply(console, arguments);
    };
  })();

  const Ansy = (window.Ansy = window.Ansy || {});
  const registry = [];
  const listeners = new Map();

  /** 注册模块：模块对象需实现 init()。init 按注册顺序由 main.js 统一调用。 */
  Ansy.register = function (name, module) {
    if (!name || !module || typeof module.init !== 'function') {
      throw new TypeError('Ansy.register(name, module) 需要一个名称和带 init() 的模块对象');
    }
    if (registry.some((item) => item.name === name)) {
      console.warn('[Ansy] 模块重复注册，已忽略：' + name);
      return;
    }
    registry.push({ name, module });
  };

  /** 极简发布订阅，用于页面切换、入口确认等跨模块协作。 */
  Ansy.bus = {
    on(type, handler) {
      if (typeof handler !== 'function') return function () {};
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
      return function () { Ansy.bus.off(type, handler); };
    },
    off(type, handler) {
      const set = listeners.get(type);
      if (set) set.delete(handler);
    },
    emit(type, detail) {
      const set = listeners.get(type);
      if (!set) return;
      Array.from(set).forEach(function (handler) {
        try {
          handler(detail);
        } catch (err) {
          console.error('[Ansy] 事件“' + type + '”的监听器出错：', err);
        }
      });
    },
  };

  /** 依次初始化所有已注册模块；单个模块出错不会阻断其他模块。 */
  Ansy.boot = function () {
    registry.forEach(function (item) {
      try {
        item.module.init();
      } catch (err) {
        console.error('[Ansy] 模块“' + item.name + '”初始化失败：', err);
      }
    });
    document.documentElement.classList.add('is-ready');
  };

  Ansy.utils = {
    prefersReducedMotion() {
      return typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },
    debounce(fn, wait) {
      let timer = null;
      return function () {
        const args = arguments;
        clearTimeout(timer);
        timer = setTimeout(function () { fn.apply(null, args); }, wait);
      };
    },
  };
})();

(function() {
    const hintText = '这都被你发现了！';
    const hintStyle = 'color: #77DD77; font-size: 40px; font-weight: bold; text-shadow: 2px 2px 8px rgba(119, 221, 119, 0.4); padding: 8px 0;';
    const brailleArt = `
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⡤⠤⠤⠒⠉⠀⠀⠀⠀⠀⠈⠉⠑⠲⢤⡀
⠀⠀⠀⠀⠀⠀⠀⣠⠒⠁⠀⠀⠀⡠⠚⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠢⣀
⠀⠀⠀⠀⠀⡴⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠓⣄
⠀⠀⠀⢀⠊⠀⠀⠀⠀⠀⠀⢀⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢦
⠀⠀⢠⠃⠀⠀⠀⠀⠀⠀⠀⡃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡀⠀⠀⠀⠀⠀⠀⠀⠀⢫
⠀⠀⡟⠀⠀⠀⠀⠀⠀⠀⠸⡀⡀⠀⠀⣧⠀⠀⠀⠀⠀⠀⠀⠀⣧⠀⠀⠀⠆⠀⡄⠀⡆⠀⣆
⠀⢰⠀⠀⠀⠀⠀⠀⠀⠀⡇⢹⠀⠀⠀⡇⣆⠀⠀⠀⠀⢀⠀⠀⠛⢀⠀⠄⡇⠀⠘⠀⠸⠀⠸
⠀⢸⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣆⠤⢲⠺⠚⢆⣆⠀⠀⠀⣼⡸⠀⢾⡀⠜⠉⡀⠠⠃⠀⡄⠀⣇
⠀⢸⡀⠀⠀⠀⠀⠀⠀⠆⡇⠃⠀⠂⠒⠈⠀⠀⠙⠓⠀⠚⠚⠀⠠⣀⣀⣀⣀⣈⣦⡧⠀⡇⠀⠈⡄
⠀⣼⠀⠀⡀⠀⠀⡇⠀⠀⣏⣠⢤⣒⣶⠿⡿⠶⠀⠀⠀⠀⠀⠀⡟⣹⠉⢹⠉⠉⢉⠀⠀⣇⠀⢷⠈⡀
⢠⠃⠀⠇⠀⠀⠀⣇⠀⠀⢹⠉⢻⠐⡎⠀⣷⠀⠀⠀⠀⠀⠀⠀⢇⠐⠃⣸⠀⠀⣼⠀⡌⠃⠀⢸⢹⡇
⣿⠀⣼⡀⡀⠀⠀⡘⠈⠀⠘⠄⠀⢤⡀⣀⠃⠀⠀⠀⠀⠀⠀⠀⠀⠁⠈⠀⠀⠀⡇⠴⡼⠀⠀⣼⠟
⠼⠀⣿⣇⠀⠀⡜⠉⠣⠈⠀⢧⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡇⡴⠀⡄⡴⠁
⠀⠑⢼⡜⣄⠀⢆⠀⠀⠉⠳⠵⣢⣀⡀⣀⠀⠀⠀⠒⢖⠉⡴⠁⠀⠀⠀⠀⢀⡴⢩⡶⠞⠁
⠀⠀⠀⠀⠀⠛⠧⢍⣒⣲⣊⠢⡏⡇⠘⠀⠓⠤⡀⠀⠀⠀⠀⠀⢀⣠⠔⡮⠞⠊
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢵⣄⠔⠒⠒⠤⢼⠀⠀⡿⠁⡴⡤⠞⡄
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡼⠉⡦⠤⠄⠀⠀⡧⠤⣤⠼⠛⠀⠀⠘⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠇⠀⢹⠀⠀⠀⠀⢹⠀⠀⠀⠀⡮⠁⠀⢳
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢰⠀⠀⢈⠀⠀⠀⠀⠈⠀⠀⢀⠾⠒⠂⠤⡀⡀
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢇⠐⠹⠈⠄⣴⣒⠒⠉⠉⠉⠉⠉⠂⠀⢀⠤⠁
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡼⠀⠀⠈⡖⢀⠀⠙⢄⢣⠀⠀⠀⠀⠀⡼⣱⡀

    `;
    console.log(`%c${hintText}`, hintStyle);
    console.log(brailleArt);
})();
