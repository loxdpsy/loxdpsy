/* js/nitrous/p14.js — pointer orbit, wheel, keyboard, garage rev
   SPLIT PART 14 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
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
