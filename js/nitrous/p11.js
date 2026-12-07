/* js/nitrous/p11.js — highway: tunnel, road ribbons, lamps, city
   SPLIT PART 11 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
        colInst.instanceMatrix.needsUpdate = true;
        garageGroup.add(colInst);

        // Curved light architectural concrete gallery perimeter wall
        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(16.5, 16.5, 10, 36, 1, true),
          new THREE.MeshStandardMaterial({ color: 0xe6e6e2, roughness: 0.9, side: THREE.BackSide })
        );
        wall.position.y = 5;
        garageGroup.add(wall);

        scene.add(garageGroup);

        // ── HIGHWAY RACE GROUP (~12 draw calls for the ENTIRE 3D world!) ───
        raceGroup = new THREE.Group();
        raceGroup.visible = false;

        // PR #64: Stuttgart Bright Concrete Acoustic-Pyramid Launch Tunnel (z = 6..-56)
        const tunnelGrp = new THREE.Group();
        const tWallMat = new THREE.MeshStandardMaterial({ color: 0xdad9d5, roughness: 0.82, metalness: 0.05 });
        const tSideL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 66), tWallMat);
        tSideL.position.set(-8.6, 4.1, -24); tunnelGrp.add(tSideL);
        const tSideR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 66), tWallMat);
        tSideR.position.set(8.6, 4.1, -24); tunnelGrp.add(tSideR);
        const tRoof = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.5, 66), tWallMat);
        tRoof.position.set(0, 8.2, -24); tunnelGrp.add(tRoof);
        // Repeating acoustic pyramid wedges inside tunnel walls (1 InstancedMesh = 1 draw call!)
        const pyrGeo = new THREE.ConeGeometry(0.85, 0.55, 4);
        const pyrMat = new THREE.MeshStandardMaterial({ color: 0xc9c8c3, roughness: 0.78 });
        const pyrInst = new THREE.InstancedMesh(pyrGeo, pyrMat, 64);
        let pi = 0;
        for (let iz = 0; iz < 16; iz++) {
          for (let iy = 0; iy < 2; iy++) {
            const pz = 2 - iz * 3.8;
            const py = 2.0 + iy * 2.4;
            dummy.position.set(-8.15, py, pz); dummy.rotation.set(0, Math.PI / 4, -Math.PI / 2); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
            pyrInst.setMatrixAt(pi++, dummy.matrix);
            dummy.position.set(8.15, py, pz); dummy.rotation.set(0, Math.PI / 4, Math.PI / 2); dummy.updateMatrix();
            pyrInst.setMatrixAt(pi++, dummy.matrix);
          }
        }
        pyrInst.instanceMatrix.needsUpdate = true;
        tunnelGrp.add(pyrInst);
        // Overhead white light strips inside Stuttgart tunnel
        const tStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (let sz = 0; sz > -56; sz -= 9) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.09, 0.38), tStripMat);
          st.position.set(0, 7.88, sz); tunnelGrp.add(st);
        }
        // Overhead "NITROUS STUTTGART" portal sign
        const pCv = document.createElement('canvas');
        pCv.width = 512; pCv.height = 128;
        const pg = pCv.getContext('2d');
        pg.fillStyle = '#141416'; pg.fillRect(0, 0, 512, 128);
        pg.fillStyle = '#ffffff'; pg.font = '900 44px "Arial Black", sans-serif';
        pg.textAlign = 'center'; pg.fillText('NITROUS', 256, 58);
        pg.fillStyle = '#d4d4d0'; pg.font = '700 22px ui-monospace, monospace';
        pg.fillText('STUTTGART  ·  EXIT 01', 256, 98);
        const portalBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pCv) }));
        portalBanner.position.set(0, 6.4, -22);
        tunnelGrp.add(portalBanner);
        raceGroup.add(tunnelGrp);
        raceGroup.userData.launchTunnel = tunnelGrp;

        // Ground plain
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(420, 420),
          new THREE.MeshBasicMaterial({ color: 0x050811 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(0, -0.06, -120);
        raceGroup.add(ground);

        // 1 dynamic wet-asphalt curved road BufferGeometry
        roadGeo = new THREE.BufferGeometry();
        roadPos = new Float32Array((ROAD_SEGS + 1) * 2 * 3);
        const roadIdx = [];
        for (let i = 0; i < ROAD_SEGS; i++) {
          const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
          roadIdx.push(a, c, b, b, c, d);
        }
        roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
        roadGeo.setIndex(roadIdx);
        const roadMesh = new THREE.Mesh(
          roadGeo,
          new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.32, metalness: 0.42 })
        );
        roadMesh.frustumCulled = false;
        roadMesh.receiveShadow = true;
        raceGroup.add(roadMesh);

        // 2 single dynamic concrete barrier ribbons (left & right)
        function makeWallRibbon(col) {
          const geo = new THREE.BufferGeometry();
          const pos = new Float32Array((ROAD_SEGS + 1) * 2 * 3);
          const idx = [];
          for (let i = 0; i < ROAD_SEGS; i++) {
            const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
            idx.push(a, b, c, b, d, c);
          }
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          geo.setIndex(idx);
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
          m.frustumCulled = false;
          raceGroup.add(m);
          return { geo, pos };
        }
        const wl = makeWallRibbon(0x28334a); wallLGeo = wl.geo; wallLPos = wl.pos;
        const wr = makeWallRibbon(0x28334a); wallRGeo = wr.geo; wallRPos = wr.pos;

        // Instanced dashed center + lane stripes (1 draw call for 52 stripes!)
        stripeInst = new THREE.InstancedMesh(
          new THREE.PlaneGeometry(0.22, 3.1),
          new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.8 }),
          STRIPE_COUNT * 2
        );
        stripeInst.frustumCulled = false;
        raceGroup.add(stripeInst);

        // Instanced street light poles (1 draw call for 32 poles!)
        poleInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(0.16, 6.4, 0.16),
          new THREE.MeshBasicMaterial({ color: 0x334155 }),
          POLE_COUNT * 2
        );
        poleInst.frustumCulled = false;
        raceGroup.add(poleInst);

        // Instanced glowing LED overhead lamps (1 draw call for 32 lamps!)
        lampInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1.75, 0.14, 0.24),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
          POLE_COUNT * 2
        );
        lampInst.frustumCulled = false;
        raceGroup.add(lampInst);

        // Instanced night LA / Autobahn skyline towers (1 draw call for 22 buildings!)
        towerInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial({ color: 0x0e1526, emissive: 0x0b1730, roughness: 0.7 }),
          TOWER_COUNT
        );
        towerInst.frustumCulled = false;
        raceGroup.add(towerInst);

        // Glowing cyan N2O highway boost strips
        const padGeo = new THREE.PlaneGeometry(2.1, 5.2);
        padGeo.rotateX(-Math.PI / 2);
        const padMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(padGeo, padMat);
          pm.visible = false;
          raceGroup.add(pm);
          boostPadMeshes.push(pm);
        }

        // 16-Track collectible glowing metallic white N-DISC song pickups (reused pool of 8!)
        const makeDiscTex = () => {
          // Prefer shared coin data-URL (js/mg-nitrous-coin.js); fallback to drawn disc
          const coinSrc = (typeof window !== 'undefined' && window.__NITROUS_COIN_DATAURL) || COIN_DATAURL || '';
          if (coinSrc) {
            const tex = new THREE.TextureLoader().load(coinSrc);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          }
          const cv = document.createElement('canvas');
          cv.width = 128; cv.height = 128;
          const c = cv.getContext('2d');
          c.fillStyle = '#c8c8cc';
          c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#9a9aa0';
          c.beginPath(); c.arc(64, 64, 48, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#2a2a2e';
          c.beginPath(); c.arc(64, 64, 22, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#e8c84a';
          c.beginPath(); c.arc(64, 64, 16, 0, Math.PI * 2); c.fill();
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };
        const discRimGeo = new THREE.TorusGeometry(0.92, 0.08, 8, 22);
        const discRimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const discFaceGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.14, 22);
        discFaceGeo.rotateX(Math.PI / 2);
        const discFaceMat = new THREE.MeshBasicMaterial({ map: makeDiscTex() });
        const discGlowGeo = new THREE.RingGeometry(0.95, 1.45, 22);
        discGlowGeo.rotateX(-Math.PI / 2);
        const discGlowMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
        for (let i = 0; i < 8; i++) {
          const dg = new THREE.Group();
          const spin = new THREE.Group();
          spin.add(new THREE.Mesh(discFaceGeo, discFaceMat), new THREE.Mesh(discRimGeo, discRimMat));
          spin.position.y = 1.25;
          const halo = new THREE.Mesh(discGlowGeo, discGlowMat);
          halo.position.y = 0.04;
          dg.add(spin, halo);
          dg.userData = { spin };
          dg.visible = false;
          raceGroup.add(dg);
          discMeshes.push(dg);
        }

        // PR #59: 3D Highway Checkpoint Gantry Arches (1000M..4000M + FINISH!)
        const pillarGeo = new THREE.BoxGeometry(0.45, 7.6, 0.45);
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
        const gantryMarks = [
          { z: 1000, lbl: '1000M · SECTOR 1', fg: '#7dd3fc' },
          { z: 2000, lbl: '2000M · SECTOR 2', fg: '#7dd3fc' },
          { z: 3000, lbl: '3000M · SECTOR 3', fg: '#7dd3fc' },
          { z: 4000, lbl: '4000M · FINAL SPRINT', fg: '#fde047' },
          { z: TOTAL_DIST, lbl: 'FINISH · NITROUS', fg: '#ffffff' }
        ];
        gantryMarks.forEach((gm) => {
          const gg = new THREE.Group();
          const pl = new THREE.Mesh(pillarGeo, pillarMat); pl.position.set(-ROAD_HALF - 0.5, 3.8, 0);
          const pr = new THREE.Mesh(pillarGeo, pillarMat); pr.position.set(ROAD_HALF + 0.5, 3.8, 0);
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(ROAD_HALF * 2 + 1.2, 1.55),
            new THREE.MeshBasicMaterial({ map: makeBannerTex(gm.lbl, gm.z === TOTAL_DIST ? '#0c4a6e' : '#090d16', gm.fg), side: THREE.DoubleSide })
          );
          sign.position.set(0, 6.8, 0);
          gg.add(pl, pr, sign);
          gg.userData = { zMark: gm.z };
          gg.visible = false;
          raceGroup.add(gg);
          gantryMeshes.push(gg);
        });

        // Distant moon / cyan horizon glow
        const moon = new THREE.Mesh(
          new THREE.CircleGeometry(14, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18 })
        );
        moon.position.set(0, 32, -260);
        raceGroup.add(moon);

        scene.add(raceGroup);

        // ── SINGLE HERO PLAYER CAR (No. 19 Porsche!) ───────────────────────
        playerRig = new THREE.Group();
        playerFallback = buildFallbackPorsche(THREE, false);
        playerRig.add(playerFallback.group);
        playerWheels = playerFallback.wheels;
        playerFlames = playerFallback.flames;
        scene.add(playerRig);

        // Stream vendored real 3D white Porsche 911 GLB asynchronously via Draco (non-blocking!)
        if (threeKit && threeKit.GLTFLoader && threeKit.DRACOLoader) {
          try {
            const loader = new threeKit.GLTFLoader();
            const draco = new threeKit.DRACOLoader();
            draco.setDecoderPath(new URL('assets/models/draco/', document.baseURI || window.location.href).href);
            loader.setDRACOLoader(draco);
            const glbUrl = new URL(PORSCHE_GLB_REL, document.baseURI || window.location.href).href;
            loader.load(glbUrl, (gltf) => {
              if (destroyed || !gltf || !gltf.scene) { try { draco.dispose(); } catch {} return; }
              const m = gltf.scene;
              const box = new THREE.Box3().setFromObject(m);
              const sz = box.getSize(new THREE.Vector3());
              const scale = 4.45 / Math.max(0.01, sz.z);
              m.scale.setScalar(scale);
              box.setFromObject(m);
              const ctr = box.getCenter(new THREE.Vector3());
              m.position.set(-ctr.x, -box.min.y, -ctr.z);
              const holder = new THREE.Group();
              holder.add(m);
              holder.rotation.y = Math.PI; // face -Z down the highway
              const glbWheels = applyWhiteNo19Materials(THREE, m);
              // Cache clean normalized GLB template for upgrading highway rivals to real 3D Porsches!
              cachedGlbTemplate = m.clone(true);
              attachNo19AeroAndDecals(holder);
              // Upgrade any already-spawned highway rivals in place
              rivals.forEach((rv, ri) => {
                const upgraded = buildRivalCarFromGlb(ri);
                if (upgraded && raceGroup) {
                  if (rv.mesh) raceGroup.remove(rv.mesh);
                  raceGroup.add(upgraded);
                  rv.mesh = upgraded;
                  rv.wheels = [];
                }
              });
              const sh = new THREE.Mesh(
                new THREE.PlaneGeometry(2.55, 5.15),
                new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.58, depthWrite: false })
              );
              sh.rotation.x = -Math.PI / 2;
              sh.position.y = 0.02;
              holder.add(sh);
              const fl = new THREE.Group();
              const flMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
              [-0.42, 0.42].forEach((fx) => {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.0, 8), flMat);
                cone.rotation.x = Math.PI / 2;
                cone.position.set(fx, 0.34, 2.55);
                fl.add(cone);
              });
              fl.visible = false;
              // PR #64: Endurance LMP1 aero package (white shark fin + elevated twin-plane white rear wing, matches image-265 silhouette)
              const aeroWhite = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.16, metalness: 0.18 });
              const aeroCarbon = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.42, metalness: 0.45 });
              const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 1.48), aeroWhite);
              sharkFin.position.set(0, 1.18, 1.15);
              holder.add(sharkFin);
              const wingDeck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.05, 0.44), aeroWhite);
              wingDeck.position.set(0, 1.24, 2.02);
              wingDeck.rotation.x = 0.09;
              holder.add(wingDeck);
              [-0.96, 0.96].forEach((wx) => {
                const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.56), aeroWhite);
                ep.position.set(wx, 1.18, 2.04);
                holder.add(ep);
              });
              [-0.44, 0.44].forEach((sx) => {
                const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.2), aeroCarbon);
                strut.position.set(sx, 1.0, 1.96);
                holder.add(strut);
              });
              const frontSplit = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.05, 0.48), aeroCarbon);
              frontSplit.position.set(0, 0.12, -2.14);
              holder.add(frontSplit);

              playerRig.remove(playerFallback.group);
              playerRig.add(holder);
              playerRig.add(fl);
              playerWheels = glbWheels;
              playerFlames = fl;
              try { draco.dispose(); } catch {}
            }, undefined, () => { try { draco.dispose(); } catch {} });
          } catch {}
        }
      }

      // ── Race, Showroom Orbit & Smoke Plume VFX State ───────────────────────
      let W = 1280, H = 720;
