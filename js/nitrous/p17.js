/* js/nitrous/p17.js — garage architecture: shell, walls, ceiling, mezzanine
   SPLIT PART 17 of 19 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p18 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── GARAGE ARCHITECTURE ─────────────────────────────────────────────
      // p10 built the studio as a flat white disc with one back wall. This
      // block turns it into an actual enclosed bay: four structural walls with
      // a roller shutter and a glazed office, an exposed-truss ceiling with
      // strip lighting, and a parts mezzanine. Everything is boxes/planes and
      // InstancedMeshes so the whole shell stays inside a couple of draw
      // calls; the photographed props still do the storytelling.
      function buildGarageShell(THREE, garageGroup, opts) {
        const R = (opts && opts.radius) || 16.5;
        const grp = new THREE.Group();
        grp.name = 'nitrous-garage-shell';

        const concrete = new THREE.MeshStandardMaterial({ color: 0xdededa, roughness: 0.9, metalness: 0.03 });
        const concreteDark = new THREE.MeshStandardMaterial({ color: 0xb9b9b3, roughness: 0.94, metalness: 0.02 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.42, metalness: 0.82 });
        const paintLine = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.7, metalness: 0.1 });

        // ── perimeter walls ────────────────────────────────────────────────
        // Four walls pulled in from the old radius so the bay reads as a room
        // instead of a cyclorama. Front wall is split to leave a shutter bay.
        const H = 9.0;
        const half = R - 0.6;
        const addWall = (w, h, d, x, y, z, ry, mat) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || concrete);
          m.position.set(x, y, z);
          if (ry) m.rotation.y = ry;
          m.castShadow = false;
          m.receiveShadow = true;
          grp.add(m);
          return m;
        };
        // back (−Z), left (−X), right (+X)
        addWall(half * 2, H, 0.5, 0, H / 2, -half);
        addWall(0.5, H, half * 2, -half, H / 2, 0);
        addWall(0.5, H, half * 2, half, H / 2, 0);
        // front (+Z): two piers flanking a 9.2m roller-shutter opening
        const shutW = 9.2;
        const pier = (half * 2 - shutW) / 2;
        addWall(pier, H, 0.5, -(shutW / 2 + pier / 2), H / 2, half);
        addWall(pier, H, 0.5, shutW / 2 + pier / 2, H / 2, half);
        addWall(shutW, H - 5.4, 0.5, 0, 5.4 + (H - 5.4) / 2, half);

        // Skirting + a painted datum line, the cheapest way to give the walls
        // scale. Two instanced boxes each, all four walls.
        const skirtGeo = new THREE.BoxGeometry(1, 0.34, 0.06);
        const skirt = new THREE.InstancedMesh(skirtGeo, paintLine, 8);
        const datum = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.055, 0.05), new THREE.MeshStandardMaterial({ color: 0x6f7076, roughness: 0.8 }), 8);
        const dm = new THREE.Object3D();
        const runs = [
          { len: half * 2, x: 0, z: -half + 0.26, ry: 0 },
          { len: half * 2, x: 0, z: half - 0.26, ry: 0 },
          { len: half * 2, x: -half + 0.26, z: 0, ry: Math.PI / 2 },
          { len: half * 2, x: half - 0.26, z: 0, ry: Math.PI / 2 }
        ];
        let si = 0;
        runs.forEach((r) => {
          [0.17, 1.28].forEach((yy, k) => {
            dm.position.set(r.x, yy, r.z);
            dm.rotation.set(0, r.ry, 0);
            dm.scale.set(r.len, 1, 1);
            dm.updateMatrix();
            (k === 0 ? skirt : datum).setMatrixAt(si++, dm.matrix);
          });
        });
        skirt.instanceMatrix.needsUpdate = true;
        datum.instanceMatrix.needsUpdate = true;
        skirt.castShadow = false;
        grp.add(skirt, datum);

        // ── roller shutter ─────────────────────────────────────────────────
        // Closed shutter with horizontal slats, so the garage feels like a
        // night-time lock-up rather than an open set.
        const shutterGrp = new THREE.Group();
        shutterGrp.position.set(0, 0, half - 0.16);
        const slatMat = new THREE.MeshStandardMaterial({ color: 0xc9cac6, roughness: 0.62, metalness: 0.34 });
        const slatGeo = new THREE.BoxGeometry(shutW - 0.35, 0.24, 0.1);
        const slats = new THREE.InstancedMesh(slatGeo, slatMat, 22);
        for (let i = 0; i < 22; i++) {
          dm.position.set(0, 0.32 + i * 0.245, 0);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          slats.setMatrixAt(i, dm.matrix);
        }
        slats.instanceMatrix.needsUpdate = true;
        shutterGrp.add(slats);
        // Shutter guides + head box
        [-1, 1].forEach((s) => {
          const g = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.5, 0.28), steel);
          g.position.set(s * (shutW / 2 - 0.1), 2.75, 0);
          shutterGrp.add(g);
        });
        const head = new THREE.Mesh(new THREE.BoxGeometry(shutW + 0.1, 0.5, 0.42), steel);
        head.position.set(0, 5.72, 0);
        shutterGrp.add(head);
        grp.add(shutterGrp);

        // Shutter notice plate (same canvas pipeline as the wall sign)
        const bCv = document.createElement('canvas');
        bCv.width = 512; bCv.height = 128;
        const bg2 = bCv.getContext('2d');
        bg2.fillStyle = '#e8e8e4'; bg2.fillRect(0, 0, 512, 128);
        bg2.strokeStyle = '#1a1a1a'; bg2.lineWidth = 6; bg2.strokeRect(3, 3, 506, 122);
        bg2.fillStyle = '#1a1a1a'; bg2.font = '900 40px "Arial Black", sans-serif';
        bg2.textAlign = 'center'; bg2.fillText('BAY 19', 256, 56);
        bg2.font = '700 22px ui-monospace, monospace';
        bg2.fillText('NITROUS · DO NOT BLOCK', 256, 96);
        const bTex = new THREE.CanvasTexture(bCv);
        bTex.colorSpace = THREE.SRGBColorSpace;
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: bTex }));
        plate.position.set(0, 4.15, shutterGrp.position.z - 0.08);
        plate.rotation.y = Math.PI;
        grp.add(plate);

        // ── glazed office wall on the right ────────────────────────────────
        // A lit managerial office behind glass: frames + warm interior glow.
        const office = new THREE.Group();
        office.position.set(half - 0.3, 0, -3.2);
        const officeGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(9.4, 3.5),
          new THREE.MeshBasicMaterial({ color: 0xfff1d6 })
        );
        officeGlow.position.set(0, 2.5, -0.2);
        officeGlow.rotation.y = -Math.PI / 2;
        office.add(officeGlow);
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0xdbe6ef, transparent: true, opacity: 0.26, roughness: 0.06, metalness: 0.5
        });
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.5), glassMat);
        pane.position.set(0, 2.5, 0.04);
        pane.rotation.y = -Math.PI / 2;
        office.add(pane);
        // Mullions
        const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 3.6, 0.12), steel, 8);
        for (let i = 0; i < 8; i++) {
          dm.position.set(0, 2.5, -4.5 + (i * 9.0) / 7);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          mull.setMatrixAt(i, dm.matrix);
        }
        mull.instanceMatrix.needsUpdate = true;
        office.add(mull);
        [-1, 1].forEach((s) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 9.4), steel);
          rail.position.set(0, 2.5 + s * 1.78, 0);
          office.add(rail);
        });
        grp.add(office);

        // ── ceiling ────────────────────────────────────────────────────────
        // Slab + exposed trusses + strip lights. The old build had no ceiling,
        // so the white void above the car read as fog rather than a roof.
        const slab = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.4, half * 2), concreteDark);
        slab.position.set(0, H + 0.2, 0);
        grp.add(slab);

        const trussMat = new THREE.MeshStandardMaterial({ color: 0x4a4e56, roughness: 0.5, metalness: 0.7 });
        const trusses = new THREE.InstancedMesh(new THREE.BoxGeometry(half * 2 - 0.4, 0.22, 0.22), trussMat, 9);
        for (let i = 0; i < 9; i++) {
          dm.position.set(0, H - 0.42, -half + 1.2 + i * ((half * 2 - 2.4) / 8));
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          trusses.setMatrixAt(i, dm.matrix);
        }
        trusses.instanceMatrix.needsUpdate = true;
        grp.add(trusses);

        // Continuous LED strip lights hung under the trusses (emissive, no
        // runtime cost) — these are what actually lift the paint highlights.
        const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(half * 1.7, 0.07, 0.16), ledMat, 6);
        for (let i = 0; i < 6; i++) {
          dm.position.set(0, H - 0.62, -half + 2.6 + i * ((half * 2 - 5.2) / 5));
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          leds.setMatrixAt(i, dm.matrix);
        }
        leds.instanceMatrix.needsUpdate = true;
        grp.add(leds);

        // ── parts mezzanine over the back-left corner ──────────────────────
        const mez = new THREE.Group();
        mez.position.set(-half + 1.0, 0, -half + 1.0);
        const deck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 6.4), concreteDark);
        deck.position.set(4.5, 4.1, 3.2);
        mez.add(deck);
        const railMat = new THREE.MeshStandardMaterial({ color: 0xf0c419, roughness: 0.6, metalness: 0.3 });
        const railGeo = new THREE.BoxGeometry(9.0, 0.07, 0.07);
        [4.24, 4.68].forEach((yy) => {
          const r1 = new THREE.Mesh(railGeo, railMat);
          r1.position.set(4.5, yy, 6.34);
          mez.add(r1);
        });
        const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), railMat, 9);
        for (let i = 0; i < 9; i++) {
          dm.position.set(0.2 + i * 1.075, 4.62, 6.34);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1, 1);
          dm.updateMatrix();
          posts.setMatrixAt(i, dm.matrix);
        }
        posts.instanceMatrix.needsUpdate = true;
        mez.add(posts);
        // Support legs
        [[0.3, 0.3], [8.7, 0.3], [0.3, 6.2], [8.7, 6.2]].forEach(([px, pz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.1, 0.22), steel);
          leg.position.set(px, 2.05, pz);
          mez.add(leg);
        });
        grp.add(mez);

        // Real light sources for the fixtures above. Two ceiling points plus a
        // warm office spill; kept to 3 lights so the per-material cost stays
        // negligible next to the existing key/fill/rim rig.
        const ceilA = new THREE.PointLight(0xffffff, 22, 26, 2);
        ceilA.position.set(-4.5, H - 1.1, 1.5);
        const ceilB = new THREE.PointLight(0xffffff, 18, 24, 2);
        ceilB.position.set(5.0, H - 1.1, -3.0);
        const officeSpill = new THREE.PointLight(0xffe7c2, 12, 18, 2);
        officeSpill.position.set(half - 1.6, 2.6, -3.2);
        grp.add(ceilA, ceilB, officeSpill);
        grp.userData.lights = { ceilA, ceilB, officeSpill };

        garageGroup.add(grp);
        garageGroup.userData.shell = grp;
        return grp;
      }
