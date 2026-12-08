/* js/nitrous/p21.js — city sky backdrops (painted horizon per stage)
   SPLIT PART 21 of 22 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p21 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── CITY BACKDROPS ───────────────────────────────────────────────────
      // The highway used to dead-end into scene.background: one flat colour.
      // These are painted horizons — layered gradient + hazed silhouettes, drawn
      // once to a canvas at load time and mapped on to a large curved shell that
      // follows the camera. Cheaper than a cubemap, and because each one is
      // authored from the city's own palette it actually reads as that place.
      //
      // Everything here is procedural (canvas 2D), so there are no third-party
      // photographic assets and nothing to download at runtime.
      function paintCitySky(ctx, W, H, city, tint) {
        const c = ctx;
        // ── sky gradient ──────────────────────────────────────────────────
        const grad = c.createLinearGradient(0, 0, 0, H);
        if (city === 'stuttgart') {
          grad.addColorStop(0.00, '#7d8a9c');
          grad.addColorStop(0.42, '#aab4bf');
          grad.addColorStop(0.66, '#c9ccd2');
          grad.addColorStop(1.00, '#d6d6d2');
        } else if (city === 'houston') {
          grad.addColorStop(0.00, '#0a0714');
          grad.addColorStop(0.40, '#1d1330');
          grad.addColorStop(0.70, '#3a1d3e');
          grad.addColorStop(1.00, '#5c2a34');
        } else if (city === 'newyork') {
          grad.addColorStop(0.00, '#05080f');
          grad.addColorStop(0.38, '#0b1420');
          grad.addColorStop(0.68, '#1b2b3c');
          grad.addColorStop(1.00, '#3a4a58');
        } else {
          grad.addColorStop(0.00, '#0d0a18');
          grad.addColorStop(0.36, '#2b1730');
          grad.addColorStop(0.66, '#5c2b2c');
          grad.addColorStop(1.00, '#a35e39');
        }
        c.fillStyle = grad;
        c.fillRect(0, 0, W, H);

        // ── stars (night cities only) ─────────────────────────────────────
        if (city !== 'stuttgart') {
          // Hash each axis independently. Multiplying a single counter by two
          // primes (the obvious version) lays the stars out on a lattice, which
          // renders as visible diagonal streaks of "rain".
          const srnd = (n) => {
            const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
            return x - Math.floor(x);
          };
          c.fillStyle = '#ffffff';
          for (let i = 0; i < 260; i++) {
            const sx = srnd(i * 1.7) * W;
            const sy = srnd(i * 2.9 + 11.3) * H * 0.58;
            const r = srnd(i * 4.1 + 3.7) > 0.86 ? 1.8 : 0.9;
            c.globalAlpha = 0.18 + srnd(i * 6.3) * 0.62;
            c.fillRect(sx, sy, r, r);
          }
          c.globalAlpha = 1;
        }

        // ── horizon glow ──────────────────────────────────────────────────
        const glow = c.createRadialGradient(W * 0.5, H * 0.72, 10, W * 0.5, H * 0.72, W * 0.55);
        if (city === 'houston') {
          glow.addColorStop(0, 'rgba(255,150,80,0.30)');
          glow.addColorStop(1, 'rgba(255,150,80,0)');
        } else if (city === 'newyork') {
          glow.addColorStop(0, 'rgba(120,190,255,0.22)');
          glow.addColorStop(1, 'rgba(120,190,255,0)');
        } else if (city === 'losangeles') {
          glow.addColorStop(0, 'rgba(255,170,90,0.34)');
          glow.addColorStop(1, 'rgba(255,170,90,0)');
        } else {
          glow.addColorStop(0, 'rgba(255,250,235,0.28)');
          glow.addColorStop(1, 'rgba(255,250,235,0)');
        }
        c.fillStyle = glow;
        c.fillRect(0, 0, W, H);

        // ── three silhouette layers, back to front ────────────────────────
        // Deterministic pseudo-random so the skyline is identical every load.
        const rnd = (n) => {
          const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
          return x - Math.floor(x);
        };

        const layer = (depth, count, minH, maxH, shade, windows) => {
          const baseY = H * (0.74 + depth * 0.055);
          c.fillStyle = shade;
          for (let i = 0; i < count; i++) {
            const bw = W * (0.028 + rnd(i + depth * 91) * 0.055);
            const bh = H * (minH + rnd(i * 3.7 + depth * 17) * (maxH - minH));
            const bx = (i / count) * W * 1.06 - W * 0.03 + rnd(i * 5.1) * W * 0.02;
            c.fillRect(bx, baseY - bh, bw, bh);
            // Setback tower cap on the taller blocks
            if (bh > H * (minH + (maxH - minH) * 0.55)) {
              c.fillRect(bx + bw * 0.28, baseY - bh - H * 0.045, bw * 0.44, H * 0.05);
              if (city === 'newyork') {
                c.fillRect(bx + bw * 0.46, baseY - bh - H * 0.10, bw * 0.08, H * 0.055);
              }
            }
            // Lit windows
            if (windows) {
              c.fillStyle = windows;
              const cols = Math.max(1, Math.floor(bw / (W * 0.008)));
              const rows = Math.max(2, Math.floor(bh / (H * 0.022)));
              for (let cx = 0; cx < cols; cx++) {
                for (let cy = 0; cy < rows; cy++) {
                  if (rnd(i * 31 + cx * 7 + cy * 13) > 0.62) continue;
                  c.globalAlpha = 0.25 + rnd(i + cx + cy * 3) * 0.7;
                  c.fillRect(
                    bx + (cx + 0.3) * (bw / cols),
                    baseY - bh + (cy + 0.4) * (bh / rows),
                    Math.max(1, (bw / cols) * 0.42),
                    Math.max(1, (bh / rows) * 0.38)
                  );
                }
              }
              c.globalAlpha = 1;
              c.fillStyle = shade;
            }
          }
        };

        if (city === 'stuttgart') {
          // Low industrial sheds and a couple of plant chimneys, no towers.
          layer(0, 26, 0.04, 0.10, 'rgba(150,158,168,0.55)', null);
          layer(1, 20, 0.06, 0.14, 'rgba(120,128,140,0.72)', null);
          c.fillStyle = 'rgba(96,104,116,0.9)';
          [0.18, 0.34, 0.71].forEach((fx) => {
            c.fillRect(W * fx, H * 0.42, W * 0.009, H * 0.34);
            c.fillRect(W * fx - W * 0.012, H * 0.55, W * 0.033, H * 0.02);
          });
          layer(2, 16, 0.03, 0.08, 'rgba(84,90,100,0.95)', 'rgba(255,238,200,0.5)');
        } else if (city === 'houston') {
          layer(0, 30, 0.05, 0.16, 'rgba(38,26,54,0.75)', 'rgba(255,190,120,0.35)');
          layer(1, 22, 0.10, 0.26, 'rgba(26,17,38,0.88)', 'rgba(255,180,90,0.55)');
          // Refinery flare stacks + vapour lights
          c.fillStyle = 'rgba(18,12,26,0.95)';
          [0.12, 0.47, 0.83].forEach((fx) => {
            c.fillRect(W * fx, H * 0.46, W * 0.006, H * 0.30);
            c.beginPath();
            c.arc(W * fx + W * 0.003, H * 0.455, W * 0.0055, 0, Math.PI * 2);
            c.fillStyle = 'rgba(255,150,70,0.85)';
            c.fill();
            c.fillStyle = 'rgba(18,12,26,0.95)';
          });
          layer(2, 18, 0.04, 0.12, 'rgba(14,9,20,0.98)', 'rgba(255,160,80,0.7)');
        } else if (city === 'newyork') {
          layer(0, 34, 0.08, 0.28, 'rgba(26,38,54,0.68)', 'rgba(180,220,255,0.3)');
          layer(1, 26, 0.16, 0.44, 'rgba(15,24,36,0.85)', 'rgba(190,225,255,0.45)');
          layer(2, 20, 0.10, 0.30, 'rgba(8,13,20,0.97)', 'rgba(210,235,255,0.65)');
        } else {
          // LA: low sprawl, a couple of towers, palms
          layer(0, 32, 0.03, 0.09, 'rgba(58,30,38,0.6)', 'rgba(255,200,140,0.35)');
          layer(1, 22, 0.05, 0.13, 'rgba(40,22,30,0.8)', 'rgba(255,190,120,0.55)');
          c.fillStyle = 'rgba(30,16,22,0.9)';
          [0.09, 0.22, 0.61, 0.88].forEach((fx) => {
            c.fillRect(W * fx, H * 0.50, W * 0.0035, H * 0.26);
            for (let fr = 0; fr < 6; fr++) {
              const ang = -Math.PI / 2 + (fr - 2.5) * 0.34;
              const len = H * (0.09 + (fr % 2) * 0.03);
              c.save();
              c.translate(W * fx, H * 0.50);
              c.rotate(ang);
              c.fillRect(-W * 0.0016, 0, W * 0.0032, len);
              c.restore();
            }
          });
          layer(2, 14, 0.02, 0.07, 'rgba(18,10,14,0.98)', 'rgba(255,170,90,0.75)');
        }

        // ── treeline ──────────────────────────────────────────────────────
        // The painted sky read as a flat billboard with buildings stuck on it:
        // there was nothing between the skyline and the road. A double band of
        // trees in front of the skyline fixes the depth ordering, and because
        // it is drawn with the same seeded hash as everything else it tiles
        // seamlessly on the cylinder.
        const treeBand = (baseY, height, color, density, seedOfs) => {
          c.fillStyle = color;
          const n = density;
          for (let t = 0; t < n; t++) {
            const r0 = rnd(t * 3.7 + seedOfs);
            const r1 = rnd(t * 5.1 + seedOfs + 2.3);
            const px = (t / n) * W + r0 * (W / n) * 1.4;
            const th = height * (0.55 + r1 * 0.75);
            const tw = th * (0.32 + r0 * 0.22);
            // conifer-ish stack or a round crown, alternating
            if (r1 > 0.52) {
              c.beginPath();
              c.moveTo(px, baseY - th);
              c.lineTo(px - tw * 0.5, baseY);
              c.lineTo(px + tw * 0.5, baseY);
              c.closePath();
              c.fill();
              c.beginPath();
              c.moveTo(px, baseY - th * 1.16);
              c.lineTo(px - tw * 0.34, baseY - th * 0.5);
              c.lineTo(px + tw * 0.34, baseY - th * 0.5);
              c.closePath();
              c.fill();
            } else {
              c.beginPath();
              c.ellipse(px, baseY - th * 0.55, tw * 0.55, th * 0.55, 0, 0, Math.PI * 2);
              c.fill();
              c.fillRect(px - tw * 0.06, baseY - th * 0.22, tw * 0.12, th * 0.24);
            }
          }
        };
        if (city === 'stuttgart') {
          treeBand(H * 0.735, H * 0.155, 'rgba(96,108,96,0.80)', 74, 31);
          treeBand(H * 0.795, H * 0.115, 'rgba(58,68,58,0.94)', 58, 71);
        } else if (city === 'newyork') {
          treeBand(H * 0.80, H * 0.075, 'rgba(10,17,25,0.92)', 46, 17);
        } else if (city === 'losangeles') {
          treeBand(H * 0.755, H * 0.12, 'rgba(40,24,26,0.88)', 52, 53);
          treeBand(H * 0.805, H * 0.09, 'rgba(24,14,16,0.96)', 40, 97);
        } else {
          treeBand(H * 0.79, H * 0.085, 'rgba(18,11,22,0.93)', 44, 43);
        }

        // ── haze over the whole thing ─────────────────────────────────────
        // Pulls the silhouettes back into the sky so the layers read as depth
        // rather than three pasted cut-outs.
        const haze = c.createLinearGradient(0, H * 0.4, 0, H);
        haze.addColorStop(0, 'rgba(255,255,255,0)');
        haze.addColorStop(1, 'rgba(' + tint + ',0.30)');
        c.fillStyle = haze;
        c.fillRect(0, 0, W, H);
      }

      function buildCityBackdrops(THREE, scene, sectors) {
        const W = 2048, H = 1024;
        const texs = {};
        sectors.forEach((sec) => {
          const cv = document.createElement('canvas');
          cv.width = W; cv.height = H;
          const tint = '0,0,0';
          paintCitySky(cv.getContext('2d'), W, H, sec.name.toLowerCase().replace(/[^a-z]/g, ''), tint);
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          texs[sec.name] = tex;
        });

        // The shell is a large cylinder rendered from the inside, parented to
        // the camera's X/Z so the horizon never slides away as the car moves.
        const geo = new THREE.CylinderGeometry(300, 300, 320, 48, 1, true);
        const mat = new THREE.MeshBasicMaterial({
          map: texs[(sectors[0] && sectors[0].name) || 'STUTTGART'],
          side: THREE.BackSide,
          depthWrite: false,
          fog: false
        });
        const shell = new THREE.Mesh(geo, mat);
        shell.position.y = 60;
        shell.renderOrder = -10;
        shell.frustumCulled = false;
        scene.add(shell);
        return { shell, texs, mat };
      }

      function setCityBackdrop(backdrop, sectorName) {
        if (!backdrop || !backdrop.texs) return;
        const tex = backdrop.texs[sectorName];
        if (!tex || backdrop.mat.map === tex) return;
        backdrop.mat.map = tex;
        backdrop.mat.needsUpdate = true;
      }
