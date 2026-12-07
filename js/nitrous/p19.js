/* js/nitrous/p19.js — city tunnels: bores you actually drive through
   SPLIT PART 19 of 20 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p19 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── CITY TUNNELS ─────────────────────────────────────────────────────
      // The launch tunnel in p11 only exists for the first 85m, which meant the
      // "tunnel run" in the stage names was a lie: after Stuttgart you raced
      // through open fog. This builds one real bore per stage.
      //
      // Each bore is a road-width concrete tube the player is forced through:
      //   - side walls, a curved soffit and a floor apron, all cut to a length
      //   - a portal facade at each end (the visible "mouth")
      //   - interior lighting strips and a per-city accent band
      //   - its own fog/sky overrides while the player is inside
      //
      // Geometry is static per stage (no per-frame rebuild), so the cost is a
      // handful of draw calls for the whole 4-stage route.
      function buildStageTunnels(THREE, raceGroup, opts) {
        const ROAD_HALF_ = (opts && opts.roadHalf) || 7.4;
        const tunnels = [];
        const INNER = ROAD_HALF_ + 0.9;

        ROUTE_STAGES.forEach((stage, si) => {
          const t = stage.tunnel;
          if (!t) return;
          const zStart = stageZ(si, t.at);
          const zEnd = zStart + t.len;
          const grp = new THREE.Group();
          grp.position.set(0, 0, -zStart);   // world is laid out along −Z
          grp.visible = false;
          grp.userData = { zStart, zEnd, stage: si, style: t.style, inside: false };

          const concrete = new THREE.MeshStandardMaterial({ color: 0x3c3f45, roughness: 0.92, metalness: 0.04 });
          const concreteLite = new THREE.MeshStandardMaterial({ color: 0x54585f, roughness: 0.88, metalness: 0.05 });
          const accentCol = new THREE.Color(stage.accent || '#ffffff');

          // ── bore sides ──────────────────────────────────────────────────
          [-1, 1].forEach((s) => {
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9.4, t.len), concrete);
            w.position.set(s * (INNER + 0.45), 4.7, -t.len / 2);
            grp.add(w);
            // Skirting ledgeline so the bore reads as tall when you pass through
            const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, t.len), concreteLite);
            ledge.position.set(s * (INNER - 0.15), 0.6, -t.len / 2);
            grp.add(ledge);
          });

          // ── soffit ──────────────────────────────────────────────────────
          // Half-cylinder shell so the roof curves like a real bore instead of
          // being a flat lid with a visible seam.
          const soffitGeo = new THREE.CylinderGeometry(INNER + 1.35, INNER + 1.35, t.len, 20, 1, true, 0, Math.PI);
          soffitGeo.rotateZ(Math.PI / 2);
          soffitGeo.rotateY(Math.PI / 2);
          const soffit = new THREE.Mesh(soffitGeo, new THREE.MeshStandardMaterial({
            color: 0x44484e, roughness: 0.9, metalness: 0.05, side: THREE.BackSide
          }));
          soffit.position.set(0, 2.9, -t.len / 2);
          grp.add(soffit);

          // ── road apron ──────────────────────────────────────────────────
          const apron = new THREE.Mesh(
            new THREE.PlaneGeometry(INNER * 2 + 0.9, t.len),
            new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.55, metalness: 0.18 })
          );
          apron.rotation.x = -Math.PI / 2;
          apron.position.set(0, 0.012, -t.len / 2);
          grp.add(apron);

          // ── interior lighting ───────────────────────────────────────────
          // Real bores are lit by a rhythm of fittings, not a continuous neon
          // line: the strobing gap is what tells your eye how fast you are
          // moving. So the wall band is dashes with gaps, plus a second row
          // lower down (the LED skirting used in road tunnels) and rib arches
          // crossing the soffit. The accent colour is used sparingly; the
          // structure stays concrete grey so it reads as a real tunnel.
          const bandMat = new THREE.MeshBasicMaterial({ color: accentCol });
          const warmLamp = new THREE.MeshBasicMaterial({ color: 0xfff2d4 });
          const dashLen = 5.0, dashGap = 3.4;
          const dashCount = Math.max(4, Math.floor(t.len / (dashLen + dashGap)));
          const dashGeo = new THREE.BoxGeometry(0.1, 0.15, dashLen);
          [-1, 1].forEach((s) => {
            for (let d = 0; d < dashCount; d++) {
              const band = new THREE.Mesh(dashGeo, bandMat);
              band.position.set(s * (INNER - 0.02), 3.15, -(6 + d * (dashLen + dashGap) + dashLen / 2));
              grp.add(band);
            }
          });
          // Low skirting LEDs (white, no accent) along both wall bases.
          const skirtCount = Math.max(3, Math.floor(t.len / 12));
          const skirtGeo = new THREE.BoxGeometry(0.06, 0.07, 3.6);
          [-1, 1].forEach((s) => {
            for (let k = 0; k < skirtCount; k++) {
              const led = new THREE.Mesh(skirtGeo, warmLamp);
              led.position.set(s * (INNER - 0.28), 0.78, -(8 + k * 12));
              grp.add(led);
            }
          });
          // Structural ribs every ~24 m: a thin arch that reads as a cast
          // concrete ring and gives the bore visible depth cues.
          const ribCount = Math.max(3, Math.floor(t.len / 24));
          const ribMat = new THREE.MeshStandardMaterial({ color: 0x5b6068, roughness: 0.92, metalness: 0.04 });
          const ribGeo = new THREE.TorusGeometry(INNER + 1.3, 0.18, 5, 18, Math.PI);
          for (let r = 0; r < ribCount; r++) {
            const rib = new THREE.Mesh(ribGeo, ribMat);
            rib.position.set(0, 2.9, -(10 + r * 24));
            grp.add(rib);
          }
          const lampCount = Math.max(4, Math.floor(t.len / 26));
          const lampGeo = new THREE.BoxGeometry(3.2, 0.1, 0.5);
          const lampMat = new THREE.MeshBasicMaterial({ color: 0xf2f7ff });
          const lamps = new THREE.InstancedMesh(lampGeo, lampMat, lampCount);
          const dmz = new THREE.Object3D();
          for (let i = 0; i < lampCount; i++) {
            dmz.position.set(0, 8.25, -(6 + (i * (t.len - 12)) / Math.max(1, lampCount - 1)));
            dmz.rotation.set(0, 0, 0);
            dmz.scale.set(1, 1, 1);
            dmz.updateMatrix();
            lamps.setMatrixAt(i, dmz.matrix);
          }
          lamps.instanceMatrix.needsUpdate = true;
          grp.add(lamps);

          // ── portals ─────────────────────────────────────────────────────
          // Entrance and exit mouths: a slab with the bore knocked out of it,
          // plus an overhead sign so you know which city you are entering.
          const portalTex = (() => {
            const cv = document.createElement('canvas');
            cv.width = 512; cv.height = 128;
            const c = cv.getContext('2d');
            c.fillStyle = '#0b0d11'; c.fillRect(0, 0, 512, 128);
            c.fillStyle = stage.accent || '#ffffff';
            c.fillRect(0, 0, 512, 6); c.fillRect(0, 122, 512, 6);
            c.fillStyle = '#f8fafc';
            c.font = '900 54px "Arial Black", Impact, sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(stage.city, 256, 58);
            c.fillStyle = stage.accent || '#ffffff';
            c.font = '700 22px ui-monospace, monospace';
            c.fillText(stage.tag + ' · ' + Math.round(t.len) + ' M', 256, 102);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          })();

          // ── portal architecture ───────────────────────────────────────
          // Real buildings frame the mouth instead of three grey slabs: city
          // blocks stacked either side and above, so the bore opens out of a
          // built-up street the way a real tunnel does.
          const PORTAL_BLOCKS = [
            // [catalogId, x, height, zRot]
            ['tower2', -(INNER + 7.5), 26],
            ['tower2', INNER + 7.5, 26],
            ['blockC', -(INNER + 3.2), 15],
            ['blockC', INNER + 3.2, 15],
            ['blockD', -(INNER + 12.5), 19],
            ['blockD', INNER + 12.5, 19]
          ];

          [0, -t.len].forEach((zz, pi) => {
            const face = new THREE.Group();
            face.position.z = zz;
            // Structural ring: lintel + jambs. Thinner than before so it reads
            // as a portal lip, not a wall.
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(INNER * 2 + 4.0, 1.05, 0.9), concreteLite);
            lintel.position.set(0, 9.05, 0);
            face.add(lintel);
            [-1, 1].forEach((sd) => {
              const jamb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10, 0.9), concreteLite);
              jamb.position.set(sd * (INNER + 0.75), 5, 0);
              face.add(jamb);
            });
            // Overhead sign on the approach face only.
            if (pi === 0) {
              const sign = new THREE.Mesh(
                new THREE.PlaneGeometry(9.2, 2.3),
                new THREE.MeshBasicMaterial({ map: portalTex })
              );
              sign.position.set(0, 9.06, 0.52);
              face.add(sign);
            }
            // City blocks around the mouth, resolved later once GLBs land.
            face.userData.portalBlocks = PORTAL_BLOCKS;
            grp.add(face);
            grp.userData.faces = grp.userData.faces || [];
            grp.userData.faces.push(face);
          });

          raceGroup.add(grp);
          tunnels.push(grp);
        });

        return tunnels;
      }

      // Portals are authored before the GLBs finish streaming, so the blocks
      // around each mouth are added here once (idempotent, guarded).
      function dressTunnelPortals(THREE, tunnels, loader) {
        if (!loader || !window.__NITROUS_LOAD_PROP) return;
        const cat = window.__NITROUS_PROP_CATALOG || [];
        const entryOf = (id) => cat.find((p) => p.id === id);
        tunnels.forEach((grp) => {
          if (!grp.userData.faces || grp.userData.portalsDressed) return;
          grp.userData.portalsDressed = true;
          grp.userData.faces.forEach((face) => {
            (face.userData.portalBlocks || []).forEach(([id, x, height], bi) => {
              const entry = entryOf(id);
              if (!entry) return;
              window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
                if (!raw) return;
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                inner.add(obj);
                inner.position.set(x, 0, bi % 2 === 0 ? 2.5 : -3.5);
                inner.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
                face.add(inner);
              }, () => {});
            });
          });
        });
      }

      // Called from the frame loop. Only the bore the player is inside (or
      // about to reach) is made visible; the rest stay culled.
      function updateStageTunnels(tunnels, playerZ) {
        if (!tunnels || !tunnels.length) return;
        const LOOKAHEAD = 260;
        for (let i = 0; i < tunnels.length; i++) {
          const g = tunnels[i];
          const u = g.userData;
          const near = playerZ > u.zStart - LOOKAHEAD && playerZ < u.zEnd + 40;
          g.visible = near;
          u.inside = playerZ >= u.zStart && playerZ <= u.zEnd;
        }
      }
