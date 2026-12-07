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

      // One persistent audio element for the whole deck (p22). Track changes
      // re-point its source instead of tearing down an iframe, which is what
      // made "next song" silently do nothing.
      const deckPlayer = createDeckPlayer({
        volume: 0.85,
        onEnded: () => {
          // Auto-advance so the deck behaves like a player, not a loop button.
          trackIdx = (trackIdx + 1) % Math.max(1, TRACKS.length);
          mountTrackIframe();
        }
      });

      // Deck state drives the bar; the bar never guesses.
      deckPlayer.on('change', (st) => {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        if (rPlayBtn) rPlayBtn.textContent = st.playing ? 'PAUSE' : 'PLAY';
        if (radioEl) radioEl.classList.toggle('is-playing', st.playing);
        // The bar must name the track that is ACTUALLY on. It used to print the
        // *sublabel* under "PLAYING", which is why the user could not tell which
        // song was playing.
        if (rTitle) {
          const name = activeCustomTitle || t.title || 'NITROUS';
          rTitle.textContent = st.playing ? name : (name || 'READY');
        }
        if (rSub) {
          if (st.failed) rSub.textContent = 'UNAVAILABLE · SYNTH';
          else if (st.playing) rSub.textContent = 'PLAYING · ' + (t.num || '01') + ' · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
          else rSub.textContent = 'PAUSED · TRACK ' + (trackIdx + 1) + '/' + TRACKS.length;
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
      deckPlayer.on('error', () => {
        // Fall back to the procedural bed so the deck is audible rather than
        // silently broken when a source is missing or blocked.
        try { dtSfx('tick'); } catch {}
        if (rSub) rSub.textContent = 'SYNTH BED · NO FILE';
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

      function mountTrackIframe(forceKey, customTitle, customSub) {
        const t = TRACKS[trackIdx] || TRACKS[0] || {};
        const key = forceKey || t.key || t.id;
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

        // Point the player at this track. If we have a file we play it; if we
        // do not, we say so and run the synth bed instead of faking playback.
        const hasFile = deckPlayer.load(key);
        if (radioPlaying) {
          if (hasFile) {
            setDeckBed(false);
            deckPlayer.play();
          } else {
            deckPlayer.pause();
            setDeckBed(true);
          }
        } else {
          deckPlayer.pause();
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
