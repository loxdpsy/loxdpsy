/* js/nitrous/p09.js — No.19 decals, rival clone, studio lights
   SPLIT PART 9 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      function attachNo19AeroAndDecals(holder) {
        const carbon = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.32, metalness: 0.55 });
        const roundelMat = new THREE.MeshBasicMaterial({ map: makeRoundelTex('19'), polygonOffset: true, polygonOffsetFactor: -2 });

        // Hood No. 19 endurance number box
        const hoodDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), roundelMat);
        hoodDecal.rotation.x = -Math.PI / 2 + 0.14;
        hoodDecal.position.set(0, 0.77, 1.32);
        holder.add(hoodDecal);

        // Sculpted carbon swan-neck rear GT/LMP endurance wing + endplates
        const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.34), carbon);
        wingBlade.position.set(0, 1.18, -1.96);
        wingBlade.rotation.x = 0.09;
        holder.add(wingBlade);
        [-0.46, 0.46].forEach((sx) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.18), carbon);
          strut.position.set(sx, 0.99, -1.90);
          holder.add(strut);
        });
        [-0.95, 0.95].forEach((ex) => {
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.44), carbon);
          ep.position.set(ex, 1.16, -1.96);
          holder.add(ep);
        });

        // Full-width glowing crimson rear LED tail lightbar (Porsche 911/919 signature!)
        const tailBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.055, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xff1e2d })
        );
        tailBar.position.set(0, 0.66, -2.18);
        holder.add(tailBar);

        // Roof dorsal shark-fin strip (919 Hybrid tribute accent)
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.85), carbon);
        fin.position.set(0, 1.16, -0.78);
        holder.add(fin);

        // Frontal sunstrip removed — cleaner nose matching showroom reference
      }

      function buildRivalCarFromGlb(rivalIdx) {
        if (!cachedGlbTemplate || !THREE) return null;
        const clone = cachedGlbTemplate.clone(true);
        const paints = [0x1c212c, 0x3b4252, 0x94a3b8, 0x1e293b, 0x0f172a];
        const bodyCol = paints[rivalIdx % paints.length];
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.20, metalness: 0.78 });
        clone.traverse((o) => {
          if (!o.isMesh) return;
          const nm = (o.name || '').toLowerCase();
          if (nm.includes('paint') || nm.includes('body') || nm.includes('hood') || nm.includes('door') || nm.includes('boot') || nm.includes('bumper')) {
            o.material = bodyMat;
          }
        });
        const holder = new THREE.Group();
        holder.add(clone);
        holder.rotation.y = Math.PI;
        const tl = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: 0xff2233 }));
        tl.position.set(0, 0.66, -2.18);
        holder.add(tl);
        return holder;
      }

      if (renderer && THREE) {
        // PR #64: Bright gallery-white concrete studio matching Stuttgart architectural bay
        bgGarageCol = new THREE.Color(0xe3e3df);
        bgRaceCol = new THREE.Color(0xddddda);
        fogGarageCol = new THREE.Color(0xe3e3df);
        fogRaceCol = new THREE.Color(0xd4d4d0);

        scene = new THREE.Scene();
        scene.background = bgGarageCol;
        scene.fog = new THREE.FogExp2(0xe3e3df, 0.012);

        // PR #59: One-shot PMREM RoomEnvironment IBL reflections for photorealistic car paint & glass!
        if (threeKit && threeKit.RoomEnvironment) {
