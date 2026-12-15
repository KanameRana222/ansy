/* ============================================================
   typewriter.js — 首页絮语打字机循环（状态机实现，支持暂停/恢复）
   ============================================================ */
(function () {
  'use strict';

  const { register, bus, utils } = window.Ansy;
  const SENTENCES = [
    '你是我愿意停留的远方',
    '被我利用过的人，也是我唯一想留下的人',
    '你的谎言，我照单全收',
    '我们都不是完美的人，但我们刚好完整',
  ];
  const TYPE_DELAY = 55;
  const DELETE_DELAY = 35;
  const HOLD_DELAY = 2500;
  const NEXT_DELAY = 400;

  register('typewriter', {
    init() {
      const textEl = document.getElementById('typingText');
      if (!textEl) return;

      const reducedMotion = utils.prefersReducedMotion();
      const state = {
        sentenceIndex: 0,
        charIndex: 0,
        phase: 'typing', // typing | holding | deleting
        running: false,
        paused: false,
        isHome: false,
        timer: null,
      };

      function clearTimer() {
        if (state.timer !== null) {
          clearTimeout(state.timer);
          state.timer = null;
        }
      }

      function schedule(fn, delay) {
        clearTimer();
        state.timer = setTimeout(function () {
          state.timer = null;
          fn();
        }, delay);
      }

      function createCursor() {
        const cursor = document.createElement('span');
        cursor.className = 'typing-cursor';
        cursor.setAttribute('aria-hidden', 'true');
        return cursor;
      }

      function render(text, showCursor) {
        textEl.textContent = text;
        if (showCursor) textEl.appendChild(createCursor());
      }

      function holdThenDelete() {
        if (!state.running || state.paused) return;
        state.phase = 'deleting';
        tick();
      }

      function typeNextSentence() {
        if (!state.running || state.paused) return;
        state.phase = 'typing';
        tick();
      }

      function tick() {
        if (!state.running || state.paused) return;
        const current = SENTENCES[state.sentenceIndex];

        if (state.phase === 'typing') {
          state.charIndex = Math.min(state.charIndex + 1, current.length);
          render(current.slice(0, state.charIndex), true);
          if (state.charIndex >= current.length) {
            state.phase = 'holding';
            schedule(holdThenDelete, HOLD_DELAY);
          } else {
            schedule(tick, TYPE_DELAY);
          }
          return;
        }

        if (state.phase === 'deleting') {
          state.charIndex = Math.max(state.charIndex - 1, 0);
          if (state.charIndex === 0) {
            state.sentenceIndex = (state.sentenceIndex + 1) % SENTENCES.length;
            render('', false);
            state.phase = 'typing';
            schedule(typeNextSentence, NEXT_DELAY);
          } else {
            render(current.slice(0, state.charIndex), false);
            schedule(tick, DELETE_DELAY);
          }
        }
      }

      function start() {
        clearTimer();
        state.sentenceIndex = 0;
        state.charIndex = 0;
        state.phase = 'typing';
        state.running = true;
        state.paused = false;
        textEl.textContent = '';
        if (reducedMotion) {
          textEl.textContent = SENTENCES[0];
          return;
        }
        tick();
      }

      function stop() {
        clearTimer();
        state.running = false;
        state.paused = false;
        state.phase = 'typing';
        textEl.textContent = '';
      }

      function pause() {
        if (reducedMotion || !state.running || state.paused) return;
        state.paused = true;
        clearTimer();
      }

      function resume() {
        if (reducedMotion || !state.running || !state.paused) return;
        state.paused = false;
        if (state.phase === 'holding') {
          schedule(holdThenDelete, HOLD_DELAY);
        } else {
          tick();
        }
      }

      bus.on('page:change', function (detail) {
        state.isHome = detail.pageId === 'home';
        if (state.isHome) start();
        else stop();
      });

      document.addEventListener('visibilitychange', function () {
        if (reducedMotion) return;
        if (document.hidden) {
          pause();
        } else if (state.isHome) {
          resume();
        }
      });
    },
  });
})();
