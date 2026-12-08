/* js/nitrous/p12.js — race state, VFX helpers, rivals, pause
   SPLIT PART 12 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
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
