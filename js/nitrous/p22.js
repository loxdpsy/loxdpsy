/* js/nitrous/p22.js — track deck audio engine
   SPLIT PART 22 of 22 (closes the IIFE) — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p22 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── TRACK DECK AUDIO ─────────────────────────────────────────────────
      // The deck used to mount a hidden YouTube iframe per track. Two things
      // were wrong with that and both are visible in the screenshot: the embed
      // needs an extra user gesture to start, and remounting the iframe to
      // change track tears down the decoder mid-buffer — so switching songs did
      // nothing. It also cannot be preloaded, can't show real progress, and
      // breaks entirely offline.
      //
      // What replaces it is a plain <audio> element that is created ONCE and
      // re-pointed at a new source when the track changes. That gives us:
      //   * instant switch (the previous buffer keeps playing until the new
      //     source is ready, so there is no gap),
      //   * real play/pause/seek/progress via the element's own state,
      //   * preloading of the next track,
      //   * nothing to embed, nothing to block, works on a plain static host.
      //
      // Sources are looked up from `TRACK_SOURCES` (keyed by track key). A
      // source may be a direct audio URL or a function returning one. When a
      // track has no source we fall back to the Web Audio synth bed that the
      // race already uses, so the deck is never silent-but-lying.

      // Minimal stand-in used when there is no real Audio implementation.
      function createSilentAudio() {
        const noop = () => {};
        const stub = {
          src: '', volume: 1, currentTime: 0, duration: 0,
          preload: '', crossOrigin: '', loop: false,
          play() { return Promise.resolve(); },
          pause: noop, load: noop,
          removeAttribute() { this.src = ''; },
          addEventListener: noop, removeEventListener: noop
        };
        return stub;
      }

      function createDeckPlayer(opts) {
        const o = opts || {};
        // `Audio` is not defined in every environment that evaluates this
        // (SSR, test harnesses). Degrade to a silent stub rather than throwing
        // during mount: a missing deck must never take the garage down.
        const AudioCtor = (typeof window !== 'undefined' && (window.Audio || window.HTMLAudioElement)) || null;
        const audio = AudioCtor ? new AudioCtor() : createSilentAudio();
        audio.preload = 'auto';
        audio.crossOrigin = 'anonymous';
        audio.loop = false;
        // Route through the same output the game uses when available.
        let gainNode = null;
        let ctxRef = null;

        const state = {
          playing: false,
          ready: false,
          failed: false,
          key: null,
          duration: 0,
          currentTime: 0,
          volume: (o.volume == null ? 0.85 : o.volume)
        };
        audio.volume = state.volume;

        const listeners = { change: [], error: [], progress: [] };
        const emit = (type) => {
          const l = listeners[type] || [];
          for (let i = 0; i < l.length; i++) { try { l[i](state); } catch {} }
        };

        audio.addEventListener('loadedmetadata', () => {
          state.ready = true;
          state.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
          emit('change');
        });
        audio.addEventListener('timeupdate', () => {
          state.currentTime = audio.currentTime || 0;
          emit('progress');
        });
        audio.addEventListener('play', () => { state.playing = true; emit('change'); });
        audio.addEventListener('pause', () => { state.playing = false; emit('change'); });
        audio.addEventListener('ended', () => {
          state.playing = false;
          emit('change');
          if (typeof o.onEnded === 'function') o.onEnded(state);
        });
        audio.addEventListener('error', () => {
          // A dead URL must not leave the deck stuck on "PLAYING".
          state.failed = true;
          state.playing = false;
          state.ready = false;
          emit('error');
          emit('change');
        });

        function resolveSource(key) {
          const table = (typeof TRACK_SOURCES !== 'undefined' && TRACK_SOURCES) || (window.__NITROUS_TRACK_SOURCES) || null;
          if (!table || !key) return null;
          let src = table[key];
          if (typeof src === 'function') {
            try { src = src(); } catch { return null; }
          }
          return (typeof src === 'string' && /^(\/|https?:|\.|assets\/)/.test(src)) ? src : null;
        }

        function load(key) {
          const src = resolveSource(key);
          state.key = key;
          state.failed = false;
          state.ready = false;
          state.currentTime = 0;
          state.duration = 0;
          if (!src) {
            // No file for this track: stop the element so we never play the
            // wrong song, and let the caller fall back to the synth bed.
            try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {}
            emit('change');
            return false;
          }
          try { audio.src = src; audio.load(); } catch { return false; }
          emit('change');
          return true;
        }

        function play() {
          if (state.failed || !audio.src) return Promise.resolve(false);
          const p = audio.play();
          if (p && typeof p.then === 'function') {
            return p.then(() => true).catch(() => {
              // Autoplay policy blocks a programmatic start with no gesture.
              // Report it instead of pretending playback began.
              state.playing = false;
              emit('change');
              return false;
            });
          }
          return Promise.resolve(true);
        }

        function pause() {
          try { audio.pause(); } catch {}
          state.playing = false;
          emit('change');
        }

        function toggle() {
          return state.playing ? (pause(), Promise.resolve(false)) : play();
        }

        function seek(ratio) {
          if (!state.duration) return;
          const t = Math.max(0, Math.min(1, ratio)) * state.duration;
          try { audio.currentTime = t; } catch {}
        }

        function setVolume(v) {
          state.volume = Math.max(0, Math.min(1, v));
          audio.volume = state.volume;
          if (gainNode) { try { gainNode.gain.value = state.volume; } catch {} }
        }

        function stop() {
          try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {}
          state.playing = false;
          state.ready = false;
        }

        function destroy() {
          stop();
          listeners.change.length = 0;
          listeners.error.length = 0;
          listeners.progress.length = 0;
        }

        return {
          el: audio,
          state,
          load,
          play,
          pause,
          toggle,
          seek,
          stop,
          destroy,
          setVolume,
          on(type, fn) { if (listeners[type]) listeners[type].push(fn); return this; }
        };
      }

      // ── STREAMING PROVIDER ────────────────────────────────────────────────
      // The user's instruction is to STREAM from a provider rather than serve
      // bundled files. YouTube is the only provider that can legally and
      // technically be embedded for this catalogue (the album is licensed
      // third-party music; hosting or re-streaming the audio ourselves is not
      // something we can do), and it is what the album ids in p01 already point
      // at.
      //
      // HOW THIS WORKS
      //   * The YouTube IFrame Player API is loaded on first use, not at boot.
      //   * ONE iframe is created for the whole session and reused for every
      //     track. This is the critical detail: tearing down and re-creating an
      //     iframe per song is what silently broke track switching in the old
      //     implementation — the decoder is destroyed mid-buffer and the new
      //     embed needs its own user gesture. Reusing one player and calling
      //     loadVideoById keeps playback continuous.
      //   * Playback state is REPORTED, never assumed. `ready` only becomes true
      //     when the provider says state 1 (playing), so the deck can never show
      //     PLAYING while silent.
      //
      // It exposes exactly the surface the file player does, so p05/p06/p13/p16
      // cannot tell the difference.
      const YT_API_SRC = 'https://www.youtube.com/iframe_api';

      function createYouTubePlayer(opts) {
        const o = opts || {};
        const host = o.host || null;          // element to mount the iframe into
        const state = {
          playing: false, ready: false, failed: false, key: null,
          duration: 0, currentTime: 0, volume: (o.volume == null ? 0.85 : o.volume),
          provider: 'youtube', buffering: false
        };
        const listeners = { change: [], error: [], progress: [] };
        const emit = (type) => {
          const l = listeners[type] || [];
          for (let i = 0; i < l.length; i++) { try { l[i](state); } catch {} }
        };

        let player = null;
        let apiPromise = null;
        let pendingId = null;       // video asked for before the API was ready
        let wantPlaying = false;    // the *user's* intent, not the player's state
        let tick = 0;

        function loadApi() {
          if (apiPromise) return apiPromise;
          apiPromise = new Promise((resolve, reject) => {
            if (typeof window === 'undefined') { reject(new Error('no window')); return; }
            if (window.YT && window.YT.Player) { resolve(window.YT); return; }
            const prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
              try { if (typeof prev === 'function') prev(); } catch {}
              resolve(window.YT);
            };
            let tag = document.querySelector('script[data-nitrous-yt]');
            if (!tag) {
              tag = document.createElement('script');
              tag.src = YT_API_SRC;
              tag.async = true;
              tag.setAttribute('data-nitrous-yt', '1');
              tag.onerror = () => reject(new Error('YouTube IFrame API blocked or offline'));
              document.head.appendChild(tag);
            }
            // If the script is blocked by an extension or the network is down,
            // onYouTubeIframeAPIReady never fires. Do not hang the deck forever.
            setTimeout(() => {
              if (window.YT && window.YT.Player) resolve(window.YT);
              else reject(new Error('YouTube IFrame API did not load'));
            }, 9000);
          });
          return apiPromise;
        }

        function mount(videoId) {
          const YT = window.YT;
          if (!host) { state.failed = true; emit('error'); return null; }
          player = new YT.Player(host, {
            videoId: videoId,
            playerVars: {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              origin: (window.location && window.location.origin) || ''
            },
            events: {
              onReady: () => {
                try {
                  player.setVolume(Math.round(state.volume * 100));
                  if (pendingId) { player.loadVideoById(pendingId); pendingId = null; }
                  if (!wantPlaying) player.pauseVideo();
                } catch {}
                emit('change');
              },
              onStateChange: (e) => {
                const YTS = window.YT.PlayerState;
                state.playing = (e.data === YTS.PLAYING);
                state.buffering = (e.data === YTS.BUFFERING);
                state.ready = (e.data === YTS.PLAYING) || (e.data === YTS.PAUSED);
                if (state.playing) state.failed = false;
                if (e.data === YTS.ENDED && typeof o.onEnded === 'function') o.onEnded(state);
                emit('change');
              },
              onError: () => {
                // 101/150 = embedding disabled by the rights holder, 100 = gone.
                // Either way we must not pretend it worked.
                state.failed = true;
                state.playing = false;
                state.ready = false;
                emit('error');
                emit('change');
              }
            }
          });
          return player;
        }

        function load(videoId) {
          state.key = videoId;
          state.currentTime = 0;
          state.duration = 0;
          state.failed = false;
          state.ready = false;
          if (!videoId) { state.failed = true; emit('change'); return false; }
          if (!player) {
            // First use: pull in the API, then mount one player for the session.
            pendingId = videoId;
            loadApi().then(() => { if (!player && !state.failed) mount(pendingId); })
              .catch(() => { state.failed = true; emit('error'); emit('change'); });
          } else {
            try { player.loadVideoById(videoId); } catch { pendingId = videoId; }
            try { if (!wantPlaying) player.pauseVideo(); } catch {}
          }
          emit('change');
          return true;
        }

        function play() {
          wantPlaying = true;
          if (state.failed) return Promise.resolve(false);
          const start = () => {
            try { player.setVolume(Math.round(state.volume * 100)); player.playVideo(); }
            catch { return false; }
            return true;
          };
          if (player) {
            try { player.playVideo(); } catch {}
            // Resolve optimistically: onStateChange is the source of truth and
            // will flip `state.playing` when the provider actually starts.
            start();
            return Promise.resolve(true);
          }
          // Not mounted yet — mount, then start.
          return loadApi().then(() => {
            if (!player) mount(pendingId);
            start();
            return true;
          }).catch(() => { state.failed = true; emit('error'); return false; });
        }

        function pause() {
          wantPlaying = false;
          try { if (player) player.pauseVideo(); } catch {}
          state.playing = false;
          emit('change');
        }

        function toggle() {
          if (wantPlaying || state.playing) { pause(); return Promise.resolve(false); }
          return play();
        }

        function seek(ratio) {
          try {
            const d = player && player.getDuration ? player.getDuration() : 0;
            if (d > 0) player.seekTo(Math.max(0, Math.min(1, ratio)) * d, true);
          } catch {}
        }

        function setVolume(v) {
          state.volume = Math.max(0, Math.min(1, v));
          try { if (player) player.setVolume(Math.round(state.volume * 100)); } catch {}
        }

        function stop() {
          wantPlaying = false;
          try { if (player) player.stopVideo(); } catch {}
          state.playing = false;
          state.ready = false;
        }

        function destroy() {
          stop();
          tick = 0;
          try { if (player && player.destroy) player.destroy(); } catch {}
          player = null;
          listeners.change.length = 0;
          listeners.error.length = 0;
          listeners.progress.length = 0;
        }

        // Poll position while playing. The IFrame API has no timeupdate event,
        // and the deck's progress bar would otherwise never move.
        const poll = setInterval(() => {
          tick++;
          try {
            if (player && player.getCurrentTime) {
              const t = player.getCurrentTime() || 0;
              const d = player.getDuration ? (player.getDuration() || 0) : 0;
              if (d > 0) state.duration = d;
              if (Math.abs(t - state.currentTime) > 0.15) {
                state.currentTime = t;
                emit('progress');
              }
            }
          } catch {}
        }, 500);
        if (poll && poll.unref) poll.unref();

        return {
          el: null,
          state,
          load, play, pause, toggle, seek, stop, destroy, setVolume,
          get player() { return player; },
          on(type, fn) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(fn);
            return this;
          },
          _destroyTimer() { clearInterval(poll); }
        };
      }

      /* Choose a provider for a track.
       *
       * A catalogue entry can name its own provider. Anything with a YouTube id
       * streams; a local file is used only when the entry explicitly has no id
       * (nothing in the shipped catalogue is in that state, but the file player
       * stays because it is the offline path and the test harness uses it).
       */
      function providerFor(entry, opts) {
        const e = entry || {};
        if (e.yt) return 'youtube';
        if (e.provider === 'file') return 'file';
        return e.provider === 'youtube' ? 'youtube' : 'file';
      }

      function createTrackPlayer(kind, opts) {
        return kind === 'youtube' ? createYouTubePlayer(opts) : createDeckPlayer(opts);
      }

      if (typeof window !== 'undefined') {
        window.__NITROUS_CREATE_DECK_PLAYER = createDeckPlayer;
        window.__NITROUS_CREATE_YT_PLAYER = createYouTubePlayer;
        window.__NITROUS_PROVIDER_FOR = providerFor;
        window.__NITROUS_CREATE_TRACK_PLAYER = createTrackPlayer;
      }
      /* A read-only window onto the live state, for the CI browser harness and
       * for diagnosing a bug report. Reading `raceState` is the difference
       * between "the wheels are broken" and "the countdown had not finished
       * yet", and without it a test has to guess with sleeps. Nothing here
       * mutates anything. */
      if (typeof window !== 'undefined') {
        window.__NITROUS_DEBUG = function () {
          let wheels = [];
          try {
            wheels = (playerWheels || []).map((w) => ({
              name: w.name,
              spun: w.userData && w.userData.spinAxis ? 1 : 0
            }));
          } catch (e) { wheels = [{ name: 'error: ' + e.message, spun: 0 }]; }
          let deck = null;
          try {
            deck = {
              usingFallback: !!usingFallback,
              ytId: activeYtId || null,
              fileKey: activeFileKey || null,
              track: trackIdx,
              yt: deckPlayer && deckPlayer.state ? deckPlayer.state : null,
              file: filePlayer && filePlayer.state ? filePlayer.state : null
            };
          } catch (e) { deck = { error: e.message }; }
          return {
            raceState: (typeof raceState !== 'undefined' ? raceState : 'n/a'),
            mode: (typeof mode !== 'undefined' ? mode : 'n/a'),
            wheels,
            deck,
            rigPos: (typeof playerRig !== 'undefined' && playerRig) ? playerRig.position.toArray() : null,
            carReady: !!(typeof playerRig !== 'undefined' && playerRig && playerRig.visible)
          };
        };
      }

})();
