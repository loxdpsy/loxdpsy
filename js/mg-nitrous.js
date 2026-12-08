/* GENERATED FILE — do not edit by hand.
 * Source of truth: js/nitrous/p01..p26.js
 * Rebuild with: node scripts/build-nitrous-bundle.js
 * This bundle is only the offline fallback for js/mg-nitrous-entry.js.
 */
/* ============================================================================
   js/mg-nitrous.js — #dontoliver NITROUS 3D Porsche Garage & Race (PR #58)
   EXACTLY ONE CAR matching dontoliver.com/pages/garage:
     - White Porsche (2015 Le Mans 919 Hybrid tribute livery,
       vendored Draco+WebP porsche-911.glb w/ CC-BY-SA-4.0 credit + sculpted fallback)
   Performance Rewrite (~360 draw calls -> ~24 draw calls for locked 60 FPS):
     - Single dynamic curved wet-asphalt BufferGeometry road ribbon
     - Two single dynamic concrete barrier ribbons (left & right)
     - THREE.InstancedMesh for poles, LED lamps, dashed center stripes & skyline
     - Zero per-frame THREE.Color / Matrix4 allocations
     - Dirty-checked camera.updateProjectionMatrix() + adaptive DPR (<= 1.25)
     - Guaranteed crisp 2D perspective fallback if WebGL is unavailable
   Audio, Songs & Visual Effects for #dontoliver:
     - Procedural Web Audio flat-six synthesizer & NitrousSFX cues
     - Integrated opt-in NITROUS Track Deck (DT_VIDEOS YouTube nocookie audio)
     - Kinetic "NITROUS" slam wordmark + pressurized smoke plume spray on N2O!
   Zero AI images, zero emojis, zero Ferrari.
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const SHOP_COVER = 'https://cdn.shopify.com/s/files/1/0658/5309/6100/files/NITROUSDIGITALALBUM.png?v=1796344643&width=900';
  const SHOP_SHARE = 'https://dontoliver.com/cdn/shop/files/nitrous_share_image.jpg?v=1794953949&width=1200';
  // ── HERO CAR MODEL ──────────────────────────────────────────────────────
  // This is the ONLY place the car file is named. To use a different car:
  //   1. drop the .glb into assets/models/
  //   2. point this constant at it (or set window.__NITROUS_CAR_GLB first)
  //
  // The loader copes with either wheel layout (per-corner nodes, or
  // axle-spanning meshes) and reads nose direction from the geometry, so a
  // well-made racing model drops in without code changes.
  //
  // Current asset: "(FREE) Porsche 911 Carrera 4S" by Karol Miklas,
  // CC-BY-SA-4.0 — see assets/models/LICENSE-porsche-911.txt. It is a road
  // Carrera 4S, i.e. a road car, NOT a race-spec 911 GT3/RSR.
  // Default is the 919, because that is the car on the NITROUS artwork: the
  // No. 19 Porsche 919 Hybrid. The 911 Carrera 4S stays in the repo as a
  // fallback / alternate and still works — set window.__NITROUS_CAR_GLB to it.
  //
  // The 919 is a single baked mesh with no wheel nodes, so the loader splits
  // its four wheel shells out into pivots at load time (see
  // splitBakedWheels); the 911 uses per-axle pivots instead.
  const PORSCHE_GLB_REL =
    (typeof window !== 'undefined' && window.__NITROUS_CAR_GLB) ||
    'assets/models/porsche_919_hybrid_evo.glb';
  const COIN_DATAURL = (typeof window !== 'undefined' && window.__NITROUS_COIN_DATAURL) || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAF9ElEQVR42u2dL3bbQBDGtftSYpIb6CRGBUI9QYiLiwt8hILiYJv4BEUCQT6Jb1BckII8vfq5sqXd+T87w/IiJV59v/lmdmWtui4iIiIiIiKixUjeB/jysnuHnH86HV1foyfvYg/DAP2z756hSJ4ERxB7VYzj6AaIZFl0LsFLgLAGQwrR24YhWRBeu+hLMGgGIYXwbYOQQvi2QUgtCN/3fdV5l8vFPQhJg/iYwteKLQHFOI7iECTrWU8tODUQ0m6QLGa9tOgUMEi5QbIkvlbhsUCQgCBxCl9r+VaExwCBuyQkzVlvVXgsEDggSBrF9yI8FAQOCHKIzxelYxuGAfx9BjEHKBXfs/BQN6B0ghzi63cDSifIIX7bECQp8VsWHlISsMtBDvFtuQG2E+QQv20IssYBBgR8kbiyX1r88/lcdPx2u1XfE2D0A8mr+KWCawSCA4LkSXxs0TXAQA2BiyeDuIS//X/SZUKsB9CS/dzCSzkCpQski+JrEZ4TBCoISKaBLYpP/dmormmykv2ahedyAwoXyBZItSY+1WemuLYZM/tDfHkISpeJc2sXMMZQAYBE9nsQn2osmC6QI2vaHlPWlv0exacYG5YL5MiStseYqUmMoAuMa5+02D9XZgz98eHvx8uO5XNgLRQtLQ4tLQw9ach+avGvRf/649PDYw/7IwsM5/MZBYK+70FPJbvaKLJW9Ou4PpYLBslI0vZPkf1DfywSfU0c9n9IIMBwAUgZqG4CtTZ/FOJPzrDUP1hsBkWngZjZP/RHMvFvIcAEQXpa6KIHoBZ+rkc47I8u+oJcW/+9LYh4ccLZBHmwKljlAJrqf032//o5f/yX73+KnECTC9ROB02XgBLx74l+75g1MGiDwEwTiGF52OLXnoM1O5AqiblzHjXiY5xr1gE4GkBN4n/+9rsJCO41gsUOoKEBXGP/JeJDIdCySFSjDXsJ4Kh1NZmvwQkk+gD3PUCJ7S9B0EQP4GnqVyNyLQSa7xU05QCPrHqtuPeO8zgraKYElGZ2K+Ugh/htQ5BD/LYhcA/A2+uz6PkBQEQAwBlzd/Fqs/j2vJLbxQEAUYyXXXfY6xOC6kujAYBQL+C99osBwLG1GoVVc9i/xLZzxQBQvU4VuwxAeoHS2q/F/mu0+Q+A0+mYpleXeWwINWY+S9LceTjEfQ9wK+CSC1z/3mPXrwIAjFpXMhuoEXLtOVj2L7XtrOlvBX9AsO728LWgb6/Ps0u8m82mCBarUz+wA2hoBCHrAhjWrk38Wk1mAeBoBKV32t5sNg9/9jQ1fvR0sItnA6dS0HUd+TOCk9t42S9AdBaASf542RWXgynr12b/ZPuY4ks7YTUAmvoAaE9gveGDaAHaJErzHkG1W8TM2T2V5XNsFEW6SZT2vuCfkCWbRNGKri2eoORhuMB2uyV9KOIeDEvHWuh/oKV48cUCXGWAqhRoDMzGD2L/KLMArc1gC4Fx7bPXzGgh+1mmgWtWBTFdwDMEXNa/1v7VOYBnCLSOaRUA3C7gDQLssWBlv1oH8ASB9jGsBkDCBaxDIPHuQPH3BgYEcuLXBMm7g1t9dSw1rNjZT9YDUC4OaXYD6ZdHszjAWhegdgJNbtDU6+O1QSAJAocbUYrfdU5uB09CcIHgaY0iQU7W5ALUriAhOnX2gwHQDgEECOks5xAfBQBLEFgJLvHJpoES08OWxMcMFABKHiQJCODXBiv7UR0gILAnPloPUNMPRF9QngzY4pP0AKXPFbbsBtLikzWBAYEN8UlKAKQctFASSmGnFJ98GljzmLlnN9AmPrkDQJzAkxvUQM0hPhsAEwRd9/H2qlZAqBV+ck+Oz5i4LwrktXRWQKgtY1xZLwoAFALNIED6FwnxxQCAlgRNMECbVm7LVwMAlhtwA4E5S5HKelUAYLoBNhRUU1LprFcHABcI0qFJeJUAeAVBo/CqAfACgmbhTQBwC4IFGK6XvjULbwoA7TBYE900APdg4ATi9gaXNdHdALAEBAYUc3czLQvuGoC1UJSEJ7EjIiIiIiIiIqb4C0jyNqs35XjVAAAAAElFTkSuQmCC';

  // Track sources for the deck. These are original instrumental beds generated
  // for this site (no third-party audio is hosted), delivered as Ogg Vorbis so
  // they stream in a few hundred KB and loop without a gap.
  //
  // To point the deck at real masters, drop the files somewhere under
  // assets/audio/ and edit these paths — nothing else needs to change.
  const TRACK_SOURCES = {
    centerstage: 'assets/audio/nitrous/centerstage.ogg',
    party: 'assets/audio/nitrous/party.ogg',
    vis1: 'assets/audio/nitrous/vis1.ogg',
    vis2: 'assets/audio/nitrous/vis2.ogg'
  };
  if (typeof window !== 'undefined') window.__NITROUS_TRACK_SOURCES = TRACK_SOURCES;

  // PR #64: Official NITROUS-album-only YouTube track deck (excludes non-NITROUS E85/OCTANE!)
  /* The four deck tracks, each with the YouTube video it streams.
   *
   * `id` is what the deck hands to the provider — nothing else. To point a
   * track at the real song, paste its 11-character video id here (the part
   * after `v=` in the URL) and nothing else needs changing.
   *
   * These four are the only ids the repo actually knows. The 16-song album
   * queue below reuses them, which is why several titles play the same video;
   * that is a data gap, not a bug, and `scripts/test-stream-audio.js` reports
   * it rather than hiding it. Give each song its own id and the warning goes
   * away by itself.
   */
  const DEFAULT_TRACKS = [
    { key: 'centerstage', id: 'N-qwhKyLDUc', num: '01', title: 'CENTERSTAGE',         sub: 'NITROUS · OFFICIAL' },
    { key: 'party',       id: 'fPmllLdiZCQ', num: '10', title: 'PARTY WITH THE BOYS', sub: 'NITROUS · OFFICIAL' },
    { key: 'vis1',        id: 'BfYd7ZEszDQ', num: '02', title: 'VOGUE // VISUAL I',   sub: 'NITROUS · 2026' },
    { key: 'vis2',        id: 'x5ECN1F3d6U', num: '05', title: 'MSG // VISUAL II',    sub: 'NITROUS · 2026' }
  ];

  // Official 16-track NITROUS album highway disc pickups (Stuttgart -> Los Angeles · 100% NITROUS)
  /* Every one of the 16 album songs needs a LOCAL AUDIO FILE, because that is
   * the only thing the deck can actually play.
   *
   * The bug: these entries carried a YouTube id (`yt`) and nothing else, but the
   * deck stopped using YouTube iframes a while ago — p22 plays an <audio>
   * element from TRACK_SOURCES, keyed by track key. So clicking a song in the
   * SONGS list resolved to no file, load() returned false, and the deck paused
   * itself. Nothing started, exactly as reported. There is no YouTube fallback
   * left in the codebase, and adding one back would mean re-introducing a
   * blocked, unsigned, network-dependent iframe — so instead every song maps to
   * one of the four bundled beds.
   *
   * `audioKey` is the field the deck reads. Swap these values for your own files
   * (add them under assets/audio/nitrous/ and add a TRACK_SOURCES entry) and the
   * whole 16-track queue follows automatically — nothing else needs editing.
   * The beds rotate so consecutive songs are never the same recording. */
  const DEFAULT_ALBUM_16 = [
    { n: '01', title: 'CENTERSTAGE',         feat: 'feat. Roy Blair',                yt: 'N-qwhKyLDUc', audioKey: 'centerstage' },
    { n: '02', title: 'VOGUE',               feat: 'feat. Tame Impala & FKA twigs',  yt: 'BfYd7ZEszDQ', audioKey: 'vis1' },
    { n: '03', title: '$100,000,000',        feat: 'Solo · Self-Produced',           yt: 'N-qwhKyLDUc', audioKey: 'vis2' },
    { n: '04', title: 'NEW LIFE',            feat: 'feat. Ye',                       yt: 'x5ECN1F3d6U', audioKey: 'party' },
    { n: '05', title: 'MSG',                 feat: 'feat. SZA',                      yt: 'x5ECN1F3d6U', audioKey: 'vis1' },
    { n: '06', title: 'ARE YOU IN LOVE?',    feat: 'Solo · Self-Produced',           yt: 'BfYd7ZEszDQ', audioKey: 'centerstage' },
    { n: '07', title: 'DONCHELLA',           feat: 'Solo · Self-Produced',           yt: 'fPmllLdiZCQ', audioKey: 'party' },
    { n: '08', title: 'HEADACHE',            feat: 'Solo · Self-Produced',           yt: 'BfYd7ZEszDQ', audioKey: 'vis2' },
    { n: '09', title: 'CREME BRULEE',        feat: 'feat. NBA YoungBoy',             yt: 'x5ECN1F3d6U', audioKey: 'vis1' },
    { n: '10', title: 'PARTY WITH THE BOYS', feat: 'Lead Single · NITROUS',          yt: 'fPmllLdiZCQ', audioKey: 'party' },
    { n: '11', title: '2 MUCH $',            feat: 'feat. The-Dream',                yt: 'BfYd7ZEszDQ', audioKey: 'centerstage' },
    { n: '12', title: 'SURREAL',             feat: 'feat. Sailorr',                  yt: 'fPmllLdiZCQ', audioKey: 'vis2' },
    { n: '13', title: 'COMPANY PT. 4',       feat: 'feat. Usher',                    yt: 'N-qwhKyLDUc', audioKey: 'vis1' },
    { n: '14', title: "LET'S GET BACK",      feat: 'Official Music Video',           yt: 'x5ECN1F3d6U', audioKey: 'centerstage' },
    { n: '15', title: 'WAR HERO',            feat: 'Solo · Self-Produced',           yt: 'fPmllLdiZCQ', audioKey: 'party' },
    { n: '16', title: 'LEAVE THIS MOMENT',   feat: 'feat. Malcolm Todd',             yt: 'N-qwhKyLDUc', audioKey: 'vis2' }
  ];


  // ── ROUTE SHAPE ─────────────────────────────────────────────────────────
  // The NITROUS campaign car is the Porsche 919 Hybrid (LMP1 prototype), but
  // the 919 is a closed-cockpit prototype: it has no separate rear window or
  // engine-lid grille in the places a 911 does. If someone drops a 919 GLB in
  // and the scene still says "911 studio", the garage reads wrong. This flag
  // switches the copy; the geometry is the GLB either way.
  // Default follows the car that actually loads, so the garage never claims to
  // be a 911 studio while a 919 is on the turntable. Override with
  // window.__NITROUS_PROTOTYPE (true / false) when swapping models.
  const PROTOTYPE_CAR = (typeof window !== 'undefined' && window.__NITROUS_PROTOTYPE !== undefined)
    ? !!window.__NITROUS_PROTOTYPE
    : /919/i.test(String((typeof window !== 'undefined' && window.__NITROUS_CAR_GLB) ||
                        'assets/models/porsche_919_hybrid_evo.glb'));
  const HERO_CAR_NAME = PROTOTYPE_CAR ? 'PORSCHE 919 HYBRID' : 'PORSCHE 911';
  const HERO_CAR_SUB = PROTOTYPE_CAR
    ? 'LE MANS LMP1 · NITROUS CAMPAIGN CAR'
    : 'WHITE ENDURANCE LIVERY · DON TOLIVER GARAGE';

  // Single garage hero car matching dontoliver.com/pages/garage
  const HERO_CAR = {
    id: 'no19',
    num: '19',
    name: HERO_CAR_NAME,
    sub: HERO_CAR_SUB,
    spec: '362 KM/H · 900 HP · 2.4S 0–100',
    topKmh: 362,
    accel: 108,
    grip: 1.12,
    hp: '900 HP',
    zeroTo100: '2.4s'
  };

  // Official Don Toliver garage reward milestones
  const REWARDS = [
    { id: 'okinawa', title: 'OKINAWA', sub: 'ft. Roy Blair · Finish any race', unlock: (ms) => ms > 0 },
    { id: 'orchid',  title: 'ORCHID',  sub: 'with Tame Impala · Under 01:02',  unlock: (ms) => ms > 0 && ms <= 62000 }
  ];

  const STORE_USER = 'loxdpsy_dt_garage_user';
  const STORE_LB = 'loxdpsy_dt_garage_lb';
  const STORE_BEST = 'loxdpsy_dt_garage_best_ms';
  const STORE_UNLOCKS = 'loxdpsy_dt_garage_unlocks';
  const STORE_TRACK_ORDER = 'loxdpsy_dt_track_order_v1';
  const STORE_ALBUM_ORDER = 'loxdpsy_dt_album_order_v1';
  const STORE_RADIO_POS = 'loxdpsy_dt_radio_pos_v1';
  const STORE_BRIEF_SKIP = 'loxdpsy_dt_brief_skip_v1';

  function loadOrderedList(key, defaults, idProp) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (Array.isArray(saved) && saved.length) {
        const byId = new Map(defaults.map((x) => [x[idProp], x]));
        const out = [];
        saved.forEach((id) => {
          if (byId.has(id)) { out.push({ ...byId.get(id) }); byId.delete(id); }
        });
        byId.forEach((v) => out.push({ ...v }));
        return out;
      }
    } catch {}
    return defaults.map((x) => ({ ...x }));
  }
  function saveOrderedList(key, list, idProp) {
    try { localStorage.setItem(key, JSON.stringify(list.map((x) => x[idProp]))); } catch {}
  }
  function kmhToMph(kmh) { return Math.round(kmh * 0.621371); }
  function pad2(n) { return String(Math.max(0, Math.floor(n))).padStart(2, '0'); }

  const SEED_LB = [
    { name: 'DON_TOLIVER', timeMs: 52840, car: HERO_CAR.name },
    { name: 'CACTUS_19',   timeMs: 56210, car: HERO_CAR.name },
    { name: 'STUTTGART',   timeMs: 59480, car: HERO_CAR.name },
    { name: 'MOONCOURT',   timeMs: 63920, car: HERO_CAR.name },
    { name: 'OKINAWA_RUN', timeMs: 68140, car: HERO_CAR.name }
  ];

  // Sanitize any historical cached localStorage car labels
  function cleanCarLabel(label) {
    const s = String(label || '');
    if (!s || /rosso|f-?919|gt3|taycan|911/i.test(s)) return HERO_CAR.name;
    return s;
  }

  function loadLb() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_LB) || 'null');
      if (Array.isArray(raw) && raw.length) {
        return raw.map((r) => ({ ...r, car: cleanCarLabel(r.car) }));
      }
    } catch {}
    return SEED_LB.slice();
  }
  function saveLb(name, timeMs) {
    const clean = (name || 'DRIVER').toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14) || 'DRIVER';
    const list = loadLb();
    list.push({ name: clean, timeMs: Math.round(timeMs), car: HERO_CAR.name, you: true });
    list.sort((a, b) => a.timeMs - b.timeMs);
    const top = list.slice(0, 10);
    try { localStorage.setItem(STORE_LB, JSON.stringify(top)); } catch {}
    const prevBest = Number(localStorage.getItem(STORE_BEST) || 0);
    if (!prevBest || timeMs < prevBest) {
      try { localStorage.setItem(STORE_BEST, String(Math.round(timeMs))); } catch {}
    }
    return top;
  }
  function loadUnlocks() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_UNLOCKS) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }
  function saveUnlocks(list) {
    try { localStorage.setItem(STORE_UNLOCKS, JSON.stringify(Array.from(new Set(list)))); } catch {}
  }

  // Format race time as MM:SS.CC
  function fmtMs(ms) {
    const safe = Math.max(0, Math.round(Number(ms) || 0));
    const m = Math.floor(safe / 60000);
    const s = Math.floor((safe % 60000) / 1000);
    const cs = Math.floor((safe % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  // Play official dontoliver.com shop audio via global NitrousSFX
  function dtSfx(fn, ...args) {
    if (!hub.isSfxOn()) return;
    if (fn === 'playVoice') fn = 'tag';
    if (fn === 'whoosh') fn = 'open';
    if (window.NitrousSFX && typeof window.NitrousSFX[fn] === 'function') {
      try { window.NitrousSFX[fn](...args); } catch {}
    }
  }

  // Soft procedural flat-six engine bed (Web Audio).
  // Rules: low volume, filtered, and dead silent whenever the player is not
  // actually racing (garage, briefing, pause, crash, results) or SFX is off.
  // Countdown / race-start tones. Synthesised locally (no licensed audio):
  // three flat beeps, then a rising two-tone "go". Routed through the same
  // Web Audio context as the engine bed so it obeys the SFX toggle.
  function createStartTones() {
    let ctx = null;
    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch { ctx = null; }
      return ctx;
    }
    function beep(freq, durMs, gainPeak, type = 'square') {
      if (!hub.isSfxOn()) return;
      const ac = ensure();
      if (!ac) return;
      if (ac.state === 'suspended') { try { ac.resume(); } catch {} }
      const t0 = ac.currentTime + 0.005;
      const dur = Math.max(0.05, durMs / 1000);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 5200;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(filter).connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }
    return {
      // 3,2,1 — same pitch, one beat each.
      count() { beep(640, 150, 0.075, 'square'); },
      // GO — a fifth up, held longer, so the start is unmistakable.
      go() {
        beep(960, 420, 0.10, 'square');
        setTimeout(() => beep(1440, 300, 0.055, 'triangle'), 90);
      },
      // Impact: a hard low thud plus torn-metal grit, then silence. Nothing
      // musical — a crash should interrupt the run, not score it.
      crash() {
        if (!hub.isSfxOn()) return;
        const ac = ensure();
        if (!ac) return;
        if (ac.state === 'suspended') { try { ac.resume(); } catch {} }
        const t0 = ac.currentTime + 0.004;
        // Body thud: pitch-dropping sine.
        const thud = ac.createOscillator();
        const thudGain = ac.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(150, t0);
        thud.frequency.exponentialRampToValueAtTime(38, t0 + 0.42);
        thudGain.gain.setValueAtTime(0.0001, t0);
        thudGain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.008);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        thud.connect(thudGain).connect(ac.destination);
        thud.start(t0); thud.stop(t0 + 0.6);
        // Metal: short noise burst through a band-pass.
        const len = Math.floor(ac.sampleRate * 0.34);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 3.2);
          ch[i] = (Math.random() * 2 - 1) * env;
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2400;
        bp.Q.value = 0.9;
        const nGain = ac.createGain();
        nGain.gain.value = 0.16;
        src.connect(bp).connect(nGain).connect(ac.destination);
        src.start(t0);
      },
      // Tyre chirp + revs as the car leaves the line.
      launch() {
        beep(180, 170, 0.055, 'sawtooth');
        setTimeout(() => beep(240, 260, 0.045, 'sawtooth'), 120);
      }
    };
  }

  function createEngineSynth() {
    let ctx = null, osc1 = null, osc2 = null, sub = null, gain = null, filter = null, master = null, active = false;
    const SILENT = 0.0001;

    function start() {
      if (active || !hub.isSfxOn()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        osc1 = ctx.createOscillator();
        osc2 = ctx.createOscillator();
        sub = ctx.createOscillator();
        filter = ctx.createBiquadFilter();
        gain = ctx.createGain();
        filter.type = 'lowpass';
        filter.frequency.value = 180;
        filter.Q.value = 0.6;
        // Sub sine carries the body, triangle adds the harmonic "six" texture.
        osc1.type = 'sine';
        osc2.type = 'triangle';
        sub.type = 'sine';
        osc1.frequency.value = 46;
        osc2.frequency.value = 92;
        sub.frequency.value = 23;
        gain.gain.value = SILENT;
        osc1.connect(filter);
        osc2.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        // Soft-knee limiter so boost swells can never clip or spike.
        master = ctx.createDynamicsCompressor();
        master.threshold.value = -28;
        master.knee.value = 24;
        master.ratio.value = 8;
        master.attack.value = 0.02;
        master.release.value = 0.22;
        gain.connect(master);
        master.connect(ctx.destination);
        osc1.start();
        osc2.start();
        sub.start();
        active = true;
      } catch {}
    }

    function update(speedRatio, boosting, inRace) {
      if (!active || !ctx || !gain) return;
      const now = ctx.currentTime;
      if (!hub.isSfxOn() || !inRace) {
        // Immediate, click-free silence outside the race itself.
        gain.gain.setTargetAtTime(SILENT, now, 0.03);
        return;
      }
      const r = Math.max(0, Math.min(1, Number(speedRatio) || 0));
      const baseHz = 42 + r * 74 + (boosting ? 14 : 0);
      osc1.frequency.setTargetAtTime(baseHz, now, 0.1);
      osc2.frequency.setTargetAtTime(baseHz * 2.01, now, 0.1);
      sub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.12);
      filter.frequency.setTargetAtTime(150 + r * 260 + (boosting ? 110 : 0), now, 0.14);
      // Deliberately quiet: ~0.004 idle to ~0.013 flat out.
      const vol = 0.004 + r * 0.006 + (boosting ? 0.003 : 0);
      gain.gain.setTargetAtTime(vol, now, 0.1);
    }

    function stop() {
      if (!active) return;
      active = false;
      try {
        if (gain) gain.gain.setTargetAtTime(SILENT, ctx.currentTime, 0.02);
        [osc1, osc2, sub].forEach((o) => { try { o && o.stop(); } catch {} });
        try { ctx.close(); } catch {}
      } catch {}
      ctx = osc1 = osc2 = sub = gain = filter = master = null;
    }

    return { start, update, stop };
  }

  // Procedural low-poly 911 silhouette. This is ONLY a loading placeholder and
  // a no-WebGL-GLB safety net: it is a curved, tapered sports-car shape (no
  // boxes, no bolted-on wings) so nothing box-like can ever appear on screen.
  // The hero car is the vendored porsche-911.glb — this yields to it instantly.
  function buildFallbackPorsche(THREE, isRival = false) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyCol = isRival ? 0x1c212c : 0xf4f6fa;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.26, metalness: 0.62 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0f1218, roughness: 0.5, metalness: 0.45 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0f18, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.9,
      clearcoat: 1, clearcoatRoughness: 0.05
    });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff });

    // Side profile of a 911 (rear-engine coupe) as a lathe-free extruded shape:
    // long hood, upright screen, fastback roofline, short tail. Extruded on Z
    // then laid flat so the silhouette reads from every garage angle.
    const profile = new THREE.Shape();
    profile.moveTo(-2.10, 0.16);            // nose tip
    profile.lineTo(-1.86, 0.44);            // front bumper rise
    profile.lineTo(-1.20, 0.60);            // hood
    profile.lineTo(-0.52, 0.66);            // cowl
    profile.lineTo(-0.16, 1.06);            // windscreen base
    profile.lineTo(0.62, 1.16);             // roof peak
    profile.lineTo(1.34, 0.74);             // fastback
    profile.lineTo(1.92, 0.62);             // rear deck
    profile.lineTo(2.12, 0.34);             // tail
    profile.lineTo(2.06, 0.18);             // rear bumper
    profile.lineTo(-2.10, 0.16);
    const bodyGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 1.72, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.10, bevelSegments: 2, steps: 1, curveSegments: 6
    });
    bodyGeo.translate(0, 0, -0.86);
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // Glasshouse: a smaller extruded greenhouse inset into the fastback.
    const glass = new THREE.Shape();
    glass.moveTo(-0.14, 0.98);
    glass.lineTo(0.10, 1.24);
    glass.lineTo(0.66, 1.26);
    glass.lineTo(1.24, 0.86);
    glass.lineTo(0.90, 0.80);
    glass.lineTo(-0.14, 0.98);
    const glassGeo = new THREE.ExtrudeGeometry(glass, {
      depth: 1.44, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, steps: 1, curveSegments: 4
    });
    glassGeo.translate(0, 0.02, -0.72);
    glassGeo.computeVertexNormals();
    const cabin = new THREE.Mesh(glassGeo, glassMat);
    cabin.castShadow = true;
    g.add(cabin);

    // Carbon rockers + underside shadow tray (aero without bolted boxes).
    const rocker = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 3.10, 3, 6), carbonMat);
    rocker.rotation.z = Math.PI / 2;
    rocker.position.set(0.88, 0.20, 0);
    g.add(rocker);
    const rocker2 = rocker.clone();
    rocker2.position.x = -0.88;
    g.add(rocker2);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 1.42, 3, 6), redMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(0, 0.52, 1.98);
    g.add(tail);

    [-0.62, 0.62].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), headMat);
      hl.scale.set(1.5, 0.5, 0.6);
      hl.position.set(hx, 0.46, -2.02);
      g.add(hl);
    });

    // Twin exhaust-only N2O flames (player only).
    let flames = null;
    if (!isRival) {
      flames = new THREE.Group();
      const flMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e6, transparent: true, opacity: 0.9 });
      [-0.36, 0.36].forEach((fx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 10), flMat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(fx, 0.34, 2.40);
        flames.add(cone);
      });
      flames.visible = false;
      g.add(flames);
    }

    // Wheels: shared geometry, treaded cylinders with dark rims.
    const wGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.30, 18);
    wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.32, 12);
    rGeo.rotateZ(Math.PI / 2);
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.85, metalness: 0.1 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x30363f, roughness: 0.25, metalness: 0.9 });
    [[-0.86, -1.34], [0.86, -1.34], [-0.86, 1.34], [0.86, 1.34]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.36, wz);
      const tyre = new THREE.Mesh(wGeo, tyreMat); tyre.castShadow = true;
      wg.add(tyre, new THREE.Mesh(rGeo, rimMat));
      g.add(wg);
      wheels.push(wg);
    });

    // Contact shadow disc (no dynamic shadow-map cost).
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 4.9),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    g.add(sh);

    return { group: g, wheels, flames };
  }

  // Upgrade player car with vendored Karol Miklas white Porsche GLB (CC-BY-SA-4.0)
  // ── NOSE DIRECTION ──────────────────────────────────────────────────────
  // Cars in this scene must face -Z (the race direction). Rather than hard-code
  // a half-turn per model, measure it: sample the upper silhouette and compare
  // the mean height of the front half against the back half. A car's cabin and
  // rear bodywork are taller than its nose, so the taller end is the back.
  // Returns true when the nose currently points +Z (i.e. needs a half-turn).
  /* ── GLB LOADER ───────────────────────────────────────────────────────────
   * Every uploaded .glb that the user cares about is Draco-compressed
   * (`gasstation`, `skyscrapers`, `porsche-911`), and glTF requires
   * KHR_draco_mesh_compression to be honoured. A bare GLTFLoader throws
   *
   *     THREE.GLTFLoader: No DRACOLoader instance provided.
   *
   * on the first Draco primitive, so those files never appeared at all —
   * the service station, the skyscrapers and the 911 were all silently dead.
   * Only the hero-car loader ever attached a decoder; everything else used a
   * bare loader.
   *
   * One factory now, used by every loader in the mode. If three.js was built
   * without a DRACOLoader we still return a loader: a Draco file will fail, but
   * an uncompressed one keeps working.
   */
  function makeGltfLoader(kit) {
    if (!kit || !kit.GLTFLoader) return null;
    const loader = new kit.GLTFLoader();
    if (kit.DRACOLoader) {
      try {
        const draco = new kit.DRACOLoader();
        // The decoder ships with the site, so nothing is fetched from a CDN.
        draco.setDecoderPath(new URL('assets/models/draco/', document.baseURI || window.location.href).href);
        if (draco.setDecoderConfig) draco.setDecoderConfig({ type: 'wasm' });
        loader.setDRACOLoader(draco);
        loader.userData = { draco: true, path: 'assets/models/draco/' };
      } catch (err) {
        console.warn('[nitrous] DRACOLoader unavailable, compressed GLBs will be skipped:', err && err.message);
      }
    }
    return loader;
  }

  if (typeof window !== 'undefined') window.__NITROUS_MAKE_LOADER = makeGltfLoader;

  /* Which way does the car face?
   *
   * Returns true when the nose is at +Z. The race runs toward -Z, so p11 turns
   * the holder by PI when this is true.
   *
   * The two vendored cars point OPPOSITE ways, and getting it wrong makes the
   * car drive backwards — the road appears to rush past the windscreen. There
   * are three independent measurements for each:
   *
   *   porsche_919_hybrid_evo.glb  NOSE AT -Z
   *     - rear wing: z +1.0..+2.6, y 0.4..1.08, spans the full 1.87 m width
   *     - tail-light materials (.119/.121/.122, orange + red) sit at
   *       z -2.27..-2.15, y 0.35..0.40 — at the -Z end, by the diffuser
   *     - the nose end is only 0.51..0.69 m tall; the +Z end is 1.08 m
   *
   *   porsche-911.glb             NOSE AT +Z
   *     - windscreen z +0.22..+0.88, rear window z -0.92..-1.58
   *     - door mirrors z +0.40..+0.91, which sit beside the A-pillar
   *     - the model is authored Z-up; GLTFLoader applies the -90 deg X
   *       correction, which also turns Z into Y, so read the AUTHORED axes
   *
   * Known files get the measured answer. Anything else falls back to the
   * silhouette: whichever half of the car is taller is the back, because a
   * car's rear bodywork and wing always stand higher than its nose. The
   * earlier version of this function looked for the cockpit centroid, which is
   * wrong for a prototype — the 919's cockpit sits AHEAD of centre, so it
   * concluded the nose was at +Z and flipped the car.
   */
  const NOSE_TABLE = {
    // url fragment -> true when nose is at +Z
    'porsche_919_hybrid_evo': false,
    'porsche-911': true
  };

  function noseFacesPositiveZ(THREE, model) {
    if (!THREE || !model) return false;

    const url = String(
      (typeof window !== 'undefined' && window.__NITROUS_CAR_GLB) ||
      (typeof PORSCHE_GLB_REL !== 'undefined' ? PORSCHE_GLB_REL : '') || ''
    );
    for (const key in NOSE_TABLE) {
      if (url.indexOf(key) >= 0) return NOSE_TABLE[key];
    }

    // Unknown model: the back of a car is always the taller end. Compare the
    // peak height of the outer bodywork at each end of the long axis — a nose
    // tapers down to ~0.5 m, the tail carries the wing at ~1.1 m.
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const lo = Math.min(box.min.z, box.min.x);
    const span = Math.max(size.z, size.x);
    if (!isFinite(span) || span <= 0) return false;
    const longIsZ = size.z >= size.x;
    const halfW = longIsZ ? size.x : size.z;
    const midW = (longIsZ ? box.min.x + box.max.x : box.min.z + box.max.z) / 2;
    const endY = [-Infinity, -Infinity];      // 0 = low end, 1 = high end
    const v = new THREE.Vector3();
    if (model.updateMatrixWorld) model.updateMatrixWorld(true);
    model.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes) return;
      const pos = o.geometry.attributes.position;
      if (!pos || !pos.count) return;
      const step = Math.max(1, Math.floor(pos.count / 8000));
      for (let i = 0; i < pos.count; i += step) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
        if (o.matrixWorld && v.applyMatrix4) v.applyMatrix4(o.matrixWorld);
        // ignore the centreline: aerials and wing pylons live there
        const lateral = longIsZ ? Math.abs(v.x - midW) : Math.abs(v.z - midW);
        if (halfW > 0 && lateral < halfW * 0.35) continue;
        const t = (longIsZ ? v.z : v.x) - lo;
        const end = t / span < 0.5 ? 0 : 1;
        if (v.y > endY[end]) endY[end] = v.y;
      }
    });
    if (!isFinite(endY[0]) || !isFinite(endY[1])) return false;
    // The low end is the nose. A taller -Z end means the tail is at -Z, so the
    // nose points +Z — and only then should p11 turn the car.
    return endY[1] < endY[0];
  }

  // ── BAKED WHEEL SPLITTER ────────────────────────────────────────────────
  // Some car models (the 919 upload is one) are a single mesh whose four wheels
  // are separate connected shells inside it. There is no node to re-parent, so
  // the wheels cannot turn by node rotation alone.
  //
  // This finds those shells, copies their triangles into per-corner meshes and
  // removes them from the source. Each corner then hangs off its own pivot and
  // spins normally. Cost: the wheel triangles are duplicated (attribute data
  // is copied, not shared), so on the 919 that is ~13k extra vertices on top of
  // 51k — acceptable, and paid once at load.
  //
  // Safety: if anything is ambiguous the function returns 0 and the model is
  // left exactly as it arrived. A misclassified shell would detach a body
  // panel, which is far worse than wheels that do not spin, so every test is
  // strict and four corners are required. `window.__NITROUS_BAKED_WHEELS =
  // false` disables it entirely.
  function splitBakedWheels(THREE, model) {
    if (!THREE || !model || !THREE.BufferGeometry) return 0;
    if (typeof window !== 'undefined' && window.__NITROUS_BAKED_WHEELS === false) return 0;

    const whole = new THREE.Box3().setFromObject(model);
    const car = whole.getSize(new THREE.Vector3());
    const carLen = Math.max(car.x, car.y, car.z);
    if (!carLen || !isFinite(carLen) || carLen <= 0) return 0;
    const midY = (whole.min.y + whole.max.y) / 2;

    const meshes = [];
    model.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) meshes.push(o); });

    // ── pass 1: find wheel-shaped shells across the whole model ──────────
    // Shells are collected globally rather than per mesh: on the 919 the tyres
    // live in one mesh and the rims in another, so a per-mesh "did I find four
    // corners?" test can never succeed.
    const shells = [];
    meshes.forEach((src) => {
      const g = src.geometry;
      if (src.children && src.children.length) return;
      const posAttr = g.attributes.position;
      const vCount = posAttr.count;
      if (vCount < 64) return;
      const index = g.index;
      const triCount = index ? index.count / 3 : vCount / 3;
      if (triCount < 8) return;
      const vi = (k) => (index ? index.getX(k) : k);

      const parent = new Int32Array(vCount);
      for (let i = 0; i < vCount; i++) parent[i] = i;
      const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
      const uni = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };

      const weld = new Map();
      for (let i = 0; i < vCount; i++) {
        const key = Math.round(posAttr.getX(i) * 4096) + '|'
                  + Math.round(posAttr.getY(i) * 4096) + '|'
                  + Math.round(posAttr.getZ(i) * 4096);
        const first = weld.get(key);
        if (first === undefined) weld.set(key, i); else uni(first, i);
      }
      for (let t = 0; t < triCount; t++) {
        const a = vi(t * 3), b = vi(t * 3 + 1), c = vi(t * 3 + 2);
        uni(a, b); uni(b, c);
      }

      const byShell = new Map();
      for (let t = 0; t < triCount; t++) {
        const root = find(vi(t * 3));
        let arr = byShell.get(root);
        if (!arr) { arr = []; byShell.set(root, arr); }
        arr.push(t);
      }
      if (byShell.size < 4) return;

      let classifiedHere = 0;
      byShell.forEach((tris) => {
        let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity, mnz = Infinity, mxz = -Infinity;
        let mnSusp = Infinity;
        for (let i = 0; i < tris.length; i++) {
          const t = tris[i];
          for (let k = 0; k < 3; k++) {
            const v = vi(t * 3 + k);
            const x = posAttr.getX(v), y = posAttr.getY(v), z = posAttr.getZ(v);
            if (x < mnx) mnx = x; if (x > mxx) mxx = x;
            if (y < mny) mny = y; if (y > mxy) mxy = y;
            if (z < mnz) mnz = z; if (z > mxz) mxz = z;
            if (x < mnSusp) mnSusp = x;
          }
        }
        const sx = mxx - mnx, sy = mxy - mny, sz = mxz - mnz;
        const dia = Math.max(sy, sz);
        if (!(dia > 1e-6)) return;
        const relDia = dia / carLen;
        const aspect = Math.min(sy, sz) / Math.max(sy, sz);   // round in side view
        const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = (mnz + mxz) / 2;
        // Wheel tests. `aspect` is the strong signal (a wheel is round when
        // seen from the side); width is deliberately loose because a racing
        // tyre is ~0.4 m wide against a 0.5 m diameter.
        if (relDia < 0.06 || relDia > 0.30) return;
        if (aspect < 0.62) return;
        if (sx > dia * 1.05) return;
        if (cy > midY) return;
        if (Math.abs(cx) < car.x * 0.18) return;
        if (Math.abs(cz) < carLen * 0.09) return;
        shells.push({
          src, tris, cx, cy, cz, dia,
          side: cx < 0 ? 'L' : 'R',
          fore: cz < 0 ? 'R' : 'F',
          shellCount: byShell.size
        });
        classifiedHere++;
      });
      // Remember whether this mesh consisted only of wheels, which makes it
      // safe to empty it (see the guard below).
      if (classifiedHere === byShell.size) {
        shells.forEach((sh) => { if (sh.src === src) sh.wholeMesh = true; });
      }
    });

    if (shells.length < 4) return 0;

    // ── pass 2: group into exactly four corners ──────────────────────────
    const corners = { LF: [], RF: [], LR: [], RR: [] };
    shells.forEach((sh) => { corners[sh.side + sh.fore].push(sh); });
    const keys = Object.keys(corners);
    if (keys.some((k) => corners[k].length === 0)) return 0;
    // 2x2 sanity: fore/aft positions must agree left vs right.
    const tol = carLen * 0.04;
    const zOf = (k) => corners[k].reduce((a, b) => a + b.cz, 0) / corners[k].length;
    if (Math.abs(zOf('LF') - zOf('RF')) > tol) return 0;
    if (Math.abs(zOf('LR') - zOf('RR')) > tol) return 0;

    // ── pass 3: move triangles ───────────────────────────────────────────
    // ORDER MATTERS. Triangle numbers refer to the source index buffer, so all
    // four corners must be extracted from the ORIGINAL index before any source
    // mesh is rewritten. Doing it corner-by-corner corrupts the later corners
    // (they read shifted triangles) and trips the bodywork guard.
    const built = [];                 // { key, cx, cy, cz, perSrc: Map(src->tri[]) }

    keys.forEach((key) => {
      const group = corners[key];
      const perSrc = new Map();
      group.forEach((sh) => {
        if (!perSrc.has(sh.src)) perSrc.set(sh.src, []);
        perSrc.get(sh.src).push(...sh.tris);
      });
      let cx = 0, cy = 0, cz = 0;
      group.forEach((sh) => { cx += sh.cx; cy += sh.cy; cz += sh.cz; });
      const gN = group.length || 1;
      cx /= gN; cy /= gN; cz /= gN;
      built.push({ key, cx, cy, cz, perSrc });
    });

    // ── safety net ───────────────────────────────────────────────────────
    // Individual meshes may legitimately be emptied: on the 919 one mesh is
    // nothing but the four tyres and another is nothing but the brake discs.
    // The meaningful invariant is global — wheels are a minority of a car — so
    // refuse the whole operation if it would move more than 40% of the model's
    // triangles. Combined with the "exactly four corners, mirror-symmetric"
    // checks above, a false positive is not reachable in practice.
    let totalTris = 0;
    meshes.forEach((m) => {
      const g = m.geometry;
      totalTris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    });
    let removedTris = 0;
    const removedBySrc = new Map();
    built.forEach((b) => {
      b.perSrc.forEach((tris, src) => {
        if (!removedBySrc.has(src)) removedBySrc.set(src, new Set());
        const set = removedBySrc.get(src);
        tris.forEach((t) => set.add(t));
      });
    });
    removedBySrc.forEach((set) => { removedTris += set.size; });
    if (!totalTris || removedTris > totalTris * 0.4) return 0;

    let total = 0;

    built.forEach((b) => {
      const pivot = new THREE.Group();
      pivot.name = 'wheelPivot_' + b.key;
      pivot.userData.spinAxis = new THREE.Vector3(1, 0, 0);
      pivot.userData.baked = true;
      pivot.position.set(b.cx, b.cy, b.cz);
      b.perSrc.forEach((tris, src) => {
        const mesh = extractTris(THREE, src, tris, b.key, b.cx, b.cy, b.cz);
        if (mesh) pivot.add(mesh);
      });
      if (pivot.children.length) {
        model.add(pivot);   // not a source mesh: the pivot carries the corner transform
        total++;
      }
    });

    // Now rewrite each source index exactly once.
    removedBySrc.forEach((set, src) => {
      const g = src.geometry;
      const index = g.index;
      const posCount = g.attributes.position.count;
      const vi = (k) => (index ? index.getX(k) : k);
      const triCount = index ? index.count / 3 : posCount / 3;
      const keep = [];
      for (let t = 0; t < triCount; t++) {
        if (set.has(t)) continue;
        keep.push(vi(t * 3), vi(t * 3 + 1), vi(t * 3 + 2));
      }
      const IdxK = (posCount > 65535) ? Uint32Array : Uint16Array;
      g.setIndex(new THREE.BufferAttribute(new IdxK(keep), 1));
      if (g.index) g.index.needsUpdate = true;
    });

    return total;
  }

  // Copy a set of triangles out of `src` into a new mesh hanging off a pivot
  // placed at the corner centre, then delete them from `src`. Attribute data is
  // copied element-by-element so any layout (uv, normal, tangent) survives.
  function extractTris(THREE, src, tris, key, cx, cy, cz) {
    const g = src.geometry;
    const posAttr = g.attributes.position;
    const index = g.index;
    if (!posAttr) return null;
    const vi = (k) => (index ? index.getX(k) : k);
    const triCount = index ? index.count / 3 : posAttr.count / 3;

    const map = new Map();
    const perAttr = {};
    Object.keys(g.attributes).forEach((name) => {
      perAttr[name] = { src: g.attributes[name], data: [], itemSize: g.attributes[name].itemSize };
    });
    const outIndex = [];
    tris.forEach((t) => {
      for (let k = 0; k < 3; k++) {
        const v = vi(t * 3 + k);
        let nv = map.get(v);
        if (nv === undefined) {
          nv = map.size;
          map.set(v, nv);
          Object.keys(perAttr).forEach((name) => {
            const a = perAttr[name];
            const it = a.itemSize;
            for (let c = 0; c < it; c++) {
              a.data.push(a.src.array ? a.src.array[v * it + c] : 0);
            }
          });
        }
        outIndex.push(nv);
      }
    });
    if (!map.size) return null;

    const geo = new THREE.BufferGeometry();
    Object.keys(perAttr).forEach((name) => {
      const a = perAttr[name];
      const Ctor = (a.src.array && a.src.array.constructor) ? a.src.array.constructor : Float32Array;
      geo.setAttribute(name, new THREE.BufferAttribute(new Ctor(a.data), a.itemSize));
    });
    const IdxT = map.size > 65535 ? Uint32Array : Uint16Array;
    geo.setIndex(new THREE.BufferAttribute(new IdxT(outIndex), 1));

    // Re-centre so the pivot is the axle, not the car origin.
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - cx, p.getY(i) - cy, p.getZ(i) - cz);
    p.needsUpdate = true;
    if (geo.computeVertexNormals) { /* normals are copied verbatim; recomputing would break seams */ }

    // Geometry is already centred on the corner, so the mesh sits at the
    // pivot's origin.
    const mesh = new THREE.Mesh(geo, src.material);
    mesh.name = 'wheelMesh_' + key;
    mesh.castShadow = true;
    mesh.receiveShadow = false;

    // The caller rebuilds the source index once, after every corner has been
    // extracted; touching it here would invalidate the other corners.
    return mesh;
  }

  function applyWhiteNo19Materials(THREE, model) {
    const wheels = [];
    // Clearcoat-style white: low roughness with a faint metalness gives the
    // paint a wet clearcoat read instead of the flat plastic a plain
    // MeshStandard at defaults produces under IBL.
    const whitePaint = new THREE.MeshPhysicalMaterial({
      color: 0xf4f6fa, roughness: 0.16, metalness: 0.32,
      clearcoat: 1.0, clearcoatRoughness: 0.08,
      envMapIntensity: 1.35
    });
    const darkRim = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.26, metalness: 0.88, envMapIntensity: 1.2 });
    const redCaliper = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.55 });
    const darkGlass = new THREE.MeshPhysicalMaterial({
      color: 0x0a101a, roughness: 0.05, metalness: 0.85,
      clearcoat: 1.0, clearcoatRoughness: 0.02,
      transparent: true, opacity: 0.88, envMapIntensity: 1.6
    });

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const n = String(obj.name || '');
      const mn = String((obj.material && obj.material.name) || '');
      if (/paint/i.test(mn)) {
        obj.material = whitePaint;
      } else if (/window|glass/i.test(mn) && !/light/i.test(mn)) {
        obj.material = darkGlass;
      } else if (/^Cylinder\.?\d+_3$/i.test(n)) {
        obj.material = redCaliper;
      } else if (/^Cylinder\.?\d+_0$/i.test(n)) {
        obj.material = darkRim;
      }
    });

    // ── WHEEL SPIN ───────────────────────────────────────────────────────
    // The old version collected nodes named `Cylinder.NNN`, which in this GLB
    // are the axle assemblies (one front, one rear), and then rotated them
    // about `rotation.x` — a fixed local axis that is not lateral for this
    // model. Net effect: the wheels never appeared to turn.
    //
    // Each axle holds four meshes that span the full width of the car (the
    // tyre, rim and hub geometry for both sides is modelled as one band), plus
    // a brake-caliper mesh that must NOT spin. So the correct unit here is the
    // axle, not the corner:
    //
    //   * one pivot per axle, re-parented at the axle's own centre,
    //   * only the rotating meshes move into it (calipers stay on the axle),
    //   * the pivot carries its lateral axis measured from the axle's world
    //     quaternion, so the spin is actually around the axle whatever yaw the
    //     model was authored with.
    //
    // Both sides then turn together, which is what wheels physically do.
    // Wheel resolution works for ANY car GLB, not just the one vendored here.
    // Three strategies, strongest first:
    //
    //   1. PER-CORNER nodes. Most well-made car models name their wheels
    //      ("wheel_FL", "FrontWheel_L", "rim.rr", "tyre_2"...). Each such node
    //      becomes its own pivot, which is what you want: four wheels turning
    //      individually in place.
    //   2. AXLE groups, which is what porsche-911.glb does: two meshes named
    //      Cylinder.NNN that span both sides of the car. One pivot each.
    //   3. Nothing found: fall back to the mesh list so callers never get an
    //      empty array.
    //
    // Caliper meshes are excluded — brakes do not rotate with the wheel.
    const wheelPivots = [];
    const CALIPER = /caliper|_3$/i;
    const WHEEL_WORD = /(^|[^a-z])(wheel|rim|tyre|tire)([^a-z]|$)/i;
    const AXLE_WORD = /axle|cylinder\.?\d+$/i;

    const makePivot = (host, meshList, label) => {
      if (!meshList.length) return null;
      let mnX = Infinity, mxX = -Infinity, mnY = Infinity, mxY = -Infinity, mnZ = Infinity, mxZ = -Infinity;
      meshList.forEach((k) => {
        if (!k.geometry.boundingBox) k.geometry.computeBoundingBox();
        const bb = k.geometry.boundingBox;
        mnX = Math.min(mnX, bb.min.x); mxX = Math.max(mxX, bb.max.x);
        mnY = Math.min(mnY, bb.min.y); mxY = Math.max(mxY, bb.max.y);
        mnZ = Math.min(mnZ, bb.min.z); mxZ = Math.max(mxZ, bb.max.z);
      });
      host.updateMatrixWorld(true);
      const wq = new THREE.Quaternion();
      host.getWorldQuaternion(wq);
      const lateral = new THREE.Vector3(1, 0, 0).applyQuaternion(wq.clone().invert()).normalize();
      const pivot = new THREE.Group();
      pivot.name = 'wheelPivot_' + label;
      pivot.position.set((mnX + mxX) / 2, (mnY + mxY) / 2, (mnZ + mxZ) / 2);
      pivot.userData.spinAxis = lateral;
      meshList.forEach((k) => {
        k.parent.remove(k);
        k.position.sub(pivot.position);
        pivot.add(k);
      });
      host.add(pivot);
      wheelPivots.push(pivot);
      return pivot;
    };

    // ── strategy 1: per-corner wheels ────────────────────────────────────
    const cornerHosts = [];
    model.traverse((o) => {
      if (o === model || !o.name || wheelPivots.length >= 4) return;
      const nm = String(o.name);
      if (!WHEEL_WORD.test(nm) || CALIPER.test(nm)) return;
      // A wheel node must actually contain (or be) geometry.
      const meshes = [];
      if (o.isMesh) meshes.push(o);
      o.traverse((c) => { if (c !== o && c.isMesh && !CALIPER.test(String(c.name || '')) && meshes.indexOf(c) < 0) meshes.push(c); });
      if (!meshes.length) return;
      // Skip a host that is an ancestor of one we already took.
      if (cornerHosts.some((h) => { let p = o; while (p) { if (p === h) return true; p = p.parent; } return false; })) return;
      const pivot = makePivot(o, meshes, nm);
      if (pivot) cornerHosts.push(o);
    });
    if (wheelPivots.length >= 2) return wheelPivots;

    // ── strategy 1b: wheels baked into one mesh ─────────────────────────
    // Some models (the 919 upload is one) are a single mesh whose four wheels
    // are separate connected shells inside it. There is no node to re-parent,
    // so the only way to turn them is to rewrite those triangles into corner
    // groups at load time, before the road is ever seen.
    //
    // THE BUG THIS FIXES: the return value used to be thrown away. The four
    // corner pivots splitBakedWheels() creates were then orphaned by the
    // `wheelPivots.length = 0` below and the function returned the empty
    // strategy-1 list — so applyWhiteNo19Materials handed the caller an array
    // of zero pivots and the four wheels, already correctly separated and
    // waiting to be spun, never moved an inch. The caller spins whatever it is
    // given, so it has to be given these.
    const splitCount = splitBakedWheels(THREE, model);
    if (splitCount > 0) {
      const baked = [];
      model.traverse((o) => {
        if (o.userData && o.userData.baked && o.userData.spinAxis) baked.push(o);
      });
      if (baked.length >= 4) {
        baked.sort((a, b) => String(a.name).localeCompare(String(b.name)));
        return baked;
      }
    }

    // ── strategy 2: axle-spanning meshes ─────────────────────────────────
    wheelPivots.length = 0;
    const axles = [];
    model.traverse((o) => {
      if (!o.isMesh || !o.parent) return;
      const pn = String(o.parent.name || '');
      if (AXLE_WORD.test(pn) && axles.indexOf(o.parent) < 0) axles.push(o.parent);
    });
    axles.forEach((axle) => {
      const spin = axle.children.filter((c) => c.isMesh && !CALIPER.test(String(c.name || '')));
      makePivot(axle, spin, axle.name || 'axle');
    });

    return wheelPivots.length ? wheelPivots : wheels;
  }

  // ── ROUTE ────────────────────────────────────────────────────────────────
  // Four stages. Every stage is a short list of authored landmarks measured in
  // metres from the start of that stage, so the world can be dressed without
  // guessing where the player is:
  //
  //   start  … the launch gantry for the stage
  //   tunnel … a bore you have to drive THROUGH (unavoidable, road-width)
  //   gate   … the city name over the road
  //   end    … hand-off to the next stage
  //
  // STAGE_LEN * 4 === TOTAL_DIST, so anything that already maps progress to
  // distance (HUD, sectors, minimap, rival pacing) keeps working unchanged.
  const TOTAL_DIST = 7200; // meters. 4 stages ~1.5x the old length so each city
                             // gets room for its own approach, bore and exit.
  const STAGE_LEN = TOTAL_DIST / 4;
  const ROUTE_STAGES = [
    {
      key: 'stuttgart', city: 'STUTTGART', tag: 'LAUNCH TUNNEL',
      // at/len in metres from the stage start. `coins` is how many track discs
      // hang inside the bore; the bore is also a checkpoint.
      tunnel: { at: 120, len: 420, style: 'stuttgart', coins: 4 },
      skyline: 'industrial', accent: '#d4d4d0'
    },
    {
      key: 'houston', city: 'HOUSTON', tag: 'SHIP CHANNEL BORE',
      tunnel: { at: 300, len: 460, style: 'houston', coins: 4 },
      skyline: 'refinery', accent: '#7c3aed'
    },
    {
      key: 'newyork', city: 'NEW YORK', tag: 'HUDSON TUNNEL',
      tunnel: { at: 260, len: 520, style: 'newyork', coins: 4 },
      skyline: 'midtown', accent: '#e8e8e6'
    },
    {
      key: 'losangeles', city: 'LOS ANGELES', tag: 'HARBOR FREEWAY',
      tunnel: { at: 340, len: 480, style: 'losangeles', coins: 4 },
      skyline: 'palm', accent: '#f59e0b'
    }
  ];
  // Absolute Z of a stage landmark (stage index 0..3).
  function stageZ(stageIdx, offset) {
    return stageIdx * STAGE_LEN + offset;
  }
  // Which stage the player is in, from absolute distance travelled.
  function stageAt(z) {
    return Math.max(0, Math.min(3, Math.floor(z / STAGE_LEN)));
  }

  function curveAt(z) {
    return (
      Math.sin(z * 0.0021) * 2.1 +
      Math.sin(z * 0.0053 + 1.3) * 1.15 +
      Math.cos(z * 0.0012 - 0.5) * 0.85
    );
  }

  hub.register('nitrous', {
    page: 'dontoliver',
    theme: 'nitrous',
    desktopOnly: false,
    title: 'NITROUS GARAGE',
    subtitle: 'PORSCHE 911 · ENGINEERED ON THE ROAD · 3D',
    backLabel: 'BACK TO ROOM',
    loadingLabel: 'OPENING THE GARAGE...',
    backdrop: [SHOP_SHARE, SHOP_COVER],
    modes: [
      { id: 'garage', label: 'Garage', icon: [SHOP_COVER] }
    ],
    mount(ctx) {
      const { viewport, threeKit } = ctx;
      const savedName = (() => {
        try {
          const g = localStorage.getItem(STORE_USER);
          if (g && g !== 'DRIVER') return g;
        } catch {}
        const u = hub.getUsername ? hub.getUsername() : '';
        return (u && u !== 'Traveler') ? u.toUpperCase().slice(0, 14) : 'DRIVER';
      })();

      const ROUTE_SECTORS = [
        // bgHex is the horizon tint the sky image is graded toward, so the
        // backdrop photo and the 3D haze agree per city.
        { lv: 1, name: 'STUTTGART',   at: 0.00, rivalMul: 0.78, fogHex: 0xd4d4d0, bgHex: 0xc9ccd2, label: 'STAGE 1 / 4 · STUTTGART LAUNCH TUNNEL' },
        { lv: 2, name: 'HOUSTON',     at: 0.25, rivalMul: 0.90, fogHex: 0x16141d, bgHex: 0x191325, label: 'STAGE 2 / 4 · HOUSTON NIGHT LOOP' },
        { lv: 3, name: 'NEW YORK',    at: 0.50, rivalMul: 1.02, fogHex: 0x101722, bgHex: 0x0b1420, label: 'STAGE 3 / 4 · NEW YORK TUNNEL RUN' },
        { lv: 4, name: 'LOS ANGELES', at: 0.75, rivalMul: 1.12, fogHex: 0x1d1720, bgHex: 0x241a1c, label: 'STAGE 4 / 4 · LOS ANGELES FINAL SPRINT' }
      ];
      let activeSectorIdx = 0;
      let garagePreset = 'garage';
      const GARAGE_PRESETS = {
        studio:     { ang: -0.72, pitch: 0.20, dist: 6.8 },
        garage:     { ang:  0.34, pitch: 0.22, dist: 7.4 },
        collection: { ang:  1.12, pitch: 0.28, dist: 7.6 }
      };
      let targetOrbit = null;

      // Mutable user-ordered track queues (filtered to NITROUS album only!)
      let TRACKS = loadOrderedList(STORE_TRACK_ORDER, DEFAULT_TRACKS, 'key').filter((t) => t.key !== 'e85');
      if (!TRACKS.length) TRACKS = DEFAULT_TRACKS.map((x) => ({ ...x }));
      let albumQueue = loadOrderedList(STORE_ALBUM_ORDER, DEFAULT_ALBUM_16, 'n');
      let queueTab = 'deck'; // 'deck' (4 NITROUS YT) | 'album' (16 NITROUS highway songs)
      let dragSrcIdx = -1;

      viewport.innerHTML = `
        <div class="mg-dt-boot" data-n="boot" aria-hidden="true">
          <div class="mg-dt-boot__mark">
            <svg viewBox="0 0 862 911" width="44" height="46"><polygon fill="#111111" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>
          </div>
          <div class="mg-dt-boot__lbl">OPENING THE GARAGE</div>
          <div class="mg-dt-boot__bar"><i></i></div>
        </div>
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-dt-carveil" data-n="car-veil" aria-live="polite">
          <div class="mg-dt-carveil__spin" aria-hidden="true"></div>
          <div class="mg-dt-carveil__lbl">PREPARING RACE CAR</div>
        </div>
        <!-- Boost slam overlay: intentionally empty. The big outlined
             "N₂O" that used to float over the middle of the screen during a
             boost is gone; the HUD already shows the charge. -->
        <div class="mg-dt-slam" data-n="slam" aria-hidden="true"></div>
        <div class="mg-layer-ui">
          <!-- Monochrome Motorsport Top HUD (matches reference pause/race layout) -->
          <div class="mg-dt-top" data-n="race-hud" hidden>
            <div class="mg-dt-top__left">
              <div class="mg-dt-stage-row">
                <strong class="mg-dt-stage-city" data-n="sector">STUTTGART</strong>
                <span class="mg-dt-stage-pill" data-n="lv">1 / 4</span>
                <span class="mg-dt-stage-div" aria-hidden="true"></span>
                <span class="mg-dt-tracks-pill"><small>TRACKS</small><b data-n="tracks-cnt">00 / 16</b></span>
              </div>
              <div class="mg-dt-song-card" data-n="song-card">
                <div class="mg-dt-song-card__row">
                  <span class="mg-dt-song-k">NEXT TRACK</span>
                  <strong class="mg-dt-song-v" data-n="next-song">${albumQueue[0].title}</strong>
                </div>
                <div class="mg-dt-song-card__sub">
                  <span>UP NEXT</span>
                  <b data-n="up-next-song">${albumQueue[1].title}</b>
                </div>
              </div>
              <div class="mg-dt-collected-toast" data-n="song-toast" aria-live="polite">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>
                <span>SONG COLLECTED</span>
                <b data-n="song-toast-name">CENTERSTAGE</b>
              </div>
            </div>
            <div class="mg-dt-top__right">
              <span class="mg-dt-top-meta"><small>POS</small><b data-n="pos">1 / 6</b></span>
              <span class="mg-dt-top-meta"><small>BEST</small><b data-n="best">--:--.--</b></span>
              <button class="mg-dt-hud-btn" data-n="cam-btn" type="button">CAM: CHASE [V]</button>
              <button class="mg-dt-hud-btn mg-dt-hud-btn--pause" data-n="pause-btn" type="button" aria-label="Pause Race">
                <svg width="10" height="11" viewBox="0 0 10 11" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="2.8" height="9"/><rect x="6.2" y="1" width="2.8" height="9"/></svg>
                <span>PAUSE</span>
              </button>
            </div>
          </div>

          <!-- Slim Monochrome Progress Track Bar -->
          <div class="mg-dt-prog" data-n="prog" hidden><i data-n="prog-fill"></i></div>
          <div class="mg-lv-banner" data-n="lv-banner" aria-live="polite"></div>

          <!-- 3-Light Motorsport Launch Gantry -->
          <div class="mg-dt-lights" data-n="lights" hidden>
            <div class="mg-dt-lights__bar">
              <i data-light="0"></i>
              <i data-light="1"></i>
              <i data-light="2"></i>
            </div>
            <div class="mg-dt-lights__lbl" data-n="lights-lbl">GET READY</div>
          </div>

          <!-- Legacy countdown anchor kept clean -->
          <div class="mg-dt-count" data-n="count" hidden></div>

          <!-- Bottom-Left Monochrome Telemetry: MPH + Elapsed Time + Live SVG RACE MAP -->
          <div class="mg-dt-tacho" data-n="tacho" hidden>
            <div class="mg-dt-tacho__top">
              <div class="mg-dt-tacho__spd"><strong data-n="kmh">0</strong><span>MPH</span></div>
              <div class="mg-dt-tacho__meta">
                <span class="mg-dt-tacho__time" data-n="timer">00:00.00</span>
                <span class="mg-dt-tacho__gear">GEAR <b data-n="gear">1</b> · <i data-n="kmh-sub">0 KM/H</i></span>
              </div>
            </div>
            <div class="mg-dt-minimap">
              <div class="mg-dt-minimap__head">
                <span>RACE MAP</span>
                <strong data-n="dist">100% LEFT</strong>
              </div>
              <svg class="mg-dt-minimap__svg" viewBox="0 0 220 44" fill="none" aria-hidden="true">
                <defs>
                  <clipPath id="mg-dt-map-clip"><rect data-n="map-clip" x="0" y="0" width="8" height="44"/></clipPath>
                </defs>
                <path class="mg-dt-map-base" d="M10 34 C 38 34, 46 12, 74 16 C 98 19, 108 32, 134 26 C 158 20, 168 10, 210 14"/>
                <path class="mg-dt-map-fill" clip-path="url(#mg-dt-map-clip)" d="M10 34 C 38 34, 46 12, 74 16 C 98 19, 108 32, 134 26 C 158 20, 168 10, 210 14"/>
                <circle class="mg-dt-map-node" cx="10" cy="34" r="2.6"/>
                <circle class="mg-dt-map-node" cx="68" cy="16" r="2.2"/>
                <circle class="mg-dt-map-node" cx="136" cy="25" r="2.2"/>
                <rect x="206.5" y="10.5" width="7" height="7" fill="#ffffff"/>
                <circle data-n="map-dot" class="mg-dt-map-dot" cx="10" cy="34" r="4.5"/>
              </svg>
              <div class="mg-dt-minimap__cities">
                <span>STUTTGART</span>
                <span>LOS ANGELES</span>
              </div>
            </div>
          </div>

          <!-- Bottom-Right Monochrome NITROUS Boost Button + Compact Touch Pedals -->
          <div class="mg-dt-pedals" data-n="pedals" hidden>
            <div class="mg-dt-steer-row">
              <button class="mg-dt-pedal" type="button" data-pad="left" aria-label="Steer Left">&larr;</button>
              <button class="mg-dt-pedal" type="button" data-pad="brake" aria-label="Brake">BRK</button>
              <button class="mg-dt-pedal" type="button" data-pad="right" aria-label="Steer Right">&rarr;</button>
            </div>
            <button class="mg-dt-boost-btn" type="button" data-pad="n2o" data-n="boost-btn" aria-label="Nitro boost">
              <span class="mg-dt-boost-btn__fill" data-n="n2o-fill"></span>
              <span class="mg-dt-boost-btn__inner">
                <strong class="mg-dt-boost-btn__glyph" aria-hidden="true">///</strong>
                <svg class="mg-dt-boost-wire" viewBox="0 0 180 44" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
                  <path d="M12 31 L24 22 L54 17 L78 8 L118 8 L142 16 L166 20 L170 29 L156 32 H144 M120 32 H62 M38 32 H16 Z"/>
                  <path d="M84 9 L128 10 L146 18 L82 18 Z" opacity=".7"/>
                  <path d="M150 15 L168 9 L174 11 L160 18" opacity=".85"/>
                  <circle cx="50" cy="31" r="9"/><circle cx="50" cy="31" r="4" opacity=".6"/>
                  <circle cx="132" cy="31" r="9"/><circle cx="132" cy="31" r="4" opacity=".6"/>
                </svg>
                <small data-n="n2o-txt">CHARGE · 100%</small>
              </span>
              <span class="mg-dt-boost-btn__key">SHIFT / N</span>
            </button>
          </div>

          <!-- Draggable Don Toliver Official Track Deck + Expandable MOVE SONGS Reorder Drawer -->
          <div class="mg-dt-radio" data-n="radio">
            <div class="mg-dt-radio__bar">
              <span class="mg-dt-radio__drag" data-r="drag" title="Drag to move radio anywhere on screen" aria-label="Move radio position">
                <svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></svg>
              </span>
              <span class="mg-dt-radio__eq" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="mg-dt-radio__meta">
                <small data-n="r-sub">NITROUS RADIO</small>
                <strong data-n="r-title">${TRACKS[0].title}</strong>
              </span>
              <button type="button" data-r="prev" aria-label="Previous track">&lt;</button>
              <button type="button" data-r="play">PLAY</button>
              <button type="button" data-r="next" aria-label="Next track">&gt;</button>
              <button type="button" data-r="queue" title="Open Move Songs &amp; Track Queue">SONGS</button>
            </div>
            <div class="mg-dt-queue" data-n="r-queue" hidden>
              <div class="mg-dt-queue__head">
                <div class="mg-dt-queue__tabs">
                  <button type="button" class="is-active" data-qtab="deck">NITROUS DECK (4)</button>
                  <button type="button" data-qtab="album">ROUTE ORDER (16)</button>
                </div>
                <div class="mg-dt-queue__tools">
                  <button type="button" data-qact="shuffle" title="Shuffle songs">SHUF</button>
                  <button type="button" data-qact="reset" title="Reset song order">RST</button>
                  <button type="button" data-qact="snap" title="Reset radio position">PIN</button>
                </div>
              </div>
              <div class="mg-dt-queue__tip">Drag rows or use UP / DN to move songs · Drag left dots to move player</div>
              <div class="mg-dt-queue__list" data-n="r-list"></div>
            </div>
            <div class="mg-dt-radio__scrub" aria-hidden="true"><span data-n="r-progress"></span></div>
            <div data-n="r-embed" class="mg-dt-radio__host" aria-hidden="true"></div>
          </div>

          <!-- Pre-Race Briefing Overlay -->
          <div class="mg-dt-modal" data-n="briefing" hidden>
            <div class="mg-dt-brief">
              <div class="mg-dt-brief__top">
                <span class="mg-dt-brief__eyebrow">NITROUS // ROUTE BRIEFING</span>
                <span class="mg-dt-brief__route">STUTTGART &rarr; LOS ANGELES</span>
              </div>
              <div class="mg-dt-brief__body">
                <canvas class="mg-dt-brief__coin" data-n="coin-cv" width="96" height="96"></canvas>
                <div>
                  <h2>COLLECT THE TRACKLIST</h2>
                  <p>Collect all 16 discs across four cities, then set a lap time. That's the whole game.</p>
                </div>
              </div>
              <div class="mg-dt-brief__keys">
                <span><kbd>A</kbd><kbd>D</kbd> / <kbd>&larr;</kbd><kbd>&rarr;</kbd> STEER</span>
                <span><kbd>SHIFT</kbd> / <kbd>N</kbd> / <kbd>SPACE</kbd> NITROUS</span>
                <span><kbd>S</kbd> / <kbd>&darr;</kbd> BRAKE</span>
                <span><kbd>P</kbd> / <kbd>ESC</kbd> PAUSE</span>
              </div>
              <div class="mg-dt-brief__actions">
                <button type="button" class="mg-dt-slant mg-dt-slant--white" data-brief="go"><span>LAUNCH RACE</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-brief="back"><span>BACK TO GARAGE</span></button>
                <label class="mg-dt-brief__skip"><input type="checkbox" data-n="brief-skip"> Don't show next time</label>
              </div>
            </div>
          </div>

          <!-- Monochrome Motorsport /// GAME PAUSED Modal (inspired by reference layout) -->
          <div class="mg-dt-modal mg-dt-modal--pause" data-n="pause-modal" hidden>
            <div class="mg-dt-pause">
              <div class="mg-dt-pause__head">
                <div class="mg-dt-pause__brand">
                  <strong>NITROUS</strong>
                  <small>ENGINEERED ON THE ROAD</small>
                </div>
                <div class="mg-dt-pause__stage">
                  <small>CIRCUIT</small>
                  <strong data-n="p-stage">STAGE 1 / 4</strong>
                  <span data-n="p-city">STUTTGART</span>
                </div>
              </div>
              <div class="mg-dt-pause__grid">
                <div class="mg-dt-pause__left">
                  <h2 class="mg-dt-pause__title"><i>///</i> GAME PAUSED</h2>
                  <div class="mg-dt-pause__btns">
                    <button type="button" class="mg-dt-slant mg-dt-slant--white" data-p="resume">
                      <svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><polygon points="1,1 10,6 1,11"/></svg>
                      <span>RESUME GAME</span>
                    </button>
                    <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-p="restart"><span>RESTART</span></button>
                    <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-p="garage"><span>BACK TO GARAGE</span></button>
                  </div>
                  <div class="mg-dt-pause__toggles">
                    <button type="button" class="mg-dt-pill-toggle" data-p="sound" data-n="p-sound">SOUND: ON</button>
                    <button type="button" class="mg-dt-pill-toggle" data-p="songs">MOVE SONGS</button>
                  </div>
                </div>
                <div class="mg-dt-pause__right">
                  <div class="mg-dt-pause__carbox">
                    <span class="mg-dt-pause__carbadge">LIVE 3D VIEW</span>
                    <span class="mg-dt-pause__carlbl" data-n="p-carlbl">RACE CAR · ENDURANCE SPEC</span>
                  </div>
                  <div class="mg-dt-pause__stats">
                    <div><small>TRACKS</small><strong data-n="p-tracks">00 / 16</strong></div>
                    <div><small>PROGRESS</small><strong data-n="p-prog">0%</strong></div>
                    <div><small>TIME</small><strong data-n="p-time">00:00.00</strong></div>
                  </div>
                  <div class="mg-dt-pause__route">
                    <div class="mg-dt-pause__route-hd">
                      <span>YOUR ROUTE</span>
                      <b data-n="p-left">100% LEFT</b>
                    </div>
                    <div class="mg-dt-pause__cps" data-n="p-cps" role="list" aria-label="Tunnel checkpoints">
                      <div class="mg-dt-pause__cp" data-cp="0" role="listitem"><i></i><span>STUTTGART</span></div>
                      <div class="mg-dt-pause__cp" data-cp="1" role="listitem"><i></i><span>HOUSTON</span></div>
                      <div class="mg-dt-pause__cp" data-cp="2" role="listitem"><i></i><span>NEW YORK</span></div>
                      <div class="mg-dt-pause__cp" data-cp="3" role="listitem"><i></i><span>LOS ANGELES</span></div>
                    </div>
                    <svg viewBox="0 0 340 50" fill="none" aria-hidden="true">
                      <defs>
                        <clipPath id="mg-dt-pr-clip"><rect data-n="pr-clip" x="0" y="0" width="14" height="50"/></clipPath>
                      </defs>
                      <path class="mg-dt-map-base" d="M16 36 C 58 36, 72 12, 118 18 C 160 24, 180 34, 224 24 C 262 15, 286 10, 324 14"/>
                      <path class="mg-dt-map-fill" clip-path="url(#mg-dt-pr-clip)" d="M16 36 C 58 36, 72 12, 118 18 C 160 24, 180 34, 224 24 C 262 15, 286 10, 324 14"/>
                      <circle class="mg-dt-map-node" cx="16" cy="36" r="3"/>
                      <circle class="mg-dt-map-node" cx="118" cy="18" r="2.6"/>
                      <circle class="mg-dt-map-node" cx="224" cy="24" r="2.6"/>
                      <rect x="320" y="10" width="8" height="8" fill="#ffffff"/>
                      <circle data-n="pr-dot" class="mg-dt-map-dot" cx="16" cy="36" r="5"/>
                    </svg>
                    <div class="mg-dt-pause__cities">
                      <span>STUTTGART</span>
                      <span>HOUSTON</span>
                      <span>NEW YORK</span>
                      <span>LOS ANGELES</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Heavy Impact Checkpoint Choice Modal -->
          <div class="mg-dt-modal" data-n="crash-modal" hidden>
            <div class="mg-dt-crash">
              <div class="mg-dt-crash__wreck" aria-hidden="true" data-n="crash-wreck">
                <svg viewBox="0 0 320 96" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M18 74 L52 44 L96 38 L128 26 L214 26 L246 40 L288 48 L302 66 L300 78 L18 78 Z"/>
                  <path d="M104 40 L140 30 L198 30 L226 42 L104 42 Z" opacity=".72"/>
                  <path d="M150 22 L166 10 L196 6 L206 20" opacity=".85"/>
                  <path d="M60 60 L84 56 M232 58 L258 54" opacity=".5"/>
                  <circle cx="82" cy="78" r="15"/><circle cx="82" cy="78" r="6" opacity=".6"/>
                  <circle cx="244" cy="78" r="15"/><circle cx="244" cy="78" r="6" opacity=".6"/>
                </svg>
                <span class="mg-dt-crash__flash"></span>
              </div>
              <span class="mg-dt-brief__eyebrow">CRASH · RUN INTERRUPTED</span>
              <h2 data-n="crash-title">/// YOU CRASHED</h2>
              <p data-n="crash-desc">Heavy collision on STUTTGART sector. Recover from your last checkpoint or lock in your collected tracks.</p>
              <div class="mg-dt-crash__stats">
                <div><small>IMPACT SPEED</small><strong data-n="crash-speed">0 KM/H</strong></div>
                <div><small>CHECKPOINT</small><strong data-n="crash-cp">0 M</strong></div>
                <div><small>SHIELDS LEFT</small><strong data-n="crash-shields">0</strong></div>
              </div>
              <div class="mg-dt-pause__btns">
                <button type="button" class="mg-dt-slant mg-dt-slant--white" data-cr="continue"><span>BACK TO THE START LINE</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-cr="end"><span>END RUN &amp; VIEW RESULTS</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-cr="restart"><span>RESTART RACE</span></button>
              </div>
            </div>
          </div>

          <!-- Minimal Garage Showroom Overlay (SINGLE white Porsche!) -->
          <div class="mg-dt-garage" data-n="garage-ui">
            <div class="mg-dt-room-tabs" role="group" aria-label="Garage views">
              <button type="button" class="mg-dt-room-btn is-active" data-cam-preset="garage">GARAGE</button>
              <button type="button" class="mg-dt-room-btn" data-cam-preset="collection">COLLECTION</button>
            </div>
            <div class="mg-dt-garage__card">
              <button type="button" class="mg-dt-start-btn mg-dt-start-btn--wide" data-n="start-race">START RACE</button>
            </div>
          </div>

          <!-- Monochrome Result Plate Overlay -->
          <div class="mg-screen" data-n="finish" hidden>
            <div class="mg-panel mg-dt-result-panel" data-n="finish-panel"></div>
          </div>

          <!-- Driver-name gate. Tapping START RACE opens this instead of
               launching straight away: one field, one button, nothing else. -->
          <div class="mg-screen mg-dt-gate" data-n="name-gate" hidden>
            <form class="mg-dt-gate__card" data-n="name-form" novalidate>
              <div class="mg-dt-gate__eyebrow">NITROUS · DRIVER CHECK-IN</div>
              <h3 class="mg-dt-gate__title">WHAT'S YOUR NAME?</h3>
              <p class="mg-dt-gate__sub">So your lap lands on the board under it.</p>
              <label class="mg-dt-gate__field">
                <span>USERNAME</span>
                <input type="text" maxlength="14" inputmode="text" autocapitalize="characters"
                       spellcheck="false" autocomplete="nickname" placeholder="DRIVER"
                       value="${savedName.replace(/"/g, '&quot;')}" data-n="gate-username">
              </label>
              <p class="mg-dt-gate__err" data-n="gate-err" role="alert" hidden>Pick a name first.</p>
              <div class="mg-dt-gate__row">
                <button type="submit" class="mg-dt-start-btn mg-dt-start-btn--wide" data-n="gate-go">ENTER THE GARAGE</button>
                <button type="button" class="mg-dt-gate__cancel" data-n="gate-cancel">CANCEL</button>
              </div>
            </form>
          </div>

          <div class="mg-foot-hint" data-n="hint">Drag to inspect 360° · Enter username &amp; click START RACE · Click SONGS to move/reorder tracks</div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-n="${k}"]`);

      const slamEl = q('slam'), raceHud = q('race-hud'), progEl = q('prog'), progFill = q('prog-fill');
      const bootEl = q('boot');
      if (bootEl) {
        setTimeout(() => { bootEl.classList.add('is-done'); }, 580);
        setTimeout(() => { if (bootEl) bootEl.hidden = true; }, 1020);
      }
      const countEl = q('count'), tachoEl = q('tacho'), pedalsEl = q('pedals');
      const lightsEl = q('lights'), lightsLbl = q('lights-lbl');
      const lightDots = Array.from(viewport.querySelectorAll('[data-light]'));
      const posEl = q('pos'), timerEl = q('timer'), distEl = q('dist'), bestEl = q('best');
      const sectorEl = q('sector'), lvEl = q('lv'), lvBanner = q('lv-banner');
      const tracksCntEl = q('tracks-cnt'), shieldsEl = q('shields');
      const nextSongEl = q('next-song'), upNextSongEl = q('up-next-song');
      const songToastEl = q('song-toast'), songToastName = q('song-toast-name');
      const mapClipEl = q('map-clip'), mapDotEl = q('map-dot');
      const kmhEl = q('kmh'), kmhSubEl = q('kmh-sub'), gearEl = q('gear');
      const n2oTxt = q('n2o-txt'), n2oFill = q('n2o-fill'), boostBtn = q('boost-btn');
      const briefEl = q('briefing'), briefSkipCb = q('brief-skip'), coinCv = q('coin-cv');
      const pauseModal = q('pause-modal'), pStageEl = q('p-stage'), pCityEl = q('p-city');
      const pTracksEl = q('p-tracks'), pProgEl = q('p-prog'), pTimeEl = q('p-time'), pLeftEl = q('p-left');
      const pCpsEl = q('p-cps');
      // Crash screen dials
      const crashSpeedEl = q('crash-speed'), crashCpEl = q('crash-cp'), crashShieldsEl = q('crash-shields');
      const crashTitleEl = q('crash-title');
      const pSoundBtn = q('p-sound'), pauseCarCv = q('pause-car-cv');
      const prClipEl = q('pr-clip'), prDotEl = q('pr-dot');
      const crashModal = q('crash-modal'), crashDesc = q('crash-desc');
      const garageUi = q('garage-ui'), startBtn = q('start-race');
      // The visible username field lives in the START RACE gate (p03), not on
      // the garage card, so keep the old name as an alias: everything that
      // reads `${userInp.value}` keeps working unchanged.
      const nameGate = q('name-gate'), nameForm = q('name-form');
      const gateInp = q('gate-username'), gateErr = q('gate-err');
      const gateGo = q('gate-go'), gateCancel = q('gate-cancel');
      const userInp = gateInp;
      const rewardsEl = q('rewards'), finishEl = q('finish'), finishPanel = q('finish-panel'), hintEl = q('hint');
      const radioEl = q('radio'), rSub = q('r-sub'), rTitle = q('r-title'), rEmbed = q('r-embed');
      const progressEl = q('r-progress');
      const rQueueEl = q('r-queue'), rListEl = q('r-list');
      const rPlayBtn = radioEl.querySelector('[data-r="play"]');
      const rQueueBtn = radioEl.querySelector('[data-r="queue"]');
      let lvBannerTimer = null, songToastTimer = null;
      const showSectorBanner = (text) => {
        if (!lvBanner) return;
        lvBanner.textContent = text;
        lvBanner.classList.add('is-show');
        clearTimeout(lvBannerTimer);
        lvBannerTimer = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 2200);
      };
      // Crossing a tunnel mouth banks a checkpoint and pays out a small nitro
      // top-up, so the bores read as progression gates rather than scenery.
      function onTunnelCheckpoint(stageIdx) {
        const stage = (ROUTE_STAGES && ROUTE_STAGES[stageIdx]) || {};
        const name = stage.city || 'TUNNEL';
        showSectorBanner('CHECKPOINT · ' + name);
        if (typeof topUpNitro === 'function') topUpNitro(24);
        dtSfx('tick');
      }

      viewport.querySelectorAll('[data-cam-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-cam-preset');
          if (!GARAGE_PRESETS[key]) return;
          garagePreset = key;
          targetOrbit = { ...GARAGE_PRESETS[key] };
          viewport.querySelectorAll('[data-cam-preset]').forEach((b) => b.classList.toggle('is-active', b === btn));
          dtSfx('tick');
        });
      });

      // ── Opt-in Official Don Toliver Track Deck + MOVE SONGS Queue + Draggable Pill ──
      let trackIdx = 0, radioPlaying = false;
      let activeCustomTitle = '', activeCustomSub = '';
      let songDiscs = []; // 16 highway disc pickups synced to albumQueue

      function syncHighwayDiscOrder() {
        songDiscs.forEach((d, idx) => {
          const item = albumQueue[idx];
          if (item && !d.collected) {
            d.n = item.n;
            d.title = item.title;
            d.feat = item.feat;
            d.yt = item.yt;
          }
        });
        updateSongHud();
      }

      function updateSongHud() {
        const collectedCount = songDiscs.filter((d) => d.collected).length;
        if (tracksCntEl) tracksCntEl.textContent = `${pad2(collectedCount)} / 16`;
        const upcoming = songDiscs.filter((d) => !d.collected);
        if (nextSongEl) {
          nextSongEl.textContent = upcoming.length ? upcoming[0].title : 'ALL 16 COLLECTED';
        }
        if (upNextSongEl) {
          upNextSongEl.textContent = upcoming.length > 1
            ? upcoming[1].title
            : (upcoming.length === 1 ? 'FINAL TRACK · N STAMP' : 'N STAMP EARNED');
        }
      }

      function flashSongCollected(title) {
        if (!songToastEl || !songToastName) return;
        songToastName.textContent = title;
        songToastEl.classList.add('is-show');
        clearTimeout(songToastTimer);
        songToastTimer = setTimeout(() => {
          if (songToastEl) songToastEl.classList.remove('is-show');
        }, 2100);
      }

      // ── THE DECK STREAMS ─────────────────────────────────────────────────
      // Music comes from a streaming provider (YouTube), not from bundled
      // files. One iframe is created for the session and re-pointed with
      // loadVideoById on every track change; tearing the iframe down per song
      // is what used to leave the deck silent.
      //
      // The bundled Ogg beds are no longer the source of truth. They survive as
      // an OFFLINE FALLBACK only: if the provider is blocked (extension, no
      // network, embed disabled by the rights holder) the deck switches to the
      // matching local bed instead of going quiet. `usingFallback` tracks that
      // so the UI can say which one you are hearing.
      // How many songs in the catalogue point at the same video id. Used to tell
      // the player when the thing streaming is a stand-in, not the real track.
      function sharedIdCount(id) {
        if (!id) return 0;
        let c = 0;
        TRACKS.forEach((t) => { if (t.id === id) c++; });
        albumQueue.forEach((t) => { if (t.yt === id) c++; });
        return c || 1;
      }

      let usingFallback = false;
      let activeYtId = null;
      let activeFileKey = null;

      const rHost = viewport.querySelector('[data-n="r-embed"]');
      // YT.Player() REPLACES its host node with the iframe, so give it a child
      // that is allowed to be destroyed. The wrapper stays put for styling.
      let ytMount = null;
      function ensureYtMount() {
        if (ytMount && ytMount.parentNode) return ytMount;
        if (!rHost) return null;
        ytMount = document.createElement('div');
        ytMount.className = 'mg-dt-radio__yt';
        rHost.appendChild(ytMount);
        return ytMount;
      }

      const deckPlayer = createYouTubePlayer({
        get host() { return ensureYtMount(); },
        volume: 0.85,
        onEnded: () => {
          // Auto-advance so the deck behaves like a player, not a loop button.
          trackIdx = (trackIdx + 1) % Math.max(1, TRACKS.length);
          mountTrackIframe();
        }
      });

      // Offline path: the same surface, backed by <audio>.
      const filePlayer = createDeckPlayer({ volume: 0.85 });

      // Deck state drives the bar; the bar never guesses.
      deckPlayer.on('change', (st) => {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        const anyPlaying = usingFallback ? filePlayer.state.playing : st.playing;
        if (rPlayBtn) rPlayBtn.textContent = anyPlaying ? 'PAUSE' : 'PLAY';
        if (radioEl) radioEl.classList.toggle('is-playing', !!(usingFallback ? filePlayer.state.playing : st.playing));
        // The bar must name the track that is ACTUALLY on. It used to print the
        // *sublabel* under "PLAYING", which is why the user could not tell which
        // song was playing.
        if (rTitle) {
          const name = activeCustomTitle || t.title || 'NITROUS';
          rTitle.textContent = st.playing ? name : (name || 'READY');
        }
        if (rSub) {
          const n = ' · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
          if (usingFallback) {
            // Say which source is actually producing sound. The old label said
            // "PLAYING" whether or not anything was audible.
            const fp = filePlayer.state;
            rSub.textContent = (fp.playing ? 'PLAYING · OFFLINE BED' : 'OFFLINE BED · PAUSED') + n;
          } else if (st.failed) {
            rSub.textContent = 'STREAM BLOCKED' + n;
          } else if (st.playing) {
            // Flag when this title is sharing another song's video. The catalogue
            // only knows four ids, so several titles stream the same video; that
            // is a library gap, and the UI should not let it look like the real
            // track is playing.
            const dup = sharedIdCount(activeYtId) > 1 ? ' · SHARED ID' : '';
            rSub.textContent = 'STREAMING · ' + (t.num || '01') + n + dup;
          } else if (st.buffering) {
            rSub.textContent = 'BUFFERING' + n;
          } else {
            rSub.textContent = 'PAUSED' + n;
          }
        }
        if (progressEl) {
          progressEl.style.width = st.duration > 0 ? Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%' : '0%';
        }
        if (radioEl) radioEl.classList.toggle('is-error', !!st.failed);
      });
      deckPlayer.on('progress', (st) => {
        if (progressEl && st && st.duration > 0) {
          progressEl.style.width = Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%';
        }
      });
      filePlayer.on('progress', (st) => {
        if (!usingFallback) return;
        if (progressEl && st && st.duration > 0) {
          progressEl.style.width = Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%';
        }
      });
      // While the offline bed is the active source, its state changes must drive
      // the same UI the streamer does.
      filePlayer.on('change', (st) => {
        if (!usingFallback) return;
        const anyPlaying = !!(st && st.playing);
        if (rPlayBtn) rPlayBtn.textContent = anyPlaying ? 'PAUSE' : 'PLAY';
        if (radioEl) radioEl.classList.toggle('is-playing', anyPlaying);
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        if (rTitle) rTitle.textContent = activeCustomTitle || t.title || 'NITROUS';
        if (rSub) {
          rSub.textContent = (anyPlaying ? 'PLAYING · OFFLINE BED' : 'OFFLINE BED · PAUSED')
            + ' · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
        }
      });
      deckPlayer.on('error', () => {
        // The provider refused (blocked API, embedding disabled, video pulled).
        // Do not go silent and do not claim to be playing: switch to the
        // matching bundled bed, and only if there is not one, the synth.
        if (activeFileKey && filePlayer.load(activeFileKey)) {
          usingFallback = true;
          try { dtSfx('tick'); } catch {}
          if (rSub) rSub.textContent = 'OFFLINE BED · STREAM BLOCKED';
          setDeckBed(false);
          filePlayer.play().then((ok) => { if (!ok) setDeckBed(true); });
          return;
        }
        try { dtSfx('tick'); } catch {}
        if (rSub) rSub.textContent = 'SYNTH BED · NO SOURCE';
        setDeckBed(true);
      });

      let deckBedOn = false;
      function setDeckBed(on) {
        // The race already owns a Web Audio synth; reuse it as the fallback bed.
        if (on === deckBedOn) return;
        deckBedOn = on;
        try {
          if (on && typeof setRoomAmbience === 'function') setRoomAmbience(true);
          if (!on && typeof setRoomAmbience === 'function') setRoomAmbience(false);
        } catch {}
      }

      function mountTrackIframe(forceKey, customTitle, customSub, fallbackFileKey) {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        // `forceKey` is a YouTube video id when the deck is streaming. The
        // deck's own rows carry theirs in `id`; album rows pass it explicitly.
        const ytId = forceKey || t.id || null;
        activeYtId = ytId;
        // What to play if the stream is unavailable: the track's own bed.
        activeFileKey = fallbackFileKey || t.key || null;
        usingFallback = false;
        if (customTitle) {
          activeCustomTitle = customTitle;
          activeCustomSub = customSub || 'NITROUS · 16-TRACK ROUTE';
        } else {
          activeCustomTitle = '';
          activeCustomSub = '';
        }
        if (rTitle) rTitle.textContent = activeCustomTitle || t.title || 'NITROUS';
        if (radioEl) radioEl.classList.toggle('is-playing', radioPlaying);
        if (rPlayBtn) rPlayBtn.textContent = (radioPlaying && deckPlayer.state.playing) ? 'PAUSE' : 'PLAY';

        // Point the provider at this track.
        const hasStream = !!ytId && deckPlayer.load(ytId);
        if (radioPlaying) {
          if (hasStream) {
            setDeckBed(false);
            deckPlayer.play();
          } else if (activeFileKey && filePlayer.load(activeFileKey)) {
            // No video id for this entry: use its bed rather than nothing.
            usingFallback = true;
            deckPlayer.pause();
            filePlayer.play();
          } else {
            deckPlayer.pause();
            setDeckBed(true);
          }
        } else {
          deckPlayer.pause();
          filePlayer.pause();
          setDeckBed(false);
        }
        renderRadioQueue();
      }

      function moveSongItem(listType, fromIdx, toIdx) {
        const arr = listType === 'deck' ? TRACKS : albumQueue;
        if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) return;
        const curKey = listType === 'deck' && TRACKS[trackIdx] ? TRACKS[trackIdx].key : null;
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        if (listType === 'deck') {
          if (curKey) {
            const ni = TRACKS.findIndex((x) => x.key === curKey);
            if (ni >= 0) trackIdx = ni;
          }
          saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
        } else {
          saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
          syncHighwayDiscOrder();
        }
        dtSfx('tick');
        renderRadioQueue();
      }

      function renderRadioQueue() {
        if (!rListEl || rQueueEl.hidden) return;
        const isDeck = queueTab === 'deck';
        const arr = isDeck ? TRACKS : albumQueue;
        const collectedSet = new Set(songDiscs.filter((d) => d.collected).map((d) => d.n));
        rListEl.innerHTML = arr.map((item, i) => {
          const isCur = isDeck
            ? (!activeCustomTitle && i === trackIdx)
            : (activeCustomTitle === item.title);
          const got = !isDeck && collectedSet.has(item.n);
          return `
            <div class="mg-dt-qrow ${isCur ? 'is-cur' : ''} ${got ? 'is-got' : ''}" draggable="true" data-qi="${i}">
              <span class="mg-dt-qrow__grip" title="Drag to reorder">::</span>
              <span class="mg-dt-qrow__num">${pad2(i + 1)}</span>
              <button type="button" class="mg-dt-qrow__play" data-qplay="${i}">
                <strong>${item.title}</strong>
                <small>${isDeck ? item.sub : (got ? 'COLLECTED · ' : '') + item.feat}</small>
              </button>
              <span class="mg-dt-qrow__mv">
                <button type="button" data-qmv="${i}" data-qdir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up" title="Move song up">UP</button>
                <button type="button" data-qmv="${i}" data-qdir="1" ${i === arr.length - 1 ? 'disabled' : ''} aria-label="Move down" title="Move song down">DN</button>
              </span>
            </div>
          `;
        }).join('');

        rListEl.querySelectorAll('[data-qplay]').forEach((b) => {
          b.addEventListener('click', () => {
            const idx = Number(b.getAttribute('data-qplay'));
            radioPlaying = true;
            dtSfx('tick');
            if (isDeck) {
              trackIdx = idx;
              mountTrackIframe();
            } else {
              const al = albumQueue[idx];
              if (al) mountTrackIframe(al.yt, al.title, `TRACK ${al.n} · ${al.feat}`, al.audioKey);
            }
          });
        });
        rListEl.querySelectorAll('[data-qmv]').forEach((b) => {
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(b.getAttribute('data-qmv'));
            const dir = Number(b.getAttribute('data-qdir'));
            moveSongItem(queueTab, idx, idx + dir);
          });
        });
        rListEl.querySelectorAll('.mg-dt-qrow').forEach((row) => {
          row.addEventListener('dragstart', (e) => {
            dragSrcIdx = Number(row.getAttribute('data-qi'));
            row.classList.add('is-dragging');
            try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragSrcIdx)); } catch {}
          });
          row.addEventListener('dragover', (e) => {
            e.preventDefault();
            row.classList.add('is-over');
          });
          row.addEventListener('dragleave', () => row.classList.remove('is-over'));
          row.addEventListener('drop', (e) => {
            e.preventDefault();
            row.classList.remove('is-over');
            const dst = Number(row.getAttribute('data-qi'));
            if (dragSrcIdx >= 0 && dst >= 0 && dragSrcIdx !== dst) {
              moveSongItem(queueTab, dragSrcIdx, dst);
            }
            dragSrcIdx = -1;
          });
          row.addEventListener('dragend', () => {
            row.classList.remove('is-dragging');
            dragSrcIdx = -1;
          });
        });
      }

      function toggleRadioQueue(forceOpen) {
        const next = typeof forceOpen === 'boolean' ? forceOpen : rQueueEl.hidden;
        rQueueEl.hidden = !next;
        radioEl.classList.toggle('is-open', next);
        rQueueBtn.classList.toggle('is-active', next);
        if (next) renderRadioQueue();
        dtSfx('tick');
      }

      radioEl.querySelector('[data-r="prev"]').addEventListener('click', () => {
        trackIdx = (trackIdx - 1 + TRACKS.length) % TRACKS.length;
        dtSfx('tick');
        mountTrackIframe();
      });
      radioEl.querySelector('[data-r="next"]').addEventListener('click', () => {
        trackIdx = (trackIdx + 1) % TRACKS.length;
        dtSfx('tick');
        mountTrackIframe();
      });
      rPlayBtn.addEventListener('click', () => {
        radioPlaying = !radioPlaying;
        dtSfx('tick');
        mountTrackIframe();
      });
      rQueueBtn.addEventListener('click', () => toggleRadioQueue());

      radioEl.querySelectorAll('[data-qtab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          queueTab = btn.getAttribute('data-qtab') || 'deck';
          radioEl.querySelectorAll('[data-qtab]').forEach((b) => b.classList.toggle('is-active', b === btn));
          renderRadioQueue();
          dtSfx('tick');
        });
      });
      radioEl.querySelectorAll('[data-qact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-qact');
          if (act === 'shuffle') {
            const arr = queueTab === 'deck' ? TRACKS : albumQueue;
            const curKey = queueTab === 'deck' && TRACKS[trackIdx] ? TRACKS[trackIdx].key : null;
            for (let i = arr.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            if (queueTab === 'deck') {
              if (curKey) trackIdx = Math.max(0, TRACKS.findIndex((x) => x.key === curKey));
              saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
            } else {
              saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
              syncHighwayDiscOrder();
            }
            renderRadioQueue();
            dtSfx('tick');
          } else if (act === 'reset') {
            if (queueTab === 'deck') {
              TRACKS = DEFAULT_TRACKS.map((x) => ({ ...x }));
              trackIdx = 0;
              saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
              mountTrackIframe();
            } else {
              albumQueue = DEFAULT_ALBUM_16.map((x) => ({ ...x }));
              saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
              syncHighwayDiscOrder();
              renderRadioQueue();
            }
            dtSfx('tick');
          } else if (act === 'snap') {
            radioEl.classList.remove('is-custom-pos');
            radioEl.style.left = '';
            radioEl.style.top = '';
            radioEl.style.right = '';
            radioEl.style.bottom = '';
            try { localStorage.removeItem(STORE_RADIO_POS); } catch {}
            dtSfx('tick');
          }
        });
      });

      // Drag handle to move floating radio pill anywhere inside viewport!
      let radioDragging = false, rDragOffX = 0, rDragOffY = 0;
      const rDragHandle = radioEl.querySelector('[data-r="drag"]');
      function applySavedRadioPos() {
        try {
          const p = JSON.parse(localStorage.getItem(STORE_RADIO_POS) || 'null');
          if (p && typeof p.x === 'number' && typeof p.y === 'number') {
            radioEl.classList.add('is-custom-pos');
            radioEl.style.left = `${Math.max(8, Math.min(Math.max(8, W - 260), p.x))}px`;
            radioEl.style.top = `${Math.max(8, Math.min(Math.max(8, H - 56), p.y))}px`;
            radioEl.style.right = 'auto';
            radioEl.style.bottom = 'auto';
          }
        } catch {}
      }
      // Grip drag (mouse + touch) AND whole-bar drag for touch users. Both
      // funnel into the same radioDragging state so saved position stays in sync.
      const startRadioDrag = (e) => {
        if (!radioEl) return;
        const vr = viewport.getBoundingClientRect();
        const rr = radioEl.getBoundingClientRect();
        radioDragging = true;
        rDragOffX = e.clientX - rr.left;
        rDragOffY = e.clientY - rr.top;
        radioEl.classList.add('is-custom-pos', 'is-dragging-pill');
        radioEl.style.left = `${rr.left - vr.left}px`;
        radioEl.style.top = `${rr.top - vr.top}px`;
        radioEl.style.right = 'auto';
        radioEl.style.bottom = 'auto';
      };
      const radioBarEl = radioEl ? radioEl.querySelector('.mg-dt-radio__bar') : null;
      if (radioBarEl) {
        radioBarEl.addEventListener('pointerdown', (e) => {
          if (e.target && e.target.closest &&
              e.target.closest('button, input, a, [data-r="drag"], .mg-dt-queue')) return;
          e.preventDefault();
          startRadioDrag(e);
        });
      }
      if (rDragHandle) {
        rDragHandle.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          startRadioDrag(e);
        });
      }
      const onRadioDragMove = (e) => {
        if (!radioDragging) return;
        const vr = viewport.getBoundingClientRect();
        const rw = radioEl.offsetWidth || 260;
        const nx = Math.max(8, Math.min(vr.width - rw - 8, e.clientX - vr.left - rDragOffX));
        const ny = Math.max(8, Math.min(vr.height - 52, e.clientY - vr.top - rDragOffY));
        radioEl.style.left = `${Math.round(nx)}px`;
        radioEl.style.top = `${Math.round(ny)}px`;
      };
      const onRadioDragUp = () => {
        if (!radioDragging) return;
        radioDragging = false;
        radioEl.classList.remove('is-dragging-pill');
        try {
          localStorage.setItem(STORE_RADIO_POS, JSON.stringify({
            x: parseInt(radioEl.style.left, 10) || 16,
            y: parseInt(radioEl.style.top, 10) || 16
          }));
        } catch {}
      };
      window.addEventListener('pointermove', onRadioDragMove);
      window.addEventListener('pointerup', onRadioDragUp);

      // Garage room ambience hook (no hotlinked third-party theme audio; uses Web Audio engine synth)
      let roomAudio = null;
      function setRoomAmbience() {}

      // Sync username input with shared hub player name
      // Sanitise the gate field live: uppercase A-Z, 0-9, _ - and space only,
      // capped at 14 so the leaderboard column never reflows.
      if (userInp) {
        userInp.addEventListener('input', () => {
          const clean = userInp.value.toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14);
          if (userInp.value !== clean) userInp.value = clean;
          try { localStorage.setItem(STORE_USER, clean || 'DRIVER'); } catch {}
          if (typeof hub.setUsername === 'function') hub.setUsername(clean || 'DRIVER');
        });
      }

      function renderRewards() {
        // The reward pills used to hang off the garage card. The card is now
        // just a START RACE button, so the reward readout lives in the results
        // plate instead (renderResultHtml). Guarded so nothing throws when the
        // node is absent.
        if (!rewardsEl) return;
        const unlocked = loadUnlocks();
        rewardsEl.innerHTML = REWARDS.map((r) => {
          const ok = unlocked.includes(r.id);
          return `<span class="mg-dt-reward ${ok ? 'is-unlocked' : ''}"><strong>${ok ? 'UNLOCKED' : 'LOCKED'}</strong> · ${r.title} <small>(${r.sub})</small></span>`;
        }).join('');
      }
      renderRewards();

      // ── Lean 60 FPS Three.js r160 Engine (~24 draw calls total!) ───────────
      const THREE = threeKit && threeKit.THREE;
      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: false, toneMapping: true, exposure: 1.24, maxDpr: 1.25 }) : null;
      // Soft contact shadows (performance-safe: 1024 map, tight frustum, PCF soft)
      if (renderer && THREE) {
        try {
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          renderer.shadowMap.autoUpdate = true;
        } catch {}
      }
      let curDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      let scene = null, camera = null, bgGarageCol = null, bgRaceCol = null, fogGarageCol = null, fogRaceCol = null;
      let garageGroup = null, raceGroup = null, turntable = null, playerRig = null, playerFallback = null;
      let garageBeams = null, headlightsOn = true, revFlashT = 0, garageCamIdx = 0;
      const STUDIO_CAM_PRESETS = [
        { ang: 0.58, pitch: 0.24, dist: 7.4, label: 'HERO 3/4' },
        { ang: 1.57, pitch: 0.14, dist: 6.9, label: 'SIDE PROFILE' },
        { ang: 2.55, pitch: 0.22, dist: 6.5, label: 'REAR WING' },
        { ang: 0.08, pitch: 0.10, dist: 5.9, label: 'LOW FRONT' },
        { ang: 0.92, pitch: 0.62, dist: 8.4, label: 'TOP STUDIO' }
      ];
      let playerWheels = [], playerFlames = null;
      // One retry only, so a genuinely missing/blocked GLB does not loop.
      let carRetried = false;
      // Reused per-frame scratch for wheel rotation (zero allocation in the loop).
      let WHEEL_SPIN_Q = null;
      let WHEEL_FALLBACK_AXIS = null;
      let lastFov = 48;

      // Dynamic single-mesh highway ribbons (1 draw call each!)
      const ROAD_SEGS = 54;
      const SEG_LEN = 4.6;
      const ROAD_HALF = 7.4;
      let roadPos = null, roadGeo = null, roadUv = null;
      let wallLPos = null, wallLGeo = null;
      let wallRPos = null, wallRGeo = null;
      let stripeInst = null, poleInst = null, lampInst = null, towerInst = null, dummy = null;
      const POLE_COUNT = 16;   // 16 per side = 32 instances in 1 draw call
      const STRIPE_COUNT = 26;
      const TOWER_COUNT = 22;
      const towerSeeds = Array.from({ length: TOWER_COUNT }, (_, i) => ({
        side: i % 2 === 0 ? -1 : 1,
        off: 19 + (i % 5) * 9,
        w: 5 + (i % 4) * 3.5,
        h: 18 + ((i * 13) % 36),
        d: 6 + (i % 3) * 3,
        zOff: (i / TOWER_COUNT) * 240
      }));

      // 5 rival cars (upgraded automatically to real cloned GLB Porsches once loaded!)
      let rivals = [];
      let boostPads = [];
      let boostPadMeshes = [];
      let discMeshes = [];
      let gantryMeshes = [];
      // Roadside dressing ({ absZ, x, obj }) driven by updateHighwayGeometry().
      let routeDressing = [];
      let envTarget = null;
      let cachedGlbTemplate = null;
      let camMode = 0; // 0 = CHASE, 1 = LOW, 2 = HOOD
      const CAM_LABELS = ['CHASE', 'LOW', 'HOOD'];
      let slipstreaming = false;
      // Atmosphere bookkeeping: only re-apply fog/exposure when the stage or the
      // inside-a-bore state changes (see updateHighwayGeometry in p15).
      let stageIdxNow = 0;
      let lastAtmoStage = -1;
      let lastInsideTunnel = null;

      // High-res offscreen CanvasTexture helper for crisp race roundels & NITROUS banners
      function makeRoundelTex(numText = '19') {
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 256;
        const c = cv.getContext('2d');
        c.fillStyle = '#090b10';
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 10;
        c.strokeRect(12, 12, 232, 232);
        c.fillStyle = '#e8e8e6';
        c.fillRect(18, 18, 220, 26);
        c.fillStyle = '#090b10';
        c.font = '900 18px monospace';
        c.textAlign = 'center';
        c.fillText('NITROUS', 128, 37);
        c.fillStyle = '#ffffff';
        c.font = '900 132px system-ui, sans-serif';
        c.textBaseline = 'middle';
        c.fillText(numText, 128, 148);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }

      function makeBannerTex(text = 'NITROUS · ENGINEERED ON THE ROAD', bg = '#090b10', fg = '#f8fafc') {
        const cv = document.createElement('canvas');
        cv.width = 512; cv.height = 64;
        const c = cv.getContext('2d');
        c.fillStyle = bg;
        c.fillRect(0, 0, 512, 64);
        c.fillStyle = fg;
        c.font = '900 28px monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, 256, 33);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }
      // ── LIVERY: intentionally empty ──────────────────────────────────────
      // These used to be three flat PlaneGeometry "roundels" floating a few mm
      // off the bodywork. On the 911's curved panels they read exactly like the
      // problem they were meant to solve: a big "19" pasted on top of the car,
      // hovering off the hood and both doors, and sliding out of alignment the
      // moment the camera moves. They are gone.
      //
      // The model's own material set is untouched (applyWhiteNo19Materials in
      // p01 only re-paints by material name), so the silhouette, shut lines and
      // trim all stay exactly as authored. No aero is bolted on either.
      function attachNo19Livery(holder, model) {
        return holder;
      }

      // Back-compat alias for older hotfix snippets that call the old name.
      const attachNo19AeroAndDecals = attachNo19Livery;

      // Rivals reuse the normalized GLB. They are paint-swapped by MATERIAL
      // name (never by mesh name) so glass, wheels, lights and trim survive and
      // each rival reads as a complete car instead of a flat-coloured blob.
      function buildRivalCarFromGlb(rivalIdx) {
        if (!cachedGlbTemplate || !THREE) return null;
        const clone = cachedGlbTemplate.clone(true);
        const paints = [0x20242c, 0x39414f, 0x8d97a4, 0x1b2430, 0x0d1218];
        const bodyCol = paints[rivalIdx % paints.length];
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.24, metalness: 0.70 });
        const seen = new Set();
        clone.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const out = mats.map((mm) => {
            const mn = String(mm && mm.name || '');
            if (/paint|body|carrosserie|shell/i.test(mn) && !/glass|window|light|lamp|chrome|tyre|tire|rim|wheel|interior|seat/i.test(mn)) {
              return bodyMat;
            }
            return mm;
          });
          o.material = Array.isArray(o.material) ? out : out[0];
          if (!seen.has(bodyMat)) seen.add(bodyMat);
          // Rivals need to throw shadows too, otherwise the hero car is the
          // only thing on the road with one.
          o.castShadow = true;
        });
        const holder = new THREE.Group();
        holder.add(clone);
        // Same half-turn as the hero car (nose points +Z, race runs toward -Z).
        holder.rotation.y = Math.PI;
        return holder;
      }

      if (renderer && THREE) {
        WHEEL_SPIN_Q = new THREE.Quaternion();
        WHEEL_FALLBACK_AXIS = new THREE.Vector3(1, 0, 0);
        // PR #64: Bright gallery-white concrete studio matching Stuttgart architectural bay
        bgGarageCol = new THREE.Color(0xe3e3df);
        bgRaceCol = new THREE.Color(0xddddda);
        fogGarageCol = new THREE.Color(0xe3e3df);
        fogRaceCol = new THREE.Color(0xd4d4d0);

        scene = new THREE.Scene();
        scene.background = bgGarageCol;
        scene.fog = new THREE.FogExp2(0xe3e3df, 0.012);

        // PR #59: One-shot PMREM RoomEnvironment IBL reflections for photorealistic car paint & glass!
        if (threeKit && threeKit.RoomEnvironment) {
          try {
            const pmrem = new THREE.PMREMGenerator(renderer);
            envTarget = pmrem.fromScene(new threeKit.RoomEnvironment(), 0.04);
            scene.environment = envTarget.texture;
            pmrem.dispose();
          } catch {}
        }

        camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.15, 320);

        // ── Soft studio light rig ────────────────────────────────────────
        // Three-point gallery lighting: broad sky/ground ambient, a soft key
        // from high front-right, a cool fill opposite it, and a low rim to
        // separate the white car from the white wall. Shadows are PCF-soft
        // (see renderer setup in p08) on a single 2048 key map.
        scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd0cb, 1.45));
        const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.75);
        keyLight.position.set(6.5, 14, 9);
        keyLight.target.position.set(0, 0, 0);
        scene.add(keyLight.target);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.near = 1;
        // The frustum has to cover the whole turntable plus the car's swing
        // during the roll-in (~7 m), otherwise the car is half in and half out
        // of the shadow map and its shadow gets clipped mid-body.
        keyLight.shadow.camera.far = 70;
        keyLight.shadow.camera.left = -22;
        keyLight.shadow.camera.right = 22;
        keyLight.shadow.camera.top = 22;
        keyLight.shadow.camera.bottom = -22;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.022;
        keyLight.shadow.radius = 3;
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xdfe8f5, 0.55);
        fillLight.position.set(-9, 6, 7);
        scene.add(fillLight);
        const rimLight = new THREE.DirectionalLight(0xeef2f7, 0.85);
        rimLight.position.set(-10, 8, -14);
        scene.add(rimLight);

        // Expose the rig so the race can re-balance it per city (p20). The
        // garage keeps the studio values; only the highway swaps atmosphere.
        // Ceiling bounce: one broad downward key that stands in for the light
        // coming back off the slab in p17. Without it the car's roof and the
        // tops of the props sat in dead shadow while the floor was bright,
        // which is what made the bay read flat.
        const bounceLight = new THREE.DirectionalLight(0xffffff, 0.42);
        bounceLight.position.set(0, 18, 2.5);
        bounceLight.target.position.set(0, 0, 0);
        scene.add(bounceLight, bounceLight.target);

        const studioLights = {
          hemi: scene.children.find((o) => o.isHemisphereLight) || null,
          key: keyLight, fill: fillLight, rim: rimLight, bounce: bounceLight
        };
        window.__nitrousLights = studioLights;

        dummy = new THREE.Object3D();

        // ── BRIGHT ARCHITECTURAL WHITE GARAGE STUDIO (PR #64 original 3D geometry) ──
        garageGroup = new THREE.Group();
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(30, 48),
          new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.42, metalness: 0.08 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        garageGroup.add(floor);

        // Subtle dark concrete floor seam grid lines
        const gridMat = new THREE.MeshBasicMaterial({ color: 0xbcbcb6, transparent: true, opacity: 0.55 });
        for (let gi = -3; gi <= 3; gi++) {
          const lx = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.03), gridMat);
          lx.rotation.x = -Math.PI / 2; lx.position.set(0, 0.004, gi * 3.4);
          garageGroup.add(lx);
          const lz = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 24), gridMat);
          lz.rotation.x = -Math.PI / 2; lz.position.set(gi * 3.4, 0.004, 0);
          garageGroup.add(lz);
        }

        // NITROUS wordmark wall. It used to be a free-standing 24m slab at
        // z=-9.2 floating in an open studio; with the bay closed in (p17) it is
        // now a panelled feature wall hung on the real back wall instead.
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.88, metalness: 0.02 });
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 5.6, 0.24), wallMat);
        backWall.position.set(0, 3.6, -15.62);
        garageGroup.add(backWall);

        const signCv = document.createElement('canvas');
        signCv.width = 1024; signCv.height = 256;
        const sg = signCv.getContext('2d');
        sg.fillStyle = '#eeeeea'; sg.fillRect(0, 0, 1024, 256);
        sg.fillStyle = '#181818'; sg.font = '900 132px "Arial Black", Impact, sans-serif';
        sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.fillText('NITROUS', 512, 118);
        sg.fillStyle = '#666662'; sg.font = '700 22px ui-monospace, monospace';
        sg.fillText('STUTTGART  ·  ENGINEERED ON THE ROAD', 512, 204);
        const signTex = new THREE.CanvasTexture(signCv);
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.85), new THREE.MeshBasicMaterial({ map: signTex }));
        signMesh.position.set(0, 3.85, -15.48);
        garageGroup.add(signMesh);

        // 3 tall glass vitrine collection cases (right wall — COLLECTION preset!)
        const pedMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.55 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.25 });
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.35, metalness: 0.7 });
        [-2.2, 0.2, 2.6].forEach((vz, vi) => {
          const vit = new THREE.Group();
          vit.position.set(6.9, 0, vz - 1.2);
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 1.15), pedMat);
          base.position.y = 0.45; vit.add(base);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), frameMat);
          cap.position.y = 2.65; vit.add(cap);
          const caseBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.72, 1.1), glassMat);
          caseBox.position.y = 1.76; vit.add(caseBox);
          // Unique artifact inside each vitrine (helmet / jacket / metallic mask)
          if (vi === 0) {
            const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.15, metalness: 0.2 }));
            helm.position.y = 1.48; vit.add(helm);
            const vis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.05, metalness: 0.9 }));
            vis.position.set(-0.14, 1.5, 0); vit.add(vis);
          } else if (vi === 1) {
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.26), new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.65 }));
            torso.position.y = 1.62; vit.add(torso);
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.4 }));
            stripe.position.y = 1.78; vit.add(stripe);
          } else {
            const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.12, metalness: 0.95 }));
            disc.rotation.z = Math.PI / 2; disc.position.y = 1.58; vit.add(disc);
          }
          garageGroup.add(vit);
        });

        // Studio reels animation hook is kept but no longer backed by a box
        // desk: the mixing console was replaced by real CC0 furniture GLBs
        // (see the prop layout below). The reels just stay empty/static.
        garageGroup.userData.studioReels = [];

        // Sleek elevated circular white gallery turntable
        turntable = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(3.45, 3.65, 0.10, 48),
          new THREE.MeshStandardMaterial({ color: 0x20252f, roughness: 0.20, metalness: 0.65 })
        );
        pad.position.y = 0.05;
        turntable.add(pad);

        const padRing = new THREE.Mesh(
          new THREE.RingGeometry(3.48, 3.60, 64),
          new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.y = 0.106;
        turntable.add(padRing);

        // Inner hairline architectural compass ring & 4 cardinal ticks
        const innerRing = new THREE.Mesh(
          new THREE.RingGeometry(3.24, 3.27, 64),
          new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.34 })
        );
        innerRing.rotation.x = -Math.PI / 2;
        innerRing.position.y = 0.105;
        turntable.add(innerRing);
        const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
        for (let t = 0; t < 4; t++) {
          const ta = (t * Math.PI) / 2;
          const tk = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.42), tickMat);
          tk.rotation.x = -Math.PI / 2;
          tk.rotation.z = ta;
          tk.position.set(Math.sin(ta) * 3.85, 0.02, Math.cos(ta) * 3.85);
          turntable.add(tk);
        }

        // Toggleable twin studio headlight beam cones ([H] key)
        garageBeams = new THREE.Group();
        const beamGeo = new THREE.ConeGeometry(1.15, 5.4, 20, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xf8fafc, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false
        });
        [-0.72, 0.72].forEach((bx) => {
          const cone = new THREE.Mesh(beamGeo, beamMat);
          cone.rotation.x = Math.PI / 2;
          cone.position.set(bx, 0.56, -4.6);
          garageBeams.add(cone);
        });
        turntable.add(garageBeams);
        garageGroup.add(turntable);

        // Enclosed bay shell + pit-lane dressing (p17/p18). The old studio
        // was one flat disc and a single back wall, which read as fog above
        // the car; these two builders close the room in.
        buildGarageShell(THREE, garageGroup, { radius: 16.5 });
        buildGarageDressing(THREE, garageGroup, { radius: 16.5 });

        // ── REAL CC0 GLB PROPS AROUND THE TURNTABLE ───────────────────────
        // Loaded from assets/models/props/ via the catalog in
        // js/mg-nitrous-props.js. Positions sit on a ~5.9m radius so nothing
        // intersects the turntable (r 3.65) or the perimeter wall (r 16.5).
        const propRoot = new THREE.Group();
        propRoot.name = 'nitrous-garage-props';
        garageGroup.add(propRoot);
        window.__nitrousPropRoot = propRoot;

        // [catalog id, x, z, target height (m), yaw]
        // The ring is wider now that the bay is a closed room: the inner radius
        // stays clear of the turntable (r 3.65) and the outer edge stops short
        // of the walls/mezzanine from p17.
        const GARAGE_PROP_PLAN = [
          ['bookshelf', -6.10, -3.40, 2.30,  0.55],
          ['couch',     -5.55,  3.90, 0.95, -2.35],
          ['chair',     -3.95,  5.50, 1.02, -2.60],
          ['table',      5.10,  4.30, 0.76,  2.30],
          ['plant',      6.30, -2.60, 1.80,  0.90],
          ['lamp',       7.20,  0.60, 1.90,  0.00],
          ['shelf',     -7.40,  0.20, 2.05,  1.30],
          ['chair',      3.30, -5.90, 1.02, -0.80],
          // second pass: the things that make it a working bay
          ['block',     -9.60, -7.20, 3.20,  0.62],
          ['planter',   -9.10,  6.80, 0.80,  0.30],
          ['planter',    9.10,  6.80, 0.80, -0.30],
          ['planter',   -9.10, -9.10, 0.80,  0.10],
          ['pitpad',     0.00, 11.40, 0.06,  0.00],
          ['shelf',      8.90, -6.10, 2.05, -1.10],
          ['table',     -4.20, -8.40, 0.76,  0.20],
          ['chair',     -5.60, -8.10, 1.02,  1.90]
        ];

        // The plan is exported so later parts (p18b) can append furniture
        // without a second loader pass or an edit here.
        window.__NITROUS_GARAGE_PLAN = GARAGE_PROP_PLAN;

        function placeGarageProp(base, x, z, height, yaw) {
          const inst = base.clone(true);
          inst.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(inst);
          const size = box.getSize(new THREE.Vector3());
          if (size.y > 0.001 && height > 0) inst.scale.multiplyScalar(height / size.y);
          inst.updateMatrixWorld(true);
          const b2 = new THREE.Box3().setFromObject(inst);
          inst.position.set(x - (b2.min.x + b2.max.x) / 2, -b2.min.y, z - (b2.min.z + b2.max.z) / 2);
          inst.rotation.y = yaw;
          inst.traverse((o) => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
          });
          propRoot.add(inst);
          return inst;
        }

        function layoutGarageProps() {
          if (!threeKit || !threeKit.GLTFLoader) return;
          const cat = window.__NITROUS_PROP_CATALOG || [];
          const loadProp = window.__NITROUS_LOAD_PROP;
          if (!loadProp) return;
          const byId = new Map();
          cat.filter((p) => p.where === 'garage').forEach((p) => byId.set(p.id, p));
          const ids = [];
          GARAGE_PROP_PLAN.forEach(([id]) => { if (byId.has(id) && ids.indexOf(id) < 0) ids.push(id); });
          if (!ids.length) return;
          // Draco-aware: the shared factory lives in p01 so every loader in the
          // mode agrees on how compressed GLBs are decoded.
          const loader = makeGltfLoader(threeKit);
          let done = 0;
          ids.forEach((id) => {
            const entry = byId.get(id);
            loadProp(THREE, loader, entry, (obj) => {
              done++;
              if (obj) {
                GARAGE_PROP_PLAN.forEach(([pid, x, z, h, yaw]) => {
                  if (pid !== id) return;
                  const inst = placeGarageProp(obj, x, z, h, yaw);
                  if (window.__nitrousProps) window.__nitrousProps.push({ id, obj: inst });
                });
              }
              if (done === ids.length) {
                try { window.dispatchEvent(new CustomEvent('nitrous:props-ready')); } catch {}
              }
            }, (err) => {
              done++;
              console.info('[nitrous] prop "' + id + '" unavailable', err && err.message);
            });
          });
        }
        window.__nitrousProps = [];
        layoutGarageProps();

        // Overhead Porsche studio softbox ceiling ring + 3 architectural linear light strips
        const softRing = new THREE.Mesh(
          new THREE.TorusGeometry(4.6, 0.11, 8, 56),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        softRing.rotation.x = Math.PI / 2;
        softRing.position.y = 5.6;
        garageGroup.add(softRing);

        const barMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
        [-2.4, 0, 2.4].forEach((bz) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.24), barMat);
          bar.position.set(0, 5.62, bz);
          garageGroup.add(bar);
        });
        const floorGlow = new THREE.Mesh(
          new THREE.RingGeometry(3.62, 6.2, 56),
          new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide, transparent: true, opacity: 0.06, depthWrite: false })
        );
        floorGlow.rotation.x = -Math.PI / 2;
        floorGlow.position.y = 0.015;
        garageGroup.add(floorGlow);

        // 6 bright concrete gallery columns in 1 InstancedMesh (1 draw call!)
        const colInst = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.42, 0.42, 9.5, 12),
          new THREE.MeshStandardMaterial({ color: 0xd0d0cb, roughness: 0.78, metalness: 0.04 }),
          6
        );
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          dummy.position.set(Math.cos(a) * 12.6, 4.75, Math.sin(a) * 12.6);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          colInst.setMatrixAt(i, dummy.matrix);
        }
        colInst.instanceMatrix.needsUpdate = true;
        garageGroup.add(colInst);

        // The old open cyclorama cylinder is gone: p17 builds real walls with a
        // shutter and an office, and a backside-only cylinder inside them just
        // z-fought the panelling.

        scene.add(garageGroup);

        // ── HIGHWAY RACE GROUP (~12 draw calls for the ENTIRE 3D world!) ───
        raceGroup = new THREE.Group();
        raceGroup.visible = false;

        // PR #64: Stuttgart Bright Concrete Acoustic-Pyramid Launch Tunnel (z = 6..-56)
        const tunnelGrp = new THREE.Group();
        const tWallMat = new THREE.MeshStandardMaterial({ color: 0xdad9d5, roughness: 0.82, metalness: 0.05 });
        const tSideL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 66), tWallMat);
        tSideL.position.set(-8.6, 4.1, -24); tunnelGrp.add(tSideL);
        const tSideR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 66), tWallMat);
        tSideR.position.set(8.6, 4.1, -24); tunnelGrp.add(tSideR);
        const tRoof = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.5, 66), tWallMat);
        tRoof.position.set(0, 8.2, -24); tunnelGrp.add(tRoof);
        // Repeating acoustic pyramid wedges inside tunnel walls (1 InstancedMesh = 1 draw call!)
        const pyrGeo = new THREE.ConeGeometry(0.85, 0.55, 4);
        const pyrMat = new THREE.MeshStandardMaterial({ color: 0xc9c8c3, roughness: 0.78 });
        const pyrInst = new THREE.InstancedMesh(pyrGeo, pyrMat, 64);
        let pi = 0;
        for (let iz = 0; iz < 16; iz++) {
          for (let iy = 0; iy < 2; iy++) {
            const pz = 2 - iz * 3.8;
            const py = 2.0 + iy * 2.4;
            dummy.position.set(-8.15, py, pz); dummy.rotation.set(0, Math.PI / 4, -Math.PI / 2); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
            pyrInst.setMatrixAt(pi++, dummy.matrix);
            dummy.position.set(8.15, py, pz); dummy.rotation.set(0, Math.PI / 4, Math.PI / 2); dummy.updateMatrix();
            pyrInst.setMatrixAt(pi++, dummy.matrix);
          }
        }
        pyrInst.instanceMatrix.needsUpdate = true;
        tunnelGrp.add(pyrInst);
        // Overhead white light strips inside Stuttgart tunnel
        const tStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (let sz = 0; sz > -56; sz -= 9) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.09, 0.38), tStripMat);
          st.position.set(0, 7.88, sz); tunnelGrp.add(st);
        }
        // Overhead "NITROUS STUTTGART" portal sign
        const pCv = document.createElement('canvas');
        pCv.width = 512; pCv.height = 128;
        const pg = pCv.getContext('2d');
        pg.fillStyle = '#141416'; pg.fillRect(0, 0, 512, 128);
        pg.fillStyle = '#ffffff'; pg.font = '900 44px "Arial Black", sans-serif';
        pg.textAlign = 'center'; pg.fillText('NITROUS', 256, 58);
        pg.fillStyle = '#d4d4d0'; pg.font = '700 22px ui-monospace, monospace';
        pg.fillText('STUTTGART  ·  EXIT 01', 256, 98);
        const portalBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pCv) }));
        portalBanner.position.set(0, 6.4, -22);
        tunnelGrp.add(portalBanner);
        raceGroup.add(tunnelGrp);
        raceGroup.userData.launchTunnel = tunnelGrp;

        // Ground plain
        // Verge / hardstanding. Previously a flat near-black card, which made
        // everything beside the textured road look like empty space.
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(420, 420),
          new THREE.MeshStandardMaterial({ color: 0x1d2129, roughness: 0.95, metalness: 0.05 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(0, -0.06, -120);
        ground.receiveShadow = true;
        raceGroup.add(ground);

        // 1 dynamic wet-asphalt curved road BufferGeometry
        roadGeo = new THREE.BufferGeometry();
        roadPos = new Float32Array((ROAD_SEGS + 1) * 2 * 3);
        const roadIdx = [];
        for (let i = 0; i < ROAD_SEGS; i++) {
          const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
          roadIdx.push(a, c, b, b, c, d);
        }
        roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
        // UVs, once, static: U runs across the road, V runs along it. Without
        // this the asphalt texture had no coordinates and sampled as one flat
        // colour, so the surface read as painted plastic. V is authored against
        // absolute world Z so the grain is pinned to the road and streams
        // backwards past the car (uv.y = z_local / TILE) instead of sliding.
        roadUv = new Float32Array((ROAD_SEGS + 1) * 2 * 2);
        roadUv[0] = 0;
        roadUv[1] = 6 / 8;
        roadUv[2] = 1;
        roadUv[3] = 6 / 8;
        let uvAcc = 0;
        for (let i = 1; i <= ROAD_SEGS; i++) {
          const vi = i * 4;
          roadUv[vi] = 0;
          roadUv[vi + 1] = (6 - i * SEG_LEN) / 8;
          roadUv[vi + 2] = 1;
          roadUv[vi + 3] = (6 - i * SEG_LEN) / 8;
          uvAcc++;
        }
        roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUv, 2));
        roadGeo.setIndex(roadIdx);
        // Wet-asphalt with a real texture instead of a flat colour: a canvas
        // grain map plus a roughness map, so the surface has tooth under the
        // headlights and directional sheen down the camber. Tiling is along V
        // (the road's length) so the grain never stretches with the curve.
        const makeAsphaltTex = () => {
          const S = 256;
          const cv = document.createElement('canvas');
          cv.width = S; cv.height = S;
          const c = cv.getContext('2d');
          c.fillStyle = '#20242e';
          c.fillRect(0, 0, S, S);
          // aggregate speckle
          for (let i = 0; i < 5200; i++) {
            const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
            const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
            const v = ((i * 37) % 100) / 100;
            const shade = v > 0.7 ? 78 : (v > 0.35 ? 44 : 22);
            c.fillStyle = 'rgba(' + shade + ',' + shade + ',' + (shade + 6) + ',' + (0.25 + v * 0.45) + ')';
            c.fillRect(Math.abs(x) * S, Math.abs(y) * S, 1.6, 1.6);
          }
          // faint longitudinal wet streaks
          for (let i = 0; i < 26; i++) {
            const x = ((i * 71) % 256);
            c.fillStyle = 'rgba(150,170,200,' + (0.02 + (i % 5) * 0.008) + ')';
            c.fillRect(x, 0, 1 + (i % 3), S);
          }
          const tex = new THREE.CanvasTexture(cv);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          // U across 2 lanes, V one tile per 8 m of road (see the UV block).
          tex.repeat.set(3, 1);
          tex.anisotropy = 8;
          return tex;
        };
        const asphaltTex = makeAsphaltTex();
        const roadMesh = new THREE.Mesh(
          roadGeo,
          new THREE.MeshStandardMaterial({
            color: 0x2a2f3a,
            map: asphaltTex,
            roughness: 0.38,
            roughnessMap: asphaltTex,
            metalness: 0.45
          })
        );
        roadMesh.frustumCulled = false;
        roadMesh.receiveShadow = true;
        raceGroup.add(roadMesh);

        // 2 single dynamic concrete barrier ribbons (left & right)
        function makeWallRibbon(col) {
          const geo = new THREE.BufferGeometry();
          const pos = new Float32Array((ROAD_SEGS + 1) * 2 * 3);
          const idx = [];
          for (let i = 0; i < ROAD_SEGS; i++) {
            const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
            idx.push(a, b, c, b, d, c);
          }
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          geo.setIndex(idx);
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
          m.frustumCulled = false;
          raceGroup.add(m);
          return { geo, pos };
        }
        const wl = makeWallRibbon(0x28334a); wallLGeo = wl.geo; wallLPos = wl.pos;
        const wr = makeWallRibbon(0x28334a); wallRGeo = wr.geo; wallRPos = wr.pos;

        // Instanced dashed center + lane stripes (1 draw call for 52 stripes!)
        stripeInst = new THREE.InstancedMesh(
          new THREE.PlaneGeometry(0.22, 3.1),
          new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.8 }),
          STRIPE_COUNT * 2
        );
        stripeInst.frustumCulled = false;
        raceGroup.add(stripeInst);

        // Instanced street light poles (1 draw call for 32 poles!)
        poleInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(0.16, 6.4, 0.16),
          new THREE.MeshBasicMaterial({ color: 0x334155 }),
          POLE_COUNT * 2
        );
        poleInst.frustumCulled = false;
        raceGroup.add(poleInst);

        // Instanced glowing LED overhead lamps (1 draw call for 32 lamps!)
        lampInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1.75, 0.14, 0.24),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
          POLE_COUNT * 2
        );
        lampInst.frustumCulled = false;
        raceGroup.add(lampInst);

        // Instanced night LA / Autobahn skyline towers (1 draw call for 22 buildings!)
        towerInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial({ color: 0x0e1526, emissive: 0x0b1730, roughness: 0.7 }),
          TOWER_COUNT
        );
        towerInst.frustumCulled = false;
        raceGroup.add(towerInst);

        // Glowing cyan N2O highway boost strips
        const padGeo = new THREE.PlaneGeometry(2.1, 5.2);
        padGeo.rotateX(-Math.PI / 2);
        const padMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(padGeo, padMat);
          pm.visible = false;
          raceGroup.add(pm);
          boostPadMeshes.push(pm);
        }

        // 16-Track collectible glowing metallic white N-DISC song pickups (reused pool of 8!)
        // Photographed N-DISC face. assets/models/props/ndisc-coin.png is a
        // cut-out of the real shop disc; we load it once, keep the alpha, and
        // mirror it on the back of the cylinder so the pickup still reads as a
        // coin from behind. Everything else (rim, halo, spin) is geometry, so
        // the coin no longer depends on a flat data-URL illustration.
        const makeDiscTex = () => {
          const pngRel = (window.__NITROUS_COIN_PNG) || 'assets/models/props/ndisc-coin.png';
          const pngUrl = new URL(pngRel, document.baseURI || location.href).href;
          const tex = new THREE.TextureLoader().load(pngUrl);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          tex.center.set(0.5, 0.5);
          // The cut-out is a top-down photo: the white card sits around 4
          // o'clock. Rotating the UVs a quarter turn puts the printed face
          // upright when the coin hangs on the road.
          tex.rotation = -Math.PI / 2;
          return tex;
        };
        // The face is a thin cylinder; the PNG is mapped on to it, so the
        // printed disc shows on both flat sides while the 0.14m edge stays
        // brushed metal. A torus gives it the machined lip a coin needs when it
        // spins edge-on to the camera.
        const discFaceGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.13, 32);
        discFaceGeo.rotateX(Math.PI / 2);
        const discFaceMat = new THREE.MeshStandardMaterial({
          map: makeDiscTex(), color: 0xffffff, roughness: 0.28, metalness: 0.62,
          transparent: true, alphaTest: 0.04, side: THREE.DoubleSide
        });
        const discRimGeo = new THREE.TorusGeometry(0.88, 0.075, 8, 32);
        const discRimMat = new THREE.MeshStandardMaterial({
          color: 0x9aa1a8, roughness: 0.3, metalness: 0.9, emissive: 0x14161a
        });
        // Cool ground halo stays, but softer: the coin itself is now the light.
        const discGlowGeo = new THREE.RingGeometry(0.95, 1.5, 24);
        discGlowGeo.rotateX(-Math.PI / 2);
        const discGlowMat = new THREE.MeshBasicMaterial({
          color: 0x9fd8ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false
        });
        for (let i = 0; i < 8; i++) {
          const dg = new THREE.Group();
          const spin = new THREE.Group();
          spin.add(new THREE.Mesh(discFaceGeo, discFaceMat), new THREE.Mesh(discRimGeo, discRimMat));
          spin.position.y = 1.12;
          const halo = new THREE.Mesh(discGlowGeo, discGlowMat);
          halo.position.y = 0.04;
          dg.add(spin, halo);
          // `spinYaw` gives every pickup its own phase so the eight on screen
          // never flip in lockstep; `bob` is the hover offset.
          dg.userData = { spin, spinYaw: Math.random() * Math.PI * 2 };
          dg.visible = false;
          raceGroup.add(dg);
          discMeshes.push(dg);
        }

        // ── ROUTE CITY GATES ──────────────────────────────────────────────
        // Four readable "arrival moments" that line up with ROUTE_SECTORS
        // (0 / 25 / 50 / 75 % of TOTAL_DIST): a painted start-line across the
        // tarmac plus paired roadside billboards carrying the city name.
        const CITY_GATES = [
          { z: Math.round(TOTAL_DIST * 0.25), name: 'HOUSTON',     tag: 'NIGHT LOOP',    accent: '#7c3aed', glow: 0x4c1d95, line: 0x7c3aed },
          { z: Math.round(TOTAL_DIST * 0.50), name: 'NEW YORK',    tag: 'TUNNEL RUN',    accent: '#e8e8e6', glow: 0x2b2f36, line: 0xe8e8e6 },
          { z: Math.round(TOTAL_DIST * 0.75), name: 'LOS ANGELES', tag: 'FINAL SPRINT',  accent: '#f59e0b', glow: 0x92400e, line: 0xf59e0b },
          { z: TOTAL_DIST,                    name: 'FINISH',      tag: 'NITROUS · BAY 19', accent: '#f8fafc', glow: 0x334155, line: 0xf8fafc }
        ];
        const cityMarks = [];

        function makeGateTex(name, tag, accent) {
          const cv = document.createElement('canvas');
          cv.width = 512; cv.height = 160;
          const c = cv.getContext('2d');
          c.fillStyle = '#080b11';
          c.fillRect(0, 0, 512, 160);
          c.fillStyle = accent;
          c.fillRect(0, 0, 512, 8);
          c.fillRect(0, 152, 512, 8);
          c.fillStyle = '#f8fafc';
          c.font = '900 62px "Arial Black", Impact, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(name, 256, 78);
          c.fillStyle = accent;
          c.font = '700 24px ui-monospace, monospace';
          c.fillText(tag, 256, 126);
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        }

        CITY_GATES.forEach((gate) => {
          const gg = new THREE.Group();
          gg.userData = { cityZ: gate.z };

          // Painted city start line across the road (emissive, no lighting cost).
          const line = new THREE.Mesh(
            new THREE.PlaneGeometry(ROAD_HALF * 2, 1.5),
            new THREE.MeshBasicMaterial({ color: gate.line, transparent: true, opacity: 0.72 })
          );
          line.rotation.x = -Math.PI / 2;
          line.position.y = 0.022;
          gg.add(line);

          // Two roadside billboard towers, one each side of the tarmac.
          const panelTex = makeGateTex(gate.name, gate.tag, gate.accent);
          const poleMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.55, metalness: 0.55 });
          [-1, 1].forEach((side) => {
            const tower = new THREE.Group();
            tower.position.set(side * (ROAD_HALF + 3.4), 0, 0);
            const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 4.6, 8), poleMat);
            p1.position.set(-1.9, 2.3, 0);
            const p2 = p1.clone();
            p2.position.x = 1.9;
            const panel = new THREE.Mesh(
              new THREE.PlaneGeometry(5.0, 1.56),
              new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, side: THREE.DoubleSide })
            );
            panel.position.set(0, 4.9, 0);
            panel.rotation.y = side > 0 ? -0.42 : 0.42;
            const cap = new THREE.Mesh(
              new THREE.BoxGeometry(5.3, 0.16, 0.2),
              new THREE.MeshStandardMaterial({ color: gate.glow, emissive: gate.glow, emissiveIntensity: 0.9, roughness: 0.6 })
            );
            cap.position.set(0, 4.06, 0);
            tower.add(p1, p2, panel, cap);
            gg.add(tower);
          });

          // Low glow kerb so the sector change is visible through fog.
          const kerb = new THREE.Mesh(
            new THREE.BoxGeometry(ROAD_HALF * 2 + 2.4, 0.22, 0.7),
            new THREE.MeshBasicMaterial({ color: gate.line, transparent: true, opacity: 0.5 })
          );
          kerb.position.set(0, 0.11, 0.9);
          gg.add(kerb);

          gg.visible = false;
          raceGroup.add(gg);
          cityMarks.push(gg);
        });
        raceGroup.userData.cityMarks = cityMarks;

        // Checkpoint gantries now sit on the city boundaries so each horizon
        // sign names the sector the player is about to enter.
        const pillarGeo = new THREE.BoxGeometry(0.45, 7.6, 0.45);
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
        const gantryMarks = [
          { z: Math.round(TOTAL_DIST * 0.25), lbl: 'HOUSTON · NIGHT LOOP', fg: '#c4b5fd' },
          { z: Math.round(TOTAL_DIST * 0.50), lbl: 'NEW YORK · TUNNEL RUN', fg: '#7dd3fc' },
          { z: Math.round(TOTAL_DIST * 0.75), lbl: 'LOS ANGELES · FINAL SPRINT', fg: '#fde047' },
          { z: TOTAL_DIST, lbl: 'FINISH · NITROUS', fg: '#ffffff' }
        ];
        gantryMarks.forEach((gm) => {
          const gg = new THREE.Group();
          const pl = new THREE.Mesh(pillarGeo, pillarMat); pl.position.set(-ROAD_HALF - 0.5, 3.8, 0);
          const pr = new THREE.Mesh(pillarGeo, pillarMat); pr.position.set(ROAD_HALF + 0.5, 3.8, 0);
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(ROAD_HALF * 2 + 1.2, 1.55),
            new THREE.MeshBasicMaterial({ map: makeBannerTex(gm.lbl, gm.z === TOTAL_DIST ? '#0c4a6e' : '#090d16', gm.fg), side: THREE.DoubleSide })
          );
          sign.position.set(0, 6.8, 0);
          gg.add(pl, pr, sign);
          gg.userData = { zMark: gm.z };
          gg.visible = false;
          raceGroup.add(gg);
          gantryMeshes.push(gg);
        });

        // Distant moon / cyan horizon glow
        const moon = new THREE.Mesh(
          new THREE.CircleGeometry(14, 24),
          new THREE.MeshBasicMaterial({ color: 0xe8e8e6, transparent: true, opacity: 0.18 })
        );
        moon.position.set(0, 32, -260);
        raceGroup.add(moon);

        scene.add(raceGroup);

        // ── ROADSIDE DRESSING (real CC0 GLB trees + city blocks) ──────────
        // Placed at fixed distances so each city sector gets its own skyline
        // density: open trees out of Stuttgart, dense blocks into LA.
        function layoutRouteDressing() {
          if (!threeKit || !threeKit.GLTFLoader || !window.__NITROUS_LOAD_PROP) return;
          const cat = window.__NITROUS_PROP_CATALOG || [];
          const entryOf = (id) => cat.find((p) => p.id === id);
          const loader = makeGltfLoader(threeKit);
          // [catalogId, height, count, firstZ, spacing, lateralMin, lateralMax]
          const rows = [
            ['trees', 7.5, 14, 260, 190, 13.5, 26],
            ['building', 22, 9, 700, 430, 30, 52]
          ];
          rows.forEach(([id, height, count, firstZ, spacing, latMin, latMax]) => {
            const entry = entryOf(id);
            if (!entry) return;
            window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
              if (!raw) return;
              for (let i = 0; i < count; i++) {
                const absZ = firstZ + i * spacing + (i % 3) * 37;
                if (absZ > TOTAL_DIST + 300) break;
                const side = i % 2 === 0 ? -1 : 1;
                const lat = latMin + ((i * 7) % 100) / 100 * (latMax - latMin);
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001 && height > 0) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                inner.add(obj);
                inner.rotation.y = (i * 1.7) % (Math.PI * 2);
                inner.visible = false;
                raceGroup.add(inner);
                routeDressing.push({ absZ, x: side * (ROAD_HALF + lat), obj: inner });
              }
            }, () => {});
          });
        }
        layoutRouteDressing();

        // ── STAGE TUNNELS ─────────────────────────────────────────────────
        // One real bore per city (p19). Before this the only tunnel was the
        // 85m launch mouth, so "NEW YORK TUNNEL RUN" happened in open fog.
        const stageTunnels = buildStageTunnels(THREE, raceGroup, { roadHalf: ROAD_HALF });
        raceGroup.userData.stageTunnels = stageTunnels;

        // ── CITY SKY BACKDROPS ────────────────────────────────────────────
        // Painted horizon per stage (p21). Painted, not photographic: no
        // third-party imagery is bundled, and each city gets its own palette
        // and silhouette so the highway is never a flat colour at the end.
        const cityBackdrop = buildCityBackdrops(THREE, scene, CITY_GATES.length ? [
          { name: 'STUTTGART' }, { name: 'HOUSTON' }, { name: 'NEW YORK' }, { name: 'LOS ANGELES' }
        ] : []);
        raceGroup.userData.cityBackdrop = cityBackdrop;

        // ── PER-CITY SKYLINES ─────────────────────────────────────────────
        // Four dressing sets (p20) instead of one shared tree/building pass, so
        // Houston reads as refinery towers, New York as a midtown canyon, LA as
        // low blocks and palms.
        const skyLoader = makeGltfLoader(threeKit);
        const stageSkylines = skyLoader ? buildStageSkylines(THREE, raceGroup, skyLoader) : {};
        raceGroup.userData.stageSkylines = stageSkylines;

        // Real city blocks around each tunnel mouth (p19).
        if (skyLoader) dressTunnelPortals(THREE, stageTunnels, skyLoader);

        // ── SINGLE HERO PLAYER CAR (Porsche 911) ──────────────────
        // playerRig exists immediately but stays EMPTY and invisible until the
        // real GLB has landed, so no stand-in car (box or otherwise) is ever
        // shown while the model streams. The procedural silhouette is only
        // used as a last-resort fallback if the GLB cannot load at all.
        playerRig = new THREE.Group();
        playerRig.visible = false;
        playerWheels = [];
        playerFlames = null;
        scene.add(playerRig);
        // Exposed for runtime fixes / prop placement.
        window.__nitrousPlayerRig = playerRig;
        window.__nitrousScene = scene;
        // p23..p26 run outside this IIFE and need the same Draco-aware loader.
        window.__NITROUS_MAKE_LOADER = makeGltfLoader;
        window.__nitrousGarage = garageGroup;
        window.__nitrousRace = raceGroup;

        const carVeil = viewport.querySelector('[data-n="car-veil"]');
        const glbReady = () => {
          try {
            playerRig.visible = true;
            if (carVeil) carVeil.classList.add('is-done');
            playerRig.position.y = (mode === 'garage') ? 0.10 : 0;
            // Roll the car in rather than popping it into frame: the rig is
            // driven from the garage branch of the frame loop, so it only has
            // to be flagged here.
            if (mode === 'garage') { carRollInT = 1; }
            window.dispatchEvent(new CustomEvent('nitrous:car-ready'));
          } catch {}
        };

        if (threeKit && threeKit.GLTFLoader) {
          try {
            // One shared factory (p01) so every loader in the mode gets Draco.
            const loader = makeGltfLoader(threeKit);
            const glbUrl = new URL(PORSCHE_GLB_REL, document.baseURI || window.location.href).href;
            carRetried = false;
            const loadCarGlb = (url) => loader.load(url, (gltf) => {
              if (destroyed || !gltf || !gltf.scene) return;
              const m = gltf.scene;
              // The 911 GLB ships a baked ground/shadow quad ("Plane", a flat
              // 0.02 m sliver spanning the full 2.8 m width at y = -0.62). Left
              // in it draws a grey slab under the car, and because it is the
              // lowest thing in the file the sit-on-floor offset parks the
              // TYRES below the road. Strip any mesh that is both flat in Y and
              // much wider than it is thick.
              const doomed = [];
              m.updateMatrixWorld(true);
              // Car-sized reference, so the thresholds are scale-independent:
              // the plane we want gone spans the whole car and is paper-thin.
              const carBox0 = new THREE.Box3().setFromObject(m);
              const carLen = Math.max(0.01, carBox0.max.z - carBox0.min.z);
              m.traverse((o) => {
                if (!o.isMesh || !o.geometry) return;
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
                const h = b.max.y - b.min.y;                       // thickness
                const span = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
                // Wall-thin AND most of the car's length: nothing on a car is
                // both. The 919's smallest real parts are 0.03 m tall but only
                // 0.06 m across, so those are safe.
                if (h < carLen * 0.01 && span > carLen * 0.5) doomed.push(o);
              });
              doomed.forEach((o) => { if (o.parent) o.parent.remove(o); });
              if (doomed.length) console.info('[nitrous] stripped', doomed.length, 'baked ground plane(s) from the car GLB');

              const box = new THREE.Box3().setFromObject(m);
              const sz = box.getSize(new THREE.Vector3());
              // Scale from the car's LONGEST horizontal axis, not from Z.
              // The 919 is authored with its length along Z, but a model whose
              // length runs along X would be sized wrong by a Z-only divisor:
              // a 2 m-wide car would be blown up to a 4.45 m "length", i.e. the
              // car arrives roughly twice real size and looks like a pod.
              const footprint = Math.max(sz.x, sz.z);
              const scale = 4.45 / Math.max(0.01, footprint);
              m.scale.setScalar(scale);
              box.setFromObject(m);
              const ctr = box.getCenter(new THREE.Vector3());
              m.position.set(-ctr.x, -box.min.y, -ctr.z);
              const holder = new THREE.Group();
              holder.add(m);
              // Which way does the nose point? Measured, never assumed — the
              // two vendored cars point OPPOSITE ways and p01 documents how each
              // was established. The 919's nose is at -Z (rear wing at
              // z +1.0..+2.6); the 911's is at +Z (front bumper at z +1.5..+2.2,
              // rear window at -1.6..-0.9). Getting this wrong points the car
              // down the road backwards.
              // The race runs toward -Z, so a car already facing -Z is left alone.
              holder.rotation.y = noseFacesPositiveZ(THREE, m) ? Math.PI : 0;
              window.__NITROUS_CAR_YAW = holder.rotation.y;
              console.info('[nitrous] hero car nose',
                noseFacesPositiveZ(THREE, m) ? 'faces +Z -> turned 180\u00b0' : 'faces -Z -> left alone');
              // THE SHADOW BUG: the GLB meshes were never flagged as casters.
              // The studio key light is a shadow-casting directional light with
              // a 2048 map and a tighter frustum than the car's footprint, and
              // every mesh had castShadow = false, so it projected nothing —
              // the car appeared to float on a painted decal. Flag them here and
              // widen the light frustum in p10.
              m.traverse((o) => {
                if (o.isMesh) {
                  o.castShadow = true;
                  o.receiveShadow = false;   // self-shadowing on a car reads as dirt
                  if (o.material) {
                    o.material.shadowSide = THREE.FrontSide;
                  }
                }
              });
              playerWheels = applyWhiteNo19Materials(THREE, m);
              /* Re-seat AFTER the material pass, because that pass is also what
               * splits the baked wheels into corner pivots and rewrites their
               * triangles. Doing it before meant the car was positioned using
               * bounds that no longer described the geometry that ships, and it
               * ended up sunk ~0.2 m into the road. Seat against final geometry.
               */
              m.updateMatrixWorld(true);
              const seatBox = new THREE.Box3().setFromObject(m);
              if (isFinite(seatBox.min.y) && Math.abs(seatBox.min.y) > 0.005) {
                m.position.y -= seatBox.min.y;
                m.updateMatrixWorld(true);
              }
              window.__NITROUS_SEAT = {
                settledMinY: +new THREE.Box3().setFromObject(m).min.y.toFixed(4),
                modelY: +m.position.y.toFixed(4)
              };
              // Clean normalized template for the five highway rivals.
              cachedGlbTemplate = m.clone(true);
              attachNo19Livery(holder, m);
              // Upgrade any already-spawned highway rivals in place.
              rivals.forEach((rv, ri) => {
                const upgraded = buildRivalCarFromGlb(ri);
                if (upgraded && raceGroup) {
                  if (rv.mesh) raceGroup.remove(rv.mesh);
                  raceGroup.add(upgraded);
                  rv.mesh = upgraded;
                  rv.wheels = [];
                }
              });
              // Contact shadow. Real light-cast shadows now exist, so this is
              // only the ambient-occlusion dapple directly under the sills and
              // tyres — it is deliberately small and soft rather than a hard
              // black slab the size of the whole car.
              const contactTex = (() => {
                const cv = document.createElement('canvas');
                cv.width = 128; cv.height = 256;
                const c = cv.getContext('2d');
                const g = c.createRadialGradient(64, 128, 8, 64, 128, 118);
                g.addColorStop(0, 'rgba(0,0,0,0.62)');
                g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
                g.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = g;
                c.fillRect(0, 0, 128, 256);
                const t = new THREE.CanvasTexture(cv);
                return t;
              })();
              const sh = new THREE.Mesh(
                new THREE.PlaneGeometry(2.3, 5.0),
                new THREE.MeshBasicMaterial({
                  map: contactTex, transparent: true, opacity: 0.72,
                  depthWrite: false, blending: THREE.NormalBlending
                })
              );
              sh.rotation.x = -Math.PI / 2;
              sh.position.y = 0.012;
              sh.renderOrder = 1;
              holder.add(sh);
              // N2O plume. No aero geometry is added to the car — this is exhaust
              // gas only: three nested cones per pipe (dense white core, softer
              // white mid, faint grey tail) plus a pale ground glow, so it reads
              // as a white plume the way the loader screen does rather than a
              // flat white sticker.
              const fl = new THREE.Group();
              const plumeCone = (r, h, op, tint) => new THREE.Mesh(
                new THREE.ConeGeometry(r, h, 12, 1, true),
                new THREE.MeshBasicMaterial({
                  color: tint, transparent: true, opacity: op,
                  blending: THREE.AdditiveBlending, depthWrite: false
                })
              );
              [-0.38, 0.38].forEach((fx) => {
                const core = plumeCone(0.085, 1.15, 0.95, 0xffffff);
                core.rotation.x = Math.PI / 2;
                core.position.set(fx, 0.32, 2.52);
                const mid = plumeCone(0.16, 1.65, 0.42, 0xf2f5f8);
                mid.rotation.x = Math.PI / 2;
                mid.position.set(fx, 0.32, 2.78);
                const tail = plumeCone(0.26, 2.25, 0.16, 0xd8dde4);
                tail.rotation.x = Math.PI / 2;
                tail.position.set(fx, 0.33, 3.05);
                fl.add(core, mid, tail);
              });
              // Pale pool of light on the asphalt behind the pipes.
              const glow = new THREE.Mesh(
                new THREE.PlaneGeometry(2.4, 3.2),
                new THREE.MeshBasicMaterial({
                  color: 0xffffff, transparent: true, opacity: 0.22,
                  blending: THREE.AdditiveBlending, depthWrite: false
                })
              );
              glow.rotation.x = -Math.PI / 2;
              glow.position.set(0, 0.03, 3.1);
              fl.add(glow);
              fl.visible = false;

              // Swap the empty rig over to the real car.
              playerRig.clear();
              playerRig.add(holder);
              playerRig.add(fl);
              // The rig also carries the flame billboards and their ground glow,
              // so its bounds are not the car's. Expose the car group itself for
              // measurement and debugging.
              window.__nitrousCarHolder = holder;
              playerFlames = fl;
              glbReady();
            }, undefined, (err) => {
              // ── GLB OR NOTHING ──────────────────────────────────────────
              // This used to build a procedural stand-in car on failure. The
              // user's rule is explicit: never fall back to JS, always use the
              // GLB. A stand-in that looks nothing like the hero car is worse
              // than an empty bay, because it silently hides the real problem.
              // So: reveal the failure, and try once more with a cache-buster
              // in case it was a stale/CDN-mangled response.
              console.error('[nitrous] hero car GLB failed to load:', err && err.message);
              if (carVeil) carVeil.classList.add('is-done');
              const box = viewport.querySelector('[data-n="car-error"]');
              if (box) box.hidden = false;
              if (!carRetried && !destroyed) {
                carRetried = true;
                setTimeout(() => {
                  if (destroyed) return;
                  loadCarGlb(glbUrl + (glbUrl.indexOf('?') < 0 ? '?retry=1' : '&retry=1'));
                }, 900);
              }
            });
            loadCarGlb(glbUrl);
          } catch (err) {
            console.warn('[nitrous] car loader unavailable', err);
          }
        } else {
          // No GLTFLoader at all: do not fake a car.
          console.error('[nitrous] no GLTFLoader available, hero car cannot load');
          if (carVeil) carVeil.classList.add('is-done');
        }
        // Safety: never leave the veil up if the loader silently stalls.
        setTimeout(() => { if (carVeil && !playerRig.children.length) carVeil.classList.add('is-done'); }, 12000);
      }

      // ── Race, Showroom Orbit & Smoke Plume VFX State ───────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'garage';
      let destroyed = false, rafId = 0, lastTs = performance.now(), elapsed = 0;
      let orbitAng = 0.58, orbitPitch = 0.24, orbitDist = 7.4, orbiting = false, orbitPx = 0, orbitPy = 0;
      let orbitHoldT = 0, turntableSpin = 0;
      // 1 -> 0 over ~1.1s while the hero car rolls into the bay on load.
      let carRollInT = 0;
      // One-shot flags so approach banners fire once per race.
      let tunnelCued = [false, false, false, false];

      // Pressurized N2O smoke plume particles (matches #dontoliver page smoke!)
      let smokePts = [];
      function spawnNitrousSmoke(count = 16, centerBurst = false) {
        for (let i = 0; i < count; i++) {
          if (smokePts.length > 68) smokePts.shift();
          const leftSide = i % 2 === 0;
          smokePts.push({
            x: centerBurst ? W * (0.35 + Math.random() * 0.3) : W * (leftSide ? 0.43 : 0.57) + (Math.random() - 0.5) * 26,
            y: centerBurst ? H * (0.42 + Math.random() * 0.22) : H * 0.78 + (Math.random() - 0.5) * 14,
            vx: centerBurst ? (Math.random() - 0.5) * 320 : (leftSide ? -1 : 1) * (40 + Math.random() * 110),
            vy: centerBurst ? -40 - Math.random() * 90 : 35 + Math.random() * 95,
            r: centerBurst ? 26 + Math.random() * 44 : 18 + Math.random() * 26,
            life: 1.0,
            tint: Math.random() < 0.5 ? '255,255,255' : '236,238,240'
          });
        }
      }

      // Race telemetry
      let raceState = 'idle'; // 'idle' | 'brief' | 'count' | 'go' | 'paused' | 'crash' | 'done'
      let pausedFromState = 'go';
      let countT = 0, lastCountStep = 4;
      let playerZ = 0, playerX = 0, playerVx = 0, speedKmh = 0, topSpeedKmh = 0;
      let n2o = 100, boosting = false, wasBoosting = false, slamT = 0, raceMs = 0;
      function topUpNitro(amount) { n2o = Math.min(100, n2o + Math.max(0, amount || 0)); }
      // 0..1 ramp used for the boost surge (camera shove + streak intensity).
      let boostShove = 0;
      let boostFlash = 0;
      let shields = 3, crashCd = 0, checkpointZ = 0, lastHitMs = 0;
      // Impact presentation: camera shake + white frame + deck bookmark.
      let crashShakeT = 0, crashFlashT = 0, deckPausedByCrash = false;
      let shakeT = 0, slowFrameAvg = 16.6;
      const keys = Object.create(null);
      const pads = { left: false, right: false, n2o: false, brake: false };
      const engine = createEngineSynth();
      const startTones = createStartTones();

      // Sample points along the curved HUD & pause SVG route polyline
      function sampleMiniPt(t, large) {
        const u = Math.max(0, Math.min(1, t));
        const pts = large
          ? [[16, 36], [56, 26], [92, 16], [118, 18], [168, 28], [224, 24], [276, 14], [324, 14]]
          : [[10, 34], [36, 24], [58, 15], [74, 16], [108, 26], [134, 26], [174, 13], [210, 14]];
        const seg = u * (pts.length - 1);
        const i = Math.min(pts.length - 2, Math.floor(seg));
        const f = seg - i;
        return [
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
        ];
      }

      function updateRouteMaps(pct01) {
        const [mx, my] = sampleMiniPt(pct01, false);
        if (mapClipEl) mapClipEl.setAttribute('width', String(Math.max(4, mx + 2)));
        if (mapDotEl) {
          mapDotEl.setAttribute('cx', mx.toFixed(1));
          mapDotEl.setAttribute('cy', my.toFixed(1));
        }
        const [px, py] = sampleMiniPt(pct01, true);
        if (prClipEl) prClipEl.setAttribute('width', String(Math.max(8, px + 2)));
        if (prDotEl) {
          prDotEl.setAttribute('cx', px.toFixed(1));
          prDotEl.setAttribute('cy', py.toFixed(1));
        }
      }

      function renderShields() {
        if (!shieldsEl) return;
        const bars = shieldsEl.querySelectorAll('i');
        bars.forEach((b, idx) => {
          b.classList.toggle('is-lost', idx >= shields);
        });
      }

      // Draw crisp rotating monochrome N-DISC coin in briefing modal
      // Rotating N-DISC coin in the briefing modal, drawn from the same photo
      // cut-out the road pickups use (assets/models/props/ndisc-coin.png) so the
      // card and the thing you collect are literally the same object.
      let briefCoinTex = null, briefCoinReady = false;
      function ensureBriefCoinTex() {
        if (briefCoinTex) return briefCoinTex;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { briefCoinReady = true; };
        img.onerror = () => {};
        img.src = new URL((window.__NITROUS_COIN_PNG) || 'assets/models/props/ndisc-coin.png', document.baseURI || location.href).href;
        briefCoinTex = img;
        return img;
      }

      function drawBriefCoin(t) {
        if (!coinCv || briefEl.hidden) return;
        const c = coinCv.getContext('2d');
        const cw = coinCv.width, ch = coinCv.height;
        c.clearRect(0, 0, cw, ch);
        const img = ensureBriefCoinTex();
        // Horizontal squash = the coin turning about its vertical axis. Never
        // fully edge-on: at 0.16 the printed face still reads.
        const spinX = Math.max(0.16, Math.abs(Math.cos(t * 1.9)));
        const cx = cw * 0.5, cy = ch * 0.5;
        c.save();
        // Ground shadow
        c.fillStyle = 'rgba(17,17,17,0.10)';
        c.beginPath();
        c.ellipse(cx, cy + ch * 0.38, ch * 0.26 * spinX + ch * 0.09, ch * 0.05, 0, 0, Math.PI * 2);
        c.fill();
        c.translate(cx, cy - 2 + Math.sin(t * 3.2) * 2.5);
        c.scale(spinX, 1);
        if (briefCoinReady) {
          const d = ch * 0.86;
          c.drawImage(img, -d / 2, -d / 2, d, d);
        } else {
          // First frames before decode: a plain metal disc, never a blank hole.
          const g = c.createRadialGradient(-ch * 0.1, -ch * 0.12, 2, 0, 0, ch * 0.42);
          g.addColorStop(0, '#e6e8ea');
          g.addColorStop(0.6, '#b9bfc6');
          g.addColorStop(1, '#5d646c');
          c.fillStyle = g;
          c.beginPath(); c.arc(0, 0, ch * 0.42, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }

      // Draw sleek rotating monochrome white Porsche turntable preview in Pause modal (zero extra WebGL context!)
      function drawPauseCar(t) {
        if (!pauseCarCv || pauseModal.hidden) return;
        const c = pauseCarCv.getContext('2d');
        const cw = pauseCarCv.width, ch = pauseCarCv.height;
        c.clearRect(0, 0, cw, ch);
        const cx = cw * 0.5, cy = ch * 0.62;
        const ang = t * 0.72;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);

        // Soft studio glow & turntable ring
        const bg = c.createRadialGradient(cx, cy - 18, 12, cx, cy, 175);
        bg.addColorStop(0, 'rgba(255,255,255,0.14)');
        bg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = bg;
        c.fillRect(0, 0, cw, ch);

        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(cx, cy + 20, 146, 28, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.08)';
        c.beginPath(); c.ellipse(cx, cy + 20, 118, 22, 0, 0, Math.PI * 2); c.stroke();

        // 3D orthographic turntable projection of sculpted endurance Porsche profile
        const proj = (x, y, z) => {
          const rx = x * cosA - z * sinA;
          const rz = x * sinA + z * cosA;
          const p = 1 / (1 + rz * 0.0022);
          return [cx + rx * p, cy + 12 - y * p + rz * 0.19 * p, rz];
        };

        const poly = (pts, fill, stroke, lw = 1) => {
          c.beginPath();
          pts.forEach((pt, idx) => {
            const [px, py] = proj(pt[0], pt[1], pt[2]);
            if (idx === 0) c.moveTo(px, py); else c.lineTo(px, py);
          });
          c.closePath();
          if (fill) { c.fillStyle = fill; c.fill(); }
          if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
        };

        // Ground shadow under chassis
        poly([[-112, -2, -46], [112, -2, -46], [112, -2, 46], [-112, -2, 46]], 'rgba(0,0,0,0.58)');

        // Wheels (sorted back-to-front)
        const wheelCoords = [[-66, 14, -44], [66, 14, -44], [-66, 14, 44], [66, 14, 44]]
          .map((w) => ({ w, z: w[0] * sinA + w[2] * cosA }))
          .sort((a, b) => b.z - a.z);
        wheelCoords.forEach(({ w }) => {
          const [wx, wy] = proj(w[0], w[1], w[2]);
          const rx = Math.max(8, Math.abs(cosA) * 19 + 5);
          c.fillStyle = '#090b10';
          c.beginPath(); c.ellipse(wx, wy, rx, 19, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.52)';
          c.lineWidth = 2;
          c.beginPath(); c.ellipse(wx, wy, rx * 0.58, 11, 0, 0, Math.PI * 2); c.stroke();
        });

        // Lower body white metallic sides + hood + deck
        const sideProf = [[-108, 12], [-104, 28], [-62, 34], [-18, 36], [56, 35], [104, 26], [110, 12]];
        const faces = [
          {
            z: proj(0, 22, -42)[2],
            draw: () => poly(sideProf.map(([x, y]) => [x, y, -42]), '#d8dee9', 'rgba(255,255,255,0.65)', 1)
          },
          {
            z: proj(0, 22, 42)[2],
            draw: () => poly(sideProf.map(([x, y]) => [x, y, 42]), '#f4f6fa', '#ffffff', 1.1)
          },
          {
            z: proj(106, 20, 0)[2],
            draw: () => {
              poly([[104, 26, -42], [104, 26, 42], [110, 12, 42], [110, 12, -42]], '#e5e9f0', 'rgba(255,255,255,0.5)');
              // White LED headlights
              poly([[107, 22, -34], [107, 22, -18], [109, 17, -18], [109, 17, -34]], '#ffffff');
              poly([[107, 22, 18], [107, 22, 34], [109, 17, 34], [109, 17, 18]], '#ffffff');
            }
          },
          {
            z: proj(-106, 20, 0)[2],
            draw: () => {
              poly([[-104, 28, -42], [-104, 28, 42], [-108, 12, 42], [-108, 12, -42]], '#1f2430', 'rgba(255,255,255,0.35)');
              // Signature crimson full-width Porsche tail lightbar
              poly([[-106, 24, -36], [-106, 24, 36], [-106, 20, 36], [-106, 20, -36]], '#ff1e2d');
            }
          }
        ].sort((a, b) => b.z - a.z);
        faces.forEach((f) => f.draw());

        // Top white hood & rear deck
        poly([[-104, 28, -42], [104, 26, -42], [104, 26, 42], [-104, 28, 42]], '#ffffff', 'rgba(15,23,42,0.18)', 0.9);
        // Dark sculpted glasshouse cabin dome
        poly([[-52, 34, -30], [-14, 58, -24], [24, 56, -24], [54, 34, -30]], '#11151f', 'rgba(255,255,255,0.32)', 0.9);
        poly([[-52, 34, 30], [-14, 58, 24], [24, 56, 24], [54, 34, 30]], '#171c28', 'rgba(255,255,255,0.42)', 0.9);
        poly([[-14, 58, -24], [24, 56, -24], [24, 56, 24], [-14, 58, 24]], '#f8fafc', '#ffffff', 0.9);
        poly([[24, 56, -24], [54, 34, -30], [54, 34, 30], [24, 56, 24]], 'rgba(15,23,42,0.88)', 'rgba(255,255,255,0.45)', 0.9);
        poly([[-52, 34, -30], [-14, 58, -24], [-14, 58, 24], [-52, 34, 30]], 'rgba(15,23,42,0.9)', 'rgba(255,255,255,0.28)', 0.9);

        // Carbon swan-neck rear GT/LMP endurance wing
        poly([[-114, 50, -45], [-92, 48, -45], [-92, 48, 45], [-114, 50, 45]], '#0d1017', 'rgba(255,255,255,0.75)', 1.1);
      }

      function initBoostPads() {
        boostPads = [];
        for (let d = 420; d < TOTAL_DIST - 300; d += 460) {
          boostPads.push({ z: d, x: ((Math.floor(d / 460) % 3) - 1) * 3.8, hit: false });
        }
      }

      function initSongDiscs() {
        songDiscs = [];
        // 16 discs, but placed structurally rather than evenly spaced: four
        // inside each city's bore (the part of the route that used to be dead
        // air), plus the remainder spread along the approaches. The lane
        // sequence alternates so a bore always has two left and two right.
        const laneSeq = [0, -3.2, 3.0, -1.5, 3.4, -3.4, 1.2, 0, -2.8, 2.8, 0.4, -3.6, 3.2, -1.2, 2.2, 0];
        const spots = [];
        // in-bore discs first
        ROUTE_STAGES.forEach((st, si) => {
          const t = st.tunnel || {};
          const n = t.coins || 4;
          const start = stageZ(si, (t.at || 0) + 60);
          const end = stageZ(si, (t.at || 0) + (t.len || 200) - 40);
          for (let k = 0; k < n; k++) {
            spots.push(Math.round(start + ((end - start) * k) / Math.max(1, n - 1)));
          }
        });
        // fill the rest along the open road, avoiding the bores
        const inBore = (z) => ROUTE_STAGES.some((st, si) => {
          const t = st.tunnel || {};
          const a = stageZ(si, t.at || 0);
          return z > a - 30 && z < a + (t.len || 0) + 30;
        });
        let z = 200;
        while (spots.length < 16 && z < TOTAL_DIST - 200) {
          if (!inBore(z)) spots.push(z);
          z += Math.max(120, TOTAL_DIST / 18);
        }
        spots.sort((a, b) => a - b);

        for (let i = 0; i < 16; i++) {
          const item = albumQueue[i] || DEFAULT_ALBUM_16[i];
          const zPos = spots[i] != null ? spots[i] : Math.round(240 + (i / 15) * (TOTAL_DIST - 460));
          songDiscs.push({
            idx: i,
            n: item.n,
            title: item.title,
            feat: item.feat,
            yt: item.yt,
            z: zPos,
            x: laneSeq[i % laneSeq.length],
            collected: false
          });
        }
        updateSongHud();
      }

      function clearRivals() {
        rivals.forEach((rv) => {
          if (rv.mesh && raceGroup) raceGroup.remove(rv.mesh);
        });
        rivals = [];
      }

      function spawnRivals() {
        clearRivals();
        const lanes = [-4.2, -1.8, 1.8, 4.2, 0];
        for (let i = 0; i < 5; i++) {
          // GLB ONLY. There used to be a procedural stand-in here that painted a
          // box-Porsche on the road when the real model had not streamed yet —
          // so for the first seconds of every race the rivals were a different
          // car from the one that eventually appeared. If the template is not
          // ready the rival gets no mesh for now; p11 re-dresses the field the
          // moment the GLB lands.
          const glbRival = cachedGlbTemplate ? buildRivalCarFromGlb(i) : null;
          const mesh = glbRival;
          if (mesh && raceGroup) raceGroup.add(mesh);
          rivals.push({
            z: 28 + i * 24,
            x: lanes[i],
            baseX: lanes[i],
            spdKmh: 248 + i * 16 + (i % 2) * 8,
            ph: i * 1.4,
            mesh,
            wheels: []
          });
        }
      }

      function updateBestLabel() {
        const b = Number(localStorage.getItem(STORE_BEST) || 0);
        bestEl.textContent = b > 0 ? fmtMs(b) : '--:--.--';
      }

      function syncPauseSoundLabel() {
        if (pSoundBtn) pSoundBtn.textContent = hub.isSfxOn() ? 'SOUND: ON' : 'SOUND: OFF';
      }

      function openPauseModal() {
        if (mode !== 'race' || (raceState !== 'go' && raceState !== 'count')) return;
        pausedFromState = raceState;
        raceState = 'paused';
        if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
        boosting = false;
        engine.update(0, false, false);
        const pct01 = Math.max(0, Math.min(1, playerZ / TOTAL_DIST));
        const pct = Math.round(pct01 * 100);
        const got = songDiscs.filter((d) => d.collected).length;
        const sec = ROUTE_SECTORS[activeSectorIdx] || ROUTE_SECTORS[0];
        if (pStageEl) pStageEl.textContent = `STAGE ${sec.lv} / 4`;
        if (pCityEl) pCityEl.textContent = sec.name;
        if (pTracksEl) pTracksEl.textContent = `${pad2(got)} / 16`;
        if (pProgEl) pProgEl.textContent = `${pct}%`;
        if (pTimeEl) pTimeEl.textContent = fmtMs(raceMs);
        if (pLeftEl) pLeftEl.textContent = `${Math.max(0, 100 - pct)}% LEFT`;
        // Light the checkpoint strip: a bore is banked once its mouth is behind
        // the player, which is the same condition the race loop tests.
        if (pCpsEl) {
          const nodes = pCpsEl.querySelectorAll('[data-cp]');
          nodes.forEach((node) => {
            const ci = Number(node.getAttribute('data-cp'));
            const t = (ROUTE_STAGES[ci] && ROUTE_STAGES[ci].tunnel) || {};
            const cpZ = stageZ(ci, (t.at || 0) + 12);
            node.classList.toggle('is-banked', checkpointZ >= cpZ && playerZ >= cpZ);
            node.classList.toggle('is-next', !node.classList.contains('is-banked') && stageAt(playerZ) === ci);
          });
        }
        updateRouteMaps(pct01);
        syncPauseSoundLabel();
        pauseModal.hidden = false;
        dtSfx('tick');
      }

      function resumeFromPause() {
        if (raceState !== 'paused') return;
        pauseModal.hidden = true;
        raceState = pausedFromState || 'go';
        lastTs = performance.now();
        dtSfx('tick');
      }

      function openCrashModal() {
        // A crash has to *read* as a crash: the car stops dead, the deck cuts,
        // a white impact frame flashes and a low thud plays. Previously this
        // only un-hid a dialog while the synth engine kept droning and the
        // music carried on, so it felt like a pause rather than a wipe-out.
        if (raceState === 'crash') return;
        const impactKmh = Math.round(speedKmh);
        raceState = 'crash';
        if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
        boosting = false;
        speedKmh = 0;
        playerVx = 0;
        boostShove = 0;
        engine.update(0, false, false);
        crashShakeT = 0.85;
        crashFlashT = 1.0;
        startTones.crash();
        // Music drops out for the impact, then the deck is left paused: you are
        // out of the run until you choose to recover, so it should not play on.
        try {
          if (deckPlayer && (deckPlayer.state.playing || (typeof filePlayer !== 'undefined' && filePlayer.state.playing))) {
            deckPlayer.pause();
            if (typeof filePlayer !== 'undefined') filePlayer.pause();
            radioPlaying = false;
            deckPausedByCrash = true;
            if (rPlayBtn) rPlayBtn.textContent = 'PLAY';
            if (radioEl) radioEl.classList.remove('is-playing');
            if (rSub) rSub.textContent = 'PAUSED · CRASH';
          }
        } catch {}
        const sec = ROUTE_SECTORS[activeSectorIdx] || ROUTE_SECTORS[0];
        const got = songDiscs.filter((d) => d.collected).length;
        if (crashTitleEl) crashTitleEl.textContent = '/// YOU CRASHED';
        if (crashDesc) {
          crashDesc.textContent = `You hit a rival car in ${sec.name} at ${impactKmh} km/h with ${shields} shield${shields === 1 ? '' : 's'} left (${pad2(got)} / 16 tracks collected). Restarting sends you back to the start line — or end the run.`;
        }
        if (crashSpeedEl) crashSpeedEl.textContent = impactKmh + ' KM/H';
        if (crashCpEl) crashCpEl.textContent = 'START';
        if (crashShieldsEl) crashShieldsEl.textContent = String(shields);
        crashModal.hidden = false;
        const shell = viewport.querySelector('[data-n="crash-modal"] .mg-dt-crash');
        if (shell) {
          shell.classList.remove('is-impact');
          void shell.offsetWidth;   // restart the impact animation
          shell.classList.add('is-impact');
        }
        dtSfx('tick');
      }

      function applyModeVisibility() {
        const isGarage = mode === 'garage';
        garageUi.hidden = !isGarage;
        raceHud.hidden = isGarage;
        progEl.hidden = isGarage;
        tachoEl.hidden = isGarage;
        pedalsEl.hidden = isGarage;
        if (radioEl) radioEl.classList.toggle('is-race-mode', !isGarage);
        if (lvBanner) lvBanner.classList.remove('is-show');
        if (songToastEl) songToastEl.classList.remove('is-show');
        finishEl.hidden = true;
        briefEl.hidden = true;
        pauseModal.hidden = true;
        crashModal.hidden = true;
        lightsEl.hidden = true;
        countEl.hidden = true;
        slamEl.classList.remove('is-active');
        hintEl.textContent = isGarage
          ? 'Drag to orbit 360° · [M] Play/Pause · [1-5] Songs · [[ ]] Prev/Next · [K] Move Songs · [C] Cam · [R] Rev · [H] Lights · [?] Keys'
          : 'A/D Steer · SPACE/SHIFT Boost · [M] Radio · [1-5] Songs · [[ ]] Prev/Next · [K] Move Songs · [C] Cam · [P/ESC] Pause · [?] Keys';

        if (THREE && scene) {
          scene.background = isGarage ? bgGarageCol : bgRaceCol;
          scene.fog.color.copy(isGarage ? fogGarageCol : fogRaceCol);
          scene.fog.density = isGarage ? 0.011 : 0.0085;
          // The bay has its own lighting; the highway overrides it per city in
          // p20. Restore the studio rig on the way back so the turntable is not
          // left lit like a night freeway.
          if (isGarage && window.__nitrousLights) {
            const L = window.__nitrousLights;
            if (L.hemi) L.hemi.intensity = 1.45;
            if (L.key) L.key.intensity = 1.75;
            if (L.fill) L.fill.intensity = 0.55;
            if (L.rim) L.rim.intensity = 0.85;
            if (L.bounce) L.bounce.intensity = 0.42;
            if (renderer) renderer.toneMappingExposure = 1.24;
          }
          if (garageGroup) garageGroup.visible = isGarage;
          if (raceGroup) raceGroup.visible = !isGarage;
          if (playerRig) {
            playerRig.position.set(0, isGarage ? 0.10 : 0, 0);
            playerRig.rotation.set(0, 0, 0);
          }
          if (playerFlames) playerFlames.visible = false;
        }
        setRoomAmbience(isGarage);
      }

      function beginLaunchSequence() {
        briefEl.hidden = true;
        engine.start();
        dtSfx('whoosh');
        // START THE RACE IN SILENCE.
        //
        // This used to force the deck on at launch ("auto-start official
        // NITROUS album song on user launch gesture"). The result was music
        // nobody asked for: it started on every race, whether or not the player
        // had ever pressed play. Music is now strictly opt-in — the deck plays
        // only while `radioPlaying` is true, which only the user's own play
        // button (or a keyboard track shortcut) sets.
        //
        // If the user IS listening, the deck is already playing and nothing
        // needs doing here.
        if (radioPlaying) {
          try { deckPlayer.play(); } catch {}
        }
        raceState = 'count';
        countT = 2.45;
        lastCountStep = 4;
        lightDots.forEach((d) => { d.className = ''; });
        if (lightsLbl) lightsLbl.textContent = 'GET READY';
        lightsEl.hidden = false;
        countEl.hidden = true;
      }

      // Guarantee the hero car is present before the countdown, even if the
      // GLB is still streaming (empty rig) or failed to load entirely.
      function ensureRaceCar() {
        if (!playerRig) return;
        if (playerRig.children.length) { playerRig.visible = true; return; }
        // NO PROCEDURAL CAR. This used to build a JS box-Porsche here whenever
        // the GLB had not arrived yet, which is how a stand-in ended up on the
        // start line. The user's rule is GLB or nothing, so the rig simply
        // stays invisible and the loading veil stays up until the real model
        // lands; p11 calls glbReady() at that point and reveals the car.
        playerRig.visible = false;
      }

      function startRace(skipBriefing = false) {
        mode = 'race';
        applyModeVisibility();
        setRoomAmbience(false);
        playerZ = 0; playerX = 0; playerVx = 0; speedKmh = 0; topSpeedKmh = 0;
        n2o = 100; boosting = false; wasBoosting = false; raceMs = 0; slamT = 0;
        shields = 3; crashCd = 0; checkpointZ = 0; lastHitMs = 0;
        boostShove = 0; boostFlash = 0; tunnelCued = [false, false, false, false];
        carRollInT = 0; turntableSpin = 0;
        // Hand the rig back from the turntable in a known state. Without this
        // the garage's accumulated spin leaked into the race as a stale yaw.
        if (playerRig) {
          playerRig.rotation.set(0, 0, 0);
          playerRig.position.set(0, 0, 0);
        }
        if (turntable) turntable.rotation.y = 0;
        renderShields();
        activeSectorIdx = 0;
        if (sectorEl) sectorEl.textContent = ROUTE_SECTORS[0].name;
        if (lvEl) lvEl.textContent = '1 / 4';
        if (THREE && scene) {
          bgRaceCol.setHex(ROUTE_SECTORS[0].bgHex);
          fogRaceCol.setHex(ROUTE_SECTORS[0].fogHex);
          scene.background = bgRaceCol;
          scene.fog.color.copy(fogRaceCol);
        }
        ensureRaceCar();
        initBoostPads();
        initSongDiscs();
        spawnRivals();
        updateRouteMaps(0);
        updateBestLabel();
        if (renderer && scene && camera) updateHighwayGeometry();

        let savedSkip = false;
        try { savedSkip = localStorage.getItem(STORE_BRIEF_SKIP) === '1'; } catch {}
        if (!skipBriefing && !savedSkip) {
          raceState = 'brief';
          if (briefSkipCb) briefSkipCb.checked = false;
          briefEl.hidden = false;
        } else {
          beginLaunchSequence();
        }
      }

      function finishRace(earlyRetire = false) {
        raceState = 'done';
        crashModal.hidden = true;
        pauseModal.hidden = true;
        lightsEl.hidden = true;
        if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
        boosting = false;
        if (playerFlames) playerFlames.visible = false;
        dtSfx('playVoice');

        const pos = 1 + rivals.filter((r) => r.z > playerZ).length;
        const uname = (userInp.value || 'DRIVER').toUpperCase().trim() || 'DRIVER';
        const gotCount = songDiscs.filter((d) => d.collected).length;
        const fullStamp = !earlyRetire && gotCount >= 16;
        const top = earlyRetire ? loadLb() : saveLb(uname, raceMs);
        updateBestLabel();
        const personalBest = Number(localStorage.getItem(STORE_BEST) || 0);

        if (!earlyRetire) {
          // Hardened Supabase score: matches schema.sql (nitrous/race time_ms 28000..1800000, score <= 2500)
          const clampedMs = Math.max(28000, Math.min(1800000, Math.round(raceMs)));
          const scoreVal = Math.max(100, Math.min(2500, Math.round(60000000 / clampedMs) + gotCount * 15));
          hub.recordScore('nitrous', 'race', Math.min(2500, scoreVal), {
            timeMs: clampedMs,
            meta: { car: HERO_CAR.name, topKmh: Math.round(topSpeedKmh), topMph: kmhToMph(topSpeedKmh), pos, tracks: gotCount }
          });
        }

        // Check official track reward unlocks
        const prevUnlocks = loadUnlocks();
        const newly = [];
        if (!earlyRetire) {
          REWARDS.forEach((r) => {
            if (r.unlock(raceMs) && !prevUnlocks.includes(r.id)) {
              prevUnlocks.push(r.id);
              newly.push(r.title);
            }
          });
          saveUnlocks(prevUnlocks);
          renderRewards();
        }

        let browseIdx = 0;
        let songsOpen = false;
        const renderResultHtml = () => {
          const collectedSet = new Set(songDiscs.filter((d) => d.collected).map((d) => d.n));
          const focusSong = albumQueue[browseIdx] || albumQueue[0];
          const pctDone = Math.round(Math.min(100, (playerZ / TOTAL_DIST) * 100));
          finishPanel.innerHTML = `
            <div class="mg-dt-res">
              <div class="mg-dt-res__head">
                <div>
                  <div class="mg-dt-res__eye">${earlyRetire ? 'RUN RECORDED · RETIRED AT ' + pctDone + '%' : 'CHECKERED FLAG · STUTTGART TO LOS ANGELES'}</div>
                  <div class="mg-dt-res__driver"><small>DRIVER</small><h2>${uname}</h2></div>
                  ${newly.length ? `<div class="mg-dt-res__unlock">UNLOCKED BONUS: <strong>${newly.join(' · ')}</strong></div>` : ''}
                </div>
                <div class="mg-dt-res__stamp ${fullStamp ? 'is-earned' : ''}" title="${fullStamp ? '16/16 NITROUS Stamp Earned' : 'Collect all 16 tracks for full N stamp'}">
                  <span>N</span>
                  <small>${fullStamp ? '16/16 STAMP' : pad2(gotCount) + ' / 16'}</small>
                </div>
              </div>

              <div class="mg-dt-res__grid">
                <div><small>FINISH</small><strong>${earlyRetire ? 'DNF' : 'P' + pos}</strong></div>
                <div><small>ELAPSED TIME</small><strong>${fmtMs(raceMs)}</strong></div>
                <div><small>TOP SPEED</small><strong>${kmhToMph(topSpeedKmh)} MPH</strong></div>
                <div><small>PERSONAL BEST</small><strong>${personalBest > 0 ? fmtMs(personalBest) : '--:--.--'}</strong></div>
              </div>

              <div class="mg-dt-res__tbar">
                <div class="mg-dt-res__tbar-hd">
                  <span>TRACK COLLECTION · <strong>${pad2(gotCount)} / 16</strong></span>
                  <button type="button" class="mg-dt-pill-toggle" data-res="toggle-songs">${songsOpen ? 'HIDE SONGS' : 'SONGS (16) · MOVE / PLAY'}</button>
                </div>
                <div class="mg-dt-res__meter"><i style="width:${Math.round((gotCount / 16) * 100)}%"></i></div>
              </div>

              ${songsOpen ? `
                <div class="mg-dt-res__songs">
                  <div class="mg-dt-res__browser">
                    <button type="button" data-res="s-prev">PREV</button>
                    <div class="mg-dt-res__focus">
                      <small>${pad2(browseIdx + 1)} / 16 · ${collectedSet.has(focusSong.n) ? 'COLLECTED' : 'MISSED'}</small>
                      <strong>${focusSong.title}</strong>
                      <span>${focusSong.feat}</span>
                    </div>
                    <button type="button" data-res="s-play">PLAY</button>
                    <button type="button" data-res="s-next">NEXT</button>
                  </div>
                  <div class="mg-dt-res__slist">
                    ${albumQueue.map((s, idx) => `
                      <div class="mg-dt-res__srow ${collectedSet.has(s.n) ? 'is-got' : ''} ${idx === browseIdx ? 'is-focus' : ''}">
                        <span class="mg-dt-res__sn">${pad2(idx + 1)}</span>
                        <span class="mg-dt-res__st">${s.title} <small>${s.feat}</small></span>
                        <span class="mg-dt-res__sact">
                          <button type="button" data-rsplay="${idx}">PLAY</button>
                          <button type="button" data-rsmv="${idx}" data-rsdir="-1" ${idx === 0 ? 'disabled' : ''}>UP</button>
                          <button type="button" data-rsmv="${idx}" data-rsdir="1" ${idx === albumQueue.length - 1 ? 'disabled' : ''}>DN</button>
                        </span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="mg-dt-lb">
                ${top.slice(0, 5).map((row, idx) => `
                  <div class="mg-dt-lb__row ${row.you ? 'is-you' : ''}">
                    <span>#${idx + 1}</span>
                    <strong>${row.name}</strong>
                    <small>${row.car}</small>
                    <b>${fmtMs(row.timeMs)}</b>
                  </div>
                `).join('')}
              </div>

              <div class="mg-dt-res__acts">
                <button class="mg-dt-slant mg-dt-slant--white" type="button" data-f="again"><span>DRIVE AGAIN</span></button>
                <button class="mg-dt-slant mg-dt-slant--dark" type="button" data-f="lb"><span>LEADERBOARD</span></button>
                <button class="mg-dt-slant mg-dt-slant--dark" type="button" data-f="garage"><span>GARAGE</span></button>
              </div>
            </div>
          `;
          finishPanel.querySelector('[data-f="again"]').addEventListener('click', () => startRace(true));
          finishPanel.querySelector('[data-f="lb"]').addEventListener('click', () => hub.openLeaderboard());
          finishPanel.querySelector('[data-f="garage"]').addEventListener('click', () => {
            mode = 'garage';
            raceState = 'idle';
            applyModeVisibility();
          });
          const togBtn = finishPanel.querySelector('[data-res="toggle-songs"]');
          if (togBtn) togBtn.addEventListener('click', () => { songsOpen = !songsOpen; renderResultHtml(); });
          const sp = finishPanel.querySelector('[data-res="s-prev"]');
          const sn = finishPanel.querySelector('[data-res="s-next"]');
          const spl = finishPanel.querySelector('[data-res="s-play"]');
          if (sp) sp.addEventListener('click', () => { browseIdx = (browseIdx - 1 + albumQueue.length) % albumQueue.length; renderResultHtml(); });
          if (sn) sn.addEventListener('click', () => { browseIdx = (browseIdx + 1) % albumQueue.length; renderResultHtml(); });
          if (spl) spl.addEventListener('click', () => {
            const al = albumQueue[browseIdx];
            if (al) { radioPlaying = true; mountTrackIframe(al.yt, al.title, `TRACK ${al.n} · ${al.feat}`, al.audioKey); }
          });
          finishPanel.querySelectorAll('[data-rsplay]').forEach((b) => {
            b.addEventListener('click', () => {
              browseIdx = Number(b.getAttribute('data-rsplay'));
              const al = albumQueue[browseIdx];
              if (al) { radioPlaying = true; mountTrackIframe(al.yt, al.title, `TRACK ${al.n} · ${al.feat}`, al.audioKey); }
              renderResultHtml();
            });
          });
          finishPanel.querySelectorAll('[data-rsmv]').forEach((b) => {
            b.addEventListener('click', () => {
              const i = Number(b.getAttribute('data-rsmv'));
              const d = Number(b.getAttribute('data-rsdir'));
              moveSongItem('album', i, i + d);
              browseIdx = Math.max(0, Math.min(albumQueue.length - 1, i + d));
              renderResultHtml();
            });
          });
        };

        finishEl.hidden = false;
        renderResultHtml();
      }

      // START RACE is a two-step: tap opens the name gate, submitting the gate
      // launches. If a name is already stored we pre-fill it and put the caret
      // in the field, so returning players tap twice and keep their name.
      function openNameGate() {
        if (!nameGate) { startRace(false); return; }
        nameGate.hidden = false;
        if (gateErr) gateErr.hidden = true;
        try {
          gateInp.value = gateInp.value || (localStorage.getItem(STORE_USER) || '');
        } catch {}
        // Autofocus after the panel has painted so mobile keyboards behave.
        requestAnimationFrame(() => {
          try { gateInp.focus(); gateInp.select(); } catch {}
        });
      }

      function closeNameGate() {
        if (nameGate) nameGate.hidden = true;
      }

      startBtn.addEventListener('click', openNameGate);
      if (gateCancel) gateCancel.addEventListener('click', closeNameGate);
      if (nameGate) {
        nameGate.addEventListener('click', (e) => {
          // Tap on the darkened backdrop closes the gate; taps inside the card
          // must not, or the form eats its own clicks.
          if (e.target === nameGate) closeNameGate();
        });
      }
      if (nameForm) {
        nameForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const clean = (gateInp.value || '').toUpperCase().replace(/[^A-Z0-9_ -]/g, '').trim().slice(0, 14);
          if (!clean) {
            if (gateErr) gateErr.hidden = false;
            try { gateInp.focus(); } catch {}
            return;
          }
          gateInp.value = clean;
          try { localStorage.setItem(STORE_USER, clean); } catch {}
          if (typeof hub.setUsername === 'function') hub.setUsername(clean);
          if (gateErr) gateErr.hidden = true;
          closeNameGate();
          dtSfx('playVoice');
          startRace(false);
        });
      }
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nameGate && !nameGate.hidden) {
          e.preventDefault();
          closeNameGate();
        }
      });
      const camBtn = q('cam-btn');
      function cycleCam() {
        camMode = (camMode + 1) % 3;
        if (camBtn) camBtn.textContent = `CAM: ${CAM_LABELS[camMode]} [V]`;
        dtSfx('tick');
      }
      if (camBtn) camBtn.addEventListener('click', cycleCam);
      const pauseHudBtn = q('pause-btn');
      if (pauseHudBtn) pauseHudBtn.addEventListener('click', openPauseModal);

      // Briefing modal buttons
      const briefGoBtn = viewport.querySelector('[data-brief="go"]');
      const briefBackBtn = viewport.querySelector('[data-brief="back"]');
      if (briefGoBtn) briefGoBtn.addEventListener('click', () => {
        if (briefSkipCb && briefSkipCb.checked) {
          try { localStorage.setItem(STORE_BRIEF_SKIP, '1'); } catch {}
        }
        beginLaunchSequence();
      });
      if (briefBackBtn) briefBackBtn.addEventListener('click', () => {
        mode = 'garage';
        raceState = 'idle';
        applyModeVisibility();
      });

      // Monochrome /// GAME PAUSED modal actions
      viewport.querySelectorAll('[data-p]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-p');
          if (act === 'resume') resumeFromPause();
          else if (act === 'restart') startRace(true);
          else if (act === 'garage') {
            mode = 'garage';
            raceState = 'idle';
            applyModeVisibility();
          } else if (act === 'sound') {
            hub.toggleSfx();
            syncPauseSoundLabel();
          } else if (act === 'songs') {
            toggleRadioQueue(true);
          }
        });
      });

      // Crash checkpoint modal actions
      viewport.querySelectorAll('[data-cr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-cr');
          if (act === 'continue') {
            crashModal.hidden = true;
            // A CRASH SENDS YOU BACK TO THE START. Not to the last tunnel
            // checkpoint, and not to where you crashed.
            //
            // Respawning at a checkpoint put you back at speed 130 km/h with
            // the rivals still exactly where they were — and they drive at
            // 193-265 km/h, so they arrived on top of you within a second. The
            // simulation of that exact frame is 28 contact frames in 12 s, all
            // with the crash cooldown already expired: losing a race and then
            // being crashed again before you can steer. Starting from zero is
            // the honest penalty, and it also cannot be farmed as a shortcut.
            playerZ = 0;
            playerX = 0; playerVx = 0;
            speedKmh = 0;
            checkpointZ = 0;
            activeSectorIdx = 0;
            shields = 3; crashCd = 3.0;
            crashShakeT = 0; crashFlashT = 0;
            n2o = Math.max(0, n2o);
            renderShields();
            // Rebuild the field so nobody is parked on your bumper at the line.
            if (typeof clearRivals === 'function' && typeof spawnRivals === 'function') {
              spawnRivals();
            }
            raceState = 'go';
            lastTs = performance.now();
            // If the crash cut the deck, hand it back where it left off.
            if (deckPausedByCrash) {
              deckPausedByCrash = false;
              try {
                radioPlaying = true;
                // Resume whichever source was live when the crash cut it.
                if (typeof usingFallback !== 'undefined' && usingFallback) filePlayer.play();
                else deckPlayer.play();
                if (rPlayBtn) rPlayBtn.textContent = 'PAUSE';
                if (radioEl) radioEl.classList.add('is-playing');
              } catch {}
            }
            dtSfx('whoosh');
          } else if (act === 'end') {
            finishRace(true);
          } else if (act === 'restart') {
            deckPausedByCrash = false;
            startRace(true);
          }
        });
      });

      // Touch drive pedals
      viewport.querySelectorAll('[data-pad]').forEach((btn) => {
        const k = btn.getAttribute('data-pad');
        const set = (v) => { pads[k] = v; btn.classList.toggle('is-down', v); };
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
        btn.addEventListener('pointerup', () => set(false));
        btn.addEventListener('pointercancel', () => set(false));
        btn.addEventListener('pointerleave', () => set(false));
      });

      // Orbit camera controls inside Garage Showroom
      const onDown = (e) => {
        // A drag on the canvas has target === the <canvas> element, which has
        // no .closest() — calling it threw and killed the listener, so the car
        // could never be rotated by hand. Guard the type first.
        const tgt = e.target;
        if (mode !== 'garage') return;
        if (tgt && typeof tgt.closest === 'function' &&
            tgt.closest('button, input, .mg-dt-garage__card, .mg-dt-radio, .mg-lb-drawer')) return;
        orbiting = true; orbitPx = e.clientX; orbitPy = e.clientY;
      };
      const onMove = (e) => {
        if (!orbiting) return;
        orbitAng -= (e.clientX - orbitPx) * 0.0075;
        orbitPitch = Math.max(0.08, Math.min(0.62, orbitPitch + (e.clientY - orbitPy) * 0.0045));
        orbitPx = e.clientX; orbitPy = e.clientY;
      };
      const onUp = () => { orbiting = false; };
      const onWheel = (e) => {
        if (mode !== 'garage') return;
        orbitDist = Math.max(5.2, Math.min(11.5, orbitDist + Math.sign(e.deltaY) * 0.45));
      };
      const kbdToast = (msg, isMusic = false) => {
        if (typeof window.__showKbdToast === 'function') window.__showKbdToast(msg, isMusic);
      };
      function playDeckSlot(idx) {
        if (!TRACKS.length) return;
        trackIdx = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
        radioPlaying = true;
        mountTrackIframe();
        const tr = TRACKS[trackIdx];
        if (tr) kbdToast(`TRACK 0${trackIdx + 1} · ${tr.title}`, true);
      }
      function triggerGarageRev(label = 'FLAT-SIX REV · 8,400 RPM') {
        revFlashT = 0.85;
        dtSfx('whoosh');
        spawnNitrousSmoke(18, true);
        if (slamEl) {
          slamEl.classList.add('is-active');
          setTimeout(() => { if (slamEl && mode === 'garage') slamEl.classList.remove('is-active'); }, 460);
        }
        kbdToast(label);
      }
      const onKeyword = (ev) => {
        const w = ev && ev.detail && ev.detail.word;
        if (!w) return;
        if (w === 'centerstage' || w === 'party' || w === 'e85') {
          const hit = TRACKS.findIndex((t) => t.key === w);
          playDeckSlot(hit >= 0 ? hit : 0);
          ev.detail.handled = true;
        } else if (w === 'nitrous') {
          if (mode === 'garage') triggerGarageRev('NITROUS PURGE · STUDIO FLARE');
          else {
            spawnNitrousSmoke(24, true);
            n2o = Math.min(100, n2o + 25);
            dtSfx('whoosh');
            kbdToast('NITROUS PURGE +25% N2O');
          }
          ev.detail.handled = true;
        }
      };
      window.addEventListener('loxdpsy:keyword', onKeyword);

      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        if (e.ctrlKey || e.metaKey) return;
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (k === ' ' && mode === 'race') e.preventDefault();
        if ((k === ' ' || k === 'enter') && mode === 'race' && raceState === 'brief' && !e.repeat) {
          e.preventDefault();
          beginLaunchSequence();
          return;
        }
        if (k === 'p' && mode === 'race' && !e.repeat) {
          e.preventDefault();
          if (raceState === 'paused') resumeFromPause();
          else if (raceState === 'go' || raceState === 'count') openPauseModal();
          return;
        }
        // Global keyboard music controls inside NITROUS theater
        if (!e.altKey && !e.repeat) {
          if (k === 'm') {
            e.preventDefault();
            radioPlaying = !radioPlaying;
            mountTrackIframe();
            const tr = TRACKS[trackIdx];
            kbdToast(radioPlaying && tr ? `PLAYING · ${tr.title}` : 'RADIO PAUSED', radioPlaying);
            return;
          }
          if (e.key === ']') {
            e.preventDefault();
            playDeckSlot(trackIdx + 1);
            return;
          }
          if (e.key === '[') {
            e.preventDefault();
            playDeckSlot(trackIdx - 1);
            return;
          }
          if (['1', '2', '3', '4', '5'].includes(e.key)) {
            e.preventDefault();
            playDeckSlot(Number(e.key) - 1);
            return;
          }
          if (k === 'k') {
            e.preventDefault();
            toggleRadioQueue();
            kbdToast(rQueueEl && !rQueueEl.hidden ? 'MOVE SONGS OPEN' : 'MOVE SONGS CLOSED');
            return;
          }
          if ((k === 'c' || k === 'v')) {
            e.preventDefault();
            if (mode === 'race' && raceState === 'go') {
              cycleCam();
              kbdToast(['CAM · WIDE AUTOBAHN', 'CAM · LOW BUMPER', 'CAM · HOOD COCKPIT'][camMode] || 'CAM SWITCHED');
            } else if (mode === 'garage') {
              garageCamIdx = (garageCamIdx + 1) % STUDIO_CAM_PRESETS.length;
              const pr = STUDIO_CAM_PRESETS[garageCamIdx];
              orbitAng = pr.ang; orbitPitch = pr.pitch; orbitDist = pr.dist;
              kbdToast(`STUDIO CAM · ${pr.label}`);
            }
            return;
          }
          if (k === 'r' && mode === 'garage') {
            e.preventDefault();
            triggerGarageRev();
            return;
          }
          if (k === 'h' && mode === 'garage') {
            e.preventDefault();
            headlightsOn = !headlightsOn;
            if (garageBeams) garageBeams.visible = headlightsOn;
            dtSfx('tick');
            kbdToast(headlightsOn ? 'HEADLIGHTS · HIGH BEAM ON' : 'HEADLIGHTS · OFF');
            return;
          }
        }
        // Keyboard song reordering: Alt+Up / Alt+Down moves active track inside the deck!
        if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          const dir = e.key === 'ArrowUp' ? -1 : 1;
          const next = trackIdx + dir;
          if (next >= 0 && next < TRACKS.length) {
            moveSongItem('deck', trackIdx, next);
            kbdToast(`MOVED "${TRACKS[trackIdx].title}" TO SLOT 0${trackIdx + 1}`, true);
          }
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };

      viewport.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      viewport.addEventListener('wheel', onWheel, { passive: true });
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        cfx.width = Math.round(W * curDpr);
        cfx.height = Math.round(H * curDpr);
        fx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
        if (renderer && camera) {
          renderer.setPixelRatio(curDpr);
          renderer.setSize(W, H, false);
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
        }
      }
      window.addEventListener('resize', resize);

      // Update single dynamic curved road & barrier ribbons in-place (ZERO GC!)
      function updateHighwayGeometry() {
        if (!roadPos || !dummy) return;
        if (raceGroup && raceGroup.userData.launchTunnel) {
          const lt = raceGroup.userData.launchTunnel;
          lt.visible = playerZ < 85;
          if (lt.visible) lt.position.z = playerZ;
        }
        const baseCurve = curveAt(playerZ);
        stageIdxNow = stageAt(playerZ);
        let accX = 0;
        const stepOff = playerZ % SEG_LEN;
        const offsets = new Float32Array(ROAD_SEGS + 1);
        for (let i = 0; i <= ROAD_SEGS; i++) {
          const wz = playerZ + i * SEG_LEN - stepOff;
          const dc = (curveAt(wz) - baseCurve) * 0.055;
          accX += dc * (i * 0.075);
          offsets[i] = accX;
          const zLocal = 6 - i * SEG_LEN + stepOff;
          const vi = i * 6;
          // Road left & right vertices
          roadPos[vi]     = accX - ROAD_HALF; roadPos[vi + 1] = 0; roadPos[vi + 2] = zLocal;
          roadPos[vi + 3] = accX + ROAD_HALF; roadPos[vi + 4] = 0; roadPos[vi + 5] = zLocal;
          // Left concrete barrier
          wallLPos[vi]     = accX - ROAD_HALF - 0.12; wallLPos[vi + 1] = 0;    wallLPos[vi + 2] = zLocal;
          wallLPos[vi + 3] = accX - ROAD_HALF - 0.12; wallLPos[vi + 4] = 0.88; wallLPos[vi + 5] = zLocal;
          // Right concrete barrier
          wallRPos[vi]     = accX + ROAD_HALF + 0.12; wallRPos[vi + 1] = 0.88; wallRPos[vi + 2] = zLocal;
          wallRPos[vi + 3] = accX + ROAD_HALF + 0.12; wallRPos[vi + 4] = 0;    wallRPos[vi + 5] = zLocal;
        }
        roadGeo.attributes.position.needsUpdate = true;
        // Re-anchor V to absolute world Z each frame. Because the geometry's
        // vertices only move in X/Z, this rolls the asphalt grain backwards
        // past the car instead of sliding it along with the car — that is the
        // strongest single cue for "I am travelling forward".
        if (roadUv && roadGeo.attributes.uv) {
          const vBase = playerZ / 8;
          for (let i = 0; i <= ROAD_SEGS; i++) {
            const vi = i * 4;
            const v = (6 - i * SEG_LEN) / 8 + vBase;
            roadUv[vi + 1] = v;
            roadUv[vi + 3] = v;
          }
          roadGeo.attributes.uv.needsUpdate = true;
        }
        wallLGeo.attributes.position.needsUpdate = true;
        wallRGeo.attributes.position.needsUpdate = true;

        // Helper for local road X curvature offset at forward distance dz
        const curveOffset = (dz) => {
          const fi = Math.max(0, Math.min(ROAD_SEGS - 1, (dz + stepOff) / SEG_LEN));
          const i0 = fi | 0;
          const t = fi - i0;
          return offsets[i0] + (offsets[i0 + 1] - offsets[i0]) * t;
        };

        // Lane stripes InstancedMesh
        const stripeStep = 9.0;
        const sMod = playerZ % stripeStep;
        let si = 0;
        for (let i = 0; i < STRIPE_COUNT; i++) {
          const dz = i * stripeStep - sMod;
          const rx = curveOffset(dz);
          const zL = 4 - dz;
          [-2.45, 2.45].forEach((lx) => {
            dummy.position.set(rx + lx, 0.018, zL);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            stripeInst.setMatrixAt(si++, dummy.matrix);
          });
        }
        stripeInst.instanceMatrix.needsUpdate = true;

        // Street light poles & LED lamps InstancedMesh
        const poleStep = 15.0;
        const pMod = playerZ % poleStep;
        let pi = 0;
        for (let i = 0; i < POLE_COUNT; i++) {
          const dz = i * poleStep - pMod;
          const rx = curveOffset(dz);
          const zL = 4 - dz;
          [-1, 1].forEach((side) => {
            dummy.position.set(rx + side * (ROAD_HALF + 0.65), 3.2, zL);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            poleInst.setMatrixAt(pi, dummy.matrix);

            dummy.position.set(rx + side * (ROAD_HALF - 0.15), 6.32, zL);
            dummy.updateMatrix();
            lampInst.setMatrixAt(pi, dummy.matrix);
            pi++;
          });
        }
        poleInst.instanceMatrix.needsUpdate = true;
        lampInst.instanceMatrix.needsUpdate = true;

        // Distant LA / Autobahn night skyline InstancedMesh
        for (let i = 0; i < TOWER_COUNT; i++) {
          const tw = towerSeeds[i];
          const dz = ((tw.zOff - (playerZ * 0.45)) % 240 + 240) % 240;
          const rx = curveOffset(dz);
          dummy.position.set(rx + tw.side * tw.off, tw.h * 0.5, 10 - dz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(tw.w, tw.h, tw.d);
          dummy.updateMatrix();
          towerInst.setMatrixAt(i, dummy.matrix);
        }
        towerInst.instanceMatrix.needsUpdate = true;

        // Position visible N2O boost pads
        let bmIdx = 0;
        for (let i = 0; i < boostPads.length && bmIdx < boostPadMeshes.length; i++) {
          const bp = boostPads[i];
          const dz = bp.z - playerZ;
          if (dz > -6 && dz < 220) {
            const m = boostPadMeshes[bmIdx++];
            m.visible = !bp.hit;
            m.position.set(curveOffset(dz) + bp.x, 0.03, 0 - dz);
          }
        }
        for (; bmIdx < boostPadMeshes.length; bmIdx++) boostPadMeshes[bmIdx].visible = false;

        // Position visible spinning 3D metallic N-DISC track pickups (01..16)
        let dmIdx = 0;
        for (let i = 0; i < songDiscs.length && dmIdx < discMeshes.length; i++) {
          const sd = songDiscs[i];
          if (sd.collected) continue;
          const dz = sd.z - playerZ;
          if (dz > -4 && dz < 225) {
            const dg = discMeshes[dmIdx++];
            dg.visible = true;
            dg.position.set(curveOffset(dz) + sd.x, 0, -dz);
            if (dg.userData && dg.userData.spin) {
              // Continuous coin turnover: ~1.7 revolutions/sec, each pickup
              // offset by its own phase so they do not mirror each other.
              const yaw = (dg.userData.spinYaw || 0) + elapsed * 10.7;
              dg.userData.spin.rotation.y = yaw;
              // A touch of bank so the face catches the keylight as it turns.
              dg.userData.spin.rotation.x = Math.sin(yaw * 0.5 + i) * 0.10;
              dg.userData.spin.position.y = 1.12 + Math.sin(elapsed * 3.6 + i) * 0.16;
            }
          }
        }
        for (; dmIdx < discMeshes.length; dmIdx++) discMeshes[dmIdx].visible = false;

        // Position visible 3D checkpoint gantry arches (1000M..4000M + FINISH)
        gantryMeshes.forEach((gg) => {
          const dz = gg.userData.zMark - playerZ;
          gg.visible = dz > -10 && dz < 235;
          if (gg.visible) gg.position.set(curveOffset(dz), 0, -dz);
        });

        // Position visible city gates (HOUSTON / NEW YORK / LOS ANGELES / FINISH)
        const cityMarks = (raceGroup && raceGroup.userData && raceGroup.userData.cityMarks) || [];
        cityMarks.forEach((gg) => {
          const dz = gg.userData.cityZ - playerZ;
          gg.visible = dz > -14 && dz < 260;
          if (gg.visible) gg.position.set(curveOffset(dz), 0, -dz);
        });

        // Stage tunnels (p19). Each bore is authored in absolute metres, so it
        // stays put in the world and only the nearest one is visible. The
        // curve offset is applied to the whole group so the bore follows the
        // road bend instead of sitting on a straight axis.
        const tuns = (raceGroup && raceGroup.userData && raceGroup.userData.stageTunnels) || [];
        let insideTunnel = false;
        if (tuns.length) {
          updateStageTunnels(tuns, playerZ);
          for (let i = 0; i < tuns.length; i++) {
            const g = tuns[i];
            if (!g.visible) continue;
            if (g.userData.inside) insideTunnel = true;
            g.position.x = curveOffset(g.userData.zStart - playerZ);
          }
        }

        // Per-city skyline + atmosphere (p20). Both are cheap: the skyline is a
        // visibility flag over pre-built sets, and applyStageAtmosphere only
        // writes scalars. Only re-apply when the stage or the tunnel state
        // actually changes so nothing churns per frame.
        const skylines = (raceGroup && raceGroup.userData && raceGroup.userData.stageSkylines) || null;
        if (skylines) updateStageSkylines(skylines, stageIdxNow, playerZ, curveOffset);

        // Painted horizon swaps per stage and rides with the camera so it never
        // slides; every part is visible only while racing.
        const backdrop = (raceGroup && raceGroup.userData && raceGroup.userData.cityBackdrop) || null;
        if (backdrop && backdrop.shell) {
          const racing = mode !== 'garage';
          backdrop.shell.visible = racing;
          if (racing) {
            setCityBackdrop(backdrop, (ROUTE_SECTORS[stageIdxNow] || ROUTE_SECTORS[0]).name);
            if (camera) {
              backdrop.shell.position.x = camera.position.x;
              // The camera looks toward -Z, so the horizon must be pushed that
              // way. It was sitting at camera.z - 60 with the shell behind the
              // viewing direction, which is why the scenery read as travelling
              // backwards past the car.
              backdrop.shell.position.z = camera.position.z - 60;
            }
          }
        }
        if (mode !== 'garage' && (stageIdxNow !== lastAtmoStage || insideTunnel !== lastInsideTunnel)) {
          lastAtmoStage = stageIdxNow;
          lastInsideTunnel = insideTunnel;
          if (window.__nitrousLights) {
            applyStageAtmosphere(THREE, scene, renderer, stageIdxNow, window.__nitrousLights, insideTunnel);
          }
        }

        // Repeat roadside dressing along the lane (GLB trees / buildings once
        // loaded; instanced box stands-in only until then).
        for (let i = 0; i < routeDressing.length; i++) {
          const rd = routeDressing[i];
          const dz = rd.absZ - playerZ;
          const onScreen = dz > -20 && dz < 250;
          rd.obj.visible = onScreen;
          if (onScreen) rd.obj.position.set(curveOffset(dz) + rd.x, 0, -dz);
        }

        // Position visible rival cars
        rivals.forEach((rv) => {
          if (!rv.mesh) return;
          const dz = rv.z - playerZ;
          rv.mesh.visible = dz > -14 && dz < 225;
          if (rv.mesh.visible) {
            rv.mesh.position.set(curveOffset(dz) + rv.x, 0, -dz);
            rv.wheels.forEach((w) => { w.rotation.x -= 0.35; });
          }
        });
      }

      // Crisp 2D Canvas fallback (if browser blocks WebGL)
      function draw2DFallback() {
        const g = fx.createLinearGradient(0, 0, 0, H);
        if (mode === 'garage') {
          g.addColorStop(0, '#10131a');
          g.addColorStop(0.58, '#1a1f2a');
          g.addColorStop(1, '#0b0d12');
          fx.fillStyle = g; fx.fillRect(0, 0, W, H);
          fx.strokeStyle = 'rgba(125,211,252,.55)'; fx.lineWidth = 3;
          fx.beginPath(); fx.ellipse(W * 0.5, H * 0.62, Math.min(W * 0.28, 250), 46, 0, 0, Math.PI * 2); fx.stroke();
          // Stylized white Porsche silhouette
          fx.fillStyle = '#f4f6fa';
          fx.beginPath(); fx.roundRect(W * 0.5 - 120, H * 0.50, 240, 56, 22); fx.fill();
          fx.fillStyle = '#0f172a';
          fx.font = '900 22px monospace'; fx.textAlign = 'center';
          fx.fillText('PORSCHE 911', W * 0.5, H * 0.56);
        } else {
          g.addColorStop(0, '#040712'); g.addColorStop(0.46, '#0d1a33'); g.addColorStop(1, '#121620');
          fx.fillStyle = g; fx.fillRect(0, 0, W, H);
          const hy = H * 0.45;
          const sw = (curveAt(playerZ + 60) - curveAt(playerZ)) * 55;
          fx.fillStyle = '#1b202b';
          fx.beginPath();
          fx.moveTo(W * 0.5 - 32 + sw, hy); fx.lineTo(W * 0.5 + 32 + sw, hy);
          fx.lineTo(W * 0.96, H); fx.lineTo(W * 0.04, H);
          fx.closePath(); fx.fill();
          // Player white Porsche rear
          const px = W * 0.5 + (playerX / 6.2) * (W * 0.28);
          fx.fillStyle = '#f4f6fa';
          fx.beginPath(); fx.roundRect(px - 62, H * 0.72, 124, 52, 14); fx.fill();
          fx.fillStyle = '#ff2233'; fx.fillRect(px - 52, H * 0.77, 104, 7);
        }
      }

      // ── 60 FPS Main Animation Loop ─────────────────────────────────────────
      let hudAccum = 0;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const frameMs = Math.min(60, Math.max(4, now - lastTs));
        lastTs = now;
        const dt = frameMs / 1000;
        elapsed += dt;

        // Automatic adaptive DPR step-down if device runs heavy (< 40 FPS)
        slowFrameAvg = slowFrameAvg * 0.94 + frameMs * 0.06;
        if (renderer && curDpr > 1.0 && slowFrameAvg > 26) {
          curDpr = 1.0;
          resize();
        }

        if (mode === 'garage') {
          if (targetOrbit && !orbiting) {
            const ease = Math.min(1, dt * 4.5);
            orbitAng += (targetOrbit.ang - orbitAng) * ease;
            orbitPitch += (targetOrbit.pitch - orbitPitch) * ease;
            orbitDist += (targetOrbit.dist - orbitDist) * ease;
            if (Math.abs(targetOrbit.ang - orbitAng) < 0.01 && Math.abs(targetOrbit.dist - orbitDist) < 0.02) {
              targetOrbit = null;
            }
          } else if (orbiting) {
            targetOrbit = null;
            // Camera is being dragged: hold the car still under the hand.
            orbitHoldT = 2.4;
          } else if (orbitHoldT > 0) {
            orbitHoldT = Math.max(0, orbitHoldT - dt);
          } else {
            orbitAng += dt * 0.20;
          }
          // Turntable yaw is accumulated, not absolute: jumping straight to
          // `elapsed * k` snapped the car whenever the hold released.
          turntableSpin += dt * 0.16;
          if (turntable) turntable.rotation.y = turntableSpin;
          if (playerRig) {
            // Entry: the car swings in from the left of the bay, settles onto
            // the turntable and only then starts to rotate. Purely a transform
            // on the existing rig, so nothing extra is loaded.
            if (carRollInT > 0) {
              carRollInT = Math.max(0, carRollInT - dt / 1.15);
              const e = carRollInT * carRollInT;            // ease-in from 1 -> 0
              playerRig.position.x = -6.4 * e;
              playerRig.position.y = 0.10 + Math.sin((1 - carRollInT) * Math.PI) * 0.04;
              playerRig.rotation.y = turntableSpin - e * 1.35;
              playerRig.rotation.z = e * 0.05;
            } else {
              playerRig.position.x += (0 - playerRig.position.x) * Math.min(1, dt * 8);
              playerRig.position.y = 0.10;
              playerRig.rotation.y = turntableSpin;
              playerRig.rotation.z += (0 - playerRig.rotation.z) * Math.min(1, dt * 8);
            }
          }
          if (garageGroup && garageGroup.userData.studioReels) {
            const rSpd = radioPlaying ? 3.2 : 0.65;
            garageGroup.userData.studioReels.forEach((rl) => { rl.rotation.y += rSpd * dt; });
          }
          if (camera) {
            const targetFov = 42;
            if (Math.abs(lastFov - targetFov) > 0.05) {
              camera.fov = lastFov = targetFov;
              camera.updateProjectionMatrix();
            }
            camera.position.set(
              Math.sin(orbitAng) * orbitDist,
              1.15 + Math.sin(orbitPitch) * orbitDist * 0.62,
              Math.cos(orbitAng) * orbitDist
            );
            camera.lookAt(0, 0.55, 0);
          }
          if (revFlashT > 0) {
            revFlashT = Math.max(0, revFlashT - dt);
            if (playerFlames) {
              playerFlames.visible = revFlashT > 0.08;
              playerFlames.scale.set(1.15, 1.15, 0.7 + Math.random() * 0.9);
            }
            engine.update(0.35 + revFlashT * 0.65, revFlashT > 0.35, true);
          } else {
            if (playerFlames) playerFlames.visible = false;
            engine.update(0, false, false);
          }
        } else {
          // Highway Race update
          if (raceState === 'brief') {
            drawBriefCoin(elapsed);
            engine.update(0, false, false);
          } else if (raceState === 'paused') {
            engine.update(0, false, false);
          } else if (raceState === 'crash') {
            engine.update(0, false, false);
          } else if (raceState === 'count') {
            countT -= dt;
            const step = Math.ceil(countT);
            if (step !== lastCountStep && step >= 1) {
              lastCountStep = step;
              const lit = 4 - step; // 1, 2, 3
              lightDots.forEach((d, idx) => {
                d.className = idx < lit ? 'is-red' : '';
              });
              if (lightsLbl) lightsLbl.textContent = lit >= 3 ? 'SET' : 'GET READY';
              dtSfx('tick');
              startTones.count();
            }
            if (countT <= 0) {
              raceState = 'go';
              lightDots.forEach((d) => { d.className = 'is-go'; });
              if (lightsLbl) lightsLbl.textContent = 'GO';
              startTones.go();
              startTones.launch();
              dtSfx('whoosh');
              setTimeout(() => { if (lightsEl && raceState !== 'count') lightsEl.hidden = true; }, 620);
            }
          } else if (raceState === 'go') {
            raceMs += dt * 1000;
            if (crashCd > 0) crashCd = Math.max(0, crashCd - dt);
            const braking = Boolean(keys['s'] || keys['arrowdown'] || pads.brake);
            const wantBoost = Boolean((keys[' '] || keys['shift'] || keys['n'] || pads.n2o) && n2o > 2);
            boosting = wantBoost && !braking;

            if (boosting && !wasBoosting) {
              dtSfx('blastStart');
              boostFlash = 1;
              if (slamT <= 0) {
                dtSfx('playVoice');
                slamT = 1.1;
                slamEl.classList.add('is-active');
                spawnNitrousSmoke(22, true);
              }
            } else if (!boosting && wasBoosting) {
              dtSfx('blastEnd');
            }
            wasBoosting = boosting;

            if (boosting) {
              n2o = Math.max(0, n2o - 27 * dt);
              if (Math.random() < 0.65) spawnNitrousSmoke(2, false);
              // Surge feel: the whole frame shoves forward for the first beat
              // of a boost, then settles — a constant FOV bump reads as "faster
              // camera", not "faster car".
              boostShove = Math.min(1, boostShove + dt * 5.5);
            } else {
              boostShove = Math.max(0, boostShove - dt * 2.2);
            }
            if (!boosting) {
              n2o = Math.min(100, n2o + 7.5 * dt);
            }

            if (slamT > 0) {
              slamT -= dt;
              if (slamT <= 0) slamEl.classList.remove('is-active');
            }

            // Check slipstream drafting behind any rival Porsche ahead!
            slipstreaming = false;
            for (const rv of rivals) {
              const dz = rv.z - playerZ;
              if (dz > 5.5 && dz < 28 && Math.abs(rv.x - playerX) < 1.95) {
                slipstreaming = true;
                break;
              }
            }
            if (slipstreaming && !boosting) {
              n2o = Math.min(100, n2o + 13 * dt);
            }

            const maxSpd = HERO_CAR.topKmh * (boosting ? 1.24 : (slipstreaming ? 1.07 : 1.0));
            const targetAccel = braking ? -260 : (HERO_CAR.accel * (boosting ? 1.75 : (slipstreaming ? 1.18 : 1.0)));
            speedKmh = Math.max(0, Math.min(maxSpd, speedKmh + targetAccel * dt));
            topSpeedKmh = Math.max(topSpeedKmh, speedKmh);

            const steer = ((keys['d'] || keys['arrowright'] || pads.right) ? 1 : 0)
                        - ((keys['a'] || keys['arrowleft'] || pads.left) ? 1 : 0);
            const roadPull = (curveAt(playerZ + 18) - curveAt(playerZ)) * (speedKmh / 340) * 9.5;
            playerVx += (steer * 12.6 * HERO_CAR.grip - roadPull - playerVx) * Math.min(1, 9.5 * dt);
            playerX += playerVx * dt;
            if (Math.abs(playerX) > ROAD_HALF - 1.35) {
              playerX = Math.sign(playerX) * (ROAD_HALF - 1.35);
              playerVx *= -0.25;
              speedKmh *= 0.975;
              shakeT = 0.08;
            }

            // Advance along track + 4-city progressive difficulty ramp (easy start -> fast final sprint)
            const mps = (speedKmh / 3.6) * 0.92;
            playerZ += mps * dt;
            const pct01 = Math.min(1, playerZ / TOTAL_DIST);
            let nextSec = 0;
            for (let si = ROUTE_SECTORS.length - 1; si >= 0; si--) {
              if (pct01 >= ROUTE_SECTORS[si].at) { nextSec = si; break; }
            }
            if (nextSec !== activeSectorIdx) {
              activeSectorIdx = nextSec;
              const sec = ROUTE_SECTORS[nextSec];
              if (sectorEl) sectorEl.textContent = sec.name;
              if (lvEl) lvEl.textContent = `${sec.lv} / 4`;
              shields = 3;
              renderShields();
              showSectorBanner(sec.label);
              dtSfx('whoosh');
              if (THREE && scene) {
                bgRaceCol.setHex(sec.bgHex);
                fogRaceCol.setHex(sec.fogHex);
                scene.background = bgRaceCol;
                scene.fog.color.copy(fogRaceCol);
              }
            }
            // Tunnel approach cue: a one-shot banner + rumble on the run-in so
            // the bore does not just appear out of the haze at speed.
            for (let ti = 0; ti < ROUTE_STAGES.length; ti++) {
              const tt = ROUTE_STAGES[ti].tunnel || {};
              const mouth = stageZ(ti, tt.at || 0);
              if (!tunnelCued[ti] && playerZ > mouth - 170 && playerZ < mouth) {
                tunnelCued[ti] = true;
                const stg = ROUTE_STAGES[ti];
                showSectorBanner((stg.tag || 'TUNNEL') + ' · ' + (stg.city || ''));
                dtSfx('whoosh');
                boostShove = Math.min(1, boostShove + 0.45);
              }
            }

            // Checkpoints are the four tunnel mouths, not an arbitrary rolling
            // 250 m timer: the bore is the only place on the route where you
            // cannot see the road ahead, so that is exactly where a respawn
            // should drop you.
            for (let ci = 0; ci < ROUTE_STAGES.length; ci++) {
              const t = ROUTE_STAGES[ci].tunnel || {};
              const cpZ = stageZ(ci, (t.at || 0) + 12);
              if (playerZ >= cpZ && cpZ > checkpointZ) {
                checkpointZ = cpZ;
                if (typeof onTunnelCheckpoint === 'function') onTunnelCheckpoint(ci);
              }
            }
            const rivalMul = ROUTE_SECTORS[activeSectorIdx].rivalMul;

            // Boost pads pickup
            for (const bp of boostPads) {
              if (!bp.hit && Math.abs(bp.z - playerZ) < 4.5 && Math.abs(bp.x - playerX) < 2.2) {
                bp.hit = true;
                n2o = Math.min(100, n2o + 28);
                speedKmh = Math.min(HERO_CAR.topKmh * 1.28, speedKmh + 34);
                dtSfx('whoosh');
                spawnNitrousSmoke(12, false);
                hub.spawnPop(uiLayer, W * 0.5, H * 0.34, 'N2O +28%', '#f8fafc', 18);
              }
            }

            // 16-Track N-DISC song pickups (generous magnetic lateral hitbox so collecting feels exhilarating!)
            for (const sd of songDiscs) {
              if (!sd.collected && Math.abs(sd.z - playerZ) < 5.4 && Math.abs(sd.x - playerX) < 2.95) {
                sd.collected = true;
                n2o = Math.min(100, n2o + 14);
                speedKmh = Math.min(HERO_CAR.topKmh * 1.24, speedKmh + 14);
                dtSfx('whoosh');
                spawnNitrousSmoke(8, false);
                updateSongHud();
                flashSongCollected(sd.title);
                renderRadioQueue();
                hub.spawnPop(uiLayer, W * 0.5, H * 0.28, `${sd.n} · ${sd.title}`, '#ffffff', 16);
              }
            }

            // Rivals motion & clean bump avoidance (scaled smoothly by city stage; 3 heavy impacts -> checkpoint modal!)
            for (const rv of rivals) {
              // ── FAIR RIVALS ─────────────────────────────────────────────
              // The old rubber band ran from -20 to +26 km/h and fired whether
              // the rival was ahead OR behind. Behind you it is meaningless
              // (they are already catching up by geometry), and beside you it
              // shoves them INTO you: measured on the shipped numbers, a rival
              // could be 229 km/h faster than a flat-out 362 km/h hero car and
              // would overtake through you 6-7 times a race, with the gap
              // reaching 0.0 m. That is the "cars coming into me".
              //
              // New rule: catch-up only. A rival ahead of you may be slowed so
              // the race stays close; a rival behind or alongside you gets NO
              // speed bonus, so nothing can ever close from behind faster than
              // its own pace. It also keeps a lateral separation bubble so a
              // rival never steers through your line.
              const behind = rv.z <= playerZ;
              let rubber = 0;
              if (!behind) {
                // ahead: gentle closing, never more than 12 km/h
                rubber = -Math.min(12, (rv.z - playerZ) * 0.05);
              }
              rv.z += Math.max(0, (rv.spdKmh * rivalMul + rubber)) / 3.6 * 0.92 * dt;
              const sway = Math.sin(elapsed * (0.55 + activeSectorIdx * 0.22) + rv.ph) * (0.6 + activeSectorIdx * 0.18);
              let wantX = rv.baseX + sway;
              // Separation bubble: if we are alongside, hold the lane we are in
              // rather than sliding through the player.
              if (Math.abs(rv.z - playerZ) < 6 && Math.abs(wantX - playerX) < 2.6) {
                wantX = playerX + (wantX >= playerX ? 2.6 : -2.6);
              }
              rv.x += (wantX - rv.x) * Math.min(1, 6 * dt);

              if (Math.abs(rv.z - playerZ) < 3.9 && Math.abs(rv.x - playerX) < 1.85) {
                const push = playerX >= rv.x ? 1 : -1;
                playerX += push * 0.52;
                // Trading paint is not a crash. Only a genuinely fast closing
                // impact costs a shield, and being rear-ended costs nothing —
                // the player did not do anything wrong.
                const impactSpeed = speedKmh;
                const struckFromBehind = !behind && rv.z < playerZ;
                speedKmh *= 0.94;
                shakeT = 0.18;
                dtSfx('tick');
                if (!struckFromBehind && crashCd <= 0 && impactSpeed > 185 && (raceMs - lastHitMs) > 1600) {
                  lastHitMs = raceMs;
                  crashCd = 2.2;
                  shields = Math.max(0, shields - 1);
                  renderShields();
                  if (shields <= 0) {
                    openCrashModal();
                    break;
                  }
                }
              }
            }

            if (playerRig) {
              // ── Why this is ABSOLUTE, not incremental ───────────────────
              // The garage branch parks the car on a turntable and keeps
              // writing `playerRig.rotation.y = turntableSpin`. Nothing ever
              // reset that when a race started, so the first race frame set
              // `rotation.y` to a small steer angle — a jump of however many
              // turns the turntable had accumulated. Every frame after that
              // added the steer on top of a stale yaw, so the car sat at a
              // random bearing and appeared to spin. Writing the *complete*
              // transform (yaw + pitch + roll) from scratch every frame makes
              // racing immune to whatever the garage left behind.
              playerRig.position.set(playerX, 0, 0);
              // Axis convention (do not flip these again): the model's nose
              // points -Z after the holder's half-turn, +Z is behind the car.
              // A positive yaw about +Y turns the nose toward -X, so steering
              // right (playerVx > 0, toward +X) needs a NEGATIVE yaw. Roll
              // leans the opposite way: right turn, left side rises.
              playerRig.rotation.set(
                0,
                -playerVx * 0.014,
                playerVx * 0.008,
                'YXZ'
              );
              // Spin each corner about its OWN lateral axis. A fixed rotation.x
              // only works when the wheel's local X happens to be lateral; these
              // pivots carry the correct axis, so quaternion-rotate instead.
              const spin = mps * dt * 0.42;   // radians per metre of travel
              playerWheels.forEach((w) => {
                const axis = (w.userData && w.userData.spinAxis) || WHEEL_FALLBACK_AXIS;
                if (w.quaternion && axis) {
                  WHEEL_SPIN_Q.setFromAxisAngle(axis, -spin);
                  w.quaternion.multiply(WHEEL_SPIN_Q);
                } else {
                  w.rotation.x -= spin;
                }
              });
            }
            if (playerFlames) {
              playerFlames.visible = boosting;
              if (boosting) {
                // Flicker in both length and girth so the plume breathes instead
                // of pulsing like one rigid cone.
                const j = Math.random();
                playerFlames.scale.set(
                  0.86 + j * 0.28,
                  0.86 + j * 0.28,
                  0.80 + Math.random() * 0.75
                );
                playerFlames.children.forEach((c, ci) => {
                  if (c.material && c.material.opacity != null) {
                    const base = ci < 2 ? 0.95 : (ci < 4 ? 0.42 : (ci < 6 ? 0.16 : 0.22));
                    c.material.opacity = base * (0.75 + Math.random() * 0.45);
                  }
                });
              }
            }

            engine.update(speedKmh / HERO_CAR.topKmh, boosting, true);

            if (playerZ >= TOTAL_DIST) finishRace();
          }

          if (renderer && camera) {
            updateHighwayGeometry();
            // Keep the shadow-casting key light centred on the car. Its map is
            // a finite box; leaving the light at the garage position meant the
            // car cast no shadow at all a few seconds into a run.
            if (window.__nitrousLights && window.__nitrousLights.key) {
              const k = window.__nitrousLights.key;
              k.position.set(playerX + 9, 16, 12);
              k.target.position.set(playerX, 0.2, 0);
              k.target.updateMatrixWorld();
            }
            shakeT = Math.max(0, shakeT - dt);
            // The crash shake is its own decay: heavier, decaying over ~0.85 s,
            // and it keeps running while raceState is 'crash' (when the normal
            // race branch no longer ticks).
            crashShakeT = Math.max(0, crashShakeT - dt);
            crashFlashT = Math.max(0, crashFlashT - dt * 1.6);
            const shakeAmp = Math.max(shakeT > 0 ? 1 : 0, crashShakeT * 1.9);
            const sx = shakeAmp > 0 ? (Math.random() - 0.5) * 0.25 * shakeAmp : 0;
            const sy = shakeAmp > 0 ? (Math.random() - 0.5) * 0.16 * shakeAmp : 0;
            const targetFov = (camMode === 2 ? 64 : (camMode === 1 ? 58 : 54)) + (speedKmh / HERO_CAR.topKmh) * 14 + (boosting ? 11 : (slipstreaming ? 4 : 0)) + boostShove * 9;
            if (Math.abs(targetFov - lastFov) > 0.06) {
              camera.fov = lastFov + (targetFov - lastFov) * Math.min(1, 7 * dt);
              lastFov = camera.fov;
              camera.updateProjectionMatrix();
            }
            if (raceState === 'paused' && playerRig) {
              // PR #62: Live 3D turntable orbit around the real vendored porsche-911.glb
              // framed cleanly in the right-side aperture of /// GAME PAUSED
              const pa = 0.78 + Math.sin(elapsed * 0.42) * 0.52;
              const pDist = 5.25;
              const cx = playerRig.position.x;
              const cz = playerRig.position.z;
              camera.position.set(
                cx + Math.sin(pa) * pDist,
                1.28 + Math.sin(elapsed * 0.28) * 0.06,
                cz + Math.cos(pa) * pDist
              );
              camera.lookAt(cx - 1.32, 0.58, cz);
            } else if (camMode === 2) {
              // Hood cockpit cam
              camera.position.set(playerX + sx * 0.4, 1.26 + sy * 0.3, -0.35);
              camera.lookAt(playerX * 0.85, 0.92, -40);
            } else if (camMode === 1) {
              // Low Le Mans bumper chase cam
              camera.position.set(playerX * 0.84 + sx, 1.38 + sy, 4.5 + (boosting ? 0.45 : 0));
              camera.lookAt(playerX * 0.55, 0.72, -28);
            } else {
              // Classic wide Autobahn chase cam
              camera.position.set(playerX * 0.72 + sx, 2.35 + sy, 6.2 + (boosting ? 0.65 : 0));
              camera.lookAt(playerX * 0.45, 0.85, -24);
            }
          }

          // Throttle HUD DOM updates to ~16 Hz for zero layout thrash
          hudAccum += dt;
          if (hudAccum >= 0.06) {
            hudAccum = 0;
            const pct01 = Math.max(0, Math.min(1, playerZ / TOTAL_DIST));
            const pct = pct01 * 100;
            const leftPct = Math.max(0, Math.round(100 - pct));
            const pos = 1 + rivals.filter((r) => r.z > playerZ).length;
            posEl.textContent = `${pos} / 6`;
            timerEl.textContent = fmtMs(raceMs);
            distEl.textContent = `${leftPct}% LEFT`;
            progFill.style.width = `${pct.toFixed(1)}%`;
            kmhEl.textContent = String(kmhToMph(speedKmh));
            if (kmhSubEl) kmhSubEl.textContent = `${Math.round(speedKmh)} KM/H`;
            gearEl.textContent = String(Math.min(7, Math.max(1, Math.ceil(speedKmh / 54))));
            n2oTxt.textContent = boosting
              ? 'BOOST ENGAGED'
              : (n2o < 18 ? 'COLLECT N2O' : (slipstreaming ? `DRAFT +N2O · ${Math.round(n2o)}%` : `READY · ${Math.round(n2o)}%`));
            n2oFill.style.width = `${n2o.toFixed(1)}%`;
            if (boostBtn) {
              boostBtn.classList.toggle('is-boosting', boosting);
              boostBtn.classList.toggle('is-low', n2o < 18);
            }
            updateRouteMaps(pct01);
          }
        }

        // Render lightweight 2D overlay: 2D fallback (if no WebGL) + pressurized N2O smoke + radial boost glow
        fx.clearRect(0, 0, W, H);
        if (!renderer) draw2DFallback();

        // ── Speed surge ───────────────────────────────────────────────────
        // Radial streaks deliberately originate OUTSIDE the screen and rush
        // inward-to-outward: that is what motion looks like at speed. The old
        // pass drew short fixed-length ticks near the centre, which read as a
        // decorative starburst instead of movement.
        const surge = (raceState === 'go') ? Math.max(boosting ? 1 : 0, boostShove) : 0;
        if (surge > 0.02) {
          const cx = W * 0.5, cy = H * 0.46;
          const reach = Math.hypot(W, H) * 0.62;
          fx.save();
          fx.lineCap = 'round';
          const cnt = Math.round(18 + surge * 30);
          for (let i = 0; i < cnt; i++) {
            const seed = Math.sin(i * 12.9898) * 43758.5453;
            const jitter = seed - Math.floor(seed);
            const ang = (i / cnt) * Math.PI * 2 + jitter * 0.14;
            // stagger each streak's phase so they do not pulse in lockstep
            const phase = ((elapsed * (1.9 + surge * 3.4) + jitter) % 1);
            const r0 = reach * (0.18 + phase * 0.95);
            const len = reach * (0.10 + surge * 0.34) * (0.5 + jitter);
            const fade = (1 - phase) * surge;
            fx.strokeStyle = 'rgba(255,255,255,' + (0.30 * fade).toFixed(3) + ')';
            fx.lineWidth = 0.8 + surge * 2.1;
            fx.beginPath();
            fx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            fx.lineTo(cx + Math.cos(ang) * (r0 + len), cy + Math.sin(ang) * (r0 + len));
            fx.stroke();
          }
          fx.restore();

          // Cool white vignette that tightens with the surge, plus one soft
          // bloom frame at the moment the boost engages.
          const vg = fx.createRadialGradient(cx, cy, Math.min(W, H) * (0.42 - surge * 0.10), cx, cy, Math.max(W, H) * 0.74);
          vg.addColorStop(0, 'rgba(0,0,0,0)');
          vg.addColorStop(0.72, 'rgba(226,232,240,' + (0.10 * surge).toFixed(3) + ')');
          vg.addColorStop(1, 'rgba(236,240,244,' + (0.34 * surge).toFixed(3) + ')');
          fx.fillStyle = vg;
          fx.fillRect(0, 0, W, H);
        }
        // Impact frame: a hard white/red slam that fades, so the collision is
        // felt in the viewport and not only in a dialog.
        if (crashFlashT > 0) {
          fx.fillStyle = 'rgba(255,255,255,' + (0.55 * crashFlashT * crashFlashT).toFixed(3) + ')';
          fx.fillRect(0, 0, W, H);
          const eg = fx.createRadialGradient(W * 0.5, H * 0.52, Math.min(W, H) * 0.18, W * 0.5, H * 0.52, Math.max(W, H) * 0.72);
          eg.addColorStop(0, 'rgba(180,20,20,0)');
          eg.addColorStop(1, 'rgba(150,12,12,' + (0.62 * crashFlashT).toFixed(3) + ')');
          fx.fillStyle = eg;
          fx.fillRect(0, 0, W, H);
        }

        // One-shot bloom the instant NITRO is hit.
        if (boostFlash > 0 && raceState === 'go') {
          boostFlash = Math.max(0, boostFlash - dt * 2.6);
          fx.fillStyle = 'rgba(255,255,255,' + (0.20 * boostFlash).toFixed(3) + ')';
          fx.fillRect(0, 0, W, H);
        }

        // Pressurized NITROUS smoke plume spray
        for (let i = smokePts.length - 1; i >= 0; i--) {
          const s = smokePts[i];
          if (raceState !== 'paused' && raceState !== 'crash') {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.r += 48 * dt;
            s.life -= dt * 1.75;
          }
          if (s.life <= 0) { smokePts.splice(i, 1); continue; }
          fx.fillStyle = `rgba(${s.tint},${(s.life * 0.24).toFixed(3)})`;
          fx.beginPath();
          fx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          fx.fill();
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      resize();
      applySavedRadioPos();
      updateBestLabel();
      applyModeVisibility();
      /* Read-only window onto the live race/deck state, for the CI browser
       * harness and for diagnosing a bug report. These variables are locals of
       * mount(), so nothing outside the closure can see them — which is exactly
       * why a test had to guess with sleeps ("are the wheels broken, or has the
       * countdown not finished?"). Nothing here mutates anything. */
      window.__NITROUS_DEBUG = function () {
        let deck = null;
        try {
          deck = {
            usingFallback: !!usingFallback,
            ytId: activeYtId || null,
            fileKey: activeFileKey || null,
            yt: deckPlayer && deckPlayer.state ? deckPlayer.state : null,
            file: filePlayer && filePlayer.state ? filePlayer.state : null
          };
        } catch (e) { deck = { error: e.message }; }
        return {
          mode,
          raceState,
          wheels: (playerWheels || []).map((w) => ({
            name: w.name,
            spun: !!(w.userData && w.userData.spinAxis)
          })),
          rigPos: playerRig ? playerRig.position.toArray() : null,
          carReady: !!(playerRig && playerRig.visible),
          deck
        };
      };

      if (mode === 'race') startRace(false);
      rafId = requestAnimationFrame(tick);

      // Publish the handles p23..p26 need. They run AFTER p16 closes the IIFE,
      // so the window is their only channel into the scene.
      //
      // This has to happen *inside* mount(). A near-identical block used to sit
      // at the end of p22, outside the closure, where `threeKit` is not in
      // scope at all: it published `null` on every load and silently disabled
      // the whole new-asset layer (studio kit, route furniture, garage
      // surfaces) in the browser, while the node harnesses kept passing because
      // they inject those globals themselves.
      try {
        window.__NITROUS_THREE_KIT = (typeof threeKit !== 'undefined') ? threeKit : null;
        window.__NITROUS_STAGE_LEN = (typeof STAGE_LEN !== 'undefined') ? STAGE_LEN : 1800;
        window.__NITROUS_TOTAL_DIST = (typeof TOTAL_DIST !== 'undefined') ? TOTAL_DIST : 7200;
      } catch (e) {}

      return {
        setMode(next) {
          if (next === 'race') {
            startRace(false);
          } else {
            if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
            mode = 'garage';
            raceState = 'idle';
            applyModeVisibility();
          }
        },
        onEscape() {
          if (mode === 'race') {
            if (raceState === 'paused') { resumeFromPause(); return true; }
            if (raceState === 'go' || raceState === 'count') { openPauseModal(); return true; }
            if (raceState === 'brief') { mode = 'garage'; raceState = 'idle'; applyModeVisibility(); return true; }
          }
          return false;
        },
        pause() {
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          if (mode === 'race' && raceState === 'go') openPauseModal();
          else engine.update(0, false, false);
        },
        destroy() {
          destroyed = true;
          // The next mount builds a fresh scene; leaving these pointing at a
          // dead one is how you get a studio kit parented to nothing.
          try {
            window.__NITROUS_THREE_KIT = null;
            window.__nitrousGarage = null;
            window.__nitrousRace = null;
            window.__nitrousScene = null;
            window.__nitrousPlayerRig = null;
          } catch (e) {}
          cancelAnimationFrame(rafId);
          clearTimeout(lvBannerTimer);
          clearTimeout(songToastTimer);
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          engine.stop();
          setRoomAmbience(false);
          rEmbed.innerHTML = ''; // Immediately kill any playing YouTube audio!
          clearRivals();
          viewport.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointermove', onRadioDragMove);
          window.removeEventListener('pointerup', onRadioDragUp);
          viewport.removeEventListener('wheel', onWheel);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('loxdpsy:keyword', onKeyword);
          window.removeEventListener('resize', resize);
          if (envTarget) { try { envTarget.dispose(); } catch {} }
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });

      // ── GARAGE ARCHITECTURE ─────────────────────────────────────────────
      // p10 built the studio as a flat white disc with one back wall. This
      // block turns it into an actual enclosed bay: four structural walls with
      // a roller shutter and a glazed office, an exposed-truss ceiling with
      // strip lighting, and a parts mezzanine. Everything is boxes/planes and
      // InstancedMeshes so the whole shell stays inside a couple of draw
      // calls; the photographed props still do the storytelling.
      function buildGarageShell(THREE, garageGroup, opts) {
        const R = (opts && opts.radius) || 16.5;
        const grp = new THREE.Group();
        grp.name = 'nitrous-garage-shell';

        const concrete = new THREE.MeshStandardMaterial({ color: 0xdededa, roughness: 0.9, metalness: 0.03 });
        const concreteDark = new THREE.MeshStandardMaterial({ color: 0xb9b9b3, roughness: 0.94, metalness: 0.02 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.42, metalness: 0.82 });
        const paintLine = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.7, metalness: 0.1 });

        // ── perimeter walls ────────────────────────────────────────────────
        // Four walls pulled in from the old radius so the bay reads as a room
        // instead of a cyclorama. Front wall is split to leave a shutter bay.
        const H = 9.0;
        const half = R - 0.6;
        const addWall = (w, h, d, x, y, z, ry, mat) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || concrete);
          m.position.set(x, y, z);
          if (ry) m.rotation.y = ry;
          m.castShadow = false;
          m.receiveShadow = true;
          grp.add(m);
          return m;
        };
        // back (−Z), left (−X), right (+X)
        addWall(half * 2, H, 0.5, 0, H / 2, -half);
        addWall(0.5, H, half * 2, -half, H / 2, 0);
        addWall(0.5, H, half * 2, half, H / 2, 0);
        // front (+Z): two piers flanking a 9.2m roller-shutter opening
        const shutW = 9.2;
        const pier = (half * 2 - shutW) / 2;
        addWall(pier, H, 0.5, -(shutW / 2 + pier / 2), H / 2, half);
        addWall(pier, H, 0.5, shutW / 2 + pier / 2, H / 2, half);
        addWall(shutW, H - 5.4, 0.5, 0, 5.4 + (H - 5.4) / 2, half);

        // Skirting + a painted datum line, the cheapest way to give the walls
        // scale. Two instanced boxes each, all four walls.
        const skirtGeo = new THREE.BoxGeometry(1, 0.34, 0.06);
        const skirt = new THREE.InstancedMesh(skirtGeo, paintLine, 8);
        const datum = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.055, 0.05), new THREE.MeshStandardMaterial({ color: 0x6f7076, roughness: 0.8 }), 8);
        const dm = new THREE.Object3D();
        const runs = [
          { len: half * 2, x: 0, z: -half + 0.26, ry: 0 },
          { len: half * 2, x: 0, z: half - 0.26, ry: 0 },
          { len: half * 2, x: -half + 0.26, z: 0, ry: Math.PI / 2 },
          { len: half * 2, x: half - 0.26, z: 0, ry: Math.PI / 2 }
        ];
        let si = 0;
        runs.forEach((r) => {
          [0.17, 1.28].forEach((yy, k) => {
            dm.position.set(r.x, yy, r.z);
            dm.rotation.set(0, r.ry, 0);
            dm.scale.set(r.len, 1, 1);
            dm.updateMatrix();
            (k === 0 ? skirt : datum).setMatrixAt(si++, dm.matrix);
          });
        });
        skirt.instanceMatrix.needsUpdate = true;
        datum.instanceMatrix.needsUpdate = true;
        skirt.castShadow = false;
        grp.add(skirt, datum);

        // ── roller shutter ─────────────────────────────────────────────────
        // Closed shutter with horizontal slats, so the garage feels like a
        // night-time lock-up rather than an open set.
        const shutterGrp = new THREE.Group();
        shutterGrp.position.set(0, 0, half - 0.16);
        const slatMat = new THREE.MeshStandardMaterial({ color: 0xc9cac6, roughness: 0.62, metalness: 0.34 });
        const slatGeo = new THREE.BoxGeometry(shutW - 0.35, 0.24, 0.1);
        const slats = new THREE.InstancedMesh(slatGeo, slatMat, 22);
        for (let i = 0; i < 22; i++) {
          dm.position.set(0, 0.32 + i * 0.245, 0);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          slats.setMatrixAt(i, dm.matrix);
        }
        slats.instanceMatrix.needsUpdate = true;
        shutterGrp.add(slats);
        // Shutter guides + head box
        [-1, 1].forEach((s) => {
          const g = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.5, 0.28), steel);
          g.position.set(s * (shutW / 2 - 0.1), 2.75, 0);
          shutterGrp.add(g);
        });
        const head = new THREE.Mesh(new THREE.BoxGeometry(shutW + 0.1, 0.5, 0.42), steel);
        head.position.set(0, 5.72, 0);
        shutterGrp.add(head);
        grp.add(shutterGrp);

        // Shutter notice plate (same canvas pipeline as the wall sign)
        const bCv = document.createElement('canvas');
        bCv.width = 512; bCv.height = 128;
        const bg2 = bCv.getContext('2d');
        bg2.fillStyle = '#e8e8e4'; bg2.fillRect(0, 0, 512, 128);
        bg2.strokeStyle = '#1a1a1a'; bg2.lineWidth = 6; bg2.strokeRect(3, 3, 506, 122);
        bg2.fillStyle = '#1a1a1a'; bg2.font = '900 40px "Arial Black", sans-serif';
        bg2.textAlign = 'center'; bg2.fillText('BAY 19', 256, 56);
        bg2.font = '700 22px ui-monospace, monospace';
        bg2.fillText('NITROUS · DO NOT BLOCK', 256, 96);
        const bTex = new THREE.CanvasTexture(bCv);
        bTex.colorSpace = THREE.SRGBColorSpace;
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: bTex }));
        plate.position.set(0, 4.15, shutterGrp.position.z - 0.08);
        plate.rotation.y = Math.PI;
        grp.add(plate);

        // ── glazed office wall on the right ────────────────────────────────
        // A lit managerial office behind glass: frames + warm interior glow.
        const office = new THREE.Group();
        office.position.set(half - 0.3, 0, -3.2);
        const officeGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(9.4, 3.5),
          new THREE.MeshBasicMaterial({ color: 0xfff1d6 })
        );
        officeGlow.position.set(0, 2.5, -0.2);
        officeGlow.rotation.y = -Math.PI / 2;
        office.add(officeGlow);
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0xdbe6ef, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.5
        });
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.5), glassMat);
        pane.position.set(0, 2.5, 0.04);
        pane.rotation.y = -Math.PI / 2;
        office.add(pane);
        // Mullions
        const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 3.6, 0.12), steel, 8);
        for (let i = 0; i < 8; i++) {
          dm.position.set(0, 2.5, -4.5 + (i * 9.0) / 7);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          mull.setMatrixAt(i, dm.matrix);
        }
        mull.instanceMatrix.needsUpdate = true;
        office.add(mull);
        [-1, 1].forEach((s) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 9.4), steel);
          rail.position.set(0, 2.5 + s * 1.78, 0);
          office.add(rail);
        });
        grp.add(office);

        // ── ceiling ────────────────────────────────────────────────────────
        // Slab + exposed trusses + strip lights. The old build had no ceiling,
        // so the white void above the car read as fog rather than a roof.
        const slab = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.4, half * 2), concreteDark);
        slab.position.set(0, H + 0.2, 0);
        grp.add(slab);

        const trussMat = new THREE.MeshStandardMaterial({ color: 0x4a4e56, roughness: 0.5, metalness: 0.7 });
        const trusses = new THREE.InstancedMesh(new THREE.BoxGeometry(half * 2 - 0.4, 0.22, 0.22), trussMat, 9);
        for (let i = 0; i < 9; i++) {
          dm.position.set(0, H - 0.42, -half + 1.2 + i * ((half * 2 - 2.4) / 8));
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          trusses.setMatrixAt(i, dm.matrix);
        }
        trusses.instanceMatrix.needsUpdate = true;
        grp.add(trusses);

        // Continuous LED strip lights hung under the trusses (emissive, no
        // runtime cost) — these are what actually lift the paint highlights.
        const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(half * 1.7, 0.07, 0.16), ledMat, 6);
        for (let i = 0; i < 6; i++) {
          dm.position.set(0, H - 0.62, -half + 2.6 + i * ((half * 2 - 5.2) / 5));
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          leds.setMatrixAt(i, dm.matrix);
        }
        leds.instanceMatrix.needsUpdate = true;
        grp.add(leds);

        // ── parts mezzanine over the back-left corner ──────────────────────
        const mez = new THREE.Group();
        mez.position.set(-half + 1.0, 0, -half + 1.0);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 6.4), concreteDark);
        deck.position.set(4.5, 4.1, 3.2);
        mez.add(deck);
        const railMat = new THREE.MeshStandardMaterial({ color: 0xf0c419, roughness: 0.6, metalness: 0.3 });
        const railGeo = new THREE.BoxGeometry(9.0, 0.07, 0.07);
        [4.24, 4.68].forEach((yy) => {
          const r1 = new THREE.Mesh(railGeo, railMat);
          r1.position.set(4.5, yy, 6.34);
          mez.add(r1);
        });
        const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), railMat, 9);
        for (let i = 0; i < 9; i++) {
          dm.position.set(0.2 + i * 1.075, 4.62, 6.34);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          posts.setMatrixAt(i, dm.matrix);
        }
        posts.instanceMatrix.needsUpdate = true;
        mez.add(posts);
        // Support legs
        [[0.3, 0.3], [8.7, 0.3], [0.3, 6.2], [8.7, 6.2]].forEach(([px, pz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.1, 0.22), steel);
          leg.position.set(px, 2.05, pz);
          mez.add(leg);
        });
        grp.add(mez);

        // Real light sources for the fixtures above. Two ceiling points plus a
        // warm office spill; kept to 3 lights so the per-material cost stays
        // negligible next to the existing key/fill/rim rig.
        const ceilA = new THREE.PointLight(0xffffff, 22, 26, 2);
        ceilA.position.set(-4.5, H - 1.1, 1.5);
        const ceilB = new THREE.PointLight(0xffffff, 18, 24, 2);
        ceilB.position.set(5.0, H - 1.1, -3.0);
        const officeSpill = new THREE.PointLight(0xffe7c2, 12, 18, 2);
        officeSpill.position.set(half - 1.6, 2.6, -3.2);
        grp.add(ceilA, ceilB, officeSpill);
        grp.userData.lights = { ceilA, ceilB, officeSpill };

        garageGroup.add(grp);
        garageGroup.userData.shell = grp;
        return grp;
      }

      // ── GARAGE DRESSING (GLB props) ──────────────────────────────────────
      // The p10 plan dresses a 5.9m ring with furniture. This adds the things a
      // real bay has and a turntable shot needs: a tiled pit-lane floor, a tyre
      // stack wall, a workbench with tools, drums, a floor jack, planters and
      // back-lot blocks seen through the shutter opening.
      //
      // All of it is procedural geometry laid out against the shell from p17;
      // the CC0 GLBs are layered on top by layoutGarageProps().
      function buildGarageDressing(THREE, garageGroup, opts) {
        const R = (opts && opts.radius) || 16.5;
        const half = R - 0.6;
        const grp = new THREE.Group();
        grp.name = 'nitrous-garage-dressing';

        const mk = (geo, mat, x, y, z, ry) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          if (ry) m.rotation.y = ry;
          m.castShadow = true;
          m.receiveShadow = true;
          grp.add(m);
          return m;
        };

        const rubber = new THREE.MeshStandardMaterial({ color: 0x191a1d, roughness: 0.95 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.4, metalness: 0.85 });
        const wood = new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: 0.82 });
        const yellow = new THREE.MeshStandardMaterial({ color: 0xe8b91d, roughness: 0.55, metalness: 0.25 });
        const red = new THREE.MeshStandardMaterial({ color: 0xa8271f, roughness: 0.5, metalness: 0.35 });

        // ── tiled pit-lane floor in front of the shutter ───────────────────
        // 2m porcelain grid laid over the concrete so the bay has a working
        // edge; the turntable disc still sits on bare floor.
        const tileGeo = new THREE.BoxGeometry(1.96, 0.012, 1.96);
        const tileA = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: 0.34, metalness: 0.06 });
        const tileB = new THREE.MeshStandardMaterial({ color: 0x2c3037, roughness: 0.36, metalness: 0.1 });
        const COLS = 7, ROWS = 4;
        const tiles = new THREE.InstancedMesh(tileGeo, tileA, COLS * ROWS);
        const dm = new THREE.Object3D();
        let ti = 0;
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            dm.position.set((c - (COLS - 1) / 2) * 2.0, 0.006, half - 4.6 - r * 2.0);
            dm.rotation.set(0, 0, 0);
            dm.scale.set(1, 1, 1);
            dm.updateMatrix();
            tiles.setMatrixAt(ti++, dm.matrix);
          }
        }
        tiles.instanceMatrix.needsUpdate = true;
        tiles.receiveShadow = true;
        grp.add(tiles);
        // Checker accents: a second instanced set pushed 0.6mm above, dark cells
        const acc = new THREE.InstancedMesh(tileGeo, tileB, 14);
        let ai = 0;
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            if ((c + r) % 2 === 0 && ai < 14) {
              dm.position.set((c - (COLS - 1) / 2) * 2.0, 0.007, half - 4.6 - r * 2.0);
              dm.updateMatrix();
              acc.setMatrixAt(ai++, dm.matrix);
            }
          }
        }
        acc.instanceMatrix.needsUpdate = true;
        grp.add(acc);

        // ── tyre stack wall along the back-right ───────────────────────────
        // Stacks of 4 in a 5-wide block: 20 tyres in 1 InstancedMesh.
        const tyreGeo = new THREE.TorusGeometry(0.42, 0.155, 8, 18);
        tyreGeo.rotateX(Math.PI / 2);
        const tyres = new THREE.InstancedMesh(tyreGeo, rubber, 24);
        let yi = 0;
        for (let sx = 0; sx < 6; sx++) {
          const stackH = 3 + (sx % 2);
          for (let sy = 0; sy < stackH; sy++) {
            dm.position.set(half - 3.1 - sx * 1.0, 0.16 + sy * 0.31, -half + 2.4 + (sx % 2) * 0.16);
            dm.rotation.set(0, (sx * 0.7) % Math.PI, 0);
            dm.scale.set(1, 1, 1);
            dm.updateMatrix();
            tyres.setMatrixAt(yi++, dm.matrix);
          }
        }
        tyres.count = yi;
        tyres.instanceMatrix.needsUpdate = true;
        tyres.castShadow = true;
        tyres.receiveShadow = true;
        grp.add(tyres);

        // ── workbench along the left wall ──────────────────────────────────
        const bench = new THREE.Group();
        bench.position.set(-half + 0.9, 0, 1.0);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 4.6), wood);
        top.position.set(0, 0.94, 0); bench.add(top);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 4.46), steel);
        apron.position.set(0, 0.72, 0); bench.add(apron);
        [[-0.36, -2.1], [0.36, -2.1], [-0.36, 2.1], [0.36, 2.1]].forEach(([px, pz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.09), steel);
          leg.position.set(px, 0.46, pz); bench.add(leg);
        });
        // Pegboard back panel + hung tools
        const peg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 4.4), new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.9 }));
        peg.position.set(-0.47, 1.75, 0); bench.add(peg);
        const tools = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.42, 0.09), steel, 12);
        for (let i = 0; i < 12; i++) {
          dm.position.set(-0.43, 1.95 + (i % 3) * 0.18, -1.9 + i * 0.34);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1 + (i % 4) * 0.25, 1);
          dm.updateMatrix();
          tools.setMatrixAt(i, dm.matrix);
        }
        tools.instanceMatrix.needsUpdate = true;
        bench.add(tools);
        // Tool chest + parts drawers under the bench
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 1.5), red);
        chest.position.set(0.02, 0.43, -1.3); bench.add(chest);
        const drawer = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.16, 1.36), steel, 5);
        for (let i = 0; i < 5; i++) {
          dm.position.set(0.43, 0.12 + i * 0.165, -1.3);
          dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix();
          drawer.setMatrixAt(i, dm.matrix);
        }
        drawer.instanceMatrix.needsUpdate = true;
        bench.add(drawer);
        grp.add(bench);

        // ── oil drums, jack, chocks, extinguisher ─────────────────────────
        const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16);
        [[half - 1.9, -2.2, 0], [half - 1.9, -1.55, 0], [half - 2.6, -1.9, 0]].forEach(([x, z], i) => {
          const d = mk(drumGeo, i === 1 ? yellow : steel, x, 0.44, z);
          d.rotation.y = i * 0.9;
        });
        // Two-post jack
        const jack = new THREE.Group();
        jack.position.set(4.35, 0, 3.1);
        const jackBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.05), steel);
        jackBase.position.y = 0.07; jack.add(jackBase);
        const jackArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.9), yellow);
        jackArm.position.set(0, 0.2, -0.1); jack.add(jackArm);
        const jackCup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), steel);
        jackCup.position.set(0, 0.3, 0.3); jack.add(jackCup);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 8), steel);
        handle.position.set(0, 0.34, -0.6);
        handle.rotation.x = Math.PI / 2.6;
        jack.add(handle);
        grp.add(jack);
        // Wheel chocks + fire extinguisher by the shutter
        const chockGeo = new THREE.BoxGeometry(0.34, 0.16, 0.22);
        [[-2.6, half - 1.5], [2.6, half - 1.5]].forEach(([x, z]) => {
          const c = mk(chockGeo, rubber, x, 0.08, z);
          c.rotation.x = 0.18;
        });
        const ext = mk(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 14), red, half - 0.9, 0.31, half - 1.1);
        ext.rotation.z = 0.06;
        const extTop = mk(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), steel, half - 0.9, 0.68, half - 1.1);

        // ── concrete planters flanking the shutter ────────────────────────
        const planterMat = new THREE.MeshStandardMaterial({ color: 0xb6b6b0, roughness: 0.92 });
        const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.95 });
        [[-(half - 3.4), half - 1.2], [half - 3.4, half - 1.2]].forEach(([x, z]) => {
          mk(new THREE.BoxGeometry(1.5, 0.62, 1.2), planterMat, x, 0.31, z);
          const bush = mk(new THREE.IcosahedronGeometry(0.46, 1), shrubMat, x, 0.86, z);
          bush.scale.set(1.25, 0.85, 1.05);
        });

        // ── back-lot blocks + kerb seen past the shutter ──────────────────
        // Cheap parallax so the opening is not a flat white card.
        const lotMat = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.95 });
        const lotGeo = new THREE.BoxGeometry(1, 1, 1);
        const lot = new THREE.InstancedMesh(lotGeo, lotMat, 10);
        for (let i = 0; i < 10; i++) {
          const w = 5 + (i % 3) * 3;
          const h = 7 + ((i * 7) % 15);
          dm.position.set(-22 + i * 5.2, h / 2, half + 13 + (i % 4) * 6);
          dm.rotation.set(0, (i % 5) * 0.09, 0);
          dm.scale.set(w, h, 6 + (i % 3) * 2);
          dm.updateMatrix();
          lot.setMatrixAt(i, dm.matrix);
        }
        lot.instanceMatrix.needsUpdate = true;
        grp.add(lot);

        garageGroup.add(grp);
        garageGroup.userData.dressing = grp;
        return grp;
      }

      // ── CITY TUNNELS ─────────────────────────────────────────────────────
      // The launch tunnel in p11 only exists for the first 85m, which meant the
      // "tunnel run" in the stage names was a lie: after Stuttgart you raced
      // through open fog. This builds one real bore per stage.
      //
      // Each bore is a road-width concrete tube the player is forced through:
      //   - side walls, a curved soffit and a floor apron, all cut to a length
      //   - a portal facade at each end (the visible "mouth")
      //   - interior lighting strips and a per-city accent band
      //   - its own fog/sky overrides while the player is inside
      //
      // Geometry is static per stage (no per-frame rebuild), so the cost is a
      // handful of draw calls for the whole 4-stage route.
      function buildStageTunnels(THREE, raceGroup, opts) {
        const ROAD_HALF_ = (opts && opts.roadHalf) || 7.4;
        const tunnels = [];
        const INNER = ROAD_HALF_ + 0.9;

        ROUTE_STAGES.forEach((stage, si) => {
          const t = stage.tunnel;
          if (!t) return;
          const zStart = stageZ(si, t.at);
          const zEnd = zStart + t.len;
          const grp = new THREE.Group();
          grp.position.set(0, 0, -zStart);   // world is laid out along −Z
          grp.visible = false;
          grp.userData = { zStart, zEnd, stage: si, style: t.style, inside: false };

          const concrete = new THREE.MeshStandardMaterial({ color: 0x3c3f45, roughness: 0.92, metalness: 0.04 });
          const concreteLite = new THREE.MeshStandardMaterial({ color: 0x54585f, roughness: 0.88, metalness: 0.05 });
          const accentCol = new THREE.Color(stage.accent || '#ffffff');

          // ── bore sides ──────────────────────────────────────────────────
          [-1, 1].forEach((s) => {
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9.4, t.len), concrete);
            w.position.set(s * (INNER + 0.45), 4.7, -t.len / 2);
            grp.add(w);
            // Skirting ledgeline so the bore reads as tall when you pass through
            const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, t.len), concreteLite);
            ledge.position.set(s * (INNER - 0.15), 0.6, -t.len / 2);
            grp.add(ledge);
          });

          // ── soffit ──────────────────────────────────────────────────────
          // Half-cylinder shell so the roof curves like a real bore instead of
          // being a flat lid with a visible seam.
          const soffitGeo = new THREE.CylinderGeometry(INNER + 1.35, INNER + 1.35, t.len, 20, 1, true, 0, Math.PI);
          soffitGeo.rotateZ(Math.PI / 2);
          soffitGeo.rotateY(Math.PI / 2);
          const soffit = new THREE.Mesh(soffitGeo, new THREE.MeshStandardMaterial({
            color: 0x44484e, roughness: 0.9, metalness: 0.05, side: THREE.BackSide
          }));
          soffit.position.set(0, 2.9, -t.len / 2);
          grp.add(soffit);

          // ── road apron ──────────────────────────────────────────────────
          const apron = new THREE.Mesh(
            new THREE.PlaneGeometry(INNER * 2 + 0.9, t.len),
            new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.18 })
          );
          apron.rotation.x = -Math.PI / 2;
          apron.position.set(0, 0.012, -t.len / 2);
          grp.add(apron);

          // ── interior lighting ───────────────────────────────────────────
          // Real bores are lit by a rhythm of fittings, not a continuous neon
          // line: the strobing gap is what tells your eye how fast you are
          // moving. So the wall band is dashes with gaps, plus a second row
          // lower down (the LED skirting used in road tunnels) and rib arches
          // crossing the soffit. The accent colour is used sparingly; the
          // structure stays concrete grey so it reads as a real tunnel.
          const bandMat = new THREE.MeshBasicMaterial({ color: accentCol });
          const warmLamp = new THREE.MeshBasicMaterial({ color: 0xfff2d4 });
          const dashLen = 5.0, dashGap = 3.4;
          const dashCount = Math.max(4, Math.floor(t.len / (dashLen + dashGap)));
          const dashGeo = new THREE.BoxGeometry(0.1, 0.15, dashLen);
          [-1, 1].forEach((s) => {
            for (let d = 0; d < dashCount; d++) {
              const band = new THREE.Mesh(dashGeo, bandMat);
              band.position.set(s * (INNER - 0.02), 3.15, -(6 + d * (dashLen + dashGap) + dashLen / 2));
              grp.add(band);
            }
          });
          // Low skirting LEDs (white, no accent) along both wall bases.
          const skirtCount = Math.max(3, Math.floor(t.len / 12));
          const skirtGeo = new THREE.BoxGeometry(0.06, 0.07, 3.6);
          [-1, 1].forEach((s) => {
            for (let k = 0; k < skirtCount; k++) {
              const led = new THREE.Mesh(skirtGeo, warmLamp);
              led.position.set(s * (INNER - 0.28), 0.78, -(8 + k * 12));
              grp.add(led);
            }
          });
          // Structural ribs every ~24 m: a thin arch that reads as a cast
          // concrete ring and gives the bore visible depth cues.
          const ribCount = Math.max(3, Math.floor(t.len / 24));
          const ribMat = new THREE.MeshStandardMaterial({ color: 0x5b6068, roughness: 0.92, metalness: 0.04 });
          const ribGeo = new THREE.TorusGeometry(INNER + 1.3, 0.18, 5, 18, Math.PI);
          for (let r = 0; r < ribCount; r++) {
            const rib = new THREE.Mesh(ribGeo, ribMat);
            rib.position.set(0, 2.9, -(10 + r * 24));
            grp.add(rib);
          }
          const lampCount = Math.max(4, Math.floor(t.len / 26));
          const lampGeo = new THREE.BoxGeometry(3.2, 0.1, 0.5);
          const lampMat = new THREE.MeshBasicMaterial({ color: 0xf2f7ff });
          const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampCount);
          const dmz = new THREE.Object3D();
          for (let i = 0; i < lampCount; i++) {
            dmz.position.set(0, 8.25, -(6 + (i * (t.len - 12)) / Math.max(1, lampCount - 1)));
            dmz.rotation.set(0, 0, 0);
            dmz.scale.set(1, 1, 1);
            dmz.updateMatrix();
            lamps.setMatrixAt(i, dmz.matrix);
          }
          lamps.instanceMatrix.needsUpdate = true;
          grp.add(lamps);

          // ── portals ─────────────────────────────────────────────────────
          // Entrance and exit mouths: a slab with the bore knocked out of it,
          // plus an overhead sign so you know which city you are entering.
          const portalTex = (() => {
            const cv = document.createElement('canvas');
            cv.width = 512; cv.height = 128;
            const c = cv.getContext('2d');
            c.fillStyle = '#0b0d11'; c.fillRect(0, 0, 512, 128);
            c.fillStyle = stage.accent || '#ffffff';
            c.fillRect(0, 0, 512, 6); c.fillRect(0, 122, 512, 6);
            c.fillStyle = '#f8fafc';
            c.font = '900 54px "Arial Black", Impact, sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(stage.city, 256, 58);
            c.fillStyle = stage.accent || '#ffffff';
            c.font = '700 22px ui-monospace, monospace';
            c.fillText(stage.tag + ' · ' + Math.round(t.len) + ' M', 256, 102);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          })();

          // ── portal architecture ───────────────────────────────────────
          // Real buildings frame the mouth instead of three grey slabs: city
          // blocks stacked either side and above, so the bore opens out of a
          // built-up street the way a real tunnel does.
          const PORTAL_BLOCKS = [
            // [catalogId, x, height, zRot]
            ['tower2', -(INNER + 7.5), 26],
            ['tower2', INNER + 7.5, 26],
            ['blockC', -(INNER + 3.2), 15],
            ['blockC', INNER + 3.2, 15],
            ['blockD', -(INNER + 12.5), 19],
            ['blockD', INNER + 12.5, 19]
          ];

          [0, -t.len].forEach((zz, pi) => {
            const face = new THREE.Group();
            face.position.z = zz;
            // Structural ring: lintel + jambs. Thinner than before so it reads
            // as a portal lip, not a wall.
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(INNER * 2 + 4.0, 1.05, 0.9), concreteLite);
            lintel.position.set(0, 9.05, 0);
            face.add(lintel);
            [-1, 1].forEach((sd) => {
              const jamb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10, 0.9), concreteLite);
              jamb.position.set(sd * (INNER + 0.75), 5, 0);
              face.add(jamb);
            });
            // Overhead sign on the approach face only.
            if (pi === 0) {
              const sign = new THREE.Mesh(
                new THREE.PlaneGeometry(9.2, 2.3),
                new THREE.MeshBasicMaterial({ map: portalTex })
              );
              sign.position.set(0, 9.06, 0.52);
              face.add(sign);
            }
            // City blocks around the mouth, resolved later once GLBs land.
            face.userData.portalBlocks = PORTAL_BLOCKS;
            grp.add(face);
            grp.userData.faces = grp.userData.faces || [];
            grp.userData.faces.push(face);
          });

          raceGroup.add(grp);
          tunnels.push(grp);
        });

        return tunnels;
      }

      // Portals are authored before the GLBs finish streaming, so the blocks
      // around each mouth are added here once (idempotent, guarded).
      function dressTunnelPortals(THREE, tunnels, loader) {
        if (!loader || !window.__NITROUS_LOAD_PROP) return;
        const cat = window.__NITROUS_PROP_CATALOG || [];
        const entryOf = (id) => cat.find((p) => p.id === id);
        tunnels.forEach((grp) => {
          if (!grp.userData.faces || grp.userData.portalsDressed) return;
          grp.userData.portalsDressed = true;
          grp.userData.faces.forEach((face) => {
            (face.userData.portalBlocks || []).forEach(([id, x, height], bi) => {
              const entry = entryOf(id);
              if (!entry) return;
              window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
                if (!raw) return;
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                inner.add(obj);
                inner.position.set(x, 0, bi % 2 === 0 ? 2.5 : -3.5);
                inner.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
                face.add(inner);
              }, () => {});
            });
          });
        });
      }

      // Called from the frame loop. Only the bore the player is inside (or
      // about to reach) is made visible; the rest stay culled.
      function updateStageTunnels(tunnels, playerZ) {
        if (!tunnels || !tunnels.length) return;
        const LOOKAHEAD = 260;
        for (let i = 0; i < tunnels.length; i++) {
          const g = tunnels[i];
          const u = g.userData;
          const near = playerZ > u.zStart - LOOKAHEAD && playerZ < u.zEnd + 40;
          g.visible = near;
          u.inside = playerZ >= u.zStart && playerZ <= u.zEnd;
        }
      }

      // ── PER-STAGE SKYLINE ────────────────────────────────────────────────
      // One dressing set per city, built from CC0 Kenney City blocks plus a few
      // instanced slabs. Each city gets its own massing and silhouette so the
      // four stages stop looking like the same fog with a different sign.
      //
      // All four sets are built once and toggled by visibility, so the whole
      // route costs nothing at frame time beyond a flag flip.
      function buildStageSkylines(THREE, raceGroup, loader) {
        const sets = {};
        if (!window.__NITROUS_LOAD_PROP) return sets;

        const cat = window.__NITROUS_PROP_CATALOG || [];
        const entryOf = (id) => cat.find((p) => p.id === id);

        // Each row is [catalogId, height, count, firstOffset, spacing, latMin, latMax].
        // Trees and blocks are mixed per city so no skyline is one model
        // repeated: Stuttgart gets pines and oaks, Houston refineries and
        // broadleaf, New York towers only, LA palms and low blocks.
        const profiles = {
          stuttgart: [
            ['blockA', 14, 8, 140, 380, 36, 60],
            ['tower2', 24, 4, 480, 320, 46, 74],
            ['pine', 9, 10, 90, 280, 14, 26],
            ['oak', 8, 8, 320, 340, 15, 28],
            ['bush', 1.6, 14, 60, 240, 12, 20]
          ],
          houston: [
            ['tower2', 32, 8, 120, 280, 40, 70],
            ['blockC', 18, 7, 200, 320, 34, 58],
            ['oak', 7, 10, 80, 300, 14, 24],
            ['bush', 1.4, 12, 40, 260, 12, 19]
          ],
          newyork: [
            ['tower2', 52, 11, 90, 200, 30, 52],
            ['blockC', 34, 7, 160, 260, 26, 44],
            ['blockD', 26, 6, 380, 280, 28, 46],
            ['bush', 1.2, 8, 60, 300, 12, 18]
          ],
          losangeles: [
            ['palm', 11, 14, 50, 190, 13, 28],
            ['blockD', 15, 8, 150, 330, 36, 62],
            ['blockA', 12, 6, 420, 340, 38, 66],
            ['bush', 1.5, 10, 70, 280, 12, 20]
          ]
        };

        Object.keys(profiles).forEach((key, si) => {
          const grp = new THREE.Group();
          grp.visible = false;
          grp.userData = { stage: si, key };
          raceGroup.add(grp);
          sets[key] = grp;

          profiles[key].forEach(([id, height, count, firstOff, spacing, latMin, latMax]) => {
            const entry = entryOf(id);
            if (!entry) return;
            window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
              if (!raw) return;
              for (let i = 0; i < count; i++) {
                const local = firstOff + i * spacing + (i % 3) * 47;
                if (local > STAGE_LEN + 260) break;
                const absZ = stageZ(si, local);
                const side = i % 2 === 0 ? -1 : 1;
                const lat = latMin + (((i * 7) % 100) / 100) * (latMax - latMin);
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                // Buildings face the road (a street has its fronts to the
                // kerb); foliage and bushes spin freely so no two look alike.
                const isVegetation = /pine|oak|palm|bush|trees/.test(id);
                inner.rotation.y = isVegetation
                  ? (i * 1.31) % (Math.PI * 2)
                  : (side > 0 ? -Math.PI / 2 : Math.PI / 2);
                inner.add(obj);
                inner.visible = false;
                grp.add(inner);
                grp.userData.items = grp.userData.items || [];
                grp.userData.items.push({ absZ, x: side * (ROAD_HALF + lat), obj: inner });
              }
            }, () => {});
          });
        });

        return sets;
      }

      // Show only the active city's set and lay its props along the curve.
      function updateStageSkylines(sets, stageIdx, playerZ, curveOffset) {
        if (!sets) return;
        Object.keys(sets).forEach((k) => {
          const g = sets[k];
          const on = g.userData.stage === stageIdx;
          g.visible = on;
          if (!on || !g.userData.items) return;
          for (let i = 0; i < g.userData.items.length; i++) {
            const it = g.userData.items[i];
            const dz = it.absZ - playerZ;
            const vis = dz > -40 && dz < 400;
            it.obj.visible = vis;
            if (vis) it.obj.position.set(curveOffset(dz) + it.x, 0, -dz);
          }
        });
      }

      // ── PER-STAGE ATMOSPHERE ─────────────────────────────────────────────
      // Fog density, exposure and key/fill balance per city. This is where the
      // "improve the lighting" actually lands: the old build ran one white
      // studio rig and one grey fog for the entire 4-stage route, so night
      // cities were lit like a showroom and had no depth cues.
      function applyStageAtmosphere(THREE, scene, renderer, stageIdx, lights, tunnelInside) {
        const ATM = [
          // stuttgart: overcast daylight, high key, long soft shadows
          { fog: 0.0072, exposure: 1.20, hemi: 1.30, key: 1.85, fill: 0.55, rim: 0.80 },
          // houston: humid night, sodium/haze, strong rim to read the car
          { fog: 0.0125, exposure: 1.34, hemi: 0.72, key: 1.05, fill: 0.42, rim: 1.15 },
          // new york: dense blue night, tungsten pockets
          { fog: 0.0165, exposure: 1.40, hemi: 0.58, key: 0.95, fill: 0.38, rim: 1.25 },
          // los angeles: dusk haze, warm low sun
          { fog: 0.0105, exposure: 1.28, hemi: 1.05, key: 1.55, fill: 0.48, rim: 1.00 }
        ];
        const a = ATM[stageIdx] || ATM[0];
        if (scene.fog) {
          // Going into a bore darkens and thickens the air slightly; it sells
          // the transition far better than a hard cut.
          scene.fog.density = a.fog * (tunnelInside ? 1.45 : 1);
        }
        if (renderer) renderer.toneMappingExposure = a.exposure * (tunnelInside ? 0.88 : 1);
        if (lights) {
          const insideMul = tunnelInside ? 0.55 : 1;
          if (lights.hemi) lights.hemi.intensity = a.hemi * insideMul;
          if (lights.key) lights.key.intensity = a.key * insideMul;
          if (lights.fill) lights.fill.intensity = a.fill * insideMul;
          if (lights.rim) lights.rim.intensity = a.rim * (tunnelInside ? 1.5 : 1);
          // The bounce only exists to fill a roofed space. On the open highway
          // it would wash out the sky, so it fades out as the stage darkens.
          if (lights.bounce) lights.bounce.intensity = (stageIdx === 0 ? 0.30 : 0.16) * insideMul;
        }
      }

      // ── CITY BACKDROPS ───────────────────────────────────────────────────
      // The highway used to dead-end into scene.background: one flat colour.
      // These are painted horizons — layered gradient + hazed silhouettes, drawn
      // once to a canvas at load time and mapped on to a large curved shell that
      // follows the camera. Cheaper than a cubemap, and because each one is
      // authored from the city's own palette it actually reads as that place.
      //
      // Everything here is procedural (canvas 2D), so there are no third-party
      // photographic assets and nothing to download at runtime.
      function paintCitySky(ctx, W, H, city, tint) {
        const c = ctx;
        // ── sky gradient ──────────────────────────────────────────────────
        const grad = c.createLinearGradient(0, 0, 0, H);
        if (city === 'stuttgart') {
          grad.addColorStop(0.00, '#7d8a9c');
          grad.addColorStop(0.42, '#aab4bf');
          grad.addColorStop(0.66, '#c9ccd2');
          grad.addColorStop(1.00, '#d6d6d2');
        } else if (city === 'houston') {
          grad.addColorStop(0.00, '#0a0714');
          grad.addColorStop(0.40, '#1d1330');
          grad.addColorStop(0.70, '#3a1d3e');
          grad.addColorStop(1.00, '#5c2a34');
        } else if (city === 'newyork') {
          grad.addColorStop(0.00, '#05080f');
          grad.addColorStop(0.38, '#0b1420');
          grad.addColorStop(0.68, '#1b2b3c');
          grad.addColorStop(1.00, '#3a4a58');
        } else {
          grad.addColorStop(0.00, '#0d0a18');
          grad.addColorStop(0.36, '#2b1730');
          grad.addColorStop(0.66, '#5c2b2c');
          grad.addColorStop(1.00, '#a35e39');
        }
        c.fillStyle = grad;
        c.fillRect(0, 0, W, H);

        // ── stars (night cities only) ─────────────────────────────────────
        if (city !== 'stuttgart') {
          // Hash each axis independently. Multiplying a single counter by two
          // primes (the obvious version) lays the stars out on a lattice, which
          // renders as visible diagonal streaks of "rain".
          const srnd = (n) => {
            const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
            return x - Math.floor(x);
          };
          c.fillStyle = '#ffffff';
          for (let i = 0; i < 260; i++) {
            const sx = srnd(i * 1.7) * W;
            const sy = srnd(i * 2.9 + 11.3) * H * 0.58;
            const r = srnd(i * 4.1 + 3.7) > 0.86 ? 1.8 : 0.9;
            c.globalAlpha = 0.18 + srnd(i * 6.3) * 0.62;
            c.fillRect(sx, sy, r, r);
          }
          c.globalAlpha = 1;
        }

        // ── horizon glow ──────────────────────────────────────────────────
        const glow = c.createRadialGradient(W * 0.5, H * 0.72, 10, W * 0.5, H * 0.72, W * 0.55);
        if (city === 'houston') {
          glow.addColorStop(0, 'rgba(255,150,80,0.30)');
          glow.addColorStop(1, 'rgba(255,150,80,0)');
        } else if (city === 'newyork') {
          glow.addColorStop(0, 'rgba(120,190,255,0.22)');
          glow.addColorStop(1, 'rgba(120,190,255,0)');
        } else if (city === 'losangeles') {
          glow.addColorStop(0, 'rgba(255,170,90,0.34)');
          glow.addColorStop(1, 'rgba(255,170,90,0)');
        } else {
          glow.addColorStop(0, 'rgba(255,250,235,0.28)');
          glow.addColorStop(1, 'rgba(255,250,235,0)');
        }
        c.fillStyle = glow;
        c.fillRect(0, 0, W, H);

        // ── three silhouette layers, back to front ────────────────────────
        // Deterministic pseudo-random so the skyline is identical every load.
        const rnd = (n) => {
          const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
          return x - Math.floor(x);
        };

        const layer = (depth, count, minH, maxH, shade, windows) => {
          const baseY = H * (0.74 + depth * 0.055);
          c.fillStyle = shade;
          for (let i = 0; i < count; i++) {
            const bw = W * (0.028 + rnd(i + depth * 91) * 0.055);
            const bh = H * (minH + rnd(i * 3.7 + depth * 17) * (maxH - minH));
            const bx = (i / count) * W * 1.06 - W * 0.03 + rnd(i * 5.1) * W * 0.02;
            c.fillRect(bx, baseY - bh, bw, bh);
            // Setback tower cap on the taller blocks
            if (bh > H * (minH + (maxH - minH) * 0.55)) {
              c.fillRect(bx + bw * 0.28, baseY - bh - H * 0.045, bw * 0.44, H * 0.05);
              if (city === 'newyork') {
                c.fillRect(bx + bw * 0.46, baseY - bh - H * 0.10, bw * 0.08, H * 0.055);
              }
            }
            // Lit windows
            if (windows) {
              c.fillStyle = windows;
              const cols = Math.max(1, Math.floor(bw / (W * 0.008)));
              const rows = Math.max(2, Math.floor(bh / (H * 0.022)));
              for (let cx = 0; cx < cols; cx++) {
                for (let cy = 0; cy < rows; cy++) {
                  if (rnd(i * 31 + cx * 7 + cy * 13) > 0.62) continue;
                  c.globalAlpha = 0.25 + rnd(i + cx + cy * 3) * 0.7;
                  c.fillRect(
                    bx + (cx + 0.3) * (bw / cols),
                    baseY - bh + (cy + 0.4) * (bh / rows),
                    Math.max(1, (bw / cols) * 0.42),
                    Math.max(1, (bh / rows) * 0.38)
                  );
                }
              }
              c.globalAlpha = 1;
              c.fillStyle = shade;
            }
          }
        };

        if (city === 'stuttgart') {
          // Low industrial sheds and a couple of plant chimneys, no towers.
          layer(0, 26, 0.04, 0.10, 'rgba(150,158,168,0.55)', null);
          layer(1, 20, 0.06, 0.14, 'rgba(120,128,140,0.72)', null);
          c.fillStyle = 'rgba(96,104,116,0.9)';
          [0.18, 0.34, 0.71].forEach((fx) => {
            c.fillRect(W * fx, H * 0.42, W * 0.009, H * 0.34);
            c.fillRect(W * fx - W * 0.012, H * 0.55, W * 0.033, H * 0.02);
          });
          layer(2, 16, 0.03, 0.08, 'rgba(84,90,100,0.95)', 'rgba(255,238,200,0.5)');
        } else if (city === 'houston') {
          layer(0, 30, 0.05, 0.16, 'rgba(38,26,54,0.75)', 'rgba(255,190,120,0.35)');
          layer(1, 22, 0.10, 0.26, 'rgba(26,17,38,0.88)', 'rgba(255,180,90,0.55)');
          // Refinery flare stacks + vapour lights
          c.fillStyle = 'rgba(18,12,26,0.95)';
          [0.12, 0.47, 0.83].forEach((fx) => {
            c.fillRect(W * fx, H * 0.46, W * 0.006, H * 0.30);
            c.beginPath();
            c.arc(W * fx + W * 0.003, H * 0.455, W * 0.0055, 0, Math.PI * 2);
            c.fillStyle = 'rgba(255,150,70,0.85)';
            c.fill();
            c.fillStyle = 'rgba(18,12,26,0.95)';
          });
          layer(2, 18, 0.04, 0.12, 'rgba(14,9,20,0.98)', 'rgba(255,160,80,0.7)');
        } else if (city === 'newyork') {
          layer(0, 34, 0.08, 0.28, 'rgba(26,38,54,0.68)', 'rgba(180,220,255,0.3)');
          layer(1, 26, 0.16, 0.44, 'rgba(15,24,36,0.85)', 'rgba(190,225,255,0.45)');
          layer(2, 20, 0.10, 0.30, 'rgba(8,13,20,0.97)', 'rgba(210,235,255,0.65)');
        } else {
          // LA: low sprawl, a couple of towers, palms
          layer(0, 32, 0.03, 0.09, 'rgba(58,30,38,0.6)', 'rgba(255,200,140,0.35)');
          layer(1, 22, 0.05, 0.13, 'rgba(40,22,30,0.8)', 'rgba(255,190,120,0.55)');
          c.fillStyle = 'rgba(30,16,22,0.9)';
          [0.09, 0.22, 0.61, 0.88].forEach((fx) => {
            c.fillRect(W * fx, H * 0.50, W * 0.0035, H * 0.26);
            for (let fr = 0; fr < 6; fr++) {
              const ang = -Math.PI / 2 + (fr - 2.5) * 0.34;
              const len = H * (0.09 + (fr % 2) * 0.03);
              c.save();
              c.translate(W * fx, H * 0.50);
              c.rotate(ang);
              c.fillRect(-W * 0.0016, 0, W * 0.0032, len);
              c.restore();
            }
          });
          layer(2, 14, 0.02, 0.07, 'rgba(18,10,14,0.98)', 'rgba(255,170,90,0.75)');
        }

        // ── treeline ──────────────────────────────────────────────────────
        // The painted sky read as a flat billboard with buildings stuck on it:
        // there was nothing between the skyline and the road. A double band of
        // trees in front of the skyline fixes the depth ordering, and because
        // it is drawn with the same seeded hash as everything else it tiles
        // seamlessly on the cylinder.
        const treeBand = (baseY, height, color, density, seedOfs) => {
          c.fillStyle = color;
          const n = density;
          for (let t = 0; t < n; t++) {
            const r0 = rnd(t * 3.7 + seedOfs);
            const r1 = rnd(t * 5.1 + seedOfs + 2.3);
            const px = (t / n) * W + r0 * (W / n) * 1.4;
            const th = height * (0.55 + r1 * 0.75);
            const tw = th * (0.32 + r0 * 0.22);
            // conifer-ish stack or a round crown, alternating
            if (r1 > 0.52) {
              c.beginPath();
              c.moveTo(px, baseY - th);
              c.lineTo(px - tw * 0.5, baseY);
              c.lineTo(px + tw * 0.5, baseY);
              c.closePath();
              c.fill();
              c.beginPath();
              c.moveTo(px, baseY - th * 1.16);
              c.lineTo(px - tw * 0.34, baseY - th * 0.5);
              c.lineTo(px + tw * 0.34, baseY - th * 0.5);
              c.closePath();
              c.fill();
            } else {
              c.beginPath();
              c.ellipse(px, baseY - th * 0.55, tw * 0.55, th * 0.55, 0, 0, Math.PI * 2);
              c.fill();
              c.fillRect(px - tw * 0.06, baseY - th * 0.22, tw * 0.12, th * 0.24);
            }
          }
        };
        if (city === 'stuttgart') {
          treeBand(H * 0.735, H * 0.155, 'rgba(96,108,96,0.80)', 74, 31);
          treeBand(H * 0.795, H * 0.115, 'rgba(58,68,58,0.94)', 58, 71);
        } else if (city === 'newyork') {
          treeBand(H * 0.80, H * 0.075, 'rgba(10,17,25,0.92)', 46, 17);
        } else if (city === 'losangeles') {
          treeBand(H * 0.755, H * 0.12, 'rgba(40,24,26,0.88)', 52, 53);
          treeBand(H * 0.805, H * 0.09, 'rgba(24,14,16,0.96)', 40, 97);
        } else {
          treeBand(H * 0.79, H * 0.085, 'rgba(18,11,22,0.93)', 44, 43);
        }

        // ── haze over the whole thing ─────────────────────────────────────
        // Pulls the silhouettes back into the sky so the layers read as depth
        // rather than three pasted cut-outs.
        const haze = c.createLinearGradient(0, H * 0.4, 0, H);
        haze.addColorStop(0, 'rgba(255,255,255,0)');
        haze.addColorStop(1, 'rgba(' + tint + ',0.30)');
        c.fillStyle = haze;
        c.fillRect(0, 0, W, H);
      }

      function buildCityBackdrops(THREE, scene, sectors) {
        const W = 2048, H = 1024;
        const texs = {};
        sectors.forEach((sec) => {
          const cv = document.createElement('canvas');
          cv.width = W; cv.height = H;
          const tint = '0,0,0';
          paintCitySky(cv.getContext('2d'), W, H, sec.name.toLowerCase().replace(/[^a-z]/g, ''), tint);
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          texs[sec.name] = tex;
        });

        // The shell is a large cylinder rendered from the inside, parented to
        // the camera's X/Z so the horizon never slides away as the car moves.
        const geo = new THREE.CylinderGeometry(300, 300, 320, 48, 1, true);
        const mat = new THREE.MeshBasicMaterial({
          map: texs[(sectors[0] && sectors[0].name) || 'STUTTGART'],
          side: THREE.BackSide,
          depthWrite: false,
          fog: false
        });
        const shell = new THREE.Mesh(geo, mat);
        shell.position.y = 60;
        shell.renderOrder = -10;
        shell.frustumCulled = false;
        scene.add(shell);
        return { shell, texs, mat };
      }

      function setCityBackdrop(backdrop, sectorName) {
        if (!backdrop || !backdrop.texs) return;
        const tex = backdrop.texs[sectorName];
        if (!tex || backdrop.mat.map === tex) return;
        backdrop.mat.map = tex;
        backdrop.mat.needsUpdate = true;
      }

      // ── TRACK DECK AUDIO ─────────────────────────────────────────────────
      // The deck used to mount a hidden YouTube iframe per track. Two things
      // were wrong with that and both are visible in the screenshot: the embed
      // needs an extra user gesture to start, and remounting the iframe to
      // change track tears down the decoder mid-buffer — so switching songs did
      // nothing. It also cannot be preloaded, can't show real progress, and
      // breaks entirely offline.
      //
      // What replaces it is a plain <audio> element that is created ONCE and
      // re-pointed at a new source when the track changes. That gives us:
      //   * instant switch (the previous buffer keeps playing until the new
      //     source is ready, so there is no gap),
      //   * real play/pause/seek/progress via the element's own state,
      //   * preloading of the next track,
      //   * nothing to embed, nothing to block, works on a plain static host.
      //
      // Sources are looked up from `TRACK_SOURCES` (keyed by track key). A
      // source may be a direct audio URL or a function returning one. When a
      // track has no source we fall back to the Web Audio synth bed that the
      // race already uses, so the deck is never silent-but-lying.

      // Minimal stand-in used when there is no real Audio implementation.
      function createSilentAudio() {
        const noop = () => {};
        const stub = {
          src: '', volume: 1, currentTime: 0, duration: 0,
          preload: '', crossOrigin: '', loop: false,
          play() { return Promise.resolve(); },
          pause: noop, load: noop,
          removeAttribute() { this.src = ''; },
          addEventListener: noop, removeEventListener: noop
        };
        return stub;
      }

      function createDeckPlayer(opts) {
        const o = opts || {};
        // `Audio` is not defined in every environment that evaluates this
        // (SSR, test harnesses). Degrade to a silent stub rather than throwing
        // during mount: a missing deck must never take the garage down.
        const AudioCtor = (typeof window !== 'undefined' && (window.Audio || window.HTMLAudioElement)) || null;
        const audio = AudioCtor ? new AudioCtor() : createSilentAudio();
        audio.preload = 'auto';
        audio.crossOrigin = 'anonymous';
        audio.loop = false;
        // Route through the same output the game uses when available.
        let gainNode = null;
        let ctxRef = null;

        const state = {
          playing: false,
          ready: false,
          failed: false,
          key: null,
          duration: 0,
          currentTime: 0,
          volume: (o.volume == null ? 0.85 : o.volume)
        };
        audio.volume = state.volume;

        const listeners = { change: [], error: [], progress: [] };
        const emit = (type) => {
          const l = listeners[type] || [];
          for (let i = 0; i < l.length; i++) { try { l[i](state); } catch {} }
        };

        audio.addEventListener('loadedmetadata', () => {
          state.ready = true;
          state.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
          emit('change');
        });
        audio.addEventListener('timeupdate', () => {
          state.currentTime = audio.currentTime || 0;
          emit('progress');
        });
        audio.addEventListener('play', () => { state.playing = true; emit('change'); });
        audio.addEventListener('pause', () => { state.playing = false; emit('change'); });
        audio.addEventListener('ended', () => {
          state.playing = false;
          emit('change');
          if (typeof o.onEnded === 'function') o.onEnded(state);
        });
        audio.addEventListener('error', () => {
          // A dead URL must not leave the deck stuck on "PLAYING".
          state.failed = true;
          state.playing = false;
          state.ready = false;
          emit('error');
          emit('change');
        });

        function resolveSource(key) {
          const table = (typeof TRACK_SOURCES !== 'undefined' && TRACK_SOURCES) || (window.__NITROUS_TRACK_SOURCES) || null;
          if (!table || !key) return null;
          let src = table[key];
          if (typeof src === 'function') {
            try { src = src(); } catch { return null; }
          }
          return (typeof src === 'string' && /^(\/|https?:|\.|assets\/)/.test(src)) ? src : null;
        }

        function load(key) {
          const src = resolveSource(key);
          state.key = key;
          state.failed = false;
          state.ready = false;
          state.currentTime = 0;
          state.duration = 0;
          if (!src) {
            // No file for this track: stop the element so we never play the
            // wrong song, and let the caller fall back to the synth bed.
            try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {}
            emit('change');
            return false;
          }
          try { audio.src = src; audio.load(); } catch { return false; }
          emit('change');
          return true;
        }

        function play() {
          if (state.failed || !audio.src) return Promise.resolve(false);
          const p = audio.play();
          if (p && typeof p.then === 'function') {
            return p.then(() => true).catch(() => {
              // Autoplay policy blocks a programmatic start with no gesture.
              // Report it instead of pretending playback began.
              state.playing = false;
              emit('change');
              return false;
            });
          }
          return Promise.resolve(true);
        }

        function pause() {
          try { audio.pause(); } catch {}
          state.playing = false;
          emit('change');
        }

        function toggle() {
          return state.playing ? (pause(), Promise.resolve(false)) : play();
        }

        function seek(ratio) {
          if (!state.duration) return;
          const t = Math.max(0, Math.min(1, ratio)) * state.duration;
          try { audio.currentTime = t; } catch {}
        }

        function setVolume(v) {
          state.volume = Math.max(0, Math.min(1, v));
          audio.volume = state.volume;
          if (gainNode) { try { gainNode.gain.value = state.volume; } catch {} }
        }

        function stop() {
          try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {}
          state.playing = false;
          state.ready = false;
        }

        function destroy() {
          stop();
          listeners.change.length = 0;
          listeners.error.length = 0;
          listeners.progress.length = 0;
        }

        return {
          el: audio,
          state,
          load,
          play,
          pause,
          toggle,
          seek,
          stop,
          destroy,
          setVolume,
          on(type, fn) { if (listeners[type]) listeners[type].push(fn); return this; }
        };
      }

      // ── STREAMING PROVIDER ────────────────────────────────────────────────
      // The user's instruction is to STREAM from a provider rather than serve
      // bundled files. YouTube is the only provider that can legally and
      // technically be embedded for this catalogue (the album is licensed
      // third-party music; hosting or re-streaming the audio ourselves is not
      // something we can do), and it is what the album ids in p01 already point
      // at.
      //
      // HOW THIS WORKS
      //   * The YouTube IFrame Player API is loaded on first use, not at boot.
      //   * ONE iframe is created for the whole session and reused for every
      //     track. This is the critical detail: tearing down and re-creating an
      //     iframe per song is what silently broke track switching in the old
      //     implementation — the decoder is destroyed mid-buffer and the new
      //     embed needs its own user gesture. Reusing one player and calling
      //     loadVideoById keeps playback continuous.
      //   * Playback state is REPORTED, never assumed. `ready` only becomes true
      //     when the provider says state 1 (playing), so the deck can never show
      //     PLAYING while silent.
      //
      // It exposes exactly the surface the file player does, so p05/p06/p13/p16
      // cannot tell the difference.
      const YT_API_SRC = 'https://www.youtube.com/iframe_api';

      function createYouTubePlayer(opts) {
        const o = opts || {};
        const host = o.host || null;          // element to mount the iframe into
        const state = {
          playing: false, ready: false, failed: false, key: null,
          duration: 0, currentTime: 0, volume: (o.volume == null ? 0.85 : o.volume),
          provider: 'youtube', buffering: false
        };
        const listeners = { change: [], error: [], progress: [] };
        const emit = (type) => {
          const l = listeners[type] || [];
          for (let i = 0; i < l.length; i++) { try { l[i](state); } catch {} }
        };

        let player = null;
        let apiPromise = null;
        let pendingId = null;       // video asked for before the API was ready
        let wantPlaying = false;    // the *user's* intent, not the player's state
        let tick = 0;

        function loadApi() {
          if (apiPromise) return apiPromise;
          apiPromise = new Promise((resolve, reject) => {
            if (typeof window === 'undefined') { reject(new Error('no window')); return; }
            if (window.YT && window.YT.Player) { resolve(window.YT); return; }
            const prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
              try { if (typeof prev === 'function') prev(); } catch {}
              resolve(window.YT);
            };
            let tag = document.querySelector('script[data-nitrous-yt]');
            if (!tag) {
              tag = document.createElement('script');
              tag.src = YT_API_SRC;
              tag.async = true;
              tag.setAttribute('data-nitrous-yt', '1');
              tag.onerror = () => reject(new Error('YouTube IFrame API blocked or offline'));
              document.head.appendChild(tag);
            }
            // If the script is blocked by an extension or the network is down,
            // onYouTubeIframeAPIReady never fires. Do not hang the deck forever.
            setTimeout(() => {
              if (window.YT && window.YT.Player) resolve(window.YT);
              else reject(new Error('YouTube IFrame API did not load'));
            }, 9000);
          });
          return apiPromise;
        }

        function mount(videoId) {
          const YT = window.YT;
          if (!host) { state.failed = true; emit('error'); return null; }
          player = new YT.Player(host, {
            videoId: videoId,
            playerVars: {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              origin: (window.location && window.location.origin) || ''
            },
            events: {
              onReady: () => {
                try {
                  player.setVolume(Math.round(state.volume * 100));
                  if (pendingId) { player.loadVideoById(pendingId); pendingId = null; }
                  if (!wantPlaying) player.pauseVideo();
                } catch {}
                emit('change');
              },
              onStateChange: (e) => {
                const YTS = window.YT.PlayerState;
                state.playing = (e.data === YTS.PLAYING);
                state.buffering = (e.data === YTS.BUFFERING);
                state.ready = (e.data === YTS.PLAYING) || (e.data === YTS.PAUSED);
                if (state.playing) state.failed = false;
                if (e.data === YTS.ENDED && typeof o.onEnded === 'function') o.onEnded(state);
                emit('change');
              },
              onError: () => {
                // 101/150 = embedding disabled by the rights holder, 100 = gone.
                // Either way we must not pretend it worked.
                state.failed = true;
                state.playing = false;
                state.ready = false;
                emit('error');
                emit('change');
              }
            }
          });
          return player;
        }

        function load(videoId) {
          state.key = videoId;
          state.currentTime = 0;
          state.duration = 0;
          state.failed = false;
          state.ready = false;
          if (!videoId) { state.failed = true; emit('change'); return false; }
          if (!player) {
            // First use: pull in the API, then mount one player for the session.
            pendingId = videoId;
            loadApi().then(() => { if (!player && !state.failed) mount(pendingId); })
              .catch(() => { state.failed = true; emit('error'); emit('change'); });
          } else {
            try { player.loadVideoById(videoId); } catch { pendingId = videoId; }
            try { if (!wantPlaying) player.pauseVideo(); } catch {}
          }
          emit('change');
          return true;
        }

        function play() {
          wantPlaying = true;
          if (state.failed) return Promise.resolve(false);
          const start = () => {
            try { player.setVolume(Math.round(state.volume * 100)); player.playVideo(); }
            catch { return false; }
            return true;
          };
          if (player) {
            try { player.playVideo(); } catch {}
            // Resolve optimistically: onStateChange is the source of truth and
            // will flip `state.playing` when the provider actually starts.
            start();
            return Promise.resolve(true);
          }
          // Not mounted yet — mount, then start.
          return loadApi().then(() => {
            if (!player) mount(pendingId);
            start();
            return true;
          }).catch(() => { state.failed = true; emit('error'); return false; });
        }

        function pause() {
          wantPlaying = false;
          try { if (player) player.pauseVideo(); } catch {}
          state.playing = false;
          emit('change');
        }

        function toggle() {
          if (wantPlaying || state.playing) { pause(); return Promise.resolve(false); }
          return play();
        }

        function seek(ratio) {
          try {
            const d = player && player.getDuration ? player.getDuration() : 0;
            if (d > 0) player.seekTo(Math.max(0, Math.min(1, ratio)) * d, true);
          } catch {}
        }

        function setVolume(v) {
          state.volume = Math.max(0, Math.min(1, v));
          try { if (player) player.setVolume(Math.round(state.volume * 100)); } catch {}
        }

        function stop() {
          wantPlaying = false;
          try { if (player) player.stopVideo(); } catch {}
          state.playing = false;
          state.ready = false;
        }

        function destroy() {
          stop();
          tick = 0;
          try { if (player && player.destroy) player.destroy(); } catch {}
          player = null;
          listeners.change.length = 0;
          listeners.error.length = 0;
          listeners.progress.length = 0;
        }

        // Poll position while playing. The IFrame API has no timeupdate event,
        // and the deck's progress bar would otherwise never move.
        const poll = setInterval(() => {
          tick++;
          try {
            if (player && player.getCurrentTime) {
              const t = player.getCurrentTime() || 0;
              const d = player.getDuration ? (player.getDuration() || 0) : 0;
              if (d > 0) state.duration = d;
              if (Math.abs(t - state.currentTime) > 0.15) {
                state.currentTime = t;
                emit('progress');
              }
            }
          } catch {}
        }, 500);
        if (poll && poll.unref) poll.unref();

        return {
          el: null,
          state,
          load, play, pause, toggle, seek, stop, destroy, setVolume,
          get player() { return player; },
          on(type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
            return this;
          },
          _destroyTimer() { clearInterval(poll); }
        };
      }

      /* Choose a provider for a track.
       *
       * A catalogue entry can name its own provider. Anything with a YouTube id
       * streams; a local file is used only when the entry explicitly has no id
       * (nothing in the shipped catalogue is in that state, but the file player
       * stays because it is the offline path and the test harness uses it).
       */
      function providerFor(entry, opts) {
        const e = entry || {};
        if (e.yt) return 'youtube';
        if (e.provider === 'file') return 'file';
        return e.provider === 'youtube' ? 'youtube' : 'file';
      }

      function createTrackPlayer(kind, opts) {
        return kind === 'youtube' ? createYouTubePlayer(opts) : createDeckPlayer(opts);
      }

      if (typeof window !== 'undefined') {
        window.__NITROUS_CREATE_DECK_PLAYER = createDeckPlayer;
        window.__NITROUS_CREATE_YT_PLAYER = createYouTubePlayer;
        window.__NITROUS_PROVIDER_FOR = providerFor;
        window.__NITROUS_CREATE_TRACK_PLAYER = createTrackPlayer;
      }

})();
(function () {
  'use strict';

  /* ── REGISTRY ─────────────────────────────────────────────────────────
   * Models the user uploaded. `fit` is the target height in metres (props are
   * normalised to it, so a model exported at any scale drops in correctly);
   * `yaw` is a fixed correction for models authored facing the wrong way.
   *
   * The uploaded files are enormous (a 6.7 MB sign, a 10 MB service station, an
   * 18 MB city kit) but each is only a handful of meshes. They are loaded
   * lazily, one at a time, only when the bay is first shown. */

  const M = 'assets/models/';
  const A = 'assets/';

  const REGISTRY = {
    // ── hero car ────────────────────────────────────────────────────────
    p919:    { url: M + 'porsche_919_hybrid_evo.glb', fit: 1.05, yaw: 0, car: true },

    // ── garage studio kit ───────────────────────────────────────────────
    // The garage is a working studio, so the set is a DJ booth + desk setup,
    // not another row of chairs.
    laptop:  { url: M + 'props/laptop.glb',   fit: 0.26 },
    monitor: { url: M + 'props/monitor.glb',  fit: 0.42 },
    deck:    { url: M + 'props/djdeck.glb',   fit: 0.12 },
    casque:  { url: M + 'props/headphones.glb', fit: 0.22 },
    jacket:  { url: M + 'props/jacket.glb',   fit: 0.90 },
    drawer:  { url: M + 'props/drawers.glb',  fit: 0.72 },
    desk:    { url: M + 'props/desk.glb',     fit: 0.76 },
    crate:   { url: M + 'props/crate.glb',    fit: 0.44 },

    // ── route furniture (uploaded) ──────────────────────────────────────
    gantry:  { url: M + 'sign-gantry-wide.glb', fit: 7.5, yaw: Math.PI },
    gantryL: { url: M + 'sign-gantry-left.glb',        fit: 7.5, yaw: Math.PI },
    gantryR: { url: M + 'sign-gantry-right.glb',       fit: 7.5, yaw: Math.PI },
    station: { url: M + 'gasstation.glb', fit: 9.0 },
    factory: { url: M + 'factory-towers.glb', fit: 22.0 },
    towers:  { url: M + 'skyscrapers.glb',  fit: 60.0 },
    shed:    { url: M + 'warehouse.glb', fit: 6.0 },
    citykit: { url: M + 'city-buildings.glb', fit: 45.0 },
    pine:    { url: M + 'pine-4m.glb', fit: 4.0 }
  };

  const state = {
    THREE: null,
    kit: null,
    cache: Object.create(null),
    pending: Object.create(null),
    garageLoaded: false,
    routeLoaded: false
  };

  function ok() {
    return !!(state.THREE && state.kit && state.kit.GLTFLoader);
  }

  /* Draco-aware. p23 loads the uploaded city/route assets (gas station,
   * skyscrapers, sign gantries) and several of them are Draco-compressed, so a
   * bare GLTFLoader throws "No DRACOLoader instance provided" and the model
   * never appears — that was the round-7 "the new things don't load at all".
   *
   * makeGltfLoader lives in p01, and p01 publishes it on the window because
   * p23 runs outside that IIFE. There is deliberately NO bare-loader fallback:
   * silently loading without Draco is exactly the bug. If the factory is
   * missing we still attach a decoder by hand.
   */
  function loader() {
    const kit = state.kit;
    if (typeof window.__NITROUS_MAKE_LOADER === 'function') {
      return window.__NITROUS_MAKE_LOADER(kit);
    }
    const l = new kit.GLTFLoader();
    if (kit.DRACOLoader) {
      const draco = new kit.DRACOLoader();
      draco.setDecoderPath(new URL('assets/models/draco/', document.baseURI || location.href).href);
      l.setDRACOLoader(draco);
    } else {
      console.warn('[nitrous] no DRACOLoader available; compressed assets will fail');
    }
    return l;
  }

  /* Procedural fallback published by p24. Returns null when the item has no
   * hand-built equivalent, which is the signal to simply skip it. */
  function procStudio(id) {
    const P = window.__NITROUS_STUDIO_PROC;
    return P && P.has && P.has(id) ? P.build(id) : null;
  }

  /* Load-or-reuse. Always hands back a fresh clone so two placements of the
   * same sign do not share a transform.
   * `quiet` suppresses the "unavailable" log for known-optional props. */
  function get(id, cb, quiet) {
    const e = REGISTRY[id];
    if (!e || !ok()) { cb(null); return; }
    if (state.cache[id]) { cb(state.cache[id].clone(true)); return; }
    if (state.pending[id]) { state.pending[id].push(cb); return; }
    state.pending[id] = [cb];

    const finish = (root) => {
      const q = state.pending[id] || [];
      delete state.pending[id];
      q.forEach((fn) => fn(root ? root.clone(true) : null));
    };

    loader().load(
      e.url,
      (gltf) => {
        const THREE = state.THREE;
        const root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!root) { finish(null); return; }
        // Normalise: scale to `fit` height, sit on y = 0, centre on X/Z.
        root.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        if (e.fit && size.y > 0.0001) {
          root.scale.multiplyScalar(e.fit / size.y);
          root.updateMatrixWorld(true);
          box = new THREE.Box3().setFromObject(root);
        }
        root.position.x -= (box.min.x + box.max.x) / 2;
        root.position.z -= (box.min.z + box.max.z) / 2;
        root.position.y -= box.min.y;
        if (e.yaw) root.rotation.y += e.yaw;

        root.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.frustumCulled !== undefined) o.frustumCulled = true;
          // The uploads ship with atlas/vertex materials; make sure they at
          // least respond to the scene lighting correctly.
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map && THREE.SRGBColorSpace && m.map.colorSpace !== undefined) {
              m.map.colorSpace = THREE.SRGBColorSpace;
            }
            if (m.map && m.map.anisotropy !== undefined) {
              m.map.anisotropy = window.__NITROUS_MAX_ANISO || 8;
            }
            m.needsUpdate = true;
          });
        });

        state.cache[id] = root;
        finish(root);
      },
      undefined,
      (err) => {
        if (!quiet) console.info('[nitrous] asset "' + id + '" unavailable:', e.url, err && err.message);
        finish(null);
      }
    );
  }

  /* ── GARAGE STUDIO KIT ────────────────────────────────────────────────
   * Appended to p10's plan so the existing loader places them. Coordinates are
   * metres in the bay; the turntable disc is r 3.65 at the origin. */
  /* Heights are the objects' *real* size in metres, not a normalisation
   * factor: the procedural builders in p24/p25 are already modelled to scale,
   * and a matching GLB should be authored at scale too. `base` lifts a piece
   * that sits on something else (deck on the booth plinth, laptop on the
   * desk, jacket on its wall hook). */
  const STUDIO_PLAN = [
    // ── DJ booth, right of the turntable, angled in toward the car ──────
    ['djtable',  6.05, -3.55, 0.74,  0.92],            // desk doubles as the plinth
    ['djdeck',   6.05, -3.55, 0.11,  0.92, 0.74],
    ['monitor',  6.05, -4.38, 0.42,  0.92, 0.74],
    ['casque',   5.36, -3.18, 0.23,  1.70, 0.74],      // slung over the plinth edge
    // ── engineering desk, left of the turntable ─────────────────────────
    ['desk',    -6.15, -3.10, 0.74, -1.24],
    ['laptop',  -6.05, -3.05, 0.21, -1.24, 0.74],
    // ── kit storage, behind the booth ──────────────────────────────────
    ['drawer',   8.15,  0.55, 1.00, -1.45],
    ['crate',    8.15, -0.55, 0.60,  0.30],
    // ── the jacket, hung above the workbench on the left wall ──────────
    ['jacket', -15.34,  2.80, 0.74,  Math.PI / 2, 1.86]
  ];

  /* ── ROUTE FURNITURE ──────────────────────────────────────────────────
   * Only the pieces that read at speed: sign gantries over the road, a
   * service station and a factory off the shoulder, and one skyline set per
   * city instead of a repeated box. */
  const ROUTE_PLAN = [
    // gantries: one per stage borough, spanning the carriageway
    { id: 'gantry', stage: 0, at: 620 },
    { id: 'gantry', stage: 1, at: 520 },
    { id: 'gantry', stage: 2, at: 640 },
    { id: 'gantry', stage: 3, at: 560 },
    // off-shoulder set dressing
    { id: 'station', stage: 0, at: 380, lat: -26, yaw: 0.35 },
    { id: 'factory', stage: 0, at: 980, lat: 34, yaw: -0.6 },
    { id: 'factory', stage: 1, at: 700, lat: -38, yaw: 0.9 },
    { id: 'shed',    stage: 1, at: 300, lat: 22, yaw: -0.4 },
    { id: 'towers',  stage: 2, at: 880, lat: -52, yaw: 0.2 },
    { id: 'towers',  stage: 2, at: 160, lat: 46, yaw: -0.3 },
    { id: 'station', stage: 3, at: 760, lat: 24, yaw: -0.5 },
    { id: 'citykit', stage: 3, at: 1100, lat: -70, yaw: 0.15 }
  ];

  /* ── MOUNT ────────────────────────────────────────────────────────────── */
  function whenReady(cb, tries) {
    if (ok()) { cb(); return; }
    if ((tries || 0) > 160) return;      // ~8 s then give up quietly
    setTimeout(() => whenReady(cb, (tries || 0) + 1), 50);
  }

  function planEntries() {
    const plan = window.__NITROUS_GARAGE_PLAN;
    const map = {
      desk: 'desk', laptop: 'laptop', monitor: 'monitor', djdeck: 'deck',
      casque: 'casque', drawer: 'drawer', crate: 'crate', jacket: 'jacket'
    };
    const extra = [];
    STUDIO_PLAN.forEach((row) => {
      const [alias, x, z, h, yaw, base] = row;
      // 'djtable' is the desk reused as the booth plinth.
      const real = alias === 'djtable' ? 'desk' : map[alias];
      if (!real) return;
      extra.push(['studio_' + alias, real, x, z, h, yaw, base || 0]);
    });
    return { map, extra, plan };
  }

  function placeInto(group, obj, x, z, h, yaw, base) {
    const THREE = state.THREE;
    if (!obj) return null;
    // Re-normalise to the requested height so a shared model can appear at two
    // different sizes (desk as desk vs desk as booth).
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    if (h && size.y > 0.0001) obj.scale.multiplyScalar(h / size.y);
    obj.updateMatrixWorld(true);
    // b2 kept for the height measurement above; positions come from b3.
    // Bounds are axis-aligned *before* the yaw is applied, so applying the
    // yaw last would swing a desk several centimetres out of place. Rotate
    // first, then re-measure, then centre.
    obj.rotation.y = yaw || 0;
    obj.updateMatrixWorld(true);
    const b3 = new THREE.Box3().setFromObject(obj);
    obj.position.x += x - (b3.min.x + b3.max.x) / 2;
    obj.position.z += z - (b3.min.z + b3.max.z) / 2;
    obj.position.y += -b3.min.y + (base || 0);
    group.add(obj);
    return obj;
  }

  /* Returns true only when the kit was actually parented. The garage group is
   * created by p11 during mount(), which happens after three.js resolves, so a
   * single attempt at DOMContentLoaded can easily arrive too early: the boot
   * loop has to be allowed to retry rather than mark itself done. */
  function mountGarage() {
    if (state.garageLoaded) return true;
    const g = window.__nitrousGarage;
    if (!g || !ok()) return false;
    state.garageLoaded = true;

    const host = new state.THREE.Group();
    host.name = 'nitrous-studio-kit';
    g.add(host);

    const { extra } = planEntries();
    // One model may be referenced by several rows (desk twice), so group the
    // placements by underlying asset to reuse each loaded clone.
    const byAsset = new Map();
    extra.forEach((row) => {
      const [key, asset, x, z, h, yaw, base] = row;
      if (!byAsset.has(asset)) byAsset.set(asset, []);
      byAsset.get(asset).push([key, x, z, h, yaw, base]);
    });

    byAsset.forEach((rows, asset) => {
      // Reuse the shared load-or-clone cache, but when the GLB is not in the
      // repo fall back to the procedural builder from p24, which models the
      // same object out of real geometry. Uploading a GLB later wins silently.
      get(asset, (obj) => {
        const root = obj || procStudio(asset);
        if (!root) return;
        rows.forEach(([key, x, z, h, yaw, base]) => {
          placeInto(host, root.clone(true), x, z, h, yaw, base);
        });
        // Jacket gets hung on the wall rather than standing on the floor.
        if (asset === 'jacket') window.__nitrousStudioJacket = host;
      }, true);
    });

    // Keep them out of the way when the race starts.
    window.__nitrousStudioHost = host;
    return true;
  }

  function mountRoute() {
    if (state.routeLoaded) return true;
    const race = window.__nitrousRace;
    if (!race || !ok()) return false;
    const THREE = state.THREE;
    state.routeLoaded = true;

    const host = new THREE.Group();
    host.name = 'nitrous-route-furniture';
    race.add(host);

    const stageLen = (window.__NITROUS_STAGE_LEN || 1800);

    ROUTE_PLAN.forEach((row) => {
      const z = -(row.stage * stageLen + row.at);   // world runs toward -Z
      get(row.id, (obj) => {
        if (!obj) return;
        const lat = row.lat || 0;
        obj.position.x = lat;
        obj.position.z = z;
        obj.rotation.y = row.yaw || 0;
        host.add(obj);
      });
    });

    window.__nitrousRouteHost = host;
    return true;
  }

  function boot() {
    /* three.js is loaded as an ES module and handed to mount() as ctx.threeKit;
     * the bundle re-publishes it on the window for exactly this kind of late
     * addition. Poll until *both* the kit and the scene groups exist, then stop.
     * A garage group that appears on tick 3 but not tick 1 used to mean the
     * studio kit never mounted at all. */
    const grab = (n) => {
      const kit = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
      if (kit && kit.THREE && kit.GLTFLoader) {
        state.THREE = kit.THREE;
        state.kit = kit;
        mountGarage();
        mountRoute();
      }
      // ~12 s at 50 ms, then give up quietly; assets that are missing stay missing.
      if (n > 240) return;
      if (state.garageLoaded && state.routeLoaded) return;
      setTimeout(() => grab(n + 1), 50);
    };
    grab(0);
  }

  window.__NITROUS_NEW_ASSETS = REGISTRY;
  window.__NITROUS_MOUNT_STUDIO = mountGarage;
  window.__NITROUS_MOUNT_ROUTE = mountRoute;
  if (window.__NITROUS_STAGE_LEN === undefined) window.__NITROUS_STAGE_LEN = 1800;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  /* ── canvas helpers ───────────────────────────────────────────────────
   * Every texture is drawn at boot from a 2D canvas: no extra downloads, and
   * they can be regenerated at any resolution. */
  function canvas(THREE, w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return { cv, ctx: cv.getContext('2d') };
  }

  function tex(THREE, w, h, draw, srgb) {
    const c = canvas(THREE, w, h);
    draw(c.ctx, w, h);
    const t = new THREE.CanvasTexture(c.cv);
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Waveform + fader graphic for the deck's little OLED. */
  function deckScreenTex(THREE) {
    return tex(THREE, 256, 128, (g, w, h) => {
      g.fillStyle = '#06090c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,200,230,0.28)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x < w; x++) {
        const y = h * 0.5 + Math.sin(x * 0.11) * 22 * Math.sin(x * 0.031) + Math.sin(x * 0.53) * 5;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#cfefff'; g.font = '700 20px ui-monospace, monospace';
      g.fillText('124.0', 12, 26);
      g.fillStyle = '#6f8b96'; g.font = '600 12px ui-monospace, monospace';
      g.fillText('BPM  PHASE 2/4', 12, 44);
      g.fillStyle = '#ff4d5e'; g.fillRect(w - 34, 14, 8, 8);
      g.fillStyle = '#4ce08a'; g.fillRect(w - 20, 14, 8, 8);
    }, true);
  }

  /* Laptop lid: a telemetry terminal, because that is what is actually on a
     race engineer's screen. */
  function laptopScreenTex(THREE) {
    return tex(THREE, 512, 320, (g, w, h) => {
      g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#121a22'; g.fillRect(0, 0, w, 26);
      g.fillStyle = '#5f7b8c'; g.font = '600 13px ui-monospace, monospace';
      g.fillText('919 — stint 04  /  lap 12', 12, 18);
      const rows = [
        ['SPEED', '287 km/h'], ['THROTTLE', '100 %'], ['BRAKE', '0 %'],
        ['ERS', '68 %'], ['FUEL', '14.2 kg'], ['TYRE FL', '94 C']
      ];
      rows.forEach(([k, v], i) => {
        const y = 62 + i * 38;
        g.fillStyle = '#31414d'; g.font = '600 13px ui-monospace, monospace';
        g.fillText(k, 16, y);
        g.fillStyle = i === 1 ? '#4ce08a' : '#9fe4ff';
        g.font = '700 20px ui-monospace, monospace';
        g.fillText(v, 16, y + 20);
      });
      // a small trace panel on the right
      g.fillStyle = '#0e161d'; g.fillRect(240, 40, 256, 150);
      g.strokeStyle = '#2f4a58'; g.strokeRect(240.5, 40.5, 256, 150);
      g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x < 250; x++) {
        const y = 115 + Math.sin(x * 0.07) * 26 * Math.sin(x * 0.02) - (x > 170 ? (x - 170) * 0.5 : 0);
        x ? g.lineTo(244 + x, y) : g.moveTo(244, y);
      }
      g.stroke();
      g.fillStyle = '#22323d';
      for (let i = 0; i < 6; i++) g.fillRect(240, 206 + i * 10, 40 + ((i * 37) % 160), 5);
    }, true);
  }

  /* Reference monitor: the garage CCTV / build sheet. */
  function monitorScreenTex(THREE) {
    return tex(THREE, 512, 288, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1a222c'); bg.addColorStop(1, '#0a0e12');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8fa6b4'; g.font = '600 12px ui-monospace, monospace';
      g.fillText('BAY 01  ·  CAM 3  ·  NIGHT', 14, 22);
      // floor plan lines
      g.strokeStyle = 'rgba(120,190,220,0.32)'; g.lineWidth = 1.5;
      g.strokeRect(60, 60, 180, 150);
      g.strokeRect(300, 60, 150, 150);
      g.fillStyle = 'rgba(127,227,255,0.10)';
      g.fillRect(60, 60, 180, 150);
      // the car seen from above: a rounded white blob with a wing
      g.fillStyle = '#eef2f5';
      g.beginPath();
      g.ellipse(150, 140, 26, 62, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(126, 196, 48, 10);
      g.fillStyle = '#c3172a';
      g.fillRect(300, 90, 150, 14);
      g.fillStyle = '#9fb3bf'; g.font = '600 11px ui-monospace, monospace';
      g.fillText('SHUTTER  CLOSED', 300, 128);
      g.fillText('DOOR 02  UNLOCKED', 300, 148);
      g.fillStyle = '#ff4d5e'; g.beginPath(); g.arc(478, 20, 5, 0, Math.PI * 2); g.fill();
    }, true);
  }

  /* Keyboard legend — far cheaper and sharper than 60 keycap meshes. */
  function keysTex(THREE) {
    return tex(THREE, 512, 320, (g, w, h) => {
      g.fillStyle = '#23262b'; g.fillRect(0, 0, w, h);
      const cols = 14, rows = 5;
      const cw = w / (cols + 1.2), ch = h / (rows + 3.4);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 8 + c * cw, y = 8 + r * ch;
          g.fillStyle = '#33373d'; g.fillRect(x, y, cw - 5, ch - 5);
          g.fillStyle = '#3f444b'; g.fillRect(x, y, cw - 5, (ch - 5) * 0.4);
        }
      }
      g.fillStyle = '#2b2f34'; g.fillRect(8, 8 + rows * ch + 4, cw * 5, ch - 5);
      g.fillStyle = '#2f333a'; g.fillRect(8 + cw * 5.4, 8 + rows * ch + 4, cw * 4, ch - 5);
    }, true);
  }

  function brushedTex(THREE, base) {
    return tex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = base || '#3a3d42'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const y = Math.random() * h;
        g.strokeStyle = 'rgba(255,255,255,' + (0.015 + Math.random() * 0.05) + ')';
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 1.4); g.stroke();
      }
    });
  }

  /* ── material set, cached so the four builders share instances ──────── */
  let MATS = null;
  function mats(THREE) {
    if (MATS) return MATS;
    const brushed = brushedTex(THREE);
    MATS = {
      deckBody: new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.44, metalness: 0.55, map: brushed }),
      deckTop: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.36, metalness: 0.4 }),
      alu: new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.28, metalness: 0.92 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.62, metalness: 0.3 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.95, metalness: 0.02 }),
      key: new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.25 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xe8e9ea, roughness: 0.42, metalness: 0.12 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.16, metalness: 1.0 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xc3172a, roughness: 0.4, metalness: 0.2 }),
      deckScreen: new THREE.MeshStandardMaterial({ map: deckScreenTex(THREE), emissiveMap: deckScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.35 }),
      laptopScreen: new THREE.MeshStandardMaterial({ map: laptopScreenTex(THREE), emissiveMap: laptopScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 }),
      monitorScreen: new THREE.MeshStandardMaterial({ map: monitorScreenTex(THREE), emissiveMap: monitorScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.3 }),
      keys: new THREE.MeshStandardMaterial({ map: keysTex(THREE), roughness: 0.6, metalness: 0.2 })
    };
    // one shared waveform texture is enough; free the duplicate draw
    MATS.deckScreen.emissiveMap = MATS.deckScreen.map;
    MATS.laptopScreen.emissiveMap = MATS.laptopScreen.map;
    MATS.monitorScreen.emissiveMap = MATS.monitorScreen.map;
    return MATS;
  }

  function mesh(THREE, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    if (x !== undefined) m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* NB: `group.add(mesh(...)).rotation.x = ...` rotates the GROUP and tips the
     whole object over. Rotate the mesh itself, then add it. */
  function addRot(parent, m, rx, ry, rz) {
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    parent.add(m);
    return m;
  }

  /* ── DJ DECK ──────────────────────────────────────────────────────────
   * Two lathed platters, a centre mixer, channel faders and a lit display.
   * The platter is a stack of thin cylinders so it catches the key light the
   * way a real aluminium platter does. */
  function buildDeck(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-djdeck';

    const W = 1.16, D = 0.42, H = 0.062;
    const body = mesh(THREE, new THREE.BoxGeometry(W, H, D), M.deckBody, 0, H / 2, 0);
    g.add(body);
    // bevelled top plate
    g.add(mesh(THREE, new THREE.BoxGeometry(W - 0.03, 0.008, D - 0.03), M.deckTop, 0, H + 0.002, 0));

    // platters at both ends
    [-0.4, 0.4].forEach((px) => {
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.155, 0.155, 0.012, 48), M.alu, px, H + 0.01, 0));
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.148, 0.148, 0.004, 48), M.dark, px, H + 0.017, 0));
      // groove rings
      [0.055, 0.085, 0.115].forEach((r) => {
        addRot(g, mesh(THREE, new THREE.TorusGeometry(r, 0.0018, 6, 40), M.chrome, px, H + 0.019, 0)).rotation.x = Math.PI / 2;
      });
      // centre spindle + jog wheel hub
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.032, 0.032, 0.02, 24), M.chrome, px, H + 0.026, 0));
      addRot(g, mesh(THREE, new THREE.TorusGeometry(0.036, 0.004, 8, 28), M.accent, px, H + 0.03, 0)).rotation.x = Math.PI / 2;
      // start/stop, cue, loop pads along the front edge
      [-0.055, 0, 0.055].forEach((dx, i) => {
        g.add(mesh(THREE, new THREE.BoxGeometry(0.042, 0.006, 0.026), i === 0 ? M.accent : M.key, px + dx, H + 0.011, D / 2 - 0.045));
      });
    });

    // centre mixer: display, trim pots, two channel faders, crossfader
    addRot(g, mesh(THREE, new THREE.PlaneGeometry(0.2, 0.1), M.deckScreen, 0, H + 0.012, -0.055), -Math.PI / 2);
    g.add(mesh(THREE, new THREE.BoxGeometry(0.22, 0.012, 0.108), M.dark, 0, H + 0.006, -0.055));
    [-0.07, 0.07].forEach((px) => {
      // channel fader slot + cap
      g.add(mesh(THREE, new THREE.BoxGeometry(0.012, 0.004, 0.1), M.dark, px, H + 0.011, 0.02));
      g.add(mesh(THREE, new THREE.BoxGeometry(0.026, 0.014, 0.016), M.paint, px, H + 0.016, 0.02));
      // trim knob + EQ knobs
      [0.075, 0.12, 0.165].forEach((pz) => {
        g.add(mesh(THREE, new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16), M.key, px, H + 0.016, pz - 0.06));
      });
    });
    g.add(mesh(THREE, new THREE.BoxGeometry(0.09, 0.004, 0.02), M.dark, 0, H + 0.011, 0.075));
    g.add(mesh(THREE, new THREE.BoxGeometry(0.03, 0.012, 0.014), M.paint, 0, H + 0.015, 0.075));

    // rear connector panel + XLR sockets
    g.add(mesh(THREE, new THREE.BoxGeometry(W - 0.06, 0.03, 0.012), M.dark, 0, 0.032, -D / 2 - 0.004));
    [-0.3, -0.1, 0.1, 0.3].forEach((px) => {
      addRot(g, mesh(THREE, new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12), M.chrome, px, 0.032, -D / 2 - 0.01)).rotation.x = Math.PI / 2;
    });

    // four rubber feet so it does not look sunk into the desk
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.015, 0.015, 0.008, 12), M.rubber,
        sx * (W / 2 - 0.06), -0.004, sz * (D / 2 - 0.05)));
    });

    return g;
  }

  /* ── LAPTOP ───────────────────────────────────────────────────────────
   * Lid open at ~105°, keyboard as a texture, screen as an emissive plane. */
  function buildLaptop(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-laptop';

    const W = 0.32, D = 0.225, T = 0.014;
    const base = new THREE.Group();
    base.add(mesh(THREE, new THREE.BoxGeometry(W, T, D), M.alu, 0, T / 2, 0));
    // keyboard well + legend
    addRot(base, mesh(THREE, new THREE.PlaneGeometry(W - 0.03, D - 0.085), M.keys, 0, T + 0.001, -0.014), -Math.PI / 2);
    // trackpad
    addRot(base, mesh(THREE, new THREE.PlaneGeometry(0.09, 0.055), M.paint, 0, T + 0.0015, D / 2 - 0.045), -Math.PI / 2);
    // hinge barrel
    addRot(base, mesh(THREE, new THREE.CylinderGeometry(0.007, 0.007, W - 0.05, 16), M.dark, 0, T - 0.002, -D / 2 + 0.006)).rotation.z = Math.PI / 2;
    g.add(base);

    // lid, hinged along the back edge
    // A lid opening *backwards* rotates the far edge up, i.e. positive X.
    // (-1.94 swung it down through the desk, which is why the laptop measured
    // 8 cm tall with a y-min of -6.6 cm.)
    const lid = new THREE.Group();
    lid.position.set(0, T, -D / 2 + 0.004);
    // Reclined ~20° past vertical, which is how people actually leave a laptop.
    // (Measured from the hinge: local +Y after the rotation is mostly +Y in world.)
    lid.rotation.x = 2.79;
    const lidH = 0.21;
    lid.add(mesh(THREE, new THREE.BoxGeometry(W, lidH, 0.008), M.alu, 0, -lidH / 2, 0));
    // the display faces back toward the keyboard; grow it down from the hinge
    addRot(lid, mesh(THREE, new THREE.PlaneGeometry(W - 0.022, lidH - 0.022), M.laptopScreen, 0, -lidH / 2, -0.0052), 0, Math.PI);
    // camera dot
    addRot(lid, mesh(THREE, new THREE.CircleGeometry(0.0018, 10), M.rubber, 0, -0.007, -0.0055), 0, Math.PI);
    g.add(lid);

    // charging cable looping off the left side
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-W / 2, T * 0.7, -0.02),
      new THREE.Vector3(-W / 2 - 0.035, T * 0.4, -0.05),
      new THREE.Vector3(-W / 2 - 0.07, 0.008, 0.01),
      new THREE.Vector3(-W / 2 - 0.09, 0.006, 0.07)
    ]);
    g.add(mesh(THREE, new THREE.TubeGeometry(cable, 24, 0.0035, 6), M.rubber));

    return g;
  }

  /* ── REFERENCE MONITOR ────────────────────────────────────────────────
   * Panel, bezel, VESA column, weighted base — the standard studio stand. */
  function buildMonitor(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-monitor';

    const W = 0.50, H = 0.30;
    const panel = mesh(THREE, new THREE.BoxGeometry(W, H, 0.022), M.dark, 0, H / 2 + 0.12, 0);
    g.add(panel);
    g.add(mesh(THREE, new THREE.PlaneGeometry(W - 0.022, H - 0.026), M.monitorScreen, 0, H / 2 + 0.12, 0.0122));
    // thin silver edge
    g.add(mesh(THREE, new THREE.BoxGeometry(W + 0.004, 0.004, 0.026), M.alu, 0, 0.12 + H + 0.001, 0));

    // VESA column + tilt knuckle
    g.add(mesh(THREE, new THREE.BoxGeometry(0.05, 0.1, 0.03), M.alu, 0, 0.075, -0.01));
    addRot(g, mesh(THREE, new THREE.CylinderGeometry(0.016, 0.016, 0.05, 18), M.chrome, 0, 0.105, -0.012)).rotation.z = Math.PI / 2;

    // neck
    g.add(mesh(THREE, new THREE.BoxGeometry(0.045, 0.115, 0.04), M.alu, 0, 0.062, -0.012));
    // weighted base: a shallow disc plus a cast foot
    g.add(mesh(THREE, new THREE.CylinderGeometry(0.105, 0.115, 0.012, 40), M.alu, 0, 0.006, 0));
    addRot(g, mesh(THREE, new THREE.TorusGeometry(0.095, 0.004, 8, 40), M.dark, 0, 0.013, 0)).rotation.x = Math.PI / 2;
    // cable down the back
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.14, -0.03),
      new THREE.Vector3(0.02, 0.09, -0.055),
      new THREE.Vector3(0.03, 0.02, -0.08),
      new THREE.Vector3(0.12, 0.006, -0.1)
    ]);
    g.add(mesh(THREE, new THREE.TubeGeometry(cable, 20, 0.004, 6), M.rubber));

    return g;
  }

  /* ── HEADPHONES ("le casque") ─────────────────────────────────────────
   * Slung over the deck's headphone hook: spring-steel band, two cups with
   * foam cushions, and a coiled lead. */
  function buildCasque(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-casque';
    // Cups have a 4.3 cm radius but their centres sit 1.2 cm up, so build into
    // a child and lift it until the cups just touch the surface.
    const body = new THREE.Group();
    body.position.y = 0.031;
    g.add(body);

    // headband: half torus, squashed to an arc
    const band = mesh(THREE, new THREE.TorusGeometry(0.092, 0.011, 10, 40, Math.PI * 1.06), M.dark, 0, 0.075, 0);
    band.rotation.z = -0.03;
    body.add(band);
    // padded strip on the inside of the band
    const pad = mesh(THREE, new THREE.TorusGeometry(0.079, 0.0075, 8, 32, Math.PI * 0.62), M.rubber, 0, 0.075, 0);
    pad.rotation.z = Math.PI * 0.19;
    body.add(pad);

    // yokes + cups
    [-1, 1].forEach((s) => {
      const yoke = mesh(THREE, new THREE.BoxGeometry(0.012, 0.05, 0.012), M.alu, s * 0.084, 0.045, 0);
      body.add(yoke);
      const cup = mesh(THREE, new THREE.CylinderGeometry(0.051, 0.051, 0.034, 28), s > 0 ? M.paint : M.dark,
        s * 0.088, 0.012, 0);
      cup.rotation.z = Math.PI / 2;
      body.add(cup);
      // foam ring, so the cup has an edge rather than a flat disc
      const ring = mesh(THREE, new THREE.TorusGeometry(0.043, 0.010, 10, 26), M.rubber, s * 0.1, 0.012, 0);
      ring.rotation.y = Math.PI / 2;
      body.add(ring);
      // the red accent ring the campaign uses everywhere
      const acc = mesh(THREE, new THREE.TorusGeometry(0.051, 0.0024, 8, 30), M.accent, s * 0.118, 0.012, 0);
      acc.rotation.y = Math.PI / 2;
      body.add(acc);
    });

    // coiled lead
    const pts = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 0.9;
      pts.push(new THREE.Vector3(0.118 + Math.cos(a) * 0.011, 0.044 - i * 0.0016, Math.sin(a) * 0.011));
    }
    body.add(mesh(THREE, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0026, 6), M.rubber));

    return g;
  }

  // `deck` is the asset id the garage plan and the GLB registry use, `djdeck`
  // is the spelling the plan's alias column uses. Both must resolve, or the
  // booth silently disappears (p23 asks for 'deck').
  const BUILDERS = {
    deck: buildDeck, djdeck: buildDeck,
    laptop: buildLaptop, monitor: buildMonitor, casque: buildCasque
  };

  window.__NITROUS_STUDIO_PROC = {
    has(id) { return Object.prototype.hasOwnProperty.call(BUILDERS, id); },
    ids() { return Object.keys(BUILDERS); },
    /** @returns {object|null} fresh Object3D, metres, origin at floor centre */
    build(id) {
      const THREE = THREEKIT();
      if (!THREE || !BUILDERS[id]) return null;
      try { return BUILDERS[id](THREE); } catch (err) {
        console.info('[nitrous] procedural studio item "' + id + '" failed:', err && err.message);
        return null;
      }
    }
  };
})();
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, g: c.getContext('2d') };
  }

  function tex(THREE, w, h, draw, srgb) {
    const { c, g } = cv(w, h);
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Parts-drawer labels: four rows of typed dymo labels on steel fronts. */
  function drawerTex(THREE) {
    return tex(THREE, 256, 512, (g, w, h) => {
      g.fillStyle = '#4a4f57'; g.fillRect(0, 0, w, h);
      const rows = ['SUSPENSION', 'AERO / SPLITTER', 'ERS / HARNESS', 'WHEEL NUTS', 'GASKETS', 'BOLTS M6-M12'];
      const rh = h / rows.length;
      rows.forEach((label, i) => {
        const y = i * rh;
        g.fillStyle = i % 2 ? '#53585f' : '#4d525a';
        g.fillRect(4, y + 4, w - 8, rh - 8);
        g.strokeStyle = '#33373d'; g.lineWidth = 3;
        g.strokeRect(4, y + 4, w - 8, rh - 8);
        // handle cut-out
        g.fillStyle = '#2a2e33';
        g.fillRect(w * 0.34, y + rh * 0.22, w * 0.32, rh * 0.16);
        // label
        g.fillStyle = '#e9e6d8';
        g.fillRect(14, y + rh * 0.58, w * 0.46, rh * 0.22);
        g.fillStyle = '#1b1d20';
        g.font = '700 15px ui-monospace, monospace';
        g.fillText(label, 18, y + rh * 0.75);
      });
    }, true);
  }

  /* Jacket: quilted fabric bump + the campaign's red chest stripe. */
  function jacketTex(THREE) {
    return tex(THREE, 256, 512, (g, w, h) => {
      g.fillStyle = '#1d2129'; g.fillRect(0, 0, w, h);
      // quilting
      for (let y = 0; y < h; y += 34) {
        g.strokeStyle = 'rgba(255,255,255,0.055)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 12); g.stroke();
      }
      for (let x = 0; x < w; x += 46) {
        g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, h); g.stroke();
      }
      // red stripe across the chest, like the 919 livery
      g.fillStyle = '#c3172a';
      g.fillRect(0, h * 0.3, w, h * 0.055);
      g.fillStyle = '#e8e9ea';
      g.fillRect(0, h * 0.365, w, h * 0.012);
      // zip
      g.strokeStyle = '#8c9298'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      g.strokeStyle = 'rgba(12,14,18,0.55)'; g.lineWidth = 2;
      for (let y = 4; y < h; y += 9) { g.beginPath(); g.moveTo(w / 2 - 6, y); g.lineTo(w / 2 + 6, y + 3); g.stroke(); }
    }, true);
  }

  function mats(THREE) {
    if (mats._m) return mats._m;
    mats._m = {
      steel: new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.42, metalness: 0.86 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.5, metalness: 0.8 }),
      top: new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.55, metalness: 0.35 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x8d6c46, roughness: 0.85, metalness: 0.03 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x131417, roughness: 0.96 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xd9dadb, roughness: 0.45, metalness: 0.2 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xc3172a, roughness: 0.42, metalness: 0.15 }),
      drawers: new THREE.MeshStandardMaterial({ map: drawerTex(THREE), roughness: 0.52, metalness: 0.55 }),
      jacket: new THREE.MeshStandardMaterial({ map: jacketTex(THREE), roughness: 0.86, metalness: 0.05 })
    };
    return mats._m;
  }

  function box(THREE, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /* Anything that is not a box still has to cast its shadow. */
  function shadowed(m) {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* ── DESK ─────────────────────────────────────────────────────────────
   * 1.6 × 0.78 × 0.7 engineering desk: 40 mm top on a square-tube frame,
   * with a cable tray and a lower shelf. */
  function buildDesk(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-desk';
    const W = 1.6, H = 0.74, D = 0.7, T = 0.04;

    g.add(box(THREE, W, T, D, M.top, 0, H - T / 2, 0));
    // front edge trim
    g.add(box(THREE, W, 0.012, 0.02, M.steel, 0, H - T / 2, D / 2));
    // square-tube legs
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      g.add(box(THREE, 0.04, H - T, 0.04, M.steel,
        sx * (W / 2 - 0.06), (H - T) / 2, sz * (D / 2 - 0.06)));
      // adjustable foot
      g.add(box(THREE, 0.05, 0.012, 0.05, M.rubber, sx * (W / 2 - 0.06), 0.006, sz * (D / 2 - 0.06)));
    });
    // side rails + lower shelf
    [-1, 1].forEach((sx) => {
      g.add(box(THREE, 0.028, 0.05, D - 0.12, M.steel, sx * (W / 2 - 0.06), 0.16, 0));
    });
    g.add(box(THREE, W - 0.1, 0.02, D - 0.14, M.top, 0, 0.185, 0));
    // cable tray under the top
    g.add(box(THREE, W - 0.3, 0.06, 0.12, M.darkSteel, 0, H - T - 0.05, -D / 4));
    // a power strip with its little LEDs
    g.add(box(THREE, 0.3, 0.032, 0.06, M.paint, -W / 4, H - T - 0.016, -D / 4));
    [-0.1, 0, 0.1].forEach((dx) => {
      const led = box(THREE, 0.008, 0.008, 0.004, M.accent, -W / 4 + dx, H - T + 0.002, -D / 4 + 0.02);
      g.add(led);
    });
    return g;
  }

  /* ── DRAWERS ──────────────────────────────────────────────────────────
   * Tool-chest style parts cabinet: six labelled drawers, castors, and a
   * folded worktop. */
  function buildDrawer(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-drawer';
    const W = 0.72, H = 0.92, D = 0.52;

    g.add(box(THREE, W, H, D, M.steel, 0, H / 2 + 0.06, 0));
    // top: a rubber mat so things do not slide
    g.add(box(THREE, W - 0.02, 0.02, D - 0.02, M.rubber, 0, H + 0.07, 0));
    // drawer fronts, mapped with their labels
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, H - 0.08), M.drawers);
    front.position.set(0, H / 2 + 0.06, D / 2 + 0.0015);
    front.receiveShadow = true;
    g.add(front);
    // castors
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.026, 14), M.rubber);
      c.position.set(sx * (W / 2 - 0.1), 0.032, sz * (D / 2 - 0.08));
      c.rotation.z = Math.PI / 2;
      c.castShadow = true;
      g.add(c);
    });
    // side handle so it reads as movable
    g.add(box(THREE, 0.02, 0.03, 0.16, M.darkSteel, W / 2 + 0.015, H * 0.82, 0));
    return g;
  }

  /* ── CRATE ────────────────────────────────────────────────────────────
   * Aluminium flight case, lid hinged open, foam inside, latches and corners. */
  function buildCrate(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-crate';
    const W = 0.62, D = 0.42, BH = 0.3, LH = 0.09;

    // body
    g.add(box(THREE, W, BH, D, M.darkSteel, 0, BH / 2, 0));
    // foam bed
    g.add(box(THREE, W - 0.05, 0.06, D - 0.05, M.paint, 0, BH - 0.03, 0));
    // lid, hinged along -Z and tilted back
    const lid = new THREE.Group();
    lid.position.set(0, BH, -D / 2);
    // folded fully back on its hinge so the case reads 0.3 m tall, not 0.72
    lid.rotation.x = -2.44;   // 140°: lid lies back flat behind the box, top at 0.57 m
    lid.add(box(THREE, W, LH, D, M.darkSteel, 0, LH / 2, D / 2));
    lid.add(box(THREE, W - 0.05, 0.02, D - 0.06, M.paint, 0, 0.008, D / 2));
    g.add(lid);
    // ball corners + latches
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.steel);
      c.position.set(sx * (W / 2 - 0.03), BH - 0.01, sz * (D / 2 - 0.03));
      c.rotation.set(sz > 0 ? 0 : Math.PI, 0, 0);
      c.castShadow = true;
      g.add(c);
    });
    [-0.18, 0.18].forEach((dx) => {
      g.add(box(THREE, 0.09, 0.05, 0.012, M.paint, dx, BH - 0.06, D / 2 + 0.005));
      g.add(box(THREE, 0.07, 0.02, 0.01, M.accent, dx, BH - 0.06, D / 2 + 0.013));
    });
    // carry handle on the front face
    const handle = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 20, Math.PI), M.paint));
    handle.position.set(0, BH - 0.02, -D / 2 - 0.008);
    handle.rotation.z = Math.PI;
    g.add(handle);
    return g;
  }

  /* ── JACKET ───────────────────────────────────────────────────────────
   * A hung jacket is a lofted shell, not a lathe: narrow at the hem, flaring
   * at the waist, widest across the shoulders, then cut in for the neck. The
   * first attempt used a cylinder taper and rendered as a ceramic vase, which
   * is exactly what a radially symmetric profile looks like.
   *
   * Stations are (height, half-width, half-depth) in metres, hem first. */
  const JACKET_PROFILE = [
    [0.00, 0.188, 0.104],   // hem, hanging loose
    [0.14, 0.178, 0.098],
    [0.34, 0.180, 0.096],   // waist, pulled in by the belt
    [0.50, 0.212, 0.110],   // chest
    [0.605, 0.252, 0.122],  // shoulders: widest point
    [0.655, 0.198, 0.100],  // collar step
    [0.675, 0.120, 0.082]   // neck opening
  ];

  function jacketShell(THREE) {
    const SEG = 22;
    const positions = [];
    const indices = [];
    JACKET_PROFILE.forEach(([y, rx, rz], si) => {
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * Math.PI * 2;
        // slight front/back asymmetry: a jacket hangs fuller at the back
        const back = 1 + 0.07 * Math.max(0, -Math.sin(a));
        positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz * back);
      }
    });
    const row = SEG + 1;
    for (let s0 = 0; s0 < JACKET_PROFILE.length - 1; s0++) {
      for (let i = 0; i < SEG; i++) {
        const a = s0 * row + i, b = a + 1, c = a + row, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildJacket(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-jacket';

    const torso = shadowed(new THREE.Mesh(jacketShell(THREE), M.jacket));
    torso.material.side = THREE.DoubleSide;      // seen against the wall, inside matters
    g.add(torso);

    // collar: a short flared band standing up off the neck opening
    const collar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.140, 0.035, 20, 1, true), M.jacket));
    collar.material.side = THREE.DoubleSide;
    collar.position.y = 0.692;
    g.add(collar);

    // sleeves: tapered tubes from the shoulder seam, angled out then down
    [-1, 1].forEach((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.228, 0.588, 0.012),
        new THREE.Vector3(s * 0.262, 0.45, 0.018),
        new THREE.Vector3(s * 0.268, 0.27, 0.038),
        new THREE.Vector3(s * 0.252, 0.10, 0.05)
      ]);
      g.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.057, 10), M.jacket)));
      const cuff = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.05, 0.04, 14), M.jacket));
      cuff.position.set(s * 0.252, 0.085, 0.05);
      g.add(cuff);
      // shoulder seam, so the sleeve does not look welded on
      const seam = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 14, Math.PI), M.jacket));
      seam.position.set(s * 0.224, 0.588, 0.010);
      seam.rotation.set(0, Math.PI / 2, s > 0 ? -0.2 : Math.PI + 0.2);
      g.add(seam);
    });

    // zip line down the front, + the campaign stripe across the chest
    const zip = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.62, 0.006), M.paint));
    zip.position.set(0, 0.35, 0.108);
    g.add(zip);
    const stripe = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.006), M.accent));
    stripe.position.set(0, 0.50, 0.113);
    g.add(stripe);

    // wall plate + hook this hangs from
    g.add(box(THREE, 0.09, 0.13, 0.014, M.paint, 0, 0.50, -0.142));
    const hook = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16, Math.PI * 1.2), M.steel));
    hook.position.set(0, 0.505, -0.12);
    hook.rotation.y = Math.PI / 2;
    g.add(hook);

    return g;
  }

  const BUILDERS = { desk: buildDesk, drawer: buildDrawer, crate: buildCrate, jacket: buildJacket };

  /* Merge into the same registry p24 publishes, so p23 has one lookup. */
  const host = window.__NITROUS_STUDIO_PROC || (window.__NITROUS_STUDIO_PROC = {
    has() { return false; },
    ids() { return []; },
    build() { return null; }
  });
  const prevHas = host.has.bind(host);
  const prevBuild = host.build.bind(host);
  const prevIds = host.ids.bind(host);

  host.ids = () => prevIds().concat(Object.keys(BUILDERS));
  host.has = (id) => prevHas(id) || Object.prototype.hasOwnProperty.call(BUILDERS, id);
  host.build = function (id) {
    const THREE = THREEKIT();
    if (!THREE) return null;
    if (Object.prototype.hasOwnProperty.call(BUILDERS, id)) {
      try { return BUILDERS[id](THREE); } catch (err) {
        console.info('[nitrous] procedural studio item "' + id + '" failed:', err && err.message);
        return null;
      }
    }
    return prevBuild(id);
  };
})();
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  /* Deterministic noise: xorshift, so screenshots are reproducible. */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* Stable per-(column,row) value in 0..1. Integer-mixed so neighbouring
     blocks do not share a tone. */
  function blockRand(cx, ry) {
    let h = (cx * 374761393 + ry * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  function canvasOf(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return { cv, g: cv.getContext('2d') };
  }

  function finish(THREE, cv, repeat) {
    const t = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Speckle: the single most useful trick for making a flat colour read as
     concrete. Hundreds of tiny low-alpha dots, no per-pixel loop. */
  function speckle(g, w, h, n, seed, alpha) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h;
      const s = 0.5 + r() * 2.2;
      const dark = r() > 0.45;
      g.fillStyle = dark ? 'rgba(0,0,0,' + (alpha * (0.5 + r())).toFixed(3) + ')'
                         : 'rgba(255,255,255,' + (alpha * (0.4 + r() * 0.7)).toFixed(3) + ')';
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
  }

  /* ── FLOOR ────────────────────────────────────────────────────────────
   * Polished concrete slab: 4 m tiles of aggregate, saw-cut joints on the
   * tile edges, a few tyre scuffs and a faint oil bloom near the door. */
  function floorTex(THREE, repeat) {
    const { cv, g } = canvasOf(512, 512);
    g.fillStyle = '#cfd0cb'; g.fillRect(0, 0, 512, 512);
    // broad tonal patches, so it is not uniform
    const r = rng(0x1234);
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512, rad = 40 + r() * 130;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() > 0.5;
      grd.addColorStop(0, dark ? 'rgba(90,92,90,0.055)' : 'rgba(255,255,255,0.07)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    speckle(g, 512, 512, 2600, 0xbeef, 0.10);
    // aggregate: slightly larger pale flecks
    for (let i = 0; i < 300; i++) {
      const x = r() * 512, y = r() * 512, s = 0.8 + r() * 1.8;
      g.fillStyle = 'rgba(255,255,255,' + (0.10 + r() * 0.12).toFixed(2) + ')';
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
    // saw-cut joints along the tile edges
    g.strokeStyle = 'rgba(120,122,120,0.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 1.5); g.lineTo(512, 1.5); g.stroke();
    g.beginPath(); g.moveTo(1.5, 0); g.lineTo(1.5, 512); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 3.5); g.lineTo(512, 3.5); g.stroke();
    // a couple of hairline cracks
    g.strokeStyle = 'rgba(110,112,110,0.30)'; g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      let x = r() * 512, y = r() * 512;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += (r() - 0.5) * 46; y += (r() - 0.5) * 46;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    return finish(THREE, cv, repeat);
  }

  /* ── WALLS ────────────────────────────────────────────────────────────
   * Painted blockwork: 200 mm courses, running bond, a slightly cooler paint
   * on the lower band and a grimy gradient at the bottom where the bay floor
   * gets washed. */
  function wallTex(THREE, repeat) {
    const { cv, g } = canvasOf(512, 512);
    g.fillStyle = '#e2e1dc'; g.fillRect(0, 0, 512, 512);
    const rows = 8, colW = 128, rowH = 512 / rows;
    for (let ry = 0; ry < rows; ry++) {
      const offset = (ry % 2) * (colW / 2);
      for (let cx = -1; cx < 512 / colW + 1; cx++) {
        const x = cx * colW + offset, y = ry * rowH;
        // Per-block tone. A sin() hash keyed on cx/ry correlates along the
        // rows and reads as a chessboard; the seeded PRNG does not.
        const v = blockRand(cx + 1, ry);
        g.fillStyle = 'rgba(' + (203 + (v * 14 | 0)) + ',' + (203 + (v * 14 | 0)) + ',' + (198 + (v * 13 | 0)) + ',0.52)';
        g.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
    }
    // mortar lines
    g.strokeStyle = 'rgba(150,150,146,0.45)'; g.lineWidth = 2.5;
    for (let ry = 0; ry <= rows; ry++) {
      g.beginPath(); g.moveTo(0, ry * rowH); g.lineTo(512, ry * rowH); g.stroke();
    }
    for (let ry = 0; ry < rows; ry++) {
      const offset = (ry % 2) * (colW / 2);
      for (let cx = 0; cx <= 512 / colW; cx++) {
        const x = cx * colW + offset;
        g.beginPath(); g.moveTo(x, ry * rowH); g.lineTo(x, (ry + 1) * rowH); g.stroke();
      }
    }
    speckle(g, 512, 512, 1500, 0x5eed, 0.05);
    // paint roller texture: faint horizontal clouds
    for (let i = 0; i < 60; i++) {
      const y = rng(0x77 + i)() * 512;
      g.strokeStyle = 'rgba(255,255,255,' + (0.03 + rng(i)() * 0.05).toFixed(2) + ')';
      g.lineWidth = 6 + rng(i * 3)() * 14;
      g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (rng(i * 7)() - 0.5) * 8); g.stroke();
    }
    return finish(THREE, cv, repeat);
  }

  /* ── CEILING ──────────────────────────────────────────────────────────
   * Painted corrugated decking: repeating ridges with a light falloff, and
   * the occasional fixing bolt. */
  function ceilingTex(THREE, repeat) {
    const { cv, g } = canvasOf(256, 256);
    g.fillStyle = '#d6d7d3'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      const grd = g.createLinearGradient(x, 0, x + 32, 0);
      grd.addColorStop(0, 'rgba(120,122,120,0.30)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.22)');
      grd.addColorStop(0.62, 'rgba(255,255,255,0.05)');
      grd.addColorStop(1, 'rgba(120,122,120,0.30)');
      g.fillStyle = grd; g.fillRect(x, 0, 32, 256);
    }
    g.fillStyle = 'rgba(110,112,110,0.5)';
    for (let y = 16; y < 256; y += 64) {
      for (let x = 16; x < 256; x += 64) {
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
    speckle(g, 256, 256, 500, 0xce11, 0.05);
    return finish(THREE, cv, repeat);
  }

  /* ── SHUTTER ──────────────────────────────────────────────────────────
   * Galvanised roller shutter: horizontal slats with a highlight along each
   * lip, so the big front wall is not a blank card. */
  function shutterTex(THREE, repeat) {
    const { cv, g } = canvasOf(256, 256);
    g.fillStyle = '#c6c8c4'; g.fillRect(0, 0, 256, 256);
    const slat = 256 / 8;
    for (let i = 0; i < 8; i++) {
      const y = i * slat;
      const grd = g.createLinearGradient(0, y, 0, y + slat);
      grd.addColorStop(0, 'rgba(255,255,255,0.32)');
      grd.addColorStop(0.28, 'rgba(255,255,255,0.06)');
      grd.addColorStop(0.72, 'rgba(120,124,122,0.10)');
      grd.addColorStop(1, 'rgba(80,84,82,0.42)');
      g.fillStyle = grd; g.fillRect(0, y, 256, slat);
    }
    speckle(g, 256, 256, 420, 0x5a17, 0.05);
    return finish(THREE, cv, repeat);
  }

  /* ── APPLICATION ──────────────────────────────────────────────────── */
  function findFloor(garage) {
    let best = null, bestArea = 0;
    garage.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const t = o.geometry.type;
      if (t !== 'CircleGeometry' && t !== 'Circle' && t !== 'PlaneGeometry' && t !== 'Plane') return;
      if (!o.geometry.parameters) return;
      const p = o.geometry.parameters;
      const w = p.radius !== undefined ? p.radius * 2 : (p.width || 0);
      const d = p.radius !== undefined ? p.radius * 2 : (p.height || 0);
      const area = w * d;
      // horizontal only: the slab is rotated flat
      if (Math.abs(o.rotation.x) < 1.2) return;
      if (area > bestArea) { bestArea = area; best = o; }
    });
    return best;
  }

  function retile(mat, map, repeatU, repeatV) {
    if (!mat || !map) return;
    map.repeat.set(repeatU, repeatV);
    map.needsUpdate = true;
    // Keep the base colour but let the texture carry the detail: multiplying a
    // dark paint colour over a mid-grey map crushes the contrast away.
    mat.color.setHex(0xffffff);
    mat.map = map;
    mat.roughness = Math.max(0.35, Math.min(0.95, mat.roughness || 0.6));
    mat.needsUpdate = true;
  }

  /* Materials are the expensive part of this pass, so a second call must not
   * stack another set. The flag lives on the group, not in module state: the
   * module is re-evaluated on every mount, and a stale `true` from the previous
   * scene would leave the new bay untextured. */
  function isDone(garage) {
    return garage.userData && garage.userData.surfacesTextured === true;
  }

  function apply() {
    const THREE = THREEKIT();
    const garage = window.__nitrousGarage;
    if (!THREE || !garage || typeof garage.getObjectByName !== 'function') return false;
    if (isDone(garage)) return true;

    // ── slab ──────────────────────────────────────────────────────────
    const floor = findFloor(garage);
    if (floor) {
      const r = floor.geometry.parameters.radius || 30;
      // one texture tile per 4 m, so the saw cuts land on a real grid
      const rep = Math.max(1, Math.round((r * 2) / 4));
      retile(floor.material, floorTex(THREE, [rep, rep]), rep, rep);
    }

    // ── shell walls + ceiling, by name, from p17 ──────────────────────
    const shell = garage.getObjectByName('nitrous-garage-shell');
    let walls = 0, ceilings = 0;
    if (shell) {
      const wTex = wallTex(THREE, [1, 1]);
      const cTex = ceilingTex(THREE, [1, 1]);
      shell.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const params = o.geometry.parameters || {};
        const isBox = o.geometry.type === 'BoxGeometry';
        if (!isBox) return;
        const h = params.height || 0, w = params.width || 0, d = params.depth || 0;
        // Tall + thin *and long* = a wall panel. The length test matters: the
        // mezzanine's 4.1 m support legs are also tall and thin, but square in
        // plan, and blockwork on a steel leg looks like a bug.
        if (h > 1.2 && Math.min(w, d) < 0.7 && Math.max(w, d) > 2.0) {
          const t = wTex.clone();
          t.needsUpdate = true;
          t.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 2.4)), Math.max(1, Math.round(h / 2.4)));
          o.material = new THREE.MeshStandardMaterial({
            map: t, color: 0xffffff, roughness: 0.88, metalness: 0.02
          });
          walls++;
          return;
        }
        // wide + thin + high up = ceiling panel
        if (o.position.y > 6 && Math.min(h, w, d) < 1.0) {
          const t = cTex.clone();
          t.needsUpdate = true;
          t.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 2)), 1);
          o.material = new THREE.MeshStandardMaterial({
            map: t, color: 0xffffff, roughness: 0.72, metalness: 0.18
          });
          ceilings++;
        }
      });
    }

    // ── roller shutter: the slat group from p17 ───────────────────────
    let slats = 0;
    const sTex = shutterTex(THREE, [4, 3]);
    garage.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return;
      const p = o.geometry.parameters || {};
      // shutter slats are wide, shallow and very thin
      if (p.width > 8 && p.height < 0.4 && p.depth < 0.1) {
        retile(o.material, sTex.clone(), 4, 1);
        slats++;
      }
    });

    garage.userData.surfacesTextured = true;
    window.__nitrousSurfaceReport = { floor: !!floor, walls, ceilings, slats };
    console.info('[nitrous] garage surfaces textured:', window.__nitrousSurfaceReport);
    return true;
  }

  /* Re-apply when the bay is re-entered; textures are cached so this is cheap. */
  function boot(tries) {
    if (apply()) return;
    if ((tries || 0) > 200) return;      // ~10 s
    setTimeout(() => boot((tries || 0) + 1), 50);
  }

  window.__NITROUS_APPLY_SURFACES = boot;
  window.__NITROUS_SURFACE_TEX = { floorTex, wallTex, ceilingTex, shutterTex };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => boot(0), { once: true });
  } else {
    boot(0);
  }
})();
