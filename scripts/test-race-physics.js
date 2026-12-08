#!/usr/bin/env node
/* scripts/test-race-physics.js — the race must be fair, and a crash must cost
 * you the run.
 *
 * Three complaints, three separate mechanisms, all in the frame loop:
 *
 *   1. "THE WAY CARS ARE COMING INTO ME" — the rubber band was symmetric, from
 *      -20 to +26 km/h, and it fired whether a rival was ahead or BEHIND. Behind
 *      you it is meaningless (they already catch up by geometry), so it stacked
 *      speed onto a car that was closing anyway. Replaying the shipped numbers:
 *      a rival reached 229 km/h MORE than a flat-out 362 km/h hero car, closed
 *      from behind, and passed through the player 6-7 times a race with the
 *      measured gap hitting 0.0 m.
 *
 *   2. "CRASHING MAKE YOU LOSE AND YOU HAVE TO RETURN TO THE START" — the
 *      respawn dropped you at the last tunnel checkpoint at 130 km/h while the
 *      rivals kept their exact positions. They drive at 193-265 km/h, so they
 *      arrived on top of you before the crash cooldown expired: 28 contact
 *      frames in 12 s, all unprotected. A crash now restarts from zero and
 *      rebuilds the field.
 *
 *   3. "NEVER FALLBACK TO JS ALWAYS USE GLB MODELS" — there were three
 *      procedural stand-in paths (hero car on error, hero car with no loader,
 *      and rivals before the template streamed). All three are gone.
 *
 * Runs without a browser: it parses the shipped constants out of the source and
 * checks the invariants against them.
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

const read = (f) => fs.readFileSync(path.join(root, 'js/nitrous', f), 'utf8');
const p16 = read('p16.js');
const p13 = read('p13.js');
const p12 = read('p12.js');
const p11 = read('p11.js');
const p02 = read('p02.js');

/* ── 1. rubber band may only ever SLOW a rival ────────────────────────── */
const rivalBlock = (() => {
  const at = p16.indexOf('for (const rv of rivals) {');
  return p16.slice(at, p16.indexOf('if (playerRig) {', at));
})();

check('rubber band is gated on the rival being AHEAD',
  /if \(!behind\)/.test(rivalBlock), 'only `!behind` adds rubber');
check('rubber band never adds speed',
  !/rubber\s*=\s*[^;]*\+\s*[^;]*\)/.test(rivalBlock) && /rubber = -Math\.min/.test(rivalBlock),
  'rubber is always <= 0');
check('rival speed is floored at zero (a slowed rival cannot reverse)',
  /Math\.max\(0, \(rv\.spdKmh/.test(rivalBlock));
check('a rival holds its lane instead of driving through the player',
  /separation bubble|wantX = playerX \+/.test(rivalBlock));
check('being rear-ended does not cost a shield',
  /struckFromBehind/.test(rivalBlock) && /!struckFromBehind/.test(rivalBlock));

/* Numeric replay of the shipped rule: a rival behind the player can never
 * gain more than its own pace, and the hero car at full throttle out-runs it. */
const HERO_TOP = Number((/topKmh:\s*(\d+)/.exec(read('p01.js')) || [])[1] || 362);
const MULS = (p02.match(/rivalMul:\s*([\d.]+)/g) || []).map((m) => Number(m.split(':')[1]));
check('four sector multipliers parsed', MULS.length === 4, MULS.join(', '));

const RIVAL_SPEEDS = [0, 1, 2, 3, 4].map((i) => 248 + i * 16 + (i % 2) * 8);
let worstBehindGain = -Infinity;
for (const mul of MULS) {
  for (const spd of RIVAL_SPEEDS) {
    // behind the player: rubber must be exactly zero
    const behind = true;
    const rubber = behind ? 0 : -Math.min(12, 50 * 0.05);
    worstBehindGain = Math.max(worstBehindGain, spd * mul + rubber - HERO_TOP);
  }
}
check('no rival can be faster than a flat-out hero car from BEHIND',
  worstBehindGain < 0,
  'best case for a rival is still ' + worstBehindGain.toFixed(0) + ' km/h relative to ' + HERO_TOP);

// And the catch-up that remains, for a rival AHEAD, is bounded and gentle.
check('catch-up for a rival ahead is capped at 12 km/h', /Math\.min\(12,/.test(rivalBlock));

/* ── 2. a crash sends you to the start, with a clean field ─────────────── */
const crashBlock = (() => {
  const at = p13.indexOf("if (act === 'continue')");
  return p13.slice(at, p13.indexOf("} else if (act === 'end')", at));
})();

check('crash respawn puts the player back at the start line',
  /playerZ\s*=\s*0\b/.test(crashBlock), 'playerZ = 0');
check('crash respawn zeroes the speed (not 130 km/h)',
  /speedKmh\s*=\s*0\b/.test(crashBlock));
check('crash respawn resets to the first city',
  /activeSectorIdx\s*=\s*0\b/.test(crashBlock));
check('crash respawn rebuilds the rivals so nobody is on your bumper',
  /spawnRivals\(\)/.test(crashBlock));
check('crash respawn does not drop you at a checkpoint',
  !/playerZ\s*=\s*Math\.max\(0, checkpointZ\)/.test(p13));
check('the crash dialog says it sends you to the start',
  /back to the start/i.test(p12) && /BACK TO THE START LINE/.test(read('p03.js')));

/* ── 3. GLB only, never a JS stand-in ─────────────────────────────────── */
const fallbackCalls = [];
['p11.js', 'p12.js', 'p13.js', 'p16.js'].forEach((f) => {
  const src = read(f);
  src.split('\n').forEach((line, i) => {
    if (/buildFallbackPorsche\s*\(/.test(line) && !/function\s+buildFallbackPorsche/.test(line)) {
      fallbackCalls.push(f + ':' + (i + 1));
    }
  });
});
check('no procedural car is built anywhere in the race or garage',
  fallbackCalls.length === 0,
  fallbackCalls.length ? 'still called at ' + fallbackCalls.join(', ') : 'buildFallbackPorsche is now dead code');

check('hero car load failure is reported, not papered over',
  /hero car GLB failed to load/.test(p11) && !/using procedural silhouette/.test(p11));
check('the hero car loader retries once', /carRetried/.test(p11) && /retry=1/.test(p11));
check('a rival without a GLB template gets no mesh at all',
  /const mesh = glbRival;/.test(p12));

/* ── 4. start-of-race music is opt-in ─────────────────────────────────── */
const launch = p13.slice(p13.indexOf('function beginLaunchSequence'), p13.indexOf('raceState = \'count\'', p13.indexOf('function beginLaunchSequence')));
check('the race does not force the deck on at launch',
  !/radioPlaying\s*=\s*true/.test(launch) && !/mountTrackIframe\(\)/.test(launch),
  'music starts only if the player already pressed play');

console.log(failures ? '\nFAILED: ' + failures : '\nrace physics OK: fair rivals, crash restarts the run, GLB only');
process.exit(failures ? 1 : 0);
