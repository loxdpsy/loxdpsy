(function initPr47Runtime() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const root = document.documentElement;
  const byId = (id) => document.getElementById(id);

  // --------------------------------------------------------------------------
  // A. Global Post-Loader Staggered Reveal (elements appear AFTER loading ends)
  // --------------------------------------------------------------------------
  const VEIL_IDS = ['dt-loader-veil', 'asta-loader-veil', 'atlas-loader-veil', 'skirk-rift-canvas'];
  let veilWatchdog = 0;
  let wasVeilOpen = false;

  function anyLoaderOpen() {
    if (root.classList.contains('is-loading')) return true;
    const pl = byId('paimon-loader');
    if (pl && !pl.hidden && pl.classList && pl.classList.contains('is-open') && !pl.classList.contains('is-leaving')) return true;
    for (const id of VEIL_IDS) {
      const el = byId(id);
      if (!el || el.hidden) continue;
      if (el.classList && el.classList.contains('is-leaving')) continue;
      if (id === 'skirk-rift-canvas' || (el.classList && el.classList.contains('is-open')) || el.getAttribute('aria-hidden') === 'false') {
        return true;
      }
    }
    return false;
  }

  function syncVeilState() {
    const open = anyLoaderOpen();
    if (open && !wasVeilOpen) {
      wasVeilOpen = true;
      root.classList.remove('gi-stage-reveal');
      root.classList.add('gi-veil-active');
      clearTimeout(veilWatchdog);
      veilWatchdog = setTimeout(() => {
        wasVeilOpen = false;
        if (typeof window.__giForceClearLoaders === 'function') {
          window.__giForceClearLoaders('veil-watchdog');
        } else {
          root.classList.remove('gi-veil-active', 'is-loading');
        }
        root.classList.add('gi-stage-reveal');
        setTimeout(() => root.classList.remove('gi-stage-reveal'), 950);
      }, 6400);
    } else if (!open && wasVeilOpen) {
      wasVeilOpen = false;
      clearTimeout(veilWatchdog);
      root.classList.remove('gi-veil-active');
      root.classList.add('gi-stage-reveal');
      setTimeout(() => root.classList.remove('gi-stage-reveal'), 950);
    }
  }

  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(syncVeilState);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    [...VEIL_IDS, 'paimon-loader'].forEach((id) => {
      const el = byId(id);
      if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'aria-hidden'] });
    });
  }
  syncVeilState();

  // --------------------------------------------------------------------------
  // B. Interactive 323-Clip Asta Studio Voice Vault (assets/audio/asta/*.wav)
  // --------------------------------------------------------------------------
  const lib = window.__bcAstaLibrary;
  const grid = byId('bc-vault-grid');
  const body = byId('bc-vault-body');
  const toggleBtn = byId('bc-vault-toggle');
  const slotSel = byId('bc-vault-slot');
  const searchInp = byId('bc-vault-search');
  const statusEl = byId('bc-vault-status');
  const randomBtn = byId('bc-vault-random');
  const resetBtn = byId('bc-vault-reset');

  if (!lib || !grid || !body) return;

  const PIN_KEY = 'loxdpsy_asta_pins_v1';
  const loadPins = () => { try { return JSON.parse(localStorage.getItem(PIN_KEY) || '{}') || {}; } catch { return {}; } };
  const savePins = (obj) => { try { localStorage.setItem(PIN_KEY, JSON.stringify(obj)); } catch {} };

  const allClips = [];
  const featuredPaths = new Set();
  Object.values(lib.pools || {}).forEach((arr) => arr.forEach((p) => featuredPaths.add(p)));

  (lib.bt || []).forEach(([suffix, dur]) => {
    const file = 'bt_Voice_235-' + suffix + '.wav';
    const path = lib.base + file;
    const m = /Asta_bt_(\d+)_(.+)$/.exec(suffix);
    const grp = m ? parseInt(m[1], 10) : 0;
    const label = m ? ('bt_' + m[1] + '_' + m[2]) : suffix;
    let cat = 'battle';
    if (grp === 13 || grp === 14 || grp === 20 || grp === 21 || grp === 23 || grp === 24) cat = 'ult';
    else if (grp >= 25) cat = 'taunt';
    allClips.push({ path, file, label, dur, cat, featured: featuredPaths.has(path) });
  });
  (lib.numDurs || []).forEach((dur, idx) => {
    const code = String(idx).padStart(4, '0');
    const file = code + '.wav';
    const path = lib.base + file;
    allClips.push({ path, file, label: 'story_' + code, dur, cat: 'story', featured: featuredPaths.has(path) });
  });

  const cntEl = byId('bc-vault-count');
  if (cntEl) cntEl.textContent = allClips.length + ' .wav Clips';
  if (toggleBtn) toggleBtn.textContent = 'Open Vault (' + allClips.length + ')';

  let activeCat = 'featured';
  let vaultAudio = null;
  let activePath = '';

  function stopVaultAudio() {
    if (vaultAudio) {
      try { vaultAudio.pause(); vaultAudio.currentTime = 0; } catch {}
      vaultAudio = null;
    }
    activePath = '';
    grid.querySelectorAll('.bc-vault__item.is-playing').forEach((n) => n.classList.remove('is-playing'));
  }

  const prevStopAsta = window.__giStopAstaAudio;
  window.__giStopAstaAudio = function stopAstaAndVault(silent) {
    stopVaultAudio();
    if (typeof prevStopAsta === 'function') { try { prevStopAsta(silent); } catch {} }
  };

  function playVaultClip(clip) {
    if (typeof Audio === 'undefined') return;
    if (typeof window.__giStopPaimonAudio === 'function') { try { window.__giStopPaimonAudio(true); } catch {} }
    if (typeof window.__giStopSkirkAudio === 'function') { try { window.__giStopSkirkAudio(); } catch {} }
    if (typeof window.__giStopDonToliverAudio === 'function') { try { window.__giStopDonToliverAudio(); } catch {} }
    stopVaultAudio();
    const a = new Audio(clip.path);
    a.volume = 0.88;
    vaultAudio = a;
    activePath = clip.path;
    const row = grid.querySelector('[data-vpath="' + clip.path + '"]');
    if (row) row.classList.add('is-playing');
    if (statusEl) statusEl.innerHTML = 'Playing <strong>' + clip.file + '</strong> (' + clip.dur.toFixed(1) + 's) &middot; click &#9733; to pin to selected form slot.';
    const done = () => {
      if (vaultAudio === a) {
        vaultAudio = null;
        activePath = '';
        if (row) row.classList.remove('is-playing');
      }
    };
    a.addEventListener('ended', done, { once: true });
    a.addEventListener('error', done, { once: true });
    const p = a.play();
    if (p && p.catch) p.catch(done);
  }

  function renderVault() {
    const q = (searchInp && searchInp.value ? searchInp.value : '').trim().toLowerCase();
    const pins = loadPins();
    const targetSlot = slotSel ? slotSel.value : 'asta-unite';
    const pinnedPath = pins[targetSlot] || '';

    const list = allClips.filter((c) => {
      if (activeCat === 'featured' && !c.featured) return false;
      if (activeCat !== 'all' && activeCat !== 'featured' && c.cat !== activeCat) return false;
      if (q && !c.file.toLowerCase().includes(q) && !c.label.toLowerCase().includes(q)) return false;
      return true;
    });

    const frag = document.createDocumentFragment();
    list.forEach((c) => {
      const div = document.createElement('div');
      div.className = 'bc-vault__item' + (activePath === c.path ? ' is-playing' : '');
      div.setAttribute('data-vpath', c.path);
      const isPin = pinnedPath === c.path;
      div.innerHTML =
        '<button type="button" class="bc-vault__play" title="Play ' + c.file + '">' +
          '<span class="bc-vault__name">&#9654; ' + c.label + '</span>' +
          '<span class="bc-vault__dur">' + c.dur.toFixed(1) + 's</span>' +
        '</button>' +
        '<button type="button" class="bc-vault__pin' + (isPin ? ' is-pinned' : '') + '" title="Pin to ' + targetSlot + '" aria-label="Pin ' + c.label + ' to ' + targetSlot + '">&#9733;</button>';
      div.querySelector('.bc-vault__play').addEventListener('click', () => playVaultClip(c));
      div.querySelector('.bc-vault__pin').addEventListener('click', () => {
        const next = loadPins();
        if (next[targetSlot] === c.path) {
          delete next[targetSlot];
          if (statusEl) statusEl.textContent = 'Unpinned ' + c.label + ' from ' + targetSlot + ' (reverted to rotating pool).';
        } else {
          next[targetSlot] = c.path;
          if (statusEl) statusEl.innerHTML = '&#9733; Pinned <strong>' + c.label + '</strong> to <strong>' + targetSlot + '</strong>!';
        }
        savePins(next);
        renderVault();
      });
      frag.appendChild(div);
    });
    grid.innerHTML = '';
    grid.appendChild(frag);
    if (statusEl && !activePath) {
      statusEl.innerHTML = 'Showing <strong>' + list.length + '</strong> of ' + allClips.length + ' studio .wav clips' + (pinnedPath ? ' &middot; &#9733; Pinned: <code>' + pinnedPath.split('/').pop() + '</code>' : '') + '.';
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const opening = body.hidden;
      body.hidden = !opening;
      toggleBtn.setAttribute('aria-expanded', String(opening));
      toggleBtn.textContent = opening ? 'Close Vault' : ('Open Vault (' + allClips.length + ')');
      if (opening && !grid.childElementCount) renderVault();
    });
  }
  const jumpLink = document.querySelector('#bc-voice a[href="#bc-vault"]');
  if (jumpLink) {
    jumpLink.addEventListener('click', () => {
      if (body.hidden && toggleBtn) toggleBtn.click();
    });
  }
  body.querySelectorAll('[data-bc-vcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      body.querySelectorAll('[data-bc-vcat]').forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      activeCat = btn.getAttribute('data-bc-vcat') || 'featured';
      renderVault();
    });
  });
  if (searchInp) searchInp.addEventListener('input', renderVault);
  if (slotSel) slotSel.addEventListener('change', renderVault);
  if (randomBtn) {
    randomBtn.addEventListener('click', () => {
      const pick = allClips[Math.floor(Math.random() * allClips.length)];
      if (pick) playVaultClip(pick);
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      try { localStorage.removeItem(PIN_KEY); } catch {}
      if (statusEl) statusEl.textContent = 'Reset all custom pins back to curated multi-clip rotating pools.';
      if (!body.hidden) renderVault();
    });
  }
  const stopAllBtn = byId('bc-stop-all-vo');
  if (stopAllBtn) stopAllBtn.addEventListener('click', stopVaultAudio);
  window.__bcAstaVaultApi = { count: allClips.length, renderVault, stopVaultAudio };

  // --------------------------------------------------------------------------
  // C. Per-Page Initial Reload Loading State (shows the active page's OWN loader!)
  // --------------------------------------------------------------------------
  const initPg = root.getAttribute('data-init-page') || root.getAttribute('data-page') || 'genshin';
  const isRmBoot = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isRmBoot && initPg !== 'genshin') {
    const launchInitLoader = () => {
      let launched = false;
      try {
        if (initPg === 'dontoliver' && typeof window.__giPlayDonToliverLoader === 'function') {
          launched = Boolean(window.__giPlayDonToliverLoader(null));
        } else if (initPg === 'asta' && typeof window.__giPlayAstaLoader === 'function') {
          launched = Boolean(window.__giPlayAstaLoader(null));
        } else if (initPg === 'skirk' && typeof window.__giPlaySkirkRift === 'function') {
          launched = Boolean(window.__giPlaySkirkRift(null));
        } else if (initPg === 'etherealmber' && typeof window.__giPlayAtlasLoader === 'function') {
          launched = Boolean(window.__giPlayAtlasLoader('ETHEREALMBER · SWISS COMMERCE ENGINE', null));
        }
      } catch {}
      root.classList.remove('gi-boot-cover');
      if (!launched) {
        root.classList.remove('gi-veil-active');
      }
      setTimeout(() => {
        if (!anyLoaderOpen() && root.classList.contains('gi-veil-active')) {
          root.classList.remove('gi-veil-active');
        }
      }, 2200);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(launchInitLoader);
    else setTimeout(launchInitLoader, 0);
  } else {
    root.classList.remove('gi-boot-cover');
  }

  // Mobile Menu "Replay Current Page Intro" button
  const mobIntroBtn = byId('mobile-replay-intro-btn');
  if (mobIntroBtn) {
    mobIntroBtn.addEventListener('click', () => {
      const mm = byId('mobile-menu');
      if (mm) mm.hidden = true;
      root.classList.remove('menu-open');
      const deskIntro = byId('replay-loader-btn');
      if (deskIntro && deskIntro.click) deskIntro.click();
    });
  }

  // Make Skirk rift tap/click-to-skip friendly on phones & desktop
  const skWhisper = byId('skirk-rift-whisper');
  const skCvs = byId('skirk-rift-canvas');
  [skWhisper, skCvs].forEach((el) => {
    if (!el) return;
    el.addEventListener('click', () => {
      if (skCvs) { skCvs.classList.remove('is-pre-shatter'); skCvs.hidden = true; }
      if (skWhisper) skWhisper.hidden = true;
      if (typeof window.__giCleanupSkirkRift === 'function') { try { window.__giCleanupSkirkRift(); } catch {} }
      syncVeilState();
    });
  });

  // --------------------------------------------------------------------------
  // D. Anti-Copy, Anti-Drag & Anti-Right-Click Protection (keeps inputs usable)
  // --------------------------------------------------------------------------
  const isEditable = (el) => {
    if (!el || !el.closest) return false;
    return Boolean(el.closest('input, textarea, select, [contenteditable="true"]'));
  };
  document.addEventListener('contextmenu', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
  document.addEventListener('copy', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
  document.addEventListener('cut', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
  document.addEventListener('selectstart', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
  document.addEventListener('dragstart', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
  document.addEventListener('keydown', (e) => {
    if (isEditable(e.target)) return;
    const k = String(e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    if (k === 'f12') { e.preventDefault(); return; }
    if (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) { e.preventDefault(); return; }
    if (mod && (k === 'c' || k === 'x' || k === 'u' || k === 's' || k === 'a' || k === 'p')) { e.preventDefault(); }
  }, { capture: true });

  // ---------------------------------------------------------------------------
  // PR #50: Global Anti-Stuck Reload / bfcache / Background-Tab Loader Rescue
  // ---------------------------------------------------------------------------
  window.__giForceClearLoaders = function forceClearLoaders() {
    try { if (typeof window.__giCleanupSkirkRift === 'function') window.__giCleanupSkirkRift(); } catch {}
    try { if (typeof window.__giCleanupAtlasLoader === 'function') window.__giCleanupAtlasLoader(); } catch {}
    try { if (typeof window.__giCleanupAstaLoader === 'function') window.__giCleanupAstaLoader(); } catch {}
    try { if (typeof window.__giCleanupAstaSlash === 'function') window.__giCleanupAstaSlash(); } catch {}
    try { if (typeof window.__giCleanupDonToliverLoader === 'function') window.__giCleanupDonToliverLoader(); } catch {}
    try { if (typeof window.__giClearSakuga === 'function') window.__giClearSakuga(); } catch {}

    const r = document.documentElement;
    r.classList.remove('is-loading', 'gi-veil-active', 'gi-boot-cover', 'is-flipping');
    if (document.body) {
      document.body.classList.remove('is-loading');
      document.body.style.overflow = '';
    }
    const ids = [
      'paimon-loader',
      'skirk-rift-canvas',
      'skirk-rift-whisper',
      'asta-rift-canvas',
      'asta-rift-whisper',
      'asta-loader-veil',
      'bc-asta-loader',
      'bc-slash-overlay',
      'dt-loader-veil',
      'atlas-loader-veil',
      'gi-sakuga-layer'
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('is-open', 'is-ready', 'is-visible', 'is-word', 'is-flash-hit', 'is-whiteout', 'is-leaving');
      el.setAttribute('aria-hidden', 'true');
      if (id !== 'paimon-loader') {
        el.hidden = true;
      } else {
        el.style.pointerEvents = 'none';
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
      }
    });
  };

  // Clear stuck veil if page returns from bfcache (back/forward or iOS Safari swipe/reload)
  window.addEventListener('pageshow', (e) => {
    if (e && e.persisted) {
      window.__giForceClearLoaders('bfcache');
    } else {
      setTimeout(() => {
        const r = document.documentElement;
        if (r.classList.contains('gi-veil-active') && !anyLoaderOpen()) {
          r.classList.remove('gi-veil-active');
        }
      }, 900);
    }
  });

  // If user reloaded in a background tab and switches back after >= 4s, never freeze them!
  const bootStamp = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - bootStamp > 3800) {
      const r = document.documentElement;
      if (r.classList.contains('is-loading') || r.classList.contains('gi-veil-active')) {
        window.__giForceClearLoaders('visibility-resume');
      }
    }
  });

  // Also ensure pressing Escape always rescues any active loader veil on every page
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const r = document.documentElement;
      if (r.classList.contains('is-loading') || r.classList.contains('gi-veil-active') || anyLoaderOpen()) {
        window.__giForceClearLoaders('escape');
      }
    }
  });

  // Safety sweep 6.6s after boot on every page (allows voice-synced Skirk/Asta intros to finish smoothly while still unsticking throttled tabs)
  setTimeout(() => {
    const r = document.documentElement;
    if (r.classList.contains('is-loading') || r.classList.contains('gi-veil-active')) {
      window.__giForceClearLoaders('post-boot-sweep');
    }
  }, 6600);

  // PR #51: Strict #dontoliver floating-element isolation guard (prevents NITROUS Spray-Man / smoke canvas leaking onto other pages)
  function syncNitrousPageIsolation() {
    const isDt = (root.getAttribute('data-page') || 'genshin') === 'dontoliver';
    const haz = byId('dt-corner-hazmat');
    const smoke = byId('dt-smoke-canvas');
    const dock = byId('dt-dock');
    const pop = byId('dt-menu-pop');
    const wordFx = byId('dt-nitro-word-fx');
    const uiVfx = byId('dt-ui-vfx-layer');
    if (haz) {
      haz.hidden = !isDt;
      if (!isDt) haz.classList.remove('is-spraying');
    }
    if (dock) dock.hidden = !isDt;
    if (pop && !isDt) pop.hidden = true;
    if (wordFx && !isDt) {
      wordFx.hidden = true;
      wordFx.classList.remove('is-open', 'is-word', 'is-flash-hit', 'is-held', 'is-leaving');
    }
    if (uiVfx) {
      uiVfx.hidden = !isDt;
      if (!isDt) uiVfx.innerHTML = '';
    }
    if (!isDt) root.classList.remove('dt-is-spraying');
    if (smoke) {
      smoke.hidden = !isDt;
      if (!isDt && smoke.getContext) {
        try {
          const sctx = smoke.getContext('2d');
          if (sctx) sctx.clearRect(0, 0, smoke.width, smoke.height);
        } catch {}
      }
    }
    if (!isDt && typeof window.__giStopDonToliverAudio === 'function') {
      try { window.__giStopDonToliverAudio(); } catch {}
    }
  }
  syncNitrousPageIsolation();
  if (typeof MutationObserver !== 'undefined') {
    const pageMo = new MutationObserver(syncNitrousPageIsolation);
    pageMo.observe(root, { attributes: true, attributeFilter: ['data-page'] });
  }
  window.addEventListener('hashchange', () => setTimeout(syncNitrousPageIsolation, 0));
  window.addEventListener('pageshow', syncNitrousPageIsolation);
})();
