/* ============================================================
   birthday.js — 爱音 / 素世生日倒计时（按东京时间计算）
   ============================================================ */
(function () {
  'use strict';

  const { register, bus } = window.Ansy;
  const TIME_ZONE = 'Asia/Tokyo';
  const BIRTHDAYS = [
    {
      key: 'anon',
      name: '千早爱音',
      month: 9,
      day: 8,
      color: '#FF8899',
      avatar: './assets/images/anon-common.webp',
      avatarBirthday: './assets/images/anon-birthday.webp',
    },
    {
      key: 'soyo',
      name: '长崎素世',
      month: 5,
      day: 27,
      color: '#FFDD88',
      avatar: './assets/images/soyo-common.webp',
      avatarBirthday: './assets/images/soyo-birthday.webp',
    },
  ];

  register('birthday', {
    init() {
      const textEl = document.getElementById('birthday-text');
      const avatarEl = document.getElementById('avatar');
      if (!textEl || !avatarEl) return;

      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });

      let timer = null;
      let isHome = false;

      function getTokyoParts(now) {
        const parts = {};
        formatter.formatToParts(now).forEach(function (part) {
          if (part.type !== 'literal') parts[part.type] = part.value;
        });
        return {
          year: Number(parts.year),
          month: Number(parts.month),
          day: Number(parts.day),
          hour: Number(parts.hour) % 24,
          minute: Number(parts.minute),
          second: Number(parts.second),
        };
      }

      /** 选出距当前最近的下一个生日；当天则返回 isToday = true。 */
      function findNearest(now) {
        const t = getTokyoParts(now);
        const localMs = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second) + now.getMilliseconds();
        const candidates = BIRTHDAYS.map(function (character) {
          const isToday = character.month === t.month && character.day === t.day;
          let year = t.year;
          if (!isToday) {
            const passed = character.month < t.month
              || (character.month === t.month && character.day < t.day);
            if (passed) year += 1;
          }
          const diff = isToday ? 0 : Date.UTC(year, character.month - 1, character.day) - localMs;
          return Object.assign({}, character, { isToday: isToday, diff: diff });
        });
        candidates.sort(function (a, b) { return a.diff - b.diff; });
        return candidates[0];
      }

      function formatText(character) {
        if (character.isToday) return '🎉 ' + character.name + ' 生日快乐！';
        const totalSeconds = Math.max(0, Math.floor(character.diff / 1000));
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return character.name + ' 生日倒计时：' + days + '天 ' + hours + '时 ' + minutes + '分 ' + seconds + '秒';
      }

      function update(now) {
        const character = findNearest(now);
        const text = formatText(character);
        if (textEl.textContent !== text) textEl.textContent = text;

        if (textEl.style.color !== character.color) {
          textEl.style.color = character.color;
          textEl.style.textShadow = '0 0 20px ' + character.color + '44';
        }

        const src = character.isToday ? character.avatarBirthday : character.avatar;
        if (avatarEl.getAttribute('src') !== src) {
          avatarEl.src = src;
          avatarEl.alt = character.name;
        }
      }

      function stop() {
        if (timer !== null) {
          clearInterval(timer);
          timer = null;
        }
      }

      function start() {
        stop();
        if (!isHome || document.hidden) return;
        update(new Date());
        timer = setInterval(function () { update(new Date()); }, 1000);
      }

      bus.on('page:change', function (detail) {
        isHome = detail.pageId === 'home';
        if (isHome) start();
        else stop();
      });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop();
        else if (isHome) start();
      });
    },
  });
})();
