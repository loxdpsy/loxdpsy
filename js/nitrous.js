  (function initDonToliverNitrous() {
    const byId = (id) => document.getElementById(id);
    const pageEl = byId('dontoliver');
    if (!pageEl) return;

    const SH = 'https://cdn.shopify.com/s/files/1/0658/5309/6100/files/';
    const q = (file, w) => SH + file + (file.includes('?') ? '&' : '?') + 'width=' + (w || 720);
    const SHARE_FB = 'https://dontoliver.com/cdn/shop/files/nitrous_share_image.jpg?v=1794953949&width=1200';
    const HISS_CC0 = 'https://cdn.freesound.org/previews/234/234782_3501487-hq.mp3'; // wubitog #234782 (CC0)
    const BOOM_GIF_1 = SH + '7-first-cover-boomerang-loop.gif?v=1796336113';
    const BOOM_GIF_2 = SH + '5-signing-boomerang-loop.gif?v=1796336480';

    const FX_KEY = 'loxdpsy_dt_fx_v1';
    const SAVED_KEY = 'loxdpsy_dt_saved_v1';
    const isRm = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSfxOn = () => !(window.GenshinSFX && typeof window.GenshinSFX.isEnabled === 'function' && !window.GenshinSFX.isEnabled());

    let dtFxEnabled = true;
    try { dtFxEnabled = localStorage.getItem(FX_KEY) !== 'off'; } catch {}
    if (isRm()) dtFxEnabled = false;

    let savedIds = [];
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      if (Array.isArray(raw)) savedIds = raw.filter((x) => typeof x === 'string').slice(0, 24);
    } catch {}

    // Single-voice audio guard for NITROUS pressurized hiss SFX (zero spam, zero songs)
    let dtAudio = null;
    let dtAudioCtx = null;
    let dtLoaderGen = 0;
    let dtLoaderTimers = [];
    let dtLoaderRaf = 0;

    function stopDtAudio() {
      if (dtAudio) {
        try { dtAudio.pause(); dtAudio.currentTime = 0; dtAudio.src = ''; } catch {}
        dtAudio = null;
      }
    }
    window.__giStopDonToliverAudio = stopDtAudio;

    function playNitrousHiss(gain) {
      if (!isSfxOn()) return;
      stopDtAudio();
      const vol = Math.min(0.65, Math.max(0.12, gain || 0.42));
      if (typeof Audio !== 'undefined') {
        try {
          const a = new Audio(HISS_CC0);
          a.crossOrigin = 'anonymous';
          a.referrerPolicy = 'no-referrer';
          a.volume = vol;
          dtAudio = a;
          const p = a.play();
          if (p && p.catch) p.catch(() => playSynthPurge(vol));
        } catch { playSynthPurge(vol); }
      } else {
        playSynthPurge(vol);
      }
      playSynthSubSwell(vol * 0.45);
    }

    function getDtCtx() {
      if (typeof window === 'undefined') return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!dtAudioCtx) { try { dtAudioCtx = new AC(); } catch { return null; } }
      if (dtAudioCtx.state === 'suspended') { try { dtAudioCtx.resume(); } catch {} }
      return dtAudioCtx;
    }

    function playSynthPurge(vol) {
      const ctx = getDtCtx();
      if (!ctx) return;
      try {
        const dur = 0.72;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          const t = i / data.length;
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8) * (t < 0.04 ? t / 0.04 : 1);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, ctx.currentTime);
        bp.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + dur);
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * 0.35, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(bp); bp.connect(g); g.connect(ctx.destination);
        src.start();
      } catch {}
    }

    function playSynthSubSwell(vol) {
      const ctx = getDtCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(52, now);
        osc.frequency.exponentialRampToValueAtTime(118, now + 0.36);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.85);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.22, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
        osc.connect(lp); lp.connect(g); g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      } catch {}
    }

    // Resilient Shopify image wiring (checks immediate failure too!)
    function wireDtImg(img, fallbacks) {
      if (!img) return;
      const list = (fallbacks || []).filter(Boolean);
      if (img.getAttribute('data-dt-fallback')) list.unshift(img.getAttribute('data-dt-fallback'));
      let idx = 0;
      const advance = () => {
        if (idx >= list.length) return;
        const next = list[idx++];
        if (next && img.src !== next) img.src = next;
      };
      img.addEventListener('error', advance);
      if (img.complete && img.naturalWidth === 0) advance();
    }
    pageEl.querySelectorAll('img[data-dt-fallback]').forEach((im) => wireDtImg(im, [SHARE_FB]));
    const ldCov = document.querySelector('#dt-loader-veil img[data-dt-fallback]');
    if (ldCov) wireDtImg(ldCov, [SHARE_FB]);

    // 10 Official NITROUS Editions (faithful 2x5 layout from dontoliver.com)
    const DT_EDITIONS = [
      {
        id: 'digital',
        cat: 'digital',
        flag: 'INCLUDES EXCLUSIVE TRACKS',
        flagKind: 'yellow',
        title: 'NITROUS DIGITAL ALBUM',
        price: '$5.99',
        handle: 'nitrous-digital-album',
        sku: 'DT-NITROUS-DIG-2026',
        desc: 'Official full 16-track NITROUS digital download from dontoliver.com featuring two exclusive bonus .WAV tracks: "OKINAWA" and "ORCHID".',
        gallery: [q('NITROUSDIGITALALBUM.png?v=1796344643', 900), SHARE_FB],
        img: q('NITROUSDIGITALALBUM.png?v=1796344643', 680),
        alt: ''
      },
      {
        id: 'cf-caliper',
        cat: 'cd',
        flag: 'FIRST PRESSING · SIGNED',
        flagKind: 'signed',
        title: 'CARBON FIBER CALIPER CD',
        price: '$16.99',
        handle: 'nitrous-carbon-fiber-caliper-signed-cd-yellow',
        sku: '810240502284',
        desc: 'Carbon fiber printed sleeve packaging with precision die-cut window exposing an interchangeable Porsche-inspired brake caliper & drilled rotor CD. Switch color swatches below.',
        swatches: [
          { name: 'Yellow', hex: '#f5d800', handle: 'nitrous-carbon-fiber-caliper-signed-cd-yellow', sku: '810240502284',
            img: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_YELLOW_01-bc98cb6efaa24511a0fcc6762100a62a.png?v=1796168003', 680),
            alt: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_YELLOW_03-f6c5d5458ae64416bf66e49312a98b95.png?v=1796168015', 680),
            gallery: [
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_YELLOW_01-bc98cb6efaa24511a0fcc6762100a62a.png?v=1796168003', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_YELLOW_03-f6c5d5458ae64416bf66e49312a98b95.png?v=1796168015', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_YELLOW_04-fb433b10112b4562a8103fa591226c79.png?v=1796163409', 900)
            ] },
          { name: 'White', hex: '#f4f4f5', handle: 'nitrous-carbon-fiber-caliper-signed-cd-white', sku: '810240502321',
            img: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_WHITE_01-6fd22e50b846466bb727c37d96e8cde5.png?v=1796168001', 680),
            alt: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_WHITE_03-5550cbf0a2884397af9ad1ca37d063e2.png?v=1796168014', 680),
            gallery: [
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_WHITE_01-6fd22e50b846466bb727c37d96e8cde5.png?v=1796168001', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_WHITE_03-5550cbf0a2884397af9ad1ca37d063e2.png?v=1796168014', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_WHITE_04-6b6aad7bb1df4f2e9c030b5d2ac0d45f.png?v=1796163409', 900)
            ] },
          { name: 'Gray', hex: '#71717a', handle: 'nitrous-carbon-fiber-caliper-signed-cd-gray', sku: '810240502345',
            img: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_GRAY_01-5cef34a588c74aa3b728057b535e587f.png?v=1796168004', 680),
            alt: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_GRAY_03-56b8cfcfa05f4b27b004e633c00ee9e3.png?v=1796168016', 680),
            gallery: [
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_GRAY_01-5cef34a588c74aa3b728057b535e587f.png?v=1796168004', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_GRAY_03-56b8cfcfa05f4b27b004e633c00ee9e3.png?v=1796168016', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_GRAY_04-4c56ee6f4f17479b8fae00772e0fdd95.png?v=1796163409', 900)
            ] },
          { name: 'Black', hex: '#141518', handle: 'nitrous-carbon-fiber-caliper-signed-cd-black', sku: '810240502307',
            img: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_BLACK_01-5161ac3f579c425dacca0b826673fc7e.png?v=1796168000', 680),
            alt: q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_BLACK_03-97fab050c2524dca98f321dc65427fcd.png?v=1796168011', 680),
            gallery: [
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_BLACK_01-5161ac3f579c425dacca0b826673fc7e.png?v=1796168000', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_BLACK_03-97fab050c2524dca98f321dc65427fcd.png?v=1796168011', 900),
              q('NITROUS_CARBON_FIBER_CALIPER_SIGNED_CD_BLACK_04-153da652841a46e18fcf5096a65fa4f2.png?v=1796163409', 900)
            ] }
        ]
      },
      {
        id: 'matte-caliper',
        cat: 'cd',
        flag: 'FIRST PRESSING · SIGNED',
        flagKind: 'signed',
        title: 'MATTE CALIPER CD',
        price: '$16.99',
        handle: 'nitrous-matte-caliper-signed-cd-yellow',
        sku: '810240502369',
        desc: 'Matte architectural printed sleeve with precision die-cut caliper window and interchangeable brake caliper CD signed by Don Toliver.',
        swatches: [
          { name: 'Yellow', hex: '#f5d800', handle: 'nitrous-matte-caliper-signed-cd-yellow', sku: '810240502369',
            img: q('NITROUS_MATTE_CALIPER_SIGNED_CD_YELLOW_01-5b537224b5084e149df1b82d7717dd51.png?v=1796168015', 680),
            alt: q('NITROUS_MATTE_CALIPER_SIGNED_CD_YELLOW_03-d8e95588dc8a4780a336788bce417ec9.png?v=1796168015', 680),
            gallery: [
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_YELLOW_01-5b537224b5084e149df1b82d7717dd51.png?v=1796168015', 900),
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_YELLOW_03-d8e95588dc8a4780a336788bce417ec9.png?v=1796168015', 900)
            ] },
          { name: 'White', hex: '#f4f4f5', handle: 'nitrous-matte-caliper-signed-cd-white', sku: '810240502406',
            img: q('NITROUS_MATTE_CALIPER_SIGNED_CD_WHITE_01-463c01c028c04b809071a7fd5554d99b.png?v=1796168015', 680),
            alt: q('NITROUS_MATTE_CALIPER_SIGNED_CD_WHITE_03-77018607374a4b6d930476ce51c6af97.png?v=1796168013', 680),
            gallery: [
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_WHITE_01-463c01c028c04b809071a7fd5554d99b.png?v=1796168015', 900),
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_WHITE_03-77018607374a4b6d930476ce51c6af97.png?v=1796168013', 900)
            ] },
          { name: 'Gray', hex: '#71717a', handle: 'nitrous-matte-caliper-signed-cd-gray', sku: '810240502420',
            img: q('NITROUS_MATTE_CALIPER_SIGNED_CD_GRAY_01-719e873d05a44d7989ea4473fdb20208.png?v=1796168016', 680),
            alt: q('NITROUS_MATTE_CALIPER_SIGNED_CD_GRAY_03-5dab5e693b0c4f32be35eef7c81eb3ff.png?v=1796168015', 680),
            gallery: [
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_GRAY_01-719e873d05a44d7989ea4473fdb20208.png?v=1796168016', 900),
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_GRAY_03-5dab5e693b0c4f32be35eef7c81eb3ff.png?v=1796168015', 900)
            ] },
          { name: 'Black', hex: '#141518', handle: 'nitrous-matte-caliper-signed-cd-black', sku: '810240502383',
            img: q('NITROUS_MATTE_CALIPER_SIGNED_CD_BLACK_01-e5d4c463d9cd4e38b3beeeade8271875.png?v=1796168015', 680),
            alt: q('NITROUS_MATTE_CALIPER_SIGNED_CD_BLACK_03-83779fab64a647ac93da1402c1e71b0c.png?v=1796168010', 680),
            gallery: [
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_BLACK_01-e5d4c463d9cd4e38b3beeeade8271875.png?v=1796168015', 900),
              q('NITROUS_MATTE_CALIPER_SIGNED_CD_BLACK_03-83779fab64a647ac93da1402c1e71b0c.png?v=1796168010', 900)
            ] }
        ]
      },
      {
        id: 'vinyl-std',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL',
        price: '$28.00 · SIGNED $33',
        handle: 'nitrous-vinyl',
        sku: '810240502017',
        desc: 'Standard First Pressing black vinyl LP inside heavy printed sleeve jacket. Also issued in hand-signed edition ($33.00).',
        img: q('NITROUSVINYL01.png?v=1796172188', 680),
        alt: q('NITROUSVINYL02.png?v=1796172186', 680),
        gallery: [
          q('NITROUSVINYL01.png?v=1796172188', 900),
          q('NITROUSVINYL02.png?v=1796172186', 900),
          q('NITROUSVINYL03.png?v=1796172187', 900),
          q('NITROUS_SIGNED_VINYL_01-9dc57e7d8e844824b2d954a1651b72e6.png?v=1796169874', 900),
          BOOM_GIF_1
        ]
      },
      {
        id: 'vinyl-c1',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL (COVER 1)',
        price: '$28.00',
        handle: 'nitrous-vinyl-cover-1',
        sku: '810240500709',
        desc: 'Alternate Collector Cover 1 First Pressing black vinyl disc with sleeve jacket.',
        img: q('NITROUS_VINYL__COVER_1__01-b65119a39af84f99ba66c03a9a9ad977.png?v=1796169712', 680),
        alt: q('NITROUS_VINYL__COVER_1__02-9528bc10878d4c04b9b2d49e99e7e078.png?v=1796173096', 680),
        gallery: [
          q('NITROUS_VINYL__COVER_1__01-b65119a39af84f99ba66c03a9a9ad977.png?v=1796169712', 900),
          q('NITROUS_VINYL__COVER_1__02-9528bc10878d4c04b9b2d49e99e7e078.png?v=1796173096', 900),
          q('NITROUS_VINYL__COVER_1__03-65de244da589468ba19f50d5f093fa0b.png?v=1796173120', 900),
          q('NITROUS_SIGNED_VINYL__COVER_1__01-0c4552b70d454d9599606572d42adf67.png?v=1796169983', 900)
        ]
      },
      {
        id: 'vinyl-c2',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL (COVER 2)',
        price: '$28.00',
        handle: 'nitrous-vinyl-cover-2',
        sku: '810240500747',
        desc: 'Alternate Collector Cover 2 First Pressing black vinyl disc. Hover to inspect reverse sleeve; signed edition includes boomerang studio loop.',
        img: q('NITROUSVINYL_COVER2_01_b3ba8d3e-3e69-4d32-a59c-f715959bda6f.png?v=1796180265', 680),
        alt: q('NITROUSVINYL_COVER2_02.png?v=1796168374', 680),
        gallery: [
          q('NITROUSVINYL_COVER2_01_b3ba8d3e-3e69-4d32-a59c-f715959bda6f.png?v=1796180265', 900),
          q('NITROUSVINYL_COVER2_02.png?v=1796168374', 900),
          q('NITROUSVINYL_COVER2_03.png?v=1796168374', 900),
          BOOM_GIF_2
        ]
      },
      {
        id: 'vinyl-c3',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL (COVER 3)',
        price: '$28.00',
        handle: 'nitrous-vinyl-cover-3',
        sku: '810240501935',
        desc: 'Alternate Collector Cover 3 First Pressing black vinyl LP inside heavy printed sleeve jacket.',
        img: q('NITROUS_VINYL__COVER_3__01-6f347c8e13d149f3981c12cf729c1216.png?v=1796169765', 680),
        alt: q('NITROUS_VINYL__COVER_3__03-50cd7706279a485ba2c2ed9800cc22ca.png?v=1796169819', 680),
        gallery: [
          q('NITROUS_VINYL__COVER_3__01-6f347c8e13d149f3981c12cf729c1216.png?v=1796169765', 900),
          q('NITROUS_VINYL__COVER_3__03-50cd7706279a485ba2c2ed9800cc22ca.png?v=1796169819', 900),
          q('NITROUS_SIGNED_VINYL__COVER_3__01-d7a162d585c347d6a8cf1106e96c6c6a.png?v=1796170037', 900)
        ]
      },
      {
        id: 'vinyl-c4',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL (COVER 4)',
        price: '$28.00',
        handle: 'nitrous-vinyl-cover-4',
        sku: '810240501959',
        desc: 'Alternate Collector Cover 4 First Pressing black vinyl LP (No. 19 Porsche 919 Hybrid rollout edition).',
        img: q('NITROUSVINYL_COVER4_01.png?v=1796168303', 680),
        alt: q('NITROUSVINYL_COVER4_02.png?v=1796168301', 680),
        gallery: [
          q('NITROUSVINYL_COVER4_01.png?v=1796168303', 900),
          q('NITROUSVINYL_COVER4_02.png?v=1796168301', 900),
          q('NITROUSVINYL_COVER4_03.png?v=1796168302', 900),
          q('NITROUSSIGNEDVINYL_COVER4_01.png?v=1796168332', 900)
        ]
      },
      {
        id: 'vinyl-c5',
        cat: 'vinyl',
        flag: 'FIRST PRESSING',
        title: 'NITROUS VINYL (COVER 5)',
        price: '$28.00',
        handle: 'nitrous-vinyl-cover-5',
        sku: '810240501973',
        desc: 'Alternate Collector Cover 5 First Pressing black vinyl LP inside printed sleeve jacket.',
        img: q('NITROUSVINYL_COVER5_01.png?v=1796168802', 680),
        alt: q('NITROUSVINYL_COVER5_02.png?v=1796168800', 680),
        gallery: [
          q('NITROUSVINYL_COVER5_01.png?v=1796168802', 900),
          q('NITROUSVINYL_COVER5_02.png?v=1796168800', 900),
          q('NITROUSVINYL_COVER5_03.png?v=1796168801', 900),
          q('NITROUSSIGNEDVINYL_COVER5_01.png?v=1796168778', 900)
        ]
      },
      {
        id: 'jewel-cd',
        cat: 'cd',
        flag: 'FIRST PRESSING · SIGNED',
        flagKind: 'signed',
        title: 'NITROUS SIGNED CD',
        price: '$12.99',
        handle: 'nitrous-signed-cd',
        sku: '810240502628',
        desc: 'Official First Pressing Jewel Case CD signed by Don Toliver. Switch between Standard, Cover 1, Cover 2, and Cover 4 sleeves below.',
        swatches: [
          { name: 'Standard', hex: '#d4d4d8', handle: 'nitrous-signed-cd', sku: '810240502628',
            img: q('NITROUS_SIGNED_CD_01-4d866683ed654b6aa8b6c259c77b1e1d.png?v=1796150695', 680),
            alt: q('NITROUS_SIGNED_CD__COVER_3__02-cde5eee7845f4c8ab29d172cccbd6b02.png?v=1796058957', 680),
            gallery: [q('NITROUS_SIGNED_CD_01-4d866683ed654b6aa8b6c259c77b1e1d.png?v=1796150695', 900), q('NITROUS_SIGNED_CD__COVER_3__02-cde5eee7845f4c8ab29d172cccbd6b02.png?v=1796058957', 900)] },
          { name: 'Cover 1', hex: '#0a2288', handle: 'nitrous-signed-cd-cover-1', sku: '810240500730',
            img: q('NITROUS_SIGNED_CD__COVER_1__01-036ef52b418e42d3a0b059fbeb0fdbb0.png?v=1796173495', 680),
            alt: q('NITROUS_SIGNED_CD__COVER_1__02-da9ee49060444af4a7b4538101e6de8d.png?v=1796173523', 680),
            gallery: [q('NITROUS_SIGNED_CD__COVER_1__01-036ef52b418e42d3a0b059fbeb0fdbb0.png?v=1796173495', 900), q('NITROUS_SIGNED_CD__COVER_1__02-da9ee49060444af4a7b4538101e6de8d.png?v=1796173523', 900)] },
          { name: 'Cover 2', hex: '#f5d800', handle: 'nitrous-signed-cd-cover-2', sku: '810240500778',
            img: q('NITROUSSIGNEDCD_COVER2_01.png?v=1796180467', 680),
            alt: q('NITROUSSIGNEDCD_COVER2_02.png?v=1796180467', 680),
            gallery: [q('NITROUSSIGNEDCD_COVER2_01.png?v=1796180467', 900), q('NITROUSSIGNEDCD_COVER2_02.png?v=1796180467', 900)] },
          { name: 'Cover 4', hex: '#27272a', handle: 'nitrous-signed-cd-cover-4', sku: '810240502567',
            img: q('NITROUS_SIGNED_CD__COVER_4__01-0e33f98c698b418cae5359e44e08a88a.png?v=1796149300', 680),
            alt: q('NITROUS_SIGNED_CD__COVER_4__02-fe2c13a8101f4e6aae12616008519280.png?v=1796149300', 680),
            gallery: [q('NITROUS_SIGNED_CD__COVER_4__01-0e33f98c698b418cae5359e44e08a88a.png?v=1796149300', 900), q('NITROUS_SIGNED_CD__COVER_4__02-fe2c13a8101f4e6aae12616008519280.png?v=1796149300', 900)] }
        ]
      },
      {
        id: 'tee-road',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'ENGINEERED ON THE ROAD TEE',
        price: '$40.00',
        handle: 'i-engineered-on-the-road-tee',
        sku: 'DT-NITROUS-TEE-01',
        desc: 'Official heavyweight NITROUS capsule graphic tee inspired by the Stuttgart-Zuffenhausen Porsche Museum short film. Hover to flip to back print.',
        img: 'https://dontoliver.com/cdn/shop/files/ENGINEERED_ON_THE_ROAD_TEE_01-5c813acff3cc408ab1c7ea409d2e5783.png?v=1796354951&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/ENGINEERED_ON_THE_ROAD_TEE_02-b25f0ef3e37b4aaf975a057df07ca174.png?v=1796149264&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/ENGINEERED_ON_THE_ROAD_TEE_01-5c813acff3cc408ab1c7ea409d2e5783.png?v=1796354951&width=900',
          'https://dontoliver.com/cdn/shop/files/ENGINEERED_ON_THE_ROAD_TEE_02-b25f0ef3e37b4aaf975a057df07ca174.png?v=1796149264&width=900',
          'https://dontoliver.com/cdn/shop/files/ENGINEEREDONTHEROADTEE03.png?v=1796176501&width=900'
        ]
      },
      {
        id: 'tee-crew',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'NITROUS CREW TEE',
        price: '$40.00',
        handle: 'i-nitrous-crew-tee',
        sku: 'DT-NITROUS-TEE-02',
        desc: 'Official NITROUS pit-crew studio tee from dontoliver.com. Hover to preview alternate studio angle.',
        img: 'https://dontoliver.com/cdn/shop/files/NITROUS_CREW_TEE_01-bee6c74c3f4648bdbf2f5b5ecec70e84.png?v=1796354896&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/NITROUS_CREW_TEE_02-efd5b0e04ab04bada451a5b3a095b877.png?v=1796354897&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/NITROUS_CREW_TEE_01-bee6c74c3f4648bdbf2f5b5ecec70e84.png?v=1796354896&width=900',
          'https://dontoliver.com/cdn/shop/files/NITROUS_CREW_TEE_02-efd5b0e04ab04bada451a5b3a095b877.png?v=1796354897&width=900',
          'https://dontoliver.com/cdn/shop/files/NITROUS_CREW_TEE_03-3d1d923bfccf46e08b671271d11737d5.png?v=1796350759&width=900'
        ]
      },
      {
        id: 'tee-cover',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'NITROUS COVER TEE',
        price: '$40.00',
        handle: 'i-nitrous-cover-tee',
        sku: 'DT-NITROUS-TEE-03',
        desc: 'Official NITROUS album cover tee featuring the No. 19 Porsche 919 Hybrid. Hover for back view.',
        img: 'https://dontoliver.com/cdn/shop/files/NITROUS_COVER_TEE_01-2454c3681fb8490fa297cd550407b65e.png?v=1796354838&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/NITROUS_COVER_TEE_02-eb0d5577cc374512b48a3e439a3f98c8.png?v=1796354838&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/NITROUS_COVER_TEE_01-2454c3681fb8490fa297cd550407b65e.png?v=1796354838&width=900',
          'https://dontoliver.com/cdn/shop/files/NITROUS_COVER_TEE_02-eb0d5577cc374512b48a3e439a3f98c8.png?v=1796354838&width=900',
          'https://dontoliver.com/cdn/shop/files/NITROUS_COVER_TEE_03-1ec191f76eaf4f0ebad39adb09173eca.png?v=1796350542&width=900'
        ]
      },
      {
        id: 'tee-cover2',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'COVER 2 TEE',
        price: '$40.00',
        handle: 'i-cover-2-tee',
        sku: 'DT-NITROUS-TEE-04',
        desc: 'Official helmet-visor eyes Cover 2 graphic tee from dontoliver.com. Hover for back print.',
        img: 'https://dontoliver.com/cdn/shop/files/COVER_2_TEE_01-f330cafe5082471b9dfd9299194928a5.png?v=1796354721&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/COVER_2_TEE_02-dfd29ab562a34411ada6aae0b13c5bf9.png?v=1796354720&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/COVER_2_TEE_01-f330cafe5082471b9dfd9299194928a5.png?v=1796354721&width=900',
          'https://dontoliver.com/cdn/shop/files/COVER_2_TEE_02-dfd29ab562a34411ada6aae0b13c5bf9.png?v=1796354720&width=900'
        ]
      },
      {
        id: 'tee-n2o',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'N2O TEE',
        price: '$40.00',
        handle: 'i-n2o-tee',
        sku: 'DT-NITROUS-TEE-05',
        desc: 'Official N₂O formula capsule tee from dontoliver.com. Hover for alternate shot.',
        img: 'https://dontoliver.com/cdn/shop/files/N20_TEE_01-668844e7577f43d3b171e7ac7e0cc8fb.png?v=1796354773&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/N20_TEE_02-53483b5ee0174a87a75678172b088271.png?v=1796354773&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/N20_TEE_01-668844e7577f43d3b171e7ac7e0cc8fb.png?v=1796354773&width=900',
          'https://dontoliver.com/cdn/shop/files/N20_TEE_02-53483b5ee0174a87a75678172b088271.png?v=1796354773&width=900'
        ]
      },
      {
        id: 'tee-listen',
        cat: 'tee',
        flag: 'APPAREL · S–XXL',
        flagKind: 'standard',
        title: 'LISTEN TO NITROUS TEE',
        price: '$50.00',
        handle: 'listen-to-nitrous-tee',
        sku: 'DT-NITROUS-TEE-06',
        desc: 'Official "LISTEN TO NITROUS" release tee from dontoliver.com. Hover for alternate shot.',
        img: 'https://dontoliver.com/cdn/shop/files/LISTENTONITROUSTEE02.png?v=1796078095&width=720',
        alt: 'https://dontoliver.com/cdn/shop/files/LISTENTONITROUSTEE01.png?v=1796078096&width=720',
        gallery: [
          'https://dontoliver.com/cdn/shop/files/LISTENTONITROUSTEE02.png?v=1796078095&width=900',
          'https://dontoliver.com/cdn/shop/files/LISTENTONITROUSTEE01.png?v=1796078096&width=900',
          'https://dontoliver.com/cdn/shop/files/LISTENTONITROUSTEE03.png?v=1796078097&width=900'
        ]
      }
    ];

    const swatchState = { 'cf-caliper': 0, 'matte-caliper': 0, 'jewel-cd': 0 };

    function getEdView(ed) {
      if (ed.swatches && ed.swatches.length) {
        const sw = ed.swatches[swatchState[ed.id] || 0] || ed.swatches[0];
        return { ...ed, img: sw.img, alt: sw.alt || '', handle: sw.handle, sku: sw.sku, gallery: sw.gallery, variantName: sw.name };
      }
      return ed;
    }

    function persistSaved() {
      try { localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds)); } catch {}
      const cnt = byId('dt-saved-count');
      if (cnt) cnt.textContent = String(savedIds.length);
    }

    function toggleSaveEd(id) {
      const i = savedIds.indexOf(id);
      if (i >= 0) savedIds.splice(i, 1);
      else savedIds.push(id);
      persistSaved();
      renderEditions();
    }

    let activeFilter = 'all';
    function renderEditions() {
      const grid = byId('dt-ed-grid');
      if (!grid) return;
      grid.innerHTML = '';
      DT_EDITIONS.forEach((ed) => {
        const v = getEdView(ed);
        const card = document.createElement('article');
        card.className = 'dt-ed-card' + (activeFilter !== 'all' && ed.cat !== activeFilter ? ' is-hidden' : '');
        const flagCls = ed.flagKind === 'yellow' ? ' dt-ed-flag--yellow' : (ed.flagKind === 'signed' ? ' dt-ed-flag--signed' : '');
        const isSaved = savedIds.includes(ed.id);
        card.innerHTML =
          '<button class="dt-ed-media" type="button" data-dt-ed="' + ed.id + '" aria-label="Inspect ' + ed.title + '">' +
            '<img class="dt-ed-img dt-ed-img--primary' + (v.alt ? ' has-alt' : '') + '" src="' + v.img + '" alt="' + ed.title + '" referrerpolicy="no-referrer" decoding="async" />' +
            (v.alt ? '<img class="dt-ed-img dt-ed-img--alt" src="' + v.alt + '" alt="" aria-hidden="true" referrerpolicy="no-referrer" decoding="async" />' : '') +
          '</button>' +
          '<span class="dt-ed-flag' + flagCls + '">' + ed.flag + '</span>' +
          '<h3 class="dt-ed-title">' + ed.title + (v.variantName ? ' (' + v.variantName + ')' : '') + '</h3>' +
          '<div class="dt-ed-price">' + ed.price + '</div>' +
          (ed.swatches ? '<div class="dt-swatches" role="group" aria-label="Color or cover options">' +
            ed.swatches.map((s, si) =>
              '<button class="dt-swatch' + ((swatchState[ed.id] || 0) === si ? ' is-active' : '') + '" type="button" data-dt-swatch="' + ed.id + ':' + si + '" title="' + s.name + '" aria-label="' + s.name + '" style="background:' + s.hex + '"></button>'
            ).join('') + '</div>' : '') +
          '<div class="dt-ed-actions">' +
            '<button class="dt-ed-mini-btn" type="button" data-dt-ed="' + ed.id + '">INSPECT</button>' +
            '<button class="dt-ed-mini-btn' + (isSaved ? ' is-saved' : '') + '" type="button" data-dt-save="' + ed.id + '">' + (isSaved ? 'SAVED' : '+ SAVE') + '</button>' +
          '</div>';
        grid.appendChild(card);

        const pImg = card.querySelector('.dt-ed-img--primary');
        const aImg = card.querySelector('.dt-ed-img--alt');
        wireDtImg(pImg, [v.img.replace(/&width=\d+/, ''), SHARE_FB]);
        if (aImg) {
          aImg.addEventListener('load', () => aImg.classList.add('is-ready'));
          aImg.addEventListener('error', () => { if (pImg) pImg.classList.remove('has-alt'); aImg.remove(); });
          if (aImg.complete && aImg.naturalWidth > 0) aImg.classList.add('is-ready');
        }
      });
    }

    pageEl.addEventListener('click', (e) => {
      const swBtn = e.target.closest && e.target.closest('[data-dt-swatch]');
      if (swBtn) {
        const parts = swBtn.getAttribute('data-dt-swatch').split(':');
        swatchState[parts[0]] = parseInt(parts[1], 10) || 0;
        renderEditions();
        return;
      }
      const svBtn = e.target.closest && e.target.closest('[data-dt-save]');
      if (svBtn) {
        toggleSaveEd(svBtn.getAttribute('data-dt-save'));
        return;
      }
      const edBtn = e.target.closest && e.target.closest('[data-dt-ed]');
      if (edBtn) {
        openInspector(edBtn.getAttribute('data-dt-ed'));
        return;
      }
      const fBtn = e.target.closest && e.target.closest('[data-dt-filter]');
      if (fBtn) {
        activeFilter = fBtn.getAttribute('data-dt-filter') || 'all';
        pageEl.querySelectorAll('[data-dt-filter]').forEach((b) => {
          const on = b === fBtn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        renderEditions();
        return;
      }
      const vBtn = e.target.closest && e.target.closest('[data-dt-yt]');
      if (vBtn) {
        openVideoModal(vBtn.getAttribute('data-dt-yt'), vBtn.getAttribute('data-dt-yt-title'));
      }
    });

    const cycToggle = byId('dt-cyc-toggle');
    const cycWrap = byId('dt-ed-cyclorama');
    if (cycToggle && cycWrap) {
      cycToggle.addEventListener('click', () => {
        const next = cycWrap.getAttribute('data-cyclorama') === 'dark' ? 'concrete' : 'dark';
        cycWrap.setAttribute('data-cyclorama', next);
        cycToggle.textContent = 'BACKDROP: ' + next.toUpperCase();
      });
    }

    // Edition Inspector Modal
    let currentInspectId = null;
    function openInspector(id) {
      const ed = DT_EDITIONS.find((x) => x.id === id);
      const modal = byId('dt-inspect-modal');
      if (!ed || !modal) return;
      currentInspectId = id;
      const v = getEdView(ed);
      const img = byId('dt-inspect-img');
      const thumbs = byId('dt-inspect-thumbs');
      const swBox = byId('dt-inspect-swatches');
      byId('dt-inspect-flag').textContent = ed.flag;
      byId('dt-inspect-title').textContent = ed.title + (v.variantName ? ' (' + v.variantName + ')' : '');
      byId('dt-inspect-price').textContent = ed.price + ' USD';
      byId('dt-inspect-desc').textContent = ed.desc;
      byId('dt-inspect-sku').textContent = 'CATALOG SKU: ' + (v.sku || 'NITROUS-2026');
      byId('dt-inspect-buy').setAttribute('href', 'https://dontoliver.com/products/' + v.handle);
      const saveBtn = byId('dt-inspect-save');
      saveBtn.textContent = savedIds.includes(id) ? 'SAVED IN LIST' : '+ SAVE TO LIST';

      const gal = v.gallery || [v.img];
      img.src = gal[0];
      thumbs.innerHTML = gal.map((u, i) =>
        '<button type="button" class="' + (i === 0 ? 'is-active' : '') + '" data-g-idx="' + i + '" aria-label="Angle ' + (i + 1) + '"><img src="' + u + '" alt="" referrerpolicy="no-referrer"/></button>'
      ).join('');
      thumbs.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => {
          const gi = parseInt(b.getAttribute('data-g-idx'), 10) || 0;
          img.src = gal[gi];
          thumbs.querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b));
        });
      });

      if (ed.swatches && swBox) {
        swBox.innerHTML = '<div style="font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--dt-ink-muted);margin-bottom:6px">VARIANT: ' + v.variantName + '</div><div class="dt-swatches">' +
          ed.swatches.map((s, si) =>
            '<button class="dt-swatch' + ((swatchState[ed.id] || 0) === si ? ' is-active' : '') + '" type="button" data-m-sw="' + si + '" title="' + s.name + '" style="width:20px;height:20px;background:' + s.hex + '"></button>'
          ).join('') + '</div>';
        swBox.querySelectorAll('[data-m-sw]').forEach((b) => {
          b.addEventListener('click', () => {
            swatchState[ed.id] = parseInt(b.getAttribute('data-m-sw'), 10) || 0;
            renderEditions();
            openInspector(ed.id);
          });
        });
      } else if (swBox) {
        swBox.innerHTML = '';
      }
      modal.hidden = false;
    }

    const inspectClose = byId('dt-inspect-close');
    const inspectModal = byId('dt-inspect-modal');
    if (inspectClose && inspectModal) {
      inspectClose.addEventListener('click', () => { inspectModal.hidden = true; });
      inspectModal.addEventListener('click', (e) => { if (e.target === inspectModal) inspectModal.hidden = true; });
    }
    const inspectSave = byId('dt-inspect-save');
    if (inspectSave) {
      inspectSave.addEventListener('click', () => {
        if (!currentInspectId) return;
        toggleSaveEd(currentInspectId);
        inspectSave.textContent = savedIds.includes(currentInspectId) ? 'SAVED IN LIST' : '+ SAVE TO LIST';
      });
    }

    // Watchlist Drawer
    function renderSavedModal() {
      const box = byId('dt-saved-list');
      if (!box) return;
      if (!savedIds.length) {
        box.innerHTML = '<p style="font-family:var(--mono);font-size:11px;color:var(--dt-ink-muted);padding:18px 0">No editions saved yet. Click "+ SAVE" on any NITROUS Vinyl, Caliper CD, or Digital Album.</p>';
        return;
      }
      box.innerHTML = savedIds.map((id) => {
        const ed = DT_EDITIONS.find((x) => x.id === id);
        if (!ed) return '';
        const v = getEdView(ed);
        return '<div class="dt-saved-row">' +
          '<img src="' + v.img + '" alt="' + ed.title + '" referrerpolicy="no-referrer"/>' +
          '<div><strong style="display:block;font-size:12px;text-transform:uppercase">' + ed.title + '</strong><small style="font-family:var(--mono);font-size:10px;color:var(--dt-ink-muted)">' + ed.price + '</small></div>' +
          '<div style="display:flex;gap:6px"><a class="dt-ed-mini-btn" href="https://dontoliver.com/products/' + v.handle + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">STORE &nearr;</a>' +
          '<button class="dt-ed-mini-btn" type="button" data-rm-saved="' + id + '">&times;</button></div></div>';
      }).join('');
      box.querySelectorAll('[data-rm-saved]').forEach((b) => {
        b.addEventListener('click', () => { toggleSaveEd(b.getAttribute('data-rm-saved')); renderSavedModal(); });
      });
    }
    const savedBtn = byId('dt-saved-btn'), savedModal = byId('dt-saved-modal'), savedClose = byId('dt-saved-close'), savedClear = byId('dt-saved-clear');
    if (savedBtn && savedModal) {
      savedBtn.addEventListener('click', () => { renderSavedModal(); savedModal.hidden = false; });
      savedClose && savedClose.addEventListener('click', () => { savedModal.hidden = true; });
      savedModal.addEventListener('click', (e) => { if (e.target === savedModal) savedModal.hidden = true; });
      savedClear && savedClear.addEventListener('click', () => { savedIds = []; persistSaved(); renderEditions(); renderSavedModal(); });
    }

    // 16-Track Official NITROUS Tracklist + 2 Exclusive Digital Bonus Tracks
    const DT_TRACKS = [
      { n: '01', title: 'CENTERSTAGE', feat: 'feat. Roy Blair', dur: '2:15', tag: '' },
      { n: '02', title: 'VOGUE', feat: 'feat. Tame Impala & FKA twigs', dur: '3:07', tag: 'SINGLE' },
      { n: '03', title: '$100,000,000', feat: 'Solo · Self-Produced', dur: '2:27', tag: '' },
      { n: '04', title: 'NEW LIFE', feat: 'feat. Ye', dur: '—', tag: '' },
      { n: '05', title: 'MSG', feat: 'feat. SZA', dur: '—', tag: '' },
      { n: '06', title: 'Are You In Love?', feat: 'Solo · Self-Produced', dur: '—', tag: '' },
      { n: '07', title: 'DONCHELLA', feat: 'Solo · Self-Produced', dur: '—', tag: '' },
      { n: '08', title: 'Headache', feat: 'Solo · Self-Produced', dur: '—', tag: '' },
      { n: '09', title: 'Crème Brûlée', feat: 'feat. NBA YoungBoy', dur: '—', tag: '' },
      { n: '10', title: 'Party With The Boys', feat: 'Lead Single · Dir. Tyler Ross (ft. Bam Margera)', dur: '—', tag: 'LEAD' },
      { n: '11', title: '2 Much $', feat: 'feat. The-Dream', dur: '—', tag: '' },
      { n: '12', title: 'SURREAL', feat: 'feat. Sailorr', dur: '—', tag: '' },
      { n: '13', title: 'Company Pt. 4', feat: 'feat. Usher', dur: '2:31', tag: 'SERIES' },
      { n: '14', title: "Let's Get Back", feat: 'Official Music Video', dur: '2:06', tag: 'VIDEO' },
      { n: '15', title: 'War Hero', feat: 'Solo · Self-Produced', dur: '2:37', tag: '' },
      { n: '16', title: 'Leave This Moment', feat: 'feat. Malcolm Todd', dur: '2:45', tag: 'OUTRO' },
      { n: 'B1', title: 'OKINAWA', feat: 'dontoliver.com Digital Exclusive (.WAV)', dur: 'BONUS', tag: 'EXCL', bonus: true },
      { n: 'B2', title: 'ORCHID', feat: 'dontoliver.com Digital Exclusive (.WAV)', dur: 'BONUS', tag: 'EXCL', bonus: true }
    ];
    let showFeatures = true;
    function renderTracks() {
      const box = byId('dt-track-grid');
      if (!box) return;
      box.innerHTML = DT_TRACKS.map((t) => {
        const hasHidden = t.feat.startsWith('feat.');
        const fTxt = (!showFeatures && hasHidden) ? 'HIDDEN FEATURE (STREAMING MODE)' : t.feat;
        return '<a class="dt-track' + (t.bonus ? ' dt-track--bonus' : '') + '" href="https://dontoliver.lnk.to/nitrous" target="_blank" rel="noopener noreferrer">' +
          '<span class="dt-track__num">' + t.n + '</span>' +
          '<span><span class="dt-track__title">' + t.title + '</span><span class="dt-track__feat' + (!showFeatures && hasHidden ? ' is-hidden-feat' : '') + '">' + fTxt + '</span></span>' +
          '<span class="dt-track__meta">' + (t.tag ? '<span class="dt-track__tag">' + t.tag + '</span>' : '') + '<span>' + t.dur + '</span></span>' +
        '</a>';
      }).join('');
    }
    const featBtn = byId('dt-feat-toggle');
    if (featBtn) {
      featBtn.addEventListener('click', () => {
        showFeatures = !showFeatures;
        featBtn.setAttribute('aria-pressed', String(showFeatures));
        featBtn.textContent = showFeatures ? 'FEATURES: REVEALED' : 'FEATURES: HIDDEN';
        renderTracks();
      });
    }

    // Official Videos (IDs extracted directly from dontoliver.com + official YouTube search)
    const DT_VIDEOS = [
      { id: 'N-qwhKyLDUc', k: 'TRACK 01 · ALBUM INTRO', title: 'CENTERSTAGE [Official Visualizer]' },
      { id: 'fPmllLdiZCQ', k: 'LEAD SINGLE · DIR. TYLER ROSS', title: 'Party With The Boys [Official Video]' },
      { id: 'BfYd7ZEszDQ', k: 'DONTOLIVER.COM FEATURED #1', title: 'NITROUS — Official Visual I' },
      { id: 'x5ECN1F3d6U', k: 'DONTOLIVER.COM FEATURED #2', title: 'NITROUS — Official Visual II' },
      { id: 'rVD-zV6ctoM', k: 'OCTANE · 2× GRAMMY NOM', title: 'E85 [Official Video]' }
    ];
    const vidGrid = byId('dt-video-grid');
    if (vidGrid) {
      vidGrid.innerHTML = DT_VIDEOS.map((v) =>
        '<button class="dt-vid-card" type="button" data-dt-yt="' + v.id + '" data-dt-yt-title="' + v.title + '">' +
          '<div class="dt-vid-thumb">' +
            '<img src="https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg" alt="' + v.title + '" referrerpolicy="no-referrer" loading="lazy" />' +
            '<div class="dt-vid-play"><span>&#9654;</span></div>' +
          '</div>' +
          '<div class="dt-vid-body"><small>' + v.k + '</small><strong>' + v.title + '</strong></div>' +
        '</button>'
      ).join('');
    }
    const vidModal = byId('dt-vid-modal'), vidFrame = byId('dt-vid-frame'), vidClose = byId('dt-vid-close');
    function openVideoModal(ytId, title) {
      if (!vidModal || !vidFrame || !ytId) return;
      stopDtAudio();
      byId('dt-vid-title').textContent = title || 'Don Toliver — Official Video';
      vidFrame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1&rel=0';
      vidModal.hidden = false;
    }
    function closeVideoModal() {
      if (!vidModal) return;
      vidModal.hidden = true;
      if (vidFrame) vidFrame.src = '';
    }
    if (vidClose && vidModal) {
      vidClose.addEventListener('click', closeVideoModal);
      vidModal.addEventListener('click', (e) => { if (e.target === vidModal) closeVideoModal(); });
    }

    // PR #63: Global keyboard jukebox hook for #dontoliver page & typed song keywords
    let dtCurIdx = 0;
    window.__dtJukebox = {
      tracks: DT_VIDEOS,
      playIndex(idx) {
        const len = DT_VIDEOS.length;
        if (!len) return null;
        dtCurIdx = ((idx % len) + len) % len;
        const v = DT_VIDEOS[dtCurIdx];
        openVideoModal(v.id, v.title);
        return v;
      },
      toggle() {
        if (vidModal && !vidModal.hidden) {
          closeVideoModal();
          return { playing: false, track: DT_VIDEOS[dtCurIdx] };
        }
        const v = this.playIndex(dtCurIdx);
        return { playing: true, track: v };
      },
      next() { return this.playIndex(dtCurIdx + 1); },
      prev() { return this.playIndex(dtCurIdx - 1); },
      isOpen() { return Boolean(vidModal && !vidModal.hidden); },
      close: closeVideoModal
    };

    // 6-Album Discography & Past Eras Archive (official square album covers + live spinning vinyl LP discs!)
    const DT_ERAS = [
      {
        key: 'nitrous', year: '2026', title: 'NITROUS', peak: 'DEC 4, 2026', badge: '2026 · 6TH STUDIO ALBUM',
        accent: '#f4d03f', glow: 'rgba(244,208,63,.18)',
        meta: 'CACTUS JACK / DONNWAY & CO / ATLANTIC · 16 TRACKS · 43:08 · SELF-PRODUCED',
        desc: 'Architectural concrete minimalism, Porsche 919 Hybrid engineering, interchangeable brake-caliper CD packaging, and 16 self-produced tracks paired with a Stuttgart museum short film.',
        img: q('NITROUSDIGITALALBUM.png?v=1796344643', 900),
        fb: SHARE_FB,
        labelMark: 'N°', labelTop: 'SIDE A · 33⅓', labelSub: 'CACTUS JACK · 2026',
        tracks: ['CENTERSTAGE', 'VOGUE', 'MSG', 'Party With The Boys', 'Company Pt. 4', "Let's Get Back"],
        link: 'https://dontoliver.lnk.to/nitrous', site: 'https://dontoliver.com/'
      },
      {
        key: 'octane', year: '2026', title: 'OCTANE', peak: 'BILLBOARD #1', badge: 'JAN 30, 2026 · 5TH STUDIO ALBUM',
        accent: '#38bdf8', glow: 'rgba(56,189,248,.18)',
        meta: 'BILLBOARD 200 #1 (FIRST SOLO #1) · 18 TRACKS · 50 MIN · 5× GRAMMY NOMS',
        desc: 'High-altitude combustion era powered by octanemountain.com. Delivered Don Toliver’s first solo Billboard 200 No. 1 and earned Best Rap Album alongside nods for "Body" and "E85".',
        img: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e8/e5/c6/e8e5c690-a958-622e-eb62-0dce6059300e/075679599360.jpg/800x800bb.jpg',
        fb: 'https://upload.wikimedia.org/wikipedia/en/a/a9/Don_Toliver_-_Octane_cover.png',
        labelMark: 'OCT', labelTop: 'SIDE A · 33⅓', labelSub: '2LP · 2026',
        tracks: ['E85', 'BODY', 'TIRAMISU', 'SECONDHAND', 'RENDEZVOUS', 'ATM'],
        link: 'https://dontoliver.lnk.to/octane', site: 'https://dontoliver.com/collections/octane'
      },
      {
        key: 'hardstone', year: '2024', title: 'HARDSTONE PSYCHO', peak: 'BILLBOARD #3', badge: 'JUN 14, 2024 · 4TH STUDIO ALBUM',
        accent: '#2563eb', glow: 'rgba(37,99,235,.22)',
        meta: 'BILLBOARD 200 #3 · 16 TRACKS · COBALT BLUE 2LP VINYL ERA',
        desc: 'Heavy-metal biker gang aesthetics, four-disc concept structure, roaring guitars, and stadium-sized hooks spanning "Bandit", "Tore Up", "Attitude", and "New Drop".',
        img: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/42/50/0d/42500d90-adc2-f617-bd7f-ea67195fe76c/075679638144.jpg/800x800bb.jpg',
        fb: 'https://upload.wikimedia.org/wikipedia/en/2/21/Don_Toliver_-_Hardstone_Psycho.png',
        labelMark: 'HP', labelTop: 'DISC 1 · 33⅓', labelSub: 'COBALT · 2024',
        tracks: ['KRYPTONITE', 'TORE UP', 'BANDIT', 'ATTITUDE', 'NEW DROP', 'INSIDE'],
        link: 'https://dontoliver.lnk.to/HardstonePsycho', site: 'https://dontoliver.com/collections/hardstone-psycho'
      },
      {
        key: 'lovesick', year: '2023', title: 'LOVE SICK', peak: 'BILLBOARD #8', badge: 'FEB 24, 2023 · 3RD STUDIO ALBUM',
        accent: '#e11d48', glow: 'rgba(225,29,72,.20)',
        meta: 'BILLBOARD 200 #8 · 20 TRACKS (DELUXE) · RETRO DINER CINEMA',
        desc: 'Noir 1970s Love Sick Diner narrative pairing plush R&B chords with futuristic percussion across "No Pole", "Private Landing", "Embarrassed", "Leather Coat", and "Company Pt. 3".',
        img: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/15/3a/d1/153ad1fe-7884-a2e5-18be-750a21bd1af1/075679699893.jpg/800x800bb.jpg',
        fb: 'https://upload.wikimedia.org/wikipedia/en/5/50/Love_Sick.jpg',
        labelMark: 'LS', labelTop: 'SIDE A · 33⅓', labelSub: 'DELUXE · 2023',
        tracks: ['NO POLE', 'EMBARRASSED', 'PRIVATE LANDING', 'LEATHER COAT', 'COMPANY PT. 3', '4 ME'],
        link: 'https://dontoliver.lnk.to/LoveSick', site: 'https://dontoliver.com/collections/lovesick'
      },
      {
        key: 'load', year: '2021', title: 'LIFE OF A DON', peak: 'BILLBOARD #2', badge: 'OCT 8, 2021 · 2ND STUDIO ALBUM',
        accent: '#dc2626', glow: 'rgba(220,38,38,.20)',
        meta: 'BILLBOARD 200 #2 · 16 TRACKS · HOUSTON NOCTURNE',
        desc: 'Expansive widescreen sophomore record anchoring Don Toliver’s melodic mastery with lush Mike Dean & Metro Boomin textures on "Way Bigger", "Flocky Flocky", "What You Need", and "Company Pt. 2".',
        img: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/fc/ca/a0/fccaa0f7-0c60-0f80-ab06-5b3c7e23e240/075679767868.jpg/800x800bb.jpg',
        fb: 'https://upload.wikimedia.org/wikipedia/en/7/74/Life_of_a_Don.jpg',
        labelMark: 'LOAD', labelTop: 'SIDE A · 33⅓', labelSub: 'CACTUS JACK · 2021',
        tracks: ['XSCAPE', 'WAY BIGGER', 'FLOCKY FLOCKY', 'WHAT YOU NEED', 'SWANGIN ON WESTHEIMER', 'YOU'],
        link: 'https://dontoliver.lnk.to/LifeofaDon', site: 'https://dontoliver.com/'
      },
      {
        key: 'hoh', year: '2020', title: 'HEAVEN OR HELL', peak: 'BILLBOARD #7', badge: 'MAR 13, 2020 · DEBUT STUDIO ALBUM',
        accent: '#a855f7', glow: 'rgba(168,85,247,.20)',
        meta: 'BILLBOARD 200 #7 · 12 TRACKS · PLATINUM BREAKOUT',
        desc: 'The Cactus Jack debut that introduced his signature floating Houston timbre to the world — home to "After Party", "Cardigan", "No Idea", "Euphoria", and "No Photos".',
        img: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a5/c2/a5/a5c2a541-9f56-7c98-eb01-3c3198267851/075679823908.jpg/800x800bb.jpg',
        fb: 'https://upload.wikimedia.org/wikipedia/en/a/a0/Don_Toliver_-_Heaven_or_Hell.png',
        labelMark: 'H/H', labelTop: 'SIDE A · 33⅓', labelSub: 'CACTUS JACK · 2020',
        tracks: ['HEAVEN OR HELL', 'EUPHORIA', 'CARDIGAN', 'AFTER PARTY', 'NO PHOTOS', 'NO IDEA'],
        link: 'https://dontoliver.lnk.to/HeavenOrHell', site: 'https://dontoliver.com/collections/heaven-or-hell'
      }
    ];

    const eraTabs = byId('dt-era-tabs');
    const eraStage = byId('dt-era-stage');
    const eraVinyl = byId('dt-era-vinyl');
    let eraSwapTimer = 0;
    if (eraVinyl) {
      eraVinyl.addEventListener('click', () => {
        const paused = eraVinyl.classList.toggle('is-paused');
        eraVinyl.setAttribute('aria-pressed', String(!paused));
        if (window.NitrousSFX && typeof window.NitrousSFX.tick === 'function') {
          try { window.NitrousSFX.tick(); } catch {}
        }
      });
    }
    function selectEra(key) {
      const e = DT_ERAS.find((x) => x.key === key) || DT_ERAS[0];
      if (!e || !eraStage) return;
      eraStage.style.setProperty('--dt-era-glow', e.glow);
      eraStage.style.setProperty('--dt-era-accent', e.accent);
      const img = byId('dt-era-img');
      const lMark = byId('dt-era-label-mark');
      const lTop = byId('dt-era-label-top');
      const lSub = byId('dt-era-label-sub');
      if (eraSwapTimer) clearTimeout(eraSwapTimer);
      if (eraVinyl) eraVinyl.classList.add('is-swapping');
      if (img) {
        img.classList.add('is-swapping');
        img.onerror = () => {
          if (e.fb && img.src !== e.fb) { img.src = e.fb; }
          else if (img.src !== SHARE_FB) { img.src = SHARE_FB; }
          img.onerror = null;
        };
      }
      eraSwapTimer = setTimeout(() => {
        if (eraVinyl) {
          eraVinyl.setAttribute('data-vinyl', e.key);
          eraVinyl.classList.remove('is-swapping');
        }
        if (lMark) lMark.textContent = e.labelMark || 'LP';
        if (lTop) lTop.textContent = e.labelTop || 'SIDE A · 33⅓';
        if (lSub) lSub.textContent = e.labelSub || e.year;
        if (img) {
          img.src = e.img;
          img.alt = e.title + ' Official Album Cover';
          img.classList.remove('is-swapping');
        }
      }, 150);
      byId('dt-era-badge').textContent = e.badge;
      byId('dt-era-title').textContent = e.title;
      byId('dt-era-meta').textContent = e.meta;
      byId('dt-era-desc').textContent = e.desc;
      byId('dt-era-tracks').innerHTML = e.tracks.map((t) => '<span>' + t + '</span>').join('');
      byId('dt-era-link').setAttribute('href', e.link);
      byId('dt-era-site').setAttribute('href', e.site);
      if (eraTabs) {
        eraTabs.querySelectorAll('[data-dt-era]').forEach((b) => {
          const on = b.getAttribute('data-dt-era') === e.key;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
          b.style.setProperty('--dt-era-accent', e.accent);
        });
      }
    }
    if (eraTabs) {
      eraTabs.innerHTML = DT_ERAS.map((e, i) =>
        '<button class="dt-era-tab' + (i === 0 ? ' is-active' : '') + '" type="button" role="tab" data-dt-era="' + e.key + '" aria-selected="' + (i === 0) + '">' +
          '<span>' + e.year + ' &middot; ' + e.peak + '</span><strong>' + e.title + '</strong>' +
        '</button>'
      ).join('');
      eraTabs.querySelectorAll('[data-dt-era]').forEach((b) => {
        b.addEventListener('click', () => {
          selectEra(b.getAttribute('data-dt-era'));
        });
      });
    }

    // Unified Nitrous Vapor Smoke hook — delegates to the single official PR #46/#54 canvas loop (no competing clearRect!)
    function purgeNitrousBurst(withSound) {
      if (!dtFxEnabled && !withSound) return;
      const api = window.__giDonToliverApi;
      if (withSound && api && typeof api.triggerNitroBlast === 'function') {
        api.triggerNitroBlast();
        return;
      }
      if (api && typeof api.quickBurstSpray === 'function') {
        api.quickBurstSpray();
      }
    }

    function syncDockUI() {
      document.documentElement.setAttribute('data-dt-fx', dtFxEnabled ? 'on' : 'off');
      const fxBtn = byId('dt-dock-fx'), fxLbl = byId('dt-dock-fx-lbl');
      if (fxBtn) fxBtn.setAttribute('aria-pressed', String(dtFxEnabled));
      if (fxLbl) fxLbl.textContent = dtFxEnabled ? 'ON' : 'OFF';
      const sOn = isSfxOn();
      const sBtn = byId('dt-dock-snd'), sLbl = byId('dt-dock-snd-lbl');
      if (sBtn) sBtn.setAttribute('aria-pressed', String(sOn));
      if (sLbl) sLbl.textContent = sOn ? 'ON' : 'OFF';
    }

    // Soft ambient cursor vapor trail & resize handled inside single unified PR #46/#54 canvas engine below.

    // Bottom-left dock wiring (MENU | EFFECTS ON | SOUND ON)
    const dockMenu = byId('dt-dock-menu'), menuPop = byId('dt-menu-pop');
    if (dockMenu && menuPop) {
      dockMenu.addEventListener('click', () => {
        const open = menuPop.hidden;
        menuPop.hidden = !open;
        dockMenu.setAttribute('aria-expanded', String(open));
      });
      menuPop.querySelectorAll('a, button').forEach((it) => {
        it.addEventListener('click', () => { menuPop.hidden = true; dockMenu.setAttribute('aria-expanded', 'false'); });
      });
    }
    const dockFx = byId('dt-dock-fx');
    if (dockFx) {
      dockFx.addEventListener('click', () => {
        dtFxEnabled = !dtFxEnabled;
        try { localStorage.setItem(FX_KEY, dtFxEnabled ? 'on' : 'off'); } catch {}
        syncDockUI();
        if (dtFxEnabled) purgeNitrousBurst(false);
      });
    }
    const dockSnd = byId('dt-dock-snd');
    if (dockSnd) {
      dockSnd.addEventListener('click', () => {
        const headerSfx = byId('sfx-toggle-btn');
        if (headerSfx) headerSfx.click();
        setTimeout(syncDockUI, 30);
      });
    }
    // PURGE N₂O buttons wired cleanly inside PR #46/#54 official NITROUS engine (voice + wordmark + smoke jet!)
    const quickTheme = byId('dt-theme-quick-btn');
    if (quickTheme) {
      quickTheme.addEventListener('click', () => {
        const tb = byId('theme-toggle-btn');
        if (tb) tb.click();
      });
    }

    // Custom NITROUS Pressurized Telemetry Loading Screen (#dt-loader-veil)
    function clearDtLoader() {
      dtLoaderTimers.forEach((t) => clearTimeout(t));
      dtLoaderTimers = [];
      if (dtLoaderRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(dtLoaderRaf); dtLoaderRaf = 0; }
    }

    function playDonToliverLoader(onMidSwap) {
      const veil = byId('dt-loader-veil');
      if (!veil) return false;
      clearDtLoader();
      const myGen = ++dtLoaderGen;
      const isPhone = typeof window.innerWidth === 'number' && window.innerWidth > 0 && window.innerWidth <= 640;
      const DUR = isRm() ? 420 : (isPhone ? 900 : 1480);
      let swapped = false;
      const runSwap = () => { if (!swapped && typeof onMidSwap === 'function') { swapped = true; try { onMidSwap(); } catch {} } };

      const finish = () => {
        if (myGen !== dtLoaderGen) return;
        clearDtLoader();
        runSwap();
        veil.classList.remove('is-open');
        veil.classList.add('is-leaving');
        dtLoaderTimers.push(setTimeout(() => {
          if (myGen !== dtLoaderGen) return;
          veil.hidden = true;
          veil.setAttribute('aria-hidden', 'true');
          veil.classList.remove('is-leaving');
          syncDockUI();
        }, 280));
      };

      veil.onclick = finish;
      veil.hidden = false;
      veil.setAttribute('aria-hidden', 'false');
      veil.classList.remove('is-leaving');
      void veil.offsetWidth;
      veil.classList.add('is-open');

      playNitrousHiss(0.44);

      const cvs = byId('dt-loader-canvas');
      const ctx = cvs && cvs.getContext ? cvs.getContext('2d') : null;
      if (cvs) { cvs.width = Math.min(window.innerWidth || 1280, 1600); cvs.height = Math.min(window.innerHeight || 720, 960); }
      const plumes = Array.from({ length: 28 }, (_, i) => ({
        x: (i % 2 === 0 ? 0.08 : 0.92) * (cvs ? cvs.width : 1280),
        y: (0.45 + (Math.random() - 0.5) * 0.45) * (cvs ? cvs.height : 720),
        vx: (i % 2 === 0 ? 1 : -1) * (180 + Math.random() * 340),
        vy: (Math.random() - 0.5) * 120,
        r: 45 + Math.random() * 95
      }));

      const t0 = Date.now();
      const arc = byId('dt-ld-arc'), bar = byId('dt-ld-bar-fill'), rpm = byId('dt-ld-rpm'), psi = byId('dt-ld-psi'), pct = byId('dt-ld-pct'), sub = byId('dt-ld-sub');
      const phases = ['PURGING N₂O MANIFOLD · STUTTGART', 'NO. 19 PORSCHE 919 HYBRID · IGNITION', 'NITROUS STUDIO · READY'];

      const step = () => {
        if (myGen !== dtLoaderGen) return;
        const p = Math.min(1, (Date.now() - t0) / DUR);
        const ease = 1 - Math.pow(1 - p, 2.4);
        if (arc) arc.setAttribute('stroke-dashoffset', (402.12 * (1 - ease)).toFixed(1));
        if (bar) bar.style.width = (ease * 100).toFixed(1) + '%';
        if (rpm) rpm.textContent = Math.round(ease * 9190).toLocaleString() + ' RPM';
        if (psi) psi.textContent = 'N₂O ' + String(Math.round(ease * 980)).padStart(3, '0') + ' PSI';
        if (pct) pct.textContent = Math.round(ease * 100) + '%';
        if (sub) sub.textContent = phases[p < 0.36 ? 0 : (p < 0.78 ? 1 : 2)];

        if (ctx && cvs) {
          ctx.clearRect(0, 0, cvs.width, cvs.height);
          plumes.forEach((m) => {
            m.x += m.vx * 0.016;
            m.y += m.vy * 0.016;
            m.vx *= 0.96;
            m.r += 1.4;
            const a = (1 - p * 0.65) * 0.14;
            const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
            g.addColorStop(0, 'rgba(186,230,253,' + a.toFixed(3) + ')');
            g.addColorStop(0.55, 'rgba(244,208,63,' + (a * 0.25).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(5,6,8,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        if (p < 1 && typeof requestAnimationFrame === 'function') dtLoaderRaf = requestAnimationFrame(step);
      };
      step();

      dtLoaderTimers.push(setTimeout(runSwap, Math.round(DUR * 0.52)));
      dtLoaderTimers.push(setTimeout(finish, DUR));
      return true;
    }

    window.__giPlayDonToliverLoader = playDonToliverLoader;
    window.__giOnDonToliverEnter = () => {
      syncDockUI();
      if (dtFxEnabled) setTimeout(() => purgeNitrousBurst(false), 180);
    };
    window.__giDonToliverApi = {
      editionsCount: DT_EDITIONS.length,
      tracksCount: DT_TRACKS.length,
      erasCount: DT_ERAS.length,
      selectEra,
      purgeNitrousBurst,
      toggleSaveEd,
      openInspector
    };

    const replayBtn = byId('dt-replay-btn'), menuIntro = byId('dt-menu-intro');
    replayBtn && replayBtn.addEventListener('click', () => window.__giPlayDonToliverLoader && window.__giPlayDonToliverLoader(null));
    menuIntro && menuIntro.addEventListener('click', () => { if (menuPop) menuPop.hidden = true; if (dockMenu) dockMenu.setAttribute('aria-expanded', 'false'); window.__giPlayDonToliverLoader && window.__giPlayDonToliverLoader(null); });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const veil = byId('dt-loader-veil');
      if (veil && !veil.hidden && veil.onclick) veil.onclick();
      if (inspectModal && !inspectModal.hidden) inspectModal.hidden = true;
      if (savedModal && !savedModal.hidden) savedModal.hidden = true;
      if (vidModal && !vidModal.hidden) closeVideoModal();
      if (menuPop && !menuPop.hidden) { menuPop.hidden = true; dockMenu && dockMenu.setAttribute('aria-expanded', 'false'); }
    });

    // Boot UI immediately
    persistSaved();
    renderEditions();
    renderTracks();
    selectEra('nitrous');
    syncDockUI();
  })();


  /* PR #44: Global Reveal & Broken-Image Sweep Failsafe (prevents stuck hidden elements/images) */
  (function initPr44Reliability() {
    const sweep = () => {
      try {
        document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
          const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (!r || (r.width === 0 && r.height === 0)) return;
          if (r.top < (window.innerHeight || 900) + 180) el.classList.add('is-visible');
        });
        document.querySelectorAll('img[data-bc-fallback]').forEach((img) => {
          if (img.complete && img.naturalWidth === 0) {
            const fb = (img.getAttribute('data-bc-fallback') || '').split('|')[0].trim();
            if (fb && img.src !== fb) { img.removeAttribute('data-bc-fallback'); img.src = fb; }
          }
        });
      } catch {}
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('load', sweep, { passive: true });
      setTimeout(sweep, 900);
      setTimeout(sweep, 2600);
    }
  })();


  /* ==========================================================================
     PR #46: OFFICIAL DONTOLIVER.COM AUDIO, BLAST VIDEO LOADER & AIMING SPRAY-MAN
     ========================================================================== */
  (function initPr46OfficialNitrous() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const byId = (id) => document.getElementById(id);
    const isRm = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoundOn = () => {
      try {
        if (localStorage.getItem('loxdpsy_sfx_v1') === '0') return false;
        if (localStorage.getItem('loxdpsy_sfx') === 'off') return false;
      } catch {}
      const b = byId('dt-dock-snd');
      if (b && b.getAttribute('aria-pressed') === 'false') return false;
      if (window.GenshinSFX && typeof window.GenshinSFX.isEnabled === 'function') {
        try { return Boolean(window.GenshinSFX.isEnabled()); } catch {}
      }
      return true;
    };
    const isFxOn = () => {
      try { if (localStorage.getItem('loxdpsy_dt_fx_v1') === 'off') return false; } catch {}
      const b = byId('dt-dock-fx');
      if (b && b.getAttribute('aria-pressed') === 'false') return false;
      return true;
    };

    // Official dontoliver.com/cdn/shop/t/17/assets/ (NO crossOrigin="anonymous"!) + Freesound CC0 fallbacks
    const DT_ASSETS = {
      blastWide:       'https://dontoliver.com/cdn/shop/t/17/assets/e746dfb052c931eddb1114b3f2a441f7.mp4?v=182869279068224912581796010256',
      blastTall:       'https://dontoliver.com/cdn/shop/t/17/assets/3a690fa6af925737ee7e3ae5dce689dd.mp4?v=27351893846560901831796010256',
      blastPosterWide: 'https://dontoliver.com/cdn/shop/t/17/assets/c4c19fcbccbd2b10ad179557307bad6e.webp?v=126501524766369960711796010257',
      blastPosterTall: 'https://dontoliver.com/cdn/shop/t/17/assets/728a01c15b403ab7eeaba7aa1430a97c.webp?v=120402443381513880521796010257',
      figureSpray:     'https://dontoliver.com/cdn/shop/t/17/assets/2e0f450578dbab2ddd99391b33c6de18.webp?v=14066899760794122141796010258',
      voice:           'https://dontoliver.com/cdn/shop/t/17/assets/2f044bbbe71b0a30998aff4663693102.mp3?v=122552641235779248981796010258',
      sfxBlastStart:   'https://dontoliver.com/cdn/shop/t/17/assets/994c2de42b28cd0ac8d93e59a9800fc5.mp3?v=17460761069393056881796010256',
      sfxBlastLoop:    'https://dontoliver.com/cdn/shop/t/17/assets/7e0b7bf7fe5d3e6b0c7547b93c79e833.mp3?v=146857926690549161311796010257',
      sfxBlastEnd:     'https://dontoliver.com/cdn/shop/t/17/assets/a36476b179f06b0048e21158668ed8b8.mp3?v=162536432256832576511796010257',
      sfxWhoosh:       'https://dontoliver.com/cdn/shop/t/17/assets/a21178608ff6fcd892b520c4995100ad.mp3?v=69162383229484101481796010257',
      sfxTick:         'https://dontoliver.com/cdn/shop/t/17/assets/a7d87b99c7c0afc52aa226a1abcfa59c.mp3?v=134417341711746198131796010258',
      sfxRoom:         'https://dontoliver.com/cdn/shop/t/17/assets/49deea5660e43d0d1e5dad9137fc57b1.mp3?v=147606498128025917581796010257',
      // CC0 fallbacks if CDN is offline
      fbHiss:          'https://cdn.freesound.org/previews/234/234782_3501487-hq.mp3',
      fbSnap:          'https://cdn.freesound.org/previews/677/677860_9129912-hq.mp3',
      fbTick:          'https://cdn.freesound.org/previews/253/253168_4404552-hq.mp3',
      fbLatch:         'https://cdn.freesound.org/previews/793/793444_17070716-hq.mp3'
    };

    let actx = null;
    const activeLoaderAudios = new Set();
    let activeUiAudio = null;
    let activeVoiceAudio = null;
    let sprayLoopAudio = null;
    let roomAmbAudio = null;
    let lastHoverTs = 0;
    let lastVoiceTs = 0;
    let localTagExists = false;
    let customTagBlobUrl = null;
    let audioWarmed = false;
    const warmPool = [];

    function warmOfficialAudio() {
      if (audioWarmed || typeof Audio === 'undefined') return;
      audioWarmed = true;
      [
        DT_ASSETS.voice,
        DT_ASSETS.sfxTick,
        DT_ASSETS.sfxWhoosh,
        DT_ASSETS.sfxBlastStart,
        DT_ASSETS.sfxBlastLoop,
        DT_ASSETS.sfxBlastEnd
      ].forEach((url) => {
        try {
          const a = new Audio();
          try { a.referrerPolicy = 'no-referrer'; } catch {}
          a.preload = 'auto';
          a.src = url;
          warmPool.push(a);
        } catch {}
      });
    }

    function getCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) { try { actx = new AC(); } catch { return null; } }
      if (actx.state === 'suspended') { try { actx.resume(); } catch {} }
      return actx;
    }

    function makeAudio(url, vol, loop) {
      if (typeof Audio === 'undefined') return null;
      const a = new Audio(url);
      // Do NOT set crossOrigin="anonymous" — Shopify CDN plays cleanly without CORS!
      try { a.referrerPolicy = 'no-referrer'; } catch {}
      a.volume = Math.max(0.02, Math.min(0.92, vol || 0.4));
      a.loop = Boolean(loop);
      return a;
    }

    function stopAllLoaderAudio() {
      activeLoaderAudios.forEach((a) => {
        try { a.pause(); a.currentTime = 0; a.src = ''; } catch {}
      });
      activeLoaderAudios.clear();
    }
    function stopSprayLoop() {
      if (sprayLoopAudio) {
        try { sprayLoopAudio.pause(); sprayLoopAudio.currentTime = 0; sprayLoopAudio.src = ''; } catch {}
        sprayLoopAudio = null;
      }
    }
    function stopRoomAmb() {
      if (roomAmbAudio) {
        try { roomAmbAudio.pause(); roomAmbAudio.currentTime = 0; } catch {}
        roomAmbAudio = null;
      }
    }
    function syncRoomAmb() {
      const onDt = document.documentElement && document.documentElement.getAttribute('data-page') === 'dontoliver';
      if (!onDt || !isSoundOn()) { stopRoomAmb(); return; }
      if (roomAmbAudio) return;
      try {
        const a = makeAudio(DT_ASSETS.sfxRoom, 0.14, true);
        if (!a) return;
        roomAmbAudio = a;
        const p = a.play();
        if (p && p.catch) p.catch(() => { if (roomAmbAudio === a) roomAmbAudio = null; });
      } catch {}
    }

    function playClip(url, vol, opts = {}) {
      if (!isSoundOn() || typeof Audio === 'undefined') return null;
      try {
        if (opts.ui && activeUiAudio) {
          try { activeUiAudio.pause(); activeUiAudio.currentTime = 0; } catch {}
          activeUiAudio = null;
        }
        const a = makeAudio(url, vol, false);
        if (!a) return null;
        if (opts.rate) { try { a.playbackRate = opts.rate; } catch {} }
        if (opts.loader) activeLoaderAudios.add(a);
        if (opts.ui) activeUiAudio = a;
        const clean = () => {
          activeLoaderAudios.delete(a);
          if (activeUiAudio === a) activeUiAudio = null;
        };
        a.addEventListener && a.addEventListener('ended', clean, { once: true });
        a.addEventListener && a.addEventListener('error', () => {
          clean();
          if (opts.fallback) playClip(opts.fallback, vol, { ...opts, fallback: null });
        }, { once: true });
        const p = a.play();
        if (p && p.catch) p.catch(() => {
          clean();
          if (opts.fallback) playClip(opts.fallback, vol, { ...opts, fallback: null });
        });
        if (opts.maxMs) {
          setTimeout(() => {
            try { a.pause(); a.currentTime = 0; } catch {}
            clean();
          }, opts.maxMs);
        }
        return a;
      } catch { return null; }
    }

    function synthTick(freq, dur, vol) {
      if (!isSoundOn()) return;
      const ctx = getCtx(); if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 0.36), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + dur + 0.01);
      } catch {}
    }

    const NitrousSFX = {
      hover() {
        const now = Date.now();
        if (now - lastHoverTs < 85 || !isSoundOn()) return;
        lastHoverTs = now;
        playClip(DT_ASSETS.sfxTick, 0.22, { rate: 1.14, fallback: DT_ASSETS.fbTick });
      },
      select() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxTick, 0.46, { ui: true, rate: 1.0, fallback: DT_ASSETS.fbSnap });
      },
      tick() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxTick, 0.44, { ui: true, rate: 0.94, fallback: DT_ASSETS.fbTick });
      },
      swatch() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxTick, 0.50, { ui: true, rate: 1.26, fallback: DT_ASSETS.fbLatch });
      },
      filter() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxTick, 0.40, { ui: true, rate: 1.08, fallback: DT_ASSETS.fbTick });
      },
      era() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxWhoosh, 0.46, { ui: true, rate: 1.04, fallback: DT_ASSETS.fbSnap });
      },
      save(added) {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxTick, 0.46, { ui: true, rate: added ? 1.30 : 0.82, fallback: DT_ASSETS.fbTick });
      },
      open() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxWhoosh, 0.50, { ui: true, rate: 1.0, fallback: DT_ASSETS.fbSnap });
      },
      close() {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxWhoosh, 0.34, { ui: true, rate: 0.85, fallback: DT_ASSETS.fbTick });
      },
      blastStart() {
        if (!isSoundOn()) return;
        stopSprayLoop();
        playClip(DT_ASSETS.sfxBlastStart, 0.56, { fallback: DT_ASSETS.fbHiss });
        try {
          const lp = makeAudio(DT_ASSETS.sfxBlastLoop, 0.40, true);
          if (lp) {
            sprayLoopAudio = lp;
            setTimeout(() => {
              if (sprayLoopAudio === lp && isSoundOn()) {
                const p = lp.play();
                if (p && p.catch) p.catch(() => {});
              }
            }, 140);
          }
        } catch {}
      },
      blastEnd() {
        stopSprayLoop();
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxBlastEnd, 0.48, { maxMs: 1400 });
      },
      purge(withVoice) {
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxBlastStart, 0.54, { fallback: DT_ASSETS.fbHiss });
        if (withVoice !== false) NitrousSFX.tag({ force: true });
        setTimeout(() => { if (isSoundOn()) playClip(DT_ASSETS.sfxBlastEnd, 0.38, { maxMs: 1200 }); }, 680);
      },
      tag(opts = {}) {
        if (!isSoundOn()) return null;
        const now = Date.now();
        if (!opts.force && now - lastVoiceTs < 420) return null;
        lastVoiceTs = now;
        if (activeVoiceAudio) {
          try { activeVoiceAudio.pause(); activeVoiceAudio.currentTime = 0; activeVoiceAudio.src = ''; } catch {}
          activeVoiceAudio = null;
        }
        const primary = customTagBlobUrl || (localTagExists ? 'assets/audio/nitrous-tag.mp3' : DT_ASSETS.voice);
        const a = playClip(primary, 0.88, {
          loader: Boolean(opts.loader),
          fallback: primary === DT_ASSETS.voice ? null : DT_ASSETS.voice,
          maxMs: 3600
        });
        if (a) {
          activeVoiceAudio = a;
          const clearV = () => { if (activeVoiceAudio === a) activeVoiceAudio = null; };
          a.addEventListener && a.addEventListener('ended', clearV, { once: true });
          a.addEventListener && a.addEventListener('error', clearV, { once: true });
        }
        return a;
      },
      ignition(maxMs) {
        stopAllLoaderAudio();
        if (!isSoundOn()) return;
        playClip(DT_ASSETS.sfxBlastStart, 0.54, { loader: true, fallback: DT_ASSETS.fbHiss, maxMs: maxMs || 3800 });
      },
      stop() {
        stopAllLoaderAudio();
        stopSprayLoop();
        stopRoomAmb();
        if (activeVoiceAudio) { try { activeVoiceAudio.pause(); activeVoiceAudio.currentTime = 0; activeVoiceAudio.src = ''; } catch {} activeVoiceAudio = null; }
        if (activeUiAudio) { try { activeUiAudio.pause(); activeUiAudio.currentTime = 0; } catch {} activeUiAudio = null; }
      }
    };
    window.NitrousSFX = NitrousSFX;

    const prevStop = window.__giStopDonToliverAudio;
    window.__giStopDonToliverAudio = function stopDonToliverAll() {
      if (typeof prevStop === 'function') { try { prevStop(); } catch {} }
      NitrousSFX.stop();
      const vid = byId('dt-blast-video');
      if (vid && vid.pause) { try { vid.pause(); } catch {} }
    };

    // Probe local assets/audio/nitrous-tag.mp3 + IndexedDB custom tag
    if (typeof fetch === 'function' && window.location && window.location.protocol !== 'file:') {
      fetch('assets/audio/nitrous-tag.mp3', { method: 'HEAD' }).then((r) => {
        if (r && r.ok) {
          localTagExists = true;
          const st = byId('dt-tag-status');
          if (st) st.textContent = 'REPO MP3';
        } else {
          const st = byId('dt-tag-status');
          if (st) st.textContent = 'OFFICIAL CDN';
        }
      }).catch(() => {});
    }
    const tagBtn = byId('dt-menu-tag'), tagInp = byId('dt-tag-file-input');
    if (tagBtn && tagInp) {
      tagBtn.addEventListener('click', () => { NitrousSFX.select(); tagInp.click(); });
      tagInp.addEventListener('change', () => {
        const file = tagInp.files && tagInp.files[0];
        if (!file) return;
        try {
          if (customTagBlobUrl && URL.revokeObjectURL) URL.revokeObjectURL(customTagBlobUrl);
          customTagBlobUrl = URL.createObjectURL(file);
          const st = byId('dt-tag-status');
          if (st) st.textContent = 'LOADED';
          NitrousSFX.tag();
        } catch {}
      });
    }

    // ------------------------------------------------------------------------
    // Official dontoliver.com blastWide / blastTall Opening Loader + "NITROUS" voice!
    // ------------------------------------------------------------------------
    let ldGen = 0, ldRaf = 0, ldTimers = [];
    function clearLd() {
      ldTimers.forEach((t) => clearTimeout(t));
      ldTimers = [];
      if (ldRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(ldRaf); ldRaf = 0; }
    }

    function playOfficialNitrousLoader(onMidSwap) {
      const veil = byId('dt-loader-veil');
      if (!veil) return false;
      clearLd();
      stopAllLoaderAudio();
      const myGen = ++ldGen;
      const isFullReplay = !onMidSwap;
      const isTall = (window.innerHeight || 720) > (window.innerWidth || 1280) * 1.05;
      const rm = isRm();
      const DUR = rm ? 520 : (isFullReplay ? 4200 : 2850);
      let swapped = false;
      let voiceFired = false;
      let whiteFired = false;
      const runSwap = () => {
        if (!swapped && typeof onMidSwap === 'function') {
          swapped = true;
          try { onMidSwap(); } catch {}
        }
      };

      const vid = byId('dt-blast-video');
      const finish = () => {
        if (myGen !== ldGen) return;
        clearLd();
        runSwap();
        veil.classList.remove('is-open', 'is-word', 'is-flash-hit', 'is-whiteout');
        veil.classList.add('is-leaving');
        document.documentElement.classList.remove('gi-veil-active', 'gi-boot-cover');
        if (vid && vid.pause) { try { vid.pause(); } catch {} }
        ldTimers.push(setTimeout(() => {
          if (myGen !== ldGen) return;
          veil.hidden = true;
          veil.setAttribute('aria-hidden', 'true');
          veil.classList.remove('is-leaving');
          stopAllLoaderAudio();
          syncRoomAmb();
        }, 320));
      };

      const fireVoiceImpact = () => {
        if (voiceFired || myGen !== ldGen) return;
        voiceFired = true;
        veil.classList.add('is-word', 'is-flash-hit');
        NitrousSFX.tag({ loader: true, force: true }); // Plays official dontoliver.com voice MP3 ("NITROUS")!
      };
      const fireWhiteout = () => {
        if (whiteFired || myGen !== ldGen) return;
        whiteFired = true;
        veil.classList.add('is-whiteout');
        playClip(DT_ASSETS.sfxWhoosh, 0.42, { loader: true });
        runSwap();
      };

      veil.onclick = () => { NitrousSFX.close(); finish(); };
      document.documentElement.classList.remove('gi-stage-reveal', 'gi-boot-cover');
      document.documentElement.classList.add('gi-veil-active');
      veil.hidden = false;
      veil.setAttribute('aria-hidden', 'false');
      veil.classList.remove('is-leaving', 'is-word', 'is-flash-hit', 'is-whiteout');
      void veil.offsetWidth;
      veil.classList.add('is-open');

      // Wire official blastWide / blastTall MP4 (graceful if blocked/offline)
      if (vid && !rm) {
        const wantSrc = isTall ? DT_ASSETS.blastTall : DT_ASSETS.blastWide;
        const wantPoster = isTall ? DT_ASSETS.blastPosterTall : DT_ASSETS.blastPosterWide;
        try {
          if (vid.getAttribute('poster') !== wantPoster) vid.setAttribute('poster', wantPoster);
          if (vid.getAttribute('src') !== wantSrc) {
            vid.setAttribute('src', wantSrc);
            if (vid.load) vid.load();
          }
          vid.currentTime = isFullReplay ? 1.8 : 2.9;
          const vp = vid.play && vid.play();
          if (vp && vp.catch) vp.catch(() => {});
        } catch {}
      }

      NitrousSFX.ignition(DUR + 400);
      ldTimers.push(setTimeout(fireVoiceImpact, rm ? 80 : (isFullReplay ? 1550 : 720)));
      ldTimers.push(setTimeout(fireWhiteout, rm ? 320 : Math.round(DUR * 0.80)));

      // Soft N2O studio fog plumes overlay
      const cvs = byId('dt-loader-canvas');
      const ctx = cvs && cvs.getContext ? cvs.getContext('2d') : null;
      const W = Math.min(window.innerWidth || 1280, 1600);
      const H = Math.min(window.innerHeight || 720, 960);
      if (cvs) { cvs.width = W; cvs.height = H; }
      const plumes = Array.from({ length: 24 }, (_, i) => ({
        x: (i % 2 === 0 ? -0.05 : 1.05) * W,
        y: (0.42 + (Math.random() - 0.5) * 0.48) * H,
        vx: (i % 2 === 0 ? 1 : -1) * (240 + Math.random() * 380),
        vy: (Math.random() - 0.5) * 90,
        r: 60 + Math.random() * 110
      }));

      const t0 = Date.now();
      const bar = byId('dt-ld-bar-fill'), rpm = byId('dt-ld-rpm'), psi = byId('dt-ld-psi'), pct = byId('dt-ld-pct'), sub = byId('dt-ld-sub');
      const step = () => {
        if (myGen !== ldGen) return;
        const p = Math.min(1, (Date.now() - t0) / DUR);
        const ease = 1 - Math.pow(1 - p, 2.2);
        if (bar) bar.style.width = (ease * 100).toFixed(1) + '%';
        if (rpm) rpm.textContent = Math.round(ease * 9190).toLocaleString() + ' RPM';
        if (psi) psi.textContent = 'N₂O ' + String(Math.round(ease * 980)).padStart(3, '0') + ' PSI';
        if (pct) pct.textContent = Math.round(ease * 100) + '%';
        if (sub) sub.textContent = p < 0.28 ? 'AIMING N₂O NOZZLE · STUDIO CYCLORAMA' : (p < 0.78 ? '“NITROUS” · DON TOLIVER (12/4)' : 'ENTERING STUDIO');
        if (ctx && cvs) {
          ctx.clearRect(0, 0, W, H);
          plumes.forEach((m) => {
            m.x += m.vx * 0.016; m.y += m.vy * 0.016; m.vx *= 0.96; m.r += 1.6;
            const a = (1 - p * 0.55) * 0.24;
            const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
            g.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')');
            g.addColorStop(0.6, 'rgba(198,200,203,' + (a * 0.45).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
          });
        }
        if (p < 1 && typeof requestAnimationFrame === 'function') ldRaf = requestAnimationFrame(step);
      };
      step();

      ldTimers.push(setTimeout(runSwap, Math.round(DUR * 0.55)));
      ldTimers.push(setTimeout(finish, DUR));
      // PR #50: hard orphan-veil safety net independent of ldGen
      setTimeout(() => {
        if (myGen === ldGen && veil && !veil.hidden) {
          try { finish(); } catch {}
        }
      }, DUR + 750);
      window.__giCleanupDonToliverLoader = () => {
        ldGen++;
        clearLd();
        runSwap();
        if (vid && vid.pause) { try { vid.pause(); } catch {} }
        if (veil) {
          veil.hidden = true;
          veil.setAttribute('aria-hidden', 'true');
          veil.classList.remove('is-open', 'is-word', 'is-flash-hit', 'is-whiteout', 'is-leaving');
        }
        document.documentElement.classList.remove('gi-veil-active');
      };
      return true;
    }

    window.__giPlayDonToliverLoader = playOfficialNitrousLoader;

    const prevEnter = window.__giOnDonToliverEnter;
    window.__giOnDonToliverEnter = () => {
      if (typeof prevEnter === 'function') { try { prevEnter(); } catch {} }
      syncRoomAmb();
    };

    // ------------------------------------------------------------------------
    // Official dontoliver.com 3-Layer Aiming Spray-Man + Press-and-Hold ANYWHERE!
    // Exact genMeta.figures.aim coords:
    //   horn.rect  = [0.320833, 0.36,   0.479167, 0.205]
    //   horn.pivot = [0.7779,   0.374245]
    //   horn.mouth = [0.355665, 0.534057]
    //   hand.rect  = [0.679167, 0.3525, 0.175,    0.0575]
    // ------------------------------------------------------------------------
    const hazBtn = byId('dt-corner-hazmat');
    const manBody = byId('dt-man-body');
    const manHorn = byId('dt-man-horn');
    const manRig = byId('dt-man-rig');

    function syncManAspect() {
      if (manBody && manRig && manBody.naturalWidth > 0 && manBody.naturalHeight > 0) {
        manRig.style.aspectRatio = manBody.naturalWidth + ' / ' + manBody.naturalHeight;
      }
    }
    if (manBody && hazBtn) {
      if (manBody.complete && manBody.naturalWidth > 0) syncManAspect();
      manBody.addEventListener('load', syncManAspect);
      manBody.addEventListener('error', () => {
        if (manBody.src !== DT_ASSETS.figureSpray) {
          hazBtn.classList.add('is-fallback');
          manBody.src = DT_ASSETS.figureSpray;
        }
      }, { once: true });
    }
    if (manHorn && hazBtn) {
      manHorn.addEventListener('error', () => {
        hazBtn.classList.add('is-fallback');
        if (manBody && manBody.src !== DT_ASSETS.figureSpray) manBody.src = DT_ASSETS.figureSpray;
      }, { once: true });
    }

    // Default resting pose aims coolly up-left (matching official dontoliver.com!)
    let hornDeg = 52;
    let targetHornDeg = 52;
    let sprayHeld = false;
    let tapTailUntil = 0;
    let sprayPuffs = [];
    let ambWisps = [];
    let sprayRaf = 0;
    let hasSprayedOnce = false;
    let lastSprayX = (typeof window !== 'undefined' ? window.innerWidth : 1280) * 0.36;
    let lastSprayY = (typeof window !== 'undefined' ? window.innerHeight : 720) * 0.36;
    let sprayedOnHaz = false;

    if (manHorn) manHorn.style.setProperty('--dt-horn-deg', hornDeg + 'deg');

    function aimToward(clientX, clientY, immediate) {
      if (!manHorn || !manRig || !manRig.getBoundingClientRect) return;
      const r = manRig.getBoundingClientRect();
      if (r.width < 12 || r.height < 12) return;
      const px = r.left + r.width * 0.7779;
      const py = r.top + r.height * 0.374245;
      const baseDx = (0.355665 - 0.7779) * r.width;
      const baseDy = (0.534057 - 0.374245) * r.height;
      const baseAng = Math.atan2(baseDy, baseDx);
      const curAng = Math.atan2(clientY - py, clientX - px);
      let diff = ((curAng - baseAng) * 180) / Math.PI;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      targetHornDeg = Math.max(-18, Math.min(92, diff));
      if (immediate) {
        hornDeg = targetHornDeg;
        manHorn.style.setProperty('--dt-horn-deg', hornDeg.toFixed(1) + 'deg');
      } else if (!sprayRaf && typeof requestAnimationFrame === 'function') {
        sprayRaf = requestAnimationFrame(runSprayCanvas);
      }
    }

    function getNozzleMouth() {
      const W = window.innerWidth || 1280, H = window.innerHeight || 720;
      if (!manRig || !manRig.getBoundingClientRect) return { x: W - 150, y: H - 170, ang: -2.35 };
      const r = manRig.getBoundingClientRect();
      if (!r.width || !r.height) return { x: W - 150, y: H - 170, ang: -2.35 };
      const px = r.left + r.width * 0.7779;
      const py = r.top + r.height * 0.374245;
      const dx = (0.355665 - 0.7779) * r.width;
      const dy = (0.534057 - 0.374245) * r.height;
      const rad = (hornDeg * Math.PI) / 180;
      const mx = px + dx * Math.cos(rad) - dy * Math.sin(rad);
      const my = py + dx * Math.sin(rad) + dy * Math.cos(rad);
      return { x: mx, y: my, ang: Math.atan2(my - py, mx - px) };
    }

    // Spawn pressurized N2O from nozzle (full-viewport reach!), around the pressed spot,
    // AND billowing inward from ALL 4 screen edges!
    function spawnSprayJet(count, power) {
      const W = window.innerWidth || 1280, H = window.innerHeight || 720;
      const isMob = W < 769;
      const nz = getNozzleMouth();
      const isDark = document.documentElement.getAttribute('data-theme') === 'dawn';

      // Direct vector from nozzle toward exact cursor/tap position across entire screen
      const tx = sprayedOnHaz ? (W * (0.12 + Math.random() * 0.55)) : lastSprayX;
      const ty = sprayedOnHaz ? (H * (0.12 + Math.random() * 0.60)) : lastSprayY;
      const directAng = Math.atan2(ty - nz.y, tx - nz.x);
      const dist = Math.hypot(tx - nz.x, ty - nz.y);
      const reachBoost = Math.max(1.0, Math.min(2.65, dist / (isMob ? 260 : 420)));

      // 1) High-velocity main stream from horn mouth reaching all the way across screen
      for (let k = 0; k < count; k++) {
        const sp = (power || 1) * reachBoost * (12 + Math.random() * 19);
        const spread = (Math.random() - 0.5) * 0.44;
        const a = (sprayedOnHaz ? nz.ang : directAng) + spread;
        sprayPuffs.push({
          x: nz.x + (Math.random() - 0.5) * 10,
          y: nz.y + (Math.random() - 0.5) * 10,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.25,
          r: (isMob ? 20 : 24) + Math.random() * 28,
          grow: (isMob ? 2.4 : 3.2) + Math.random() * 2.4,
          drag: 0.976,
          life: 1,
          decay: 0.0056 + Math.random() * 0.0055,
          wobble: Math.random() * Math.PI * 2,
          alphaMul: 0.68,
          dark: isDark
        });
      }

      // 2) Full-screen pressurized mist billowing inward from ALL 4 SCREEN EDGES!
      const edgeCount = Math.max(2, Math.round(count * (isMob ? 0.45 : 0.65)));
      for (let e = 0; e < edgeCount; e++) {
        const side = Math.floor(Math.random() * 4); // 0=left, 1=right, 2=top, 3=bottom
        let ex, ey, evx, evy;
        const esp = (power || 1) * (isMob ? 5.5 : 8.5) * (0.65 + Math.random() * 0.95);
        if (side === 0) {
          ex = -36; ey = Math.random() * H;
          evx = esp; evy = (Math.random() - 0.5) * esp * 0.55;
        } else if (side === 1) {
          ex = W + 36; ey = Math.random() * H;
          evx = -esp; evy = (Math.random() - 0.5) * esp * 0.55;
        } else if (side === 2) {
          ex = Math.random() * W; ey = -36;
          evx = (Math.random() - 0.5) * esp * 0.55; evy = esp * 0.9;
        } else {
          ex = Math.random() * W; ey = H + 36;
          evx = (Math.random() - 0.5) * esp * 0.55; evy = -esp * 0.95;
        }
        sprayPuffs.push({
          x: ex, y: ey, vx: evx, vy: evy,
          r: (isMob ? 52 : 76) + Math.random() * (isMob ? 54 : 88),
          grow: (isMob ? 2.2 : 3.1) + Math.random() * 2.2,
          drag: 0.972,
          life: 1,
          decay: 0.0062 + Math.random() * 0.0052,
          wobble: Math.random() * Math.PI * 2,
          alphaMul: 0.52,
          dark: isDark
        });
      }

      // 3) Soft local cloud burst around the exact pressed spot (covers top-left/far edges immediately!)
      if (!sprayedOnHaz && dist > 140) {
        const hitN = isMob ? 1 : 2;
        for (let m = 0; m < hitN; m++) {
          const ha = Math.random() * Math.PI * 2;
          const hsp = 2.4 + Math.random() * 5.2;
          sprayPuffs.push({
            x: lastSprayX + (Math.random() - 0.5) * 44,
            y: lastSprayY + (Math.random() - 0.5) * 44,
            vx: Math.cos(ha) * hsp + Math.cos(directAng) * 2.6,
            vy: Math.sin(ha) * hsp + Math.sin(directAng) * 2.6,
            r: (isMob ? 30 : 42) + Math.random() * 44,
            grow: (isMob ? 2.6 : 3.4) + Math.random() * 2.2,
            drag: 0.968,
            life: 1,
            decay: 0.0072 + Math.random() * 0.0058,
            wobble: Math.random() * Math.PI * 2,
            alphaMul: 0.48,
            dark: isDark
          });
        }
      }

      const maxPuffs = isMob ? 150 : 340;
      if (sprayPuffs.length > maxPuffs) sprayPuffs.splice(0, sprayPuffs.length - maxPuffs);
    }

    function ensureAmbWisps(W, H) {
      if (ambWisps.length || isRm()) return;
      for (let i = 0; i < 10; i++) {
        ambWisps.push({
          x: Math.random() * W,
          y: i < 4 ? (i % 2 === 0 ? H * 0.08 : H * 0.92) : H * (0.15 + Math.random() * 0.72),
          r: 150 + Math.random() * 190,
          vx: (i % 3 === 0 ? 1 : -1) * (0.20 + Math.random() * 0.28),
          vy: (Math.random() - 0.5) * 0.14,
          a: 0.09 + Math.random() * 0.08
        });
      }
    }

    function runSprayCanvas() {
      sprayRaf = 0;
      const onDt = document.documentElement.getAttribute('data-page') === 'dontoliver';
      if (!onDt) { sprayPuffs = []; return; }
      if (window.__giArcadePaused) {
        if (typeof requestAnimationFrame === 'function') sprayRaf = requestAnimationFrame(runSprayCanvas);
        return;
      }

      if (manHorn && Math.abs(targetHornDeg - hornDeg) > 0.08) {
        hornDeg += (targetHornDeg - hornDeg) * 0.24;
        manHorn.style.setProperty('--dt-horn-deg', hornDeg.toFixed(1) + 'deg');
      }

      const cvs = byId('dt-smoke-canvas');
      if (!cvs || !cvs.getContext) { sprayPuffs = []; return; }
      const W = window.innerWidth || 1280, H = window.innerHeight || 720;
      const isMob = W < 769;
      if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const fxOk = isFxOn();
      const now = Date.now();
      const activelySpraying = sprayHeld || now < tapTailUntil;
      if (activelySpraying && fxOk) {
        spawnSprayJet(isMob ? 3 : 6, isMob ? 0.92 : 1.12);
      }

      // Soft ambient concrete wisps drifting across all screen edges
      if (fxOk && !isRm()) {
        ensureAmbWisps(W, H);
        const isDark = document.documentElement.getAttribute('data-theme') === 'dawn';
        ambWisps.forEach((w) => {
          w.x += w.vx; w.y += w.vy;
          if (w.x + w.r < -50) w.x = W + w.r + 20;
          if (w.x - w.r > W + 50) w.x = -w.r - 20;
          const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
          const c = isDark ? '186,214,255' : '255,255,255';
          g.addColorStop(0, 'rgba(' + c + ',' + (isDark ? w.a * 0.36 : w.a).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(' + c + ',0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Dense volumetric N2O smoke puffs (#fff lit core + cool rgb(198,200,203) shadow rim)
      sprayPuffs = sprayPuffs.filter((p) => {
        p.wobble += 0.075;
        p.x += p.vx + Math.sin(p.wobble) * 0.42;
        p.y += p.vy + Math.cos(p.wobble * 0.7) * 0.30;
        const dg = p.drag || 0.974;
        p.vx *= dg;
        p.vy *= dg;
        p.r += p.grow;
        p.life -= p.decay;
        if (p.life <= 0) return false;
        const fade = Math.min(1, p.life * 1.45);
        const al = Math.min(0.80, fade * (p.alphaMul || 0.62));
        const g = ctx.createRadialGradient(p.x - p.r * 0.16, p.y - p.r * 0.16, 0, p.x, p.y, p.r);
        if (p.dark) {
          g.addColorStop(0, 'rgba(225,240,255,' + (al * 0.56).toFixed(3) + ')');
          g.addColorStop(0.55, 'rgba(148,185,230,' + (al * 0.26).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(100,130,180,0)');
        } else {
          g.addColorStop(0, 'rgba(255,255,255,' + al.toFixed(3) + ')');
          g.addColorStop(0.50, 'rgba(236,238,240,' + (al * 0.78).toFixed(3) + ')');
          g.addColorStop(0.82, 'rgba(198,200,203,' + (al * 0.34).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(198,200,203,0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        return true;
      });

      const needsMore = activelySpraying || sprayPuffs.length > 0 || Math.abs(targetHornDeg - hornDeg) > 0.1 || (fxOk && !isRm());
      if (!activelySpraying && sprayPuffs.length === 0) {
        document.documentElement.classList.remove('dt-is-spraying');
      }
      if (needsMore && typeof requestAnimationFrame === 'function') {
        sprayRaf = requestAnimationFrame(runSprayCanvas);
      }
    }

    // ------------------------------------------------------------------------
    // PR #54: Live Intro-Style "N I T R O U S" Wordmark + Voice Overlay on Push
    // ------------------------------------------------------------------------
    let wordHideTimer = 0;
    let wordOutTimer = 0;
    let wordHeld = false;
    let wordShownAt = 0;
    function clearWordTimers() {
      if (wordHideTimer) { clearTimeout(wordHideTimer); wordHideTimer = 0; }
      if (wordOutTimer) { clearTimeout(wordOutTimer); wordOutTimer = 0; }
    }
    function hideNitroWordFx(immediate) {
      clearWordTimers();
      wordHeld = false;
      const wEl = byId('dt-nitro-word-fx');
      if (!wEl) return;
      if (immediate) {
        wEl.hidden = true;
        wEl.classList.remove('is-open', 'is-word', 'is-flash-hit', 'is-held', 'is-leaving');
        return;
      }
      wEl.classList.remove('is-held', 'is-flash-hit');
      wEl.classList.add('is-leaving');
      wordOutTimer = setTimeout(() => {
        wEl.hidden = true;
        wEl.classList.remove('is-open', 'is-word', 'is-leaving');
      }, 420);
    }
    function showNitroWordFx(holdMode) {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      const wEl = byId('dt-nitro-word-fx');
      if (!wEl) return;
      clearWordTimers();
      wordHeld = Boolean(holdMode);
      wordShownAt = Date.now();
      wEl.hidden = false;
      wEl.classList.remove('is-leaving', 'is-word', 'is-flash-hit', 'is-held');
      void wEl.offsetWidth;
      wEl.classList.add('is-open', 'is-word', 'is-flash-hit');
      if (wordHeld) {
        wEl.classList.add('is-held');
      } else {
        wordHideTimer = setTimeout(() => hideNitroWordFx(false), isRm() ? 650 : 1480);
      }
    }
    function releaseNitroWordFx() {
      if (!wordHeld) return;
      wordHeld = false;
      clearWordTimers();
      const elapsed = Date.now() - wordShownAt;
      const minStay = isRm() ? 520 : 1180;
      const waitMs = Math.max(360, minStay - elapsed);
      wordHideTimer = setTimeout(() => hideNitroWordFx(false), waitMs);
    }

    // ------------------------------------------------------------------------
    // PR #54: Official dontoliver.com Foreground Button & Touch VFX Engine
    // ------------------------------------------------------------------------
    let lastHoverVfxTs = 0;
    function spawnUiMicroSmoke(x, y, count) {
      if (!isFxOn() || isRm()) return;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dawn';
      const n = count || 4;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.6 + Math.random() * 3.8;
        sprayPuffs.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.5,
          r: 14 + Math.random() * 18,
          grow: 1.4 + Math.random() * 1.1,
          drag: 0.94,
          life: 0.72,
          decay: 0.022 + Math.random() * 0.012,
          wobble: Math.random() * Math.PI * 2,
          alphaMul: 0.36,
          dark: isDark
        });
      }
      if (!sprayRaf && typeof requestAnimationFrame === 'function') {
        sprayRaf = requestAnimationFrame(runSprayCanvas);
      }
    }
    function trimVfxLayer(layer, maxNodes) {
      while (layer.childNodes.length > maxNodes) {
        layer.removeChild(layer.firstChild);
      }
    }
    function spawnUiVfx(x, y, kind, targetEl) {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      if (!isFxOn() || isRm()) return;
      const layer = byId('dt-ui-vfx-layer');
      if (!layer) return;
      if (layer.hidden) layer.hidden = false;

      let cx = x, cy = y;
      if ((typeof cx !== 'number' || typeof cy !== 'number' || (cx === 0 && cy === 0)) && targetEl && targetEl.getBoundingClientRect) {
        const r = targetEl.getBoundingClientRect();
        cx = r.left + r.width * 0.5;
        cy = r.top + r.height * 0.5;
      }
      if (typeof cx !== 'number' || typeof cy !== 'number') {
        cx = (window.innerWidth || 1280) * 0.5;
        cy = (window.innerHeight || 720) * 0.5;
      }

      const mode = kind || 'tap';
      if (mode === 'hover') {
        const now = Date.now();
        if (now - lastHoverVfxTs < 75) return;
        lastHoverVfxTs = now;
        const wisp = document.createElement('span');
        wisp.className = 'dt-vfx-hover-wisp';
        wisp.style.left = cx + 'px';
        wisp.style.top = cy + 'px';
        layer.appendChild(wisp);
        trimVfxLayer(layer, 28);
        setTimeout(() => { wisp.remove && wisp.remove(); }, 420);
        if (targetEl && targetEl.classList) {
          targetEl.classList.remove('is-dt-sheen');
          void targetEl.offsetWidth;
          targetEl.classList.add('is-dt-sheen');
          setTimeout(() => { targetEl.classList && targetEl.classList.remove('is-dt-sheen'); }, 460);
        }
        return;
      }

      // Brief tactile press impulse on the touched button / card / tab
      if (targetEl && targetEl.classList) {
        targetEl.classList.remove('is-dt-hit', 'is-dt-sheen');
        void targetEl.offsetWidth;
        targetEl.classList.add('is-dt-hit', 'is-dt-sheen');
        setTimeout(() => {
          targetEl.classList && targetEl.classList.remove('is-dt-hit', 'is-dt-sheen');
        }, 440);
      }

      // Aim Spray-Man slightly toward the touched UI control + micro studio mist
      aimToward(cx, cy, false);
      spawnUiMicroSmoke(cx, cy, mode === 'blast' ? 10 : (mode === 'whoosh' ? 6 : 3));

      // Pressurized valve shock ring (tinted for caliper swatches!)
      const ring = document.createElement('span');
      ring.className = 'dt-vfx-ring' + (mode === 'blast' ? ' dt-vfx-ring--blast' : (mode === 'whoosh' ? ' dt-vfx-ring--whoosh' : ''));
      ring.style.left = cx + 'px';
      ring.style.top = cy + 'px';
      if (mode === 'swatch' && targetEl && window.getComputedStyle) {
        try {
          const swBg = window.getComputedStyle(targetEl).backgroundColor;
          if (swBg && swBg !== 'rgba(0, 0, 0, 0)') ring.style.setProperty('--dt-vfx-tint', swBg);
        } catch {}
      }
      layer.appendChild(ring);
      setTimeout(() => { ring.remove && ring.remove(); }, mode === 'blast' ? 620 : 480);

      if (mode === 'blast') {
        const ring2 = document.createElement('span');
        ring2.className = 'dt-vfx-ring dt-vfx-ring--blast2';
        ring2.style.left = cx + 'px';
        ring2.style.top = cy + 'px';
        layer.appendChild(ring2);
        setTimeout(() => { ring2.remove && ring2.remove(); }, 760);
      }

      // Crisp softbox flash spark at press point
      const flash = document.createElement('span');
      flash.className = 'dt-vfx-flash' + (mode === 'blast' ? ' dt-vfx-flash--blast' : '');
      flash.style.left = cx + 'px';
      flash.style.top = cy + 'px';
      layer.appendChild(flash);
      setTimeout(() => { flash.remove && flash.remove(); }, 340);

      // Diagonal pressurized air-mist streak on era switches / modals / menu open
      if (mode === 'whoosh' || mode === 'blast') {
        const streak = document.createElement('span');
        streak.className = 'dt-vfx-whoosh';
        streak.style.top = cy + 'px';
        layer.appendChild(streak);
        setTimeout(() => { streak.remove && streak.remove(); }, 540);
      }

      // Volumetric studio N2O radial micro-puffs right around the pressed button
      const puffCount = mode === 'blast' ? 8 : (mode === 'whoosh' ? 6 : 4);
      for (let i = 0; i < puffCount; i++) {
        const p = document.createElement('span');
        p.className = 'dt-vfx-puff';
        const ang = (Math.PI * 2 * i) / puffCount + (Math.random() - 0.5) * 0.5;
        const dist = (mode === 'blast' ? 68 : (mode === 'whoosh' ? 48 : 30)) + Math.random() * (mode === 'blast' ? 56 : 24);
        const sz = (mode === 'blast' ? 30 : 18) + Math.random() * (mode === 'blast' ? 28 : 16);
        p.style.left = cx + 'px';
        p.style.top = cy + 'px';
        p.style.width = sz.toFixed(0) + 'px';
        p.style.height = sz.toFixed(0) + 'px';
        p.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
        p.style.setProperty('--dy', (Math.sin(ang) * dist - 8).toFixed(1) + 'px');
        layer.appendChild(p);
        setTimeout(() => { p.remove && p.remove(); }, mode === 'blast' ? 660 : 520);
      }
      trimVfxLayer(layer, 34);
    }

    function startSpray(clientX, clientY, onHaz) {
      warmOfficialAudio();
      sprayedOnHaz = Boolean(onHaz);
      if (typeof clientX === 'number' && typeof clientY === 'number') {
        lastSprayX = clientX;
        lastSprayY = clientY;
        aimToward(clientX, clientY, false);
      }
      if (!hasSprayedOnce) {
        hasSprayedOnce = true;
        hazBtn && hazBtn.classList.add('has-sprayed');
      }
      tapTailUntil = Math.max(tapTailUntil, Date.now() + 680);
      if (sprayHeld) return;
      sprayHeld = true;
      document.documentElement.classList.add('dt-is-spraying');
      hazBtn && hazBtn.classList.add('is-spraying');
      if (isFxOn()) {
        spawnSprayJet(22, 1.30);
        spawnUiVfx(clientX, clientY, 'blast', onHaz ? hazBtn : null);
      }
      NitrousSFX.blastStart();
      NitrousSFX.tag({ force: Boolean(onHaz) }); // Says official "NITROUS" voice line just like the intro!
      showNitroWordFx(true);                     // Displays intro-style staggered "N I T R O U S" slam wordmark!
      if (!sprayRaf && typeof requestAnimationFrame === 'function') sprayRaf = requestAnimationFrame(runSprayCanvas);
    }
    function endSpray() {
      if (!sprayHeld) return;
      sprayHeld = false;
      hazBtn && hazBtn.classList.remove('is-spraying');
      NitrousSFX.blastEnd();
      releaseNitroWordFx();
    }
    function quickBurstSpray() {
      if (!isFxOn()) return;
      sprayedOnHaz = true;
      tapTailUntil = Math.max(tapTailUntil, Date.now() + 660);
      document.documentElement.classList.add('dt-is-spraying');
      spawnSprayJet(28, 1.34);
      if (!sprayRaf && typeof requestAnimationFrame === 'function') sprayRaf = requestAnimationFrame(runSprayCanvas);
    }
    function triggerNitroBlast(clientX, clientY, sourceEl) {
      warmOfficialAudio();
      if (!hasSprayedOnce) {
        hasSprayedOnce = true;
        hazBtn && hazBtn.classList.add('has-sprayed');
      }
      sprayedOnHaz = true;
      tapTailUntil = Math.max(tapTailUntil, Date.now() + 1080);
      document.documentElement.classList.add('dt-is-spraying');
      if (hazBtn) {
        hazBtn.classList.add('is-spraying');
        setTimeout(() => { if (!sprayHeld) hazBtn.classList.remove('is-spraying'); }, 760);
      }
      if (isFxOn()) {
        spawnSprayJet(36, 1.42);
        spawnUiVfx(clientX, clientY, 'blast', sourceEl || byId('dt-purge-btn'));
      }
      NitrousSFX.purge(true);  // Plays sfxBlastStart + official "NITROUS" voice MP3 + sfxBlastEnd!
      showNitroWordFx(false);  // Slams intro-style "N I T R O U S" wordmark right through the smoke!
      if (!sprayRaf && typeof requestAnimationFrame === 'function') sprayRaf = requestAnimationFrame(runSprayCanvas);
    }

    // Start ambient studio wisps & pre-warm official dontoliver.com audio on entering #dontoliver
    const startAmbOnEnter = () => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      warmOfficialAudio();
      const layer = byId('dt-ui-vfx-layer');
      if (layer) layer.hidden = false;
      if (!sprayRaf && typeof requestAnimationFrame === 'function') {
        sprayRaf = requestAnimationFrame(runSprayCanvas);
      }
    };
    const prevEnter2 = window.__giOnDonToliverEnter;
    window.__giOnDonToliverEnter = () => {
      if (typeof prevEnter2 === 'function') { try { prevEnter2(); } catch {} }
      startAmbOnEnter();
    };
    if (document.documentElement.getAttribute('data-page') === 'dontoliver') startAmbOnEnter();

    // OG dontoliver.com mechanic: CLICK/TAP & HOLD *ANYWHERE* that is NOT a button/link/control!
    const INTERACTIVE_BLOCK_SEL = 'a, button:not(#dt-corner-hazmat), input, select, textarea, label, summary, iframe, #mg-theater, .mg-theater, #dt-garage-race, [role="tab"], [role="button"]:not(#dt-corner-hazmat), [role="menuitem"], .dt-swatch, .dt-ed-media, .dt-ed-card, .dt-vid-card, .dt-track, .dt-modal__panel, #site-nav, #mobile-menu, #dt-dock, #dt-menu-pop, #dt-loader-veil, #legal-modal, #back-to-top-fab';
    const UI_FX_SEL = 'button, a, .dt-swatch, .dt-ed-media, .dt-ed-card, .dt-track, .dt-vid-card, .dt-era-tab, .dt-filter-btn, .dt-vinyl, .dt-spec, .dt-pillar, .dt-grammy-card, .dt-cart-pill, [role="tab"], [role="menuitem"]';
    const UI_SCOPE_SEL = '#dontoliver, #dt-dock, #dt-menu-pop, #dt-inspect-modal, #dt-saved-modal, #dt-vid-modal, #back-to-top-fab, #site-nav, #mobile-menu';
    let lastTouchFxEl = null;
    let lastTouchFxTs = 0;

    function dispatchUiFeedback(el, cx, cy) {
      if (!el) return;
      warmOfficialAudio();
      syncRoomAmb();
      if (el.id === 'dt-dock-snd' || el.id === 'dt-corner-hazmat' || el.id === 'dt-menu-tag' || el.id === 'dt-replay-btn' || el.id === 'dt-menu-intro') {
        if (el.id === 'dt-replay-btn' || el.id === 'dt-menu-intro' || el.id === 'dt-dock-snd') {
          spawnUiVfx(cx, cy, 'tap', el);
        }
        return;
      }
      if (el.id === 'dt-menu-purge' || el.id === 'dt-purge-btn') {
        triggerNitroBlast(cx, cy, el);
        return;
      }
      if (el.id === 'dt-era-vinyl') {
        spawnUiVfx(cx, cy, 'tap', el);
        // vinyl's own click handler triggers NitrousSFX.tick(); keep touch instant without double-play
        return;
      }
      if (el.classList && el.classList.contains('dt-swatch')) {
        spawnUiVfx(cx, cy, 'swatch', el);
        NitrousSFX.swatch();
        return;
      }
      if (el.classList && el.classList.contains('dt-era-tab')) {
        spawnUiVfx(cx, cy, 'whoosh', el);
        NitrousSFX.era();
        return;
      }
      if (el.classList && el.classList.contains('dt-filter-btn')) {
        spawnUiVfx(cx, cy, 'tap', el);
        NitrousSFX.filter();
        return;
      }
      if ((el.classList && (el.classList.contains('dt-ed-save') || el.id === 'dt-inspect-save')) || (el.hasAttribute && el.hasAttribute('data-dt-save'))) {
        const saved = el.classList.contains('is-saved') || el.getAttribute('aria-pressed') === 'true';
        spawnUiVfx(cx, cy, 'tap', el);
        NitrousSFX.save(!saved);
        return;
      }
      if (el.classList && (el.classList.contains('dt-ed-media') || el.classList.contains('dt-vid-card') || el.id === 'dt-saved-btn' || el.id === 'dt-dock-menu')) {
        quickBurstSpray();
        spawnUiVfx(cx, cy, 'whoosh', el);
        NitrousSFX.open();
        return;
      }
      if (el.classList && el.classList.contains('dt-modal__close')) {
        spawnUiVfx(cx, cy, 'whoosh', el);
        NitrousSFX.close();
        return;
      }
      spawnUiVfx(cx, cy, 'tap', el);
      NitrousSFX.select();
    }

    document.addEventListener('pointerdown', (e) => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const veil = byId('dt-loader-veil');
      if (veil && !veil.hidden) return;
      const target = e.target;
      const onHaz = Boolean(target && target.closest && target.closest('#dt-corner-hazmat'));
      if (!onHaz && target && target.closest && target.closest(INTERACTIVE_BLOCK_SEL)) {
        // On touch/pen screens fire crisp dontoliver.com VFX + SFX immediately on finger contact!
        if (e.pointerType === 'touch' || e.pointerType === 'pen') {
          const uiEl = target.closest(UI_FX_SEL);
          if (uiEl && uiEl.closest(UI_SCOPE_SEL)) {
            lastTouchFxEl = uiEl;
            lastTouchFxTs = Date.now();
            dispatchUiFeedback(uiEl, e.clientX, e.clientY);
          }
        }
        return;
      }
      startSpray(e.clientX, e.clientY, onHaz);
    }, { passive: true });

    if (hazBtn) {
      hazBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerNitroBlast(undefined, undefined, hazBtn);
        }
      });
    }
    // Bonus shortcut: pressing "N" on #dontoliver (outside inputs & active Garage Race) triggers a full NITROUS blast!
    document.addEventListener('keydown', (e) => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      if (window.__giDtRaceRunning || document.documentElement.classList.contains('mg-theater-open')) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'n' && e.key !== 'N') return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      const veil = byId('dt-loader-veil');
      if (veil && !veil.hidden) return;
      triggerNitroBlast((window.innerWidth || 1280) * 0.5, (window.innerHeight || 720) * 0.48, hazBtn);
    });
    document.addEventListener('pointerup', endSpray, { passive: true });
    document.addEventListener('pointercancel', endSpray, { passive: true });
    window.addEventListener('blur', () => { endSpray(); hideNitroWordFx(true); stopRoomAmb(); }, { passive: true });

    // Live horn aiming (desktop mouse + mobile drag!) + official 96px HUD dock proximity fade + subtle vapor trail
    const dockEl = byId('dt-dock');
    let lastTrailTs = 0;
    const onMoveAim = (e) => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      if (dockEl && dockEl.getBoundingClientRect && e.pointerType !== 'touch') {
        const dr = dockEl.getBoundingClientRect();
        const dx = Math.max(dr.left - e.clientX, 0, e.clientX - dr.right);
        const dy = Math.max(dr.top - e.clientY, 0, e.clientY - dr.bottom);
        dockEl.classList.toggle('is-near', Math.hypot(dx, dy) <= 96);
      }
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        if (sprayHeld) { lastSprayX = e.clientX; lastSprayY = e.clientY; sprayedOnHaz = false; }
        else if (isFxOn() && !isRm() && e.pointerType !== 'touch') {
          const now = Date.now();
          if (now - lastTrailTs > 95) {
            lastTrailTs = now;
            spawnUiMicroSmoke(e.clientX, e.clientY, 1);
          }
        }
        if (!isRm()) aimToward(e.clientX, e.clientY, false);
      }
    };
    document.addEventListener('pointermove', onMoveAim, { passive: true });
    document.addEventListener('mousemove', onMoveAim, { passive: true });

    // Delegated official dontoliver.com hover tick + studio specular glint VFX across #dontoliver
    document.addEventListener('pointerover', (e) => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      if (e.pointerType === 'touch') return;
      const t = e.target && e.target.closest ? e.target.closest(UI_FX_SEL + ', #dt-corner-hazmat') : null;
      if (!t || !t.closest(UI_SCOPE_SEL + ', #dt-corner-hazmat') || (e.relatedTarget && t.contains && t.contains(e.relatedTarget))) return;
      NitrousSFX.hover();
      spawnUiVfx(e.clientX, e.clientY, 'hover', t);
    }, true);

    // Delegated official dontoliver.com click SFX + pressurized button VFX (deduped against instant touch pointerdown)
    document.addEventListener('click', (e) => {
      if (document.documentElement.getAttribute('data-page') !== 'dontoliver') return;
      const el = e.target && e.target.closest ? e.target.closest(UI_FX_SEL) : null;
      if (!el || !el.closest(UI_SCOPE_SEL)) return;
      if (el === lastTouchFxEl && Date.now() - lastTouchFxTs < 650) {
        lastTouchFxEl = null;
        return;
      }
      dispatchUiFeedback(el, e.clientX, e.clientY);
    }, true);

    const sndBtn = byId('dt-dock-snd');
    if (sndBtn) {
      sndBtn.addEventListener('click', () => {
        setTimeout(() => {
          if (isSoundOn()) { NitrousSFX.save(true); syncRoomAmb(); }
          else { stopRoomAmb(); stopSprayLoop(); }
        }, 25);
      });
    }
    window.__giDonToliverApi = Object.assign(window.__giDonToliverApi || {}, {
      quickBurstSpray,
      triggerNitroBlast,
      showNitroWordFx,
      hideNitroWordFx,
      spawnUiVfx,
      assets: DT_ASSETS
    });
  })();

