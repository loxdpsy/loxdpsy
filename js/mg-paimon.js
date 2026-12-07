/* ============================================================================
   js/mg-paimon.js — #genshin "Paimon Quest" Roguelite Survivor Adventure
   PR #62: Single focused game mode (all legacy mini-games removed per user
   request). Original implementation inspired by Paimon Quest & storybook
   Adventure Time–style Mondstadt exploration with:
     - 8 playable official Genshin characters (1 Main + up to 3 Support party)
     - Floating Paimon companion w/ official EN voice-overs & comic bubbles
     - Real Teyvat Elemental Reactions (Vaporize, Melt, Frozen, Overloaded,
       Superconduct, Electro-Charged, Swirl)
     - Roguelite Level-Up Draft (Pick 1 of 3 3-star / 4-star / 5-star cards)
     - Scrolling sunlit Mondstadt meadow, Precious Chests, escalating hordes,
       Large Anemo Slime King mini-boss & Abyss Herald boss encounter
   100% live-verified official HoYoverse / Genshin Wiki renders. Zero emojis.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const U = hub.giUrls;
  const WIKI = 'https://static.wikia.nocookie.net/gensin-impact/images/';

  const ART = {
    backdrop: [
      WIKI + 'a/a6/Windrise.png/revision/latest/scale-to-width-down/1200?cb=20220628025621',
      WIKI + '4/4b/Starfell_Lake.png/revision/latest/scale-to-width-down/1200?cb=20220626162335',
      WIKI + 'd/d6/Mondstadt_City.png/revision/latest/scale-to-width-down/1200?cb=20240428102244'
    ],
    anemoculus: [WIKI + '5/58/Item_Anemoculus.png/revision/latest?cb=20201119033235'],
    chest:      [WIKI + 'f/f8/Common_Chest.png/revision/latest/scale-to-width-down/320?cb=20210614041434'],
    primo:      [WIKI + 'd/d4/Item_Primogem.png/revision/latest?cb=20201117071158', ...U('UI_ItemIcon_201')],
    mora:       [WIKI + '8/84/Item_Mora.png/revision/latest?cb=20210106073715', ...U('UI_ItemIcon_202')],
    sweet:      [WIKI + '1/12/Item_Sweet_Madame.png/revision/latest?cb=20210415134415', ...U('UI_ItemIcon_108012')],
    blade:      [WIKI + '2/2f/Weapon_Dull_Blade.png/revision/latest?cb=20201119235841'],
    waypoint:   [WIKI + 'a/a5/Teleport_Waypoint_Unlocked.png/revision/latest?cb=20250724143911'],
    enemies: {
      wind:    [WIKI + 'e/e9/Enemy_Anemo_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606154935', ...U('UI_MonsterIcon_Slime_Wind_02')],
      water:   [WIKI + '7/73/Enemy_Hydro_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606154910', ...U('UI_MonsterIcon_Slime_Water_02')],
      fire:    [WIKI + '4/40/Enemy_Pyro_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606154900', ...U('UI_MonsterIcon_Slime_Fire_02')],
      ice:     [WIKI + '1/14/Enemy_Cryo_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606155108', ...U('UI_MonsterIcon_Slime_Ice_02')],
      elec:    [WIKI + 'a/a6/Enemy_Electro_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606154946', ...U('UI_MonsterIcon_Slime_Electric_02')],
      hili:    [WIKI + '0/0a/Enemy_Hilichurl.png/revision/latest/scale-to-width-down/360?cb=20260606155806', ...U('UI_MonsterIcon_Hili_None_01')],
      bigWind: [WIKI + '3/36/Enemy_Large_Anemo_Slime.png/revision/latest/scale-to-width-down/420', WIKI + 'e/e9/Enemy_Anemo_Slime.png/revision/latest/scale-to-width-down/320?cb=20260606154935'],
      herald:  [WIKI + 'f/f2/Enemy_Abyss_Herald_-_Wicked_Torrents.png/revision/latest/scale-to-width-down/420', ...U('UI_MonsterIcon_Abyss_Herald_Water')]
    }
  };

  const ELEM = {
    anemo:   { label: 'ANEMO',   col: '#5eead4', dark: '#0f766e' },
    pyro:    { label: 'PYRO',    col: '#fb923c', dark: '#c2410c' },
    hydro:   { label: 'HYDRO',   col: '#38bdf8', dark: '#0369a1' },
    cryo:    { label: 'CRYO',    col: '#a5f3fc', dark: '#0e7490' },
    electro: { label: 'ELECTRO', col: '#c084fc', dark: '#7e22ce' }
  };

  // 8 official Genshin characters (pick 1 Main + recruit up to 3 Supports in-run!)
  const ROSTER = [
    { id: 'aether',    name: 'Aether',    elem: 'anemo',   role: 'Palm Vortex · Piercing Wind Slash',     atkType: 'slash',   baseCd: 0.72, baseDmg: 22, urls: U('UI_AvatarIcon_PlayerBoy') },
    { id: 'lumine',    name: 'Lumine',    elem: 'anemo',   role: 'Gust Surge · Twin Starlight Gale',      atkType: 'bolt',    baseCd: 0.62, baseDmg: 19, urls: U('UI_AvatarIcon_PlayerGirl') },
    { id: 'xiangling', name: 'Xiangling', elem: 'pyro',    role: 'Pyronado · Orbiting Flame Spears',      atkType: 'orbit',   baseCd: 0.90, baseDmg: 24, urls: U('UI_AvatarIcon_Xiangling') },
    { id: 'kaeya',     name: 'Kaeya',     elem: 'cryo',    role: 'Glacial Waltz · Orbiting Icicles',      atkType: 'orbit',   baseCd: 0.95, baseDmg: 23, urls: U('UI_AvatarIcon_Kaeya') },
    { id: 'lisa',      name: 'Lisa',      elem: 'electro', role: 'Violet Arc · Chain Lightning Strikes',  atkType: 'chain',   baseCd: 1.05, baseDmg: 28, urls: U('UI_AvatarIcon_Lisa') },
    { id: 'barbara',   name: 'Barbara',   elem: 'hydro',   role: 'Melody Loop · Healing Wet Ring',        atkType: 'pulse',   baseCd: 1.55, baseDmg: 18, urls: U('UI_AvatarIcon_Barbara') },
    { id: 'fischl',    name: 'Fischl',    elem: 'electro', role: 'Oz Turret · Rapid Electro Feathers',    atkType: 'bolt',    baseCd: 0.56, baseDmg: 17, urls: U('UI_AvatarIcon_Fischl') },
    { id: 'xingqiu',   name: 'Xingqiu',   elem: 'hydro',   role: 'Raincutter · Piercing Hydro Swords',    atkType: 'volley',  baseCd: 0.88, baseDmg: 16, urls: U('UI_AvatarIcon_Xingqiu') }
  ];

  const BEST_KEY = 'loxdpsy_gi_mg_best_quest';
  const HERO_KEY = 'loxdpsy_pq_hero';

  function loadImg(urls) {
    const list = Array.isArray(urls) ? urls : [urls];
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.referrerPolicy = 'no-referrer';
    let i = 0;
    const step = () => { if (i < list.length) im.src = list[i++]; };
    im.onerror = step;
    step();
    return im;
  }

  function playUi(key, vol = 0.25, rate = 1.0) {
    if (!hub.isSfxOn()) return;
    if (window.GenshinSFX && typeof window.GenshinSFX.playReal === 'function') {
      try { window.GenshinSFX.playReal(key, vol, rate); return; } catch {}
    }
    hub.playTone(key === 'open' ? 620 : 760, 0.08, 'triangle', 0.045);
  }

  function speakPaimon(tag, lineText) {
    let spoken = lineText || '';
    if (hub.isSfxOn() && typeof window.__giPlayPaimonVoice === 'function') {
      try {
        const clip = window.__giPlayPaimonVoice(tag, { showToast: false, inLoader: false });
        if (clip && clip.line) spoken = clip.line;
      } catch {}
    }
    return spoken;
  }

  // Compute Teyvat Elemental Reaction when hitting an enemy with `inc` element
  function resolveReaction(aura, inc) {
    if (!aura || aura === inc) return null;
    const pair = [aura, inc].sort().join('+');
    if (pair === 'hydro+pyro')    return { name: 'VAPORIZE',        mult: 2.0, col: '#fb923c', fx: 'burst', rad: 56 };
    if (pair === 'cryo+pyro')     return { name: 'MELT',            mult: 2.0, col: '#fde047', fx: 'burst', rad: 58 };
    if (pair === 'cryo+hydro')    return { name: 'FROZEN',          mult: 1.3, col: '#67e8f9', fx: 'freeze', rad: 44 };
    if (pair === 'electro+pyro')  return { name: 'OVERLOADED',      mult: 1.65, col: '#f472b6', fx: 'aoe', rad: 112 };
    if (pair === 'cryo+electro')  return { name: 'SUPERCONDUCT',    mult: 1.45, col: '#c4b5fd', fx: 'aoe', rad: 105 };
    if (pair === 'electro+hydro') return { name: 'ELECTRO-CHARGED', mult: 1.45, col: '#a78bfa', fx: 'chain', rad: 155 };
    if (aura === 'anemo' || inc === 'anemo') {
      const spread = aura === 'anemo' ? inc : aura;
      return { name: 'SWIRL', mult: 1.5, col: '#5eead4', fx: 'swirl', spread, rad: 128 };
    }
    return null;
  }

  hub.register('paimon', {
    page: 'genshin',
    theme: 'paimon',
    desktopOnly: true,
    useThree: false,
    title: 'Paimon Quest',
    subtitle: 'MONDSTADT ROGUELITE SURVIVOR · ELEMENTAL PARTY & BOSSES',
    backLabel: 'BACK TO GENSHIN',
    loadingLabel: 'ENTERING MONDSTADT...',
    backdrop: ART.backdrop,
    modes: [
      { id: 'quest', label: 'Paimon Quest', icon: ART.anemoculus }
    ],
    mount(ctx) {
      const { viewport } = ctx;
      const paimonSrc = hub.getPaimonSrc();

      let selectedHeroId = 'aether';
      try {
        const s = localStorage.getItem(HERO_KEY);
        if (s && ROSTER.some((r) => r.id === s)) selectedHeroId = s;
      } catch {}

      viewport.innerHTML = `
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-ui">
          <!-- Top EXP Bar across entire screen (survivor roguelite style) -->
          <div class="mg-pq-xpbar" data-q="xpbar" hidden>
            <i data-q="xpfill"></i>
            <span data-q="xplbl">LV 1 · EXP 0 / 40</span>
          </div>

          <!-- Top HUD Cluster -->
          <div class="mg-pq-hud" data-q="hud" hidden>
            <div class="mg-pq-hud__left">
              <div class="mg-pq-hpbox">
                <div class="mg-pq-hpbox__bar"><i data-q="hpfill"></i></div>
                <span data-q="hptxt">HP 120 / 120</span>
              </div>
              <div class="mg-pq-party" data-q="party"></div>
            </div>
            <div class="mg-pq-hud__right">
              <div class="mg-pq-stat"><small>WAVE</small><strong data-q="wave">1</strong></div>
              <div class="mg-pq-stat"><small>TIME</small><strong data-q="time">00:00</strong></div>
              <div class="mg-pq-stat"><small>DEFEATED</small><strong data-q="kills">0</strong></div>
              <div class="mg-pq-stat"><small>REACTIONS</small><strong data-q="reacts">0</strong></div>
              <div class="mg-pq-stat"><small>SCORE</small><strong data-q="score">0</strong></div>
              <button type="button" class="mg-pq-pausebtn" data-q="bgm-btn" title="Toggle Mondstadt Wind-Lyre melody [M]">LYRE: OFF [M]</button>
              <button type="button" class="mg-pq-pausebtn" data-q="pause-btn">PAUSE [P]</button>
            </div>
          </div>

          <!-- Boss HP Bar -->
          <div class="mg-pq-boss" data-q="boss-bar" hidden>
            <span data-q="boss-name">LARGE ANEMO SLIME KING</span>
            <div><i data-q="boss-fill"></i></div>
          </div>

          <div class="mg-lv-banner" data-q="banner" aria-live="polite"></div>

          <!-- Bottom-right Elemental Skill & Burst Dock -->
          <div class="mg-pq-skills" data-q="skills" hidden>
            <button type="button" class="mg-pq-skbtn" data-sk="dash">
              <strong>SHIFT</strong>
              <small data-q="sk-dash">DASH</small>
            </button>
            <button type="button" class="mg-pq-skbtn is-elem" data-sk="e">
              <strong>E</strong>
              <small data-q="sk-e">SKILL</small>
            </button>
            <button type="button" class="mg-pq-skbtn is-burst" data-sk="q" disabled>
              <strong>Q</strong>
              <small data-q="sk-q">0%</small>
            </button>
          </div>

          <!-- Level-Up 3-Card Roguelite Draft Modal -->
          <div class="mg-pq-modal" data-q="draft" hidden>
            <div class="mg-pq-draft">
              <div class="mg-pq-draft__eyebrow" data-q="draft-eye">ADVENTURE RANK UP!</div>
              <h2 data-q="draft-title">Choose Your Upgrade</h2>
              <div class="mg-pq-cards" data-q="draft-cards"></div>
            </div>
          </div>

          <!-- Pause Modal -->
          <div class="mg-pq-modal" data-q="pause-modal" hidden>
            <div class="mg-pq-pause">
              <h2>QUEST PAUSED</h2>
              <p data-q="pause-meta">Wave 1 · Party 1/4</p>
              <div class="mg-pq-pause__acts">
                <button type="button" class="mg-paimon-btn" data-qa="resume">RESUME QUEST</button>
                <button type="button" class="mg-back-btn" data-qa="restart">RESTART</button>
                <button type="button" class="mg-back-btn" data-qa="menu">CHANGE HERO</button>
              </div>
            </div>
          </div>

          <div class="mg-foot-hint" data-q="hint">WASD / Arrows move (or hold-drag) · [E] Skill · [Q] Burst · [SHIFT] Dash · [1-3] Pick Boon · [M] Wind-Lyre · [P] Pause · [?] Keys</div>
        </div>

        <!-- Title / Party Select / Result Screen -->
        <div class="mg-screen" data-q="screen">
          <div class="mg-panel mg-pq-panel" data-q="panel"></div>
        </div>
      `;

      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-q="${k}"]`);

      const xpBar = q('xpbar'), xpFill = q('xpfill'), xpLbl = q('xplbl');
      const hudEl = q('hud'), hpFill = q('hpfill'), hpTxt = q('hptxt'), partyEl = q('party');
      const waveEl = q('wave'), timeEl = q('time'), killsEl = q('kills'), reactsEl = q('reacts'), scoreEl = q('score');
      const bossBar = q('boss-bar'), bossNameEl = q('boss-name'), bossFill = q('boss-fill');
      const bannerEl = q('banner'), skillsEl = q('skills');
      const skDashLbl = q('sk-dash'), skELbl = q('sk-e'), skQLbl = q('sk-q');
      const btnDash = skillsEl.querySelector('[data-sk="dash"]');
      const btnE = skillsEl.querySelector('[data-sk="e"]');
      const btnQ = skillsEl.querySelector('[data-sk="q"]');
      const draftModal = q('draft'), draftEye = q('draft-eye'), draftTitle = q('draft-title'), draftCards = q('draft-cards');
      const pauseModal = q('pause-modal'), pauseMeta = q('pause-meta');
      const screenEl = q('screen'), panelEl = q('panel');

      // Preload crisp official sprite images once
      const imgs = {
        paimon: loadImg([paimonSrc]),
        anemoculus: loadImg(ART.anemoculus),
        chest: loadImg(ART.chest),
        primo: loadImg(ART.primo),
        mora: loadImg(ART.mora),
        sweet: loadImg(ART.sweet),
        blade: loadImg(ART.blade),
        waypoint: loadImg(ART.waypoint),
        roster: {},
        enemies: {}
      };
      ROSTER.forEach((r) => { imgs.roster[r.id] = loadImg(r.urls); });
      Object.entries(ART.enemies).forEach(([k, u]) => { imgs.enemies[k] = loadImg(u); });

      let W = 1280, H = 720, dpr = 1;
      let destroyed = false, rafId = 0, lastTs = performance.now(), animT = 0;
      let state = 'menu'; // 'menu' | 'play' | 'draft' | 'paused' | 'over'
      let bannerTimer = null;
      let bgmOn = false, bgmStep = 0, bgmTimer = 0;
      const LYRE_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 329.63];
      const bgmBtn = q('bgm-btn');
      function toggleLyreBgm() {
        bgmOn = !bgmOn;
        if (bgmBtn) {
          bgmBtn.textContent = bgmOn ? 'LYRE: ON [M]' : 'LYRE: OFF [M]';
          bgmBtn.classList.toggle('is-on', bgmOn);
        }
        if (typeof window.__showKbdToast === 'function') {
          window.__showKbdToast(bgmOn ? 'WIND-LYRE MELODY · ON' : 'WIND-LYRE MELODY · OFF', bgmOn);
        }
      }
      if (bgmBtn) bgmBtn.addEventListener('click', toggleLyreBgm);
      let activeDraftFns = [];

      const keys = Object.create(null);
      let dragMove = false, dragOriginX = 0, dragOriginY = 0, dragCurX = 0, dragCurY = 0;

      // Wide painted Mondstadt meadow world radius
      const WORLD_R = 1650;
      let g = null;

      // Decorative persistent meadow flowers, pebbles, Windrise trees (deterministic seed)
      const props = [];
      for (let i = 0; i < 220; i++) {
        const a = (i * 2.399963) % (Math.PI * 2);
        const r = 130 + Math.sqrt(i / 220) * (WORLD_R - 160);
        const kind = i % 15 === 0 ? 'tree' : (i % 7 === 0 ? 'stone' : (i % 3 === 0 ? 'aster' : 'flower'));
        props.push({
          x: Math.cos(a) * r,
          y: Math.sin(a) * r,
          kind,
          sz: kind === 'tree' ? 42 + (i % 4) * 9 : (kind === 'stone' ? 16 + (i % 3) * 6 : 6 + (i % 3) * 2),
          col: kind === 'aster' ? '#f87171' : (i % 2 === 0 ? '#fef08a' : '#e0f2fe')
        });
      }

      const petals = Array.from({ length: 24 }, (_, i) => ({
        x: Math.random(), y: Math.random(),
        r: 2 + (i % 3) * 1.2,
        vx: 0.014 + (i % 4) * 0.005,
        vy: 0.011 + (i % 3) * 0.006,
        ph: i * 1.1
      }));

      function showBanner(text) {
        if (!bannerEl) return;
        bannerEl.textContent = text;
        bannerEl.classList.add('is-show');
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => { if (bannerEl) bannerEl.classList.remove('is-show'); }, 2200);
      }

      function fmtClock(sec) {
        const s = Math.max(0, Math.floor(sec));
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      }

      function createRun() {
        const hero = ROSTER.find((r) => r.id === selectedHeroId) || ROSTER[0];
        const spoken = speakPaimon('greet', `Ooh! ${hero.name} and Paimon are ready to explore Mondstadt!`);
        g = {
          hero,
          party: [{ spec: hero, rank: 1, cd: 0.25, isMain: true }],
          px: 0, py: 0, vx: 0, vy: 0, facing: 1,
          paimX: -54, paimY: -44,
          hp: 120, maxHp: 120, invuln: 0,
          atkMul: 1.0, spdMul: 1.0, hasteMul: 1.0, critRate: 0.14, magnetR: 118, armor: 0,
          lv: 1, xp: 0, xpNeed: 36,
          wave: 1, waveTimer: 0, runSec: 0,
          score: 0, kills: 0, reactions: 0, chestsOpened: 0, ascension: 0,
          burst: 0, cdDash: 0, dashT: 0, cdE: 0,
          spawnCd: 0.35, chestCd: 20,
          bossSpawned3: false, bossSpawned6: false,
          chat: { text: spoken || 'Let us find treasure & team up!', t: 3.8 },
          enemies: [],
          projs: [],
          orbs: [],
          chests: [],
          rings: [],
          bolts: [],
          sparks: [],
          pops: [],
          trails: [],
          slimeOrbit: 0
        };
        // Spawn 2 initial inviting Precious Chests nearby to reward exploration!
        g.chests.push({ x: 340, y: -180, opened: false });
        g.chests.push({ x: -380, y: 260, opened: false });
        renderPartyBadges();
        syncHud();
      }

      function renderPartyBadges() {
        if (!g || !partyEl) return;
        let html = '';
        for (let i = 0; i < 4; i++) {
          const m = g.party[i];
          if (m) {
            const el = ELEM[m.spec.elem];
            html += `<div class="mg-pq-slot is-filled" style="--el:${el.col}" title="${m.spec.name} (${el.label} · Lv.${m.rank})"><img data-pimg="${m.spec.id}" alt="${m.spec.name}" /><span>${m.rank}</span></div>`;
          } else {
            html += `<div class="mg-pq-slot"><span>+</span></div>`;
          }
        }
        partyEl.innerHTML = html;
        partyEl.querySelectorAll('[data-pimg]').forEach((im) => {
          const id = im.getAttribute('data-pimg');
          const sp = ROSTER.find((r) => r.id === id);
          if (!sp) return;
          let idx = 0;
          im.src = sp.urls[0];
          im.referrerPolicy = 'no-referrer';
          im.onerror = () => { idx++; if (idx < sp.urls.length) im.src = sp.urls[idx]; };
        });
      }

      function syncHud() {
        if (!g) return;
        const hpPct = Math.max(0, Math.min(100, (g.hp / g.maxHp) * 100));
        hpFill.style.width = `${hpPct.toFixed(1)}%`;
        hpTxt.textContent = `HP ${Math.ceil(g.hp)} / ${g.maxHp}`;
        const xpPct = Math.max(0, Math.min(100, (g.xp / g.xpNeed) * 100));
        xpFill.style.width = `${xpPct.toFixed(1)}%`;
        xpLbl.textContent = `LV ${g.lv} · EXP ${Math.floor(g.xp)} / ${g.xpNeed}`;
        waveEl.textContent = g.ascension > 0 ? `${g.wave} (A${g.ascension})` : String(g.wave);
        timeEl.textContent = fmtClock(g.runSec);
        killsEl.textContent = String(g.kills);
        reactsEl.textContent = String(g.reactions);
        scoreEl.textContent = Math.round(g.score).toLocaleString();

        btnDash.disabled = g.cdDash > 0;
        btnDash.classList.toggle('is-ready', g.cdDash <= 0);
        skDashLbl.textContent = g.cdDash > 0 ? `${g.cdDash.toFixed(1)}s` : 'DASH';

        btnE.disabled = g.cdE > 0;
        btnE.classList.toggle('is-ready', g.cdE <= 0);
        skELbl.textContent = g.cdE > 0 ? `${g.cdE.toFixed(1)}s` : 'SKILL';

        const qOk = g.burst >= 100;
        btnQ.disabled = !qOk;
        btnQ.classList.toggle('is-ready', qOk);
        skQLbl.textContent = qOk ? 'BURST!' : `${Math.floor(g.burst)}%`;

        const boss = g.enemies.find((e) => e.boss);
        if (boss) {
          bossBar.hidden = false;
          bossNameEl.textContent = boss.name;
          bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
        } else {
          bossBar.hidden = true;
        }
      }

      function addPop(x, y, text, col = '#ffffff', size = 14) {
        if (!g) return;
        if (g.pops.length > 65) g.pops.shift();
        g.pops.push({ x, y, vy: -52, text, col, size, life: 0.85, maxLife: 0.85 });
      }
      function addSparks(x, y, col, n = 8) {
        if (!g) return;
        for (let i = 0; i < n; i++) {
          if (g.sparks.length > 130) g.sparks.shift();
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * 165;
          g.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, r: 2.5 + Math.random() * 3.5, life: 0.48 });
        }
      }

      function damageEnemy(en, rawDmg, elem, knockX = 0, knockY = 0, allowReaction = true) {
        if (!g || en.dead) return;
        const isCrit = Math.random() < g.critRate;
        let dmg = rawDmg * g.atkMul * (isCrit ? 1.55 : 1.0) * (en.shredT > 0 ? 1.25 : 1.0);
        let col = (ELEM[elem] && ELEM[elem].col) || '#fef08a';

        if (allowReaction && elem) {
          const rx = resolveReaction(en.aura, elem);
          if (rx) {
            dmg *= rx.mult;
            g.reactions++;
            g.score += 55;
            en.aura = null;
            en.auraT = 0;
            addPop(en.x, en.y - en.r - 22, rx.name, rx.col, 13);
            g.rings.push({ x: en.x, y: en.y, r: 10, maxR: rx.rad, col: rx.col, life: 0.36 });
            addSparks(en.x, en.y, rx.col, 9);
            if (rx.fx === 'freeze') {
              en.freezeT = en.boss ? 0.65 : 2.2;
            } else if (rx.fx === 'aoe') {
              const aoeDmg = Math.round(rawDmg * 0.72 * g.atkMul);
              for (const other of g.enemies) {
                if (other !== en && !other.dead && Math.hypot(other.x - en.x, other.y - en.y) <= rx.rad) {
                  if (rx.name === 'SUPERCONDUCT') other.shredT = 4.5;
                  damageEnemy(other, aoeDmg, null, (other.x - en.x) * 1.4, (other.y - en.y) * 1.4, false);
                }
              }
            } else if (rx.fx === 'chain') {
              let hits = 0;
              for (const other of g.enemies) {
                if (other !== en && !other.dead && hits < 2 && Math.hypot(other.x - en.x, other.y - en.y) <= rx.rad) {
                  hits++;
                  g.bolts.push({ x1: en.x, y1: en.y, x2: other.x, y2: other.y, col: '#c084fc', life: 0.25 });
                  damageEnemy(other, Math.round(rawDmg * 0.6), null, 0, 0, false);
                }
              }
            } else if (rx.fx === 'swirl') {
              const sDmg = Math.round(rawDmg * 0.62 * g.atkMul);
              for (const other of g.enemies) {
                if (other !== en && !other.dead && Math.hypot(other.x - en.x, other.y - en.y) <= rx.rad) {
                  other.aura = rx.spread;
                  other.auraT = 4.5;
                  damageEnemy(other, sDmg, null, 0, 0, false);
                }
              }
            }
          } else {
            en.aura = elem;
            en.auraT = 4.8;
          }
        }

        const finalDmg = Math.max(1, Math.round(dmg));
        en.hp -= finalDmg;
        en.hitT = 0.14;
        if (!en.boss) {
          const d = Math.hypot(knockX, knockY) || 1;
          en.x += (knockX / d) * Math.min(18, Math.hypot(knockX, knockY) * 0.08);
          en.y += (knockY / d) * Math.min(18, Math.hypot(knockX, knockY) * 0.08);
        }
        addPop(en.x + (Math.random() - 0.5) * 14, en.y - en.r - 4, isCrit ? `${finalDmg}!` : String(finalDmg), isCrit ? '#fde047' : col, isCrit ? 16 : 12);

        if (en.hp <= 0) {
          en.dead = true;
          g.kills++;
          g.score += en.pts;
          g.burst = Math.min(100, g.burst + (en.boss ? 40 : 4.5));
          addSparks(en.x, en.y, col, en.boss ? 28 : 8);
          if (en.boss) {
            g.chests.push({ x: en.x, y: en.y, opened: false, bonus: true });
            showBanner(`${en.name} DEFEATED! +${en.pts}`);
            const line = speakPaimon('fish-rare', `Woohoo! We beat ${en.name}! Open the treasure chest!`);
            g.chat = { text: line || 'Open that boss chest!', t: 4.0 };
            if (en.isFinal) {
              g.ascension++;
              g.score += 1800;
            }
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2;
              g.orbs.push({ kind: 'primo', x: en.x + Math.cos(a) * 44, y: en.y + Math.sin(a) * 44, val: 28 });
            }
          } else {
            g.orbs.push({ kind: Math.random() < 0.08 ? 'sweet' : (Math.random() < 0.16 ? 'primo' : 'xp'), x: en.x, y: en.y, val: en.xp });
          }
        }
      }

      function findNearestEnemy(x, y, maxD = 520) {
        let best = null, bd = maxD;
        for (const e of g.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - x, e.y - y);
          if (d < bd) { bd = d; best = e; }
        }
        return best;
      }

      function spawnMonster(isBossKind = null) {
        if (!g) return;
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.max(W, H) * 0.54 + 65;
        const sx = Math.max(-WORLD_R + 60, Math.min(WORLD_R - 60, g.px + Math.cos(ang) * dist));
        const sy = Math.max(-WORLD_R + 60, Math.min(WORLD_R - 60, g.py + Math.sin(ang) * dist));
        const scale = 1 + (g.wave - 1) * 0.24 + g.ascension * 0.6;

        if (isBossKind === 'slimeKing') {
          g.enemies.push({
            kind: 'bigWind', name: 'LARGE ANEMO SLIME KING', boss: true, isFinal: false,
            x: sx, y: sy, r: 46, sz: 108,
            hp: Math.round(480 * scale), maxHp: Math.round(480 * scale),
            spd: 82, dmg: 22, pts: 1200, xp: 100,
            aura: 'anemo', auraT: 9, freezeT: 0, shredT: 0, hitT: 0, ph: 0, dead: false, slamCd: 3.4
          });
          showBanner('BOSS · LARGE ANEMO SLIME KING!');
          g.chat = { text: speakPaimon('fish-almost', 'Yikes! A giant Anemo Slime King! Keep moving!'), t: 3.8 };
          return;
        }
        if (isBossKind === 'herald') {
          g.enemies.push({
            kind: 'herald', name: 'ABYSS HERALD · WICKED TORRENTS', boss: true, isFinal: true,
            x: sx, y: sy, r: 44, sz: 112,
            hp: Math.round(820 * scale), maxHp: Math.round(820 * scale),
            spd: 102, dmg: 26, pts: 2400, xp: 180,
            aura: 'hydro', auraT: 9, freezeT: 0, shredT: 0, hitT: 0, ph: 0, dead: false, slamCd: 2.9
          });
          showBanner('FINAL BOSS · ABYSS HERALD!');
          g.chat = { text: speakPaimon('fish-almost', 'An Abyss Herald!! Combine your elemental bursts!'), t: 4.0 };
          return;
        }

        const pool = g.wave === 1
          ? ['wind', 'water', 'wind', 'elec']
          : (g.wave === 2 ? ['wind', 'water', 'elec', 'hili', 'fire'] : ['wind', 'water', 'fire', 'ice', 'elec', 'hili', 'hili']);
        const kind = pool[Math.floor(Math.random() * pool.length)];
        const isHili = kind === 'hili';
        const baseHp = isHili ? 46 : (kind === 'fire' || kind === 'ice' ? 36 : 26);
        const innAura = kind === 'fire' ? 'pyro' : (kind === 'water' ? 'hydro' : (kind === 'ice' ? 'cryo' : (kind === 'elec' ? 'electro' : null)));
        g.enemies.push({
          kind, boss: false,
          x: sx, y: sy,
          r: isHili ? 22 : 18,
          sz: isHili ? 56 : 44,
          hp: Math.round(baseHp * scale), maxHp: Math.round(baseHp * scale),
          spd: (isHili ? 86 : 74) + Math.min(48, g.wave * 6),
          dmg: isHili ? 14 : 10,
          pts: isHili ? 90 : 55,
          xp: isHili ? 18 : 11,
          aura: innAura, auraT: innAura ? 5 : 0,
          freezeT: 0, shredT: 0, hitT: 0,
          ph: Math.random() * 6.28, dead: false
        });
      }

      // Build 3 varied roguelite level-up cards (recruit companion, upgrade companion, stat artifact!)
      function openUpgradeDraft(title = 'Adventure Rank Up!', eyebrow = 'CHOOSE 1 OF 3 BOONS') {
        if (!g) return;
        state = 'draft';
        draftEye.textContent = eyebrow;
        draftTitle.textContent = title;

        const candidates = [];
        // Recruit new support companion if party < 4
        if (g.party.length < 4) {
          const owned = new Set(g.party.map((m) => m.spec.id));
          const avail = ROSTER.filter((r) => !owned.has(r.id)).sort(() => Math.random() - 0.5);
          avail.slice(0, 2).forEach((sp) => {
            const el = ELEM[sp.elem];
            candidates.push({
              rarity: 5,
              tag: `RECRUIT · ${el.label}`,
              name: sp.name,
              desc: `Join your party! ${sp.role}. Triggers ${el.label} reactions automatically.`,
              img: sp.urls,
              apply: () => {
                g.party.push({ spec: sp, rank: 1, cd: 0.2, isMain: false });
                renderPartyBadges();
                g.chat = { text: `${sp.name} joined the party! Try combo reactions!`, t: 3.0 };
              }
            });
          });
        }
        // Rank up an existing party member
        g.party.forEach((m) => {
          const el = ELEM[m.spec.elem];
          candidates.push({
            rarity: 4,
            tag: `TALENT LV.${m.rank + 1} · ${el.label}`,
            name: `${m.spec.name} Constellation`,
            desc: `Boosts ${m.spec.name}'s attack power by +32% and fires 15% faster.`,
            img: m.spec.urls,
            apply: () => {
              m.rank++;
              renderPartyBadges();
            }
          });
        });
        // Iconic Genshin artifacts / items
        candidates.push(
          { rarity: 4, tag: 'ARTIFACT · ATK',    name: "Gladiator's Finale",   desc: 'All party attacks & reactions deal +22% DMG.', img: ART.blade,      apply: () => { g.atkMul += 0.22; } },
          { rarity: 4, tag: 'ARTIFACT · CRIT',   name: 'Berserker Circlet',    desc: '+14% CRIT Rate across all characters & skills.', img: ART.primo,      apply: () => { g.critRate = Math.min(0.85, g.critRate + 0.14); } },
          { rarity: 3, tag: 'BOON · HASTE',      name: 'Anemo Resonance',      desc: '+15% Move Speed and +14% Attack Speed.',         img: ART.anemoculus, apply: () => { g.spdMul += 0.15; g.hasteMul += 0.14; } },
          { rarity: 3, tag: 'DISH · RECOVERY',   name: 'Sweet Madame Feast',   desc: 'Restore 55% HP immediately and gain +30 Max HP.',img: ART.sweet,      apply: () => { g.maxHp += 30; g.hp = Math.min(g.maxHp, g.hp + Math.round(g.maxHp * 0.55)); } },
          { rarity: 3, tag: 'GADGET · LOOT',     name: "Paimon's Treasure Bag",desc: '+55% EXP & Primogem pickup radius + 200 Score.', img: ART.mora,       apply: () => { g.magnetR += 65; g.score += 200; } }
        );

        const picks = candidates.sort(() => Math.random() - 0.5).slice(0, 3);
        draftCards.innerHTML = '';
        activeDraftFns = [];
        picks.forEach((pk, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `mg-pq-card is-r${pk.rarity}`;
          const im = hub.makeImg(pk.img, pk.name);
          const stars = '*'.repeat(pk.rarity).split('').map(() => '<i class="mg-pq-star"></i>').join('');
          const keyBadge = document.createElement('span');
          keyBadge.className = 'mg-pq-card__key';
          keyBadge.textContent = String(idx + 1);
          const meta = document.createElement('div');
          meta.className = 'mg-pq-card__body';
          meta.innerHTML = `<div class="mg-pq-card__top"><small>${pk.tag}</small><span class="mg-pq-stars">${stars}</span></div><strong>${pk.name}</strong><p>${pk.desc}</p>`;
          btn.append(keyBadge, im, meta);
          const choose = () => {
            activeDraftFns = [];
            pk.apply();
            playUi('open', 0.28, 1.18);
            draftModal.hidden = true;
            state = 'play';
            lastTs = performance.now();
            syncHud();
          };
          activeDraftFns.push(choose);
          btn.addEventListener('click', choose);
          draftCards.appendChild(btn);
        });
        playUi('tab', 0.3, 1.12);
        draftModal.hidden = false;
      }

      // Active skills: [SHIFT] Dash, [E] Main Hero Elemental Skill, [Q] Full Party Elemental Burst!
      function castDash() {
        if (!g || state !== 'play' || g.cdDash > 0) return;
        g.cdDash = 2.0;
        g.dashT = 0.22;
        g.invuln = Math.max(g.invuln, 0.34);
        playUi('tab', 0.24, 1.32);
        addSparks(g.px, g.py, '#5eead4', 10);
      }

      function castSkillE() {
        if (!g || state !== 'play' || g.cdE > 0) return;
        g.cdE = Math.max(2.6, 5.2 / g.hasteMul);
        const elem = g.hero.elem;
        const col = ELEM[elem].col;
        g.rings.push({ x: g.px, y: g.py, r: 16, maxR: 210, col, life: 0.45 });
        addSparks(g.px, g.py, col, 22);
        hub.playTone(540, 0.14, 'triangle', 0.06, 820);
        for (const en of g.enemies) {
          if (!en.dead && Math.hypot(en.x - g.px, en.y - g.py) <= 215) {
            damageEnemy(en, 56 + g.lv * 7, elem, en.x - g.px, en.y - g.py, true);
          }
        }
        g.enemies = g.enemies.filter((e) => !e.dead);
        syncHud();
      }

      function castBurstQ() {
        if (!g || state !== 'play' || g.burst < 100) return;
        g.burst = 0;
        g.invuln = Math.max(g.invuln, 0.9);
        playUi('open', 0.34, 0.92);
        // Every character in your party unleashes their elemental wave!
        g.party.forEach((m, idx) => {
          const col = ELEM[m.spec.elem].col;
          g.rings.push({ x: g.px, y: g.py, r: 22 + idx * 14, maxR: 370 + idx * 35, col, life: 0.65 });
          for (const en of g.enemies) {
            if (!en.dead && Math.hypot(en.x - g.px, en.y - g.py) <= 410) {
              damageEnemy(en, 68 + m.rank * 22, m.spec.elem, en.x - g.px, en.y - g.py, true);
            }
          }
        });
        g.hp = Math.min(g.maxHp, g.hp + Math.round(g.maxHp * 0.18));
        g.enemies = g.enemies.filter((e) => !e.dead);
        showBanner('ELEMENTAL BURST · PARTY RESONANCE!');
        g.chat = { text: speakPaimon('fish-rare', 'WHOA! Amazing Elemental Burst!'), t: 2.8 };
        syncHud();
      }

      btnDash.addEventListener('click', castDash);
      btnE.addEventListener('click', castSkillE);
      btnQ.addEventListener('click', castBurstQ);
      q('pause-btn').addEventListener('click', () => {
        if (state === 'play') openPause();
      });
      viewport.querySelectorAll('[data-qa]').forEach((b) => {
        b.addEventListener('click', () => {
          const a = b.getAttribute('data-qa');
          if (a === 'resume') { pauseModal.hidden = true; state = 'play'; lastTs = performance.now(); }
          else if (a === 'restart') { pauseModal.hidden = true; startRun(); }
          else if (a === 'menu') { pauseModal.hidden = true; renderMenu(); }
        });
      });

      function openPause() {
        if (!g || state !== 'play') return;
        state = 'paused';
        pauseMeta.textContent = `Wave ${g.wave} · LV ${g.lv} · Party ${g.party.length}/4 · Defeated ${g.kills} · Reactions ${g.reactions}`;
        pauseModal.hidden = false;
      }

      function renderMenu(summary = null) {
        state = summary ? 'over' : 'menu';
        screenEl.hidden = false;
        hudEl.hidden = true;
        xpBar.hidden = true;
        skillsEl.hidden = true;
        bossBar.hidden = true;
        draftModal.hidden = true;
        pauseModal.hidden = true;

        const best = hub.getBest(BEST_KEY, 0);
        const curHero = ROSTER.find((r) => r.id === selectedHeroId) || ROSTER[0];
        panelEl.innerHTML = `
          <div class="mg-pq-title-row">
            <img class="mg-pq-paimon" src="${paimonSrc}" alt="Paimon" />
            <div>
              <div class="mg-pq-eye">MONDSTADT ROGUELITE SURVIVOR · SINGLE MODE</div>
              <h2>${summary ? `${summary.banner} · ${Math.round(summary.score).toLocaleString()} PTS` : 'Paimon Quest'}</h2>
              <p>${summary
                ? `${summary.detail} · Personal Best: ${best.toLocaleString()}`
                : 'Pick your starting hero, explore sunlit Mondstadt with Paimon, recruit up to 3 supporting party members, trigger real Teyvat Elemental Reactions, open Precious Chests, and defeat the bosses!'}</p>
            </div>
          </div>

          <div class="mg-pq-roster-hd">
            <span>CHOOSE MAIN HERO</span>
            <strong style="color:${ELEM[curHero.elem].col}">${curHero.name.toUpperCase()} · ${ELEM[curHero.elem].label} — ${curHero.role}</strong>
          </div>
          <div class="mg-pq-roster" data-q="roster-grid"></div>

          <div class="mg-pq-reactions">
            <span><strong>VAPORIZE</strong> Pyro+Hydro</span>
            <span><strong>MELT</strong> Pyro+Cryo</span>
            <span><strong>FROZEN</strong> Hydro+Cryo</span>
            <span><strong>OVERLOADED</strong> Pyro+Electro</span>
            <span><strong>SWIRL</strong> Anemo+Any</span>
          </div>

          <div class="mg-pq-menu-acts">
            <button type="button" class="mg-paimon-btn" data-q="start-btn">${summary ? 'PLAY AGAIN' : 'START PAIMON QUEST'}</button>
            <button type="button" class="mg-back-btn" data-q="lb-btn">TOP 10 LEADERBOARD</button>
          </div>
        `;

        const rGrid = panelEl.querySelector('[data-q="roster-grid"]');
        ROSTER.forEach((r) => {
          const el = ELEM[r.elem];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mg-pq-hero-btn' + (r.id === selectedHeroId ? ' is-active' : '');
          btn.style.setProperty('--el', el.col);
          const im = hub.makeImg(r.urls, r.name);
          const sp = document.createElement('span');
          sp.textContent = r.name;
          const sm = document.createElement('small');
          sm.textContent = el.label;
          btn.append(im, sp, sm);
          btn.addEventListener('click', () => {
            selectedHeroId = r.id;
            try { localStorage.setItem(HERO_KEY, r.id); } catch {}
            playUi('tab', 0.22, 1.15);
            renderMenu(summary);
          });
          rGrid.appendChild(btn);
        });
        panelEl.querySelector('[data-q="start-btn"]').addEventListener('click', startRun);
        panelEl.querySelector('[data-q="lb-btn"]').addEventListener('click', () => hub.openLeaderboard());
      }

      function startRun() {
        createRun();
        screenEl.hidden = true;
        hudEl.hidden = false;
        xpBar.hidden = false;
        skillsEl.hidden = false;
        state = 'play';
        lastTs = performance.now();
        showBanner('WAVE 1 · WINDRISE MEADOW');
        playUi('open', 0.3, 1.04);
      }

      function finishRun() {
        if (!g) return;
        const sc = Math.round(g.score);
        const nb = hub.setBest(BEST_KEY, sc);
        if (sc > 0) {
          // Schema-safe Supabase mode ('balloons' allowed by loxdpsy_scores_mode_chk)
          hub.recordScore('paimon', 'balloons', sc, {
            combo: g.reactions,
            meta: { submode: 'paimon_quest', hero: g.hero.id, lv: g.lv, wave: g.wave, kills: g.kills, reactions: g.reactions, chests: g.chestsOpened }
          });
        }
        const isRec = sc > 0 && sc >= nb;
        speakPaimon(isRec ? 'fish-rare' : 'fish-fail', isRec ? 'New Paimon Quest record!' : 'Good try, Traveler!');
        renderMenu({
          banner: isRec ? 'NEW RECORD' : 'QUEST COMPLETE',
          score: sc,
          detail: `${g.hero.name} (Party ${g.party.length}/4) · Survived ${fmtClock(g.runSec)} · Wave ${g.wave} · LV ${g.lv} · ${g.kills} Defeated · ${g.reactions} Reactions`
        });
      }

      function updateGame(dt) {
        if (!g) return;
        g.runSec += dt;
        g.waveTimer += dt;
        g.slimeOrbit += dt * 2.75 * g.hasteMul;
        if (g.invuln > 0) g.invuln = Math.max(0, g.invuln - dt);
        if (g.cdDash > 0) g.cdDash = Math.max(0, g.cdDash - dt);
        if (g.dashT > 0) g.dashT = Math.max(0, g.dashT - dt);
        if (g.cdE > 0) g.cdE = Math.max(0, g.cdE - dt);
        if (g.chat && g.chat.t > 0) g.chat.t -= dt;

        // Wave progression every 28s
        const nextWave = 1 + Math.floor(g.runSec / 28);
        if (nextWave > g.wave) {
          g.wave = nextWave;
          g.score += 180 * g.wave;
          showBanner(`WAVE ${g.wave} · HORDE INTENSIFIES`);
          playUi('tab', 0.28, 1.05);
          if (g.wave === 3 && !g.bossSpawned3) { g.bossSpawned3 = true; spawnMonster('slimeKing'); }
          if (g.wave % 5 === 0) { spawnMonster('herald'); }
        }

        // Player movement (WASD / Arrows / optional drag joystick)
        let mx = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
        let my = ((keys['s'] || keys['arrowdown']) ? 1 : 0) - ((keys['w'] || keys['arrowup']) ? 1 : 0);
        if (dragMove && mx === 0 && my === 0) {
          const dx = dragCurX - dragOriginX, dy = dragCurY - dragOriginY;
          const dl = Math.hypot(dx, dy);
          if (dl > 10) { mx = dx / dl; my = dy / dl; }
        }
        const ml = Math.hypot(mx, my);
        if (ml > 0) { mx /= ml; my /= ml; if (mx !== 0) g.facing = mx > 0 ? 1 : -1; }
        const spd = 232 * g.spdMul * (g.dashT > 0 ? 2.45 : 1.0);
        const dirX = g.dashT > 0 && ml === 0 ? g.facing : mx;
        const dirY = g.dashT > 0 && ml === 0 ? 0 : my;
        g.vx += (dirX * spd - g.vx) * Math.min(1, 14 * dt);
        g.vy += (dirY * spd - g.vy) * Math.min(1, 14 * dt);
        g.px = Math.max(-WORLD_R + 40, Math.min(WORLD_R - 40, g.px + g.vx * dt));
        g.py = Math.max(-WORLD_R + 40, Math.min(WORLD_R - 40, g.py + g.vy * dt));
        if (g.dashT > 0) g.trails.push({ x: g.px, y: g.py, life: 0.26 });

        // Center Windrise Teleport Waypoint gentle healing sanctuary (+3.5 HP/s when inside rune ring)
        if (Math.hypot(g.px, g.py) < 118 && g.hp < g.maxHp) {
          g.hp = Math.min(g.maxHp, g.hp + 3.5 * dt);
        }

        // Floating Paimon follows smoothly behind Traveler
        const ptx = g.px - g.facing * 56, pty = g.py - 46 + Math.sin(animT * 3.8) * 9;
        g.paimX += (ptx - g.paimX) * Math.min(1, 5.2 * dt);
        g.paimY += (pty - g.paimY) * Math.min(1, 5.2 * dt);

        // Spawn monster hordes scaled smoothly
        g.spawnCd -= dt;
        const cap = Math.min(58, 14 + g.wave * 7);
        if (g.spawnCd <= 0 && g.enemies.length < cap) {
          const batch = g.wave >= 4 ? 3 : (g.wave >= 2 ? 2 : 1);
          for (let i = 0; i < batch; i++) spawnMonster();
          g.spawnCd = Math.max(0.32, 1.05 - (g.wave - 1) * 0.12);
        }

        // Periodic Precious Chest spawns on meadow
        g.chestCd -= dt;
        if (g.chestCd <= 0 && g.chests.length < 4) {
          g.chestCd = 24;
          const ca = Math.random() * Math.PI * 2;
          const cd = 320 + Math.random() * 280;
          g.chests.push({
            x: Math.max(-WORLD_R + 120, Math.min(WORLD_R - 120, g.px + Math.cos(ca) * cd)),
            y: Math.max(-WORLD_R + 120, Math.min(WORLD_R - 120, g.py + Math.sin(ca) * cd)),
            opened: false
          });
          g.chat = { text: 'Ooh! A Precious Chest appeared nearby!', t: 2.6 };
        }

        // Party automatic elemental attacks!
        g.party.forEach((m, idx) => {
          const sp = m.spec;
          const dmg = sp.baseDmg * (1 + (m.rank - 1) * 0.32);
          if (sp.atkType === 'orbit') {
            // Orbiting Xiangling Pyronado / Kaeya Glacial Waltz hits handled every tick with small cooldown
            m.cd -= dt;
            if (m.cd <= 0) {
              m.cd = 0.22;
              const cnt = 2 + Math.min(4, m.rank);
              const rad = sp.id === 'xiangling' ? 96 : 78;
              for (let k = 0; k < cnt; k++) {
                const a = g.slimeOrbit * (sp.id === 'kaeya' ? -1.1 : 1) + (k / cnt) * Math.PI * 2;
                const ox = g.px + Math.cos(a) * rad, oy = g.py + Math.sin(a) * rad;
                for (const en of g.enemies) {
                  if (!en.dead && Math.hypot(en.x - ox, en.y - oy) < en.r + 22) {
                    damageEnemy(en, dmg * 0.72, sp.elem, en.x - g.px, en.y - g.py, true);
                  }
                }
              }
            }
            return;
          }
          m.cd -= dt * g.hasteMul * (1 + (m.rank - 1) * 0.15);
          if (m.cd > 0) return;
          m.cd = sp.baseCd;
          const near = findNearestEnemy(g.px, g.py, 520);
          if (sp.atkType === 'pulse') {
            // Barbara healing wet ring
            g.hp = Math.min(g.maxHp, g.hp + 3 + m.rank * 1.5);
            g.rings.push({ x: g.px, y: g.py, r: 16, maxR: 126 + m.rank * 10, col: ELEM.hydro.col, life: 0.36 });
            for (const en of g.enemies) {
              if (!en.dead && Math.hypot(en.x - g.px, en.y - g.py) < 128 + m.rank * 10) {
                damageEnemy(en, dmg, 'hydro', en.x - g.px, en.y - g.py, true);
              }
            }
          } else if (sp.atkType === 'slash') {
            const ang = near ? Math.atan2(near.y - g.py, near.x - g.px) : (g.facing > 0 ? 0 : Math.PI);
            const sx = g.px + Math.cos(ang) * 58, sy = g.py + Math.sin(ang) * 58;
            g.rings.push({ x: sx, y: sy, r: 10, maxR: 72 + m.rank * 8, col: ELEM[sp.elem].col, life: 0.24, slashAng: ang });
            for (const en of g.enemies) {
              if (!en.dead && Math.hypot(en.x - sx, en.y - sy) < 76 + m.rank * 8 + en.r) {
                damageEnemy(en, dmg, sp.elem, Math.cos(ang) * 80, Math.sin(ang) * 80, true);
              }
            }
          } else if (sp.atkType === 'chain' && near) {
            let cur = near, px0 = g.px, py0 = g.py;
            const hitSet = new Set();
            const bounces = 2 + Math.min(3, m.rank);
            for (let b = 0; b < bounces && cur; b++) {
              hitSet.add(cur);
              g.bolts.push({ x1: px0, y1: py0, x2: cur.x, y2: cur.y, col: ELEM.electro.col, life: 0.24 });
              damageEnemy(cur, dmg * (1 - b * 0.12), 'electro', 0, 0, true);
              px0 = cur.x; py0 = cur.y;
              cur = g.enemies.find((e) => !e.dead && !hitSet.has(e) && Math.hypot(e.x - px0, e.y - py0) < 190) || null;
            }
          } else if ((sp.atkType === 'bolt' || sp.atkType === 'volley') && near) {
            const baseAng = Math.atan2(near.y - g.py, near.x - g.px);
            const count = sp.atkType === 'volley' ? (2 + Math.min(3, m.rank)) : (m.rank >= 3 ? 2 : 1);
            for (let k = 0; k < count; k++) {
              const off = (k - (count - 1) * 0.5) * 0.2;
              const a = baseAng + off;
              const ox = idx === 0 ? g.px : g.px + Math.cos(idx * 2.1 + animT) * 36;
              const oy = idx === 0 ? g.py : g.py + Math.sin(idx * 2.1 + animT) * 36;
              g.projs.push({
                x: ox, y: oy, vx: Math.cos(a) * 510, vy: Math.sin(a) * 510,
                elem: sp.elem, dmg, r: 9, pierce: m.rank >= 4 ? 2 : 1, life: 1.15, hitIds: new Set()
              });
            }
          }
        });

        // Projectiles update
        for (let i = g.projs.length - 1; i >= 0; i--) {
          const p = g.projs[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0) { g.projs.splice(i, 1); continue; }
          for (const en of g.enemies) {
            if (en.dead || p.hitIds.has(en)) continue;
            if (Math.hypot(en.x - p.x, en.y - p.y) < en.r + p.r) {
              p.hitIds.add(en);
              damageEnemy(en, p.dmg, p.elem, p.vx * 0.25, p.vy * 0.25, true);
              p.pierce--;
              if (p.pierce <= 0) { g.projs.splice(i, 1); break; }
            }
          }
        }

        // Enemies chase & contact damage
        for (const en of g.enemies) {
          if (en.dead) continue;
          if (en.hitT > 0) en.hitT -= dt;
          if (en.shredT > 0) en.shredT -= dt;
          if (en.auraT > 0) { en.auraT -= dt; if (en.auraT <= 0) en.aura = null; }
          if (en.freezeT > 0) { en.freezeT -= dt; continue; }
          const dx = g.px - en.x, dy = g.py - en.y;
          const d = Math.hypot(dx, dy) || 1;
          en.x += (dx / d) * en.spd * dt;
          en.y += (dy / d) * en.spd * dt;
          if (en.boss) {
            en.slamCd -= dt;
            if (en.slamCd <= 0 && d < 260) {
              en.slamCd = 3.6;
              g.rings.push({ x: en.x, y: en.y, r: 16, maxR: 138, col: en.kind === 'herald' ? '#38bdf8' : '#5eead4', life: 0.45 });
              if (d < 134 && g.invuln <= 0) {
                g.hp -= en.dmg;
                g.invuln = 0.8;
                addPop(g.px, g.py - 34, `-${en.dmg}`, '#fda4af', 15);
              }
            }
          }
          if (d < en.r + 21 && g.invuln <= 0) {
            const hit = Math.max(4, en.dmg - g.armor);
            g.hp -= hit;
            g.invuln = 0.65;
            hub.playTone(170, 0.12, 'sawtooth', 0.05, 95);
            addPop(g.px, g.py - 34, `-${hit}`, '#fca5a5', 14);
            if (g.hp <= 0) { g.hp = 0; syncHud(); finishRun(); return; }
          }
        }
        g.enemies = g.enemies.filter((e) => !e.dead);

        // Precious Chests pickup -> Instant Bonus Upgrade Draft!
        for (let i = g.chests.length - 1; i >= 0; i--) {
          const ch = g.chests[i];
          if (Math.hypot(g.px - ch.x, g.py - ch.y) < 48) {
            g.chests.splice(i, 1);
            g.chestsOpened++;
            g.score += ch.bonus ? 650 : 320;
            g.hp = Math.min(g.maxHp, g.hp + 25);
            addSparks(ch.x, ch.y, '#fde047', 22);
            hub.playPluck(783.99, 0.14);
            openUpgradeDraft(ch.bonus ? 'Boss Precious Chest!' : 'Precious Chest Opened!', 'TREASURE BOON · PICK 1 OF 3');
            return;
          }
        }

        // EXP, Primogem & Sweet Madame magnetic pickup (Paimon helps pull orbs!)
        for (let i = g.orbs.length - 1; i >= 0; i--) {
          const o = g.orbs[i];
          const dp = Math.hypot(g.px - o.x, g.py - o.y);
          const dm = Math.hypot(g.paimX - o.x, g.paimY - o.y);
          if (dp < g.magnetR || dm < g.magnetR * 0.72) {
            const sp = 420 * dt;
            o.x += ((g.px - o.x) / (dp || 1)) * sp;
            o.y += ((g.py - o.y) / (dp || 1)) * sp;
          }
          if (dp < 28) {
            g.orbs.splice(i, 1);
            if (o.kind === 'sweet') {
              g.hp = Math.min(g.maxHp, g.hp + 28);
              addPop(g.px, g.py - 28, '+28 HP', '#fda4af', 13);
            } else if (o.kind === 'primo') {
              g.xp += o.val * 1.6;
              g.score += 75;
              hub.playPluck(698.46, 0.06);
            } else {
              g.xp += o.val;
              g.score += 12;
            }
            if (g.xp >= g.xpNeed) {
              g.xp -= g.xpNeed;
              g.lv++;
              g.xpNeed = Math.round(36 + g.lv * 22 + Math.pow(g.lv, 1.32) * 8);
              g.hp = Math.min(g.maxHp, g.hp + 12);
              openUpgradeDraft(`Level ${g.lv} — Choose a Boon`, 'ADVENTURE RANK UP');
              return;
            }
          }
        }

        // Decay VFX
        for (let i = g.rings.length - 1; i >= 0; i--) { g.rings[i].life -= dt; if (g.rings[i].life <= 0) g.rings.splice(i, 1); }
        for (let i = g.bolts.length - 1; i >= 0; i--) { g.bolts[i].life -= dt; if (g.bolts[i].life <= 0) g.bolts.splice(i, 1); }
        for (let i = g.trails.length - 1; i >= 0; i--) { g.trails[i].life -= dt; if (g.trails[i].life <= 0) g.trails.splice(i, 1); }
        for (let i = g.sparks.length - 1; i >= 0; i--) {
          const s = g.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
          if (s.life <= 0) g.sparks.splice(i, 1);
        }
        for (let i = g.pops.length - 1; i >= 0; i--) {
          const p = g.pops[i]; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0) g.pops.splice(i, 1);
        }
      }

      function drawWorld() {
        const camX = g ? g.px : Math.cos(animT * 0.16) * 260;
        const camY = g ? g.py : Math.sin(animT * 0.12) * 180;
        const toSx = (wx) => W * 0.5 + (wx - camX);
        const toSy = (wy) => H * 0.5 + (wy - camY);

        // Adventure Time–inspired warm sunlit Mondstadt meadow base
        fx.fillStyle = '#4ea85c';
        fx.fillRect(0, 0, W, H);

        // Subtle tiled painterly grass patches
        const tile = 128;
        const x0 = Math.floor((camX - W * 0.6) / tile) * tile;
        const y0 = Math.floor((camY - H * 0.6) / tile) * tile;
        for (let tx = x0; tx < camX + W * 0.6; tx += tile) {
          for (let ty = y0; ty < camY + H * 0.6; ty += tile) {
            const checker = ((Math.round(tx / tile) + Math.round(ty / tile)) & 1) === 0;
            if (checker) {
              fx.fillStyle = 'rgba(134, 239, 172, 0.11)';
              fx.fillRect(toSx(tx), toSy(ty), tile, tile);
            }
          }
        }

        // Windrise central cobblestone plaza circle + cross roads
        const cx0 = toSx(0), cy0 = toSy(0);
        fx.fillStyle = '#c8bd9e';
        fx.fillRect(cx0 - 46, toSy(-WORLD_R), 92, WORLD_R * 2);
        fx.fillRect(toSx(-WORLD_R), cy0 - 46, WORLD_R * 2, 92);
        fx.beginPath(); fx.arc(cx0, cy0, 148, 0, Math.PI * 2); fx.fill();
        fx.strokeStyle = '#7c7158'; fx.lineWidth = 5;
        fx.stroke();
        fx.strokeStyle = 'rgba(255,248,220,0.45)'; fx.lineWidth = 2;
        fx.beginPath(); fx.arc(cx0, cy0, 118, 0, Math.PI * 2); fx.stroke();

        // Glowing Mondstadt Teleport Waypoint Healing Sanctuary at plaza center
        if (cx0 > -180 && cx0 < W + 180 && cy0 > -180 && cy0 < H + 180) {
          const wpPulse = 0.2 + 0.08 * Math.sin(animT * 3.0);
          const wg = fx.createRadialGradient(cx0, cy0, 6, cx0, cy0, 118);
          wg.addColorStop(0, `rgba(94, 234, 212, ${wpPulse.toFixed(3)})`);
          wg.addColorStop(1, 'rgba(94, 234, 212, 0)');
          fx.fillStyle = wg;
          fx.beginPath(); fx.arc(cx0, cy0, 118, 0, Math.PI * 2); fx.fill();
          fx.save();
          fx.setLineDash([8, 8]);
          fx.strokeStyle = 'rgba(94, 234, 212, 0.52)'; fx.lineWidth = 2;
          fx.beginPath(); fx.arc(cx0, cy0, 114, animT * 0.25, animT * 0.25 + Math.PI * 2); fx.stroke();
          fx.restore();
          if (imgs.waypoint.complete && imgs.waypoint.naturalWidth > 0) {
            fx.drawImage(imgs.waypoint, cx0 - 20, cy0 - 38 + Math.sin(animT * 2.2) * 3, 40, 56);
          }
          fx.font = '800 9px ui-monospace, monospace';
          fx.fillStyle = 'rgba(15, 45, 41, 0.72)'; fx.textAlign = 'center';
          fx.fillText('WAYPOINT · HEAL RING', cx0, cy0 + 30);
        }

        // Meadow boundary hedge ring
        fx.strokeStyle = '#1b4332';
        fx.lineWidth = 22;
        fx.strokeRect(toSx(-WORLD_R), toSy(-WORLD_R), WORLD_R * 2, WORLD_R * 2);

        // Decorative storybook flowers, spinning Windwheel Asters, stones & Windrise trees
        for (const pr of props) {
          const sx = toSx(pr.x), sy = toSy(pr.y);
          if (sx < -70 || sx > W + 70 || sy < -70 || sy > H + 70) continue;
          if (pr.kind === 'stone') {
            fx.fillStyle = '#94a3b8'; fx.strokeStyle = '#1f2937'; fx.lineWidth = 2;
            fx.beginPath(); fx.ellipse(sx, sy, pr.sz, pr.sz * 0.68, 0, 0, Math.PI * 2); fx.fill(); fx.stroke();
          } else if (pr.kind === 'tree') {
            fx.fillStyle = 'rgba(0,0,0,0.20)';
            fx.beginPath(); fx.ellipse(sx + 8, sy + 16, pr.sz, pr.sz * 0.56, 0, 0, Math.PI * 2); fx.fill();
            fx.fillStyle = '#2d6a4f'; fx.strokeStyle = '#143326'; fx.lineWidth = 3;
            fx.beginPath(); fx.arc(sx, sy, pr.sz, 0, Math.PI * 2); fx.fill(); fx.stroke();
            fx.fillStyle = '#40916c';
            fx.beginPath(); fx.arc(sx - pr.sz * 0.14, sy - pr.sz * 0.14, pr.sz * 0.72, 0, Math.PI * 2); fx.fill();
            fx.fillStyle = '#74c69d';
            fx.beginPath(); fx.arc(sx - pr.sz * 0.28, sy - pr.sz * 0.28, pr.sz * 0.36, 0, Math.PI * 2); fx.fill();
          } else if (pr.kind === 'aster') {
            // Spinning Mondstadt Windwheel Aster pinwheel!
            fx.save();
            fx.translate(sx, sy);
            fx.rotate(animT * 1.4 + pr.x * 0.02);
            fx.fillStyle = '#f87171';
            for (let p = 0; p < 4; p++) {
              fx.rotate(Math.PI * 0.5);
              fx.beginPath(); fx.ellipse(pr.sz * 0.55, 0, pr.sz * 0.52, pr.sz * 0.28, 0.3, 0, Math.PI * 2); fx.fill();
            }
            fx.fillStyle = '#fef08a';
            fx.beginPath(); fx.arc(0, 0, pr.sz * 0.32, 0, Math.PI * 2); fx.fill();
            fx.restore();
          } else {
            fx.fillStyle = pr.col;
            fx.beginPath(); fx.arc(sx, sy, pr.sz, 0, Math.PI * 2); fx.fill();
            fx.fillStyle = '#ffffff';
            fx.beginPath(); fx.arc(sx, sy, pr.sz * 0.36, 0, Math.PI * 2); fx.fill();
          }
        }

        // Drifting warm storybook cloud shadows across meadow
        fx.fillStyle = 'rgba(15, 52, 34, 0.08)';
        for (let ci = 0; ci < 4; ci++) {
          const cloudX = ((ci * 520 + animT * 28 - camX * 0.35) % (W + 520) + (W + 520)) % (W + 520) - 260;
          const cloudY = ((ci * 290 + animT * 11 - camY * 0.35) % (H + 340) + (H + 340)) % (H + 340) - 170;
          fx.beginPath(); fx.ellipse(cloudX, cloudY, 175, 76, -0.18, 0, Math.PI * 2); fx.fill();
        }

        if (!g) return;

        // Elemental rings / slashes
        for (const rg of g.rings) {
          const p = 1 - rg.life / 0.45;
          const r = rg.r + (rg.maxR - rg.r) * Math.min(1, p);
          fx.save();
          fx.globalAlpha = Math.max(0, Math.min(1, rg.life * 2.5));
          fx.strokeStyle = rg.col;
          fx.lineWidth = rg.slashAng !== undefined ? 10 : 4;
          fx.beginPath();
          if (rg.slashAng !== undefined) {
            fx.arc(toSx(rg.x), toSy(rg.y), r * 0.85, rg.slashAng - 1.1, rg.slashAng + 1.1);
          } else {
            fx.arc(toSx(rg.x), toSy(rg.y), r, 0, Math.PI * 2);
          }
          fx.stroke();
          fx.restore();
        }

        // Orbs (EXP crystals, Primogems, Sweet Madames)
        for (const o of g.orbs) {
          const sx = toSx(o.x), sy = toSy(o.y) + Math.sin(animT * 5 + o.x) * 2.5;
          if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) continue;
          if (o.kind === 'sweet' && imgs.sweet.complete && imgs.sweet.naturalWidth > 0) {
            fx.drawImage(imgs.sweet, sx - 13, sy - 13, 26, 26);
          } else if (o.kind === 'primo' && imgs.primo.complete && imgs.primo.naturalWidth > 0) {
            fx.drawImage(imgs.primo, sx - 12, sy - 12, 24, 24);
          } else {
            fx.fillStyle = '#5eead4'; fx.strokeStyle = '#0f2d29'; fx.lineWidth = 1.6;
            fx.beginPath();
            fx.moveTo(sx, sy - 7); fx.lineTo(sx + 5.5, sy); fx.lineTo(sx, sy + 7); fx.lineTo(sx - 5.5, sy);
            fx.closePath(); fx.fill(); fx.stroke();
          }
        }

        // Precious Chests + off-screen edge arrows!
        for (const ch of g.chests) {
          const sx = toSx(ch.x), sy = toSy(ch.y);
          if (sx > -40 && sx < W + 40 && sy > -40 && sy < H + 40) {
            const gr = fx.createRadialGradient(sx, sy, 4, sx, sy, 34);
            gr.addColorStop(0, 'rgba(253,224,71,0.58)');
            gr.addColorStop(1, 'rgba(253,224,71,0)');
            fx.fillStyle = gr; fx.beginPath(); fx.arc(sx, sy, 34, 0, Math.PI * 2); fx.fill();
            if (imgs.chest.complete && imgs.chest.naturalWidth > 0) {
              fx.drawImage(imgs.chest, sx - 23, sy - 23, 46, 46);
            }
          } else {
            const ang = Math.atan2(sy - H * 0.5, sx - W * 0.5);
            const ax = Math.max(46, Math.min(W - 46, W * 0.5 + Math.cos(ang) * (W * 0.43)));
            const ay = Math.max(88, Math.min(H - 64, H * 0.5 + Math.sin(ang) * (H * 0.39)));
            fx.save();
            fx.translate(ax, ay); fx.rotate(ang);
            fx.fillStyle = '#fde047'; fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.2;
            fx.beginPath(); fx.moveTo(12, 0); fx.lineTo(-9, -8); fx.lineTo(-5, 0); fx.lineTo(-9, 8); fx.closePath();
            fx.fill(); fx.stroke();
            fx.restore();
          }
        }

        // Dash trails
        for (const tr of g.trails) {
          fx.save(); fx.globalAlpha = tr.life * 1.4;
          fx.fillStyle = ELEM[g.hero.elem].col;
          fx.beginPath(); fx.arc(toSx(tr.x), toSy(tr.y), 22, 0, Math.PI * 2); fx.fill();
          fx.restore();
        }

        // Orbiting weapons (Xiangling Pyronado flames / Kaeya Glacial Waltz icicles)
        g.party.forEach((m) => {
          if (m.spec.atkType !== 'orbit') return;
          const cnt = 2 + Math.min(4, m.rank);
          const rad = m.spec.id === 'xiangling' ? 96 : 78;
          const col = ELEM[m.spec.elem].col;
          for (let k = 0; k < cnt; k++) {
            const a = g.slimeOrbit * (m.spec.id === 'kaeya' ? -1.1 : 1) + (k / cnt) * Math.PI * 2;
            const ox = toSx(g.px + Math.cos(a) * rad), oy = toSy(g.py + Math.sin(a) * rad);
            fx.save();
            fx.translate(ox, oy); fx.rotate(a + Math.PI * 0.5);
            fx.fillStyle = col; fx.strokeStyle = '#ffffff'; fx.lineWidth = 1.8;
            fx.beginPath(); fx.moveTo(0, -14); fx.lineTo(8, 0); fx.lineTo(0, 14); fx.lineTo(-8, 0); fx.closePath();
            fx.fill(); fx.stroke();
            fx.restore();
          }
        });

        // Enemies (official full 3D archive sprites + bold ground shadow + elemental aura badge!)
        for (const en of g.enemies) {
          const sx = toSx(en.x), sy = toSy(en.y);
          if (sx < -90 || sx > W + 90 || sy < -90 || sy > H + 90) continue;
          const hop = en.freezeT > 0 ? 0 : Math.abs(Math.sin(animT * 5.2 + en.ph)) * (en.boss ? 9 : 6);
          fx.fillStyle = 'rgba(0,0,0,0.28)';
          fx.beginPath(); fx.ellipse(sx, sy + en.r * 0.72, en.r * 0.9, en.r * 0.34, 0, 0, Math.PI * 2); fx.fill();

          fx.save();
          fx.translate(sx, sy - hop);
          if (g.px < en.x) fx.scale(-1, 1);
          if (en.hitT > 0) fx.filter = 'brightness(2.4)';
          else if (en.freezeT > 0) fx.filter = 'hue-rotate(155deg) brightness(1.35)';
          const im = imgs.enemies[en.kind];
          if (im && im.complete && im.naturalWidth > 0) {
            fx.drawImage(im, -en.sz * 0.5, -en.sz * 0.5, en.sz, en.sz);
          } else {
            fx.fillStyle = '#38bdf8'; fx.beginPath(); fx.arc(0, 0, en.r, 0, Math.PI * 2); fx.fill();
          }
          fx.restore();

          if (en.boss && en.kind === 'bigWind') {
            const cy = sy - hop - en.sz * 0.44;
            fx.fillStyle = '#fde047'; fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.2;
            fx.beginPath();
            fx.moveTo(sx - 16, cy); fx.lineTo(sx - 12, cy - 14); fx.lineTo(sx - 4, cy - 6);
            fx.lineTo(sx, cy - 18); fx.lineTo(sx + 4, cy - 6); fx.lineTo(sx + 12, cy - 14);
            fx.lineTo(sx + 16, cy); fx.closePath(); fx.fill(); fx.stroke();
          }
          if (en.aura && ELEM[en.aura]) {
            fx.fillStyle = ELEM[en.aura].col;
            fx.strokeStyle = '#0f172a'; fx.lineWidth = 1.6;
            fx.beginPath(); fx.arc(sx, sy - hop - en.r - 12, 5.5, 0, Math.PI * 2); fx.fill(); fx.stroke();
          }
          if (!en.boss && en.hp < en.maxHp) {
            fx.fillStyle = 'rgba(0,0,0,0.6)'; fx.fillRect(sx - 18, sy - hop - en.r - 5, 36, 4.5);
            fx.fillStyle = '#fb7185'; fx.fillRect(sx - 17, sy - hop - en.r - 4, 34 * (en.hp / en.maxHp), 2.5);
          }
        }

        // Recruited Support Companion mini-medallions orbiting gently behind Main Hero
        g.party.slice(1).forEach((m, i) => {
          const a = animT * 0.9 + (i / 3) * Math.PI * 2;
          const cx = toSx(g.px + Math.cos(a) * 44), cy = toSy(g.py + Math.sin(a) * 44);
          const im = imgs.roster[m.spec.id];
          fx.save();
          fx.beginPath(); fx.arc(cx, cy, 15, 0, Math.PI * 2); fx.clip();
          if (im && im.complete && im.naturalWidth > 0) fx.drawImage(im, cx - 15, cy - 15, 30, 30);
          fx.restore();
          fx.strokeStyle = ELEM[m.spec.elem].col; fx.lineWidth = 2.4;
          fx.beginPath(); fx.arc(cx, cy, 15, 0, Math.PI * 2); fx.stroke();
        });

        // Main Hero Medallion (bold Adventure Time ink border + official avatar!)
        const hx = toSx(g.px), hy = toSy(g.py);
        const hCol = ELEM[g.hero.elem].col;
        fx.fillStyle = 'rgba(0,0,0,0.34)';
        fx.beginPath(); fx.ellipse(hx, hy + 24, 24, 9, 0, 0, Math.PI * 2); fx.fill();
        fx.save();
        if (g.invuln > 0 && Math.floor(animT * 18) % 2 === 0) fx.globalAlpha = 0.48;
        fx.beginPath(); fx.arc(hx, hy, 27, 0, Math.PI * 2); fx.clip();
        fx.fillStyle = '#1e293b'; fx.fillRect(hx - 27, hy - 27, 54, 54);
        const him = imgs.roster[g.hero.id];
        if (him && him.complete && him.naturalWidth > 0) {
          fx.translate(hx, hy);
          if (g.facing < 0) fx.scale(-1, 1);
          fx.drawImage(him, -27, -27, 54, 54);
        }
        fx.restore();
        fx.strokeStyle = hCol; fx.lineWidth = 3.6;
        fx.beginPath(); fx.arc(hx, hy, 27, 0, Math.PI * 2); fx.stroke();
        fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.2;
        fx.beginPath(); fx.arc(hx, hy, 29.5, 0, Math.PI * 2); fx.stroke();

        // Floating Paimon Companion beside Hero!
        const pmx = toSx(g.paimX), pmy = toSy(g.paimY);
        if (imgs.paimon.complete && imgs.paimon.naturalWidth > 0) {
          fx.save();
          fx.translate(pmx, pmy);
          if (g.facing < 0) fx.scale(-1, 1);
          fx.drawImage(imgs.paimon, -22, -22, 44, 44);
          fx.restore();
        }
        if (g.chat && g.chat.t > 0) {
          const txt = g.chat.text.length > 44 ? g.chat.text.slice(0, 43) + '...' : g.chat.text;
          fx.save();
          fx.font = '700 11px system-ui, sans-serif';
          const tw = Math.min(260, fx.measureText(txt).width + 20);
          const bx = Math.max(12, Math.min(W - tw - 12, pmx - tw * 0.5));
          const by = Math.max(76, pmy - 54);
          fx.globalAlpha = Math.min(1, g.chat.t * 2);
          fx.fillStyle = '#fffdf5'; fx.strokeStyle = '#1b1917'; fx.lineWidth = 2.2;
          fx.beginPath(); fx.roundRect(bx, by, tw, 27, 11); fx.fill(); fx.stroke();
          fx.fillStyle = '#1b1917'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
          fx.fillText(txt, bx + tw * 0.5, by + 13.5);
          fx.restore();
        }

        // Chain lightning bolts
        for (const b of g.bolts) {
          fx.save();
          fx.globalAlpha = b.life * 4;
          fx.strokeStyle = b.col; fx.lineWidth = 3.5;
          const x1 = toSx(b.x1), y1 = toSy(b.y1), x2 = toSx(b.x2), y2 = toSy(b.y2);
          fx.beginPath();
          fx.moveTo(x1, y1);
          fx.lineTo((x1 + x2) * 0.5 + (Math.random() - 0.5) * 18, (y1 + y2) * 0.5 + (Math.random() - 0.5) * 18);
          fx.lineTo(x2, y2);
          fx.stroke();
          fx.restore();
        }

        // Projectiles
        for (const p of g.projs) {
          const sx = toSx(p.x), sy = toSy(p.y);
          const col = ELEM[p.elem].col;
          fx.fillStyle = col; fx.strokeStyle = '#ffffff'; fx.lineWidth = 2;
          fx.beginPath(); fx.arc(sx, sy, p.r, 0, Math.PI * 2); fx.fill(); fx.stroke();
        }

        // Sparks
        for (const s of g.sparks) {
          fx.save(); fx.globalAlpha = Math.max(0, s.life * 2);
          fx.fillStyle = s.col;
          fx.beginPath(); fx.arc(toSx(s.x), toSy(s.y), s.r, 0, Math.PI * 2); fx.fill();
          fx.restore();
        }

        // Floating damage & elemental reaction text
        for (const p of g.pops) {
          fx.save();
          fx.globalAlpha = Math.max(0, p.life / p.maxLife);
          fx.font = `900 ${p.size}px system-ui, sans-serif`;
          fx.textAlign = 'center';
          fx.lineWidth = 3.2; fx.strokeStyle = '#0f172a';
          fx.strokeText(p.text, toSx(p.x), toSy(p.y));
          fx.fillStyle = p.col;
          fx.fillText(p.text, toSx(p.x), toSy(p.y));
          fx.restore();
        }

        // Subtle drag joystick ring when holding mouse
        if (dragMove && state === 'play') {
          fx.save();
          fx.strokeStyle = 'rgba(255,255,255,0.45)'; fx.lineWidth = 2;
          fx.beginPath(); fx.arc(dragOriginX, dragOriginY, 36, 0, Math.PI * 2); fx.stroke();
          const dx = dragCurX - dragOriginX, dy = dragCurY - dragOriginY;
          const dl = Math.min(34, Math.hypot(dx, dy));
          const a = Math.atan2(dy, dx);
          fx.fillStyle = 'rgba(255,253,245,0.72)';
          fx.beginPath(); fx.arc(dragOriginX + Math.cos(a) * dl, dragOriginY + Math.sin(a) * dl, 12, 0, Math.PI * 2); fx.fill();
          fx.restore();
        }

        // Floating sunlit dandelion petals
        for (const pt of petals) {
          const sx = ((pt.x + animT * pt.vx) % 1.06 - 0.03) * W;
          const sy = ((pt.y + animT * pt.vy) % 1.06 - 0.03) * H;
          fx.fillStyle = 'rgba(254,249,195,0.62)';
          fx.beginPath(); fx.arc(sx, sy, pt.r, 0, Math.PI * 2); fx.fill();
        }

        // Subtle golden-hour diagonal sun sheen & storybook soft vignette
        const sunG = fx.createRadialGradient(W * 0.12, H * 0.08, 20, W * 0.12, H * 0.08, Math.max(W, H) * 0.72);
        sunG.addColorStop(0, 'rgba(254, 249, 195, 0.16)');
        sunG.addColorStop(1, 'rgba(254, 249, 195, 0)');
        fx.fillStyle = sunG;
        fx.fillRect(0, 0, W, H);
        const vig = fx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.38, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(10, 24, 18, 0.34)');
        fx.fillStyle = vig;
        fx.fillRect(0, 0, W, H);

        // Bottom-left Mini-Radar Compass (shows Waypoint, Chests, Bosses & Monster hordes)
        if (state === 'play' || state === 'paused') {
          const mr = 46, mx0 = 22 + mr, my0 = H - 48 - mr, sc = mr / WORLD_R;
          fx.save();
          fx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          fx.strokeStyle = 'rgba(253, 230, 138, 0.72)'; fx.lineWidth = 2.2;
          fx.beginPath(); fx.arc(mx0, my0, mr, 0, Math.PI * 2); fx.fill(); fx.stroke();
          // Center Teleport Waypoint blip (cyan)
          fx.fillStyle = '#5eead4';
          fx.beginPath(); fx.arc(mx0, my0, 3.2, 0, Math.PI * 2); fx.fill();
          // Enemies & bosses
          for (const en of g.enemies) {
            const ex = mx0 + en.x * sc, ey = my0 + en.y * sc;
            if (Math.hypot(ex - mx0, ey - my0) > mr - 4) continue;
            fx.fillStyle = en.boss ? '#fb7185' : 'rgba(248, 113, 113, 0.65)';
            fx.beginPath(); fx.arc(ex, ey, en.boss ? 4.2 : 1.7, 0, Math.PI * 2); fx.fill();
          }
          // Precious Chests (gold)
          for (const ch of g.chests) {
            const cx = mx0 + ch.x * sc, cy = my0 + ch.y * sc;
            fx.fillStyle = '#fde047';
            fx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
          }
          // Player dot (white w/ ring)
          const pxm = mx0 + g.px * sc, pym = my0 + g.py * sc;
          fx.fillStyle = '#ffffff'; fx.strokeStyle = '#0f172a'; fx.lineWidth = 1.4;
          fx.beginPath(); fx.arc(pxm, pym, 3.6, 0, Math.PI * 2); fx.fill(); fx.stroke();
          fx.font = '800 8px ui-monospace, monospace';
          fx.fillStyle = '#fde68a'; fx.textAlign = 'center';
          fx.fillText('N', mx0, my0 - mr + 9);
          fx.restore();
        }
      }

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        cfx.width = Math.round(W * dpr);
        cfx.height = Math.round(H * dpr);
        fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const onKeyword = (ev) => {
        const w = ev && ev.detail && ev.detail.word;
        if (w === 'paimon' && g) {
          g.hp = Math.min(g.maxHp, g.hp + 20);
          g.score += 100;
          addSparks(g.px, g.py, '#fde047', 20);
          addPop(g.px, g.py - 36, 'PAIMON +20 HP!', '#fde047', 15);
          const line = speakPaimon('fish-rare', 'Ehe~ Paimon always has snacks ready!');
          g.chat = { text: line || 'Ehe~ Paimon is NOT emergency food!', t: 3.4 };
          if (typeof window.__showKbdToast === 'function') window.__showKbdToast('PAIMON CHEER · +20 HP');
          ev.detail.handled = true;
        }
      };
      window.addEventListener('loxdpsy:keyword', onKeyword);

      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (state === 'draft' && !e.repeat && ['1', '2', '3'].includes(e.key)) {
          const fn = activeDraftFns[Number(e.key) - 1];
          if (fn) { e.preventDefault(); fn(); }
          return;
        }
        if (k === 'm' && !e.repeat && !e.altKey) {
          e.preventDefault();
          toggleLyreBgm();
          return;
        }
        if (state === 'play' && !e.repeat) {
          if (k === 'shift' || k === ' ') { e.preventDefault(); castDash(); }
          else if (k === 'e') { e.preventDefault(); castSkillE(); }
          else if (k === 'q') { e.preventDefault(); castBurstQ(); }
          else if (k === 'p') { e.preventDefault(); openPause(); }
        } else if (state === 'paused' && k === 'p' && !e.repeat) {
          pauseModal.hidden = true; state = 'play'; lastTs = performance.now();
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
      const onPDown = (e) => {
        if (state !== 'play' || e.target.closest('button, .mg-pq-modal, .mg-screen')) return;
        const r = viewport.getBoundingClientRect();
        dragMove = true;
        dragOriginX = dragCurX = e.clientX - r.left;
        dragOriginY = dragCurY = e.clientY - r.top;
      };
      const onPMove = (e) => {
        if (!dragMove) return;
        const r = viewport.getBoundingClientRect();
        dragCurX = e.clientX - r.left;
        dragCurY = e.clientY - r.top;
      };
      const onPUp = () => { dragMove = false; };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      viewport.addEventListener('pointerdown', onPDown);
      window.addEventListener('pointermove', onPMove);
      window.addEventListener('pointerup', onPUp);
      window.addEventListener('resize', resize);

      let hudAccum = 0;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;
        animT += dt;
        if (state === 'play') {
          updateGame(dt);
          if (bgmOn && hub.isSfxOn()) {
            bgmTimer -= dt;
            if (bgmTimer <= 0) {
              bgmTimer = 0.42;
              hub.playPluck(LYRE_NOTES[bgmStep % LYRE_NOTES.length], 0.032);
              bgmStep++;
            }
          }
          hudAccum += dt;
          if (hudAccum >= 0.08) { hudAccum = 0; syncHud(); }
        }
        drawWorld();
      }

      resize();
      renderMenu();
      rafId = requestAnimationFrame(tick);

      return {
        setMode() {},
        onEscape() {
          if (state === 'play') { openPause(); return true; }
          if (state === 'paused') { pauseModal.hidden = true; state = 'play'; lastTs = performance.now(); return true; }
          return false;
        },
        pause() {
          if (state === 'play') openPause();
        },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          clearTimeout(bannerTimer);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('loxdpsy:keyword', onKeyword);
          viewport.removeEventListener('pointerdown', onPDown);
          window.removeEventListener('pointermove', onPMove);
          window.removeEventListener('pointerup', onPUp);
          window.removeEventListener('resize', resize);
        }
      };
    }
  });
})();
