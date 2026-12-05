#!/usr/bin/env node
/**
 * Auto-updater for index.html, README.md, and dynamic .github/assets/*.svg cards.
 * Syncs four public, ad-free sources (zero dependencies, Node 20+):
 *   1) Enka.Network (/api/uid/<uid>) + EnkaNetwork/API-docs metadata
 *      -> ENKA:START..END (profile stats + namecard)
 *      -> SHOWCASE:START..END (equipped characters, weapons, talents & stats)
 *   2) https://genshin-countdown.gengamer.in/
 *      -> BANNER:START..END (Event Wish countdown + America/Europe/Asia times)
 *   3) https://genshin-countdown.gengamer.in/maintenance
 *      -> MAINTENANCE:START..END (version maintenance window + compensation)
 *   4) https://genshin-countdown.gengamer.in/livestream
 *      -> LIVESTREAM:START..END (Special Program datetime)
 *      -> CODES:START..END (official HoYoverse gift links + expiry date)
 *
 * Also updates README.md pure-HTML marker blocks and regenerates strict-layout
 * SVG cards (.github/assets/traveler-stats.svg, showcase-party.svg,
 * countdowns-board.svg, event-calendar.svg) with zero emojis or text overlap.
 *
 * Usage:
 *   GENSHIN_UID=675891424 node scripts/sync-genshin.mjs
 *   node scripts/sync-genshin.mjs --uid=675891424 --dry-run
 *   node scripts/sync-genshin.mjs --uid=675891424 --force
 *   node scripts/sync-genshin.mjs --skip-banner --skip-maintenance --skip-codes
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const INDEX_PATH = path.resolve(ROOT_DIR, 'index.html');
const README_PATH = path.resolve(ROOT_DIR, 'README.md');
const ASSETS_DIR = path.resolve(ROOT_DIR, '.github', 'assets');

const ENKA_START = '/* ENKA:START */';
const ENKA_END = '/* ENKA:END */';
const SHOWCASE_START = '/* SHOWCASE:START */';
const SHOWCASE_END = '/* SHOWCASE:END */';
const BANNER_START = '/* BANNER:START */';
const BANNER_END = '/* BANNER:END */';
const MAINT_START = '/* MAINTENANCE:START */';
const MAINT_END = '/* MAINTENANCE:END */';
const LIVESTREAM_START = '/* LIVESTREAM:START */';
const LIVESTREAM_END = '/* LIVESTREAM:END */';
const CODES_START = '/* CODES:START */';
const CODES_END = '/* CODES:END */';

const README_PROFILE_START = '<!-- GENSHIN-PROFILE:START -->';
const README_PROFILE_END = '<!-- GENSHIN-PROFILE:END -->';
const README_COUNTDOWNS_START = '<!-- GENSHIN-COUNTDOWNS:START -->';
const README_COUNTDOWNS_END = '<!-- GENSHIN-COUNTDOWNS:END -->';

const USER_AGENT = 'loxdpsy-station-sync/2.0 (+https://github.com/loxdpsy/loxdpsy)';
const NAMECARDS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/namecards.json';
const AVATARS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/avatars.json';
const LOCS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/locs.json';
const GENGAMER_BANNER_URL = 'https://genshin-countdown.gengamer.in/';
const GENGAMER_MAINT_URL = 'https://genshin-countdown.gengamer.in/maintenance';
const GENGAMER_LIVESTREAM_URL = 'https://genshin-countdown.gengamer.in/livestream';
const TIMEOUT_MS = 14_000;

const TZ_PAT = '(?:UTC[+-]\\d{1,2}|UTC|GMT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|CET|CEST|IST|SGT|HKT|JST)';

const ELEMENT_MAP = {
  Ice: 'Cryo', Water: 'Hydro', Fire: 'Pyro', Electric: 'Electro',
  Wind: 'Anemo', Rock: 'Geo', Grass: 'Dendro'
};
const ELEMENT_COLORS = {
  Cryo: '#9ad8ff', Hydro: '#6eb5ff', Pyro: '#f29d85', Electro: '#c9a6ff',
  Anemo: '#7ce6cb', Geo: '#f0d27a', Dendro: '#8de68b'
};
const WEAPON_TYPE_MAP = {
  WEAPON_SWORD_ONE_HAND: 'Sword',
  WEAPON_CLAYMORE: 'Claymore',
  WEAPON_POLE: 'Polearm',
  WEAPON_BOW: 'Bow',
  WEAPON_CATALYST: 'Catalyst'
};
const STAT_LABEL_MAP = {
  FIGHT_PROP_ATTACK_PERCENT: 'ATK%',
  FIGHT_PROP_HP_PERCENT: 'HP%',
  FIGHT_PROP_DEFENSE_PERCENT: 'DEF%',
  FIGHT_PROP_CRITICAL: 'CRIT Rate',
  FIGHT_PROP_CRITICAL_HURT: 'CRIT DMG',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'Energy Recharge',
  FIGHT_PROP_ELEMENT_MASTERY: 'Elemental Mastery',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'Physical DMG'
};
const RELIC_SET_FALLBACK = {
  15017: 'Tenacity of the Millelith',
  15032: 'Golden Troupe',
  15037: 'Scroll of the Hero of Cinder City',
  15040: 'Finale of the Deep Galleries'
};
const REGION_LABELS = {
  NA: 'America (NA)',
  EU: 'Europe (EU)',
  ASIA: 'Asia',
  SAR: 'TW / HK / MO (SAR)',
  CN: 'Celestia (CN)'
};

export const DEFAULT_VERSION_EVENTS = [
  { name: '7.3 Maintenance (5h)', start: '2026-12-15', end: '2026-12-16', category: 'system', reward: '300 Primo' },
  { name: 'Phase 1: Anastasya & Danica', start: '2026-12-16', end: '2027-01-05', category: 'wish', reward: '5★ Wishes' },
  { name: "Tsaritsa's Call to Arms", start: '2026-12-16', end: '2026-12-21', category: 'event', reward: '40 Primo' },
  { name: 'Winter Nears Its End (Web)', start: '2026-12-16', end: '2026-12-29', category: 'event', reward: 'Primogems' },
  { name: 'A Study in Divergence', start: '2026-12-18', end: '2026-12-28', category: 'event', reward: '420 Primo' },
  { name: 'Stygian Onslaught', start: '2026-12-23', end: '2027-01-26', category: 'endgame', reward: '450 Primo' },
  { name: "Wind's Refrain, Flower's Name", start: '2026-12-31', end: '2027-01-18', category: 'flagship', reward: '920 + 4★' },
  { name: 'Phase 2: Varka & Nicole', start: '2027-01-05', end: '2027-01-26', category: 'wish', reward: '5★ Wishes' },
  { name: 'Strategic Planning: Inquiry', start: '2027-01-08', end: '2027-01-18', category: 'event', reward: '420 Primo' },
  { name: 'Overflowing Favor', start: '2027-01-18', end: '2027-01-25', category: 'event', reward: '2x Drops' }
];

