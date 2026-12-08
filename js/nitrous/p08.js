/* js/nitrous/p08.js — rewards, canvas textures (roundel/banner)
   SPLIT PART 8 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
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

