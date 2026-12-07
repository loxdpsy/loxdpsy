/* ============================================================================
   js/mg-nitrous.js — #dontoliver NITROUS 3D Porsche Garage Race (PR #57)
   Authentic full-page Three.js r160 WebGL replica of dontoliver.com/pages/garage
   100% PORSCHE EXCLUSIVE GARAGE:
     - Loads REAL self-hosted CC-BY-SA-4.0 Porsche 911 Carrera 4S 3D PBR .glb
       by Karol Miklas (assets/models/porsche-911.glb, Draco + WebP) w/ GT3 aero
     - PLUS custom sculpted 2015 Le Mans-winning No. 19 Porsche 919 Hybrid LMP1-H
     - Live 360° draggable & zoomable Stuttgart Porsche Museum turntable
     - 3-Lap curved 3D spline highway w/ slipstream draft, drift sparks & progress bar
     - Guaranteed pseudo-3D 60 FPS Canvas fallback if a device disables WebGL
     - Official dontoliver.com "NITROUS" voice boost MP3 & N₂O hiss (NitrousSFX)
     - Supabase Global Leaderboard integration + legacy entry sanitization
     - Unlocks OKINAWA (ft. Roy Blair) & ORCHID (w/ Tame Impala)
   ============================================================================ */
(() => {
  'use strict';
  const hub = window.__giMinigameHub;
  if (!hub) return;

  const LB_KEY = 'loxdpsy_dt_garage_lb_v1';
  const SHARE_IMG = 'https://dontoliver.com/cdn/shop/files/nitrous_share_image.jpg?v=1794953949&width=1200';
  const PORSCHE_SPECS = [
    {
      id: 'gt19_white',
      num: 'NO. 19',
      name: 'Porsche 911 GT · NITROUS',
      sub: 'REAL 3D GLB · CARRARA WHITE',
      kind: 'glb',
      paint: 0xf4f4f0,
      rim: 0x1a1c21,
      caliper: 0xdc2626,
      stripe: '#111214',
      accent: '#dc2626',
      swatch: '#f4f4f0',
      topSpd: 344
    },
    {
      id: 'p919_lemans',
      num: 'NO. 19',
      name: 'Porsche 919 Hybrid',
      sub: '2015 LE MANS LMP1-H · COVER CAR',
      kind: '919',
      paint: 0xf5f5f3,
      rim: 0x18181b,
      caliper: 0xf4d03f,
      stripe: '#0c0d10',
      accent: '#dc2626',
      swatch: '#ffffff',
      topSpd: 356
    },
    {
      id: 'gt17_red',
      num: 'NO. 17',
      name: 'Porsche 911 GT · Salzburg',
      sub: 'REAL 3D GLB · GUARDS RED',
      kind: 'glb',
      paint: 0xd41432,
      rim: 0xd9dde4,
      caliper: 0xf4d03f,
      stripe: '#ffffff',
      accent: '#f4d03f',
      swatch: '#d41432',
      topSpd: 346
    },
    {
      id: 'gt18_black',
      num: 'NO. 18',
      name: 'Porsche 911 GT · OCTANE',
      sub: 'REAL 3D GLB · JET CARBON',
      kind: 'glb',
      paint: 0x1e222a,
      rim: 0xd4af5a,
      caliper: 0xf4d03f,
      stripe: '#f4d03f',
      accent: '#f4d03f',
      swatch: '#1e222a',
      topSpd: 348
    }
  ];

  const LAPS_INFO = [
    { name: 'STUTTGART-ZUFFENHAUSEN', fog: 0x171b23, light: 0xf8fafc },
    { name: 'AUTOBAHN TWILIGHT', fog: 0x261a1e, light: 0xffe4c4 },
    { name: 'PETERSEN NIGHT RUN', fog: 0x0b0f18, light: 0xbae6fd }
  ];

  function resolveAsset(relPath) {
    try { return new URL(relPath, document.baseURI || window.location.href).href; }
    catch { return relPath; }
  }

  function cleanCarLabel(car) {
    const s = String(car || 'NO. 19 PORSCHE');
    if (/rosso|f-?919/i.test(s)) return 'NO. 17 PORSCHE';
    if (/carbon\s*stealth/i.test(s)) return 'NO. 18 PORSCHE';
    return s;
  }

  function trackCurveAt(s) {
    const a = s * 0.0022;
    return Math.sin(a) * 0.72 + Math.sin(a * 2.3 + 1.1) * 0.36;
  }

  function makeAsphaltTex(THREE) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = '#20232a';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const v = 26 + Math.floor(Math.random() * 24);
      g.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = (y / 64) % 2 === 0 ? '#dc2626' : '#f4f4f2';
      g.fillRect(0, y, 22, 64);
      g.fillRect(490, y, 22, 64);
    }
    g.fillStyle = 'rgba(244,244,242,0.9)';
    g.fillRect(28, 0, 6, 512);
    g.fillRect(478, 0, 6, 512);
    g.fillStyle = 'rgba(244,208,63,0.75)';
    [142, 256, 370].forEach((lx) => {
      g.fillRect(lx - 3, 24, 6, 170);
      g.fillRect(lx - 3, 280, 6, 170);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 22);
    tex.anisotropy = 4;
    return tex;
  }

  function makeBannerTex(THREE, text, sub, accent = '#f4d03f') {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 192;
    const g = cv.getContext('2d');
    g.fillStyle = '#0d0f14';
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = accent;
    g.fillRect(0, 0, 1024, 10);
    g.fillRect(0, 182, 1024, 10);
    g.fillStyle = '#ffffff';
    g.font = '900 72px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 512, 82);
    g.fillStyle = accent;
    g.font = '700 26px ui-monospace, monospace';
    g.fillText(sub, 512, 146);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function makeLiveryDecal(THREE, numStr, bg = '#f4f4f2', fg = '#0c0d10', accent = '#dc2626') {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
    g.fillStyle = fg; g.fillRect(42, 0, 64, 512); g.fillRect(406, 0, 64, 512);
    g.fillStyle = accent; g.fillRect(114, 0, 18, 512); g.fillRect(380, 0, 18, 512);
    g.fillStyle = '#ffffff'; g.fillRect(166, 160, 180, 180);
    g.strokeStyle = '#0c0d10'; g.lineWidth = 10; g.strokeRect(166, 160, 180, 180);
    g.fillStyle = '#0c0d10'; g.font = '900 112px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(numStr.replace(/\D/g, '') || '19', 256, 256);
    g.fillStyle = fg; g.font = '900 32px ui-monospace, monospace';
    g.fillText('PORSCHE', 256, 78);
    g.fillText('NITROUS', 256, 434);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function makeShadowTex(THREE) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 128, 12, 64, 128, 62);
    gr.addColorStop(0, 'rgba(0,0,0,.82)');
    gr.addColorStop(0.65, 'rgba(0,0,0,.38)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 256);
    return new THREE.CanvasTexture(cv);
  }

  function attachNitroFlames(THREE, parent, y, z, spread) {
    const flames = [];
    [-spread, spread].forEach((fx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 1.55, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92 })
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(fx, y, z + 0.68);
      cone.visible = false;
      cone.add(new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 1.0, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      ));
      parent.add(cone);
      flames.push(cone);
    });
    return flames;
  }

  // Sculpted 2015 Le Mans-winning No. 19 Porsche 919 Hybrid LMP1-H 3D prototype
  function buildPorsche919(THREE, spec, shadowTex) {
    const root = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: spec.paint, metalness: 0.16, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.05
    });
    const liveryMat = new THREE.MeshPhysicalMaterial({
      map: makeLiveryDecal(THREE, spec.num, '#f5f5f3', '#0c0d10', spec.accent),
      metalness: 0.12, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.06
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.34, metalness: 0.58 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.06, metalness: 0.85, clearcoat: 1.0 });
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rim, metalness: 0.88, roughness: 0.24 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88 });
    const calMat = new THREE.MeshStandardMaterial({ color: spec.caliper, roughness: 0.25, metalness: 0.5 });

    if (shadowTex) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.75, 5.4),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      root.add(sh);
    }

    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.12, 4.7), carbonMat);
    floor.position.set(0, 0.16, 0);
    root.add(floor);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 4.2), liveryMat);
    nose.position.set(0, 0.42, 0.08);
    root.add(nose);

    [-0.79, 0.79].forEach((fx) => {
      const fPod = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 1.88), paintMat);
      fPod.position.set(fx, 0.50, -1.28);
      root.add(fPod);
      const fDome = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.55, 16), paintMat);
      fDome.rotation.z = Math.PI / 2;
      fDome.position.set(fx, 0.52, -1.54);
      root.add(fDome);
      const rPod = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.62, 2.0), paintMat);
      rPod.position.set(fx, 0.52, 1.24);
      root.add(rPod);
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.40, 1.56), carbonMat);
      side.position.set(fx * 0.96, 0.38, -0.02);
      root.add(side);
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.19), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hl.position.set(fx, 0.65, -2.24);
      hl.rotation.y = Math.PI;
      root.add(hl);
    });

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.76, 22, 14), glassMat);
    canopy.scale.set(0.86, 0.68, 1.66);
    canopy.position.set(0, 0.76, -0.18);
    root.add(canopy);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 1.06), paintMat);
    roofCap.position.set(0, 1.15, -0.05);
    root.add(roofCap);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.58, 1.9), paintMat);
    fin.position.set(0, 0.96, 1.18);
    root.add(fin);
    const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 1.9), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    finTrim.position.set(0, 1.24, 1.18);
    root.add(finTrim);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.46), carbonMat);
    wing.position.set(0, 1.09, 2.08);
    wing.rotation.x = 0.16;
    root.add(wing);
    [-1.03, 1.03].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.66), paintMat);
      ep.position.set(ex, 0.88, 2.02);
      root.add(ep);
    });

    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.085, 0.06), new THREE.MeshBasicMaterial({ color: 0xff222a }));
    tl.position.set(0, 0.62, 2.26);
    root.add(tl);
    const rainLed = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.06), new THREE.MeshBasicMaterial({ color: 0xff3b3e }));
    rainLed.position.set(0, 0.34, 2.34);
    root.add(rainLed);

    const wheels = [];
    [[-0.93, -1.45], [0.93, -1.45], [-0.95, 1.42], [0.95, 1.42]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.33, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.37, 8), calMat);
      nut.rotation.z = Math.PI / 2;
      wg.add(tire, rim, nut);
      wg.position.set(wx, 0.35, wz);
      root.add(wg);
      wheels.push(wg);
    });

    const flames = attachNitroFlames(THREE, root, 0.30, 2.38, 0.28);
    return { group: root, wheels, flames, taillight: tl };
  }

  // Clone & repaint real self-hosted CC-BY-SA-4.0 Porsche 911 Carrera 4S .glb
  function buildPorscheFromGlb(THREE, baseScene, spec, shadowTex, addGtWing = true) {
    const root = new THREE.Group();
    if (shadowTex) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.7, 5.3),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      root.add(sh);
    }

    const clone = baseScene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz); box.getCenter(ctr);
    const maxDim = Math.max(sz.x, sz.y, sz.z) || 1;
    const scale = 4.72 / maxDim;
    clone.scale.setScalar(scale);
    clone.position.set(-ctr.x * scale, -box.min.y * scale, -ctr.z * scale);

    const pivot = new THREE.Group();
    pivot.add(clone);
    pivot.rotation.y = Math.PI;
    root.add(pivot);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: spec.paint,
      metalness: spec.id === 'gt18_black' ? 0.52 : 0.22,
      roughness: spec.id === 'gt18_black' ? 0.18 : 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1522,
      metalness: 0.3,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rim, metalness: 0.92, roughness: 0.22 });
    const calMat = new THREE.MeshStandardMaterial({ color: spec.caliper, metalness: 0.45, roughness: 0.24 });

    const wheels = [];
    clone.traverse((node) => {
      if (node.name && /^Cylinder\.?\d+$/.test(node.name)) wheels.push(node);
      if (!node.isMesh) return;
      const mName = (node.material && node.material.name) || '';
      const nName = node.name || '';
      if (/^paint$/i.test(mName)) {
        node.material = paintMat;
      } else if (/^window$|^glass$/i.test(mName)) {
        node.material = glassMat;
      } else if (/^Cylinder\.?\d+_0$/i.test(nName)) {
        node.material = rimMat;
      } else if (/^Cylinder\.?\d+_3$/i.test(nName)) {
        node.material = calMat;
      } else if (node.material && node.material.transmission > 0) {
        const copy = node.material.clone();
        copy.transmission = 0; copy.transparent = true; copy.opacity = 0.55;
        node.material = copy;
      }
    });

    let tl = null;
    if (addGtWing) {
      const carbon = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.28, metalness: 0.62 });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.055, 0.34), carbon);
      wing.position.set(0, 1.2, 2.0);
      wing.rotation.x = 0.14;
      root.add(wing);
      [-0.52, 0.52].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.18), carbon);
        strut.position.set(sx, 1.03, 1.93);
        root.add(strut);
      });
      [-0.98, 0.98].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.25, 0.4), new THREE.MeshStandardMaterial({ color: spec.accent }));
        ep.position.set(ex, 1.2, 2.0);
        root.add(ep);
      });
      tl = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0xff1e26 }));
      tl.position.set(0, 0.72, 2.23);
      root.add(tl);
    }

    const flames = attachNitroFlames(THREE, root, 0.28, 2.28, 0.24);
    return { group: root, wheels, flames, taillight: tl };
  }

  let cachedPorscheGlb = null;
  let porscheGlbPromise = null;
  function loadPorscheGlb(threeKit) {
    if (cachedPorscheGlb) return Promise.resolve(cachedPorscheGlb);
    if (porscheGlbPromise) return porscheGlbPromise;
    porscheGlbPromise = new Promise((resolve) => {
      try {
        const draco = new threeKit.DRACOLoader();
        draco.setDecoderPath(resolveAsset('assets/models/draco/'));
        const loader = new threeKit.GLTFLoader();
        loader.setDRACOLoader(draco);
        loader.load(
          resolveAsset('assets/models/porsche-911.glb'),
          (gltf) => { cachedPorscheGlb = gltf.scene; resolve(cachedPorscheGlb); },
          undefined,
          (err) => { console.warn('[mg-nitrous] GLB fallback to sculpted 919 Hybrid:', err); resolve(null); }
        );
      } catch { resolve(null); }
    });
    return porscheGlbPromise;
  }

  function loadLeaderboard() {
    try {
      const a = JSON.parse(localStorage.getItem(LB_KEY) || '[]');
      if (!Array.isArray(a)) return [];
      let dirty = false;
      const cleaned = a.slice(0, 6).map((r) => {
        const nextCar = cleanCarLabel(r && r.car);
        if (r && r.car !== nextCar) dirty = true;
        return { ...r, car: nextCar };
      });
      if (dirty) localStorage.setItem(LB_KEY, JSON.stringify(cleaned));
      return cleaned;
    } catch { return []; }
  }
  function saveLeaderboard(entry) {
    const list = loadLeaderboard();
    list.push({ ...entry, car: cleanCarLabel(entry.car) });
    list.sort((a, b) => a.ms - b.ms);
    const trimmed = list.slice(0, 6);
    try { localStorage.setItem(LB_KEY, JSON.stringify(trimmed)); } catch {}
    hub.refreshLauncherBests();
    return trimmed;
  }

  hub.register('nitrous', {
    page: 'dontoliver',
    theme: 'nitrous',
    desktopOnly: false,
    title: 'NITROUS GARAGE',
    subtitle: 'ENGINEERED ON THE ROAD · PORSCHE 919 / 911 GT · 3 LAPS',
    backLabel: 'BACK TO ROOM',
    loadingLabel: 'OPENING THE GARAGE · LOADING 3D PORSCHE...',
    backdrop: SHARE_IMG,
    modes: [
      { id: 'race', label: '3-Lap Garage Race' },
      { id: 'showroom', label: '360° Porsche Showroom' }
    ],
    async mount(ctx) {
      const { viewport, threeKit, setLoaderText, hideLoader, close } = ctx;
      const initDrv = (hub.getUsername() || 'DON_19').toUpperCase().slice(0, 14);

      viewport.innerHTML = `
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-layer-ui">
          <div class="mg-hud-top" data-n="race-hud" hidden>
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill"><small>POS</small><strong data-n="pos">P6 / 6</strong></div>
              <div class="mg-stat-pill"><small>LAP</small><strong data-n="lap">1 / 3</strong></div>
              <div class="mg-stat-pill"><small>SECTOR</small><strong data-n="sector" style="font-size:12px">STUTTGART</strong></div>
              <div class="mg-stat-pill"><small>TIME</small><strong data-n="time">00:00.00</strong></div>
            </div>
            <div class="mg-hud-cluster">
              <div class="mg-stat-pill" data-n="draft-pill" style="border-color:#38bdf8;color:#7dd3fc" hidden><small>SLIPSTREAM</small><strong>+18 KM/H</strong></div>
              <button class="mg-back-btn" type="button" data-n="cam-btn">CAM: CHASE [C]</button>
            </div>
          </div>

          <div class="mg-dt-lights" data-n="lights" hidden><strong>3</strong></div>

          <div class="mg-dt-tacho" data-n="tacho" hidden>
            <div class="mg-dt-tacho__spd">
              <strong data-n="spd">0</strong>
              <span class="mg-dt-tacho__gear" data-n="gear">N</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:9px;opacity:.72;margin-top:2px">
              <span>KM/H</span><span data-n="psi">1050 PSI</span>
            </div>
            <div class="mg-dt-bar mg-dt-bar--rpm"><i data-n="rpm-bar"></i></div>
            <div class="mg-dt-bar mg-dt-bar--n2o"><i data-n="n2o-bar"></i></div>
          </div>

          <div class="mg-dt-pedals" data-n="pedals" hidden>
            <button class="mg-dt-pedal" type="button" data-n="left">← LEFT</button>
            <button class="mg-dt-pedal mg-dt-pedal--n2o" type="button" data-n="n2o">⚡ N₂O</button>
            <button class="mg-dt-pedal" type="button" data-n="right">RIGHT →</button>
          </div>

          <div class="mg-foot-hint" data-n="hint">Drag to spin 360° · Scroll to zoom 3D Porsche · Choose spec &amp; press START RACE</div>
        </div>

        <div class="mg-dt-hero-title" data-n="hero-title" style="top:12px">
          <span class="mg-dt-hero-title__n">
            <svg viewBox="0 0 862 911" width="11" height="12" aria-hidden="true"><polygon fill="#f4d03f" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>
            STUTTGART-ZUFFENHAUSEN · DONTOLIVER.COM/PAGES/GARAGE
          </span>
          <h2 data-n="ov-title">NITROUS</h2>
          <p data-n="ov-sub">ENGINEERED ON THE ROAD · DRAG TO SPIN 3D PORSCHE · FINISH 3 LAPS TO UNLOCK BONUS TRACKS</p>
        </div>

        <div class="mg-screen mg-screen--showroom" data-n="screen" style="background:none;backdrop-filter:none">
          <div class="mg-dt-console">
            <div class="mg-dt-unlock" data-n="unlock" hidden>
              <span>★ BONUS TRACKS UNLOCKED: <strong>OKINAWA</strong> (FT. ROY BLAIR) &amp; <strong>ORCHID</strong> (W/ TAME IMPALA)</span>
              <a class="mg-dt-start mg-dt-start--ghost" style="height:30px;padding:0 12px;font-size:10px" href="https://dontoliver.com/pages/garage" target="_blank" rel="noopener noreferrer">OFFICIAL GARAGE ↗</a>
            </div>
            <div class="mg-dt-cars" data-n="cars"></div>
            <div class="mg-dt-form" data-n="form">
              <input class="mg-dt-input" data-n="username" type="text" maxlength="16" value="${hub.escHtml(initDrv)}" placeholder="USERNAME" aria-label="Driver username" />
              <button class="mg-dt-start" data-n="start" type="button">START RACE</button>
              <button class="mg-dt-start mg-dt-start--ghost" data-n="open-lb" type="button">🏆 TOP 10</button>
              <button class="mg-dt-start mg-dt-start--ghost" data-n="back" type="button">BACK TO ROOM</button>
            </div>
            <div class="mg-dt-lb" data-n="lb"></div>
            <div class="mg-dt-credit">
              3D Porsche 911 Carrera 4S model by Karol Miklas (CC BY-SA 4.0) · 100% Porsche fan tribute
            </div>
          </div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-n="${k}"]`);

      const raceHud = q('race-hud'), draftPill = q('draft-pill');
      const posEl = q('pos'), lapEl = q('lap'), sectorEl = q('sector'), timeEl = q('time');
      const tachoEl = q('tacho'), spdEl = q('spd'), gearEl = q('gear'), psiEl = q('psi');
      const rpmBar = q('rpm-bar'), n2oBar = q('n2o-bar');
      const lightsEl = q('lights'), pedalsEl = q('pedals'), hintEl = q('hint');
      const screenEl = q('screen'), heroTitleEl = q('hero-title');
      const ovTitle = q('ov-title'), ovSub = q('ov-sub'), unlockEl = q('unlock');
      const carsEl = q('cars'), formEl = q('form'), userInput = q('username');
      const startBtn = q('start'), openLbBtn = q('open-lb'), backBtn = q('back'), lbEl = q('lb'), camBtn = q('cam-btn');

      userInput.addEventListener('change', () => hub.setUsername(userInput.value));
      openLbBtn.addEventListener('click', () => hub.openLeaderboard());

      let selectedIdx = 0;
      let mode = ctx.mode || 'race';

      // Build Porsche selector cards (all 4 specs are authentic Porsches)
      PORSCHE_SPECS.forEach((sp, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mg-dt-car' + (i === selectedIdx ? ' is-active' : '');
        b.innerHTML = `
          <div class="mg-dt-car__top"><span>${sp.num}</span><i class="dt-swatch-dot" style="background:${sp.swatch}"></i></div>
          <strong>${sp.name}</strong>
          <small>${sp.sub}</small>
        `;
        b.addEventListener('click', () => {
          selectedIdx = i;
          carsEl.querySelectorAll('.mg-dt-car').forEach((x, xi) => x.classList.toggle('is-active', xi === i));
          rebuildPlayerCar();
          if (window.NitrousSFX && typeof window.NitrousSFX.tick === 'function') {
            try { window.NitrousSFX.tick(); } catch {}
          }
        });
        carsEl.appendChild(b);
      });

      async function renderLeaderboard() {
        const db = window.__giArcadeDB;
        if (db && db.isConfigured()) {
          const res = await db.fetchTopScores('nitrous', 'race', 5);
          if (res.source === 'supabase' && res.rows.length) {
            lbEl.innerHTML = `<span style="color:#86efac">● GLOBAL</span>` + res.rows.map((r, i) =>
              `<span>#${i + 1} <strong>${hub.escHtml(r.username)}</strong> · ${hub.formatTime(r.time_ms)} (${hub.escHtml(cleanCarLabel(r.meta && r.meta.car))})</span>`
            ).join('');
            return;
          }
        }
        const lb = loadLeaderboard();
        if (!lb.length) {
          lbEl.innerHTML = '<span>NO TIMES YET — COMPLETE 3 LAPS TO RECORD YOUR PORSCHE RUN</span>';
          return;
        }
        lbEl.innerHTML = lb.slice(0, 4).map((r, i) =>
          `<span>#${i + 1} <strong>${hub.escHtml(r.name || 'DON_19')}</strong> · ${hub.formatTime(r.ms)} (${hub.escHtml(cleanCarLabel(r.car))})</span>`
        ).join('');
      }
      renderLeaderboard();

      // ── Three.js r160 Real PBR Showroom & Curved 3D Highway ────────────────
      const THREE = threeKit && threeKit.THREE;
      let glbScene = null;
      if (threeKit) {
        setLoaderText('DECOMPRESSING 3D PORSCHE 911 GLB...');
        glbScene = await loadPorscheGlb(threeKit);
      }

      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: false, toneMapping: true, exposure: 1.38, maxDpr: 1.3 }) : null;
      let scene = null, camera = null, envRT = null, shadowTex = null;
      let showroomGroup = null, turntable = null, trackGroup = null;
      let playerRig = null, roadTex = null, roadSegs = [], gantries = [], lightPoles = [], nitroPickups = [], rivals = [];
      let underGlow = null;

      const SEG_COUNT = 52;
      const SEG_LEN = 3.8;
      const LAP_LEN = 1150;
      const TOTAL_LEN = LAP_LEN * 3;

      if (renderer && THREE) {
        // Hide flat backdrop when live WebGL 3D showroom is active!
        const bgHost = document.getElementById('mg-theater-backdrop');
        if (bgHost) bgHost.style.opacity = '0';

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x161920);
        scene.fog = new THREE.FogExp2(0x161920, 0.0072);

        if (threeKit.RoomEnvironment) {
          const pmrem = new THREE.PMREMGenerator(renderer);
          envRT = pmrem.fromScene(new threeKit.RoomEnvironment(), 0.03);
          scene.environment = envRT.texture;
          pmrem.dispose();
        }
        shadowTex = makeShadowTex(THREE);

        camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 320);
        camera.position.set(4.5, 1.85, 5.1);
        camera.lookAt(0, 0.48, 0);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x262a34, 1.35));
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
        keyLight.position.set(9, 16, 11);
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.4);
        fillLight.position.set(-11, 10, -8);
        scene.add(fillLight);
        const goldRim = new THREE.PointLight(0xf4d03f, 4.2, 30);
        goldRim.position.set(-6.5, 4.2, -5.5);
        scene.add(goldRim);

        // ── Stuttgart Porsche Museum Showroom Turntable ──────────────────────
        showroomGroup = new THREE.Group();
        const concFloor = new THREE.Mesh(
          new THREE.CircleGeometry(38, 48),
          new THREE.MeshStandardMaterial({ color: 0x232730, roughness: 0.24, metalness: 0.58 })
        );
        concFloor.rotation.x = -Math.PI / 2;
        showroomGroup.add(concFloor);

        turntable = new THREE.Mesh(
          new THREE.CylinderGeometry(3.65, 3.82, 0.1, 48),
          new THREE.MeshStandardMaterial({ color: 0x121419, roughness: 0.12, metalness: 0.85 })
        );
        turntable.position.y = 0.05;
        showroomGroup.add(turntable);

        const ttRing = new THREE.Mesh(
          new THREE.RingGeometry(3.66, 3.8, 64),
          new THREE.MeshBasicMaterial({ color: 0xf4d03f, side: THREE.DoubleSide })
        );
        ttRing.rotation.x = -Math.PI / 2;
        ttRing.position.y = 0.105;
        showroomGroup.add(ttRing);

        // Overhead Porsche Museum softbox LED ceiling banks
        for (let i = -2; i <= 2; i++) {
          const bar = new THREE.Mesh(
            new THREE.PlaneGeometry(1.15, 14),
            new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfff8dc : 0xf8fafc, side: THREE.DoubleSide })
          );
          bar.rotation.x = Math.PI / 2;
          bar.position.set(i * 3.0, 5.8, 0);
          showroomGroup.add(bar);
        }
        // Circular cyclorama gantry banners
        const wallSign = new THREE.Mesh(
          new THREE.PlaneGeometry(20, 3.8),
          new THREE.MeshBasicMaterial({ map: makeBannerTex(THREE, 'P O R S C H E   G A R A G E', 'NO. 19 · 919 HYBRID & 911 GT · STUTTGART') })
        );
        wallSign.position.set(0, 3.1, -13);
        showroomGroup.add(wallSign);
        scene.add(showroomGroup);

        // ── Curved 3D Racing Highway ─────────────────────────────────────────
        trackGroup = new THREE.Group();
        trackGroup.visible = false;
        roadTex = makeAsphaltTex(THREE);
        const segGeo = new THREE.PlaneGeometry(16.5, SEG_LEN + 0.16);
        segGeo.rotateX(-Math.PI / 2);
        const segMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.28, metalness: 0.3 });
        const barrierGeo = new THREE.BoxGeometry(0.46, 0.92, SEG_LEN + 0.12);
        const barrierMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.45, metalness: 0.4 });
        const railGlowMat = new THREE.MeshBasicMaterial({ color: 0xf4d03f });
        const railGeo = new THREE.BoxGeometry(0.08, 0.12, SEG_LEN + 0.12);
        for (let i = 0; i < SEG_COUNT; i++) {
          const sg = new THREE.Group();
          sg.add(new THREE.Mesh(segGeo, segMat));
          const bl = new THREE.Mesh(barrierGeo, barrierMat); bl.position.set(-8.5, 0.46, 0);
          const br = new THREE.Mesh(barrierGeo, barrierMat); br.position.set(8.5, 0.46, 0);
          sg.add(bl, br);
          if (i % 3 === 0) {
            const gl = new THREE.Mesh(railGeo, railGlowMat); gl.position.set(-8.24, 0.72, 0);
            const gr = new THREE.Mesh(railGeo, railGlowMat); gr.position.set(8.24, 0.72, 0);
            sg.add(gl, gr);
          }
          trackGroup.add(sg);
          roadSegs.push(sg);
        }

        const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.7, roughness: 0.35 });
        const lampGeo = new THREE.BoxGeometry(1.7, 0.18, 0.45);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
        for (let i = 0; i < 14; i++) {
          const pg = new THREE.Group();
          [-9.1, 9.1].forEach((side) => {
            const p = new THREE.Mesh(poleGeo, poleMat); p.position.set(side, 3.8, 0);
            const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(side * 0.85, 7.5, 0);
            pg.add(p, l);
          });
          pg.userData = { d: i * 18 };
          trackGroup.add(pg);
          lightPoles.push(pg);
        }

        const bannerTexts = [
          ['N I T R O U S', 'ENGINEERED ON THE ROAD · DON TOLIVER', '#f4d03f'],
          ['PORSCHE 919 HYBRID', '2015 LE MANS WINNER · NO. 19', '#dc2626'],
          ['DONNWAY & CO', 'STUTTGART-ZUFFENHAUSEN // CACTUS JACK', '#38bdf8']
        ];
        for (let i = 0; i < 3; i++) {
          const [bt, bs, bc] = bannerTexts[i];
          const gg = new THREE.Group();
          const pl = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 0.6), poleMat); pl.position.set(-9.4, 4.1, 0);
          const pr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 0.6), poleMat); pr.position.set(9.4, 4.1, 0);
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(19.4, 2.7, 0.4),
            new THREE.MeshBasicMaterial({ map: makeBannerTex(THREE, bt, bs, bc) })
          );
          board.position.set(0, 6.8, 0);
          gg.add(pl, pr, board);
          gg.userData = { d: 45 + i * 72 };
          trackGroup.add(gg);
          gantries.push(gg);
        }

        const tankGeo = new THREE.CylinderGeometry(0.36, 0.36, 1.25, 12);
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.25, roughness: 0.14, metalness: 0.8 });
        for (let i = 0; i < 5; i++) {
          const m = new THREE.Mesh(tankGeo, tankMat);
          m.rotation.z = 0.25;
          m.userData = { d: 85 + i * 110, x: (Math.random() - 0.5) * 9.5 };
          trackGroup.add(m);
          nitroPickups.push(m);
        }

        const rivalSpecs = [
          { num: '17', paint: 0xd41432, rim: 0xd9dde4, caliper: 0xf4d03f, accent: '#ffffff', hex: '#ef4444', spd: 262, lane: -3.6, d: 28 },
          { num: '18', paint: 0x1e222a, rim: 0xd4af5a, caliper: 0xf4d03f, accent: '#f4d03f', hex: '#94a3b8', spd: 274, lane: 3.4, d: 68 },
          { num: '02', paint: 0xe2e8f0, rim: 0x18181b, caliper: 0xdc2626, accent: '#dc2626', hex: '#e2e8f0', spd: 283, lane: -1.4, d: 120 },
          { num: '91', paint: 0x2563eb, rim: 0xffffff, caliper: 0xf4d03f, accent: '#38bdf8', hex: '#60a5fa', spd: 291, lane: 2.2, d: 184 },
          { num: '01', paint: 0xf4d03f, rim: 0x111111, caliper: 0xdc2626, accent: '#111111', hex: '#fde047', spd: 299, lane: -4.2, d: 248 }
        ];
        rivalSpecs.forEach((rs) => {
          const rig = buildPorsche919(THREE, rs, shadowTex);
          rig.group.userData = { ...rs, baseSpd: rs.spd, x: rs.lane, tgtX: rs.lane, swapT: 2 + Math.random() * 3 };
          trackGroup.add(rig.group);
          rivals.push(rig);
        });

        const skirt = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ color: 0x0c0e14 }));
        skirt.rotation.x = -Math.PI / 2;
        skirt.position.set(0, -0.06, -90);
        trackGroup.add(skirt);

        scene.add(trackGroup);
        underGlow = new THREE.PointLight(0x38bdf8, 0, 14);
        scene.add(underGlow);
      } else {
        // Fallback rival state objects if WebGL unavailable
        rivals = [
          { num: '17', hex: '#ef4444', baseSpd: 262, x: -3.6, tgtX: -3.6, d: 28, swapT: 3 },
          { num: '18', hex: '#94a3b8', baseSpd: 274, x: 3.4, tgtX: 3.4, d: 68, swapT: 3 },
          { num: '02', hex: '#e2e8f0', baseSpd: 283, x: -1.4, tgtX: -1.4, d: 120, swapT: 3 },
          { num: '91', hex: '#60a5fa', baseSpd: 291, x: 2.2, tgtX: 2.2, d: 184, swapT: 3 },
          { num: '01', hex: '#fde047', baseSpd: 299, x: -4.2, tgtX: -4.2, d: 248, swapT: 3 }
        ].map((rs) => ({ group: { userData: rs, position: { set() {} }, visible: true }, wheels: [] }));
        nitroPickups = [0, 1, 2, 3, 4].map((i) => ({ userData: { d: 85 + i * 110, x: (i - 2) * 2.2 }, visible: true, position: { set() {} }, rotation: { y: 0 } }));
      }

      function rebuildPlayerCar() {
        if (!THREE || !scene) return;
        if (playerRig && playerRig.group) scene.remove(playerRig.group);
        const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];
        if (spec.kind === 'glb' && glbScene) {
          playerRig = buildPorscheFromGlb(THREE, glbScene, spec, shadowTex, true);
        } else {
          playerRig = buildPorsche919(THREE, spec, shadowTex);
        }
        playerRig.group.position.set(0, phase === 'showroom' || phase === 'finish' ? 0.10 : 0, 0);
        scene.add(playerRig.group);
      }

      // ── Porsche Boxer / Hybrid Engine Audio Synth ──────────────────────────
      let engOsc1 = null, engOsc2 = null, engGain = null, engFilter = null;
      function startEngineAudio() {
        stopEngineAudio();
        const ac = hub.getAudioCtx();
        if (!ac) return;
        try {
          engOsc1 = ac.createOscillator(); engOsc2 = ac.createOscillator();
          engFilter = ac.createBiquadFilter(); engGain = ac.createGain();
          engOsc1.type = 'sawtooth'; engOsc2.type = 'triangle';
          engFilter.type = 'lowpass'; engFilter.frequency.value = 320;
          engGain.gain.value = 0.0001;
          engOsc1.connect(engFilter); engOsc2.connect(engFilter);
          engFilter.connect(engGain).connect(ac.destination);
          engOsc1.start(); engOsc2.start();
        } catch {}
      }
      function updateEngineAudio(speedKmh, boosting, active) {
        if (!engOsc1 || !engGain || !engFilter) return;
        const ac = hub.getAudioCtx();
        if (!ac || !active || !hub.isSfxOn()) { engGain.gain.value = 0.0001; return; }
        const gear = Math.min(7, Math.max(1, Math.floor(speedKmh / 52) + 1));
        const rpmFrac = ((speedKmh % 52) / 52) * 0.65 + (gear / 7) * 0.35;
        const f = 58 + rpmFrac * 185 + (boosting ? 44 : 0);
        engOsc1.frequency.setTargetAtTime(f, ac.currentTime, 0.05);
        engOsc2.frequency.setTargetAtTime(f * 1.5, ac.currentTime, 0.05);
        engFilter.frequency.setTargetAtTime(280 + rpmFrac * 1150 + (boosting ? 800 : 0), ac.currentTime, 0.06);
        engGain.gain.setTargetAtTime(0.032 + (boosting ? 0.025 : 0), ac.currentTime, 0.06);
      }
      function stopEngineAudio() {
        try { engOsc1 && engOsc1.stop(); } catch {}
        try { engOsc2 && engOsc2.stop(); } catch {}
        engOsc1 = engOsc2 = engGain = engFilter = null;
      }

      // ── Race State ─────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let phase = 'showroom';
      let destroyed = false, rafId = 0, lastTs = performance.now(), elapsed = 0;

      let orbitYaw = 0.68, orbitZoom = 5.6, orbitDragging = false, orbitLastX = 0;
      let camMode = 0;
      const CAM_NAMES = ['CHASE', 'LOW AERO', 'WIDE GT'];

      let dist = 0, speedKmh = 0, carX = 0, steerVel = 0, nitro = 100, boostCooldownVoice = 0;
      let raceMs = 0, countdownT = 0, lastLapIdx = 0, hitFlash = 0, slipstreaming = false;
      const driftSparks = [];
      const keys = Object.create(null);
      const touch = { left: false, right: false, n2o: false };

      rebuildPlayerCar();
      hideLoader();

      function setShowroomUI(isPureShowroom) {
        phase = 'showroom';
        window.__giDtRaceRunning = false;
        stopEngineAudio();
        if (showroomGroup) showroomGroup.visible = true;
        if (trackGroup) trackGroup.visible = false;
        if (scene) {
          scene.background.setHex(0x161920);
          scene.fog.color.setHex(0x161920);
          scene.fog.density = 0.0072;
        }
        rebuildPlayerCar();
        raceHud.hidden = true;
        tachoEl.hidden = true;
        pedalsEl.hidden = true;
        lightsEl.hidden = true;
        screenEl.hidden = false;
        heroTitleEl.hidden = false;
        formEl.hidden = isPureShowroom;
        lbEl.hidden = isPureShowroom;
        hintEl.textContent = isPureShowroom
          ? '360° Porsche Showroom · Drag to spin · Scroll to zoom · Click car cards below to repaint live!'
          : 'Drag to spin 3D Porsche · Scroll to zoom · Steer: A/D or ←→ · Brake: S/↓ · N₂O: SPACE/SHIFT · Cam: C';
      }

      function startRace() {
        const cleanDrv = hub.setUsername(userInput.value || 'DON_19');
        userInput.value = cleanDrv.toUpperCase();
        mode = 'race';
        ctx.setActiveTab('race');
        phase = 'countdown';
        window.__giDtRaceRunning = true;
        dist = 0; speedKmh = 0; carX = 0; steerVel = 0; nitro = 100; raceMs = 0; countdownT = 2.4; lastLapIdx = 0;
        lastCdNum = 4;
        unlockEl.hidden = true;

        const starts = [24, 52, 86, 128, 174];
        rivals.forEach((r, i) => {
          r.group.userData.d = starts[i];
          r.group.userData.x = i % 2 === 0 ? -3.4 : 3.4;
          r.group.userData.tgtX = r.group.userData.x;
        });
        nitroPickups.forEach((m, i) => {
          m.userData.d = 110 + i * 165;
          m.userData.x = (Math.random() - 0.5) * 9.5;
          m.visible = true;
        });

        if (showroomGroup) showroomGroup.visible = false;
        if (trackGroup) trackGroup.visible = true;
        rebuildPlayerCar();
        if (playerRig) {
          playerRig.group.position.set(0, 0, 0);
          playerRig.group.rotation.set(0, 0, 0);
        }

        screenEl.hidden = true;
        heroTitleEl.hidden = true;
        raceHud.hidden = false;
        tachoEl.hidden = false;
        pedalsEl.hidden = false;
        lightsEl.hidden = false;
        draftPill.hidden = true;
        sectorEl.textContent = LAPS_INFO[0].name;
        hintEl.textContent = 'A/D or ←→ steer · S/↓ brake · SPACE/SHIFT N₂O (+ NITROUS voice) · Tail rivals to SLIPSTREAM · C cam';
        startEngineAudio();
        hub.playTone(440, 0.14, 'triangle', 0.09);
      }

      function finishRace() {
        phase = 'finish';
        window.__giDtRaceRunning = false;
        stopEngineAudio();
        const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];
        const drv = (hub.setUsername(userInput.value || 'DON_19')).toUpperCase();
        const placed = 1 + rivals.filter((r) => r.group.userData.d > dist).length;
        const carTag = `${spec.num} PORSCHE`;
        saveLeaderboard({ name: drv, ms: raceMs, car: carTag, pos: placed });
        // Submit to Supabase Global Leaderboard!
        const pts = Math.max(100, Math.round(60000000 / Math.max(15000, raceMs)));
        hub.recordScore('nitrous', 'race', pts, {
          username: drv,
          timeMs: Math.round(raceMs),
          meta: { car: `${spec.num} ${spec.name}`, pos: placed }
        }).then(() => renderLeaderboard());

        if (window.NitrousSFX && typeof window.NitrousSFX.tag === 'function') {
          try { window.NitrousSFX.tag(0.85); } catch {}
        }

        raceHud.hidden = true;
        tachoEl.hidden = true;
        pedalsEl.hidden = true;
        lightsEl.hidden = true;
        if (showroomGroup) showroomGroup.visible = true;
        if (trackGroup) trackGroup.visible = false;
        rebuildPlayerCar();
        ovTitle.textContent = `FINISH · P${placed}`;
        ovSub.textContent = `${drv} · ${hub.formatTime(raceMs)} · ${spec.name.toUpperCase()} · BONUS TRACKS UNLOCKED`;
        unlockEl.hidden = false;
        formEl.hidden = false;
        lbEl.hidden = false;
        startBtn.textContent = 'RACE AGAIN';
        screenEl.hidden = false;
        heroTitleEl.hidden = false;
      }

      startBtn.addEventListener('click', startRace);
      backBtn.addEventListener('click', close);
      camBtn.addEventListener('click', () => {
        camMode = (camMode + 1) % CAM_NAMES.length;
        camBtn.textContent = `CAM: ${CAM_NAMES[camMode]} [C]`;
      });

      function bindPedal(el, prop) {
        const down = (e) => { e.preventDefault(); touch[prop] = true; el.classList.add('is-down'); };
        const up = () => { touch[prop] = false; el.classList.remove('is-down'); };
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('pointerleave', up);
      }
      bindPedal(q('left'), 'left');
      bindPedal(q('right'), 'right');
      bindPedal(q('n2o'), 'n2o');

      const onPtrDown = (e) => {
        if (e.target.closest('button, input, a, .mg-dt-console, .mg-lb-drawer')) return;
        if (phase === 'showroom' || phase === 'finish') {
          orbitDragging = true; orbitLastX = e.clientX;
        }
      };
      const onPtrMove = (e) => {
        if (!orbitDragging) return;
        orbitYaw -= (e.clientX - orbitLastX) * 0.0085;
        orbitLastX = e.clientX;
      };
      const onPtrUp = () => { orbitDragging = false; };
      const onWheel = (e) => {
        if (phase === 'showroom' || phase === 'finish') {
          orbitZoom = Math.max(4.0, Math.min(8.6, orbitZoom + e.deltaY * 0.0025));
        }
      };

      const onKeyDown = (e) => {
        if (e.target && e.target.tagName === 'INPUT') {
          if (e.key === 'Enter' && e.target === userInput) startRace();
          return;
        }
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k) && (phase === 'racing' || phase === 'countdown')) {
          e.preventDefault();
        }
        if (k === 'c' && !e.repeat && phase === 'racing') {
          camMode = (camMode + 1) % CAM_NAMES.length;
          camBtn.textContent = `CAM: ${CAM_NAMES[camMode]} [C]`;
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };

      viewport.addEventListener('pointerdown', onPtrDown);
      viewport.addEventListener('wheel', onWheel, { passive: true });
      window.addEventListener('pointermove', onPtrMove);
      window.addEventListener('pointerup', onPtrUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 1.3);
        cfx.width = Math.round(W * dpr);
        cfx.height = Math.round(H * dpr);
        fx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (renderer && camera) {
          renderer.setSize(W, H, false);
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
        }
      }
      window.addEventListener('resize', resize);
      resize();
      if (mode === 'showroom') setShowroomUI(true);

      // Draw race mini progress bar at top-center of FX layer
      function drawProgressBar() {
        const bw = Math.min(340, W * 0.42), bh = 6;
        const bx = (W - bw) / 2, by = 68;
        fx.fillStyle = 'rgba(0,0,0,.62)';
        fx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
        fx.fillStyle = 'rgba(255,255,255,.18)';
        fx.fillRect(bx, by, bw, bh);
        // Lap tick markers
        fx.fillStyle = 'rgba(255,255,255,.45)';
        fx.fillRect(bx + bw / 3, by - 3, 2, bh + 6);
        fx.fillRect(bx + (bw * 2) / 3, by - 3, 2, bh + 6);
        // Rivals dots
        rivals.forEach((r) => {
          const f = Math.max(0, Math.min(1, r.group.userData.d / TOTAL_LEN));
          fx.fillStyle = r.group.userData.hex || '#94a3b8';
          fx.beginPath(); fx.arc(bx + f * bw, by + bh / 2, 3.5, 0, Math.PI * 2); fx.fill();
        });
        // Player Porsche gold marker
        const pf = Math.max(0, Math.min(1, dist / TOTAL_LEN));
        fx.fillStyle = '#f4d03f';
        fx.fillRect(bx, by, pf * bw, bh);
        fx.beginPath(); fx.arc(bx + pf * bw, by + bh / 2, 5.5, 0, Math.PI * 2); fx.fill();
        fx.strokeStyle = '#000'; fx.lineWidth = 1.5; fx.stroke();
      }

      // Guaranteed pseudo-3D Canvas fallback (runs ONLY if WebGL is unavailable!)
      function drawFallbackRace(spec, boosting, steerInput) {
        const hor = H * 0.44;
        const sky = fx.createLinearGradient(0, 0, 0, hor);
        sky.addColorStop(0, '#0a0d14'); sky.addColorStop(1, '#232836');
        fx.fillStyle = sky; fx.fillRect(0, 0, W, hor);
        fx.fillStyle = '#0e1016'; fx.fillRect(0, hor, W, H - hor);
        if (phase === 'showroom' || phase === 'finish') {
          // Draw lit concrete turntable + Porsche silhouette
          const cx = W * 0.5, cy = H * 0.46;
          fx.strokeStyle = '#f4d03f'; fx.lineWidth = 3;
          fx.beginPath(); fx.ellipse(cx, cy + 44, 190, 42, 0, 0, Math.PI * 2); fx.stroke();
          fx.fillStyle = spec.swatch;
          fx.beginPath(); fx.roundRect(cx - 125, cy - 16, 250, 52, 22); fx.fill();
          fx.fillStyle = '#0b1018';
          fx.beginPath(); fx.roundRect(cx - 65, cy - 42, 130, 34, 16); fx.fill();
          fx.fillStyle = '#111'; fx.fillRect(cx - 110, cy + 28, 42, 22); fx.fillRect(cx + 68, cy + 28, 42, 22);
          fx.fillStyle = '#f4d03f'; fx.font = '800 13px monospace'; fx.textAlign = 'center';
          fx.fillText(`${spec.num} · ${spec.name.toUpperCase()} (2D FALLBACK — ENABLE WEBGL FOR 3D GLB)`, cx, cy + 88);
          return;
        }
        const curveNow = trackCurveAt(dist);
        for (let i = 34; i >= 1; i--) {
          const t1 = i / 34, t2 = (i - 1) / 34;
          const y1 = hor + (H - hor) * Math.pow(t1, 1.55);
          const y2 = hor + (H - hor) * Math.pow(t2, 1.55);
          const w1 = W * (0.04 + t1 * 0.62), w2 = W * (0.04 + t2 * 0.62);
          const cx1 = W * 0.5 + curveNow * Math.pow(1 - t1, 2) * W * 0.24 - carX * t1 * 26;
          const cx2 = W * 0.5 + curveNow * Math.pow(1 - t2, 2) * W * 0.24 - carX * t2 * 26;
          const stripe = Math.floor(dist * 0.22 + i) % 2 === 0;
          fx.fillStyle = stripe ? '#242832' : '#1d2028';
          fx.beginPath();
          fx.moveTo(cx2 - w2, y2); fx.lineTo(cx2 + w2, y2); fx.lineTo(cx1 + w1, y1); fx.lineTo(cx1 - w1, y1);
          fx.closePath(); fx.fill();
          fx.fillStyle = stripe ? '#dc2626' : '#f4f4f2';
          fx.fillRect(cx1 - w1 - 8 * t1, y2, 10 * t1, Math.max(2, y1 - y2));
          fx.fillRect(cx1 + w1 - 2 * t1, y2, 10 * t1, Math.max(2, y1 - y2));
        }
        // Player Porsche rear chase view
        const px = W * 0.5 + steerInput * 16, py = H * 0.78;
        fx.fillStyle = spec.swatch;
        fx.beginPath(); fx.roundRect(px - 68, py - 24, 136, 46, 12); fx.fill();
        fx.fillStyle = '#ff1e26'; fx.fillRect(px - 56, py - 6, 112, 7);
        if (boosting) {
          fx.fillStyle = '#7dd3fc';
          fx.beginPath(); fx.arc(px - 22, py + 24, 11, 0, Math.PI * 2); fx.arc(px + 22, py + 24, 11, 0, Math.PI * 2); fx.fill();
        }
      }

      // ── 60 FPS Main Loop ───────────────────────────────────────────────────
      let lastCdNum = 4;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        elapsed += dt;
        boostCooldownVoice = Math.max(0, boostCooldownVoice - dt);
        hitFlash = Math.max(0, hitFlash - dt * 3);

        fx.clearRect(0, 0, W, H);
        const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];

        if (phase === 'showroom' || phase === 'finish') {
          if (!orbitDragging) orbitYaw += dt * 0.30;
          if (camera) {
            const rad = (W < 640 ? orbitZoom * 1.24 : orbitZoom);
            camera.fov += (44 - camera.fov) * 0.08;
            camera.updateProjectionMatrix();
            camera.position.set(Math.sin(orbitYaw) * rad, 1.72, Math.cos(orbitYaw) * rad);
            // Aim slightly lower so Porsche sits cleanly centered above the bottom selector console!
            camera.lookAt(0, 0.32, 0);
          }
          if (playerRig) {
            playerRig.group.position.set(0, 0.10, 0);
            playerRig.group.rotation.set(0, 0, 0);
            playerRig.flames.forEach((f) => { f.visible = false; });
          }
          if (underGlow) underGlow.intensity = 0;
          if (!renderer) drawFallbackRace(spec, false, 0);

        } else if (phase === 'countdown' || phase === 'racing') {
          const steerL = keys['a'] || keys['arrowleft'] || touch.left;
          const steerR = keys['d'] || keys['arrowright'] || touch.right;
          const braking = keys['s'] || keys['arrowdown'];
          const wantBoost = keys[' '] || keys['shift'] || keys['n'] || touch.n2o;
          const steerInput = (steerR ? 1 : 0) - (steerL ? 1 : 0);
          let boosting = false;

          if (phase === 'countdown') {
            countdownT -= dt;
            const n = Math.ceil(countdownT);
            if (n !== lastCdNum && n >= 1 && n <= 3) {
              lastCdNum = n;
              hub.playTone(520, 0.14, 'triangle', 0.1);
            }
            lightsEl.querySelector('strong').textContent = countdownT > 0.2 ? String(Math.max(1, n)) : 'GO!';
            lightsEl.querySelector('strong').style.color = countdownT > 0.2 ? '#f4d03f' : '#4ade80';
            if (countdownT <= 0) {
              phase = 'racing';
              hub.playTone(880, 0.28, 'triangle', 0.14);
              setTimeout(() => { if (phase === 'racing') lightsEl.hidden = true; }, 450);
            }
            if (camera) {
              camera.position.set(0, 2.25, 6.4);
              camera.lookAt(0, 0.9, -22);
            }
            updateEngineAudio(68, false, true);
          } else {
            raceMs += dt * 1000;
            boosting = wantBoost && nitro > 2;
            if (boosting) {
              nitro = Math.max(0, nitro - 28 * dt);
              if (boostCooldownVoice <= 0) {
                boostCooldownVoice = 2.6;
                if (hub.isSfxOn() && window.NitrousSFX) {
                  try {
                    if (typeof window.NitrousSFX.tag === 'function') window.NitrousSFX.tag(0.75);
                    if (typeof window.NitrousSFX.blastStart === 'function') window.NitrousSFX.blastStart(0.45);
                  } catch {}
                }
              }
            } else {
              nitro = Math.min(100, nitro + (slipstreaming ? 14 : 8) * dt);
            }

            const maxSpd = spec.topSpd + (boosting ? 68 : 0) + (slipstreaming ? 18 : 0);
            if (braking) speedKmh = Math.max(40, speedKmh - 190 * dt);
            else speedKmh += (maxSpd - speedKmh) * (boosting ? 2.5 : 0.92) * dt;

            const curCurve = trackCurveAt(dist);
            steerVel += (steerInput * 13.8 - curCurve * (speedKmh / 148) - steerVel * 7.6) * dt;
            carX += steerVel * dt;
            if (Math.abs(carX) > 6.5) {
              carX = Math.sign(carX) * 6.5;
              speedKmh *= 0.985;
              steerVel *= -0.22;
              for (let k = 0; k < 2; k++) {
                driftSparks.push({ x: W * 0.5 + Math.sign(carX) * 90, y: H * 0.78, vx: -Math.sign(carX) * (80 + Math.random() * 140), vy: -40 - Math.random() * 80, life: 1 });
              }
            } else if (Math.abs(steerInput) > 0 && speedKmh > 250 && Math.random() < 0.35) {
              driftSparks.push({ x: W * 0.5 + (Math.random() - 0.5) * 90, y: H * 0.82, vx: -steerInput * 90 + (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 50, life: 0.7 });
            }

            const metersPerSec = (speedKmh / 3.6) * 0.94;
            dist += metersPerSec * dt;

            const lapIdx = Math.min(2, Math.floor(dist / LAP_LEN));
            if (lapIdx !== lastLapIdx) {
              lastLapIdx = lapIdx;
              sectorEl.textContent = LAPS_INFO[lapIdx].name;
              hub.playTone(740, 0.22, 'sine', 0.12, 980);
              hub.spawnPop(uiLayer, W * 0.5, H * 0.28, `LAP ${lapIdx + 1} · ${LAPS_INFO[lapIdx].name}`, '#f4d03f', 24);
            }
            if (scene) {
              const tgtHex = LAPS_INFO[lapIdx].fog;
              scene.background.lerp(new THREE.Color(tgtHex), 0.03);
              scene.fog.color.lerp(new THREE.Color(tgtHex), 0.03);
            }

            if (playerRig) {
              playerRig.group.position.set(carX, 0, 0);
              playerRig.group.rotation.y = -steerInput * 0.095;
              playerRig.group.rotation.z = steerInput * 0.035;
              const spin = metersPerSec * dt * 2.2;
              playerRig.wheels.forEach((w) => { w.rotation.x -= spin; });
              playerRig.flames.forEach((f) => {
                f.visible = boosting;
                if (boosting) f.scale.set(1, 0.85 + Math.random() * 0.9, 1);
              });
            }
            if (underGlow) {
              underGlow.position.set(carX, 0.55, 2.8);
              underGlow.intensity = boosting ? 6.0 : (slipstreaming ? 2.5 : 0);
            }

            const curveNow = trackCurveAt(dist);
            if (roadTex) roadTex.offset.y = (dist * 0.12) % 1;
            const projectTrack = (relD, lateralX) => {
              const t = Math.max(0, relD / 160);
              return { x: lateralX + curveNow * t * t * 34, y: Math.sin((dist + relD) * 0.012) * t * 3.6, z: -relD };
            };
            if (renderer) {
              for (let i = 0; i < SEG_COUNT; i++) {
                const z = 8 - i * SEG_LEN;
                const t = Math.max(0, -z / 160);
                roadSegs[i].position.set(curveNow * t * t * 34, Math.sin((dist - z) * 0.012) * t * 3.6, z);
                roadSegs[i].rotation.y = -curveNow * t * 0.28;
              }
              lightPoles.forEach((pg) => {
                const rel = ((pg.userData.d - dist) % 252 + 252) % 252 - 14;
                const p = projectTrack(rel, 0);
                pg.position.set(p.x, p.y, p.z);
                pg.visible = rel > -12 && rel < 190;
              });
              gantries.forEach((gg) => {
                const rel = ((gg.userData.d - dist) % 216 + 216) % 216 - 16;
                const p = projectTrack(rel, 0);
                gg.position.set(p.x, p.y, p.z);
                gg.visible = rel > -14 && rel < 195;
              });
            }

            nitroPickups.forEach((m) => {
              const rel = m.userData.d - dist;
              if (rel < -10) {
                m.userData.d = dist + 140 + Math.random() * 140;
                m.userData.x = (Math.random() - 0.5) * 9.5;
                m.visible = true;
              }
              const p = projectTrack(rel, m.userData.x);
              m.position.set(p.x, p.y + 0.85 + Math.sin(elapsed * 4 + m.userData.d) * 0.2, p.z);
              m.rotation.y = elapsed * 2.8;
              if (m.visible && Math.abs(rel) < 2.9 && Math.abs(m.userData.x - carX) < 1.9) {
                m.visible = false;
                nitro = Math.min(100, nitro + 44);
                hub.playTone(680, 0.16, 'sine', 0.11, 1080);
                hub.spawnPop(uiLayer, W * 0.5, H * 0.62, '+44% N₂O!', '#7dd3fc', 20);
              }
            });

            let aheadCount = 0;
            slipstreaming = false;
            rivals.forEach((r) => {
              const u = r.group.userData;
              const gap = dist - u.d;
              const aiSpd = u.baseSpd + Math.max(-22, Math.min(34, gap * 0.18));
              u.d += (aiSpd / 3.6) * 0.94 * dt;
              u.swapT -= dt;
              if (u.swapT <= 0) {
                u.tgtX = (Math.random() - 0.5) * 9.8;
                u.swapT = 2.6 + Math.random() * 3.2;
              }
              u.x += (u.tgtX - u.x) * Math.min(1, 1.8 * dt);
              const rel = u.d - dist;
              if (rel > 0) aheadCount++;
              if (rel > 5 && rel < 22 && Math.abs(u.x - carX) < 1.65) slipstreaming = true;

              const vis = rel > -12 && rel < 185;
              r.group.visible = vis;
              if (vis && renderer) {
                const p = projectTrack(rel, u.x);
                r.group.position.set(p.x, p.y, p.z);
                r.wheels.forEach((w) => { w.rotation.x -= (aiSpd / 3.6) * dt * 2.1; });
              }
              if (Math.abs(rel) < 3.9 && Math.abs(u.x - carX) < 1.95) {
                const push = carX >= u.x ? 1 : -1;
                carX += push * 0.65;
                u.x -= push * 0.5;
                speedKmh = Math.max(85, speedKmh * 0.87);
                hitFlash = 0.55;
                hub.playTone(120, 0.16, 'sawtooth', 0.12, 50);
              }
            });
            draftPill.hidden = !slipstreaming;

            if (camera) {
              const tgtFov = (camMode === 1 ? 66 : 54) + (speedKmh / 380) * 18 + (boosting ? 11 : 0);
              camera.fov += (tgtFov - camera.fov) * 0.08;
              camera.updateProjectionMatrix();
              if (camMode === 0) {
                camera.position.set(carX * 0.72 + curveNow * 0.35, 2.25, 6.4 - (boosting ? 0.55 : 0));
                camera.lookAt(carX * 0.45 + curveNow * 2.8, 0.9, -22);
              } else if (camMode === 1) {
                camera.position.set(carX, 1.08, -1.6);
                camera.lookAt(carX + curveNow * 4.5, 0.85, -36);
              } else {
                camera.position.set(carX * 0.55, 3.6, 8.8);
                camera.lookAt(carX * 0.3 + curveNow * 3.5, 0.8, -26);
              }
            }

            const gear = Math.min(7, Math.max(1, Math.floor(speedKmh / 52) + 1));
            posEl.textContent = `P${aheadCount + 1} / 6`;
            lapEl.textContent = `${lapIdx + 1} / 3`;
            timeEl.textContent = hub.formatTime(raceMs);
            spdEl.textContent = String(Math.round(speedKmh));
            gearEl.textContent = String(gear);
            psiEl.textContent = `${Math.round(nitro * 10.5)} PSI`;
            rpmBar.style.width = `${Math.min(100, ((speedKmh % 52) / 52) * 70 + 28)}%`;
            n2oBar.style.width = `${Math.round(nitro)}%`;
            updateEngineAudio(speedKmh, boosting, true);

            if (!renderer) drawFallbackRace(spec, boosting, steerInput);
            drawProgressBar();

            // Corner turn cue arrow when approaching strong curve
            if (Math.abs(curveNow) > 0.55) {
              fx.fillStyle = 'rgba(244,208,63,.86)';
              fx.font = '900 26px ui-monospace, monospace';
              fx.textAlign = 'center';
              fx.fillText(curveNow > 0 ? '▸▸▸' : '◂◂◂', W * 0.5, 114);
            }

            // Drift / barrier sparks
            for (let i = driftSparks.length - 1; i >= 0; i--) {
              const s = driftSparks[i];
              s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.life -= dt * 3;
              if (s.life <= 0) { driftSparks.splice(i, 1); continue; }
              fx.globalAlpha = s.life;
              fx.fillStyle = '#fde047';
              fx.fillRect(s.x, s.y, 4, 3);
            }
            fx.globalAlpha = 1;

            if (boosting || speedKmh > 305) {
              fx.strokeStyle = boosting ? 'rgba(125,211,252,.38)' : 'rgba(255,255,255,.14)';
              fx.lineWidth = boosting ? 2.2 : 1.2;
              for (let i = 0; i < (boosting ? 18 : 8); i++) {
                const a = (i / 18) * Math.PI * 2 + elapsed * 7;
                fx.beginPath();
                fx.moveTo(W / 2 + Math.cos(a) * W * 0.32, H * 0.46 + Math.sin(a) * H * 0.28);
                fx.lineTo(W / 2 + Math.cos(a) * W * 0.68, H * 0.46 + Math.sin(a) * H * 0.65);
                fx.stroke();
              }
            }
            if (hitFlash > 0) {
              fx.fillStyle = `rgba(244,208,63,${hitFlash * 0.26})`;
              fx.fillRect(0, 0, W, H);
            }

            if (dist >= TOTAL_LEN) finishRace();
          }
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      rafId = requestAnimationFrame(tick);

      return {
        setMode(next) {
          mode = next;
          setShowroomUI(next === 'showroom');
        },
        pause() {
          if (phase === 'racing' || phase === 'countdown') setShowroomUI(false);
        },
        destroy() {
          destroyed = true;
          window.__giDtRaceRunning = false;
          cancelAnimationFrame(rafId);
          stopEngineAudio();
          const bgHost = document.getElementById('mg-theater-backdrop');
          if (bgHost) bgHost.style.opacity = '';
          viewport.removeEventListener('pointerdown', onPtrDown);
          viewport.removeEventListener('wheel', onWheel);
          window.removeEventListener('pointermove', onPtrMove);
          window.removeEventListener('pointerup', onPtrUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          if (envRT) { try { envRT.dispose(); } catch {} }
          if (shadowTex) { try { shadowTex.dispose(); } catch {} }
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
