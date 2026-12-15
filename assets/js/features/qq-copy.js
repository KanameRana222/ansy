/* ============================================================
   qq-copy.js — 点击 QQ 图标复制联系方式并显示 Toast 提示
   ============================================================ */
(function () {
  'use strict';

  const { register } = window.Ansy;
  const QQ_NUMBER = '2489617989';

  register('qqCopy', {
    init() {
      const qqLink = document.getElementById('qq-link');
      if (!qqLink) return;

      let toastTimer = null;
      let toastRemoveTimer = null;

      function showCopyToast(message) {
        const old = document.querySelector('.copy-toast');
        if (old) old.remove();

        const wrap = document.createElement('div');
        wrap.className = 'copy-toast';
        wrap.setAttribute('role', 'status');
        wrap.setAttribute('aria-live', 'polite');

        const inner = document.createElement('div');
        inner.className = 'toast-inner';
        inner.textContent = message;
        wrap.appendChild(inner);
        document.body.appendChild(wrap);

        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          wrap.classList.add('hide');
          if (toastRemoveTimer) clearTimeout(toastRemoveTimer);
          toastRemoveTimer = setTimeout(function () { wrap.remove(); }, 500);
        }, 2500);
      }

      function fallbackCopy(text) {
        const input = document.createElement('input');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        input.style.pointerEvents = 'none';
        document.body.appendChild(input);
        input.select();
        try {
          document.execCommand('copy');
          showCopyToast('✅ QQ号已复制，去添加好友吧~');
        } catch (err) {
          showCopyToast('💡 请手动复制: ' + text);
        }
        document.body.removeChild(input);
      }

      qqLink.addEventListener('click', function (event) {
        event.preventDefault();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(QQ_NUMBER).then(function () {
            showCopyToast('✅ QQ号已复制，去添加好友吧~');
          }).catch(function () {
            fallbackCopy(QQ_NUMBER);
          });
        } else {
          fallbackCopy(QQ_NUMBER);
        }
      });
    },
  });
})();
