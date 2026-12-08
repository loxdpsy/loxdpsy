/* js/nitrous/p24.js — studio kit, part 1: DJ booth + desk electronics
   SPLIT PART 24 — appended AFTER p22's closing IIFE, like p23, so nothing
   here can break the interior of the closure.

   Why these are built in code: the CC0 packs in assets/models/props/ are
   furniture only (tables, chairs, shelves). There is no CC0 GLB of a DJ deck,
   a laptop, a reference monitor or a pair of headphones, and the user asked
   for those specific objects rather than more chairs. So they are modelled
   here out of real geometry (lathed platters, bevelled lids, torus cushions)
   with canvas-drawn textures for the parts that carry the eye: the deck
   waveform, the keyboard, the screen contents.

   If a GLB ever lands at assets/models/props/<id>.glb, p23 loads it first and
   these builders are never called. They are the fallback, not the ceiling.

   Units: metres, +Y up, front faces +Z, origin at the object's floor centre.
*/
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  /* ── canvas helpers ───────────────────────────────────────────────────
   * Every texture is drawn at boot from a 2D canvas: no extra downloads, and
   * they can be regenerated at any resolution. */
  function canvas(THREE, w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return { cv, ctx: cv.getContext('2d') };
  }

  function tex(THREE, w, h, draw, srgb) {
    const c = canvas(THREE, w, h);
    draw(c.ctx, w, h);
    const t = new THREE.CanvasTexture(c.cv);
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Waveform + fader graphic for the deck's little OLED. */
  function deckScreenTex(THREE) {
    return tex(THREE, 256, 128, (g, w, h) => {
      g.fillStyle = '#06090c'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(120,200,230,0.28)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x < w; x++) {
        const y = h * 0.5 + Math.sin(x * 0.11) * 22 * Math.sin(x * 0.031) + Math.sin(x * 0.53) * 5;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#cfefff'; g.font = '700 20px ui-monospace, monospace';
      g.fillText('124.0', 12, 26);
      g.fillStyle = '#6f8b96'; g.font = '600 12px ui-monospace, monospace';
      g.fillText('BPM  PHASE 2/4', 12, 44);
      g.fillStyle = '#ff4d5e'; g.fillRect(w - 34, 14, 8, 8);
      g.fillStyle = '#4ce08a'; g.fillRect(w - 20, 14, 8, 8);
    }, true);
  }

  /* Laptop lid: a telemetry terminal, because that is what is actually on a
     race engineer's screen. */
  function laptopScreenTex(THREE) {
    return tex(THREE, 512, 320, (g, w, h) => {
      g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#121a22'; g.fillRect(0, 0, w, 26);
      g.fillStyle = '#5f7b8c'; g.font = '600 13px ui-monospace, monospace';
      g.fillText('919 — stint 04  /  lap 12', 12, 18);
      const rows = [
        ['SPEED', '287 km/h'], ['THROTTLE', '100 %'], ['BRAKE', '0 %'],
        ['ERS', '68 %'], ['FUEL', '14.2 kg'], ['TYRE FL', '94 C']
      ];
      rows.forEach(([k, v], i) => {
        const y = 62 + i * 38;
        g.fillStyle = '#31414d'; g.font = '600 13px ui-monospace, monospace';
        g.fillText(k, 16, y);
        g.fillStyle = i === 1 ? '#4ce08a' : '#9fe4ff';
        g.font = '700 20px ui-monospace, monospace';
        g.fillText(v, 16, y + 20);
      });
      // a small trace panel on the right
      g.fillStyle = '#0e161d'; g.fillRect(240, 40, 256, 150);
      g.strokeStyle = '#2f4a58'; g.strokeRect(240.5, 40.5, 256, 150);
      g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.beginPath();
      for (let x = 0; x < 250; x++) {
        const y = 115 + Math.sin(x * 0.07) * 26 * Math.sin(x * 0.02) - (x > 170 ? (x - 170) * 0.5 : 0);
        x ? g.lineTo(244 + x, y) : g.moveTo(244, y);
      }
      g.stroke();
      g.fillStyle = '#22323d';
      for (let i = 0; i < 6; i++) g.fillRect(240, 206 + i * 10, 40 + ((i * 37) % 160), 5);
    }, true);
  }

  /* Reference monitor: the garage CCTV / build sheet. */
  function monitorScreenTex(THREE) {
    return tex(THREE, 512, 288, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1a222c'); bg.addColorStop(1, '#0a0e12');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8fa6b4'; g.font = '600 12px ui-monospace, monospace';
      g.fillText('BAY 01  ·  CAM 3  ·  NIGHT', 14, 22);
      // floor plan lines
      g.strokeStyle = 'rgba(120,190,220,0.32)'; g.lineWidth = 1.5;
      g.strokeRect(60, 60, 180, 150);
      g.strokeRect(300, 60, 150, 150);
      g.fillStyle = 'rgba(127,227,255,0.10)';
      g.fillRect(60, 60, 180, 150);
      // the car seen from above: a rounded white blob with a wing
      g.fillStyle = '#eef2f5';
      g.beginPath();
      g.ellipse(150, 140, 26, 62, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(126, 196, 48, 10);
      g.fillStyle = '#c3172a';
      g.fillRect(300, 90, 150, 14);
      g.fillStyle = '#9fb3bf'; g.font = '600 11px ui-monospace, monospace';
      g.fillText('SHUTTER  CLOSED', 300, 128);
      g.fillText('DOOR 02  UNLOCKED', 300, 148);
      g.fillStyle = '#ff4d5e'; g.beginPath(); g.arc(478, 20, 5, 0, Math.PI * 2); g.fill();
    }, true);
  }

  /* Keyboard legend — far cheaper and sharper than 60 keycap meshes. */
  function keysTex(THREE) {
    return tex(THREE, 512, 320, (g, w, h) => {
      g.fillStyle = '#23262b'; g.fillRect(0, 0, w, h);
      const cols = 14, rows = 5;
      const cw = w / (cols + 1.2), ch = h / (rows + 3.4);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 8 + c * cw, y = 8 + r * ch;
          g.fillStyle = '#33373d'; g.fillRect(x, y, cw - 5, ch - 5);
          g.fillStyle = '#3f444b'; g.fillRect(x, y, cw - 5, (ch - 5) * 0.4);
        }
      }
      g.fillStyle = '#2b2f34'; g.fillRect(8, 8 + rows * ch + 4, cw * 5, ch - 5);
      g.fillStyle = '#2f333a'; g.fillRect(8 + cw * 5.4, 8 + rows * ch + 4, cw * 4, ch - 5);
    }, true);
  }

  function brushedTex(THREE, base) {
    return tex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = base || '#3a3d42'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const y = Math.random() * h;
        g.strokeStyle = 'rgba(255,255,255,' + (0.015 + Math.random() * 0.05) + ')';
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 1.4); g.stroke();
      }
    });
  }

  /* ── material set, cached so the four builders share instances ──────── */
  let MATS = null;
  function mats(THREE) {
    if (MATS) return MATS;
    const brushed = brushedTex(THREE);
    MATS = {
      deckBody: new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.44, metalness: 0.55, map: brushed }),
      deckTop: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.36, metalness: 0.4 }),
      alu: new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.28, metalness: 0.92 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.62, metalness: 0.3 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.95, metalness: 0.02 }),
      key: new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.55, metalness: 0.25 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xe8e9ea, roughness: 0.42, metalness: 0.12 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd6dade, roughness: 0.16, metalness: 1.0 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xc3172a, roughness: 0.4, metalness: 0.2 }),
      deckScreen: new THREE.MeshStandardMaterial({ map: deckScreenTex(THREE), emissiveMap: deckScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.35 }),
      laptopScreen: new THREE.MeshStandardMaterial({ map: laptopScreenTex(THREE), emissiveMap: laptopScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 }),
      monitorScreen: new THREE.MeshStandardMaterial({ map: monitorScreenTex(THREE), emissiveMap: monitorScreenTex(THREE), emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.3 }),
      keys: new THREE.MeshStandardMaterial({ map: keysTex(THREE), roughness: 0.6, metalness: 0.2 })
    };
    // one shared waveform texture is enough; free the duplicate draw
    MATS.deckScreen.emissiveMap = MATS.deckScreen.map;
    MATS.laptopScreen.emissiveMap = MATS.laptopScreen.map;
    MATS.monitorScreen.emissiveMap = MATS.monitorScreen.map;
    return MATS;
  }

  function mesh(THREE, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    if (x !== undefined) m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* NB: `group.add(mesh(...)).rotation.x = ...` rotates the GROUP and tips the
     whole object over. Rotate the mesh itself, then add it. */
  function addRot(parent, m, rx, ry, rz) {
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    parent.add(m);
    return m;
  }

  /* ── DJ DECK ──────────────────────────────────────────────────────────
   * Two lathed platters, a centre mixer, channel faders and a lit display.
   * The platter is a stack of thin cylinders so it catches the key light the
   * way a real aluminium platter does. */
  function buildDeck(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-djdeck';

    const W = 1.16, D = 0.42, H = 0.062;
    const body = mesh(THREE, new THREE.BoxGeometry(W, H, D), M.deckBody, 0, H / 2, 0);
    g.add(body);
    // bevelled top plate
    g.add(mesh(THREE, new THREE.BoxGeometry(W - 0.03, 0.008, D - 0.03), M.deckTop, 0, H + 0.002, 0));

    // platters at both ends
    [-0.4, 0.4].forEach((px) => {
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.155, 0.155, 0.012, 48), M.alu, px, H + 0.01, 0));
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.148, 0.148, 0.004, 48), M.dark, px, H + 0.017, 0));
      // groove rings
      [0.055, 0.085, 0.115].forEach((r) => {
        addRot(g, mesh(THREE, new THREE.TorusGeometry(r, 0.0018, 6, 40), M.chrome, px, H + 0.019, 0)).rotation.x = Math.PI / 2;
      });
      // centre spindle + jog wheel hub
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.032, 0.032, 0.02, 24), M.chrome, px, H + 0.026, 0));
      addRot(g, mesh(THREE, new THREE.TorusGeometry(0.036, 0.004, 8, 28), M.accent, px, H + 0.03, 0)).rotation.x = Math.PI / 2;
      // start/stop, cue, loop pads along the front edge
      [-0.055, 0, 0.055].forEach((dx, i) => {
        g.add(mesh(THREE, new THREE.BoxGeometry(0.042, 0.006, 0.026), i === 0 ? M.accent : M.key, px + dx, H + 0.011, D / 2 - 0.045));
      });
    });

    // centre mixer: display, trim pots, two channel faders, crossfader
    addRot(g, mesh(THREE, new THREE.PlaneGeometry(0.2, 0.1), M.deckScreen, 0, H + 0.012, -0.055), -Math.PI / 2);
    g.add(mesh(THREE, new THREE.BoxGeometry(0.22, 0.012, 0.108), M.dark, 0, H + 0.006, -0.055));
    [-0.07, 0.07].forEach((px) => {
      // channel fader slot + cap
      g.add(mesh(THREE, new THREE.BoxGeometry(0.012, 0.004, 0.1), M.dark, px, H + 0.011, 0.02));
      g.add(mesh(THREE, new THREE.BoxGeometry(0.026, 0.014, 0.016), M.paint, px, H + 0.016, 0.02));
      // trim knob + EQ knobs
      [0.075, 0.12, 0.165].forEach((pz) => {
        g.add(mesh(THREE, new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16), M.key, px, H + 0.016, pz - 0.06));
      });
    });
    g.add(mesh(THREE, new THREE.BoxGeometry(0.09, 0.004, 0.02), M.dark, 0, H + 0.011, 0.075));
    g.add(mesh(THREE, new THREE.BoxGeometry(0.03, 0.012, 0.014), M.paint, 0, H + 0.015, 0.075));

    // rear connector panel + XLR sockets
    g.add(mesh(THREE, new THREE.BoxGeometry(W - 0.06, 0.03, 0.012), M.dark, 0, 0.032, -D / 2 - 0.004));
    [-0.3, -0.1, 0.1, 0.3].forEach((px) => {
      addRot(g, mesh(THREE, new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12), M.chrome, px, 0.032, -D / 2 - 0.01)).rotation.x = Math.PI / 2;
    });

    // four rubber feet so it does not look sunk into the desk
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      g.add(mesh(THREE, new THREE.CylinderGeometry(0.015, 0.015, 0.008, 12), M.rubber,
        sx * (W / 2 - 0.06), -0.004, sz * (D / 2 - 0.05)));
    });

    return g;
  }

  /* ── LAPTOP ───────────────────────────────────────────────────────────
   * Lid open at ~105°, keyboard as a texture, screen as an emissive plane. */
  function buildLaptop(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-laptop';

    const W = 0.32, D = 0.225, T = 0.014;
    const base = new THREE.Group();
    base.add(mesh(THREE, new THREE.BoxGeometry(W, T, D), M.alu, 0, T / 2, 0));
    // keyboard well + legend
    addRot(base, mesh(THREE, new THREE.PlaneGeometry(W - 0.03, D - 0.085), M.keys, 0, T + 0.001, -0.014), -Math.PI / 2);
    // trackpad
    addRot(base, mesh(THREE, new THREE.PlaneGeometry(0.09, 0.055), M.paint, 0, T + 0.0015, D / 2 - 0.045), -Math.PI / 2);
    // hinge barrel
    addRot(base, mesh(THREE, new THREE.CylinderGeometry(0.007, 0.007, W - 0.05, 16), M.dark, 0, T - 0.002, -D / 2 + 0.006)).rotation.z = Math.PI / 2;
    g.add(base);

    // lid, hinged along the back edge
    // A lid opening *backwards* rotates the far edge up, i.e. positive X.
    // (-1.94 swung it down through the desk, which is why the laptop measured
    // 8 cm tall with a y-min of -6.6 cm.)
    const lid = new THREE.Group();
    lid.position.set(0, T, -D / 2 + 0.004);
    // Reclined ~20° past vertical, which is how people actually leave a laptop.
    // (Measured from the hinge: local +Y after the rotation is mostly +Y in world.)
    lid.rotation.x = 2.79;
    const lidH = 0.21;
    lid.add(mesh(THREE, new THREE.BoxGeometry(W, lidH, 0.008), M.alu, 0, -lidH / 2, 0));
    // the display faces back toward the keyboard; grow it down from the hinge
    addRot(lid, mesh(THREE, new THREE.PlaneGeometry(W - 0.022, lidH - 0.022), M.laptopScreen, 0, -lidH / 2, -0.0052), 0, Math.PI);
    // camera dot
    addRot(lid, mesh(THREE, new THREE.CircleGeometry(0.0018, 10), M.rubber, 0, -0.007, -0.0055), 0, Math.PI);
    g.add(lid);

    // charging cable looping off the left side
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-W / 2, T * 0.7, -0.02),
      new THREE.Vector3(-W / 2 - 0.035, T * 0.4, -0.05),
      new THREE.Vector3(-W / 2 - 0.07, 0.008, 0.01),
      new THREE.Vector3(-W / 2 - 0.09, 0.006, 0.07)
    ]);
    g.add(mesh(THREE, new THREE.TubeGeometry(cable, 24, 0.0035, 6), M.rubber));

    return g;
  }

  /* ── REFERENCE MONITOR ────────────────────────────────────────────────
   * Panel, bezel, VESA column, weighted base — the standard studio stand. */
  function buildMonitor(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-monitor';

    const W = 0.50, H = 0.30;
    const panel = mesh(THREE, new THREE.BoxGeometry(W, H, 0.022), M.dark, 0, H / 2 + 0.12, 0);
    g.add(panel);
    g.add(mesh(THREE, new THREE.PlaneGeometry(W - 0.022, H - 0.026), M.monitorScreen, 0, H / 2 + 0.12, 0.0122));
    // thin silver edge
    g.add(mesh(THREE, new THREE.BoxGeometry(W + 0.004, 0.004, 0.026), M.alu, 0, 0.12 + H + 0.001, 0));

    // VESA column + tilt knuckle
    g.add(mesh(THREE, new THREE.BoxGeometry(0.05, 0.1, 0.03), M.alu, 0, 0.075, -0.01));
    addRot(g, mesh(THREE, new THREE.CylinderGeometry(0.016, 0.016, 0.05, 18), M.chrome, 0, 0.105, -0.012)).rotation.z = Math.PI / 2;

    // neck
    g.add(mesh(THREE, new THREE.BoxGeometry(0.045, 0.115, 0.04), M.alu, 0, 0.062, -0.012));
    // weighted base: a shallow disc plus a cast foot
    g.add(mesh(THREE, new THREE.CylinderGeometry(0.105, 0.115, 0.012, 40), M.alu, 0, 0.006, 0));
    addRot(g, mesh(THREE, new THREE.TorusGeometry(0.095, 0.004, 8, 40), M.dark, 0, 0.013, 0)).rotation.x = Math.PI / 2;
    // cable down the back
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.14, -0.03),
      new THREE.Vector3(0.02, 0.09, -0.055),
      new THREE.Vector3(0.03, 0.02, -0.08),
      new THREE.Vector3(0.12, 0.006, -0.1)
    ]);
    g.add(mesh(THREE, new THREE.TubeGeometry(cable, 20, 0.004, 6), M.rubber));

    return g;
  }

  /* ── HEADPHONES ("le casque") ─────────────────────────────────────────
   * Slung over the deck's headphone hook: spring-steel band, two cups with
   * foam cushions, and a coiled lead. */
  function buildCasque(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-casque';
    // Cups have a 4.3 cm radius but their centres sit 1.2 cm up, so build into
    // a child and lift it until the cups just touch the surface.
    const body = new THREE.Group();
    body.position.y = 0.031;
    g.add(body);

    // headband: half torus, squashed to an arc
    const band = mesh(THREE, new THREE.TorusGeometry(0.092, 0.011, 10, 40, Math.PI * 1.06), M.dark, 0, 0.075, 0);
    band.rotation.z = -0.03;
    body.add(band);
    // padded strip on the inside of the band
    const pad = mesh(THREE, new THREE.TorusGeometry(0.079, 0.0075, 8, 32, Math.PI * 0.62), M.rubber, 0, 0.075, 0);
    pad.rotation.z = Math.PI * 0.19;
    body.add(pad);

    // yokes + cups
    [-1, 1].forEach((s) => {
      const yoke = mesh(THREE, new THREE.BoxGeometry(0.012, 0.05, 0.012), M.alu, s * 0.084, 0.045, 0);
      body.add(yoke);
      const cup = mesh(THREE, new THREE.CylinderGeometry(0.051, 0.051, 0.034, 28), s > 0 ? M.paint : M.dark,
        s * 0.088, 0.012, 0);
      cup.rotation.z = Math.PI / 2;
      body.add(cup);
      // foam ring, so the cup has an edge rather than a flat disc
      const ring = mesh(THREE, new THREE.TorusGeometry(0.043, 0.010, 10, 26), M.rubber, s * 0.1, 0.012, 0);
      ring.rotation.y = Math.PI / 2;
      body.add(ring);
      // the red accent ring the campaign uses everywhere
      const acc = mesh(THREE, new THREE.TorusGeometry(0.051, 0.0024, 8, 30), M.accent, s * 0.118, 0.012, 0);
      acc.rotation.y = Math.PI / 2;
      body.add(acc);
    });

    // coiled lead
    const pts = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 0.9;
      pts.push(new THREE.Vector3(0.118 + Math.cos(a) * 0.011, 0.044 - i * 0.0016, Math.sin(a) * 0.011));
    }
    body.add(mesh(THREE, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0026, 6), M.rubber));

    return g;
  }

  // `deck` is the asset id the garage plan and the GLB registry use, `djdeck`
  // is the spelling the plan's alias column uses. Both must resolve, or the
  // booth silently disappears (p23 asks for 'deck').
  const BUILDERS = {
    deck: buildDeck, djdeck: buildDeck,
    laptop: buildLaptop, monitor: buildMonitor, casque: buildCasque
  };

  window.__NITROUS_STUDIO_PROC = {
    has(id) { return Object.prototype.hasOwnProperty.call(BUILDERS, id); },
    ids() { return Object.keys(BUILDERS); },
    /** @returns {object|null} fresh Object3D, metres, origin at floor centre */
    build(id) {
      const THREE = THREEKIT();
      if (!THREE || !BUILDERS[id]) return null;
      try { return BUILDERS[id](THREE); } catch (err) {
        console.info('[nitrous] procedural studio item "' + id + '" failed:', err && err.message);
        return null;
      }
    }
  };
})();
