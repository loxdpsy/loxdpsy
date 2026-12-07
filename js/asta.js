  (function initBlackCloverAsta() {
    const byId = (id) => document.getElementById(id);
    const pageEl = byId('asta');
    const loaderEl = byId('asta-loader-veil');
    if (!pageEl || !loaderEl) return;

    const reducedMotion = () =>
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSfxOn = () =>
      !(window.GenshinSFX && typeof window.GenshinSFX.isEnabled === 'function' && !window.GenshinSFX.isEnabled());

    function wireFallbackImg(img) {
      if (!img || img.__bcFbWired) return;
      img.__bcFbWired = true;
      const stepFb = () => {
        const raw = img.getAttribute('data-bc-fallback') || '';
        const list = raw.split('|').map((s) => s.trim()).filter(Boolean);
        if (!list.length) return;
        const next = list.shift();
        if (list.length) img.setAttribute('data-bc-fallback', list.join('|'));
        else img.removeAttribute('data-bc-fallback');
        if (next && img.src !== next) img.src = next;
      };
      img.addEventListener('error', stepFb);
      if (img.complete && img.naturalWidth === 0) stepFb();
    }
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#asta img[data-bc-fallback], #asta-loader-veil img[data-bc-fallback]').forEach(wireFallbackImg);
    }

    const BC_VISUALS = {
      asta: {
        src: 'https://bclover.jp/assets/img/character/full/main/asta.png',
        fallback: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        poster: false,
        unite: false,
        tag: 'ANTI-MAGIC · 0 MANA',
        cap: 'Official Studio Pierrot S2 Render'
      },
      liebe: {
        src: 'https://bclover.jp/assets/img/character/full/main/liebe.png',
        fallback: 'https://bclover.jp/assets/img/character/thum/main/liebe.png',
        poster: false,
        unite: false,
        tag: 'SWORN BROTHER · LIEBE',
        cap: 'Official Anti-Magic Devil Render'
      },
      unite: {
        src: 'https://static.wikia.nocookie.net/blackclover/images/c/c8/Asta_united_with_Liebe.png/revision/latest/scale-to-width-down/1200?cb=20261017171453',
        fallback: 'https://static.wikia.nocookie.net/blackclover/images/6/62/Chapter_327.png/revision/latest?cb=20220324030409|https://static.wikia.nocookie.net/blackclover/images/0/0c/Black_Asta.png/revision/latest?cb=20190304215704',
        poster: true,
        unite: true,
        tag: 'DEVIL UNION · UNITE!',
        cap: 'Equal Contract Fusion · Asta × Liebe'
      }
    };

    const BC_CHARAS = {
      asta: {
        img: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        fallback: 'https://bclover.jp/assets/img/character/full/main/asta.png',
        nameHtml: 'Asta <small>アスタ</small>',
        cv: 'EN: Dallas Reid · JP: Gakuto Kajiwara',
        bio: 'Magicless orphan from Hage Village who awakened Licht’s corrupted Five-Leaf Clover Grimoire, partnered with Liebe as an equal, and became the youngest Wizard King in Clover Kingdom history.',
        tag: '5-Leaf Host',
        meta: [
          ['Attribute', 'Anti-Magic (0 Mana)'],
          ['Final Rank', '29th Wizard King'],
          ['Squad / Origin', 'Black Bulls · Hage'],
          ['Birthday / Age', 'Oct 4 · 20 (Ch. 392)']
        ],
        stats: [
          ['Power', '5 / 5', 100, ''],
          ['Magic', '0 / 5', 2, 'is-zero'],
          ['Stamina', '6 / 5', 100, 'is-gold'],
          ['Vitality', '5 / 5', 100, ''],
          ['Wisdom', '1 / 5', 20, ''],
          ['Devil Sync', '100%', 100, 'is-gold']
        ],
        voId: 'asta-madada',
        voBtn: 'Play Asta Voice'
      },
      liebe: {
        img: 'https://bclover.jp/assets/img/character/thum/main/liebe.png',
        fallback: 'https://bclover.jp/assets/img/character/full/main/liebe.png',
        nameHtml: 'Liebe <small>リーベ</small>',
        cv: 'EN: Bryce Papenbrook · JP: Nobuhiko Okamoto',
        bio: 'Born with zero magic in the lowest tier of the Underworld and raised by Asta’s mother Licita. Sealed inside the five-leaf grimoire to save his life, he forged Anti-Magic and became Asta’s equal partner and sworn brother.',
        tag: 'Anti-Magic Origin',
        meta: [
          ['Attribute', 'Anti-Magic (Source)'],
          ['Contract Type', 'Equals · Brothers'],
          ['Adopted Mother', 'Licita'],
          ['Birthday', 'Oct 5 · 5-Leaf Seal']
        ],
        stats: [
          ['Anti-Magic', '6 / 5', 100, 'is-gold'],
          ['Magic', '0 / 5', 2, 'is-zero'],
          ['Swords', '5 / 5', 100, ''],
          ['Resolve', '6 / 5', 100, 'is-gold'],
          ['Nullify', '5 / 5', 100, ''],
          ['Equal Bond', '100%', 100, 'is-gold']
        ],
        voId: 'liebe-fifth',
        voBtn: 'Trigger Liebe Quote'
      }
    };

    const BC_FORMS = {
      base: {
        badge: 'STAGE 01 · ORIGIN (2015)',
        img: 'https://bclover.jp/assets/img/top/comics/comic1.jpg',
        fallback: 'https://bclover.jp/assets/img/character/full/main/asta.png',
        src: 'OFFICIAL SHUEISHA · VOL. 1 COVER BY YŪKI TABATA',
        sub: 'STAGE 01 · CHAPTER 1 / EPISODE 1',
        title: 'Base & Five-Leaf Grimoire',
        desc: 'Magicless orphan from Hage Village forged through nonstop physical conditioning and Ki sensing taught by Captain Yami. Summons Anti-Magic swords directly from Licht’s corrupted five-leaf grimoire.',
        specs: [['Debut', 'Ch. 1 / Ep. 1'], ['Horns / Wings', 'None'], ['Mana', '0 (Untraceable)'], ['Core Skill', 'Ki Reading & Deflect']],
        feats: [
          'Immune to mana-draining attacks and invisible to conventional magic detection.',
          'First magicless recruit chosen for the Black Bulls Magic Knight squad.',
          'Awakens the Demon-Slayer, Demon-Dweller, and Demon-Destroyer swords.'
        ],
        fx: 'grimoire'
      },
      black: {
        badge: 'STAGE 02 · WITCH’S FOREST',
        img: 'https://static.wikia.nocookie.net/blackclover/images/0/0c/Black_Asta.png/revision/latest?cb=20190304215704',
        fallback: 'https://bclover.jp/assets/img/top/visual/visual1.jpg',
        src: 'OFFICIAL ANIME · BLACK ASTA INITIAL FORM',
        sub: 'STAGE 02 · CHAPTER 97 / EPISODE 63',
        title: 'Black Asta (Half-Body Cloak)',
        desc: 'Draws overflowing Anti-Magic across his right half, sprouting a single obsidian horn and wing while locking onto strong mana signatures for explosive high-speed flight.',
        specs: [['Debut', 'Ch. 97 / Ep. 63'], ['Horns / Wings', '1 Horn (Later 4)'], ['Limit', '2–3 Uses / Day'], ['Signature', 'Black Meteorite']],
        feats: [
          'Magnetizes straight toward dense magic to shatter high-tier spells.',
          'Post-Unite mastery upgrades it into dual wings without holding a sword.',
          'Expands Demon-Slayer into the giant Black Divider blade.'
        ],
        fx: 'meteorite'
      },
      union: {
        badge: 'STAGE 03 · 2ND SEASON ANIME (OCT 2026)',
        img: 'https://static.wikia.nocookie.net/blackclover/images/c/c8/Asta_united_with_Liebe.png/revision/latest/scale-to-width-down/1200?cb=20261017171453',
        fallback: 'https://m.imageimg.net/upload/artist_img/BCLVR-OFCL-0002/914c26a4a58a1628443d037b53a47aa35f480c44_6ad1e310b9a9c.jpg',
        src: 'OFFICIAL 2ND SEASON ANIME · EP. 173 (S2 EP. 3)',
        sub: 'STAGE 03 · CHAPTER 282 / S2 EP. 3',
        title: 'Devil Union (Unite)',
        desc: 'Forged from Asta and Liebe’s equal contract under Vice-Captain Nacht. Full matte-black Anti-Magic armor with four horns, star-slit eyes, and dual wings capable of erasing supreme devil magic.',
        specs: [['Debut', 'Ch. 282 / S2 Ep. 3'], ['Horns / Wings', '4 Horns · 2 Wings'], ['Duration', '5 Min (30m CD)'], ['Signature', 'Infinite Slash: Equinox']],
        feats: [
          'Destroys the ancient Clover Kingdom Demon in seconds (S2 Ep. 3).',
          'Overwhelms fused Supreme Devils Lilith & Naamah with passive erasure.',
          'Slices Qliphoth in S2 Ep. 10 while leaving Yami & William untouched.'
        ],
        fx: 'unite'
      },
      'true-union': {
        badge: 'STAGE 04 · 5-HORNED TRUE UNITE',
        img: 'https://static.wikia.nocookie.net/blackclover/images/6/62/Chapter_327.png/revision/latest?cb=20220324030409',
        fallback: 'https://bclover.jp/assets/img/top/comics/comic33.jpg',
        src: 'OFFICIAL MANGA · CHAPTER 327 &ldquo;ANTI MAGIC&rdquo; (VOL. 33)',
        sub: 'STAGE 04 · CHAPTERS 326–328 (VOL. 33)',
        title: 'True Devil Union (5-Horned)',
        desc: 'Awakened against half-manifested Lucifero when Asta & Liebe recall Licita’s final wish and synchronize completely. A fifth horn crowns his forehead, turning his whole body into instant magic nullification.',
        specs: [['Debut', 'Ch. 326–328'], ['Horns', '5 Horns (Crown)'], ['Debut Window', '5 Seconds Peak'], ['Passive', 'Contact Erasure']],
        feats: [
          'Negates strikes from the King of Devils, Lucifero, on direct skin contact.',
          'Asta and Liebe fight as one single unified mind with zero lag.',
          'Cuts cleanly through Lucifero’s gravity defenses and severs his horn.'
        ],
        fx: 'true-union'
      },
      zetten: {
        badge: 'STAGE 05 · LAND OF THE SUN',
        img: 'https://static.wikia.nocookie.net/blackclover/images/e/ed/Zetten.png/revision/latest?cb=20221003173758',
        fallback: 'https://bclover.jp/assets/img/top/comics/comic35.jpg',
        src: 'OFFICIAL MANGA · HINO COUNTRY / VOL. 34–35',
        sub: 'STAGE 05 · CHAPTERS 334–348',
        title: 'Partial Union + Anti-Magic Zetten',
        desc: 'Refines 10-minute Partial Devil Union (focusing Anti-Magic into one arm) and trains in Hino Country to master Zetten — an explosive Ki release multiplying output nearly 100-fold.',
        specs: [['Debut', 'Ch. 334 / 339'], ['Duration', '10 Min (Partial)'], ['Multiplier', '~100× Ki Burst'], ['Skill', 'Sky-Severing Zetten']],
        feats: [
          'Doubles Union active time from 5 to 10 minutes with denser Anti-Magic.',
          'Splits the sky overhead and breaks Paladin spatial magic cleanly.',
          'Slays the five-headed dragon in Hino Country with Demon-Slasher Zetten.'
        ],
        fx: 'zetten'
      },
      'complete-fusion': {
        badge: 'STAGE 06 · JUDGMENT DAY CLIMAX',
        img: 'https://static.wikia.nocookie.net/blackclover/images/a/ae/Chapter_388.png/revision/latest?cb=20260107153323',
        fallback: 'https://bclover.jp/assets/img/top/comics/comic37.jpg',
        src: 'OFFICIAL MANGA · CHAPTER 388 &ldquo;THE HOUR OF JUDGMENT&rdquo;',
        sub: 'STAGE 06 · CHAPTERS 386–389',
        title: 'Complete Fusion / Full Resonance',
        desc: 'During the final battle against Wizard Emperor Lucius Zogratis, Asta channels Demon-Dweller to share Anti-Magic with the entire Black Bulls & Yuno, achieving effortless Complete Fusion with Liebe.',
        specs: [['Debut', 'Ch. 366 / 386–389'], ['Support', 'Squad-Wide Share'], ['Partner', 'Co-op w/ Yuno'], ['Opponent', 'Lucius Zogratis']],
        feats: [
          'Empowers the Black Bulls & Yuno with Anti-Magic cloaks against Paladins.',
          'Delivers the decisive blow with Yuno to bring down Lucius.',
          'Cycles seamlessly across all four swords mid-combo.'
        ],
        fx: 'equinox'
      },
      'wizard-king': {
        badge: 'LATEST CANON · MAY–AUG 2026',
        img: 'https://static.wikia.nocookie.net/blackclover/images/7/77/Chapter_392.png/revision/latest?cb=20260520003449',
        fallback: 'https://bclover.jp/assets/img/top/comics/comic38.jpg',
        src: 'OFFICIAL MANGA · CHAPTER 392 &ldquo;BEYOND NOT GIVING UP&rdquo; / VOL. 38',
        sub: 'STAGE 07 · TWO-YEAR TIMESKIP FINALE',
        title: '29th Wizard King (Post-Timeskip)',
        desc: 'Two years after defeating Wizard Emperor Lucius Zogratis in Complete Fusion and overcoming Yuno in their promised duel, Asta ascends as the 29th Wizard King — the youngest and first magicless peasant to wear the mantle, wielding perfected Anti-Magic mastery alongside his sworn brother Liebe.',
        specs: [['Debut', 'Ch. 392–393 (Vol. 38)'], ['Contract', 'Full Equal Resonance'], ['Mastery', 'Unite & Zetten'], ['Arsenal', 'All 4 Anti-Magic Swords']],
        feats: [
          'Crowned 29th Wizard King in “Beyond Not Giving Up” & Vol. 38 epilogue Chapter 393.',
          'Combines 5-Horn True Devil Union, squad-wide Anti-Magic Sharing, and sky-splitting Zetten.',
          'Intercepts an incoming flying fortress above the Royal Capital on debut as Wizard King.'
        ],
        fx: 'wizard-king'
      }
    };
    const FORM_ORDER = ['base', 'black', 'union', 'true-union', 'zetten', 'complete-fusion', 'wizard-king'];

    // Real verified direct audio URLs (ZERO AI speech!)
    let customAudioUrl = null;
    const customAudioUrls = { unite: null, 'true-union': null, equinox: null, zetten: null, 'wizard-king': null, liebe: null };
    let pendingUploadSlot = 'liebe';
    const localRepoAudio = { unite: false, 'true-union': false, equinox: false, zetten: false, 'wizard-king': false, liebe: false };
    const ASTA_VO_LANG_KEY = 'loxdpsy_asta_vo_v1';
    const BC_IDB_NAME = 'loxdpsy_bc_audio_v1';
    const BC_IDB_STORE = 'clips';

    function openBcAudioDb() {
      return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') { resolve(null); return; }
        try {
          const req = indexedDB.open(BC_IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(BC_IDB_STORE)) db.createObjectStore(BC_IDB_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
    }
    async function saveBcAudioSlot(slot, file) {
      const db = await openBcAudioDb();
      if (!db) return;
      try {
        const tx = db.transaction(BC_IDB_STORE, 'readwrite');
        tx.objectStore(BC_IDB_STORE).put({ blob: file, name: file.name || (slot + '.mp3') }, slot);
      } catch {}
    }
    async function clearBcAudioSlots() {
      ['unite', 'liebe'].forEach((slot) => {
        if (customAudioUrls[slot]) {
          try { URL.revokeObjectURL(customAudioUrls[slot]); } catch {}
          customAudioUrls[slot] = null;
        }
      });
      customAudioUrl = null;
      const db = await openBcAudioDb();
      if (!db) return;
      try {
        const tx = db.transaction(BC_IDB_STORE, 'readwrite');
        tx.objectStore(BC_IDB_STORE).clear();
      } catch {}
    }
    async function restoreBcAudioSlots() {
      if (typeof URL === 'undefined' || !URL.createObjectURL) return;
      const db = await openBcAudioDb();
      if (!db) return;
      ['unite', 'liebe'].forEach((slot) => {
        try {
          const tx = db.transaction(BC_IDB_STORE, 'readonly');
          const req = tx.objectStore(BC_IDB_STORE).get(slot);
          req.onsuccess = () => {
            const rec = req.result;
            if (rec && rec.blob) {
              const u = URL.createObjectURL(rec.blob);
              customAudioUrls[slot] = u;
              if (slot === 'liebe') customAudioUrl = u;
              const note = byId('bc-liebe-file-note');
              if (note) note.textContent = 'Restored local clip (' + slot + '): ' + (rec.name || 'saved audio') + ' · browser-only IndexedDB';
            }
          };
        } catch {}
      });
    }
    restoreBcAudioSlots();

    // Verified CC0 Public Domain Freesound HQ previews (layered w/ WebAudio — zero AI)
    // 100% Pure Metallic Sword & Sub-Impact CC0 SFX (Freesound) — ZERO Skirk glass crack/shatter!
    const BC_CC0_SFX = {
      swordSlash: 'https://cdn.freesound.org/previews/568/568169_12735833-hq.mp3',
      swordDraw:  'https://cdn.freesound.org/previews/581/581594_5487341-hq.mp3',
      bladePull:  'https://cdn.freesound.org/previews/770/770035_13973196-hq.mp3',
      swordClash: 'https://cdn.freesound.org/previews/326/326861_4077311-hq.mp3',
      subDrop:    'https://cdn.freesound.org/previews/475/475005_2617886-hq.mp3'
    };

    // Official Verified Black Clover Online Weapon Renders & Anime/Manga Splashes (Zero AI)
    const BC_SWORD_ART = {
      slayer:        'https://static.wikia.nocookie.net/blackclover/images/a/a3/Demon-Slayer_Sword.png/revision/latest?cb=20171114151754',
      slayerSurf:    'https://static.wikia.nocookie.net/blackclover/images/c/c6/Asta_surfs_on_Demon-Slayer_Sword.png/revision/latest?cb=20210112155544',
      dweller:       'https://static.wikia.nocookie.net/blackclover/images/a/a7/Demon-Dweller_Sword.png/revision/latest?cb=20190312184206',
      dwellerUnite:  'https://static.wikia.nocookie.net/blackclover/images/4/4e/Demon-Dweller_Sword_with_Unite.png/revision/latest?cb=20210704213339',
      destroyer:     'https://static.wikia.nocookie.net/blackclover/images/2/2f/Demon-Destroyer_Sword.png/revision/latest/scale-to-width-down/1200?cb=20261024202226',
      destroyerS2:   'https://static.wikia.nocookie.net/blackclover/images/9/9d/Demon-Destroyer_Sword_neutralizes_Lilith_and_Nahamah.png/revision/latest?cb=20261024171614',
      slasher:       'https://static.wikia.nocookie.net/blackclover/images/3/34/Demon-Slasher_Katana.png/revision/latest/scale-to-width-down/1200?cb=20210330141541',
      slasherUnite:  'https://static.wikia.nocookie.net/blackclover/images/4/44/Demon-Slasher_Katana_with_Unite.png/revision/latest?cb=20220824145446',
      meteorite:     'https://static.wikia.nocookie.net/blackclover/images/e/eb/Black_Meteorite.png/revision/latest/scale-to-width-down/1200?cb=20170502200324',
      divider:       'https://static.wikia.nocookie.net/blackclover/images/1/15/Black_Divider.png/revision/latest/scale-to-width-down/1200?cb=20200128171354',
      dividerLarge:  'https://static.wikia.nocookie.net/blackclover/images/1/15/Black_Divider.png/revision/latest/scale-to-width-down/1200?cb=20200128171354',
      uniteS2:       'https://static.wikia.nocookie.net/blackclover/images/c/c8/Asta_united_with_Liebe.png/revision/latest/scale-to-width-down/1200?cb=20261017171453',
      trueUnion:     'https://static.wikia.nocookie.net/blackclover/images/6/62/Chapter_327.png/revision/latest?cb=20220324030409',
      fusion388:     'https://static.wikia.nocookie.net/blackclover/images/a/ae/Chapter_388.png/revision/latest?cb=20260107153323',
      wk392:         'https://static.wikia.nocookie.net/blackclover/images/7/77/Chapter_392.png/revision/latest?cb=20260520003449',
      zetten:        'https://static.wikia.nocookie.net/blackclover/images/e/ed/Zetten.png/revision/latest?cb=20221003173758',
      equinox:       'https://static.wikia.nocookie.net/blackclover/images/3/34/Infinite_Slash_Equinox.png/revision/latest/scale-to-width-down/1200?cb=20220420195129',
      blackAsta:     'https://static.wikia.nocookie.net/blackclover/images/0/0c/Black_Asta.png/revision/latest?cb=20190304215704',
      vol1:          'https://bclover.jp/assets/img/top/comics/comic1.jpg',
      visual2:       'https://bclover.jp/assets/img/top/visual/visual2.jpg'
    };

    const BC_SPOKEN_MADADA = 'https://www.myinstants.com/media/sounds/asta-madada.mp3';

    // Pure Spoken Asta & Liebe Voice Lines ONLY — ZERO songs, ZERO theme music, ZERO AI TTS!
    const BC_ASTA_BASE = 'assets/audio/asta/';
    const aw = (name) => BC_ASTA_BASE + name;

    // Curated Real Studio Gakuto Kajiwara Asta .wav Voice Pools (323 local files in assets/audio/asta/)
    // Pure relative URLs — 100% repo-rename-safe, zero AI/TTS, zero songs!
    const BC_ASTA_POOLS = {
      // Stage 01 · Base & Five-Leaf Grimoire / Demon-Slayer Sword (verified JP Whisper transcripts)
      'asta-cut3': [
        aw('bt_Voice_235-064-Asta_bt_18_07.wav'), // 1.10s 「断魔の剣!!」(Demon-Slayer Sword!)
        aw('bt_Voice_235-091-Asta_bt_31_01.wav'), // 1.88s 「俺の剣で突き進む!」(Push forward with my blade!)
        aw('0002.wav'),                           // 2.82s 「諦めないのが俺の唯一の武器だ!」(Never giving up is my only weapon!)
        aw('bt_Voice_235-074-Asta_bt_21_02.wav')  // 3.55s 「黒の暴牛、アスタ! よろしくお願いします!」(Black Bulls, Asta!)
      ],
      // Stage 02 · Black Asta / Black Meteorite (exact literal JP calls!)
      'asta-meteorite': [
        aw('0112.wav'),                           // 3.29s 「ブラック・メテオライト!!」(Black Meteorite!)
        aw('bt_Voice_235-039-Asta_bt_10_05.wav'), // 1.55s 「ブラック! メテオライト!!」(Black Meteorite!)
        aw('bt_Voice_235-081-Asta_bt_24_01.wav'), // 7.19s 「高め合った俺の方が強い! ブラックメテオライト!!」
        aw('0102.wav'),                           // 1.49s 「ブラックハリケーン!」(Black Hurricane!)
        aw('0106.wav')                            // 1.49s 「ブラックハリケーン!」(Black Hurricane!)
      ],
      // Stage 03 · Devil Union — Surpass Your Limits!
      'asta-unite': [
        aw('bt_Voice_235-089-Asta_bt_28_01.wav'), // 2.80s 「今ここで限界を超える!」(Surpass my limits right here!)
        aw('0044.wav'),                           // 3.39s 「今ここで、限界を超える!」(Surpass my limits right here!)
        aw('0111.wav'),                           // 3.37s 「俺はここで、限界を超える!」(I surpass my limits here!)
        aw('bt_Voice_235-067-Asta_bt_18_10.wav')  // 1.98s 「これが俺たちの力だ!」(This is our power!)
      ],
      // Stage 04 · True Devil Union — 5-Horn Full Sync
      'asta-true-union': [
        aw('bt_Voice_235-060-Asta_bt_18_03.wav'), // 2.99s 「俺たちの力を見せてやろうぜ!」(Let's show them our power!)
        aw('0013.wav'),                           // 5.97s 「何人来ようが、何が起きようが、全部跳ね除けてやる!」(Deflect everything!)
        aw('0200.wav'),                           // 9.15s 「俺には負けられない奴がいるんだ! 俺たちの誓いに、お前は邪魔だ!」
        aw('bt_Voice_235-010-Asta_bt_03_02.wav')  // 1.68s 「俺は本気出すぞ!」(I'm going all out!)
      ],
      // Signature Resolve — "Never giving up is my magic!" / "Not yet!"
      'asta-madada': [
        aw('0135.wav'),                           // 2.58s 「諦めないのが俺の魔法だー!」(Never giving up is my magic!)
        aw('bt_Voice_235-037-Asta_bt_10_03.wav'), // 1.91s 「諦めないのが俺の魔法だ!」(Never giving up is my magic!)
        aw('bt_Voice_235-073-Asta_bt_21_01.wav'), // 5.12s 「いつだってどこだって諦めねぇ! 諦めないのが俺の魔法だ!」
        aw('0071.wav'),                           // 1.37s 「まだだー!」(Not yet!)
        aw('bt_Voice_235-108-Asta_bt_34_06.wav'), // 0.96s 「まだだ!」(Not yet!)
        aw('0022.wav')                            // 2.97s 「くそー! まだまだ!」(Not done yet!)
      ],
      // Black Divider — Heavy Anti-Magic Sword Slash
      'asta-cut1': [
        aw('bt_Voice_235-066-Asta_bt_18_09.wav'), // 1.75s 「その魔法を絶つ!」(I'll sever that magic!)
        aw('bt_Voice_235-034-Asta_bt_09_11.wav'), // 1.49s 「ブルスラスト! この野郎!」(Bull Thrust!)
        aw('bt_Voice_235-023-Asta_bt_09_01.wav'), // 0.97s 「貫く!」(Pierce through!)
        aw('0087.wav')                            // 1.62s 「これで終わりだ!」(This ends it!)
      ],
      // Stage 05 · Partial + Zetten — Ki Reading & Instant Strike
      'asta-cut2': [
        aw('bt_Voice_235-019-Asta_bt_07_02.wav'), // 1.10s 「気を読んで!」(Read their Ki!)
        aw('0107.wav'),                           // 0.83s 「とどめだ!」(Finishing blow!)
        aw('0086.wav'),                           // 1.60s 「とどめだー!」(Finishing strike!)
        aw('bt_Voice_235-028-Asta_bt_09_06.wav')  // 1.16s 「せぇい!」(Razor iaido kiai!)
      ],
      // Stage 06 · Infinite Slash: Equinox — Climax Finisher
      'asta-cut4': [
        aw('bt_Voice_235-013-Asta_bt_05_02.wav'), // 1.97s 「お前を超えるのは俺だ!」(I'm the one who'll surpass you!)
        aw('0137.wav'),                           // 2.47s 「お前の負けだー!」(You lose!)
        aw('0108.wav'),                           // 1.49s 「ブラックハリケーン!」(Black Hurricane!)
        aw('0199.wav')                            // 6.83s 「石ころは石ころでも俺は! ダイヤモンドを砕く石ころだ!」
      ],
      // Demon-Dweller & Demon-Destroyer — Deflect & Counter
      'asta-cut5': [
        aw('bt_Voice_235-065-Asta_bt_18_08.wav'), // 1.23s 「宿魔の剣!!」(Demon-Dweller Sword!)
        aw('0018.wav'),                           // 3.78s 「何度でも来やがれ! 何度でも跳ね返してやる!」(Deflect every spell!)
        aw('bt_Voice_235-018-Asta_bt_07_01.wav'), // 1.21s 「させるか!」(As if I'll let you!)
        aw('0052.wav')                            // 1.45s 「そうはさせるか!」(I won't let that happen!)
      ],
      // Stage 07 · 29th Wizard King — Literal Wizard King Oath!
      'asta-wizard-king': [
        aw('0196.wav'),                           // 4.16s 「みんなを守るために俺は魔法帝になる!」(To protect everyone, I'll become Wizard King!)
        aw('bt_Voice_235-016-Asta_bt_06_03.wav'), // 2.86s 「俺は魔法帝になる!」(I will become the Wizard King!)
        aw('0017.wav'),                           // 3.58s 「魔法帝になるまで死んでたまるか!」(Never die before becoming Wizard King!)
        aw('0011.wav'),                           // 5.06s 「魔法帝に必要なのは、実績! 積ませてもらうぜ!」
        aw('0193.wav')                            // 9.98s 「魔力がなくても俺は魔法帝になる! 諦めないのが俺の魔法だ!」
      ]
    };
    const BC_ASTA_SHORT_KIAI = [
      aw('bt_Voice_235-002-Asta_bt_01_02.wav'),
      aw('bt_Voice_235-003-Asta_bt_01_03.wav'),
      aw('bt_Voice_235-005-Asta_bt_02_02.wav'),
      aw('bt_Voice_235-006-Asta_bt_02_03.wav'),
      aw('bt_Voice_235-011-Asta_bt_04_01.wav'),
      aw('bt_Voice_235-031-Asta_bt_09_09.wav'),
      aw('bt_Voice_235-099-Asta_bt_33_03.wav'),
      aw('bt_Voice_235-107-Asta_bt_34_05.wav')
    ];
    const bcPoolIdx = {};
    function getPinnedAstaClip(slotId) {
      try {
        const pins = JSON.parse(localStorage.getItem('loxdpsy_asta_pins_v1') || '{}');
        if (pins && typeof pins[slotId] === 'string' && /^assets\/audio\/asta\/[A-Za-z0-9_.-]+\.wav$/.test(pins[slotId])) {
          return pins[slotId];
        }
      } catch {}
      return null;
    }
    function pickFromAstaPool(slotId) {
      const pinned = getPinnedAstaClip(slotId);
      if (pinned) return [pinned];
      const pool = BC_ASTA_POOLS[slotId];
      if (!pool || !pool.length) return [];
      const cur = (bcPoolIdx[slotId] || 0) % pool.length;
      bcPoolIdx[slotId] = cur + 1;
      return [...pool.slice(cur), ...pool.slice(0, cur)];
    }
    window.__bcAstaLibrary = {
      base: BC_ASTA_BASE,
      pools: BC_ASTA_POOLS,
      kiai: BC_ASTA_SHORT_KIAI,
      bt: [["001-Asta_bt_01_01",0.3],["002-Asta_bt_01_02",0.6],["003-Asta_bt_01_03",1],["004-Asta_bt_02_01",0.3],["005-Asta_bt_02_02",0.4],["006-Asta_bt_02_03",0.8],["007-Asta_bt_02_04",2.3],["008-Asta_bt_02_05",2.6],["009-Asta_bt_03_01",1.3],["010-Asta_bt_03_02",1.7],["011-Asta_bt_04_01",1],["012-Asta_bt_05_01",1.7],["013-Asta_bt_05_02",2],["014-Asta_bt_06_01",1.3],["015-Asta_bt_06_02",2.8],["016-Asta_bt_06_03",2.9],["017-Asta_bt_06_04",1.6],["018-Asta_bt_07_01",1.2],["019-Asta_bt_07_02",1.1],["020-Asta_bt_07_03",0.6],["021-Asta_bt_07_04",1.9],["022-Asta_bt_07_05",2],["023-Asta_bt_09_01",1],["024-Asta_bt_09_02",1.8],["025-Asta_bt_09_03",0.8],["026-Asta_bt_09_04",0.4],["027-Asta_bt_09_05",0.9],["028-Asta_bt_09_06",1.2],["029-Asta_bt_09_07",0.9],["030-Asta_bt_09_08",1.3],["031-Asta_bt_09_09",0.8],["032-Asta_bt_09_10",1.6],["033-Asta_bt_09_10_b",1],["034-Asta_bt_09_11",1.5],["035-Asta_bt_10_01",1.4],["036-Asta_bt_10_02",1.4],["037-Asta_bt_10_03",1.9],["038-Asta_bt_10_04",1],["039-Asta_bt_10_05",1.6],["040-Asta_bt_11_01",1.3],["041-Asta_bt_11_02",1.3],["042-Asta_bt_11_03",1.2],["043-Asta_bt_11_04",1.4],["044-Asta_bt_11_05",1.3],["045-Asta_bt_11_06",1.1],["046-Asta_bt_11_07",1.1],["047-Asta_bt_11_08",1.7],["048-Asta_bt_13_01",2.3],["049-Asta_bt_13_02",3.6],["050-Asta_bt_13_03",4.3],["051-Asta_bt_13_04",2.2],["052-Asta_bt_13_05",3.4],["053-Asta_bt_14_01",7.3],["054-Asta_bt_14_02",6.4],["055-Asta_bt_14_03",6],["056-Asta_bt_14_04",6.9],["057-Asta_bt_14_05",8.1],["058-Asta_bt_18_01",1.4],["059-Asta_bt_18_02",1.1],["060-Asta_bt_18_03",3],["061-Asta_bt_18_04",1.9],["062-Asta_bt_18_05",2.2],["063-Asta_bt_18_06",1.6],["064-Asta_bt_18_07",1.1],["065-Asta_bt_18_08",1.2],["066-Asta_bt_18_09",1.8],["067-Asta_bt_18_10",2],["068-Asta_bt_20_01",6.4],["069-Asta_bt_20_02",4.7],["070-Asta_bt_20_03",8.5],["071-Asta_bt_20_04",4.9],["072-Asta_bt_20_05",7],["073-Asta_bt_21_01",5.1],["074-Asta_bt_21_02",3.6],["075-Asta_bt_22_01",1.7],["076-Asta_bt_23_01",5.6],["077-Asta_bt_23_02",5],["078-Asta_bt_23_03",1.6],["079-Asta_bt_23_04",1.7],["080-Asta_bt_23_06",1.4],["081-Asta_bt_24_01",7.2],["082-Asta_bt_25_01",1.9],["083-Asta_bt_25_02",0.9],["084-Asta_bt_25_03",0.8],["085-Asta_bt_26_01",1.7],["086-Asta_bt_26_02",1.6],["087-Asta_bt_27_01",1.5],["088-Asta_bt_27_02",1.8],["089-Asta_bt_28_01",2.8],["090-Asta_bt_29_01",0.8],["091-Asta_bt_31_01",1.9],["092-Asta_bt_31_02",2.3],["093-Asta_bt_32_01",3.4],["094-Asta_bt_32_02",2.9],["095-Asta_bt_32_03",3.6],["096-Asta_bt_32_04",2.4],["097-Asta_bt_33_01",0.6],["098-Asta_bt_33_02",1],["099-Asta_bt_33_03",0.9],["100-Asta_bt_33_04",1.7],["101-Asta_bt_33_05",2],["102-Asta_bt_33_06",1.7],["103-Asta_bt_34_01",1.9],["104-Asta_bt_34_02",1.5],["105-Asta_bt_34_03",1.6],["106-Asta_bt_34_04",2.7],["107-Asta_bt_34_05",0.9],["108-Asta_bt_34_06",1],["109-Asta_bt_34_07",1.5],["110-Asta_bt_34_08",2.4],["111-Asta_bt_34_09",2.9],["112-Asta_bt_34_10",3.1]],
      numDurs: [4.9,3.1,2.8,1.9,3.5,5.2,5.9,3.3,2.2,2.7,3.6,5.1,3,6,3.4,3.5,3.1,3.6,3.8,1.6,2.2,1.8,3,1.3,3.4,3.5,3.7,2.1,0.7,1.2,2.1,1.2,1.1,1,0.6,1.8,1.1,0.9,0.5,0.6,1.4,0.9,1.9,0.6,3.4,0.2,0.5,0.5,0.3,1,0.9,0.6,1.5,0.3,0.5,0.5,0.5,0.4,0.2,0.5,0.8,0.5,0.6,1,0.8,1.3,1.1,0.7,0.8,0.7,0.8,1.4,1.3,0.9,1.3,0.5,0.9,0.7,0.9,0.4,0.3,1.3,1.6,1.3,1.4,1.6,1.6,1.6,1.3,1.5,1,1.9,0.9,1,2,1,1.2,1.6,1.3,1.9,0.8,1.5,1.5,0.9,1.5,2.1,1.5,0.8,1.5,2.6,2.4,3.4,3.3,2.9,2.9,2.6,1.1,0.2,0.4,0.4,0.4,0.6,0.5,0.8,0.5,1,0.9,0.9,1,1.2,1.4,0.6,1.6,1.3,1.1,2.6,1.7,2.5,1.3,1.6,1.5,1.7,2.5,1.8,0.4,0.3,0.3,0.4,0.4,0.4,0.6,0.5,0.7,0.6,0.7,0.7,0.4,1.2,0.5,0.7,0.9,1.5,0.8,1.5,1,1.7,1.7,1.5,0.5,0.5,0.8,0.7,0.4,0.5,0.8,0.5,1.2,1.6,1.7,2,3.5,2.4,0.6,1,0.4,1.1,1.1,1.7,0.7,0.5,0.8,4.8,3.3,10,3.9,8.7,4.2,5.1,5.5,6.8,9.2,6.6,3.6,5.6,1.1,1.1,1.2,1,1.1,1.3,0]
    };

    const BC_VOICES = {
      'asta-unite': {
        speaker: 'ASTA × LIEBE · DEVIL UNION (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Right here, right now — I’ll surpass my limits!!”',
        sub: '今ここで限界を超える!! · これが俺たちの力だ!!',
        urls: [...BC_ASTA_POOLS['asta-unite']],
        poolId: 'asta-unite',
        localKey: 'unite',
        localPath: 'assets/audio/asta-unite.mp3',
        fx: 'unite'
      },
      'asta-true-union': {
        speaker: 'ASTA × LIEBE · 5-HORN TRUE UNION (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Let’s show them our power — I’ll deflect everything!!”',
        sub: '俺たちの力を見せてやろうぜ!! · 全部跳ね除けてやる!!',
        urls: [...BC_ASTA_POOLS['asta-true-union']],
        poolId: 'asta-true-union',
        localKey: 'true-union',
        localPath: 'assets/audio/asta-true-union.mp3',
        fx: 'true-union'
      },
      'asta-meteorite': {
        speaker: 'ASTA · BLACK ASTA (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Black Meteorite!!”',
        sub: 'ブラック・メテオライト!! · ブラックハリケーン!!',
        urls: [...BC_ASTA_POOLS['asta-meteorite']],
        poolId: 'asta-meteorite',
        fx: 'meteorite'
      },
      'asta-madada': {
        speaker: 'ASTA · BLACK BULLS (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Not yet! Never giving up is my magic!!”',
        sub: '諦めないのが俺の魔法だー!! · まだだー!!',
        urls: [...BC_ASTA_POOLS['asta-madada'], BC_SPOKEN_MADADA],
        poolId: 'asta-madada',
        fx: 'divider'
      },
      'asta-cut1': {
        speaker: 'ASTA · BLACK DIVIDER (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“I’ll sever that magic!!”',
        sub: 'その魔法を絶つ!! · ブルスラスト!! · 貫く!!',
        urls: [...BC_ASTA_POOLS['asta-cut1']],
        poolId: 'asta-cut1',
        fx: 'divider'
      },
      'asta-cut2': {
        speaker: 'ASTA · ZETTEN / KI READING (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Reading their Ki — finishing strike!!”',
        sub: '気を読んで!! · とどめだー!!',
        urls: [...BC_ASTA_POOLS['asta-cut2']],
        poolId: 'asta-cut2',
        localKey: 'zetten',
        localPath: 'assets/audio/asta-zetten.mp3',
        fx: 'zetten'
      },
      'asta-cut3': {
        speaker: 'ASTA · BASE & DEMON-SLAYER SWORD (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Demon-Slayer Sword — I’ll push forward with my blade!!”',
        sub: '断魔の剣!! · 黒の暴牛、アスタ! · 俺の剣で突き進む!',
        urls: [...BC_ASTA_POOLS['asta-cut3']],
        poolId: 'asta-cut3',
        fx: 'grimoire'
      },
      'asta-cut4': {
        speaker: 'ASTA · INFINITE SLASH: EQUINOX (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“I’m the one who’ll surpass you — it’s over!!”',
        sub: 'お前を超えるのは俺だ!! · お前の負けだー!!',
        urls: [...BC_ASTA_POOLS['asta-cut4']],
        poolId: 'asta-cut4',
        localKey: 'equinox',
        localPath: 'assets/audio/asta-equinox.mp3',
        fx: 'equinox'
      },
      'asta-cut5': {
        speaker: 'ASTA · DEMON-DWELLER SWORD (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“Demon-Dweller Sword — I’ll deflect it every time!!”',
        sub: '宿魔の剣!! · 何度でも跳ね返してやる!!',
        urls: [...BC_ASTA_POOLS['asta-cut5']],
        poolId: 'asta-cut5',
        fx: 'causality'
      },
      'asta-wizard-king': {
        speaker: 'ASTA · 29TH WIZARD KING (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/asta.png',
        line: '“To protect everyone — I will become the Wizard King!!”',
        sub: 'みんなを守るために俺は魔法帝になる!! · 俺は魔法帝になる!!',
        urls: [...BC_ASTA_POOLS['asta-wizard-king']],
        poolId: 'asta-wizard-king',
        localKey: 'wizard-king',
        localPath: 'assets/audio/asta-wizard-king.mp3',
        fx: 'wizard-king'
      },
      'liebe-fifth': {
        speaker: 'ASTA × LIEBE · FIVE-LEAF PACT (JP · CV: GAKUTO KAJIWARA)',
        ava: 'https://bclover.jp/assets/img/character/thum/main/liebe.png',
        line: '“This is our power!!” — Five-Leaf Grimoire Pact',
        sub: 'これが俺たちの力だ!! · 俺たちの力を見せてやろうぜ!!',
        isLiebe: true,
        urls: [
          aw('bt_Voice_235-067-Asta_bt_18_10.wav'),
          aw('bt_Voice_235-060-Asta_bt_18_03.wav'),
          aw('0002.wav')
        ],
        poolId: 'asta-unite',
        localKey: 'liebe',
        localPath: 'assets/audio/liebe-voice.mp3',
        fx: 'grimoire'
      }
    };

    const BC_SLASH_VOICE_MAP = {
      grimoire:      'asta-cut3',       // Stage 01: Base & Five-Leaf Grimoire (local studio .wav)
      meteorite:     'asta-meteorite',  // Stage 02: Black Asta / Black Meteorite (local studio .wav)
      divider:       'asta-cut1',       // Black Divider heavy slash
      dweller:       'asta-cut5',       // Literal 「宿魔の剣!!」(Demon-Dweller Sword!)
      causality:     'asta-cut5',       // Demon-Destroyer Causality Break
      unite:         'asta-unite',      // Stage 03: Devil Union (Unite!)
      'true-union':  'asta-true-union', // Stage 04: True Devil Union (5-Horn)
      zetten:        'asta-cut2',       // Stage 05: Partial + Zetten iaido
      equinox:       'asta-cut4',       // Stage 06: Infinite Slash: Equinox
      'wizard-king': 'asta-wizard-king' // Stage 07: 29th Wizard King
    };

    const LIEBE_WHISPERS = [
      { tag: 'LIEBE × ASTA · DEVIL UNION', line: '“Unite! Devil Union — let’s go, Asta.”', sub: '悪魔同化（ユナイト）――行くぞ、アスタ。' },
      { tag: 'FIVE-LEAF GRIMOIRE · ANTI-MAGIC', line: '“Within a fifth leaf resides a devil.”', sub: '五つ葉のクローバーには、悪魔が棲む――。' },
      { tag: 'ASTA · BLACK BULLS / 29TH WIZARD KING', line: '“My magic is never giving up!!”', sub: '諦めないのが、俺の魔法だ!!' },
      { tag: 'DEMON-SLASHER · ZETTEN', line: '“Surpass your limits. Slice fate open!”', sub: '今ここで、限界を超えろ――絶天。' }
    ];

    // Strict Single-Voice Retention Sets (max 1 active voice at any instant; zero overlap on spam!)
    const activeAstaAudios = new Set();
    const activeAstaSfxAudios = new Set();
    const activeAstaSfxTimers = new Set();
    const activeAstaGainNodes = new Set();
    let voicePlayGen = 0;
    let sfxPlayGen = 0;
    let loaderRunGen = 0;
    let activeVoBtn = null;
    let lastVoiceId = 'asta-madada';
    let toastHideTimer = null;
    let voSafetyTimer = null;
    let warmedOnce = false;
    let probedLocalOnce = false;
    let voLangPref = 'jp';
    try {
      const savedVo = localStorage.getItem(ASTA_VO_LANG_KEY);
      if (savedVo === 'en' || savedVo === 'jp') voLangPref = savedVo;
    } catch {}
    let currentVis = 'asta';
    let currentChara = 'asta';
    let currentForm = 'wizard-king';
    let sfxCtx = null;

    function getAudioCtx() {
      if (!isSfxOn()) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      try {
        if (!sfxCtx) sfxCtx = new Ctx();
        if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
        return sfxCtx;
      } catch { return null; }
    }

    function trackBcGain(ctx, initialVol, maxLifeSec) {
      const g = ctx.createGain();
      const now = ctx.currentTime || 0;
      g.gain.setValueAtTime(initialVol, now);
      g.connect(ctx.destination);
      activeAstaGainNodes.add(g);
      const t = setTimeout(() => {
        activeAstaSfxTimers.delete(t);
        activeAstaGainNodes.delete(g);
        try { g.disconnect(); } catch {}
      }, Math.max(150, Math.round((maxLifeSec || 1.2) * 1000)));
      activeAstaSfxTimers.add(t);
      return g;
    }

    function hardKillAudio(a) {
      if (!a) return;
      try { if (typeof a.__bcAbort === 'function') { a.__bcAbort(); a.__bcAbort = null; } } catch {}
      try { a.muted = true; } catch {}
      try { a.pause(); } catch {}
      try { a.currentTime = 0; } catch {}
      try { a.onended = null; a.onerror = null; a.oncanplay = null; } catch {}
      try {
        if (typeof a.removeAttribute === 'function') a.removeAttribute('src');
        else a.src = '';
        if (typeof a.load === 'function') a.load();
      } catch {}
    }

    function createBcAudio(url, vol, rate) {
      const a = new Audio();
      try { a.referrerPolicy = 'no-referrer'; } catch {}
      a.preload = 'auto';
      a.volume = Math.max(0, Math.min(1, vol == null ? 0.94 : vol));
      if (rate && rate !== 1) {
        try { a.playbackRate = rate; a.preservesPitch = false; } catch {}
      }
      a.src = url;
      return a;
    }

    function playCc0Layer(url, vol, rate, delayMs) {
      if (!isSfxOn() || typeof Audio === 'undefined' || !url) return;
      const mySfxGen = sfxPlayGen;
      const fire = () => {
        if (!isSfxOn() || mySfxGen !== sfxPlayGen) return;
        try {
          const a = createBcAudio(url, vol, rate);
          activeAstaSfxAudios.add(a);
          const done = () => { activeAstaSfxAudios.delete(a); };
          a.addEventListener('ended', done, { once: true });
          a.addEventListener('error', done, { once: true });
          const p = a.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (mySfxGen !== sfxPlayGen) { hardKillAudio(a); activeAstaSfxAudios.delete(a); }
            }).catch(done);
          }
        } catch {}
      };
      if (delayMs > 0) {
        const t = setTimeout(() => { activeAstaSfxTimers.delete(t); fire(); }, delayMs);
        activeAstaSfxTimers.add(t);
      } else { fire(); }
    }

    function stopAstaSfxLayers() {
      sfxPlayGen++;
      activeAstaSfxTimers.forEach((t) => clearTimeout(t));
      activeAstaSfxTimers.clear();
      activeAstaSfxAudios.forEach((a) => hardKillAudio(a));
      activeAstaSfxAudios.clear();
      activeAstaGainNodes.forEach((g) => {
        try {
          if (sfxCtx && g.gain) {
            const now = sfxCtx.currentTime || 0;
            if (typeof g.gain.cancelScheduledValues === 'function') g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(0.0001, now);
          }
          g.disconnect();
        } catch {}
      });
      activeAstaGainNodes.clear();
    }

    function warmAstaAudio() {
      if (warmedOnce || typeof Audio === 'undefined') return;
      warmedOnce = true;
      [
        BC_SPOKEN_MADADA,
        BC_CC0_SFX.swordSlash,
        BC_CC0_SFX.swordDraw,
        BC_CC0_SFX.bladePull,
        BC_CC0_SFX.swordClash,
        BC_CC0_SFX.subDrop
      ].forEach((u) => {
        try {
          const a = new Audio();
          try { a.referrerPolicy = 'no-referrer'; } catch {}
          a.preload = 'metadata';
          a.src = u;
        } catch {}
      });
      if (!probedLocalOnce && typeof fetch === 'function' && location && location.protocol && location.protocol.startsWith('http')) {
        probedLocalOnce = true;
        [
          ['unite', 'assets/audio/asta-unite.mp3'],
          ['true-union', 'assets/audio/asta-true-union.mp3'],
          ['equinox', 'assets/audio/asta-equinox.mp3'],
          ['zetten', 'assets/audio/asta-zetten.mp3'],
          ['wizard-king', 'assets/audio/asta-wizard-king.mp3'],
          ['liebe', 'assets/audio/liebe-voice.mp3']
        ].forEach(([slot, path]) => {
          fetch(path, { method: 'HEAD' }).then((r) => { if (r && r.ok) localRepoAudio[slot] = true; }).catch(() => {});
        });
      }
    }

    // BlackCloverSFX — Authentic Asta & Liebe Anti-Magic WebAudio + CC0 Engine (zero AI speech)
    function makeNoiseBuf(ctx, durSec, shapeFn) {
      const len = Math.max(64, Math.floor(ctx.sampleRate * durSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const u = i / len;
        data[i] = (Math.random() * 2 - 1) * (shapeFn ? shapeFn(u) : (1 - u));
      }
      return buf;
    }

    function synthSlash(ctx, dest, t, f0, f1, dur, vol, qVal) {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuf(ctx, dur, (u) => Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) * Math.pow(1 - u, 1.35));
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(qVal || 4.2, t);
      bp.frequency.setValueAtTime(f0, t);
      bp.frequency.exponentialRampToValueAtTime(Math.max(90, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(dest);
      src.start(t);

      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(f0 * 0.55, t);
      ring.frequency.exponentialRampToValueAtTime(Math.max(180, f1 * 0.9), t + dur * 0.85);
      rg.gain.setValueAtTime(0.001, t);
      rg.gain.linearRampToValueAtTime(vol * 0.28, t + 0.008);
      rg.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.85);
      ring.connect(rg); rg.connect(dest);
      ring.start(t); ring.stop(t + dur);
    }

    function synthCrackle(ctx, dest, t0, count, spanSec, vol) {
      for (let i = 0; i < count; i++) {
        const t = t0 + (i / Math.max(1, count)) * spanSec + Math.random() * 0.024;
        const d = 0.022 + Math.random() * 0.030;
        const s = ctx.createBufferSource();
        s.buffer = makeNoiseBuf(ctx, d, (u) => Math.pow(1 - u, 2.2));
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1900 + Math.random() * 3400, t);
        bp.Q.setValueAtTime(5.5, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * (0.55 + Math.random() * 0.6), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + d);
        s.connect(bp); bp.connect(g); g.connect(dest);
        s.start(t);
      }
    }

    function synthSub(ctx, dest, t, f0, f1, dur, vol, oscType) {
      const o = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = oscType || 'sawtooth';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(22, f1), t + dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(f0 * 3.1, t);
      lp.frequency.exponentialRampToValueAtTime(58, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(dest);
      o.start(t); o.stop(t + dur + 0.03);
    }

    const BlackCloverSFX = {
      unite() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.30, 0.95);
            // Pure percussive Anti-Magic surge + twin metallic blade lock (NO musical chord!)
            synthSub(ctx, m, now + 0.04, 136, 26, 0.64, 0.90, 'sawtooth');
            synthSub(ctx, m, now + 0.04, 78, 22, 0.52, 0.68, 'sine');
            synthSlash(ctx, m, now + 0.01, 3200, 310, 0.24, 0.62, 4.4);
            synthSlash(ctx, m, now + 0.13, 2700, 260, 0.22, 0.54, 4.8);
            synthCrackle(ctx, m, now + 0.05, 10, 0.44, 0.34);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.swordDraw, 0.30, 0.96, 0);
        playCc0Layer(BC_CC0_SFX.swordClash, 0.34, 0.84, 75);
        playCc0Layer(BC_CC0_SFX.subDrop, 0.38, 0.86, 40);
      },
      equinox() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.28, 0.90);
            for (let i = 0; i < 5; i++) synthSlash(ctx, m, now + i * 0.056, 4800 - i * 260, 560 + i * 40, 0.16, 0.48, 7.6);
            synthSub(ctx, m, now + 0.28, 114, 30, 0.40, 0.70, 'sine');
            synthCrackle(ctx, m, now + 0.08, 8, 0.38, 0.26);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.bladePull, 0.32, 1.18, 0);
        playCc0Layer(BC_CC0_SFX.swordSlash, 0.36, 1.22, 120);
        playCc0Layer(BC_CC0_SFX.swordClash, 0.24, 1.16, 260);
      },
      zetten() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.32, 1.05);
            // Quiet Hino Country ki-inhale -> explosive single katana draw
            const inh = ctx.createBufferSource();
            inh.buffer = makeNoiseBuf(ctx, 0.14, (u) => Math.pow(u, 2.2));
            const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
            bp.frequency.setValueAtTime(300, now); bp.frequency.exponentialRampToValueAtTime(2400, now + 0.13);
            const ig = ctx.createGain(); ig.gain.setValueAtTime(0.38, now);
            inh.connect(bp); bp.connect(ig); ig.connect(m); inh.start(now);
            const hit = now + 0.14;
            synthSub(ctx, m, hit, 190, 22, 0.62, 0.94, 'sawtooth');
            synthSlash(ctx, m, hit, 5400, 210, 0.32, 0.80, 3.6);
            synthCrackle(ctx, m, hit, 12, 0.44, 0.38);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.bladePull, 0.34, 1.04, 110);
        playCc0Layer(BC_CC0_SFX.subDrop, 0.44, 0.78, 130);
        playCc0Layer(BC_CC0_SFX.swordSlash, 0.34, 1.12, 145);
      },
      divider() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.30, 0.85);
            synthSub(ctx, m, now, 98, 24, 0.60, 0.88, 'sawtooth');
            synthSlash(ctx, m, now, 1650, 130, 0.36, 0.74, 2.4);
            synthSlash(ctx, m, now + 0.10, 2200, 190, 0.28, 0.54, 3.0);
            synthCrackle(ctx, m, now + 0.04, 8, 0.32, 0.26);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.swordSlash, 0.38, 0.68, 0);
        playCc0Layer(BC_CC0_SFX.subDrop, 0.32, 0.74, 45);
      },
      dweller() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.28, 0.85);
            synthSlash(ctx, m, now, 2800, 260, 0.26, 0.66, 3.4);
            synthSlash(ctx, m, now + 0.12, 3400, 320, 0.24, 0.58, 4.2);
            synthSub(ctx, m, now + 0.05, 116, 34, 0.44, 0.68, 'sine');
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.swordDraw, 0.28, 1.14, 0);
        playCc0Layer(BC_CC0_SFX.swordSlash, 0.34, 0.96, 85);
      },
      causality() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.30, 0.90);
            // Demon-Destroyer heavy downward plant + steel ring dampening magic
            synthSub(ctx, m, now, 142, 24, 0.66, 0.92, 'sawtooth');
            synthSlash(ctx, m, now, 2400, 180, 0.28, 0.60, 5.0);
            synthCrackle(ctx, m, now + 0.06, 12, 0.46, 0.34);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.swordClash, 0.38, 0.72, 0);
        playCc0Layer(BC_CC0_SFX.subDrop, 0.44, 0.80, 20);
      },
      meteorite() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.30, 0.85);
            synthSub(ctx, m, now, 160, 28, 0.55, 0.86, 'sawtooth');
            synthSlash(ctx, m, now, 2200, 180, 0.34, 0.72, 2.8);
            synthSlash(ctx, m, now + 0.11, 3800, 340, 0.24, 0.58, 4.0);
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.swordSlash, 0.36, 0.90, 0);
        playCc0Layer(BC_CC0_SFX.subDrop, 0.40, 0.88, 60);
      },
      swordDraw() {
        stopAstaSfxLayers();
        const ctx = getAudioCtx();
        if (ctx) {
          try {
            const now = ctx.currentTime;
            const m = trackBcGain(ctx, 0.22, 0.60);
            synthSlash(ctx, m, now, 3400, 1380, 0.24, 0.54, 8.2);
            synthSub(ctx, m, now, 112, 46, 0.18, 0.28, 'sine');
          } catch {}
        }
        playCc0Layer(BC_CC0_SFX.bladePull, 0.30, 1.0, 0);
      },
      grimoireTick() {
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
          const now = ctx.currentTime;
          const m = trackBcGain(ctx, 0.085, 0.14);
          const o = ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.setValueAtTime(480, now); o.frequency.exponentialRampToValueAtTime(160, now + 0.045);
          m.gain.setValueAtTime(0.085, now); m.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);
          o.connect(m); o.start(now); o.stop(now + 0.055);
        } catch {}
      },
      play(kind) { if (typeof this[kind] === 'function') this[kind](); else this.divider(); }
    };
    window.BlackCloverSFX = BlackCloverSFX;

    // Toast & Zero-Cutoff Voice Engine
    function fmtTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return '0:00';
      const s = Math.floor(sec);
      return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }

    function setToastProgress(cur, dur) {
      const bar = byId('asta-toast-prog');
      const tm = byId('asta-toast-time');
      if (bar) bar.style.width = ((Number.isFinite(dur) && dur > 0) ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0).toFixed(1) + '%';
      if (tm) tm.textContent = (Number.isFinite(dur) && dur > 0) ? (fmtTime(cur) + ' / ' + fmtTime(dur)) : '';
    }

    function showVoToast(clip, note, autoHideMs) {
      const toast = byId('asta-vo-toast');
      if (!toast) return;
      const ava = byId('asta-toast-ava'), spk = byId('asta-toast-speaker'), line = byId('asta-toast-line'), sub = byId('asta-toast-sub'), eq = byId('asta-toast-eq');
      if (ava) ava.src = clip.ava;
      if (spk) spk.textContent = clip.speaker;
      if (line) line.textContent = clip.line;
      if (sub) sub.textContent = clip.sub + (note ? ' · ' + note : '');
      if (eq && eq.classList) eq.classList.toggle('is-playing', isSfxOn() && !autoHideMs);
      const qBar = byId('asta-toast-quick');
      if (qBar) {
        const showQuick = Boolean(clip && (clip.localKey === 'unite' || clip.isLiebe));
        qBar.hidden = !showQuick;
        const loadBtn = byId('asta-toast-load-mp3');
        if (loadBtn) {
          loadBtn.setAttribute('data-slot', clip && clip.isLiebe ? 'liebe' : 'unite');
          const hasSaved = Boolean(clip && clip.isLiebe ? (customAudioUrls.liebe || customAudioUrl) : customAudioUrls.unite);
          loadBtn.textContent = hasSaved ? 'Replace Spoken .mp3' : (clip && clip.isLiebe ? 'Save Liebe .mp3' : 'Save “Unite!” .mp3');
        }
      }
      toast.hidden = false;
      clearTimeout(toastHideTimer);
      if (typeof autoHideMs === 'number' && autoHideMs > 0) {
        toastHideTimer = setTimeout(() => { toast.hidden = true; }, autoHideMs);
      }
    }

    function stopAstaAudio(hideToast, keepSfx) {
      voicePlayGen++;
      clearTimeout(voSafetyTimer);
      voSafetyTimer = null;
      activeAstaAudios.forEach((a) => hardKillAudio(a));
      activeAstaAudios.clear();
      if (keepSfx !== true) stopAstaSfxLayers();
      if (activeVoBtn && activeVoBtn.classList) { activeVoBtn.classList.remove('is-playing'); activeVoBtn = null; }
      const eq = byId('asta-toast-eq'); if (eq && eq.classList) eq.classList.remove('is-playing');
      const leq = byId('asta-loader-eq'); if (leq && leq.classList) leq.classList.remove('is-playing');
      if (hideToast) {
        clearTimeout(toastHideTimer);
        const toast = byId('asta-vo-toast'); if (toast) toast.hidden = true;
        setToastProgress(0, 0);
      }
    }
    window.__giStopAstaAudio = stopAstaAudio;

    function playVoiceChain(urls, idx, gen, clip, onOk, onAllFail) {
      if (gen !== voicePlayGen) return;
      if (!urls || idx >= urls.length || typeof Audio === 'undefined') {
        if (onAllFail) onAllFail();
        return;
      }
      // Guarantee mathematically that NO prior voice remains alive alongside this one
      if (activeAstaAudios.size > 0) {
        activeAstaAudios.forEach((prev) => hardKillAudio(prev));
        activeAstaAudios.clear();
      }

      const url = urls[idx];
      const a = createBcAudio(url, 0.95, 1);
      let settled = false;
      let started = false;
      let playingNow = false;
      let readyTimer = null;
      let stallTimer = null;

      a.__bcAbort = () => {
        settled = true;
        clearTimeout(readyTimer);
        clearTimeout(stallTimer);
      };
      activeAstaAudios.add(a);

      const scheduleSafety = () => {
        clearTimeout(voSafetyTimer);
        if (gen !== voicePlayGen || settled) return;
        const waitMs = (Number.isFinite(a.duration) && a.duration > 0)
          ? Math.max(3800, Math.ceil((a.duration - (a.currentTime || 0) + 2.5) * 1000))
          : 18000;
        voSafetyTimer = setTimeout(() => {
          if (gen !== voicePlayGen || settled) return;
          if (a.ended || a.paused) finishClean();
        }, waitMs);
      };

      const finishClean = () => {
        if (settled) return;
        settled = true;
        clearTimeout(readyTimer);
        clearTimeout(stallTimer);
        clearTimeout(voSafetyTimer);
        activeAstaAudios.delete(a);
        if (gen !== voicePlayGen) return;
        if (activeVoBtn && activeVoBtn.classList) { activeVoBtn.classList.remove('is-playing'); activeVoBtn = null; }
        const eq = byId('asta-toast-eq'); if (eq && eq.classList) eq.classList.remove('is-playing');
        const leq = byId('asta-loader-eq'); if (leq && leq.classList) leq.classList.remove('is-playing');
        if (Number.isFinite(a.duration) && a.duration > 0) setToastProgress(a.duration, a.duration);
        clearTimeout(toastHideTimer);
        toastHideTimer = setTimeout(() => {
          if (gen === voicePlayGen) {
            const toast = byId('asta-vo-toast');
            if (toast) toast.hidden = true;
          }
        }, 1800);
      };

      const failNext = () => {
        if (settled) return;
        settled = true;
        clearTimeout(readyTimer);
        clearTimeout(stallTimer);
        clearTimeout(voSafetyTimer);
        activeAstaAudios.delete(a);
        hardKillAudio(a);
        if (gen !== voicePlayGen) return;
        playVoiceChain(urls, idx + 1, gen, clip, onOk, onAllFail);
      };

      a.addEventListener('error', failNext, { once: true });
      a.addEventListener('ended', finishClean, { once: true });
      a.addEventListener('loadedmetadata', () => {
        if (gen !== voicePlayGen || settled) return;
        setToastProgress(a.currentTime || 0, a.duration);
        scheduleSafety();
      });
      a.addEventListener('timeupdate', () => {
        if (gen !== voicePlayGen || settled) return;
        if ((a.currentTime || 0) > 0.02) { playingNow = true; clearTimeout(stallTimer); }
        setToastProgress(a.currentTime || 0, a.duration);
      });
      a.addEventListener('waiting', () => { clearTimeout(voSafetyTimer); });
      a.addEventListener('playing', () => {
        if (gen !== voicePlayGen || settled) { hardKillAudio(a); activeAstaAudios.delete(a); return; }
        playingNow = true;
        clearTimeout(stallTimer);
        scheduleSafety();
      });

      const triggerPlay = () => {
        if (started || settled || gen !== voicePlayGen) return;
        started = true;
        clearTimeout(readyTimer);
        try { a.currentTime = 0; } catch {}
        // Pre-play stall watchdog: if a remote clip hangs before producing audio, fail over cleanly
        if (idx + 1 < urls.length) {
          stallTimer = setTimeout(() => {
            if (!playingNow && !settled && gen === voicePlayGen && (a.readyState == null || a.readyState < 3)) {
              failNext();
            }
          }, 2400);
        }
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (settled || gen !== voicePlayGen) {
              hardKillAudio(a);
              activeAstaAudios.delete(a);
              return;
            }
            playingNow = true;
            clearTimeout(stallTimer);
            scheduleSafety();
            if (onOk) onOk(url, a);
          }).catch(failNext);
        } else {
          playingNow = true;
          clearTimeout(stallTimer);
          scheduleSafety();
          if (onOk) onOk(url, a);
        }
      };

      if (a.readyState >= 2) triggerPlay();
      else {
        a.addEventListener('canplay', triggerPlay, { once: true });
        readyTimer = setTimeout(triggerPlay, 320);
      }
    }

    function playAstaVoice(id, triggerBtn) {
      const clip = BC_VOICES[id];
      if (!clip) return;
      lastVoiceId = id;
      if (typeof window.__giStopPaimonAudio === 'function') { try { window.__giStopPaimonAudio(true); } catch {} }
      if (typeof window.__giStopSkirkAudio === 'function') { try { window.__giStopSkirkAudio(); } catch {} }
      if (typeof window.__giStopDonToliverAudio === 'function') { try { window.__giStopDonToliverAudio(); } catch {} }
      stopAstaAudio(false);
      const gen = voicePlayGen;

      if (triggerBtn && triggerBtn.classList) { activeVoBtn = triggerBtn; triggerBtn.classList.add('is-playing'); }
      setToastProgress(0, 0);
      if (clip.fx) triggerSlashFx(clip.fx, true);

      if (!isSfxOn()) {
        showVoToast(clip, 'SFX muted', 3600);
        if (activeVoBtn && activeVoBtn.classList) { activeVoBtn.classList.remove('is-playing'); activeVoBtn = null; }
        return;
      }

      if (clip.isLiebe) {
        const list = [];
        if (customAudioUrls.liebe) list.push(customAudioUrls.liebe);
        else if (customAudioUrl) list.push(customAudioUrl);
        if (localRepoAudio.liebe) list.push(clip.localPath);
        const liebePin = getPinnedAstaClip(id);
        if (liebePin && !list.includes(liebePin)) list.push(liebePin);
        if (clip.urls) clip.urls.forEach((u) => { if (!list.includes(u)) list.push(u); });
        if (clip.poolId) pickFromAstaPool(clip.poolId).forEach((u) => { if (!list.includes(u)) list.push(u); });
        const hasCustom = Boolean(customAudioUrls.liebe || customAudioUrl || localRepoAudio.liebe);
        showVoToast(clip, hasCustom ? 'Saved Liebe VO' : 'Studio JP .wav');
        playVoiceChain(list, 0, gen, clip, (usedUrl, audioEl) => {
          if (usedUrl && usedUrl.startsWith('assets/audio/asta/')) {
            const fname = usedUrl.split('/').pop().replace(/^bt_Voice_235-\d+-/, '');
            showVoToast(clip, 'Studio JP · ' + fname);
          } else {
            showVoToast(clip, 'Saved Liebe VO');
          }
          if (audioEl && typeof syncActiveSlashToAudio === 'function') {
            syncActiveSlashToAudio(audioEl);
          }
        }, () => {
          BlackCloverSFX.swordDraw();
          showVoToast(clip, 'Sword draw SFX', 4200);
        });
        return;
      }

      const urls = [];
      const hasCustomSlot = Boolean(clip.localKey && customAudioUrls[clip.localKey]);
      if (hasCustomSlot) urls.push(customAudioUrls[clip.localKey]);
      const pinnedWav = getPinnedAstaClip(id);
      if (pinnedWav) urls.push(pinnedWav);
      if (clip.localKey && localRepoAudio[clip.localKey]) urls.push(clip.localPath);
      if (clip.poolId) {
        pickFromAstaPool(clip.poolId).forEach((u) => { if (!urls.includes(u)) urls.push(u); });
      }
      if (clip.urls) {
        clip.urls.forEach((u) => { if (!urls.includes(u)) urls.push(u); });
      }

      const initTag = pinnedWav ? ('Pinned: ' + pinnedWav.split('/').pop()) : (hasCustomSlot ? 'Custom Saved VO' : 'Studio JP .wav');
      showVoToast(clip, initTag);
      playVoiceChain(
        urls,
        0,
        gen,
        clip,
        (usedUrl, audioEl) => {
          if (usedUrl && usedUrl.startsWith('assets/audio/asta/')) {
            const fname = usedUrl.split('/').pop().replace(/^bt_Voice_235-\d+-/, '');
            showVoToast(clip, (pinnedWav === usedUrl ? '★ Pinned · ' : 'Studio JP · ') + fname);
          }
          if (audioEl && typeof syncActiveSlashToAudio === 'function') {
            syncActiveSlashToAudio(audioEl);
          }
        },
        () => {
          BlackCloverSFX.play(clip.fx || 'swordDraw');
          showVoToast(clip, 'Sword SFX only', 3800);
        }
      );
    }
    window.__giPlayAstaVoice = playAstaVoice;

    // Shared Anti-Magic Canvas Primitives
    function makePrng(seed) {
      let s = seed >>> 0;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    function drawFiveLeafClover(ctx, x, y, r, rot, alpha, strokeCol, fillCol) {
      if (alpha <= 0.005 || r <= 1) return;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const lx = Math.cos(a) * r * 0.56, ly = Math.sin(a) * r * 0.56;
        const p1 = a - 0.52, p2 = a + 0.52;
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(Math.cos(p1) * r * 0.86, Math.sin(p1) * r * 0.86, lx + Math.cos(p1) * r * 0.44, ly + Math.sin(p1) * r * 0.44, Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04);
        ctx.bezierCurveTo(lx + Math.cos(p2) * r * 0.44, ly + Math.sin(p2) * r * 0.44, Math.cos(p2) * r * 0.86, Math.sin(p2) * r * 0.86, 0, 0);
      }
      if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
      if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = Math.max(1.2, r * 0.055); ctx.stroke(); }
      ctx.restore();
    }

    function drawAntiMagicBolt(ctx, x0, y0, x1, y1, jagged, width, alpha, rng, branch) {
      if (alpha <= 0.01) return;
      const segs = 7, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len, pts = [[x0, y0]];
      for (let i = 1; i < segs; i++) {
        const u = i / segs, env = Math.sin(u * Math.PI);
        const off = ((rng ? rng() : Math.random()) - 0.5) * 2 * jagged * env;
        pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
      }
      pts.push([x1, y1]);
      const st = (col, lw) => {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.lineCap = 'round'; ctx.stroke();
      };
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      st('rgba(255,34,40,0.48)', width * 4.2);
      st('#C40002', width * 2.25);
      st('#050102', width * 1.15);
      st('rgba(255,244,236,0.88)', Math.max(0.8, width * 0.34));
      if (branch && pts.length > 4) {
        const b = pts[3], ang = Math.atan2(dy, dx) + ((rng ? rng() : Math.random()) > 0.5 ? 0.55 : -0.55), bl = len * 0.36;
        drawAntiMagicBolt(ctx, b[0], b[1], b[0] + Math.cos(ang) * bl, b[1] + Math.sin(ang) * bl, jagged * 0.45, width * 0.58, alpha * 0.72, rng, false);
      }
      ctx.restore();
    }

    function drawBladeCleave(ctx, x, y, ang, len, prog, width, alpha, goldTint) {
      if (alpha <= 0.01 || prog <= 0) return;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const x0 = -len * 0.5, x1 = x0 + len * prog, xm = (x0 + x1) * 0.5;
      const taper = (hw, fill) => {
        ctx.beginPath(); ctx.moveTo(x0, 0);
        ctx.quadraticCurveTo(xm, -hw, x1, 0); ctx.quadraticCurveTo(xm, hw, x0, 0);
        ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      };
      taper(width * 2.4, 'rgba(6,1,2,0.88)');
      taper(width * 1.45, goldTint ? 'rgba(216,179,76,0.85)' : 'rgba(196,0,2,0.92)');
      taper(width * 0.82, '#ff3136');
      taper(Math.max(1.2, width * 0.30), '#fff9f4');
      ctx.restore();
    }

    function drawAntiMagicSpark(ctx, x, y, r, rot, color, alpha) {
      if (alpha <= 0.01 || r <= 0.5) return;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.6); ctx.lineTo(r * 0.42, 0); ctx.lineTo(0, r * 1.6); ctx.lineTo(-r * 0.42, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Authentic Black Clover Anime Cut-In Loader (#asta-loader-veil, ~4.05s, ZERO Skirk rift/shatter!)
    let loaderActive = false, loaderRaf = 0, loaderIdx = 0, loaderCleanup = null;
    const isRm = () => (typeof reducedMotion === 'function' ? Boolean(reducedMotion()) : Boolean(reducedMotion));

    function drawClover5(ctx, cx, cy, r, rot, fill, stroke, lw) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot || 0);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.42, -r * 0.44, -r * 0.46, -r * 0.96, 0, -r);
        ctx.bezierCurveTo(r * 0.46, -r * 0.96, r * 0.42, -r * 0.44, 0, 0);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
        ctx.restore();
      }
      ctx.restore();
    }

    function drawJaggedBolt(ctx, x1, y1, x2, y2, disp, segs, color, lw) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const jitter = (Math.sin(i * 19.37 + disp * 0.7) * 0.65 + (Math.random() - 0.5) * 0.7) * disp;
        ctx.lineTo(x1 + dx * f + nx * jitter, y1 + dy * f + ny * jitter);
      }
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    function playAstaLoader(onCommit) {
      // HARD STOP: always end any active loader run AND any playing Asta voice/SFX before starting!
      const myLoaderGen = ++loaderRunGen;
      if (loaderActive && typeof loaderCleanup === 'function') loaderCleanup(true);
      stopAstaAudio(true);
      if (typeof window.__giStopPaimonAudio === 'function') { try { window.__giStopPaimonAudio(true); } catch {} }
      if (typeof window.__giStopSkirkAudio === 'function') { try { window.__giStopSkirkAudio(); } catch {} }
      if (typeof window.__giStopDonToliverAudio === 'function') { try { window.__giStopDonToliverAudio(); } catch {} }
      loaderActive = true;

      const canvas = byId('asta-rift-canvas'), whisper = byId('asta-rift-whisper');
      const tagEl = byId('asta-rift-tag'), qEl = byId('asta-loader-quote'), subEl = byId('asta-rift-sub');
      const avaEl = byId('asta-loader-liebe-img');
      const fill = byId('asta-loader-bar-fill'), pctEl = byId('asta-loader-pct'), eq = byId('asta-loader-eq');
      const audioBtn = byId('asta-loader-audio-btn'), skipBtn = byId('asta-loader-skip-btn');
      const swL = byId('asta-ld-sword-l'), swR = byId('asta-ld-sword-r'), uSplash = byId('asta-ld-unite-splash');

      // Rotate real spoken Asta × Liebe dialogue & real online sword pairs each launch (zero songs!)
      const DUAL_EXCHANGES = [
        {
          liebeTag: 'LIEBE · FIVE-LEAF DEVIL',
          liebeLine: '“Devil Union — let’s go, Asta.”',
          liebeSub: '悪魔同化（ユナイト）――行くぞ、アスタ。',
          astaTag: 'ASTA × LIEBE · UNITE!!',
          astaLine: '“UNITE!! Surpass our limits right here, right now!!”',
          astaSub: '悪魔同化（ユナイト）!! 今ここで限界を超えろ!!',
          voId: 'asta-unite',
          swordL: BC_SWORD_ART.slayer,
          swordR: BC_SWORD_ART.slasherUnite,
          splash: BC_SWORD_ART.uniteS2
        },
        {
          liebeTag: 'LIEBE · EQUAL CONTRACT',
          liebeLine: '“We fight as equals — draw Demon-Dweller!”',
          liebeSub: '対等の契約だ――宿魔の剣を抜くぞ。',
          astaTag: 'ASTA · CV: GAKUTO KAJIWARA',
          astaLine: '“My magic is never giving up!!”',
          astaSub: '諦めないのが俺の魔法だ!!',
          voId: 'asta-madada',
          swordL: BC_SWORD_ART.slayer,
          swordR: BC_SWORD_ART.dweller,
          splash: BC_SWORD_ART.dividerLarge
        },
        {
          liebeTag: 'LIEBE · ANTI-MAGIC DEVIL',
          liebeLine: '“Sever every spell — Causality Break!”',
          liebeSub: '全ての魔法を断ち切る――因果解放。',
          astaTag: 'ASTA · CV: GAKUTO KAJIWARA',
          astaLine: '“Not yet!! I’m not done yet!!”',
          astaSub: 'まだまだまだだぁぁぁ!!',
          voId: 'asta-madada',
          swordL: BC_SWORD_ART.destroyer,
          swordR: BC_SWORD_ART.slasher,
          splash: BC_SWORD_ART.destroyerS2
        },
        {
          liebeTag: 'LIEBE · SWORN BROTHER',
          liebeLine: '“One breath. One draw. Show them Zetten!”',
          liebeSub: '一息、一閃――絶天を見せてやれ。',
          astaTag: 'ASTA × LIEBE · WIZARD KING',
          astaLine: '“Even without magic, I’ll become the Wizard King!!”',
          astaSub: '魔力がなくても俺は魔法帝になる!!',
          voId: 'asta-wizard-king',
          swordL: BC_SWORD_ART.slasherUnite,
          swordR: BC_SWORD_ART.dwellerUnite,
          splash: BC_SWORD_ART.trueUnion
        }
      ];
      const pair = DUAL_EXCHANGES[loaderIdx % DUAL_EXCHANGES.length];
      loaderIdx++;

      if (swL) swL.src = pair.swordL;
      if (swR) swR.src = pair.swordR;
      if (uSplash) uSplash.src = pair.splash;
      if (tagEl && tagEl.firstElementChild) tagEl.firstElementChild.textContent = pair.liebeTag;
      if (qEl) qEl.textContent = pair.liebeLine;
      if (subEl) subEl.textContent = pair.liebeSub;
      if (avaEl) avaEl.src = 'https://bclover.jp/assets/img/character/thum/main/liebe.png';
      if (fill) fill.style.width = '0%';
      if (pctEl) pctEl.textContent = '0%';

      if (loaderEl) {
        loaderEl.classList.remove('is-phase-seal', 'is-phase-cutin', 'is-phase-unite', 'is-phase-wipe', 'is-impact');
        loaderEl.style.opacity = '';
        loaderEl.hidden = false;
        loaderEl.setAttribute('aria-hidden', 'false');
        loaderEl.classList.add('is-phase-seal');
      }
      if (document.documentElement) document.documentElement.classList.remove('gi-boot-cover');
      if (whisper) whisper.hidden = false;

      let committed = false;
      const fireCommit = () => {
        if (committed) return;
        committed = true;
        if (typeof onCommit === 'function') { try { onCommit(); } catch {} }
      };

      const rm = isRm();
      const timers = [];
      let activeDuration = rm ? 680 : 2150;

      const playLoaderLiebeVoice = () => {
        if (myLoaderGen !== loaderRunGen || !isSfxOn()) return;
        // Stop any residual audio before firing Liebe's line + sword unsheathe
        stopAstaAudio(true);
        const gen = voicePlayGen;
        BlackCloverSFX.swordDraw();
        const liebeSrc = customAudioUrls.liebe || customAudioUrl || (localRepoAudio.liebe ? 'assets/audio/liebe-voice.mp3' : null);
        if (liebeSrc) {
          if (eq && eq.classList) eq.classList.add('is-playing');
          playVoiceChain([liebeSrc], 0, gen, BC_VOICES['liebe-fifth'] || { speaker: 'LIEBE' });
        }
      };

      let astaVoFired = false;
      const playLoaderAstaVoice = () => {
        if (myLoaderGen !== loaderRunGen || astaVoFired) return;
        astaVoFired = true;
        if (tagEl && tagEl.firstElementChild) tagEl.firstElementChild.textContent = pair.astaTag;
        if (qEl) qEl.textContent = pair.astaLine;
        if (subEl) subEl.textContent = pair.astaSub;
        if (avaEl) avaEl.src = 'https://bclover.jp/assets/img/character/thum/main/asta.png';
        // Refined single Devil Union Sakuga impact synced to UNITE!! banner & Asta's voice
        const fireUniteShock = (audioEl) => {
          if (rm || myLoaderGen !== loaderRunGen) return;
          if (typeof window.__giAstaSakugaImpact === 'function') {
            try { window.__giAstaSakugaImpact('unite', { durationMs: 1180, audio: audioEl, tailMs: 220 }); } catch {}
          }
          if (audioEl && startTs !== null) {
            const stretchLoader = () => {
              if (!loaderActive || myLoaderGen !== loaderRunGen) return;
              if (Number.isFinite(audioEl.duration) && audioEl.duration > 0.25) {
                const nowMs = performance.now ? performance.now() : Date.now();
                // Keep loader snappy (max 2.85s); voice finishes naturally over the live revealed page!
                const needed = Math.round((nowMs - startTs) + Math.min(1650, audioEl.duration * 1000) + 320);
                if (needed > activeDuration) {
                  activeDuration = Math.min(2850, needed);
                }
              }
            };
            audioEl.addEventListener('loadedmetadata', stretchLoader, { once: true });
            stretchLoader();
          }
        };
        if (!isSfxOn()) {
          fireUniteShock(null);
          return;
        }
        try {
          stopAstaAudio(false);
          const gen = voicePlayGen;
          BlackCloverSFX.unite();
          if (eq && eq.classList) eq.classList.add('is-playing');
          const uClip = BC_VOICES[pair.voId] || BC_VOICES['asta-unite'] || BC_VOICES['asta-madada'];
          const list = [];
          if (pair.voId === 'asta-unite' && customAudioUrls.unite) list.push(customAudioUrls.unite);
          const ldPin = getPinnedAstaClip(pair.voId || 'asta-unite');
          if (ldPin) list.push(ldPin);
          if (pair.voId === 'asta-unite' && localRepoAudio.unite) list.push('assets/audio/asta-unite.mp3');
          if (uClip && uClip.poolId) pickFromAstaPool(uClip.poolId).forEach((u) => { if (!list.includes(u)) list.push(u); });
          if (uClip && uClip.urls) uClip.urls.forEach((u) => { if (!list.includes(u)) list.push(u); });
          if (list.length) {
            let shocked = false;
            const onceShock = (a) => {
              if (!shocked) { shocked = true; fireUniteShock(a); }
              else if (a && typeof window.__giSyncSakugaAudio === 'function') { try { window.__giSyncSakugaAudio(a, { tailMs: 220 }); } catch {} }
            };
            playVoiceChain(list, 0, gen, uClip, (_u, a) => onceShock(a), () => onceShock(null));
            timers.push(setTimeout(() => onceShock(null), 180));
          } else {
            fireUniteShock(null);
          }
        } catch {
          fireUniteShock(null);
        }
      };

      playLoaderLiebeVoice();

      const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = Math.max(window.innerWidth || 1280, 320);
      const vh = Math.max(window.innerHeight || 720, 320);
      if (canvas) { canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); }
      if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }

      const RAYS = Array.from({ length: 72 }, (_, i) => ({
        angle: (i / 72) * Math.PI * 2 + (Math.sin(i * 11.7) * 0.04),
        inner: 0.25 + (i % 5) * 0.055,
        width: (i % 7 === 0) ? 4.2 : (i % 3 === 0 ? 2.2 : 1.1),
        crimson: (i % 4 === 0),
        gold: (i % 13 === 0),
        speed: 0.55 + (i % 6) * 0.14
      }));
      const DROPS = Array.from({ length: 48 }, (_, i) => ({
        ang: ((i * 137.5) % 360) * (Math.PI / 180),
        spd: 200 + (i % 9) * 85,
        r: 2.2 + (i % 5) * 2.0,
        crimson: i % 3 !== 0,
        gold: i % 10 === 0,
        delay: 0.18 + (i % 9) * 0.045
      }));

      const DURATION = activeDuration;
      let startTs = null;
      let cutinTriggered = false;
      let uniteTriggered = false;
      let wipeTriggered = false;

      const onKey = (e) => { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cleanup(true); } };
      const onSkip = (e) => { if (e && e.stopPropagation) e.stopPropagation(); cleanup(true); };
      const onAudioClick = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        if (myLoaderGen !== loaderRunGen) return;
        stopAstaAudio(false);
        astaVoFired = false;
        playLoaderAstaVoice();
      };
      const onBackdrop = (e) => {
        if (e.target === loaderEl || e.target === canvas) cleanup(true);
      };

      document.addEventListener('keydown', onKey);
      if (skipBtn) skipBtn.addEventListener('click', onSkip);
      if (audioBtn) audioBtn.addEventListener('click', onAudioClick);
      if (loaderEl) loaderEl.addEventListener('click', onBackdrop);

      const cleanup = (isSkip) => {
        if (!loaderActive) return;
        loaderActive = false;
        if (loaderRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(loaderRaf); loaderRaf = 0; }
        timers.forEach((t) => clearTimeout(t));
        timers.length = 0;
        document.removeEventListener('keydown', onKey);
        if (skipBtn) skipBtn.removeEventListener('click', onSkip);
        if (audioBtn) audioBtn.removeEventListener('click', onAudioClick);
        if (loaderEl) {
          loaderEl.removeEventListener('click', onBackdrop);
          loaderEl.classList.remove('is-phase-seal', 'is-phase-cutin', 'is-phase-unite', 'is-phase-wipe', 'is-impact');
          loaderEl.style.opacity = '';
          loaderEl.hidden = true;
          loaderEl.setAttribute('aria-hidden', 'true');
        }
        if (whisper) whisper.hidden = true;
        if (ctx) ctx.clearRect(0, 0, vw, vh);
        if (eq && eq.classList) eq.classList.remove('is-playing');
        fireCommit();
        if (isSkip) stopAstaAudio(true);
        loaderCleanup = null;
      };
      loaderCleanup = cleanup;

      timers.push(setTimeout(() => { if (myLoaderGen === loaderRunGen) cleanup(false); }, rm ? 850 : 3400));

      const tick = (now) => {
        if (!loaderActive || myLoaderGen !== loaderRunGen) return;
        if (startTs === null) startTs = now;
        const p = Math.min(1, Math.max(0, (now - startTs) / activeDuration));
        const pct = Math.round(p * 100);
        if (fill) fill.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';

        // Phase 2 (~24%): Dual Asta x Liebe cut-in panels + crossed Anti-Magic swords clash + swap target page live underneath!
        if (!cutinTriggered && p >= 0.24) {
          cutinTriggered = true;
          if (loaderEl) {
            loaderEl.classList.add('is-phase-cutin', 'is-impact');
            timers.push(setTimeout(() => { if (loaderEl && myLoaderGen === loaderRunGen) loaderEl.classList.remove('is-impact'); }, 110));
          }
          if (isSfxOn()) playCc0Layer(BC_CC0_SFX.swordClash, 0.28, 0.96, 0);
          fireCommit();
        }
        // Phase 2B (~48%): UNITE!! title banner + spoken JP Asta voice + single refined Sakuga smash!
        if (!uniteTriggered && p >= 0.48) {
          uniteTriggered = true;
          if (loaderEl) {
            loaderEl.classList.add('is-phase-unite', 'is-impact');
            timers.push(setTimeout(() => { if (loaderEl && myLoaderGen === loaderRunGen) loaderEl.classList.remove('is-impact'); }, 140));
          }
          playLoaderAstaVoice();
        }
        // Phase 3 (~74%): Clean broadsword split wipe — reveals LIVE #asta page straight behind the parting bands!
        if (!wipeTriggered && p >= 0.74) {
          wipeTriggered = true;
          fireCommit();
          if (loaderEl) loaderEl.classList.add('is-phase-wipe');
          if (isSfxOn()) playCc0Layer(BC_CC0_SFX.swordSlash, 0.28, 0.78, 0);
        }

        if (ctx) {
          ctx.clearRect(0, 0, vw, vh);
          const cx = vw * 0.5, cy = vh * 0.46;
          const maxR = Math.hypot(vw, vh) * 0.68;

          // Concentric Shonen manga speedlines (crimson, gold, ink-white)
          const rayAlpha = p < 0.84 ? Math.min(0.76, p * 2.5) : Math.max(0, (1 - p) / 0.16);
          ctx.save();
          ctx.translate(cx, cy);
          for (let i = 0; i < RAYS.length; i++) {
            const r = RAYS[i];
            const pulse = 1 + Math.sin(p * 18 * r.speed + i) * 0.06;
            const r0 = maxR * r.inner * pulse;
            const r1 = maxR * 1.15;
            const ang = r.angle + p * 0.08;
            const hw = (r.width / maxR) * 1.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
            ctx.lineTo(Math.cos(ang - hw) * r1, Math.sin(ang - hw) * r1);
            ctx.lineTo(Math.cos(ang + hw) * r1, Math.sin(ang + hw) * r1);
            ctx.closePath();
            ctx.fillStyle = r.gold
              ? 'rgba(216,179,76,' + (rayAlpha * 0.42).toFixed(3) + ')'
              : (r.crimson
                  ? 'rgba(196,0,2,' + (rayAlpha * 0.50).toFixed(3) + ')'
                  : 'rgba(255,248,240,' + (rayAlpha * 0.16).toFixed(3) + ')');
            ctx.fill();
          }
          ctx.restore();

          // Orbiting five-leaf grimoire seal ring during awakening & Unite hold
          if (p < 0.86) {
            const sa = p < 0.15 ? p / 0.15 : (p > 0.78 ? (0.86 - p) / 0.08 : 0.84);
            const sr = Math.min(vw, vh) * (0.18 + (p >= 0.53 ? 0.09 : 0.03) * Math.sin(p * Math.PI));
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(p * 2.8);
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, sr, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(244,214,124,' + (sa * 0.55).toFixed(3) + ')';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Anti-Magic crimson lightning arcs between crossed swords
          if (p >= 0.20 && p <= 0.86) {
            const boltA = Math.sin(((p - 0.20) / 0.66) * Math.PI);
            const count = p >= 0.53 ? 5 : 3;
            for (let b = 0; b < count; b++) {
              const bx0 = vw * (0.12 + (b / count) * 0.76);
              const by0 = vh * (0.28 + ((b % 2) * 0.06));
              const bx1 = vw * (0.18 + (b / count) * 0.68);
              const by1 = vh * (0.66 - ((b % 2) * 0.08));
              drawJaggedBolt(ctx, bx0, by0, bx1, by1, 18 + b * 3, 7, 'rgba(255,44,48,' + (boltA * 0.62).toFixed(3) + ')', 2.2);
              drawJaggedBolt(ctx, bx0, by0, bx1, by1, 9, 7, 'rgba(255,244,214,' + (boltA * 0.46).toFixed(3) + ')', 0.9);
            }
          }

          // Five-Leaf ink shockwaves on awakening, cut-in, and UNITE!! slam
          const pulses = [0.05, 0.23, 0.54, 0.64];
          for (let pi = 0; pi < pulses.length; pi++) {
            const lp = (p - pulses[pi]) / 0.28;
            if (lp > 0 && lp < 1) {
              const rad = 36 + lp * maxR * 0.76;
              const al = (1 - lp) * 0.74;
              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, rad, 0, Math.PI * 2);
              ctx.strokeStyle = pi >= 2 ? 'rgba(244,214,124,' + al.toFixed(3) + ')' : 'rgba(196,0,2,' + al.toFixed(3) + ')';
              ctx.lineWidth = Math.max(1.2, (1 - lp) * 7.5);
              ctx.stroke();
              drawClover5(ctx, cx, cy, rad * 0.28, lp * 1.3, null, 'rgba(255,60,64,' + (al * 0.58).toFixed(3) + ')', 2);
              ctx.restore();
            }
          }

          // Sumi-e Anti-Magic ink droplets
          for (let i = 0; i < DROPS.length; i++) {
            const d = DROPS[i];
            const lp = (p - d.delay) / 0.52;
            if (lp <= 0 || lp >= 1) continue;
            const dist = d.spd * (1 - Math.pow(1 - lp, 2.2));
            const x = cx + Math.cos(d.ang) * dist;
            const y = cy + Math.sin(d.ang) * dist;
            const al = (1 - lp) * 0.85;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(d.ang);
            ctx.beginPath();
            ctx.ellipse(0, 0, d.r * (1.8 - lp * 0.7), d.r * 0.68, 0, 0, Math.PI * 2);
            ctx.fillStyle = d.gold
              ? 'rgba(244,214,124,' + al.toFixed(3) + ')'
              : (d.crimson ? 'rgba(210,12,20,' + al.toFixed(3) + ')' : 'rgba(12,8,10,' + al.toFixed(3) + ')');
            ctx.fill();
            ctx.restore();
          }

          // Phase 3 crisp ink slash & smooth transparent reveal into the live #asta page underneath
          if (p >= 0.74) {
            const wp = (p - 0.74) / 0.26;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-0.14);
            const trailH = Math.sin(wp * Math.PI) * Math.max(38, vh * 0.11);
            ctx.fillStyle = 'rgba(196,0,2,' + ((1 - wp) * 0.78).toFixed(3) + ')';
            ctx.fillRect(-maxR, -trailH * 0.5, maxR * 2, trailH);
            ctx.fillStyle = 'rgba(255,244,206,' + ((1 - wp) * 0.94).toFixed(3) + ')';
            ctx.fillRect(-maxR, -2, maxR * 2, 4);
            ctx.restore();
            if (loaderEl) loaderEl.style.opacity = String(Math.max(0, 1 - Math.pow(wp, 1.35)).toFixed(3));
          } else if (loaderEl && loaderEl.style.opacity) {
            loaderEl.style.opacity = '';
          }
        }

        if (p >= 1) { cleanup(false); return; }
        loaderRaf = requestAnimationFrame(tick);
      };
      // Freeze-proof wall-clock deadline matching snappy ~2.15-2.85s loader
      timers.push(setTimeout(() => cleanup(false), rm ? 850 : 3600));
      window.__giCleanupAstaLoader = () => cleanup(true);
      loaderRaf = requestAnimationFrame(tick);
      return true;
    }
    window.__giPlayAstaLoader = playAstaLoader;

    // 10 COMPLETELY DISTINCT Slow Black Clover Sword & Official Splash Effects (#bc-slash-overlay, ZERO Skirk VFX!)
    const FX_META = {
      grimoire:      { main: 'FIVE-LEAF GRIMOIRE',  sub: 'Anti-Magic Awakening · 五つ葉の魔導書', sfxJp: 'ドォォン!!',   dur: 2150, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.vol1,         splashFb: BC_SWORD_ART.visual2, sfx: 'swordDraw' },
      meteorite:     { main: 'BLACK METEORITE',     sub: 'Black Asta · ブラックメテオライト',    sfxJp: 'ズガァァン!!', dur: 2200, dual: false, artL: BC_SWORD_ART.blackAsta,                                        splash: BC_SWORD_ART.meteorite,    splashFb: BC_SWORD_ART.visual2, sfx: 'meteorite' },
      divider:       { main: 'BLACK DIVIDER',       sub: 'Demon-Slayer Cleave · 断魔の剣',       sfxJp: 'ギィィン!!',   dur: 2250, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.divider,      splashFb: BC_SWORD_ART.slayer,  sfx: 'divider' },
      dweller:       { main: 'BLACK SLASH',         sub: 'Demon-Dweller Sword · 宿魔の剣',       sfxJp: 'シュバッ!!',   dur: 2200, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.dwellerUnite, splashFb: BC_SWORD_ART.dweller, sfx: 'dweller' },
      causality:     { main: 'CAUSALITY BREAK',     sub: 'Demon-Destroyer Sword · 滅魔・因果解放', sfxJp: 'パキィィン!!', dur: 2250, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.destroyerS2,  splashFb: BC_SWORD_ART.destroyer, sfx: 'causality' },
      unite:         { main: 'DEVIL UNION',         sub: '4-Horned Unite! · 悪魔同化（ユナイト）', sfxJp: '悪魔同化!!',   dur: 2400, dual: true,  artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', artR: 'https://bclover.jp/assets/img/character/full/main/liebe.png', splash: BC_SWORD_ART.uniteS2,      splashFb: BC_SWORD_ART.visual2, sfx: 'unite' },
      'true-union':  { main: 'TRUE DEVIL UNION',    sub: '5-Horned Full Sync · 真・悪魔同化 (Ch. 327)', sfxJp: '真・同化!!', dur: 2550, dual: true, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', artR: 'https://bclover.jp/assets/img/character/full/main/liebe.png', splash: BC_SWORD_ART.trueUnion, splashFb: BC_SWORD_ART.uniteS2, sfx: 'unite' },
      zetten:        { main: 'ZETTEN',              sub: 'Sky-Severing Iaido · 絶天',           sfxJp: '絶天・一閃!!', dur: 2300, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.zetten,       splashFb: BC_SWORD_ART.slasher, sfx: 'zetten' },
      equinox:       { main: 'INFINITE SLASH',      sub: 'Demon-Slasher Equinox · 斬魔・無限斬り', sfxJp: '無限斬り!!',   dur: 2350, dual: false, artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', splash: BC_SWORD_ART.equinox,    splashFb: BC_SWORD_ART.fusion388, sfx: 'equinox' },
      'wizard-king': { main: '29TH WIZARD KING',    sub: 'Final Chapter 392 · 魔法帝アスタ',     sfxJp: '魔法帝!!',     dur: 2600, dual: true,  artL: 'https://bclover.jp/assets/img/character/full/main/asta.png', artR: 'https://bclover.jp/assets/img/character/full/main/liebe.png', splash: BC_SWORD_ART.wk392,        splashFb: BC_SWORD_ART.visual2, sfx: 'unite' }
    };
    let slashTimer = null, slashOutTimer = null, slashRaf = 0, slashSubTimers = [];
    let slashRunGen = 0, activeSlashSync = null;

    function syncActiveSlashToAudio(audioEl) {
      if (!audioEl) return;
      if (typeof window.__giSyncSakugaAudio === 'function') {
        try { window.__giSyncSakugaAudio(audioEl, { tailMs: 360 }); } catch {}
      }
      if (typeof activeSlashSync === 'function') {
        try { activeSlashSync(audioEl); } catch {}
      }
    }

    function triggerSlashFx(kind, silentVoice) {
      const k = FX_META[kind] ? kind : 'unite', meta = FX_META[k];
      const overlay = byId('bc-slash-overlay'), canvas = byId('bc-slash-canvas');
      const kMain = byId('bc-slash-kanji-main'), kSub = byId('bc-slash-kanji-sub');
      const artL = byId('bc-slash-art-l'), artR = byId('bc-slash-art-r');
      const bgSplash = byId('bc-slash-bg-splash'), sw1 = byId('bc-slash-sword'), sw2 = byId('bc-slash-sword-2');
      if (!overlay) return;

      const mySlashGen = ++slashRunGen;
      const rm = isRm();
      let liveDur = rm ? 580 : (meta.dur || 2350);
      const launchTs = performance.now ? performance.now() : Date.now();
      overlay.setAttribute('data-fx', k);
      if (overlay.style && overlay.style.setProperty) {
        overlay.style.setProperty('--bc-fx-dur', (liveDur / 1000).toFixed(2) + 's');
      }
      if (kMain) kMain.textContent = meta.main;
      if (kSub) kSub.textContent = meta.sub;

      // Wire official anime/manga splash backdrop & real online sword render(s)
      if (bgSplash) {
        bgSplash.onerror = () => {
          if (meta.splashFb && bgSplash.src !== meta.splashFb) bgSplash.src = meta.splashFb;
          bgSplash.onerror = null;
        };
        bgSplash.src = meta.splash || BC_SWORD_ART.uniteS2;
        bgSplash.hidden = false;
      }
      if (sw1) {
        sw1.onerror = () => {
          if (meta.swordFb && sw1.src !== meta.swordFb) sw1.src = meta.swordFb;
          sw1.onerror = null;
        };
        sw1.src = meta.sword || BC_SWORD_ART.slayer;
        sw1.hidden = false;
      }
      if (sw2) {
        if (meta.sword2) {
          sw2.onerror = () => { sw2.hidden = true; sw2.onerror = null; };
          sw2.src = meta.sword2;
          sw2.hidden = false;
        } else {
          sw2.hidden = true;
        }
      }
      if (artL) {
        artL.onerror = () => { artL.src = 'https://bclover.jp/assets/img/character/full/main/asta.png'; artL.onerror = null; };
        artL.src = meta.artL || 'https://bclover.jp/assets/img/character/full/main/asta.png';
        artL.hidden = false;
      }
      if (artR) {
        artR.src = meta.artR || 'https://bclover.jp/assets/img/character/full/main/liebe.png';
        artR.hidden = !meta.dual;
      }

      const sfxJpEl = byId('bc-slash-sfx-jp');
      if (sfxJpEl) sfxJpEl.textContent = meta.sfxJp || 'ズバッ!!';

      clearTimeout(slashTimer);
      clearTimeout(slashOutTimer);
      slashSubTimers.forEach((t) => clearTimeout(t));
      slashSubTimers = [];
      if (slashRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(slashRaf);

      const forceCloseSlash = () => {
        clearTimeout(slashOutTimer);
        clearTimeout(slashTimer);
        slashSubTimers.forEach((t) => clearTimeout(t));
        slashSubTimers = [];
        if (slashRaf && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(slashRaf); slashRaf = 0; }
        activeSlashSync = null;
        overlay.classList.remove('is-flash', 'is-kanji', 'is-cutin', 'is-cutin-out', 'is-invert-frame', 'is-whiteout', 'is-sakuga-shake');
        overlay.hidden = true;
      };
      window.__giCleanupAstaSlash = forceCloseSlash;
      overlay.onclick = forceCloseSlash;

      const scheduleSlashClose = (totalMs) => {
        if (mySlashGen !== slashRunGen) return;
        // Keep cut-in punchy (1.45s - 2.65s max) so long 7-9s speeches keep playing in toast without freezing the screen!
        liveDur = Math.max(rm ? 480 : 1450, Math.min(2650, Math.round(totalMs)));
        if (overlay.style && overlay.style.setProperty) {
          overlay.style.setProperty('--bc-fx-dur', (liveDur / 1000).toFixed(2) + 's');
        }
        const elapsed = (performance.now ? performance.now() : Date.now()) - launchTs;
        const rem = Math.max(220, liveDur - elapsed);
        clearTimeout(slashOutTimer);
        clearTimeout(slashTimer);
        slashOutTimer = setTimeout(() => {
          if (mySlashGen !== slashRunGen) return;
          overlay.classList.remove('is-cutin');
          overlay.classList.add('is-cutin-out');
        }, Math.max(110, Math.round(rem * 0.78)));
        slashTimer = setTimeout(() => {
          if (mySlashGen !== slashRunGen) return;
          forceCloseSlash();
        }, rem + 80);
      };

      let boundAudio = null;
      let apexFired = false;
      const fireSakugaApex = (audioEl) => {
        if (audioEl) boundAudio = audioEl;
        if (apexFired) {
          if (audioEl) syncActiveSlashToAudio(audioEl);
          return;
        }
        apexFired = true;
        BlackCloverSFX.play(meta.sfx || k);
        // PR #51: fire full-strength anime/manga Sakuga screen shock RIGHT at voice onset, synced to live audio!
        if (typeof window.__giAstaSakugaImpact === 'function') {
          try { window.__giAstaSakugaImpact(k, { durationMs: liveDur, audio: boundAudio, tailMs: 360 }); } catch {}
        }
        if (rm) return;
        // True anime multi-frame impact strobe: white-out -> negative halftone -> crimson blackout -> crisp shake!
        overlay.classList.remove('is-sakuga-shake', 'is-whiteout', 'is-invert-frame');
        void overlay.offsetWidth;
        overlay.classList.add('is-sakuga-shake', 'is-whiteout');
        slashSubTimers.push(setTimeout(() => {
          overlay.classList.remove('is-whiteout');
          overlay.classList.add('is-invert-frame');
        }, 72));
        slashSubTimers.push(setTimeout(() => {
          overlay.classList.remove('is-invert-frame');
        }, k === 'zetten' || k === 'true-union' ? 225 : 168));
        slashSubTimers.push(setTimeout(() => {
          overlay.classList.add('is-whiteout');
          slashSubTimers.push(setTimeout(() => overlay.classList.remove('is-whiteout'), 58));
        }, Math.round(liveDur * 0.24)));
        slashSubTimers.push(setTimeout(() => {
          overlay.classList.remove('is-sakuga-shake');
        }, 520));
      };

      activeSlashSync = (audioEl) => {
        if (!audioEl || mySlashGen !== slashRunGen) return;
        boundAudio = audioEl;
        if (!apexFired) fireSakugaApex(audioEl);
        const applyDur = () => {
          if (mySlashGen !== slashRunGen) return;
          if (!Number.isFinite(audioEl.duration) || audioEl.duration <= 0.15) return;
          const elapsed = (performance.now ? performance.now() : Date.now()) - launchTs;
          const remVo = Math.max(0, (audioEl.duration - (audioEl.currentTime || 0)) * 1000);
          scheduleSlashClose(Math.max(meta.dur || 2200, elapsed + remVo + 420));
        };
        const onVoEnd = () => {
          if (mySlashGen !== slashRunGen) return;
          const elapsed = (performance.now ? performance.now() : Date.now()) - launchTs;
          scheduleSlashClose(Math.max(1550, elapsed + 380));
        };
        audioEl.addEventListener('loadedmetadata', applyDur, { once: true });
        audioEl.addEventListener('durationchange', applyDur, { once: true });
        audioEl.addEventListener('ended', onVoEnd, { once: true });
        applyDur();
      };

      overlay.hidden = false;
      overlay.classList.remove('is-flash', 'is-kanji', 'is-cutin', 'is-cutin-out', 'is-invert-frame', 'is-whiteout', 'is-sakuga-shake');
      void overlay.offsetWidth;
      overlay.classList.add('is-flash', 'is-kanji', 'is-cutin');

      // ALWAYS arm close timers BEFORE audio logic so the overlay can NEVER freeze on screen!
      scheduleSlashClose(Math.min(1880, liveDur));

      // Stop prior voice when launching directly (non-silent); sync apex impact flash & duration to real voice onset!
      if (!silentVoice && isSfxOn()) {
        try {
          if (typeof window.__giStopPaimonAudio === 'function') { try { window.__giStopPaimonAudio(true); } catch {} }
          if (typeof window.__giStopSkirkAudio === 'function') { try { window.__giStopSkirkAudio(); } catch {} }
          if (typeof window.__giStopDonToliverAudio === 'function') { try { window.__giStopDonToliverAudio(); } catch {} }
          stopAstaAudio(false);
          const voKey = BC_SLASH_VOICE_MAP[k] || 'asta-madada';
          const clip = BC_VOICES[voKey] || BC_VOICES['asta-madada'];
          if (clip) {
            lastVoiceId = voKey;
            const list = [];
            if (clip.localKey && customAudioUrls[clip.localKey]) list.push(customAudioUrls[clip.localKey]);
            const pin = getPinnedAstaClip(voKey);
            if (pin) list.push(pin);
            if (clip.localKey && localRepoAudio[clip.localKey]) list.push(clip.localPath);
            if (clip.poolId) pickFromAstaPool(clip.poolId).forEach((u) => { if (!list.includes(u)) list.push(u); });
            if (clip.urls) clip.urls.forEach((u) => { if (!list.includes(u)) list.push(u); });
            const gen = voicePlayGen;
            showVoToast(clip, 'Studio JP .wav');
            playVoiceChain(list, 0, gen, clip, (usedUrl, a) => {
              if (usedUrl && usedUrl.startsWith('assets/audio/asta/')) {
                const fname = usedUrl.split('/').pop().replace(/^bt_Voice_235-\d+-/, '');
                showVoToast(clip, (pin === usedUrl ? '★ Pinned · ' : 'Studio JP · ') + fname);
              }
              fireSakugaApex(a);
              if (a) syncActiveSlashToAudio(a);
            }, () => fireSakugaApex(null));
            slashSubTimers.push(setTimeout(() => fireSakugaApex(null), 220));
          } else {
            fireSakugaApex(null);
          }
        } catch {
          fireSakugaApex(null);
        }
      } else {
        // Called from playAstaVoice: short 140ms window to snap onto actual audio start, then sync live duration!
        slashSubTimers.push(setTimeout(() => fireSakugaApex(null), 140));
      }

      if (pageEl && !rm) {
        pageEl.classList.remove('is-shaking');
        void pageEl.offsetWidth;
        pageEl.classList.add('is-shaking');
        slashSubTimers.push(setTimeout(() => pageEl.classList.remove('is-shaking'), 420));
      }

      const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
      if (ctx && canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vw = Math.max(window.innerWidth || 1280, 320);
        const vh = Math.max(window.innerHeight || 720, 320);
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cx = vw * 0.5, cy = vh * 0.5;
        const maxR = Math.hypot(vw, vh) * 0.68;
        const pts = Array.from({ length: 50 }, (_, i) => ({
          a: ((i * 137.508) % 360) * Math.PI / 180,
          spd: 160 + (i % 9) * 90,
          sz: 2.5 + (i % 6) * 2.2,
          rot: (i * 0.7) % 6.28,
          col: i % 4 === 0 ? 'gold' : (i % 2 === 0 ? 'red' : 'dark')
        }));

        let t0 = null;
        const drawFrame = (ts) => {
          if (mySlashGen !== slashRunGen) return;
          if (t0 === null) t0 = ts;
          const p = Math.min(1, Math.max(0, (ts - t0) / liveDur));
          const env = p < 0.12 ? p / 0.12 : (p > 0.80 ? (1 - p) / 0.20 : 1);
          ctx.clearRect(0, 0, vw, vh);

          if (k === 'grimoire') {
            // FIVE-LEAF GRIMOIRE — Golden-Crimson Seal + Orbiting Five-Leaf Clovers
            const rad = Math.min(vw, vh) * (0.20 + Math.sin(p * Math.PI) * 0.22);
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(p * 1.8);
            ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(232,190,94,' + (env * 0.82).toFixed(3) + ')'; ctx.lineWidth = 3; ctx.stroke();
            ctx.setLineDash([14, 7, 3, 7]);
            ctx.beginPath(); ctx.arc(0, 0, rad * 1.24, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(196,0,2,' + (env * 0.72).toFixed(3) + ')'; ctx.lineWidth = 2.2; ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            for (let s = 0; s <= 5; s++) {
              const a = (s * 4 * Math.PI) / 5 - Math.PI / 2;
              const px = Math.cos(a) * rad * 0.94, py = Math.sin(a) * rad * 0.94;
              if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = 'rgba(244,214,124,' + (env * 0.65).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.stroke();
            ctx.restore();
            drawClover5(ctx, cx, cy, rad * 0.56, -p * 1.2, 'rgba(14,8,10,' + (env * 0.42).toFixed(3) + ')', 'rgba(220,24,28,' + (env * 0.86).toFixed(3) + ')', 2.4);
            for (let i = 0; i < 18; i++) {
              const ang = (i / 18) * Math.PI * 2 + p * 2.2;
              const rr = rad * (0.65 + (i % 4) * 0.34);
              drawClover5(ctx, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 7 + (i % 3) * 3, ang, 'rgba(232,190,94,' + (env * 0.55).toFixed(3) + ')', null);
            }
          } else if (k === 'meteorite') {
            // BLACK METEORITE — Conical Crimson-Obsidian Spiral Jet + Flying Ink Debris
            ctx.save(); ctx.translate(cx, cy);
            for (let r = 0; r < 10; r++) {
              const rp = (p * 2.4 + r / 10) % 1;
              const rad = 24 + Math.pow(rp, 1.6) * maxR * 0.95;
              const a = (1 - rp) * env * 0.72;
              ctx.beginPath();
              ctx.ellipse(0, 0, rad, rad * 0.62, rp * 1.6 - 0.4, 0, Math.PI * 2);
              ctx.strokeStyle = r % 2 === 0 ? 'rgba(255,28,36,' + a.toFixed(3) + ')' : 'rgba(12,6,10,' + (a * 0.95).toFixed(3) + ')';
              ctx.lineWidth = 2 + rp * 8; ctx.stroke();
            }
            for (let arm = 0; arm < 8; arm++) {
              ctx.beginPath();
              const baseA = (arm / 8) * Math.PI * 2 + p * 5.2;
              for (let s = 0; s < 16; s++) {
                const sf = s / 15, rr = 18 + sf * maxR * 0.95, ang = baseA + sf * 2.0;
                const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
                if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              }
              ctx.strokeStyle = arm % 2 === 0 ? 'rgba(255,40,46,' + (env * 0.65).toFixed(3) + ')' : 'rgba(255,244,218,' + (env * 0.28).toFixed(3) + ')';
              ctx.lineWidth = arm % 2 === 0 ? 4 : 1.5; ctx.stroke();
            }
            ctx.restore();
            for (let i = 0; i < 28; i++) {
              const d = pts[i], dist = d.spd * 1.35 * Math.pow(p, 0.8);
              ctx.save(); ctx.translate(cx + Math.cos(d.a) * dist, cy + Math.sin(d.a) * dist); ctx.rotate(d.rot + p * 6);
              ctx.fillStyle = i % 3 === 0 ? 'rgba(255,42,46,' + (env * 0.85).toFixed(3) + ')' : 'rgba(16,10,14,' + (env * 0.88).toFixed(3) + ')';
              ctx.fillRect(-d.sz, -d.sz * 0.55, d.sz * 2.2, d.sz * 1.1);
              ctx.restore();
            }
          } else if (k === 'dweller') {
            // DEMON-DWELLER: BLACK SLASH — Flying Horizontal Crimson-Obsidian Crescent Waves + Ally Share Threads
            for (let w = 0; w < 3; w++) {
              const wp = Math.max(0, Math.min(1, p * 1.45 - w * 0.16));
              const xOff = (0.5 - wp) * vw * 1.25;
              const wa = Math.sin(wp * Math.PI) * env;
              ctx.save(); ctx.translate(cx + xOff, cy + (w - 1) * 56);
              ctx.beginPath(); ctx.arc(0, 0, Math.min(vw, vh) * 0.34, Math.PI * 0.62, Math.PI * 1.38);
              ctx.strokeStyle = 'rgba(255,34,40,' + (wa * 0.86).toFixed(3) + ')'; ctx.lineWidth = 22 * wa; ctx.lineCap = 'round'; ctx.stroke();
              ctx.beginPath(); ctx.arc(0, 0, Math.min(vw, vh) * 0.34, Math.PI * 0.64, Math.PI * 1.36);
              ctx.strokeStyle = 'rgba(8,4,6,' + (wa * 0.96).toFixed(3) + ')'; ctx.lineWidth = 12 * wa; ctx.stroke();
              ctx.beginPath(); ctx.arc(-6, 0, Math.min(vw, vh) * 0.34, Math.PI * 0.68, Math.PI * 1.32);
              ctx.strokeStyle = 'rgba(244,214,124,' + (wa * 0.92).toFixed(3) + ')'; ctx.lineWidth = 3 * wa; ctx.stroke();
              ctx.restore();
            }
            for (let b = 0; b < 5; b++) {
              drawJaggedBolt(ctx, vw * 0.9, cy + (b - 2) * 44, vw * 0.08, cy + (b - 2) * 62, 18, 8, 'rgba(244,214,124,' + (env * 0.56).toFixed(3) + ')', 1.8);
            }
          } else if (k === 'causality') {
            // DEMON-DESTROYER: CAUSALITY BREAK — Contracting Anti-Magic Negation Tendrils + Double Gold-Crimson Seal
            const rMax = Math.min(vw, vh) * (0.48 - p * 0.18);
            ctx.save(); ctx.translate(cx, cy);
            for (let ring = 0; ring < 3; ring++) {
              const rr = rMax * (0.55 + ring * 0.28) + Math.sin(p * 10 + ring) * 8;
              ctx.beginPath(); ctx.arc(0, 0, Math.max(12, rr), 0, Math.PI * 2);
              ctx.strokeStyle = ring === 1 ? 'rgba(244,214,124,' + (env * 0.82).toFixed(3) + ')' : 'rgba(210,16,24,' + (env * 0.78).toFixed(3) + ')';
              ctx.lineWidth = ring === 0 ? 4 : 2.2; ctx.stroke();
            }
            // 10 Anti-Magic tendrils pulling spell residue inward to Demon-Destroyer
            for (let t = 0; t < 10; t++) {
              const ang = (t / 10) * Math.PI * 2 + p * 0.65;
              const startR = maxR * (0.85 - p * 0.42);
              drawJaggedBolt(ctx, Math.cos(ang) * startR, Math.sin(ang) * startR, Math.cos(ang) * 28, Math.sin(ang) * 28, 20, 7,
                t % 2 === 0 ? 'rgba(255,34,40,' + (env * 0.80).toFixed(3) + ')' : 'rgba(12,5,7,' + (env * 0.90).toFixed(3) + ')', 3.0);
            }
            ctx.restore();
            drawClover5(ctx, cx, cy, Math.min(vw, vh) * (0.20 + p * 0.08), -p * 1.4, 'rgba(10,4,6,' + (env * 0.50).toFixed(3) + ')', 'rgba(244,214,124,' + (env * 0.88).toFixed(3) + ')', 2.4);
          } else if (k === 'zetten') {
            // ZETTEN — Hino Country Iaido Breath Pause -> Blinding Horizontal Sky-Split
            if (p < 0.28) {
              const tp = p / 0.28;
              ctx.fillStyle = 'rgba(0,0,0,' + (tp * 0.62).toFixed(3) + ')';
              ctx.fillRect(0, 0, vw, vh);
              ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(vw, cy);
              ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 + tp * 0.78).toFixed(3) + ')';
              ctx.lineWidth = 0.8 + tp * 2.5; ctx.stroke();
              ctx.beginPath(); ctx.arc(cx, cy, (1 - tp) * Math.min(vw, vh) * 0.42 + 16, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(255,255,255,' + (tp * 0.65).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
            } else {
              const bp = (p - 0.28) / 0.72;
              const fade = Math.max(0, 1 - Math.pow(bp, 1.35));
              const hGap = Math.sin(Math.min(1, bp * 1.6) * Math.PI) * Math.max(46, vh * 0.14);
              ctx.fillStyle = 'rgba(215,12,20,' + (fade * 0.86).toFixed(3) + ')';
              ctx.fillRect(0, cy - hGap * 0.75, vw, hGap * 1.5);
              ctx.fillStyle = 'rgba(6,4,6,' + (fade * 0.96).toFixed(3) + ')';
              ctx.fillRect(0, cy - hGap * 0.42, vw, hGap * 0.84);
              ctx.fillStyle = 'rgba(255,255,255,' + fade.toFixed(3) + ')';
              ctx.fillRect(0, cy - Math.max(2, hGap * 0.12), vw, Math.max(4, hGap * 0.24));
              for (let i = 0; i < 38; i++) {
                const yy = cy + ((i - 19) / 19) * vh * 0.46;
                const xx = ((i * 97) % vw) + bp * (i % 2 === 0 ? 480 : -480);
                ctx.fillStyle = i % 3 === 0 ? 'rgba(255,34,40,' + (fade * 0.55).toFixed(3) + ')' : 'rgba(255,255,255,' + (fade * 0.35).toFixed(3) + ')';
                ctx.fillRect((xx + vw * 2) % vw - 140, yy, 220, i % 5 === 0 ? 3 : 1.4);
              }
            }
          } else if (k === 'equinox') {
            // DEMON-SLASHER: INFINITE SLASH EQUINOX (Ch. 316) — Pure Black Clover Obsidian × Crimson × White Sumi-e Katana Cleave (ZERO violet Skirk rift!)
            const sweep = Math.min(1, p * 2.1);
            const beamW = Math.max(14, vw * 0.085 * Math.sin(Math.min(1, p * 1.15) * Math.PI));
            ctx.save(); ctx.translate(cx, cy);
            // Massive downward Demon-Slasher ink-crimson arc column
            ctx.fillStyle = 'rgba(196,0,2,' + (env * 0.76).toFixed(3) + ')';
            ctx.fillRect(-beamW * 0.95, -vh * 0.56, beamW * 1.9, vh * 1.12 * sweep);
            ctx.fillStyle = 'rgba(7,3,4,' + (env * 0.96).toFixed(3) + ')';
            ctx.fillRect(-beamW * 0.52, -vh * 0.56, beamW * 1.04, vh * 1.12 * sweep);
            // Blinding white bone-ink razor core + gold brush trim
            ctx.fillStyle = 'rgba(255,250,242,' + (env * 0.96).toFixed(3) + ')';
            ctx.fillRect(-2.6, -vh * 0.54, 5.2, vh * 1.08 * sweep);
            ctx.fillStyle = 'rgba(244,214,124,' + (env * 0.78).toFixed(3) + ')';
            ctx.fillRect(-beamW * 0.98, -vh * 0.54, 2.5, vh * 1.08 * sweep);
            ctx.fillRect(beamW * 0.95, -vh * 0.54, 2.5, vh * 1.08 * sweep);
            // Parallel speed needles peeling off the downward blade edge
            for (let i = 0; i < 28; i++) {
              const side = i % 2 === 0 ? 1 : -1;
              const xx = side * (beamW + 18 + (i * 19) % Math.round(vw * 0.42));
              const yy = ((i * 83) % vh) - vh * 0.5 + p * 320;
              ctx.fillStyle = i % 3 === 0 ? 'rgba(255,38,44,' + (env * 0.62).toFixed(3) + ')' : 'rgba(255,248,236,' + (env * 0.34).toFixed(3) + ')';
              ctx.fillRect(xx, ((yy + vh * 1.5) % vh) - vh * 0.5, i % 4 === 0 ? 3 : 1.5, 95);
            }
            ctx.restore();
            for (let b = 0; b < 5; b++) {
              const side = b % 2 === 0 ? 1 : -1;
              const y0 = vh * (0.14 + b * 0.17);
              drawJaggedBolt(ctx, cx, y0, cx + side * vw * (0.26 + p * 0.22), y0 + (b - 2) * 38, 22, 8,
                b % 2 === 0 ? 'rgba(255,34,40,' + (env * 0.82).toFixed(3) + ')' : 'rgba(244,214,124,' + (env * 0.76).toFixed(3) + ')', 2.4);
            }
          } else if (k === 'true-union') {
            // TRUE DEVIL UNION — 5-Horned Crown Spires + Twin Anti-Magic Wings + Crimson Lightning Pillar
            ctx.save(); ctx.translate(cx, cy);
            const wingSpan = Math.min(vw * 0.48, 560) * Math.min(1, p * 2.2);
            for (const dir of [-1, 1]) {
              for (let f = 0; f < 4; f++) {
                ctx.beginPath();
                ctx.moveTo(0, 10 + f * 12);
                ctx.quadraticCurveTo(dir * wingSpan * 0.52, -140 + f * 48, dir * wingSpan * (1 - f * 0.12), -65 + f * 72);
                ctx.strokeStyle = f === 0 ? 'rgba(255,226,138,' + (env * 0.85).toFixed(3) + ')' : 'rgba(220,10,20,' + (env * 0.78).toFixed(3) + ')';
                ctx.lineWidth = 10 - f * 1.8; ctx.stroke();
              }
            }
            for (let hIdx = -2; hIdx <= 2; hIdx++) {
              const a = -Math.PI / 2 + hIdx * 0.34;
              const hLen = (hIdx === 0 ? 185 : 140) * Math.min(1, p * 2.5);
              ctx.beginPath();
              ctx.moveTo(Math.cos(a - 0.06) * 45, Math.sin(a - 0.06) * 45);
              ctx.lineTo(Math.cos(a) * (45 + hLen), Math.sin(a) * (45 + hLen));
              ctx.lineTo(Math.cos(a + 0.06) * 45, Math.sin(a + 0.06) * 45);
              ctx.closePath();
              ctx.fillStyle = hIdx === 0 ? 'rgba(255,226,138,' + (env * 0.88).toFixed(3) + ')' : 'rgba(255,34,42,' + (env * 0.82).toFixed(3) + ')';
              ctx.fill();
            }
            ctx.fillStyle = 'rgba(196,0,2,' + (env * 0.22).toFixed(3) + ')';
            ctx.fillRect(-52 * env, -vh * 0.55, 104 * env, vh * 1.1);
            ctx.beginPath(); ctx.arc(0, 0, 88 + p * 180, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,226,138,' + (env * 0.84).toFixed(3) + ')'; ctx.lineWidth = 4; ctx.stroke();
            ctx.restore();
            for (let b = 0; b < 5; b++) {
              drawJaggedBolt(ctx, cx + (b - 2) * 34, vh, cx + (b - 2) * 52, 0, 26, 10, 'rgba(255,44,48,' + (env * 0.65).toFixed(3) + ')', 2.4);
            }
          } else if (k === 'wizard-king') {
            // 29TH WIZARD KING — Royal Sunlit Gold Rays + Five-Leaf Crown Starburst
            ctx.save(); ctx.translate(cx, cy);
            for (let i = 0; i < 48; i++) {
              const ang = (i / 48) * Math.PI * 2 + p * 0.35;
              const hw = i % 4 === 0 ? 0.026 : 0.008;
              ctx.beginPath(); ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(ang - hw) * maxR * 1.15, Math.sin(ang - hw) * maxR * 1.15);
              ctx.lineTo(Math.cos(ang + hw) * maxR * 1.15, Math.sin(ang + hw) * maxR * 1.15);
              ctx.closePath();
              ctx.fillStyle = i % 6 === 0
                ? 'rgba(255,232,148,' + (env * 0.42).toFixed(3) + ')'
                : (i % 6 === 3 ? 'rgba(196,0,2,' + (env * 0.30).toFixed(3) + ')' : 'rgba(255,248,220,' + (env * 0.14).toFixed(3) + ')');
              ctx.fill();
            }
            const rCrown = Math.min(vw, vh) * (0.24 + p * 0.22);
            ctx.beginPath(); ctx.arc(0, 0, rCrown, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,236,162,' + (env * 0.90).toFixed(3) + ')'; ctx.lineWidth = 4; ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, rCrown * 0.84, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(210,16,24,' + (env * 0.78).toFixed(3) + ')'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.restore();
            drawClover5(ctx, cx, cy, Math.min(vw, vh) * (0.14 + p * 0.12), p * 0.9, 'rgba(244,208,98,' + (env * 0.36).toFixed(3) + ')', 'rgba(255,244,196,' + (env * 0.92).toFixed(3) + ')', 2.8);
          } else if (k === 'divider') {
            // BLACK DIVIDER — Colossal Sweeping Broadsword Crescent Arc
            const sweep = Math.min(1, p * 1.85);
            const rArc = Math.min(vw, vh) * 0.48;
            const a0 = Math.PI * 0.85, a1 = a0 - sweep * Math.PI * 1.25;
            ctx.save(); ctx.translate(cx, cy + vh * 0.12);
            ctx.beginPath(); ctx.arc(0, 0, rArc, a0, a1, true);
            ctx.strokeStyle = 'rgba(255,28,36,' + (env * 0.86).toFixed(3) + ')'; ctx.lineWidth = 44 * env; ctx.lineCap = 'round'; ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, rArc, a0, a1, true);
            ctx.strokeStyle = 'rgba(7,4,6,' + (env * 0.96).toFixed(3) + ')'; ctx.lineWidth = 28 * env; ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, rArc + 10, a0, a1, true);
            ctx.strokeStyle = 'rgba(255,242,196,' + (env * 0.92).toFixed(3) + ')'; ctx.lineWidth = 4 * env; ctx.stroke();
            ctx.restore();
            for (let i = 0; i < 32; i++) {
              const d = pts[i], dist = d.spd * Math.pow(p, 0.78);
              ctx.fillStyle = i % 2 === 0 ? 'rgba(220,16,24,' + (env * 0.85).toFixed(3) + ')' : 'rgba(244,214,124,' + (env * 0.85).toFixed(3) + ')';
              ctx.fillRect(cx + Math.cos(d.a) * dist, cy + Math.sin(d.a) * dist, d.sz * 1.8, d.sz * 0.9);
            }
          } else {
            // DEVIL UNION (UNITE!) — Radial Manga Speedlines + Twin Crimson X-Cleave + Five-Leaf Crest
            ctx.save(); ctx.translate(cx, cy);
            for (let i = 0; i < 64; i++) {
              const ang = (i / 64) * Math.PI * 2 + p * 0.12;
              const r0 = maxR * (0.28 + (i % 4) * 0.07);
              const hw = (i % 6 === 0) ? 0.011 : 0.0045;
              ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
              ctx.lineTo(Math.cos(ang - hw) * maxR * 1.15, Math.sin(ang - hw) * maxR * 1.15);
              ctx.lineTo(Math.cos(ang + hw) * maxR * 1.15, Math.sin(ang + hw) * maxR * 1.15);
              ctx.closePath();
              ctx.fillStyle = i % 5 === 0 ? 'rgba(244,214,124,' + (env * 0.44).toFixed(3) + ')' : (i % 2 === 0 ? 'rgba(196,0,2,' + (env * 0.50).toFixed(3) + ')' : 'rgba(255,244,230,' + (env * 0.16).toFixed(3) + ')');
              ctx.fill();
            }
            // Twin X-cleave ink arcs matching the crossed real swords
            for (const ang of [-0.36, 0.36]) {
              ctx.save(); ctx.rotate(ang);
              const wBar = Math.max(8, 28 * env);
              ctx.fillStyle = 'rgba(210,12,20,' + (env * 0.78).toFixed(3) + ')';
              ctx.fillRect(-maxR, -wBar * 0.5, maxR * 2, wBar);
              ctx.fillStyle = 'rgba(255,240,186,' + (env * 0.92).toFixed(3) + ')';
              ctx.fillRect(-maxR, -2, maxR * 2, 4);
              ctx.restore();
            }
            ctx.restore();
            drawClover5(ctx, cx, cy, Math.min(vw, vh) * (0.14 + p * 0.14), p * 1.1, 'rgba(12,4,6,' + (env * 0.42).toFixed(3) + ')', 'rgba(255,44,48,' + (env * 0.88).toFixed(3) + ')', 2.8);
            for (let i = 0; i < 36; i++) {
              const d = pts[i], dist = d.spd * Math.pow(p, 0.74);
              ctx.save(); ctx.translate(cx + Math.cos(d.a) * dist, cy + Math.sin(d.a) * dist); ctx.rotate(d.a);
              ctx.beginPath(); ctx.ellipse(0, 0, d.sz * (2.2 - p), d.sz * 0.62, 0, 0, Math.PI * 2);
              ctx.fillStyle = d.col === 'gold' ? 'rgba(244,214,124,' + (env * 0.88).toFixed(3) + ')' : (d.col === 'red' ? 'rgba(220,16,24,' + (env * 0.88).toFixed(3) + ')' : 'rgba(8,5,7,' + (env * 0.88).toFixed(3) + ')');
              ctx.fill(); ctx.restore();
            }
          }

          if (p < 1) slashRaf = requestAnimationFrame(drawFrame);
          else ctx.clearRect(0, 0, vw, vh);
        };
        slashRaf = requestAnimationFrame(drawFrame);
      }
    }

    // Splash-Art Entrance VFX (Hero Artwork + Form Stage + Ambient Embers & Arcs)
    let heroBurst = null, formBurstRaf = 0;

    function triggerSheenAndPop(sheenId, imgId) {
      if (reducedMotion()) return;
      if (sheenId) {
        const sh = byId(sheenId);
        if (sh && sh.classList) { sh.classList.remove('is-sweep'); void sh.offsetWidth; sh.classList.add('is-sweep'); }
      }
      const im = byId(imgId);
      if (im && im.classList) { im.classList.remove('bc-splash-burst-img'); void im.offsetWidth; im.classList.add('bc-splash-burst-img'); }
    }

    function createLocalBurst(w, h2, kind) {
      const cx = w * 0.5, cy = h2 * 0.5;
      return {
        kind: kind || 'unite', t0: performance.now ? performance.now() : Date.now(), dur: 1650,
        sparks: Array.from({ length: 24 }, () => {
          const a = Math.random() * Math.PI * 2, sp = 110 + Math.random() * 290;
          return { x: cx + (Math.random() - 0.5) * w * 0.24, y: cy + (Math.random() - 0.5) * h2 * 0.22, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.5 + Math.random() * 2.8, col: Math.random() > 0.68 ? '#ffd878' : (Math.random() > 0.22 ? '#ff2a2e' : '#ffffff') };
        })
      };
    }

    function renderLocalBurst(ctx, w, h2, b, now) {
      const el = now - b.t0; if (el >= b.dur) return false;
      const p = el / b.dur, fade = Math.max(0, 1 - Math.pow(p, 1.4)), cx = w * 0.5, cy = h2 * 0.5, dt = el / 1000;
      drawFiveLeafClover(ctx, cx, cy, Math.min(w, h2) * (0.14 + p * 0.24), dt * 2.2, fade * 0.34, '#ff3438', null);
      ctx.save(); ctx.strokeStyle = 'rgba(196,0,2,' + (fade * 0.62).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, 3.5 * fade);
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h2) * (0.08 + p * 0.50), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      drawBladeCleave(ctx, cx, cy, b.kind === 'equinox' ? 0.42 : -0.48, Math.hypot(w, h2) * 0.96, Math.min(1, p * 3.4), 6.5, fade * 0.85, b.kind === 'divider');
      if (b.kind === 'unite' || b.kind === 'equinox') drawBladeCleave(ctx, cx, cy, 0.52, Math.hypot(w, h2) * 0.84, Math.min(1, Math.max(0, p - 0.08) * 3.2), 4.5, fade * 0.72, true);
      if (p < 0.62) {
        const rng = makePrng(Math.floor(el / 48) * 2657 + 19);
        for (let i = 0; i < 3; i++) {
          const a = rng() * Math.PI * 2, r = Math.min(w, h2) * (0.28 + rng() * 0.26);
          drawAntiMagicBolt(ctx, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 18, 1.5, (1 - p / 0.62) * 0.78, rng, false);
        }
      }
      for (const s of b.sparks) drawAntiMagicSpark(ctx, s.x + s.vx * dt, s.y + s.vy * dt + 45 * dt * dt, s.r, dt * 8, s.col, fade);
      return true;
    }

    function burstSplashFx(target, kind) {
      if (reducedMotion()) return;
      if (target === 'hero') {
        triggerSheenAndPop('bc-hero-sheen', 'bc-hero-img');
        const c = byId('bc-hero-canvas');
        if (c) { heroBurst = createLocalBurst(c.width || 480, c.height || 420, kind || 'unite'); startHeroEmbers(); }
        return;
      }
      if (target === 'form') {
        triggerSheenAndPop('bc-form-sheen', 'bc-form-img');
        const c = byId('bc-form-fx-canvas');
        if (!c || typeof c.getContext !== 'function' || typeof requestAnimationFrame !== 'function') return;
        const ctx = c.getContext('2d'); if (!ctx) return;
        const r = c.getBoundingClientRect ? c.getBoundingClientRect() : null;
        const w = c.width = (r && r.width) ? Math.round(r.width) : 520;
        const h2 = c.height = (r && r.height) ? Math.round(r.height) : 340;
        const b = createLocalBurst(w, h2, kind || 'unite');
        if (formBurstRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(formBurstRaf);
        const step = (now) => {
          ctx.clearRect(0, 0, w, h2);
          if (renderLocalBurst(ctx, w, h2, b, now || Date.now())) formBurstRaf = requestAnimationFrame(step);
          else { ctx.clearRect(0, 0, w, h2); formBurstRaf = 0; }
        };
        formBurstRaf = requestAnimationFrame(step);
        return;
      }
      if (target === 'chara') triggerSheenAndPop('', 'bc-detail-img');
    }

    let heroRaf = 0;
    function startHeroEmbers() {
      if (heroRaf || reducedMotion()) return;
      const canvas = byId('bc-hero-canvas');
      if (!canvas || typeof canvas.getContext !== 'function') return;
      const ctx = canvas.getContext('2d'); if (!ctx) return;
      const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      canvas.width = (r && r.width) ? Math.round(r.width) : 480;
      canvas.height = (r && r.height) ? Math.round(r.height) : 420;
      const embers = Array.from({ length: 28 }, () => ({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1.1 + Math.random() * 2.5,
        vy: -(0.35 + Math.random() * 1.05), vx: (Math.random() - 0.5) * 0.42,
        a: 0.22 + Math.random() * 0.58, gold: Math.random() > 0.76, rot: Math.random() * Math.PI
      }));
      let nextArcAt = (performance.now ? performance.now() : Date.now()) + 1200, arcSeed = 1;
      const tick = (nowTs) => {
        if (pageEl.classList.contains('spa-hidden')) { heroRaf = 0; return; }
        if (window.__giArcadePaused) {
          if (typeof requestAnimationFrame === 'function') heroRaf = requestAnimationFrame(tick);
          return;
        }
        const now = nowTs || (performance.now ? performance.now() : Date.now());
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const e of embers) {
          e.y += e.vy; e.x += e.vx + Math.sin(e.y * 0.018) * 0.24; e.rot += 0.03;
          if (e.y < -12) { e.y = canvas.height + 8; e.x = Math.random() * canvas.width; }
          drawAntiMagicSpark(ctx, e.x, e.y, e.r, e.rot, e.gold ? '#d8b34c' : '#da1014', e.a);
        }
        if (now >= nextArcAt && now <= nextArcAt + 130) {
          const ar = makePrng(arcSeed * 4099);
          const ax = canvas.width * (0.28 + ar() * 0.44), ay = canvas.height * (0.22 + ar() * 0.52), ang = ar() * Math.PI * 2, al = 48 + ar() * 64;
          drawAntiMagicBolt(ctx, ax, ay, ax + Math.cos(ang) * al, ay + Math.sin(ang) * al, 14, 1.1, 0.34, ar, false);
        } else if (now > nextArcAt + 130) { nextArcAt = now + 1700 + Math.random() * 2400; arcSeed++; }
        if (heroBurst && !renderLocalBurst(ctx, canvas.width, canvas.height, heroBurst, now)) heroBurst = null;
        if (typeof requestAnimationFrame === 'function') heroRaf = requestAnimationFrame(tick);
      };
      if (typeof requestAnimationFrame === 'function') heroRaf = requestAnimationFrame(tick);
    }
    window.__giOnAstaEnter = () => { warmAstaAudio(); startHeroEmbers(); if (!loaderActive) burstSplashFx('hero', 'unite'); };

    // Lightweight dry JP battle clip helper (plays real Gakuto Kajiwara .wav without covering hero arch or mini-game!)
    let activeDryClip = null;
    function playDryAstaClip(poolId) {
      if (!isSfxOn() || typeof Audio === 'undefined') return;
      try {
        if (activeDryClip) { activeDryClip.pause(); activeDryClip.currentTime = 0; activeDryClip = null; }
        const url = pickFromAstaPool(poolId || 'asta-unite') || (BC_ASTA_POOLS['asta-unite'] && BC_ASTA_POOLS['asta-unite'][0]);
        if (!url) return;
        const a = new Audio(url);
        a.volume = 0.78;
        activeDryClip = a;
        activeAstaAudios.add(a);
        const cleanupDry = () => {
          activeAstaAudios.delete(a);
          if (activeDryClip === a) activeDryClip = null;
        };
        a.addEventListener('ended', cleanupDry, { once: true });
        a.addEventListener('error', cleanupDry, { once: true });
        const p = a.play();
        if (p && p.catch) p.catch(cleanupDry);
      } catch {}
    }
    window.__giAstaPlayDryClip = playDryAstaClip;

    // Switchers (Visual: ONLY Asta, Liebe & dramatic UNITE! Devil Union Merge sequence!)
    let uniteTimers = [];
    let isMerging = false;
    function clearUniteTimers() {
      uniteTimers.forEach((t) => clearTimeout(t));
      uniteTimers = [];
      isMerging = false;
      const st = byId('bc-unite-stage');
      if (st) {
        st.hidden = true;
        st.classList.remove('is-running', 'is-phase-1', 'is-phase-2', 'is-phase-3', 'is-fadeout');
      }
      const art = document.querySelector('#asta .bc-hero__art');
      if (art) art.classList.remove('is-merging');
    }
    function syncUniteBtn(isUnited) {
      const btn = byId('bc-unite-merge-btn');
      if (!btn) return;
      btn.classList.toggle('is-active', Boolean(isUnited));
      btn.setAttribute('aria-pressed', String(Boolean(isUnited)));
      const lbl = btn.querySelector('.bc-unite-pill__txt');
      if (lbl) lbl.textContent = isUnited ? 'SPLIT' : 'UNITE!';
      btn.title = isUnited ? 'Release Devil Union back to Asta' : 'Merge Asta & Liebe into Devil Union (Unite!)';
    }
    function applyVisualInstant(key) {
      const v = BC_VISUALS[key] || BC_VISUALS.asta;
      currentVis = key;
      const img = byId('bc-hero-img'), cap = byId('bc-art-caption');
      const art = document.querySelector('#asta .bc-hero__art');
      if (art) art.classList.toggle('is-united', Boolean(v.unite));
      if (img) {
        img.setAttribute('data-bc-fallback', v.fallback);
        img.src = v.src;
        img.classList.toggle('is-poster', Boolean(v.poster));
        img.classList.toggle('is-unite-art', Boolean(v.unite));
        img.classList.remove('is-swapping');
      }
      if (cap) cap.innerHTML = '<span>' + v.tag + '</span><em>' + v.cap + '</em>';
      document.querySelectorAll('[data-bc-vis]').forEach((b) => {
        const on = b.getAttribute('data-bc-vis') === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      syncUniteBtn(Boolean(v.unite));
    }
    function triggerUniteMerge() {
      if (isMerging) return;
      if (currentVis === 'unite') {
        // Crisp de-fusion back to Asta!
        clearUniteTimers();
        selectVisual('asta');
        return;
      }
      clearUniteTimers();
      const stage = byId('bc-unite-stage');
      const art = document.querySelector('#asta .bc-hero__art');
      const img = byId('bc-hero-img');
      const rm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      BlackCloverSFX.swordDraw();
      playDryAstaClip('asta-unite');
      if (!stage || rm) {
        applyVisualInstant('unite');
        burstSplashFx('hero', 'unite');
        return;
      }
      isMerging = true;
      if (art) art.classList.add('is-merging');
      // Preload Devil Union target frame immediately during Phase 1
      try { const pre = new Image(); pre.referrerPolicy = 'no-referrer'; pre.src = BC_VISUALS.unite.src; } catch {}
      stage.hidden = false;
      stage.classList.remove('is-phase-1', 'is-phase-2', 'is-phase-3', 'is-fadeout');
      void stage.offsetWidth;
      stage.classList.add('is-running', 'is-phase-1');
      if (img) img.classList.add('is-swapping');
      burstSplashFx('hero', 'unite');

      // Phase 2: Asta & Liebe collide at center w/ spinning 5-leaf seal & X-slash
      uniteTimers.push(setTimeout(() => {
        stage.classList.add('is-phase-2');
        try { BlackCloverSFX.grimoireTick(); } catch {}
      }, 420));

      // Phase 3: White-crimson impact strobe -> swap directly into Devil Union Asta!
      uniteTimers.push(setTimeout(() => {
        stage.classList.add('is-phase-3');
        applyVisualInstant('unite');
        burstSplashFx('hero', 'true-union');
      }, 780));

      // Phase 4: Dissolve merge veil revealing united Devil Union portrait!
      uniteTimers.push(setTimeout(() => {
        stage.classList.add('is-fadeout');
        if (art) art.classList.remove('is-merging');
      }, 980));

      uniteTimers.push(setTimeout(() => {
        clearUniteTimers();
      }, 1380));
    }
    function selectVisual(key) {
      if (key === 'unite') { triggerUniteMerge(); return; }
      const v = BC_VISUALS[key]; if (!v) return;
      clearUniteTimers();
      currentVis = key;
      const img = byId('bc-hero-img'), cap = byId('bc-art-caption');
      const art = document.querySelector('#asta .bc-hero__art');
      if (art) art.classList.remove('is-united');
      syncUniteBtn(false);
      BlackCloverSFX.swordDraw();
      if (img) {
        img.classList.add('is-swapping'); img.setAttribute('data-bc-fallback', v.fallback);
        setTimeout(() => {
          img.src = v.src;
          img.classList.toggle('is-poster', Boolean(v.poster));
          img.classList.remove('is-unite-art', 'is-swapping');
          burstSplashFx('hero', key === 'liebe' ? 'divider' : 'unite');
        }, 85);
      }
      if (cap) cap.innerHTML = '<span>' + v.tag + '</span><em>' + v.cap + '</em>';
      document.querySelectorAll('[data-bc-vis]').forEach((b) => { const on = b.getAttribute('data-bc-vis') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    }

    function filterVoices(cat) {
      document.querySelectorAll('[data-bc-vofilter]').forEach((b) => { const on = b.getAttribute('data-bc-vofilter') === cat; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
      document.querySelectorAll('#bc-vo-list .bc-vo-item').forEach((item) => {
        const cats = (item.getAttribute('data-bc-lang-cat') || '').trim().split(/\s+/);
        item.hidden = cat !== 'all' && !cats.includes(cat);
      });
    }

    function setVoLang(lang) {
      voLangPref = 'jp';
      pageEl.setAttribute('data-vo-lang', 'jp');
      const btn = byId('bc-vo-lang-btn'); if (btn) btn.textContent = 'VO: ' + voLangPref.toUpperCase();
      try { localStorage.setItem(ASTA_VO_LANG_KEY, voLangPref); } catch {}
    }

    function selectChara(key) {
      const c = BC_CHARAS[key]; if (!c) return;
      currentChara = key;
      BlackCloverSFX.grimoireTick();
      const img = byId('bc-detail-img'); if (img) { img.setAttribute('data-bc-fallback', c.fallback); img.src = c.img; }
      burstSplashFx('chara', 'unite');
      const nm = byId('bc-detail-name'); if (nm) nm.innerHTML = c.nameHtml;
      const cv = byId('bc-detail-cv'); if (cv) cv.textContent = c.cv;
      const bio = byId('bc-detail-bio'); if (bio) bio.textContent = c.bio;
      const tag = byId('bc-detail-tag'); if (tag) tag.textContent = c.tag;
      const meta = byId('bc-detail-meta'); if (meta) meta.innerHTML = c.meta.map(([k, val]) => '<div><dt>' + k + '</dt><dd>' + val + '</dd></div>').join('');
      const stats = byId('bc-detail-stats');
      if (stats) stats.innerHTML = c.stats.map(([lbl, txt, w, cls]) => '<div class="bc-meter"><small>' + lbl + '</small><div class="bc-meter__track"><i class="bc-meter__fill ' + (cls || '') + '" style="width:' + w + '"></i></div><span>' + txt + '</span></div>').join('');
      const dBtn = byId('bc-detail-voice-btn');
      if (dBtn) { dBtn.setAttribute('data-target-vo', c.voId); dBtn.textContent = key === 'liebe' ? 'Play Liebe Resonance' : 'Play Asta Voice'; }
      document.querySelectorAll('[data-bc-chara]').forEach((b) => { const on = b.getAttribute('data-bc-chara') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    }

    function selectForm(key, withFx) {
      const f = BC_FORMS[key]; if (!f) return;
      currentForm = key;
      pageEl.setAttribute('data-form', key);
      const badge = byId('bc-form-badge'); if (badge) badge.textContent = f.badge;
      const img = byId('bc-form-img');
      if (img) {
        img.classList.add('is-swapping'); img.setAttribute('data-bc-fallback', f.fallback); img.alt = 'Asta — ' + f.title;
        setTimeout(() => { img.src = f.img; img.classList.remove('is-swapping'); burstSplashFx('form', f.fx); }, 85);
      }
      const src = byId('bc-form-src'); if (src) src.innerHTML = f.src;
      const sub = byId('bc-form-sub'); if (sub) sub.textContent = f.sub;
      const title = byId('bc-form-title'); if (title) title.textContent = f.title;
      const desc = byId('bc-form-desc'); if (desc) desc.textContent = f.desc;
      const specs = byId('bc-form-specs'); if (specs) specs.innerHTML = f.specs.map(([k, val]) => '<div><dt>' + k + '</dt><dd>' + val + '</dd></div>').join('');
      const feats = byId('bc-form-feats'); if (feats) feats.innerHTML = f.feats.map((t) => '<li>' + t + '</li>').join('');
      const fxBtn = byId('bc-form-fx-btn'); if (fxBtn) fxBtn.setAttribute('data-bc-fx', f.fx);
      document.querySelectorAll('[data-bc-form]').forEach((b) => { const on = b.getAttribute('data-bc-form') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
      if (withFx) {
        triggerSlashFx(f.fx, false);
      } else {
        BlackCloverSFX.swordDraw();
      }
    }

    // Privacy-enhanced YouTube modal
    const modal = byId('bc-video-modal'), modalFrame = byId('bc-modal-frame'), modalTitle = byId('bc-modal-title');
    const modalMirrorsEl = byId('bc-modal-mirrors'), modalDomainBtn = byId('bc-modal-domain-btn');
    const UNITE_DEFAULT_MIRRORS = [
      { id: 'dlHrKzAVlRI', label: 'Official JP (Global)' },
      { id: '1954SBWfcW0', label: 'Ep. 3 Union Clip' },
      { id: '3g_T3ymRKxo', label: 'S2 Main Trailer' },
      { id: 'O7HWRRzKID8', label: 'Crunchyroll (Regional)' }
    ];
    let modalUseNoCookie = true;
    let modalActiveId = '';
    let modalActiveTitle = '';
    let modalMirrorList = [];

    function renderModalEmbed(ytId, title) {
      if (!modalFrame || !/^[A-Za-z0-9_-]{6,20}$/.test(ytId)) return;
      modalActiveId = ytId;
      const host = modalUseNoCookie ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
      modalFrame.innerHTML = '<iframe src="' + host + '/embed/' + ytId + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' +
        String(title || 'Black Clover Official Clip').replace(/"/g, '&quot;') +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      if (modalMirrorsEl) {
        modalMirrorsEl.innerHTML = '';
        const lbl = document.createElement('span');
        lbl.className = 'bc-modal__mirrors-lbl';
        lbl.textContent = 'Source:';
        modalMirrorsEl.appendChild(lbl);
        modalMirrorList.forEach((m) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'bc-modal__mbtn' + (m.id === ytId ? ' is-active' : '');
          btn.textContent = m.label;
          btn.addEventListener('click', () => renderModalEmbed(m.id, modalActiveTitle));
          modalMirrorsEl.appendChild(btn);
        });
        const ext = document.createElement('a');
        ext.className = 'bc-modal__ytlink';
        ext.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(ytId);
        ext.target = '_blank';
        ext.rel = 'noopener noreferrer';
        ext.textContent = 'Open on YouTube ↗';
        modalMirrorsEl.appendChild(ext);
      }
      if (modalDomainBtn) modalDomainBtn.textContent = modalUseNoCookie ? 'Mode: No-Cookie' : 'Mode: Standard YT';
    }
    if (modalDomainBtn) {
      modalDomainBtn.addEventListener('click', () => {
        modalUseNoCookie = !modalUseNoCookie;
        if (modalActiveId && modal && !modal.hidden) renderModalEmbed(modalActiveId, modalActiveTitle);
      });
    }
    function openVideoModal(ytId, title, mirrors) {
      if (!modal || !modalFrame || !/^[A-Za-z0-9_-]{6,20}$/.test(ytId)) return;
      stopAstaAudio(true);
      if (typeof window.__giStopPaimonAudio === 'function') { try { window.__giStopPaimonAudio(true); } catch {} }
      if (typeof window.__giStopSkirkAudio === 'function') { try { window.__giStopSkirkAudio(); } catch {} }
      if (typeof window.__giStopDonToliverAudio === 'function') { try { window.__giStopDonToliverAudio(); } catch {} }
      modalActiveTitle = title || 'Black Clover · Official Clip';
      if (modalTitle) modalTitle.textContent = modalActiveTitle;
      if (Array.isArray(mirrors) && mirrors.length) {
        modalMirrorList = mirrors.filter((m) => m && /^[A-Za-z0-9_-]{6,20}$/.test(m.id));
      } else {
        modalMirrorList = [{ id: ytId, label: 'Primary (Global)' }, { id: '3g_T3ymRKxo', label: 'S2 Trailer' }];
      }
      if (!modalMirrorList.some((m) => m.id === ytId)) {
        modalMirrorList.unshift({ id: ytId, label: 'Primary' });
      }
      renderModalEmbed(ytId, modalActiveTitle);
      modal.hidden = false;
    }
    function closeVideoModal() { if (!modal || !modalFrame) return; modal.hidden = true; modalFrame.innerHTML = ''; }
    const modalClose = byId('bc-modal-close');
    if (modalClose) modalClose.addEventListener('click', closeVideoModal);
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeVideoModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) closeVideoModal(); });

    // Pre-warm audio on pointerenter
    const ptabAsta = byId('ptab-asta');
    if (ptabAsta) ptabAsta.addEventListener('pointerenter', warmAstaAudio, { once: true });
    pageEl.addEventListener('pointerenter', warmAstaAudio, { once: true });

    // Bind UI listeners
    document.querySelectorAll('[data-bc-vis]').forEach((b) => b.addEventListener('click', () => selectVisual(b.getAttribute('data-bc-vis'))));
    document.querySelectorAll('[data-bc-vofilter]').forEach((b) => b.addEventListener('click', () => { BlackCloverSFX.grimoireTick(); filterVoices(b.getAttribute('data-bc-vofilter')); }));
    document.querySelectorAll('[data-bc-chara]').forEach((b) => b.addEventListener('click', () => selectChara(b.getAttribute('data-bc-chara'))));
    document.querySelectorAll('[data-bc-form]').forEach((b) => b.addEventListener('click', () => selectForm(b.getAttribute('data-bc-form'), true)));
    document.querySelectorAll('[data-bc-form-next]').forEach((b) => b.addEventListener('click', () => selectForm(FORM_ORDER[(FORM_ORDER.indexOf(currentForm) + 1) % FORM_ORDER.length], true)));
    document.querySelectorAll('[data-bc-fx]').forEach((b) => b.addEventListener('click', () => triggerSlashFx(b.getAttribute('data-bc-fx'), false)));
    document.querySelectorAll('[data-bc-vo]').forEach((b) => b.addEventListener('click', () => playAstaVoice(b.getAttribute('data-bc-vo'), b)));
    document.querySelectorAll('[data-bc-yt]').forEach((b) => b.addEventListener('click', () => {
      let mirrors = null;
      const rawM = b.getAttribute('data-bc-mirrors');
      if (rawM) { try { mirrors = JSON.parse(rawM); } catch {} }
      openVideoModal(b.getAttribute('data-bc-yt'), b.getAttribute('data-bc-yt-title'), mirrors);
    }));
    document.querySelectorAll('[data-bc-sfx]').forEach((b) => b.addEventListener('click', () => {
      stopAstaSfxLayers();
      BlackCloverSFX.play(b.getAttribute('data-bc-sfx'));
      b.classList.remove('is-hit'); void b.offsetWidth; b.classList.add('is-hit');
      setTimeout(() => b.classList.remove('is-hit'), 260);
    }));

    const voLangBtn = byId('bc-vo-lang-btn');
    if (voLangBtn) {
      voLangBtn.textContent = 'VO: ' + voLangPref.toUpperCase();
      voLangBtn.addEventListener('click', () => { BlackCloverSFX.grimoireTick(); const next = voLangPref === 'en' ? 'jp' : 'en'; setVoLang(next); filterVoices(next); });
    }
    const dVoiceBtn = byId('bc-detail-voice-btn');
    if (dVoiceBtn) dVoiceBtn.addEventListener('click', () => playAstaVoice(dVoiceBtn.getAttribute('data-target-vo') || 'asta-madada'));
    ['bc-replay-loader-btn', 'bc-detail-loader-btn'].forEach((id) => { const btn = byId(id); if (btn) btn.addEventListener('click', () => playAstaLoader(null)); });
    const stopAllBtn = byId('bc-stop-all-vo'); if (stopAllBtn) stopAllBtn.addEventListener('click', () => stopAstaAudio(true));
    const toastClose = byId('asta-toast-close'); if (toastClose) toastClose.addEventListener('click', () => stopAstaAudio(true));
    const toastReplay = byId('asta-toast-replay'); if (toastReplay) toastReplay.addEventListener('click', () => playAstaVoice(lastVoiceId || 'asta-madada'));

    const liebeFile = byId('bc-liebe-file-input'), liebeNote = byId('bc-liebe-file-note');
    const saveUniteBtn = byId('bc-save-unite-btn');
    const saveLiebeBtn = byId('bc-save-liebe-btn');
    const clearVoBtn = byId('bc-clear-vo-btn');
    if (saveUniteBtn && liebeFile) {
      saveUniteBtn.addEventListener('click', () => { pendingUploadSlot = 'unite'; liebeFile.value = ''; liebeFile.click(); });
    }
    if (saveLiebeBtn && liebeFile) {
      saveLiebeBtn.addEventListener('click', () => { pendingUploadSlot = 'liebe'; liebeFile.value = ''; liebeFile.click(); });
    }
    if (clearVoBtn) {
      clearVoBtn.addEventListener('click', async () => {
        const ok = (window.__appDialog && typeof window.__appDialog.confirm === 'function')
          ? await window.__appDialog.confirm('Clear your locally saved “Unite!” and Liebe .mp3 voice clips from browser storage?', { title: 'Clear Saved Voice Clips', okText: 'Clear Clips', cancelText: 'Keep' })
          : true;
        if (!ok) return;
        stopAstaAudio(true);
        await clearBcAudioSlots();
        if (liebeNote) liebeNote.textContent = 'Cleared saved clips. Drop exact spoken “Unite!” or Liebe .mp3 anytime:';
      });
    }
    const toastLoadMp3 = byId('asta-toast-load-mp3');
    if (toastLoadMp3 && liebeFile) {
      toastLoadMp3.addEventListener('click', () => {
        pendingUploadSlot = toastLoadMp3.getAttribute('data-slot') === 'liebe' ? 'liebe' : 'unite';
        liebeFile.click();
      });
    }
    if (liebeFile) {
      liebeFile.addEventListener('change', () => {
        const f = liebeFile.files && liebeFile.files[0];
        if (!f || typeof URL === 'undefined' || !URL.createObjectURL) return;
        const slot = pendingUploadSlot === 'unite' ? 'unite' : 'liebe';
        pendingUploadSlot = 'liebe';
        if (customAudioUrls[slot]) { try { URL.revokeObjectURL(customAudioUrls[slot]); } catch {} }
        const url = URL.createObjectURL(f);
        customAudioUrls[slot] = url;
        if (slot === 'liebe') customAudioUrl = url;
        saveBcAudioSlot(slot, f);
        if (liebeNote) liebeNote.textContent = 'Saved locally (' + slot + '): ' + f.name + ' · persisted in browser IndexedDB (never uploaded)';
        playAstaVoice(slot === 'unite' ? 'asta-unite' : 'liebe-fifth');
        try { liebeFile.value = ''; } catch {}
      });
    }
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('beforeunload', () => {
        if (customAudioUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) { try { URL.revokeObjectURL(customAudioUrl); } catch {} }
      });
    }

    window.__giAstaApi = {
      triggerUniteMerge,
      getState: () => ({
        voLang: voLangPref, visual: currentVis, chara: currentChara, form: currentForm,
        loaderActive, activeVoices: activeAstaAudios.size, activeSfx: activeAstaSfxAudios.size,
        lastVoiceId, formCount: FORM_ORDER.length, hasCustomAudio: Boolean(customAudioUrl)
      }),
      selectVisual, filterVoices, setVoLang, selectChara, selectForm,
      triggerSlashFx, burstSplashFx, playAstaVoice,
      replayLastVoice: () => playAstaVoice(lastVoiceId || 'asta-madada'),
      stopAstaAudio, playAstaLoader, openVideoModal, closeVideoModal,
      sfx: BlackCloverSFX
    };
  })();


  /* ========================================================================
     PR #41 Global Chrome Controller:
     - Per-page html[data-page], dynamic website-identity SVG favicon & badge
     - Custom in-page dialog (window.__appDialog: alert / confirm / prompt)
     - Custom floating tooltip (#site-custom-tip) replacing OS title="" popups
     ======================================================================== */
