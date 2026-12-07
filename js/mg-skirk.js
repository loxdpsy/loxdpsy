/* ============================================================================
   js/mg-skirk.js — #skirk 3D Abyssal Trial Full-Page Mini-Game (PR #58)
   Zero AI images, zero AI/TTS voices, zero emojis!
   100% Real Official Genshin Impact v5.7 Artwork, Voice-Overs (EN + JP),
   and Self-Hosted Official Genshin UI SFX + Real Freesound Crystal Shatter!
   Features:
     - Fluid WASD / Arrow movement + hover bob + directional flip
     - [SHIFT] / Right-Click VOID STEP Dash with cryo-violet afterimage trail
     - Void Rift orbs spawned by defeated foes — absorb via Dash or [C] Lance!
     - [E] Seven-Phase Flash (3-vector teleport cross-slash + real Skill VO)
     - [C] Abyssal Lance (Charged piercing void beam + absorbs Void Rifts)
     - [Q / SPACE] Havoc: Ruin (cracked-space fracture Ult + real Burst VO)
     - EN / JP official voice toggle + synced floating voice subtitle bar
     - Style Combo Rank (D / C / B / A / S / SS) + Supabase Global Top 10
   Modes:
     1. throw — Official v5.7 "Unlimited Throwing Simulation"
     2. rift  — Havoc: Ruin 3D Slash & Void Rift Absorption
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const WIKI = 'https://static.wikia.nocookie.net/gensin-impact/images/';
  const ART = {
    wallpaper: [
      WIKI + 'b/b5/Unlimited_Throwing_Simulation_Wallpaper.png/revision/latest',
      WIKI + '0/0b/Skirk_Character_Card.png/revision/latest'
    ],
    skirkSplash: [
      'https://enka.network/ui/UI_Gacha_AvatarImg_SkirkNew.png',
      'https://static.nanoka.cc/assets/gi/UI_Gacha_AvatarImg_SkirkNew.webp',
      'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_SkirkNew.png',
      'https://enka.network/ui/UI_AvatarIcon_SkirkNew.png'
    ],
    skirkIcon: hub.giUrls('UI_AvatarIcon_SkirkNew'),
    childe: hub.giUrls('UI_AvatarIcon_Tartaglia'),
    slimeWater: hub.giUrls('UI_MonsterIcon_Slime_Water_03'),
    narwhal: hub.giUrls('UI_MonsterIcon_Ptahur_Devourer'),
    whelpRock: hub.giUrls('UI_MonsterIcon_Hound_Kanis_Rock'),
    whelpElec: hub.giUrls('UI_MonsterIcon_Hound_Kanis_Electric'),
    houndRock: hub.giUrls('UI_MonsterIcon_Hound_Riftstalker_Rock'),
    houndElec: hub.giUrls('UI_MonsterIcon_Hound_Riftstalker_Electric'),
    heraldWater: hub.giUrls('UI_MonsterIcon_Abyss_Herald_Water'),
    heraldIce: hub.giUrls('UI_MonsterIcon_Abyss_Herald_Ice'),
    gifSlime: [WIKI + '1/17/Unlimited_Throwing_Simulation_Hydro_Slime.gif/revision/latest', ...hub.giUrls('UI_MonsterIcon_Slime_Water_03')],
    gifChilde: [WIKI + '8/83/Unlimited_Throwing_Simulation_Tartaglia.gif/revision/latest', ...hub.giUrls('UI_AvatarIcon_Tartaglia')],
    gifNarwhal: [WIKI + '0/06/Unlimited_Throwing_Simulation_All-Devouring_Narwhal.gif/revision/latest', ...hub.giUrls('UI_MonsterIcon_Ptahur_Devourer')]
  };

  const SUPPORTS = {
    slime:   { id: 'slime',   name: 'Hydro Slime',           dmg: 2, rad: 3.1, tag: 'ATK II · FAST ARC',   icon: ART.gifSlime,   sprite: ART.slimeWater, col: '#38bdf8' },
    childe:  { id: 'childe',  name: 'Tartaglia',             dmg: 3, rad: 4.5, tag: 'ATK III · RIPTIDE',   icon: ART.gifChilde,  sprite: ART.childe,     col: '#60a5fa' },
    narwhal: { id: 'narwhal', name: 'All-Devouring Narwhal', dmg: 6, rad: 6.8, tag: 'ATK V · VOID BREACH', icon: ART.gifNarwhal, sprite: ART.narwhal,    col: '#c084fc' }
  };

  const BEST_KEY = (m) => `loxdpsy_sk_mg_best_${m}`;

  function playGiUi(key, vol = 0.28, rate = 1.0) {
    if (!hub.isSfxOn()) return;
    if (window.GenshinSFX && typeof window.GenshinSFX.playReal === 'function') {
      try { window.GenshinSFX.playReal(key, vol, rate); return; } catch {}
    }
    hub.playTone(key === 'type' ? 760 : 580, 0.08, 'triangle', 0.045);
  }
  function playShatter(kind, vol = 0.36, rate = 1.0) {
    if (!hub.isSfxOn()) return;
    if (typeof window.__giPlaySkirkSfx === 'function') {
      try { window.__giPlaySkirkSfx(kind, vol, rate); return; } catch {}
    }
    hub.playTone(kind === 'subDrop' ? 78 : 520, 0.16, 'sawtooth', 0.06, 110);
  }

  function rankFor(combo) {
    if (combo >= 28) return { lbl: 'SS', cls: 'is-ss' };
    if (combo >= 18) return { lbl: 'S',  cls: 'is-s' };
    if (combo >= 12) return { lbl: 'A',  cls: '' };
    if (combo >= 7)  return { lbl: 'B',  cls: '' };
    if (combo >= 3)  return { lbl: 'C',  cls: '' };
    return { lbl: 'D', cls: '' };
  }

  hub.register('skirk', {
    page: 'skirk',
    theme: 'skirk',
    desktopOnly: false,
    title: 'Abyssal Trial',
    subtitle: 'SKIRK · V5.7 COMBAT SUITE · OFFICIAL EN/JP VOICE',
    backLabel: 'BACK TO SKIRK',
    loadingLabel: 'TEARING PRIMORDIAL RIFT...',
    backdrop: ART.wallpaper,
    modes: [
      { id: 'throw', label: 'Unlimited Throwing Sim', icon: ART.narwhal },
      { id: 'rift',  label: 'Havoc: Ruin Slash',      icon: ART.skirkIcon }
    ],
    mount(ctx) {
      const { viewport, threeKit } = ctx;
      const initLang = typeof window.__giGetSkirkVoLang === 'function' ? window.__giGetSkirkVoLang() : 'en';

      viewport.innerHTML = `
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-billboards"></div>
        <div class="mg-layer-ui">
          <div class="mg-hud-top">
            <div class="mg-hud-cluster">
              <div class="mg-sk-rank" data-s="rank" title="Combat Style Rank">D</div>
              <div class="mg-stat-pill"><small>SCORE</small><strong data-s="score">0</strong></div>
              <div class="mg-stat-pill"><small data-s="g-lbl">COMBO</small><strong data-s="gauge">0×</strong></div>
              <div class="mg-stat-pill"><small>RIFTS</small><strong data-s="rifts">0</strong></div>
              <div class="mg-stat-pill"><small>TIME</small><strong data-s="time">45.0s</strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-s="best">0</strong></div>
            </div>
            <div class="mg-hud-cluster">
              <div class="mg-sk-lang" role="group" aria-label="Skirk voice language">
                <button type="button" data-svo="en" class="${initLang === 'en' ? 'is-active' : ''}">VO: EN</button>
                <button type="button" data-svo="jp" class="${initLang === 'jp' ? 'is-active' : ''}">VO: JP</button>
              </div>
              <button class="mg-sk-burst" data-s="burst" type="button" hidden disabled>SUBTLETY 0%</button>
            </div>
          </div>

          <div class="mg-sk-vo" data-s="vo-bar" aria-live="polite">
            <small data-s="vo-tag">SKIRK</small>
            <strong data-s="vo-en"></strong>
            <span data-s="vo-sub"></span>
          </div>

          <div class="mg-sk-supports" data-s="supports" role="group" aria-label="Select throwable support">
            <button class="mg-sk-sup is-active" type="button" data-sup="slime"></button>
            <button class="mg-sk-sup" type="button" data-sup="childe"></button>
            <button class="mg-sk-sup is-narwhal-ready" type="button" data-sup="narwhal"></button>
          </div>

          <div class="mg-skill-dock" data-s="skills">
            <button class="mg-skill-btn is-ready" type="button" data-sk="dash" style="--sk-col:#93c5fd">
              <strong>[SHIFT]</strong><small data-s="d-lbl">VOID STEP</small>
            </button>
            <button class="mg-skill-btn is-ready" type="button" data-sk="e" style="--sk-col:#38bdf8">
              <strong>[E]</strong><small data-s="e-lbl">7-PHASE FLASH</small>
            </button>
            <button class="mg-skill-btn is-ready" type="button" data-sk="c" style="--sk-col:#c084fc">
              <strong>[C]</strong><small data-s="c-lbl">ABYSS LANCE</small>
            </button>
            <button class="mg-skill-btn mg-skill-btn--ult" type="button" data-sk="q" style="--sk-col:#f4d03f" disabled>
              <strong>[Q]</strong><small data-s="q-lbl">ULT 0%</small>
            </button>
          </div>

          <div class="mg-foot-hint" data-s="hint">A/D move · SHIFT Void Step · Drag &amp; fling · [1/2/3] Support · [E] Flash · [C] Lance · [Q] Ruin Ult</div>
        </div>

        <div class="mg-screen" data-s="screen">
          <div class="mg-panel" data-s="panel"></div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const bbLayer = viewport.querySelector('.mg-layer-billboards');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-s="${k}"]`);

      const rankEl = q('rank'), scoreEl = q('score'), gLblEl = q('g-lbl'), gaugeEl = q('gauge');
      const riftsEl = q('rifts'), timeEl = q('time'), bestEl = q('best');
      const burstBtn = q('burst'), supportsBar = q('supports'), hintEl = q('hint');
      const screenEl = q('screen'), panelEl = q('panel');
      const voBar = q('vo-bar'), voTag = q('vo-tag'), voEn = q('vo-en'), voSub = q('vo-sub');
      const btnDash = viewport.querySelector('[data-sk="dash"]');
      const btnE = viewport.querySelector('[data-sk="e"]');
      const btnC = viewport.querySelector('[data-sk="c"]');
      const btnQ = viewport.querySelector('[data-sk="q"]');
      const lblD = q('d-lbl'), lblE = q('e-lbl'), lblC = q('c-lbl'), lblQ = q('q-lbl');

      let voHideTimer = null;
      function triggerSkirkVo(category, opts = {}) {
        let vo = null;
        if (typeof window.__giPlaySkirkCombatVo === 'function') {
          try { vo = window.__giPlaySkirkCombatVo(category, opts); } catch {}
        }
        if (vo && vo.en) {
          const lang = typeof window.__giGetSkirkVoLang === 'function' ? window.__giGetSkirkVoLang() : 'en';
          voTag.textContent = vo.tag || 'SKIRK';
          voEn.textContent = lang === 'jp' && vo.sub ? `“${vo.sub}”` : `“${vo.en}”`;
          voSub.textContent = lang === 'jp' ? vo.en : (vo.sub || '');
          voBar.classList.add('is-show');
          clearTimeout(voHideTimer);
          voHideTimer = setTimeout(() => voBar.classList.remove('is-show'), category === 'burst' ? 2800 : 1850);
        }
      }

      // Wire EN/JP official VO switcher
      viewport.querySelectorAll('[data-svo]').forEach((b) => {
        b.addEventListener('click', () => {
          const lang = b.getAttribute('data-svo');
          if (typeof window.__giSetSkirkVoLang === 'function') window.__giSetSkirkVoLang(lang);
          viewport.querySelectorAll('[data-svo]').forEach((x) => x.classList.toggle('is-active', x === b));
          playGiUi('type', 0.25, 1.05);
          triggerSkirkVo('skill', { force: true });
        });
      });

      // Real movable Skirk splash sprite + translucent ghost afterimages
      const casterImg = hub.makeImg(ART.skirkSplash, 'Skirk', 'mg-skirk-caster');
      uiLayer.appendChild(casterImg);

      // Populate support buttons
      const supBtns = {};
      ['slime', 'childe', 'narwhal'].forEach((k, idx) => {
        const b = supportsBar.querySelector(`[data-sup="${k}"]`);
        const s = SUPPORTS[k];
        b.appendChild(hub.makeImg(s.icon, s.name));
        const tx = document.createElement('span');
        tx.innerHTML = `<strong>[${idx + 1}] ${s.name}</strong><small data-sub="${k}">${k === 'narwhal' ? 'CHARGES: 2' : s.tag}</small>`;
        b.appendChild(tx);
        b.addEventListener('click', () => selectSupport(k));
        supBtns[k] = b;
      });

      // ── Lean 60 FPS Three.js r160 3D Primordial Sea / Abyssal Void ─────────
      const THREE = threeKit && threeKit.THREE;
      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: true, toneMapping: true, exposure: 1.24, maxDpr: 1.25 }) : null;
      let scene = null, camera = null, portalRing = null, portalInner = null, shards = [], stars = null, seaMesh = null;

      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x05091b, 0.017);
        camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 160);
        camera.position.set(0, 4.4, 16.2);
        camera.lookAt(0, 1.4, -6);

        scene.add(new THREE.HemisphereLight(0x9be7ff, 0x160a2e, 1.15));
        const p1 = new THREE.PointLight(0x7dd3fc, 6.5, 55); p1.position.set(-8, 10, 4); scene.add(p1);
        const p2 = new THREE.PointLight(0xa855f7, 6.5, 55); p2.position.set(9, 7, -12); scene.add(p2);

        seaMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(86, 86, 12, 12),
          new THREE.MeshStandardMaterial({ color: 0x091636, emissive: 0x0b1f48, roughness: 0.18, metalness: 0.85, wireframe: false })
        );
        seaMesh.rotation.x = -Math.PI / 2;
        seaMesh.position.set(0, -3.2, -16);
        scene.add(seaMesh);

        // Glowing subtle rift grid lines over Primordial Sea (single draw call!)
        const grid = new THREE.GridHelper(70, 18, 0x38bdf8, 0x1e2b5a);
        grid.position.set(0, -3.14, -14);
        grid.material.opacity = 0.28;
        grid.material.transparent = true;
        scene.add(grid);

        portalRing = new THREE.Mesh(
          new THREE.TorusGeometry(6.8, 0.18, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
        );
        portalRing.position.set(1.5, 4.4, -22);
        scene.add(portalRing);

        portalInner = new THREE.Mesh(
          new THREE.TorusGeometry(4.9, 0.11, 6, 6),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.86 })
        );
        portalInner.position.set(1.5, 4.4, -21.5);
        scene.add(portalInner);

        const shardGeo = new THREE.OctahedronGeometry(0.62, 0);
        const shardMatA = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.12 });
        const shardMatB = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.9, roughness: 0.14 });
        for (let i = 0; i < 12; i++) {
          const m = new THREE.Mesh(shardGeo, i % 2 === 0 ? shardMatA : shardMatB);
          const ang = (i / 12) * Math.PI * 2;
          const rad = 11 + (i % 3) * 3.8;
          m.userData = { ang, rad, spd: (i % 2 === 0 ? 1 : -1) * (0.16 + (i % 4) * 0.04), y: -0.5 + (i % 5) * 1.9 };
          m.position.set(Math.cos(ang) * rad, m.userData.y, -12 - (i % 4) * 3.5);
          m.scale.set(0.7, 1.9, 0.7);
          scene.add(m);
          shards.push(m);
        }

        const sc = 220;
        const sp = new Float32Array(sc * 3);
        for (let i = 0; i < sc; i++) {
          sp[i * 3] = (Math.random() - 0.5) * 76;
          sp[i * 3 + 1] = -2 + Math.random() * 28;
          sp[i * 3 + 2] = -4 - Math.random() * 44;
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
        stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.28, transparent: true, opacity: 0.86 }));
        scene.add(stars);
      }

      // ── Helpers: consistent 3D <-> 2D projection (works with & without WebGL)
      function proj(wx, wy, wz) {
        const dz = 16.2 - wz;
        if (dz < 1) return null;
        const f = (H * 0.86) / dz;
        return { x: W * 0.5 + wx * f, y: H * 0.52 - (wy - 1.4) * f, s: f };
      }

      // ── Combat & Movement State ────────────────────────────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'throw';
      let running = false, destroyed = false, rafId = 0;
      let lastTs = performance.now(), elapsed = 0;

      let score = 0, totalDmg = 0, combo = 0, maxCombo = 0, timeLeft = 45;
      let activeSup = 'slime', narwhalCharges = 2, hitsForWhale = 0, subtlety = 0;
      let absorbedRifts = 0;
      let cdDash = 0, cdE = 0, cdC = 0;
      let shatterFlash = 0, shakeT = 0, hitstopT = 0;

      // Movable Skirk rig state (normalized X ratio [0.09 .. 0.91] + dash velocity)
      let skX = 0.16, skVx = 0, skYOff = 0, skFacing = 1, dashT = 0;
      let afterimages = []; // { x, y, facing, life }
      const keys = Object.create(null);

      let enemies = [];     // { x, y, z, vx, vy, hp, maxHp, pts, isWhelp, basePx, el, hpFill, slashCd, knockVx, sx, sy, sr }
      let projectiles = []; // { x, y, z, vx, vy, vz, spec, el, trail }
      let voidRifts = [];   // { x, y, life, maxLife } (screen coords)
      let fxRings = [];     // { x, y, r, maxR, col, life }
      let fxBeams = [];     // { x1, y1, x2, y2, col, w, life }
      let fxCracks = [];    // cracked-space ult lines
      let particles = [];   // { x, y, vx, vy, col, sz, life }
      let slashPts = [];    // { x, y, t }
      let dragging = false, dragX = 0, dragY = 0;
      let spawnCd = 0;

      function emitBurst(x, y, col, n = 14) {
        for (let i = 0; i < n; i++) {
          if (particles.length > 110) particles.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 75 + Math.random() * 240;
          particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, col, sz: 2.5 + Math.random() * 4.5, life: 1 });
        }
      }

      function spawnVoidRift(sx, sy) {
        if (voidRifts.length >= 6) voidRifts.shift();
        voidRifts.push({ x: sx, y: sy, life: 9.0, maxLife: 9.0 });
      }

      function absorbRift(idx, bonusMult = 1) {
        const r = voidRifts[idx];
        if (!r) return;
        voidRifts.splice(idx, 1);
        absorbedRifts++;
        subtlety = Math.min(100, subtlety + 14);
        hitsForWhale = Math.min(4, hitsForWhale + 1);
        const pts = Math.round(90 * bonusMult);
        score += pts;
        fxRings.push({ x: r.x, y: r.y, r: 8, maxR: 72, col: '#c084fc', life: 1 });
        emitBurst(r.x, r.y, '#c084fc', 10);
        playGiUi('type', 0.24, 1.24);
        hub.spawnPop(uiLayer, r.x, r.y - 16, `RIFT ABSORBED +${pts}`, '#d8b4fe', 15);
      }

      function spawnUltCracks() {
        fxCracks = [];
        const cx = W * 0.52, cy = H * 0.44;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          const pts = [{ x: cx, y: cy }];
          let px = cx, py = cy;
          const segs = 4 + Math.floor(Math.random() * 3);
          for (let s = 0; s < segs; s++) {
            const len = 65 + Math.random() * 110;
            const da = (Math.random() - 0.5) * 0.48;
            px += Math.cos(a + da) * len;
            py += Math.sin(a + da) * len;
            pts.push({ x: px, y: py });
          }
          fxCracks.push({ pts, life: 1.0, col: i % 2 === 0 ? '#7dd3fc' : '#c084fc' });
        }
      }

      function clearEntities() {
        enemies.forEach((e) => e.el && e.el.remove());
        projectiles.forEach((p) => p.el && p.el.remove());
        enemies = []; projectiles = []; voidRifts = [];
        fxRings = []; fxBeams = []; fxCracks = []; particles = [];
        slashPts = []; afterimages = [];
      }

      function selectSupport(k) {
        if (k === 'narwhal' && narwhalCharges <= 0) {
          hub.spawnPop(uiLayer, W * 0.5, H - 125, 'HIT 4 FOES TO CHARGE NARWHAL', '#c084fc', 14);
          return;
        }
        activeSup = k;
        Object.entries(supBtns).forEach(([id, btn]) => btn.classList.toggle('is-active', id === k));
        playGiUi('type', 0.24, k === 'narwhal' ? 0.88 : (k === 'childe' ? 1.0 : 1.15));
      }

      function syncCasterTransform() {
        const bob = Math.sin(elapsed * 3.1) * 6;
        const tilt = Math.max(-14, Math.min(14, skVx * 18));
        casterImg.style.left = `${(skX * 100).toFixed(2)}%`;
        casterImg.style.bottom = `${Math.round(46 + skYOff + bob)}px`;
        casterImg.style.transform = `translateX(-50%) scaleX(${skFacing}) rotate(${(tilt * skFacing).toFixed(1)}deg)`;
        casterImg.classList.toggle('is-dashing', dashT > 0);
      }

      function syncHud() {
        scoreEl.textContent = Math.round(score).toLocaleString();
        gLblEl.textContent = mode === 'throw' ? 'COMBO' : 'SUBTLETY';
        gaugeEl.textContent = mode === 'throw' ? `${combo}×` : `${Math.min(100, Math.round(subtlety))}%`;
        riftsEl.textContent = String(voidRifts.length);
        timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        bestEl.textContent = hub.getBest(BEST_KEY(mode), 0).toLocaleString();

        const rk = rankFor(combo);
        rankEl.textContent = rk.lbl;
        rankEl.className = 'mg-sk-rank' + (rk.cls ? ' ' + rk.cls : '');

        const nwSub = supportsBar.querySelector('[data-sub="narwhal"]');
        if (nwSub) nwSub.textContent = narwhalCharges > 0 ? `CHARGES: ${narwhalCharges}` : `CHARGE ${hitsForWhale}/4`;
        if (supBtns.narwhal) {
          supBtns.narwhal.classList.toggle('is-narwhal-ready', narwhalCharges > 0);
          supBtns.narwhal.style.opacity = narwhalCharges > 0 ? '1' : '0.62';
        }

        const qReady = running && (subtlety >= 100 || (mode === 'throw' && hitsForWhale >= 4));
        burstBtn.hidden = mode !== 'rift';
        burstBtn.disabled = !qReady;
        burstBtn.classList.toggle('is-ready', qReady);
        burstBtn.textContent = qReady ? 'HAVOC: RUIN [Q]' : `SUBTLETY ${Math.round(subtlety)}%`;

        const dOk = running && cdDash <= 0;
        const eOk = running && cdE <= 0;
        const cOk = running && cdC <= 0;
        btnDash.disabled = !dOk; btnDash.classList.toggle('is-ready', dOk);
        lblD.textContent = cdDash > 0 ? `CD ${cdDash.toFixed(1)}s` : 'VOID STEP';
        btnE.disabled = !eOk; btnE.classList.toggle('is-ready', eOk);
        lblE.textContent = cdE > 0 ? `CD ${cdE.toFixed(1)}s` : '7-PHASE FLASH';
        btnC.disabled = !cOk; btnC.classList.toggle('is-ready', cOk);
        lblC.textContent = cdC > 0 ? `CD ${cdC.toFixed(1)}s` : (voidRifts.length > 0 ? `ABSORB (${voidRifts.length})` : 'ABYSS LANCE');
        btnQ.disabled = !qReady; btnQ.classList.toggle('is-ready', qReady);
        lblQ.textContent = qReady ? 'RUIN READY' : `ULT ${Math.min(100, Math.round(mode === 'throw' ? Math.max(subtlety, (hitsForWhale / 4) * 100) : subtlety))}%`;
      }

      function configureModeChrome() {
        supportsBar.hidden = mode !== 'throw';
        burstBtn.hidden = mode !== 'rift';
        skX = mode === 'throw' ? 0.16 : 0.50;
        skFacing = 1;
        syncCasterTransform();
        hintEl.textContent = mode === 'throw'
          ? 'A/D move Skirk · SHIFT Void Step · Drag & release to fling · [1/2/3] Support · [E] Flash · [C] Lance · [Q] Ruin Ult'
          : 'A/D move · Swipe/Click to Void-Slash foes · Collect Void Rifts · SHIFT Dash · [E] Flash · [C] Absorb Lance · [Q/Space] Ruin Ult';
      }

      function renderStartPanel(endSummary = null) {
        screenEl.hidden = false;
        const best = hub.getBest(BEST_KEY(mode), 0);
        panelEl.innerHTML = '';

        const h = document.createElement('h2');
        h.style.cssText = 'margin:0;font-size:clamp(1.42rem,2.5vw,2.05rem);color:#eef8ff;letter-spacing:.02em';
        h.textContent = endSummary
          ? `${endSummary.banner} · ${Math.round(score).toLocaleString()} PTS`
          : (mode === 'throw' ? 'Unlimited Throwing Simulation' : 'Havoc: Ruin — Void Slash');
        panelEl.appendChild(h);

        const p = document.createElement('p');
        p.style.cssText = 'margin:0;max-width:58ch;font-size:12.5px;line-height:1.5;color:#cfe7fb';
        p.textContent = endSummary
          ? `${endSummary.detail} · Best: ${best.toLocaleString()} · Switch EN/JP voice anytime in the top bar.`
          : (mode === 'throw'
            ? 'Move Skirk freely with A/D, Void Step with SHIFT, and fling Hydro Slimes, Tartaglia, and the All-Devouring Narwhal along a live parabolic arc. Chain [E] Seven-Phase Flash, [C] Abyssal Lance, and [Q] Havoc: Ruin with official EN/JP Genshin voice lines.'
            : 'Dash Skirk across the Primordial Sea along every slash vector. Defeated foes drop Void Rifts — dash through them or press [C] Abyssal Lance to absorb Serpent’s Subtlety and unleash [Q] Havoc: Ruin.');
        panelEl.appendChild(p);

        if (mode === 'throw') {
          const grid = document.createElement('div');
          grid.className = 'mg-sk-preview-grid';
          Object.values(SUPPORTS).forEach((s) => {
            const card = document.createElement('div');
            card.className = 'mg-sk-preview';
            card.appendChild(hub.makeImg(s.icon, s.name));
            const meta = document.createElement('div');
            meta.innerHTML = `<strong>${s.name}</strong><small>${s.tag}</small>`;
            card.appendChild(meta);
            grid.appendChild(card);
          });
          panelEl.appendChild(grid);
        } else {
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          [ART.skirkIcon, ART.whelpElec, ART.houndRock, ART.heraldWater, ART.heraldIce].forEach((u) => {
            strip.appendChild(hub.makeImg(u, 'Abyssal Unit'));
          });
          panelEl.appendChild(strip);
        }

        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-skirk-btn';
        btn.textContent = endSummary ? 'RETRY TRIAL' : 'START ABYSSAL TRIAL';
        btn.addEventListener('click', startGame);
        row.appendChild(btn);

        if (endSummary) {
          const lbBtn = document.createElement('button');
          lbBtn.type = 'button';
          lbBtn.className = 'mg-back-btn';
          lbBtn.textContent = 'VIEW TOP 10';
          lbBtn.addEventListener('click', () => hub.openLeaderboard());
          row.appendChild(lbBtn);
        }
        panelEl.appendChild(row);
      }

      function spawnEnemy(presetX = null) {
        const isThrow = mode === 'throw';
        const r = Math.random();
        let isWhelp = true, hp = 2, pts = 70, urls = r < 0.5 ? ART.whelpRock : ART.whelpElec, basePx = 96;
        if (!isThrow && r > 0.78) {
          isWhelp = false; hp = 3; pts = 220; urls = r > 0.89 ? ART.heraldWater : ART.heraldIce; basePx = 124;
        } else if (r > 0.56) {
          isWhelp = false; hp = isThrow ? 5 : 2; pts = 135; urls = r > 0.78 ? ART.houndElec : ART.houndRock; basePx = 118;
        }
        const x = presetX !== null ? presetX : (isThrow ? (9 + Math.random() * 6.5) : ((Math.random() - 0.5) * 16.5));
        const y = isThrow ? (-0.7 + Math.random() * 5.1) : (7.8 - Math.random() * 1.6);
        const z = isThrow ? (-1.5 - Math.random() * 7.5) : (-2.5 - Math.random() * 9.5);

        const wrap = document.createElement('div');
        wrap.className = 'mg-sprite';
        const hpBar = document.createElement('div');
        hpBar.className = 'mg-sprite__hp';
        const hpFill = document.createElement('i');
        hpFill.style.width = '100%';
        hpBar.appendChild(hpFill);
        wrap.appendChild(hpBar);

        const im = hub.makeImg(urls, isWhelp ? 'Rifthound Whelp' : 'Rifthound');
        im.style.filter = isWhelp
          ? 'drop-shadow(0 8px 16px rgba(0,0,0,.72)) drop-shadow(0 0 12px rgba(125,211,252,.42))'
          : 'drop-shadow(0 12px 22px rgba(0,0,0,.8)) drop-shadow(0 0 16px rgba(192,132,252,.68))';
        wrap.appendChild(im);
        bbLayer.appendChild(wrap);

        enemies.push({
          x, y, z,
          vx: isThrow ? -(1.45 + Math.random() * 1.45) : (Math.random() - 0.5) * 2.1,
          vy: isThrow ? 0 : -(1.55 + Math.random() * 1.4),
          bobPh: Math.random() * Math.PI * 2,
          hp, maxHp: hp, pts, isWhelp, basePx,
          el: wrap, hpFill, slashCd: 0, knockVx: 0,
          sx: W * 0.7, sy: H * 0.45, sr: 44
        });
      }

      function damageEnemy(e, dmg, col = '#7dd3fc', dmgNumMult = 1) {
        e.hp -= dmg;
        e.knockVx = (e.sx >= skX * W ? 1 : -1) * 5.2;
        if (e.hpFill) e.hpFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
        const cryoVal = Math.round((8400 + dmg * 6900) * (1 + Math.min(1.5, combo * 0.06)) * dmgNumMult);
        totalDmg += cryoVal;
        fxRings.push({ x: e.sx, y: e.sy, r: 8, maxR: 52 + dmg * 8, col, life: 1 });
        emitBurst(e.sx, e.sy, col, dmg >= 4 ? 14 : 7);

        if (e.hp <= 0) {
          combo++; maxCombo = Math.max(maxCombo, combo);
          const mult = 1 + Math.min(1.6, combo * 0.05);
          const gain = Math.round(e.pts * mult);
          score += gain;
          subtlety = Math.min(100, subtlety + (e.isWhelp ? 11 : 17));
          hitsForWhale++;
          if (hitsForWhale >= 4) {
            hitsForWhale = 0;
            if (narwhalCharges < 3) {
              narwhalCharges++;
              hub.spawnPop(uiLayer, W * 0.5, H - 122, 'NARWHAL CHARGE +1', '#d8b4fe', 16);
            }
          }
          // Spawn absorbable Void Rift orb!
          if (mode === 'rift' || Math.random() < 0.45) {
            spawnVoidRift(e.sx, e.sy);
          }
          hub.spawnPop(uiLayer, e.sx, e.sy - 18, `${(cryoVal / 1000).toFixed(1)}k  +${gain}`, col, dmg >= 4 ? 20 : 16);
          e.el.remove();
          return true;
        }
        hub.spawnPop(uiLayer, e.sx, e.sy - 14, `${(cryoVal / 1000).toFixed(1)}k`, '#e0f2fe', 14);
        return false;
      }

      // ── [SHIFT] / Right-Click: VOID STEP Dash w/ afterimage trail ──────────
      function castVoidStep(dirHint = 0) {
        if (!running || cdDash > 0) return;
        cdDash = 1.45;
        dashT = 0.24;
        const dir = dirHint !== 0
          ? Math.sign(dirHint)
          : ((keys['d'] || keys['arrowright']) ? 1 : ((keys['a'] || keys['arrowleft']) ? -1 : skFacing));
        skFacing = dir;
        const startX = skX;
        const targetX = Math.max(0.09, Math.min(0.91, skX + dir * 0.22));
        for (let g = 0; g < 4; g++) {
          const t = g / 4;
          afterimages.push({ x: (startX + (targetX - startX) * t) * W, y: H - 46 - 120, facing: skFacing, life: 0.9 - t * 0.15 });
        }
        fxBeams.push({ x1: startX * W, y1: H - 140, x2: targetX * W, y2: H - 140, col: '#7dd3fc', w: 18, life: 1 });
        skX = targetX;
        skVx = dir * 0.35;
        playGiUi('task', 0.3, 1.32);
        triggerSkirkVo('light');
        // Auto-absorb Void Rifts along the dash path!
        const minPx = Math.min(startX, targetX) * W - 70;
        const maxPx = Math.max(startX, targetX) * W + 70;
        for (let i = voidRifts.length - 1; i >= 0; i--) {
          if (voidRifts[i].x >= minPx && voidRifts[i].x <= maxPx) absorbRift(i, 1.25);
        }
        syncCasterTransform();
        syncHud();
      }

      // ── [E] Havoc: Warp — Seven-Phase Flash (3-vector teleport cross-slash) ─
      function castSevenPhaseFlash() {
        if (!running || cdE > 0) return;
        cdE = 4.2;
        shatterFlash = 0.42; shakeT = 0.22; hitstopT = 0.04;
        playGiUi('type', 0.34, 0.92);
        playShatter('crack', 0.36, 1.18);
        triggerSkirkVo('skill', { force: true });

        // 3 dramatic cross-arena Cryo slash vectors
        fxBeams.push({ x1: W * 0.08, y1: H * 0.72, x2: W * 0.92, y2: H * 0.24, col: '#7dd3fc', w: 12, life: 1 });
        fxBeams.push({ x1: W * 0.90, y1: H * 0.68, x2: W * 0.12, y2: H * 0.22, col: '#38bdf8', w: 10, life: 1 });
        fxBeams.push({ x1: W * 0.16, y1: H * 0.46, x2: W * 0.86, y2: H * 0.46, col: '#e0f2fe', w: 7, life: 1 });
        for (let g = 0; g < 3; g++) {
          afterimages.push({ x: W * (0.24 + g * 0.26), y: H * 0.56, facing: g % 2 === 0 ? 1 : -1, life: 0.95 });
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          if (damageEnemy(enemies[i], 2, '#7dd3fc', 1.35)) enemies.splice(i, 1);
        }
        subtlety = Math.min(100, subtlety + 22);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.38, 'SEVEN-PHASE FLASH', '#7dd3fc', 22);
        syncHud();
      }

      // ── [C] Charged Attack: Abyssal Lance (absorbs all Void Rifts!) ────────
      function castAbyssalLance() {
        if (!running || cdC > 0) return;
        cdC = 5.6;
        shatterFlash = 0.55; shakeT = 0.28; hitstopT = 0.05;
        playShatter('crack', 0.42, 0.88);
        triggerSkirkVo('charged', { force: true });

        const riftCount = voidRifts.length;
        for (let i = voidRifts.length - 1; i >= 0; i--) {
          fxBeams.push({ x1: voidRifts[i].x, y1: voidRifts[i].y, x2: skX * W, y2: H - 150, col: '#c084fc', w: 6, life: 1 });
          absorbRift(i, 1.5);
        }
        const lanceDmg = 3 + riftCount;
        const startX = skX * W;
        const endX = skFacing >= 0 ? W * 0.95 : W * 0.05;
        fxBeams.push({ x1: startX, y1: H * 0.52, x2: endX, y2: H * 0.34, col: '#c084fc', w: 22 + riftCount * 4, life: 1 });
        fxBeams.push({ x1: startX, y1: H * 0.52, x2: endX, y2: H * 0.34, col: '#ffffff', w: 6, life: 1 });

        for (let i = enemies.length - 1; i >= 0; i--) {
          if (damageEnemy(enemies[i], lanceDmg, '#d8b4fe', 1.7 + riftCount * 0.35)) enemies.splice(i, 1);
        }
        subtlety = Math.min(100, subtlety + 24);
        hub.spawnPop(
          uiLayer,
          W * 0.5,
          H * 0.34,
          riftCount > 0 ? `ABYSSAL LANCE · ${riftCount} RIFTS ABSORBED` : 'ABYSSAL LANCE [CA]',
          '#e9d5ff',
          23
        );
        syncHud();
      }

      // ── [Q / SPACE] Elemental Burst: Havoc: Ruin ───────────────────────────
      function triggerHavocRuin() {
        if (!running) return;
        const ready = subtlety >= 100 || (mode === 'throw' && hitsForWhale >= 4);
        if (!ready) return;
        subtlety = 0; hitsForWhale = 0;
        shatterFlash = 1.0; shakeT = 0.52; hitstopT = 0.09;
        spawnUltCracks();
        // Plays real official Skirk EN/JP burst .ogg + real glass shatter + sub-drop!
        triggerSkirkVo('burst', { force: true });
        if (typeof window.__giSkirkVoiceImpact === 'function') {
          try { window.__giSkirkVoiceImpact(Math.floor(Math.random() * 4)); } catch {}
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          if (damageEnemy(enemies[i], 99, '#e0f2fe', 2.8)) enemies.splice(i, 1);
        }
        hub.spawnPop(uiLayer, W * 0.5, H * 0.42, 'HAVOC: RUIN', '#e0f2fe', 34);
        syncHud();
      }

      function computeThrowVel(tx, ty) {
        const originX = (skX - 0.5) * 18;
        const originY = -1.6;
        const targetWx = ((tx / W) - 0.5) * 20;
        const targetWy = (0.52 - ty / H) * 14 + 1.4;
        const dx = targetWx - originX;
        const dy = targetWy - originY;
        const flight = 0.58;
        return { ox: originX, oy: originY, vx: dx / flight, vy: (dy + 0.5 * 14.5 * flight * flight) / flight };
      }

      function launchSupport(tx, ty) {
        const spec = SUPPORTS[activeSup] || SUPPORTS.slime;
        if (activeSup === 'narwhal') {
          if (narwhalCharges <= 0) { selectSupport('slime'); return; }
          narwhalCharges--;
        }
        casterImg.classList.remove('is-charging');
        casterImg.classList.add('is-throwing');
        setTimeout(() => casterImg.classList.remove('is-throwing'), 170);

        skFacing = tx >= skX * W ? 1 : -1;
        syncCasterTransform();

        const { ox, oy, vx, vy } = computeThrowVel(tx, ty);
        const wrap = document.createElement('div');
        wrap.className = 'mg-sprite';
        const im = hub.makeImg(spec.sprite, spec.name);
        im.style.filter = `drop-shadow(0 0 18px ${spec.col})`;
        wrap.appendChild(im);
        bbLayer.appendChild(wrap);

        projectiles.push({
          x: ox, y: oy, z: -2.0,
          vx, vy, vz: -2.6,
          spec, el: wrap, rot: 0
        });
        playGiUi('task', 0.28, spec.id === 'narwhal' ? 0.72 : 1.15);
        if (spec.id === 'narwhal') {
          playShatter('subDrop', 0.38, 1.0);
          triggerSkirkVo('skill');
        }
        if (activeSup === 'narwhal' && narwhalCharges <= 0) selectSupport('slime');
        syncHud();
      }

      burstBtn.addEventListener('click', triggerHavocRuin);
      btnDash.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castVoidStep(); });
      btnE.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSevenPhaseFlash(); });
      btnC.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castAbyssalLance(); });
      btnQ.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); triggerHavocRuin(); });

      function startGame() {
        clearEntities();
        score = 0; totalDmg = 0; combo = 0; maxCombo = 0; absorbedRifts = 0;
        timeLeft = 45;
        narwhalCharges = 2; hitsForWhale = 0; subtlety = 0;
        cdDash = 0; cdE = 0; cdC = 0;
        activeSup = 'slime';
        running = true;
        screenEl.hidden = true;
        configureModeChrome();
        for (let i = 0; i < (mode === 'throw' ? 5 : 4); i++) {
          spawnEnemy(mode === 'throw' ? (-1.2 + i * 2.9) : null);
        }
        spawnCd = 0.85;
        syncHud();
        playGiUi('open', 0.30, 1.05);
        triggerSkirkVo('skill', { force: true });
      }

      function finishGame() {
        running = false;
        const nb = hub.setBest(BEST_KEY(mode), score);
        if (score > 0) {
          hub.recordScore('skirk', mode, Math.round(score), {
            combo: maxCombo,
            meta: { rank: rankFor(maxCombo).lbl, rifts: absorbedRifts, dmg: totalDmg }
          });
        }
        triggerSkirkVo('victory', { force: true });
        syncHud();
        renderStartPanel({
          banner: score > 0 && Math.round(score) >= nb ? 'NEW RECORD' : 'TRIAL COMPLETE',
          detail: `Rank ${rankFor(maxCombo).lbl} · Max Combo ${maxCombo}× · Rifts Absorbed ${absorbedRifts} · Total Cryo DMG ${(totalDmg / 1000).toFixed(0)}k`
        });
      }

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        cfx.width = Math.round(W * dpr);
        cfx.height = Math.round(H * dpr);
        fx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (renderer && camera) {
          renderer.setSize(W, H, false);
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
        }
      }

      function performRiftSlashAt(x, y) {
        slashPts.push({ x, y, t: 0.24 });
        if (slashPts.length > 24) slashPts.shift();
        // Smoothly glide Skirk toward slash X vector!
        const targetNorm = Math.max(0.10, Math.min(0.90, x / W));
        const dx = targetNorm - skX;
        if (Math.abs(dx) > 0.03) {
          skFacing = dx > 0 ? 1 : -1;
          skX += dx * 0.16;
          if (Math.abs(dx) > 0.12 && afterimages.length < 12) {
            afterimages.push({ x: skX * W, y: H - 150, facing: skFacing, life: 0.55 });
          }
        }
        // Absorb nearby Void Rifts when slashing through them!
        for (let i = voidRifts.length - 1; i >= 0; i--) {
          if (Math.hypot(voidRifts[i].x - x, voidRifts[i].y - y) < 58) absorbRift(i, 1.0);
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          if (en.slashCd > 0) continue;
          if (Math.hypot(en.sx - x, en.sy - y) < en.sr + 38) {
            en.slashCd = 0.22;
            playGiUi('task', 0.25, 1.08 + Math.min(0.4, combo * 0.02));
            if (damageEnemy(en, 1, '#7dd3fc', 1.0)) enemies.splice(i, 1);
            syncHud();
          }
        }
      }

      const onDown = (e) => {
        if (!running || e.target.closest('button, input, .mg-screen, .mg-skill-dock, .mg-lb-drawer')) return;
        if (e.button === 2) { e.preventDefault(); castVoidStep(); return; }
        const r = viewport.getBoundingClientRect();
        dragX = e.clientX - r.left;
        dragY = e.clientY - r.top;
        dragging = true;
        if (mode === 'throw') {
          casterImg.classList.add('is-charging');
          skFacing = dragX >= skX * W ? 1 : -1;
        } else {
          performRiftSlashAt(dragX, dragY);
        }
      };
      const onMove = (e) => {
        const r = viewport.getBoundingClientRect();
        dragX = e.clientX - r.left;
        dragY = e.clientY - r.top;
        if (running && mode === 'rift') {
          performRiftSlashAt(dragX, dragY);
        }
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        if (running && mode === 'throw') launchSupport(dragX, dragY);
        else casterImg.classList.remove('is-charging');
      };
      const onCtxMenu = (e) => {
        if (running) { e.preventDefault(); castVoidStep(); }
      };
      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (!running || e.repeat) return;
        if (k === 'shift') { e.preventDefault(); castVoidStep(); return; }
        if (k === 'e') { e.preventDefault(); castSevenPhaseFlash(); return; }
        if (k === 'c') { e.preventDefault(); castAbyssalLance(); return; }
        if (k === 'q' || (k === ' ' && mode === 'rift')) { e.preventDefault(); triggerHavocRuin(); return; }
        if (mode === 'throw') {
          if (k === '1') selectSupport('slime');
          else if (k === '2') selectSupport('childe');
          else if (k === '3') selectSupport('narwhal');
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };

      viewport.addEventListener('pointerdown', onDown);
      viewport.addEventListener('pointermove', onMove);
      viewport.addEventListener('contextmenu', onCtxMenu);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      // ── 60 FPS Main Render Loop ────────────────────────────────────────────
      let hudTickAccum = 0;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const rawDt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        if (hitstopT > 0) {
          hitstopT -= rawDt;
          if (renderer && scene && camera) renderer.render(scene, camera);
          return;
        }
        const dt = rawDt;
        elapsed += dt;
        shatterFlash = Math.max(0, shatterFlash - dt * 2.2);
        shakeT = Math.max(0, shakeT - dt);
        dashT = Math.max(0, dashT - dt);
        cdDash = Math.max(0, cdDash - dt);
        cdE = Math.max(0, cdE - dt);
        cdC = Math.max(0, cdC - dt);

        if (THREE && scene && renderer && camera) {
          if (portalRing) portalRing.rotation.z = elapsed * 0.42;
          if (portalInner) { portalInner.rotation.z = -elapsed * 0.68; portalInner.rotation.x = Math.sin(elapsed * 0.55) * 0.22; }
          shards.forEach((m) => {
            m.userData.ang += m.userData.spd * dt;
            m.position.x = Math.cos(m.userData.ang) * m.userData.rad;
            m.position.y = m.userData.y + Math.sin(elapsed * 1.4 + m.userData.ang) * 0.55;
            m.rotation.y = elapsed * 0.85;
          });
          if (stars) stars.rotation.y = elapsed * 0.025;
          const sx = shakeT > 0 ? (Math.random() - 0.5) * 0.52 : 0;
          const sy = shakeT > 0 ? (Math.random() - 0.5) * 0.40 : 0;
          camera.position.set(sx + (skX - 0.5) * 1.8, 4.4 + sy, 16.2);
          camera.lookAt((skX - 0.5) * 0.8, 1.4, -6);
        }

        fx.clearRect(0, 0, W, H);
        if (!renderer) {
          const hg = fx.createRadialGradient(W * 0.54, H * 0.34, 24, W * 0.54, H * 0.34, Math.max(W, H) * 0.68);
          hg.addColorStop(0, 'rgba(139,92,246,.30)');
          hg.addColorStop(0.5, 'rgba(11,20,52,.66)');
          hg.addColorStop(1, 'rgba(4,7,18,.90)');
          fx.fillStyle = hg; fx.fillRect(0, 0, W, H);
          fx.strokeStyle = 'rgba(125,211,252,.18)'; fx.lineWidth = 1.2;
          for (let g = 1; g <= 7; g++) {
            const gy = H * (0.50 + (g / 7) * 0.50);
            fx.beginPath(); fx.moveTo(0, gy); fx.lineTo(W, gy); fx.stroke();
          }
          fx.strokeStyle = 'rgba(192,132,252,.42)'; fx.lineWidth = 2.5;
          fx.beginPath(); fx.arc(W * 0.54, H * 0.32, Math.min(W, H) * 0.13, 0, Math.PI * 2); fx.stroke();
        }

        // Smooth Skirk keyboard locomotion
        const moveIn = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
        if (running && moveIn !== 0) {
          skVx += (moveIn * 0.68 - skVx) * Math.min(1, 14 * dt);
          skFacing = moveIn;
        } else {
          skVx *= Math.pow(0.015, dt);
        }
        skX = Math.max(0.09, Math.min(0.91, skX + skVx * dt));
        syncCasterTransform();

        // Draw Void Step translucent afterimage silhouettes
        for (let i = afterimages.length - 1; i >= 0; i--) {
          const af = afterimages[i];
          af.life -= dt * 3.2;
          if (af.life <= 0) { afterimages.splice(i, 1); continue; }
          const g = fx.createRadialGradient(af.x, af.y, 6, af.x, af.y, 76);
          g.addColorStop(0, `rgba(125,211,252,${af.life * 0.45})`);
          g.addColorStop(0.55, `rgba(168,85,247,${af.life * 0.25})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          fx.fillStyle = g;
          fx.beginPath(); fx.ellipse(af.x, af.y, 44, 92, 0, 0, Math.PI * 2); fx.fill();
        }

        if (running) {
          timeLeft -= dt;
          if (timeLeft <= 0) { timeLeft = 0; finishGame(); }
          else {
            spawnCd -= dt;
            const cap = mode === 'throw' ? 8 : 7;
            if (spawnCd <= 0 && enemies.length < cap) {
              spawnEnemy();
              spawnCd = mode === 'throw' ? 0.92 : 0.72;
            }

            // Update Void Rifts (floating purple-cyan orbs; auto-collect if Skirk walks near!)
            for (let i = voidRifts.length - 1; i >= 0; i--) {
              const vr = voidRifts[i];
              vr.life -= dt;
              if (vr.life <= 0) { voidRifts.splice(i, 1); continue; }
              const pulse = 1 + Math.sin(elapsed * 7 + i) * 0.16;
              fx.save();
              fx.translate(vr.x, vr.y);
              fx.rotate(elapsed * 2.2);
              fx.strokeStyle = '#c084fc'; fx.lineWidth = 2.4;
              fx.beginPath(); fx.arc(0, 0, 17 * pulse, 0, Math.PI * 2); fx.stroke();
              fx.fillStyle = '#09071a';
              fx.beginPath(); fx.arc(0, 0, 11 * pulse, 0, Math.PI * 2); fx.fill();
              fx.fillStyle = '#7dd3fc';
              fx.beginPath();
              fx.moveTo(0, -14 * pulse); fx.lineTo(4, 0); fx.lineTo(0, 14 * pulse); fx.lineTo(-4, 0);
              fx.closePath(); fx.fill();
              fx.restore();
              if (Math.abs(vr.x - skX * W) < 58 && vr.y > H - 290) {
                absorbRift(i, 1.0);
              }
            }

            // Update enemies & project official sprites
            for (let i = enemies.length - 1; i >= 0; i--) {
              const e = enemies[i];
              e.slashCd = Math.max(0, e.slashCd - dt);
              e.x += (e.vx + e.knockVx) * dt;
              e.knockVx *= Math.pow(0.01, dt);
              e.y += e.vy * dt + (mode === 'throw' ? Math.sin(elapsed * 2.5 + e.bobPh) * 0.45 * dt : 0);

              if (mode === 'throw' && e.x < -12) {
                e.x = 12.5; combo = 0;
              } else if (mode === 'rift' && e.y < -4.2) {
                e.el.remove(); enemies.splice(i, 1); combo = 0; continue;
              }

              const p = proj(e.x, e.y, e.z);
              if (p) {
                const px = Math.max(46, Math.min(148, e.basePx * (14.5 / Math.max(6, 16.2 - e.z))));
                e.sx = p.x; e.sy = p.y; e.sr = px * 0.46;
                e.el.style.width = `${px}px`;
                e.el.style.height = `${px}px`;
                e.el.style.transform = `translate3d(${(p.x - px / 2).toFixed(1)}px, ${(p.y - px / 2).toFixed(1)}px, 0)`;
                // Subtle shadow ring beneath floating enemy
                fx.fillStyle = 'rgba(4,8,24,.36)';
                fx.beginPath(); fx.ellipse(p.x, p.y + px * 0.44, px * 0.34, px * 0.09, 0, 0, Math.PI * 2); fx.fill();
              }
            }

            // Update thrown supports in Throw mode
            for (let i = projectiles.length - 1; i >= 0; i--) {
              const pr = projectiles[i];
              pr.x += pr.vx * dt;
              pr.y += pr.vy * dt;
              pr.z += pr.vz * dt;
              pr.vy -= 14.5 * dt;
              pr.rot += 460 * dt;

              const p = proj(pr.x, pr.y, pr.z);
              let exploded = false;
              if (p) {
                const sz = pr.spec.id === 'narwhal' ? 116 : 74;
                pr.el.style.width = `${sz}px`;
                pr.el.style.height = `${sz}px`;
                pr.el.style.transform = `translate3d(${(p.x - sz / 2).toFixed(1)}px, ${(p.y - sz / 2).toFixed(1)}px, 0) rotate(${pr.rot.toFixed(0)}deg)`;

                for (const en of enemies) {
                  if (Math.hypot(en.sx - p.x, en.sy - p.y) < en.sr + sz * 0.42) { exploded = true; break; }
                }
              }
              if (exploded || pr.y < -4.2 || pr.z < -18) {
                const impactP = p || { x: W * 0.5, y: H * 0.5 };
                if (exploded) {
                  const radPx = pr.spec.rad * 34;
                  fxRings.push({ x: impactP.x, y: impactP.y, r: 12, maxR: radPx, col: pr.spec.col, life: 1 });
                  emitBurst(impactP.x, impactP.y, pr.spec.col, pr.spec.id === 'narwhal' ? 24 : 12);
                  shakeT = pr.spec.id === 'narwhal' ? 0.34 : 0.12;
                  playShatter(pr.spec.id === 'narwhal' ? 'shatter' : 'crack', pr.spec.id === 'narwhal' ? 0.42 : 0.24, 1.15);
                  let killed = 0;
                  for (let j = enemies.length - 1; j >= 0; j--) {
                    if (Math.hypot(enemies[j].sx - impactP.x, enemies[j].sy - impactP.y) <= radPx) {
                      if (damageEnemy(enemies[j], pr.spec.dmg, pr.spec.col, pr.spec.id === 'narwhal' ? 1.8 : 1.0)) {
                        enemies.splice(j, 1); killed++;
                      }
                    }
                  }
                  if (killed >= 2) hub.spawnPop(uiLayer, impactP.x, impactP.y - 42, `MULTI-CLEAR ×${killed}`, '#fde047', 19);
                }
                pr.el.remove();
                projectiles.splice(i, 1);
                syncHud();
              }
            }

            // Live dashed parabolic aiming arc + target ring while dragging in throw mode
            if (mode === 'throw' && dragging) {
              const spec = SUPPORTS[activeSup] || SUPPORTS.slime;
              const { ox, oy, vx, vy } = computeThrowVel(dragX, dragY);
              fx.save();
              fx.strokeStyle = spec.col;
              fx.lineWidth = 2.6;
              fx.setLineDash([7, 7]);
              fx.beginPath();
              for (let s = 0; s <= 14; s++) {
                const t = (s / 14) * 0.62;
                const pt = proj(ox + vx * t, oy + vy * t - 0.5 * 14.5 * t * t, -2 - 2.6 * t);
                if (!pt) continue;
                if (s === 0) fx.moveTo(pt.x, pt.y); else fx.lineTo(pt.x, pt.y);
              }
              fx.stroke();
              fx.setLineDash([]);
              fx.strokeStyle = spec.col;
              fx.lineWidth = 2;
              fx.beginPath(); fx.arc(dragX, dragY, spec.rad * 16, 0, Math.PI * 2); fx.stroke();
              fx.fillStyle = '#ffffff';
              fx.beginPath(); fx.arc(dragX, dragY, 4, 0, Math.PI * 2); fx.fill();
              fx.restore();
            }

            hudTickAccum += dt;
            if (hudTickAccum >= 0.1) {
              hudTickAccum = 0;
              syncHud();
            }
          }
        }

        // Draw Void Slash twin-blade ribbon trail
        for (let i = slashPts.length - 1; i >= 0; i--) {
          slashPts[i].t -= dt;
          if (slashPts[i].t <= 0) slashPts.splice(i, 1);
        }
        if (slashPts.length > 1) {
          fx.save();
          fx.lineCap = 'round';
          for (let i = 1; i < slashPts.length; i++) {
            const a = Math.max(0, slashPts[i].t / 0.24);
            fx.strokeStyle = `rgba(192,132,252,${a * 0.85})`;
            fx.lineWidth = 14 * a;
            fx.beginPath(); fx.moveTo(slashPts[i - 1].x, slashPts[i - 1].y); fx.lineTo(slashPts[i].x, slashPts[i].y); fx.stroke();
            fx.strokeStyle = `rgba(224,242,254,${a})`;
            fx.lineWidth = 4 * a;
            fx.stroke();
          }
          fx.restore();
        }

        // Expanding impact rings
        for (let i = fxRings.length - 1; i >= 0; i--) {
          const rg = fxRings[i];
          rg.life -= dt * 3.1;
          if (rg.life <= 0) { fxRings.splice(i, 1); continue; }
          const curR = rg.r + (rg.maxR - rg.r) * (1 - rg.life);
          fx.globalAlpha = rg.life;
          fx.strokeStyle = rg.col; fx.lineWidth = 3.5 * rg.life;
          fx.beginPath(); fx.arc(rg.x, rg.y, curR, 0, Math.PI * 2); fx.stroke();
        }

        // Flash & Lance beams
        for (let i = fxBeams.length - 1; i >= 0; i--) {
          const bm = fxBeams[i];
          bm.life -= dt * 3.8;
          if (bm.life <= 0) { fxBeams.splice(i, 1); continue; }
          fx.globalAlpha = bm.life;
          fx.strokeStyle = bm.col; fx.lineWidth = bm.w * bm.life; fx.lineCap = 'round';
          fx.beginPath(); fx.moveTo(bm.x1, bm.y1); fx.lineTo(bm.x2, bm.y2); fx.stroke();
        }

        // Havoc: Ruin cracked-space fracture lines
        for (let i = fxCracks.length - 1; i >= 0; i--) {
          const cr = fxCracks[i];
          cr.life -= dt * 1.45;
          if (cr.life <= 0) { fxCracks.splice(i, 1); continue; }
          fx.globalAlpha = cr.life;
          fx.strokeStyle = cr.col; fx.lineWidth = 4.2 * cr.life;
          fx.beginPath();
          cr.pts.forEach((pt, pi) => pi === 0 ? fx.moveTo(pt.x, pt.y) : fx.lineTo(pt.x, pt.y));
          fx.stroke();
          fx.strokeStyle = '#ffffff'; fx.lineWidth = 1.4 * cr.life;
          fx.stroke();
        }

        // Cryo/Void shard particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 210 * dt; pt.life -= dt * 2.4;
          if (pt.life <= 0) { particles.splice(i, 1); continue; }
          fx.globalAlpha = pt.life;
          fx.fillStyle = pt.col;
          fx.save();
          fx.translate(pt.x, pt.y);
          fx.rotate(pt.life * 4);
          fx.fillRect(-pt.sz / 2, -pt.sz / 2, pt.sz, pt.sz);
          fx.restore();
        }
        fx.globalAlpha = 1;

        if (shatterFlash > 0) {
          fx.fillStyle = `rgba(186,230,253,${shatterFlash * 0.34})`;
          fx.fillRect(0, 0, W, H);
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      resize();
      configureModeChrome();
      syncHud();
      renderStartPanel();
      rafId = requestAnimationFrame(tick);

      return {
        setMode(next) {
          mode = next;
          running = false;
          clearEntities();
          configureModeChrome();
          syncHud();
          renderStartPanel();
        },
        pause() {
          if (running) {
            running = false;
            renderStartPanel({ banner: 'PAUSED', detail: `Score: ${Math.round(score).toLocaleString()}` });
          }
        },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          clearTimeout(voHideTimer);
          clearEntities();
          viewport.removeEventListener('pointerdown', onDown);
          viewport.removeEventListener('pointermove', onMove);
          viewport.removeEventListener('contextmenu', onCtxMenu);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
