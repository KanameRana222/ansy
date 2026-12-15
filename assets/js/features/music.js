/* ============================================================
   music.js — 全局音乐播放器（音频按需创建，入口确认后自动播放）
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;
  const MUSIC_SRC = './assets/audio/music.mp3';

  register('music', {
    init() {
      const toggleBtn = document.getElementById('music-toggle');
      const iconSpan = document.getElementById('music-icon');
      const overlay = document.getElementById('entryOverlay');
      if (!toggleBtn || !iconSpan) return;

      let audio = null;
      let isPlaying = false;
      let playAttempted = false;

      /** 首次需要播放时才创建 Audio，避免首屏加载 3 MB 的音频文件。 */
      function getAudio() {
        if (!audio) {
          audio = new Audio();
          audio.loop = true;
          audio.volume = 0.6;
          audio.preload = 'auto';
          audio.src = MUSIC_SRC;
        }
        return audio;
      }

      function isOverlayVisible() {
        return !!overlay && !overlay.classList.contains('hidden');
      }

      function playAudio() {
        const el = getAudio();
        const result = el.play();
        if (result && typeof result.then === 'function') {
          return result.then(function () {
            isPlaying = true;
            render(true);
          });
        }
        isPlaying = true;
        render(true);
        return Promise.resolve();
      }

      function render(playing) {
        iconSpan.textContent = playing ? '☊' : '☌';
        toggleBtn.classList.toggle('playing', playing);
        toggleBtn.setAttribute('aria-pressed', String(playing));
        toggleBtn.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
      }

      function tryAutoPlay() {
        if (playAttempted || isOverlayVisible()) return;
        playAttempted = true;
        playAudio().catch(function (err) {
          console.warn('自动播放被阻止：', err);
        });
      }

      function toggleMusic() {
        if (isOverlayVisible()) return;
        if (isPlaying) {
          if (audio) audio.pause();
          isPlaying = false;
          render(false);
          return;
        }
        playAudio().catch(function (err) {
          console.warn('音乐播放失败：', err);
        });
      }

      // 入口确认与支持按钮的点击处于同一次用户手势内，可满足自动播放策略
      bus.on('entry:confirmed', tryAutoPlay);
      toggleBtn.addEventListener('click', toggleMusic);
      toggleBtn.addEventListener('touchstart', function (event) {
        event.preventDefault();
        toggleMusic();
      }, { passive: false });

      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && isPlaying && audio) {
          audio.play().catch(function () {});
        }
      });

      /** 入口弹窗显示期间锁定音乐按钮（与原版一致：半透明且不可点击）。 */
      function updateButtonState() {
        const locked = isOverlayVisible();
        toggleBtn.classList.toggle('is-locked', locked);
        toggleBtn.setAttribute('aria-disabled', String(locked));
      }

      if (overlay) {
        const observer = new MutationObserver(updateButtonState);
        observer.observe(overlay, { attributes: true, attributeFilter: ['class'] });
      }
      updateButtonState();
    },
  });
})();
