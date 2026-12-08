/* js/nitrous/p02.js — mount() entry: route sectors + camera presets
   SPLIT PART 2 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
    mount(ctx) {
      const { viewport, threeKit } = ctx;
      const savedName = (() => {
        try {
          const g = localStorage.getItem(STORE_USER);
          if (g && g !== 'DRIVER') return g;
        } catch {}
        const u = hub.getUsername ? hub.getUsername() : '';
        return (u && u !== 'Traveler') ? u.toUpperCase().slice(0, 14) : 'DRIVER';
      })();

      const ROUTE_SECTORS = [
        // bgHex is the horizon tint the sky image is graded toward, so the
        // backdrop photo and the 3D haze agree per city.
        { lv: 1, name: 'STUTTGART',   at: 0.00, rivalMul: 0.78, fogHex: 0xd4d4d0, bgHex: 0xc9ccd2, label: 'STAGE 1 / 4 · STUTTGART LAUNCH TUNNEL' },
        { lv: 2, name: 'HOUSTON',     at: 0.25, rivalMul: 0.90, fogHex: 0x16141d, bgHex: 0x191325, label: 'STAGE 2 / 4 · HOUSTON NIGHT LOOP' },
        { lv: 3, name: 'NEW YORK',    at: 0.50, rivalMul: 1.02, fogHex: 0x101722, bgHex: 0x0b1420, label: 'STAGE 3 / 4 · NEW YORK TUNNEL RUN' },
        { lv: 4, name: 'LOS ANGELES', at: 0.75, rivalMul: 1.12, fogHex: 0x1d1720, bgHex: 0x241a1c, label: 'STAGE 4 / 4 · LOS ANGELES FINAL SPRINT' }
      ];
      let activeSectorIdx = 0;
      let garagePreset = 'garage';
      const GARAGE_PRESETS = {
        studio:     { ang: -0.72, pitch: 0.20, dist: 6.8 },
        garage:     { ang:  0.34, pitch: 0.22, dist: 7.4 },
        collection: { ang:  1.12, pitch: 0.28, dist: 7.6 }
      };
      let targetOrbit = null;

      // Mutable user-ordered track queues (filtered to NITROUS album only!)
      let TRACKS = loadOrderedList(STORE_TRACK_ORDER, DEFAULT_TRACKS, 'key').filter((t) => t.key !== 'e85');
      if (!TRACKS.length) TRACKS = DEFAULT_TRACKS.map((x) => ({ ...x }));
      let albumQueue = loadOrderedList(STORE_ALBUM_ORDER, DEFAULT_ALBUM_16, 'n');
      let queueTab = 'deck'; // 'deck' (4 NITROUS YT) | 'album' (16 NITROUS highway songs)
