/* ============================================================================
   js/mg-core.js — Shared Full-Page 3D Arcade Theater, Lazy Three.js Loader,
   Multi-CDN Real Artwork Helper & Cross-Page Isolation Manager (PR #56)
   ============================================================================ */
(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const SFX_KEY = 'loxdpsy_sfx_v1';
  const registry = Object.create(null);
  let activeKey = null;
  let activeCtrl = null;
  let threePromise = null;
  let sharedAudioCtx = null;

  const byId = (id) => document.getElementById(id);
  const currentPage = () => document.documentElement.getAttribute('data-page') || 'genshin';

  function isSfxOn() {
    try {
      const v = localStorage.getItem(SFX_KEY);
      return v === null ? true : v !== 'off' && v !== '0' && v !== 'false';
    } catch {
      return true;
    }
  }

  function isDesktopViewport() {
    const w = window.innerWidth || 0;
    if (w < 768) return false;
    try {
      if (w <= 1023 && window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        return false;
      }
    } catch {}
    return true;
  }

  // Lazy-import self-hosted Three.js r160 MIT ESM bundle (zero CDN / CORS failures!)
  // Note: mg-core.js runs as a classic defer script, so dynamic import() resolves relative to index.html.
  function loadThree() {
    if (threePromise) return threePromise;
    const base = './js/vendor/three/';
    threePromise = Promise.all([
      import(base + 'three.module.min.js'),
      import(base + 'GLTFLoader.js'),
      import(base + 'DRACOLoader.js'),
      import(base + 'RoomEnvironment.js')
    ]).then(([THREE, gltfMod, dracoMod, envMod]) => ({
      THREE,
      GLTFLoader: gltfMod.GLTFLoader,
      DRACOLoader: dracoMod.DRACOLoader,
      RoomEnvironment: envMod.RoomEnvironment
    })).catch((err) => {
      threePromise = null;
      throw err;
    });
    return threePromise;
  }

  // Official Genshin Impact multi-CDN URL chain (exact verified UI_* filenames!)
  function giUrls(iconName) {
    return [
      `https://enka.network/ui/${iconName}.png`,
      `https://gi.yatta.moe/assets/UI/${iconName}.png`,
      `https://static.nanoka.cc/assets/gi/${iconName}.webp`
    ];
  }

  // Embedded official transparent Paimon WebP already inside #paimon-loader-img (zero latency!)
  function getPaimonSrc() {
    const el = byId('paimon-loader-img');
    if (el && el.getAttribute('src') && el.getAttribute('src').startsWith('data:image')) {
      return el.getAttribute('src');
    }
    return 'https://enka.network/ui/UI_AvatarIcon_Paimon.png';
  }

  // Create real artwork <img> with automatic multi-URL fallback & referrerPolicy="no-referrer"
  function makeImg(urls, alt = '', cls = '') {
    const list = Array.isArray(urls) ? urls.filter(Boolean) : [urls].filter(Boolean);
    const img = document.createElement('img');
    img.alt = alt;
    if (cls) img.className = cls;
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.draggable = false;
    let idx = 0;
    img.addEventListener('error', () => {
      idx++;
      if (idx < list.length) {
        img.src = list[idx];
      }
    });
    if (list.length) img.src = list[0];
    return img;
  }

  // Wire data-mg-fallback="url1|url2" on static launcher card <img> elements
  function bindStaticFallbacks(root = document) {
    root.querySelectorAll('img[data-mg-fallback]').forEach((img) => {
      if (img.dataset.mgFbBound) return;
      img.dataset.mgFbBound = '1';
      const list = (img.getAttribute('data-mg-fallback') || '').split('|').map((s) => s.trim()).filter(Boolean);
      let idx = 0;
      img.addEventListener('error', () => {
        if (idx < list.length) img.src = list[idx++];
      });
    });
    // Populate any official Paimon data-URI slots immediately
    const pSrc = getPaimonSrc();
    root.querySelectorAll('img[data-mg-paimon-img]').forEach((img) => {
      if (!img.getAttribute('src') || img.getAttribute('src') === '') img.src = pSrc;
    });
  }

  // Safe localStorage best score helpers
  function getBest(key, fallback = 0) {
    try {
      const v = Number(localStorage.getItem(key));
      return Number.isFinite(v) && v > 0 ? v : fallback;
    } catch { return fallback; }
  }
  function setBest(key, val) {
    try {
      const prev = getBest(key, 0);
      if (val > prev) {
        localStorage.setItem(key, String(Math.round(val)));
        refreshLauncherBests();
        return Math.round(val);
      }
      return prev;
    } catch { return Math.round(val); }
  }
  function refreshLauncherBests() {
    document.querySelectorAll('[data-mg-best-key]').forEach((el) => {
      const key = el.getAttribute('data-mg-best-key');
      const fmt = el.getAttribute('data-mg-best-fmt') || 'pts';
      if (fmt === 'time') {
        try {
          const lb = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(lb) && lb.length && Number.isFinite(lb[0].ms)) {
            el.textContent = formatTime(lb[0].ms);
            return;
          }
        } catch {}
        el.textContent = '--:--.--';
      } else {
        const keys = key.split(',').map((k) => k.trim());
        const top = keys.reduce((m, k) => Math.max(m, getBest(k, 0)), 0);
        el.textContent = top > 0 ? top.toLocaleString() : '0';
      }
    });
  }

  function formatTime(ms) {
    const t = Math.max(0, Math.round(ms));
    const min = Math.floor(t / 60000);
    const sec = Math.floor((t % 60000) / 1000);
    const hun = Math.floor((t % 1000) / 10);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(hun).padStart(2, '0')}`;
  }

  // Lightweight shared Web Audio API context (for musical harp notes, hits, Porsche engine synth)
  function getAudioCtx() {
    if (!isSfxOn()) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
      return sharedAudioCtx;
    } catch { return null; }
  }

  function playTone(freq, dur = 0.16, type = 'triangle', vol = 0.08, slideTo = null) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  function playPluck(freq, vol = 0.12) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(freq, now);
      o2.frequency.setValueAtTime(freq * 2, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(freq * 6, now);
      flt.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.55);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      o1.connect(flt);
      o2.connect(g2).connect(flt);
      flt.connect(g).connect(ctx.destination);
      o1.start(now); o2.start(now);
      o1.stop(now + 0.72); o2.stop(now + 0.72);
    } catch {}
  }

  // Spawn crisp floating hit text inside viewport UI layer
  function spawnPop(layer, x, y, text, color = '#fff', size = 18) {
    if (!layer) return;
    const el = document.createElement('span');
    el.className = 'mg-pop';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.style.fontSize = `${size}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // Project a Three.js world position to 2D pixel coords + perspective scale for HTML <img> billboards
  function projectBillboard(THREE, vec, camera, w, h, baseSizePx = 110, refDist = 14) {
    const v = vec.clone();
    const dist = v.distanceTo(camera.position);
    v.project(camera);
    const visible = v.z > -1 && v.z < 1 && dist > 0.4;
    const sx = (v.x * 0.5 + 0.5) * w;
    const sy = (-v.y * 0.5 + 0.5) * h;
    const scale = Math.max(0.12, Math.min(4.2, refDist / Math.max(0.8, dist)));
    const zIndex = Math.max(1, Math.min(9000, Math.round(9000 - dist * 40)));
    return { visible, sx, sy, scale, size: baseSizePx * scale, dist, zIndex };
  }

  // Safe WebGLRenderer factory (clean graceful null if device lacks WebGL)
  function createRenderer(THREE, canvas, opts = {}) {
    try {
      const r = new THREE.WebGLRenderer({
        canvas,
        antialias: opts.antialias !== false,
        alpha: Boolean(opts.alpha),
        powerPreference: 'high-performance'
      });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.75));
      if (opts.toneMapping) {
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = opts.exposure || 1.1;
      }
      if ('outputColorSpace' in r && THREE.SRGBColorSpace) {
        r.outputColorSpace = THREE.SRGBColorSpace;
      }
      return r;
    } catch {
      return null;
    }
  }

  // ── Full-Page Theater DOM lifecycle ────────────────────────────────────────
  function ensureTheater() {
    let el = byId('mg-theater');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'mg-theater';
    el.className = 'mg-theater';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Full-Page 3D Mini-Game');
    el.hidden = true;
    el.innerHTML = `
      <div class="mg-theater__backdrop" id="mg-theater-backdrop" aria-hidden="true"></div>
      <header class="mg-theater__bar">
        <div class="mg-theater__left">
          <button class="mg-back-btn" id="mg-theater-back" type="button">
            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>
            <span id="mg-theater-back-lbl">BACK</span>
          </button>
          <div class="mg-theater__brand">
            <strong id="mg-theater-title">ARCADE</strong>
            <small id="mg-theater-sub">3D FULLSCREEN</small>
          </div>
        </div>
        <nav class="mg-theater__tabs" id="mg-theater-tabs" role="tablist" aria-label="Mini-game modes"></nav>
        <div class="mg-theater__right">
          <button class="mg-icon-btn" id="mg-theater-fs" type="button" title="Toggle Browser Fullscreen" aria-label="Toggle Browser Fullscreen">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </button>
        </div>
      </header>
      <div class="mg-theater__viewport" id="mg-theater-viewport"></div>
      <div class="mg-loader" id="mg-theater-loader" hidden>
        <div style="text-align:center">
          <div class="mg-loader__ring"></div>
          <div id="mg-theater-loader-txt">INITIALIZING 3D ENGINE...</div>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    byId('mg-theater-back').addEventListener('click', closeTheater);
    byId('mg-theater-fs').addEventListener('click', () => {
      try {
        if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } catch {}
    });
    return el;
  }

  function closeTheater() {
    const el = byId('mg-theater');
    window.__giDtRaceRunning = false;
    if (activeCtrl && typeof activeCtrl.destroy === 'function') {
      try { activeCtrl.destroy(); } catch {}
    }
    activeCtrl = null;
    activeKey = null;
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } catch {}
    document.documentElement.classList.remove('mg-theater-open');
    if (el) {
      el.classList.remove('is-open', 'is-union-mode');
      const vp = byId('mg-theater-viewport');
      const bg = byId('mg-theater-backdrop');
      const tabs = byId('mg-theater-tabs');
      setTimeout(() => {
        if (!activeKey) {
          el.hidden = true;
          el.removeAttribute('data-mg-theme');
          if (vp) vp.innerHTML = '';
          if (bg) bg.innerHTML = '';
          if (tabs) tabs.innerHTML = '';
        }
      }, 240);
    }
    refreshLauncherBests();
  }

  async function openTheater(gameKey, modeKey) {
    const def = registry[gameKey];
    if (!def) return;
    if (def.desktopOnly && !isDesktopViewport()) return;
    // Strict per-page isolation: only open from matching page (or switch silently if mismatched)
    if (def.page && currentPage() !== def.page) return;

    const el = ensureTheater();
    if (activeCtrl && typeof activeCtrl.destroy === 'function') {
      try { activeCtrl.destroy(); } catch {}
      activeCtrl = null;
    }
    activeKey = gameKey;

    el.setAttribute('data-mg-theme', def.theme || gameKey);
    el.classList.remove('is-union-mode');
    byId('mg-theater-back-lbl').textContent = def.backLabel || 'BACK';
    byId('mg-theater-title').textContent = def.title || '3D ARCADE';
    byId('mg-theater-sub').textContent = def.subtitle || 'WEBGL 3D';

    // Backdrop real artwork
    const bgHost = byId('mg-theater-backdrop');
    bgHost.innerHTML = '';
    if (def.backdrop) {
      const bImg = makeImg(def.backdrop, '', '');
      bgHost.appendChild(bImg);
    }

    // Mode tabs
    const tabsHost = byId('mg-theater-tabs');
    tabsHost.innerHTML = '';
    const initialMode = modeKey || (def.modes && def.modes[0] && def.modes[0].id) || 'default';
    if (Array.isArray(def.modes) && def.modes.length > 1) {
      def.modes.forEach((m) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mg-tab-btn' + (m.id === initialMode ? ' is-active' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(m.id === initialMode));
        b.dataset.mgTabMode = m.id;
        if (m.icon) b.appendChild(makeImg(m.icon, '', ''));
        const sp = document.createElement('span');
        sp.textContent = m.label;
        b.appendChild(sp);
        b.addEventListener('click', () => {
          tabsHost.querySelectorAll('.mg-tab-btn').forEach((x) => {
            const on = x === b;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-selected', String(on));
          });
          if (activeCtrl && typeof activeCtrl.setMode === 'function') {
            activeCtrl.setMode(m.id);
          }
        });
        tabsHost.appendChild(b);
      });
    }

    const vp = byId('mg-theater-viewport');
    vp.innerHTML = '';
    const loader = byId('mg-theater-loader');
    const loaderTxt = byId('mg-theater-loader-txt');
    if (loaderTxt) loaderTxt.textContent = def.loadingLabel || 'OPENING 3D ARENA...';
    if (loader) loader.hidden = false;

    el.hidden = false;
    document.documentElement.classList.add('mg-theater-open');
    requestAnimationFrame(() => el.classList.add('is-open'));

    let threeKit = null;
    try {
      threeKit = await loadThree();
    } catch (err) {
      console.warn('[mg-core] Three.js fallback mode:', err);
    }
    if (activeKey !== gameKey) return; // User exited during async import

    try {
      activeCtrl = await def.mount({
        theater: el,
        viewport: vp,
        mode: initialMode,
        threeKit,
        setLoaderText: (t) => { if (loaderTxt) loaderTxt.textContent = t; },
        hideLoader: () => { if (loader) loader.hidden = true; },
        close: closeTheater,
        setActiveTab: (id) => {
          tabsHost.querySelectorAll('.mg-tab-btn').forEach((x) => {
            const on = x.dataset.mgTabMode === id;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-selected', String(on));
          });
        },
        setBackdrop: (urls) => {
          bgHost.innerHTML = '';
          if (urls) bgHost.appendChild(makeImg(urls, '', ''));
        }
      });
    } catch (err) {
      console.error('[mg-core] mount failed for', gameKey, err);
    } finally {
      if (loader && activeKey === gameKey) loader.hidden = true;
    }
  }

  // Interactive 3D hover tilt for all page launcher cards
  function bindLaunchers() {
    document.querySelectorAll('[data-mg-open]').forEach((btn) => {
      if (btn.dataset.mgBound) return;
      btn.dataset.mgBound = '1';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const key = btn.getAttribute('data-mg-open');
        const mode = btn.getAttribute('data-mg-mode') || undefined;
        openTheater(key, mode);
      });
    });

    document.querySelectorAll('.mg-launch').forEach((card) => {
      if (card.dataset.mgTiltBound) return;
      card.dataset.mgTiltBound = '1';
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mg-rx', `${((0.5 - ny) * 6).toFixed(2)}deg`);
        card.style.setProperty('--mg-ry', `${((nx - 0.5) * 7).toFixed(2)}deg`);
        card.style.setProperty('--mg-mx', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--mg-my', `${(ny * 100).toFixed(1)}%`);
        card.style.setProperty('--mg-px', `${((nx - 0.5) * 14).toFixed(1)}px`);
        card.style.setProperty('--mg-py', `${((ny - 0.5) * 10).toFixed(1)}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--mg-rx', '0deg');
        card.style.setProperty('--mg-ry', '0deg');
        card.style.setProperty('--mg-px', '0px');
        card.style.setProperty('--mg-py', '0px');
      });
    });
  }

  // Global ESC to close full-page theater
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeKey) {
      e.preventDefault();
      closeTheater();
    }
  });

  // Auto-close / pause whenever switching pages or hiding tab or shrinking desktop-only viewport
  function pauseAll() {
    if (activeCtrl && typeof activeCtrl.pause === 'function') {
      try { activeCtrl.pause(); } catch {}
    }
    if (activeKey) {
      const def = registry[activeKey];
      if (def && def.page && currentPage() !== def.page) {
        closeTheater();
      } else if (def && def.desktopOnly && !isDesktopViewport()) {
        closeTheater();
      }
    }
  }
  window.__giPauseAllMinigames = pauseAll;
  window.__giOpenMinigame = openTheater;
  window.__giCloseMinigame = closeTheater;

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => pauseAll()).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-page']
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeCtrl && typeof activeCtrl.pause === 'function') {
      try { activeCtrl.pause(); } catch {}
    }
  });
  window.addEventListener('resize', () => {
    if (activeKey && registry[activeKey] && registry[activeKey].desktopOnly && !isDesktopViewport()) {
      closeTheater();
    }
  });

  window.__giMinigameHub = {
    register(key, def) { registry[key] = def; },
    open: openTheater,
    close: closeTheater,
    isSfxOn,
    isDesktopViewport,
    giUrls,
    getPaimonSrc,
    makeImg,
    getBest,
    setBest,
    formatTime,
    getAudioCtx,
    playTone,
    playPluck,
    spawnPop,
    projectBillboard,
    createRenderer,
    refreshLauncherBests
  };

  function boot() {
    bindStaticFallbacks(document);
    bindLaunchers();
    refreshLauncherBests();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
