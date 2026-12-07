/* ============================================================================
   js/mg-skirk.js — #skirk 3D Abyssal Trial Full-Page Arena (PR #56)
   Real Three.js r160 Primordial Sea / Abyssal Void + Official v5.7
   "Unlimited Throwing Simulation" Wallpapers, Animated GIFs & Enemy Art
   Modes:
     1. throw — Official v5.7 Unlimited Throwing Simulation 3D Replica
                (Hydro Slime / Tartaglia / All-Devouring Narwhal vs Riftwolves)
     2. rift  — Havoc: Ruin — 3D Void Rift Slash + Serpent's Subtlety Burst
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const U = hub.giUrls;
  const WIKI = 'https://static.wikia.nocookie.net/gensin-impact/images/';
  const ART = {
    wallpaper1: WIKI + 'f/f9/Unlimited_Throwing_Simulation_Skirk_Wallpaper.png/revision/latest/scale-to-width-down/1400?cb=20250621011710',
    wallpaper2: WIKI + '9/95/Unlimited_Throwing_Simulation_Skirk_Wallpaper_2.png/revision/latest/scale-to-width-down/1400?cb=20250628202339',
    skirkSplash: U('UI_Gacha_AvatarImg_SkirkNew'),
    skirkIcon: U('UI_AvatarIcon_SkirkNew'),
    namecard: U('UI_NameCardPic_SkirkNew_P'),
    gifSlime: WIKI + 'b/b1/Unlimited_Throwing_Simulation_Hydro_Slime.gif/revision/latest/scale-to-width-down/380?cb=20250804172525',
    gifChilde: WIKI + '2/27/Unlimited_Throwing_Simulation_Tartaglia.gif/revision/latest/scale-to-width-down/380?cb=20250804172529',
    gifNarwhal: WIKI + '7/7d/Unlimited_Throwing_Simulation_All-Devouring_Narwhal.gif/revision/latest/scale-to-width-down/380?cb=20250804172532',
    slime: U('UI_MonsterIcon_Slime_Water_03'),
    childe: U('UI_AvatarIcon_Tartaglia'),
    narwhal: U('UI_MonsterIcon_Ptahur_Devourer'),
    whelpRock: U('UI_MonsterIcon_Hound_Kanis_Rock'),
    whelpElec: U('UI_MonsterIcon_Hound_Kanis_Electric'),
    houndRock: U('UI_MonsterIcon_Hound_Riftstalker_Rock'),
    houndElec: U('UI_MonsterIcon_Hound_Riftstalker_Electric'),
    heraldWater: U('UI_MonsterIcon_Invoker_Herald_Water_01'),
    heraldIce: U('UI_MonsterIcon_Invoker_Herald_Ice')
  };

  // Exact official v5.7 Unlimited Throwing Simulation support stats!
  const SUPPORTS = {
    slime: {
      name: 'Hydro Slime',
      tag: 'ATK ★★ · RAD ★',
      dmg: 2, radius: 1.9, pierce: false, maxTargets: 2,
      icon: ART.slime, gif: ART.gifSlime, color: '#38bdf8'
    },
    childe: {
      name: 'Tartaglia',
      tag: 'ATK ★★★★★ · RAD ★★★',
      dmg: 5, radius: 2.8, pierce: true, maxTargets: 3,
      icon: ART.childe, gif: ART.gifChilde, color: '#fb923c'
    },
    narwhal: {
      name: 'All-Devouring Narwhal',
      tag: 'AoE ×4 · PRIORITIZES WHELPS',
      dmg: 3, radius: 5.4, pierce: false, maxTargets: 4,
      icon: ART.narwhal, gif: ART.gifNarwhal, color: '#c084fc'
    }
  };

  const BEST_KEY = (m) => `loxdpsy_sk_mg_best_${m}`;

  hub.register('skirk', {
    page: 'skirk',
    theme: 'skirk',
    desktopOnly: false,
    title: 'Seven-Shifting Serpent Arena',
    subtitle: 'ABYSSAL TRIAL · OFFICIAL v5.7 EVENT ART',
    backLabel: 'BACK TO SKIRK',
    loadingLabel: 'OPENING ABYSSAL RIFT...',
    backdrop: [ART.wallpaper1, ...ART.namecard],
    modes: [
      { id: 'throw', label: 'Unlimited Throwing Sim', icon: ART.narwhal },
      { id: 'rift', label: 'Havoc: Ruin Slash', icon: ART.skirkIcon }
    ],
    mount(ctx) {
      const { viewport, threeKit } = ctx;

      viewport.innerHTML = `
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-billboards"></div>
        <div class="mg-layer-ui">
          <div class="mg-hud-top">
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>SCORE</small><strong data-s="score">0</strong></div>
              <div class="mg-stat-pill"><small data-s="g-lbl">COMBO</small><strong data-s="gauge">0×</strong></div>
              <div class="mg-stat-pill"><small>TIME</small><strong data-s="time">40.0s</strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-s="best">0</strong></div>
            </div>
            <button class="mg-sk-burst" data-s="burst" type="button" hidden disabled>SUBTLETY 0%</button>
          </div>

          <div class="mg-sk-supports" data-s="supports" role="group" aria-label="Select throwable support">
            <button class="mg-sk-sup is-active" type="button" data-sup="slime"></button>
            <button class="mg-sk-sup" type="button" data-sup="childe"></button>
            <button class="mg-sk-sup is-narwhal-ready" type="button" data-sup="narwhal"></button>
          </div>

          <div class="mg-skill-dock" data-s="skills">
            <button class="mg-skill-btn is-ready" type="button" data-sk="e" style="--sk-col:#38bdf8">
              <strong>[E]</strong><small data-s="e-lbl">7-PHASE FLASH</small>
            </button>
            <button class="mg-skill-btn is-ready" type="button" data-sk="c" style="--sk-col:#c084fc">
              <strong>[C]</strong><small data-s="c-lbl">ABYSS LANCE CA</small>
            </button>
            <button class="mg-skill-btn mg-skill-btn--ult" type="button" data-sk="q" style="--sk-col:#f4d03f" disabled>
              <strong>[Q]</strong><small data-s="q-lbl">ULT 0%</small>
            </button>
          </div>

          <div class="mg-foot-hint" data-s="hint">Drag &amp; fling · [1/2/3] Support · [E] Seven-Phase Flash · [C] Charged Lance · [Q/Space] Havoc: Ruin Ult!</div>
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

      const scoreEl = q('score');
      const gLblEl = q('g-lbl');
      const gaugeEl = q('gauge');
      const timeEl = q('time');
      const bestEl = q('best');
      const burstBtn = q('burst');
      const supportsBar = q('supports');
      const hintEl = q('hint');
      const screenEl = q('screen');
      const panelEl = q('panel');

      // Real official Skirk full splash caster on bottom-left
      const casterImg = hub.makeImg(ART.skirkSplash, 'Skirk', 'mg-skirk-caster');
      uiLayer.appendChild(casterImg);

      // Populate support buttons with official icons/GIFs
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

      // ── Three.js r160 3D Primordial Sea / Abyssal Void ─────────────────────
      const THREE = threeKit && threeKit.THREE;
      let renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: true, toneMapping: true, exposure: 1.24, maxDpr: 1.3 }) : null;
      let cdE = 0, cdC = 0, skTotalDmg = 0;
      const btnSkE = viewport.querySelector('[data-sk="e"]');
      const btnSkC = viewport.querySelector('[data-sk="c"]');
      const btnSkQ = viewport.querySelector('[data-sk="q"]');
      const lblSkE = q('e-lbl'), lblSkC = q('c-lbl'), lblSkQ = q('q-lbl');
      function updateSkSkillBar() {
        const eOk = running && cdE <= 0;
        const cOk = running && cdC <= 0;
        const qOk = running && (subtlety >= 100 || (mode === 'throw' && hitsForWhale >= 4));
        if (btnSkE) { btnSkE.disabled = !eOk; btnSkE.classList.toggle('is-ready', eOk); }
        if (lblSkE) lblSkE.textContent = cdE > 0 ? `CD ${cdE.toFixed(1)}s` : '7-PHASE FLASH';
        if (btnSkC) { btnSkC.disabled = !cOk; btnSkC.classList.toggle('is-ready', cOk); }
        if (lblSkC) lblSkC.textContent = cdC > 0 ? `CD ${cdC.toFixed(1)}s` : 'ABYSS LANCE';
        if (btnSkQ) { btnSkQ.disabled = !qOk; btnSkQ.classList.toggle('is-ready', qOk); }
        if (lblSkQ) lblSkQ.textContent = qOk ? '★ RUIN ULT ★' : `ULT ${Math.min(100, Math.round(mode === 'throw' ? Math.max(subtlety, (hitsForWhale / 4) * 100) : subtlety))}%`;
      }
      let scene = null, camera = null, portalRing = null, portalInner = null, shards = [], stars = null, seaMesh = null;

      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x060a1c, 0.022);
        camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 200);
        camera.position.set(0, 4.5, 16.5);
        camera.lookAt(0, 1.5, -6);

        scene.add(new THREE.HemisphereLight(0x93c5fd, 0x1a1033, 1.25));
        const l1 = new THREE.PointLight(0x38bdf8, 4, 48);
        l1.position.set(-8, 7, 4);
        scene.add(l1);
        const l2 = new THREE.PointLight(0xc084fc, 4.5, 52);
        l2.position.set(10, 8, -12);
        scene.add(l2);

        // Reflective Primordial Sea grid floor
        const seaGeo = new THREE.PlaneGeometry(140, 140, 42, 42);
        seaGeo.rotateX(-Math.PI / 2);
        seaMesh = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({
          color: 0x0b1736,
          emissive: 0x0b1e48,
          emissiveIntensity: 0.7,
          roughness: 0.12,
          metalness: 0.82,
          transparent: true,
          opacity: 0.85
        }));
        seaMesh.position.y = -3.2;
        scene.add(seaMesh);

        const grid = new THREE.GridHelper(90, 36, 0x38bdf8, 0x312e81);
        grid.position.y = -3.16;
        grid.material.opacity = 0.25;
        grid.material.transparent = true;
        scene.add(grid);

        // Giant spinning Abyssal Void Portal behind the Riftwolves
        portalRing = new THREE.Mesh(
          new THREE.TorusGeometry(8.4, 0.18, 12, 64),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
        );
        portalRing.position.set(5.5, 3.2, -20);
        scene.add(portalRing);

        portalInner = new THREE.Mesh(
          new THREE.TorusGeometry(6.2, 0.12, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65, wireframe: true })
        );
        portalInner.position.set(5.5, 3.2, -19.5);
        scene.add(portalInner);

        // Orbiting jagged Abyssal ice / void shards
        const shGeo = new THREE.OctahedronGeometry(0.6, 0);
        for (let i = 0; i < 24; i++) {
          const isCyan = i % 2 === 0;
          const m = new THREE.Mesh(shGeo, new THREE.MeshStandardMaterial({
            color: isCyan ? 0x7dd3fc : 0xc084fc,
            emissive: isCyan ? 0x0284c7 : 0x7e22ce,
            emissiveIntensity: 0.8,
            roughness: 0.12,
            metalness: 0.6
          }));
          const ang = (i / 24) * Math.PI * 2;
          const rad = 11 + Math.random() * 14;
          m.scale.set(0.5, 2.2 + Math.random() * 1.4, 0.5);
          m.position.set(Math.cos(ang) * rad, -0.5 + Math.random() * 9, -8 - Math.random() * 20);
          m.userData = { ang, rad, y: m.position.y, spd: (isCyan ? 1 : -1) * (0.14 + Math.random() * 0.18) };
          scene.add(m);
          shards.push(m);
        }

        // Bioluminescent stardust
        const count = 420;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 70;
          pos[i * 3 + 1] = Math.random() * 26 - 3;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10;
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.22, transparent: true, opacity: 0.85 }));
        scene.add(stars);
      }

      // ── State ──────────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'throw';
      let running = false, destroyed = false, rafId = 0;
      let lastTs = performance.now(), elapsed = 0;

      let score = 0, combo = 0, maxCombo = 0, timeLeft = 40;
      let activeSup = 'slime', narwhalCharges = 2, hitsForWhale = 0;
      let subtlety = 0, shatterFlash = 0, shakeT = 0;

      let enemies = []; // { x, y, z, vx, hp, maxHp, pts, isWhelp, el, hpFill, ring, sx, sy, size }
      let projs = [];   // { x, y, z, vx, vy, vz, sup, el, hitSet, life }
      let waves = [];   // { sx, sy, r, maxR, col, t }
      let slashPts = []; // { x, y, t }
      let dragging = false, dragX = 0, dragY = 0;
      let spawnCd = 0;

      function clearEntities() {
        enemies.forEach((e) => { e.el && e.el.remove(); e.ring && scene && scene.remove(e.ring); });
        enemies = [];
        projs.forEach((p) => p.el && p.el.remove());
        projs = [];
        waves = [];
        slashPts = [];
      }

      function selectSupport(k) {
        if (k === 'narwhal' && narwhalCharges <= 0) return;
        activeSup = k;
        Object.entries(supBtns).forEach(([id, b]) => {
          b.classList.toggle('is-active', id === activeSup);
          if (id === 'narwhal') {
            b.disabled = narwhalCharges <= 0;
            b.classList.toggle('is-narwhal-ready', narwhalCharges > 0);
            const sub = b.querySelector('[data-sub="narwhal"]');
            if (sub) sub.textContent = `CHARGES: ${narwhalCharges} (3 KILLS = +1)`;
          }
        });
      }

      function syncHud() {
        scoreEl.textContent = Math.round(score).toLocaleString();
        timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        bestEl.textContent = hub.getBest(BEST_KEY(mode), 0).toLocaleString();
        if (mode === 'throw') {
          gLblEl.textContent = 'COMBO';
          gaugeEl.textContent = `${combo}×`;
          selectSupport(activeSup === 'narwhal' && narwhalCharges <= 0 ? 'slime' : activeSup);
        } else {
          gLblEl.textContent = 'SUBTLETY';
          gaugeEl.textContent = `${Math.min(100, Math.round(subtlety))}%`;
          const ready = subtlety >= 100;
          burstBtn.disabled = !ready;
          burstBtn.classList.toggle('is-ready', ready);
          burstBtn.textContent = ready ? '✦ HAVOC: RUIN [SPACE]' : `SUBTLETY ${Math.round(subtlety)}%`;
        }
      }

      function configureModeChrome() {
        supportsBar.hidden = mode !== 'throw';
        burstBtn.hidden = mode !== 'rift';
        casterImg.hidden = mode !== 'throw';
        ctx.setBackdrop(mode === 'throw' ? [ART.wallpaper1, ...ART.namecard] : [ART.wallpaper2, ...ART.namecard]);
        hintEl.textContent = mode === 'throw'
          ? 'Press, drag & release to aim 3D throwing arc · [1] Hydro Slime · [2] Tartaglia · [3] All-Devouring Narwhal'
          : 'Sweep pointer / finger to slash invading Riftwolves & Abyss Heralds · Press SPACE at 100% for Havoc: Ruin!';
      }

      function renderStartPanel(endSummary = null) {
        screenEl.hidden = false;
        const best = hub.getBest(BEST_KEY(mode), 0);
        panelEl.innerHTML = '';

        const h = document.createElement('h2');
        h.style.cssText = 'margin:0;font-size:clamp(1.45rem,2.6vw,2.1rem);color:#f0f9ff';
        h.textContent = endSummary
          ? `${endSummary.banner} · ${Math.round(score).toLocaleString()} PTS`
          : (mode === 'throw' ? 'Unlimited Throwing Simulation' : 'Havoc: Ruin — 3D Void Rift');
        panelEl.appendChild(h);

        const p = document.createElement('p');
        p.style.cssText = 'margin:0;max-width:58ch;font-size:12.5px;line-height:1.5;color:#bfe6ff';
        p.textContent = endSummary
          ? `${endSummary.detail} · Personal Best: ${best.toLocaleString()}`
          : (mode === 'throw'
            ? 'Official v5.7 rules: 40-second round! Rifthound Whelps (2 HP · 60 pts) & Rifthounds (5 HP · 120 pts) invade from the Abyssal portal. Every 3 defeats charges +1 All-Devouring Narwhal!'
            : 'Slice through dimensional fissures swarming with Rockfond & Thundercraven Rifthounds and Abyss Heralds. Fill Serpent\'s Subtlety to 100% to freeze-shatter the entire screen!');
        panelEl.appendChild(p);

        if (mode === 'throw') {
          const grid = document.createElement('div');
          grid.className = 'mg-sk-gif-grid';
          ['slime', 'childe', 'narwhal'].forEach((k) => {
            const s = SUPPORTS[k];
            const card = document.createElement('div');
            card.className = 'mg-sk-gif-card';
            // Real official v5.7 animated GIF with official icon fallback!
            card.appendChild(hub.makeImg([s.gif, ...s.icon], s.name));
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
          lbBtn.textContent = '🏆 VIEW TOP 10';
          lbBtn.addEventListener('click', () => hub.openLeaderboard());
          row.appendChild(lbBtn);
        }
        panelEl.appendChild(row);
      }

      function spawnEnemy() {
        const isThrow = mode === 'throw';
        const r = Math.random();
        let isWhelp = true, hp = 2, pts = 60, urls = r < 0.5 ? ART.whelpRock : ART.whelpElec, basePx = 96;
        if (!isThrow && r > 0.78) {
          isWhelp = false; hp = 3; pts = 220; urls = r > 0.89 ? ART.heraldWater : ART.heraldIce; basePx = 124;
        } else if (r > 0.56) {
          isWhelp = false; hp = isThrow ? 5 : 2; pts = 120; urls = r > 0.78 ? ART.houndElec : ART.houndRock; basePx = 118;
        }
        const x = isThrow ? (6.5 + Math.random() * 8.5) : ((Math.random() - 0.5) * 16.5);
        const y = isThrow ? (-0.6 + Math.random() * 5.2) : (8.0 - Math.random() * 2);
        const z = isThrow ? (-1 - Math.random() * 8) : (-3 - Math.random() * 10);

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
          ? 'drop-shadow(0 8px 16px rgba(0,0,0,.75)) drop-shadow(0 0 12px rgba(125,211,252,.45))'
          : 'drop-shadow(0 12px 24px rgba(0,0,0,.85)) drop-shadow(0 0 18px rgba(192,132,252,.72))';
        wrap.appendChild(im);
        bbLayer.appendChild(wrap);

        let ring = null;
        if (THREE && scene) {
          ring = new THREE.Mesh(
            new THREE.RingGeometry(0.75, 0.92, 20),
            new THREE.MeshBasicMaterial({ color: isWhelp ? 0x38bdf8 : 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
          );
          ring.position.set(x, y, z);
          scene.add(ring);
        }

        enemies.push({
          x, y, z,
          vx: isThrow ? -(1.45 + Math.random() * 1.45) : (Math.random() - 0.5) * 3.0,
          vy: isThrow ? 0 : -(2.6 + Math.random() * 2.2),
          phase: Math.random() * Math.PI * 2,
          hp, maxHp: hp, pts, isWhelp, el: wrap, hpFill, ring, basePx,
          sx: -999, sy: -999, size: basePx, slashCd: 0
        });
      }

      function damageEnemy(e, dmg, color = '#7dd3fc') {
        e.hp -= dmg;
        if (e.hpFill) e.hpFill.style.width = `${Math.max(0, e.hp / e.maxHp) * 100}%`;
        if (e.hp <= 0) {
          combo++;
          maxCombo = Math.max(maxCombo, combo);
          const bonus = Math.round(e.pts * (1 + Math.min(1.5, combo * 0.08)));
          score += bonus;
          hub.spawnPop(uiLayer, e.sx, e.sy, `+${bonus}`, color, e.isWhelp ? 18 : 23);
          waves.push({ sx: e.sx, sy: e.sy, r: 14, maxR: e.isWhelp ? 80 : 120, col: color, t: 0 });
          if (mode === 'throw') {
            hitsForWhale++;
            if (hitsForWhale >= 3) {
              hitsForWhale = 0;
              narwhalCharges = Math.min(5, narwhalCharges + 1);
              hub.spawnPop(uiLayer, W * 0.5, H - 125, '+1 NARWHAL!', '#e9d5ff', 19);
            }
          } else {
            subtlety = Math.min(100, subtlety + (e.isWhelp ? 14 : 24));
          }
          e.el && e.el.remove();
          e.ring && scene && scene.remove(e.ring);
          return true;
        } else {
          hub.spawnPop(uiLayer, e.sx, e.sy - 18, `-${dmg}`, '#e0f2fe', 15);
          return false;
        }
      }

      function launchSupport(tx, ty) {
        if (!running || mode !== 'throw') return;
        const k = activeSup;
        if (k === 'narwhal' && narwhalCharges <= 0) { selectSupport('slime'); return; }
        if (k === 'narwhal') narwhalCharges--;
        const s = SUPPORTS[k];

        casterImg.classList.remove('is-charging');
        casterImg.classList.add('is-throwing');
        setTimeout(() => casterImg.classList.remove('is-throwing'), 190);

        // Origin near Skirk's outstretched hand
        const ox = -7.8, oy = 0.2, oz = 1.5;
        const nx = (tx / W - 0.5) * 20;
        const ny = (0.5 - ty / H) * 12 + 2.2;
        const dx = Math.max(2.5, nx - ox);
        const dy = ny - oy;
        const flightT = 0.62;
        const grav = 16.5;
        const vx = dx / flightT;
        const vy = (dy + 0.5 * grav * flightT * flightT) / flightT;

        const el = document.createElement('div');
        el.className = 'mg-sprite';
        const im = hub.makeImg(s.icon, s.name);
        im.style.filter = `drop-shadow(0 0 24px ${s.color})`;
        el.appendChild(im);
        bbLayer.appendChild(el);

        projs.push({
          x: ox, y: oy, z: -4,
          vx, vy, grav,
          sup: k, spec: s, el, hitSet: new Set(), life: 1.8, rot: 0
        });

        hub.playTone(k === 'narwhal' ? 180 : (k === 'childe' ? 420 : 520), 0.18, k === 'narwhal' ? 'sine' : 'triangle', 0.12, k === 'narwhal' ? 68 : 240);
        if (k === 'narwhal' && narwhalCharges <= 0) selectSupport('slime');
        else syncHud();
      }

      function triggerHavocRuin() {
        if (!running || mode !== 'rift' || subtlety < 100) return;
        subtlety = 0;
        shatterFlash = 1.0;
        shakeT = 0.48;
        hub.playTone(110, 0.45, 'sawtooth', 0.14, 42);
        hub.playPluck(880, 0.14);
        if (typeof window.__giSkirkVoiceImpact === 'function') {
          try { window.__giSkirkVoiceImpact(); } catch {}
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (damageEnemy(e, 99, '#e9d5ff')) enemies.splice(i, 1);
        }
        hub.spawnPop(uiLayer, W * 0.5, H * 0.42, '✦ HAVOC: RUIN ✦', '#e0f2fe', 36);
        syncHud();
      }

      burstBtn.addEventListener('click', triggerHavocRuin);

      // PR #57: Skirk [E] Seven-Phase Flash (Skill) & [C] Abyssal Lance (Charged Attack)
      function castSkirkSkillE() {
        if (!running || cdE > 0) return;
        cdE = 4.2;
        shatterFlash = 0.45; shakeT = 0.2;
        hub.playTone(390, 0.22, 'triangle', 0.12, 760);
        let hits = 0;
        for (let i = enemies.length - 1; i >= 0; i--) {
          if (damageEnemy(enemies[i], 2, '#7dd3fc')) enemies.splice(i, 1);
          hits++;
        }
        const dealt = 38400 + hits * 19200;
        skTotalDmg += dealt;
        subtlety = Math.min(100, subtlety + 22);
        hitsForWhale = Math.min(4, hitsForWhale + 1);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.48, `SEVEN-PHASE FLASH [E]! ${(dealt / 1000).toFixed(1)}k CRYO`, '#7dd3fc', 22);
        syncHud(); updateSkSkillBar();
      }
      function castSkirkChargedC() {
        if (!running || cdC > 0) return;
        cdC = 5.8;
        shatterFlash = 0.6; shakeT = 0.28;
        hub.playTone(220, 0.28, 'sawtooth', 0.13, 520);
        let hits = 0;
        for (let i = enemies.length - 1; i >= 0; i--) {
          if (damageEnemy(enemies[i], 4, '#c084fc')) enemies.splice(i, 1);
          hits++;
        }
        const dealt = 72500 + hits * 24600;
        skTotalDmg += dealt;
        subtlety = Math.min(100, subtlety + 30);
        hitsForWhale = Math.min(4, hitsForWhale + 2);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.40, `ABYSSAL LANCE [CA]! ${(dealt / 1000).toFixed(1)}k CRIT!`, '#e9d5ff', 25);
        syncHud(); updateSkSkillBar();
      }
      function castSkirkUltQ() {
        if (!running) return;
        if (subtlety >= 100 || (mode === 'throw' && hitsForWhale >= 4)) {
          subtlety = 100; hitsForWhale = 0;
          skTotalDmg += 186000;
          triggerHavocRuin();
          updateSkSkillBar();
        }
      }
      if (btnSkE) btnSkE.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSkirkSkillE(); });
      if (btnSkC) btnSkC.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSkirkChargedC(); });
      if (btnSkQ) btnSkQ.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSkirkUltQ(); });

      function startGame() {
        clearEntities();
        score = 0; combo = 0; maxCombo = 0; skTotalDmg = 0;
        cdE = 0; cdC = 0;
        timeLeft = 40;
        narwhalCharges = 2; hitsForWhale = 0; subtlety = 0;
        activeSup = 'slime';
        running = true;
        screenEl.hidden = true;
        configureModeChrome();
        for (let i = 0; i < (mode === 'throw' ? 5 : 4); i++) {
          spawnEnemy();
          if (mode === 'throw' && enemies[i]) enemies[i].x = -2 + i * 3.1;
        }
        spawnCd = 0.85;
        syncHud(); updateSkSkillBar();
      }

      function finishGame() {
        running = false;
        const nb = hub.setBest(BEST_KEY(mode), score);
        if (score > 0) {
          hub.recordScore('skirk', mode, Math.round(score), { combo: maxCombo, meta: { dmg: skTotalDmg } });
        }
        syncHud(); updateSkSkillBar();
        renderStartPanel({
          banner: score > 0 && Math.round(score) >= nb ? '✦ NEW RECORD' : 'TRIAL COMPLETE',
          detail: `Saved as ${hub.getUsername()} · Max Combo: ${maxCombo}×${skTotalDmg > 0 ? ` · Skill DMG: ${(skTotalDmg / 1000).toFixed(0)}k` : ''}`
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

      // ── Pointer & Keyboard Input ───────────────────────────────────────────
      const onDown = (e) => {
        if (!running || e.target.closest('button, .mg-screen')) return;
        const r = viewport.getBoundingClientRect();
        dragX = e.clientX - r.left;
        dragY = e.clientY - r.top;
        dragging = true;
        if (mode === 'throw') casterImg.classList.add('is-charging');
        else slashPts.push({ x: dragX, y: dragY, t: 0.24 });
      };
      const onMove = (e) => {
        const r = viewport.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        dragX = x; dragY = y;
        if (running && mode === 'rift') {
          slashPts.push({ x, y, t: 0.22 });
          if (slashPts.length > 26) slashPts.shift();
          for (let i = enemies.length - 1; i >= 0; i--) {
            const en = enemies[i];
            if (en.slashCd > 0) continue;
            if (Math.hypot(x - en.sx, y - en.sy) <= Math.max(44, en.size * 0.54)) {
              en.slashCd = 0.22;
              hub.playTone(760 + Math.random() * 240, 0.08, 'triangle', 0.08, 300);
              if (damageEnemy(en, 1, '#7dd3fc')) enemies.splice(i, 1);
              syncHud();
            }
          }
        }
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        if (running && mode === 'throw') launchSupport(dragX, dragY);
        else casterImg.classList.remove('is-charging');
      };
      const onKey = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        if (running && !e.repeat) {
          if (k === 'e') { e.preventDefault(); castSkirkSkillE(); return; }
          if (k === 'c') { e.preventDefault(); castSkirkChargedC(); return; }
          if (k === 'q') { e.preventDefault(); castSkirkUltQ(); return; }
        }
        if (mode === 'throw') {
          if (k === '1') selectSupport('slime');
          else if (k === '2') selectSupport('childe');
          else if (k === '3') selectSupport('narwhal');
        } else if (k === ' ' && running) {
          e.preventDefault();
          triggerHavocRuin();
        }
      };

      viewport.addEventListener('pointerdown', onDown);
      viewport.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('keydown', onKey);
      window.addEventListener('resize', resize);

      // ── 60fps 3D + Official Sprite Render Loop ─────────────────────────────
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        shatterFlash = Math.max(0, shatterFlash - dt * 2.4);
        shakeT = Math.max(0, shakeT - dt);
        const pSkE = Math.ceil(cdE * 10), pSkC = Math.ceil(cdC * 10);
        cdE = Math.max(0, cdE - dt); cdC = Math.max(0, cdC - dt);
        if (running && (Math.ceil(cdE * 10) !== pSkE || Math.ceil(cdC * 10) !== pSkC)) updateSkSkillBar();

        if (THREE && scene && renderer && camera) {
          if (portalRing) portalRing.rotation.z = elapsed * 0.45;
          if (portalInner) { portalInner.rotation.z = -elapsed * 0.72; portalInner.rotation.x = Math.sin(elapsed * 0.6) * 0.25; }
          shards.forEach((m) => {
            m.userData.ang += m.userData.spd * dt;
            m.position.x = Math.cos(m.userData.ang) * m.userData.rad;
            m.position.y = m.userData.y + Math.sin(elapsed * 1.4 + m.userData.ang) * 0.6;
            m.rotation.y = elapsed * 0.9;
          });
          if (stars) stars.rotation.y = elapsed * 0.03;
          const sx = shakeT > 0 ? (Math.random() - 0.5) * 0.55 : 0;
          const sy = shakeT > 0 ? (Math.random() - 0.5) * 0.45 : 0;
          camera.position.set(sx, 4.5 + sy, 16.5);
          camera.lookAt(0, 1.5, -6);
        }

        fx.clearRect(0, 0, W, H);
        if (!renderer) {
          // Crisp Primordial Sea perspective fallback grid when WebGL is disabled
          const hg = fx.createRadialGradient(W * 0.56, H * 0.34, 20, W * 0.56, H * 0.34, Math.max(W, H) * 0.65);
          hg.addColorStop(0, 'rgba(139,92,246,.32)');
          hg.addColorStop(0.5, 'rgba(14,22,56,.62)');
          hg.addColorStop(1, 'rgba(4,7,20,.88)');
          fx.fillStyle = hg; fx.fillRect(0, 0, W, H);
          fx.strokeStyle = 'rgba(125,211,252,.22)'; fx.lineWidth = 1.5;
          for (let g = 1; g <= 7; g++) {
            const gy = H * (0.48 + (g / 7) * 0.52);
            fx.beginPath(); fx.moveTo(0, gy); fx.lineTo(W, gy); fx.stroke();
          }
          fx.strokeStyle = 'rgba(192,132,252,.45)'; fx.lineWidth = 3;
          fx.beginPath(); fx.arc(W * 0.56, H * 0.32, Math.min(W, H) * 0.14, 0, Math.PI * 2); fx.stroke();
        }

        if (running) {
          timeLeft -= dt;
          if (timeLeft <= 0) { timeLeft = 0; finishGame(); }
          else {
            spawnCd -= dt;
            const cap = mode === 'throw' ? 9 : 8;
            if (spawnCd <= 0 && enemies.length < cap) {
              spawnEnemy();
              spawnCd = mode === 'throw' ? 0.95 : 0.72;
            }

            // Update enemies & project official HoYoverse sprites into 3D space
            for (let i = enemies.length - 1; i >= 0; i--) {
              const e = enemies[i];
              e.slashCd = Math.max(0, e.slashCd - dt);
              e.x += e.vx * dt;
              e.y += mode === 'throw' ? Math.sin(elapsed * 2.6 + e.phase) * 0.8 * dt : e.vy * dt;
              if (mode === 'throw' && e.x < -10.5) {
                combo = 0;
                e.el.remove(); e.ring && scene && scene.remove(e.ring);
                enemies.splice(i, 1);
                syncHud();
                continue;
              }
              if (mode === 'rift' && e.y < -3.6) {
                combo = 0;
                e.el.remove(); e.ring && scene && scene.remove(e.ring);
                enemies.splice(i, 1);
                syncHud();
                continue;
              }
              if (e.ring) { e.ring.position.set(e.x, e.y, e.z); e.ring.rotation.z = elapsed * 2 + e.phase; }
              let sx = (e.x / 12 * 0.44 + 0.5) * W, sy = (0.5 - (e.y - 1.5) / 10) * H, size = e.basePx, zIdx = 200;
              if (THREE && camera) {
                const pr = hub.projectBillboard(THREE, new THREE.Vector3(e.x, e.y, e.z), camera, W, H, e.basePx, 20);
                sx = pr.sx; sy = pr.sy; size = pr.size; zIdx = pr.zIndex;
              }
              e.sx = sx; e.sy = sy; e.size = size;
              e.el.style.width = `${size}px`;
              e.el.style.height = `${size}px`;
              e.el.style.zIndex = String(zIdx);
              e.el.style.transform = `translate3d(${sx - size / 2}px, ${sy - size / 2}px, 0)`;
            }

            // Update thrown supports (Hydro Slime / Tartaglia / All-Devouring Narwhal!)
            for (let i = projs.length - 1; i >= 0; i--) {
              const p = projs[i];
              p.life -= dt;
              p.vy -= p.grav * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.rot += (p.sup === 'narwhal' ? 120 : 420) * dt;

              let sx = (p.x / 12 * 0.44 + 0.5) * W, sy = (0.5 - (p.y - 1.5) / 10) * H, size = p.sup === 'narwhal' ? 132 : 84;
              if (THREE && camera) {
                const pr = hub.projectBillboard(THREE, new THREE.Vector3(p.x, p.y, p.z), camera, W, H, size, 20);
                sx = pr.sx; sy = pr.sy; size = pr.size;
              }
              p.el.style.width = `${size}px`;
              p.el.style.height = `${size}px`;
              p.el.style.zIndex = '7500';
              p.el.style.transform = `translate3d(${sx - size / 2}px, ${sy - size / 2}px, 0) rotate(${p.rot}deg)`;

              // Collision check
              let detonated = false;
              const hitCandidates = enemies
                .filter((e) => !p.hitSet.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < (p.sup === 'narwhal' ? 2.6 : 1.75));
              if (hitCandidates.length) {
                // AoE splash (All-Devouring Narwhal prioritizes Rifthound Whelps up to 4 targets, matching official v5.7 event!)
                const inRad = enemies
                  .filter((e) => !p.hitSet.has(e) && Math.hypot(e.x - p.x, e.y - p.y) <= p.spec.radius)
                  .sort((a, b) => (p.sup === 'narwhal' ? (b.isWhelp - a.isWhelp) : 0) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
                  .slice(0, p.spec.maxTargets);

                waves.push({ sx, sy, r: 16, maxR: p.spec.radius * 46, col: p.spec.color, t: 0 });
                hub.playTone(p.sup === 'narwhal' ? 95 : 260, 0.22, 'sawtooth', 0.1, 48);
                if (p.sup === 'narwhal') shakeT = 0.28;

                inRad.forEach((e) => {
                  p.hitSet.add(e);
                  if (damageEnemy(e, p.spec.dmg, p.spec.color)) {
                    const idx = enemies.indexOf(e);
                    if (idx >= 0) enemies.splice(idx, 1);
                  }
                });
                syncHud();
                if (!p.spec.pierce || p.hitSet.size >= p.spec.maxTargets) detonated = true;
              }
              if (detonated || p.life <= 0 || p.y < -5 || p.x > 18) {
                p.el.remove();
                projs.splice(i, 1);
              }
            }

            // Draw parabolic aiming dotted arc while dragging in Throw Sim
            if (mode === 'throw' && dragging) {
              const s = SUPPORTS[activeSup];
              const ox = W * 0.16, oy = H * 0.66;
              fx.save();
              fx.strokeStyle = s.color;
              fx.lineWidth = 3;
              fx.setLineDash([8, 8]);
              fx.beginPath();
              for (let k = 0; k <= 24; k++) {
                const f = k / 24;
                const ax = ox + (dragX - ox) * f;
                const ay = oy + (dragY - oy) * f - Math.sin(f * Math.PI) * Math.min(180, Math.abs(dragX - ox) * 0.34);
                if (k === 0) fx.moveTo(ax, ay); else fx.lineTo(ax, ay);
              }
              fx.stroke();
              fx.setLineDash([]);
              fx.beginPath();
              fx.arc(dragX, dragY, s.radius * 26, 0, Math.PI * 2);
              fx.fillStyle = activeSup === 'narwhal' ? 'rgba(192,132,252,.16)' : (activeSup === 'childe' ? 'rgba(251,146,60,.16)' : 'rgba(56,189,248,.16)');
              fx.fill();
              fx.stroke();
              fx.restore();
            }
          }
          timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        }

        // Expanding Abyssal shockwave rings
        for (let i = waves.length - 1; i >= 0; i--) {
          const wv = waves[i];
          wv.t += dt * 2.8;
          const r = wv.r + (wv.maxR - wv.r) * Math.min(1, wv.t);
          fx.strokeStyle = wv.col;
          fx.globalAlpha = Math.max(0, 1 - wv.t);
          fx.lineWidth = 4 * (1 - wv.t * 0.6);
          fx.beginPath(); fx.arc(wv.sx, wv.sy, r, 0, Math.PI * 2); fx.stroke();
          fx.globalAlpha = 1;
          if (wv.t >= 1) waves.splice(i, 1);
        }

        // Luminous Azurelight slash ribbon in Rift mode
        for (let i = slashPts.length - 1; i >= 0; i--) {
          slashPts[i].t -= dt;
          if (slashPts[i].t <= 0) slashPts.splice(i, 1);
        }
        if (slashPts.length > 1) {
          fx.lineCap = 'round';
          for (let i = 1; i < slashPts.length; i++) {
            const a = slashPts[i - 1], b = slashPts[i];
            const al = Math.min(1, b.t / 0.22);
            fx.strokeStyle = `rgba(125,211,252,${al})`;
            fx.lineWidth = 10 * al;
            fx.beginPath(); fx.moveTo(a.x, a.y); fx.lineTo(b.x, b.y); fx.stroke();
            fx.strokeStyle = `rgba(255,255,255,${al})`;
            fx.lineWidth = 3 * al;
            fx.beginPath(); fx.moveTo(a.x, a.y); fx.lineTo(b.x, b.y); fx.stroke();
          }
        }

        // Havoc: Ruin glass-shatter flash
        if (shatterFlash > 0) {
          fx.fillStyle = `rgba(224,242,254,${shatterFlash * 0.55})`;
          fx.fillRect(0, 0, W, H);
          fx.strokeStyle = `rgba(192,132,252,${shatterFlash})`;
          fx.lineWidth = 4;
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + 0.2;
            fx.beginPath(); fx.moveTo(W / 2, H / 2);
            fx.lineTo(W / 2 + Math.cos(ang) * W, H / 2 + Math.sin(ang) * H);
            fx.stroke();
          }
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
          clearEntities();
          viewport.removeEventListener('pointerdown', onDown);
          viewport.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('keydown', onKey);
          window.removeEventListener('resize', resize);
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
