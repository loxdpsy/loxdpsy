/* js/nitrous/p09.js — No.19 decals, rival clone, studio lights
   SPLIT PART 9 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      // Clean livery only. The 911 GLB keeps its own sculpted silhouette: we
      // paint number roundels with decals and NEVER bolt BoxGeometry wings,
      // struts, endplates or fins onto the model.
      function attachNo19Livery(holder) {
        const roundelMat = new THREE.MeshBasicMaterial({
          map: makeRoundelTex('19'), transparent: true, polygonOffset: true, polygonOffsetFactor: -2
        });
        // Hood + both doors. Positions are tuned for the normalized 4.45m car
        // body; each decal is a thin plane sitting a few mm off the paint.
        const spots = [
          { pos: [0, 0.80, 1.24], rot: [-Math.PI / 2 + 0.10, 0, 0], size: 0.62 },   // hood
          { pos: [0.90, 0.62, -0.10], rot: [0, Math.PI / 2, 0], size: 0.44 },       // right door
          { pos: [-0.90, 0.62, -0.10], rot: [0, -Math.PI / 2, 0], size: 0.44 }      // left door
        ];
        spots.forEach((sp) => {
          const d = new THREE.Mesh(new THREE.PlaneGeometry(sp.size, sp.size), roundelMat);
          d.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
          d.rotation.set(sp.rot[0], sp.rot[1], sp.rot[2]);
          d.renderOrder = 2;
          holder.add(d);
        });
      }

      // Back-compat alias for older hotfix snippets that call the old name.
      const attachNo19AeroAndDecals = attachNo19Livery;

      // Rivals reuse the normalized GLB. They are paint-swapped by MATERIAL
      // name (never by mesh name) so glass, wheels, lights and trim survive and
      // each rival reads as a complete car instead of a flat-coloured blob.
      function buildRivalCarFromGlb(rivalIdx) {
        if (!cachedGlbTemplate || !THREE) return null;
        const clone = cachedGlbTemplate.clone(true);
        const paints = [0x20242c, 0x39414f, 0x8d97a4, 0x1b2430, 0x0d1218];
        const bodyCol = paints[rivalIdx % paints.length];
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.24, metalness: 0.70 });
        const seen = new Set();
        clone.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          const out = mats.map((mm) => {
            const mn = String(mm && mm.name || '');
            if (/paint|body|carrosserie|shell/i.test(mn) && !/glass|window|light|lamp|chrome|tyre|tire|rim|wheel|interior|seat/i.test(mn)) {
              return bodyMat;
            }
            return mm;
          });
          o.material = Array.isArray(o.material) ? out : out[0];
          if (!seen.has(bodyMat)) seen.add(bodyMat);
        });
        const holder = new THREE.Group();
        holder.add(clone);
        holder.rotation.y = Math.PI;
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
