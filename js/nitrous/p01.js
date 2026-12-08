/* js/nitrous/p01.js — data, audio synth, car helpers
   SPLIT PART 1 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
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
