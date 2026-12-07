/* ============================================================================
   PR #51: Audio-Synced Sakuga Impact Engine (Asta 10 Forms + Skirk 7 Lines)
   - Live audio synchronization via __giSyncSakugaAudio(audioEl, opts)
   - High-impact multi-stage Asta × Liebe anime/manga frames + sustained aura
   - Slower, silky, luminous Genshin 5★ Skirk Abyssal Rift voice impacts
   - Zero dependencies · GPU-composited · prefers-reduced-motion safe · Auto-cleanup
   ============================================================================ */
(function initSakugaImpactEngine() {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const isRm = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let wrap = null;
  let flashEl = null;
  let vigEl = null;
  let canvas = null;
  let ctx = null;
  let rafId = 0;
  let hardTimer = 0;
  let frameTimers = [];
  let activeGen = 0;
  let activeRun = null; // { gen, mode, key, startTs, durationMs, endingAt, audio, endPulseDone, onEnded, onMeta }

  const SHOCK_CLASSES = [
    'gi-shock-invert',
    'gi-shock-mono',
    'gi-shock-purple',
    'gi-shock-crimson',
    'gi-shock-cyan',
    'gi-shock-gold',
    'gi-shock-shake-sm',
    'gi-shock-shake-md',
    'gi-shock-shake-lg',
    'gi-shock-shake-xl'
  ];

  function ensureLayer() {
    if (wrap && canvas && flashEl && vigEl) return true;
    wrap = document.getElementById('gi-sakuga-layer');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'gi-sakuga-layer';
      wrap.className = 'gi-sakuga-layer';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.hidden = true;

      vigEl = document.createElement('div');
      vigEl.className = 'gi-sakuga-vignette';

      flashEl = document.createElement('div');
      flashEl.className = 'gi-sakuga-flash';

      canvas = document.createElement('canvas');
      canvas.className = 'gi-sakuga-canvas';

      wrap.appendChild(vigEl);
      wrap.appendChild(canvas);
      wrap.appendChild(flashEl);
      document.body.appendChild(wrap);
    } else {
      vigEl = wrap.querySelector('.gi-sakuga-vignette');
      if (!vigEl) {
        vigEl = document.createElement('div');
        vigEl.className = 'gi-sakuga-vignette';
        wrap.insertBefore(vigEl, wrap.firstChild);
      }
      flashEl = wrap.querySelector('.gi-sakuga-flash');
      canvas = wrap.querySelector('.gi-sakuga-canvas');
    }
    ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    return Boolean(ctx);
  }

  function detachAudioListeners(run) {
    if (!run || !run.audio) return;
    try {
      if (run.onMeta) {
        run.audio.removeEventListener('loadedmetadata', run.onMeta);
        run.audio.removeEventListener('durationchange', run.onMeta);
      }
      if (run.onEnded) {
        run.audio.removeEventListener('ended', run.onEnded);
        run.audio.removeEventListener('error', run.onEnded);
      }
    } catch {}
    run.audio = null;
  }

  function clearAll() {
    activeGen++;
    if (activeRun) {
      detachAudioListeners(activeRun);
      activeRun = null;
    }
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (hardTimer) {
      clearTimeout(hardTimer);
      hardTimer = 0;
    }
    frameTimers.forEach((t) => clearTimeout(t));
    frameTimers = [];
    const root = document.documentElement;
    root.classList.remove.apply(root.classList, SHOCK_CLASSES);
    if (flashEl) {
      flashEl.style.opacity = '0';
      flashEl.style.background = 'transparent';
    }
    if (vigEl) {
      vigEl.style.opacity = '0';
      vigEl.style.background = 'transparent';
    }
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (wrap) wrap.hidden = true;
  }

  function armHardTimer(gen, ms) {
    if (hardTimer) clearTimeout(hardTimer);
    const cap = Math.min(7200, Math.max(450, Math.round(ms)));
    hardTimer = setTimeout(() => {
      if (gen === activeGen) clearAll();
    }, cap);
  }

  // Schedule crisp frame-stepped impact beats (white, black, monochrome invert, purple, crimson, cyan, gold)
  function runCadence(gen, steps, shakeClass, shakeMs) {
    const root = document.documentElement;
    if (shakeClass) {
      root.classList.remove('gi-shock-shake-sm', 'gi-shock-shake-md', 'gi-shock-shake-lg', 'gi-shock-shake-xl');
      void root.offsetWidth;
      root.classList.add(shakeClass);
      frameTimers.push(setTimeout(() => {
        if (gen === activeGen) root.classList.remove(shakeClass);
      }, shakeMs || 460));
    }

    steps.forEach(([at, dur, bg, op, cls]) => {
      frameTimers.push(setTimeout(() => {
        if (gen !== activeGen) return;
        if (flashEl) {
          flashEl.style.background = bg;
          flashEl.style.opacity = String(op);
        }
        if (cls) root.classList.add(cls);
        frameTimers.push(setTimeout(() => {
          if (gen !== activeGen) return;
          if (flashEl && flashEl.style.background === bg) flashEl.style.opacity = '0';
          if (cls) root.classList.remove(cls);
        }, dur));
      }, at));
    });
  }

  // Sync the currently playing Sakuga/Skirk screen impact directly to a real <audio> voice line!
  window.__giSyncSakugaAudio = function syncSakugaAudio(audioEl, opts) {
    if (!audioEl || !activeRun || activeRun.gen !== activeGen) return;
    const run = activeRun;
    const gen = run.gen;
    const o = opts || {};
    const tailMs = typeof o.tailMs === 'number' ? o.tailMs : (run.mode === 'skirk' ? 520 : 340);
    const minMs = typeof o.minMs === 'number' ? o.minMs : run.minDur;
    const maxMs = typeof o.maxMs === 'number' ? o.maxMs : (run.mode === 'skirk' ? 5800 : 6200);
    const isChained = Boolean(o.chained);

    detachAudioListeners(run);
    run.audio = audioEl;

    const applyAudioDur = () => {
      if (gen !== activeGen || !activeRun) return;
      const d = audioEl.duration;
      if (!Number.isFinite(d) || d <= 0.1) return;
      const elapsed = (performance.now ? performance.now() : Date.now()) - run.startTs;
      const curTime = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
      const remMs = Math.max(0, (d - curTime) * 1000);
      const targetTotal = Math.max(minMs, Math.min(maxMs, elapsed + remMs + tailMs));
      if (targetTotal > run.durationMs || !isChained) {
        run.durationMs = Math.max(isChained ? run.durationMs : minMs, targetTotal);
        armHardTimer(gen, Math.max(500, run.durationMs - elapsed + 380));
      }
      // Schedule a punchy mid-line Sakuga aftershock beat on longer Asta battle cries!
      if (run.mode === 'asta' && !run.midPulseScheduled && !isRm() && remMs > 1250) {
        run.midPulseScheduled = true;
        const midDelay = Math.round(remMs * 0.52);
        frameTimers.push(setTimeout(() => {
          if (gen !== activeGen || !activeRun) return;
          const accent = run.accentFlash || 'rgba(220,38,38,.52)';
          runCadence(gen, [
            [0, 44, '#050207', 0.66, ''],
            [44, 48, '#ffffff', 0.72, 'gi-shock-invert'],
            [92, 95, accent, 0.85, run.accentCls || '']
          ], 'gi-shock-shake-md', 320);
        }, midDelay));
      }
    };

    const handleEnded = () => {
      if (gen !== activeGen || !activeRun) return;
      if (isChained) return; // wait for final clip in chain (e.g., Skirk line 4 Burst_04 -> Burst_05)
      const now = performance.now ? performance.now() : Date.now();
      const elapsed = now - run.startTs;
      const minKeep = Math.min(run.minDur, 1450);
      const closeIn = Math.max(tailMs, minKeep - elapsed);
      run.durationMs = Math.min(maxMs, elapsed + closeIn);
      // Crisp finishing flash right when Asta finishes shouting!
      if (run.mode === 'asta' && !run.endPulseDone && !isRm() && elapsed > 650) {
        run.endPulseDone = true;
        runCadence(gen, [
          [0, 42, '#ffffff', 0.52, ''],
          [42, 85, run.accentFlash || 'rgba(196,0,2,.38)', 0.72, '']
        ], 'gi-shock-shake-sm', 220);
      }
      armHardTimer(gen, closeIn + 260);
    };

    run.onMeta = applyAudioDur;
    run.onEnded = handleEnded;
    try {
      audioEl.addEventListener('loadedmetadata', applyAudioDur);
      audioEl.addEventListener('durationchange', applyAudioDur);
      audioEl.addEventListener('ended', handleEnded, { once: true });
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0.1) applyAudioDur();
    } catch {}
  };

  // ==========================================================================
  // Reusable High-DPI Canvas Primitives
  // ==========================================================================
  function easeOutCubic(t) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3); }
  function easeInOutQuad(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function drawSpeedlines(c, cx, cy, R, count, color, alpha, seed, innerFrac, thicknessScale) {
    if (alpha <= 0.005) return;
    const ts = thicknessScale || 1;
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(seed + i * 7.13) * 0.045;
      const w = (0.007 + Math.abs(Math.sin(seed * 2 + i * 3.7)) * 0.025) * ts;
      const r0 = R * ((innerFrac || 0.24) + Math.abs(Math.cos(i * 5.3 + seed)) * 0.28);
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R);
      c.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawJaggedBolt(c, x1, y1, x2, y2, segs, amp, color, width, alpha, seed) {
    if (alpha <= 0.005 || width <= 0.1) return;
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineJoin = 'miter';
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const j = Math.sin(seed * 13.7 + i * 9.31) * amp * (1 - Math.abs(t - 0.5) * 1.35);
      c.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
    }
    c.lineTo(x2, y2);
    c.stroke();
    c.restore();
  }

  function drawSlashBar(c, cx, cy, angle, len, thick, coreCol, glowCol, alpha, inkCol) {
    if (alpha <= 0.005 || thick <= 0.2) return;
    c.save();
    c.translate(cx, cy);
    c.rotate(angle);
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (inkCol) {
      c.fillStyle = inkCol;
      c.beginPath();
      c.moveTo(-len * 0.56, 0);
      c.quadraticCurveTo(0, -thick * 2.15, len * 0.56, 0);
      c.quadraticCurveTo(0, thick * 2.15, -len * 0.56, 0);
      c.fill();
    }
    if (glowCol) {
      c.fillStyle = glowCol;
      c.beginPath();
      c.moveTo(-len * 0.54, 0);
      c.quadraticCurveTo(0, -thick * 1.55, len * 0.54, 0);
      c.quadraticCurveTo(0, thick * 1.55, -len * 0.54, 0);
      c.fill();
    }
    c.fillStyle = coreCol;
    c.beginPath();
    c.moveTo(-len * 0.51, 0);
    c.quadraticCurveTo(0, -thick * 0.52, len * 0.51, 0);
    c.quadraticCurveTo(0, thick * 0.52, -len * 0.51, 0);
    c.fill();
    c.restore();
  }

  function drawInkSplatters(c, cx, cy, R, n, col, alpha, p, seed) {
    if (alpha <= 0.005) return;
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.fillStyle = col;
    const ep = easeOutCubic(p);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(i * 4.1 + seed) * 0.5;
      const dist = R * (0.14 + (0.45 + Math.abs(Math.sin(i * 9.7)) * 0.58) * ep);
      const rad = (2.8 + Math.abs(Math.cos(i * 6.3)) * 12) * (1 - p * 0.42);
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 0, rad * 2.4, rad * 0.55, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawEdgeAuraBolts(c, W, H, count, col1, col2, alpha, sec, seed) {
    if (alpha <= 0.005) return;
    const step = Math.floor(sec * 16);
    for (let i = 0; i < count; i++) {
      const side = i % 4;
      const u = (Math.sin(seed + i * 5.7 + step * 1.9) * 0.5 + 0.5);
      let x1, y1, x2, y2;
      const reach = Math.min(W, H) * (0.14 + (i % 3) * 0.06);
      if (side === 0) { x1 = u * W; y1 = 0; x2 = x1 + (0.5 - u) * 90; y2 = reach; }
      else if (side === 1) { x1 = W; y1 = u * H; x2 = W - reach; y2 = y1 + (0.5 - u) * 90; }
      else if (side === 2) { x1 = u * W; y1 = H; x2 = x1 + (0.5 - u) * 90; y2 = H - reach; }
      else { x1 = 0; y1 = u * H; x2 = reach; y2 = y1 + (0.5 - u) * 90; }
      drawJaggedBolt(c, x1, y1, x2, y2, 7, 22, i % 2 === 0 ? col1 : col2, i % 2 === 0 ? 4.2 : 2.2, alpha, seed + i + step * 3.1);
    }
  }

  function drawCrossStar(c, x, y, r, col, alpha) {
    if (alpha <= 0.005 || r <= 0.5) return;
    c.save();
    c.translate(x, y);
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.11, -r * 0.11, r, 0);
    c.quadraticCurveTo(r * 0.11, r * 0.11, 0, r);
    c.quadraticCurveTo(-r * 0.11, r * 0.11, -r, 0);
    c.quadraticCurveTo(-r * 0.11, -r * 0.11, 0, -r);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawPrismShards(c, cx, cy, R, n, fillCol, edgeA, edgeB, alpha, p, seed) {
    if (alpha <= 0.005) return;
    const ep = easeOutCubic(p);
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(seed + i * 2.9) * 0.24;
      const d = R * (0.09 + ep * (0.44 + (i % 5) * 0.13));
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d + p * p * 28;
      const sz = (11 + (i % 6) * 9.5) * (1 - p * 0.24);
      const tumble = Math.cos(p * (2.6 + (i % 3) * 0.9) + i);
      c.save();
      c.translate(x, y);
      c.rotate(a + ep * (i % 2 === 0 ? 1.35 : -1.35));
      c.scale(1, Math.max(0.28, Math.abs(tumble)));
      c.beginPath();
      c.moveTo(-sz, -sz * 0.36);
      c.lineTo(sz * 0.92, -sz * 0.14);
      c.lineTo(sz * 0.28, sz * 0.56);
      c.lineTo(-sz * 0.68, sz * 0.30);
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      c.strokeStyle = i % 2 === 0 ? edgeA : edgeB;
      c.lineWidth = 1.65;
      c.stroke();
      // Subtle diagonal specular glint inside glass facet
      c.fillStyle = 'rgba(255,255,255,' + (0.14 + Math.max(0, tumble) * 0.22).toFixed(2) + ')';
      c.beginPath();
      c.moveTo(-sz * 0.72, -sz * 0.22);
      c.lineTo(sz * 0.42, -sz * 0.08);
      c.lineTo(-sz * 0.15, sz * 0.22);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function startCanvasRun(meta, drawFn) {
    if (!ensureLayer()) return;
    const gen = activeGen;
    const dpr = Math.min(window.devicePixelRatio || 1, (window.innerWidth || 1280) < 769 ? 1.35 : 1.75);
    const W = Math.max(320, window.innerWidth || 1280);
    const H = Math.max(240, window.innerHeight || 720);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    wrap.hidden = false;

    const t0 = performance.now ? performance.now() : Date.now();
    const seed = (t0 % 997) * 0.13;
    activeRun = {
      gen,
      mode: meta.mode,
      key: meta.key,
      startTs: t0,
      durationMs: meta.dur,
      minDur: meta.minDur || meta.dur,
      accentFlash: meta.accentFlash || '',
      accentCls: meta.accentCls || '',
      midPulseScheduled: false,
      endPulseDone: false,
      audio: null,
      onMeta: null,
      onEnded: null
    };

    if (vigEl && meta.vigBg) {
      vigEl.style.background = meta.vigBg;
      vigEl.style.opacity = '1';
    }

    const tick = (now) => {
      if (gen !== activeGen || !activeRun) return;
      const cur = typeof now === 'number' ? now : Date.now();
      const elapsed = Math.max(0, cur - t0);
      const dur = Math.max(380, activeRun.durationMs);
      const p = Math.min(1, elapsed / dur);
      const sec = elapsed / 1000;

      // Smooth vignette sustain & release matched to live duration!
      if (vigEl && meta.vigBg) {
        const vigEnv = p < 0.08 ? p / 0.08 : (p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 0.72 + Math.sin(sec * (meta.mode === 'asta' ? 14 : 4.2)) * 0.16);
        vigEl.style.opacity = Math.max(0, Math.min(1, vigEnv)).toFixed(3);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawFn(ctx, W, H, p, sec, seed, dur);
      ctx.restore();

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        clearAll();
      }
    };
    rafId = requestAnimationFrame(tick);
    armHardTimer(gen, meta.dur + 420);
  }

  // ==========================================================================
  // A. 10 HIGH-IMPACT ASTA × LIEBE ANIME / MANGA SAKUGA SCREEN-SHOCK IMPACTS
  //    (Initial impact hit + sustained Anti-Magic aura synced to voice audio!)
  // ==========================================================================
  const ASTA_CADENCES = {
    grimoire: {
      dur: 1750, shake: 'gi-shock-shake-lg', shakeMs: 440,
      accentFlash: 'rgba(220,38,38,.52)', accentCls: 'gi-shock-crimson',
      vigBg: 'radial-gradient(ellipse 76% 70% at 50% 50%, transparent 32%, rgba(18,4,6,.56) 72%, rgba(185,28,28,.48) 100%)',
      steps: [
        [0, 62, '#020203', 0.96, ''],
        [62, 64, '#ffffff', 0.96, 'gi-shock-mono'],
        [126, 66, '#050507', 0.90, 'gi-shock-invert'],
        [192, 115, 'rgba(220,38,38,.52)', 1, 'gi-shock-crimson'],
        [307, 56, '#ffffff', 0.64, '']
      ]
    },
    meteorite: {
      dur: 1950, shake: 'gi-shock-shake-xl', shakeMs: 520,
      accentFlash: 'rgba(147,51,234,.58)', accentCls: 'gi-shock-purple',
      vigBg: 'radial-gradient(ellipse 72% 68% at 50% 50%, transparent 28%, rgba(28,8,52,.62) 70%, rgba(168,85,247,.52) 100%)',
      steps: [
        [0, 60, '#04020a', 0.96, ''],
        [60, 76, 'rgba(107,33,168,.88)', 1, 'gi-shock-purple'],
        [136, 58, '#ffffff', 0.96, 'gi-shock-invert'],
        [194, 54, '#05020a', 0.88, 'gi-shock-mono'],
        [248, 120, 'rgba(185,28,28,.56)', 1, 'gi-shock-purple']
      ]
    },
    divider: {
      dur: 1850, shake: 'gi-shock-shake-xl', shakeMs: 500,
      accentFlash: 'rgba(196,0,2,.60)', accentCls: 'gi-shock-crimson',
      vigBg: 'radial-gradient(ellipse 70% 72% at 50% 50%, transparent 28%, rgba(12,2,4,.68) 68%, rgba(220,38,38,.56) 100%)',
      steps: [
        [0, 64, '#000000', 0.98, 'gi-shock-invert'],
        [64, 58, '#ffffff', 0.96, 'gi-shock-mono'],
        [122, 52, '#000000', 0.92, 'gi-shock-invert'],
        [174, 130, 'rgba(196,0,2,.68)', 1, 'gi-shock-crimson']
      ]
    },
    dweller: {
      dur: 1750, shake: 'gi-shock-shake-lg', shakeMs: 420,
      accentFlash: 'rgba(56,189,248,.52)', accentCls: 'gi-shock-cyan',
      vigBg: 'radial-gradient(ellipse 74% 70% at 50% 50%, transparent 32%, rgba(12,20,46,.56) 72%, rgba(124,58,237,.46) 100%)',
      steps: [
        [0, 56, 'rgba(56,189,248,.66)', 1, 'gi-shock-cyan'],
        [56, 56, '#ffffff', 0.92, 'gi-shock-invert'],
        [112, 92, 'rgba(124,58,237,.66)', 1, 'gi-shock-purple'],
        [204, 60, '#e0f2fe', 0.65, 'gi-shock-cyan']
      ]
    },
    causality: {
      dur: 1900, shake: 'gi-shock-shake-lg', shakeMs: 460,
      accentFlash: 'rgba(147,51,234,.58)', accentCls: 'gi-shock-purple',
      vigBg: 'radial-gradient(ellipse 72% 70% at 50% 50%, transparent 28%, rgba(30,8,58,.64) 70%, rgba(192,132,252,.46) 100%)',
      steps: [
        [0, 72, 'rgba(76,29,149,.92)', 1, 'gi-shock-purple'],
        [72, 66, '#ffffff', 0.96, 'gi-shock-invert'],
        [138, 72, '#07030f', 0.88, 'gi-shock-mono'],
        [210, 110, 'rgba(147,51,234,.55)', 1, 'gi-shock-purple']
      ]
    },
    unite: {
      dur: 2250, shake: 'gi-shock-shake-xl', shakeMs: 620,
      accentFlash: 'rgba(196,0,2,.68)', accentCls: 'gi-shock-crimson',
      vigBg: 'radial-gradient(ellipse 68% 66% at 50% 50%, transparent 22%, rgba(10,2,14,.72) 66%, rgba(220,38,38,.64) 100%)',
      steps: [
        [0, 68, '#020104', 0.98, ''],
        [68, 62, '#ffffff', 0.98, 'gi-shock-invert'],
        [130, 72, 'rgba(126,34,206,.88)', 1, 'gi-shock-purple'],
        [202, 58, '#020203', 0.94, 'gi-shock-mono'],
        [260, 52, '#ffffff', 0.92, 'gi-shock-invert'],
        [312, 155, 'rgba(196,0,2,.68)', 1, 'gi-shock-crimson']
      ]
    },
    'true-union': {
      dur: 2350, shake: 'gi-shock-shake-xl', shakeMs: 640,
      accentFlash: 'rgba(220,38,38,.58)', accentCls: 'gi-shock-mono',
      vigBg: 'radial-gradient(ellipse 68% 66% at 50% 50%, transparent 22%, rgba(0,0,0,.78) 66%, rgba(255,255,255,.32) 100%)',
      steps: [
        [0, 56, '#ffffff', 0.98, 'gi-shock-mono'],
        [56, 56, '#000000', 0.98, 'gi-shock-invert'],
        [112, 52, '#ffffff', 0.96, 'gi-shock-mono'],
        [164, 58, '#040208', 0.96, 'gi-shock-invert'],
        [222, 48, '#ffffff', 0.92, 'gi-shock-mono'],
        [270, 140, 'rgba(220,38,38,.56)', 1, 'gi-shock-mono']
      ]
    },
    zetten: {
      dur: 2050, shake: 'gi-shock-shake-xl', shakeMs: 540,
      accentFlash: 'rgba(220,38,38,.70)', accentCls: 'gi-shock-crimson',
      vigBg: 'radial-gradient(ellipse 74% 66% at 50% 50%, transparent 26%, rgba(2,2,4,.76) 68%, rgba(220,38,38,.58) 100%)',
      steps: [
        [0, 155, '#020204', 0.98, 'gi-shock-mono'],
        [155, 68, '#ffffff', 1.0, 'gi-shock-invert'],
        [223, 52, '#000000', 0.90, 'gi-shock-invert'],
        [275, 130, 'rgba(220,38,38,.72)', 1, 'gi-shock-crimson']
      ]
    },
    equinox: {
      dur: 2300, shake: 'gi-shock-shake-xl', shakeMs: 600,
      accentFlash: 'rgba(168,85,247,.66)', accentCls: 'gi-shock-purple',
      vigBg: 'radial-gradient(ellipse 68% 66% at 50% 50%, transparent 24%, rgba(16,4,32,.72) 66%, rgba(168,85,247,.58) 100%)',
      steps: [
        [0, 60, '#090212', 0.96, 'gi-shock-purple'],
        [60, 62, '#ffffff', 0.98, 'gi-shock-invert'],
        [122, 74, 'rgba(168,85,247,.84)', 1, 'gi-shock-purple'],
        [196, 110, 'rgba(220,38,38,.64)', 1, 'gi-shock-crimson'],
        [306, 68, '#ffffff', 0.80, 'gi-shock-invert']
      ]
    },
    'wizard-king': {
      dur: 2350, shake: 'gi-shock-shake-lg', shakeMs: 520,
      accentFlash: 'rgba(250,204,21,.56)', accentCls: 'gi-shock-gold',
      vigBg: 'radial-gradient(ellipse 70% 68% at 50% 50%, transparent 26%, rgba(28,16,4,.52) 68%, rgba(245,158,11,.56) 100%)',
      steps: [
        [0, 68, '#ffffff', 0.98, 'gi-shock-gold'],
        [68, 76, 'rgba(245,158,11,.68)', 1, 'gi-shock-gold'],
        [144, 58, '#080506', 0.82, 'gi-shock-invert'],
        [202, 60, '#ffffff', 0.88, 'gi-shock-gold'],
        [262, 145, 'rgba(254,240,138,.58)', 1, '']
      ]
    }
  };

  window.__giAstaSakugaImpact = function triggerAstaSakuga(kind, opts) {
    const k = ASTA_CADENCES[kind] ? kind : 'unite';
    const cfg = ASTA_CADENCES[k];
    const o = opts || {};
    const targetDur = (typeof o.durationMs === 'number' && o.durationMs >= 450)
      ? Math.min(6200, o.durationMs)
      : cfg.dur;
    clearAll();

    if (isRm()) {
      if (!ensureLayer()) return;
      wrap.hidden = false;
      flashEl.style.background = k === 'wizard-king' ? 'rgba(245,158,11,.24)' : 'rgba(220,38,38,.22)';
      flashEl.style.opacity = '1';
      armHardTimer(activeGen, 320);
      return;
    }

    const gen = activeGen;
    const isMob = (window.innerWidth || 1280) < 769;
    const linesN = isMob ? 42 : 84;
    runCadence(gen, cfg.steps, cfg.shake, cfg.shakeMs);

    startCanvasRun({
      mode: 'asta',
      key: k,
      dur: targetDur,
      minDur: Math.min(targetDur, cfg.dur),
      accentFlash: cfg.accentFlash,
      accentCls: cfg.accentCls,
      vigBg: cfg.vigBg
    }, (c, W, H, p, sec, seed) => {
      const cx = W * 0.5, cy = H * 0.5, R = Math.hypot(W, H) * 0.68;
      // Two-envelope anime timing:
      //  - hit: explosive first 0.9s detonation
      //  - sustain: alive crackling aura holding all the way while Asta speaks, then releasing gracefully!
      const hit = Math.max(0, 1 - Math.pow(Math.min(1, sec / 0.95), 1.35));
      const sustain = p < 0.08 ? p / 0.08 : (p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1);
      const pulse = 0.72 + Math.sin(sec * 18) * 0.28;
      const hitP = Math.min(1, sec / 1.05);

      if (k === 'grimoire') {
        drawSpeedlines(c, cx, cy, R, linesN, sec < 0.18 ? '#050507' : '#ffffff', sustain * (0.28 + hit * 0.56), seed + Math.floor(sec * 12), 0.24, 1.15);
        drawEdgeAuraBolts(c, W, H, isMob ? 6 : 12, '#090608', '#dc2626', sustain * 0.68 * pulse, sec, seed);
        drawInkSplatters(c, cx, cy, R * 0.92, isMob ? 28 : 54, '#050507', hit * 0.94, hitP, seed);
        drawInkSplatters(c, cx, cy, R * 0.75, isMob ? 14 : 28, '#dc2626', hit * 0.84, Math.min(1, hitP * 1.15), seed + 3);
        drawSlashBar(c, cx, cy, -0.52, R * 2.2, 66 * hit + 14 * sustain * pulse, '#ffffff', 'rgba(220,38,38,.78)', Math.max(hit, sustain * 0.35), 'rgba(0,0,0,.78)');
      } else if (k === 'meteorite') {
        drawSpeedlines(c, cx, cy, R, linesN, sec < 0.28 ? '#a855f7' : '#dc2626', sustain * (0.34 + hit * 0.52), seed + sec * 7, 0.16, 1.25);
        drawEdgeAuraBolts(c, W, H, isMob ? 8 : 14, '#a855f7', '#dc2626', sustain * 0.78 * pulse, sec, seed + 2);
        for (let i = 0; i < 5; i++) {
          const rr = R * ((sec * 0.85 + i * 0.18) % 0.92);
          c.save();
          c.strokeStyle = i % 2 === 0 ? 'rgba(192,132,252,' + (sustain * 0.72) + ')' : 'rgba(220,38,38,' + (sustain * 0.68) + ')';
          c.lineWidth = (9 - i) * (0.4 + hit * 0.7);
          c.beginPath(); c.arc(cx, cy, rr, sec * 5.2 + i, sec * 5.2 + i + Math.PI * 1.35); c.stroke();
          c.restore();
        }
        drawSlashBar(c, cx, cy, -0.68, R * 2.4, 92 * hit + 16 * sustain, '#ffffff', 'rgba(147,51,234,.92)', Math.max(hit, sustain * 0.4), '#040108');
        for (let b = 0; b < (isMob ? 5 : 10); b++) {
          const a = -0.68 + (b - 4.5) * 0.12;
          drawJaggedBolt(c, cx - Math.cos(a) * R, cy - Math.sin(a) * R, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 13, 38, b % 2 ? '#e879f9' : '#09070f', 4.4 * hit + 1.4, Math.max(hit, sustain * 0.35), seed + b + sec * 18);
        }
      } else if (k === 'divider') {
        const gap = Math.sin(Math.min(1, hitP * 2.2) * Math.PI * 0.5) * (isMob ? 34 : 68) * hit;
        if (hit > 0.05) {
          c.fillStyle = 'rgba(0,0,0,' + (hit * 0.76) + ')';
          c.fillRect(0, 0, cx - gap * 0.5, H);
          c.fillRect(cx + gap * 0.5, 0, cx - gap * 0.5, H);
        }
        drawSpeedlines(c, cx, cy, R, linesN, '#dc2626', sustain * 0.42, seed + Math.floor(sec * 10), 0.28, 1.1);
        drawSlashBar(c, cx, cy, Math.PI * 0.5, H * 1.6, 118 * hit + 20 * sustain * pulse, '#ffffff', 'rgba(220,38,38,.96)', Math.max(hit, sustain * 0.45), '#000000');
        drawEdgeAuraBolts(c, W, H, isMob ? 6 : 12, '#ef4444', '#000000', sustain * 0.72 * pulse, sec, seed);
        drawInkSplatters(c, cx, cy, R * 0.9, isMob ? 24 : 48, '#dc2626', hit * 0.9, hitP, seed);
      } else if (k === 'dweller') {
        for (let i = 0; i < 4; i++) {
          const ox = (i - 1.5) * (isMob ? 32 : 66);
          c.save();
          c.strokeStyle = i === 1 ? 'rgba(255,255,255,' + (sustain * 0.88) + ')' : (i % 2 === 0 ? 'rgba(56,189,248,' + (sustain * 0.85) + ')' : 'rgba(167,139,250,' + (sustain * 0.85) + ')');
          c.lineWidth = (28 - i * 4) * (0.3 + hit * 0.85);
          c.lineCap = 'round';
          c.beginPath();
          c.arc(cx + ox + hitP * 220, cy, Math.min(W, H) * (0.32 + hitP * 0.30), Math.PI * 0.66, Math.PI * 1.34);
          c.stroke();
          c.restore();
        }
        drawSpeedlines(c, cx, cy, R, Math.round(linesN * 0.8), '#7dd3fc', sustain * (0.28 + hit * 0.45), seed + Math.floor(sec * 9), 0.30, 1.1);
        drawEdgeAuraBolts(c, W, H, isMob ? 6 : 10, '#38bdf8', '#a855f7', sustain * 0.65 * pulse, sec, seed + 5);
      } else if (k === 'causality') {
        for (let i = 0; i < 6; i++) {
          const rr = R * ((0.10 + sec * 0.42 + i * 0.16) % 0.95);
          c.save();
          c.strokeStyle = i % 2 === 0 ? 'rgba(192,132,252,' + (sustain * 0.84) + ')' : 'rgba(255,255,255,' + (sustain * 0.66) + ')';
          c.lineWidth = (7.5 - i * 0.8) * (0.4 + hit * 0.7);
          c.setLineDash([20, 10 + p * 34]);
          c.beginPath(); c.arc(cx, cy, rr, sec * (i % 2 ? 1.8 : -1.8), sec * (i % 2 ? 1.8 : -1.8) + Math.PI * 2); c.stroke();
          c.restore();
        }
        drawPrismShards(c, cx, cy, R * 0.92, isMob ? 18 : 34, 'rgba(107,33,168,.82)', '#f5d0fe', '#ffffff', hit * 0.92, hitP, seed);
        drawEdgeAuraBolts(c, W, H, isMob ? 6 : 12, '#c084fc', '#090312', sustain * 0.72 * pulse, sec, seed);
      } else if (k === 'unite') {
        // MASSIVE Devil Union multi-color anime sakuga eclipse + sustained crackling aura!
        const phaseCol = sec < 0.20 ? '#ffffff' : (sec < 0.44 ? '#a855f7' : (Math.floor(sec * 12) % 2 === 0 ? '#050206' : '#dc2626'));
        drawSpeedlines(c, cx, cy, R, linesN + 12, phaseCol, sustain * (0.38 + hit * 0.54), seed + Math.floor(sec * 14), 0.14, 1.35);
        const er = Math.min(W, H) * (0.16 + easeOutCubic(hitP) * 0.40 + Math.sin(sec * 12) * 0.015);
        c.save();
        c.strokeStyle = 'rgba(220,38,38,' + (sustain * 0.92) + ')';
        c.lineWidth = (18 * hit + 6 * sustain) * pulse;
        c.beginPath(); c.arc(cx, cy, er, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(192,132,252,' + (sustain * 0.84) + ')';
        c.lineWidth = 7 * hit + 2.5;
        c.beginPath(); c.arc(cx, cy, er * 1.24, 0, Math.PI * 2); c.stroke();
        c.restore();
        drawSlashBar(c, cx, cy, -0.45, R * 2.3, 96 * hit + 18 * sustain * pulse, '#ffffff', 'rgba(196,0,2,.94)', Math.max(hit, sustain * 0.42), '#000000');
        drawSlashBar(c, cx, cy, 0.45, R * 2.3, 82 * hit + 14 * sustain * pulse, '#ffffff', 'rgba(147,51,234,.90)', Math.max(hit * 0.94, sustain * 0.36), '#000000');
        drawEdgeAuraBolts(c, W, H, isMob ? 8 : 16, '#ef4444', '#000000', sustain * 0.88 * pulse, sec, seed);
        for (let b = 0; b < (isMob ? 6 : 12); b++) {
          const a = (b / (isMob ? 6 : 12)) * Math.PI * 2 + sec * 0.8;
          drawJaggedBolt(c, cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 11, 42, b % 2 === 0 ? '#ef4444' : '#a855f7', 5.4 * hit + 1.5, Math.max(hit, sustain * 0.28), seed + b + sec * 18);
        }
      } else if (k === 'true-union') {
        const isWhite = Math.floor(sec * 16) % 2 === 0;
        drawSpeedlines(c, cx, cy, R, linesN + 18, isWhite ? '#000000' : '#ffffff', sustain * (0.42 + hit * 0.52), seed + Math.floor(sec * 16), 0.12, 1.4);
        for (let h = 0; h < 5; h++) {
          const a = -Math.PI * 0.5 + (h - 2) * 0.42;
          drawSlashBar(c, cx + Math.cos(a) * R * 0.28, cy + Math.sin(a) * R * 0.28, a, R * 1.45, 52 * hit + 14 * sustain, isWhite ? '#ffffff' : '#050507', isWhite ? '#000000' : '#dc2626', Math.max(hit, sustain * 0.44));
        }
        drawEdgeAuraBolts(c, W, H, isMob ? 8 : 16, '#ffffff', '#000000', sustain * 0.88, sec, seed + 4);
        drawInkSplatters(c, cx, cy, R, isMob ? 28 : 58, isWhite ? '#000000' : '#ffffff', hit * 0.94, hitP, seed);
      } else if (k === 'zetten') {
        if (sec < 0.16) {
          c.fillStyle = 'rgba(2,2,4,.96)';
          c.fillRect(0, 0, W, H);
          const span = Math.min(1, sec / 0.09) * W * 1.15;
          c.fillStyle = '#ffffff';
          c.fillRect(cx - span * 0.5, cy - 2.5, span, 5);
        } else {
          const q = Math.min(1, (sec - 0.16) / 0.95);
          const qf = Math.max(0, 1 - Math.pow(q, 1.3));
          drawSlashBar(c, cx, cy, -0.055, W * 1.55, 148 * qf + 22 * sustain * pulse, '#ffffff', 'rgba(220,38,38,.98)', Math.max(qf, sustain * 0.48), '#000000');
          drawSpeedlines(c, cx, cy, R, linesN, '#ffffff', sustain * (0.28 + qf * 0.52), seed + Math.floor(sec * 12), 0.18, 1.2);
          drawEdgeAuraBolts(c, W, H, isMob ? 6 : 12, '#dc2626', '#ffffff', sustain * 0.78 * pulse, sec, seed);
          drawInkSplatters(c, cx, cy, R * 0.95, isMob ? 22 : 42, '#050507', qf * 0.92, q, seed);
        }
      } else if (k === 'equinox') {
        drawSpeedlines(c, cx, cy, R, linesN + 8, '#c084fc', sustain * (0.36 + hit * 0.48), seed + Math.floor(sec * 12), 0.16, 1.25);
        drawSlashBar(c, cx, cy, 0, R * 2.4, 112 * hit + 18 * sustain * pulse, '#ffffff', 'rgba(147,51,234,.95)', Math.max(hit, sustain * 0.44), '#090212');
        drawSlashBar(c, cx, cy, Math.PI * 0.5, R * 2.4, 112 * hit + 18 * sustain * pulse, '#ffffff', 'rgba(220,38,38,.92)', Math.max(hit, sustain * 0.44), '#090212');
        drawSlashBar(c, cx, cy, Math.PI * 0.25, R * 1.9, 48 * hit + 8 * sustain, '#fef08a', 'rgba(168,85,247,.8)', Math.max(hit * 0.9, sustain * 0.3));
        drawSlashBar(c, cx, cy, -Math.PI * 0.25, R * 1.9, 48 * hit + 8 * sustain, '#fef08a', 'rgba(220,38,38,.8)', Math.max(hit * 0.9, sustain * 0.3));
        drawPrismShards(c, cx, cy, R, isMob ? 18 : 34, 'rgba(15,6,28,.85)', '#e9d5ff', '#f87171', hit * 0.88, hitP, seed);
        drawEdgeAuraBolts(c, W, H, isMob ? 8 : 14, '#c084fc', '#ef4444', sustain * 0.82 * pulse, sec, seed);
      } else if (k === 'wizard-king') {
        drawSpeedlines(c, cx, cy, R, linesN + 8, '#fde047', sustain * (0.34 + hit * 0.50), seed + sec * 3, 0.16, 1.2);
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * (0.38 + hitP * 0.62));
        g.addColorStop(0, 'rgba(255,255,255,' + (hit * 0.92 + sustain * 0.18) + ')');
        g.addColorStop(0.32, 'rgba(250,204,21,' + (hit * 0.68 + sustain * 0.24) + ')');
        g.addColorStop(0.68, 'rgba(220,38,38,' + (sustain * 0.24) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        for (let r = 0; r < 3; r++) {
          c.save();
          c.strokeStyle = 'rgba(254,240,138,' + (sustain * (0.85 - r * 0.2)) + ')';
          c.lineWidth = (10 - r * 2.5) * (0.4 + hit * 0.7);
          c.beginPath(); c.arc(cx, cy, R * ((0.12 + sec * 0.42 + r * 0.26) % 0.95), 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        drawPrismShards(c, cx, cy, R * 0.95, isMob ? 18 : 32, 'rgba(254,240,138,.82)', '#ffffff', '#f59e0b', hit * 0.88, hitP, seed);
        drawEdgeAuraBolts(c, W, H, isMob ? 6 : 12, '#fde047', '#dc2626', sustain * 0.68 * pulse, sec, seed);
      }
    });

    if (o.audio) window.__giSyncSakugaAudio(o.audio, o);
  };

  // ==========================================================================
  // B. 7 REFINED, SLOWER, ETHEREAL SKIRK ABYSSAL RIFT VOICE IMPACTS (0..6)
  //    (Silk-smooth Genshin 5★ cinematic pacing + live Wiki .ogg voice sync!)
  // ==========================================================================
  const SKIRK_PROFILES = [
    {
      id: 'abyss-collapse', name: 'Abyssal Collapse', palette: 'BLACK · VIOLET · CYAN', dur: 2450,
      shake: 'gi-shock-shake-md',
      vigBg: 'radial-gradient(ellipse 74% 68% at 50% 50%, transparent 30%, rgba(12,10,40,.62) 72%, rgba(91,33,182,.52) 100%)',
      steps: [
        [0, 110, '#02030b', 0.84, ''],
        [110, 120, 'rgba(76,29,149,.62)', 1, 'gi-shock-purple'],
        [230, 72, '#e0f7ff', 0.68, 'gi-shock-invert'],
        [302, 180, 'rgba(56,189,248,.28)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'star-extinguish', name: 'Supernova Extinguish', palette: 'WHITE · MONO · INDIGO', dur: 2600,
      shake: 'gi-shock-shake-sm',
      vigBg: 'radial-gradient(ellipse 76% 72% at 50% 50%, transparent 32%, rgba(7,9,28,.66) 72%, rgba(99,102,241,.46) 100%)',
      steps: [
        [0, 110, '#f8fbff', 0.88, 'gi-shock-mono'],
        [110, 115, '#03040f', 0.86, 'gi-shock-invert'],
        [225, 220, 'rgba(99,102,241,.34)', 1, 'gi-shock-purple']
      ]
    },
    {
      id: 'paradigm-invert', name: 'Paradigm Inversion', palette: 'INVERT · CYAN · PURPLE', dur: 2450,
      shake: 'gi-shock-shake-md',
      vigBg: 'radial-gradient(ellipse 74% 70% at 50% 50%, transparent 30%, rgba(16,12,48,.62) 72%, rgba(125,211,252,.44) 100%)',
      steps: [
        [0, 95, 'rgba(125,211,252,.48)', 1, 'gi-shock-invert'],
        [95, 110, 'rgba(107,33,168,.64)', 1, 'gi-shock-purple'],
        [205, 76, '#f0f9ff', 0.72, 'gi-shock-invert'],
        [281, 180, '#040615', 0.56, 'gi-shock-cyan']
      ]
    },
    {
      id: 'extinction-eclipse', name: 'Extinction Eclipse', palette: 'TWIN-BEAT ECLIPSE', dur: 3100,
      shake: 'gi-shock-shake-lg',
      vigBg: 'radial-gradient(ellipse 70% 68% at 50% 50%, transparent 26%, rgba(18,6,42,.68) 70%, rgba(192,132,252,.52) 100%)',
      steps: [
        [0, 105, 'rgba(88,28,135,.72)', 1, 'gi-shock-purple'],
        [105, 76, '#f0f9ff', 0.78, 'gi-shock-invert'],
        [440, 110, '#03020a', 0.84, ''],
        [550, 115, 'rgba(192,132,252,.64)', 1, 'gi-shock-purple'],
        [665, 190, 'rgba(125,211,252,.32)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'void-erase', name: 'Void Erasure', palette: 'WHITEOUT · DEEP INDIGO', dur: 2250,
      shake: 'gi-shock-shake-sm',
      vigBg: 'radial-gradient(ellipse 76% 72% at 50% 50%, transparent 34%, rgba(6,10,34,.60) 74%, rgba(56,189,248,.42) 100%)',
      steps: [
        [0, 115, '#f0f9ff', 0.88, ''],
        [115, 86, '#05071a', 0.78, 'gi-shock-invert'],
        [201, 78, '#ffffff', 0.58, 'gi-shock-mono'],
        [279, 170, 'rgba(56,189,248,.30)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'sky-rend', name: 'Dimensional Sky-Rend', palette: 'BLACK · ELECTRIC RIFT', dur: 2350,
      shake: 'gi-shock-shake-md',
      vigBg: 'radial-gradient(ellipse 72% 70% at 50% 50%, transparent 28%, rgba(4,7,24,.68) 70%, rgba(139,92,246,.50) 100%)',
      steps: [
        [0, 145, '#02040e', 0.88, ''],
        [145, 84, '#e0f2fe', 0.84, 'gi-shock-invert'],
        [229, 195, 'rgba(139,92,246,.42)', 1, 'gi-shock-purple']
      ]
    },
    {
      id: 'blade-dance', name: 'Seven-Phase Blade Dance', palette: 'CYAN · WHITE · VIOLET', dur: 2450,
      shake: 'gi-shock-shake-md',
      vigBg: 'radial-gradient(ellipse 74% 70% at 50% 50%, transparent 30%, rgba(8,14,38,.60) 72%, rgba(56,189,248,.48) 100%)',
      steps: [
        [0, 62, 'rgba(56,189,248,.42)', 1, 'gi-shock-cyan'],
        [155, 62, '#ffffff', 0.68, 'gi-shock-invert'],
        [310, 68, 'rgba(168,85,247,.50)', 1, 'gi-shock-purple'],
        [465, 72, '#e0f2fe', 0.74, 'gi-shock-cyan']
      ]
    }
  ];

  window.__giSkirkImpactProfiles = SKIRK_PROFILES;

  window.__giSkirkVoiceImpact = function triggerSkirkVoiceImpact(idx, opts) {
    const i = ((Number(idx) || 0) % SKIRK_PROFILES.length + SKIRK_PROFILES.length) % SKIRK_PROFILES.length;
    const cfg = SKIRK_PROFILES[i];
    const o = opts || {};
    const targetDur = (typeof o.durationMs === 'number' && o.durationMs >= 600)
      ? Math.min(5800, o.durationMs)
      : cfg.dur;
    clearAll();

    if (isRm()) {
      if (!ensureLayer()) return;
      wrap.hidden = false;
      flashEl.style.background = 'rgba(125,211,252,.22)';
      flashEl.style.opacity = '1';
      armHardTimer(activeGen, 320);
      return;
    }

    const gen = activeGen;
    const isMob = (window.innerWidth || 1280) < 769;
    runCadence(gen, cfg.steps, cfg.shake, 460);

    startCanvasRun({
      mode: 'skirk',
      key: cfg.id,
      dur: targetDur,
      minDur: Math.min(targetDur, cfg.dur),
      vigBg: cfg.vigBg
    }, (c, W, H, p, sec, seed) => {
      const cx = W * 0.5, cy = H * 0.5, R = Math.hypot(W, H) * 0.66;
      // Graceful silky breathing envelope: crisp arrival -> ethereal floating sustain -> whisper-soft dissolve
      const rise = Math.min(1, p / 0.10);
      const release = p > 0.66 ? Math.pow(Math.max(0, (1 - p) / 0.34), 1.45) : 1;
      const env = easeOutCubic(rise) * release;
      const slowP = easeInOutQuad(p);

      // Ambient drifting abyssal 4-point star dust common across all 7 profiles (subtle luxury cohesion)
      const starN = isMob ? 12 : 24;
      for (let s = 0; s < starN; s++) {
        const a = (s / starN) * Math.PI * 2 + sec * (0.14 + (s % 3) * 0.05) + seed;
        const dist = R * (0.16 + ((s * 0.19 + p * 0.28) % 0.72));
        const tw = 0.45 + Math.sin(sec * 5.2 + s * 2.1) * 0.55;
        drawCrossStar(c, cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, (3.2 + (s % 4) * 2.6) * tw, s % 3 === 0 ? '#e0f2fe' : (s % 3 === 1 ? '#d8b4fe' : '#7dd3fc'), env * 0.62 * tw);
      }

      if (i === 0) {
        // Abyssal Collapse: slow majestic indigo-violet singularity + orbiting glass prism shards
        const rr = R * Math.max(0.08, 0.72 * (1 - slowP * 0.68));
        const g = c.createRadialGradient(cx, cy, rr * 0.05, cx, cy, rr);
        g.addColorStop(0, 'rgba(3,2,12,' + (env * 0.82) + ')');
        g.addColorStop(0.14, 'rgba(224,242,254,' + (env * 0.88) + ')');
        g.addColorStop(0.36, 'rgba(139,92,246,' + (env * 0.58) + ')');
        g.addColorStop(0.74, 'rgba(12,18,52,' + (env * 0.34) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.save();
        c.translate(cx, cy); c.rotate(sec * 0.85);
        c.strokeStyle = 'rgba(125,211,252,' + (env * 0.82) + ')'; c.lineWidth = 2.4;
        c.beginPath(); c.arc(0, 0, rr * 0.34, 0, Math.PI * 1.45); c.stroke();
        c.strokeStyle = 'rgba(216,180,254,' + (env * 0.76) + ')'; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, rr * 0.44, Math.PI, Math.PI * 2.3); c.stroke();
        c.restore();
        drawPrismShards(c, cx, cy, R * 0.92, isMob ? 16 : 30, 'rgba(11,16,38,.78)', '#7dd3fc', '#d8b4fe', env * 0.88, p * 0.85, seed);
        drawSlashBar(c, cx, cy, -0.22, W * 1.38, 42 * env * (1 - p * 0.55), '#ffffff', 'rgba(139,92,246,.78)', env * 0.92, 'rgba(4,2,14,.65)');
      } else if (i === 1) {
        // Another star goes out: luminous supernova diamond cross slowly dimming into a lone white star
        const span = R * (1.95 - slowP * 1.25);
        drawSlashBar(c, cx, cy, 0, span, 52 * env * (1 - p * 0.45), '#ffffff', 'rgba(165,180,252,.78)', env);
        drawSlashBar(c, cx, cy, Math.PI * 0.5, span, 52 * env * (1 - p * 0.45), '#ffffff', 'rgba(125,211,252,.78)', env);
        drawSlashBar(c, cx, cy, Math.PI * 0.25, span * 0.48, 18 * env, '#ffffff', 'rgba(192,132,252,.55)', env * 0.72);
        drawSlashBar(c, cx, cy, -Math.PI * 0.25, span * 0.48, 18 * env, '#ffffff', 'rgba(125,211,252,.55)', env * 0.72);
        drawCrossStar(c, cx, cy, Math.min(W, H) * (0.24 * (1 - slowP * 0.72) + 0.02), '#ffffff', env * 0.96);
        c.save();
        c.strokeStyle = 'rgba(224,231,255,' + (env * 0.58) + ')'; c.lineWidth = 2.2;
        c.beginPath(); c.arc(cx, cy, Math.min(W, H) * (0.08 + slowP * 0.52), 0, Math.PI * 2); c.stroke();
        c.restore();
      } else if (i === 2) {
        // Paradigm shift: graceful counter-rotating Seven-Shifting Serpent astrolabe rings + vertical seam
        for (let r = 0; r < 4; r++) {
          c.save();
          c.translate(cx, cy);
          c.rotate((r % 2 === 0 ? 1 : -1) * sec * (0.68 + r * 0.18) + r * 0.7);
          c.strokeStyle = r % 2 === 1 ? 'rgba(192,132,252,' + (env * 0.88) + ')' : 'rgba(125,211,252,' + (env * 0.85) + ')';
          c.lineWidth = (7 - r * 1.2) * env;
          c.setLineDash(r === 0 ? [] : [48, 22]);
          const rx = Math.min(W, H) * (0.18 + r * 0.11 + slowP * 0.14);
          const ry = rx * (0.62 + (r % 2) * 0.18);
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        drawSlashBar(c, cx, cy, Math.PI * 0.5, H * 1.48, 36 * env, '#ffffff', 'rgba(168,85,247,.82)', env * 0.9, 'rgba(4,4,18,.6)');
      } else if (i === 3) {
        // Power... Mine to wield (twin-beat Havoc: Extinction eclipse!)
        const isSecondBeat = sec >= 0.44;
        const beatT = isSecondBeat ? Math.min(1, (sec - 0.44) / 1.45) : Math.min(1, sec / 0.44);
        const bf = Math.max(0, 1 - beatT);
        drawSpeedlines(c, cx, cy, R, isMob ? 28 : 54, isSecondBeat ? '#7dd3fc' : '#c084fc', env * (0.25 + bf * 0.42), seed + (isSecondBeat ? 9 : 0), 0.24, 0.9);
        for (let b = 0; b < (isMob ? 5 : 9); b++) {
          const a = (b / (isMob ? 5 : 9)) * Math.PI * 2 + sec * 0.55;
          drawJaggedBolt(c, cx, cy, cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92, 12, 28, b % 2 ? '#e879f9' : '#bae6fd', 3.4 * env, env * 0.78, seed + b + Math.floor(sec * 10));
        }
        c.save();
        c.strokeStyle = 'rgba(255,255,255,' + (env * (0.42 + bf * 0.55)) + ')';
        c.lineWidth = 8 * bf + 2.5;
        c.beginPath(); c.arc(cx, cy, Math.min(W, H) * (0.11 + easeOutCubic(beatT) * 0.54), 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(192,132,252,' + (env * 0.72) + ')';
        c.lineWidth = 3;
        c.beginPath(); c.arc(cx, cy, Math.min(W, H) * (0.18 + slowP * 0.36), 0, Math.PI * 2); c.stroke();
        c.restore();
      } else if (i === 4) {
        // Annihilated: nested rotating diamond void seals + serene glass erasure
        c.save();
        c.translate(cx, cy);
        c.rotate(Math.PI * 0.25 + slowP * 0.18);
        const s = Math.min(W, H) * (0.14 + slowP * 0.68);
        c.strokeStyle = 'rgba(224,242,254,' + (env * 0.92) + ')';
        c.lineWidth = 10 * env;
        c.strokeRect(-s * 0.5, -s * 0.5, s, s);
        c.strokeStyle = 'rgba(139,92,246,' + (env * 0.80) + ')';
        c.lineWidth = 4 * env;
        c.strokeRect(-s * 0.68, -s * 0.68, s * 1.36, s * 1.36);
        c.strokeStyle = 'rgba(56,189,248,' + (env * 0.58) + ')';
        c.lineWidth = 2 * env;
        c.strokeRect(-s * 0.84, -s * 0.84, s * 1.68, s * 1.68);
        c.restore();
        drawPrismShards(c, cx, cy, R * 0.92, isMob ? 14 : 26, 'rgba(224,242,254,.55)', '#7dd3fc', '#a78bfa', env * 0.78, p * 0.82, seed);
      } else if (i === 5) {
        // Merciless: razor corner-to-corner electric dimensional sky-rend shimmering open!
        const wScale = env * (0.55 + Math.sin(sec * 8) * 0.12 + (1 - Math.min(1, sec / 0.7)) * 0.45);
        drawJaggedBolt(c, 0, H * 0.84, W, H * 0.16, 24, 44 * wScale, 'rgba(4,3,16,.92)', 36 * wScale, env, seed);
        drawJaggedBolt(c, 0, H * 0.84, W, H * 0.16, 24, 40 * wScale, 'rgba(139,92,246,.92)', 22 * wScale, env, seed);
        drawJaggedBolt(c, 0, H * 0.84, W, H * 0.16, 24, 30 * wScale, '#7dd3fc', 10 * wScale, env, seed + 1.1);
        drawJaggedBolt(c, 0, H * 0.84, W, H * 0.16, 24, 20 * wScale, '#ffffff', 4 * wScale, env, seed + 1.1);
        drawPrismShards(c, cx, cy, R * 0.88, isMob ? 16 : 28, 'rgba(15,23,42,.82)', '#c4b5fd', '#7dd3fc', env * 0.88, p * 0.85, seed);
      } else {
        // Fearless: 7 fluid alternating cross-slashes gliding gracefully across the viewport!
        const slashes = [
          [0.00, -0.58, 0.34, 0.42, '#7dd3fc'],
          [0.08,  0.48, 0.65, 0.36, '#c084fc'],
          [0.16, -0.18, 0.50, 0.58, '#e0f2fe'],
          [0.24,  0.74, 0.41, 0.48, '#38bdf8'],
          [0.32, -0.44, 0.56, 0.50, '#a855f7'],
          [0.41,  0.22, 0.48, 0.40, '#7dd3fc'],
          [0.50, -0.06, 0.50, 0.50, '#d8b4fe']
        ];
        slashes.forEach(([st, ang, fx, fy, col]) => {
          if (p < st) return;
          const sp = Math.min(1, (p - st) / 0.44);
          const sf = Math.sin(sp * Math.PI) * (1 - sp * 0.25);
          drawSlashBar(c, W * fx, H * fy, ang, R * 1.92, 42 * sf, '#ffffff', col, sf * env, 'rgba(5,3,18,.55)');
        });
        drawSpeedlines(c, cx, cy, R, isMob ? 24 : 44, '#bae6fd', env * 0.32, seed + sec * 2.5, 0.32, 0.85);
      }
    });

    if (o.audio) window.__giSyncSakugaAudio(o.audio, o);
  };

  window.__giClearSakuga = clearAll;
})();
