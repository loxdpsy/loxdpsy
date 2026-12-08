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

      // ── THE DECK STREAMS ─────────────────────────────────────────────────
      // Music comes from a streaming provider (YouTube), not from bundled
      // files. One iframe is created for the session and re-pointed with
      // loadVideoById on every track change; tearing the iframe down per song
      // is what used to leave the deck silent.
      //
      // The bundled Ogg beds are no longer the source of truth. They survive as
      // an OFFLINE FALLBACK only: if the provider is blocked (extension, no
      // network, embed disabled by the rights holder) the deck switches to the
      // matching local bed instead of going quiet. `usingFallback` tracks that
      // so the UI can say which one you are hearing.
      // How many songs in the catalogue point at the same video id. Used to tell
      // the player when the thing streaming is a stand-in, not the real track.
      function sharedIdCount(id) {
        if (!id) return 0;
        let c = 0;
        TRACKS.forEach((t) => { if (t.id === id) c++; });
        albumQueue.forEach((t) => { if (t.yt === id) c++; });
        return c || 1;
      }

      let usingFallback = false;
      let activeYtId = null;
      let activeFileKey = null;

      const rHost = viewport.querySelector('[data-n="r-embed"]');
      // YT.Player() REPLACES its host node with the iframe, so give it a child
      // that is allowed to be destroyed. The wrapper stays put for styling.
      let ytMount = null;
      function ensureYtMount() {
        if (ytMount && ytMount.parentNode) return ytMount;
        if (!rHost) return null;
        ytMount = document.createElement('div');
        ytMount.className = 'mg-dt-radio__yt';
        rHost.appendChild(ytMount);
        return ytMount;
      }

      const deckPlayer = createYouTubePlayer({
        get host() { return ensureYtMount(); },
        volume: 0.85,
        onEnded: () => {
          // Auto-advance so the deck behaves like a player, not a loop button.
          trackIdx = (trackIdx + 1) % Math.max(1, TRACKS.length);
          mountTrackIframe();
        }
      });

      // Offline path: the same surface, backed by <audio>.
      const filePlayer = createDeckPlayer({ volume: 0.85 });

      // Deck state drives the bar; the bar never guesses.
      deckPlayer.on('change', (st) => {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        const anyPlaying = usingFallback ? filePlayer.state.playing : st.playing;
        if (rPlayBtn) rPlayBtn.textContent = anyPlaying ? 'PAUSE' : 'PLAY';
        if (radioEl) radioEl.classList.toggle('is-playing', !!(usingFallback ? filePlayer.state.playing : st.playing));
        // The bar must name the track that is ACTUALLY on. It used to print the
        // *sublabel* under "PLAYING", which is why the user could not tell which
        // song was playing.
        if (rTitle) {
          const name = activeCustomTitle || t.title || 'NITROUS';
          rTitle.textContent = st.playing ? name : (name || 'READY');
        }
        if (rSub) {
          const n = ' · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
          if (usingFallback) {
            // Say which source is actually producing sound. The old label said
            // "PLAYING" whether or not anything was audible.
            const fp = filePlayer.state;
            rSub.textContent = (fp.playing ? 'PLAYING · OFFLINE BED' : 'OFFLINE BED · PAUSED') + n;
          } else if (st.failed) {
            rSub.textContent = 'STREAM BLOCKED' + n;
          } else if (st.playing) {
            // Flag when this title is sharing another song's video. The catalogue
            // only knows four ids, so several titles stream the same video; that
            // is a library gap, and the UI should not let it look like the real
            // track is playing.
            const dup = sharedIdCount(activeYtId) > 1 ? ' · SHARED ID' : '';
            rSub.textContent = 'STREAMING · ' + (t.num || '01') + n + dup;
          } else if (st.buffering) {
            rSub.textContent = 'BUFFERING' + n;
          } else {
            rSub.textContent = 'PAUSED' + n;
          }
        }
        if (progressEl) {
          progressEl.style.width = st.duration > 0 ? Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%' : '0%';
        }
        if (radioEl) radioEl.classList.toggle('is-error', !!st.failed);
      });
      deckPlayer.on('progress', (st) => {
        if (progressEl && st && st.duration > 0) {
          progressEl.style.width = Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%';
        }
      });
      filePlayer.on('progress', (st) => {
        if (!usingFallback) return;
        if (progressEl && st && st.duration > 0) {
          progressEl.style.width = Math.min(100, (st.currentTime / st.duration) * 100).toFixed(1) + '%';
        }
      });
      // While the offline bed is the active source, its state changes must drive
      // the same UI the streamer does.
      filePlayer.on('change', (st) => {
        if (!usingFallback) return;
        const anyPlaying = !!(st && st.playing);
        if (rPlayBtn) rPlayBtn.textContent = anyPlaying ? 'PAUSE' : 'PLAY';
        if (radioEl) radioEl.classList.toggle('is-playing', anyPlaying);
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        if (rTitle) rTitle.textContent = activeCustomTitle || t.title || 'NITROUS';
        if (rSub) {
          rSub.textContent = (anyPlaying ? 'PLAYING · OFFLINE BED' : 'OFFLINE BED · PAUSED')
            + ' · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
        }
      });
      deckPlayer.on('error', () => {
        // The provider refused (blocked API, embedding disabled, video pulled).
        // Do not go silent and do not claim to be playing: switch to the
        // matching bundled bed, and only if there is not one, the synth.
        if (activeFileKey && filePlayer.load(activeFileKey)) {
          usingFallback = true;
          try { dtSfx('tick'); } catch {}
          if (rSub) rSub.textContent = 'OFFLINE BED · STREAM BLOCKED';
          setDeckBed(false);
          filePlayer.play().then((ok) => { if (!ok) setDeckBed(true); });
          return;
        }
        try { dtSfx('tick'); } catch {}
        if (rSub) rSub.textContent = 'SYNTH BED · NO SOURCE';
        setDeckBed(true);
      });

      let deckBedOn = false;
      function setDeckBed(on) {
        // The race already owns a Web Audio synth; reuse it as the fallback bed.
        if (on === deckBedOn) return;
        deckBedOn = on;
        try {
          if (on && typeof setRoomAmbience === 'function') setRoomAmbience(true);
          if (!on && typeof setRoomAmbience === 'function') setRoomAmbience(false);
        } catch {}
      }

      function mountTrackIframe(forceKey, customTitle, customSub, fallbackFileKey) {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        // `forceKey` is a YouTube video id when the deck is streaming. The
        // deck's own rows carry theirs in `id`; album rows pass it explicitly.
        const ytId = forceKey || t.id || null;
        activeYtId = ytId;
        // What to play if the stream is unavailable: the track's own bed.
        activeFileKey = fallbackFileKey || t.key || null;
        usingFallback = false;
        if (customTitle) {
          activeCustomTitle = customTitle;
          activeCustomSub = customSub || 'NITROUS · 16-TRACK ROUTE';
        } else {
          activeCustomTitle = '';
          activeCustomSub = '';
        }
        if (rTitle) rTitle.textContent = activeCustomTitle || t.title || 'NITROUS';
        if (radioEl) radioEl.classList.toggle('is-playing', radioPlaying);
        if (rPlayBtn) rPlayBtn.textContent = (radioPlaying && deckPlayer.state.playing) ? 'PAUSE' : 'PLAY';

        // Point the provider at this track.
        const hasStream = !!ytId && deckPlayer.load(ytId);
        if (radioPlaying) {
          if (hasStream) {
            setDeckBed(false);
            deckPlayer.play();
          } else if (activeFileKey && filePlayer.load(activeFileKey)) {
            // No video id for this entry: use its bed rather than nothing.
            usingFallback = true;
            deckPlayer.pause();
            filePlayer.play();
          } else {
            deckPlayer.pause();
            setDeckBed(true);
          }
        } else {
          deckPlayer.pause();
          filePlayer.pause();
          setDeckBed(false);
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
