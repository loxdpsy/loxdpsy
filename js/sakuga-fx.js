/* ============================================================================
   PR #50: Anime & Manga Sakuga Impact Engine + Skirk 7-Line Abyssal Impacts
   Zero dependencies · GPU-composited · prefers-reduced-motion safe · Auto-cleanup
   ============================================================================ */
(function initSakugaImpactEngine() {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const isRm = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let wrap = null;
  let flashEl = null;
  let canvas = null;
  let ctx = null;
  let rafId = 0;
  let hardTimer = 0;
  let frameTimers = [];
  let activeGen = 0;

  function ensureLayer() {
    if (wrap && canvas && flashEl) return true;
    wrap = document.getElementById('gi-sakuga-layer');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'gi-sakuga-layer';
      wrap.className = 'gi-sakuga-layer';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.hidden = true;

      flashEl = document.createElement('div');
      flashEl.className = 'gi-sakuga-flash';

      canvas = document.createElement('canvas');
      canvas.className = 'gi-sakuga-canvas';

      wrap.appendChild(flashEl);
      wrap.appendChild(canvas);
      document.body.appendChild(wrap);
    } else {
      flashEl = wrap.querySelector('.gi-sakuga-flash');
      canvas = wrap.querySelector('.gi-sakuga-canvas');
    }
    ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    return Boolean(ctx);
  }

  function clearAll() {
    activeGen++;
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
    root.classList.remove(
      'gi-shock-invert',
      'gi-shock-mono',
      'gi-shock-purple',
      'gi-shock-crimson',
      'gi-shock-cyan',
      'gi-shock-gold',
      'gi-shock-shake-sm',
      'gi-shock-shake-md',
      'gi-shock-shake-lg'
    );
    if (flashEl) {
      flashEl.style.opacity = '0';
      flashEl.style.background = 'transparent';
    }
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (wrap) wrap.hidden = true;
  }

  // Schedule authentic anime/manga impact frame cadence (white, black, purple, crimson, invert!)
  function runCadence(gen, steps, shakeClass, shakeMs) {
    const root = document.documentElement;
    if (shakeClass) {
      root.classList.remove('gi-shock-shake-sm', 'gi-shock-shake-md', 'gi-shock-shake-lg');
      void root.offsetWidth;
      root.classList.add(shakeClass);
      frameTimers.push(setTimeout(() => {
        if (gen === activeGen) root.classList.remove(shakeClass);
      }, shakeMs || 380));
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

  // Reusable anime/manga canvas primitives
  function drawSpeedlines(c, cx, cy, R, count, color, alpha, seed, innerFrac) {
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.sin(seed + i * 7.13) * 0.04;
      const w = 0.008 + Math.abs(Math.sin(seed * 2 + i * 3.7)) * 0.022;
      const r0 = R * ((innerFrac || 0.24) + Math.abs(Math.cos(i * 5.3 + seed)) * 0.24);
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
      const j = Math.sin(seed * 13.7 + i * 9.31) * amp * (1 - Math.abs(t - 0.5) * 1.4);
      c.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
    }
    c.lineTo(x2, y2);
    c.stroke();
    c.restore();
  }

  function drawSlashBar(c, cx, cy, angle, len, thick, coreCol, glowCol, alpha) {
    c.save();
    c.translate(cx, cy);
    c.rotate(angle);
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (glowCol) {
      c.fillStyle = glowCol;
      c.beginPath();
      c.moveTo(-len * 0.55, 0);
      c.quadraticCurveTo(0, -thick * 1.65, len * 0.55, 0);
      c.quadraticCurveTo(0, thick * 1.65, -len * 0.55, 0);
      c.fill();
    }
    c.fillStyle = coreCol;
    c.beginPath();
    c.moveTo(-len * 0.52, 0);
    c.quadraticCurveTo(0, -thick * 0.55, len * 0.52, 0);
    c.quadraticCurveTo(0, thick * 0.55, -len * 0.52, 0);
    c.fill();
    c.restore();
  }

  function drawInkSplatters(c, cx, cy, R, n, col, alpha, p, seed) {
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(i * 4.1 + seed) * 0.5;
      const dist = R * (0.14 + (0.45 + Math.abs(Math.sin(i * 9.7)) * 0.55) * p);
      const rad = (2.5 + Math.abs(Math.cos(i * 6.3)) * 11) * (1 - p * 0.45);
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 0, rad * 2.2, rad * 0.58, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawShards(c, cx, cy, R, n, fillCol, strokeCol, alpha, p, seed) {
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(seed + i * 2.9) * 0.25;
      const d = R * (0.08 + p * (0.42 + (i % 5) * 0.14));
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const sz = (10 + (i % 6) * 9) * (1 - p * 0.3);
      c.save();
      c.translate(x, y);
      c.rotate(a + p * (i % 2 === 0 ? 1.8 : -1.8));
      c.beginPath();
      c.moveTo(-sz, -sz * 0.35);
      c.lineTo(sz * 0.9, -sz * 0.12);
      c.lineTo(sz * 0.25, sz * 0.55);
      c.lineTo(-sz * 0.65, sz * 0.28);
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      if (strokeCol) {
        c.strokeStyle = strokeCol;
        c.lineWidth = 1.4;
        c.stroke();
      }
      c.restore();
    }
    c.restore();
  }

  function startCanvasRun(durationMs, drawFn) {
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

    const tick = (now) => {
      if (gen !== activeGen) return;
      const cur = typeof now === 'number' ? now : Date.now();
      const p = Math.min(1, Math.max(0, (cur - t0) / durationMs));
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawFn(ctx, W, H, p, seed);
      ctx.restore();
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        clearAll();
      }
    };
    rafId = requestAnimationFrame(tick);
    // Wall-clock anti-stuck hard deadline (never frozen even if tab pauses RAF!)
    hardTimer = setTimeout(() => {
      if (gen === activeGen) clearAll();
    }, durationMs + 220);
  }

  // ==========================================================================
  // A. 10 UNIQUE ASTA × LIEBE ANIME / MANGA SAKUGA SCREEN-SHOCK IMPACTS
  // ==========================================================================
  const ASTA_CADENCES = {
    // 01 Base & Five-Leaf Grimoire: raw Yūki Tabata B&W manga ink + crimson pulse
    grimoire: {
      dur: 860, shake: 'gi-shock-shake-md', shakeMs: 340,
      steps: [
        [0, 58, '#ffffff', 0.88, 'gi-shock-mono'],
        [58, 62, '#050507', 0.82, 'gi-shock-invert'],
        [120, 90, 'rgba(220,38,38,.36)', 1, ''],
        [210, 65, '#ffffff', 0.52, '']
      ]
    },
    // 02 Black Asta / Black Meteorite: pitch black -> deep void purple -> electric violet -> white
    meteorite: {
      dur: 980, shake: 'gi-shock-shake-lg', shakeMs: 420,
      steps: [
        [0, 55, '#05030b', 0.90, ''],
        [55, 72, 'rgba(107,33,168,.82)', 1, 'gi-shock-purple'],
        [127, 52, '#ffffff', 0.88, 'gi-shock-invert'],
        [179, 95, 'rgba(185,28,28,.44)', 1, 'gi-shock-purple']
      ]
    },
    // Black Divider: B&W invert -> blood-crimson vertical guillotine cleave
    divider: {
      dur: 920, shake: 'gi-shock-shake-lg', shakeMs: 400,
      steps: [
        [0, 52, '#000000', 0.92, 'gi-shock-invert'],
        [52, 50, '#ffffff', 0.90, 'gi-shock-mono'],
        [102, 110, 'rgba(185,28,28,.58)', 1, 'gi-shock-crimson']
      ]
    },
    // Demon-Dweller Sword: white-cyan-violet absorbed-mana crescent strobe
    dweller: {
      dur: 880, shake: 'gi-shock-shake-md', shakeMs: 320,
      steps: [
        [0, 48, 'rgba(56,189,248,.48)', 1, 'gi-shock-cyan'],
        [48, 52, '#ffffff', 0.78, ''],
        [100, 78, 'rgba(124,58,237,.54)', 1, 'gi-shock-purple']
      ]
    },
    // Demon-Destroyer Causality Break: deep imperial purple -> negative white sever
    causality: {
      dur: 960, shake: 'gi-shock-shake-md', shakeMs: 360,
      steps: [
        [0, 68, 'rgba(76,29,149,.86)', 1, 'gi-shock-purple'],
        [68, 60, '#ffffff', 0.92, 'gi-shock-invert'],
        [128, 70, '#07030f', 0.78, 'gi-shock-mono'],
        [198, 90, 'rgba(147,51,234,.42)', 1, '']
      ]
    },
    // 03 Devil Union (Ep 167 / S2 Ep 3): BLACK -> WHITE INVERT -> PURPLE -> CRIMSON 4-step sakuga!
    unite: {
      dur: 1120, shake: 'gi-shock-shake-lg', shakeMs: 520,
      steps: [
        [0, 60, '#040206', 0.94, ''],
        [60, 56, '#ffffff', 0.95, 'gi-shock-invert'],
        [116, 68, 'rgba(126,34,206,.78)', 1, 'gi-shock-purple'],
        [184, 52, '#020203', 0.86, 'gi-shock-mono'],
        [236, 130, 'rgba(196,0,2,.55)', 1, 'gi-shock-crimson']
      ]
    },
    // 04 True Devil Union (Ch. 327 5-Horn): relentless high-contrast pure monochrome manga strobe!
    'true-union': {
      dur: 1160, shake: 'gi-shock-shake-lg', shakeMs: 540,
      steps: [
        [0, 50, '#ffffff', 0.96, 'gi-shock-mono'],
        [50, 50, '#000000', 0.94, 'gi-shock-invert'],
        [100, 48, '#ffffff', 0.92, 'gi-shock-mono'],
        [148, 56, '#05030a', 0.90, 'gi-shock-invert'],
        [204, 110, 'rgba(220,38,38,.40)', 1, 'gi-shock-mono']
      ]
    },
    // 05 Partial + Zetten (Kurosawa Iaido Time-Stop!): black pause -> blinding white hairline -> crimson invert!
    zetten: {
      dur: 1020, shake: 'gi-shock-shake-lg', shakeMs: 360,
      steps: [
        [0, 125, '#020204', 0.95, 'gi-shock-mono'],
        [125, 58, '#ffffff', 0.98, 'gi-shock-invert'],
        [183, 85, 'rgba(220,38,38,.62)', 1, 'gi-shock-crimson']
      ]
    },
    // 06 Infinite Slash: Equinox — purple + black + white reality cross-sever
    equinox: {
      dur: 1140, shake: 'gi-shock-shake-lg', shakeMs: 520,
      steps: [
        [0, 54, '#090212', 0.92, 'gi-shock-purple'],
        [54, 54, '#ffffff', 0.96, 'gi-shock-invert'],
        [108, 66, 'rgba(168,85,247,.72)', 1, 'gi-shock-purple'],
        [174, 90, 'rgba(220,38,38,.52)', 1, 'gi-shock-crimson'],
        [264, 58, '#ffffff', 0.65, '']
      ]
    },
    // 07 29th Wizard King (Ch. 392): royal gold + blinding white + crimson dawn burst!
    'wizard-king': {
      dur: 1120, shake: 'gi-shock-shake-md', shakeMs: 420,
      steps: [
        [0, 62, '#ffffff', 0.92, 'gi-shock-gold'],
        [62, 68, 'rgba(245,158,11,.55)', 1, 'gi-shock-gold'],
        [130, 54, '#080506', 0.62, 'gi-shock-invert'],
        [184, 120, 'rgba(254,240,138,.48)', 1, '']
      ]
    }
  };

  window.__giAstaSakugaImpact = function triggerAstaSakuga(kind) {
    const k = ASTA_CADENCES[kind] ? kind : 'unite';
    const cfg = ASTA_CADENCES[k];
    clearAll();
    if (isRm()) {
      if (!ensureLayer()) return;
      wrap.hidden = false;
      flashEl.style.background = k === 'wizard-king' ? 'rgba(245,158,11,.22)' : 'rgba(220,38,38,.20)';
      flashEl.style.opacity = '1';
      hardTimer = setTimeout(clearAll, 260);
      return;
    }

    const gen = activeGen;
    const isMob = (window.innerWidth || 1280) < 769;
    const linesN = isMob ? 36 : 68;
    runCadence(gen, cfg.steps, cfg.shake, cfg.shakeMs);

    startCanvasRun(cfg.dur, (c, W, H, p, seed) => {
      const cx = W * 0.5, cy = H * 0.5, R = Math.hypot(W, H) * 0.65;
      const fade = Math.max(0, 1 - Math.pow(p, 1.45));

      if (k === 'grimoire') {
        drawSpeedlines(c, cx, cy, R, linesN, p < 0.22 ? '#050507' : '#ffffff', fade * 0.72, seed, 0.28);
        drawInkSplatters(c, cx, cy, R * 0.9, isMob ? 24 : 46, '#050507', fade * 0.9, p, seed);
        drawInkSplatters(c, cx, cy, R * 0.7, isMob ? 12 : 22, '#dc2626', fade * 0.75, p * 1.15, seed + 3);
        drawSlashBar(c, cx, cy, -0.52, R * 2.1, 46 * fade, '#ffffff', 'rgba(220,38,38,.65)', fade);
      } else if (k === 'meteorite') {
        // Deep violet/crimson hurricane rings + diagonal comet impact
        drawSpeedlines(c, cx, cy, R, linesN, p < 0.28 ? '#a855f7' : '#dc2626', fade * 0.65, seed + p * 6, 0.18);
        for (let i = 0; i < 4; i++) {
          const rr = R * ((p * 0.95 + i * 0.16) % 0.9);
          c.save();
          c.strokeStyle = i % 2 === 0 ? 'rgba(168,85,247,' + (fade * 0.85) + ')' : 'rgba(220,38,38,' + (fade * 0.75) + ')';
          c.lineWidth = (7 - i) * fade;
          c.beginPath(); c.arc(cx, cy, rr, p * 5 + i, p * 5 + i + Math.PI * 1.35); c.stroke();
          c.restore();
        }
        drawSlashBar(c, cx, cy, -0.68, R * 2.4, 72 * fade, '#ffffff', 'rgba(147,51,234,.85)', fade);
        for (let b = 0; b < (isMob ? 4 : 8); b++) {
          const a = -0.68 + (b - 3.5) * 0.14;
          drawJaggedBolt(c, cx - Math.cos(a) * R, cy - Math.sin(a) * R, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 12, 34, b % 2 ? '#e879f9' : '#111116', 3.5 * fade, fade * 0.9, seed + b + p * 18);
        }
      } else if (k === 'divider') {
        // Vertical guillotine split down screen center!
        const gap = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5) * (isMob ? 26 : 54) * fade;
        c.fillStyle = 'rgba(0,0,0,' + (fade * 0.68) + ')';
        c.fillRect(0, 0, cx - gap * 0.5, H);
        c.fillRect(cx + gap * 0.5, 0, cx - gap * 0.5, H);
        drawSlashBar(c, cx, cy, Math.PI * 0.5, H * 1.6, 86 * fade, '#ffffff', 'rgba(220,38,38,.92)', fade);
        drawInkSplatters(c, cx, cy, R * 0.85, isMob ? 20 : 40, '#dc2626', fade * 0.85, p, seed);
        drawJaggedBolt(c, cx, 0, cx, H, 16, 28, '#fef2f2', 4 * fade, fade, seed + p * 20);
      } else if (k === 'dweller') {
        // Triple overlapping absorbed-aura crescent arcs
        for (let i = 0; i < 3; i++) {
          const ox = (i - 1) * (isMob ? 36 : 72);
          c.save();
          c.strokeStyle = i === 1 ? 'rgba(255,255,255,' + fade + ')' : (i === 0 ? 'rgba(56,189,248,' + (fade * 0.9) + ')' : 'rgba(167,139,250,' + (fade * 0.9) + ')');
          c.lineWidth = (22 - i * 4) * fade;
          c.lineCap = 'round';
          c.beginPath();
          c.arc(cx + ox + p * 180, cy, Math.min(W, H) * (0.36 + p * 0.25), Math.PI * 0.68, Math.PI * 1.32);
          c.stroke();
          c.restore();
        }
        drawSpeedlines(c, cx, cy, R, Math.round(linesN * 0.7), '#7dd3fc', fade * 0.55, seed, 0.35);
      } else if (k === 'causality') {
        // Shattering violet concentric fate-chain rings
        for (let i = 0; i < 5; i++) {
          const rr = R * (0.12 + p * (0.32 + i * 0.18));
          c.save();
          c.strokeStyle = i % 2 === 0 ? 'rgba(192,132,252,' + (fade * 0.92) + ')' : 'rgba(255,255,255,' + (fade * 0.75) + ')';
          c.lineWidth = (6 - i * 0.8) * fade;
          c.setLineDash([18, 12 + p * 34]);
          c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        drawShards(c, cx, cy, R * 0.9, isMob ? 16 : 30, 'rgba(126,34,206,.78)', '#f5d0fe', fade * 0.9, p, seed);
      } else if (k === 'unite') {
        // Full 4-step Ep 167 / S2 Ep 3 Devil Union eclipse!
        drawSpeedlines(c, cx, cy, R, linesN, p < 0.2 ? '#ffffff' : (p < 0.42 ? '#a855f7' : '#050206'), fade * 0.82, seed + p * 4, 0.16);
        const er = Math.min(W, H) * (0.14 + p * 0.42);
        c.save();
        c.strokeStyle = 'rgba(220,38,38,' + (fade * 0.95) + ')';
        c.lineWidth = 14 * fade;
        c.beginPath(); c.arc(cx, cy, er, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(192,132,252,' + (fade * 0.85) + ')';
        c.lineWidth = 5 * fade;
        c.beginPath(); c.arc(cx, cy, er * 1.24, 0, Math.PI * 2); c.stroke();
        c.restore();
        drawSlashBar(c, cx, cy, -0.45, R * 2.2, 68 * fade, '#ffffff', 'rgba(196,0,2,.9)', fade);
        drawSlashBar(c, cx, cy, 0.45, R * 2.2, 54 * fade, '#ffffff', 'rgba(147,51,234,.85)', fade * 0.92);
        for (let b = 0; b < (isMob ? 6 : 12); b++) {
          const a = (b / (isMob ? 6 : 12)) * Math.PI * 2;
          drawJaggedBolt(c, cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 10, 36, b % 2 === 0 ? '#ef4444' : '#000000', 4.5 * fade, fade * 0.92, seed + b + p * 16);
        }
      } else if (k === 'true-union') {
        // Ch. 327 pure high-contrast monochrome manga strobe + 5-horn radial spikes
        const isWhitePhase = Math.floor(p * 14) % 2 === 0;
        drawSpeedlines(c, cx, cy, R, linesN + 12, isWhitePhase ? '#000000' : '#ffffff', fade * 0.88, seed + p * 8, 0.14);
        for (let h = 0; h < 5; h++) {
          const a = -Math.PI * 0.5 + (h - 2) * 0.42;
          drawSlashBar(c, cx + Math.cos(a) * R * 0.28, cy + Math.sin(a) * R * 0.28, a, R * 1.35, 38 * fade, isWhitePhase ? '#ffffff' : '#050507', isWhitePhase ? '#000000' : '#dc2626', fade);
        }
        drawInkSplatters(c, cx, cy, R, isMob ? 26 : 52, isWhitePhase ? '#000000' : '#ffffff', fade * 0.9, p, seed);
      } else if (k === 'zetten') {
        // Kurosawa instant time-stop single blinding razor hairline!
        if (p < 0.14) {
          c.fillStyle = 'rgba(2,2,4,.94)';
          c.fillRect(0, 0, W, H);
          const span = Math.min(1, p / 0.08) * W * 1.1;
          c.fillStyle = '#ffffff';
          c.fillRect(cx - span * 0.5, cy - 2, span, 4);
        } else {
          const q = (p - 0.14) / 0.86;
          const qf = Math.max(0, 1 - Math.pow(q, 1.3));
          drawSlashBar(c, cx, cy, -0.06, W * 1.5, 110 * qf, '#ffffff', 'rgba(220,38,38,.95)', qf);
          drawSpeedlines(c, cx, cy, R, Math.round(linesN * 0.8), '#ffffff', qf * 0.65, seed, 0.22);
          drawInkSplatters(c, cx, cy, R * 0.9, isMob ? 18 : 34, '#050507', qf * 0.85, q, seed);
        }
      } else if (k === 'equinox') {
        // Colossal cross-horizon star reality tear (purple + white + crimson!)
        drawSpeedlines(c, cx, cy, R, linesN, '#c084fc', fade * 0.72, seed, 0.18);
        drawSlashBar(c, cx, cy, 0, R * 2.4, 88 * fade, '#ffffff', 'rgba(147,51,234,.92)', fade);
        drawSlashBar(c, cx, cy, Math.PI * 0.5, R * 2.4, 88 * fade, '#ffffff', 'rgba(220,38,38,.88)', fade);
        drawSlashBar(c, cx, cy, Math.PI * 0.25, R * 1.8, 36 * fade, '#fef08a', 'rgba(168,85,247,.7)', fade * 0.85);
        drawSlashBar(c, cx, cy, -Math.PI * 0.25, R * 1.8, 36 * fade, '#fef08a', 'rgba(220,38,38,.7)', fade * 0.85);
        drawShards(c, cx, cy, R, isMob ? 16 : 32, 'rgba(15,6,28,.82)', '#e9d5ff', fade * 0.85, p, seed);
      } else if (k === 'wizard-king') {
        // Royal Gold + Pure White dawn burst!
        drawSpeedlines(c, cx, cy, R, linesN, '#fde047', fade * 0.78, seed, 0.18);
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * (0.35 + p * 0.65));
        g.addColorStop(0, 'rgba(255,255,255,' + (fade * 0.92) + ')');
        g.addColorStop(0.32, 'rgba(250,204,21,' + (fade * 0.68) + ')');
        g.addColorStop(0.68, 'rgba(220,38,38,' + (fade * 0.24) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        for (let r = 0; r < 3; r++) {
          c.save();
          c.strokeStyle = 'rgba(254,240,138,' + (fade * (0.9 - r * 0.22)) + ')';
          c.lineWidth = (8 - r * 2) * fade;
          c.beginPath(); c.arc(cx, cy, R * (0.1 + p * (0.45 + r * 0.22)), 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        drawShards(c, cx, cy, R * 0.95, isMob ? 16 : 28, '#fef08a', '#f59e0b', fade * 0.85, p, seed);
      }
    });
  };

  // ==========================================================================
  // B. 7 UNIQUE SKIRK ABYSSAL RIFT VOICE-LINE SCREEN IMPACTS (index 0..6)
  // ==========================================================================
  const SKIRK_PROFILES = [
    {
      id: 'abyss-collapse', name: 'Abyssal Collapse', palette: 'BLACK · VIOLET · CYAN', dur: 1050,
      shake: 'gi-shock-shake-lg',
      steps: [
        [0, 62, '#02030a', 0.92, ''],
        [62, 74, 'rgba(76,29,149,.78)', 1, 'gi-shock-purple'],
        [136, 56, '#e0f7ff', 0.85, 'gi-shock-invert'],
        [192, 110, 'rgba(56,189,248,.38)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'star-extinguish', name: 'Supernova Extinguish', palette: 'WHITE · MONO · INDIGO', dur: 1080,
      shake: 'gi-shock-shake-md',
      steps: [
        [0, 68, '#ffffff', 0.96, 'gi-shock-mono'],
        [68, 66, '#03040f', 0.92, 'gi-shock-invert'],
        [134, 110, 'rgba(99,102,241,.48)', 1, 'gi-shock-purple']
      ]
    },
    {
      id: 'paradigm-invert', name: 'Paradigm Inversion', palette: 'INVERT · CYAN · PURPLE', dur: 1040,
      shake: 'gi-shock-shake-lg',
      steps: [
        [0, 58, 'rgba(125,211,252,.65)', 1, 'gi-shock-invert'],
        [58, 60, 'rgba(107,33,168,.80)', 1, 'gi-shock-purple'],
        [118, 54, '#ffffff', 0.88, 'gi-shock-invert'],
        [172, 95, '#040615', 0.72, 'gi-shock-cyan']
      ]
    },
    {
      id: 'extinction-eclipse', name: 'Extinction Eclipse', palette: 'CRIMSON-VIOLET · VOID', dur: 1220,
      shake: 'gi-shock-shake-lg',
      steps: [
        [0, 64, 'rgba(88,28,135,.85)', 1, 'gi-shock-purple'],
        [64, 52, '#ffffff', 0.90, 'gi-shock-invert'],
        [240, 64, '#03020a', 0.92, ''],
        [304, 62, 'rgba(192,132,252,.82)', 1, 'gi-shock-purple'],
        [366, 90, 'rgba(125,211,252,.45)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'void-erase', name: 'Void Erasure', palette: 'WHITEOUT · DEEP INDIGO', dur: 940,
      shake: 'gi-shock-shake-md',
      steps: [
        [0, 72, '#f0f9ff', 0.96, ''],
        [72, 48, '#05071a', 0.88, 'gi-shock-invert'],
        [120, 48, '#ffffff', 0.72, 'gi-shock-mono'],
        [168, 90, 'rgba(56,189,248,.42)', 1, 'gi-shock-cyan']
      ]
    },
    {
      id: 'sky-rend', name: 'Dimensional Sky-Rend', palette: 'BLACK · ELECTRIC RIFT', dur: 980,
      shake: 'gi-shock-shake-lg',
      steps: [
        [0, 95, '#02040e', 0.94, ''],
        [95, 58, '#e0f2fe', 0.95, 'gi-shock-invert'],
        [153, 105, 'rgba(139,92,246,.56)', 1, 'gi-shock-purple']
      ]
    },
    {
      id: 'blade-dance', name: 'Seven-Phase Blade Dance', palette: 'CYAN · WHITE · VIOLET', dur: 1020,
      shake: 'gi-shock-shake-md',
      steps: [
        [0, 38, 'rgba(56,189,248,.52)', 1, 'gi-shock-cyan'],
        [95, 38, '#ffffff', 0.82, 'gi-shock-invert'],
        [190, 40, 'rgba(168,85,247,.62)', 1, 'gi-shock-purple'],
        [285, 42, '#ffffff', 0.88, 'gi-shock-cyan']
      ]
    }
  ];

  window.__giSkirkImpactProfiles = SKIRK_PROFILES;

  window.__giSkirkVoiceImpact = function triggerSkirkVoiceImpact(idx) {
    const i = ((Number(idx) || 0) % SKIRK_PROFILES.length + SKIRK_PROFILES.length) % SKIRK_PROFILES.length;
    const cfg = SKIRK_PROFILES[i];
    clearAll();
    if (isRm()) {
      if (!ensureLayer()) return;
      wrap.hidden = false;
      flashEl.style.background = 'rgba(125,211,252,.22)';
      flashEl.style.opacity = '1';
      hardTimer = setTimeout(clearAll, 260);
      return;
    }

    const gen = activeGen;
    const isMob = (window.innerWidth || 1280) < 769;
    runCadence(gen, cfg.steps, cfg.shake, 420);

    startCanvasRun(cfg.dur, (c, W, H, p, seed) => {
      const cx = W * 0.5, cy = H * 0.5, R = Math.hypot(W, H) * 0.65;
      const fade = Math.max(0, 1 - Math.pow(p, 1.4));

      if (i === 0) {
        // Abyssal Collapse: imploding indigo vortex + fractured space shards
        const rr = R * Math.max(0.05, 0.72 * (1 - p * 0.85));
        const g = c.createRadialGradient(cx, cy, rr * 0.08, cx, cy, rr);
        g.addColorStop(0, 'rgba(224,242,254,' + (fade * 0.92) + ')');
        g.addColorStop(0.28, 'rgba(124,58,237,' + (fade * 0.72) + ')');
        g.addColorStop(0.7, 'rgba(4,6,20,' + (fade * 0.65) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        drawShards(c, cx, cy, R * 0.95, isMob ? 18 : 34, 'rgba(15,23,42,.85)', '#7dd3fc', fade * 0.92, p, seed);
        drawSlashBar(c, cx, cy, -0.22, W * 1.4, 52 * fade, '#ffffff', 'rgba(139,92,246,.88)', fade);
      } else if (i === 1) {
        // Another star goes out: crisp 4-point supernova cross collapsing into darkness
        const core = Math.max(0, 1 - p * 1.6);
        drawSlashBar(c, cx, cy, 0, R * (2.1 - p * 1.1), 62 * fade, '#ffffff', 'rgba(165,180,252,.85)', fade);
        drawSlashBar(c, cx, cy, Math.PI * 0.5, R * (2.1 - p * 1.1), 62 * fade, '#ffffff', 'rgba(125,211,252,.85)', fade);
        c.save();
        c.fillStyle = 'rgba(255,255,255,' + core + ')';
        c.beginPath(); c.arc(cx, cy, Math.min(W, H) * (0.28 * core + 0.01), 0, Math.PI * 2); c.fill();
        c.restore();
        drawInkSplatters(c, cx, cy, R * 0.9, isMob ? 20 : 38, '#e0e7ff', fade * 0.85, p, seed);
      } else if (i === 2) {
        // Paradigm shift: counter-rotating Seven-Shifting Serpent orbital rings + vertical seam
        for (let r = 0; r < 3; r++) {
          c.save();
          c.translate(cx, cy);
          c.rotate((r % 2 === 0 ? 1 : -1) * p * 3.8 + r);
          c.strokeStyle = r === 1 ? 'rgba(192,132,252,' + (fade * 0.95) + ')' : 'rgba(125,211,252,' + (fade * 0.9) + ')';
          c.lineWidth = (9 - r * 2) * fade;
          c.setLineDash([44, 22]);
          c.beginPath(); c.ellipse(0, 0, Math.min(W, H) * (0.22 + r * 0.14 + p * 0.18), Math.min(W, H) * (0.14 + r * 0.11 + p * 0.14), 0, 0, Math.PI * 2); c.stroke();
          c.restore();
        }
        drawSlashBar(c, cx, cy, Math.PI * 0.5, H * 1.5, 42 * fade, '#ffffff', 'rgba(168,85,247,.88)', fade);
      } else if (i === 3) {
        // Power... Mine to wield (twin-beat Havoc: Extinction eclipse!)
        const beat = p < 0.25 ? p / 0.25 : (p - 0.25) / 0.75;
        const bf = Math.max(0, 1 - beat);
        drawSpeedlines(c, cx, cy, R, isMob ? 34 : 62, p < 0.25 ? '#c084fc' : '#7dd3fc', fade * 0.75, seed + (p < 0.25 ? 0 : 9), 0.2);
        for (let b = 0; b < (isMob ? 6 : 10); b++) {
          const a = (b / (isMob ? 6 : 10)) * Math.PI * 2 + p * 1.4;
          drawJaggedBolt(c, cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 11, 34, b % 2 ? '#e879f9' : '#bae6fd', 4 * fade, fade * 0.92, seed + b + p * 18);
        }
        c.save();
        c.strokeStyle = 'rgba(255,255,255,' + (bf * 0.95) + ')';
        c.lineWidth = 10 * bf;
        c.beginPath(); c.arc(cx, cy, Math.min(W, H) * (0.12 + beat * 0.55), 0, Math.PI * 2); c.stroke();
        c.restore();
      } else if (i === 4) {
        // Annihilated: expanding diamond void seal + whiteout rings
        c.save();
        c.translate(cx, cy);
        c.rotate(Math.PI * 0.25);
        const s = Math.min(W, H) * (0.12 + p * 0.78);
        c.strokeStyle = 'rgba(224,242,254,' + (fade * 0.95) + ')';
        c.lineWidth = 14 * fade;
        c.strokeRect(-s * 0.5, -s * 0.5, s, s);
        c.strokeStyle = 'rgba(139,92,246,' + (fade * 0.85) + ')';
        c.lineWidth = 5 * fade;
        c.strokeRect(-s * 0.68, -s * 0.68, s * 1.36, s * 1.36);
        c.restore();
        drawShards(c, cx, cy, R, isMob ? 14 : 26, 'rgba(224,242,254,.75)', '#818cf8', fade * 0.8, p, seed);
      } else if (i === 5) {
        // Merciless: razor corner-to-corner electric dimensional rift crack!
        drawJaggedBolt(c, 0, H * 0.85, W, H * 0.15, 22, 46 * fade, 'rgba(139,92,246,.95)', 24 * fade, fade, seed);
        drawJaggedBolt(c, 0, H * 0.85, W, H * 0.15, 22, 34 * fade, '#7dd3fc', 11 * fade, fade, seed + 1.2);
        drawJaggedBolt(c, 0, H * 0.85, W, H * 0.15, 22, 22 * fade, '#ffffff', 4.5 * fade, fade, seed + 1.2);
        drawShards(c, cx, cy, R * 0.9, isMob ? 18 : 30, 'rgba(17,24,39,.86)', '#c4b5fd', fade * 0.92, p, seed);
      } else {
        // Fearless: 5 rapid alternating cross-slashes across viewport!
        const slashes = [
          [0.00, -0.58, 0.35, 0.42, '#7dd3fc'],
          [0.09,  0.48, 0.64, 0.36, '#c084fc'],
          [0.18, -0.18, 0.50, 0.60, '#ffffff'],
          [0.27,  0.76, 0.42, 0.48, '#38bdf8'],
          [0.36, -0.44, 0.55, 0.50, '#a855f7']
        ];
        slashes.forEach(([st, ang, fx, fy, col]) => {
          if (p < st) return;
          const sp = Math.min(1, (p - st) / 0.55);
          const sf = Math.max(0, 1 - sp);
          drawSlashBar(c, W * fx, H * fy, ang, R * 1.9, 44 * sf, '#ffffff', col, sf);
        });
        drawSpeedlines(c, cx, cy, R, isMob ? 28 : 50, '#bae6fd', fade * 0.55, seed + p * 5, 0.3);
      }
    });
  };

  window.__giClearSakuga = clearAll;
})();
