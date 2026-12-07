/* ============================================================================
   js/mg-asta.js — #asta 3D Anti-Magic Full-Page Arena (PR #57)
   Real Three.js r160 Spade Kingdom Gothic Cathedral + Guaranteed 60 FPS
   Perspective 2D Canvas Engine + Official Studio Pierrot Artwork + JP Voice!
   Abilities:
     - [A/W/D] or Click Lanes: Sword Deflect (Zetten Timing Parry)
     - [E] Black Slash (4.5s CD): 3-Lane Anti-Magic Crescent Wave
     - [C] Black Divider (6.5s CD): Charged Colossal Greatsword Cleave
     - [Q / U] Devil Union (100% 5-Leaf): Full-Screen Overdrive + Real JP VO
   Modes:
     1. deflect — Demon-Slayer: Spell Deflect (Zetten)
     2. meteor  — Black Meteorite: 3D Anti-Magic Tunnel Flight
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const BCW = 'https://static.wikia.nocookie.net/blackclover/images/';
  const ART = {
    astaFull: 'https://bclover.jp/assets/img/character/full/main/asta.png',
    astaThumb: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
    liebeFull: 'https://bclover.jp/assets/img/character/full/main/liebe.png',
    liebeThumb: 'https://bclover.jp/assets/img/character/thum/main/liebe.png',
    unite: BCW + 'c/c8/Asta_united_with_Liebe.png/revision/latest/scale-to-width-down/1200?cb=20261017171453',
    trueUnion: BCW + '6/62/Chapter_327.png/revision/latest?cb=20220324030409',
    blackAsta: BCW + '0/0c/Black_Asta.png/revision/latest?cb=20190304215704',
    surf: BCW + 'c/c6/Asta_surfs_on_Demon-Slayer_Sword.png/revision/latest?cb=20210112155544',
    meteor: BCW + 'e/eb/Black_Meteorite.png/revision/latest/scale-to-width-down/1200?cb=20170502200324',
    zetten: BCW + 'e/ed/Zetten.png/revision/latest?cb=20221003173758',
    bgVisual: 'https://bclover.jp/assets/img/top/visual/visual1.jpg',
    // PR #60: Live-verified official Black Clover anime locations (replacing cheap low-poly 3D cylinders!)
    spadeBg: [
      BCW + '1/11/Spade_Kingdom.png/revision/latest/scale-to-width-down/1200?cb=20261004034151',
      BCW + '3/3b/Shadow_Palace_appears.png/revision/latest/scale-to-width-down/1200?cb=20191211154438',
      BCW + '1/17/Lucifero_manifests_in_Spade_Castle.png/revision/latest?cb=20220108195953'
    ],
    shadowBg: [
      BCW + '3/3b/Shadow_Palace_appears.png/revision/latest/scale-to-width-down/1200?cb=20191211154438',
      BCW + '1/11/Spade_Kingdom.png/revision/latest/scale-to-width-down/1200?cb=20261004034151'
    ]
  };

  const SWORDS = [
    { id: 'slayer', name: 'Demon-Slayer', sub: 'WIDE DEFLECT', window: 2.6, bonus: 1.0, col: 0xff2a30, img: BCW + 'a/a3/Demon-Slayer_Sword.png/revision/latest?cb=20171114151754' },
    { id: 'dweller', name: 'Demon-Dweller', sub: 'BLACK SLASH +20%', window: 2.25, bonus: 1.2, col: 0xf59e0b, img: BCW + 'a/a7/Demon-Dweller_Sword.png/revision/latest?cb=20190312184206' },
    { id: 'destroyer', name: 'Demon-Destroyer', sub: 'CAUSALITY +5-LEAF', window: 2.35, bonus: 1.12, col: 0xef4444, img: BCW + '2/2f/Demon-Destroyer_Sword.png/revision/latest/scale-to-width-down/1200?cb=20261024202226' },
    { id: 'slasher', name: 'Demon-Slasher', sub: 'ZETTEN ×1.35', window: 2.05, bonus: 1.35, col: 0xd8b34c, img: BCW + '3/34/Demon-Slasher_Katana.png/revision/latest/scale-to-width-down/1200?cb=20210330141541' }
  ];

  // PR #59: Exact live-verified Black Clover Wiki Dark Triad & Devil Boss renders for incoming spells!
  const SPELL_TYPES = [
    { name: 'Gravity Orb · Dante',     col: 0xef4444, hex: '#ff4d52', glow: 'rgba(255,77,82,.55)',   img: BCW + '3/3d/Dante_profile.png/revision/latest/scale-to-width-down/240?cb=20200403215050' },
    { name: 'Spatial Rupture · Zenon', col: 0xa855f7, hex: '#c084fc', glow: 'rgba(192,132,252,.55)', img: BCW + 'd/d6/Zenon_profile.png/revision/latest/scale-to-width-down/240?cb=20191226164219' },
    { name: 'Blood Curse · Vanica',    col: 0xf43f5e, hex: '#fb7185', glow: 'rgba(244,63,94,.55)',   img: BCW + 'c/cf/Vanica_profile.png/revision/latest/scale-to-width-down/240?cb=20200403215248' },
    { name: 'Word Soul · Zagred',      col: 0x34d399, hex: '#34d399', glow: 'rgba(52,211,153,.52)',  img: BCW + '7/74/Zagred_profile.png/revision/latest/scale-to-width-down/240?cb=20190805163348' },
    { name: 'Devil King · Lucifero',   col: 0xf59e0b, hex: '#fbbf24', glow: 'rgba(245,158,11,.55)',  img: BCW + '9/9f/Lucifero_profile.png/revision/latest/scale-to-width-down/240?cb=20220221145736' }
  ];

  const BEST_KEY = (m) => `loxdpsy_bc_mg_best_${m}`;

  function playAstaVoiceDry(poolId = 'asta-unite') {
    if (hub.isSfxOn() && typeof window.__giAstaPlayDryClip === 'function') {
      try { window.__giAstaPlayDryClip(poolId); } catch {}
    }
  }
  function playSwordSfx(kind = 'swordDraw') {
    if (hub.isSfxOn() && window.BlackCloverSFX && typeof window.BlackCloverSFX[kind] === 'function') {
      try { window.BlackCloverSFX[kind](); return; } catch {}
    }
    hub.playTone(kind === 'unite' ? 110 : 320, 0.16, 'sawtooth', 0.1, 70);
  }

  hub.register('asta', {
    page: 'asta',
    theme: 'asta',
    desktopOnly: false,
    useThree: false,
    title: 'Anti-Magic Training Ground',
    subtitle: '5-LEAF GRIMOIRE · SPADE KINGDOM & SHADOW PALACE · REAL JP VOICE',
    backLabel: 'BACK TO ASTA',
    loadingLabel: 'OPENING 5-LEAF GRIMOIRE...',
    backdrop: ART.spadeBg,
    modes: [
      { id: 'deflect', label: 'Spell Deflect (Zetten)', icon: ART.astaThumb },
      { id: 'meteor', label: 'Black Meteorite', icon: ART.liebeThumb }
    ],
    mount(ctx) {
      const { theater, viewport, threeKit } = ctx;

      viewport.innerHTML = `
        <div class="mg-art-stage" data-a="stage">
          <div class="mg-art-stage__vignette"></div>
        </div>
        <canvas class="mg-layer-3d" hidden></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-billboards"></div>
        <div class="mg-layer-ui">
          <div class="mg-hud-top">
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>SCORE</small><strong data-a="score">0</strong></div>
              <div class="mg-stat-pill mg-lv-pill"><small>TIER</small><strong data-a="lv">LV 1</strong></div>
              <div class="mg-stat-pill"><small>DMG</small><strong data-a="dmg">0</strong></div>
              <div class="mg-stat-pill"><small>COMBO</small><strong data-a="combo">0×</strong></div>
              <div class="mg-stat-pill"><small>5-LEAF</small><strong data-a="union">0%</strong></div>
              <div class="mg-stat-pill"><small>WILL</small><strong data-a="lives" class="mg-bc-pips"></strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-a="best">0</strong></div>
            </div>
          </div>
          <div class="mg-lv-banner" data-a="lv-banner" aria-live="polite"></div>

          <div class="mg-bc-lanes" data-a="lanes">
            <button class="mg-bc-lane-btn" type="button" data-lane="0">← [A] LEFT</button>
            <button class="mg-bc-lane-btn" type="button" data-lane="1">↑ [W] MID</button>
            <button class="mg-bc-lane-btn" type="button" data-lane="2">[D] RIGHT →</button>
          </div>

          <div class="mg-skill-dock" data-a="skills">
            <button class="mg-skill-btn is-ready" type="button" data-sk="e" style="--sk-col:#ff3b3e">
              <strong>[E]</strong><small data-a="e-lbl">BLACK SLASH</small>
            </button>
            <button class="mg-skill-btn is-ready" type="button" data-sk="c" style="--sk-col:#fb923c">
              <strong>[C]</strong><small data-a="c-lbl">DIVIDER CA</small>
            </button>
            <button class="mg-skill-btn mg-skill-btn--ult" type="button" data-sk="q" style="--sk-col:#f4d03f" disabled>
              <strong>[Q/U]</strong><small data-a="q-lbl">UNITE 0%</small>
            </button>
          </div>

          <div class="mg-bc-union-flash" data-a="uflash">
            <span>UNITE!! 悪魔同化</span>
          </div>

          <div class="mg-foot-hint" data-a="hint">A / W / D deflect · E Black Slash · C Charged Divider · Q/U Devil Union Ult!</div>
        </div>

        <div class="mg-screen" data-a="screen">
          <div class="mg-panel" data-a="panel"></div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const bbLayer = viewport.querySelector('.mg-layer-billboards');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-a="${k}"]`);
      const stageEl = q('stage');
      const lvEl = q('lv');
      const lvBanner = q('lv-banner');
      let bcLevel = 1, bcLvTimer = null, activeBgMode = '';
      function setAstaStageArt(m) {
        if (!stageEl || activeBgMode === m) return;
        activeBgMode = m;
        const urls = m === 'meteor' ? ART.shadowBg : ART.spadeBg;
        stageEl.querySelectorAll('.mg-art-stage__img').forEach((n) => n.remove());
        const im = hub.makeImg(urls, '');
        im.className = 'mg-art-stage__img';
        const show = () => im.classList.add('is-loaded');
        im.addEventListener('load', show, { once: true });
        if (im.complete && im.naturalWidth > 0) show();
        stageEl.insertBefore(im, stageEl.firstChild);
        if (ctx.setBackdrop) ctx.setBackdrop(urls);
      }
      function updateAstaLevel(forceReset = false) {
        const next = forceReset ? 1 : (score >= 4200 ? 5 : score >= 2500 ? 4 : score >= 1300 ? 3 : score >= 500 ? 2 : 1);
        if (next !== bcLevel || forceReset) {
          const up = !forceReset && next > bcLevel;
          bcLevel = next;
          if (lvEl) lvEl.textContent = `LV ${bcLevel}`;
          if (up && lvBanner) {
            const labels = ['', 'LV 1 · MAGIC KNIGHT WARM-UP', 'LV 2 · BLACK BULL ASSAULT', 'LV 3 · DARK TRIAD RISING', 'LV 4 · DEVIL UNION PRESSURE', 'LV 5 · LUCIFERO GRAVITY'];
            lvBanner.textContent = labels[bcLevel] || `LEVEL ${bcLevel}`;
            lvBanner.classList.add('is-show');
            clearTimeout(bcLvTimer);
            bcLvTimer = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 1900);
          }
        }
        return bcLevel;
      }
      setAstaStageArt(ctx.mode || 'deflect');

      const scoreEl = q('score'), dmgEl = q('dmg'), comboEl = q('combo');
      const unionEl = q('union'), livesEl = q('lives'), bestEl = q('best');
      const lanesBar = q('lanes'), uFlash = q('uflash'), hintEl = q('hint');
      const screenEl = q('screen'), panelEl = q('panel');
      const btnE = viewport.querySelector('[data-sk="e"]');
      const btnC = viewport.querySelector('[data-sk="c"]');
      const btnQ = viewport.querySelector('[data-sk="q"]');
      const lblE = q('e-lbl'), lblC = q('c-lbl'), lblQ = q('q-lbl');

      uFlash.prepend(hub.makeImg([ART.unite, ART.trueUnion, ART.blackAsta], 'Devil Union'));

      const heroRig = hub.makeImg([ART.astaFull, ART.astaThumb], 'Asta', 'mg-bc-hero-rig');
      uiLayer.appendChild(heroRig);
      // PR #59: Real equipped official Anti-Magic Sword floating beside Asta
      const heldSword = hub.makeImg([SWORDS[0].img], SWORDS[0].name, 'mg-bc-held-sword');
      uiLayer.appendChild(heldSword);

      // ── Three.js r160 3D Spade Kingdom Gothic Cathedral ────────────────────
      const THREE = threeKit && threeKit.THREE;
      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: true, toneMapping: true, exposure: 1.25, maxDpr: 1.3 }) : null;
      let scene = null, camera = null, pillars = [], arches = [], gateRing = null, floorSeal = null, embers = null, laneRails = null;
      let envTarget = null;

      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x120307, 0.019);
        camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 160);
        camera.position.set(0, 4.3, 11.4);
        camera.lookAt(0, 1.5, -16);
        if (threeKit.RoomEnvironment) {
          try {
            const pmrem = new THREE.PMREMGenerator(renderer);
            envTarget = pmrem.fromScene(new threeKit.RoomEnvironment(), 0.04);
            scene.environment = envTarget.texture;
            pmrem.dispose();
          } catch {}
        }

        scene.add(new THREE.HemisphereLight(0xffd0d0, 0x200509, 1.35));
        const redKey = new THREE.PointLight(0xff262e, 9, 65);
        redKey.position.set(0, 10, -4);
        scene.add(redKey);
        const goldBack = new THREE.PointLight(0xf4d03f, 7, 75);
        goldBack.position.set(0, 6.5, -28);
        scene.add(goldBack);

        // Obsidian cathedral floor + luminous grid seams
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(44, 120),
          new THREE.MeshStandardMaterial({ color: 0x110508, roughness: 0.22, metalness: 0.78 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, 0, -26);
        scene.add(floor);

        // 3 perspective Anti-Magic lane guide rails & glowing Zetten rings
        laneRails = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const lx = (i - 1) * 3.8;
          const strip = new THREE.Mesh(
            new THREE.PlaneGeometry(2.75, 58),
            new THREE.MeshBasicMaterial({ color: 0x7a0810, transparent: true, opacity: 0.34 })
          );
          strip.rotation.x = -Math.PI / 2;
          strip.position.set(lx, 0.04, -18);
          laneRails.add(strip);

          // Outer edge rails
          [-1.38, 1.38].forEach((ox) => {
            const line = new THREE.Mesh(
              new THREE.PlaneGeometry(0.08, 58),
              new THREE.MeshBasicMaterial({ color: 0xff3b3e, transparent: true, opacity: 0.55 })
            );
            line.rotation.x = -Math.PI / 2;
            line.position.set(lx + ox, 0.06, -18);
            laneRails.add(line);
          });

          // Crisp double gold Zetten parry pad at z = 4.6
          const pad = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.32, 28),
            new THREE.MeshBasicMaterial({ color: 0xf4d03f, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(lx, 0.09, 4.6);
          laneRails.add(pad);
        }
        scene.add(laneRails);

        floorSeal = new THREE.Mesh(
          new THREE.TorusGeometry(6.8, 0.09, 6, 40),
          new THREE.MeshBasicMaterial({ color: 0xff2a30, transparent: true, opacity: 0.65 })
        );
        floorSeal.rotation.x = Math.PI / 2;
        floorSeal.position.set(0, 0.06, 4.6);
        scene.add(floorSeal);

        // Gothic pillars + overhead cathedral rib arches
        const pGeo = new THREE.CylinderGeometry(0.66, 0.88, 15, 6);
        const pMat = new THREE.MeshStandardMaterial({ color: 0x260d12, roughness: 0.48, metalness: 0.45 });
        const trimGeo = new THREE.TorusGeometry(0.98, 0.09, 6, 12);
        const trimMat = new THREE.MeshBasicMaterial({ color: 0xff3036 });
        const archGeo = new THREE.TorusGeometry(8.8, 0.24, 6, 20, Math.PI);
        const archMat = new THREE.MeshStandardMaterial({ color: 0x2a0f15, emissive: 0x45060a, roughness: 0.5 });

        for (let i = 0; i < 10; i++) {
          const z = 4 - i * 7.2;
          const rowG = new THREE.Group();
          [-8.8, 8.8].forEach((px) => {
            const col = new THREE.Mesh(pGeo, pMat);
            col.position.set(px, 7.5, 0);
            const ring = new THREE.Mesh(trimGeo, trimMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(px, 4.2, 0);
            rowG.add(col, ring);
          });
          const arch = new THREE.Mesh(archGeo, archMat);
          arch.position.set(0, 6.2, 0);
          rowG.add(arch);
          rowG.position.set(0, 0, z);
          scene.add(rowG);
          pillars.push(rowG);
        }

        // Giant Devil Gate spinning 5-leaf portal at horizon
        gateRing = new THREE.Group();
        const g1 = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.2, 8, 42), new THREE.MeshBasicMaterial({ color: 0xff2a30 }));
        const g2 = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.14, 6, 5), new THREE.MeshBasicMaterial({ color: 0xf4d03f }));
        const g3 = new THREE.Mesh(new THREE.CircleGeometry(4.9, 28), new THREE.MeshBasicMaterial({ color: 0x2b0308, transparent: true, opacity: 0.72 }));
        gateRing.add(g1, g2, g3);
        gateRing.position.set(0, 4.8, -44);
        scene.add(gateRing);

        // Lean crimson Anti-Magic ember field (180 pts for silky 60fps)
        const ec = 180;
        const ep = new Float32Array(ec * 3);
        for (let i = 0; i < ec; i++) {
          ep[i * 3] = (Math.random() - 0.5) * 30;
          ep[i * 3 + 1] = Math.random() * 13;
          ep[i * 3 + 2] = 10 - Math.random() * 58;
        }
        const eg = new THREE.BufferGeometry();
        eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
        embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xff4c50, size: 0.28, transparent: true, opacity: 0.9 }));
        scene.add(embers);
      }

      // ── Simple 3D->2D camera projection helper (works BOTH with & without WebGL!)
      function proj(wx, wy, wz) {
        const dz = 11.4 - wz;
        if (dz < 0.8) return null;
        const f = (H * 0.78) / dz;
        return {
          x: W * 0.5 + wx * f,
          y: H * 0.44 - (wy - 2.6) * f,
          s: f
        };
      }

      // ── Game State ─────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'deflect';
      let swordIdx = 0;
      let running = false, destroyed = false, rafId = 0;
      let lastTs = performance.now(), elapsed = 0;

      let score = 0, totalDmg = 0, combo = 0, maxCombo = 0, unionGauge = 0, unionTimer = 0, lives = 3;
      let cdE = 0, cdC = 0;
      let playerLane = 1, shakeT = 0, tunnelOffset = 0;
      let slashFx = [], sparks = [], waveFx = [];
      let spells = [];    // { lane, z, spd, reflected, spec, mesh }
      let obstacles = []; // { x, y, z, kind:'wall'|'core', mesh }
      let spawnCd = 0;

      // Mode 2: Black Meteorite 3D flight
      let flyerX = 0, flyerY = 2.6, prevFlyerX = 0, flyerTilt = 0, homing = false;
      const keysHeld = Object.create(null);

      // Shared Three.js geometries (zero per-spawn allocation lag!)
      const spellGeo = THREE ? new THREE.IcosahedronGeometry(0.95, 1) : null;
      const coreGeo = THREE ? new THREE.OctahedronGeometry(1.05, 0) : null;
      const wallGeo = THREE ? new THREE.BoxGeometry(3.8, 1.45, 0.75) : null;

      function emitSparks(x, y, col, count = 12) {
        for (let i = 0; i < count; i++) {
          if (sparks.length > 90) sparks.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 90 + Math.random() * 240;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col, sz: 2 + Math.random() * 4 });
        }
      }

      function clearEntities() {
        spells.forEach((s) => {
          if (s.mesh && scene) scene.remove(s.mesh);
          if (s.el) s.el.remove();
        });
        spells = [];
        obstacles.forEach((o) => o.mesh && scene && scene.remove(o.mesh));
        obstacles = [];
        slashFx = []; sparks = []; waveFx = [];
      }

      function syncHeroRig() {
        const sw = SWORDS[swordIdx] || SWORDS[0];
        if (heldSword && heldSword.dataset.sw !== sw.id) {
          heldSword.dataset.sw = sw.id;
          heldSword.src = sw.img;
          heldSword.alt = sw.name;
        }
        if (mode === 'deflect') {
          const pct = playerLane === 0 ? 28 : (playerLane === 2 ? 72 : 50);
          heroRig.style.left = `${pct}%`;
          heroRig.style.bottom = '16px';
          heroRig.style.height = 'clamp(145px, 26vh, 240px)';
          heroRig.style.transform = `translateX(-50%)`;
          heroRig.src = unionTimer > 0 ? ART.blackAsta : ART.astaFull;
          if (heldSword) {
            const ang = playerLane === 0 ? -42 : (playerLane === 2 ? 42 : -14);
            heldSword.style.left = `calc(${pct}% + ${playerLane === 0 ? -74 : 74}px)`;
            heldSword.style.bottom = '112px';
            heldSword.style.transform = `translateX(-50%) rotate(${ang}deg)`;
            heldSword.style.opacity = '0.96';
          }
        } else {
          const p = proj(flyerX, flyerY, 5.2) || { x: W * 0.5, y: H * 0.6 };
          heroRig.style.left = `${p.x}px`;
          heroRig.style.bottom = `${Math.max(48, H - p.y - 68)}px`;
          heroRig.style.height = homing ? 'clamp(132px, 21vh, 195px)' : 'clamp(120px, 19vh, 178px)';
          const tiltDeg = Math.max(-28, Math.min(28, flyerTilt * 11));
          heroRig.style.transform = `translateX(-50%) rotate(${tiltDeg.toFixed(1)}deg) scale(${homing ? 1.12 : 1})`;
          heroRig.src = (unionTimer > 0 || homing) ? ART.blackAsta : ART.astaFull;
          if (heldSword) {
            heldSword.style.left = `${p.x}px`;
            heldSword.style.bottom = `${Math.max(24, H - p.y - 84)}px`;
            heldSword.style.transform = `translateX(-50%) rotate(${(tiltDeg + 88).toFixed(1)}deg)`;
            heldSword.style.opacity = '0.92';
          }
        }
      }

      function fmtDmg(v) {
        return v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v)));
      }

      function syncHud() {
        scoreEl.textContent = Math.round(score).toLocaleString();
        dmgEl.textContent = fmtDmg(totalDmg);
        comboEl.textContent = `${combo}×`;
        unionEl.textContent = unionTimer > 0 ? `UNITE ${unionTimer.toFixed(1)}s` : `${Math.min(100, Math.round(unionGauge))}%`;
        livesEl.innerHTML = lives > 0
          ? Array.from({ length: lives }, () => '<span style="display:inline-block;width:9px;height:9px;margin-right:4px;border-radius:2px;transform:rotate(45deg);background:#ff3b3e;box-shadow:0 0 8px rgba(255,59,62,.65)"></span>').join('')
          : '<span style="opacity:.45">0</span>';
        bestEl.textContent = hub.getBest(BEST_KEY(mode), 0).toLocaleString();

        const eOk = running && cdE <= 0;
        const cOk = running && cdC <= 0;
        const qOk = running && unionGauge >= 100 && unionTimer <= 0;
        btnE.disabled = !eOk; btnE.classList.toggle('is-ready', eOk);
        lblE.textContent = cdE > 0 ? `CD ${cdE.toFixed(1)}s` : 'BLACK SLASH';
        btnC.disabled = !cOk; btnC.classList.toggle('is-ready', cOk);
        lblC.textContent = cdC > 0 ? `CD ${cdC.toFixed(1)}s` : 'DIVIDER CA';
        btnQ.disabled = !qOk; btnQ.classList.toggle('is-ready', qOk);
        lblQ.textContent = unionTimer > 0 ? `${unionTimer.toFixed(1)}s` : (qOk ? 'UNITE READY' : `ULT ${Math.round(unionGauge)}%`);

        theater.classList.toggle('is-union-mode', unionTimer > 0);
      }

      function configureModeChrome() {
        lanesBar.hidden = mode !== 'deflect';
        if (laneRails) laneRails.visible = mode === 'deflect';
        ctx.setBackdrop(mode === 'deflect' ? [ART.zetten, ART.unite, ART.bgVisual] : [ART.meteor, ART.surf, ART.bgVisual]);
        hintEl.textContent = mode === 'deflect'
          ? 'A / W / D or ← ↑ → deflect · [E] Black Slash · [C] Charged Divider · [Q/U] DEVIL UNION Ult!'
          : 'Mouse / WASD steer · Hold SPACE/Click homing dash · [E] Black Slash · [C] Divider · [Q/U] DEVIL UNION!';
      }

      function renderStartPanel(endSummary = null) {
        screenEl.hidden = false;
        const best = hub.getBest(BEST_KEY(mode), 0);
        panelEl.innerHTML = '';

        const h = document.createElement('h2');
        h.style.cssText = 'margin:0;font-size:clamp(1.48rem,2.7vw,2.15rem);color:#fff6ee;letter-spacing:.03em';
        h.textContent = endSummary
          ? `${endSummary.banner} · ${Math.round(score).toLocaleString()} PTS`
          : (mode === 'deflect' ? 'Demon-Slayer: Spell Deflect' : 'Black Meteorite: 3D Flight');
        panelEl.appendChild(h);

        const p = document.createElement('p');
        p.style.cssText = 'margin:0;max-width:58ch;font-size:12.5px;line-height:1.5;color:#f3dfd9';
        p.textContent = endSummary
          ? `${endSummary.detail} · Total DMG: ${fmtDmg(totalDmg)} · Best: ${best.toLocaleString()}`
          : (mode === 'deflect'
            ? 'Wield an official Anti-Magic Sword! Deflect 3D spells on the gold Zetten rings, unleash [E] Black Slash & [C] Charged Black Divider, and trigger [Q/U] DEVIL UNION with real JP battle voice!'
            : 'Blast down the 3D Shadow Palace cathedral! Collect golden-crimson Devil Cores, slice purple Mana Barriers with [E] Black Slash / [C] Divider, and hold SPACE or Click to lock-on!');
        panelEl.appendChild(p);

        if (mode === 'deflect') {
          const swGrid = document.createElement('div');
          swGrid.className = 'mg-bc-swords';
          SWORDS.forEach((sw, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'mg-bc-sword-btn' + (i === swordIdx ? ' is-active' : '');
            b.appendChild(hub.makeImg([sw.img, ART.astaThumb], sw.name));
            const st = document.createElement('strong'); st.textContent = sw.name;
            const sm = document.createElement('small'); sm.textContent = sw.sub;
            b.append(st, sm);
            b.addEventListener('click', () => {
              swordIdx = i;
              playSwordSfx('grimoireTick');
              swGrid.querySelectorAll('.mg-bc-sword-btn').forEach((x, xi) => x.classList.toggle('is-active', xi === i));
            });
            swGrid.appendChild(b);
          });
          panelEl.appendChild(swGrid);
        } else {
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          [ART.surf, ART.meteor, ART.blackAsta, ART.unite].forEach((u) => {
            const im = hub.makeImg(u, 'Black Meteorite');
            im.style.cssText = 'width:106px;height:62px;object-fit:cover;border-radius:8px';
            strip.appendChild(im);
          });
          panelEl.appendChild(strip);
        }

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-asta-btn';
        btn.textContent = endSummary ? 'SURPASS YOUR LIMITS AGAIN' : 'DRAW SWORD · START';
        btn.addEventListener('click', startGame);
        btnRow.appendChild(btn);

        if (endSummary) {
          const lbBtn = document.createElement('button');
          lbBtn.type = 'button';
          lbBtn.className = 'mg-back-btn';
          lbBtn.textContent = 'VIEW TOP 10';
          lbBtn.addEventListener('click', () => hub.openLeaderboard());
          btnRow.appendChild(lbBtn);
        }
        panelEl.appendChild(btnRow);
      }

      // ── [E] Skill: Black Slash (3-Lane Crescent Wave!) ─────────────────────
      function castBlackSlash() {
        if (!running || cdE > 0) return;
        cdE = 4.5;
        shakeT = 0.2;
        const sw = SWORDS[swordIdx] || SWORDS[0];
        playSwordSfx('swordDraw');
        hub.playTone(210, 0.22, 'sawtooth', 0.13, 520);
        waveFx.push({ y: H * 0.78, col: '#ff2a30', t: 0, label: 'BLACK SLASH' });

        let hits = 0;
        if (mode === 'deflect') {
          spells.forEach((s) => {
            if (!s.reflected && s.z > -18) {
              s.reflected = true; s.spd = -58;
              if (s.mesh) { s.mesh.material.color.setHex(0x111111); s.mesh.material.emissive.setHex(0xff2a30); }
              hits++;
            }
          });
        } else {
          for (let i = obstacles.length - 1; i >= 0; i--) {
            if (obstacles[i].z > -26) {
              if (obstacles[i].mesh && scene) scene.remove(obstacles[i].mesh);
              obstacles.splice(i, 1);
              hits++;
            }
          }
        }
        const dealt = Math.round((28400 + hits * 14200) * (sw.id === 'dweller' ? 1.2 : 1) * (unionTimer > 0 ? 1.8 : 1));
        const gain = 180 + hits * 165;
        totalDmg += dealt; score += gain;
        if (hits > 0) { combo += hits; maxCombo = Math.max(maxCombo, combo); }
        if (unionTimer <= 0) unionGauge = Math.min(100, unionGauge + 12 + hits * 5);
        emitSparks(W * 0.5, H * 0.58, '#ff3b3e', 18);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.52, `BLACK SLASH [E]! ${fmtDmg(dealt)} DMG (+${gain})`, '#ff6b6f', 22);
        syncHud();
      }

      // ── [C] Charged Attack: Black Divider (Colossal Cleave!) ───────────────
      function castBlackDivider() {
        if (!running || cdC > 0) return;
        cdC = 6.5;
        shakeT = 0.34;
        playSwordSfx('swordDraw');
        hub.playTone(130, 0.32, 'sawtooth', 0.15, 65);
        slashFx.push({ x: W * 0.5, y: H * 0.55, ang: 0, t: 0, col: '#fb923c', big: true });

        let hits = 0;
        if (mode === 'deflect') {
          spells.forEach((s) => {
            if (!s.reflected) {
              s.reflected = true; s.spd = -68;
              if (s.mesh) { s.mesh.material.color.setHex(0x111111); s.mesh.material.emissive.setHex(0xfb923c); }
              hits++;
            }
          });
        } else {
          for (let i = obstacles.length - 1; i >= 0; i--) {
            if (obstacles[i].mesh && scene) scene.remove(obstacles[i].mesh);
            obstacles.splice(i, 1);
            hits++;
          }
        }
        const dealt = Math.round((64500 + hits * 19800) * (unionTimer > 0 ? 2.0 : 1));
        const gain = 260 + hits * 210;
        totalDmg += dealt; score += gain;
        if (hits > 0) { combo += hits; maxCombo = Math.max(maxCombo, combo); }
        if (unionTimer <= 0) unionGauge = Math.min(100, unionGauge + 18);
        emitSparks(W * 0.5, H * 0.5, '#fbbf24', 24);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.42, `BLACK DIVIDER [CA]! ${fmtDmg(dealt)} CRIT!`, '#fde047', 25);
        syncHud();
      }

      // ── [Q / U] Ult: Devil Union (UNITE!! + Real JP Voice!) ────────────────
      function activateDevilUnion() {
        if (!running || unionGauge < 100 || unionTimer > 0) return;
        unionGauge = 0;
        unionTimer = 7.5;
        shakeT = 0.45;
        playSwordSfx('swordDraw');
        playAstaVoiceDry('asta-unite');
        uFlash.classList.add('is-on');
        setTimeout(() => uFlash.classList.remove('is-on'), 680);

        let cleared = 0;
        spells.forEach((s) => {
          if (!s.reflected) {
            s.reflected = true; s.spd = -62;
            if (s.mesh) s.mesh.material.color.setHex(0xff2a30);
            cleared++;
          }
        });
        for (let i = obstacles.length - 1; i >= 0; i--) {
          if (obstacles[i].mesh && scene) scene.remove(obstacles[i].mesh);
          obstacles.splice(i, 1);
          cleared++;
        }
        const dealt = 148000 + cleared * 28000;
        totalDmg += dealt;
        score += 420 + cleared * 240;
        combo += Math.max(1, cleared);
        maxCombo = Math.max(maxCombo, combo);
        emitSparks(W * 0.5, H * 0.45, '#fde047', 28);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.36, `DEVIL UNION · ${fmtDmg(dealt)} DMG`, '#ffe58f', 27);
        syncHeroRig();
        syncHud();
      }

      function swingLane(lane) {
        if (!running || mode !== 'deflect') return;
        playerLane = lane;
        const cls = lane === 0 ? 'is-swing-l' : (lane === 2 ? 'is-swing-r' : 'is-swing-m');
        heroRig.classList.remove('is-swing-l', 'is-swing-m', 'is-swing-r');
        void heroRig.offsetWidth;
        heroRig.classList.add(cls);
        setTimeout(() => heroRig.classList.remove(cls), 140);
        syncHeroRig();

        const b = lanesBar.querySelector(`[data-lane="${lane}"]`);
        if (b) { b.classList.add('is-flash'); setTimeout(() => b.classList.remove('is-flash'), 120); }

        const sw = SWORDS[swordIdx] || SWORDS[0];
        const hitWin = unionTimer > 0 ? sw.window * 1.45 : sw.window;
        const pPad = proj((lane - 1) * 3.8, 1.0, 4.6) || { x: W * (lane === 0 ? 0.28 : (lane === 2 ? 0.72 : 0.5)), y: H * 0.7 };
        slashFx.push({ x: pPad.x, y: pPad.y, ang: lane === 0 ? -0.52 : (lane === 2 ? 0.52 : 0), t: 0, col: unionTimer > 0 ? '#ffd46a' : '#ff2a30' });

        let best = null, bestDiff = Infinity;
        for (const s of spells) {
          if (s.reflected || s.lane !== lane) continue;
          const d = Math.abs(s.z - 4.6);
          if (d < bestDiff) { bestDiff = d; best = s; }
        }

        if (best && bestDiff <= hitWin) {
          best.reflected = true;
          best.spd = -58;
          if (best.mesh) {
            best.mesh.material.color.setHex(0x111111);
            best.mesh.material.emissive.setHex(0xff1e26);
            best.mesh.scale.setScalar(1.38);
          }
          combo++; maxCombo = Math.max(maxCombo, combo);
          const zetten = bestDiff < 1.0;
          const mult = (unionTimer > 0 ? 2.0 : 1.0) * sw.bonus * (1 + Math.min(1.6, combo * 0.06));
          const gain = Math.round((zetten ? 190 : 115) * mult);
          const dealt = Math.round((zetten ? 32400 : 18200) * mult);
          score += gain; totalDmg += dealt;
          const gaugeAdd = sw.id === 'destroyer' ? 17 : (zetten ? 15 : 10);
          if (unionTimer <= 0) unionGauge = Math.min(100, unionGauge + gaugeAdd);
          shakeT = zetten ? 0.14 : 0.06;
          emitSparks(pPad.x, pPad.y, zetten ? '#fde047' : best.spec.hex, zetten ? 16 : 10);
          hub.playTone(zetten ? 180 : 280, 0.13, 'sawtooth', 0.11, zetten ? 640 : 140);
          hub.spawnPop(uiLayer, pPad.x, pPad.y - 30, zetten ? `絶天 ZETTEN! ${fmtDmg(dealt)}` : `DEFLECT ${fmtDmg(dealt)}`, zetten ? '#ffe28c' : '#ff6266', zetten ? 22 : 17);
          syncHud();
        } else {
          hub.playTone(170, 0.07, 'triangle', 0.05, 90);
        }
      }

      lanesBar.querySelectorAll('[data-lane]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          swingLane(Number(btn.getAttribute('data-lane')));
        });
      });
      btnE.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castBlackSlash(); });
      btnC.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castBlackDivider(); });
      btnQ.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); activateDevilUnion(); });

      function spawnSpell() {
        const lane = Math.floor(Math.random() * 3);
        const spec = SPELL_TYPES[Math.floor(Math.random() * SPELL_TYPES.length)];
        // PR #60: Progressive difficulty — LV 1 starts easy & readable, ramps cleanly to LV 5
        const spd = Math.min(31, 10.6 + (bcLevel - 1) * 3.4 + score / 2800);
        let mesh = null;
        if (THREE && scene && spellGeo) {
          mesh = new THREE.Mesh(
            spellGeo,
            new THREE.MeshStandardMaterial({
              color: spec.col, emissive: spec.col, emissiveIntensity: 1.15, roughness: 0.14, metalness: 0.55
            })
          );
          mesh.position.set((lane - 1) * 3.8, 1.35, -40);
          scene.add(mesh);
        }
        // PR #59: Real official Black Clover Dark Triad / Devil anime crest riding on the 3D spell!
        let el = null;
        if (spec.img && bbLayer) {
          el = document.createElement('div');
          el.className = 'mg-sprite mg-bc-spell-crest';
          el.style.setProperty('--sp-col', spec.hex);
          el.appendChild(hub.makeImg([spec.img], spec.name));
          bbLayer.appendChild(el);
        }
        spells.push({ lane, z: -40, spd, reflected: false, spec, mesh, el });
      }

      function spawnObstacle() {
        const isCore = Math.random() < 0.64;
        const x = (Math.random() - 0.5) * 11.8;
        const y = 1.15 + Math.random() * 4.3;
        let mesh = null;
        if (THREE && scene) {
          if (isCore && coreGeo) {
            mesh = new THREE.Mesh(
              coreGeo,
              new THREE.MeshStandardMaterial({ color: 0xff2a30, emissive: 0xf4d03f, emissiveIntensity: 1.2, roughness: 0.12 })
            );
          } else if (wallGeo) {
            mesh = new THREE.Mesh(
              wallGeo,
              new THREE.MeshStandardMaterial({ color: 0x581c87, emissive: 0xc084fc, emissiveIntensity: 0.95, roughness: 0.2 })
            );
          }
          if (mesh) { mesh.position.set(x, y, -46); scene.add(mesh); }
        }
        obstacles.push({ x, y, z: -46, kind: isCore ? 'core' : 'wall', mesh });
      }

      function startGame() {
        clearEntities();
        score = 0; totalDmg = 0; combo = 0; maxCombo = 0;
        unionGauge = 0; unionTimer = 0; lives = 3;
        cdE = 0; cdC = 0;
        updateAstaLevel(true);
        setAstaStageArt(mode);
        playerLane = 1; flyerX = 0; prevFlyerX = 0; flyerY = 2.6; flyerTilt = 0; homing = false;
        spawnCd = 0.25;
        running = true;
        screenEl.hidden = true;
        configureModeChrome();
        // Pre-seed visible incoming targets immediately so arena is action-packed from frame 1!
        if (mode === 'deflect') {
          spawnSpell();
          spells[0].z = -20;
          if (spells[0].mesh) spells[0].mesh.position.z = -20;
        } else {
          for (let i = 0; i < 3; i++) {
            spawnObstacle();
            obstacles[i].z = -14 - i * 11;
            if (obstacles[i].mesh) obstacles[i].mesh.position.z = obstacles[i].z;
          }
        }
        syncHeroRig();
        syncHud();
        playSwordSfx('swordDraw');
      }

      function gameOver() {
        running = false;
        unionTimer = 0;
        const nb = hub.setBest(BEST_KEY(mode), score);
        const sw = SWORDS[swordIdx] || SWORDS[0];
        if (score > 0) {
          hub.recordScore('asta', mode, Math.round(score), { combo: maxCombo, meta: { sword: sw.name, dmg: totalDmg } });
        }
        syncHud();
        renderStartPanel({
          banner: score > 0 && Math.round(score) >= nb ? 'NEW RECORD' : 'NEVER GIVE UP',
          detail: `Saved as ${hub.getUsername()} · Max Combo: ${maxCombo}×`
        });
      }

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        cfx.width = Math.round(W * dpr);
        cfx.height = Math.round(H * dpr);
        fx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (renderer && camera) {
          renderer.setSize(W, H, false);
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
        }
      }

      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        keysHeld[k] = true;
        if (!running || e.repeat) return;
        if (k === 'e') { e.preventDefault(); castBlackSlash(); return; }
        if (k === 'c') { e.preventDefault(); castBlackDivider(); return; }
        if (k === 'q' || k === 'u') { e.preventDefault(); activateDevilUnion(); return; }
        if (mode === 'deflect') {
          if (k === 'a' || k === 'arrowleft') { e.preventDefault(); swingLane(0); }
          else if (k === 'w' || k === 'arrowup' || k === 's' || k === ' ') { e.preventDefault(); swingLane(1); }
          else if (k === 'd' || k === 'arrowright') { e.preventDefault(); swingLane(2); }
        } else if (k === ' ') {
          e.preventDefault(); homing = true;
        }
      };
      const onKeyUp = (e) => {
        const k = e.key.toLowerCase();
        keysHeld[k] = false;
        if (k === ' ') homing = false;
      };
      const onPointerDown = (e) => {
        if (!running || e.target.closest('button, input, .mg-screen, .mg-skill-dock, .mg-lb-drawer')) return;
        if (mode === 'deflect') {
          const r = viewport.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width;
          swingLane(nx < 0.36 ? 0 : (nx > 0.64 ? 2 : 1));
        } else {
          homing = true;
        }
      };
      const onPointerMove = (e) => {
        if (!running || mode !== 'meteor') return;
        const r = viewport.getBoundingClientRect();
        flyerX = Math.max(-6.0, Math.min(6.0, ((e.clientX - r.left) / r.width - 0.5) * 13.5));
        flyerY = Math.max(0.85, Math.min(5.5, (1 - (e.clientY - r.top) / r.height) * 6.2));
      };
      const onPointerUp = () => { homing = false; };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      viewport.addEventListener('pointerdown', onPointerDown);
      viewport.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('resize', resize);

      // ── Crisp Perspective 2.5D Anti-Magic Lanes over Official Spade Kingdom / Shadow Palace Artwork
      function drawFallbackCorridor() {
        const vpX = W * 0.5, vpY = H * 0.38;
        if (stageEl) {
          const px = (mode === 'deflect' ? (1 - playerLane) * 14 : -flyerX * 2.2) + (shakeT > 0 ? (Math.random() - 0.5) * 12 : 0);
          const py = (shakeT > 0 ? (Math.random() - 0.5) * 9 : 0);
          stageEl.style.setProperty('--px', `${px.toFixed(1)}px`);
          stageEl.style.setProperty('--py', `${py.toFixed(1)}px`);
        }
        // Translucent vignette so real anime scenery stays sharp and bright!
        const bg = fx.createRadialGradient(vpX, vpY, 30, vpX, vpY, Math.max(W, H) * 0.72);
        bg.addColorStop(0, unionTimer > 0 ? 'rgba(180,20,28,.22)' : 'rgba(120,12,20,.10)');
        bg.addColorStop(0.55, 'rgba(18,4,8,.28)');
        bg.addColorStop(1, 'rgba(6,2,4,.58)');
        fx.fillStyle = bg;
        fx.fillRect(0, 0, W, H);

        // Glowing 5-Leaf Anti-Magic seal at vanishing point
        fx.save();
        fx.translate(vpX, vpY);
        fx.strokeStyle = 'rgba(255,42,48,.48)'; fx.lineWidth = 2.2;
        fx.beginPath(); fx.arc(0, 0, Math.min(W, H) * 0.095, 0, Math.PI * 2); fx.stroke();
        fx.rotate(elapsed * 0.9);
        fx.strokeStyle = 'rgba(244,208,63,.55)'; fx.lineWidth = 1.6;
        fx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 4 * Math.PI) / 5;
          const r = Math.min(W, H) * 0.095;
          if (i === 0) fx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else fx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        fx.closePath(); fx.stroke();
        fx.restore();

        // Perspective scrolling cathedral rib arches
        for (let i = 0; i < 9; i++) {
          const z = -42 + ((i * 5.8 + tunnelOffset) % 52);
          const pl = proj(-8.8, 0, z), pr = proj(8.8, 0, z), pt = proj(0, 9.5, z);
          if (!pl || !pr || !pt) continue;
          const al = Math.max(0.08, Math.min(0.65, (z + 44) / 48));
          fx.strokeStyle = `rgba(255,58,64,${al * 0.55})`;
          fx.lineWidth = Math.max(1.5, pl.s * 0.14);
          fx.beginPath();
          fx.moveTo(pl.x, pl.y);
          fx.lineTo(pl.x, pt.y + (pl.y - pt.y) * 0.42);
          fx.quadraticCurveTo(pt.x, pt.y, pr.x, pt.y + (pr.y - pt.y) * 0.42);
          fx.lineTo(pr.x, pr.y);
          fx.stroke();
        }

        if (mode === 'deflect') {
          for (let i = 0; i < 3; i++) {
            const lx = (i - 1) * 3.8;
            const pFar = proj(lx, 0, -40), pNear = proj(lx, 0, 7.5), pPad = proj(lx, 0, 4.6);
            if (!pFar || !pNear || !pPad) continue;
            fx.strokeStyle = 'rgba(255,48,54,.45)'; fx.lineWidth = 2;
            fx.beginPath(); fx.moveTo(pFar.x, pFar.y); fx.lineTo(pNear.x, pNear.y); fx.stroke();
            fx.strokeStyle = '#f4d03f'; fx.lineWidth = 3.5;
            fx.beginPath(); fx.ellipse(pPad.x, pPad.y, pPad.s * 1.25, pPad.s * 0.42, 0, 0, Math.PI * 2); fx.stroke();
          }
        }
      }

      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        shakeT = Math.max(0, shakeT - dt);
        const prevE = Math.ceil(cdE * 10), prevC = Math.ceil(cdC * 10);
        cdE = Math.max(0, cdE - dt);
        cdC = Math.max(0, cdC - dt);
        if (running && (Math.ceil(cdE * 10) !== prevE || Math.ceil(cdC * 10) !== prevC)) syncHud();

        const scrollSpd = mode === 'meteor' ? (homing ? 42 : 25) : (unionTimer > 0 ? 18 : 7.5);
        tunnelOffset = (tunnelOffset + scrollSpd * dt) % 52;

        if (THREE && scene && renderer && camera) {
          pillars.forEach((p) => {
            p.position.z += scrollSpd * dt;
            if (p.position.z > 12) p.position.z -= 10 * 7.2;
          });
          if (gateRing) {
            gateRing.children[0].rotation.z = elapsed * 0.85;
            gateRing.children[1].rotation.z = -elapsed * 1.45;
          }
          if (floorSeal) floorSeal.rotation.z = elapsed * (unionTimer > 0 ? 3.2 : 0.7);
          if (embers) embers.rotation.z = Math.sin(elapsed * 0.4) * 0.12;
          const sx = shakeT > 0 ? (Math.random() - 0.5) * 0.45 : 0;
          const sy = shakeT > 0 ? (Math.random() - 0.5) * 0.35 : 0;
          camera.position.set(sx, 4.3 + sy, 11.4);
          camera.lookAt(0, 1.5, -16);
        }

        fx.clearRect(0, 0, W, H);
        if (!renderer) drawFallbackCorridor();

        if (running) {
          if (unionTimer > 0) {
            unionTimer = Math.max(0, unionTimer - dt);
            if (unionTimer === 0) syncHeroRig();
            syncHud();
          }

          if (mode === 'deflect') {
            updateAstaLevel(false);
            spawnCd -= dt;
            if (spawnCd <= 0) {
              spawnSpell();
              spawnCd = Math.max(0.40, 1.18 - (bcLevel - 1) * 0.16);
            }
            for (let i = spells.length - 1; i >= 0; i--) {
              const s = spells[i];
              s.z += s.spd * dt;
              if (s.mesh) {
                s.mesh.position.z = s.z;
                s.mesh.rotation.x += 4.5 * dt;
                s.mesh.rotation.y += 3.5 * dt;
              }
              // Project official Dark Triad / Devil crest onto the rushing 3D spell + Zetten ring!
              const pp = proj((s.lane - 1) * 3.8, 1.35, s.z);
              if (pp) {
                const rad = Math.max(8, pp.s * (s.reflected ? 1.18 : 0.96));
                if (s.el) {
                  const sz = Math.max(24, Math.min(108, rad * 2.1));
                  s.el.style.width = `${sz.toFixed(0)}px`;
                  s.el.style.height = `${sz.toFixed(0)}px`;
                  s.el.style.transform = `translate3d(${(pp.x - sz / 2).toFixed(1)}px, ${(pp.y - sz / 2).toFixed(1)}px, 0)`;
                  s.el.classList.toggle('is-reflected', !!s.reflected);
                }
                if (!renderer) {
                  fx.fillStyle = s.reflected ? '#140406' : s.spec.hex;
                  fx.beginPath(); fx.arc(pp.x, pp.y, rad, 0, Math.PI * 2); fx.fill();
                  fx.strokeStyle = '#ffffff'; fx.lineWidth = 2;
                  fx.stroke();
                }
                const inWin = !s.reflected && Math.abs(s.z - 4.6) < 2.6;
                if (inWin) {
                  fx.strokeStyle = Math.abs(s.z - 4.6) < 1.0 ? '#fde047' : '#ff4d52';
                  fx.lineWidth = 3.5;
                  fx.beginPath(); fx.arc(pp.x, pp.y, rad * 1.48, 0, Math.PI * 2); fx.stroke();
                }
              }

              if (s.reflected && s.z < -42) {
                if (s.mesh && scene) scene.remove(s.mesh);
                if (s.el) s.el.remove();
                spells.splice(i, 1);
                continue;
              }
              if (!s.reflected && s.z > 8.4) {
                if (s.mesh && scene) scene.remove(s.mesh);
                if (s.el) s.el.remove();
                spells.splice(i, 1);
                if (unionTimer > 0) {
                  score += 80;
                } else {
                  combo = 0; lives--; shakeT = 0.28;
                  hub.playTone(95, 0.28, 'sawtooth', 0.14, 42);
                  hub.spawnPop(uiLayer, W * 0.5, H * 0.55, 'BREACHED · -1 WILL', '#ff4d52', 22);
                  if (lives <= 0) { gameOver(); break; }
                }
                syncHud();
              }
            }
          } else {
            // Black Meteorite 3D flight
            prevFlyerX = flyerX;
            if (keysHeld['a'] || keysHeld['arrowleft']) flyerX = Math.max(-6.0, flyerX - 11.5 * dt);
            if (keysHeld['d'] || keysHeld['arrowright']) flyerX = Math.min(6.0, flyerX + 11.5 * dt);
            if (keysHeld['w'] || keysHeld['arrowup']) flyerY = Math.min(5.5, flyerY + 8.5 * dt);
            if (keysHeld['s'] || keysHeld['arrowdown']) flyerY = Math.max(0.85, flyerY - 8.5 * dt);

            const nearCore = obstacles.find((o) => o.kind === 'core' && o.z > -32 && o.z < 5.5);
            if (homing && nearCore) {
              flyerX += (nearCore.x - flyerX) * Math.min(1, 6.8 * dt);
              flyerY += (nearCore.y - flyerY) * Math.min(1, 6.8 * dt);
            }
            flyerTilt += (((flyerX - prevFlyerX) / Math.max(0.01, dt)) * 0.18 - flyerTilt) * 0.18;
            syncHeroRig();

            // Swirling Anti-Magic jet-stream wings behind Asta!
            const hp = proj(flyerX, flyerY, 5.2);
            if (hp) {
              const g = fx.createRadialGradient(hp.x, hp.y + 8, 8, hp.x, hp.y + 8, homing ? 92 : 58);
              g.addColorStop(0, unionTimer > 0 ? 'rgba(253,224,71,.58)' : 'rgba(255,34,42,.55)');
              g.addColorStop(0.55, 'rgba(12,2,5,.48)');
              g.addColorStop(1, 'rgba(0,0,0,0)');
              fx.fillStyle = g;
              fx.beginPath(); fx.arc(hp.x, hp.y + 8, homing ? 92 : 58, 0, Math.PI * 2); fx.fill();

              if (homing && nearCore) {
                const cp = proj(nearCore.x, nearCore.y, nearCore.z);
                if (cp) {
                  fx.strokeStyle = 'rgba(253,224,71,.78)'; fx.lineWidth = 2.5;
                  fx.setLineDash([8, 6]);
                  fx.beginPath(); fx.moveTo(hp.x, hp.y); fx.lineTo(cp.x, cp.y); fx.stroke();
                  fx.setLineDash([]);
                }
              }
            }

            score += dt * (homing ? 45 : 20);
            spawnCd -= dt;
            if (spawnCd <= 0) {
              spawnObstacle();
              spawnCd = Math.max(0.28, 0.58 - score / 12000);
            }
            const spd = homing ? 42 : 25;
            for (let i = obstacles.length - 1; i >= 0; i--) {
              const o = obstacles[i];
              o.z += spd * dt;
              if (o.mesh) {
                o.mesh.position.z = o.z;
                if (o.kind === 'core') { o.mesh.rotation.y += 4 * dt; o.mesh.rotation.x += 2 * dt; }
              }
              const op = proj(o.x, o.y, o.z);
              if (op) {
                if (o.kind === 'core') {
                  const r = Math.max(7, op.s * 1.0);
                  if (!renderer) {
                    fx.fillStyle = '#ff2a30';
                    fx.beginPath();
                    fx.moveTo(op.x, op.y - r); fx.lineTo(op.x + r, op.y);
                    fx.lineTo(op.x, op.y + r); fx.lineTo(op.x - r, op.y);
                    fx.closePath(); fx.fill();
                  }
                  fx.strokeStyle = 'rgba(253,224,71,.85)'; fx.lineWidth = 2;
                  fx.beginPath(); fx.arc(op.x, op.y, r * 1.25, 0, Math.PI * 2); fx.stroke();
                } else {
                  const bw = Math.max(22, op.s * 3.8), bh = Math.max(9, op.s * 1.45);
                  if (!renderer) {
                    fx.fillStyle = 'rgba(126,34,206,.78)';
                    fx.fillRect(op.x - bw / 2, op.y - bh / 2, bw, bh);
                  }
                  fx.strokeStyle = '#e879f9'; fx.lineWidth = 2;
                  fx.strokeRect(op.x - bw / 2, op.y - bh / 2, bw, bh);
                }
              }

              if (o.z > 3.2 && o.z < 6.5) {
                const hit = o.kind === 'core'
                  ? Math.hypot(o.x - flyerX, o.y - flyerY) < (homing ? 2.65 : 1.85)
                  : (Math.abs(o.x - flyerX) < 2.15 && Math.abs(o.y - flyerY) < 1.15);
                if (hit) {
                  if (o.mesh && scene) scene.remove(o.mesh);
                  obstacles.splice(i, 1);
                  const px = op ? op.x : W * 0.5, py = op ? op.y : H * 0.48;
                  if (o.kind === 'core' || unionTimer > 0) {
                    combo++; maxCombo = Math.max(maxCombo, combo);
                    const gain = (o.kind === 'core' ? 175 : 110) + Math.min(180, combo * 12);
                    const dealt = Math.round((o.kind === 'core' ? 29500 : 18400) * (1 + combo * 0.05));
                    score += gain; totalDmg += dealt;
                    unionGauge = Math.min(100, unionGauge + 13);
                    emitSparks(px, py, '#fde047', 14);
                    hub.playTone(300, 0.12, 'sawtooth', 0.1, 680);
                    hub.spawnPop(uiLayer, px, py - 18, `SMASH! ${fmtDmg(dealt)}`, '#ffe28c', 20);
                  } else {
                    combo = 0; lives--; shakeT = 0.3;
                    emitSparks(px, py, '#e879f9', 16);
                    hub.playTone(90, 0.25, 'sawtooth', 0.13, 40);
                    hub.spawnPop(uiLayer, px, py, 'BARRIER · -1 WILL', '#ff4d52', 21);
                    if (lives <= 0) { gameOver(); break; }
                  }
                  syncHud();
                  continue;
                }
              }
              if (o.z > 10) {
                if (o.mesh && scene) scene.remove(o.mesh);
                obstacles.splice(i, 1);
              }
            }
            if (Math.floor(elapsed * 8) !== Math.floor((elapsed - dt) * 8)) {
              scoreEl.textContent = Math.round(score).toLocaleString();
            }
          }
        }

        // Black Slash expanding crescent wave
        for (let i = waveFx.length - 1; i >= 0; i--) {
          const wv = waveFx[i];
          wv.t += dt * 3.1;
          const al = Math.max(0, 1 - wv.t);
          const wy = H * (0.78 - wv.t * 0.56);
          const rx = W * (0.24 + wv.t * 0.32);
          fx.save();
          fx.globalAlpha = al;
          fx.strokeStyle = wv.col; fx.lineWidth = 14 * al;
          fx.beginPath(); fx.ellipse(W * 0.5, wy, rx, 26 * al, 0, Math.PI, Math.PI * 2); fx.stroke();
          fx.strokeStyle = '#ffffff'; fx.lineWidth = 4 * al;
          fx.stroke();
          fx.restore();
          if (wv.t >= 1) waveFx.splice(i, 1);
        }

        // Manga slash arcs
        for (let i = slashFx.length - 1; i >= 0; i--) {
          const sf = slashFx[i];
          sf.t += dt * (sf.big ? 2.6 : 4.8);
          const al = Math.max(0, 1 - sf.t);
          const r = (sf.big ? Math.min(W, H) * 0.28 : 74) + sf.t * (sf.big ? 140 : 48);
          fx.save();
          fx.translate(sf.x, sf.y);
          fx.rotate(sf.ang);
          fx.globalAlpha = al;
          fx.strokeStyle = sf.col; fx.lineWidth = (sf.big ? 24 : 12) * al;
          fx.beginPath(); fx.arc(0, 0, r, -Math.PI * 0.85, -Math.PI * 0.15); fx.stroke();
          fx.strokeStyle = '#ffffff'; fx.lineWidth = (sf.big ? 8 : 4) * al;
          fx.stroke();
          fx.restore();
          if (sf.t >= 1) slashFx.splice(i, 1);
        }

        // Impact sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx * dt; sp.y += sp.vy * dt;
          sp.life -= dt * 2.6;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          fx.globalAlpha = sp.life;
          fx.fillStyle = sp.col;
          fx.fillRect(sp.x, sp.y, sp.sz, sp.sz);
        }
        fx.globalAlpha = 1;

        if (unionTimer > 0 || (running && mode === 'meteor' && homing)) {
          fx.strokeStyle = unionTimer > 0 ? 'rgba(255,42,48,.32)' : 'rgba(253,224,71,.24)';
          fx.lineWidth = 2;
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + elapsed * 3.5;
            fx.beginPath();
            fx.moveTo(W / 2 + Math.cos(a) * W * 0.3, H / 2 + Math.sin(a) * H * 0.3);
            fx.lineTo(W / 2 + Math.cos(a) * W * 0.66, H / 2 + Math.sin(a) * H * 0.66);
            fx.stroke();
          }
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      resize();
      configureModeChrome();
      syncHeroRig();
      syncHud();
      renderStartPanel();
      rafId = requestAnimationFrame(tick);

      return {
        setMode(next) {
          mode = next;
          running = false;
          unionTimer = 0;
          setAstaStageArt(next);
          updateAstaLevel(true);
          clearEntities();
          configureModeChrome();
          syncHeroRig();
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
          clearEntities();
          if (envTarget) { try { envTarget.dispose(); } catch {} }
          theater.classList.remove('is-union-mode');
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          viewport.removeEventListener('pointerdown', onPointerDown);
          viewport.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('resize', resize);
          if (spellGeo) spellGeo.dispose();
          if (coreGeo) coreGeo.dispose();
          if (wallGeo) wallGeo.dispose();
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
