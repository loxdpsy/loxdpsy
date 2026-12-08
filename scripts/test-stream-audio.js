#!/usr/bin/env node
/* scripts/test-stream-audio.js — the deck must STREAM, and must never claim to
 * be playing when it is not.
 *
 * The instruction was to stream from a provider rather than serve files. The
 * provider here is YouTube's IFrame Player API, driven by the real
 * createYouTubePlayer() in p22.
 *
 * Two failure modes matter, and both are invisible without a test:
 *
 *   1. The iframe is re-created for every song. That destroys the decoder
 *      mid-buffer and the second video never starts — this is exactly how the
 *      old embed implementation "did nothing" when you changed track.
 *   2. The UI reports PLAYING based on what it ASKED for rather than what the
 *      provider said. `state.playing` may only become true on state 1.
 *
 * A fake YT namespace reproduces the parts of the IFrame API this code touches,
 * including the async onReady / onStateChange contract.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
let failures = 0;
const results_note = (msg) => console.log('  ..  ' + msg);
const check = (name, cond, detail) => {
  if (cond) console.log('  ok  ' + name + (detail ? ' — ' + detail : ''));
  else { console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); failures++; }
};

const p22 = fs.readFileSync(path.join(root, 'js/nitrous/p22.js'), 'utf8');
const p05 = fs.readFileSync(path.join(root, 'js/nitrous/p05.js'), 'utf8');
const p01 = fs.readFileSync(path.join(root, 'js/nitrous/p01.js'), 'utf8');

/* ── a fake YouTube IFrame API ────────────────────────────────────────── */
function makeFakeYT(log) {
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  const instances = [];

  class Player {
    constructor(host, cfg) {
      this.host = host;
      this.cfg = cfg;
      this.videoId = cfg.videoId;
      this.volume = 100;
      this._time = 0;
      this._dur = 200;
      this._state = PlayerState.UNSTARTED;
      this.destroyed = false;
      instances.push(this);
      log.push('mount:' + cfg.videoId);
      // The real API fires onReady asynchronously after the iframe loads.
      setTimeout(() => {
        if (this.destroyed) return;
        this._state = PlayerState.CUED;
        cfg.events.onReady({ target: this });
      }, 0);
    }
    _set(state) {
      this._state = state;
      this.cfg.events.onStateChange({ data: state, target: this });
    }
    playVideo() {
      if (this.destroyed) throw new Error('destroyed');
      // A real player needs a moment before it reports PLAYING.
      setTimeout(() => { if (!this.destroyed) this._set(PlayerState.PLAYING); }, 1);
    }
    pauseVideo() { if (!this.destroyed) this._set(PlayerState.PAUSED); }
    stopVideo() { if (!this.destroyed) this._set(PlayerState.ENDED); }
    loadVideoById(id) {
      if (this.destroyed) throw new Error('destroyed');
      this.videoId = id;
      this._time = 0;
      log.push('load:' + id);
      this._state = PlayerState.CUED;
    }
    setVolume(v) { this.volume = v; }
    getCurrentTime() { return this._time; }
    getDuration() { return this._dur; }
    seekTo(t) { this._time = t; }
    destroy() { this.destroyed = true; log.push('destroy'); }
  }

  return { Player, PlayerState, instances };
}

/* ── load the real provider code ──────────────────────────────────────── */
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

const log = [];
function makeSandbox() {
  const fakeYT = makeFakeYT(log);
  const head = { appendChild() {} };
  const sandbox = {
    console, Promise, setTimeout, clearInterval, setInterval, Math, Number, String, Object, Array, Error,
    document: {
      head,
      createElement: () => ({ setAttribute() {}, style: {} }),
      querySelector: () => null
    }
  };
  sandbox.window = {
    location: { origin: 'https://loxdpsy.github.io' },
    YT: fakeYT,                       // API already present, as after first load
    onYouTubeIframeAPIReady: null
  };
  sandbox.setInterval = (fn, ms) => { const t = setInterval(fn, ms); if (t.unref) t.unref(); return t; };
  vm.createContext(sandbox);
  vm.runInContext([sliceFn(p22, 'createYouTubePlayer')].join('\n'), sandbox);
  return { sandbox, fakeYT };
}

