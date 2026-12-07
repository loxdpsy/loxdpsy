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

  function toggleSfx() {
    const next = !isSfxOn();
    try { localStorage.setItem(SFX_KEY, next ? 'on' : 'off'); } catch {}
    return next;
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
  // PR #57: Resolve against document.baseURI via new URL() because browsers resolve
  // relative dynamic import() inside classic external scripts against the script URL (js/).
  function loadThree() {
    if (threePromise) return threePromise;
    let base = 'js/vendor/three/';
    try {
      base = new URL('js/vendor/three/', document.baseURI || window.location.href).href;
    } catch {}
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
      console.warn('[mg-core] Three.js ESM import failed from', base, err);
      threePromise = null;
      throw err;
    });
    return threePromise;
  }

  // Official Genshin Impact multi-CDN URL chain (exact verified UI_* filenames!)
  // PR #57: Put static.nanoka.cc FIRST for monsters/items/scenery (enka/yatta often 404 those!)
  function giUrls(iconName) {
    const nanoka = `https://static.nanoka.cc/assets/gi/${iconName}.webp`;
    const yatta = `https://gi.yatta.moe/assets/UI/${iconName}.png`;
    const enka = `https://enka.network/ui/${iconName}.png`;
    if (/^UI_(MonsterIcon|ItemIcon|Codex_)/i.test(iconName)) {
      return [nanoka, yatta, enka];
    }
    return [enka, nanoka, yatta];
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
      } else {
        img.classList.add('mg-img-failed');
      }
    });
    img.addEventListener('load', () => {
      img.classList.remove('mg-img-failed');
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
      const tryNext = () => {
        img.classList.add('mg-img-loading');
        if (idx < list.length) {
          img.src = list[idx++];
        } else {
          img.classList.remove('mg-img-loading');
          img.classList.add('mg-img-failed');
        }
      };
      img.addEventListener('error', tryNext);
      img.addEventListener('load', () => img.classList.remove('mg-img-loading', 'mg-img-failed'));
      if (img.complete && img.naturalWidth > 0) img.classList.remove('mg-img-loading', 'mg-img-failed');
      else { img.classList.add('mg-img-loading'); if (img.complete && img.naturalWidth === 0) tryNext(); }
    });
    // Also protect any plain <img> inside .mg-launch so broken-image glyphs NEVER appear
    root.querySelectorAll('.mg-launch img:not([data-mg-fb-bound])').forEach((img) => {
      if (img.dataset.mgFbBound) return;
      img.dataset.mgFbBound = '1';
      if (!img.complete) img.classList.add('mg-img-loading');
      img.addEventListener('load', () => {
        img.classList.remove('mg-img-loading', 'mg-img-failed');
      });
      img.addEventListener('error', () => {
        img.classList.remove('mg-img-loading');
        img.classList.add('mg-img-failed');
      });
      if (img.complete && img.naturalWidth === 0) img.classList.add('mg-img-failed');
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

  // Safe high-FPS WebGLRenderer factory (clean graceful null if device lacks WebGL)
  function createRenderer(THREE, canvas, opts = {}) {
    try {
      const r = new THREE.WebGLRenderer({
        canvas,
        antialias: opts.antialias !== false,
        alpha: Boolean(opts.alpha),
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance'
      });
      // PR #57: Cap DPR at 1.35 for silky 60 FPS with crisp detail & zero laptop fan lag
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.35));
      if (opts.toneMapping) {
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = opts.exposure || 1.18;
      }
      if ('outputColorSpace' in r && THREE.SRGBColorSpace) {
        r.outputColorSpace = THREE.SRGBColorSpace;
      }
      return r;
    } catch (err) {
      console.warn('[mg-core] WebGLRenderer init failed, using 2D canvas engine:', err);
      return null;
    }
  }

  let activeMode = 'default';

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function refreshGlobalLbDrawer() {
    const body = byId('mg-lb-body');
    const badge = byId('mg-lb-source');
    const sub = byId('mg-lb-sub');
    if (!body || !activeKey) return;
    const db = window.__giArcadeDB;
    const gMode = activeKey === 'nitrous' ? 'race' : activeMode;
    if (sub) sub.textContent = `${activeKey.toUpperCase()} · ${gMode.toUpperCase()}`;
    body.innerHTML = '<div class="mg-lb-empty">Loading leaderboard...</div>';
    if (!db) { body.innerHTML = '<div class="mg-lb-empty">Leaderboard unavailable.</div>'; return; }
    const res = await db.fetchTopScores(activeKey, gMode, 10);
    if (badge) {
      badge.textContent = res.source === 'supabase' ? '● GLOBAL LIVE' : 'LOCAL BOARD';
      badge.classList.toggle('is-live', res.source === 'supabase');
    }
    const rows = res.rows || [];
    if (!rows.length) {
      body.innerHTML = `<div class="mg-lb-empty">No scores recorded yet.<br><small>Set your player name above &amp; finish a round!</small></div>`;
      return;
    }
    const me = db.getUsername().toLowerCase();
    const isRace = activeKey === 'nitrous' && gMode === 'race';
    body.innerHTML = rows.map((r, i) => {
      const rank = r.rank_num || (i + 1);
      const mine = String(r.username || '').toLowerCase() === me;
      const val = isRace ? formatTime(r.time_ms || 0) : Number(r.score || 0).toLocaleString();
      const extra = isRace
        ? ((r.meta && r.meta.car) ? escHtml(r.meta.car) : 'PORSCHE')
        : (r.combo ? `${r.combo}× combo` : '');
      return `
        <div class="mg-lb-row${mine ? ' is-me' : ''}${rank <= 3 ? ` is-r${rank}` : ''}">
          <span class="mg-lb-rank">#${rank}</span>
          <span class="mg-lb-user">${escHtml(r.username)}${extra ? `<small>${extra}</small>` : ''}</span>
          <strong class="mg-lb-val">${val}</strong>
        </div>`;
    }).join('');
  }

  async function recordScore(game, mode, score, opts = {}) {
    const db = window.__giArcadeDB;
    if (!db) return { source: 'local' };
    const uIn = byId('mg-theater-user');
    const typed = uIn ? uIn.value : '';
    if (typed && db.sanitizeUsername(typed)) db.setUsername(typed);
    const out = await db.submitScore({
      game,
      mode,
      score: score || 0,
      timeMs: opts.timeMs ?? null,
      combo: opts.combo || 0,
      meta: opts.meta || {},
      username: opts.username || db.getUsername()
    });
    const drawer = byId('mg-lb-drawer');
    if (drawer && !drawer.hidden) refreshGlobalLbDrawer();
    return out;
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
    const initUser = window.__giArcadeDB ? window.__giArcadeDB.getUsername() : 'Traveler';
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
          <label class="mg-user-pill" title="Player name recorded to Supabase Leaderboard">
            <svg viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><circle cx="10" cy="6.5" r="3.5"/><path d="M3.5 17a6.5 6.5 0 0 1 13 0z"/></svg>
            <input id="mg-theater-user" type="text" maxlength="16" value="${escHtml(initUser)}" placeholder="Your Name" aria-label="Player name for leaderboard" />
          </label>
          <button class="mg-lb-toggle" id="mg-theater-lb-btn" type="button" title="Toggle Global Leaderboard" aria-expanded="false">
            <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M6 6H3.5a1.5 1.5 0 0 0 0 3H6m8-3h2.5a1.5 1.5 0 0 1 0 3H14"/><path d="M10 13v3m-3 0h6"/></svg>
            <span>TOP 10</span>
          </button>
          <button class="mg-icon-btn" id="mg-theater-kbd" type="button" title="Keyboard Shortcuts &amp; Keywords (?)" aria-label="Keyboard shortcuts">?</button>
          <button class="mg-icon-btn" id="mg-theater-fs" type="button" title="Toggle Browser Fullscreen" aria-label="Toggle Browser Fullscreen">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </button>
        </div>
      </header>
      <div class="mg-theater__viewport" id="mg-theater-viewport"></div>
      <aside class="mg-lb-drawer" id="mg-lb-drawer" aria-label="Global Leaderboard" hidden>
        <div class="mg-lb-head">
          <div>
            <strong style="display:flex;align-items:center;gap:6px"><svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M6 6H3.5a1.5 1.5 0 0 0 0 3H6m8-3h2.5a1.5 1.5 0 0 1 0 3H14"/><path d="M10 13v3m-3 0h6"/></svg>Leaderboard</strong>
            <small id="mg-lb-sub">MODE</small>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span class="mg-lb-badge" id="mg-lb-source">LOCAL BOARD</span>
            <button class="mg-icon-btn" id="mg-lb-close" type="button" style="width:26px;height:26px;font-size:15px" aria-label="Close leaderboard">&times;</button>
          </div>
        </div>
        <div class="mg-lb-body" id="mg-lb-body"></div>
        <div class="mg-lb-foot">Powered by Supabase RLS · 1 best run per player</div>
      </aside>
      <div class="mg-loader" id="mg-theater-loader" hidden>
        <div style="text-align:center">
          <div class="mg-loader__ring"></div>
          <div id="mg-theater-loader-txt">INITIALIZING 3D ENGINE...</div>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    const uIn = byId('mg-theater-user');
    if (uIn && window.__giArcadeDB) {
      const saveU = () => {
        const clean = window.__giArcadeDB.setUsername(uIn.value);
        if (uIn.value.trim() && uIn.value !== clean) uIn.value = clean;
      };
      uIn.addEventListener('change', saveU);
      uIn.addEventListener('blur', saveU);
      uIn.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { saveU(); uIn.blur(); }
      });
      window.addEventListener('loxdpsy:username', (ev) => {
        if (document.activeElement !== uIn && ev.detail) uIn.value = ev.detail;
      });
    }

    const lbBtn = byId('mg-theater-lb-btn');
    const lbDrawer = byId('mg-lb-drawer');
    const lbClose = byId('mg-lb-close');
    const toggleLb = (force) => {
      if (!lbDrawer) return;
      const open = typeof force === 'boolean' ? force : lbDrawer.hidden;
      lbDrawer.hidden = !open;
      if (lbBtn) lbBtn.setAttribute('aria-expanded', String(open));
      if (open) refreshGlobalLbDrawer();
    };
    if (lbBtn) lbBtn.addEventListener('click', () => toggleLb());
    const kbdBtn = byId('mg-theater-kbd');
    if (kbdBtn) kbdBtn.addEventListener('click', () => {
      const m = document.getElementById('kbd-modal');
      if (m) m.hidden = !m.hidden;
    });
    if (lbClose) lbClose.addEventListener('click', () => toggleLb(false));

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
    const prevKey = activeKey;
    activeCtrl = null;
    activeKey = null;
    if (prevKey === 'paimon' || prevKey === 'skirk') {
      if (window.GenshinSFX && typeof window.GenshinSFX.closeModal === 'function') {
        try { window.GenshinSFX.closeModal(); } catch {}
      }
      if (prevKey === 'skirk' && typeof window.__giStopSkirkAudio === 'function') {
        try { window.__giStopSkirkAudio(); } catch {}
      }
    } else if (prevKey === 'nitrous' && window.NitrousSFX && typeof window.NitrousSFX.close === 'function') {
      try { window.NitrousSFX.close(); } catch {}
    }
    const lbDrawer = byId('mg-lb-drawer');
    if (lbDrawer) lbDrawer.hidden = true;
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } catch {}
    document.documentElement.classList.remove('mg-theater-open');
    window.__giArcadePaused = false;
    if (typeof window.__giRestorePageTitle === 'function') window.__giRestorePageTitle();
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
    if (gameKey === 'paimon' || gameKey === 'skirk') {
      if (window.GenshinSFX && typeof window.GenshinSFX.openModal === 'function') {
        try { window.GenshinSFX.openModal(); } catch {}
      }
    } else if (gameKey === 'nitrous' && window.NitrousSFX && typeof window.NitrousSFX.open === 'function') {
      try { window.NitrousSFX.open(); } catch {}
    }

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

    // Mode tabs (normalize legacy mode keys to first valid mode; hide tab bar for single-mode games)
    const tabsHost = byId('mg-theater-tabs');
    tabsHost.innerHTML = '';
    const validIds = Array.isArray(def.modes) ? def.modes.map((m) => m.id) : [];
    const initialMode = (modeKey && validIds.includes(modeKey))
      ? modeKey
      : (validIds[0] || 'default');
    tabsHost.hidden = !(Array.isArray(def.modes) && def.modes.length > 1);
    activeMode = initialMode;
    document.title = `${def.title || '3D Arcade'} · Full-Page Game`;
    const lbDrawer = byId('mg-lb-drawer');
    if (lbDrawer) lbDrawer.hidden = true;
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
          activeMode = m.id;
          if ((activeKey === 'paimon' || activeKey === 'skirk') && window.GenshinSFX && window.GenshinSFX.tab) {
            try { window.GenshinSFX.tab(); } catch {}
          } else if (activeKey === 'nitrous' && window.NitrousSFX && window.NitrousSFX.tick) {
            try { window.NitrousSFX.tick(); } catch {}
          } else if (activeKey === 'asta' && window.BlackCloverSFX && window.BlackCloverSFX.grimoireTick) {
            try { window.BlackCloverSFX.grimoireTick(); } catch {}
          }
          tabsHost.querySelectorAll('.mg-tab-btn').forEach((x) => {
            const on = x === b;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-selected', String(on));
          });
          if (activeCtrl && typeof activeCtrl.setMode === 'function') {
            activeCtrl.setMode(m.id);
          }
          const d = byId('mg-lb-drawer');
          if (d && !d.hidden) refreshGlobalLbDrawer();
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
    window.__giArcadePaused = true;
    document.documentElement.classList.add('mg-theater-open');
    requestAnimationFrame(() => el.classList.add('is-open'));

    let threeKit = null;
    if (def.useThree !== false) {
      try {
        threeKit = await loadThree();
      } catch (err) {
        console.warn('[mg-core] Three.js fallback mode:', err);
      }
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

  // Global ESC: allow active game controller to intercept (e.g. NITROUS pause modal) before closing theater
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeKey) {
      e.preventDefault();
      if (activeCtrl && typeof activeCtrl.onEscape === 'function') {
        try {
          if (activeCtrl.onEscape() === true) return;
        } catch {}
      }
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
    toggleSfx,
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
    refreshLauncherBests,
    recordScore,
    openLeaderboard: () => {
      const d = byId('mg-lb-drawer');
      if (d) { d.hidden = false; refreshGlobalLbDrawer(); }
    },
    getUsername: () => (window.__giArcadeDB ? window.__giArcadeDB.getUsername() : 'Traveler'),
    setUsername: (v) => (window.__giArcadeDB ? window.__giArcadeDB.setUsername(v) : v),
    escHtml
  };

  function maybePromptNickname() {
    const PROMPT_KEY = 'loxdpsy_nick_prompted';
    try {
      if (localStorage.getItem(PROMPT_KEY) === '1') return;
    } catch { return; }
    if (document.getElementById('mg-nick-modal')) return;

    const current = window.__giArcadeDB ? window.__giArcadeDB.getUsername() : 'Traveler';
    const hasCustom = current && current !== 'Traveler';
    if (hasCustom) {
      try { localStorage.setItem(PROMPT_KEY, '1'); } catch {}
      return;
    }

    const dlg = document.createElement('div');
    dlg.id = 'mg-nick-modal';
    dlg.className = 'mg-nick-modal';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'mg-nick-title');
    dlg.innerHTML = `
      <div class="mg-nick-card">
        <div class="mg-nick-kicker">WELCOME · LOXDPSY</div>
        <h2 id="mg-nick-title">Choose your nickname</h2>
        <p class="mg-nick-sub">Shown on your profile badge, global 3D arcade leaderboards, and NITROUS race times. You can change it anytime.</p>
        <form class="mg-nick-form" id="mg-nick-form">
          <label class="mg-nick-lbl" for="mg-nick-inp">NICKNAME</label>
          <input id="mg-nick-inp" class="mg-nick-inp" type="text" maxlength="20" autocomplete="nickname" spellcheck="false" placeholder="Traveler" />
          <div class="mg-nick-acts">
            <button type="submit" class="mg-nick-save">CONTINUE</button>
            <button type="button" class="mg-nick-skip" id="mg-nick-skip">Skip</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(dlg);
    requestAnimationFrame(() => dlg.classList.add('is-open'));

    const inp = dlg.querySelector('#mg-nick-inp');
    const close = (val) => {
      try { localStorage.setItem(PROMPT_KEY, '1'); } catch {}
      const clean = String(val || '').replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 20);
      if (clean) {
        if (window.__giArcadeDB && typeof window.__giArcadeDB.setUsername === 'function') {
          window.__giArcadeDB.setUsername(clean);
        }
        try { localStorage.setItem('loxdpsy_dt_garage_user', clean.toUpperCase()); } catch {}
        const pill = document.getElementById('mg-username-input');
        if (pill) pill.value = clean;
      }
      dlg.classList.remove('is-open');
      setTimeout(() => { try { dlg.remove(); } catch {} }, 220);
    };

    dlg.querySelector('#mg-nick-form').addEventListener('submit', (e) => {
      e.preventDefault();
      close(inp ? inp.value : '');
    });
    dlg.querySelector('#mg-nick-skip').addEventListener('click', () => close(''));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(''); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(''); });
    setTimeout(() => { try { if (inp) inp.focus(); } catch {} }, 120);
  }

  function boot() {
    bindStaticFallbacks(document);
    bindLaunchers();
    refreshLauncherBests();
    // Gentle delay so initial page paint / hero appears crisp before asking nickname once
    setTimeout(maybePromptNickname, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
