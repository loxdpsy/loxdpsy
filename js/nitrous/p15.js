/* js/nitrous/p15.js — resize, road update, 2D fallback
   SPLIT PART 15 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
        const r = viewport.getBoundingClientRect();
        W = Math.max(320, Math.round(r.width));
        H = Math.max(240, Math.round(r.height));
        cfx.width = Math.round(W * curDpr);
        cfx.height = Math.round(H * curDpr);
        fx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
        if (renderer && camera) {
          renderer.setPixelRatio(curDpr);
          renderer.setSize(W, H, false);
          camera.aspect = W / H;
          camera.updateProjectionMatrix();
        }
      }
      window.addEventListener('resize', resize);

      // Update single dynamic curved road & barrier ribbons in-place (ZERO GC!)
      function updateHighwayGeometry() {
        if (!roadPos || !dummy) return;
        if (raceGroup && raceGroup.userData.launchTunnel) {
          const lt = raceGroup.userData.launchTunnel;
          lt.visible = playerZ < 85;
          if (lt.visible) lt.position.z = playerZ;
        }
        const baseCurve = curveAt(playerZ);
        stageIdxNow = stageAt(playerZ);
        let accX = 0;
        const stepOff = playerZ % SEG_LEN;
        const offsets = new Float32Array(ROAD_SEGS + 1);
        for (let i = 0; i <= ROAD_SEGS; i++) {
          const wz = playerZ + i * SEG_LEN - stepOff;
          const dc = (curveAt(wz) - baseCurve) * 0.055;
          accX += dc * (i * 0.075);
          offsets[i] = accX;
          const zLocal = 6 - i * SEG_LEN + stepOff;
          const vi = i * 6;
          // Road left & right vertices
          roadPos[vi]     = accX - ROAD_HALF; roadPos[vi + 1] = 0; roadPos[vi + 2] = zLocal;
          roadPos[vi + 3] = accX + ROAD_HALF; roadPos[vi + 4] = 0; roadPos[vi + 5] = zLocal;
          // Left concrete barrier
          wallLPos[vi]     = accX - ROAD_HALF - 0.12; wallLPos[vi + 1] = 0;    wallLPos[vi + 2] = zLocal;
          wallLPos[vi + 3] = accX - ROAD_HALF - 0.12; wallLPos[vi + 4] = 0.88; wallLPos[vi + 5] = zLocal;
          // Right concrete barrier
          wallRPos[vi]     = accX + ROAD_HALF + 0.12; wallRPos[vi + 1] = 0.88; wallRPos[vi + 2] = zLocal;
          wallRPos[vi + 3] = accX + ROAD_HALF + 0.12; wallRPos[vi + 4] = 0;    wallRPos[vi + 5] = zLocal;
        }
        roadGeo.attributes.position.needsUpdate = true;
        // Re-anchor V to absolute world Z each frame. Because the geometry's
        // vertices only move in X/Z, this rolls the asphalt grain backwards
        // past the car instead of sliding it along with the car — that is the
        // strongest single cue for "I am travelling forward".
        if (roadUv && roadGeo.attributes.uv) {
          const vBase = playerZ / 8;
          for (let i = 0; i <= ROAD_SEGS; i++) {
            const vi = i * 4;
            const v = (6 - i * SEG_LEN) / 8 + vBase;
            roadUv[vi + 1] = v;
            roadUv[vi + 3] = v;
          }
          roadGeo.attributes.uv.needsUpdate = true;
        }
        wallLGeo.attributes.position.needsUpdate = true;
        wallRGeo.attributes.position.needsUpdate = true;

        // Helper for local road X curvature offset at forward distance dz
        const curveOffset = (dz) => {
          const fi = Math.max(0, Math.min(ROAD_SEGS - 1, (dz + stepOff) / SEG_LEN));
          const i0 = fi | 0;
          const t = fi - i0;
          return offsets[i0] + (offsets[i0 + 1] - offsets[i0]) * t;
        };

        // Lane stripes InstancedMesh
        const stripeStep = 9.0;
        const sMod = playerZ % stripeStep;
        let si = 0;
        for (let i = 0; i < STRIPE_COUNT; i++) {
          const dz = i * stripeStep - sMod;
          const rx = curveOffset(dz);
          const zL = 4 - dz;
          [-2.45, 2.45].forEach((lx) => {
            dummy.position.set(rx + lx, 0.018, zL);
            dummy.rotation.set(-Math.PI / 2, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            stripeInst.setMatrixAt(si++, dummy.matrix);
          });
        }
        stripeInst.instanceMatrix.needsUpdate = true;

        // Street light poles & LED lamps InstancedMesh
        const poleStep = 15.0;
        const pMod = playerZ % poleStep;
        let pi = 0;
        for (let i = 0; i < POLE_COUNT; i++) {
          const dz = i * poleStep - pMod;
          const rx = curveOffset(dz);
          const zL = 4 - dz;
          [-1, 1].forEach((side) => {
            dummy.position.set(rx + side * (ROAD_HALF + 0.65), 3.2, zL);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            poleInst.setMatrixAt(pi, dummy.matrix);

            dummy.position.set(rx + side * (ROAD_HALF - 0.15), 6.32, zL);
            dummy.updateMatrix();
            lampInst.setMatrixAt(pi, dummy.matrix);
            pi++;
          });
        }
        poleInst.instanceMatrix.needsUpdate = true;
        lampInst.instanceMatrix.needsUpdate = true;

        // Distant LA / Autobahn night skyline InstancedMesh
        for (let i = 0; i < TOWER_COUNT; i++) {
          const tw = towerSeeds[i];
          const dz = ((tw.zOff - (playerZ * 0.45)) % 240 + 240) % 240;
          const rx = curveOffset(dz);
          dummy.position.set(rx + tw.side * tw.off, tw.h * 0.5, 10 - dz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(tw.w, tw.h, tw.d);
          dummy.updateMatrix();
          towerInst.setMatrixAt(i, dummy.matrix);
        }
        towerInst.instanceMatrix.needsUpdate = true;

        // Position visible N2O boost pads
        let bmIdx = 0;
        for (let i = 0; i < boostPads.length && bmIdx < boostPadMeshes.length; i++) {
          const bp = boostPads[i];
          const dz = bp.z - playerZ;
          if (dz > -6 && dz < 220) {
            const m = boostPadMeshes[bmIdx++];
            m.visible = !bp.hit;
            m.position.set(curveOffset(dz) + bp.x, 0.03, 0 - dz);
          }
        }
        for (; bmIdx < boostPadMeshes.length; bmIdx++) boostPadMeshes[bmIdx].visible = false;

        // Position visible spinning 3D metallic N-DISC track pickups (01..16)
        let dmIdx = 0;
        for (let i = 0; i < songDiscs.length && dmIdx < discMeshes.length; i++) {
          const sd = songDiscs[i];
          if (sd.collected) continue;
          const dz = sd.z - playerZ;
          if (dz > -4 && dz < 225) {
            const dg = discMeshes[dmIdx++];
            dg.visible = true;
            dg.position.set(curveOffset(dz) + sd.x, 0, -dz);
            if (dg.userData && dg.userData.spin) {
              // Continuous coin turnover: ~1.7 revolutions/sec, each pickup
              // offset by its own phase so they do not mirror each other.
              const yaw = (dg.userData.spinYaw || 0) + elapsed * 10.7;
              dg.userData.spin.rotation.y = yaw;
              // A touch of bank so the face catches the keylight as it turns.
              dg.userData.spin.rotation.x = Math.sin(yaw * 0.5 + i) * 0.10;
              dg.userData.spin.position.y = 1.12 + Math.sin(elapsed * 3.6 + i) * 0.16;
            }
          }
        }
        for (; dmIdx < discMeshes.length; dmIdx++) discMeshes[dmIdx].visible = false;

        // Position visible 3D checkpoint gantry arches (1000M..4000M + FINISH)
        gantryMeshes.forEach((gg) => {
          const dz = gg.userData.zMark - playerZ;
          gg.visible = dz > -10 && dz < 235;
          if (gg.visible) gg.position.set(curveOffset(dz), 0, -dz);
        });

        // Position visible city gates (HOUSTON / NEW YORK / LOS ANGELES / FINISH)
        const cityMarks = (raceGroup && raceGroup.userData && raceGroup.userData.cityMarks) || [];
        cityMarks.forEach((gg) => {
          const dz = gg.userData.cityZ - playerZ;
          gg.visible = dz > -14 && dz < 260;
          if (gg.visible) gg.position.set(curveOffset(dz), 0, -dz);
        });

        // Stage tunnels (p19). Each bore is authored in absolute metres, so it
        // stays put in the world and only the nearest one is visible. The
        // curve offset is applied to the whole group so the bore follows the
        // road bend instead of sitting on a straight axis.
        const tuns = (raceGroup && raceGroup.userData && raceGroup.userData.stageTunnels) || [];
        let insideTunnel = false;
        if (tuns.length) {
          updateStageTunnels(tuns, playerZ);
          for (let i = 0; i < tuns.length; i++) {
            const g = tuns[i];
            if (!g.visible) continue;
            if (g.userData.inside) insideTunnel = true;
            g.position.x = curveOffset(g.userData.zStart - playerZ);
          }
        }

        // Per-city skyline + atmosphere (p20). Both are cheap: the skyline is a
        // visibility flag over pre-built sets, and applyStageAtmosphere only
        // writes scalars. Only re-apply when the stage or the tunnel state
        // actually changes so nothing churns per frame.
        const skylines = (raceGroup && raceGroup.userData && raceGroup.userData.stageSkylines) || null;
        if (skylines) updateStageSkylines(skylines, stageIdxNow, playerZ, curveOffset);

        // Painted horizon swaps per stage and rides with the camera so it never
        // slides; every part is visible only while racing.
        const backdrop = (raceGroup && raceGroup.userData && raceGroup.userData.cityBackdrop) || null;
        if (backdrop && backdrop.shell) {
          const racing = mode !== 'garage';
          backdrop.shell.visible = racing;
          if (racing) {
            setCityBackdrop(backdrop, (ROUTE_SECTORS[stageIdxNow] || ROUTE_SECTORS[0]).name);
            if (camera) {
              backdrop.shell.position.x = camera.position.x;
              // The camera looks toward -Z, so the horizon must be pushed that
              // way. It was sitting at camera.z - 60 with the shell behind the
              // viewing direction, which is why the scenery read as travelling
              // backwards past the car.
              backdrop.shell.position.z = camera.position.z - 60;
            }
          }
        }
        if (mode !== 'garage' && (stageIdxNow !== lastAtmoStage || insideTunnel !== lastInsideTunnel)) {
          lastAtmoStage = stageIdxNow;
          lastInsideTunnel = insideTunnel;
          if (window.__nitrousLights) {
            applyStageAtmosphere(THREE, scene, renderer, stageIdxNow, window.__nitrousLights, insideTunnel);
          }
        }

        // Repeat roadside dressing along the lane (GLB trees / buildings once
        // loaded; instanced box stands-in only until then).
        for (let i = 0; i < routeDressing.length; i++) {
          const rd = routeDressing[i];
          const dz = rd.absZ - playerZ;
          const onScreen = dz > -20 && dz < 250;
          rd.obj.visible = onScreen;
          if (onScreen) rd.obj.position.set(curveOffset(dz) + rd.x, 0, -dz);
        }

        // Position visible rival cars
        rivals.forEach((rv) => {
          if (!rv.mesh) return;
          const dz = rv.z - playerZ;
          rv.mesh.visible = dz > -14 && dz < 225;
          if (rv.mesh.visible) {
            rv.mesh.position.set(curveOffset(dz) + rv.x, 0, -dz);
            rv.wheels.forEach((w) => { w.rotation.x -= 0.35; });
          }
        });
      }

      // Crisp 2D Canvas fallback (if browser blocks WebGL)
      function draw2DFallback() {
