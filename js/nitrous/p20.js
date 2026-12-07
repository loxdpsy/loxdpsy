/* js/nitrous/p20.js — per-city scenery + atmosphere
   SPLIT PART 20 of 21 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p20 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */

      // ── PER-STAGE SKYLINE ────────────────────────────────────────────────
      // One dressing set per city, built from CC0 Kenney City blocks plus a few
      // instanced slabs. Each city gets its own massing and silhouette so the
      // four stages stop looking like the same fog with a different sign.
      //
      // All four sets are built once and toggled by visibility, so the whole
      // route costs nothing at frame time beyond a flag flip.
      function buildStageSkylines(THREE, raceGroup, loader) {
        const sets = {};
        if (!window.__NITROUS_LOAD_PROP) return sets;

        const cat = window.__NITROUS_PROP_CATALOG || [];
        const entryOf = (id) => cat.find((p) => p.id === id);

        // Each row is [catalogId, height, count, firstOffset, spacing, latMin, latMax].
        // Trees and blocks are mixed per city so no skyline is one model
        // repeated: Stuttgart gets pines and oaks, Houston refineries and
        // broadleaf, New York towers only, LA palms and low blocks.
        const profiles = {
          stuttgart: [
            ['blockA', 14, 8, 140, 380, 36, 60],
            ['tower2', 24, 4, 480, 320, 46, 74],
            ['pine', 9, 10, 90, 280, 14, 26],
            ['oak', 8, 8, 320, 340, 15, 28],
            ['bush', 1.6, 14, 60, 240, 12, 20]
          ],
          houston: [
            ['tower2', 32, 8, 120, 280, 40, 70],
            ['blockC', 18, 7, 200, 320, 34, 58],
            ['oak', 7, 10, 80, 300, 14, 24],
            ['bush', 1.4, 12, 40, 260, 12, 19]
          ],
          newyork: [
            ['tower2', 52, 11, 90, 200, 30, 52],
            ['blockC', 34, 7, 160, 260, 26, 44],
            ['blockD', 26, 6, 380, 280, 28, 46],
            ['bush', 1.2, 8, 60, 300, 12, 18]
          ],
          losangeles: [
            ['palm', 11, 14, 50, 190, 13, 28],
            ['blockD', 15, 8, 150, 330, 36, 62],
            ['blockA', 12, 6, 420, 340, 38, 66],
            ['bush', 1.5, 10, 70, 280, 12, 20]
          ]
        };

        Object.keys(profiles).forEach((key, si) => {
          const grp = new THREE.Group();
          grp.visible = false;
          grp.userData = { stage: si, key };
          raceGroup.add(grp);
          sets[key] = grp;

          profiles[key].forEach(([id, height, count, firstOff, spacing, latMin, latMax]) => {
            const entry = entryOf(id);
            if (!entry) return;
            window.__NITROUS_LOAD_PROP(THREE, loader, entry, (raw) => {
              if (!raw) return;
              for (let i = 0; i < count; i++) {
                const local = firstOff + i * spacing + (i % 3) * 47;
                if (local > STAGE_LEN + 260) break;
                const absZ = stageZ(si, local);
                const side = i % 2 === 0 ? -1 : 1;
                const lat = latMin + (((i * 7) % 100) / 100) * (latMax - latMin);
                const obj = raw.clone(true);
                obj.updateMatrixWorld(true);
                const b = new THREE.Box3().setFromObject(obj);
                const sz = b.getSize(new THREE.Vector3());
                if (sz.y > 0.001) obj.scale.multiplyScalar(height / sz.y);
                obj.updateMatrixWorld(true);
                const b2 = new THREE.Box3().setFromObject(obj);
                const inner = new THREE.Group();
                obj.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
                // Buildings face the road (a street has its fronts to the
                // kerb); foliage and bushes spin freely so no two look alike.
                const isVegetation = /pine|oak|palm|bush|trees/.test(id);
                inner.rotation.y = isVegetation
                  ? (i * 1.31) % (Math.PI * 2)
                  : (side > 0 ? -Math.PI / 2 : Math.PI / 2);
                inner.add(obj);
                inner.visible = false;
                grp.add(inner);
                grp.userData.items = grp.userData.items || [];
                grp.userData.items.push({ absZ, x: side * (ROAD_HALF + lat), obj: inner });
              }
            }, () => {});
          });
        });

        return sets;
      }

      // Show only the active city's set and lay its props along the curve.
      function updateStageSkylines(sets, stageIdx, playerZ, curveOffset) {
        if (!sets) return;
        Object.keys(sets).forEach((k) => {
          const g = sets[k];
          const on = g.userData.stage === stageIdx;
          g.visible = on;
          if (!on || !g.userData.items) return;
          for (let i = 0; i < g.userData.items.length; i++) {
            const it = g.userData.items[i];
            const dz = it.absZ - playerZ;
            const vis = dz > -40 && dz < 400;
            it.obj.visible = vis;
            if (vis) it.obj.position.set(curveOffset(dz) + it.x, 0, -dz);
          }
        });
      }

      // ── PER-STAGE ATMOSPHERE ─────────────────────────────────────────────
      // Fog density, exposure and key/fill balance per city. This is where the
      // "improve the lighting" actually lands: the old build ran one white
      // studio rig and one grey fog for the entire 4-stage route, so night
      // cities were lit like a showroom and had no depth cues.
      function applyStageAtmosphere(THREE, scene, renderer, stageIdx, lights, tunnelInside) {
        const ATM = [
          // stuttgart: overcast daylight, high key, long soft shadows
          { fog: 0.0072, exposure: 1.20, hemi: 1.30, key: 1.85, fill: 0.55, rim: 0.80 },
          // houston: humid night, sodium/haze, strong rim to read the car
          { fog: 0.0125, exposure: 1.34, hemi: 0.72, key: 1.05, fill: 0.42, rim: 1.15 },
          // new york: dense blue night, tungsten pockets
          { fog: 0.0165, exposure: 1.40, hemi: 0.58, key: 0.95, fill: 0.38, rim: 1.25 },
          // los angeles: dusk haze, warm low sun
          { fog: 0.0105, exposure: 1.28, hemi: 1.05, key: 1.55, fill: 0.48, rim: 1.00 }
        ];
        const a = ATM[stageIdx] || ATM[0];
        if (scene.fog) {
          // Going into a bore darkens and thickens the air slightly; it sells
          // the transition far better than a hard cut.
          scene.fog.density = a.fog * (tunnelInside ? 1.45 : 1);
        }
        if (renderer) renderer.toneMappingExposure = a.exposure * (tunnelInside ? 0.88 : 1);
        if (lights) {
          const insideMul = tunnelInside ? 0.55 : 1;
          if (lights.hemi) lights.hemi.intensity = a.hemi * insideMul;
          if (lights.key) lights.key.intensity = a.key * insideMul;
          if (lights.fill) lights.fill.intensity = a.fill * insideMul;
          if (lights.rim) lights.rim.intensity = a.rim * (tunnelInside ? 1.5 : 1);
          // The bounce only exists to fill a roofed space. On the open highway
          // it would wash out the sky, so it fades out as the stage darkens.
          if (lights.bounce) lights.bounce.intensity = (stageIdx === 0 ? 0.30 : 0.16) * insideMul;
        }
      }
