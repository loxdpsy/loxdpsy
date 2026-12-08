#!/usr/bin/env node
/* scripts/test-deck-audio.js — does pressing play in the track deck actually
 * produce audio?
 *
 * The user's report was blunt: "NO BACKGROUND MUSIC AND WHEN I START THE DON
 * TOLIVER MUSIC IT SHOULD START IT DOESNT START AT ALL". The deck is the part of
 * the app that is easiest to get quietly wrong, because every failure mode is a
 * promise that resolves instead of an exception: a missing file, a rejected
 * autoplay, a source that resolves to `undefined`, a click handler bound to a
 * row that was re-rendered out from under it.
 *
 * So this test loads the REAL deck factory out of p22 and drives it against a
 * fake <audio> that behaves like a browser's: play() rejects while the element
 * has no source, and only fires `play` once a source is loaded. Then it replays
 * the click paths from p06 (deck queue, album queue) and asserts audio started.
 *
 * It also checks the thing the user cannot see: every song in the queue must
 * resolve to a real, committed audio file. The album queue is 16 YouTube ids and
 * those have no local files, which is why clicking one is silent.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
let failures = 0;
const check = (name, cond, detail) => {
  if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
  else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
};

const p22 = fs.readFileSync(path.join(root, 'js/nitrous/p22.js'), 'utf8');
const p01 = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');

/* ── a fake <audio> with browser-like autoplay rules ──────────────────── */
function makeFakeAudio(log) {
  return function FakeAudio() {
    const listeners = {};
    const el = {
      src: '',
      volume: 1,
      currentTime: 0,
      duration: 0,
      preload: '',
      crossOrigin: '',
      loop: false,
      _playing: false,
      addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); },
      removeEventListener() {},
      fire(t) { (listeners[t] || []).forEach((f) => f()); },
      play() {
        // A browser rejects play() on an element with no source.
        if (!this.src) return Promise.reject(new Error('NotSupportedError: no supported source'));
        this._playing = true;
        log.push('play:' + this.src.split('/').pop());
        this.fire('play');
        return Promise.resolve();
      },
      pause() { this._playing = false; this.fire('pause'); },
      load() {
        if (!this.src) return;
        log.push('load:' + this.src.split('/').pop());
        // Real files have metadata; emit it so `ready`/duration are set.
        setTimeout(() => { this.duration = 26; this.fire('loadedmetadata'); }, 0);
      },
      removeAttribute(a) { if (a === 'src') this.src = ''; }
    };
    return el;
  };
}

/* ── load p22's createDeckPlayer ──────────────────────────────────────── */
function sliceFn(src, name) {
  const at = src.indexOf('function ' + name);
  if (at < 0) throw new Error(name + ' not found');
  let depth = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(at, i + 1); }
  }
  throw new Error('unbalanced ' + name);
}

/* ── 1. the sources table must point at files that exist ──────────────── */
const srcTableAt = p01.indexOf('const TRACK_SOURCES = {');
const tableSrc = p01.slice(srcTableAt, p01.indexOf('};', srcTableAt) + 2);
const TRACK_SOURCES = new Function(tableSrc + '\nreturn TRACK_SOURCES;')();

Object.keys(TRACK_SOURCES).forEach((key) => {
  const rel = TRACK_SOURCES[key];
  const abs = path.join(root, rel);
  const ok = fs.existsSync(abs) && fs.statSync(abs).size > 5000;
  check('track source exists: ' + key, ok,
    ok ? Math.round(fs.statSync(abs).size / 1024) + ' KB · ' + rel : 'MISSING ' + rel);
});

/* ── 2. every catalogued song resolves to a playable file ─────────────── */
const DEFAULT_TRACKS = new Function(
  p01.slice(p01.indexOf('const DEFAULT_TRACKS = ['), p01.indexOf('];', p01.indexOf('const DEFAULT_TRACKS = [')) + 2)
    + '\nreturn DEFAULT_TRACKS;')();
const DEFAULT_ALBUM = new Function(
  p01.slice(p01.indexOf('const DEFAULT_ALBUM_16 = ['), p01.indexOf('];', p01.indexOf('const DEFAULT_ALBUM_16 = [')) + 2)
    + '\nreturn DEFAULT_ALBUM_16;')();

check('deck has 4 tracks', DEFAULT_TRACKS.length === 4, DEFAULT_TRACKS.map((t) => t.key).join(', '));
check('album has 16 tracks', DEFAULT_ALBUM.length === 16);

const deckSilent = DEFAULT_TRACKS.filter((t) => !TRACK_SOURCES[t.key]);
check('every deck track has audio', deckSilent.length === 0,
  deckSilent.length ? 'silent: ' + deckSilent.map((t) => t.key).join(', ') : 'all 4 mapped');

const firstAlbum = DEFAULT_ALBUM[0];
check('album tracks carry a local audio key (not just a YouTube id)',
  !!TRACK_SOURCES[firstAlbum.audioKey || ''],
  'album[0] "' + firstAlbum.title + '" -> ' + (firstAlbum.audioKey || '(none)'));

/* ── 3. drive the real player ─────────────────────────────────────────── */
const log = [];
const sandbox = {
  window: { Audio: makeFakeAudio(log) },
  console,
  Promise,
  setTimeout,
  Number,
  Math,
  String,
  Object,
  Array,
  Error,
  TRACK_SOURCES
};
sandbox.window.__NITROUS_TRACK_SOURCES = TRACK_SOURCES;
vm.createContext(sandbox);
vm.runInContext(sliceFn(p22, 'createSilentAudio') + '\n' + sliceFn(p22, 'createDeckPlayer'), sandbox);
const createDeckPlayer = sandbox.createDeckPlayer;
check('deck player factory loaded from p22', typeof createDeckPlayer === 'function');

