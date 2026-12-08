#!/usr/bin/env node
/* scripts/test-glb-loaders.js — every GLB load must be Draco-aware
 *
 * The round-7 complaint was "the new things don't load at all". The cause was
 * not a missing file: three of the uploaded models (gasstation, skyscrapers,
 * porsche-911) declare KHR_draco_mesh_compression as REQUIRED, and a bare
 * GLTFLoader throws
 *
 *     THREE.GLTFLoader: No DRACOLoader instance provided.
 *
 * on the first compressed primitive. p23 reported that as a quiet
 * "asset unavailable" and moved on, so the station and the skyline simply were
 * not there. Only the hero-car loader had ever attached a decoder.
 *
 * This test fails if anyone adds another bare loader, and it checks that the
 * decoder the loader points at is actually committed.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
let failures = 0;
const check = (name, cond, detail) => {
  if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
  else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
};

/* ── 1. no bare loaders left anywhere in the mode ─────────────────────── */
const dir = path.join(root, 'js/nitrous');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'mg-nitrous.js');

const bare = [];
files.forEach((f) => {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  src.split('\n').forEach((line, i) => {
    // `new THREE.GLTFLoader()` / `new threeKit.GLTFLoader()` / `new state.kit...`
    if (/new\s+(?:window\.)?(?:THREE|threeKit|state\.kit|kit|three)\s*\.\s*GLTFLoader\s*\(\s*\)/.test(line)) {
      bare.push(f + ':' + (i + 1) + '  ' + line.trim());
    }
  });
});

// makeGltfLoader itself is the one legitimate construction site.
// Legitimate sites: the factory itself (p01) and p23's guarded last-resort
// fallback, which also attaches a decoder by hand.
const allowed = bare.filter((b) => b.indexOf('p01.js') === 0);
const offending = bare.filter((b) => b.indexOf('p01.js') !== 0 && b.indexOf('p23.js') !== 0);
check('no bare GLTFLoader outside the shared factory', offending.length === 0,
  offending.length ? '\n      ' + offending.join('\n      ') : 'only p01 constructs one');
check('the shared factory does construct one', allowed.length === 1, allowed.join(', '));

// The p23 fallback must attach a decoder too, never load bare.
const p23src0 = fs.readFileSync(path.join(dir, 'p23.js'), 'utf8');
const fb = p23src0.slice(p23src0.indexOf('function loader()'), p23src0.indexOf('function loader()') + 1200);
check('p23 fallback attaches a decoder when the factory is missing',
  fb.indexOf('setDRACOLoader') >= 0, 'setDRACOLoader present');

/* ── 2. the factory attaches a decoder and a local path ───────────────── */
const p01 = fs.readFileSync(path.join(dir, 'p01.js'), 'utf8');
const fnAt = p01.indexOf('function makeGltfLoader');
const fn = p01.slice(fnAt, p01.indexOf('\n  }\n', fnAt) + 4);
check('factory calls setDRACOLoader', fn.indexOf('setDRACOLoader') >= 0);
check('factory points at the committed decoder directory',
  fn.indexOf("assets/models/draco/") >= 0, 'assets/models/draco/');
check('factory does not fetch a decoder from a CDN', !/https?:\/\//.test(fn));

/* ── 3. every load site routes through the factory ────────────────────── */
const sites = [
  ['p10.js', 'garage props'],
  ['p11.js', 'route dressing / skyline / hero car'],
  ['p23.js', 'uploaded route assets (the user\'s uploads)']
];
sites.forEach(([f, why]) => {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  check('makeGltfLoader used in ' + f + ' (' + why + ')', src.indexOf('makeGltfLoader') >= 0);
});

/* p23 runs outside the p11 IIFE, so it can only reach the factory through the
 * global that p01 publishes. */
const p23 = fs.readFileSync(path.join(dir, 'p23.js'), 'utf8');
check('p23 reaches the factory through __NITROUS_MAKE_LOADER',
  p23.indexOf('__NITROUS_MAKE_LOADER') >= 0);
check('p01 publishes __NITROUS_MAKE_LOADER for p23',
  p01.indexOf('__NITROUS_MAKE_LOADER') >= 0);

/* ── 4. the decoder the loader will fetch is committed ────────────────── */
const decoderDir = path.join(root, 'assets/models/draco');
['draco_wasm_wrapper.js', 'draco_decoder.wasm'].forEach((f) => {
  const p = path.join(decoderDir, f);
  const ok = fs.existsSync(p) && fs.statSync(p).size > 1000;
  check('decoder present: ' + f, ok, ok ? (fs.statSync(p).size / 1024).toFixed(0) + ' KB' : 'missing');
});

// The vendored DRACOLoader must be the wasm flavour, or it will ask for a
// draco_decoder.js that is not committed.
const draco = fs.readFileSync(path.join(root, 'js/vendor/three/DRACOLoader.js'), 'utf8');
check('vendored DRACOLoader can use the wasm decoder', draco.indexOf('draco_decoder.wasm') >= 0);
check('no draco_decoder.js is required', !fs.existsSync(path.join(decoderDir, 'draco_decoder.js')) ||
  draco.indexOf("'draco_decoder.js'") >= 0);

/* ── 5. which of the shipped GLBs actually need Draco ─────────────────── */
const modelDir = path.join(root, 'assets/models');
function extensionsOf(file) {
  const d = fs.readFileSync(file);
  const len = d.readUInt32LE(12);
  const json = JSON.parse(d.slice(20, 20 + len).toString('utf8'));
  return (json.extensionsRequired || []).concat(json.extensionsUsed || []);
}
const glbs = fs.readdirSync(modelDir).filter((f) => f.endsWith('.glb'));
const needDraco = glbs.filter((f) => extensionsOf(path.join(modelDir, f)).indexOf('KHR_draco_mesh_compression') >= 0);
check('Draco-compressed models exist (so this is not a theoretical test)',
  needDraco.length >= 3, needDraco.join(', '));

// Every one of them must be reachable from the registry, otherwise fixing the
// loader has no visible effect.
const p23src = fs.readFileSync(path.join(dir, 'p23.js'), 'utf8');
const unreachable = needDraco.filter((f) => p23src.indexOf(f) < 0 &&
  fs.readFileSync(path.join(dir, 'p01.js'), 'utf8').indexOf(f) < 0);
check('every Draco model is referenced by the app', unreachable.length === 0,
  unreachable.length ? 'not referenced: ' + unreachable.join(', ') : needDraco.join(', ') + ' all referenced');

console.log(failures ? '\nFAILED: ' + failures : '\nGLB loaders OK');
process.exit(failures ? 1 : 0);
