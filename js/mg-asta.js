/* ============================================================================
   js/mg-asta.js — #asta 3D Anti-Magic Full-Page Arena (PR #56)
   Real Three.js r160 Spade Kingdom / Shadow Palace Cathedral + Official
   Studio Pierrot / Black Clover Wiki Artwork + Real Gakuto Kajiwara JP .wav!
   Modes:
     1. deflect — Demon-Slayer: Spell Deflect (3D Zetten + 4 Real Swords + UNITE!)
     2. meteor  — Black Meteorite: 3D Anti-Magic Tunnel Flight & Homing Smash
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
    bgVisual: 'https://bclover.jp/assets/img/top/visual/visual1.jpg'
  };

  const SWORDS = [
    { id: 'slayer', name: 'Demon-Slayer', sub: 'WIDE DEFLECT', window: 2.35, bonus: 1.0, col: 0xff2a30, img: BCW + 'a/a3/Demon-Slayer_Sword.png/revision/latest?cb=20171114151754' },
    { id: 'dweller', name: 'Demon-Dweller', sub: 'BLACK SLASH +20%', window: 2.05, bonus: 1.2, col: 0xf59e0b, img: BCW + 'a/a7/Demon-Dweller_Sword.png/revision/latest?cb=20190312184206' },
    { id: 'destroyer', name: 'Demon-Destroyer', sub: 'CAUSALITY +5-LEAF', window: 2.15, bonus: 1.1, col: 0xef4444, img: BCW + '2/2f/Demon-Destroyer_Sword.png/revision/latest/scale-to-width-down/1200?cb=20261024202226' },
    { id: 'slasher', name: 'Demon-Slasher', sub: 'ZETTEN ×1.35', window: 1.85, bonus: 1.35, col: 0xd8b34c, img: BCW + '3/34/Demon-Slasher_Katana.png/revision/latest/scale-to-width-down/1200?cb=20210330141541' }
  ];

  const SPELL_TYPES = [
    { name: 'Wind Lance', col: 0x34d399, hex: '#34d399' },
    { name: 'Flame Meteor', col: 0xf97316, hex: '#fb923c' },
    { name: 'Spatial Rupture', col: 0xa855f7, hex: '#c084fc' },
    { name: 'Gravity Singularity', col: 0xef4444, hex: '#ff4d52' },
    { name: 'Mercury Spear', col: 0x94a3b8, hex: '#cbd5e1' }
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
    title: 'Anti-Magic Training Ground',
    subtitle: '5-LEAF GRIMOIRE · 3D SPADE CATHEDRAL · REAL JP VOICE',
    backLabel: 'BACK TO ASTA',
    loadingLabel: 'OPENING 5-LEAF GRIMOIRE...',
    backdrop: [ART.zetten, ART.unite, ART.bgVisual],
    modes: [
      { id: 'deflect', label: 'Spell Deflect (Zetten)', icon: ART.astaThumb },
      { id: 'meteor', label: 'Black Meteorite 3D', icon: ART.liebeThumb }
    ],
    mount(ctx) {
      const { theater, viewport, threeKit } = ctx;

      viewport.innerHTML = `
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-billboards"></div>
        <div class="mg-layer-ui">
          <div class="mg-hud-top">
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>SCORE</small><strong data-a="score">0</strong></div>
              <div class="mg-stat-pill"><small>COMBO</small><strong data-a="combo">0×</strong></div>
              <div class="mg-stat-pill"><small>5-LEAF</small><strong data-a="union">0%</strong></div>
              <div class="mg-stat-pill"><small>WILL</small><strong data-a="lives">♣♣♣</strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-a="best">0</strong></div>
            </div>
          </div>

          <div class="mg-bc-lanes" data-a="lanes">
            <button class="mg-bc-lane-btn" type="button" data-lane="0">← [A] LEFT</button>
            <button class="mg-bc-lane-btn" type="button" data-lane="1">↑ [W] MID</button>
            <button class="mg-bc-lane-btn" type="button" data-lane="2">[D] RIGHT →</button>
            <button class="mg-bc-lane-btn mg-bc-lane-btn--unite" type="button" data-lane="unite">[U] UNITE!</button>
          </div>

          <div class="mg-bc-union-flash" data-a="uflash">
            <span>UNITE!! 悪魔同化</span>
          </div>

          <div class="mg-foot-hint" data-a="hint">A / W / D or Arrow keys (or click lanes) to deflect magic · U for Devil Union!</div>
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

      const scoreEl = q('score');
      const comboEl = q('combo');
      const unionEl = q('union');
      const livesEl = q('lives');
      const bestEl = q('best');
      const lanesBar = q('lanes');
      const uFlash = q('uflash');
      const hintEl = q('hint');
      const screenEl = q('screen');
      const panelEl = q('panel');
      const uniteBtn = lanesBar.querySelector('[data-lane="unite"]');

      // Add real Devil Union splash inside the overdrive flash overlay
      uFlash.prepend(hub.makeImg([ART.unite, ART.trueUnion, ART.blackAsta], 'Devil Union'));

      // Foreground real Studio Pierrot Asta character stance (swaps during Devil Union!)
      const heroRig = hub.makeImg([ART.astaFull, ART.astaThumb], 'Asta', 'mg-bc-hero-rig');
      uiLayer.appendChild(heroRig);

      // ── Three.js r160 3D Spade Kingdom Gothic Cathedral ────────────────────
      const THREE = threeKit && threeKit.THREE;
      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: true, toneMapping: true, exposure: 1.2 }) : null;
      let scene = null, camera = null, pillars = [], gateRing = null, floorSeal = null, embers = null, laneRails = null;

      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x0c0204, 0.025);
        camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 180);
        camera.position.set(0, 4.2, 11.5);
        camera.lookAt(0, 1.4, -14);

        scene.add(new THREE.HemisphereLight(0xffb4b6, 0x160306, 1.1));
        const redKey = new THREE.PointLight(0xff1e26, 6, 55);
        redKey.position.set(0, 9, -6);
        scene.add(redKey);
        const goldBack = new THREE.PointLight(0xd8b34c, 4.5, 65);
        goldBack.position.set(0, 6, -30);
        scene.add(goldBack);

        // Obsidian mirrored cathedral floor
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(46, 120),
          new THREE.MeshStandardMaterial({ color: 0x0b0406, roughness: 0.16, metalness: 0.85 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, 0, -26);
        scene.add(floor);

        // 3 perspective Anti-Magic lane guide rails
        laneRails = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const lx = (i - 1) * 3.8;
          const strip = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, 56),
            new THREE.MeshBasicMaterial({ color: 0x5c060a, transparent: true, opacity: 0.28 })
          );
          strip.rotation.x = -Math.PI / 2;
          strip.position.set(lx, 0.04, -18);
          laneRails.add(strip);

          // Glowing gold Zetten parry ring at z = 4.6
          const pad = new THREE.Mesh(
            new THREE.RingGeometry(0.92, 1.18, 28),
            new THREE.MeshBasicMaterial({ color: 0xd8b34c, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(lx, 0.08, 4.6);
          laneRails.add(pad);
        }
        scene.add(laneRails);

        // Spinning crimson 5-leaf seal under Asta
        floorSeal = new THREE.Mesh(
          new THREE.TorusGeometry(6.8, 0.07, 6, 40),
          new THREE.MeshBasicMaterial({ color: 0xff2a30, transparent: true, opacity: 0.52 })
        );
        floorSeal.rotation.x = Math.PI / 2;
        floorSeal.position.set(0, 0.06, 4.6);
        scene.add(floorSeal);

        // Towering gothic obsidian pillars lining the corridor
        const pGeo = new THREE.CylinderGeometry(0.68, 0.88, 16, 6);
        const pMat = new THREE.MeshStandardMaterial({ color: 0x1a0a0d, roughness: 0.55, metalness: 0.45 });
        const trimGeo = new THREE.TorusGeometry(0.95, 0.08, 6, 12);
        const trimMat = new THREE.MeshBasicMaterial({ color: 0xff2a30 });
        for (let i = 0; i < 12; i++) {
          const z = 4 - i * 6.8;
          [-8.8, 8.8].forEach((px) => {
            const g = new THREE.Group();
            const col = new THREE.Mesh(pGeo, pMat);
            col.position.y = 8;
            const ring = new THREE.Mesh(trimGeo, trimMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 4.5;
            g.add(col, ring);
            g.position.set(px, 0, z);
            scene.add(g);
            pillars.push(g);
          });
        }

        // Giant Devil Gate spinning magic circle at corridor horizon
        gateRing = new THREE.Group();
        const g1 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.16, 10, 48), new THREE.MeshBasicMaterial({ color: 0xff2a30, transparent: true, opacity: 0.72 }));
        const g2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.1, 8, 5), new THREE.MeshBasicMaterial({ color: 0xd8b34c, transparent: true, opacity: 0.78 }));
        gateRing.add(g1, g2);
        gateRing.position.set(0, 4.6, -42);
        scene.add(gateRing);

        // Rising crimson Anti-Magic embers
        const ec = 340;
        const ep = new Float32Array(ec * 3);
        for (let i = 0; i < ec; i++) {
          ep[i * 3] = (Math.random() - 0.5) * 32;
          ep[i * 3 + 1] = Math.random() * 14;
          ep[i * 3 + 2] = 10 - Math.random() * 62;
        }
        const eg = new THREE.BufferGeometry();
        eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
        embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xff3b3e, size: 0.22, transparent: true, opacity: 0.85 }));
        scene.add(embers);
      }

      // ── Game State ─────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'deflect';
      let swordIdx = 0;
      let running = false, destroyed = false, rafId = 0;
      let lastTs = performance.now(), elapsed = 0;

      let score = 0, combo = 0, maxCombo = 0, unionGauge = 0, unionTimer = 0, lives = 3;
      let playerLane = 1, shakeT = 0, slashFx = [];
      let spells = []; // { lane, z, spd, reflected, spec, mesh }
      let spawnCd = 0;

      // Mode 2: Black Meteorite 3D flight
      let flyerX = 0, flyerY = 2.6, homing = false;
      let obstacles = []; // { x, y, z, kind:'wall'|'core', mesh, el }
      const keysHeld = Object.create(null);

      function clearEntities() {
        spells.forEach((s) => s.mesh && scene && scene.remove(s.mesh));
        spells = [];
        obstacles.forEach((o) => {
          o.mesh && scene && scene.remove(o.mesh);
          o.el && o.el.remove();
        });
        obstacles = [];
        slashFx = [];
      }

      function syncHeroRig() {
        if (mode === 'deflect') {
          const pct = playerLane === 0 ? 28 : (playerLane === 2 ? 72 : 50);
          heroRig.style.left = `${pct}%`;
          heroRig.style.bottom = '18px';
          heroRig.src = unionTimer > 0 ? ART.blackAsta : ART.astaFull;
        } else {
          const sx = (flyerX / 7 * 0.4 + 0.5) * 100;
          const sy = Math.max(8, Math.min(72, (flyerY / 6.5) * 62));
          heroRig.style.left = `${sx}%`;
          heroRig.style.bottom = `${sy}%`;
          heroRig.src = unionTimer > 0 ? ART.blackAsta : ART.astaFull;
        }
      }

      function syncHud() {
        scoreEl.textContent = Math.round(score).toLocaleString();
        comboEl.textContent = `${combo}×`;
        unionEl.textContent = unionTimer > 0 ? `UNITE ${unionTimer.toFixed(1)}s` : `${Math.min(100, Math.round(unionGauge))}%`;
        livesEl.textContent = lives > 0 ? '♣'.repeat(lives) : '✕';
        bestEl.textContent = hub.getBest(BEST_KEY(mode), 0).toLocaleString();
        const ready = unionGauge >= 100 && unionTimer <= 0;
        uniteBtn.classList.toggle('is-ready', ready);
        uniteBtn.textContent = unionTimer > 0 ? `DEVIL UNION ${unionTimer.toFixed(0)}s` : (ready ? '★ [U] UNITE! ★' : `[U] UNITE ${Math.round(unionGauge)}%`);
        theater.classList.toggle('is-union-mode', unionTimer > 0);
      }

      function configureModeChrome() {
        lanesBar.hidden = mode !== 'deflect';
        if (laneRails) laneRails.visible = mode === 'deflect';
        ctx.setBackdrop(mode === 'deflect' ? [ART.zetten, ART.unite, ART.bgVisual] : [ART.meteor, ART.surf, ART.bgVisual]);
        hintEl.textContent = mode === 'deflect'
          ? 'Deflect: A / W / D or ← ↑ → (or click lanes) · Press U at 100% for DEVIL UNION overdrive!'
          : 'Steer: Mouse or WASD / Arrows · Hold SPACE or CLICK for Black Meteorite anti-magic lock-on dash!';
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
        p.style.cssText = 'margin:0;max-width:56ch;font-size:12.5px;line-height:1.5;color:#f3dfd9';
        p.textContent = endSummary
          ? `${endSummary.detail} · Personal Best: ${best.toLocaleString()}`
          : (mode === 'deflect'
            ? 'Choose your official Anti-Magic Sword! Deflect 3D spells hurling down the Spade Cathedral right as they hit the gold Zetten rings. Fill your 5-Leaf Grimoire to trigger UNITE!! with real JP battle voice!'
            : 'Blast through the rushing 3D Shadow Palace corridor! Dodge spinning crimson mana gates and hold SPACE / Click to smash dark devil cores with Black Meteorite!');
        panelEl.appendChild(p);

        if (mode === 'deflect') {
          const swGrid = document.createElement('div');
          swGrid.className = 'mg-bc-swords';
          SWORDS.forEach((sw, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'mg-bc-sword-btn' + (i === swordIdx ? ' is-active' : '');
            b.appendChild(hub.makeImg([sw.img, ART.astaThumb], sw.name));
            const st = document.createElement('strong');
            st.textContent = sw.name;
            const sm = document.createElement('small');
            sm.textContent = sw.sub;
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
            im.style.width = '106px'; im.style.height = '62px'; im.style.objectFit = 'cover';
            strip.appendChild(im);
          });
          panelEl.appendChild(strip);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-asta-btn';
        btn.textContent = endSummary ? 'SURPASS YOUR LIMITS AGAIN' : 'DRAW SWORD · START';
        btn.addEventListener('click', startGame);
        panelEl.appendChild(btn);
      }

      function activateDevilUnion() {
        if (!running || unionGauge < 100 || unionTimer > 0) return;
        unionGauge = 0;
        unionTimer = 7.5;
        shakeT = 0.45;
        playSwordSfx('swordDraw');
        playAstaVoiceDry('asta-unite');
        uFlash.classList.add('is-on');
        setTimeout(() => uFlash.classList.remove('is-on'), 680);

        // Reflect EVERY active spell immediately in Devil Union shockwave!
        spells.forEach((s) => {
          if (!s.reflected) {
            s.reflected = true;
            s.spd = -48;
            if (s.mesh) s.mesh.material.color.setHex(0xff2a30);
            score += 220;
            combo++;
          }
        });
        maxCombo = Math.max(maxCombo, combo);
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
        const popX = W * (lane === 0 ? 0.28 : (lane === 2 ? 0.72 : 0.5));
        const popY = H * 0.68;

        slashFx.push({ x: popX, y: popY, ang: lane === 0 ? -0.55 : (lane === 2 ? 0.55 : 0), t: 0, col: unionTimer > 0 ? '#ffd46a' : '#ff2a30' });

        let best = null, bestDiff = Infinity;
        for (const s of spells) {
          if (s.reflected || s.lane !== lane) continue;
          const d = Math.abs(s.z - 4.6);
          if (d < bestDiff) { bestDiff = d; best = s; }
        }

        if (best && bestDiff <= hitWin) {
          best.reflected = true;
          best.spd = -52;
          if (best.mesh) {
            best.mesh.material.color.setHex(0x111111);
            best.mesh.material.emissive.setHex(0xff1e26);
            best.mesh.scale.setScalar(1.35);
          }
          combo++;
          maxCombo = Math.max(maxCombo, combo);
          const zetten = bestDiff < 0.85;
          const mult = (unionTimer > 0 ? 2.0 : 1.0) * sw.bonus * (1 + Math.min(1.5, combo * 0.06));
          const gain = Math.round((zetten ? 180 : 110) * mult);
          score += gain;
          const gaugeAdd = sw.id === 'destroyer' ? 16 : (zetten ? 14 : 9);
          if (unionTimer <= 0) unionGauge = Math.min(100, unionGauge + gaugeAdd);
          shakeT = zetten ? 0.14 : 0.06;
          hub.playTone(zetten ? 180 : 280, 0.13, 'sawtooth', 0.11, zetten ? 620 : 140);
          hub.spawnPop(uiLayer, popX, popY - 26, zetten ? `絶天 ZETTEN! +${gain}` : `DEFLECT +${gain}`, zetten ? '#ffe28c' : '#ff6266', zetten ? 23 : 18);
          syncHud();
        } else {
          hub.playTone(170, 0.07, 'triangle', 0.05, 90);
        }
      }

      lanesBar.querySelectorAll('[data-lane]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          const v = btn.getAttribute('data-lane');
          if (v === 'unite') activateDevilUnion();
          else swingLane(Number(v));
        });
      });

      function spawnSpell() {
        const lane = Math.floor(Math.random() * 3);
        const spec = SPELL_TYPES[Math.floor(Math.random() * SPELL_TYPES.length)];
        const spd = Math.min(34, 15.5 + score / 1400);
        let mesh = null;
        if (THREE && scene) {
          const g = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.85, 1),
            new THREE.MeshStandardMaterial({
              color: spec.col, emissive: spec.col, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.4
            })
          );
          g.position.set((lane - 1) * 3.8, 1.3, -40);
          scene.add(g);
          mesh = g;
        }
        spells.push({ lane, z: -40, spd, reflected: false, spec, mesh });
      }

      function spawnObstacle() {
        const isCore = Math.random() < 0.62;
        const x = (Math.random() - 0.5) * 12.5;
        const y = 1.1 + Math.random() * 4.5;
        let mesh = null;
        if (THREE && scene) {
          if (isCore) {
            mesh = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.92, 0),
              new THREE.MeshStandardMaterial({ color: 0xff2a30, emissive: 0xd8b34c, emissiveIntensity: 1.0, roughness: 0.15 })
            );
          } else {
            mesh = new THREE.Mesh(
              new THREE.BoxGeometry(3.4, 1.4, 0.7),
              new THREE.MeshStandardMaterial({ color: 0x3b0764, emissive: 0x9333ea, emissiveIntensity: 0.75, roughness: 0.25 })
            );
          }
          mesh.position.set(x, y, -46);
          scene.add(mesh);
        }
        obstacles.push({ x, y, z: -46, kind: isCore ? 'core' : 'wall', mesh });
      }

      function startGame() {
        clearEntities();
        score = 0; combo = 0; maxCombo = 0;
        unionGauge = 0; unionTimer = 0; lives = 3;
        playerLane = 1; flyerX = 0; flyerY = 2.6; homing = false;
        spawnCd = 0.45;
        running = true;
        screenEl.hidden = true;
        configureModeChrome();
        syncHeroRig();
        syncHud();
        playSwordSfx('swordDraw');
      }

      function gameOver() {
        running = false;
        unionTimer = 0;
        const nb = hub.setBest(BEST_KEY(mode), score);
        syncHud();
        renderStartPanel({
          banner: score > 0 && Math.round(score) >= nb ? '♣ NEW RECORD' : 'NEVER GIVE UP!',
          detail: `Max Combo: ${maxCombo}× · "My magic is never giving up!"`
        });
      }

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        const k = e.key.toLowerCase();
        keysHeld[k] = true;
        if (!running || e.repeat) return;
        if (mode === 'deflect') {
          if (k === 'a' || k === 'arrowleft') { e.preventDefault(); swingLane(0); }
          else if (k === 'w' || k === 'arrowup' || k === 's' || k === ' ') { e.preventDefault(); swingLane(1); }
          else if (k === 'd' || k === 'arrowright') { e.preventDefault(); swingLane(2); }
          else if (k === 'u') { e.preventDefault(); activateDevilUnion(); }
        } else if (k === ' ') {
          e.preventDefault(); homing = true;
        } else if (k === 'u') {
          activateDevilUnion();
        }
      };
      const onKeyUp = (e) => {
        const k = e.key.toLowerCase();
        keysHeld[k] = false;
        if (k === ' ') homing = false;
      };
      const onPointerDown = (e) => {
        if (!running || e.target.closest('button, .mg-screen')) return;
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
        flyerX = Math.max(-6.2, Math.min(6.2, ((e.clientX - r.left) / r.width - 0.5) * 14));
        flyerY = Math.max(0.8, Math.min(5.6, (1 - (e.clientY - r.top) / r.height) * 6.4));
      };
      const onPointerUp = () => { homing = false; };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      viewport.addEventListener('pointerdown', onPointerDown);
      viewport.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('resize', resize);

      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        shakeT = Math.max(0, shakeT - dt);

        if (THREE && scene && renderer && camera) {
          const scrollSpd = mode === 'meteor' ? (homing ? 44 : 26) : (unionTimer > 0 ? 16 : 6);
          pillars.forEach((p) => {
            p.position.z += scrollSpd * dt;
            if (p.position.z > 12) p.position.z -= 12 * 6.8;
          });
          if (gateRing) {
            gateRing.children[0].rotation.z = elapsed * 0.8;
            gateRing.children[1].rotation.z = -elapsed * 1.4;
          }
          if (floorSeal) floorSeal.rotation.z = elapsed * (unionTimer > 0 ? 3.2 : 0.7);
          if (embers) embers.rotation.z = Math.sin(elapsed * 0.4) * 0.12;
          const sx = shakeT > 0 ? (Math.random() - 0.5) * 0.5 : 0;
          const sy = shakeT > 0 ? (Math.random() - 0.5) * 0.4 : 0;
          camera.position.set(sx, 4.2 + sy, 11.5);
          camera.lookAt(0, 1.4, -14);
        }

        fx.clearRect(0, 0, W, H);

        if (running) {
          if (unionTimer > 0) {
            unionTimer = Math.max(0, unionTimer - dt);
            if (unionTimer === 0) syncHeroRig();
            syncHud();
          }

          if (mode === 'deflect') {
            spawnCd -= dt;
            if (spawnCd <= 0) {
              spawnSpell();
              spawnCd = Math.max(0.32, 0.92 - score / 7500);
            }
            for (let i = spells.length - 1; i >= 0; i--) {
              const s = spells[i];
              s.z += s.spd * dt;
              if (s.mesh) {
                s.mesh.position.z = s.z;
                s.mesh.rotation.x += 4.5 * dt;
                s.mesh.rotation.y += 3.5 * dt;
              }
              if (s.reflected && s.z < -42) {
                if (s.mesh && scene) scene.remove(s.mesh);
                spells.splice(i, 1);
                continue;
              }
              if (!s.reflected && s.z > 8.2) {
                if (s.mesh && scene) scene.remove(s.mesh);
                spells.splice(i, 1);
                if (unionTimer > 0) {
                  // Devil Union auto-negates stray spells!
                  score += 60;
                } else {
                  combo = 0; lives--;
                  shakeT = 0.28;
                  hub.playTone(95, 0.28, 'sawtooth', 0.14, 42);
                  hub.spawnPop(uiLayer, W * 0.5, H * 0.55, 'BREACHED! −1 ♣', '#ff4d52', 24);
                  if (lives <= 0) { gameOver(); break; }
                }
                syncHud();
              }
            }
          } else {
            // Black Meteorite 3D flight
            if (keysHeld['a'] || keysHeld['arrowleft']) flyerX = Math.max(-6.2, flyerX - 11 * dt);
            if (keysHeld['d'] || keysHeld['arrowright']) flyerX = Math.min(6.2, flyerX + 11 * dt);
            if (keysHeld['w'] || keysHeld['arrowup']) flyerY = Math.min(5.6, flyerY + 8 * dt);
            if (keysHeld['s'] || keysHeld['arrowdown']) flyerY = Math.max(0.8, flyerY - 8 * dt);
            // Homing assist pulls toward nearest devil core when holding SPACE / Click!
            if (homing) {
              const near = obstacles.find((o) => o.kind === 'core' && o.z > -28 && o.z < 5);
              if (near) {
                flyerX += (near.x - flyerX) * Math.min(1, 6.5 * dt);
                flyerY += (near.y - flyerY) * Math.min(1, 6.5 * dt);
              }
            }
            syncHeroRig();
            score += dt * (homing ? 42 : 18);
            spawnCd -= dt;
            if (spawnCd <= 0) {
              spawnObstacle();
              spawnCd = Math.max(0.28, 0.62 - score / 12000);
            }
            const spd = homing ? 44 : 26;
            for (let i = obstacles.length - 1; i >= 0; i--) {
              const o = obstacles[i];
              o.z += spd * dt;
              if (o.mesh) {
                o.mesh.position.z = o.z;
                if (o.kind === 'core') { o.mesh.rotation.y += 4 * dt; o.mesh.rotation.x += 2 * dt; }
              }
              if (o.z > 3.2 && o.z < 6.4) {
                const hit = o.kind === 'core'
                  ? Math.hypot(o.x - flyerX, o.y - flyerY) < (homing ? 2.4 : 1.7)
                  : (Math.abs(o.x - flyerX) < 2.1 && Math.abs(o.y - flyerY) < 1.15);
                if (hit) {
                  if (o.mesh && scene) scene.remove(o.mesh);
                  obstacles.splice(i, 1);
                  if (o.kind === 'core' || unionTimer > 0) {
                    combo++; maxCombo = Math.max(maxCombo, combo);
                    const gain = (o.kind === 'core' ? 160 : 90) + Math.min(150, combo * 10);
                    score += gain;
                    unionGauge = Math.min(100, unionGauge + 12);
                    hub.playTone(300, 0.12, 'sawtooth', 0.1, 680);
                    hub.spawnPop(uiLayer, W * 0.5, H * 0.45, `+${gain} SMASH!`, '#ffe28c', 21);
                    if (unionGauge >= 100 && unionTimer <= 0) activateDevilUnion();
                  } else {
                    combo = 0; lives--;
                    shakeT = 0.3;
                    hub.playTone(90, 0.25, 'sawtooth', 0.13, 40);
                    hub.spawnPop(uiLayer, W * 0.5, H * 0.5, 'MANA BARRIER! −1 ♣', '#ff4d52', 24);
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
            if (Math.random() < 0.3) scoreEl.textContent = Math.round(score).toLocaleString();
          }
        }

        // Draw manga X-slash arcs & Devil Union speedlines
        for (let i = slashFx.length - 1; i >= 0; i--) {
          const sf = slashFx[i];
          sf.t += dt * 4.8;
          const al = Math.max(0, 1 - sf.t);
          fx.save();
          fx.translate(sf.x, sf.y);
          fx.rotate(sf.ang);
          fx.strokeStyle = sf.col;
          fx.globalAlpha = al;
          fx.lineWidth = 12 * al;
          fx.beginPath(); fx.arc(0, 0, 74 + sf.t * 48, -Math.PI * 0.85, -Math.PI * 0.15); fx.stroke();
          fx.strokeStyle = '#ffffff';
          fx.lineWidth = 4 * al;
          fx.beginPath(); fx.arc(0, 0, 74 + sf.t * 48, -Math.PI * 0.8, -Math.PI * 0.2); fx.stroke();
          fx.restore();
          if (sf.t >= 1) slashFx.splice(i, 1);
        }

        if (unionTimer > 0 || (running && mode === 'meteor' && homing)) {
          fx.strokeStyle = unionTimer > 0 ? 'rgba(255, 42, 48, 0.34)' : 'rgba(255, 226, 140, 0.24)';
          fx.lineWidth = 2;
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + elapsed * 3;
            fx.beginPath();
            fx.moveTo(W / 2 + Math.cos(a) * W * 0.28, H / 2 + Math.sin(a) * H * 0.28);
            fx.lineTo(W / 2 + Math.cos(a) * W * 0.65, H / 2 + Math.sin(a) * H * 0.65);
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
          theater.classList.remove('is-union-mode');
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          viewport.removeEventListener('pointerdown', onPointerDown);
          viewport.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('resize', resize);
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
