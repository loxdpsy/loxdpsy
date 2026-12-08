/* ============================================================================
   js/mg-paimon.js — #genshin "Paimon Quest" pixel-art survivor & Wish game
   Features:
     - Pre-baked original pixel sprites and fixed-step 60 Hz combat simulation
     - Ten sequential regions, finite boss-gated waves, domain trials, and Archon rewards
     - Persistent four-hero party, switchable combat, upgrades, and exploration
     - Character and weapon event banners, pity, featured paths, and reveal FX
     - Persistent Armory: equip/refine weapons; inventory, drops, and save import
     - Lightweight Web Audio chiptune SFX and background music
   Genshin-inspired UI uses original layouts and CSS, with graceful art fallbacks.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  // All character, weapon and environment art is baked locally from original canvas pixels.
  // The game deliberately makes no raster-art or third-party CDN requests.
  const STARTER_IDS = ['traveler', 'amber', 'kaeya', 'lisa', 'barbara', 'xiangling', 'noelle'];
  const STANDARD_IDS = ['diluc', 'jean', 'mona', 'keqing', 'qiqi', 'tighnari', 'dehya', 'mizuki', 'kazuha', 'yoimiya', 'furina', 'mualani', 'xilonen', 'tartaglia', 'arlecchino'];

  // Weapon and drop data drives the Armory, wish results, boss rewards, and combat.
  // Original canvas silhouettes remain crisp at every game scale.
  const WEAPONS = [
    { id: 'azurelight', name: 'Azurelight', type: 'Sword', star: 5, atkBonus: .28, stat: 'CRIT DMG', effect: 'Riftglass · Cryo strikes and critical hits cut deeper.' },
    { id: 'mistsplitter', name: 'Mistsplitter Reforged', type: 'Sword', star: 5, atkBonus: .25, stat: 'CRIT DMG', effect: 'Mistsplitter · elemental ATK and critical force are amplified.' },
    { id: 'jade-cutter', name: 'Primordial Jade Cutter', type: 'Sword', star: 5, atkBonus: .24, stat: 'CRIT Rate', effect: 'Protector’s Virtue · increased critical rate and ATK.' },
    { id: 'skyward-blade', name: 'Skyward Blade', type: 'Sword', star: 5, atkBonus: .22, stat: 'Energy Recharge', effect: 'Sky-Piercing Fang · quicker elemental bursts.' },
    { id: 'calamity-queller', name: 'Calamity Queller', type: 'Polearm', star: 5, atkBonus: .27, stat: 'ATK', effect: 'Extinguishing Precept · a fast, clean polearm.' },
    { id: 'wolfs-gravestone', name: "Wolf’s Gravestone", type: 'Claymore', star: 5, atkBonus: .27, stat: 'ATK', effect: 'Wolfish Tracker · heavy hits gain extra force.' },
    { id: 'favonius-sword', name: 'Favonius Sword', type: 'Sword', star: 4, atkBonus: .16, stat: 'Energy Recharge', effect: 'Windfall · energy gathers faster.' },
    { id: 'sacrificial-sword', name: 'Sacrificial Sword', type: 'Sword', star: 4, atkBonus: .17, stat: 'Energy Recharge', effect: 'Composed · skill cooldowns recover sooner.' },
    { id: 'the-flute', name: 'The Flute', type: 'Sword', star: 4, atkBonus: .18, stat: 'ATK', effect: 'Chord · a resonant ATK bonus carries every attack.' },
    { id: 'favonius-warbow', name: 'Favonius Warbow', type: 'Bow', star: 4, atkBonus: .16, stat: 'Energy Recharge', effect: 'Windfall · energy gathers faster.' },
    { id: 'favonius-greatsword', name: 'Favonius Greatsword', type: 'Claymore', star: 4, atkBonus: .16, stat: 'Energy Recharge', effect: 'Windfall · energy gathers faster.' },
    { id: 'favonius-lance', name: 'Favonius Lance', type: 'Polearm', star: 4, atkBonus: .16, stat: 'Energy Recharge', effect: 'Windfall · energy gathers faster.' },
    { id: 'favonius-codex', name: 'Favonius Codex', type: 'Catalyst', star: 4, atkBonus: .16, stat: 'Energy Recharge', effect: 'Windfall · energy gathers faster.' },
    { id: 'cool-steel', name: 'Cool Steel', type: 'Sword', star: 3, atkBonus: .09, stat: 'ATK', effect: 'A dependable starter blade with a modest ATK bonus.' },
    { id: 'harbinger-dawn', name: 'Harbinger of Dawn', type: 'Sword', star: 3, atkBonus: .10, stat: 'CRIT DMG', effect: 'Vigorous · a bright, balanced one-handed sword.' },
    { id: 'silver-sword', name: 'Silver Sword', type: 'Sword', star: 3, atkBonus: .08, stat: 'ATK', effect: 'A simple sword for a new Traveler.' },
    { id: 'skyrider-sword', name: 'Skyrider Sword', type: 'Sword', star: 3, atkBonus: .09, stat: 'Energy Recharge', effect: 'Determination · builds energy as you fight.' },
    { id: 'slingshot', name: 'Slingshot', type: 'Bow', star: 3, atkBonus: .08, stat: 'CRIT Rate', effect: 'Slingshot · quick shots find their mark.' },
    { id: 'thrilling-tales', name: 'Thrilling Tales of Dragon Slayers', type: 'Catalyst', star: 3, atkBonus: .08, stat: 'HP', effect: 'Legacy · a simple catalyst with a bold cover.' },
    { id: 'white-iron-greatsword', name: 'White Iron Greatsword', type: 'Claymore', star: 3, atkBonus: .09, stat: 'DEF', effect: 'Cull the Weak · a sturdy early-game greatsword.' },
    { id: 'black-tassel', name: 'Black Tassel', type: 'Polearm', star: 3, atkBonus: .08, stat: 'HP', effect: 'Bane of the Soft · a light, quick spear.' },
    { id: 'windborne-lyre', name: 'Windborne Lyre', type: 'Bow', star: 5, atkBonus: .25, stat: 'Energy Recharge', effect: 'A locally forged sky-lyre; its clear note carries each Anemo volley.' },
    { id: 'vortex-ward', name: 'Vortex Ward', type: 'Polearm', star: 5, atkBonus: .27, stat: 'ATK', effect: 'A gold-inlaid stone spear earned beneath the harbor cliffs.' },
    { id: 'thunder-severer', name: 'Thunder Severer', type: 'Polearm', star: 5, atkBonus: .28, stat: 'Energy Recharge', effect: 'A storm-forged polearm that gathers energy with each strike.' },
    { id: 'dreams-of-the-canopy', name: 'Canopy of a Thousand Dreams', type: 'Catalyst', star: 5, atkBonus: .24, stat: 'Elemental Mastery', effect: 'A verdant catalyst grown from a luminous forest seed.' },
    { id: 'stillwater-lily', name: 'Stillwater Lily', type: 'Sword', star: 5, atkBonus: .26, stat: 'CRIT DMG', effect: 'A bright, flowing blade shaped for precise Hydro cuts.' },
    { id: 'sunfire-greatsword', name: 'Sunfire Greatsword', type: 'Claymore', star: 5, atkBonus: .29, stat: 'ATK', effect: 'A basalt edge tempered in a volcanic heart.' },
    { id: 'frostgale-codex', name: 'Frostgale Codex', type: 'Catalyst', star: 5, atkBonus: .25, stat: 'CRIT Rate', effect: 'A pale-blue codex sealed in glacial crystal.' },
    { id: 'firmament-shard', name: 'Firmament Shard', type: 'Sword', star: 5, atkBonus: .27, stat: 'CRIT DMG', effect: 'A star-bright blade recovered from a quiet sky-temple.' },
    { id: 'ruinforged-edge', name: 'Ruinforged Edge', type: 'Claymore', star: 5, atkBonus: .28, stat: 'ATK', effect: 'A dark iron greatsword bearing the marks of an ancient forge.' },
    { id: 'voidstar-relic', name: 'Voidstar Relic', type: 'Sword', star: 5, atkBonus: .29, stat: 'CRIT Rate', effect: 'A rift-lit sword with a cold, violet glimmer.' }
  ];
  const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));
  const WEAPON_FEATURED_IDS = ['azurelight', 'calamity-queller'];
  const MATERIALS = [
    { id: 'slime-condensate', name: 'Slime Condensate', kind: 'Enemy drop', icon: 'SL', color: '#7dd3fc' },
    { id: 'damaged-mask', name: 'Damaged Mask', kind: 'Enemy drop', icon: 'DM', color: '#e8d1a0' },
    { id: 'ominous-mask', name: 'Ominous Mask', kind: 'Enemy drop', icon: 'OM', color: '#c4b5fd' },
    { id: 'firm-arrowhead', name: 'Firm Arrowhead', kind: 'Enemy drop', icon: 'FA', color: '#fda4af' },
    { id: 'adventurer-wit', name: 'Adventurer’s Wit', kind: 'Character enhancement', icon: 'XP', color: '#a5f3fc' },
    { id: 'enhancement-ore', name: 'Mystic Enhancement Ore', kind: 'Weapon enhancement', icon: 'OR', color: '#8ad6ff' },
    { id: 'regional-sigil', name: 'Regional Sigil', kind: 'Exploration reward', icon: 'RS', color: '#fff0ad' },
    { id: 'boss-mondstadt', name: 'Northwind Scale', kind: 'Boss material', icon: 'NS', color: '#a5f3fc' },
    { id: 'boss-liyue', name: 'Geo Dragon Relic', kind: 'Boss material', icon: 'GR', color: '#fcd34d' },
    { id: 'boss-inazuma', name: 'Storm Bead', kind: 'Boss material', icon: 'SB', color: '#c4b5fd' },
    { id: 'boss-sumeru', name: 'Verdant Core', kind: 'Boss material', icon: 'VC', color: '#a3e635' },
    { id: 'boss-fontaine', name: 'Primordial Heart', kind: 'Boss material', icon: 'PH', color: '#67e8f9' },
    { id: 'boss-natlan', name: 'Emberstone Heart', kind: 'Boss material', icon: 'EH', color: '#fb923c' },
    { id: 'boss-snezhnaya', name: 'Frostbound Sigil', kind: 'Boss material', icon: 'FS', color: '#dbeafe' },
    { id: 'boss-celestia', name: 'Empyrean Prism', kind: 'Boss material', icon: 'EP', color: '#f4dcff' },
    { id: 'boss-khaenriah', name: 'Abyssal Gearheart', kind: 'Boss material', icon: 'AG', color: '#e8c77e' },
    { id: 'boss-abyss', name: 'Void Core', kind: 'Boss material', icon: 'VC', color: '#d8b4fe' },
    { id: 'abyssal-seal', name: 'Abyssal Seal', kind: 'Herald drop', icon: 'AS', color: '#a78bfa' },
    { id: 'stardust', name: 'Masterless Stardust', kind: 'Wish reward', icon: 'SD', color: '#b7ccff' }
  ];
  const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));
  const BOSS_MATERIAL_BY_REGION = {
    mondstadt: 'boss-mondstadt', liyue: 'boss-liyue', inazuma: 'boss-inazuma',
    sumeru: 'boss-sumeru', fontaine: 'boss-fontaine', natlan: 'boss-natlan',
    snezhnaya: 'boss-snezhnaya', celestia: 'boss-celestia', khaenriah: 'boss-khaenriah', abyss: 'boss-abyss'
  };
  const ENEMY_MATERIAL_BY_KIND = { slime: 'slime-condensate', hili: 'damaged-mask', bomb: 'firm-arrowhead', mita: 'ominous-mask', herald: 'abyssal-seal' };

  const REGIONS = [
    { id: 'mondstadt', name: 'Mondstadt', nation: 'Mondstadt', sub: 'Windrise Meadow', tag: 'WIND & WILDFLOWERS', mult: 1.0, element: 'anemo', boss: 'Stormterror’s Echo', bossShape: 'dragon', base: '#76c743', light: '#9be65a', dark: '#4e9d34', path: '#d2a56c', edge: '#795333', prop: '#9a5f26', weather: '#fff4bf', weatherType: 'petal', maxWaves: 4, maxLevel: 8, rewardHero: 'venti', rewardWeapon: 'windborne-lyre' },
    { id: 'liyue', name: 'Liyue', nation: 'Liyue', sub: 'Guili Plains', tag: 'MOUNTAIN STONE & AUTUMN', mult: 1.15, element: 'geo', boss: 'Primo Geovishap', bossShape: 'geovishap', base: '#a6b849', light: '#d0cf70', dark: '#667d3b', path: '#d8a36d', edge: '#744d34', prop: '#93714a', weather: '#ffd48b', weatherType: 'leaf', maxWaves: 5, maxLevel: 10, rewardHero: 'zhongli', rewardWeapon: 'vortex-ward' },
    { id: 'inazuma', name: 'Inazuma', nation: 'Inazuma', sub: 'Narukami Shrine', tag: 'SAKURA & STORM', mult: 1.3, element: 'electro', boss: 'Thunder Manifestation', bossShape: 'thunder', base: '#7775b5', light: '#b28ad0', dark: '#3f467e', path: '#c78fa3', edge: '#513d6e', prop: '#7d5389', weather: '#ffcfec', weatherType: 'sakura', maxWaves: 5, maxLevel: 12, rewardHero: 'raiden-shogun', rewardWeapon: 'thunder-severer' },
    { id: 'sumeru', name: 'Sumeru', nation: 'Sumeru', sub: 'Avidya Rainforest', tag: 'CANOPY & ANCIENT ROOTS', mult: 1.42, element: 'dendro', boss: 'Verdant Hypostasis', bossShape: 'jungle', base: '#5b9c50', light: '#a4d875', dark: '#315f3e', path: '#c5a46a', edge: '#584833', prop: '#8b7142', weather: '#c8f58a', weatherType: 'leaf', maxWaves: 6, maxLevel: 14, rewardHero: 'nahida', rewardWeapon: 'dreams-of-the-canopy' },
    { id: 'fontaine', name: 'Fontaine', nation: 'Fontaine', sub: 'Court of Elynas Shore', tag: 'TIDELINES & TURQUOISE', mult: 1.55, element: 'hydro', boss: 'Emperor of Fire and Iron', bossShape: 'crab', base: '#55b9a8', light: '#86ded0', dark: '#287d80', path: '#d7cba8', edge: '#597d75', prop: '#538f92', weather: '#d4fbff', weatherType: 'bubble', maxWaves: 6, maxLevel: 16, rewardHero: 'furina', rewardWeapon: 'stillwater-lily' },
    { id: 'natlan', name: 'Natlan', nation: 'Natlan', sub: 'Sulfurous Veins', tag: 'EMBER & VOLCANIC STONE', mult: 1.7, element: 'pyro', boss: 'Mountain King’s Echo', bossShape: 'volcano', base: '#b85839', light: '#ffb35c', dark: '#753c35', path: '#d4975c', edge: '#492f32', prop: '#a95d37', weather: '#ffcb78', weatherType: 'ember', maxWaves: 7, maxLevel: 18, rewardHero: 'mavuika', rewardWeapon: 'sunfire-greatsword' },
    { id: 'snezhnaya', name: 'Snezhnaya', nation: 'Snezhnaya', sub: 'Frostglass Reach', tag: 'ICEFIELD & SILVER PINES', mult: 1.85, element: 'cryo', boss: 'Frostbound Colossus', bossShape: 'frost', base: '#8bb4c7', light: '#e1f5ff', dark: '#456779', path: '#c6d8d9', edge: '#536c7c', prop: '#698ca0', weather: '#e9fbff', weatherType: 'snow', maxWaves: 7, maxLevel: 20, rewardHero: 'tsaritsa', rewardWeapon: 'frostgale-codex' },
    { id: 'celestia', name: 'Celestia', nation: 'Celestia', sub: 'Skyward Sanctum', tag: 'CLOUDS & STARLIGHT', mult: 2.0, element: 'anemo', boss: 'Empyrean Warden', bossShape: 'celestia', base: '#b6a5d0', light: '#f2dcff', dark: '#665682', path: '#d9c7ae', edge: '#594a70', prop: '#9877ae', weather: '#fff0cc', weatherType: 'star', maxWaves: 8, maxLevel: 22, rewardWeapon: 'firmament-shard' },
    { id: 'khaenriah', name: 'Khaenri’ah', nation: 'Khaenri’ah', sub: 'The Sunken Kingdom', tag: 'ANCIENT IRON & BLACK STONE', mult: 2.12, element: 'electro', boss: 'Clockwork Calamity', bossShape: 'ruin', base: '#3e4c61', light: '#d9b96f', dark: '#202b3b', path: '#8f7863', edge: '#272b35', prop: '#907849', weather: '#e7d69d', weatherType: 'star', maxWaves: 8, maxLevel: 24, rewardWeapon: 'ruinforged-edge' },
    { id: 'abyss', name: 'The Abyss', nation: 'Beyond Teyvat', sub: 'Starless Rift', tag: 'VOID & CRYSTAL', mult: 2.25, element: 'cryo', boss: 'Abyssal Sovereign', bossShape: 'void', base: '#29284f', light: '#5b5191', dark: '#17152e', path: '#6e6289', edge: '#29233f', prop: '#524c7f', weather: '#c7d5ff', weatherType: 'star', maxWaves: 9, maxLevel: 26, rewardWeapon: 'voidstar-relic' }
  ];
  const REGION_MAP_POS = {
    mondstadt: [18, 35], snezhnaya: [17, 17], fontaine: [50, 30],
    sumeru: [31, 53], liyue: [39, 67], inazuma: [80, 35],
    natlan: [61, 70], celestia: [80, 13], khaenriah: [34, 85], abyss: [61, 88]
  };
  const REGION_DIALOGUE = {
    mondstadt: ['The wind smells like dandelions! Follow the trail and I’ll keep pace.', 'Amber says the ridge is clear. Paimon still thinks we should pack snacks.'],
    liyue: ['Those mountains go on forever. Xiangling packed enough for the whole climb.', 'The harbor looks tiny from here. Let’s take the old stone road.'],
    inazuma: ['Kazuha hears a storm beyond the shrine. Keep an eye on the clouds.', 'The sakura petals are lovely, but that boss is not. Stay sharp!'],
    sumeru: ['Tighnari spotted a path under those roots. Mind the poisonous spores.', 'The forest is quiet. Too quiet. Paimon is walking behind you.'],
    fontaine: ['Furina says the tide turns at dusk. We should finish before then.', 'That canal leads toward the old arena. The boss is waiting there.'],
    natlan: ['Mualani knows a cool route across the lava fields. Follow her lead!', 'The cliffs are warm underfoot. The volcano is getting louder.'],
    snezhnaya: ['Tartaglia says the ice is stable. Paimon is not convinced.', 'The wind is freezing, but the trail is bright. Keep moving!'],
    celestia: ['The clouds part around the old sanctuary. Something is watching above.', 'No Archon rules this skyward ruin. The Warden guards its sealed weapon.'],
    khaenriah: ['The gears still turn beneath this buried kingdom. Listen for the heavy steps.', 'There is no Archon here—only old machines, and the echoes they left behind.'],
    abyss: ['Paimon is brave. Paimon is also staying very close to you in here.', 'The rift is shifting. Find the three beacons before the Sovereign arrives.']
  };
  const REGION_GUIDES = {
    mondstadt: 'amber', liyue: 'xiangling', inazuma: 'kazuha', sumeru: 'tighnari',
    fontaine: 'furina', natlan: 'mualani', snezhnaya: 'tartaglia',
    celestia: 'traveler', khaenriah: 'skirk', abyss: 'skirk'
  };
  const REGION_SHOWCASE = {
    mondstadt: ['amber', 'diluc'], liyue: ['xiangling', 'keqing'],
    inazuma: ['kazuha', 'yoimiya'], sumeru: ['tighnari', 'dehya'],
    fontaine: ['furina', 'lynette'], natlan: ['mualani', 'xilonen'],
    snezhnaya: ['tartaglia', 'arlecchino'], celestia: ['venti', 'traveler'],
    khaenriah: ['skirk', 'traveler'], abyss: ['skirk', 'mizuki']
  };
  function normalizeCompletedRegions(value) {
    if (!Array.isArray(value)) return [];
    const valid = new Set(REGIONS.map((region) => region.id));
    return Array.from(new Set(value.filter((id) => valid.has(id))));
  }
  function maxAvailableRegionIndex(completions = []) {
    const done = new Set(completions);
    let index = 0;
    while (index < REGIONS.length - 1 && done.has(REGIONS[index].id)) index++;
    return index;
  }
  function isRegionAccessible(regionId, completions = []) {
    const regionIndex = REGIONS.findIndex((region) => region.id === regionId);
    return regionIndex >= 0 && regionIndex <= maxAvailableRegionIndex(completions);
  }
  function availableRegionId(completions = []) {
    return REGIONS[maxAvailableRegionIndex(completions)]?.id || REGIONS[0].id;
  }
  const PROGRESS_KEY = 'loxdpsy_pq_progress_v3';
  function defaultProgress() {
    return {
      version: 6, primos: 3200, mora: 12000, unlocked: STARTER_IDS.slice(), constellations: {},
      party: ['traveler', 'amber', 'kaeya', 'lisa'], heroLevels: {}, weaponLevels: { 'silver-sword': 1 },
      regionExploration: {}, completedRegions: [],
      limitedPity: 0, standardPity: 0, limitedFourPity: 0, standardFourPity: 0,
      weaponPity: 0, weaponFourPity: 0, guaranteedLimited: false, guaranteedWeapon: false,
      weaponTarget: 'azurelight', weaponInventory: { 'silver-sword': 1 },
      weaponRefinements: {}, equippedWeapons: { traveler: 'silver-sword' },
      materials: { 'adventurer-wit': 8, 'enhancement-ore': 8 },
      dailyDay: '', selectedHero: 'traveler', selectedRegion: 'mondstadt'
    };
  }
  function loadProgress() {
    const base = defaultProgress();
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
      const out = Object.assign({}, base);
      Object.keys(base).forEach((key) => { if (Object.prototype.hasOwnProperty.call(raw, key)) out[key] = raw[key]; });
      out.version = 6;
      out.primos = Math.max(0, Math.min(2000000, Math.floor(Number(out.primos) || 0)));
      out.mora = Math.max(0, Math.min(999999999, Math.floor(Number(out.mora) || 0)));
      const validIds = new Set(HEROES.map((h) => h.id));
      out.unlocked = Array.isArray(out.unlocked) ? Array.from(new Set([...STARTER_IDS, ...out.unlocked.filter((x) => validIds.has(x))])) : STARTER_IDS.slice();
      const rawConst = out.constellations && typeof out.constellations === 'object' ? out.constellations : {};
      out.constellations = {};
      Object.keys(rawConst).forEach((id) => { if (validIds.has(id)) out.constellations[id] = Math.max(0, Math.min(6, Math.floor(Number(rawConst[id]) || 0))); });
      out.limitedPity = Math.max(0, Math.min(89, Math.floor(Number(out.limitedPity) || 0)));
      out.standardPity = Math.max(0, Math.min(89, Math.floor(Number(out.standardPity) || 0)));
      out.limitedFourPity = Math.max(0, Math.min(9, Math.floor(Number(out.limitedFourPity) || 0)));
      out.standardFourPity = Math.max(0, Math.min(9, Math.floor(Number(out.standardFourPity) || 0)));
      out.weaponPity = Math.max(0, Math.min(79, Math.floor(Number(out.weaponPity) || 0)));
      out.weaponFourPity = Math.max(0, Math.min(9, Math.floor(Number(out.weaponFourPity) || 0)));
      out.guaranteedLimited = !!out.guaranteedLimited;
      out.guaranteedWeapon = !!out.guaranteedWeapon;
      out.weaponTarget = WEAPON_FEATURED_IDS.includes(out.weaponTarget) ? out.weaponTarget : 'azurelight';
      const rawWeapons = out.weaponInventory && typeof out.weaponInventory === 'object' ? out.weaponInventory : {};
      out.weaponInventory = {};
      Object.keys(rawWeapons).forEach((id) => {
        if (Object.prototype.hasOwnProperty.call(WEAPON_BY_ID, id)) out.weaponInventory[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawWeapons[id]) || 0)));
      });
      if (!Object.values(out.weaponInventory).some((count) => count > 0)) out.weaponInventory['silver-sword'] = 1;
      const rawRefines = out.weaponRefinements && typeof out.weaponRefinements === 'object' ? out.weaponRefinements : {};
      out.weaponRefinements = {};
      Object.keys(rawRefines).forEach((id) => {
        if (Object.prototype.hasOwnProperty.call(WEAPON_BY_ID, id) && out.weaponInventory[id] > 0) out.weaponRefinements[id] = Math.max(1, Math.min(5, Math.floor(Number(rawRefines[id]) || 1)));
      });
      const rawEquipped = out.equippedWeapons && typeof out.equippedWeapons === 'object' ? out.equippedWeapons : {};
      out.equippedWeapons = {};
      Object.keys(rawEquipped).forEach((heroId) => {
        const h = HEROES.find((candidate) => candidate.id === heroId);
        const w = WEAPON_BY_ID[rawEquipped[heroId]];
        if (h && w && out.weaponInventory[w.id] > 0 && h.weapon === w.type) out.equippedWeapons[heroId] = w.id;
      });
      if (out.weaponInventory['silver-sword'] > 0 && !out.equippedWeapons.traveler) out.equippedWeapons.traveler = 'silver-sword';
      const rawMaterials = out.materials && typeof out.materials === 'object' ? out.materials : {};
      out.materials = {};
      Object.keys(rawMaterials).forEach((id) => {
        if (Object.prototype.hasOwnProperty.call(MATERIAL_BY_ID, id)) out.materials[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawMaterials[id]) || 0)));
      });
      const rawHeroLevels = out.heroLevels && typeof out.heroLevels === 'object' ? out.heroLevels : {};
      out.heroLevels = {};
      Object.keys(rawHeroLevels).forEach((id) => { if (validIds.has(id)) out.heroLevels[id] = Math.max(1, Math.min(40, Math.floor(Number(rawHeroLevels[id]) || 1))); });
      const rawWeaponLevels = out.weaponLevels && typeof out.weaponLevels === 'object' ? out.weaponLevels : {};
      out.weaponLevels = {};
      Object.keys(rawWeaponLevels).forEach((id) => { if (WEAPON_BY_ID[id]) out.weaponLevels[id] = Math.max(1, Math.min(40, Math.floor(Number(rawWeaponLevels[id]) || 1))); });
      const rawExploration = out.regionExploration && typeof out.regionExploration === 'object' ? out.regionExploration : {};
      out.regionExploration = {};
      Object.keys(rawExploration).forEach((id) => { if (REGIONS.some((region) => region.id === id)) out.regionExploration[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawExploration[id]) || 0))); });
      out.completedRegions = normalizeCompletedRegions(out.completedRegions);
      if (!validIds.has(out.selectedHero) || !out.unlocked.includes(out.selectedHero)) out.selectedHero = STARTER_IDS[0];
      const rawParty = Array.isArray(out.party) ? out.party : [];
      out.party = Array.from(new Set(rawParty.filter((id) => validIds.has(id) && out.unlocked.includes(id)))).slice(0, 4);
      if (!out.party.length) out.party = STARTER_IDS.slice(0, 4);
      if (!out.party.includes(out.selectedHero)) {
        if (out.party.length < 4) out.party.push(out.selectedHero);
        else out.party[0] = out.selectedHero;
      }
      if (!isRegionAccessible(out.selectedRegion, out.completedRegions)) out.selectedRegion = availableRegionId(out.completedRegions);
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
    autoNormal: false,
    touchInput: false,
    version: 1,
    showDmg: true,
    randBgm: false
  };

  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      const settings = Object.assign({}, DEFAULT_SETTINGS, raw);
      // Older saves inherited autoNormal=true. Migrate that legacy default once,
      // while respecting a player's explicit choice after this version is saved.
      if (!raw || Number(raw.version || 0) < 1) settings.autoNormal = false;
      settings.version = 1;
      return settings;
    } catch { return Object.assign({}, DEFAULT_SETTINGS); }
  }
  function saveSettings(s) {
    try { s.version = 1; localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch {}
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
    { id: 'mizuki', name: 'Mizuki', elem: 'anemo', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 142, spd: 240, atk: 31, hair: '#d8bfd7', hairHi: '#fff0f6', skin: '#f8decf', outfit: '#40314e', trim: '#e9a9c8', acc: '#c7a45d', hat: 'fox', na: { name: 'Aisa Utamakura', cd: .36, desc: 'Dreamlike Anemo fans spiral toward foes.' }, ca: { name: 'Dreamdrifter', cd: 3.4, desc: 'A floating gust gathers foes into a swirl.' }, es: { name: 'Floating Dream', cd: 6.4, desc: 'Sail through a wide, healing wind field.' }, eb: { name: 'Secret Spring Fairy', cost: 100, desc: 'A dreamy Anemo cyclone deals repeated Swirl.' } },
    { id: 'kazuha', name: 'Kazuha', elem: 'anemo', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 148, spd: 248, atk: 34, hair: '#d6d8d1', hairHi: '#f8f5e9', skin: '#f3d7c6', outfit: '#a73538', trim: '#d8c29a', acc: '#343b4a', hat: 'maple', na: { name: 'Garyuu Bladework', cd: .31, desc: 'A bright sword string leaves maple-leaf wind trails.' }, ca: { name: 'Chihayaburu', cd: 3.1, desc: 'A rising Anemo cut lifts nearby foes.' }, es: { name: 'Kazuha Slash', cd: 6.0, desc: 'A sweeping autumn gust crosses the field.' }, eb: { name: 'Manyou no Ittou', cost: 100, desc: 'A maple-colored wind field surges around you.' } },
    { id: 'yoimiya', name: 'Yoimiya', elem: 'pyro', weapon: 'Bow', style: 'bow', star: 5, free: false, hp: 138, spd: 252, atk: 35, hair: '#f0c76f', hairHi: '#fff0ba', skin: '#ffe0c9', outfit: '#ed723d', trim: '#f5d584', acc: '#33486b', hat: 'firework', na: { name: 'Firework Flare-Up', cd: .29, desc: 'Fast Pyro arrows sparkle like festival rockets.' }, ca: { name: 'Niwabi Fire-Dance', cd: 3.2, desc: 'Prime a volley of bright Pyro shots.' }, es: { name: 'Ryuukin Saxifrage', cd: 6.1, desc: 'A golden burst marks nearby targets.' }, eb: { name: 'Ryuukin Flare', cost: 100, desc: 'A sky full of fiery, homing fireworks.' } },
    { id: 'furina', name: 'Furina', elem: 'hydro', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 148, spd: 238, atk: 33, hair: '#b5d3e8', hairHi: '#f5fbff', skin: '#f8dfd1', outfit: '#223f68', trim: '#b8e8f5', acc: '#f0d274', hat: 'top-hat', na: { name: 'Soloist’s Solicitation', cd: .33, desc: 'Hydro sword strokes flicker with stage lights.' }, ca: { name: 'Salon Solitaire', cd: 3.5, desc: 'Call a tiny troupe to pepper enemies with Hydro.' }, es: { name: 'Let the People Rejoice', cd: 6.3, desc: 'Raise a curtain of water and strengthen your strikes.' }, eb: { name: 'Encore of the Endless Waltz', cost: 100, desc: 'A grand finale washes the arena in Hydro.' } },
    { id: 'lynette', name: 'Lynette', elem: 'anemo', weapon: 'Sword', style: 'sword', star: 4, free: false, hp: 132, spd: 244, atk: 27, hair: '#899bb3', hairHi: '#d4d9e3', skin: '#f3d8ca', outfit: '#34445f', trim: '#a8d9e9', acc: '#d6c49a', hat: 'cat-ear', na: { name: 'Rapid-Rupture', cd: .32, desc: 'A neat Anemo sword chain with a sharp final cut.' }, ca: { name: 'Enigmatic Feint', cd: 3.3, desc: 'Blink past a target in a gust of wind.' }, es: { name: 'Magic Trick: Astonishing Shift', cd: 6.2, desc: 'A decoy draws foes into a small Anemo burst.' }, eb: { name: 'Bewildering Hour', cost: 100, desc: 'A playful windbox keeps striking nearby foes.' } },
    { id: 'mualani', name: 'Mualani', elem: 'hydro', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 146, spd: 254, atk: 33, hair: '#55b8cc', hairHi: '#a6f4f1', skin: '#f1c19c', outfit: '#287a86', trim: '#f08d91', acc: '#f7d875', hat: 'shark-fin', na: { name: 'Cooling Treatment', cd: .31, desc: 'A playful Hydro spray tags enemies with surf marks.' }, ca: { name: 'Surfshark Wavebreaker', cd: 3.2, desc: 'Ride a short wave through a line of foes.' }, es: { name: 'Sharky’s Bite', cd: 6.0, desc: 'A chomping Hydro wave crashes into the nearest target.' }, eb: { name: 'Boomsharka-laka', cost: 100, desc: 'A giant surf burst splashes the whole battlefield.' } },
    { id: 'xilonen', name: 'Xilonen', elem: 'geo', weapon: 'Sword', style: 'sword', star: 5, free: false, hp: 152, spd: 242, atk: 34, hair: '#e4c078', hairHi: '#fff0bd', skin: '#d89f7b', outfit: '#d49b49', trim: '#69d8d0', acc: '#374b58', hat: 'roller', na: { name: 'Ehcatl’s Roar', cd: .32, desc: 'Rhythmic Geo slashes leave turquoise sparks.' }, ca: { name: 'Yohual’s Scratch', cd: 3.2, desc: 'Skate through a target with a crisp Geo cut.' }, es: { name: 'Ocelotlicue Point!', cd: 6.1, desc: 'A rolling shockwave boosts your pace and stuns.' }, eb: { name: 'Alley-Oop!', cost: 100, desc: 'An enormous Geo beat lands in a bright circle.' } },
    { id: 'tartaglia', name: 'Tartaglia', elem: 'hydro', weapon: 'Bow', style: 'bow', star: 5, free: false, hp: 154, spd: 246, atk: 35, hair: '#c66c50', hairHi: '#e4a184', skin: '#f0d1bd', outfit: '#25334a', trim: '#81d9f1', acc: '#a9c3d9', hat: 'harbinger', na: { name: 'Cutting Torrent', cd: .29, desc: 'Hydro arrows strike quickly and cleanly.' }, ca: { name: 'Foul Legacy: Raging Tide', cd: 3.3, desc: 'Shift into a short-range Hydro blade rush.' }, es: { name: 'Havoc: Obliteration', cd: 6.3, desc: 'A wide Hydro slash sends a cutting wave ahead.' }, eb: { name: 'Havoc: Light of Obliteration', cost: 100, desc: 'A whale-shaped Hydro surge sweeps the arena.' } },
    { id: 'arlecchino', name: 'Arlecchino', elem: 'pyro', weapon: 'Polearm', style: 'spear', star: 5, free: false, hp: 160, spd: 250, atk: 37, hair: '#eee9e5', hairHi: '#ffffff', skin: '#f0d8d2', outfit: '#282535', trim: '#c64c5a', acc: '#a13746', hat: 'white-horn', na: { name: 'Invitation to a Beheading', cd: .27, desc: 'A razor-fast Pyro polearm chain.' }, ca: { name: 'All Is Ash', cd: 3.0, desc: 'Dash through foes in a streak of crimson flame.' }, es: { name: 'Balemoon Rising', cd: 5.8, desc: 'A sharp blood-red sweep scorches nearby targets.' }, eb: { name: 'Balemoon Bloodfire', cost: 100, desc: 'A crimson firestorm heals and burns in equal measure.' } },
    { id: 'venti', name: 'Venti', elem: 'anemo', weapon: 'Bow', style: 'bow', star: 5, free: false, hp: 140, spd: 244, atk: 32, hair: '#496b57', hairHi: '#a8d88c', skin: '#ffe1c8', outfit: '#45664f', trim: '#d9c17b', acc: '#f3ead0', hat: 'bard', na: { name: 'Divine Marksmanship', cd: .32, desc: 'Anemo arrows leave a bright, curling breeze.' }, ca: { name: 'Skyward Sonnet', cd: 3.2, desc: 'A charged wind arrow pierces a line of foes.' }, es: { name: 'Skyward Sonnet', cd: 5.8, desc: 'A small updraft gathers nearby enemies.' }, eb: { name: 'Wind’s Grand Ode', cost: 100, desc: 'A broad wind-current draws foes into a swirling storm.' } },
    { id: 'zhongli', name: 'Zhongli', elem: 'geo', weapon: 'Polearm', style: 'spear', star: 5, free: false, hp: 176, spd: 214, atk: 34, hair: '#614435', hairHi: '#d1a65f', skin: '#f2d6c4', outfit: '#574b43', trim: '#d9b96f', acc: '#d9c8a3', hat: 'longhair', na: { name: 'Rain of Stone', cd: .34, desc: 'Measured Geo polearm strikes with a golden edge.' }, ca: { name: 'Dominus Lapidis', cd: 3.5, desc: 'Drive forward with a long, stone-backed thrust.' }, es: { name: 'Dominus Lapidis', cd: 6.2, desc: 'Raise a Geo ward and stagger nearby foes.' }, eb: { name: 'Planet Befall', cost: 100, desc: 'A falling meteor strikes the battlefield in a wide Geo shockwave.' } },
    { id: 'raiden-shogun', name: 'Raiden Shogun', elem: 'electro', weapon: 'Polearm', style: 'spear', star: 5, free: false, hp: 154, spd: 238, atk: 36, hair: '#463752', hairHi: '#b49cdd', skin: '#ffe0d2', outfit: '#403551', trim: '#d2b3e8', acc: '#f1d7a0', hat: 'twin-tail', na: { name: 'Origin', cd: .3, desc: 'A crisp polearm chain crackles with Electro.' }, ca: { name: 'Secret Art: Musou Shinsetsu', cd: 3.1, desc: 'Dash through the nearest foe in a violet flash.' }, es: { name: 'Transcendence: Baleful Omen', cd: 6.1, desc: 'An Electro ring snaps around nearby enemies.' }, eb: { name: 'Musou Shinsetsu', cost: 100, desc: 'A storm of coordinated lightning cuts the field.' } },
    { id: 'nahida', name: 'Nahida', elem: 'dendro', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 142, spd: 230, atk: 34, hair: '#a3b77b', hairHi: '#f1efc3', skin: '#ffe1c8', outfit: '#d7d9a9', trim: '#82c46c', acc: '#a76755', hat: 'flower', na: { name: 'Akara', cd: .36, desc: 'Dendro motes bloom toward nearby enemies.' }, ca: { name: 'All Schemes to Know', cd: 3.4, desc: 'A charged leaf sigil pierces a line of foes.' }, es: { name: 'All Schemes to Know', cd: 6.0, desc: 'A wide Dendro mark links and damages nearby enemies.' }, eb: { name: 'Illusory Heart', cost: 100, desc: 'A luminous sanctuary amplifies elemental reactions.' } },
    { id: 'mavuika', name: 'Mavuika', elem: 'pyro', weapon: 'Claymore', style: 'claymore', star: 5, free: false, hp: 168, spd: 232, atk: 39, hair: '#9b3b35', hairHi: '#f2a66d', skin: '#f4d1bb', outfit: '#342a32', trim: '#e5b957', acc: '#d55c42', hat: 'flame-crown', na: { name: 'Flamefetter', cd: .39, desc: 'Heavy Pyro greatsword cuts leave a ribbon of sparks.' }, ca: { name: 'The Named Moment', cd: 3.4, desc: 'A forceful, forward-moving flame slash.' }, es: { name: 'The Named Moment', cd: 6.0, desc: 'A circular Pyro cleave drives back nearby foes.' }, eb: { name: 'Hour of Burning Skies', cost: 100, desc: 'A blazing arena-wide strike ends in a fiery shockwave.' } },
    { id: 'tsaritsa', name: 'Tsaritsa', elem: 'cryo', weapon: 'Catalyst', style: 'catalyst', star: 5, free: false, hp: 164, spd: 224, atk: 37, hair: '#b9c7d5', hairHi: '#ffffff', skin: '#f5ded4', outfit: '#34455b', trim: '#a6d8ee', acc: '#e8eef2', hat: 'snow-crown', na: { name: 'Winter’s Edict', cd: .35, desc: 'A precise Cryo mote seeks the nearest enemy.' }, ca: { name: 'Quiet Dominion', cd: 3.6, desc: 'A glacial ray pierces through a line of foes.' }, es: { name: 'Quiet Dominion', cd: 6.2, desc: 'A cold front radiates outward and chills nearby enemies.' }, eb: { name: 'Throne of Still Snow', cost: 100, desc: 'A great frost ring descends over the arena.' } }
  ];
  const HERO_NATION = {
    traveler: 'Traveler', amber: 'Mondstadt', kaeya: 'Mondstadt', lisa: 'Mondstadt', barbara: 'Mondstadt', noelle: 'Mondstadt', diluc: 'Mondstadt', jean: 'Mondstadt', mona: 'Mondstadt',
    xiangling: 'Liyue', keqing: 'Liyue', qiqi: 'Liyue',
    kazuha: 'Inazuma', yoimiya: 'Inazuma', mizuki: 'Inazuma',
    tighnari: 'Sumeru', dehya: 'Sumeru',
    furina: 'Fontaine', lynette: 'Fontaine',
    mualani: 'Natlan', xilonen: 'Natlan',
    tartaglia: 'Snezhnaya', arlecchino: 'Snezhnaya', skirk: 'Abyss',
    venti: 'Mondstadt', zhongli: 'Liyue', 'raiden-shogun': 'Inazuma', nahida: 'Sumeru',
    mavuika: 'Natlan', tsaritsa: 'Snezhnaya'
  };
  HEROES.forEach((h) => { h.nation = HERO_NATION[h.id] || 'Traveler'; });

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
    // A tiny silhouette cue makes each playable chibi read as their weapon class.
    if (h.weapon === 'Sword') {
      polygon(g, [[26, 22], [24, 20], [28, 12], [30, 6], [32, 4], [31, 12], [27, 22]], '#293346');
      polygon(g, [[26, 20], [29, 12], [31, 7], [30, 14], [27, 21]], '#e5f4f7');
      px(g, 24, 21, 5, 2, gold); px(g, 26, 23, 2, 4, '#513a34');
    } else if (h.weapon === 'Claymore') {
      polygon(g, [[25, 22], [23, 19], [26, 12], [29, 5], [32, 3], [31, 12], [28, 22]], '#252c3c');
      polygon(g, [[25, 19], [28, 12], [31, 6], [30, 14], [27, 21]], '#dce8e5');
      px(g, 23, 20, 6, 2, gold); px(g, 26, 22, 2, 5, '#49352f');
    } else if (h.weapon === 'Polearm') {
      px(g, 27, 5, 3, 27, '#372b35'); px(g, 28, 7, 1, 23, '#c69b62');
      polygon(g, [[27, 9], [28, 1], [31, 8], [30, 11], [28, 9]], '#292d3f');
      px(g, 28, 3, 1, 5, '#f4f1df'); px(g, 27, 30, 4, 2, gold);
    } else if (h.weapon === 'Bow') {
      px(g, 27, 7, 2, 4, '#4a302d'); px(g, 29, 10, 2, 6, '#b9824d');
      px(g, 30, 16, 2, 7, '#4a302d'); px(g, 28, 23, 3, 6, '#9c6d41');
      px(g, 27, 7, 1, 22, '#f3e6c8'); px(g, 29, 8, 2, 2, h.trim);
    } else {
      px(g, 26, 16, 7, 7, '#26334b'); px(g, 27, 17, 5, 5, h.trim);
      px(g, 28, 16, 3, 1, ELEM[h.elem].hi); px(g, 28, 18, 2, 3, '#fff9d5');
      px(g, 29, 15, 2, 1, '#ffffff'); px(g, 30, 19, 1, 1, '#ffffff');
    }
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
    // Signature silhouette/accessory — hand-drawn pixel cues keep every named hero legible.
    if (h.hat === 'bard') {
      px(g, 7, 1 + bob, 18, 4, outline); px(g, 9, 1 + bob, 14, 3, '#496b57');
      px(g, 11, 1 + bob, 8, 1, '#a8d88c'); px(g, 22, 2 + bob, 6, 3, '#d9c17b');
      polygon(g, [[22, 4 + bob], [28, -2 + bob], [27, 7 + bob]], '#f4ead0');
      px(g, 8, 18 + bob, 4, 6, '#f3ead0'); px(g, 20, 18 + bob, 5, 7, '#f3ead0');
    } else if (h.hat === 'flower') {
      px(g, 7, 1 + bob, 17, 3, '#f4efce'); px(g, 10, 0 + bob, 10, 2, '#fff6d6');
      px(g, 5, 6 + bob, 4, 8, '#8dc873'); px(g, 23, 6 + bob, 4, 9, '#a4d885');
      px(g, 6, 4 + bob, 4, 5, '#e8d8a4'); px(g, 23, 3 + bob, 4, 5, '#f2e9be');
      px(g, 12, 1 + bob, 3, 3, '#86ca67'); px(g, 17, 0 + bob, 3, 4, '#c9e88f');
    } else if (h.hat === 'flame-crown') {
      polygon(g, [[7, 7 + bob], [10, 0 + bob], [14, 5 + bob], [17, -1 + bob], [20, 5 + bob], [25, 0 + bob], [27, 8 + bob]], '#432b32');
      px(g, 8, 5 + bob, 18, 3, '#e5b957'); px(g, 10, 4 + bob, 3, 3, '#ffdc7e'); px(g, 17, 2 + bob, 3, 4, '#ff8951');
      px(g, 6, 18 + bob, 4, 7, '#c84c3d'); px(g, 23, 18 + bob, 5, 7, '#f28a4f');
    } else if (h.hat === 'snow-crown') {
      polygon(g, [[7, 7 + bob], [10, 0 + bob], [14, 5 + bob], [17, -1 + bob], [21, 5 + bob], [25, 0 + bob], [27, 7 + bob]], '#33455b');
      px(g, 8, 5 + bob, 18, 3, '#c7deee'); px(g, 10, 3 + bob, 2, 3, '#ffffff');
      px(g, 17, 1 + bob, 3, 4, '#9ee7ff'); px(g, 24, 3 + bob, 2, 3, '#ffffff');
      px(g, 7, 18 + bob, 4, 7, '#d9ecf4'); px(g, 23, 18 + bob, 5, 7, '#d9ecf4');
    } else if (h.hat === 'maple') {
      px(g, 5, 6 + bob, 6, 13, hairShade); px(g, 7, 7 + bob, 3, 9, '#f4eee0');
      px(g, 22, 4 + bob, 7, 8, '#8d2c38'); px(g, 24, 2 + bob, 5, 5, '#c64845');
      px(g, 26, 3 + bob, 2, 5, '#f3d8a2'); px(g, 23, 15 + bob, 6, 3, '#a63238');
      px(g, 10, 20 + bob, 12, 2, '#e9dfc6');
    } else if (h.hat === 'firework') {
      px(g, 7, 1 + bob, 17, 3, '#332c32'); px(g, 9, 1 + bob, 13, 2, '#ed9b50');
      px(g, 12, 0 + bob, 3, 3, '#fff0ad'); px(g, 21, 0 + bob, 3, 4, '#e14e3b');
      px(g, 5, 12 + bob, 4, 10, '#e2a65d'); px(g, 23, 11 + bob, 5, 12, '#c65a43');
      px(g, 13, 18 + bob, 6, 5, '#f4d37b'); px(g, 14, 19 + bob, 4, 3, '#fff4c5');
    } else if (h.hat === 'top-hat') {
      px(g, 6, 1 + bob, 21, 4, '#1d273a'); px(g, 10, 0 + bob, 14, 7, '#263b58');
      px(g, 13, 1 + bob, 8, 2, '#6fc8de'); px(g, 22, 3 + bob, 4, 2, '#e2c579');
      px(g, 5, 5 + bob, 6, 11, '#d7e6ee'); px(g, 23, 6 + bob, 5, 12, '#7199b4');
      px(g, 10, 20 + bob, 12, 3, '#d5c47d');
    } else if (h.hat === 'cat-ear') {
      px(g, 5, 0 + bob, 7, 9, outline); px(g, 6, 1 + bob, 4, 6, '#495b75');
      px(g, 21, 0 + bob, 7, 9, outline); px(g, 23, 1 + bob, 3, 6, '#495b75');
      px(g, 8, 3 + bob, 2, 3, '#a8d9e9'); px(g, 24, 3 + bob, 2, 3, '#a8d9e9');
      px(g, 24, 18 + bob, 4, 4, '#f0d27b'); px(g, 9, 21 + bob, 14, 2, '#171d2c');
    } else if (h.hat === 'shark-fin') {
      polygon(g, [[12, 7 + bob], [17, -2 + bob], [22, 7 + bob]], '#273d50');
      polygon(g, [[14, 6 + bob], [17, 0 + bob], [20, 6 + bob]], '#69cbd0');
      px(g, 6, 6 + bob, 5, 13, '#287d8c'); px(g, 23, 6 + bob, 5, 10, '#42aeb9');
      px(g, 12, 20 + bob, 9, 2, '#f47e89'); px(g, 14, 19 + bob, 5, 1, '#fff1c2');
    } else if (h.hat === 'roller') {
      px(g, 6, 1 + bob, 20, 3, '#2d3a3e'); px(g, 9, 0 + bob, 14, 4, '#e2b955');
      px(g, 7, 4 + bob, 3, 7, '#4c6c75'); px(g, 24, 4 + bob, 4, 8, '#4c6c75');
      px(g, 10, 19 + bob, 5, 3, '#f3d35f'); px(g, 18, 19 + bob, 5, 3, '#60d7cf');
      px(g, 11, 23 + bob, 10, 2, '#273440');
    } else if (h.hat === 'harbinger') {
      px(g, 7, 1 + bob, 18, 4, '#21283a'); px(g, 8, 2 + bob, 13, 2, '#8d4d4c');
      px(g, 5, 6 + bob, 5, 12, '#293953'); px(g, 23, 7 + bob, 5, 12, '#324a61');
      px(g, 10, 14 + bob, 12, 3, '#9b3e50'); px(g, 12, 15 + bob, 8, 1, '#e6c579');
      px(g, 13, 19 + bob, 8, 3, '#a44047');
    } else if (h.hat === 'white-horn') {
      px(g, 5, 3 + bob, 6, 12, '#1d1d2b'); px(g, 22, 3 + bob, 6, 13, '#1d1d2b');
      px(g, 7, 1 + bob, 3, 9, '#f6f2ed'); px(g, 23, 0 + bob, 4, 10, '#f6f2ed');
      px(g, 8, 5 + bob, 2, 5, '#d64b58'); px(g, 24, 4 + bob, 2, 6, '#d64b58');
      px(g, 10, 18 + bob, 12, 4, '#e7e2df'); px(g, 12, 19 + bob, 3, 2, '#a63b4b');
    } else if (h.hat === 'buns') {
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

  function polygon(g, points, color) {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
    g.fill();
  }

  function bakeRegionScene(region) {
    const [c, g] = mkCanvas(192, 320);
    const seed = region.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 27);
    let n = seed;
    const next = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
    const colors = {
      mondstadt: { sky: '#79bce2', haze: '#d8f2ee', far: '#9bb7af', mid: '#5e7e68', land: '#55934a', shade: '#2d6545', stone: '#9f916c', light: '#f6e2a2' },
      liyue: { sky: '#edb16d', haze: '#f4d59a', far: '#bc9c72', mid: '#76624f', land: '#8e7950', shade: '#4d5945', stone: '#d5b36e', light: '#ffe7a1' },
      inazuma: { sky: '#6f68a8', haze: '#d3a6d2', far: '#716285', mid: '#544b69', land: '#554f75', shade: '#312d52', stone: '#b56c86', light: '#ffd4ed' },
      sumeru: { sky: '#65a980', haze: '#c5dfa4', far: '#819a68', mid: '#426b50', land: '#4d8e48', shade: '#28563b', stone: '#af9b68', light: '#e3f59d' },
      fontaine: { sky: '#5baebc', haze: '#c7f1e8', far: '#8bb7ad', mid: '#487f79', land: '#387c72', shade: '#255653', stone: '#d3d5c5', light: '#eaffff' },
      natlan: { sky: '#e58e55', haze: '#f8c27b', far: '#966449', mid: '#70433d', land: '#a95435', shade: '#633638', stone: '#bd8052', light: '#ffe39a' },
      snezhnaya: { sky: '#728da6', haze: '#d3e7ed', far: '#9db4c0', mid: '#647e8e', land: '#8baeb7', shade: '#496776', stone: '#cadfe1', light: '#f5ffff' },
      celestia: { sky: '#7895c5', haze: '#eee4f2', far: '#c0b4cf', mid: '#8c7da7', land: '#9488aa', shade: '#554b6d', stone: '#ead7b0', light: '#fff3ca' },
      khaenriah: { sky: '#151d30', haze: '#45546a', far: '#364459', mid: '#3b4859', land: '#334052', shade: '#1b2635', stone: '#b99b69', light: '#e8d49c' },
      abyss: { sky: '#171632', haze: '#443e79', far: '#39365f', mid: '#292748', land: '#292943', shade: '#141526', stone: '#8073b1', light: '#e1eaff' }
    }[region.id];
    // Painted sky in chunky bands, then layered mountains and cloud shelves.
    px(g, 0, 0, 192, 320, colors.sky);
    px(g, 0, 0, 192, 52, shade(colors.sky, 17));
    px(g, 0, 52, 192, 52, colors.sky);
    px(g, 0, 104, 192, 49, colors.haze);
    px(g, 0, 153, 192, 167, colors.far);
    if (region.id === 'abyss') {
      for (let i = 0; i < 42; i++) {
        const x = Math.floor(next() * 188), y = Math.floor(next() * 156);
        px(g, x, y, 1 + (i % 4 === 0 ? 1 : 0), 1 + (i % 7 === 0 ? 1 : 0), i % 5 ? '#b8c9ff' : '#ffffff');
      }
      // A split in the night sky becomes the Abyssal horizon line.
      polygon(g, [[82, 0], [96, 0], [89, 43], [107, 66], [93, 91], [103, 113], [88, 145], [76, 123], [86, 94], [73, 70], [84, 45]], '#9b85e8');
      px(g, 88, 7, 3, 72, '#e0dbff'); px(g, 81, 58, 14, 3, '#d4c8ff');
    } else {
      // Sunlight is stepped, not photographic: broad pixel blocks and a hard edge.
      const sunX = region.id === 'liyue' ? 147 : (region.id === 'inazuma' ? 44 : (region.id === 'natlan' ? 78 : 149));
      const sunY = region.id === 'inazuma' ? 54 : 44;
      g.fillStyle = region.id === 'inazuma' ? 'rgba(255,218,239,.24)' : (region.id === 'snezhnaya' ? 'rgba(221,245,255,.28)' : 'rgba(255,238,177,.24)');
      g.fillRect(sunX - 20, sunY - 20, 40, 40);
      g.fillStyle = colors.light; g.fillRect(sunX - 10, sunY - 10, 20, 20);
      g.fillStyle = '#fff5d7'; g.fillRect(sunX - 5, sunY - 10, 10, 20); g.fillRect(sunX - 10, sunY - 5, 20, 10);
      // Cloud fragments have stepped bottoms and region-colored shadows.
      for (const [x, y, w] of [[16, 64, 37], [109, 81, 50], [63, 119, 28]]) {
        px(g, x + 6, y - 5, w - 10, 8, '#f4f6e9');
        px(g, x, y + 1, w, 9, '#e5efe2');
        px(g, x + 7, y + 9, w - 15, 4, shade(colors.haze, -17));
      }
    }
    // Distant serrated peaks, with crisp snow / stone caps.
    polygon(g, [[0, 149], [22, 118], [38, 141], [58, 101], [81, 146], [111, 111], [131, 143], [154, 106], [192, 151], [192, 205], [0, 205]], colors.far);
    polygon(g, [[15, 133], [22, 118], [30, 133], [25, 130], [21, 133]], colors.light);
    polygon(g, [[48, 121], [58, 101], [71, 127], [61, 121], [57, 124]], colors.light);
    polygon(g, [[101, 126], [111, 111], [123, 132], [114, 128], [109, 132]], colors.light);
    polygon(g, [[143, 124], [154, 106], [169, 132], [158, 126], [153, 130]], colors.light);
    // Midground hills and a low valley carve depth behind each landmark.
    polygon(g, [[0, 177], [29, 158], [56, 174], [78, 151], [110, 179], [141, 153], [192, 179], [192, 242], [0, 242]], colors.mid);
    polygon(g, [[0, 198], [34, 180], [68, 202], [105, 175], [145, 202], [173, 183], [192, 197], [192, 257], [0, 257]], colors.land);
    // The five landmarks are original, region-specific pixel set pieces.
    if (region.id === 'mondstadt') {
      // Windmill and an old stone lookout above a field of wind-swept flowers.
      px(g, 146, 143, 28, 34, '#75694e'); px(g, 151, 136, 18, 10, '#e6d7a9');
      px(g, 155, 151, 5, 26, '#c8b588'); px(g, 163, 145, 4, 32, '#b8a677');
      g.save(); g.translate(159, 140); g.rotate(-.18);
      for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); px(g, -2, -29, 4, 27, '#eee7d2'); px(g, -1, -27, 2, 20, '#bcd9d6'); }
      g.restore(); g.fillStyle = '#f5e8bd'; g.fillRect(156, 137, 7, 7);
      // A tiny stone arch and roofline on the valley's far edge.
      px(g, 30, 177, 30, 24, '#77684b'); px(g, 35, 181, 20, 16, '#bfaf7f');
      px(g, 41, 187, 8, 14, '#3f5c54');
      polygon(g, [[27, 179], [45, 165], [63, 179]], '#d5bd7e');
    } else if (region.id === 'liyue') {
      // Layered harbor pagoda, warm roof eaves, windows and cliffside pines.
      px(g, 139, 154, 31, 52, '#a68153'); px(g, 146, 161, 18, 45, '#d3b275');
      for (const y of [153, 168, 183]) {
        polygon(g, [[130, y + 8], [154, y - 2], [180, y + 8], [175, y + 10], [154, y + 3], [135, y + 11]], '#514334');
        polygon(g, [[132, y + 6], [154, y - 4], [178, y + 6], [173, y + 8], [154, y + 1], [136, y + 9]], '#cf7b40');
        px(g, 150, y + 7, 9, 8, '#8d5941');
      }
      px(g, 153, 145, 3, 12, '#e6cb89'); px(g, 143, 174, 5, 8, '#f5dc9c'); px(g, 163, 174, 5, 8, '#f5dc9c');
      for (const [x, y] of [[26, 182], [63, 170], [117, 180]]) {
        px(g, x + 5, y + 18, 4, 22, '#403b32');
        polygon(g, [[x, y + 20], [x + 7, y], [x + 15, y + 20]], '#405a47');
        polygon(g, [[x + 2, y + 13], [x + 7, y - 4], [x + 13, y + 13]], '#65815a');
      }
    } else if (region.id === 'inazuma') {
      // Narukami torii gate and shrine against a moonlit ridge; sakura boughs frame it.
      px(g, 128, 166, 7, 46, '#8f364e'); px(g, 165, 166, 7, 46, '#8f364e');
      px(g, 122, 161, 57, 7, '#a53f59'); px(g, 117, 155, 67, 7, '#c35c6e');
      px(g, 127, 151, 47, 5, '#d57a84');
      px(g, 140, 181, 25, 25, '#65455e'); px(g, 143, 184, 19, 19, '#d5a078');
      polygon(g, [[135, 182], [152, 170], [170, 182], [165, 185], [152, 178], [139, 186]], '#442d4e');
      polygon(g, [[138, 180], [152, 170], [167, 180], [162, 182], [152, 176], [142, 183]], '#bf6674');
      for (const [x, y] of [[24, 173], [39, 165], [54, 176], [74, 166], [89, 179]]) {
        px(g, x, y, 3, 25, '#493e5c'); px(g, x - 5, y - 3, 14, 4, '#704d70');
        px(g, x - 8, y - 8, 7, 6, '#d38bab'); px(g, x + 2, y - 11, 8, 8, '#f0b1ca'); px(g, x - 4, y - 14, 9, 6, '#e8a7c4');
      }
      for (let i = 0; i < 14; i++) { const x = Math.floor(next() * 190), y = 85 + Math.floor(next() * 120); px(g, x, y, 2, 2, i % 2 ? '#ffd4e8' : '#f4aecf'); }
    } else if (region.id === 'sumeru') {
      // A giant layered canopy, root bridge and old stone steps.
      px(g, 134, 132, 9, 78, '#4b4935'); px(g, 150, 125, 12, 86, '#62543a');
      px(g, 129, 150, 30, 13, '#967546'); px(g, 139, 163, 27, 8, '#4f4938');
      for (const [x, y, w, col] of [[108, 133, 54, '#336b48'], [125, 116, 52, '#4d9554'], [143, 103, 36, '#79b95b'], [84, 151, 35, '#5b9d54']]) {
        px(g, x, y, w, 15, '#294f3e'); px(g, x + 5, y - 7, w - 10, 20, col);
        px(g, x + 12, y - 5, Math.max(8, w - 26), 4, '#c9e781');
      }
      px(g, 30, 179, 42, 7, '#70593b'); px(g, 35, 185, 32, 23, '#9d7c4c');
      px(g, 42, 190, 7, 18, '#3b6549'); px(g, 54, 190, 7, 18, '#3b6549');
      for (let i = 0; i < 7; i++) { const x = 20 + i * 23; px(g, x, 190 - (i % 3) * 9, 3, 20, '#385e3d'); px(g, x - 5, 185 - (i % 3) * 9, 12, 4, '#8abf57'); }
    } else if (region.id === 'natlan') {
      // A stepped volcano caldera, basalt ridges and a bright lava channel.
      polygon(g, [[112, 204], [122, 175], [135, 160], [143, 132], [154, 109], [163, 133], [180, 158], [189, 204]], '#583c3c');
      polygon(g, [[124, 201], [135, 174], [145, 153], [154, 130], [164, 154], [176, 179], [182, 201]], '#a45038');
      px(g, 148, 120, 13, 6, '#442d36'); px(g, 151, 123, 8, 3, '#ffdf79');
      px(g, 154, 134, 5, 34, '#ff9a43'); px(g, 160, 151, 4, 43, '#ffd46c');
      for (const [x, y, w] of [[18, 185, 39], [60, 173, 48], [25, 205, 31]]) { polygon(g, [[x, y + 18], [x + w / 2, y - 9], [x + w, y + 18]], '#492f37'); px(g, x + w / 2 - 4, y + 4, 9, 12, '#d86138'); }
      for (let i = 0; i < 12; i++) { const x = 21 + i * 14; px(g, x, 117 + (i % 4) * 9, 2, 3, i % 2 ? '#ffcc6e' : '#fff0a1'); }
    } else if (region.id === 'snezhnaya') {
      // A blue-ice palace and fir silhouettes beneath a wide glacier shelf.
      polygon(g, [[0, 154], [29, 125], [48, 139], [74, 109], [96, 143], [117, 118], [144, 145], [165, 112], [192, 145], [192, 205], [0, 205]], '#bfd9e3');
      px(g, 130, 145, 42, 65, '#527990'); px(g, 137, 152, 29, 58, '#b4d9e2');
      for (let y = 151; y <= 177; y += 13) { polygon(g, [[124, y + 8], [151, y - 5], [179, y + 8], [173, y + 10], [151, y + 2], [130, y + 11]], '#527287'); px(g, 147, y + 8, 8, 8, '#527287'); }
      px(g, 148, 126, 6, 20, '#e8f7f7'); px(g, 150, 115, 3, 14, '#ffffff');
      for (const [x, y] of [[22, 179], [64, 171], [92, 183], [112, 168]]) {
        px(g, x + 6, y + 12, 4, 22, '#475d68');
        polygon(g, [[x, y + 15], [x + 8, y - 9], [x + 17, y + 15]], '#466e80');
        polygon(g, [[x + 3, y + 6], [x + 8, y - 10], [x + 14, y + 7]], '#b8e1eb');
      }
    } else if (region.id === 'fontaine') {
      // Canal, waterfall ribbon and pale-blue opera-house towers.
      px(g, 0, 205, 192, 38, '#348c9a'); px(g, 0, 211, 192, 4, '#8fe3df');
      for (let i = 0; i < 8; i++) { px(g, (i * 37) % 186, 219 + (i % 3) * 6, 14 + (i % 4) * 3, 2, '#b7f5eb'); }
      px(g, 128, 133, 41, 72, '#d3e7df'); px(g, 136, 144, 23, 61, '#82b9b9');
      polygon(g, [[127, 145], [148, 126], [171, 145]], '#577f88');
      px(g, 145, 110, 7, 22, '#e5f4e8'); px(g, 147, 101, 3, 13, '#f3f3dc');
      px(g, 140, 158, 5, 8, '#334c67'); px(g, 153, 158, 5, 8, '#334c67');
      px(g, 113, 157, 8, 49, '#a9d4ca'); px(g, 119, 155, 3, 53, '#ecf6e5');
      px(g, 113, 194, 13, 14, '#e8f0dc');
      // Waterfall tumbles from the aqueduct into the canal.
      px(g, 26, 174, 27, 42, '#79d4d2'); px(g, 30, 179, 20, 37, '#d5fbef');
      px(g, 35, 185, 4, 31, '#f4ffff'); px(g, 42, 191, 3, 25, '#a8f2ec');
      for (const [x, y] of [[72, 182], [91, 174]]) { px(g, x, y + 10, 5, 24, '#3c625a'); polygon(g, [[x - 5, y + 13], [x + 2, y], [x + 10, y + 13]], '#548b75'); }
    } else if (region.id === 'abyss') {
      // Abyssal spires and faceted crystal teeth rise from a cracked obsidian shelf.
      for (let i = 0; i < 6; i++) {
        const x = 14 + i * 31, h = 25 + (i % 3) * 17;
        polygon(g, [[x, 212], [x + 10, 212 - h], [x + 21, 212]], i % 2 ? '#6d5ca6' : '#4b497c');
        polygon(g, [[x + 8, 212 - h + 8], [x + 10, 212 - h], [x + 13, 212 - h + 24]], '#c4b8ff');
        px(g, x + 9, 212 - h + 8, 2, h - 14, '#96e8ff');
      }
      px(g, 24, 163, 12, 44, '#242440'); px(g, 28, 153, 4, 12, '#a8a0d6');
      px(g, 159, 157, 12, 52, '#242440'); px(g, 163, 147, 4, 13, '#a8a0d6');
      // Rifts are reflected in the water-dark floor as broken cyan lines.
      px(g, 68, 220, 55, 2, '#7667bd'); px(g, 82, 227, 48, 2, '#4fb4dd');
    } else if (region.id === 'celestia') {
      // A floating sanctuary, stepped cloud-bridge, and sunlit crystal spires.
      px(g, 0, 207, 192, 18, '#e9e0f2'); px(g, 0, 217, 192, 7, '#c7bdd9');
      polygon(g, [[28, 202], [48, 184], [144, 184], [164, 202], [150, 210], [42, 210]], '#735f91');
      px(g, 48, 149, 96, 37, '#e8dfcc'); px(g, 59, 137, 73, 20, '#f4e7c9');
      for (const x of [54, 74, 94, 114, 134]) { px(g, x, 157, 5, 42, '#b9a9c9'); px(g, x + 1, 159, 2, 34, '#fff1ce'); }
      polygon(g, [[42, 149], [94, 125], [150, 149], [140, 154], [94, 137], [52, 155]], '#e0bf75');
      px(g, 84, 115, 22, 13, '#fff0c9'); px(g, 92, 101, 6, 17, '#f4dfaa');
      polygon(g, [[92, 104], [95, 89], [99, 104]], '#fff9e3');
      for (const [x, y] of [[18, 183], [160, 173]]) { px(g, x + 7, y + 17, 4, 25, '#756589'); polygon(g, [[x, y + 19], [x + 9, y], [x + 18, y + 19]], '#b7a6ce'); }
      for (let i = 0; i < 12; i++) { const x = 18 + i * 14; px(g, x, 77 + (i % 4) * 11, 2, 4, i % 2 ? '#fff7d9' : '#c9f3ff'); }
    } else {
      // Khaenri’ahn clockwork gate: blackstone blocks, brass gears, and a broken arch.
      px(g, 17, 166, 158, 45, '#273344'); px(g, 25, 158, 142, 10, '#8b7755');
      px(g, 35, 136, 14, 71, '#a1895e'); px(g, 143, 136, 14, 71, '#a1895e');
      px(g, 40, 142, 5, 59, '#d6b76d'); px(g, 148, 142, 4, 59, '#d6b76d');
      polygon(g, [[30, 153], [49, 132], [68, 146], [87, 126], [104, 145], [122, 128], [160, 153], [150, 160], [49, 160]], '#38475a');
      px(g, 63, 167, 66, 42, '#151e2d'); px(g, 72, 175, 48, 34, '#27374b');
      px(g, 84, 179, 7, 30, '#111a28'); px(g, 101, 179, 7, 30, '#111a28');
      for (const [x, y, r] of [[29, 178, 11], [163, 180, 13], [94, 220, 9]]) {
        g.strokeStyle = '#d5b56d'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
        px(g, x - 2, y - 2, 4, 4, '#f2d98d'); px(g, x - r - 3, y - 1, 5, 2, '#9e8758'); px(g, x + r - 2, y - 1, 5, 2, '#9e8758');
      }
      px(g, 83, 150, 25, 3, '#d6bb7d'); px(g, 90, 139, 11, 3, '#e6d397');
      for (let i = 0; i < 8; i++) { const x = 28 + i * 20; px(g, x, 211, 3, 10, i % 2 ? '#6f6170' : '#d6b76d'); }
    }
    // Foreground banks and a little destination path leading into the scene.
    polygon(g, [[0, 226], [34, 209], [67, 224], [95, 211], [128, 229], [159, 208], [192, 226], [192, 320], [0, 320]], colors.land);
    polygon(g, [[0, 270], [46, 254], [85, 268], [125, 250], [164, 269], [192, 255], [192, 320], [0, 320]], colors.shade);
    if (region.id !== 'fontaine' && region.id !== 'abyss') {
      polygon(g, [[80, 320], [111, 320], [100, 278], [111, 250], [93, 243], [91, 275]], colors.stone);
      px(g, 94, 278, 13, 3, shade(colors.stone, 18)); px(g, 88, 296, 23, 3, shade(colors.stone, 18));
    }
    // Small local detail reads as flowers, reeds, shellstone or fractured crystal.
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(next() * 192), y = 226 + Math.floor(next() * 94);
      const stem = 3 + Math.floor(next() * 8);
      if (region.id === 'fontaine') { px(g, x, y, 2, stem, '#68b89c'); px(g, x - 2, y, 5, 2, '#c0f4e6'); }
      else if (region.id === 'abyss') { px(g, x, y, 2, stem + 2, i % 2 ? '#b29df1' : '#87daf8'); px(g, x - 2, y + stem, 6, 2, '#ddd6ff'); }
      else if (region.id === 'inazuma') { px(g, x, y, 2, 2, '#f5b2d0'); px(g, x + 2, y + 2, 2, 2, '#f9d4e7'); }
      else if (region.id === 'sumeru') { px(g, x, y + 1, 2, stem, '#5e8a45'); px(g, x - 2, y, 7, 3, i % 2 ? '#b7db68' : '#71b556'); }
      else if (region.id === 'natlan') { px(g, x, y + 3, 3, 3, '#51393d'); px(g, x + 2, y, 3, 3, i % 2 ? '#ffb04c' : '#ffdf70'); }
      else if (region.id === 'snezhnaya') { px(g, x, y + 2, 3, 3, '#5a8496'); px(g, x + 2, y, 4, 2, '#eefcff'); }
      else if (region.id === 'liyue') { px(g, x, y + 3, 5, 3, '#d9bd77'); px(g, x + 1, y + 1, 3, 2, '#879057'); }
      else { px(g, x, y + 2, 2, stem, '#b6d47a'); px(g, x + 2, y, 3, 3, i % 3 ? '#f2d98b' : '#f7f2cf'); }
    }
    // Layered foreground grass gives the card a hand-built diorama edge.
    for (let i = 0; i < 27; i++) {
      const x = Math.floor(next() * 192), y = 287 + Math.floor(next() * 30);
      px(g, x, y, 2, 4 + (i % 3), i % 2 ? shade(colors.land, 19) : colors.light);
      px(g, x + 2, y + 2, 2, 3, colors.shade);
    }
    return c;
  }

  function bakeWorldMap() {
    const [c, g] = mkCanvas(720, 460);
    let seed = 34881;
    const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    px(g, 0, 0, 720, 460, '#cdb887');
    px(g, 8, 8, 704, 444, '#e4d2a5');
    px(g, 14, 14, 692, 432, '#d8c394');
    for (let i = 0; i < 920; i++) {
      const x = 14 + Math.floor(next() * 692), y = 14 + Math.floor(next() * 432);
      px(g, x, y, i % 13 === 0 ? 3 : 1, i % 17 === 0 ? 2 : 1, i % 4 ? 'rgba(104,77,43,.12)' : 'rgba(255,247,214,.25)');
    }
    // A thin hand-drawn latitude grid sits behind the original island silhouettes.
    g.save(); g.globalAlpha = .17; g.strokeStyle = '#745c37'; g.lineWidth = 1; g.setLineDash([2, 8]);
    for (let y = 70; y <= 400; y += 66) { g.beginPath(); g.moveTo(26, y); g.lineTo(694, y); g.stroke(); }
    for (let x = 88; x <= 664; x += 96) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 434); g.stroke(); }
    g.setLineDash([]); g.restore();
    const island = (points) => {
      g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      g.fillStyle = '#584a34'; g.fill(); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#2a251d'; g.stroke();
      g.lineWidth = 2; g.strokeStyle = '#9c8457'; g.stroke();
    };
    island([[34, 128], [49, 96], [82, 82], [99, 57], [132, 65], [153, 51], [177, 73], [202, 66], [223, 87], [249, 93], [269, 117], [263, 139], [281, 156], [261, 178], [238, 174], [220, 196], [194, 185], [176, 207], [148, 200], [127, 218], [102, 202], [78, 209], [57, 186], [39, 163]]);
    island([[245, 108], [270, 86], [302, 92], [321, 75], [350, 84], [368, 73], [393, 91], [399, 115], [423, 126], [416, 148], [391, 158], [381, 179], [352, 174], [335, 157], [313, 173], [288, 154], [267, 153]]);
    island([[162, 231], [185, 211], [208, 218], [229, 207], [252, 222], [275, 218], [302, 232], [326, 223], [350, 241], [377, 240], [394, 260], [418, 269], [437, 296], [426, 318], [407, 331], [390, 357], [360, 365], [337, 354], [311, 369], [282, 352], [256, 365], [229, 345], [207, 340], [194, 316], [174, 304], [159, 281], [168, 258]]);
    island([[514, 134], [533, 122], [547, 128], [558, 115], [577, 123], [591, 116], [609, 130], [624, 151], [644, 162], [636, 184], [617, 194], [597, 181], [579, 197], [556, 188], [543, 170], [522, 162]]);
    island([[553, 222], [571, 213], [588, 223], [595, 244], [584, 260], [566, 251]]);
    island([[625, 267], [641, 255], [660, 267], [663, 284], [648, 296], [629, 288]]);
    island([[390, 333], [410, 319], [433, 326], [451, 344], [441, 361], [423, 375], [402, 366]]);
    // Mountain ridges, forest patches, and a river turn the silhouette into a readable atlas.
    const peak = (x, y, w, h, col) => {
      polygon(g, [[x, y], [x + w * .5, y - h], [x + w, y]], '#342f29');
      polygon(g, [[x + 3, y - 1], [x + w * .5, y - h + 4], [x + w - 3, y - 1]], col);
      px(g, x + Math.floor(w * .44), y - h + 5, Math.max(2, Math.floor(w * .12)), Math.max(2, Math.floor(h * .3)), '#ead5a1');
    };
    [[88, 151, 34, 28], [123, 131, 39, 38], [160, 154, 29, 24], [294, 130, 34, 29], [333, 120, 40, 35], [365, 137, 30, 23], [248, 285, 38, 36], [283, 274, 46, 46], [328, 292, 34, 30], [367, 309, 29, 24]].forEach(([x, y, w, h], i) => peak(x, y, w, h, i % 2 ? '#c9b27e' : '#b5a06f'));
    g.save(); g.globalAlpha = .54; g.strokeStyle = '#8fb6a2'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(353, 98); g.bezierCurveTo(340, 125, 360, 147, 336, 171); g.bezierCurveTo(321, 190, 334, 210, 310, 229); g.stroke();
    g.globalAlpha = .72; g.strokeStyle = '#e5d8b3'; g.lineWidth = 2; g.beginPath(); g.moveTo(353, 98); g.bezierCurveTo(340, 125, 360, 147, 336, 171); g.bezierCurveTo(321, 190, 334, 210, 310, 229); g.stroke(); g.restore();
    // Faint expedition routes are echoed by the live, selectable waypoint markers.
    const routePairs = [['snezhnaya', 'mondstadt'], ['mondstadt', 'fontaine'], ['fontaine', 'inazuma'], ['mondstadt', 'liyue'], ['liyue', 'sumeru'], ['sumeru', 'natlan'], ['natlan', 'snezhnaya'], ['snezhnaya', 'celestia'], ['celestia', 'khaenriah'], ['khaenriah', 'abyss']];
    g.save(); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = 'rgba(54,43,29,.7)'; g.setLineDash([2, 13]);
    for (const [from, to] of routePairs) {
      const [fx, fy] = REGION_MAP_POS[from], [tx, ty] = REGION_MAP_POS[to];
      g.beginPath(); g.moveTo(fx * 7.2, fy * 4.6); g.lineTo(tx * 7.2, ty * 4.6); g.stroke();
    }
    g.setLineDash([]); g.restore();
    // Floating sky-temple and buried clockwork motifs are drawn locally on parchment.
    g.fillStyle = 'rgba(99,79,123,.55)'; g.fillRect(545, 42, 78, 7); g.fillRect(560, 34, 48, 8);
    g.fillStyle = '#f4e5b7'; g.fillRect(553, 39, 62, 3); g.fillRect(571, 27, 25, 7);
    g.strokeStyle = '#77633f'; g.lineWidth = 2; g.beginPath(); g.arc(245, 371, 20, 0, Math.PI * 2); g.arc(245, 371, 11, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#c6ad70'; g.fillRect(219, 370, 11, 3); g.fillRect(261, 370, 11, 3); g.fillRect(243, 344, 3, 11); g.fillRect(243, 387, 3, 11);
    // A compass rose and map edging finish the parchment without borrowing game UI art.
    px(g, 671, 34, 2, 70, '#4b3d2b'); px(g, 637, 68, 70, 2, '#4b3d2b');
    polygon(g, [[672, 25], [680, 66], [672, 58], [664, 66]], '#4b3d2b');
    polygon(g, [[672, 111], [664, 70], [672, 78], [680, 70]], '#8d7045');
    px(g, 666, 66, 13, 6, '#f0dfb7'); px(g, 670, 60, 5, 18, '#3a3228');
    px(g, 16, 16, 688, 3, '#4a3929'); px(g, 16, 441, 688, 3, '#4a3929');
    px(g, 16, 16, 3, 428, '#4a3929'); px(g, 701, 16, 3, 428, '#4a3929');
    return c;
  }

  function bakeWeaponSprite(weapon) {
    const [c, g] = mkCanvas(48, 72);
    const rarity = weapon.star >= 5 ? '#f7d879' : (weapon.star === 4 ? '#c5a7f2' : '#83c7eb');
    const metal = weapon.star >= 5 ? '#e8dfc2' : (weapon.star === 4 ? '#c7d4e2' : '#9fb7c7');
    const shadeMetal = weapon.star >= 5 ? '#997346' : '#536581';
    const dark = '#201d31';
    px(g, 16, 61, 17, 4, 'rgba(0,0,0,.27)');
    if (weapon.type === 'Sword') {
      polygon(g, [[23, 3], [31, 11], [29, 45], [24, 53], [18, 45], [16, 11]], dark);
      polygon(g, [[24, 5], [29, 12], [27, 42], [24, 48], [20, 42], [19, 12]], metal);
      polygon(g, [[24, 8], [27, 14], [26, 39], [24, 43]], '#ffffff');
      px(g, 11, 47, 26, 4, dark); px(g, 13, 46, 22, 2, rarity); px(g, 22, 47, 5, 4, '#fff1be');
      px(g, 22, 51, 5, 13, dark); px(g, 23, 52, 3, 10, shadeMetal); px(g, 20, 62, 9, 4, rarity);
      px(g, 23, 18, 2, 16, weapon.star === 5 ? '#83e5ff' : '#fff1be');
    } else if (weapon.type === 'Claymore') {
      polygon(g, [[18, 2], [31, 8], [35, 40], [29, 51], [18, 46], [13, 12]], dark);
      polygon(g, [[20, 5], [29, 10], [32, 39], [28, 46], [20, 42], [16, 12]], metal);
      polygon(g, [[21, 8], [27, 12], [29, 37], [27, 40], [22, 35]], '#ffffff');
      px(g, 9, 45, 30, 5, dark); px(g, 12, 46, 24, 2, rarity);
      px(g, 21, 49, 7, 16, dark); px(g, 23, 51, 3, 11, shadeMetal); px(g, 18, 64, 13, 4, rarity);
    } else if (weapon.type === 'Polearm') {
      px(g, 22, 9, 4, 57, dark); px(g, 23, 11, 2, 51, '#a97342'); px(g, 23, 36, 2, 16, rarity);
      polygon(g, [[24, 1], [31, 13], [28, 25], [24, 20], [20, 26], [17, 13]], dark);
      polygon(g, [[24, 3], [29, 13], [27, 20], [24, 16], [21, 21], [19, 13]], metal);
      polygon(g, [[24, 4], [27, 13], [24, 15]], '#ffffff');
      px(g, 21, 62, 6, 5, dark); px(g, 22, 63, 4, 2, rarity);
    } else if (weapon.type === 'Bow') {
      polygon(g, [[14, 4], [19, 5], [18, 17], [17, 29], [19, 43], [16, 58], [13, 63], [15, 47], [13, 31], [14, 17]], dark);
      polygon(g, [[15, 7], [18, 10], [16, 27], [17, 38], [17, 49], [14, 59], [16, 42], [14, 28]], rarity);
      px(g, 18, 12, 1, 43, '#f4f4f1'); px(g, 19, 12, 8, 3, metal); px(g, 19, 50, 8, 3, metal);
      px(g, 24, 15, 13, 2, '#dcecff'); px(g, 24, 52, 13, 2, '#dcecff');
      polygon(g, [[29, 13], [37, 36], [29, 54], [31, 36]], '#eaf6ff'); px(g, 29, 34, 9, 3, rarity);
    } else {
      // Open catalyst book with an elemental medallion in the gutter.
      polygon(g, [[5, 17], [21, 12], [24, 18], [24, 57], [7, 62], [4, 57]], dark);
      polygon(g, [[7, 19], [21, 16], [22, 54], [8, 58]], weapon.star === 5 ? '#42648b' : '#725493');
      px(g, 9, 22, 10, 2, '#f5e8bf'); px(g, 9, 27, 9, 2, metal); px(g, 10, 33, 8, 2, metal);
      polygon(g, [[24, 18], [28, 13], [43, 18], [44, 57], [26, 62], [24, 57]], dark);
      polygon(g, [[27, 19], [41, 22], [41, 57], [27, 54]], weapon.star === 5 ? '#315c80' : '#624687');
      px(g, 29, 23, 9, 2, '#f5e8bf'); px(g, 29, 29, 9, 2, metal); px(g, 30, 35, 8, 2, metal);
      px(g, 22, 18, 4, 39, rarity); px(g, 22, 30, 4, 11, '#fff1be');
      px(g, 20, 11, 8, 7, '#fff2bd'); px(g, 22, 9, 4, 11, rarity);
    }
    // A sharp pixel glint keeps all rarity tiers readable at small sizes.
    px(g, 5, 7, 2, 2, '#fff8dc'); px(g, 3, 8, 6, 1, rarity); px(g, 6, 5, 1, 6, rarity);
    return c;
  }

  function bakeWeaponPoster(weapon, icon) {
    const [c, g] = mkCanvas(192, 320);
    const glow = weapon.star >= 5 ? '#a98243' : (weapon.star === 4 ? '#76549c' : '#386d91');
    px(g, 0, 0, 192, 320, '#11162b');
    g.fillStyle = glow; g.globalAlpha = .22; g.fillRect(22, 16, 148, 245); g.globalAlpha = 1;
    px(g, 16, 16, 160, 2, weapon.star >= 5 ? '#f0d27c' : '#a2c9ee');
    px(g, 16, 302, 160, 2, weapon.star >= 5 ? '#f0d27c' : '#a2c9ee');
    for (let i = 0; i < 30; i++) {
      const x = (i * 61 + weapon.id.length * 13) % 188, y = (i * 83 + weapon.star * 17) % 300;
      px(g, x, y, i % 7 === 0 ? 3 : 1, i % 5 === 0 ? 3 : 1, i % 3 ? '#c9dcff' : '#fff1bd');
    }
    const tall = weapon.type === 'Sword' || weapon.type === 'Claymore' || weapon.type === 'Polearm';
    const iw = tall ? 112 : 134, ih = tall ? 258 : 210;
    g.drawImage(icon, Math.round((192 - iw) / 2), Math.round((278 - ih) / 2), iw, ih);
    px(g, 42, 278, 108, 2, glow); px(g, 62, 283, 68, 1, '#e9e4d6');
    return c;
  }

  // Full-height, original Canvas character illustration for menus and wishes.
  // The arena keeps its crisp 32×36 combat sprites; this layered chibi render
  // gives each roster member a readable face, outfit, weapon, and silhouette.
  function bakeHeroModel(hero) {
    const [canvas, g] = mkCanvas(240, 300);
    const el = ELEM[hero.elem] || ELEM.anemo;
    const ink = '#261a2a', hair = hero.hair || '#73586b', hairHi = hero.hairHi || shade(hair, 42);
    const skin = hero.skin || '#f2d1bf', outfit = hero.outfit || '#34445b';
    const trim = hero.trim || el.col, deep = shade(outfit, -36), light = shade(outfit, 30);
    const rgba = (hex, a) => { const raw = String(hex || '#fff').replace('#', ''); const n = parseInt(raw.length === 3 ? raw.split('').map((v) => v + v).join('') : raw, 16) || 0xffffff; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
    const grad = (x1, y1, x2, y2, stops) => { const p = g.createLinearGradient(x1, y1, x2, y2); stops.forEach(([at, col]) => p.addColorStop(at, col)); return p; };
    const shape = (draw, fill, stroke = ink, width = 6) => { g.beginPath(); draw(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } };
    const dot = (x, y, r, fill, stroke = null) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } };
    const glint = (x, y, r, color) => { g.save(); g.translate(x, y); g.fillStyle = color; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * .2, -r * .2, r, 0); g.quadraticCurveTo(r * .2, r * .2, 0, r); g.quadraticCurveTo(-r * .2, r * .2, -r, 0); g.quadraticCurveTo(-r * .2, -r * .2, 0, -r); g.fill(); g.restore(); };
    g.imageSmoothingEnabled = true; g.lineJoin = 'round'; g.lineCap = 'round';

    // Elemental aura, constellation orbit, and a soft grounded shadow.
    const aura = g.createRadialGradient(120, 149, 10, 120, 149, 132);
    aura.addColorStop(0, rgba(el.col, .32)); aura.addColorStop(.57, rgba(el.dark, .17)); aura.addColorStop(1, 'rgba(7,12,25,0)');
    g.fillStyle = aura; g.fillRect(0, 0, 240, 300);
    g.save(); g.translate(120, 140); g.rotate(-.17); g.strokeStyle = rgba(el.hi, .31); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, 84, 105, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([2, 8]); g.strokeStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.ellipse(0, 0, 101, 121, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    for (let i = 0; i < 7; i++) { const x = 22 + (i * 67 + hero.id.length * 19) % 196, y = 35 + (i * 43 + hero.star * 31) % 210; glint(x, y, i % 3 ? 2 : 3.5, i % 2 ? rgba(el.hi, .78) : 'rgba(255,248,221,.9)'); }
    g.save(); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(7,10,20,.36)'; g.beginPath(); g.ellipse(120, 279, 55, 8, 0, 0, Math.PI * 2); g.fill(); g.restore();

    // Long locks / tails establish a different silhouette for each hair archetype.
    const long = ['longhair','ponytail','twin-tail','braids','mane','maple','harbinger','abyss'].includes(hero.hat);
    if (long) {
      shape(() => { g.moveTo(72,72); g.quadraticCurveTo(47,99,59,151); g.quadraticCurveTo(63,185,82,202); g.quadraticCurveTo(94,179,93,147); g.lineTo(100,91); g.closePath(); }, grad(58,75,96,198,[[0,hairHi],[.42,hair],[1,shade(hair,-34)]]), ink, 7);
      shape(() => { g.moveTo(164,70); g.quadraticCurveTo(193,97,181,149); g.quadraticCurveTo(179,184,160,202); g.quadraticCurveTo(147,178,149,144); g.lineTo(143,91); g.closePath(); }, grad(150,75,182,199,[[0,hairHi],[.4,hair],[1,shade(hair,-34)]]), ink, 7);
      g.strokeStyle = rgba(hairHi,.8); g.lineWidth = 3; g.beginPath(); g.moveTo(67,105); g.quadraticCurveTo(73,153,80,184); g.moveTo(169,103); g.quadraticCurveTo(163,153,158,184); g.stroke();
    }
    if (hero.hat === 'buns') { dot(67,63,19,hair,ink); dot(67,61,11,hairHi); dot(173,63,19,hair,ink); dot(173,61,11,hairHi); }
    if (hero.hat === 'twin-tail') { g.strokeStyle=ink;g.lineWidth=18;g.beginPath();g.moveTo(75,69);g.bezierCurveTo(39,93,47,139,59,178);g.moveTo(165,69);g.bezierCurveTo(201,93,193,139,181,178);g.stroke();g.strokeStyle=hair;g.lineWidth=12;g.beginPath();g.moveTo(75,69);g.bezierCurveTo(39,93,47,139,59,178);g.moveTo(165,69);g.bezierCurveTo(201,93,193,139,181,178);g.stroke();dot(65,76,7,trim,ink);dot(175,76,7,trim,ink); }
    if (hero.hat === 'ponytail') { shape(() => { g.moveTo(151,45);g.quadraticCurveTo(207,53,197,104);g.quadraticCurveTo(190,132,167,143);g.quadraticCurveTo(189,104,151,82);g.closePath(); },hair,ink,7); dot(165,59,8,trim,ink); }
    if (hero.hat === 'braids') { for (const side of [-1,1]) { g.strokeStyle=ink;g.lineWidth=16;g.beginPath();g.moveTo(120+side*52,90);g.bezierCurveTo(120+side*75,130,120+side*61,164,120+side*72,190);g.stroke();g.strokeStyle=hair;g.lineWidth=10;g.beginPath();g.moveTo(120+side*52,90);g.bezierCurveTo(120+side*75,130,120+side*61,164,120+side*72,190);g.stroke();for(let i=0;i<4;i++)dot(120+side*(62+(i%2)*4),120+i*15,4,i%2?hairHi:shade(hair,-28));} }

    // Weapon silhouettes are original vector shapes, color-tuned by element/rarity.
    g.save(); g.translate(185,153); g.rotate(.18);
    if (hero.weapon === 'Sword' || hero.weapon === 'Claymore') {
      const wide = hero.weapon === 'Claymore' ? 22 : 14, tall = hero.weapon === 'Claymore' ? 148 : 128;
      shape(() => { g.moveTo(-wide/2,18);g.lineTo(-wide/2+2,-tall+15);g.lineTo(0,-tall);g.lineTo(wide/2-2,-tall+15);g.lineTo(wide/2,18);g.closePath(); },grad(-wide/2,-tall,wide/2,12,[[0,'#fffdf3'],[.45,'#c8e4f3'],[1,'#657b96']]),ink,4);
      g.fillStyle=trim;g.fillRect(-22,14,44,7);g.fillStyle='#f8e8b9';g.fillRect(-15,15,30,3);g.fillStyle=ink;g.beginPath();g.roundRect(-5,20,10,40,4);g.fill();g.fillStyle='#a87d4b';g.fillRect(-2,22,4,33);glint(0,-tall*.66,6,el.hi);
    } else if (hero.weapon === 'Polearm') {
      g.strokeStyle=ink;g.lineWidth=9;g.beginPath();g.moveTo(0,73);g.lineTo(0,-144);g.stroke();g.strokeStyle='#ba8953';g.lineWidth=4;g.beginPath();g.moveTo(0,68);g.lineTo(0,-133);g.stroke();
      shape(() => { g.moveTo(0,-158);g.quadraticCurveTo(28,-126,0,-94);g.quadraticCurveTo(-26,-126,0,-158);g.closePath(); },grad(-24,-154,22,-95,[[0,'#fffef0'],[.44,trim],[1,el.dark]]),ink,4);glint(0,-128,5,'#fff3bf');
    } else if (hero.weapon === 'Bow') {
      g.strokeStyle=ink;g.lineWidth=12;g.beginPath();g.moveTo(-5,-73);g.quadraticCurveTo(56,0,-5,76);g.stroke();g.strokeStyle=trim;g.lineWidth=6;g.beginPath();g.moveTo(-5,-73);g.quadraticCurveTo(56,0,-5,76);g.stroke();g.strokeStyle='#f5e8c9';g.lineWidth=1.5;g.beginPath();g.moveTo(-4,-68);g.lineTo(-4,72);g.stroke();
    } else { g.shadowColor=rgba(el.col,.85);g.shadowBlur=17;dot(0,0,25,grad(-22,-22,22,22,[[0,'#fff9dc'],[.45,trim],[1,el.dark]]),ink);g.shadowBlur=0;dot(0,0,12,'rgba(255,255,255,.56)',rgba(el.hi,.9));glint(0,0,9,'#fff');g.strokeStyle=trim;g.lineWidth=3;g.beginPath();g.arc(0,0,35,.2,Math.PI*1.72);g.stroke(); }
    g.restore();

    // Boots, articulated legs, cape, tailored coat, embroidered seams, and gloves.
    shape(() => { g.moveTo(88,215);g.lineTo(112,215);g.lineTo(111,260);g.quadraticCurveTo(103,267,91,262);g.closePath(); },grad(90,218,111,265,[[0,light],[.56,outfit],[1,deep]]),ink,7);
    shape(() => { g.moveTo(127,215);g.lineTo(151,215);g.lineTo(151,260);g.quadraticCurveTo(143,267,129,262);g.closePath(); },grad(128,218,151,265,[[0,light],[.55,outfit],[1,deep]]),ink,7);
    shape(() => { g.moveTo(87,252);g.quadraticCurveTo(99,260,112,253);g.lineTo(113,271);g.quadraticCurveTo(112,282,103,284);g.lineTo(68,284);g.quadraticCurveTo(65,275,77,268);g.closePath(); },grad(70,255,112,284,[[0,hero.acc||'#514554'],[1,'#171a2a']]),ink,6);
    shape(() => { g.moveTo(128,253);g.quadraticCurveTo(140,260,153,252);g.lineTo(166,270);g.quadraticCurveTo(175,276,169,284);g.lineTo(131,284);g.quadraticCurveTo(125,280,127,271);g.closePath(); },grad(128,255,171,284,[[0,hero.acc||'#514554'],[1,'#171a2a']]),ink,6);
    g.strokeStyle='rgba(255,248,223,.8)';g.lineWidth=3;g.beginPath();g.moveTo(76,278);g.lineTo(101,278);g.moveTo(138,278);g.lineTo(162,278);g.stroke();
    shape(() => { g.moveTo(76,144);g.quadraticCurveTo(48,171,58,232);g.lineTo(82,247);g.lineTo(92,200);g.lineTo(149,200);g.lineTo(160,247);g.lineTo(184,230);g.quadraticCurveTo(194,172,164,144);g.closePath(); },grad(55,149,184,241,[[0,deep],[.37,outfit],[.66,light],[1,deep]]),ink,8);
    shape(() => { g.moveTo(88,151);g.lineTo(151,151);g.quadraticCurveTo(158,179,150,226);g.lineTo(120,244);g.lineTo(90,226);g.quadraticCurveTo(82,178,88,151);g.closePath(); },grad(87,153,153,232,[[0,light],[.3,outfit],[.72,deep],[1,shade(outfit,-48)]]),ink,6);
    shape(() => { g.moveTo(89,151);g.lineTo(111,158);g.lineTo(120,188);g.lineTo(101,177);g.closePath(); },grad(90,152,113,182,[[0,'#fff4de'],[1,hero.acc||trim]]),ink,3);
    shape(() => { g.moveTo(151,151);g.lineTo(130,158);g.lineTo(120,188);g.lineTo(140,177);g.closePath(); },grad(130,154,151,181,[[0,hero.acc||trim],[1,'#f7ecd7']]),ink,3);
    g.strokeStyle=trim;g.lineWidth=5;g.beginPath();g.moveTo(120,186);g.lineTo(120,230);g.stroke();dot(120,198,8,grad(113,191,128,205,[[0,'#fff4c5'],[.5,trim],[1,el.dark]]),ink);glint(120,198,4,'#fff');
    g.strokeStyle='rgba(241,224,184,.9)';g.lineWidth=2;g.beginPath();g.moveTo(102,216);g.quadraticCurveTo(120,227,138,216);g.moveTo(97,229);g.lineTo(111,239);g.moveTo(143,229);g.lineTo(129,239);g.stroke();
    shape(() => { g.moveTo(70,153);g.quadraticCurveTo(78,140,98,147);g.lineTo(91,169);g.lineTo(68,170);g.closePath(); },grad(70,145,96,172,[[0,hero.acc||trim],[.45,'#fff0d4'],[1,deep]]),ink,5);
    shape(() => { g.moveTo(143,147);g.quadraticCurveTo(164,139,173,153);g.lineTo(174,171);g.lineTo(150,169);g.closePath(); },grad(149,144,174,174,[[0,'#fff0d6'],[.5,hero.acc||trim],[1,deep]]),ink,5);
    shape(() => { g.moveTo(65,169);g.quadraticCurveTo(56,184,70,194);g.lineTo(82,191);g.lineTo(87,171);g.closePath(); },grad(61,171,85,194,[[0,skin],[1,shade(skin,-20)]]),ink,4);
    shape(() => { g.moveTo(161,169);g.quadraticCurveTo(155,185,169,194);g.lineTo(181,188);g.lineTo(177,169);g.closePath(); },grad(159,170,181,194,[[0,skin],[1,shade(skin,-20)]]),ink,4);
    g.strokeStyle='#eddbad';g.lineWidth=3;g.beginPath();g.moveTo(70,184);g.lineTo(83,184);g.moveTo(162,184);g.lineTo(175,184);g.stroke();

    // Oversized, expressive face and layered fringe.
    shape(() => { g.moveTo(61,93);g.quadraticCurveTo(54,43,92,34);g.quadraticCurveTo(121,17,151,37);g.quadraticCurveTo(190,45,179,101);g.lineTo(168,138);g.quadraticCurveTo(153,163,120,164);g.quadraticCurveTo(86,162,70,139);g.closePath(); },grad(60,32,180,159,[[0,hairHi],[.27,hair],[.75,shade(hair,-35)],[1,hair]]),ink,8);
    g.beginPath();g.ellipse(120,100,53,60,0,0,Math.PI*2);g.fillStyle=grad(67,48,165,153,[[0,shade(skin,15)],[.42,skin],[.82,shade(skin,-3)],[1,shade(skin,-17)]]);g.fill();g.strokeStyle=shade(skin,-28);g.lineWidth=2;g.stroke();
    shape(() => { g.ellipse(67,105,11,16,-.2,0,Math.PI*2); },skin,ink,3);shape(() => { g.ellipse(173,105,11,16,.2,0,Math.PI*2); },skin,ink,3);
    g.fillStyle=rgba('#ed8f9c',.3);g.beginPath();g.ellipse(88,123,13,6,-.12,0,Math.PI*2);g.ellipse(152,123,13,6,.12,0,Math.PI*2);g.fill();
    for (const ex of [99,141]) {
      g.beginPath();g.ellipse(ex,105,13.5,17,0,0,Math.PI*2);g.fillStyle='#fffdf6';g.fill();g.strokeStyle=ink;g.lineWidth=3;g.stroke();
      const iris=g.createRadialGradient(ex-3,101,1,ex,108,12);iris.addColorStop(0,'#fff7db');iris.addColorStop(.28,el.hi);iris.addColorStop(.7,el.col);iris.addColorStop(1,el.dark);
      g.beginPath();g.ellipse(ex,108,8.5,12,0,0,Math.PI*2);g.fillStyle=iris;g.fill();g.beginPath();g.ellipse(ex,109,3.5,8,0,0,Math.PI*2);g.fillStyle='#181528';g.fill();dot(ex-3,103,3,'#fff');dot(ex+3,113,1.5,'rgba(255,255,255,.86)');
      g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.moveTo(ex-12,89);g.quadraticCurveTo(ex,85,ex+12,89);g.stroke();
    }
    shape(() => { g.moveTo(67,88);g.quadraticCurveTo(52,36,92,31);g.quadraticCurveTo(121,8,153,31);g.quadraticCurveTo(189,40,173,91);g.quadraticCurveTo(162,72,153,65);g.quadraticCurveTo(145,88,129,91);g.quadraticCurveTo(128,73,119,65);g.quadraticCurveTo(111,91,93,94);g.quadraticCurveTo(95,76,87,67);g.closePath(); },grad(76,24,164,95,[[0,hairHi],[.36,hair],[1,shade(hair,-36)]]),ink,6);
    g.strokeStyle=rgba(hairHi,.9);g.lineWidth=4;g.beginPath();g.moveTo(85,45);g.quadraticCurveTo(119,22,151,42);g.stroke();g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1.4;g.beginPath();g.moveTo(91,42);g.quadraticCurveTo(116,28,139,39);g.stroke();
    g.fillStyle=rgba(shade(skin,-24),.5);g.beginPath();g.ellipse(120,119,2.2,1.5,0,0,Math.PI*2);g.fill();g.strokeStyle='#a64d62';g.lineWidth=2.4;g.beginPath();g.moveTo(112,134);g.quadraticCurveTo(120,140,128,134);g.stroke();

    // Specific hat, ribbon, crest, ear, or mask cue gives every listed nation pair a different read.
    const hat=hero.hat||'';
    if (hat==='bard') {
      shape(() => {g.moveTo(68,49);g.quadraticCurveTo(82,33,119,36);g.lineTo(166,51);g.lineTo(157,58);g.lineTo(76,58);g.closePath();},grad(72,37,159,57,[[0,'#a1c979'],[.5,'#4f7754'],[1,'#315440']]),ink,5);
      shape(() => {g.moveTo(103,42);g.quadraticCurveTo(123,31,146,41);g.lineTo(142,49);g.lineTo(108,50);g.closePath();},'#43674e',ink,3);
      shape(() => {g.moveTo(151,46);g.quadraticCurveTo(176,18,184,33);g.quadraticCurveTo(171,50,151,46);g.closePath();},'#f3ead0',ink,3);glint(169,38,4,'#fff9de');
    } else if (hat==='flower') {
      shape(() => {g.moveTo(77,51);g.quadraticCurveTo(120,39,164,51);g.lineTo(158,58);g.lineTo(82,58);g.closePath();},grad(80,43,158,58,[[0,'#eff0cf'],[.55,'#d5dfaf'],[1,'#9bbd7d']]),ink,4);
      for (const [x,y,r] of [[91,44,8],[111,36,9],[132,41,8],[151,46,7]]) { dot(x,y,r,'#f4edc8',ink); dot(x,y,3,'#92c86c'); }
      g.strokeStyle='#72ae64';g.lineWidth=4;g.beginPath();g.moveTo(94,49);g.quadraticCurveTo(120,21,151,49);g.stroke();
    } else if (hat==='flame-crown') {
      shape(() => {g.moveTo(70,51);g.lineTo(81,31);g.lineTo(102,45);g.lineTo(119,17);g.lineTo(138,44);g.lineTo(160,27);g.lineTo(170,52);g.closePath();},grad(84,24,161,52,[[0,'#ffe28a'],[.42,'#e26943'],[1,'#9b3b35']]),ink,5);
      g.strokeStyle='#ffd775';g.lineWidth=4;g.beginPath();g.moveTo(81,48);g.lineTo(160,48);g.stroke();glint(120,31,6,'#fff3be');
    } else if (hat==='snow-crown') {
      shape(() => {g.moveTo(72,52);g.lineTo(84,25);g.lineTo(104,45);g.lineTo(120,13);g.lineTo(139,44);g.lineTo(160,24);g.lineTo(169,52);g.closePath();},grad(82,19,160,53,[[0,'#ffffff'],[.4,'#b6d7e8'],[1,'#526982']]),ink,5);
      g.strokeStyle='#d8f6ff';g.lineWidth=4;g.beginPath();g.moveTo(81,48);g.lineTo(160,48);g.stroke();glint(120,29,6,'#fff');
    } else if (hat==='witch'||hat==='astrologer') {
      const col=hat==='witch'?'#44276c':'#32315d';
      shape(() => {g.moveTo(72,47);g.quadraticCurveTo(78,29,113,31);g.lineTo(160,48);g.closePath();},col,ink,5);
      shape(() => {g.moveTo(111,37);g.lineTo(132,-1);g.quadraticCurveTo(140,25,157,37);g.closePath();},grad(121,0,153,39,[[0,hairHi],[.4,col],[1,shade(col,-24)]]),ink,5);
      g.strokeStyle=trim;g.lineWidth=5;g.beginPath();g.moveTo(82,42);g.quadraticCurveTo(118,51,153,43);g.stroke();glint(138,27,6,'#fff1b8');
    } else if (hat==='top-hat') {
      shape(() => {g.moveTo(69,46);g.quadraticCurveTo(120,37,170,47);g.lineTo(165,55);g.lineTo(75,55);g.closePath();},'#1e293c',ink,4);
      shape(() => {g.moveTo(89,46);g.lineTo(96,9);g.quadraticCurveTo(120,0,145,9);g.lineTo(152,46);g.closePath();},grad(94,10,149,45,[[0,'#415876'],[.5,'#24344e'],[1,'#162338']]),ink,5);g.fillStyle=trim;g.fillRect(96,36,49,7);glint(132,20,4,'#fff4c5');
    } else if (hat==='cat-ear'||hat==='ears'||hat==='fox') {
      const col=hat==='fox'?'#e2bc8b':(hat==='ears'?shade(hair,18):'#425775');
      shape(() => {g.moveTo(77,54);g.lineTo(65,8);g.quadraticCurveTo(93,22,100,48);g.closePath();},col,ink,5);shape(() => {g.moveTo(143,48);g.quadraticCurveTo(152,20,181,8);g.lineTo(165,57);g.closePath();},col,ink,5);
      g.fillStyle=rgba(trim,.88);g.beginPath();g.moveTo(78,42);g.lineTo(72,19);g.lineTo(91,42);g.moveTo(153,42);g.lineTo(173,19);g.lineTo(162,47);g.fill();
    } else if (hat==='white-horn'||hat==='abyss') {
      shape(() => {g.moveTo(77,57);g.quadraticCurveTo(52,34,57,9);g.quadraticCurveTo(75,28,91,43);g.closePath();},'#f5f2ec',ink,5);shape(() => {g.moveTo(151,45);g.quadraticCurveTo(166,18,188,9);g.quadraticCurveTo(191,38,164,59);g.closePath();},'#edf4f7',ink,5);
      g.strokeStyle=hat==='abyss'?'#9cecff':'#c74b5a';g.lineWidth=5;g.beginPath();g.moveTo(72,27);g.quadraticCurveTo(81,39,87,46);g.moveTo(169,29);g.lineTo(158,47);g.stroke();
    } else if (hat==='shark-fin') {
      shape(() => {g.moveTo(102,42);g.lineTo(120,1);g.lineTo(140,42);g.closePath();},grad(106,4,138,43,[[0,'#b0f4ee'],[.45,'#39aeba'],[1,'#1f5d70']]),ink,5);g.strokeStyle='#e6b06a';g.lineWidth=4;g.beginPath();g.arc(85,58,15,3.6,6.1);g.stroke();glint(156,66,5,'#f8e09a');
    } else if (hat==='roller') {
      shape(() => {g.moveTo(76,43);g.quadraticCurveTo(120,27,164,43);g.lineTo(161,53);g.lineTo(79,53);g.closePath();},'#263940',ink,4);g.fillStyle='#e3b955';g.fillRect(86,38,67,7);dot(93,47,7,'#62c9c1',ink);dot(151,47,7,'#e7a75f',ink);
    } else if (hat==='talisman') {
      shape(() => {g.moveTo(111,45);g.lineTo(128,45);g.lineTo(126,83);g.lineTo(117,88);g.closePath();},'#fff5db','#76513f',2);g.fillStyle='#b94350';g.font='bold 17px Georgia,serif';g.textAlign='center';g.fillText('✦',120,73);
    } else if (hat==='eyepatch') {
      g.fillStyle='#171725';g.beginPath();g.moveTo(126,94);g.lineTo(154,91);g.lineTo(156,113);g.lineTo(126,115);g.closePath();g.fill();g.strokeStyle='#e7e0cc';g.lineWidth=3;g.beginPath();g.moveTo(123,95);g.lineTo(157,92);g.stroke();
    } else if (['ribbon','firework','buns'].includes(hat)) {
      const col=hat==='firework'?'#e98d50':'#bb3645';shape(() => {g.moveTo(78,55);g.quadraticCurveTo(57,42,62,28);g.quadraticCurveTo(82,34,90,53);g.closePath();},col,ink,3);shape(() => {g.moveTo(89,52);g.quadraticCurveTo(105,31,117,34);g.quadraticCurveTo(112,53,96,61);g.closePath();},shade(col,15),ink,3);dot(91,55,5,'#f9db8a',ink);if(hat==='firework'){glint(163,31,8,'#ffe57d');glint(181,49,5,'#ff9270');}
    } else if (['headband','scarf','maple','harbinger','mane'].includes(hat)) {
      g.strokeStyle=hat==='scarf'?'#f2ead8':trim;g.lineWidth=6;g.beginPath();g.moveTo(72,52);g.quadraticCurveTo(120,67,169,51);g.stroke();g.strokeStyle='rgba(255,247,215,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(76,50);g.quadraticCurveTo(120,62,165,49);g.stroke();
      if(hat==='maple'){shape(()=>{g.moveTo(157,47);g.quadraticCurveTo(178,24,189,42);g.quadraticCurveTo(174,60,157,47);},'#b3423d',ink,3);glint(174,44,4,'#ffe7a9');}if(hat==='harbinger'){dot(160,59,8,'#b84050',ink);glint(160,59,4,'#f8dda0');}
    } else if (hat==='ponytail') { dot(158,53,8,trim,ink);glint(158,53,4,'#fff5c8'); }

    // Fine seams and highlights make the outfit read at small-card scale.
    g.strokeStyle=rgba(el.hi,.86);g.lineWidth=2;g.beginPath();g.moveTo(75,202);g.quadraticCurveTo(88,210,98,205);g.moveTo(164,203);g.quadraticCurveTo(152,212,143,205);g.stroke();
    glint(55+(hero.id.length*7%24),218,5,el.hi);
    return canvas;
  }

  function bakeHeroPoster(hero, model) {
    const [c, g] = mkCanvas(240, 320);
    const el = ELEM[hero.elem] || ELEM.anemo, rare = hero.star >= 5, base = rare ? '#0d1427' : '#11172d';
    g.imageSmoothingEnabled = true; g.fillStyle = base; g.fillRect(0,0,240,320);
    const glow = g.createRadialGradient(123,136,8,123,136,205); glow.addColorStop(0,shade(el.dark,20)); glow.addColorStop(.38,el.dark); glow.addColorStop(1,base); g.fillStyle=glow;g.fillRect(0,0,240,320);
    g.save();g.translate(120,145);g.rotate(.18);g.fillStyle=rgbaPoster(el.col,.13);g.beginPath();g.moveTo(0,-132);g.lineTo(94,-46);g.lineTo(111,53);g.lineTo(0,125);g.lineTo(-110,53);g.lineTo(-91,-45);g.closePath();g.fill();g.strokeStyle=rare?'rgba(255,224,147,.72)':rgbaPoster(el.hi,.58);g.lineWidth=1.4;g.stroke();g.strokeStyle='rgba(233,240,255,.25)';g.lineWidth=1;g.beginPath();g.ellipse(0,0,102,136,0,0,Math.PI*2);g.stroke();g.setLineDash([3,8]);g.strokeStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(0,0,117,149,0,0,Math.PI*2);g.stroke();g.setLineDash([]);g.restore();
    for(let i=0;i<34;i++){const x=(i*71+hero.name.length*17)%236,y=(i*53+hero.star*23)%296,size=i%9===0?3:(i%3===0?2:1);g.fillStyle=i%3?'rgba(220,236,255,.8)':rgbaPoster(el.hi,.9);g.fillRect(x,y,size,i%7===0?size+2:size);}
    const horizon=g.createLinearGradient(0,218,0,320);horizon.addColorStop(0,'rgba(10,15,30,0)');horizon.addColorStop(.55,'rgba(9,13,27,.45)');horizon.addColorStop(1,'rgba(5,9,21,.95)');g.fillStyle=horizon;g.fillRect(0,205,240,115);
    g.fillStyle='rgba(5,8,18,.35)';g.beginPath();g.ellipse(120,298,67,9,0,0,Math.PI*2);g.fill();if(model)g.drawImage(model,0,10,240,300);
    g.strokeStyle=rare?'rgba(255,225,151,.94)':rgbaPoster(el.hi,.78);g.lineWidth=2;g.strokeRect(9,9,222,302);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1;g.strokeRect(14,14,212,292);g.fillStyle=rare?'#f9df83':el.hi;g.fillRect(22,20,34,2);g.fillRect(184,20,34,2);g.fillRect(22,298,196,2);g.fillStyle=el.col;g.fillRect(35,303,170,1);
    g.fillStyle=rare?'#fff0c2':'#e8f1ff';for(const [x,y] of [[29,55],[211,81],[36,258],[198,243]]){g.beginPath();g.moveTo(x,y-5);g.lineTo(x+2,y-1);g.lineTo(x+6,y);g.lineTo(x+2,y+2);g.lineTo(x,y+6);g.lineTo(x-2,y+2);g.lineTo(x-6,y);g.lineTo(x-2,y-1);g.closePath();g.fill();}
    return c;
  }

  function rgbaPoster(color, alpha) {
    const raw=String(color||'#fff').replace('#',''), normalized=raw.length===3?raw.split('').map((v)=>v+v).join(''):raw, n=parseInt(normalized,16)||0xffffff;
    return `rgba(${n>>16&255},${n>>8&255},${n&255},${alpha})`;
  }

  function bakeRegionTile(region) {
    const [c, g] = mkCanvas(192, 192);
    const seed = region.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 11);
    const next = (() => { let n = seed; return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; })();
    px(g, 0, 0, 192, 192, region.base);
    // Irregular, hand-stepped color clumps replace the obvious checkerboard tile grid.
    for (let i = 0; i < 26; i++) {
      const x = 3 + Math.floor(next() * 148), y = 3 + Math.floor(next() * 148);
      const w = 12 + Math.floor(next() * 29), h = 6 + Math.floor(next() * 17);
      const tone = i % 3 === 0 ? shade(region.base, -8) : shade(region.base, i % 2 ? 7 : 3);
      px(g, x + 3, y, w - 6, h, tone); px(g, x, y + 2, w, h - 4, tone);
      if (region.id === 'fontaine' && i % 4 === 0) px(g, x + 3, y + h, w - 8, 2, '#b5f0e6');
      if (region.id === 'abyss' && i % 4 === 0) px(g, x + w / 2, y + h / 2, 2, 11, '#756bb6');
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
    } else if (region.id === 'celestia') {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 180), y = Math.floor(next() * 180); px(g, x, y, 2, 10, '#7b6b96'); px(g, x - 3, y, 8, 2, '#fff2cc'); px(g, x + 2, y + 4, 3, 3, '#c5efff'); }
    } else if (region.id === 'khaenriah') {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 178), y = Math.floor(next() * 178); px(g, x, y, 10, 3, '#192536'); px(g, x + 2, y + 4, 6, 2, '#d5b56d'); px(g, x + 4, y + 6, 2, 4, '#6e7890'); }
    } else if (region.id === 'liyue') {
      for (let i = 0; i < 9; i++) { const x = Math.floor(next() * 176), y = Math.floor(next() * 176); px(g, x, y, 10, 5, '#8d7255'); px(g, x + 2, y - 2, 6, 3, '#d1b071'); }
    } else {
      for (let i = 0; i < 10; i++) { const x = Math.floor(next() * 180), y = Math.floor(next() * 180); px(g, x, y, 3, 3, '#fff4c2'); px(g, x + 1, y - 1, 1, 5, '#ffffff'); }
    }
    return c;
  }

  function bakeBoss(region, frame) {
    const [c, g] = mkCanvas(64, 64);
    const base = region.bossShape === 'dragon' ? '#29394c' : region.bossShape === 'geovishap' ? '#684e36' : region.bossShape === 'thunder' ? '#35294f' : region.bossShape === 'crab' ? '#573b38' : region.bossShape === 'jungle' ? '#284b38' : region.bossShape === 'volcano' ? '#4f2d30' : region.bossShape === 'frost' ? '#3b536d' : region.bossShape === 'celestia' ? '#554970' : region.bossShape === 'ruin' ? '#252e40' : '#211c43';
    const mid = region.bossShape === 'dragon' ? '#52758c' : region.bossShape === 'geovishap' ? '#ba8848' : region.bossShape === 'thunder' ? '#8c56c9' : region.bossShape === 'crab' ? '#d77a4f' : region.bossShape === 'jungle' ? '#58a253' : region.bossShape === 'volcano' ? '#d75d34' : region.bossShape === 'frost' ? '#89b7d5' : region.bossShape === 'celestia' ? '#c6aee6' : region.bossShape === 'ruin' ? '#6b7484' : '#6256a5';
    const glow = region.bossShape === 'dragon' ? '#91e3dd' : region.bossShape === 'geovishap' ? '#f5d07b' : region.bossShape === 'thunder' ? '#e7a6ff' : region.bossShape === 'crab' ? '#ffe1a2' : region.bossShape === 'jungle' ? '#d2f76b' : region.bossShape === 'volcano' ? '#ffe169' : region.bossShape === 'frost' ? '#e2fbff' : region.bossShape === 'celestia' ? '#fff0bd' : region.bossShape === 'ruin' ? '#e3c36f' : '#b9d3ff';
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
    } else if (region.bossShape === 'jungle') {
      px(g, 3, 18 + step, 17, 23, base); px(g, 44, 18 - step, 17, 23, base);
      px(g, 5, 15 + step, 14, 13, mid); px(g, 46, 15 - step, 13, 13, mid);
      px(g, 10, 8, 7, 12, '#73b74c'); px(g, 47, 8, 7, 12, '#73b74c');
      px(g, 8, 5, 6, 7, glow); px(g, 50, 5, 6, 7, glow);
    } else if (region.bossShape === 'volcano') {
      px(g, 2, 23 + step, 16, 17, base); px(g, 46, 23 - step, 16, 17, base);
      px(g, 3, 17 + step, 14, 7, '#8b3a32'); px(g, 47, 17 - step, 14, 7, '#8b3a32');
      px(g, 7, 12, 8, 8, mid); px(g, 49, 12, 8, 8, mid);
      px(g, 8, 8, 6, 6, glow); px(g, 50, 8, 6, 6, glow);
    } else if (region.bossShape === 'frost') {
      px(g, 4, 19 + step, 16, 22, base); px(g, 44, 19 - step, 16, 22, base);
      px(g, 7, 15 + step, 13, 13, mid); px(g, 44, 15 - step, 13, 13, mid);
      polygon(g, [[7, 22 + step], [13, 6 + step], [19, 24 + step]], '#a6d7ea');
      polygon(g, [[45, 24 - step], [51, 5 - step], [58, 22 - step]], '#a6d7ea');
    } else if (region.bossShape === 'celestia') {
      polygon(g, [[2, 34 + step], [6, 10 + step], [24, 20 + step], [19, 43 + step]], mid);
      polygon(g, [[62, 33 - step], [57, 9 - step], [40, 19 - step], [45, 43 - step]], mid);
      px(g, 8, 16 + step, 9, 18, glow); px(g, 48, 15 - step, 9, 18, glow);
    } else if (region.bossShape === 'ruin') {
      px(g, 2, 22 + step, 17, 19, base); px(g, 45, 22 - step, 17, 19, base);
      px(g, 5, 17 + step, 14, 11, '#536174'); px(g, 46, 17 - step, 14, 11, '#536174');
      px(g, 6, 12, 9, 7, glow); px(g, 49, 12, 9, 7, glow);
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
    } else if (region.bossShape === 'jungle') {
      polygon(g, [[18, 17], [20, 1], [27, 12], [32, 0], [36, 14], [45, 5], [43, 19]], '#3f6b42');
      px(g, 21, 5, 3, 9, '#ade665'); px(g, 32, 4, 3, 10, '#d9f58a'); px(g, 39, 8, 3, 8, '#8ed15a');
    } else if (region.bossShape === 'volcano') {
      polygon(g, [[18, 19], [19, 3], [26, 13], [30, 2], [35, 13], [43, 4], [44, 20]], '#703738');
      px(g, 22, 5, 3, 9, '#f27435'); px(g, 31, 4, 3, 10, '#ffe169'); px(g, 39, 7, 3, 9, '#e65b30');
    } else if (region.bossShape === 'frost') {
      polygon(g, [[18, 19], [21, 2], [27, 16], [32, 0], [37, 16], [43, 3], [45, 20]], '#425b76');
      px(g, 22, 5, 3, 9, '#defbff'); px(g, 31, 3, 3, 12, '#ffffff'); px(g, 40, 7, 3, 8, '#b2e9f4');
    } else if (region.bossShape === 'celestia') {
      polygon(g, [[17, 18], [20, 1], [27, 12], [32, 0], [37, 12], [44, 1], [47, 19]], '#9c83bd');
      px(g, 21, 4, 3, 10, '#fff6da'); px(g, 31, 3, 3, 11, '#ffffff'); px(g, 41, 4, 3, 10, '#ffe8a7');
    } else if (region.bossShape === 'ruin') {
      px(g, 18, 7, 10, 10, '#303c50'); px(g, 36, 7, 10, 10, '#303c50');
      px(g, 20, 4, 5, 12, '#d7b86e'); px(g, 39, 4, 5, 12, '#d7b86e');
      px(g, 29, 3, 6, 13, '#9f8b5c');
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
    heroes: {}, heroModels: {}, paimon: [bakePaimon(0), bakePaimon(1)], slimes: {},
    hili: [bakeHili('norm', 0), bakeHili('norm', 1)], hiliF: null,
    bomb: [bakeHili('bomb', 0), bakeHili('bomb', 1)], bombF: null,
    mita: [bakeHili('mita', 0), bakeHili('mita', 1)], mitaF: null,
    herald: [bakeHili('herald', 0), bakeHili('herald', 1)], heraldF: null,
    bosses: {}, regions: {}, regionScenes: {}, worldMap: bakeWorldMap(), weapons: {}, weaponPosters: {}, heroPosters: {}, icons: {}, meadow: null
  };
  HEROES.forEach((h) => {
    SPRITES.heroes[h.id] = [bakeHero(h, 0), bakeHero(h, 1)];
    SPRITES.heroModels[h.id] = bakeHeroModel(h);
    SPRITES.heroPosters[h.id] = bakeHeroPoster(h, SPRITES.heroModels[h.id]);
  });
  WEAPONS.forEach((w) => {
    SPRITES.weapons[w.id] = bakeWeaponSprite(w);
    SPRITES.weaponPosters[w.id] = bakeWeaponPoster(w, SPRITES.weapons[w.id]);
  });
  ['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro'].forEach((k) => {
    const f0 = bakeSlime(k, 0), f1 = bakeSlime(k, 1);
    SPRITES.slimes[k] = [f0, f1, flashCopy(f0)];
  });
  REGIONS.forEach((r) => {
    SPRITES.regions[r.id] = bakeRegionTile(r);
    SPRITES.regionScenes[r.id] = bakeRegionScene(r);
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
    subtitle: 'PIXEL ADVENTURE · EXPLORE THE SEVEN NATIONS · BUILD YOUR PARTY',
    backLabel: 'BACK TO GENSHIN',
    loadingLabel: 'LOADING PAIMON QUEST...',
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
                <div class="mg-pq-stat" data-p-stat="level">LV <strong data-p="lv">1/8</strong></div>
                <div class="mg-pq-stat" data-p-stat="wave">WAVE <strong data-p="wave">1/4</strong></div>
                <div class="mg-pq-stat" data-p-stat="score">SCORE <strong data-p="score">0</strong></div>
                <div class="mg-pq-stat" data-p-stat="ko">KO <strong data-p="ko">0</strong></div>
                <div class="mg-pq-stat" data-p-stat="primos">PRIMOS <strong data-p="primos">${progress.primos.toLocaleString()}</strong></div>
              </div>
              <div class="mg-pq-cluster">
                <button type="button" class="mg-pq-lvpill" data-p="lvbtn" hidden>LEVEL UP! [TAB]</button>
                <div class="mg-pq-stat" data-p-stat="time">TIME <strong data-p="time">0:00</strong></div>
                <button type="button" class="mg-pq-pausebtn" data-p="mapbtn">MAP [M]</button>
                <button type="button" class="mg-pq-pausebtn" data-p="setbtn">SETTINGS</button>
                <button type="button" class="mg-pq-pausebtn" data-p="pausebtn">PAUSE [P]</button>
              </div>
            </div>
            <div class="mg-pq-party-hud" data-p="party-hud" aria-label="Party members. Press 1 to 4 to switch"></div>
            <div class="mg-pq-explore-objective" data-p="objective" aria-live="polite"><div class="mg-pq-explore-objective__copy"><span><b>REGIONAL SIGILS</b><i data-p="sigils">0 / 3</i></span><small data-p="sigil-distance">Find the nearest beacon</small><div class="mg-pq-explore-objective__track"><i data-p="sigil-fill"></i></div></div><span class="mg-pq-sigil-compass" data-p="sigil-compass" aria-label="Direction to the nearest regional sigil"><i data-p="sigil-arrow">▲</i><small>SEEK</small></span></div>
            <div class="mg-pq-bossbar" data-p="boss" hidden>
              <canvas class="mg-pq-bossbar__ico" width="64" height="64" data-p="bico"></canvas>
              <div class="mg-pq-bossbar__body"><div class="mg-pq-bossbar__head"><span data-p="bname">BOSS</span><span data-p="bhp">100%</span></div>
              <div class="mg-pq-bossbar__track"><i data-p="bfill" style="width:100%"></i></div></div>
            </div>
            <div class="mg-pq-paimon-tip" data-p="tip" role="status" aria-live="polite" aria-atomic="true">
              <canvas class="mg-pq-paimon-tip__avatar" width="32" height="32" data-p="tip-avatar" aria-hidden="true"></canvas>
              <span class="mg-pq-paimon-tip__copy"><b>PAIMON</b><i data-p="tip-text"></i></span>
              <span class="mg-pq-paimon-tip__sigil" aria-hidden="true">✦</span>
            </div>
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
      let selectedRegionView = activeRegion.id;
      let regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');

      let W = 1280, H = 720, destroyed = false, rafId = 0, lastTs = performance.now();
      let screen = 'title'; // title, region, party, upgrade, roster, wish, play, draft, pause, settings, over
      let prevScreen = 'title';
      let heroIdx = Math.max(0, HEROES.findIndex((h) => h.id === progress.selectedHero));
      let wishBanner = 'limited';
      let wishReturn = 'title';
      let rosterReturn = 'title';
      let partyReturn = 'title';
      let upgradeReturn = 'title';
      let mapOrigin = 'title';
      let inventoryReturn = 'title';
      let inventoryTab = 'weapons';
      let weaponFilter = 'all';
      let partyNationFilter = 'all';
      let wishRaf = 0;
      let wishTimer = 0;
      let materialSaveTimer = 0;

      // Simulation state (zero DOM nodes per enemy!)
      let player = null;
      let enemies = [], projs = [], gems = [], chests = [], zones = [], floats = [], sparks = [], turrets = [], fieldSigils = [];
      let sigilsFoundThisRun = 0;
      let builds = {}, pendingLevels = 0, draftChoices = [];
      let elapsed = 0, animT = 0, spawnCd = 0, chestCd = 16, score = 0, kills = 0, reactions = 0, wave = 1;
      let runMode = 'expedition', bossSpawned = false;
      let autoDumptyCd = 0, autoRainCd = 0, autoOzCd = 0, autoFrostCd = 0, autoWindCd = 0;
      let paimonTipTimer = 0, nextTipCd = 14, shakeT = 0, hudAcc = 0;
      let mouseX = 640, mouseY = 360, mouseDown = false;
      const keys = Object.create(null);
      const tDir = { u: false, d: false, l: false, r: false };
      const WORLD_R = 1400;
      let fences = [], props = [], groundFeatures = [], shrine = { x: 260, y: -180, cd: 0 };
      let regionWeather = [];
      const isUnlocked = (id) => progress.unlocked.includes(id);
      const constellationLevel = (id = hero().id) => Math.max(0, Math.min(6, Math.floor(Number(progress.constellations[id]) || 0)));
      const saveProgress = () => saveProgressData(progress);
      const saveProgressSoon = () => {
        clearTimeout(materialSaveTimer);
        materialSaveTimer = setTimeout(saveProgress, 350);
      };
      const saveSelection = () => {
        const id = hero().id;
        if (!progress.party.includes(id)) { if (progress.party.length < 4) progress.party.push(id); else progress.party[3] = id; }
        progress.selectedHero = id; progress.selectedRegion = activeRegion.id; saveProgress();
      };
      const weaponRefinement = (id) => Math.max(1, Math.min(5, Number(progress.weaponRefinements[id]) || 1));
      const weaponLevel = (id) => Math.max(1, Math.min(40, Number(progress.weaponLevels[id]) || 1));
      const characterLevel = (id) => Math.max(1, Math.min(40, Number(progress.heroLevels[id]) || 1));
      const equippedWeapon = (heroId = hero().id) => WEAPON_BY_ID[progress.equippedWeapons[heroId]] || null;
      const weaponRarityColor = (star) => star >= 5 ? '#f6c84e' : (star === 4 ? '#c39aff' : '#92c9ff');

      function hero() { return HEROES[heroIdx] || HEROES[0]; }
      function runMaxWaves() { return runMode === 'domain' ? 3 : activeRegion.maxWaves; }

      function heroMaxHp(h) {
        const weapon = equippedWeapon(h.id);
        const hpBonus = weapon && weapon.stat === 'HP' ? .12 + (weaponRefinement(weapon.id) - 1) * .015 : 0;
        const constBonus = constellationLevel(h.id) * .045;
        const levelBonus = (characterLevel(h.id) - 1) * .035;
        return Math.round(h.hp * (1 + constBonus + hpBonus) * (1 + levelBonus));
      }

      function syncActiveHeroHud() {
        const h = hero();
        const icon = q('hico'); const iconG = icon.getContext('2d');
        iconG.imageSmoothingEnabled = false; iconG.clearRect(0, 0, icon.width, icon.height);
        iconG.drawImage(SPRITES.heroes[h.id][0], 0, 0);
        q('nm-na').textContent = h.na.name; q('nm-ca').textContent = h.ca.name;
        q('nm-es').textContent = h.es.name; q('nm-eb').textContent = h.eb.name;
      }

      function switchPartySlot(slot) {
        const id = progress.party[slot];
        const idx = HEROES.findIndex((h) => h.id === id);
        if (idx < 0 || !isUnlocked(id)) return;
        if (heroIdx === idx && player) return;
        heroIdx = idx; progress.selectedHero = id; saveProgress();
        if (player) {
          const healthRatio = Math.max(.08, player.hp / Math.max(1, player.maxHp));
          player.maxHp = heroMaxHp(hero()); player.hp = Math.min(player.maxHp, Math.round(player.maxHp * healthRatio));
          player.cdNa = 0; player.cdCa = Math.min(player.cdCa, .35); player.cdEs = Math.min(player.cdEs, .35);
          syncActiveHeroHud(); syncHud();
          addFloat(player.x, player.y - 44, `${hero().name.toUpperCase()} · SWITCH IN`, ELEM[hero().elem].hi, 'react');
          audio.sfx(570 + idx * 18, .09, 'triangle', .11, 880);
        } else {
          renderParty();
        }
      }

      function syncPartyHud() {
        const host = q('party-hud');
        host.replaceChildren();
        progress.party.slice(0, 4).forEach((id, slot) => {
          const h = HEROES.find((candidate) => candidate.id === id);
          if (!h) return;
          const button = document.createElement('button');
          button.type = 'button'; button.className = `mg-pq-party-chip ${h.id === hero().id ? 'is-active' : ''}`;
          button.dataset.partySlot = String(slot); button.title = `Switch to ${h.name} · key ${slot + 1}`;
          button.setAttribute('aria-label', `Switch to ${h.name}, party slot ${slot + 1}`);
          const canvas = document.createElement('canvas'); canvas.width = 32; canvas.height = 36; canvas.setAttribute('aria-hidden', 'true');
          canvas.getContext('2d').drawImage(SPRITES.heroes[h.id][0], 0, 0);
          const key = document.createElement('b'); key.textContent = String(slot + 1);
          const name = document.createElement('span'); name.textContent = h.name;
          button.append(canvas, key, name); button.onclick = () => switchPartySlot(slot); host.appendChild(button);
        });
        host.hidden = progress.party.length < 2;
      }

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
        const copy = q('tip-text');
        if (!el || !copy) return;
        copy.textContent = `“${txt}”`;
        el.setAttribute('aria-label', `Paimon says: ${txt}`);
        el.classList.add('is-show');
        clearTimeout(paimonTipTimer);
        paimonTipTimer = setTimeout(() => el.classList.remove('is-show'), 3200);
      }

      function initFences() {
        fences = []; props = []; groundFeatures = [];
        const featureBanks = {
          mondstadt: [{ x: -500, y: 210 }, { x: 520, y: -250 }],
          liyue: [{ x: -510, y: 210 }, { x: 535, y: -250 }],
          inazuma: [{ x: -510, y: 210 }, { x: 525, y: -250 }],
          sumeru: [{ x: -470, y: 230 }, { x: 485, y: -280 }],
          fontaine: [{ x: -510, y: 210 }, { x: 535, y: -250 }],
          natlan: [{ x: -475, y: 230 }, { x: 490, y: -280 }],
          snezhnaya: [{ x: -500, y: 210 }, { x: 520, y: -250 }],
          abyss: [{ x: -500, y: 210 }, { x: 520, y: -250 }]
        };
        groundFeatures = (featureBanks[activeRegion.id] || []).map((feature, i) => ({ ...feature, seed: 3100 + i * 37 }));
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
        for (let i = 0; i < 30; i++) {
          const a = i * 2.399963229728653 + .72;
          const r = 220 + (i % 7) * 126;
          props.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, kind: 6, seed: 2000 + i });
        }
        const landmarks = {
          mondstadt: { x: -330, y: -150 }, liyue: { x: 340, y: -170 },
          inazuma: { x: 360, y: 215 }, sumeru: { x: -360, y: -190 },
          fontaine: { x: -355, y: 205 }, natlan: { x: 365, y: -190 },
          snezhnaya: { x: -340, y: 170 }, abyss: { x: -260, y: -180 }
        };
        const landmark = landmarks[activeRegion.id];
        if (landmark) props.push({ ...landmark, kind: 5, seed: 1001 });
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
        q('xp').style.width = `${player.lv >= activeRegion.maxLevel ? 100 : Math.min(100, (player.xp / player.xpNeed) * 100).toFixed(1)}%`;
        q('lv').textContent = `${player.lv}/${activeRegion.maxLevel}`;
        q('wave').textContent = `${wave}/${runMaxWaves()}`;
        q('score').textContent = Math.round(score).toLocaleString();
        q('ko').textContent = kills;
        q('primos').textContent = progress.primos.toLocaleString();
        q('sigils').textContent = `${sigilsFoundThisRun} / 3`;
        q('sigil-fill').style.width = `${Math.min(100, sigilsFoundThisRun / 3 * 100)}%`;
        q('objective').classList.toggle('is-complete', sigilsFoundThisRun >= 3);
        const nearestSigil = fieldSigils.reduce((nearest, sigil) => {
          const distance = Math.hypot(player.x - sigil.x, player.y - sigil.y);
          return !nearest || distance < nearest.distance ? { sigil, distance } : nearest;
        }, null);
        const compass = q('sigil-compass');
        if (nearestSigil) {
          const dx = nearestSigil.sigil.x - player.x, dy = nearestSigil.sigil.y - player.y;
          q('sigil-arrow').style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
          q('sigil-distance').textContent = `Nearest beacon · ${Math.round(nearestSigil.distance / 10) * 10}m`;
          compass.classList.remove('is-complete');
        } else {
          q('sigil-distance').textContent = 'All three beacons surveyed';
          compass.classList.add('is-complete');
        }
        q('party-hud').querySelectorAll('[data-party-slot]').forEach((button) => button.classList.toggle('is-active', progress.party[Number(button.dataset.partySlot)] === h.id));
        const m = Math.floor(elapsed / 60), s = Math.floor(elapsed % 60);
        q('time').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
        q('lvbtn').hidden = pendingLevels <= 0;
        if (pendingLevels > 0) q('lvbtn').textContent = `BUILD UP (${pendingLevels}) [TAB]`;

        const cdMult = cooldownMultiplier();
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
          q('bname').textContent = `${activeRegion.name.toUpperCase()} · ${boss.bossName} · PHASE ${boss.phase}`;
          const bi = q('bico'); const big = bi.getContext('2d'); big.imageSmoothingEnabled = false; big.clearRect(0, 0, 64, 64); big.drawImage(SPRITES.bosses[activeRegion.id][(animT * 5) & 1], 0, 0);
          const bp = Math.max(0, (boss.hp / boss.maxHp) * 100);
          q('bhp').textContent = `${Math.ceil(bp)}%`;
          q('bfill').style.width = `${bp.toFixed(1)}%`;
        } else {
          bb.hidden = true;
        }
      }

      // ── Overlays: Title (image-258), Roster (image-253), Build (image-255), Settings (image-259)
      function posterMarkup(kind, id, cls = '') {
        const isHero = kind === 'hero';
        const safeId = String(id).replace(/[^a-z0-9-]/gi, '');
        return `<canvas class="mg-pq-generated-art ${cls}" width="${isHero ? 240 : 192}" height="320" data-pq-poster="${isHero ? 'hero' : 'weapon'}" data-pq-poster-id="${safeId}" aria-hidden="true"></canvas>`;
      }

      function heroFigureMarkup(id, cls = '') {
        const safeId = String(id).replace(/[^a-z0-9-]/gi, '');
        return `<canvas class="mg-pq-pixel-figure ${cls}" width="240" height="300" data-pq-hero-model="${safeId}" aria-hidden="true"></canvas>`;
      }

      function paimonFigureMarkup(cls = '') {
        return `<canvas class="mg-pq-pixel-figure ${cls}" width="32" height="32" data-pq-paimon-figure aria-hidden="true"></canvas>`;
      }

      function wirePixelFigures(root = ovEl) {
        root.querySelectorAll('canvas[data-pq-hero-model]:not([data-pq-hero-model-wired])').forEach((canvas) => {
          const model = SPRITES.heroModels[canvas.dataset.pqHeroModel];
          if (!model) return;
          const cg = canvas.getContext('2d');
          if (!cg) return;
          cg.imageSmoothingEnabled = true;
          cg.drawImage(model, 0, 0);
          canvas.dataset.pqHeroModelWired = '1';
        });
        root.querySelectorAll('canvas[data-pq-paimon-figure]:not([data-pq-paimon-figure-wired])').forEach((canvas) => {
          const cg = canvas.getContext('2d');
          if (!cg) return;
          cg.imageSmoothingEnabled = false;
          cg.drawImage(SPRITES.paimon[0], 0, 0);
          canvas.dataset.pqPaimonFigureWired = '1';
        });
      }

      function wireGeneratedArt(root = ovEl) {
          root.querySelectorAll('canvas[data-pq-poster]:not([data-pq-poster-wired])').forEach((canvas) => {
          const isHero = canvas.dataset.pqPoster === 'hero';
          const posters = isHero ? SPRITES.heroPosters : SPRITES.weaponPosters;
          const poster = posters[canvas.dataset.pqPosterId];
          const cg = canvas.getContext('2d');
          if (!poster || !cg) return;
          cg.imageSmoothingEnabled = isHero;
          cg.clearRect(0, 0, canvas.width, canvas.height);
          cg.drawImage(poster, 0, 0, canvas.width, canvas.height);
          canvas.dataset.pqPosterWired = '1';
        });
      }

      function exportSave() {
        const blob = new Blob([JSON.stringify({ app: 'Paimon Quest', version: 6, exportedAt: new Date().toISOString(), progress }, null, 2)], { type: 'application/json' });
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
          progress.weaponPity = Math.max(0, Math.min(79, Math.floor(Number(src.weaponPity) || 0)));
          progress.weaponFourPity = Math.max(0, Math.min(9, Math.floor(Number(src.weaponFourPity) || 0)));
          progress.guaranteedLimited = !!src.guaranteedLimited;
          progress.guaranteedWeapon = !!src.guaranteedWeapon;
          progress.weaponTarget = WEAPON_FEATURED_IDS.includes(src.weaponTarget) ? src.weaponTarget : 'azurelight';
          const rawWeapons = src.weaponInventory && typeof src.weaponInventory === 'object' ? src.weaponInventory : {};
          progress.weaponInventory = {};
          Object.keys(rawWeapons).forEach((id) => { if (Object.prototype.hasOwnProperty.call(WEAPON_BY_ID, id)) progress.weaponInventory[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawWeapons[id]) || 0))); });
          if (!Object.values(progress.weaponInventory).some((count) => count > 0)) progress.weaponInventory['silver-sword'] = 1;
          const rawRefines = src.weaponRefinements && typeof src.weaponRefinements === 'object' ? src.weaponRefinements : {};
          progress.weaponRefinements = {};
          Object.keys(rawRefines).forEach((id) => { if (Object.prototype.hasOwnProperty.call(WEAPON_BY_ID, id) && progress.weaponInventory[id] > 0) progress.weaponRefinements[id] = Math.max(1, Math.min(5, Math.floor(Number(rawRefines[id]) || 1))); });
          const rawEquipped = src.equippedWeapons && typeof src.equippedWeapons === 'object' ? src.equippedWeapons : {};
          progress.equippedWeapons = {};
          Object.keys(rawEquipped).forEach((heroId) => {
            const h = HEROES.find((candidate) => candidate.id === heroId), w = WEAPON_BY_ID[rawEquipped[heroId]];
            if (h && unlocked.includes(heroId) && w && progress.weaponInventory[w.id] > 0 && h.weapon === w.type) progress.equippedWeapons[heroId] = w.id;
          });
          if (progress.weaponInventory['silver-sword'] > 0 && !progress.equippedWeapons.traveler) progress.equippedWeapons.traveler = 'silver-sword';
          const rawMaterials = src.materials && typeof src.materials === 'object' ? src.materials : {};
          progress.materials = Object.assign({}, defaultProgress().materials);
          Object.keys(rawMaterials).forEach((id) => { if (Object.prototype.hasOwnProperty.call(MATERIAL_BY_ID, id)) progress.materials[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawMaterials[id]) || 0))); });
          progress.mora = Math.max(0, Math.min(999999999, Math.floor(Number(src.mora ?? defaultProgress().mora) || 0)));
          const rawHeroLevels = src.heroLevels && typeof src.heroLevels === 'object' ? src.heroLevels : {};
          progress.heroLevels = {};
          Object.keys(rawHeroLevels).forEach((id) => { if (allowed.has(id)) progress.heroLevels[id] = Math.max(1, Math.min(40, Math.floor(Number(rawHeroLevels[id]) || 1))); });
          const rawWeaponLevels = src.weaponLevels && typeof src.weaponLevels === 'object' ? src.weaponLevels : {};
          progress.weaponLevels = { 'silver-sword': 1 };
          Object.keys(rawWeaponLevels).forEach((id) => { if (WEAPON_BY_ID[id]) progress.weaponLevels[id] = Math.max(1, Math.min(40, Math.floor(Number(rawWeaponLevels[id]) || 1))); });
          const rawExploration = src.regionExploration && typeof src.regionExploration === 'object' ? src.regionExploration : {};
          progress.regionExploration = {};
          Object.keys(rawExploration).forEach((id) => { if (REGIONS.some((region) => region.id === id)) progress.regionExploration[id] = Math.max(0, Math.min(999999, Math.floor(Number(rawExploration[id]) || 0))); });
          progress.completedRegions = normalizeCompletedRegions(src.completedRegions);
          progress.version = 6;
          progress.dailyDay = typeof src.dailyDay === 'string' ? src.dailyDay : '';
          progress.selectedHero = allowed.has(src.selectedHero) && unlocked.includes(src.selectedHero) ? src.selectedHero : STARTER_IDS[0];
          const rawParty = Array.isArray(src.party) ? src.party : defaultProgress().party;
          progress.party = Array.from(new Set(rawParty.filter((id) => allowed.has(id) && unlocked.includes(id)))).slice(0, 4);
          if (!progress.party.length) progress.party = STARTER_IDS.slice(0, 4);
          if (!progress.party.includes(progress.selectedHero)) {
            if (progress.party.length < 4) progress.party.push(progress.selectedHero);
            else progress.party[0] = progress.selectedHero;
          }
          progress.selectedRegion = isRegionAccessible(src.selectedRegion, progress.completedRegions)
            ? src.selectedRegion : availableRegionId(progress.completedRegions);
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
            <div class="mg-pq-title-top">
              <div class="mg-pq-primo-pill" aria-label="Primogems balance"><span aria-hidden="true">◆</span><strong data-ui="primos">${progress.primos.toLocaleString()}</strong> Primogems</div>
              <div class="mg-pq-slime-strip" data-t="slimes" aria-label="Elemental slime parade"></div>
            </div>
            <div class="mg-pq-title-world" style="--region-accent:${activeRegion.light}" aria-hidden="true">
              <canvas class="mg-pq-title-world__map" width="720" height="460" data-t="world-map"></canvas>
              <span class="mg-pq-title-world__stamp">TRAVELER'S ATLAS <i>•</i> TEYVAT</span>
              <span class="mg-pq-title-world__waypoint"><small>NOW DEPARTING</small><b>${activeRegion.name}</b><i>${activeRegion.sub}</i></span>
              <canvas class="mg-pq-title-world__hero" width="32" height="36" data-t="world-hero"></canvas>
              <canvas class="mg-pq-title-world__paimon" width="32" height="32" data-t="world-paimon"></canvas>
            </div>
            <div class="mg-pq-title-right">
              <div class="mg-pq-title-kicker"><i></i> A TRAVELER'S CHRONICLE</div>
              <div class="mg-pq-logo-lockup">
                <div class="mg-pq-logo-top"><canvas class="mg-pq-logo-paimon" width="32" height="32" data-t="pm" aria-label="Paimon holding a treasure chest"></canvas><div class="mg-pq-word-paimon">Paimon</div></div>
                <div class="mg-pq-word-quest">Quest</div>
              </div>
              <p class="mg-pq-title-sub">A little hero. A world waiting to be explored.</p>
              <div class="mg-pq-menu">
                <button type="button" class="mg-pq-menu-btn is-primary" data-act="start"><i></i><span>Start</span><small>REGION SELECT</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="wish"><i></i><span>Wish</span><small>CHARACTER · WEAPON</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="roster"><i></i><span>Roster</span><small>${progress.unlocked.length}/${HEROES.length} · 7 NATIONS</small></button>
                <button type="button" class="mg-pq-menu-btn" data-act="inventory"><i></i><span>Armory</span><small>${Object.values(progress.weaponInventory).reduce((sum, n) => sum + n, 0)} WEAPONS · UPGRADES</small></button>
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
        const titleMap = ovEl.querySelector('[data-t="world-map"]');
        const titleMapG = titleMap.getContext('2d'); titleMapG.imageSmoothingEnabled = false;
        titleMapG.drawImage(SPRITES.worldMap, 0, 0, titleMap.width, titleMap.height);
        const [wayX, wayY] = REGION_MAP_POS[activeRegion.id];
        const pinX = titleMap.width * wayX / 100, pinY = titleMap.height * wayY / 100;
        titleMapG.fillStyle = 'rgba(35, 27, 18, .72)'; titleMapG.beginPath(); titleMapG.arc(pinX, pinY, 13, 0, Math.PI * 2); titleMapG.fill();
        titleMapG.fillStyle = activeRegion.light; titleMapG.strokeStyle = '#fff3cf'; titleMapG.lineWidth = 3;
        titleMapG.beginPath(); titleMapG.arc(pinX, pinY, 8, 0, Math.PI * 2); titleMapG.fill(); titleMapG.stroke();
        const titleHero = ovEl.querySelector('[data-t="world-hero"]');
        const titleHeroG = titleHero.getContext('2d'); titleHeroG.imageSmoothingEnabled = false; titleHeroG.drawImage(SPRITES.heroes[h.id][0], 0, 0);
        const titlePaimon = ovEl.querySelector('[data-t="world-paimon"]');
        const titlePaimonG = titlePaimon.getContext('2d'); titlePaimonG.imageSmoothingEnabled = false; titlePaimonG.drawImage(SPRITES.paimon[0], 0, 0);
        const pm = ovEl.querySelector('[data-t="pm"]');
        const pmg = pm.getContext('2d'); pmg.imageSmoothingEnabled = false; pmg.drawImage(SPRITES.paimon[0], 0, 0);
        const parade = ovEl.querySelector('[data-t="slimes"]');
        ['cryo', 'electro', 'hydro', 'pyro'].forEach((k, i) => {
          const sc = document.createElement('canvas'); sc.width = 28; sc.height = 28;
          sc.getContext('2d').drawImage(SPRITES.slimes[k][0], 0, 0); sc.setAttribute('aria-hidden', 'true');
          sc.style.animationDelay = `${i * .15}s`; parade.appendChild(sc);
        });
        bindSaveControls();
        ovEl.querySelector('[data-act="start"]').onclick = () => { audio.sfx(660, .1, 'triangle', .12, 880); mapOrigin = 'title'; selectedRegionView = activeRegion.id; renderRegionSelect(); };
        ovEl.querySelector('[data-act="wish"]').onclick = () => { wishBanner = 'limited'; wishReturn = 'title'; audio.sfx(720, .1, 'triangle', .12, 1100); renderWish(); };
        ovEl.querySelector('[data-act="roster"]').onclick = () => { rosterReturn = 'title'; audio.sfx(560, .08, 'triangle', .1); renderRoster(); };
        ovEl.querySelector('[data-act="inventory"]').onclick = () => { inventoryReturn = 'title'; inventoryTab = 'weapons'; renderInventory(); };
        ovEl.querySelector('[data-act="settings"]').onclick = () => { audio.sfx(520, .08, 'triangle', .1); prevScreen = 'title'; renderSettings(); };
        ovEl.querySelector('[data-act="quit"]').onclick = () => { if (ctx.close) ctx.close(); else { const b = document.getElementById('mg-theater-back'); if (b) b.click(); } };
      }

      function openWorldMap(origin = 'title') {
        mapOrigin = origin;
        if (!(origin === 'party' && partyReturn === 'region')) selectedRegionView = activeRegion.id;
        renderRegionSelect();
      }

      function commitRegionChoice() {
        activeRegion = REGIONS.find((region) => region.id === selectedRegionView) || activeRegion;
        selectedRegionView = activeRegion.id;
        regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');
        progress.selectedRegion = activeRegion.id;
        saveProgress();
      }

      function paintFieldMap(canvas) {
        if (!canvas || !canvas.getContext) return;
        const cg = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
        const region = activeRegion, center = { x: w * .5, y: h * .51 };
        cg.clearRect(0, 0, w, h);
        cg.imageSmoothingEnabled = true;
        cg.fillStyle = '#e8ddbd'; cg.fillRect(0, 0, w, h);
        const paper = cg.createLinearGradient(0, 0, w, h); paper.addColorStop(0, '#efe4c6'); paper.addColorStop(.55, '#e0d2aa'); paper.addColorStop(1, '#cdbd91'); cg.fillStyle = paper; cg.fillRect(0, 0, w, h);
        for (let i = 0; i < 190; i++) { const x = (i * 97 + 43) % w, y = (i * 149 + 17) % h; cg.fillStyle = i % 4 ? 'rgba(82,64,39,.06)' : 'rgba(255,250,226,.24)'; cg.fillRect(x, y, i % 9 === 0 ? 2 : 1, 1); }
        cg.strokeStyle = 'rgba(81,65,39,.12)'; cg.lineWidth = 1;
        for (let x = 36; x < w; x += 48) { cg.beginPath(); cg.moveTo(x, 28); cg.lineTo(x, h - 28); cg.stroke(); }
        for (let y = 34; y < h; y += 44) { cg.beginPath(); cg.moveTo(28, y); cg.lineTo(w - 28, y); cg.stroke(); }
        // A broad, hand-drawn realm shape, subtle region terrain, and contour rings.
        const land = cg.createLinearGradient(70, 50, w - 80, h - 70); land.addColorStop(0, region.light); land.addColorStop(.55, region.base); land.addColorStop(1, region.dark);
        cg.save(); cg.shadowColor = 'rgba(41,35,25,.28)'; cg.shadowBlur = 14; cg.shadowOffsetY = 6;
        cg.beginPath(); cg.moveTo(74,h*.35); cg.quadraticCurveTo(w*.13,h*.11,w*.29,h*.22); cg.quadraticCurveTo(w*.41,h*.1,w*.54,h*.23); cg.quadraticCurveTo(w*.68,h*.13,w*.79,h*.31); cg.quadraticCurveTo(w*.95,h*.32,w*.9,h*.53); cg.quadraticCurveTo(w*.94,h*.74,w*.77,h*.78); cg.quadraticCurveTo(w*.64,h*.92,w*.51,h*.79); cg.quadraticCurveTo(w*.36,h*.96,w*.27,h*.8); cg.quadraticCurveTo(w*.11,h*.83,w*.14,h*.61); cg.quadraticCurveTo(w*.04,h*.49,74,h*.35); cg.closePath(); cg.fillStyle=land; cg.fill(); cg.restore();
        cg.strokeStyle = 'rgba(252,238,196,.74)'; cg.lineWidth = 3; cg.beginPath(); cg.moveTo(74,h*.35); cg.quadraticCurveTo(w*.13,h*.11,w*.29,h*.22); cg.quadraticCurveTo(w*.41,h*.1,w*.54,h*.23); cg.quadraticCurveTo(w*.68,h*.13,w*.79,h*.31); cg.quadraticCurveTo(w*.95,h*.32,w*.9,h*.53); cg.quadraticCurveTo(w*.94,h*.74,w*.77,h*.78); cg.quadraticCurveTo(w*.64,h*.92,w*.51,h*.79); cg.quadraticCurveTo(w*.36,h*.96,w*.27,h*.8); cg.quadraticCurveTo(w*.11,h*.83,w*.14,h*.61); cg.quadraticCurveTo(w*.04,h*.49,74,h*.35); cg.stroke();
        cg.save(); cg.globalAlpha = .38; cg.strokeStyle = region.dark; cg.lineWidth = 1.25;
        for (let i = 0; i < 7; i++) { const rx = 82 + i * 19, ry = 44 + i * 13; cg.beginPath(); cg.ellipse(w*.52 + Math.sin(i*.6)*12,h*.49 + Math.cos(i*.75)*8,rx,ry,-.18,0,Math.PI*2); cg.stroke(); }
        cg.restore();
        // Biome-specific landscape marks: ridges, groves, rivers, and crystal fields.
        const hill = (x,y,r,col) => { cg.beginPath(); cg.ellipse(x,y,r*1.7,r*.74,-.22,0,Math.PI*2); cg.fillStyle='rgba(34,45,39,.22)'; cg.fill(); cg.beginPath();cg.moveTo(x-r,y+4);cg.lineTo(x-r*.42,y-r*.64);cg.lineTo(x-r*.1,y-r*.3);cg.lineTo(x+r*.24,y-r*.82);cg.lineTo(x+r,y+4);cg.closePath();cg.fillStyle=col;cg.fill();cg.strokeStyle='rgba(41,35,27,.48)';cg.lineWidth=2;cg.stroke();cg.strokeStyle='rgba(255,250,222,.55)';cg.lineWidth=1;cg.beginPath();cg.moveTo(x-r*.42,y-r*.64);cg.lineTo(x-r*.1,y-r*.3);cg.lineTo(x+r*.24,y-r*.82);cg.stroke(); };
        const tree = (x,y,r,col) => { cg.strokeStyle='#574437';cg.lineWidth=Math.max(2,r*.16);cg.beginPath();cg.moveTo(x,y+r*.6);cg.lineTo(x,y-r*.25);cg.stroke();cg.fillStyle=col;cg.beginPath();cg.arc(x,y-r*.3,r*.62,0,Math.PI*2);cg.fill();cg.beginPath();cg.arc(x-r*.35,y-r*.05,r*.42,0,Math.PI*2);cg.arc(x+r*.35,y-r*.02,r*.42,0,Math.PI*2);cg.fill();cg.strokeStyle='rgba(43,42,34,.34)';cg.lineWidth=1.5;cg.stroke(); };
        const forest = ['mondstadt','sumeru','natlan'].includes(region.id) ? '#4e7744' : (region.id==='snezhnaya' ? '#7994a0' : '#546b59');
        [[.18,.38,22],[.27,.32,15],[.73,.33,19],[.79,.61,23],[.33,.71,17],[.65,.72,16],[.45,.36,13],[.56,.61,18]].forEach(([x,y,r],i)=>tree(w*x,h*y,r, i%2?forest:shade(region.base, -18)));
        [[.39,.28,24],[.59,.39,20],[.47,.69,17],[.81,.47,13]].forEach(([x,y,r],i)=>hill(w*x,h*y,r,i%2?'#b8a979':'#cbb889'));
        cg.save(); cg.globalAlpha = .64; cg.strokeStyle = region.path; cg.lineWidth = 17; cg.lineCap = 'round'; cg.beginPath(); cg.moveTo(w*.18,h*.67); cg.bezierCurveTo(w*.29,h*.58,w*.32,h*.49,w*.45,h*.52); cg.bezierCurveTo(w*.57,h*.56,w*.62,h*.43,w*.72,h*.48); cg.bezierCurveTo(w*.81,h*.53,w*.82,h*.64,w*.87,h*.62); cg.stroke(); cg.strokeStyle = 'rgba(255,248,219,.66)';cg.lineWidth=2;cg.setLineDash([3,8]);cg.stroke();cg.setLineDash([]);cg.restore();
        if (region.id === 'fontaine' || region.id === 'mondstadt') { cg.save();cg.globalAlpha=.46;cg.strokeStyle=region.id==='fontaine'?'#b4f4ed':'#81bcb7';cg.lineWidth=11;cg.lineCap='round';cg.beginPath();cg.moveTo(w*.12,h*.4);cg.bezierCurveTo(w*.28,h*.48,w*.3,h*.57,w*.45,h*.52);cg.bezierCurveTo(w*.55,h*.46,w*.69,h*.55,w*.84,h*.47);cg.stroke();cg.strokeStyle='rgba(255,255,255,.72)';cg.lineWidth=2;cg.stroke();cg.restore(); }
        if (region.id === 'inazuma') { for(let i=0;i<17;i++){const x=(i*83+31)%w,y=(i*59+17)%h;cg.save();cg.translate(x,y);cg.rotate(i*.43);cg.fillStyle='rgba(250,206,235,.72)';cg.beginPath();cg.ellipse(0,0,4,2,0,0,Math.PI*2);cg.fill();cg.restore();} }
        // Reuse the actual field positions: no decorative/fictional objective markers.
        const scale = Math.min((w-126)/(WORLD_R*2),(h-110)/(WORLD_R*2)) * 1.76;
        const point = (x,y) => ({x:center.x + Math.max(-WORLD_R,Math.min(WORLD_R,x))*scale,y:center.y + Math.max(-WORLD_R,Math.min(WORLD_R,y))*scale});
        const playerPoint = point(player ? player.x : 0, player ? player.y : 0);
        cg.save();cg.strokeStyle='rgba(39,42,45,.62)';cg.lineWidth=5;cg.setLineDash([3,10]);cg.lineCap='round';
        const routeStart=point(0,0);cg.beginPath();cg.moveTo(routeStart.x,routeStart.y);for(const sigil of fieldSigils){const p=point(sigil.x,sigil.y);cg.lineTo(p.x,p.y);}cg.stroke();cg.setLineDash([]);cg.restore();
        const marker = (x,y,color,label,type='sigil') => {
          const p=point(x,y);cg.save();cg.shadowColor=color;cg.shadowBlur=14;
          if(type==='sigil'){cg.translate(p.x,p.y);cg.rotate(Math.PI/4);cg.fillStyle=color;cg.fillRect(-9,-9,18,18);cg.strokeStyle='#fff5d1';cg.lineWidth=2;cg.strokeRect(-9,-9,18,18);cg.fillStyle='#fff';cg.fillRect(-3,-3,6,6);}
          else if(type==='chest'){cg.fillStyle='#754521';cg.fillRect(p.x-11,p.y-7,22,15);cg.fillStyle='#f3cf74';cg.fillRect(p.x-10,p.y-7,20,5);cg.fillStyle='#f9e8bb';cg.fillRect(p.x-2,p.y-4,4,9);cg.strokeStyle='#3d2b20';cg.lineWidth=2;cg.strokeRect(p.x-11,p.y-7,22,15);}
          else if(type==='boss'){cg.fillStyle='#772f42';cg.beginPath();cg.arc(p.x,p.y,12,0,Math.PI*2);cg.fill();cg.strokeStyle='#ffcf72';cg.lineWidth=3;cg.stroke();cg.fillStyle='#fff0c5';cg.font='900 14px Georgia';cg.textAlign='center';cg.fillText('!',p.x,p.y+5);}
          else {cg.fillStyle='#3c536c';cg.beginPath();cg.arc(p.x,p.y,10,0,Math.PI*2);cg.fill();cg.strokeStyle='#fff0be';cg.lineWidth=2;cg.stroke();cg.fillStyle='#f7e6ad';cg.fillRect(p.x-2,p.y-6,4,12);}
          cg.shadowBlur=0;cg.fillStyle='#382c24';cg.font='900 10px ui-monospace, monospace';cg.textAlign='center';cg.fillText(label,p.x,p.y+24);cg.restore();
        };
        fieldSigils.forEach((sigil,i)=>marker(sigil.x,sigil.y,region.light,`SIGIL ${sigilsFoundThisRun+i+1}`,'sigil'));
        chests.slice(0,8).forEach((chest,i)=>marker(chest.x,chest.y,'#f2c86c',`CHEST ${i+1}`,'chest'));
        const liveBoss=enemies.find((enemy)=>enemy.boss&&!enemy.dead);if(liveBoss)marker(liveBoss.x,liveBoss.y,'#e88474','BOSS','boss');
        marker(shrine.x,shrine.y,region.light,'WAYPOINT','shrine');
        // Player location and a small direction cone.
        cg.save();cg.shadowColor='#fff0a1';cg.shadowBlur=20;cg.fillStyle='#fff2b3';cg.beginPath();cg.arc(playerPoint.x,playerPoint.y,13,0,Math.PI*2);cg.fill();cg.shadowBlur=0;cg.strokeStyle='#382b1c';cg.lineWidth=3;cg.stroke();cg.fillStyle='#283549';cg.beginPath();cg.moveTo(playerPoint.x,playerPoint.y-9);cg.lineTo(playerPoint.x+6,playerPoint.y+7);cg.lineTo(playerPoint.x-6,playerPoint.y+7);cg.closePath();cg.fill();cg.strokeStyle='#fff';cg.lineWidth=1.5;cg.stroke();cg.restore();
        // Double inked frame, compass and map scale.
        cg.strokeStyle='#433624';cg.lineWidth=4;cg.strokeRect(12,12,w-24,h-24);cg.strokeStyle='rgba(255,249,225,.7)';cg.lineWidth=1;cg.strokeRect(19,19,w-38,h-38);
        cg.fillStyle='rgba(37,31,23,.78)';cg.font='900 10px ui-monospace,monospace';cg.fillText('FIELD SURVEY · '+region.name.toUpperCase(),31,42);
        cg.strokeStyle='#504333';cg.lineWidth=2;cg.beginPath();cg.moveTo(w-54,45);cg.lineTo(w-54,92);cg.moveTo(w-76,68);cg.lineTo(w-32,68);cg.stroke();cg.fillStyle='#4b3b28';cg.beginPath();cg.moveTo(w-54,34);cg.lineTo(w-46,69);cg.lineTo(w-54,62);cg.lineTo(w-62,69);cg.closePath();cg.fill();cg.font='900 9px ui-monospace,monospace';cg.textAlign='center';cg.fillText('N',w-54,29);cg.textAlign='left';cg.fillStyle='#4d402e';cg.fillRect(32,h-36,86,2);cg.fillRect(32,h-41,2,12);cg.fillRect(116,h-41,2,12);cg.font='800 8px ui-monospace,monospace';cg.fillText('FIELD SCALE',32,h-23);
      }

      function renderFieldMap() {
        if (!player) { renderTitle(); return; }
        screen = 'field-map'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const nearestSigil = fieldSigils.reduce((best, sigil) => { const distance = Math.hypot(player.x-sigil.x,player.y-sigil.y); return !best||distance<best.distance?{sigil,distance}:best; },null);
        const nearestText = runMode === 'domain' ? 'A sealed trial chamber' : (nearestSigil ? `${Math.round(nearestSigil.distance/10)*10}m to the next beacon` : 'All three regional sigils surveyed');
        const members = progress.party.slice(0,4).map((id,slot)=>{const h=HEROES.find((candidate)=>candidate.id===id);return h?`<button type="button" class="mg-pq-field-party ${h.id===hero().id?'is-active':''}" data-field-party-slot="${slot}" style="--party-accent:${ELEM[h.elem].col}" aria-label="Switch to ${h.name}, slot ${slot+1}"><canvas width="240" height="300" aria-hidden="true"></canvas><span><i>${slot+1}</i><b>${h.name}</b><small>${ELEM[h.elem].label} · Lv.${characterLevel(id)}</small></span></button>`:'';}).join('');
        ovEl.innerHTML = `<div class="mg-pq-field-map-screen" style="--region-accent:${activeRegion.light}">
          <header class="mg-pq-field-map-head"><div><span class="mg-pq-disc">${runMode === 'domain' ? 'DOMAIN TRIAL' : 'EXPEDITION ATLAS'} · ${activeRegion.nation.toUpperCase()}</span><h2 class="mg-pq-ribbon">${activeRegion.name} Field Map</h2><small>${activeRegion.sub} · Wave ${wave}/${runMaxWaves()} · ${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}</small></div><div class="mg-pq-field-map-coordinates"><span>FIELD POSITION</span><b>${Math.round(player.x)} · ${Math.round(player.y)}</b><small>${hero().name} · ${hero().elem.toUpperCase()}</small></div></header>
          <section class="mg-pq-field-map-layout"><div class="mg-pq-field-map-frame"><canvas width="860" height="540" data-field-map-art role="img" aria-label="Local expedition map showing your position, ${fieldSigils.length} remaining regional sigils, and nearby chests"></canvas><span class="mg-pq-field-map-chip">✦ ${activeRegion.tag}</span></div><aside class="mg-pq-field-map-side">
            <article class="mg-pq-field-objective"><span class="mg-pq-field-overline">CURRENT COMMISSION</span><h3>${runMode === 'domain' ? 'Domain Trial' : 'Survey the Region'}</h3><p>${runMode === 'domain' ? `Clear ${runMaxWaves()} waves and defeat the Domain Guardian.` : `Find three regional sigils, clear ${runMaxWaves()} waves, then challenge ${activeRegion.boss}.`}</p><div class="mg-pq-field-progress"><i style="width:${runMode === 'domain' ? Math.min(100,wave/runMaxWaves()*100) : Math.min(100,sigilsFoundThisRun/3*100)}%"></i></div><strong>${runMode === 'domain' ? `${wave} / ${runMaxWaves()}` : `${sigilsFoundThisRun} / 3`} <small>${runMode === 'domain' ? 'WAVES' : 'SIGILS FOUND'}</small></strong><span data-field-nearest>${nearestText}</span></article>
            <div class="mg-pq-field-legend"><b>MAP KEY</b><span><i class="is-player"></i> You · ${hero().name}</span><span><i class="is-sigil"></i> Unfound regional sigil</span><span><i class="is-chest"></i> Treasure chest</span><span><i class="is-shrine"></i> Elemental waypoint</span></div>
            <div class="mg-pq-field-party-head"><b>ACTIVE PARTY · ${progress.party.length}/4</b><span>Tap a portrait or press 1–4</span></div><div class="mg-pq-field-party">${members}</div>
          </aside></section>
          <footer class="mg-pq-field-map-foot"><button type="button" class="mg-pq-btn is-ghost" data-field-map-atlas>World Atlas</button><div><button type="button" class="mg-pq-btn is-ghost" data-field-map-inventory>Inventory</button><button type="button" class="mg-pq-btn is-ghost" data-field-map-training>Training</button><button type="button" class="mg-pq-btn is-ghost" data-field-map-party>Party Setup</button></div><button type="button" class="mg-pq-btn" data-field-map-return>Return to Expedition <kbd>M</kbd></button></footer>
        </div>`;
        paintFieldMap(ovEl.querySelector('[data-field-map-art]'));
        ovEl.querySelectorAll('[data-field-party-slot]').forEach((button)=>{const id=progress.party[Number(button.dataset.fieldPartySlot)];const model=SPRITES.heroModels[id];const cg=button.querySelector('canvas').getContext('2d');cg.imageSmoothingEnabled=true;cg.drawImage(model,0,0);button.onclick=()=>{switchPartySlot(Number(button.dataset.fieldPartySlot));renderFieldMap();};});
        ovEl.querySelector('[data-field-map-return]').onclick=()=>{screen='play';hudEl.hidden=false;ovEl.hidden=true;lastTs=performance.now();};
        ovEl.querySelector('[data-field-map-atlas]').onclick=()=>openWorldMap('field-map');
        ovEl.querySelector('[data-field-map-inventory]').onclick=()=>{inventoryReturn='field-map';inventoryTab='weapons';renderInventory();};
        ovEl.querySelector('[data-field-map-training]').onclick=()=>{upgradeReturn='field-map';renderUpgrade();};
        ovEl.querySelector('[data-field-map-party]').onclick=()=>{partyReturn='field-map';renderParty();};
      }

      function renderRegionSelect() {
        screen = 'region'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const current = REGIONS.find((region) => region.id === selectedRegionView) || activeRegion;
        const currentIndex = REGIONS.findIndex((region) => region.id === current.id);
        const regionAccessible = isRegionAccessible(current.id, progress.completedRegions);
        const regionCleared = progress.completedRegions.includes(current.id);
        const previousRegion = currentIndex > 0 ? REGIONS[currentIndex - 1] : null;
        const showcase = REGION_SHOWCASE[current.id] || REGION_SHOWCASE.mondstadt;
        const guideId = REGION_GUIDES[current.id] || 'traveler';
        const guide = HEROES.find((h) => h.id === guideId) || HEROES[0];
        const guideLines = REGION_DIALOGUE[current.id] || ['The trail is waiting. Let’s see what lies beyond it.'];
        let dialogueIndex = 0;
        const returnLabel = mapOrigin === 'pause' ? 'Return to Pause' : (mapOrigin === 'party' ? 'Return to Party' : (mapOrigin === 'field-map' ? 'Return to Field Map' : 'Title'));
        const actionLabel = !regionAccessible ? `Locked · Clear ${previousRegion ? previousRegion.name : 'the previous region'}` : (regionCleared ? `Replay ${current.name}` : (mapOrigin === 'pause' ? 'Travel Here · New Run' : (mapOrigin === 'party' ? 'Use This Region' : (mapOrigin === 'field-map' ? 'Start New Expedition' : 'Assemble Party'))));
        const actionName = (mapOrigin === 'pause' || mapOrigin === 'field-map') ? 'travel' : 'party';
        const discoveries = Number(progress.regionExploration[current.id]) || 0;
        ovEl.innerHTML = `
          <div class="mg-pq-region-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">TEYVAT ATLAS &middot; 7 NATIONS + CELESTIA + KHAENRI’AH + ABYSS &middot; ${REGIONS.length} WAYPOINTS</span><h2 class="mg-pq-ribbon">Choose Your Region</h2></div><span class="mg-pq-primo-pill">◆ ${progress.primos.toLocaleString()} Primogems</span></div>
            <div class="mg-pq-region-atlas">
              <section class="mg-pq-atlas-map" aria-label="Illustrated world map. Choose a waypoint.">
                <canvas class="mg-pq-atlas-map__art" width="720" height="460" data-atlas-map aria-hidden="true"></canvas>
                <span class="mg-pq-atlas-map__stamp" aria-hidden="true">ADVENTURER'S ATLAS <i>•</i> 7 NATIONS</span>
                ${REGIONS.map((r) => { const [mx, my] = REGION_MAP_POS[r.id]; const available = isRegionAccessible(r.id, progress.completedRegions); const cleared = progress.completedRegions.includes(r.id); const state = cleared ? 'CLEARED' : (available ? 'OPEN' : 'LOCKED'); return `<button type="button" class="mg-pq-map-node mg-pq-map-node--${r.id} ${r.id === current.id ? 'is-active' : ''} ${available ? 'is-open' : 'is-locked'} ${cleared ? 'is-cleared' : ''}" data-region="${r.id}" aria-pressed="${r.id === current.id}" aria-label="${r.name}, ${state.toLowerCase()}. ${available ? 'Select to view region.' : `Clear ${REGIONS[REGIONS.findIndex((item) => item.id === r.id) - 1]?.name || 'the previous region'} to unlock.`}" title="${r.name} · ${state}" style="--map-x:${mx}%;--map-y:${my}%;--region-accent:${r.light}"><span class="mg-pq-map-node__pin" aria-hidden="true"><i></i></span><span class="mg-pq-map-node__label">${r.name}<small aria-hidden="true">${cleared ? '✓' : (available ? '•' : '🔒')}</small></span></button>`; }).join('')}
              </section>
              <aside class="mg-pq-region-preview" style="--region-accent:${current.light}">
                <div class="mg-pq-region-preview__scene">
                  <canvas width="192" height="320" data-region-scene="${current.id}" aria-hidden="true"></canvas>
                  <span class="mg-pq-region-preview__waypoint">${current.nation.toUpperCase()} · WAYPOINT</span>
                  <canvas class="mg-pq-region-preview__hero mg-pq-region-preview__hero--one" width="240" height="300" data-region-model="${showcase[0]}" aria-label="${HEROES.find((h) => h.id === showcase[0]).name}, original illustrated character model"></canvas>
                  <canvas class="mg-pq-region-preview__hero mg-pq-region-preview__hero--two" width="240" height="300" data-region-model="${showcase[1]}" aria-label="${HEROES.find((h) => h.id === showcase[1]).name}, original illustrated character model"></canvas>
                  <span class="mg-pq-region-figure-name mg-pq-region-figure-name--one">${HEROES.find((h) => h.id === showcase[0]).name}</span>
                  <span class="mg-pq-region-figure-name mg-pq-region-figure-name--two">${HEROES.find((h) => h.id === showcase[1]).name}</span>
                  <canvas class="mg-pq-region-preview__paimon" width="32" height="32" data-region-paimon aria-hidden="true"></canvas>
                  <span class="mg-pq-region-preview__scene-glint" aria-hidden="true">✦</span>
                </div>
                <div class="mg-pq-region-preview__body">
                  <span class="mg-pq-region-preview__tag">${current.tag}</span>
                  <h3>${current.name}</h3>
                  <p class="mg-pq-region-preview__sub">${current.sub} · ${showcase.map((id) => HEROES.find((h) => h.id === id).name).join(' & ')}</p>
                  <div class="mg-pq-region-preview__stats"><span><small>REGION BOSS</small><b>${current.boss}</b><small class="mg-pq-region-discoveries">SIGILS FOUND · ${discoveries.toLocaleString()}</small><small class="mg-pq-region-cap">CAP · ${current.maxWaves} WAVES · LV ${current.maxLevel}</small><small class="mg-pq-region-clear-state">${regionCleared ? 'REGION CLEARED' : (regionAccessible ? (previousRegion ? `UNLOCKED AFTER ${previousRegion.name.toUpperCase()}` : 'STARTING REGION') : `LOCKED · CLEAR ${previousRegion ? previousRegion.name.toUpperCase() : 'THE PREVIOUS REGION'}`)}</small></span><strong>${current.mult.toFixed(2)}×<small>SCORE</small></strong></div>
                  <div class="mg-pq-region-dialogue"><canvas width="32" height="32" data-region-guide aria-hidden="true"></canvas><p><b>${guide.name}</b><span data-region-dialogue-line>“${guideLines[0]}”</span></p><button type="button" class="mg-pq-region-talk" data-region-talk aria-label="Talk to ${guide.name}">TALK</button></div>
                  <button type="button" class="mg-pq-domain-btn" data-region-domain ${regionAccessible ? '' : 'disabled'}><span>◇</span><b>Domain Trial</b><small>3 waves · repeatable rewards</small></button>
                </div>
              </aside>
            </div>
            <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-act="back">&larr; ${returnLabel}</button><span class="mg-pq-disc">Survey three sigils, clear ${current.maxWaves} waves, and defeat the regional boss. First clear awards ${current.rewardHero ? `${HEROES.find((h) => h.id === current.rewardHero)?.name || 'the regional Archon'} + ` : ''}${WEAPON_BY_ID[current.rewardWeapon]?.name || 'region rewards'}.</span><button type="button" class="mg-pq-btn" data-act="${actionName}" ${regionAccessible ? '' : 'disabled'}>${actionLabel} &rarr;</button></div>
          </div>`;
        const mapCanvas = ovEl.querySelector('[data-atlas-map]');
        const mapG = mapCanvas.getContext('2d'); mapG.imageSmoothingEnabled = false; mapG.drawImage(SPRITES.worldMap, 0, 0);
        const sceneCanvas = ovEl.querySelector('[data-region-scene]');
        const sceneG = sceneCanvas.getContext('2d'); sceneG.imageSmoothingEnabled = false; sceneG.drawImage(SPRITES.regionScenes[current.id], 0, 0, sceneCanvas.width, sceneCanvas.height);
        ovEl.querySelectorAll('[data-region-model]').forEach((canvas) => {
          const model = SPRITES.heroModels[canvas.dataset.regionModel];
          if (model) { const cg = canvas.getContext('2d'); cg.imageSmoothingEnabled = true; cg.drawImage(model, 0, 0); }
        });
        ovEl.querySelectorAll('[data-region-paimon]').forEach((canvas) => {
          const cg = canvas.getContext('2d'); cg.imageSmoothingEnabled = false; cg.drawImage(SPRITES.paimon[0], 0, 0);
        });
        const guideCanvas = ovEl.querySelector('[data-region-guide]');
        if (guideCanvas) { const guideG = guideCanvas.getContext('2d'); guideG.imageSmoothingEnabled = false; guideG.drawImage(SPRITES.heroes[guide.id][0], 0, 0, 32, 32); }
        ovEl.querySelectorAll('[data-region]').forEach((btn) => btn.onclick = () => {
          selectedRegionView = btn.dataset.region;
          audio.sfx(620, .07, 'triangle', .1);
          renderRegionSelect();
        });
        ovEl.querySelector('[data-act="back"]').onclick = () => {
          if (mapOrigin === 'pause') { selectedRegionView = activeRegion.id; renderPause(); }
          else if (mapOrigin === 'field-map') renderFieldMap();
          else if (mapOrigin === 'party') renderParty();
          else renderTitle();
        };
        const talkButton = ovEl.querySelector('[data-region-talk]');
        talkButton.onclick = () => {
          dialogueIndex = (dialogueIndex + 1) % guideLines.length;
          ovEl.querySelector('[data-region-dialogue-line]').textContent = `“${guideLines[dialogueIndex]}”`;
          audio.sfx(580 + dialogueIndex * 70, .07, 'triangle', .08, 820);
        };
        ovEl.querySelector('[data-region-domain]').onclick = () => {
          if (!regionAccessible) return;
          commitRegionChoice(); startRun('domain');
        };
        const action = ovEl.querySelector(`[data-act="${actionName}"]`);
        action.onclick = () => {
          if (!regionAccessible) return;
          if (mapOrigin === 'pause' || mapOrigin === 'field-map') { commitRegionChoice(); startRun('expedition'); }
          else if (mapOrigin === 'party') { commitRegionChoice(); partyReturn = 'region'; renderParty(); }
          else { partyReturn = 'region'; renderParty(); }
        };
      }

      function setPartyLeader(id) {
        if (!isUnlocked(id)) return;
        let index = progress.party.indexOf(id);
        if (index < 0) {
          if (progress.party.length < 4) progress.party.push(id);
          else progress.party[3] = id;
          index = progress.party.indexOf(id);
        }
        if (index > 0) { progress.party.splice(index, 1); progress.party.unshift(id); }
        heroIdx = HEROES.findIndex((h) => h.id === id);
        progress.selectedHero = id;
        saveProgress();
      }

      function renderParty() {
        screen = 'party'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const slots = Array.from({ length: 4 }, (_, slot) => {
          const id = progress.party[slot];
          if (!id) return `<div class="mg-pq-party-slot is-empty"><span class="mg-pq-party-slot__empty">${slot + 1}</span><b>Open slot</b><small>Recruit any unlocked hero</small></div>`;
          const h = HEROES.find((candidate) => candidate.id === id);
          if (!h) return '';
          const isLeader = hero().id === id;
          return `<article class="mg-pq-party-slot ${isLeader ? 'is-lead' : ''}" style="--party-accent:${ELEM[h.elem].col}"><canvas width="240" height="300" data-party-slot-art="${id}" aria-hidden="true"></canvas><span class="mg-pq-party-slot__number">${slot + 1}</span><div><b>${h.name}</b><small>${h.nation} · ${ELEM[h.elem].label} · Lv.${characterLevel(id)}</small></div><div class="mg-pq-party-slot__actions"><button type="button" class="mg-pq-btn is-ghost" data-party-lead="${id}" ${isLeader ? 'disabled' : ''}>${isLeader ? 'ACTIVE' : 'SET LEAD'}</button>${progress.party.length > 1 ? `<button type="button" class="mg-pq-remove" data-party-remove="${id}" aria-label="Remove ${h.name} from party">×</button>` : ''}</div></article>`;
        }).join('');
        let previousNation = '';
        const nationOrder = ['Mondstadt', 'Liyue', 'Inazuma', 'Sumeru', 'Fontaine', 'Natlan', 'Snezhnaya', 'Abyss', 'Traveler'];
        const partyNations = nationOrder.filter((nation) => HEROES.some((h) => h.nation === nation));
        const nationFilters = [{ id: 'all', label: `All · ${HEROES.length}` }, ...partyNations.map((nation) => ({ id: nation, label: `${nation} · ${HEROES.filter((h) => h.nation === nation).length}` }))];
        const models = HEROES.slice().filter((h) => partyNationFilter === 'all' || h.nation === partyNationFilter).sort((a, b) => nationOrder.indexOf(a.nation) - nationOrder.indexOf(b.nation) || a.name.localeCompare(b.name)).map((h) => {
          const unlocked = isUnlocked(h.id), inParty = progress.party.includes(h.id), slot = progress.party.indexOf(h.id);
          const nationHeading = partyNationFilter === 'all' && h.nation !== previousNation ? `<h4 class="mg-pq-party-nation">${h.nation}</h4>` : '';
          previousNation = h.nation;
          const portrait = `<canvas width="240" height="300" data-party-model="${h.id}" aria-hidden="true"></canvas>`;
          const action = unlocked
            ? (inParty ? `<button type="button" class="mg-pq-btn is-ghost" data-party-lead="${h.id}" ${hero().id === h.id ? 'disabled' : ''}>${hero().id === h.id ? 'ACTIVE LEAD' : `SET LEAD · SLOT ${slot + 1}`}</button>` : `<button type="button" class="mg-pq-btn" data-party-add="${h.id}" ${progress.party.length >= 4 ? 'disabled' : ''}>${progress.party.length >= 4 ? 'PARTY FULL' : 'ADD TO PARTY'}</button>`)
            : `<button type="button" class="mg-pq-btn is-ghost" data-party-wish="${h.id}">WISH TO RECRUIT</button>`;
          return `${nationHeading}<article class="mg-pq-party-hero ${unlocked ? '' : 'is-locked'} ${inParty ? 'is-in-party' : ''}" style="--party-accent:${ELEM[h.elem].col}">${portrait}<div class="mg-pq-party-hero__copy"><b>${h.name}</b><small>${ELEM[h.elem].label} · ${h.weapon}</small><span>${unlocked ? `${'★'.repeat(h.star)} · Lv.${characterLevel(h.id)}${inParty ? ` · PARTY ${slot + 1}` : ''}` : `${'★'.repeat(h.star)} · Locked`}</span></div>${action}</article>`;
        }).join('');
        const backLabel = partyReturn === 'region' ? 'Back to Map' : (partyReturn === 'pause' ? 'Back to Pause' : 'Back');
        const startLabel = partyReturn === 'field-map' ? 'Resume Expedition' : (partyReturn === 'pause' ? 'Restart Expedition' : 'Start Exploring');
        ovEl.innerHTML = `<div class="mg-pq-party-screen">
          <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">FORMATION · ${progress.party.length}/4 MEMBERS · SEVEN NATIONS</span><h2 class="mg-pq-ribbon">Assemble Your Party</h2></div><div class="mg-pq-primo-pill">${hero().name} leads · ${progress.mora.toLocaleString()} Mora</div></div>
          <section class="mg-pq-party-formation"><div class="mg-pq-party-section-head"><b>ACTIVE SQUAD</b><span>Choose a lead, then switch members in the field with keys 1–4.</span></div><div class="mg-pq-party-slots">${slots}</div></section>
          <section class="mg-pq-party-roster"><div class="mg-pq-party-section-head"><b>CHARACTER ARCHIVE · ${progress.unlocked.length}/${HEROES.length}</b><span>Browse the Teyvat roster by nation; every model is original Canvas art.</span></div><div class="mg-pq-party-filter" role="tablist" aria-label="Filter characters by nation">${nationFilters.map((filter) => `<button type="button" class="mg-pq-party-filter__item ${partyNationFilter === filter.id ? 'is-active' : ''}" data-party-nation="${filter.id}" role="tab" aria-selected="${partyNationFilter === filter.id}">${filter.label}</button>`).join('')}</div><div class="mg-pq-party-grid" data-party-grid>${models}</div></section>
          <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-party-back>&larr; ${backLabel}</button><span class="mg-pq-disc">All seven nations have two or more unique 2D character models. Build a four-person team.</span><div class="mg-pq-party-footer-actions"><button type="button" class="mg-pq-btn is-ghost" data-party-map>World Map</button><button type="button" class="mg-pq-btn" data-party-start>${startLabel} &rarr;</button></div></div>
        </div>`;
        ovEl.querySelectorAll('[data-party-slot-art], [data-party-model]').forEach((canvas) => {
          const id = canvas.dataset.partySlotArt || canvas.dataset.partyModel;
          const cg = canvas.getContext('2d'); cg.imageSmoothingEnabled = true; cg.drawImage(SPRITES.heroModels[id], 0, 0);
        });
        ovEl.querySelectorAll('[data-party-nation]').forEach((button) => button.onclick = () => { partyNationFilter = button.dataset.partyNation; renderParty(); });
        ovEl.querySelectorAll('[data-party-lead]').forEach((button) => button.onclick = () => { setPartyLeader(button.dataset.partyLead); renderParty(); });
        ovEl.querySelectorAll('[data-party-add]').forEach((button) => button.onclick = () => {
          const id = button.dataset.partyAdd;
          if (progress.party.length >= 4 || !isUnlocked(id) || progress.party.includes(id)) return;
          progress.party.push(id); saveProgress(); audio.sfx(650, .08, 'triangle', .1, 900); renderParty();
        });
        ovEl.querySelectorAll('[data-party-remove]').forEach((button) => button.onclick = () => {
          if (progress.party.length <= 1) return;
          progress.party = progress.party.filter((id) => id !== button.dataset.partyRemove);
          if (!progress.party.includes(hero().id)) setPartyLeader(progress.party[0]);
          saveProgress(); renderParty();
        });
        ovEl.querySelectorAll('[data-party-wish]').forEach((button) => button.onclick = () => {
          const h = HEROES.find((candidate) => candidate.id === button.dataset.partyWish);
          wishBanner = h && h.id === 'skirk' ? 'limited' : 'standard'; wishReturn = 'party'; renderWish();
        });
        ovEl.querySelector('[data-party-back]').onclick = () => {
          if (partyReturn === 'region') renderRegionSelect();
          else if (partyReturn === 'pause') renderPause();
          else if (partyReturn === 'field-map') renderFieldMap();
          else if (partyReturn === 'roster') renderRoster();
          else renderTitle();
        };
        ovEl.querySelector('[data-party-map]').onclick = () => openWorldMap('party');
        ovEl.querySelector('[data-party-start]').onclick = () => { if (partyReturn === 'field-map') { renderFieldMap(); return; } commitRegionChoice(); startRun(); };
      }

      function heroUpgradeCost(level) { return { mora: 650 + level * 260, wit: 1 + Math.floor(level / 4) }; }
      function weaponUpgradeCost(level) { return { mora: 420 + level * 220, ore: 1 + Math.floor(level / 5) }; }

      function renderUpgrade() {
        screen = 'upgrade'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const h = hero(); const heroLv = characterLevel(h.id); const hCost = heroUpgradeCost(heroLv);
        const weapon = equippedWeapon(h.id); const weaponLv = weapon ? weaponLevel(weapon.id) : 1;
        const wCost = weapon ? weaponUpgradeCost(weaponLv) : null;
        const heroHpNow = Math.round(h.hp * (1 + (heroLv - 1) * .035));
        const heroHpNext = Math.round(h.hp * (1 + (Math.min(40, heroLv + 1) - 1) * .035));
        const heroAtkNow = Math.round(h.atk * (1 + (heroLv - 1) * .035));
        const heroAtkNext = Math.round(h.atk * (1 + (Math.min(40, heroLv + 1) - 1) * .035));
        const weaponBonusNow = weapon ? Math.round((weapon.atkBonus + (weaponLv - 1) * .025) * 100) : 0;
        const weaponBonusNext = weapon ? Math.round((weapon.atkBonus + (Math.min(40, weaponLv + 1) - 1) * .025) * 100) : 0;
        const canHero = heroLv < 40 && progress.mora >= hCost.mora && (progress.materials['adventurer-wit'] || 0) >= hCost.wit;
        const canWeapon = !!weapon && weaponLv < 40 && progress.mora >= wCost.mora && (progress.materials['enhancement-ore'] || 0) >= wCost.ore;
        const returnLabel = upgradeReturn === 'pause' ? 'Back to Pause' : (upgradeReturn === 'inventory' ? 'Back to Inventory' : (upgradeReturn === 'field-map' ? 'Back to Field Map' : 'Back to Roster'));
        ovEl.innerHTML = `<div class="mg-pq-upgrade-screen">
          <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">PERSISTENT PROGRESSION · ${h.nation.toUpperCase()}</span><h2 class="mg-pq-ribbon">Training Grounds</h2></div><div class="mg-pq-primo-pill">${progress.mora.toLocaleString()} Mora</div></div>
          <div class="mg-pq-upgrade-grid">
            <article class="mg-pq-upgrade-card" style="--upgrade-accent:${ELEM[h.elem].col}"><div class="mg-pq-upgrade-card__portrait">${posterMarkup('hero', h.id, 'mg-pq-upgrade-poster')}<canvas width="240" height="300" data-upgrade-hero-art="${h.id}" aria-hidden="true"></canvas></div><div class="mg-pq-upgrade-card__body"><span class="mg-pq-upgrade-kicker">CHARACTER · ${ELEM[h.elem].label}</span><h3>${h.name}</h3><p>${h.nation} · ${h.weapon} user · constellation C${constellationLevel(h.id)}</p><div class="mg-pq-level-line"><b>Lv.${heroLv}</b><span class="mg-pq-level-track"><i style="width:${heroLv / 40 * 100}%"></i></span><b>40</b></div><div class="mg-pq-upgrade-stats"><span>Base HP<strong>${heroHpNow} <i>→ ${heroHpNext}</i></strong></span><span>Base ATK<strong>${heroAtkNow} <i>→ ${heroAtkNext}</i></strong></span><span>Move speed<strong>${h.spd}</strong></span></div><button type="button" class="mg-pq-btn" data-upgrade-hero ${canHero ? '' : 'disabled'}>${heroLv >= 40 ? 'MAX LEVEL' : `LEVEL UP · ${heroLv} → ${heroLv + 1}`}</button><small class="mg-pq-upgrade-cost">Cost: ${hCost.mora.toLocaleString()} Mora · ${hCost.wit} Adventurer’s Wit · have ${(progress.materials['adventurer-wit'] || 0)}</small></div></article>
            <article class="mg-pq-upgrade-card" style="--upgrade-accent:${weapon ? weaponRarityColor(weapon.star) : '#9ba9bd'}"><div class="mg-pq-upgrade-card__portrait">${weapon ? posterMarkup('weapon', weapon.id, 'mg-pq-upgrade-poster') : '<span class="mg-pq-weapon-placeholder">—</span>'}</div><div class="mg-pq-upgrade-card__body"><span class="mg-pq-upgrade-kicker">WEAPON · ${weapon ? weapon.type.toUpperCase() : 'NOT EQUIPPED'}</span><h3>${weapon ? weapon.name : 'Equip a Weapon'}</h3><p>${weapon ? `${weapon.stat} · R${weaponRefinement(weapon.id)} · ${weapon.effect}` : 'Open the Armory and equip a matching weapon first.'}</p><div class="mg-pq-level-line"><b>Lv.${weapon ? weaponLv : 0}</b><span class="mg-pq-level-track"><i style="width:${weapon ? weaponLv / 40 * 100 : 0}%"></i></span><b>40</b></div><div class="mg-pq-upgrade-stats"><span>Weapon bonus<strong>${weapon ? `+${weaponBonusNow}% <i>→ +${weaponBonusNext}%</i>` : '—'}</strong></span><span>Refinement<strong>${weapon ? `R${weaponRefinement(weapon.id)}` : '—'}</strong></span><span>Copies<strong>${weapon ? progress.weaponInventory[weapon.id] || 0 : '—'}</strong></span></div><button type="button" class="mg-pq-btn" data-upgrade-weapon ${canWeapon ? '' : 'disabled'}>${weapon && weaponLv < 40 ? `ENHANCE · ${weaponLv} → ${weaponLv + 1}` : (weapon ? 'MAX LEVEL' : 'WEAPON REQUIRED')}</button><small class="mg-pq-upgrade-cost">${weapon ? `Cost: ${wCost.mora.toLocaleString()} Mora · ${wCost.ore} Enhancement Ore · have ${(progress.materials['enhancement-ore'] || 0)}` : 'Defeat enemies, open chests, and clear bosses for materials.'}</small></div></article>
          </div>
          <div class="mg-pq-upgrade-resources"><span><b>Adventurer’s Wit</b> ${(progress.materials['adventurer-wit'] || 0)}</span><span><b>Enhancement Ore</b> ${(progress.materials['enhancement-ore'] || 0)}</span><span><b>Regional Sigils</b> ${(progress.materials['regional-sigil'] || 0)}</span><span><b>Mora</b> ${progress.mora.toLocaleString()}</span></div>
          <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-upgrade-back>&larr; ${returnLabel}</button><span class="mg-pq-disc">Permanent levels increase character HP and ATK, and weapon ATK in every new expedition.</span><button type="button" class="mg-pq-btn is-ghost" data-upgrade-armory>Open Armory</button></div>
        </div>`;
        wireGeneratedArt();
        const heroArt = ovEl.querySelector('[data-upgrade-hero-art]');
        if (heroArt) { const cg = heroArt.getContext('2d'); cg.imageSmoothingEnabled = true; cg.drawImage(SPRITES.heroModels[h.id], 0, 0); }
        ovEl.querySelector('[data-upgrade-hero]').onclick = () => {
          if (!canHero) return;
          progress.mora -= hCost.mora; progress.materials['adventurer-wit'] -= hCost.wit;
          progress.heroLevels[h.id] = heroLv + 1;
          if (player && progress.selectedHero === h.id) { const before = player.maxHp; player.maxHp = heroMaxHp(h); player.hp = Math.min(player.maxHp, player.hp + player.maxHp - before); syncHud(); }
          saveProgress(); audio.sfx(690, .1, 'triangle', .12, 1040); renderUpgrade();
        };
        const weaponButton = ovEl.querySelector('[data-upgrade-weapon]');
        weaponButton.onclick = () => {
          if (!canWeapon || !weapon) return;
          progress.mora -= wCost.mora; progress.materials['enhancement-ore'] -= wCost.ore;
          progress.weaponLevels[weapon.id] = weaponLv + 1;
          saveProgress(); audio.sfx(760, .12, 'triangle', .12, 1180); renderUpgrade();
        };
        ovEl.querySelector('[data-upgrade-back]').onclick = () => {
          if (upgradeReturn === 'pause') renderPause();
          else if (upgradeReturn === 'field-map') renderFieldMap();
          else if (upgradeReturn === 'inventory') renderInventory();
          else renderRoster();
        };
        ovEl.querySelector('[data-upgrade-armory]').onclick = () => { inventoryReturn = 'upgrade'; inventoryTab = 'weapons'; renderInventory(); };
      }

      function renderRoster() {
        screen = 'roster'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const cur = hero();
        const currentWeapon = equippedWeapon(cur.id);
        ovEl.innerHTML = `
          <div class="mg-pq-roster-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">${activeRegion.name} &middot; ${activeRegion.sub} &middot; ${progress.unlocked.length}/${HEROES.length} CHARACTERS</span><h2 class="mg-pq-ribbon">A Familiar Roster</h2></div><div class="mg-pq-primo-pill">◆ ${progress.primos.toLocaleString()} Primogems</div></div>
            <div class="mg-pq-roster-scroll" data-r="cols"></div>
            <div class="mg-pq-roster-foot">
              <div class="mg-pq-roster-port">${posterMarkup('hero', cur.id, 'mg-pq-roster-poster')}<canvas width="240" height="300" data-r="portrait"></canvas></div>
              <div class="mg-pq-roster-detail"><div class="mg-pq-roster-detail__head"><strong>${cur.name}</strong><span>${cur.nation} &middot; Lv.${characterLevel(cur.id)} &middot; ${'★'.repeat(cur.star)} &middot; ${ELEM[cur.elem].label} &middot; ${cur.weapon} &middot; C${progress.constellations[cur.id] || 0}</span></div><div class="mg-pq-equipped-mini">${currentWeapon ? posterMarkup('weapon', currentWeapon.id, 'mg-pq-equipped-poster') : '<span class="mg-pq-weapon-placeholder">—</span>'}<span><small>EQUIPPED · ${currentWeapon ? `${'★'.repeat(currentWeapon.star)} ${currentWeapon.name} · Lv.${weaponLevel(currentWeapon.id)} · R${weaponRefinement(currentWeapon.id)}` : 'NO WEAPON'}</small><b>${currentWeapon ? currentWeapon.effect : 'Open the Armory to equip a weapon.'}</b></span><button type="button" class="mg-pq-btn is-ghost" data-act="armory">ARMORY</button></div><div class="mg-pq-roster-kit"><div><strong>[NA] ${cur.na.name}</strong>${cur.na.desc}</div><div><strong>[C] ${cur.ca.name}</strong>${cur.ca.desc}</div><div><strong>[E] ${cur.es.name}</strong>${cur.es.desc}</div><div><strong>[Q] ${cur.eb.name}</strong>${cur.eb.desc}</div></div></div>
              <div class="mg-pq-roster-actions"><button type="button" class="mg-pq-btn is-ghost" data-act="wish">Wish</button><button type="button" class="mg-pq-btn is-ghost" data-act="party">Party</button><button type="button" class="mg-pq-btn is-ghost" data-act="upgrade">Upgrade</button><button type="button" class="mg-pq-btn is-ghost" data-act="back">Back</button><button type="button" class="mg-pq-btn" data-act="go" ${isUnlocked(cur.id) ? '' : 'disabled'}>PLAY AS ${cur.name.toUpperCase()} &rarr;</button></div>
            </div>
          </div>`;
        const portrait = ovEl.querySelector('[data-r="portrait"]');
        const pg = portrait.getContext('2d'); pg.imageSmoothingEnabled = true; pg.drawImage(SPRITES.heroModels[cur.id], 0, 0);
        const cols = ovEl.querySelector('[data-r="cols"]');
        HEROES.forEach((h, i) => {
          const unlocked = isUnlocked(h.id);
          const col = document.createElement('button'); col.type = 'button';
          col.className = `mg-pq-hcol ${i === heroIdx ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}`;
          col.style.background = `linear-gradient(180deg,${ELEM[h.elem].col} 0%,${ELEM[h.elem].dark} 100%)`;
          if (i === heroIdx) { const tag = document.createElement('span'); tag.className = 'mg-pq-hcol__you'; tag.innerHTML = 'You<i></i>'; col.appendChild(tag); }
          col.innerHTML += `<span class="mg-pq-hcol__top"><b>${ELEM[h.elem].label}</b><span class="mg-pq-hcol__stars">${'★'.repeat(h.star)}</span></span>`;
          const poster = document.createElement('canvas'); poster.className = 'mg-pq-generated-art mg-pq-hcol__poster'; poster.width = 240; poster.height = 320; poster.dataset.pqPoster = 'hero'; poster.dataset.pqPosterId = h.id; poster.setAttribute('aria-hidden', 'true');
          const sprite = document.createElement('canvas'); sprite.width = 32; sprite.height = 36; sprite.setAttribute('aria-hidden', 'true');
          sprite.getContext('2d').drawImage(SPRITES.heroes[h.id][i === heroIdx ? 1 : 0], 0, 0);
          const name = document.createElement('span'); name.className = 'mg-pq-hcol__name'; name.textContent = h.name;
          const constBadge = document.createElement('span'); constBadge.className = 'mg-pq-hcol__const'; constBadge.textContent = unlocked ? `C${progress.constellations[h.id] || 0}` : 'LOCKED';
          col.append(poster, sprite, name, constBadge); col.setAttribute('aria-label', `${h.name}, ${h.star} star${unlocked ? '' : ', locked'}`);
          col.onclick = () => {
            if (!unlocked) { wishBanner = h.id === 'skirk' ? 'limited' : 'standard'; wishReturn = 'roster'; renderWish(); return; }
            setPartyLeader(h.id); audio.sfx(600 + i * 20, .07, 'triangle', .09); renderRoster();
          };
          cols.appendChild(col);
        });
        wireGeneratedArt();
        ovEl.querySelector('[data-act="back"]').onclick = () => rosterReturn === 'region' ? renderRegionSelect() : (rosterReturn === 'pause' ? renderPause() : renderTitle());
        ovEl.querySelector('[data-act="wish"]').onclick = () => { wishBanner = 'limited'; wishReturn = 'roster'; renderWish(); };
        ovEl.querySelector('[data-act="party"]').onclick = () => { partyReturn = 'roster'; selectedRegionView = activeRegion.id; renderParty(); };
        ovEl.querySelector('[data-act="upgrade"]').onclick = () => { upgradeReturn = 'roster'; renderUpgrade(); };
        ovEl.querySelector('[data-act="armory"]').onclick = () => { inventoryReturn = 'roster'; inventoryTab = 'weapons'; renderInventory(); };
        ovEl.querySelector('[data-act="go"]').onclick = () => { if (isUnlocked(hero().id)) { commitRegionChoice(); startRun(); } };
      }

      const FOUR_STAR_POOL = HEROES.filter((h) => h.star === 4 && !h.free).map((h) => h.id);
      const WEAPON_3_POOL = WEAPONS.filter((w) => w.star === 3);
      const WEAPON_4_POOL = WEAPONS.filter((w) => w.star === 4);
      const WEAPON_5_POOL = WEAPONS.filter((w) => w.star === 5 && !WEAPON_FEATURED_IDS.includes(w.id));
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
              progress.guaranteedLimited = false;
              return { hero: HEROES.find((h) => h.id === 'skirk'), rarity: 5, featured: true };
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
        return { weapon: WEAPON_3_POOL[Math.floor(Math.random() * WEAPON_3_POOL.length)], rarity: 3 };
      }

      function pullWeapon() {
        const pity = progress.weaponPity + 1;
        const chance5 = pity >= 80 ? 1 : (pity >= 63 ? Math.min(.99, .007 + (pity - 62) * .065) : .007);
        progress.weaponPity = pity;
        progress.weaponFourPity++;
        if (Math.random() < chance5) {
          progress.weaponPity = 0; progress.weaponFourPity = 0;
          let weapon;
          if (progress.guaranteedWeapon) {
            weapon = WEAPON_BY_ID[progress.weaponTarget];
            progress.guaranteedWeapon = false;
          } else if (Math.random() < .75) {
            weapon = WEAPON_BY_ID[WEAPON_FEATURED_IDS[Math.floor(Math.random() * WEAPON_FEATURED_IDS.length)]];
            progress.guaranteedWeapon = weapon.id !== progress.weaponTarget;
          } else {
            weapon = WEAPON_5_POOL[Math.floor(Math.random() * WEAPON_5_POOL.length)];
            progress.guaranteedWeapon = true;
          }
          return { weapon, rarity: 5, featured: WEAPON_FEATURED_IDS.includes(weapon.id), pathHit: weapon.id === progress.weaponTarget };
        }
        if (progress.weaponFourPity >= 10 || Math.random() < .061) {
          progress.weaponFourPity = 0;
          return { weapon: WEAPON_4_POOL[Math.floor(Math.random() * WEAPON_4_POOL.length)], rarity: 4 };
        }
        return { weapon: WEAPON_3_POOL[Math.floor(Math.random() * WEAPON_3_POOL.length)], rarity: 3 };
      }

      function recordWeaponPull(result) {
        const weapon = result.weapon;
        if (!weapon) return;
        const copies = Math.max(0, Number(progress.weaponInventory[weapon.id]) || 0);
        progress.weaponInventory[weapon.id] = Math.min(999999, copies + 1);
        if (copies === 0) progress.weaponRefinements[weapon.id] = 1;
        else progress.weaponRefinements[weapon.id] = Math.min(5, weaponRefinement(weapon.id) + 1);
        result.duplicate = copies > 0;
        result.refinement = weaponRefinement(weapon.id);
        const active = hero();
        if (!progress.equippedWeapons[active.id] && active.weapon === weapon.type) progress.equippedWeapons[active.id] = weapon.id;
      }

      function renderWish() {
        screen = 'wish'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const limited = wishBanner === 'limited';
        const weaponBanner = wishBanner === 'weapon';
        const featured = HEROES.find((h) => h.id === 'skirk');
        const standard = ['diluc', 'jean', 'mona'].map((id) => HEROES.find((h) => h.id === id));
        const targetWeapon = WEAPON_BY_ID[progress.weaponTarget] || WEAPON_BY_ID.azurelight;
        const partnerWeapon = WEAPON_BY_ID[WEAPON_FEATURED_IDS.find((id) => id !== targetWeapon.id)];
        const bannerTitle = weaponBanner ? 'Epitome Invocation' : (limited ? 'Void Star’s Return' : 'Wanderlust Invocation');
        const bannerTag = weaponBanner ? 'WEAPON EVENT WISH · EPITOME INVOCATION' : (limited ? 'LIMITED EVENT WISH · VOID STAR’S RETURN' : 'STANDARD WISH · WANDERLUST INVOCATION');
        const bannerDescription = weaponBanner
          ? 'Two featured weapons share the spotlight. Choose your path; a missed target guarantees your selected weapon on a future five-star wish.'
          : (limited
            ? 'A starless rift opens. The featured 5★ Cryo Sword wielder is Skirk; a lost 50/50 guarantees the featured hero on your next 5★.'
            : `Wanderlust Invocation features ${STANDARD_IDS.length} five-star heroes from across Teyvat. Standard wishes never expire.`);
        const detailsCopy = weaponBanner
          ? 'Each Wish costs 160 Primogems. Base 5★ rate is 0.7%; soft pity starts at 63 and the hard guarantee is 80. Featured weapons share a 75% rate. A missed featured path guarantees your selected weapon at the next 5★; a 4★ is guaranteed within 10 wishes.'
          : `Each Wish costs 160 Primogems. Base 5★ rate is 0.6%; soft pity starts at 74 and the hard guarantee is 90. ${limited ? 'The event 5★ is a 50/50; losing guarantees Skirk next time.' : `The Standard pool has ${STANDARD_IDS.length} five-star heroes from across Teyvat.`} A 4★ is guaranteed within 10 wishes.`;
        const pity = limited ? progress.limitedPity : (weaponBanner ? progress.weaponPity : progress.standardPity);
        const fourPity = weaponBanner ? progress.weaponFourPity : (limited ? progress.limitedFourPity : progress.standardFourPity);
        const pityMax = weaponBanner ? 80 : 90;
        const softPity = weaponBanner ? 63 : 74;
        const pityFill = Math.min(100, Math.max(0, pity / pityMax * 100));
        const softPityMark = softPity / pityMax * 100;
        const tabs = [
          { id: 'limited', label: 'Limited Event · Void Star’s Return', kind: 'hero', artId: featured.id, active: limited },
          { id: 'weapon', label: 'Weapon Event · Epitome Invocation', kind: 'weapon', artId: targetWeapon.id, active: weaponBanner },
          { id: 'standard', label: 'Standard · Wanderlust Invocation', kind: 'hero', artId: standard[0].id, active: !limited && !weaponBanner }
        ];
        const bannerArt = weaponBanner
          ? `<div class="mg-wsim-banner__weapon-set">${[targetWeapon, partnerWeapon].map((weapon, index) => `<button type="button" class="mg-wsim-banner__weapon ${index === 0 ? 'is-featured' : ''}" data-weapon-target="${weapon.id}" aria-pressed="${index === 0}">${posterMarkup('weapon', weapon.id, 'mg-wsim-banner__weapon-poster')}<span>${weapon.name}</span><small>${'★'.repeat(weapon.star)} · ${weapon.type}${index === 0 ? ' · SELECTED PATH' : ''}</small></button>`).join('')}</div>`
          : `<div class="mg-wsim-banner__cast">${(limited
            ? [{ hero: featured, role: 'is-main' }]
            : standard.map((h, index) => ({ hero: h, role: `is-standard is-standard-${index + 1}` }))).map(({ hero: character, role }) => `<div class="mg-wsim-banner__figure ${role}">${heroFigureMarkup(character.id, 'mg-wsim-banner__figure-art')}<span>${character.name}</span></div>`).join('')}</div>`;
        const featuredLabel = weaponBanner ? targetWeapon.name : (limited ? featured.name : 'Standard 5★ heroes');
        const featuredStars = weaponBanner ? targetWeapon.star : (limited ? featured.star : 5);
        const bannerTone = weaponBanner ? 'weapon' : (limited ? 'event' : 'standard');
        const guaranteeStatus = weaponBanner
          ? (progress.guaranteedWeapon ? 'FEATURED PATH GUARANTEED' : 'EPITOMIZED PATH')
          : (limited ? (progress.guaranteedLimited ? 'FEATURED 5★ GUARANTEED' : 'FEATURED 5★ · 50/50') : 'STANDARD POOL');
        const poolSummary = weaponBanner ? '5★ Featured Weapons' : (limited ? '4★ characters & refinements' : `${STANDARD_IDS.length} five-star heroes`);
        ovEl.innerHTML = `
          <section class="mg-wsim-banner tone-${bannerTone}">
            <header class="mg-wsim-banner__header">
              <div class="mg-wsim-banner__heading"><span>PAIMON QUEST · WISHING PLATFORM</span><h1>Wish Upon the Stars</h1><small>${bannerTag}</small></div>
              <div class="mg-wsim-banner__balance"><span>◇</span><b data-ui="primos">${progress.primos.toLocaleString()}</b><small>Primogems</small></div>
              <nav class="mg-wsim-banner__tabs" role="tablist" aria-label="Wish banners">${tabs.map((tab) => `<button type="button" class="mg-wsim-banner__tab ${tab.active ? 'is-active' : ''}" data-banner="${tab.id}" role="tab" aria-selected="${tab.active}">${posterMarkup(tab.kind, tab.artId, 'mg-wsim-banner__tab-art')}<span>${tab.label}</span></button>`).join('')}</nav>
            </header>
            <main class="mg-wsim-banner__panel">
              <div class="mg-wsim-banner__copy"><span class="mg-wsim-banner__kicker">${weaponBanner ? 'WEAPON EVENT WISH' : (limited ? 'LIMITED EVENT WISH' : 'STANDARD WISH')}</span><h2>${bannerTitle}</h2><p>${bannerDescription}</p><div class="mg-wsim-banner__promise">Every 10 wishes is guaranteed to include at least one 4★ or higher item.</div><div class="mg-wsim-banner__focus"><small>${weaponBanner ? 'FEATURED WEAPON' : (limited ? 'FEATURED CHARACTER' : 'STANDARD POOL')}</small><b>${featuredLabel}</b><span>${'★'.repeat(featuredStars)}${weaponBanner ? ` · ${targetWeapon.type}` : (limited ? ` · ${featured.weapon} · ${featured.elem.toUpperCase()}` : '')}</span></div><div class="mg-wsim-banner__rate-chips"><span class="is-featured">${weaponBanner ? '5★ FEATURED' : (limited ? '5★ SKIRK' : '5★ STANDARD POOL')}</span><span>${poolSummary}</span></div></div>
              <div class="mg-wsim-banner__art" aria-label="${featuredLabel} banner artwork"><div class="mg-wsim-banner__art-glow"></div>${bannerArt}<div class="mg-wsim-banner__art-caption"><small>FEATURED WISH</small><b>${featuredLabel}</b><span>${'★'.repeat(featuredStars)}</span></div></div>
            </main>
            <footer class="mg-wsim-banner__footer">
              <div class="mg-wsim-banner__footer-meta"><div class="mg-wsim-banner__pity"><span>5★ PITY <b>${pity} / ${pityMax}</b></span><div class="mg-wsim-banner__pity-track" role="progressbar" aria-label="Five-star pity progress" aria-valuemin="0" aria-valuemax="${pityMax}" aria-valuenow="${pity}"><i style="width:${pityFill}%"></i><em style="left:${softPityMark}%"></em></div><small>4★ GUARANTEE ${fourPity} / 10 · SOFT PITY ${softPity}</small></div><span class="mg-wsim-banner__footer-chip">${guaranteeStatus}</span><span class="mg-wsim-banner__footer-chip is-supply">DAILY SUPPLY · +1,600</span><div class="mg-wsim-banner__wish-buttons"><button type="button" class="mg-wsim-banner__wish" data-wish-count="1" ${progress.primos < 160 ? 'disabled' : ''}><span>Wish ×1</span><small>160 Primogems</small></button><button type="button" class="mg-wsim-banner__wish is-ten" data-wish-count="10" ${progress.primos < 1600 ? 'disabled' : ''}><span>Wish ×10</span><small>1,600 Primogems</small></button></div></div>
              <div class="mg-wsim-banner__footer-bottom"><div class="mg-wsim-banner__utility"><button type="button" data-act="back">← TITLE</button><button type="button" data-act="settings">SETTINGS</button><button type="button" data-act="details">DETAILS</button><button type="button" data-act="inventory">INVENTORY</button></div><button type="button" class="mg-wsim-banner__roster" data-act="roster">A FAMILIAR ROSTER →</button></div>
            </footer>
            <div class="mg-wsim-details" data-wsim-details hidden><div class="mg-wsim-details__panel" role="dialog" aria-modal="true" aria-labelledby="mg-wsim-details-title"><button type="button" class="mg-wsim-details__close" data-act="details-close" aria-label="Close details">×</button><span class="mg-wsim-banner__kicker">WISH DETAILS</span><h2 id="mg-wsim-details-title">Probabilities &amp; Rules</h2><p>${detailsCopy}</p><div class="mg-wsim-details__rates"><span>5★ item <b>${weaponBanner ? '0.7%' : '0.6%'}</b></span><span>4★ item <b>${weaponBanner ? '6.1%' : '5.1%'}</b></span><span>3★ weapon <b>Guaranteed within 10</b></span></div></div></div>
          </section>`;
        wireGeneratedArt();
        wirePixelFigures();
        ovEl.querySelectorAll('[data-banner]').forEach((button) => button.onclick = () => { wishBanner = button.dataset.banner; audio.sfx(560, .07, 'triangle', .1); renderWish(); });
        ovEl.querySelectorAll('[data-weapon-target]').forEach((button) => button.onclick = () => { progress.weaponTarget = button.dataset.weaponTarget; saveProgress(); renderWish(); });
        ovEl.querySelectorAll('[data-wish-count]').forEach((button) => button.onclick = () => performWish(Number(button.dataset.wishCount)));
        ovEl.querySelector('[data-act="back"]').onclick = () => wishReturn === 'roster' ? renderRoster() : (wishReturn === 'party' ? renderParty() : renderTitle());
        ovEl.querySelector('[data-act="settings"]').onclick = () => { prevScreen = 'wish'; renderSettings(); };
        ovEl.querySelector('[data-act="details"]').onclick = () => { ovEl.querySelector('[data-wsim-details]').hidden = false; };
        ovEl.querySelector('[data-act="details-close"]').onclick = () => { ovEl.querySelector('[data-wsim-details]').hidden = true; };
        ovEl.querySelector('[data-wsim-details]').onclick = (event) => { if (event.target === event.currentTarget) event.currentTarget.hidden = true; };
        ovEl.querySelector('[data-act="inventory"]').onclick = () => { inventoryReturn = 'wish'; inventoryTab = 'weapons'; renderInventory(); };
        ovEl.querySelector('[data-act="roster"]').onclick = () => { rosterReturn = 'title'; renderRoster(); };
      }

      function renderInventory() {
        screen = 'inventory'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const activeWeapon = equippedWeapon(hero().id);
        const weaponCount = Object.values(progress.weaponInventory).reduce((sum, n) => sum + n, 0);
        const tabButton = (id, label) => `<button type="button" class="mg-pq-inv-tab ${inventoryTab === id ? 'is-active' : ''}" data-inv-tab="${id}" role="tab" aria-selected="${inventoryTab === id}">${label}</button>`;
        let content = '';
        let tool = '';
        if (inventoryTab === 'weapons') {
          const filters = ['all', 'Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst'];
          const shown = WEAPONS.filter((w) => (weaponFilter === 'all' || w.type === weaponFilter));
          tool = `<div class="mg-pq-inv-filters" role="group" aria-label="Filter weapons">${filters.map((f) => `<button type="button" class="mg-pq-inv-filter ${weaponFilter === f ? 'is-active' : ''}" data-weapon-filter="${f}">${f === 'all' ? 'All weapons' : f}</button>`).join('')}</div>`;
          content = shown.map((w) => {
            const copies = progress.weaponInventory[w.id] || 0;
            const isEquipped = progress.equippedWeapons[hero().id] === w.id;
            const canEquip = copies > 0 && w.type === hero().weapon;
            return `<article class="mg-pq-inv-card mg-pq-inv-weapon ${copies ? '' : 'is-locked'}" style="--inv-rarity:${weaponRarityColor(w.star)}"><div class="mg-pq-inv-art">${posterMarkup('weapon', w.id, 'mg-pq-inv-poster')}<span class="mg-pq-inv-stars">${'★'.repeat(w.star)}</span></div><div class="mg-pq-inv-copy"><strong>${w.name}</strong><small>${w.type} · ${w.stat}</small><p>${w.effect}</p><span class="mg-pq-inv-owned">${copies ? `${copies} ${copies === 1 ? 'copy' : 'copies'} · Lv.${weaponLevel(w.id)} · R${weaponRefinement(w.id)}` : 'Not yet obtained'}</span></div>${canEquip ? `<button type="button" class="mg-pq-btn ${isEquipped ? '' : 'is-ghost'}" data-equip-weapon="${w.id}" ${isEquipped ? 'disabled' : ''}>${isEquipped ? 'EQUIPPED' : 'EQUIP'}</button>` : `<span class="mg-pq-inv-type">${copies ? `USE ON ${w.type.toUpperCase()} USER` : 'WISH TO OBTAIN'}</span>`}</article>`;
          }).join('');
        } else if (inventoryTab === 'characters') {
          content = HEROES.map((h, i) => {
            const unlocked = isUnlocked(h.id);
            const selected = hero().id === h.id;
            const w = equippedWeapon(h.id);
            return `<button type="button" class="mg-pq-inv-card mg-pq-inv-character ${unlocked ? '' : 'is-locked'} ${selected ? 'is-selected' : ''}" data-inv-hero="${h.id}" style="--inv-rarity:${h.star === 5 ? '#f6c84e' : '#bba6ef'}"><span class="mg-pq-inv-character__art">${posterMarkup('hero', h.id, 'mg-pq-inv-char-poster')}</span><span class="mg-pq-inv-char-name">${h.name}</span><small>${h.nation} · ${'★'.repeat(h.star)} · ${ELEM[h.elem].label}</small><span class="mg-pq-inv-owned">${unlocked ? `Lv.${characterLevel(h.id)} · ${w ? w.name : 'No weapon equipped'}` : 'Locked · Wish to unlock'}</span></button>`;
          }).join('');
        } else {
          content = MATERIALS.map((m) => {
            const count = Number(progress.materials[m.id]) || 0;
            return `<article class="mg-pq-inv-card mg-pq-inv-material ${count ? '' : 'is-locked'}" style="--inv-rarity:${m.color}"><span class="mg-pq-material-icon">${m.icon}</span><div class="mg-pq-inv-copy"><strong>${m.name}</strong><small>${m.kind}</small><span class="mg-pq-inv-owned">${count.toLocaleString()} collected</span></div></article>`;
          }).join('');
        }
        ovEl.innerHTML = `
          <div class="mg-pq-inventory-screen">
            <div class="mg-pq-screen-bar"><div><span class="mg-pq-disc">${hero().name.toUpperCase()} · ${hero().weapon.toUpperCase()} · COLLECTION LOG</span><h2 class="mg-pq-ribbon">Armory &amp; Inventory</h2></div><div class="mg-pq-inventory-balance"><span>${progress.unlocked.length}/${HEROES.length} heroes</span><b>${weaponCount} weapon copies</b><span>${Object.values(progress.materials).reduce((sum, n) => sum + n, 0)} materials</span><span>${progress.mora.toLocaleString()} Mora</span></div></div>
            <div class="mg-pq-inv-overview"><label>Current adventurer<select data-inv-active-hero>${HEROES.filter((h) => isUnlocked(h.id)).map((h) => `<option value="${h.id}" ${h.id === hero().id ? 'selected' : ''}>${h.name} · ${h.weapon}</option>`).join('')}</select></label><div class="mg-pq-inv-current-weapon">${activeWeapon ? posterMarkup('weapon', activeWeapon.id, 'mg-pq-equipped-poster') : '<span class="mg-pq-weapon-placeholder">—</span>'}<span><small>ACTIVE WEAPON</small><b>${activeWeapon ? activeWeapon.name : 'No weapon equipped'}</b></span></div><span class="mg-pq-disc">Weapon bonuses apply in combat. Matching types only.</span><button type="button" class="mg-pq-btn is-ghost" data-act="upgrade">UPGRADE</button></div>
            <div class="mg-pq-inv-toolbar" role="tablist" aria-label="Inventory categories">${tabButton('weapons', `Weapons · ${weaponCount}`)}${tabButton('characters', `Characters · ${progress.unlocked.length}/${HEROES.length}`)}${tabButton('materials', `Materials · ${Object.values(progress.materials).reduce((sum, n) => sum + n, 0)}`)}</div>
            ${tool}
            <div class="mg-pq-inv-grid ${inventoryTab === 'characters' ? 'is-characters' : ''}" data-inv-grid>${content}</div>
            <div class="mg-pq-screen-bar"><button type="button" class="mg-pq-btn is-ghost" data-act="back">&larr; Back</button><span class="mg-pq-disc">Bosses and enemies add regional drops · duplicate weapons refine to R5.</span>${inventoryReturn === 'wish' ? '<button type="button" class="mg-pq-btn" data-act="wish">Return to Wishes</button>' : (inventoryReturn === 'upgrade' ? '<button type="button" class="mg-pq-btn" data-act="upgrade">Return to Training</button>' : '<button type="button" class="mg-pq-btn" data-act="roster">A Familiar Roster</button>')}</div>
          </div>`;
        wireGeneratedArt();
        ovEl.querySelectorAll('[data-inv-tab]').forEach((btn) => btn.onclick = () => { inventoryTab = btn.dataset.invTab; renderInventory(); });
        ovEl.querySelectorAll('[data-weapon-filter]').forEach((btn) => btn.onclick = () => { weaponFilter = btn.dataset.weaponFilter; inventoryTab = 'weapons'; renderInventory(); });
        ovEl.querySelectorAll('[data-equip-weapon]').forEach((btn) => btn.onclick = () => {
          const w = WEAPON_BY_ID[btn.dataset.equipWeapon];
          if (!w || !progress.weaponInventory[w.id] || w.type !== hero().weapon) return;
          progress.equippedWeapons[hero().id] = w.id; saveProgress(); audio.sfx(720, .08, 'triangle', .11, 1080); renderInventory();
        });
        ovEl.querySelectorAll('[data-inv-hero]').forEach((btn) => btn.onclick = () => {
          const idx = HEROES.findIndex((h) => h.id === btn.dataset.invHero);
          if (idx < 0 || !isUnlocked(HEROES[idx].id)) return;
          setPartyLeader(HEROES[idx].id); renderInventory();
        });
        const activeHeroSelect = ovEl.querySelector('[data-inv-active-hero]');
        activeHeroSelect.onchange = () => {
          const idx = HEROES.findIndex((h) => h.id === activeHeroSelect.value);
          if (idx < 0 || !isUnlocked(HEROES[idx].id)) return;
          setPartyLeader(HEROES[idx].id); renderInventory();
        };
        ovEl.querySelector('[data-act="upgrade"]').onclick = () => { upgradeReturn = 'inventory'; renderUpgrade(); };
        ovEl.querySelector('[data-act="back"]').onclick = () => {
          if (inventoryReturn === 'wish') renderWish();
          else if (inventoryReturn === 'roster') renderRoster();
          else if (inventoryReturn === 'upgrade') renderUpgrade();
          else if (inventoryReturn === 'field-map') renderFieldMap();
          else renderTitle();
        };
        const wishBtn = ovEl.querySelector('[data-act="wish"]');
        if (wishBtn) wishBtn.onclick = () => { wishReturn = inventoryReturn === 'wish' ? wishReturn : 'title'; renderWish(); };
        const rosterBtn = ovEl.querySelector('[data-act="roster"]');
        if (rosterBtn) rosterBtn.onclick = () => { rosterReturn = 'title'; renderRoster(); };
        const upgradeBtn = ovEl.querySelector('[data-act="upgrade"]');
        if (upgradeBtn) upgradeBtn.onclick = () => renderUpgrade();
      }

      function performWish(count) {
        const cost = count * 160;
        if (progress.primos < cost) { audio.sfx(150, .12, 'square', .08, 90); return; }
        progress.primos -= cost;
        const results = [];
        const weaponBanner = wishBanner === 'weapon';
        let gotFour = false;
        for (let i = 0; i < count; i++) {
          let result = weaponBanner ? pullWeapon() : pullCharacter(wishBanner);
          if (count === 10 && i === 9 && !gotFour && result.rarity < 4) {
            result = weaponBanner
              ? { weapon: WEAPON_4_POOL[Math.floor(Math.random() * WEAPON_4_POOL.length)], rarity: 4 }
              : { hero: HEROES.find((h) => h.id === FOUR_STAR_POOL[Math.floor(Math.random() * FOUR_STAR_POOL.length)]), rarity: 4, featured: false };
            if (weaponBanner) progress.weaponFourPity = 0;
            else progress[wishBanner === 'limited' ? 'limitedFourPity' : 'standardFourPity'] = 0;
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
          }
          if (result.weapon) {
            recordWeaponPull(result);
            if (result.rarity === 3 && !weaponBanner) progress.primos += 20;
            if (result.rarity === 3 && weaponBanner) progress.materials.stardust = Math.min(999999, (progress.materials.stardust || 0) + 1);
          }
          results.push(result);
        }
        saveProgress(); audio.sfx(660, .11, 'triangle', .13, 990); setTimeout(() => audio.sfx(880, .16, 'sine', .12, 1320), 125);
        renderWish(); showWishReveal(results);
      }

      // Adapted from Wish Simulator's `Wish.jsx` rarity/quantity routing:
      // single pulls keep their own 3★/4★/5★ reveal; multi-pulls use the
      // 4★ sequence unless a 5★ appears. We render that sequence locally in
      // Canvas instead of reusing the reference project's game-captured MP4s.
      function wishAnimationTier(results) {
        const isSingleItem = results.length === 1;
        const is5StarItem = results.some((item) => Number(item.rarity) >= 5);
        const is4StarItem = results.some((item) => Number(item.rarity) >= 4);
        return isSingleItem
          ? (is5StarItem ? 5 : (is4StarItem ? 4 : 3))
          : (is5StarItem ? 5 : 4);
      }

      function showWishReveal(results) {
        screen = 'wish'; hudEl.hidden = true; ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay'; ovEl.style.padding = '0';
        const animationRarity = wishAnimationTier(results);
        const wishTones = animationRarity >= 5
          ? { skyTop: '#092048', skyMid: '#2367a6', skyHorizon: '#c4e5f7', haze: 'rgba(255,198,108,.3)', streak: '#ffcf6c', flare: '#fff9e8', spark: '#ffd981' }
          : (animationRarity >= 4
            ? { skyTop: '#09214e', skyMid: '#2865ad', skyHorizon: '#bddff5', haze: 'rgba(187,151,255,.27)', streak: '#d7b2ff', flare: '#fff8ff', spark: '#c6a0ff' }
            : { skyTop: '#082451', skyMid: '#2373b7', skyHorizon: '#c8e9f8', haze: 'rgba(81,199,255,.28)', streak: '#69e1ff', flare: '#f3fdff', spark: '#7ce7ff' });
        // Use the reference simulator's compact, descending-rarity result flow,
        // with this game's own locally drawn hero and weapon posters.
        const sortedResults = results.slice().sort((a, b) => (Number(b.rarity) || 3) - (Number(a.rarity) || 3));
        const escapeCardText = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
        const cards = sortedResults.map((result, index) => {
          const rarity = Math.max(3, Math.min(5, Number(result.rarity) || 3));
          const isHero = !!result.hero;
          const rawName = isHero ? result.hero.name : (result.weapon ? result.weapon.name : 'Unknown item');
          const name = escapeCardText(rawName);
          const shortWeaponName = result.weapon && result.weapon.id === 'thrilling-tales' ? 'Thrilling Tales'
            : (result.weapon && result.weapon.id === 'white-iron-greatsword' ? 'White Iron' : rawName);
          const displayName = escapeCardText(shortWeaponName);
          const badge = isHero ? (result.duplicate ? `C${Math.max(1, result.constellation || 1)}` : 'NEW') : '';
          const reward = result.weapon && rarity === 3
            ? (wishBanner === 'weapon' ? '+1 Stardust' : '+20 Primogems')
            : '';
          const art = isHero
            ? posterMarkup('hero', result.hero.id, 'mg-wsim-result-art')
            : posterMarkup('weapon', result.weapon.id, 'mg-wsim-result-art');
          const label = `${name}, ${rarity} star${result.duplicate ? ', duplicate' : ''}`;
          return `<article class="mg-wsim-result-card r${rarity} ${isHero ? 'is-character' : 'is-weapon'} ${reward ? 'has-reward' : ''}" role="listitem" aria-label="${label}" style="--result-order:${index}">${art}${badge ? `<span class="mg-wsim-result-badge">${badge}</span>` : ''}<div class="mg-wsim-result-copy"><span class="mg-wsim-result-name" title="${name}">${displayName}</span><span class="mg-wsim-result-stars" aria-label="${rarity} stars">${'★'.repeat(rarity)}</span>${reward ? `<small class="mg-wsim-result-reward">${reward}</small>` : ''}</div></article>`;
        }).join('');
        ovEl.innerHTML = `
          <div class="mg-pq-wish-fx mg-wsim-starfall" data-rarity="${animationRarity}" data-pull-kind="${results.length === 1 ? 'single' : 'multi'}">
            <canvas data-wfx="canvas" aria-hidden="true"></canvas>
            <div class="mg-pq-wish-stage-copy" data-wfx="stage" role="status" aria-live="polite"><span>${wishBanner === 'weapon' ? 'EPITOMIZED PATH · STARFALL' : 'CONSTELLATION FATE · STARFALL'}</span><b>Fate in flight</b><small>${animationRarity}★ animation · ${results.length === 1 ? 'single wish' : `${results.length} wishes`}</small></div>
            <button type="button" class="mg-pq-wish-skip" data-wfx="skip">SKIP STARFALL &rarr;</button>
            <section class="mg-wsim-results" data-wfx="results" hidden>
              <header class="mg-wsim-results__head"><h2>Wish Results</h2><span>Primogems remaining: <strong>${progress.primos.toLocaleString()}</strong></span></header>
              <div class="mg-wsim-results__grid ${results.length === 1 ? 'is-single' : ''}" data-wfx="grid" data-results-count="${results.length}" role="list" aria-label="${results.length} Wish results" hidden>${cards}</div>
              <div class="mg-wsim-results__actions"><button type="button" class="mg-pq-btn" data-wfx="close" hidden>CONTINUE</button></div>
            </section>
          </div>`;
        wireGeneratedArt();
        const canvas = ovEl.querySelector('[data-wfx="canvas"]');
        const ctx2 = canvas.getContext('2d');
        const resizeFx = () => { const rect = ovEl.getBoundingClientRect(); const width = Math.max(1, Math.floor(rect.width)); const height = Math.max(1, Math.floor(rect.height)); if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; } };
        resizeFx();
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = reduceMotion ? 700 : 3800;
        const started = performance.now();
        let wishResultsShown = false;
        const stars = Array.from({ length: 72 }, (_, i) => ({
          x: ((i * 7919) % 997) / 997,
          y: ((i * 3571) % 991) / 991,
          r: .5 + (i % 4) * .48,
          phase: (i * 1.71) % 6.28,
          a: .12 + (i % 5) * .075
        }));
        const clamp01 = (v) => Math.max(0, Math.min(1, v));
        const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
        const drawStar = (x, y, outer, inner, rotation = 0) => {
          ctx2.save(); ctx2.translate(x, y); ctx2.rotate(rotation); ctx2.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer;
            const px = Math.cos(a) * r, py = Math.sin(a) * r;
            if (!i) ctx2.moveTo(px, py); else ctx2.lineTo(px, py);
          }
          ctx2.closePath(); ctx2.fill(); ctx2.restore();
        };
        const paint = (now) => {
          if (!canvas.isConnected || wishResultsShown) return;
          resizeFx();
          const w = canvas.width, h = canvas.height, elapsedMs = now - started, t = elapsedMs / 1000;
          ctx2.clearRect(0, 0, w, h);

          // Original Canvas-only gradient sky; no image plates or generated image files.
          const sky = ctx2.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, wishTones.skyTop); sky.addColorStop(.48, wishTones.skyMid); sky.addColorStop(1, wishTones.skyHorizon);
          ctx2.fillStyle = sky; ctx2.fillRect(0, 0, w, h);
          const veil = ctx2.createRadialGradient(w * .43, h * .34, 0, w * .43, h * .34, Math.max(w, h) * .74);
          veil.addColorStop(0, wishTones.haze); veil.addColorStop(.55, 'rgba(216,239,255,.08)'); veil.addColorStop(1, 'rgba(5,20,53,.12)');
          ctx2.fillStyle = veil; ctx2.fillRect(0, 0, w, h);

          // Sparse twinkles keep the sky deep without drawing a portal or a UI-like star chart.
          for (const star of stars) {
            const twinkle = .5 + .5 * Math.sin(t * 2.4 + star.phase);
            ctx2.globalAlpha = star.a * twinkle;
            ctx2.fillStyle = '#f3fbff'; ctx2.beginPath(); ctx2.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2); ctx2.fill();
            if (star.r > 1.6) {
              ctx2.globalAlpha *= .6; ctx2.fillRect(star.x * w - 3, star.y * h, 6, .7); ctx2.fillRect(star.x * w, star.y * h - 3, .7, 6);
            }
          }
          ctx2.globalAlpha = 1;

          // The fate-star drops from the upper-left toward the cloud bank, with an extended luminous tail.
          const flight = easeOut((elapsedMs - 235) / (duration * .73));
          const cometX = w * (-.085 + .86 * flight);
          const cometY = h * (-.11 + 1.02 * flight) + Math.sin(flight * Math.PI) * h * .012;
          const tailX = w * .5, tailY = Math.min(h * .82, tailX * (w / h) * .98);
          const size = Math.max(13, Math.min(w, h) * (.022 + (animationRarity - 3) * .005));
          if (elapsedMs > 130 && elapsedMs < duration) {
            ctx2.save();
            ctx2.globalCompositeOperation = 'lighter';
            const trail = ctx2.createLinearGradient(cometX - tailX, cometY - tailY, cometX, cometY);
            trail.addColorStop(0, 'rgba(255,255,255,0)'); trail.addColorStop(.32, wishTones.streak); trail.addColorStop(1, wishTones.flare);
            ctx2.strokeStyle = trail; ctx2.lineCap = 'round'; ctx2.shadowColor = wishTones.spark;
            ctx2.shadowBlur = animationRarity >= 5 ? 42 : 30; ctx2.lineWidth = Math.max(11, w * .021);
            ctx2.beginPath(); ctx2.moveTo(cometX - tailX, cometY - tailY); ctx2.lineTo(cometX, cometY); ctx2.stroke();

            // A second, thinner core gives the descending beam the bright split-trail silhouette in the reference.
            ctx2.shadowBlur = 0; ctx2.strokeStyle = 'rgba(255,255,255,.86)'; ctx2.lineWidth = Math.max(2, w * .0034);
            ctx2.beginPath(); ctx2.moveTo(cometX - tailX * .83, cometY - tailY * .83); ctx2.lineTo(cometX, cometY); ctx2.stroke();
            ctx2.strokeStyle = wishTones.spark; ctx2.globalAlpha = .38; ctx2.lineWidth = Math.max(1, w * .0018);
            ctx2.beginPath(); ctx2.moveTo(cometX - tailX * .57 - 4, cometY - tailY * .57 + 4); ctx2.lineTo(cometX - 2, cometY + 2); ctx2.stroke();

            for (let i = 0; i < 34; i++) {
              const q = i / 34, x = cometX - tailX * q + Math.sin(t * 5 + i) * 2.2, y = cometY - tailY * q + Math.cos(t * 4 + i) * 2.2;
              const alpha = (1 - q) * (.3 + (i % 4) * .14), radius = (1 - q) * (1.1 + (i % 3) * 1.6);
              ctx2.globalAlpha = alpha; ctx2.fillStyle = i % 5 === 0 ? wishTones.flare : wishTones.spark;
              ctx2.beginPath(); ctx2.arc(x, y, radius, 0, Math.PI * 2); ctx2.fill();
            }
            ctx2.globalAlpha = 1; ctx2.shadowColor = wishTones.spark; ctx2.shadowBlur = animationRarity >= 5 ? 38 : 26;
            ctx2.fillStyle = wishTones.flare; drawStar(cometX, cometY, size * 1.48, size * .28, t * 1.3);
            ctx2.shadowBlur = 0; ctx2.fillStyle = wishTones.spark; drawStar(cometX, cometY, size * .76, size * .24, -t * .8);
            ctx2.fillStyle = 'rgba(255,255,255,.9)'; ctx2.fillRect(cometX - 1, cometY - size * 1.7, 2, size * 3.4); ctx2.fillRect(cometX - size * 1.7, cometY - 1, size * 3.4, 2);

            if (elapsedMs > duration * .72) {
              const impact = clamp01((elapsedMs - duration * .72) / (duration * .22));
              const burst = ctx2.createRadialGradient(cometX, cometY, 1, cometX, cometY, Math.max(w, h) * .46 * impact);
              burst.addColorStop(0, 'rgba(255,255,255,.72)'); burst.addColorStop(.12, wishTones.spark); burst.addColorStop(1, 'rgba(255,255,255,0)');
              ctx2.globalAlpha = (1 - impact) * .72; ctx2.fillStyle = burst; ctx2.fillRect(0, 0, w, h);
            }
            ctx2.globalAlpha = 1; ctx2.restore();
          }
          if (elapsedMs >= duration) { showWishResults(); return; }
          wishRaf = requestAnimationFrame(paint);
        };
        wishRaf = requestAnimationFrame(paint);
        const showWishResults = () => {
          if (wishResultsShown) return;
          wishResultsShown = true;
          clearTimeout(wishTimer); cancelAnimationFrame(wishRaf); wishRaf = 0;
          const resultView = ovEl.querySelector('[data-wfx="results"]');
          const grid = ovEl.querySelector('[data-wfx="grid"]');
          if (!resultView || !grid || !canvas.isConnected) return;
          ovEl.querySelector('.mg-pq-wish-fx').classList.add('is-results');
          canvas.hidden = true;
          ovEl.querySelector('[data-wfx="skip"]').hidden = true;
          ovEl.querySelector('[data-wfx="stage"]').hidden = true;
          resultView.hidden = false;
          grid.hidden = false;
          ovEl.querySelector('[data-wfx="close"]').hidden = false;
        };
        ovEl.querySelector('[data-wfx="close"]').onclick = () => renderWish();
        ovEl.querySelector('[data-wfx="skip"]').onclick = showWishResults;
        wishTimer = setTimeout(showWishResults, duration + 220);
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
          else if (prevScreen === 'wish') renderWish();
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
        hudEl.hidden = false;
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        ovEl.innerHTML = `
          <div class="mg-pq-modal">
            <h2>Paused</h2>
            <p>${hero().name} &middot; Wave ${wave}/${runMaxWaves()} &middot; Lv.${player ? `${player.lv}/${activeRegion.maxLevel}` : 1}<br/>Score <strong>${Math.round(score).toLocaleString()}</strong> &middot; ${reactions} Elemental Reactions</p>
            <div class="mg-pq-btn-row">
              <button type="button" class="mg-pq-btn" data-a="resume">Resume</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="map">World Map</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="party">Party</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="upgrade">Training Grounds</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="set">Settings</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="restart">Change Hero</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="title">Title</button>
            </div>
          </div>
        `;
        ovEl.querySelector('[data-a="resume"]').onclick = () => { screen = 'play'; ovEl.hidden = true; lastTs = performance.now(); };
        ovEl.querySelector('[data-a="set"]').onclick = () => { prevScreen = 'pause'; renderSettings(); };
        ovEl.querySelector('[data-a="map"]').onclick = () => openWorldMap('pause');
        ovEl.querySelector('[data-a="party"]').onclick = () => { partyReturn = 'pause'; renderParty(); };
        ovEl.querySelector('[data-a="upgrade"]').onclick = () => { upgradeReturn = 'pause'; renderUpgrade(); };
        ovEl.querySelector('[data-a="restart"]').onclick = () => { rosterReturn = 'pause'; renderRoster(); };
        ovEl.querySelector('[data-a="title"]').onclick = () => renderTitle();
      }

      function completeRegion() {
        const firstClear = !progress.completedRegions.includes(activeRegion.id);
        const rewardLines = [];
        if (firstClear) {
          progress.completedRegions = normalizeCompletedRegions([...progress.completedRegions, activeRegion.id]);
          const heroReward = activeRegion.rewardHero ? HEROES.find((candidate) => candidate.id === activeRegion.rewardHero) : null;
          if (heroReward) {
            if (!progress.unlocked.includes(heroReward.id)) {
              progress.unlocked.push(heroReward.id);
              rewardLines.push(`${heroReward.name} joins your roster`);
            } else {
              const oldConstellation = Math.max(0, Number(progress.constellations[heroReward.id]) || 0);
              if (oldConstellation < 6) {
                progress.constellations[heroReward.id] = oldConstellation + 1;
                rewardLines.push(`${heroReward.name} constellation ${oldConstellation + 1}`);
              } else {
                progress.primos += 160;
                rewardLines.push(`${heroReward.name} already at C6 · +160 bonus Primogems`);
              }
            }
          }
          const weaponReward = WEAPON_BY_ID[activeRegion.rewardWeapon];
          if (weaponReward) {
            progress.weaponInventory[weaponReward.id] = Math.min(999999, (progress.weaponInventory[weaponReward.id] || 0) + 1);
            progress.weaponLevels[weaponReward.id] = Math.max(1, Number(progress.weaponLevels[weaponReward.id]) || 1);
            progress.weaponRefinements[weaponReward.id] = Math.max(1, Number(progress.weaponRefinements[weaponReward.id]) || 1);
            if (heroReward && heroReward.weapon === weaponReward.type) progress.equippedWeapons[heroReward.id] = weaponReward.id;
            rewardLines.push(`${weaponReward.name} · 5★ weapon`);
          }
          const primos = Math.round(300 * activeRegion.mult);
          progress.primos += primos;
          progress.mora = Math.min(999999999, progress.mora + 5000);
          progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 8);
          rewardLines.push(`+${primos} Primogems · +5,000 Mora · +8 Enhancement Ore`);
        } else {
          const primos = Math.round(120 * activeRegion.mult);
          progress.primos += primos;
          progress.mora = Math.min(999999999, progress.mora + 1800);
          progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 3);
          rewardLines.push(`Repeat clear · +${primos} Primogems · +1,800 Mora · +3 Enhancement Ore`);
        }
        progress.selectedRegion = activeRegion.id;
        saveProgress();
        const regionIndex = REGIONS.findIndex((region) => region.id === activeRegion.id);
        return {
          firstClear,
          rewardText: rewardLines.join(' · '),
          nextRegionId: REGIONS[regionIndex + 1]?.id || null
        };
      }

      function completeDomainTrial() {
        const primos = Math.round(120 * activeRegion.mult);
        progress.primos += primos;
        progress.mora = Math.min(999999999, progress.mora + 1800);
        progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 3);
        const bossDrop = BOSS_MATERIAL_BY_REGION[activeRegion.id];
        if (bossDrop) progress.materials[bossDrop] = Math.min(999999, (progress.materials[bossDrop] || 0) + 1);
        saveProgress();
        return `Domain cache · +${primos} Primogems · +1,800 Mora · +3 Enhancement Ore · +1 ${MATERIAL_BY_ID[bossDrop]?.name || 'boss relic'}`;
      }

      function claimBossChest(chest) {
        const index = chests.indexOf(chest);
        if (index < 0) return '';
        chests.splice(index, 1);
        score += 200;
        if (player) player.hp = Math.min(player.maxHp, player.hp + 20);
        progress.mora = Math.min(999999999, progress.mora + 360);
        progress.materials['adventurer-wit'] = Math.min(999999, (progress.materials['adventurer-wit'] || 0) + 2);
        progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 1);
        progress.primos += 10;
        saveProgress();
        return 'Boss treasure chest · +10 Primogems · +360 Mora · +2 Adventurer’s Wit · +1 Enhancement Ore';
      }

      function endRun(result = {}) {
        if (screen === 'over') return;
        screen = 'over';
        const victory = !!result.victory;
        const domain = result.domain ?? runMode === 'domain';
        const finalScore = Math.max(10, Math.round(score));
        const prevBest = hub.getBest(BEST_KEY, 0);
        const isBest = finalScore > prevBest;
        if (isBest) hub.setBest(BEST_KEY, finalScore);
        if (hub.recordScore) {
          hub.recordScore('paimon', 'quest', finalScore, {
            meta: {
              submode: 'paimon_quest',
              mode: domain ? 'domain' : 'expedition',
              victory,
              hero: hero().id,
              region: activeRegion.id,
              wave,
              level: player ? player.lv : 1,
              kills,
              reactions
            }
          });
        }
        audio.sfx(victory ? 880 : 260, victory ? .24 : .35, victory ? 'triangle' : 'sawtooth', .1, victory ? 1320 : 95);
        ovEl.hidden = false;
        ovEl.className = 'mg-pq-overlay mg-pq-draft-bg';
        ovEl.style.padding = '20px';
        const title = victory ? (domain ? 'Domain Cleared!' : 'Region Complete!') : (isBest ? 'New Best Run!' : 'Adventure Complete');
        const nextRegion = result.nextRegionId ? REGIONS.find((region) => region.id === result.nextRegionId) : null;
        ovEl.innerHTML = `
          <div class="mg-pq-modal mg-pq-result-modal ${victory ? 'is-victory' : 'is-defeat'}">
            <h2>${title}</h2>
            <p>
              <strong>${hero().name}</strong> (${ELEM[hero().elem].label})<br/>
              ${domain ? `${activeRegion.name} Domain Trial` : activeRegion.name}<br/>
              Score: <strong style="color:#fde047;font-size:18px">${finalScore.toLocaleString()}</strong><br/>
              Wave ${wave}/${runMaxWaves()} &middot; Lv.${player ? `${player.lv}/${activeRegion.maxLevel}` : 1} &middot; ${kills} Defeated &middot; ${reactions} Reactions
            </p>
            ${victory ? `<div class="mg-pq-clear-rewards"><b>${domain ? 'TRIAL REWARDS' : (result.firstClear ? 'FIRST-CLEAR REWARDS' : 'REPEAT-CLEAR REWARDS')}</b><span>${result.rewardText || 'Rewards added to your inventory.'}</span></div>` : ''}
            <div class="mg-pq-btn-row">
              ${victory ? `<button type="button" class="mg-pq-btn" data-a="continue">${nextRegion ? `Continue to ${nextRegion.name} →` : 'Return to World Atlas'}</button>` : `<button type="button" class="mg-pq-btn" data-a="again">${domain ? 'Retry Domain' : 'Retry Region'}</button>`}
              <button type="button" class="mg-pq-btn is-ghost" data-a="roster">Party &amp; Roster</button>
              <button type="button" class="mg-pq-btn is-ghost" data-a="title">Title</button>
            </div>
          </div>
        `;
        const again = ovEl.querySelector('[data-a="again"]');
        if (again) again.onclick = () => startRun(runMode);
        const continueButton = ovEl.querySelector('[data-a="continue"]');
        if (continueButton) continueButton.onclick = () => {
          if (nextRegion) selectedRegionView = nextRegion.id;
          else selectedRegionView = activeRegion.id;
          mapOrigin = 'title';
          renderRegionSelect();
        };
        ovEl.querySelector('[data-a="roster"]').onclick = () => { rosterReturn = 'title'; renderParty(); };
        ovEl.querySelector('[data-a="title"]').onclick = () => renderTitle();
      }

      function startRun(mode = 'expedition') {
        if (!isRegionAccessible(activeRegion.id, progress.completedRegions)) {
          selectedRegionView = availableRegionId(progress.completedRegions);
          mapOrigin = 'title'; renderRegionSelect(); return;
        }
        runMode = mode === 'domain' ? 'domain' : 'expedition';
        bossSpawned = false;
        const h = hero();
        if (!isUnlocked(h.id)) { renderWish(); return; }
        if (!progress.party.includes(h.id)) setPartyLeader(h.id);
        progress.selectedHero = h.id; progress.selectedRegion = activeRegion.id; selectedRegionView = activeRegion.id; saveProgress();
        regionPat = g.createPattern(SPRITES.regions[activeRegion.id], 'repeat');
        const startHp = heroMaxHp(h);
        player = {
          x: 0, y: 0, vx: 0, vy: 0, facing: 1, aimAng: 0,
          hp: startHp, maxHp: startHp, lv: 1, xp: 0, xpNeed: 24,
          cdNa: 0, cdCa: 0, cdEs: 0, energy: 35,
          invuln: 0, dashT: 0, dashVx: 0, dashVy: 0,
          pyronadoT: 0, rainT: 0, rainTick: 0, sparksT: 0, sparksTick: 0,
          ravenT: 0, ravenTick: 0, rainShield: 0, atkBuffT: 0
        };
        enemies = []; projs = []; gems = []; chests = []; zones = []; floats = []; sparks = []; turrets = []; fieldSigils = [];
        sigilsFoundThisRun = 0;
        if (runMode === 'expedition') fieldSigils.push({ x: 280, y: -188, seed: 0 }, { x: -315, y: 255, seed: 1 }, { x: 168, y: 624, seed: 2 });
        builds = {}; pendingLevels = 0; draftChoices = [];
        elapsed = 0; spawnCd = 0.4; chestCd = 15; score = 0; kills = 0; reactions = 0; wave = 1;
        autoDumptyCd = 1.5; autoRainCd = 1.2; autoOzCd = 1.4; autoFrostCd = 1.8; autoWindCd = 2.0;
        nextTipCd = 10; shakeT = 0;
        shrine = { x: activeRegion.id === 'abyss' ? -210 : 280, y: activeRegion.id === 'inazuma' ? 210 : -190, cd: 0 };
        initFences();

        // Draw the lead and party portraits once at expedition start.
        syncActiveHeroHud();
        const tipAvatar = q('tip-avatar');
        const tipAvatarG = tipAvatar.getContext('2d');
        tipAvatarG.imageSmoothingEnabled = false;
        tipAvatarG.clearRect(0, 0, tipAvatar.width, tipAvatar.height);
        tipAvatarG.drawImage(SPRITES.paimon[0], 0, 0);
        syncPartyHud();
        syncBuildsHud();
        syncTouchVisibility();

        screen = 'play';
        hudEl.hidden = false;
        ovEl.hidden = true;
        lastTs = performance.now();
        audio.startBgm();
        audio.sfx(523, 0.1, 'triangle', 0.12, 784);
        showTip(runMode === 'domain' ? `Domain trial begins! Clear three waves, then defeat the guardian. Normal attacks are manual—click or tap to strike.` : `Let's go, ${h.name}! Survey three sigils, then clear the final boss. Normal attacks are manual—click or tap to strike.`);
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
        const characterScale = 1 + (characterLevel(h.id) - 1) * .035;
        const weapon = equippedWeapon(h.id);
        const refine = weapon ? weaponRefinement(weapon.id) : 1;
        const weaponLv = weapon ? weaponLevel(weapon.id) : 1;
        const signatureBonus = weapon && weapon.id === 'azurelight' && h.elem === 'cryo' ? .08 : (weapon && weapon.id === 'mistsplitter' ? .05 : 0);
        const weaponBonus = weapon ? 1 + weapon.atkBonus + (refine - 1) * .018 + (weaponLv - 1) * .025 + signatureBonus : 1;
        const buff = player.atkBuffT > 0 ? 1.45 : 1;
        return h.atk * witch * constellation * lvScale * characterScale * weaponBonus * buff;
      }

      function gainEnergy(amt) {
        if (!player) return;
        const weapon = equippedWeapon();
        const refine = weapon ? weaponRefinement(weapon.id) : 1;
        const energyRecharge = weapon && weapon.stat === 'Energy Recharge' ? 1.12 + (refine - 1) * .018 : 1;
        const favonius = weapon && weapon.id.startsWith('favonius-') ? 1 + refine * .045 : 1;
        const fav = (1 + (builds.fav || 0) * 0.22) * energyRecharge * favonius;
        player.energy = Math.min(100, player.energy + amt * fav);
      }

      function cooldownMultiplier() {
        const weapon = equippedWeapon();
        const refine = weapon ? weaponRefinement(weapon.id) : 1;
        const sacrificial = weapon && weapon.id === 'sacrificial-sword' ? Math.max(.82, 1 - refine * .035) : 1;
        return Math.pow(0.86, builds.fav || 0) * Math.max(.76, 1 - constellationLevel() * .025) * sacrificial;
      }

      function damageEnemy(e, rawDmg, elem, kbX = 0, kbY = 0, allowReact = true) {
        if (e.dead) return;
        const weapon = equippedWeapon();
        const refine = weapon ? weaponRefinement(weapon.id) : 1;
        const critRate = weapon && weapon.stat === 'CRIT Rate' ? (weapon.star >= 5 ? .12 : .06) + (refine - 1) * .008 : .04;
        const critDamage = weapon && weapon.stat === 'CRIT DMG' ? (weapon.star >= 5 ? .44 : .25) + (refine - 1) * .04 : 0;
        const critical = Math.random() < critRate;
        let dmg = rawDmg * (0.92 + Math.random() * 0.16) * (critical ? 1.5 + critDamage : 1);
        let col = critical ? '#fff0b3' : (elem ? ELEM[elem].col : '#ffffff');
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
        addFloat(e.x + (Math.random() - 0.5) * 14, e.y - e.r - 4, critical ? `CRIT ${Math.round(dmg)}` : String(Math.round(dmg)), col, 'dmg');
        if (e.hp <= 0) {
          e.dead = true;
          kills++;
          score += Math.round((e.boss ? 1050 : (e.kind === 'herald' ? 240 : (e.kind === 'mita' ? 160 : 40))) * activeRegion.mult);
          gainEnergy(e.boss ? 35 : (e.kind === 'herald' ? 12 : 5));
          progress.mora = Math.min(999999999, progress.mora + (e.boss ? 1000 : (e.kind === 'herald' ? 130 : 28)));
          const witDrop = e.boss ? 4 : (e.kind === 'mita' || e.kind === 'herald' ? 2 : 1);
          progress.materials['adventurer-wit'] = Math.min(999999, (progress.materials['adventurer-wit'] || 0) + witDrop);
          if (e.boss || kills % 5 === 0) progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + (e.boss ? 3 : 1));
          addSparks(e.x, e.y, e.elem ? ELEM[e.elem].col : '#fde047', e.boss || e.kind === 'herald' ? 16 : 6);
          gems.push({ x: e.x, y: e.y, val: e.xp, big: e.boss || e.kind === 'mita' || e.kind === 'herald' });
          const dropId = e.boss ? BOSS_MATERIAL_BY_REGION[activeRegion.id] : ENEMY_MATERIAL_BY_KIND[e.kind];
          if (dropId) progress.materials[dropId] = Math.min(999999, (progress.materials[dropId] || 0) + 1);
          saveProgressSoon();
          if (e.boss) {
            const bossChest = { x: e.x + 24, y: e.y };
            chests.push(bossChest);
            const chestReward = claimBossChest(bossChest);
            const primosEarned = Math.round(80 * activeRegion.mult);
            progress.primos += primosEarned;
            saveProgress();
            const drop = MATERIAL_BY_ID[dropId];
            if (drop) addFloat(e.x, e.y - 92, `+1 ${drop.name.toUpperCase()}`, drop.color, 'react');
            showTip(`${e.bossName} defeated! +${primosEarned} Primogems, ${drop ? drop.name : 'a boss relic'}, and the treasure chest is yours!`);
            if (runMode === 'domain') {
              const rewards = completeDomainTrial();
              endRun({ victory: true, domain: true, rewardText: [rewards, chestReward].filter(Boolean).join(' · ') });
            } else {
              const completion = completeRegion();
              endRun({ victory: true, domain: false, firstClear: completion.firstClear, rewardText: [completion.rewardText, chestReward].filter(Boolean).join(' · '), nextRegionId: completion.nextRegionId });
            }
          } else if (e.kind === 'herald') {
            const drop = MATERIAL_BY_ID[dropId];
            if (drop) addFloat(e.x, e.y - 62, `+1 ${drop.name.toUpperCase()}`, drop.color, 'react');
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
        const cdMult = cooldownMultiplier();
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
        const cdMult = cooldownMultiplier();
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
      function spawnFinalBoss() {
        if (!player || bossSpawned) return;
        bossSpawned = true;
        spawnEnemy('regionalBoss');
      }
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
            xp: 180, flashT: 0, freezeT: 0, boss: true, bossName: runMode === 'domain' ? `${activeRegion.name} Domain Guardian` : activeRegion.boss,
            phase: 1, attackCd: 2.3, attackT: 0, targetX: x, targetY: y,
            telegraphR: 118, phaseCallout: 0
          });
          showTip(`${runMode === 'domain' ? `${activeRegion.name} Domain Guardian` : activeRegion.boss} descends! Watch for the glowing ground telegraph!`);
          return;
        }

        const roll = Math.random();
        const slimeElems = ['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro'];
        if (wave >= 4 && roll < 0.11) {
          enemies.push({ x, y, r: 25, hp: 138 * sc, maxHp: 138 * sc, spd: 48, dmg: 14, kind: 'herald', elem: 'hydro', aura: 'hydro', auraT: 9, xp: 34, flashT: 0, freezeT: 0, attackCd: 1.8, castT: 0, castX: x, castY: y });
        } else if (roll < 0.55) {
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

        const nextWave = Math.min(runMaxWaves(), 1 + Math.floor(elapsed / 18));
        if (nextWave !== wave) {
          wave = nextWave;
          score += wave * 120;
          if (wave === runMaxWaves()) {
            if (runMode === 'domain' || sigilsFoundThisRun >= 3) spawnFinalBoss();
            else showTip(`Final wave ${wave}/${runMaxWaves()}! Find all three regional sigils to summon ${activeRegion.boss}.`);
          } else showTip(`Wave ${wave}/${runMaxWaves()}! Elemental hordes incoming!`);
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
        if (!bossSpawned && spawnCd <= 0) {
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
              showTip(`${e.bossName}: phase ${phaseNow} — keep moving through the telegraph!`);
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
                  const shape = activeRegion.bossShape;
                  const n = e.phase >= 3 ? 9 : 5;
                  const aim = Math.atan2(player.y - e.y, player.x - e.x);
                  for (let b = 0; b < n; b++) {
                    let ang;
                    if (shape === 'dragon') ang = aim + (b - (n - 1) / 2) * (e.phase >= 3 ? .2 : .24);
                    else if (shape === 'crab') {
                      const half = Math.ceil(n / 2), side = b < half ? -1 : 1, rank = b % half;
                      ang = aim + side * (.2 + rank * .24);
                    } else if (shape === 'thunder') ang = (b / n) * Math.PI * 2 + (e.phase >= 3 ? elapsed * .42 : Math.PI / 4);
                    else if (shape === 'geovishap') ang = (b / n) * Math.PI * 2 + Math.PI / 8;
                    else ang = (b / n) * Math.PI * 2 + elapsed * .78;
                    const speed = 170 + e.phase * 28;
                    projs.push({ x: e.x, y: e.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 9, dmg: e.dmg * .34, col: ELEM[activeRegion.element].col, life: 1.35, hostile: true, shape: 'orb' });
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
          if (e.kind === 'herald') {
            if (e.castT > 0) {
              e.castT -= dt;
              if (e.castT <= 0) {
                const tx = e.castX - e.x, ty = e.castY - e.y;
                const td = Math.max(1, Math.hypot(tx, ty));
                projs.push({ x: e.x, y: e.y, vx: (tx / td) * 240, vy: (ty / td) * 240, r: 9, dmg: 14, col: '#67e8f9', life: 2.2, hostile: true, shape: 'orb' });
                addSparks(e.x, e.y, '#67e8f9', 8);
              }
            } else if (d < 520) {
              e.attackCd -= dt;
              if (e.attackCd <= 0) {
                e.attackCd = 3.1;
                e.castT = .56;
                e.castX = player.x; e.castY = player.y;
                zones.push({ x: e.castX, y: e.castY, r: 34, col: '#67e8f9', t: 0, life: e.castT, ring: true, telegraph: true });
                addFloat(e.x, e.y - e.r - 16, 'HYDRO BOLT', '#67e8f9', 'react');
              }
            }
            const move = e.castT > 0 ? 0 : (d < 245 ? -.62 : (d > 390 ? .72 : .12));
            e.x += (dx / d) * e.spd * dt * move;
            e.y += (dy / d) * e.spd * dt * move;
          } else {
            e.x += (dx / d) * e.spd * dt;
            e.y += (dy / d) * e.spd * dt;
          }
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

        // Regional sigils turn roaming away from the central road into a small survey quest.
        for (let i = fieldSigils.length - 1; i >= 0; i--) {
          const sigil = fieldSigils[i];
          if (Math.hypot(player.x - sigil.x, player.y - sigil.y) >= 34) continue;
          fieldSigils.splice(i, 1); sigilsFoundThisRun++;
          progress.materials['regional-sigil'] = Math.min(999999, (progress.materials['regional-sigil'] || 0) + 1);
          progress.mora = Math.min(999999999, progress.mora + 220);
          progress.regionExploration[activeRegion.id] = (progress.regionExploration[activeRegion.id] || 0) + 1;
          score += 180; audio.sfx(780, .12, 'sine', .12, 1320);
          addFloat(player.x, player.y - 42, `REGIONAL SIGIL ${sigilsFoundThisRun}/3`, '#fff0ad', 'react');
          if (sigilsFoundThisRun >= 3) {
            progress.primos += 80; progress.mora = Math.min(999999999, progress.mora + 450);
            progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 2);
            showTip(`Survey complete! Three ${activeRegion.name} sigils found: +80 Primogems, Mora, and Enhancement Ore.`);
            if (wave >= runMaxWaves()) spawnFinalBoss();
          }
          saveProgress();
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
            progress.mora = Math.min(999999999, progress.mora + 360);
            progress.materials['adventurer-wit'] = Math.min(999999, (progress.materials['adventurer-wit'] || 0) + 2);
            progress.materials['enhancement-ore'] = Math.min(999999, (progress.materials['enhancement-ore'] || 0) + 1);
            progress.primos += 10; saveProgress();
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
            while (player.xp >= player.xpNeed && player.lv < activeRegion.maxLevel) {
              player.xp -= player.xpNeed;
              player.lv++;
              player.xpNeed = Math.round(player.xpNeed * 1.28 + 10);
              pendingLevels++;
            }
            if (player.lv >= activeRegion.maxLevel) player.xp = 0;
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
        const weapon = equippedWeapon();
        if (weapon && weapon.stat === 'DEF') dmg *= Math.max(.78, .92 - (weaponRefinement(weapon.id) - 1) * .025);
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

        // Each biome keeps its own meandering route, painted as stepped tile runs
        // rather than a smooth vector stroke so the ground reads like a 2D map.
        const trailX = (py) => {
          if (activeRegion.id === 'liyue') return Math.sin(py / 278) * 268 + Math.cos(py / 142) * 70 + 100;
          if (activeRegion.id === 'inazuma') return Math.sin(py / 214) * 244 + Math.cos(py / 96) * 74 - 142;
          if (activeRegion.id === 'sumeru') return Math.sin(py / 298) * 246 + Math.cos(py / 121) * 66 - 118;
          if (activeRegion.id === 'fontaine') return Math.sin(py / 326) * 222 + Math.cos(py / 151) * 78 + 176;
          if (activeRegion.id === 'natlan') return Math.sin(py / 246) * 274 + Math.cos(py / 116) * 64 + 38;
          if (activeRegion.id === 'snezhnaya') return Math.sin(py / 284) * 250 + Math.cos(py / 132) * 78 - 170;
          if (activeRegion.id === 'abyss') return Math.sin(py / 254) * 296 + Math.cos(py / 103) * 69 - 52;
          return Math.sin(py / 315) * 310 + Math.cos(py / 160) * 84;
        };

        // Two off-route regional ground set pieces give the open arena a readable place identity.
        for (const patch of groundFeatures) {
          if (Math.abs(patch.x - player.x) > W * .72 || Math.abs(patch.y - player.y) > H * .72) continue;
          const x = Math.round(patch.x), y = Math.round(patch.y);
          g.fillStyle = 'rgba(15, 20, 28, .24)';
          g.fillRect(x - 56, y + 17, 112, 8);
          if (activeRegion.id === 'mondstadt' || activeRegion.id === 'fontaine') {
            polygon(g, [[x - 57, y + 3], [x - 48, y - 12], [x - 31, y - 19], [x - 8, y - 23], [x + 20, y - 20], [x + 48, y - 9], [x + 57, y + 5], [x + 44, y + 18], [x + 15, y + 23], [x - 22, y + 21], [x - 47, y + 14]], activeRegion.id === 'fontaine' ? '#416d68' : '#52794a');
            polygon(g, [[x - 48, y + 3], [x - 39, y - 9], [x - 22, y - 15], [x + 2, y - 18], [x + 31, y - 12], [x + 47, y - 4], [x + 48, y + 5], [x + 34, y + 14], [x + 8, y + 18], [x - 22, y + 15], [x - 43, y + 10]], activeRegion.id === 'fontaine' ? '#c6cdb2' : '#cfbd7d');
            polygon(g, [[x - 38, y + 2], [x - 29, y - 6], [x - 11, y - 12], [x + 13, y - 13], [x + 34, y - 5], [x + 39, y + 3], [x + 28, y + 11], [x + 5, y + 14], [x - 20, y + 11], [x - 36, y + 7]], activeRegion.id === 'fontaine' ? '#3fabb4' : '#4eabb5');
            g.fillStyle = activeRegion.id === 'fontaine' ? '#d9ffff' : '#b7f2e6';
            g.fillRect(x - 20, y - 5, 18, 3); g.fillRect(x + 11, y + 5, 14, 2); g.fillRect(x + 1, y - 9, 7, 2);
            g.fillStyle = activeRegion.id === 'fontaine' ? '#f3fff0' : '#e8e0a3';
            g.fillRect(x - 51, y + 2, 4, 3); g.fillRect(x + 42, y - 2, 5, 3); g.fillRect(x + 31, y + 13, 4, 3);
          } else if (activeRegion.id === 'liyue') {
            polygon(g, [[x - 58, y + 12], [x - 49, y - 5], [x - 31, y - 17], [x - 6, y - 21], [x + 17, y - 15], [x + 48, y - 7], [x + 58, y + 9], [x + 34, y + 21], [x - 8, y + 23], [x - 42, y + 19]], '#504234');
            polygon(g, [[x - 49, y + 7], [x - 36, y - 7], [x - 13, y - 14], [x + 12, y - 11], [x + 42, y - 4], [x + 48, y + 8], [x + 25, y + 16], [x - 12, y + 18], [x - 39, y + 14]], '#9c8054');
            g.fillStyle = '#d3b36d'; g.fillRect(x - 29, y - 5, 15, 3); g.fillRect(x + 5, y + 3, 18, 3); g.fillRect(x + 31, y - 7, 8, 3);
            g.fillStyle = '#5b4836'; g.fillRect(x - 39, y + 8, 10, 5); g.fillRect(x + 22, y + 10, 12, 4);
          } else if (activeRegion.id === 'inazuma') {
            polygon(g, [[x - 56, y + 8], [x - 43, y - 9], [x - 23, y - 17], [x + 6, y - 18], [x + 34, y - 11], [x + 54, y + 2], [x + 47, y + 16], [x + 18, y + 22], [x - 20, y + 19], [x - 45, y + 15]], '#554563');
            polygon(g, [[x - 44, y + 6], [x - 33, y - 7], [x - 8, y - 12], [x + 20, y - 9], [x + 42, y + 1], [x + 34, y + 13], [x + 7, y + 16], [x - 24, y + 14]], '#88658e');
            for (let i = 0; i < 12; i++) {
              const dx = ((i * 37 + patch.seed * 3) % 84) - 42;
              const dy = ((i * 19 + patch.seed) % 27) - 13;
              g.fillStyle = i % 3 ? '#ed9fbe' : '#ffd0e2';
              g.fillRect(x + dx, y + dy, i % 4 === 0 ? 4 : 3, 2);
            }
          } else if (activeRegion.id === 'sumeru') {
            polygon(g, [[x - 58, y + 12], [x - 45, y - 12], [x - 22, y - 23], [x + 7, y - 17], [x + 33, y - 25], [x + 57, y - 8], [x + 48, y + 16], [x + 18, y + 23], [x - 22, y + 19]], '#2d583d');
            polygon(g, [[x - 44, y + 8], [x - 29, y - 11], [x - 5, y - 16], [x + 26, y - 14], [x + 43, y - 3], [x + 34, y + 14], [x + 4, y + 17], [x - 31, y + 13]], '#4f8b4b');
            g.fillStyle = '#b7db68'; g.fillRect(x - 31, y - 7, 17, 3); g.fillRect(x + 8, y - 12, 22, 3); g.fillRect(x + 22, y + 8, 13, 3);
            g.fillStyle = '#dff29b'; g.fillRect(x - 12, y - 15, 4, 8); g.fillRect(x + 35, y - 3, 3, 10);
          } else if (activeRegion.id === 'natlan') {
            polygon(g, [[x - 58, y + 15], [x - 47, y - 12], [x - 28, y - 2], [x - 7, y - 26], [x + 10, y - 7], [x + 30, y - 22], [x + 55, y + 1], [x + 43, y + 19], [x + 8, y + 23], [x - 31, y + 19]], '#512f36');
            polygon(g, [[x - 39, y + 12], [x - 27, y - 2], [x - 8, y - 18], [x + 7, y - 1], [x + 27, y - 15], [x + 41, y + 6], [x + 20, y + 17], [x - 12, y + 19]], '#a94d34');
            g.fillStyle = '#ffb54d'; g.fillRect(x - 4, y - 8, 6, 17); g.fillRect(x + 21, y - 6, 5, 12); g.fillStyle = '#ffdf78'; g.fillRect(x - 2, y - 5, 2, 9); g.fillRect(x + 23, y - 2, 2, 6);
          } else if (activeRegion.id === 'snezhnaya') {
            polygon(g, [[x - 57, y + 13], [x - 44, y - 9], [x - 30, y + 3], [x - 8, y - 25], [x + 10, y - 4], [x + 29, y - 20], [x + 54, y + 5], [x + 40, y + 20], [x + 5, y + 22], [x - 31, y + 17]], '#527284');
            polygon(g, [[x - 37, y + 10], [x - 19, y - 15], [x - 4, y + 2], [x + 12, y - 15], [x + 35, y + 7], [x + 19, y + 17], [x - 15, y + 18]], '#a8ceda');
            g.fillStyle = '#f4ffff'; g.fillRect(x - 21, y - 12, 12, 3); g.fillRect(x + 9, y - 11, 13, 3); g.fillRect(x + 30, y + 3, 10, 3);
            g.fillStyle = '#d8f4fb'; g.fillRect(x - 4, y - 20, 3, 9); g.fillRect(x + 12, y - 11, 3, 8);
          } else {
            polygon(g, [[x - 55, y + 11], [x - 47, y - 8], [x - 26, y - 19], [x + 2, y - 22], [x + 31, y - 14], [x + 54, y - 2], [x + 49, y + 17], [x + 18, y + 23], [x - 19, y + 19], [x - 44, y + 17]], '#202039');
            polygon(g, [[x - 42, y + 9], [x - 31, y - 6], [x - 7, y - 15], [x + 20, y - 10], [x + 40, y + 1], [x + 29, y + 14], [x + 1, y + 17], [x - 28, y + 14]], '#39365e');
            g.fillStyle = '#806dba'; g.fillRect(x - 30, y + 1, 19, 2); g.fillRect(x + 6, y - 7, 24, 2); g.fillRect(x + 12, y + 10, 13, 2);
            g.fillStyle = '#b5a7f1'; g.fillRect(x - 22, y - 14, 3, 9); g.fillRect(x + 32, y - 5, 3, 10); g.fillRect(x + 1, y + 13, 3, 7);
          }
        }

        const trailStep = 16;
        const trailStart = Math.max(-WORLD_R - trailStep, Math.floor((player.y - H * .68) / trailStep) * trailStep);
        const trailEnd = Math.min(WORLD_R + trailStep, Math.ceil((player.y + H * .68) / trailStep) * trailStep);
        for (let py = trailStart; py <= trailEnd; py += trailStep) {
          const row = Math.floor((py + WORLD_R) / trailStep);
          const x = Math.round(trailX(py) / 12) * 12;
          const y = py - trailStep / 2 - 2;
          const roadW = 42 + (row % 5 === 0 ? 4 : 0);
          const edgeW = roadW + 16;
          g.fillStyle = 'rgba(28, 22, 18, .18)';
          g.fillRect(x - edgeW / 2, y + 5, edgeW, trailStep + 5);
          g.fillStyle = activeRegion.edge;
          g.fillRect(x - edgeW / 2, y, edgeW, trailStep + 5);
          g.fillStyle = shade(activeRegion.edge, -16);
          g.fillRect(x - edgeW / 2, y, edgeW, 3);
          g.fillStyle = activeRegion.path;
          g.fillRect(x - roadW / 2, y + 2, roadW, trailStep + 1);
          g.fillStyle = shade(activeRegion.path, 19);
          g.fillRect(x - roadW / 2 + 3, y + 3, roadW - 6, 3);
          g.fillStyle = shade(activeRegion.path, -14);
          g.fillRect(x - roadW / 2 + 2, y + trailStep - 2, roadW - 4, 3);
          if (row % 3 === 0) {
            g.fillStyle = shade(activeRegion.path, 12);
            g.fillRect(x - 17, y + 11, 11, 3);
            g.fillRect(x + 7, y + 16, 13, 2);
          } else if (row % 3 === 1) {
            g.fillStyle = shade(activeRegion.path, -9);
            g.fillRect(x - 8, y + 9, 14, 2);
            g.fillRect(x + 13, y + 18, 8, 2);
          }
        }

        // Region props are immutable world geometry, culled before drawing.
        for (const prop of props) {
          if (Math.abs(prop.x - player.x) > W * .62 || Math.abs(prop.y - player.y) > H * .62) continue;
          const x = Math.round(prop.x), y = Math.round(prop.y);
          g.fillStyle = 'rgba(0,0,0,.22)';
          if (prop.kind === 5) g.fillRect(x - 52, y + 12, 104, 9);
          else if (prop.kind === 6) g.fillRect(x - 23, y + 12, 46, 8);
          else g.fillRect(x - 10, y + 8, 22, 5);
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
          } else if (prop.kind === 4) {
            g.fillStyle = '#302b38'; g.fillRect(x - 5, y - 12, 12, 18); g.fillStyle = ELEM[activeRegion.element].dark; g.fillRect(x - 3, y - 9, 8, 11);
            g.fillStyle = ELEM[activeRegion.element].hi; g.fillRect(x - 1, y - 7, 4, 6);
          } else if (prop.kind === 6) {
            // A miniature regional canopy adds readable depth without hiding the 2D fighters.
            if (activeRegion.id === 'liyue') {
              g.fillStyle = '#42513c';
              polygon(g, [[x - 21, y + 6], [x - 15, y - 17], [x - 8, y + 6]], '#42513c');
              polygon(g, [[x - 13, y + 7], [x, y - 27], [x + 13, y + 7]], '#34483b');
              polygon(g, [[x + 6, y + 7], [x + 17, y - 16], [x + 27, y + 7]], '#40523d');
              px(g, x - 2, y - 18, 4, 25, '#624c35'); px(g, x - 8, y - 3, 9, 4, '#73925b'); px(g, x + 8, y - 9, 6, 3, '#8b9d60');
            } else if (activeRegion.id === 'inazuma') {
              g.fillStyle = '#402f4a'; g.fillRect(x - 21, y - 12, 42, 24); g.fillRect(x - 15, y - 19, 30, 30); g.fillRect(x - 9, y - 23, 18, 29);
              g.fillStyle = '#8e5d91'; g.fillRect(x - 17, y - 12, 34, 18); g.fillRect(x - 11, y - 19, 22, 18);
              g.fillStyle = '#e19bc2'; g.fillRect(x - 11, y - 15, 5, 4); g.fillRect(x + 5, y - 8, 7, 4); g.fillRect(x - 3, y - 22, 5, 4);
              g.fillStyle = '#59433f'; g.fillRect(x - 3, y + 1, 6, 17);
            } else if (activeRegion.id === 'fontaine') {
              g.fillStyle = '#245b59'; g.fillRect(x - 22, y - 9, 44, 22); g.fillRect(x - 16, y - 18, 32, 26); g.fillRect(x - 8, y - 22, 18, 24);
              g.fillStyle = '#3a947c'; g.fillRect(x - 17, y - 12, 31, 15); g.fillRect(x - 9, y - 19, 19, 15);
              g.fillStyle = '#a8e6bb'; g.fillRect(x - 12, y - 15, 6, 4); g.fillRect(x + 7, y - 7, 7, 3); g.fillRect(x - 2, y - 22, 5, 3);
              g.fillStyle = '#4f6250'; g.fillRect(x - 3, y + 4, 6, 14);
            } else if (activeRegion.id === 'sumeru') {
              g.fillStyle = '#315638'; g.fillRect(x - 20, y - 14, 40, 28); g.fillRect(x - 14, y - 26, 28, 34); g.fillRect(x - 7, y - 35, 15, 33);
              g.fillStyle = '#63a84c'; g.fillRect(x - 16, y - 15, 31, 22); g.fillRect(x - 11, y - 27, 21, 21);
              g.fillStyle = '#d0eb7d'; g.fillRect(x - 10, y - 21, 7, 4); g.fillRect(x + 3, y - 12, 9, 4); g.fillRect(x - 2, y - 34, 5, 3);
              g.fillStyle = '#745638'; g.fillRect(x - 3, y + 2, 6, 18);
            } else if (activeRegion.id === 'natlan') {
              polygon(g, [[x - 24, y + 10], [x - 18, y - 26], [x - 6, y + 8]], '#53383a');
              polygon(g, [[x - 10, y + 9], [x + 2, y - 42], [x + 13, y + 8]], '#8b4838');
              polygon(g, [[x + 9, y + 10], [x + 20, y - 23], [x + 28, y + 10]], '#563537');
              g.fillStyle = '#ffae4a'; g.fillRect(x, y - 20, 4, 22); g.fillStyle = '#ffe178'; g.fillRect(x + 1, y - 16, 2, 10);
              g.fillStyle = '#724039'; g.fillRect(x - 23, y + 11, 52, 4);
            } else if (activeRegion.id === 'snezhnaya') {
              polygon(g, [[x - 23, y + 10], [x - 14, y - 25], [x - 4, y + 10]], '#426574');
              polygon(g, [[x - 14, y + 10], [x + 1, y - 39], [x + 16, y + 10]], '#537f91');
              polygon(g, [[x + 7, y + 10], [x + 19, y - 24], [x + 29, y + 10]], '#466b7b');
              px(g, x - 15, y - 15, 4, 8, '#eefcff'); px(g, x - 2, y - 30, 5, 12, '#f7ffff'); px(g, x + 16, y - 17, 4, 8, '#e2f6fb');
              px(g, x - 3, y + 4, 6, 18, '#50616b');
            } else if (activeRegion.id === 'abyss') {
              polygon(g, [[x - 24, y + 9], [x - 15, y - 20], [x - 7, y + 9]], '#393858');
              polygon(g, [[x - 10, y + 8], [x + 1, y - 32], [x + 12, y + 8]], '#57508c');
              polygon(g, [[x + 7, y + 9], [x + 19, y - 18], [x + 28, y + 9]], '#393858');
              px(g, x - 14, y - 14, 3, 20, '#9e91dd'); px(g, x, y - 23, 3, 25, '#c8c5ff'); px(g, x + 17, y - 13, 3, 18, '#84dfff');
            } else {
              g.fillStyle = '#315b39'; g.fillRect(x - 22, y - 9, 44, 22); g.fillRect(x - 17, y - 17, 34, 25); g.fillRect(x - 9, y - 23, 20, 24);
              g.fillStyle = '#4f963f'; g.fillRect(x - 17, y - 11, 32, 16); g.fillRect(x - 10, y - 18, 22, 16);
              g.fillStyle = '#a8d66a'; g.fillRect(x - 13, y - 14, 7, 4); g.fillRect(x + 4, y - 8, 8, 4); g.fillRect(x - 3, y - 22, 6, 3);
              g.fillStyle = '#76583a'; g.fillRect(x - 3, y + 3, 6, 15);
            }
          } else if (activeRegion.id === 'mondstadt') {
            // A compact windmill lookout with four sail arms.
            g.fillStyle = '#eee4c8'; g.fillRect(x - 3, y - 119, 6, 71); g.fillRect(x - 39, y - 84, 78, 6);
            g.fillStyle = '#98cad0'; g.fillRect(x - 2, y - 115, 2, 24); g.fillRect(x + 15, y - 83, 20, 3); g.fillRect(x - 35, y - 83, 19, 3);
            g.fillStyle = '#554d43'; g.fillRect(x - 20, y - 58, 40, 64);
            g.fillStyle = '#d9c99b'; g.fillRect(x - 15, y - 54, 30, 60);
            polygon(g, [[x - 29, y - 56], [x, y - 78], [x + 29, y - 56]], '#554b3e');
            polygon(g, [[x - 24, y - 57], [x, y - 73], [x + 24, y - 57]], '#b78b55');
            g.fillStyle = '#354854'; g.fillRect(x - 5, y - 26, 10, 27); g.fillRect(x - 11, y - 48, 7, 9); g.fillRect(x + 4, y - 48, 7, 9);
            g.fillStyle = '#f7e6a8'; g.fillRect(x - 9, y - 46, 3, 5); g.fillRect(x + 6, y - 46, 3, 5);
            g.fillStyle = '#8b6a48'; g.fillRect(x - 28, y + 4, 56, 5);
          } else if (activeRegion.id === 'liyue') {
            // Amber-roofed multi-tier pavilion, set into a stepped stone terrace.
            g.fillStyle = '#675344'; g.fillRect(x - 24, y - 54, 48, 58);
            g.fillStyle = '#d5bd86'; g.fillRect(x - 19, y - 49, 38, 53);
            for (const tier of [-67, -48, -29]) {
              polygon(g, [[x - 38, y + tier + 10], [x, y + tier - 2], [x + 38, y + tier + 10], [x + 31, y + tier + 13], [x, y + tier + 5], [x - 31, y + tier + 13]], '#4b3a32');
              polygon(g, [[x - 35, y + tier + 7], [x, y + tier - 5], [x + 35, y + tier + 7], [x + 29, y + tier + 9], [x, y + tier + 2], [x - 29, y + tier + 9]], '#bd7040');
            }
            g.fillStyle = '#77543c'; g.fillRect(x - 6, y - 25, 12, 29); g.fillRect(x - 15, y - 39, 7, 8); g.fillRect(x + 8, y - 39, 7, 8);
            g.fillStyle = '#ffe0a0'; g.fillRect(x - 13, y - 37, 3, 4); g.fillRect(x + 10, y - 37, 3, 4);
            g.fillStyle = '#8c7956'; g.fillRect(x - 48, y + 5, 96, 7); g.fillStyle = '#d6c48f'; g.fillRect(x - 41, y + 2, 82, 4);
          } else if (activeRegion.id === 'inazuma') {
            // Shrine torii and a hanging lantern in the sakura grove.
            g.fillStyle = '#412c3a'; g.fillRect(x - 39, y - 80, 12, 84); g.fillRect(x + 27, y - 80, 12, 84);
            g.fillStyle = '#a33f57'; g.fillRect(x - 35, y - 77, 6, 77); g.fillRect(x + 31, y - 77, 6, 77);
            g.fillStyle = '#482d3a'; g.fillRect(x - 52, y - 89, 104, 11); g.fillRect(x - 45, y - 99, 90, 8);
            g.fillStyle = '#c25668'; g.fillRect(x - 49, y - 87, 98, 6); g.fillRect(x - 42, y - 97, 84, 5);
            g.fillStyle = '#452e3b'; g.fillRect(x - 21, y - 35, 42, 38); g.fillStyle = '#95605e'; g.fillRect(x - 16, y - 31, 32, 34);
            g.fillStyle = '#ffe0aa'; g.fillRect(x - 3, y - 19, 6, 22);
            g.fillStyle = '#df9dbb'; g.fillRect(x - 44, y - 66, 4, 4); g.fillRect(x + 39, y - 56, 4, 4); g.fillRect(x + 45, y - 42, 3, 3);
          } else if (activeRegion.id === 'fontaine') {
            // Fountain plinth and pale-blue column at the water's edge.
            g.fillStyle = '#456b78'; g.fillRect(x - 44, y - 2, 88, 9); g.fillStyle = '#e3eee0'; g.fillRect(x - 39, y - 7, 78, 6);
            g.fillStyle = '#6a9fa1'; g.fillRect(x - 22, y - 47, 44, 43); g.fillStyle = '#dce9da'; g.fillRect(x - 15, y - 42, 30, 40);
            polygon(g, [[x - 28, y - 44], [x, y - 62], [x + 28, y - 44]], '#507481');
            polygon(g, [[x - 23, y - 45], [x, y - 58], [x + 23, y - 45]], '#9ed3ca');
            g.fillStyle = '#5e9fa6'; g.fillRect(x - 4, y - 77, 8, 23); g.fillRect(x - 10, y - 55, 20, 5);
            g.fillStyle = '#e0f5e8'; g.fillRect(x - 2, y - 74, 4, 17); g.fillRect(x - 7, y - 56, 14, 2);
            g.fillStyle = '#8de1df'; g.fillRect(x - 33, y + 7, 66, 3);
          } else {
            // Three glassy crystal spires and a broken rift plinth.
            g.fillStyle = '#29263f'; g.fillRect(x - 44, y - 2, 88, 10); g.fillStyle = '#514878'; g.fillRect(x - 36, y - 8, 72, 7);
            polygon(g, [[x - 33, y - 8], [x - 20, y - 69], [x - 8, y - 8]], '#4c497d');
            polygon(g, [[x - 24, y - 10], [x - 20, y - 65], [x - 16, y - 10]], '#b6b1ef');
            polygon(g, [[x - 9, y - 8], [x + 7, y - 96], [x + 23, y - 8]], '#645aa1');
            polygon(g, [[x + 2, y - 11], [x + 7, y - 89], [x + 12, y - 11]], '#d2cbff');
            polygon(g, [[x + 17, y - 8], [x + 31, y - 56], [x + 43, y - 8]], '#45436f');
            g.fillStyle = '#81dcff'; g.fillRect(x + 5, y - 80, 3, 58); g.fillRect(x - 20, y - 55, 2, 37);
            g.fillStyle = '#b7a5ed'; g.fillRect(x - 10, y + 10, 20, 3);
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

        // The waypoint shrine is a stepped little statue, not a flat marker.
        g.fillStyle = 'rgba(0,0,0,0.24)';
        g.fillRect(shrine.x - 21, shrine.y + 11, 42, 7);
        g.fillStyle = shade(activeRegion.edge, -12);
        g.fillRect(shrine.x - 17, shrine.y + 5, 34, 7);
        g.fillStyle = activeRegion.path;
        g.fillRect(shrine.x - 13, shrine.y + 1, 26, 6);
        g.fillRect(shrine.x - 9, shrine.y - 23, 18, 27);
        g.fillStyle = activeRegion.edge;
        g.fillRect(shrine.x - 13, shrine.y - 27, 26, 5);
        g.fillRect(shrine.x - 7, shrine.y - 33, 14, 5);
        g.fillStyle = shade(activeRegion.path, 25);
        g.fillRect(shrine.x - 8, shrine.y - 20, 3, 19);
        g.fillRect(shrine.x - 11, shrine.y - 28, 22, 2);
        g.fillStyle = shrine.cd <= 0 ? ELEM[activeRegion.element].col : '#64748b';
        g.fillRect(shrine.x - 4, shrine.y - 18, 8, 11);
        g.fillStyle = shrine.cd <= 0 ? ELEM[activeRegion.element].hi : '#aab4c4';
        g.fillRect(shrine.x - 2, shrine.y - 16, 2, 4);
        g.fillRect(shrine.x - 8, shrine.y - 36, 16, 3);

        // Three bright regional sigils reward exploration beyond the winding road.
        for (const sigil of fieldSigils) {
          const x = Math.round(sigil.x), y = Math.round(sigil.y);
          const pulse = 1 + Math.sin(animT * 4.2 + sigil.seed) * .14;
          const color = ELEM[activeRegion.element].col, highlight = ELEM[activeRegion.element].hi;
          g.fillStyle = 'rgba(11, 17, 36, .34)';
          g.beginPath(); g.ellipse(x, y + 15, 19, 7, 0, 0, Math.PI * 2); g.fill();
          g.globalAlpha = .16 + .06 * Math.sin(animT * 3 + sigil.seed);
          g.fillStyle = color; g.beginPath(); g.arc(x, y, 30 * pulse, 0, Math.PI * 2); g.fill();
          g.globalAlpha = 1;
          g.strokeStyle = highlight; g.lineWidth = 2;
          g.beginPath(); g.arc(x, y, 20 * pulse, animT + sigil.seed, animT + sigil.seed + Math.PI * 1.35); g.stroke();
          polygon(g, [[x, y - 15 * pulse], [x + 11 * pulse, y], [x, y + 15 * pulse], [x - 11 * pulse, y]], '#14213b');
          polygon(g, [[x, y - 11 * pulse], [x + 7 * pulse, y], [x, y + 11 * pulse], [x - 7 * pulse, y]], color);
          g.fillStyle = '#fffbe3'; g.fillRect(x - 2, y - 3, 4, 6);
          g.fillStyle = highlight; g.fillRect(x - 1, y - 20 * pulse, 2, 5);
          g.font = '900 9px ui-monospace, monospace'; g.textAlign = 'center';
          g.lineWidth = 3; g.strokeStyle = '#10162a'; g.strokeText('REGIONAL SIGIL', x, y - 26 * pulse);
          g.fillStyle = '#fff4bd'; g.fillText('REGIONAL SIGIL', x, y - 26 * pulse);
        }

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

        // Small loot chests use a hard-edged lid, gold bands and a single-pixel glint.
        for (const ch of chests) {
          const cx = Math.round(ch.x), cy = Math.round(ch.y);
          g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(cx - 17, cy + 10, 34, 6);
          g.fillStyle = '#402216'; g.fillRect(cx - 16, cy - 11, 32, 22);
          g.fillStyle = '#98501f'; g.fillRect(cx - 13, cy - 13, 26, 8);
          g.fillStyle = '#c8792b'; g.fillRect(cx - 13, cy - 8, 26, 16);
          g.fillStyle = '#e4a446'; g.fillRect(cx - 10, cy - 10, 19, 3); g.fillRect(cx - 10, cy + 2, 20, 3);
          g.fillStyle = '#f4c34f'; g.fillRect(cx - 16, cy - 3, 32, 4); g.fillRect(cx - 4, cy - 5, 8, 10);
          g.fillStyle = '#fff1a8'; g.fillRect(cx - 2, cy - 3, 3, 4); g.fillRect(cx + 8, cy - 10, 3, 2);
          g.fillStyle = '#67351b'; g.fillRect(cx - 12, cy - 5, 2, 12); g.fillRect(cx + 10, cy - 5, 2, 12);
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
          const sz = e.boss ? 112 : (e.kind === 'mita' ? 80 : (e.kind === 'herald' ? 72 : (e.kind === 'slime' ? 56 : 54)));
          if (e.kind === 'boss') img = SPRITES.bosses[activeRegion.id][fr];
          else if (e.kind === 'slime') img = e.flashT > 0 ? SPRITES.slimes[e.elem][2] : SPRITES.slimes[e.elem][fr];
          else if (e.kind === 'bomb') img = e.flashT > 0 ? SPRITES.bombF : SPRITES.bomb[fr];
          else if (e.kind === 'mita') img = e.flashT > 0 ? SPRITES.mitaF : SPRITES.mita[fr];
          else if (e.kind === 'herald') img = e.flashT > 0 ? SPRITES.heraldF : SPRITES.herald[fr];
          else img = e.flashT > 0 ? SPRITES.hiliF : SPRITES.hili[fr];
          if (e.boss) {
            const bossGlow = ELEM[activeRegion.element].hi;
            const pulse = .68 + .22 * Math.sin(animT * 3.2);
            g.save();
            g.globalAlpha = .12 * pulse;
            g.fillStyle = bossGlow;
            g.beginPath(); g.ellipse(ex, ey + sz * .22, sz * .48, sz * .22, 0, 0, Math.PI * 2); g.fill();
            g.globalAlpha = .62 * pulse;
            g.strokeStyle = bossGlow; g.lineWidth = 2; g.setLineDash([8, 7]);
            g.lineDashOffset = -animT * 12;
            g.beginPath(); g.ellipse(ex, ey + sz * .22, sz * .48, sz * .22, 0, 0, Math.PI * 2); g.stroke();
            g.setLineDash([]);
            for (let i = 0; i < 6; i++) {
              const a = animT * .72 + i * Math.PI / 3;
              const nx = ex + Math.cos(a) * sz * .47, ny = ey + sz * .2 + Math.sin(a) * sz * .2;
              g.fillStyle = i < e.phase ? '#fff3bb' : bossGlow;
              g.globalAlpha = i < e.phase ? .96 : .65;
              g.fillRect(Math.round(nx - 2), Math.round(ny - 2), 4, 4);
            }
            g.restore();
          }
          if (e.kind === 'herald' && e.castT > 0) {
            g.save();
            g.globalAlpha = .5 + .22 * Math.sin(animT * 18);
            g.strokeStyle = '#67e8f9'; g.lineWidth = 2; g.setLineDash([4, 5]);
            g.beginPath(); g.arc(ex, ey, 38 + Math.sin(animT * 9) * 3, 0, Math.PI * 2); g.stroke();
            g.setLineDash([]); g.restore();
          }
          g.drawImage(img, ex - sz / 2, ey - sz / 2, sz, sz);
          if (e.boss) {
            g.save();
            const bw = 62, bh = 7, by = ey - sz * .56;
            g.fillStyle = 'rgba(8, 9, 24, .9)'; g.fillRect(ex - bw / 2 - 2, by - 2, bw + 4, bh + 4);
            g.fillStyle = '#13152b'; g.fillRect(ex - bw / 2, by, bw, bh);
            g.fillStyle = ELEM[activeRegion.element].col; g.fillRect(ex - bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), bh - 2);
            for (const mark of [.28, .66]) { g.fillStyle = '#fff1c4'; g.fillRect(ex - bw / 2 + bw * mark - 1, by - 1, 2, bh + 2); }
            g.fillStyle = '#fff'; g.font = '800 8px ui-monospace, monospace'; g.textAlign = 'center';
            g.fillText(e.attackT > 0 ? 'ATTACK WIND-UP' : `PHASE ${e.phase}`, ex, by - 6);
            g.restore();
          }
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
      q('mapbtn').onclick = () => { if (screen === 'play') renderFieldMap(); };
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
          if (k >= '1' && k <= '4') { e.preventDefault(); switchPartySlot(Number(k) - 1); }
          else if (k === 'm') { e.preventDefault(); renderFieldMap(); }
          else if (k === 'c') { e.preventDefault(); castCharged(); }
          else if (k === 'e') { e.preventDefault(); castSkill(); }
          else if (k === 'q' || k === ' ') { e.preventDefault(); castBurst(); }
          else if (k === 'p') { e.preventDefault(); renderPause(); }
          else if (k === 'tab' && pendingLevels > 0) { e.preventDefault(); openDraft(); }
        } else if (screen === 'field-map') {
          if (k === 'm' || k === 'escape') { e.preventDefault(); screen = 'play'; hudEl.hidden = false; ovEl.hidden = true; lastTs = performance.now(); }
          else if (k === 'p') { e.preventDefault(); renderPause(); }
          else if (k >= '1' && k <= '4') { e.preventDefault(); switchPartySlot(Number(k) - 1); renderFieldMap(); }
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
          if (materialSaveTimer) { clearTimeout(materialSaveTimer); saveProgress(); }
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
