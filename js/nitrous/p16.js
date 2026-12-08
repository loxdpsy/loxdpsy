/* js/nitrous/p16.js — main frame loop + teardown
   SPLIT PART 16 of 19 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
        const g = fx.createLinearGradient(0, 0, 0, H);
        if (mode === 'garage') {
          g.addColorStop(0, '#10131a');
          g.addColorStop(0.58, '#1a1f2a');
          g.addColorStop(1, '#0b0d12');
          fx.fillStyle = g; fx.fillRect(0, 0, W, H);
          fx.strokeStyle = 'rgba(125,211,252,.55)'; fx.lineWidth = 3;
          fx.beginPath(); fx.ellipse(W * 0.5, H * 0.62, Math.min(W * 0.28, 250), 46, 0, 0, Math.PI * 2); fx.stroke();
          // Stylized white Porsche silhouette
          fx.fillStyle = '#f4f6fa';
          fx.beginPath(); fx.roundRect(W * 0.5 - 120, H * 0.50, 240, 56, 22); fx.fill();
          fx.fillStyle = '#0f172a';
          fx.font = '900 22px monospace'; fx.textAlign = 'center';
          fx.fillText('PORSCHE 911', W * 0.5, H * 0.56);
        } else {
          g.addColorStop(0, '#040712'); g.addColorStop(0.46, '#0d1a33'); g.addColorStop(1, '#121620');
          fx.fillStyle = g; fx.fillRect(0, 0, W, H);
          const hy = H * 0.45;
          const sw = (curveAt(playerZ + 60) - curveAt(playerZ)) * 55;
          fx.fillStyle = '#1b202b';
          fx.beginPath();
          fx.moveTo(W * 0.5 - 32 + sw, hy); fx.lineTo(W * 0.5 + 32 + sw, hy);
          fx.lineTo(W * 0.96, H); fx.lineTo(W * 0.04, H);
          fx.closePath(); fx.fill();
          // Player white Porsche rear
          const px = W * 0.5 + (playerX / 6.2) * (W * 0.28);
          fx.fillStyle = '#f4f6fa';
          fx.beginPath(); fx.roundRect(px - 62, H * 0.72, 124, 52, 14); fx.fill();
          fx.fillStyle = '#ff2233'; fx.fillRect(px - 52, H * 0.77, 104, 7);
        }
      }

      // ── 60 FPS Main Animation Loop ─────────────────────────────────────────
      let hudAccum = 0;
      function tick(now) {
        if (destroyed) return;
        rafId = requestAnimationFrame(tick);
        const frameMs = Math.min(60, Math.max(4, now - lastTs));
        lastTs = now;
        const dt = frameMs / 1000;
        elapsed += dt;

        // Automatic adaptive DPR step-down if device runs heavy (< 40 FPS)
        slowFrameAvg = slowFrameAvg * 0.94 + frameMs * 0.06;
        if (renderer && curDpr > 1.0 && slowFrameAvg > 26) {
          curDpr = 1.0;
          resize();
        }

        if (mode === 'garage') {
          if (targetOrbit && !orbiting) {
            const ease = Math.min(1, dt * 4.5);
            orbitAng += (targetOrbit.ang - orbitAng) * ease;
            orbitPitch += (targetOrbit.pitch - orbitPitch) * ease;
            orbitDist += (targetOrbit.dist - orbitDist) * ease;
            if (Math.abs(targetOrbit.ang - orbitAng) < 0.01 && Math.abs(targetOrbit.dist - orbitDist) < 0.02) {
              targetOrbit = null;
            }
          } else if (orbiting) {
            targetOrbit = null;
            // Camera is being dragged: hold the car still under the hand.
            orbitHoldT = 2.4;
          } else if (orbitHoldT > 0) {
            orbitHoldT = Math.max(0, orbitHoldT - dt);
          } else {
            orbitAng += dt * 0.20;
          }
          // Turntable yaw is accumulated, not absolute: jumping straight to
          // `elapsed * k` snapped the car whenever the hold released.
          turntableSpin += dt * 0.16;
          if (turntable) turntable.rotation.y = turntableSpin;
          if (playerRig) {
            // Entry: the car swings in from the left of the bay, settles onto
            // the turntable and only then starts to rotate. Purely a transform
            // on the existing rig, so nothing extra is loaded.
            if (carRollInT > 0) {
              carRollInT = Math.max(0, carRollInT - dt / 1.15);
              const e = carRollInT * carRollInT;            // ease-in from 1 -> 0
              playerRig.position.x = -6.4 * e;
              playerRig.position.y = 0.10 + Math.sin((1 - carRollInT) * Math.PI) * 0.04;
              playerRig.rotation.y = turntableSpin - e * 1.35;
              playerRig.rotation.z = e * 0.05;
            } else {
              playerRig.position.x += (0 - playerRig.position.x) * Math.min(1, dt * 8);
              playerRig.position.y = 0.10;
              playerRig.rotation.y = turntableSpin;
              playerRig.rotation.z += (0 - playerRig.rotation.z) * Math.min(1, dt * 8);
            }
          }
          if (garageGroup && garageGroup.userData.studioReels) {
            const rSpd = radioPlaying ? 3.2 : 0.65;
            garageGroup.userData.studioReels.forEach((rl) => { rl.rotation.y += rSpd * dt; });
          }
          if (camera) {
            const targetFov = 42;
            if (Math.abs(lastFov - targetFov) > 0.05) {
              camera.fov = lastFov = targetFov;
              camera.updateProjectionMatrix();
            }
            camera.position.set(
              Math.sin(orbitAng) * orbitDist,
              1.15 + Math.sin(orbitPitch) * orbitDist * 0.62,
              Math.cos(orbitAng) * orbitDist
            );
            camera.lookAt(0, 0.55, 0);
          }
          if (revFlashT > 0) {
            revFlashT = Math.max(0, revFlashT - dt);
            if (playerFlames) {
              playerFlames.visible = revFlashT > 0.08;
              playerFlames.scale.set(1.15, 1.15, 0.7 + Math.random() * 0.9);
            }
            engine.update(0.35 + revFlashT * 0.65, revFlashT > 0.35, true);
          } else {
            if (playerFlames) playerFlames.visible = false;
            engine.update(0, false, false);
          }
        } else {
          // Highway Race update
          if (raceState === 'brief') {
            drawBriefCoin(elapsed);
            engine.update(0, false, false);
          } else if (raceState === 'paused') {
            engine.update(0, false, false);
          } else if (raceState === 'crash') {
            engine.update(0, false, false);
          } else if (raceState === 'count') {
            countT -= dt;
            const step = Math.ceil(countT);
            if (step !== lastCountStep && step >= 1) {
              lastCountStep = step;
              const lit = 4 - step; // 1, 2, 3
              lightDots.forEach((d, idx) => {
                d.className = idx < lit ? 'is-red' : '';
              });
              if (lightsLbl) lightsLbl.textContent = lit >= 3 ? 'SET' : 'GET READY';
              dtSfx('tick');
              startTones.count();
            }
            if (countT <= 0) {
              raceState = 'go';
              lightDots.forEach((d) => { d.className = 'is-go'; });
              if (lightsLbl) lightsLbl.textContent = 'GO';
              startTones.go();
              startTones.launch();
              dtSfx('whoosh');
              setTimeout(() => { if (lightsEl && raceState !== 'count') lightsEl.hidden = true; }, 620);
            }
          } else if (raceState === 'go') {
            raceMs += dt * 1000;
            if (crashCd > 0) crashCd = Math.max(0, crashCd - dt);
            const braking = Boolean(keys['s'] || keys['arrowdown'] || pads.brake);
            const wantBoost = Boolean((keys[' '] || keys['shift'] || keys['n'] || pads.n2o) && n2o > 2);
            boosting = wantBoost && !braking;

            if (boosting && !wasBoosting) {
              dtSfx('blastStart');
              boostFlash = 1;
              if (slamT <= 0) {
                dtSfx('playVoice');
                slamT = 1.1;
                slamEl.classList.add('is-active');
                spawnNitrousSmoke(22, true);
              }
            } else if (!boosting && wasBoosting) {
              dtSfx('blastEnd');
            }
            wasBoosting = boosting;

            if (boosting) {
              n2o = Math.max(0, n2o - 27 * dt);
              if (Math.random() < 0.65) spawnNitrousSmoke(2, false);
              // Surge feel: the whole frame shoves forward for the first beat
              // of a boost, then settles — a constant FOV bump reads as "faster
              // camera", not "faster car".
              boostShove = Math.min(1, boostShove + dt * 5.5);
            } else {
              boostShove = Math.max(0, boostShove - dt * 2.2);
            }
            if (!boosting) {
              n2o = Math.min(100, n2o + 7.5 * dt);
            }

            if (slamT > 0) {
              slamT -= dt;
              if (slamT <= 0) slamEl.classList.remove('is-active');
            }

            // Check slipstream drafting behind any rival Porsche ahead!
            slipstreaming = false;
            for (const rv of rivals) {
              const dz = rv.z - playerZ;
              if (dz > 5.5 && dz < 28 && Math.abs(rv.x - playerX) < 1.95) {
                slipstreaming = true;
                break;
              }
            }
            if (slipstreaming && !boosting) {
              n2o = Math.min(100, n2o + 13 * dt);
            }

            const maxSpd = HERO_CAR.topKmh * (boosting ? 1.24 : (slipstreaming ? 1.07 : 1.0));
            const targetAccel = braking ? -260 : (HERO_CAR.accel * (boosting ? 1.75 : (slipstreaming ? 1.18 : 1.0)));
            speedKmh = Math.max(0, Math.min(maxSpd, speedKmh + targetAccel * dt));
            topSpeedKmh = Math.max(topSpeedKmh, speedKmh);

            const steer = ((keys['d'] || keys['arrowright'] || pads.right) ? 1 : 0)
                        - ((keys['a'] || keys['arrowleft'] || pads.left) ? 1 : 0);
            const roadPull = (curveAt(playerZ + 18) - curveAt(playerZ)) * (speedKmh / 340) * 9.5;
            playerVx += (steer * 12.6 * HERO_CAR.grip - roadPull - playerVx) * Math.min(1, 9.5 * dt);
            playerX += playerVx * dt;
            if (Math.abs(playerX) > ROAD_HALF - 1.35) {
              playerX = Math.sign(playerX) * (ROAD_HALF - 1.35);
              playerVx *= -0.25;
              speedKmh *= 0.975;
              shakeT = 0.08;
            }

            // Advance along track + 4-city progressive difficulty ramp (easy start -> fast final sprint)
            const mps = (speedKmh / 3.6) * 0.92;
            playerZ += mps * dt;
            const pct01 = Math.min(1, playerZ / TOTAL_DIST);
            let nextSec = 0;
            for (let si = ROUTE_SECTORS.length - 1; si >= 0; si--) {
              if (pct01 >= ROUTE_SECTORS[si].at) { nextSec = si; break; }
            }
            if (nextSec !== activeSectorIdx) {
              activeSectorIdx = nextSec;
              const sec = ROUTE_SECTORS[nextSec];
              if (sectorEl) sectorEl.textContent = sec.name;
              if (lvEl) lvEl.textContent = `${sec.lv} / 4`;
              shields = 3;
              renderShields();
              showSectorBanner(sec.label);
              dtSfx('whoosh');
              if (THREE && scene) {
                bgRaceCol.setHex(sec.bgHex);
                fogRaceCol.setHex(sec.fogHex);
                scene.background = bgRaceCol;
                scene.fog.color.copy(fogRaceCol);
              }
            }
            // Tunnel approach cue: a one-shot banner + rumble on the run-in so
            // the bore does not just appear out of the haze at speed.
            for (let ti = 0; ti < ROUTE_STAGES.length; ti++) {
              const tt = ROUTE_STAGES[ti].tunnel || {};
              const mouth = stageZ(ti, tt.at || 0);
              if (!tunnelCued[ti] && playerZ > mouth - 170 && playerZ < mouth) {
                tunnelCued[ti] = true;
                const stg = ROUTE_STAGES[ti];
                showSectorBanner((stg.tag || 'TUNNEL') + ' · ' + (stg.city || ''));
                dtSfx('whoosh');
                boostShove = Math.min(1, boostShove + 0.45);
              }
            }

            // Checkpoints are the four tunnel mouths, not an arbitrary rolling
            // 250 m timer: the bore is the only place on the route where you
            // cannot see the road ahead, so that is exactly where a respawn
            // should drop you.
            for (let ci = 0; ci < ROUTE_STAGES.length; ci++) {
              const t = ROUTE_STAGES[ci].tunnel || {};
              const cpZ = stageZ(ci, (t.at || 0) + 12);
              if (playerZ >= cpZ && cpZ > checkpointZ) {
                checkpointZ = cpZ;
                if (typeof onTunnelCheckpoint === 'function') onTunnelCheckpoint(ci);
              }
            }
            const rivalMul = ROUTE_SECTORS[activeSectorIdx].rivalMul;

            // Boost pads pickup
            for (const bp of boostPads) {
              if (!bp.hit && Math.abs(bp.z - playerZ) < 4.5 && Math.abs(bp.x - playerX) < 2.2) {
                bp.hit = true;
                n2o = Math.min(100, n2o + 28);
                speedKmh = Math.min(HERO_CAR.topKmh * 1.28, speedKmh + 34);
                dtSfx('whoosh');
                spawnNitrousSmoke(12, false);
                hub.spawnPop(uiLayer, W * 0.5, H * 0.34, 'N2O +28%', '#f8fafc', 18);
              }
            }

            // 16-Track N-DISC song pickups (generous magnetic lateral hitbox so collecting feels exhilarating!)
            for (const sd of songDiscs) {
              if (!sd.collected && Math.abs(sd.z - playerZ) < 5.4 && Math.abs(sd.x - playerX) < 2.95) {
                sd.collected = true;
                n2o = Math.min(100, n2o + 14);
                speedKmh = Math.min(HERO_CAR.topKmh * 1.24, speedKmh + 14);
                dtSfx('whoosh');
                spawnNitrousSmoke(8, false);
                updateSongHud();
                flashSongCollected(sd.title);
                renderRadioQueue();
                hub.spawnPop(uiLayer, W * 0.5, H * 0.28, `${sd.n} · ${sd.title}`, '#ffffff', 16);
              }
            }

            // Rivals motion & clean bump avoidance (scaled smoothly by city stage; 3 heavy impacts -> checkpoint modal!)
            for (const rv of rivals) {
              // ── FAIR RIVALS ─────────────────────────────────────────────
              // The old rubber band ran from -20 to +26 km/h and fired whether
              // the rival was ahead OR behind. Behind you it is meaningless
              // (they are already catching up by geometry), and beside you it
              // shoves them INTO you: measured on the shipped numbers, a rival
              // could be 229 km/h faster than a flat-out 362 km/h hero car and
              // would overtake through you 6-7 times a race, with the gap
              // reaching 0.0 m. That is the "cars coming into me".
              //
              // New rule: catch-up only. A rival ahead of you may be slowed so
              // the race stays close; a rival behind or alongside you gets NO
              // speed bonus, so nothing can ever close from behind faster than
              // its own pace. It also keeps a lateral separation bubble so a
              // rival never steers through your line.
              const behind = rv.z <= playerZ;
              let rubber = 0;
              if (!behind) {
                // ahead: gentle closing, never more than 12 km/h
                rubber = -Math.min(12, (rv.z - playerZ) * 0.05);
              }
              rv.z += Math.max(0, (rv.spdKmh * rivalMul + rubber)) / 3.6 * 0.92 * dt;
              const sway = Math.sin(elapsed * (0.55 + activeSectorIdx * 0.22) + rv.ph) * (0.6 + activeSectorIdx * 0.18);
              let wantX = rv.baseX + sway;
              // Separation bubble: if we are alongside, hold the lane we are in
              // rather than sliding through the player.
              if (Math.abs(rv.z - playerZ) < 6 && Math.abs(wantX - playerX) < 2.6) {
                wantX = playerX + (wantX >= playerX ? 2.6 : -2.6);
              }
              rv.x += (wantX - rv.x) * Math.min(1, 6 * dt);

              if (Math.abs(rv.z - playerZ) < 3.9 && Math.abs(rv.x - playerX) < 1.85) {
                const push = playerX >= rv.x ? 1 : -1;
                playerX += push * 0.52;
                // Trading paint is not a crash. Only a genuinely fast closing
                // impact costs a shield, and being rear-ended costs nothing —
                // the player did not do anything wrong.
                const impactSpeed = speedKmh;
                const struckFromBehind = !behind && rv.z < playerZ;
                speedKmh *= 0.94;
                shakeT = 0.18;
                dtSfx('tick');
                if (!struckFromBehind && crashCd <= 0 && impactSpeed > 185 && (raceMs - lastHitMs) > 1600) {
                  lastHitMs = raceMs;
                  crashCd = 2.2;
                  shields = Math.max(0, shields - 1);
                  renderShields();
                  if (shields <= 0) {
                    openCrashModal();
                    break;
                  }
                }
              }
            }

            if (playerRig) {
              // ── Why this is ABSOLUTE, not incremental ───────────────────
              // The garage branch parks the car on a turntable and keeps
              // writing `playerRig.rotation.y = turntableSpin`. Nothing ever
              // reset that when a race started, so the first race frame set
              // `rotation.y` to a small steer angle — a jump of however many
              // turns the turntable had accumulated. Every frame after that
              // added the steer on top of a stale yaw, so the car sat at a
              // random bearing and appeared to spin. Writing the *complete*
              // transform (yaw + pitch + roll) from scratch every frame makes
              // racing immune to whatever the garage left behind.
              playerRig.position.set(playerX, 0, 0);
              // Axis convention (do not flip these again): the model's nose
              // points -Z after the holder's half-turn, +Z is behind the car.
              // A positive yaw about +Y turns the nose toward -X, so steering
              // right (playerVx > 0, toward +X) needs a NEGATIVE yaw. Roll
              // leans the opposite way: right turn, left side rises.
              playerRig.rotation.set(
                0,
                -playerVx * 0.014,
                playerVx * 0.008,
                'YXZ'
              );
              // Spin each corner about its OWN lateral axis. A fixed rotation.x
              // only works when the wheel's local X happens to be lateral; these
              // pivots carry the correct axis, so quaternion-rotate instead.
              const spin = mps * dt * 0.42;   // radians per metre of travel
              playerWheels.forEach((w) => {
                const axis = (w.userData && w.userData.spinAxis) || WHEEL_FALLBACK_AXIS;
                if (w.quaternion && axis) {
                  WHEEL_SPIN_Q.setFromAxisAngle(axis, -spin);
                  w.quaternion.multiply(WHEEL_SPIN_Q);
                } else {
                  w.rotation.x -= spin;
                }
              });
            }
            if (playerFlames) {
              playerFlames.visible = boosting;
              if (boosting) {
                // Flicker in both length and girth so the plume breathes instead
                // of pulsing like one rigid cone.
                const j = Math.random();
                playerFlames.scale.set(
                  0.86 + j * 0.28,
                  0.86 + j * 0.28,
                  0.80 + Math.random() * 0.75
                );
                playerFlames.children.forEach((c, ci) => {
                  if (c.material && c.material.opacity != null) {
                    const base = ci < 2 ? 0.95 : (ci < 4 ? 0.42 : (ci < 6 ? 0.16 : 0.22));
                    c.material.opacity = base * (0.75 + Math.random() * 0.45);
                  }
                });
              }
            }

            engine.update(speedKmh / HERO_CAR.topKmh, boosting, true);

            if (playerZ >= TOTAL_DIST) finishRace();
          }

          if (renderer && camera) {
            updateHighwayGeometry();
            // Keep the shadow-casting key light centred on the car. Its map is
            // a finite box; leaving the light at the garage position meant the
            // car cast no shadow at all a few seconds into a run.
            if (window.__nitrousLights && window.__nitrousLights.key) {
              const k = window.__nitrousLights.key;
              k.position.set(playerX + 9, 16, 12);
              k.target.position.set(playerX, 0.2, 0);
              k.target.updateMatrixWorld();
            }
            shakeT = Math.max(0, shakeT - dt);
            // The crash shake is its own decay: heavier, decaying over ~0.85 s,
            // and it keeps running while raceState is 'crash' (when the normal
            // race branch no longer ticks).
            crashShakeT = Math.max(0, crashShakeT - dt);
            crashFlashT = Math.max(0, crashFlashT - dt * 1.6);
            const shakeAmp = Math.max(shakeT > 0 ? 1 : 0, crashShakeT * 1.9);
            const sx = shakeAmp > 0 ? (Math.random() - 0.5) * 0.25 * shakeAmp : 0;
            const sy = shakeAmp > 0 ? (Math.random() - 0.5) * 0.16 * shakeAmp : 0;
            const targetFov = (camMode === 2 ? 64 : (camMode === 1 ? 58 : 54)) + (speedKmh / HERO_CAR.topKmh) * 14 + (boosting ? 11 : (slipstreaming ? 4 : 0)) + boostShove * 9;
            if (Math.abs(targetFov - lastFov) > 0.06) {
              camera.fov = lastFov + (targetFov - lastFov) * Math.min(1, 7 * dt);
              lastFov = camera.fov;
              camera.updateProjectionMatrix();
            }
            if (raceState === 'paused' && playerRig) {
              // PR #62: Live 3D turntable orbit around the real vendored porsche-911.glb
              // framed cleanly in the right-side aperture of /// GAME PAUSED
              const pa = 0.78 + Math.sin(elapsed * 0.42) * 0.52;
              const pDist = 5.25;
              const cx = playerRig.position.x;
              const cz = playerRig.position.z;
              camera.position.set(
                cx + Math.sin(pa) * pDist,
                1.28 + Math.sin(elapsed * 0.28) * 0.06,
                cz + Math.cos(pa) * pDist
              );
              camera.lookAt(cx - 1.32, 0.58, cz);
            } else if (camMode === 2) {
              // Hood cockpit cam
              camera.position.set(playerX + sx * 0.4, 1.26 + sy * 0.3, -0.35);
              camera.lookAt(playerX * 0.85, 0.92, -40);
            } else if (camMode === 1) {
              // Low Le Mans bumper chase cam
              camera.position.set(playerX * 0.84 + sx, 1.38 + sy, 4.5 + (boosting ? 0.45 : 0));
              camera.lookAt(playerX * 0.55, 0.72, -28);
            } else {
              // Classic wide Autobahn chase cam
              camera.position.set(playerX * 0.72 + sx, 2.35 + sy, 6.2 + (boosting ? 0.65 : 0));
              camera.lookAt(playerX * 0.45, 0.85, -24);
            }
          }

          // Throttle HUD DOM updates to ~16 Hz for zero layout thrash
          hudAccum += dt;
          if (hudAccum >= 0.06) {
            hudAccum = 0;
            const pct01 = Math.max(0, Math.min(1, playerZ / TOTAL_DIST));
            const pct = pct01 * 100;
            const leftPct = Math.max(0, Math.round(100 - pct));
            const pos = 1 + rivals.filter((r) => r.z > playerZ).length;
            posEl.textContent = `${pos} / 6`;
            timerEl.textContent = fmtMs(raceMs);
            distEl.textContent = `${leftPct}% LEFT`;
            progFill.style.width = `${pct.toFixed(1)}%`;
            kmhEl.textContent = String(kmhToMph(speedKmh));
            if (kmhSubEl) kmhSubEl.textContent = `${Math.round(speedKmh)} KM/H`;
            gearEl.textContent = String(Math.min(7, Math.max(1, Math.ceil(speedKmh / 54))));
            n2oTxt.textContent = boosting
              ? 'BOOST ENGAGED'
              : (n2o < 18 ? 'COLLECT N2O' : (slipstreaming ? `DRAFT +N2O · ${Math.round(n2o)}%` : `READY · ${Math.round(n2o)}%`));
            n2oFill.style.width = `${n2o.toFixed(1)}%`;
            if (boostBtn) {
              boostBtn.classList.toggle('is-boosting', boosting);
              boostBtn.classList.toggle('is-low', n2o < 18);
            }
            updateRouteMaps(pct01);
          }
        }

        // Render lightweight 2D overlay: 2D fallback (if no WebGL) + pressurized N2O smoke + radial boost glow
        fx.clearRect(0, 0, W, H);
        if (!renderer) draw2DFallback();

        // ── Speed surge ───────────────────────────────────────────────────
        // Radial streaks deliberately originate OUTSIDE the screen and rush
        // inward-to-outward: that is what motion looks like at speed. The old
        // pass drew short fixed-length ticks near the centre, which read as a
        // decorative starburst instead of movement.
        const surge = (raceState === 'go') ? Math.max(boosting ? 1 : 0, boostShove) : 0;
        if (surge > 0.02) {
          const cx = W * 0.5, cy = H * 0.46;
          const reach = Math.hypot(W, H) * 0.62;
          fx.save();
          fx.lineCap = 'round';
          const cnt = Math.round(18 + surge * 30);
          for (let i = 0; i < cnt; i++) {
            const seed = Math.sin(i * 12.9898) * 43758.5453;
            const jitter = seed - Math.floor(seed);
            const ang = (i / cnt) * Math.PI * 2 + jitter * 0.14;
            // stagger each streak's phase so they do not pulse in lockstep
            const phase = ((elapsed * (1.9 + surge * 3.4) + jitter) % 1);
            const r0 = reach * (0.18 + phase * 0.95);
            const len = reach * (0.10 + surge * 0.34) * (0.5 + jitter);
            const fade = (1 - phase) * surge;
            fx.strokeStyle = 'rgba(255,255,255,' + (0.30 * fade).toFixed(3) + ')';
            fx.lineWidth = 0.8 + surge * 2.1;
            fx.beginPath();
            fx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            fx.lineTo(cx + Math.cos(ang) * (r0 + len), cy + Math.sin(ang) * (r0 + len));
            fx.stroke();
          }
          fx.restore();

          // Cool white vignette that tightens with the surge, plus one soft
          // bloom frame at the moment the boost engages.
          const vg = fx.createRadialGradient(cx, cy, Math.min(W, H) * (0.42 - surge * 0.10), cx, cy, Math.max(W, H) * 0.74);
          vg.addColorStop(0, 'rgba(0,0,0,0)');
          vg.addColorStop(0.72, 'rgba(226,232,240,' + (0.10 * surge).toFixed(3) + ')');
          vg.addColorStop(1, 'rgba(236,240,244,' + (0.34 * surge).toFixed(3) + ')');
          fx.fillStyle = vg;
          fx.fillRect(0, 0, W, H);
        }
        // Impact frame: a hard white/red slam that fades, so the collision is
        // felt in the viewport and not only in a dialog.
        if (crashFlashT > 0) {
          fx.fillStyle = 'rgba(255,255,255,' + (0.55 * crashFlashT * crashFlashT).toFixed(3) + ')';
          fx.fillRect(0, 0, W, H);
          const eg = fx.createRadialGradient(W * 0.5, H * 0.52, Math.min(W, H) * 0.18, W * 0.5, H * 0.52, Math.max(W, H) * 0.72);
          eg.addColorStop(0, 'rgba(180,20,20,0)');
          eg.addColorStop(1, 'rgba(150,12,12,' + (0.62 * crashFlashT).toFixed(3) + ')');
          fx.fillStyle = eg;
          fx.fillRect(0, 0, W, H);
        }

        // One-shot bloom the instant NITRO is hit.
        if (boostFlash > 0 && raceState === 'go') {
          boostFlash = Math.max(0, boostFlash - dt * 2.6);
          fx.fillStyle = 'rgba(255,255,255,' + (0.20 * boostFlash).toFixed(3) + ')';
          fx.fillRect(0, 0, W, H);
        }

        // Pressurized NITROUS smoke plume spray
        for (let i = smokePts.length - 1; i >= 0; i--) {
          const s = smokePts[i];
          if (raceState !== 'paused' && raceState !== 'crash') {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.r += 48 * dt;
            s.life -= dt * 1.75;
          }
          if (s.life <= 0) { smokePts.splice(i, 1); continue; }
          fx.fillStyle = `rgba(${s.tint},${(s.life * 0.24).toFixed(3)})`;
          fx.beginPath();
          fx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          fx.fill();
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
      }

      resize();
      applySavedRadioPos();
      updateBestLabel();
      applyModeVisibility();
      /* Read-only window onto the live race/deck state, for the CI browser
       * harness and for diagnosing a bug report. These variables are locals of
       * mount(), so nothing outside the closure can see them — which is exactly
       * why a test had to guess with sleeps ("are the wheels broken, or has the
       * countdown not finished?"). Nothing here mutates anything. */
      window.__NITROUS_DEBUG = function () {
        let deck = null;
        try {
          deck = {
            usingFallback: !!usingFallback,
            ytId: activeYtId || null,
            fileKey: activeFileKey || null,
            yt: deckPlayer && deckPlayer.state ? deckPlayer.state : null,
            file: filePlayer && filePlayer.state ? filePlayer.state : null
          };
        } catch (e) { deck = { error: e.message }; }
        return {
          mode,
          raceState,
          wheels: (playerWheels || []).map((w) => ({
            name: w.name,
            spun: !!(w.userData && w.userData.spinAxis)
          })),
          rigPos: playerRig ? playerRig.position.toArray() : null,
          carReady: !!(playerRig && playerRig.visible),
          deck
        };
      };

      if (mode === 'race') startRace(false);
      rafId = requestAnimationFrame(tick);

      // Publish the handles p23..p26 need. They run AFTER p16 closes the IIFE,
      // so the window is their only channel into the scene.
      //
      // This has to happen *inside* mount(). A near-identical block used to sit
      // at the end of p22, outside the closure, where `threeKit` is not in
      // scope at all: it published `null` on every load and silently disabled
      // the whole new-asset layer (studio kit, route furniture, garage
      // surfaces) in the browser, while the node harnesses kept passing because
      // they inject those globals themselves.
      try {
        window.__NITROUS_THREE_KIT = (typeof threeKit !== 'undefined') ? threeKit : null;
        window.__NITROUS_STAGE_LEN = (typeof STAGE_LEN !== 'undefined') ? STAGE_LEN : 1800;
        window.__NITROUS_TOTAL_DIST = (typeof TOTAL_DIST !== 'undefined') ? TOTAL_DIST : 7200;
      } catch (e) {}

      return {
        setMode(next) {
          if (next === 'race') {
            startRace(false);
          } else {
            if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
            mode = 'garage';
            raceState = 'idle';
            applyModeVisibility();
          }
        },
        onEscape() {
          if (mode === 'race') {
            if (raceState === 'paused') { resumeFromPause(); return true; }
            if (raceState === 'go' || raceState === 'count') { openPauseModal(); return true; }
            if (raceState === 'brief') { mode = 'garage'; raceState = 'idle'; applyModeVisibility(); return true; }
          }
          return false;
        },
        pause() {
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          if (mode === 'race' && raceState === 'go') openPauseModal();
          else engine.update(0, false, false);
        },
        destroy() {
          destroyed = true;
          // The next mount builds a fresh scene; leaving these pointing at a
          // dead one is how you get a studio kit parented to nothing.
          try {
            window.__NITROUS_THREE_KIT = null;
            window.__nitrousGarage = null;
            window.__nitrousRace = null;
            window.__nitrousScene = null;
            window.__nitrousPlayerRig = null;
          } catch (e) {}
          cancelAnimationFrame(rafId);
          clearTimeout(lvBannerTimer);
          clearTimeout(songToastTimer);
          if (wasBoosting) { dtSfx('blastEnd'); wasBoosting = false; }
          engine.stop();
          setRoomAmbience(false);
          rEmbed.innerHTML = ''; // Immediately kill any playing YouTube audio!
          clearRivals();
          viewport.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointermove', onRadioDragMove);
          window.removeEventListener('pointerup', onRadioDragUp);
          viewport.removeEventListener('wheel', onWheel);
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          window.removeEventListener('loxdpsy:keyword', onKeyword);
          window.removeEventListener('resize', resize);
          if (envTarget) { try { envTarget.dispose(); } catch {} }
          if (renderer) { try { renderer.dispose(); } catch {} }
        }
      };
    }
  });
