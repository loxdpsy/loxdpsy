/* Privacy-light aggregate metrics. Sends only an action name; never a page path, input, account, or visitor ID. */
(function initSiteMetrics() {
  'use strict';
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const metricsEnabled = window.__LOXDPSY_SITE_METRICS_ENABLED__ === true;
  const config = window.__LOXDPSY_SUPABASE__ || {};
  const endpointBase = typeof config.url === 'string' ? config.url.replace(/\/+$/, '') : '';
  const publicKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';
  const cacheKey = 'loxdpsy_site_metrics_cache_v1';
  const visitSessionKey = 'loxdpsy_site_visit_session_v1';
  const calculatorSessionKey = 'loxdpsy_calc_session_v1';
  const visitNodes = Array.from(document.querySelectorAll('[data-site-metric="visits"]'));
  const calculatorNodes = Array.from(document.querySelectorAll('[data-site-metric="calculator_opens"]'));
  let totals = { visits: 0, calculator_opens: 0, updated_through: null };
  let visitRecorded = false;
  let calculatorRecorded = false;
  let calculatorRequestInFlight = false;
  let totalsKnown = false;
  let offline = false;

  function validConfig() {
    return metricsEnabled && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(endpointBase) && publicKey.length >= 20 && typeof fetch === 'function';
  }
  function formatCount(value) {
    const count = Math.max(0, Math.floor(Number(value) || 0));
    try { return count.toLocaleString('en-US'); } catch { return String(count); }
  }
  function paint() {
    const status = offline ? ' · cached aggregate' : ' · aggregate only';
    visitNodes.forEach((node) => {
      node.textContent = totalsKnown ? formatCount(totals.visits) : '—';
      node.title = totalsKnown ? 'Aggregate site visits' + status : (metricsEnabled ? 'Site metrics are not configured or are temporarily unavailable' : 'Site metrics are paused pending Supabase project verification');
      const metric = node.closest('.site-dock__metric');
      if (metric) metric.title = node.title;
    });
    calculatorNodes.forEach((node) => {
      node.textContent = totalsKnown ? formatCount(totals.calculator_opens) : '—';
      node.title = totalsKnown ? 'Aggregate calculator opens' + status : (metricsEnabled ? 'Site metrics are not configured or are temporarily unavailable' : 'Site metrics are paused pending Supabase project verification');
    });
  }
  function readCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (!parsed || typeof parsed !== 'object') return;
      const age = Date.now() - Number(parsed.saved_at || 0);
      if (!Number.isFinite(age) || age > 7 * 24 * 60 * 60 * 1000) return;
      totals.visits = Math.max(0, Math.floor(Number(parsed.visits) || 0));
      totals.calculator_opens = Math.max(0, Math.floor(Number(parsed.calculator_opens) || 0));
      totals.updated_through = typeof parsed.updated_through === 'string' ? parsed.updated_through : null;
      totalsKnown = true;
      offline = true;
    } catch {}
  }
  function writeCache() {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({
        visits: totals.visits,
        calculator_opens: totals.calculator_opens,
        updated_through: totals.updated_through,
        saved_at: Date.now()
      }));
    } catch {}
  }
  function hasSession(key) {
    try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
  }
  function setSession(key) {
    try { sessionStorage.setItem(key, '1'); } catch {}
  }
  function normalizePayload(data) {
    let value = data;
    if (Array.isArray(value)) value = value[0];
    if (value && typeof value === 'object' && value.data && typeof value.data === 'object') value = value.data;
    if (!value || typeof value !== 'object') return null;
    const visits = Number(value.visits ?? value.total_visits);
    const calculatorOpens = Number(value.calculator_opens ?? value.calculator ?? value.total_calculator_opens);
    if (!Number.isFinite(visits) || !Number.isFinite(calculatorOpens)) return null;
    return {
      visits: Math.max(0, Math.floor(visits)),
      calculator_opens: Math.max(0, Math.floor(calculatorOpens)),
      updated_through: typeof value.updated_through === 'string' ? value.updated_through : (typeof value.day === 'string' ? value.day : null)
    };
  }
  async function rpc(action) {
    if (!validConfig()) return null;
    const headers = {
      'apikey': publicKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
    // Legacy anon keys are JWTs; the newer sb_publishable_* keys are API keys, not bearer JWTs.
    if (!publicKey.startsWith('sb_publishable_')) headers.Authorization = 'Bearer ' + publicKey;
    const response = await fetch(endpointBase + '/rest/v1/rpc/loxdpsy_site_metrics', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers,
      body: JSON.stringify({ p_action: action })
    });
    if (!response || !response.ok) throw new Error('metrics-rpc-unavailable');
    return normalizePayload(await response.json());
  }
  function applyPayload(payload) {
    if (!payload) return false;
    totals.visits = Math.max(totals.visits, payload.visits);
    totals.calculator_opens = Math.max(totals.calculator_opens, payload.calculator_opens);
    totals.updated_through = payload.updated_through || totals.updated_through;
    totalsKnown = true;
    offline = false;
    writeCache();
    paint();
    return true;
  }
  async function recordVisit() {
    if (visitRecorded || hasSession(visitSessionKey)) {
      visitRecorded = true;
      try { applyPayload(await rpc('read')); } catch {}
      return;
    }
    try {
      const payload = await rpc('visit');
      if (applyPayload(payload)) {
        visitRecorded = true;
        setSession(visitSessionKey);
      }
    } catch {
      offline = totals.visits > 0 || totals.calculator_opens > 0;
      paint();
    }
  }
  async function recordCalculatorOpen() {
    if (calculatorRecorded || hasSession(calculatorSessionKey) || calculatorRequestInFlight) {
      if (hasSession(calculatorSessionKey)) calculatorRecorded = true;
      return;
    }
    calculatorRequestInFlight = true;
    try {
      const payload = await rpc('calculator');
      if (applyPayload(payload)) {
        calculatorRecorded = true;
        setSession(calculatorSessionKey);
      }
    } catch {
      offline = totals.visits > 0 || totals.calculator_opens > 0;
      paint();
    } finally {
      calculatorRequestInFlight = false;
    }
  }
  function elementVisible(element) {
    if (!element || !element.isConnected || element.hidden || element.closest('[hidden], .spa-hidden')) return false;
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(element) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
    return element.getClientRects().length > 0;
  }

  paint();
  if (!metricsEnabled) return;
  readCache();
  paint();
  recordVisit();
  window.__LOXDPSY_SITE_METRICS__ = Object.freeze({
    getState: () => ({ visits: totals.visits, calculator_opens: totals.calculator_opens, updated_through: totals.updated_through, cached: offline }),
    refresh: () => rpc('read').then(applyPayload).catch(() => false)
  });

  const calculatorSelector = '[data-site-feature="calculator"], #dps-shell, #resin-tool, #wish-shell, #wpanel-planner, #wpanel-patch, #wpanel-overall, .grader-layout, [data-calculator]';
  if (typeof IntersectionObserver === 'function') {
    const observed = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= .2 && elementVisible(entry.target)) {
          recordCalculatorOpen();
          break;
        }
      }
    }, { threshold: [0, .2, .45] });
    const observeCalculators = (scope) => {
      if (!scope || !scope.querySelectorAll) return;
      if (scope.matches && scope.matches(calculatorSelector) && !observed.has(scope)) {
        observed.add(scope);
        observer.observe(scope);
      }
      scope.querySelectorAll(calculatorSelector).forEach((element) => {
        if (observed.has(element)) return;
        observed.add(element);
        observer.observe(element);
      });
    };
    observeCalculators(document);
    if (typeof MutationObserver === 'function' && document.body) {
      const mutationObserver = new MutationObserver((records) => {
        records.forEach((record) => record.addedNodes.forEach((node) => {
          if (node.nodeType === 1) observeCalculators(node);
        }));
      });
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target && event.target.closest ? event.target.closest(calculatorSelector) : null;
    if (target && elementVisible(target)) recordCalculatorOpen();
  }, true);
  document.addEventListener('input', (event) => {
    const target = event.target && event.target.closest ? event.target.closest(calculatorSelector) : null;
    if (target && elementVisible(target)) recordCalculatorOpen();
  }, true);
})();
