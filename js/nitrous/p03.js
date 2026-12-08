/* js/nitrous/p03.js — viewport HTML: garage, HUD, radio, modals
   SPLIT PART 3 of 16 — do not close/reopen the IIFE here.
   Loaded by js/mg-nitrous-entry.js (concatenated p01..p16 inside the
   existing mg-nitrous IIFE). Keep edits inside that closure. */
      let dragSrcIdx = -1;

      viewport.innerHTML = `
        <div class="mg-dt-boot" data-n="boot" aria-hidden="true">
          <div class="mg-dt-boot__mark">
            <svg viewBox="0 0 862 911" width="44" height="46"><polygon fill="#111111" points="0,0 300,0 600,528 600,0 862,0 862,911 558,911 262,384 262,911 0,911"/></svg>
          </div>
          <div class="mg-dt-boot__lbl">OPENING THE GARAGE</div>
          <div class="mg-dt-boot__bar"><i></i></div>
        </div>
        <canvas class="mg-layer-3d"></canvas>
        <canvas class="mg-layer-fx"></canvas>
        <div class="mg-dt-carveil" data-n="car-veil" aria-live="polite">
          <div class="mg-dt-carveil__spin" aria-hidden="true"></div>
          <div class="mg-dt-carveil__lbl">PREPARING RACE CAR</div>
        </div>
        <!-- Boost slam overlay: intentionally empty. The big outlined
             "N₂O" that used to float over the middle of the screen during a
             boost is gone; the HUD already shows the charge. -->
        <div class="mg-dt-slam" data-n="slam" aria-hidden="true"></div>
        <div class="mg-layer-ui">
          <!-- Monochrome Motorsport Top HUD (matches reference pause/race layout) -->
          <div class="mg-dt-top" data-n="race-hud" hidden>
            <div class="mg-dt-top__left">
              <div class="mg-dt-stage-row">
                <strong class="mg-dt-stage-city" data-n="sector">STUTTGART</strong>
                <span class="mg-dt-stage-pill" data-n="lv">1 / 4</span>
                <span class="mg-dt-stage-div" aria-hidden="true"></span>
                <span class="mg-dt-tracks-pill"><small>TRACKS</small><b data-n="tracks-cnt">00 / 16</b></span>
              </div>
              <div class="mg-dt-song-card" data-n="song-card">
                <div class="mg-dt-song-card__row">
                  <span class="mg-dt-song-k">NEXT TRACK</span>
                  <strong class="mg-dt-song-v" data-n="next-song">${albumQueue[0].title}</strong>
                </div>
                <div class="mg-dt-song-card__sub">
                  <span>UP NEXT</span>
                  <b data-n="up-next-song">${albumQueue[1].title}</b>
                </div>
              </div>
              <div class="mg-dt-collected-toast" data-n="song-toast" aria-live="polite">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>
                <span>SONG COLLECTED</span>
                <b data-n="song-toast-name">CENTERSTAGE</b>
              </div>
            </div>
            <div class="mg-dt-top__right">
              <span class="mg-dt-top-meta"><small>POS</small><b data-n="pos">1 / 6</b></span>
              <span class="mg-dt-top-meta"><small>BEST</small><b data-n="best">--:--.--</b></span>
              <button class="mg-dt-hud-btn" data-n="cam-btn" type="button">CAM: CHASE [V]</button>
              <button class="mg-dt-hud-btn mg-dt-hud-btn--pause" data-n="pause-btn" type="button" aria-label="Pause Race">
                <svg width="10" height="11" viewBox="0 0 10 11" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="2.8" height="9"/><rect x="6.2" y="1" width="2.8" height="9"/></svg>
                <span>PAUSE</span>
              </button>
            </div>
          </div>

          <!-- Slim Monochrome Progress Track Bar -->
          <div class="mg-dt-prog" data-n="prog" hidden><i data-n="prog-fill"></i></div>
          <div class="mg-lv-banner" data-n="lv-banner" aria-live="polite"></div>

          <!-- 3-Light Motorsport Launch Gantry -->
          <div class="mg-dt-lights" data-n="lights" hidden>
            <div class="mg-dt-lights__bar">
              <i data-light="0"></i>
              <i data-light="1"></i>
              <i data-light="2"></i>
            </div>
            <div class="mg-dt-lights__lbl" data-n="lights-lbl">GET READY</div>
          </div>

          <!-- Legacy countdown anchor kept clean -->
          <div class="mg-dt-count" data-n="count" hidden></div>

          <!-- Bottom-Left Monochrome Telemetry: MPH + Elapsed Time + Live SVG RACE MAP -->
          <div class="mg-dt-tacho" data-n="tacho" hidden>
            <div class="mg-dt-tacho__top">
              <div class="mg-dt-tacho__spd"><strong data-n="kmh">0</strong><span>MPH</span></div>
              <div class="mg-dt-tacho__meta">
                <span class="mg-dt-tacho__time" data-n="timer">00:00.00</span>
                <span class="mg-dt-tacho__gear">GEAR <b data-n="gear">1</b> · <i data-n="kmh-sub">0 KM/H</i></span>
              </div>
            </div>
            <div class="mg-dt-minimap">
              <div class="mg-dt-minimap__head">
                <span>RACE MAP</span>
                <strong data-n="dist">100% LEFT</strong>
              </div>
              <svg class="mg-dt-minimap__svg" viewBox="0 0 220 44" fill="none" aria-hidden="true">
                <defs>
                  <clipPath id="mg-dt-map-clip"><rect data-n="map-clip" x="0" y="0" width="8" height="44"/></clipPath>
                </defs>
                <path class="mg-dt-map-base" d="M10 34 C 38 34, 46 12, 74 16 C 98 19, 108 32, 134 26 C 158 20, 168 10, 210 14"/>
                <path class="mg-dt-map-fill" clip-path="url(#mg-dt-map-clip)" d="M10 34 C 38 34, 46 12, 74 16 C 98 19, 108 32, 134 26 C 158 20, 168 10, 210 14"/>
                <circle class="mg-dt-map-node" cx="10" cy="34" r="2.6"/>
                <circle class="mg-dt-map-node" cx="68" cy="16" r="2.2"/>
                <circle class="mg-dt-map-node" cx="136" cy="25" r="2.2"/>
                <rect x="206.5" y="10.5" width="7" height="7" fill="#ffffff"/>
                <circle data-n="map-dot" class="mg-dt-map-dot" cx="10" cy="34" r="4.5"/>
              </svg>
              <div class="mg-dt-minimap__cities">
                <span>STUTTGART</span>
                <span>LOS ANGELES</span>
              </div>
            </div>
          </div>

          <!-- Bottom-Right Monochrome NITROUS Boost Button + Compact Touch Pedals -->
          <div class="mg-dt-pedals" data-n="pedals" hidden>
            <div class="mg-dt-steer-row">
              <button class="mg-dt-pedal" type="button" data-pad="left" aria-label="Steer Left">&larr;</button>
              <button class="mg-dt-pedal" type="button" data-pad="brake" aria-label="Brake">BRK</button>
              <button class="mg-dt-pedal" type="button" data-pad="right" aria-label="Steer Right">&rarr;</button>
            </div>
            <button class="mg-dt-boost-btn" type="button" data-pad="n2o" data-n="boost-btn" aria-label="Nitro boost">
              <span class="mg-dt-boost-btn__fill" data-n="n2o-fill"></span>
              <span class="mg-dt-boost-btn__inner">
                <strong class="mg-dt-boost-btn__glyph" aria-hidden="true">///</strong>
                <svg class="mg-dt-boost-wire" viewBox="0 0 180 44" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
                  <path d="M12 31 L24 22 L54 17 L78 8 L118 8 L142 16 L166 20 L170 29 L156 32 H144 M120 32 H62 M38 32 H16 Z"/>
                  <path d="M84 9 L128 10 L146 18 L82 18 Z" opacity=".7"/>
                  <path d="M150 15 L168 9 L174 11 L160 18" opacity=".85"/>
                  <circle cx="50" cy="31" r="9"/><circle cx="50" cy="31" r="4" opacity=".6"/>
                  <circle cx="132" cy="31" r="9"/><circle cx="132" cy="31" r="4" opacity=".6"/>
                </svg>
                <small data-n="n2o-txt">CHARGE · 100%</small>
              </span>
              <span class="mg-dt-boost-btn__key">SHIFT / N</span>
            </button>
          </div>

          <!-- Draggable Don Toliver Official Track Deck + Expandable MOVE SONGS Reorder Drawer -->
          <div class="mg-dt-radio" data-n="radio">
            <div class="mg-dt-radio__bar">
              <span class="mg-dt-radio__drag" data-r="drag" title="Drag to move radio anywhere on screen" aria-label="Move radio position">
                <svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></svg>
              </span>
              <span class="mg-dt-radio__eq" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="mg-dt-radio__meta">
                <small data-n="r-sub">NITROUS RADIO</small>
                <strong data-n="r-title">${TRACKS[0].title}</strong>
              </span>
              <button type="button" data-r="prev" aria-label="Previous track">&lt;</button>
              <button type="button" data-r="play">PLAY</button>
              <button type="button" data-r="next" aria-label="Next track">&gt;</button>
              <button type="button" data-r="queue" title="Open Move Songs &amp; Track Queue">SONGS</button>
            </div>
            <div class="mg-dt-queue" data-n="r-queue" hidden>
              <div class="mg-dt-queue__head">
                <div class="mg-dt-queue__tabs">
                  <button type="button" class="is-active" data-qtab="deck">NITROUS DECK (4)</button>
                  <button type="button" data-qtab="album">ROUTE ORDER (16)</button>
                </div>
                <div class="mg-dt-queue__tools">
                  <button type="button" data-qact="shuffle" title="Shuffle songs">SHUF</button>
                  <button type="button" data-qact="reset" title="Reset song order">RST</button>
                  <button type="button" data-qact="snap" title="Reset radio position">PIN</button>
                </div>
              </div>
              <div class="mg-dt-queue__tip">Drag rows or use UP / DN to move songs · Drag left dots to move player</div>
              <div class="mg-dt-queue__list" data-n="r-list"></div>
            </div>
            <div class="mg-dt-radio__scrub" aria-hidden="true"><span data-n="r-progress"></span></div>
            <div data-n="r-embed" class="mg-dt-radio__host" aria-hidden="true"></div>
          </div>

          <!-- Pre-Race Briefing Overlay -->
          <div class="mg-dt-modal" data-n="briefing" hidden>
            <div class="mg-dt-brief">
              <div class="mg-dt-brief__top">
                <span class="mg-dt-brief__eyebrow">NITROUS // ROUTE BRIEFING</span>
                <span class="mg-dt-brief__route">STUTTGART &rarr; LOS ANGELES</span>
              </div>
              <div class="mg-dt-brief__body">
                <canvas class="mg-dt-brief__coin" data-n="coin-cv" width="96" height="96"></canvas>
                <div>
                  <h2>COLLECT THE TRACKLIST</h2>
                  <p>Collect all 16 discs across four cities, then set a lap time. That's the whole game.</p>
                </div>
              </div>
              <div class="mg-dt-brief__keys">
                <span><kbd>A</kbd><kbd>D</kbd> / <kbd>&larr;</kbd><kbd>&rarr;</kbd> STEER</span>
                <span><kbd>SHIFT</kbd> / <kbd>N</kbd> / <kbd>SPACE</kbd> NITROUS</span>
                <span><kbd>S</kbd> / <kbd>&darr;</kbd> BRAKE</span>
                <span><kbd>P</kbd> / <kbd>ESC</kbd> PAUSE</span>
              </div>
              <div class="mg-dt-brief__actions">
                <button type="button" class="mg-dt-slant mg-dt-slant--white" data-brief="go"><span>LAUNCH RACE</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-brief="back"><span>BACK TO GARAGE</span></button>
                <label class="mg-dt-brief__skip"><input type="checkbox" data-n="brief-skip"> Don't show next time</label>
              </div>
            </div>
          </div>

          <!-- Monochrome Motorsport /// GAME PAUSED Modal (inspired by reference layout) -->
          <div class="mg-dt-modal mg-dt-modal--pause" data-n="pause-modal" hidden>
            <div class="mg-dt-pause">
              <div class="mg-dt-pause__head">
                <div class="mg-dt-pause__brand">
                  <strong>NITROUS</strong>
                  <small>ENGINEERED ON THE ROAD</small>
                </div>
                <div class="mg-dt-pause__stage">
                  <small>CIRCUIT</small>
                  <strong data-n="p-stage">STAGE 1 / 4</strong>
                  <span data-n="p-city">STUTTGART</span>
                </div>
              </div>
              <div class="mg-dt-pause__grid">
                <div class="mg-dt-pause__left">
                  <h2 class="mg-dt-pause__title"><i>///</i> GAME PAUSED</h2>
                  <div class="mg-dt-pause__btns">
                    <button type="button" class="mg-dt-slant mg-dt-slant--white" data-p="resume">
                      <svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><polygon points="1,1 10,6 1,11"/></svg>
                      <span>RESUME GAME</span>
                    </button>
                    <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-p="restart"><span>RESTART</span></button>
                    <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-p="garage"><span>BACK TO GARAGE</span></button>
                  </div>
                  <div class="mg-dt-pause__toggles">
                    <button type="button" class="mg-dt-pill-toggle" data-p="sound" data-n="p-sound">SOUND: ON</button>
                    <button type="button" class="mg-dt-pill-toggle" data-p="songs">MOVE SONGS</button>
                  </div>
                </div>
                <div class="mg-dt-pause__right">
                  <div class="mg-dt-pause__carbox">
                    <span class="mg-dt-pause__carbadge">LIVE 3D VIEW</span>
                    <span class="mg-dt-pause__carlbl" data-n="p-carlbl">RACE CAR · ENDURANCE SPEC</span>
                  </div>
                  <div class="mg-dt-pause__stats">
                    <div><small>TRACKS</small><strong data-n="p-tracks">00 / 16</strong></div>
                    <div><small>PROGRESS</small><strong data-n="p-prog">0%</strong></div>
                    <div><small>TIME</small><strong data-n="p-time">00:00.00</strong></div>
                  </div>
                  <div class="mg-dt-pause__route">
                    <div class="mg-dt-pause__route-hd">
                      <span>YOUR ROUTE</span>
                      <b data-n="p-left">100% LEFT</b>
                    </div>
                    <div class="mg-dt-pause__cps" data-n="p-cps" role="list" aria-label="Tunnel checkpoints">
                      <div class="mg-dt-pause__cp" data-cp="0" role="listitem"><i></i><span>STUTTGART</span></div>
                      <div class="mg-dt-pause__cp" data-cp="1" role="listitem"><i></i><span>HOUSTON</span></div>
                      <div class="mg-dt-pause__cp" data-cp="2" role="listitem"><i></i><span>NEW YORK</span></div>
                      <div class="mg-dt-pause__cp" data-cp="3" role="listitem"><i></i><span>LOS ANGELES</span></div>
                    </div>
                    <svg viewBox="0 0 340 50" fill="none" aria-hidden="true">
                      <defs>
                        <clipPath id="mg-dt-pr-clip"><rect data-n="pr-clip" x="0" y="0" width="14" height="50"/></clipPath>
                      </defs>
                      <path class="mg-dt-map-base" d="M16 36 C 58 36, 72 12, 118 18 C 160 24, 180 34, 224 24 C 262 15, 286 10, 324 14"/>
                      <path class="mg-dt-map-fill" clip-path="url(#mg-dt-pr-clip)" d="M16 36 C 58 36, 72 12, 118 18 C 160 24, 180 34, 224 24 C 262 15, 286 10, 324 14"/>
                      <circle class="mg-dt-map-node" cx="16" cy="36" r="3"/>
                      <circle class="mg-dt-map-node" cx="118" cy="18" r="2.6"/>
                      <circle class="mg-dt-map-node" cx="224" cy="24" r="2.6"/>
                      <rect x="320" y="10" width="8" height="8" fill="#ffffff"/>
                      <circle data-n="pr-dot" class="mg-dt-map-dot" cx="16" cy="36" r="5"/>
                    </svg>
                    <div class="mg-dt-pause__cities">
                      <span>STUTTGART</span>
                      <span>HOUSTON</span>
                      <span>NEW YORK</span>
                      <span>LOS ANGELES</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Heavy Impact Checkpoint Choice Modal -->
          <div class="mg-dt-modal" data-n="crash-modal" hidden>
            <div class="mg-dt-crash">
              <div class="mg-dt-crash__wreck" aria-hidden="true" data-n="crash-wreck">
                <svg viewBox="0 0 320 96" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M18 74 L52 44 L96 38 L128 26 L214 26 L246 40 L288 48 L302 66 L300 78 L18 78 Z"/>
                  <path d="M104 40 L140 30 L198 30 L226 42 L104 42 Z" opacity=".72"/>
                  <path d="M150 22 L166 10 L196 6 L206 20" opacity=".85"/>
                  <path d="M60 60 L84 56 M232 58 L258 54" opacity=".5"/>
                  <circle cx="82" cy="78" r="15"/><circle cx="82" cy="78" r="6" opacity=".6"/>
                  <circle cx="244" cy="78" r="15"/><circle cx="244" cy="78" r="6" opacity=".6"/>
                </svg>
                <span class="mg-dt-crash__flash"></span>
              </div>
              <span class="mg-dt-brief__eyebrow">CRASH · RUN INTERRUPTED</span>
              <h2 data-n="crash-title">/// YOU CRASHED</h2>
              <p data-n="crash-desc">Heavy collision on STUTTGART sector. Recover from your last checkpoint or lock in your collected tracks.</p>
              <div class="mg-dt-crash__stats">
                <div><small>IMPACT SPEED</small><strong data-n="crash-speed">0 KM/H</strong></div>
                <div><small>CHECKPOINT</small><strong data-n="crash-cp">0 M</strong></div>
                <div><small>SHIELDS LEFT</small><strong data-n="crash-shields">0</strong></div>
              </div>
              <div class="mg-dt-pause__btns">
                <button type="button" class="mg-dt-slant mg-dt-slant--white" data-cr="continue"><span>BACK TO THE START LINE</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-cr="end"><span>END RUN &amp; VIEW RESULTS</span></button>
                <button type="button" class="mg-dt-slant mg-dt-slant--dark" data-cr="restart"><span>RESTART RACE</span></button>
              </div>
            </div>
          </div>

          <!-- Minimal Garage Showroom Overlay (SINGLE white Porsche!) -->
          <div class="mg-dt-garage" data-n="garage-ui">
            <div class="mg-dt-room-tabs" role="group" aria-label="Garage views">
              <button type="button" class="mg-dt-room-btn is-active" data-cam-preset="garage">GARAGE</button>
              <button type="button" class="mg-dt-room-btn" data-cam-preset="collection">COLLECTION</button>
            </div>
            <div class="mg-dt-garage__card">
              <button type="button" class="mg-dt-start-btn mg-dt-start-btn--wide" data-n="start-race">START RACE</button>
            </div>
          </div>

          <!-- Monochrome Result Plate Overlay -->
          <div class="mg-screen" data-n="finish" hidden>
            <div class="mg-panel mg-dt-result-panel" data-n="finish-panel"></div>
          </div>

          <!-- Driver-name gate. Tapping START RACE opens this instead of
               launching straight away: one field, one button, nothing else. -->
          <div class="mg-screen mg-dt-gate" data-n="name-gate" hidden>
            <form class="mg-dt-gate__card" data-n="name-form" novalidate>
              <div class="mg-dt-gate__eyebrow">NITROUS · DRIVER CHECK-IN</div>
              <h3 class="mg-dt-gate__title">WHAT'S YOUR NAME?</h3>
              <p class="mg-dt-gate__sub">So your lap lands on the board under it.</p>
              <label class="mg-dt-gate__field">
                <span>USERNAME</span>
                <input type="text" maxlength="14" inputmode="text" autocapitalize="characters"
                       spellcheck="false" autocomplete="nickname" placeholder="DRIVER"
                       value="${savedName.replace(/"/g, '&quot;')}" data-n="gate-username">
              </label>
              <p class="mg-dt-gate__err" data-n="gate-err" role="alert" hidden>Pick a name first.</p>
              <div class="mg-dt-gate__row">
                <button type="submit" class="mg-dt-start-btn mg-dt-start-btn--wide" data-n="gate-go">ENTER THE GARAGE</button>
                <button type="button" class="mg-dt-gate__cancel" data-n="gate-cancel">CANCEL</button>
              </div>
            </form>
          </div>

          <div class="mg-foot-hint" data-n="hint">Drag to inspect 360° · Enter username &amp; click START RACE · Click SONGS to move/reorder tracks</div>
        </div>
