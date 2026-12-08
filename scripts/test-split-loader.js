#!/usr/bin/env node
/* scripts/test-split-loader.js — the split loader must load the SPLIT parts.
 *
 * This exists because of a real, long-lived bug: js/mg-nitrous-entry.js
 * validated every fragment with `new Function(fragment)`. The parts are slices
 * of one IIFE (p01 opens it, p26 closes it), so *every* fragment fails that
 * check on its own. The loader therefore always concluded "a part is broken"
 * and fell back to js/mg-nitrous.js — the stale monolith. The split runtime
 * never ran, while the console blamed the parts.
 *
 * The node suite could not see it: every test imports the concatenation, which
 * is valid. Only the loader's own decision was wrong. So this test exercises
 * that decision directly, in a fake browser, and asserts the parts win.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const ENTRY = path.join(ROOT, 'js/mg-nitrous-entry.js');

let failures = 0;
function check(name, cond, detail) {
  console.log((cond ? '  ok  ' : '  FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!cond) failures++;
}

const entrySrc = fs.readFileSync(ENTRY, 'utf8');
const COUNT = Number((entrySrc.match(/var COUNT = (\d+)/) || [])[1]);

/* ── 1. the parts are fragments, and that is fine ─────────────────────── */
const partNames = Array.from({ length: COUNT }, (_, i) => 'p' + String(i + 1).padStart(2, '0'));
const partSrc = {};
for (const p of partNames) partSrc[p] = fs.readFileSync(path.join(ROOT, 'js/nitrous', p + '.js'), 'utf8');

const joined = partNames.map((p) => partSrc[p]).join('\n');
let joinedOk = true;
try { new Function(joined); } catch (e) { joinedOk = false; }
check('the concatenated parts are valid JavaScript', joinedOk, joined.length + ' bytes / ' + COUNT + ' parts');

const standaloneFailures = partNames.filter((p) => { try { new Function(partSrc[p]); return false; } catch { return true; } });
check('fragments are NOT valid standalone (so per-fragment validation is always wrong)',
  standaloneFailures.length > 0, standaloneFailures.length + '/' + COUNT + ' fragments fail alone');

/* ── 2. the loader no longer validates fragments individually ─────────── */
// The per-fragment loop may still exist as a diagnostic, but it must only run
// AFTER the joined text has already failed — never as a gate in front of it.
const joinedAt = entrySrc.indexOf('new Function(joined)');
const perFragmentAt = entrySrc.search(/texts\.forEach\(function \(t, i\) \{\s*try \{ new Function\(t\)/);
check('loader validates the joined text first', joinedAt !== -1);
check('per-fragment check is only a post-failure diagnostic, never a gate',
  perFragmentAt === -1 || perFragmentAt > joinedAt,
  perFragmentAt === -1 ? 'removed entirely' : 'at ' + perFragmentAt + ' vs joined at ' + joinedAt);

/* ── 3. run the loader for real against a fake browser ───────────────── */
async function runLoader() {
  const requested = [];
  const logs = [];
  const sandbox = {
    console: { log() {}, warn() {}, error: (...a) => logs.push(a.join(' ')) },
    URL,
    Promise,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    document: { baseURI: 'https://example.test/index.html' },
    location: { href: 'https://example.test/index.html' },
    fetch(url) {
      requested.push(url);
      const m = url.match(/js\/nitrous\/(p\d+)\.js/);
      if (m && partSrc[m[1]]) {
        return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(partSrc[m[1]]) });
      }
      if (/mg-nitrous\.js/.test(url)) {
        // The monolith must NOT be used. If it is fetched, record it.
        return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('/* monolith */') });
      }
      return Promise.resolve({ ok: false, status: 404, text: () => Promise.resolve('') });
    },
    setTimeout, clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window.__NITROUS_SPLIT = null;
  const ctx = vm.createContext(sandbox);
  // The loader evals the parts; they reference browser globals heavily, so stub
  // just enough that evaluation cannot throw, and count that it was attempted.
  sandbox.__evalCalls = 0;
  sandbox.eval = (t) => { sandbox.__evalCalls++; return undefined; };
  vm.runInContext(entrySrc, ctx);
  // Let the fetch chain settle.
  for (let i = 0; i < 50; i++) await new Promise((r) => setTimeout(r, 10));

  return {
    fetchedParts: requested.filter((u) => /js\/nitrous\/p\d+\.js/.test(u)).length,
    fetchedMonolith: requested.some((u) => /mg-nitrous\.js(\?|$)/.test(u)),
    splitFlag: sandbox.window.__NITROUS_SPLIT,
    logs
  };
}

runLoader().then((r) => {
  check('loader fetched every part', r.fetchedParts === COUNT, r.fetchedParts + '/' + COUNT);
  check('loader did NOT fall back to the stale monolith', !r.fetchedMonolith);
  check('loader reported the split runtime as ok', !!(r.splitFlag && r.splitFlag.ok),
    JSON.stringify(r.splitFlag));
  const parseComplaints = r.logs.filter((l) => /failed to parse/.test(l));
  check('loader no longer logs a bogus per-fragment parse failure',
    parseComplaints.length === 0, parseComplaints[0] || 'none');

  console.log('');
  console.log(failures ? 'split loader FAILED: ' + failures : 'split loader OK: parts are what runs');
  process.exit(failures ? 1 : 0);
});
