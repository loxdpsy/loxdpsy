/* js/nitrous/p09.js — No.19 decals, rival clone, studio lights
   SPLIT PART 9 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      // ── LIVERY: intentionally empty ──────────────────────────────────────
      // These used to be three flat PlaneGeometry "roundels" floating a few mm
      // off the bodywork. On the 911's curved panels they read exactly like the
      // problem they were meant to solve: a big "19" pasted on top of the car,
      // hovering off the hood and both doors, and sliding out of alignment the
      // moment the camera moves. They are gone.
      //
      // The model's own material set is untouched (applyWhiteNo19Materials in
      // p01 only re-paints by material name), so the silhouette, shut lines and
      // trim all stay exactly as authored. No aero is bolted on either.
      function attachNo19Livery(holder, model) {
        return holder;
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
          // Rivals need to throw shadows too, otherwise the hero car is the
          // only thing on the road with one.
          o.castShadow = true;
        });
        const holder = new THREE.Group();
        holder.add(clone);
        // Same half-turn as the hero car (nose points +Z, race runs toward -Z).
        holder.rotation.y = Math.PI;
        return holder;
      }

      if (renderer && THREE) {
        WHEEL_SPIN_Q = new THREE.Quaternion();
        WHEEL_FALLBACK_AXIS = new THREE.Vector3(1, 0, 0);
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
