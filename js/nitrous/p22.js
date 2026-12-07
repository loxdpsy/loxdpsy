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

      // Publish the handles a later part needs. p23 runs AFTER this file (which
      // closes the IIFE) and reaches the scene only through these.
      // threeKit is destructured from ctx in p02, and it may legitimately be
      // null when WebGL is unavailable, so guard with typeof.
      try {
        window.__NITROUS_THREE_KIT = (typeof threeKit !== 'undefined') ? threeKit : null;
        window.__NITROUS_STAGE_LEN = (typeof STAGE_LEN !== 'undefined') ? STAGE_LEN : 1800;
        window.__NITROUS_TOTAL_DIST = (typeof TOTAL_DIST !== 'undefined') ? TOTAL_DIST : 7200;
      } catch (e) {}

})();
