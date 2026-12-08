/* js/nitrous/p18.js — garage props: pit lane, tyre wall, workbench, crew kit
   SPLIT PART 18 of 19 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p18 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── GARAGE DRESSING (GLB props) ──────────────────────────────────────
      // The p10 plan dresses a 5.9m ring with furniture. This adds the things a
      // real bay has and a turntable shot needs: a tiled pit-lane floor, a tyre
      // stack wall, a workbench with tools, drums, a floor jack, planters and
      // back-lot blocks seen through the shutter opening.
      //
      // All of it is procedural geometry laid out against the shell from p17;
      // the CC0 GLBs are layered on top by layoutGarageProps().
      function buildGarageDressing(THREE, garageGroup, opts) {
        const R = (opts && opts.radius) || 16.5;
        const half = R - 0.6;
        const grp = new THREE.Group();
        grp.name = 'nitrous-garage-dressing';

        const mk = (geo, mat, x, y, z, ry) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, y, z);
          if (ry) m.rotation.y = ry;
          m.castShadow = true;
          m.receiveShadow = true;
          grp.add(m);
          return m;
        };

        const rubber = new THREE.MeshStandardMaterial({ color: 0x191a1d, roughness: 0.95 });
        const steel = new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.4, metalness: 0.85 });
        const wood = new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: 0.82 });
        const yellow = new THREE.MeshStandardMaterial({ color: 0xe8b91d, roughness: 0.55, metalness: 0.25 });
        const red = new THREE.MeshStandardMaterial({ color: 0xa8271f, roughness: 0.5, metalness: 0.35 });

        // ── tiled pit-lane floor in front of the shutter ───────────────────
        // 2m porcelain grid laid over the concrete so the bay has a working
        // edge; the turntable disc still sits on bare floor.
        const tileGeo = new THREE.BoxGeometry(1.96, 0.012, 1.96);
        const tileA = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: 0.34, metalness: 0.06 });
        const tileB = new THREE.MeshStandardMaterial({ color: 0x2c3037, roughness: 0.36, metalness: 0.1 });
        const COLS = 7, ROWS = 4;
        const tiles = new THREE.InstancedMesh(tileGeo, tileA, COLS * ROWS);
        const dm = new THREE.Object3D();
        let ti = 0;
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            dm.position.set((c - (COLS - 1) / 2) * 2.0, 0.006, half - 4.6 - r * 2.0);
            dm.rotation.set(0, 0, 0);
            dm.scale.set(1, 1, 1);
            dm.updateMatrix();
            tiles.setMatrixAt(ti++, dm.matrix);
          }
        }
        tiles.instanceMatrix.needsUpdate = true;
        tiles.receiveShadow = true;
        grp.add(tiles);
        // Checker accents: a second instanced set pushed 0.6mm above, dark cells
        const acc = new THREE.InstancedMesh(tileGeo, tileB, 14);
        let ai = 0;
        for (let c = 0; c < COLS; c++) {
          for (let r = 0; r < ROWS; r++) {
            if ((c + r) % 2 === 0 && ai < 14) {
              dm.position.set((c - (COLS - 1) / 2) * 2.0, 0.007, half - 4.6 - r * 2.0);
              dm.updateMatrix();
              acc.setMatrixAt(ai++, dm.matrix);
            }
          }
        }
        acc.instanceMatrix.needsUpdate = true;
        grp.add(acc);

        // ── tyre stack wall along the back-right ───────────────────────────
        // Stacks of 4 in a 5-wide block: 20 tyres in 1 InstancedMesh.
        const tyreGeo = new THREE.TorusGeometry(0.42, 0.155, 8, 18);
        tyreGeo.rotateX(Math.PI / 2);
        const tyres = new THREE.InstancedMesh(tyreGeo, rubber, 24);
        let yi = 0;
        for (let sx = 0; sx < 6; sx++) {
          const stackH = 3 + (sx % 2);
          for (let sy = 0; sy < stackH; sy++) {
            dm.position.set(half - 3.1 - sx * 1.0, 0.16 + sy * 0.31, -half + 2.4 + (sx % 2) * 0.16);
            dm.rotation.set(0, (sx * 0.7) % Math.PI, 0);
            dm.scale.set(1, 1, 1);
            dm.updateMatrix();
            tyres.setMatrixAt(yi++, dm.matrix);
          }
        }
        tyres.count = yi;
        tyres.instanceMatrix.needsUpdate = true;
        tyres.castShadow = true;
        tyres.receiveShadow = true;
        grp.add(tyres);

        // ── workbench along the left wall ──────────────────────────────────
        const bench = new THREE.Group();
        bench.position.set(-half + 0.9, 0, 1.0);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 4.6), wood);
        top.position.set(0, 0.94, 0); bench.add(top);
        const apron = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 4.46), steel);
        apron.position.set(0, 0.72, 0); bench.add(apron);
        [[-0.36, -2.1], [0.36, -2.1], [-0.36, 2.1], [0.36, 2.1]].forEach(([px, pz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.09), steel);
          leg.position.set(px, 0.46, pz); bench.add(leg);
        });
        // Pegboard back panel + hung tools
        const peg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 4.4), new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.9 }));
        peg.position.set(-0.47, 1.75, 0); bench.add(peg);
        const tools = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.42, 0.09), steel, 12);
        for (let i = 0; i < 12; i++) {
          dm.position.set(-0.43, 1.95 + (i % 3) * 0.18, -1.9 + i * 0.34);
          dm.rotation.set(0, 0, 0);
          dm.scale.set(1, 1 + (i % 4) * 0.25, 1);
          dm.updateMatrix();
          tools.setMatrixAt(i, dm.matrix);
        }
        tools.instanceMatrix.needsUpdate = true;
        bench.add(tools);
        // Tool chest + parts drawers under the bench
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 1.5), red);
        chest.position.set(0.02, 0.43, -1.3); bench.add(chest);
        const drawer = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.16, 1.36), steel, 5);
        for (let i = 0; i < 5; i++) {
          dm.position.set(0.43, 0.12 + i * 0.165, -1.3);
          dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix();
          drawer.setMatrixAt(i, dm.matrix);
        }
        drawer.instanceMatrix.needsUpdate = true;
        bench.add(drawer);
        grp.add(bench);

        // ── oil drums, jack, chocks, extinguisher ─────────────────────────
        const drumGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16);
        [[half - 1.9, -2.2, 0], [half - 1.9, -1.55, 0], [half - 2.6, -1.9, 0]].forEach(([x, z], i) => {
          const d = mk(drumGeo, i === 1 ? yellow : steel, x, 0.44, z);
          d.rotation.y = i * 0.9;
        });
        // Two-post jack
        const jack = new THREE.Group();
        jack.position.set(4.35, 0, 3.1);
        const jackBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.05), steel);
        jackBase.position.y = 0.07; jack.add(jackBase);
        const jackArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.9), yellow);
        jackArm.position.set(0, 0.2, -0.1); jack.add(jackArm);
        const jackCup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), steel);
        jackCup.position.set(0, 0.3, 0.3); jack.add(jackCup);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 8), steel);
        handle.position.set(0, 0.34, -0.6);
        handle.rotation.x = Math.PI / 2.6;
        jack.add(handle);
        grp.add(jack);
        // Wheel chocks + fire extinguisher by the shutter
        const chockGeo = new THREE.BoxGeometry(0.34, 0.16, 0.22);
        [[-2.6, half - 1.5], [2.6, half - 1.5]].forEach(([x, z]) => {
          const c = mk(chockGeo, rubber, x, 0.08, z);
          c.rotation.x = 0.18;
        });
        const ext = mk(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 14), red, half - 0.9, 0.31, half - 1.1);
        ext.rotation.z = 0.06;
        const extTop = mk(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), steel, half - 0.9, 0.68, half - 1.1);

        // ── concrete planters flanking the shutter ────────────────────────
        const planterMat = new THREE.MeshStandardMaterial({ color: 0xb6b6b0, roughness: 0.92 });
        const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.95 });
        [[-(half - 3.4), half - 1.2], [half - 3.4, half - 1.2]].forEach(([x, z]) => {
          mk(new THREE.BoxGeometry(1.5, 0.62, 1.2), planterMat, x, 0.31, z);
          const bush = mk(new THREE.IcosahedronGeometry(0.46, 1), shrubMat, x, 0.86, z);
          bush.scale.set(1.25, 0.85, 1.05);
        });

        // ── back-lot blocks + kerb seen past the shutter ──────────────────
        // Cheap parallax so the opening is not a flat white card.
        const lotMat = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.95 });
        const lotGeo = new THREE.BoxGeometry(1, 1, 1);
        const lot = new THREE.InstancedMesh(lotGeo, lotMat, 10);
        for (let i = 0; i < 10; i++) {
          const w = 5 + (i % 3) * 3;
          const h = 7 + ((i * 7) % 15);
          dm.position.set(-22 + i * 5.2, h / 2, half + 13 + (i % 4) * 6);
          dm.rotation.set(0, (i % 5) * 0.09, 0);
          dm.scale.set(w, h, 6 + (i % 3) * 2);
          dm.updateMatrix();
          lot.setMatrixAt(i, dm.matrix);
        }
        lot.instanceMatrix.needsUpdate = true;
        grp.add(lot);

        garageGroup.add(grp);
        garageGroup.userData.dressing = grp;
        return grp;
      }