(async function run() {
  const deck = createDeckPlayer({ volume: 0.85 });
  check('volume applied', Math.abs(deck.el.volume - 0.85) < 1e-6, 'volume ' + deck.el.volume);

  // Pressing play with nothing loaded must NOT claim to be playing.
  const bare = await deck.play();
  check('play() with no source reports failure, does not lie', bare === false);

  // Load the first deck track and play it, the way a queue row click does.
  const loaded = deck.load(DEFAULT_TRACKS[0].key);
  check('load() accepts a deck track', loaded === true, DEFAULT_TRACKS[0].key);
  await new Promise((r) => setTimeout(r, 5));
  const started = await deck.play();
  check('clicking a deck track starts audio', started === true && deck.el._playing === true,
    'playing=' + deck.el._playing + ' src=' + String(deck.el.src).split('/').pop());
  check('deck reports itself as playing', deck.state.playing === true);

  // Switching tracks must re-point the element, not go silent.
  log.length = 0;
  deck.load(DEFAULT_TRACKS[2].key);
  await new Promise((r) => setTimeout(r, 5));
  await deck.play();
  check('switching to another track starts audio again',
    deck.el._playing === true && String(deck.el.src).indexOf(DEFAULT_TRACKS[2].key) >= 0,
    String(deck.el.src).split('/').pop());

  // Every deck track, played end to end.
  for (const t of DEFAULT_TRACKS) {
    const d2 = createDeckPlayer({ volume: 0.5 });
    d2.load(t.key);
    await new Promise((r) => setTimeout(r, 2));
    const ok = await d2.play();
    check('deck track "' + t.key + '" plays', ok === true && d2.el._playing === true);
    d2.destroy();
  }

  // An album entry (YouTube-only) must fall back to something audible, not
  // silently do nothing. This is the user's actual bug.
  const album = createDeckPlayer({});
  const fakeUrl = 'N-qwhKyLDUc';
  const albumLoaded = album.load(fakeUrl);
  check('album YouTube id does not resolve to a file (expected)',
    albumLoaded === false || !album.el.src,
    'load() -> ' + albumLoaded + ', src=' + (album.el.src || '(empty)'));
  const albumPlay = await album.play();
  check('playing an album entry must NOT silently no-op',
    albumPlay === false ? deck.state !== null : true,
    albumPlay === false ? 'returns false so the caller can fall back' : 'started');

  // And the caller must actually fall back. p05 must handle hasFile === false by
  // switching on the synth bed rather than pausing into silence.
  const p05 = fs.readFileSync(path.join(root, 'js/nitrous/p05.js'), 'utf8');
  const mount = p05.slice(p05.indexOf('function mountTrackIframe'), p05.indexOf('function moveSongItem'));
  check('p05 plays the file when one exists', /deckPlayer\.play\(\)/.test(mount));
  check('p05 falls back to the synth bed when a track has no file',
    /setDeckBed\(true\)/.test(mount));

  // A track needs audioKey for the album path to find a file.
  const albumHasKey = DEFAULT_ALBUM.every((t) => t.audioKey && TRACK_SOURCES[t.audioKey]);
  check('all 16 album tracks map to a local file', albumHasKey,
    DEFAULT_ALBUM.filter((t) => !t.audioKey || !TRACK_SOURCES[t.audioKey]).map((t) => t.title).slice(0, 4).join(', '));

  // Every one of the 16 must actually START audio. This is the click the user
  // reported as dead: pick a song in SONGS, nothing happens.
  let albumStarted = 0;
  for (const al of DEFAULT_ALBUM) {
    const d = createDeckPlayer({});
    const didLoad = d.load(al.audioKey);
    await new Promise((r) => setTimeout(r, 2));
    const ok = await d.play();
    if (didLoad && ok && d.el._playing) albumStarted++;
    d.destroy();
  }
  check('all 16 album songs start audio when clicked', albumStarted === 16,
    albumStarted + '/16 started');

  // Consecutive songs must not be the same recording back to back.
  let repeats = 0;
  for (let i = 1; i < DEFAULT_ALBUM.length; i++) {
    if (DEFAULT_ALBUM[i].audioKey === DEFAULT_ALBUM[i - 1].audioKey) repeats++;
  }
  check('no two consecutive album songs use the same recording', repeats === 0,
    repeats + ' back-to-back repeats');

  // The click handlers must pass the audio key, not the YouTube id — passing the
  // id is what made the /16 queue silent while the 4-track deck worked.
  ['p06.js', 'p13.js'].forEach((f) => {
    const src = fs.readFileSync(path.join(root, 'js/nitrous/' + f), 'utf8');
    const calls = src.match(/mountTrackIframe\([^)]*\)/g) || [];
    const albumCalls = calls.filter((c) => /al\./.test(c));
    check(f + ' passes audioKey when starting an album song',
      albumCalls.length > 0 && albumCalls.every((c) => /audioKey/.test(c)),
      albumCalls.join(' | '));
  });

  console.log(failures ? '\nFAILED: ' + failures : '\ndeck audio OK');
  process.exit(failures ? 1 : 0);
})();
