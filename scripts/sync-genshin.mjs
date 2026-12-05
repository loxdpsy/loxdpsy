#!/usr/bin/env node
/**
 * Auto-updater for index.html — syncs three public, ad-free sources:
 *   1) Enka.Network (?info) + official namecards.json
 *      -> updates ENKA:START .. ENKA:END (profile stats + equipped Namecard banner)
 *   2) https://genshin-countdown.gengamer.in/
 *      -> updates BANNER:START .. BANNER:END (banner countdown + America/Europe/Asia times)
 *   3) https://genshin-countdown.gengamer.in/livestream
 *      -> updates LIVESTREAM:START .. LIVESTREAM:END (next Special Program datetime)
 *      -> updates CODES:START .. CODES:END (ONLY official HoYoverse gift links + expiry date)
 *
 * Zero dependencies · Node 20+ (uses built-in fetch).
 *
 * Usage:
 *   GENSHIN_UID=675891424 node scripts/sync-genshin.mjs
 *   node scripts/sync-genshin.mjs --uid=675891424 --dry-run
 *   node scripts/sync-genshin.mjs --uid=675891424 --force
 *   node scripts/sync-genshin.mjs --skip-banner --skip-codes
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = path.resolve(__dirname, '..', 'index.html');
const README_PATH = path.resolve(__dirname, '..', 'README.md');

const ENKA_START = '/* ENKA:START */';
const ENKA_END = '/* ENKA:END */';
const BANNER_START = '/* BANNER:START */';
const BANNER_END = '/* BANNER:END */';
const LIVESTREAM_START = '/* LIVESTREAM:START */';
const LIVESTREAM_END = '/* LIVESTREAM:END */';
const CODES_START = '/* CODES:START */';
const CODES_END = '/* CODES:END */';
const README_PROFILE_START = '<!-- GENSHIN-PROFILE:START -->';
const README_PROFILE_END = '<!-- GENSHIN-PROFILE:END -->';
const README_COUNTDOWNS_START = '<!-- GENSHIN-COUNTDOWNS:START -->';
const README_COUNTDOWNS_END = '<!-- GENSHIN-COUNTDOWNS:END -->';

const USER_AGENT = 'loxdpsy-station-sync/1.3 (+https://github.com/loxdpsy/loxdpsy)';
const NAMECARDS_URL = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/namecards.json';
const GENGAMER_BANNER_URL = 'https://genshin-countdown.gengamer.in/';
const GENGAMER_LIVESTREAM_URL = 'https://genshin-countdown.gengamer.in/livestream';
const TIMEOUT_MS = 12_000;

const TZ_PAT = '(?:UTC[+-]\\d{1,2}|UTC|GMT|EST|EDT|CST|CDT|MST|MDT|PST|PDT|CET|CEST|IST|SGT|HKT|JST)';

/**
 * Safely serialize a JS string literal for embedding inside an HTML <script> tag.
 * Escapes `</` and `<!--` so untrusted text can never break out of <script>.
 */
export function safeJsString(value) {
  return JSON.stringify(String(value ?? ''))
    .replace(/<\//g, '<\\/')
    .replace(/<!--/g, '<\\!--')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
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

// ── Human date parser: e.g. "Tuesday, December 15 at 10:00 PM EST" -> ISO UTC ──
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

// ── 1. Enka.Network Profile normalization ──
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
    genshinNamecardUrl: safeCardUrl,
    genshinSyncedAt: syncedAt,
    genshinSyncSource: 'github-action'
  };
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
    `  genshinNamecardUrl:    ${safeJsString(stats.genshinNamecardUrl)},`,
    `  genshinSyncedAt:       ${safeJsString(stats.genshinSyncedAt)},`,
    `  genshinSyncSource:     ${safeJsString(stats.genshinSyncSource)},`,
    `  ${ENKA_END}`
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

  // Extract all "Release Date & Time: ..." occurrences mapped to nearest preceding server label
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

  // Fallback fill if only one or two labels matched (e.g. simultaneous Phase 1 launch)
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

// ── 3. Livestream + Codes parser (https://genshin-countdown.gengamer.in/livestream) ──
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
      const lines = stripTags(firstCell[1])
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const rewardLine = lines.find((l) => l.toUpperCase() !== code);
      if (rewardLine) {
        rewards = rewardLine.replace(/\bx(\d+)/g, '×$1').slice(0, 120);
      }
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
  return replaceMarkerBlock(html, ENKA_START, ENKA_END, buildEnkaBlock(stats), {
    ignoreTimestamp: true,
    ...opts
  });
}

export function replaceBannerBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, BANNER_START, BANNER_END, buildBannerBlock(data), opts);
}

