/* js/nitrous/p01.js — data, audio synth, car helpers
   SPLIT PART 1 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
/* ============================================================================
   js/mg-nitrous.js — #dontoliver NITROUS 3D Porsche Garage & Race (PR #58)
   EXACTLY ONE CAR matching dontoliver.com/pages/garage:
     - White No. 19 Porsche (2015 Le Mans 919 Hybrid tribute livery,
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
  const PORSCHE_GLB_REL = 'assets/models/porsche-911.glb';
  const COIN_DATAURL = (typeof window !== 'undefined' && window.__NITROUS_COIN_DATAURL) || 'data:image/png;base64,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';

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

  // Single garage hero car matching dontoliver.com/pages/garage
  const HERO_CAR = {
    id: 'no19',
    num: '19',
    name: 'NO. 19 PORSCHE',
    sub: 'WHITE ENDURANCE LIVERY · DON TOLIVER GARAGE',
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

  // Sanitize any historical cached localStorage car labels to the single No. 19 Porsche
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

  // Crisp procedural Porsche flat-six engine hum (Web Audio, muted when SFX off)
  function createEngineSynth() {
    let ctx = null, osc1 = null, osc2 = null, gain = null, filter = null, active = false;
    function start() {
      if (active || !hub.isSfxOn()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        osc1 = ctx.createOscillator();
        osc2 = ctx.createOscillator();
        filter = ctx.createBiquadFilter();
        gain = ctx.createGain();
        // Softer waveform mix — less harsh than pure sawtooth
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.value = 52;
        osc2.frequency.value = 104;
        filter.type = 'lowpass';
        filter.frequency.value = 220;
        filter.Q.value = 0.7;
        gain.gain.value = 0.0001;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc1.start();
        osc2.start();
        active = true;
      } catch {}
    }
    function update(speedRatio, boosting, inRace) {
      if (!active || !ctx || !gain) return;
      const now = ctx.currentTime;
      if (!hub.isSfxOn() || !inRace) {
        // Fast, clean silence when not racing
        gain.gain.setTargetAtTime(0.0001, now, 0.04);
        return;
      }
      // Gentle pitch curve; boost adds a little presence without screech
      const baseHz = 48 + speedRatio * 110 + (boosting ? 28 : 0);
      osc1.frequency.setTargetAtTime(baseHz, now, 0.08);
      osc2.frequency.setTargetAtTime(baseHz * 2.0, now, 0.08);
      filter.frequency.setTargetAtTime(180 + speedRatio * 420 + (boosting ? 180 : 0), now, 0.1);
      // Much quieter overall — was ~0.022–0.06, now ~0.008–0.018
      const vol = 0.008 + speedRatio * 0.008 + (boosting ? 0.006 : 0);
      gain.gain.setTargetAtTime(vol, now, 0.08);
    }
    function stop() {
      if (!active) return;
      active = false;
      try {
        if (gain) gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        osc1.stop(); osc2.stop(); ctx.close();
      } catch {}
      ctx = osc1 = osc2 = gain = filter = null;
    }
    return { start, update, stop };
  }

  // Sculpted white No. 19 Porsche 919 Hybrid fallback (instant display while GLB streams)
  function buildFallbackPorsche(THREE, isRival = false) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyCol = isRival ? 0x1c212c : 0xf4f6fa;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.22, metalness: 0.55 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111419, roughness: 0.45, metalness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1019, roughness: 0.1, metalness: 0.9 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x20252f, roughness: 0.3, metalness: 0.85 });

    // Lower monocoque chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.36, 4.46), bodyMat);
    lower.position.y = 0.42;
    g.add(lower);
    // Carbon front splitter & rear diffuser
    const split = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 4.64), carbonMat);
    split.position.y = 0.22;
    g.add(split);
    // Raised endurance front fenders
    [-0.72, 0.72].forEach((fx) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 1.55), bodyMat);
      f.position.set(fx, 0.64, -1.25);
      g.add(f);
    });
    // Teardrop Le Mans LMP1 canopy
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 2.02), glassMat);
    cabin.position.set(0, 0.78, -0.05);
    g.add(cabin);
    // White dorsal shark fin (signature Porsche 919 No. 19 silhouette!)
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.40, 1.38), isRival ? carbonMat : bodyMat);
    fin.position.set(0, 0.86, 1.15);
    g.add(fin);
    // Black contrast endurance stripe
    if (!isRival) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 2.1), carbonMat);
      stripe.position.set(0, 0.61, -1.15);
      g.add(stripe);
    }
    // Wide rear carbon wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 0.44), carbonMat);
    wing.position.set(0, 0.96, 1.98);
    g.add(wing);
    [-0.96, 0.96].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.56), isRival ? carbonMat : bodyMat);
      ep.position.set(ex, 0.78, 1.96);
      g.add(ep);
    });
    // Porsche continuous full-width LED tailbar
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.08, 0.05), redMat);
    tail.position.set(0, 0.54, 2.24);
    g.add(tail);
    // Quad LED front headlights
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.06), headMat);
      hl.position.set(hx, 0.66, -2.04);
      g.add(hl);
    });
    // Twin N2O flame cones (player only)
    let flames = null;
    if (!isRival) {
      flames = new THREE.Group();
      const flMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      [-0.36, 0.36].forEach((fx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 8), flMat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(fx, 0.36, 2.75);
        flames.add(cone);
      });
      flames.visible = false;
      g.add(flames);
    }
    // Wheels (shared geometry)
    const wGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.30, 14);
    wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10);
    rGeo.rotateZ(Math.PI / 2);
    [[-0.92, -1.36], [0.92, -1.36], [-0.92, 1.32], [0.92, 1.32]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.34, wz);
      wg.add(new THREE.Mesh(wGeo, carbonMat));
      wg.add(new THREE.Mesh(rGeo, rimMat));
      g.add(wg);
      wheels.push(wg);
    });
    // PR #64: Sculpted white LMP1 shark fin & rear endurance wing on immediate fallback silhouette
    if (!isRival) {
      const fW = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.18, metalness: 0.16 });
      const fFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.4), fW);
      fFin.position.set(0, 1.15, 1.08);
      g.add(fFin);
      const fWing = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.05, 0.44), fW);
      fWing.position.set(0, 1.22, 1.98);
      g.add(fWing);
    }
    // Crisp dark contact shadow disc (zero dynamic shadow-map GPU overhead!)
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 5.15),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.56, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.025;
    g.add(sh);

    return { group: g, wheels, flames };
  }

  // Upgrade player car with vendored Karol Miklas white Porsche GLB (CC-BY-SA-4.0)
  function applyWhiteNo19Materials(THREE, model) {
    const wheels = [];
    const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.18, metalness: 0.42 });
    const darkRim = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.28, metalness: 0.85 });
    const redCaliper = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.5 });
    const darkGlass = new THREE.MeshStandardMaterial({ color: 0x0a101a, roughness: 0.08, metalness: 0.92, transparent: true, opacity: 0.86 });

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
      if (/^Cylinder\.?\d+$/i.test(n)) wheels.push(obj);
    });
    return wheels;
  }

  // Deterministic smooth winding road curvature function
  const TOTAL_DIST = 4800; // meters (~54-60s thrilling race)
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
    subtitle: 'NO. 19 PORSCHE · ENGINEERED ON THE ROAD · 3D',
    backLabel: 'BACK TO ROOM',
    loadingLabel: 'OPENING THE GARAGE...',
    backdrop: [SHOP_SHARE, SHOP_COVER],
    modes: [
      { id: 'garage', label: 'Garage', icon: [SHOP_COVER] }
    ],
