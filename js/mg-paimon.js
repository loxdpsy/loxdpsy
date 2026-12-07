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
    // PR #60 + PR #61: Mode-specific live-verified official HoYoverse scenery & web-event key visuals
    modeBg: {
      adventure: [
        WIKI + '4/4b/Starfell_Lake.png/revision/latest/scale-to-width-down/1200?cb=20220626162335',
        WIKI + 'a/a6/Windrise.png/revision/latest/scale-to-width-down/1200?cb=20220628025621',
        WIKI + '1/1f/Cider_Lake.png/revision/latest/scale-to-width-down/1200?cb=20210118123352',
        WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244'
      ],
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
    // PR #61: Live-verified official HoYoverse sprites for Teyvat Adventure mode
    aether: [...U('UI_AvatarIcon_PlayerBoy'), WIKI + '0/0d/Traveler_Male_Card.png/revision/latest?cb=20220725205310'],
    lumine: [...U('UI_AvatarIcon_PlayerGirl'), ...U('UI_AvatarIcon_PlayerBoy')],
    anemoculus: [WIKI + '5/58/Item_Anemoculus.png/revision/latest?cb=20201119033235'],
    chest: [WIKI + 'f/f8/Common_Chest.png/revision/latest/scale-to-width-down/320?cb=20210614041434'],
    dullBlade: [WIKI + '2/2f/Weapon_Dull_Blade.png/revision/latest?cb=20201119235841'],
    hilichurl: [WIKI + '0/0a/Enemy_Hilichurl.png/revision/latest/scale-to-width-down/400?cb=20260606155806', ...U('UI_MonsterIcon_Hili_None_01')],
    waypoint: [WIKI + '5/5f/Teleport_Waypoint_Unlocked.png/revision/latest?cb=20250724143911'],
    sweetMadame: [WIKI + '1/12/Item_Sweet_Madame.png/revision/latest?cb=20210415134415', ...U('UI_ItemIcon_108012')],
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
      { id: 'adventure', label: 'Teyvat Adventure', icon: ART.anemoculus },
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

          <div class="mg-adv-hud" data-p="adv-hud" hidden>
            <div class="mg-adv-hearts" data-p="adv-hearts" aria-label="Health hearts"></div>
            <div class="mg-adv-badge"><img data-p="adv-ocu-ico" alt="" /><span data-p="adv-ocu">0 / 12</span></div>
            <div class="mg-adv-badge"><img data-p="adv-ch-ico" alt="" /><span data-p="adv-chests">0 / 4</span></div>
            <div class="mg-adv-zone" data-p="adv-zone">STARFELL LAKE</div>
            <button type="button" class="mg-adv-twin-btn" data-p="adv-twin-hud">AETHER</button>
          </div>
          <div class="mg-adv-bossbar" data-p="adv-bossbar" hidden>
            <span>LARGE ANEMO SLIME KING</span>
            <div><i data-p="adv-bossfill"></i></div>
          </div>
          <div class="mg-adv-pad" data-p="adv-pad" hidden>
            <div class="mg-adv-pad__grp">
              <button type="button" data-apad="left" aria-label="Walk Left">&larr;</button>
              <button type="button" data-apad="right" aria-label="Walk Right">&rarr;</button>
            </div>
            <div class="mg-adv-pad__grp">
              <button type="button" data-apad="jump">JUMP</button>
              <button type="button" data-apad="slash" class="is-gold">SLASH</button>
              <button type="button" data-apad="dash" class="is-anemo">DASH</button>
            </div>
          </div>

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
      const advHud = q('adv-hud');
      const advHeartsEl = q('adv-hearts');
      const advOcuEl = q('adv-ocu');
      const advChestsEl = q('adv-chests');
      const advZoneEl = q('adv-zone');
      const advTwinHud = q('adv-twin-hud');
      const advBossBar = q('adv-bossbar');
      const advBossFill = q('adv-bossfill');
      const advPad = q('adv-pad');
      const setImgFallback = (el, urls) => {
        if (!el || !urls || !urls.length) return;
        let idx = 0;
        el.src = urls[0];
        el.onerror = () => { idx++; if (idx < urls.length) el.src = urls[idx]; };
      };
      setImgFallback(q('adv-ocu-ico'), ART.anemoculus);
      setImgFallback(q('adv-ch-ico'), ART.chest);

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
      let mode = ctx.mode || 'adventure';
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

      // ── PR #61: Teyvat Adventure (Adventure Time / classic Genshin 2D side-scroller!) ──
      const TWIN_KEY = 'loxdpsy_gi_twin';
      let advTwin = 'aether';
      try { const st = localStorage.getItem(TWIN_KEY); if (st === 'lumine' || st === 'aether') advTwin = st; } catch {}
      const advPads = { left: false, right: false };

      function loadCanvasImg(urls) {
        const list = Array.isArray(urls) ? urls : [urls];
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.referrerPolicy = 'no-referrer';
        let i = 0;
        const next = () => {
          if (i < list.length) {
            im.src = list[i++];
          }
        };
        im.onerror = next;
        next();
        return im;
      }
      const advImgs = {
        aether: loadCanvasImg(ART.aether),
        lumine: loadCanvasImg(ART.lumine),
        paimon: loadCanvasImg([paimonSrc]),
        anemoculus: loadCanvasImg(ART.anemoculus),
        chest: loadCanvasImg(ART.chest),
        blade: loadCanvasImg(ART.dullBlade),
        primo: loadCanvasImg(ART.primo),
        mora: loadCanvasImg(ART.mora),
        sweet: loadCanvasImg(ART.sweetMadame),
        waypoint: loadCanvasImg(ART.waypoint),
        slimeWind: loadCanvasImg(ART.slimes.wind),
        slimeWater: loadCanvasImg(ART.slimes.water),
        slimeFire: loadCanvasImg(ART.slimes.fire),
        slimeBig: loadCanvasImg(ART.slimes.bigWind),
        hilichurl: loadCanvasImg(ART.hilichurl)
      };

      const ADV_ZONES = [
        { lv: 1, x0: 0,    x1: 1180, name: 'STARFELL LAKE',            grass: '#59c173', soil: '#8d6241', ink: '#1d2d24', bg: [WIKI + '4/4b/Starfell_Lake.png/revision/latest/scale-to-width-down/1200?cb=20220626162335'], line: 'Ooh! That statue by Starfell Lake! Let us explore together, Traveler!' },
        { lv: 2, x0: 1180, x1: 2380, name: 'WINDRISE GREAT TREE',      grass: '#70cf6e', soil: '#7a5438', ink: '#1e2c1e', bg: [WIKI + 'a/a6/Windrise.png/revision/latest/scale-to-width-down/1200?cb=20220628025621'], line: 'The giant oak at Windrise! Paimon smells Sticky Honey Roast ahead!' },
        { lv: 3, x0: 2380, x1: 3560, name: 'CIDER LAKE BRIDGE',        grass: '#54b9a8', soil: '#635966', ink: '#18252d', bg: [WIKI + '1/1f/Cider_Lake.png/revision/latest/scale-to-width-down/1200?cb=20210118123352'], line: 'Watch your step crossing Cider Lake! Hilichurls are guarding the chests!' },
        { lv: 4, x0: 3560, x1: 4820, name: 'MONDSTADT FESTIVAL GATE',  grass: '#80cc60', soil: '#8a6b4f', ink: '#26201a', bg: [WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244'], line: 'We made it to Mondstadt Gate! Wait — a giant Anemo Slime King!' }
      ];
      const ADV_WORLD_W = 4820;
      const ADV_GROUND_Y = 0; // relative to dynamic groundY = H - 108

      let adv = null;

      function setAdvStageBg(zoneIdx) {
        const z = ADV_ZONES[zoneIdx] || ADV_ZONES[0];
        if (!stageEl) return;
        const tag = `adv_${zoneIdx}`;
        if (activeStageMode === tag) return;
        activeStageMode = tag;
        stageEl.querySelectorAll('.mg-art-stage__img').forEach((old) => old.remove());
        const img = hub.makeImg(z.bg, '');
        img.className = 'mg-art-stage__img';
        const show = () => img.classList.add('is-loaded');
        img.addEventListener('load', show, { once: true });
        if (img.complete && img.naturalWidth > 0) show();
        stageEl.insertBefore(img, stageEl.firstChild);
      }

      function syncAdvHud() {
        if (!adv) return;
        if (advHeartsEl) {
          let h = '';
          for (let i = 0; i < adv.maxHp; i++) {
            const full = i < adv.hp;
            h += `<span class="mg-adv-heart ${full ? 'is-full' : ''}" aria-hidden="true"><svg viewBox="0 0 18 16" width="16" height="14"><path d="M9 14.6L1.7 7.6C0 5.9 0 3.1 1.7 1.5 3.3 0 5.9 0 7.5 1.6L9 3.1l1.5-1.5C12.1 0 14.7 0 16.3 1.5c1.7 1.6 1.7 4.4 0 6.1L9 14.6z"/></svg></span>`;
          }
          advHeartsEl.innerHTML = h;
        }
        if (advOcuEl) advOcuEl.textContent = `${adv.oculi} / 12`;
        if (advChestsEl) advChestsEl.textContent = `${adv.chestsOpened} / 4`;
        if (advZoneEl) advZoneEl.textContent = (ADV_ZONES[adv.zoneIdx] || ADV_ZONES[0]).name;
        if (advTwinHud) advTwinHud.textContent = advTwin === 'aether' ? 'AETHER' : 'LUMINE';
        if (lvEl) lvEl.textContent = `LV ${adv.zoneIdx + 1}`;
        if (advBossBar && advBossFill) {
          const b = adv.boss;
          const showBoss = Boolean(running && mode === 'adventure' && b && b.alive && adv.camX > 3620);
          advBossBar.hidden = !showBoss;
          if (showBoss) advBossFill.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100).toFixed(1)}%`;
        }
      }

      function setAdvChat(speaker, text, dur = 3.1) {
        if (!adv) return;
        adv.chat = { speaker, text, t: dur };
      }

      function buildAdvWorld() {
        const plats = [
          // Zone 1: Starfell Lake (gentle welcoming hops!)
          { x: 240, y: 88, w: 150, h: 24 },
          { x: 470, y: 146, w: 155, h: 24 },
          { x: 740, y: 98, w: 170, h: 24 },
          { x: 960, y: 168, w: 145, h: 24 },
          // Zone 2: Windrise Great Tree
          { x: 1320, y: 108, w: 150, h: 24 },
          { x: 1540, y: 184, w: 165, h: 24 },
          { x: 1810, y: 124, w: 145, h: 24 },
          { x: 2040, y: 196, w: 170, h: 24 },
          // Zone 3: Cider Lake Bridge (stone bridge deck & arches)
          { x: 2520, y: 102, w: 185, h: 24, stone: true },
          { x: 2770, y: 172, w: 160, h: 24, stone: true },
          { x: 3010, y: 118, w: 190, h: 24, stone: true },
          { x: 3270, y: 188, w: 165, h: 24, stone: true },
          // Zone 4: Mondstadt Festival Gate (boss arena perches!)
          { x: 3720, y: 104, w: 160, h: 24, stone: true },
          { x: 4040, y: 158, w: 150, h: 24, stone: true },
          { x: 4440, y: 158, w: 150, h: 24, stone: true }
        ];
        // Safe small lake/stream bounce ripples (bounces you up playfully instead of instant pit death!)
        const updrafts = [
          { x: 645, w: 72 },
          { x: 1720, w: 76 },
          { x: 2945, w: 76 },
          { x: 3920, w: 78 }
        ];
        const waypoints = [
          { x: 1180, active: false, name: 'Windrise Waypoint' },
          { x: 2380, active: false, name: 'Cider Lake Waypoint' },
          { x: 3580, active: false, name: 'Mondstadt Gate Waypoint' }
        ];
        const chests = [
          { x: 548, y: 146, opened: false, pts: 350 },
          { x: 1622, y: 184, opened: false, pts: 420 },
          { x: 2850, y: 172, opened: false, pts: 480 },
          { x: 3798, y: 104, opened: false, pts: 550 }
        ];
        const pickups = [];
        // 12 glowing Anemoculi (3 per Mondstadt stage!)
        const ocuCoords = [
          [315, 140], [790, 152], [1032, 224],
          [1392, 164], [1882, 180], [2125, 250],
          [2612, 156], [3104, 174], [3352, 244],
          [3840, 178], [4115, 214], [4515, 214]
        ];
        ocuCoords.forEach(([x, y]) => pickups.push({ kind: 'oculus', x, y, got: false, ph: Math.random() * 6 }));
        // Sparkling Primogem & Mora trails along platforms & meadows
        for (let x = 190; x < 3950; x += 210) {
          pickups.push({ kind: x % 420 === 0 ? 'primo' : 'mora', x, y: 42 + ((x * 13) % 3) * 14, got: false, ph: x * 0.02 });
        }
        // Sweet Madame heal treats before tough fights
        [[1260, 44], [2450, 44], [3640, 44], [4095, 200]].forEach(([x, y]) => {
          pickups.push({ kind: 'sweet', x, y, got: false, ph: x * 0.01 });
        });
        // Classic Genshin enemies: bouncy Elemental Slimes & patrolling Hilichurls
        const mobs = [
          { kind: 'slimeWind',  x: 420,  minX: 300,  maxX: 590,  y: 0, hp: 2, maxHp: 2, vx: 62,  pts: 140, sz: 48, hitT: 0, alive: true, ph: 0.2 },
          { kind: 'slimeWater', x: 860,  minX: 700,  maxX: 1060, y: 0, hp: 2, maxHp: 2, vx: -72, pts: 160, sz: 50, hitT: 0, alive: true, ph: 1.4 },
          { kind: 'hilichurl',  x: 1470, minX: 1290, maxX: 1680, y: 0, hp: 3, maxHp: 3, vx: 82,  pts: 240, sz: 62, hitT: 0, alive: true, ph: 2.1 },
          { kind: 'slimeWind',  x: 1940, minX: 1790, maxX: 2220, y: 0, hp: 2, maxHp: 2, vx: -88, pts: 180, sz: 50, hitT: 0, alive: true, ph: 0.8 },
          { kind: 'slimeFire',  x: 2250, minX: 2060, maxX: 2340, y: 0, hp: 3, maxHp: 3, vx: 86,  pts: 220, sz: 52, hitT: 0, alive: true, ph: 3.0 },
          { kind: 'hilichurl',  x: 2680, minX: 2490, maxX: 2890, y: 0, hp: 3, maxHp: 3, vx: 94,  pts: 260, sz: 64, hitT: 0, alive: true, ph: 1.1 },
          { kind: 'slimeWater', x: 3140, minX: 2990, maxX: 3390, y: 0, hp: 3, maxHp: 3, vx: -96, pts: 220, sz: 52, hitT: 0, alive: true, ph: 2.5 },
          { kind: 'hilichurl',  x: 3440, minX: 3250, maxX: 3540, y: 0, hp: 4, maxHp: 4, vx: -104,pts: 300, sz: 66, hitT: 0, alive: true, ph: 0.5 },
          { kind: 'slimeFire',  x: 3860, minX: 3680, maxX: 4040, y: 0, hp: 3, maxHp: 3, vx: 98,  pts: 240, sz: 54, hitT: 0, alive: true, ph: 1.8 }
        ];
        const boss = {
          x: 4320, y: 0, vy: 0, vx: -112,
          minX: 3980, maxX: 4640,
          hp: 16, maxHp: 16, sz: 112,
          hitT: 0, hopCd: 1.6, slamWarn: 0, alive: true
        };
        adv = {
          px: 110, py: 0, vx: 0, vy: 0, facing: 1,
          onGround: true, jumpsLeft: 2,
          hp: 5, maxHp: 5, invuln: 0, revives: 1,
          cpX: 110,
          slashT: 0, slashCd: 0, slashHitIds: new Set(),
          dashT: 0, dashCd: 0,
          paimX: 52, paimY: 66,
          camX: 0, zoneIdx: 0,
          oculi: 0, chestsOpened: 0, defeated: 0,
          goalUnlocked: false, goalX: 4680,
          chat: { speaker: 'PAIMON', text: ADV_ZONES[0].line, t: 4.0 },
          trails: [],
          plats, updrafts, waypoints, chests, pickups, mobs, boss
        };
        setAdvStageBg(0);
        syncAdvHud();
      }

      function advJump() {
        if (!adv || !running || mode !== 'adventure') return;
        if (adv.jumpsLeft > 0) {
          const isDouble = !adv.onGround;
          adv.vy = isDouble ? 535 : 595;
          adv.onGround = false;
          adv.jumpsLeft--;
          playGiUi('type', 0.22, isDouble ? 1.28 : 0.98);
          if (isDouble) {
            emitPopSparks(adv.px - adv.camX, (H - 108) - adv.py, '#5eead4', 8);
          }
        }
      }

      function advSlash() {
        if (!adv || !running || mode !== 'adventure' || adv.slashCd > 0) return;
        adv.slashT = 0.22;
        adv.slashCd = 0.29;
        adv.slashHitIds.clear();
        hub.playTone(540, 0.08, 'triangle', 0.055, 220);
        const sx = adv.px - adv.camX + adv.facing * 44;
        const sy = (H - 108) - adv.py - 34;
        emitPopSparks(sx, sy, '#fef08a', 6);
      }

      function advDash() {
        if (!adv || !running || mode !== 'adventure' || adv.dashCd > 0) return;
        adv.dashT = 0.2;
        adv.dashCd = 1.05;
        adv.invuln = Math.max(adv.invuln, 0.28);
        adv.vx = adv.facing * 640;
        adv.vy = Math.max(adv.vy, 60);
        playGiUi('tab', 0.26, 1.32);
        emitPopSparks(adv.px - adv.camX, (H - 108) - adv.py - 30, '#5eead4', 12);
      }

      function toggleAdvTwin() {
        advTwin = advTwin === 'aether' ? 'lumine' : 'aether';
        try { localStorage.setItem(TWIN_KEY, advTwin); } catch {}
        if (advTwinHud) advTwinHud.textContent = advTwin === 'aether' ? 'AETHER' : 'LUMINE';
        playGiUi('tab', 0.22, 1.12);
        if (adv && running) {
          setAdvChat('PAIMON', `Switched to ${advTwin === 'aether' ? 'Aether' : 'Lumine'}! Onward!`, 2.0);
        }
      }
      if (advTwinHud) advTwinHud.addEventListener('click', toggleAdvTwin);

      if (advPad) {
        advPad.querySelectorAll('[data-apad]').forEach((btn) => {
          const act = btn.getAttribute('data-apad');
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault(); e.stopPropagation();
            if (act === 'left' || act === 'right') advPads[act] = true;
            else if (act === 'jump') advJump();
            else if (act === 'slash') advSlash();
            else if (act === 'dash') advDash();
            btn.classList.add('is-down');
          });
          const rel = () => {
            if (act === 'left' || act === 'right') advPads[act] = false;
            btn.classList.remove('is-down');
          };
          btn.addEventListener('pointerup', rel);
          btn.addEventListener('pointerleave', rel);
          btn.addEventListener('pointercancel', rel);
        });
      }

      function damageAdvPlayer(pushDir) {
        if (!adv || adv.invuln > 0) return;
        adv.hp = Math.max(0, adv.hp - 1);
        adv.invuln = 1.25;
        adv.vx = pushDir * 290;
        adv.vy = 320;
        combo = 0;
        hub.playTone(170, 0.16, 'sawtooth', 0.06, 95);
        hub.spawnPop(uiLayer, adv.px - adv.camX, (H - 108) - adv.py - 72, '-1 HEART', '#fca5a5', 17);
        setAdvChat('PAIMON', 'Hey! Watch out, Traveler! Grab a Sweet Madame to heal!', 2.5);
        syncAdvHud();
        syncHud();
        if (adv.hp <= 0) {
          if (adv.revives > 0) {
            adv.revives--;
            adv.hp = 4;
            adv.px = adv.cpX;
            adv.py = 40;
            adv.vx = 0; adv.vy = 0;
            adv.invuln = 2.0;
            syncAdvHud();
            hub.spawnPop(uiLayer, W * 0.5, H * 0.36, 'WAYPOINT REVIVE!', '#5eead4', 22);
            setAdvChat('PAIMON', 'Phew! Teleported back to the last Waypoint safely!', 3.0);
          } else {
            finishGame('KO');
          }
        }
      }

      function updateAdventure(dt) {
        if (!adv) return;
        const groundY = H - 108;
        if (adv.invuln > 0) adv.invuln = Math.max(0, adv.invuln - dt);
        if (adv.slashT > 0) adv.slashT = Math.max(0, adv.slashT - dt);
        if (adv.slashCd > 0) adv.slashCd = Math.max(0, adv.slashCd - dt);
        if (adv.dashT > 0) adv.dashT = Math.max(0, adv.dashT - dt);
        if (adv.dashCd > 0) adv.dashCd = Math.max(0, adv.dashCd - dt);
        if (adv.chat && adv.chat.t > 0) adv.chat.t -= dt;

        const moveDir = ((keysHeld['d'] || keysHeld['arrowright'] || advPads.right) ? 1 : 0)
                      - ((keysHeld['a'] || keysHeld['arrowleft'] || advPads.left) ? 1 : 0);
        if (moveDir !== 0 && adv.dashT <= 0) adv.facing = moveDir;
        if (adv.dashT > 0) {
          adv.trails.push({ x: adv.px, y: adv.py, life: 1 });
        } else {
          const targetVx = moveDir * 315;
          adv.vx += (targetVx - adv.vx) * Math.min(1, 14 * dt);
        }

        const prevPy = adv.py;
        adv.vy -= 1420 * dt;
        adv.px = Math.max(36, Math.min(ADV_WORLD_W - 44, adv.px + adv.vx * dt));
        adv.py += adv.vy * dt;
        adv.onGround = false;

        // One-way bouncy storybook platforms
        if (adv.vy <= 0) {
          for (const pl of adv.plats) {
            if (adv.px >= pl.x - 16 && adv.px <= pl.x + pl.w + 16 && prevPy >= pl.y - 6 && adv.py <= pl.y) {
              adv.py = pl.y;
              adv.vy = 0;
              adv.onGround = true;
              adv.jumpsLeft = 2;
              break;
            }
          }
        }
        // Main meadow ground
        if (adv.py <= ADV_GROUND_Y) {
          adv.py = ADV_GROUND_Y;
          adv.vy = 0;
          adv.onGround = true;
          adv.jumpsLeft = 2;
        }
        // Wind updraft currents boost you effortlessly up to high Anemoculi!
        for (const u of adv.updrafts) {
          if (Math.abs(adv.px - (u.x + u.w * 0.5)) < u.w * 0.52 && adv.py < 220) {
            adv.vy = Math.min(540, adv.vy + 1950 * dt);
            adv.jumpsLeft = 2;
            if (Math.random() < 0.25) emitPopSparks(adv.px - adv.camX, groundY - adv.py, '#99f6e4', 1);
          }
        }

        // Smooth camera tracking
        const desiredCam = Math.max(0, Math.min(ADV_WORLD_W - W, adv.px - W * 0.36));
        adv.camX += (desiredCam - adv.camX) * Math.min(1, 8 * dt);

        // Floating Paimon trails Traveler like a lively sidekick!
        const targetPaimX = adv.px - adv.facing * 64;
        const targetPaimY = adv.py + 76 + Math.sin(elapsed * 3.8) * 10;
        adv.paimX += (targetPaimX - adv.paimX) * Math.min(1, 5.2 * dt);
        adv.paimY += (targetPaimY - adv.paimY) * Math.min(1, 5.2 * dt);

        // Progressive stage transition (LV 1 -> LV 4!)
        let zIdx = 0;
        for (let i = ADV_ZONES.length - 1; i >= 0; i--) {
          if (adv.px >= ADV_ZONES[i].x0 - 40) { zIdx = i; break; }
        }
        if (zIdx !== adv.zoneIdx) {
          adv.zoneIdx = zIdx;
          const z = ADV_ZONES[zIdx];
          setAdvStageBg(zIdx);
          if (lvBanner) {
            lvBanner.textContent = `LV ${z.lv} · ${z.name}`;
            lvBanner.classList.add('is-show');
            clearTimeout(lvBannerT);
            lvBannerT = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 2200);
          }
          setAdvChat('PAIMON', z.line, 3.8);
          speakPaimon('chat', bubbleEl, z.line);
          syncAdvHud();
        }

        // Teleport Waypoint checkpoints
        for (const wp of adv.waypoints) {
          if (!wp.active && Math.abs(adv.px - wp.x) < 46 && adv.py < 90) {
            wp.active = true;
            adv.cpX = wp.x;
            adv.hp = Math.min(adv.maxHp, adv.hp + 1);
            score += 200;
            playGiUi('tab', 0.32, 1.18);
            emitPopSparks(wp.x - adv.camX, groundY - 58, '#7dd3fc', 18);
            hub.spawnPop(uiLayer, wp.x - adv.camX, groundY - 96, `CHECKPOINT +200`, '#7dd3fc', 17);
            setAdvChat('PAIMON', `${wp.name} unlocked! +1 Heart!`, 2.6);
            syncAdvHud();
            syncHud();
          }
        }

        // Treasure Chests (open by walking up or slashing!)
        for (const ch of adv.chests) {
          if (!ch.opened && Math.abs(adv.px - ch.x) < 48 && Math.abs(adv.py - ch.y) < 52) {
            ch.opened = true;
            adv.chestsOpened++;
            combo++; maxCombo = Math.max(maxCombo, combo);
            score += ch.pts;
            hub.playPluck(659.25, 0.14);
            hub.playPluck(880, 0.16);
            emitPopSparks(ch.x - adv.camX, groundY - ch.y - 26, '#fde047', 22);
            hub.spawnPop(uiLayer, ch.x - adv.camX, groundY - ch.y - 62, `CHEST +${ch.pts}`, '#fde047', 19);
            setAdvChat('PAIMON', 'Ooh, shiny treasure! Split the Mora with Paimon!', 2.6);
            syncAdvHud();
            syncHud();
          }
        }

        // Collectible Anemoculi, Primogems, Mora & Sweet Madames
        for (const pk of adv.pickups) {
          if (pk.got) continue;
          if (Math.abs(adv.px - pk.x) < 40 && Math.abs((adv.py + 34) - pk.y) < 42) {
            pk.got = true;
            const sx = pk.x - adv.camX, sy = groundY - pk.y;
            if (pk.kind === 'oculus') {
              adv.oculi++;
              combo++; maxCombo = Math.max(maxCombo, combo);
              score += 260;
              hub.playPluck(783.99, 0.14);
              emitPopSparks(sx, sy, '#5eead4', 16);
              hub.spawnPop(uiLayer, sx, sy - 18, `ANEMOCULUS +260`, '#5eead4', 16);
              if (adv.oculi === 12) setAdvChat('PAIMON', 'WHOA! All 12 Anemoculi collected!!', 3.2);
            } else if (pk.kind === 'primo') {
              combo++; maxCombo = Math.max(maxCombo, combo);
              score += 120;
              hub.playPluck(698.46, 0.09);
              emitPopSparks(sx, sy, '#bae6fd', 10);
              hub.spawnPop(uiLayer, sx, sy - 14, '+120', '#bae6fd', 14);
            } else if (pk.kind === 'sweet') {
              adv.hp = Math.min(adv.maxHp, adv.hp + 1);
              score += 100;
              hub.playPluck(587.33, 0.12);
              emitPopSparks(sx, sy, '#fda4af', 12);
              hub.spawnPop(uiLayer, sx, sy - 18, 'SWEET MADAME +1 HP', '#fda4af', 15);
            } else {
              score += 45;
              hub.playPluck(523.25, 0.06);
              emitPopSparks(sx, sy, '#fde68a', 6);
            }
            syncAdvHud();
            syncHud();
          }
        }

        // Sword slash hitbox
        const slashCx = adv.px + adv.facing * 56;
        const slashCy = adv.py + 34;

        // Patrol enemies
        adv.mobs.forEach((m, mi) => {
          if (!m.alive) return;
          if (m.hitT > 0) m.hitT = Math.max(0, m.hitT - dt);
          m.x += m.vx * dt;
          if (m.x < m.minX) { m.x = m.minX; m.vx = Math.abs(m.vx); }
          if (m.x > m.maxX) { m.x = m.maxX; m.vx = -Math.abs(m.vx); }
          const bob = m.kind.startsWith('slime') ? Math.abs(Math.sin(elapsed * 4.2 + m.ph)) * 20 : 0;

          // Slash hit
          if (adv.slashT > 0 && !adv.slashHitIds.has(mi) && Math.abs(slashCx - m.x) < 62 && Math.abs(slashCy - (m.y + bob + 28)) < 54) {
            adv.slashHitIds.add(mi);
            m.hp--;
            m.hitT = 0.2;
            m.x = Math.max(m.minX, Math.min(m.maxX, m.x + adv.facing * 26));
            const sx = m.x - adv.camX, sy = groundY - m.y - bob - 32;
            emitPopSparks(sx, sy, '#fef08a', 10);
            hub.playTone(420, 0.08, 'triangle', 0.06, 620);
            if (m.hp <= 0) {
              m.alive = false;
              adv.defeated++;
              combo++; maxCombo = Math.max(maxCombo, combo);
              const pts = m.pts + Math.min(120, combo * 12);
              score += pts;
              emitPopSparks(sx, sy, '#5eead4', 18);
              hub.spawnPop(uiLayer, sx, sy - 18, `+${pts}`, '#fde68a', 17);
              syncHud();
            }
            return;
          }

          // Mario/Adventure-Time playful stomp from above OR contact bump
          if (Math.abs(adv.px - m.x) < 34 && Math.abs(adv.py - (m.y + bob)) < 40) {
            if (adv.vy < -60 && adv.py > m.y + bob + 12) {
              adv.vy = 470;
              adv.jumpsLeft = 2;
              m.hp -= 2;
              m.hitT = 0.22;
              const sx = m.x - adv.camX, sy = groundY - m.y - bob - 32;
              hub.playTone(580, 0.09, 'triangle', 0.06, 820);
              if (m.hp <= 0) {
                m.alive = false;
                adv.defeated++;
                combo++; maxCombo = Math.max(maxCombo, combo);
                score += m.pts + 40;
                emitPopSparks(sx, sy, '#5eead4', 18);
                hub.spawnPop(uiLayer, sx, sy - 18, `STOMP +${m.pts + 40}`, '#5eead4', 16);
                syncHud();
              }
            } else if (adv.dashT <= 0) {
              damageAdvPlayer(adv.px < m.x ? -1 : 1);
            }
          }
        });

        // Large Anemo Slime King mini-boss at Mondstadt Festival Gate!
        const b = adv.boss;
        if (b && b.alive && adv.camX > 3460) {
          if (b.hitT > 0) b.hitT = Math.max(0, b.hitT - dt);
          b.hopCd -= dt;
          if (b.y <= 0 && b.hopCd <= 0) {
            b.vy = 520;
            b.vx = (adv.px < b.x ? -1 : 1) * (135 + (1 - b.hp / b.maxHp) * 90);
            b.hopCd = 1.9 - (1 - b.hp / b.maxHp) * 0.55;
            playGiUi('type', 0.24, 0.72);
          }
          b.vy -= 1180 * dt;
          b.x = Math.max(b.minX, Math.min(b.maxX, b.x + b.vx * dt));
          b.y += b.vy * dt;
          if (b.y <= 0) {
            if (b.vy < -280) {
              emitPopSparks(b.x - adv.camX, groundY, '#99f6e4', 14);
            }
            b.y = 0; b.vy = 0; b.vx *= 0.85;
          }
          // Slash boss
          if (adv.slashT > 0 && !adv.slashHitIds.has('boss') && Math.abs(slashCx - b.x) < 84 && Math.abs(slashCy - (b.y + 52)) < 76) {
            adv.slashHitIds.add('boss');
            b.hp--;
            b.hitT = 0.2;
            combo++; maxCombo = Math.max(maxCombo, combo);
            score += 90;
            emitPopSparks(b.x - adv.camX, groundY - b.y - 54, '#fde047', 12);
            hub.playTone(360, 0.1, 'triangle', 0.07, 680);
            syncAdvHud(); syncHud();
          }
          // Stomp boss
          if (b.alive && Math.abs(adv.px - b.x) < 56 && Math.abs(adv.py - b.y) < 62) {
            if (adv.vy < -60 && adv.py > b.y + 28) {
              adv.vy = 540; adv.jumpsLeft = 2;
              b.hp -= 2; b.hitT = 0.22;
              score += 140;
              emitPopSparks(b.x - adv.camX, groundY - b.y - 76, '#5eead4', 14);
              syncAdvHud(); syncHud();
            } else if (adv.dashT <= 0) {
              damageAdvPlayer(adv.px < b.x ? -1 : 1);
            }
          }
          if (b.hp <= 0 && b.alive) {
            b.alive = false;
            adv.goalUnlocked = true;
            const bonus = 1500 + adv.oculi * 100 + adv.hp * 120;
            score += bonus;
            emitPopSparks(b.x - adv.camX, groundY - 56, '#fde047', 38);
            emitPopSparks(b.x - adv.camX, groundY - 56, '#5eead4', 26);
            hub.spawnPop(uiLayer, b.x - adv.camX, groundY - 120, `SLIME KING DEFEATED! +${bonus}`, '#fde047', 22);
            setAdvChat('PAIMON', 'WE DID IT!! Step through the Mondstadt Festival Gate!', 5.0);
            speakPaimon('fish-rare', bubbleEl, 'Woohoo! You beat the Anemo Slime King! Welcome to Mondstadt!');
            syncAdvHud(); syncHud();
          }
        }
        // Update dash afterimages
        for (let i = adv.trails.length - 1; i >= 0; i--) {
          adv.trails[i].life -= dt * 5;
          if (adv.trails[i].life <= 0) adv.trails.splice(i, 1);
        }

        // Reached Mondstadt Festival Arch after defeating Slime King!
        if (adv.goalUnlocked && adv.px >= adv.goalX - 55) {
          score += Math.round(Math.max(0, timeLeft) * 18);
          finishGame('VICTORY');
        }
      }

      function drawAdvSprite(im, cx, bottomY, sz, flipX = false, tintFlash = false) {
        fx.save();
        fx.translate(cx, bottomY - sz * 0.5);
        if (flipX) fx.scale(-1, 1);
        if (tintFlash) fx.filter = 'brightness(2.2)';
        if (im && im.complete && im.naturalWidth > 0) {
          fx.drawImage(im, -sz * 0.5, -sz * 0.5, sz, sz);
        } else {
          fx.fillStyle = '#fde68a';
          fx.beginPath(); fx.arc(0, 0, sz * 0.36, 0, Math.PI * 2); fx.fill();
        }
        fx.restore();
      }

      function drawAdventure() {
        if (!adv) return;
        const groundY = H - 108;
        const camX = adv.camX;
        const zone = ADV_ZONES[adv.zoneIdx] || ADV_ZONES[0];

        // Adventure-Time-style soft rolling painted parallax hills (bold warm storybook outlines!)
        fx.save();
        fx.fillStyle = 'rgba(20, 48, 42, 0.38)';
        fx.beginPath();
        fx.moveTo(0, groundY);
        for (let sx = -40; sx <= W + 80; sx += 80) {
          const wx = sx + camX * 0.28;
          const hy = groundY - 58 - Math.sin(wx * 0.0045) * 32 - Math.cos(wx * 0.009) * 14;
          fx.lineTo(sx, hy);
        }
        fx.lineTo(W, H); fx.lineTo(0, H); fx.closePath(); fx.fill();
        fx.restore();

        // Wind updraft swirls
        for (const u of adv.updrafts) {
          const ux = u.x - camX;
          if (ux < -120 || ux > W + 120) continue;
          const ug = fx.createLinearGradient(0, groundY - 230, 0, groundY);
          ug.addColorStop(0, 'rgba(94,234,212,0)');
          ug.addColorStop(1, 'rgba(94,234,212,0.28)');
          fx.fillStyle = ug;
          fx.fillRect(ux, groundY - 230, u.w, 230);
          fx.strokeStyle = 'rgba(153,246,228,0.68)';
          fx.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            const ry = groundY - ((elapsed * 145 + k * 75) % 210);
            fx.beginPath();
            fx.ellipse(ux + u.w * 0.5, ry, u.w * 0.38, 6, 0, 0, Math.PI * 2);
            fx.stroke();
          }
        }

        // Foreground storybook inked meadow floor
        fx.save();
        fx.fillStyle = zone.soil;
        fx.fillRect(0, groundY + 14, W, H - groundY);
        fx.fillStyle = zone.grass;
        fx.fillRect(0, groundY, W, 20);
        // Cute rounded grass tufts & flowers
        fx.strokeStyle = zone.ink;
        fx.lineWidth = 3.2;
        fx.beginPath(); fx.moveTo(0, groundY); fx.lineTo(W, groundY); fx.stroke();
        const startTuft = Math.floor(camX / 96) * 96;
        for (let tx = startTuft; tx < camX + W + 96; tx += 96) {
          const sx = tx - camX;
          fx.fillStyle = '#47a960';
          fx.beginPath();
          fx.arc(sx + 18, groundY + 20, 12, 0, Math.PI);
          fx.arc(sx + 54, groundY + 20, 9, 0, Math.PI);
          fx.fill();
          if (tx % 192 === 0) {
            // Tiny Windwheel / Sweet Flower accent
            fx.fillStyle = '#fef08a';
            fx.beginPath(); fx.arc(sx + 74, groundY - 8, 4.5, 0, Math.PI * 2); fx.fill();
            fx.fillStyle = '#ffffff';
            fx.beginPath(); fx.arc(sx + 74, groundY - 8, 2, 0, Math.PI * 2); fx.fill();
          }
        }
        fx.restore();

        // Storybook inked floating platforms
        for (const pl of adv.plats) {
          const sx = pl.x - camX;
          if (sx + pl.w < -20 || sx > W + 20) continue;
          const sy = groundY - pl.y;
          fx.save();
          fx.fillStyle = 'rgba(0,0,0,0.28)';
          fx.beginPath(); fx.roundRect(sx + 4, sy + 6, pl.w, pl.h, 11); fx.fill();
          fx.fillStyle = pl.stone ? '#94a3b8' : zone.soil;
          fx.strokeStyle = zone.ink;
          fx.lineWidth = 3;
          fx.beginPath(); fx.roundRect(sx, sy, pl.w, pl.h, 10); fx.fill(); fx.stroke();
          fx.fillStyle = pl.stone ? '#e2e8f0' : zone.grass;
          fx.beginPath(); fx.roundRect(sx + 1, sy + 1, pl.w - 2, 10, [9, 9, 3, 3]); fx.fill();
          fx.restore();
        }

        // Teleport Waypoints
        for (const wp of adv.waypoints) {
          const sx = wp.x - camX;
          if (sx < -80 || sx > W + 80) continue;
          if (wp.active) {
            const g = fx.createRadialGradient(sx, groundY - 46, 6, sx, groundY - 46, 56);
            g.addColorStop(0, 'rgba(125,211,252,0.52)');
            g.addColorStop(1, 'rgba(125,211,252,0)');
            fx.fillStyle = g;
            fx.beginPath(); fx.arc(sx, groundY - 46, 56, 0, Math.PI * 2); fx.fill();
          }
          drawAdvSprite(advImgs.waypoint, sx, groundY + 4, 72, false, false);
          fx.fillStyle = wp.active ? '#bae6fd' : '#e2e8f0';
          fx.font = '800 9px monospace'; fx.textAlign = 'center';
          fx.fillText(wp.active ? 'SAVED' : 'WAYPOINT', sx, groundY - 72);
        }

        // Mondstadt Festival Finish Arch
        const gx = adv.goalX - camX;
        if (gx > -120 && gx < W + 120) {
          fx.save();
          fx.strokeStyle = adv.goalUnlocked ? '#fde047' : 'rgba(255,255,255,0.45)';
          fx.lineWidth = 8;
          fx.beginPath();
          fx.moveTo(gx - 42, groundY); fx.lineTo(gx - 42, groundY - 125);
          fx.arc(gx, groundY - 125, 42, Math.PI, 0);
          fx.lineTo(gx + 42, groundY);
          fx.stroke();
          fx.fillStyle = adv.goalUnlocked ? '#fef08a' : '#cbd5e1';
          fx.font = '900 11px monospace'; fx.textAlign = 'center';
          fx.fillText(adv.goalUnlocked ? 'FESTIVAL GATE OPEN!' : 'DEFEAT SLIME KING', gx, groundY - 178);
          fx.restore();
        }

        // Treasure Chests
        for (const ch of adv.chests) {
          const sx = ch.x - camX;
          if (sx < -60 || sx > W + 60) continue;
          const sy = groundY - ch.y;
          fx.save();
          if (ch.opened) fx.globalAlpha = 0.42;
          else {
            const cg = fx.createRadialGradient(sx, sy - 22, 4, sx, sy - 22, 34);
            cg.addColorStop(0, 'rgba(253,224,71,0.45)');
            cg.addColorStop(1, 'rgba(253,224,71,0)');
            fx.fillStyle = cg;
            fx.beginPath(); fx.arc(sx, sy - 22, 34, 0, Math.PI * 2); fx.fill();
          }
          drawAdvSprite(advImgs.chest, sx, sy + 2, 48, false, false);
          fx.restore();
        }

        // Collectible Anemoculi, Primogems, Mora & Sweet Madames
        for (const pk of adv.pickups) {
          if (pk.got) continue;
          const sx = pk.x - camX;
          if (sx < -50 || sx > W + 50) continue;
          const sy = groundY - pk.y + Math.sin(elapsed * 3.8 + pk.ph) * 6;
          if (pk.kind === 'oculus') {
            const og = fx.createRadialGradient(sx, sy, 4, sx, sy, 28);
            og.addColorStop(0, 'rgba(94,234,212,0.68)');
            og.addColorStop(1, 'rgba(94,234,212,0)');
            fx.fillStyle = og;
            fx.beginPath(); fx.arc(sx, sy, 28, 0, Math.PI * 2); fx.fill();
            drawAdvSprite(advImgs.anemoculus, sx, sy + 20, 40);
          } else if (pk.kind === 'primo') {
            drawAdvSprite(advImgs.primo, sx, sy + 14, 28);
          } else if (pk.kind === 'sweet') {
            drawAdvSprite(advImgs.sweet, sx, sy + 17, 34);
          } else {
            drawAdvSprite(advImgs.mora, sx, sy + 12, 24);
          }
        }

        // Enemies (bouncy Slimes & patrolling Hilichurls)
        for (const m of adv.mobs) {
          if (!m.alive) continue;
          const sx = m.x - camX;
          if (sx < -80 || sx > W + 80) continue;
          const bob = m.kind.startsWith('slime') ? Math.abs(Math.sin(elapsed * 4.2 + m.ph)) * 20 : 0;
          fx.fillStyle = 'rgba(0,0,0,0.32)';
          fx.beginPath(); fx.ellipse(sx, groundY - m.y + 1, m.sz * 0.38, 6, 0, 0, Math.PI * 2); fx.fill();
          drawAdvSprite(advImgs[m.kind] || advImgs.slimeWind, sx, groundY - m.y - bob + 4, m.sz, m.vx < 0, m.hitT > 0);
          if (m.hp < m.maxHp) {
            fx.fillStyle = 'rgba(0,0,0,0.6)';
            fx.fillRect(sx - 20, groundY - m.y - bob - m.sz - 8, 40, 5);
            fx.fillStyle = '#f87171';
            fx.fillRect(sx - 19, groundY - m.y - bob - m.sz - 7, 38 * (m.hp / m.maxHp), 3);
          }
        }

        // Large Anemo Slime King mini-boss!
        const b = adv.boss;
        if (b && b.alive) {
          const bx = b.x - camX;
          if (bx > -140 && bx < W + 140) {
            fx.fillStyle = 'rgba(0,0,0,0.38)';
            fx.beginPath(); fx.ellipse(bx, groundY + 2, 52 * Math.max(0.5, 1 - b.y / 380), 10, 0, 0, Math.PI * 2); fx.fill();
            drawAdvSprite(advImgs.slimeBig, bx, groundY - b.y + 8, b.sz, b.vx < 0, b.hitT > 0);
            // Tiny golden storybook king crown!
            const cy = groundY - b.y - b.sz + 14;
            fx.fillStyle = '#fde047';
            fx.strokeStyle = '#1e293b'; fx.lineWidth = 2.5;
            fx.beginPath();
            fx.moveTo(bx - 18, cy); fx.lineTo(bx - 14, cy - 16); fx.lineTo(bx - 5, cy - 7);
            fx.lineTo(bx, cy - 20); fx.lineTo(bx + 5, cy - 7); fx.lineTo(bx + 14, cy - 16);
            fx.lineTo(bx + 18, cy); fx.closePath(); fx.fill(); fx.stroke();
          }
        }

        // Dash Anemo afterimage trails
        for (const tr of adv.trails) {
          fx.save();
          fx.globalAlpha = tr.life * 0.35;
          fx.fillStyle = '#5eead4';
          fx.beginPath(); fx.arc(tr.x - camX, groundY - tr.y - 34, 26, 0, Math.PI * 2); fx.fill();
          fx.restore();
        }

        // Floating Paimon Companion beside Traveler!
        const pmx = adv.paimX - camX;
        const pmy = groundY - adv.paimY;
        const pg = fx.createRadialGradient(pmx, pmy - 20, 4, pmx, pmy - 20, 32);
        pg.addColorStop(0, 'rgba(254,240,138,0.42)');
        pg.addColorStop(1, 'rgba(254,240,138,0)');
        fx.fillStyle = pg;
        fx.beginPath(); fx.arc(pmx, pmy - 20, 32, 0, Math.PI * 2); fx.fill();
        drawAdvSprite(advImgs.paimon, pmx, pmy + 10, 48, adv.facing < 0);

        // Traveler (Aether or Lumine official circular cutout portrait badge + bold storybook cape & boots!)
        const tx = adv.px - camX;
        const ty = groundY - adv.py;
        const walkBob = adv.onGround && Math.abs(adv.vx) > 25 ? Math.abs(Math.sin(elapsed * 14)) * 6 : 0;
        const blink = adv.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0;
        fx.save();
        if (blink) fx.globalAlpha = 0.5;
        // Ground shadow
        fx.fillStyle = 'rgba(0,0,0,0.36)';
        fx.beginPath(); fx.ellipse(tx, groundY - Math.max(0, 0) + 1, adv.onGround ? 24 : 14, 6, 0, 0, Math.PI * 2); fx.fill();
        // Storybook gold-inked scarf/body silhouette under official portrait avatar
        const scarfCol = advTwin === 'aether' ? '#f5d061' : '#e0f2fe';
        const tunicCol = advTwin === 'aether' ? '#2c2620' : '#f8fafc';
        fx.fillStyle = scarfCol;
        fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.6;
        fx.beginPath();
        fx.moveTo(tx - adv.facing * 8, ty - 28 - walkBob);
        fx.quadraticCurveTo(tx - adv.facing * 32, ty - 22 - walkBob + Math.sin(elapsed * 10) * 5, tx - adv.facing * 38, ty - 8 - walkBob);
        fx.lineTo(tx - adv.facing * 12, ty - 14 - walkBob);
        fx.closePath(); fx.fill(); fx.stroke();
        // Legs step animation
        const stride = adv.onGround && Math.abs(adv.vx) > 25 ? Math.sin(elapsed * 14) * 9 : 0;
        fx.strokeStyle = '#1b1917'; fx.lineWidth = 6; fx.lineCap = 'round';
        fx.beginPath(); fx.moveTo(tx - 7, ty - 18 - walkBob); fx.lineTo(tx - 7 + stride, ty - 2); fx.stroke();
        fx.beginPath(); fx.moveTo(tx + 7, ty - 18 - walkBob); fx.lineTo(tx + 7 - stride, ty - 2); fx.stroke();
        // Rounded torso
        fx.fillStyle = tunicCol; fx.lineWidth = 2.8;
        fx.beginPath(); fx.roundRect(tx - 15, ty - 34 - walkBob, 30, 20, 8); fx.fill(); fx.stroke();
        // Official Aether/Lumine portrait medallion (bold Adventure-Time ink ring!)
        const avR = 26;
        const avY = ty - 54 - walkBob;
        fx.save();
        fx.beginPath(); fx.arc(tx, avY, avR, 0, Math.PI * 2); fx.clip();
        fx.fillStyle = advTwin === 'aether' ? '#2a2216' : '#1e293b';
        fx.fillRect(tx - avR, avY - avR, avR * 2, avR * 2);
        const twinImg = advTwin === 'aether' ? advImgs.aether : advImgs.lumine;
        if (twinImg && twinImg.complete && twinImg.naturalWidth > 0) {
          fx.translate(tx, avY);
          if (adv.facing < 0) fx.scale(-1, 1);
          fx.drawImage(twinImg, -avR, -avR, avR * 2, avR * 2);
        }
        fx.restore();
        fx.strokeStyle = '#fde68a'; fx.lineWidth = 3.2;
        fx.beginPath(); fx.arc(tx, avY, avR, 0, Math.PI * 2); fx.stroke();
        fx.strokeStyle = '#1b1917'; fx.lineWidth = 2;
        fx.beginPath(); fx.arc(tx, avY, avR + 2, 0, Math.PI * 2); fx.stroke();

        // Dull Blade held/swung + luminous Anemo-gold slash crescent!
        fx.save();
        fx.translate(tx + adv.facing * 20, ty - 34 - walkBob);
        fx.scale(adv.facing, 1);
        const swingProg = adv.slashT > 0 ? (1 - adv.slashT / 0.22) : 0;
        const rot = adv.slashT > 0 ? (-1.3 + swingProg * 2.55) : -0.35;
        fx.rotate(rot);
        if (advImgs.blade && advImgs.blade.complete && advImgs.blade.naturalWidth > 0) {
          fx.drawImage(advImgs.blade, -6, -42, 42, 42);
        }
        fx.restore();
        if (adv.slashT > 0) {
          const p = adv.slashT / 0.22;
          fx.save();
          fx.translate(tx + adv.facing * 22, ty - 38 - walkBob);
          fx.scale(adv.facing, 1);
          fx.strokeStyle = `rgba(94, 234, 212, ${(p * 0.92).toFixed(2)})`;
          fx.lineWidth = 10 * p;
          fx.lineCap = 'round';
          fx.beginPath(); fx.arc(0, 0, 52, -1.15, 0.95); fx.stroke();
          fx.strokeStyle = `rgba(254, 240, 138, ${p.toFixed(2)})`;
          fx.lineWidth = 4 * p;
          fx.beginPath(); fx.arc(0, 0, 56, -0.95, 0.78); fx.stroke();
          fx.restore();
        }
        fx.restore();

        // Floating Comic Speech Bubble above Paimon!
        if (adv.chat && adv.chat.t > 0) {
          const text = adv.chat.text;
          fx.save();
          fx.font = '700 11px system-ui, sans-serif';
          const tw = Math.min(250, fx.measureText(text).width + 22);
          const bx = Math.max(12, Math.min(W - tw - 12, pmx - tw * 0.5));
          const by = Math.max(72, pmy - 76);
          fx.globalAlpha = Math.min(1, adv.chat.t * 2);
          fx.fillStyle = '#fffdf5';
          fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.4;
          fx.beginPath(); fx.roundRect(bx, by, tw, 30, 12); fx.fill(); fx.stroke();
          fx.fillStyle = '#1b1917';
          fx.textAlign = 'center'; fx.textBaseline = 'middle';
          const clip = text.length > 42 ? text.slice(0, 41) + '...' : text;
          fx.fillText(clip, bx + tw * 0.5, by + 15);
          fx.restore();
        }
      }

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
        const isAdv = mode === 'adventure';
        bowImg.hidden = mode !== 'balloons';
        fishUi.hidden = mode !== 'fishing' || !running;
        fishTray.hidden = mode !== 'fishing';
        lyreKeysEl.hidden = mode !== 'lyre';
        ventiStage.hidden = mode !== 'lyre';
        if (advHud) advHud.hidden = !isAdv;
        if (advPad) advPad.hidden = !isAdv || !running;
        if (advBossBar) advBossBar.hidden = true;
        const pBuddy = viewport.querySelector('.mg-paimon-buddy');
        if (pBuddy) pBuddy.hidden = isAdv && running;
        if (floatMesh) floatMesh.visible = mode === 'fishing';
        if (lyreHighwayGroup) lyreHighwayGroup.visible = mode === 'lyre';

        if (camera) {
          if (mode === 'balloons') { camera.position.set(0, 4.4, 15.5); camera.lookAt(0, 3.2, -10); }
          else if (mode === 'fishing') { camera.position.set(0, 2.8, 10.5); camera.lookAt(0, -1.6, -4); }
          else if (mode === 'lyre') { camera.position.set(0, 7.6, 13.8); camera.lookAt(0, 0.4, -4); }
          else { camera.position.set(0, 4.6, 16); camera.lookAt(0, 3.5, -10); }
        }

        const hints = {
          adventure: 'A / D Walk · W / SPACE Jump (Double-Jump!) · J / Click Sword Slash · SHIFT / E Anemo Dash · Ride wind updrafts & stomp or slash Slimes!',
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
        if (advPad) advPad.hidden = true;
        if (advBossBar) advBossBar.hidden = true;
        const pBuddy = viewport.querySelector('.mg-paimon-buddy');
        if (pBuddy) pBuddy.hidden = false;
        const best = hub.getBest(BEST_KEY(mode), 0);
        const titles = {
          adventure: ['Teyvat Adventure · Traveler & Paimon', 'Classic storybook side-scrolling exploration! Journey alongside Paimon across Starfell Lake, Windrise, Cider Lake Bridge & Mondstadt Gate. Collect 12 Anemoculi, crack treasure chests, activate Waypoints & defeat the Anemo Slime King!'],
          balloons: ['Windblume Balloons · v1.4 / v3.5 Event', 'Inspired by Invitation of Windblume & Windblume’s Breath. Pop official Anemo, Hydro, Cryo & Electro Slimes + Primogems! Starts gentle at LV 1 and ramps to LV 5 Festival Fever. Dodge Pyro Slimes (−60 pts).'],
          fishing: ['Teyvat Fishing · Lunar Realm Event', 'Cider Lake & Starfell Lake archive challenge. Hold to keep the needle inside the golden zone and reel in 10 official Genshin Impact fish species! Starts easy at LV 1 and speeds up as you climb.'],
          lyre: ['Ballads of Breeze — Windsong Lyre', 'Iconic Windblume 3D rhythm highway with live Web Audio plucked harp strings across 3 songs!'],
          kitchen: ["Paimon's Sky Feast", 'Guide floating Paimon across the sunlit 3D Mondstadt sky to catch official dishes, Primogems & Intertwined Fates!']
        };
        const [t, desc] = titles[mode] || titles.adventure;
        panelEl.innerHTML = '';

        const heroRow = document.createElement('div');
        heroRow.className = 'mg-panel__hero';
        heroRow.appendChild(hub.makeImg(paimonSrc, 'Paimon'));
        if (mode === 'adventure') {
          heroRow.appendChild(hub.makeImg(advTwin === 'aether' ? ART.aether : ART.lumine, advTwin === 'aether' ? 'Aether' : 'Lumine'));
          heroRow.appendChild(hub.makeImg(ART.anemoculus, 'Anemoculus'));
        } else if (mode === 'balloons') heroRow.appendChild(hub.makeImg(ART.bow, 'Windblume Ode'));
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

        if (mode === 'adventure') {
          const twinRow = document.createElement('div');
          twinRow.className = 'mg-adv-twin-pick';
          [['aether', 'Play as Aether', ART.aether], ['lumine', 'Play as Lumine', ART.lumine]].forEach(([id, lbl, urls]) => {
            const tb = document.createElement('button');
            tb.type = 'button';
            tb.className = 'mg-song-btn' + (advTwin === id ? ' is-active' : '');
            tb.style.cssText = 'display:inline-flex;align-items:center;gap:8px;padding:6px 14px';
            const ti = hub.makeImg(urls, lbl);
            ti.style.cssText = 'width:26px;height:26px;border-radius:50%;object-fit:cover';
            tb.appendChild(ti);
            tb.appendChild(document.createTextNode(lbl));
            tb.addEventListener('click', () => {
              advTwin = id;
              try { localStorage.setItem(TWIN_KEY, id); } catch {}
              renderStartPanel(endSummary);
            });
            twinRow.appendChild(tb);
          });
          panelEl.appendChild(twinRow);
          const strip = document.createElement('div');
          strip.className = 'mg-panel__strip';
          [ART.dullBlade, ART.anemoculus, ART.chest, ART.waypoint, ART.slimes.bigWind, ART.hilichurl].forEach((u) => {
            strip.appendChild(hub.makeImg(u, 'Adventure Item'));
          });
          panelEl.appendChild(strip);
        } else if (mode === 'fishing') {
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

        if (mode === 'adventure') {
          roundDur = 150;
          timeLeft = 150;
          buildAdvWorld();
          if (advPad) advPad.hidden = false;
          if (lvBanner) {
            lvBanner.textContent = 'LV 1 · STARFELL LAKE';
            lvBanner.classList.add('is-show');
            clearTimeout(lvBannerT);
            lvBannerT = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 1800);
          }
          speakPaimon('greet', bubbleEl, ADV_ZONES[0].line);
        } else if (mode === 'balloons') {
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

      function finishGame(advOutcome = null) {
        running = false;
        const nb = hub.setBest(BEST_KEY(mode), score);
        if (score > 0) {
          // Schema-safe Supabase mode: map 'adventure' -> 'kitchen' with submode metadata so RLS check constraint always passes
          const dbMode = mode === 'adventure' ? 'kitchen' : mode;
          const dbMeta = mode === 'adventure' && adv
            ? { submode: 'adventure', twin: advTwin, oculi: adv.oculi, chests: adv.chestsOpened, outcome: advOutcome || 'TIME' }
            : (mode === 'fishing' ? { caught: caughtCount } : {});
          hub.recordScore('paimon', dbMode, Math.round(score), {
            combo: maxCombo,
            meta: dbMeta
          });
        }
        syncHud();
        const isRecord = score > 0 && Math.round(score) >= nb;
        let detail = `Saved as ${hub.getUsername()} · Max Combo: ${maxCombo}×`;
        if (mode === 'fishing') detail = `Saved as ${hub.getUsername()} · Fish Caught: ${caughtCount} · Streak: ${maxCombo}×`;
        if (mode === 'adventure' && adv) {
          detail = `${advTwin === 'aether' ? 'Aether' : 'Lumine'} & Paimon · Anemoculi: ${adv.oculi}/12 · Chests: ${adv.chestsOpened}/4 · Foes: ${adv.defeated}`;
        }
        const banner = advOutcome === 'VICTORY'
          ? 'MONDSTADT CLEARED!'
          : (advOutcome === 'KO' ? 'TRAVELER DOWN' : (isRecord ? 'NEW RECORD' : 'TIME UP'));
        speakPaimon(mode === 'fishing' ? (caughtCount >= 3 ? 'fish-rare' : 'fish-fail') : (advOutcome === 'VICTORY' || isRecord ? 'fish-rare' : 'chat'), bubbleEl, isRecord
          ? `New record: ${Math.round(score).toLocaleString()} points.`
          : `Run complete: ${Math.round(score).toLocaleString()} points.`);
        renderStartPanel({ banner, detail });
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
        if (e.target.closest('button, .mg-screen, .mg-paimon-buddy__img, .mg-adv-pad')) return;
        pointerDown = true;
        bowCharge = 0;
        const r = viewport.getBoundingClientRect();
        mouseX = e.clientX - r.left;
        mouseY = e.clientY - r.top;
        if (mode === 'balloons' && running) fireArrow(mouseX, mouseY, false);
        else if (mode === 'adventure' && running) advSlash();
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
        if (mode === 'adventure' && running) {
          if ((k === ' ' || k === 'w' || k === 'arrowup') && !e.repeat) { e.preventDefault(); advJump(); }
          else if ((k === 'j' || k === 'x' || k === 'f') && !e.repeat) { e.preventDefault(); advSlash(); }
          else if ((k === 'shift' || k === 'e' || k === 'k') && !e.repeat) { e.preventDefault(); advDash(); }
          else if (k === 'arrowleft' || k === 'arrowright') e.preventDefault();
          return;
        }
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

        if (mode === 'adventure' && !adv) buildAdvWorld();
        if (running) {
          timeLeft -= dt;
          if (mode !== 'adventure') updateLevel(false);
          if (timeLeft <= 0) {
            timeLeft = 0;
            finishGame();
          } else if (mode === 'adventure') {
            updateAdventure(dt);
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

        if (mode === 'adventure' && adv) drawAdventure();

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