export function replaceLivestreamBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, LIVESTREAM_START, LIVESTREAM_END, buildLivestreamBlock(data), opts);
}

export function replaceCodesBlock(html, data, opts = {}) {
  return replaceMarkerBlock(html, CODES_START, CODES_END, buildCodesBlock(data), opts);
}

// ── 4. GitHub Profile README.md auto-sync blocks ──
const REGION_LABELS = {
  NA: 'America (NA)',
  EU: 'Europe (EU)',
  ASIA: 'Asia',
  SAR: 'TW / HK / MO (SAR)',
  CN: 'Celestia (CN)'
};

function escapeMdHtml(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function fmtComma(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('en-US') : escapeMdHtml(v || '—');
}

function fmtUtcShort(iso) {
  if (!iso) return 'TBA';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

export function buildReadmeProfileBlock(stats) {
  const uid = escapeMdHtml(stats.genshinUID);
  const nick = escapeMdHtml(stats.genshinNickname || 'Traveler');
  const sig = escapeMdHtml(stats.genshinSignature || '');
  const region = REGION_LABELS[stats.genshinRegion] || escapeMdHtml(stats.genshinRegion || 'Teyvat');
  const card = /^https:\/\/enka\.network\/ui\/[A-Za-z0-9_]+\.png$/.test(stats.genshinNamecardUrl || '')
    ? stats.genshinNamecardUrl
    : '';
  const bannerLines = card
    ? [
        '<div align="center">',
        `  <a href="https://enka.network/u/${encodeURIComponent(stats.genshinUID)}/">`,
        `    <img src="${card}" alt="Equipped Genshin Impact Namecard" width="680" />`,
        '  </a>',
        '  <br />',
        `  <sub><strong>${nick}</strong>${sig ? ` · <em>&quot;${sig}&quot;</em>` : ''} · ${region} · UID <code>${uid}</code></sub>`,
        '</div>',
        '',
        '<br />',
        ''
      ]
    : [
        `**${nick}**${sig ? ` · *"${sig}"*` : ''} · ${region} · UID \`${uid}\``,
        ''
      ];

  return [
    README_PROFILE_START,
    ...bannerLines,
    '| Adventure Rank | World Level | Achievements | Spiral Abyss | Imaginarium Theater | Max Friendship |',
    '| :---: | :---: | :---: | :---: | :---: | :---: |',
    `| **AR ${escapeMdHtml(stats.genshinAR)}** | **WL ${escapeMdHtml(stats.genshinWorldLevel)}** | **${fmtComma(stats.genshinAchievements)}** | **${escapeMdHtml(stats.genshinAbyss)}** | **${escapeMdHtml(stats.genshinTheater)}** | **${escapeMdHtml(stats.genshinFriendship)}** |`,
    '',
    `<sub>Last synced via GitHub Actions: <code>${escapeMdHtml(stats.genshinSyncedAt)}</code> · <a href="https://enka.network/u/${encodeURIComponent(stats.genshinUID)}/">View full Enka.Network showcase</a></sub>`,
    README_PROFILE_END
  ].join('\n');
}

export function buildReadmeCountdownsBlock({ banner, livestream, codes, patchLine }, now = new Date()) {
  const nowMs = now.getTime();
  const rows = [
    '| Tracker | Current Entry | Status / UTC Time | Live Timer |',
    '| :--- | :--- | :---: | :---: |'
  ];

  if (patchLine) rows.push(patchLine);

  if (banner && banner.bannerTimesISO) {
    const t = banner.bannerTimesISO;
    const label = escapeMdHtml(banner.bannerSubtitle || banner.bannerTitle || 'Event Wish Banner');
    const unique = new Set([t.america, t.europe, t.asia].filter(Boolean));
    const latestMs = Math.max(
      ...[t.america, t.europe, t.asia].map((iso) => (iso ? new Date(iso).getTime() : 0)).filter(Number.isFinite)
    );
    let status;
    if (!latestMs || latestMs <= nowMs) {
      status = `**Ended** · \`${fmtUtcShort(t.america || t.europe || t.asia)}\``;
    } else if (unique.size <= 1) {
      status = `Upcoming · \`${fmtUtcShort(t.america)}\` *(Global)*`;
    } else {
      status = `NA \`${fmtUtcShort(t.america)}\` · EU \`${fmtUtcShort(t.europe)}\` · AS \`${fmtUtcShort(t.asia)}\``;
    }
    rows.push(`| **Event Wish Banner** | **${label}** | ${status} | [Countdown](https://loxdpsy.github.io/loxdpsy/#livestream) |`);
  }

  if (livestream && livestream.livestreamISO) {
    const startMs = new Date(livestream.livestreamISO).getTime();
    const durMs = (Number(livestream.livestreamDurationMin) || 90) * 60_000;
    const label = escapeMdHtml(livestream.livestreamLabel || 'Special Program Livestream');
    let status;
    let link;
    if (Number.isFinite(startMs) && startMs > nowMs) {
      status = `Upcoming · \`${fmtUtcShort(livestream.livestreamISO)}\``;
      link = '[Countdown](https://loxdpsy.github.io/loxdpsy/#livestream)';
    } else if (Number.isFinite(startMs) && nowMs - startMs < durMs) {
      status = `**LIVE NOW** · Started \`${fmtUtcShort(livestream.livestreamISO)}\``;
      link = '[Twitch](https://www.twitch.tv/genshinimpactofficial/schedule)';
    } else {
      status = `**Ended** · Aired \`${fmtUtcShort(livestream.livestreamISO)}\``;
      link = '[VODs](https://www.youtube.com/@GenshinImpact/videos)';
    }
    rows.push(`| **Special Program** | **${label}** | ${status} | ${link} |`);
  }

  const lines = [README_COUNTDOWNS_START, ...rows];

  if (codes) {
    const heading = escapeMdHtml(codes.codesHeading || 'Livestream Redemption Codes');
    const total = escapeMdHtml(codes.codesTotalReward || '');
    const expMs = codes.codesExpiresISO ? new Date(codes.codesExpiresISO).getTime() : NaN;
    const list = Array.isArray(codes.livestreamCodes) ? codes.livestreamCodes : [];
    const isExpired = !list.length || (Number.isFinite(expMs) && expMs <= nowMs);

    lines.push('', `### ${heading}${total ? ` (\`${total}\`)` : ''}`, '');
    if (isExpired) {
      lines.push(
        `**Ended** — ${Number.isFinite(expMs) && expMs > 0 ? `Codes expired on \`${fmtUtcShort(codes.codesExpiresISO)}\`` : 'No active livestream codes right now'}. Hidden automatically until the next Special Program sync.`
      );
      if (list.length) {
        lines.push('', '<details>', `<summary>Show ended codes (${list.length})</summary>`, '');
        lines.push('| Code | Rewards | Status |', '| :--- | :--- | :---: |');
        for (const c of list) {
          const clean = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (!clean) continue;
          lines.push(`| ~~\`${clean}\`~~ | ${escapeMdHtml(c.rewards || 'In-game rewards')} | Ended |`);
        }
        lines.push('', '</details>');
      }
    } else {
      lines.push(
        codes.codesExpiresISO
          ? `**Active** — Valid until \`${fmtUtcShort(codes.codesExpiresISO)}\``
          : '**Active** — Expiry TBA',
        '',
        '| Code | Rewards | Official Redeem |',
        '| :--- | :--- | :---: |'
      );
      for (const c of list) {
        const clean = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!clean) continue;
        lines.push(
          `| \`${clean}\` | ${escapeMdHtml(c.rewards || 'In-game rewards')} | [Redeem](https://genshin.hoyoverse.com/en/gift?code=${encodeURIComponent(clean)}) |`
        );
      }
    }
  }

  lines.push(README_COUNTDOWNS_END);
  return lines.join('\n');
}

