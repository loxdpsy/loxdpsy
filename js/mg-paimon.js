/* ============================================================================
   js/mg-paimon.js — #genshin Paimon's 3D Full-Page Arcade (DESKTOP ONLY!)
   Real Three.js r160 Mondstadt Sky & Cider Lake 3D World + Official HoYoverse
   Artwork Sprites + 13 Real Official Paimon EN Voice-Overs (PR #56)
   Modes:
     1. balloons — Windblume Bullseye Balloons (3D Archery + Elemental Slimes)
     2. fishing  — Teyvat Fishing Tension (10 Real Official Fish Species!)
     3. lyre     — Ballads of Breeze (3D Windsong Lyre Rhythm, 3 Songs)
     4. kitchen  — Paimon's Sky Feast (Catch Official Teyvat Dishes & Primos!)
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const U = hub.giUrls;
  const WIKI = 'https://static.wikia.nocookie.net/gensin-impact/images/';
  const ART = {
    scenery: [
      WIKI + '2/26/Windblume%27s_Breath.png/revision/latest?cb=20230301040058',
      WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244',
      ...U('UI_Codex_Scenery_MDxifengdajiaotang')
    ],
    // PR #60: Mode-specific live-verified official HoYoverse scenery & web-event key visuals
    modeBg: {
      balloons: [
        WIKI + '2/26/Windblume%27s_Breath.png/revision/latest?cb=20230301040058',
        WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244'
      ],
      fishing: [
        WIKI + '1/1f/Cider_Lake.png/revision/latest/scale-to-width-down/1200?cb=20210118123352',
        WIKI + '4/4b/Starfell_Lake.png/revision/latest/scale-to-width-down/1200?cb=20220626162335'
      ],
      lyre: [
        WIKI + 'a/a6/Windrise.png/revision/latest/scale-to-width-down/1200?cb=20220628025621',
        WIKI + 'c/cd/Invitation_of_Windblume.png/revision/latest?cb=20210317063847'
      ],
      kitchen: [
        WIKI + '6/67/Slime_Paradise_Event.jpg/revision/latest?cb=20210422044255',
        WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244'
      ]
    },
    venti: U('UI_Gacha_AvatarImg_Venti'),
    bow: U('UI_EquipIcon_Bow_Fleurfair_Awaken'),
    harp: U('UI_EquipIcon_Bow_Dvalin_Awaken'),
    theCatch: U('UI_EquipIcon_Pole_Mori_Awaken'),
    primo: U('UI_ItemIcon_201'),
    mora: U('UI_ItemIcon_202'),
    fate: U('UI_ItemIcon_223'),
    // PR #59: Exact live-verified full uncropped 3D Archive slime renders (never flat bottom-cropped!)
    slimes: {
      wind:    [WIKI + 'e/e9/Enemy_Anemo_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606154935', ...U('UI_MonsterIcon_Slime_Wind_02')],
      water:   [WIKI + '7/73/Enemy_Hydro_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606154910', ...U('UI_MonsterIcon_Slime_Water_02')],
      fire:    [WIKI + '4/40/Enemy_Pyro_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606154900', ...U('UI_MonsterIcon_Slime_Fire_02')],
      ice:     [WIKI + '1/14/Enemy_Cryo_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606155108', ...U('UI_MonsterIcon_Slime_Ice_02')],
      elec:    [WIKI + 'a/a6/Enemy_Electro_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606154946', ...U('UI_MonsterIcon_Slime_Electric_02')],
      bigWind: [WIKI + '3/36/Enemy_Large_Anemo_Slime.png/revision/latest/scale-to-width-down/420', WIKI + 'e/e9/Enemy_Anemo_Slime.png/revision/latest/scale-to-width-down/400?cb=20260606154935', ...U('UI_MonsterIcon_Slime_Wind_03')]
    },
    // PR #59: Real plated official Genshin dish icons (replacing paper recipe scrolls!)
    foods: [
      { name: "Adeptus' Temptation", pts: 180, urls: U('UI_ItemIcon_108123') },
      { name: 'Primogem ×10', pts: 220, urls: U('UI_ItemIcon_201') },
      { name: 'Intertwined Fate', pts: 350, urls: U('UI_ItemIcon_223') },
      { name: 'Mora Pouch', pts: 90, urls: U('UI_ItemIcon_202') },
      { name: 'Sweet Madame', pts: 130, urls: [WIKI + '1/12/Item_Sweet_Madame.png/revision/latest?cb=20210415134415', ...U('UI_ItemIcon_108012')] },
      { name: 'Sticky Honey Roast', pts: 150, urls: [WIKI + '8/85/Item_Sticky_Honey_Roast.png/revision/latest?cb=20210416222832', ...U('UI_ItemIcon_108093')] },
      { name: 'Mondstadt Hash Brown', pts: 120, urls: [WIKI + 'e/e8/Item_Mondstadt_Hash_Brown.png/revision/latest?cb=20210416221824', ...U('UI_ItemIcon_108046')] }
    ],
    fish: [
      { id: 'medaka', name: 'Medaka', pts: 100, speed: 0.72, zone: 0.30, urls: U('UI_ItemIcon_131000') },
      { id: 'glaze', name: 'Glaze Medaka', pts: 130, speed: 0.85, zone: 0.28, urls: U('UI_ItemIcon_131001') },
      { id: 'sweet', name: 'Sweet-Flower Medaka', pts: 140, speed: 0.90, zone: 0.27, urls: U('UI_ItemIcon_131002') },
      { id: 'aizen', name: 'Aizen Medaka', pts: 150, speed: 0.95, zone: 0.26, urls: U('UI_ItemIcon_131003') },
      { id: 'dawn', name: 'Dawncatcher', pts: 210, speed: 1.08, zone: 0.23, urls: U('UI_ItemIcon_131004') },
      { id: 'crystal', name: 'Crystalfish', pts: 240, speed: 1.15, zone: 0.22, urls: U('UI_ItemIcon_131005') },
      { id: 'gkoi', name: 'Golden Koi', pts: 320, speed: 1.28, zone: 0.20, urls: U('UI_ItemIcon_131011') },
      { id: 'rkoi', name: 'Rusty Koi', pts: 310, speed: 1.26, zone: 0.20, urls: U('UI_ItemIcon_131012') },
      { id: 'raimei', name: 'Raimei Angelfish', pts: 450, speed: 1.46, zone: 0.17, urls: U('UI_ItemIcon_131017') },
      { id: 'puffer', name: 'Pufferfish', pts: 260, speed: 1.18, zone: 0.21, urls: U('UI_ItemIcon_131019') }
    ]
  };

  // C Major / Mondstadt Pentatonic Harp scale (7 lanes: A S D F J K L)
  const LYRE_KEYS = [
    { key: 'a', lbl: 'A', note: 'Do', freq: 261.63, col: '#fde68a' },
    { key: 's', lbl: 'S', note: 'Re', freq: 293.66, col: '#fed7aa' },
    { key: 'd', lbl: 'D', note: 'Mi', freq: 329.63, col: '#bbf7d0' },
    { key: 'f', lbl: 'F', note: 'Fa', freq: 349.23, col: '#99f6e4' },
    { key: 'j', lbl: 'J', note: 'Sol', freq: 392.00, col: '#bae6fd' },
    { key: 'k', lbl: 'K', note: 'La', freq: 440.00, col: '#ddd6fe' },
    { key: 'l', lbl: 'L', note: 'Ti', freq: 493.88, col: '#fbcfe8' }
  ];

  // 3 playable Windblume Lyre melodies (inspired by open-source Genshin Lyre charts)
  const SONGS = [
    {
      id: 'dawn', name: 'Dawn Over Mondstadt', bpm: 112,
      seq: [2,4,5,4, 2,0,1,2, 4,5,6,5, 4,2,1,-1, 0,2,4,5, 4,2,3,2, 1,2,4,2, 0,-1,2,4, 5,6,5,4, 2,3,4,-1, 6,5,4,2, 1,0,2,4, 2,1,0,-1, 4,2,5,4, 2,1,0,2, 4,-1]
    },
    {
      id: 'cider', name: 'Cider Lake Waltz', bpm: 126,
      seq: [0,2,4, 5,4,2, 1,3,5, 4,2,0, 2,4,6, 5,4,3, 2,1,0, 2,4,-1, 4,5,6, 5,3,1, 2,4,5, 4,2,0, 3,4,5, 6,5,4, 2,1,2, 0,-1,-1]
    },
    {
      id: 'gale', name: "Stormterror's Gale", bpm: 146,
      seq: [5,4,2,5, 4,2,1,2, 4,5,6,5, 4,3,2,0, 5,6,4,5, 2,4,1,2, 0,2,4,6, 5,4,2,4, 6,5,4,2, 3,2,1,0, 2,4,5,6, 5,4,5,6, 4,2,0,2, 4,5,6,-1]
    }
  ];

  const BEST_KEY = (m) => `loxdpsy_gi_mg_best_${m}`;

  function playGiUi(key, vol = 0.28, rate = 1.0) {
    if (!hub.isSfxOn()) return;
    if (window.GenshinSFX && typeof window.GenshinSFX.playReal === 'function') {
      try { window.GenshinSFX.playReal(key, vol, rate); return; } catch {}
    }
    hub.playTone(key === 'type' ? 760 : 580, 0.08, 'triangle', 0.045);
  }

  function speakPaimon(tag = 'random', bubbleEl, lineText) {
    let spoken = lineText || '';
    if (hub.isSfxOn() && typeof window.__giPlayPaimonVoice === 'function') {
      try {
        const clip = window.__giPlayPaimonVoice(tag, { showToast: false, inLoader: false });
        if (clip && clip.line) spoken = clip.line;
      } catch {}
    }
    if (bubbleEl && spoken) {
      bubbleEl.innerHTML = `<strong>PAIMON</strong>${spoken}`;
    }
  }

  hub.register('paimon', {
    page: 'genshin',
    theme: 'paimon',
    desktopOnly: true,
    useThree: false,
    title: "Paimon's Arcade",
    subtitle: 'OFFICIAL TEYVAT WEB-EVENT ARCHIVE · DESKTOP EDITION',
    backLabel: 'BACK TO GENSHIN',
    loadingLabel: 'ENTERING MONDSTADT...',
    backdrop: ART.scenery,
    modes: [
      { id: 'balloons', label: 'Windblume Balloons', icon: ART.slimes.wind },
      { id: 'fishing', label: 'Teyvat Fishing', icon: ART.fish[6].urls },
      { id: 'lyre', label: 'Ballads of Breeze', icon: ART.venti },
      { id: 'kitchen', label: 'Slime Paradise Feast', icon: ART.foods[0].urls }
    ],
    mount(ctx) {
      const { viewport, threeKit } = ctx;
      const paimonSrc = hub.getPaimonSrc();

      viewport.innerHTML = `
        <div class="mg-art-stage" data-p="stage">
          <div class="mg-art-stage__vignette"></div>
        </div>
        <canvas class="mg-layer-3d" hidden></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-billboards"></div>
        <div class="mg-layer-ui">
          <div class="mg-hud-top">
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>SCORE</small><strong data-p="score">0</strong></div>
              <div class="mg-stat-pill mg-lv-pill"><small>STAGE</small><strong data-p="lv">LV 1</strong></div>
              <div class="mg-stat-pill"><small>COMBO</small><strong data-p="combo">0×</strong></div>
              <div class="mg-stat-pill"><small>TIME</small><strong data-p="time">45.0s</strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-p="best">0</strong></div>
            </div>
          </div>
          <div class="mg-lv-banner" data-p="lv-banner" aria-live="polite"></div>

          <div class="mg-fish-ui" data-p="fish-ui" hidden>
            <div class="mg-stat-pill" style="padding:5px 14px"><small>HOOKED</small><strong data-p="fish-name" style="font-size:13px">Casting line...</strong></div>
            <div class="mg-fish-bar">
              <div class="mg-fish-zone" data-p="fish-zone"></div>
              <div class="mg-fish-needle" data-p="fish-needle"></div>
            </div>
            <div class="mg-fish-prog"><i data-p="fish-prog"></i></div>
          </div>

          <div class="mg-lyre-keys" data-p="lyre-keys" hidden></div>
          <div class="mg-fish-tray" data-p="fish-tray"></div>

          <div class="mg-paimon-buddy">
            <img class="mg-paimon-buddy__img" data-p="paimon-ava" src="${paimonSrc}" alt="Paimon" title="Click Paimon for official voice-over!" />
            <div class="mg-paimon-buddy__bubble" data-p="bubble"><strong>PAIMON</strong>Ooh! Welcome to Mondstadt! Pick any game and Paimon will cheer you on!</div>
          </div>

          <div class="mg-foot-hint" data-p="hint">Aim with mouse &amp; Left-Click to fire Anemo arrows!</div>
        </div>

        <div class="mg-screen" data-p="screen">
          <div class="mg-panel" data-p="panel"></div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const bbLayer = viewport.querySelector('.mg-layer-billboards');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-p="${k}"]`);

      const scoreEl = q('score');
      const comboEl = q('combo');
      const timeEl = q('time');
      const bestEl = q('best');
      const bubbleEl = q('bubble');
      const hintEl = q('hint');
      const screenEl = q('screen');
      const panelEl = q('panel');
      const fishUi = q('fish-ui');
      const fishNameEl = q('fish-name');
      const fishZoneEl = q('fish-zone');
      const fishNeedleEl = q('fish-needle');
      const fishProgEl = q('fish-prog');
      const fishTray = q('fish-tray');
      const lyreKeysEl = q('lyre-keys');

      // Official Windblume Ode bow overlay for archery mode
      const bowImg = hub.makeImg(ART.bow, 'Windblume Ode', 'mg-paimon-bow');
      bowImg.hidden = true;
      uiLayer.appendChild(bowImg);

      // Official Venti backdrop silhouette for Ballads of Breeze
      const ventiStage = hub.makeImg(ART.venti, 'Venti', 'mg-sprite');
      Object.assign(ventiStage.style, {
        left: '50%', top: '44%', width: '440px', height: '440px',
        transform: 'translate(-50%,-50%)', opacity: '0.26',
        filter: 'drop-shadow(0 0 36px rgba(103,232,249,.45))'
      });
      ventiStage.hidden = true;
      bbLayer.appendChild(ventiStage);

      q('paimon-ava').addEventListener('click', () => {
        speakPaimon('random', bubbleEl, "Hey! Paimon's cheering as loud as Paimon can! Tee-hee!");
      });

      // Build Windsong Lyre keybed buttons
      const lyreBtns = LYRE_KEYS.map((lk, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mg-lyre-key';
        b.innerHTML = `<strong>${lk.lbl}</strong><small>${lk.note}</small>`;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          hitLyreLane(idx);
        });
        lyreKeysEl.appendChild(b);
        return b;
      });

      // ── Three.js r160 3D Mondstadt Sky & Cider Lake World ──────────────────
      let THREE = threeKit && threeKit.THREE;
      let renderer = null, scene = null, camera = null;
      let lakeMesh = null, compassA = null, compassB = null, clouds = [], islands = [], petals = null;
      let floatMesh = null, lyreHighwayGroup = null;
      let arrowMeshes = [], noteMeshes = [], balloonMeshes = [];

      if (THREE) {
        renderer = hub.createRenderer(THREE, c3d, { alpha: true, toneMapping: true, exposure: 1.22, maxDpr: 1.3 });
      }
      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x163156, 0.015);
        camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 220);
        camera.position.set(0, 4.4, 15.5);
        camera.lookAt(0, 2.8, -6);

        const hemi = new THREE.HemisphereLight(0xdff4ff, 0x1c3558, 1.35);
        scene.add(hemi);
        const sun = new THREE.DirectionalLight(0xfff1cc, 2.0);
        sun.position.set(14, 24, 12);
        scene.add(sun);
        const rim = new THREE.PointLight(0x67e8f9, 1.4, 48);
        rim.position.set(-10, 6, -4);
        scene.add(rim);

        // Glowing Cider Lake / Celestia sea plane
        const lakeGeo = new THREE.PlaneGeometry(180, 180, 48, 48);
        lakeGeo.rotateX(-Math.PI / 2);
        const lakeMat = new THREE.MeshStandardMaterial({
          color: 0x185784,
          emissive: 0x0b2542,
          roughness: 0.16,
          metalness: 0.62,
          transparent: true,
          opacity: 0.88
        });
        lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
        lakeMesh.position.y = -2.2;
        scene.add(lakeMesh);

        // Giant rotating golden Celestia star-compass rings in the sky
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xf6df9e, transparent: true, opacity: 0.34, wireframe: true });
        compassA = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.08, 8, 64), ringMat);
        compassA.position.set(0, 8.5, -26);
        scene.add(compassA);
        compassB = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.36 }));
        compassB.position.set(0, 8.5, -26);
        scene.add(compassB);

        // Floating Mondstadt sky islands with glowing emerald grass tops & crystal spires
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x4b5c78, roughness: 0.85, flatShading: true });
        const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b8c6e, roughness: 0.72, flatShading: true });
        const crysMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.4 });
        const isleSpecs = [
          [-18, 2.5, -24, 2.2], [19, 3.8, -28, 2.6], [-12, 8.2, -38, 1.7], [13, 9.0, -40, 1.9], [0, 0.6, -42, 3.2]
        ];
        isleSpecs.forEach(([ix, iy, iz, sc]) => {
          const g = new THREE.Group();
          const cone = new THREE.Mesh(new THREE.ConeGeometry(2.8 * sc, 3.6 * sc, 7), rockMat);
          cone.rotation.x = Math.PI;
          cone.position.y = -1.8 * sc;
          g.add(cone);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.9 * sc, 2.5 * sc, 0.55 * sc, 7), grassMat);
          g.add(cap);
          const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.65 * sc, 0), crysMat);
          spire.position.y = 1.6 * sc;
          spire.scale.set(0.6, 1.8, 0.6);
          g.add(spire);
          g.position.set(ix, iy, iz);
          g.userData = { baseY: iy, phase: Math.random() * Math.PI * 2, spire };
          scene.add(g);
          islands.push(g);
        });

        // Soft 3D cloud puffs
        const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfff8eb, transparent: true, opacity: 0.42 });
        for (let i = 0; i < 14; i++) {
          const cg = new THREE.Group();
          for (let j = 0; j < 3; j++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(1.6 + Math.random() * 1.4, 10, 8), cloudMat);
            puff.position.set((j - 1) * 1.9, Math.random() * 0.6, Math.random() * 0.8);
            puff.scale.set(1.5, 0.55, 0.9);
            cg.add(puff);
          }
          cg.position.set((Math.random() - 0.5) * 80, 6 + Math.random() * 14, -18 - Math.random() * 48);
          cg.userData = { spd: 0.35 + Math.random() * 0.55 };
          scene.add(cg);
          clouds.push(cg);
        }

        // Drifting golden dandelion petals / Anemo motes
        const pCount = 260;
        const pPos = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
          pPos[i * 3] = (Math.random() - 0.5) * 52;
          pPos[i * 3 + 1] = Math.random() * 20 - 1;
          pPos[i * 3 + 2] = (Math.random() - 0.5) * 46 - 8;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        petals = new THREE.Points(pGeo, new THREE.PointsMaterial({
          color: 0xffeeb0, size: 0.24, transparent: true, opacity: 0.78
        }));
        scene.add(petals);

        // Fishing bobber 3D mesh
        floatMesh = new THREE.Group();
        const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff5a5f, roughness: 0.25 }));
        const bobRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 32), new THREE.MeshBasicMaterial({ color: 0x93f5ff, transparent: true, opacity: 0.75 }));
        bobRing.rotation.x = Math.PI / 2;
        floatMesh.add(bobTop, bobRing);
        floatMesh.position.set(0, -1.9, -2);
        floatMesh.visible = false;
        scene.add(floatMesh);

        // Windsong Lyre 3D luminous highway
        lyreHighwayGroup = new THREE.Group();
        const deck = new THREE.Mesh(
          new THREE.PlaneGeometry(14.5, 42),
          new THREE.MeshStandardMaterial({ color: 0x0f2447, emissive: 0x0a1c3b, transparent: true, opacity: 0.72, roughness: 0.2 })
        );
        deck.rotation.x = -Math.PI / 2;
        deck.position.set(0, 0.1, -12);
        lyreHighwayGroup.add(deck);
        for (let i = 0; i < 7; i++) {
          const lx = (i - 3) * 1.92;
          const line = new THREE.Mesh(
            new THREE.PlaneGeometry(0.06, 40),
            new THREE.MeshBasicMaterial({ color: 0xf6df9e, transparent: true, opacity: 0.35 })
          );
          line.rotation.x = -Math.PI / 2;
          line.position.set(lx, 0.13, -12);
          lyreHighwayGroup.add(line);
          const pad = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.74, 24),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(LYRE_KEYS[i].col), side: THREE.DoubleSide })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(lx, 0.15, 6.2);
          lyreHighwayGroup.add(pad);
        }
        const hitBar = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 0.16), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
        hitBar.rotation.x = -Math.PI / 2;
        hitBar.position.set(0, 0.16, 6.2);
        lyreHighwayGroup.add(hitBar);
        lyreHighwayGroup.visible = false;
        scene.add(lyreHighwayGroup);
      }

      // ── Game State ─────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'balloons';
      let running = false;
      let destroyed = false;
      let rafId = 0;
      let lastTs = performance.now();
      let elapsed = 0;

      let score = 0, combo = 0, maxCombo = 0, timeLeft = 45;
      let mouseX = 640, mouseY = 360, pointerDown = false;
      let bowRecoil = 0;

      // Mode 1: Windblume Balloons + Elemental Slimes
      let targets = []; // { id, x, y, z, vx, vy, r, kind, pts, el, mesh, born }
      let arrows = [];  // { sx, sy, tx, ty, t, dur, hit }
      let spawnCd = 0;

      // Mode 2: Teyvat Fishing
      let fishState = 'idle'; // 'wait' | 'hooked'
      let curFish = null;
      let fishNeedle = 0.35, fishVel = 0, fishZonePos = 0.5, fishZoneTgt = 0.6, fishZoneW = 0.28, fishProg = 0;
      let fishSprite = null, fishWaitT = 0, caughtCount = 0;

      // Mode 3: Ballads of Breeze (Lyre)
      let songIdx = 0;
      let lyreNotes = []; // { lane, z, hit, mesh, el }
      let lyreTime = 0, lyreSpawnIdx = 0, lyreBeatDur = 0.5;

      // Mode 4: Sky Feast (Paimon catcher) + PR #58 [E] Anemo Gust / [Q] Windblume Vortex skills
      let paimonX = 0, paimonEl = null, feastItems = [], feastCd = 0;
      let skillCdE = 0, vortexGauge = 0, skillFlash = 0;
      const keysHeld = Object.create(null);

      const pSkillDock = document.createElement('div');
      pSkillDock.className = 'mg-skill-dock';
      pSkillDock.innerHTML = `
        <button class="mg-skill-btn is-ready" type="button" data-ps="e" style="--sk-col:#5eead4">
          <strong>[E]</strong><small data-pl="e">ANEMO GUST</small>
        </button>
        <button class="mg-skill-btn mg-skill-btn--ult" type="button" data-ps="q" style="--sk-col:#f4d03f" disabled>
          <strong>[Q]</strong><small data-pl="q">VORTEX 0%</small>
        </button>
      `;
      uiLayer.appendChild(pSkillDock);
      const pBtnE = pSkillDock.querySelector('[data-ps="e"]');
      const pLblE = pSkillDock.querySelector('[data-pl="e"]');
      const pBtnQ = pSkillDock.querySelector('[data-ps="q"]');
      const pLblQ = pSkillDock.querySelector('[data-pl="q"]');

      function castAnemoGust() {
        if (!running || skillCdE > 0 || (mode !== 'balloons' && mode !== 'kitchen')) return;
        skillCdE = 4.5;
        skillFlash = 0.55;
        playGiUi('type', 0.34, 1.18);
        let hits = 0, gained = 0;
        if (mode === 'balloons') {
          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            if (t.kind === 'fire') continue;
            if (Math.hypot(t.sx - mouseX, t.sy - mouseY) < Math.max(W, H) * 0.30 || hits < 2) {
              targets.splice(i, 1);
              if (t.el) t.el.remove();
              if (t.mesh && scene) scene.remove(t.mesh);
              combo++; maxCombo = Math.max(maxCombo, combo);
              const pts = Math.round(t.pts * 1.25);
              score += pts; gained += pts; hits++;
              vortexGauge = Math.min(100, vortexGauge + 16);
              hub.spawnPop(uiLayer, t.sx, t.sy, `+${pts}`, '#5eead4', 18);
            }
          }
        } else if (mode === 'kitchen') {
          for (let i = feastItems.length - 1; i >= 0; i--) {
            const f = feastItems[i];
            if (f.hazard) continue;
            feastItems.splice(i, 1);
            if (f.el) f.el.remove();
            combo++; maxCombo = Math.max(maxCombo, combo);
            const pts = Math.round(((f.spec && f.spec.pts) || 120) * 1.25);
            score += pts; gained += pts; hits++;
            vortexGauge = Math.min(100, vortexGauge + 14);
          }
        }
        emitPopSparks(W * 0.5, H * 0.48, '#5eead4', 20);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.36, hits > 0 ? `ANEMO GUST · +${gained}` : 'ANEMO GUST', '#5eead4', 22);
        speakPaimon('fish-almost', bubbleEl, "Yeah! You've nearly got 'em!");
        syncHud();
      }

      function castWindblumeVortex() {
        if (!running || vortexGauge < 100 || (mode !== 'balloons' && mode !== 'kitchen')) return;
        vortexGauge = 0;
        skillFlash = 1.0;
        playGiUi('open', 0.38, 1.08);
        let gained = 0;
        if (mode === 'balloons') {
          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            if (t.el) t.el.remove();
            if (t.mesh && scene) scene.remove(t.mesh);
            targets.splice(i, 1);
            if (t.kind !== 'fire') {
              combo++; maxCombo = Math.max(maxCombo, combo);
              const pts = Math.round(t.pts * 1.8);
              score += pts; gained += pts;
              emitPopSparks(t.sx, t.sy, '#fde68a', 8);
            }
          }
        } else if (mode === 'kitchen') {
          for (let i = feastItems.length - 1; i >= 0; i--) {
            const f = feastItems[i];
            if (f.el) f.el.remove();
            feastItems.splice(i, 1);
            if (!f.hazard) {
              combo++; maxCombo = Math.max(maxCombo, combo);
              const pts = Math.round(((f.spec && f.spec.pts) || 120) * 1.8);
              score += pts; gained += pts;
            }
          }
        }
        emitPopSparks(W * 0.5, H * 0.42, '#fde68a', 26);
        hub.spawnPop(uiLayer, W * 0.5, H * 0.38, `WINDBLUME VORTEX · +${gained}`, '#fde68a', 28);
        speakPaimon('fish-rare', bubbleEl, 'Yay! Time to celebrate!');
        syncHud();
      }

      // PR #59: Lightweight particle burst pool + charged bow / Paimon Sky Dash state
      const popSparks = [];
      let bowCharge = 0, pDashCd = 0, pDashT = 0;
      function emitPopSparks(x, y, col, n = 10) {
        for (let i = 0; i < n; i++) {
          if (popSparks.length > 90) popSparks.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 70 + Math.random() * 190;
          popSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35, col, sz: 3 + Math.random() * 4, life: 1 });
        }
      }
      function castSkyDash() {
        if (!running || mode !== 'kitchen' || pDashCd > 0) return;
        pDashCd = 1.25;
        pDashT = 0.24;
        const dir = (keysHeld['d'] || keysHeld['arrowright']) ? 1 : ((keysHeld['a'] || keysHeld['arrowleft']) ? -1 : ((mouseX / W) >= 0.5 ? 1 : -1));
        paimonX = Math.max(-9.5, Math.min(9.5, paimonX + dir * 4.4));
        const pxS = (paimonX / 10 * 0.44 + 0.5) * W;
        emitPopSparks(pxS, H * 0.78, '#fde68a', 14);
        playGiUi('task', 0.28, 1.32);
        hub.spawnPop(uiLayer, pxS, H * 0.72, 'SKY DASH!', '#fef08a', 14);
      }
      pBtnE.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castAnemoGust(); });
      pBtnQ.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castWindblumeVortex(); });

      function clearSprites() {
        targets.forEach((t) => {
          if (t.el) t.el.remove();
          if (t.mesh && scene) scene.remove(t.mesh);
        });
        targets = [];
        balloonMeshes = [];
        arrowMeshes.forEach((m) => scene && scene.remove(m));
        arrowMeshes = [];
        arrows = [];
        if (fishSprite) { fishSprite.remove(); fishSprite = null; }
        lyreNotes.forEach((n) => {
          if (n.mesh && scene) scene.remove(n.mesh);
        });
        lyreNotes = [];
        noteMeshes = [];
        feastItems.forEach((f) => f.el && f.el.remove());
        feastItems = [];
        if (paimonEl) { paimonEl.remove(); paimonEl = null; }
      }

      function syncHud() {
        scoreEl.textContent = Math.round(score).toLocaleString();
        comboEl.textContent = `${combo}×`;
        timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        bestEl.textContent = hub.getBest(BEST_KEY(mode), 0).toLocaleString();
        const showSk = running && (mode === 'balloons' || mode === 'kitchen');
        pSkillDock.hidden = !showSk;
        if (showSk) {
          const eOk = skillCdE <= 0;
          const qOk = vortexGauge >= 100;
          pBtnE.disabled = !eOk; pBtnE.classList.toggle('is-ready', eOk);
          pLblE.textContent = eOk ? 'ANEMO GUST' : `CD ${skillCdE.toFixed(1)}s`;
          pBtnQ.disabled = !qOk; pBtnQ.classList.toggle('is-ready', qOk);
          pLblQ.textContent = qOk ? 'VORTEX READY' : `VORTEX ${Math.round(vortexGauge)}%`;
        }
      }

      function resize() {
        const rect = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(rect.width));
        H = Math.max(240, Math.round(rect.height));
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

      const stageEl = q('stage');
      const lvEl = q('lv');
      const lvBanner = q('lv-banner');
      let curLevel = 1, lvBannerT = null, roundDur = 45;
      let activeStageMode = '';
      function setStageArt(m) {
        if (!stageEl || activeStageMode === m) return;
        activeStageMode = m;
        const urls = ART.modeBg[m] || ART.scenery;
        stageEl.querySelectorAll('.mg-art-stage__img').forEach((old) => old.remove());
        const img = hub.makeImg(urls, '');
        img.className = 'mg-art-stage__img';
        const show = () => img.classList.add('is-loaded');
        img.addEventListener('load', show, { once: true });
        if (img.complete && img.naturalWidth > 0) show();
        stageEl.insertBefore(img, stageEl.firstChild);
        if (ctx.setBackdrop) ctx.setBackdrop(urls);
      }
      function updateLevel(forceReset = false) {
        const elapsedRound = Math.max(0, roundDur - timeLeft);
        const nextLv = forceReset ? 1 : Math.min(5, 1 + Math.floor(elapsedRound / Math.max(8, roundDur / 5)));
        if (nextLv !== curLevel || forceReset) {
          const wentUp = !forceReset && nextLv > curLevel;
          curLevel = nextLv;
          if (lvEl) lvEl.textContent = `LV ${curLevel}`;
          if (wentUp && lvBanner) {
            const labels = ['', 'WARM-UP BREEZE', 'LEVEL 2 · STEADY WIND', 'LEVEL 3 · FESTIVAL RUSH', 'LEVEL 4 · GALE FORCE', 'LEVEL 5 · WINDBLUME FEVER'];
            lvBanner.textContent = labels[curLevel] || `LEVEL ${curLevel}`;
            lvBanner.classList.add('is-show');
            clearTimeout(lvBannerT);
            lvBannerT = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 1800);
            playGiUi('tab', 0.28, 1.0 + curLevel * 0.06);
          }
        }
        return curLevel;
      }

      // PR #60: Official HoYoverse 2.5D Artwork stage — ZERO laggy low-poly WebGL cones/clouds/spheres!
      const ambPetals = Array.from({ length: 22 }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        r: 2.2 + (i % 4) * 1.15,
        vx: 0.012 + (i % 5) * 0.005,
        vy: 0.014 + (i % 3) * 0.007,
        ph: i * 1.17,
        col: i % 3 === 0 ? 'rgba(254,240,138,.58)' : (i % 3 === 1 ? 'rgba(251,207,232,.52)' : 'rgba(186,230,253,.52)')
      }));
      function configureModeChrome() {
        setStageArt(mode);
        bowImg.hidden = mode !== 'balloons';
        fishUi.hidden = mode !== 'fishing' || !running;
        fishTray.hidden = mode !== 'fishing';
        lyreKeysEl.hidden = mode !== 'lyre';
        ventiStage.hidden = mode !== 'lyre';
        if (floatMesh) floatMesh.visible = mode === 'fishing';
        if (lyreHighwayGroup) lyreHighwayGroup.visible = mode === 'lyre';

        if (camera) {
          if (mode === 'balloons') { camera.position.set(0, 4.4, 15.5); camera.lookAt(0, 3.2, -10); }
          else if (mode === 'fishing') { camera.position.set(0, 2.8, 10.5); camera.lookAt(0, -1.6, -4); }
          else if (mode === 'lyre') { camera.position.set(0, 7.6, 13.8); camera.lookAt(0, 0.4, -4); }
          else { camera.position.set(0, 4.6, 16); camera.lookAt(0, 3.5, -10); }
        }

        const hints = {
          balloons: 'Move mouse to aim · Tap to shoot · Hold 0.4s for Golden Charged AoE Shot · [E] Anemo Gust · [Q] Windblume Vortex!',
          fishing: 'Hold LEFT-CLICK or SPACE to raise tension inside the golden bar · Release to drop!',
          lyre: 'Press A · S · D · F · J · K · L (or click glowing notes) right as rings hit the cyan line!',
          kitchen: 'Move mouse or A / D to fly Paimon · [SHIFT] Sky Dash · [E] Anemo Gust · [Q] Windblume Vortex · Dodge Pyro Slimes!'
        };
        hintEl.textContent = hints[mode] || '';
      }

      function renderStartPanel(endSummary = null) {
        screenEl.hidden = false;
        fishUi.hidden = true;
        const best = hub.getBest(BEST_KEY(mode), 0);
        const titles = {
          balloons: ['Windblume Balloons · v1.4 / v3.5 Event', 'Inspired by Invitation of Windblume & Windblume’s Breath. Pop official Anemo, Hydro, Cryo & Electro Slimes + Primogems! Starts gentle at LV 1 and ramps to LV 5 Festival Fever. Dodge Pyro Slimes (−60 pts).'],
          fishing: ['Teyvat Fishing · Lunar Realm Event', 'Cider Lake & Starfell Lake archive challenge. Hold to keep the needle inside the golden zone and reel in 10 official Genshin Impact fish species! Starts easy at LV 1 and speeds up as you climb.'],
          lyre: ['Ballads of Breeze — Windsong Lyre', 'Iconic Windblume 3D rhythm highway with live Web Audio plucked harp strings across 3 songs!'],
          kitchen: ["Paimon's Sky Feast", 'Guide floating Paimon across the sunlit 3D Mondstadt sky to catch official dishes, Primogems & Intertwined Fates!']
        };
        const [t, desc] = titles[mode];
        panelEl.innerHTML = '';

        const heroRow = document.createElement('div');
        heroRow.className = 'mg-panel__hero';
        heroRow.appendChild(hub.makeImg(paimonSrc, 'Paimon'));
        if (mode === 'balloons') heroRow.appendChild(hub.makeImg(ART.bow, 'Windblume Ode'));
        else if (mode === 'fishing') heroRow.appendChild(hub.makeImg(ART.theCatch, 'The Catch'));
        else if (mode === 'lyre') heroRow.appendChild(hub.makeImg(ART.venti, 'Venti'));
        else heroRow.appendChild(hub.makeImg(ART.foods[0].urls, "Adeptus' Temptation"));
        panelEl.appendChild(heroRow);

        const h = document.createElement('h2');
        h.style.cssText = 'margin:0;font-size:clamp(1.5rem,2.6vw,2.1rem);color:#fff7e0';
        h.textContent = endSummary ? `${endSummary.banner} · ${Math.round(score).toLocaleString()} PTS` : t;
        panelEl.appendChild(h);

        const p = document.createElement('p');
        p.style.cssText = 'margin:0;max-width:54ch;font-size:13px;line-height:1.5;color:#e6dcc3';
        p.textContent = endSummary ? `${endSummary.detail} · Personal Best: ${best.toLocaleString()}` : desc;
        panelEl.appendChild(p);

        if (mode === 'fishing') {
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          ART.fish.slice(0, 7).forEach((f) => {
            const im = hub.makeImg(f.urls, f.name);
            im.title = `${f.name} (+${f.pts})`;
            strip.appendChild(im);
          });
          panelEl.appendChild(strip);
        } else if (mode === 'balloons') {
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          [ART.slimes.wind, ART.slimes.water, ART.slimes.ice, ART.slimes.elec, ART.slimes.bigWind, ART.primo].forEach((u) => {
            strip.appendChild(hub.makeImg(u, 'Target'));
          });
          panelEl.appendChild(strip);
        } else if (mode === 'kitchen') {
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          ART.foods.forEach((f) => strip.appendChild(hub.makeImg(f.urls, f.name)));
          panelEl.appendChild(strip);
        } else if (mode === 'lyre') {
          const picks = document.createElement('div');
          picks.className = 'mg-song-picks';
          SONGS.forEach((s, i) => {
            const sb = document.createElement('button');
            sb.type = 'button';
            sb.className = 'mg-song-btn' + (i === songIdx ? ' is-active' : '');
            sb.textContent = `${s.name} (${s.bpm} BPM)`;
            sb.addEventListener('click', () => {
              songIdx = i;
              picks.querySelectorAll('.mg-song-btn').forEach((x, xi) => x.classList.toggle('is-active', xi === i));
            });
            picks.appendChild(sb);
          });
          panelEl.appendChild(picks);
        }

        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center';
        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'mg-paimon-btn';
        startBtn.textContent = endSummary ? 'PLAY AGAIN' : 'START MINI-GAME';
        startBtn.addEventListener('click', startGame);
        row.appendChild(startBtn);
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

      // ── Spawn Helpers ──────────────────────────────────────────────────────
      function spawnArcheryTarget() {
        const roll = Math.random();
        let kind = 'wind', pts = 60, urls = ART.slimes.wind, basePx = 88, col = 0x5eead4;
        if (roll < 0.14) { kind = 'fire'; pts = -60; urls = ART.slimes.fire; basePx = 84; col = 0xf87171; }
        else if (roll < 0.25) { kind = 'primo'; pts = 180; urls = ART.primo; basePx = 74; col = 0xfde68a; }
        else if (roll < 0.40) { kind = 'bigWind'; pts = 140; urls = ART.slimes.bigWind; basePx = 104; col = 0x34d399; }
        else if (roll < 0.60) { kind = 'water'; pts = 80; urls = ART.slimes.water; basePx = 86; col = 0x38bdf8; }
        else if (roll < 0.80) { kind = 'ice'; pts = 95; urls = ART.slimes.ice; basePx = 86; col = 0xbae6fd; }
        else { kind = 'elec'; pts = 110; urls = ART.slimes.elec; basePx = 86; col = 0xc084fc; }

        const z = -4 - Math.random() * 14;
        const fromLeft = Math.random() < 0.5;
        const x = (Math.random() - 0.5) * 16;
        const y = 0.8 + Math.random() * 7.2;

        const wrap = document.createElement('div');
        wrap.className = 'mg-sprite';
        const orb = document.createElement('div');
        orb.className = 'mg-orb-badge';
        const im = hub.makeImg(urls, kind);
        im.style.filter = kind === 'fire'
          ? 'drop-shadow(0 0 18px rgba(248,113,113,.92))'
          : 'drop-shadow(0 10px 18px rgba(0,0,0,.52)) drop-shadow(0 0 14px rgba(103,232,249,.5))';
        orb.appendChild(im);
        wrap.appendChild(orb);
        if (kind === 'fire') {
          const tag = document.createElement('span');
          tag.className = 'mg-sprite__tag';
          tag.style.background = 'rgba(185,28,28,.92)';
          tag.textContent = 'DODGE!';
          wrap.appendChild(tag);
        }
        bbLayer.appendChild(wrap);

        // Real 3D target core mesh (spinning Primogem crystal OR glossy translucent Slime bubble + Windblume ring!)
        let mesh = null;
        if (THREE && scene) {
          mesh = new THREE.Group();
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.98, 0.06, 8, 28),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72 })
          );
          mesh.add(ring);
          if (kind === 'primo') {
            const gem = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.62, 0),
              new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.75, metalness: 0.7, roughness: 0.12 })
            );
            gem.scale.set(0.85, 1.35, 0.48);
            mesh.add(gem);
          } else {
            const bubble = new THREE.Mesh(
              new THREE.SphereGeometry(0.72, 16, 12),
              new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.28, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.28 })
            );
            mesh.add(bubble);
          }
          mesh.position.set(x, y, z);
          scene.add(mesh);
        }

        // Progressive level scaling: LV 1 starts easy & readable, LV 5 ramps speed smoothly
        const lvSpd = 0.62 + (curLevel - 1) * 0.21;
        targets.push({
          x, y, z,
          vx: (fromLeft ? 1 : -1) * (1.05 + Math.random() * 1.45) * lvSpd,
          vy: (Math.random() - 0.5) * 0.65 * lvSpd,
          phase: Math.random() * Math.PI * 2,
          kind, col, pts, basePx: Math.round(basePx * 1.12), el: wrap, mesh: null, sx: -999, sy: -999, size: basePx,
          life: Math.max(4.6, 8.2 - (curLevel - 1) * 0.55) + Math.random() * 2.2
        });
      }

      function fireArrow(px, py, charged = false) {
        if (!running || mode !== 'balloons') return;
        bowRecoil = charged ? 1.55 : 1;
        hub.playTone(charged ? 680 : 540, charged ? 0.14 : 0.09, 'triangle', charged ? 0.11 : 0.08, charged ? 320 : 220);
        arrows.push({ sx: W * 0.82, sy: H * 0.86, tx: px, ty: py, t: 0, dur: charged ? 0.11 : 0.14, charged });

        if (charged) {
          // Golden Windblume Charged AoE Shot: hits all non-Pyro targets within 155px for 1.5x pts!
          emitPopSparks(px, py, '#fde68a', 18);
          playGiUi('type', 0.32, 1.28);
          let cleared = 0, totalGain = 0;
          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            if (t.kind === 'fire') continue;
            if (Math.hypot(px - t.sx, py - t.sy) <= 155 + t.size * 0.35) {
              targets.splice(i, 1);
              if (t.el) t.el.remove();
              if (t.mesh && scene) scene.remove(t.mesh);
              combo++; maxCombo = Math.max(maxCombo, combo);
              vortexGauge = Math.min(100, vortexGauge + 14);
              const gain = Math.round(t.pts * 1.5 * (1 + Math.min(2.0, Math.floor(combo / 4) * 0.25)));
              score += gain; totalGain += gain; cleared++;
              emitPopSparks(t.sx, t.sy, '#5eead4', 9);
            }
          }
          if (cleared > 0) {
            hub.playPluck(783.99, 0.12);
            hub.spawnPop(uiLayer, px, py - 24, `WINDBLUME CHARGE ×${cleared} · +${totalGain}`, '#fde68a', 21);
          } else {
            hub.spawnPop(uiLayer, px, py - 18, 'CHARGED SHOT!', '#fef08a', 14);
          }
          syncHud();
          return;
        }

        // Check nearest overlapping projected target (front-most first!)
        let hitIdx = -1;
        let bestDist = Infinity;
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          const hitR = Math.max(38, t.size * 0.58);
          const d = Math.hypot(px - t.sx, py - t.sy);
          if (d <= hitR && t.z > -999 && d < bestDist) {
            bestDist = d;
            hitIdx = i;
          }
        }
        if (hitIdx >= 0) {
          const t = targets.splice(hitIdx, 1)[0];
          if (t.el) t.el.remove();
          if (t.mesh && scene) scene.remove(t.mesh);
          if (t.kind === 'fire') {
            combo = 0;
            score = Math.max(0, score - 60);
            emitPopSparks(t.sx, t.sy, '#f87171', 12);
            hub.playTone(150, 0.24, 'sawtooth', 0.1, 80);
            hub.spawnPop(uiLayer, t.sx, t.sy, '−60 PYRO!', '#fca5a5', 21);
            bubbleEl.innerHTML = '<strong>PAIMON</strong>Ouch!! Watch out for the fiery Pyro Slimes!';
          } else {
            combo++;
            maxCombo = Math.max(maxCombo, combo);
            vortexGauge = Math.min(100, vortexGauge + 14);
            const mult = 1 + Math.min(2.0, Math.floor(combo / 4) * 0.25);
            const gain = Math.round(t.pts * mult);
            score += gain;
            emitPopSparks(t.sx, t.sy, t.kind === 'primo' ? '#fde68a' : '#5eead4', 11);
            playGiUi('task', 0.24, Math.min(1.42, 0.96 + combo * 0.03));
            hub.playPluck(523.25 * Math.pow(1.06, Math.min(12, combo)), 0.09);
            hub.spawnPop(uiLayer, t.sx, t.sy, `+${gain}${combo >= 5 ? ` · ${combo}×` : ''}`, t.kind === 'primo' ? '#fde68a' : '#7dd3fc', t.kind === 'primo' ? 24 : 19);
            if (combo === 6 || combo === 14) {
              speakPaimon('fish-almost', bubbleEl, "Yeah! You've nearly got 'em!");
            }
          }
          syncHud();
        }
      }

      function hookNextFish() {
        curFish = ART.fish[Math.floor(Math.random() * ART.fish.length)];
        fishState = 'hooked';
        fishZoneW = Math.max(0.14, curFish.zone + (3 - curLevel) * 0.025);
        fishZonePos = 0.5;
        fishZoneTgt = 0.25 + Math.random() * 0.5;
        fishNeedle = 0.45;
        fishVel = 0;
        fishProg = 0.16;
        fishNameEl.textContent = `${curFish.name} (+${curFish.pts} pts)`;
        if (fishSprite) fishSprite.remove();
        fishSprite = document.createElement('div');
        fishSprite.className = 'mg-sprite';
        const im = hub.makeImg(curFish.urls, curFish.name);
        im.style.filter = 'drop-shadow(0 0 22px rgba(125,211,252,.85))';
        fishSprite.appendChild(im);
        bbLayer.appendChild(fishSprite);
        playGiUi('task', 0.28, 1.18);
        speakPaimon('fish-almost', bubbleEl, `Steady now! It's a ${curFish.name} — reel it in!`);
      }

      function hitLyreLane(lane) {
        const btn = lyreBtns[lane];
        if (btn) {
          btn.classList.add('is-hit');
          setTimeout(() => btn.classList.remove('is-hit'), 110);
        }
        hub.playPluck(LYRE_KEYS[lane].freq, 0.14);
        if (!running || mode !== 'lyre') return;

        let best = null, bestDiff = Infinity;
        for (const n of lyreNotes) {
          if (n.hit || n.lane !== lane) continue;
          const diff = Math.abs(n.z - 6.2);
          if (diff < bestDiff) { bestDiff = diff; best = n; }
        }
        const popX = W * 0.5 + (lane - 3) * Math.min(82, W * 0.08);
        const popY = H - 125;
        if (best && bestDiff < 2.2) {
          best.hit = true;
          if (best.mesh && scene) scene.remove(best.mesh);
          combo++;
          maxCombo = Math.max(maxCombo, combo);
          const perfect = bestDiff < 0.95;
          const pts = perfect ? 150 : 90;
          score += pts + Math.min(100, combo * 5);
          hub.spawnPop(uiLayer, popX, popY, perfect ? 'DULCET! +' + pts : 'GREAT +' + pts, perfect ? '#67e8f9' : '#fde68a', perfect ? 20 : 16);
          syncHud();
        } else {
          combo = 0;
          hub.spawnPop(uiLayer, popX, popY, 'MISS', '#fca5a5', 14);
          syncHud();
        }
      }

      function startGame() {
        clearSprites();
        score = 0; combo = 0; maxCombo = 0;
        skillCdE = 0; vortexGauge = 0; skillFlash = 0;
        bowCharge = 0; pDashCd = 0; pDashT = 0;
        popSparks.length = 0;
        running = true;
        screenEl.hidden = true;
        fishTray.innerHTML = '';
        caughtCount = 0;
        configureModeChrome();

        if (mode === 'balloons') {
          roundDur = 45;
          timeLeft = 45;
          updateLevel(true);
          spawnCd = 0.2;
          for (let i = 0; i < 4; i++) spawnArcheryTarget();
          speakPaimon('greet', bubbleEl, 'Ready, aim, fire! LV 1 starts easy — pop Windblume slimes & Primogems!');
        } else if (mode === 'fishing') {
          roundDur = 60;
          timeLeft = 60;
          updateLevel(true);
          fishUi.hidden = false;
          fishState = 'wait';
          fishWaitT = 0.7;
          fishNameEl.textContent = 'Casting into Cider Lake...';
          speakPaimon('greet', bubbleEl, "What is it, what is it?! *gasp* Is it another Paimon?!");
        } else if (mode === 'lyre') {
          const song = SONGS[songIdx] || SONGS[0];
          lyreBeatDur = 60 / song.bpm * 0.78;
          lyreTime = 0;
          lyreSpawnIdx = 0;
          roundDur = song.seq.length * lyreBeatDur + 3.2;
          timeLeft = roundDur;
          updateLevel(true);
          speakPaimon('chat', bubbleEl, `Playing "${song.name}"! Follow the glowing Anemo rings!`);
        } else if (mode === 'kitchen') {
          roundDur = 45;
          timeLeft = 45;
          updateLevel(true);
          paimonX = 0;
          feastCd = 0.35;
          paimonEl = document.createElement('div');
          paimonEl.className = 'mg-sprite';
          const im = hub.makeImg(paimonSrc, 'Paimon');
          im.style.filter = 'drop-shadow(0 8px 14px rgba(0,0,0,.45))';
          paimonEl.appendChild(im);
          bbLayer.appendChild(paimonEl);
          speakPaimon('food', bubbleEl, "Slime Paradise Feast! Catch tasty Teyvat dishes & dodge Pyro Slimes!");
        }
        syncHud();
      }

      function finishGame() {
        running = false;
        const nb = hub.setBest(BEST_KEY(mode), score);
        if (score > 0) {
          hub.recordScore('paimon', mode, Math.round(score), {
            combo: maxCombo,
            meta: mode === 'fishing' ? { caught: caughtCount } : {}
          });
        }
        syncHud();
        const isRecord = score > 0 && Math.round(score) >= nb;
        let detail = `Saved as ${hub.getUsername()} · Max Combo: ${maxCombo}×`;
        if (mode === 'fishing') detail = `Saved as ${hub.getUsername()} · Fish Caught: ${caughtCount} · Streak: ${maxCombo}×`;
        speakPaimon(mode === 'fishing' ? (caughtCount >= 3 ? 'fish-rare' : 'fish-fail') : (isRecord ? 'fish-rare' : 'chat'), bubbleEl, isRecord
          ? `New record: ${Math.round(score).toLocaleString()} points.`
          : `Run complete: ${Math.round(score).toLocaleString()} points.`);
        renderStartPanel({ banner: isRecord ? 'NEW RECORD' : 'TIME UP', detail });
      }

      // ── Input Handlers ─────────────────────────────────────────────────────
      const onPointerMove = (e) => {
        const r = viewport.getBoundingClientRect();
        mouseX = e.clientX - r.left;
        mouseY = e.clientY - r.top;
        if (mode === 'balloons') {
          const ang = ((mouseX / W) - 0.5) * 32;
          const lift = ((mouseY / H) - 0.5) * 20;
          bowImg.style.transform = `translate3d(${ang * 1.4}px, ${lift + bowRecoil * 26}px, 0) rotate(${ang * 0.7 - 12}deg) scale(${1 + bowRecoil * 0.08})`;
        } else if (mode === 'kitchen' && running) {
          paimonX = Math.max(-9.5, Math.min(9.5, ((mouseX / W) - 0.5) * 21));
        }
      };
      const onPointerDown = (e) => {
        if (e.target.closest('button, .mg-screen, .mg-paimon-buddy__img')) return;
        pointerDown = true;
        bowCharge = 0;
        const r = viewport.getBoundingClientRect();
        mouseX = e.clientX - r.left;
        mouseY = e.clientY - r.top;
        if (mode === 'balloons' && running) fireArrow(mouseX, mouseY, false);
      };
      const onPointerUp = () => {
        if (pointerDown && running && mode === 'balloons' && bowCharge >= 0.40) {
          fireArrow(mouseX, mouseY, true);
        }
        pointerDown = false;
        bowCharge = 0;
      };
      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        keysHeld[k] = true;
        if (mode === 'lyre') {
          const li = LYRE_KEYS.findIndex((x) => x.key === k);
          if (li >= 0 && !e.repeat) { e.preventDefault(); hitLyreLane(li); }
        } else if (running && !e.repeat && (mode === 'balloons' || mode === 'kitchen')) {
          if (k === 'e') { e.preventDefault(); castAnemoGust(); }
          else if (k === 'q') { e.preventDefault(); castWindblumeVortex(); }
          else if (k === 'shift' && mode === 'kitchen') { e.preventDefault(); castSkyDash(); }
        }
        if (k === ' ' && mode === 'fishing' && running) e.preventDefault();
      };
      const onKeyUp = (e) => { keysHeld[e.key.toLowerCase()] = false; };

      viewport.addEventListener('pointermove', onPointerMove);
      viewport.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);

      // ── 60fps Hybrid 3D + Official Artwork Loop ────────────────────────────
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        bowRecoil = Math.max(0, bowRecoil - dt * 6.5);
        skillCdE = Math.max(0, skillCdE - dt);
        pDashCd = Math.max(0, pDashCd - dt);
        pDashT = Math.max(0, pDashT - dt);
        if (pointerDown && running && mode === 'balloons') {
          bowCharge = Math.min(1, bowCharge + dt * 1.45);
        }
        if (skillFlash > 0) skillFlash = Math.max(0, skillFlash - dt * 2.4);

        // Animate 3D Mondstadt world continuously (even behind start menu!)
        if (THREE && scene && renderer && camera) {
          if (compassA) compassA.rotation.z = elapsed * 0.09;
          if (compassB) compassB.rotation.z = -elapsed * 0.14;
          islands.forEach((g) => {
            g.position.y = g.userData.baseY + Math.sin(elapsed * 0.8 + g.userData.phase) * 0.55;
            if (g.userData.spire) g.userData.spire.rotation.y = elapsed * 0.9;
          });
          clouds.forEach((c) => {
            c.position.x += c.userData.spd * dt;
            if (c.position.x > 46) c.position.x = -46;
          });
          if (petals) {
            petals.rotation.y = elapsed * 0.04;
            petals.position.y = Math.sin(elapsed * 0.5) * 0.4;
          }
          if (lakeMesh) {
            lakeMesh.material.emissiveIntensity = 0.75 + Math.sin(elapsed * 1.4) * 0.2;
          }
          // Subtle camera parallax with mouse
          const px = ((mouseX / W) - 0.5) * 1.2;
          const py = ((mouseY / H) - 0.5) * 0.6;
          if (mode === 'balloons') {
            camera.position.x += (px - camera.position.x) * 0.06;
            camera.position.y += (4.4 - py - camera.position.y) * 0.06;
            camera.lookAt(0, 3.2, -10);
          } else if (mode === 'fishing' && floatMesh) {
            floatMesh.position.y = -2.0 + Math.sin(elapsed * (fishState === 'hooked' ? 14 : 3.2)) * (fishState === 'hooked' ? 0.28 : 0.08);
            floatMesh.position.x = fishState === 'hooked' ? (fishZonePos - 0.5) * 5.2 : 0;
          }
        }

        fx.clearRect(0, 0, W, H);
        // Smooth 2.5D parallax on the real official HoYoverse wallpaper backdrop
        if (stageEl) {
          const ox = ((0.5 - (mouseX / W)) * 18).toFixed(1);
          const oy = ((0.5 - (mouseY / H)) * 11).toFixed(1);
          stageEl.style.setProperty('--px', `${ox}px`);
          stageEl.style.setProperty('--py', `${oy}px`);
        }
        // Soft sunlit Windblume dandelion petals & glowing festival motes (zero square WebGL pixels!)
        for (let i = 0; i < ambPetals.length; i++) {
          const p = ambPetals[i];
          const px = ((p.x + elapsed * p.vx + Math.sin(elapsed * 0.8 + p.ph) * 0.015) % 1.08 - 0.04) * W;
          const py = ((p.y + elapsed * p.vy) % 1.08 - 0.04) * H;
          fx.save();
          fx.translate(px, py);
          fx.rotate(elapsed * 0.7 + p.ph);
          fx.fillStyle = p.col;
          fx.beginPath();
          fx.ellipse(0, 0, p.r * 1.45, p.r * 0.72, 0, 0, Math.PI * 2);
          fx.fill();
          fx.restore();
        }
        // Crisp luminous 2.5D Windsong Lyre perspective highway over Windrise artwork
        if (mode === 'lyre') {
          const topY = H * 0.24, botY = H * 0.82;
          const topW = Math.min(W * 0.34, 340), botW = Math.min(W * 0.76, 760);
          fx.save();
          const hg = fx.createLinearGradient(0, topY, 0, botY);
          hg.addColorStop(0, 'rgba(10, 22, 42, .32)');
          hg.addColorStop(1, 'rgba(10, 22, 42, .74)');
          fx.fillStyle = hg;
          fx.beginPath();
          fx.moveTo(W * 0.5 - topW * 0.5, topY);
          fx.lineTo(W * 0.5 + topW * 0.5, topY);
          fx.lineTo(W * 0.5 + botW * 0.5, botY);
          fx.lineTo(W * 0.5 - botW * 0.5, botY);
          fx.closePath();
          fx.fill();
          fx.strokeStyle = 'rgba(253, 230, 138, .28)';
          fx.lineWidth = 1.25;
          for (let l = 0; l <= 7; l++) {
            const f = l / 7 - 0.5;
            fx.beginPath();
            fx.moveTo(W * 0.5 + f * topW, topY);
            fx.lineTo(W * 0.5 + f * botW, botY);
            fx.stroke();
          }
          // Glowing cyan Anemo hit judgment line (matches z = 6.2 -> frac ~ 0.92)
          const hitFrac = (6.2 + 28) / 37;
          const hitY = topY + (botY - topY) * Math.pow(hitFrac, 1.45);
          const hitW = topW + (botW - topW) * Math.pow(hitFrac, 1.45);
          fx.strokeStyle = 'rgba(103, 232, 249, .92)';
          fx.lineWidth = 3.5;
          fx.beginPath();
          fx.moveTo(W * 0.5 - hitW * 0.5, hitY);
          fx.lineTo(W * 0.5 + hitW * 0.5, hitY);
          fx.stroke();
          fx.restore();
        }

        if (running) {
          timeLeft -= dt;
          updateLevel(false);
          if (timeLeft <= 0) {
            timeLeft = 0;
            finishGame();
          } else if (mode === 'balloons') {
            const maxTargets = 5 + curLevel;
            const spawnGap = Math.max(0.42, 0.96 - (curLevel - 1) * 0.13);
            spawnCd -= dt;
            if (spawnCd <= 0 && targets.length < maxTargets) {
              spawnArcheryTarget();
              spawnCd = spawnGap;
            }
            for (let i = targets.length - 1; i >= 0; i--) {
              const t = targets[i];
              t.x += t.vx * dt;
              t.y += Math.sin(elapsed * (1.8 + curLevel * 0.25) + t.phase) * 1.15 * dt;
              t.life -= dt;
              if (t.x < -11.5 || t.x > 11.5) t.vx *= -1;
              if (t.life <= 0) {
                t.el.remove();
                targets.splice(i, 1);
                continue;
              }
              const depth = Math.max(0.68, Math.min(1.22, 1.12 - ((-t.z - 2) / 18) * 0.36));
              const sx = (t.x / 12.2 * 0.43 + 0.5) * W;
              const sy = (0.50 - (t.y - 3.2) / 9.4) * H;
              const size = Math.round(t.basePx * depth);
              const zIdx = Math.round(200 + depth * 100);
              // Soft glowing elemental halo directly behind the unclipped official sprite
              const hexCol = typeof t.col === 'number' ? `#${t.col.toString(16).padStart(6, '0')}` : '#67e8f9';
              const rg = fx.createRadialGradient(sx, sy, size * 0.12, sx, sy, size * 0.62);
              rg.addColorStop(0, hexCol + '55');
              rg.addColorStop(0.65, hexCol + '1e');
              rg.addColorStop(1, 'rgba(0,0,0,0)');
              fx.fillStyle = rg;
              fx.beginPath();
              fx.arc(sx, sy, size * 0.62, 0, Math.PI * 2);
              fx.fill();
              if (t.kind === 'primo' || t.kind === 'big') {
                fx.strokeStyle = 'rgba(254, 240, 138, .62)';
                fx.lineWidth = 2;
                fx.beginPath();
                fx.arc(sx, sy, size * 0.48 + Math.sin(elapsed * 5 + t.phase) * 3, 0, Math.PI * 2);
                fx.stroke();
              }
              t.sx = sx; t.sy = sy; t.size = size;
              t.el.style.width = `${size}px`;
              t.el.style.height = `${size}px`;
              t.el.style.zIndex = String(zIdx);
              t.el.style.transform = `translate3d(${sx - size / 2}px, ${sy - size / 2}px, 0) rotate(${Math.sin(elapsed * 2.8 + t.phase) * 7}deg)`;
            }

            // Draw crisp Anemo arrow streaks & luminous reticle
            for (let i = arrows.length - 1; i >= 0; i--) {
              const a = arrows[i];
              a.t += dt;
              const f = Math.min(1, a.t / a.dur);
              const cx = a.sx + (a.tx - a.sx) * f;
              const cy = a.sy + (a.ty - a.sy) * f - Math.sin(f * Math.PI) * 32;
              const bx = a.sx + (a.tx - a.sx) * Math.max(0, f - 0.35);
              const by = a.sy + (a.ty - a.sy) * Math.max(0, f - 0.35);
              fx.strokeStyle = a.charged ? `rgba(253, 224, 71, ${1 - f * 0.45})` : `rgba(103, 232, 249, ${1 - f * 0.6})`;
              fx.lineWidth = (a.charged ? 7.5 : 4) * (1 - f * 0.4);
              fx.beginPath(); fx.moveTo(bx, by); fx.lineTo(cx, cy); fx.stroke();
              if (f >= 1) arrows.splice(i, 1);
            }
            // Golden Celestia archery reticle + live Charged AoE Ring
            fx.save();
            fx.translate(mouseX, mouseY);
            if (bowCharge > 0.08) {
              const ready = bowCharge >= 0.40;
              fx.strokeStyle = ready ? 'rgba(253, 224, 71, 0.95)' : 'rgba(94, 234, 212, 0.72)';
              fx.lineWidth = ready ? 3.2 : 2.2;
              fx.beginPath();
              fx.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.min(1, bowCharge / 0.40) * Math.PI * 2);
              fx.stroke();
              if (ready) {
                fx.setLineDash([6, 6]);
                fx.strokeStyle = 'rgba(253, 224, 71, 0.38)';
                fx.lineWidth = 1.6;
                fx.beginPath(); fx.arc(0, 0, 155, 0, Math.PI * 2); fx.stroke();
                fx.setLineDash([]);
              }
            }
            fx.strokeStyle = 'rgba(248, 228, 174, 0.92)';
            fx.lineWidth = 1.8;
            fx.beginPath(); fx.arc(0, 0, 18 + bowRecoil * 10, 0, Math.PI * 2); fx.stroke();
            fx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
            fx.beginPath();
            fx.moveTo(-26, 0); fx.lineTo(-10, 0); fx.moveTo(10, 0); fx.lineTo(26, 0);
            fx.moveTo(0, -26); fx.lineTo(0, -10); fx.moveTo(0, 10); fx.lineTo(0, 26);
            fx.stroke();
            fx.fillStyle = '#fff';
            fx.beginPath(); fx.arc(0, 0, 2.5, 0, Math.PI * 2); fx.fill();
            fx.restore();

          } else if (mode === 'fishing') {
            if (fishState === 'wait') {
              fishWaitT -= dt;
              if (fishWaitT <= 0) hookNextFish();
            } else if (curFish) {
              const pulling = pointerDown || keysHeld[' '];
              fishVel += (pulling ? 1.85 : -1.55) * dt;
              fishVel *= Math.pow(0.18, dt);
              fishNeedle = Math.max(0.02, Math.min(0.98, fishNeedle + fishVel * dt));

              if (Math.abs(fishZonePos - fishZoneTgt) < 0.03 || Math.random() < dt * 0.9) {
                fishZoneTgt = 0.14 + Math.random() * 0.72;
              }
              fishZonePos += (fishZoneTgt - fishZonePos) * Math.min(1, curFish.speed * (0.98 + (curLevel - 1) * 0.16) * dt);
              const half = fishZoneW / 2;
              const inZone = Math.abs(fishNeedle - fishZonePos) <= half;
              fishProg = Math.max(0, Math.min(1, fishProg + (inZone ? 0.34 : -0.15) * dt));

              fishZoneEl.style.left = `${(fishZonePos - half) * 100}%`;
              fishZoneEl.style.width = `${fishZoneW * 100}%`;
              fishNeedleEl.style.left = `${fishNeedle * 100}%`;
              fishProgEl.style.width = `${fishProg * 100}%`;

              // Draw fishing line from corner to bobber + live official fish sprite splashing in Cider Lake!
              const bx = W * 0.5 + (fishZonePos - 0.5) * W * 0.36;
              const by = H * 0.62 + Math.sin(elapsed * 9) * 8;
              fx.strokeStyle = inZone ? 'rgba(253,230,138,.88)' : 'rgba(186,230,253,.55)';
              fx.lineWidth = 2;
              fx.beginPath(); fx.moveTo(W * 0.85, H * 0.94); fx.quadraticCurveTo(W * 0.68, H * 0.52, bx, by); fx.stroke();
              if (inZone) {
                fx.strokeStyle = 'rgba(103,232,249,.65)';
                fx.beginPath(); fx.ellipse(bx, by + 18, 36 + (elapsed * 45) % 45, 11 + (elapsed * 14) % 14, 0, 0, Math.PI * 2); fx.stroke();
              }
              if (fishSprite) {
                const sz = 92 + fishProg * 28;
                fishSprite.style.width = `${sz}px`;
                fishSprite.style.height = `${sz}px`;
                fishSprite.style.transform = `translate3d(${bx - sz / 2}px, ${by - sz / 2 - fishProg * 40}px, 0) rotate(${Math.sin(elapsed * 12) * 14}deg)`;
              }

              if (fishProg >= 1) {
                caughtCount++;
                combo++;
                maxCombo = Math.max(maxCombo, combo);
                score += curFish.pts;
                hub.playPluck(659.25, 0.14);
                hub.playPluck(880, 0.12);
                hub.spawnPop(uiLayer, bx, by - 40, `CAUGHT ${curFish.name.toUpperCase()}! +${curFish.pts}`, '#fde68a', 20);
                const badge = document.createElement('span');
                badge.className = 'mg-fish-badge';
                badge.appendChild(hub.makeImg(curFish.urls, curFish.name));
                const sp = document.createElement('span');
                sp.textContent = curFish.name;
                badge.appendChild(sp);
                fishTray.prepend(badge);
                if (fishTray.children.length > 8) fishTray.lastChild.remove();
        const isRare = curFish.pts >= 380;
        const fishTag = isRare ? 'fish-rare' : 'fish-catch';
        playGiUi('type', 0.34, isRare ? 1.18 : 1.0);
        if (caughtCount === 1 || isRare || caughtCount % 2 === 1) {
          speakPaimon(fishTag, bubbleEl, isRare ? 'Yay! Time to celebrate!' : 'Whoa! Nice catch!');
        }
                if (fishSprite) { fishSprite.remove(); fishSprite = null; }
                fishState = 'wait';
                fishWaitT = 0.65;
                fishNameEl.textContent = 'Casting next line...';
                syncHud();
              }
            }

          } else if (mode === 'lyre') {
            const song = SONGS[songIdx] || SONGS[0];
            lyreTime += dt;
            while (lyreSpawnIdx < song.seq.length && lyreTime >= lyreSpawnIdx * lyreBeatDur) {
              const lane = song.seq[lyreSpawnIdx++];
              if (lane >= 0 && lane < 7) {
                let mesh = null;
                if (THREE && scene) {
                  mesh = new THREE.Mesh(
                    new THREE.TorusGeometry(0.62, 0.15, 12, 24),
                    new THREE.MeshStandardMaterial({
                      color: new THREE.Color(LYRE_KEYS[lane].col),
                      emissive: new THREE.Color(LYRE_KEYS[lane].col),
                      emissiveIntensity: 0.85,
                      roughness: 0.2
                    })
                  );
                  mesh.rotation.x = Math.PI / 2;
                  mesh.position.set((lane - 3) * 1.92, 0.28, -28);
                  scene.add(mesh);
                }
                lyreNotes.push({ lane, z: -28, hit: false, mesh });
              }
            }
            const noteSpeed = 11.8 + (curLevel - 1) * 1.25;
            const topY = H * 0.24, botY = H * 0.82;
            const topW = Math.min(W * 0.34, 340), botW = Math.min(W * 0.76, 760);
            for (let i = lyreNotes.length - 1; i >= 0; i--) {
              const n = lyreNotes[i];
              n.z += noteSpeed * dt;
              const frac = Math.max(0, Math.min(1.08, (n.z + 28) / 37));
              const pf = Math.pow(frac, 1.45);
              const ny = topY + (botY - topY) * pf;
              const lw = topW + (botW - topW) * pf;
              const nx = W * 0.5 + ((n.lane + 0.5) / 7 - 0.5) * lw;
              const nr = 10 + pf * 22;
              const ncol = (LYRE_KEYS[n.lane] && LYRE_KEYS[n.lane].col) || '#fde68a';
              if (!n.hit) {
                fx.save();
                fx.fillStyle = ncol + '44';
                fx.beginPath();
                fx.ellipse(nx, ny, nr * 1.15, nr * 0.48, 0, 0, Math.PI * 2);
                fx.fill();
                fx.strokeStyle = ncol;
                fx.lineWidth = 3;
                fx.beginPath();
                fx.ellipse(nx, ny, nr, nr * 0.42, 0, 0, Math.PI * 2);
                fx.stroke();
                fx.restore();
              }
              if (n.z > 9.0) {
                if (!n.hit) combo = 0;
                lyreNotes.splice(i, 1);
              }
            }

          } else if (mode === 'kitchen') {
            if (keysHeld['a'] || keysHeld['arrowleft']) paimonX = Math.max(-9.5, paimonX - 13 * dt);
            if (keysHeld['d'] || keysHeld['arrowright']) paimonX = Math.min(9.5, paimonX + 13 * dt);
            feastCd -= dt;
            if (feastCd <= 0) {
              const hazChance = Math.min(0.32, 0.10 + (curLevel - 1) * 0.05);
              const hazard = Math.random() < hazChance;
              const spec = hazard ? { name: 'Pyro Slime', pts: -80, urls: ART.slimes.fire } : ART.foods[Math.floor(Math.random() * ART.foods.length)];
              const el = document.createElement('div');
              el.className = 'mg-sprite';
              const im = hub.makeImg(spec.urls, spec.name);
              el.appendChild(im);
              bbLayer.appendChild(el);
              const fallMul = 0.68 + (curLevel - 1) * 0.16;
              feastItems.push({ x: (Math.random() - 0.5) * 18, y: 11.5, vy: (4.4 + Math.random() * 2.8) * fallMul, hazard, spec, el });
              feastCd = Math.max(0.28, 0.60 - (curLevel - 1) * 0.075);
            }
            const pxScreen = (paimonX / 10 * 0.44 + 0.5) * W;
            const pyScreen = H * 0.78;
            if (paimonEl) {
              const psz = 124;
              paimonEl.style.width = `${psz}px`;
              paimonEl.style.height = `${psz}px`;
              paimonEl.style.zIndex = '5000';
              paimonEl.style.transform = `translate3d(${pxScreen - psz / 2}px, ${pyScreen - psz / 2 + Math.sin(elapsed * 5) * 6}px, 0) scale(${pDashT > 0 ? 1.14 : 1})`;
            }
            for (let i = feastItems.length - 1; i >= 0; i--) {
              const f = feastItems[i];
              f.y -= f.vy * dt;
              const fxS = (f.x / 10 * 0.44 + 0.5) * W;
              const fyS = (0.88 - (f.y / 12.5) * 0.84) * H;
              const fsz = 72;
              f.el.style.width = `${fsz}px`;
              f.el.style.height = `${fsz}px`;
              f.el.style.transform = `translate3d(${fxS - fsz / 2}px, ${fyS - fsz / 2}px, 0) rotate(${Math.sin(elapsed * 3 + i) * 12}deg)`;
              if (Math.hypot(fxS - pxScreen, fyS - pyScreen) < 78) {
                f.el.remove();
                feastItems.splice(i, 1);
                if (f.hazard) {
                  combo = 0; score = Math.max(0, score - 80);
                  emitPopSparks(fxS, fyS, '#f87171', 12);
                  hub.playTone(140, 0.25, 'sawtooth', 0.1, 70);
                  hub.spawnPop(uiLayer, fxS, fyS, 'TOO SPICY! −80', '#fca5a5', 20);
                } else {
                  combo++; maxCombo = Math.max(maxCombo, combo);
                  vortexGauge = Math.min(100, vortexGauge + 12);
                  const gain = f.spec.pts + Math.min(120, combo * 8);
                  score += gain;
                  emitPopSparks(fxS, fyS, '#fde68a', 9);
                  hub.playPluck(587.33 + Math.min(360, combo * 24), 0.11);
                  hub.spawnPop(uiLayer, fxS, fyS, `+${gain} ${f.spec.name}`, '#fde68a', 17);
                }
                syncHud();
              } else if (f.y < -1.5) {
                f.el.remove();
                feastItems.splice(i, 1);
              }
            }
          }
          timeEl.textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        }

        // Draw crisp lightweight confetti/sparkle pop particles across all modes
        for (let i = popSparks.length - 1; i >= 0; i--) {
          const sp = popSparks[i];
          sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 220 * dt; sp.life -= dt * 2.6;
          if (sp.life <= 0) { popSparks.splice(i, 1); continue; }
          fx.globalAlpha = sp.life;
          fx.fillStyle = sp.col;
          fx.beginPath(); fx.arc(sp.x, sp.y, sp.sz * sp.life, 0, Math.PI * 2); fx.fill();
        }
        fx.globalAlpha = 1;

        if (skillFlash > 0) {
          fx.fillStyle = `rgba(94,234,212,${(skillFlash * 0.24).toFixed(3)})`;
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
        setMode(nextMode) {
          mode = nextMode;
          running = false;
          clearSprites();
          configureModeChrome();
          syncHud();
          renderStartPanel();
        },
        pause() {
          if (running) {
            running = false;
            renderStartPanel({ banner: 'PAUSED', detail: `Current Score: ${Math.round(score).toLocaleString()}` });
          }
        },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          clearSprites();
          viewport.removeEventListener('pointermove', onPointerMove);
          viewport.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
