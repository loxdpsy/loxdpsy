/* Site-wide navigation dock and shared controls; zero dependencies. */
(function initSiteDock() {
  'use strict';
  if (typeof document === 'undefined') return;

  const dock = document.getElementById('site-dock');
  if (!dock) return;
  const panel = document.getElementById('site-dock-more-panel');
  const root = document.documentElement;
  const byId = (id) => document.getElementById(id);

  function closePanel(returnFocus) {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    root.classList.remove('site-dock-menu-open');
    dock.querySelectorAll('[data-dock-action="more"]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
    if (returnFocus) {
      const more = dock.querySelector('[data-dock-action="more"]');
      if (more) more.focus();
    }
  }

  function togglePanel(button) {
    if (!panel) return;
    const open = panel.hidden;
    panel.hidden = !open;
    root.classList.toggle('site-dock-menu-open', open);
    if (button) button.setAttribute('aria-expanded', String(open));
    if (open && root.getAttribute('data-page') === 'dontoliver') {
      const pageMenu = byId('dt-menu-pop');
      const pageMenuButton = byId('dt-dock-menu');
      if (pageMenu) pageMenu.hidden = true;
      if (pageMenuButton) pageMenuButton.setAttribute('aria-expanded', 'false');
    }
  }

  function syncControls() {
    const soundToggle = byId('sfx-toggle-btn');
    const dawn = root.getAttribute('data-theme') === 'dawn';
    const soundOn = soundToggle ? soundToggle.getAttribute('aria-pressed') === 'true' : true;
    dock.querySelectorAll('[data-dock-action="theme"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(dawn));
      button.title = dawn ? 'Switch to the dark theme' : 'Switch to the light theme';
      button.setAttribute('aria-label', dawn ? 'Switch to the dark theme' : 'Switch to the light theme');
    });
    dock.querySelectorAll('[data-dock-action="sound"]').forEach((button) => {
      button.setAttribute('aria-pressed', String(soundOn));
      button.title = soundOn ? 'Mute sound effects' : 'Enable sound effects';
      button.setAttribute('aria-label', soundOn ? 'Mute sound effects' : 'Enable sound effects');
    });
    const themeToggleLabel = dock.querySelector('.site-dock__tool-label');
    if (themeToggleLabel) themeToggleLabel.textContent = dawn ? 'Light' : 'Theme';
    const selectedTab = dock.querySelector('[data-page-tab][aria-selected="true"]');
    const pageName = selectedTab ? selectedTab.getAttribute('aria-label') : '';
    dock.setAttribute('aria-label', pageName ? 'Global navigation and quick controls · ' + pageName : 'Global page navigation and quick controls');
  }

  dock.addEventListener('click', (event) => {
    const target = event.target && event.target.closest ? event.target.closest('[data-dock-action]') : null;
    if (target) {
      const action = target.getAttribute('data-dock-action');
      if (action === 'more') {
        togglePanel(target);
        return;
      }
      if (action === 'theme') {
        const source = byId('theme-toggle-btn');
        if (source) source.click();
        return;
      }
      if (action === 'sound') {
        const source = byId('sfx-toggle-btn');
        if (source) source.click();
        return;
      }
      if (action === 'top') {
        closePanel(false);
        try { window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
        catch { window.scrollTo(0, 0); }
        return;
      }
    }

    const linkOrControl = event.target && event.target.closest
      ? event.target.closest('a, [data-page-tab], [data-open-legal], [data-open-kbd]')
      : null;
    if (linkOrControl) closePanel(false);
  });

  document.addEventListener('click', (event) => {
    if (!dock.contains(event.target)) closePanel(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel && !panel.hidden) closePanel(true);
  });

  if (typeof MutationObserver === 'function') {
    const observer = new MutationObserver(syncControls);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-page'] });
    const themeToggle = byId('theme-toggle-btn');
    const soundToggle = byId('sfx-toggle-btn');
    if (themeToggle) observer.observe(themeToggle, { attributes: true, attributeFilter: ['aria-pressed'] });
    if (soundToggle) observer.observe(soundToggle, { attributes: true, attributeFilter: ['aria-pressed'] });
    const tabs = document.querySelectorAll('[data-page-tab]');
    tabs.forEach((tab) => observer.observe(tab, { attributes: true, attributeFilter: ['aria-selected'] }));
  }

  syncControls();
})();
