/* ============================================================
   main.js — 启动入口
   ============================================================ */
(function () {
  'use strict';

  function start() {
    if (!window.Ansy || typeof window.Ansy.boot !== 'function') {
      console.error('[Ansy] 核心脚本 core/app.js 未加载，站点无法启动');
      return;
    }
    window.Ansy.boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
