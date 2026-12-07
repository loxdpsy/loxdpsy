/* js/nitrous/p07.js — radio dock drag + saved position
   SPLIT PART 7 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      const rDragHandle = radioEl.querySelector('[data-r="drag"]');
      function applySavedRadioPos() {
        try {
          const p = JSON.parse(localStorage.getItem(STORE_RADIO_POS) || 'null');
          if (p && typeof p.x === 'number' && typeof p.y === 'number') {
            radioEl.classList.add('is-custom-pos');
            radioEl.style.left = `${Math.max(8, Math.min(Math.max(8, W - 260), p.x))}px`;
            radioEl.style.top = `${Math.max(8, Math.min(Math.max(8, H - 56), p.y))}px`;
            radioEl.style.right = 'auto';
            radioEl.style.bottom = 'auto';
          }
        } catch {}
      }
      // Grip drag (mouse + touch) AND whole-bar drag for touch users. Both
      // funnel into the same radioDragging state so saved position stays in sync.
      const startRadioDrag = (e) => {
        if (!radioEl) return;
        const vr = viewport.getBoundingClientRect();
        const rr = radioEl.getBoundingClientRect();
        radioDragging = true;
        rDragOffX = e.clientX - rr.left;
        rDragOffY = e.clientY - rr.top;
        radioEl.classList.add('is-custom-pos', 'is-dragging-pill');
        radioEl.style.left = `${rr.left - vr.left}px`;
        radioEl.style.top = `${rr.top - vr.top}px`;
        radioEl.style.right = 'auto';
        radioEl.style.bottom = 'auto';
      };
      const radioBarEl = radioEl ? radioEl.querySelector('.mg-dt-radio__bar') : null;
      if (radioBarEl) {
        radioBarEl.addEventListener('pointerdown', (e) => {
          if (e.target && e.target.closest &&
              e.target.closest('button, input, a, [data-r="drag"], .mg-dt-queue')) return;
          e.preventDefault();
          startRadioDrag(e);
        });
      }
      if (rDragHandle) {
        rDragHandle.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          startRadioDrag(e);
        });
      }
      const onRadioDragMove = (e) => {
        if (!radioDragging) return;
        const vr = viewport.getBoundingClientRect();
        const rw = radioEl.offsetWidth || 260;
        const nx = Math.max(8, Math.min(vr.width - rw - 8, e.clientX - vr.left - rDragOffX));
        const ny = Math.max(8, Math.min(vr.height - 52, e.clientY - vr.top - rDragOffY));
        radioEl.style.left = `${Math.round(nx)}px`;
        radioEl.style.top = `${Math.round(ny)}px`;
      };
      const onRadioDragUp = () => {
        if (!radioDragging) return;
        radioDragging = false;
        radioEl.classList.remove('is-dragging-pill');
        try {
          localStorage.setItem(STORE_RADIO_POS, JSON.stringify({
            x: parseInt(radioEl.style.left, 10) || 16,
            y: parseInt(radioEl.style.top, 10) || 16
          }));
        } catch {}
      };
      window.addEventListener('pointermove', onRadioDragMove);
      window.addEventListener('pointerup', onRadioDragUp);

      // Garage room ambience hook (no hotlinked third-party theme audio; uses Web Audio engine synth)
      let roomAudio = null;
      function setRoomAmbience() {}

      // Sync username input with shared hub player name
      // Sanitise the gate field live: uppercase A-Z, 0-9, _ - and space only,
      // capped at 14 so the leaderboard column never reflows.
      if (userInp) {
        userInp.addEventListener('input', () => {
          const clean = userInp.value.toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14);
          if (userInp.value !== clean) userInp.value = clean;
          try { localStorage.setItem(STORE_USER, clean || 'DRIVER'); } catch {}
          if (typeof hub.setUsername === 'function') hub.setUsername(clean || 'DRIVER');
        });
      }

      function renderRewards() {
