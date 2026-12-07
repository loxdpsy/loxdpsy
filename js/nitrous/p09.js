/* js/nitrous/p09.js — No.19 decals, rival clone, studio lights
   SPLIT PART 9 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      // Clean livery only. The 911 GLB keeps its own sculpted silhouette: we
      // paint number roundels with decals and NEVER bolt BoxGeometry wings,
      // struts, endplates or fins onto the model.
      //
      // Positions are derived from the normalized model bounds (not hardcoded
      // guesses) so the roundels land on the hood and both doors no matter how
      // the GLB is authored. Everything is expressed in MODEL space; the
      // caller's holder applies the final yaw.
      function attachNo19Livery(holder, model) {
        if (!holder) return;
        const roundelMat = new THREE.MeshBasicMaterial({
          map: makeRoundelTex('19'), transparent: true,
          polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
          depthWrite: false, side: THREE.DoubleSide
        });
        const box = new THREE.Box3().setFromObject(model || holder);
        const size = box.getSize(new THREE.Vector3());
        const min = box.min, max = box.max;
        const W = Math.max(0.01, size.x);
        const H = Math.max(0.01, size.y);
        const L = Math.max(0.01, size.z);
        const eps = Math.max(W, L) * 0.004;

        const add = (geoSize, pos, rot, renderOrder) => {
          const d = new THREE.Mesh(new THREE.PlaneGeometry(geoSize, geoSize), roundelMat);
          d.position.set(pos[0], pos[1], pos[2]);
          d.rotation.set(rot[0], rot[1], rot[2]);
          d.renderOrder = renderOrder || 3;
          holder.add(d);
          return d;
        };

        const hoodSize = W * 0.36;
        // Hood: front deck (model +Z is the nose), lying almost flat.
        add(hoodSize, [0, min.y + H * 0.60, max.z - L * 0.26], [-Math.PI / 2 + 0.10, 0, 0]);
        // Doors: mid-body, facing outward on both sides.
        const doorSize = W * 0.26;
        add(doorSize, [W * 0.5 + eps, min.y + H * 0.50, L * 0.02], [0, Math.PI / 2, 0]);
        add(doorSize, [-W * 0.5 - eps, min.y + H * 0.50, L * 0.02], [0, -Math.PI / 2, 0]);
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
