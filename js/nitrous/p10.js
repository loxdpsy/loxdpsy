/* js/nitrous/p10.js — turntable, vitrines, desk, crew, hero car GLB
   SPLIT PART 10 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
          try {
            const pmrem = new THREE.PMREMGenerator(renderer);
            envTarget = pmrem.fromScene(new threeKit.RoomEnvironment(), 0.04);
            scene.environment = envTarget.texture;
            pmrem.dispose();
          } catch {}
        }

        camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.15, 320);

        // ── Soft studio light rig ────────────────────────────────────────
        // Three-point gallery lighting: broad sky/ground ambient, a soft key
        // from high front-right, a cool fill opposite it, and a low rim to
        // separate the white car from the white wall. Shadows are PCF-soft
        // (see renderer setup in p08) on a single 2048 key map.
        scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd0cb, 1.45));
        const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.75);
        keyLight.position.set(6.5, 14, 9);
        keyLight.target.position.set(0, 0, 0);
        scene.add(keyLight.target);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.near = 1;
        // The frustum has to cover the whole turntable plus the car's swing
        // during the roll-in (~7 m), otherwise the car is half in and half out
        // of the shadow map and its shadow gets clipped mid-body.
        keyLight.shadow.camera.far = 70;
        keyLight.shadow.camera.left = -22;
        keyLight.shadow.camera.right = 22;
        keyLight.shadow.camera.top = 22;
        keyLight.shadow.camera.bottom = -22;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.022;
        keyLight.shadow.radius = 3;
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xdfe8f5, 0.55);
        fillLight.position.set(-9, 6, 7);
        scene.add(fillLight);
        const rimLight = new THREE.DirectionalLight(0xeef2f7, 0.85);
        rimLight.position.set(-10, 8, -14);
        scene.add(rimLight);

        // Expose the rig so the race can re-balance it per city (p20). The
        // garage keeps the studio values; only the highway swaps atmosphere.
        // Ceiling bounce: one broad downward key that stands in for the light
        // coming back off the slab in p17. Without it the car's roof and the
        // tops of the props sat in dead shadow while the floor was bright,
        // which is what made the bay read flat.
        const bounceLight = new THREE.DirectionalLight(0xffffff, 0.42);
        bounceLight.position.set(0, 18, 2.5);
        bounceLight.target.position.set(0, 0, 0);
        scene.add(bounceLight, bounceLight.target);

        const studioLights = {
          hemi: scene.children.find((o) => o.isHemisphereLight) || null,
          key: keyLight, fill: fillLight, rim: rimLight, bounce: bounceLight
        };
        window.__nitrousLights = studioLights;

        dummy = new THREE.Object3D();

        // ── BRIGHT ARCHITECTURAL WHITE GARAGE STUDIO (PR #64 original 3D geometry) ──
        garageGroup = new THREE.Group();
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(30, 48),
          new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.42, metalness: 0.08 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        garageGroup.add(floor);

        // Subtle dark concrete floor seam grid lines
        const gridMat = new THREE.MeshBasicMaterial({ color: 0xbcbcb6, transparent: true, opacity: 0.55 });
        for (let gi = -3; gi <= 3; gi++) {
          const lx = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.03), gridMat);
          lx.rotation.x = -Math.PI / 2; lx.position.set(0, 0.004, gi * 3.4);
          garageGroup.add(lx);
          const lz = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 24), gridMat);
          lz.rotation.x = -Math.PI / 2; lz.position.set(gi * 3.4, 0.004, 0);
          garageGroup.add(lz);
        }

        // NITROUS wordmark wall. It used to be a free-standing 24m slab at
        // z=-9.2 floating in an open studio; with the bay closed in (p17) it is
        // now a panelled feature wall hung on the real back wall instead.
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.88, metalness: 0.02 });
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 5.6, 0.24), wallMat);
        backWall.position.set(0, 3.6, -15.62);
        garageGroup.add(backWall);

        const signCv = document.createElement('canvas');
        signCv.width = 1024; signCv.height = 256;
        const sg = signCv.getContext('2d');
        sg.fillStyle = '#eeeeea'; sg.fillRect(0, 0, 1024, 256);
        sg.fillStyle = '#181818'; sg.font = '900 132px "Arial Black", Impact, sans-serif';
        sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.fillText('NITROUS', 512, 118);
        sg.fillStyle = '#666662'; sg.font = '700 22px ui-monospace, monospace';
        sg.fillText('STUTTGART  ·  ENGINEERED ON THE ROAD', 512, 204);
        const signTex = new THREE.CanvasTexture(signCv);
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.85), new THREE.MeshBasicMaterial({ map: signTex }));
        signMesh.position.set(0, 3.85, -15.48);
        garageGroup.add(signMesh);

        // 3 tall glass vitrine collection cases (right wall — COLLECTION preset!)
        const pedMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.55 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.25 });
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.35, metalness: 0.7 });
        [-2.2, 0.2, 2.6].forEach((vz, vi) => {
          const vit = new THREE.Group();
          vit.position.set(6.9, 0, vz - 1.2);
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 1.15), pedMat);
          base.position.y = 0.45; vit.add(base);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), frameMat);
          cap.position.y = 2.65; vit.add(cap);
          const caseBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.72, 1.1), glassMat);
          caseBox.position.y = 1.76; vit.add(caseBox);
          // Unique artifact inside each vitrine (helmet / jacket / metallic mask)
          if (vi === 0) {
            const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.15, metalness: 0.2 }));
            helm.position.y = 1.48; vit.add(helm);
            const vis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.05, metalness: 0.9 }));
            vis.position.set(-0.14, 1.5, 0); vit.add(vis);
          } else if (vi === 1) {
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.26), new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.65 }));
            torso.position.y = 1.62; vit.add(torso);
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.4 }));
            stripe.position.y = 1.78; vit.add(stripe);
          } else {
            const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.12, metalness: 0.95 }));
            disc.rotation.z = Math.PI / 2; disc.position.y = 1.58; vit.add(disc);
          }
          garageGroup.add(vit);
        });

        // Studio reels animation hook is kept but no longer backed by a box
        // desk: the mixing console was replaced by real CC0 furniture GLBs
        // (see the prop layout below). The reels just stay empty/static.
        garageGroup.userData.studioReels = [];

        // Sleek elevated circular white gallery turntable
        turntable = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(3.45, 3.65, 0.10, 48),
          new THREE.MeshStandardMaterial({ color: 0x20252f, roughness: 0.20, metalness: 0.65 })
        );
        pad.position.y = 0.05;
        turntable.add(pad);

        const padRing = new THREE.Mesh(
          new THREE.RingGeometry(3.48, 3.60, 64),
          new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        padRing.rotation.x = -Math.PI / 2;
        padRing.position.y = 0.106;
        turntable.add(padRing);

        // Inner hairline architectural compass ring & 4 cardinal ticks
        const innerRing = new THREE.Mesh(
          new THREE.RingGeometry(3.24, 3.27, 64),
          new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.34 })
        );
        innerRing.rotation.x = -Math.PI / 2;
        innerRing.position.y = 0.105;
        turntable.add(innerRing);
        const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
        for (let t = 0; t < 4; t++) {
          const ta = (t * Math.PI) / 2;
          const tk = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.42), tickMat);
          tk.rotation.x = -Math.PI / 2;
          tk.rotation.z = ta;
          tk.position.set(Math.sin(ta) * 3.85, 0.02, Math.cos(ta) * 3.85);
          turntable.add(tk);
        }

        // Toggleable twin studio headlight beam cones ([H] key)
        garageBeams = new THREE.Group();
        const beamGeo = new THREE.ConeGeometry(1.15, 5.4, 20, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xf8fafc, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false
        });
        [-0.72, 0.72].forEach((bx) => {
          const cone = new THREE.Mesh(beamGeo, beamMat);
          cone.rotation.x = Math.PI / 2;
          cone.position.set(bx, 0.56, -4.6);
          garageBeams.add(cone);
        });
        turntable.add(garageBeams);
        garageGroup.add(turntable);

        // Enclosed bay shell + pit-lane dressing (p17/p18). The old studio
        // was one flat disc and a single back wall, which read as fog above
        // the car; these two builders close the room in.
        buildGarageShell(THREE, garageGroup, { radius: 16.5 });
        buildGarageDressing(THREE, garageGroup, { radius: 16.5 });

        // ── REAL CC0 GLB PROPS AROUND THE TURNTABLE ───────────────────────
        // Loaded from assets/models/props/ via the catalog in
        // js/mg-nitrous-props.js. Positions sit on a ~5.9m radius so nothing
        // intersects the turntable (r 3.65) or the perimeter wall (r 16.5).
        const propRoot = new THREE.Group();
        propRoot.name = 'nitrous-garage-props';
        garageGroup.add(propRoot);
        window.__nitrousPropRoot = propRoot;

        // [catalog id, x, z, target height (m), yaw]
        // The ring is wider now that the bay is a closed room: the inner radius
        // stays clear of the turntable (r 3.65) and the outer edge stops short
        // of the walls/mezzanine from p17.
        const GARAGE_PROP_PLAN = [
          ['bookshelf', -6.10, -3.40, 2.30,  0.55],
          ['couch',     -5.55,  3.90, 0.95, -2.35],
          ['chair',     -3.95,  5.50, 1.02, -2.60],
          ['table',      5.10,  4.30, 0.76,  2.30],
          ['plant',      6.30, -2.60, 1.80,  0.90],
          ['lamp',       7.20,  0.60, 1.90,  0.00],
          ['shelf',     -7.40,  0.20, 2.05,  1.30],
          ['chair',      3.30, -5.90, 1.02, -0.80],
          // second pass: the things that make it a working bay
          ['block',     -9.60, -7.20, 3.20,  0.62],
          ['planter',   -9.10,  6.80, 0.80,  0.30],
          ['planter',    9.10,  6.80, 0.80, -0.30],
          ['planter',   -9.10, -9.10, 0.80,  0.10],
          ['pitpad',     0.00, 11.40, 0.06,  0.00],
          ['shelf',      8.90, -6.10, 2.05, -1.10],
          ['table',     -4.20, -8.40, 0.76,  0.20],
          ['chair',     -5.60, -8.10, 1.02,  1.90]
        ];

        // The plan is exported so later parts (p18b) can append furniture
        // without a second loader pass or an edit here.
        window.__NITROUS_GARAGE_PLAN = GARAGE_PROP_PLAN;

        function placeGarageProp(base, x, z, height, yaw) {
          const inst = base.clone(true);
          inst.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(inst);
          const size = box.getSize(new THREE.Vector3());
          if (size.y > 0.001 && height > 0) inst.scale.multiplyScalar(height / size.y);
          inst.updateMatrixWorld(true);
          const b2 = new THREE.Box3().setFromObject(inst);
          inst.position.set(x - (b2.min.x + b2.max.x) / 2, -b2.min.y, z - (b2.min.z + b2.max.z) / 2);
          inst.rotation.y = yaw;
          inst.traverse((o) => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
          });
          propRoot.add(inst);
          return inst;
        }

        function layoutGarageProps() {
          if (!threeKit || !threeKit.GLTFLoader) return;
          const cat = window.__NITROUS_PROP_CATALOG || [];
          const loadProp = window.__NITROUS_LOAD_PROP;
          if (!loadProp) return;
          const byId = new Map();
          cat.filter((p) => p.where === 'garage').forEach((p) => byId.set(p.id, p));
          const ids = [];
          GARAGE_PROP_PLAN.forEach(([id]) => { if (byId.has(id) && ids.indexOf(id) < 0) ids.push(id); });
          if (!ids.length) return;
          // Draco-aware: the shared factory lives in p01 so every loader in the
          // mode agrees on how compressed GLBs are decoded.
          const loader = makeGltfLoader(threeKit);
          let done = 0;
          ids.forEach((id) => {
            const entry = byId.get(id);
            loadProp(THREE, loader, entry, (obj) => {
              done++;
              if (obj) {
                GARAGE_PROP_PLAN.forEach(([pid, x, z, h, yaw]) => {
                  if (pid !== id) return;
                  const inst = placeGarageProp(obj, x, z, h, yaw);
                  if (window.__nitrousProps) window.__nitrousProps.push({ id, obj: inst });
                });
              }
              if (done === ids.length) {
                try { window.dispatchEvent(new CustomEvent('nitrous:props-ready')); } catch {}
              }
            }, (err) => {
              done++;
              console.info('[nitrous] prop "' + id + '" unavailable', err && err.message);
            });
          });
        }
        window.__nitrousProps = [];
        layoutGarageProps();

        // Overhead Porsche studio softbox ceiling ring + 3 architectural linear light strips
        const softRing = new THREE.Mesh(
          new THREE.TorusGeometry(4.6, 0.11, 8, 56),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        softRing.rotation.x = Math.PI / 2;
        softRing.position.y = 5.6;
        garageGroup.add(softRing);

        const barMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
        [-2.4, 0, 2.4].forEach((bz) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.24), barMat);
          bar.position.set(0, 5.62, bz);
          garageGroup.add(bar);
        });
        const floorGlow = new THREE.Mesh(
          new THREE.RingGeometry(3.62, 6.2, 56),
          new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide, transparent: true, opacity: 0.06, depthWrite: false })
        );
        floorGlow.rotation.x = -Math.PI / 2;
        floorGlow.position.y = 0.015;
        garageGroup.add(floorGlow);

        // 6 bright concrete gallery columns in 1 InstancedMesh (1 draw call!)
        const colInst = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.42, 0.42, 9.5, 12),
          new THREE.MeshStandardMaterial({ color: 0xd0d0cb, roughness: 0.78, metalness: 0.04 }),
          6
        );
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          dummy.position.set(Math.cos(a) * 12.6, 4.75, Math.sin(a) * 12.6);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          colInst.setMatrixAt(i, dummy.matrix);
        }
