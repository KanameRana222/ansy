/* ============================================================
   router.js — 无刷新页面路由与浏览器历史管理
   页面：home / story / cp / game / monopoly
   ============================================================ */
(function () {
  'use strict';

  const { register, bus, utils } = window.Ansy;
  const PAGE_IDS = ['home', 'story', 'cp', 'game', 'monopoly'];

  register('router', {
    init() {
      this.pages = {};
      PAGE_IDS.forEach((id) => {
        const el = document.getElementById('page-' + id);
        if (el) this.pages[id] = el;
      });
      this.current = null;
      this.scrollBehavior = utils.prefersReducedMotion() ? 'auto' : 'smooth';

      this.onDocumentClick = this.onDocumentClick.bind(this);
      this.onDocumentKeydown = this.onDocumentKeydown.bind(this);
      this.onLocationChange = this.onLocationChange.bind(this);

      document.addEventListener('click', this.onDocumentClick);
      document.addEventListener('keydown', this.onDocumentKeydown);
      window.addEventListener('popstate', this.onLocationChange);
      window.addEventListener('hashchange', this.onLocationChange);

      // 支持直接通过 #story 等链接进入二级页面；无 hash 时回到首页
      this.navigate(this.resolvePage(), { history: 'replace', scroll: false });
    },

    resolvePage() {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (PAGE_IDS.indexOf(hash) !== -1) return hash;
      const state = window.history.state;
      if (state && PAGE_IDS.indexOf(state.page) !== -1) return state.page;
      return 'home';
    },

    urlFor(pageId) {
      const base = window.location.pathname + window.location.search;
      return pageId === 'home' ? base : '#' + pageId;
    },

    navigate(pageId, options) {
      const opts = Object.assign({ history: 'push', scroll: true }, options || {});
      if (PAGE_IDS.indexOf(pageId) === -1) pageId = 'home';
      if (!this.pages[pageId]) return;

      const previous = this.current;
      const changed = previous !== pageId;
      if (!changed && opts.history !== 'replace') {
        if (opts.scroll) this.scrollToTop();
        return;
      }

      PAGE_IDS.forEach((id) => {
        const el = this.pages[id];
        if (el) el.classList.toggle('active', id === pageId);
      });
      this.current = pageId;

      const url = this.urlFor(pageId);
      if (opts.history === 'push') {
        window.history.pushState({ page: pageId }, '', url);
      } else if (opts.history === 'replace') {
        window.history.replaceState({ page: pageId }, '', url);
      }

      if (opts.scroll) this.scrollToTop();
      if (changed) {
        bus.emit('page:change', { pageId, previous, initial: previous === null });
      }
    },

    scrollToTop() {
      window.scrollTo({ top: 0, behavior: this.scrollBehavior });
    },

    onDocumentClick(event) {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const pageTrigger = target.closest('[data-page]');
      if (pageTrigger) {
        event.preventDefault();
        this.navigate(pageTrigger.dataset.page);
        return;
      }
      const backTrigger = target.closest('[data-back]');
      if (backTrigger) {
        event.preventDefault();
        this.navigate('home');
      }
    },

    onDocumentKeydown(event) {
      if (event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;

      // 让 role=button 的导航卡片支持 Enter / 空格
      const navCard = target ? target.closest('[data-page][role="button"]') : null;
      if (navCard && (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar')) {
        event.preventDefault();
        this.navigate(navCard.dataset.page);
        return;
      }

      // 保留原版的 Esc 返回首页快捷操作
      if (event.key === 'Escape' && this.current && this.current !== 'home') {
        const overlay = document.getElementById('entryOverlay');
        if (overlay && !overlay.classList.contains('hidden')) return;
        this.navigate('home');
      }
    },

    onLocationChange() {
      const pageId = this.resolvePage();
      if (pageId !== this.current) {
        this.navigate(pageId, { history: 'none', scroll: true });
      }
    },
  });
})();
