/* ============================================================================
   js/mg-paimon.js — #genshin "Paimon Quest" pixel-art survivor & Wish game
   PR #65: Five regional biomes and bosses, 16-character roster, character-
   specific combat, elemental reactions, persistent progression, and Limited /
   Standard banner pulls with pity, guarantees, constellations, and save import.
   Features:
     - Pre-baked canvas sprites and fixed-step 60 Hz combat simulation
     - Region select, distinct terrain/weather, wave progression, and boss phases
     - Normal / charged / skill / burst attacks and elemental reactions
     - Roster, unlocks, builds, constellations, Primogem economy, and Wish reveals
     - Persistent settings plus validated save import/export
     - Lightweight Web Audio chiptune SFX and background music
   All pixel sprites are procedurally drawn in original code. Zero emojis.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const CDN = {
    enka: 'https://enka.network/ui/',
    nanoka: 'https://static.nanoka.cc/assets/gi/',
    yatta: 'https://gi.yatta.moe/assets/UI/'
  };
  const STARTER_IDS = ['traveler', 'amber', 'kaeya', 'lisa', 'barbara', 'xiangling', 'noelle'];
  const STANDARD_IDS = ['diluc', 'jean', 'mona', 'keqing', 'qiqi', 'tighnari', 'dehya', 'mizuki'];
  const CHARACTER_ART = {
    traveler: 'PlayerBoy', amber: 'Ambor', kaeya: 'Kaya', lisa: 'Lisa',
    barbara: 'Barbara', xiangling: 'Xiangling', noelle: 'Noel', skirk: 'SkirkNew',
    diluc: 'Diluc', jean: 'Jean', mona: 'Mona', keqing: 'Keqing',
    qiqi: 'Qiqi', tighnari: 'Tighnari', dehya: 'Dehya', mizuki: 'YumemizukiMizuki'
  };
  function officialArtUrls(id, kind = 'avatar') {
    const name = String(id || '').replace(/\.png$|\.webp$/i, '');
    if (kind === 'splash') return [CDN.enka + name + '.png', CDN.nanoka + name + '.webp', CDN.yatta + name + '.png'];
    if (kind === 'namecard') return [CDN.nanoka + name + '.webp', CDN.yatta + name + '.png', CDN.enka + name + '.png'];
    return [CDN.enka + name + '.png', CDN.nanoka + name + '.webp', CDN.yatta + name + '.png'];
  }
  function characterArtId(id, kind = 'splash') {
    const suffix = CHARACTER_ART[id] || 'PlayerBoy';
    return `UI_Gacha_AvatarImg_${suffix}`;
  }

  const REGIONS = [
    { id: 'mondstadt', name: 'Mondstadt', sub: 'Windrise Meadow', tag: 'WIND & WILDFLOWERS', mult: 1.0, element: 'anemo', boss: 'Stormterror’s Echo', bossShape: 'dragon', art: 'UI_NameCardPic_MondstadtP', base: '#76c743', light: '#9be65a', dark: '#4e9d34', path: '#d2a56c', edge: '#795333', prop: '#9a5f26', weather: '#fff4bf', weatherType: 'petal' },
    { id: 'liyue', name: 'Liyue', sub: 'Guili Plains', tag: 'MOUNTAIN STONE & AUTUMN', mult: 1.15, element: 'geo', boss: 'Primo Geovishap', bossShape: 'geovishap', art: 'UI_NameCardPic_LiyueP', base: '#a6b849', light: '#d0cf70', dark: '#667d3b', path: '#d8a36d', edge: '#744d34', prop: '#93714a', weather: '#ffd48b', weatherType: 'leaf' },
    { id: 'inazuma', name: 'Inazuma', sub: 'Narukami Shrine', tag: 'SAKURA & STORM', mult: 1.3, element: 'electro', boss: 'Thunder Manifestation', bossShape: 'thunder', art: 'UI_NameCardPic_InazumaP', base: '#7775b5', light: '#b28ad0', dark: '#3f467e', path: '#c78fa3', edge: '#513d6e', prop: '#7d5389', weather: '#ffcfec', weatherType: 'sakura' },
    { id: 'fontaine', name: 'Fontaine', sub: 'Court of Elynas Shore', tag: 'TIDELINES & TURQUOISE', mult: 1.45, element: 'hydro', boss: 'Emperor of Fire and Iron', bossShape: 'crab', art: 'UI_NameCardPic_FontaineP', base: '#55b9a8', light: '#86ded0', dark: '#287d80', path: '#d7cba8', edge: '#597d75', prop: '#538f92', weather: '#d4fbff', weatherType: 'bubble' },
    { id: 'abyss', name: 'The Abyss', sub: 'Starless Rift', tag: 'VOID & CRYSTAL', mult: 1.75, element: 'cryo', boss: 'Abyssal Sovereign', bossShape: 'void', art: 'UI_NameCardPic_AbyssP', base: '#29284f', light: '#5b5191', dark: '#17152e', path: '#6e6289', edge: '#29233f', prop: '#524c7f', weather: '#c7d5ff', weatherType: 'star' }
  ];
  const BACKDROP = REGIONS.map((r) => officialArtUrls(r.art, 'namecard')[0]);
  const PROGRESS_KEY = 'loxdpsy_pq_progress_v3';
  function defaultProgress() {
    return { version: 3, primos: 3200, unlocked: STARTER_IDS.slice(), constellations: {}, limitedPity: 0, standardPity: 0, limitedFourPity: 0, standardFourPity: 0, guaranteedLimited: false, dailyDay: '', selectedHero: 'traveler', selectedRegion: 'mondstadt' };
  }
  function loadProgress() {
    const base = defaultProgress();
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      const out = Object.assign(base, raw);
      out.primos = Math.max(0, Math.min(2000000, Math.floor(Number(out.primos) || 0)));
      const validIds = new Set(HEROES.map((h) => h.id));
      out.unlocked = Array.isArray(out.unlocked) ? Array.from(new Set([...STARTER_IDS, ...out.unlocked.filter((x) => validIds.has(x))])) : STARTER_IDS.slice();
      const rawConst = out.constellations && typeof out.constellations === 'object' ? out.constellations : {};
      out.constellations = {};
      Object.keys(rawConst).forEach((id) => { if (validIds.has(id)) out.constellations[id] = Math.max(0, Math.min(6, Math.floor(Number(rawConst[id]) || 0))); });
      out.limitedPity = Math.max(0, Math.min(89, Math.floor(Number(out.limitedPity) || 0)));
      out.standardPity = Math.max(0, Math.min(89, Math.floor(Number(out.standardPity) || 0)));
      out.limitedFourPity = Math.max(0, Math.min(9, Math.floor(Number(out.limitedFourPity) || 0)));
      out.standardFourPity = Math.max(0, Math.min(9, Math.floor(Number(out.standardFourPity) || 0)));
      out.guaranteedLimited = !!out.guaranteedLimited;
      return out;
    } catch { return base; }
  }
  function saveProgressData(data) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(data)); } catch {}
  }

  const BEST_KEY = 'loxdpsy_gi_mg_best_quest';
  const SET_KEY  = 'loxdpsy_pq_settings_v2';

  const DEFAULT_SETTINGS = {
    master: 0.75,
    sfx: 0.85,
    bgm: 0.35,
    autoLevel: true,
    autoNormal: true,
    touchInput: false,
    showDmg: true,
    randBgm: false
  };

  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      return Object.assign({}, DEFAULT_SETTINGS, raw);
    } catch { return Object.assign({}, DEFAULT_SETTINGS); }
  }
  function saveSettings(s) {
    try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch {}
  }

  const ELEM = {
    pyro:    { label: 'PYRO',    col: '#ff8a3d', hi: '#ffd09c', dark: '#b83c10', bg: 'linear-gradient(180deg,#f97316,#c2410c)' },
    electro: { label: 'ELECTRO', col: '#c084fc', hi: '#f0d9ff', dark: '#6b21a8', bg: 'linear-gradient(180deg,#9333ea,#581c87)' },
    cryo:    { label: 'CRYO',    col: '#7dd3fc', hi: '#e0f7ff', dark: '#0e7490', bg: 'linear-gradient(180deg,#38bdf8,#0e7490)' },
    hydro:   { label: 'HYDRO',   col: '#3b82f6', hi: '#bfdbfe', dark: '#1d4ed8', bg: 'linear-gradient(180deg,#2563eb,#1e3a8a)' },
    anemo:   { label: 'ANEMO',   col: '#5eead4', hi: '#ccfbf1', dark: '#0f766e', bg: 'linear-gradient(180deg,#14b8a6,#115e59)' },
    geo:     { label: 'GEO',     col: '#e8bc68', hi: '#fff0b3', dark: '#936329', bg: 'linear-gradient(180deg,#e6ad49,#9c6428)' },
    dendro:  { label: 'DENDRO',  col: '#8ad66b', hi: '#dcffab', dark: '#328343', bg: 'linear-gradient(180deg,#6fb84c,#246641)' }
  };

  const HEROES = [
    { id: 'traveler', name: 'Traveler', elem: 'anemo', weapon: 'Sword', style: 'sword', star: 4, free: true, hp: 138, spd: 232, atk: 25, hair: '#d5ad48', hairHi: '#fff0ad', skin: '#ffe2c6', outfit: '#2b2436', trim: '#5eead4', acc: '#f8fafc', hat: 'scarf', na: { name: 'Foreign Ironwind', cd: .34, desc: 'Twin windblades; the final cut pulls foes in.' }, ca: { name: 'Gale Cross-Slash', cd: 3.1, desc: 'A broad crossing slash with a Swirl gust.' }, es: { name: 'Palm Vortex', cd: 5.8, desc: 'Draw nearby enemies into a wind funnel.' }, eb: { name: 'Gust Surge', cost: 100, desc: 'Twin sweeping Anemo tornadoes.' } },
    { id: 'amber', name: 'Amber', elem: 'pyro', weapon: 'Bow', style: 'bow', star: 4, free: true, hp: 118, spd: 238, atk: 23, hair: '#9c3c27', hairHi: '#f09455', skin: '#ffe3c8', outfit: '#9b2632', trim: '#f5b454', acc: '#382c28', hat: 'ribbon', na: { name: 'Sharpshooter', cd: .32, desc: 'Quick Pyro arrows with a bright ember trail.' }, ca: { name: 'Fiery Aim', cd: 3.4, desc: 'Charge a piercing, long-range flame arrow.' }, es: { name: 'Explosive Puppet', cd: 6.2, desc: 'Deploy Baron Bunny as a taunting Pyro decoy.' }, eb: { name: 'Fiery Rain', cost: 100, desc: 'A marked circle fills with a volley of fire.' } },
    { id: 'kaeya', name: 'Kaeya', elem: 'cryo', weapon: 'Sword', style: 'sword', star: 4, free: true, hp: 132, spd: 232, atk: 25, hair: '#26426e', hairHi: '#7cbfe9', skin: '#f4d4c1', outfit: '#18366a', trim: '#70d7f5', acc: '#f6f2e4', hat: 'eyepatch', na: { name: 'Ceremonial Bladework', cd: .32, desc: 'Three crisp Cryo-infused sword arcs.' }, ca: { name: 'Frostgnaw', cd: 3.2, desc: 'A frosty crescent cuts a line through foes.' }, es: { name: 'Frostgnaw', cd: 5.6, desc: 'A sharp Cryo fan that freezes primed enemies.' }, eb: { name: 'Glacial Waltz', cost: 100, desc: 'Three ice blades orbit and strike nearby foes.' } },
    { id: 'lisa', name: 'Lisa', elem: 'electro', weapon: 'Catalyst', style: 'catalyst', star: 4, free: true, hp: 116, spd: 215, atk: 27, hair: '#8d6545', hairHi: '#dbb18b', skin: '#ffe4d0', outfit: '#5b21b6', trim: '#f4c44e', acc: '#f8fafc', hat: 'witch', na: { name: 'Lightning Touch', cd: .36, desc: 'Homing Electro sparks arc toward nearby foes.' }, ca: { name: 'Violet Arc', cd: 3.8, desc: 'A charged thunderbolt pierces a line of enemies.' }, es: { name: 'Violet Arc Nova', cd: 6.4, desc: 'A conductive ring shocks every nearby target.' }, eb: { name: 'Lightning Rose', cost: 100, desc: 'Summon a pulsing Rose turret for ten seconds.' } },
    { id: 'barbara', name: 'Barbara', elem: 'hydro', weapon: 'Catalyst', style: 'catalyst', star: 4, free: true, hp: 148, spd: 224, atk: 20, hair: '#e3b85b', hairHi: '#fff0ad', skin: '#ffe6d2', outfit: '#41a5d4', trim: '#f9e6d0', acc: '#286d9c', hat: 'braids', na: { name: 'Whisper of Water', cd: .42, desc: 'Gentle Hydro notes ripple into small waves.' }, ca: { name: 'Let the Show Begin', cd: 3.6, desc: 'Send a broad restorative water ring outward.' }, es: { name: 'Melody Loop', cd: 7.0, desc: 'Hydro notes heal you and wet nearby enemies.' }, eb: { name: 'Shining Miracle', cost: 100, desc: 'A bright Hydro burst restores a large share of HP.' } },
    { id: 'xiangling', name: 'Xiangling', elem: 'pyro', weapon: 'Polearm', style: 'spear', star: 4, free: true, hp: 132, spd: 224, atk: 26, hair: '#242443', hairHi: '#596496', skin: '#ffe0c4', outfit: '#cf4938', trim: '#f2c452', acc: '#1e3a8a', hat: 'buns', na: { name: 'Dough-Fu Thrust', cd: .31, desc: 'A quick five-step spear combo leaves sparks.' }, ca: { name: 'Fire Drill Dash', cd: 3.4, desc: 'Lunge forward in a long Pyro sweep.' }, es: { name: 'Guoba Attack', cd: 6.5, desc: 'Drop a pepper-loving Pyro turret.' }, eb: { name: 'Pyronado', cost: 100, desc: 'A layered fire wheel orbits for nine seconds.' } },
    { id: 'noelle', name: 'Noelle', elem: 'geo', weapon: 'Claymore', style: 'claymore', star: 4, free: true, hp: 168, spd: 205, atk: 29, hair: '#9c3544', hairHi: '#f09eaa', skin: '#ffe2ca', outfit: '#f4eee1', trim: '#d5b45d', acc: '#53745e', hat: 'headband', na: { name: 'Favonius Bladework', cd: .48, desc: 'Weighty Geo claymore strikes with wide reach.' }, ca: { name: 'Sweeping Time', cd: 4.0, desc: 'A full-circle Geo claymore sweep.' }, es: { name: 'Breastplate', cd: 7.2, desc: 'Gain a Geo guard and mend a little HP.' }, eb: { name: 'Sweeping Time', cost: 100, desc: 'A radiant Geo greatsword crushes the arena.' } },
    { id: 'skirk', name: 'Skirk', elem: 'cryo', weapon: 'Sword', style: 'skirk', star: 5, free: false, hp: 156, spd: 246, atk: 33, hair: '#d9e7ef', hairHi: '#ffffff', skin: '#ffe4d8', outfit: '#253047', trim: '#8be5ff', acc: '#aab6d8', hat: 'abyss', na: { name: 'Seven-Phase Flash', cd: .24, desc: 'Seven razor-fast Cryo cuts trace a star.' }, ca: { name: 'Serpent’s Subtlety', cd: 3.2, desc: 'Phase-step through a line of foes.' }, es: { name: 'Void Rift', cd: 6.0, desc: 'Open three rifts; each releases an Abyssal slash.' }, eb: { name: 'Havoc: Ruin', cost: 100, desc: 'Shatter the false sky with a multi-angle void strike.' } },
    { id: 'diluc', name: 'Diluc', elem: 'pyro', weapon: 'Claymore', style: 'claymore', star: 5, free: false, hp: 164, spd: 218, atk: 36, hair: '#7d3033', hairHi: '#c36b52', skin: '#f4d4c3', outfit: '#342d34', trim: '#db4137', acc: '#f3c66d', hat: 'longhair', na: { name: 'Tempered Sword', cd: .42, desc: 'A heavy claymore chain with crimson sparks.' }, ca: { name: 'Searing Onslaught', cd: 3.3, desc: 'Three fiery forward slashes.' }, es: { name: 'Searing Onslaught', cd: 5.8, desc: 'A red-hot cleave burns a path ahead.' }, eb: { name: 'Dawn', cost: 100, desc: 'A phoenix-shaped fire wave sweeps the field.' } },
    { id: 'jean', name: 'Jean', elem: 'anemo', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 166, spd: 230, atk: 31, hair: '#e3cda0', hairHi: '#fff4ce', skin: '#f7dbc8', outfit: '#f0eee5', trim: '#69caa9', acc: '#bc4242', hat: 'ponytail', na: { name: 'Favonius Bladework', cd: .34, desc: 'A precise Anemo sword string.' }, ca: { name: 'Gale Blade', cd: 3.6, desc: 'Pull foes in, then send them flying.' }, es: { name: 'Gale Blade', cd: 6.2, desc: 'A palm gust launches a line of enemies.' }, eb: { name: 'Dandelion Breeze', cost: 100, desc: 'A healing field pulses with Anemo force.' } },
    { id: 'mona', name: 'Mona', elem: 'hydro', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 124, spd: 232, atk: 34, hair: '#3f3a76', hairHi: '#8586cf', skin: '#f7ddca', outfit: '#272c70', trim: '#f2d36d', acc: '#bd4e9c', hat: 'astrologer', na: { name: 'Ripple of Fate', cd: .35, desc: 'Hydro stars seek enemies and leave droplets.' }, ca: { name: 'Mirror Reflection', cd: 3.5, desc: 'A charged wave marks and bursts the nearest foe.' }, es: { name: 'Mirror Reflection', cd: 6.2, desc: 'A phantom decoy detonates in a Hydro ring.' }, eb: { name: 'Stellaris Phantasm', cost: 100, desc: 'A starry Hydro field traps then detonates.' } },
    { id: 'keqing', name: 'Keqing', elem: 'electro', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 128, spd: 248, atk: 34, hair: '#74539d', hairHi: '#c7a7ec', skin: '#ffe4d1', outfit: '#4c267c', trim: '#c4a5ec', acc: '#f5df85', hat: 'twin-tail', na: { name: 'Yunlai Swordsmanship', cd: .28, desc: 'Rapid Electro twin cuts with a violet edge.' }, ca: { name: 'Stellar Restoration', cd: 3.0, desc: 'A quick dash slash through a marked target.' }, es: { name: 'Stellar Restoration', cd: 5.4, desc: 'Blink to a thunder mark and burst outward.' }, eb: { name: 'Starward Sword', cost: 100, desc: 'A lightning-fast multi-slash storm.' } },
    { id: 'qiqi', name: 'Qiqi', elem: 'cryo', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 158, spd: 218, atk: 27, hair: '#a8d8dc', hairHi: '#f2ffff', skin: '#ffe5d5', outfit: '#9fc6d2', trim: '#7e496c', acc: '#e5c36c', hat: 'talisman', na: { name: 'Ancient Sword Art', cd: .38, desc: 'Cool blue Cryo sword arcs.' }, ca: { name: 'Adeptus Art', cd: 3.6, desc: 'A talisman slash marks nearby foes.' }, es: { name: 'Herald of Frost', cd: 7.2, desc: 'A healing spirit orbits and chills enemies.' }, eb: { name: 'Adeptus Art: Preserver', cost: 100, desc: 'Mark all enemies; hits restore your HP.' } },
    { id: 'tighnari', name: 'Tighnari', elem: 'dendro', weapon: 'Bow', style: 'bow', star: 5, free: false, hp: 136, spd: 235, atk: 32, hair: '#33463c', hairHi: '#8aaa6b', skin: '#f1d2bb', outfit: '#c8ad75', trim: '#77b852', acc: '#e1cb9e', hat: 'ears', na: { name: 'Khanda Barrier-Buster', cd: .34, desc: 'Dendro arrows bloom into leaf sigils.' }, ca: { name: 'Vijnana-Phala Mine', cd: 3.4, desc: 'A charged arrow splits into homing blooms.' }, es: { name: 'Vijnana-Phala Mine', cd: 6.4, desc: 'Create a Dendro field with tracking seeds.' }, eb: { name: 'Fashioner’s Tanglevine Shaft', cost: 100, desc: 'A volley of homing Dendro shafts.' } },
    { id: 'dehya', name: 'Dehya', elem: 'pyro', weapon: 'Claymore', style: 'claymore', star: 5, free: false, hp: 186, spd: 222, atk: 35, hair: '#5e303b', hairHi: '#ba6872', skin: '#c98966', outfit: '#292532', trim: '#d84d42', acc: '#e5b55d', hat: 'mane', na: { name: 'Gold-Duster Assault', cd: .42, desc: 'Powerful Pyro greatsword combo.' }, ca: { name: 'Molten Inferno', cd: 3.8, desc: 'A flaming leap lands in a broad shock ring.' }, es: { name: 'Molten Inferno', cd: 7.0, desc: 'Create a fiery field and absorb a hit.' }, eb: { name: 'The Lioness’s Bite', cost: 100, desc: 'A blazing rush of rapid fist strikes.' } },
    { id: 'mizuki', name: 'Mizuki', elem: 'anemo', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 142, spd: 240, atk: 31, hair: '#d8bfd7', hairHi: '#fff0f6', skin: '#f8decf', outfit: '#40314e', trim: '#e9a9c8', acc: '#c7a45d', hat: 'fox', na: { name: 'Aisa Utamakura', cd: .36, desc: 'Dreamlike Anemo fans spiral toward foes.' }, ca: { name: 'Dreamdrifter', cd: 3.4, desc: 'A floating gust gathers foes into a swirl.' }, es: { name: 'Floating Dream', cd: 6.4, desc: 'Sail through a wide, healing wind field.' }, eb: { name: 'Secret Spring Fairy', cost: 100, desc: 'A dreamy Anemo cyclone deals repeated Swirl.' } }
  ];

  // "Assemble Your Build" upgrade pool (matches image-255 style w/ level pips!)
  const BUILDS = [
    { id: 'wheel',   name: 'Wheel of Misfortune', max: 6, icon: 'wheel',  desc: 'Adds orbiting elemental star blades dealing AoE contact damage.' },
    { id: 'dumpty',  name: 'Jumpy Dumpty',        max: 6, icon: 'bomb',   desc: 'Periodically tosses bouncing Pyro mines that explode on foes.' },
    { id: 'rain',    name: 'Rainscreen Swords',   max: 6, icon: 'sword',  desc: 'Fires automatic homing Hydro swords priming Vaporize & Freeze.' },
    { id: 'oz',      name: 'Electro Feather',     max: 6, icon: 'bolt',   desc: 'Calls down chain lightning strikes on random nearby enemies.' },
    { id: 'frost',   name: 'Spirit Ice Charm',    max: 6, icon: 'ice',    desc: 'Emits chilling Cryo frost spikes freezing wet targets.' },
    { id: 'swirl',   name: 'Windrise Flute',      max: 6, icon: 'wind',   desc: 'Fires gust waves that knock slimes back & trigger Swirl.' },
    { id: 'witch',   name: 'Crimson Witch Hat',   max: 5, icon: 'hat',    desc: '+22% Attack DMG & +30% Elemental Reaction multiplier.' },
    { id: 'fav',     name: 'Favonius Codex',      max: 5, icon: 'book',   desc: '-14% Skill cooldowns & +22% Elemental Burst energy gain.' },
    { id: 'sweet',   name: 'Sweet Madame Basket', max: 5, icon: 'food',   desc: 'Restore 45% HP now, +26 Max HP & gentle passive regen.' },
    { id: 'magnet',  name: 'Anemoculus Compass',  max: 5, icon: 'orb',    desc: '+45% XP gem pickup radius & +9% move speed.' }
  ];

  const PAIMON_LINES = [
    'Ooh! Mix two elements for huge reactions!',
    'Pyro + Electro goes BOOM with overload!',
    'Hydro + Cryo freezes slimes right in place!',
    'Press [C] for Charged, [E] Skill, [Q] Burst!',
    'Watch out for Pyro Grenadier Hilichurls!',
    'Golden chests drop bonus builds & Mora!',
    'Paimon thinks your build is getting super strong!'
  ];

  // ── Pure Procedural 16-bit Pixel Sprite Bakery (cached ONCE at boot!) ───────
  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return [c, g];
  }

  function px(g, x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }

  function flashCopy(src) {
    const [c, g] = mkCanvas(src.width, src.height);
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,255,255,0.82)';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function shade(hex, amount) {
    const raw = String(hex || '#ffffff').replace('#', '');
    const n = parseInt(raw.length === 3 ? raw.split('').map((x) => x + x).join('') : raw, 16) || 0xffffff;
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
    const gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (n & 255) + amount));
    return `rgb(${r},${gg},${b})`;
  }

  // Offscreen-baked 32x36 chibi character art. Every sprite is shaded once;
  // the arena only performs nearest-neighbour blits, never per-frame drawing.
  function bakeHero(h, frame) {
    const [c, g] = mkCanvas(32, 36);
    const bob = frame ? 1 : 0;
    const outline = '#251a29';
    const hairShade = shade(h.hair, -32);
    const clothShade = shade(h.outfit, -34);
    const clothHi = shade(h.outfit, 32);
    const gold = h.trim || '#f4c44e';
    // Ground shadow, boots and articulated legs
    px(g, 6, 33, 20, 2, 'rgba(0,0,0,.30)');
    px(g, 10, 28 + bob, 5, 5, outline); px(g, 18, 28 + (frame ? 0 : 1), 5, 5, outline);
    px(g, 11, 29 + bob, 3, 3, '#352d38'); px(g, 19, 29 + (frame ? 0 : 1), 3, 3, '#352d38');
    px(g, 9, 31 + bob, 7, 3, h.acc || '#483c37'); px(g, 17, 31 + (frame ? 0 : 1), 7, 3, h.acc || '#483c37');
    px(g, 8, 33 + bob, 9, 2, shade(h.acc || '#483c37', -28)); px(g, 16, 33 + (frame ? 0 : 1), 9, 2, shade(h.acc || '#483c37', -28));
    // Back hair, cape and shoulder silhouette
    px(g, 8, 5 + bob, 17, 15, outline);
    px(g, 7, 12 + bob, 18, 14, outline);
    px(g, 8, 14 + bob, 16, 12, clothShade);
    px(g, 9, 15 + bob, 14, 10, h.outfit);
    px(g, 10, 16 + bob, 4, 8, clothHi);
    px(g, 18, 16 + bob, 4, 9, shade(h.outfit, -16));
    px(g, 14, 16 + bob, 4, 10, gold);
    px(g, 14, 19 + bob, 4, 2, h.acc || '#f4c44e');
    px(g, 11, 24 + bob, 11, 3, shade(h.outfit, -10));
    // Cape tails / element-colored trim
    px(g, 6, 19 + bob, 3, 8, h.trim); px(g, 23, 18 + bob, 3, 8, h.trim);
    px(g, 7, 25 + bob, 3, 3, shade(h.trim, -30)); px(g, 23, 24 + bob, 3, 4, shade(h.trim, -30));
    // Arms with shaded cuffs and gloves
    px(g, 5, 15 + bob, 5, 9, outline); px(g, 22, 15 + bob, 5, 9, outline);
    px(g, 6, 16 + bob, 3, 6, h.skin); px(g, 23, 16 + bob, 3, 6, h.skin);
    px(g, 5, 21 + bob, 5, 3, h.acc || '#f2d0b7'); px(g, 23, 21 + bob, 4, 3, h.acc || '#f2d0b7');
    px(g, 6, 22 + bob, 3, 1, '#fff0d9'); px(g, 23, 22 + bob, 3, 1, '#fff0d9');
    // Head outline and warm shaded face
    px(g, 8, 3 + bob, 16, 15, outline);
    px(g, 9, 5 + bob, 14, 12, h.skin);
    px(g, 10, 6 + bob, 12, 2, shade(h.skin, 14));
    px(g, 9, 10 + bob, 2, 4, shade(h.skin, -12)); px(g, 21, 10 + bob, 2, 4, shade(h.skin, -12));
    px(g, 11, 12 + bob, 2, 2, '#ee9a9a'); px(g, 19, 12 + bob, 2, 2, '#ee9a9a');
    // Face: eye glints, eyebrows and little confident smile
    px(g, 11, 9 + bob, 4, 1, hairShade); px(g, 18, 9 + bob, 4, 1, hairShade);
    px(g, 12, 10 + bob, 2, 3, '#21182a'); px(g, 19, 10 + bob, 2, 3, '#21182a');
    px(g, 12, 10 + bob, 1, 1, '#ffffff'); px(g, 19, 10 + bob, 1, 1, '#ffffff');
    px(g, 15, 14 + bob, 3, 1, '#9f4b57');
    // Layered fringe and side locks
    px(g, 7, 3 + bob, 18, 7, outline);
    px(g, 8, 3 + bob, 16, 5, h.hair);
    px(g, 9, 3 + bob, 11, 2, h.hairHi);
    px(g, 8, 5 + bob, 5, 7, h.hair); px(g, 20, 5 + bob, 4, 8, h.hair);
    px(g, 12, 7 + bob, 5, 3, h.hair); px(g, 17, 6 + bob, 3, 3, h.hairHi);
    px(g, 9, 7 + bob, 2, 3, hairShade); px(g, 22, 8 + bob, 2, 3, hairShade);
    // Signature silhouette/accessory — deliberately distinct by hero.
    if (h.hat === 'buns') {
      px(g, 4, 2 + bob, 6, 6, outline); px(g, 5, 2 + bob, 4, 4, h.hair); px(g, 6, 2 + bob, 2, 1, gold);
      px(g, 22, 2 + bob, 6, 6, outline); px(g, 23, 2 + bob, 4, 4, h.hair); px(g, 24, 2 + bob, 2, 1, gold);
    } else if (h.hat === 'beret' || h.hat === 'ribbon') {
      px(g, 8, 1 + bob, 17, 5, outline); px(g, 9, 1 + bob, 14, 3, h.hat === 'beret' ? '#a92c31' : '#bd4038');
      px(g, 11, 1 + bob, 8, 1, shade(h.outfit, 45)); px(g, 23, 2 + bob, 5, 4, gold);
    } else if (h.hat === 'witch' || h.hat === 'astrologer') {
      px(g, 5, 3 + bob, 23, 3, outline); px(g, 7, 2 + bob, 18, 3, h.hat === 'witch' ? '#47236f' : '#292756');
      px(g, 12, 0 + bob, 12, 4, h.hat === 'witch' ? '#5b21b6' : '#4b438e'); px(g, 14, 4 + bob, 8, 1, gold);
      px(g, 20, 2 + bob, 2, 2, '#fbe6a2');
    } else if (h.hat === 'scarf' || h.hat === 'headband' || h.hat === 'talisman') {
      px(g, 8, 3 + bob, 17, 2, h.hat === 'headband' ? '#8d2838' : '#f2ead8');
      px(g, 17, 4 + bob, 8, 2, gold);
      if (h.hat === 'talisman') { px(g, 13, 0 + bob, 7, 4, '#f4efe0'); px(g, 15, 1 + bob, 3, 1, '#ac3b45'); }
    } else if (h.hat === 'eyepatch') {
      px(g, 18, 9 + bob, 5, 4, '#171421'); px(g, 17, 8 + bob, 7, 1, '#d8ecf0');
      px(g, 6, 7 + bob, 3, 8, h.hair); px(g, 24, 9 + bob, 4, 8, h.hair);
    } else if (h.hat === 'abyss') {
      px(g, 5, 4 + bob, 5, 13, '#f4f2ed'); px(g, 23, 4 + bob, 5, 15, '#d8e8f4');
      px(g, 6, 4 + bob, 2, 7, '#ffffff'); px(g, 24, 5 + bob, 2, 8, '#ffffff');
      px(g, 11, 1 + bob, 10, 2, '#dff7ff');
    } else if (h.hat === 'ears' || h.hat === 'fox') {
      px(g, 6, 0 + bob, 7, 8, outline); px(g, 7, 1 + bob, 4, 6, h.hair);
      px(g, 20, 0 + bob, 7, 8, outline); px(g, 21, 1 + bob, 4, 6, h.hair);
      px(g, 8, 2 + bob, 2, 3, h.trim); px(g, 22, 2 + bob, 2, 3, h.trim);
    } else if (h.hat === 'twin-tail' || h.hat === 'ponytail' || h.hat === 'longhair' || h.hat === 'mane' || h.hat === 'braids') {
      px(g, 23, 5 + bob, 5, 12, h.hair); px(g, 24, 8 + bob, 4, 8, h.hairHi);
      if (h.hat === 'twin-tail') { px(g, 5, 5 + bob, 5, 12, h.hair); px(g, 6, 8 + bob, 3, 8, h.hairHi); }
      if (h.hat === 'mane') { px(g, 3, 9 + bob, 5, 14, hairShade); px(g, 24, 8 + bob, 5, 15, hairShade); }
    }
    // Elemental brooch and stitch highlights
    px(g, 15, 18 + bob, 3, 3, ELEM[h.elem].dark); px(g, 16, 18 + bob, 1, 1, '#ffffff');
    px(g, 10, 25 + bob, 3, 1, gold); px(g, 20, 26 + bob, 3, 1, gold);
    return c;
  }

  function bakePaimon(frame) {
    const [c, g] = mkCanvas(32, 32);
    const bob = frame ? 1 : 0;
    px(g, 6, 29, 20, 2, 'rgba(0,0,0,.24)');
    // Star-ring and tiny floating cape
    px(g, 10, 1 + bob, 12, 2, '#4d3d74'); px(g, 7, 3 + bob, 18, 2, '#f4c44e');
    px(g, 9, 4 + bob, 14, 2, '#fff2b3'); px(g, 14, 0 + bob, 5, 2, '#f9dc72');
    px(g, 4, 17 + bob, 24, 11, '#1c1b45'); px(g, 7, 19 + bob, 18, 8, '#25275c');
    px(g, 8, 21 + bob, 5, 2, '#f4c44e'); px(g, 20, 22 + bob, 4, 2, '#70d8fa');
    px(g, 6, 25 + bob, 7, 3, '#f7f5f0'); px(g, 20, 25 + bob, 7, 3, '#f7f5f0');
    // Flowing white hair / head, finely stepped fringe
    px(g, 7, 7 + bob, 18, 13, '#342445');
    px(g, 8, 7 + bob, 16, 11, '#f9f6ed');
    px(g, 10, 6 + bob, 12, 2, '#ffffff'); px(g, 8, 9 + bob, 4, 7, '#ffffff');
    px(g, 20, 8 + bob, 5, 8, '#eeebef');
    px(g, 6, 12 + bob, 4, 10, '#e7e4eb'); px(g, 22, 13 + bob, 4, 9, '#e7e4eb');
    px(g, 9, 16 + bob, 14, 3, '#f3d9c9');
    px(g, 11, 15 + bob, 2, 1, '#27223d'); px(g, 19, 15 + bob, 2, 1, '#27223d');
    px(g, 13, 17 + bob, 2, 1, '#c9717e'); px(g, 17, 17 + bob, 2, 1, '#c9717e');
    // Sleeves, star cuffs, gold buttons
    px(g, 4, 19 + bob, 5, 7, '#e7e3ea'); px(g, 23, 19 + bob, 5, 7, '#e7e3ea');
    px(g, 4, 24 + bob, 6, 3, '#d3a563'); px(g, 22, 24 + bob, 6, 3, '#d3a563');
    px(g, 14, 21 + bob, 4, 4, '#f4c44e'); px(g, 15, 22 + bob, 2, 2, '#fff6d2');
    // Paimon holds a little red-and-gold treasure chest on the title splash
    px(g, 19, 22 + bob, 10, 6, '#5b291a'); px(g, 20, 21 + bob, 8, 2, '#a64a23');
    px(g, 20, 23 + bob, 8, 4, '#bd5a2b'); px(g, 19, 24 + bob, 10, 2, '#f2c44f');
    px(g, 23, 23 + bob, 2, 5, '#ffe893'); px(g, 24, 25 + bob, 1, 2, '#fff6d1');
    // Floating star
    px(g, 27, 11 + bob, 3, 3, '#fff4b8'); px(g, 28, 10 + bob, 1, 5, '#ffffff');
    return c;
  }

  function bakeSlime(kind, frame) {
    const [c, g] = mkCanvas(28, 28);
    const hop = frame ? 1 : 0;
    const cols = {
      pyro:    { o: '#702817', d: '#c94322', m: '#f47a35', h: '#ffc176', t: '#ffe66d', low: '#b73720' },
      hydro:   { o: '#17426e', d: '#1874a8', m: '#43b9e9', h: '#b7f1ff', t: '#f0ffff', low: '#267bb4' },
      cryo:    { o: '#326074', d: '#4ba9c2', m: '#8ee4ed', h: '#f5ffff', t: '#ffffff', low: '#588fa5' },
      electro: { o: '#49336f', d: '#7842b3', m: '#ae6ce0', h: '#efd5ff', t: '#fff2a6', low: '#70409a' },
      anemo:   { o: '#235e51', d: '#32977a', m: '#58cca0', h: '#c7ffe8', t: '#ffffff', low: '#318b70' },
      geo:     { o: '#71502f', d: '#aa793b', m: '#d8ae59', h: '#ffebaa', t: '#fff4c6', low: '#986738' },
      dendro:  { o: '#365e35', d: '#4c984c', m: '#83d76a', h: '#dcffb7', t: '#fff7c9', low: '#47823f' }
    }[kind] || { o: '#17426e', d: '#1874a8', m: '#43b9e9', h: '#b7f1ff', t: '#f0ffff', low: '#267bb4' };
    const y = hop;
    px(g, 5, 26, 18, 2, 'rgba(0,0,0,.25)');
    // Hand-stepped outline, deep side-shading, softly rounded dome
    px(g, 8, 8 + y, 12, 2, cols.o); px(g, 5, 10 + y, 18, 3, cols.o);
    px(g, 3, 13 + y, 22, 9 - y, cols.o); px(g, 5, 21 + y, 18, 3, cols.o);
    px(g, 7, 9 + y, 14, 3, cols.d); px(g, 5, 12 + y, 18, 9 - y, cols.m);
    px(g, 7, 19 + y, 14, 3, cols.d); px(g, 6, 14 + y, 3, 7, cols.low);
    px(g, 9, 11 + y, 6, 2, cols.h); px(g, 7, 13 + y, 3, 3, cols.h);
    px(g, 18, 14 + y, 3, 6, shade(cols.m, 24));
    // Big glossy vertical eyes, cheeks and small gleams
    px(g, 9, 16 + y, 3, 6, '#183046'); px(g, 17, 16 + y, 3, 6, '#183046');
    px(g, 10, 17 + y, 1, 3, '#ffffff'); px(g, 18, 17 + y, 1, 3, '#ffffff');
    px(g, 7, 19 + y, 2, 1, '#ffd7ce'); px(g, 20, 19 + y, 2, 1, '#ffd7ce');
    // Elemental crest / cap distinct for each slime type
    if (kind === 'pyro') {
      px(g, 12, 4 + y, 5, 5, '#cf3e28'); px(g, 13, 2 + y, 3, 5, '#ff8b39');
      px(g, 14, 1 + y, 2, 4, '#ffe26d'); px(g, 10, 7 + y, 3, 2, '#ffbc55');
    } else if (kind === 'hydro') {
      px(g, 11, 6 + y, 7, 4, '#277ab4'); px(g, 13, 4 + y, 5, 4, '#8ee6ff');
      px(g, 17, 6 + y, 4, 3, '#d5faff'); px(g, 20, 11 + y, 2, 2, '#ffffff');
    } else if (kind === 'cryo') {
      px(g, 4, 9 + y, 20, 4, '#e9fcff'); px(g, 7, 7 + y, 5, 3, '#ffffff');
      px(g, 17, 7 + y, 5, 3, '#d9f8ff'); px(g, 13, 5 + y, 3, 4, '#ffffff');
      px(g, 14, 6 + y, 1, 4, '#71cce2'); px(g, 12, 7 + y, 5, 1, '#71cce2');
    } else if (kind === 'electro') {
      px(g, 8, 8 + y, 3, 4, '#f4d64e'); px(g, 7, 5 + y, 3, 4, '#ba78ed');
      px(g, 6, 4 + y, 2, 3, '#ffe873'); px(g, 20, 8 + y, 3, 3, '#f4d64e');
      px(g, 21, 5 + y, 3, 3, '#ba78ed'); px(g, 22, 4 + y, 2, 3, '#ffe873');
      px(g, 11, 15 + y, 8, 1, '#efdbff');
    } else if (kind === 'anemo') {
      px(g, 4, 11 + y, 3, 4, '#effff5'); px(g, 21, 11 + y, 3, 4, '#effff5');
      px(g, 12, 5 + y, 5, 4, '#9bf0cc'); px(g, 13, 6 + y, 3, 2, '#ffffff');
    } else if (kind === 'geo') {
      px(g, 11, 6 + y, 8, 5, '#d39a45'); px(g, 13, 4 + y, 5, 4, '#f7d786');
      px(g, 15, 7 + y, 2, 4, '#fff2b3');
    } else if (kind === 'dendro') {
      px(g, 11, 5 + y, 3, 7, '#4b9e47'); px(g, 14, 3 + y, 5, 6, '#86db62');
      px(g, 17, 5 + y, 5, 4, '#c8f78a'); px(g, 14, 5 + y, 2, 2, '#eaffb8');
    }
    return c;
  }

  function bakeHili(variant, frame) {
    const big = variant === 'mita' || variant === 'herald';
    const size = big ? 48 : 32;
    const [c, g] = mkCanvas(size, size);
    const b = frame ? 1 : 0;
    if (variant === 'mita') {
      px(g, 6, 44, 36, 3, 'rgba(0,0,0,.32)');
      px(g, 13, 32 + b, 9, 10, '#2b211d'); px(g, 28, 32 + (frame ? 0 : 1), 9, 10, '#2b211d');
      px(g, 11, 38 + b, 13, 6, '#382a25'); px(g, 26, 38 + (frame ? 0 : 1), 13, 6, '#382a25');
      px(g, 9, 17 + b, 31, 20, '#201916'); px(g, 12, 18 + b, 25, 17, '#593e2d');
      px(g, 8, 14 + b, 33, 8, '#a85221'); px(g, 10, 12 + b, 30, 8, '#d17a30');
      px(g, 14, 16 + b, 21, 13, '#34231e'); px(g, 16, 18 + b, 17, 9, '#f4ead6');
      px(g, 20, 19 + b, 4, 4, '#271d1e'); px(g, 27, 19 + b, 4, 4, '#271d1e');
      px(g, 21, 20 + b, 2, 2, '#ffe7a5'); px(g, 28, 20 + b, 2, 2, '#ffe7a5');
      // carved sun-swirl mask and dark rabbit-ear silhouette
      px(g, 23, 23 + b, 3, 2, '#b54a31'); px(g, 25, 21 + b, 3, 2, '#b54a31');
      px(g, 6, 6 + b, 9, 13, '#2a211f'); px(g, 9, 2 + b, 5, 13, '#dddfdc');
      px(g, 34, 7 + b, 8, 12, '#2a211f'); px(g, 35, 1 + b, 5, 14, '#d6d9d6');
      px(g, 8, 4 + b, 3, 8, '#7b7068'); px(g, 37, 3 + b, 2, 9, '#6e665f');
      // Massive wood haft and blazing axe head
      px(g, 40, 16 + b, 4, 27, '#58331e'); px(g, 41, 20 + b, 2, 19, '#a36a31');
      px(g, 35, 10 + b, 12, 12, '#292431'); px(g, 34, 8 + b, 13, 8, '#96a2a4');
      px(g, 36, 9 + b, 9, 5, '#d8dedb'); px(g, 37, 10 + b, 5, 2, '#fff4d4');
      px(g, 35, 13 + b, 10, 2, '#6f7b83'); px(g, 38, 8 + b, 7, 2, '#fd8e39');
      px(g, 12, 29 + b, 24, 3, '#d9a348'); px(g, 14, 32 + b, 20, 2, '#30251f');
      return c;
    }
    if (variant === 'herald') {
      px(g, 7, 44, 34, 3, 'rgba(0,0,0,.34)');
      px(g, 12, 18 + b, 25, 23, '#101a31'); px(g, 15, 20 + b, 19, 18, '#263e77');
      px(g, 19, 21 + b, 10, 17, '#38bdf8'); px(g, 14, 11 + b, 22, 12, '#14182a');
      px(g, 17, 13 + b, 16, 8, '#314677'); px(g, 20, 14 + b, 10, 6, '#8deaff');
      px(g, 22, 15 + b, 5, 3, '#0f213a');
      px(g, 11, 8 + b, 7, 12, '#dbeeff'); px(g, 32, 8 + b, 7, 12, '#dbeeff');
      px(g, 12, 5 + b, 4, 7, '#ffffff'); px(g, 34, 5 + b, 4, 7, '#ffffff');
      px(g, 5, 22 + b, 12, 4, '#65d9f2'); px(g, 32, 22 + b, 12, 4, '#65d9f2');
      px(g, 8, 23 + b, 5, 2, '#e3fbff'); px(g, 36, 23 + b, 5, 2, '#e3fbff');
      px(g, 18, 34 + b, 12, 4, '#a1efff'); px(g, 20, 37 + b, 8, 3, '#d8f9ff');
      return c;
    }
    // 32x32 Hilichurl / Pyro Berserker, with layered fur, carved mask, ears and gear.
    px(g, 6, 30, 20, 2, 'rgba(0,0,0,.29)');
    px(g, 10, 24 + b, 5, 6, '#2a211e'); px(g, 19, 24 + (frame ? 0 : 1), 5, 6, '#2a211e');
    px(g, 8, 28 + b, 8, 3, '#39251d'); px(g, 18, 28 + (frame ? 0 : 1), 8, 3, '#39251d');
    px(g, 7, 15 + b, 19, 12, '#241b1b'); px(g, 9, 16 + b, 15, 9, variant === 'bomb' ? '#9c342a' : '#71533c');
    px(g, 5, 12 + b, 23, 7, '#544136'); px(g, 7, 10 + b, 19, 6, '#c9b89b');
    px(g, 10, 11 + b, 14, 9, '#f3ead7'); px(g, 12, 12 + b, 10, 6, '#e0d6c4');
    // Face mask with tiny carved swirl and black eye slits
    px(g, 12, 14 + b, 3, 3, '#211d1d'); px(g, 19, 14 + b, 3, 3, '#211d1d');
    px(g, 13, 14 + b, 1, 1, '#fff4dc'); px(g, 20, 14 + b, 1, 1, '#fff4dc');
    px(g, 16, 12 + b, 2, 2, '#b83e33'); px(g, 15, 16 + b, 4, 2, '#bd5a38');
    px(g, 17, 17 + b, 3, 2, '#9e4434'); px(g, 19, 17 + b, 2, 1, '#f0c186');
    // Rabbit ears in soot-dark fur, beige ridges and wood/pyro props
    px(g, 7, 3 + b, 6, 11, '#211a1c'); px(g, 9, 1 + b, 3, 11, '#c9c3b8');
    px(g, 21, 4 + b, 6, 11, '#211a1c'); px(g, 22, 2 + b, 3, 11, '#d5cec1');
    px(g, 10, 3 + b, 1, 6, '#837a72'); px(g, 23, 4 + b, 1, 6, '#837a72');
    if (variant === 'bomb') {
      px(g, 25, 8 + b, 6, 7, '#73251c'); px(g, 26, 7 + b, 4, 8, '#f97316');
      px(g, 27, 5 + b, 2, 4, '#fde047'); px(g, 26, 10 + b, 3, 2, '#fff0a2');
      px(g, 24, 7 + b, 2, 2, '#f4c44e');
    } else {
      px(g, 26, 12 + b, 3, 14, '#744322'); px(g, 27, 14 + b, 1, 9, '#ba7b3c');
      px(g, 24, 10 + b, 7, 5, '#d1d5d2'); px(g, 25, 9 + b, 5, 2, '#f0f1e8');
    }
    px(g, 9, 20 + b, 5, 2, '#d9c38d'); px(g, 20, 20 + b, 4, 2, '#d9c38d');
    return c;
  }

  function bakeIcon(kind) {
    const [c, g] = mkCanvas(24, 24);
    g.scale(2, 2);
    if (kind === 'wheel') {
      px(g, 3, 1, 6, 10, '#f4c44e'); px(g, 1, 3, 10, 6, '#f4c44e');
      px(g, 3, 3, 6, 6, '#7c3aed'); px(g, 5, 5, 2, 2, '#fde047');
    } else if (kind === 'bomb') {
      px(g, 3, 3, 6, 7, '#dc2626'); px(g, 2, 5, 8, 4, '#ef4444');
      px(g, 4, 5, 4, 3, '#fef3c7'); px(g, 5, 1, 2, 2, '#fde047');
    } else if (kind === 'sword') {
      px(g, 8, 1, 2, 2, '#e0f2fe'); px(g, 6, 3, 3, 3, '#38bdf8');
      px(g, 4, 5, 3, 3, '#2563eb'); px(g, 2, 8, 3, 2, '#f4c44e');
    } else if (kind === 'bolt') {
      px(g, 6, 1, 4, 2, '#fde047'); px(g, 4, 3, 4, 2, '#c084fc');
      px(g, 3, 5, 6, 2, '#fde047'); px(g, 4, 7, 3, 4, '#a855f7');
    } else if (kind === 'ice') {
      px(g, 5, 1, 2, 10, '#bae6fd'); px(g, 1, 5, 10, 2, '#38bdf8');
      px(g, 3, 3, 6, 6, '#e0f2fe'); px(g, 5, 5, 2, 2, '#0284c7');
    } else if (kind === 'wind') {
      px(g, 1, 3, 8, 2, '#5eead4'); px(g, 3, 6, 8, 2, '#99f6e4'); px(g, 2, 9, 6, 1, '#2dd4bf');
    } else if (kind === 'hat') {
      px(g, 1, 7, 10, 3, '#991b1b'); px(g, 3, 3, 6, 4, '#dc2626');
      px(g, 5, 1, 3, 2, '#ef4444'); px(g, 3, 7, 6, 1, '#fde047');
    } else if (kind === 'book') {
      px(g, 2, 2, 8, 8, '#1d4ed8'); px(g, 3, 3, 6, 6, '#60a5fa');
      px(g, 5, 4, 2, 4, '#fde047');
    } else if (kind === 'food') {
      px(g, 2, 6, 8, 4, '#d97706'); px(g, 3, 4, 6, 4, '#f59e0b');
      px(g, 4, 3, 4, 2, '#fde68a'); px(g, 9, 5, 2, 2, '#fef9c3');
    } else {
      px(g, 3, 2, 6, 8, '#14b8a6'); px(g, 2, 4, 8, 4, '#5eead4');
      px(g, 4, 4, 3, 3, '#ffffff');
    }
    return c;
  }

  function bakeMeadowTile() {
    return bakeRegionTile(REGIONS[0]);
  }

  function bakeRegionTile(region) {
    const [c, g] = mkCanvas(192, 192);
    const seed = region.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 11);
    const next = (() => { let n = seed; return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; })();
    px(g, 0, 0, 192, 192, region.base);
    // Softly broken-up ground planes: original, baked pixel terrain for each biome.
    for (let y = 0; y < 192; y += 32) for (let x = 0; x < 192; x += 32) {
      if ((Math.floor(x / 32) + Math.floor(y / 32)) % 2 === 0) px(g, x, y, 32, 32, shade(region.base, 5));
    }
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(next() * 188), y = Math.floor(next() * 188);
      const kind = Math.floor(next() * 4);
      if (kind === 0) {
        px(g, x, y + 3, 7, 2, region.dark); px(g, x + 2, y, 2, 5, region.light); px(g, x + 7, y + 1, 2, 4, region.dark);
      } else if (kind === 1) {
        px(g, x, y, 3, 3, region.weather); px(g, x + 3, y + 2, 2, 2, region.prop);
      } else if (kind === 2) {
        px(g, x, y + 2, 8, 4, shade(region.dark, 8)); px(g, x + 2, y, 4, 3, shade(region.light, -5));
      } else {
        px(g, x, y, 4, 2, shade(region.base, 18)); px(g, x + 5, y + 4, 3, 2, shade(region.dark, 14));
      }
    }
    // Region-specific stones, blossoms, ripple marks and crystal shards.
    if (region.id === 'inazuma') {
      for (let i = 0; i < 9; i++) { const x = Math.floor(next() * 178), y = Math.floor(next() * 178); px(g, x, y, 3, 9, '#785d8f'); px(g, x - 3, y + 3, 9, 2, '#d9a5dc'); }
    } else if (region.id === 'fontaine') {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 176), y = Math.floor(next() * 176); px(g, x, y, 11, 2, '#c7f7ed'); px(g, x + 3, y + 4, 7, 2, '#3d9d9a'); }
    } else if (region.id === 'abyss') {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 180), y = Math.floor(next() * 180); px(g, x, y, 3, 8, '#b7a4f2'); px(g, x - 2, y + 3, 7, 2, '#e0d7ff'); }
    } else if (region.id === 'liyue') {
      for (let i = 0; i < 9; i++) { const x = Math.floor(next() * 176), y = Math.floor(next() * 176); px(g, x, y, 10, 5, '#8d7255'); px(g, x + 2, y - 2, 6, 3, '#d1b071'); }
    } else {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 180), y = Math.floor(next() * 180); px(g, x, y, 3, 3, '#fff4c2'); px(g, x + 1, y - 1, 1, 5, '#ffffff'); }
    }
    return c;
  }

  function bakeBoss(region, frame) {
    const [c, g] = mkCanvas(64, 64);
    const base = region.bossShape === 'dragon' ? '#29394c' : region.bossShape === 'geovishap' ? '#684e36' : region.bossShape === 'thunder' ? '#35294f' : region.bossShape === 'crab' ? '#573b38' : '#211c43';
    const mid = region.bossShape === 'dragon' ? '#52758c' : region.bossShape === 'geovishap' ? '#ba8848' : region.bossShape === 'thunder' ? '#8c56c9' : region.bossShape === 'crab' ? '#d77a4f' : '#6256a5';
    const glow = region.bossShape === 'dragon' ? '#91e3dd' : region.bossShape === 'geovishap' ? '#f5d07b' : region.bossShape === 'thunder' ? '#e7a6ff' : region.bossShape === 'crab' ? '#ffe1a2' : '#b9d3ff';
    const step = frame ? 2 : 0;
    px(g, 7, 59, 50, 4, 'rgba(0,0,0,.36)');
    // Broad silhouette wings / horns and layered torso
    if (region.bossShape === 'dragon') {
      px(g, 3, 18 + step, 18, 20, base); px(g, 43, 18 - step, 18, 20, base);
      px(g, 6, 15 + step, 14, 15, mid); px(g, 44, 15 - step, 14, 15, mid);
      px(g, 10, 18 + step, 9, 13, glow); px(g, 45, 18 - step, 8, 13, glow);
    } else if (region.bossShape === 'geovishap') {
      px(g, 8, 22, 12, 17, base); px(g, 44, 22, 12, 17, base);
      px(g, 7, 17, 8, 9, glow); px(g, 49, 17, 8, 9, glow);
      px(g, 13, 12, 10, 8, mid); px(g, 41, 12, 10, 8, mid);
    } else if (region.bossShape === 'thunder') {
      px(g, 8, 23 + step, 12, 18, base); px(g, 44, 23 - step, 12, 18, base);
      px(g, 3, 15 + step, 14, 7, mid); px(g, 47, 15 - step, 14, 7, mid);
      px(g, 8, 10, 10, 7, glow); px(g, 46, 10, 10, 7, glow);
    } else if (region.bossShape === 'crab') {
      px(g, 5, 30, 14, 12, base); px(g, 45, 30, 14, 12, base);
      px(g, 2, 23 + step, 12, 9, mid); px(g, 50, 23 - step, 12, 9, mid);
      px(g, 5, 19, 8, 6, glow); px(g, 51, 19, 8, 6, glow);
    } else {
      px(g, 2, 22 + step, 16, 17, base); px(g, 46, 22 - step, 16, 17, base);
      px(g, 5, 16 + step, 12, 13, mid); px(g, 47, 16 - step, 12, 13, mid);
      px(g, 8, 10, 8, 10, glow); px(g, 48, 10, 8, 10, glow);
    }
    // Main carapace, head, face, layered plates and crest
    px(g, 17, 17, 30, 34, '#171528'); px(g, 20, 15, 24, 33, base);
    px(g, 22, 17, 20, 27, mid); px(g, 24, 18, 15, 23, shade(mid, 18));
    px(g, 23, 9, 19, 17, '#181626'); px(g, 26, 11, 14, 12, base);
    px(g, 28, 13, 10, 7, glow); px(g, 29, 14, 3, 3, '#21182a'); px(g, 35, 14, 3, 3, '#21182a');
    px(g, 30, 14, 1, 1, '#ffffff'); px(g, 36, 14, 1, 1, '#ffffff');
    px(g, 31, 18, 5, 2, shade(glow, -28));
    // Crown/horns unique to boss silhouette
    if (region.bossShape === 'dragon') {
      px(g, 24, 4 + step, 5, 11, '#29384d'); px(g, 37, 4 - step, 5, 11, '#29384d');
      px(g, 25, 4 + step, 2, 8, glow); px(g, 38, 4 - step, 2, 8, glow);
      px(g, 18, 24 + step, 10, 4, '#72c4d4'); px(g, 39, 24 - step, 9, 4, '#72c4d4');
    } else if (region.bossShape === 'geovishap') {
      px(g, 17, 7, 12, 10, '#61452f'); px(g, 35, 7, 12, 10, '#61452f');
      px(g, 18, 7, 8, 5, '#e6bb65'); px(g, 38, 7, 8, 5, '#e6bb65');
    } else if (region.bossShape === 'thunder') {
      px(g, 20, 8, 9, 10, '#32254c'); px(g, 35, 8, 9, 10, '#32254c');
      px(g, 22, 5, 4, 8, '#c289ed'); px(g, 38, 5, 4, 8, '#c289ed');
    } else if (region.bossShape === 'crab') {
      px(g, 16, 7, 11, 11, '#553832'); px(g, 37, 7, 11, 11, '#553832');
      px(g, 17, 6, 7, 8, '#ffd080'); px(g, 40, 6, 7, 8, '#ffd080');
    } else {
      px(g, 17, 5, 12, 12, '#201a3d'); px(g, 35, 5, 12, 12, '#201a3d');
      px(g, 20, 4, 6, 11, '#bbafff'); px(g, 39, 4, 6, 11, '#bbafff');
    }
    // Chest plates, talons and elemental glow facets
    px(g, 20, 29, 24, 4, shade(base, -18)); px(g, 23, 34, 18, 3, glow);
    px(g, 26, 40, 12, 7, shade(base, -24)); px(g, 28, 47, 8, 5, '#171528');
    px(g, 16, 42, 8, 8, shade(base, -10)); px(g, 40, 42, 8, 8, shade(base, -10));
    px(g, 18, 47, 5, 6, '#e3daca'); px(g, 41, 47, 5, 6, '#e3daca');
    px(g, 25, 24, 3, 7, region.element === 'cryo' ? '#e7fbff' : glow);
    px(g, 37, 24, 3, 7, region.element === 'hydro' ? '#e3ffff' : glow);
    if (frame) { px(g, 30, 21, 5, 2, '#ffffff'); px(g, 29, 32, 7, 2, '#ffffff'); }
    return c;
  }

  const SPRITES = {
    heroes: {}, paimon: [bakePaimon(0), bakePaimon(1)], slimes: {},
    hili: [bakeHili('norm', 0), bakeHili('norm', 1)], hiliF: null,
    bomb: [bakeHili('bomb', 0), bakeHili('bomb', 1)], bombF: null,
    mita: [bakeHili('mita', 0), bakeHili('mita', 1)], mitaF: null,
    herald: [bakeHili('herald', 0), bakeHili('herald', 1)], heraldF: null,
    bosses: {}, regions: {}, icons: {}, meadow: null
  };
  HEROES.forEach((h) => { SPRITES.heroes[h.id] = [bakeHero(h, 0), bakeHero(h, 1)]; });
  ['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro'].forEach((k) => {
    const f0 = bakeSlime(k, 0), f1 = bakeSlime(k, 1);
    SPRITES.slimes[k] = [f0, f1, flashCopy(f0)];
  });
  REGIONS.forEach((r) => {
    SPRITES.regions[r.id] = bakeRegionTile(r);
    SPRITES.bosses[r.id] = [bakeBoss(r, 0), bakeBoss(r, 1)];
  });
  SPRITES.meadow = SPRITES.regions.mondstadt;
  SPRITES.hiliF = flashCopy(SPRITES.hili[0]);
  SPRITES.bombF = flashCopy(SPRITES.bomb[0]);
  SPRITES.mitaF = flashCopy(SPRITES.mita[0]);
  SPRITES.heraldF = flashCopy(SPRITES.herald[0]);
  BUILDS.forEach((b) => { SPRITES.icons[b.icon] = bakeIcon(b.icon); });

  // ── Elemental Reaction Matrix ───────────────────────────────────────────────
  function checkReaction(a, b) {
    if (!a || !b || a === b) return null;
    const pair = [a, b].sort().join('+');
    if (pair === 'hydro+pyro')    return { name: 'vaporize',        mult: 1.75, col: '#fb923c', aoe: 0 };
    if (pair === 'cryo+pyro')     return { name: 'melt',            mult: 2.0,  col: '#fdba74', aoe: 0 };
    if (pair === 'electro+pyro')  return { name: 'overload',        mult: 1.45, col: '#f43f5e', aoe: 92, kb: 170 };
    if (pair === 'cryo+hydro')    return { name: 'frozen',          mult: 1.15, col: '#7dd3fc', freeze: 2.0 };
    if (pair === 'cryo+electro')  return { name: 'superconduct',    mult: 1.3,  col: '#c4b5fd', aoe: 82 };
    if (pair === 'electro+hydro') return { name: 'electro-charged', mult: 1.35, col: '#d8b4fe', chain: true };
    if (pair === 'dendro+electro') return { name: 'quicken', mult: 1.5, col: '#a3e635', aoe: 70 };
    if (pair === 'dendro+hydro') return { name: 'bloom', mult: 1.5, col: '#86efac', aoe: 86 };
    if (pair === 'dendro+pyro') return { name: 'burning', mult: 1.7, col: '#fb923c', aoe: 64 };
    if (pair.startsWith('anemo+')) return { name: 'swirl',          mult: 1.35, col: '#5eead4', aoe: 96, spread: pair.split('+')[1] };
    if (pair.startsWith('geo+')) return { name: 'crystallize', mult: 1.25, col: '#f4c44e', aoe: 74 };
    return null;
  }

  // ── Tiny Web Audio Chiptune SFX & Soft Mondstadt Loop ───────────────────────
  function createAudio(getSet) {
    let ac = null;
    let bgmTimer = null;
    let step = 0;
    const MELODY = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99, 523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33];
    const MELODY_B = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 659.25, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 440];
    function ensure() {
      if (!ac) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) ac = new Ctx();
      }
      if (ac && ac.state === 'suspended') { try { ac.resume(); } catch {} }
      return ac;
    }
    function sfx(freq, dur = 0.08, type = 'square', vol = 0.08, endFreq = null) {
      if (!hub.isSfxOn()) return;
      const s = getSet();
      const gVol = vol * s.master * s.sfx;
      if (gVol <= 0.002) return;
      const c = ensure(); if (!c) return;
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, c.currentTime);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), c.currentTime + dur);
        g.gain.setValueAtTime(gVol, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
        o.connect(g); g.connect(c.destination);
        o.start(); o.stop(c.currentTime + dur + 0.01);
      } catch {}
    }
    function startBgm() {
      if (bgmTimer) return;
      const alt = getSet().randBgm && Math.random() > 0.5;
      const notes = alt ? MELODY_B : MELODY;
      bgmTimer = setInterval(() => {
        if (!hub.isSfxOn()) return;
        const s = getSet();
        const v = 0.032 * s.master * s.bgm;
        if (v <= 0.001) return;
        const c = ensure(); if (!c || c.state !== 'running') return;
        const f = notes[step++ % notes.length];
        try {
          const o = c.createOscillator(), g = c.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, c.currentTime);
          g.gain.setValueAtTime(v, c.currentTime);
          g.gain.exponentialRampToValueAtTime(0.0006, c.currentTime + 0.34);
          o.connect(g); g.connect(c.destination);
          o.start(); o.stop(c.currentTime + 0.35);
        } catch {}
      }, 380);
    }
    function stopBgm() {
      if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    }
    return { sfx, startBgm, stopBgm };
  }

  hub.register('paimon', {
    page: 'genshin',
    theme: 'paimon',
    desktopOnly: false,
    useThree: false,
    title: 'Paimon Quest',
    subtitle: '16-BIT PIXEL SURVIVOR · ELEMENTAL REACTIONS & BUILDS',
    backLabel: 'BACK TO GENSHIN',
    loadingLabel: 'LOADING PAIMON QUEST...',
    backdrop: BACKDROP,
    modes: [
      { id: 'quest', label: 'Paimon Quest', icon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22%3E%3Cpath fill=%22%23f4c44e%22 stroke=%22%23161028%22 stroke-width=%221.5%22 d=%22m12 1 2.7 7.3L22 11l-7.3 2.7L12 21l-2.7-7.3L2 11l7.3-2.7z%22/%3E%3C/svg%3E' }
    ],
    mount(ctx) {
      const { viewport } = ctx;
      let settings = loadSettings();
      const progress = loadProgress();
      const today = new Date().toISOString().slice(0, 10);
      const dailyReceived = progress.dailyDay === today;
      if (!dailyReceived) { progress.primos += 1600; progress.dailyDay = today; saveProgressData(progress); }
      const audio = createAudio(() => settings);

      viewport.innerHTML = `
        <div class="mg-pq-root" data-p="root">
          <canvas class="mg-pq-canvas" data-p="cv"></canvas>
          <div class="mg-pq-hud" data-p="hud" hidden>
            <div class="mg-pq-xpbar"><i data-p="xp"></i></div>
            <div class="mg-pq-topbar">
              <div class="mg-pq-cluster">
                <div class="mg-pq-hpcard">
                  <div class="mg-pq-hpcard__ava"><canvas width="32" height="36" data-p="hico"></canvas></div>
                  <div class="mg-pq-hpmeta">
                    <div class="mg-pq-hpname"><span data-p="hname">XIANGLING</span><span data-p="hptxt">130/130</span></div>
                    <div class="mg-pq-hptrack" data-p="hptr"><i data-p="hpbar" style="width:100%"></i></div>
                  </div>
                </div>
                <div class="mg-pq-stat">LV <strong data-p="lv">1</strong></div>
                <div class="mg-pq-stat">WAVE <strong data-p="wave">1</strong></div>
                <div class="mg-pq-stat">SCORE <strong data-p="score">0</strong></div>
                <div class="mg-pq-stat">KO <strong data-p="ko">0</strong></div>
                <div class="mg-pq-stat">PRIMOS <strong data-p="primos">${progress.primos.toLocaleString()}</strong></div>
              </div>
              <div class="mg-pq-cluster">
                <button type="button" class="mg-pq-lvpill" data-p="lvbtn" hidden>LEVEL UP! [TAB]</button>
                <div class="mg-pq-stat">TIME <strong data-p="time">0:00</strong></div>
                <button type="button" class="mg-pq-pausebtn" data-p="setbtn">SETTINGS</button>
                <button type="button" class="mg-pq-pausebtn" data-p="pausebtn">PAUSE [P]</button>
              </div>
            </div>
            <div class="mg-pq-bossbar" data-p="boss" hidden>
              <canvas class="mg-pq-bossbar__ico" width="64" height="64" data-p="bico"></canvas>
              <div class="mg-pq-bossbar__body"><div class="mg-pq-bossbar__head"><span data-p="bname">BOSS</span><span data-p="bhp">100%</span></div>
              <div class="mg-pq-bossbar__track"><i data-p="bfill" style="width:100%"></i></div></div>
            </div>
            <div class="mg-pq-paimon-tip" data-p="tip"></div>
            <div class="mg-pq-builds-hud" data-p="bhud"></div>
            <div class="mg-pq-skills">
              <button type="button" class="mg-pq-skill is-ready" data-sk="na"><span class="mg-pq-skill__key">LMB</span><div class="mg-pq-skill__cd" data-p="cd-na">AUTO</div><span class="mg-pq-skill__name" data-p="nm-na">Normal</span><i class="mg-pq-skill__fill" data-p="fl-na"></i></button>
              <button type="button" class="mg-pq-skill is-ready" data-sk="ca"><span class="mg-pq-skill__key">C</span><div class="mg-pq-skill__cd" data-p="cd-ca">READY</div><span class="mg-pq-skill__name" data-p="nm-ca">Charged</span><i class="mg-pq-skill__fill" data-p="fl-ca"></i></button>
              <button type="button" class="mg-pq-skill is-ready" data-sk="es"><span class="mg-pq-skill__key">E</span><div class="mg-pq-skill__cd" data-p="cd-es">READY</div><span class="mg-pq-skill__name" data-p="nm-es">Skill</span><i class="mg-pq-skill__fill" data-p="fl-es"></i></button>
              <button type="button" class="mg-pq-skill is-burst" data-sk="eb"><span class="mg-pq-skill__key">Q</span><div class="mg-pq-skill__cd" data-p="cd-eb">0%</div><span class="mg-pq-skill__name" data-p="nm-eb">Burst</span><i class="mg-pq-skill__fill" data-p="fl-eb"></i></button>
            </div>
            <div class="mg-pq-touch" data-p="touch" hidden>
              <span></span><button type="button" data-dir="u">&#9650;</button><span></span>
              <button type="button" data-dir="l">&#9664;</button><span></span><button type="button" data-dir="r">&#9654;</button>
              <span></span><button type="button" data-dir="d">&#9660;</button><span></span>
            </div>
          </div>
          <div class="mg-pq-overlay" data-p="overlay"></div>
        </div>
      `;

      const q = (k) => viewport.querySelector(`[data-p="${k}"]`);
      const cv = q('cv');
      const g = cv.getContext('2d', { alpha: false });
      const hudEl = q('hud');
      const ovEl = q('overlay');
      const touchEl = q('touch');
      let activeRegion = REGIONS.find((r) => r.id === progress.selectedRegion) || REGIONS[0];
      let regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');

      let W = 1280, H = 720, destroyed = false, rafId = 0, lastTs = performance.now();
      let screen = 'title'; // title, region, roster, wish, play, draft, pause, settings, over
      let prevScreen = 'title';
      let heroIdx = Math.max(0, HEROES.findIndex((h) => h.id === progress.selectedHero));
      let wishBanner = 'limited';
      let wishReturn = 'title';
      let rosterReturn = 'title';
      let wishRaf = 0;
      let wishTimer = 0;

      // Simulation state (zero DOM nodes per enemy!)
      let player = null;
      let enemies = [], projs = [], gems = [], chests = [], zones = [], floats = [], sparks = [], turrets = [];
      let builds = {}, pendingLevels = 0, draftChoices = [];
      let elapsed = 0, animT = 0, spawnCd = 0, chestCd = 16, score = 0, kills = 0, reactions = 0, wave = 1;
      let autoDumptyCd = 0, autoRainCd = 0, autoOzCd = 0, autoFrostCd = 0, autoWindCd = 0;
      let paimonTipTimer = 0, nextTipCd = 14, shakeT = 0, hudAcc = 0;
      let mouseX = 640, mouseY = 360, mouseDown = false;
      const keys = Object.create(null);
      const tDir = { u: false, d: false, l: false, r: false };
      const WORLD_R = 1400;
      let fences = [], props = [], shrine = { x: 260, y: -180, cd: 0 };
      let regionWeather = [];
      const isUnlocked = (id) => progress.unlocked.includes(id);
      const constellationLevel = (id = hero().id) => Math.max(0, Math.min(6, Math.floor(Number(progress.constellations[id]) || 0)));
      const saveProgress = () => saveProgressData(progress);
      const saveSelection = () => { progress.selectedHero = hero().id; progress.selectedRegion = activeRegion.id; saveProgress(); };

      function hero() { return HEROES[heroIdx] || HEROES[0]; }

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        cv.width = W;
        cv.height = H;
        g.imageSmoothingEnabled = false;
      }
      resize();

      function showTip(txt) {
        const el = q('tip');
        if (!el) return;
        el.textContent = `Paimon: "${txt}"`;
        el.classList.add('is-show');
        clearTimeout(paimonTipTimer);
        paimonTipTimer = setTimeout(() => el.classList.remove('is-show'), 3200);
      }

      function initFences() {
        fences = []; props = [];
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2;
          const dist = 390 + (i % 5) * 210;
          fences.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, w: 78 + (i % 3) * 12 });
        }
        for (let i = 0; i < 64; i++) {
          const a = i * 2.399963229728653;
          const r = 110 + (i % 9) * 112;
          props.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, kind: i % 5, seed: i });
        }
        regionWeather = Array.from({ length: 48 }, (_, i) => ({ seed: i * 73 + 19, phase: i * .71 }));
      }

      function syncTouchVisibility() {
        if (touchEl) touchEl.hidden = !settings.touchInput;
      }

      function syncBuildsHud() {
        const box = q('bhud');
        if (!box) return;
        box.innerHTML = '';
        for (const b of BUILDS) {
          const lv = builds[b.id] || 0;
          if (!lv) continue;
          const chip = document.createElement('div');
          chip.className = 'mg-pq-bchip';
          chip.title = `${b.name} Lv.${lv}`;
          const ic = document.createElement('canvas');
          ic.width = 24; ic.height = 24;
          const ig = ic.getContext('2d');
          ig.imageSmoothingEnabled = false;
          ig.drawImage(SPRITES.icons[b.icon], 0, 0, 24, 24);
          const sp = document.createElement('span');
          sp.textContent = lv;
          chip.append(ic, sp);
          box.appendChild(chip);
        }
      }

      function syncHud() {
        if (!player) return;
        const h = hero();
        q('hname').textContent = h.name.toUpperCase();
        q('hptxt').textContent = `${Math.max(0, Math.ceil(player.hp))}/${player.maxHp}`;
        const pct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
        q('hpbar').style.width = `${pct.toFixed(1)}%`;
        q('hptr').classList.toggle('is-low', pct < 32);
        q('xp').style.width = `${Math.min(100, (player.xp / player.xpNeed) * 100).toFixed(1)}%`;
        q('lv').textContent = player.lv;
        q('wave').textContent = wave;
        q('score').textContent = Math.round(score).toLocaleString();
        q('ko').textContent = kills;
        q('primos').textContent = progress.primos.toLocaleString();
        const m = Math.floor(elapsed / 60), s = Math.floor(elapsed % 60);
        q('time').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
        q('lvbtn').hidden = pendingLevels <= 0;
        if (pendingLevels > 0) q('lvbtn').textContent = `BUILD UP (${pendingLevels}) [TAB]`;

        const cdMult = Math.pow(0.86, builds.fav || 0) * Math.max(.76, 1 - constellationLevel(h.id) * .025);
        const setSk = (k, cd, maxCd, readyTxt, pctFill) => {
          const btn = viewport.querySelector(`[data-sk="${k}"]`);
          const ready = cd <= 0;
          if (btn) btn.classList.toggle('is-ready', ready);
          q(`cd-${k}`).textContent = ready ? readyTxt : `${cd.toFixed(1)}s`;
          q(`fl-${k}`).style.width = `${Math.max(0, Math.min(100, pctFill)).toFixed(0)}%`;
        };
        setSk('na', player.cdNa, h.na.cd, settings.autoNormal ? 'AUTO' : 'TAP', (1 - player.cdNa / h.na.cd) * 100);
        setSk('ca', player.cdCa, h.ca.cd * cdMult, 'READY', (1 - player.cdCa / (h.ca.cd * cdMult)) * 100);
        setSk('es', player.cdEs, h.es.cd * cdMult, 'READY', (1 - player.cdEs / (h.es.cd * cdMult)) * 100);
        const bBtn = viewport.querySelector('[data-sk="eb"]');
        const bReady = player.energy >= h.eb.cost;
        if (bBtn) bBtn.classList.toggle('is-ready', bReady);
        q('cd-eb').textContent = bReady ? 'BURST!' : `${Math.floor(player.energy)}%`;
        q('fl-eb').style.width = `${Math.min(100, player.energy)}%`;

        const boss = enemies.find((e) => e.boss);
        const bb = q('boss');
        if (boss) {
          bb.hidden = false;
          q('bname').textContent = `${activeRegion.name.toUpperCase()} · ${boss.bossName}`;
          const bi = q('bico'); const big = bi.getContext('2d'); big.imageSmoothingEnabled = false; big.clearRect(0, 0, 64, 64); big.drawImage(SPRITES.bosses[activeRegion.id][(animT * 5) & 1], 0, 0);
          const bp = Math.max(0, (boss.hp / boss.maxHp) * 100);
          q('bhp').textContent = `${Math.ceil(bp)}%`;
          q('bfill').style.width = `${bp.toFixed(1)}%`;
        } else {
          bb.hidden = true;
        }
      }

      // ── Overlays: Title (image-258), Roster (image-253), Build (image-255), Settings (image-259)
      function artMarkup(id, kind, cls = '', alt = '') {
        const url = officialArtUrls(id, kind)[0];
        const safeAlt = String(alt).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
        return `<img class="mg-pq-art-image mg-img-loading ${cls}" data-art-id="${id}" data-art-kind="${kind}" src="${url}" alt="${safeAlt}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
      }

      function wireArtImages(root = ovEl) {
        root.querySelectorAll('img[data-art-id]:not([data-art-wired])').forEach((img) => {
          img.dataset.artWired = '1';
          const urls = officialArtUrls(img.dataset.artId, img.dataset.artKind || 'avatar');
          let idx = 0;
          const loaded = () => img.classList.remove('mg-img-loading', 'mg-img-failed');
          const failed = () => {
            idx++;
            if (idx < urls.length) img.src = urls[idx];
            else { img.classList.remove('mg-img-loading'); img.classList.add('mg-img-failed'); }
          };
          img.addEventListener('load', loaded);
          img.addEventListener('error', failed);
          if (img.complete && img.naturalWidth > 0) loaded();
          else if (img.complete && img.naturalWidth === 0) failed();
        });
      }

      function exportSave() {
        const blob = new Blob([JSON.stringify({ app: 'Paimon Quest', version: 3, exportedAt: new Date().toISOString(), progress }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'paimon-quest-save.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        audio.sfx(740, .08, 'triangle', .1, 1046);
      }

      function importSaveText(text) {
        try {
          const parsed = JSON.parse(text);
          const src = parsed && parsed.progress ? parsed.progress : parsed;
          if (!src || typeof src !== 'object' || !Array.isArray(src.unlocked)) throw new Error('This file does not look like a Paimon Quest save.');
          const allowed = new Set(HEROES.map((h) => h.id));
          const unlocked = Array.from(new Set([...STARTER_IDS, ...src.unlocked.filter((id) => allowed.has(id))]));
          progress.primos = Math.max(0, Math.min(2000000, Math.floor(Number(src.primos) || 0)));
          progress.unlocked = unlocked;
          const rawConst = src.constellations && typeof src.constellations === 'object' ? src.constellations : {};
          progress.constellations = {};
          Object.keys(rawConst).forEach((id) => { if (allowed.has(id)) progress.constellations[id] = Math.max(0, Math.min(6, Math.floor(Number(rawConst[id]) || 0))); });
          progress.limitedPity = Math.max(0, Math.min(89, Math.floor(Number(src.limitedPity) || 0)));
          progress.standardPity = Math.max(0, Math.min(89, Math.floor(Number(src.standardPity) || 0)));
          progress.limitedFourPity = Math.max(0, Math.min(9, Math.floor(Number(src.limitedFourPity) || 0)));
          progress.standardFourPity = Math.max(0, Math.min(9, Math.floor(Number(src.standardFourPity) || 0)));
          progress.guaranteedLimited = !!src.guaranteedLimited;
          progress.dailyDay = typeof src.dailyDay === 'string' ? src.dailyDay : '';
          progress.selectedHero = allowed.has(src.selectedHero) && unlocked.includes(src.selectedHero) ? src.selectedHero : STARTER_IDS[0];
          progress.selectedRegion = REGIONS.some((r) => r.id === src.selectedRegion) ? src.selectedRegion : REGIONS[0].id;
          saveProgress();
          heroIdx = Math.max(0, HEROES.findIndex((h) => h.id === progress.selectedHero));
          activeRegion = REGIONS.find((r) => r.id === progress.selectedRegion) || REGIONS[0];
          regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');
          renderTitle();
          showTip('Save imported. Your heroes and wishes are ready!');
        } catch (err) {
          window.alert(err && err.message ? err.message : 'Could not import that save file.');
        }
      }

      function bindSaveControls() {
        const exp = ovEl.querySelector('[data-act="export"]');
        if (exp) exp.onclick = exportSave;
        const imp = ovEl.querySelector('[data-act="import"]');
        const file = ovEl.querySelector('[data-act="import-file"]');
        if (imp && file) {
          imp.onclick = () => file.click();
          file.onchange = () => {
            const chosen = file.files && file.files[0];
            if (!chosen) return;
            chosen.text().then(importSaveText).catch(() => window.alert('Could not read that save file.'));
          };
        }
      }

      function renderTitle() {
        screen = 'title';
        hudEl.hidden = true;
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay';
        ovEl.style.padding = '0';
        const best = hub.getBest(BEST_KEY, 0);
        const h = hero();
        ovEl.innerHTML = `
          <div class="mg-pq-title-screen">
            <div class="mg-pq-title-band" aria-hidden="true"></div>
            <div class="mg-pq-title-top">
              <div class="mg-pq-primo-pill" aria-label="Primogems balance"><span aria-hidden="true">◆</span><strong data-ui="primos">${progress.primos.toLocaleString()}</strong> Primogems</div>
              <div class="mg-pq-slime-strip" data-t="slimes" aria-label="Elemental slime parade"></div>
            </div>
            <div class="mg-pq-sil-wrap" aria-hidden="true">
              ${artMarkup(characterArtId(h.id, 'splash'), 'splash', 'mg-pq-sil-img', h.name)}
              ${artMarkup(characterArtId(h.id, 'splash'), 'splash', 'mg-pq-sil-ghost is-l', '')}
              ${artMarkup(characterArtId(h.id, 'splash'), 'splash', 'mg-pq-sil-ghost is-r', '')}
            </div>
            <div class="mg-pq-title-right">
              <div class="mg-pq-logo-lockup">
                <div class="mg-pq-logo-top"><canvas class="mg-pq-logo-paimon" width="32" height="32" data-t="pm" aria-label="Paimon holding a treasure chest"></canvas><div class="mg-pq-word-paimon">Paimon</div></div>
                <div class="mg-pq-word-quest">Quest</div>
              </div>
              <div class="mg-pq-menu">
                <button type="button" class="mg-pq-menu-btn is-primary" data-act="start"><i></i><span>Start</span><small>REGION SELECT</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="wish"><i></i><span>Wish</span><small>5★ SKIRK</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="roster"><i></i><span>Roster</span><small>${progress.unlocked.length}/16</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="settings"><i></i><span>Settings</span></button>
                <button type="button" class="mg-pq-menu-btn" data-act="quit"><i></i><span>Quit</span></button>
              </div>
              <div class="mg-pq-phone-tip">WASD / arrows to move<br>Tap the left side to move on touch screens</div>
            </div>
            <div class="mg-pq-title-foot">
              <div class="mg-pq-title-foot__left"><span class="mg-pq-disc">${activeRegion.name} &middot; ${activeRegion.sub}</span><span class="mg-pq-disc">BEST RUN ${best.toLocaleString()}</span><span class="mg-pq-disc">DAILY SUPPLY +1,600 RECEIVED</span></div>
              <div class="mg-pq-title-foot__right"><button class="mg-pq-save-btn" type="button" data-act="export">Export Save</button><button class="mg-pq-save-btn" type="button" data-act="import">Import Save</button><input type="file" accept="application/json,.json" data-act="import-file" hidden><span class="mg-pq-disc">Lv.${h.star === 5 ? '5★' : '4★'} &middot; ${h.name} &middot; ${progress.constellations[h.id] || 0} constellations</span></div>
            </div>
          </div>
        `;
        const pm = ovEl.querySelector('[data-t="pm"]');
        const pmg = pm.getContext('2d'); pmg.imageSmoothingEnabled = false; pmg.drawImage(SPRITES.paimon[0], 0, 0);
        const parade = ovEl.querySelector('[data-t="slimes"]');
        ['cryo', 'electro', 'hydro', 'pyro'].forEach((k, i) => {
          const sc = document.createElement('canvas'); sc.width = 28; sc.height = 28;
          sc.getContext('2d').drawImage(SPRITES.slimes[k][0], 0, 0); sc.setAttribute('aria-hidden', 'true');
          sc.style.animationDelay = `${i * .15}s`; parade.appendChild(sc);
        });
        wireArtImages(); bindSaveControls();
        ovEl.querySelector('[data-act="start"]').onclick = () => { audio.sfx(660, .1, 'triangle', .12, 880); renderRegionSelect(); };
        ovEl.querySelector('[data-act="wish"]').onclick = () => { wishBanner = 'limited'; wishReturn = 'title'; audio.sfx(720, .1, 'triangle', .12, 1100); renderWish(); };
        ovEl.querySelector('[data-act="roster"]').onclick = () => { rosterReturn = 'title'; audio.sfx(560, .08, 'triangle', .1); renderRoster(); };
        ovEl.querySelector('[data-act="settings"]').onclick = () => { audio.sfx(520, .08, 'triangle', .1); prevScreen = 'title'; renderSettings(); };
        ovEl.querySelector('[data-act="quit"]').onclick = () => { if (ctx.close) ctx.close(); else { const b = document.getElementById('mg-theater-back'); if (b) b.click(); } };
      }

      function renderRegionSelect() {
        screen = 'region'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        ovEl.innerHTML = `
          <div class="mg-pq-region-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">TEYVAT EXPEDITION &middot; ${REGIONS.length} REGIONS</span><h2 class="mg-pq-ribbon">Choose Your Region</h2></div><span class="mg-pq-primo-pill">◆ ${progress.primos.toLocaleString()} Primogems</span></div>
            <div class="mg-pq-region-grid">${REGIONS.map((r) => `<button type="button" class="mg-pq-rcard ${r.id === activeRegion.id ? 'is-active' : ''}" data-region="${r.id}" style="background:radial-gradient(circle at 22% 25%,${r.light},transparent 48%),linear-gradient(145deg,${r.base},${r.dark})"><img class="mg-pq-rcard__bg mg-pq-art-image mg-img-loading" data-art-id="${r.art}" data-art-kind="namecard" src="${officialArtUrls(r.art, 'namecard')[0]}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span class="mg-pq-rcard__scrim"></span><span class="mg-pq-rcard__mult">${r.mult.toFixed(2)}×</span><span class="mg-pq-rcard__body"><span class="mg-pq-rcard__tag">${r.tag}</span><h3>${r.name}</h3><span class="mg-pq-rcard__sub">${r.sub}</span><span class="mg-pq-rcard__boss">REGION BOSS &middot; ${r.boss}</span></span></button>`).join('')}</div>
            <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-act="back">&larr; Title</button><span class="mg-pq-disc">Distinct pixel biome &middot; weather &middot; multi-phase boss &middot; score multiplier</span><button type="button" class="mg-pq-btn" data-act="party">Assemble Party &rarr;</button></div>
          </div>`;
        wireArtImages();
        ovEl.querySelectorAll('[data-region]').forEach((btn) => btn.onclick = () => {
          activeRegion = REGIONS.find((r) => r.id === btn.dataset.region) || REGIONS[0];
          regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');
          progress.selectedRegion = activeRegion.id; saveProgress(); audio.sfx(620, .07, 'triangle', .1);
          renderRegionSelect();
        });
        ovEl.querySelector('[data-act="back"]').onclick = () => renderTitle();
        ovEl.querySelector('[data-act="party"]').onclick = () => { rosterReturn = 'region'; renderRoster(); };
      }

      function renderRoster() {
        screen = 'roster'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const cur = hero();
        ovEl.innerHTML = `
          <div class="mg-pq-roster-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">${activeRegion.name} &middot; ${activeRegion.sub} &middot; ${progress.unlocked.length}/16 CHARACTERS</span><h2 class="mg-pq-ribbon">A Familiar Roster</h2></div><div class="mg-pq-primo-pill">◆ ${progress.primos.toLocaleString()} Primogems</div></div>
            <div class="mg-pq-roster-scroll" data-r="cols"></div>
            <div class="mg-pq-roster-foot">
              <div class="mg-pq-roster-port"><canvas width="32" height="36" data-r="portrait"></canvas>${artMarkup(characterArtId(cur.id, 'avatar'), 'avatar', 'mg-pq-roster-art', cur.name)}</div>
              <div class="mg-pq-roster-detail"><div class="mg-pq-roster-detail__head"><strong>${cur.name}</strong><span>${'★'.repeat(cur.star)} &middot; ${ELEM[cur.elem].label} &middot; ${cur.weapon} &middot; C${progress.constellations[cur.id] || 0}</span></div><div class="mg-pq-roster-kit"><div><strong>[NA] ${cur.na.name}</strong>${cur.na.desc}</div><div><strong>[C] ${cur.ca.name}</strong>${cur.ca.desc}</div><div><strong>[E] ${cur.es.name}</strong>${cur.es.desc}</div><div><strong>[Q] ${cur.eb.name}</strong>${cur.eb.desc}</div></div></div>
              <div class="mg-pq-roster-actions"><button type="button" class="mg-pq-btn is-ghost" data-act="wish">Wish</button><button type="button" class="mg-pq-btn is-ghost" data-act="back">Back</button><button type="button" class="mg-pq-btn" data-act="go" ${isUnlocked(cur.id) ? '' : 'disabled'}>PLAY AS ${cur.name.toUpperCase()} &rarr;</button></div>
            </div>
          </div>`;
        const portrait = ovEl.querySelector('[data-r="portrait"]');
        const pg = portrait.getContext('2d'); pg.imageSmoothingEnabled = false; pg.drawImage(SPRITES.heroes[cur.id][0], 0, 0);
        const cols = ovEl.querySelector('[data-r="cols"]');
        HEROES.forEach((h, i) => {
          const unlocked = isUnlocked(h.id);
          const col = document.createElement('button'); col.type = 'button';
          col.className = `mg-pq-hcol ${i === heroIdx ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}`;
          col.style.background = `linear-gradient(180deg,${ELEM[h.elem].col} 0%,${ELEM[h.elem].dark} 100%)`;
          if (i === heroIdx) { const tag = document.createElement('span'); tag.className = 'mg-pq-hcol__you'; tag.innerHTML = 'You<i></i>'; col.appendChild(tag); }
          col.innerHTML += `<span class="mg-pq-hcol__top"><b>${ELEM[h.elem].label}</b><span class="mg-pq-hcol__stars">${'★'.repeat(h.star)}</span></span>`;
          const sprite = document.createElement('canvas'); sprite.width = 32; sprite.height = 36; sprite.setAttribute('aria-hidden', 'true');
          sprite.getContext('2d').drawImage(SPRITES.heroes[h.id][i === heroIdx ? 1 : 0], 0, 0);
          const name = document.createElement('span'); name.className = 'mg-pq-hcol__name'; name.textContent = h.name;
          const constBadge = document.createElement('span'); constBadge.className = 'mg-pq-hcol__const'; constBadge.textContent = unlocked ? `C${progress.constellations[h.id] || 0}` : 'LOCKED';
          col.append(sprite, name, constBadge); col.setAttribute('aria-label', `${h.name}, ${h.star} star${unlocked ? '' : ', locked'}`);
          col.onclick = () => {
            if (!unlocked) { wishBanner = h.id === 'skirk' ? 'limited' : 'standard'; wishReturn = 'roster'; renderWish(); return; }
            heroIdx = i; saveSelection(); audio.sfx(600 + i * 20, .07, 'triangle', .09); renderRoster();
          };
          cols.appendChild(col);
        });
        wireArtImages();
        ovEl.querySelector('[data-act="back"]').onclick = () => rosterReturn === 'region' ? renderRegionSelect() : renderTitle();
        ovEl.querySelector('[data-act="wish"]').onclick = () => { wishBanner = 'limited'; wishReturn = 'roster'; renderWish(); };
        ovEl.querySelector('[data-act="go"]').onclick = () => { if (isUnlocked(hero().id)) startRun(); };
      }

      const FOUR_STAR_POOL = STARTER_IDS.slice();
      function pullCharacter(banner) {
        const pityKey = banner === 'limited' ? 'limitedPity' : 'standardPity';
        const fourKey = banner === 'limited' ? 'limitedFourPity' : 'standardFourPity';
        const pity = progress[pityKey] + 1;
        const chance5 = pity >= 90 ? 1 : (pity >= 74 ? Math.min(.99, .006 + (pity - 73) * .06) : .006);
        const is5 = Math.random() < chance5;
        progress[pityKey] = pity;
        progress[fourKey] = (progress[fourKey] || 0) + 1;
        if (is5) {
          progress[pityKey] = 0; progress[fourKey] = 0;
          if (banner === 'limited') {
            if (progress.guaranteedLimited || Math.random() < .5) {
              progress.guaranteedLimited = false; return { hero: HEROES.find((h) => h.id === 'skirk'), rarity: 5, featured: true };
            }
            progress.guaranteedLimited = true;
          }
          const id = STANDARD_IDS[Math.floor(Math.random() * STANDARD_IDS.length)];
          return { hero: HEROES.find((h) => h.id === id), rarity: 5, featured: false };
        }
        if (progress[fourKey] >= 10 || Math.random() < .051) {
          progress[fourKey] = 0;
          const id = FOUR_STAR_POOL[Math.floor(Math.random() * FOUR_STAR_POOL.length)];
          return { hero: HEROES.find((h) => h.id === id), rarity: 4, featured: false };
        }
        const weapons = ['Silver Sword', 'Cool Steel', 'Harbinger of Dawn', 'Slingshot', 'Thrilling Tales'];
        return { item: weapons[Math.floor(Math.random() * weapons.length)], rarity: 3 };
      }

      function renderWish() {
        screen = 'wish'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const limited = wishBanner === 'limited';
        const featured = HEROES.find((h) => h.id === 'skirk');
        const standard = ['diluc', 'jean', 'mona'].map((id) => HEROES.find((h) => h.id === id));
        const bannerArt = limited
          ? artMarkup(characterArtId(featured.id, 'splash'), 'splash', 'is-main', 'Skirk featured 5-star artwork')
          : `<div class="mg-pq-banner-trio">${standard.map((h) => artMarkup(characterArtId(h.id, 'splash'), 'splash', '', h.name)).join('')}</div>`;
        const pity = limited ? progress.limitedPity : progress.standardPity;
        ovEl.innerHTML = `
          <div class="mg-pq-wish-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">PAIMON QUEST &middot; WISHING PLATFORM</span><h2 class="mg-pq-ribbon">Wish Upon the Stars</h2></div><div class="mg-pq-primo-pill">◆ <strong data-ui="primos">${progress.primos.toLocaleString()}</strong> Primogems</div></div>
            <div class="mg-pq-wish-tabs"><button type="button" class="mg-pq-wtab ${limited ? 'is-active' : ''}" data-banner="limited">Limited Event &middot; Void Star’s Return</button><button type="button" class="mg-pq-wtab ${!limited ? 'is-active' : ''}" data-banner="standard">Standard &middot; Wanderlust Invocation</button></div>
            <article class="mg-pq-banner-card ${limited ? 'is-skirk' : 'is-std'}">
              <div class="mg-pq-banner-info"><span class="mg-pq-banner-tag">${limited ? 'LIMITED EVENT WISH' : 'STANDARD WISH'}</span><h2>${limited ? 'Void Star’s Return' : 'Wanderlust Invocation'}</h2><p>${limited ? 'A starless rift opens. The featured 5★ Cryo Sword wielder is Skirk; a lost 50/50 guarantees the featured hero on your next 5★.' : 'The permanent standard wish. 5★ characters: Diluc, Jean, Mona, Keqing, Qiqi, Tighnari, Dehya, and Mizuki.'}</p><div class="mg-pq-banner-rateup"><span class="mg-pq-ratechip is-5">${limited ? artMarkup(characterArtId(featured.id, 'avatar'), 'avatar', '', '') : artMarkup(characterArtId(standard[0].id, 'avatar'), 'avatar', '', '')}<b>5★ ${limited ? 'Skirk' : 'Standard characters'}</b></span><span class="mg-pq-ratechip">4★ starters &amp; refinements</span></div></div>
              <div class="mg-pq-banner-art">${bannerArt}</div>
            </article>
            <div class="mg-pq-wish-foot"><div class="mg-pq-pity"><span>5★ pity <strong>${pity}/90</strong></span><span>Soft pity <strong>74</strong> &middot; hard pity <strong>90</strong></span><span>${limited ? (progress.guaranteedLimited ? 'Next event 5★ is guaranteed featured' : 'Featured 5★: 50/50') : '8 standard 5★ characters'}</span><span>Daily supply: <strong>+1,600</strong></span></div><div class="mg-pq-wish-btns"><button type="button" class="mg-pq-pull-btn" data-wish-count="1" ${progress.primos < 160 ? 'disabled' : ''}>Wish ×1<small>160 Primogems</small></button><button type="button" class="mg-pq-pull-btn" data-wish-count="10" ${progress.primos < 1600 ? 'disabled' : ''}>Wish ×10<small>1,600 Primogems</small></button></div></div>
            <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-act="back">&larr; ${wishReturn === 'roster' ? 'Roster' : 'Title'}</button><span class="mg-pq-disc">Duplicates raise constellations up to C6; constellations improve damage, HP, and cooldowns.</span><button type="button" class="mg-pq-btn is-ghost" data-act="roster">A Familiar Roster &rarr;</button></div>
          </div>`;
        wireArtImages();
        ovEl.querySelectorAll('[data-banner]').forEach((btn) => btn.onclick = () => { wishBanner = btn.dataset.banner; audio.sfx(560, .07, 'triangle', .1); renderWish(); });
        ovEl.querySelectorAll('[data-wish-count]').forEach((btn) => btn.onclick = () => performWish(Number(btn.dataset.wishCount)));
        ovEl.querySelector('[data-act="back"]').onclick = () => wishReturn === 'roster' ? renderRoster() : renderTitle();
        ovEl.querySelector('[data-act="roster"]').onclick = () => renderRoster();
      }

      function performWish(count) {
        const cost = count * 160;
        if (progress.primos < cost) { audio.sfx(150, .12, 'square', .08, 90); return; }
        progress.primos -= cost;
        const results = [];
        let gotFour = false;
        for (let i = 0; i < count; i++) {
          let result = pullCharacter(wishBanner);
          if (count === 10 && i === 9 && !gotFour && result.rarity < 4) {
            const id = FOUR_STAR_POOL[Math.floor(Math.random() * FOUR_STAR_POOL.length)];
            result = { hero: HEROES.find((h) => h.id === id), rarity: 4, featured: false };
            progress[wishBanner === 'limited' ? 'limitedFourPity' : 'standardFourPity'] = 0;
          }
          if (result.rarity >= 4) gotFour = true;
          if (result.hero) {
            const already = isUnlocked(result.hero.id);
            if (!already) progress.unlocked.push(result.hero.id);
            else {
              const old = Math.max(0, Number(progress.constellations[result.hero.id]) || 0);
              if (old < 6) progress.constellations[result.hero.id] = old + 1;
              else progress.primos += result.rarity === 5 ? 160 : 40;
            }
            result.duplicate = already;
            result.constellation = Math.min(6, Number(progress.constellations[result.hero.id]) || 0);
          } else if (result.rarity === 3) {
            progress.primos += 20;
          }
          results.push(result);
        }
        saveProgress(); audio.sfx(660, .11, 'triangle', .13, 990); setTimeout(() => audio.sfx(880, .16, 'sine', .12, 1320), 125);
        renderWish(); showWishReveal(results);
      }

      function showWishReveal(results) {
        screen = 'wish'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const cards = results.map((r, i) => {
          if (r.hero) return `<article class="mg-pq-rcell r${r.rarity}" style="animation-delay:${Math.min(i * 70, 630)}ms">${artMarkup(characterArtId(r.hero.id, 'splash'), 'splash', '', r.hero.name)}<span class="mg-pq-rcell__badge">${r.duplicate ? `C${r.constellation}` : 'NEW'}</span><span class="mg-pq-rcell__nm">${r.hero.name}${r.featured ? ' &middot; RATE-UP' : ''}</span><span class="mg-pq-rcell__st">${'★'.repeat(r.rarity)}</span></article>`;
          return `<article class="mg-pq-rcell" style="animation-delay:${Math.min(i * 70, 630)}ms"><span class="mg-pq-rcell__nm">${r.item}</span><span class="mg-pq-rcell__st">★★★</span><span class="mg-pq-disc">+20 Primogems</span></article>`;
        }).join('');
        ovEl.innerHTML = `<div class="mg-pq-wish-fx"><canvas data-wfx="canvas"></canvas><button type="button" class="mg-pq-wish-skip" data-wfx="skip">SKIP &rarr;</button><div class="mg-pq-wish-reveal-head" data-wfx="head" hidden><h2>Wish Results</h2><span>Primogems remaining: ${progress.primos.toLocaleString()}</span></div><div class="mg-pq-reveal-grid" data-wfx="grid" hidden>${cards}</div><button type="button" class="mg-pq-btn" data-wfx="close" hidden>Continue</button></div>`;
        const canvas = ovEl.querySelector('[data-wfx="canvas"]');
        const ctx2 = canvas.getContext('2d');
        const resizeFx = () => { const rect = ovEl.getBoundingClientRect(); canvas.width = Math.max(1, Math.floor(rect.width)); canvas.height = Math.max(1, Math.floor(rect.height)); };
        resizeFx();
        const started = performance.now();
        const stars = Array.from({ length: 72 }, (_, i) => ({ x: ((i * 7919) % 997) / 997, y: ((i * 3571) % 991) / 991, r: 1 + (i % 3), a: .24 + (i % 5) * .12 }));
        const paint = (now) => {
          if (!canvas.isConnected) return;
          const w = canvas.width, h = canvas.height, t = (now - started) / 1000;
          ctx2.fillStyle = '#040610'; ctx2.fillRect(0, 0, w, h);
          for (const st of stars) { ctx2.globalAlpha = st.a * (.65 + .35 * Math.sin(t * 2 + st.x * 20)); ctx2.fillStyle = '#eaf4ff'; ctx2.fillRect(st.x * w, st.y * h, st.r, st.r); }
          ctx2.globalAlpha = 1;
          const x = ((t * .8) % 1.4 - .2) * w, y = h * (.88 - t * .62);
          const grad = ctx2.createLinearGradient(x - 150, y + 60, x + 30, y - 60);
          grad.addColorStop(0, 'rgba(87,164,255,0)'); grad.addColorStop(.65, 'rgba(123,201,255,.8)'); grad.addColorStop(1, 'rgba(255,246,176,1)');
          ctx2.strokeStyle = grad; ctx2.lineWidth = Math.max(3, w * .006); ctx2.beginPath(); ctx2.moveTo(x - 150, y + 60); ctx2.lineTo(x + 25, y - 60); ctx2.stroke();
          ctx2.fillStyle = '#fff8c8'; ctx2.beginPath(); ctx2.arc(x + 25, y - 60, 5 + 2 * Math.sin(t * 9), 0, Math.PI * 2); ctx2.fill();
          if (now - started < 1350 && canvas.isConnected) wishRaf = requestAnimationFrame(paint);
        };
        wishRaf = requestAnimationFrame(paint);
        const reveal = () => {
          clearTimeout(wishTimer); cancelAnimationFrame(wishRaf); wishRaf = 0;
          const grid = ovEl.querySelector('[data-wfx="grid"]'); if (!grid) return;
          ovEl.querySelector('[data-wfx="canvas"]').style.opacity = '.18';
          ovEl.querySelector('[data-wfx="skip"]').hidden = true;
          ovEl.querySelector('[data-wfx="head"]').hidden = false;
          grid.hidden = false;
          const close = ovEl.querySelector('[data-wfx="close"]'); close.hidden = false;
          wireArtImages();
          close.onclick = () => renderWish();
        };
        ovEl.querySelector('[data-wfx="skip"]').onclick = reveal;
        wishTimer = setTimeout(reveal, 1450);
      }


      function renderSettings() {
        screen = 'settings';
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        const pct = (v) => `${Math.round(v * 100)}%`;
        ovEl.innerHTML = `
          <div class="mg-pq-settings-box">
            <h3><span>Settings</span><small style="font-size:11px;opacity:.75;font-family:monospace">SAVED AUTOMATICALLY</small></h3>
            <div class="mg-pq-set-row"><span>Master Volume (<b data-sv="master">${pct(settings.master)}</b>)</span><input type="range" min="0" max="1" step="0.05" value="${settings.master}" data-s="master"/></div>
            <div class="mg-pq-set-row"><span>SFX Volume (<b data-sv="sfx">${pct(settings.sfx)}</b>)</span><input type="range" min="0" max="1" step="0.05" value="${settings.sfx}" data-s="sfx"/></div>
            <div class="mg-pq-set-row"><span>BGM Volume (<b data-sv="bgm">${pct(settings.bgm)}</b>)</span><input type="range" min="0" max="1" step="0.05" value="${settings.bgm}" data-s="bgm"/></div>
            <div class="mg-pq-set-row"><span>Full Screen</span><button type="button" class="mg-pq-btn is-ghost" data-s="fs">${document.fullscreenElement ? 'EXIT FULLSCREEN' : 'TOGGLE FULLSCREEN'}</button></div>
            <div class="mg-pq-set-row"><span>Auto-open level-up build draft</span><input type="checkbox" ${settings.autoLevel ? 'checked' : ''} data-sc="autoLevel"/></div>
            <div class="mg-pq-set-row"><span>Auto normal attack</span><input type="checkbox" ${settings.autoNormal ? 'checked' : ''} data-sc="autoNormal"/></div>
            <div class="mg-pq-set-row"><span>Touch Screen Input (D-Pad)</span><input type="checkbox" ${settings.touchInput ? 'checked' : ''} data-sc="touchInput"/></div>
            <div class="mg-pq-set-row"><span>Show Damage &amp; Reaction Numbers</span><input type="checkbox" ${settings.showDmg ? 'checked' : ''} data-sc="showDmg"/></div>
            <div class="mg-pq-set-row"><span>Randomize BGM Melody</span><input type="checkbox" ${settings.randBgm ? 'checked' : ''} data-sc="randBgm"/></div>
            <div class="mg-pq-set-row"><span>Adventure Save</span><span><button type="button" class="mg-pq-btn is-ghost" data-act="export">Export JSON</button> <button type="button" class="mg-pq-btn is-ghost" data-act="import">Import JSON</button><input type="file" accept="application/json,.json" data-act="import-file" hidden></span></div>
            <div class="mg-pq-set-actions">
              <button type="button" class="mg-pq-btn is-ghost" data-s="reset">Reset Defaults</button>
              <button type="button" class="mg-pq-btn" data-s="done">Done</button>
            </div>
          </div>
        `;
        ovEl.querySelectorAll('[data-s="master"],[data-s="sfx"],[data-s="bgm"]').forEach((inp) => {
          inp.oninput = () => {
            const k = inp.dataset.s;
            settings[k] = parseFloat(inp.value);
            ovEl.querySelector(`[data-sv="${k}"]`).textContent = pct(settings[k]);
            saveSettings(settings);
            if (k !== 'bgm') audio.sfx(520, 0.04, 'triangle', 0.08);
          };
        });
        ovEl.querySelectorAll('[data-sc]').forEach((cb) => {
          cb.onchange = () => {
            settings[cb.dataset.sc] = cb.checked;
            saveSettings(settings);
            syncTouchVisibility();
            audio.sfx(cb.checked ? 680 : 420, 0.06, 'triangle', 0.08);
          };
        });
        ovEl.querySelector('[data-s="fs"]').onclick = () => {
          try {
            if (document.fullscreenElement) document.exitFullscreen();
            else viewport.requestFullscreen();
          } catch {}
        };
        ovEl.querySelector('[data-s="reset"]').onclick = () => {
          settings = Object.assign({}, DEFAULT_SETTINGS);
          saveSettings(settings);
          syncTouchVisibility();
          renderSettings();
        };
        bindSaveControls();
        ovEl.querySelector('[data-s="done"]').onclick = () => {
          if (prevScreen === 'play') { screen = 'play'; ovEl.hidden = true; lastTs = performance.now(); }
          else if (prevScreen === 'pause') renderPause();
          else renderTitle();
        };
      }

      function openDraft() {
        const pool = BUILDS.filter((b) => (builds[b.id] || 0) < b.max);
        if (!pool.length) {
          pendingLevels = Math.max(0, pendingLevels - 1);
          player.hp = Math.min(player.maxHp, player.hp + 25);
          score += 250;
          return;
        }
        draftChoices = [];
        const copy = pool.slice();
        while (draftChoices.length < 3 && copy.length) {
          const idx = Math.floor(Math.random() * copy.length);
          draftChoices.push(copy.splice(idx, 1)[0]);
        }
        screen = 'draft';
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        ovEl.innerHTML = `<div class="mg-pq-draft-box"><h2 class="mg-pq-ribbon">Assemble Your Build</h2><div data-d="list" style="display:flex;flex-direction:column;gap:12px"></div></div>`;
        const list = ovEl.querySelector('[data-d="list"]');
        draftChoices.forEach((b, i) => {
          const cur = builds[b.id] || 0;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'mg-pq-card';
          let pips = '';
          for (let p = 0; p < b.max; p++) {
            const cls = p < cur ? 'is-owned' : (p === cur ? 'is-next' : '');
            pips += `<span class="mg-pq-pip ${cls}"></span>`;
          }
          card.innerHTML = `
            <div class="mg-pq-card__head">
              <span>${b.name} <small style="font-family:monospace;font-size:11px;opacity:.82">LV ${cur} &rarr; ${cur + 1}</small></span>
              <span class="mg-pq-card__key">[${i + 1}]</span>
            </div>
            <div class="mg-pq-card__body">
              <div class="mg-pq-card__ico"></div>
              <div>
                <div class="mg-pq-card__desc">${b.desc}</div>
                <div class="mg-pq-pips">${pips}</div>
              </div>
            </div>
          `;
          const ic = document.createElement('canvas');
          ic.width = 24; ic.height = 24;
          const ig = ic.getContext('2d');
          ig.imageSmoothingEnabled = false;
          ig.drawImage(SPRITES.icons[b.icon], 0, 0, 24, 24);
          card.querySelector('.mg-pq-card__ico').appendChild(ic);
          card.onclick = () => pickDraft(i);
          list.appendChild(card);
        });
        audio.sfx(523, 0.08, 'triangle', 0.11, 784);
      }

      function pickDraft(i) {
        const b = draftChoices[i];
        if (!b || !player) return;
        builds[b.id] = (builds[b.id] || 0) + 1;
        if (b.id === 'sweet') {
          player.maxHp += 26;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.45);
        }
        pendingLevels = Math.max(0, pendingLevels - 1);
        syncBuildsHud();
        audio.sfx(784, 0.12, 'triangle', 0.12, 1046);
        if (pendingLevels > 0 && settings.autoLevel) openDraft();
        else { screen = 'play'; ovEl.hidden = true; lastTs = performance.now(); syncHud(); }
      }

      function renderPause() {
        screen = 'pause';
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        ovEl.innerHTML = `
          <div class="mg-pq-modal">
            <h2>Paused</h2>
            <p>${hero().name} &middot; Wave ${wave} &middot; Lv.${player ? player.lv : 1}<br/>Score <strong>${Math.round(score).toLocaleString()}</strong> &middot; ${reactions} Elemental Reactions</p>
            <div class="mg-pq-btn-row">
              <button type="button" class="mg-pq-btn" data-a="resume">Resume</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="set">Settings</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="restart">Change Hero</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="title">Title</button>
            </div>
          </div>
        `;
        ovEl.querySelector('[data-a="resume"]').onclick = () => { screen = 'play'; ovEl.hidden = true; lastTs = performance.now(); };
        ovEl.querySelector('[data-a="set"]').onclick = () => { prevScreen = 'pause'; renderSettings(); };
        ovEl.querySelector('[data-a="restart"]').onclick = () => renderRoster();
        ovEl.querySelector('[data-a="title"]').onclick = () => renderTitle();
      }

      function endRun() {
        screen = 'over';
        const finalScore = Math.max(10, Math.round(score));
        const prevBest = hub.getBest(BEST_KEY, 0);
        const isBest = finalScore > prevBest;
        if (isBest) hub.setBest(BEST_KEY, finalScore);
        if (hub.recordScore) {
          hub.recordScore('paimon', 'quest', finalScore, {
            meta: {
              submode: 'paimon_quest',
              hero: hero().id,
              region: activeRegion.id,
              wave,
              level: player ? player.lv : 1,
              kills,
              reactions
            }
          });
        }
        audio.sfx(260, 0.35, 'sawtooth', 0.1, 95);
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        ovEl.innerHTML = `
          <div class="mg-pq-modal">
            <h2>${isBest ? 'New Best Run!' : 'Adventure Complete'}</h2>
            <p>
              <strong>${hero().name}</strong> (${ELEM[hero().elem].label})<br/>
              Score: <strong style="color:#fde047;font-size:18px">${finalScore.toLocaleString()}</strong><br/>
              Wave ${wave} &middot; Lv.${player.lv} &middot; ${kills} Defeated &middot; ${reactions} Reactions
            </p>
            <div class="mg-pq-btn-row">
              <button type="button" class="mg-pq-btn" data-a="again">Play Again</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="roster">Switch Hero</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="title">Title</button>
            </div>
          </div>
        `;
        ovEl.querySelector('[data-a="again"]').onclick = () => startRun();
        ovEl.querySelector('[data-a="roster"]').onclick = () => renderRoster();
        ovEl.querySelector('[data-a="title"]').onclick = () => renderTitle();
      }

      function startRun() {
        const h = hero();
        if (!isUnlocked(h.id)) { renderWish(); return; }
        progress.selectedHero = h.id; progress.selectedRegion = activeRegion.id; saveProgress();
        regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');
        player = {
          x: 0, y: 0, vx: 0, vy: 0, facing: 1, aimAng: 0,
          hp: Math.round(h.hp * (1 + constellationLevel(h.id) * .045)), maxHp: Math.round(h.hp * (1 + constellationLevel(h.id) * .045)), lv: 1, xp: 0, xpNeed: 24,
          cdNa: 0, cdCa: 0, cdEs: 0, energy: 35,
          invuln: 0, dashT: 0, dashVx: 0, dashVy: 0,
          pyronadoT: 0, rainT: 0, rainTick: 0, sparksT: 0, sparksTick: 0,
          ravenT: 0, ravenTick: 0, rainShield: 0, atkBuffT: 0
        };
        enemies = []; projs = []; gems = []; chests = []; zones = []; floats = []; sparks = []; turrets = [];
        builds = {}; pendingLevels = 0; draftChoices = [];
        elapsed = 0; spawnCd = 0.4; chestCd = 15; score = 0; kills = 0; reactions = 0; wave = 1;
        autoDumptyCd = 1.5; autoRainCd = 1.2; autoOzCd = 1.4; autoFrostCd = 1.8; autoWindCd = 2.0;
        nextTipCd = 10; shakeT = 0;
        shrine = { x: activeRegion.id === 'abyss' ? -210 : 280, y: activeRegion.id === 'inazuma' ? 210 : -190, cd: 0 };
        initFences();

        // Draw HUD hero avatar once
        const hico = q('hico').getContext('2d');
        hico.imageSmoothingEnabled = false;
        hico.clearRect(0, 0, 32, 36);
        hico.drawImage(SPRITES.heroes[h.id][0], 0, 0);
        q('nm-na').textContent = h.na.name;
        q('nm-ca').textContent = h.ca.name;
        q('nm-es').textContent = h.es.name;
        q('nm-eb').textContent = h.eb.name;
        syncBuildsHud();
        syncTouchVisibility();

        screen = 'play';
        hudEl.hidden = false;
        ovEl.hidden = true;
        lastTs = performance.now();
        audio.startBgm();
        audio.sfx(523, 0.1, 'triangle', 0.12, 784);
        showTip(`Let's go, ${h.name}! Trigger reactions with [C], [E], and [Q]!`);
        for (let i = 0; i < 6; i++) spawnEnemy();
        syncHud();
      }

      // ── Combat & Elemental Reactions ────────────────────────────────────────
      function addFloat(x, y, text, col, kind = 'dmg') {
        if (!settings.showDmg || floats.length > 72) return;
        floats.push({ x, y, vy: kind === 'react' ? -52 : -40, text, col, kind, t: 0, life: kind === 'react' ? 0.92 : 0.62 });
      }
      function addSparks(x, y, col, n = 5) {
        if (sparks.length > 110) return;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 55 + Math.random() * 120;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, sz: 3 + (i % 2) * 2, t: 0, life: 0.28 + Math.random() * 0.18 });
        }
      }

      function atkPower() {
        const h = hero();
        const witch = 1 + (builds.witch || 0) * 0.22;
        const constellation = 1 + constellationLevel(h.id) * .065;
        const lvScale = 1 + (player.lv - 1) * 0.08;
        const buff = player.atkBuffT > 0 ? 1.45 : 1;
        return h.atk * witch * constellation * lvScale * buff;
      }

      function gainEnergy(amt) {
        if (!player) return;
        const fav = 1 + (builds.fav || 0) * 0.22;
        player.energy = Math.min(100, player.energy + amt * fav);
      }

      function damageEnemy(e, rawDmg, elem, kbX = 0, kbY = 0, allowReact = true) {
        if (e.dead) return;
        let dmg = rawDmg * (0.92 + Math.random() * 0.16);
        let col = elem ? ELEM[elem].col : '#ffffff';
        if (allowReact && elem) {
          const rx = checkReaction(e.aura, elem);
          if (rx) {
            const emBonus = 1 + (builds.witch || 0) * 0.3;
            dmg *= rx.mult * emBonus;
            reactions++;
            score += 45;
            e.aura = null;
            e.auraT = 0;
            addFloat(e.x, e.y - e.r - 18, rx.name, rx.col, 'react');
            addSparks(e.x, e.y, rx.col, 8);
            audio.sfx(rx.name === 'overload' ? 180 : 720, 0.1, rx.name === 'overload' ? 'sawtooth' : 'triangle', 0.09, rx.name === 'overload' ? 60 : 980);
            if (rx.freeze && !e.boss) e.freezeT = rx.freeze;
            if (rx.aoe) {
              zones.push({ x: e.x, y: e.y, r: rx.aoe, col: rx.col, t: 0, life: 0.28, ring: true });
              for (const o of enemies) {
                if (o === e || o.dead) continue;
                const dx = o.x - e.x, dy = o.y - e.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < rx.aoe * rx.aoe) {
                  const d = Math.max(1, Math.sqrt(d2));
                  if (rx.spread && !o.aura) { o.aura = rx.spread; o.auraT = 4.5; }
                  damageEnemy(o, rawDmg * 0.65, null, rx.kb ? (dx / d) * rx.kb : 0, rx.kb ? (dy / d) * rx.kb : 0, false);
                }
              }
            }
            if (rx.chain) {
              let jumps = 0;
              for (const o of enemies) {
                if (o === e || o.dead || jumps >= 2) continue;
                const dx = o.x - e.x, dy = o.y - e.y;
                if (dx * dx + dy * dy < 140 * 140) {
                  jumps++;
                  damageEnemy(o, rawDmg * 0.55, null, 0, 0, false);
                  addSparks(o.x, o.y, '#d8b4fe', 4);
                }
              }
            }
          } else {
            e.aura = elem;
            e.auraT = 5.0;
          }
        }
        e.hp -= dmg;
        e.flashT = 0.09;
        if (!e.boss) { e.x += kbX * 0.08; e.y += kbY * 0.08; }
        addFloat(e.x + (Math.random() - 0.5) * 14, e.y - e.r - 4, String(Math.round(dmg)), col, 'dmg');
        if (e.hp <= 0) {
          e.dead = true;
          kills++;
          score += Math.round((e.boss ? 1050 : (e.kind === 'mita' ? 160 : 40)) * activeRegion.mult);
          gainEnergy(e.boss ? 35 : 5);
          addSparks(e.x, e.y, e.elem ? ELEM[e.elem].col : '#fde047', e.boss ? 16 : 6);
          gems.push({ x: e.x, y: e.y, val: e.xp, big: e.boss || e.kind === 'mita' });
          if (e.boss) {
            chests.push({ x: e.x + 24, y: e.y });
            progress.primos += Math.round(80 * activeRegion.mult); saveProgress();
            showTip(`${e.bossName} defeated! +${Math.round(80 * activeRegion.mult)} Primogems and a treasure chest!`);
          }
        }
      }

      function nearestEnemy(maxD = 560) {
        let best = null, bd = maxD * maxD;
        for (const e of enemies) {
          if (e.dead) continue;
          const dx = e.x - player.x, dy = e.y - player.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bd) { bd = d2; best = e; }
        }
        return best;
      }

      function aimAngle() {
        const ne = nearestEnemy(520);
        if (ne) return Math.atan2(ne.y - player.y, ne.x - player.x);
        return Math.atan2(mouseY - H * 0.5, mouseX - W * 0.5);
      }

      function ringStrike(x, y, radius, elem, scale = 1, knock = 0) {
        const color = ELEM[elem].col;
        zones.push({ x, y, r: radius, col: color, t: 0, life: .34, ring: true });
        for (const e of enemies) {
          if (e.dead) continue;
          const dx = e.x - x, dy = e.y - y, d = Math.max(1, Math.hypot(dx, dy));
          if (d < radius + e.r) damageEnemy(e, atkPower() * scale, elem, dx / d * knock, dy / d * knock);
        }
      }

      function castNormal() {
        const h = hero();
        if (player.cdNa > 0) return;
        player.cdNa = h.na.cd;
        const a = aimAngle(); player.aimAng = a;
        if (Math.cos(a)) player.facing = Math.cos(a) >= 0 ? 1 : -1;
        const atk = atkPower(), col = ELEM[h.elem].col;
        const push = (offset, speed, radius, scale, shape, pierce = 1, life = .72) => {
          projs.push({ x: player.x + Math.cos(a + offset) * 14, y: player.y + Math.sin(a + offset) * 14, vx: Math.cos(a + offset) * speed, vy: Math.sin(a + offset) * speed, r: radius, dmg: atk * scale, elem: h.elem, col, life, pierce, shape });
        };
        if (h.style === 'skirk') {
          for (const off of [-.13, 0, .13]) push(off, 640, 9, .78, 'rift', 2, .62);
          if (Math.random() < .2) addFloat(player.x, player.y - 34, 'SEVEN-PHASE FLASH', '#d9f7ff', 'react');
        } else if (h.style === 'bow') {
          push(0, 590, 8, 1.08, h.elem === 'dendro' ? 'leaf' : 'arrow', 1, .9);
        } else if (h.style === 'spear') {
          for (const off of [-.18, -.06, .06, .18]) push(off, 490, 9, .55, 'spear', 1, .55);
        } else if (h.style === 'claymore') {
          push(0, 350, 22, 1.45, 'arc', 4, .44);
          zones.push({ x: player.x + Math.cos(a) * 32, y: player.y + Math.sin(a) * 32, r: 32, col, t: 0, life: .24, ring: true });
        } else if (h.style === 'catalyst') {
          push(0, 360, 11, 1.08, h.elem === 'dendro' ? 'leaf' : 'orb', 1, 1.05);
          const p = projs[projs.length - 1]; p.homing = true;
        } else {
          for (const off of [-.12, .12]) push(off, 450, 12, .82, 'blade', 2, .58);
        }
        audio.sfx(h.elem === 'cryo' ? 330 : h.elem === 'electro' ? 520 : 480, .05, 'square', .05, 300);
      }

      function castCharged() {
        const h = hero(); if (player.cdCa > 0) return;
        const cdMult = Math.pow(.86, builds.fav || 0) * Math.max(.76, 1 - constellationLevel(h.id) * .025);
        player.cdCa = h.ca.cd * cdMult;
        const a = aimAngle(), atk = atkPower(), col = ELEM[h.elem].col;
        gainEnergy(12);
        if (h.style === 'skirk') {
          player.dashT = .19; player.dashVx = Math.cos(a) * 560; player.dashVy = Math.sin(a) * 560; player.invuln = .28;
          for (let i = 0; i < 7; i++) {
            const d = 30 + i * 24, x = player.x + Math.cos(a) * d, y = player.y + Math.sin(a) * d;
            zones.push({ x, y, r: 35 + (i % 2) * 10, col: i % 2 ? '#a8ecff' : '#e7f9ff', t: 0, life: .26, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 43) damageEnemy(e, atk * .48, 'cryo');
          }
          addFloat(player.x, player.y - 45, 'SERPENT’S SUBTLETY', '#d9f7ff', 'react');
        } else if (h.style === 'bow') {
          for (let i = -1; i <= 1; i++) {
            const ang = a + i * .09;
            projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 740, vy: Math.sin(ang) * 740, r: i ? 9 : 14, dmg: atk * (i ? .9 : 2.05), elem: h.elem, col, life: .92, pierce: 4, shape: h.elem === 'dendro' ? 'leaf' : 'arrow' });
          }
        } else if (h.style === 'spear') {
          player.dashT = .22; player.dashVx = Math.cos(a) * 600; player.dashVy = Math.sin(a) * 600; player.invuln = .3;
          for (let i = 0; i < 5; i++) {
            const x = player.x + Math.cos(a) * i * 30, y = player.y + Math.sin(a) * i * 30;
            ringStrike(x, y, 33, h.elem, .46, 36);
          }
        } else if (h.style === 'claymore') {
          ringStrike(player.x, player.y, 118, h.elem, 2.05, 80); shakeT = .14;
        } else if (h.style === 'catalyst') {
          projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 530, vy: Math.sin(a) * 530, r: 21, dmg: atk * 2.1, elem: h.elem, col, life: .88, pierce: 4, explode: 62, shape: h.elem === 'dendro' ? 'leaf' : 'orb' });
        } else {
          player.dashT = .12; player.dashVx = Math.cos(a) * 420; player.dashVy = Math.sin(a) * 420;
          for (const off of [-.22, 0, .22]) projs.push({ x: player.x, y: player.y, vx: Math.cos(a + off) * 610, vy: Math.sin(a + off) * 610, r: 18, dmg: atk * 1.15, elem: h.elem, col, life: .5, pierce: 4, shape: 'blade' });
        }
        audio.sfx(320, .12, 'sawtooth', .09, 640);
      }

      function castSkill() {
        const h = hero(); if (player.cdEs > 0) return;
        const cdMult = Math.pow(.86, builds.fav || 0) * Math.max(.76, 1 - constellationLevel(h.id) * .025);
        player.cdEs = h.es.cd * cdMult;
        const atk = atkPower(), a = aimAngle(); gainEnergy(22);
        const close = (elem = h.elem, range = 148, scale = 1.7, knock = 54) => ringStrike(player.x, player.y, range, elem, scale, knock);
        switch (h.id) {
          case 'traveler': {
            zones.push({ x: player.x, y: player.y, r: 196, col: '#5eead4', t: 0, life: .48, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 210) { if (!e.boss) { e.x += (player.x - e.x) * .34; e.y += (player.y - e.y) * .34; } damageEnemy(e, atk * 1.9, 'anemo'); }
            break;
          }
          case 'amber':
            turrets.push({ kind: 'baron', x: player.x + Math.cos(a) * 62, y: player.y + Math.sin(a) * 62, elem: 'pyro', col: '#f97316', dmg: atk * 1.65, life: 7.5, tick: .15, rate: .55 });
            ringStrike(player.x + Math.cos(a) * 60, player.y + Math.sin(a) * 60, 54, 'pyro', .9, 20); break;
          case 'kaeya':
            close('cryo', 142, 1.5, 35); break;
          case 'lisa':
            turrets.push({ kind: 'rose', x: player.x, y: player.y - 10, elem: 'electro', col: '#c084fc', dmg: atk * 1.25, life: 8.5, tick: .1, rate: .52 });
            close('electro', 102, 1.0, 0); break;
          case 'barbara':
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .18);
            player.rainShield = Math.max(player.rainShield, 2);
            close('hydro', 150, 1.1, 0); showTip('Melody Loop: healing notes and Hydro ripples!'); break;
          case 'xiangling':
            turrets.push({ kind: 'guoba', x: player.x + player.facing * 46, y: player.y, elem: 'pyro', col: '#f97316', dmg: atk * 1.55, life: 6.4, tick: .2, rate: 1.05 }); break;
          case 'noelle':
            player.rainShield = Math.max(player.rainShield, 4); player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .1); close('geo', 132, 1.35, 85); break;
          case 'skirk': {
            addFloat(player.x, player.y - 45, 'VOID RIFT', '#dff9ff', 'react');
            for (let i = 0; i < 3; i++) {
              const ang = a + (i - 1) * .58, x = player.x + Math.cos(ang) * (82 + i * 13), y = player.y + Math.sin(ang) * (82 + i * 13);
              zones.push({ x, y, r: 86, col: '#8be4ff', t: 0, life: .46, ring: true });
              for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 90) damageEnemy(e, atk * 1.65, 'cryo', (e.x - x) * .55, (e.y - y) * .55);
              for (let j = -1; j <= 1; j++) projs.push({ x, y, vx: Math.cos(ang + j * .2) * 420, vy: Math.sin(ang + j * .2) * 420, r: 9, dmg: atk * .65, elem: 'cryo', col: j ? '#b6eaff' : '#ffffff', life: .55, pierce: 2, shape: 'rift' });
            }
            break;
          }
          case 'diluc':
            for (let i = 0; i < 3; i++) setTimeout(() => { if (!destroyed && player) ringStrike(player.x + Math.cos(a) * (44 + i * 25), player.y + Math.sin(a) * (44 + i * 25), 60, 'pyro', 1.05, 25); }, i * 95); break;
          case 'jean':
            zones.push({ x: player.x, y: player.y, r: 160, col: '#70ead3', t: 0, life: .42, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 170) { if (!e.boss) { e.x += (player.x - e.x) * .3; e.y += (player.y - e.y) * .3; } damageEnemy(e, atk * 1.65, 'anemo'); }
            player.hp = Math.min(player.maxHp, player.hp + 18); break;
          case 'mona':
            turrets.push({ kind: 'mirror', x: player.x + Math.cos(a) * 48, y: player.y + Math.sin(a) * 48, elem: 'hydro', col: '#54c5f8', dmg: atk * 1.35, life: 6.5, tick: .1, rate: .6 });
            close('hydro', 126, 1.3, 18); break;
          case 'keqing': {
            const target = nearestEnemy(380);
            if (target) { player.x = target.x - Math.cos(a) * 26; player.y = target.y - Math.sin(a) * 26; }
            player.invuln = .24; close('electro', 115, 1.95, 64); break;
          }
          case 'qiqi':
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .16);
            turrets.push({ kind: 'frostSpirit', x: player.x, y: player.y, elem: 'cryo', col: '#97eaff', dmg: atk * 1.15, life: 7.5, tick: .1, rate: .62 });
            close('cryo', 120, 1.4, 15); break;
          case 'tighnari':
            for (let i = 0; i < 5; i++) {
              const ang = a + (i - 2) * .22;
              projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 390, vy: Math.sin(ang) * 390, r: 10, dmg: atk * 1.05, elem: 'dendro', col: '#a2e66d', life: 1.1, pierce: 2, homing: true, shape: 'leaf' });
            } break;
          case 'dehya':
            player.rainShield = Math.max(player.rainShield, 3); player.atkBuffT = 4.2;
            zones.push({ x: player.x, y: player.y, r: 160, col: '#f47b42', elem: 'pyro', dmg: atk * .95, t: 0, life: 5.2, tick: .15, ring: false }); break;
          case 'mizuki':
            zones.push({ x: player.x, y: player.y, r: 184, col: '#83ead6', t: 0, life: .46, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 192) { if (!e.boss) { e.x += (player.x - e.x) * .22; e.y += (player.y - e.y) * .22; } damageEnemy(e, atk * 1.75, 'anemo'); }
            player.hp = Math.min(player.maxHp, player.hp + 12); break;
          default: close();
        }
        audio.sfx(h.elem === 'electro' ? 520 : h.elem === 'cryo' ? 430 : 560, .15, 'triangle', .11, 900);
        addFloat(player.x, player.y - 38, h.es.name.toUpperCase(), ELEM[h.elem].hi, 'react');
      }

      function castBurst() {
        const h = hero(); if (player.energy < h.eb.cost) return;
        player.energy = 0; const atk = atkPower(), a = aimAngle(), r = h.elem === 'anemo' ? '#91fff0' : ELEM[h.elem].hi;
        shakeT = .22; addFloat(player.x, player.y - 50, h.eb.name.toUpperCase() + '!', '#fde047', 'react');
        audio.sfx(220, .28, 'triangle', .15, 880);
        switch (h.id) {
          case 'xiangling': player.pyronadoT = 9; break;
          case 'traveler':
          case 'mizuki':
            for (const side of [-.34, .34]) projs.push({ x: player.x, y: player.y, vx: Math.cos(a + side) * 195, vy: Math.sin(a + side) * 195, r: 44, dmg: atk * 1.5, elem: 'anemo', col: '#5eead4', life: 3.2, pierce: 99, hitCd: true, shape: 'tornado' }); break;
          case 'amber':
            for (let i = 0; i < 8; i++) { const ang = (i / 8) * Math.PI * 2; ringStrike(player.x + Math.cos(ang) * 86, player.y + Math.sin(ang) * 86, 72, 'pyro', 1.2, 24); }
            break;
          case 'kaeya':
            ringStrike(player.x, player.y, 148, 'cryo', 1.8, 42);
            for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3; projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 240, vy: Math.sin(ang) * 240, r: 12, dmg: atk * 1.1, elem: 'cryo', col: '#c9f3ff', life: 2.2, pierce: 4, shape: 'blade' }); }
            break;
          case 'lisa':
            turrets.push({ kind: 'rose', x: player.x, y: player.y, elem: 'electro', col: '#d5a6ff', dmg: atk * 1.6, life: 10, tick: .1, rate: .35 }); ringStrike(player.x, player.y, 170, 'electro', 1.35, 20); break;
          case 'barbara':
            player.hp = player.maxHp; player.rainShield = Math.max(player.rainShield, 5); ringStrike(player.x, player.y, 190, 'hydro', .9, 0); showTip('Shining Miracle: the party is fully restored!'); break;
          case 'noelle':
            player.rainShield = Math.max(player.rainShield, 6); player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .35); ringStrike(player.x, player.y, 208, 'geo', 2.35, 115); break;
          case 'skirk': {
            addFloat(player.x, player.y - 55, 'HAVOC: RUIN', '#e7f9ff', 'react');
            zones.push({ x: player.x, y: player.y, r: 255, col: '#83ddff', t: 0, life: .66, ring: true });
            for (const e of enemies) if (!e.dead) {
              const dx = e.x - player.x, dy = e.y - player.y, d = Math.max(1, Math.hypot(dx, dy));
              if (d < 276) damageEnemy(e, atk * (3.2 + Math.random() * .9), 'cryo', dx / d * 95, dy / d * 95);
            }
            for (let i = 0; i < 7; i++) {
              const ang = a + (i - 3) * .18;
              projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 540, vy: Math.sin(ang) * 540, r: 20, dmg: atk * 1.1, elem: 'cryo', col: i % 2 ? '#abebff' : '#ffffff', life: .78, pierce: 8, shape: 'rift' });
            }
            break;
          }
          case 'diluc':
            ringStrike(player.x + Math.cos(a) * 100, player.y + Math.sin(a) * 100, 230, 'pyro', 3.2, 125);
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 44, dmg: atk * 2.4, elem: 'pyro', col: '#ffb45c', life: 1.1, pierce: 99, shape: 'tornado' }); break;
          case 'jean':
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .65); ringStrike(player.x, player.y, 210, 'anemo', 2.0, 180); break;
          case 'mona':
            zones.push({ x: player.x, y: player.y, r: 235, col: '#80d9ff', t: 0, life: .55, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 250) damageEnemy(e, atk * 3.25, 'hydro'); break;
          case 'keqing':
            for (let i = 0; i < 12; i++) { const ang = i * Math.PI / 6; const x = player.x + Math.cos(ang) * 112, y = player.y + Math.sin(ang) * 112; ringStrike(x, y, 84, 'electro', .95, 32); }
            player.invuln = .5; break;
          case 'qiqi':
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .72); ringStrike(player.x, player.y, 176, 'cryo', 2.15, 28); break;
          case 'tighnari':
            for (let i = 0; i < 10; i++) { const ang = a + (i - 4.5) * .09; projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 460, vy: Math.sin(ang) * 460, r: 11, dmg: atk * 1.7, elem: 'dendro', col: '#b1f07b', life: 1.25, pierce: 4, homing: true, shape: 'leaf' }); } break;
          case 'dehya':
            player.atkBuffT = 9; player.rainShield = Math.max(player.rainShield, 6);
            zones.push({ x: player.x, y: player.y, r: 190, col: '#ff713b', elem: 'pyro', dmg: atk * 1.2, t: 0, life: 8, tick: .35, ring: true });
            ringStrike(player.x, player.y, 220, 'pyro', 2.3, 90); break;
          default: ringStrike(player.x, player.y, 165, h.elem, 2.1, 75);
        }
      }

      // ── Spawner ─────────────────────────────────────────────────────────────
      function spawnEnemy(forceBoss = null) {
        if (!player || (!forceBoss && enemies.length >= 62)) return;
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.max(W, H) * 0.56 + 60;
        const x = Math.max(-WORLD_R + 40, Math.min(WORLD_R - 40, player.x + Math.cos(ang) * dist));
        const y = Math.max(-WORLD_R + 40, Math.min(WORLD_R - 40, player.y + Math.sin(ang) * dist));
        const sc = 1 + (wave - 1) * 0.24;

        if (forceBoss === 'regionalBoss') {
          const bossHp = 1240 * sc * activeRegion.mult;
          enemies.push({
            x, y, r: 50, hp: bossHp, maxHp: bossHp, spd: 74, dmg: 24,
            kind: 'boss', elem: activeRegion.element, aura: activeRegion.element, auraT: 99,
            xp: 180, flashT: 0, freezeT: 0, boss: true, bossName: activeRegion.boss,
            phase: 1, attackCd: 2.3, attackT: 0, targetX: x, targetY: y,
            telegraphR: 118, phaseCallout: 0
          });
          showTip(`${activeRegion.boss} descends! Watch for the glowing ground telegraph!`);
          return;
        }

        const roll = Math.random();
        const slimeElems = ['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro'];
        if (roll < 0.55) {
          const el = slimeElems[Math.floor(Math.random() * slimeElems.length)];
          enemies.push({ x, y, r: 19, hp: 42 * sc, maxHp: 42 * sc, spd: 74 + Math.random() * 24, dmg: 9, kind: 'slime', elem: el, aura: Math.random() < 0.45 ? el : null, auraT: 6, xp: 8, flashT: 0, freezeT: 0 });
        } else if (roll < 0.80) {
          enemies.push({ x, y, r: 19, hp: 64 * sc, maxHp: 64 * sc, spd: 86 + Math.random() * 20, dmg: 12, kind: 'hili', elem: null, aura: null, auraT: 0, xp: 12, flashT: 0, freezeT: 0 });
        } else if (roll < 0.93 && wave >= 2) {
          enemies.push({ x, y, r: 19, hp: 58 * sc, maxHp: 58 * sc, spd: 72, dmg: 12, kind: 'bomb', elem: 'pyro', aura: 'pyro', auraT: 6, xp: 14, flashT: 0, freezeT: 0, throwCd: 2.2 });
        } else if (wave >= 2) {
          enemies.push({ x, y, r: 31, hp: 188 * sc, maxHp: 188 * sc, spd: 64, dmg: 20, kind: 'mita', elem: null, aura: null, auraT: 0, xp: 30, flashT: 0, freezeT: 0 });
        } else {
          const el = slimeElems[Math.floor(Math.random() * slimeElems.length)];
          enemies.push({ x, y, r: 19, hp: 42 * sc, maxHp: 42 * sc, spd: 78, dmg: 9, kind: 'slime', elem: el, aura: el, auraT: 5, xp: 8, flashT: 0, freezeT: 0 });
        }
      }

      // ── Simulation Step ─────────────────────────────────────────────────────
      function update(dt) {
        elapsed += dt;
        animT += dt;
        shakeT = Math.max(0, shakeT - dt);
        const h = hero();

        const nextWave = 1 + Math.floor(elapsed / 26);
        if (nextWave !== wave) {
          wave = nextWave;
          score += wave * 120;
          if (wave === 3) spawnEnemy('regionalBoss');
          else if (wave >= 5 && wave % 3 === 2) spawnEnemy('regionalBoss');
          else showTip(`Wave ${wave}! Elemental hordes incoming!`);
        }

        nextTipCd -= dt;
        if (nextTipCd <= 0) {
          nextTipCd = 24;
          showTip(PAIMON_LINES[Math.floor(Math.random() * PAIMON_LINES.length)]);
        }

        // Regen from Sweet Madame Basket
        if (builds.sweet) player.hp = Math.min(player.maxHp, player.hp + builds.sweet * 1.15 * dt);

        // Movement
        let mx = 0, my = 0;
        if (keys['w'] || keys['arrowup'] || tDir.u) my -= 1;
        if (keys['s'] || keys['arrowdown'] || tDir.d) my += 1;
        if (keys['a'] || keys['arrowleft'] || tDir.l) mx -= 1;
        if (keys['d'] || keys['arrowright'] || tDir.r) mx += 1;
        if (mx && my) { mx *= 0.7071; my *= 0.7071; }
        if (mx) player.facing = mx > 0 ? 1 : -1;

        const spdMult = (1 + (builds.magnet || 0) * .09) * (1 + constellationLevel(h.id) * .018) * (player.ravenT > 0 ? 1.38 : 1);
        if (player.dashT > 0) {
          player.dashT -= dt;
          player.x += player.dashVx * dt;
          player.y += player.dashVy * dt;
        } else {
          player.x += mx * h.spd * spdMult * dt;
          player.y += my * h.spd * spdMult * dt;
        }
        player.x = Math.max(-WORLD_R, Math.min(WORLD_R, player.x));
        player.y = Math.max(-WORLD_R, Math.min(WORLD_R, player.y));

        // Cooldowns & auto normal attack
        player.cdNa = Math.max(0, player.cdNa - dt);
        player.cdCa = Math.max(0, player.cdCa - dt);
        player.cdEs = Math.max(0, player.cdEs - dt);
        player.invuln = Math.max(0, player.invuln - dt);
        player.atkBuffT = Math.max(0, player.atkBuffT - dt);
        gainEnergy(dt * 2.2);

        if ((settings.autoNormal || mouseDown) && player.cdNa <= 0 && enemies.length > 0) castNormal();

        // Active Bursts
        const atk = atkPower();
        if (player.pyronadoT > 0) {
          player.pyronadoT -= dt;
          const pAng = elapsed * 5.6;
          for (let k = 0; k < 2; k++) {
            const ox = player.x + Math.cos(pAng + k * Math.PI) * 96;
            const oy = player.y + Math.sin(pAng + k * Math.PI) * 96;
            for (const e of enemies) {
              if (!e.dead && (!e.pyroHit || elapsed > e.pyroHit) && Math.hypot(e.x - ox, e.y - oy) < e.r + 28) {
                e.pyroHit = elapsed + 0.28;
                damageEnemy(e, atk * 1.45, 'pyro', (e.x - ox) * 0.6, (e.y - oy) * 0.6);
              }
            }
          }
        }
        if (player.rainT > 0) {
          player.rainT -= dt; player.rainTick -= dt;
          if (player.rainTick <= 0) {
            player.rainTick = 0.26;
            const t = nearestEnemy(520);
            const a = t ? Math.atan2(t.y - player.y, t.x - player.x) : player.aimAng;
            for (const o of [-0.12, 0, 0.12]) {
              projs.push({ x: player.x, y: player.y, vx: Math.cos(a + o) * 520, vy: Math.sin(a + o) * 520, r: 8, dmg: atk * 0.72, elem: 'hydro', col: '#60a5fa', life: 0.75, pierce: 1, homing: true, shape: 'spear' });
            }
          }
        }
        if (player.sparksT > 0) {
          player.sparksT -= dt; player.sparksTick -= dt;
          if (player.sparksTick <= 0 && enemies.length) {
            player.sparksTick = 0.34;
            const t = enemies[Math.floor(Math.random() * enemies.length)];
            if (t && !t.dead && Math.hypot(t.x - player.x, t.y - player.y) < 380) {
              zones.push({ x: t.x, y: t.y, r: 44, col: '#ef4444', t: 0, life: 0.24, ring: true });
              damageEnemy(t, atk * 1.55, 'pyro');
            }
          }
        }
        if (player.ravenT > 0) {
          player.ravenT -= dt; player.ravenTick -= dt;
          if (player.ravenTick <= 0) {
            player.ravenTick = 0.22;
            for (const e of enemies) {
              if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 175) {
                damageEnemy(e, atk * 0.95, 'electro');
                addSparks(e.x, e.y, '#e9d5ff', 4);
              }
            }
          }
        }

        // Passive Build Weapons ("Assemble Your Build")
        if (builds.wheel) {
          const cnt = 1 + builds.wheel;
          const rOrb = 72;
          for (let i = 0; i < cnt; i++) {
            const ang = elapsed * 3.4 + (i / cnt) * Math.PI * 2;
            const ox = player.x + Math.cos(ang) * rOrb, oy = player.y + Math.sin(ang) * rOrb;
            for (const e of enemies) {
              if (!e.dead && (!e.wHit || elapsed > e.wHit) && Math.hypot(e.x - ox, e.y - oy) < e.r + 14) {
                e.wHit = elapsed + 0.38;
                damageEnemy(e, atk * (0.52 + builds.wheel * 0.12), h.elem);
              }
            }
          }
        }
        if (builds.dumpty) {
          autoDumptyCd -= dt;
          if (autoDumptyCd <= 0) {
            autoDumptyCd = Math.max(1.2, 3.1 - builds.dumpty * 0.32);
            const a = Math.random() * Math.PI * 2;
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, r: 12, dmg: atk * (0.9 + builds.dumpty * 0.25), elem: 'pyro', col: '#ef4444', life: 2.8, pierce: 0, explode: 72, friction: 0.92, shape: 'bomb' });
          }
        }
        if (builds.rain) {
          autoRainCd -= dt;
          if (autoRainCd <= 0 && enemies.length) {
            autoRainCd = Math.max(0.65, 1.9 - builds.rain * 0.2);
            const t = nearestEnemy(460);
            if (t) {
              const a = Math.atan2(t.y - player.y, t.x - player.x);
              projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, r: 8, dmg: atk * (0.6 + builds.rain * 0.16), elem: 'hydro', col: '#38bdf8', life: 0.9, pierce: 1, homing: true, shape: 'spear' });
            }
          }
        }
        if (builds.oz) {
          autoOzCd -= dt;
          if (autoOzCd <= 0 && enemies.length) {
            autoOzCd = Math.max(0.65, 2.0 - builds.oz * 0.22);
            const t = nearestEnemy(380);
            if (t) {
              zones.push({ x: t.x, y: t.y, r: 38, col: '#c084fc', t: 0, life: 0.22, ring: true });
              damageEnemy(t, atk * (0.78 + builds.oz * 0.2), 'electro');
            }
          }
        }
        if (builds.frost) {
          autoFrostCd -= dt;
          if (autoFrostCd <= 0) {
            autoFrostCd = Math.max(1.0, 2.6 - builds.frost * 0.25);
            const n = 2 + Math.min(4, builds.frost);
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2 + elapsed * 0.7;
              projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 9, dmg: atk * 0.65, elem: 'cryo', col: '#7dd3fc', life: 0.85, pierce: 2, shape: 'arrow' });
            }
          }
        }
        if (builds.swirl) {
          autoWindCd -= dt;
          if (autoWindCd <= 0) {
            autoWindCd = Math.max(1.2, 3.0 - builds.swirl * 0.28);
            const a = aimAngle();
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, r: 22, dmg: atk * (0.65 + builds.swirl * 0.18), elem: 'anemo', col: '#5eead4', life: 0.9, pierce: 6, shape: 'arc' });
          }
        }

        // Turrets (Guoba, Oz, Lightning Rose)
        for (let i = turrets.length - 1; i >= 0; i--) {
          const tu = turrets[i];
          tu.life -= dt; tu.tick -= dt;
          if (tu.life <= 0) { turrets.splice(i, 1); continue; }
          if (tu.tick <= 0) {
            tu.tick = tu.rate;
            if (tu.kind === 'guoba') {
              zones.push({ x: tu.x, y: tu.y, r: 84, col: '#f97316', t: 0, life: 0.26, ring: true });
              for (const e of enemies) if (!e.dead && Math.hypot(e.x - tu.x, e.y - tu.y) < 90) damageEnemy(e, tu.dmg, 'pyro');
            } else {
              let best = null, bd = 340 * 340;
              for (const e of enemies) {
                if (e.dead) continue;
                const d2 = (e.x - tu.x) ** 2 + (e.y - tu.y) ** 2;
                if (d2 < bd) { bd = d2; best = e; }
              }
              if (best) {
                const a = Math.atan2(best.y - tu.y, best.x - tu.x);
                projs.push({ x: tu.x, y: tu.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 8, dmg: tu.dmg, elem: tu.elem, col: tu.col, life: 0.75, pierce: 1, shape: 'orb' });
              }
            }
          }
        }

        // Zones (Layered Frost, Fantastic Voyage, reaction rings)
        for (let i = zones.length - 1; i >= 0; i--) {
          const z = zones[i];
          z.t += dt;
          if (z.t >= z.life) { zones.splice(i, 1); continue; }
          if (z.dmg) {
            z.tick -= dt;
            if (z.tick <= 0) {
              z.tick = 0.65;
              for (const e of enemies) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) damageEnemy(e, z.dmg, z.elem);
              if (z.heal && Math.hypot(player.x - z.x, player.y - z.y) < z.r) {
                player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.06);
              }
            }
          }
        }

        // Projectiles
        for (let i = projs.length - 1; i >= 0; i--) {
          const p = projs[i];
          p.life -= dt;
          if (p.life <= 0) { projs.splice(i, 1); continue; }
          if (p.friction) { p.vx *= p.friction; p.vy *= p.friction; }
          if (p.homing && !p.hostile) {
            const t = nearestEnemy(320);
            if (t) {
              const a = Math.atan2(t.y - p.y, t.x - p.x);
              const sp = Math.hypot(p.vx, p.vy);
              p.vx += (Math.cos(a) * sp - p.vx) * Math.min(1, 5.5 * dt);
              p.vy += (Math.sin(a) * sp - p.vy) * Math.min(1, 5.5 * dt);
            }
          }
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.hostile) {
            if (player.invuln <= 0 && Math.hypot(p.x - player.x, p.y - player.y) < p.r + 14) {
              hurtPlayer(p.dmg);
              projs.splice(i, 1);
            }
            continue;
          }
          let remove = false;
          for (const e of enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r) {
              if (p.hitCd && e.tHit && elapsed < e.tHit) continue;
              if (p.hitCd) e.tHit = elapsed + 0.34;
              if (p.explode) {
                zones.push({ x: p.x, y: p.y, r: p.explode, col: '#f97316', t: 0, life: 0.25, ring: true });
                for (const o of enemies) if (!o.dead && Math.hypot(o.x - p.x, o.y - p.y) < p.explode) damageEnemy(o, p.dmg, p.elem, (o.x - p.x), (o.y - p.y));
                remove = true; break;
              } else {
                damageEnemy(e, p.dmg, p.elem, p.vx * 0.2, p.vy * 0.2);
                if (p.pierce <= 0) { remove = true; break; }
                p.pierce--;
              }
            }
          }
          if (remove) projs.splice(i, 1);
        }

        // Enemies
        spawnCd -= dt;
        if (spawnCd <= 0) {
          const count = wave >= 4 ? 3 : (wave >= 2 ? 2 : 1);
          for (let k = 0; k < count; k++) spawnEnemy();
          spawnCd = Math.max(0.42, 1.32 - wave * 0.12);
        }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.dead) { enemies.splice(i, 1); continue; }
          e.flashT = Math.max(0, e.flashT - dt);
          if (e.auraT > 0 && !e.boss) { e.auraT -= dt; if (e.auraT <= 0) e.aura = null; }
          if (e.freezeT > 0) { e.freezeT -= dt; continue; }
          if (e.boss) {
            const ratio = e.hp / e.maxHp;
            const phaseNow = ratio <= .28 ? 3 : (ratio <= .66 ? 2 : 1);
            if (phaseNow !== e.phase) {
              e.phase = phaseNow; e.spd += 11; e.attackCd = .6;
              addFloat(e.x, e.y - 74, `PHASE ${phaseNow}`, '#ffe69a', 'react');
              showTip(`${activeRegion.boss}: phase ${phaseNow} — keep moving through the telegraph!`);
              addSparks(e.x, e.y, ELEM[activeRegion.element].hi, 14);
            }
            if (e.attackT > 0) {
              e.attackT -= dt;
              if (e.attackT <= 0 && !e.attackResolved) {
                e.attackResolved = true;
                zones.push({ x: e.targetX, y: e.targetY, r: e.telegraphR, col: '#fb7185', t: 0, life: .28, ring: true });
                if (Math.hypot(player.x - e.targetX, player.y - e.targetY) < e.telegraphR + 20) hurtPlayer(e.dmg * (.85 + e.phase * .22));
                addSparks(e.targetX, e.targetY, '#fb7185', e.phase >= 3 ? 14 : 9);
                if (e.phase >= 2) {
                  const n = e.phase >= 3 ? 7 : 4;
                  for (let b = 0; b < n; b++) {
                    const ang = (b / n) * Math.PI * 2 + elapsed;
                    projs.push({ x: e.x, y: e.y, vx: Math.cos(ang) * (170 + e.phase * 28), vy: Math.sin(ang) * (170 + e.phase * 28), r: 9, dmg: e.dmg * .34, col: ELEM[activeRegion.element].col, life: 1.35, hostile: true, shape: 'orb' });
                  }
                }
              }
            } else {
              e.attackCd -= dt;
              if (e.attackCd <= 0) {
                e.attackCd = e.phase >= 3 ? 1.55 : (e.phase === 2 ? 2.1 : 2.8);
                e.attackT = e.phase >= 3 ? .52 : .78;
                e.attackResolved = false; e.targetX = player.x; e.targetY = player.y;
                e.telegraphR = e.phase >= 3 ? 166 : (e.phase === 2 ? 138 : 112);
                zones.push({ x: e.targetX, y: e.targetY, r: e.telegraphR, col: '#ffb45c', t: 0, life: e.attackT, ring: true, telegraph: true });
              }
            }
          }
          const dx = player.x - e.x, dy = player.y - e.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          e.x += (dx / d) * e.spd * dt;
          e.y += (dy / d) * e.spd * dt;
          if (e.kind === 'bomb' && d < 280) {
            e.throwCd -= dt;
            if (e.throwCd <= 0) {
              e.throwCd = 3.2;
              projs.push({ x: e.x, y: e.y, vx: (dx / d) * 195, vy: (dy / d) * 195, r: 8, dmg: 11, col: '#ef4444', life: 1.6, hostile: true, shape: 'bomb' });
            }
          }
          if (d < e.r + 14 && player.invuln <= 0) hurtPlayer(e.dmg);
        }

        // Waypoint Shrine healing pulse
        shrine.cd = Math.max(0, shrine.cd - dt);
        if (shrine.cd <= 0 && Math.hypot(player.x - shrine.x, player.y - shrine.y) < 44) {
          shrine.cd = 30;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.4);
          gainEnergy(30);
          zones.push({ x: shrine.x, y: shrine.y, r: 120, col: '#5eead4', t: 0, life: 0.5, ring: true });
          addFloat(shrine.x, shrine.y - 26, 'WAYPOINT BLESSING', '#5eead4', 'react');
          audio.sfx(660, 0.2, 'triangle', 0.12, 990);
        }

        // Chests
        chestCd -= dt;
        if (chestCd <= 0 && chests.length < 3) {
          chestCd = 24;
          const a = Math.random() * Math.PI * 2;
          chests.push({ x: player.x + Math.cos(a) * 280, y: player.y + Math.sin(a) * 280 });
        }
        for (let i = chests.length - 1; i >= 0; i--) {
          const ch = chests[i];
          if (Math.hypot(player.x - ch.x, player.y - ch.y) < 34) {
            chests.splice(i, 1);
            score += 200;
            player.hp = Math.min(player.maxHp, player.hp + 20);
            pendingLevels++;
            audio.sfx(740, 0.16, 'triangle', 0.13, 1108);
            if (settings.autoLevel) openDraft();
          }
        }

        // XP Gems
        const magR = 92 * (1 + (builds.magnet || 0) * 0.45);
        for (let i = gems.length - 1; i >= 0; i--) {
          const gm = gems[i];
          const dx = player.x - gm.x, dy = player.y - gm.y;
          const d = Math.hypot(dx, dy);
          if (d < magR) {
            gm.x += (dx / Math.max(1, d)) * 420 * dt;
            gm.y += (dy / Math.max(1, d)) * 420 * dt;
          }
          if (d < 22) {
            player.xp += gm.val;
            score += 5;
            gems.splice(i, 1);
            audio.sfx(880, 0.03, 'triangle', 0.04, 1080);
            while (player.xp >= player.xpNeed) {
              player.xp -= player.xpNeed;
              player.lv++;
              player.xpNeed = Math.round(player.xpNeed * 1.28 + 10);
              pendingLevels++;
            }
            if (pendingLevels > 0 && settings.autoLevel && screen === 'play') openDraft();
          }
        }

        // Sparks & floating texts
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.t += dt; if (s.t >= s.life) { sparks.splice(i, 1); continue; }
          s.x += s.vx * dt; s.y += s.vy * dt;
        }
        for (let i = floats.length - 1; i >= 0; i--) {
          const f = floats[i];
          f.t += dt; if (f.t >= f.life) { floats.splice(i, 1); continue; }
          f.y += f.vy * dt; f.vy *= 0.94;
        }
      }

      function hurtPlayer(dmg) {
        if (player.rainShield > 0) {
          player.rainShield--;
          player.invuln = 0.55;
          dmg *= 0.35;
          addFloat(player.x, player.y - 24, 'RAINSCREEN', '#60a5fa', 'react');
        } else {
          player.invuln = 0.48;
        }
        player.hp -= dmg;
        shakeT = 0.16;
        audio.sfx(150, 0.12, 'sawtooth', 0.1, 70);
        if (player.hp <= 0) endRun();
      }

      // ── Fast Pixel-Art Renderer (zero blur/gradient overhead!) ──────────────
      function draw() {
        g.imageSmoothingEnabled = false;
        const camX = player ? Math.round(player.x - W * 0.5 + (shakeT > 0 ? (Math.random() - 0.5) * 8 : 0)) : Math.round(animT * 24);
        const camY = player ? Math.round(player.y - H * 0.5 + (shakeT > 0 ? (Math.random() - 0.5) * 8 : 0)) : Math.round(animT * 14);

        // Cached repeating tufted spring-green meadow
        g.save();
        g.translate(-((camX % 192 + 192) % 192), -((camY % 192 + 192) % 192));
        g.fillStyle = regionPat;
        g.fillRect(0, 0, W + 256, H + 256);
        g.restore();

        if (!player) return;
        const fr = (animT * 5) & 1;

        // Arena wooden border fence posts
        g.save();
        g.translate(-camX, -camY);

        // A winding, sand-edged region trail threads through the pre-baked biome.
        g.beginPath();
        for (let py = -WORLD_R - 120, first = true; py <= WORLD_R + 120; py += 44) {
          const x = Math.sin(py / 315) * 310 + Math.cos(py / 160) * 84;
          if (first) { g.moveTo(x, py); first = false; } else g.lineTo(x, py);
        }
        g.lineCap = 'square'; g.lineJoin = 'bevel';
        g.strokeStyle = activeRegion.edge; g.lineWidth = 72; g.stroke();
        g.strokeStyle = activeRegion.path; g.lineWidth = 54; g.stroke();
        g.strokeStyle = shade(activeRegion.path, 22); g.lineWidth = 4; g.setLineDash([14, 22]); g.stroke(); g.setLineDash([]);

        // Region props are immutable world geometry, culled before drawing.
        for (const prop of props) {
          if (Math.abs(prop.x - player.x) > W * .62 || Math.abs(prop.y - player.y) > H * .62) continue;
          const x = Math.round(prop.x), y = Math.round(prop.y);
          g.fillStyle = 'rgba(0,0,0,.19)'; g.fillRect(x - 10, y + 8, 22, 5);
          if (prop.kind === 0) {
            g.fillStyle = activeRegion.dark; g.fillRect(x - 5, y, 12, 4); g.fillRect(x - 8, y + 2, 4, 5);
            g.fillStyle = activeRegion.light; g.fillRect(x - 2, y - 4, 4, 6); g.fillRect(x + 6, y - 2, 3, 5);
          } else if (prop.kind === 1) {
            g.fillStyle = activeRegion.edge; g.fillRect(x - 8, y - 2, 17, 10); g.fillStyle = activeRegion.path; g.fillRect(x - 5, y - 5, 10, 5); g.fillStyle = '#f6e3bb'; g.fillRect(x - 4, y - 4, 3, 2);
          } else if (prop.kind === 2) {
            g.fillStyle = activeRegion.prop; g.fillRect(x, y - 9, 3, 12); g.fillRect(x - 5, y - 4, 13, 3);
            g.fillStyle = activeRegion.weather; g.fillRect(x - 4, y - 7, 3, 3); g.fillRect(x + 4, y - 7, 3, 3); g.fillRect(x, y - 12, 3, 3);
          } else if (prop.kind === 3) {
            g.fillStyle = activeRegion.prop; g.fillRect(x - 15, y - 2, 30, 4); g.fillRect(x - 15, y + 5, 30, 3);
            g.fillStyle = shade(activeRegion.prop, 24); g.fillRect(x - 13, y - 7, 4, 15); g.fillRect(x - 2, y - 7, 4, 15); g.fillRect(x + 9, y - 7, 4, 15);
          } else {
            g.fillStyle = '#302b38'; g.fillRect(x - 5, y - 12, 12, 18); g.fillStyle = ELEM[activeRegion.element].dark; g.fillRect(x - 3, y - 9, 8, 11);
            g.fillStyle = ELEM[activeRegion.element].hi; g.fillRect(x - 1, y - 7, 4, 6);
          }
        }

        // Region-specific fences, posts and little cast shadows.
        for (const f of fences) {
          if (Math.abs(f.x - player.x) > W * 0.65 || Math.abs(f.y - player.y) > H * 0.65) continue;
          g.fillStyle = 'rgba(0,0,0,0.2)';
          g.fillRect(f.x - 48, f.y + 12, f.w, 6);
          g.fillStyle = activeRegion.edge;
          g.fillRect(f.x - 48, f.y - 2, f.w, 5);
          g.fillRect(f.x - 48, f.y + 6, f.w, 4);
          g.fillStyle = activeRegion.prop;
          for (let px0 = -48; px0 <= 44; px0 += 23) g.fillRect(f.x + px0, f.y - 10, 6, 24);
        }

        // Waypoint Shrine
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(shrine.x - 16, shrine.y + 10, 32, 8);
        g.fillStyle = activeRegion.path;
        g.fillRect(shrine.x - 8, shrine.y - 22, 16, 34);
        g.fillStyle = shrine.cd <= 0 ? ELEM[activeRegion.element].col : '#64748b';
        g.fillRect(shrine.x - 4, shrine.y - 18, 8, 12);

        // Ground zones & AoE rings
        for (const z of zones) {
          const al = Math.max(0.08, 1 - z.t / z.life);
          g.globalAlpha = z.telegraph ? .08 + .15 * (z.t / z.life) : (z.ring ? al * .45 : .24);
          g.fillStyle = z.col;
          g.beginPath(); g.arc(z.x, z.y, z.ring ? z.r * (0.45 + 0.55 * (z.t / z.life)) : z.r, 0, Math.PI * 2); g.fill();
          g.globalAlpha = z.telegraph ? .88 : (z.ring ? al : .7);
          g.strokeStyle = z.col; g.lineWidth = z.telegraph ? 5 : 3;
          if (z.telegraph) g.setLineDash([10, 8]);
          g.stroke(); if (z.telegraph) g.setLineDash([]);
        }
        g.globalAlpha = 1;

        // Treasure chests
        for (const ch of chests) {
          const cx = Math.round(ch.x), cy = Math.round(ch.y);
          g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(cx - 14, cy + 8, 28, 6);
          g.fillStyle = '#5c3310'; g.fillRect(cx - 14, cy - 10, 28, 20);
          g.fillStyle = '#b45309'; g.fillRect(cx - 12, cy - 8, 24, 16);
          g.fillStyle = '#fde047'; g.fillRect(cx - 14, cy - 2, 28, 4); g.fillRect(cx - 3, cy - 4, 6, 8);
        }

        // XP Gems
        for (const gm of gems) {
          const gx = Math.round(gm.x), gy = Math.round(gm.y);
          const s = gm.big ? 6 : 4;
          g.fillStyle = '#0c4a6e'; g.fillRect(gx - s - 1, gy - s - 1, s * 2 + 2, s * 2 + 2);
          g.fillStyle = gm.big ? '#fde047' : '#38bdf8'; g.fillRect(gx - s, gy - s, s * 2, s * 2);
          g.fillStyle = '#ffffff'; g.fillRect(gx - s + 1, gy - s + 1, 2, 2);
        }

        // Enemies (crisp pixel sprites + elemental aura icon under feet like image-254!)
        for (const e of enemies) {
          const ex = Math.round(e.x), ey = Math.round(e.y);
          let img;
          const sz = e.boss ? 112 : (e.kind === 'mita' ? 80 : (e.kind === 'slime' ? 56 : 54));
          if (e.kind === 'boss') img = SPRITES.bosses[activeRegion.id][fr];
          else if (e.kind === 'slime') img = e.flashT > 0 ? SPRITES.slimes[e.elem][2] : SPRITES.slimes[e.elem][fr];
          else if (e.kind === 'bomb') img = e.flashT > 0 ? SPRITES.bombF : SPRITES.bomb[fr];
          else if (e.kind === 'mita') img = e.flashT > 0 ? SPRITES.mitaF : SPRITES.mita[fr];
          else if (e.kind === 'herald') img = e.flashT > 0 ? SPRITES.heraldF : SPRITES.herald[fr];
          else img = e.flashT > 0 ? SPRITES.hiliF : SPRITES.hili[fr];
          g.drawImage(img, ex - sz / 2, ey - sz / 2, sz, sz);
          if (e.freezeT > 0) {
            g.fillStyle = 'rgba(125,211,252,0.52)';
            g.fillRect(ex - sz * 0.36, ey - sz * 0.36, sz * 0.72, sz * 0.72);
            g.strokeStyle = '#e0f2fe'; g.lineWidth = 2;
            g.strokeRect(ex - sz * 0.36, ey - sz * 0.36, sz * 0.72, sz * 0.72);
          }
          if (e.aura) {
            g.fillStyle = '#10162b'; g.beginPath(); g.arc(ex, ey + sz * .42 + 3, 9, 0, Math.PI * 2); g.fill();
            g.strokeStyle = ELEM[e.aura].hi; g.lineWidth = 2; g.stroke();
            g.fillStyle = ELEM[e.aura].col; g.beginPath(); g.arc(ex, ey + sz * .42 + 3, 5, 0, Math.PI * 2); g.fill();
          }
          if (!e.boss && e.hp < e.maxHp) {
            const bw = 30;
            g.fillStyle = '#140c1c'; g.fillRect(ex - bw / 2, ey - sz * 0.56, bw, 5);
            g.fillStyle = '#ef4444'; g.fillRect(ex - bw / 2 + 1, ey - sz * 0.56 + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), 3);
          }
        }

        // Turrets (Guoba, Oz, Rose)
        for (const tu of turrets) {
          const tx = Math.round(tu.x), ty = Math.round(tu.y);
          g.fillStyle = '#140d1e'; g.fillRect(tx - 12, ty - 12, 24, 24);
          g.fillStyle = tu.col; g.fillRect(tx - 10, ty - 10, 20, 20);
          g.fillStyle = '#fde047'; g.fillRect(tx - 4, ty - 4, 8, 8);
        }

        // Orbiting elemental blades and Rainscreen swords have crisp outlines + glints.
        if (builds.wheel) {
          const cnt = 1 + builds.wheel;
          for (let i = 0; i < cnt; i++) {
            const a = elapsed * 3.4 + (i / cnt) * Math.PI * 2;
            const ox = Math.round(player.x + Math.cos(a) * 72), oy = Math.round(player.y + Math.sin(a) * 72);
            g.save(); g.translate(ox, oy); g.rotate(a + Math.PI / 4);
            g.fillStyle = '#21162b'; g.fillRect(-10, -10, 20, 20);
            g.fillStyle = '#f4c44e'; g.fillRect(-7, -7, 14, 14);
            g.fillStyle = ELEM[hero().elem].col; g.fillRect(-4, -4, 8, 8);
            g.fillStyle = '#ffffff'; g.fillRect(-1, -7, 2, 5); g.restore();
          }
        }
        if (player.rainShield > 0) {
          for (let i = 0; i < player.rainShield; i++) {
            const a = -elapsed * 4.2 + (i / player.rainShield) * Math.PI * 2;
            const ox = Math.round(player.x + Math.cos(a) * 39), oy = Math.round(player.y + Math.sin(a) * 39);
            g.save(); g.translate(ox, oy); g.rotate(a + Math.PI / 2);
            g.fillStyle = '#102b55'; g.fillRect(-4, -16, 8, 32);
            g.fillStyle = '#38bdf8'; g.fillRect(-2, -13, 4, 23);
            g.fillStyle = '#e7fbff'; g.fillRect(-1, -15, 2, 8);
            g.fillStyle = '#f4c44e'; g.fillRect(-2, 10, 4, 6); g.restore();
          }
        }
        if (player.pyronadoT > 0) {
          // Multi-ring, orange/black-smoke Pyronado vortex (no per-frame gradients).
          g.save(); g.translate(player.x, player.y); g.rotate(elapsed * 2.8);
          for (let i = 0; i < 5; i++) {
            const rad = 42 + i * 12;
            g.globalAlpha = .42 + (i % 2) * .12;
            g.strokeStyle = i % 2 ? '#fb923c' : '#251b21'; g.lineWidth = i % 2 ? 7 : 11;
            g.beginPath(); g.ellipse(0, 0, rad + 10, rad * .62, i * .18, elapsed * 3 + i, elapsed * 3 + i + Math.PI * 1.25); g.stroke();
            g.strokeStyle = i % 2 ? '#ffe176' : '#854235'; g.lineWidth = 3;
            g.beginPath(); g.ellipse(0, 0, rad + 5, rad * .58, -i * .14, -elapsed * 4 - i, -elapsed * 4 - i + Math.PI * 1.1); g.stroke();
          }
          g.globalAlpha = 1;
          for (let k = 0; k < 8; k++) {
            const a = elapsed * 5.6 + (k / 8) * Math.PI * 2, d = 74 + (k % 2) * 17;
            const fx = Math.cos(a) * d, fy = Math.sin(a) * d;
            g.fillStyle = '#241a20'; g.fillRect(fx - 11, fy - 10, 22, 22);
            g.fillStyle = '#b93824'; g.fillRect(fx - 8, fy - 11, 16, 19);
            g.fillStyle = '#fb923c'; g.fillRect(fx - 6, fy - 15, 12, 17);
            g.fillStyle = '#fff0a6'; g.fillRect(fx - 2, fy - 10, 5, 10);
          }
          g.globalAlpha = 1; g.restore();
        }

        // Player Pixel Hero
        const px0 = Math.round(player.x), py0 = Math.round(player.y);
        if (player.invuln <= 0 || ((animT * 20) & 1) === 0) {
          g.save();
          g.translate(px0, py0);
          if (player.facing < 0) g.scale(-1, 1);
          g.drawImage(SPRITES.heroes[hero().id][fr], -24, -27, 48, 54);
          g.restore();
        }
        // Cute bobbing Paimon companion trailing slightly behind!
        const pmx = Math.round(player.x - player.facing * 36);
        const pmy = Math.round(player.y - 26 + Math.sin(animT * 5.2) * 5);
        g.drawImage(SPRITES.paimon[fr], pmx - 20, pmy - 20, 40, 40);

        // Elemental attacks: high-contrast pixel blades, leaves, orbs and rift cuts.
        for (const p of projs) {
          const x = Math.round(p.x), y = Math.round(p.y);
          const angle = Math.atan2(p.vy, p.vx);
          if (p.shape === 'tornado') {
            g.save(); g.translate(x, y); g.rotate(elapsed * 2.2);
            for (let ring = 0; ring < 4; ring++) {
              g.globalAlpha = .32 + ring * .1; g.strokeStyle = p.col || '#5eead4'; g.lineWidth = 8 - ring;
              g.beginPath(); g.ellipse(0, 0, 24 + ring * 8, 40 + ring * 7, ring * .2, elapsed * 3 + ring, elapsed * 3 + ring + Math.PI * 1.5); g.stroke();
            }
            g.globalAlpha = .9; g.fillStyle = '#e2fff7'; g.fillRect(-5, -22, 10, 44); g.restore();
          } else if (p.shape === 'bomb') {
            g.save(); g.translate(x, y); g.fillStyle = '#24161b'; g.fillRect(-12, -11, 24, 23); g.fillStyle = p.col; g.fillRect(-9, -9, 18, 18);
            g.fillStyle = '#ffd56c'; g.fillRect(-5, -8, 5, 6); g.fillRect(-2, -15, 5, 5); g.fillStyle = '#ffffff'; g.fillRect(-4, -5, 3, 3); g.restore();
          } else if (p.shape === 'rift' || p.shape === 'blade' || p.shape === 'arrow' || p.shape === 'spear' || p.shape === 'leaf' || p.shape === 'arc' || p.shape === 'orb') {
            g.save(); g.translate(x, y); g.rotate(angle);
            const len = p.shape === 'rift' ? 38 : (p.shape === 'spear' ? 30 : (p.shape === 'arc' ? 32 : 26));
            if (p.shape === 'rift') {
              g.fillStyle = '#153450'; g.fillRect(-len, -7, len * 2, 14);
              g.fillStyle = p.col; g.fillRect(-len + 5, -3, len * 2 - 10, 6);
              g.fillStyle = '#ffffff'; g.fillRect(-len + 10, -1, len * 2 - 20, 2);
              g.fillStyle = '#75dfff'; g.fillRect(-7, -15, 14, 2); g.fillRect(-3, 9, 9, 2);
            } else if (p.shape === 'leaf') {
              g.fillStyle = '#193522'; g.fillRect(-12, -9, 24, 18); g.fillStyle = p.col; g.fillRect(-9, -6, 18, 12);
              g.fillStyle = '#dfffaa'; g.fillRect(-2, -5, 4, 10); g.fillRect(-7, -1, 14, 2); g.fillStyle = '#ffffff'; g.fillRect(3, -4, 3, 3);
            } else if (p.shape === 'orb') {
              g.fillStyle = '#16233c'; g.beginPath(); g.arc(0, 0, Math.max(9, p.r), 0, Math.PI * 2); g.fill();
              g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, Math.max(6, p.r - 3), 0, Math.PI * 2); g.fill();
              g.strokeStyle = '#effaff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, Math.max(4, p.r - 6), -1.1, 1.4); g.stroke();
            } else {
              g.fillStyle = '#191728'; g.fillRect(-len, -6, len * 2, 12);
              g.fillStyle = p.col; g.fillRect(-len + 3, -3, len * 2 - 6, 6);
              g.fillStyle = '#f8fcff'; g.fillRect(-len + 8, -1, len * 2 - 16, 2);
              if (p.shape === 'spear' || p.shape === 'arrow') { g.fillStyle = '#f4c44e'; g.fillRect(-len - 5, -3, 5, 6); }
              if (p.shape === 'arc') { g.fillStyle = '#fff'; g.fillRect(-5, -8, 10, 3); g.fillRect(3, 4, 7, 3); }
            }
            g.restore();
          } else {
            g.fillStyle = '#110d1f'; g.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
            g.fillStyle = p.col; g.fillRect(x - p.r + 2, y - p.r + 2, p.r * 2 - 4, p.r * 2 - 4);
            g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 4, 4);
          }
        }

        // Pixel sparks
        for (const s of sparks) {
          g.fillStyle = s.col;
          g.fillRect(Math.round(s.x), Math.round(s.y), s.sz, s.sz);
        }

        // Bold outlined damage numbers & lowercase serif Elemental Reaction callouts (matches image-254!)
        g.textAlign = 'center';
        for (const f of floats) {
          const al = Math.max(0, 1 - f.t / f.life);
          g.globalAlpha = al;
          if (f.kind === 'react') {
            g.font = 'italic 900 18px Georgia, "Times New Roman", serif';
            g.lineWidth = 4; g.strokeStyle = '#140c24';
            g.strokeText(f.text, Math.round(f.x), Math.round(f.y));
            g.fillStyle = f.col;
            g.fillText(f.text, Math.round(f.x), Math.round(f.y));
          } else {
            g.font = '900 17px Georgia, "Times New Roman", serif';
            g.lineWidth = 3.5; g.strokeStyle = '#0e0a1a';
            g.strokeText(f.text, Math.round(f.x), Math.round(f.y));
            g.fillStyle = f.col;
            g.fillText(f.text, Math.round(f.x), Math.round(f.y));
          }
        }
        g.globalAlpha = 1;
        g.restore();
        if (player && regionWeather.length) {
          g.save(); g.globalAlpha = .78;
          for (const p of regionWeather) {
            const x = (p.seed * 43 + animT * (activeRegion.weatherType === 'star' ? 10 : 25) + p.phase * 80) % (W + 24) - 12;
            const y = (p.seed * 67 + animT * (activeRegion.weatherType === 'bubble' ? -14 : 18) + p.phase * 57) % (H + 24) - 12;
            const sz = activeRegion.weatherType === 'bubble' ? 3 : 2 + (p.seed % 3);
            g.fillStyle = activeRegion.weather;
            if (activeRegion.weatherType === 'bubble') { g.beginPath(); g.arc(x, y, sz, 0, Math.PI * 2); g.strokeStyle = activeRegion.weather; g.lineWidth = 1; g.stroke(); }
            else { g.fillRect(x, y, sz, activeRegion.weatherType === 'sakura' ? 2 : sz); if (activeRegion.weatherType === 'star') g.fillRect(x + 2, y - 2, 1, 5); }
          }
          g.restore();
        }
      }

      let accumulator = 0;
      const FIXED_STEP = 1 / 60;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const frameDt = Math.min(.2, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;
        accumulator = Math.min(.2, accumulator + frameDt);
        let steps = 0;
        while (accumulator >= FIXED_STEP && steps < 5) {
          if (screen === 'play') {
            update(FIXED_STEP); hudAcc += FIXED_STEP;
            if (hudAcc >= .08) { hudAcc = 0; syncHud(); }
          } else animT += FIXED_STEP;
          accumulator -= FIXED_STEP; steps++;
        }
        // Fixed 60 Hz simulation/render cap keeps crowded boss fights steady.
        if (steps > 0) draw();
      }

      // ── Inputs ──────────────────────────────────────────────────────────────
      q('pausebtn').onclick = () => { if (screen === 'play') renderPause(); else if (screen === 'pause') { screen = 'play'; ovEl.hidden = true; lastTs = performance.now(); } };
      q('setbtn').onclick = () => { if (screen === 'play') { prevScreen = 'play'; renderSettings(); } };
      q('lvbtn').onclick = () => { if (screen === 'play' && pendingLevels > 0) openDraft(); };
      viewport.querySelectorAll('[data-sk]').forEach((b) => {
        b.onclick = () => {
          if (screen !== 'play') return;
          const k = b.dataset.sk;
          if (k === 'na') castNormal();
          else if (k === 'ca') castCharged();
          else if (k === 'es') castSkill();
          else if (k === 'eb') castBurst();
        };
      });
      touchEl.querySelectorAll('[data-dir]').forEach((b) => {
        const d = b.dataset.dir;
        b.onpointerdown = (e) => { e.preventDefault(); tDir[d] = true; };
        b.onpointerup = b.onpointerleave = b.onpointercancel = () => { tDir[d] = false; };
      });

      const onKeyDown = (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (screen === 'draft') {
          if (k === '1' || k === '2' || k === '3') { e.preventDefault(); pickDraft(parseInt(k, 10) - 1); }
          return;
        }
        if (screen === 'play') {
          if (k === 'c') { e.preventDefault(); castCharged(); }
          else if (k === 'e') { e.preventDefault(); castSkill(); }
          else if (k === 'q' || k === ' ') { e.preventDefault(); castBurst(); }
          else if (k === 'p') { e.preventDefault(); renderPause(); }
          else if (k === 'tab' && pendingLevels > 0) { e.preventDefault(); openDraft(); }
        } else if (screen === 'pause' && k === 'p') {
          e.preventDefault(); screen = 'play'; ovEl.hidden = true; lastTs = performance.now();
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
      const onMove = (e) => { const r = cv.getBoundingClientRect(); mouseX = e.clientX - r.left; mouseY = e.clientY - r.top; };
      const onDown = (e) => { if (e.target === cv && screen === 'play') { mouseDown = true; castNormal(); } };
      const onUp = () => { mouseDown = false; };
      const onKeyword = (ev) => {
        if (ev && ev.detail && ev.detail.word === 'paimon' && player && screen === 'play') {
          gainEnergy(100);
          player.hp = player.maxHp;
          showTip('Emergency Food Blessing! Full HP & Burst!');
        }
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', resize);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('loxdpsy:keyword', onKeyword);
      cv.addEventListener('pointermove', onMove);
      cv.addEventListener('pointerdown', onDown);

      renderTitle();
      rafId = requestAnimationFrame(tick);

      return {
        setMode() { renderTitle(); },
        pause() { if (screen === 'play') renderPause(); },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          audio.stopBgm();
          cancelAnimationFrame(wishRaf); clearTimeout(wishTimer);
          clearTimeout(paimonTipTimer);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('loxdpsy:keyword', onKeyword);
          cv.removeEventListener('pointermove', onMove);
          cv.removeEventListener('pointerdown', onDown);
        }
      };
    }
  });
})();