export function safeJsString(value) {
  return JSON.stringify(String(value ?? ''))
    .replace(/<\//g, '<\\/')
    .replace(/<!--/g, '<\\!--')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function clipText(value, maxChars) {
  const s = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxChars) return s;
  return s.slice(0, Math.max(1, maxChars - 3)).trimEnd() + '...';
}

function fmtComma(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('en-US') : String(v || '—');
}

function fmtUtcShort(iso) {
  if (!iso) return 'TBA';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

function stripTags(htmlFragment) {
  return String(htmlFragment || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;|&apos;|&#8217;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&bull;|&#8226;/g, '•')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function inferRegionFromUid(uid) {
  const s = String(uid || '');
  if (s.startsWith('6')) return 'NA';
  if (s.startsWith('7')) return 'EU';
  if (s.startsWith('8') || s.startsWith('18')) return 'ASIA';
  if (s.startsWith('9')) return 'SAR';
  if (s.startsWith('1') || s.startsWith('2') || s.startsWith('5')) return 'CN';
  return '';
}

// ── Human date parser: e.g. "Tuesday, December 15 at 5:00 PM EST" -> ISO UTC ──
const MONTHS = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
};
const TZ_OFFSETS_MIN = {
  UTC: 0, GMT: 0,
  EST: -300, EDT: -240,
  CST: -360, CDT: -300,
  MST: -420, MDT: -360,
  PST: -480, PDT: -420,
  CET: 60, CEST: 120,
  IST: 330, SGT: 480, HKT: 480, JST: 540
};

export function parseHumanDateToISO(text, now = new Date()) {
  const re = new RegExp(
    `([A-Za-z]+)\\s+(\\d{1,2})(?:,?\\s+(\\d{4}))?\\s+(?:at\\s+)?(\\d{1,2}):(\\d{2})\\s*(AM|PM)?\\s*(${TZ_PAT})\\b`,
    'i'
  );
  const m = re.exec(text || '');
  if (!m) return '';
  const monthIdx = MONTHS[m[1].toLowerCase()];
  if (monthIdx === undefined) return '';

  const day = Number(m[2]);
  let hour = Number(m[4]);
  const minute = Number(m[5]);
  const ampm = (m[6] || '').toUpperCase();
  if (ampm === 'PM' && hour < 12) hour += 12;
  if (ampm === 'AM' && hour === 12) hour = 0;

  const tzToken = m[7].toUpperCase();
  let offsetMin = TZ_OFFSETS_MIN[tzToken];
  if (offsetMin === undefined) {
    const um = /^UTC([+-]\d{1,2})$/.exec(tzToken);
    if (!um) return '';
    offsetMin = Number(um[1]) * 60;
  }

  let year = m[3] ? Number(m[3]) : now.getUTCFullYear();
  if (!m[3]) {
    const diffMonths = monthIdx - now.getUTCMonth();
    if (diffMonths < -6) year += 1;
    else if (diffMonths > 6) year -= 1;
  }

  const utcMs = Date.UTC(year, monthIdx, day, hour, minute, 0) - offsetMin * 60_000;
  const d = new Date(utcMs);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().replace('.000Z', 'Z');
}

// ── 1. Enka.Network Profile & Showcase normalization ──
export function normalizePlayerInfo(uid, payload, { namecardUrl = '', syncedAt = new Date().toISOString() } = {}) {
  const info = payload && typeof payload === 'object' ? payload.playerInfo : null;
  if (!info || typeof info !== 'object') {
    throw new Error('Enka.Network payload missing playerInfo object.');
  }

  const level = Number.isFinite(Number(info.level)) ? String(Number(info.level)) : '—';
  const worldLevel = Number.isFinite(Number(info.worldLevel)) ? String(Number(info.worldLevel)) : '—';
  const achievements = Number.isFinite(Number(info.finishAchievementNum))
    ? String(Number(info.finishAchievementNum))
    : '—';

  let abyss = '—';
  if (Number(info.towerFloorIndex) > 0 && Number(info.towerLevelIndex) > 0) {
    abyss = `${Number(info.towerFloorIndex)}-${Number(info.towerLevelIndex)}`;
    if (Number(info.towerStarIndex) > 0) abyss += ` (${Number(info.towerStarIndex)}★)`;
  }

  let theater = '—';
  if (Number(info.theaterActIndex) > 0) {
    theater = `Act ${Number(info.theaterActIndex)}`;
    const stars = Number(info.theaterStarIndex ?? info.theaterStars);
    if (stars > 0) theater += ` (${stars}★)`;
  }

  const friendship = Number.isFinite(Number(info.fetterCount)) ? String(Number(info.fetterCount)) : '—';
  const region = typeof payload.region === 'string' && payload.region.trim()
    ? payload.region.trim().toUpperCase().slice(0, 8)
    : inferRegionFromUid(uid);
  const safeCardUrl = /^https:\/\/enka\.network\/ui\/[A-Za-z0-9_]+\.png$/.test(namecardUrl) ? namecardUrl : '';

  const stygian = Number(info.stygianIndex) > 0
    ? `Stage ${Number(info.stygianIndex)}${Number(info.stygianSeconds) > 0 ? ` (${Number(info.stygianSeconds)}s)` : ''}`
    : '';

  return {
    genshinUID: String(uid),
    genshinRegion: region,
    genshinNickname: typeof info.nickname === 'string' ? info.nickname.trim().slice(0, 64) : '',
    genshinSignature: typeof info.signature === 'string' ? info.signature.trim().slice(0, 160) : '',
    genshinAR: level,
    genshinWorldLevel: worldLevel,
    genshinAchievements: achievements,
    genshinAbyss: abyss,
    genshinTheater: theater,
    genshinFriendship: friendship,
    genshinStygian: stygian,
    genshinNamecardUrl: safeCardUrl,
    genshinSyncedAt: syncedAt,
    genshinSyncSource: 'github-action'
  };
}

const AVATAR_FALLBACK = {
  '10000114': { name: 'Skirk', iconKey: 'SkirkNew', element: 'Cryo', weaponType: 'Sword', rarity: 5 },
  '10000089': { name: 'Furina', iconKey: 'Furina', element: 'Hydro', weaponType: 'Sword', rarity: 5 },
  '10000112': { name: 'Escoffier', iconKey: 'Escoffier', element: 'Cryo', weaponType: 'Polearm', rarity: 5 },
  '10000140': { name: 'Vodyanitsa', iconKey: 'Vodyanitsa', element: 'Hydro', weaponType: 'Catalyst', rarity: 5 },
  '10000128': { name: 'Varka', iconKey: 'Varka', element: 'Anemo', weaponType: 'Claymore', rarity: 5 },
  '10000131': { name: 'Nicole', iconKey: 'Nicole', element: 'Pyro', weaponType: 'Catalyst', rarity: 5 },
};

const WEAPON_ICON_FALLBACK = {
  UI_EquipIcon_Sword_Samosvist: 'Beyond the Chrysalis',
  UI_EquipIcon_Sword_Zephyrus: 'Favonius Sword',
  UI_EquipIcon_Pole_Gladiator: 'Deathmatch',
  UI_EquipIcon_Catalyst_Bludnye: 'Hymn of the Maelstrom',
};

export function normalizeShowcaseAvatars(payload, avatarsMeta = {}, locsEn = {}) {
  const list = Array.isArray(payload?.avatarInfoList) ? payload.avatarInfoList : [];
  if (!list.length) return [];

  return list.slice(0, 8).map((av) => {
    const id = String(av.avatarId || '');
    const meta = avatarsMeta[id] || {};
    const fb = AVATAR_FALLBACK[id] || {};
    const sidePath = String(meta.SideIconName || '');
    const keyMatch = /UI_AvatarIcon_Side_([A-Za-z0-9_]+)\.png$/.exec(sidePath);
    const iconKey = keyMatch ? keyMatch[1] : (fb.iconKey || '');
    const name = locsEn[String(meta.NameTextMapHash)] || fb.name || iconKey || `Traveler ${id}`;
    const element = ELEMENT_MAP[meta.Element] || fb.element || 'Cryo';
    const weaponType = WEAPON_TYPE_MAP[meta.WeaponType] || fb.weaponType || 'Sword';
    const rarity = meta.QualityType ? (meta.QualityType === 'QUALITY_PURPLE' ? 4 : 5) : (fb.rarity || 5);
    const level = Number(av.propMap?.['4001']?.val || av.propMap?.['4001']?.ival || 90);
    const constellation = Array.isArray(av.talentIdList) ? av.talentIdList.length : 0;
    const friendship = Number(av.fetterInfo?.expLevel || 1);

    const fp = av.fightPropMap || {};
    const hp = Math.round(Number(fp['2000'] || 0));
    const atk = Math.round(Number(fp['2001'] || 0));
    const def = Math.round(Number(fp['2002'] || 0));
    const cr = +(Number(fp['20'] || 0) * 100).toFixed(1);
    const cd = +(Number(fp['22'] || 0) * 100).toFixed(1);
    const er = +(Number(fp['23'] || 0) * 100).toFixed(1);
    const em = Math.round(Number(fp['28'] || 0));

    const elemBonusKeys = { Pyro: '40', Electro: '41', Hydro: '42', Dendro: '43', Anemo: '44', Geo: '45', Cryo: '46' };
    const elemDmg = +(Number(fp[elemBonusKeys[element]] || 0) * 100).toFixed(1);

    const skillOrder = Array.isArray(meta.SkillOrder) && meta.SkillOrder.length >= 3
      ? meta.SkillOrder.slice(0, 3)
      : Object.keys(av.skillLevelMap || {}).map(Number).sort((a, b) => a - b).slice(0, 3);
    const talents = skillOrder.map((sid) => Number(av.skillLevelMap?.[String(sid)] || 1));

    const equips = Array.isArray(av.equipList) ? av.equipList : [];
    const weapEntry = equips.find((e) => e.flat?.itemType === 'ITEM_WEAPON');
    const weapIcon = /^[A-Za-z0-9_]+$/.test(weapEntry?.flat?.icon || '') ? weapEntry.flat.icon : '';
    const affixVals = Object.values(weapEntry?.weapon?.affixMap || {});
    const refinement = affixVals.length ? Number(affixVals[0]) + 1 : 1;
    const wStats = Array.isArray(weapEntry?.flat?.weaponStats) ? weapEntry.flat.weaponStats : [];
    const baseAtk = Number(wStats[0]?.statValue || 0);
    const subStat = wStats[1]
      ? `${STAT_LABEL_MAP[wStats[1].appendPropId] || 'Stat'} ${wStats[1].statValue}${wStats[1].appendPropId === 'FIGHT_PROP_ELEMENT_MASTERY' ? '' : '%'}`
      : '';

    const setCounts = new Map();
    for (const eq of equips) {
      if (eq.flat?.itemType !== 'ITEM_RELIQUARY') continue;
      const setId = Number(eq.flat.setId || 0);
      const setName = locsEn[String(eq.flat.setNameTextMapHash)] || RELIC_SET_FALLBACK[setId] || (setId ? `Set ${setId}` : '');
      if (setName) setCounts.set(setName, (setCounts.get(setName) || 0) + 1);
    }
    const artifactSets = [...setCounts.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([sn, count]) => `${count >= 4 ? '4pc' : '2pc'} ${sn}`)
      .join(' / ') || 'Mixed Artifacts';

    return {
      id,
      name,
      element,
      weaponType,
      rarity,
      level,
      constellation,
      friendship,
      talents: talents.length === 3 ? talents.join(' / ') : '—',
      iconUrl: iconKey ? `https://enka.network/ui/UI_AvatarIcon_${iconKey}.png` : '',
      splashUrl: iconKey ? `https://enka.network/ui/UI_Gacha_AvatarImg_${iconKey}.png` : '',
      hp,
      atk,
      def,
      cr,
      cd,
      er,
      em,
      elemDmg,
      artifactSet: artifactSets,
      weapon: {
        name: locsEn[String(weapEntry?.flat?.nameTextMapHash)] || WEAPON_ICON_FALLBACK[weapIcon] || weapIcon.replace(/^UI_EquipIcon_/, '') || 'Weapon',
        type: weaponType,
        rarity: Number(weapEntry?.flat?.rankLevel || 4),
        level: Number(weapEntry?.weapon?.level || 90),
        refinement,
        baseAtk,
        subStat,
        iconUrl: weapIcon ? `https://enka.network/ui/${weapIcon}.png` : '',
        gachaUrl: weapIcon ? `https://static.nanoka.cc/assets/gi/${weapIcon.replace(/^UI_EquipIcon_/, 'UI_Gacha_EquipIcon_')}.webp` : ''
      }
    };
  });
}

export function buildEnkaBlock(stats) {
  return [
    `  ${ENKA_START}`,
    `  genshinUID:            ${safeJsString(stats.genshinUID)},`,
    `  genshinRegion:         ${safeJsString(stats.genshinRegion)},`,
    `  genshinNickname:       ${safeJsString(stats.genshinNickname)},`,
    `  genshinSignature:      ${safeJsString(stats.genshinSignature)},`,
    `  genshinAR:             ${safeJsString(stats.genshinAR)},`,
    `  genshinWorldLevel:     ${safeJsString(stats.genshinWorldLevel)},`,
    `  genshinAchievements:   ${safeJsString(stats.genshinAchievements)},`,
    `  genshinAbyss:          ${safeJsString(stats.genshinAbyss)},`,
    `  genshinTheater:        ${safeJsString(stats.genshinTheater)},`,
    `  genshinFriendship:     ${safeJsString(stats.genshinFriendship)},`,
    `  genshinStygian:        ${safeJsString(stats.genshinStygian || '')},`,
    `  genshinNamecardUrl:    ${safeJsString(stats.genshinNamecardUrl)},`,
    `  genshinSyncedAt:       ${safeJsString(stats.genshinSyncedAt)},`,
    `  genshinSyncSource:     ${safeJsString(stats.genshinSyncSource)},`,
    `  ${ENKA_END}`
  ].join('\n');
}

export function buildShowcaseBlock(avatars) {
  const safeJson = JSON.stringify(avatars || [], null, 2)
    .replace(/<\//g, '<\\/')
    .replace(/<!--/g, '<\\!--')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .split('\n')
    .map((line, i) => (i === 0 ? line : '  ' + line))
    .join('\n');
  return [
    `  ${SHOWCASE_START}`,
    `  enkaShowcase: ${safeJson},`,
    `  ${SHOWCASE_END}`
  ].join('\n');
}

// ── 2. Banner Countdown parser (https://genshin-countdown.gengamer.in/) ──
export function parseGengamerBannerHtml(html, now = new Date()) {
  const raw = String(html || '');
  const h1Match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(raw);
  const h2Match = /<h2\b[^>]*>([\s\S]*?)<\/h2>/i.exec(raw);

  const bannerTitle = h1Match ? stripTags(h1Match[1]).replace(/\s+/g, ' ').slice(0, 110) : '';
  let bannerSubtitle = h2Match ? stripTags(h2Match[1]).replace(/\s+/g, ' ').slice(0, 120) : '';
  bannerSubtitle = bannerSubtitle.replace(/\s+Banner\s+Countdown$/i, '').trim();

  const plain = stripTags(raw).replace(/\n+/g, '\n');
  const noteMatch = /(Genshin\s+Impact\s+\d+\.\d+[^\n]{0,100}?\.)/i.exec(plain);
  const bannerReleaseNote = noteMatch ? noteMatch[1].trim() : '';

  const relRe = new RegExp(`Release\\s+Date\\s*&\\s*Time:\\s*([^\\n<|]{6,72}?\\b${TZ_PAT}\\b)`, 'gi');
  const times = { asia: '', europe: '', america: '' };
  const allFound = [];
  let m;
  while ((m = relRe.exec(plain)) !== null) {
    const iso = parseHumanDateToISO(m[1], now);
    if (!iso) continue;
    allFound.push(iso);
    const lookback = plain.slice(Math.max(0, m.index - 220), m.index);
    const lastGlobal = /Asia\s*[•·,/-]\s*Europe\s*[•·,/-]\s*America/i.test(lookback);
    if (lastGlobal) {
      times.asia ||= iso;
      times.europe ||= iso;
      times.america ||= iso;
    } else {
      const idxAsia = lookback.toLowerCase().lastIndexOf('asia');
      const idxEurope = lookback.toLowerCase().lastIndexOf('europe');
      const idxAmerica = lookback.toLowerCase().lastIndexOf('america');
      const maxIdx = Math.max(idxAsia, idxEurope, idxAmerica);
      if (maxIdx === idxAsia && idxAsia >= 0) times.asia = iso;
      else if (maxIdx === idxEurope && idxEurope >= 0) times.europe = iso;
      else if (maxIdx === idxAmerica && idxAmerica >= 0) times.america = iso;
    }
  }

  const fallbackIso = times.america || times.europe || times.asia || allFound[0] || '';
  if (!fallbackIso && !bannerTitle) return null;
  if (fallbackIso) {
    times.america ||= fallbackIso;
    times.europe ||= fallbackIso;
    times.asia ||= fallbackIso;
  }

  return {
    bannerTitle: bannerTitle || 'Genshin Impact Banner Countdown',
    bannerSubtitle,
    bannerReleaseNote,
    bannerDefaultServer: 'america',
    bannerTimesISO: times
  };
}

export function buildBannerBlock(data) {
  return [
    `  ${BANNER_START}`,
    `  bannerTitle:           ${safeJsString(data.bannerTitle)},`,
    `  bannerSubtitle:        ${safeJsString(data.bannerSubtitle)},`,
    `  bannerReleaseNote:     ${safeJsString(data.bannerReleaseNote)},`,
    `  bannerDefaultServer:   ${safeJsString(data.bannerDefaultServer || 'america')},`,
    '  bannerTimesISO: {',
    `    america:             ${safeJsString(data.bannerTimesISO.america)},`,
    `    europe:              ${safeJsString(data.bannerTimesISO.europe)},`,
    `    asia:                ${safeJsString(data.bannerTimesISO.asia)}`,
    '  },',
    `  ${BANNER_END}`
  ].join('\n');
}

// ── 3. Maintenance Countdown parser (https://genshin-countdown.gengamer.in/maintenance) ──
export function parseGengamerMaintenanceHtml(html, now = new Date()) {
  const raw = String(html || '');
  const h1Match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(raw);
  const maintenanceTitle = h1Match
    ? stripTags(h1Match[1]).replace(/\s+/g, ' ').slice(0, 110)
    : 'Genshin Impact Maintenance Countdown';

  const plain = stripTags(raw).replace(/\n+/g, '\n');
  const startRe = new RegExp(`(?:Start|Maintenance|Release)\\s+Date\\s*&\\s*Time:\\s*([^\\n<|]{6,72}?\\b${TZ_PAT}\\b)`, 'gi');
  const found = [];
  let m;
  while ((m = startRe.exec(plain)) !== null) {
    const iso = parseHumanDateToISO(m[1], now);
    if (iso) found.push(iso);
  }
  const endRe = new RegExp(`End\\s+Date\\s*&\\s*Time:\\s*([^\\n<|]{6,72}?\\b${TZ_PAT}\\b)`, 'i');
  const endMatch = endRe.exec(plain);
  const parsedEndISO = endMatch ? parseHumanDateToISO(endMatch[1], now) : '';

  const startISO = found[0] || '';
  if (!startISO) return null;

  let durationMin = 300;
  if (parsedEndISO) {
    const diffMin = Math.round((new Date(parsedEndISO).getTime() - new Date(startISO).getTime()) / 60_000);
    if (diffMin >= 60 && diffMin <= 720) durationMin = diffMin;
  }
  const endISO = parsedEndISO || new Date(new Date(startISO).getTime() + durationMin * 60_000).toISOString().replace('.000Z', 'Z');

  const rewMatch = /Maintenance\s+Rewards?:\s*([^\n|]{3,60})/i.exec(plain);
  const maintenanceRewards = rewMatch
    ? rewMatch[1].replace(/\s*x(\d+)/i, ' ×$1').trim().slice(0, 60)
    : 'Primogems ×300';

  const isInProgress = /Time\s+until\s+maintenance\s+ends/i.test(plain);

  return {
    maintenanceTitle,
    maintenanceStartISO: startISO,
    maintenanceEndISO: endISO,
    maintenanceDurationMin: durationMin,
    maintenanceRewards,
    maintenanceNote: isInProgress ? 'Servers currently undergoing scheduled update.' : 'Global simultaneous 5-hour update window (Asia · Europe · America).'
  };
}

export function buildMaintenanceBlock(data) {
  return [
    `  ${MAINT_START}`,
    `  maintenanceTitle:       ${safeJsString(data.maintenanceTitle)},`,
    `  maintenanceStartISO:    ${safeJsString(data.maintenanceStartISO)},`,
    `  maintenanceEndISO:      ${safeJsString(data.maintenanceEndISO)},`,
    `  maintenanceDurationMin: ${Number(data.maintenanceDurationMin) || 300},`,
    `  maintenanceRewards:     ${safeJsString(data.maintenanceRewards || 'Primogems ×300')},`,
    `  maintenanceNote:        ${safeJsString(data.maintenanceNote || 'Global simultaneous 5-hour update window.')},`,
    `  ${MAINT_END}`
  ].join('\n');
}

// ── 4. Livestream + Codes parser (https://genshin-countdown.gengamer.in/livestream) ──
export function parseGengamerHtml(html, now = new Date()) {
  const text = String(html || '');
  const seen = new Set();
  const codes = [];

  const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(text)) !== null) {
    const row = rowMatch[1];
    const linkMatch = /https:\/\/genshin\.hoyoverse\.com\/en\/gift\?code=([A-Za-z0-9]{6,24})/i.exec(row);
    if (!linkMatch) continue;
    const code = linkMatch[1].toUpperCase();
    if (seen.has(code)) continue;
    seen.add(code);

    const firstCell = /<td\b[^>]*>([\s\S]*?)<\/td>/i.exec(row);
    let rewards = '×100 Primogems';
    if (firstCell) {
      const lines = stripTags(firstCell[1]).split('\n').map((l) => l.trim()).filter(Boolean);
      const rewardLine = lines.find((l) => l.toUpperCase() !== code);
      if (rewardLine) rewards = rewardLine.replace(/\bx(\d+)/g, '×$1').slice(0, 120);
    }
    codes.push({ code, rewards });
  }

  if (!codes.length) {
    const globalLink = /https:\/\/genshin\.hoyoverse\.com\/en\/gift\?code=([A-Za-z0-9]{6,24})/gi;
    let lm;
    while ((lm = globalLink.exec(text)) !== null) {
      const code = lm[1].toUpperCase();
      if (!seen.has(code)) {
        seen.add(code);
        codes.push({ code, rewards: '×100 Primogems' });
      }
    }
  }

  const plain = stripTags(text).replace(/\n+/g, ' ');
  const verMatch = /Genshin\s+Impact\s+(\d+\.\d+)\s+Livestream/i.exec(plain);
  const versionStr = verMatch ? verMatch[1] : '';

  const validMatch = new RegExp(`Valid\\s+until:\\s*([^<\\n|]{6,72}?\\b${TZ_PAT}\\b)`, 'i').exec(plain);
  const codesExpiresISO = validMatch ? parseHumanDateToISO(validMatch[1], now) : '';

  const airedMatch = new RegExp(`Release\\s+Date\\s*&\\s*Time:\\s*([^<\\n|]{6,72}?\\b${TZ_PAT}\\b)`, 'i').exec(plain);
  const livestreamISO = airedMatch ? parseHumanDateToISO(airedMatch[1], now) : '';

  if (!codes.length && !livestreamISO) return null;

  let totalPrimos = 0;
  for (const c of codes) {
    const pm = /[×x]?\s*(\d+)\s*Primogems/i.exec(c.rewards);
    if (pm) totalPrimos += Number(pm[1]);
  }
  const statusExpired = /Status:\s*(?:Expired|Ended)/i.test(plain);

  return {
    livestreamLabel: versionStr
      ? `Genshin Impact ${versionStr} Special Program Livestream`
      : 'Genshin Impact Special Program Livestream',
    livestreamISO,
    livestreamDurationMin: 90,
    codesHeading: versionStr
      ? `Version ${versionStr} Livestream Codes`
      : 'Livestream Redemption Codes',
    codesTotalReward: totalPrimos > 0 ? `${totalPrimos} Primogems` : (codes.length ? `${codes.length} Codes` : 'Ended'),
    codesAiredISO: livestreamISO,
    codesExpiresISO: statusExpired && !codesExpiresISO ? '1970-01-01T00:00:00Z' : codesExpiresISO,
    livestreamCodes: codes.slice(0, 6)
  };
}

export function buildLivestreamBlock(data) {
  return [
    `  ${LIVESTREAM_START}`,
    `  livestreamISO:         ${safeJsString(data.livestreamISO)},`,
    `  livestreamDurationMin: ${Number(data.livestreamDurationMin) || 90},`,
    `  livestreamLabel:       ${safeJsString(data.livestreamLabel)},`,
    `  ${LIVESTREAM_END}`
  ].join('\n');
}

export function buildCodesBlock(data) {
  const items = (data.livestreamCodes || []).map((c) => [
    '    {',
    `      code: ${safeJsString(c.code)},`,
    `      rewards: ${safeJsString(c.rewards)}`,
    '    }'
  ].join('\n')).join(',\n');

  return [
    `  ${CODES_START}`,
    `  codesHeading:          ${safeJsString(data.codesHeading)},`,
    `  codesTotalReward:      ${safeJsString(data.codesTotalReward)},`,
    `  codesAiredISO:         ${safeJsString(data.codesAiredISO)},`,
    `  codesExpiresISO:       ${safeJsString(data.codesExpiresISO)},`,
    items ? '  livestreamCodes: [\n' + items + '\n  ],' : '  livestreamCodes: [],',
    `  ${CODES_END}`
  ].join('\n');
}

// ── Marker replacement helpers ──
function stripTimestamp(block) {
  return block.replace(/^\s*genshinSyncedAt:.*$/m, '').trim();
}

function replaceMarkerBlock(html, startMarker, endMarker, nextBlock, { ignoreTimestamp = false, force = false } = {}) {
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Could not locate ${startMarker} ... ${endMarker} in index.html.`);
  }
  const lineStart = html.lastIndexOf('\n', startIdx) + 1;
  const lineEnd = endIdx + endMarker.length;
  const currentBlock = html.slice(lineStart, lineEnd);

  const same = ignoreTimestamp
    ? stripTimestamp(currentBlock) === stripTimestamp(nextBlock)
    : currentBlock.trim() === nextBlock.trim();

  if (same && !force) return { updated: false, html, block: currentBlock };
  return {
    updated: true,
    html: html.slice(0, lineStart) + nextBlock + html.slice(lineEnd),
    block: nextBlock
  };
}

export function replaceEnkaBlock(html, stats, opts = {}) {
  return replaceMarkerBlock(html, ENKA_START, ENKA_END, buildEnkaBlock(stats), { ignoreTimestamp: true, ...opts });
}
export function replaceShowcaseBlock(html, avatars, opts = {}) {
  return replaceMarkerBlock(html, SHOWCASE_START, SHOWCASE_END, buildShowcaseBlock(avatars), opts);
}
export function replaceBannerBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, BANNER_START, BANNER_END, buildBannerBlock(data), opts);
}
export function replaceMaintenanceBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, MAINT_START, MAINT_END, buildMaintenanceBlock(data), opts);
}
export function replaceLivestreamBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, LIVESTREAM_START, LIVESTREAM_END, buildLivestreamBlock(data), opts);
}
export function replaceCodesBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, CODES_START, CODES_END, buildCodesBlock(data), opts);
}

// ── 5. Strict-layout SVG generators for GitHub Profile README (.github/assets/*.svg) ──
// Contract: never place two independent <text x="..."> adjacent on the same row
// assuming fixed glyph widths. Always use single <text> + <tspan dx="...">,
// explicit left/right text-anchor with generous buffer, clipPaths, and clipText().

const FONT_SERIF = "Georgia, 'Times New Roman', serif";
const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export function buildTravelerStatsSvg(stats) {
  const nick = escapeXml(clipText(stats.genshinNickname || 'Traveler', 22));
  const sig = stats.genshinSignature ? escapeXml(clipText(`"${stats.genshinSignature}"`, 44)) : '';
  const region = escapeXml(REGION_LABELS[stats.genshinRegion] || stats.genshinRegion || 'Teyvat');
  const uid = escapeXml(stats.genshinUID || '675891424');
  const synced = escapeXml(fmtUtcShort(stats.genshinSyncedAt));
  const stygian = stats.genshinStygian ? ` · Stygian Onslaught ${escapeXml(clipText(stats.genshinStygian, 20))}` : '';

  const tiles = [
    { label: 'ADV. RANK', value: `AR ${stats.genshinAR || '—'}`, accent: '#f2ece1' },
    { label: 'WORLD LEVEL', value: `WL ${stats.genshinWorldLevel || '—'}`, accent: '#f2ece1' },
    { label: 'ACHIEVEMENTS', value: fmtComma(stats.genshinAchievements), accent: '#cde4ff' },
    { label: 'SPIRAL ABYSS', value: clipText(stats.genshinAbyss || '—', 14), accent: '#d8c394' },
    { label: 'IMAGINARIUM', value: clipText(stats.genshinTheater || '—', 14), accent: '#d8c394' },
    { label: 'FRIENDSHIP', value: fmtComma(stats.genshinFriendship), accent: '#f2ece1' }
  ];

  const tileW = 142;
  const tileGap = 11;
  const startX = 26;
  const tilesXml = tiles.map((t, i) => {
    const x = startX + i * (tileW + tileGap);
    const cx = x + tileW / 2;
    const isLong = String(t.value).length > 8;
    const fsize = isLong ? '16.5' : '21';
    return [
      `  <rect x="${x}" y="70" width="${tileW}" height="74" rx="8" fill="#141d30" stroke="#314466" stroke-width="1"/>`,
      `  <text x="${cx}" y="94" text-anchor="middle" fill="#8f9fb8" font-family="${FONT_SANS}" font-size="9.2" font-weight="700" letter-spacing="1.1">${escapeXml(t.label)}</text>`,
      `  <text x="${cx}" y="126" text-anchor="middle" fill="${t.accent}" font-family="${FONT_SERIF}" font-size="${fsize}" font-weight="700">${escapeXml(t.value)}</text>`
    ].join('\n');
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 180" width="960" height="180" role="img" aria-label="Genshin Impact Adventure Record for ${nick}">
  <defs>
    <clipPath id="ts-id-clip">
      <rect x="26" y="12" width="560" height="48"/>
    </clipPath>
  </defs>
  <rect x="1" y="1" width="958" height="178" rx="11" fill="#1c273e" stroke="#5e5647" stroke-width="1.25"/>
  <rect x="26" y="1" width="120" height="3" fill="#d8c394"/>

  <!-- Single <text>+<tspan> identity row clipped strictly to x<=586 -->
  <g clip-path="url(#ts-id-clip)">
    <text x="26" y="42">
      <tspan fill="#f2ece1" font-family="${FONT_SERIF}" font-size="22" font-weight="700">${nick}</tspan>${sig ? `\n      <tspan dx="14" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="12.5" font-style="italic">${sig}</tspan>` : ''}
    </text>
  </g>

  <!-- Right-aligned server + UID pill (x=662..934) -->
  <rect x="662" y="21" width="272" height="28" rx="14" fill="#141d30" stroke="#5e5647" stroke-width="0.9"/>
  <text x="798" y="38.8" text-anchor="middle" fill="#d8c394" font-family="${FONT_MONO}" font-size="10.6">${region} · UID ${uid}</text>

  <line x1="26" y1="58" x2="934" y2="58" stroke="#2f4162" stroke-width="1"/>

${tilesXml}

  <text x="26" y="164" fill="#8f9fb8" font-family="${FONT_SANS}" font-size="10.2">Enka.Network Public Record${stygian}</text>
  <text x="934" y="164" text-anchor="end" fill="#8f9fb8" font-family="${FONT_MONO}" font-size="9.8">Synced ${synced}</text>
</svg>
`;
}

export function buildShowcasePartySvg(avatars) {
  const list = (Array.isArray(avatars) ? avatars : []).slice(0, 4);
  const cardW = 218;
  const gap = 12;
  const startX = 26;

  const cardsXml = list.map((av, i) => {
    const x = startX + i * (cardW + gap);
    const col = ELEMENT_COLORS[av.element] || '#9ad8ff';
    const name = escapeXml(clipText(av.name || 'Character', 14));
    const cTag = `C${Number(av.constellation || 0)}`;
    const metaLine = escapeXml(clipText(`${av.element} · ${av.weaponType} · Lv.${av.level || 90}`, 26));
    const isHpScaler = Number(av.hp) >= 35000 && Number(av.cd) < 100;
    const statLabel1 = isHpScaler ? 'MAX HP' : 'CRIT RATIO';
    const statVal1 = isHpScaler ? fmtComma(av.hp) : `${av.cr}% / ${av.cd}%`;
    const statLabel2 = 'TALENTS';
    const statVal2 = av.talents || '—';
    const wName = escapeXml(clipText(av.weapon?.name || 'Weapon', 21));
    const wRef = `R${Number(av.weapon?.refinement || 1)}`;
    const setLine = escapeXml(clipText(av.artifactSet || '', 26));

    return [
      `  <g>`,
      `    <rect x="${x}" y="44" width="${cardW}" height="122" rx="8" fill="#141d30" stroke="#314466" stroke-width="1"/>`,
      `    <rect x="${x}" y="44" width="${cardW}" height="3" rx="1.5" fill="${col}"/>`,
      `    <text x="${x + 14}" y="70" fill="#f2ece1" font-family="${FONT_SERIF}" font-size="16" font-weight="700">${name}</text>`,
      `    <rect x="${x + cardW - 44}" y="55" width="30" height="19" rx="4" fill="#1e2d48" stroke="${col}" stroke-opacity="0.6" stroke-width="0.8"/>`,
      `    <text x="${x + cardW - 29}" y="68" text-anchor="middle" fill="${col}" font-family="${FONT_MONO}" font-size="9.6" font-weight="700">${cTag}</text>`,
      `    <text x="${x + 14}" y="87" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="10.2">${metaLine}</text>`,
      `    <line x1="${x + 14}" y1="96" x2="${x + cardW - 14}" y2="96" stroke="#253552" stroke-width="0.9"/>`,
      `    <text x="${x + 14}" y="110" fill="#7f91ad" font-family="${FONT_SANS}" font-size="8.4" font-weight="700" letter-spacing="0.8">${statLabel1}</text>`,
      `    <text x="${x + cardW - 14}" y="110" text-anchor="end" fill="#7f91ad" font-family="${FONT_SANS}" font-size="8.4" font-weight="700" letter-spacing="0.8">${statLabel2}</text>`,
      `    <text x="${x + 14}" y="125" fill="#f2ece1" font-family="${FONT_MONO}" font-size="10.8" font-weight="700">${escapeXml(statVal1)}</text>`,
      `    <text x="${x + cardW - 14}" y="125" text-anchor="end" fill="#d8c394" font-family="${FONT_MONO}" font-size="10.5">${escapeXml(statVal2)}</text>`,
      `    <rect x="${x + 12}" y="135" width="${cardW - 24}" height="22" rx="5" fill="#1c273e" stroke="#2f4264" stroke-width="0.8"/>`,
      `    <text x="${x + 20}" y="149.5" fill="#cde4ff" font-family="${FONT_SANS}" font-size="9.6" font-weight="600">${wName}</text>`,
      `    <text x="${x + cardW - 20}" y="149.5" text-anchor="end" fill="#d8c394" font-family="${FONT_MONO}" font-size="9.2">${wRef}</text>`,
      `  </g>`
    ].join('\n');
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 184" width="960" height="184" role="img" aria-label="Equipped Character and Weapon Showcase">
  <rect x="1" y="1" width="958" height="182" rx="11" fill="#1c273e" stroke="#3c5278" stroke-width="1.2"/>
  <rect x="26" y="1" width="120" height="2.5" fill="#7eb8f7"/>
  <polygon points="26,23 30,19 34,23 30,27" fill="#7eb8f7"/>
  <text x="42" y="26.8" fill="#cde4ff" font-family="${FONT_SANS}" font-size="10.2" font-weight="700" letter-spacing="1.4">CHARACTER · WEAPON SHOWCASE (LIVE ENKA PARTY)</text>
  <text x="934" y="26.8" text-anchor="end" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="10.4">Open interactive viewer on site &gt;</text>

${cardsXml}
</svg>
`;
}

export function buildCountdownsBoardSvg({ banner, maintenance, livestream, patchLabel = 'v7.2 -> v7.3', patchSub = 'The World She Loves', patchDate = 'Dec 16, 2026' }, now = new Date()) {
  const nowMs = now.getTime();

  // Banner card state
  let bBadge = 'UPCOMING', bBadgeBg = '#2c2a29', bBadgeStroke = '#7d7058', bBadgeInk = '#d8c394';
  let bTitle = 'Anastasya & Danica', bLine = 'Phase 1 · Global', bTime = '2026-12-16 03:00 UTC';
  if (banner?.bannerTimesISO) {
    const t = banner.bannerTimesISO;
    bTitle = clipText((banner.bannerSubtitle || banner.bannerTitle || 'Event Wish').replace(/\s*\(Tsaritsa\)/i, ''), 20);
    const unique = new Set([t.america, t.europe, t.asia].filter(Boolean));
    const latestMs = Math.max(...[t.america, t.europe, t.asia].map((iso) => (iso ? new Date(iso).getTime() : 0)).filter(Number.isFinite));
    bTime = fmtUtcShort(t.america || t.europe || t.asia);
    if (!latestMs || latestMs <= nowMs) {
      bBadge = 'ENDED'; bBadgeBg = '#36222c'; bBadgeStroke = '#784548'; bBadgeInk = '#f7c5c0';
      bLine = 'Awaiting next banner';
    } else {
      bLine = unique.size <= 1 ? 'Global simultaneous' : 'Staggered server times';
    }
  }

  // Maintenance card state
  let mBadge = 'UPCOMING', mBadgeBg = '#1b2f4b', mBadgeStroke = '#4a70a8', mBadgeInk = '#cde4ff';
  let mTitle = 'Version 7.3 Update', mLine = '5h · Primogems ×300', mTime = '2026-12-15 22:00 UTC';
  if (maintenance?.maintenanceStartISO) {
    const sMs = new Date(maintenance.maintenanceStartISO).getTime();
    const durMin = Number(maintenance.maintenanceDurationMin) || 300;
    const eMs = maintenance.maintenanceEndISO ? new Date(maintenance.maintenanceEndISO).getTime() : sMs + durMin * 60_000;
    const hrs = +(durMin / 60).toFixed(1).replace(/\.0$/, '');
    const verM = /(\d+\.\d+)/.exec(maintenance.maintenanceTitle || '');
    mTitle = verM ? `Version ${verM[1]} Update` : 'Update Maintenance';
    mLine = clipText(`${hrs}h · ${maintenance.maintenanceRewards || 'Primogems ×300'}`, 24);
    mTime = fmtUtcShort(maintenance.maintenanceStartISO);
    if (nowMs >= eMs) {
      mBadge = 'ENDED'; mBadgeBg = '#36222c'; mBadgeStroke = '#784548'; mBadgeInk = '#f7c5c0';
      mLine = 'Servers back online';
    } else if (nowMs >= sMs) {
      mBadge = 'IN MAINT'; mBadgeBg = '#382c1e'; mBadgeStroke = '#a68246'; mBadgeInk = '#f5d284';
      mTime = 'Ends ' + fmtUtcShort(new Date(eMs).toISOString()).slice(11);
    }
  }

  // Livestream card state
  let lBadge = 'ENDED', lBadgeBg = '#36222c', lBadgeStroke = '#784548', lBadgeInk = '#f7c5c0';
  let lTitle = '7.3 Special Program', lLine = 'VOD on YouTube', lTime = '2026-12-04 12:00 UTC';
  if (livestream?.livestreamISO) {
    const sMs = new Date(livestream.livestreamISO).getTime();
    const durMs = (Number(livestream.livestreamDurationMin) || 90) * 60_000;
    const verM = /(\d+\.\d+)/.exec(livestream.livestreamLabel || '');
    lTitle = verM ? `${verM[1]} Special Program` : 'Special Program';
    lTime = fmtUtcShort(livestream.livestreamISO);
    if (sMs > nowMs) {
      lBadge = 'UPCOMING'; lBadgeBg = '#1b2f4b'; lBadgeStroke = '#4a70a8'; lBadgeInk = '#cde4ff';
      lLine = 'Twitch & YouTube';
    } else if (nowMs - sMs < durMs) {
      lBadge = 'LIVE NOW'; lBadgeBg = '#3b2128'; lBadgeStroke = '#9e4c53'; lBadgeInk = '#ffccd0';
      lLine = 'Streaming now';
    } else {
      lBadge = 'ENDED'; lBadgeBg = '#36222c'; lBadgeStroke = '#784548'; lBadgeInk = '#f7c5c0';
      lLine = 'Broadcast ended';
    }
  }

  const cards = [
    {
      cat: 'PATCH CYCLE', topColor: '#d8c394',
      badge: 'LIVE', bBg: '#2c2a29', bSt: '#7d7058', bInk: '#d8c394',
      title: patchLabel, sub: clipText(patchSub, 24), time: `Next: ${patchDate}`
    },
    {
      cat: 'EVENT WISH BANNER', topColor: '#d8c394',
      badge: bBadge, bBg: bBadgeBg, bSt: bBadgeStroke, bInk: bBadgeInk,
      title: bTitle, sub: bLine, time: bTime
    },
    {
      cat: 'MAINTENANCE', topColor: '#7eb8f7',
      badge: mBadge, bBg: mBadgeBg, bSt: mBadgeStroke, bInk: mBadgeInk,
      title: mTitle, sub: mLine, time: mTime
    },
    {
      cat: 'SPECIAL PROGRAM', topColor: '#9fb0ca',
      badge: lBadge, bBg: lBadgeBg, bSt: lBadgeStroke, bInk: lBadgeInk,
      title: lTitle, sub: lLine, time: lTime
    }
  ];

  const cardW = 218;
  const gap = 12;
  const startX = 26;
  const cardsXml = cards.map((c, i) => {
    const x = startX + i * (cardW + gap);
    return [
      `  <g>`,
      `    <rect x="${x}" y="46" width="${cardW}" height="142" rx="8" fill="#141d30" stroke="#314466" stroke-width="1"/>`,
      `    <rect x="${x}" y="46" width="${cardW}" height="3" rx="1.5" fill="${c.topColor}"/>`,
      `    <text x="${x + 14}" y="68" fill="#8f9fb8" font-family="${FONT_SANS}" font-size="8.8" font-weight="700" letter-spacing="1.0">${escapeXml(c.cat)}</text>`,
      `    <rect x="${x + 14}" y="77" width="76" height="19" rx="4" fill="${c.bBg}" stroke="${c.bSt}" stroke-width="0.8"/>`,
      `    <text x="${x + 52}" y="89.8" text-anchor="middle" fill="${c.bInk}" font-family="${FONT_SANS}" font-size="8.6" font-weight="700" letter-spacing="0.9">${escapeXml(c.badge)}</text>`,
      `    <text x="${x + 14}" y="122" fill="#f2ece1" font-family="${FONT_SERIF}" font-size="15.5" font-weight="700">${escapeXml(clipText(c.title, 20))}</text>`,
      `    <text x="${x + 14}" y="142" fill="#aebed6" font-family="${FONT_SANS}" font-size="11">${escapeXml(clipText(c.sub, 25))}</text>`,
      `    <line x1="${x + 14}" y1="157" x2="${x + cardW - 14}" y2="157" stroke="#253552" stroke-width="0.9"/>`,
      `    <text x="${x + 14}" y="175" fill="#9bc5f7" font-family="${FONT_MONO}" font-size="9.5">${escapeXml(clipText(c.time, 25))}</text>`,
      `  </g>`
    ].join('\n');
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 218" width="960" height="218" role="img" aria-label="Genshin Impact Version 7.3 Countdowns Board">
  <rect x="1" y="1" width="958" height="216" rx="11" fill="#1c273e" stroke="#5e5647" stroke-width="1.2"/>
  <rect x="26" y="1" width="144" height="2.5" fill="#d8c394"/>
  <polygon points="26,24 30,20 34,24 30,28" fill="#d8c394"/>
  <text x="42" y="27.8" fill="#d8c394" font-family="${FONT_SANS}" font-size="10.2" font-weight="700" letter-spacing="1.4">BANNERS, MAINTENANCE &amp; LIVESTREAM TIMERS</text>
  <text x="934" y="27.8" text-anchor="end" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="10.4">Live 1-second countdowns &amp; .ics on site &gt;</text>

${cardsXml}

  <text x="480" y="205" text-anchor="middle" fill="#8898b2" font-family="${FONT_SANS}" font-size="9.8">Ad-free mirror of genshin-countdown.gengamer.in · Finished timers automatically switch to Ended</text>
</svg>
`;
}

export function buildEventCalendarSvg(events = DEFAULT_VERSION_EVENTS, now = new Date()) {
  const winStart = Date.UTC(2026, 11, 4); // Dec 4, 2026
  const winEnd = Date.UTC(2027, 0, 27);   // Jan 27, 2027
  const span = winEnd - winStart;

  const trackX = 282;
  const trackW = 556;
  const rowStartY = 66;
  const rowH = 22;
  const height = rowStartY + events.length * rowH + 34;

  const toX = (isoDate) => {
    const ms = Date.parse(isoDate + (isoDate.length === 10 ? 'T00:00:00Z' : ''));
    const ratio = Math.max(0, Math.min(1, (ms - winStart) / span));
    return +(trackX + ratio * trackW).toFixed(1);
  };

  const ticks = [
    { d: '2026-12-04', label: 'Dec 4' },
    { d: '2026-12-16', label: 'Dec 16' },
    { d: '2026-12-23', label: 'Dec 23' },
    { d: '2026-12-31', label: 'Dec 31' },
    { d: '2027-01-08', label: 'Jan 8' },
    { d: '2027-01-18', label: 'Jan 18' },
    { d: '2027-01-26', label: 'Jan 26' }
  ];

  const catColors = {
    wish: '#d8c394',
    flagship: '#7eb8f7',
    endgame: '#c9a6ff',
    system: '#f0a695',
    event: '#79d4bc'
  };

  const gridXml = ticks.map((t) => {
    const x = toX(t.d);
    return [
      `  <line x1="${x}" y1="54" x2="${x}" y2="${rowStartY + events.length * rowH - 2}" stroke="#283856" stroke-width="0.9" stroke-dasharray="2 3"/>`,
      `  <text x="${x}" y="48" text-anchor="middle" fill="#8898b2" font-family="${FONT_MONO}" font-size="8.8">${t.label}</text>`
    ].join('\n');
  }).join('\n');

  const todayMs = now.getTime();
  const showToday = todayMs >= winStart && todayMs <= winEnd;
  const todayX = showToday ? +(trackX + ((todayMs - winStart) / span) * trackW).toFixed(1) : -1;

  const rowsXml = events.map((ev, i) => {
    const y = rowStartY + i * rowH;
    const x1 = toX(ev.start);
    const x2 = Math.max(x1 + 10, toX(ev.end));
    const endMs = Date.parse(ev.end + 'T23:59:59Z');
    const isEnded = todayMs > endMs;
    const fill = isEnded ? '#3b4559' : (catColors[ev.category] || '#7eb8f7');
    const barOp = isEnded ? '0.55' : '0.9';
    const textInk = isEnded ? '#73829c' : '#dde4f0';
    const rewInk = isEnded ? '#73829c' : (ev.category === 'flagship' || ev.category === 'wish' ? '#f2ece1' : '#b8c8df');
    const rowBg = i % 2 === 0 ? '#162035' : '#19243b';
    return [
      `  <rect x="20" y="${y}" width="920" height="${rowH - 2}" rx="3" fill="${rowBg}"/>`,
      `  <text x="30" y="${y + 13.5}" fill="${textInk}" font-family="${FONT_SANS}" font-size="10.4" font-weight="${ev.category === 'flagship' || ev.category === 'wish' ? '600' : '400'}">${escapeXml(clipText(ev.name, 31))}</text>`,
      `  <rect x="${x1}" y="${y + 5}" width="${+(x2 - x1).toFixed(1)}" height="10" rx="5" fill="${fill}" fill-opacity="${barOp}"/>`,
      `  <text x="930" y="${y + 13.5}" text-anchor="end" fill="${rewInk}" font-family="${FONT_MONO}" font-size="9.4">${escapeXml(clipText(isEnded ? 'Ended' : ev.reward, 12))}</text>`
    ].join('\n');
  }).join('\n');

  const todayXml = showToday
    ? [
        `  <line x1="${todayX}" y1="53" x2="${todayX}" y2="${rowStartY + events.length * rowH}" stroke="#f2ece1" stroke-width="1.4"/>`,
        `  <polygon points="${todayX - 4},52 ${todayX + 4},52 ${todayX},57" fill="#f2ece1"/>`
      ].join('\n')
    : '';

  const legY = height - 13;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ${height}" width="960" height="${height}" role="img" aria-label="Version 7.3 Event Calendar Timeline">
  <rect x="1" y="1" width="958" height="${height - 2}" rx="11" fill="#1c273e" stroke="#3c5278" stroke-width="1.2"/>
  <rect x="26" y="1" width="136" height="2.5" fill="#7eb8f7"/>
  <polygon points="26,23 30,19 34,23 30,27" fill="#7eb8f7"/>
  <text x="42" y="26.8" fill="#cde4ff" font-family="${FONT_SANS}" font-size="10.2" font-weight="700" letter-spacing="1.4">VERSION 7.3 EVENT CALENDAR · DEC 2026 - JAN 2027</text>
  <text x="934" y="26.8" text-anchor="end" fill="#d8c394" font-family="${FONT_MONO}" font-size="9.8">2,550+ Listed Primogems + 4★ Blazing Lionfang</text>

${rowsXml}
${gridXml}
${todayXml}

  <!-- Legend row (generously spaced fixed centers) -->
  <rect x="28" y="${legY - 8}" width="12" height="7" rx="3.5" fill="#d8c394"/>
  <text x="46" y="${legY - 1}" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="9.4">Event Wishes</text>
  <rect x="136" y="${legY - 8}" width="12" height="7" rx="3.5" fill="#7eb8f7"/>
  <text x="154" y="${legY - 1}" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="9.4">Flagship Event</text>
  <rect x="252" y="${legY - 8}" width="12" height="7" rx="3.5" fill="#79d4bc"/>
  <text x="270" y="${legY - 1}" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="9.4">Events</text>
  <rect x="328" y="${legY - 8}" width="12" height="7" rx="3.5" fill="#c9a6ff"/>
  <text x="346" y="${legY - 1}" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="9.4">Endgame</text>
  <rect x="416" y="${legY - 8}" width="12" height="7" rx="3.5" fill="#f0a695"/>
  <text x="434" y="${legY - 1}" fill="#9fb0ca" font-family="${FONT_SANS}" font-size="9.4">Maintenance</text>
  <text x="930" y="${legY - 1}" text-anchor="end" fill="#8898b2" font-family="${FONT_MONO}" font-size="9.0">White marker = Today (${now.toISOString().slice(0, 10)})</text>
</svg>
`;
}

// ── 6. Pure-HTML README.md auto-sync blocks (zero Markdown tables, zero emojis) ──
export function buildReadmeProfileBlock(stats) {
  const uid = escapeXml(stats.genshinUID);
  const nick = escapeXml(stats.genshinNickname || 'Traveler');
  const card = /^https:\/\/enka\.network\/ui\/[A-Za-z0-9_]+\.png$/.test(stats.genshinNamecardUrl || '')
    ? stats.genshinNamecardUrl
    : '';

  const lines = [README_PROFILE_START, '<div align="center">'];
  if (card) {
    lines.push(
      `  <a href="https://enka.network/u/${encodeURIComponent(stats.genshinUID)}/">`,
      `    <img src="${card}" alt="Equipped Genshin Impact Namecard for ${nick}" width="960" />`,
      '  </a>',
      '  <br />'
    );
  }
  lines.push(
    `  <a href="https://loxdpsy.github.io/loxdpsy/#genshin">`,
    `    <img src=".github/assets/traveler-stats.svg" alt="Genshin Impact Adventure Record for ${nick} (UID ${uid})" width="960" />`,
    '  </a>',
    '  <br />',
    '  <a href="https://loxdpsy.github.io/loxdpsy/#showcase">',
    '    <img src=".github/assets/showcase-party.svg" alt="Equipped Character and Weapon Showcase" width="960" />',
    '  </a>',
    '</div>',
    README_PROFILE_END
  );
  return lines.join('\n');
}

export function buildReadmeCodesHtml(codes, now = new Date()) {
  if (!codes) return '';
  const nowMs = now.getTime();
  const heading = escapeXml(codes.codesHeading || 'Livestream Redemption Codes');
  const total = escapeXml(codes.codesTotalReward || '');
  const expMs = codes.codesExpiresISO ? new Date(codes.codesExpiresISO).getTime() : NaN;
  const list = Array.isArray(codes.livestreamCodes) ? codes.livestreamCodes : [];
  const isExpired = !list.length || (Number.isFinite(expMs) && expMs <= nowMs);

  if (isExpired) {
    const out = [
      '<p align="center">',
      `  <strong>${heading}${total ? ` (${total})` : ''}</strong> &middot; <strong>Ended</strong> &mdash; ${Number.isFinite(expMs) && expMs > 0 ? `Expired <code>${fmtUtcShort(codes.codesExpiresISO)}</code>` : 'No active codes right now'}. Hidden automatically until the next Special Program.`,
      '</p>'
    ];
    if (list.length) {
      out.push(
        '<details>',
        `  <summary>Show ended codes (${list.length})</summary>`,
        '  <br />',
        '  <table width="100%">',
        '    <thead><tr><th align="left">Code</th><th align="left">Rewards</th><th align="center">Status</th></tr></thead>',
        '    <tbody>'
      );
      for (const c of list) {
        const clean = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!clean) continue;
        out.push(`      <tr><td><s><code>${clean}</code></s></td><td>${escapeXml(c.rewards || 'In-game rewards')}</td><td align="center">Ended</td></tr>`);
      }
      out.push('    </tbody>', '  </table>', '</details>');
    }
    return out.join('\n');
  }

  const rows = list
    .map((c) => {
      const clean = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!clean) return '';
      const href = `https://genshin.hoyoverse.com/en/gift?code=${encodeURIComponent(clean)}`;
      return `      <tr><td><code><strong>${clean}</strong></code></td><td>${escapeXml(c.rewards || 'In-game rewards')}</td><td align="center"><a href="${href}"><strong>Redeem</strong></a></td></tr>`;
    })
    .filter(Boolean);

  return [
    '<p align="center">',
    `  <strong>${heading}${total ? ` &middot; ${total}` : ''}</strong> &mdash; ${codes.codesExpiresISO ? `Valid until <code>${fmtUtcShort(codes.codesExpiresISO)}</code>` : 'Expiry TBA'}`,
    '</p>',
    '<table width="100%">',
    '  <thead>',
    '    <tr><th align="left" width="26%">Code</th><th align="left" width="54%">Rewards</th><th align="center" width="20%">Official Gift</th></tr>',
    '  </thead>',
    '  <tbody>',
    ...rows,
    '  </tbody>',
    '</table>'
  ].join('\n');
}

export function buildReadmeCountdownsBlock({ codes }, now = new Date()) {
  const codesHtml = buildReadmeCodesHtml(codes, now);
  return [
    README_COUNTDOWNS_START,
    '<div align="center">',
    '  <a href="https://loxdpsy.github.io/loxdpsy/#livestream">',
    '    <img src=".github/assets/countdowns-board.svg" alt="Genshin Impact Banners, Maintenance and Livestream Timers" width="960" />',
    '  </a>',
    '  <br />',
    '  <a href="https://loxdpsy.github.io/loxdpsy/#calendar">',
    '    <img src=".github/assets/event-calendar.svg" alt="Version 7.3 Event Calendar Timeline" width="960" />',
    '  </a>',
    '</div>',
    ...(codesHtml ? ['', codesHtml] : []),
    README_COUNTDOWNS_END
  ].join('\n');
}

export function replaceReadmeProfileBlock(readme, stats, { force = false } = {}) {
  const s = readme.indexOf(README_PROFILE_START);
  const e = readme.indexOf(README_PROFILE_END);
  if (s === -1 || e === -1 || e < s) return { updated: false, readme };
  const next = buildReadmeProfileBlock(stats);
  const cur = readme.slice(s, e + README_PROFILE_END.length);
  if (!force && cur.trim() === next.trim()) return { updated: false, readme };
  return { updated: true, readme: readme.slice(0, s) + next + readme.slice(e + README_PROFILE_END.length) };
}

export function replaceReadmeCountdownsBlock(readme, data, { now = new Date(), force = false } = {}) {
  const s = readme.indexOf(README_COUNTDOWNS_START);
  const e = readme.indexOf(README_COUNTDOWNS_END);
  if (s === -1 || e === -1 || e < s) return { updated: false, readme };
  const cur = readme.slice(s, e + README_COUNTDOWNS_END.length);
  let next = buildReadmeCountdownsBlock(data, now);

  // Partial-outage preservation: keep previous HTML codes table if codes fetch returned null
  if (!data.codes) {
    const prevCodes = /\n(<p align="center">\s*<strong>[^<]*Codes[\s\S]*?)\n<!-- GENSHIN-COUNTDOWNS:END -->/.exec(cur);
    if (prevCodes) {
      next = next.replace(README_COUNTDOWNS_END, `\n${prevCodes[1]}\n${README_COUNTDOWNS_END}`);
    }
  }
  if (!force && cur.trim() === next.trim()) return { updated: false, readme };
  return { updated: true, readme: readme.slice(0, s) + next + readme.slice(e + README_COUNTDOWNS_END.length) };
}

function stripSvgSyncStamp(svg) {
  return String(svg || '').replace(/Synced [^<]+UTC/g, '').trim();
}

async function writeSvgIfChanged(filename, content, { ignoreStamp = false, dryRun = false, force = false } = {}) {
  const target = path.join(ASSETS_DIR, filename);
  let prev = '';
  try { prev = await fs.readFile(target, 'utf8'); } catch { prev = ''; }
  const same = ignoreStamp
    ? stripSvgSyncStamp(prev) === stripSvgSyncStamp(content)
    : prev.trim() === content.trim();
  if (same && !force) return false;
  if (!dryRun) {
    await fs.mkdir(ASSETS_DIR, { recursive: true });
    await fs.writeFile(target, content, 'utf8');
  }
  return true;
}

// Extract existing fallback fields from index.html for partial-outage SVG rebuilds
function readConfigString(html, key) {
  const m = new RegExp(`${key}:\\s*(['"\`])((?:\\\\.|(?!\\1).)*)\\1`).exec(html);
  if (!m) return '';
  try { return m[1] === '"' ? JSON.parse(`"${m[2]}"`) : m[2]; } catch { return m[2]; }
}

// ── Network loaders ──
function parseArgs(argv) {
  const opts = {
    uid: '', dryRun: false, force: false,
    skipBanner: false, skipMaintenance: false, skipCodes: false,
    mockFile: '', bannerMockFile: '', maintMockFile: '', codesMockFile: ''
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--skip-banner') opts.skipBanner = true;
    else if (arg === '--skip-maintenance') opts.skipMaintenance = true;
    else if (arg === '--skip-codes') opts.skipCodes = true;
    else if (arg.startsWith('--uid=')) opts.uid = arg.slice(6).trim();
    else if (arg.startsWith('--mock-file=')) opts.mockFile = arg.slice(12).trim();
    else if (arg.startsWith('--banner-mock-file=')) opts.bannerMockFile = arg.slice(19).trim();
    else if (arg.startsWith('--maint-mock-file=')) opts.maintMockFile = arg.slice(18).trim();
    else if (arg.startsWith('--codes-mock-file=')) opts.codesMockFile = arg.slice(18).trim();
  }
  return opts;
}

async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

async function fetchHtml(url, mockFile) {
  if (mockFile) return fs.readFile(mockFile, 'utf8');
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  return res.ok ? res.text() : null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const now = new Date();
  const uid = (opts.uid || process.env.GENSHIN_UID || '').trim();
  let html = await fs.readFile(INDEX_PATH, 'utf8');
  let readme = null;
  try { readme = await fs.readFile(README_PATH, 'utf8'); } catch { readme = null; }

  const changed = [];
  let latestStats = null;
  let latestShowcase = null;
  let latestBanner = null;
  let latestMaint = null;
  let latestLivestream = null;
  let latestCodes = null;

  // ── 1. Enka.Network Profile + Full Showcase ──
  if (!uid) {
    console.log('GENSHIN_UID not set — skipping Enka.Network sync.');
  } else if (!/^\d{9,10}$/.test(uid)) {
    console.error(`Invalid GENSHIN_UID format ("${uid}"). Expected 9 or 10 digits.`);
    process.exit(1);
  } else {
    let response = null;
    try {
      if (opts.mockFile) {
        response = { status: 200, data: JSON.parse(await fs.readFile(opts.mockFile, 'utf8')) };
      } else {
        const res = await fetch(`https://enka.network/api/uid/${encodeURIComponent(uid)}`, {
          headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
          signal: AbortSignal.timeout(TIMEOUT_MS)
        });
        response = (res.status === 424 || res.status === 429 || res.status >= 500)
          ? { status: res.status, data: null, transient: true }
          : (res.ok ? { status: 200, data: await res.json() } : { status: res.status, data: null });
      }
    } catch (err) {
      console.warn(`Transient Enka.Network error: ${err.message}. Keeping existing profile.`);
    }

    if (response?.transient) {
      console.warn(`Enka.Network transient HTTP ${response.status} — keeping existing profile.`);
    } else if (response && (response.status !== 200 || !response.data)) {
      console.error(`Enka.Network returned HTTP ${response.status} for UID ${uid}.`);
      process.exit(1);
    } else if (response?.data) {
      const prevCard = readConfigString(html, 'genshinNamecardUrl');
      let resolvedCard = '';
      if (!opts.mockFile && response.data?.playerInfo?.nameCardId) {
        const ncMap = await fetchJsonSafe(NAMECARDS_URL);
        const icon = ncMap?.[String(response.data.playerInfo.nameCardId)]?.icon;
        if (typeof icon === 'string' && /^[A-Za-z0-9_]+$/.test(icon)) {
          resolvedCard = `https://enka.network/ui/${icon}.png`;
        }
      }
      const stats = normalizePlayerInfo(uid, response.data, { namecardUrl: resolvedCard || prevCard, syncedAt: now.toISOString() });
      latestStats = stats;
      const r = replaceEnkaBlock(html, stats, { force: opts.force });
      console.log(`Enka OK: ${stats.genshinNickname} (${stats.genshinRegion}) AR ${stats.genshinAR} · WL ${stats.genshinWorldLevel} · Ach ${stats.genshinAchievements}`);
      if (r.updated) { html = r.html; changed.push('index.html:ENKA'); }

      if (Array.isArray(response.data.avatarInfoList) && response.data.avatarInfoList.length && html.includes(SHOWCASE_START)) {
        const [avatarsMeta, locs] = opts.mockFile
          ? [{}, {}]
          : await Promise.all([fetchJsonSafe(AVATARS_URL), fetchJsonSafe(LOCS_URL)]);
        const normalized = normalizeShowcaseAvatars(response.data, avatarsMeta || {}, locs?.en || {});
        if (normalized.length) {
          latestShowcase = normalized;
          const sr = replaceShowcaseBlock(html, normalized, { force: opts.force });
          if (sr.updated) { html = sr.html; changed.push('index.html:SHOWCASE'); }
        }
      }
    }
  }

  // ── 2. Banner Countdown ──
  if (!opts.skipBanner) {
    try {
      const bHtml = await fetchHtml(GENGAMER_BANNER_URL, opts.bannerMockFile);
      if (bHtml) {
        const parsed = parseGengamerBannerHtml(bHtml, now);
        if (parsed && parsed.bannerTimesISO.america) {
          latestBanner = parsed;
          const r = replaceBannerBlock(html, parsed, { force: opts.force });
          console.log(`Banner OK: "${parsed.bannerTitle}" (${parsed.bannerSubtitle || '—'}) -> NA ${parsed.bannerTimesISO.america}`);
          if (r.updated) { html = r.html; changed.push('index.html:BANNER'); }
        }
      }
    } catch (err) {
      console.warn(`Banner sync skipped (${err.message}).`);
    }
  }

  // ── 3. Maintenance Countdown ──
  if (!opts.skipMaintenance) {
    try {
      const mHtml = await fetchHtml(GENGAMER_MAINT_URL, opts.maintMockFile);
      if (mHtml) {
        const parsed = parseGengamerMaintenanceHtml(mHtml, now);
        if (parsed && parsed.maintenanceStartISO) {
          latestMaint = parsed;
          if (html.includes(MAINT_START)) {
            const mr = replaceMaintenanceBlock(html, parsed, { force: opts.force });
            console.log(`Maintenance OK: "${parsed.maintenanceTitle}" -> ${parsed.maintenanceStartISO} (${parsed.maintenanceRewards})`);
            if (mr.updated) { html = mr.html; changed.push('index.html:MAINTENANCE'); }
          }
        }
      }
    } catch (err) {
      console.warn(`Maintenance sync skipped (${err.message}).`);
    }
  }

  // ── 4. Livestream Countdown & Redemption Codes ──
  if (!opts.skipCodes) {
    try {
      const lHtml = await fetchHtml(GENGAMER_LIVESTREAM_URL, opts.codesMockFile);
      if (lHtml) {
        const parsed = parseGengamerHtml(lHtml, now);
        if (parsed) {
          if (parsed.livestreamISO) {
            latestLivestream = parsed;
            const lr = replaceLivestreamBlock(html, parsed, { force: opts.force });
            console.log(`Livestream OK: "${parsed.livestreamLabel}" -> ${parsed.livestreamISO}`);
            if (lr.updated) { html = lr.html; changed.push('index.html:LIVESTREAM'); }
          }
          if (parsed.livestreamCodes.length) {
            if (!parsed.codesExpiresISO) parsed.codesExpiresISO = readConfigString(html, 'codesExpiresISO');
            if (!parsed.codesAiredISO) parsed.codesAiredISO = readConfigString(html, 'codesAiredISO');
            latestCodes = parsed;
            const cr = replaceCodesBlock(html, parsed, { force: opts.force });
            console.log(`Codes OK: ${parsed.livestreamCodes.map((c) => c.code).join(', ')}`);
            if (cr.updated) { html = cr.html; changed.push('index.html:CODES'); }
          }
        }
      }
    } catch (err) {
      console.warn(`Livestream/codes sync skipped (${err.message}).`);
    }
  }

  // ── 5. Regenerate strict-layout SVG cards & pure-HTML README blocks ──
  if (latestStats) {
    if (await writeSvgIfChanged('traveler-stats.svg', buildTravelerStatsSvg(latestStats), { ignoreStamp: true, dryRun: opts.dryRun, force: opts.force })) {
      changed.push('traveler-stats.svg');
    }
  }
  if (latestShowcase?.length) {
    if (await writeSvgIfChanged('showcase-party.svg', buildShowcasePartySvg(latestShowcase), { dryRun: opts.dryRun, force: opts.force })) {
      changed.push('showcase-party.svg');
    }
  }
  if (latestBanner || latestMaint || latestLivestream) {
    const fallbackBanner = latestBanner || {
      bannerSubtitle: readConfigString(html, 'bannerSubtitle'),
      bannerTitle: readConfigString(html, 'bannerTitle'),
      bannerTimesISO: {
        america: readConfigString(html, 'america'),
        europe: readConfigString(html, 'europe'),
        asia: readConfigString(html, 'asia')
      }
    };
    const fallbackMaint = latestMaint || {
      maintenanceTitle: readConfigString(html, 'maintenanceTitle'),
      maintenanceStartISO: readConfigString(html, 'maintenanceStartISO'),
      maintenanceEndISO: readConfigString(html, 'maintenanceEndISO'),
      maintenanceDurationMin: 300,
      maintenanceRewards: readConfigString(html, 'maintenanceRewards')
    };
    const fallbackStream = latestLivestream || {
      livestreamLabel: readConfigString(html, 'livestreamLabel'),
      livestreamISO: readConfigString(html, 'livestreamISO'),
      livestreamDurationMin: 90
    };
    const boardSvg = buildCountdownsBoardSvg({ banner: fallbackBanner, maintenance: fallbackMaint, livestream: fallbackStream }, now);
    if (await writeSvgIfChanged('countdowns-board.svg', boardSvg, { dryRun: opts.dryRun, force: opts.force })) {
      changed.push('countdowns-board.svg');
    }
  }
  if (await writeSvgIfChanged('event-calendar.svg', buildEventCalendarSvg(DEFAULT_VERSION_EVENTS, now), { dryRun: opts.dryRun, force: opts.force })) {
    changed.push('event-calendar.svg');
  }

  let readmeChanged = false;
  if (readme !== null) {
    if (latestStats) {
      const rp = replaceReadmeProfileBlock(readme, latestStats, { force: opts.force });
      if (rp.updated) { readme = rp.readme; readmeChanged = true; changed.push('README.md:PROFILE'); }
    }
    if (latestBanner || latestMaint || latestLivestream || latestCodes) {
      const rc = replaceReadmeCountdownsBlock(readme, { codes: latestCodes }, { now, force: opts.force });
      if (rc.updated) { readme = rc.readme; readmeChanged = true; changed.push('README.md:COUNTDOWNS'); }
    }
  }

  if (!changed.length) {
    console.log('Everything is already up to date.');
    process.exit(0);
  }
  if (opts.dryRun) {
    console.log('[dry-run] Pending changes:', changed.join(', '));
    process.exit(0);
  }

  if (changed.some((c) => c.startsWith('index.html:'))) await fs.writeFile(INDEX_PATH, html, 'utf8');
  if (readmeChanged) await fs.writeFile(README_PATH, readme, 'utf8');
  console.log('Updated:', changed.join(', '));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