function stripReadmeSyncTimestamp(block) {
  return block.replace(/Last synced via GitHub Actions: <code>[^<]*<\/code>/g, '').trim();
}

export function replaceReadmeProfileBlock(readme, stats, { force = false } = {}) {
  const s = readme.indexOf(README_PROFILE_START);
  const e = readme.indexOf(README_PROFILE_END);
  if (s === -1 || e === -1 || e < s) return { updated: false, readme };
  const next = buildReadmeProfileBlock(stats);
  const cur = readme.slice(s, e + README_PROFILE_END.length);
  if (!force && stripReadmeSyncTimestamp(cur) === stripReadmeSyncTimestamp(next)) {
    return { updated: false, readme };
  }
  return { updated: true, readme: readme.slice(0, s) + next + readme.slice(e + README_PROFILE_END.length) };
}

export function replaceReadmeCountdownsBlock(readme, data, { now = new Date(), force = false } = {}) {
  const s = readme.indexOf(README_COUNTDOWNS_START);
  const e = readme.indexOf(README_COUNTDOWNS_END);
  if (s === -1 || e === -1 || e < s) return { updated: false, readme };
  const cur = readme.slice(s, e + README_COUNTDOWNS_END.length);
  const patchMatch = /^\| \*\*Patch Live (?:->|→) Next\*\* \|.*$/m.exec(cur);
  const bannerRowMatch = /^\| \*\*Event Wish Banner\*\* \|.*$/m.exec(cur);
  const streamRowMatch = /^\| \*\*Special Program\*\* \|.*$/m.exec(cur);
  const codesSecMatch = /\n(### [^\n]+Codes[^\n]*[\s\S]*?)\n<!-- GENSHIN-COUNTDOWNS:END -->/.exec(cur);

  let next = buildReadmeCountdownsBlock({ ...data, patchLine: patchMatch ? patchMatch[0] : '' }, now);
  if (!data.banner && bannerRowMatch) {
    next = next.replace(
      /(\| :--- \| :--- \| :---: \| :---: \|\n(?:\| \*\*Patch Live (?:->|→) Next\*\* \|.*\n)?)/,
      `$1${bannerRowMatch[0]}\n`
    );
  }
  if (!data.livestream && streamRowMatch) {
    next = next.replace(
      /(\| :--- \| :--- \| :---: \| :---: \|\n(?:\| \*\*(?:Patch Live (?:->|→) Next|Event Wish Banner)\*\* \|.*\n)*)/,
      `$1${streamRowMatch[0]}\n`
    );
  }
  if (!data.codes && codesSecMatch) {
    next = next.replace(README_COUNTDOWNS_END, `\n${codesSecMatch[1]}\n${README_COUNTDOWNS_END}`);
  }

  if (!force && cur.trim() === next.trim()) return { updated: false, readme };
  return { updated: true, readme: readme.slice(0, s) + next + readme.slice(e + README_COUNTDOWNS_END.length) };
}

// ── Network loaders ──
function parseArgs(argv) {
  const opts = {
    uid: '', dryRun: false, force: false,
    skipBanner: false, skipCodes: false,
    mockFile: '', bannerMockFile: '', codesMockFile: ''
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--skip-banner') opts.skipBanner = true;
    else if (arg === '--skip-codes') opts.skipCodes = true;
    else if (arg.startsWith('--uid=')) opts.uid = arg.slice(6).trim();
    else if (arg.startsWith('--mock-file=')) opts.mockFile = arg.slice(12).trim();
    else if (arg.startsWith('--banner-mock-file=')) opts.bannerMockFile = arg.slice(19).trim();
    else if (arg.startsWith('--codes-mock-file=')) opts.codesMockFile = arg.slice(18).trim();
  }
  return opts;
}

async function resolveNamecardUrl(nameCardId) {
  if (!nameCardId) return '';
  try {
    const res = await fetch(NAMECARDS_URL, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!res.ok) return '';
    const map = await res.json();
    const icon = map?.[String(nameCardId)]?.icon;
    if (typeof icon === 'string' && /^[A-Za-z0-9_]+$/.test(icon)) {
      return `https://enka.network/ui/${icon}.png`;
    }
  } catch {
    // Non-fatal
  }
  return '';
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
  const uid = (opts.uid || process.env.GENSHIN_UID || '').trim();
  let html = await fs.readFile(INDEX_PATH, 'utf8');
  let readme = null;
  try {
    readme = await fs.readFile(README_PATH, 'utf8');
  } catch {
    readme = null;
  }
  let anyHtmlUpdated = false;
  let anyReadmeUpdated = false;
  let latestStats = null;
  let latestBanner = null;
  let latestLivestream = null;
  let latestCodes = null;

  // ── 1. Enka.Network Profile ──
  if (!uid) {
    console.log('GENSHIN_UID not set — skipping Enka.Network profile sync.');
  } else if (!/^\d{9,10}$/.test(uid)) {
    console.error(`Invalid GENSHIN_UID format ("${uid}"). Expected 9 or 10 digits.`);
    process.exit(1);
  } else {
    let response = null;
    try {
      if (opts.mockFile) {
        response = { status: 200, data: JSON.parse(await fs.readFile(opts.mockFile, 'utf8')) };
      } else {
        const res = await fetch(`https://enka.network/api/uid/${encodeURIComponent(uid)}?info`, {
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
      const prevCard = /genshinNamecardUrl:\s*['"]([^'"]*)['"]/.exec(html)?.[1] || '';
      const resolvedCard = opts.mockFile ? '' : await resolveNamecardUrl(response.data?.playerInfo?.nameCardId);
      const stats = normalizePlayerInfo(uid, response.data, { namecardUrl: resolvedCard || prevCard });
      latestStats = stats;
      const r = replaceEnkaBlock(html, stats, { force: opts.force });
      console.log(`Enka OK: ${stats.genshinNickname} (${stats.genshinRegion}) AR ${stats.genshinAR} · WL ${stats.genshinWorldLevel} · Ach ${stats.genshinAchievements}`);
      if (r.updated) { html = r.html; anyHtmlUpdated = true; console.log('  -> ENKA block updated.'); }
    }
  }

  // ── 2. Banner Countdown (https://genshin-countdown.gengamer.in/) ──
  if (!opts.skipBanner) {
    try {
      const bHtml = await fetchHtml(GENGAMER_BANNER_URL, opts.bannerMockFile);
      if (bHtml) {
        const parsed = parseGengamerBannerHtml(bHtml);
        if (parsed && parsed.bannerTimesISO.america) {
          latestBanner = parsed;
          const r = replaceBannerBlock(html, parsed, { force: opts.force });
          console.log(`Banner OK: "${parsed.bannerTitle}" (${parsed.bannerSubtitle || '—'}) -> NA ${parsed.bannerTimesISO.america}`);
          if (r.updated) { html = r.html; anyHtmlUpdated = true; console.log('  -> BANNER block updated.'); }
        } else {
          console.log('Banner page parsed without release timestamps — keeping existing BANNER block.');
        }
      }
    } catch (err) {
      console.warn(`Banner sync skipped (${err.message}). Keeping existing BANNER block.`);
    }
  }

  // ── 3. Livestream Countdown & Redemption Codes (/livestream) ──
  if (!opts.skipCodes) {
    try {
      const lHtml = await fetchHtml(GENGAMER_LIVESTREAM_URL, opts.codesMockFile);
      if (lHtml) {
        const parsed = parseGengamerHtml(lHtml);
        if (parsed) {
          if (parsed.livestreamISO) {
            latestLivestream = parsed;
            const lr = replaceLivestreamBlock(html, parsed, { force: opts.force });
            console.log(`Livestream OK: "${parsed.livestreamLabel}" -> ${parsed.livestreamISO}`);
            if (lr.updated) { html = lr.html; anyHtmlUpdated = true; console.log('  -> LIVESTREAM block updated.'); }
          }
          if (parsed.livestreamCodes.length) {
            const prevExp = /codesExpiresISO:\s*['"]([^'"]*)['"]/.exec(html)?.[1] || '';
            const prevAired = /codesAiredISO:\s*['"]([^'"]*)['"]/.exec(html)?.[1] || '';
            if (!parsed.codesExpiresISO) parsed.codesExpiresISO = prevExp;
            if (!parsed.codesAiredISO) parsed.codesAiredISO = prevAired;
            latestCodes = parsed;
            const cr = replaceCodesBlock(html, parsed, { force: opts.force });
            console.log(`Codes OK: ${parsed.livestreamCodes.map((c) => c.code).join(', ')} (expires ${parsed.codesExpiresISO || 'TBA'})`);
            if (cr.updated) { html = cr.html; anyHtmlUpdated = true; console.log('  -> CODES block updated.'); }
          } else {
            console.log('No official HoYoverse codes posted on livestream page — keeping existing CODES block (auto-hides on expiry).');
          }
        }
      }
    } catch (err) {
      console.warn(`Livestream/codes sync skipped (${err.message}). Keeping existing blocks.`);
    }
  }

  // ── 4. Mirror live blocks into special GitHub profile README.md ──
  if (readme !== null) {
    if (latestStats) {
      const rp = replaceReadmeProfileBlock(readme, latestStats, { force: opts.force });
      if (rp.updated) { readme = rp.readme; anyReadmeUpdated = true; console.log('  -> README.md profile block updated.'); }
    }
    if (latestBanner || latestLivestream || latestCodes) {
      const rc = replaceReadmeCountdownsBlock(
        readme,
        { banner: latestBanner, livestream: latestLivestream, codes: latestCodes },
        { force: opts.force }
      );
      if (rc.updated) { readme = rc.readme; anyReadmeUpdated = true; console.log('  -> README.md countdowns block updated.'); }
    }
  }

  if (!anyHtmlUpdated && !anyReadmeUpdated) {
    console.log('index.html and README.md are already up to date.');
    process.exit(0);
  }
  if (opts.dryRun) {
    console.log('[dry-run] Updates detected — files were not modified.');
    process.exit(0);
  }

  if (anyHtmlUpdated) await fs.writeFile(INDEX_PATH, html, 'utf8');
  if (anyReadmeUpdated) await fs.writeFile(README_PATH, readme, 'utf8');
  console.log(`Updated ${[anyHtmlUpdated && 'index.html', anyReadmeUpdated && 'README.md'].filter(Boolean).join(' & ')} successfully.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
