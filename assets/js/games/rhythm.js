/* ============================================================
   rhythm.js — 合拍练习室：A/S 双键节奏小游戏
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;
  const DOUBLE_CLICK_WINDOW = 80;
  const COLORS = { anon: '#FF8899', soyo: '#FFDD88', accent: '#FFB391' };
  const ANON_MESSAGES = ['爱音：往前冲！别回头看！', '爱音：这和弦我记住了！', '爱音：再来一遍！', '爱音：素世你跟上！'];
  const SOYO_MESSAGES = ['素世：稳住低音...', '素世：节拍没错...', '素世：爱音你太快了...', '素世：这次配合得不错'];
  const PERFECT_MESSAGES = ['✨ Perfect 合拍！这就是爱素！', '✨ 双音共鸣！太好听了！', '✨ 这一刻，她们是同频的', '✨ 不完美，但这就是她们的节奏'];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function isEditableTarget(target) {
    if (!(target instanceof Element)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  register('rhythmGame', {
    init() {
      const btnAnon = document.getElementById('btn-anon');
      const btnSoyo = document.getElementById('btn-soyo');
      const scoreAnonEl = document.getElementById('score-anon');
      const scoreSoyoEl = document.getElementById('score-soyo');
      const gameStatus = document.getElementById('game-status');
      const resetBtn = document.getElementById('btn-reset');
      if (!btnAnon || !btnSoyo || !scoreAnonEl || !scoreSoyoEl || !gameStatus || !resetBtn) return;

      let scoreAnon = 0;
      let scoreSoyo = 0;
      let lastClickTime = 0;
      let lastClickBtn = null;
      let isActive = false;
      const flashTimers = { anon: null, soyo: null, perfect: null };

      function setStatus(text, color) {
        gameStatus.textContent = text;
        gameStatus.style.color = color;
      }

      function flash(buttons, timerKey, delay) {
        buttons.forEach(function (btn) { btn.classList.add('playing'); });
        if (flashTimers[timerKey]) clearTimeout(flashTimers[timerKey]);
        flashTimers[timerKey] = setTimeout(function () {
          buttons.forEach(function (btn) { btn.classList.remove('playing'); });
          flashTimers[timerKey] = null;
        }, delay);
      }

      function handleClick(btn, isAnon) {
        if (!isActive) return;
        const now = Date.now();
        const timeDiff = now - lastClickTime;

        // 80ms 内先后按下两个键，判定为 Perfect 合拍
        if (lastClickBtn && lastClickBtn !== btn && timeDiff < DOUBLE_CLICK_WINDOW) {
          scoreAnon += 1;
          scoreSoyo += 1;
          scoreAnonEl.textContent = String(scoreAnon);
          scoreSoyoEl.textContent = String(scoreSoyo);
          setStatus(pick(PERFECT_MESSAGES), COLORS.accent);
          flash([btnAnon, btnSoyo], 'perfect', 150);
          lastClickTime = 0;
          lastClickBtn = null;
          return;
        }

        if (isAnon) {
          scoreAnon += 1;
          scoreAnonEl.textContent = String(scoreAnon);
          setStatus(pick(ANON_MESSAGES), COLORS.anon);
          flash([btnAnon], 'anon', 150);
        } else {
          scoreSoyo += 1;
          scoreSoyoEl.textContent = String(scoreSoyo);
          setStatus(pick(SOYO_MESSAGES), COLORS.soyo);
          flash([btnSoyo], 'soyo', 150);
        }
        lastClickTime = now;
        lastClickBtn = btn;
      }

      function reset() {
        scoreAnon = 0;
        scoreSoyo = 0;
        scoreAnonEl.textContent = '0';
        scoreSoyoEl.textContent = '0';
        setStatus('🎵 练习结束！下次再来吧~', COLORS.accent);
        lastClickTime = 0;
        lastClickBtn = null;
      }

      // 鼠标点击与触屏触摸（触屏 preventDefault 可避免重复触发 click）
      btnAnon.addEventListener('click', function () { handleClick(btnAnon, true); });
      btnSoyo.addEventListener('click', function () { handleClick(btnSoyo, false); });
      btnAnon.addEventListener('touchstart', function (event) {
        event.preventDefault();
        handleClick(btnAnon, true);
      }, { passive: false });
      btnSoyo.addEventListener('touchstart', function (event) {
        event.preventDefault();
        handleClick(btnSoyo, false);
      }, { passive: false });
      resetBtn.addEventListener('click', reset);

      // 键盘操作只在游戏页生效，避免在其他页面误触计分
      document.addEventListener('keydown', function (event) {
        if (!isActive || event.defaultPrevented || event.repeat) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (isEditableTarget(event.target)) return;
        const key = event.key.toLowerCase();
        if (key === 'a') handleClick(btnAnon, true);
        else if (key === 's') handleClick(btnSoyo, false);
      });

      bus.on('page:change', function (detail) {
        isActive = detail.pageId === 'game';
      });
    },
  });
})();
