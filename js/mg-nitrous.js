/* ============================================================================
   js/mg-nitrous.js — #dontoliver NITROUS 3D Porsche Garage Race (PR #56)
   Authentic full-page Three.js r160 WebGL replica of dontoliver.com/pages/garage
   100% PORSCHE EXCLUSIVE GARAGE
     - Loads REAL self-hosted CC-BY-SA-4.0 Porsche 911 Carrera 4S 3D PBR .glb
       by Karol Miklas (assets/models/porsche-911.glb, Draco + WebP) w/ GT3 aero
     - PLUS custom sculpted 2015 Le Mans-winning No. 19 Porsche 919 Hybrid LMP1-H
       prototype (the exact NITROUS album cover car!)
     - Live 360° interactive Stuttgart Porsche Museum showroom turntable on launch
     - 3-Lap curved 3D spline highway: Stuttgart -> Autobahn -> Petersen Night
     - Official dontoliver.com "NITROUS" voice boost MP3 & N₂O hiss (NitrousSFX)
     - Completes to unlock OKINAWA (ft. Roy Blair) & ORCHID (w/ Tame Impala)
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
      paint: 0xf2f2ef,
      rim: 0x16171a,
      caliper: 0xdc2626,
      stripe: '#111214',
      accent: '#dc2626',
      swatch: '#f2f2ef',
      topSpd: 342
    },
    {
      id: 'p919_lemans',
      num: 'NO. 19',
      name: 'Porsche 919 Hybrid',
      sub: '2015 LE MANS LMP1-H · COVER CAR',
      kind: '919',
      paint: 0xf4f4f2,
      rim: 0x18181b,
      caliper: 0xf4d03f,
      stripe: '#0c0d10',
      accent: '#dc2626',
      swatch: '#ffffff',
      topSpd: 354
    },
    {
      id: 'gt17_red',
      num: 'NO. 17',
      name: 'Porsche 911 GT · Salzburg',
      sub: 'REAL 3D GLB · GUARDS RED',
      kind: 'glb',
      paint: 0xc8102e,
      rim: 0xd4d7dd,
      caliper: 0xf4d03f,
      stripe: '#ffffff',
      accent: '#f4d03f',
      swatch: '#c8102e',
      topSpd: 344
    },
    {
      id: 'gt18_black',
      num: 'NO. 18',
      name: 'Porsche 911 GT · OCTANE',
      sub: 'REAL 3D GLB · JET CARBON',
      kind: 'glb',
      paint: 0x14161a,
      rim: 0xb8964c,
      caliper: 0xf4d03f,
      stripe: '#f4d03f',
      accent: '#f4d03f',
      swatch: '#181a1f',
      topSpd: 346
    }
  ];

  const LAPS_INFO = [
    { name: 'STUTTGART-ZUFFENHAUSEN', fog: 0x121418, sky: '#181b22', light: 0xf8fafc, banner: 'PORSCHEPLATZ · STUTTGART' },
    { name: 'AUTOBAHN TWILIGHT', fog: 0x1b1518, sky: '#24181e', light: 0xffe4c4, banner: 'ENGINEERED ON THE ROAD' },
    { name: 'PETERSEN NIGHT RUN', fog: 0x090b10, sky: '#090b12', light: 0xbae6fd, banner: 'FINAL LAP · NITROUS 12/4' }
  ];

  // Deterministic track curvature function f(zDist) -> lateral curve rate & hill slope
  function trackCurveAt(s) {
    const a = s * 0.0022;
    return Math.sin(a) * 0.72 + Math.sin(a * 2.3 + 1.1) * 0.36;
  }

  // Generate crisp procedural asphalt canvas texture (tire marks, dashed centerline, Porsche red/white apex curbs)
  function makeAsphaltTex(THREE) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = '#1b1d22';
    g.fillRect(0, 0, 512, 512);
    // Fine wet-concrete aggregate grain
    for (let i = 0; i < 6500; i++) {
      const v = 22 + Math.floor(Math.random() * 24);
      g.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Red & white Le Mans Porsche curbs on outer edges
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = (y / 64) % 2 === 0 ? '#dc2626' : '#f4f4f2';
      g.fillRect(0, y, 22, 64);
      g.fillRect(490, y, 22, 64);
    }
    // White edge lines
    g.fillStyle = 'rgba(244,244,242,0.85)';
    g.fillRect(28, 0, 6, 512);
    g.fillRect(478, 0, 6, 512);
    // 3 dashed lane dividers (4-lane autobahn)
    g.fillStyle = 'rgba(244,208,63,0.65)';
    [142, 256, 370].forEach((lx) => {
      g.fillRect(lx - 3, 24, 6, 170);
      g.fillRect(lx - 3, 280, 6, 170);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 24);
    tex.anisotropy = 8;
    return tex;
  }

  // Generate crisp overhead gantry sign texture (NITROUS / ENGINEERED ON THE ROAD / 919 HYBRID)
  function makeBannerTex(THREE, text, sub, accent = '#f4d03f') {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 192;
    const g = cv.getContext('2d');
    g.fillStyle = '#0c0d10';
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = accent;
    g.fillRect(0, 0, 1024, 10);
    g.fillRect(0, 182, 1024, 10);
    g.fillStyle = '#ffffff';
    g.font = '900 72px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 512, 82);
    g.fillStyle = accent;
    g.font = '700 26px ui-monospace, monospace';
    g.fillText(sub, 512, 146);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  // Generate Porsche racing number plate decal (#19 / #17 / #18 + NITROUS)
  function makeLiveryDecal(THREE, numStr, bg = '#f4f4f2', fg = '#0c0d10', accent = '#dc2626') {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 512);
    // Iconic 2015 Porsche 919 Hybrid black/red longitudinal graphic
    g.fillStyle = fg;
    g.fillRect(42, 0, 64, 512);
    g.fillRect(406, 0, 64, 512);
    g.fillStyle = accent;
    g.fillRect(114, 0, 18, 512);
    g.fillRect(380, 0, 18, 512);
    // White number roundel box
    g.fillStyle = '#ffffff';
    g.fillRect(166, 160, 180, 180);
    g.strokeStyle = '#0c0d10';
    g.lineWidth = 10;
    g.strokeRect(166, 160, 180, 180);
    g.fillStyle = '#0c0d10';
    g.font = '900 112px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(numStr.replace(/\D/g, '') || '19', 256, 256);
    g.fillStyle = fg;
    g.font = '900 32px ui-monospace, monospace';
    g.fillText('PORSCHE', 256, 78);
    g.fillText('NITROUS', 256, 434);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  // Build sculpted 2015 Le Mans-winning No. 19 Porsche 919 Hybrid LMP1-H 3D chassis!
  function buildPorsche919(THREE, spec) {
    const root = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: spec.paint, metalness: 0.18, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.06
    });
    const liveryTex = makeLiveryDecal(THREE, spec.num, '#f4f4f2', '#0c0d10', spec.accent);
    const liveryMat = new THREE.MeshPhysicalMaterial({
      map: liveryTex, metalness: 0.14, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x141519, roughness: 0.34, metalness: 0.58 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1018, roughness: 0.08, metalness: 0.9, clearcoat: 1.0 });
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rim, metalness: 0.88, roughness: 0.28 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.88 });
    const calMat = new THREE.MeshStandardMaterial({ color: spec.caliper, roughness: 0.28, metalness: 0.5 });

    // Low carbon floor & front LMP1 splitter
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 4.68), carbonMat);
    floor.position.set(0, 0.16, 0);
    root.add(floor);

    // Sculpted front nose tub (livery decal on top!)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.36, 4.18), liveryMat);
    nose.position.set(0, 0.42, 0.08);
    root.add(nose);

    // Tall signature Porsche 919 Hybrid left & right front/rear aero fender pods
    [-0.78, 0.78].forEach((fx) => {
      const fPod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 1.85), paintMat);
      fPod.position.set(fx, 0.50, -1.28);
      root.add(fPod);
      // Rounded front arch dome
      const fDome = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.54, 16), paintMat);
      fDome.rotation.z = Math.PI / 2;
      fDome.position.set(fx, 0.52, -1.52);
      root.add(fDome);
      // Rear haunch pod
      const rPod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 1.98), paintMat);
      rPod.position.set(fx, 0.52, 1.24);
      root.add(rPod);
      // Sidepod channel
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.40, 1.55), carbonMat);
      side.position.set(fx * 0.96, 0.38, -0.02);
      root.add(side);
      // Quad-point Porsche Matrix LED headlamps
      const hl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.18),
        new THREE.MeshBasicMaterial({ color: 0xf8fcff })
      );
      hl.position.set(fx, 0.64, -2.22);
      hl.rotation.y = Math.PI;
      root.add(hl);
    });

    // Teardrop closed LMP1 cockpit canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.76, 24, 16), glassMat);
    canopy.scale.set(0.86, 0.68, 1.65);
    canopy.position.set(0, 0.76, -0.18);
    root.add(canopy);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 1.05), paintMat);
    roofCap.position.set(0, 1.15, -0.05);
    root.add(roofCap);

    // Iconic Le Mans LMP1-H dorsal shark-fin stabilizer (with red stripe!)
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.58, 1.88), paintMat);
    fin.position.set(0, 0.96, 1.18);
    root.add(fin);
    const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 1.88), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    finTrim.position.set(0, 1.24, 1.18);
    root.add(finTrim);

    // Full-width dual-plane carbon rear wing + endplates
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.07, 0.44), carbonMat);
    wing.position.set(0, 1.08, 2.08);
    wing.rotation.x = 0.16;
    root.add(wing);
    [-1.02, 1.02].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.64), paintMat);
      ep.position.set(ex, 0.88, 2.02);
      root.add(ep);
    });

    // Full-width glowing crimson rear taillight bar + rain LED
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.075, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xff1e26 })
    );
    tl.position.set(0, 0.62, 2.26);
    root.add(tl);
    const rainLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.06), new THREE.MeshBasicMaterial({ color: 0xff3b3e }));
    rainLed.position.set(0, 0.34, 2.34);
    root.add(rainLed);

    // 4 spinning center-lock racing wheels w/ glowing brake calipers
    const wheels = [];
    [[-0.92, -1.45], [0.92, -1.45], [-0.94, 1.42], [0.94, 1.42]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.32, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.33, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8), calMat);
      nut.rotation.z = Math.PI / 2;
      wg.add(tire, rim, nut);
      wg.position.set(wx, 0.35, wz);
      root.add(wg);
      wheels.push(wg);
    });

    const flames = attachNitroFlames(THREE, root, 0.30, 2.38, 0.28);
    return { group: root, wheels, flames, taillight: tl };
  }

  // Attach twin blue-white N₂O exhaust jets to any Porsche chassis
  function attachNitroFlames(THREE, parent, y, z, spread) {
    const flames = [];
    [-spread, spread].forEach((fx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 1.45, 10),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92 })
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(fx, y, z + 0.65);
      cone.visible = false;
      const core = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.95, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      cone.add(core);
      parent.add(cone);
      flames.push(cone);
    });
    return flames;
  }

  // Clone & configure our REAL self-hosted CC-BY-SA-4.0 Porsche 911 Carrera 4S .glb!
  function buildPorscheFromGlb(THREE, baseScene, spec, addGtWing = true) {
    const root = new THREE.Group();
    const clone = baseScene.clone(true);

    // Normalize scale & align nose facing -Z (away from chase camera!)
    const box = new THREE.Box3().setFromObject(clone);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const maxDim = Math.max(sz.x, sz.y, sz.z) || 1;
    const scale = 4.65 / maxDim;
    clone.scale.setScalar(scale);
    clone.position.set(-ctr.x * scale, -box.min.y * scale, -ctr.z * scale);
    // In Or1van/Porshe-website config: rotY = 0 faces +Z (toward camera), so Math.PI faces -Z down the road!
    const pivot = new THREE.Group();
    pivot.add(clone);
    pivot.rotation.y = Math.PI;
    root.add(pivot);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: spec.paint,
      metalness: spec.id === 'gt18_black' ? 0.55 : 0.22,
      roughness: spec.id === 'gt18_black' ? 0.22 : 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1018,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rim, metalness: 0.92, roughness: 0.24 });
    const calMat = new THREE.MeshStandardMaterial({ color: spec.caliper, metalness: 0.45, roughness: 0.26 });

    const wheels = [];
    clone.traverse((node) => {
      if (node.name && /^Cylinder\.?\d+$/.test(node.name)) {
        wheels.push(node);
      }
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
        // Disable multi-pass WebGL transmission for rock-solid 60 FPS!
        const copy = node.material.clone();
        copy.transmission = 0;
        copy.transparent = true;
        copy.opacity = 0.55;
        node.material = copy;
      }
    });

    // Optional GT3 RS Carbon Swan-Neck Rear Wing + glowing taillight bar + twin N₂O exhaust jets!
    let tl = null;
    if (addGtWing) {
      const carbon = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.3, metalness: 0.6 });
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.055, 0.32), carbon);
      wing.position.set(0, 1.18, 1.98);
      wing.rotation.x = 0.14;
      root.add(wing);
      [-0.52, 0.52].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.18), carbon);
        strut.position.set(sx, 1.02, 1.92);
        root.add(strut);
      });
      [-0.96, 0.96].forEach((ex) => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: spec.accent }));
        ep.position.set(ex, 1.18, 1.98);
        root.add(ep);
      });
      tl = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.045, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xff1e26 })
      );
      tl.position.set(0, 0.72, 2.22);
      root.add(tl);
    }

    const flames = attachNitroFlames(THREE, root, 0.28, 2.26, 0.24);
    return { group: root, wheels, flames, taillight: tl };
  }

  // Cached GLB asset loader (loads self-hosted assets/models/porsche-911.glb ONCE!)
  let cachedPorscheGlb = null;
  let porscheGlbPromise = null;
  function loadPorscheGlb(threeKit) {
    if (cachedPorscheGlb) return Promise.resolve(cachedPorscheGlb);
    if (porscheGlbPromise) return porscheGlbPromise;
    porscheGlbPromise = new Promise((resolve) => {
      try {
        const draco = new threeKit.DRACOLoader();
        draco.setDecoderPath('assets/models/draco/');
        const loader = new threeKit.GLTFLoader();
        loader.setDRACOLoader(draco);
        loader.load(
          'assets/models/porsche-911.glb',
          (gltf) => {
            cachedPorscheGlb = gltf.scene;
            resolve(cachedPorscheGlb);
          },
          undefined,
          (err) => {
            console.warn('[mg-nitrous] GLB fallback to sculpted 919 Hybrid:', err);
            resolve(null);
          }
        );
      } catch {
        resolve(null);
      }
    });
    return porscheGlbPromise;
  }

  function loadLeaderboard() {
    try {
      const a = JSON.parse(localStorage.getItem(LB_KEY) || '[]');
      return Array.isArray(a) ? a.slice(0, 6) : [];
    } catch { return []; }
  }
  function saveLeaderboard(entry) {
    const list = loadLeaderboard();
    list.push(entry);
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
              <button class="mg-back-btn" type="button" data-n="cam-btn">CAM: CHASE [C]</button>
            </div>
          </div>

          <div class="mg-dt-lights" data-n="lights" hidden><strong>3</strong></div>

          <div class="mg-dt-tacho" data-n="tacho" hidden>
            <div class="mg-dt-tacho__spd">
              <strong data-n="spd">0</strong>
              <span class="mg-dt-tacho__gear" data-n="gear">N</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:9px;opacity:.68;margin-top:2px">
              <span>KM/H</span><span data-n="psi">980 PSI</span>
            </div>
            <div class="mg-dt-bar mg-dt-bar--rpm"><i data-n="rpm-bar"></i></div>
            <div class="mg-dt-bar mg-dt-bar--n2o"><i data-n="n2o-bar"></i></div>
          </div>

          <div class="mg-dt-pedals" data-n="pedals" hidden>
            <button class="mg-dt-pedal" type="button" data-n="left">← LEFT</button>
            <button class="mg-dt-pedal mg-dt-pedal--n2o" type="button" data-n="n2o">⚡ N₂O</button>
            <button class="mg-dt-pedal" type="button" data-n="right">RIGHT →</button>
          </div>

          <div class="mg-foot-hint" data-n="hint">Drag horizontally to orbit 360° around the real 3D Porsche · Select spec &amp; press START RACE</div>
        </div>

        <div class="mg-dt-hero-title" data-n="hero-title">
          <span class="mg-dt-hero-title__n">
            <svg viewBox="0 0 862 911" width="11" height="12" aria-hidden="true"><polygon fill="#f4d03f" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>
            STUTTGART-ZUFFENHAUSEN · DONTOLIVER.COM/PAGES/GARAGE
          </span>
          <h2 data-n="ov-title">NITROUS</h2>
          <p data-n="ov-sub">ENGINEERED ON THE ROAD · DRAG TO SPIN 3D PORSCHE · FINISH 3 LAPS TO UNLOCK BONUS TRACKS</p>
        </div>

        <div class="mg-screen mg-screen--showroom" data-n="screen">
          <div class="mg-dt-console">
            <div class="mg-dt-unlock" data-n="unlock" hidden>
              <span>★ BONUS TRACKS UNLOCKED: <strong>OKINAWA</strong> (FT. ROY BLAIR) &amp; <strong>ORCHID</strong> (W/ TAME IMPALA)</span>
              <a class="mg-dt-start mg-dt-start--ghost" style="height:30px;padding:0 12px;font-size:10px" href="https://dontoliver.com/pages/garage" target="_blank" rel="noopener noreferrer">OFFICIAL GARAGE ↗</a>
            </div>
            <div class="mg-dt-cars" data-n="cars"></div>
            <div class="mg-dt-form" data-n="form">
              <input class="mg-dt-input" data-n="username" type="text" maxlength="12" value="DON_19" placeholder="USERNAME" aria-label="Driver username" />
              <button class="mg-dt-start" data-n="start" type="button">START RACE</button>
              <button class="mg-dt-start mg-dt-start--ghost" data-n="back" type="button">BACK TO ROOM</button>
            </div>
            <div class="mg-dt-lb" data-n="lb"></div>
            <div class="mg-dt-credit">
              3D Porsche 911 Carrera 4S model by Karol Miklas (CC BY-SA 4.0) · Unofficial fan tribute — 100% Porsche
            </div>
          </div>
        </div>
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const q = (k) => viewport.querySelector(`[data-n="${k}"]`);

      const raceHud = q('race-hud');
      const posEl = q('pos'), lapEl = q('lap'), sectorEl = q('sector'), timeEl = q('time');
      const tachoEl = q('tacho'), spdEl = q('spd'), gearEl = q('gear'), psiEl = q('psi');
      const rpmBar = q('rpm-bar'), n2oBar = q('n2o-bar');
      const lightsEl = q('lights'), pedalsEl = q('pedals'), hintEl = q('hint');
      const screenEl = q('screen'), heroTitleEl = q('hero-title');
      const ovTitle = q('ov-title'), ovSub = q('ov-sub'), unlockEl = q('unlock');
      const carsEl = q('cars'), formEl = q('form'), userInput = q('username');
      const startBtn = q('start'), backBtn = q('back'), lbEl = q('lb'), camBtn = q('cam-btn');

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

      function renderLeaderboard() {
        const lb = loadLeaderboard();
        if (!lb.length) {
          lbEl.innerHTML = '<span>NO TIMES YET — COMPLETE 3 LAPS TO RECORD YOUR PORSCHE RUN</span>';
          return;
        }
        lbEl.innerHTML = lb.slice(0, 5).map((r, i) =>
          `<span>#${i + 1} <strong>${String(r.name || 'DON_19').replace(/[<>&]/g, '')}</strong> · ${hub.formatTime(r.ms)} (${r.car || '#19'})</span>`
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

      const renderer = THREE ? hub.createRenderer(THREE, c3d, { alpha: false, toneMapping: true, exposure: 1.25 }) : null;
      let scene = null, camera = null, envRT = null;
      let showroomGroup = null, turntable = null, trackGroup = null;
      let playerRig = null, roadTex = null, roadSegs = [], gantries = [], lightPoles = [], nitroPickups = [], rivals = [];
      let dirLight = null, underGlow = null;

      const SEG_COUNT = 56;
      const SEG_LEN = 3.6;
      const LAP_LEN = 1150;
      const TOTAL_LEN = LAP_LEN * 3;

      if (renderer && THREE) {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0d0e12);
        scene.fog = new THREE.FogExp2(0x0d0e12, 0.0085);

        // Crisp procedural softbox studio reflections (Porsche Museum look!)
        if (threeKit.RoomEnvironment) {
          const pmrem = new THREE.PMREMGenerator(renderer);
          envRT = pmrem.fromScene(new threeKit.RoomEnvironment(), 0.035);
          scene.environment = envRT.texture;
          pmrem.dispose();
        }

        camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 320);
        camera.position.set(4.8, 2.0, 5.4);
        camera.lookAt(0, 0.55, 0);

        scene.add(new THREE.HemisphereLight(0xf8fafc, 0x161820, 0.9));
        dirLight = new THREE.DirectionalLight(0xffffff, 2.4);
        dirLight.position.set(10, 18, 12);
        scene.add(dirLight);
        const warmRim = new THREE.PointLight(0xf4d03f, 2.8, 32);
        warmRim.position.set(-7, 4.5, -5);
        scene.add(warmRim);

        // ── Showroom Garage Environment (Stuttgart Concrete + Overhead Softboxes!)
        showroomGroup = new THREE.Group();
        const concFloor = new THREE.Mesh(
          new THREE.CircleGeometry(34, 48),
          new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.22, metalness: 0.65 })
        );
        concFloor.rotation.x = -Math.PI / 2;
        showroomGroup.add(concFloor);

        turntable = new THREE.Mesh(
          new THREE.CylinderGeometry(3.55, 3.7, 0.09, 48),
          new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.14, metalness: 0.82 })
        );
        turntable.position.y = 0.045;
        showroomGroup.add(turntable);
        const ttRing = new THREE.Mesh(
          new THREE.RingGeometry(3.56, 3.66, 64),
          new THREE.MeshBasicMaterial({ color: 0xf4d03f, side: THREE.DoubleSide })
        );
        ttRing.rotation.x = -Math.PI / 2;
        ttRing.position.y = 0.095;
        showroomGroup.add(ttRing);

        // Iconic dontoliver.com / Porsche Museum studio softbox overhead lightbars
        for (let i = -2; i <= 2; i++) {
          const bar = new THREE.Mesh(
            new THREE.PlaneGeometry(1.1, 14),
            new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfff8dc : 0xf1f5f9, side: THREE.DoubleSide })
          );
          bar.rotation.x = Math.PI / 2;
          bar.position.set(i * 3.1, 6.2, 0);
          showroomGroup.add(bar);
        }
        // Studio concrete back wall banner
        const wallSign = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 3.4),
          new THREE.MeshBasicMaterial({ map: makeBannerTex(THREE, 'N I T R O U S', 'PORSCHE 919 HYBRID · STUTTGART GARAGE · 12/4') })
        );
        wallSign.position.set(0, 3.4, -12.5);
        showroomGroup.add(wallSign);
        scene.add(showroomGroup);

        // ── Curved 3D Racing Highway Environment ─────────────────────────────
        trackGroup = new THREE.Group();
        trackGroup.visible = false;
        roadTex = makeAsphaltTex(THREE);
        const segGeo = new THREE.PlaneGeometry(16.5, SEG_LEN + 0.15);
        segGeo.rotateX(-Math.PI / 2);
        const segMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.28, metalness: 0.32 });
        const barrierGeo = new THREE.BoxGeometry(0.45, 0.9, SEG_LEN + 0.1);
        const barrierMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.5, metalness: 0.4 });
        for (let i = 0; i < SEG_COUNT; i++) {
          const sg = new THREE.Group();
          const rm = new THREE.Mesh(segGeo, segMat);
          const bl = new THREE.Mesh(barrierGeo, barrierMat); bl.position.set(-8.5, 0.45, 0);
          const br = new THREE.Mesh(barrierGeo, barrierMat); br.position.set(8.5, 0.45, 0);
          sg.add(rm, bl, br);
          trackGroup.add(sg);
          roadSegs.push(sg);
        }

        // Stadium light towers & overhead NITROUS / PORSCHE gantries
        const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.7, roughness: 0.35 });
        const lampGeo = new THREE.BoxGeometry(1.6, 0.16, 0.45);
        const lampMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
        for (let i = 0; i < 16; i++) {
          const pg = new THREE.Group();
          [-9.1, 9.1].forEach((side) => {
            const p = new THREE.Mesh(poleGeo, poleMat); p.position.set(side, 3.8, 0);
            const l = new THREE.Mesh(lampGeo, lampMat); l.position.set(side * 0.86, 7.5, 0);
            pg.add(p, l);
          });
          pg.userData = { d: i * 16 };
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

        // Collectible glowing cyan N₂O canisters
        const tankGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.15, 14);
        const tankMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.8 });
        for (let i = 0; i < 5; i++) {
          const m = new THREE.Mesh(tankGeo, tankMat);
          m.rotation.z = 0.25;
          m.userData = { d: 90 + i * 110, x: (Math.random() - 0.5) * 10 };
          trackGroup.add(m);
          nitroPickups.push(m);
        }

        // 5 AI Rival Porsche racers (using sculpted 919 LMP1-H / lightweight liveries for locked 60fps!)
        const rivalSpecs = [
          { num: '17', paint: 0xc8102e, rim: 0xd4d7dd, caliper: 0xf4d03f, accent: '#ffffff', spd: 262, lane: -3.6, d: 34 },
          { num: '18', paint: 0x16181d, rim: 0xb8964c, caliper: 0xf4d03f, accent: '#f4d03f', spd: 274, lane: 3.4, d: 78 },
          { num: '02', paint: 0xe2e8f0, rim: 0x18181b, caliper: 0xdc2626, accent: '#dc2626', spd: 282, lane: -1.4, d: 132 },
          { num: '91', paint: 0x2563eb, rim: 0xffffff, caliper: 0xf4d03f, accent: '#38bdf8', spd: 290, lane: 2.2, d: 196 },
          { num: '01', paint: 0xf4d03f, rim: 0x111111, caliper: 0xdc2626, accent: '#111111', spd: 298, lane: -4.2, d: 265 }
        ];
        rivalSpecs.forEach((rs) => {
          const rig = buildPorsche919(THREE, rs);
          rig.group.userData = { ...rs, baseSpd: rs.spd, x: rs.lane, tgtX: rs.lane, swapT: 2 + Math.random() * 3 };
          trackGroup.add(rig.group);
          rivals.push(rig);
        });

        // Distant glowing dark ground skirt
        const skirt = new THREE.Mesh(
          new THREE.PlaneGeometry(400, 400),
          new THREE.MeshBasicMaterial({ color: 0x090a0d })
        );
        skirt.rotation.x = -Math.PI / 2;
        skirt.position.set(0, -0.06, -90);
        trackGroup.add(skirt);

        scene.add(trackGroup);

        underGlow = new THREE.PointLight(0x38bdf8, 0, 12);
        scene.add(underGlow);
      }

      function rebuildPlayerCar() {
        if (!THREE || !scene) return;
        if (playerRig && playerRig.group) scene.remove(playerRig.group);
        const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];
        if (spec.kind === 'glb' && glbScene) {
          playerRig = buildPorscheFromGlb(THREE, glbScene, spec, true);
        } else {
          playerRig = buildPorsche919(THREE, spec);
        }
        playerRig.group.position.set(0, phase === 'showroom' ? 0.09 : 0, 0);
        scene.add(playerRig.group);
      }

      // ── Lightweight Web Audio Porsche Flat-Six / Hybrid Boxer Engine Synth ─
      let engOsc1 = null, engOsc2 = null, engGain = null, engFilter = null;
      function startEngineAudio() {
        stopEngineAudio();
        const ac = hub.getAudioCtx();
        if (!ac) return;
        try {
          engOsc1 = ac.createOscillator();
          engOsc2 = ac.createOscillator();
          engFilter = ac.createBiquadFilter();
          engGain = ac.createGain();
          engOsc1.type = 'sawtooth';
          engOsc2.type = 'triangle';
          engFilter.type = 'lowpass';
          engFilter.frequency.value = 320;
          engGain.gain.value = 0.0001;
          engOsc1.connect(engFilter);
          engOsc2.connect(engFilter);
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
        const f = 58 + rpmFrac * 185 + (boosting ? 42 : 0);
        engOsc1.frequency.setTargetAtTime(f, ac.currentTime, 0.05);
        engOsc2.frequency.setTargetAtTime(f * 1.5, ac.currentTime, 0.05);
        engFilter.frequency.setTargetAtTime(280 + rpmFrac * 1100 + (boosting ? 800 : 0), ac.currentTime, 0.06);
        engGain.gain.setTargetAtTime(0.032 + (boosting ? 0.025 : 0), ac.currentTime, 0.06);
      }
      function stopEngineAudio() {
        try { engOsc1 && engOsc1.stop(); } catch {}
        try { engOsc2 && engOsc2.stop(); } catch {}
        engOsc1 = engOsc2 = engGain = engFilter = null;
      }

      // ── Race State ─────────────────────────────────────────────────────────
      let W = 1280, H = 720;
      let phase = 'showroom'; // 'showroom' | 'countdown' | 'racing' | 'finish'
      let destroyed = false, rafId = 0, lastTs = performance.now(), elapsed = 0;

      let orbitYaw = 0.72, orbitDragging = false, orbitLastX = 0;
      let camMode = 0; // 0 = CHASE, 1 = LOW BUMPER, 2 = WIDE AERO
      const CAM_NAMES = ['CHASE', 'LOW AERO', 'WIDE GT'];

      let dist = 0, speedKmh = 0, carX = 0, steerVel = 0, nitro = 100, boostCooldownVoice = 0;
      let raceMs = 0, countdownT = 0, lastLapIdx = 0, hitFlash = 0;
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
          scene.background.setHex(0x0d0e12);
          scene.fog.color.setHex(0x0d0e12);
          scene.fog.density = 0.0085;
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
          ? '360° Porsche Showroom · Drag horizontally to inspect · Click car specs below to repaint live!'
          : 'Drag horizontally to spin 3D Porsche · Steer: A/D or ←→ · Brake: S/↓ · Nitrous: SPACE/SHIFT · Cam: C';
      }

      function startRace() {
        mode = 'race';
        ctx.setActiveTab('race');
        phase = 'countdown';
        window.__giDtRaceRunning = true;
        dist = 0; speedKmh = 0; carX = 0; steerVel = 0; nitro = 100; raceMs = 0; countdownT = 2.5; lastLapIdx = 0;
        unlockEl.hidden = true;

        // Reset AI Porsche rivals staggered ahead on grid
        const starts = [24, 52, 86, 128, 174];
        rivals.forEach((r, i) => {
          r.group.userData.d = starts[i];
          r.group.userData.x = i % 2 === 0 ? -3.4 : 3.4;
          r.group.userData.tgtX = r.group.userData.x;
        });
        nitroPickups.forEach((m, i) => {
          m.userData.d = 120 + i * 165;
          m.userData.x = (Math.random() - 0.5) * 9.5;
          m.visible = true;
        });

        if (showroomGroup) showroomGroup.visible = false;
        if (trackGroup) trackGroup.visible = true;
        rebuildPlayerCar();
        playerRig.group.position.set(0, 0, 0);
        playerRig.group.rotation.set(0, 0, 0);

        screenEl.hidden = true;
        heroTitleEl.hidden = true;
        raceHud.hidden = false;
        tachoEl.hidden = false;
        pedalsEl.hidden = false;
        lightsEl.hidden = false;
        sectorEl.textContent = LAPS_INFO[0].name;
        hintEl.textContent = 'A / D or ← → steer · S / ↓ brake · SPACE / SHIFT fire N₂O (+ official NITROUS voice!) · C camera';
        startEngineAudio();
        hub.playTone(440, 0.14, 'triangle', 0.09);
      }

      function finishRace() {
        phase = 'finish';
        window.__giDtRaceRunning = false;
        stopEngineAudio();
        const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];
        const drv = (userInput.value || 'DON_19').trim().toUpperCase().slice(0, 12) || 'DON_19';
        const placed = 1 + rivals.filter((r) => r.group.userData.d > dist).length;
        saveLeaderboard({ name: drv, ms: raceMs, car: spec.num, pos: placed });
        renderLeaderboard();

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

      // Touch pedals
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

      // Drag 360° orbit on showroom screen!
      const onPtrDown = (e) => {
        if (e.target.closest('button, input, a, .mg-dt-console')) return;
        if (phase === 'showroom' || phase === 'finish') {
          orbitDragging = true;
          orbitLastX = e.clientX;
        }
      };
      const onPtrMove = (e) => {
        if (!orbitDragging) return;
        orbitYaw -= (e.clientX - orbitLastX) * 0.0085;
        orbitLastX = e.clientX;
      };
      const onPtrUp = () => { orbitDragging = false; };

      const onKeyDown = (e) => {
        if (document.activeElement === userInput) {
          if (e.key === 'Enter') startRace();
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
      window.addEventListener('pointermove', onPtrMove);
      window.addEventListener('pointerup', onPtrUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function resize() {
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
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

      // ── 60fps Three.js PBR Loop ────────────────────────────────────────────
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

        if (phase === 'showroom' || phase === 'finish') {
          if (!orbitDragging) orbitYaw += dt * 0.28;
          if (camera) {
            const rad = W < 640 ? 7.4 : 6.1;
            camera.fov += (46 - camera.fov) * 0.08;
            camera.updateProjectionMatrix();
            camera.position.set(Math.sin(orbitYaw) * rad, 1.95, Math.cos(orbitYaw) * rad);
            camera.lookAt(0, 0.58, 0);
          }
          if (playerRig) {
            playerRig.group.position.set(0, 0.09, 0);
            playerRig.group.rotation.set(0, 0, 0);
            playerRig.flames.forEach((f) => { f.visible = false; });
          }
          if (underGlow) underGlow.intensity = 0;

        } else if (phase === 'countdown' || phase === 'racing') {
          const spec = PORSCHE_SPECS[selectedIdx] || PORSCHE_SPECS[0];
          const steerL = keys['a'] || keys['arrowleft'] || touch.left;
          const steerR = keys['d'] || keys['arrowright'] || touch.right;
          const braking = keys['s'] || keys['arrowdown'];
          const wantBoost = keys[' '] || keys['shift'] || keys['n'] || touch.n2o;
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
            updateEngineAudio(65, false, true);
          } else {
            raceMs += dt * 1000;
            boosting = wantBoost && nitro > 2;
            if (boosting) {
              nitro = Math.max(0, nitro - 30 * dt);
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
              nitro = Math.min(100, nitro + 7.5 * dt);
            }

            const maxSpd = boosting ? spec.topSpd + 68 : spec.topSpd;
            if (braking) speedKmh = Math.max(40, speedKmh - 190 * dt);
            else speedKmh += (maxSpd - speedKmh) * (boosting ? 2.4 : 0.88) * dt;

            // Curve centrifugal push + responsive arcade Porsche steering
            const curCurve = trackCurveAt(dist);
            const steerInput = (steerR ? 1 : 0) - (steerL ? 1 : 0);
            steerVel += (steerInput * 13.5 - curCurve * (speedKmh / 145) - steerVel * 7.5) * dt;
            carX += steerVel * dt;
            if (Math.abs(carX) > 6.5) {
              carX = Math.sign(carX) * 6.5;
              speedKmh *= 0.985;
              steerVel *= -0.25;
            }

            // Advance along 3-lap spline
            const metersPerSec = (speedKmh / 3.6) * 0.92;
            dist += metersPerSec * dt;

            // Lap & Atmosphere progression (Stuttgart -> Autobahn -> Petersen Night)
            const lapIdx = Math.min(2, Math.floor(dist / LAP_LEN));
            if (lapIdx !== lastLapIdx) {
              lastLapIdx = lapIdx;
              const li = LAPS_INFO[lapIdx];
              sectorEl.textContent = li.name;
              hub.playTone(740, 0.22, 'sine', 0.12, 980);
              hub.spawnPop(viewport.querySelector('.mg-layer-ui'), W * 0.5, H * 0.3, `LAP ${lapIdx + 1} · ${li.name}`, '#f4d03f', 24);
            }
            if (scene) {
              const tgtCol = new THREE.Color(LAPS_INFO[lapIdx].fog);
              scene.background.lerp(tgtCol, 0.03);
              scene.fog.color.lerp(tgtCol, 0.03);
            }

            // Update spinning Porsche 3D chassis, roll, wheels & twin N₂O exhaust jets!
            if (playerRig) {
              playerRig.group.position.set(carX, 0, 0);
              playerRig.group.rotation.y = -steerInput * 0.095;
              playerRig.group.rotation.z = steerInput * 0.035;
              const spin = metersPerSec * dt * 2.2;
              playerRig.wheels.forEach((w) => { w.rotation.x -= spin; });
              playerRig.flames.forEach((f) => {
                f.visible = boosting;
                if (boosting) f.scale.set(1, 0.8 + Math.random() * 0.9, 1);
              });
            }
            if (underGlow) {
              underGlow.position.set(carX, 0.5, 2.8);
              underGlow.intensity = boosting ? 5.5 : 0;
            }

            // Scroll curved 3D road segments ahead of player
            const curveNow = trackCurveAt(dist);
            if (roadTex) roadTex.offset.y = (dist * 0.12) % 1;
            for (let i = 0; i < SEG_COUNT; i++) {
              const z = 8 - i * SEG_LEN;
              const t = Math.max(0, -z / 160);
              const bendX = curveNow * t * t * 34;
              const hillY = Math.sin((dist - z) * 0.012) * t * 3.8;
              roadSegs[i].position.set(bendX, hillY, z);
              roadSegs[i].rotation.y = -curveNow * t * 0.28;
            }
            const projectTrack = (relD, lateralX) => {
              const z = -relD;
              const t = Math.max(0, relD / 160);
              return {
                x: lateralX + curveNow * t * t * 34,
                y: Math.sin((dist + relD) * 0.012) * t * 3.8,
                z
              };
            };
            lightPoles.forEach((pg) => {
              const rel = ((pg.userData.d - dist) % 256 + 256) % 256 - 14;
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

            // Collectible pressurized N₂O bottles
            nitroPickups.forEach((m) => {
              const rel = m.userData.d - dist;
              if (rel < -10) {
                m.userData.d = dist + 145 + Math.random() * 140;
                m.userData.x = (Math.random() - 0.5) * 10;
                m.visible = true;
              }
              const p = projectTrack(rel, m.userData.x);
              m.position.set(p.x, p.y + 0.85 + Math.sin(elapsed * 4 + m.userData.d) * 0.2, p.z);
              m.rotation.y = elapsed * 2.8;
              if (m.visible && Math.abs(rel) < 2.8 && Math.abs(m.userData.x - carX) < 1.85) {
                m.visible = false;
                nitro = Math.min(100, nitro + 42);
                hub.playTone(680, 0.16, 'sine', 0.11, 1080);
                hub.spawnPop(viewport.querySelector('.mg-layer-ui'), W * 0.5, H * 0.62, '+42% N₂O!', '#7dd3fc', 20);
              }
            });

            // AI Rival Porsche pack
            let aheadCount = 0;
            rivals.forEach((r) => {
              const u = r.group.userData;
              // Gentle rubber-banding keeps battles thrilling!
              const gap = dist - u.d;
              const aiSpd = u.baseSpd + Math.max(-22, Math.min(34, gap * 0.18));
              u.d += (aiSpd / 3.6) * 0.92 * dt;
              u.swapT -= dt;
              if (u.swapT <= 0) {
                u.tgtX = (Math.random() - 0.5) * 10;
                u.swapT = 2.6 + Math.random() * 3.2;
              }
              u.x += (u.tgtX - u.x) * Math.min(1, 1.8 * dt);
              const rel = u.d - dist;
              if (rel > 0) aheadCount++;
              const vis = rel > -12 && rel < 185;
              r.group.visible = vis;
              if (vis) {
                const p = projectTrack(rel, u.x);
                r.group.position.set(p.x, p.y, p.z);
                r.wheels.forEach((w) => { w.rotation.x -= (aiSpd / 3.6) * dt * 2.1; });
              }
              // Bump collision with spark flash
              if (Math.abs(rel) < 3.9 && Math.abs(u.x - carX) < 1.95) {
                const push = carX >= u.x ? 1 : -1;
                carX += push * 0.65;
                u.x -= push * 0.5;
                speedKmh = Math.max(85, speedKmh * 0.86);
                hitFlash = 0.6;
                hub.playTone(120, 0.16, 'sawtooth', 0.12, 50);
              }
            });

            // Dynamic chase / bumper / wide camera with FOV speed surge!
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

            // Update telemetry HUD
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

            // High-speed N₂O warp radial speedlines on 2D FX layer
            if (boosting || speedKmh > 300) {
              fx.strokeStyle = boosting ? 'rgba(125,211,252,0.42)' : 'rgba(255,255,255,0.16)';
              fx.lineWidth = boosting ? 2.4 : 1.3;
              for (let i = 0; i < (boosting ? 22 : 10); i++) {
                const a = (i / 22) * Math.PI * 2 + elapsed * 7;
                fx.beginPath();
                fx.moveTo(W / 2 + Math.cos(a) * W * 0.30, H * 0.46 + Math.sin(a) * H * 0.28);
                fx.lineTo(W / 2 + Math.cos(a) * W * 0.68, H * 0.46 + Math.sin(a) * H * 0.65);
                fx.stroke();
              }
            }
            if (hitFlash > 0) {
              fx.fillStyle = `rgba(244,208,63,${hitFlash * 0.28})`;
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
          if (phase === 'racing' || phase === 'countdown') {
            setShowroomUI(false);
          }
        },
        destroy() {
          destroyed = true;
          window.__giDtRaceRunning = false;
          cancelAnimationFrame(rafId);
          stopEngineAudio();
          viewport.removeEventListener('pointerdown', onPtrDown);
          window.removeEventListener('pointermove', onPtrMove);
          window.removeEventListener('pointerup', onPtrUp);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('resize', resize);
          if (envRT) { try { envRT.dispose(); } catch {} }
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
})();
