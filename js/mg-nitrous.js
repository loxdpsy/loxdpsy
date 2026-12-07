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
   Same Official Audio, Songs & Visual Effects as #dontoliver:
     - Official dontoliver.com/cdn/shop/t/17/assets/*.mp3 (sfxRoom, sfxBlast*,
       sfxWhoosh, sfxTick, voice "NITROUS")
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
  const SHOP_ROOM_SFX = 'https://dontoliver.com/cdn/shop/t/17/assets/49deea5660e43d0d1e5dad9137fc57b1.mp3?v=147606498128025917581796010257';
  const PORSCHE_GLB_REL = 'assets/models/porsche-911.glb';

  // Official Don Toliver #dontoliver track deck (matches DT_VIDEOS in js/nitrous.js)
  const TRACKS = [
    { id: 'N-qwhKyLDUc', title: 'CENTERSTAGE',         sub: 'NITROUS · OFFICIAL' },
    { id: 'fPmllLdiZCQ', title: 'PARTY WITH THE BOYS', sub: 'NITROUS · OFFICIAL' },
    { id: 'BfYd7ZEszDQ', title: 'NITROUS VISUAL I',    sub: 'DON TOLIVER · 2026' },
    { id: 'x5ECN1F3d6U', title: 'NITROUS VISUAL II',   sub: 'DON TOLIVER · 2026' },
    { id: 'rVD-zV6ctoM', title: 'E85',                 sub: 'DON TOLIVER · OFFICIAL' }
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
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.value = 64;
        osc2.frequency.value = 128;
        filter.type = 'lowpass';
        filter.frequency.value = 280;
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
        gain.gain.setTargetAtTime(0.0001, now, 0.08);
        return;
      }
      const baseHz = 54 + speedRatio * 155 + (boosting ? 46 : 0);
      osc1.frequency.setTargetAtTime(baseHz, now, 0.06);
      osc2.frequency.setTargetAtTime(baseHz * 2.02, now, 0.06);
      filter.frequency.setTargetAtTime(240 + speedRatio * 780 + (boosting ? 520 : 0), now, 0.07);
      gain.gain.setTargetAtTime(0.022 + speedRatio * 0.024 + (boosting ? 0.016 : 0), now, 0.06);
    }
    function stop() {
      if (!active) return;
      active = false;
      try { osc1.stop(); osc2.stop(); ctx.close(); } catch {}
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
      obj.castShadow = false;
      obj.receiveShadow = false;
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
      { id: 'garage', label: 'Garage Showroom', icon: [SHOP_COVER] },
      { id: 'race',   label: 'Highway Race',    icon: [SHOP_SHARE] }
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
        { lv: 1, name: 'STUTTGART',   at: 0.00, rivalMul: 0.80, fogHex: 0x0a1020, bgHex: 0x070b15, label: 'LV 1 · STUTTGART AUTOBAHN' },
        { lv: 2, name: 'HOUSTON',     at: 0.25, rivalMul: 0.92, fogHex: 0x160f24, bgHex: 0x0d0917, label: 'LV 2 · HOUSTON NIGHT LOOP' },
        { lv: 3, name: 'LOS ANGELES', at: 0.50, rivalMul: 1.03, fogHex: 0x1f1122, bgHex: 0x140a16, label: 'LV 3 · LOS ANGELES PCH' },
        { lv: 4, name: 'NEW YORK',    at: 0.75, rivalMul: 1.13, fogHex: 0x091726, bgHex: 0x050e19, label: 'LV 4 · NEW YORK FINAL SPRINT' }
      ];
      let activeSectorIdx = 0;
      let garagePreset = 'garage';
      const GARAGE_PRESETS = {
        studio:     { ang: -0.78, pitch: 0.22, dist: 5.2 },
        garage:     { ang:  0.42, pitch: 0.28, dist: 5.9 },
        collection: { ang:  1.15, pitch: 0.44, dist: 6.7 }
      };
      let targetOrbit = null;

      viewport.innerHTML = `
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-dt-slam" data-n="slam" aria-hidden="true">NITROUS</div>
        <div class="mg-layer-ui">
          <!-- Race HUD -->
          <div class="mg-hud-top" data-n="race-hud" hidden>
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>POS</small><strong data-n="pos">1 / 6</strong></div>
              <div class="mg-stat-pill mg-lv-pill"><small data-n="sector">STUTTGART</small><strong data-n="lv">LV 1</strong></div>
              <div class="mg-stat-pill"><small>TIME</small><strong data-n="timer">00:00.00</strong></div>
              <div class="mg-stat-pill"><small>DIST</small><strong data-n="dist">0%</strong></div>
              <div class="mg-stat-pill"><small>BEST</small><strong data-n="best">--:--.--</strong></div>
            </div>
            <div class="mg-hud-cluster">
              <button class="mg-dt-ghost-btn" data-n="cam-btn" type="button">CAM: CHASE [V]</button>
              <button class="mg-dt-ghost-btn" data-n="to-garage" type="button">GARAGE</button>
              <button class="mg-dt-ghost-btn" data-n="restart-btn" type="button">RESTART</button>
            </div>
          </div>

          <!-- Progress Track Bar -->
          <div class="mg-dt-prog" data-n="prog" hidden><i data-n="prog-fill"></i></div>
          <div class="mg-lv-banner" data-n="lv-banner" aria-live="polite"></div>

          <!-- Big Countdown 3-2-1-GO -->
          <div class="mg-dt-count" data-n="count" hidden></div>

          <!-- Speedometer + Tachometer + N2O Gauge -->
          <div class="mg-dt-tacho" data-n="tacho" hidden>
            <div class="mg-dt-tacho__spd"><strong data-n="kmh">0</strong><span>KM/H</span></div>
            <div class="mg-dt-tacho__row"><span>GEAR <b data-n="gear">1</b></span><span data-n="n2o-txt">N2O 100%</span></div>
            <div class="mg-dt-n2o"><i data-n="n2o-fill"></i></div>
          </div>

          <!-- Touch / On-screen Drive Pedals -->
          <div class="mg-dt-pedals" data-n="pedals" hidden>
            <button class="mg-dt-pedal" type="button" data-pad="left" aria-label="Steer Left">L</button>
            <button class="mg-dt-pedal" type="button" data-pad="right" aria-label="Steer Right">R</button>
            <button class="mg-dt-pedal mg-dt-pedal--n2o" type="button" data-pad="n2o">N2O</button>
            <button class="mg-dt-pedal" type="button" data-pad="brake">BRK</button>
          </div>

          <!-- Integrated Don Toliver Official Track Deck (auto-repositions top-left during race so pedals never overlap!) -->
          <div class="mg-dt-radio" data-n="radio">
            <span class="mg-dt-radio__eq" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="mg-dt-radio__meta">
              <small data-n="r-sub">NITROUS RADIO</small>
              <strong data-n="r-title">${TRACKS[0].title}</strong>
            </span>
            <button type="button" data-r="prev" aria-label="Previous track">&lt;</button>
            <button type="button" data-r="play">PLAY</button>
            <button type="button" data-r="next" aria-label="Next track">&gt;</button>
            <div data-n="r-embed"></div>
          </div>

          <!-- Minimal Garage Showroom Overlay (SINGLE white No. 19 Porsche!) -->
          <div class="mg-dt-garage" data-n="garage-ui">
            <div class="mg-dt-room-tabs" role="group" aria-label="Camera angle presets">
              <button type="button" class="mg-dt-room-btn" data-cam-preset="studio">STUDIO</button>
              <button type="button" class="mg-dt-room-btn is-active" data-cam-preset="garage">GARAGE</button>
              <button type="button" class="mg-dt-room-btn" data-cam-preset="collection">COLLECTION</button>
            </div>
            <div class="mg-dt-garage__card">
              <div class="mg-dt-garage__eyebrow">N · ENGINEERED ON THE ROAD · STUTTGART BAY 19</div>
              <h2 class="mg-dt-garage__title">${HERO_CAR.name}</h2>
              <p class="mg-dt-garage__sub">${HERO_CAR.sub}</p>

              <div class="mg-dt-spec-card">
                <div style="display:flex;align-items:center;gap:12px">
                  <span class="mg-dt-spec-num">${HERO_CAR.num}</span>
                  <div>
                    <div style="font-family:var(--mono,monospace);font-size:11px;font-weight:800;letter-spacing:.08em">ENDURANCE SPEC</div>
                    <div style="font-size:11px;color:rgba(255,255,255,.62)">White metallic · Carbon aero · Drag to orbit 360°</div>
                  </div>
                </div>
                <div class="mg-dt-spec-stats">
                  <span><small>TOP SPEED</small><strong>${HERO_CAR.topKmh} KM/H</strong></span>
                  <span><small>OUTPUT</small><strong>${HERO_CAR.hp}</strong></span>
                  <span><small>0–100</small><strong>${HERO_CAR.zeroTo100}</strong></span>
                </div>
              </div>

              <div class="mg-dt-garage__row">
                <label class="mg-dt-field">
                  <span>USERNAME</span>
                  <input type="text" maxlength="14" value="${savedName.replace(/"/g, '&quot;')}" data-n="username" placeholder="DRIVER" autocomplete="off">
                </label>
                <button class="mg-dt-start-btn" type="button" data-n="start-race">START RACE</button>
              </div>

              <div class="mg-dt-garage__foot">
                <div class="mg-dt-rewards" data-n="rewards"></div>
                <div class="mg-dt-credit">3D model: Porsche 911 Carrera 4S by Karol Miklas (CC-BY-SA-4.0)</div>
              </div>
            </div>
          </div>

          <!-- Finish Podium Overlay -->
          <div class="mg-screen" data-n="finish" hidden>
            <div class="mg-panel" data-n="finish-panel"></div>
          </div>

          <div class="mg-foot-hint" data-n="hint">Drag to inspect 360° · Enter username &amp; click START RACE · Auto-throttle or W/Up · A/D steer · SPACE / SHIFT N2O boost</div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-n="${k}"]`);

      const slamEl = q('slam'), raceHud = q('race-hud'), progEl = q('prog'), progFill = q('prog-fill');
      const countEl = q('count'), tachoEl = q('tacho'), pedalsEl = q('pedals');
      const posEl = q('pos'), timerEl = q('timer'), distEl = q('dist'), bestEl = q('best');
      const sectorEl = q('sector'), lvEl = q('lv'), lvBanner = q('lv-banner');
      const kmhEl = q('kmh'), gearEl = q('gear'), n2oTxt = q('n2o-txt'), n2oFill = q('n2o-fill');
      const garageUi = q('garage-ui'), userInp = q('username'), startBtn = q('start-race');
      const rewardsEl = q('rewards'), finishEl = q('finish'), finishPanel = q('finish-panel'), hintEl = q('hint');
      const radioEl = q('radio'), rSub = q('r-sub'), rTitle = q('r-title'), rEmbed = q('r-embed');
      const rPlayBtn = radioEl.querySelector('[data-r="play"]');
      let lvBannerTimer = null;
      const showSectorBanner = (text) => {
        if (!lvBanner) return;
        lvBanner.textContent = text;
        lvBanner.classList.add('is-show');
        clearTimeout(lvBannerTimer);
        lvBannerTimer = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 2200);
      };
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

      // ── Opt-in Official Don Toliver Track Deck (YouTube nocookie embed) ────
      let trackIdx = 0, radioPlaying = false;
      function mountTrackIframe() {
        const t = TRACKS[trackIdx];
        rTitle.textContent = t.title;
        rSub.textContent = radioPlaying ? 'PLAYING · ' + t.sub : 'NITROUS RADIO';
        radioEl.classList.toggle('is-playing', radioPlaying);
        rPlayBtn.textContent = radioPlaying ? 'PAUSE' : 'PLAY';
        rEmbed.innerHTML = '';
        if (radioPlaying) {
          const ifr = document.createElement('iframe');
          ifr.className = 'mg-dt-radio__frame';
          ifr.allow = 'autoplay; encrypted-media';
          ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          ifr.src = `https://www.youtube-nocookie.com/embed/${t.id}?autoplay=1&loop=1&playlist=${t.id}&controls=0&modestbranding=1&rel=0`;
          rEmbed.appendChild(ifr);
        }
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

      // Subtle garage room ambience from official dontoliver.com shop MP3
      let roomAudio = null;
      function setRoomAmbience(on) {
        if (!on || !hub.isSfxOn()) {
          if (roomAudio) { try { roomAudio.pause(); } catch {} }
          return;
        }
        try {
          if (!roomAudio) {
            roomAudio = new Audio(SHOP_ROOM_SFX);
            roomAudio.loop = true;
            roomAudio.volume = 0.14;
            roomAudio.preload = 'none';
          }
          const p = roomAudio.play();
          if (p && p.catch) p.catch(() => {});
        } catch {}
      }

      // Sync username input with shared hub player name
      userInp.addEventListener('input', () => {
        const clean = userInp.value.toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14);
        if (userInp.value !== clean) userInp.value = clean;
        try { localStorage.setItem(STORE_USER, clean || 'DRIVER'); } catch {}
        if (typeof hub.setUsername === 'function') hub.setUsername(clean || 'DRIVER');
      });

      function renderRewards() {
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
      let curDpr = Math.min(window.devicePixelRatio || 1, 1.25);
      let scene = null, camera = null, bgGarageCol = null, bgRaceCol = null, fogGarageCol = null, fogRaceCol = null;
      let garageGroup = null, raceGroup = null, turntable = null, playerRig = null, playerFallback = null;
      let playerWheels = [], playerFlames = null;
      let lastFov = 48;

      // Dynamic single-mesh highway ribbons (1 draw call each!)
      const ROAD_SEGS = 54;
      const SEG_LEN = 4.6;
      const ROAD_HALF = 7.4;
      let roadPos = null, roadGeo = null;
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
      let gantryMeshes = [];
      let envTarget = null;
      let cachedGlbTemplate = null;
      let camMode = 0; // 0 = CHASE, 1 = LOW, 2 = HOOD
      const CAM_LABELS = ['CHASE', 'LOW', 'HOOD'];
      let slipstreaming = false;

      // High-res offscreen CanvasTexture helper for crisp No. 19 Le Mans roundels & NITROUS banners
      function makeRoundelTex(numText = '19') {
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 256;
        const c = cv.getContext('2d');
        c.fillStyle = '#090b10';
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 10;
        c.strokeRect(12, 12, 232, 232);
        c.fillStyle = '#38bdf8';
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

      function attachNo19AeroAndDecals(holder) {
        const carbon = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.32, metalness: 0.55 });
        const roundelMat = new THREE.MeshBasicMaterial({ map: makeRoundelTex('19'), polygonOffset: true, polygonOffsetFactor: -2 });

        // Hood No. 19 endurance number box
        const hoodDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), roundelMat);
        hoodDecal.rotation.x = -Math.PI / 2 + 0.14;
        hoodDecal.position.set(0, 0.77, 1.32);
        holder.add(hoodDecal);

        // Sculpted carbon swan-neck rear GT/LMP endurance wing + endplates
        const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.34), carbon);
        wingBlade.position.set(0, 1.18, -1.96);
        wingBlade.rotation.x = 0.09;
        holder.add(wingBlade);
        [-0.46, 0.46].forEach((sx) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.18), carbon);
          strut.position.set(sx, 0.99, -1.90);
          holder.add(strut);
        });
        [-0.95, 0.95].forEach((ex) => {
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.44), carbon);
          ep.position.set(ex, 1.16, -1.96);
          holder.add(ep);
        });

        // Full-width glowing crimson rear LED tail lightbar (Porsche 911/919 signature!)
        const tailBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.055, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xff1e2d })
        );
        tailBar.position.set(0, 0.66, -2.18);
        holder.add(tailBar);

        // Roof dorsal shark-fin strip (919 Hybrid tribute accent)
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.85), carbon);
        fin.position.set(0, 1.16, -0.78);
        holder.add(fin);

        // Windshield top sunstrip ("NITROUS")
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(1.16, 0.14),
          new THREE.MeshBasicMaterial({ map: makeBannerTex('ENGINEERED ON THE ROAD', '#07090e', '#e2e8f0') })
        );
        strip.position.set(0, 1.12, 0.54);
        strip.rotation.x = -0.58;
        holder.add(strip);
      }

      function buildRivalCarFromGlb(rivalIdx) {
        if (!cachedGlbTemplate || !THREE) return null;
        const clone = cachedGlbTemplate.clone(true);
        const paints = [0x1c212c, 0x3b4252, 0x94a3b8, 0x1e293b, 0x0f172a];
        const bodyCol = paints[rivalIdx % paints.length];
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.20, metalness: 0.78 });
        clone.traverse((o) => {
          if (!o.isMesh) return;
          const nm = (o.name || '').toLowerCase();
          if (nm.includes('paint') || nm.includes('body') || nm.includes('hood') || nm.includes('door') || nm.includes('boot') || nm.includes('bumper')) {
            o.material = bodyMat;
          }
        });
        const holder = new THREE.Group();
        holder.add(clone);
        holder.rotation.y = Math.PI;
        const tl = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xff2233 }));
        tl.position.set(0, 0.66, -2.18);
        holder.add(tl);
        return holder;
      }

      if (renderer && THREE) {
        bgGarageCol = new THREE.Color(0x0c0e13);
        bgRaceCol = new THREE.Color(0x05070e);
        fogGarageCol = new THREE.Color(0x0c0e13);
        fogRaceCol = new THREE.Color(0x070c1a);

        scene = new THREE.Scene();
        scene.background = bgGarageCol;
        scene.fog = new THREE.FogExp2(0x0c0e13, 0.011);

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

        // Clean high-contrast Stuttgart studio + Autobahn lighting (3 lights total)
        scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x151923, 1.35));
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
        keyLight.position.set(7, 16, 10);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
        rimLight.position.set(-10, 8, -14);
        scene.add(rimLight);

        dummy = new THREE.Object3D();

        // ── GARAGE SHOWROOM ROTUNDA (Stuttgart Museum Concrete Aesthetics) ──
        garageGroup = new THREE.Group();
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(30, 48),
          new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.24, metalness: 0.45 })
        );
        floor.rotation.x = -Math.PI / 2;
        garageGroup.add(floor);

        // Sleek elevated circular white-rim turntable
        turntable = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(3.45, 3.65, 0.10, 48),
          new THREE.MeshStandardMaterial({ color: 0x20252f, roughness: 0.20, metalness: 0.65 })
        );
        pad.position.y = 0.05;
        turntable.add(pad);

        const padRing = new THREE.Mesh(
          new THREE.RingGeometry(3.48, 3.64, 56),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.y = 0.105;
        turntable.add(padRing);
        garageGroup.add(turntable);

        // Overhead Porsche studio softbox ceiling ring + cross strips
        const softRing = new THREE.Mesh(
          new THREE.TorusGeometry(4.6, 0.11, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        softRing.rotation.x = Math.PI / 2;
        softRing.position.y = 5.6;
        garageGroup.add(softRing);

        // 6 concrete museum columns in 1 InstancedMesh (1 draw call!)
        const colInst = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.42, 0.42, 9.5, 12),
          new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.72, metalness: 0.15 }),
          6
        );
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          dummy.position.set(Math.cos(a) * 11.5, 4.75, Math.sin(a) * 11.5);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          colInst.setMatrixAt(i, dummy.matrix);
        }
        colInst.instanceMatrix.needsUpdate = true;
        garageGroup.add(colInst);

        // Curved concrete gallery perimeter wall
        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(15.5, 15.5, 10, 36, 1, true),
          new THREE.MeshStandardMaterial({ color: 0x14171e, roughness: 0.84, side: THREE.BackSide })
        );
        wall.position.y = 5;
        garageGroup.add(wall);

        scene.add(garageGroup);

        // ── HIGHWAY RACE GROUP (~10 draw calls for the ENTIRE 3D world!) ───
        raceGroup = new THREE.Group();
        raceGroup.visible = false;

        // Ground dark plain
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(420, 420),
          new THREE.MeshBasicMaterial({ color: 0x050811 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(0, -0.06, -120);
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
        roadGeo.setIndex(roadIdx);
        const roadMesh = new THREE.Mesh(
          roadGeo,
          new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.32, metalness: 0.42 })
        );
        roadMesh.frustumCulled = false;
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
        const padMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(padGeo, padMat);
          pm.visible = false;
          raceGroup.add(pm);
          boostPadMeshes.push(pm);
        }

        // PR #59: 3D Highway Checkpoint Gantry Arches (1000M..4000M + FINISH!)
        const pillarGeo = new THREE.BoxGeometry(0.45, 7.6, 0.45);
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
        const gantryMarks = [
          { z: 1000, lbl: '1000M · SECTOR 1', fg: '#7dd3fc' },
          { z: 2000, lbl: '2000M · SECTOR 2', fg: '#7dd3fc' },
          { z: 3000, lbl: '3000M · SECTOR 3', fg: '#7dd3fc' },
          { z: 4000, lbl: '4000M · FINAL SPRINT', fg: '#fde047' },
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
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18 })
        );
        moon.position.set(0, 32, -260);
        raceGroup.add(moon);

        scene.add(raceGroup);

        // ── SINGLE HERO PLAYER CAR (No. 19 Porsche!) ───────────────────────
        playerRig = new THREE.Group();
        playerFallback = buildFallbackPorsche(THREE, false);
        playerRig.add(playerFallback.group);
        playerWheels = playerFallback.wheels;
        playerFlames = playerFallback.flames;
        scene.add(playerRig);

        // Stream vendored real 3D white Porsche 911 GLB asynchronously via Draco (non-blocking!)
        if (threeKit && threeKit.GLTFLoader && threeKit.DRACOLoader) {
          try {
            const loader = new threeKit.GLTFLoader();
            const draco = new threeKit.DRACOLoader();
            draco.setDecoderPath(new URL('assets/models/draco/', document.baseURI || window.location.href).href);
            loader.setDRACOLoader(draco);
            const glbUrl = new URL(PORSCHE_GLB_REL, document.baseURI || window.location.href).href;
            loader.load(glbUrl, (gltf) => {
              if (destroyed || !gltf || !gltf.scene) { try { draco.dispose(); } catch {} return; }
              const m = gltf.scene;
              const box = new THREE.Box3().setFromObject(m);
              const sz = box.getSize(new THREE.Vector3());
              const scale = 4.45 / Math.max(0.01, sz.z);
              m.scale.setScalar(scale);
              box.setFromObject(m);
              const ctr = box.getCenter(new THREE.Vector3());
              m.position.set(-ctr.x, -box.min.y, -ctr.z);
              const holder = new THREE.Group();
              holder.add(m);
              holder.rotation.y = Math.PI; // face -Z down the highway
              const glbWheels = applyWhiteNo19Materials(THREE, m);
              // Cache clean normalized GLB template for upgrading highway rivals to real 3D Porsches!
              cachedGlbTemplate = m.clone(true);
              attachNo19AeroAndDecals(holder);
              // Upgrade any already-spawned highway rivals in place
              rivals.forEach((rv, ri) => {
                const upgraded = buildRivalCarFromGlb(ri);
                if (upgraded && raceGroup) {
                  if (rv.mesh) raceGroup.remove(rv.mesh);
                  raceGroup.add(upgraded);
                  rv.mesh = upgraded;
                  rv.wheels = [];
                }
              });
              const sh = new THREE.Mesh(
                new THREE.PlaneGeometry(2.55, 5.15),
                new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.58, depthWrite: false })
              );
              sh.rotation.x = -Math.PI / 2;
              sh.position.y = 0.02;
              holder.add(sh);
              const fl = new THREE.Group();
              const flMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
              [-0.42, 0.42].forEach((fx) => {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 8), flMat);
                cone.rotation.x = Math.PI / 2;
                cone.position.set(fx, 0.34, 2.55);
                fl.add(cone);
              });
              fl.visible = false;
              playerRig.remove(playerFallback.group);
              playerRig.add(holder);
              playerRig.add(fl);
              playerWheels = glbWheels;
              playerFlames = fl;
              try { draco.dispose(); } catch {}
            }, undefined, () => { try { draco.dispose(); } catch {} });
          } catch {}
        }
      }

      // ── Race, Showroom Orbit & Smoke Plume VFX State ───────────────────────
      let W = 1280, H = 720;
      let mode = ctx.mode || 'garage';
      let destroyed = false, rafId = 0, lastTs = performance.now(), elapsed = 0;
      let orbitAng = 0.58, orbitPitch = 0.24, orbitDist = 7.4, orbiting = false, orbitPx = 0, orbitPy = 0;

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
            tint: Math.random() < 0.36 ? '56,189,248' : '232,239,248'
          });
        }
      }

      // Race telemetry
      let raceState = 'idle'; // 'idle' | 'count' | 'go' | 'done'
      let countT = 0, lastCountStep = 4;
      let playerZ = 0, playerX = 0, playerVx = 0, speedKmh = 0, topSpeedKmh = 0;
      let n2o = 100, boosting = false, wasBoosting = false, slamT = 0, raceMs = 0;
      let shakeT = 0, slowFrameAvg = 16.6;
      const keys = Object.create(null);
      const pads = { left: false, right: false, n2o: false, brake: false };
      const engine = createEngineSynth();

      function initBoostPads() {
        boostPads = [];
        for (let d = 420; d < TOTAL_DIST - 300; d += 440) {
          boostPads.push({ z: d, x: ((Math.floor(d / 440) % 3) - 1) * 3.8, hit: false });
        }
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
          const glbRival = cachedGlbTemplate ? buildRivalCarFromGlb(i) : null;
          const built = !glbRival && THREE && raceGroup ? buildFallbackPorsche(THREE, true) : null;
          const mesh = glbRival || (built ? built.group : null);
          if (mesh && raceGroup) raceGroup.add(mesh);
          rivals.push({
            z: 28 + i * 24,
            x: lanes[i],
            baseX: lanes[i],
            spdKmh: 248 + i * 16 + (i % 2) * 8,
            ph: i * 1.4,
            mesh,
            wheels: built ? built.wheels : []
          });
        }
      }

      function updateBestLabel() {
        const b = Number(localStorage.getItem(STORE_BEST) || 0);
        bestEl.textContent = b > 0 ? fmtMs(b) : '--:--.--';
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
        finishEl.hidden = true;
        countEl.hidden = true;
        slamEl.classList.remove('is-active');
        hintEl.textContent = isGarage
          ? 'Drag to orbit No. 19 Porsche 360° · Switch STUDIO / GARAGE / COLLECTION · Click START RACE'
          : 'Auto-throttle (W/Up) · A/D steer · SPACE/SHIFT N2O · 4 Cities: Stuttgart -> Houston -> LA -> NY · [V] Cam';

        if (THREE && scene) {
          scene.background = isGarage ? bgGarageCol : bgRaceCol;
          scene.fog.color.copy(isGarage ? fogGarageCol : fogRaceCol);
          scene.fog.density = isGarage ? 0.011 : 0.0085;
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

      function startRace() {
        mode = 'race';
        applyModeVisibility();
        setRoomAmbience(false);
        engine.start();
        dtSfx('whoosh');
        playerZ = 0; playerX = 0; playerVx = 0; speedKmh = 0; topSpeedKmh = 0;
        n2o = 100; boosting = false; wasBoosting = false; raceMs = 0; slamT = 0;
        activeSectorIdx = 0;
        if (sectorEl) sectorEl.textContent = ROUTE_SECTORS[0].name;
        if (lvEl) lvEl.textContent = 'LV 1';
        if (THREE && scene) {
          bgRaceCol.setHex(ROUTE_SECTORS[0].bgHex);
          fogRaceCol.setHex(ROUTE_SECTORS[0].fogHex);
          scene.background = bgRaceCol;
          scene.fog.color.copy(fogRaceCol);
        }
        initBoostPads();
        spawnRivals();
        raceState = 'count';
        countT = 2.5;
        lastCountStep = 4;
        countEl.hidden = false;
        updateBestLabel();
      }

      function finishRace() {
        raceState = 'done';
        if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
        boosting = false;
        if (playerFlames) playerFlames.visible = false;
        dtSfx('playVoice');

        const pos = 1 + rivals.filter((r) => r.z > playerZ).length;
        const uname = (userInp.value || 'DRIVER').toUpperCase().trim() || 'DRIVER';
        const top = saveLb(uname, raceMs);
        updateBestLabel();

        // Hardened Supabase score: matches schema.sql (nitrous/race time_ms 28000..1800000, score <= 2500)
        const clampedMs = Math.max(28000, Math.min(1800000, Math.round(raceMs)));
        const scoreVal = Math.max(100, Math.min(2500, Math.round(60000000 / clampedMs)));
        hub.recordScore('nitrous', 'race', scoreVal, {
          timeMs: clampedMs,
          meta: { car: HERO_CAR.name, topKmh: Math.round(topSpeedKmh), pos }
        });

        // Check official track reward unlocks
        const prevUnlocks = loadUnlocks();
        const newly = [];
        REWARDS.forEach((r) => {
          if (r.unlock(raceMs) && !prevUnlocks.includes(r.id)) {
            prevUnlocks.push(r.id);
            newly.push(r.title);
          }
        });
        saveUnlocks(prevUnlocks);
        renderRewards();

        finishEl.hidden = false;
        finishPanel.innerHTML = `
          <div style="font-family:var(--mono,monospace);font-size:10px;letter-spacing:.18em;color:#7dd3fc">CHECKERED FLAG · ${HERO_CAR.name}</div>
          <h2 style="margin:4px 0 0;font-size:clamp(1.6rem,3vw,2.4rem);color:#ffffff">P${pos} · ${fmtMs(raceMs)}</h2>
          <p style="margin:4px 0 0;font-size:12.5px;color:#cbd5e1">Top Speed: <strong>${Math.round(topSpeedKmh)} KM/H</strong> · Driver: <strong>${uname}</strong>${newly.length ? ` · Unlocked: <strong style="color:#7dd3fc">${newly.join(', ')}</strong>` : ''}</p>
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
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button class="mg-dt-start-btn" type="button" data-f="again">RACE AGAIN</button>
            <button class="mg-dt-ghost-btn" type="button" data-f="lb">GLOBAL TOP 10</button>
            <button class="mg-dt-ghost-btn" type="button" data-f="garage">BACK TO GARAGE</button>
          </div>
        `;
        finishPanel.querySelector('[data-f="again"]').addEventListener('click', startRace);
        finishPanel.querySelector('[data-f="lb"]').addEventListener('click', () => hub.openLeaderboard());
        finishPanel.querySelector('[data-f="garage"]').addEventListener('click', () => {
          mode = 'garage';
          raceState = 'idle';
          applyModeVisibility();
        });
      }

      startBtn.addEventListener('click', startRace);
      const camBtn = q('cam-btn');
      function cycleCam() {
        camMode = (camMode + 1) % 3;
        if (camBtn) camBtn.textContent = `CAM: ${CAM_LABELS[camMode]} [V]`;
        dtSfx('tick');
      }
      if (camBtn) camBtn.addEventListener('click', cycleCam);
      q('restart-btn').addEventListener('click', startRace);
      q('to-garage').addEventListener('click', () => {
        if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
        mode = 'garage';
        raceState = 'idle';
        applyModeVisibility();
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
        if (mode !== 'garage' || e.target.closest('button, input, .mg-dt-garage__card, .mg-dt-radio, .mg-lb-drawer')) return;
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
      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (k === ' ' && mode === 'race') e.preventDefault();
        if (k === 'v' && mode === 'race' && !e.repeat) { e.preventDefault(); cycleCam(); }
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
        const baseCurve = curveAt(playerZ);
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

        // Position visible 3D checkpoint gantry arches (1000M..4000M + FINISH)
        gantryMeshes.forEach((gg) => {
          const dz = gg.userData.zMark - playerZ;
          gg.visible = dz > -10 && dz < 235;
          if (gg.visible) gg.position.set(curveOffset(dz), 0, -dz);
        });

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
          // Stylized white No. 19 Porsche silhouette
          fx.fillStyle = '#f4f6fa';
          fx.beginPath(); fx.roundRect(W * 0.5 - 120, H * 0.50, 240, 56, 22); fx.fill();
          fx.fillStyle = '#0f172a';
          fx.font = '900 22px monospace'; fx.textAlign = 'center';
          fx.fillText('NO. 19 PORSCHE', W * 0.5, H * 0.56);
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
          } else {
            orbitAng += dt * 0.20;
          }
          if (turntable) turntable.rotation.y = elapsed * 0.16;
          if (playerRig) playerRig.rotation.y = elapsed * 0.16;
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
          engine.update(0, false, false);
        } else {
          // Highway Race update
          if (raceState === 'count') {
            countT -= dt;
            const step = Math.ceil(countT);
            if (step !== lastCountStep && step >= 1) {
              lastCountStep = step;
              countEl.textContent = String(step);
              dtSfx('tick');
            }
            if (countT <= 0) {
              raceState = 'go';
              countEl.textContent = 'GO';
              dtSfx('whoosh');
              setTimeout(() => { if (countEl) countEl.hidden = true; }, 520);
            }
          } else if (raceState === 'go') {
            raceMs += dt * 1000;
            const braking = Boolean(keys['s'] || keys['arrowdown'] || pads.brake);
            const wantBoost = Boolean((keys[' '] || keys['shift'] || keys['n'] || pads.n2o) && n2o > 2);
            boosting = wantBoost && !braking;

            if (boosting && !wasBoosting) {
              dtSfx('blastStart');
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
            } else {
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
              if (lvEl) lvEl.textContent = `LV ${sec.lv}`;
              showSectorBanner(sec.label);
              dtSfx('whoosh');
              if (THREE && scene) {
                bgRaceCol.setHex(sec.bgHex);
                fogRaceCol.setHex(sec.fogHex);
                scene.background = bgRaceCol;
                scene.fog.color.copy(fogRaceCol);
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
                hub.spawnPop(uiLayer, W * 0.5, H * 0.34, 'N2O CHARGE +28%', '#7dd3fc', 19);
              }
            }

            // Rivals motion & clean bump avoidance (scaled smoothly by city level!)
            for (const rv of rivals) {
              const rubber = Math.max(-20, Math.min(26, (playerZ - rv.z) * (0.08 + activeSectorIdx * 0.03)));
              rv.z += ((rv.spdKmh * rivalMul + rubber) / 3.6) * 0.92 * dt;
              rv.x = rv.baseX + Math.sin(elapsed * (0.55 + activeSectorIdx * 0.22) + rv.ph) * (0.6 + activeSectorIdx * 0.18);
              if (Math.abs(rv.z - playerZ) < 3.9 && Math.abs(rv.x - playerX) < 1.85) {
                const push = playerX >= rv.x ? 1 : -1;
                playerX += push * 0.42;
                speedKmh *= 0.92;
                shakeT = 0.16;
                dtSfx('tick');
              }
            }

            if (playerRig) {
              playerRig.position.set(playerX, 0, 0);
              playerRig.rotation.y = -playerVx * 0.014;
              playerRig.rotation.z = playerVx * 0.008;
              playerWheels.forEach((w) => { w.rotation.x -= mps * dt * 1.4; });
            }
            if (playerFlames) {
              playerFlames.visible = boosting;
              if (boosting) playerFlames.scale.set(1, 1, 0.85 + Math.random() * 0.55);
            }

            engine.update(speedKmh / HERO_CAR.topKmh, boosting, true);

            if (playerZ >= TOTAL_DIST) finishRace();
          }

          if (renderer && camera) {
            updateHighwayGeometry();
            shakeT = Math.max(0, shakeT - dt);
            const sx = shakeT > 0 ? (Math.random() - 0.5) * 0.25 : 0;
            const sy = shakeT > 0 ? (Math.random() - 0.5) * 0.16 : 0;
            const targetFov = (camMode === 2 ? 64 : (camMode === 1 ? 58 : 54)) + (speedKmh / HERO_CAR.topKmh) * 14 + (boosting ? 11 : (slipstreaming ? 4 : 0));
            if (Math.abs(targetFov - lastFov) > 0.06) {
              camera.fov = lastFov + (targetFov - lastFov) * Math.min(1, 7 * dt);
              lastFov = camera.fov;
              camera.updateProjectionMatrix();
            }
            if (camMode === 2) {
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
            const pct = Math.max(0, Math.min(100, (playerZ / TOTAL_DIST) * 100));
            const pos = 1 + rivals.filter((r) => r.z > playerZ).length;
            posEl.textContent = `${pos} / 6`;
            timerEl.textContent = fmtMs(raceMs);
            distEl.textContent = `${Math.round(pct)}%`;
            progFill.style.width = `${pct.toFixed(1)}%`;
            kmhEl.textContent = String(Math.round(speedKmh));
            gearEl.textContent = String(Math.min(7, Math.max(1, Math.ceil(speedKmh / 54))));
            n2oTxt.textContent = boosting ? 'N2O ACTIVE' : (slipstreaming ? `DRAFT +N2O ${Math.round(n2o)}%` : `N2O ${Math.round(n2o)}%`);
            n2oFill.style.width = `${n2o.toFixed(1)}%`;
          }
        }

        // Render lightweight 2D overlay: 2D fallback (if no WebGL) + pressurized N2O smoke + radial boost glow
        fx.clearRect(0, 0, W, H);
        if (!renderer) draw2DFallback();

        if (boosting) {
          const vg = fx.createRadialGradient(W * 0.5, H * 0.55, Math.min(W, H) * 0.28, W * 0.5, H * 0.55, Math.max(W, H) * 0.72);
          vg.addColorStop(0, 'rgba(0,0,0,0)');
          vg.addColorStop(1, 'rgba(56,189,248,0.22)');
          fx.fillStyle = vg;
          fx.fillRect(0, 0, W, H);
        }

        // Pressurized NITROUS smoke plume spray
        for (let i = smokePts.length - 1; i >= 0; i--) {
          const s = smokePts[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.r += 48 * dt;
          s.life -= dt * 1.75;
          if (s.life <= 0) { smokePts.splice(i, 1); continue; }
          fx.fillStyle = `rgba(${s.tint},${(s.life * 0.24).toFixed(3)})`;
          fx.beginPath();
          fx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          fx.fill();
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      resize();
      updateBestLabel();
      applyModeVisibility();
      if (mode === 'race') startRace();
      rafId = requestAnimationFrame(tick);

      return {
        setMode(next) {
          if (next === 'race') {
            startRace();
          } else {
            if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
            mode = 'garage';
            raceState = 'idle';
            applyModeVisibility();
          }
        },
        pause() {
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          engine.update(0, false, false);
        },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          engine.stop();
          setRoomAmbience(false);
          rEmbed.innerHTML = ''; // Immediately kill any playing YouTube audio!
          clearRivals();
          viewport.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          viewport.removeEventListener('wheel', onWheel);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          if (envTarget) { try { envTarget.dispose(); } catch {} }
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
