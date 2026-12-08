/* js/nitrous/p13.js — mode visibility, launch, results, wiring
   SPLIT PART 13 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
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
