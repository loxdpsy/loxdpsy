/* ============================================================================
   js/mg-paimon.js — #genshin "Paimon Quest" 16-Bit Pixel-Art Roguelite
   PR #64: Full low-lag pixel-art sprite engine (pre-baked offscreen canvas
   stamps, imageSmoothingEnabled = false, integer pixel blits, zero per-frame
   radial gradient churn or DOM sprite thrashing).
   Features:
     - Halftone purple title screen + bouncing pixel slime parade
     - 8 playable pixel heroes (Xiangling, Fischl, Chongyun, Xingqiu, Traveler,
       Klee, Bennett, Lisa) in colorful elemental vertical roster columns
     - Distinct Normal / [C] Charged / [E] Elemental Skill / [Q] Elemental Burst
       for EVERY character (including Xiangling's spinning Pyronado!)
     - Full Elemental Reactions w/ outlined damage numbers & serif callouts
       (vaporize, melt, overload, frozen, superconduct, electro-charged, swirl)
     - 5 pixel elemental slimes + Hilichurl + Pyro Grenadier + Mitachurl +
       Large Anemo Slime King mini-boss + Abyss Herald boss
     - "Assemble Your Build" amber/navy horizontal upgrade rows w/ level pips
     - Persistent Settings drawer (Master/SFX/BGM volume sliders, Fullscreen,
       Auto-open level-up, Auto normal attack, Touch D-pad, Damage numbers, BGM)
     - Lightweight Web Audio 16-bit SFX & soft harp/flute loop
   100% original code & procedural pixel matrices. Zero emojis.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const WIKI = 'https://static.wikia.nocookie.net/gensin-impact/images/';
  const BACKDROP = [
    WIKI + 'a/a6/Windrise.png/revision/latest/scale-to-width-down/1200?cb=20220628025621',
    WIKI + '4/4b/Starfell_Lake.png/revision/latest/scale-to-width-down/1200?cb=20220626162335'
  ];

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
    anemo:   { label: 'ANEMO',   col: '#5eead4', hi: '#ccfbf1', dark: '#0f766e', bg: 'linear-gradient(180deg,#14b8a6,#115e59)' }
  };

  const HEROES = [
    {
      id: 'xiangling', name: 'Xiangling', elem: 'pyro', weapon: 'Polearm',
      hp: 130, spd: 218, atk: 24,
      hair: '#1f294d', hairHi: '#3d518c', skin: '#ffe0c4', outfit: '#f97316', trim: '#fde047', acc: '#dc2626', hat: 'buns',
      na: { name: 'Dough-Fu Thrust', cd: 0.34, desc: 'Fast 3-bolt spear flame jab' },
      ca: { name: 'Fire Drill Dash', cd: 3.4, desc: 'Lunge forward leaving embers' },
      es: { name: 'Guoba Attack', cd: 6.5, desc: 'Drop spicy bear turret (4 bursts)' },
      eb: { name: 'Pyronado', cost: 100, desc: 'Massive orbiting fire wheel (9s)' }
    },
    {
      id: 'fischl', name: 'Fischl', elem: 'electro', weapon: 'Bow',
      hp: 112, spd: 230, atk: 22,
      hair: '#f5d76e', hairHi: '#fff0a6', skin: '#ffe4cf', outfit: '#4c1d95', trim: '#e9d5ff', acc: '#111827', hat: 'patch',
      na: { name: 'Bolts of Downfall', cd: 0.28, desc: 'Rapid twin violet arrows' },
      ca: { name: 'Thundering Arrow', cd: 3.2, desc: 'Piercing lightning sniper bolt' },
      es: { name: 'Nightrider (Oz)', cd: 6.8, desc: 'Summon raven turret shooting bolts' },
      eb: { name: 'Midnight Raven', cost: 100, desc: 'High-speed bolt storm around you' }
    },
    {
      id: 'chongyun', name: 'Chongyun', elem: 'cryo', weapon: 'Claymore',
      hp: 145, spd: 204, atk: 29,
      hair: '#a5e8f8', hairHi: '#e2f9ff', skin: '#ffe5d0', outfit: '#f1f5f9', trim: '#38bdf8', acc: '#1e3a8a', hat: 'spike',
      na: { name: 'Demonbane Cleave', cd: 0.44, desc: 'Wide frosty claymore wave' },
      ca: { name: 'Frost Whirlwind', cd: 3.8, desc: '360-degree spinning ice slash' },
      es: { name: 'Layered Frost', cd: 7.0, desc: 'Icy AoE field chilling all foes' },
      eb: { name: 'Cloud-Parting Star', cost: 100, desc: 'Drop 5 giant spirit ice blades' }
    },
    {
      id: 'xingqiu', name: 'Xingqiu', elem: 'hydro', weapon: 'Sword',
      hp: 126, spd: 222, atk: 23,
      hair: '#1d4c7a', hairHi: '#3b82c4', skin: '#ffe2c9', outfit: '#1e40af', trim: '#f5d061', acc: '#93c5fd', hat: 'bob',
      na: { name: 'Guhua Style', cd: 0.32, desc: 'Crisp double hydro arc slash' },
      ca: { name: 'Rain Cutter Thrust', cd: 3.3, desc: 'Triple piercing water needles' },
      es: { name: 'Fatal Rainscreen', cd: 7.2, desc: '4 orbiting shield swords + heal' },
      eb: { name: 'Raincutter', cost: 100, desc: 'Fires homing hydro sword volleys (9s)' }
    },
    {
      id: 'traveler', name: 'Traveler', elem: 'anemo', weapon: 'Sword',
      hp: 136, spd: 228, atk: 24,
      hair: '#f2cb57', hairHi: '#fff0ad', skin: '#ffe2c6', outfit: '#2b2436', trim: '#5eead4', acc: '#f8fafc', hat: 'scarf',
      na: { name: 'Foreign Ironwind', cd: 0.34, desc: 'Crisp dual windblade wave' },
      ca: { name: 'Gale Cross-Slash', cd: 3.1, desc: 'Wide criss-cross swirl burst' },
      es: { name: 'Palm Vortex', cd: 5.8, desc: 'Pull enemies inward & swirl!' },
      eb: { name: 'Gust Surge', cost: 100, desc: 'Twin sweeping Anemo tornadoes' }
    },
    {
      id: 'klee', name: 'Klee', elem: 'pyro', weapon: 'Catalyst',
      hp: 110, spd: 220, atk: 28,
      hair: '#f5df98', hairHi: '#fff5ce', skin: '#ffe4cf', outfit: '#dc2626', trim: '#fef3c7', acc: '#991b1b', hat: 'beret',
      na: { name: 'Kaboom Spark', cd: 0.42, desc: 'Explosive bouncing clover bomb' },
      ca: { name: 'Pounding Surprise', cd: 3.6, desc: 'Giant crimson clover beam blast' },
      es: { name: 'Jumpy Dumpty', cd: 6.2, desc: 'Drops 4 proximity blast mines' },
      eb: { name: 'Sparks n Splash', cost: 100, desc: 'Orbiting lasers zap foes (8s)' }
    },
    {
      id: 'bennett', name: 'Bennett', elem: 'pyro', weapon: 'Sword',
      hp: 152, spd: 224, atk: 25,
      hair: '#e6dec8', hairHi: '#ffffff', skin: '#f8d3b2', outfit: '#27272a', trim: '#f59e0b', acc: '#60a5fa', hat: 'goggles',
      na: { name: 'Strike of Fortune', cd: 0.33, desc: 'Fiery forward sword lunge' },
      ca: { name: 'Passion Overload', cd: 3.4, desc: 'Heavy uppercut flame shockwave' },
      es: { name: 'Blazing Spark', cd: 5.2, desc: 'Fast AoE pyro burst + energy' },
      eb: { name: 'Fantastic Voyage', cost: 100, desc: 'Heal + ATK boost thumbs-up zone' }
    },
    {
      id: 'lisa', name: 'Lisa', elem: 'electro', weapon: 'Catalyst',
      hp: 114, spd: 212, atk: 26,
      hair: '#b0865c', hairHi: '#d4ae82', skin: '#ffe4d0', outfit: '#5b21b6', trim: '#f4c44e', acc: '#f8fafc', hat: 'witch',
      na: { name: 'Lightning Touch', cd: 0.36, desc: 'Homing electro spark orb' },
      ca: { name: 'Arc Overload', cd: 3.9, desc: 'Wide chain-zap fan wave' },
      es: { name: 'Violet Arc Nova', cd: 6.4, desc: 'Huge conductive shock ring' },
      eb: { name: 'Lightning Rose', cost: 100, desc: 'Summon pulsing rose turret (10s)' }
    }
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

  function bakeHero(h, frame) {
    const [c, g] = mkCanvas(16, 18);
    const bob = frame === 1 ? 1 : 0;
    const legL = frame === 1 ? 1 : 0;
    const legR = frame === 1 ? 0 : 1;
    // Shadow
    px(g, 4, 16, 8, 2, 'rgba(0,0,0,0.28)');
    // Legs / boots
    px(g, 5, 13 + legL, 2, 3, '#1e1b2e');
    px(g, 9, 13 + legR, 2, 3, '#1e1b2e');
    // Hair back
    px(g, 3, 3 + bob, 10, 6, '#14111f');
    px(g, 4, 4 + bob, 8, 6, h.hair);
    // Cape / outfit body
    px(g, 3, 9 + bob, 10, 5, '#14111f');
    px(g, 4, 9 + bob, 8, 4, h.outfit);
    px(g, 6, 9 + bob, 4, 4, h.trim);
    px(g, 5, 11 + bob, 6, 1, h.acc);
    // Arms
    px(g, 3, 10 + bob, 1, 3, h.skin);
    px(g, 12, 10 + bob, 1, 3, h.skin);
    // Head outline + face
    px(g, 4, 2 + bob, 8, 7, '#14111f');
    px(g, 5, 4 + bob, 6, 5, h.skin);
    // Cute pixel eyes
    px(g, 6, 6 + bob, 1, 2, '#16132b');
    px(g, 9, 6 + bob, 1, 2, h.hat === 'patch' ? '#090710' : '#16132b');
    if (h.hat === 'patch') px(g, 9, 5 + bob, 2, 1, '#111');
    // Hair bangs + highlight
    px(g, 4, 2 + bob, 8, 3, h.hair);
    px(g, 5, 2 + bob, 5, 1, h.hairHi);
    px(g, 4, 5 + bob, 1, 3, h.hair);
    px(g, 11, 5 + bob, 1, 3, h.hair);
    // Signature hat / accessory
    if (h.hat === 'buns') {
      px(g, 2, 1 + bob, 3, 3, h.hair);
      px(g, 11, 1 + bob, 3, 3, h.hair);
      px(g, 3, 2 + bob, 1, 1, '#fde047');
      px(g, 12, 2 + bob, 1, 1, '#fde047');
    } else if (h.hat === 'beret') {
      px(g, 3, 0 + bob, 10, 3, '#b91c1c');
      px(g, 5, 0 + bob, 6, 2, '#ef4444');
      px(g, 10, 1 + bob, 2, 1, '#fef3c7');
    } else if (h.hat === 'witch') {
      px(g, 1, 2 + bob, 14, 2, '#3b0764');
      px(g, 4, 0 + bob, 8, 2, '#5b21b6');
      px(g, 5, 2 + bob, 6, 1, '#f4c44e');
    } else if (h.hat === 'goggles') {
      px(g, 4, 2 + bob, 8, 1, '#44403c');
      px(g, 5, 2 + bob, 2, 1, '#60a5fa');
      px(g, 9, 2 + bob, 2, 1, '#60a5fa');
    } else if (h.hat === 'spike') {
      px(g, 6, 0 + bob, 2, 2, h.hair);
      px(g, 9, 1 + bob, 2, 1, h.hairHi);
    } else if (h.hat === 'scarf') {
      px(g, 4, 9 + bob, 8, 1, '#f8fafc');
      px(g, 11, 10 + bob, 2, 3, '#5eead4');
    }
    return c;
  }

  function bakePaimon(frame) {
    const [c, g] = mkCanvas(16, 16);
    const b = frame ? 1 : 0;
    // Golden floating halo crown
    px(g, 5, 0 + b, 6, 1, '#f59e0b');
    px(g, 4, 1 + b, 8, 1, '#fde047');
    // Starry cape
    px(g, 3, 8 + b, 10, 6, '#1e1b4b');
    px(g, 5, 10 + b, 1, 1, '#fde047');
    px(g, 10, 11 + b, 1, 1, '#93c5fd');
    // Hair
    px(g, 3, 2 + b, 10, 7, '#1e1b33');
    px(g, 4, 3 + b, 8, 5, '#f1f5f9');
    px(g, 5, 3 + b, 5, 1, '#ffffff');
    // Face
    px(g, 5, 5 + b, 6, 4, '#ffe4cf');
    px(g, 6, 6 + b, 1, 2, '#1e1b4b');
    px(g, 9, 6 + b, 1, 2, '#1e1b4b');
    // White & gold tunic
    px(g, 5, 9 + b, 6, 4, '#ffffff');
    px(g, 7, 9 + b, 2, 4, '#f4c44e');
    return c;
  }

  function bakeSlime(kind, frame) {
    const [c, g] = mkCanvas(16, 16);
    const sq = frame ? 1 : 0;
    const cols = {
      pyro:    { o: '#7c1d0a', m: '#f97316', h: '#fdba74', t: '#fde047' },
      hydro:   { o: '#0c366b', m: '#38bdf8', h: '#bae6fd', t: '#e0f2fe' },
      cryo:    { o: '#0b4a5e', m: '#67e8f9', h: '#ecfeff', t: '#cbd5e1' },
      electro: { o: '#3b0764', m: '#a855f7', h: '#e9d5ff', t: '#fde047' },
      anemo:   { o: '#064e3b', m: '#34d399', h: '#a7f3d0', t: '#ffffff' }
    }[kind];
    px(g, 3, 14, 10, 2, 'rgba(0,0,0,0.28)');
    // Outline dome
    px(g, 3 - sq, 7 + sq, 10 + sq * 2, 7 - sq, cols.o);
    px(g, 4, 5 + sq, 8, 9 - sq, cols.o);
    // Main jelly body
    px(g, 4 - sq, 8 + sq, 8 + sq * 2, 5 - sq, cols.m);
    px(g, 5, 6 + sq, 6, 7 - sq, cols.m);
    // Glossy highlight
    px(g, 5, 7 + sq, 2, 2, cols.h);
    // Angry cute eyes
    px(g, 5, 10, 2, 2, '#110d1b');
    px(g, 9, 10, 2, 2, '#110d1b');
    px(g, 5, 10, 1, 1, '#ffffff');
    px(g, 9, 10, 1, 1, '#ffffff');
    // Signature top antenna / cap (matches image-257!)
    if (kind === 'pyro') {
      px(g, 6, 2 + sq, 4, 3, '#ef4444');
      px(g, 7, 1 + sq, 2, 3, '#fde047');
    } else if (kind === 'hydro') {
      px(g, 7, 2 + sq, 2, 3, cols.m);
      px(g, 8, 1 + sq, 2, 2, cols.h);
      px(g, 10, 9, 2, 1, cols.h);
    } else if (kind === 'cryo') {
      px(g, 3, 5 + sq, 10, 2, '#e2f8ff');
      px(g, 5, 3 + sq, 2, 2, '#bae6fd');
      px(g, 9, 3 + sq, 2, 2, '#bae6fd');
      px(g, 7, 2 + sq, 2, 3, '#ffffff');
    } else if (kind === 'electro') {
      px(g, 7, 3 + sq, 2, 2, '#fde047');
      px(g, 8, 1 + sq, 2, 2, '#fde047');
      px(g, 6, 2 + sq, 1, 1, '#fff');
    } else if (kind === 'anemo') {
      px(g, 1, 6 + sq, 2, 3, '#ffffff');
      px(g, 13, 6 + sq, 2, 3, '#ffffff');
      px(g, 7, 3 + sq, 2, 2, '#a7f3d0');
    }
    return c;
  }

  function bakeHili(variant, frame) {
    const isBig = variant === 'mita' || variant === 'herald';
    const sz = isBig ? 22 : 16;
    const [c, g] = mkCanvas(sz, sz);
    const b = frame ? 1 : 0;
    if (variant === 'herald') {
      px(g, 4, 19, 14, 3, 'rgba(0,0,0,0.34)');
      px(g, 6, 6 + b, 10, 12, '#0f172a');
      px(g, 7, 7 + b, 8, 10, '#1d4ed8');
      px(g, 9, 7 + b, 4, 10, '#38bdf8');
      px(g, 7, 2 + b, 8, 5, '#0b1020');
      px(g, 9, 3 + b, 4, 2, '#7dd3fc');
      // Crown horns
      px(g, 5, 0 + b, 2, 4, '#cbd5e1');
      px(g, 15, 0 + b, 2, 4, '#cbd5e1');
      // Twin hydro blades
      px(g, 1, 8 + b, 5, 2, '#7dd3fc');
      px(g, 16, 8 + b, 5, 2, '#7dd3fc');
      return c;
    }
    if (variant === 'mita') {
      px(g, 4, 19, 14, 3, 'rgba(0,0,0,0.35)');
      px(g, 4, 5 + b, 14, 13, '#1f1612');
      px(g, 5, 6 + b, 12, 10, '#4a3529');
      // Fur mane
      px(g, 3, 4 + b, 16, 4, '#92400e');
      // Bone mask + horns
      px(g, 7, 3 + b, 8, 6, '#f5f0e1');
      px(g, 9, 5 + b, 1, 2, '#b91c1c');
      px(g, 12, 5 + b, 1, 2, '#b91c1c');
      px(g, 4, 1 + b, 3, 3, '#cbd5e1');
      px(g, 15, 1 + b, 3, 3, '#cbd5e1');
      // Heavy axe
      px(g, 18, 4 + b, 3, 12, '#78350f');
      px(g, 17, 3 + b, 4, 4, '#94a3b8');
      return c;
    }
    // Classic Hilichurl & Pyro Grenadier (matches image-256!)
    px(g, 4, 14, 8, 2, 'rgba(0,0,0,0.28)');
    px(g, 5, 11 + b, 2, 3, '#1f1918');
    px(g, 9, 12 - b, 2, 3, '#1f1918');
    px(g, 4, 7 + b, 8, 5, '#2b2220');
    px(g, 5, 8 + b, 6, 3, variant === 'bomb' ? '#b91c1c' : '#574238');
    // Fluffy ears & mane
    px(g, 3, 3 + b, 10, 5, '#e7e0d2');
    // Round iconic bone mask
    px(g, 5, 3 + b, 6, 5, '#fffaf0');
    px(g, 6, 5 + b, 1, 1, '#111');
    px(g, 9, 5 + b, 1, 1, '#111');
    px(g, 7, 3 + b, 2, 1, '#dc2626');
    if (variant === 'bomb') {
      // Holding sizzling Pyro slime bomb above head
      px(g, 11, 2 + b, 4, 4, '#f97316');
      px(g, 12, 1 + b, 2, 1, '#fde047');
    } else {
      // Wooden club
      px(g, 12, 6 + b, 2, 6, '#92400e');
    }
    return c;
  }

  function bakeIcon(kind) {
    const [c, g] = mkCanvas(12, 12);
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
    // Crisp tufted spring-green 16-bit meadow pattern (matches image-256!)
    const [c, g] = mkCanvas(128, 128);
    px(g, 0, 0, 128, 128, '#72c240');
    // Subtle checkerboard pasture patches
    px(g, 0, 0, 64, 64, '#76c743');
    px(g, 64, 64, 64, 64, '#76c743');
    const tufts = [[12,18],[44,10],[88,22],[112,48],[26,56],[62,40],[98,74],[18,98],[52,110],[82,102],[116,12],[36,80]];
    for (const [tx, ty] of tufts) {
      px(g, tx, ty + 2, 6, 2, '#5aa42d');
      px(g, tx - 2, ty, 2, 4, '#529927');
      px(g, tx + 2, ty - 2, 2, 4, '#8de052');
      px(g, tx + 6, ty, 2, 4, '#529927');
    }
    // Tiny wildflowers
    px(g, 30, 30, 3, 3, '#fff9db'); px(g, 31, 31, 1, 1, '#f59e0b');
    px(g, 96, 44, 3, 3, '#ffe4e6'); px(g, 97, 45, 1, 1, '#fb7185');
    px(g, 68, 92, 3, 3, '#e0f2fe'); px(g, 69, 93, 1, 1, '#38bdf8');
    return c;
  }

  const SPRITES = {
    heroes: {},
    paimon: [bakePaimon(0), bakePaimon(1)],
    slimes: {},
    hili: [bakeHili('norm', 0), bakeHili('norm', 1)],
    hiliF: null,
    bomb: [bakeHili('bomb', 0), bakeHili('bomb', 1)],
    bombF: null,
    mita: [bakeHili('mita', 0), bakeHili('mita', 1)],
    mitaF: null,
    herald: [bakeHili('herald', 0), bakeHili('herald', 1)],
    heraldF: null,
    icons: {},
    meadow: bakeMeadowTile()
  };
  HEROES.forEach((h) => { SPRITES.heroes[h.id] = [bakeHero(h, 0), bakeHero(h, 1)]; });
  ['pyro', 'hydro', 'cryo', 'electro', 'anemo'].forEach((k) => {
    const f0 = bakeSlime(k, 0), f1 = bakeSlime(k, 1);
    SPRITES.slimes[k] = [f0, f1, flashCopy(f0)];
  });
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
    if (pair.startsWith('anemo+')) return { name: 'swirl',          mult: 1.35, col: '#5eead4', aoe: 96, spread: pair.split('+')[1] };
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
      { id: 'quest', label: 'Paimon Quest', icon: WIKI + 'd/d4/Item_Primogem.png/revision/latest?cb=20201117071158' }
    ],
    mount(ctx) {
      const { viewport } = ctx;
      let settings = loadSettings();
      const audio = createAudio(() => settings);

      viewport.innerHTML = `
        <div class="mg-pq-root" data-p="root">
          <canvas class="mg-pq-canvas" data-p="cv"></canvas>
          <div class="mg-pq-hud" data-p="hud" hidden>
            <div class="mg-pq-xpbar"><i data-p="xp"></i></div>
            <div class="mg-pq-topbar">
              <div class="mg-pq-cluster">
                <div class="mg-pq-hpcard">
                  <canvas width="16" height="18" data-p="hico"></canvas>
                  <div class="mg-pq-hpmeta">
                    <div class="mg-pq-hpname"><span data-p="hname">XIANGLING</span><span data-p="hptxt">130/130</span></div>
                    <div class="mg-pq-hptrack" data-p="hptr"><i data-p="hpbar" style="width:100%"></i></div>
                  </div>
                </div>
                <div class="mg-pq-stat">LV <strong data-p="lv">1</strong></div>
                <div class="mg-pq-stat">WAVE <strong data-p="wave">1</strong></div>
                <div class="mg-pq-stat">SCORE <strong data-p="score">0</strong></div>
                <div class="mg-pq-stat">KO <strong data-p="ko">0</strong></div>
              </div>
              <div class="mg-pq-cluster">
                <button type="button" class="mg-pq-lvpill" data-p="lvbtn" hidden>LEVEL UP! [TAB]</button>
                <div class="mg-pq-stat">TIME <strong data-p="time">0:00</strong></div>
                <button type="button" class="mg-pq-pausebtn" data-p="setbtn">SETTINGS</button>
                <button type="button" class="mg-pq-pausebtn" data-p="pausebtn">PAUSE [P]</button>
              </div>
            </div>
            <div class="mg-pq-bossbar" data-p="boss" hidden>
              <div class="mg-pq-bossbar__head"><span data-p="bname">BOSS</span><span data-p="bhp">100%</span></div>
              <div class="mg-pq-bossbar__track"><i data-p="bfill" style="width:100%"></i></div>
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
      const meadowPat = g.createPattern(SPRITES.meadow, 'repeat');

      let W = 1280, H = 720, destroyed = false, rafId = 0, lastTs = performance.now();
      let screen = 'title'; // 'title' | 'roster' | 'play' | 'draft' | 'pause' | 'settings' | 'over'
      let prevScreen = 'title';
      let heroIdx = 0;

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
      let fences = [], shrine = { x: 260, y: -180, cd: 0 };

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
        fences = [];
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const dist = 420 + (i % 3) * 260;
          fences.push({ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, w: 96 });
        }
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
          ic.width = 12; ic.height = 12;
          const ig = ic.getContext('2d');
          ig.imageSmoothingEnabled = false;
          ig.drawImage(SPRITES.icons[b.icon], 0, 0);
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
        const m = Math.floor(elapsed / 60), s = Math.floor(elapsed % 60);
        q('time').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
        q('lvbtn').hidden = pendingLevels <= 0;
        if (pendingLevels > 0) q('lvbtn').textContent = `BUILD UP (${pendingLevels}) [TAB]`;

        const cdMult = Math.pow(0.86, builds.fav || 0);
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
          q('bname').textContent = boss.bossName;
          const bp = Math.max(0, (boss.hp / boss.maxHp) * 100);
          q('bhp').textContent = `${Math.ceil(bp)}%`;
          q('bfill').style.width = `${bp.toFixed(1)}%`;
        } else {
          bb.hidden = true;
        }
      }

      // ── Overlays: Title (image-258), Roster (image-253), Build (image-255), Settings (image-259)
      function renderTitle() {
        screen = 'title';
        hudEl.hidden = true;
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay';
        ovEl.style.padding = '0';
        const best = hub.getBest(BEST_KEY, 0);
        ovEl.innerHTML = `
          <div class="mg-pq-title-screen">
            <div class="mg-pq-title-hero">
              <canvas class="mg-pq-title-sil" width="16" height="18" data-t="sil"></canvas>
              <div class="mg-pq-logo-row">
                <canvas class="mg-pq-logo-paimon" width="16" height="16" data-t="pm"></canvas>
                <h1 class="mg-pq-logo-text">Paimon<br/>Quest</h1>
              </div>
              <div class="mg-pq-logo-sub">16-BIT PIXEL SURVIVOR &middot; BEST ${best.toLocaleString()}</div>
              <div class="mg-pq-slime-parade" data-t="slimes"></div>
            </div>
            <div class="mg-pq-menu">
              <button type="button" class="mg-pq-menu-btn is-primary" data-act="start"><i></i>Start</button>
              <button type="button" class="mg-pq-menu-btn" data-act="roster"><i></i>Roster (${hero().name})</button>
              <button type="button" class="mg-pq-menu-btn" data-act="settings"><i></i>Settings</button>
              <button type="button" class="mg-pq-menu-btn" data-act="quit"><i></i>Quit</button>
            </div>
            <div class="mg-pq-title-foot">
              <span>WASD / ARROWS MOVE &middot; [C] CHARGED &middot; [E] SKILL &middot; [Q] BURST</span>
              <span>Original fan-made pixel survivor inspired by Teyvat lore &middot; Zero external lag</span>
            </div>
          </div>
        `;
        const sil = ovEl.querySelector('[data-t="sil"]').getContext('2d');
        sil.imageSmoothingEnabled = false;
        sil.drawImage(SPRITES.heroes[hero().id][0], 0, 0);
        const pm = ovEl.querySelector('[data-t="pm"]').getContext('2d');
        pm.imageSmoothingEnabled = false;
        pm.drawImage(SPRITES.paimon[0], 0, 0);
        const parade = ovEl.querySelector('[data-t="slimes"]');
        ['cryo', 'electro', 'hydro', 'pyro', 'anemo'].forEach((k) => {
          const sc = document.createElement('canvas');
          sc.width = 16; sc.height = 16;
          const sg = sc.getContext('2d');
          sg.imageSmoothingEnabled = false;
          sg.drawImage(SPRITES.slimes[k][0], 0, 0);
          parade.appendChild(sc);
        });
        ovEl.querySelector('[data-act="start"]').onclick = () => { audio.sfx(660, 0.1, 'triangle', 0.12, 880); renderRoster(); };
        ovEl.querySelector('[data-act="roster"]').onclick = () => { audio.sfx(560, 0.08, 'triangle', 0.1); renderRoster(); };
        ovEl.querySelector('[data-act="settings"]').onclick = () => { audio.sfx(520, 0.08, 'triangle', 0.1); prevScreen = 'title'; renderSettings(); };
        ovEl.querySelector('[data-act="quit"]').onclick = () => { if (ctx.close) ctx.close(); else { const b = document.getElementById('mg-theater-back'); if (b) b.click(); } };
      }

      function renderRoster() {
        screen = 'roster';
        hudEl.hidden = true;
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay';
        ovEl.style.padding = '0';
        const cur = hero();
        ovEl.innerHTML = `
          <div class="mg-pq-roster-screen">
            <div class="mg-pq-roster-head">
              <h2>A Familiar Roster</h2>
              <button type="button" class="mg-pq-btn is-ghost" style="background:#1a163f;color:#fde89b" data-act="back">&larr; Title</button>
            </div>
            <div class="mg-pq-roster-cols" data-r="cols"></div>
            <div class="mg-pq-roster-foot">
              <div class="mg-pq-roster-kit">
                <div><strong>[LMB] ${cur.na.name}</strong>${cur.na.desc}</div>
                <div><strong>[C] ${cur.ca.name}</strong>${cur.ca.desc}</div>
                <div><strong>[E] ${cur.es.name}</strong>${cur.es.desc}</div>
                <div><strong>[Q] ${cur.eb.name}</strong>${cur.eb.desc}</div>
              </div>
              <button type="button" class="mg-pq-btn" style="padding:14px 26px;font-size:14px" data-act="go">PLAY AS ${cur.name.toUpperCase()} &rarr;</button>
            </div>
          </div>
        `;
        const cols = ovEl.querySelector('[data-r="cols"]');
        HEROES.forEach((h, i) => {
          const el = ELEM[h.elem];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mg-pq-hcol' + (i === heroIdx ? ' is-active' : '');
          btn.style.background = el.bg;
          if (i === heroIdx) {
            const tag = document.createElement('span');
            tag.className = 'mg-pq-hcol__you';
            tag.innerHTML = 'You &#9660;';
            btn.appendChild(tag);
          }
          const top = document.createElement('span');
          top.className = 'mg-pq-hcol__elem';
          top.textContent = el.label;
          const sp = document.createElement('canvas');
          sp.width = 16; sp.height = 18;
          const sg = sp.getContext('2d');
          sg.imageSmoothingEnabled = false;
          sg.drawImage(SPRITES.heroes[h.id][i === heroIdx ? 1 : 0], 0, 0);
          const nm = document.createElement('span');
          nm.className = 'mg-pq-hcol__name';
          nm.textContent = h.name;
          btn.append(top, sp, nm);
          btn.onclick = () => {
            heroIdx = i;
            audio.sfx(600 + i * 35, 0.07, 'triangle', 0.09);
            renderRoster();
          };
          cols.appendChild(btn);
        });
        ovEl.querySelector('[data-act="back"]').onclick = () => renderTitle();
        ovEl.querySelector('[data-act="go"]').onclick = () => startRun();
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
        ovEl.innerHTML = `<div class="mg-pq-draft-box"><h2 class="mg-pq-draft-title">Assemble Your Build</h2><div data-d="list" style="display:flex;flex-direction:column;gap:12px"></div></div>`;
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
          ic.width = 12; ic.height = 12;
          const ig = ic.getContext('2d');
          ig.imageSmoothingEnabled = false;
          ig.drawImage(SPRITES.icons[b.icon], 0, 0);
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
          hub.recordScore('paimon', 'balloons', finalScore, {
            meta: {
              submode: 'paimon_quest',
              hero: hero().id,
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
        player = {
          x: 0, y: 0, vx: 0, vy: 0, facing: 1, aimAng: 0,
          hp: h.hp, maxHp: h.hp, lv: 1, xp: 0, xpNeed: 24,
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
        shrine = { x: 280, y: -190, cd: 0 };
        initFences();

        // Draw HUD hero avatar once
        const hico = q('hico').getContext('2d');
        hico.imageSmoothingEnabled = false;
        hico.clearRect(0, 0, 16, 18);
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
        const lvScale = 1 + (player.lv - 1) * 0.08;
        const buff = player.atkBuffT > 0 ? 1.45 : 1;
        return h.atk * witch * lvScale * buff;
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
          score += e.boss ? 900 : (e.kind === 'mita' ? 140 : 35);
          gainEnergy(e.boss ? 35 : 5);
          addSparks(e.x, e.y, e.elem ? ELEM[e.elem].col : '#fde047', e.boss ? 16 : 6);
          gems.push({ x: e.x, y: e.y, val: e.xp, big: e.boss || e.kind === 'mita' });
          if (e.boss) {
            chests.push({ x: e.x + 18, y: e.y });
            showTip(`${e.bossName} defeated! Grab the treasure chest!`);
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

      function castNormal() {
        const h = hero();
        if (player.cdNa > 0) return;
        player.cdNa = h.na.cd;
        const a = aimAngle();
        player.aimAng = a;
        if (Math.cos(a) !== 0) player.facing = Math.cos(a) >= 0 ? 1 : -1;
        const atk = atkPower();
        const col = ELEM[h.elem].col;
        if (h.id === 'xiangling') {
          for (const off of [-0.14, 0, 0.14]) {
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a + off) * 440, vy: Math.sin(a + off) * 440, r: 9, dmg: atk * 0.68, elem: 'pyro', col, life: 0.42, pierce: 2, shape: 'spear' });
          }
        } else if (h.id === 'fischl') {
          for (const off of [-0.08, 0.08]) {
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a + off) * 560, vy: Math.sin(a + off) * 560, r: 7, dmg: atk * 0.72, elem: 'electro', col, life: 0.75, pierce: 1, shape: 'arrow' });
          }
        } else if (h.id === 'chongyun') {
          projs.push({ x: player.x + Math.cos(a) * 20, y: player.y + Math.sin(a) * 20, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 22, dmg: atk * 1.15, elem: 'cryo', col, life: 0.36, pierce: 4, shape: 'arc' });
        } else if (h.id === 'klee') {
          projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 11, dmg: atk * 1.1, elem: 'pyro', col: '#ef4444', life: 0.72, pierce: 0, explode: 66, shape: 'bomb' });
        } else if (h.id === 'lisa') {
          projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 10, dmg: atk * 0.95, elem: 'electro', col, life: 0.9, pierce: 0, homing: true, shape: 'orb' });
        } else {
          for (const off of [-0.12, 0.12]) {
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a + off) * 430, vy: Math.sin(a + off) * 430, r: 11, dmg: atk * 0.78, elem: h.elem, col, life: 0.48, pierce: 2, shape: 'arc' });
          }
        }
        audio.sfx(h.id === 'chongyun' ? 240 : 480, 0.05, 'square', 0.045, 310);
      }

      function castCharged() {
        const h = hero();
        if (player.cdCa > 0) return;
        const cdMult = Math.pow(0.86, builds.fav || 0);
        player.cdCa = h.ca.cd * cdMult;
        const a = aimAngle();
        const atk = atkPower();
        const col = ELEM[h.elem].col;
        gainEnergy(12);
        if (h.id === 'xiangling') {
          player.dashT = 0.24; player.dashVx = Math.cos(a) * 640; player.dashVy = Math.sin(a) * 640; player.invuln = 0.32;
          for (let i = 0; i < 6; i++) {
            zones.push({ x: player.x + Math.cos(a) * (i * 28), y: player.y + Math.sin(a) * (i * 28), r: 38, col: '#fb923c', elem: 'pyro', dmg: atk * 0.55, t: 0, life: 1.4, tick: 0.1 });
          }
        } else if (h.id === 'fischl') {
          projs.push({ x: player.x, y: player.y, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, r: 16, dmg: atk * 2.4, elem: 'electro', col: '#e9d5ff', life: 0.9, pierce: 8, shape: 'arrow' });
        } else if (h.id === 'chongyun') {
          zones.push({ x: player.x, y: player.y, r: 118, col: '#7dd3fc', t: 0, life: 0.35, ring: true });
          for (const e of enemies) {
            if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 126) {
              damageEnemy(e, atk * 2.1, 'cryo', (e.x - player.x) * 1.4, (e.y - player.y) * 1.4);
            }
          }
        } else if (h.id === 'xingqiu') {
          for (let i = -2; i <= 2; i++) {
            const ang = a + i * 0.11;
            projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 560, vy: Math.sin(ang) * 560, r: 10, dmg: atk * 1.05, elem: 'hydro', col, life: 0.72, pierce: 3, shape: 'spear' });
          }
        } else if (h.id === 'klee') {
          const tx = player.x + Math.cos(a) * 120, ty = player.y + Math.sin(a) * 120;
          zones.push({ x: tx, y: ty, r: 112, col: '#ef4444', t: 0, life: 0.42, ring: true });
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - tx, e.y - ty) < 118) damageEnemy(e, atk * 2.6, 'pyro', (e.x - tx), (e.y - ty));
          shakeT = 0.18;
        } else if (h.id === 'bennett') {
          zones.push({ x: player.x + Math.cos(a) * 55, y: player.y + Math.sin(a) * 55, r: 105, col: '#f59e0b', t: 0, life: 0.38, ring: true });
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 130) damageEnemy(e, atk * 2.25, 'pyro', (e.x - player.x) * 1.8, (e.y - player.y) * 1.8);
        } else {
          for (let i = -3; i <= 3; i++) {
            const ang = a + i * 0.18;
            projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440, r: 12, dmg: atk * 0.95, elem: h.elem, col, life: 0.56, pierce: 3, shape: 'arc' });
          }
        }
        audio.sfx(340, 0.14, 'sawtooth', 0.09, 640);
      }

      function castSkill() {
        const h = hero();
        if (player.cdEs > 0) return;
        const cdMult = Math.pow(0.86, builds.fav || 0);
        player.cdEs = h.es.cd * cdMult;
        const atk = atkPower();
        gainEnergy(22);
        if (h.id === 'xiangling') {
          turrets.push({ kind: 'guoba', x: player.x + player.facing * 42, y: player.y, elem: 'pyro', col: '#f97316', dmg: atk * 1.45, life: 6.2, tick: 0.2, rate: 1.15 });
        } else if (h.id === 'fischl') {
          turrets.push({ kind: 'oz', x: player.x + player.facing * 46, y: player.y - 24, elem: 'electro', col: '#c084fc', dmg: atk * 1.15, life: 8.5, tick: 0.1, rate: 0.55 });
        } else if (h.id === 'chongyun') {
          zones.push({ x: player.x, y: player.y, r: 150, col: '#7dd3fc', elem: 'cryo', dmg: atk * 0.85, t: 0, life: 6.5, tick: 0.15, slow: true });
        } else if (h.id === 'xingqiu') {
          player.rainShield = 4;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.12);
          zones.push({ x: player.x, y: player.y, r: 110, col: '#3b82f6', t: 0, life: 0.35, ring: true });
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 118) damageEnemy(e, atk * 1.6, 'hydro');
        } else if (h.id === 'traveler') {
          zones.push({ x: player.x, y: player.y, r: 175, col: '#5eead4', t: 0, life: 0.45, ring: true });
          for (const e of enemies) {
            if (e.dead) continue;
            const d = Math.hypot(e.x - player.x, e.y - player.y);
            if (d < 210) {
              if (!e.boss) { e.x += (player.x - e.x) * 0.42; e.y += (player.y - e.y) * 0.42; }
              damageEnemy(e, atk * 1.8, 'anemo');
            }
          }
        } else if (h.id === 'klee') {
          for (let i = 0; i < 4; i++) {
            const ang = (i / 4) * Math.PI * 2 + elapsed;
            projs.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 190, vy: Math.sin(ang) * 190, r: 13, dmg: atk * 1.9, elem: 'pyro', col: '#ef4444', life: 3.4, pierce: 0, explode: 88, friction: 0.92, shape: 'bomb' });
          }
        } else if (h.id === 'bennett') {
          gainEnergy(18);
          zones.push({ x: player.x, y: player.y, r: 132, col: '#fb923c', t: 0, life: 0.38, ring: true });
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 138) damageEnemy(e, atk * 2.0, 'pyro', (e.x - player.x) * 1.5, (e.y - player.y) * 1.5);
        } else {
          zones.push({ x: player.x, y: player.y, r: 168, col: '#c084fc', t: 0, life: 0.42, ring: true });
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 175) damageEnemy(e, atk * 2.1, 'electro');
        }
        audio.sfx(520, 0.16, 'triangle', 0.11, 880);
        addFloat(player.x, player.y - 36, h.es.name, ELEM[h.elem].hi, 'react');
      }

      function castBurst() {
        const h = hero();
        if (player.energy < h.eb.cost) return;
        player.energy = 0;
        const atk = atkPower();
        shakeT = 0.25;
        addFloat(player.x, player.y - 48, h.eb.name.toUpperCase() + '!', '#fde047', 'react');
        audio.sfx(220, 0.28, 'triangle', 0.15, 880);
        if (h.id === 'xiangling') {
          player.pyronadoT = 9.0;
        } else if (h.id === 'fischl') {
          player.ravenT = 5.5; player.invuln = 1.2;
        } else if (h.id === 'chongyun') {
          for (let i = 0; i < 5; i++) {
            const ang = (i / 5) * Math.PI * 2;
            const bx = player.x + Math.cos(ang) * 95, by = player.y + Math.sin(ang) * 95;
            zones.push({ x: bx, y: by, r: 86, col: '#7dd3fc', t: 0, life: 0.5, ring: true });
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - bx, e.y - by) < 92) damageEnemy(e, atk * 3.1, 'cryo');
          }
        } else if (h.id === 'xingqiu') {
          player.rainT = 9.5;
        } else if (h.id === 'traveler') {
          const a = aimAngle();
          for (const s of [-0.35, 0.35]) {
            projs.push({ x: player.x, y: player.y, vx: Math.cos(a + s) * 195, vy: Math.sin(a + s) * 195, r: 44, dmg: atk * 1.4, elem: 'anemo', col: '#5eead4', life: 3.4, pierce: 99, hitCd: true, shape: 'tornado' });
          }
        } else if (h.id === 'klee') {
          player.sparksT = 8.5;
        } else if (h.id === 'bennett') {
          player.atkBuffT = 9.5;
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.45);
          zones.push({ x: player.x, y: player.y, r: 175, col: '#f59e0b', elem: 'pyro', dmg: atk * 0.95, t: 0, life: 9.0, tick: 0.5, heal: true });
        } else {
          turrets.push({ kind: 'rose', x: player.x, y: player.y, elem: 'electro', col: '#c084fc', dmg: atk * 1.35, life: 10.0, tick: 0.15, rate: 0.5 });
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

        if (forceBoss === 'slimeKing') {
          enemies.push({ x, y, r: 34, hp: 780 * sc, maxHp: 780 * sc, spd: 86, dmg: 18, kind: 'slime', elem: 'anemo', aura: 'anemo', auraT: 99, xp: 65, flashT: 0, freezeT: 0, boss: true, bossName: 'LARGE ANEMO SLIME KING' });
          showTip('Whoa! Large Anemo Slime King appeared!');
          return;
        }
        if (forceBoss === 'herald') {
          enemies.push({ x, y, r: 34, hp: 1350 * sc, maxHp: 1350 * sc, spd: 104, dmg: 22, kind: 'herald', elem: 'hydro', aura: 'hydro', auraT: 99, xp: 100, flashT: 0, freezeT: 0, boss: true, bossName: 'ABYSS HERALD · WICKED TORRENTS' });
          showTip('Abyss Herald ahead! Use Cryo & Electro!');
          return;
        }

        const roll = Math.random();
        const slimeElems = ['pyro', 'hydro', 'cryo', 'electro', 'anemo'];
        if (roll < 0.56) {
          const el = slimeElems[Math.floor(Math.random() * slimeElems.length)];
          enemies.push({ x, y, r: 16, hp: 36 * sc, maxHp: 36 * sc, spd: 74 + Math.random() * 24, dmg: 9, kind: 'slime', elem: el, aura: Math.random() < 0.45 ? el : null, auraT: 6, xp: 7, flashT: 0, freezeT: 0 });
        } else if (roll < 0.80) {
          enemies.push({ x, y, r: 17, hp: 52 * sc, maxHp: 52 * sc, spd: 86 + Math.random() * 20, dmg: 12, kind: 'hili', elem: null, aura: null, auraT: 0, xp: 10, flashT: 0, freezeT: 0 });
        } else if (roll < 0.93 && wave >= 2) {
          enemies.push({ x, y, r: 17, hp: 48 * sc, maxHp: 48 * sc, spd: 72, dmg: 12, kind: 'bomb', elem: 'pyro', aura: 'pyro', auraT: 6, xp: 13, flashT: 0, freezeT: 0, throwCd: 2.2 });
        } else if (wave >= 2) {
          enemies.push({ x, y, r: 24, hp: 148 * sc, maxHp: 148 * sc, spd: 64, dmg: 18, kind: 'mita', elem: null, aura: null, auraT: 0, xp: 24, flashT: 0, freezeT: 0 });
        } else {
          const el = slimeElems[Math.floor(Math.random() * 4)];
          enemies.push({ x, y, r: 16, hp: 36 * sc, maxHp: 36 * sc, spd: 78, dmg: 9, kind: 'slime', elem: el, aura: el, auraT: 5, xp: 7, flashT: 0, freezeT: 0 });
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
          if (wave === 3) spawnEnemy('slimeKing');
          else if (wave >= 5 && wave % 3 === 2) spawnEnemy('herald');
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

        const spdMult = (1 + (builds.magnet || 0) * 0.09) * (player.ravenT > 0 ? 1.38 : 1);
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
        g.translate(-(camX & 127), -(camY & 127));
        g.fillStyle = meadowPat;
        g.fillRect(0, 0, W + 256, H + 256);
        g.restore();

        if (!player) return;
        const fr = (animT * 5) & 1;

        // Arena wooden border fence posts
        g.save();
        g.translate(-camX, -camY);

        // Decorative meadow fences (matches image-256!)
        for (const f of fences) {
          if (Math.abs(f.x - player.x) > W * 0.65 || Math.abs(f.y - player.y) > H * 0.65) continue;
          g.fillStyle = 'rgba(0,0,0,0.2)';
          g.fillRect(f.x - 48, f.y + 12, f.w, 6);
          g.fillStyle = '#7c4a1d';
          g.fillRect(f.x - 48, f.y - 2, f.w, 5);
          g.fillRect(f.x - 48, f.y + 6, f.w, 4);
          g.fillStyle = '#9a5f26';
          for (let px0 = -48; px0 <= 44; px0 += 23) g.fillRect(f.x + px0, f.y - 10, 6, 24);
        }

        // Waypoint Shrine
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(shrine.x - 16, shrine.y + 10, 32, 8);
        g.fillStyle = '#cbd5e1';
        g.fillRect(shrine.x - 8, shrine.y - 22, 16, 34);
        g.fillStyle = shrine.cd <= 0 ? '#5eead4' : '#64748b';
        g.fillRect(shrine.x - 4, shrine.y - 18, 8, 12);

        // Ground zones & AoE rings
        for (const z of zones) {
          const al = Math.max(0.08, 1 - z.t / z.life);
          g.globalAlpha = z.ring ? al * 0.65 : 0.24;
          g.fillStyle = z.col;
          g.beginPath(); g.arc(z.x, z.y, z.ring ? z.r * (0.45 + 0.55 * (z.t / z.life)) : z.r, 0, Math.PI * 2); g.fill();
          g.globalAlpha = z.ring ? al : 0.7;
          g.strokeStyle = z.col; g.lineWidth = 3;
          g.stroke();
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
          const sz = e.boss ? 84 : (e.kind === 'mita' ? 62 : 44);
          if (e.kind === 'slime') img = e.flashT > 0 ? SPRITES.slimes[e.elem][2] : SPRITES.slimes[e.elem][fr];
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
            g.fillStyle = '#0e0a20'; g.fillRect(ex - 5, ey + sz * 0.42 - 1, 10, 10);
            g.fillStyle = ELEM[e.aura].col; g.fillRect(ex - 4, ey + sz * 0.42, 8, 8);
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

        // Orbiting passive Wheel of Misfortune + Rainscreen swords + Xiangling Pyronado (matches image-256!)
        if (builds.wheel) {
          const cnt = 1 + builds.wheel;
          for (let i = 0; i < cnt; i++) {
            const a = elapsed * 3.4 + (i / cnt) * Math.PI * 2;
            const ox = Math.round(player.x + Math.cos(a) * 72), oy = Math.round(player.y + Math.sin(a) * 72);
            g.fillStyle = '#140d22'; g.fillRect(ox - 10, oy - 10, 20, 20);
            g.fillStyle = '#fde047'; g.fillRect(ox - 8, oy - 8, 16, 16);
            g.fillStyle = ELEM[hero().elem].col; g.fillRect(ox - 4, oy - 4, 8, 8);
          }
        }
        if (player.rainShield > 0) {
          for (let i = 0; i < player.rainShield; i++) {
            const a = -elapsed * 4.2 + (i / player.rainShield) * Math.PI * 2;
            const ox = Math.round(player.x + Math.cos(a) * 34), oy = Math.round(player.y + Math.sin(a) * 34);
            g.fillStyle = '#60a5fa'; g.fillRect(ox - 3, oy - 9, 6, 18);
          }
        }
        if (player.pyronadoT > 0) {
          const pAng = elapsed * 5.6;
          for (let k = 0; k < 2; k++) {
            const ox = Math.round(player.x + Math.cos(pAng + k * Math.PI) * 96);
            const oy = Math.round(player.y + Math.sin(pAng + k * Math.PI) * 96);
            // Layered pixel tornado like image-256!
            g.fillStyle = '#b91c1c'; g.fillRect(ox - 24, oy - 14, 48, 28);
            g.fillStyle = '#f97316'; g.fillRect(ox - 20, oy - 22, 40, 36);
            g.fillStyle = '#fde047'; g.fillRect(ox - 12, oy - 26, 24, 30);
            g.fillStyle = '#fffbeb'; g.fillRect(ox - 6, oy - 16, 12, 16);
          }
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
        g.drawImage(SPRITES.paimon[fr], pmx - 16, pmy - 16, 32, 32);

        // Projectiles
        for (const p of projs) {
          const x = Math.round(p.x), y = Math.round(p.y);
          if (p.shape === 'tornado') {
            g.fillStyle = 'rgba(94,234,212,0.55)'; g.fillRect(x - 32, y - 34, 64, 68);
            g.fillStyle = '#ccfbf1'; g.fillRect(x - 16, y - 28, 32, 56);
          } else if (p.shape === 'bomb') {
            g.fillStyle = '#180c0c'; g.fillRect(x - 10, y - 10, 20, 20);
            g.fillStyle = p.col; g.fillRect(x - 8, y - 8, 16, 16);
            g.fillStyle = '#fde047'; g.fillRect(x - 2, y - 12, 4, 4);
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
            g.font = '900 15px "Courier New", monospace';
            g.lineWidth = 3.5; g.strokeStyle = '#0e0a1a';
            g.strokeText(f.text, Math.round(f.x), Math.round(f.y));
            g.fillStyle = f.col;
            g.fillText(f.text, Math.round(f.x), Math.round(f.y));
          }
        }
        g.globalAlpha = 1;
        g.restore();
      }

      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        if (screen === 'play') {
          update(dt);
          hudAcc += dt;
          if (hudAcc >= 0.08) { hudAcc = 0; syncHud(); }
        } else {
          animT += dt;
        }
        draw();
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
