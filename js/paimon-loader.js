/* Genshin's shared Paimon loader: first-visit boot, replay, and return-to-Genshin transition. */
(function initPaimonLoader() {
  'use strict';

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const root = document.documentElement;
  const overlay = document.getElementById('paimon-loader');
  if (!root || !overlay) return;

  const $ = (id) => document.getElementById(id);
  const fillEl = $('paimon-bar-fill');
  const pctEl = $('paimon-pct');
  const tipEl = $('paimon-tip');
  const skipBtn = $('paimon-skip-btn');
  const tapBtn = $('paimon-tap-btn');
  const loreTitle = $('paimon-lore-title');
  const loreText = $('paimon-lore-text');
  const quote = $('paimon-loader-quote');
  const quoteText = $('paimon-loader-quote-text');
  const elements = Array.from(overlay.querySelectorAll('.paimon-el-wrap'));
  const LOADER_TIPS = [
    { title: 'Snezhnaya · Version 7.3', body: 'In the pale starlight of Zapolyarny Palace, seven elements answer the call of every Traveler.' },
    { title: 'Elemental Resonance', body: 'Shattering Ice (2× Cryo) adds +15% CRIT Rate versus Frozen foes; Soothing Water (2× Hydro) adds +25% Max HP.' },
    { title: 'Character Inspection', body: 'Tap any character in the Adventure Record, Showcase, or Phase 1 & 2 wish cards to open the in-game screen.' },
    { title: 'The World She Loves', body: 'Explore Teyvat at your own pace, Traveler. Paimon will be right here when you need her.' }
  ];

  let state = 'idle';
  let progress = 0;
  let lastLit = 0;
  let tickTimer = 0;
  let runGeneration = 0;
  let isQuickSwitch = false;
  let replayVoicePlayed = false;
  let scheduledTimers = new Set();
  let quickSwap = null;

  function prefersReducedMotion() {
    try { return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch { return false; }
  }

  function schedule(callback, delay) {
    const timer = window.setTimeout(() => {
      scheduledTimers.delete(timer);
      callback();
    }, delay);
    scheduledTimers.add(timer);
    return timer;
  }

  function clearScheduledTimers() {
    scheduledTimers.forEach((timer) => window.clearTimeout(timer));
    scheduledTimers.clear();
  }

  function clearTick() {
    if (tickTimer) window.clearInterval(tickTimer);
    tickTimer = 0;
  }

  function stopPaimonVoice() {
    if (typeof window.__giStopPaimonAudio === 'function') {
      try { window.__giStopPaimonAudio(true); } catch {}
    }
  }

  function playPaimonVoice(mode, showToast) {
    if (typeof window.__giPlayPaimonVoice !== 'function') return null;
    let clip = null;
    try {
      clip = window.__giPlayPaimonVoice(mode || 'greet', {
        inLoader: true,
        showToast: Boolean(showToast),
        forceToast: false
      });
    } catch {}
    if (clip && clip.line && quoteText) {
      quoteText.textContent = clip.line;
      if (quote) quote.classList.add('is-visible');
    }
    return clip;
  }

  function playSfx(name, ...args) {
    const sfx = window.GenshinSFX;
    if (sfx && typeof sfx[name] === 'function') {
      try { sfx[name](...args); } catch {}
    }
  }

  function chooseTip() {
    return LOADER_TIPS[Math.floor(Math.random() * LOADER_TIPS.length)] || LOADER_TIPS[0];
  }

  function setProgress(value) {
    progress = Math.max(0, Math.min(100, value));
    const rounded = Math.round(progress);
    if (fillEl) fillEl.style.transform = 'scaleX(' + (progress / 100).toFixed(4) + ')';
    if (pctEl) pctEl.textContent = rounded + '%';

    const total = elements.length || 7;
    const exact = progress / 100 * total;
    const fullLit = Math.floor(exact);
    if (fullLit > lastLit) playSfx('elementTick', fullLit - 1);
    lastLit = Math.max(lastLit, fullLit);
    elements.forEach((element, index) => {
      const amount = Math.max(0, Math.min(1, exact - index));
      element.classList.toggle('is-lit', amount >= 0.85);
      element.classList.toggle('is-active', amount > 0.12 && amount < 0.85);
    });

    if (tipEl) {
      if (rounded >= 100) tipEl.textContent = 'All Seven Elements Aligned';
      else if (rounded >= 72) tipEl.textContent = 'Synchronizing Enka.Network Archive...';
      else if (rounded >= 38) tipEl.textContent = 'Loading Version 7.3 Celestial Data...';
      else tipEl.textContent = 'Resonating with Statues of The Seven...';
    }
  }

  function revealOverlay() {
    overlay.hidden = false;
    overlay.style.display = '';
    overlay.style.opacity = '';
    overlay.style.visibility = '';
    overlay.style.pointerEvents = '';
    overlay.classList.remove('is-leaving', 'is-ready');
    overlay.removeAttribute('aria-hidden');
    root.classList.add('is-loading');
  }

  function enterReady(run) {
    if (run !== runGeneration || state !== 'loading') return;
    state = 'ready';
    clearTick();
    setProgress(100);
    overlay.classList.add('is-ready');
    if (quote && quoteText && !quote.classList.contains('is-visible')) {
      quoteText.textContent = "Traveler, you're here!";
      quote.classList.add('is-visible');
    }
    if (tapBtn && typeof tapBtn.focus === 'function') {
      try { tapBtn.focus({ preventScroll: true }); } catch {}
    }
    schedule(() => {
      if (run === runGeneration && state === 'ready' && !overlay.classList.contains('is-leaving')) finish(false);
    }, 950);
  }

  function finish(playChord, allowVoice = true) {
    if (state === 'done' || state === 'idle') return false;
    const run = runGeneration;
    state = 'done';
    isQuickSwitch = false;
    quickSwap = null;
    clearTick();
    clearScheduledTimers();
    document.removeEventListener('keydown', onLoaderKey);
    setProgress(100);

    if (playChord) {
      playSfx('enter');
      if (allowVoice && !replayVoicePlayed) playPaimonVoice('greet', true);
      replayVoicePlayed = true;
    }
    overlay.classList.remove('is-ready', 'is-quick-switch');
    overlay.classList.add('is-leaving');
    overlay.setAttribute('aria-hidden', 'true');
    root.classList.remove('is-loading');
    schedule(() => {
      if (run === runGeneration) {
        overlay.classList.remove('is-leaving');
        if (quote) quote.classList.remove('is-visible');
      }
    }, 540);
    return true;
  }

  function finishQuickSwitch(run) {
    if (run !== runGeneration || !isQuickSwitch) return false;
    clearTick();
    clearScheduledTimers();
    if (typeof quickSwap === 'function') quickSwap();
    quickSwap = null;
    isQuickSwitch = false;
    overlay.classList.remove('is-quick-switch');
    return finish(false, false);
  }

  function onLoaderKey(event) {
    if (state !== 'loading' && state !== 'ready') return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (isQuickSwitch) finishQuickSwitch(runGeneration);
      else finish(false, false);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isQuickSwitch) finishQuickSwitch(runGeneration);
      else if (state === 'loading') enterReady(runGeneration);
      else finish(true);
    }
  }

  function startLoader({ replay = false } = {}) {
    if (root.getAttribute('data-page') !== 'genshin' || prefersReducedMotion()) {
      if (replay && root.getAttribute('data-page') === 'genshin') {
        stopPaimonVoice();
        playSfx('enter');
        replayVoicePlayed = true;
        playPaimonVoice('greet', true);
      }
      return false;
    }

    clearTick();
    clearScheduledTimers();
    const run = ++runGeneration;
    state = 'loading';
    isQuickSwitch = false;
    quickSwap = null;
    replayVoicePlayed = false;
    lastLit = 0;
    revealOverlay();
    const tip = chooseTip();
    if (loreTitle) loreTitle.textContent = tip.title;
    if (loreText) loreText.textContent = tip.body;
    if (quote) quote.classList.remove('is-visible');
    document.removeEventListener('keydown', onLoaderKey);
    document.addEventListener('keydown', onLoaderKey);

    if (replay) {
      stopPaimonVoice();
      playSfx('enter');
      replayVoicePlayed = true;
      playPaimonVoice('greet', false);
    }

    setProgress(6);
    let value = 6;
    tickTimer = window.setInterval(() => {
      if (run !== runGeneration || state !== 'loading') return;
      value += value < 80 ? 9.5 : 7.5;
      if (value >= 100) enterReady(run);
      else setProgress(value);
    }, 75);
    schedule(() => { if (run === runGeneration && state === 'loading') enterReady(run); }, 2600);
    schedule(() => { if (run === runGeneration && (state === 'loading' || state === 'ready')) finish(false, false); }, 4200);
    return true;
  }

  function replayLoader() {
    if (root.getAttribute('data-page') !== 'genshin') return false;
    return startLoader({ replay: true });
  }

  function playTransition(onMidpoint) {
    if (prefersReducedMotion()) return false;
    if (state === 'loading' && !isQuickSwitch) return false;

    clearTick();
    clearScheduledTimers();
    const run = ++runGeneration;
    state = 'loading';
    isQuickSwitch = true;
    replayVoicePlayed = true;
    lastLit = 0;
    let swapped = false;
    quickSwap = () => {
      if (swapped) return;
      swapped = true;
      if (typeof onMidpoint === 'function') onMidpoint();
    };

    revealOverlay();
    overlay.classList.add('is-quick-switch');
    const tip = chooseTip();
    if (loreTitle) loreTitle.textContent = tip.title;
    if (loreText) loreText.textContent = tip.body;
    if (tipEl) tipEl.textContent = 'Returning to Teyvat Hub...';
    if (quote) quote.classList.remove('is-visible');
    document.removeEventListener('keydown', onLoaderKey);
    document.addEventListener('keydown', onLoaderKey);
    setProgress(8);

    stopPaimonVoice();
    playSfx('enter');
    playPaimonVoice('random', false);

    const startAt = Date.now();
    const sweepMs = 1180;
    tickTimer = window.setInterval(() => {
      if (run !== runGeneration || !isQuickSwitch) return;
      const fraction = Math.min(1, (Date.now() - startAt) / sweepMs);
      const eased = 1 - Math.pow(1 - fraction, 2.1);
      setProgress(8 + eased * 92);
      if (fraction >= 1) clearTick();
    }, 28);
    schedule(() => { if (run === runGeneration && isQuickSwitch && quickSwap) quickSwap(); }, 440);
    schedule(() => finishQuickSwitch(run), 1480);
    return true;
  }

  function stopLoader({ preserveRootLoading = false } = {}) {
    if (state !== 'loading' && state !== 'ready') return false;
    const run = ++runGeneration;
    state = 'done';
    isQuickSwitch = false;
    quickSwap = null;
    clearTick();
    clearScheduledTimers();
    document.removeEventListener('keydown', onLoaderKey);
    overlay.classList.remove('is-ready', 'is-quick-switch');
    overlay.classList.add('is-leaving');
    overlay.setAttribute('aria-hidden', 'true');
    if (!preserveRootLoading) root.classList.remove('is-loading');
    schedule(() => {
      if (run === runGeneration) overlay.classList.remove('is-leaving');
    }, 540);
    return true;
  }

  function onOverlayClick() {
    if (isQuickSwitch) {
      finishQuickSwitch(runGeneration);
      return;
    }
    if (state === 'ready') finish(true);
    else if (state === 'loading') enterReady(runGeneration);
  }

  if (tapBtn) tapBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (isQuickSwitch) finishQuickSwitch(runGeneration);
    else finish(true);
  });
  if (skipBtn) skipBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (isQuickSwitch) finishQuickSwitch(runGeneration);
    else finish(true);
  });
  overlay.addEventListener('click', onOverlayClick);

  window.__giReplayPaimonLoader = replayLoader;
  window.__giPlayPaimonTransition = playTransition;
  window.__giStopPaimonLoader = stopLoader;

  if (root.classList.contains('is-loading') && (root.getAttribute('data-init-page') || 'genshin') === 'genshin') {
    startLoader();
  } else if (root.classList.contains('is-loading') && root.getAttribute('data-page') !== 'genshin') {
    root.classList.remove('is-loading');
  }
})();
