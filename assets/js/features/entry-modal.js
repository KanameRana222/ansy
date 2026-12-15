/* ============================================================
   entry-modal.js — 入口弹窗：支持关闭 / 反对会“逃跑”
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;

  register('entryModal', {
    init() {
      const overlay = document.getElementById('entryOverlay');
      const supportBtn = document.getElementById('supportBtn');
      const opposeBtn = document.getElementById('opposeBtn');
      const btnGroup = document.getElementById('entryBtns');
      if (!overlay || !supportBtn || !opposeBtn || !btnGroup) return;

      let isFleeing = false;
      let fleeTimer = null;
      let resizeTimer = null;

      function resetFleeState() {
        opposeBtn.classList.remove('flee');
        opposeBtn.style.left = '';
        opposeBtn.style.top = '';
        opposeBtn.style.transform = '';
        btnGroup.classList.remove('flee-mode');
        isFleeing = false;
      }

      /** 反对按钮在视口内随机跳到安全位置，保留原版“抓不到”的彩蛋。 */
      function fleeOpposeButton() {
        const btnWidth = opposeBtn.offsetWidth || 120;
        const btnHeight = opposeBtn.offsetHeight || 56;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const padding = 16;
        const maxLeft = vw - btnWidth - padding;
        const maxTop = vh - btnHeight - padding;
        let targetLeft = padding + Math.random() * (maxLeft - padding);
        let targetTop = padding + Math.random() * (maxTop - padding);
        targetLeft = Math.max(padding, Math.min(targetLeft, vw - btnWidth - padding));
        targetTop = Math.max(padding, Math.min(targetTop, vh - btnHeight - padding));

        if (!isFleeing) {
          const rect = opposeBtn.getBoundingClientRect();
          opposeBtn.classList.add('flee');
          btnGroup.classList.add('flee-mode');
          opposeBtn.style.left = rect.left + 'px';
          opposeBtn.style.top = rect.top + 'px';
          // 强制一次重排，让 left/top 从当前位置开始过渡
          void opposeBtn.offsetHeight;
          isFleeing = true;
        }
        opposeBtn.style.left = targetLeft + 'px';
        opposeBtn.style.top = targetTop + 'px';
        opposeBtn.style.transform = 'scale(1.06)';
        if (fleeTimer) clearTimeout(fleeTimer);
        fleeTimer = setTimeout(function () { opposeBtn.style.transform = 'scale(1)'; }, 130);
      }

      opposeBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        fleeOpposeButton();
      });

      supportBtn.addEventListener('click', function () {
        overlay.classList.add('hidden');
        overlay.setAttribute('inert', '');
        overlay.setAttribute('aria-hidden', 'true');
        if (isFleeing) resetFleeState();
        if (fleeTimer) { clearTimeout(fleeTimer); fleeTimer = null; }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // 在用户手势内同步派发，音乐模块可立即调用 audio.play()
        bus.emit('entry:confirmed');
      });

      window.addEventListener('resize', function () {
        if (!isFleeing) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          if (!isFleeing) return;
          const rect = opposeBtn.getBoundingClientRect();
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const padding = 16;
          const btnWidth = opposeBtn.offsetWidth || 120;
          const btnHeight = opposeBtn.offsetHeight || 56;
          let newLeft = rect.left;
          let newTop = rect.top;
          let adjusted = false;
          if (newLeft < padding) { newLeft = padding; adjusted = true; }
          else if (newLeft + btnWidth > vw - padding) { newLeft = vw - btnWidth - padding; adjusted = true; }
          if (newTop < padding) { newTop = padding; adjusted = true; }
          else if (newTop + btnHeight > vh - padding) { newTop = vh - btnHeight - padding; adjusted = true; }
          if (adjusted) {
            opposeBtn.style.left = newLeft + 'px';
            opposeBtn.style.top = newTop + 'px';
          }
        }, 100);
      });
    },
  });
})();
