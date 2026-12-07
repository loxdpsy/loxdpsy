/* ============================================================================
   PR #55: DEDICATED PAGE MINI-GAMES ENGINE (HTML5 Canvas 2D, 60fps, Zero Deps)
   1. #genshin    — Paimon's Arcade (DESKTOP ONLY >= 1024px & fine pointer):
                    Windblume Bullseye Balloons · Teyvat Fishing · Ballads of Breeze
   2. #skirk      — Abyssal Trial:
                    Unlimited Throwing Simulation (v5.7 event) · Havoc: Ruin Slash
   3. #asta       — Anti-Magic Trial:
                    Demon-Slayer Spell Deflect · Black Meteorite Chase
   4. #dontoliver — NITROUS GARAGE Race (dontoliver.com/pages/garage replica):
                    3-Lap Pseudo-3D Hypercar / Ferrari-red & Porsche 919 Circuit
   Strict per-page isolation: auto-pauses immediately on page switch / hide.
   ============================================================================ */
(function initAllPageMinigames() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.moveTo(x + rr, y);
      this.arcTo(x + w, y, x + w, y + h, rr);
      this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr);
      this.arcTo(x, y, x + w, y, rr);
      this.closePath();
      return this;
    };
  }
  const byId = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const currentPage = () => document.documentElement.getAttribute('data-page') || 'genshin';
  const isTyping = (el) => {
    if (!el) return false;
    const t = (el.tagName || '').toUpperCase();
    return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || Boolean(el.isContentEditable);
  };
  const loadBest = (key, defVal = 0) => {
    try { const v = Number(localStorage.getItem(key)); return Number.isFinite(v) ? v : defVal; } catch { return defVal; }
  };
  const saveBest = (key, val) => {
    try { localStorage.setItem(key, String(val)); } catch {}
  };
  const sfxAllowed = () => {
    try { if (localStorage.getItem('loxdpsy_sfx_v1') === '0') return false; } catch {}
    if (window.GenshinSFX && typeof window.GenshinSFX.isEnabled === 'function') {
      try { return Boolean(window.GenshinSFX.isEnabled()); } catch {}
    }
    return true;
  };

  let sharedAC = null;
  function tone(freq, dur, gainPeak, type = 'triangle', slideTo = null) {
    if (!sfxAllowed()) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!sharedAC) sharedAC = new AC();
      if (sharedAC.state === 'suspended') sharedAC.resume().catch(() => {});
      const now = sharedAC.currentTime;
      const o = sharedAC.createOscillator();
      const g = sharedAC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainPeak || 0.08, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(sharedAC.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch {}
  }

  function pointerToCanvas(canvas, e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / Math.max(1, r.width);
    const sy = canvas.height / Math.max(1, r.height);
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  const pausers = [];
  window.__giPauseAllMinigames = () => {
    pausers.forEach((fn) => { try { fn(); } catch {} });
  };

  /* ==========================================================================
     1. #GENSHIN — PAIMON'S ARCADE (DESKTOP ONLY)
     ========================================================================== */
  (function initPaimonArcade() {
    const root = byId('gi-paimon-arcade');
    const cvs = byId('gi-mg-canvas');
    if (!root || !cvs || !cvs.getContext) return;
    const ctx = cvs.getContext('2d');
    const W = 960, H = 540;
    cvs.width = W; cvs.height = H;

    const isDesktop = () =>
      (window.innerWidth || 0) >= 1024 &&
      !(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);

    const elScore = byId('gi-mg-score');
    const elCombo = byId('gi-mg-combo');
    const elTime = byId('gi-mg-time');
    const elBest = byId('gi-mg-best');
    const elOverlay = byId('gi-mg-overlay');
    const elOvTitle = byId('gi-mg-ov-title');
    const elOvDesc = byId('gi-mg-ov-desc');
    const elStart = byId('gi-mg-start');
    const elHint = byId('gi-mg-hint');
    const elFishTray = byId('gi-mg-fish-tray');
    const elQuote = byId('gi-mg-quote');

    let mode = 'balloons'; // 'balloons' | 'fishing' | 'lyre'
    let running = false;
    let raf = 0;
    let lastTs = 0;
    let score = 0;
    let combo = 0;
    let timeLeft = 45;
    let mouse = { x: W / 2, y: H / 2, down: false };
    let popups = [];
    let particles = [];

    // Balloons state (Windblume Bullseye)
    let balloons = [];
    let spawnT = 0;
    let arrows = [];

    // Fishing state (Teyvat Fishing Tension)
    const FISH_LIST = [
      { id: 'medaka', name: 'Medaka', pts: 150, color: '#fb923c', speed: 1.0, zone: 0.25 },
      { id: 'dawn',   name: 'Dawncatcher', pts: 240, color: '#facc15', speed: 1.25, zone: 0.22 },
      { id: 'gkoi',   name: 'Golden Koi', pts: 360, color: '#f59e0b', speed: 1.5, zone: 0.19 },
      { id: 'rkoi',   name: 'Rusty Koi', pts: 400, color: '#2dd4bf', speed: 1.65, zone: 0.18 },
      { id: 'raimei', name: 'Raimei Angelfish', pts: 580, color: '#c084fc', speed: 1.95, zone: 0.16 }
    ];
    let caughtIds = new Set();
    let curFish = FISH_LIST[0];
    let hookPos = 0.5, hookVel = 0;
    let zonePos = 0.5, zoneTarget = 0.5, zoneTimer = 0;
    let catchProg = 0.28, fishWave = 0;

    // Ballads of Breeze (Windsong Lyre 4-lane rhythm)
    const LYRE_KEYS = ['d', 'f', 'j', 'k'];
    const LYRE_LABELS = ['D', 'F', 'J', 'K'];
    const LYRE_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const MELODY = [0,1,2,3,2,1,0,2, 1,2,3,2,1,0,1,2, 3,2,1,0,2,3,1,2, 0,2,1,3,2,1,0,0];
    let notes = [], noteIdx = 0, noteBeat = 0, laneGlow = [0,0,0,0], hits = 0, totalNotes = 0;

    const PAIMON_QUOTES = {
      balloons: [
        'Paimon: "Pop Bloom & Bouquet balloons! Don\'t hit red Heartbreak ones!"',
        'Paimon: "Whoa, Bullseye! That deserves extra Sticky Honey Roast!"',
        'Paimon: "Ehe~ keep that Windblume combo going!"'
      ],
      fishing: [
        'Paimon: "What is it?! Is it another Paimon?!"',
        'Paimon: "Hold Space or Click to keep the hook inside the golden tension zone!"',
        'Paimon: "Ooh, a shiny catch! Emergency food crisis averted!"'
      ],
      lyre: [
        'Paimon: "Press D, F, J, K (or click lanes) as orbs cross the golden Decision Line!"',
        'Paimon: "Sounds almost as good as Tone-Deaf Bard!"',
        'Paimon: "Dulcet harmony! Paimon is floating to the beat!"'
      ]
    };

    const bestKey = () => 'loxdpsy_gi_mg_best_' + mode;
    function setQuote(txt) { if (elQuote) elQuote.textContent = txt; }
    function updateHud() {
      if (elScore) elScore.textContent = String(Math.round(score));
      if (elCombo) elCombo.textContent = combo + '×';
      if (elTime) elTime.textContent = mode === 'fishing' ? (Math.ceil(timeLeft) + 's') : (timeLeft.toFixed(1) + 's');
      if (elBest) elBest.textContent = String(loadBest(bestKey(), 0));
      if (elFishTray) {
        elFishTray.hidden = mode !== 'fishing';
        if (mode === 'fishing') {
          elFishTray.innerHTML = FISH_LIST.map((f) =>
            '<span class="gi-arc__fish-pip' + (caughtIds.has(f.id) ? ' is-caught' : '') + '">' + f.name.split(' ')[0] + '</span>'
          ).join('');
        }
      }
    }

    function addPopup(x, y, text, color) {
      popups.push({ x, y, text, color: color || '#fde68a', life: 1 });
    }
    function burst(x, y, color, n) {
      for (let i = 0; i < (n || 10); i++) {
        const a = rand(0, Math.PI * 2), sp = rand(60, 210);
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(2.5, 5.5), color, life: 1 });
      }
    }

    function showIntro(isEnd) {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      const b = loadBest(bestKey(), 0);
      if (isEnd && score > b) saveBest(bestKey(), Math.round(score));
      updateHud();
      const meta = {
        balloons: {
          title: isEnd ? ('WINDBLUME SCORE: ' + Math.round(score)) : 'Windblume Bullseye Balloons',
          desc: isEnd
            ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · Paimon gives you 3× Sticky Honey Roast!')
            : 'Famous Mondstadt Windblume Festival event! Aim & click to pop Bloom (+100), Bouquet (+250), and Celebration (+350 AoE) balloons. Avoid red Heartbreak (-150) balloons!',
          hint: 'Aim with mouse & Left-Click to fire Anemo arrows · 45s round'
        },
        fishing: {
          title: isEnd ? ('CAUGHT ' + caughtIds.size + '/5 SPECIES · ' + Math.round(score) + ' PTS') : 'Teyvat Fishing Tension',
          desc: isEnd
            ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · "Wait—none of them was another Paimon!"')
            : 'Famous v2.1 Teyvat Fishing mini-game! Hold Space or Left-Click to pull your hook right into the darting green/gold Ideal Tension Zone before time runs out!',
          hint: 'Hold SPACE or Left-Click to raise tension · Release to ease · 60s trip'
        },
        lyre: {
          title: isEnd ? ('RECITAL COMPLETE: ' + Math.round(score) + ' (' + (totalNotes ? Math.round((hits / totalNotes) * 100) : 100) + '%)') : 'Ballads of Breeze · Windsong Lyre',
          desc: isEnd
            ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · Real harmonic Windsong Lyre synth notes!')
            : 'Famous Windblume rhythm mini-game! Tap D · F · J · K (or click the 4 harp circles) as golden notes cross the Decision Line.',
          hint: 'Keys: D · F · J · K  (or click the 4 decision rings) · 40s song'
        }
      }[mode];
      if (elOvTitle) elOvTitle.textContent = meta.title;
      if (elOvDesc) elOvDesc.textContent = meta.desc;
      if (elStart) elStart.textContent = isEnd ? 'Play Again' : 'Start Mini-Game';
      if (elHint) elHint.textContent = meta.hint;
      if (elOverlay) elOverlay.hidden = false;
      drawBg(0);
    }

    function pickNextFish() {
      const idx = Math.floor(Math.random() * FISH_LIST.length);
      curFish = FISH_LIST[idx];
      catchProg = 0.25;
      zonePos = rand(0.25, 0.75);
      zoneTarget = rand(0.18, 0.82);
      zoneTimer = 0.9;
    }

    function start() {
      if (!isDesktop() || currentPage() !== 'genshin') return;
      score = 0; combo = 0; popups = []; particles = [];
      balloons = []; arrows = []; spawnT = 0;
      notes = []; noteIdx = 0; noteBeat = 0; hits = 0; totalNotes = 0; laneGlow = [0,0,0,0];
      caughtIds = new Set();
      hookPos = 0.45; hookVel = 0;
      if (mode === 'balloons') { timeLeft = 45; spawnBalloon(); spawnBalloon(); spawnBalloon(); }
      else if (mode === 'fishing') { timeLeft = 60; pickNextFish(); }
      else { timeLeft = 40; }
      setQuote(PAIMON_QUOTES[mode][0]);
      if (elOverlay) elOverlay.hidden = true;
      running = true;
      lastTs = performance.now();
      tone(587.33, 0.14, 0.08, 'sine', 880);
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    function spawnBalloon() {
      const r = Math.random();
      const kind = r < 0.18 ? 'bad' : (r < 0.34 ? 'celeb' : (r < 0.60 ? 'bouquet' : 'bloom'));
      const palette = {
        bloom:   { fill: '#f59e0b', stroke: '#fef3c7', rad: 28, pts: 100, sp: 68, lbl: '' },
        bouquet: { fill: '#34d399', stroke: '#d1fae5', rad: 23, pts: 250, sp: 112, lbl: '★' },
        celeb:   { fill: '#fbbf24', stroke: '#ffffff', rad: 26, pts: 350, sp: 95, lbl: '✦' },
        bad:     { fill: '#dc2626', stroke: '#fecaca', rad: 27, pts: -150, sp: 78, lbl: '✕' }
      }[kind];
      const fromLeft = Math.random() < 0.5;
      balloons.push({
        kind,
        x: fromLeft ? -36 : W + 36,
        y: rand(86, H - 120),
        vx: (fromLeft ? 1 : -1) * rand(palette.sp * 0.85, palette.sp * 1.35),
        baseY: 0,
        phase: rand(0, Math.PI * 2),
        amp: rand(14, 38),
        r: palette.rad,
        fill: palette.fill,
        stroke: palette.stroke,
        pts: palette.pts,
        lbl: palette.lbl
      });
      balloons[balloons.length - 1].baseY = balloons[balloons.length - 1].y;
    }

    function drawBg(t) {
      if (mode === 'balloons') {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#1e3a6e');
        g.addColorStop(0.55, '#4c86b8');
        g.addColorStop(1, '#c9e4c5');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Distant Mondstadt hills & soft clouds
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 290 + t * 14) % (W + 220)) - 110;
          ctx.beginPath(); ctx.ellipse(cx, 84 + (i % 2) * 34, 78, 22, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(34,76,68,.55)';
        ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(240, H - 125, 510, H - 55); ctx.quadraticCurveTo(760, H - 140, W, H - 65); ctx.lineTo(W, H); ctx.fill();
      } else if (mode === 'fishing') {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0f2744');
        g.addColorStop(0.42, '#1d5d7a');
        g.addColorStop(1, '#0b2236');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Shimmering Cider Lake ripples
        ctx.strokeStyle = 'rgba(186,230,253,.16)';
        ctx.lineWidth = 2;
        for (let r = 0; r < 6; r++) {
          const ry = 225 + r * 48;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 40) {
            const y = ry + Math.sin(x * 0.015 + t * 2.1 + r) * 5;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#131b32');
        g.addColorStop(0.6, '#1c2b4a');
        g.addColorStop(1, '#0e1629');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Subtle dandelion sparkles
        ctx.fillStyle = 'rgba(235,214,162,.20)';
        for (let i = 0; i < 18; i++) {
          const sx = (i * 97 + t * 18) % W;
          const sy = (i * 53 + Math.sin(t + i) * 24 + H) % H;
          ctx.beginPath(); ctx.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    function drawPaimonBadge(t) {
      // Crisp floating star-crown companion emblem in corner reacting to combo
      const px = 66, py = H - 56 + Math.sin(t * 3.6) * 4;
      ctx.save();
      ctx.fillStyle = 'rgba(16,22,38,.72)';
      ctx.strokeStyle = combo >= 5 ? '#facc15' : 'rgba(216,195,148,.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Halo crown + 4-point star
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(px, py - 18, 15, 5, -0.15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(combo >= 6 ? '★ WOW!' : 'PAIMON', px, py + 4);
      ctx.fillStyle = '#d8c394';
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.fillText(combo > 0 ? (combo + '×') : 'GUIDE', px, py + 16);
      ctx.restore();
    }

    function hitLyreLane(lane) {
      if (!running || mode !== 'lyre') return;
      laneGlow[lane] = 1;
      const hitY = H - 96;
      let bestI = -1, bestD = 999;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.lane !== lane || n.done) continue;
        const d = Math.abs(n.y - hitY);
        if (d < bestD) { bestD = d; bestI = i; }
      }
      const lx = W * 0.26 + lane * (W * 0.16);
      if (bestI >= 0 && bestD <= 68) {
        const n = notes[bestI];
        n.done = true;
        hits++;
        combo++;
        const mul = Math.min(4, 1 + Math.floor(combo / 8));
        const dulcet = bestD <= 30;
        const pts = (dulcet ? 300 : 150) * mul;
        score += pts;
        tone(n.freq, 0.36, 0.09, 'triangle');
        tone(n.freq * 2, 0.18, 0.025, 'sine');
        burst(lx, hitY, dulcet ? '#fde68a' : '#6ee7b7', dulcet ? 14 : 8);
        addPopup(lx, hitY - 26, (dulcet ? 'DULCET +' : 'EUPHONIC +') + pts, dulcet ? '#fde68a' : '#6ee7b7');
        if (combo === 8) setQuote(PAIMON_QUOTES.lyre[1]);
        if (combo === 16) setQuote(PAIMON_QUOTES.lyre[2]);
      } else {
        combo = 0;
        tone(196, 0.10, 0.03, 'sine', 140);
        addPopup(lx, hitY - 22, 'MISS', '#f87171');
      }
      updateHud();
    }

    function loop(now) {
      if (!running) return;
      if (currentPage() !== 'genshin' || !isDesktop()) { showIntro(false); return; }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; showIntro(true); return; }

      drawBg(t);

      if (mode === 'balloons') {
        spawnT -= dt;
        if (spawnT <= 0 && balloons.length < 11) {
          spawnBalloon();
          spawnT = rand(0.42, 0.78);
        }
        for (let i = balloons.length - 1; i >= 0; i--) {
          const b = balloons[i];
          b.x += b.vx * dt;
          b.y = b.baseY + Math.sin(t * 2.4 + b.phase) * b.amp;
          if (b.x < -70 || b.x > W + 70) { balloons.splice(i, 1); continue; }
          // Balloon string + glossy body
          ctx.strokeStyle = 'rgba(255,255,255,.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.quadraticCurveTo(b.x + 8, b.y + b.r + 18, b.x - 2, b.y + b.r + 34); ctx.stroke();
          const bg = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.35, 3, b.x, b.y, b.r);
          bg.addColorStop(0, '#ffffff');
          bg.addColorStop(0.28, b.fill);
          bg.addColorStop(1, '#1f2937');
          ctx.fillStyle = bg;
          ctx.strokeStyle = b.stroke;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (b.lbl) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.lbl, b.x, b.y + 1);
          }
        }
        // Arrow tracer trails
        arrows = arrows.filter((a) => {
          a.life -= dt * 4.5;
          if (a.life <= 0) return false;
          ctx.strokeStyle = 'rgba(254,240,138,' + a.life.toFixed(2) + ')';
          ctx.lineWidth = 3 * a.life;
          ctx.beginPath(); ctx.moveTo(W * 0.5, H + 10); ctx.lineTo(a.x, a.y); ctx.stroke();
          return true;
        });
        // Aim reticle
        ctx.save();
        ctx.strokeStyle = 'rgba(254,243,199,.92)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mouse.x - 24, mouse.y); ctx.lineTo(mouse.x - 8, mouse.y);
        ctx.moveTo(mouse.x + 8, mouse.y); ctx.lineTo(mouse.x + 24, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 24); ctx.lineTo(mouse.x, mouse.y - 8);
        ctx.moveTo(mouse.x, mouse.y + 8); ctx.lineTo(mouse.x, mouse.y + 24);
        ctx.stroke();
        ctx.restore();
      } else if (mode === 'fishing') {
        fishWave += dt * 3;
        zoneTimer -= dt;
        if (zoneTimer <= 0) {
          zoneTarget = rand(curFish.zone * 0.55, 1 - curFish.zone * 0.55);
          zoneTimer = rand(0.65, 1.55) / curFish.speed;
        }
        zonePos += (zoneTarget - zonePos) * Math.min(1, dt * 2.1 * curFish.speed);
        const accel = mouse.down ? 1.85 : -1.55;
        hookVel = clamp(hookVel + accel * dt, -0.82, 0.82);
        hookPos += hookVel * dt;
        if (hookPos < 0.03) { hookPos = 0.03; hookVel = Math.max(0, hookVel); }
        if (hookPos > 0.97) { hookPos = 0.97; hookVel = Math.min(0, hookVel); }

        const inZone = Math.abs(hookPos - zonePos) <= curFish.zone * 0.5;
        catchProg = clamp(catchProg + (inZone ? 0.34 : -0.18) * dt, 0, 1);

        // Animated fish swimming in lake
        const fx = W * 0.5 + (zonePos - 0.5) * 440;
        const fy = 330 + Math.sin(fishWave * 1.4) * 14;
        ctx.save();
        ctx.translate(fx, fy);
        const dir = zoneTarget >= zonePos ? 1 : -1;
        ctx.scale(dir, 1);
        ctx.fillStyle = curFish.color;
        ctx.beginPath(); ctx.ellipse(0, 0, 34, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-48, -14); ctx.lineTo(-48, 14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(16, -3, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // Fishing line down from top rod
        ctx.strokeStyle = inZone ? '#fde68a' : 'rgba(255,255,255,.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.quadraticCurveTo(W * 0.5 + (fx - W * 0.5) * 0.3, 180, fx, fy - 4); ctx.stroke();

        // Top canonical curved/horizontal Ideal Tension Bar
        const bx = 170, by = 112, bw = W - 340, bh = 28;
        ctx.fillStyle = 'rgba(10,16,30,.78)';
        ctx.strokeStyle = 'rgba(216,195,148,.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill(); ctx.stroke();

        const zx = bx + (zonePos - curFish.zone * 0.5) * bw;
        const zw = curFish.zone * bw;
        ctx.fillStyle = inZone ? 'rgba(250,204,21,.52)' : 'rgba(52,211,153,.35)';
        ctx.strokeStyle = inZone ? '#fde047' : '#6ee7b7';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(zx, by + 3, zw, bh - 6, 10); ctx.fill(); ctx.stroke();

        const hx = bx + hookPos * bw;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(hx - 6, by - 5, 12, bh + 10, 5); ctx.fill(); ctx.stroke();

        // Radial catch progress ring
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(W * 0.5, 224, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = inZone ? '#facc15' : '#38bdf8';
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(W * 0.5, 224, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * catchProg); ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.font = '800 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(catchProg * 100) + '%', W * 0.5, 224);
        ctx.font = '800 16px sans-serif';
        ctx.fillText('HOOKED: ' + curFish.name.toUpperCase() + ' (+' + curFish.pts + ')', W * 0.5, 78);
        ctx.restore();

        if (catchProg >= 1) {
          combo++;
          const bonus = curFish.pts + (combo - 1) * 40;
          score += bonus;
          caughtIds.add(curFish.id);
          timeLeft = Math.min(75, timeLeft + 4);
          tone(659.25, 0.14, 0.08, 'triangle', 987.77);
          burst(fx, fy, curFish.color, 18);
          addPopup(W * 0.5, 178, 'CAUGHT ' + curFish.name.toUpperCase() + '! +' + bonus + ' (+4s)', '#fde68a');
          setQuote(caughtIds.size >= 3 ? PAIMON_QUOTES.fishing[2] : PAIMON_QUOTES.fishing[0]);
          pickNextFish();
        } else if (catchProg <= 0) {
          combo = 0;
          tone(220, 0.22, 0.06, 'sawtooth', 120);
          addPopup(W * 0.5, 178, curFish.name + ' slipped away!', '#f87171');
          pickNextFish();
        }
      } else {
        // Ballads of Breeze — Windsong Lyre 4 lanes
        const hitY = H - 96;
        noteBeat -= dt;
        if (noteBeat <= 0 && timeLeft > 1.4) {
          const lane = MELODY[noteIdx % MELODY.length];
          const freq = LYRE_FREQS[(lane + (Math.floor(noteIdx / 8) % 3)) % LYRE_FREQS.length];
          notes.push({ lane, y: -24, speed: 305 + Math.min(95, noteIdx * 2.1), freq, done: false });
          totalNotes++;
          noteIdx++;
          noteBeat = Math.max(0.30, 0.46 - noteIdx * 0.002);
        }
        // Decision line + 4 harp lanes
        ctx.strokeStyle = 'rgba(235,214,162,.42)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(W * 0.16, hitY); ctx.lineTo(W * 0.84, hitY); ctx.stroke();
        for (let l = 0; l < 4; l++) {
          const lx = W * 0.26 + l * (W * 0.16);
          laneGlow[l] = Math.max(0, laneGlow[l] - dt * 4.5);
          ctx.strokeStyle = 'rgba(216,195,148,.16)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lx, 30); ctx.lineTo(lx, hitY + 34); ctx.stroke();
          ctx.fillStyle = laneGlow[l] > 0.05 ? ('rgba(250,204,21,' + (0.16 + laneGlow[l] * 0.38).toFixed(2) + ')') : 'rgba(15,23,42,.65)';
          ctx.strokeStyle = laneGlow[l] > 0.05 ? '#fde047' : '#d8c394';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(lx, hitY, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.font = '900 18px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LYRE_LABELS[l], lx, hitY);
        }
        notes = notes.filter((n) => {
          if (n.done) return false;
          n.y += n.speed * dt;
          if (n.y > hitY + 74) {
            combo = 0;
            addPopup(W * 0.26 + n.lane * (W * 0.16), hitY - 24, 'MISS', '#f87171');
            return false;
          }
          const lx = W * 0.26 + n.lane * (W * 0.16);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(lx, n.y, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('♪', lx, n.y + 1);
          return true;
        });
      }

      // Shared particles + popups
      particles = particles.filter((p) => {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 2.2;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      });
      popups = popups.filter((p) => {
        p.y -= 48 * dt; p.life -= dt * 1.45;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.font = '900 16px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1;
        return true;
      });

      drawPaimonBadge(t);
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    cvs.addEventListener('pointermove', (e) => {
      const p = pointerToCanvas(cvs, e);
      mouse.x = p.x; mouse.y = p.y;
    });
    cvs.addEventListener('pointerdown', (e) => {
      if (!running) return;
      const p = pointerToCanvas(cvs, e);
      mouse.x = p.x; mouse.y = p.y; mouse.down = true;
      if (mode === 'balloons') {
        arrows.push({ x: p.x, y: p.y, life: 1 });
        let hitIdx = -1;
        for (let i = balloons.length - 1; i >= 0; i--) {
          const b = balloons[i];
          if (Math.hypot(b.x - p.x, b.y - p.y) <= b.r + 10) { hitIdx = i; break; }
        }
        if (hitIdx >= 0) {
          const b = balloons.splice(hitIdx, 1)[0];
          if (b.kind === 'bad') {
            combo = 0;
            score = Math.max(0, score - 150);
            tone(180, 0.18, 0.08, 'sawtooth', 95);
            burst(b.x, b.y, '#ef4444', 14);
            addPopup(b.x, b.y, 'HEARTBREAK -150', '#fca5a5');
          } else {
            combo++;
            const mul = Math.min(4, 1 + Math.floor(combo / 5));
            let gained = b.pts * mul;
            burst(b.x, b.y, b.fill, 16);
            if (b.kind === 'celeb') {
              // Pop nearby non-bad balloons!
              for (let j = balloons.length - 1; j >= 0; j--) {
                const nb = balloons[j];
                if (nb.kind !== 'bad' && Math.hypot(nb.x - b.x, nb.y - b.y) < 165) {
                  balloons.splice(j, 1);
                  gained += 120;
                  burst(nb.x, nb.y, nb.fill, 10);
                }
              }
              tone(880, 0.22, 0.09, 'triangle', 1320);
            } else {
              tone(520 + combo * 28, 0.11, 0.07, 'triangle', 920);
            }
            score += gained;
            addPopup(b.x, b.y, '+' + gained + (mul > 1 ? ' (' + mul + '×)' : ''), '#fde68a');
            if (combo === 5) setQuote(PAIMON_QUOTES.balloons[1]);
            if (combo === 10) setQuote(PAIMON_QUOTES.balloons[2]);
          }
        } else {
          tone(300, 0.06, 0.03, 'sine', 220);
        }
        updateHud();
      } else if (mode === 'lyre') {
        let bestL = 0, bestD = 999;
        for (let l = 0; l < 4; l++) {
          const lx = W * 0.26 + l * (W * 0.16);
          const d = Math.abs(p.x - lx);
          if (d < bestD) { bestD = d; bestL = l; }
        }
        hitLyreLane(bestL);
      }
    });
    window.addEventListener('pointerup', () => { mouse.down = false; }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (!running || currentPage() !== 'genshin' || isTyping(e.target)) return;
      if (mode === 'fishing' && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault(); mouse.down = true;
      } else if (mode === 'lyre') {
        const li = LYRE_KEYS.indexOf((e.key || '').toLowerCase());
        if (li >= 0 && !e.repeat) { e.preventDefault(); hitLyreLane(li); }
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.key === ' ') mouse.down = false;
    });

    root.querySelectorAll('[data-gi-mg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.getAttribute('data-gi-mg') || 'balloons';
        root.querySelectorAll('[data-gi-mg]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        showIntro(false);
      });
    });
    elStart && elStart.addEventListener('click', start);
    pausers.push(() => { if (running) showIntro(false); });
    showIntro(false);
  })();

  /* ==========================================================================
     2. #SKIRK — ABYSSAL TRIAL ARCADE
        - Mode 'throw': Unlimited Throwing Simulation (Official v5.7 Web Event!)
        - Mode 'rift':  Havoc: Ruin — Void Rift Slash
     ========================================================================== */
  (function initSkirkArcade() {
    const root = byId('skirk-arcade');
    const cvs = byId('sk-mg-canvas');
    if (!root || !cvs || !cvs.getContext) return;
    const ctx = cvs.getContext('2d');
    const W = 960, H = 540;
    cvs.width = W; cvs.height = H;

    const elScore = byId('sk-mg-score');
    const elGauge = byId('sk-mg-gauge');
    const elTime = byId('sk-mg-time');
    const elBest = byId('sk-mg-best');
    const elOverlay = byId('sk-mg-overlay');
    const elOvTitle = byId('sk-mg-ov-title');
    const elOvDesc = byId('sk-mg-ov-desc');
    const elStart = byId('sk-mg-start');
    const elSupBar = byId('sk-mg-supports');
    const elBurstBtn = byId('sk-mg-burst-btn');
    const elNarwhalBtn = byId('sk-sup-narwhal');

    let mode = 'throw'; // 'throw' | 'rift'
    let running = false, raf = 0, lastTs = 0;
    let score = 0, combo = 0, timeLeft = 40, gauge = 0, lives = 3;
    let flashA = 0;
    let stars = Array.from({ length: 48 }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(0.8, 2.3), p: rand(0, 6.28) }));
    let fx = [], pops = [];

    // Throwing Sim state
    let support = 'slime'; // 'slime' | 'childe' | 'narwhal'
    let narwhalCharges = 1, hitsToCharge = 0;
    let dragging = false, aimX = W * 0.55, aimY = H * 0.42;
    let proj = [], wolves = [], wolfT = 0;
    const ORIGIN = { x: 132, y: H - 118 };

    // Rift Slash state
    let trail = [], orbs = [], orbT = 0;

    const bestKey = () => 'loxdpsy_sk_mg_best_' + mode;
    function addPop(x, y, text, color) { pops.push({ x, y, text, color: color || '#7ceeff', life: 1 }); }
    function burst(x, y, color, n) {
      for (let i = 0; i < (n || 12); i++) {
        const a = rand(0, Math.PI * 2), sp = rand(70, 260);
        fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(2, 5.5), color, life: 1 });
      }
    }
    function syncSupportUI() {
      if (elSupBar) elSupBar.hidden = mode !== 'throw';
      if (elBurstBtn) {
        elBurstBtn.hidden = mode !== 'rift';
        elBurstBtn.disabled = !running || gauge < 100;
        elBurstBtn.classList.toggle('is-ready', gauge >= 100);
        elBurstBtn.textContent = gauge >= 100 ? '✦ UNLEASH HAVOC: EXTINCTION (SPACE)' : ('SUBTLETY ' + Math.round(gauge) + '%');
      }
      if (elNarwhalBtn) {
        elNarwhalBtn.disabled = narwhalCharges <= 0 && running;
        elNarwhalBtn.classList.toggle('is-ready', narwhalCharges > 0);
        elNarwhalBtn.querySelector('span:last-child').textContent = 'Narwhal (' + narwhalCharges + ')';
      }
      root.querySelectorAll('[data-sk-sup]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-sk-sup') === support);
      });
    }
    function updateHud() {
      if (elScore) elScore.textContent = String(Math.round(score));
      if (elGauge) elGauge.textContent = mode === 'throw' ? (combo + '× · ' + narwhalCharges + '🐋') : (Math.round(gauge) + '% · ' + '♦'.repeat(Math.max(0, lives)));
      if (elTime) elTime.textContent = timeLeft.toFixed(1) + 's';
      if (elBest) elBest.textContent = String(loadBest(bestKey(), 0));
      syncSupportUI();
    }

    function showIntro(isEnd) {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (isEnd && score > loadBest(bestKey(), 0)) saveBest(bestKey(), Math.round(score));
      updateHud();
      if (mode === 'throw') {
        elOvTitle.textContent = isEnd ? ('SIMULATION CLEAR · ' + Math.round(score) + ' PTS') : 'Unlimited Throwing Simulation';
        elOvDesc.textContent = isEnd
          ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · Skirk nods silently from the Abyss.')
          : 'Inspired by Skirk\'s official v5.7 web event! Press, drag across the screen to aim, and release to throw Hydro Slimes, Tartaglia, or the All-Devouring Narwhal at Riftwolves (40s).';
      } else {
        elOvTitle.textContent = isEnd ? ('VOID RIFT CLEARED · ' + Math.round(score) + ' PTS') : 'Havoc: Ruin — Void Rift Slash';
        elOvDesc.textContent = isEnd
          ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · Serpent\'s Subtlety mastered.')
          : 'Sweep your pointer/blade to shatter Void Stars & absorb cyan Rifts (+Subtlety). Avoid crimson Abyssal Thorns! At 100% Subtlety press SPACE for Havoc: Extinction.';
      }
      elStart.textContent = isEnd ? 'Enter Again' : 'Start Trial';
      elOverlay.hidden = false;
      drawCosmos(0);
    }

    function spawnWolf() {
      const alpha = Math.random() < 0.24;
      wolves.push({
        x: rand(W * 0.42, W - 70),
        y: rand(H * 0.26, H - 96),
        vx: rand(-55, -24) * (alpha ? 0.78 : 1.15),
        vy: rand(-22, 22),
        r: alpha ? 32 : 23,
        hp: alpha ? 2 : 1,
        alpha,
        pts: alpha ? 380 : 160,
        phase: rand(0, 6.28)
      });
    }

    function unleashExtinction() {
      if (!running || mode !== 'rift' || gauge < 100) return;
      gauge = 0;
      flashA = 0.92;
      tone(140, 0.55, 0.12, 'sawtooth', 58);
      tone(880, 0.35, 0.08, 'sine', 1320);
      let cleared = 0;
      orbs.forEach((o) => {
        if (o.kind !== 'thorn') { cleared++; score += 220; burst(o.x, o.y, '#7ceeff', 14); }
        else { burst(o.x, o.y, '#c084fc', 10); }
      });
      orbs = [];
      addPop(W * 0.5, H * 0.42, 'HAVOC: EXTINCTION! +' + (cleared * 220 + 500), '#e0f2fe');
      score += 500;
      updateHud();
    }

    function start() {
      if (currentPage() !== 'skirk') return;
      score = 0; combo = 0; gauge = 0; lives = 3; flashA = 0;
      fx = []; pops = []; proj = []; wolves = []; wolfT = 0;
      trail = []; orbs = []; orbT = 0;
      narwhalCharges = 1; hitsToCharge = 0; support = 'slime';
      timeLeft = mode === 'throw' ? 40 : 45;
      if (mode === 'throw') { spawnWolf(); spawnWolf(); spawnWolf(); spawnWolf(); }
      elOverlay.hidden = true;
      running = true;
      lastTs = performance.now();
      tone(392, 0.2, 0.07, 'sine', 784);
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    function drawCosmos(t) {
      const g = ctx.createRadialGradient(W * 0.52, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.72);
      g.addColorStop(0, '#13163b');
      g.addColorStop(0.52, '#07091f');
      g.addColorStop(1, '#02030c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      stars.forEach((s) => {
        const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + s.p));
        ctx.fillStyle = 'rgba(186,230,253,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });
      // Subtle diagonal void rift crack in backdrop
      ctx.strokeStyle = 'rgba(139,92,246,.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W * 0.18, 0); ctx.lineTo(W * 0.52, H * 0.48); ctx.lineTo(W * 0.88, H); ctx.stroke();
    }

    function launchSupport(tx, ty) {
      let useSup = support;
      if (useSup === 'narwhal') {
        if (narwhalCharges <= 0) useSup = 'slime';
        else narwhalCharges--;
      }
      const dx = clamp(tx - ORIGIN.x, 80, W);
      const dy = clamp(ty - ORIGIN.y, -H, 160);
      const speedMul = useSup === 'narwhal' ? 1.55 : (useSup === 'childe' ? 1.85 : 1.72);
      proj.push({
        kind: useSup,
        x: ORIGIN.x,
        y: ORIGIN.y,
        vx: dx * speedMul,
        vy: dy * speedMul - 180,
        r: useSup === 'narwhal' ? 42 : (useSup === 'childe' ? 21 : 17),
        rot: 0,
        pierce: useSup === 'narwhal' ? 99 : (useSup === 'childe' ? 4 : 1)
      });
      tone(useSup === 'narwhal' ? 150 : (useSup === 'childe' ? 540 : 420), 0.18, 0.08, useSup === 'narwhal' ? 'sawtooth' : 'triangle', useSup === 'narwhal' ? 75 : 720);
      if (useSup === 'narwhal' && narwhalCharges === 0) support = 'childe';
      syncSupportUI();
    }

    function loop(now) {
      if (!running) return;
      if (currentPage() !== 'skirk') { showIntro(false); return; }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      timeLeft -= dt;
      if (timeLeft <= 0 || lives <= 0) { timeLeft = Math.max(0, timeLeft); showIntro(true); return; }

      drawCosmos(t);

      if (mode === 'throw') {
        // Abyssal ground floor
        ctx.fillStyle = 'rgba(110,231,255,.06)';
        ctx.fillRect(0, H - 56, W, 56);
        ctx.strokeStyle = 'rgba(110,231,255,.32)';
        ctx.beginPath(); ctx.moveTo(0, H - 56); ctx.lineTo(W, H - 56); ctx.stroke();

        // Skirk launch pedestal sigil
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,62,.9)';
        ctx.strokeStyle = '#7ceeff';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(ORIGIN.x, ORIGIN.y, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '900 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SKIRK', ORIGIN.x, ORIGIN.y - 2);
        ctx.fillStyle = '#c084fc';
        ctx.font = '700 9px ui-monospace, monospace';
        ctx.fillText(support.toUpperCase(), ORIGIN.x, ORIGIN.y + 12);
        ctx.restore();

        // Dotted parabolic aim preview while dragging!
        if (dragging) {
          const dx = clamp(aimX - ORIGIN.x, 80, W);
          const dy = clamp(aimY - ORIGIN.y, -H, 160);
          const spM = support === 'narwhal' ? 1.55 : (support === 'childe' ? 1.85 : 1.72);
          const vx0 = dx * spM, vy0 = dy * spM - 180;
          ctx.fillStyle = 'rgba(124,238,255,.72)';
          for (let s = 1; s <= 14; s++) {
            const st = s * 0.055;
            const px = ORIGIN.x + vx0 * st;
            const py = ORIGIN.y + vy0 * st + 0.5 * 580 * st * st;
            if (px > W || py > H - 40) break;
            ctx.beginPath(); ctx.arc(px, py, Math.max(2, 6 - s * 0.25), 0, Math.PI * 2); ctx.fill();
          }
          ctx.strokeStyle = 'rgba(192,132,252,.85)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(aimX, aimY, 16, 0, Math.PI * 2); ctx.stroke();
        }

        // Spawn Riftwolves
        wolfT -= dt;
        if (wolfT <= 0 && wolves.length < 7) {
          spawnWolf();
          wolfT = rand(0.65, 1.15);
        }
        wolves.forEach((w) => {
          w.x += w.vx * dt;
          w.y += (w.vy + Math.sin(t * 2.5 + w.phase) * 28) * dt;
          if (w.x < W * 0.34) { w.x = W * 0.34; w.vx = Math.abs(w.vx); }
          if (w.x > W - 48) { w.x = W - 48; w.vx = -Math.abs(w.vx); }
          if (w.y < 82) { w.y = 82; w.vy = Math.abs(w.vy); }
          if (w.y > H - 96) { w.y = H - 96; w.vy = -Math.abs(w.vy); }
          ctx.save();
          ctx.translate(w.x, w.y);
          ctx.fillStyle = w.alpha ? '#3b0764' : '#1e1b4b';
          ctx.strokeStyle = w.alpha ? '#f472b6' : '#a78bfa';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(0, 0, w.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Glowing wolf eyes + ears
          ctx.fillStyle = w.alpha ? '#f472b6' : '#c084fc';
          ctx.beginPath(); ctx.moveTo(-w.r * 0.6, -w.r * 0.5); ctx.lineTo(-w.r * 0.2, -w.r * 1.15); ctx.lineTo(0, -w.r * 0.6); ctx.fill();
          ctx.beginPath(); ctx.moveTo(w.r * 0.6, -w.r * 0.5); ctx.lineTo(w.r * 0.2, -w.r * 1.15); ctx.lineTo(0, -w.r * 0.6); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(-7, -3, 3, 0, Math.PI * 2); ctx.arc(5, -3, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e9d5ff';
          ctx.font = '800 9px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(w.alpha ? 'ALPHA' : 'RIFTWOLF', 0, w.r + 12);
          ctx.restore();
        });

        // Projectiles (Hydro Slime / Tartaglia / All-Devouring Narwhal!)
        proj = proj.filter((p) => {
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 580 * dt; p.rot += dt * (p.kind === 'childe' ? 14 : 4);
          if (p.x > W + 80 || p.y > H + 80) return false;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.kind === 'narwhal' ? Math.atan2(p.vy, p.vx) * 0.35 : p.rot);
          if (p.kind === 'slime') {
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0c4a6e'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('•ᴗ•', 0, 3);
          } else if (p.kind === 'childe') {
            ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = '900 8.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('CHILDE', 0, 3);
          } else {
            // Cosmic All-Devouring Narwhal!
            const ng = ctx.createLinearGradient(-56, 0, 56, 0);
            ng.addColorStop(0, '#4c1d95'); ng.addColorStop(0.6, '#7c3aed'); ng.addColorStop(1, '#6ee7ff');
            ctx.fillStyle = ng; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(0, 0, 56, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(84, -4); ctx.lineTo(52, 6); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '900 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('NARWHAL', 0, 3);
          }
          ctx.restore();

          for (let wi = wolves.length - 1; wi >= 0; wi--) {
            const w = wolves[wi];
            if (Math.hypot(p.x - w.x, p.y - w.y) <= p.r + w.r + (p.kind === 'narwhal' ? 28 : 4)) {
              w.hp -= p.kind === 'narwhal' ? 5 : 1;
              if (w.hp <= 0) {
                wolves.splice(wi, 1);
                combo++;
                hitsToCharge++;
                if (hitsToCharge >= 3 && p.kind !== 'narwhal') {
                  hitsToCharge = 0; narwhalCharges = Math.min(3, narwhalCharges + 1);
                  addPop(ORIGIN.x + 20, ORIGIN.y - 46, 'NARWHAL READY!', '#c084fc');
                }
                const pts = Math.round(w.pts * (1 + Math.min(2, combo * 0.15)));
                score += pts;
                burst(w.x, w.y, p.kind === 'narwhal' ? '#c084fc' : '#6ee7ff', p.kind === 'narwhal' ? 20 : 12);
                addPop(w.x, w.y - 14, '+' + pts, '#7ceeff');
                tone(640 + combo * 22, 0.10, 0.06, 'sine', 1020);
                if (p.kind === 'narwhal') flashA = Math.max(flashA, 0.24);
              } else {
                burst(w.x, w.y, '#f472b6', 6);
                addPop(w.x, w.y - 10, 'ARMOR CRACK!', '#f9a8d4');
              }
              p.pierce--;
              if (p.pierce <= 0) return false;
            }
          }
          return true;
        });
      } else {
        // Havoc: Ruin — Void Rift Slash
        orbT -= dt;
        if (orbT <= 0 && orbs.length < 10) {
          const r = Math.random();
          const kind = r < 0.22 ? 'thorn' : (r < 0.48 ? 'rift' : 'star');
          orbs.push({
            kind,
            x: rand(120, W - 120),
            y: H + 30,
            vx: rand(-115, 115),
            vy: rand(-620, -490),
            r: kind === 'rift' ? 27 : (kind === 'thorn' ? 23 : 22),
            rot: 0
          });
          orbT = rand(0.36, 0.66);
        }
        orbs = orbs.filter((o) => {
          o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 470 * dt; o.rot += dt * 3;
          if (o.y > H + 60) return false;
          ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
          if (o.kind === 'star') {
            ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(0, -o.r); ctx.lineTo(o.r * 0.72, 0); ctx.lineTo(0, o.r); ctx.lineTo(-o.r * 0.72, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (o.kind === 'rift') {
            ctx.fillStyle = 'rgba(139,92,246,.85)'; ctx.strokeStyle = '#7ceeff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#030414'; ctx.beginPath(); ctx.ellipse(0, 0, o.r * 0.28, o.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = '#450a0a'; ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.arc(0, 0, o.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fda4af'; ctx.font = '900 17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✕', 0, 1);
          }
          ctx.restore();
          return true;
        });
        // Blade slash ribbon trail
        trail = trail.filter((pt) => { pt.life -= dt * 5.2; return pt.life > 0; });
        if (trail.length > 1) {
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1], b = trail[i];
            ctx.strokeStyle = 'rgba(110,231,255,' + b.life.toFixed(2) + ')';
            ctx.lineWidth = 10 * b.life;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,' + b.life.toFixed(2) + ')';
            ctx.lineWidth = 3 * b.life;
            ctx.stroke();
          }
        }
      }

      fx = fx.filter((p) => {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 2.1;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; return true;
      });
      pops = pops.filter((p) => {
        p.y -= 48 * dt; p.life -= dt * 1.4;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
        ctx.font = '900 15px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1; return true;
      });
      if (flashA > 0) {
        ctx.fillStyle = 'rgba(224,242,254,' + flashA.toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
        flashA = Math.max(0, flashA - dt * 2.6);
      }
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    function sliceAt(x, y) {
      if (!running || mode !== 'rift') return;
      trail.push({ x, y, life: 1 });
      if (trail.length > 18) trail.shift();
      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        if (Math.hypot(o.x - x, o.y - y) <= o.r + 16) {
          orbs.splice(i, 1);
          if (o.kind === 'thorn') {
            lives--; combo = 0; flashA = 0.25;
            tone(140, 0.22, 0.09, 'sawtooth', 80);
            burst(o.x, o.y, '#f43f5e', 16);
            addPop(o.x, o.y, 'THORN! -1 ♦', '#fda4af');
          } else {
            combo++;
            const pts = (o.kind === 'rift' ? 200 : 120) + Math.min(180, combo * 15);
            score += pts;
            gauge = Math.min(100, gauge + (o.kind === 'rift' ? 22 : 10));
            burst(o.x, o.y, o.kind === 'rift' ? '#c084fc' : '#6ee7ff', 14);
            addPop(o.x, o.y, (o.kind === 'rift' ? 'RIFT +' : '+') + pts, o.kind === 'rift' ? '#d8b4fe' : '#7ceeff');
            tone(o.kind === 'rift' ? 760 : 540, 0.09, 0.06, 'sine', 1120);
          }
        }
      }
    }

    cvs.addEventListener('pointerdown', (e) => {
      if (!running) return;
      const p = pointerToCanvas(cvs, e);
      if (mode === 'throw') { dragging = true; aimX = p.x; aimY = p.y; }
      else { sliceAt(p.x, p.y); }
    });
    cvs.addEventListener('pointermove', (e) => {
      if (!running) return;
      const p = pointerToCanvas(cvs, e);
      if (mode === 'throw' && dragging) { aimX = p.x; aimY = p.y; }
      else if (mode === 'rift' && (e.pointerType === 'mouse' || e.buttons > 0)) { sliceAt(p.x, p.y); }
    });
    window.addEventListener('pointerup', () => {
      if (running && mode === 'throw' && dragging) {
        dragging = false;
        launchSupport(aimX, aimY);
      }
    }, { passive: true });

    root.querySelectorAll('[data-sk-sup]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = b.getAttribute('data-sk-sup');
        if (s === 'narwhal' && narwhalCharges <= 0 && running) return;
        support = s || 'slime';
        syncSupportUI();
      });
    });
    root.querySelectorAll('[data-sk-mg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.getAttribute('data-sk-mg') || 'throw';
        root.querySelectorAll('[data-sk-mg]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        showIntro(false);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (!running || currentPage() !== 'skirk' || isTyping(e.target)) return;
      if (mode === 'throw') {
        if (e.key === '1') { support = 'slime'; syncSupportUI(); }
        if (e.key === '2') { support = 'childe'; syncSupportUI(); }
        if (e.key === '3' && narwhalCharges > 0) { support = 'narwhal'; syncSupportUI(); }
      } else if (mode === 'rift' && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault(); unleashExtinction();
      }
    });
    elBurstBtn && elBurstBtn.addEventListener('click', unleashExtinction);
    elStart && elStart.addEventListener('click', start);
    pausers.push(() => { if (running) showIntro(false); });
    showIntro(false);
  })();

  /* ==========================================================================
     3. #ASTA — ANTI-MAGIC TRIAL ARCADE
        - Mode 'deflect': Demon-Slayer: Spell Deflect (Zetten Parry + Unite!)
        - Mode 'meteor':  Black Meteorite: Anti-Magic Chase
     ========================================================================== */
  (function initAstaArcade() {
    const root = byId('bc-arcade');
    const cvs = byId('bc-mg-canvas');
    if (!root || !cvs || !cvs.getContext) return;
    const ctx = cvs.getContext('2d');
    const W = 960, H = 540;
    cvs.width = W; cvs.height = H;

    const elScore = byId('bc-mg-score');
    const elUnion = byId('bc-mg-union');
    const elLives = byId('bc-mg-lives');
    const elBest = byId('bc-mg-best');
    const elOverlay = byId('bc-mg-overlay');
    const elOvTitle = byId('bc-mg-ov-title');
    const elOvDesc = byId('bc-mg-ov-desc');
    const elStart = byId('bc-mg-start');
    const elTouchBar = byId('bc-mg-touch');

    let mode = 'deflect'; // 'deflect' | 'meteor'
    let running = false, raf = 0, lastTs = 0;
    let score = 0, combo = 0, union = 0, unionLeft = 0, lives = 3, flashA = 0;
    let fx = [], pops = [];

    // Deflect state (3 lanes: 0=left, 1=center, 2=right)
    const LANES_X = [W * 0.25, W * 0.5, W * 0.75];
    let lane = 1, swingA = [0, 0, 0], spells = [], spellT = 0;
    const PARRY_Y = H - 106;

    // Meteorite state
    let ay = H * 0.5, avy = 0, thrust = false, gates = [], gateT = 0, speed = 285, mTrail = [];

    const bestKey = () => 'loxdpsy_bc_mg_best_' + mode;
    function addPop(x, y, text, color) { pops.push({ x, y, text, color: color || '#f4cf6e', life: 1 }); }
    function burst(x, y, color, n) {
      for (let i = 0; i < (n || 12); i++) {
        const a = rand(0, Math.PI * 2), sp = rand(80, 290);
        fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rand(2.5, 6), color, life: 1 });
      }
    }
    function updateHud() {
      if (elScore) elScore.textContent = String(Math.round(score));
      if (elUnion) elUnion.textContent = unionLeft > 0 ? ('UNITE ' + unionLeft.toFixed(1) + 's!') : (Math.round(union) + '%');
      if (elLives) elLives.textContent = '♣'.repeat(Math.max(0, lives)) || '0';
      if (elBest) elBest.textContent = String(loadBest(bestKey(), 0));
    }

    function activateUnite() {
      if (!running || union < 100 || unionLeft > 0) return;
      union = 0; unionLeft = 6.0; flashA = 0.85;
      addPop(W * 0.5, H * 0.42, 'DEVIL UNION · UNITE! (2×)', '#f4cf6e');
      if (window.BlackCloverSFX && typeof window.BlackCloverSFX.swordDraw === 'function') {
        try { window.BlackCloverSFX.swordDraw(); } catch {}
      }
      if (window.__giAstaPlayDryClip) { try { window.__giAstaPlayDryClip('asta-unite'); } catch {} }
      tone(120, 0.45, 0.11, 'sawtooth', 55);
    }

    function swingLane(l) {
      if (!running || mode !== 'deflect') return;
      lane = clamp(l, 0, 2);
      swingA[lane] = 1;
      let hit = false;
      for (let i = 0; i < spells.length; i++) {
        const s = spells[i];
        if (s.lane !== lane || s.reflected) continue;
        const d = Math.abs(s.y - PARRY_Y);
        if (d <= 62) {
          s.reflected = true;
          s.vy = -Math.abs(s.vy) * 1.9;
          hit = true;
          const perfect = d <= 28;
          combo++;
          const mul = (unionLeft > 0 ? 2 : 1) * Math.min(4, 1 + Math.floor(combo / 6));
          const pts = (perfect ? 250 : 140) * mul;
          score += pts;
          if (unionLeft <= 0) union = Math.min(100, union + (perfect ? 18 : 11));
          burst(LANES_X[lane], PARRY_Y, perfect ? '#ff2b31' : '#f4cf6e', perfect ? 16 : 10);
          addPop(LANES_X[lane], PARRY_Y - 34, (perfect ? 'ZETTEN! +' : 'DEFLECT +') + pts, perfect ? '#ff454a' : '#f4cf6e');
          if (window.BlackCloverSFX && typeof window.BlackCloverSFX.grimoireTick === 'function') {
            try { window.BlackCloverSFX.grimoireTick(); } catch {}
          }
          tone(perfect ? 420 : 280, 0.11, 0.08, 'sawtooth', 120);
          if (union >= 100 && unionLeft <= 0) addPop(W * 0.5, 92, '5-LEAF FULL — PRESS U FOR UNITE!', '#f4cf6e');
          break;
        }
      }
      if (!hit) tone(165, 0.07, 0.03, 'triangle', 95);
    }

    function showIntro(isEnd) {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (isEnd && score > loadBest(bestKey(), 0)) saveBest(bestKey(), Math.round(score));
      updateHud();
      if (mode === 'deflect') {
        elOvTitle.textContent = isEnd ? ('ANTI-MAGIC SCORE: ' + Math.round(score)) : 'Demon-Slayer: Spell Deflect';
        elOvDesc.textContent = isEnd
          ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · "MY MAGIC IS NEVER GIVING UP!"')
          : 'Reflect incoming magic orbs across 3 lanes (A / W / D, Arrow Keys, or click any lane) inside the crimson Zetten Ring! Press U at 100% for Devil Union: UNITE!';
      } else {
        elOvTitle.textContent = isEnd ? ('METEORITE SCORE: ' + Math.round(score)) : 'Black Meteorite: Anti-Magic Chase';
        elOvDesc.textContent = isEnd
          ? ('Best: ' + loadBest(bestKey(), 0) + ' pts · Surpass your limits!')
          : 'Hold SPACE / ↑ / Click to fly upward with Anti-Magic and slice through Spade Kingdom mana gates & 5-Leaf Seals!';
      }
      elStart.textContent = isEnd ? 'Surpass Limits' : 'Draw Sword';
      elOverlay.hidden = false;
      drawInkBg(0);
    }

    function start() {
      if (currentPage() !== 'asta') return;
      score = 0; combo = 0; union = 0; unionLeft = 0; lives = 3; flashA = 0;
      fx = []; pops = []; spells = []; spellT = 0.25; swingA = [0,0,0]; lane = 1;
      ay = H * 0.5; avy = 0; thrust = false; gates = []; gateT = 0.6; speed = 290; mTrail = [];
      elOverlay.hidden = true;
      running = true;
      lastTs = performance.now();
      tone(220, 0.16, 0.08, 'sawtooth', 440);
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    function drawInkBg(t) {
      ctx.fillStyle = unionLeft > 0 ? '#190205' : '#090204';
      ctx.fillRect(0, 0, W, H);
      // Radial manga speed-lines
      ctx.save();
      ctx.translate(W * 0.5, H * 0.45);
      ctx.strokeStyle = unionLeft > 0 ? 'rgba(255,36,42,.18)' : 'rgba(229,0,5,.08)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24 + t * (unionLeft > 0 ? 0.55 : 0.08);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 210, Math.sin(a) * 140); ctx.lineTo(Math.cos(a) * 680, Math.sin(a) * 460); ctx.stroke();
      }
      ctx.restore();
    }

    function loop(now) {
      if (!running) return;
      if (currentPage() !== 'asta') { showIntro(false); return; }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      if (lives <= 0) { showIntro(true); return; }
      if (unionLeft > 0) unionLeft = Math.max(0, unionLeft - dt);

      drawInkBg(t);

      if (mode === 'deflect') {
        spellT -= dt;
        const rate = Math.max(0.30, 0.78 - score * 0.00004);
        if (spellT <= 0) {
          const l = Math.floor(Math.random() * 3);
          const types = [
            { name: 'FIRE', c: '#f97316', rim: '#fde047' },
            { name: 'ICE',  c: '#38bdf8', rim: '#e0f2fe' },
            { name: 'DARK', c: '#9333ea', rim: '#f43f5e' }
          ];
          const tp = types[Math.floor(Math.random() * types.length)];
          spells.push({ lane: l, y: 52, vy: 280 + Math.min(260, score * 0.028), r: 22, c: tp.c, rim: tp.rim, reflected: false });
          spellT = rate * rand(0.8, 1.18);
        }

        // Draw 3 lanes + floating enemy grimoires + Zetten parry rings
        const labels = ['← / A', '↑ / W', '→ / D'];
        for (let l = 0; l < 3; l++) {
          const lx = LANES_X[l];
          swingA[l] = Math.max(0, swingA[l] - dt * 5.2);
          ctx.strokeStyle = 'rgba(229,0,5,.18)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lx, 62); ctx.lineTo(lx, PARRY_Y + 40); ctx.stroke();
          // Enemy grimoire at top
          ctx.fillStyle = '#1f0b12'; ctx.strokeStyle = '#d8b34c'; ctx.lineWidth = 1.8;
          ctx.fillRect(lx - 20, 22, 40, 28); ctx.strokeRect(lx - 20, 22, 40, 28);
          // Zetten parry ring
          ctx.strokeStyle = unionLeft > 0 ? '#f4cf6e' : (swingA[l] > 0.1 ? '#ff2b31' : 'rgba(229,0,5,.58)');
          ctx.lineWidth = swingA[l] > 0.1 ? 5 : 2.5;
          ctx.beginPath(); ctx.arc(lx, PARRY_Y, 36, 0, Math.PI * 2); ctx.stroke();
          if (swingA[l] > 0.05) {
            // Demon-Slayer crimson slash arc!
            ctx.strokeStyle = unionLeft > 0 ? 'rgba(244,207,110,' + swingA[l].toFixed(2) + ')' : 'rgba(255,36,42,' + swingA[l].toFixed(2) + ')';
            ctx.lineWidth = 14 * swingA[l];
            ctx.beginPath(); ctx.arc(lx, PARRY_Y + 14, 56, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(248,241,230,.72)';
          ctx.font = '800 11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(labels[l], lx, PARRY_Y + 58);
        }

        spells = spells.filter((s) => {
          s.y += s.vy * dt;
          if (!s.reflected && unionLeft > 0 && Math.abs(s.y - PARRY_Y) <= 22) {
            swingLane(s.lane); // Devil Union auto-cleave!
          }
          if (s.reflected && s.y <= 48) {
            burst(LANES_X[s.lane], 44, '#ff2b31', 10);
            score += 50;
            return false;
          }
          if (!s.reflected && s.y > PARRY_Y + 62) {
            lives--; combo = 0; flashA = 0.28;
            tone(110, 0.22, 0.09, 'sawtooth', 65);
            burst(LANES_X[s.lane], PARRY_Y + 30, '#e50005', 14);
            addPop(LANES_X[s.lane], PARRY_Y - 12, 'BREACHED! -1 ♣', '#ff6b6b');
            return false;
          }
          const lx = LANES_X[s.lane];
          ctx.fillStyle = s.reflected ? '#111' : s.c;
          ctx.strokeStyle = s.reflected ? '#ff2b31' : s.rim;
          ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.arc(lx, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          return true;
        });

        // Asta silhouette stance indicator
        const ax = LANES_X[lane];
        ctx.fillStyle = unionLeft > 0 ? '#111' : '#1b0709';
        ctx.strokeStyle = unionLeft > 0 ? '#f4cf6e' : '#ff2b31';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(ax - 24, H - 56, 48, 22, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 10px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(unionLeft > 0 ? 'UNITE' : 'ASTA', ax, H - 41);
      } else {
        // Black Meteorite flight
        speed = Math.min(540, speed + dt * 6.5);
        avy += (thrust ? -1180 : 1020) * dt;
        avy = clamp(avy, -420, 440);
        ay += avy * dt;
        if (ay < 28) { ay = 28; avy = 0; }
        if (ay > H - 28) { ay = H - 28; avy = 0; }

        gateT -= dt;
        if (gateT <= 0) {
          const gapH = Math.max(145, 200 - (speed - 290) * 0.16);
          const gapY = rand(gapH * 0.5 + 48, H - gapH * 0.5 - 48);
          gates.push({ x: W + 40, gapY, gapH, w: 34, scored: false, core: true, seal: Math.random() < 0.25 });
          gateT = Math.max(1.05, 1.68 - (speed - 290) * 0.0018);
        }

        const ax = 210;
        mTrail.push({ x: ax, y: ay, life: 1 });
        mTrail.forEach((m) => { m.x -= speed * dt; m.life -= dt * 2.5; });
        mTrail = mTrail.filter((m) => m.life > 0);
        if (mTrail.length > 1) {
          for (let i = 1; i < mTrail.length; i++) {
            ctx.strokeStyle = 'rgba(229,0,5,' + (mTrail[i].life * 0.85).toFixed(2) + ')';
            ctx.lineWidth = 18 * mTrail[i].life;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(mTrail[i - 1].x, mTrail[i - 1].y); ctx.lineTo(mTrail[i].x, mTrail[i].y); ctx.stroke();
          }
        }

        gates = gates.filter((g) => {
          g.x -= speed * dt;
          if (g.x < -60) return false;
          const topH = g.gapY - g.gapH * 0.5;
          const botY = g.gapY + g.gapH * 0.5;
          ctx.fillStyle = '#24050b'; ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
          ctx.fillRect(g.x, 0, g.w, topH); ctx.strokeRect(g.x, 0, g.w, topH);
          ctx.fillRect(g.x, botY, g.w, H - botY); ctx.strokeRect(g.x, botY, g.w, H - botY);
          if (g.core) {
            ctx.fillStyle = g.seal ? '#f4cf6e' : '#38bdf8';
            ctx.beginPath(); ctx.arc(g.x + g.w * 0.5, g.gapY, g.seal ? 13 : 10, 0, Math.PI * 2); ctx.fill();
            if (Math.hypot(ax - (g.x + g.w * 0.5), ay - g.gapY) < 30) {
              g.core = false;
              const pts = g.seal ? 300 : 120;
              score += pts;
              burst(ax + 12, ay, g.seal ? '#f4cf6e' : '#ff2b31', 12);
              addPop(ax + 24, ay - 22, (g.seal ? '5-LEAF +' : 'CORE +') + pts, '#f4cf6e');
              tone(g.seal ? 880 : 620, 0.12, 0.07, 'triangle', 1040);
            }
          }
          if (!g.scored && g.x + g.w < ax) { g.scored = true; score += 50; }
          if (ax + 14 > g.x && ax - 14 < g.x + g.w && (ay - 12 < topH || ay + 12 > botY)) {
            lives--; g.x = -99; flashA = 0.35;
            burst(ax, ay, '#e50005', 18);
            tone(110, 0.25, 0.1, 'sawtooth', 60);
            addPop(ax, ay - 20, 'HIT! -1 ♣', '#ff6b6b');
          }
          return true;
        });

        // Black Meteorite projectile emblem
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(clamp(avy / 600, -0.5, 0.5));
        ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#ff2b31'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-16, -13); ctx.lineTo(-8, 0); ctx.lineTo(-16, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      fx = fx.filter((p) => {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 2.2;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; return true;
      });
      pops = pops.filter((p) => {
        p.y -= 48 * dt; p.life -= dt * 1.45;
        if (p.life <= 0) return false;
        ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
        ctx.font = '900 15px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1; return true;
      });
      if (flashA > 0) {
        ctx.fillStyle = 'rgba(255,40,48,' + flashA.toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
        flashA = Math.max(0, flashA - dt * 2.8);
      }
      updateHud();
      raf = requestAnimationFrame(loop);
    }

    cvs.addEventListener('pointerdown', (e) => {
      if (!running) return;
      const p = pointerToCanvas(cvs, e);
      if (mode === 'deflect') {
        const l = p.x < W * 0.37 ? 0 : (p.x > W * 0.63 ? 2 : 1);
        swingLane(l);
      } else { thrust = true; }
    });
    window.addEventListener('pointerup', () => { thrust = false; }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (!running || currentPage() !== 'asta' || isTyping(e.target)) return;
      const k = (e.key || '').toLowerCase();
      if (mode === 'deflect') {
        if ((k === 'a' || e.key === 'ArrowLeft') && !e.repeat) { e.preventDefault(); swingLane(0); }
        else if ((k === 'w' || e.key === 'ArrowUp' || e.code === 'Space') && !e.repeat) { e.preventDefault(); swingLane(1); }
        else if ((k === 'd' || e.key === 'ArrowRight') && !e.repeat) { e.preventDefault(); swingLane(2); }
        else if (k === 'u' && !e.repeat) { e.preventDefault(); activateUnite(); }
      } else if (e.code === 'Space' || e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault(); thrust = true;
      }
    });
    document.addEventListener('keyup', (e) => {
      const k = (e.key || '').toLowerCase();
      if (e.code === 'Space' || e.key === 'ArrowUp' || k === 'w') thrust = false;
    });

    if (elTouchBar) {
      elTouchBar.querySelectorAll('[data-bc-lane]').forEach((b) => {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const v = b.getAttribute('data-bc-lane');
          if (v === 'unite') activateUnite();
          else if (mode === 'deflect') swingLane(Number(v) || 0);
          else thrust = true;
        });
      });
    }
    root.querySelectorAll('[data-bc-mg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.getAttribute('data-bc-mg') || 'deflect';
        root.querySelectorAll('[data-bc-mg]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        showIntro(false);
      });
    });
    elStart && elStart.addEventListener('click', start);
    pausers.push(() => { if (running) showIntro(false); });
    showIntro(false);
  })();

  /* ==========================================================================
     4. #DONTOLIVER — NITROUS GARAGE RACE (dontoliver.com/pages/garage REPLICA)
        Pseudo-3D High-Speed OutRun/Autobahn 3-Lap Circuit w/ Official N2O Voice!
     ========================================================================== */
  (function initNitrousGarageRace() {
    const root = byId('dt-garage-race');
    const cvs = byId('dt-gar-canvas');
    if (!root || !cvs || !cvs.getContext) return;
    const ctx = cvs.getContext('2d');
    const W = 960, H = 540;
    cvs.width = W; cvs.height = H;

    const elSpd = byId('dt-gar-spd');
    const elLap = byId('dt-gar-lap');
    const elTime = byId('dt-gar-time');
    const elPsi = byId('dt-gar-psi');
    const elPos = byId('dt-gar-pos');
    const elOverlay = byId('dt-gar-overlay');
    const elTitle = byId('dt-gar-ov-title');
    const elSub = byId('dt-gar-ov-sub');
    const elUnlock = byId('dt-gar-unlock');
    const elUser = byId('dt-gar-username');
    const elStart = byId('dt-gar-start');
    const elLb = byId('dt-gar-lb');
    const elPedL = byId('dt-gar-left');
    const elPedR = byId('dt-gar-right');
    const elPedN = byId('dt-gar-n2o');

    const CARS = {
      rosso:  { name: 'ROSSO F-919', body: '#dc2626', shade: '#7f1d1d', stripe: '#f4d03f', caliper: '#f4d03f', wing: '#111214', badge: 'F19' },
      p919:   { name: 'NO. 19 PORSCHE 919', body: '#f4f4f2', shade: '#b8bcc2', stripe: '#111214', caliper: '#f4d03f', wing: '#111214', badge: '19' },
      carbon: { name: 'CARBON STEALTH', body: '#1f2228', shade: '#090a0d', stripe: '#f4d03f', caliper: '#f4d03f', wing: '#f4d03f', badge: 'N°' }
    };
    const LB_KEY = 'loxdpsy_dt_garage_lb_v1';
    const LAP_LEN = 3200;
    const TOTAL_LAPS = 3;

    let carKey = 'rosso'; // Honors the user's red Ferrari-style request while offering No. 19 Porsche 919 & Carbon!
    let driverName = 'DON_19';
    let running = false, raf = 0, lastTs = 0;
    let countdown = 0;
    let dist = 0, speed = 0, playerX = 0, steerTilt = 0;
    let nitro = 100, boosting = false, boostCooldown = 0;
    let raceTime = 0, lap = 1, shake = 0, flashA = 0, bannerTxt = '', bannerT = 0;
    let keys = { left: false, right: false, boost: false, brake: false };
    let rivals = [], canisters = [], sparks = [];

    function readLb() {
      try {
        const raw = JSON.parse(localStorage.getItem(LB_KEY) || '[]');
        if (Array.isArray(raw) && raw.length) return raw;
      } catch {}
      return [
        { user: 'CACTUS_DON', car: 'NO. 19 PORSCHE 919', ms: 54820 },
        { user: 'STUTTGART',  car: 'ROSSO F-919',        ms: 58410 },
        { user: 'LOXDPSY',    car: 'CARBON STEALTH',     ms: 62190 }
      ];
    }
    function fmtTime(sec) {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      const cs = Math.floor((sec * 100) % 100);
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
    }
    function renderLb() {
      if (!elLb) return;
      const rows = readLb().slice(0, 5);
      elLb.innerHTML = '<strong style="letter-spacing:.12em;text-transform:uppercase;opacity:.75">GARAGE TIMES:</strong>' +
        rows.map((r, i) => '<span class="dt-gar__lb-row"><strong>#' + (i + 1) + '</strong> ' + r.user + ' &middot; ' + fmtTime(r.ms / 1000) + '</span>').join('');
    }
    function recordLb(ms) {
      const list = readLb();
      list.push({ user: (driverName || 'DRIVER').slice(0, 12).toUpperCase(), car: CARS[carKey].name, ms: Math.round(ms) });
      list.sort((a, b) => a.ms - b.ms);
      try { localStorage.setItem(LB_KEY, JSON.stringify(list.slice(0, 6))); } catch {}
      renderLb();
    }

    function trackCurve(z) {
      return Math.sin(z * 0.0022) * 1.15 + Math.sin(z * 0.0051 + 1.4) * 0.65;
    }
    function trackHill(z) {
      return Math.sin(z * 0.0031) * 26;
    }

    function showBanner(txt, dur) { bannerTxt = txt; bannerT = dur || 1.4; }

    function populateTrack() {
      rivals = [];
      const colors = ['#e5e7eb', '#2563eb', '#18181b', '#f59e0b', '#dc2626'];
      for (let i = 0; i < 14; i++) {
        rivals.push({
          z: 280 + i * 620 + rand(-80, 80),
          x: rand(-0.62, 0.62),
          spd: rand(155, 225),
          color: colors[i % colors.length]
        });
      }
      canisters = [];
      for (let i = 0; i < 18; i++) {
        canisters.push({
          z: 210 + i * 490,
          x: rand(-0.64, 0.64),
          taken: false
        });
      }
    }

    function fireRaceNitroVoice() {
      if (boostCooldown > 0) return;
      boostCooldown = 2.4;
      flashA = 0.28;
      showBanner('“ N I T R O U S ” · 980 PSI', 1.25);
      if (window.NitrousSFX) {
        try {
          if (typeof window.NitrousSFX.blastStart === 'function') window.NitrousSFX.blastStart();
          if (typeof window.NitrousSFX.tag === 'function') window.NitrousSFX.tag({ force: true });
        } catch {}
      }
    }

    function showScreen(kind) {
      running = false;
      window.__giDtRaceRunning = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (window.NitrousSFX && typeof window.NitrousSFX.blastEnd === 'function' && boosting) {
        try { window.NitrousSFX.blastEnd(); } catch {}
      }
      boosting = false;
      if (kind === 'finish') {
        recordLb(raceTime * 1000);
        if (elTitle) elTitle.textContent = 'GARAGE COMPLETE · ' + fmtTime(raceTime);
        if (elSub) elSub.textContent = driverName + ' // ' + CARS[carKey].name + ' // 3 LAPS CLEARED';
        if (elUnlock) elUnlock.hidden = false;
        if (elStart) elStart.textContent = 'RACE AGAIN';
      } else {
        if (elTitle) elTitle.textContent = 'NITROUS GARAGE';
        if (elSub) elSub.textContent = 'ENGINEERED ON THE ROAD · COMPLETE 3 LAPS TO UNLOCK BONUS TRACKS';
        if (elUnlock) elUnlock.hidden = true;
        if (elStart) elStart.textContent = 'START RACE';
      }
      if (elOverlay) elOverlay.hidden = false;
      drawFrame(0);
    }

    function startRace() {
      if (currentPage() !== 'dontoliver') return;
      const typed = elUser ? elUser.value.trim().replace(/[^a-zA-Z0-9_-]/g, '') : '';
      driverName = (typed || 'DON_19').toUpperCase();
      dist = 0; speed = 0; playerX = 0; steerTilt = 0;
      nitro = 100; boosting = false; boostCooldown = 0;
      raceTime = 0; lap = 1; shake = 0; flashA = 0; sparks = [];
      countdown = 1.9;
      populateTrack();
      showBanner('OPENING THE GARAGE', 0.9);
      if (elOverlay) elOverlay.hidden = true;
      running = true;
      window.__giDtRaceRunning = true;
      lastTs = performance.now();
      if (window.NitrousSFX && typeof window.NitrousSFX.open === 'function') {
        try { window.NitrousSFX.open(); } catch {}
      }
      raf = requestAnimationFrame(loop);
    }

    function drawSupercar(cx, cy, tilt, car, isBoost, isBrake) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt * 0.08);
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,.58)';
      ctx.beginPath(); ctx.ellipse(0, 32, 92, 16, 0, 0, Math.PI * 2); ctx.fill();
      // Wide rear tires + subtle camber
      ctx.fillStyle = '#090a0c';
      ctx.beginPath(); ctx.roundRect(-86, 2, 28, 34, 5); ctx.roundRect(58, 2, 28, 34, 5); ctx.fill();
      // Glowing yellow ceramic brake calipers inside inner rim!
      ctx.fillStyle = car.caliper;
      ctx.fillRect(-62, 11, 5, 16);
      ctx.fillRect(57, 11, 5, 16);
      // Lower rear diffuser
      ctx.fillStyle = '#0d0e11';
      ctx.beginPath(); ctx.roundRect(-64, 14, 128, 20, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.16)';
      for (let f = -42; f <= 42; f += 14) { ctx.beginPath(); ctx.moveTo(f, 16); ctx.lineTo(f, 33); ctx.stroke(); }
      // Sculpted lower chassis body
      const bg = ctx.createLinearGradient(0, -32, 0, 22);
      bg.addColorStop(0, car.body);
      bg.addColorStop(1, car.shade);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-78, 16); ctx.lineTo(-70, -10); ctx.lineTo(-44, -22);
      ctx.lineTo(44, -22); ctx.lineTo(70, -10); ctx.lineTo(78, 16);
      ctx.closePath(); ctx.fill();
      // Racing center stripe
      ctx.fillStyle = car.stripe;
      ctx.fillRect(-8, -22, 16, 38);
      // Teardrop Le Mans / Super-prototype cockpit canopy
      ctx.fillStyle = '#0b0d12';
      ctx.beginPath();
      ctx.moveTo(-36, -20); ctx.quadraticCurveTo(0, -52, 36, -20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.ellipse(-10, -31, 14, 4, -0.35, 0, Math.PI * 2); ctx.fill();
      // Elevated Carbon Aero Wing
      ctx.fillStyle = '#090a0d';
      ctx.fillRect(-36, -26, 6, 12); ctx.fillRect(30, -26, 6, 12);
      ctx.fillStyle = car.wing;
      ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-80, -34, 160, 10, 3); ctx.fill(); ctx.stroke();
      // Signature dual LED taillights (glow bright on brake!)
      const tlGlow = isBrake ? 1 : 0.72;
      ctx.fillStyle = 'rgba(255,34,42,' + tlGlow + ')';
      ctx.shadowColor = '#ff222a';
      ctx.shadowBlur = isBrake ? 22 : 10;
      ctx.beginPath();
      ctx.roundRect(-66, -4, 30, 8, 3);
      ctx.roundRect(36, -4, 30, 8, 3);
      ctx.fill();
      ctx.shadowBlur = 0;
      // Number plate badge
      ctx.fillStyle = '#111214';
      ctx.fillRect(-16, 1, 32, 14);
      ctx.fillStyle = '#f4d03f';
      ctx.font = '900 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(car.badge, 0, 11.5);
      // Twin N2O Exhaust flames when pushing NITROUS!
      if (isBoost) {
        const fl = 28 + Math.random() * 28;
        [-22, 22].forEach((ex) => {
          const fg = ctx.createRadialGradient(ex, 26, 2, ex, 26 + fl * 0.45, fl * 0.65);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.4, '#38bdf8');
          fg.addColorStop(0.75, '#f4d03f');
          fg.addColorStop(1, 'rgba(244,208,63,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.ellipse(ex, 26 + fl * 0.35, 11, fl * 0.6, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.restore();
    }

    function drawFrame(dt) {
      const shX = shake > 0 ? rand(-shake, shake) : 0;
      const shY = shake > 0 ? rand(-shake * 0.6, shake * 0.6) : 0;
      ctx.save();
      ctx.translate(shX, shY);

      // Lap-based sky palette: Lap 1 Stuttgart Concrete · Lap 2 Autobahn Dusk · Lap 3 Petersen Night
      const horY = Math.round(H * 0.44 + trackHill(dist) * 0.45);
      const sky = ctx.createLinearGradient(0, 0, 0, horY);
      if (lap === 1) {
        sky.addColorStop(0, '#c8cbd0'); sky.addColorStop(1, '#eceef0');
      } else if (lap === 2) {
        sky.addColorStop(0, '#1e293b'); sky.addColorStop(0.65, '#475569'); sky.addColorStop(1, '#f4d03f');
      } else {
        sky.addColorStop(0, '#050609'); sky.addColorStop(1, '#181a24');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(-12, -12, W + 24, horY + 14);

      // Architectural Stuttgart / Museum skyline + giant NITROUS watermark in mist
      ctx.fillStyle = lap === 1 ? 'rgba(17,18,20,.08)' : 'rgba(255,255,255,.07)';
      ctx.font = '900 112px "News Cycle", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NITROUS', W * 0.5 - trackCurve(dist) * 28, horY - 26);

      // Pseudo-3D segmented asphalt road strips (horizon -> bottom)
      const strips = 68;
      const roadH = H - horY;
      const baseCurve = trackCurve(dist);
      for (let i = 0; i < strips; i++) {
        const p0 = i / strips;
        const p1 = (i + 1) / strips;
        const y0 = horY + Math.pow(p0, 1.55) * roadH;
        const y1 = horY + Math.pow(p1, 1.55) * roadH + 1;
        const depth = 1 / Math.max(0.035, p0 + 0.035);
        const worldZ = dist + depth * 28;
        const alt = Math.floor(worldZ / 26) % 2 === 0;
        const curveOff = baseCurve * Math.pow(1 - p0, 2.15) * 260;
        const centerX = W * 0.5 + curveOff - playerX * p0 * 320;
        const halfW = 26 + p0 * 440;
        const kerbW = Math.max(3, halfW * 0.075);

        // Ground concrete/verge
        ctx.fillStyle = lap === 1
          ? (alt ? '#d8dade' : '#cfd2d6')
          : (lap === 2 ? (alt ? '#1f2530' : '#181d26') : (alt ? '#0c0d11' : '#08090c'));
        ctx.fillRect(-12, y0, W + 24, y1 - y0);

        // Racing kerbs (NITROUS yellow/black on Lap 1 & 3, red/white on Lap 2!)
        ctx.fillStyle = alt
          ? (lap === 2 ? '#dc2626' : '#f4d03f')
          : (lap === 1 ? '#111214' : '#f4f4f2');
        ctx.fillRect(centerX - halfW - kerbW, y0, (halfW + kerbW) * 2, y1 - y0);

        // Asphalt surface
        ctx.fillStyle = alt ? '#1d1f24' : '#17191e';
        ctx.fillRect(centerX - halfW, y0, halfW * 2, y1 - y0);

        // Checkered Start/Finish line strip near lap boundaries!
        const modLap = ((worldZ % LAP_LEN) + LAP_LEN) % LAP_LEN;
        if (modLap < 18) {
          ctx.fillStyle = alt ? '#ffffff' : '#111214';
          ctx.fillRect(centerX - halfW, y0, halfW * 2, y1 - y0);
        } else if (alt && p0 > 0.06) {
          // 3-lane dashed dividers
          ctx.fillStyle = 'rgba(255,255,255,.52)';
          const lw = Math.max(1.5, p0 * 5.5);
          ctx.fillRect(centerX - halfW * 0.34 - lw * 0.5, y0, lw, y1 - y0);
          ctx.fillRect(centerX + halfW * 0.34 - lw * 0.5, y0, lw, y1 - y0);
        }
      }

      // Draw projected N2O Canisters & Rival cars (sorted far -> near)
      const drawables = [];
      canisters.forEach((c) => {
        if (c.taken) return;
        const dz = c.z - dist;
        if (dz > 12 && dz < 720) drawables.push({ kind: 'can', dz, x: c.x, obj: c });
      });
      rivals.forEach((r) => {
        const dz = r.z - dist;
        if (dz > 16 && dz < 780) drawables.push({ kind: 'rival', dz, x: r.x, obj: r });
      });
      drawables.sort((a, b) => b.dz - a.dz);

      drawables.forEach((d) => {
        const p = clamp(28 / d.dz - 0.035, 0.01, 1.05);
        const sy = horY + Math.pow(p, 1.55) * roadH;
        const curveOff = baseCurve * Math.pow(1 - p, 2.15) * 260;
        const cx = W * 0.5 + curveOff - playerX * p * 320;
        const halfW = 26 + p * 440;
        const sx = cx + d.x * halfW * 0.85;
        const sc = clamp(p * 1.15, 0.08, 1.25);

        if (d.kind === 'can') {
          ctx.save(); ctx.translate(sx, sy - 16 * sc); ctx.scale(sc, sc);
          ctx.fillStyle = '#f4d03f'; ctx.strokeStyle = '#0b0c0e'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(-14, -22, 28, 42, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0b0c0e'; ctx.font = '900 11px ui-monospace, monospace'; ctx.textAlign = 'center';
          ctx.fillText('N₂O', 0, 4);
          ctx.restore();
        } else {
          ctx.save(); ctx.translate(sx, sy - 8 * sc); ctx.scale(sc * 0.85, sc * 0.85);
          ctx.fillStyle = 'rgba(0,0,0,.45)';
          ctx.beginPath(); ctx.ellipse(0, 18, 68, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = d.obj.color;
          ctx.beginPath(); ctx.roundRect(-62, -24, 124, 38, 8); ctx.fill();
          ctx.fillStyle = '#0b0d12';
          ctx.beginPath(); ctx.roundRect(-34, -40, 68, 18, 5); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-52, -8, 22, 7); ctx.fillRect(30, -8, 22, 7);
          ctx.restore();
        }
      });

      // Player supercar
      drawSupercar(W * 0.5, H - 78, steerTilt, CARS[carKey], boosting, keys.brake);

      // Tunnel-vision NITROUS speedlines when boosting!
      if (boosting || speed > 315) {
        const nL = boosting ? 22 : 10;
        ctx.strokeStyle = boosting ? 'rgba(244,208,63,.42)' : 'rgba(255,255,255,.22)';
        ctx.lineWidth = boosting ? 2.6 : 1.5;
        for (let i = 0; i < nL; i++) {
          const a = rand(0, Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(W * 0.5 + Math.cos(a) * 190, horY + Math.sin(a) * 110);
          ctx.lineTo(W * 0.5 + Math.cos(a) * 560, horY + Math.sin(a) * 340);
          ctx.stroke();
        }
      }

      // Sparks on overtake / bump / pickup
      sparks = sparks.filter((s) => {
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 2.8;
        if (s.life <= 0) return false;
        ctx.fillStyle = s.color; ctx.globalAlpha = Math.max(0, s.life);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; return true;
      });

      // In-canvas minimalist RPM + N2O gauge corner bar
      const barW = 190, bx = 22, by = H - 36;
      ctx.fillStyle = 'rgba(11,12,14,.76)';
      ctx.fillRect(bx, by, barW, 14);
      ctx.fillStyle = boosting ? '#38bdf8' : '#f4d03f';
      ctx.fillRect(bx + 2, by + 2, (barW - 4) * (nitro / 100), 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9.5px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('N₂O ' + Math.round(nitro * 9.8) + ' PSI  [SPACE]', bx, by - 5);

      // Gear indicator bottom-right
      const gear = Math.min(6, Math.max(1, Math.ceil(speed / 62)));
      ctx.fillStyle = 'rgba(11,12,14,.76)';
      ctx.fillRect(W - 92, H - 56, 70, 38);
      ctx.fillStyle = '#f4d03f';
      ctx.font = '900 18px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('G' + gear, W - 57, H - 31);

      // Start light countdown or NITROUS / LAP callout banner
      if (countdown > 0) {
        const num = Math.ceil(countdown);
        ctx.fillStyle = 'rgba(11,12,14,.78)';
        ctx.beginPath(); ctx.roundRect(W * 0.5 - 120, H * 0.25 - 32, 240, 64, 8); ctx.fill();
        ctx.fillStyle = '#f4d03f';
        ctx.font = '900 32px "News Cycle", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(num === 2 ? 'READY' : 'SET…', W * 0.5, H * 0.25 + 10);
      } else if (bannerT > 0) {
        ctx.globalAlpha = Math.min(1, bannerT * 2);
        ctx.fillStyle = 'rgba(11,12,14,.84)';
        ctx.beginPath(); ctx.roundRect(W * 0.5 - 190, 26, 380, 42, 4); ctx.fill();
        ctx.strokeStyle = '#f4d03f'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 15px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(bannerTxt, W * 0.5, 52);
        ctx.globalAlpha = 1;
      }

      if (flashA > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + flashA.toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
        flashA = Math.max(0, flashA - dt * 2.5);
      }
      ctx.restore();
    }

    function loop(now) {
      if (!running) return;
      if (currentPage() !== 'dontoliver') { showScreen('intro'); return; }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      shake = Math.max(0, shake - dt * 18);
      bannerT = Math.max(0, bannerT - dt);
      boostCooldown = Math.max(0, boostCooldown - dt);

      if (countdown > 0) {
        countdown -= dt;
        if (countdown <= 0) {
          countdown = 0;
          showBanner('GO! PRESS SPACE FOR NITROUS', 1.4);
          tone(880, 0.22, 0.08, 'triangle');
        }
      } else {
        raceTime += dt;
        const wantBoost = keys.boost && nitro > 2;
        if (wantBoost && !boosting) fireRaceNitroVoice();
        if (!wantBoost && boosting && window.NitrousSFX && typeof window.NitrousSFX.blastEnd === 'function') {
          try { window.NitrousSFX.blastEnd(); } catch {}
        }
        boosting = wantBoost;
        const maxSpd = boosting ? 378 : (Math.abs(playerX) > 0.94 ? 195 : 292);
        const accel = keys.brake ? -280 : (boosting ? 260 : 125);
        speed = clamp(speed + accel * dt, 0, maxSpd);
        if (!boosting && speed > maxSpd) speed -= 110 * dt;
        if (boosting) {
          nitro = Math.max(0, nitro - 31 * dt);
          shake = Math.max(shake, 2.2);
        } else {
          nitro = Math.min(100, nitro + 4.2 * dt);
        }

        // Steering + realistic curve centrifugal pull
        const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        steerTilt += (steer - steerTilt) * Math.min(1, dt * 11);
        const speedNorm = speed / 290;
        playerX += steer * dt * 1.48 * Math.max(0.35, speedNorm);
        playerX -= trackCurve(dist) * dt * 0.22 * speedNorm * speedNorm;
        playerX = clamp(playerX, -1.16, 1.16);

        dist += speed * dt * 1.65;
        const newLap = Math.floor(dist / LAP_LEN) + 1;
        if (newLap > TOTAL_LAPS) {
          showScreen('finish');
          return;
        }
        if (newLap !== lap) {
          lap = newLap;
          nitro = Math.min(100, nitro + 30);
          showBanner(lap === 2 ? 'LAP 2/3 · AUTOBAHN DUSK (+N₂O)' : 'FINAL LAP · PETERSEN NIGHT (+N₂O)', 1.8);
          tone(784, 0.22, 0.08, 'triangle', 1046);
        }

        // Rival movement & clean collision push
        let ahead = 0;
        rivals.forEach((r) => {
          r.z += r.spd * dt * 1.05;
          if (r.z > dist) ahead++;
          const dz = Math.abs(r.z - dist);
          if (dz < 28 && Math.abs(r.x - playerX) < 0.24) {
            speed = Math.max(95, speed * 0.56);
            playerX += playerX >= r.x ? 0.24 : -0.24;
            r.z = dist - 42;
            shake = 7.5;
            tone(130, 0.16, 0.09, 'sawtooth', 70);
            for (let k = 0; k < 12; k++) {
              sparks.push({ x: W * 0.5, y: H - 80, vx: rand(-220, 220), vy: rand(-180, -30), r: rand(2, 4), color: '#f4d03f', life: 1 });
            }
          }
        });
        // N2O Canister pickups
        canisters.forEach((c) => {
          if (c.taken) return;
          if (Math.abs(c.z - dist) < 34 && Math.abs(c.x - playerX) < 0.28) {
            c.taken = true;
            nitro = Math.min(100, nitro + 28);
            showBanner('+28% N₂O PRESSURE', 0.75);
            if (window.NitrousSFX && typeof window.NitrousSFX.swatch === 'function') {
              try { window.NitrousSFX.swatch(); } catch {}
            }
            for (let k = 0; k < 10; k++) {
              sparks.push({ x: W * 0.5, y: H - 90, vx: rand(-180, 180), vy: rand(-160, -20), r: rand(2.5, 5), color: '#f4d03f', life: 1 });
            }
          }
        });
        if (elPos) elPos.textContent = 'P' + Math.min(6, Math.max(1, Math.ceil(ahead / 2.5) + 1));
      }

      if (elSpd) elSpd.textContent = Math.round(speed) + ' KM/H';
      if (elLap) elLap.textContent = lap + '/' + TOTAL_LAPS;
      if (elTime) elTime.textContent = fmtTime(raceTime);
      if (elPsi) elPsi.textContent = Math.round(nitro * 9.8) + ' PSI';

      drawFrame(dt);
      raf = requestAnimationFrame(loop);
    }

    // Keyboard & touch pedal controls
    document.addEventListener('keydown', (e) => {
      if (!running || currentPage() !== 'dontoliver' || isTyping(e.target)) return;
      const k = (e.key || '').toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.left = true; }
      if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.right = true; }
      if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); keys.brake = true; }
      if (e.code === 'Space' || e.key === 'Shift' || k === 'n') { e.preventDefault(); keys.boost = true; }
    });
    document.addEventListener('keyup', (e) => {
      const k = (e.key || '').toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') keys.left = false;
      if (e.key === 'ArrowRight' || k === 'd') keys.right = false;
      if (e.key === 'ArrowDown' || k === 's') keys.brake = false;
      if (e.code === 'Space' || e.key === 'Shift' || k === 'n') keys.boost = false;
    });
    function bindHold(el, prop) {
      if (!el) return;
      const on = (e) => { e.preventDefault(); keys[prop] = true; };
      const off = () => { keys[prop] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    }
    bindHold(elPedL, 'left');
    bindHold(elPedR, 'right');
    bindHold(elPedN, 'boost');

    root.querySelectorAll('[data-dt-car]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.getAttribute('data-dt-car');
        if (!CARS[k]) return;
        carKey = k;
        root.querySelectorAll('[data-dt-car]').forEach((x) => x.classList.toggle('is-active', x === b));
        drawFrame(0);
      });
    });
    elStart && elStart.addEventListener('click', startRace);
    const backBtn = byId('dt-gar-back');
    backBtn && backBtn.addEventListener('click', () => {
      showScreen('intro');
      const top = byId('dt-top');
      if (top && top.scrollIntoView) top.scrollIntoView({ behavior: 'smooth' });
    });

    pausers.push(() => { if (running) showScreen('intro'); });
    renderLb();
    showScreen('intro');
  })();

  // Auto-pause active mini-game whenever switching SPA pages or tabbing away
  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(() => { window.__giPauseAllMinigames(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-page'] });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.__giPauseAllMinigames();
  });
})();
