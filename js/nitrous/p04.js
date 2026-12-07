/* js/nitrous/p04.js — DOM lookups + garage camera preset buttons
   SPLIT PART 4 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      `;

      const c3d = viewport.querySelector('.mg-layer-3d');
      const cfx = viewport.querySelector('.mg-layer-fx');
      const fx = cfx.getContext('2d');
      const uiLayer = viewport.querySelector('.mg-layer-ui');
      const q = (k) => viewport.querySelector(`[data-n="${k}"]`);

      const slamEl = q('slam'), raceHud = q('race-hud'), progEl = q('prog'), progFill = q('prog-fill');
      const bootEl = q('boot');
      if (bootEl) {
        setTimeout(() => { bootEl.classList.add('is-done'); }, 580);
        setTimeout(() => { if (bootEl) bootEl.hidden = true; }, 1020);
      }
      const countEl = q('count'), tachoEl = q('tacho'), pedalsEl = q('pedals');
      const lightsEl = q('lights'), lightsLbl = q('lights-lbl');
      const lightDots = Array.from(viewport.querySelectorAll('[data-light]'));
      const posEl = q('pos'), timerEl = q('timer'), distEl = q('dist'), bestEl = q('best');
      const sectorEl = q('sector'), lvEl = q('lv'), lvBanner = q('lv-banner');
      const tracksCntEl = q('tracks-cnt'), shieldsEl = q('shields');
      const nextSongEl = q('next-song'), upNextSongEl = q('up-next-song');
      const songToastEl = q('song-toast'), songToastName = q('song-toast-name');
      const mapClipEl = q('map-clip'), mapDotEl = q('map-dot');
      const kmhEl = q('kmh'), kmhSubEl = q('kmh-sub'), gearEl = q('gear');
      const n2oTxt = q('n2o-txt'), n2oFill = q('n2o-fill'), boostBtn = q('boost-btn');
      const briefEl = q('briefing'), briefSkipCb = q('brief-skip'), coinCv = q('coin-cv');
      const pauseModal = q('pause-modal'), pStageEl = q('p-stage'), pCityEl = q('p-city');
      const pTracksEl = q('p-tracks'), pProgEl = q('p-prog'), pTimeEl = q('p-time'), pLeftEl = q('p-left');
      const pCpsEl = q('p-cps');
      // Crash screen dials
      const crashSpeedEl = q('crash-speed'), crashCpEl = q('crash-cp'), crashShieldsEl = q('crash-shields');
      const crashTitleEl = q('crash-title');
      const pSoundBtn = q('p-sound'), pauseCarCv = q('pause-car-cv');
      const prClipEl = q('pr-clip'), prDotEl = q('pr-dot');
      const crashModal = q('crash-modal'), crashDesc = q('crash-desc');
      const garageUi = q('garage-ui'), startBtn = q('start-race');
      // The visible username field lives in the START RACE gate (p03), not on
      // the garage card, so keep the old name as an alias: everything that
      // reads `${userInp.value}` keeps working unchanged.
      const nameGate = q('name-gate'), nameForm = q('name-form');
      const gateInp = q('gate-username'), gateErr = q('gate-err');
      const gateGo = q('gate-go'), gateCancel = q('gate-cancel');
      const userInp = gateInp;
      const rewardsEl = q('rewards'), finishEl = q('finish'), finishPanel = q('finish-panel'), hintEl = q('hint');
      const radioEl = q('radio'), rSub = q('r-sub'), rTitle = q('r-title'), rEmbed = q('r-embed');
      const progressEl = q('r-progress');
      const rQueueEl = q('r-queue'), rListEl = q('r-list');
      const rPlayBtn = radioEl.querySelector('[data-r="play"]');
      const rQueueBtn = radioEl.querySelector('[data-r="queue"]');
      let lvBannerTimer = null, songToastTimer = null;
      const showSectorBanner = (text) => {
        if (!lvBanner) return;
        lvBanner.textContent = text;
        lvBanner.classList.add('is-show');
        clearTimeout(lvBannerTimer);
        lvBannerTimer = setTimeout(() => { if (lvBanner) lvBanner.classList.remove('is-show'); }, 2200);
      };
      // Crossing a tunnel mouth banks a checkpoint and pays out a small nitro
      // top-up, so the bores read as progression gates rather than scenery.
      function onTunnelCheckpoint(stageIdx) {
        const stage = (ROUTE_STAGES && ROUTE_STAGES[stageIdx]) || {};
        const name = stage.city || 'TUNNEL';
        showSectorBanner('CHECKPOINT · ' + name);
        if (typeof topUpNitro === 'function') topUpNitro(24);
        dtSfx('tick');
      }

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

      // ── Opt-in Official Don Toliver Track Deck + MOVE SONGS Queue + Draggable Pill ──
