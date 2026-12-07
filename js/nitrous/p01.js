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
  const PORSCHE_GLB_REL =
    (typeof window !== 'undefined' && window.__NITROUS_CAR_GLB) ||
    'assets/models/porsche-911.glb';
  const COIN_DATAURL = (typeof window !== 'undefined' && window.__NITROUS_COIN_DATAURL) || 'data:image/png;base64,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';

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
  const DEFAULT_TRACKS = [
    { key: 'centerstage', id: 'N-qwhKyLDUc', num: '01', title: 'CENTERSTAGE',         sub: 'NITROUS · OFFICIAL' },
    { key: 'party',       id: 'fPmllLdiZCQ', num: '10', title: 'PARTY WITH THE BOYS', sub: 'NITROUS · OFFICIAL' },
    { key: 'vis1',        id: 'BfYd7ZEszDQ', num: '02', title: 'VOGUE // VISUAL I',   sub: 'NITROUS · 2026' },
    { key: 'vis2',        id: 'x5ECN1F3d6U', num: '05', title: 'MSG // VISUAL II',    sub: 'NITROUS · 2026' }
  ];

  // Official 16-track NITROUS album highway disc pickups (Stuttgart -> Los Angeles · 100% NITROUS)
  const DEFAULT_ALBUM_16 = [
    { n: '01', title: 'CENTERSTAGE',         feat: 'feat. Roy Blair',                yt: 'N-qwhKyLDUc' },
    { n: '02', title: 'VOGUE',               feat: 'feat. Tame Impala & FKA twigs',  yt: 'BfYd7ZEszDQ' },
    { n: '03', title: '$100,000,000',        feat: 'Solo · Self-Produced',           yt: 'N-qwhKyLDUc' },
    { n: '04', title: 'NEW LIFE',            feat: 'feat. Ye',                       yt: 'x5ECN1F3d6U' },
    { n: '05', title: 'MSG',                 feat: 'feat. SZA',                      yt: 'x5ECN1F3d6U' },
    { n: '06', title: 'ARE YOU IN LOVE?',    feat: 'Solo · Self-Produced',           yt: 'BfYd7ZEszDQ' },
    { n: '07', title: 'DONCHELLA',           feat: 'Solo · Self-Produced',           yt: 'fPmllLdiZCQ' },
    { n: '08', title: 'HEADACHE',            feat: 'Solo · Self-Produced',           yt: 'BfYd7ZEszDQ' },
    { n: '09', title: 'CREME BRULEE',        feat: 'feat. NBA YoungBoy',             yt: 'x5ECN1F3d6U' },
    { n: '10', title: 'PARTY WITH THE BOYS', feat: 'Lead Single · NITROUS',          yt: 'fPmllLdiZCQ' },
    { n: '11', title: '2 MUCH $',            feat: 'feat. The-Dream',                yt: 'BfYd7ZEszDQ' },
    { n: '12', title: 'SURREAL',             feat: 'feat. Sailorr',                  yt: 'fPmllLdiZCQ' },
    { n: '13', title: 'COMPANY PT. 4',       feat: 'feat. Usher',                    yt: 'N-qwhKyLDUc' },
    { n: '14', title: "LET'S GET BACK",      feat: 'Official Music Video',           yt: 'x5ECN1F3d6U' },
    { n: '15', title: 'WAR HERO',            feat: 'Solo · Self-Produced',           yt: 'fPmllLdiZCQ' },
    { n: '16', title: 'LEAVE THIS MOMENT',   feat: 'feat. Malcolm Todd',             yt: 'N-qwhKyLDUc' }
  ];

  // ── ROUTE SHAPE ─────────────────────────────────────────────────────────
  // The NITROUS campaign car is the Porsche 919 Hybrid (LMP1 prototype), but
  // the 919 is a closed-cockpit prototype: it has no separate rear window or
  // engine-lid grille in the places a 911 does. If someone drops a 919 GLB in
  // and the scene still says "911 studio", the garage reads wrong. This flag
  // switches the copy; the geometry is the GLB either way.
  const PROTOTYPE_CAR = (typeof window !== 'undefined' && window.__NITROUS_PROTOTYPE === true);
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