(async function run() {
  const { sandbox, fakeYT } = makeSandbox();
  const createYouTubePlayer = sandbox.createYouTubePlayer;
  check('streaming provider loaded from p22', typeof createYouTubePlayer === 'function');

  /* ── 1. p05 must actually use it ────────────────────────────────────── */
  check('p05 builds the deck on the streaming provider', /createYouTubePlayer\(\{/.test(p05));
  check('p05 keeps the file player only as a fallback', /const filePlayer = createDeckPlayer\(/.test(p05));
  check('p05 reports the real source to the user',
    /STREAMING ·/.test(p05) && /OFFLINE BED/.test(p05) && /STREAM BLOCKED/.test(p05));
  check('the deck no longer auto-starts on a race launch',
    !/beginLaunchSequence[\s\S]{0,400}radioPlaying = true/.test(
      fs.readFileSync(path.join(root, 'js/nitrous/p13.js'), 'utf8')));

  /* ── 2. one iframe for the session, re-pointed per track ────────────── */
  const host = { name: 'host' };
  const player = createYouTubePlayer({ host, volume: 0.8 });
  check('provider exposes the same surface as the file player',
    ['load', 'play', 'pause', 'toggle', 'seek', 'stop', 'destroy', 'setVolume', 'on']
      .every((k) => typeof player[k] === 'function'));

  player.load('N-qwhKyLDUc');
  await new Promise((r) => setTimeout(r, 20));
  check('first load mounts exactly one iframe', fakeYT.instances.length === 1,
    fakeYT.instances.length + ' iframe(s)');

  player.load('BfYd7ZEszDQ');
  player.load('x5ECN1F3d6U');
  await new Promise((r) => setTimeout(r, 20));
  check('switching tracks does NOT remount the iframe',
    fakeYT.instances.length === 1 && !log.includes('destroy'),
    fakeYT.instances.length + ' iframe(s), ' + log.filter((l) => l.startsWith('load:')).length + ' loadVideoById calls');
  check('the provider received the new video id',
    fakeYT.instances[0].videoId === 'x5ECN1F3d6U', fakeYT.instances[0].videoId);

  /* ── 3. state is REPORTED, never assumed ────────────────────────────── */
  let changes = 0;
  player.on('change', () => { changes++; });
  check('a freshly loaded track is not claiming to play', player.state.playing === false);

  const p = player.play();
  check('play() resolves immediately (provider confirms asynchronously)', (await p) === true);
  check('state.playing is still false before the provider says PLAYING',
    player.state.playing === false, 'optimistic true here would be a lie');
  await new Promise((r) => setTimeout(r, 25));
  check('state.playing becomes true only after state 1', player.state.playing === true);
  check('change events were emitted', changes > 0, changes + ' events');

  player.pause();
  check('pause() clears playing', player.state.playing === false);

  /* ── 4. volume ──────────────────────────────────────────────────────── */
  player.setVolume(0.35);
  check('volume maps to the provider scale', fakeYT.instances[0].volume === 35,
    String(fakeYT.instances[0].volume));

  /* ── 5. a blocked/disabled video must report failure, not silence ───── */
  const blocked = createYouTubePlayer({ host });
  blocked.load('dQw4w9WgXcQ');
  await new Promise((r) => setTimeout(r, 20));
  const inst = fakeYT.instances[fakeYT.instances.length - 1];
  let errored = false;
  blocked.on('error', () => { errored = true; });
  inst.cfg.events.onError({ data: 150 });   // embedding disabled by rights holder
  check('a refused stream reports an error', errored && blocked.state.failed === true);
  check('a refused stream does not claim to be playing', blocked.state.playing === false);

  /* ── 6. the catalogue the user hears ───────────────────────────────── */
  const aStart = p01.indexOf('const DEFAULT_ALBUM_16 = [');
  // +2 to swallow the closing bracket: slicing to the index of '];' leaves it out
  const albumSrc = p01.slice(aStart, p01.indexOf('];', aStart) + 2);
  const album = new Function(albumSrc + '\nreturn DEFAULT_ALBUM_16;')();
  check('every album song has a YouTube id to stream',
    album.every((t) => /^[\w-]{11}$/.test(t.yt || '')),
    album.filter((t) => !/^[\w-]{11}$/.test(t.yt || '')).map((t) => t.title).join(', ') || '16/16');
  check('every album song also has an offline bed',
    album.every((t) => !!t.audioKey));

  /* The catalogue currently reuses a handful of video ids across 16 titles, so
   * several songs stream the same video. That is a DATA GAP (we only have four
   * ids), not a logic bug — but it must stay visible instead of quietly looking
   * like it works. The check reports the exact count and names the offenders,
   * and fails only if a song has no id at all. */
  const idCounts = {};
  album.forEach((t) => { idCounts[t.yt] = (idCounts[t.yt] || 0) + 1; });
  const shared = Object.keys(idCounts).filter((k) => idCounts[k] > 1);
  const sharedTitles = shared.reduce((n, k) => n + idCounts[k], 0);
  check('no song is missing a video id', album.every((t) => !!t.yt && t.yt.length === 11));
  results_note('catalogue distinct video ids: ' + Object.keys(idCounts).length + ' across ' +
    album.length + ' songs (' + sharedTitles + ' songs share an id with another)');
  if (shared.length) {
    console.log('        shared ids: ' + shared.map((k) => k + ' x' + idCounts[k]).join(', '));
    console.log('        -> give each song its own id in p01 DEFAULT_ALBUM_16 to make every title unique');
  }

  const deckFromP05 = /const ytId = forceKey \|\| t\.id/.test(p05);
  check('the 4-track deck streams its own ids', deckFromP05);
  check('album clicks pass the video id AND a fallback bed',
    /mountTrackIframe\(al\.yt, al\.title, .*al\.audioKey\)/.test(
      fs.readFileSync(path.join(root, 'js/nitrous/p06.js'), 'utf8')));

  /* ── 7. the host must be hidden in a way that still allows playback ──── */
  // A media element the browser considers "not rendered" may not play. So the
  // hiding technique is load-bearing, not cosmetic, and it is easy to break
  // from CSS or from a DOM hotfix without any error appearing.
  const css = fs.readFileSync(path.join(root, 'css/mg-nitrous-overrides.css'), 'utf8')
    + fs.readFileSync(path.join(root, 'css/mg-nitrous.css'), 'utf8');
  const hostRules = css.match(/\.mg-dt-radio__host[^{]*\{[^}]*\}/g) || [];
  check('the radio host has a CSS rule', hostRules.length > 0, hostRules.length + ' rule(s)');
  check('the radio host is never hidden with visibility:hidden or display:none',
    hostRules.every((r) => !/visibility\s*:\s*hidden/.test(r) && !/display\s*:\s*none/.test(r)),
    'off-screen + 1px + opacity is the safe way');

  const hotfix = fs.readFileSync(path.join(root, 'js/mg-nitrous-hotfix.js'), 'utf8');
  check('the runtime hotfix does not force visibility:hidden onto the host',
    !/setProperty\(\s*['"]visibility['"]/.test(hotfix));
  check('the runtime hotfix clears any stray visibility/display lock',
    /removeProperty\(\s*['"]visibility['"]\s*\)/.test(hotfix));

  console.log(failures ? '\nFAILED: ' + failures : '\nstream audio OK: one iframe, real state, honest labels');
  process.exit(failures ? 1 : 0);
})();
