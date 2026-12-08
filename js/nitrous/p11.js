/* js/nitrous/p11.js — highway: tunnel, road ribbons, lamps, city
   SPLIT PART 11 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
        colInst.instanceMatrix.needsUpdate = true;
        garageGroup.add(colInst);

        // The old open cyclorama cylinder is gone: p17 builds real walls with a
        // shutter and an office, and a backside-only cylinder inside them just
        // z-fought the panelling.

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
        // Verge / hardstanding. Previously a flat near-black card, which made
        // everything beside the textured road look like empty space.
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(420, 420),
          new THREE.MeshStandardMaterial({ color: 0x1d2129, roughness: 0.95, metalness: 0.05 })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(0, -0.06, -120);
        ground.receiveShadow = true;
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
        // UVs, once, static: U runs across the road, V runs along it. Without
        // this the asphalt texture had no coordinates and sampled as one flat
        // colour, so the surface read as painted plastic. V is authored against
        // absolute world Z so the grain is pinned to the road and streams
        // backwards past the car (uv.y = z_local / TILE) instead of sliding.
        roadUv = new Float32Array((ROAD_SEGS + 1) * 2 * 2);
        roadUv[0] = 0;
        roadUv[1] = 6 / 8;
        roadUv[2] = 1;
        roadUv[3] = 6 / 8;
        let uvAcc = 0;
        for (let i = 1; i <= ROAD_SEGS; i++) {
          const vi = i * 4;
          roadUv[vi] = 0;
          roadUv[vi + 1] = (6 - i * SEG_LEN) / 8;
          roadUv[vi + 2] = 1;
          roadUv[vi + 3] = (6 - i * SEG_LEN) / 8;
          uvAcc++;
        }
        roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUv, 2));
        roadGeo.setIndex(roadIdx);
        // Wet-asphalt with a real texture instead of a flat colour: a canvas
        // grain map plus a roughness map, so the surface has tooth under the
        // headlights and directional sheen down the camber. Tiling is along V
        // (the road's length) so the grain never stretches with the curve.
        const makeAsphaltTex = () => {
          const S = 256;
          const cv = document.createElement('canvas');
          cv.width = S; cv.height = S;
          const c = cv.getContext('2d');
          c.fillStyle = '#20242e';
          c.fillRect(0, 0, S, S);
          // aggregate speckle
          for (let i = 0; i < 5200; i++) {
            const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
            const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
            const v = ((i * 37) % 100) / 100;
            const shade = v > 0.7 ? 78 : (v > 0.35 ? 44 : 22);
            c.fillStyle = 'rgba(' + shade + ',' + shade + ',' + (shade + 6) + ',' + (0.25 + v * 0.45) + ')';
            c.fillRect(Math.abs(x) * S, Math.abs(y) * S, 1.6, 1.6);
          }
          // faint longitudinal wet streaks
          for (let i = 0; i < 26; i++) {
            const x = ((i * 71) % 256);
            c.fillStyle = 'rgba(150,170,200,' + (0.02 + (i % 5) * 0.008) + ')';
            c.fillRect(x, 0, 1 + (i % 3), S);
          }
          const tex = new THREE.CanvasTexture(cv);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          // U across 2 lanes, V one tile per 8 m of road (see the UV block).
          tex.repeat.set(3, 1);
          tex.anisotropy = 8;
          return tex;
        };
        const asphaltTex = makeAsphaltTex();
        const roadMesh = new THREE.Mesh(
          roadGeo,
          new THREE.MeshStandardMaterial({
            color: 0x2a2f3a,
            map: asphaltTex,
            roughness: 0.38,
            roughnessMap: asphaltTex,
            metalness: 0.45
          })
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
        const padMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
        for (let i = 0; i < 6; i++) {
          const pm = new THREE.Mesh(padGeo, padMat);
          pm.visible = false;
          raceGroup.add(pm);
          boostPadMeshes.push(pm);
        }

        // 16-Track collectible glowing metallic white N-DISC song pickups (reused pool of 8!)
        // Photographed N-DISC face. assets/models/props/ndisc-coin.png is a
        // cut-out of the real shop disc; we load it once, keep the alpha, and
        // mirror it on the back of the cylinder so the pickup still reads as a
        // coin from behind. Everything else (rim, halo, spin) is geometry, so
        // the coin no longer depends on a flat data-URL illustration.
        const makeDiscTex = () => {
          const pngRel = (window.__NITROUS_COIN_PNG) || 'assets/models/props/ndisc-coin.png';
          const pngUrl = new URL(pngRel, document.baseURI || location.href).href;
          const tex = new THREE.TextureLoader().load(pngUrl);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          tex.center.set(0.5, 0.5);
          // The cut-out is a top-down photo: the white card sits around 4
          // o'clock. Rotating the UVs a quarter turn puts the printed face
          // upright when the coin hangs on the road.
          tex.rotation = -Math.PI / 2;
          return tex;
        };
        // The face is a thin cylinder; the PNG is mapped on to it, so the
        // printed disc shows on both flat sides while the 0.14m edge stays
        // brushed metal. A torus gives it the machined lip a coin needs when it
        // spins edge-on to the camera.
        const discFaceGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.13, 32);
        discFaceGeo.rotateX(Math.PI / 2);
        const discFaceMat = new THREE.MeshStandardMaterial({
          map: makeDiscTex(), color: 0xffffff, roughness: 0.28, metalness: 0.62,
          transparent: true, alphaTest: 0.04, side: THREE.DoubleSide
        });
        const discRimGeo = new THREE.TorusGeometry(0.88, 0.075, 8, 32);
        const discRimMat = new THREE.MeshStandardMaterial({
          color: 0x9aa1a8, roughness: 0.3, metalness: 0.9, emissive: 0x14161a
        });
        // Cool ground halo stays, but softer: the coin itself is now the light.
        const discGlowGeo = new THREE.RingGeometry(0.95, 1.5, 24);
        discGlowGeo.rotateX(-Math.PI / 2);
        const discGlowMat = new THREE.MeshBasicMaterial({
          color: 0x9fd8ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false
        });
        for (let i = 0; i < 8; i++) {
          const dg = new THREE.Group();
          const spin = new THREE.Group();
          spin.add(new THREE.Mesh(discFaceGeo, discFaceMat), new THREE.Mesh(discRimGeo, discRimMat));
          spin.position.y = 1.12;
          const halo = new THREE.Mesh(discGlowGeo, discGlowMat);
          halo.position.y = 0.04;
          dg.add(spin, halo);
          // `spinYaw` gives every pickup its own phase so the eight on screen
          // never flip in lockstep; `bob` is the hover offset.
          dg.userData = { spin, spinYaw: Math.random() * Math.PI * 2 };
          dg.visible = false;
          raceGroup.add(dg);
          discMeshes.push(dg);
        }

        // ── ROUTE CITY GATES ──────────────────────────────────────────────
        // Four readable "arrival moments" that line up with ROUTE_SECTORS
        // (0 / 25 / 50 / 75 % of TOTAL_DIST): a painted start-line across the
        // tarmac plus paired roadside billboards carrying the city name.
        const CITY_GATES = [
          { z: Math.round(TOTAL_DIST * 0.25), name: 'HOUSTON',     tag: 'NIGHT LOOP',    accent: '#7c3aed', glow: 0x4c1d95, line: 0x7c3aed },
          { z: Math.round(TOTAL_DIST * 0.50), name: 'NEW YORK',    tag: 'TUNNEL RUN',    accent: '#e8e8e6', glow: 0x2b2f36, line: 0xe8e8e6 },
          { z: Math.round(TOTAL_DIST * 0.75), name: 'LOS ANGELES', tag: 'FINAL SPRINT',  accent: '#f59e0b', glow: 0x92400e, line: 0xf59e0b },
          { z: TOTAL_DIST,                    name: 'FINISH',      tag: 'NITROUS · BAY 19', accent: '#f8fafc', glow: 0x334155, line: 0xf8fafc }
        ];
        const cityMarks = [];

        function makeGateTex(name, tag, accent) {
          const cv = document.createElement('canvas');
          cv.width = 512; cv.height = 160;
          const c = cv.getContext('2d');
          c.fillStyle = '#080b11';
          c.fillRect(0, 0, 512, 160);
          c.fillStyle = accent;
          c.fillRect(0, 0, 512, 8);
          c.fillRect(0, 152, 512, 8);
          c.fillStyle = '#f8fafc';
          c.font = '900 62px "Arial Black", Impact, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(name, 256, 78);
          c.fillStyle = accent;
          c.font = '700 24px ui-monospace, monospace';
          c.fillText(tag, 256, 126);
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        }

        CITY_GATES.forEach((gate) => {
          const gg = new THREE.Group();
          gg.userData = { cityZ: gate.z };

          // Painted city start line across the road (emissive, no lighting cost).
          const line = new THREE.Mesh(
            new THREE.PlaneGeometry(ROAD_HALF * 2, 1.5),
            new THREE.MeshBasicMaterial({ color: gate.line, transparent: true, opacity: 0.72 })
          );
          line.rotation.x = -Math.PI / 2;
          line.position.y = 0.022;
          gg.add(line);

          // Two roadside billboard towers, one each side of the tarmac.
          const panelTex = makeGateTex(gate.name, gate.tag, gate.accent);
          const poleMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.55, metalness: 0.55 });
          [-1, 1].forEach((side) => {
            const tower = new THREE.Group();
            tower.position.set(side * (ROAD_HALF + 3.4), 0, 0);
            const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 4.6, 8), poleMat);
            p1.position.set(-1.9, 2.3, 0);
            const p2 = p1.clone();
            p2.position.x = 1.9;
            const panel = new THREE.Mesh(
              new THREE.PlaneGeometry(5.0, 1.56),
              new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, side: THREE.DoubleSide })
            );
            panel.position.set(0, 4.9, 0);
            panel.rotation.y = side > 0 ? -0.42 : 0.42;
            const cap = new THREE.Mesh(
              new THREE.BoxGeometry(5.3, 0.16, 0.2),
              new THREE.MeshStandardMaterial({ color: gate.glow, emissive: gate.glow, emissiveIntensity: 0.9, roughness: 0.6 })
            );
            cap.position.set(0, 4.06, 0);
            tower.add(p1, p2, panel, cap);
            gg.add(tower);
          });

          // Low glow kerb so the sector change is visible through fog.
          const kerb = new THREE.Mesh(
            new THREE.BoxGeometry(ROAD_HALF * 2 + 2.4, 0.22, 0.7),
            new THREE.MeshBasicMaterial({ color: gate.line, transparent: true, opacity: 0.5 })
          );
          kerb.position.set(0, 0.11, 0.9);
          gg.add(kerb);

          gg.visible = false;
          raceGroup.add(gg);
          cityMarks.push(gg);
        });
        raceGroup.userData.cityMarks = cityMarks;

        // Checkpoint gantries now sit on the city boundaries so each horizon
        // sign names the sector the player is about to enter.
        const pillarGeo = new THREE.BoxGeometry(0.45, 7.6, 0.45);
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
        const gantryMarks = [
          { z: Math.round(TOTAL_DIST * 0.25), lbl: 'HOUSTON · NIGHT LOOP', fg: '#c4b5fd' },
          { z: Math.round(TOTAL_DIST * 0.50), lbl: 'NEW YORK · TUNNEL RUN', fg: '#7dd3fc' },
          { z: Math.round(TOTAL_DIST * 0.75), lbl: 'LOS ANGELES · FINAL SPRINT', fg: '#fde047' },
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
          new THREE.MeshBasicMaterial({ color: 0xe8e8e6, transparent: true, opacity: 0.18 })
        );
        moon.position.set(0, 32, -260);
        raceGroup.add(moon);

        scene.add(raceGroup);

        // ── ROADSIDE DRESSING (real CC0 GLB trees + city blocks) ──────────
        // Placed at fixed distances so each city sector gets its own skyline
        // density: open trees out of Stuttgart, dense blocks into LA.
        function layoutRouteDressing() {
          if (!threeKit || !threeKit.GLTFLoader || !window.__NITROUS_LOAD_PROP) return;
          const cat = window.__NITROUS_PROP_CATALOG || [];
          const entryOf = (id) => cat.find((p) => p.id === id);
          const loader = makeGltfLoader(threeKit);
          // [catalogId, height, count, firstZ, spacing, lateralMin, lateralMax]
          const rows = [
            ['trees', 7.5, 14, 260, 190, 13.5, 26],
            ['building', 22, 9, 700, 430, 30, 52]
          ];
          rows.forEach(([id, height, count, firstZ, spacing, latMin, latMax]) => {
            const entry = entryOf(id);
            if (!entry) return;
            window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
              if (!raw) return;
              for (let i = 0; i < count; i++) {
                const absZ = firstZ + i * spacing + (i % 3) * 37;
                if (absZ > TOTAL_DIST + 300) break;
                const side = i % 2 === 0 ? -1 : 1;
                const lat = latMin + ((i * 7) % 100) / 100 * (latMax - latMin);
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001 && height > 0) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                inner.add(obj);
                inner.rotation.y = (i * 1.7) % (Math.PI * 2);
                inner.visible = false;
                raceGroup.add(inner);
                routeDressing.push({ absZ, x: side * (ROAD_HALF + lat), obj: inner });
              }
            }, () => {});
          });
        }
        layoutRouteDressing();

        // ── STAGE TUNNELS ─────────────────────────────────────────────────
        // One real bore per city (p19). Before this the only tunnel was the
        // 85m launch mouth, so "NEW YORK TUNNEL RUN" happened in open fog.
        const stageTunnels = buildStageTunnels(THREE, raceGroup, { roadHalf: ROAD_HALF });
        raceGroup.userData.stageTunnels = stageTunnels;

        // ── CITY SKY BACKDROPS ────────────────────────────────────────────
        // Painted horizon per stage (p21). Painted, not photographic: no
        // third-party imagery is bundled, and each city gets its own palette
        // and silhouette so the highway is never a flat colour at the end.
        const cityBackdrop = buildCityBackdrops(THREE, scene, CITY_GATES.length ? [
          { name: 'STUTTGART' }, { name: 'HOUSTON' }, { name: 'NEW YORK' }, { name: 'LOS ANGELES' }
        ] : []);
        raceGroup.userData.cityBackdrop = cityBackdrop;

        // ── PER-CITY SKYLINES ─────────────────────────────────────────────
        // Four dressing sets (p20) instead of one shared tree/building pass, so
        // Houston reads as refinery towers, New York as a midtown canyon, LA as
        // low blocks and palms.
        const skyLoader = makeGltfLoader(threeKit);
        const stageSkylines = skyLoader ? buildStageSkylines(THREE, raceGroup, skyLoader) : {};
        raceGroup.userData.stageSkylines = stageSkylines;

        // Real city blocks around each tunnel mouth (p19).
        if (skyLoader) dressTunnelPortals(THREE, stageTunnels, skyLoader);

        // ── SINGLE HERO PLAYER CAR (Porsche 911) ──────────────────
        // playerRig exists immediately but stays EMPTY and invisible until the
        // real GLB has landed, so no stand-in car (box or otherwise) is ever
        // shown while the model streams. The procedural silhouette is only
        // used as a last-resort fallback if the GLB cannot load at all.
        playerRig = new THREE.Group();
        playerRig.visible = false;
        playerWheels = [];
        playerFlames = null;
        scene.add(playerRig);
        // Exposed for runtime fixes / prop placement.
        window.__nitrousPlayerRig = playerRig;
        window.__nitrousScene = scene;
        // p23..p26 run outside this IIFE and need the same Draco-aware loader.
        window.__NITROUS_MAKE_LOADER = makeGltfLoader;
        window.__nitrousGarage = garageGroup;
        window.__nitrousRace = raceGroup;

        const carVeil = viewport.querySelector('[data-n="car-veil"]');
        const glbReady = () => {
          try {
            playerRig.visible = true;
            if (carVeil) carVeil.classList.add('is-done');
            playerRig.position.y = (mode === 'garage') ? 0.10 : 0;
            // Roll the car in rather than popping it into frame: the rig is
            // driven from the garage branch of the frame loop, so it only has
            // to be flagged here.
            if (mode === 'garage') { carRollInT = 1; }
            window.dispatchEvent(new CustomEvent('nitrous:car-ready'));
          } catch {}
        };

        if (threeKit && threeKit.GLTFLoader) {
          try {
            // One shared factory (p01) so every loader in the mode gets Draco.
            const loader = makeGltfLoader(threeKit);
            const glbUrl = new URL(PORSCHE_GLB_REL, document.baseURI || window.location.href).href;
            carRetried = false;
            const loadCarGlb = (url) => loader.load(url, (gltf) => {
              if (destroyed || !gltf || !gltf.scene) return;
              const m = gltf.scene;
              // The 911 GLB ships a baked ground/shadow quad ("Plane", a flat
              // 0.02 m sliver spanning the full 2.8 m width at y = -0.62). Left
              // in it draws a grey slab under the car, and because it is the
              // lowest thing in the file the sit-on-floor offset parks the
              // TYRES below the road. Strip any mesh that is both flat in Y and
              // much wider than it is thick.
              const doomed = [];
              m.updateMatrixWorld(true);
              // Car-sized reference, so the thresholds are scale-independent:
              // the plane we want gone spans the whole car and is paper-thin.
              const carBox0 = new THREE.Box3().setFromObject(m);
              const carLen = Math.max(0.01, carBox0.max.z - carBox0.min.z);
              m.traverse((o) => {
                if (!o.isMesh || !o.geometry) return;
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
                const h = b.max.y - b.min.y;                       // thickness
                const span = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
                // Wall-thin AND most of the car's length: nothing on a car is
                // both. The 919's smallest real parts are 0.03 m tall but only
                // 0.06 m across, so those are safe.
                if (h < carLen * 0.01 && span > carLen * 0.5) doomed.push(o);
              });
              doomed.forEach((o) => { if (o.parent) o.parent.remove(o); });
              if (doomed.length) console.info('[nitrous] stripped', doomed.length, 'baked ground plane(s) from the car GLB');

              const box = new THREE.Box3().setFromObject(m);
              const sz = box.getSize(new THREE.Vector3());
              // Scale from the car's LONGEST horizontal axis, not from Z.
              // The 919 is authored with its length along Z, but a model whose
              // length runs along X would be sized wrong by a Z-only divisor:
              // a 2 m-wide car would be blown up to a 4.45 m "length", i.e. the
              // car arrives roughly twice real size and looks like a pod.
              const footprint = Math.max(sz.x, sz.z);
              const scale = 4.45 / Math.max(0.01, footprint);
              m.scale.setScalar(scale);
              box.setFromObject(m);
              const ctr = box.getCenter(new THREE.Vector3());
              m.position.set(-ctr.x, -box.min.y, -ctr.z);
              const holder = new THREE.Group();
              holder.add(m);
              // Which way does the nose point? Measured, never assumed — the
              // two vendored cars point OPPOSITE ways and p01 documents how each
              // was established. The 919's nose is at -Z (rear wing at
              // z +1.0..+2.6); the 911's is at +Z (front bumper at z +1.5..+2.2,
              // rear window at -1.6..-0.9). Getting this wrong points the car
              // down the road backwards.
              // The race runs toward -Z, so a car already facing -Z is left alone.
              holder.rotation.y = noseFacesPositiveZ(THREE, m) ? Math.PI : 0;
              window.__NITROUS_CAR_YAW = holder.rotation.y;
              console.info('[nitrous] hero car nose',
                noseFacesPositiveZ(THREE, m) ? 'faces +Z -> turned 180\u00b0' : 'faces -Z -> left alone');
              // THE SHADOW BUG: the GLB meshes were never flagged as casters.
              // The studio key light is a shadow-casting directional light with
              // a 2048 map and a tighter frustum than the car's footprint, and
              // every mesh had castShadow = false, so it projected nothing —
              // the car appeared to float on a painted decal. Flag them here and
              // widen the light frustum in p10.
              m.traverse((o) => {
                if (o.isMesh) {
                  o.castShadow = true;
                  o.receiveShadow = false;   // self-shadowing on a car reads as dirt
                  if (o.material) {
                    o.material.shadowSide = THREE.FrontSide;
                  }
                }
              });
              playerWheels = applyWhiteNo19Materials(THREE, m);
              /* Re-seat AFTER the material pass, because that pass is also what
               * splits the baked wheels into corner pivots and rewrites their
               * triangles. Doing it before meant the car was positioned using
               * bounds that no longer described the geometry that ships, and it
               * ended up sunk ~0.2 m into the road. Seat against final geometry.
               */
              m.updateMatrixWorld(true);
              const seatBox = new THREE.Box3().setFromObject(m);
              if (isFinite(seatBox.min.y) && Math.abs(seatBox.min.y) > 0.005) {
                m.position.y -= seatBox.min.y;
                m.updateMatrixWorld(true);
              }
              window.__NITROUS_SEAT = {
                settledMinY: +new THREE.Box3().setFromObject(m).min.y.toFixed(4),
                modelY: +m.position.y.toFixed(4)
              };
              // Clean normalized template for the five highway rivals.
              cachedGlbTemplate = m.clone(true);
              attachNo19Livery(holder, m);
              // Upgrade any already-spawned highway rivals in place.
              rivals.forEach((rv, ri) => {
                const upgraded = buildRivalCarFromGlb(ri);
                if (upgraded && raceGroup) {
                  if (rv.mesh) raceGroup.remove(rv.mesh);
                  raceGroup.add(upgraded);
                  rv.mesh = upgraded;
                  rv.wheels = [];
                }
              });
              // Contact shadow. Real light-cast shadows now exist, so this is
              // only the ambient-occlusion dapple directly under the sills and
              // tyres — it is deliberately small and soft rather than a hard
              // black slab the size of the whole car.
              const contactTex = (() => {
                const cv = document.createElement('canvas');
                cv.width = 128; cv.height = 256;
                const c = cv.getContext('2d');
                const g = c.createRadialGradient(64, 128, 8, 64, 128, 118);
                g.addColorStop(0, 'rgba(0,0,0,0.62)');
                g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
                g.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = g;
                c.fillRect(0, 0, 128, 256);
                const t = new THREE.CanvasTexture(cv);
                return t;
              })();
              const sh = new THREE.Mesh(
                new THREE.PlaneGeometry(2.3, 5.0),
                new THREE.MeshBasicMaterial({
                  map: contactTex, transparent: true, opacity: 0.72,
                  depthWrite: false, blending: THREE.NormalBlending
                })
              );
              sh.rotation.x = -Math.PI / 2;
              sh.position.y = 0.012;
              sh.renderOrder = 1;
              holder.add(sh);
              // N2O plume. No aero geometry is added to the car — this is exhaust
              // gas only: three nested cones per pipe (dense white core, softer
              // white mid, faint grey tail) plus a pale ground glow, so it reads
              // as a white plume the way the loader screen does rather than a
              // flat white sticker.
              const fl = new THREE.Group();
              const plumeCone = (r, h, op, tint) => new THREE.Mesh(
                new THREE.ConeGeometry(r, h, 12, 1, true),
                new THREE.MeshBasicMaterial({
                  color: tint, transparent: true, opacity: op,
                  blending: THREE.AdditiveBlending, depthWrite: false
                })
              );
              [-0.38, 0.38].forEach((fx) => {
                const core = plumeCone(0.085, 1.15, 0.95, 0xffffff);
                core.rotation.x = Math.PI / 2;
                core.position.set(fx, 0.32, 2.52);
                const mid = plumeCone(0.16, 1.65, 0.42, 0xf2f5f8);
                mid.rotation.x = Math.PI / 2;
                mid.position.set(fx, 0.32, 2.78);
                const tail = plumeCone(0.26, 2.25, 0.16, 0xd8dde4);
                tail.rotation.x = Math.PI / 2;
                tail.position.set(fx, 0.33, 3.05);
                fl.add(core, mid, tail);
              });
              // Pale pool of light on the asphalt behind the pipes.
              const glow = new THREE.Mesh(
                new THREE.PlaneGeometry(2.4, 3.2),
                new THREE.MeshBasicMaterial({
                  color: 0xffffff, transparent: true, opacity: 0.22,
                  blending: THREE.AdditiveBlending, depthWrite: false
                })
              );
              glow.rotation.x = -Math.PI / 2;
              glow.position.set(0, 0.03, 3.1);
              fl.add(glow);
              fl.visible = false;

              // Swap the empty rig over to the real car.
              playerRig.clear();
              playerRig.add(holder);
              playerRig.add(fl);
              // The rig also carries the flame billboards and their ground glow,
              // so its bounds are not the car's. Expose the car group itself for
              // measurement and debugging.
              window.__nitrousCarHolder = holder;
              playerFlames = fl;
              glbReady();
            }, undefined, (err) => {
              // ── GLB OR NOTHING ──────────────────────────────────────────
              // This used to build a procedural stand-in car on failure. The
              // user's rule is explicit: never fall back to JS, always use the
              // GLB. A stand-in that looks nothing like the hero car is worse
              // than an empty bay, because it silently hides the real problem.
              // So: reveal the failure, and try once more with a cache-buster
              // in case it was a stale/CDN-mangled response.
              console.error('[nitrous] hero car GLB failed to load:', err && err.message);
              if (carVeil) carVeil.classList.add('is-done');
              const box = viewport.querySelector('[data-n="car-error"]');
              if (box) box.hidden = false;
              if (!carRetried && !destroyed) {
                carRetried = true;
                setTimeout(() => {
                  if (destroyed) return;
                  loadCarGlb(glbUrl + (glbUrl.indexOf('?') < 0 ? '?retry=1' : '&retry=1'));
                }, 900);
              }
            });
            loadCarGlb(glbUrl);
          } catch (err) {
            console.warn('[nitrous] car loader unavailable', err);
          }
        } else {
          // No GLTFLoader at all: do not fake a car.
          console.error('[nitrous] no GLTFLoader available, hero car cannot load');
          if (carVeil) carVeil.classList.add('is-done');
        }
        // Safety: never leave the veil up if the loader silently stalls.
        setTimeout(() => { if (carVeil && !playerRig.children.length) carVeil.classList.add('is-done'); }, 12000);
      }

      // ── Race, Showroom Orbit & Smoke Plume VFX State ───────────────────────
      let W = 1280, H = 720;
