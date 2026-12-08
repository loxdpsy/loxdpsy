/* js/mg-nitrous-entry.js — split loader for the NITROUS garage/race minigame
 *
 * Why: js/mg-nitrous.js is ~155KB, which is too large to push in one write.
 * The runtime is now split into small parts under js/nitrous/p01..p16.js.
 * Each part is a fragment of the SAME IIFE body, so this loader fetches them
 * in parallel, concatenates them in order and evaluates the result once.
 * One eval => one closure => identical semantics to the monolith.
 *
 * Fallback: if any part is missing the loader falls back to the monolith
 * js/mg-nitrous.js (kept in the repo during the transition).
 */
(function () {
  'use strict';

  var VERSION = '91';
  var COUNT = 26;
  var parts = [];
  for (var i = 1; i <= COUNT; i++) parts.push('p' + (i < 10 ? '0' : '') + i);

  function abs(p) {
    try { return new URL(p, document.baseURI || location.href).href; } catch (e) { return p; }
  }
  var base = abs('js/nitrous/');
  var mono = abs('js/mg-nitrous.js');

  function grab(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return r.text();
    });
  }

  function run(text, label) {
    /* Single evaluation: the parts already contain the IIFE wrapper of p01
       and the closing of p16, so this behaves exactly like the monolith. */
    try {
      (0, eval)(text + '\n//# sourceURL=' + label);
      return true;
    } catch (err) {
      console.error('[nitrous] runtime error in split parts', err);
      return false;
    }
  }

  function loadMonolith() {
    console.warn('[nitrous] split modules unavailable, falling back to monolith');
    return grab(mono + '?v=' + VERSION).then(function (t) {
      run(t, 'mg-nitrous.js');
    });
  }

  Promise.all(parts.map(function (name) {
    return grab(base + name + '.js?v=' + VERSION);
  }))
    .then(function (texts) {
      /* Validate the CONCATENATION, never the fragments one at a time.
       *
       * The parts are slices of a single IIFE body: p01 opens it, p26 closes
       * it, and everything between is a fragment of the same function. A
       * fragment is therefore not valid JavaScript on its own — checking each
       * one with new Function() fails for essentially all of them, and the old
       * code took that as "a part is broken" and silently fell back to the
       * stale monolith. The app then ran months-old code, which is exactly the
       * kind of bug that hides for a long time.
       *
       * The only meaningful syntax check is on the joined text, which is what
       * actually gets evaluated. On failure, bisect to name the culprit.
       */
      var joined = texts.join('\n');
      try {
        new Function(joined);
      } catch (e) {
        // Name the fragments we can, without rejecting valid ones.
        var suspects = [];
        texts.forEach(function (t, i) {
          try { new Function(t); } catch (err) { suspects.push(parts[i] + ': ' + err.message); }
        });
        console.error('[nitrous] split runtime failed to parse:', e.message,
          suspects.length ? '| fragments that cannot stand alone (expected): ' + suspects.length : '');
        return loadMonolith();
      }
      var ok = run(joined, 'mg-nitrous-split-' + VERSION);
      if (!ok) return loadMonolith();
      window.__NITROUS_SPLIT = { version: VERSION, parts: parts.length, ok: true };
      try {
        window.dispatchEvent(new CustomEvent('nitrous:ready', { detail: { version: VERSION } }));
      } catch (e) {}
    })
    .catch(function (err) {
      console.error('[nitrous] failed to load split modules', err);
      loadMonolith().catch(function (e) {
        console.error('[nitrous] monolith fallback also failed', e);
      });
    });
})();
