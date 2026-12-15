/* ============================================================
   particles.js — 点击空白处绽放的双瓣粒子
   ============================================================ */
(function () {
  'use strict';

  const { register, utils } = window.Ansy;
  const SPREAD_RADIUS = 80;
  const LOCK_DELAY = 100;
  const INTERACTIVE_SELECTOR = [
    'button',
    'a',
    '[data-page]',
    '[data-back]',
    '.module-card',
    '.card',
    '.game-btn',
    '.modal-btn',
    '.back-btn',
    '.cp-card',
    '.keyword-item',
    '.relation-item',
    '[role="button"]',
    '[tabindex]:not([tabindex="-1"])',
    'input',
    'select',
    'textarea',
    'canvas',
    'iframe',
    '.modal',
    '.overlay',
  ].join(',');

  register('particles', {
    init() {
      if (utils.prefersReducedMotion()) return;

      let container = document.getElementById('particle-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'particle-container';
        container.className = 'particle-container';
        container.setAttribute('aria-hidden', 'true');
        document.body.appendChild(container);
      }

      let isProcessing = false;
      let lockTimer = null;
      let cleanupTimer = null;

      function isInteractiveElement(target) {
        if (!(target instanceof Element)) return false;
        return !!target.closest(INTERACTIVE_SELECTOR);
      }

      function createParticle(x, y, direction) {
        const particle = document.createElement('div');
        particle.className = 'particle';

        const size = 16 + Math.random() * 12;
        const angle = Math.random() * Math.PI * 2;
        const horizontalDistance = 10 + Math.random() * SPREAD_RADIUS;
        const tx = Math.cos(angle) * horizontalDistance;
        const verticalDistance = 60 + Math.random() * 100;
        const ty = direction * verticalDistance;

        particle.style.setProperty('--particle-size', size + 'px');
        particle.style.left = (x - size / 2) + 'px';
        particle.style.top = (y - size / 2) + 'px';
        particle.style.setProperty('--tx', tx + 'px');
        particle.style.setProperty('--ty', ty + 'px');
        particle.style.filter = 'drop-shadow(0 0 6px rgba(255, 136, 153, 0.8)) drop-shadow(0 0 12px rgba(255, 136, 153, 0.4))';

        const duration = 0.7 + Math.random() * 0.4;
        particle.style.animationDuration = duration + 's';
        particle.style.animationDelay = (Math.random() * 0.05) + 's';

        // 动画结束即回收节点，避免原版隐藏节点最多堆积到 300 个
        particle.addEventListener('animationend', function () { particle.remove(); }, { once: true });
        return particle;
      }

      function burstParticles(x, y) {
        if (isProcessing) return;
        isProcessing = true;

        const fragment = document.createDocumentFragment();
        fragment.appendChild(createParticle(x, y, -1));
        fragment.appendChild(createParticle(x, y, 1));
        container.appendChild(fragment);

        if (lockTimer) clearTimeout(lockTimer);
        lockTimer = setTimeout(function () { isProcessing = false; }, LOCK_DELAY);

        // 安全兜底：若动画事件未触发（如用户开启减少动效后切换系统设置），清理遗留节点
        if (cleanupTimer) clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(function () {
          const list = container.querySelectorAll('.particle');
          if (list.length > 300) {
            for (let i = 0; i < list.length - 200; i++) {
              if (list[i] && list[i].parentNode) list[i].remove();
            }
          }
        }, 3000);
      }

      function handleInteraction(event) {
        let clientX;
        let clientY;
        if (event.touches) {
          const touch = event.touches[0] || event.changedTouches[0];
          if (!touch) return;
          clientX = touch.clientX;
          clientY = touch.clientY;
        } else {
          clientX = event.clientX;
          clientY = event.clientY;
        }
        if (isInteractiveElement(event.target)) return;

        const x = Math.max(10, Math.min(clientX, window.innerWidth - 10));
        const y = Math.max(10, Math.min(clientY, window.innerHeight - 10));
        burstParticles(x, y);
      }

      document.addEventListener('click', handleInteraction);
      document.addEventListener('touchstart', handleInteraction, { passive: true });
    },
  });
})();
