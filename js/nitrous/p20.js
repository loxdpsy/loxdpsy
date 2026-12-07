/* js/nitrous/p20.js — per-city scenery + atmosphere
   SPLIT PART 20 of 20 (closes the IIFE) — do not close/reopen the IIFE here.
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

        const profiles = {
          // [catalogId, height, count, firstOffset, spacing, latMin, latMax]
          stuttgart: [
            ['building', 16, 10, 120, 360, 34, 58],
            ['trees', 8, 12, 60, 300, 14, 26],
            ['tower2', 26, 4, 520, 300, 46, 74]
          ],
          houston: [
            ['tower2', 34, 7, 140, 300, 40, 70],
            ['building', 20, 8, 260, 320, 34, 60],
            ['trees', 6, 8, 90, 380, 15, 24]
          ],
          newyork: [
            ['tower2', 58, 12, 100, 210, 30, 52],
            ['building', 30, 8, 180, 300, 26, 44]
          ],
          losangeles: [
            ['building', 18, 9, 120, 330, 36, 62],
            ['trees', 9, 16, 40, 210, 13, 30],
            ['tower2', 22, 3, 600, 300, 50, 80]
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
                // Face the road instead of spinning randomly: a city street has
                // its fronts to the kerb.
                inner.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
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

})();
