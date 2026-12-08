(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LoxdpsyDiscordActivityHistory = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  const MAX_ACTIVITIES = 10;
  const MAX_TITLE_LENGTH = 180;
  const MAX_SUBTITLE_LENGTH = 240;
  const MAX_NAME_LENGTH = 80;
  const MAX_ID_LENGTH = 120;
  const SYNC_INTERVAL_MS = 120000;
  const READ_RPC = 'loxdpsy_discord_activity_history_read';
  const SYNC_RPC = 'loxdpsy_discord_activity_history_sync';
  const KIND_LABELS = {
    spotify: 'Spotify',
    music: 'Music',
    game: 'Game',
    activity: 'Discord activity'
  };

  function cleanText(value, limit) {
    const compact = String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[\uD800-\uDFFF]/g, (character, index, text) => {
        const code = character.charCodeAt(0);
        const paired = (code >= 0xD800 && code <= 0xDBFF && /[\uDC00-\uDFFF]/.test(text[index + 1] || ''))
          || (code >= 0xDC00 && code <= 0xDFFF && /[\uD800-\uDBFF]/.test(text[index - 1] || ''));
        return paired ? character : '\uFFFD';
      });
    return Array.from(compact).slice(0, limit).join('');
  }

  function normalizeActivities(activities, now) {
    if (!Array.isArray(activities)) return [];
    const timestampNow = Number.isFinite(Number(now)) ? Number(now) : Date.now();
    const normalized = [];
    const seen = new Set();

    for (const activity of activities) {
      if (!activity || typeof activity !== 'object') continue;
      const kind = String(activity.historyKind || activity.kind || '').toLowerCase();
      const type = Number(activity.activityType);
      if (!['spotify', 'music', 'game', 'activity'].includes(kind)) continue;
      if (![0, 1, 2, 3, 5].includes(type)) continue;
      if ((kind === 'spotify' || kind === 'music') && type !== 2) continue;
      if (kind === 'game' && type !== 0) continue;
      if (kind === 'activity' && ![1, 3, 5].includes(type)) continue;

      const title = cleanText(activity.title, MAX_TITLE_LENGTH);
      if (!title) continue;
      const activityName = cleanText(activity.activityName || activity.name || '', MAX_NAME_LENGTH) || KIND_LABELS[kind];
      const subtitle = cleanText(activity.sub || activity.subtitle || '', MAX_SUBTITLE_LENGTH);
      const applicationIdCandidate = String(activity.applicationId || '').trim();
      const applicationId = /^\d{1,24}$/.test(applicationIdCandidate) ? applicationIdCandidate : null;
      let externalId = cleanText(activity.externalId || '', MAX_ID_LENGTH);
      if (!externalId && kind === 'game') externalId = applicationId || activityName;
      if (!externalId && kind === 'music') externalId = [applicationId, title, subtitle].filter(Boolean).join(':').slice(0, MAX_ID_LENGTH);
      if (!externalId && kind === 'activity') externalId = [applicationId, activityName, title].filter(Boolean).join(':').slice(0, MAX_ID_LENGTH);

      let startedAt = null;
      const rawStart = Number(activity.startedAt);
      if (Number.isFinite(rawStart) && rawStart > 0) {
        const milliseconds = rawStart < 1000000000000 ? rawStart * 1000 : rawStart;
        if (milliseconds >= Date.UTC(2000, 0, 1) && milliseconds <= timestampNow + 60000) {
          startedAt = new Date(milliseconds).toISOString();
        }
      }

      const signature = [kind, type, applicationId || '', externalId, title, subtitle].join('\u001f');
      if (seen.has(signature)) continue;
      seen.add(signature);
      normalized.push({
        activity_kind: kind,
        activity_type: type,
        application_id: applicationId,
        external_id: externalId || null,
        activity_name: activityName,
        title,
        subtitle,
        started_at: startedAt
      });
      if (normalized.length >= MAX_ACTIVITIES) break;
    }

    return normalized;
  }

  function create(options) {
    const opts = options || {};
    const rootRef = opts.root || (typeof window !== 'undefined' ? window : null);
    const doc = opts.document || (rootRef && rootRef.document) || null;
    const statusEl = doc && doc.getElementById ? doc.getElementById('gi-rpc-history-status') : null;
    const countEl = doc && doc.getElementById ? doc.getElementById('gi-rpc-history-count') : null;
    const listEl = doc && doc.getElementById ? doc.getElementById('gi-rpc-history-list') : null;
    const detailsEl = doc && doc.getElementById ? doc.getElementById('gi-rpc-history') : null;
    let inFlight = false;
    let queuedSync = false;
    let latestActivities = [];
    let lastSuccessfulSignature = '';
    let lastSuccessfulSyncAt = 0;
    let lastLoadAt = 0;
    let requestRevision = 0;
    let lastRenderedRevision = 0;
    let hasLoaded = false;
    let destroyed = false;

    function setStatus(text, state) {
      if (!statusEl) return;
      if (statusEl.textContent !== text) statusEl.textContent = text;
      if (state) statusEl.dataset.state = state;
      else delete statusEl.dataset.state;
    }

    function setCount(count) {
      if (!countEl) return;
      countEl.textContent = count === 1 ? '1 session' : (count + ' sessions');
    }

    function formatDate(value) {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) return 'Time unavailable';
      try {
        return new Intl.DateTimeFormat(undefined, {
          month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
        }).format(date);
      } catch {
        return date.toLocaleString();
      }
    }

    function formatDuration(milliseconds) {
      const totalMinutes = Math.max(0, Math.floor(Number(milliseconds) / 60000));
      if (!Number.isFinite(totalMinutes) || totalMinutes < 1) return 'under 1 min';
      const days = Math.floor(totalMinutes / 1440);
      const hours = Math.floor((totalMinutes % 1440) / 60);
      const minutes = totalMinutes % 60;
      if (days) return days + 'd' + (hours ? ' ' + hours + 'h' : '');
      if (hours) return hours + 'h' + (minutes ? ' ' + minutes + 'm' : '');
      return minutes + 'm';
    }

    function makeTextElement(className, value, tagName) {
      const element = doc.createElement(tagName || 'span');
      element.className = className;
      element.textContent = value;
      return element;
    }

    function renderEntries(entries, revision) {
      if (!Array.isArray(entries) || revision < lastRenderedRevision) return;
      lastRenderedRevision = revision;
      hasLoaded = true;
      if (listEl) listEl.replaceChildren();
      const safeEntries = entries.filter((entry) => entry && typeof entry === 'object').slice(0, 30);
      setCount(safeEntries.length);

      if (!safeEntries.length) {
        setStatus('No saved activity yet. New activities are archived when the live Discord profile is connected.', 'empty');
        return;
      }

      if (listEl) {
        safeEntries.forEach((entry) => {
          const kind = Object.prototype.hasOwnProperty.call(KIND_LABELS, entry.activity_kind)
            ? entry.activity_kind
            : 'activity';
          const title = cleanText(entry.title, MAX_TITLE_LENGTH) || 'Discord activity';
          const activityName = cleanText(entry.activity_name || '', MAX_NAME_LENGTH) || KIND_LABELS[kind];
          const subtitle = cleanText(entry.subtitle || '', MAX_SUBTITLE_LENGTH);
          const startedAt = new Date(entry.started_at);
          const endedAt = entry.ended_at ? new Date(entry.ended_at) : null;
          const startedMs = startedAt.getTime();
          const endedMs = endedAt ? endedAt.getTime() : Date.now();
          const isActive = entry.is_active === true || !entry.ended_at;

          const item = doc.createElement('li');
          item.className = 'gi-rpc__history-item';
          item.dataset.kind = kind;
          const heading = doc.createElement('div');
          heading.className = 'gi-rpc__history-heading';
          heading.appendChild(makeTextElement('gi-rpc__history-kind', KIND_LABELS[kind], 'span'));
          heading.appendChild(makeTextElement('gi-rpc__history-name', activityName, 'span'));
          item.appendChild(heading);
          item.appendChild(makeTextElement('gi-rpc__history-title', title, 'strong'));
          if (subtitle) item.appendChild(makeTextElement('gi-rpc__history-subtitle', subtitle, 'span'));

          const time = doc.createElement('time');
          time.className = 'gi-rpc__history-time';
          if (Number.isFinite(startedMs)) time.dateTime = startedAt.toISOString();
          if (isActive) {
            time.textContent = 'Active · ' + (Number.isFinite(startedMs) ? formatDuration(endedMs - startedMs) : 'in progress');
            if (Number.isFinite(startedMs)) time.title = 'Started ' + formatDate(startedAt);
          } else {
            const duration = Number.isFinite(startedMs) && Number.isFinite(endedMs)
              ? formatDuration(endedMs - startedMs)
              : 'duration unavailable';
            time.textContent = (Number.isFinite(startedMs) ? formatDate(startedAt) : 'Time unavailable') + ' · ' + duration;
            if (endedAt && Number.isFinite(endedAt.getTime())) time.title = 'Ended ' + formatDate(endedAt);
          }
          item.appendChild(time);
          listEl.appendChild(item);
        });
      }
      setStatus('Showing the latest ' + safeEntries.length + (safeEntries.length === 1 ? ' saved session.' : ' saved sessions.') + ' Entries are retained for up to one year.', 'ready');
    }

    function getConfig() {
      if (typeof opts.getConfig === 'function') return opts.getConfig() || {};
      if (opts.config) return opts.config;
      return (rootRef && rootRef.__LOXDPSY_SUPABASE__) || {};
    }

    function getFetch() {
      if (typeof opts.fetch === 'function') return opts.fetch;
      return rootRef && typeof rootRef.fetch === 'function' ? rootRef.fetch.bind(rootRef) : null;
    }

    function isConfigured() {
      const config = getConfig();
      const url = typeof config.url === 'string' ? config.url.replace(/\/+$/, '') : '';
      const anonKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';
      return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && anonKey.length >= 20 && Boolean(getFetch());
    }

    async function rpc(name, args) {
      const config = getConfig();
      const endpointBase = typeof config.url === 'string' ? config.url.replace(/\/+$/, '') : '';
      const publicKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';
      const fetchImpl = getFetch();
      if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(endpointBase) || publicKey.length < 20 || !fetchImpl) {
        throw new Error('activity-history-not-configured');
      }
      const headers = { apikey: publicKey, 'Content-Type': 'application/json', Accept: 'application/json' };
      if (!publicKey.startsWith('sb_publishable_')) headers.Authorization = 'Bearer ' + publicKey;
      const AbortControllerRef = (rootRef && rootRef.AbortController) || (typeof AbortController === 'function' ? AbortController : null);
      const controller = AbortControllerRef ? new AbortControllerRef() : null;
      const timeout = controller ? setTimeout(() => controller.abort(), 10000) : null;
      try {
        const response = await fetchImpl(endpointBase + '/rest/v1/rpc/' + name, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          headers,
          body: JSON.stringify(args || {}),
          ...(controller ? { signal: controller.signal } : {})
        });
        if (!response || !response.ok) throw new Error('activity-history-rpc-unavailable');
        return await response.json();
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    }

    function unwrapResponse(payload) {
      let value = payload;
      if (Array.isArray(value) && value.length === 1) value = value[0];
      if (value && typeof value === 'object' && value.data && typeof value.data === 'object' && !Array.isArray(value.entries)) {
        value = value.data;
      }
      return value && typeof value === 'object' ? value : null;
    }

    function applyResponse(payload, revision) {
      const value = unwrapResponse(payload);
      if (!value || !Array.isArray(value.entries)) return false;
      renderEntries(value.entries, revision);
      return true;
    }

    async function load() {
      if (destroyed || !detailsEl) return false;
      if (hasLoaded && Date.now() - lastLoadAt < 60000) return true;
      lastLoadAt = Date.now();
      if (!isConfigured()) {
        setStatus('History storage is not configured. The live Discord display is unaffected.', 'unavailable');
        return false;
      }
      const revision = ++requestRevision;
      if (!hasLoaded) setStatus('Loading saved Discord activity…', 'loading');
      try {
        const payload = await rpc(READ_RPC, {});
        if (!applyResponse(payload, revision) && revision >= lastRenderedRevision) {
          lastRenderedRevision = revision;
          setStatus('The activity-history service returned an unexpected response.', 'unavailable');
          return false;
        }
        return true;
      } catch {
        if (revision >= lastRenderedRevision) {
          lastRenderedRevision = revision;
          setStatus('Activity history is unavailable right now. The live Discord display is unaffected.', 'unavailable');
        }
        return false;
      }
    }

    async function sendLatest() {
      if (destroyed || inFlight) return false;
      if (!isConfigured()) {
        setStatus('History storage is not configured. The live Discord display is unaffected.', 'unavailable');
        return false;
      }
      inFlight = true;
      queuedSync = false;
      const activities = latestActivities;
      const signature = JSON.stringify(activities);
      const revision = ++requestRevision;
      try {
        const payload = await rpc(SYNC_RPC, { p_activities: activities });
        if (!applyResponse(payload, revision) && revision >= lastRenderedRevision) {
          lastRenderedRevision = revision;
          setStatus('The activity-history service returned an unexpected response.', 'unavailable');
          lastSuccessfulSignature = '';
          return false;
        }
        lastSuccessfulSignature = signature;
        lastSuccessfulSyncAt = Date.now();
        return true;
      } catch {
        if (revision >= lastRenderedRevision) {
          lastRenderedRevision = revision;
          setStatus('Activity history could not be saved. The live Discord display is unaffected.', 'unavailable');
        }
        lastSuccessfulSignature = '';
        return false;
      } finally {
        inFlight = false;
        if (queuedSync && !destroyed) {
          const latestSignature = JSON.stringify(latestActivities);
          const due = Date.now() - lastSuccessfulSyncAt >= SYNC_INTERVAL_MS;
          if (latestSignature !== lastSuccessfulSignature || due) sendLatest();
        }
      }
    }

    function sync(activities) {
      if (destroyed) return Promise.resolve(false);
      latestActivities = normalizeActivities(activities);
      const signature = JSON.stringify(latestActivities);
      if (inFlight) {
        queuedSync = true;
        return Promise.resolve(false);
      }
      if (signature === lastSuccessfulSignature && Date.now() - lastSuccessfulSyncAt < SYNC_INTERVAL_MS) {
        return Promise.resolve(true);
      }
      return sendLatest();
    }

    if (detailsEl && typeof detailsEl.addEventListener === 'function') {
      detailsEl.addEventListener('toggle', () => {
        if (detailsEl.open && (!hasLoaded || Date.now() - lastLoadAt >= 60000)) load();
      });
    }

    return Object.freeze({
      load,
      sync,
      destroy: () => { destroyed = true; },
      normalizeActivities
    });
  }

  return Object.freeze({ create, normalizeActivities });
});
