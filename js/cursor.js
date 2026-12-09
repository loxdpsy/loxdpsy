(function initPr46LiveCursor() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const root = document.documentElement;

  function ensureNodes() {
    let wrap = document.getElementById('gi-page-cursor');
    if (!wrap && document.body) {
      wrap = document.createElement('div');
      wrap.id = 'gi-page-cursor';
      wrap.className = 'gi-ptr';
      wrap.setAttribute('data-cpage', root.getAttribute('data-page') || 'genshin');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.innerHTML = '<div class="gi-ptr__ring" id="gi-ptr-ring"></div><div class="gi-ptr__core" id="gi-ptr-core"></div><div class="gi-ptr__burst" id="gi-ptr-burst"></div>';
      document.body.appendChild(wrap);
    }
    const dialog = document.getElementById('discord-activity-dialog');
    if (wrap && root.classList.contains('discord-activity-open') && dialog && !dialog.contains(wrap)) {
      dialog.appendChild(wrap);
    }
    return {
      wrap,
      core: document.getElementById('gi-ptr-core'),
      ring: document.getElementById('gi-ptr-ring'),
      burst: document.getElementById('gi-ptr-burst')
    };
  }

  const nodes = ensureNodes();
  if (!nodes.wrap || !nodes.core || !nodes.ring) return;
  const { wrap, core, ring, burst } = nodes;

  const SVGS = {
    genshin: {
      def: '<svg viewBox="0 0 32 32"><path d="M3 2L12.5 27.5L16.2 16.8L26.8 13Z" fill="#f5d276" stroke="#10182b" stroke-width="2" stroke-linejoin="round"/><path d="M24 3L25.6 7L29.5 8.5L25.6 10L24 14L22.4 10L18.5 8.5L22.4 7Z" fill="#fff7db" stroke="#10182b" stroke-width="1.1"/></svg>',
      defLight: '<svg viewBox="0 0 32 32"><path d="M3 2L12.5 27.5L16.2 16.8L26.8 13Z" fill="#9c711c" stroke="#fffaf0" stroke-width="2" stroke-linejoin="round"/><path d="M24 3L25.6 7L29.5 8.5L25.6 10L24 14L22.4 10L18.5 8.5L22.4 7Z" fill="#d4a63a" stroke="#fffaf0" stroke-width="1.1"/></svg>',
      ptr: '<svg viewBox="0 0 32 32"><path d="M16 2L19.8 12.2L30 16L19.8 19.8L16 30L12.2 19.8L2 16L12.2 12.2Z" fill="#f5d276" stroke="#10182b" stroke-width="1.8"/><circle cx="16" cy="16" r="3" fill="#fffdf2"/></svg>'
    },
    skirk: {
      def: '<svg viewBox="0 0 32 32"><path d="M2.5 2L12 28L16 16.5L27 12.5Z" fill="#7dd3fc" stroke="#090d1e" stroke-width="2" stroke-linejoin="round"/><path d="M2.5 2L16 16.5L12 28Z" fill="#a78bfa" opacity=".55"/><path d="M24 4L27.2 9L24 14L20.8 9Z" fill="#e0f2fe" stroke="#090d1e" stroke-width="1.2"/></svg>',
      defLight: '<svg viewBox="0 0 32 32"><path d="M2.5 2L12 28L16 16.5L27 12.5Z" fill="#0369a1" stroke="#f0f9ff" stroke-width="2" stroke-linejoin="round"/><path d="M24 4L27.2 9L24 14L20.8 9Z" fill="#7c3aed" stroke="#f0f9ff" stroke-width="1.2"/></svg>',
      ptr: '<svg viewBox="0 0 32 32"><polygon points="16,2 29,16 16,30 3,16" fill="rgba(125,211,252,.24)" stroke="#7dd3fc" stroke-width="2"/><polygon points="16,7 24,16 16,25 8,16" fill="#090d1e" stroke="#a78bfa" stroke-width="1.6"/><circle cx="16" cy="16" r="2.6" fill="#e0f2fe"/></svg>'
    },
    asta: {
      def: '<svg viewBox="0 0 32 32"><path d="M2.5 2.5L11.5 5.6L23.5 17.6L17.6 23.5L5.6 11.5Z" fill="#0b0b10" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/><path d="M6 6L19 19" stroke="#f8fafc" stroke-width="1.2" opacity=".85"/><path d="M14.5 25L25 14.5L27.2 16.7L16.7 27.2Z" fill="#ef4444" stroke="#0b0b10" stroke-width="1.1"/><path d="M22.2 22.2L28.5 28.5" stroke="#0b0b10" stroke-width="3.6" stroke-linecap="round"/><path d="M22.2 22.2L28.5 28.5" stroke="#ef4444" stroke-width="1.4" stroke-linecap="round"/></svg>',
      defLight: '<svg viewBox="0 0 32 32"><path d="M2.5 2.5L11.5 5.6L23.5 17.6L17.6 23.5L5.6 11.5Z" fill="#0b0b10" stroke="#dc2626" stroke-width="2.1" stroke-linejoin="round"/><path d="M6 6L19 19" stroke="#ffffff" stroke-width="1.2"/><path d="M14.5 25L25 14.5L27.2 16.7L16.7 27.2Z" fill="#dc2626" stroke="#ffffff" stroke-width="1.1"/><path d="M22.2 22.2L28.5 28.5" stroke="#0b0b10" stroke-width="3.4" stroke-linecap="round"/></svg>',
      ptr: '<svg viewBox="0 0 32 32"><path d="M4 4L28 28M28 4L4 28" stroke="#09090d" stroke-width="5.2" stroke-linecap="round"/><path d="M4 4L28 28M28 4L4 28" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="16" r="4.2" fill="#09090d" stroke="#ffffff" stroke-width="1.6"/></svg>'
    },
    dontoliver: {
      def: '<svg viewBox="0 0 32 32"><path d="M3 2L12.5 27.5L16 17L26.5 13.5Z" fill="#111214" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/><path d="M3 2L10.2 11.2L14 8Z" fill="#fbde6d"/><circle cx="24" cy="24" r="6" fill="#0c1f8f" stroke="#ffffff" stroke-width="1.5"/><polygon fill="#ffffff" transform="translate(20.6,20.4) scale(0.0079)" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>',
      defLight: '<svg viewBox="0 0 32 32"><path d="M3 2L12.5 27.5L16 17L26.5 13.5Z" fill="#f3f4f6" stroke="#090b0f" stroke-width="2" stroke-linejoin="round"/><path d="M3 2L10.2 11.2L14 8Z" fill="#fbde6d"/><circle cx="24" cy="24" r="6" fill="#2563eb" stroke="#090b0f" stroke-width="1.5"/><polygon fill="#ffffff" transform="translate(20.6,20.4) scale(0.0079)" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>',
      ptr: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="10.5" fill="none" stroke="#111214" stroke-width="4.2"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="#ffffff" stroke-width="1.3"/><path d="M23.8 8.8A10.5 10.5 0 0 1 23.8 23.2" fill="none" stroke="#fbde6d" stroke-width="4.2" stroke-linecap="round"/><path d="M16 1.5V6M16 26V30.5M1.5 16H6M26 16H30.5" stroke="#111214" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.8" fill="#0c1f8f" stroke="#ffffff" stroke-width="1.2"/></svg>'
    },
    etherealmber: {
      def: '<svg viewBox="0 0 32 32"><path d="M3 2L13 27.5L16.5 17L27 13.5Z" fill="#f59e0b" stroke="#09090b" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="4" width="7" height="7" transform="rotate(45 23.5 7.5)" fill="#ffffff" stroke="#09090b" stroke-width="1.3"/></svg>',
      defLight: '<svg viewBox="0 0 32 32"><path d="M3 2L13 27.5L16.5 17L27 13.5Z" fill="#b45309" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="4" width="7" height="7" transform="rotate(45 23.5 7.5)" fill="#f59e0b" stroke="#ffffff" stroke-width="1.3"/></svg>',
      ptr: '<svg viewBox="0 0 32 32"><rect x="7" y="7" width="18" height="18" transform="rotate(45 16 16)" fill="#09090b" stroke="#f59e0b" stroke-width="2.2"/><circle cx="16" cy="16" r="3" fill="#ffffff"/></svg>'
    }
  };

  const HOVER_SEL = 'a, button, [role="button"], [role="tab"], [role="menuitem"], label, select, summary, input[type="checkbox"], input[type="radio"], input[type="range"], input[type="submit"], input[type="button"], .dt-ed-card, .dt-swatch, .dt-track, .dt-vid-card, .dt-era-tab, .bc-vo-item, .gi-pcard, .enka-slot, .ak-card, [tabindex]:not(#gi-advbook-outer)';
  const SUPPRESS_SEL = 'iframe, input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="password"], input[type="number"], textarea, [contenteditable="true"]';
  const TAB_PAGE_MAP = {
    'ptab-genshin': 'genshin',
    'ptab-skirk': 'skirk',
    'ptab-asta': 'asta',
    'ptab-dontoliver': 'dontoliver',
    'ptab-etherealmber': 'etherealmber'
  };

  let curKey = '', curHover = false, previewPage = null, isLive = false, lastTouchTs = 0;
  let tx = -120, ty = -120, rx = -120, ry = -120, ringRaf = 0;

  function getActivePage() {
    const p = previewPage || root.getAttribute('data-page') || 'genshin';
    return SVGS[p] ? p : 'genshin';
  }
  function renderGlyph(morph) {
    const p = getActivePage();
    const isDawn = root.getAttribute('data-theme') === 'dawn';
    const key = p + ':' + (curHover ? 'ptr' : (isDawn ? 'dl' : 'd'));
    if (key === curKey) return;
    curKey = key;
    wrap.setAttribute('data-cpage', p);
    wrap.classList.toggle('is-hover', curHover);
    const pack = SVGS[p];
    core.innerHTML = curHover ? pack.ptr : (isDawn ? pack.defLight : pack.def);
    if (morph) {
      wrap.classList.remove('is-morph');
      void wrap.offsetWidth;
      wrap.classList.add('is-morph');
    }
  }
  function tickRing() {
    ringRaf = 0;
    if (!isLive) return;
    rx += (tx - rx) * 0.28;
    ry += (ty - ry) * 0.28;
    ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
    if (Math.abs(tx - rx) > 0.35 || Math.abs(ty - ry) > 0.35) {
      if (typeof requestAnimationFrame === 'function') ringRaf = requestAnimationFrame(tickRing);
    }
  }
  function handleMove(x, y, target) {
    if (Date.now() - lastTouchTs < 800) return;
    if (!isLive) {
      isLive = true;
      rx = x; ry = y;
      root.classList.add('gi-ptr-live');
      renderGlyph(false);
    }
    wrap.classList.add('is-visible');
    tx = x; ty = y;
    core.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (!ringRaf && typeof requestAnimationFrame === 'function') ringRaf = requestAnimationFrame(tickRing);
    const sup = Boolean(target && target.closest && target.closest(SUPPRESS_SEL));
    wrap.classList.toggle('is-suppressed', sup);
    if (sup) return;
    const tab = target && target.closest ? target.closest('#ptab-genshin, #ptab-skirk, #ptab-asta, #ptab-dontoliver, #ptab-etherealmber') : null;
    const nextPreview = tab ? TAB_PAGE_MAP[tab.id] : null;
    const prevChanged = nextPreview !== previewPage;
    previewPage = nextPreview;
    curHover = Boolean(target && target.closest && target.closest(HOVER_SEL));
    renderGlyph(prevChanged);
  }
  function deactivate() {
    isLive = false;
    previewPage = null;
    root.classList.remove('gi-ptr-live');
    wrap.classList.remove('is-visible', 'is-down', 'is-suppressed');
    if (ringRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(ringRaf); ringRaf = 0; }
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') {
      lastTouchTs = Date.now();
      if (isLive) deactivate();
      return;
    }
    handleMove(e.clientX, e.clientY, e.target);
  }, { passive: true, capture: true });

  // Fallback for browsers emitting mousemove without pointermove
  document.addEventListener('mousemove', (e) => {
    if (typeof e.clientX === 'number') handleMove(e.clientX, e.clientY, e.target);
  }, { passive: true, capture: true });

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') { lastTouchTs = Date.now(); return; }
    if (!isLive) handleMove(e.clientX, e.clientY, e.target);
    wrap.classList.add('is-down');
    if (burst && !wrap.classList.contains('is-suppressed')) {
      burst.style.setProperty('--bx', e.clientX + 'px');
      burst.style.setProperty('--by', e.clientY + 'px');
      burst.classList.remove('is-pop');
      void burst.offsetWidth;
      burst.classList.add('is-pop');
    }
  }, { passive: true, capture: true });

  document.addEventListener('pointerup', () => { wrap.classList.remove('is-down'); }, { passive: true, capture: true });
  document.addEventListener('mouseleave', () => { wrap.classList.remove('is-visible'); }, { passive: true });
  document.addEventListener('mouseenter', () => { if (isLive) wrap.classList.add('is-visible'); }, { passive: true });
  window.addEventListener('blur', () => { wrap.classList.remove('is-visible', 'is-down'); }, { passive: true });
  document.addEventListener('touchstart', () => { lastTouchTs = Date.now(); deactivate(); }, { passive: true });

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      previewPage = null;
      renderGlyph(true);
    }).observe(root, { attributes: true, attributeFilter: ['data-page', 'data-theme'] });
  }
  window.__giCursorApi = { renderGlyph, getActivePage, pages: Object.keys(SVGS), mounted: true };
  renderGlyph(false);
})();
