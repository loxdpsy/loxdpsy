/* ============================================================================
   js/mg-supabase.js — Zero-Dependency Supabase Global Leaderboard Client (PR #57)
   - Reads config from window.__LOXDPSY_SUPABASE__ (injected via GitHub Secrets)
     with optional local override key `loxdpsy_sb_override_v1` for dev testing.
   - Records player usernames & high scores / Porsche lap times across all 4 games.
   - Gracefully mirrors to localStorage so scores always work offline too.
   - Auto-sanitizes any legacy PR #55 garage leaderboard labels into Porsche specs.
   ============================================================================ */
(() => {
  'use strict';

  const USER_KEY = 'loxdpsy_arcade_username_v1';
  const LOCAL_LB_PREFIX = 'loxdpsy_local_lb_v2_';
  const DT_LB_KEY = 'loxdpsy_dt_garage_lb_v1';
  const OVERRIDE_KEY = 'loxdpsy_sb_override_v1';

  // Auto-clean stale PR #55 localStorage entries so non-Porsche labels never show up
  (function migrateLegacyGarageLb() {
    try {
      const raw = localStorage.getItem(DT_LB_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      let changed = false;
      const cleaned = arr.map((r) => {
        if (!r || typeof r !== 'object') return r;
        const c = String(r.car || '');
        if (/rosso|f-?919/i.test(c)) { changed = true; return { ...r, car: 'NO. 17 PORSCHE' }; }
        if (/carbon\s*stealth/i.test(c)) { changed = true; return { ...r, car: 'NO. 18 PORSCHE' }; }
        return r;
      });
      if (changed) localStorage.setItem(DT_LB_KEY, JSON.stringify(cleaned));
    } catch {}
  })();

  function sanitizeUsername(raw) {
    const cleaned = String(raw || '')
      .replace(/[^A-Za-z0-9_.\- ]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 16);
    return cleaned.length >= 2 ? cleaned : '';
  }

  function getUsername() {
    try {
      const saved = sanitizeUsername(localStorage.getItem(USER_KEY) || '');
      if (saved) return saved;
    } catch {}
    return 'Traveler';
  }

  function setUsername(raw) {
    const clean = sanitizeUsername(raw);
    if (!clean) return getUsername();
    try { localStorage.setItem(USER_KEY, clean); } catch {}
    window.dispatchEvent(new CustomEvent('loxdpsy:username', { detail: clean }));
    return clean;
  }

  function getConfig() {
    const injected = window.__LOXDPSY_SUPABASE__ || {};
    let url = String(injected.url || '').trim().replace(/\/+$/, '');
    let anonKey = String(injected.anonKey || '').trim();
    if (!url || !anonKey) {
      try {
        const ov = JSON.parse(localStorage.getItem(OVERRIDE_KEY) || 'null');
        if (ov && ov.url && ov.anonKey) {
          url = String(ov.url).trim().replace(/\/+$/, '');
          anonKey = String(ov.anonKey).trim();
        }
      } catch {}
    }
    const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && anonKey.length >= 20;
    return { url, anonKey, configured };
  }

  function isConfigured() {
    return getConfig().configured;
  }

  function saveLocal(game, mode, entry) {
    const key = `${LOCAL_LB_PREFIX}${game}_${mode}`;
    const isRace = game === 'nitrous' && mode === 'race';
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      const arr = Array.isArray(list) ? list : [];
      arr.push({
        username: entry.username,
        score: Math.max(0, Math.round(Number(entry.score) || 0)),
        time_ms: entry.timeMs ? Math.round(Number(entry.timeMs)) : null,
        combo: Math.max(0, Math.round(Number(entry.combo) || 0)),
        meta: entry.meta || {},
        created_at: new Date().toISOString()
      });
      // Keep best entry per player name locally too
      const byUser = new Map();
      for (const r of arr) {
        const uk = String(r.username || '').toLowerCase();
        const prev = byUser.get(uk);
        if (!prev) { byUser.set(uk, r); continue; }
        const better = isRace
          ? ((r.time_ms || 9e9) < (prev.time_ms || 9e9))
          : ((r.score || 0) > (prev.score || 0));
        if (better) byUser.set(uk, r);
      }
      const sorted = [...byUser.values()].sort((a, b) =>
        isRace ? ((a.time_ms || 9e9) - (b.time_ms || 9e9)) : ((b.score || 0) - (a.score || 0))
      ).slice(0, 15);
      localStorage.setItem(key, JSON.stringify(sorted));
      return sorted;
    } catch { return []; }
  }

  function readLocal(game, mode, limit = 10) {
    const key = `${LOCAL_LB_PREFIX}${game}_${mode}`;
    const isRace = game === 'nitrous' && mode === 'race';
    try {
      let arr = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(arr)) arr = [];
      // Also merge existing NITROUS garage localStorage times on first view
      if (isRace && arr.length === 0) {
        const legacy = JSON.parse(localStorage.getItem(DT_LB_KEY) || '[]');
        if (Array.isArray(legacy) && legacy.length) {
          arr = legacy.map((r) => ({
            username: sanitizeUsername(r.name) || 'DON_19',
            score: 0,
            time_ms: Math.round(Number(r.ms) || 0),
            combo: 0,
            meta: { car: r.car || 'NO. 19' },
            created_at: new Date().toISOString()
          })).filter((r) => r.time_ms >= 5000);
        }
      }
      return arr.slice(0, limit).map((r, i) => ({ rank_num: i + 1, ...r }));
    } catch { return []; }
  }

  async function rpc(fnName, body) {
    const cfg = getConfig();
    if (!cfg.configured) return { ok: false, reason: 'not_configured', data: null };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 5500) : 0;
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/${fnName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': cfg.anonKey,
          'Authorization': `Bearer ${cfg.anonKey}`
        },
        body: JSON.stringify(body || {}),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (t) clearTimeout(t);
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        return { ok: false, reason: `http_${res.status}`, error: txt.slice(0, 180), data: null };
      }
      const data = await res.json();
      return { ok: true, data };
    } catch (err) {
      if (t) clearTimeout(t);
      return { ok: false, reason: 'network', error: String(err && err.message || err), data: null };
    }
  }

  async function submitScore({ game, mode, score = 0, timeMs = null, combo = 0, meta = {}, username }) {
    const name = sanitizeUsername(username) || getUsername();
    if (!name) return { source: 'local', rows: [] };
    const cleanScore = Math.max(0, Math.round(Number(score) || 0));
    const cleanTime = timeMs != null && Number.isFinite(Number(timeMs)) ? Math.round(Number(timeMs)) : null;
    const cleanCombo = Math.max(0, Math.round(Number(combo) || 0));

    saveLocal(game, mode, { username: name, score: cleanScore, timeMs: cleanTime, combo: cleanCombo, meta });

    const r = await rpc('loxdpsy_submit_score', {
      p_username: name,
      p_game: game,
      p_mode: mode,
      p_score: cleanScore,
      p_time_ms: cleanTime,
      p_combo: cleanCombo,
      p_meta: meta || {}
    });
    if (r.ok) {
      return { ok: true, source: 'supabase', row: Array.isArray(r.data) ? r.data[0] : r.data };
    }
    return { ok: false, source: 'local', reason: r.reason };
  }

  async function fetchTopScores(game, mode, limit = 10) {
    const r = await rpc('loxdpsy_top_scores', {
      p_game: game,
      p_mode: mode,
      p_limit: Math.min(25, Math.max(1, limit))
    });
    if (r.ok && Array.isArray(r.data)) {
      return { source: 'supabase', rows: r.data };
    }
    return { source: 'local', reason: r.reason, rows: readLocal(game, mode, limit) };
  }

  window.__giArcadeDB = {
    isConfigured,
    getUsername,
    setUsername,
    sanitizeUsername,
    submitScore,
    fetchTopScores,
    readLocal
  };
})();
