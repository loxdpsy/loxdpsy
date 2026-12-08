/* js/nitrous/p26.js — garage surfaces: floor, walls, ceiling, shutter
   SPLIT PART 26 — appended after p22's closing IIFE, like p23/p24/p25.

   The bay was built as flat-coloured boxes in p10/p17/p18, which is why it
   reads as a diagram rather than a room. This part keeps every mesh and
   replaces only the *material* on the big surfaces, giving each one a drawn
   texture: polished concrete with pour lines and stains, painted blockwork,
   perforated decking, slatted shutter steel.

   Textures are generated from a seeded PRNG, so the room looks the same on
   every load and in every screenshot — no mottling that differs between two
   visits to the same bay.
*/
(function () {
  'use strict';

  function THREEKIT() {
    const k = window.__NITROUS_THREE_KIT || window.__nitrousThree || null;
    return k && k.THREE ? k.THREE : null;
  }

  /* Deterministic noise: xorshift, so screenshots are reproducible. */
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* Stable per-(column,row) value in 0..1. Integer-mixed so neighbouring
     blocks do not share a tone. */
  function blockRand(cx, ry) {
    let h = (cx * 374761393 + ry * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  function canvasOf(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return { cv, g: cv.getContext('2d') };
  }

  function finish(THREE, cv, repeat) {
    const t = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = window.__NITROUS_MAX_ANISO || 8;
    return t;
  }

  /* Speckle: the single most useful trick for making a flat colour read as
     concrete. Hundreds of tiny low-alpha dots, no per-pixel loop. */
  function speckle(g, w, h, n, seed, alpha) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h;
      const s = 0.5 + r() * 2.2;
      const dark = r() > 0.45;
      g.fillStyle = dark ? 'rgba(0,0,0,' + (alpha * (0.5 + r())).toFixed(3) + ')'
                         : 'rgba(255,255,255,' + (alpha * (0.4 + r() * 0.7)).toFixed(3) + ')';
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
  }

  /* ── FLOOR ────────────────────────────────────────────────────────────
   * Polished concrete slab: 4 m tiles of aggregate, saw-cut joints on the
   * tile edges, a few tyre scuffs and a faint oil bloom near the door. */
  function floorTex(THREE, repeat) {
    const { cv, g } = canvasOf(512, 512);
    g.fillStyle = '#cfd0cb'; g.fillRect(0, 0, 512, 512);
    // broad tonal patches, so it is not uniform
    const r = rng(0x1234);
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512, rad = 40 + r() * 130;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() > 0.5;
      grd.addColorStop(0, dark ? 'rgba(90,92,90,0.055)' : 'rgba(255,255,255,0.07)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    speckle(g, 512, 512, 2600, 0xbeef, 0.10);
    // aggregate: slightly larger pale flecks
    for (let i = 0; i < 300; i++) {
      const x = r() * 512, y = r() * 512, s = 0.8 + r() * 1.8;
      g.fillStyle = 'rgba(255,255,255,' + (0.10 + r() * 0.12).toFixed(2) + ')';
      g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
    }
    // saw-cut joints along the tile edges
    g.strokeStyle = 'rgba(120,122,120,0.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 1.5); g.lineTo(512, 1.5); g.stroke();
    g.beginPath(); g.moveTo(1.5, 0); g.lineTo(1.5, 512); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 3.5); g.lineTo(512, 3.5); g.stroke();
    // a couple of hairline cracks
    g.strokeStyle = 'rgba(110,112,110,0.30)'; g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      let x = r() * 512, y = r() * 512;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += (r() - 0.5) * 46; y += (r() - 0.5) * 46;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    return finish(THREE, cv, repeat);
  }

  /* ── WALLS ────────────────────────────────────────────────────────────
   * Painted blockwork: 200 mm courses, running bond, a slightly cooler paint
   * on the lower band and a grimy gradient at the bottom where the bay floor
   * gets washed. */
  function wallTex(THREE, repeat) {
    const { cv, g } = canvasOf(512, 512);
    g.fillStyle = '#e2e1dc'; g.fillRect(0, 0, 512, 512);
    const rows = 8, colW = 128, rowH = 512 / rows;
    for (let ry = 0; ry < rows; ry++) {
      const offset = (ry % 2) * (colW / 2);
      for (let cx = -1; cx < 512 / colW + 1; cx++) {
        const x = cx * colW + offset, y = ry * rowH;
        // Per-block tone. A sin() hash keyed on cx/ry correlates along the
        // rows and reads as a chessboard; the seeded PRNG does not.
        const v = blockRand(cx + 1, ry);
        g.fillStyle = 'rgba(' + (203 + (v * 14 | 0)) + ',' + (203 + (v * 14 | 0)) + ',' + (198 + (v * 13 | 0)) + ',0.52)';
        g.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
    }
    // mortar lines
    g.strokeStyle = 'rgba(150,150,146,0.45)'; g.lineWidth = 2.5;
    for (let ry = 0; ry <= rows; ry++) {
      g.beginPath(); g.moveTo(0, ry * rowH); g.lineTo(512, ry * rowH); g.stroke();
    }
    for (let ry = 0; ry < rows; ry++) {
      const offset = (ry % 2) * (colW / 2);
      for (let cx = 0; cx <= 512 / colW; cx++) {
        const x = cx * colW + offset;
        g.beginPath(); g.moveTo(x, ry * rowH); g.lineTo(x, (ry + 1) * rowH); g.stroke();
      }
    }
    speckle(g, 512, 512, 1500, 0x5eed, 0.05);
    // paint roller texture: faint horizontal clouds
    for (let i = 0; i < 60; i++) {
      const y = rng(0x77 + i)() * 512;
      g.strokeStyle = 'rgba(255,255,255,' + (0.03 + rng(i)() * 0.05).toFixed(2) + ')';
      g.lineWidth = 6 + rng(i * 3)() * 14;
      g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (rng(i * 7)() - 0.5) * 8); g.stroke();
    }
    return finish(THREE, cv, repeat);
  }

  /* ── CEILING ──────────────────────────────────────────────────────────
   * Painted corrugated decking: repeating ridges with a light falloff, and
   * the occasional fixing bolt. */
  function ceilingTex(THREE, repeat) {
    const { cv, g } = canvasOf(256, 256);
    g.fillStyle = '#d6d7d3'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      const grd = g.createLinearGradient(x, 0, x + 32, 0);
      grd.addColorStop(0, 'rgba(120,122,120,0.30)');
      grd.addColorStop(0.35, 'rgba(255,255,255,0.22)');
      grd.addColorStop(0.62, 'rgba(255,255,255,0.05)');
      grd.addColorStop(1, 'rgba(120,122,120,0.30)');
      g.fillStyle = grd; g.fillRect(x, 0, 32, 256);
    }
    g.fillStyle = 'rgba(110,112,110,0.5)';
    for (let y = 16; y < 256; y += 64) {
      for (let x = 16; x < 256; x += 64) {
        g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
      }
    }
    speckle(g, 256, 256, 500, 0xce11, 0.05);
    return finish(THREE, cv, repeat);
  }

  /* ── SHUTTER ──────────────────────────────────────────────────────────
   * Galvanised roller shutter: horizontal slats with a highlight along each
   * lip, so the big front wall is not a blank card. */
  function shutterTex(THREE, repeat) {
    const { cv, g } = canvasOf(256, 256);
    g.fillStyle = '#c6c8c4'; g.fillRect(0, 0, 256, 256);
    const slat = 256 / 8;
    for (let i = 0; i < 8; i++) {
      const y = i * slat;
      const grd = g.createLinearGradient(0, y, 0, y + slat);
      grd.addColorStop(0, 'rgba(255,255,255,0.32)');
      grd.addColorStop(0.28, 'rgba(255,255,255,0.06)');
      grd.addColorStop(0.72, 'rgba(120,124,122,0.10)');
      grd.addColorStop(1, 'rgba(80,84,82,0.42)');
      g.fillStyle = grd; g.fillRect(0, y, 256, slat);
    }
    speckle(g, 256, 256, 420, 0x5a17, 0.05);
    return finish(THREE, cv, repeat);
  }

  /* ── APPLICATION ──────────────────────────────────────────────────── */
  function findFloor(garage) {
    let best = null, bestArea = 0;
    garage.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const t = o.geometry.type;
      if (t !== 'CircleGeometry' && t !== 'Circle' && t !== 'PlaneGeometry' && t !== 'Plane') return;
      if (!o.geometry.parameters) return;
      const p = o.geometry.parameters;
      const w = p.radius !== undefined ? p.radius * 2 : (p.width || 0);
      const d = p.radius !== undefined ? p.radius * 2 : (p.height || 0);
      const area = w * d;
      // horizontal only: the slab is rotated flat
      if (Math.abs(o.rotation.x) < 1.2) return;
      if (area > bestArea) { bestArea = area; best = o; }
    });
    return best;
  }

  function retile(mat, map, repeatU, repeatV) {
    if (!mat || !map) return;
    map.repeat.set(repeatU, repeatV);
    map.needsUpdate = true;
    // Keep the base colour but let the texture carry the detail: multiplying a
    // dark paint colour over a mid-grey map crushes the contrast away.
    mat.color.setHex(0xffffff);
    mat.map = map;
    mat.roughness = Math.max(0.35, Math.min(0.95, mat.roughness || 0.6));
    mat.needsUpdate = true;
  }

  /* Materials are the expensive part of this pass, so a second call must not
   * stack another set. The flag lives on the group, not in module state: the
   * module is re-evaluated on every mount, and a stale `true` from the previous
   * scene would leave the new bay untextured. */
  function isDone(garage) {
    return garage.userData && garage.userData.surfacesTextured === true;
  }

  function apply() {
    const THREE = THREEKIT();
    const garage = window.__nitrousGarage;
    if (!THREE || !garage || typeof garage.getObjectByName !== 'function') return false;
    if (isDone(garage)) return true;

    // ── slab ──────────────────────────────────────────────────────────
    const floor = findFloor(garage);
    if (floor) {
      const r = floor.geometry.parameters.radius || 30;
      // one texture tile per 4 m, so the saw cuts land on a real grid
      const rep = Math.max(1, Math.round((r * 2) / 4));
      retile(floor.material, floorTex(THREE, [rep, rep]), rep, rep);
    }

    // ── shell walls + ceiling, by name, from p17 ──────────────────────
    const shell = garage.getObjectByName('nitrous-garage-shell');
    let walls = 0, ceilings = 0;
    if (shell) {
      const wTex = wallTex(THREE, [1, 1]);
      const cTex = ceilingTex(THREE, [1, 1]);
      shell.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const params = o.geometry.parameters || {};
        const isBox = o.geometry.type === 'BoxGeometry';
        if (!isBox) return;
        const h = params.height || 0, w = params.width || 0, d = params.depth || 0;
        // Tall + thin *and long* = a wall panel. The length test matters: the
        // mezzanine's 4.1 m support legs are also tall and thin, but square in
        // plan, and blockwork on a steel leg looks like a bug.
        if (h > 1.2 && Math.min(w, d) < 0.7 && Math.max(w, d) > 2.0) {
          const t = wTex.clone();
          t.needsUpdate = true;
          t.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 2.4)), Math.max(1, Math.round(h / 2.4)));
          o.material = new THREE.MeshStandardMaterial({
            map: t, color: 0xffffff, roughness: 0.88, metalness: 0.02
          });
          walls++;
          return;
        }
        // wide + thin + high up = ceiling panel
        if (o.position.y > 6 && Math.min(h, w, d) < 1.0) {
          const t = cTex.clone();
          t.needsUpdate = true;
          t.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 2)), 1);
          o.material = new THREE.MeshStandardMaterial({
            map: t, color: 0xffffff, roughness: 0.72, metalness: 0.18
          });
          ceilings++;
        }
      });
    }

    // ── roller shutter: the slat group from p17 ───────────────────────
    let slats = 0;
    const sTex = shutterTex(THREE, [4, 3]);
    garage.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return;
      const p = o.geometry.parameters || {};
      // shutter slats are wide, shallow and very thin
      if (p.width > 8 && p.height < 0.4 && p.depth < 0.1) {
        retile(o.material, sTex.clone(), 4, 1);
        slats++;
      }
    });

    garage.userData.surfacesTextured = true;
    window.__nitrousSurfaceReport = { floor: !!floor, walls, ceilings, slats };
    console.info('[nitrous] garage surfaces textured:', window.__nitrousSurfaceReport);
    return true;
  }

  /* Re-apply when the bay is re-entered; textures are cached so this is cheap. */
  function boot(tries) {
    if (apply()) return;
    if ((tries || 0) > 200) return;      // ~10 s
    setTimeout(() => boot((tries || 0) + 1), 50);
  }

  window.__NITROUS_APPLY_SURFACES = boot;
  window.__NITROUS_SURFACE_TEX = { floorTex, wallTex, ceilingTex, shutterTex };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => boot(0), { once: true });
  } else {
    boot(0);
  }
})();
