/* js/nitrous/p05.js — track deck state, radio mount + queue render
   SPLIT PART 5 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      let trackIdx = 0, radioPlaying = false;
      let activeCustomTitle = '', activeCustomSub = '';
      let songDiscs = []; // 16 highway disc pickups synced to albumQueue

      function syncHighwayDiscOrder() {
        songDiscs.forEach((d, idx) => {
          const item = albumQueue[idx];
          if (item && !d.collected) {
            d.n = item.n;
            d.title = item.title;
            d.feat = item.feat;
            d.yt = item.yt;
          }
        });
        updateSongHud();
      }

      function updateSongHud() {
        const collectedCount = songDiscs.filter((d) => d.collected).length;
        if (tracksCntEl) tracksCntEl.textContent = `${pad2(collectedCount)} / 16`;
        const upcoming = songDiscs.filter((d) => !d.collected);
        if (nextSongEl) {
          nextSongEl.textContent = upcoming.length ? upcoming[0].title : 'ALL 16 COLLECTED';
        }
        if (upNextSongEl) {
          upNextSongEl.textContent = upcoming.length > 1
            ? upcoming[1].title
            : (upcoming.length === 1 ? 'FINAL TRACK · N STAMP' : 'N STAMP EARNED');
        }
      }

      function flashSongCollected(title) {
        if (!songToastEl || !songToastName) return;
        songToastName.textContent = title;
        songToastEl.classList.add('is-show');
        clearTimeout(songToastTimer);
        songToastTimer = setTimeout(() => {
          if (songToastEl) songToastEl.classList.remove('is-show');
        }, 2100);
      }

      function mountTrackIframe(forceYtId, customTitle, customSub) {
        const t = TRACKS[trackIdx] || TRACKS[0];
        const ytId = forceYtId || t.id;
        if (customTitle) {
          activeCustomTitle = customTitle;
          activeCustomSub = customSub || 'NITROUS · 16-TRACK ROUTE';
        } else {
          activeCustomTitle = '';
          activeCustomSub = '';
        }
        rTitle.textContent = activeCustomTitle || t.title;
        rSub.textContent = radioPlaying ? ('PLAYING · ' + (activeCustomSub || t.sub)) : 'RADIO';
        radioEl.classList.toggle('is-playing', radioPlaying);
        rPlayBtn.textContent = radioPlaying ? 'PAUSE' : 'PLAY';
        // Keep YouTube embed fully hidden — native radio bar is the only visible UI
        rEmbed.innerHTML = '';
        rEmbed.classList.remove('is-open');
        rEmbed.setAttribute('aria-hidden', 'true');
        if (radioPlaying && ytId) {
          const ifr = document.createElement('iframe');
          ifr.className = 'mg-dt-radio__frame';
          ifr.title = 'NITROUS audio';
          ifr.setAttribute('aria-hidden', 'true');
          ifr.tabIndex = -1;
          ifr.allow = 'autoplay; encrypted-media';
          ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          // controls=0 + modestbranding: audio-only style; loop via playlist
          const orig = (typeof location !== 'undefined' && /^https?:/.test(location.origin)) ? `&origin=${encodeURIComponent(location.origin)}` : '';
          ifr.src = `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&playsinline=1&enablejsapi=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&rel=0&fs=0&iv_load_policy=3&disablekb=1${orig}`;
          ifr.addEventListener('load', () => {
            try {
              ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
              ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
            } catch {}
          });
          rEmbed.appendChild(ifr);
        }
        renderRadioQueue();
      }

      function moveSongItem(listType, fromIdx, toIdx) {
        const arr = listType === 'deck' ? TRACKS : albumQueue;
        if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) return;
        const curKey = listType === 'deck' && TRACKS[trackIdx] ? TRACKS[trackIdx].key : null;
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        if (listType === 'deck') {
          if (curKey) {
            const ni = TRACKS.findIndex((x) => x.key === curKey);
            if (ni >= 0) trackIdx = ni;
          }
          saveOrderedList(STORE_TRACK_ORDER, TRACKS, 'key');
        } else {
          saveOrderedList(STORE_ALBUM_ORDER, albumQueue, 'n');
          syncHighwayDiscOrder();
        }
        dtSfx('tick');
        renderRadioQueue();
      }

      function renderRadioQueue() {
