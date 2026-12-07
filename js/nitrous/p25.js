/* js/nitrous/p25.js — studio kit, part 2: desk, drawers, crate, jacket
   SPLIT PART 25 — same contract as p24: real geometry in metres, origin at
   the floor centre, front toward +Z, and only used when the matching GLB is
   missing from assets/models/props/.

   These four are the pieces that make the bay read as *his* garage rather
   than a showroom: a working desk with a steel frame, a bank of parts
   drawers with actual labelled fronts, a battered flight crate, and the
   jacket hung on the wall over the desk.
*/
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, g: c.getContext('2d') };
  }

  function tex(THREE, w, h, draw, srgb) {
    const { c, g } = cv(w, h);
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Parts-drawer labels: four rows of typed dymo labels on steel fronts. */
  function drawerTex(THREE) {
    return tex(THREE, 256, 512, (g, w, h) => {
      g.fillStyle = '#4a4f57'; g.fillRect(0, 0, w, h);
      const rows = ['SUSPENSION', 'AERO / SPLITTER', 'ERS / HARNESS', 'WHEEL NUTS', 'GASKETS', 'BOLTS M6-M12'];
      const rh = h / rows.length;
      rows.forEach((label, i) => {
        const y = i * rh;
        g.fillStyle = i % 2 ? '#53585f' : '#4d525a';
        g.fillRect(4, y + 4, w - 8, rh - 8);
        g.strokeStyle = '#33373d'; g.lineWidth = 3;
        g.strokeRect(4, y + 4, w - 8, rh - 8);
        // handle cut-out
        g.fillStyle = '#2a2e33';
        g.fillRect(w * 0.34, y + rh * 0.22, w * 0.32, rh * 0.16);
        // label
        g.fillStyle = '#e9e6d8';
        g.fillRect(14, y + rh * 0.58, w * 0.46, rh * 0.22);
        g.fillStyle = '#1b1d20';
        g.font = '700 15px ui-monospace, monospace';
        g.fillText(label, 18, y + rh * 0.75);
      });
    }, true);
  }

  /* Jacket: quilted fabric bump + the campaign's red chest stripe. */
  function jacketTex(THREE) {
    return tex(THREE, 256, 512, (g, w, h) => {
      g.fillStyle = '#1d2129'; g.fillRect(0, 0, w, h);
      // quilting
      for (let y = 0; y < h; y += 34) {
        g.strokeStyle = 'rgba(255,255,255,0.055)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 12); g.stroke();
      }
      for (let x = 0; x < w; x += 46) {
        g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, h); g.stroke();
      }
      // red stripe across the chest, like the 919 livery
      g.fillStyle = '#c3172a';
      g.fillRect(0, h * 0.3, w, h * 0.055);
      g.fillStyle = '#e8e9ea';
      g.fillRect(0, h * 0.365, w, h * 0.012);
      // zip
      g.strokeStyle = '#8c9298'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      g.strokeStyle = 'rgba(12,14,18,0.55)'; g.lineWidth = 2;
      for (let y = 4; y < h; y += 9) { g.beginPath(); g.moveTo(w / 2 - 6, y); g.lineTo(w / 2 + 6, y + 3); g.stroke(); }
    }, true);
  }

  function mats(THREE) {
    if (mats._m) return mats._m;
    mats._m = {
      steel: new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.42, metalness: 0.86 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.5, metalness: 0.8 }),
      top: new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.55, metalness: 0.35 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x8d6c46, roughness: 0.85, metalness: 0.03 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x131417, roughness: 0.96 }),
      paint: new THREE.MeshStandardMaterial({ color: 0xd9dadb, roughness: 0.45, metalness: 0.2 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xc3172a, roughness: 0.42, metalness: 0.15 }),
      drawers: new THREE.MeshStandardMaterial({ map: drawerTex(THREE), roughness: 0.52, metalness: 0.55 }),
      jacket: new THREE.MeshStandardMaterial({ map: jacketTex(THREE), roughness: 0.86, metalness: 0.05 })
    };
    return mats._m;
  }

  function box(THREE, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /* Anything that is not a box still has to cast its shadow. */
  function shadowed(m) {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* ── DESK ─────────────────────────────────────────────────────────────
   * 1.6 × 0.78 × 0.7 engineering desk: 40 mm top on a square-tube frame,
   * with a cable tray and a lower shelf. */
  function buildDesk(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-desk';
    const W = 1.6, H = 0.74, D = 0.7, T = 0.04;

    g.add(box(THREE, W, T, D, M.top, 0, H - T / 2, 0));
    // front edge trim
    g.add(box(THREE, W, 0.012, 0.02, M.steel, 0, H - T / 2, D / 2));
    // square-tube legs
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      g.add(box(THREE, 0.04, H - T, 0.04, M.steel,
        sx * (W / 2 - 0.06), (H - T) / 2, sz * (D / 2 - 0.06)));
      // adjustable foot
      g.add(box(THREE, 0.05, 0.012, 0.05, M.rubber, sx * (W / 2 - 0.06), 0.006, sz * (D / 2 - 0.06)));
    });
    // side rails + lower shelf
    [-1, 1].forEach((sx) => {
      g.add(box(THREE, 0.028, 0.05, D - 0.12, M.steel, sx * (W / 2 - 0.06), 0.16, 0));
    });
    g.add(box(THREE, W - 0.1, 0.02, D - 0.14, M.top, 0, 0.185, 0));
    // cable tray under the top
    g.add(box(THREE, W - 0.3, 0.06, 0.12, M.darkSteel, 0, H - T - 0.05, -D / 4));
    // a power strip with its little LEDs
    g.add(box(THREE, 0.3, 0.032, 0.06, M.paint, -W / 4, H - T - 0.016, -D / 4));
    [-0.1, 0, 0.1].forEach((dx) => {
      const led = box(THREE, 0.008, 0.008, 0.004, M.accent, -W / 4 + dx, H - T + 0.002, -D / 4 + 0.02);
      g.add(led);
    });
    return g;
  }

  /* ── DRAWERS ──────────────────────────────────────────────────────────
   * Tool-chest style parts cabinet: six labelled drawers, castors, and a
   * folded worktop. */
  function buildDrawer(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-drawer';
    const W = 0.72, H = 0.92, D = 0.52;

    g.add(box(THREE, W, H, D, M.steel, 0, H / 2 + 0.06, 0));
    // top: a rubber mat so things do not slide
    g.add(box(THREE, W - 0.02, 0.02, D - 0.02, M.rubber, 0, H + 0.07, 0));
    // drawer fronts, mapped with their labels
    const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, H - 0.08), M.drawers);
    front.position.set(0, H / 2 + 0.06, D / 2 + 0.0015);
    front.receiveShadow = true;
    g.add(front);
    // castors
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.026, 14), M.rubber);
      c.position.set(sx * (W / 2 - 0.1), 0.032, sz * (D / 2 - 0.08));
      c.rotation.z = Math.PI / 2;
      c.castShadow = true;
      g.add(c);
    });
    // side handle so it reads as movable
    g.add(box(THREE, 0.02, 0.03, 0.16, M.darkSteel, W / 2 + 0.015, H * 0.82, 0));
    return g;
  }

  /* ── CRATE ────────────────────────────────────────────────────────────
   * Aluminium flight case, lid hinged open, foam inside, latches and corners. */
  function buildCrate(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-crate';
    const W = 0.62, D = 0.42, BH = 0.3, LH = 0.09;

    // body
    g.add(box(THREE, W, BH, D, M.darkSteel, 0, BH / 2, 0));
    // foam bed
    g.add(box(THREE, W - 0.05, 0.06, D - 0.05, M.paint, 0, BH - 0.03, 0));
    // lid, hinged along -Z and tilted back
    const lid = new THREE.Group();
    lid.position.set(0, BH, -D / 2);
    // folded fully back on its hinge so the case reads 0.3 m tall, not 0.72
    lid.rotation.x = -2.44;   // 140°: lid lies back flat behind the box, top at 0.57 m
    lid.add(box(THREE, W, LH, D, M.darkSteel, 0, LH / 2, D / 2));
    lid.add(box(THREE, W - 0.05, 0.02, D - 0.06, M.paint, 0, 0.008, D / 2));
    g.add(lid);
    // ball corners + latches
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.steel);
      c.position.set(sx * (W / 2 - 0.03), BH - 0.01, sz * (D / 2 - 0.03));
      c.rotation.set(sz > 0 ? 0 : Math.PI, 0, 0);
      c.castShadow = true;
      g.add(c);
    });
    [-0.18, 0.18].forEach((dx) => {
      g.add(box(THREE, 0.09, 0.05, 0.012, M.paint, dx, BH - 0.06, D / 2 + 0.005));
      g.add(box(THREE, 0.07, 0.02, 0.01, M.accent, dx, BH - 0.06, D / 2 + 0.013));
    });
    // carry handle on the front face
    const handle = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 20, Math.PI), M.paint));
    handle.position.set(0, BH - 0.02, -D / 2 - 0.008);
    handle.rotation.z = Math.PI;
    g.add(handle);
    return g;
  }

  /* ── JACKET ───────────────────────────────────────────────────────────
   * A hung jacket is a lofted shell, not a lathe: narrow at the hem, flaring
   * at the waist, widest across the shoulders, then cut in for the neck. The
   * first attempt used a cylinder taper and rendered as a ceramic vase, which
   * is exactly what a radially symmetric profile looks like.
   *
   * Stations are (height, half-width, half-depth) in metres, hem first. */
  const JACKET_PROFILE = [
    [0.00, 0.188, 0.104],   // hem, hanging loose
    [0.14, 0.178, 0.098],
    [0.34, 0.180, 0.096],   // waist, pulled in by the belt
    [0.50, 0.212, 0.110],   // chest
    [0.605, 0.252, 0.122],  // shoulders: widest point
    [0.655, 0.198, 0.100],  // collar step
    [0.675, 0.120, 0.082]   // neck opening
  ];

  function jacketShell(THREE) {
    const SEG = 22;
    const positions = [];
    const indices = [];
    JACKET_PROFILE.forEach(([y, rx, rz], si) => {
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * Math.PI * 2;
        // slight front/back asymmetry: a jacket hangs fuller at the back
        const back = 1 + 0.07 * Math.max(0, -Math.sin(a));
        positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz * back);
      }
    });
    const row = SEG + 1;
    for (let s0 = 0; s0 < JACKET_PROFILE.length - 1; s0++) {
      for (let i = 0; i < SEG; i++) {
        const a = s0 * row + i, b = a + 1, c = a + row, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function buildJacket(THREE) {
    const M = mats(THREE);
    const g = new THREE.Group();
    g.name = 'proc-jacket';

    const torso = shadowed(new THREE.Mesh(jacketShell(THREE), M.jacket));
    torso.material.side = THREE.DoubleSide;      // seen against the wall, inside matters
    g.add(torso);

    // collar: a short flared band standing up off the neck opening
    const collar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.140, 0.035, 20, 1, true), M.jacket));
    collar.material.side = THREE.DoubleSide;
    collar.position.y = 0.692;
    g.add(collar);

    // sleeves: tapered tubes from the shoulder seam, angled out then down
    [-1, 1].forEach((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.228, 0.588, 0.012),
        new THREE.Vector3(s * 0.262, 0.45, 0.018),
        new THREE.Vector3(s * 0.268, 0.27, 0.038),
        new THREE.Vector3(s * 0.252, 0.10, 0.05)
      ]);
      g.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.057, 10, false), M.jacket)));
      const cuff = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.05, 0.04, 14), M.jacket));
      cuff.position.set(s * 0.252, 0.085, 0.05);
      g.add(cuff);
      // shoulder seam, so the sleeve does not look welded on
      const seam = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 14, Math.PI), M.jacket));
      seam.position.set(s * 0.224, 0.588, 0.010);
      seam.rotation.set(0, Math.PI / 2, s > 0 ? -0.2 : Math.PI + 0.2);
      g.add(seam);
    });

    // zip line down the front, + the campaign stripe across the chest
    const zip = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.62, 0.006), M.paint));
    zip.position.set(0, 0.35, 0.108);
    g.add(zip);
    const stripe = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.006), M.accent));
    stripe.position.set(0, 0.50, 0.113);
    g.add(stripe);

    // wall plate + hook this hangs from
    g.add(box(THREE, 0.09, 0.13, 0.014, M.paint, 0, 0.50, -0.142));
    const hook = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16, Math.PI * 1.2), M.steel));
    hook.position.set(0, 0.505, -0.12);
    hook.rotation.y = Math.PI / 2;
    g.add(hook);

    return g;
  }

  const BUILDERS = { desk: buildDesk, drawer: buildDrawer, crate: buildCrate, jacket: buildJacket };

  /* Merge into the same registry p24 publishes, so p23 has one lookup. */
  const host = window.__NITROUS_STUDIO_PROC || (window.__NITROUS_STUDIO_PROC = {
    has() { return false; },
    ids() { return []; },
    build() { return null; }
  });
  const prevHas = host.has.bind(host);
  const prevBuild = host.build.bind(host);
  const prevIds = host.ids.bind(host);

  host.ids = () => prevIds().concat(Object.keys(BUILDERS));
  host.has = (id) => prevHas(id) || Object.prototype.hasOwnProperty.call(BUILDERS, id);
  host.build = function (id) {
    const THREE = THREEKIT();
    if (!THREE) return null;
    if (Object.prototype.hasOwnProperty.call(BUILDERS, id)) {
      try { return BUILDERS[id](THREE); } catch (err) {
        console.info('[nitrous] procedural studio item "' + id + '" failed:', err && err.message);
        return null;
      }
    }
    return prevBuild(id);
  };
})();
